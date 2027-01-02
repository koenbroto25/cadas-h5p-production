import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { createLocalH5pHttpApp } from '../../src/lumi/local-http-server.mjs';

const syntheticUser = Object.freeze({ id: 'local-owner', name: 'CADAS Local Test', email: 'local@example.invalid' });
const validSave = {
  params: { params: { question: 'Choose the even number', answers: [2, 3] }, metadata: { title: 'Synthetic MCQ' } },
  library: { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 }
};

function makeApp(overrides = {}) {
  const calls = [];
  const api = {
    loadEditorModel: async (id, user) => { calls.push(['editor', id, user.id]); return { contentId: id ?? null, library: {}, metadata: {}, params: {} }; },
    loadPlayerModel: async (id, user) => { calls.push(['player', id, user.id]); return { contentId: id, scripts: [], styles: [] }; },
    saveContent: async (id, body, user) => { calls.push(['save', id, body, user.id]); return { contentId: id ?? 'content_001', metadata: { title: body.params.metadata.title } }; }
  };
  const ajaxRouter = () => {
    const router = express.Router();
    router.get('/probe', (req, res) => res.json({ userId: req.user.id, translation: req.t('probe') }));
    router.post('/form-probe', (req, res) => res.json(req.body));
    router.post('/upload-probe', (req, res) => res.json({
      userId: req.user.id,
      fileName: req.files?.file?.name,
      size: req.files?.file?.size,
      hasTempPath: Boolean(req.files?.file?.tempFilePath)
    }));
    return router;
  };
  const app = createLocalH5pHttpApp({
    editor: { config: {} },
    corePath: '/tmp/cadas-h5p-core',
    editorPath: '/tmp/cadas-h5p-editor',
    user: syntheticUser,
    api,
    authorizeContentId: async (id, user, permission) => {
      calls.push(['authorize', id, user.id, permission]);
      if (id === 'blocked_01') { const error = new Error('do not leak this'); error.code = 'FORBIDDEN'; throw error; }
    },
    ajaxRouter,
    ...overrides
  });
  return { app, calls };
}

test('local editor endpoint creates a model with server-owned synthetic identity', async () => {
  const { app, calls } = makeApp();
  const response = await request(app).get('/api/editor').set('x-user-id', 'attacker');
  assert.equal(response.status, 200);
  assert.equal(response.body.contentId, null);
  assert.deepEqual(calls[0], ['editor', undefined, syntheticUser.id]);
});

test('local save endpoint returns a server-assigned content ID', async () => {
  const { app, calls } = makeApp();
  const response = await request(app).post('/api/editor').send(validSave);
  assert.equal(response.status, 201);
  assert.equal(response.body.contentId, 'content_001');
  assert.deepEqual(calls[0], ['save', undefined, validSave, syntheticUser.id]);
});

test('existing editor and player endpoints authorize before loading', async () => {
  const { app, calls } = makeApp();
  const editor = await request(app).get('/api/editor/content_001');
  const player = await request(app).get('/api/player/content_001');
  assert.equal(editor.status, 200);
  assert.equal(player.status, 200);
  assert.ok(calls.some((call) => call[0] === 'authorize' && call[3] === 'edit'));
  assert.ok(calls.some((call) => call[0] === 'authorize' && call[3] === 'view'));
});

test('denies unauthorized content and does not leak internal error messages', async () => {
  const { app } = makeApp();
  const response = await request(app).get('/api/editor/blocked_01');
  assert.equal(response.status, 403);
  assert.deepEqual(response.body, { error: 'forbidden' });
  assert.equal(JSON.stringify(response.body).includes('do not leak this'), false);
});

test('rejects malformed IDs and save payloads', async () => {
  const { app } = makeApp();
  assert.equal((await request(app).get('/api/player/../escape')).status, 404);
  assert.equal((await request(app).get('/api/player/x')).status, 400);
  assert.equal((await request(app).post('/api/editor').send({ params: {} })).status, 400);
});

test('official Lumi AJAX router parses bracketed URL-encoded arrays', async () => {
  const { app } = makeApp();
  const response = await request(app)
    .post('/h5p/form-probe')
    .type('form')
    .send('libraries%5B%5D=H5P.MultiChoice+1.16&libraries%5B%5D=H5P.Image+1.1');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { libraries: ['H5P.MultiChoice 1.16', 'H5P.Image 1.1'] });
});

test('official AJAX router receives server-injected user and translator', async () => {
  const { app } = makeApp();
  const response = await request(app).get('/h5p/probe').set('x-user-id', 'attacker');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { userId: syntheticUser.id, translation: 'probe' });
});

test('requires server-owned identity and authorization functions', () => {
  assert.throws(() => makeApp({ user: { id: '', name: '' } }), /synthetic IUser/);
  assert.throws(() => makeApp({ authorizeContentId: null }), /authorizeContentId/);
});


test('official Lumi AJAX router receives bounded multipart files through req.files', async () => {
  const { app } = makeApp();
  const response = await request(app)
    .post('/h5p/upload-probe')
    .attach('file', Buffer.from('synthetic-h5p-upload'), 'fixture.bin');
  assert.equal(response.status, 200, JSON.stringify(response.body));
  assert.deepEqual(response.body, {
    userId: syntheticUser.id,
    fileName: 'fixture.bin',
    size: Buffer.byteLength('synthetic-h5p-upload'),
    hasTempPath: true
  });
});
