import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalObjectStore } from '../../src/storage/local-object-store.mjs';
import { assertObjectStoreAdapter, verifyObjectStoreAdapterContract } from '../../src/storage/object-store-adapter.mjs';

test('enforces provider-neutral adapter methods', () => {
  assert.throws(() => assertObjectStoreAdapter({ put() {} }), /missing method: get/);
});

test('adapter contract passes with a fresh instance reading the same immutable store', async (t) => {
  const fixture = await LocalObjectStore.createTemporaryForTests();
  t.after(fixture.cleanup);
  const writer = fixture.store;
  const reopened = new LocalObjectStore({ rootDirectory: fixture.rootDirectory });
  const result = await verifyObjectStoreAdapterContract({
    adapter: writer,
    reopenedAdapter: reopened,
    key: 'h5p/contract-check/v1/package.h5p',
    bytes: Buffer.from('synthetic contract fixture'),
  });
  assert.equal(result.restartReadback, true);
  assert.equal(result.immutable, true);
});

test('concurrent identical creates are idempotent and concurrent conflicting creates have one winner', async (t) => {
  const fixture = await LocalObjectStore.createTemporaryForTests();
  t.after(fixture.cleanup);
  const store = fixture.store;
  const sameKey = 'h5p/concurrent-same/v1/package.h5p';
  const same = Buffer.from('identical bytes');
  const sameResults = await Promise.all(Array.from({ length: 8 }, () => store.put(sameKey, same)));
  assert.equal(sameResults.length, 8);
  assert.ok(sameResults.every((result) => result.checksumSha256 === sameResults[0].checksumSha256));

  const raceKey = 'h5p/concurrent-race/v1/package.h5p';
  const race = await Promise.allSettled([
    store.put(raceKey, Buffer.from('writer A')),
    store.put(raceKey, Buffer.from('writer B')),
  ]);
  assert.equal(race.filter((item) => item.status === 'fulfilled').length, 1);
  assert.equal(race.filter((item) => item.status === 'rejected' && /IMMUTABLE_OBJECT_CONFLICT/.test(String(item.reason))).length, 1);
});

test('read verifies the checksum against immutable metadata', async (t) => {
  const fixture = await LocalObjectStore.createTemporaryForTests();
  t.after(fixture.cleanup);
  const key = 'h5p/checksum-check/v1/package.h5p';
  const saved = await fixture.store.put(key, Buffer.from('original'));
  const file = fixture.store.resolveKey(key);
  const { writeFile } = await import('node:fs/promises');
  await writeFile(file, Buffer.from('tampered'));
  await assert.rejects(() => fixture.store.get(key, { expectedChecksumSha256: saved.checksumSha256 }), /OBJECT_CHECKSUM_MISMATCH/);
});

test('rejects symlinked object path components', async (t) => {
  const fixture = await LocalObjectStore.createTemporaryForTests();
  t.after(fixture.cleanup);
  const { mkdtemp, symlink } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const outside = await mkdtemp(path.join(tmpdir(), 'cadas-h5p-outside-'));
  t.after(async () => { const { rm } = await import('node:fs/promises'); await rm(outside, { recursive: true, force: true }); });
  await symlink(outside, path.join(fixture.rootDirectory, 'h5p'));
  await assert.rejects(() => fixture.store.put('h5p/escape/v1/package.h5p', Buffer.from('x')), /symlink/);
});
