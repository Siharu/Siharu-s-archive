// ═══════════════════════════════════════════════════════════════════════
// SIHARU — CUSTOM CHROMATIC GLITCH SLIDERS & VIEWPORT SCROLL RAIL
// Replaces native browser <input type="range"> visuals and Chrome's default
// scrollbar with obsidian-crimson hardware faders featuring reactive RGB
// chromatic split & micro digital scan-tear glitches.
// ═══════════════════════════════════════════════════════════════════════

import {
  clamp,
  valueToRatio,
  computeThumbGeometry,
  computeScrollTargetFromPointer,
  computeChromaticGlitch,
} from '/slider-logic.js?v=14';

function applyGlitchVars(el, g) {
  if (!el) return;
  el.style.setProperty('--g-rx', `${g.redX}px`);
  el.style.setProperty('--g-cx', `${g.cyanX}px`);
  el.style.setProperty('--g-ry', `${g.redY}px`);
  el.style.setProperty('--g-cy', `${g.cyanY}px`);
  el.style.setProperty('--g-slice', `${g.sliceShift}px`);
  el.style.setProperty('--g-i', String(g.intensity));
}

function buildTicks(container, count) {
  if (!container || container.children.length) return;
  const n = Math.max(4, count);
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const tick = document.createElement('span');
    const isMajor = i === 0 || i === n - 1 || i % 4 === 0;
    tick.className = isMajor ? 'glitch-tick is-major' : 'glitch-tick';
    tick.style.left = `${(i / (n - 1)) * 100}%`;
    frag.appendChild(tick);
  }
  container.appendChild(frag);
}

/**
 * Enhances all [data-glitch-slider] range faders with custom hardware visuals
 * and velocity-reactive chromatic digital glitches.
 */
export function initChromaticRangeSliders({ prefersReduced = false } = {}) {
  const wraps = Array.from(document.querySelectorAll('[data-glitch-slider]'));
  const controllers = new Map();

  wraps.forEach((wrap) => {
    const input = wrap.querySelector('input[type="range"]');
    if (!input) return;

    const tickHost = wrap.querySelector('.glitch-slider-ticks');
    const tickCount = Number(wrap.dataset.ticks) || 21;
    buildTicks(tickHost, tickCount);

    let lastRatio = valueToRatio(input.value, Number(input.min || 0), Number(input.max || 100));
    let phase = Math.random() * 10;
    let glitchTimer = 0;
    let ambientTimer = 0;
    let dragging = false;

    const syncPosition = (triggerGlitch = false) => {
      const min = Number(input.min || 0);
      const max = Number(input.max || 100);
      const ratio = valueToRatio(input.value, min, max);
      const delta = Math.abs(ratio - lastRatio);
      lastRatio = ratio;

      wrap.style.setProperty('--pct', `${(ratio * 100).toFixed(3)}%`);

      if (triggerGlitch && !prefersReduced && delta > 0.001) {
        const vel = clamp(delta * 14, 0.28, 1);
        fireGlitch(vel, 175);
      }
    };

    const fireGlitch = (velocity = 0.65, durationMs = 170) => {
      if (prefersReduced) return;
      phase += 0.37 + velocity * 0.62;
      const g = computeChromaticGlitch(velocity, true, phase);
      applyGlitchVars(wrap, g);
      wrap.classList.add('is-glitching');

      clearTimeout(glitchTimer);
      // Mid-burst step for crisp digital frame-skip cadence
      window.setTimeout(() => {
        if (!wrap.classList.contains('is-glitching')) return;
        phase += 0.51;
        applyGlitchVars(wrap, computeChromaticGlitch(velocity * 0.72, dragging, phase));
      }, Math.round(durationMs * 0.45));

      glitchTimer = window.setTimeout(() => {
        wrap.classList.remove('is-glitching');
        if (!dragging) {
          applyGlitchVars(wrap, computeChromaticGlitch(0, false, phase));
        }
      }, durationMs);
    };

    input.addEventListener('input', () => syncPosition(true));
    input.addEventListener('change', () => syncPosition(false));

    input.addEventListener('pointerdown', () => {
      dragging = true;
      wrap.classList.add('is-dragging');
      fireGlitch(0.68, 180);
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      wrap.classList.remove('is-dragging');
      fireGlitch(0.35, 120);
    };

    window.addEventListener('pointerup', endDrag, { passive: true });
    window.addEventListener('pointercancel', endDrag, { passive: true });

    input.addEventListener('pointerenter', () => {
      wrap.classList.add('is-hovered');
      fireGlitch(0.38, 130);
    });
    input.addEventListener('pointerleave', () => {
      wrap.classList.remove('is-hovered');
    });

    input.addEventListener('focus', () => wrap.classList.add('is-focused'));
    input.addEventListener('blur', () => wrap.classList.remove('is-focused'));

    // Subtle periodic ambient digital shimmer so the fader carries living signal character
    const scheduleAmbient = () => {
      if (prefersReduced) return;
      const wait = 4800 + Math.random() * 5200;
      ambientTimer = window.setTimeout(() => {
        if (!document.hidden && !dragging) {
          const rect = wrap.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < window.innerHeight) {
            fireGlitch(0.42, 135);
          }
        }
        scheduleAmbient();
      }, wait);
    };
    scheduleAmbient();

    syncPosition(false);

    controllers.set(input.id || wrap, {
      sync: (withGlitch = false) => syncPosition(withGlitch),
      glitch: (vel = 0.72, dur = 190) => fireGlitch(vel, dur),
      destroy: () => {
        clearTimeout(glitchTimer);
        clearTimeout(ambientTimer);
      },
    });
  });

  return {
    syncById(id, withGlitch = false) {
      controllers.get(id)?.sync(withGlitch);
    },
    glitchById(id, vel = 0.75, dur = 210) {
      controllers.get(id)?.glitch(vel, dur);
    },
    glitchAll(vel = 0.75, dur = 220) {
      controllers.forEach((ctrl) => ctrl.glitch(vel, dur));
    },
    syncAll() {
      controllers.forEach((ctrl) => ctrl.sync(false));
    },
  };
}

/**
 * Custom right-edge Chromatic Glitch Viewport Scroll Rail replacing Chrome's
 * generic scrollbar with a draggable obsidian-crimson architectural rail.
 */
export function initChromaticScrollRail({ lenisRef, prefersReduced = false } = {}) {
  const rail = document.getElementById('chromatic-scroll-rail');
  const track = document.getElementById('scroll-rail-track');
  const fill = document.getElementById('scroll-rail-fill');
  const thumb = document.getElementById('scroll-rail-thumb');
  const ticksHost = document.getElementById('scroll-rail-ticks');

  if (!rail || !track || !thumb) {
    return { sync: () => {}, triggerGlitch: () => {}, refresh: () => {} };
  }

  // Populate calibrated architectural hairline ticks along the vertical rail
  if (ticksHost && !ticksHost.children.length) {
    const tickCount = 29;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < tickCount; i++) {
      const t = document.createElement('span');
      const isMajor = i === 0 || i === tickCount - 1 || i % 4 === 0;
      t.className = isMajor ? 'scroll-rail-tick is-major' : 'scroll-rail-tick';
      t.style.top = `${(i / (tickCount - 1)) * 100}%`;
      frag.appendChild(t);
    }
    ticksHost.appendChild(frag);
  }

  let dragging = false;
  let grabOffsetRatio = 0.5;
  let lastScrollY = window.scrollY || 0;
  let lastMoveTime = performance.now();
  let phase = 1.7;
  let glitchTimer = 0;
  let ambientTimer = 0;
  let cachedThumbHeight = 56;

  function getDocMetrics() {
    const docEl = document.documentElement;
    const scrollHeight = Math.max(docEl.scrollHeight, document.body.scrollHeight);
    const viewportHeight = window.innerHeight || docEl.clientHeight || 900;
    const maxScroll = Math.max(0, scrollHeight - viewportHeight);
    return { scrollHeight, viewportHeight, maxScroll };
  }

  function fireGlitch(velocity = 0.6, durationMs = 165) {
    if (prefersReduced) return;
    phase += 0.41 + velocity * 0.55;
    const g = computeChromaticGlitch(velocity, true, phase);
    applyGlitchVars(rail, g);
    rail.classList.add('is-glitching');

    clearTimeout(glitchTimer);
    window.setTimeout(() => {
      if (!rail.classList.contains('is-glitching')) return;
      phase += 0.63;
      applyGlitchVars(rail, computeChromaticGlitch(velocity * 0.68, dragging, phase));
    }, Math.round(durationMs * 0.45));

    glitchTimer = window.setTimeout(() => {
      rail.classList.remove('is-glitching');
      if (!dragging) {
        applyGlitchVars(rail, computeChromaticGlitch(0, false, phase));
      }
    }, durationMs);
  }

  function sync(scrollY = window.scrollY || 0, { suppressGlitch = false } = {}) {
    const { scrollHeight, viewportHeight } = getDocMetrics();
    const trackRect = track.getBoundingClientRect();
    const trackH = Math.max(120, trackRect.height || window.innerHeight - 120);

    const geom = computeThumbGeometry(scrollY, scrollHeight, viewportHeight, trackH, 52);
    cachedThumbHeight = geom.thumbHeight;

    rail.classList.toggle('is-hidden', !geom.scrollable);
    if (!geom.scrollable) return;

    thumb.style.height = `${geom.thumbHeight}px`;
    thumb.style.transform = `translate3d(0, ${geom.thumbTop.toFixed(2)}px, 0)`;

    const fillPx = geom.thumbTop + geom.thumbHeight * 0.5;
    if (fill) {
      fill.style.height = `${Math.max(0, Math.min(trackH, fillPx)).toFixed(2)}px`;
    }

    const pctInt = Math.round(geom.progress * 100);
    rail.setAttribute('aria-valuenow', String(pctInt));
    rail.setAttribute('aria-valuetext', `${pctInt}% scrolled`);

    const now = performance.now();
    const dt = Math.max(8, now - lastMoveTime);
    const dy = Math.abs(scrollY - lastScrollY);
    lastScrollY = scrollY;
    lastMoveTime = now;

    if (!suppressGlitch && dy > 2.5) {
      const vel = clamp((dy / dt) * 0.42, 0.22, 1);
      fireGlitch(vel, 155);
    }
  }

  function scrollToPointer(clientY) {
    const { maxScroll } = getDocMetrics();
    const trackRect = track.getBoundingClientRect();
    const targetY = computeScrollTargetFromPointer(
      clientY,
      trackRect.top,
      trackRect.height,
      cachedThumbHeight,
      maxScroll,
      grabOffsetRatio
    );
    if (lenisRef?.current) {
      lenisRef.current.scrollTo(targetY, { immediate: true });
    } else {
      window.scrollTo(0, targetY);
    }
    sync(targetY, { suppressGlitch: false });
  }

  rail.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    dragging = true;
    rail.classList.add('is-dragging');
    rail.setPointerCapture?.(e.pointerId);

    const thumbRect = thumb.getBoundingClientRect();
    if (e.clientY >= thumbRect.top && e.clientY <= thumbRect.bottom && thumbRect.height > 0) {
      grabOffsetRatio = clamp((e.clientY - thumbRect.top) / thumbRect.height, 0, 1);
    } else {
      grabOffsetRatio = 0.5;
      scrollToPointer(e.clientY);
    }
    fireGlitch(0.75, 190);
  });

  rail.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    e.preventDefault();
    scrollToPointer(e.clientY);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    rail.classList.remove('is-dragging');
    try {
      rail.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
    fireGlitch(0.36, 130);
  };

  rail.addEventListener('pointerup', endDrag);
  rail.addEventListener('pointercancel', endDrag);

  rail.addEventListener('pointerenter', () => {
    rail.classList.add('is-hovered');
    fireGlitch(0.4, 135);
  });
  rail.addEventListener('pointerleave', () => {
    rail.classList.remove('is-hovered');
  });

  rail.addEventListener('keydown', (e) => {
    const { viewportHeight, maxScroll } = getDocMetrics();
    let delta = 0;
    if (e.key === 'ArrowDown') delta = 140;
    else if (e.key === 'ArrowUp') delta = -140;
    else if (e.key === 'PageDown') delta = viewportHeight * 0.85;
    else if (e.key === 'PageUp') delta = -viewportHeight * 0.85;
    else if (e.key === 'Home') delta = -maxScroll;
    else if (e.key === 'End') delta = maxScroll;
    else return;

    e.preventDefault();
    const dest = clamp((window.scrollY || 0) + delta, 0, maxScroll);
    if (lenisRef?.current) {
      lenisRef.current.scrollTo(dest, { duration: 0.45 });
    } else {
      window.scrollTo({ top: dest, behavior: 'smooth' });
    }
    fireGlitch(0.62, 165);
  });

  // Subtle ambient micro-glitch on the custom scroll rail every ~6-10s
  const scheduleAmbient = () => {
    if (prefersReduced) return;
    const wait = 6200 + Math.random() * 4800;
    ambientTimer = window.setTimeout(() => {
      if (!document.hidden && !dragging && !rail.classList.contains('is-hidden')) {
        fireGlitch(0.45, 145);
      }
      scheduleAmbient();
    }, wait);
  };
  scheduleAmbient();

  window.addEventListener('resize', () => sync(window.scrollY || 0, { suppressGlitch: true }), {
    passive: true,
  });

  sync(window.scrollY || 0, { suppressGlitch: true });

  return {
    sync,
    triggerGlitch: (vel = 0.8, dur = 220) => fireGlitch(vel, dur),
    refresh: () => sync(window.scrollY || 0, { suppressGlitch: true }),
    destroy: () => {
      clearTimeout(glitchTimer);
      clearTimeout(ambientTimer);
    },
  };
}
