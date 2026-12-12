export const BAND_MIN = 88.0;
export const BAND_MAX = 108.0;
export const BAND_SPAN = BAND_MAX - BAND_MIN;

// 54 degrees of knob rotation per 1.0 MHz -> 3 full tactile revolutions across 20 MHz band
export const DEG_PER_MHZ = 54;
export const LOCK_THRESHOLD = 0.72;
export const DRIFT_THRESHOLD = 0.14;
export const SNAP_RADIUS_MHZ = 0.45;
export const SIGNAL_RADIUS_MHZ = 1.6;

export function clampFrequency(freq) {
  if (!Number.isFinite(freq)) return BAND_MIN;
  const clamped = Math.min(BAND_MAX, Math.max(BAND_MIN, freq));
  return Math.round(clamped * 10) / 10;
}

export function formatFrequency(freq) {
  return clampFrequency(freq).toFixed(1);
}

export function frequencyToRatio(freq) {
  const clamped = clampFrequency(freq);
  return (clamped - BAND_MIN) / BAND_SPAN;
}

export function ratioToFrequency(ratio) {
  const r = Math.min(1, Math.max(0, Number.isFinite(ratio) ? ratio : 0));
  return clampFrequency(BAND_MIN + r * BAND_SPAN);
}

export function frequencyToKnobAngle(freq) {
  const clamped = clampFrequency(freq);
  const center = (BAND_MIN + BAND_MAX) * 0.5;
  return (clamped - center) * DEG_PER_MHZ;
}

export function normalizeAngleDelta(deltaDeg) {
  if (!Number.isFinite(deltaDeg)) return 0;
  let d = deltaDeg;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

export function angleDeltaToFreqDelta(deltaDeg) {
  return normalizeAngleDelta(deltaDeg) / DEG_PER_MHZ;
}

export function wheelDeltaToFreqDelta(deltaY) {
  if (!Number.isFinite(deltaY) || deltaY === 0) return 0;
  const step = Math.sign(deltaY) * Math.min(0.6, Math.max(0.1, Math.abs(deltaY) * 0.004));
  return -step;
}

export function evaluateSignal(freq, stations) {
  const safeFreq = clampFrequency(freq);
  if (!Array.isArray(stations) || stations.length === 0) {
    return {
      frequency: safeFreq,
      station: null,
      stationIndex: -1,
      distanceMHz: Infinity,
      signalStrength: 0,
      staticLevel: 1,
      locked: false,
      status: 'STATIC',
      signalBars: 0,
    };
  }

  let nearestIdx = 0;
  let minDist = Infinity;

  for (let i = 0; i < stations.length; i++) {
    const dist = Math.abs(safeFreq - stations[i].freq);
    if (dist < minDist) {
      minDist = dist;
      nearestIdx = i;
    }
  }

  // Smooth cosine-bell reception curve centered on each station frequency
  let strength = 0;
  if (minDist < SIGNAL_RADIUS_MHZ) {
    const norm = minDist / SIGNAL_RADIUS_MHZ;
    strength = Math.pow(Math.cos(norm * Math.PI * 0.5), 1.65);
  }
  strength = Math.round(strength * 1000) / 1000;

  const locked = strength >= LOCK_THRESHOLD;
  const status = locked ? 'LOCKED' : strength >= DRIFT_THRESHOLD ? 'DRIFTING' : 'STATIC';

  // Clean zero static when locked near center; rising white/bandpass hiss off-channel
  const staticLevel = locked
    ? Math.max(0, Math.round((1 - strength) * 0.25 * 1000) / 1000)
    : Math.min(1, Math.round((0.28 + (1 - strength) * 0.72) * 1000) / 1000);

  const signalBars = strength <= 0.04 ? 0 : Math.min(5, Math.max(1, Math.ceil(strength * 5)));

  return {
    frequency: safeFreq,
    station: strength >= DRIFT_THRESHOLD ? stations[nearestIdx] : null,
    stationIndex: strength >= DRIFT_THRESHOLD ? nearestIdx : -1,
    nearestStation: stations[nearestIdx],
    nearestIndex: nearestIdx,
    distanceMHz: Math.round(minDist * 100) / 100,
    signalStrength: strength,
    staticLevel,
    locked,
    status,
    signalBars,
  };
}

export function computeMagneticSnap(freq, stations) {
  const safeFreq = clampFrequency(freq);
  if (!Array.isArray(stations) || !stations.length) return safeFreq;
  for (const st of stations) {
    if (Math.abs(safeFreq - st.freq) <= SNAP_RADIUS_MHZ) {
      return clampFrequency(st.freq);
    }
  }
  return safeFreq;
}

export function findAdjacentStation(freq, stations, dir = 1) {
  if (!Array.isArray(stations) || !stations.length) return null;
  const sorted = [...stations].sort((a, b) => a.freq - b.freq);
  const safeFreq = clampFrequency(freq);

  if (dir >= 0) {
    const next = sorted.find((s) => s.freq > safeFreq + 0.15);
    return next || sorted[0];
  }
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (sorted[i].freq < safeFreq - 0.15) return sorted[i];
  }
  return sorted[sorted.length - 1];
}
