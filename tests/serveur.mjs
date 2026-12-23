import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const racine = new URL('..', import.meta.url).pathname;
export const servir = (port = 0) => new Promise((ok) => {
  const s = createServer(async (q, r) => {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
    try { const f = await readFile(join(racine, p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }); r.end(f); } catch { r.writeHead(404); r.end(); }
  }).listen(port, '127.0.0.1', () => ok({ url: `http://localhost:${s.address().port}/`, fermer: () => s.close() }));
});
if (process.argv[1] === new URL(import.meta.url).pathname) servir(8080).then((s) => console.log(s.url));
