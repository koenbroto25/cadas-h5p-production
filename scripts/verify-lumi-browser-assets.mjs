import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, lstatSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? '');
if (!process.argv[2]) throw new Error('Usage: node verify-lumi-browser-assets.mjs OUTPUT_DIR');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const safeRelative = (value) => typeof value === 'string' && value.length > 0
  && !path.isAbsolute(value) && !value.split(/[\\/]/).includes('..');

function collectFiles(dir, prefix = '') {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    const st = lstatSync(full);
    if (st.isSymbolicLink()) throw new Error(`Symlink is not allowed in asset bundle: ${rel}`);
    if (st.isDirectory()) out.push(...collectFiles(full, rel));
    else if (st.isFile()) {
      const bytes = readFileSync(full);
      out.push({ path: rel, bytes: bytes.length, sha256: sha(bytes) });
    } else throw new Error(`Unsupported asset entry: ${rel}`);
  }
  return out;
}

const player = readJson(path.join(root, 'provenance/playerAssetList.json'));
const editor = readJson(path.join(root, 'provenance/editorAssetList.json'));
const required = new Set();
for (const group of Object.values(player.scripts ?? {})) for (const p of group) required.add(`core/${p}`);
for (const group of Object.values(player.styles ?? {})) for (const p of group) required.add(`core/${p}`);
for (const p of editor.scripts?.core ?? []) required.add(`core/${p}`);
for (const p of editor.scripts?.integrationCore ?? []) required.add(`core/${p}`);
for (const p of editor.styles?.core ?? []) required.add(`core/${p}`);
for (const p of editor.scripts?.editor ?? []) required.add(`editor/${p}`);
for (const p of editor.styles?.editor ?? []) required.add(`editor/${p}`);

const missing = [];
for (const rel of [...required].sort()) {
  if (!safeRelative(rel)) throw new Error(`Unsafe manifest path: ${rel}`);
  try { if (!statSync(path.join(root, rel)).isFile()) missing.push(rel); }
  catch { missing.push(rel); }
}
if (missing.length) throw new Error(`Required Core/Editor assets missing:\\n${missing.join('\\n')}`);

const coreFiles = collectFiles(path.join(root, 'core'));
const editorFiles = collectFiles(path.join(root, 'editor'));
const refs = readJson(path.join(root, 'provenance/source-refs.json'));
const archiveHashes = readFileSync(path.join(root, 'provenance/source-archives.sha256'), 'utf8').trim().split('\\n');
const manifest = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  sources: refs,
  assetLists: {
    player: { path: 'provenance/playerAssetList.json', sha256: sha(readFileSync(path.join(root, 'provenance/playerAssetList.json'))) },
    editor: { path: 'provenance/editorAssetList.json', sha256: sha(readFileSync(path.join(root, 'provenance/editorAssetList.json'))) }
  },
  sourceArchiveSha256: archiveHashes,
  requiredPathCount: required.size,
  coreFileCount: coreFiles.length,
  editorFileCount: editorFiles.length,
  coreFiles,
  editorFiles,
  compatibility: 'CANDIDATE_NOT_BROWSER_ACCEPTED',
  legal: 'REVIEW_REQUIRED'
};
writeFileSync(path.join(root, 'provenance/asset-manifest.json'), JSON.stringify(manifest, null, 2) + '\\n');
console.log(JSON.stringify({
  requiredPathCount: required.size,
  coreFileCount: coreFiles.length,
  editorFileCount: editorFiles.length,
  compatibility: manifest.compatibility,
  legal: manifest.legal
}, null, 2));
