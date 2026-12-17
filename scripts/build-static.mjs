import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

// 1. Verify syntax of all first-party JS modules
const clientJsFiles = [
  'plates-data.js',
  'archive-content.js',
  'radio-tuner-logic.js',
  'cosmic-voyage-logic.js',
  'cosmic-assets.js',
  'cosmic-voyage.js',
  'cosmic-voyage-mobile.js',
  'slider-logic.js',
  'chromatic-sliders.js',
  'fluid-motion-logic.js',
  'fluid-motion.js',
  'gallery-fx-logic.js',
  'gallery-fx.js',
  'menu-piano-logic.js',
  'menu-piano.js',
  'backdrop-collage-logic.js',
  'backdrop-collage.js',
  'card-dioramas-logic.js',
  'diorama-webgl-pool.js',
  'foliage-system-3d.js',
  'game-diorama-3d.js',
  'radio-deck-3d.js',
  'webgl-stage.js',
  'sequence-reel.js',
  'sequence-reel-mobile.js',
  'studio-engine.js',
];
const jsFiles = ['server.js', ...clientJsFiles];

for (const file of jsFiles) {
  const full = path.join(ROOT, file);
  if (fs.existsSync(full)) {
    execFileSync(process.execPath, ['--check', full], { stdio: 'inherit' });
  }
}

// 2. Fresh dist/ output directory for static hosting
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const copyIfExists = (srcRel, destRel = srcRel) => {
  const src = path.join(ROOT, srcRel);
  const dest = path.join(DIST, destRel);
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
};

// 3. Copy single unified HTML, styles, all client scripts, and metadata
const rootFiles = [
  'index.html',
  'lusion.css',
  ...clientJsFiles,
  'robots.txt',
  'sitemap.xml',
  'ads.txt',
  'google6186a73e2377e14f.html',
];
for (const file of rootFiles) {
  copyIfExists(file);
}

// 4. Mirror index.html as dist/404.html so unknown routes render the unified SPA 404 view
copyIfExists('index.html', '404.html');

// 5. Copy artwork and audio assets
copyIfExists('images');
copyIfExists('audio');
copyIfExists('public/assets', 'assets');

// 6. Bundle required client vendor libraries into dist/vendor/
copyIfExists('node_modules/gsap/dist', 'vendor/gsap');
copyIfExists('node_modules/lenis/dist', 'vendor/lenis');
copyIfExists('node_modules/three/build', 'vendor/three/build');
copyIfExists('node_modules/three/examples/jsm', 'vendor/three/examples/jsm');

// 7. Import integrity check: fail the build if any copied JS module imports a missing local file
const importRe = /from\s+['"](\/[^'"?]+\.m?js)(?:\?[^'"]*)?['"]/g;
for (const file of clientJsFiles) {
  const distFile = path.join(DIST, file);
  if (!fs.existsSync(distFile)) {
    throw new Error(`[build-static] Missing expected client module in dist/: ${file}`);
  }
  const src = fs.readFileSync(distFile, 'utf8');
  let m;
  while ((m = importRe.exec(src)) !== null) {
    const importedRel = m[1].replace(/^\//, '');
    const importedAbs = path.join(DIST, importedRel);
    if (!fs.existsSync(importedAbs)) {
      throw new Error(`[build-static] Broken import in ${file}: /${importedRel} not found in dist/`);
    }
  }
}

console.log(`Unified SPA static build complete -> dist/ (${clientJsFiles.length} client modules verified)`);
