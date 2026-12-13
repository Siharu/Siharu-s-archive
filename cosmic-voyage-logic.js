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
    subtitle: 'Heliosphere · Eight Planetary Orbits',
    start: 0.47,
    end: 0.72,
    target: 0.59,
    expStart: 13,
    expEnd: 9,
    freqLabel: '108.0 MHz · Ecliptic',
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

export function getStageTargetProgress(stageId) {
  const stage = COSMIC_STAGES.find((s) => s.id === stageId);
  return stage ? stage.target : 0.06;
}

export function shouldTriggerBoundaryGlitch(prevProgress, nextProgress) {
  const a = clamp01(prevProgress);
  const b = clamp01(nextProgress);
  if (Math.abs(b - a) < 0.002) return false;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return BOUNDARY_THRESHOLDS.some((th) => lo < th && hi >= th);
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
    // Sol System: sweeping high-angle ecliptic overview curving smoothly into inner Earth orbit
    const t = clamp01((p - 0.46) / 0.28);
    const ease = t * t * (3 - 2 * t);
    camX = lerp(21.5, 5.8, ease);
    camY = lerp(17.5, 3.1, ease);
    camZ = lerp(41.0, 14.8, ease);
    lookX = lerp(0, 2.0, ease);
    lookY = lerp(-0.5, 0, ease);
    lookZ = lerp(0, 1.1, ease);
    fov = lerp(47, 41, ease);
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
