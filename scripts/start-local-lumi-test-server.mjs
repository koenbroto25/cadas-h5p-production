import { Readable } from 'node:stream';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createLocalLumiRuntime } from '../src/lumi/local-runtime.mjs';

for (const key of ['H5P_DATA_DIR', 'H5P_CORE_PATH', 'H5P_EDITOR_PATH']) {
  if (!process.env[key]) throw new Error('Missing ' + key);
}
const runtime = await createLocalLumiRuntime({
  dataDir: process.env.H5P_DATA_DIR,
  corePath: process.env.H5P_CORE_PATH,
  editorPath: process.env.H5P_EDITOR_PATH,
  user: { id: 'cadas-synthetic-owner', name: 'CADAS Synthetic Owner', email: 'synthetic@example.invalid' },
  onError: (error) => console.error('TEST_HTTP_ERROR=' + (error?.stack ?? error?.message ?? String(error)))
});

// Diagnostic is confined to the test-only child process. It exposes safe
// Lumi error details to CI without changing the public HTTP error response.
const originalSave = runtime.editor.saveOrUpdateContentReturnMetaData.bind(runtime.editor);
runtime.editor.saveOrUpdateContentReturnMetaData = async (...args) => {
  try {
    return await originalSave(...args);
  } catch (error) {
    console.error('TEST_CONTENT_SAVE_DIAGNOSTIC=' + JSON.stringify({
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      cause: error.cause?.message,
      stack: error.stack
    }));
    throw error;
  }
};

// Diagnostic is confined to the test-only child process. It exposes the exact
// rejected package path to CI logs without weakening the HTTP error response.
console.log('TEST_LIBRARY_WHITELIST=' + runtime.config.libraryWhitelist);
const originalUploadPackage = runtime.editor.uploadPackage.bind(runtime.editor);
runtime.editor.uploadPackage = async (...args) => {
  try {
    return await originalUploadPackage(...args);
  } catch (error) {
    const details = typeof error.getErrors === 'function'
      ? error.getErrors().map((item) => ({
          errorId: item.errorId,
          replacements: item.replacements,
          message: item.message
        }))
      : [];
    console.error('TEST_PACKAGE_UPLOAD_DIAGNOSTIC=' + JSON.stringify({
      message: error.message,
      libraryWhitelist: runtime.config.libraryWhitelist,
      details
    }));
    throw error;
  }
};


const require = createRequire(import.meta.url);
const testScriptsDir = path.dirname(fileURLToPath(import.meta.url));
const webcomponentsBundle = process.env.H5P_WEBCOMPONENTS_BUNDLE
  ? path.resolve(process.env.H5P_WEBCOMPONENTS_BUNDLE)
  : require.resolve('@lumieducation/h5p-webcomponents');
runtime.app.get('/__test/webcomponents.js', (_req, res) => res.sendFile(webcomponentsBundle));
runtime.app.get('/__test/browser-page.js', (_req, res) =>
  res.sendFile(path.join(testScriptsDir, 'h5p-browser-test-page.js'))
);
runtime.app.get(['/__test/editor', '/__test/player'], (_req, res) =>
  res.sendFile(path.join(testScriptsDir, 'h5p-browser-test-page.html'))
);

// Test-only fixture writer. This process is launched only by the DB-free CI
// integration test and is not imported by the production application.
runtime.app.post('/__test/content-file/:contentId', async (req, res) => {
  try {
    const { filename, content } = req.body ?? {};
    if (typeof filename !== 'string' || typeof content !== 'string' || content.length > 4096) {
      return res.status(400).json({ error: 'invalid_test_fixture' });
    }
    await runtime.editor.contentStorage.addFile(
      req.params.contentId, filename, Readable.from(Buffer.from(content)), runtime.user
    );
    return res.sendStatus(201);
  } catch {
    return res.status(400).json({ error: 'fixture_write_failed' });
  }
});

const server = runtime.app.listen(Number(process.env.PORT ?? 0), '127.0.0.1', () => {
  process.stdout.write('READY:' + server.address().port + '\n');
});
const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
