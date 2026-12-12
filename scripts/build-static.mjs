import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

// 1. Verify syntax of all first-party JS modules
const jsFiles = [
  'server.js',
  'plates-data.js',
  'radio-tuner-logic.js',
  'cosmic-voyage-logic.js',
  'cosmic-voyage.js',
  'webgl-stage.js',
  'sequence-reel.js',
  'studio-engine.js',
];
for (const file of jsFiles) {
  const full = path.join(ROOT, file);
  if (fs.existsSync(full)) {
    execFileSync(process.execPath, ['--check', full], { stdio: 'inherit' });
  }
}

// 2. Fresh dist/ output directory for Vercel static hosting
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const copyIfExists = (srcRel, destRel = srcRel) => {
  const src = path.join(ROOT, srcRel);
  const dest = path.join(DIST, destRel);
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
};

// 3. Copy single unified HTML, styles, scripts, and metadata
const rootFiles = [
  'index.html',
  'lusion.css',
  'plates-data.js',
  'radio-tuner-logic.js',
  'cosmic-voyage-logic.js',
  'cosmic-voyage.js',
  'webgl-stage.js',
  'sequence-reel.js',
  'studio-engine.js',
  'robots.txt',
  'sitemap.xml',
  'ads.txt',
  'google6186a73e2377e14f.html',
];
for (const file of rootFiles) {
  copyIfExists(file);
}

// 4. Mirror index.html as dist/404.html so Vercel unknown routes render the unified SPA 404 view
copyIfExists('index.html', '404.html');

// 5. Copy artwork and audio assets
copyIfExists('images');
copyIfExists('audio');

// 6. Bundle required client vendor libraries into dist/vendor/
copyIfExists('node_modules/gsap/dist', 'vendor/gsap');
copyIfExists('node_modules/lenis/dist', 'vendor/lenis');
copyIfExists('node_modules/three/build', 'vendor/three/build');
copyIfExists('node_modules/three/examples/jsm', 'vendor/three/examples/jsm');

console.log('Unified SPA static build complete -> dist/');
