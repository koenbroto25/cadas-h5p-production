import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { validateH5pArchive } from '../../src/packages/h5p-archive-validator.mjs';

const fixturePath = process.env.H5P_FIXTURE_PATH;
const expectedAllLibraries = ['H5P.MultiChoice', 'FontAwesome', 'H5P.JoubelUI', 'H5P.Question', 'H5P.Components', 'H5P.Transition', 'H5P.FontIcons', 'jQuery.ui', 'H5PEditor.RangeList', 'H5PEditor.ShowWhen', 'H5PEditor.TableList'];
const expectedRuntime = [
  'H5P.MultiChoice', 'FontAwesome', 'H5P.JoubelUI', 'H5P.Question',
  'H5P.Components', 'H5P.Transition', 'H5P.FontIcons', 'jQuery.ui',
];

test('accepts the genuine-source synthetic MultiChoice package and complete runtime closure', {
  skip: !fixturePath,
}, () => {
  const archive = readFileSync(fixturePath);
  const result = validateH5pArchive(archive);
  assert.equal(result.valid, true);
  assert.equal(result.manifest.mainLibrary, 'H5P.MultiChoice');
  const dependencies = result.manifest.preloadedDependencies.map((item) => item.machineName);
  for (const name of expectedRuntime) assert.ok(dependencies.includes(name), `missing runtime dependency: ${name}`);
  for (const name of expectedAllLibraries) {
    const prefix = `${name}-`;
    assert.ok(result.files.some((path) => path.startsWith(prefix) && path.endsWith('/library.json')),
      `missing packaged library source: ${name}`);
  }
  for (const name of expectedRuntime) {
    const prefix = `${name}-`;
    assert.ok(result.files.some((path) => path.startsWith(prefix) && path.endsWith('/library.json')),
      `missing installed library source: ${name}`);
  }
  assert.ok(result.files.includes('content/content.json'));
  assert.ok(result.files.includes('H5P.Components-1.0/dist/h5p-components.js'));
  assert.ok(result.files.includes('H5P.Components-1.0/dist/h5p-components.css'));
  assert.equal(result.files.some((path) => /\/Documentation\//.test(path)), false,
    'source documentation must not be shipped in the runtime fixture');
  assert.equal(result.files.some((path) => /\.(?:yml|mjs)$/.test(path)), false,
    'repository build metadata must not be shipped in the runtime fixture');
  assert.ok(result.files.some((path) => path.endsWith('/LICENSE.txt')),
    'upstream license text must be retained in the package with an allowed text extension');
  assert.equal(createHash('sha256').update(archive).digest('hex').length, 64);
});
