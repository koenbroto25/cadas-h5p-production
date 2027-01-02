const REQUIRED_METHODS = Object.freeze(['put', 'get', 'head']);

/**
 * Runtime guard for the provider-neutral immutable object-store contract.
 * Implementations must support atomic create-if-absent, immutable conflict
 * detection, checksum-bearing reads and metadata inspection.
 */
export function assertObjectStoreAdapter(adapter) {
  if (!adapter || typeof adapter !== 'object') throw new TypeError('Object store adapter must be an object.');
  for (const method of REQUIRED_METHODS) {
    if (typeof adapter[method] !== 'function') throw new TypeError('Object store adapter is missing method: ' + method);
  }
  return adapter;
}

/** Execute the reusable contract against an adapter and a fresh/reopened instance. */
export async function verifyObjectStoreAdapterContract({
  adapter,
  reopenedAdapter = adapter,
  key,
  bytes,
  conflictingBytes = Buffer.from('different immutable bytes'),
}) {
  assertObjectStoreAdapter(adapter);
  assertObjectStoreAdapter(reopenedAdapter);
  if (typeof key !== 'string' || !key || !Buffer.isBuffer(bytes) || !Buffer.isBuffer(conflictingBytes)) {
    throw new TypeError('Contract requires a key and Buffer payloads.');
  }

  const created = await adapter.put(key, bytes, { contentType: 'application/zip' });
  if (created?.key !== key || created.size !== bytes.length || created.checksumSha256 !== checksum(bytes) || created.immutable !== true) {
    throw new Error('Object store adapter returned invalid immutable-create metadata.');
  }
  const loaded = await reopenedAdapter.get(key, { expectedChecksumSha256: created.checksumSha256 });
  if (!Buffer.isBuffer(loaded?.body) || !loaded.body.equals(bytes) || loaded.size !== bytes.length || loaded.checksumSha256 !== created.checksumSha256) {
    throw new Error('Object store adapter failed read-after-write or restart integrity.');
  }
  const head = await reopenedAdapter.head(key);
  if (head?.size !== bytes.length || head.checksumSha256 !== created.checksumSha256) {
    throw new Error('Object store adapter head metadata does not match stored bytes.');
  }
  const repeated = await adapter.put(key, bytes, { contentType: 'application/zip' });
  if (repeated.checksumSha256 !== created.checksumSha256) throw new Error('Identical immutable retry changed the object checksum.');

  let conflictRejected = false;
  try {
    await adapter.put(key, conflictingBytes, { contentType: 'application/zip' });
  } catch {
    conflictRejected = true;
  }
  if (!conflictRejected) throw new Error('Object store adapter accepted different bytes for an immutable key.');
  return Object.freeze({ key, size: bytes.length, checksumSha256: created.checksumSha256, immutable: true, restartReadback: true });
}

function checksum(bytes) {
  // Keep the contract module dependency-free; adapters remain responsible for SHA-256.
  return createHash(bytes);
}
function createHash(bytes) {
  // Node.js crypto is loaded statically by the ESM module below.
  return sha256(bytes);
}
import { createHash as nodeCreateHash } from 'node:crypto';
function sha256(bytes) {
  return nodeCreateHash('sha256').update(bytes).digest('hex');
}
