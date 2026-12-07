import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const customerRoot = path.join(root, 'apps/customer-web/dist');
const adminRoot = path.join(root, 'apps/admin/dist');
const port = 4000;

const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const admin = url.pathname === '/admin' || url.pathname.startsWith('/admin/');
  const base = admin ? adminRoot : customerRoot;
  const relative = admin
    ? url.pathname.replace(/^\/admin/, '') || '/'
    : url.pathname;
  const filePath = safeFile(base, relative);
  if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    send(response, filePath);
    return;
  }
  send(response, path.join(base, 'index.html'));
});

server.listen(port, '127.0.0.1', () => {
  console.log(`BRS Connect preview: http://localhost:${port}`);
});

function safeFile(base, requestPath) {
  const decoded = decodeURIComponent(requestPath);
  const resolved = path.normalize(path.join(base, decoded));
  if (!resolved.startsWith(base)) return null;
  return resolved;
}

function send(response, filePath) {
  const extension = path.extname(filePath);
  response.writeHead(200, {
    'content-type': types[extension] ?? 'application/octet-stream',
  });
  fs.createReadStream(filePath).pipe(response);
}
