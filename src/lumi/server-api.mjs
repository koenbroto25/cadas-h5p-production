const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function toLibraryUbername(library) {
  if (typeof library === 'string' && /^[A-Za-z][A-Za-z0-9.]* \d+\.\d+$/.test(library)) return library;
  if (!isRecord(library)
    || typeof library.machineName !== 'string'
    || !Number.isInteger(library.majorVersion)
    || !Number.isInteger(library.minorVersion)) {
    const error = new TypeError('Invalid H5P main library identifier.');
    error.statusCode = 400;
    throw error;
  }
  return `${library.machineName} ${library.majorVersion}.${library.minorVersion}`;
}

/**
 * Bridges the Lumi 11.0.46 H5PEditor/H5PPlayer objects to the HTTP adapter.
 * The supplied user must be a server-owned IUser. This function does not
 * authenticate requests or grant permissions.
 */
export function createLumiServerApi({ editor, player, user, language = 'en' }) {
  if (!editor || typeof editor.render !== 'function'
    || typeof editor.getContent !== 'function'
    || typeof editor.saveOrUpdateContentReturnMetaData !== 'function') {
    throw new TypeError('A real Lumi H5PEditor instance is required.');
  }
  if (!player || typeof player.render !== 'function') {
    throw new TypeError('A real Lumi H5PPlayer instance is required.');
  }
  if (!isRecord(user) || typeof user.id !== 'string' || !user.id) {
    throw new TypeError('A server-owned Lumi IUser is required.');
  }

  editor.setRenderer((model) => model);
  player.setRenderer((model) => model);

  return Object.freeze({
    async loadEditorModel(contentId) {
      const rendered = await editor.render(contentId, language, user);
      if (contentId === undefined) return rendered;
      const content = await editor.getContent(contentId, user);
      if (!isRecord(rendered) || !isRecord(content)) {
        throw new Error('Lumi returned an invalid editor model.');
      }
      // H5PEditor.getContent() returns { h5p, library, params: { metadata, params } }.
      // The Web Component contract expects metadata and content parameters as
      // separate top-level fields, not the nested storage response object.
      return {
        ...rendered,
        library: content.library,
        metadata: content.params.metadata,
        params: content.params.params
      };
    },

    async loadPlayerModel(contentId) {
      return player.render(contentId, user, language, {
        showDownloadButton: false
      });
    },

    async saveContent(contentId, body) {
      if (!isRecord(body) || !isRecord(body.params)
        || !isRecord(body.params.params)
        || !isRecord(body.params.metadata)) {
        const error = new TypeError('Malformed H5P editor save payload.');
        error.statusCode = 400;
        throw error;
      }
      const mainLibrary = toLibraryUbername(body.library);
      const saved = await editor.saveOrUpdateContentReturnMetaData(
        contentId,
        body.params.params,
        body.params.metadata,
        mainLibrary,
        user
      );
      if (!isRecord(saved) || !(typeof saved.id === 'string' || Number.isSafeInteger(saved.id))) {
        throw new Error('Lumi returned an invalid save result.');
      }
      return { contentId: String(saved.id), metadata: saved.metadata };
    }
  });
}
