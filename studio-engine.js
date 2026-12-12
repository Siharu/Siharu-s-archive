import Lenis from '/vendor/lenis/lenis.mjs';
import { createHeroArtworkStage, createGalleryWebGLOverlay } from '/webgl-stage.js?v=2';
import { createSequenceReel } from '/sequence-reel.js?v=2';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;

if (gsap && ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
}

const HERO_PLATES = [
  { title: 'Last Tower', src: '/images/lasttower.png' },
  { title: 'Dawning Sunset', src: '/images/Dawning%20sunset.png' },
  { title: 'Murmuration', src: '/images/Murmuration.png' },
  { title: 'Everlasting Paradise', src: '/images/ever%20lasting%20paradise%202.png' },
];

const TRACKS = [
  { title: 'Another Sky Lament', src: '/audio/Another_Sky_WWIII_Lament.mp3' },
  { title: 'Obsedia no Kage', src: '/audio/Obsedia_no_Kage.mp3' },
  { title: 'Abo ang Kalibutan', src: '/audio/Abo_ang_Kalibutan.mp3' },
  { title: 'Echoes of a Family', src: '/audio/Echoes%20of%20a%20family.mp3' },
];

// ── 1. MASKED WORD SPLIT UTILITY ─────────────────────────────────────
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

// ── 2. WEB AUDIO + REAL-TIME WAVEFORM HORIZON CANVAS ─────────────────
function createAudioEngine() {
  const soundBtn = document.getElementById('sound-toggle');
  const soundText = document.getElementById('sound-label');
  const bars = Array.from(document.querySelectorAll('.sound-bar'));
  const trackRows = Array.from(document.querySelectorAll('.track-row'));
  const waveCanvas = document.getElementById('audio-wave-canvas');
  const waveCtx = waveCanvas ? waveCanvas.getContext('2d') : null;

  const audio = new Audio();
  audio.preload = 'none';
  audio.crossOrigin = 'anonymous';
  audio.volume = 0.55;

  let ctx = null;
  let analyser = null;
  let timeData = null;
  let freqData = null;
  let activeIndex = 0;
  let playing = false;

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
      const src = ctx.createMediaElementSource(audio);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      timeData = new Uint8Array(analyser.frequencyBinCount);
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
    if (!audio.src.endsWith(TRACKS[activeIndex].src)) {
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

  function drawWaveform(now, energy) {
    if (!waveCtx || !waveCanvas) return;
    const w = waveCanvas.width;
    const h = waveCanvas.height;
    if (!w || !h) return;

    waveCtx.clearRect(0, 0, w, h);
    const midY = h * 0.5;

    // Subtle baseline
    waveCtx.strokeStyle = 'rgba(243, 241, 236, 0.14)';
    waveCtx.lineWidth = 1;
    waveCtx.beginPath();
    waveCtx.moveTo(0, midY);
    waveCtx.lineTo(w, midY);
    waveCtx.stroke();

    // Active audio horizon line
    waveCtx.strokeStyle = playing ? '#c8332b' : 'rgba(243, 241, 236, 0.42)';
    waveCtx.lineWidth = Math.max(1.5, w / 680);
    waveCtx.beginPath();

    const samples = 96;
    if (playing && analyser && timeData) {
      analyser.getByteTimeDomainData(timeData);
      for (let i = 0; i <= samples; i++) {
        const x = (i / samples) * w;
        const idx = Math.floor((i / samples) * (timeData.length - 1));
        const v = (timeData[idx] - 128) / 128;
        const env = Math.sin((i / samples) * Math.PI);
        const y = midY + v * (h * 0.42) * env;
        if (i === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
      }
    } else {
      const t = now * 0.0014;
      const amp = playing ? h * (0.14 + energy * 0.22) : h * 0.08;
      for (let i = 0; i <= samples; i++) {
        const x = (i / samples) * w;
        const u = i / samples;
        const env = Math.sin(u * Math.PI);
        const y = midY + (Math.sin(u * 14 + t) * 0.6 + Math.sin(u * 29 - t * 1.5) * 0.4) * amp * env;
        if (i === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
      }
    }
    waveCtx.stroke();
  }

  function sampleEnergy(now) {
    let energy = 0;
    if (!playing) {
      bars.forEach((b) => (b.style.height = '3px'));
    } else {
      if (analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 0; i < 16; i++) sum += freqData[i];
        energy = sum / (16 * 255);
      } else {
        energy = 0.25 + Math.abs(Math.sin(now * 0.004)) * 0.3;
      }
      bars.forEach((b, i) => {
        const level = 3 + Math.min(8, energy * 11 + Math.abs(Math.sin(now * 0.009 + i * 1.4)) * 3.5);
        b.style.height = `${level.toFixed(1)}px`;
      });
    }
    drawWaveform(now, energy);
    return energy;
  }

  syncUI();
  return { sampleEnergy };
}

// ── 3. INLINE SVG CUSTOM CURSOR & MAGNETICS ──────────────────────────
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
      const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.16;
      const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.16;
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });

  return function updateCursor() {
    if (!ready) return;
    cx += (mx - cx) * 0.18;
    cy += (my - cy) * 0.18;
    wrap.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
  };
}

// ── 4. SHARED-ELEMENT FLIP EXHIBITION LIGHTBOX ───────────────────────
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

// ── 5. HERO INTERACTIVE PLATE SWITCHER ───────────────────────────────
function initHeroSwitcher(heroStage) {
  const buttons = Array.from(document.querySelectorAll('.hero-plate-btn'));
  const fallbackImg = document.getElementById('hero-fallback-img');
  if (!buttons.length) return;

  let activeIdx = 0;

  function select(idx) {
    activeIdx = idx;
    buttons.forEach((b, i) => {
      const isCurrent = i === idx;
      b.classList.toggle('is-active', isCurrent);
      b.setAttribute('aria-pressed', String(isCurrent));
    });
    if (fallbackImg && HERO_PLATES[idx]) {
      fallbackImg.src = HERO_PLATES[idx].src;
      fallbackImg.alt = HERO_PLATES[idx].title;
    }
    heroStage.setPlate(idx);
  }

  buttons.forEach((btn, idx) => {
    btn.addEventListener('click', () => select(idx));
  });
}

// ── 6. PURE-WHITE CRT SCULPTURE TOGGLE & SCROLL CROSSFADE ────────────
function initCrtStudy() {
  const frame = document.getElementById('crt-sculpture-frame');
  const btns = Array.from(document.querySelectorAll('.crt-mode-btn'));
  const statusEl = document.getElementById('crt-study-state');
  if (!frame) return;

  let manualOverride = false;

  const setWatched = (watched) => {
    frame.classList.toggle('is-watched', watched);
    btns.forEach((b) => {
      const isMatch = (b.dataset.crtMode === 'watched') === watched;
      b.classList.toggle('is-active', isMatch);
      b.setAttribute('aria-pressed', String(isMatch));
    });
    if (statusEl) {
      statusEl.textContent = watched ? 'Signal Observed — Watcher Present' : 'Idle Cathode — Carrier Standby';
    }
  };

  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      manualOverride = true;
      setWatched(btn.dataset.crtMode === 'watched');
    });
  });

  return {
    onScrollProgress(p) {
      if (manualOverride) return;
      setWatched(p > 0.42);
    },
  };
}

// ── 7. GALLERY CATEGORY FILTER TABS ──────────────────────────────────
function initGalleryFilters(galleryOverlay) {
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
        galleryOverlay.syncDomBounds();
        if (ScrollTrigger) ScrollTrigger.refresh();
      });
    });
  });
}

// ── 8. MASTER SINGLE-CLOCK BOOTSTRAP ─────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  splitMaskedTypography();

  const pageType = document.body.dataset.page || 'home';
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Full-bleed Hero WebGL artwork shader (homepage only)
  const heroCanvas = document.getElementById('hero-webgl-canvas');
  const heroStage = createHeroArtworkStage(
    heroCanvas,
    HERO_PLATES.map((p) => p.src)
  );
  initHeroSwitcher(heroStage);

  // Transparent DOM-to-WebGL liquid gallery plane overlay
  const galleryOverlay = createGalleryWebGLOverlay(document.getElementById('webgl-stage'));
  const webglMediaSlots = Array.from(document.querySelectorAll('[data-webgl-plane]'));
  galleryOverlay.registerDomPlanes(webglMediaSlots);

  // 120-frame optical flipbook (homepage)
  const reel = createSequenceReel({
    canvas: document.getElementById('sequence-canvas'),
    titleEl: document.getElementById('sequence-reel-title'),
    descEl: document.getElementById('sequence-reel-desc'),
    counterEl: document.getElementById('sequence-frame-readout'),
    sliderEl: document.getElementById('sequence-slider'),
  });

  const crtStudy = initCrtStudy();
  const audioEngine = createAudioEngine();
  const updateCursor = initCustomSvgCursor();
  const lenisRef = { current: null };
  initExhibitionLightbox(lenisRef);
  initGalleryFilters(galleryOverlay);

  let currentScrollY = window.scrollY || 0;
  let currentVelocity = 0;

  // Theme-aware fixed header state so scrolled text never collides with nav
  function updateHeaderState(sy) {
    if (pageType === 'gallery') {
      document.body.classList.add('is-scrolled', 'is-light-header');
      return;
    }
    document.body.classList.toggle('is-scrolled', sy > 48);

    const checkPoint = 34;
    const paperEl = document.getElementById('exhibition');
    const crtEl = document.getElementById('crt-study');

    const inPaper =
      paperEl &&
      paperEl.getBoundingClientRect().top <= checkPoint &&
      paperEl.getBoundingClientRect().bottom > checkPoint;

    const inWhite =
      crtEl &&
      crtEl.getBoundingClientRect().top <= checkPoint &&
      crtEl.getBoundingClientRect().bottom > checkPoint;

    document.body.classList.toggle('is-light-header', Boolean(inPaper || inWhite));
    document.body.classList.toggle('is-white-header', Boolean(inWhite));
  }
  updateHeaderState(currentScrollY);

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
      updateHeaderState(currentScrollY);
      if (ScrollTrigger) ScrollTrigger.update();
    });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -64, duration: 1.15 });
      });
    });
  } else {
    window.addEventListener(
      'scroll',
      () => {
        currentScrollY = window.scrollY || 0;
        updateHeaderState(currentScrollY);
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

    const heroH = Math.max(1, window.innerHeight);
    const heroScroll = Math.min(1, Math.max(0, currentScrollY / heroH));
    const audioEnergy = audioEngine.sampleEnergy(now);

    heroStage.setParams({ scrollProgress: heroScroll, audioEnergy });
    heroStage.renderTick(dt);

    galleryOverlay.setParams({ scrollY: currentScrollY, velocity: currentVelocity });
    galleryOverlay.renderTick(dt);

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

  // ── GSAP.MATCHMEDIA() SCROLL CHOREOGRAPHY ──────────────────────────
  if (gsap && ScrollTrigger) {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heroUnits = document.querySelectorAll('.hero-title .split-unit, .gallery-title .split-unit');
      if (heroUnits.length) {
        gsap.fromTo(
          heroUnits,
          { yPercent: 108, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.04, ease: 'expo.out' }
        );
      }

      document.querySelectorAll('[data-scroll-reveal] .split-unit').forEach((unit) => {
        const parent = unit.closest('[data-scroll-reveal]');
        if (!parent || parent.dataset.bound === '1') return;
        parent.dataset.bound = '1';
        gsap.from(parent.querySelectorAll('.split-unit'), {
          yPercent: 108,
          opacity: 0,
          duration: 0.8,
          stagger: 0.025,
          ease: 'expo.out',
          scrollTrigger: { trigger: parent, start: 'top 88%', once: true },
        });
      });

      const figures = document.querySelectorAll('.work-figure');
      if (figures.length) {
        gsap.set(figures, { y: 28, opacity: 0 });
        ScrollTrigger.batch(figures, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              opacity: 1,
              duration: 0.8,
              stagger: 0.07,
              ease: 'expo.out',
              onComplete: () => galleryOverlay.syncDomBounds(),
            });
          },
        });
      }

      if (pageType === 'home') {
        const seqStage = document.getElementById('sequence-stage');
        if (seqStage) {
          ScrollTrigger.create({
            trigger: seqStage,
            start: 'top top',
            end: '+=1900',
            pin: true,
            scrub: 0.6,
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

        ScrollTrigger.addEventListener('refresh', () => galleryOverlay.syncDomBounds());
        ScrollTrigger.refresh();
      }
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set('.split-unit, .work-figure', { opacity: 1, y: 0, yPercent: 0, clearProps: 'transform' });
      galleryOverlay.syncDomBounds();
    });
  }

  window.addEventListener('load', () => {
    galleryOverlay.syncDomBounds();
    updateHeaderState(window.scrollY || 0);
    if (ScrollTrigger) ScrollTrigger.refresh();
  });
});
