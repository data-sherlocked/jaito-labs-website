// Local preview: serves site/ at http://localhost:8080 (or PORT), with clean URLs and the 404 page.
// Usage: npm run dev   (builds first)   or   node tools/serve.mjs
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../site/', import.meta.url));
const port = Number(process.env.PORT) || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };

const isFile = async p => { try { return (await stat(p)).isFile(); } catch { return false; } };

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(dir, path);
  if (!file.startsWith(dir.replace(/[/\\]$/, ''))) { res.writeHead(403).end(); return; }
  if (path.endsWith('/') || path.endsWith('\\')) file = join(file, 'index.html');
  else if (!extname(file) && await isFile(file + '.html')) file += '.html';
  let status = 200;
  if (!await isFile(file)) { status = 404; file = join(dir, '404.html'); }
  res.writeHead(status, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(await readFile(file));
}).listen(port, () => console.log(`Preview: http://localhost:${port}`));
