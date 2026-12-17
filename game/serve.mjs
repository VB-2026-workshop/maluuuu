import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const host = '127.0.0.1';
const port = 4174;
const pages = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/show.html', ['show.html', 'text/html; charset=utf-8']],
  ['/shore.html', ['shore.html', 'text/html; charset=utf-8']],
  ['/show-atlas.png', ['show-atlas.png', 'image/png']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json']],
  ...['icon-48.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']
    .map(name => ['/' + name, [name, 'image/png']]),
]);

const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const page = pages.get(path);
  if (!page) {
    response.writeHead(404).end();
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  try {
    const [filename, contentType] = page;
    const body = await readFile(new URL(filename, import.meta.url));
    response.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': body.length,
      'Cache-Control': 'no-store',
    }).end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error);
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      .end('找不到遊戲頁面，請先在 game 資料夾執行 pnpm build。');
  }
});

server.on('error', error => {
  console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => console.log(`http://${host}:${port}/`));
