import test from 'node:test';
import assert from 'node:assert/strict';
import {
  valueToRatio,
  ratioToValue,
  computeThumbGeometry,
  computeScrollTargetFromPointer,
  computeChromaticGlitch,
} from './slider-logic.js';

test('valueToRatio and ratioToValue convert and clamp slider bounds accurately', () => {
  assert.equal(valueToRatio(0, 0, 119), 0);
  assert.equal(valueToRatio(119, 0, 119), 1);
  assert.equal(valueToRatio(150, 0, 119), 1);
  assert.equal(valueToRatio(-10, 0, 119), 0);
  assert.equal(ratioToValue(0.5, 0, 100, 1), 50);
  assert.equal(ratioToValue(0.652, 0, 100, 1), 65);
  assert.equal(ratioToValue(1.4, 0, 119, 1), 119);
});

test('computeThumbGeometry enforces minimum thumb height and tracks scroll progress', () => {
  const topState = computeThumbGeometry(0, 10000, 900, 760, 48);
  assert.equal(topState.scrollable, true);
  assert.equal(topState.progress, 0);
  assert.equal(topState.thumbTop, 0);
  assert.ok(topState.thumbHeight >= 48);

  const midState = computeThumbGeometry(4550, 10000, 900, 760, 48);
  assert.ok(Math.abs(midState.progress - 0.5) < 0.001);
  assert.ok(Math.abs(midState.thumbTop - (760 - midState.thumbHeight) * 0.5) < 0.5);

  const bottomState = computeThumbGeometry(9100, 10000, 900, 760, 48);
  assert.equal(bottomState.progress, 1);
  assert.equal(bottomState.thumbTop, 760 - bottomState.thumbHeight);

  const nonScrollable = computeThumbGeometry(0, 800, 900, 760, 48);
  assert.equal(nonScrollable.scrollable, false);
});

test('computeScrollTargetFromPointer maps track clicks and drags into valid scrollY', () => {
  const maxScroll = 8000;
  const topTarget = computeScrollTargetFromPointer(100, 100, 700, 60, maxScroll, 0.5);
  assert.equal(topTarget, 0);

  const midTarget = computeScrollTargetFromPointer(450, 100, 700, 60, maxScroll, 0.5);
  assert.ok(Math.abs(midTarget - 4000) < 1);

  const bottomTarget = computeScrollTargetFromPointer(800, 100, 700, 60, maxScroll, 0.5);
  assert.equal(bottomTarget, maxScroll);
});

test('computeChromaticGlitch stays calm at rest and produces bounded opposite RGB offsets in motion', () => {
  const idle = computeChromaticGlitch(0, false, 0);
  assert.equal(idle.intensity, 0);
  assert.equal(idle.redX, 0);
  assert.equal(idle.cyanX, 0);

  const moving = computeChromaticGlitch(0.8, true, 1.25);
  assert.ok(moving.intensity > 0.7 && moving.intensity <= 1);
  assert.ok(moving.redX > 0 && moving.redX <= 7.5);
  assert.ok(moving.cyanX < 0 && moving.cyanX >= -7.5);
});
