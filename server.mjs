import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 4174);
const openOnStart = process.argv.includes('--open');
const root = new URL('./', import.meta.url);
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/LICENSE', ['LICENSE', 'text/plain; charset=utf-8']],
  ['/LICENSES/MIT.txt', ['LICENSES/MIT.txt', 'text/plain; charset=utf-8']],
  ['/LICENSES/CC-BY-NC-SA-4.0.txt', ['LICENSES/CC-BY-NC-SA-4.0.txt', 'text/plain; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.mjs', ['app.mjs', 'text/javascript; charset=utf-8']],
  ['/course.mjs', ['course.mjs', 'text/javascript; charset=utf-8']],
  ['/practice.mjs', ['practice.mjs', 'text/javascript; charset=utf-8']],
  ['/study.mjs', ['study.mjs', 'text/javascript; charset=utf-8']],
  ['/assets/bologna.png', ['assets/bologna.png', 'image/png']],
]);

const server = createServer(async (request, response) => {
  const entry = files.get((request.url ?? '/').split('?')[0]);
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  if (!entry) {
    response.writeHead(404).end();
    return;
  }
  try {
    const [file, type] = entry;
    const body = await readFile(new URL(file, root));
    response.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-cache' });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error.message);
    response.writeHead(500).end();
  }
});

function openBrowser(url) {
  execFile(process.env.ComSpec ?? 'cmd.exe', ['/d', '/c', 'start', '', url], { windowsHide: true }, error => {
    if (error) console.error(`Open Monte Brè in your browser at ${url}`);
  });
}

async function isAppRunning(url) {
  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(2000) });
    return response.ok && await response.text() === await readFile(new URL('index.html', root), 'utf8');
  } catch {
    return false;
  }
}

server.on('error', async error => {
  const url = `http://${host}:${port}/`;
  if (error.code === 'EADDRINUSE') {
    if (openOnStart && await isAppRunning(url)) return openBrowser(url);
    console.error(`Port ${port} is already in use. Free the port and restart Monte Brè.`);
  } else console.error(error.message);
  process.exitCode = 1;
});

server.listen(port, host, () => {
  const url = `http://${host}:${server.address().port}/`;
  console.log(`Monte Brè: ${url}`);
  if (openOnStart) openBrowser(url);
});
