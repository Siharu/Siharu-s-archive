export const SPA_ROUTES = Object.freeze([
  'home',
  'game',
  'radio',
  'gallery',
  'novel',
  'transmissions',
  'about',
]);

export const GAME_META = {
  title: 'A Different Sky',
  series: 'Cygnus Signal Series',
  studio: 'Siharu Production',
  status: 'Playable Chapter 1 · Free in Browser',
  genre: 'Atmospheric Sci-Fi · Narrative Exploration · Indie',
  platform: 'Web Browser (Desktop & Mobile)',
  engine: 'HTML5 · WebGL · Interactive Audio',
  playUrl: 'https://drifter-tale.vercel.app/',
  tagline: 'Explore silent relay towers, weathered signal ruins, and nocturnal horizons under an unfamiliar sky.',
  synopsis: [
    'After the outer horizon inverts and long-range broadcasts dissolve into static, a lone drifter follows faint shortwave beacons across abandoned concrete causeways and flooded coastal towers.',
    'A Different Sky is the playable chapter of the Cygnus Project—a quiet, atmospheric narrative indie game focused on discovery, environmental storytelling, and tuning into fragments left behind after the blackout.',
    'Built solo by Siharu Production to run directly inside the browser with no download required, the chapter connects directly to the visual plates, radio broadcasts, and companion novel archived across SIHARU.',
  ],
  highlights: [
    {
      label: 'Atmospheric Exploration',
      detail: 'Traverse solitary relay stations, rain-soaked walls, and mist-bound shorelines at your own pace.',
    },
    {
      label: 'Connected Cygnus Lore',
      detail: 'Uncover signal fragments tied directly to the visual plates, FM broadcasts, and companion novel.',
    },
    {
      label: 'Zero-Download Play',
      detail: 'Launch immediately in desktop or mobile web browsers with Theater and Fullscreen support.',
    },
  ],
  controls: [
    { key: 'WASD / Arrows', action: 'Move & explore environment' },
    { key: 'E / Click', action: 'Inspect relays & interact' },
    { key: 'Esc', action: 'Pause or exit Theater mode' },
    { key: 'F / Fullscreen', action: 'Toggle immersive fullscreen' },
  ],
  screenshots: [
    {
      id: 'shot-capture-01',
      code: 'Capture 01',
      title: 'Sector 04 — Northern Relay Causeway',
      meta: 'Gameplay Capture · Coming Soon',
      comingSoon: true,
      src: '',
      desc: 'In-engine capture of the northern relay causeway will be published here once Chapter 1 visual passes finalize.',
    },
    {
      id: 'shot-capture-02',
      code: 'Capture 02',
      title: 'Outer Ridge — Shortwave Horizon',
      meta: 'Gameplay Capture · Coming Soon',
      comingSoon: true,
      src: '',
      desc: 'In-engine capture of the outer ridge lookout and long-wave receiver sequence is currently in production.',
    },
    {
      id: 'shot-capture-03',
      code: 'Capture 03',
      title: 'Station Nine — Flooded Basin',
      meta: 'Gameplay Capture · Coming Soon',
      comingSoon: true,
      src: '',
      desc: 'In-engine capture of the submerged coastal basin and signal ruins will be archived here soon.',
    },
    {
      id: 'shot-capture-04',
      code: 'Capture 04',
      title: 'Night Beacon — Inverted Sky',
      meta: 'Gameplay Capture · Coming Soon',
      comingSoon: true,
      src: '',
      desc: 'In-engine capture of the nocturnal beacon finale is scheduled for release with upcoming build notes.',
    },
  ],
  studioLinks: [
    { label: 'Play Browser Build', href: 'https://drifter-tale.vercel.app/', note: 'Direct standalone link', external: true },
    { label: 'FM Receiver', route: 'radio', href: '/radio', note: 'Acoustic archive & live tuner' },
    { label: 'Visual Exhibition', route: 'gallery', href: '/gallery', note: 'Concept art & horizon studies' },
    { label: 'Read Another Sky Novel', route: 'novel', href: '/novel', note: 'Companion fiction excerpts' },
    { label: 'Devlog & Transmissions', route: 'transmissions', href: '/transmissions', note: 'Build notes & progress' },
  ],
};

export const NOVEL_CHAPTERS = [
  {
    id: 'prologue',
    number: 'Prologue',
    title: 'The Last Relay',
    subtitle: 'Recorded three winters after the Cygnus alignment',
    epigraph: '“Every frequency remembers the voice that last held it open.”',
    plateSrc: '/images/opt/lasttower.webp',
    plateCaption: 'Plate 02 — Last Tower, Northern Sector',
    paragraphs: [
      'Rain arrived before the streetlights woke. Along the mossy perimeter of Sector Four, the old concrete wall still carried rust streaks from the antenna mounts that used to point east toward the coast. Nobody climbed the service ladder anymore, yet on humid evenings the steel cables hummed softly enough to feel through the soles of your boots.',
      'I carried the portable WNCORE receiver under my coat until the narrow alley opened toward the tower base. Between 90 and 98 megahertz there was usually nothing but wind-torn hiss—the sound of salt air crossing dead copper. Tonight, at 94.2, the needle quivered and settled against a faint piano chord that repeated every forty seconds.',
      'Above the rooftops, the clouds were the pale violet of an unexposed negative. Somewhere past the outer ridge, another tower was still drawing current from an unbroken line, waiting for someone to stand still long enough to answer.',
    ],
  },
  {
    id: 'chapter-1',
    number: 'Chapter I',
    title: 'Beneath an Inverted Dusk',
    subtitle: 'Station Nine to the flooded causeway',
    epigraph: '“The horizon did not darken; it turned inside out.”',
    plateSrc: '/images/opt/Dawning%20sunset.webp',
    plateCaption: 'Plate 01 — Dawning Sunset, Outer Ridge',
    paragraphs: [
      'Morning light along the basin never rose cleanly after the inversion. Instead, ochre haze pooled low against the gravel flats while the upper sky stayed the cool slate of midnight. From the observation rail you could trace the outline of the black hull grounded half a kilometer out—unchanged since the tide stopped returning to its old marks.',
      'We kept the notebooks wrapped in waxed linen inside the station locker: frequencies logged by hand, sketches of cloud formations that drifted sideways against the wind, and names of people who had left messages on cassette before walking south toward the harbor.',
      'When the birds lifted from the tall grass in a single silver ribbon, I knew the weather front was shifting again. I marked the time in the margin, clicked the receiver back onto standby, and followed the service road toward the pale water.',
    ],
  },
];

export const TRANSMISSIONS = [
  {
    id: 'tx-005',
    code: 'TX-05',
    date: '2026-12-14',
    category: 'game',
    categoryLabel: 'Game',
    title: 'Dedicated Game Page & Archive Expansion',
    summary: 'A Different Sky now lives in its own dedicated showcase with room for upcoming gameplay screenshots, full synopsis, controls, and press notes.',
    body: 'Separating the playable chapter into /game lets the home scroll remain an uninterrupted descent from Cygnus into the visual archive, while giving players a proper hub for A Different Sky. As new areas and builds come online, screenshots and patch notes will land directly here.',
  },
  {
    id: 'tx-004',
    code: 'TX-04',
    date: '2026-12-13',
    category: 'audio',
    categoryLabel: 'Audio',
    title: 'FM Band Updated: After The Last Traveler & Beneath Silent Glass',
    summary: 'Two new nocturnal compositions added to the 88–108 MHz receiver alongside live oscilloscope tuning and cross-page continuous playback.',
    body: 'The analog receiver now carries five broadcasts across the dial—Another Sky Lament (90.2), After The Last Traveler (94.2), Beneath Silent Glass (98.2), Abo ang Kalibutan (102.2), and Echoes of a Family (106.2). Audio now persists seamlessly in a compact dock while browsing other archive pages.',
  },
  {
    id: 'tx-003',
    code: 'TX-03',
    date: '2026-12-12',
    category: 'art',
    categoryLabel: 'Art',
    title: 'Tailored Atmospheric Shaders Across the 18 Plates',
    summary: 'Replaced uniform overlays with bespoke rain, water reflection, heat haze, bokeh, and frequency effects tuned individually per artwork.',
    body: 'Not every painting belongs behind rain or scanlines. Last Tower and the two WNCORE cathode studies now remain completely crisp and untouched, while coastal landscapes gain subtle water shimmer, heat-basin pieces shimmer gently, and signal studies carry organic frequency drift.',
  },
  {
    id: 'tx-002',
    code: 'TX-02',
    date: '2026-12-10',
    category: 'game',
    categoryLabel: 'Game',
    title: 'Cosmic Descent Re-Entry & Orbital Scale Pass',
    summary: 'Refined realistic terminator shadows across the solar system, brought the Moon into Earth orbit framing, and smoothed the cloud-deck entry into Another Sky.',
    body: 'Scrolling from Cygnus through Sol into Earth now flows continuously into the hero horizon without an abrupt cut, with calibrated orbital station proportions and mobile-optimized HD WebP textures.',
  },
  {
    id: 'tx-001',
    code: 'TX-01',
    date: '2026-12-04',
    category: 'writing',
    categoryLabel: 'Writing',
    title: 'Companion Novel Excerpts Archived in Reader View',
    summary: 'Prologue and Chapter I of Another Sky are now readable directly inside the archive alongside their corresponding visual plates.',
    body: 'The novel expands the quiet human stories between the relay towers—connecting the characters named in the portrait plates to the broadcasts lingering on the FM dial.',
  },
];

export function resolveSpaRoute(pathname) {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/index.html') return 'home';
  if (clean === '/game' || clean === '/play' || clean === '/game.html') return 'game';
  if (clean === '/radio' || clean === '/radio.html') return 'radio';
  if (clean === '/gallery' || clean === '/gallery.html') return 'gallery';
  if (clean === '/novel' || clean === '/novel.html') return 'novel';
  if (clean === '/transmissions' || clean === '/devlog' || clean === '/transmissions.html') return 'transmissions';
  if (clean === '/about' || clean === '/about.html') return 'about';
  return 'notFound';
}

export function getRoutePushPath(route) {
  switch (route) {
    case 'game':
      return '/game';
    case 'radio':
      return '/radio';
    case 'gallery':
      return '/gallery';
    case 'novel':
      return '/novel';
    case 'transmissions':
      return '/transmissions';
    case 'about':
      return '/about';
    case 'home':
    default:
      return '/';
  }
}

export function getRouteShutterLabel(route) {
  switch (route) {
    case 'game':
      return 'A DIFFERENT SKY';
    case 'radio':
      return 'FM RECEIVER';
    case 'gallery':
      return 'EXHIBITION';
    case 'novel':
      return 'ANOTHER SKY · NOVEL';
    case 'transmissions':
      return 'TRANSMISSIONS';
    case 'about':
      return 'SIHARU PRODUCTION';
    default:
      return 'ANOTHER SKY';
  }
}

export function filterTransmissions(items, category = 'all') {
  if (!Array.isArray(items)) return [];
  const norm = String(category || 'all').toLowerCase();
  if (norm === 'all') return items.slice();
  return items.filter((item) => String(item.category || '').toLowerCase() === norm);
}

export function estimateReadMinutes(paragraphs, wordsPerMinute = 190) {
  if (!Array.isArray(paragraphs) || !paragraphs.length) return 1;
  const wordCount = paragraphs
    .map((p) => String(p || '').trim())
    .filter(Boolean)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / Math.max(60, wordsPerMinute)));
}

export function formatPressFactSheet(meta = GAME_META) {
  const lines = [
    `${meta.title} — Press Fact Sheet`,
    `Series: ${meta.series}`,
    `Developer: ${meta.studio} (Solo Studio)`,
    `Status: ${meta.status}`,
    `Genre: ${meta.genre}`,
    `Platform: ${meta.platform}`,
    `Play Free: https://siharu.vercel.app/game`,
    '',
    'Synopsis:',
    ...(meta.synopsis || []),
  ];
  return lines.join('\n');
}
