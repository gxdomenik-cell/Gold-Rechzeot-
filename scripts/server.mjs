// Kleiner Testserver: liefert dist/ unter einem Unterordner aus, wie GitHub Pages.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const [port = '4180', basis = '/gute-rezepte/'] = process.argv.slice(2);
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
createServer((anfrage, antwort) => {
  const pfad = decodeURIComponent(new URL(anfrage.url, 'http://x').pathname);
  const datei = join('dist', normalize(`/${pfad.slice(basis.length) || 'index.html'}`));
  if (!pfad.startsWith(basis) || !existsSync(datei) || !statSync(datei).isFile()) return antwort.writeHead(404).end('Nicht gefunden');
  antwort.writeHead(200, { 'content-type': TYP[extname(datei)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
  createReadStream(datei).pipe(antwort);
}).listen(Number(port));
