import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const directory = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const swaggerDirectory = dirname(require.resolve('swagger-ui-dist/package.json'));
const files = new Map([
  ['/', [join(directory, 'index.html'), 'text/html; charset=utf-8']],
  ['/swagger-initializer.js', [join(directory, 'swagger-initializer.js'), 'text/javascript; charset=utf-8']],
  ['/swagger-ui.css', [join(swaggerDirectory, 'swagger-ui.css'), 'text/css; charset=utf-8']],
  ['/swagger-ui-bundle.js', [join(swaggerDirectory, 'swagger-ui-bundle.js'), 'text/javascript; charset=utf-8']],
  ['/applications-swagger.yaml', [join(directory, '../../docs/frontend/mock-api/applications-swagger.yaml'), 'application/yaml; charset=utf-8']],
]);

const port = Number(process.env.SWAGGER_PORT ?? 4302);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('SWAGGER_PORT must be an integer between 1 and 65535.');
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const file = files.get(new URL(request.url ?? '/', 'http://127.0.0.1').pathname);
  if (!file) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }

  try {
    const body = await readFile(file[0]);
    response.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error('Failed to serve Swagger UI:', error);
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Failed to serve Swagger UI');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Swagger UI listening at http://127.0.0.1:${port}/`);
});
