import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';

// Serves site/ the way GitHub Pages does: from a folder, "/page" from page.html, "/folder" sent on to
// "/folder/", and 404.html for the rest.

const basePath = process.env.SITE_BASE_PATH ?? '/pharmal';
const port = Number(process.env.PORT ?? 4173);
const site = new URL('../site/', import.meta.url);

const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

createServer(async (request, response) => {
  // Parsing the address also resolves "..", so nothing outside site/ can be reached.
  const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const inside = path.startsWith(`${basePath}/`) ? path.slice(basePath.length + 1) : undefined;

  if (path === basePath || (inside && !inside.endsWith('/') && (await isFile(`${inside}/index.html`)))) {
    response.writeHead(301, { location: `${path}/` }).end();
    return;
  }
  const candidates = inside === undefined ? [] : [inside, `${inside}.html`, `${inside}index.html`];
  for (const candidate of candidates) {
    if (await isFile(candidate)) return send(200, candidate);
  }
  return send(404, '404.html');

  async function send(status: number, file: string): Promise<void> {
    const body = await readFile(new URL(file, site));
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    // Safari only plays video from servers that answer requests for a part of a file.
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    if (status === 200 && range) {
      const start = Number(range[1]);
      const end = range[2] ? Number(range[2]) : body.length - 1;
      response.writeHead(206, { 'content-type': type, 'content-range': `bytes ${start}-${end}/${body.length}` });
      response.end(body.subarray(start, end + 1));
      return;
    }
    response.writeHead(status, { 'content-type': type, 'accept-ranges': 'bytes' }).end(body);
  }
}).listen(port, () => console.log(`PharmaL demo: http://localhost:${port}${basePath}/`));

async function isFile(path: string): Promise<boolean> {
  return (await stat(new URL(path, site)).catch(() => undefined))?.isFile() ?? false;
}
