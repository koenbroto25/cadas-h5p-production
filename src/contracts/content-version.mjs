const CONTENT_ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{2,79}$/;
const VERSION = /^v[1-9][0-9]*$/;
const SHA256 = /^[a-f0-9]{64}$/;
const MACHINE_NAME = /^[A-Za-z0-9]+(?:\\.[A-Za-z0-9]+)+$/;
const STATUSES = new Set(['draft', 'published', 'withdrawn']);
function validateObjectKey(key, contentId, version) {
  if (typeof key !== 'string' || key.length > 512 || key.includes('\\\\') || key.includes(String.fromCharCode(0))) return false;
  const parts = key.split('/');
  return parts.length >= 5 && parts.every((part) => part && part !== '.' && part !== '..' && /^[a-zA-Z0-9._-]+$/.test(part))
    && parts[0] === 'h5p' && parts[1] === contentId && parts[2] === version;
}
/** Validates immutable metadata; it does not inspect ZIP archives or prove H5P validity. */
export function validateContentVersion(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Content version metadata must be an object.');
  const required = ['contentId', 'version', 'objectKey', 'checksumSha256', 'contentType', 'createdAt'];
  for (const key of required) if (typeof input[key] !== 'string' || input[key].length === 0) throw new TypeError('Missing required field: ' + key);
  if (!CONTENT_ID.test(input.contentId)) throw new TypeError('Invalid contentId.');
  if (!VERSION.test(input.version)) throw new TypeError('Invalid immutable version.');
  if (!SHA256.test(input.checksumSha256)) throw new TypeError('Invalid SHA-256 checksum.');
  if (!validateObjectKey(input.objectKey, input.contentId, input.version)) throw new TypeError('Object key must be a safe path namespaced by content ID and immutable version.');
  if (!/^application\\/[a-z0-9.+-]+(?:;[ -~]*)?$/i.test(input.contentType) || /[\\r\\n]/.test(input.contentType)) throw new TypeError('Invalid content type.');
  if (Number.isNaN(Date.parse(input.createdAt))) throw new TypeError('Invalid createdAt timestamp.');
  const dependencies = input.dependencies || [];
  if (!Array.isArray(dependencies) || dependencies.some((item) => !item || typeof item.machineName !== 'string' || !MACHINE_NAME.test(item.machineName) || !Number.isSafeInteger(item.majorVersion) || item.majorVersion < 1 || !Number.isSafeInteger(item.minorVersion) || item.minorVersion < 0)) throw new TypeError('Invalid H5P library dependency list.');
  const status = input.status || 'draft';
  if (!STATUSES.has(status)) throw new TypeError('Invalid content version lifecycle status.');
  if (status === 'published' && typeof input.publishedAt !== 'string') throw new TypeError('publishedAt is required for a published version.');
  if (input.publishedAt !== undefined && (typeof input.publishedAt !== 'string' || Number.isNaN(Date.parse(input.publishedAt)))) throw new TypeError('Invalid publishedAt timestamp.');
  return Object.freeze({
    contentId: input.contentId, version: input.version, objectKey: input.objectKey,
    checksumSha256: input.checksumSha256, contentType: input.contentType,
    dependencies: Object.freeze(dependencies.map((item) => Object.freeze({ ...item }))),
    status, createdAt: new Date(input.createdAt).toISOString(),
    ...(input.publishedAt ? { publishedAt: new Date(input.publishedAt).toISOString() } : {}),
  });
}
