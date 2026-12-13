// ═══════════════════════════════════════════════════════════════════════
// SIHARU — PURE SLIDER, SCROLL RAIL & CHROMATIC GLITCH MATH
// Decoupled pure functions (tested via node:test) for both horizontal
// hardware faders and the vertical viewport chromatic scroll rail.
// ═══════════════════════════════════════════════════════════════════════

export function clamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function valueToRatio(value, min = 0, max = 100) {
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) return 0;
  return clamp((Number(value) - min) / span, 0, 1);
}

export function ratioToValue(ratio, min = 0, max = 100, step = 1) {
  const r = clamp(ratio, 0, 1);
  const raw = min + r * (max - min);
  if (!Number.isFinite(step) || step <= 0) return clamp(raw, min, max);
  const snapped = Math.round((raw - min) / step) * step + min;
  const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
  return clamp(Number(snapped.toFixed(decimals)), min, max);
}

/**
 * Computes custom vertical scroll rail thumb height, pixel offset, and normalized progress.
 */
export function computeThumbGeometry(
  scrollY,
  scrollHeight,
  viewportHeight,
  trackHeight,
  minThumbPx = 44
) {
  const safeTrack = Math.max(1, Number(trackHeight) || 1);
  const safeView = Math.max(1, Number(viewportHeight) || 1);
  const maxScroll = Math.max(0, (Number(scrollHeight) || 0) - safeView);

  if (maxScroll <= 1) {
    return {
      progress: 0,
      thumbHeight: safeTrack,
      thumbTop: 0,
      scrollable: false,
    };
  }

  const progress = clamp((Number(scrollY) || 0) / maxScroll, 0, 1);
  const rawThumb = (safeView / Math.max(safeView, scrollHeight)) * safeTrack;
  const thumbHeight = clamp(Math.round(rawThumb), Math.min(minThumbPx, safeTrack), safeTrack);
  const travel = Math.max(0, safeTrack - thumbHeight);
  const thumbTop = progress * travel;

  return {
    progress,
    thumbHeight,
    thumbTop,
    scrollable: true,
  };
}

/**
 * Maps a pointer Y coordinate on the custom vertical scroll rail to a target document scrollY.
 */
export function computeScrollTargetFromPointer(
  pointerY,
  trackTop,
  trackHeight,
  thumbHeight,
  maxScroll,
  grabOffsetRatio = 0.5
) {
  const safeMax = Math.max(0, Number(maxScroll) || 0);
  if (safeMax <= 0) return 0;

  const travel = Math.max(1, (Number(trackHeight) || 1) - (Number(thumbHeight) || 0));
  const localY = Number(pointerY) - Number(trackTop) - (Number(thumbHeight) || 0) * clamp(grabOffsetRatio, 0, 1);
  const progress = clamp(localY / travel, 0, 1);
  return progress * safeMax;
}

/**
 * Computes subtle chromatic digital glitch parameters driven by scrub/scroll velocity
 * and deterministic phase so CSS ghost layers split tastefully without garish jitter.
 */
export function computeChromaticGlitch(velocity = 0, active = false, phase = 0) {
  const speed = clamp(Math.abs(Number(velocity) || 0), 0, 1);
  const base = active ? 0.28 : 0;
  const energy = clamp(base + speed * 0.85, 0, 1);

  if (energy < 0.04) {
    return {
      intensity: 0,
      redX: 0,
      cyanX: 0,
      redY: 0,
      cyanY: 0,
      sliceShift: 0,
    };
  }

  const waveA = Math.sin(phase * 17.3);
  const waveB = Math.cos(phase * 29.1 + 1.1);
  const pulse = Math.abs(Math.sin(phase * 41.7)) > 0.72 ? 1.35 : 0.85;

  const spread = (1.4 + energy * 3.8) * pulse;
  const redX = Number((spread * (0.65 + 0.35 * waveA)).toFixed(2));
  const cyanX = Number((-spread * (0.65 + 0.35 * waveB)).toFixed(2));
  const redY = Number((waveB * energy * 1.1).toFixed(2));
  const cyanY = Number((-waveA * energy * 1.1).toFixed(2));
  const sliceShift = Number(((waveA - waveB) * energy * 2.4).toFixed(2));

  return {
    intensity: Number(energy.toFixed(3)),
    redX,
    cyanX,
    redY,
    cyanY,
    sliceShift,
  };
}
