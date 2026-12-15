import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKDROP_THEMES,
  createSeededRng,
  resolveBackdropTheme,
  buildTornEdgePoints,
  buildRansomStrip,
  generateBackdropLayout,
} from './backdrop-collage-logic.js';

test('createSeededRng is deterministic and bounded in [0, 1)', () => {
  const a = createSeededRng(42);
  const b = createSeededRng(42);
  for (let i = 0; i < 20; i++) {
    const va = a();
    const vb = b();
    assert.equal(va, vb);
    assert.ok(va >= 0 && va < 1);
  }
});

test('resolveBackdropTheme returns known themes and falls back cleanly', () => {
  for (const key of BACKDROP_THEMES) {
    const cfg = resolveBackdropTheme(key);
    assert.equal(cfg.key, key);
    assert.ok(Array.isArray(cfg.words) && cfg.words.length > 0);
  }
  assert.equal(resolveBackdropTheme('unknown-theme').key, 'exhibition');
});

test('buildTornEdgePoints constructs a closed irregular perimeter around rectangle', () => {
  const rng = createSeededRng(99);
  const pts = buildTornEdgePoints(180, 120, rng, 20);
  assert.ok(pts.length >= 16);
  assert.equal(pts[0].x, 0);
  assert.equal(pts[0].y, 0);
  for (const pt of pts) {
    assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
    assert.ok(pt.x >= -10 && pt.x <= 190);
    assert.ok(pt.y >= -10 && pt.y <= 130);
  }
});

test('buildRansomStrip produces varied rotated letter chips and preserves spaces', () => {
  const rng = createSeededRng(777);
  const chips = buildRansomStrip('DEAD AIR', rng);
  assert.equal(chips.length, 8);
  assert.equal(chips[4].isSpace, true);
  const letterChips = chips.filter((c) => !c.isSpace);
  assert.equal(letterChips.length, 7);
  for (const chip of letterChips) {
    assert.ok(typeof chip.bg === 'string' && chip.bg.length > 0);
    assert.ok(Math.abs(chip.rotDeg) <= 7.5);
    assert.ok(chip.scale >= 0.85 && chip.scale <= 1.2);
  }
});

test('generateBackdropLayout produces rich, repeatable compositions and scales down for compact surfaces', () => {
  const desktopA = generateBackdropLayout({ theme: 'exhibition', width: 1440, height: 1200 });
  const desktopB = generateBackdropLayout({ theme: 'exhibition', width: 1440, height: 1200 });
  assert.deepEqual(desktopA, desktopB);
  assert.ok(desktopA.boxes.length >= 10);
  assert.ok(desktopA.papers.length >= 5);
  assert.ok(desktopA.ransomStrips.length >= 4);
  assert.ok(desktopA.towers.length >= 3);
  assert.ok(desktopA.motes.length >= 16);

  const compact = generateBackdropLayout({ theme: 'radio-card', width: 420, height: 300 });
  assert.ok(compact.boxes.length < desktopA.boxes.length);
  assert.ok(compact.papers.length >= 2);
});
