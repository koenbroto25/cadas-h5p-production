import test from 'node:test';
import assert from 'node:assert/strict';
import { validateH5pArchive } from '../../src/packages/h5p-archive-validator.mjs';

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function makeZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const [name, value] of entries) {
    const nameBytes = Buffer.from(name, 'utf8');
    const body = Buffer.isBuffer(value) ? value : Buffer.from(value);
    const crc = crc32(body);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(body.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    localParts.push(local, nameBytes, body);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE((3 << 8) | 20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(body.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE((0o100644 * 0x10000) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBytes);
    offset += local.length + nameBytes.length + body.length;
  }
  const centralBytes = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBytes.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralBytes, eocd]);
}
const manifest = JSON.stringify({
  title: 'Synthetic Multiple Choice',
  mainLibrary: 'H5P.MultiChoice',
  preloadedDependencies: [{ machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 }],
});
const validEntries = [
  ['h5p.json', manifest],
  ['content/content.json', JSON.stringify({ question: 'Which number is even?', answers: [2, 3] })],
];

test('accepts a bounded ZIP H5P package with manifest and content', () => {
  const result = validateH5pArchive(makeZip(validEntries));
  assert.equal(result.valid, true);
  assert.equal(result.manifest.mainLibrary, 'H5P.MultiChoice');
  assert.deepEqual(result.files, ['content/content.json', 'h5p.json']);
});

test('rejects missing H5P manifest and malformed manifest', () => {
  assert.throws(() => validateH5pArchive(makeZip([['content/content.json', '{}']])), /h5p.json/);
  assert.throws(() => validateH5pArchive(makeZip([['h5p.json', '{bad'], ['content/content.json', '{}']])), /valid JSON/);
});

test('rejects traversal, absolute and duplicate paths', () => {
  for (const path of ['../escape.txt', '/absolute.txt', 'content/../escape.txt']) {
    assert.throws(() => validateH5pArchive(makeZip([...validEntries, [path, 'x']])), /unsafe archive entry path/);
  }
  assert.throws(() => validateH5pArchive(makeZip([...validEntries, ['H5P.JSON', manifest]])), /duplicate archive entry/);
});

test('rejects packages missing content.json or with invalid dependencies', () => {
  assert.throws(() => validateH5pArchive(makeZip([['h5p.json', manifest]])), /content\/content.json/);
  const bad = JSON.stringify({ title: 'Bad', mainLibrary: 'H5P.Bad', preloadedDependencies: [{ machineName: 'H5P.Bad', majorVersion: 0, minorVersion: 0 }] });
  assert.throws(() => validateH5pArchive(makeZip([['h5p.json', bad], ['content/content.json', '{}']])), /invalid preloaded dependency/);
});

test('enforces archive entry and uncompressed-size limits', () => {
  assert.throws(() => validateH5pArchive(makeZip(validEntries), { maxEntries: 1 }), /entry count/);
  assert.throws(() => validateH5pArchive(makeZip(validEntries), { maxEntryBytes: 8 }), /per-file size limit/);
});

test('rejects corrupt CRC and truncated archives', () => {
  const zip = makeZip(validEntries);
  const corrupt = Buffer.from(zip);
  corrupt[30 + Buffer.byteLength('h5p.json')] ^= 0xff;
  assert.throws(() => validateH5pArchive(corrupt), /CRC32 mismatch/);
  assert.throws(() => validateH5pArchive(zip.subarray(0, 20)), /archive size outside allowed bounds/);
});
