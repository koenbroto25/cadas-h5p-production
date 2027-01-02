import { createHash, randomUUID } from 'node:crypto';
import { copyFile, lstat, mkdir, mkdtemp, readFile, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const DEFAULT_MAX_BYTES = 50 * 1024 * 1024;
function normalizeObjectKey(key) {
  if (typeof key !== 'string' || key.length === 0 || key.length > 512) throw new TypeError('Object key must be a non-empty string up to 512 characters.');
  if (key.startsWith('/') || key.includes('\\\\') || key.includes(String.fromCharCode(0))) throw new TypeError('Object key contains an invalid path separator.');
  const segments = key.split('/');
  if (segments.some((part) => !part || part === '.' || part === '..' || !/^[a-zA-Z0-9._-]+$/.test(part))) throw new TypeError('Object key contains an unsafe path segment.');
  return segments.join('/');
}
function sha256(buffer) { return createHash('sha256').update(buffer).digest('hex'); }

/** Test-only local adapter. It is not a production durability or hostile-local-user boundary. */
export class LocalObjectStore {
  constructor({ rootDirectory, maxObjectBytes = DEFAULT_MAX_BYTES } = {}) {
    if (!rootDirectory) throw new TypeError('rootDirectory is required.');
    if (!Number.isSafeInteger(maxObjectBytes) || maxObjectBytes < 1) throw new TypeError('maxObjectBytes must be a positive safe integer.');
    this.rootDirectory = path.resolve(rootDirectory);
    this.maxObjectBytes = maxObjectBytes;
  }

  resolveKey(key) {
    const safeKey = normalizeObjectKey(key);
    const target = path.resolve(this.rootDirectory, ...safeKey.split('/'));
    if (!target.startsWith(this.rootDirectory + path.sep)) throw new TypeError('Object key escapes the storage root.');
    return target;
  }

  async ensureSafeParent(target, { create = false } = {}) {
    if (create) await mkdir(this.rootDirectory, { recursive: true });
    const rootInfo = await lstat(this.rootDirectory);
    if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) throw new Error('Storage root must be a real directory, not a symlink.');
    const relativeParent = path.relative(this.rootDirectory, path.dirname(target));
    let current = this.rootDirectory;
    for (const segment of relativeParent.split(path.sep).filter(Boolean)) {
      current = path.join(current, segment);
      try {
        const info = await lstat(current);
        if (info.isSymbolicLink() || !info.isDirectory()) throw new Error('Storage path contains a symlink or non-directory component.');
      } catch (error) {
        if (error.code !== 'ENOENT' || !create) throw error;
        try {
          await mkdir(current);
        } catch (mkdirError) {
          // Another concurrent writer may have created this directory.
          if (mkdirError.code !== 'EEXIST') throw mkdirError;
          const racedInfo = await lstat(current);
          if (racedInfo.isSymbolicLink() || !racedInfo.isDirectory()) {
            throw new Error('Storage path contains a symlink or non-directory component.');
          }
        }
      }
    }
  }

  async put(key, input, { contentType = 'application/octet-stream' } = {}) {
    const target = this.resolveKey(key);
    const body = Buffer.isBuffer(input) ? input : Buffer.from(input);
    if (body.byteLength > this.maxObjectBytes) throw new RangeError('Object exceeds configured size limit.');
    if (typeof contentType !== 'string' || contentType.length > 255 || contentType.includes(String.fromCharCode(13)) || contentType.includes(String.fromCharCode(10))) throw new TypeError('Invalid content type.');
    await this.ensureSafeParent(target, { create: true });
    const temporary = path.join(path.dirname(target), '.tmp-' + randomUUID());
    await writeFile(temporary, body, { flag: 'wx', mode: 0o600 });
    try {
      // COPYFILE_EXCL provides an atomic create-if-absent operation for this test adapter.
      await copyFile(temporary, target, 1);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const existingInfo = await lstat(target);
      if (existingInfo.isSymbolicLink() || !existingInfo.isFile()) throw new Error('Immutable object target is not a regular file.');
      const existing = await readFile(target);
      if (sha256(existing) !== sha256(body)) throw new Error('IMMUTABLE_OBJECT_CONFLICT: key already contains different bytes.');
    } finally {
      await unlink(temporary).catch(() => {});
    }
    return { key: normalizeObjectKey(key), size: body.byteLength, checksumSha256: sha256(body), contentType, immutable: true };
  }

  async get(key, { expectedChecksumSha256 } = {}) {
    const target = this.resolveKey(key);
    await this.ensureSafeParent(target);
    const info = await lstat(target);
    if (info.isSymbolicLink() || !info.isFile()) throw new Error('Stored object is not a regular file.');
    const body = await readFile(target);
    const checksumSha256 = sha256(body);
    if (expectedChecksumSha256 !== undefined && checksumSha256 !== expectedChecksumSha256) {
      throw new Error('OBJECT_CHECKSUM_MISMATCH: stored bytes do not match immutable metadata.');
    }
    return { body, size: body.byteLength, checksumSha256 };
  }

  async head(key) {
    const target = this.resolveKey(key);
    await this.ensureSafeParent(target);
    const info = await lstat(target);
    if (info.isSymbolicLink() || !info.isFile()) throw new Error('Stored object is not a regular file.');
    const body = await readFile(target);
    return { key: normalizeObjectKey(key), size: info.size, checksumSha256: sha256(body) };
  }

  static async createTemporaryForTests(options = {}) {
    const rootDirectory = await mkdtemp(path.join(tmpdir(), 'cadas-h5p-store-'));
    const store = new LocalObjectStore({ ...options, rootDirectory });
    return { store, rootDirectory, cleanup: () => rm(rootDirectory, { recursive: true, force: true }) };
  }
}
