import Lenis from '/vendor/lenis/lenis.mjs';
import { createStudioWebGL } from '/webgl-stage.js';
import { createSequenceReel } from '/sequence-reel.js';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;

if (gsap && ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
}

const TRACKS = [
  { title: 'Another Sky Lament', src: '/audio/Another_Sky_WWIII_Lament.mp3' },
  { title: 'Obsedia no Kage', src: '/audio/Obsedia_no_Kage.mp3' },
  { title: 'Abo ang Kalibutan', src: '/audio/Abo_ang_Kalibutan.mp3' },
  { title: 'Echoes of a Family', src: '/audio/Echoes of a family.mp3' },
];

// ── 1. CSS ODOMETER PRELOADER (#preloader -> html.is-ready) ──────────
function runOdometerPreloader(onComplete) {
  const preloader = document.getElementById('preloader');
  if (!preloader) {
    document.documentElement.classList.add('is-ready');
    onComplete?.();
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cols = [
    document.getElementById('odo-hundreds'),
    document.getElementById('odo-tens'),
    document.getElementById('odo-ones'),
  ];

  const setDigits = (val) => {
    const str = String(Math.min(100, Math.max(0, Math.round(val)))).padStart(3, '0');
    cols.forEach((col, i) => {
      if (!col) return;
      const d = Number(str[i]);
      col.style.transform = `translate3d(0, -${d * 1.05}em, 0)`;
    });
  };

  if (prefersReduced || sessionStorage.getItem('siharu_seen_loader') === '1') {
    setDigits(100);
    document.documentElement.classList.add('is-ready');
    onComplete?.();
    return;
  }

  const counter = { v: 0 };
  const finish = () => {
    sessionStorage.setItem('siharu_seen_loader', '1');
    document.documentElement.classList.add('is-ready');
    onComplete?.();
  };

  if (gsap) {
    gsap.to(counter, {
      v: 100,
      duration: 0.95,
      ease: 'power3.inOut',
      onUpdate: () => setDigits(counter.v),
      onComplete: () => window.setTimeout(finish, 140),
    });
  } else {
    setDigits(100);
    finish();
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

// ── 3. WEB AUDIO REACTIVE ENGINE (FEEDS BASS ENERGY TO WEBGL) ────────
function createAudioEngine() {
  const soundBtn = document.getElementById('sound-toggle');
  const soundText = document.getElementById('sound-label');
  const bars = Array.from(document.querySelectorAll('.sound-bar'));
  const trackRows = Array.from(document.querySelectorAll('.track-row'));

  const audio = new Audio();
  audio.preload = 'none';
  audio.crossOrigin = 'anonymous';
  audio.volume = 0.55;

  let ctx = null;
  let analyser = null;
  let freqData = null;
  let activeIndex = 0;
  let playing = false;

  function ensureGraph() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      const src = ctx.createMediaElementSource(audio);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      src.connect(analyser);
      analyser.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }

  function syncUI() {
    if (soundBtn) {
      soundBtn.classList.toggle('is-playing', playing);
      soundBtn.setAttribute('aria-pressed', String(playing));
    }
    if (soundText) {
      soundText.textContent = playing ? 'Sound On' : 'Sound';
    }
    trackRows.forEach((row, idx) => {
      const isCurrent = idx === activeIndex;
      row.classList.toggle('is-active', isCurrent && playing);
      const stateEl = row.querySelector('.track-state');
      if (stateEl) {
        stateEl.textContent = isCurrent && playing ? 'Playing' : 'Play';
      }
    });
  }

  async function playTrack(idx) {
    activeIndex = (idx + TRACKS.length) % TRACKS.length;
    if (!audio.src.endsWith(encodeURI(TRACKS[activeIndex].src))) {
      audio.src = TRACKS[activeIndex].src;
    }
    ensureGraph();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    try {
      await audio.play();
      playing = true;
    } catch {
      playing = false;
    }
    syncUI();
  }

  function pause() {
    audio.pause();
    playing = false;
    syncUI();
  }

  soundBtn?.addEventListener('click', () => {
    if (playing) pause();
    else playTrack(activeIndex);
  });

  trackRows.forEach((row, idx) => {
    row.addEventListener('click', () => {
      if (playing && idx === activeIndex) pause();
      else playTrack(idx);
    });
  });

  audio.addEventListener('ended', () => playTrack(activeIndex + 1));

  function sampleEnergy(now) {
    if (!playing) {
      bars.forEach((b) => (b.style.height = '3px'));
      return 0;
    }
    let energy = 0;
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < 12; i++) sum += freqData[i];
      energy = sum / (12 * 255);
    } else {
      energy = 0.25 + Math.abs(Math.sin(now * 0.004)) * 0.3;
    }
    bars.forEach((b, i) => {
      const level = 3 + Math.min(9, energy * 12 + Math.abs(Math.sin(now * 0.009 + i * 1.4)) * 4);
      b.style.height = `${level.toFixed(1)}px`;
    });
    return energy;
  }

  syncUI();
  return { sampleEnergy };
}

// ── 4. INLINE SVG CUSTOM CURSOR & MAGNETICS ──────────────────────────
function initCustomSvgCursor() {
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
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

  document.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('pointerenter', () => document.body.classList.add('cursor-hover-link'));
    el.addEventListener('pointerleave', () => document.body.classList.remove('cursor-hover-link'));
  });

  document.querySelectorAll('[data-cursor]').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      if (label) label.textContent = el.dataset.cursor || 'View';
      document.body.classList.add('cursor-hover-media');
    });
    el.addEventListener('pointerleave', () => {
      document.body.classList.remove('cursor-hover-media');
    });
  });

  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.2;
      const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.2;
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });

  return function updateCursor() {
    if (!ready) return;
    cx += (mx - cx) * 0.16;
    cy += (my - cy) * 0.16;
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

  const getVisibleItems = () =>
    Array.from(document.querySelectorAll('.work-figure')).filter(
      (el) => !el.classList.contains('is-hidden')
    );

  if (!modal || !frame) return;

  let activeEl = null;
  let animating = false;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fill(el) {
    activeEl = el;
    const img = el.querySelector('img');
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
      duration: 0.58,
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
      duration: 0.48,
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
  }

  document.querySelectorAll('.work-figure').forEach((fig) => {
    fig.addEventListener('click', () => open(fig));
    fig.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(fig);
      }
    });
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

// ── 6. GALLERY CATEGORY FILTER TABS ──────────────────────────────────
function initGalleryFilters(stage) {
  const tabs = Array.from(document.querySelectorAll('.filter-tab'));
  const items = Array.from(document.querySelectorAll('.work-figure[data-category]'));
  if (!tabs.length || !items.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.dataset.filter || 'all';
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
      items.forEach((item) => {
        const match = filter === 'all' || item.dataset.category === filter;
        item.classList.toggle('is-hidden', !match);
      });
      requestAnimationFrame(() => {
        stage.syncDomBounds();
        if (ScrollTrigger) ScrollTrigger.refresh();
      });
    });
  });
}

// ── 7. MASTER SINGLE-CLOCK BOOTSTRAP ─────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  splitMaskedTypography();

  const pageType = document.body.dataset.page || 'home';
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mount single persistent WebGL stage behind DOM
  const stage = createStudioWebGL(document.getElementById('webgl-stage'), {
    showArtifact: pageType === 'home',
    bridgeDomPlanes: true,
  });

  // Register DOM artwork figures onto perspective-calibrated WebGL shader planes
  const webglMediaSlots = Array.from(document.querySelectorAll('[data-webgl-plane]'));
  stage.registerDomPlanes(webglMediaSlots);

  // Initialize 120-frame optical flipbook (homepage)
  const reel = createSequenceReel({
    canvas: document.getElementById('sequence-canvas'),
    titleEl: document.getElementById('sequence-reel-title'),
    descEl: document.getElementById('sequence-reel-desc'),
    counterEl: document.getElementById('sequence-frame-readout'),
    sliderEl: document.getElementById('sequence-slider'),
  });

  const audioEngine = createAudioEngine();
  const updateCursor = initCustomSvgCursor();
  const lenisRef = { current: null };
  initExhibitionLightbox(lenisRef);
  initGalleryFilters(stage);

  let currentScrollY = window.scrollY || 0;
  let currentVelocity = 0;

  // Single-clock integration: Lenis + GSAP ScrollTrigger + Three.js share ONE ticker
  if (!prefersReduced) {
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', (e) => {
      currentScrollY = e.scroll ?? window.scrollY;
      currentVelocity = e.velocity ?? 0;
      if (ScrollTrigger) ScrollTrigger.update();
    });

    // Smooth anchor scrolling via Lenis
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: 0, duration: 1.2 });
      });
    });
  } else {
    window.addEventListener(
      'scroll',
      () => {
        currentScrollY = window.scrollY || 0;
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

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollProgress = Math.min(1, Math.max(0, currentScrollY / maxScroll));
    const audioEnergy = audioEngine.sampleEnergy(now);

    stage.setParams({
      scrollY: currentScrollY,
      scrollProgress,
      velocity: currentVelocity,
      audioEnergy,
    });
    stage.renderTick(dt);
    updateCursor?.();
    currentVelocity *= 0.9;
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

  // ── GSAP.MATCHMEDIA() ACCESSIBILITY & CHOREOGRAPHY ─────────────────
  const setLightTheme = (isLight) => {
    document.body.classList.toggle('is-white-bg', isLight);
    stage.setParams({ lightMixTarget: isLight ? 1 : 0 });
  };

  // Gallery starts in crisp archival bone-white editorial posture
  if (pageType === 'gallery') {
    setLightTheme(true);
  }

  function setupScrollChoreography() {
    if (!gsap || !ScrollTrigger) return;
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Hero masked headline reveal
      const openingUnits = document.querySelectorAll('.opening-title .split-unit');
      if (openingUnits.length) {
        gsap.fromTo(
          openingUnits,
          { yPercent: 112, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.95, stagger: 0.04, ease: 'expo.out' }
        );
      }

      // Section split headings
      document.querySelectorAll('[data-scroll-reveal] .split-unit').forEach((unit) => {
        const parent = unit.closest('[data-scroll-reveal]');
        if (!parent || parent.dataset.bound === '1') return;
        parent.dataset.bound = '1';
        gsap.from(parent.querySelectorAll('.split-unit'), {
          yPercent: 112,
          opacity: 0,
          duration: 0.85,
          stagger: 0.03,
          ease: 'expo.out',
          scrollTrigger: { trigger: parent, start: 'top 86%', once: true },
        });
      });

      // ScrollTrigger.batch() for exhibition plates (minimal observer overhead)
      const figures = document.querySelectorAll('.work-figure');
      if (figures.length) {
        gsap.set(figures, { y: 36, opacity: 0 });
        ScrollTrigger.batch(figures, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              opacity: 1,
              duration: 0.85,
              stagger: 0.08,
              ease: 'expo.out',
              onComplete: () => stage.syncDomBounds(),
            });
          },
        });
      }

      if (pageType === 'home') {
        const artifactAngleEl = document.getElementById('spatial-angle');

        // Light surface inversion across Manifesto & Chronology (Lusion body.is-white-bg)
        ScrollTrigger.create({
          trigger: '#manifesto',
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => setLightTheme(true),
          onEnterBack: () => setLightTheme(true),
          onLeave: () => setLightTheme(false),
          onLeaveBack: () => setLightTheme(false),
          onUpdate: (self) => {
            stage.setParams({
              artifactProgress: self.progress,
              artifactXOffset: 0.24,
              artifactOpacity: 1,
            });
            if (artifactAngleEl) {
              artifactAngleEl.textContent = `${Math.round(self.progress * 360)}°`;
            }
          },
        });

        // SINGLE pinned 100svh Optical Sequence Scrubber (scrub: 0.6 smoothing)
        const seqTrigger = ScrollTrigger.create({
          trigger: '#sequence-stage',
          start: 'top top',
          end: '+=2000',
          pin: true,
          scrub: 0.6,
          onEnter: () => stage.setParams({ artifactOpacity: 0 }),
          onEnterBack: () => stage.setParams({ artifactOpacity: 0 }),
          onLeaveBack: () => stage.setParams({ artifactOpacity: 1 }),
          onUpdate: (self) => {
            reel.setProgress(self.progress);
          },
        });

        // Light surface inversion across Exhibition Gallery
        ScrollTrigger.create({
          trigger: '#exhibition',
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => {
            setLightTheme(true);
            stage.setParams({ artifactOpacity: 0 });
            stage.syncDomBounds();
          },
          onEnterBack: () => {
            setLightTheme(true);
            stage.setParams({ artifactOpacity: 0 });
            stage.syncDomBounds();
          },
          onLeave: () => {
            setLightTheme(false);
            stage.setParams({ artifactOpacity: 0.85, artifactXOffset: 0.26, artifactProgress: 0.15 });
          },
          onLeaveBack: () => setLightTheme(false),
        });

        // Keep WebGL plane coordinates synced after pin-spacer sizing
        if (seqTrigger) {
          ScrollTrigger.addEventListener('refresh', () => stage.syncDomBounds());
          ScrollTrigger.refresh();
        }
      }
    });

    // Explicit visible resting states for reduced-motion accessibility (never stranded at opacity: 0)
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set('.split-unit, .work-figure', { opacity: 1, y: 0, yPercent: 0, clearProps: 'transform' });
      stage.syncDomBounds();
    });
  }

  runOdometerPreloader(() => {
    setupScrollChoreography();
    window.setTimeout(() => stage.syncDomBounds(), 250);
  });

  window.addEventListener('load', () => {
    stage.syncDomBounds();
    if (ScrollTrigger) ScrollTrigger.refresh();
  });
});
