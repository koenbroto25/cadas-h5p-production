import express from 'express';
import fileUpload from 'express-fileupload';
import { tmpdir } from 'node:os';
import { h5pAjaxExpressRouter } from '@lumieducation/h5p-express';

const CONTENT_ID = /^(?:[A-Za-z0-9][A-Za-z0-9_-]{2,79}|[1-9]\\d{0,9})$/;
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function validateContentId(value) {
  if (typeof value !== 'string' || !CONTENT_ID.test(value)) {
    const error = new TypeError('Invalid content ID.');
    error.statusCode = 400;
    throw error;
  }
  return value;
}

function sendError(res, error, onError) {
  onError?.(error);
  const status = Number.isInteger(error?.statusCode) && error.statusCode >= 400 && error.statusCode < 500
    ? error.statusCode
    : error?.code === 'FORBIDDEN' ? 403
      : error?.code === 'NOT_FOUND' ? 404 : 500;
  // Never return exception messages, stack traces, paths or storage details.
  res.status(status).json({ error: status === 400 ? 'invalid_request' : status === 403 ? 'forbidden' : status === 404 ? 'not_found' : 'internal_error' });
}

function assertSaveRequest(body) {
  if (!isRecord(body) || !isRecord(body.params) || !isRecord(body.params.params)
    || !isRecord(body.params.metadata)
    || !(isRecord(body.library) || (typeof body.library === 'string' && body.library.trim()))) {
    const error = new TypeError('Malformed H5P save request.');
    error.statusCode = 400;
    throw error;
  }
}

/**
 * Creates the local-only HTTP boundary around Lumi's server objects.
 *
 * The caller must supply a fixed, server-owned synthetic IUser and API methods
 * backed by H5PEditor/H5PPlayer. Browser-supplied identity is never accepted.
 * This adapter is a PoC boundary, not production authentication or isolation.
 */
export function createLocalH5pHttpApp({
  editor,
  corePath,
  editorPath,
  user,
  api,
  authorizeContentId,
  ajaxRouter = h5pAjaxExpressRouter,
  uploadTempDir = tmpdir(),
  maxUploadBytes = 64 * 1024 * 1024,
  onError
}) {
  if (!editor || !corePath || !editorPath) throw new TypeError('Lumi editor and pinned Core/Editor asset paths are required.');
  if (!isRecord(user) || typeof user.id !== 'string' || !user.id || typeof user.name !== 'string') {
    throw new TypeError('A server-owned synthetic IUser is required.');
  }
  if (!api || typeof api.loadEditorModel !== 'function' || typeof api.loadPlayerModel !== 'function' || typeof api.saveContent !== 'function') {
    throw new TypeError('Lumi HTTP API methods are required.');
  }
  if (typeof authorizeContentId !== 'function') throw new TypeError('authorizeContentId must be a function.');
  if (onError !== undefined && typeof onError !== 'function') throw new TypeError('onError must be a function when supplied.');
  if (typeof ajaxRouter !== 'function') throw new TypeError('The official Lumi AJAX router is required.');
  if (typeof uploadTempDir !== 'string' || !uploadTempDir.trim()) throw new TypeError('A dedicated upload temp directory is required.');
  if (!Number.isSafeInteger(maxUploadBytes) || maxUploadBytes < 1) throw new TypeError('maxUploadBytes must be a positive safe integer.');

  const app = express();
  const serverUser = Object.freeze({ ...user });
  const translate = (errorId, replacements = {}) => {
    let message = String(errorId);
    for (const [key, value] of Object.entries(replacements)) message = message.replaceAll(`{${key}}`, String(value));
    return message;
  };

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb', strict: true }));
  // The official H5P editor sends AJAX form fields as
  // application/x-www-form-urlencoded (for example action=libraries). Without
  // this parser the Lumi router receives an empty req.body and rejects valid
  // browser requests as malformed-request. Multipart uploads remain handled
  // by express-fileupload below.
  app.use('/h5p', express.urlencoded({ extended: false, limit: '256kb', parameterLimit: 128 }));
  // Lumi's official AJAX controller reads multipart uploads from req.files.
  // Keep uploads on disk, bounded, and automatically cleaned after the response.
  app.use('/h5p', fileUpload({
    useTempFiles: true,
    tempFileDir: uploadTempDir,
    tempFilePermissions: 0o600,
    tempFileCleanup: true,
    abortOnLimit: true,
    responseOnLimit: 'Upload exceeds the configured size limit.',
    limits: { fileSize: maxUploadBytes, files: 2, fields: 32, fieldSize: 256 * 1024, parts: 34 },
    parseNested: false
  }));
  // Identity and translator are injected by the server for every request.
  // Any user-shaped browser fields or headers are ignored.
  app.use((req, _res, next) => {
    req.user = serverUser;
    req.t = translate;
    next();
  });

  const loadEditor = async (contentId, res) => {
    try {
      if (contentId !== undefined) {
        validateContentId(contentId);
        await authorizeContentId(contentId, serverUser, 'edit');
      }
      const model = await api.loadEditorModel(contentId, serverUser);
      if (!isRecord(model)) throw new Error('Invalid editor model from Lumi.');
      res.json(model);
    } catch (error) { sendError(res, error, onError); }
  };

  app.get('/api/editor', (_req, res) => loadEditor(undefined, res));
  app.get('/api/editor/:contentId', (req, res) => loadEditor(req.params.contentId, res));

  app.post('/api/editor', async (req, res) => {
    try {
      assertSaveRequest(req.body);
      const result = await api.saveContent(undefined, req.body, serverUser);
      if (!isRecord(result) || typeof result.contentId !== 'string') throw new Error('Invalid save result from Lumi.');
      validateContentId(result.contentId);
      res.status(201).json(result);
    } catch (error) { sendError(res, error, onError); }
  });

  app.post('/api/editor/:contentId', async (req, res) => {
    try {
      const requestedId = req.params.contentId;
      const isCreate = requestedId === 'new' || requestedId === 'undefined';
      const contentId = isCreate ? undefined : validateContentId(requestedId);
      if (contentId !== undefined) await authorizeContentId(contentId, serverUser, 'edit');
      assertSaveRequest(req.body);
      const result = await api.saveContent(contentId, req.body, serverUser);
      if (!isRecord(result) || typeof result.contentId !== 'string') {
        throw new Error('Lumi returned an invalid save result.');
      }
      if (contentId !== undefined && result.contentId !== contentId) {
        throw new Error('Lumi save result did not preserve the requested content ID.');
      }
      validateContentId(result.contentId);
      res.status(isCreate ? 201 : 200).json(result);
    } catch (error) { sendError(res, error, onError); }
  });

  app.get('/api/player/:contentId', async (req, res) => {
    try {
      const contentId = validateContentId(req.params.contentId);
      await authorizeContentId(contentId, serverUser, 'view');
      const model = await api.loadPlayerModel(contentId, serverUser);
      if (!isRecord(model)) throw new Error('Invalid player model from Lumi.');
      res.json(model);
    } catch (error) { sendError(res, error, onError); }
  });

  // The official Lumi router expects req.user and req.t. Its file routes are
  // mounted only after those server-owned values have been installed.
  app.use('/h5p', ajaxRouter(editor, corePath, editorPath));
  app.use((error, _req, res, _next) => {
    onError?.(error);
    sendError(res, error, onError);
  });
  return app;
}
