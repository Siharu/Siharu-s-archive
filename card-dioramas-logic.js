/**
 * Pure kinematics, camera presets, and hardware animation math for the
 * homepage Three.js dioramas (A Different Sky World + WNCORE FM Receiver).
 * Zero DOM or WebGL dependencies — fully unit-testable via node:test.
 */

export const FM_BAND_MIN = 88.0;
export const FM_BAND_MAX = 108.0;

export const MOUNTAIN_SUMMIT_Y = 6.2;

function hash2D(ix, iz) {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function ridgedFbm2D(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let weight = 1;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    n = n * n * weight;
    weight = Math.min(1, Math.max(0.2, n * 1.8));
    sum += n * amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return sum;
}

/**
 * Deterministic alpine terrain heightfield for the Last Tower mountain range.
 * Center (0, 0) forms a sculpted rocky summit plateau at MOUNTAIN_SUMMIT_Y,
 * surrounded by jagged cliff ridges, glacial valleys, and distant background peaks.
 */
export function sampleMountainHeight(x, z) {
  const r = Math.hypot(x, z);

  // Main hero peak with directional alpine spine running SW -> NE
  const spineDist = Math.abs(x * 0.62 + z * 0.78);
  const mainPeak = 7.45 * Math.exp(-(r * r) / 145) + 1.85 * Math.exp(-(spineDist * spineDist) / 26 - (r * r) / 420);

  // Flanking secondary mountain peaks & background alpine wall
  const leftPeak = 8.6 * Math.exp(-((x + 22) * (x + 22) + (z + 18) * (z + 18)) / 185);
  const rightPeak = 9.4 * Math.exp(-((x - 21) * (x - 21) + (z + 22) * (z + 22)) / 210);
  const farRange = 11.2 * Math.exp(-((x + 2) * (x + 2)) / 520 - ((z + 36) * (z + 36)) / 145);
  const fgShoulder = 3.2 * Math.exp(-((x + 12) * (x + 12) + (z - 12) * (z - 12)) / 92);

  // Multi-octave ridged crags & gullies
  const macroRidge = ridgedFbm2D(x * 0.082 + 4.3, z * 0.082 - 2.1, 4) * 3.15;
  const microCrag = ridgedFbm2D(x * 0.24 - 7.4, z * 0.24 + 5.6, 3) * 0.78;
  const valleyDrop = -1.65;

  let h = valleyDrop + mainPeak + leftPeak + rightPeak + farRange + fgShoulder + macroRidge + microCrag;

  // Sculpt a crisp, level rocky summit terrace around (0, 0) for the relay compound
  const plateauBlend = Math.exp(-Math.pow(r / 2.65, 3.6));
  h = h * (1 - plateauBlend) + MOUNTAIN_SUMMIT_Y * plateauBlend;

  return h;
}

export const GAME_DIORAMA_SECTORS = [
  {
    id: 'last-tower',
    label: 'Last Tower',
    caption: 'Northern Sector · Peak 04 Relay',
    plateSrc: '/images/opt/lasttower.webp',
    cameraPos: [-11.8, 9.6, 16.4],
    cameraTarget: [0.15, 10.1, -0.3],
    keyPos: [-20, 15.5, -13],
    skyColor: 0x0b0a18,
    fogColor: 0x161428,
    fogDensity: 0.016,
    keyColor: 0xc8b2ff,
    keyIntensity: 2.45,
    hemiSky: 0x5c4f8a,
    hemiGround: 0x10131a,
    lampIntensity: 5.8,
    beaconIntensity: 7.2,
    bloomStrength: 0.52,
    rainIntensity: 0.85,
  },
  {
    id: 'outer-ridge',
    label: 'Outer Ridge',
    caption: 'Outer Ridge · Inverted Dusk',
    plateSrc: '/images/opt/Dawning%20sunset.webp',
    cameraPos: [14.8, 10.4, 15.4],
    cameraTarget: [-0.15, 10.35, -0.25],
    keyPos: [-24, 8.8, -16],
    skyColor: 0x1d1118,
    fogColor: 0x3b2223,
    fogDensity: 0.014,
    keyColor: 0xffa062,
    keyIntensity: 3.15,
    hemiSky: 0xa66b58,
    hemiGround: 0x171419,
    lampIntensity: 3.6,
    beaconIntensity: 5.4,
    bloomStrength: 0.54,
    rainIntensity: 0.25,
  },
  {
    id: 'flooded-shore',
    label: 'Shoreline',
    caption: 'Station Nine · Cold Ridge Mist',
    plateSrc: '/images/opt/ever%20lasting%20paradise%202.webp',
    cameraPos: [-14.6, 8.2, 11.4],
    cameraTarget: [0.25, 10.3, -0.45],
    keyPos: [18, 16.5, -14],
    skyColor: 0x0e1d2b,
    fogColor: 0x1c3244,
    fogDensity: 0.018,
    keyColor: 0x9cd9f5,
    keyIntensity: 2.65,
    hemiSky: 0x67a3bf,
    hemiGround: 0x111c24,
    lampIntensity: 4.2,
    beaconIntensity: 5.8,
    bloomStrength: 0.48,
    rainIntensity: 0.42,
  },
  {
    id: 'night-beacon',
    label: 'Night Beacon',
    caption: 'Sector 09 · Midnight Storm',
    plateSrc: '/images/opt/serphiric%20bloom.webp',
    cameraPos: [9.4, 8.7, 13.6],
    cameraTarget: [0.15, 10.65, -0.35],
    keyPos: [-21, 13.5, -12],
    skyColor: 0x060a18,
    fogColor: 0x0e1630,
    fogDensity: 0.017,
    keyColor: 0x7e9ef8,
    keyIntensity: 2.25,
    hemiSky: 0x3d549e,
    hemiGround: 0x0a0e18,
    lampIntensity: 5.2,
    beaconIntensity: 8.6,
    bloomStrength: 0.58,
    rainIntensity: 0.92,
  },
];

export const RADIO_STATION_PALETTES = [
  { channel: 'CH-01', freq: 90.2, rimColor: 0x8b68c8, windowTop: 0x1b152a, windowHorizon: 0x452d52 },
  { channel: 'CH-02', freq: 94.2, rimColor: 0x5cd8b5, windowTop: 0x111a26, windowHorizon: 0x264148 },
  { channel: 'CH-03', freq: 98.2, rimColor: 0x6286e8, windowTop: 0x0f152c, windowHorizon: 0x24366b },
  { channel: 'CH-04', freq: 102.2, rimColor: 0xe68b54, windowTop: 0x24161a, windowHorizon: 0x5c362c },
  { channel: 'CH-05', freq: 106.2, rimColor: 0x7ac3df, windowTop: 0x122230, windowHorizon: 0x294c62 },
];

export function resolveGameSector(sectorId) {
  return GAME_DIORAMA_SECTORS.find((s) => s.id === sectorId) || GAME_DIORAMA_SECTORS[0];
}

export function resolveStationPalette(freq) {
  const f = Number.isFinite(freq) ? freq : FM_BAND_MIN;
  let best = RADIO_STATION_PALETTES[0];
  let bestDist = Infinity;
  for (const p of RADIO_STATION_PALETTES) {
    const d = Math.abs(p.freq - f);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function normalizeFmFrequency(freq) {
  const clamped = Math.min(FM_BAND_MAX, Math.max(FM_BAND_MIN, Number.isFinite(freq) ? freq : 90.2));
  return (clamped - FM_BAND_MIN) / (FM_BAND_MAX - FM_BAND_MIN);
}

export function computeDialNeedlePosition(freq, dialSpan = 2.04) {
  const ratio = normalizeFmFrequency(freq);
  return (ratio - 0.5) * dialSpan;
}

export function computeFlywheelAngle(freq) {
  const ratio = normalizeFmFrequency(freq);
  // 2.6 full mechanical turns across the 88–108 MHz sweep
  return -ratio * Math.PI * 2 * 2.6;
}

export function computeVuMeterAngle({ isPowered = false, audioEnergy = 0, signalStrength = 0 } = {}) {
  const restAngle = 0.62; // Left resting stop in local Z rotation
  const maxAngle = -0.58; // Right +3dB stop
  if (!isPowered) return restAngle;
  const sig = Math.min(1, Math.max(0, Number.isFinite(signalStrength) ? signalStrength : 0));
  const energy = Math.min(1, Math.max(0, Number.isFinite(audioEnergy) ? audioEnergy : 0));
  const level = Math.min(1, 0.24 + sig * 0.36 + energy * 0.62);
  return restAngle + (maxAngle - restAngle) * level;
}

export function computeDialBacklightIntensity({ isPowered = false, signalStrength = 0, audioEnergy = 0 } = {}) {
  if (!isPowered) return 0.34;
  const sig = Math.min(1, Math.max(0, Number.isFinite(signalStrength) ? signalStrength : 0));
  const energy = Math.min(1, Math.max(0, Number.isFinite(audioEnergy) ? audioEnergy : 0));
  return 1.12 + sig * 0.28 + energy * 0.22;
}

export function clampOrbitOffset(
  { yaw = 0, pitch = 0 } = {},
  { maxYaw = 0.72, minPitch = -0.22, maxPitch = 0.36 } = {}
) {
  const safeYaw = Number.isFinite(yaw) ? yaw : 0;
  const safePitch = Number.isFinite(pitch) ? pitch : 0;
  return {
    yaw: Math.min(maxYaw, Math.max(-maxYaw, safeYaw)),
    pitch: Math.min(maxPitch, Math.max(minPitch, safePitch)),
  };
}

export function stepDampedValue(current, target, lambda = 6, dt = 0.016) {
  const safeDt = Math.min(0.1, Math.max(0, Number.isFinite(dt) ? dt : 0.016));
  const factor = 1 - Math.exp(-Math.max(0, lambda) * safeDt);
  return current + (target - current) * factor;
}

/**
 * Pure multi-harmonic fireplace flicker kinematics for hearth lighting,
 * subtle dancing shadow offsets, and flame color temperature modulation.
 */
export function computeFireplaceFlicker(elapsed = 0, audioEnergy = 0) {
  const t = Number.isFinite(elapsed) ? elapsed : 0;
  const energy = Math.min(1, Math.max(0, Number.isFinite(audioEnergy) ? audioEnergy : 0));

  // Layered low-frequency draft + mid-frequency flame dance + sharp ember crackle
  const slowWave = Math.sin(t * 2.15) * 0.14 + Math.cos(t * 1.37) * 0.08;
  const flameDance = Math.sin(t * 6.8 + 0.7) * 0.11 + Math.sin(t * 11.4 + 2.1) * 0.06;
  const crackleRaw = Math.sin(t * 23.7) * Math.sin(t * 17.3 + 1.1);
  const crackle = Math.max(0, crackleRaw) * 0.14;

  const intensity = Math.min(1.55, Math.max(0.62, 1.0 + slowWave + flameDance + crackle + energy * 0.12));
  const colorTemp = Math.min(1.0, Math.max(0.0, 0.52 + slowWave * 1.1 + crackle * 1.4 + energy * 0.08));
  const posX = Math.sin(t * 4.3) * 0.11 + Math.cos(t * 9.1) * 0.05;
  const posY = Math.cos(t * 5.2) * 0.08 + crackle * 0.18;

  return { intensity, colorTemp, posX, posY };
}

/**
 * Pure post-processing telemetry math tying FM dial tuning velocity and signal lock
 * to optical chromatic aberration surge, 35mm silver-halide film grain intensity,
 * and ambient occlusion shadow depth.
 */
export function computeTuningPostFx({
  tuningVelocity = 0,
  tuningImpulse = 0,
  signalStrength = 1,
  isPowered = false,
  baseAberration = 0.002,
  tuningAberrationPeak = 0.0155,
  baseGrain = 0.044,
  baseAoIntensity = 1.28,
} = {}) {
  const vel = Math.min(1, Math.max(0, Number.isFinite(tuningVelocity) ? Math.abs(tuningVelocity) : 0));
  const imp = Math.min(1, Math.max(0, Number.isFinite(tuningImpulse) ? tuningImpulse : 0));
  const sig = Math.min(1, Math.max(0, Number.isFinite(signalStrength) ? signalStrength : 1));

  // Combine instantaneous dial sweep velocity, decaying tuning surge, and off-station drift static
  const driftNoise = isPowered ? Math.max(0, 1 - sig) * 0.55 : 0;
  const tuningActivity = Math.min(1, Math.max(vel, imp) * 0.92 + driftNoise * 0.45);

  const chromaticAberration = baseAberration + tuningAberrationPeak * Math.pow(tuningActivity, 0.85);
  const horizontalSplit = tuningActivity * 0.0085;
  const filmGrain = Math.min(0.088, baseGrain + tuningActivity * 0.032 + driftNoise * 0.014);
  const aoIntensity = Math.min(1.65, Math.max(0.85, baseAoIntensity + (isPowered ? 0.06 : 0)));

  return {
    tuningActivity,
    chromaticAberration,
    horizontalSplit,
    filmGrain,
    aoIntensity,
  };
}

/**
 * Returns true if (x, z) lies on the concrete summit relay deck or bunker pad.
 */
export function isInsideRelayCompound(x, z, margin = 0) {
  return Math.abs(x + 0.2) < 2.55 + margin && Math.abs(z - 0.05) < 2.25 + margin;
}

/**
 * Deterministic multi-layer botanical scatter across the entire mountain range:
 * tall alpine spruce, gnarly ridge pines, mountain juniper shrubs, woodland ferns,
 * and dense alpine grass tufts hiding bare ground from summit to valley.
 */
export function generateMountainFoliagePlacements({
  spruceTarget = 640,
  pineTarget = 360,
  shrubTarget = 840,
  fernTarget = 860,
  grassTarget = 2400,
} = {}) {
  const goldenAngle = 2.399963229728653;

  const isNearCameraLens = (x, z) =>
    Math.hypot(x + 11.8, z - 16.4) < 3.8 ||
    Math.hypot(x - 14.8, z - 15.4) < 3.8 ||
    Math.hypot(x - 9.4, z - 13.6) < 3.6 ||
    Math.hypot(x + 14.6, z - 11.4) < 3.6;

  // Keep tall conifer trunks out of the primary front-slope camera sightlines to the
  // concrete bunker, amber control-room window, floodlight mast & lower tower legs;
  // that foreground meadow slope is densely carpeted by low shrubs, ferns & alpine grass.
  const isInHeroSightlineClearing = (x, z) => {
    if (z <= 1.65 || z >= 13.5) return false;
    // Central front clearing below bunker & deck
    if (z < 7.6 && Math.abs(x + 0.5) < 4.4) return true;
    // Diagonal sightline cone from default Last Tower camera (-11.8, 16.4) -> bunker (-1.38, 0.55)
    const tDefault = (z - 0.55) / (16.4 - 0.55);
    const rayXDefault = -1.38 + (-11.8 - -1.38) * tDefault;
    if (Math.abs(x - rayXDefault) < 3.1) return true;
    // Diagonal sightline cone from Outer Ridge / Night Beacon cameras (+12.5, 14.5) -> compound
    const tRight = (z - 0.55) / (14.5 - 0.55);
    const rayXRight = 0.2 + (12.5 - 0.2) * tRight;
    if (z < 10.5 && Math.abs(x - rayXRight) < 2.65) return true;
    return false;
  };

  const sampleSlope = (x, z) => {
    const dx = sampleMountainHeight(x + 0.45, z) - sampleMountainHeight(x - 0.45, z);
    const dz = sampleMountainHeight(x, z + 0.45) - sampleMountainHeight(x, z - 0.45);
    return Math.hypot(dx, dz) / 0.9;
  };

  const spruces = [];
  for (let i = 0; i < spruceTarget * 3.4 && spruces.length < spruceTarget; i++) {
    const a = i * goldenAngle + 0.17;
    const t = Math.sqrt((i + 1) / (spruceTarget * 2.25));
    const dist = 3.35 + t * 39.0;
    const x = Math.cos(a) * dist + (hash2D(i, 11) - 0.5) * 1.4;
    const z = Math.sin(a) * dist + (hash2D(i, 23) - 0.5) * 1.4;
    if (z > 24 || z < -41 || Math.abs(x) > 41) continue;
    if (isInsideRelayCompound(x, z, 0.85) || isNearCameraLens(x, z)) continue;
    if (isInHeroSightlineClearing(x, z)) continue;

    const y = sampleMountainHeight(x, z);
    if (y < 0.2) continue;
    const slope = sampleSlope(x, z);
    if (slope > 1.6) continue;

    // Wind-stunted trees near summit rim, taller lush alpine timber on flanks & background ridges
    const summitScale = dist < 7.2 ? 0.64 : dist < 11 ? 0.84 : 1.05;
    const scale = (0.76 + hash2D(i, 37) * 0.82) * summitScale;
    spruces.push({
      x,
      y: y - 0.2,
      z,
      scale,
      heightStretch: 0.88 + hash2D(i, 41) * 0.3,
      rotY: hash2D(i, 53) * Math.PI * 2,
      tiltX: (hash2D(i, 61) - 0.5) * 0.12,
      tiltZ: (hash2D(i, 67) - 0.5) * 0.12,
      tint: hash2D(i, 71),
    });
  }

  const pines = [];
  for (let i = 0; i < pineTarget * 3.4 && pines.length < pineTarget; i++) {
    const a = i * goldenAngle + 1.42;
    const t = Math.sqrt((i + 1) / (pineTarget * 2.2));
    const dist = 3.15 + t * 36.0;
    const x = Math.cos(a) * dist + (hash2D(i + 900, 13) - 0.5) * 1.25;
    const z = Math.sin(a) * dist + (hash2D(i + 900, 29) - 0.5) * 1.25;
    if (z > 22 || z < -39 || Math.abs(x) > 39) continue;
    if (isInsideRelayCompound(x, z, 0.72) || isNearCameraLens(x, z)) continue;
    if (isInHeroSightlineClearing(x, z)) continue;

    const y = sampleMountainHeight(x, z);
    if (y < 0.3) continue;
    const slope = sampleSlope(x, z);
    if (slope > 1.7) continue;

    const summitScale = dist < 6.8 ? 0.62 : 0.96;
    const scale = (0.72 + hash2D(i + 900, 43) * 0.74) * summitScale;
    pines.push({
      x,
      y: y - 0.18,
      z,
      scale,
      heightStretch: 0.82 + hash2D(i + 900, 47) * 0.24,
      rotY: hash2D(i + 900, 59) * Math.PI * 2,
      tiltX: (hash2D(i + 900, 73) - 0.5) * 0.15,
      tiltZ: (hash2D(i + 900, 79) - 0.5) * 0.15,
      tint: hash2D(i + 900, 83),
    });
  }

  const shrubs = [];
  for (let i = 0; i < shrubTarget * 2.6 && shrubs.length < shrubTarget; i++) {
    const a = i * goldenAngle + 0.78;
    const t = Math.pow((i + 1) / (shrubTarget * 2.05), 0.56);
    const dist = 2.45 + t * 27.5;
    const x = Math.cos(a) * dist + (hash2D(i + 2100, 17) - 0.5) * 0.85;
    const z = Math.sin(a) * dist + (hash2D(i + 2100, 31) - 0.5) * 0.85;
    if (z > 21 || z < -32 || Math.abs(x) > 32) continue;
    if (isInsideRelayCompound(x, z, 0.08)) continue;

    const y = sampleMountainHeight(x, z);
    if (y < 0.25) continue;
    const slope = sampleSlope(x, z);
    if (slope > 1.9) continue;

    // Keep shrubs slightly more compact right below the bunker window so glow spills freely
    const nearFront = z > 1.6 && z < 6.2 && Math.abs(x + 0.5) < 3.4;
    const scale = (nearFront ? 0.62 : 0.72) + hash2D(i + 2100, 41) * (nearFront ? 0.55 : 0.78);
    shrubs.push({
      x,
      y: y - 0.08,
      z,
      scale,
      rotY: hash2D(i + 2100, 53) * Math.PI * 2,
      tiltX: (hash2D(i + 2100, 61) - 0.5) * 0.22,
      tiltZ: (hash2D(i + 2100, 67) - 0.5) * 0.22,
      tint: hash2D(i + 2100, 71),
    });
  }

  const ferns = [];
  for (let i = 0; i < fernTarget * 2.5 && ferns.length < fernTarget; i++) {
    const a = i * goldenAngle + 2.05;
    const t = Math.pow((i + 1) / (fernTarget * 2.0), 0.54);
    const dist = 2.35 + t * 21.5;
    const x = Math.cos(a) * dist + (hash2D(i + 4200, 19) - 0.5) * 0.65;
    const z = Math.sin(a) * dist + (hash2D(i + 4200, 23) - 0.5) * 0.65;
    if (z > 19 || z < -25 || Math.abs(x) > 26) continue;
    if (isInsideRelayCompound(x, z, 0.04)) continue;

    const y = sampleMountainHeight(x, z);
    if (y < 0.45) continue;

    const scale = 0.65 + hash2D(i + 4200, 37) * 0.68;
    ferns.push({
      x,
      y: y - 0.05,
      z,
      scale,
      rotY: hash2D(i + 4200, 47) * Math.PI * 2,
      tiltX: (hash2D(i + 4200, 59) - 0.5) * 0.18,
      tiltZ: (hash2D(i + 4200, 61) - 0.5) * 0.18,
      tint: hash2D(i + 4200, 73),
    });
  }

  const grassTufts = [];
  for (let i = 0; i < grassTarget * 2.2 && grassTufts.length < grassTarget; i++) {
    const a = i * goldenAngle + 0.33;
    const t = Math.pow((i + 1) / (grassTarget * 1.9), 0.6);
    const dist = 2.2 + t * 24.5;
    const x = Math.cos(a) * dist + (hash2D(i + 7100, 11) - 0.5) * 0.6;
    const z = Math.sin(a) * dist + (hash2D(i + 7100, 29) - 0.5) * 0.6;
    if (z > 20 || z < -27 || Math.abs(x) > 28) continue;
    if (isInsideRelayCompound(x, z, -0.05)) continue;

    const y = sampleMountainHeight(x, z);
    if (y < 0.35) continue;

    const scale = 0.72 + hash2D(i + 7100, 43) * 0.66;
    grassTufts.push({
      x,
      y: y - 0.05,
      z,
      scale,
      rotY: hash2D(i + 7100, 53) * Math.PI * 2,
      tiltX: (hash2D(i + 7100, 67) - 0.5) * 0.22,
      tiltZ: (hash2D(i + 7100, 71) - 0.5) * 0.22,
      tint: hash2D(i + 7100, 79),
    });
  }

  return { spruces, pines, shrubs, ferns, grassTufts };
}
