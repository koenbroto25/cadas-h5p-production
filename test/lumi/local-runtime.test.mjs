import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, mkdir, rm, stat } from 'node:fs/promises';
import request from 'supertest';
import { H5PPlayer } from '@lumieducation/h5p-server';
import { createLocalLumiRuntime } from '../../src/lumi/local-runtime.mjs';

const syntheticUser = Object.freeze({
  id: 'local-owner',
  name: 'CADAS Local Runtime Test',
  email: 'local-runtime@example.invalid'
});

test('local runtime factory constructs real Lumi editor/player and one filesystem root', async (t) => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'cadas-lumi-runtime-'));
  t.after(async () => rm(tempRoot, { recursive: true, force: true }));

  const corePath = path.join(tempRoot, 'assets', 'core');
  const editorPath = path.join(tempRoot, 'assets', 'editor');
  await Promise.all([
    mkdir(corePath, { recursive: true }),
    mkdir(editorPath, { recursive: true })
  ]);

  const dataDir = path.join(tempRoot, 'runtime-data');
  const runtime = await createLocalLumiRuntime({
    dataDir,
    corePath,
    editorPath,
    user: syntheticUser
  });

  assert.ok(runtime.editor);
  assert.equal(typeof runtime.editor.render, 'function');
  assert.equal(typeof runtime.editor.getContent, 'function');
  assert.equal(typeof runtime.editor.saveOrUpdateContentReturnMetaData, 'function');
  assert.ok(runtime.player instanceof H5PPlayer);
  assert.equal(typeof runtime.player.render, 'function');
  assert.equal(typeof runtime.api.loadEditorModel, 'function');
  assert.equal(typeof runtime.api.loadPlayerModel, 'function');
  assert.equal(typeof runtime.api.saveContent, 'function');
  assert.equal(typeof runtime.app, 'function');

  assert.deepEqual(runtime.paths, {
    root: path.resolve(dataDir),
    libraries: path.join(path.resolve(dataDir), 'libraries'),
    temporary: path.join(path.resolve(dataDir), 'temporary'),
    content: path.join(path.resolve(dataDir), 'content'),
    userData: path.join(path.resolve(dataDir), 'user-data')
  });

  for (const directory of Object.values(runtime.paths)) {
    assert.equal((await stat(directory)).isDirectory(), true);
  }

  assert.equal(runtime.user.id, syntheticUser.id);
  assert.equal(runtime.config.contentHubEnabled, false);
  assert.equal(runtime.config.sendUsageStatistics, false);
  assert.equal(runtime.config.fetchingDisabled, 1);

  // The HTTP boundary is wired to the same constructed Lumi objects.
  const healthProbe = await request(runtime.app).get('/api/editor');
  assert.ok([200, 400, 404, 500].includes(healthProbe.status));
  assert.notEqual(healthProbe.status, 404, 'editor route must be mounted');
});
