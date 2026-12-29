import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { validateH5pArchive } from '../../src/packages/h5p-archive-validator.mjs';

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeZip(entries, options = {}) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const entryOptions = options.entryOptions ?? {};
  for (const [name, value] of entries) {
    const config = entryOptions[name] ?? {};
    const nameBytes = config.nameBytes ?? Buffer.from(name, 'utf8');
    const body = Buffer.isBuffer(value) ? value : Buffer.from(value);
    const compressed = config.method === 8 ? deflateRawSync(body) : body;
    const method = config.method ?? 0;
    const crc = crc32(body);
    const flags = config.flags ?? (config.descriptor ? 0x0008 : 0x0800);
    const localExtra = config.localExtra ?? Buffer.alloc(0);
    const centralExtra = config.centralExtra ?? Buffer.alloc(0);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    if (!config.descriptor) {
      local.writeUInt32LE(crc, 14);
      local.writeUInt32LE(compressed.length, 18);
      local.writeUInt32LE(body.length, 22);
    }
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(localExtra.length, 28);
    localParts.push(local, nameBytes, localExtra, compressed);
    if (config.descriptor) {
      if (config.descriptorSignature) {
        const signature = Buffer.alloc(4);
        signature.writeUInt32LE(0x08074b50, 0);
        localParts.push(signature);
      }
      const descriptor = Buffer.alloc(12);
      descriptor.writeUInt32LE(config.badDescriptor ? (crc ^ 1) : crc, 0);
      descriptor.writeUInt32LE(compressed.length, 4);
      descriptor.writeUInt32LE(body.length, 8);
      localParts.push(descriptor);
    }

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE((3 << 8) | 20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(config.centralFlags ?? flags, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(body.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt16LE(centralExtra.length, 30);
    const mode = config.symlink ? 0o120777 : 0o100644;
    central.writeUInt32LE((mode * 0x10000) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBytes, centralExtra);
    offset += 30 + nameBytes.length + localExtra.length + compressed.length
      + (config.descriptor ? 12 + (config.descriptorSignature ? 4 : 0) : 0);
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

test('accepts both signed and unsigned ZIP data descriptors', () => {
  for (const descriptorSignature of [false, true]) {
    const zip = makeZip(validEntries, { entryOptions: {
      'h5p.json': { descriptor: true, descriptorSignature },
      'content/content.json': { descriptor: true, descriptorSignature },
    } });
    assert.equal(validateH5pArchive(zip).valid, true);
  }
});

test('rejects data descriptor metadata mismatch and truncated descriptor', () => {
  const bad = makeZip(validEntries, { entryOptions: { 'h5p.json': { descriptor: true, badDescriptor: true } } });
  assert.throws(() => validateH5pArchive(bad), /data descriptor metadata mismatch/);
  const good = makeZip(validEntries, { entryOptions: { 'h5p.json': { descriptor: true } } });
  const central = good.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  assert.throws(() => validateH5pArchive(good.subarray(0, central - 2)), /end-of-central-directory|archive size/);
});

test('rejects missing H5P manifest and malformed manifest', () => {
  assert.throws(() => validateH5pArchive(makeZip([['content/content.json', '{}']])), /h5p.json/);
  assert.throws(() => validateH5pArchive(makeZip([['h5p.json', '{bad'], ['content/content.json', '{}']])), /valid JSON/);
});

test('rejects traversal, absolute, duplicate and case-colliding paths', () => {
  for (const entryPath of ['../escape.txt', '/absolute.txt', 'content/../escape.txt']) {
    assert.throws(() => validateH5pArchive(makeZip([...validEntries, [entryPath, 'x']])), /unsafe archive entry path/);
  }
  assert.throws(() => validateH5pArchive(makeZip([...validEntries, ['H5P.JSON', manifest]])), /duplicate archive entry/);
});

test('rejects symlink entries and local/central flag disagreement', () => {
  const symlink = makeZip([...validEntries, ['content/link', 'target']], {
    entryOptions: { 'content/link': { symlink: true } },
  });
  assert.throws(() => validateH5pArchive(symlink), /symbolic links/);
  const mismatch = makeZip(validEntries, { entryOptions: { 'h5p.json': { centralFlags: 0 } } });
  assert.throws(() => validateH5pArchive(mismatch), /flags or methods differ/);
});

test('rejects malformed central and local extra fields', () => {
  const malformed = Buffer.from([0x34, 0x12, 0x05, 0x00, 0xaa]);
  const central = makeZip(validEntries, { entryOptions: { 'h5p.json': { centralExtra: malformed } } });
  assert.throws(() => validateH5pArchive(central), /malformed central extra field length/);
  const local = makeZip(validEntries, { entryOptions: { 'h5p.json': { localExtra: malformed } } });
  assert.throws(() => validateH5pArchive(local), /malformed local extra field length/);
});

test('rejects ZIP64 extra fields, encryption and unsupported compression methods', () => {
  const zip64Extra = Buffer.from([0x01, 0x00, 0x00, 0x00]);
  const zip64 = makeZip(validEntries, { entryOptions: { 'h5p.json': { centralExtra: zip64Extra } } });
  assert.throws(() => validateH5pArchive(zip64), /ZIP64 extra fields/);
  const encrypted = makeZip(validEntries, { entryOptions: { 'h5p.json': { flags: 0x0801 } } });
  assert.throws(() => validateH5pArchive(encrypted), /encrypted entries/);
  const unsupported = makeZip(validEntries, { entryOptions: { 'h5p.json': { method: 12 } } });
  assert.throws(() => validateH5pArchive(unsupported), /unsupported ZIP compression method/);
});

test('rejects invalid UTF-8 and ambiguous non-ASCII legacy filenames', () => {
  const invalidUtf8 = makeZip([...validEntries, ['content/extra', 'x']], {
    entryOptions: { 'content/extra': { nameBytes: Buffer.from([0x63, 0x6f, 0x6e, 0x74, 0x65, 0x6e, 0x74, 0x2f, 0xff]), flags: 0x0800 } },
  });
  assert.throws(() => validateH5pArchive(invalidUtf8), /invalid UTF-8 filename/);
  const legacy = makeZip([...validEntries, ['content/extra', 'x']], {
    entryOptions: { 'content/extra': { nameBytes: Buffer.from([0x63, 0x6f, 0x6e, 0x74, 0x65, 0x6e, 0x74, 0x2f, 0xff]), flags: 0 } },
  });
  assert.throws(() => validateH5pArchive(legacy), /non-UTF-8 non-ASCII/);
});

test('enforces entry count, per-file, total-size and compression-ratio limits', () => {
  assert.throws(() => validateH5pArchive(makeZip(validEntries), { maxEntries: 1 }), /entry count/);
  assert.throws(() => validateH5pArchive(makeZip(validEntries), { maxEntryBytes: 8 }), /per-file size limit/);
  assert.throws(() => validateH5pArchive(makeZip(validEntries), { maxTotalUncompressedBytes: 16 }), /total uncompressed size limit/);
  const bombPayload = Buffer.from('A'.repeat(20000));
  const bomb = makeZip([...validEntries, ['content/bomb.txt', bombPayload]], {
    entryOptions: { 'content/bomb.txt': { method: 8 } },
  });
  assert.throws(() => validateH5pArchive(bomb), /compression ratio/);
});

test('rejects packages missing content.json or with invalid dependencies', () => {
  assert.throws(() => validateH5pArchive(makeZip([['h5p.json', manifest]])), /content\/content.json/);
  const bad = JSON.stringify({ title: 'Bad', mainLibrary: 'H5P.Bad', preloadedDependencies: [{ machineName: 'H5P.Bad', majorVersion: 0, minorVersion: 0 }] });
  assert.throws(() => validateH5pArchive(makeZip([['h5p.json', bad], ['content/content.json', '{}']])), /invalid preloaded dependency/);
});

test('rejects corrupt CRC, truncated archives and descriptor record truncation', () => {
  const zip = makeZip(validEntries);
  const corrupt = Buffer.from(zip);
  corrupt[30 + Buffer.byteLength('h5p.json')] ^= 0xff;
  assert.throws(() => validateH5pArchive(corrupt), /CRC32 mismatch/);
  assert.throws(() => validateH5pArchive(zip.subarray(0, 20)), /archive size outside allowed bounds/);
  const descriptor = makeZip(validEntries, { entryOptions: { 'h5p.json': { descriptor: true } } });
  const centralOffset = descriptor.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  const cut = Buffer.from(descriptor);
  // Corrupt the descriptor signature/body while keeping the central directory structurally present.
  cut[centralOffset - 1] ^= 0xff;
  assert.throws(() => validateH5pArchive(cut), /data descriptor metadata mismatch/);
});
