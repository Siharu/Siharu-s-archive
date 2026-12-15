export const COSMIC_STAGES = [
  {
    id: 'cygnus',
    num: '01',
    label: 'Cygnus',
    title: 'Cygnus Constellation',
    subtitle: 'Northern Cross · Cygnus X-1 Radio Beacon',
    start: 0.0,
    end: 0.25,
    target: 0.06,
    expStart: 19,
    expEnd: 17,
    freqLabel: '1420.4 MHz · H-I Line',
  },
  {
    id: 'warp',
    num: '02',
    label: 'Transit',
    title: 'Orion Arm Transit',
    subtitle: 'Interstellar Powers-of-Ten Descent',
    start: 0.25,
    end: 0.47,
    target: 0.36,
    expStart: 17,
    expEnd: 13,
    freqLabel: '408.0 MHz · Drift',
  },
  {
    id: 'sol',
    num: '03',
    label: 'Sol System',
    title: 'Sol System',
    subtitle: 'Helical Galactic Drift · Eight Planetary Orbits',
    start: 0.47,
    end: 0.72,
    target: 0.59,
    expStart: 13,
    expEnd: 9,
    freqLabel: '108.0 MHz · Helical Drift',
  },
  {
    id: 'earth',
    num: '04',
    label: 'Earth',
    title: 'Earth Orbit',
    subtitle: 'Terran Atmosphere · Surface Approach',
    start: 0.72,
    end: 1.0,
    target: 0.85,
    expStart: 9,
    expEnd: 6,
    freqLabel: '91.4 MHz · SIHARU Lock',
  },
];

// Mobile-exclusive vertical Powers-of-Ten Descent stages (9:16 portrait axis)
export const MOBILE_COSMIC_STAGES = [
  {
    id: 'zenith',
    num: '01',
    label: 'Pulsar Zenith',
    title: 'Cygnus Polar Spire',
    subtitle: 'Relativistic Twin Jets · Astrometric Meridian',
    start: 0.0,
    end: 0.26,
    target: 0.08,
    expStart: 19,
    expEnd: 16,
    freqLabel: '1420.4 MHz · Polar Axis',
  },
  {
    id: 'cascade',
    num: '02',
    label: 'Signal Shaft',
    title: 'Logarithmic Cascade',
    subtitle: 'Vertical Powers-of-Ten Aperture Drop',
    start: 0.26,
    end: 0.50,
    target: 0.38,
    expStart: 16,
    expEnd: 12,
    freqLabel: '408.0 MHz · Vertical Drop',
  },
  {
    id: 'orrery',
    num: '03',
    label: 'Helical Orrery',
    title: 'Solar Helical Wake',
    subtitle: 'Sun Galactic Flight · Corkscrew Planetary Trails',
    start: 0.50,
    end: 0.74,
    target: 0.62,
    expStart: 12,
    expEnd: 9,
    freqLabel: '108.0 MHz · Helical Wake',
  },
  {
    id: 'stratosphere',
    num: '04',
    label: 'Stratosphere',
    title: 'Aurora Relay Descent',
    subtitle: 'Orbital Signal Spire · Ionosphere Plunge',
    start: 0.74,
    end: 1.0,
    target: 0.84,
    expStart: 9,
    expEnd: 6,
    freqLabel: '91.4 MHz · SIHARU Entry',
  },
];

// Real approximate relative sky positions of Cygnus (Northern Cross) + Cygnus X-1
export const CYGNUS_STARS = [
  { id: 'deneb', name: 'Deneb', mag: 1.25, pos: [0.0, 14.5, -18.0], color: 0xdbeafe, size: 1.9 },
  { id: 'sadr', name: 'Sadr', mag: 2.23, pos: [-0.8, 3.8, -14.5], color: 0xfef3c7, size: 1.65 },
  { id: 'gienah', name: 'Gienah', mag: 2.48, pos: [11.2, 6.2, -16.2], color: 0xfde68a, size: 1.45 },
  { id: 'fawaris', name: 'Fawaris', mag: 2.86, pos: [-12.4, 1.4, -15.6], color: 0xe0f2fe, size: 1.4 },
  { id: 'zeta', name: 'Zeta Cygni', mag: 3.21, pos: [19.8, 10.6, -19.5], color: 0xfed7aa, size: 1.15 },
  { id: 'iota', name: 'Iota Cygni', mag: 3.76, pos: [-20.5, -1.6, -18.8], color: 0xe0e7ff, size: 1.1 },
  { id: 'eta', name: 'Eta Cygni', mag: 3.89, pos: [-1.4, -4.6, -12.8], color: 0xfde68a, size: 1.15 },
  { id: 'albireo', name: 'Albireo', mag: 3.05, pos: [-2.2, -14.8, -11.5], color: 0xfbbf24, size: 1.55 },
  { id: 'cygx1', name: 'Cygnus X-1', mag: 1.8, pos: [2.8, -2.2, -12.4], color: 0xe83b3b, size: 1.75, isBeacon: true },
];

export const CYGNUS_EDGES = [
  ['deneb', 'sadr'],
  ['sadr', 'eta'],
  ['eta', 'albireo'],
  ['fawaris', 'sadr'],
  ['sadr', 'gienah'],
  ['iota', 'fawaris'],
  ['gienah', 'zeta'],
  ['sadr', 'cygx1'],
];

export const BOUNDARY_THRESHOLDS = [0.25, 0.47, 0.72, 0.94];
export const MOBILE_BOUNDARY_THRESHOLDS = [0.26, 0.50, 0.74, 0.94];

const SUPERSCRIPTS = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
};

export function clamp01(v) {
  if (!Number.isFinite(v)) return 0;
  return Math.min(1, Math.max(0, v));
}

export function smoothstep(edge0, edge1, x) {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function formatPowerOfTen(exponent) {
  const rounded = Math.round(exponent);
  const sup = String(rounded)
    .split('')
    .map((ch) => SUPERSCRIPTS[ch] || ch)
    .join('');
  return `10${sup} m`;
}

/**
 * Selects whether to run the bespoke vertical mobile visual suite or the
 * widescreen desktop suite. Supports ?experience=mobile|desktop URL overrides.
 */
export function selectExperienceProfile({ width = 1440, isCoarsePointer = false, search = '' } = {}) {
  if (typeof search === 'string' && search) {
    const m = search.match(/[?&]experience=(mobile|desktop)\b/i);
    if (m) return m[1].toLowerCase();
  }
  if (Number.isFinite(width) && width <= 820) return 'mobile';
  if (isCoarsePointer) return 'mobile';
  return 'desktop';
}

export function getStageTargetProgress(stageId, profile = 'desktop') {
  const list = profile === 'mobile' ? MOBILE_COSMIC_STAGES : COSMIC_STAGES;
  const direct = list.find((s) => s.id === stageId);
  if (direct) return direct.target;

  // Map desktop stage IDs cleanly when running mobile profile (e.g. ?stage=sol)
  const crossMap = {
    cygnus: 'zenith',
    warp: 'cascade',
    sol: 'orrery',
    earth: 'stratosphere',
    zenith: 'cygnus',
    cascade: 'warp',
    orrery: 'sol',
    stratosphere: 'earth',
  };
  const mapped = list.find((s) => s.id === crossMap[stageId]);
  return mapped ? mapped.target : list[0].target;
}

export function shouldTriggerBoundaryGlitch(prevProgress, nextProgress, profile = 'desktop') {
  const a = clamp01(prevProgress);
  const b = clamp01(nextProgress);
  if (Math.abs(b - a) < 0.002) return false;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const thresholds = profile === 'mobile' ? MOBILE_BOUNDARY_THRESHOLDS : BOUNDARY_THRESHOLDS;
  return thresholds.some((th) => lo < th && hi >= th);
}

export function evaluateCosmicStage(rawProgress) {
  const p = clamp01(rawProgress);

  let stageIndex = COSMIC_STAGES.length - 1;
  for (let i = 0; i < COSMIC_STAGES.length; i++) {
    if (p < COSMIC_STAGES[i].end || i === COSMIC_STAGES.length - 1) {
      stageIndex = i;
      break;
    }
  }
  const stage = COSMIC_STAGES[stageIndex];
  const localT = clamp01((p - stage.start) / Math.max(0.0001, stage.end - stage.start));

  // Continuous Powers-of-Ten exponent from 10^19 m (Cygnus) down to 10^6 m (Low Earth Orbit)
  const exponent = lerp(stage.expStart, stage.expEnd, localT);

  // Layer visibility curves for seamless Powers-of-Ten cross-zoom
  const cygnusOpacity = 1 - smoothstep(0.19, 0.36, p);
  const warpIntensity =
    smoothstep(0.16, 0.28, p) * (1 - smoothstep(0.41, 0.52, p)) +
    smoothstep(0.66, 0.73, p) * (1 - smoothstep(0.75, 0.82, p)) * 0.72;
  const solOpacity = smoothstep(0.38, 0.49, p) * (1 - smoothstep(0.70, 0.80, p));
  const earthOpacity = smoothstep(0.69, 0.79, p);

  // Atmospheric re-entry plunge & seamless cloud-breach portal into "ANOTHER SKY" Hero
  const reentryIntensity = smoothstep(0.885, 0.942, p) * (1 - smoothstep(0.958, 0.996, p));
  const entryFlash = smoothstep(0.915, 0.952, p) * (1 - smoothstep(0.958, 0.994, p));
  const cosmicCanvasOpacity = 1 - smoothstep(0.928, 0.982, p);
  const heroReveal = smoothstep(0.918, 0.986, p);
  const heroTitleReveal = smoothstep(0.946, 0.996, p);

  // Chromatic glitch pulse near each Powers-of-Ten barrier
  let glitchIntensity = 0;
  for (const th of BOUNDARY_THRESHOLDS) {
    const dist = Math.abs(p - th);
    if (dist < 0.036) {
      glitchIntensity = Math.max(glitchIntensity, 1 - dist / 0.036);
    }
  }
  glitchIntensity = Math.max(glitchIntensity, entryFlash * 0.62);

  // Compute smooth 3D camera path per cosmic regime
  let camX = 0;
  let camY = 0;
  let camZ = 44;
  let lookX = 0;
  let lookY = 0;
  let lookZ = 0;
  let fov = 46;
  let cameraRoll = 0;

  if (p < 0.46) {
    // Cygnus framing -> diving straight through Cygnus X-1 & Orion Arm warp tunnel
    const t = clamp01(p / 0.46);
    const ease = t * t * (3 - 2 * t);
    camX = lerp(2.0, 0.25, ease);
    camY = lerp(1.4, 0.1, ease);
    camZ = lerp(45, 9.5, ease);
    lookX = lerp(0.35, 0, ease);
    lookY = lerp(0.8, 0, ease);
    lookZ = -14;
    fov = lerp(44, 72, smoothstep(0.18, 0.37, p)) - smoothstep(0.37, 0.46, p) * 22;
  } else if (p < 0.74) {
    // Sol System: co-moving view framing the Sun charging forward with all 8 planets & helical wakes cleanly inside frame
    const t = clamp01((p - 0.46) / 0.28);
    const ease = t * t * (3 - 2 * t);
    camX = lerp(12.0, 5.2, ease);
    camY = lerp(14.0, 3.4, ease);
    camZ = lerp(55.5, 17.5, ease);
    lookX = lerp(-10.5, 0.8, ease);
    lookY = lerp(-2.2, 0.1, ease);
    lookZ = lerp(3.4, 0.6, ease);
    fov = lerp(49, 41, ease);
  } else if (p < 0.855) {
    // Earth Orbital Showcase: crisp framing of Earth, Moon crescent, and 24-Part Space Station
    const t = clamp01((p - 0.74) / 0.115);
    const ease = t * t * (3 - 2 * t);
    camX = lerp(4.2, 1.45, ease);
    camY = lerp(1.25, 0.36, ease);
    camZ = lerp(13.2, 7.65, ease);
    lookX = lerp(-0.3, -0.05, ease);
    lookY = lerp(-0.2, 0.04, ease);
    lookZ = 0;
    fov = lerp(41, 42, ease);
  } else {
    // Cinematic Orbital Plunge: dive close enough that Earth's glowing cloud horizon fills the frame before breaching
    const t = clamp01((p - 0.855) / 0.145);
    const easeInOut = t * t * (3 - 2 * t);
    const diveCurve = Math.pow(easeInOut, 0.78);
    camX = lerp(1.45, 0.72, diveCurve);
    camY = lerp(0.36, 0.48, diveCurve);
    camZ = lerp(7.65, 2.74, diveCurve);
    lookX = lerp(-0.05, 0.42, diveCurve);
    lookY = lerp(0.04, 0.22, diveCurve);
    lookZ = lerp(0, 0.35, diveCurve);
    // Keep FOV tight while diving so Earth looms huge, widening subtly only at final cloud breach
    fov = lerp(42, 54, smoothstep(0.90, 0.98, p));
    // Smooth orbital spacecraft bank during descent, leveling back to 0 at landing
    cameraRoll = -0.15 * Math.sin(clamp01((p - 0.855) / 0.125) * Math.PI);
  }

  return {
    progress: p,
    profile: 'desktop',
    stageId: stage.id,
    stageIndex,
    stageNum: stage.num,
    stageLabel: stage.label,
    stageTitle: stage.title,
    stageSubtitle: stage.subtitle,
    freqLabel: stage.freqLabel,
    exponent: Math.round(exponent * 10) / 10,
    scaleLabel: formatPowerOfTen(exponent),
    cygnusOpacity: Math.round(cygnusOpacity * 1000) / 1000,
    warpIntensity: Math.round(warpIntensity * 1000) / 1000,
    solOpacity: Math.round(solOpacity * 1000) / 1000,
    earthOpacity: Math.round(earthOpacity * 1000) / 1000,
    reentryIntensity: Math.round(reentryIntensity * 1000) / 1000,
    entryFlash: Math.round(entryFlash * 1000) / 1000,
    cosmicCanvasOpacity: Math.round(cosmicCanvasOpacity * 1000) / 1000,
    heroReveal: Math.round(heroReveal * 1000) / 1000,
    heroTitleReveal: Math.round(heroTitleReveal * 1000) / 1000,
    cameraRoll: Math.round(cameraRoll * 10000) / 10000 || 0,
    glitchIntensity: Math.round(glitchIntensity * 1000) / 1000,
    cameraPos: [camX, camY, camZ],
    cameraLookAt: [lookX, lookY, lookZ],
    fov,
  };
}

/**
 * Mobile-exclusive Vertical Powers-of-Ten Descent evaluator.
 * Designed around a portrait 9:16 vertical drop:
 * 1. Pulsar Zenith -> 2. Logarithmic Signal Shaft -> 3. Vertical Helical Orrery -> 4. Aurora Relay Stratosphere Plunge
 */
export function evaluateMobileCosmicStage(rawProgress) {
  const p = clamp01(rawProgress);

  let stageIndex = MOBILE_COSMIC_STAGES.length - 1;
  for (let i = 0; i < MOBILE_COSMIC_STAGES.length; i++) {
    if (p < MOBILE_COSMIC_STAGES[i].end || i === MOBILE_COSMIC_STAGES.length - 1) {
      stageIndex = i;
      break;
    }
  }
  const stage = MOBILE_COSMIC_STAGES[stageIndex];
  const localT = clamp01((p - stage.start) / Math.max(0.0001, stage.end - stage.start));
  const exponent = lerp(stage.expStart, stage.expEnd, localT);

  // Overlapping vertical regime visibility curves
  const zenithOpacity = 1 - smoothstep(0.20, 0.36, p);
  const cascadeIntensity =
    smoothstep(0.18, 0.30, p) * (1 - smoothstep(0.45, 0.56, p)) +
    smoothstep(0.68, 0.74, p) * (1 - smoothstep(0.77, 0.84, p)) * 0.65;
  const orreryOpacity = smoothstep(0.43, 0.54, p) * (1 - smoothstep(0.71, 0.81, p));
  const stratosphereOpacity = smoothstep(0.70, 0.80, p);

  // Seamless stratospheric cloud-breach handoff into "ANOTHER SKY" Hero
  const reentryIntensity = smoothstep(0.885, 0.942, p) * (1 - smoothstep(0.958, 0.996, p));
  const entryFlash = smoothstep(0.915, 0.952, p) * (1 - smoothstep(0.958, 0.994, p));
  const cosmicCanvasOpacity = 1 - smoothstep(0.928, 0.982, p);
  const heroReveal = smoothstep(0.918, 0.986, p);
  const heroTitleReveal = smoothstep(0.946, 0.996, p);

  let glitchIntensity = 0;
  for (const th of MOBILE_BOUNDARY_THRESHOLDS) {
    const dist = Math.abs(p - th);
    if (dist < 0.036) {
      glitchIntensity = Math.max(glitchIntensity, 1 - dist / 0.036);
    }
  }
  glitchIntensity = Math.max(glitchIntensity, entryFlash * 0.65);

  // Portrait-tuned vertical camera descent choreography
  let camX = 0;
  let camY = 0;
  let camZ = 18;
  let lookX = 0;
  let lookY = 0;
  let lookZ = 0;
  let fov = 54;
  let cameraRoll = 0;

  if (p < 0.28) {
    // Stage 1: Framing the towering vertical Cygnus Polar Spire & astrometric rings
    const t = clamp01(p / 0.28);
    const ease = t * t * (3 - 2 * t);
    camX = lerp(0.9, -0.35, ease);
    camY = lerp(1.8, -0.8, ease);
    camZ = lerp(19.5, 11.5, ease);
    lookX = 0;
    lookY = lerp(0.3, -0.5, ease);
    lookZ = 0;
    fov = lerp(52, 60, ease);
  } else if (p < 0.51) {
    // Stage 2: Looking straight down the vertical logarithmic signal shaft
    const t = clamp01((p - 0.28) / 0.23);
    const ease = t * t * (3 - 2 * t);
    camX = lerp(-0.35, 0.15, ease);
    camY = lerp(7.5, -6.0, ease);
    camZ = lerp(11.5, 13.5, ease);
    lookX = 0;
    lookY = lerp(-4.5, -14.0, ease);
    lookZ = -1.5;
    fov = lerp(60, 74, Math.sin(ease * Math.PI)) * 0.18 + 56;
    cameraRoll = Math.sin(ease * Math.PI) * 0.12;
  } else if (p < 0.74) {
    // Stage 3: Co-moving 3/4 view framing the surging Sun + unified tilted helical planetary vortex
    const t = clamp01((p - 0.51) / 0.23);
    const ease = t * t * (3 - 2 * t);
    camX = lerp(2.6, -1.5, ease);
    camY = lerp(2.4, -2.5, ease);
    camZ = lerp(21.4, 17.6, ease);
    lookX = lerp(0.0, 0.1, ease);
    lookY = lerp(-0.4, -2.3, ease);
    lookZ = 0;
    fov = lerp(52, 48, ease);
  } else if (p < 0.86) {
    // Stage 4A: Framing the Orbital Signal Relay Spire above the glowing Terran aurora limb
    const t = clamp01((p - 0.74) / 0.12);
    const ease = t * t * (3 - 2 * t);
    camX = lerp(-1.1, 0.45, ease);
    camY = lerp(3.4, 1.35, ease);
    camZ = lerp(13.2, 9.4, ease);
    lookX = lerp(0.2, 0.0, ease);
    lookY = lerp(-0.6, -1.5, ease);
    lookZ = 0;
    fov = lerp(50, 52, ease);
  } else {
    // Stage 4B: Vertical dive past the relay spire straight through the aurora deck into "ANOTHER SKY"
    const t = clamp01((p - 0.86) / 0.14);
    const easeInOut = t * t * (3 - 2 * t);
    const dive = Math.pow(easeInOut, 0.76);
    camX = lerp(0.45, 0.0, dive);
    camY = lerp(1.35, -3.2, dive);
    camZ = lerp(9.4, 3.8, dive);
    lookX = 0;
    lookY = lerp(-1.5, -5.8, dive);
    lookZ = lerp(0, -1.2, dive);
    fov = lerp(52, 66, smoothstep(0.90, 0.98, p));
    cameraRoll = 0.13 * Math.sin(clamp01((p - 0.86) / 0.12) * Math.PI);
  }

  return {
    progress: p,
    profile: 'mobile',
    stageId: stage.id,
    stageIndex,
    stageNum: stage.num,
    stageLabel: stage.label,
    stageTitle: stage.title,
    stageSubtitle: stage.subtitle,
    freqLabel: stage.freqLabel,
    exponent: Math.round(exponent * 10) / 10,
    scaleLabel: formatPowerOfTen(exponent),
    zenithOpacity: Math.round(zenithOpacity * 1000) / 1000,
    cascadeIntensity: Math.round(cascadeIntensity * 1000) / 1000,
    orreryOpacity: Math.round(orreryOpacity * 1000) / 1000,
    stratosphereOpacity: Math.round(stratosphereOpacity * 1000) / 1000,
    reentryIntensity: Math.round(reentryIntensity * 1000) / 1000,
    entryFlash: Math.round(entryFlash * 1000) / 1000,
    cosmicCanvasOpacity: Math.round(cosmicCanvasOpacity * 1000) / 1000,
    heroReveal: Math.round(heroReveal * 1000) / 1000,
    heroTitleReveal: Math.round(heroTitleReveal * 1000) / 1000,
    cameraRoll: Math.round(cameraRoll * 10000) / 10000 || 0,
    glitchIntensity: Math.round(glitchIntensity * 1000) / 1000,
    cameraPos: [camX, camY, camZ],
    cameraLookAt: [lookX, lookY, lookZ],
    fov,
  };
}

function normalize3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Builds an orthonormal basis for the Solar System's helical galactic flight.
 * In reality the Sun moves through the Milky Way at ~220 km/s tilted ~60 deg
 * to the planetary ecliptic plane (eclipticTiltRad = 30 deg from perpendicular).
 */
export function createGalacticHelixFrame(
  velocityDir = [0.88, 0.24, -0.41],
  eclipticTiltRad = Math.PI / 6
) {
  const forward = normalize3(velocityDir);
  const refUp = Math.abs(forward[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0];
  const right = normalize3(cross3(forward, refUp));
  const upPerp = normalize3(cross3(right, forward));
  const c = Math.cos(eclipticTiltRad);
  const s = Math.sin(eclipticTiltRad);
  const up = normalize3([
    upPerp[0] * c + forward[0] * s,
    upPerp[1] * c + forward[1] * s,
    upPerp[2] * c + forward[2] * s,
  ]);
  const eclipticNormal = normalize3(cross3(up, right));
  return { forward, right, up, eclipticNormal };
}

/**
 * Computes a celestial body's instantaneous 3D position in the Sun's co-moving
 * helical flight frame (zero allocations when `out` is supplied).
 */
export function computeHelicalBodyPosition({
  frame,
  orbitRadius,
  angle,
  wakeLag = 0,
  out = null,
}) {
  const ca = Math.cos(angle) * orbitRadius;
  const sa = Math.sin(angle) * orbitRadius;
  const x = frame.up[0] * ca + frame.right[0] * sa - frame.forward[0] * wakeLag;
  const y = frame.up[1] * ca + frame.right[1] * sa - frame.forward[1] * wakeLag;
  const z = frame.up[2] * ca + frame.right[2] * sa - frame.forward[2] * wakeLag;
  if (out) {
    out[0] = x;
    out[1] = y;
    out[2] = z;
    return out;
  }
  return [x, y, z];
}

/**
 * Populates a Float32Array with a continuous 3D helical corkscrew trail starting
 * at the body's current position (i=0) and sweeping behind the Sun's motion vector.
 */
export function fillHelicalTrailBuffer({
  frame,
  orbitRadius,
  currentAngle,
  angularSpeed,
  driftSpeed,
  trailDuration,
  segments,
  wakeLag = 0,
  outPositions,
}) {
  const count = Math.max(2, Math.floor(segments));
  const f = frame.forward;
  const u = frame.up;
  const r = frame.right;

  for (let i = 0; i <= count; i++) {
    const frac = i / count;
    const tau = frac * trailDuration;
    const ang = currentAngle - angularSpeed * tau;
    const ca = Math.cos(ang) * orbitRadius;
    const sa = Math.sin(ang) * orbitRadius;
    const back = wakeLag + driftSpeed * tau;
    const o = i * 3;
    outPositions[o] = u[0] * ca + r[0] * sa - f[0] * back;
    outPositions[o + 1] = u[1] * ca + r[1] * sa - f[1] * back;
    outPositions[o + 2] = u[2] * ca + r[2] * sa - f[2] * back;
  }
  return outPositions;
}

