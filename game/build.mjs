import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const path = name => new URL(name, import.meta.url);

async function buildPage(templateFile, styleFile, entry, destination, media = '') {
  const [template, styles, bundle] = await Promise.all([
    readFile(path(templateFile), 'utf8'),
    readFile(path(styleFile), 'utf8'),
    build({
      entryPoints: [fileURLToPath(path(entry))],
      nodePaths: [fileURLToPath(path('node_modules'))],
      bundle: true,
      format: 'iife',
      target: 'es2020',
      minify: true,
      write: false,
    }),
  ]);
  const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  await writeFile(path(destination), template
    .replace('<!-- STYLES -->', () => '<style>\n' + styles + '</style>')
    .replace('<!-- MEDIA -->', () => media)
    .replace('<!-- SCRIPT -->', () => '<script>\n' + script + '</script>'));
}

const contours = await readFile(path('site-contours.png'));
const [scream, cry] = await Promise.all(['ghost-scream.mp3', 'ghost-cry.ogg'].map(name=>readFile(path(name))));
const voices = {
  scream: 'data:audio/mpeg;base64,' + scream.toString('base64'),
  cry: 'data:audio/ogg;base64,' + cry.toString('base64'),
};
await Promise.all([
  buildPage('world.template.html', 'world.css', 'world.mjs', 'index.html', mediaScript(contours, undefined, voices)),
  buildPage('show.template.html', 'show.css', 'show.mjs', 'show.html', mediaScript(contours, await readApparition())),
  buildPage('index.template.html', 'style.css', 'main.mjs', 'shore.html'),
]);

async function readApparition() {
  try {
    return await readFile(path('show-apparition.png'));
  } catch (error) {
    if(error.code !== 'ENOENT') throw error;
    return null;
  }
}

function mediaScript(contours, apparition, voices) {
  const dataUrl = buffer => buffer ? 'data:image/png;base64,' + buffer.toString('base64') : '';
  const data = JSON.stringify({contours:dataUrl(contours), apparition:dataUrl(apparition), voices});
  return '<script type="application/json" id="show-media">' + data + '</script>';
}
