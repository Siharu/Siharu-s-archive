import { HERO_PLATES, TRACKS, PLATES } from '/plates-data.js?v=30';
import {
  initChromaticRangeSliders,
  initChromaticScrollRail,
} from '/chromatic-sliders.js?v=18';
import {
  selectExperienceProfile,
  getStageTargetProgress,
  shouldTriggerBoundaryGlitch,
} from '/cosmic-voyage-logic.js?v=35';
import {
  BAND_MIN,
  BAND_MAX,
  clampFrequency,
  formatFrequency,
  frequencyToRatio,
  ratioToFrequency,
  frequencyToKnobAngle,
  angleDeltaToFreqDelta,
  wheelDeltaToFreqDelta,
  evaluateSignal,
  computeMagneticSnap,
  findAdjacentStation,
} from '/radio-tuner-logic.js?v=18';

// Lightweight pure SPA route helpers kept inline so archive-content.js is lazy-loaded only on sub-routes
function resolveSpaRoute(pathname) {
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

function getRoutePushPath(route) {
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

function getRouteShutterLabel(route) {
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

// Prevent browser reload scroll restoration from skipping past the opening Cosmic descent into ANOTHER SKY
if (typeof history !== 'undefined' && 'scrollRestoration' in history && !window.location.hash) {
  history.scrollRestoration = 'manual';
}

// Kick off active-profile Cosmic WebGL module fetch immediately in parallel with HTML/GSAP parsing!
// Desktop fine-pointer browsers (including narrow split-screen preview panes) stay on the full desktop Cygnus/Sol experience unless ?experience=mobile is requested.
const BOOT_VIEWPORT_WIDTH = window.innerWidth > 0 ? window.innerWidth : (window.screen?.width || 1440);
const BOOT_IS_TOUCH_ONLY =
  typeof window.matchMedia === 'function' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
const BOOT_IS_DESKTOP_POINTER =
  typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const BOOT_EXPERIENCE_PROFILE = selectExperienceProfile({
  width: BOOT_IS_DESKTOP_POINTER && !BOOT_IS_TOUCH_ONLY ? Math.max(BOOT_VIEWPORT_WIDTH, 1024) : BOOT_VIEWPORT_WIDTH,
  isCoarsePointer: BOOT_IS_TOUCH_ONLY,
  search: window.location.search,
});
let bootCosmicCreateFn = null;
let bootCosmicModulePromise = null;

function prefetchCosmicModule(profile = BOOT_EXPERIENCE_PROFILE) {
  if (bootCosmicCreateFn) return Promise.resolve(bootCosmicCreateFn);
  if (!bootCosmicModulePromise) {
    const modUrl = profile === 'mobile' ? '/cosmic-voyage-mobile.js?v=45' : '/cosmic-voyage.js?v=43';
    bootCosmicModulePromise = import(modUrl)
      .then((mod) => {
        bootCosmicCreateFn =
          profile === 'mobile' ? mod.createMobileCosmicVoyageStage : mod.createCosmicVoyageStage;
        return bootCosmicCreateFn;
      })
      .catch(() => null);
  }
  return bootCosmicModulePromise;
}

if (resolveSpaRoute(window.location.pathname) === 'home') {
  prefetchCosmicModule(BOOT_EXPERIENCE_PROFILE);
}

const LAZY_BLANK_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function hydrateLazyImg(imgEl) {
  if (!imgEl) return false;
  const lazySrc = imgEl.dataset?.lazySrc;
  if (!lazySrc) return false;
  delete imgEl.dataset.lazySrc;
  imgEl.src = lazySrc;
  if (imgEl.dataset.keyout === '1' || imgEl.classList.contains('crt-layer')) {
    keyOutWhiteBackdrop(imgEl);
  }
  return true;
}

function hydrateImagesIn(rootEl) {
  if (!rootEl) return;
  rootEl.querySelectorAll('img[data-lazy-src]').forEach((img) => hydrateLazyImg(img));
}

let gsap = window.gsap;
let ScrollTrigger = window.ScrollTrigger;

if (gsap && ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
}

// ── 0. EDGE FLOOD-FILL KEYER (TURNS WHITE CRT BACKDROP TRANSPARENT) ──
const keyedCache = new Map();

function keyOutWhiteBackdrop(imgEl) {
  const origSrc = imgEl.getAttribute('src');
  if (!origSrc || imgEl.dataset.keyed === '1') return;

  if (keyedCache.has(origSrc)) {
    imgEl.dataset.keyed = '1';
    imgEl.src = keyedCache.get(origSrc);
    return;
  }

  const process = () => {
    if (!imgEl.naturalWidth || !imgEl.naturalHeight || imgEl.dataset.keyed === '1') return;
    try {
      const w = imgEl.naturalWidth;
      const h = imgEl.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgEl, 0, 0);
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;

      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const isNearWhite = (idx) => {
        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        return r > 224 && g > 224 && b > 224 && maxC - minC < 24;
      };

      const seed = (x, y) => {
        const idx = y * w + x;
        if (!visited[idx] && isNearWhite(idx)) {
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      };

      for (let x = 0; x < w; x++) {
        seed(x, 0);
        seed(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        seed(0, y);
        seed(w - 1, y);
      }

      while (head < tail) {
        const idx = queue[head++];
        const o = idx * 4;
        data[o + 3] = 0;
        const x = idx % w;
        const y = (idx - x) / w;
        if (x > 0) {
          const n = idx - 1;
          if (!visited[n] && isNearWhite(n)) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
        if (x < w - 1) {
          const n = idx + 1;
          if (!visited[n] && isNearWhite(n)) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
        if (y > 0) {
          const n = idx - w;
          if (!visited[n] && isNearWhite(n)) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
        if (y < h - 1) {
          const n = idx + w;
          if (!visited[n] && isNearWhite(n)) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
      }

      // Clear enclosed pure-white studio pockets trapped between console legs and cables
      for (let i = 0; i < w * h; i++) {
        if (visited[i]) continue;
        const o = i * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        if (r > 236 && g > 236 && b > 236 && maxC - minC < 14) {
          visited[i] = 1;
          data[o + 3] = 0;
        }
      }

      // 2-pass silhouette defringe + white-bleed suppression for dark obsidian mounting
      for (let pass = 0; pass < 2; pass++) {
        const newlyCleared = [];
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const hasTransparentNeighbor =
              visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
            if (!hasTransparentNeighbor) continue;

            const o = idx * 4;
            const r = data[o];
            const g = data[o + 1];
            const b = data[o + 2];
            const lum = (r + g + b) / 3;
            const chroma = Math.max(r, g, b) - Math.min(r, g, b);

            if (chroma < 28 && lum > 175) {
              data[o + 3] = 0;
              newlyCleared.push(idx);
            } else if (chroma < 32 && lum > 95) {
              const keep = Math.max(0.18, (200 - lum) / 115);
              data[o] = Math.round(r * keep * 0.72);
              data[o + 1] = Math.round(g * keep * 0.72);
              data[o + 2] = Math.round(b * keep * 0.72);
              data[o + 3] = Math.round(data[o + 3] * keep);
            }
          }
        }
        for (let k = 0; k < newlyCleared.length; k++) {
          visited[newlyCleared[k]] = 1;
        }
      }

      ctx.putImageData(imgData, 0, 0);
      const dataUrl = canvas.toDataURL('image/png');
      keyedCache.set(origSrc, dataUrl);
      imgEl.dataset.keyed = '1';
      imgEl.src = dataUrl;
    } catch {
      // Leave original image intact if canvas read fails
    }
  };

  if (imgEl.complete && imgEl.naturalWidth) process();
  else imgEl.addEventListener('load', process, { once: true });
}

// ── 1. RENDER SHARED VIEWS FROM SINGLE DATA SOURCE ───────────────────
function createPlateFigure(plate, useHomeSpan = false, deferSrc = false) {
  const fig = document.createElement('figure');
  const span = useHomeSpan && plate.homeSpanClass ? plate.homeSpanClass : plate.spanClass;
  fig.className = `work-figure ${span}`;
  fig.dataset.category = plate.category;
  fig.dataset.cursor = 'View';
  fig.dataset.meta = plate.categoryLabel;
  fig.dataset.title = plate.title;
  fig.dataset.desc = plate.desc;
  fig.dataset.reveal = plate.reveal || 'curtain-up';
  fig.dataset.shaderMode = plate.shaderMode || 'dust';
  fig.tabIndex = 0;
  fig.setAttribute('role', 'button');

  const media = document.createElement('div');
  media.className = 'work-media';
  media.dataset.webglPlane = '';
  media.dataset.shaderMode = plate.shaderMode || 'dust';
  if (plate.isCutout || plate.skipFx || plate.shaderMode === 'none') {
    media.dataset.webglSkip = 'true';
  }
  if (plate.skipFx || plate.shaderMode === 'none') {
    fig.dataset.fxSkip = 'true';
    media.dataset.fxSkip = 'true';
  }

  const img = document.createElement('img');
  img.className = 'work-img';
  if (deferSrc) {
    img.src = LAZY_BLANK_GIF;
    img.dataset.lazySrc = plate.src;
    if (plate.isCutout) img.dataset.keyout = '1';
  } else {
    img.src = plate.src;
  }
  img.alt = plate.title;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';

  const fallback = document.createElement('div');
  fallback.className = 'work-fallback';
  fallback.textContent = plate.title;

  img.addEventListener('error', () => {
    img.style.display = 'none';
    fallback.style.display = 'flex';
  });

  if (plate.isCutout && !deferSrc) {
    keyOutWhiteBackdrop(img);
  }

  media.appendChild(img);
  media.appendChild(fallback);

  const caption = document.createElement('figcaption');
  caption.className = 'work-caption';
  const titleSpan = document.createElement('span');
  titleSpan.className = 'work-title';
  titleSpan.textContent = plate.title;
  const metaSpan = document.createElement('span');
  metaSpan.className = 'work-meta tabular';
  metaSpan.textContent = plate.categoryLabel;
  caption.appendChild(titleSpan);
  caption.appendChild(metaSpan);

  fig.appendChild(media);
  fig.appendChild(caption);
  return fig;
}

function ensureGalleryGridHydrated() {
  const galleryGrid = document.getElementById('gallery-catalog-grid');
  if (!galleryGrid || galleryGrid.children.length) return false;
  PLATES.forEach((plate) => {
    galleryGrid.appendChild(createPlateFigure(plate, false));
  });
  return true;
}

function updateRouteSeoMeta(route) {
  const metaMap = {
    home: {
      title: 'SIHARU — A Different Sky Indie Game & Visual Archive',
      desc: 'Play A Different Sky, an atmospheric browser indie game by solo studio Siharu Production. Explore the Cygnus Project 3D cosmos, art gallery, and FM radio.',
    },
    game: {
      title: 'A Different Sky — Play Free Browser Indie Game | SIHARU',
      desc: 'Play A Different Sky free in your browser. Read the synopsis, inspect screenshots and controls, and explore the Cygnus Signal Series indie game by Siharu Production.',
    },
    radio: {
      title: 'FM Receiver — Nocturnal Acoustic Archive | SIHARU',
      desc: 'Tune the analog 88–108 MHz FM receiver to explore nocturnal ambient transmissions from the Cygnus Project and A Different Sky by Siharu Production.',
    },
    gallery: {
      title: 'Visual Exhibition Gallery — SIHARU Indie Game & Art Archive',
      desc: 'Browse painted horizon plates, nocturnal landscapes, and signal studies from the Cygnus Project and indie game A Different Sky by Siharu Production.',
    },
    novel: {
      title: 'Another Sky — Companion Novel Excerpts | SIHARU',
      desc: 'Read Prologue and Chapter I excerpts from Another Sky, the companion sci-fi novel to A Different Sky and the Cygnus Project by Siharu Production.',
    },
    transmissions: {
      title: 'Transmissions Devlog — Cygnus Project Updates | SIHARU',
      desc: 'Development logs, build notes, art studies, and FM broadcast updates for A Different Sky and the Cygnus Project by solo studio Siharu Production.',
    },
    about: {
      title: 'About Siharu Production — Solo Indie Game Studio & Cygnus Project',
      desc: 'Meet Siharu Production, the independent solo developer behind the browser indie game A Different Sky and companion novel Another Sky.',
    },
    notFound: {
      title: '404 Signal Absent — SIHARU',
      desc: 'Requested route not found in the SIHARU archive. Return home to play the indie game A Different Sky or explore the visual exhibition.',
    },
  };
  const cfg = metaMap[route] || metaMap.home;
  document.title = cfg.title;

  const setMeta = (selector, attr, val) => {
    const el = document.querySelector(selector);
    if (el && val) el.setAttribute(attr, val);
  };
  const canonicalUrl = `${window.location.origin}${window.location.pathname === '/index.html' ? '/' : window.location.pathname}`;
  setMeta('meta[name="description"]', 'content', cfg.desc);
  setMeta('meta[property="og:title"]', 'content', cfg.title);
  setMeta('meta[property="og:description"]', 'content', cfg.desc);
  setMeta('meta[property="og:url"]', 'content', canonicalUrl);
  setMeta('meta[name="twitter:title"]', 'content', cfg.title);
  setMeta('meta[name="twitter:description"]', 'content', cfg.desc);
  setMeta('link[rel="canonical"]', 'href', canonicalUrl);
}

function hydrateDynamicCatalog() {
  // Hero plate switcher buttons (housed inside the Hamburger Archive Drawer, zero 01/02 prefixes)
  const switcher = document.getElementById('hero-plate-switcher');
  if (switcher && !switcher.children.length) {
    HERO_PLATES.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hero-plate-btn${idx === 0 ? ' is-active' : ''}`;
      btn.setAttribute('aria-pressed', String(idx === 0));
      btn.textContent = p.title;
      switcher.appendChild(btn);
    });
  }

  // Homepage 6 featured plates (curated order; image src hydrated lazily as #exhibition approaches viewport)
  const homeGrid = document.getElementById('home-exhibition-grid');
  if (homeGrid && !homeGrid.children.length) {
    const featuredOrder = ['01', '02', '07', '03', '06', '10'];
    featuredOrder.forEach((num) => {
      const plate = PLATES.find((p) => p.num === num);
      if (plate) homeGrid.appendChild(createPlateFigure(plate, true, true));
    });
  }

  // Defer 18-plate Gallery DOM creation until user actually visits /gallery (faster initial mobile load)
  const pathClean = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  if (pathClean === '/gallery' || pathClean === '/gallery.html') {
    ensureGalleryGridHydrated();
  }

  // 4-station FM Radio Preset Buttons
  const trackList = document.getElementById('track-list');
  if (trackList && !trackList.children.length) {
    TRACKS.forEach((track) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'track-row';
      btn.setAttribute('role', 'listitem');
      btn.dataset.freq = String(track.freq);

      const left = document.createElement('span');
      left.className = 'track-row-left';
      const idx = document.createElement('span');
      idx.className = 'track-index tabular';
      idx.textContent = formatFrequency(track.freq);
      const name = document.createElement('span');
      name.className = 'track-name';
      name.textContent = track.title;
      left.appendChild(idx);
      left.appendChild(name);

      const state = document.createElement('span');
      state.className = 'track-state tabular';
      state.textContent = track.channel || track.num;

      btn.appendChild(left);
      btn.appendChild(state);
      trackList.appendChild(btn);
    });
  }

  // FM Frequency Band Ruler Ticks (88 to 108 MHz at 0.5 MHz increments)
  const scaleTicks = document.getElementById('radio-scale-ticks');
  if (scaleTicks && !scaleTicks.children.length) {
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const tick = document.createElement('span');
      tick.className = i % 4 === 0 ? 'radio-tick is-major' : 'radio-tick';
      tick.style.left = `${(i / steps) * 100}%`;
      scaleTicks.appendChild(tick);
    }
  }

  // Station Frequency Pips along the illuminated glass band
  const stationPips = document.getElementById('radio-station-pips');
  if (stationPips && !stationPips.children.length) {
    TRACKS.forEach((track, idx) => {
      const pip = document.createElement('span');
      pip.className = 'radio-station-pip';
      pip.dataset.stationIdx = String(idx);
      pip.style.left = `${(frequencyToRatio(track.freq) * 100).toFixed(3)}%`;
      stationPips.appendChild(pip);
    });
  }

  // Circular SVG calibration ticks around the rotary knob
  const ringTicks = document.getElementById('radio-ring-ticks');
  if (ringTicks && !ringTicks.children.length) {
    const svgNS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 36; i++) {
      const deg = i * 10;
      const rad = ((deg - 90) * Math.PI) / 180;
      const isMajor = i % 3 === 0;
      const rInner = isMajor ? 88 : 93;
      const rOuter = 100;
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', (110 + Math.cos(rad) * rInner).toFixed(2));
      line.setAttribute('y1', (110 + Math.sin(rad) * rInner).toFixed(2));
      line.setAttribute('x2', (110 + Math.cos(rad) * rOuter).toFixed(2));
      line.setAttribute('y2', (110 + Math.sin(rad) * rOuter).toFixed(2));
      if (isMajor) line.setAttribute('class', 'is-major');
      ringTicks.appendChild(line);
    }
  }
}

// ── 2. MASKED WORD SPLIT UTILITY ─────────────────────────────────────
function splitMaskedTypography() {
  document.querySelectorAll('[data-split]').forEach((el) => {
    if (el.dataset.splitDone === '1') return;
    el.dataset.splitDone = '1';

    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (!text.trim()) return document.createTextNode(text);
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) {
            frag.appendChild(document.createTextNode(tok));
          } else {
            const mask = document.createElement('span');
            mask.className = 'split-mask';
            const inner = document.createElement('span');
            inner.className = 'split-unit';
            inner.textContent = tok;
            mask.appendChild(inner);
            frag.appendChild(mask);
          }
        });
        return frag;
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        const clone = node.cloneNode(false);
        node.childNodes.forEach((child) => clone.appendChild(walk(child)));
        return clone;
      }
      return node.cloneNode(true);
    };

    const next = [...el.childNodes].map((child) => walk(child));
    el.innerHTML = '';
    next.forEach((n) => el.appendChild(n));
  });
}

// ── 3. WEB AUDIO ANALOG FM RADIO RECEIVER + OSCILLOSCOPE ─────────────
function createAudioEngine({ onStateChange } = {}) {
  const soundBtn = document.getElementById('sound-toggle');
  const soundText = document.getElementById('sound-label');
  const bars = Array.from(document.querySelectorAll('.sound-bar'));
  const trackRows = Array.from(document.querySelectorAll('.track-row'));
  const waveCanvas = document.getElementById('audio-wave-canvas');
  const waveCtx = waveCanvas ? waveCanvas.getContext('2d') : null;

  // FM Receiver DOM elements
  const chassis = document.getElementById('radio-chassis');
  const bandTrack = document.getElementById('radio-band-track');
  const bandHint = document.getElementById('radio-band-hint');
  const needleEl = document.getElementById('radio-needle');
  const freqValEl = document.getElementById('radio-freq-value');
  const statusEl = document.getElementById('radio-status-label');
  const channelEl = document.getElementById('radio-channel-code');
  const titleEl = document.getElementById('radio-station-title');
  const signalBarEls = Array.from(document.querySelectorAll('#radio-signal-bars .radio-sig-bar'));
  const stationPipEls = Array.from(document.querySelectorAll('#radio-station-pips .radio-station-pip'));
  const knobEl = document.getElementById('radio-knob');
  const knobRotor = document.getElementById('radio-knob-rotor');
  const powerBtn = document.getElementById('radio-power-btn');
  const seekPrevBtn = document.getElementById('radio-seek-prev');
  const seekNextBtn = document.getElementById('radio-seek-next');
  const volumeSlider = document.getElementById('radio-volume');
  const volReadout = document.getElementById('radio-vol-readout');

  // Persistent Cross-Page Mini FM Dock & Home Gateway Card elements
  const miniDock = document.getElementById('mini-fm-dock');
  const miniFreqEl = document.getElementById('mini-fm-freq');
  const miniTitleEl = document.getElementById('mini-fm-title');
  const miniPrevBtn = document.getElementById('mini-fm-prev');
  const miniNextBtn = document.getElementById('mini-fm-next');
  const miniStopBtn = document.getElementById('mini-fm-stop');
  const homeRadioToggleBtn = document.getElementById('home-radio-quick-toggle');
  const homeRadioToggleLabel = document.getElementById('home-radio-quick-label');
  const homeRadioFreqEl = document.getElementById('home-radio-freq');
  const homeRadioTitleEl = document.getElementById('home-radio-title');
  const homeRadioStateEl = document.getElementById('home-radio-state');
  const homeRadioNeedleEl = document.getElementById('home-radio-dial-needle');
  const homeRadioCoverCaptionEl = document.getElementById('home-radio-cover-caption');
  const radioDioramaCaptionEl = document.getElementById('radio-diorama-caption');
  const homeRadioPrevBtn = document.getElementById('home-radio-prev');
  const homeRadioNextBtn = document.getElementById('home-radio-next');
  let activeRouteForDock = 'home';

  const audio = new Audio();
  audio.preload = 'none';
  audio.crossOrigin = 'anonymous';
  audio.loop = true;

  let ctx = null;
  let analyser = null;
  let timeData = null;
  let freqData = null;
  let masterGain = null;
  let musicGain = null;
  let musicFilter = null;
  let staticGain = null;
  let staticFilter = null;

  let powered = false;
  let volume = 0.65;
  let currentFreq = TRACKS[0]?.freq ?? 91.4;
  let loadedTrackIndex = -1;
  let tweenRaf = null;
  let lastDetentBucket = Math.round(currentFreq * 2.5);
  let lastSignal = evaluateSignal(currentFreq, TRACKS);
  let tuningVelocity = 0;
  let lastFreqChangeAt = 0;

  function resizeWave() {
    if (!waveCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = waveCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    waveCanvas.width = Math.round(r.width * dpr);
    waveCanvas.height = Math.round(r.height * dpr);
  }
  resizeWave();
  window.addEventListener('resize', resizeWave, { passive: true });

  function ensureGraph() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.value = 0;

      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      timeData = new Uint8Array(analyser.frequencyBinCount);
      freqData = new Uint8Array(analyser.frequencyBinCount);

      // Music path: MediaElement -> Lowpass (opens up as signal locks) -> MusicGain -> Analyser
      const mediaSrc = ctx.createMediaElementSource(audio);
      musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.value = 18000;
      musicGain = ctx.createGain();
      musicGain.gain.value = 0;

      mediaSrc.connect(musicFilter);
      musicFilter.connect(musicGain);
      musicGain.connect(analyser);

      // Procedural Analog FM Static Noise Loop -> Bandpass -> StaticGain -> Analyser
      const bufferLen = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        const crackle = Math.random() > 0.9985 ? (Math.random() * 2 - 1) * 0.65 : 0;
        output[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.16) * 0.65 + crackle));
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuffer;
      noiseSrc.loop = true;

      staticFilter = ctx.createBiquadFilter();
      staticFilter.type = 'bandpass';
      staticFilter.frequency.value = 1550;
      staticFilter.Q.value = 0.72;

      staticGain = ctx.createGain();
      staticGain.gain.value = 0;

      noiseSrc.connect(staticFilter);
      staticFilter.connect(staticGain);
      staticGain.connect(analyser);
      noiseSrc.start();

      analyser.connect(masterGain);
      masterGain.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }

  function playDetentTick() {
    if (!powered || !ctx || ctx.state !== 'running' || !masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.014);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.018);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  function applyAudioMix(sig) {
    if (ctx && masterGain && musicGain && staticGain && musicFilter) {
      const now = ctx.currentTime;
      const targetMaster = powered ? volume : 0;
      masterGain.gain.setTargetAtTime(targetMaster, now, 0.035);

      const targetMusic = powered ? Math.pow(sig.signalStrength, 1.1) : 0;
      musicGain.gain.setTargetAtTime(targetMusic, now, 0.045);

      const cutoff = 900 + Math.pow(sig.signalStrength, 1.4) * 19100;
      musicFilter.frequency.setTargetAtTime(cutoff, now, 0.05);

      const targetStatic = powered ? sig.staticLevel * 0.24 : 0;
      staticGain.gain.setTargetAtTime(targetStatic, now, 0.04);
      if (staticFilter) {
        staticFilter.frequency.setTargetAtTime(1200 + sig.staticLevel * 950, now, 0.05);
      }
      audio.volume = 1;
    } else {
      audio.volume = powered ? Math.max(0, Math.min(1, volume * sig.signalStrength)) : 0;
    }

    if (powered && sig.station && sig.stationIndex !== -1) {
      if (loadedTrackIndex !== sig.stationIndex || !audio.src.endsWith(sig.station.src)) {
        loadedTrackIndex = sig.stationIndex;
        audio.src = sig.station.src;
        audio.play().catch(() => {});
      } else if (audio.paused) {
        audio.play().catch(() => {});
      }
    } else if (!powered && !audio.paused) {
      audio.pause();
    }
  }

  function syncUI() {
    const sig = evaluateSignal(currentFreq, TRACKS);
    lastSignal = sig;

    const formatted = formatFrequency(currentFreq);
    const pct = (frequencyToRatio(currentFreq) * 100).toFixed(3);
    const angle = frequencyToKnobAngle(currentFreq);

    if (needleEl) needleEl.style.left = `${pct}%`;
    if (knobRotor) knobRotor.style.transform = `rotate(${angle.toFixed(1)}deg)`;
    if (freqValEl) freqValEl.textContent = formatted;

    const stateMode = !powered ? 'standby' : sig.status.toLowerCase();
    if (chassis) chassis.dataset.state = stateMode;

    if (statusEl) {
      statusEl.textContent = !powered
        ? 'Standby'
        : sig.status === 'LOCKED'
          ? 'Locked'
          : sig.status === 'DRIFTING'
            ? 'Tuning'
            : 'Static';
    }

    if (bandHint) {
      bandHint.textContent = !powered
        ? 'Standby · FM Band'
        : sig.locked && sig.station
          ? `Locked · ${sig.station.channel}`
          : sig.status === 'DRIFTING'
            ? 'Weak Signal'
            : 'Searching · Static';
    }

    if (channelEl) {
      channelEl.textContent = sig.station
        ? `${sig.station.channel} · FM Stereo`
        : 'Open Band · No Carrier';
    }

    if (titleEl) {
      titleEl.textContent = sig.station ? sig.station.title : 'Static / Between Frequencies';
    }

    const litBars = powered ? sig.signalBars : 0;
    signalBarEls.forEach((bar, i) => {
      bar.classList.toggle('is-lit', i < litBars);
    });

    stationPipEls.forEach((pip, idx) => {
      pip.classList.toggle('is-tuned', powered && sig.stationIndex === idx && sig.locked);
    });

    if (knobEl) {
      knobEl.setAttribute('aria-valuenow', formatted);
      knobEl.setAttribute(
        'aria-valuetext',
        `${formatted} MHz — ${sig.station ? sig.station.title : 'Static'}`
      );
    }

    if (powerBtn) {
      powerBtn.setAttribute('aria-pressed', String(powered));
      const powerLabelEl = document.getElementById('radio-power-label');
      if (powerLabelEl) {
        powerLabelEl.textContent = powered ? 'PWR · ON' : 'PWR · OFF';
      } else {
        powerBtn.textContent = powered ? 'PWR · ON' : 'PWR · OFF';
      }
    }

    if (soundBtn) {
      soundBtn.classList.toggle('is-playing', powered);
      soundBtn.setAttribute('aria-pressed', String(powered));
    }
    if (soundText) {
      soundText.textContent = powered ? `${formatted} FM` : 'FM Off';
    }

    trackRows.forEach((row, idx) => {
      const isCurrent = sig.stationIndex === idx && sig.locked;
      row.classList.toggle('is-active', powered && isCurrent);
      const stateNode = row.querySelector('.track-state');
      if (stateNode) {
        stateNode.textContent = powered && isCurrent ? 'On Air' : TRACKS[idx]?.channel || TRACKS[idx]?.num;
      }
    });

    if (miniFreqEl) miniFreqEl.textContent = `${formatted} FM`;
    if (miniTitleEl) {
      miniTitleEl.textContent = sig.station ? sig.station.title : 'Tuning · Static';
    }
    if (homeRadioFreqEl) homeRadioFreqEl.textContent = formatted;
    if (homeRadioTitleEl) {
      homeRadioTitleEl.textContent = sig.station ? sig.station.title : 'Static / Between Frequencies';
    }
    if (homeRadioStateEl) {
      homeRadioStateEl.textContent = !powered
        ? 'Standby'
        : sig.status === 'LOCKED'
          ? 'On Air'
          : 'Tuning';
      homeRadioStateEl.classList.toggle('is-live', powered);
    }
    if (homeRadioNeedleEl) homeRadioNeedleEl.style.left = `${pct}%`;
    const radioCoverCaptionText = sig.station
      ? `${sig.station.channel || 'FM'} · ${formatted} MHz`
      : `${formatted} MHz · Static`;
    if (homeRadioCoverCaptionEl) {
      homeRadioCoverCaptionEl.textContent = radioCoverCaptionText;
    }
    if (radioDioramaCaptionEl) {
      radioDioramaCaptionEl.textContent = radioCoverCaptionText;
    }
    if (homeRadioToggleBtn) {
      homeRadioToggleBtn.setAttribute('aria-pressed', String(powered));
      homeRadioToggleBtn.classList.toggle('is-active', powered);
    }
    if (homeRadioToggleLabel) {
      homeRadioToggleLabel.textContent = powered ? 'Power Off FM' : 'Power On FM';
    }
    const activeTuningVel =
      performance.now() - lastFreqChangeAt < 280 ? tuningVelocity : 0;
    onStateChange?.({
      freq: currentFreq,
      isPowered: powered,
      signalStrength: sig.strength,
      stationIndex: sig.stationIndex,
      tuningVelocity: activeTuningVel,
      isTuning: Boolean(tweenRaf) || activeTuningVel > 0.06,
    });
    syncDockVisibility(activeRouteForDock);

    applyAudioMix(sig);
  }

  function syncDockVisibility(route = activeRouteForDock) {
    activeRouteForDock = route;
    if (!miniDock) return;
    if (!powered) {
      miniDock.hidden = true;
      miniDock.classList.remove('is-visible');
      return;
    }
    const shouldShow = route !== 'radio';
    miniDock.hidden = !shouldShow;
    miniDock.classList.toggle('is-visible', shouldShow);
  }

  function cancelTween() {
    if (tweenRaf) {
      cancelAnimationFrame(tweenRaf);
      tweenRaf = null;
    }
  }

  function setFrequency(nextFreq, { withDetent = false } = {}) {
    const clamped = clampFrequency(nextFreq);
    const deltaFreq = Math.abs(clamped - currentFreq);
    if (deltaFreq > 0.001) {
      const now = performance.now();
      const dtSec = Math.max(0.016, Math.min(0.25, (now - lastFreqChangeAt) / 1000 || 0.032));
      const instantVel = Math.min(1, (deltaFreq / dtSec) / 14.0);
      tuningVelocity = Math.max(instantVel, Math.min(1, deltaFreq * 0.42));
      lastFreqChangeAt = now;
    }
    if (withDetent) {
      const bucket = Math.round(clamped * 2.5);
      if (bucket !== lastDetentBucket) {
        lastDetentBucket = bucket;
        playDetentTick();
      }
    }
    currentFreq = clamped;
    syncUI();
  }

  function animateToFrequency(targetFreq, durationMs = 520) {
    cancelTween();
    const startFreq = currentFreq;
    const endFreq = clampFrequency(targetFreq);
    if (Math.abs(endFreq - startFreq) < 0.05) {
      setFrequency(endFreq);
      return;
    }
    const startTime = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const ease = 1 - Math.pow(1 - t, 4);
      setFrequency(startFreq + (endFreq - startFreq) * ease, { withDetent: true });
      if (t < 1) {
        tweenRaf = requestAnimationFrame(tick);
      } else {
        tweenRaf = null;
        setFrequency(endFreq);
      }
    };
    tweenRaf = requestAnimationFrame(tick);
  }

  async function setPowered(enabled) {
    powered = Boolean(enabled);
    if (powered) {
      ensureGraph();
      if (ctx && ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
    } else {
      cancelTween();
      audio.pause();
    }
    syncUI();
  }

  function pause() {
    setPowered(false);
  }

  // Header Sound button & Receiver Power button stay 1:1 synced
  soundBtn?.addEventListener('click', () => setPowered(!powered));
  powerBtn?.addEventListener('click', () => setPowered(!powered));

  // Station Presets: smoothly spin the knob & glide the needle to that frequency
  trackRows.forEach((row, idx) => {
    row.addEventListener('click', async () => {
      const target = TRACKS[idx]?.freq;
      if (typeof target !== 'number') return;
      if (!powered) await setPowered(true);
      animateToFrequency(target, 480);
    });
  });

  // Seek Previous / Next Station buttons (Main Receiver + Persistent Mini FM Dock)
  const handleSeekPrev = async () => {
    const prev = findAdjacentStation(currentFreq, TRACKS, -1);
    if (!prev) return;
    if (!powered) await setPowered(true);
    animateToFrequency(prev.freq, 460);
  };

  const handleSeekNext = async () => {
    const next = findAdjacentStation(currentFreq, TRACKS, 1);
    if (!next) return;
    if (!powered) await setPowered(true);
    animateToFrequency(next.freq, 460);
  };

  seekPrevBtn?.addEventListener('click', handleSeekPrev);
  seekNextBtn?.addEventListener('click', handleSeekNext);
  miniPrevBtn?.addEventListener('click', handleSeekPrev);
  miniNextBtn?.addEventListener('click', handleSeekNext);
  miniStopBtn?.addEventListener('click', () => setPowered(false));
  homeRadioToggleBtn?.addEventListener('click', () => setPowered(!powered));
  homeRadioPrevBtn?.addEventListener('click', handleSeekPrev);
  homeRadioNextBtn?.addEventListener('click', handleSeekNext);

  // Volume Slider
  volumeSlider?.addEventListener('input', () => {
    const val = Math.max(0, Math.min(100, Number(volumeSlider.value) || 0));
    volume = val / 100;
    if (volReadout) volReadout.textContent = `${val}%`;
    applyAudioMix(lastSignal);
  });

  // Interactive Rotary Tuning Knob: circular pointer drag + wheel + keyboard
  if (knobEl) {
    let dragging = false;
    let lastAngle = 0;
    let lastClientX = 0;
    let lastClientY = 0;

    const getKnobCenter = () => {
      const r = knobEl.getBoundingClientRect();
      return { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 };
    };

    knobEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      cancelTween();
      dragging = true;
      knobEl.classList.add('is-dragging');
      knobEl.setPointerCapture?.(e.pointerId);
      const { cx, cy } = getKnobCenter();
      lastAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (!powered) setPowered(true);
    });

    knobEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const { cx, cy } = getKnobCenter();
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      let deltaFreq = 0;
      if (dist >= 14) {
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        deltaFreq = angleDeltaToFreqDelta(angle - lastAngle);
        lastAngle = angle;
      } else {
        // Near center fallback: smooth horizontal/vertical scrub
        deltaFreq = ((e.clientX - lastClientX) - (e.clientY - lastClientY)) * 0.03;
      }
      lastClientX = e.clientX;
      lastClientY = e.clientY;

      if (Math.abs(deltaFreq) > 0.001) {
        setFrequency(currentFreq + deltaFreq, { withDetent: true });
      }
    });

    const endKnobDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      knobEl.classList.remove('is-dragging');
      try {
        knobEl.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer already released
      }
      const snapped = computeMagneticSnap(currentFreq, TRACKS);
      if (snapped !== currentFreq) {
        animateToFrequency(snapped, 220);
      }
    };

    knobEl.addEventListener('pointerup', endKnobDrag);
    knobEl.addEventListener('pointercancel', endKnobDrag);

    knobEl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        cancelTween();
        if (!powered) setPowered(true);
        const delta = wheelDeltaToFreqDelta(e.deltaY);
        setFrequency(currentFreq + delta, { withDetent: true });
      },
      { passive: false }
    );

    knobEl.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = currentFreq + 0.2;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = currentFreq - 0.2;
      else if (e.key === 'PageUp') next = currentFreq + 1.0;
      else if (e.key === 'PageDown') next = currentFreq - 1.0;
      else if (e.key === 'Home') next = BAND_MIN;
      else if (e.key === 'End') next = BAND_MAX;
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setPowered(!powered);
        return;
      }
      if (next !== null) {
        e.preventDefault();
        cancelTween();
        if (!powered) setPowered(true);
        setFrequency(next, { withDetent: true });
      }
    });
  }

  // Direct Frequency Band Click / Drag Sweep
  if (bandTrack) {
    let sweeping = false;
    const sweepToPointer = (clientX) => {
      const r = bandTrack.getBoundingClientRect();
      if (!r.width) return;
      const ratio = (clientX - r.left) / r.width;
      setFrequency(ratioToFrequency(ratio), { withDetent: true });
    };

    bandTrack.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      cancelTween();
      sweeping = true;
      bandTrack.setPointerCapture?.(e.pointerId);
      if (!powered) setPowered(true);
      sweepToPointer(e.clientX);
    });

    bandTrack.addEventListener('pointermove', (e) => {
      if (!sweeping) return;
      sweepToPointer(e.clientX);
    });

    const endSweep = (e) => {
      if (!sweeping) return;
      sweeping = false;
      try {
        bandTrack.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore
      }
      const snapped = computeMagneticSnap(currentFreq, TRACKS);
      if (snapped !== currentFreq) {
        animateToFrequency(snapped, 220);
      }
    };

    bandTrack.addEventListener('pointerup', endSweep);
    bandTrack.addEventListener('pointercancel', endSweep);
  }

  function drawWaveform(now, energy) {
    if (!waveCtx || !waveCanvas) return;
    const w = waveCanvas.width;
    const h = waveCanvas.height;
    if (!w || !h) return;

    waveCtx.clearRect(0, 0, w, h);
    const midY = h * 0.5;

    // Subtle oscilloscope center graticule
    waveCtx.strokeStyle = 'rgba(243, 241, 236, 0.12)';
    waveCtx.lineWidth = 1;
    waveCtx.beginPath();
    waveCtx.moveTo(0, midY);
    waveCtx.lineTo(w, midY);
    waveCtx.stroke();

    const sig = lastSignal;
    const isStatic = powered && !sig.locked;
    waveCtx.strokeStyle = !powered
      ? 'rgba(243, 241, 236, 0.28)'
      : sig.locked
        ? '#e83b3b'
        : 'rgba(243, 241, 236, 0.72)';
    waveCtx.lineWidth = Math.max(1.5, w / 640);
    waveCtx.beginPath();

    const samples = 112;
    if (powered && analyser && timeData) {
      analyser.getByteTimeDomainData(timeData);
      for (let i = 0; i <= samples; i++) {
        const x = (i / samples) * w;
        const idx = Math.floor((i / samples) * (timeData.length - 1));
        const raw = (timeData[idx] - 128) / 128;
        const jitter = isStatic ? (Math.random() - 0.5) * 0.42 * sig.staticLevel : 0;
        const env = Math.sin((i / samples) * Math.PI);
        const y = midY + (raw * 1.15 + jitter) * (h * 0.42) * (0.25 + 0.75 * env);
        if (i === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
      }
    } else {
      const t = now * 0.0016;
      const amp = powered ? h * (0.14 + energy * 0.24) : h * 0.04;
      for (let i = 0; i <= samples; i++) {
        const x = (i / samples) * w;
        const u = i / samples;
        const env = Math.sin(u * Math.PI);
        const noise = isStatic ? (Math.random() - 0.5) * h * 0.34 * sig.staticLevel : 0;
        const wave = (Math.sin(u * 16 + t) * 0.6 + Math.sin(u * 31 - t * 1.4) * 0.4) * amp;
        const y = midY + (wave + noise) * env;
        if (i === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
      }
    }
    waveCtx.stroke();
  }

  function sampleEnergy(now) {
    let energy = 0;
    if (!powered) {
      bars.forEach((b) => (b.style.height = '3px'));
    } else {
      if (analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 0; i < 16; i++) sum += freqData[i];
        energy = sum / (16 * 255);
      } else {
        energy = 0.22 + Math.abs(Math.sin(now * 0.004)) * 0.28;
      }
      bars.forEach((b, i) => {
        const level =
          3 + Math.min(8, energy * 11 + Math.abs(Math.sin(now * 0.009 + i * 1.4)) * 3.5);
        b.style.height = `${level.toFixed(1)}px`;
      });
    }
    drawWaveform(now, energy);
    return energy;
  }

  syncUI();
  return {
    sampleEnergy,
    resizeWave,
    pause,
    setFrequency,
    setPowered,
    syncDockVisibility,
    getRadioState: () => {
      const activeTuningVel =
        performance.now() - lastFreqChangeAt < 280 ? tuningVelocity : 0;
      return {
        freq: currentFreq,
        isPowered: powered,
        signalStrength: lastSignal.strength,
        stationIndex: lastSignal.stationIndex,
        tuningVelocity: activeTuningVel,
        isTuning: Boolean(tweenRaf) || activeTuningVel > 0.06,
      };
    },
  };
}

// ── 4. INLINE SVG CUSTOM CURSOR & MAGNETICS ──────────────────────────
function initCustomSvgCursor() {
  if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) return;
  const wrap = document.getElementById('cursor-svg-wrap');
  const label = document.getElementById('cursor-label-text');
  if (!wrap) return;

  let mx = window.innerWidth * 0.5;
  let my = window.innerHeight * 0.5;
  let cx = mx;
  let cy = my;
  let ready = false;

  window.addEventListener(
    'pointermove',
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!ready) {
        ready = true;
        cx = mx;
        cy = my;
        document.body.classList.add('cursor-ready');
      }
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    document.body.classList.remove('cursor-ready');
    ready = false;
  });

  window.addEventListener('pointerdown', () => document.body.classList.add('cursor-pressed'), { passive: true });
  window.addEventListener('pointerup', () => document.body.classList.remove('cursor-pressed'), { passive: true });
  window.addEventListener('pointercancel', () => document.body.classList.remove('cursor-pressed'), { passive: true });

  document.addEventListener(
    'pointerover',
    (e) => {
      if (e.target.closest?.('a, button')) {
        document.body.classList.add('cursor-hover-link');
      }
      const mediaTarget = e.target.closest?.('[data-cursor]');
      if (mediaTarget) {
        if (label) label.textContent = mediaTarget.dataset.cursor || 'View';
        document.body.classList.add('cursor-hover-media');
      }
    },
    { passive: true }
  );

  document.addEventListener(
    'pointerout',
    (e) => {
      const linkFrom = e.target.closest?.('a, button');
      if (linkFrom && !e.relatedTarget?.closest?.('a, button')) {
        document.body.classList.remove('cursor-hover-link');
      }
      const mediaFrom = e.target.closest?.('[data-cursor]');
      if (mediaFrom && !e.relatedTarget?.closest?.('[data-cursor]')) {
        document.body.classList.remove('cursor-hover-media');
      }
    },
    { passive: true }
  );

  return function updateCursor() {
    if (!ready) return;
    cx += (mx - cx) * 0.15;
    cy += (my - cy) * 0.15;
    wrap.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
  };
}

// ── 5. SHARED-ELEMENT FLIP EXHIBITION LIGHTBOX ───────────────────────
function initExhibitionLightbox(lenisRef) {
  const modal = document.getElementById('lightbox');
  const frame = document.getElementById('lightbox-frame');
  const imgEl = document.getElementById('lightbox-img');
  const metaEl = document.getElementById('lightbox-meta');
  const titleEl = document.getElementById('lightbox-title');
  const descEl = document.getElementById('lightbox-desc');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  const getVisibleItems = () => {
    const activeView = document.querySelector('.spa-view:not([hidden])');
    if (!activeView) return [];
    return Array.from(activeView.querySelectorAll('.work-figure')).filter(
      (el) => !el.classList.contains('is-hidden')
    );
  };

  if (!modal || !frame) return;

  let activeEl = null;
  let animating = false;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fill(el) {
    activeEl = el;
    const img = el.querySelector('img');
    hydrateLazyImg(img);
    imgEl.src = img?.getAttribute('src') || '';
    imgEl.alt = img?.alt || el.dataset.title || '';
    if (metaEl) metaEl.textContent = el.dataset.meta || '';
    if (titleEl) titleEl.textContent = el.dataset.title || '';
    if (descEl) descEl.textContent = el.dataset.desc || '';
  }

  function open(el) {
    if (animating) return;
    const media = el.querySelector('.work-media');
    const img = el.querySelector('img');
    if (!media || !img) return;

    hydrateLazyImg(img);
    fill(el);
    lenisRef.current?.stop();
    document.body.style.overflow = 'hidden';

    const startRect = media.getBoundingClientRect();
    modal.classList.add('is-open');
    modal.scrollTop = 0;
    const endRect = frame.getBoundingClientRect();

    if (prefersReduced || !gsap || !startRect.width || !endRect.width) {
      imgEl.style.visibility = 'visible';
      modal.classList.add('is-settled');
      return;
    }

    animating = true;
    imgEl.style.visibility = 'hidden';

    const flyer = document.createElement('img');
    flyer.src = img.getAttribute('src');
    flyer.alt = '';
    flyer.className = 'lightbox-flyer';
    flyer.style.left = `${startRect.left}px`;
    flyer.style.top = `${startRect.top}px`;
    flyer.style.width = `${startRect.width}px`;
    flyer.style.height = `${startRect.height}px`;
    document.body.appendChild(flyer);

    gsap.to(flyer, {
      left: endRect.left,
      top: endRect.top,
      width: endRect.width,
      height: endRect.height,
      duration: 0.54,
      ease: 'expo.out',
      onComplete: () => {
        imgEl.style.visibility = 'visible';
        modal.classList.add('is-settled');
        flyer.remove();
        animating = false;
      },
    });
  }

  function close() {
    if (!modal.classList.contains('is-open') || animating) return;
    const media = activeEl?.querySelector('.work-media');
    const startRect = frame.getBoundingClientRect();
    const endRect = media?.getBoundingClientRect();

    modal.classList.remove('is-settled');

    if (
      prefersReduced ||
      !gsap ||
      !endRect ||
      endRect.bottom < 0 ||
      endRect.top > window.innerHeight
    ) {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
      lenisRef.current?.start();
      return;
    }

    animating = true;
    imgEl.style.visibility = 'hidden';

    const flyer = document.createElement('img');
    flyer.src = imgEl.src;
    flyer.alt = '';
    flyer.className = 'lightbox-flyer';
    flyer.style.left = `${startRect.left}px`;
    flyer.style.top = `${startRect.top}px`;
    flyer.style.width = `${startRect.width}px`;
    flyer.style.height = `${startRect.height}px`;
    document.body.appendChild(flyer);

    modal.classList.remove('is-open');

    gsap.to(flyer, {
      left: endRect.left,
      top: endRect.top,
      width: endRect.width,
      height: endRect.height,
      duration: 0.44,
      ease: 'expo.inOut',
      onComplete: () => {
        flyer.remove();
        imgEl.style.visibility = 'visible';
        document.body.style.overflow = '';
        lenisRef.current?.start();
        animating = false;
      },
    });
  }

  function step(delta) {
    const items = getVisibleItems();
    const idx = items.indexOf(activeEl);
    if (idx === -1 || !items.length) return;
    fill(items[(idx + delta + items.length) % items.length]);
    if (gsap && !prefersReduced) {
      const dir = delta >= 0 ? 1 : -1;
      gsap.fromTo(
        imgEl,
        { opacity: 0.25, x: dir * 24, scale: 0.985 },
        { opacity: 1, x: 0, scale: 1, duration: 0.42, ease: 'expo.out', overwrite: true }
      );
      const captionNodes = [titleEl, descEl, metaEl].filter(Boolean);
      if (captionNodes.length) {
        gsap.fromTo(
          captionNodes,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.36, stagger: 0.04, ease: 'expo.out', overwrite: true }
        );
      }
    }
  }

  document.addEventListener('click', (e) => {
    const fig = e.target.closest?.('.work-figure');
    if (fig) open(fig);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const fig = e.target.closest?.('.work-figure');
    if (fig) {
      e.preventDefault();
      open(fig);
    }
  });

  closeBtn?.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  prevBtn?.addEventListener('click', () => step(-1));
  nextBtn?.addEventListener('click', () => step(1));

  window.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
}

// ── 6. HERO PLATE SWITCHER, CRT STUDY & GALLERY FILTERS ──────────────
function initHeroSwitcher(heroStage) {
  const buttons = Array.from(document.querySelectorAll('.hero-plate-btn'));
  const imgA = document.getElementById('hero-fallback-img');
  const imgB = document.getElementById('hero-fallback-img-b');
  if (!buttons.length) return;

  let activeLayer = 'a';
  let activeIdx = 0;

  buttons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (idx === activeIdx) return;
      activeIdx = idx;
      buttons.forEach((b, i) => {
        const isCurrent = i === idx;
        b.classList.toggle('is-active', isCurrent);
        b.setAttribute('aria-pressed', String(isCurrent));
      });
      if (imgA && imgB && HERO_PLATES[idx]) {
        const incoming = activeLayer === 'a' ? imgB : imgA;
        const outgoing = activeLayer === 'a' ? imgA : imgB;
        delete incoming.dataset.lazySrc;
        incoming.src = HERO_PLATES[idx].src;
        incoming.alt = HERO_PLATES[idx].title;
        requestAnimationFrame(() => {
          incoming.classList.add('is-visible');
          outgoing.classList.remove('is-visible');
        });
        activeLayer = activeLayer === 'a' ? 'b' : 'a';
      }
      heroStage.setPlate(idx);
    });
  });
}

function initCrtStudy() {
  const frame = document.getElementById('crt-sculpture-frame');
  if (frame) {
    frame.classList.add('is-watched');
  }
  return {
    onScrollProgress() {},
  };
}

function initGalleryFilters(galleryOverlay, galleryFx, fluidMotion, glitchEngine, prefersReduced) {
  const tabs = Array.from(document.querySelectorAll('.filter-tab'));
  const galleryView = document.getElementById('view-gallery');
  if (!tabs.length || !galleryView) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.dataset.filter || 'all';
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
      fluidMotion?.syncFilterIndicator(tab, false);

      const visibleFigures = [];
      galleryView.querySelectorAll('.work-figure[data-category]').forEach((item) => {
        const match = filter === 'all' || item.dataset.category === filter;
        item.classList.toggle('is-hidden', !match);
        if (match) visibleFigures.push(item);
      });

      galleryFx?.triggerFilterSweep(visibleFigures);
      glitchEngine?.trigger?.(0.48, 150);

      if (gsap && !prefersReduced && visibleFigures.length) {
        gsap.fromTo(
          visibleFigures,
          { opacity: 0, y: 24, scale: 0.975 },
          { opacity: 1, y: 0, scale: 1, duration: 0.56, stagger: 0.03, ease: 'expo.out', overwrite: true }
        );
      }

      requestAnimationFrame(() => {
        galleryOverlay.syncDomBounds();
        galleryFx?.resize?.();
        if (ScrollTrigger) ScrollTrigger.refresh();
      });
    });
  });
}

function createChromaticGlitchEngine(prefersReduced) {
  const overlay = document.getElementById('chromatic-glitch');
  const slices = overlay ? Array.from(overlay.querySelectorAll('.glitch-slice')) : [];
  let clearTimer = 0;
  let ambientTimer = 0;
  let lastTriggerAt = 0;

  function randomizeSlices(intensity) {
    const spread = 12 + intensity * 28;
    slices.forEach((el, i) => {
      const top = Math.round(6 + Math.random() * 78);
      const height = Math.round(4 + Math.random() * (10 + intensity * 12));
      const dir = i % 2 === 0 ? 1 : -1;
      const shift = Math.round(dir * (4 + Math.random() * spread));
      el.style.setProperty('--g-top', `${top}%`);
      el.style.setProperty('--g-h', `${height}%`);
      el.style.setProperty('--g-x', `${shift}px`);
    });
  }

  function trigger(intensity = 0.78, durationMs = 210) {
    if (!overlay || prefersReduced) return;
    const now = performance.now();
    if (now - lastTriggerAt < 110) return;
    lastTriggerAt = now;

    randomizeSlices(intensity);
    overlay.style.opacity = String(Math.min(1, 0.35 + intensity * 0.65));
    overlay.classList.add('is-firing');

    // Quick mid-burst jitter frame for crisp analog chromatic flicker
    window.setTimeout(() => {
      if (overlay.classList.contains('is-firing')) randomizeSlices(intensity * 0.7);
    }, Math.round(durationMs * 0.45));

    clearTimeout(clearTimer);
    clearTimer = window.setTimeout(() => {
      overlay.classList.remove('is-firing');
      overlay.style.opacity = '';
    }, durationMs);
  }

  function scheduleAmbient() {
    if (prefersReduced || !overlay) return;
    const delay = 10500 + Math.random() * 8500;
    ambientTimer = window.setTimeout(() => {
      const gameActive = document.getElementById('game-stage-shell')?.classList.contains('is-active');
      if (!document.hidden && !gameActive) {
        trigger(0.42, 145);
      }
      scheduleAmbient();
    }, delay);
  }
  scheduleAmbient();

  return {
    trigger,
    dispose() {
      clearTimeout(clearTimer);
      clearTimeout(ambientTimer);
    },
  };
}

function createRouteShutter(prefersReduced, glitchEngine) {
  const shutter = document.getElementById('route-shutter');
  const labelEl = document.getElementById('route-shutter-label');
  let busy = false;

  return function transition(label, swapFn) {
    if (!shutter || prefersReduced || busy) {
      swapFn();
      return;
    }
    busy = true;
    glitchEngine?.trigger?.(0.85, 220);
    if (labelEl) labelEl.textContent = label || 'SIHARU';
    shutter.classList.remove('is-revealing');
    shutter.classList.add('is-covering');

    window.setTimeout(() => {
      swapFn();
      requestAnimationFrame(() => {
        shutter.classList.remove('is-covering');
        shutter.classList.add('is-revealing');
        window.setTimeout(() => {
          shutter.classList.remove('is-revealing');
          busy = false;
        }, 480);
      });
    }, 280);
  };
}

const GAME_BUILD_URL = 'https://drifter-tale.vercel.app/';

function initPlayableGame(audioEngine, lenisRef, runShutter, onRouteGame) {
  const shell = document.getElementById('game-stage-shell');
  const viewport = document.getElementById('game-viewport');
  const poster = document.getElementById('game-poster');
  const frameHost = document.getElementById('game-frame-host');
  const launchBtn = document.getElementById('game-launch-btn');
  const reloadBtn = document.getElementById('game-reload-btn');
  const stopBtn = document.getElementById('game-stop-btn');
  const theaterBtn = document.getElementById('game-theater-btn');
  const fullscreenBtn = document.getElementById('game-fullscreen-btn');
  const statusLabel = document.getElementById('game-session-label');

  if (!shell || !viewport || !poster || !frameHost || !launchBtn) return null;

  let iframe = null;
  let theater = false;

  function setTheater(enabled) {
    theater = Boolean(enabled);
    shell.classList.toggle('is-theater', theater);
    if (theaterBtn) {
      theaterBtn.setAttribute('aria-pressed', String(theater));
      theaterBtn.textContent = theater ? 'Exit Theater' : 'Theater';
    }
    if (theater) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      lenisRef.current?.start();
    }
    if (iframe) {
      requestAnimationFrame(() => iframe?.focus());
    }
  }

  function mountFrame() {
    // Pause SIHARU archive soundtrack so game audio never clashes
    audioEngine?.pause?.();

    frameHost.innerHTML = '';
    iframe = document.createElement('iframe');
    iframe.className = 'game-iframe';
    iframe.src = GAME_BUILD_URL;
    iframe.title = 'A Different Sky';
    iframe.allow = 'autoplay; fullscreen; gamepad; accelerometer; gyroscope';
    iframe.referrerPolicy = 'no-referrer';
    iframe.loading = 'eager';

    if (statusLabel) statusLabel.textContent = 'Tuning…';

    iframe.addEventListener('load', () => {
      if (statusLabel) statusLabel.textContent = 'Playing · Cygnus Signal Series';
      try {
        iframe?.focus();
      } catch {
        // Ignore cross-origin focus restrictions
      }
    });

    frameHost.appendChild(iframe);
    frameHost.hidden = false;
    poster.hidden = true;
    shell.classList.add('is-active');
    if (reloadBtn) reloadBtn.hidden = false;
    if (stopBtn) stopBtn.hidden = false;
  }

  function stopFrame() {
    if (document.fullscreenElement === shell) {
      document.exitFullscreen?.().catch(() => {});
    }
    if (theater) setTheater(false);
    frameHost.innerHTML = '';
    frameHost.hidden = true;
    poster.hidden = false;
    iframe = null;
    shell.classList.remove('is-active');
    document.body.classList.remove('cursor-over-game');
    if (reloadBtn) reloadBtn.hidden = true;
    if (stopBtn) stopBtn.hidden = true;
    if (statusLabel) statusLabel.textContent = 'Cygnus Signal Series';
  }

  function launchDirectlyInTheater() {
    const enter = () => {
      if (onRouteGame) {
        onRouteGame();
      } else {
        document.querySelectorAll('.spa-view').forEach((v) => {
          v.hidden = v.id !== 'view-game';
        });
        if (window.location.pathname !== '/game') {
          window.history.pushState({ route: 'game' }, '', '/game');
        }
        updateRouteSeoMeta('game');
      }
      if (!iframe) mountFrame();
      setTheater(true);
    };
    if (runShutter) runShutter('A DIFFERENT SKY', enter);
    else enter();
  }

  launchBtn.addEventListener('click', mountFrame);

  document.querySelectorAll('[data-play-game]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.playGame === 'theater') {
        launchDirectlyInTheater();
      } else {
        mountFrame();
      }
    });
  });

  reloadBtn?.addEventListener('click', () => {
    if (!iframe) {
      mountFrame();
      return;
    }
    if (statusLabel) statusLabel.textContent = 'Restarting…';
    iframe.src = `${GAME_BUILD_URL}?t=${Date.now()}`;
  });

  stopBtn?.addEventListener('click', stopFrame);

  theaterBtn?.addEventListener('click', () => {
    if (!iframe) mountFrame();
    setTheater(!theater);
  });

  fullscreenBtn?.addEventListener('click', async () => {
    if (!iframe) mountFrame();
    try {
      if (document.fullscreenElement === shell) {
        await document.exitFullscreen();
      } else if (shell.requestFullscreen) {
        await shell.requestFullscreen();
      } else {
        setTheater(!theater);
      }
    } catch {
      // Fallback cleanly to full-viewport Theater mode if browser blocks native fullscreen
      setTheater(!theater);
    }
  });

  // Hide custom cursor while playing inside iframe so native game mouse/pointer-lock works cleanly
  frameHost.addEventListener('pointerenter', () => {
    if (iframe) document.body.classList.add('cursor-over-game');
  });
  frameHost.addEventListener('pointerleave', () => {
    document.body.classList.remove('cursor-over-game');
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && theater) {
      setTheater(false);
    }
  });

  return { launch: mountFrame, launchTheater: launchDirectlyInTheater, stop: stopFrame };
}

// ── 6B. DEDICATED GAME, NOVEL READER & TRANSMISSIONS DEVLOG ──────────
function initDedicatedArchivePages(archiveContentMod) {
  const {
    GAME_META,
    NOVEL_CHAPTERS,
    TRANSMISSIONS,
    filterTransmissions,
    estimateReadMinutes,
    formatPressFactSheet,
  } = archiveContentMod;
  // 1. Dedicated Game Page (/game)
  const taglineEl = document.getElementById('game-page-tagline');
  if (taglineEl) taglineEl.textContent = GAME_META.tagline;

  const synopsisBody = document.getElementById('game-synopsis-body');
  if (synopsisBody && !synopsisBody.children.length) {
    GAME_META.synopsis.forEach((paragraph) => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      synopsisBody.appendChild(p);
    });
  }

  const highlightsList = document.getElementById('game-highlights-list');
  if (highlightsList && !highlightsList.children.length) {
    GAME_META.highlights.forEach((item) => {
      const block = document.createElement('div');
      block.className = 'game-highlight-item';
      const title = document.createElement('h3');
      title.className = 'game-highlight-title';
      title.textContent = item.label;
      const desc = document.createElement('p');
      desc.className = 'game-highlight-desc';
      desc.textContent = item.detail;
      block.appendChild(title);
      block.appendChild(desc);
      highlightsList.appendChild(block);
    });
  }

  const factList = document.getElementById('game-fact-list');
  if (factList && !factList.children.length) {
    const facts = [
      ['Studio', GAME_META.studio],
      ['Series', GAME_META.series],
      ['Status', GAME_META.status],
      ['Genre', GAME_META.genre],
      ['Platform', GAME_META.platform],
      ['Runtime', GAME_META.engine],
    ];
    facts.forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'game-fact-row';
      const dt = document.createElement('dt');
      dt.className = 'tabular';
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      row.appendChild(dt);
      row.appendChild(dd);
      factList.appendChild(row);
    });
  }

  const controlsList = document.getElementById('game-controls-list');
  if (controlsList && !controlsList.children.length) {
    GAME_META.controls.forEach((ctrl) => {
      const li = document.createElement('li');
      li.className = 'game-control-row';
      const key = document.createElement('span');
      key.className = 'game-control-key tabular';
      key.textContent = ctrl.key;
      const action = document.createElement('span');
      action.className = 'game-control-action';
      action.textContent = ctrl.action;
      li.appendChild(key);
      li.appendChild(action);
      controlsList.appendChild(li);
    });
  }

  const shotsGrid = document.getElementById('game-screenshots-grid');
  if (shotsGrid && !shotsGrid.children.length) {
    GAME_META.screenshots.forEach((shot, idx) => {
      const fig = document.createElement('figure');
      fig.className = shot.comingSoon || !shot.src
        ? 'game-shot-figure game-shot-coming-soon'
        : 'work-figure game-shot-figure';
      fig.dataset.fxSkip = 'true';

      const media = document.createElement('div');
      media.className = 'work-media game-shot-media';
      media.dataset.webglSkip = 'true';
      media.dataset.fxSkip = 'true';

      if (shot.comingSoon || !shot.src) {
        const slate = document.createElement('div');
        slate.className = 'game-coming-soon-slate';
        slate.innerHTML = `
          <span class="game-coming-soon-code tabular">${shot.code || `Capture 0${idx + 1}`}</span>
          <span class="game-coming-soon-label tabular">Coming Soon</span>
          <span class="game-coming-soon-sub">${shot.desc}</span>
        `;
        media.appendChild(slate);
      } else {
        fig.dataset.cursor = 'View';
        fig.dataset.meta = shot.meta;
        fig.dataset.title = shot.title;
        fig.dataset.desc = shot.desc;
        fig.tabIndex = 0;
        fig.setAttribute('role', 'button');

        const img = document.createElement('img');
        img.className = 'work-img';
        img.src = shot.src;
        img.alt = shot.title;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';

        const fallback = document.createElement('div');
        fallback.className = 'work-fallback';
        fallback.textContent = shot.title;
        img.addEventListener('error', () => {
          img.style.display = 'none';
          fallback.style.display = 'flex';
        });

        media.appendChild(img);
        media.appendChild(fallback);
      }

      const cap = document.createElement('figcaption');
      cap.className = 'work-caption';
      const t = document.createElement('span');
      t.className = 'work-title';
      t.textContent = shot.title;
      const m = document.createElement('span');
      m.className = 'work-meta tabular';
      m.textContent = shot.meta;
      cap.appendChild(t);
      cap.appendChild(m);

      fig.appendChild(media);
      fig.appendChild(cap);
      shotsGrid.appendChild(fig);
    });
  }

  const studioLinksEl = document.getElementById('game-studio-links');
  if (studioLinksEl && !studioLinksEl.children.length) {
    GAME_META.studioLinks.forEach((link) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'game-studio-link-item';
      a.href = link.href;
      if (link.route) a.dataset.route = link.route;
      if (link.external) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      const left = document.createElement('span');
      left.className = 'game-studio-link-text';
      const strong = document.createElement('span');
      strong.className = 'game-studio-link-label';
      strong.textContent = link.label;
      const note = document.createElement('span');
      note.className = 'game-studio-link-note';
      note.textContent = link.note;
      left.appendChild(strong);
      left.appendChild(note);

      const arrow = document.createElement('span');
      arrow.className = 'tabular';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = link.external ? '↗' : '→';

      a.appendChild(left);
      a.appendChild(arrow);
      li.appendChild(a);
      studioLinksEl.appendChild(li);
    });
  }

  const copyPressBtn = document.getElementById('copy-press-kit-btn');
  const copyPressLabel = document.getElementById('copy-press-kit-label');
  if (copyPressBtn) {
    let resetTimer = 0;
    copyPressBtn.addEventListener('click', async () => {
      const text = formatPressFactSheet(GAME_META);
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        if (copyPressLabel) copyPressLabel.textContent = 'Fact Sheet Copied ✓';
      } catch {
        if (copyPressLabel) copyPressLabel.textContent = 'Press Sheet Ready';
      }
      clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        if (copyPressLabel) copyPressLabel.textContent = 'Copy Press Fact Sheet';
      }, 2400);
    });
  }

  // 2. Companion Novel Reader (/novel)
  const novelTabsEl = document.getElementById('novel-chapter-tabs');
  const novelArticle = document.getElementById('novel-reader-article');
  const novelNumEl = document.getElementById('novel-chapter-num');
  const novelSubEl = document.getElementById('novel-chapter-sub');
  const novelReadTimeEl = document.getElementById('novel-chapter-readtime');
  const novelTitleEl = document.getElementById('novel-chapter-title');
  const novelEpigraphEl = document.getElementById('novel-chapter-epigraph');
  const novelPlateImg = document.getElementById('novel-plate-img');
  const novelPlateCap = document.getElementById('novel-plate-caption');
  const novelBodyEl = document.getElementById('novel-chapter-body');
  const novelPrevBtn = document.getElementById('novel-prev-btn');
  const novelNextBtn = document.getElementById('novel-next-btn');
  const novelProgressFill = document.getElementById('novel-progress-fill');
  const novelSizeBtns = Array.from(document.querySelectorAll('[data-novel-size]'));

  let activeChapterIdx = 0;
  try {
    const savedChapter = window.localStorage.getItem('siharu_novel_chapter');
    const savedIdx = NOVEL_CHAPTERS.findIndex((c) => c.id === savedChapter);
    if (savedIdx >= 0) activeChapterIdx = savedIdx;
    const savedSize = window.localStorage.getItem('siharu_novel_size');
    if (savedSize && ['sm', 'md', 'lg'].includes(savedSize) && novelArticle) {
      novelArticle.dataset.size = savedSize;
      novelSizeBtns.forEach((b) => {
        const active = b.dataset.novelSize === savedSize;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    }
  } catch {
    // Ignore storage access restrictions
  }

  function renderNovelChapter(idx, { scrollTop = false } = {}) {
    if (!NOVEL_CHAPTERS.length) return;
    activeChapterIdx = Math.max(0, Math.min(NOVEL_CHAPTERS.length - 1, idx));
    const ch = NOVEL_CHAPTERS[activeChapterIdx];
    try {
      window.localStorage.setItem('siharu_novel_chapter', ch.id);
    } catch {
      // Ignore storage errors
    }

    if (novelNumEl) novelNumEl.textContent = ch.number;
    if (novelSubEl) novelSubEl.textContent = ch.subtitle;
    if (novelReadTimeEl) novelReadTimeEl.textContent = `${estimateReadMinutes(ch.paragraphs)} min read`;
    if (novelTitleEl) novelTitleEl.textContent = ch.title;
    if (novelEpigraphEl) novelEpigraphEl.textContent = ch.epigraph;
    if (novelPlateImg) {
      novelPlateImg.src = ch.plateSrc;
      novelPlateImg.alt = ch.plateCaption;
    }
    if (novelPlateCap) novelPlateCap.textContent = ch.plateCaption;

    if (novelBodyEl) {
      novelBodyEl.innerHTML = '';
      ch.paragraphs.forEach((para) => {
        const p = document.createElement('p');
        p.textContent = para;
        novelBodyEl.appendChild(p);
      });
    }

    if (novelTabsEl) {
      Array.from(novelTabsEl.querySelectorAll('.novel-tab-btn')).forEach((btn, i) => {
        const active = i === activeChapterIdx;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    if (novelPrevBtn) novelPrevBtn.disabled = activeChapterIdx === 0;
    if (novelNextBtn) novelNextBtn.disabled = activeChapterIdx >= NOVEL_CHAPTERS.length - 1;

    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if (novelTabsEl && !novelTabsEl.children.length) {
    NOVEL_CHAPTERS.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'novel-tab-btn';
      btn.setAttribute('role', 'tab');
      btn.textContent = `${ch.number} · ${ch.title}`;
      btn.addEventListener('click', () => renderNovelChapter(idx));
      novelTabsEl.appendChild(btn);
    });
  }

  novelPrevBtn?.addEventListener('click', () => renderNovelChapter(activeChapterIdx - 1, { scrollTop: true }));
  novelNextBtn?.addEventListener('click', () => renderNovelChapter(activeChapterIdx + 1, { scrollTop: true }));

  novelSizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const size = btn.dataset.novelSize || 'md';
      if (novelArticle) novelArticle.dataset.size = size;
      novelSizeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      try {
        window.localStorage.setItem('siharu_novel_size', size);
      } catch {
        // Ignore storage errors
      }
    });
  });

  renderNovelChapter(activeChapterIdx);

  // 3. Devlog / Transmissions (/transmissions)
  const txListEl = document.getElementById('transmissions-list');
  const txFilterBtns = Array.from(document.querySelectorAll('[data-tx-filter]'));
  let activeTxFilter = 'all';

  function renderTransmissions(category = 'all') {
    if (!txListEl) return;
    activeTxFilter = category;
    const entries = filterTransmissions(TRANSMISSIONS, category);
    txListEl.innerHTML = '';

    if (!entries.length) {
      const empty = document.createElement('p');
      empty.className = 'tx-empty';
      empty.textContent = 'No field logs recorded under this channel yet.';
      txListEl.appendChild(empty);
      return;
    }

    entries.forEach((entry, index) => {
      const card = document.createElement('article');
      card.className = 'tx-entry';
      card.dataset.category = entry.category;

      const meta = document.createElement('div');
      meta.className = 'tx-entry-meta tabular';
      meta.innerHTML = `<span>${entry.code}</span><span aria-hidden="true">·</span><span>${entry.date}</span><span aria-hidden="true">·</span><span class="tx-entry-cat">${entry.categoryLabel}</span>`;

      const title = document.createElement('h2');
      title.className = 'tx-entry-title';
      title.textContent = entry.title;

      const summary = document.createElement('p');
      summary.className = 'tx-entry-summary';
      summary.textContent = entry.summary;

      const body = document.createElement('p');
      body.className = 'tx-entry-body';
      body.textContent = entry.body;
      const expandedDefault = index === 0;
      body.hidden = !expandedDefault;

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'tx-expand-btn tabular';
      toggleBtn.setAttribute('aria-expanded', String(expandedDefault));
      toggleBtn.textContent = expandedDefault ? 'Hide Full Note' : 'Read Full Note';
      toggleBtn.addEventListener('click', () => {
        const nextOpen = body.hidden;
        body.hidden = !nextOpen;
        toggleBtn.setAttribute('aria-expanded', String(nextOpen));
        toggleBtn.textContent = nextOpen ? 'Hide Full Note' : 'Read Full Note';
      });

      card.appendChild(meta);
      card.appendChild(title);
      card.appendChild(summary);
      card.appendChild(body);
      card.appendChild(toggleBtn);
      txListEl.appendChild(card);
    });
  }

  txFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.txFilter || 'all';
      txFilterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderTransmissions(filter);
    });
  });

  renderTransmissions(activeTxFilter);

  return {
    updateNovelProgress(sy) {
      if (!novelProgressFill) return;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, sy / docH));
      novelProgressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    },
  };
}

// ── 7. UNIFIED SPA ROUTER + MASTER SINGLE-CLOCK BOOTSTRAP ────────────
let studioEngineBooted = false;
function bootStudioEngine() {
  if (studioEngineBooted) return;
  studioEngineBooted = true;
  gsap = window.gsap || gsap;
  ScrollTrigger = window.ScrollTrigger || ScrollTrigger;
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const views = {
    home: document.getElementById('view-home'),
    game: document.getElementById('view-game'),
    radio: document.getElementById('view-radio'),
    gallery: document.getElementById('view-gallery'),
    novel: document.getElementById('view-novel'),
    transmissions: document.getElementById('view-transmissions'),
    about: document.getElementById('view-about'),
    notFound: document.getElementById('view-not-found'),
  };

  const cleanBootPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  let activeRoute = resolveSpaRoute(cleanBootPath);

  // Lazy-load archive-content.js and hydrate /game, /novel, /transmissions, /about only when visited
  let dedicatedPagesReal = null;
  let dedicatedPagesPromise = null;
  function ensureDedicatedPagesHydrated() {
    if (dedicatedPagesReal) return Promise.resolve(dedicatedPagesReal);
    if (!dedicatedPagesPromise) {
      dedicatedPagesPromise = import('/archive-content.js?v=31')
        .then((mod) => {
          dedicatedPagesReal = initDedicatedArchivePages(mod);
          return dedicatedPagesReal;
        })
        .catch(() => null);
    }
    return dedicatedPagesPromise;
  }
  const dedicatedPages = {
    updateNovelProgress: (sy) => dedicatedPagesReal?.updateNovelProgress?.(sy),
  };

  const glitchEngine = createChromaticGlitchEngine(prefersReduced);

  // Cosmic Voyage Stage -> Seamless Atmospheric Cloud-Breach Portal into "ANOTHER SKY" Hero
  const cosmicHeroPortal = document.getElementById('cosmic-hero-portal');
  const cosmicVoyageSection = document.getElementById('cosmic-voyage');
  const cosmicStageEl = document.getElementById('cosmic-stage');
  let cosmicCanvasEl = document.getElementById('cosmic-webgl-canvas');
  const cosmicEntryVeil = document.getElementById('cosmic-entry-veil');
  const heroSectionEl = document.getElementById('hero');
  const heroMediaLayerEl = document.getElementById('hero-media-layer');
  const heroContentWrapEl = document.getElementById('hero-content-wrap');
  const cosmicStageBtns = Array.from(document.querySelectorAll('.cosmic-stage-btn'));

  const HEADER_REVEAL_PROGRESS = 0.94;
  let lastRenderedCosmicStageId = '';
  let prevCosmicProgress = 0;
  let cosmicScrollTrigger = null;

  function isPastCosmicTransition(sy = window.scrollY || 0) {
    if (activeRoute !== 'home') return true;
    if (cosmicScrollTrigger) {
      const span = Math.max(1, cosmicScrollTrigger.end - cosmicScrollTrigger.start);
      return sy >= cosmicScrollTrigger.start + span * HEADER_REVEAL_PROGRESS;
    }
    return prevCosmicProgress >= HEADER_REVEAL_PROGRESS;
  }

  function applyCosmicPortalBlend(info) {
    if (typeof info?.progress === 'number') {
      prevCosmicProgress = info.progress;
    }
    const headerVisible = isPastCosmicTransition(window.scrollY || 0);
    document.body.classList.toggle('is-header-visible', headerVisible);
    document.body.classList.toggle('is-scrolled', headerVisible);

    const canvasOp = info.cosmicCanvasOpacity ?? 1;
    const entryOp = info.entryFlash ?? 0;
    const heroRev = info.heroReveal ?? 0;
    const titleRev = info.heroTitleReveal ?? 0;

    if (cosmicCanvasEl) {
      cosmicCanvasEl.style.opacity = canvasOp.toFixed(3);
      const diveScale = 1 + (1 - canvasOp) * 0.14;
      cosmicCanvasEl.style.transform = canvasOp < 0.999 ? `scale(${diveScale.toFixed(4)})` : '';
    }

    if (cosmicVoyageSection) {
      const done = canvasOp < 0.008 && entryOp < 0.008;
      cosmicVoyageSection.style.pointerEvents = done ? 'none' : 'auto';
      cosmicVoyageSection.style.visibility = done ? 'hidden' : 'visible';
    }

    if (cosmicEntryVeil) {
      cosmicEntryVeil.style.opacity = (entryOp * 0.92).toFixed(3);
      const veilScale = 1.02 + entryOp * 0.16;
      cosmicEntryVeil.style.transform = entryOp > 0.005 ? `scale(${veilScale.toFixed(4)})` : '';
    }

    if (heroSectionEl) {
      heroSectionEl.style.opacity = heroRev.toFixed(3);
      heroSectionEl.style.pointerEvents = heroRev > 0.55 ? 'auto' : 'none';
    }

    if (heroMediaLayerEl) {
      if (heroRev >= 0.995) {
        heroMediaLayerEl.style.transform = '';
        heroMediaLayerEl.style.filter = '';
      } else {
        const settleScale = 1 + (1 - heroRev) * 0.16;
        const settleY = (1 - heroRev) * 18;
        const mistBlur = (1 - heroRev) * 7.5;
        heroMediaLayerEl.style.transform = `translate3d(0, ${settleY.toFixed(2)}px, 0) scale(${settleScale.toFixed(4)})`;
        heroMediaLayerEl.style.filter = mistBlur > 0.12 ? `blur(${mistBlur.toFixed(2)}px)` : '';
      }
    }

    if (heroContentWrapEl) {
      heroContentWrapEl.style.opacity = titleRev.toFixed(3);
      if (titleRev >= 0.995) {
        heroContentWrapEl.style.transform = '';
      } else {
        const riseY = (1 - titleRev) * 28;
        heroContentWrapEl.style.transform = `translate3d(0, ${riseY.toFixed(2)}px, 0)`;
      }
    }
  }

  const experienceProfile = BOOT_EXPERIENCE_PROFILE;
  document.documentElement.dataset.experience = experienceProfile;
  if (cosmicStageEl) cosmicStageEl.dataset.experience = experienceProfile;
  const seqStageBootEl = document.getElementById('sequence-stage');
  if (seqStageBootEl) {
    seqStageBootEl.dataset.experience = experienceProfile;
  }

  function recycleWebGLCanvas(canvasEl) {
    if (!canvasEl) return null;
    try {
      const gl = canvasEl.getContext('webgl2') || canvasEl.getContext('webgl');
      if (gl && !gl.isContextLost?.()) {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      // ignore
    }
    const fresh = canvasEl.cloneNode(false);
    canvasEl.replaceWith(fresh);
    return fresh;
  }

  let cosmicStageReal = null;
  let pendingCosmicProgress = null;
  let pendingCosmicImmediate = false;

  function loadCosmicModule() {
    return prefetchCosmicModule(experienceProfile);
  }

  function mountCosmicStageSync() {
    if (!bootCosmicCreateFn) return null;
    if (cosmicStageReal) {
      if (!cosmicStageReal.isContextLost?.()) return cosmicStageReal;
      // Recover cleanly if a mobile browser evicted the WebGL context while scrolled down
      try {
        cosmicStageReal.dispose?.();
      } catch {
        // ignore
      }
      cosmicStageReal = null;
      cosmicCanvasEl = recycleWebGLCanvas(cosmicCanvasEl) || document.getElementById('cosmic-webgl-canvas');
    }
    cosmicStageReal = bootCosmicCreateFn(cosmicCanvasEl, (info) => {
      applyCosmicPortalBlend(info);

      if (info.stageId !== lastRenderedCosmicStageId) {
        lastRenderedCosmicStageId = info.stageId;
        if (cosmicStageEl) cosmicStageEl.dataset.stage = info.stageId;
        cosmicStageBtns.forEach((btn) => {
          const active = btn.dataset.cosmicStage === info.stageId;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      }
    });
    if (pendingCosmicProgress !== null) {
      const p = pendingCosmicProgress;
      const imm = pendingCosmicImmediate;
      pendingCosmicProgress = null;
      pendingCosmicImmediate = false;
      cosmicStageReal?.setProgress(p, { immediate: imm });
    }
    return cosmicStageReal;
  }

  function ensureCosmicStage() {
    if (cosmicStageReal && !cosmicStageReal.isContextLost?.()) return cosmicStageReal;
    if (bootCosmicCreateFn) return mountCosmicStageSync();
    loadCosmicModule().then(() => {
      if (activeRoute === 'home') mountCosmicStageSync();
    });
    return null;
  }

  // Priority #1: Mount Cosmic WebGL Stage FIRST on home route before below-the-fold DOM & GSAP setup
  if (activeRoute === 'home') {
    ensureCosmicStage();
  }

  // Now hydrate dynamic catalog & split masked typography while Cosmic WebGL initializes
  hydrateDynamicCatalog();
  splitMaskedTypography();

  const cosmicStage = {
    setProgress: (p, opts) => {
      const inst = ensureCosmicStage();
      if (inst) {
        inst.setProgress(p, opts);
      } else {
        pendingCosmicProgress = p;
        pendingCosmicImmediate = Boolean(opts?.immediate);
        prevCosmicProgress = Number.isFinite(p) ? p : prevCosmicProgress;
      }
    },
    setPointer: (nx, ny) => cosmicStageReal?.setPointer(nx, ny),
    renderTick: (dt) => {
      if (cosmicStageReal?.isContextLost?.()) {
        const recovered = ensureCosmicStage();
        recovered?.setProgress(prevCosmicProgress, { immediate: true });
        return;
      }
      cosmicStageReal?.renderTick(dt);
    },
    resize: () => cosmicStageReal?.resize?.(),
    getStageInfo: () =>
      cosmicStageReal?.getStageInfo?.() || {
        stageId: experienceProfile === 'mobile' ? 'zenith' : 'cygnus',
        profile: experienceProfile,
        progress: pendingCosmicProgress ?? prevCosmicProgress ?? 0,
      },
  };

  // Subtle mouse parallax for Cosmic 3D stage
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!cosmicStageReal) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      cosmicStage.setPointer(nx, ny);
    },
    { passive: true }
  );

  // Hamburger Archive Menu Drawer (All Hero Controls, Cosmic Stages & Site Navigation)
  const menuToggleBtn = document.getElementById('menu-toggle');
  const drawerEl = document.getElementById('archive-drawer');
  const drawerBackdrop = document.getElementById('archive-drawer-backdrop');
  const drawerCloseBtn = document.getElementById('drawer-close');
  const lenisRef = { current: null };

  let drawerOpen = false;
  function setDrawerOpen(nextOpen) {
    drawerOpen = Boolean(nextOpen);
    if (drawerEl) {
      drawerEl.classList.toggle('is-open', drawerOpen);
      drawerEl.setAttribute('aria-hidden', String(!drawerOpen));
    }
    if (drawerBackdrop) {
      drawerBackdrop.classList.toggle('is-open', drawerOpen);
      drawerBackdrop.setAttribute('aria-hidden', String(!drawerOpen));
    }
    if (menuToggleBtn) {
      menuToggleBtn.classList.toggle('is-open', drawerOpen);
      menuToggleBtn.setAttribute('aria-expanded', String(drawerOpen));
      menuToggleBtn.setAttribute('aria-label', drawerOpen ? 'Close archive menu' : 'Open archive menu');
    }
    document.body.classList.toggle('is-drawer-open', drawerOpen);
    if (drawerOpen) {
      lenisRef.current?.stop();
    } else {
      const theaterOpen = document.getElementById('game-stage-shell')?.classList.contains('is-theater');
      const lightboxOpen = document.getElementById('lightbox')?.classList.contains('is-open');
      if (!theaterOpen && !lightboxOpen) lenisRef.current?.start();
    }
  }

  menuToggleBtn?.addEventListener('click', () => setDrawerOpen(!drawerOpen));
  drawerCloseBtn?.addEventListener('click', () => setDrawerOpen(false));
  drawerBackdrop?.addEventListener('click', () => setDrawerOpen(false));
  document.querySelectorAll('[data-drawer-close], #drawer-play-btn').forEach((el) => {
    el.addEventListener('click', () => setDrawerOpen(false));
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawerOpen) setDrawerOpen(false);
  });

  // Subtle felt-piano notes — lazily imported only when the user hovers/focuses/opens the archive drawer
  let menuPianoLoaded = false;
  function ensureMenuPiano() {
    if (menuPianoLoaded || prefersReduced) return;
    menuPianoLoaded = true;
    import('/menu-piano.js?v=1')
      .then((mod) => {
        const engine = mod.createMenuPianoEngine({ prefersReduced });
        engine.attachDrawer(drawerEl, menuToggleBtn);
      })
      .catch(() => {});
  }
  menuToggleBtn?.addEventListener('pointerenter', ensureMenuPiano, { once: true, passive: true });
  menuToggleBtn?.addEventListener('focus', ensureMenuPiano, { once: true });
  menuToggleBtn?.addEventListener('click', ensureMenuPiano, { once: true });

  // Expose stage jump helper for Hamburger Drawer stage tabs + ?stage= deep links
  function jumpToCosmicStage(stageId, { immediate = false } = {}) {
    const targetP = getStageTargetProgress(stageId, experienceProfile);
    glitchEngine.trigger(0.75, 190);
    if (activeRoute !== 'home') {
      showRoute('home', { pushPath: '/', animate: false });
    }
    if (cosmicScrollTrigger) {
      const destY = cosmicScrollTrigger.start + (cosmicScrollTrigger.end - cosmicScrollTrigger.start) * targetP;
      if (immediate) {
        window.scrollTo(0, destY);
        cosmicStage.setProgress(targetP, { immediate: true });
      } else if (lenisRef.current) {
        lenisRef.current.scrollTo(destY, { duration: 1.0 });
      } else {
        window.scrollTo({ top: destY, behavior: 'smooth' });
      }
    } else {
      cosmicStage.setProgress(targetP, { immediate: true });
    }
  }

  cosmicStageBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setDrawerOpen(false);
      jumpToCosmicStage(btn.dataset.cosmicStage);
    });
  });

  let webglStageMod = null;
  let webglStagePromise = null;
  function loadWebglStageModule() {
    if (webglStageMod) return Promise.resolve(webglStageMod);
    if (!webglStagePromise) {
      webglStagePromise = import('/webgl-stage.js?v=33')
        .then((mod) => {
          webglStageMod = mod;
          return mod;
        })
        .catch(() => null);
    }
    return webglStagePromise;
  }

  let heroStageReal = null;
  let pendingHeroPlateIdx = null;
  function ensureHeroStage() {
    if (heroStageReal) return heroStageReal;
    if (webglStageMod) {
      heroStageReal = webglStageMod.createHeroArtworkStage(
        document.getElementById('hero-webgl-canvas'),
        HERO_PLATES.map((p) => p.src)
      );
      if (pendingHeroPlateIdx !== null) {
        heroStageReal.setPlate(pendingHeroPlateIdx);
        pendingHeroPlateIdx = null;
      }
      return heroStageReal;
    }
    loadWebglStageModule().then(() => {
      if (activeRoute === 'home' && !heroStageReal) ensureHeroStage();
    });
    return null;
  }
  const heroStage = {
    setPlate: (idx) => {
      const inst = ensureHeroStage();
      if (inst) inst.setPlate(idx);
      else pendingHeroPlateIdx = idx;
    },
    setParams: (params) => heroStageReal?.setParams(params),
    renderTick: (dt) => heroStageReal?.renderTick(dt),
    resize: () => heroStageReal?.resize?.(),
  };
  initHeroSwitcher(heroStage);

  let galleryOverlayReal = null;
  function ensureGalleryOverlay() {
    if (galleryOverlayReal) return galleryOverlayReal;
    if (webglStageMod) {
      galleryOverlayReal = webglStageMod.createGalleryWebGLOverlay(document.getElementById('webgl-stage'));
      galleryOverlayReal.registerDomPlanes(Array.from(document.querySelectorAll('[data-webgl-plane]')));
      galleryOverlayReal.syncDomBounds();
      return galleryOverlayReal;
    }
    loadWebglStageModule().then(() => {
      if ((activeRoute === 'home' || activeRoute === 'gallery') && !galleryOverlayReal) {
        ensureGalleryOverlay();
      } else if (galleryOverlayReal) {
        galleryOverlayReal.registerDomPlanes(Array.from(document.querySelectorAll('[data-webgl-plane]')));
        galleryOverlayReal.syncDomBounds();
      }
    });
    return null;
  }
  const galleryOverlay = {
    registerDomPlanes: (els) => galleryOverlayReal?.registerDomPlanes(els),
    syncDomBounds: () => galleryOverlayReal?.syncDomBounds(),
    setParams: (params) => galleryOverlayReal?.setParams(params),
    renderTick: (dt) => galleryOverlayReal?.renderTick(dt),
  };

  // Lazy Gallery FX engine — imported only when #exhibition approaches viewport or /gallery is opened
  let galleryFxReal = null;
  let galleryFxPromise = null;
  function ensureGalleryFx() {
    if (galleryFxReal) return galleryFxReal;
    if (!galleryFxPromise) {
      galleryFxPromise = import('/gallery-fx.js?v=30')
        .then((mod) => {
          galleryFxReal = mod.createGalleryFxEngine({ prefersReduced });
          galleryFxReal.attachAmbientBackdrop(document.getElementById('gallery-atmos-canvas'));
          galleryFxReal.registerCards(Array.from(document.querySelectorAll('.work-figure')));
          galleryFxReal.resize();
          return galleryFxReal;
        })
        .catch(() => null);
    }
    return null;
  }
  const galleryFx = {
    registerCards: (cards) => galleryFxReal?.registerCards?.(cards),
    setScrollVelocity: (v) => galleryFxReal?.setScrollVelocity?.(v),
    renderTick: (dt, opts) => galleryFxReal?.renderTick?.(dt, opts),
    resize: () => galleryFxReal?.resize?.(),
    triggerFilterSweep: () => galleryFxReal?.triggerFilterSweep?.(),
  };

  // Lazy Backdrop Collage engine — imported in idle time or when below-the-fold sections near viewport
  let backdropCollageReal = null;
  let backdropCollagePromise = null;
  function ensureBackdropCollage() {
    if (backdropCollageReal) return backdropCollageReal;
    if (!backdropCollagePromise) {
      backdropCollagePromise = import('/backdrop-collage.js?v=6')
        .then((mod) => {
          backdropCollageReal = mod.createBackdropCollageEngine({ prefersReduced });
          backdropCollageReal.mountAll();
          return backdropCollageReal;
        })
        .catch(() => null);
    }
    return null;
  }
  const backdropCollage = {
    refreshAll: () => backdropCollageReal?.refreshAll?.(),
    renderTick: (dt) => backdropCollageReal?.renderTick?.(dt),
  };

  const chromaticSliders = initChromaticRangeSliders({ prefersReduced });
  const scrollRail = initChromaticScrollRail({ lenisRef, prefersReduced });

  // Fluid Motion engine — loaded immediately after initial paint so magnetic/tilt/decode hovers work right away
  let fluidMotionReal = null;
  let fluidMotionPromise = null;
  function ensureFluidMotion() {
    if (fluidMotionReal) return fluidMotionReal;
    if (!fluidMotionPromise) {
      fluidMotionPromise = import('/fluid-motion.js?v=22')
        .then((mod) => {
          fluidMotionReal = mod.initFluidMotion({ prefersReduced });
          return fluidMotionReal;
        })
        .catch(() => null);
    }
    return null;
  }
  const fluidMotion = {
    syncFilterIndicator: (tab, immediate) => fluidMotionReal?.syncFilterIndicator?.(tab, immediate),
    refreshMagneticTargets: (root) => fluidMotionReal?.scan?.(root),
  };

  // Optical Sequence Reel: dynamically imported only for active device profile when scrolled near
  let reelReal = null;
  let reelCreateFn = null;
  let reelModulePromise = null;
  let pendingReelProgress = null;
  let pendingReelFrame = null;

  function ensureSequenceReel() {
    if (reelReal) return reelReal;
    const mountSync = () => {
      if (reelReal || !reelCreateFn) return reelReal;
      reelReal = reelCreateFn({
        canvas: document.getElementById('sequence-canvas'),
        sliderEl: document.getElementById('sequence-slider'),
        onFrameChange: () => chromaticSliders.syncById('sequence-slider', true),
      });
      if (pendingReelFrame !== null) {
        reelReal?.setFrame?.(pendingReelFrame);
        pendingReelFrame = null;
      } else if (pendingReelProgress !== null) {
        reelReal?.setProgress?.(pendingReelProgress);
        pendingReelProgress = null;
      }
      return reelReal;
    };
    if (reelCreateFn) return mountSync();
    if (!reelModulePromise) {
      const url = experienceProfile === 'mobile' ? '/sequence-reel-mobile.js?v=35' : '/sequence-reel.js?v=23';
      reelModulePromise = import(url)
        .then((mod) => {
          reelCreateFn = experienceProfile === 'mobile' ? mod.createMobileSequenceReel : mod.createSequenceReel;
          return mountSync();
        })
        .catch(() => null);
    }
    return null;
  }

  const reel = {
    setProgress: (p) => {
      const inst = ensureSequenceReel();
      if (inst) inst.setProgress?.(p);
      else pendingReelProgress = p;
    },
    setFrame: (f) => {
      const inst = ensureSequenceReel();
      if (inst) inst.setFrame?.(f);
      else pendingReelFrame = f;
    },
    renderTick: (dt) => reelReal?.renderTick?.(dt),
    resize: () => reelReal?.resize?.(),
  };

  const crtStudy = initCrtStudy();

  // Interactive 3D Card Dioramas (dynamically imported near viewport & auto-released far off-screen to keep boot fast & Cosmic GPU budget safe)
  const gameDioramaFrame = document.getElementById('game-diorama-frame');
  let gameDioramaCanvas = document.getElementById('game-diorama-canvas');
  const radioDioramaFrame = document.getElementById('radio-diorama-frame');
  let radioDioramaCanvas = document.getElementById('radio-deck-canvas');
  // Unified Three.js Post-Processing Pipeline Profile for the Dark Fireplace Radio Deck
  const RADIO_POSTFX_CONFIG = {
    filmGrain: 0.046,
    baseAberration: 0.0022,
    tuningAberrationPeak: 0.0165,
    aoBlendIntensity: 1.32,
    aoRadius: 0.44,
    aoDistanceExponent: 1.65,
    aoThickness: 1.15,
    aoScale: 1.28,
  };

  let gameDioramaReal = null;
  let gameDioramaCreateFn = null;
  let gameDioramaModPromise = null;
  let radioDeck3dReal = null;
  let radioDeck3dCreateFn = null;
  let radioDeck3dModPromise = null;
  let pendingGameSector = 'last-tower';
  let pendingRadioState = {
    freq: 90.2,
    isPowered: false,
    signalStrength: 0.95,
    tuningVelocity: 0,
    isTuning: false,
  };
  let lastObservedRadioFreq = pendingRadioState.freq;
  let radioTuningImpulse = 0;

  function mountGameDioramaSync() {
    if (gameDioramaReal || !gameDioramaCanvas || !gameDioramaCreateFn) return gameDioramaReal;
    const inst = gameDioramaCreateFn(gameDioramaCanvas, {
      prefersReduced,
      onInteract: () => gameDioramaFrame?.classList.add('is-interacted'),
    });
    if (inst?.getState?.().mounted) {
      gameDioramaReal = inst;
      gameDioramaFrame?.classList.add('has-webgl');
      gameDioramaReal.setSector(pendingGameSector, { immediate: true });
    }
    return gameDioramaReal;
  }

  function ensureGameDiorama() {
    if (gameDioramaReal || !gameDioramaCanvas) return gameDioramaReal;
    if (gameDioramaCreateFn) return mountGameDioramaSync();
    if (!gameDioramaModPromise) {
      gameDioramaModPromise = import('/game-diorama-3d.js?v=9')
        .then((mod) => {
          gameDioramaCreateFn = mod.createGameWorldDiorama;
          return mountGameDioramaSync();
        })
        .catch(() => null);
    }
    return null;
  }

  function mountRadioDeck3dSync() {
    if (radioDeck3dReal || !radioDioramaCanvas || !radioDeck3dCreateFn) return radioDeck3dReal;
    const inst = radioDeck3dCreateFn(radioDioramaCanvas, {
      prefersReduced,
      postFx: RADIO_POSTFX_CONFIG,
      onInteract: () => radioDioramaFrame?.classList.add('is-interacted'),
    });
    if (inst?.getState?.().mounted) {
      radioDeck3dReal = inst;
      radioDioramaFrame?.classList.add('has-webgl');
      radioDeck3dReal.setRadioState(pendingRadioState);
    }
    return radioDeck3dReal;
  }

  function ensureRadioDeck3d() {
    if (radioDeck3dReal || !radioDioramaCanvas) return radioDeck3dReal;
    if (radioDeck3dCreateFn) return mountRadioDeck3dSync();
    if (!radioDeck3dModPromise) {
      radioDeck3dModPromise = import('/radio-deck-3d.js?v=10')
        .then((mod) => {
          radioDeck3dCreateFn = mod.createRadioDeck3D;
          return mountRadioDeck3dSync();
        })
        .catch(() => null);
    }
    return null;
  }

  const audioEngine = createAudioEngine({
    onStateChange: (nextState) => {
      const freqShift = Math.abs((nextState.freq ?? lastObservedRadioFreq) - lastObservedRadioFreq);
      if (freqShift > 0.005) {
        radioTuningImpulse = Math.min(
          1,
          Math.max(radioTuningImpulse, Math.min(1, 0.38 + freqShift * 0.34 + (nextState.tuningVelocity || 0) * 0.55))
        );
        lastObservedRadioFreq = nextState.freq;
      } else if (nextState.isTuning) {
        radioTuningImpulse = Math.min(1, Math.max(radioTuningImpulse, 0.48));
      }
      pendingRadioState = nextState;
      radioDeck3dReal?.setRadioState(nextState);
    },
  });
  pendingRadioState = audioEngine.getRadioState();
  lastObservedRadioFreq = pendingRadioState.freq;

  // Wire 4-sector 3D camera switcher strip on dedicated /game page to the 3D diorama
  const gameDioramaCaption = document.getElementById('game-diorama-caption');
  const gameDioramaThumbs = Array.from(document.querySelectorAll('.game-diorama-thumb'));
  if (gameDioramaThumbs.length) {
    const selectGameSector = (btn) => {
      const nextSector = btn.dataset.sector || 'last-tower';
      const nextCaption = btn.dataset.caption || '';
      pendingGameSector = nextSector;
      if (activeRoute === 'game') {
        ensureGameDiorama()?.setSector(nextSector);
      }
      if (gameDioramaCaption && nextCaption) gameDioramaCaption.textContent = nextCaption;
      gameDioramaThumbs.forEach((t) => {
        const active = t === btn;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
    };
    gameDioramaThumbs.forEach((btn) => {
      btn.addEventListener('click', () => selectGameSector(btn));
    });
  }

  // Observe below-the-fold homepage sections to lazily hydrate images & homepage FX (3D dioramas live on /game & /radio)
  const exhibitionSectionEl = document.getElementById('exhibition');
  const sequenceSectionEl = document.getElementById('sequence');
  const crtStudySectionEl = document.getElementById('crt-study');
  const homeGameSectionEl = document.getElementById('game');
  const homeRadioSectionEl = document.getElementById('radio-teaser');
  let belowFoldObserversAttached = false;
  let exhibitionSystemsMounted = false;

  function mountExhibitionSystems() {
    if (exhibitionSystemsMounted) return;
    exhibitionSystemsMounted = true;
    hydrateImagesIn(exhibitionSectionEl);
    ensureFluidMotion();
    ensureGalleryFx();
    ensureBackdropCollage();
    ensureGalleryOverlay();
    galleryOverlay.registerDomPlanes(Array.from(document.querySelectorAll('[data-webgl-plane]')));
    galleryOverlay.syncDomBounds();
  }

  function attachBelowFoldObservers() {
    if (belowFoldObserversAttached) return;
    belowFoldObserversAttached = true;

    if (!('IntersectionObserver' in window)) {
      hydrateImagesIn(document.getElementById('view-home'));
      mountExhibitionSystems();
      return;
    }

    const dioramaObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === exhibitionSectionEl) {
            mountExhibitionSystems();
            dioramaObserver.unobserve(entry.target);
          } else if (entry.target === sequenceSectionEl) {
            ensureBackdropCollage();
            ensureSequenceReel();
            dioramaObserver.unobserve(entry.target);
          } else if (entry.target === crtStudySectionEl) {
            hydrateImagesIn(crtStudySectionEl);
            ensureBackdropCollage();
            dioramaObserver.unobserve(entry.target);
          } else if (entry.target === homeGameSectionEl) {
            hydrateImagesIn(homeGameSectionEl);
            dioramaObserver.unobserve(entry.target);
          } else if (entry.target === homeRadioSectionEl) {
            hydrateImagesIn(homeRadioSectionEl);
            ensureBackdropCollage();
            dioramaObserver.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '560px 0px' }
    );
    if (exhibitionSectionEl) dioramaObserver.observe(exhibitionSectionEl);
    if (sequenceSectionEl) dioramaObserver.observe(sequenceSectionEl);
    if (crtStudySectionEl) dioramaObserver.observe(crtStudySectionEl);
    if (homeGameSectionEl) dioramaObserver.observe(homeGameSectionEl);
    if (homeRadioSectionEl) dioramaObserver.observe(homeRadioSectionEl);
  }

  window.__siharuDioramas = {
    getGameState: () => gameDioramaReal?.getState?.() || { sectorId: pendingGameSector, mounted: false },
    getRadioState: () => radioDeck3dReal?.getState?.() || { ...pendingRadioState, mounted: false },
    getPostFxState: () => radioDeck3dReal?.getState?.()?.postFx || null,
    triggerTuningPulse: (strength = 0.92) => {
      radioTuningImpulse = Math.min(1, Math.max(0, Number(strength) || 0));
      if (activeRoute === 'radio') {
        ensureRadioDeck3d()?.renderTick?.(0.016, {
          audioEnergy: 0.25,
          tuningImpulse: radioTuningImpulse,
          tuningVelocity: radioTuningImpulse,
          forceRender: true,
        });
      }
      return radioDeck3dReal?.getState?.()?.postFx || null;
    },
    setGameSector: (id) => {
      pendingGameSector = id;
      if (activeRoute === 'game') {
        ensureGameDiorama()?.setSector(id);
      }
    },
  };

  const updateCursor = initCustomSvgCursor();
  const runShutter = createRouteShutter(prefersReduced, glitchEngine);
  initExhibitionLightbox(lenisRef);
  initGalleryFilters(galleryOverlay, galleryFx, fluidMotion, glitchEngine, prefersReduced);
  initPlayableGame(audioEngine, lenisRef, runShutter, () => {
    showRoute('game', { pushPath: '/game', animate: false });
  });

  let currentScrollY = window.scrollY || 0;
  let lastFrameScrollY = currentScrollY;

  function updateHeaderState(sy) {
    audioEngine.syncDockVisibility(activeRoute);
    if (activeRoute === 'novel') {
      dedicatedPages.updateNovelProgress(sy);
    }
    if (activeRoute !== 'home') {
      document.body.classList.add('is-header-visible');
      document.body.classList.add('is-scrolled');
      return;
    }
    const headerVisible = isPastCosmicTransition(sy);
    document.body.classList.toggle('is-header-visible', headerVisible);
    document.body.classList.toggle('is-scrolled', headerVisible);

    // Highlight active section inside the Archive Drawer as user scrolls through acts
    let activeSection = null;
    if (cosmicScrollTrigger && sy <= cosmicScrollTrigger.end + 40) {
      activeSection = prevCosmicProgress >= 0.93 ? 'hero' : 'cosmic-voyage';
    } else {
      const spySections = ['hero', 'exhibition', 'sequence', 'crt-study', 'game', 'radio-teaser'];
      const probeY = window.innerHeight * 0.38;
      for (const id of spySections) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= probeY && r.bottom > 100) {
          activeSection = id;
        }
      }
    }
    document.querySelectorAll('.drawer-nav-link').forEach((link) => {
      link.classList.toggle('is-current', link.dataset.nav === activeSection);
    });
  }

  function resolveRoute(pathname) {
    return resolveSpaRoute(pathname);
  }

  function showRoute(route, { pushPath = null, scrollTarget = null, animate = false } = {}) {
    const commit = () => {
      activeRoute = route;
      Object.entries(views).forEach(([key, el]) => {
        if (el) el.hidden = key !== route;
      });
      const webglStageEl = document.getElementById('webgl-stage');
      if (webglStageEl) {
        webglStageEl.style.display = route === 'home' || route === 'gallery' ? '' : 'none';
      }

      if (route === 'home') {
        ensureCosmicStage();
        if (prefersReduced) {
          hydrateLazyImg(document.getElementById('hero-fallback-img'));
        }
      } else {
        hydrateImagesIn(views[route]);
        if (route === 'gallery') {
          ensureGalleryOverlay();
          ensureGalleryFx();
          ensureFluidMotion();
        }
        if (route === 'radio') {
          ensureBackdropCollage();
          ensureFluidMotion();
          requestAnimationFrame(() => {
            if (activeRoute === 'radio') ensureRadioDeck3d();
          });
        }
        if (route === 'game') {
          ensureFluidMotion();
          requestAnimationFrame(() => {
            if (activeRoute === 'game') ensureGameDiorama();
          });
        }
        if (route === 'game' || route === 'novel' || route === 'transmissions' || route === 'about') {
          ensureDedicatedPagesHydrated()?.then?.(() => {
            fluidMotion.refreshMagneticTargets(views[route]);
          });
        }
      }

      if (route === 'gallery' && ensureGalleryGridHydrated()) {
        const registerGalleryNow = () => {
          const galleryCards = Array.from(document.querySelectorAll('#gallery-catalog-grid .work-figure'));
          galleryOverlay.registerDomPlanes(Array.from(document.querySelectorAll('[data-webgl-plane]')));
          galleryOverlay.syncDomBounds();
          galleryFx.registerCards(galleryCards);
          galleryFx.resize();
          fluidMotion.refreshMagneticTargets(views.gallery);
        };
        registerGalleryNow();
        webglStagePromise?.then?.(() => registerGalleryNow());
        galleryFxPromise?.then?.(() => registerGalleryNow());
        fluidMotionPromise?.then?.(() => fluidMotion.refreshMagneticTargets(views.gallery));
      }

      if (pushPath && window.location.pathname + window.location.hash !== pushPath) {
        window.history.pushState({ route }, '', pushPath);
      }

      updateRouteSeoMeta(route);

      document.querySelectorAll('.drawer-nav-link').forEach((link) => {
        link.classList.toggle('is-current', link.dataset.nav === route);
      });

      // Make sure newly visible plates are never stuck hidden on route switch
      const activeEl = views[route];
      if (activeEl) {
        activeEl.querySelectorAll('.work-media').forEach((m) => {
          if (route !== 'home') m.dataset.revealProgress = '1';
        });
        if (gsap) {
          const workTargets = activeEl.querySelectorAll('.work-figure, .work-media');
          if (workTargets.length) {
            gsap.set(workTargets, {
              opacity: 1,
              y: 0,
              clearProps: 'clipPath',
            });
          }
          if (route === 'gallery' && !prefersReduced) {
            const galleryUnits = activeEl.querySelectorAll('.gallery-title .split-unit');
            if (galleryUnits.length) {
              gsap.fromTo(
                galleryUnits,
                { yPercent: 105, opacity: 0 },
                { yPercent: 0, opacity: 1, duration: 0.78, stagger: 0.04, ease: 'expo.out' }
              );
            }
          }
          if (route === 'about') {
            const aboutUnits = activeEl.querySelectorAll('.about-title .split-unit');
            const aboutDossier = activeEl.querySelector('#about-dossier');
            const aboutCopyNodes = activeEl.querySelectorAll('.about-manifesto, .about-body, .about-colophon-meta');
            const aboutWorkItems = activeEl.querySelectorAll('.about-work-item');

            if (!prefersReduced && aboutUnits.length) {
              gsap.fromTo(
                aboutUnits,
                { yPercent: 105, opacity: 0 },
                { yPercent: 0, opacity: 1, duration: 0.78, stagger: 0.045, ease: 'expo.out' }
              );
            } else if (aboutUnits.length) {
              gsap.set(aboutUnits, { yPercent: 0, opacity: 1 });
            }

            if (aboutCopyNodes.length) {
              if (!prefersReduced) {
                gsap.fromTo(
                  aboutCopyNodes,
                  { opacity: 0, y: 16 },
                  { opacity: 1, y: 0, duration: 0.68, stagger: 0.07, delay: 0.08, ease: 'expo.out' }
                );
              } else {
                gsap.set(aboutCopyNodes, { opacity: 1, y: 0 });
              }
            }

            if (aboutDossier) {
              if (!prefersReduced) {
                gsap.fromTo(
                  aboutDossier,
                  { opacity: 0, y: 10 },
                  { opacity: 1, y: 0, duration: 0.46, ease: 'expo.out' }
                );
              } else {
                gsap.set(aboutDossier, { opacity: 1, y: 0 });
              }
            }

            if (aboutWorkItems.length && !prefersReduced) {
              gsap.fromTo(
                aboutWorkItems,
                { opacity: 0 },
                { opacity: 1, duration: 0.42, stagger: 0.06, delay: 0.06, ease: 'power2.out' }
              );
            }
          }
          if (route === 'game' || route === 'radio' || route === 'novel' || route === 'transmissions') {
            const pageUnits = activeEl.querySelectorAll('.about-title .split-unit');
            if (!prefersReduced && pageUnits.length) {
              gsap.fromTo(
                pageUnits,
                { yPercent: 105, opacity: 0 },
                { yPercent: 0, opacity: 1, duration: 0.72, stagger: 0.04, ease: 'expo.out' }
              );
            } else if (pageUnits.length) {
              gsap.set(pageUnits, { yPercent: 0, opacity: 1 });
            }
          }
        }
      }

      if (scrollTarget) {
        const targetEl = document.querySelector(scrollTarget);
        if (targetEl) {
          if (lenisRef.current) lenisRef.current.scrollTo(targetEl, { offset: -64, duration: 0.95 });
          else targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true });
        else window.scrollTo(0, 0);
        currentScrollY = 0;
        if (route === 'home') {
          prevCosmicProgress = 0;
        }
      }

      updateHeaderState(window.scrollY || 0);
      requestAnimationFrame(() => {
        if (route === 'home') {
          cosmicStage.resize?.();
          heroStage.resize?.();
          reel.resize?.();
        } else if (route === 'game') {
          gameDioramaReal?.resize?.();
        } else if (route === 'radio') {
          radioDeck3dReal?.resize?.();
        }
        audioEngine.resizeWave();
        galleryOverlay.syncDomBounds();
        galleryFx.resize();
        backdropCollage.refreshAll();
        if (route === 'gallery') {
          fluidMotion.syncFilterIndicator(null, true);
          galleryFx.triggerFilterSweep();
        }
        if (ScrollTrigger) ScrollTrigger.refresh();
        scrollRail.refresh();
      });
    };

    if (animate && route !== activeRoute) {
      runShutter(getRouteShutterLabel(route), commit);
    } else {
      commit();
    }
  }

  // Smooth SPA link handling (analog shutter on route change, continuous music!)
  document.addEventListener('click', (e) => {
    const routeLink = e.target.closest('[data-route]');
    if (routeLink) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
      e.preventDefault();
      const targetRoute = routeLink.dataset.route;
      showRoute(targetRoute, { pushPath: getRoutePushPath(targetRoute), animate: true });
      return;
    }

    const anchor = e.target.closest('a[href^="#"]');
    if (anchor) {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      e.preventDefault();
      if (id === '#top' || id === '#cosmic-voyage') {
        if (activeRoute !== 'home') {
          showRoute('home', { pushPath: '/', animate: true });
        } else if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { duration: 0.9 });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      if (id === '#hero' && cosmicScrollTrigger) {
        hydrateLazyImg(document.getElementById('hero-fallback-img'));
        ensureHeroStage();
        const heroDest = cosmicScrollTrigger.end;
        if (activeRoute !== 'home') {
          showRoute('home', { pushPath: '/#hero', animate: true });
          setTimeout(() => {
            if (lenisRef.current) lenisRef.current.scrollTo(heroDest, { duration: 0.9 });
            else window.scrollTo({ top: heroDest, behavior: 'smooth' });
          }, 120);
        } else if (lenisRef.current) {
          lenisRef.current.scrollTo(heroDest, { duration: 1.0 });
        } else {
          window.scrollTo({ top: heroDest, behavior: 'smooth' });
        }
        return;
      }
      if (activeRoute !== 'home') {
        showRoute('home', { pushPath: `/${id}`, scrollTarget: id, animate: true });
      } else {
        const target = document.querySelector(id);
        if (target) {
          if (lenisRef.current) lenisRef.current.scrollTo(target, { offset: -64, duration: 0.9 });
          else target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }
  });

  window.addEventListener('popstate', () => {
    showRoute(resolveRoute(window.location.pathname), {
      scrollTarget: window.location.hash || null,
    });
  });

  // Single-clock integration: Lenis dynamically loaded on desktop pointers (including narrow preview panes!)
  const isTouchScrollDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  if (!prefersReduced && !isTouchScrollDevice) {
    import('/vendor/lenis/lenis.mjs')
      .then(({ default: Lenis }) => {
        const lenis = new Lenis({
          lerp: 0.075,
          smoothWheel: true,
          wheelMultiplier: 0.92,
        });
        lenisRef.current = lenis;

        lenis.on('scroll', (e) => {
          currentScrollY = e.scroll ?? window.scrollY;
          updateHeaderState(currentScrollY);
          scrollRail.sync(currentScrollY);
          if (ScrollTrigger) ScrollTrigger.update();
        });
      })
      .catch(() => {});
  } else {
    window.addEventListener(
      'scroll',
      () => {
        currentScrollY = window.scrollY || 0;
        if (ScrollTrigger) ScrollTrigger.update();
        if (cosmicScrollTrigger && activeRoute === 'home') {
          const span = Math.max(1, cosmicScrollTrigger.end - cosmicScrollTrigger.start);
          const rawP = Math.max(0, Math.min(1, (currentScrollY - cosmicScrollTrigger.start) / span));
          const isHidden = cosmicVoyageSection?.style.visibility === 'hidden';
          const largeJump = Math.abs(rawP - prevCosmicProgress) > 0.14;
          if (rawP < 0.995 && (isHidden || largeJump)) {
            if (cosmicVoyageSection) {
              cosmicVoyageSection.style.visibility = 'visible';
              cosmicVoyageSection.style.pointerEvents = 'auto';
            }
            prevCosmicProgress = rawP;
            cosmicStage.setProgress(rawP, { immediate: true });
          } else if (rawP >= 0.998 && !isHidden) {
            prevCosmicProgress = 1;
            cosmicStage.setProgress(1, { immediate: true });
          }
        }
        updateHeaderState(currentScrollY);
        scrollRail.sync(currentScrollY);
      },
      { passive: true }
    );
  }

  let lastTime = performance.now();
  function unifiedFrame(timeSec) {
    const now = typeof timeSec === 'number' ? timeSec * 1000 : performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (lenisRef.current) {
      lenisRef.current.raf(now);
    }

    const heroEl = document.getElementById('hero');
    const heroRect = heroEl?.getBoundingClientRect();
    const heroH = Math.max(1, window.innerHeight);
    const heroScroll = heroRect ? Math.min(1, Math.max(0, -heroRect.top / heroH)) : 0;
    const audioEnergy = audioEngine.sampleEnergy(now);

    if (activeRoute === 'home') {
      const syNow = window.scrollY || currentScrollY || 0;
      const portalRect = cosmicHeroPortal?.getBoundingClientRect();
      const portalInView = !portalRect || (portalRect.bottom > -120 && portalRect.top < window.innerHeight + 120);
      if (portalInView) {
        // Never deadlock when scrolling rapidly down or back up: derive progress directly from scroll
        let scrollDerivedP = prevCosmicProgress;
        if (cosmicScrollTrigger) {
          const span = Math.max(1, cosmicScrollTrigger.end - cosmicScrollTrigger.start);
          scrollDerivedP = Math.max(0, Math.min(1, (syNow - cosmicScrollTrigger.start) / span));
        }
        const isHidden = cosmicVoyageSection?.style.visibility === 'hidden';
        const largeJump = Math.abs(scrollDerivedP - prevCosmicProgress) > 0.14;
        const shouldRenderCosmic =
          scrollDerivedP < 0.995 ||
          prevCosmicProgress < 0.995 ||
          !isHidden;
        if (shouldRenderCosmic) {
          if (scrollDerivedP < 0.995 && (isHidden || largeJump)) {
            if (cosmicVoyageSection) {
              cosmicVoyageSection.style.visibility = 'visible';
              cosmicVoyageSection.style.pointerEvents = 'auto';
            }
            prevCosmicProgress = scrollDerivedP;
            cosmicStage.setProgress(scrollDerivedP, { immediate: true });
            updateHeaderState(syNow);
          } else if (scrollDerivedP >= 0.998 && !isHidden) {
            prevCosmicProgress = 1;
            cosmicStage.setProgress(1, { immediate: true });
            updateHeaderState(syNow);
          } else {
            cosmicStage.renderTick(dt);
          }
        }
        if (scrollDerivedP >= 0.35 || prevCosmicProgress >= 0.35) {
          hydrateLazyImg(document.getElementById('hero-fallback-img'));
          ensureHeroStage();
        }
        heroStage.setParams({ scrollProgress: heroScroll, audioEnergy });
        heroStage.renderTick(dt);
      } else if (
        syNow > 120 &&
        portalRect &&
        portalRect.height > 0 &&
        cosmicVoyageSection &&
        cosmicVoyageSection.style.visibility !== 'hidden'
      ) {
        prevCosmicProgress = 1;
        cosmicStage.setProgress(1, { immediate: true });
        updateHeaderState(syNow);
      }
      if (!exhibitionSystemsMounted && exhibitionSectionEl) {
        const er = exhibitionSectionEl.getBoundingClientRect();
        if (er.bottom > -560 && er.top < window.innerHeight + 560) {
          mountExhibitionSystems();
        }
      }
      if (!reelReal && sequenceSectionEl) {
        const sr = sequenceSectionEl.getBoundingClientRect();
        if (sr.bottom > -560 && sr.top < window.innerHeight + 560) {
          ensureBackdropCollage();
          ensureSequenceReel();
        }
      }
      reel.renderTick?.(dt);
    } else if (activeRoute === 'game' && gameDioramaCanvas) {
      // Mount & render the 3D Mountain Relay diorama strictly on the dedicated /game page
      const gr = gameDioramaCanvas.getBoundingClientRect();
      if (gr.width > 0 && gr.height > 0 && gr.bottom > -200 && gr.top < window.innerHeight + 200) {
        ensureGameDiorama()?.renderTick(dt);
      }
    } else if (activeRoute === 'radio' && radioDioramaCanvas) {
      // Mount & render the 3D Fireplace Receiver Deck strictly on the dedicated /radio page
      if (radioTuningImpulse > 0.001) {
        radioTuningImpulse *= Math.exp(-3.4 * dt);
        if (radioTuningImpulse < 0.002) radioTuningImpulse = 0;
      }
      const rr = radioDioramaCanvas.getBoundingClientRect();
      if (rr.width > 0 && rr.height > 0 && rr.bottom > -200 && rr.top < window.innerHeight + 200) {
        const liveRadio = audioEngine.getRadioState();
        ensureRadioDeck3d()?.renderTick(dt, {
          audioEnergy,
          tuningImpulse: radioTuningImpulse,
          tuningVelocity: liveRadio.tuningVelocity || 0,
        });
      }
    }

    const scrollVelPx = (currentScrollY - lastFrameScrollY) / dt;
    lastFrameScrollY = currentScrollY;
    const scrollVelNorm = Math.max(-1, Math.min(1, scrollVelPx / 1600));

    if (activeRoute === 'home' || activeRoute === 'gallery') {
      galleryFx.setScrollVelocity(scrollVelPx);
      galleryFx.renderTick(dt, { audioEnergy });

      galleryOverlay.setParams({ scrollY: currentScrollY, audioEnergy, scrollVel: scrollVelNorm });
      galleryOverlay.renderTick(dt);
    }

    backdropCollage.renderTick(dt);
    updateCursor?.();
  }

  if (gsap) {
    gsap.ticker.add(unifiedFrame);
    gsap.ticker.lagSmoothing(0);
  } else {
    const loop = () => {
      unifiedFrame(performance.now() / 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // Initial route resolution
  const cleanInitialPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  const initialRoute = resolveRoute(cleanInitialPath);
  const initialTarget = initialRoute === 'home' && window.location.hash ? window.location.hash : null;
  showRoute(initialRoute, {
    scrollTarget: initialTarget,
  });

  // Warm up fluid hover physics immediately after first paint; keep ambient backdrop collage idle-deferred
  requestAnimationFrame(() => {
    window.setTimeout(() => ensureFluidMotion(), 140);
  });
  const scheduleDeferredWarmup = () => {
    ensureBackdropCollage();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.setTimeout(() => window.requestIdleCallback(scheduleDeferredWarmup, { timeout: 2200 }), 1000);
  } else {
    window.setTimeout(scheduleDeferredWarmup, 1200);
  }
  // Safety net: quietly hydrate remaining home images after idle so nested preview iframes never show blank frames
  window.setTimeout(() => {
    if (activeRoute === 'home') {
      hydrateImagesIn(document.getElementById('view-home'));
    }
  }, 3200);

  // GSAP Scroll choreography — individual reveal animation per plate
  if (gsap && ScrollTrigger) {
    const mm = gsap.matchMedia();

    const REVEAL_PRESETS = {
      'curtain-up': {
        mediaFrom: { clipPath: 'inset(100% 0% 0% 0%)' },
        mediaTo: { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'expo.out' },
        imgFrom: { scale: 1.14 },
        imgTo: { scale: 1, duration: 1.25, ease: 'expo.out' },
      },
      'curtain-down': {
        mediaFrom: { clipPath: 'inset(0% 0% 100% 0%)' },
        mediaTo: { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'expo.out' },
        imgFrom: { scale: 1.12, yPercent: -5 },
        imgTo: { scale: 1, yPercent: 0, duration: 1.2, ease: 'expo.out' },
      },
      'curtain-right': {
        mediaFrom: { clipPath: 'inset(0% 100% 0% 0%)' },
        mediaTo: { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.0, ease: 'expo.out' },
        imgFrom: { scale: 1.1, xPercent: -4 },
        imgTo: { scale: 1, xPercent: 0, duration: 1.15, ease: 'expo.out' },
      },
      'iris-expand': {
        mediaFrom: { clipPath: 'inset(16% 16% 16% 16%)', opacity: 0 },
        mediaTo: { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 1.1, ease: 'expo.out' },
        imgFrom: { scale: 1.16 },
        imgTo: { scale: 1, duration: 1.3, ease: 'expo.out' },
      },
      'split-horiz': {
        mediaFrom: { clipPath: 'inset(0% 48% 0% 48%)' },
        mediaTo: { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'expo.out' },
        imgFrom: { scale: 1.12 },
        imgTo: { scale: 1, duration: 1.15, ease: 'expo.out' },
      },
      'parallax-rise': {
        mediaFrom: { y: 54, opacity: 0 },
        mediaTo: { y: 0, opacity: 1, duration: 1.0, ease: 'expo.out' },
        imgFrom: { scale: 1.08 },
        imgTo: { scale: 1, duration: 1.15, ease: 'expo.out' },
      },
    };

    // Core pinned scroll choreography (Cosmic Powers-of-Ten -> Sol System -> Earth -> Hero, Optical Sequence, CRT Study)
    // Always mounted regardless of OS reduced-motion setting so Windows Battery Saver / Animation-Off never skips the cosmic journey!
    const mountCoreScrollChoreography = () => {
      const isCompactScroll = experienceProfile === 'mobile' || window.innerWidth <= 768;
      const cosmicPinTarget = cosmicHeroPortal || document.getElementById('cosmic-stage');
      if (cosmicPinTarget) {
        cosmicScrollTrigger = ScrollTrigger.create({
          trigger: cosmicPinTarget,
          start: 'top top',
          end: isCompactScroll ? '+=1950' : '+=4100',
          pin: true,
          scrub: prefersReduced ? true : (isCompactScroll ? 0.35 : 0.65),
          onUpdate: (self) => {
            if (!prefersReduced && shouldTriggerBoundaryGlitch(prevCosmicProgress, self.progress, experienceProfile)) {
              glitchEngine.trigger(0.82, 210);
              scrollRail.triggerGlitch(0.85, 220);
            }
            const wasHidden = cosmicVoyageSection?.style.visibility === 'hidden';
            const largeJump = Math.abs(self.progress - prevCosmicProgress) > 0.14;
            prevCosmicProgress = self.progress;
            if ((wasHidden || largeJump) && self.progress < 0.995 && cosmicVoyageSection) {
              cosmicVoyageSection.style.visibility = 'visible';
              cosmicVoyageSection.style.pointerEvents = 'auto';
              cosmicStage.setProgress(self.progress, { immediate: true });
            } else if (self.progress >= 0.998 && !wasHidden) {
              cosmicStage.setProgress(1, { immediate: true });
            } else {
              cosmicStage.setProgress(self.progress);
            }
            updateHeaderState(window.scrollY || 0);
          },
        });
      }

      const seqStage = document.getElementById('sequence-stage');
      if (seqStage) {
        ScrollTrigger.create({
          trigger: seqStage,
          start: 'top top',
          end: isCompactScroll ? '+=460' : '+=950',
          pin: !isCompactScroll,
          scrub: prefersReduced ? true : 0.45,
          onUpdate: (self) => reel.setProgress(self.progress),
        });
      }

      const crtSection = document.getElementById('crt-study');
      if (crtSection && crtStudy) {
        ScrollTrigger.create({
          trigger: crtSection,
          start: 'top 65%',
          end: 'bottom 35%',
          onUpdate: (self) => crtStudy.onScrollProgress(self.progress),
        });
      }

      ScrollTrigger.addEventListener('refresh', () => {
        galleryOverlay.syncDomBounds();
        scrollRail.refresh();
      });
      ScrollTrigger.refresh();
      scrollRail.refresh();
      updateHeaderState(window.scrollY || 0);
      // Attach below-the-fold lazy image & diorama observers AFTER cosmic pinning pushes lower sections down
      attachBelowFoldObservers();

      // Deep-link support (?stage=cygnus|warp|sol|earth)
      const stageParam = new URLSearchParams(window.location.search).get('stage');
      if (stageParam && initialRoute === 'home') {
        requestAnimationFrame(() => jumpToCosmicStage(stageParam, { immediate: true }));
      }
    };

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heroUnits = document.querySelectorAll('.hero-title .split-unit, .gallery-title .split-unit');
      if (heroUnits.length) {
        gsap.fromTo(
          heroUnits,
          { yPercent: 108, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.85, stagger: 0.04, ease: 'expo.out' }
        );
      }

      // Wire masked typography reveal on every section heading as it enters view
      document.querySelectorAll('[data-scroll-reveal]').forEach((heading) => {
        const units = heading.querySelectorAll('.split-unit');
        if (!units.length) return;
        gsap.fromTo(
          units,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.72,
            stagger: 0.035,
            ease: 'expo.out',
            scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
          }
        );
      });

      // Subtle section centerpiece entrances (CRT frame, Game shell, Audio track rows)
      const crtFrameEl = document.getElementById('crt-sculpture-frame');
      if (crtFrameEl) {
        gsap.fromTo(
          crtFrameEl,
          { opacity: 0, y: 32 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'expo.out',
            scrollTrigger: { trigger: crtFrameEl, start: 'top 88%', once: true },
          }
        );
      }

      const gameTeaserEl = document.getElementById('game-home-teaser');
      if (gameTeaserEl) {
        gsap.fromTo(
          gameTeaserEl,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'expo.out',
            scrollTrigger: { trigger: gameTeaserEl, start: 'top 90%', once: true },
          }
        );
      }

      const radioChassisEl = document.getElementById('radio-chassis');
      if (radioChassisEl) {
        gsap.fromTo(
          radioChassisEl,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'expo.out',
            scrollTrigger: { trigger: radioChassisEl, start: 'top 90%', once: true },
          }
        );
        const presetRows = radioChassisEl.querySelectorAll('.track-row');
        if (presetRows.length) {
          gsap.fromTo(
            presetRows,
            { opacity: 0, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.56,
              stagger: 0.06,
              ease: 'expo.out',
              scrollTrigger: { trigger: radioChassisEl, start: 'top 86%', once: true },
            }
          );
        }
      }

      // Bind bespoke individual reveal per artwork figure on homepage & WebGL revealProgress sync
      document.querySelectorAll('#home-exhibition-grid .work-figure').forEach((fig) => {
        const media = fig.querySelector('.work-media');
        const img = fig.querySelector('.work-img');
        const preset = REVEAL_PRESETS[fig.dataset.reveal] || REVEAL_PRESETS['curtain-up'];
        if (!media) return;

        media.dataset.revealProgress = '0';

        gsap.fromTo(media, preset.mediaFrom, {
          ...preset.mediaTo,
          scrollTrigger: { trigger: fig, start: 'top 90%', once: true },
          onUpdate: function () {
            media.dataset.revealProgress = this.progress().toFixed(3);
          },
          onComplete: () => {
            media.dataset.revealProgress = '1';
            gsap.set(media, { clearProps: 'clipPath' });
            galleryOverlay.syncDomBounds();
          },
        });

        if (img) {
          gsap.fromTo(img, preset.imgFrom, {
            ...preset.imgTo,
            scrollTrigger: { trigger: fig, start: 'top 90%', once: true },
          });
        }
      });

      mountCoreScrollChoreography();
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      document.querySelectorAll('#home-exhibition-grid .work-media').forEach((m) => {
        m.dataset.revealProgress = '1';
      });
      gsap.set('.split-unit, .work-figure, .work-media', {
        opacity: 1,
        y: 0,
        yPercent: 0,
        clearProps: 'transform,clipPath',
      });
      mountCoreScrollChoreography();
      galleryOverlay.syncDomBounds();
    });
  } else {
    attachBelowFoldObservers();
  }

  // Expose controlled test hook for direct cosmic stage, demoscene & slider verification
  window.__siharuCosmic = {
    setStage: (id) => jumpToCosmicStage(id, { immediate: true }),
    setProgress: (p) => cosmicStage.setProgress(p, { immediate: true }),
    setReelFrame: (f) => reel.setFrame?.(f),
    triggerGlitch: () => {
      glitchEngine.trigger(0.9, 260);
      scrollRail.triggerGlitch(0.9, 280);
    },
    triggerSliderGlitch: () => {
      chromaticSliders.glitchAll(0.88, 380);
      scrollRail.triggerGlitch(0.88, 380);
    },
    getProfile: () => experienceProfile,
    getInfo: () => cosmicStage.getStageInfo(),
    getDebugStats: () => cosmicStageReal?.getDebugStats?.() || null,
    isContextLost: () => Boolean(cosmicStageReal?.isContextLost?.()),
  };

  // Subtle orbital specular sheen tracking across armored carbon-titanium UI panels
  const finePointerMq = window.matchMedia?.('(pointer: fine)');
  if (finePointerMq?.matches) {
    const ORBITAL_PANEL_SELECTOR =
      '.radio-chassis, .radio-teaser-card, .game-teaser-card, .game-stage-shell, .game-panel, .about-dossier, .archive-drawer, .mini-fm-dock, .cosmic-corner-hud, .cosmic-dock-body, .sequence-canvas-shell';
    let pendingPanel = null;
    let pendingClientX = 0;
    let pendingClientY = 0;
    let sheenRaf = 0;

    const flushPanelSheen = () => {
      sheenRaf = 0;
      if (!pendingPanel || !pendingPanel.isConnected) return;
      const rect = pendingPanel.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const xPct = Math.max(0, Math.min(100, ((pendingClientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((pendingClientY - rect.top) / rect.height) * 100));
      pendingPanel.style.setProperty('--ui-light-x', `${xPct.toFixed(1)}%`);
      pendingPanel.style.setProperty('--ui-light-y', `${yPct.toFixed(1)}%`);
    };

    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        const target = e.target instanceof Element ? e.target.closest(ORBITAL_PANEL_SELECTOR) : null;
        if (!target) return;
        pendingPanel = target;
        pendingClientX = e.clientX;
        pendingClientY = e.clientY;
        if (!sheenRaf) {
          sheenRaf = requestAnimationFrame(flushPanelSheen);
        }
      },
      { passive: true }
    );
  }

  window.addEventListener('load', () => {
    galleryOverlay.syncDomBounds();
    galleryFx.resize();
    backdropCollage.refreshAll();
    updateHeaderState(window.scrollY || 0);
    if (ScrollTrigger) ScrollTrigger.refresh();
    scrollRail.refresh();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootStudioEngine, { once: true });
} else {
  bootStudioEngine();
}
