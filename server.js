import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const INDEX_HTML = path.join(__dirname, 'index.html');
const CANONICAL_ORIGIN = (process.env.APP_URL || '').replace(/\/+$/, '');

// Lightweight native gzip compression for HTML/CSS/JS/JSON/XML/SVG (cuts mobile bundle transfer by ~72%)
const COMPRESSIBLE_EXT = /\.(html|css|js|mjs|json|xml|txt|svg)$/i;
app.use((req, res, next) => {
  const accept = String(req.headers['accept-encoding'] || '');
  if (!accept.includes('gzip') || req.method !== 'GET') return next();
  if (!COMPRESSIBLE_EXT.test(req.path)) return next();

  let filePath = null;
  if (req.path.startsWith('/vendor/gsap/')) {
    filePath = path.join(__dirname, 'node_modules/gsap/dist', req.path.slice('/vendor/gsap/'.length));
  } else if (req.path.startsWith('/vendor/lenis/')) {
    filePath = path.join(__dirname, 'node_modules/lenis/dist', req.path.slice('/vendor/lenis/'.length));
  } else if (req.path.startsWith('/vendor/three/')) {
    filePath = path.join(__dirname, 'node_modules/three', req.path.slice('/vendor/three/'.length));
  } else {
    filePath = path.join(__dirname, req.path.replace(/^\/+/, ''));
  }

  const normalizedRoot = path.resolve(__dirname) + path.sep;
  const resolved = filePath ? path.resolve(filePath) : '';
  if (!resolved || !resolved.startsWith(normalizedRoot) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    return next();
  }

  // Respect blocked paths check by deferring to static handler for hidden/server files
  if (req.path.startsWith('/.') || req.path === '/server.js' || req.path === '/package.json' || req.path === '/package-lock.json') {
    return next();
  }
  filePath = resolved;

  const ext = path.extname(filePath).toLowerCase();
  const mime =
    ext === '.js' || ext === '.mjs'
      ? 'application/javascript; charset=utf-8'
      : ext === '.css'
        ? 'text/css; charset=utf-8'
        : ext === '.json'
          ? 'application/json; charset=utf-8'
          : ext === '.xml'
            ? 'application/xml; charset=utf-8'
            : ext === '.svg'
              ? 'image/svg+xml'
              : ext === '.txt'
                ? 'text/plain; charset=utf-8'
                : 'text/html; charset=utf-8';

  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Encoding', 'gzip');
  res.setHeader('Vary', 'Accept-Encoding');
  if (req.path.startsWith('/vendor/')) {
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
  } else {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  }
  const stream = fs.createReadStream(filePath).pipe(zlib.createGzip({ level: 6 }));
  stream.on('error', () => {
    if (!res.headersSent) next();
  });
  stream.pipe(res);
});

// Long-term caching for immutable media/vendor bundles; always revalidate app HTML/CSS/JS
app.use((req, res, next) => {
  if (req.path.startsWith('/images/') || req.path.startsWith('/audio/') || req.path.startsWith('/assets/') || req.path.startsWith('/vendor/')) {
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
  } else if (
    req.path.endsWith('.js') ||
    req.path.endsWith('.css') ||
    req.path.endsWith('.html') ||
    req.path === '/' ||
    req.path === '/gallery' ||
    req.path === '/about' ||
    req.path === '/game' ||
    req.path === '/play' ||
    req.path === '/radio' ||
    req.path === '/novel' ||
    req.path === '/transmissions' ||
    req.path === '/devlog'
  ) {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  }
  next();
});

// Block direct static exposure of server/config files and dotfiles
const BLOCKED_PREFIXES = ['/.github/', '/.aistudio/', '/node_modules/', '/audit,ideas,fixes/', '/scripts/'];
const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/vercel.json',
  '/.gitignore',
]);

app.use((req, res, next) => {
  const p = req.path;
  if (BLOCKED_FILES.has(p) || BLOCKED_PREFIXES.some((prefix) => p.startsWith(prefix)) || p.startsWith('/.')) {
    return res.status(404).sendFile(INDEX_HTML);
  }
  next();
});

// Local vendor libraries (Three.js, GSAP, Lenis)
app.use('/vendor/gsap', express.static(path.join(__dirname, 'node_modules/gsap/dist'), { maxAge: '7d' }));
app.use('/vendor/lenis', express.static(path.join(__dirname, 'node_modules/lenis/dist'), { maxAge: '7d' }));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three'), { maxAge: '7d' }));

// Serve uploaded public assets (audio/images) at /assets/*
app.use('/assets', express.static(path.join(__dirname, 'public/assets'), { maxAge: '30d' }));

// Pure static exhibition host (index: false so GET / always goes through gzipped sendSpaHtml)
app.use(express.static(__dirname, {
  index: false,
}));

function sendSpaHtml(req, res, statusCode = 200) {
  res.status(statusCode);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.setHeader('Vary', 'Accept-Encoding');

  let html = fs.readFileSync(INDEX_HTML, 'utf8');
  if (CANONICAL_ORIGIN) {
    html = html.replace(/https:\/\/siharu\.vercel\.app/g, CANONICAL_ORIGIN);
  }

  const accept = String(req.headers['accept-encoding'] || '');
  if (accept.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip');
    return res.end(zlib.gzipSync(html, { level: 6 }));
  }
  return res.end(html);
}

// Unified SPA routes rendered from single index.html
app.get(
  [
    '/',
    '/gallery',
    '/gallery.html',
    '/about',
    '/about.html',
    '/game',
    '/game.html',
    '/play',
    '/radio',
    '/radio.html',
    '/novel',
    '/novel.html',
    '/transmissions',
    '/transmissions.html',
    '/devlog',
  ],
  (req, res) => {
    sendSpaHtml(req, res, 200);
  }
);

// Unknown routes return 404 status with unified index.html (renders #view-not-found)
app.use((req, res) => {
  sendSpaHtml(req, res, 404);
});

app.use((err, _req, res, _next) => {
  console.error('[server] Error:', err?.message || err);
  if (!res.headersSent) {
    res.status(err?.status || 500).sendFile(INDEX_HTML);
  }
});

process.on('unhandledRejection', (reason) => console.error('[server] Unhandled rejection:', reason));
process.on('uncaughtException', (err) => console.error('[server] Uncaught exception:', err));

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[SIHARU] Single-page exhibition server listening on http://0.0.0.0:${PORT}`);
});

function shutdown(signal) {
  console.log(`[SIHARU] Received ${signal}, closing server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
