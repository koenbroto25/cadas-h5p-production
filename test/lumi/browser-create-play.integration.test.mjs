import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { chromium } from 'playwright';

const fixturePath = process.env.H5P_FIXTURE_PATH;
const corePath = process.env.H5P_CORE_PATH;
const editorPath = process.env.H5P_EDITOR_PATH;
const enabled = process.env.H5P_BROWSER_TEST === '1' && Boolean(fixturePath && corePath && editorPath);
const here = path.dirname(fileURLToPath(import.meta.url));
const serverScript = path.resolve(here, '../../scripts/start-local-lumi-test-server.mjs');

async function startServer(dataDir) {
  const child = spawn(process.execPath, [serverScript], {
    env: { ...process.env, H5P_DATA_DIR: dataDir, H5P_CORE_PATH: corePath, H5P_EDITOR_PATH: editorPath, PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const port = await new Promise((resolve, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(new Error('Browser test server startup timed out. ' + stderr)), 30000);
    child.once('error', (error) => { clearTimeout(timeout); reject(error); });
    child.once('exit', (code) => { clearTimeout(timeout); reject(new Error('Browser test server exited (code ' + code + '). ' + stderr)); });
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      output += chunk;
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

async function findFrameContaining(page, text) {
  for (const frame of page.frames()) {
    const body = await frame.locator('body').innerText().catch(() => '');
    if (body.includes(text)) return frame;
  }
  return null;
}

async function waitForFrameContaining(page, text, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const frame = await findFrameContaining(page, text);
    if (frame) return frame;
    await page.waitForTimeout(200);
  }
  return null;
}

test('browser Create → Edit → Save → Reload → Preview → Play with real Lumi components', {
  skip: !enabled,
  timeout: 240000
}, async (t) => {
  const artifactDir = '/tmp/cadas-h5p-browser-artifacts';
  await mkdir(artifactDir, { recursive: true });
  const dataDir = await mkdtemp(path.join(tmpdir(), 'cadas-h5p-browser-'));
  let server;
  let browser;
  let page;
  let context;
  t.after(async () => {
    if (page) await page.screenshot({ path: path.join(artifactDir, 'last-page.png'), fullPage: true }).catch(() => {});
    if (context) await context.tracing.stop({ path: path.join(artifactDir, 'trace.zip') }).catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (server) await stopServer(server.child);
    await rm(dataDir, { recursive: true, force: true });
  });

  server = await startServer(dataDir);
  const app = request(server.baseUrl);
  const upload = await app.post('/h5p/ajax?action=library-upload').attach('h5p', fixturePath);
  assert.equal(upload.status, 200, JSON.stringify(upload.body));

  const content = JSON.parse(execFileSync('unzip', ['-p', fixturePath, 'content/content.json'], { encoding: 'utf8' }));
  const seed = await app.post('/api/editor').send({
    library: content.library,
    params: { params: content.params, metadata: content.metadata }
  });
  assert.equal(seed.status, 201, JSON.stringify(seed.body));
  const seedId = seed.body.contentId;

  browser = await chromium.launch({ headless: true });
  context = await browser.newContext();
  await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
  page = await context.newPage();
  const pageErrors = [];
  const failedRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('requestfailed', (req) => failedRequests.push({ url: req.url(), error: req.failure()?.errorText }));
  page.on('console', (message) => { if (message.type() === 'error') pageErrors.push(message.text()); });

  // Create a new content record in the browser using the real editor component,
  // preloaded with a valid synthetic MultiChoice model as an authoring template.
  await page.goto(server.baseUrl + '/__test/editor?templateId=' + encodeURIComponent(seedId));
  // A new H5P editor first presents the content-type chooser. Select the
  // already-installed MultiChoice library through the actual browser UI.
  const selectorFrame = await waitForFrameContaining(page, 'Multiple Choice');
  assert.ok(selectorFrame, 'new editor must show the installed content-type selector');
  await selectorFrame.getByRole('button', { name: 'Details', exact: true }).click();
  await page.screenshot({ path: path.join(artifactDir, 'content-type-details.png'), fullPage: true });
  const detailButtons = await selectorFrame.locator('button').allTextContents();
  console.log('H5P_CONTENT_TYPE_DETAIL_BUTTONS=' + JSON.stringify(detailButtons));
  // The Hub heading itself has the accessible name "Select content type" and
  // also matches broad role/name locators. Target the actual Use action inside
  // the MultiChoice detail panel, not the heading toggle.
  const useButton = selectorFrame.locator('.h5p-hub-content-type-detail button.h5p-hub-button-primary').filter({ hasText: /^Use$/ });
  await useButton.waitFor({ state: 'visible', timeout: 15000 });
  await useButton.click();
  await page.waitForFunction(
    () => window.__h5pEvents?.some((event) => event.type === 'editorloaded'),
    null,
    { timeout: 90000 }
  );
  await page.screenshot({ path: path.join(artifactDir, 'editor-loaded.png'), fullPage: true });
  const editorFrame = await findFrameContaining(page, 'Which number is even?');
  assert.ok(editorFrame, 'real H5P editor form must render the MultiChoice question in a browser frame');

  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForFunction(() => window.__h5pEvents?.some((event) => event.type === 'saved'), null, { timeout: 30000 });
  const createdId = await page.evaluate(() => window.__h5pSavedId);
  assert.ok(typeof createdId === 'string' && createdId.length > 0);
  assert.notEqual(createdId, seedId, 'browser Create must allocate a new content ID');

  // Open the just-created content in a fresh browser page and save it again.
  await page.goto(server.baseUrl + '/__test/editor?contentId=' + encodeURIComponent(createdId));
  await page.waitForFunction(() => window.__h5pEvents?.some((event) => event.type === 'editorloaded'), { timeout: 90000 });
  const editFrame = await findFrameContaining(page, 'Which number is even?');
  assert.ok(editFrame, 'existing content must reload in the real editor');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForFunction(() => window.__h5pEvents?.some((event) => event.type === 'saved'), { timeout: 30000 });
  assert.equal(await page.evaluate(() => window.__h5pSavedId), createdId);

  // Preview/Play using the actual Lumi player web component.
  await page.goto(server.baseUrl + '/__test/player?contentId=' + encodeURIComponent(createdId));
  await page.waitForFunction(() => window.__h5pEvents?.some((event) => event.type === 'initialized'), null, { timeout: 90000 });
  await page.screenshot({ path: path.join(artifactDir, 'player-initialized.png'), fullPage: true });
  const playerFrame = await findFrameContaining(page, 'Which number is even?');
  assert.ok(playerFrame, 'H5P MultiChoice activity must render in the browser player');

  await playerFrame.getByText('2', { exact: true }).click();
  await playerFrame.getByRole('button', { name: /Check/ }).click();
  await page.waitForFunction(() => window.__h5pEvents?.some((event) => event.type === 'xAPI'), { timeout: 30000 });
  const feedback = await playerFrame.locator('body').innerText();
  assert.match(feedback, /Correct/i, 'correct answer feedback must be rendered');
  const xapi = await page.evaluate(() => window.__h5pEvents.filter((event) => event.type === 'xAPI'));
  assert.ok(xapi.length > 0, 'player must emit an xAPI event');
  assert.equal(xapi.some((event) => event.verb?.includes('answered')), true);

  await page.screenshot({ path: path.join(artifactDir, 'player-answered.png'), fullPage: true });
  assert.deepEqual(pageErrors, [], 'browser console/page errors must be absent');
  assert.deepEqual(failedRequests, [], 'browser network requests must all succeed');
});
