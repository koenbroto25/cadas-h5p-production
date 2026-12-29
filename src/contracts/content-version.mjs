const CONTENT_ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{2,79}$/;
const VERSION = /^v[1-9][0-9]*$/;
const SHA256 = /^[a-f0-9]{64}$/;
/** Validates metadata only; it does not inspect ZIP archives or prove H5P validity. */
export function validateContentVersion(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Content version metadata must be an object.');
  const required = ['contentId', 'version', 'objectKey', 'checksumSha256', 'contentType', 'createdAt'];
  for (const key of required) if (typeof input[key] !== 'string' || input[key].length === 0) throw new TypeError('Missing required field: ' + key);
  if (!CONTENT_ID.test(input.contentId)) throw new TypeError('Invalid contentId.');
  if (!VERSION.test(input.version)) throw new TypeError('Invalid immutable version.');
  if (!SHA256.test(input.checksumSha256)) throw new TypeError('Invalid SHA-256 checksum.');
  if (!input.objectKey.startsWith('h5p/' + input.contentId + '/' + input.version + '/')) throw new TypeError('Object key must be namespaced by content ID and immutable version.');
  if (!input.contentType.startsWith('application/')) throw new TypeError('Invalid content type.');
  if (Number.isNaN(Date.parse(input.createdAt))) throw new TypeError('Invalid createdAt timestamp.');
  const dependencies = input.dependencies || [];
  if (!Array.isArray(dependencies) || dependencies.some((item) => !item || typeof item.machineName !== 'string' || !Number.isSafeInteger(item.majorVersion) || item.majorVersion < 1 || !Number.isSafeInteger(item.minorVersion) || item.minorVersion < 0)) throw new TypeError('Invalid H5P library dependency list.');
  return Object.freeze({contentId:input.contentId,version:input.version,objectKey:input.objectKey,checksumSha256:input.checksumSha256,contentType:input.contentType,dependencies:dependencies.map((item)=>Object.freeze({...item})),status:input.status||'draft',createdAt:new Date(input.createdAt).toISOString()});
}
