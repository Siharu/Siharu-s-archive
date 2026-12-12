import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COSMIC_STAGES,
  CYGNUS_STARS,
  CYGNUS_EDGES,
  formatPowerOfTen,
  getStageTargetProgress,
  shouldTriggerBoundaryGlitch,
  evaluateCosmicStage,
} from './cosmic-voyage-logic.js';

test('formatPowerOfTen formats cosmic meter scales with superscripts', () => {
  assert.equal(formatPowerOfTen(19), '10¹⁹ m');
  assert.equal(formatPowerOfTen(12.2), '10¹² m');
  assert.equal(formatPowerOfTen(6.8), '10⁷ m');
});

test('Cygnus constellation geometry defines valid named star nodes and connected edges', () => {
  const ids = new Set(CYGNUS_STARS.map((s) => s.id));
  assert.ok(ids.has('deneb'));
  assert.ok(ids.has('sadr'));
  assert.ok(ids.has('albireo'));
  assert.ok(ids.has('cygx1'));
  for (const [a, b] of CYGNUS_EDGES) {
    assert.ok(ids.has(a), `Missing star ${a}`);
    assert.ok(ids.has(b), `Missing star ${b}`);
  }
});

test('evaluateCosmicStage progresses smoothly from Cygnus -> Warp -> Sol -> Earth', () => {
  const cygnus = evaluateCosmicStage(0.05);
  assert.equal(cygnus.stageId, 'cygnus');
  assert.equal(cygnus.cygnusOpacity, 1);
  assert.equal(cygnus.solOpacity, 0);
  assert.equal(cygnus.earthOpacity, 0);
  assert.ok(cygnus.exponent >= 18);

  const warp = evaluateCosmicStage(0.35);
  assert.equal(warp.stageId, 'warp');
  assert.ok(warp.warpIntensity > 0.7);

  const sol = evaluateCosmicStage(0.58);
  assert.equal(sol.stageId, 'sol');
  assert.equal(sol.solOpacity, 1);
  assert.equal(sol.cygnusOpacity, 0);
  assert.ok(sol.exponent >= 9 && sol.exponent <= 13);

  const earth = evaluateCosmicStage(0.86);
  assert.equal(earth.stageId, 'earth');
  assert.equal(earth.earthOpacity, 1);
  assert.equal(earth.solOpacity, 0);
  assert.ok(earth.exponent <= 8);
});

test('shouldTriggerBoundaryGlitch fires only when crossing cosmic scale boundaries', () => {
  assert.equal(shouldTriggerBoundaryGlitch(0.22, 0.27), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.45, 0.49), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.70, 0.74), true);
  assert.equal(shouldTriggerBoundaryGlitch(0.10, 0.14), false);
});

test('getStageTargetProgress resolves every stage id to its canonical scroll anchor', () => {
  for (const s of COSMIC_STAGES) {
    const target = getStageTargetProgress(s.id);
    const evaluated = evaluateCosmicStage(target);
    assert.equal(evaluated.stageId, s.id);
  }
});
