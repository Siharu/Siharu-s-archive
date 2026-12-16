// backdrop-collage-logic.js — Pure deterministic generator for realistic post-apocalyptic
// archival newspaper clippings (grounded in SIHARU / A Different Sky / Another Sky lore),
// scissors-cut ransom strips, distressed drafting frames, ruined relays, and ash motes.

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

/**
 * Authentic in-universe broadsheet clippings & field dispatches tied to
 * A Different Sky, Another Sky, WNCORE, Station Nine, Sector 04, and the 88–108 MHz dial.
 */
export const STORY_ARTICLES = Object.freeze([
  {
    id: 'outer-ridge-inversion',
    themes: ['exhibition', 'novel', 'about'],
    masthead: 'THE CYGNUS CHRONICLE',
    dateline: 'VOL. IX · NO. 41 · OUTER RIDGE EDITION',
    headline: 'HORIZON INVERTS OVER OUTER RIDGE',
    subhead: 'Black vessel grounded past low-tide mark as morning sky locks in midnight slate',
    byline: 'BY ARCHIVE DESK · SECTOR 04',
    body: [
      'Morning light along the dry basin failed to clear the horizon for a seventh consecutive dawn. Ochre haze pooled low across the gravel flats while upper cloud strata held the violet cast of an unexposed negative.',
      'Observers at the timber rail confirmed the hull remains motionless half a kilometer offshore. Notebooks wrapped in waxed linen have been moved to Station Nine lockers pending harbor clearance.',
    ],
    photoSrc: '/images/opt/Dawning%20sunset.webp',
    photoCaption: 'Fig. 01 — Outer Ridge basin at 06:14 after sky inversion.',
    stamp: 'POST-INVERSION',
  },
  {
    id: 'last-tower-942',
    themes: ['exhibition', 'radio-card', 'radio-room', 'novel'],
    masthead: 'NORTHERN SECTOR BULLETIN',
    dateline: 'ISSUE 94 · THREE WINTERS POST-ALIGNMENT',
    headline: '94.2 MHZ CHORD BREAKS DEAD AIR',
    subhead: 'Portable WNCORE unit locks faint piano cadence repeating every forty seconds',
    byline: 'FIELD DISPATCH · NORTHERN CAUSEWAY',
    body: [
      'Rain reached the mossy perimeter wall before the phosphor streetlights engaged. Steel guy-wires on the northern relay mast hummed softly through damp air despite mains isolation.',
      'Between 90 and 98 megahertz only salt wind crossed dead copper until 94.2 held steady. Someone beyond the outer ridge is still drawing current from an unbroken coastal line.',
    ],
    photoSrc: '/images/opt/lasttower.webp',
    photoCaption: 'Fig. 02 — Northern Sector steel relay mast under violet overcast.',
    stamp: '94.2 MHZ LOCK',
  },
  {
    id: 'flooded-shoreline-crossing',
    themes: ['exhibition', 'novel', 'transmissions'],
    masthead: 'HARBOR WATCH GAZETTE',
    dateline: 'FINAL PRINT RUN · FLOODED CAUSEWAY',
    headline: 'TIDE SUBMERGES COASTAL TREELINE',
    subhead: 'Overturned rowboat and pale shoreline mark last open passage south of Station Nine',
    byline: 'COASTAL SURVEY · REEL 04',
    body: [
      'Low tide no longer retreats to its pre-blackout markers. Service roads linking Station Nine to the flooded causeway remain passable only at first light before mist closes the canopy.',
      'Two travelers were logged crossing the flats carrying sealed cassette reels recorded prior to the winter outage. No return signal has been confirmed from the south pier.',
    ],
    photoSrc: '/images/opt/ever%20lasting%20paradise%202.webp',
    photoCaption: 'Fig. 06 — Submerged canopy trees and overturned hull at low water.',
    stamp: 'SECTOR 04',
  },
  {
    id: 'wncore-cathode-grid',
    themes: ['crt-study', 'exhibition', 'transmissions', 'sequence'],
    masthead: 'WNCORE SIGNAL MONITOR',
    dateline: 'LOG 09-B · CORRIDOR TELEMETRY',
    headline: 'IDLE CATHODE HOLDS CRIMSON GRID',
    subhead: 'Rusted WNCORE receiver illuminates empty room without carrier input',
    byline: 'HARDWARE AUDIT · TUBE 09',
    body: [
      'Technicians inspecting the lower corridor reported a weathered console receiver projecting a warped crimson grid across curved glass despite severed roof leads.',
      'Residual phosphor decay persists long after mains disconnect. Personnel are advised not to kneel within one meter of active cathode housings during nocturnal sweeps.',
    ],
    photoSrc: '/images/opt/Retrotv.webp',
    photoCaption: 'Fig. 05 — WNCORE console displaying persistent crimson grid.',
    stamp: 'NO CARRIER',
  },
  {
    id: 'fm-band-five-channels',
    themes: ['radio-card', 'radio-room', 'transmissions'],
    masthead: 'SHORTWAVE & FM MONITOR',
    dateline: '88–108 MHZ BAND LOG · NIGHT WATCH',
    headline: 'FIVE BROADCASTS HOLD THE DIAL',
    subhead: 'Another Sky Lament on 90.2 leads nocturnal transmissions across Cygnus band',
    byline: 'ACOUSTIC ARCHIVE · CH-01 TO CH-05',
    body: [
      'Continuous sweeps confirm five stable carriers surviving static drift: 90.2 Another Sky Lament, 94.2 After The Last Traveler, 98.2 Beneath Silent Glass, 102.2 Abo ang Kalibutan, and 106.2 Echoes of a Family.',
      'Signal integrity improves after midnight when sodium lamps dim along the transit platform. Listeners should fine-tune manually to suppress adjacent-channel hiss.',
    ],
    photoSrc: '/images/opt/mindspace.webp',
    photoCaption: 'Fig. 07 — Spectral fault line recorded across 90.2–106.2 MHz.',
    stamp: 'BAND ACTIVE',
  },
  {
    id: 'murmuration-weather-front',
    themes: ['exhibition', 'novel', 'sequence'],
    masthead: 'COASTAL METEOROLOGY WIRE',
    dateline: 'BULLETIN 03 · SILVER RAIN ADVISORY',
    headline: 'FLOCKS SUSPEND IN SLANTING RAIN',
    subhead: 'Drifting murmuration turns sideways above coastal grass as pressure drops',
    byline: 'OBSERVATION RAIL · SECTOR 04',
    body: [
      'When the birds lifted from the tall grass in a single silver ribbon, barometric instruments at the station fell six millibars in ten minutes.',
      'Cloud strata drifted against prevailing wind currents for the second week running. Field notes and hand-sketched horizons remain archived inside the magnetic tape vault.',
    ],
    photoSrc: '/images/opt/Murmuration.webp',
    photoCaption: 'Fig. 03 — Silver rain front over tall coastal grass.',
    stamp: 'ARCHIVE COPY',
  },
  {
    id: 'station-nine-negatives',
    themes: ['about', 'exhibition', 'transmissions'],
    masthead: 'STATION NINE ARCHIVE DIGEST',
    dateline: 'ACCESSION 18 · MAGNETIC TAPE VAULT',
    headline: 'PERSONNEL NEGATIVES RECOVERED',
    subhead: 'Eighteen optical plates and waxed-linen notebooks cataloged after winter blackout',
    byline: 'CURATORIAL LOG · SIHARU',
    body: [
      'Inspectors clearing the southern transit platform recovered intact silver-gelatin portraits and double-exposed horizon plates sealed inside steel canisters.',
      'Each still plate corresponds to a logged frequency on the 88–108 MHz receiver. All original prints remain preserved untouched behind archival glass.',
    ],
    photoSrc: '/images/opt/strangers.webp',
    photoCaption: 'Fig. 09 — Silhouettes beneath sodium lamps, winter blackout.',
    stamp: 'VERIFIED',
  },
  {
    id: 'serphiric-storm-heads',
    themes: ['sequence', 'radio-card', 'radio-room', 'about'],
    masthead: 'MARITIME HORIZON REPORT',
    dateline: 'PLATE 10 · TIMBER RAIL OBSERVATORY',
    headline: 'INDIGO CLOUDS TOWER OVER SEA',
    subhead: 'Calm water mirrors storm strata along silent northern coastline',
    byline: 'NIGHT WATCH · CYGNUS PROJECT',
    body: [
      'No vessels crossed the outer channel between dusk and 04:00. Towering indigo cloud heads stood motionless above glass-calm water while faint static pulsed on 98.2 MHz.',
      'Watchers stationed at the rail logged clear visual bearings before fog reclaimed the pier before dawn.',
    ],
    photoSrc: '/images/opt/serphiric%20bloom.webp',
    photoCaption: 'Fig. 10 — Indigo storm strata mirrored over calm coastal water.',
    stamp: 'REEL 04',
  },
]);

const THEME_CONFIG = {
  exhibition: {
    seed: 4109,
    words: ['CYGNUS', 'SECTOR 04', '94.2 MHZ', 'AFTER SKY', 'LAST TOWER', 'BLACKOUT', 'STATION 9', 'WNCORE'],
    accent: '#e83b3b',
    ochre: '#d49a45',
    cyan: '#42c4ff',
    boxCount: 11,
    paperCount: 6,
    ransomCount: 4,
    towerCount: 5,
    moteCount: 24,
    intensity: 1.0,
  },
  'radio-card': {
    seed: 7321,
    words: ['90.2 MHZ', '94.2 LOCK', 'DEAD AIR', 'WNCORE', '88—108', 'CYGNUS FM'],
    accent: '#e83b3b',
    ochre: '#dfa742',
    cyan: '#42c4ff',
    boxCount: 8,
    paperCount: 4,
    ransomCount: 3,
    towerCount: 3,
    moteCount: 16,
    intensity: 0.94,
  },
  'crt-study': {
    seed: 5519,
    words: ['WNCORE', 'TUBE 09', 'NO CARRIER', 'CATHODE', 'WATCHER', 'SECTOR 04'],
    accent: '#e83b3b',
    ochre: '#c98e3a',
    cyan: '#42c4ff',
    boxCount: 9,
    paperCount: 4,
    ransomCount: 3,
    towerCount: 4,
    moteCount: 18,
    intensity: 0.90,
  },
  sequence: {
    seed: 8827,
    words: ['REEL 04', 'OPTICAL', 'INVERSION', 'CYGNUS'],
    accent: '#e83b3b',
    ochre: '#dfa742',
    cyan: '#42c4ff',
    boxCount: 7,
    paperCount: 3,
    ransomCount: 2,
    towerCount: 3,
    moteCount: 14,
    intensity: 0.66,
  },
  'radio-room': {
    seed: 6143,
    words: ['88—108 MHZ', '94.2 CHORD', 'DEAD AIR', 'WNCORE', 'NIGHT WATCH', 'SECTOR 04'],
    accent: '#e83b3b',
    ochre: '#dfa742',
    cyan: '#42c4ff',
    boxCount: 10,
    paperCount: 5,
    ransomCount: 3,
    towerCount: 4,
    moteCount: 20,
    intensity: 0.88,
  },
  about: {
    seed: 3187,
    words: ['SIHARU', 'CYGNUS', 'STATION 9', 'AFTER SKY', 'REEL 04'],
    accent: '#e83b3b',
    ochre: '#d49a45',
    cyan: '#42c4ff',
    boxCount: 9,
    paperCount: 4,
    ransomCount: 3,
    towerCount: 3,
    moteCount: 16,
    intensity: 0.80,
  },
  novel: {
    seed: 2903,
    words: ['LAST RELAY', 'WAXED LINEN', 'INVERTED DUSK', 'SECTOR 04', '94.2 MHZ'],
    accent: '#e83b3b',
    ochre: '#d49a45',
    cyan: '#42c4ff',
    boxCount: 9,
    paperCount: 5,
    ransomCount: 3,
    towerCount: 3,
    moteCount: 16,
    intensity: 0.78,
  },
  transmissions: {
    seed: 9413,
    words: ['TX-05', 'FIELD LOG', 'WNCORE', 'STATION 9', 'BLACKOUT'],
    accent: '#e83b3b',
    ochre: '#dfa742',
    cyan: '#42c4ff',
    boxCount: 9,
    paperCount: 4,
    ransomCount: 3,
    towerCount: 4,
    moteCount: 16,
    intensity: 0.82,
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
 * Selects theme-matched SIHARU story articles deterministically without immediate repeats.
 */
export function selectThemeArticles(themeKey, count, rng) {
  const key = resolveBackdropTheme(themeKey).key;
  const preferred = STORY_ARTICLES.filter((a) => a.themes.includes(key));
  const fallback = STORY_ARTICLES.filter((a) => !a.themes.includes(key));
  const pool = [...preferred, ...fallback];
  const out = [];
  const startIdx = Math.floor(rng() * Math.max(1, preferred.length));
  for (let i = 0; i < count; i++) {
    out.push(pool[(startIdx + i) % pool.length]);
  }
  return out;
}

/**
 * Generates deterministic high-frequency deckled torn-paper polygon points
 * with subtle fiber notches along a rectangle perimeter.
 */
export function buildTornEdgePoints(width, height, rng, step = 11) {
  const w = Math.max(24, Number(width) || 160);
  const h = Math.max(24, Number(height) || 120);
  const pts = [];
  const baseJitter = Math.min(4.8, Math.min(w, h) * 0.032);

  const cols = Math.max(6, Math.round(w / step));
  const rows = Math.max(6, Math.round(h / step));

  // Add subtle corner tear notches on 1-2 corners for authenticity
  const notchTopRight = rng() > 0.45 ? 5 + rng() * 8 : 0;
  const notchBotLeft = rng() > 0.55 ? 5 + rng() * 9 : 0;

  // Top edge (mostly straight scissor cut or rough tear)
  const topRough = rng() > 0.4 ? 1.0 : 0.45;
  for (let i = 0; i <= cols; i++) {
    const t = i / cols;
    const x = t * w - (i === cols ? notchTopRight : 0);
    const wave = Math.sin(t * Math.PI * 3.5) * 1.1;
    const y = i === 0 || i === cols ? 0 : wave + (rng() - 0.5) * baseJitter * 1.3 * topRough;
    pts.push({ x, y });
  }
  if (notchTopRight > 0) {
    pts.push({ x: w - notchTopRight * 0.4, y: notchTopRight * 0.55 });
    pts.push({ x: w, y: notchTopRight });
  }
  // Right edge (torn down grain)
  for (let j = 1; j <= rows; j++) {
    const t = j / rows;
    const y = Math.max(notchTopRight, t * h);
    const x = w + (j === rows ? 0 : (rng() - 0.5) * baseJitter * 1.75);
    pts.push({ x, y });
  }
  // Bottom edge (ragged hand-torn bottom)
  for (let i = cols - 1; i >= 0; i--) {
    const t = i / cols;
    const x = Math.max(notchBotLeft, t * w);
    const y = h + (i === 0 ? -notchBotLeft * 0.6 : (rng() - 0.45) * baseJitter * 2.1);
    pts.push({ x, y });
  }
  // Left edge
  for (let j = rows - 1; j >= 1; j--) {
    const t = j / rows;
    const y = Math.min(h - notchBotLeft, t * h);
    const x = (rng() - 0.5) * baseJitter * 1.5;
    pts.push({ x, y });
  }
  return pts;
}

/**
 * Generates an irregular 6-point scissors-cut paper chip polygon around (-w/2..w/2, -h/2..h/2)
 * so ransom-note letters look hand-clipped from magazines and broadsheets rather than UI boxes.
 */
export function buildScissorsCutPoly(w, h, rng) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const jx = Math.min(2.6, w * 0.11);
  const jy = Math.min(2.4, h * 0.11);
  return [
    { x: -hw + (rng() - 0.5) * jx, y: -hh + (rng() - 0.5) * jy },
    { x: (rng() - 0.5) * jx * 1.4, y: -hh + (rng() - 0.5) * jy * 0.9 },
    { x: hw + (rng() - 0.5) * jx, y: -hh + (rng() - 0.5) * jy },
    { x: hw + (rng() - 0.5) * jx, y: hh + (rng() - 0.5) * jy },
    { x: (rng() - 0.5) * jx * 1.4, y: hh + (rng() - 0.5) * jy * 0.9 },
    { x: -hw + (rng() - 0.5) * jx, y: hh + (rng() - 0.5) * jy },
  ];
}

/**
 * Builds randomized magazine/broadsheet cutout chips for a phrase.
 * Each character gets a distinct paper stock, typography family, irregular scissor bevel,
 * tilt, baseline jitter, and slight ink-wear opacity.
 */
export function buildRansomStrip(phrase, rng) {
  const text = String(phrase || 'SIGNAL').toUpperCase();
  const stocks = [
    { bg: '#d4cab3', bg2: '#b8ae97', fg: '#151412', border: 'rgba(28, 25, 21, 0.45)', kind: 'newsprint' },
    { bg: '#191a1f', bg2: '#111216', fg: '#e5dcc8', border: 'rgba(220, 210, 190, 0.25)', kind: 'dark-print' },
    { bg: '#9f2326', bg2: '#7a191c', fg: '#f1e8d6', border: 'rgba(245, 220, 200, 0.28)', kind: 'crimson-tabloid' },
    { bg: '#c4b89c', bg2: '#9d9179', fg: '#1b1815', border: 'rgba(30, 26, 20, 0.42)', kind: 'aged-paper' },
    { bg: '#26231e', bg2: '#1a1814', fg: '#d8a64d', border: 'rgba(216, 166, 77, 0.34)', kind: 'ochre-plate' },
    { bg: '#dbd5c7', bg2: '#beb7a7', fg: '#8f1f22', border: 'rgba(40, 24, 24, 0.38)', kind: 'red-ink' },
  ];
  const fontStyles = ['700', '900', 'italic 700', '700'];
  const fontFamilies = [
    'Georgia, "Times New Roman", serif',
    '"Times New Roman", Georgia, serif',
    '"Courier New", Courier, monospace',
    'Impact, "Arial Narrow", sans-serif',
  ];
  const chips = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ') {
      chips.push({ char: ' ', isSpace: true });
      continue;
    }
    const pal = stocks[Math.floor(rng() * stocks.length)];
    chips.push({
      char: ch,
      isSpace: false,
      bg: pal.bg,
      bg2: pal.bg2,
      fg: pal.fg,
      border: pal.border,
      stock: pal.kind,
      rotDeg: (rng() - 0.5) * 13.5,
      offsetY: (rng() - 0.5) * 5.2,
      scale: 0.88 + rng() * 0.26,
      padX: 4 + Math.floor(rng() * 5),
      padY: 3 + Math.floor(rng() * 4),
      fontStyle: fontStyles[Math.floor(rng() * fontStyles.length)],
      fontFamily: fontFamilies[Math.floor(rng() * fontFamilies.length)],
      serif: rng() > 0.45,
      seed: Math.floor(rng() * 100000),
      inkWear: 0.84 + rng() * 0.16,
    });
  }
  return chips;
}

/**
 * Generates the complete normalized layout specification for a realistic
 * post-apocalyptic archival backdrop scene.
 */
export function generateBackdropLayout({ theme = 'exhibition', width = 1440, height = 900 } = {}) {
  const cfg = resolveBackdropTheme(theme);
  const w = Math.max(320, Number(width) || 1440);
  const h = Math.max(220, Number(height) || 900);
  const rng = createSeededRng(cfg.seed + Math.round(w * 0.05) * 17);
  const isCompact = w < 640 || h < 420;
  const densityScale = isCompact ? 0.65 : 1.0;

  // 1. Weathered technical / archival drafting frames & darkroom plates
  const boxCount = Math.max(4, Math.round(cfg.boxCount * densityScale));
  const boxes = [];
  for (let i = 0; i < boxCount; i++) {
    const kindRoll = rng();
    const kind =
      kindRoll < 0.32
        ? 'wireframe'
        : kindRoll < 0.58
          ? 'hatched'
          : kindRoll < 0.80
            ? 'monolith-slab'
            : 'hazard-strip';
    const bw = kind === 'hazard-strip' ? 0.14 + rng() * 0.18 : 0.10 + rng() * 0.20;
    const bh = kind === 'hazard-strip' ? 0.022 + rng() * 0.024 : 0.08 + rng() * 0.20;
    boxes.push({
      x: -0.02 + rng() * 0.88,
      y: -0.02 + rng() * 0.90,
      w: bw,
      h: bh,
      rotDeg: (rng() - 0.5) * (kind === 'hazard-strip' ? 5.5 : 3.2),
      kind,
      accentTone: rng() < 0.36 ? 'crimson' : rng() < 0.68 ? 'ochre' : 'cyan',
      opacity: (0.14 + rng() * 0.18) * cfg.intensity,
      hasCrops: rng() > 0.3,
      hasOffsetShadow: rng() > 0.45,
      code: `ARC-${10 + Math.floor(rng() * 89)} · ${['S04', 'S09', 'R04', '94.2'][Math.floor(rng() * 4)]}`,
      depth: 0.2 + rng() * 0.8,
      seed: Math.floor(rng() * 100000),
    });
  }

  // 2. Realistic story-driven torn newsprint broadsheets
  const isTallSection = h > w * 1.15;
  const bandMaxY = isTallSection ? Math.min(0.22, 340 / h) : 0;
  const paperCount = Math.max(2, Math.round(cfg.paperCount * densityScale));
  const chosenArticles = selectThemeArticles(cfg.key, paperCount + 3, rng);
  const papers = [];
  for (let i = 0; i < paperCount; i++) {
    const article = chosenArticles[i % chosenArticles.length];
    const lane = i % 3;
    const xBase = lane === 0 ? 0.02 + rng() * 0.20 : lane === 1 ? 0.35 + rng() * 0.24 : 0.66 + rng() * 0.22;
    const minY = isTallSection ? bandMaxY * 1.05 : 0.02;
    const ySpan = Math.max(0.45, 0.76 - minY);
    const yBase = minY + (i / paperCount) * ySpan + rng() * 0.09;
    const pw = 0.17 + rng() * 0.12;
    const ph = 0.22 + rng() * 0.16;
    papers.push({
      x: Math.min(0.80, xBase),
      y: Math.min(0.78, yBase),
      w: pw,
      h: ph,
      rotDeg: (rng() - 0.5) * 11.5,
      columns: rng() > 0.35 ? 2 : 3,
      hasHalftonePhoto: true,
      redactions: 2 + Math.floor(rng() * 3),
      hasTape: rng() > 0.18,
      tapeAngle: (rng() - 0.5) * 26,
      hasSecondTape: rng() > 0.48,
      hasWaterRing: rng() > 0.35,
      hasStamp: rng() > 0.32,
      stampAngle: -18 + rng() * 32,
      article,
      headline: article.headline,
      opacity: (0.30 + rng() * 0.16) * cfg.intensity,
      seed: Math.floor(rng() * 100000),
      depth: 0.3 + rng() * 0.7,
    });
  }

  // 3. Scissors-cut ransom/zine cutout word strips (placed in open negative spaces away from kickers)
  const ransomCount = Math.max(2, Math.round(cfg.ransomCount * densityScale));
  const ransomStrips = [];
  for (let i = 0; i < ransomCount; i++) {
    const phrase = cfg.words[(i + (isTallSection ? 2 : 0)) % cfg.words.length];
    const sideRight = i % 2 === 1;
    const minRY = isTallSection ? bandMaxY * 1.15 : cfg.key === 'radio-card' ? 0.16 : 0.09;
    const ySpanR = Math.max(0.42, 0.78 - minRY);
    let rx = sideRight ? 0.54 + rng() * 0.24 : 0.05 + rng() * 0.26;
    const ry = minRY + (i / Math.max(1, ransomCount)) * ySpanR + (rng() - 0.5) * 0.05;
    // Keep FM Receiver top-left kicker zone clear on radio-card
    if (cfg.key === 'radio-card' && i === 0) {
      rx = 0.41 + rng() * 0.08;
    }
    ransomStrips.push({
      x: rx,
      y: ry,
      rotDeg: (rng() - 0.5) * 8.5,
      scale: (isCompact ? 0.74 : 0.84) + rng() * 0.20,
      opacity: (0.34 + rng() * 0.18) * cfg.intensity,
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
      heightRatio: 0.16 + rng() * 0.26,
      widthPx: 14 + rng() * 24,
      leanDeg: (rng() - 0.5) * 8.0,
      hasBeacon: rng() > 0.42,
      beaconPhase: rng() * Math.PI * 2,
      style: rng() > 0.45 ? 'lattice-pylon' : 'broken-monolith',
      alpha: (0.14 + rng() * 0.15) * cfg.intensity,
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
      size: isEmber ? 1.1 + rng() * 1.5 : 1.4 + rng() * 2.6,
      speedX: (isEmber ? 0.008 : 0.005) + rng() * 0.011,
      speedY: isEmber ? -(0.006 + rng() * 0.013) : 0.006 + rng() * 0.015,
      phase: rng() * Math.PI * 2,
      isEmber,
      alpha: (isEmber ? 0.34 + rng() * 0.42 : 0.14 + rng() * 0.22) * cfg.intensity,
    });
  }

  // Explicit upper header-band anchors for tall sections (e.g. #exhibition catalog)
  // so the opening negative space showcases flagship lore broadsheets with zero overlap
  // against foreground lead paragraphs.
  if (isTallSection) {
    const headerBoxes = [
      { x: 0.34, y: bandMaxY * 0.10, w: 0.24, h: bandMaxY * 0.66, rotDeg: -1.6, kind: 'wireframe', accentTone: 'ochre', opacity: 0.26 * cfg.intensity, hasCrops: true, hasOffsetShadow: false, code: 'ARC-04 · S04', depth: 0.5, seed: cfg.seed + 71 },
      { x: 0.46, y: bandMaxY * 0.05, w: 0.15, h: bandMaxY * 0.08, rotDeg: -2.2, kind: 'hazard-strip', accentTone: 'ochre', opacity: 0.28 * cfg.intensity, hasCrops: false, hasOffsetShadow: true, code: 'WARN-04', depth: 0.65, seed: cfg.seed + 72 },
      { x: 0.75, y: bandMaxY * 0.08, w: 0.21, h: bandMaxY * 0.68, rotDeg: 1.9, kind: 'hatched', accentTone: 'crimson', opacity: 0.20 * cfg.intensity, hasCrops: true, hasOffsetShadow: false, code: 'ARC-09 · 94.2', depth: 0.45, seed: cfg.seed + 73 },
    ];
    boxes.push(...headerBoxes);

    const artA = chosenArticles[paperCount % chosenArticles.length] || STORY_ARTICLES[0];
    const artB = chosenArticles[(paperCount + 1) % chosenArticles.length] || STORY_ARTICLES[1];
    papers.push(
      {
        x: 0.36,
        y: bandMaxY * 0.10,
        w: 0.21,
        h: Math.min(0.13, 285 / h),
        rotDeg: -3.8,
        columns: 2,
        hasHalftonePhoto: true,
        redactions: 2,
        hasTape: true,
        tapeAngle: -14,
        hasSecondTape: true,
        hasWaterRing: true,
        hasStamp: true,
        stampAngle: -11,
        article: artA,
        headline: artA.headline,
        opacity: 0.44 * cfg.intensity,
        seed: cfg.seed + 901,
        depth: 0.55,
      },
      {
        x: 0.76,
        y: bandMaxY * 0.08,
        w: 0.20,
        h: Math.min(0.125, 270 / h),
        rotDeg: 4.8,
        columns: 2,
        hasHalftonePhoto: true,
        redactions: 2,
        hasTape: true,
        tapeAngle: 17,
        hasSecondTape: false,
        hasWaterRing: true,
        hasStamp: true,
        stampAngle: 9,
        article: artB,
        headline: artB.headline,
        opacity: 0.38 * cfg.intensity,
        seed: cfg.seed + 902,
        depth: 0.5,
      }
    );

    // Place a single crisp ransom strip in the open middle gap between heading and lead copy
    ransomStrips.push(
      {
        x: 0.41,
        y: bandMaxY * 0.72,
        rotDeg: -2.4,
        scale: isCompact ? 0.74 : 0.90,
        opacity: 0.48 * cfg.intensity,
        chips: buildRansomStrip(cfg.words[0] || 'CYGNUS', rng),
        depth: 0.7,
      },
      {
        x: 0.81,
        y: bandMaxY * 0.82,
        rotDeg: 3.1,
        scale: isCompact ? 0.68 : 0.80,
        opacity: 0.36 * cfg.intensity,
        chips: buildRansomStrip(cfg.words[1] || 'SECTOR 04', rng),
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
