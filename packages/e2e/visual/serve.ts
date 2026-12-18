import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

function checkIsFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

const [folder, port] = process.argv.slice(2);
if (folder === undefined || port === undefined) {
  throw new Error('Usage: node serve.ts <folder> <port>');
}
const root = resolve(folder);

createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const requested = resolve(join(root, pathname));
  const isInside = requested === root || requested.startsWith(root + sep);
  const candidates = isInside
    ? [requested, `${requested}.html`, join(requested, 'index.html')]
    : [];
  const found = candidates.find(checkIsFile);
  const file = found ?? join(root, '404.html');
  response.writeHead(found === undefined ? 404 : 200, {
    'content-type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
  });
  createReadStream(file).pipe(response);
}).listen(Number(port));
