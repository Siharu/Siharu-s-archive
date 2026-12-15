// backdrop-collage-logic.js — Pure deterministic generator for post-apocalyptic
// stylized rectangular frames, torn newsprint broadsheets, ransom cutouts, and ash motes.

export const BACKDROP_THEMES = Object.freeze([
  'exhibition',
  'radio-card',
  'crt-study',
  'sequence',
  'radio-room',
  'about',
  'novel',
  'transmissions',
]);

const THEME_CONFIG = {
  exhibition: {
    seed: 4109,
    words: ['CYGNUS', 'BLACKOUT', 'SECTOR 04', 'AFTER SKY', 'RELAY', 'SIGNAL', 'ASHFALL', 'ARCHIVE'],
    accent: '#e83b3b',
    ochre: '#d49a45',
    cyan: '#42c4ff',
    boxCount: 16,
    paperCount: 7,
    ransomCount: 5,
    towerCount: 5,
    moteCount: 28,
    intensity: 1.0,
  },
  'radio-card': {
    seed: 7321,
    words: ['88—108', 'DEAD AIR', 'CARRIER', 'NOCTURNE', 'FM BAND', 'STATIC', 'LOST VOICE'],
    accent: '#e83b3b',
    ochre: '#dfa742',
    cyan: '#42c4ff',
    boxCount: 11,
    paperCount: 4,
    ransomCount: 4,
    towerCount: 3,
    moteCount: 18,
    intensity: 0.92,
  },
  'crt-study': {
    seed: 5519,
    words: ['WNCORE', 'CATHODE', 'TUBE 09', 'SIGNAL', 'WATCHER', 'NO CARRIER'],
    accent: '#e83b3b',
    ochre: '#c98e3a',
    cyan: '#42c4ff',
    boxCount: 12,
    paperCount: 5,
    ransomCount: 4,
    towerCount: 4,
    moteCount: 20,
    intensity: 0.88,
  },
  sequence: {
    seed: 8827,
    words: ['OPTICAL', 'SOLARIS', 'ECLIPSE', 'SANCTUM'],
    accent: '#e83b3b',
    ochre: '#dfa742',
    cyan: '#42c4ff',
    boxCount: 10,
    paperCount: 3,
    ransomCount: 2,
    towerCount: 3,
    moteCount: 16,
    intensity: 0.64,
  },
  'radio-room': {
    seed: 6143,
    words: ['88—108 MHZ', 'SHORTWAVE', 'SECTOR 04', 'DEAD AIR', 'NIGHT WATCH', 'TRANSMIT'],
    accent: '#e83b3b',
    ochre: '#dfa742',
    cyan: '#42c4ff',
    boxCount: 14,
    paperCount: 6,
    ransomCount: 4,
    towerCount: 4,
    moteCount: 22,
    intensity: 0.86,
  },
  about: {
    seed: 3187,
    words: ['SIHARU', 'CYGNUS', 'SOLO ARCHIVE', 'FIELD LOG', 'AFTER SKY'],
    accent: '#e83b3b',
    ochre: '#d49a45',
    cyan: '#42c4ff',
    boxCount: 12,
    paperCount: 5,
    ransomCount: 3,
    towerCount: 3,
    moteCount: 18,
    intensity: 0.78,
  },
  novel: {
    seed: 2903,
    words: ['MANUSCRIPT', 'LAST RELAY', 'INVERTED DUSK', 'SECTOR 04', 'ASH'],
    accent: '#e83b3b',
    ochre: '#d49a45',
    cyan: '#42c4ff',
    boxCount: 12,
    paperCount: 6,
    ransomCount: 3,
    towerCount: 3,
    moteCount: 18,
    intensity: 0.76,
  },
  transmissions: {
    seed: 9413,
    words: ['FIELD LOG', 'TX-05', 'BLACKOUT', 'SIGNAL', 'RELAY'],
    accent: '#e83b3b',
    ochre: '#dfa742',
    cyan: '#42c4ff',
    boxCount: 12,
    paperCount: 5,
    ransomCount: 4,
    towerCount: 4,
    moteCount: 18,
    intensity: 0.80,
  },
};

export function createSeededRng(seed = 1) {
  let a = (Number(seed) >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function resolveBackdropTheme(themeKey) {
  const key = String(themeKey || 'exhibition');
  return THEME_CONFIG[key] ? { key, ...THEME_CONFIG[key] } : { key: 'exhibition', ...THEME_CONFIG.exhibition };
}

/**
 * Generates deterministic torn-edge polygon offsets along a rectangle perimeter
 * for realistic weathered broadsheet / newsprint clippings.
 */
export function buildTornEdgePoints(width, height, rng, step = 18) {
  const w = Math.max(24, Number(width) || 120);
  const h = Math.max(24, Number(height) || 80);
  const pts = [];
  const jitter = Math.min(5.5, Math.min(w, h) * 0.045);

  const cols = Math.max(3, Math.round(w / step));
  const rows = Math.max(3, Math.round(h / step));

  for (let i = 0; i <= cols; i++) {
    const x = (i / cols) * w;
    const y = (i === 0 || i === cols ? 0 : (rng() - 0.5) * jitter * 1.4);
    pts.push({ x, y });
  }
  for (let j = 1; j <= rows; j++) {
    const y = (j / rows) * h;
    const x = w + (j === rows ? 0 : (rng() - 0.5) * jitter * 1.6);
    pts.push({ x, y });
  }
  for (let i = cols - 1; i >= 0; i--) {
    const x = (i / cols) * w;
    const y = h + (i === 0 ? 0 : (rng() - 0.5) * jitter * 1.8);
    pts.push({ x, y });
  }
  for (let j = rows - 1; j >= 1; j--) {
    const y = (j / rows) * h;
    const x = (rng() - 0.5) * jitter * 1.6;
    pts.push({ x, y });
  }
  return pts;
}

/**
 * Builds randomized ransom-note cutout chips for a phrase (each character gets
 * distinct tilt, paper/ink polarity, scale, and vertical baseline jitter).
 */
export function buildRansomStrip(phrase, rng) {
  const text = String(phrase || 'SIGNAL').toUpperCase();
  const palettes = [
    { bg: '#dcd3be', fg: '#111216', border: 'rgba(18, 18, 22, 0.55)' }, // aged newsprint
    { bg: '#151821', fg: '#ede5d2', border: 'rgba(220, 210, 190, 0.32)' }, // charred carbon
    { bg: '#b82529', fg: '#f4eee0', border: 'rgba(255, 200, 190, 0.35)' }, // crimson stamp
    { bg: '#272420', fg: '#dfa742', border: 'rgba(223, 167, 66, 0.38)' }, // oxidized ochre
    { bg: '#c5bcab', fg: '#14151a', border: 'rgba(18, 18, 22, 0.45)' }, // weathered bone
  ];
  const fontStyles = ['bold', 'normal', 'bold', 'italic bold'];
  const chips = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ') {
      chips.push({ char: ' ', isSpace: true });
      continue;
    }
    const pal = palettes[Math.floor(rng() * palettes.length)];
    chips.push({
      char: ch,
      isSpace: false,
      bg: pal.bg,
      fg: pal.fg,
      border: pal.border,
      rotDeg: (rng() - 0.5) * 14,
      offsetY: (rng() - 0.5) * 5.5,
      scale: 0.88 + rng() * 0.28,
      padX: 4 + Math.floor(rng() * 5),
      padY: 3 + Math.floor(rng() * 4),
      fontStyle: fontStyles[Math.floor(rng() * fontStyles.length)],
      serif: rng() > 0.48,
    });
  }
  return chips;
}

/**
 * Generates the complete normalized layout specification for a post-apocalyptic
 * backdrop scene (stylized boxes, torn newsprint clippings, ransom strips,
 * distant ruined towers, and drifting ash/ember motes).
 */
export function generateBackdropLayout({ theme = 'exhibition', width = 1440, height = 900 } = {}) {
  const cfg = resolveBackdropTheme(theme);
  const w = Math.max(320, Number(width) || 1440);
  const h = Math.max(220, Number(height) || 900);
  const rng = createSeededRng(cfg.seed + Math.round(w * 0.05) * 17);
  const isCompact = w < 640 || h < 420;
  const densityScale = isCompact ? 0.65 : 1.0;

  // 1. Stylized overlapping brutalist rectangles (wireframe, hatched, offset shadow, hazard-trimmed)
  const boxCount = Math.max(4, Math.round(cfg.boxCount * densityScale));
  const boxes = [];
  for (let i = 0; i < boxCount; i++) {
    const kindRoll = rng();
    const kind =
      kindRoll < 0.34
        ? 'wireframe'
        : kindRoll < 0.60
          ? 'hatched'
          : kindRoll < 0.82
            ? 'monolith-slab'
            : 'hazard-strip';
    const bw = kind === 'hazard-strip' ? 0.14 + rng() * 0.20 : 0.08 + rng() * 0.22;
    const bh = kind === 'hazard-strip' ? 0.025 + rng() * 0.032 : 0.07 + rng() * 0.24;
    boxes.push({
      x: -0.04 + rng() * 0.94,
      y: -0.03 + rng() * 0.94,
      w: bw,
      h: bh,
      rotDeg: (rng() - 0.5) * (kind === 'hazard-strip' ? 7 : 4.2),
      kind,
      accentTone: rng() < 0.36 ? 'crimson' : rng() < 0.68 ? 'ochre' : 'cyan',
      opacity: (0.14 + rng() * 0.24) * cfg.intensity,
      hasCrops: rng() > 0.35,
      hasOffsetShadow: rng() > 0.42,
      depth: 0.2 + rng() * 0.8,
    });
  }

  // 2. Torn post-apocalyptic newsprint / broadsheet clippings
  const paperCount = Math.max(2, Math.round(cfg.paperCount * densityScale));
  const papers = [];
  for (let i = 0; i < paperCount; i++) {
    // Bias placement toward outer/upper-middle/side negative spaces so hero headings stay ultra-readable
    const lane = i % 3;
    const xBase = lane === 0 ? 0.02 + rng() * 0.24 : lane === 1 ? 0.34 + rng() * 0.28 : 0.66 + rng() * 0.26;
    const yBase = (i / paperCount) * 0.78 + rng() * 0.16;
    const pw = 0.14 + rng() * 0.16;
    const ph = 0.16 + rng() * 0.22;
    papers.push({
      x: Math.min(0.84, xBase),
      y: Math.min(0.82, yBase),
      w: pw,
      h: ph,
      rotDeg: (rng() - 0.5) * 14,
      columns: rng() > 0.45 ? 2 : 3,
      hasHalftonePhoto: rng() > 0.32,
      redactions: 2 + Math.floor(rng() * 4),
      hasTape: rng() > 0.25,
      tapeAngle: (rng() - 0.5) * 28,
      headline: cfg.words[Math.floor(rng() * cfg.words.length)],
      opacity: (0.18 + rng() * 0.16) * cfg.intensity,
      seed: Math.floor(rng() * 100000),
      depth: 0.3 + rng() * 0.7,
    });
  }

  // 3. Ransom-note cutout word strips
  const ransomCount = Math.max(2, Math.round(cfg.ransomCount * densityScale));
  const ransomStrips = [];
  for (let i = 0; i < ransomCount; i++) {
    const phrase = cfg.words[i % cfg.words.length];
    const sideRight = i % 2 === 1;
    ransomStrips.push({
      x: sideRight ? 0.56 + rng() * 0.28 : 0.04 + rng() * 0.32,
      y: 0.08 + (i / Math.max(1, ransomCount)) * 0.76 + (rng() - 0.5) * 0.08,
      rotDeg: (rng() - 0.5) * 9.5,
      scale: (isCompact ? 0.74 : 0.85) + rng() * 0.28,
      opacity: (0.28 + rng() * 0.22) * cfg.intensity,
      chips: buildRansomStrip(phrase, rng),
      depth: 0.45 + rng() * 0.55,
    });
  }

  // 4. Distant ruined relay towers & broken brutalist skyline silhouettes
  const towerCount = Math.max(2, Math.round(cfg.towerCount * densityScale));
  const towers = [];
  for (let i = 0; i < towerCount; i++) {
    towers.push({
      x: 0.06 + (i / Math.max(1, towerCount - 1)) * 0.88 + (rng() - 0.5) * 0.08,
      heightRatio: 0.16 + rng() * 0.28,
      widthPx: 14 + rng() * 26,
      leanDeg: (rng() - 0.5) * 8.5,
      hasBeacon: rng() > 0.42,
      beaconPhase: rng() * Math.PI * 2,
      style: rng() > 0.45 ? 'lattice-pylon' : 'broken-monolith',
      alpha: (0.14 + rng() * 0.16) * cfg.intensity,
    });
  }

  // 5. Drifting post-apocalyptic ash flakes & warm distant embers
  const moteCount = Math.max(8, Math.round(cfg.moteCount * densityScale));
  const motes = [];
  for (let i = 0; i < moteCount; i++) {
    const isEmber = rng() < 0.28;
    motes.push({
      x: rng(),
      y: rng(),
      size: isEmber ? 1.1 + rng() * 1.6 : 1.4 + rng() * 2.8,
      speedX: (isEmber ? 0.008 : 0.005) + rng() * 0.012,
      speedY: isEmber ? -(0.006 + rng() * 0.014) : 0.006 + rng() * 0.016,
      phase: rng() * Math.PI * 2,
      isEmber,
      alpha: (isEmber ? 0.35 + rng() * 0.45 : 0.14 + rng() * 0.24) * cfg.intensity,
    });
  }

  // Tall sections (e.g. #exhibition catalog) benefit from explicit upper header-band anchors
  // so the opening editorial negative space behind headings/leads feels richly composed.
  const isTallSection = h > w * 1.15;
  if (isTallSection) {
    const bandMaxY = Math.min(0.24, 340 / h);
    const headerBoxes = [
      { x: 0.34, y: bandMaxY * 0.14, w: 0.24, h: bandMaxY * 0.62, rotDeg: -1.8, kind: 'wireframe', accentTone: 'ochre', opacity: 0.32 * cfg.intensity, hasCrops: true, hasOffsetShadow: false, depth: 0.5 },
      { x: 0.44, y: bandMaxY * 0.08, w: 0.18, h: bandMaxY * 0.11, rotDeg: -2.4, kind: 'hazard-strip', accentTone: 'ochre', opacity: 0.34 * cfg.intensity, hasCrops: false, hasOffsetShadow: true, depth: 0.65 },
      { x: 0.72, y: bandMaxY * 0.10, w: 0.22, h: bandMaxY * 0.68, rotDeg: 2.1, kind: 'hatched', accentTone: 'crimson', opacity: 0.24 * cfg.intensity, hasCrops: true, hasOffsetShadow: false, depth: 0.45 },
      { x: 0.03, y: bandMaxY * 0.68, w: 0.16, h: bandMaxY * 0.10, rotDeg: 1.5, kind: 'hazard-strip', accentTone: 'crimson', opacity: 0.30 * cfg.intensity, hasCrops: false, hasOffsetShadow: false, depth: 0.55 },
    ];
    boxes.push(...headerBoxes);

    papers.push(
      {
        x: 0.36,
        y: bandMaxY * 0.18,
        w: 0.19,
        h: Math.min(0.11, 240 / h),
        rotDeg: -4.6,
        columns: 2,
        hasHalftonePhoto: true,
        redactions: 3,
        hasTape: true,
        tapeAngle: -14,
        headline: cfg.words[1] || 'BLACKOUT',
        opacity: 0.32 * cfg.intensity,
        seed: cfg.seed + 901,
        depth: 0.55,
      },
      {
        x: 0.74,
        y: bandMaxY * 0.12,
        w: 0.18,
        h: Math.min(0.10, 220 / h),
        rotDeg: 5.8,
        columns: 3,
        hasHalftonePhoto: false,
        redactions: 3,
        hasTape: true,
        tapeAngle: 18,
        headline: cfg.words[2] || 'SECTOR 04',
        opacity: 0.28 * cfg.intensity,
        seed: cfg.seed + 902,
        depth: 0.5,
      }
    );

    ransomStrips.push(
      {
        x: 0.37,
        y: bandMaxY * 0.54,
        rotDeg: -3.2,
        scale: isCompact ? 0.76 : 0.98,
        opacity: 0.48 * cfg.intensity,
        chips: buildRansomStrip(cfg.words[0] || 'CYGNUS', rng),
        depth: 0.7,
      },
      {
        x: 0.70,
        y: bandMaxY * 0.64,
        rotDeg: 4.1,
        scale: isCompact ? 0.72 : 0.90,
        opacity: 0.44 * cfg.intensity,
        chips: buildRansomStrip(cfg.words[3] || 'AFTER SKY', rng),
        depth: 0.65,
      }
    );
  }

  return {
    theme: cfg.key,
    width: w,
    height: h,
    intensity: cfg.intensity,
    boxes,
    papers,
    ransomStrips,
    towers,
    motes,
  };
}
