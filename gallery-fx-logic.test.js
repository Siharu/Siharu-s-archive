import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GALLERY_FX_MODES,
  resolvePlateFxProfile,
  computeRainTilt,
  evaluateFrequencyWave,
  evaluateNoiseBurst,
  normalizeScrollEnergy,
} from './gallery-fx-logic.js';

test('resolvePlateFxProfile returns distinct focused profiles for every mode and disables FX for none', () => {
  const validPrimaries = ['none', 'rain', 'water', 'frequency', 'noise', 'heat', 'dust', 'bokeh', 'film'];
  for (const mode of GALLERY_FX_MODES) {
    const p = resolvePlateFxProfile(mode);
    assert.ok(validPrimaries.includes(p.primary), `unexpected primary ${p.primary} for ${mode}`);
    assert.ok(p.rainWeight >= 0 && p.rainWeight <= 1);
    assert.ok(p.freqWeight >= 0 && p.freqWeight <= 1);
    assert.ok(p.noiseWeight >= 0 && p.noiseWeight <= 1);
    assert.equal(p.accentRgb.length, 3);
  }
  const none = resolvePlateFxProfile('none');
  assert.equal(none.effectType, 'none');
  assert.equal(none.rainWeight, 0);
  assert.equal(none.freqWeight, 0);
  assert.equal(none.noiseWeight, 0);
  assert.equal(none.rainCount, 0);

  // Non-rain modes must not inject rain streaks
  for (const dryMode of ['water', 'frequency', 'glitch', 'heat', 'dust', 'bokeh', 'film']) {
    assert.equal(resolvePlateFxProfile(dryMode).rainWeight, 0);
    assert.equal(resolvePlateFxProfile(dryMode).rainCount, 0);
  }

  assert.equal(resolvePlateFxProfile('rain').effectType, 'rain');
  assert.equal(resolvePlateFxProfile('water').effectType, 'water');
  assert.equal(resolvePlateFxProfile('frequency').effectType, 'frequency');
  assert.equal(resolvePlateFxProfile('glitch').effectType, 'glitch');
  assert.equal(resolvePlateFxProfile('heat').effectType, 'heat');
  assert.equal(resolvePlateFxProfile('dust').effectType, 'dust');
  assert.equal(resolvePlateFxProfile('bokeh').effectType, 'bokeh');
  assert.equal(resolvePlateFxProfile('film').effectType, 'film');
});

test('computeRainTilt responds smoothly to pointer wind and scroll velocity within safe bounds', () => {
  const neutral = computeRainTilt(-0.2, 0, 0);
  assert.equal(neutral, -0.2);

  const windRight = computeRainTilt(-0.2, 0.5, 0);
  assert.ok(windRight > neutral);

  const fastDownScroll = computeRainTilt(-0.2, 0, 1);
  assert.ok(fastDownScroll < neutral);

  const extreme = computeRainTilt(-0.5, -2, 4);
  assert.ok(extreme >= -0.62 && extreme <= 0.45);
});

test('evaluateFrequencyWave anchors cleanly at frame edges and amplifies with hover/audio', () => {
  assert.equal(evaluateFrequencyWave(0, { time: 1.2, hover: 1, audioEnergy: 1 }), 0);
  assert.equal(evaluateFrequencyWave(1, { time: 1.2, hover: 1, audioEnergy: 1 }), 0);

  let idlePeak = 0;
  let activePeak = 0;
  for (let i = 1; i < 40; i++) {
    const u = i / 40;
    idlePeak = Math.max(idlePeak, Math.abs(evaluateFrequencyWave(u, { time: 2.5, hover: 0, audioEnergy: 0 })));
    activePeak = Math.max(
      activePeak,
      Math.abs(evaluateFrequencyWave(u, { time: 2.5, hover: 1, audioEnergy: 0.85, pointerX: 0.5 }))
    );
  }
  assert.ok(activePeak > idlePeak, `expected activePeak (${activePeak}) > idlePeak (${idlePeak})`);
  assert.ok(activePeak <= 1);
});

test('evaluateNoiseBurst generates chromatic tear slices on surge and hover', () => {
  const calm = evaluateNoiseBurst({ time: 0.1, seed: 2, hover: 0, scrollEnergy: 0, surge: 0, noiseWeight: 0.2 });
  const burst = evaluateNoiseBurst({ time: 0.1, seed: 2, hover: 1, scrollEnergy: 0.8, surge: 0.9, noiseWeight: 1.0 });

  assert.ok(burst.intensity > calm.intensity);
  assert.ok(burst.grainAlpha > calm.grainAlpha);
  assert.ok(burst.slices.length >= 2);
  for (const s of burst.slices) {
    assert.ok(s.yNorm >= 0 && s.yNorm <= 1);
    assert.ok(s.heightNorm > 0 && s.heightNorm < 0.2);
    assert.ok(s.alpha > 0 && s.alpha <= 1);
  }
});

test('normalizeScrollEnergy ignores micro jitter and caps smoothly at 1', () => {
  assert.equal(normalizeScrollEnergy(0), 0);
  assert.equal(normalizeScrollEnergy(12), 0);
  const mid = normalizeScrollEnergy(970);
  assert.ok(mid > 0.4 && mid < 0.6);
  assert.equal(normalizeScrollEnergy(-5000), 1);
});
