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
  let port;
  try {
    port = await new Promise((resolve, reject) => {
      let output = '';
      const timeout = setTimeout(() => {
        reject(new Error('Browser test server startup timed out. stdout=' + output + ' stderr=' + stderr));
      }, 30000);
      child.once('error', (error) => { clearTimeout(timeout); reject(error); });
      child.once('exit', (code, signal) => {
        clearTimeout(timeout);
        reject(new Error('Browser test server exited (code ' + code + ', signal ' + signal + '). stdout=' + output + ' stderr=' + stderr));
      });
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (chunk) => {
        output += chunk;
        const match = output.match(/READY:(\d+)/);
        if (match) { clearTimeout(timeout); resolve(Number(match[1])); }
      });
    });
  } catch (error) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      await new Promise((resolve) => {
        const forceKill = setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 5000);
        child.once('exit', () => { clearTimeout(forceKill); resolve(); });
      });
    }
    throw error;
  }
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

async function expectText(locator, expected) {
  await locator.waitFor({ state: 'visible', timeout: 10000 });
  await locator.evaluate((element, value) => {
    if ((element.innerText || element.textContent || '').trim() !== value) {
      throw new Error('Expected field value ' + value);
    }
  }, expected);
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
  const h5pAjaxRequests = [];
  page.on('request', (req) => {
    if (req.url().includes('/h5p/ajax')) h5pAjaxRequests.push(req.url());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('requestfailed', (req) => failedRequests.push({ url: req.url(), error: req.failure()?.errorText }));
  page.on('console', (message) => { if (message.type() === 'error') pageErrors.push(message.text()); });

  await page.goto(server.baseUrl + '/__test/editor?templateId=' + encodeURIComponent(seedId));
  assert.equal(new URL(page.url()).search, '', 'test routing query must be removed before Lumi initializes');
  const selectorFrame = await waitForFrameContaining(page, 'Multiple Choice');
  assert.ok(selectorFrame, 'new editor must show the installed content-type selector');
  await selectorFrame.getByRole('button', { name: 'Details', exact: true }).click();
  await page.screenshot({ path: path.join(artifactDir, 'content-type-details.png'), fullPage: true });
  const detailButtons = await selectorFrame.locator('button').allTextContents();
  console.log('H5P_CONTENT_TYPE_DETAIL_BUTTONS=' + JSON.stringify(detailButtons));
  const useButton = selectorFrame.locator('.h5p-hub-content-type-detail button.h5p-hub-button-primary').filter({ hasText: /^Use$/ });
  await useButton.waitFor({ state: 'visible', timeout: 15000 });
  await useButton.click();
  const editorFrame = await waitForFrameContaining(page, 'Title', 90000);
  assert.ok(editorFrame, 'real H5P MultiChoice editor form must render in a browser frame');
  await editorFrame.locator('.h5peditor-form').waitFor({ state: 'visible', timeout: 15000 });
  await editorFrame.locator('input[id^="field-extratitle"]').fill('CADAS Browser E2E');
  await editorFrame.locator('.field-name-question [contenteditable="true"]').fill('Which number is even?');
  const answerRows = editorFrame.locator('.field-name-text');
  await answerRows.nth(1).waitFor({ state: 'visible', timeout: 15000 });
  assert.ok(await answerRows.count() >= 2, 'MultiChoice must expose at least two answer rows');
  for (const [index, value] of [[0, '2'], [1, '3']]) {
    const row = answerRows.nth(index);
    const field = row.locator('.ck-editor__editable[contenteditable="true"]:visible, .ckeditor[contenteditable="true"]:visible').first();
    await field.waitFor({ state: 'visible', timeout: 15000 });
    await field.fill(value);
    // Lumi/CKEditor hides the original .ckeditor source node after it mounts
    // the live editable. Re-query the visible editor instead of asserting on
    // the now-hidden source element retained by the previous locator.
    const liveField = row.locator('.ck-editor__editable[contenteditable="true"]:visible, .ckeditor[contenteditable="true"]:visible').first();
    await expectText(liveField, value);
  }
  const correctBoxes = editorFrame.locator('.field-name-correct input[type="checkbox"]');
  await correctBoxes.first().check();
  assert.equal(await correctBoxes.count(), 2, 'exactly two answer correctness controls are expected');
  assert.equal(await correctBoxes.evaluateAll((boxes) => boxes.filter((box) => box.checked).length), 1,
    'exactly one MultiChoice answer must be marked correct');
  assert.deepEqual(
    await answerRows.evaluateAll((rows) => rows.map((row) => {
      const field = row.querySelector('.ck-editor__editable[contenteditable="true"]:not([style*="display: none"])') ||
        row.querySelector('.ckeditor[contenteditable="true"]:not([style*="display: none"])');
      return (field?.innerText || field?.textContent || '').trim();
    })),
    ['2', '3'],
    'both answer values must be present before Save'
  );
  const overallFeedback = editorFrame.locator('.field-name-overallFeedback input[placeholder="Fill in the feedback"]');
  await overallFeedback.fill('Good work. Your answer has been checked.');
  assert.equal(await overallFeedback.inputValue(), 'Good work. Your answer has been checked.',
    'required overall feedback must be completed before Save');
  await page.screenshot({ path: path.join(artifactDir, 'editor-loaded.png'), fullPage: true });

  const createSave = page.waitForResponse((response) =>
    response.url().endsWith('/api/editor') &&
    response.request().method() === 'POST' &&
    response.status() === 201,
    { timeout: 30000 }
  );
  await page.getByRole('button', { name: 'Save' }).click();
  const createSaveResponse = await createSave;
  const createSaveBody = await createSaveResponse.json();
  const createdId = createSaveBody.contentId;
  assert.ok(typeof createdId === 'string' && createdId.length > 0);
  assert.notEqual(createdId, seedId, 'browser Create must allocate a new content ID');
  assert.ok(h5pAjaxRequests.length > 0, 'Lumi must make its library AJAX request');
  assert.equal(h5pAjaxRequests.some((url) => /templateId|contentId/.test(url)), false,
    'Lumi AJAX requests must not contain page routing parameters');
  assert.equal(h5pAjaxRequests.some((url) => url.includes('?&')), false,
    'Lumi AJAX URL must not contain a malformed query separator');

  await page.goto(server.baseUrl + '/__test/editor?contentId=' + encodeURIComponent(createdId));
  const editFrame = await waitForFrameContaining(page, 'Title', 90000);
  assert.ok(editFrame, 'existing content must reload in the real editor');
  await editFrame.locator('.h5peditor-form').waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await editFrame.locator('.field-name-question [contenteditable="true"]').innerText(), 'Which number is even?');
  const editSave = page.waitForResponse((response) =>
    response.url().endsWith('/api/editor/' + encodeURIComponent(createdId)) &&
    response.request().method() === 'POST' &&
    response.status() === 200,
    { timeout: 30000 }
  );
  await page.getByRole('button', { name: 'Save' }).click();
  await editSave;

  await page.goto(server.baseUrl + '/__test/player?contentId=' + encodeURIComponent(createdId));
  const playerFrame = await waitForFrameContaining(page, 'Which number is even?', 90000);
  await page.screenshot({ path: path.join(artifactDir, 'player-initialized.png'), fullPage: true });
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
