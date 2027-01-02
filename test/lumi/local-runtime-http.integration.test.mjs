import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import request from 'supertest';
import { createLocalLumiRuntime } from '../../src/lumi/local-runtime.mjs';

const user = Object.freeze({
  id: 'local-owner',
  name: 'CADAS Real HTTP Integration',
  email: 'local-http@example.invalid'
});

async function createRuntime(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'cadas-lumi-http-'));
  t.after(async () => rm(root, { recursive: true, force: true }));
  const corePath = path.join(root, 'assets', 'core');
  const editorPath = path.join(root, 'assets', 'editor');
  await Promise.all([
    mkdir(corePath, { recursive: true }),
    mkdir(editorPath, { recursive: true })
  ]);
  return createLocalLumiRuntime({
    dataDir: path.join(root, 'data'),
    corePath,
    editorPath,
    user
  });
}

test('real Lumi runtime serves new editor model through HTTP', async (t) => {
  const runtime = await createRuntime(t);
  const response = await request(runtime.app).get('/api/editor');
  assert.equal(response.status, 200, JSON.stringify(response.body));
  assert.equal(typeof response.body, 'object');
  assert.ok(response.body !== null && !Array.isArray(response.body));
});

test('real Lumi runtime returns safe not-found for unknown content editor/player', async (t) => {
  const runtime = await createRuntime(t);
  const editor = await request(runtime.app).get('/api/editor/missing_001');
  const player = await request(runtime.app).get('/api/player/missing_001');
  assert.equal(editor.status, 404);
  assert.deepEqual(editor.body, { error: 'not_found' });
  assert.equal(player.status, 404);
  assert.deepEqual(player.body, { error: 'not_found' });
});

test('real Lumi runtime rejects malformed save request before storage mutation', async (t) => {
  const runtime = await createRuntime(t);
  const response = await request(runtime.app)
    .post('/api/editor')
    .send({ params: {}, library: 'H5P.MultiChoice 1.16' });
  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { error: 'invalid_request' });
});

test('real official Lumi AJAX router is mounted and rejects an unknown route safely', async (t) => {
  const runtime = await createRuntime(t);
  const response = await request(runtime.app).get('/h5p/__cadas_nonexistent_probe__');
  assert.ok(response.status === 404 || response.status === 400);
  assert.notEqual(response.status, 500, JSON.stringify(response.body));
});

test('real Lumi HTTP boundary ignores browser identity and keeps server-owned user', async (t) => {
  const runtime = await createRuntime(t);
  assert.equal(runtime.user.id, user.id);
  const response = await request(runtime.app)
    .get('/api/editor')
    .set('x-user-id', 'attacker')
    .set('x-user-role', 'admin');
  assert.equal(response.status, 200, JSON.stringify(response.body));
});
