/**
 * Pure deterministic musical mapping for SIHARU's subtle felt-piano menu cues.
 * Decoupled from Web Audio / DOM so note selection, scale intervals, and scroll
 * throttling can be verified directly with node:test.
 */

// Nocturnal D minor 9 / Dorian pentatonic palette (Hz) — gentle, haunting, non-intrusive
export const MENU_PIANO_SCALE_HZ = Object.freeze([
  293.66, // D4
  329.63, // E4
  349.23, // F4
  440.00, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  698.46, // F5
  880.00, // A5
]);

export const MENU_HOVER_COOLDOWN_MS = 65;
export const MENU_SCROLL_COOLDOWN_MS = 135;

/**
 * Map a menu option index (0..N) smoothly across the felt-piano scale.
 */
export function resolveMenuOptionNote(optionIndex = 0) {
  const safeIdx = Number.isFinite(optionIndex) ? Math.max(0, Math.floor(optionIndex)) : 0;
  const len = MENU_PIANO_SCALE_HZ.length;
  // Gentle pendulum walk if there are more items than scale tones
  const period = Math.max(1, (len - 1) * 2);
  const pos = safeIdx % period;
  const scaleIdx = pos < len ? pos : period - pos;
  const freq = MENU_PIANO_SCALE_HZ[scaleIdx];
  // Slightly softer velocity on higher registers so upper notes stay delicate
  const velocity = Math.round((0.68 - (scaleIdx / Math.max(1, len - 1)) * 0.16) * 1000) / 1000;
  return {
    scaleIdx,
    freq,
    velocity,
    durationSec: 1.55,
  };
}

/**
 * Advance the scroll-arpeggio cursor up or down based on scroll direction (deltaY).
 * Downward scroll descends gently; upward scroll lifts gently.
 */
export function stepMenuScrollNote(currentStep = 4, deltaY = 0) {
  const maxIdx = MENU_PIANO_SCALE_HZ.length - 1;
  const safeCur = Number.isFinite(currentStep)
    ? Math.max(0, Math.min(maxIdx, Math.floor(currentStep)))
    : 4;
  const dir = deltaY > 0 ? -1 : deltaY < 0 ? 1 : 0;
  let nextIdx = safeCur + dir;
  if (nextIdx > maxIdx) nextIdx = Math.max(2, maxIdx - 2);
  if (nextIdx < 0) nextIdx = Math.min(maxIdx, 2);

  return {
    nextStep: nextIdx,
    freq: MENU_PIANO_SCALE_HZ[nextIdx],
    velocity: 0.44,
    durationSec: 1.15,
  };
}

/**
 * Determine whether enough time has elapsed since the previous sound trigger.
 */
export function shouldTriggerPianoCue(lastPlayedMs, nowMs, cooldownMs = MENU_HOVER_COOLDOWN_MS) {
  if (!Number.isFinite(nowMs)) return false;
  if (!Number.isFinite(lastPlayedMs) || lastPlayedMs < 0) return true;
  return nowMs - lastPlayedMs >= Math.max(0, cooldownMs);
}
