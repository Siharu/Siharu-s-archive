import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const INDEX_HTML = path.join(__dirname, 'index.html');
const CANONICAL_ORIGIN = (process.env.APP_URL || '').replace(/\/+$/, '');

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

// Pure static exhibition host (index: false so GET / always goes through cached sendSpaHtml)
app.use(express.static(__dirname, {
  index: false,
}));

let spaHtmlCache = { mtimeMs: 0, raw: '' };
function getSpaHtmlPayload() {
  const stat = fs.statSync(INDEX_HTML);
  if (spaHtmlCache.raw && spaHtmlCache.mtimeMs === stat.mtimeMs) {
    return spaHtmlCache.raw;
  }
  let html = fs.readFileSync(INDEX_HTML, 'utf8');
  if (CANONICAL_ORIGIN) {
    html = html.replace(/https:\/\/siharu\.vercel\.app/g, CANONICAL_ORIGIN);
  }
  spaHtmlCache = {
    mtimeMs: stat.mtimeMs,
    raw: html,
  };
  return spaHtmlCache.raw;
}

function sendSpaHtml(req, res, statusCode = 200) {
  res.status(statusCode);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');

  const html = getSpaHtmlPayload();
  if (req.method === 'HEAD') {
    res.setHeader('Content-Length', String(Buffer.byteLength(html, 'utf8')));
    return res.end();
  }
  return res.send(html);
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
