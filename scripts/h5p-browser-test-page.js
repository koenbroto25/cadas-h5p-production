(() => {
  window.__h5pEvents = [];
  const candidates = Object.getOwnPropertyNames(window).map((key) => {
    try { return window[key]; } catch { return null; }
  });
  const api = window.H5PWebComponents || candidates.find((value) => value && typeof value.defineElements === 'function');
  if (!api) {
    document.body.dataset.error = 'webcomponents-api-not-found';
    throw new Error('Lumi Web Components UMD export was not found on window.');
  }
  // Capture test-only routing parameters before Lumi is initialized, then
  // remove them so the H5P AJAX URL builder cannot inherit page query data.
  const query = new URLSearchParams(window.location.search);
  const mode = window.location.pathname.endsWith('/player') ? 'player' : 'editor';
  window.history.replaceState(window.history.state, '', window.location.pathname);
  api.defineElements();
  if (mode === 'editor') {
    const initialId = query.get('contentId') || 'new';
    const templateId = query.get('templateId');
    const editor = document.createElement('h5p-editor');
    editor.setAttribute('content-id', initialId);
    editor.loadContentCallback = async (requestedId) => {
      const id = requestedId && requestedId !== 'new'
        ? requestedId
        : (templateId || (initialId !== 'new' ? initialId : null));
      const url = id ? '/api/editor/' + encodeURIComponent(id) : '/api/editor';
      const response = await fetch(url);
      const result = await response.json();
      if (!response.ok) throw new Error(JSON.stringify(result));
      return result;
    };
    editor.saveContentCallback = async (requestedId, requestBody) => {
      const existingId = requestedId && requestedId !== 'new' ? requestedId : null;
      const url = existingId ? '/api/editor/' + encodeURIComponent(existingId) : '/api/editor';
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(JSON.stringify(result));
      window.__h5pSavedId = result.contentId;
      return result;
    };
    editor.addEventListener('editorloaded', (event) => {
      window.__h5pEvents.push({ type: 'editorloaded', contentId: event.detail?.contentId });
      document.body.dataset.editorLoaded = 'true';
    });
    editor.addEventListener('saved', (event) => {
      window.__h5pEvents.push({ type: 'saved', contentId: event.detail?.contentId });
    });
    editor.addEventListener('save-error', (event) => {
      window.__h5pEvents.push({ type: 'save-error', message: event.detail?.message });
    });
    window.__h5pEditor = editor;
    const saveButton = document.getElementById('save-editor');
    saveButton.hidden = false;
    saveButton.addEventListener('click', async () => {
      try {
        window.__h5pSaveResult = await editor.save();
      } catch (error) {
        window.__h5pSaveError = error?.message || String(error);
        throw error;
      }
    });
    document.getElementById('mount').append(editor);
  } else {
    const contentId = query.get('contentId');
    const player = document.createElement('h5p-player');
    player.setAttribute('content-id', contentId);
    player.loadContentCallback = async (id) => {
      const response = await fetch('/api/player/' + encodeURIComponent(id));
      const result = await response.json();
      if (!response.ok) throw new Error(JSON.stringify(result));
      return result;
    };
    player.addEventListener('initialized', (event) => {
      window.__h5pEvents.push({ type: 'initialized', contentId: event.detail?.contentId });
      document.body.dataset.playerInitialized = 'true';
    });
    player.addEventListener('xAPI', (event) => {
      window.__h5pEvents.push({
        type: 'xAPI',
        verb: event.detail?.statement?.verb?.id || null,
        success: event.detail?.statement?.result?.success ?? null,
        score: event.detail?.statement?.result?.score?.raw ?? null
      });
    });
    window.__h5pPlayer = player;
    document.getElementById('mount').append(player);
  }
})();
