import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.xml', 'application/xml; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp']
]);

function respond(response, status, body, contentType = 'text/plain; charset=utf-8') {
  response.writeHead(status, {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': status === 200 ? 'no-cache' : 'no-store'
  });
  response.end(body);
}

export function createStaticServer({ root = process.cwd() } = {}) {
  const resolvedRoot = path.resolve(root);
  const rootPrefix = `${resolvedRoot}${path.sep}`;

  return createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      respond(response, 405, 'Method Not Allowed');
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    } catch {
      respond(response, 400, 'Bad Request');
      return;
    }

    const candidate = path.resolve(resolvedRoot, `.${pathname}`);
    if (candidate !== resolvedRoot && !candidate.startsWith(rootPrefix)) {
      respond(response, 403, 'Forbidden');
      return;
    }

    let filePath = candidate;
    try {
      const info = await stat(filePath);
      if (info.isDirectory()) filePath = path.join(filePath, 'index.html');
      const fileInfo = await stat(filePath);
      if (!fileInfo.isFile()) throw new Error('not a file');
      response.writeHead(200, {
        'Content-Type': MIME_TYPES.get(path.extname(filePath).toLowerCase()) || 'application/octet-stream',
        'Content-Length': fileInfo.size,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-cache'
      });
      if (request.method === 'HEAD') response.end();
      else createReadStream(filePath).pipe(response);
    } catch {
      respond(response, 404, 'Not Found');
    }
  });
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (import.meta.url === invokedPath) {
  const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const requestedPort = Number.parseInt(process.env.PORT || '4173', 10);
  const port = Number.isFinite(requestedPort) ? requestedPort : 4173;
  const server = createStaticServer({ root: projectRoot });
  server.listen(port, '127.0.0.1', () => {
    process.stdout.write(`Mawari Atelier: http://127.0.0.1:${port}\n`);
  });
}
