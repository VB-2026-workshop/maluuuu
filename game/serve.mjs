import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const host = '127.0.0.1';
const port = 4174;
const entry = new URL('index.html', import.meta.url);

const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  if (path !== '/' && path !== '/index.html') {
    response.writeHead(404).end();
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  try {
    const page = await readFile(entry);
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': page.length,
      'Cache-Control': 'no-store',
    }).end(request.method === 'HEAD' ? undefined : page);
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
