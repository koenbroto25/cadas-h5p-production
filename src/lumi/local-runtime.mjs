import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import {
  H5PConfig,
  H5PPlayer,
  fs as createFilesystemEditor,
  fsImplementations
} from '@lumieducation/h5p-server';
import { createLumiServerApi } from './server-api.mjs';
import { createLocalH5pHttpApp } from './local-http-server.mjs';

function assertUser(user) {
  if (!user || typeof user.id !== 'string' || !user.id
    || typeof user.name !== 'string' || !user.name) {
    throw new TypeError('A fixed server-owned synthetic user is required.');
  }
}

/**
 * Composes the real Lumi 11.0.46 editor, player and official AJAX router
 * around local filesystem storage. This factory is for isolated local PoC
 * use with synthetic content and identity only.
 */
export async function createLocalLumiRuntime({
  dataDir,
  corePath,
  editorPath,
  user,
  language = 'en',
  onError
}) {
  assertUser(user);
  if (typeof dataDir !== 'string' || !dataDir.trim()) {
    throw new TypeError('An explicit local data directory is required.');
  }
  if (typeof corePath !== 'string' || !corePath.trim()
    || typeof editorPath !== 'string' || !editorPath.trim()) {
    throw new TypeError('Pinned local H5P Core and Editor asset paths are required.');
  }

  const root = path.resolve(dataDir);
  const paths = Object.freeze({
    root,
    libraries: path.join(root, 'libraries'),
    temporary: path.join(root, 'temporary'),
    content: path.join(root, 'content'),
    userData: path.join(root, 'user-data')
  });
  await Promise.all(Object.values(paths).map((directory) => mkdir(directory, { recursive: true })));

  const serverUser = Object.freeze({ id: user.id, name: user.name, email: user.email });
  const permissionSystem = Object.freeze({
    async checkForContent(actingUser) {
      return actingUser?.id === serverUser.id;
    },
    async checkForUserData(actingUser, _permission, _contentId, affectedUserId) {
      return actingUser?.id === serverUser.id
        && (affectedUserId === undefined || affectedUserId === serverUser.id);
    },
    async checkForTemporaryFile(actingUser) {
      return actingUser?.id === serverUser.id;
    },
    async checkForGeneralAction(actingUser) {
      return actingUser?.id === serverUser.id;
    }
  });

  const config = new H5PConfig(undefined, {
    baseUrl: '/h5p',
    contentHubEnabled: false,
    fetchingDisabled: 1,
    sendUsageStatistics: false,
    coreApiVersion: { major: 1, minor: 28 },
    h5pVersion: '1.28.0',
    maxFileSize: 16 * 1024 * 1024,
    maxTotalSize: 64 * 1024 * 1024
  });
  await config.load();
  // These raster formats are required by the pinned official jQuery.ui library
  // (image sprites and the animated overlay). This is a narrow local synthetic
  // PoC extension; package validation remains enabled.
  config.libraryWhitelist = `${config.libraryWhitelist} png gif`;

  const contentUserDataStorage = new fsImplementations.FileContentUserDataStorage(paths.userData);
  const editor = createFilesystemEditor(
    config,
    paths.libraries,
    paths.temporary,
    paths.content,
    contentUserDataStorage,
    undefined,
    undefined,
    undefined,
    { permissionSystem }
  );
  const player = new H5PPlayer(
    editor.libraryStorage,
    editor.contentStorage,
    config,
    undefined,
    undefined,
    undefined,
    { permissionSystem },
    contentUserDataStorage
  );
  const api = createLumiServerApi({ editor, player, user: serverUser, language });
  const authorizeContentId = async (contentId, actingUser) => {
    if (actingUser?.id !== serverUser.id) {
      const error = new Error('Forbidden.');
      error.code = 'FORBIDDEN';
      throw error;
    }
    if (!(await editor.contentStorage.contentExists(contentId))) {
      const error = new Error('Content not found.');
      error.code = 'NOT_FOUND';
      throw error;
    }
  };

  const app = createLocalH5pHttpApp({
    editor,
    corePath: path.resolve(corePath),
    editorPath: path.resolve(editorPath),
    user: serverUser,
    api,
    authorizeContentId,
    onError
  });

  return Object.freeze({ app, api, config, editor, player, paths, user: serverUser });
}
