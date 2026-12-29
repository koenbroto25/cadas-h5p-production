import test from 'node:test'; import assert from 'node:assert/strict';
import { LocalObjectStore } from '../../src/storage/local-object-store.mjs';
test('put/get/head preserve bytes and checksum across store instances', async (t) => {
  const fixture = await LocalObjectStore.createTemporaryForTests(); t.after(fixture.cleanup);
  const bytes = Buffer.from('synthetic H5P package fixture'); const key = 'h5p/demo-content/v1/package.h5p';
  const stored = await fixture.store.put(key, bytes, {contentType:'application/zip'});
  const restarted = new LocalObjectStore({rootDirectory:fixture.rootDirectory});
  const loaded = await restarted.get(key); const head = await restarted.head(key);
  assert.deepEqual(loaded.body,bytes); assert.equal(loaded.checksumSha256,stored.checksumSha256);
  assert.equal(head.checksumSha256,stored.checksumSha256); assert.equal(head.size,bytes.length);
});
test('same immutable key is idempotent for identical bytes', async (t) => {
  const f=await LocalObjectStore.createTemporaryForTests(); t.after(f.cleanup); const k='h5p/demo-content/v1/package.h5p';
  await f.store.put(k,Buffer.from('same')); await assert.doesNotReject(()=>f.store.put(k,Buffer.from('same')));
});
test('same immutable key rejects different bytes', async (t) => {
  const f=await LocalObjectStore.createTemporaryForTests(); t.after(f.cleanup); const k='h5p/demo-content/v1/package.h5p';
  await f.store.put(k,Buffer.from('first')); await assert.rejects(()=>f.store.put(k,Buffer.from('second')),/IMMUTABLE_OBJECT_CONFLICT/);
});
test('rejects traversal and malformed keys', async (t) => {
  const f=await LocalObjectStore.createTemporaryForTests(); t.after(f.cleanup);
  for (const k of ['../escape','/absolute','h5p//empty','h5p/./x','h5p/a/../../x','h5p\\\\x']) await assert.rejects(()=>f.store.put(k,Buffer.from('x')));
});
test('enforces object size and content-type header constraints', async (t) => {
  const f=await LocalObjectStore.createTemporaryForTests({maxObjectBytes:4}); t.after(f.cleanup);
  await assert.rejects(()=>f.store.put('h5p/demo/v1/a.h5p',Buffer.from('12345')),/size limit/);
  await assert.rejects(()=>f.store.put('h5p/demo/v1/a.h5p',Buffer.from('x'),{contentType:'text/plain\r\nX: y'}));
});
