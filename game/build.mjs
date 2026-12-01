import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const path = name => new URL(name, import.meta.url);
const [template, styles, license, bundle] = await Promise.all([
  readFile(path('index.template.html'), 'utf8'),
  readFile(path('style.css'), 'utf8'),
  readFile(path('node_modules/three/LICENSE'), 'utf8'),
  build({
    entryPoints: [fileURLToPath(path('main.mjs'))],
    nodePaths: [fileURLToPath(path('node_modules'))],
    bundle: true,
    format: 'iife',
    target: 'es2020',
    minify: true,
    write: false,
  }),
]);

const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
await writeFile(path('index.html'), template
  .replace('<!-- STYLES -->', () => '<style>\n' + styles + '</style>')
  .replace('<!-- SCRIPT -->', () => '<!--\n' + license.trim() + '\n-->\n<script>\n' + script + '</script>'));
