import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'",
};

function sendText(req, res, status, text, headers) {
  res.writeHead(status, Object.assign({}, SECURITY_HEADERS, {
    'Content-Type': 'text/plain; charset=utf-8',
  }, headers || {}));
  res.end(req.method === 'HEAD' ? undefined : text);
}

function isInside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative));
}

function isPublicPath(relative) {
  const normalized = relative.split(path.sep).join('/');
  return normalized === 'index.html' || /^legacy-[a-z-]+\.html$/.test(normalized) ||
    normalized.startsWith('css/') || normalized.startsWith('js/');
}

function validHost(host) {
  if (!host) return false;
  const name = host.startsWith('[') ? host.slice(1, host.indexOf(']')) : host.split(':')[0];
  return name === '127.0.0.1' || name === 'localhost' || name === '::1';
}

export function createStaticServer(options) {
  const root = path.resolve(options?.root || ROOT);
  let rootRealPromise;
  return http.createServer(async function (req, res) {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendText(req, res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
        return;
      }
      if (!validHost(req.headers.host || '')) {
        sendText(req, res, 421, 'Misdirected request');
        return;
      }
      const rawPath = String(req.url || '/').split('?')[0];
      if (rawPath.includes('\0') || rawPath.includes('\\')) {
        sendText(req, res, 400, 'Bad request');
        return;
      }
      let decoded;
      try { decoded = decodeURIComponent(rawPath); } catch {
        sendText(req, res, 400, 'Bad request');
        return;
      }
      if (decoded.includes('\0') || decoded.includes('\\')) {
        sendText(req, res, 400, 'Bad request');
        return;
      }
      const relativeRequest = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
      const candidate = path.resolve(root, relativeRequest);
      if (!isInside(root, candidate)) {
        sendText(req, res, 403, 'Forbidden');
        return;
      }
      const relative = path.relative(root, candidate);
      if (!isPublicPath(relative)) {
        sendText(req, res, 404, 'Not found');
        return;
      }
      rootRealPromise ||= fs.promises.realpath(root);
      const rootReal = await rootRealPromise;
      let real;
      try { real = await fs.promises.realpath(candidate); } catch {
        sendText(req, res, 404, 'Not found');
        return;
      }
      if (!isInside(rootReal, real)) {
        sendText(req, res, 403, 'Forbidden');
        return;
      }
      const stat = await fs.promises.stat(real);
      if (!stat.isFile()) {
        sendText(req, res, 404, 'Not found');
        return;
      }
      const etag = 'W/"' + stat.size.toString(16) + '-' + Math.floor(stat.mtimeMs).toString(16) + '"';
      const headers = Object.assign({}, SECURITY_HEADERS, {
        'Content-Type': MIME[path.extname(real).toLowerCase()] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': 'no-cache',
        ETag: etag,
      });
      if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, headers);
        res.end();
        return;
      }
      res.writeHead(200, headers);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(real);
      stream.on('error', function () { if (!res.headersSent) sendText(req, res, 404, 'Not found'); else res.destroy(); });
      stream.pipe(res);
    } catch {
      if (!res.headersSent) sendText(req, res, 500, 'Internal server error');
      else res.destroy();
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 5178);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535');
  createStaticServer().listen(port, '127.0.0.1', function () {
    console.log('Archive Zero Demo running at http://127.0.0.1:' + port);
  });
}
