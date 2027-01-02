const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Creates the callback contract expected by Lumi H5P Web Components.
 * This module deliberately does not implement identity, authorization, HTTP,
 * persistence, or H5P core AJAX endpoints. Those remain server responsibilities.
 */
export function createLumiWebComponentCallbacks({ api, authorizeContentId }) {
  if (!api || typeof api.loadEditorModel !== 'function' || typeof api.loadPlayerModel !== 'function' || typeof api.saveContent !== 'function') {
    throw new TypeError('Lumi adapter requires loadEditorModel, loadPlayerModel and saveContent API methods.');
  }
  if (typeof authorizeContentId !== 'function') throw new TypeError('authorizeContentId must be a function.');

  const normalizeId = async (contentId, { allowNew = false } = {}) => {
    if (contentId === undefined || contentId === null || contentId === '') {
      if (allowNew) return undefined;
      throw new TypeError('A content ID is required.');
    }
    if (contentId === 'new' && allowNew) return undefined;
    if (typeof contentId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{2,79}$/.test(contentId)) {
      throw new TypeError('Invalid content ID.');
    }
    await authorizeContentId(contentId);
    return contentId;
  };

  const loadContentCallback = async (contentId) => {
    const id = await normalizeId(contentId, { allowNew: true });
    if (id === undefined) {
      const model = await api.loadEditorModel(undefined);
      if (!isRecord(model)) throw new Error('H5P server returned an invalid new-editor model.');
      return model;
    }
    const model = await api.loadEditorModel(id);
    if (!isRecord(model) || !isRecord(model.library) || !isRecord(model.metadata) || !isRecord(model.params)) {
      throw new Error('H5P server returned an incomplete existing-editor model.');
    }
    return model;
  };

  const saveContentCallback = async (contentId, requestBody) => {
    const id = await normalizeId(contentId, { allowNew: true });
    if (!isRecord(requestBody) || !isRecord(requestBody.params) || !isRecord(requestBody.params.params) ||
        !isRecord(requestBody.params.metadata) || !isRecord(requestBody.library)) {
      throw new TypeError('Malformed H5P editor save request.');
    }
    const result = await api.saveContent(id, requestBody);
    if (!isRecord(result) || typeof result.contentId !== 'string' ||
        !/^[A-Za-z0-9][A-Za-z0-9_-]{2,79}$/.test(result.contentId)) {
      throw new Error('H5P server returned an invalid saved content ID.');
    }
    return result;
  };

  const playerLoadContentCallback = async (contentId) => {
    const id = await normalizeId(contentId);
    const model = await api.loadPlayerModel(id);
    if (!isRecord(model)) throw new Error('H5P server returned an invalid player model.');
    return model;
  };

  return Object.freeze({
    editor: Object.freeze({ loadContentCallback, saveContentCallback }),
    player: Object.freeze({ loadContentCallback: playerLoadContentCallback })
  });
}

/**
 * Attach callbacks to already registered Lumi custom elements.
 * Call only in a browser after importing/defining the Lumi elements.
 */
export function mountLumiElements({ editor, player, callbacks, contentId }) {
  if (!editor || !player || !callbacks?.editor || !callbacks?.player) {
    throw new TypeError('Editor, player and callback contracts are required.');
  }
  if (typeof editor.save !== 'function') throw new TypeError('Editor element does not expose save().');
  editor.loadContentCallback = callbacks.editor.loadContentCallback;
  editor.saveContentCallback = callbacks.editor.saveContentCallback;
  player.loadContentCallback = callbacks.player.loadContentCallback;
  editor.setAttribute('content-id', contentId ?? 'new');
  player.setAttribute('content-id', contentId ?? '');
  return Object.freeze({
    save: () => editor.save(),
    editor,
    player
  });
}
