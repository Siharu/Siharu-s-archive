/**
 * Pure deterministic math for SIHARU Gallery Atmospheric FX (Noise · Frequency · Rain).
 * Decoupled from DOM/Canvas so all motion curves, rain kinematics, frequency harmonics,
 * and RF noise bursts are fast-tested with node:test.
 */

export const GALLERY_FX_MODES = [
  'none',
  'rain',
  'water',
  'frequency',
  'glitch',
  'heat',
  'dust',
  'bokeh',
  'film',
];

/**
 * Resolve a plate's shaderMode into a single focused, art-directed effect profile
 * so each artwork has its own distinct atmosphere rather than uniform rain & scanlines.
 */
export function resolvePlateFxProfile(shaderMode = 'dust') {
  switch (shaderMode) {
    case 'none':
      return {
        primary: 'none',
        effectType: 'none',
        rainWeight: 0,
        freqWeight: 0,
        noiseWeight: 0,
        rainCount: 0,
        rainSpeed: 0,
        rainAngle: 0,
        freqBands: 0,
        particleCount: 0,
        accentRgb: [243, 241, 236],
        secondaryRgb: [232, 59, 59],
      };
    case 'rain':
      return {
        primary: 'rain',
        effectType: 'rain',
        rainWeight: 1.0,
        freqWeight: 0,
        noiseWeight: 0,
        rainCount: 28,
        rainSpeed: 1.15,
        rainAngle: -0.22,
        freqBands: 0,
        particleCount: 0,
        accentRgb: [212, 226, 238],
        secondaryRgb: [164, 188, 212],
      };
    case 'water':
      return {
        primary: 'water',
        effectType: 'water',
        rainWeight: 0,
        freqWeight: 0,
        noiseWeight: 0,
        rainCount: 0,
        rainSpeed: 0,
        rainAngle: 0,
        freqBands: 0,
        particleCount: 16,
        accentRgb: [198, 224, 242],
        secondaryRgb: [248, 212, 158],
      };
    case 'frequency':
    case 'signal':
      return {
        primary: 'frequency',
        effectType: 'frequency',
        rainWeight: 0,
        freqWeight: 1.0,
        noiseWeight: 0,
        rainCount: 0,
        rainSpeed: 0,
        rainAngle: 0,
        freqBands: 3,
        particleCount: 0,
        accentRgb: [243, 241, 236],
        secondaryRgb: [232, 59, 59],
      };
    case 'glitch':
      return {
        primary: 'noise',
        effectType: 'glitch',
        rainWeight: 0,
        freqWeight: 0,
        noiseWeight: 1.0,
        rainCount: 0,
        rainSpeed: 0,
        rainAngle: 0,
        freqBands: 0,
        particleCount: 0,
        accentRgb: [232, 59, 59],
        secondaryRgb: [122, 226, 242],
      };
    case 'heat':
      return {
        primary: 'heat',
        effectType: 'heat',
        rainWeight: 0,
        freqWeight: 0,
        noiseWeight: 0,
        rainCount: 0,
        rainSpeed: 0,
        rainAngle: 0,
        freqBands: 0,
        particleCount: 24,
        accentRgb: [252, 168, 92],
        secondaryRgb: [238, 94, 58],
      };
    case 'bokeh':
      return {
        primary: 'bokeh',
        effectType: 'bokeh',
        rainWeight: 0,
        freqWeight: 0,
        noiseWeight: 0,
        rainCount: 0,
        rainSpeed: 0,
        rainAngle: 0,
        freqBands: 0,
        particleCount: 14,
        accentRgb: [255, 198, 118],
        secondaryRgb: [238, 122, 74],
      };
    case 'film':
      return {
        primary: 'film',
        effectType: 'film',
        rainWeight: 0,
        freqWeight: 0,
        noiseWeight: 0,
        rainCount: 0,
        rainSpeed: 0,
        rainAngle: 0,
        freqBands: 0,
        particleCount: 18,
        accentRgb: [246, 218, 182],
        secondaryRgb: [228, 86, 72],
      };
    case 'dust':
    case 'focus':
    default:
      return {
        primary: 'dust',
        effectType: 'dust',
        rainWeight: 0,
        freqWeight: 0,
        noiseWeight: 0,
        rainCount: 0,
        rainSpeed: 0,
        rainAngle: 0,
        freqBands: 0,
        particleCount: 22,
        accentRgb: [244, 240, 228],
        secondaryRgb: [198, 214, 234],
      };
  }
}

/**
 * Deterministic pseudo-random helper in [0, 1).
 */
export function hash11(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Compute wind tilt angle (radians) for slanting rain given base angle,
 * horizontal pointer offset [-0.5, 0.5], and normalized scroll velocity [-1, 1].
 */
export function computeRainTilt(baseAngle, pointerOffsetX = 0, scrollVelNorm = 0) {
  const safeBase = Number.isFinite(baseAngle) ? baseAngle : -0.18;
  const px = Math.max(-0.5, Math.min(0.5, Number.isFinite(pointerOffsetX) ? pointerOffsetX : 0));
  const sv = Math.max(-1, Math.min(1, Number.isFinite(scrollVelNorm) ? scrollVelNorm : 0));
  const raw = safeBase + px * 0.28 - sv * 0.18;
  return Math.max(-0.62, Math.min(0.45, Math.round(raw * 10000) / 10000));
}

/**
 * Sample a multi-harmonic frequency carrier waveform in [-1, 1] at normalized horizontal position u in [0, 1].
 * Driven by elapsed time, hover lock intensity, live radio audio energy, and scroll surge.
 */
export function evaluateFrequencyWave(u, {
  time = 0,
  seed = 1,
  bandIndex = 0,
  hover = 0,
  audioEnergy = 0,
  scrollEnergy = 0,
  pointerX = 0.5,
} = {}) {
  const x = Math.max(0, Math.min(1, Number.isFinite(u) ? u : 0));
  const h = Math.max(0, Math.min(1, Number.isFinite(hover) ? hover : 0));
  const ae = Math.max(0, Math.min(1, Number.isFinite(audioEnergy) ? audioEnergy : 0));
  const se = Math.max(0, Math.min(1, Number.isFinite(scrollEnergy) ? scrollEnergy : 0));

  // Taper at horizontal frame edges so waves feel cleanly anchored inside the plate
  const edgeEnv = Math.sin(x * Math.PI);
  const pointerDist = Math.abs(x - Math.max(0, Math.min(1, pointerX)));
  const pointerResonance = h * Math.exp(-pointerDist * 5.2);

  const f1 = 5.5 + bandIndex * 3.1 + h * 3.8 + ae * 4.5;
  const f2 = 13.0 + bandIndex * 5.4 + se * 6.0;
  const phase1 = time * (2.2 + bandIndex * 0.65) + seed * 3.7;
  const phase2 = -time * (4.1 + bandIndex * 0.9) + seed * 1.9;

  const carrier =
    Math.sin(x * Math.PI * 2 * (f1 * 0.35) + phase1) * 0.62 +
    Math.sin(x * Math.PI * 2 * (f2 * 0.28) + phase2) * (0.28 + pointerResonance * 0.36) +
    Math.cos(x * Math.PI * 2 * 1.5 - time * 1.4 + bandIndex) * 0.14;

  const amp = 0.26 + h * 0.36 + ae * 0.42 + se * 0.28 + pointerResonance * 0.24;
  const val = carrier * edgeEnv * Math.min(1.15, amp);
  return Math.max(-1, Math.min(1, Math.round(val * 10000) / 10000)) || 0;
}

/**
 * Evaluate analog RF noise tear intensity and slice descriptors for a given frame.
 */
export function evaluateNoiseBurst({
  time = 0,
  seed = 1,
  hover = 0,
  scrollEnergy = 0,
  surge = 0,
  noiseWeight = 0.5,
} = {}) {
  const h = Math.max(0, Math.min(1, Number.isFinite(hover) ? hover : 0));
  const se = Math.max(0, Math.min(1, Number.isFinite(scrollEnergy) ? scrollEnergy : 0));
  const sg = Math.max(0, Math.min(1, Number.isFinite(surge) ? surge : 0));
  const nw = Math.max(0, Math.min(1, Number.isFinite(noiseWeight) ? noiseWeight : 0));

  // Periodic natural RF dropout pulse + hover/scroll/filter-surge amplification
  const cycle = Math.sin(time * (1.7 + hash11(seed) * 0.8) + seed * 5.1) * 0.5 + 0.5;
  const spike = cycle > 0.84 ? (cycle - 0.84) / 0.16 : 0;
  const intensity = Math.min(
    1,
    Math.max(0, (spike * 0.58 + h * 0.52 + se * 0.46 + sg * 0.92) * (0.35 + nw * 0.85))
  );

  const sliceCount = intensity < 0.08 ? 0 : Math.min(6, Math.max(1, Math.round(1 + intensity * 5)));
  const quantTime = Math.floor(time * 11);
  const slices = [];

  for (let i = 0; i < sliceCount; i++) {
    const s = seed * 19.3 + quantTime * 7.13 + i * 3.71;
    const yNorm = hash11(s);
    const heightNorm = 0.012 + hash11(s + 1.3) * (0.04 + intensity * 0.045);
    const shiftPx = (hash11(s + 2.7) - 0.5) * 2 * (6 + intensity * 24);
    const chromaPx = (2 + intensity * 7) * (i % 2 === 0 ? 1 : -1);
    slices.push({
      yNorm: Math.round(yNorm * 1000) / 1000,
      heightNorm: Math.round(heightNorm * 1000) / 1000,
      shiftPx: Math.round(shiftPx * 100) / 100,
      chromaPx: Math.round(chromaPx * 100) / 100,
      alpha: Math.round((0.12 + intensity * 0.42) * 1000) / 1000,
    });
  }

  return {
    intensity: Math.round(intensity * 1000) / 1000,
    grainAlpha: Math.round((0.05 + nw * 0.09 + intensity * 0.16) * 1000) / 1000,
    slices,
  };
}

/**
 * Clamp and smooth raw scroll delta (px/s) into normalized kinetic surge [0, 1].
 */
export function normalizeScrollEnergy(scrollSpeedPxPerSec) {
  if (!Number.isFinite(scrollSpeedPxPerSec)) return 0;
  const absSpeed = Math.abs(scrollSpeedPxPerSec);
  if (absSpeed < 20) return 0;
  const norm = Math.min(1, (absSpeed - 20) / 1900);
  return Math.round(norm * 1000) / 1000;
}
