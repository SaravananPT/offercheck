// Zero-dependency static server for local preview and e2e tests. Mounts ./site under /offercheck/ like Pages.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const ROOT = process.env.SITE_DIR || 'site', PORT = +(process.env.PORT || 4173), PREFIX = process.env.PREFIX ?? '/offercheck';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (PREFIX && p.startsWith(PREFIX)) p = p.slice(PREFIX.length) || '/';
  let file = normalize(join(ROOT, p));
  if (!file.startsWith(normalize(ROOT))) { res.writeHead(403).end(); return; }
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404, { 'content-type': 'text/html' }).end(await readFile(join(ROOT, '404.html')).catch(() => 'not found')); }
}).listen(PORT, () => console.log(`serving ${ROOT} at http://localhost:${PORT}${PREFIX}/`));
