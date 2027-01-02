import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';

const fixturePath = process.env.H5P_FIXTURE_PATH;
const corePath = process.env.H5P_CORE_PATH;
const editorPath = process.env.H5P_EDITOR_PATH;
const enabled = Boolean(fixturePath && corePath && editorPath);
const here = path.dirname(fileURLToPath(import.meta.url));
const serverScript = path.resolve(here, '../../scripts/start-local-lumi-test-server.mjs');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p4sAAAAASUVORK5CYII=', 'base64');

async function startServer(dataDir) {
  const child = spawn(process.execPath, [serverScript], {
    env: { ...process.env, H5P_DATA_DIR: dataDir, H5P_CORE_PATH: corePath, H5P_EDITOR_PATH: editorPath, PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; process.stderr.write(chunk); });
  const port = await new Promise((resolve, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(new Error('Server startup timed out. ' + stderr)), 30000);
    child.once('error', (error) => { clearTimeout(timeout); reject(error); });
    child.once('exit', (code) => { clearTimeout(timeout); reject(new Error('Server exited before ready (code ' + code + '). ' + stderr)); });
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      output += chunk;
      process.stdout.write(chunk);
      const match = output.match(/READY:(\d+)/);
      if (match) { clearTimeout(timeout); resolve(Number(match[1])); }
    });
  });
  return { child, baseUrl: 'http://127.0.0.1:' + port };
}

async function stopServer(child) {
  if (child.exitCode !== null) return;
  child.kill('SIGTERM');
  await new Promise((resolve) => {
    const timeout = setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 10000);
    child.once('exit', () => { clearTimeout(timeout); resolve(); });
  });
}

test('real Lumi HTTP upload, save/load, byte ranges and fresh-process restart', {
  skip: !enabled,
  timeout: 180000
}, async (t) => {
  const dataDir = await mkdtemp(path.join(tmpdir(), 'cadas-h5p-real-http-'));
  let first;
  let second;
  t.after(async () => {
    if (first) await stopServer(first.child);
    if (second) await stopServer(second.child);
    await rm(dataDir, { recursive: true, force: true });
  });

  first = await startServer(dataDir);
  const app = request(first.baseUrl);

  // Exercise Lumi's real uploadPackage through its official AJAX controller.
  const packageUpload = await app.post('/h5p/ajax?action=library-upload').attach('h5p', fixturePath);
  assert.equal(packageUpload.status, 200, JSON.stringify(packageUpload.body));
  const installed = await app.get('/h5p/ajax?action=libraries&machineName=H5P.MultiChoice&majorVersion=1&minorVersion=16&language=en');
  assert.equal(installed.status, 200, JSON.stringify(installed.body));

  const h5pMetadata = JSON.parse(execFileSync('unzip', ['-p', fixturePath, 'h5p.json'], { encoding: 'utf8' }));
  const content = JSON.parse(execFileSync('unzip', ['-p', fixturePath, 'content/content.json'], { encoding: 'utf8' }));
  const mainLibraryDependency = h5pMetadata.preloadedDependencies.find(
    (dependency) => dependency.machineName === h5pMetadata.mainLibrary
  );
  assert.ok(mainLibraryDependency, 'h5p.json must declare the main library in preloadedDependencies');
  const libraryUbername = h5pMetadata.mainLibrary + ' '
    + mainLibraryDependency.majorVersion + '.' + mainLibraryDependency.minorVersion;
  const save = await app.post('/api/editor').send({
    library: libraryUbername,
    params: { params: content.params, metadata: content.metadata }
  });
  assert.equal(save.status, 201, JSON.stringify(save.body));
  const contentId = save.body.contentId;
  assert.equal(typeof contentId, 'string');

  const editorBefore = await app.get('/api/editor/' + contentId);
  assert.equal(editorBefore.status, 200, JSON.stringify(editorBefore.body));
  assert.equal(editorBefore.body.library, libraryUbername);
  assert.equal(editorBefore.body.metadata.title, h5pMetadata.title);
  assert.match(editorBefore.body.params.question, /Which number is even/);

  const playerBefore = await app.get('/api/player/' + contentId);
  assert.equal(playerBefore.status, 200, JSON.stringify(playerBefore.body));
  assert.ok(playerBefore.body);

  const libraryFile = await app.get('/h5p/libraries/H5P.MultiChoice-1.16/js/multichoice.js');
  assert.equal(libraryFile.status, 200);
  assert.ok(libraryFile.text.includes('H5P.MultiChoice'));

  // Exercise multipart temporary-file upload and byte-range delivery.
  const tempUpload = await app.post('/h5p/ajax?action=files')
    .field('field', JSON.stringify({ type: 'image' }))
    .attach('file', png, { filename: 'tiny.png', contentType: 'image/png' });
  assert.equal(tempUpload.status, 200, JSON.stringify(tempUpload.body));
  const tempPath = String(tempUpload.body.path ?? '').replace(/#tmp$/, '');
  assert.ok(tempPath.length > 0);
  const tempRange = await app.get('/h5p/temp-files/' + tempPath).set('Range', 'bytes=0-7');
  assert.equal(tempRange.status, 206);
  assert.equal(tempRange.headers['content-range'], 'bytes 0-7/' + png.length);

  // Write a synthetic file through Lumi's storage interface, then test HTTP Range.
  const fixtureWrite = await app.post('/__test/content-file/' + contentId)
    .send({ filename: 'range.txt', content: '0123456789' });
  assert.equal(fixtureWrite.status, 201);
  const contentRange = await app.get('/h5p/content/' + contentId + '/range.txt').set('Range', 'bytes=2-5');
  assert.equal(contentRange.status, 206);
  assert.equal(contentRange.text, '2345');
  assert.equal(contentRange.headers['content-range'], 'bytes 2-5/10');

  // Process A exits. Process B gets a new runtime instance over the same root.
  await stopServer(first.child);
  first = undefined;
  second = await startServer(dataDir);
  const restarted = request(second.baseUrl);
  const editorAfter = await restarted.get('/api/editor/' + contentId);
  assert.equal(editorAfter.status, 200, JSON.stringify(editorAfter.body));
  assert.deepEqual(editorAfter.body.params, editorBefore.body.params);
  assert.deepEqual(editorAfter.body.metadata, editorBefore.body.metadata);
  assert.equal(editorAfter.body.library, editorBefore.body.library);
  const playerAfter = await restarted.get('/api/player/' + contentId);
  assert.equal(playerAfter.status, 200, JSON.stringify(playerAfter.body));
  assert.deepEqual(playerAfter.body, playerBefore.body);
});
