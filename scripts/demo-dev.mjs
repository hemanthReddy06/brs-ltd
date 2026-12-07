import { spawn } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4000;
const customerPort = 5175;
const adminPort = 5174;

const customer = spawn('pnpm', ['--filter', '@brs/customer-web', 'dev'], {
  cwd: root,
  stdio: 'inherit',
});
const admin = spawn('pnpm', ['--filter', '@brs/admin', 'dev'], {
  cwd: root,
  stdio: 'inherit',
});

function stop() {
  customer.kill('SIGTERM');
  admin.kill('SIGTERM');
}

process.on('SIGINT', () => {
  stop();
  process.exit(0);
});
process.on('SIGTERM', () => {
  stop();
  process.exit(0);
});

await waitFor(customerPort);
await waitFor(adminPort);

const server = http.createServer((request, response) => {
  const target = request.url?.startsWith('/admin') ? adminPort : customerPort;
  const proxy = http.request(
    {
      hostname: '127.0.0.1',
      port: target,
      path: request.url,
      method: request.method,
      headers: { ...request.headers, host: `127.0.0.1:${target}` },
    },
    (upstream) => {
      response.writeHead(upstream.statusCode ?? 502, upstream.headers);
      upstream.pipe(response);
    },
  );
  proxy.on('error', () => {
    response.writeHead(502);
    response.end('Demo app is not ready.');
  });
  request.pipe(proxy);
});

server.on('upgrade', (request, socket, head) => {
  const target = request.url?.startsWith('/admin') ? adminPort : customerPort;
  const upstream = net.connect(target, '127.0.0.1', () => {
    const headers = Object.entries(request.headers)
      .map(
        ([key, value]) =>
          `${key}: ${Array.isArray(value) ? value.join(', ') : (value ?? '')}`,
      )
      .join('\r\n');
    upstream.write(
      `${request.method} ${request.url} HTTP/1.1\r\n${headers}\r\n\r\n`,
    );
    if (head.length > 0) upstream.write(head);
    upstream.pipe(socket);
    socket.pipe(upstream);
  });
  upstream.on('error', () => socket.destroy());
});

server.listen(port, '127.0.0.1', () => {
  console.log(`BRS Connect demo: http://localhost:${port}`);
  console.log(`Admin: http://localhost:${port}/admin/`);
});

async function waitFor(targetPort) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      await new Promise((resolve, reject) => {
        const request = http.get(
          `http://127.0.0.1:${targetPort}/`,
          (response) => {
            response.resume();
            resolve(undefined);
          },
        );
        request.on('error', reject);
      });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error(`Port ${targetPort} did not open.`);
}
