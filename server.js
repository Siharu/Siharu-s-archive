import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Long-term caching for immutable media/vendor bundles; always revalidate app HTML/CSS/JS
app.use((req, res, next) => {
  if (req.path.startsWith('/images/') || req.path.startsWith('/audio/') || req.path.startsWith('/vendor/')) {
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
  } else if (req.path.endsWith('.js') || req.path.endsWith('.css') || req.path.endsWith('.html') || req.path === '/') {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  }
  next();
});

// Block direct static exposure of server/config files and dotfiles
const BLOCKED_PREFIXES = ['/.github/', '/.aistudio/', '/node_modules/', '/audit,ideas,fixes/'];
const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/vercel.json',
  '/.gitignore',
  '/SIHARU_INTEGRATION.md',
]);

app.use((req, res, next) => {
  const p = req.path;
  if (BLOCKED_FILES.has(p) || BLOCKED_PREFIXES.some((prefix) => p.startsWith(prefix)) || p.startsWith('/.')) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }
  next();
});

// Local vendor libraries (Three.js, GSAP, Lenis)
app.use('/vendor/gsap', express.static(path.join(__dirname, 'node_modules/gsap/dist'), { maxAge: '7d' }));
app.use('/vendor/lenis', express.static(path.join(__dirname, 'node_modules/lenis/dist'), { maxAge: '7d' }));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three'), { maxAge: '7d' }));

// Pure static exhibition host
app.use(express.static(__dirname, {
  extensions: ['html'],
  index: 'index.html',
}));

// Fallback 404 exhibition page
app.use((_req, res) => {
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});

app.use((err, _req, res, _next) => {
  console.error('[server] Error:', err?.message || err);
  if (!res.headersSent) {
    res.status(err?.status || 500).sendFile(path.join(__dirname, '404.html'));
  }
});

process.on('unhandledRejection', (reason) => console.error('[server] Unhandled rejection:', reason));
process.on('uncaughtException', (err) => console.error('[server] Uncaught exception:', err));

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[SIHARU] Static exhibition server listening on http://0.0.0.0:${PORT}`);
});

function shutdown(signal) {
  console.log(`[SIHARU] Received ${signal}, closing server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
