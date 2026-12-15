import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MENU_PIANO_SCALE_HZ,
  MENU_HOVER_COOLDOWN_MS,
  MENU_SCROLL_COOLDOWN_MS,
  resolveMenuOptionNote,
  stepMenuScrollNote,
  shouldTriggerPianoCue,
} from './menu-piano-logic.js';

test('resolveMenuOptionNote maps sequential menu indices smoothly along the D-minor scale', () => {
  const first = resolveMenuOptionNote(0);
  const third = resolveMenuOptionNote(2);
  const wrapped = resolveMenuOptionNote(MENU_PIANO_SCALE_HZ.length + 1);

  assert.equal(first.freq, MENU_PIANO_SCALE_HZ[0]);
  assert.ok(third.freq > first.freq);
  assert.ok(first.velocity > 0 && first.velocity <= 1);
  assert.ok(MENU_PIANO_SCALE_HZ.includes(wrapped.freq));
});

test('stepMenuScrollNote moves gently across the scale based on scroll direction', () => {
  const up = stepMenuScrollNote(4, -40);
  const down = stepMenuScrollNote(4, 40);
  assert.equal(up.nextStep, 5);
  assert.equal(down.nextStep, 3);
  assert.ok(up.freq > down.freq);
  assert.ok(up.velocity > 0 && up.velocity < 0.7);
});

test('shouldTriggerPianoCue enforces cooldown thresholds cleanly', () => {
  assert.equal(shouldTriggerPianoCue(-1, 100, MENU_HOVER_COOLDOWN_MS), true);
  assert.equal(shouldTriggerPianoCue(100, 120, MENU_HOVER_COOLDOWN_MS), false);
  assert.equal(shouldTriggerPianoCue(100, 170, MENU_HOVER_COOLDOWN_MS), true);
  assert.equal(shouldTriggerPianoCue(100, 200, MENU_SCROLL_COOLDOWN_MS), false);
  assert.equal(shouldTriggerPianoCue(100, 250, MENU_SCROLL_COOLDOWN_MS), true);
});
