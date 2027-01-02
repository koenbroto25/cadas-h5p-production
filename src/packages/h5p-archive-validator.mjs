import { inflateRawSync } from 'node:zlib';

const DEFAULT_LIMITS = Object.freeze({
  maxArchiveBytes: 20 * 1024 * 1024,
  maxEntries: 256,
  maxEntryBytes: 8 * 1024 * 1024,
  maxTotalUncompressedBytes: 32 * 1024 * 1024,
  maxCompressionRatio: 100,
});
const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

function fail(message) { throw new Error('H5P_ARCHIVE_REJECTED: ' + message); }
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function validateExtraFields(buffer, start, length, label) {
  const end = start + length;
  if (end > buffer.length) fail(label + ' extra fields exceed archive bounds');
  let cursor = start;
  while (cursor < end) {
    if (cursor + 4 > end) fail('malformed ' + label + ' extra field header');
    const id = buffer.readUInt16LE(cursor);
    const size = buffer.readUInt16LE(cursor + 2);
    cursor += 4;
    if (cursor + size > end) fail('malformed ' + label + ' extra field length');
    // ZIP64 extra data is intentionally unsupported in this bounded PoC.
    if (id === 0x0001) fail('ZIP64 extra fields are not supported');
    cursor += size;
  }
  if (cursor !== end) fail('malformed ' + label + ' extra fields');
}
function safeName(raw) {
  if (!raw || raw.includes('\\') || raw.includes(String.fromCharCode(0)) || raw.startsWith('/') || /^[a-zA-Z]:/.test(raw)) fail('unsafe archive entry path');
  const normalized = raw.normalize('NFC');
  const parts = normalized.split('/');
  if (parts.some((part, index) => part === '..' || part === '.' || (part === '' && index !== parts.length - 1))) fail('unsafe archive entry path');
  if (parts.some((part) => part.length > 255)) fail('archive path segment too long');
  return normalized;
}
function findEocd(buffer) {
  const min = Math.max(0, buffer.length - 22 - 0xffff);
  for (let offset = buffer.length - 22; offset >= min; offset -= 1) {
    if (buffer.readUInt32LE(offset) === EOCD) {
      const commentLength = buffer.readUInt16LE(offset + 20);
      if (offset + 22 + commentLength === buffer.length) return offset;
    }
  }
  fail('ZIP end-of-central-directory record not found');
}

/**
 * Validates a bounded, non-encrypted ZIP-based H5P package without extracting it.
 * Supports stored and deflate entries. This is a defensive PoC validator, not
 * a complete ZIP implementation or malware scanner.
 */
export function validateH5pArchive(input, options = {}) {
  const limits = { ...DEFAULT_LIMITS, ...options };
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
  if (buffer.length < 22 || buffer.length > limits.maxArchiveBytes) fail('archive size outside allowed bounds');

  const eocdOffset = findEocd(buffer);
  const diskNumber = buffer.readUInt16LE(eocdOffset + 4);
  const centralDisk = buffer.readUInt16LE(eocdOffset + 6);
  const entriesOnDisk = buffer.readUInt16LE(eocdOffset + 8);
  const entryCount = buffer.readUInt16LE(eocdOffset + 10);
  const centralSize = buffer.readUInt32LE(eocdOffset + 12);
  const centralOffset = buffer.readUInt32LE(eocdOffset + 16);
  if (diskNumber !== 0 || centralDisk !== 0 || entriesOnDisk !== entryCount) fail('multi-disk ZIP is unsupported');
  if (entryCount === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) fail('ZIP64 is not supported by this PoC');
  if (entryCount < 1 || entryCount > limits.maxEntries) fail('archive entry count outside allowed bounds');
  if (centralOffset + centralSize !== eocdOffset) fail('central directory bounds are inconsistent');

  const files = new Map();
  const names = new Set();
  const localRanges = [];
  let cursor = centralOffset;
  let totalUncompressed = 0;

  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > eocdOffset || buffer.readUInt32LE(cursor) !== CENTRAL) fail('malformed central directory entry');
    const madeBy = buffer.readUInt16LE(cursor + 4);
    const flags = buffer.readUInt16LE(cursor + 8);
    const method = buffer.readUInt16LE(cursor + 10);
    const expectedCrc = buffer.readUInt32LE(cursor + 16);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const diskStart = buffer.readUInt16LE(cursor + 34);
    const externalAttributes = buffer.readUInt32LE(cursor + 38);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const recordEnd = cursor + 46 + nameLength + extraLength + commentLength;
    if (recordEnd > eocdOffset) fail('central directory entry exceeds archive bounds');
    validateExtraFields(buffer, cursor + 46 + nameLength, extraLength, 'central');
    if (diskStart !== 0 || localOffset === 0xffffffff || compressedSize === 0xffffffff || uncompressedSize === 0xffffffff) fail('split or ZIP64 entry is unsupported');
    if ((flags & 0x0001) !== 0 || (flags & 0x0040) !== 0) fail('encrypted entries are not supported');
    if (method !== 0 && method !== 8) fail('unsupported ZIP compression method');

    const nameBytes = buffer.subarray(cursor + 46, cursor + 46 + nameLength);
    const utf8Name = (flags & 0x0800) !== 0;
    let rawName;
    if (utf8Name) {
      rawName = nameBytes.toString('utf8');
      if (!Buffer.from(rawName, 'utf8').equals(nameBytes)) fail('invalid UTF-8 filename encoding');
    } else {
      // Accept ASCII names without the UTF-8 flag; reject ambiguous legacy bytes.
      if ([...nameBytes].some((byte) => byte > 0x7f)) fail('non-UTF-8 non-ASCII filenames are unsupported');
      rawName = nameBytes.toString('ascii');
    }
    const name = safeName(rawName);
    const foldedName = name.toLocaleLowerCase('en-US');
    if (names.has(foldedName)) fail('duplicate archive entry name');
    names.add(foldedName);

    // Unix file type bits are stored in the high 16 bits when created on Unix.
    const creatorSystem = madeBy >>> 8;
    const unixMode = externalAttributes >>> 16;
    if (creatorSystem === 3 && (unixMode & 0xf000) === 0xa000) fail('symbolic links are not allowed');

    if (uncompressedSize > limits.maxEntryBytes) fail('archive entry exceeds per-file size limit');
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > limits.maxTotalUncompressedBytes) fail('archive exceeds total uncompressed size limit');
    if (uncompressedSize > 0 && compressedSize === 0) fail('invalid zero-length compressed entry');
    if (compressedSize > 0 && uncompressedSize / compressedSize > limits.maxCompressionRatio) fail('archive compression ratio exceeds limit');

    if (localOffset + 30 > centralOffset || buffer.readUInt32LE(localOffset) !== LOCAL) fail('invalid local file header');
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const localNameStart = localOffset + 30;
    const localNameEnd = localNameStart + localNameLength;
    const localExtraStart = localNameEnd;
    const dataStart = localNameEnd + localExtraLength;
    validateExtraFields(buffer, localExtraStart, localExtraLength, 'local');
    const dataEnd = dataStart + compressedSize;
    if (localNameEnd > centralOffset || dataEnd > centralOffset) fail('compressed entry exceeds archive bounds');
    const localNameBytes = buffer.subarray(localNameStart, localNameEnd);
    if (!localNameBytes.equals(nameBytes)) fail('local and central filenames differ');
    const localFlags = buffer.readUInt16LE(localOffset + 6);
    const localMethod = buffer.readUInt16LE(localOffset + 8);
    if (localFlags !== flags || localMethod !== method) fail('local and central ZIP flags or methods differ');
    if ((flags & 0x0008) === 0) {
      const localCrc = buffer.readUInt32LE(localOffset + 14);
      const localCompressedSize = buffer.readUInt32LE(localOffset + 18);
      const localUncompressedSize = buffer.readUInt32LE(localOffset + 22);
      if (localCrc !== expectedCrc || localCompressedSize !== compressedSize || localUncompressedSize !== uncompressedSize) fail('local and central ZIP metadata differ');
    }

    let localRecordEnd = dataEnd;
    if ((flags & 0x0008) !== 0) {
      // Data descriptor follows the compressed payload. Both signature-prefixed
      // (16-byte) and signature-less (12-byte) ZIP descriptors are supported.
      if (localRecordEnd + 12 > centralOffset) fail('truncated ZIP data descriptor');
      const hasSignature = buffer.readUInt32LE(localRecordEnd) === 0x08074b50;
      const descriptorStart = localRecordEnd + (hasSignature ? 4 : 0);
      if (descriptorStart + 12 > centralOffset) fail('truncated ZIP data descriptor');
      const descriptorCrc = buffer.readUInt32LE(descriptorStart);
      const descriptorCompressed = buffer.readUInt32LE(descriptorStart + 4);
      const descriptorUncompressed = buffer.readUInt32LE(descriptorStart + 8);
      if (descriptorCrc !== expectedCrc || descriptorCompressed !== compressedSize || descriptorUncompressed !== uncompressedSize) fail('ZIP data descriptor metadata mismatch');
      localRecordEnd = descriptorStart + 12;
    }
    localRanges.push({ start: localOffset, end: localRecordEnd });
    const compressed = buffer.subarray(dataStart, dataEnd);
    let body;
    try {
      body = method === 0 ? Buffer.from(compressed) : inflateRawSync(compressed, { maxOutputLength: limits.maxEntryBytes });
    } catch {
      fail('entry decompression failed or exceeded output limit');
    }
    if (body.length !== uncompressedSize || crc32(body) !== expectedCrc) fail('entry size or CRC32 mismatch');
    if (!name.endsWith('/')) files.set(name, body);
    cursor = recordEnd;
  }
  if (cursor !== centralOffset + centralSize) fail('central directory size mismatch');
  localRanges.sort((a, b) => a.start - b.start);
  for (let index = 1; index < localRanges.length; index += 1) {
    if (localRanges[index].start < localRanges[index - 1].end) fail('overlapping ZIP local entry ranges');
  }

  const manifestBytes = files.get('h5p.json');
  if (!manifestBytes) fail('root h5p.json manifest is required');
  let manifest;
  try { manifest = JSON.parse(manifestBytes.toString('utf8')); }
  catch { fail('h5p.json is not valid JSON'); }
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) fail('h5p.json must be an object');
  if (typeof manifest.title !== 'string' || manifest.title.trim().length === 0) fail('manifest title is required');
  if (typeof manifest.mainLibrary !== 'string' || !/^[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)+$/.test(manifest.mainLibrary)) fail('manifest mainLibrary is invalid');
  if (!Array.isArray(manifest.preloadedDependencies)) fail('manifest preloadedDependencies must be an array');
  for (const dependency of manifest.preloadedDependencies) {
    if (!dependency || typeof dependency.machineName !== 'string' || !/^[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)+$/.test(dependency.machineName)
      || !Number.isSafeInteger(dependency.majorVersion) || dependency.majorVersion < 1
      || !Number.isSafeInteger(dependency.minorVersion) || dependency.minorVersion < 0) fail('manifest contains an invalid preloaded dependency');
  }
  if (!files.has('content/content.json')) fail('content/content.json is required');

  return Object.freeze({
    valid: true,
    entryCount,
    totalUncompressedBytes: totalUncompressed,
    files: Object.freeze([...files.keys()].sort()),
    manifest: Object.freeze({
      title: manifest.title,
      mainLibrary: manifest.mainLibrary,
      preloadedDependencies: Object.freeze(manifest.preloadedDependencies.map((item) => Object.freeze({ ...item }))),
    }),
  });
}
