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
const recordings = {scream:'scream.mp3',cry:'cry.ogg',breath:'breath.mp3',gasp:'gasp.mp3',shriek:'shriek.mp3',wail:'wail.mp3'};
const voices=Object.fromEntries(await Promise.all(Object.entries(recordings).map(async ([key,name])=>{
  const bytes=await readFile(path('ghost-'+name));
  return [key,`data:audio/${name.endsWith('.ogg')?'ogg':'mpeg'};base64,`+bytes.toString('base64')];
})));
const broadcast=await readFile(path('camp-broadcast.wav'));
voices.broadcast=`data:audio/wav;base64,${broadcast.toString('base64')}`;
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
