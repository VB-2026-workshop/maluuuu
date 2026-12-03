import { execFile } from 'node:child_process';
import { cp, readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { plans } from './plans.mjs';

const packageRoot = process.argv[2] && resolve(process.argv[2]);
const bundler = process.argv[3] && resolve(process.argv[3]);
if (!packageRoot || !bundler) {
  throw new Error('Usage: node build.mjs <Three.js 0.183.2 package directory> <esbuild binary>');
}
const here = fileURLToPath(new URL('.', import.meta.url));
const destination = resolve(here, '..');
const originals = resolve(destination, '..');
const read = (dir, file) => readFile(join(dir, file), 'utf8');
const version = JSON.parse(await read(packageRoot, 'package.json')).version;
if (version !== '0.183.2') throw new Error('Expected Three.js 0.183.2, found ' + version);

const [template, viewer, model, section, license] = await Promise.all([
  read(here, 'viewer.template'), read(here, 'viewer.mjs'), read(here, 'model.mjs'), read(here, 'section.mjs'), read(packageRoot, 'LICENSE'),
]);
const embeddedPlans = await Promise.all(plans.map(async plan => ({
  ...plan,
  imageWidth: ['1F','4F'].includes(plan.id) ? 869 : 870,
  preview: 'data:image/jpeg;base64,' + (await readFile(join(originals, plan.image))).toString('base64'),
})));
const bootstrap = `
import { startViewer } from './viewer.mjs';

try {
  startViewer();
} catch (error) {
  const status = document.getElementById('message');
  status.hidden = false;
  status.textContent = '3D 模型載入失敗。請重新整理頁面，或使用上方按鈕下載 GLB 模型。';
  console.error(error);
}
`;

class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(result => {
      this.result = result;
      this.onloadend?.();
    }).catch(error => this.onerror?.(error));
  }
}
globalThis.FileReader = FileReader;
const temp = await mkdtemp(join(tmpdir(), 'residence-build-'));
try {
  const modules = join(temp, 'node_modules');
  const stagedThree = join(modules, 'three');
  await mkdir(join(stagedThree, 'examples', 'jsm'), { recursive: true });
  await Promise.all([
    cp(join(packageRoot, 'package.json'), join(stagedThree, 'package.json')),
    cp(join(packageRoot, 'build'), join(stagedThree, 'build'), { recursive: true }),
    cp(join(packageRoot, 'examples', 'jsm', 'controls'), join(stagedThree, 'examples', 'jsm', 'controls'), { recursive: true }),
    writeFile(join(temp, 'model.mjs'), model),
    writeFile(join(temp, 'section.mjs'), section),
    writeFile(join(temp, 'plans.mjs'), 'export const plans = ' + JSON.stringify(embeddedPlans)),
    writeFile(join(temp, 'viewer.mjs'), viewer),
    writeFile(join(temp, 'entry.mjs'), bootstrap),
  ]);
  const bundlePath = join(temp, 'viewer.js');
  await promisify(execFile)(bundler, [
    join(temp, 'entry.mjs'), '--bundle', '--platform=browser', '--format=iife',
    '--target=es2020', '--minify', '--outfile=' + bundlePath,
  ]);
  const script = (await readFile(bundlePath, 'utf8')).replace(/<\/script/gi, '<\\/script');
  const html = template.replace('<!-- VIEWER_SCRIPT -->', () =>
    '<!-- Three.js license\n' + license.trim() + '\n-->\n<script>\n' + script + '</script>');
  const exporterPath = join(packageRoot, 'examples/jsm/exporters/GLTFExporter.js');
  const [{ createBuilding }, { GLTFExporter }] = await Promise.all([
    import(pathToFileURL(join(temp, 'model.mjs'))), import(pathToFileURL(exporterPath)),
  ]);
  const { root } = createBuilding();
  const glb = await new GLTFExporter().parseAsync(root, { binary: true, trs: true });
  await Promise.all([
    writeFile(join(destination, 'index.html'), html.replace('__GLB_PATH__', './四層住宅.glb')),
    // Keep links to the former source page functional, including file:// previews.
    writeFile(join(here, 'viewer.html'), html.replace('__GLB_PATH__', '../四層住宅.glb')),
    writeFile(join(destination, '四層住宅.glb'), Buffer.from(glb)),
  ]);
  console.log('Created ' + basename(destination) + '/index.html, src/viewer.html, and 四層住宅.glb');
} finally {
  if (dirname(temp) === resolve(tmpdir()) && basename(temp).startsWith('residence-build-')) {
    await rm(temp, { recursive: true, force: true });
  }
}
