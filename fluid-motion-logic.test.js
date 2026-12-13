import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stepSpring,
  computeMagneticOffset,
  computeTilt3D,
  computePressScale,
  computeFilterIndicator,
  scrambleReassembleText,
  generateReassemblyShards,
  evaluateShardPosition,
} from './fluid-motion-logic.js';

test('stepSpring converges smoothly to target and reports settled state', () => {
  let state = { value: 0, velocity: 0, settled: false };
  for (let i = 0; i < 180; i++) {
    state = stepSpring(state, 10, { stiffness: 320, damping: 24, mass: 1, precision: 0.01 }, 1 / 60);
  }
  assert.equal(state.settled, true);
  assert.equal(state.value, 10);
  assert.equal(state.velocity, 0);
});

test('stepSpring stays numerically stable across large dt spikes', () => {
  let state = { value: 0, velocity: 0, settled: false };
  for (let i = 0; i < 20; i++) {
    state = stepSpring(state, 1, { stiffness: 340, damping: 22, mass: 1, precision: 0.01 }, 0.5);
    assert.ok(Number.isFinite(state.value));
    assert.ok(Math.abs(state.value) < 5);
  }
});

test('computeMagneticOffset clamps shift bounds and normalizes pointer UVs', () => {
  const rect = { left: 100, top: 200, width: 200, height: 50 };
  const center = computeMagneticOffset(200, 225, rect, { strength: 0.2, maxShift: 8 });
  assert.equal(center.tx, 0);
  assert.equal(center.ty, 0);
  assert.equal(center.mx, 0.5);
  assert.equal(center.my, 0.5);

  const farRight = computeMagneticOffset(500, 100, rect, { strength: 0.5, maxShift: 6 });
  assert.equal(farRight.tx, 6);
  assert.equal(farRight.ty, -6);
  assert.equal(farRight.mx, 1);
  assert.equal(farRight.my, 0);
});

test('computeTilt3D returns balanced perspective tilt bounded by maxTiltDeg', () => {
  const rect = { left: 100, top: 100, width: 200, height: 60 };
  const center = computeTilt3D(200, 130, rect, 10);
  assert.equal(center.rx, 0);
  assert.equal(center.ry, 0);

  const topRight = computeTilt3D(300, 100, rect, 10);
  assert.equal(topRight.ry, 10);
  assert.equal(topRight.rx, 10);

  const bottomLeft = computeTilt3D(100, 160, rect, 10);
  assert.equal(bottomLeft.ry, -10);
  assert.equal(bottomLeft.rx, -10);
});

test('computePressScale prioritizes pressed state over hover and returns 1 at rest', () => {
  assert.equal(computePressScale({ pressed: true, hovered: true, pressScale: 0.91, hoverScale: 1.05 }), 0.91);
  assert.equal(computePressScale({ pressed: false, hovered: true, pressScale: 0.91, hoverScale: 1.05 }), 1.05);
  assert.equal(computePressScale({ pressed: false, hovered: false, pressScale: 0.91, hoverScale: 1.05 }), 1);
});

test('computeFilterIndicator computes accurate relative x offset and width', () => {
  const barRect = { left: 120, width: 420 };
  const tabRect = { left: 264, width: 112 };
  const res = computeFilterIndicator(tabRect, barRect, 4);
  assert.equal(res.x, 140);
  assert.equal(res.width, 112);
});

test('scrambleReassembleText preserves length, spaces, and locks completely at progress 1', () => {
  const label = 'Inspect Visual Plates →';
  const start = scrambleReassembleText(label, 0.1, 7);
  assert.equal(start.length, label.length);
  assert.equal(start[7], ' ');
  assert.equal(start.endsWith('→'), true);
  assert.notEqual(start, label);

  const mid = scrambleReassembleText(label, 0.55, 7);
  assert.equal(mid.slice(0, 10), label.slice(0, 10));

  const end = scrambleReassembleText(label, 1, 7);
  assert.equal(end, label);
});

test('generateReassemblyShards & evaluateShardPosition converge hover shards and bounce-reassemble click shards', () => {
  const rect = { left: 50, top: 20, right: 210, bottom: 60, width: 160, height: 40 };
  const hoverShards = generateReassemblyShards('hover', rect, 130, 40, 10, 99);
  assert.equal(hoverShards.length, 10);
  const hs0 = evaluateShardPosition(hoverShards[0], 0);
  const hs1 = evaluateShardPosition(hoverShards[0], 1);
  assert.ok(Math.hypot(hs0.x - hoverShards[0].targetX, hs0.y - hoverShards[0].targetY) > 5);
  assert.ok(Math.abs(hs1.x - hoverShards[0].targetX) < 0.01);
  assert.ok(Math.abs(hs1.y - hoverShards[0].targetY) < 0.01);

  const clickShards = generateReassemblyShards('click', rect, 130, 40, 12, 101);
  assert.equal(clickShards.length, 12);
  const csPeak = evaluateShardPosition(clickShards[0], 0.38);
  const csEnd = evaluateShardPosition(clickShards[0], 1);
  assert.ok(Math.abs(csPeak.x - clickShards[0].peakX) < 0.01);
  assert.ok(Math.abs(csEnd.x - clickShards[0].targetX) < 0.01);
  assert.ok(Math.abs(csEnd.y - clickShards[0].targetY) < 0.01);
});
