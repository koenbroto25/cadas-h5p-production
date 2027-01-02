import { createRequire } from 'node:module';
import path from 'node:path';
import { mkdir, stat } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const webpackRoot = process.env.WEBPACK_ROOT;
if (!webpackRoot) throw new Error('WEBPACK_ROOT must point to the pinned H5P.Components build-tool dependencies.');

const webpackPath = require.resolve('webpack', { paths: [webpackRoot] });
const webpack = require(webpackPath);
const packageMain = require.resolve('@lumieducation/h5p-webcomponents');
const packageRoot = path.resolve(path.dirname(packageMain), '../..');
const entry = path.join(packageRoot, 'build/es2015/index.js');
const outputFile = process.env.H5P_WEBCOMPONENTS_BUNDLE_OUT || '/tmp/cadas-h5p-webcomponents/h5p-webcomponents.bundle.js';
await mkdir(path.dirname(outputFile), { recursive: true });

const config = {
  mode: 'production',
  target: ['web', 'es2020'],
  entry,
  output: {
    path: path.dirname(outputFile),
    filename: path.basename(outputFile),
    library: { name: 'H5PWebComponents', type: 'window' },
    clean: true
  },
  devtool: false,
  optimization: { minimize: true }
};

const compiler = webpack(config);
const stats = await new Promise((resolve, reject) => {
  compiler.run((error, result) => error ? reject(error) : resolve(result));
});
await new Promise((resolve, reject) => compiler.close((error) => error ? reject(error) : resolve()));
if (stats.hasErrors()) {
  process.stderr.write(stats.toString({ all: false, errors: true, warnings: true }) + '\n');
  process.exitCode = 1;
  throw new Error('Webpack could not bundle the pinned Lumi Web Components entry.');
}
const output = await stat(outputFile);
if (output.size < 10000) throw new Error('Bundled Web Components output is unexpectedly small.');
process.stdout.write(JSON.stringify({
  entry,
  webpack: webpackPath,
  outputFile,
  bytes: output.size,
  hash: stats.hash
}) + '\n');
