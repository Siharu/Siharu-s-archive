import {
  stepSpring,
  computeMagneticOffset,
  computeTilt3D,
  computePressScale,
  computeFilterIndicator,
  scrambleReassembleText,
  generateReassemblyShards,
  evaluateShardPosition,
} from '/fluid-motion-logic.js?v=19';

const FLUID_BUTTON_SELECTOR = [
  '.sound-btn',
  '.menu-btn',
  '.brand-mark',
  '.drawer-close-btn',
  '.hero-play-btn',
  '.drawer-play-btn',
  '.drawer-nav-link',
  '.drawer-secondary-link',
  '.editorial-link',
  '.game-launch-btn',
  '.game-ctrl-btn',
  '.track-row',
  '.radio-hw-switch',
  '.about-back-link',
  '.about-action-btn',
  '.about-action-link',
  '.filter-tab',
  '.lightbox-btn',
  '.footer-nav a',
  'button:not(.radio-knob)',
].join(', ');

function getButtonProfile(el) {
  if (el.matches('.brand-mark, .editorial-link, .about-back-link, .about-action-link, .drawer-secondary-link, .footer-nav a')) {
    return {
      strength: 0.14,
      maxShift: 5.5,
      maxTilt: 6,
      hoverScale: 1.045,
      pressScale: 0.94,
      ripple: true,
      shardCountHover: 8,
      shardCountClick: 12,
      decodeText: true,
      spring: { stiffness: 330, damping: 18, mass: 1, precision: 0.008 },
    };
  }
  if (el.matches('.drawer-nav-link')) {
    return {
      strength: 0.08,
      maxShift: 5,
      maxTilt: 4,
      hoverScale: 1.022,
      pressScale: 0.97,
      ripple: true,
      shardCountHover: 9,
      shardCountClick: 14,
      decodeText: true,
      spring: { stiffness: 340, damping: 20, mass: 1, precision: 0.008 },
    };
  }
  if (el.matches('.track-row')) {
    return {
      strength: 0.06,
      maxShift: 4,
      maxTilt: 3.5,
      hoverScale: 1.018,
      pressScale: 0.972,
      ripple: true,
      shardCountHover: 8,
      shardCountClick: 14,
      decodeText: true,
      spring: { stiffness: 360, damping: 20, mass: 1, precision: 0.008 },
    };
  }
  if (el.matches('.hero-play-btn, .game-launch-btn, .about-action-btn')) {
    return {
      strength: 0.22,
      maxShift: 9,
      maxTilt: 9,
      hoverScale: 1.058,
      pressScale: 0.915,
      ripple: true,
      shardCountHover: 12,
      shardCountClick: 18,
      decodeText: true,
      spring: { stiffness: 300, damping: 16, mass: 1, precision: 0.008 },
    };
  }
  if (el.matches('.sound-btn, .menu-btn')) {
    return {
      strength: 0.2,
      maxShift: 7.5,
      maxTilt: 8.5,
      hoverScale: 1.06,
      pressScale: 0.91,
      ripple: true,
      shardCountHover: 10,
      shardCountClick: 16,
      decodeText: true,
      spring: { stiffness: 340, damping: 17, mass: 1, precision: 0.008 },
    };
  }
  return {
    strength: 0.16,
    maxShift: 6.5,
    maxTilt: 7.5,
    hoverScale: 1.048,
    pressScale: 0.925,
    ripple: true,
    shardCountHover: 10,
    shardCountClick: 14,
    decodeText: true,
    spring: { stiffness: 320, damping: 18, mass: 1, precision: 0.008 },
  };
}

/**
 * Finds the best text node inside a button to run non-destructive glyph reassembly on,
 * avoiding purely symbolic/icon spans (aria-hidden arrows, LEDs, bars).
 */
function findDecodeTextNode(el) {
  const preferredSelectors = [
    '.sound-label',
    '.menu-btn-label',
    '.hw-switch-label',
    '.track-name',
  ];
  for (const sel of preferredSelectors) {
    const sub = el.querySelector(sel);
    if (sub) {
      for (const child of sub.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && child.nodeValue && child.nodeValue.trim().length > 1) {
          return child;
        }
      }
    }
  }

  // Fallback: walk direct children and non-aria-hidden spans for the longest readable text node
  let best = null;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || node.nodeValue.trim().length < 2) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest('[aria-hidden="true"]')) return NodeFilter.FILTER_REJECT;
      if (parent.classList.contains('hw-switch-kicker') || parent.classList.contains('track-freq')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let cur;
  while ((cur = walker.nextNode())) {
    if (!best || cur.nodeValue.trim().length > best.nodeValue.trim().length) {
      best = cur;
    }
  }
  return best;
}

/**
 * Initializes damped 5-axis spring-physics magnetic pull & 3D tilt, pixel-shard
 * hover/click reassembly bursts, kinetic glyph reassembly, chromatic slice flashes,
 * click-origin tactile ripples, and the gliding gallery filter indicator.
 */
export function initFluidMotion({ prefersReduced = false } = {}) {
  const coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const activeSprings = new Set();
  const activeDecodes = new Map();
  let fxShards = [];
  let fxFrames = [];
  let rafId = null;
  let lastNow = performance.now();
  let seedCounter = 17;

  // Lightweight viewport overlay canvas for crisp, unclipped pixel-shard reassembly & scan bursts
  let fxCanvas = null;
  let fxCtx = null;
  let fxWidth = 0;
  let fxHeight = 0;
  let fxDpr = 1;

  function ensureFxCanvas() {
    if (prefersReduced) return null;
    if (!fxCanvas) {
      fxCanvas = document.getElementById('fluid-fx-canvas');
      if (!fxCanvas) {
        fxCanvas = document.createElement('canvas');
        fxCanvas.id = 'fluid-fx-canvas';
        fxCanvas.className = 'fluid-fx-canvas';
        fxCanvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(fxCanvas);
      }
      fxCtx = fxCanvas.getContext('2d');
      resizeFxCanvas();
    }
    return fxCtx;
  }

  function resizeFxCanvas() {
    if (!fxCanvas || !fxCtx) return;
    fxDpr = Math.min(window.devicePixelRatio || 1, 2);
    fxWidth = window.innerWidth;
    fxHeight = window.innerHeight;
    fxCanvas.width = Math.max(1, Math.floor(fxWidth * fxDpr));
    fxCanvas.height = Math.max(1, Math.floor(fxHeight * fxDpr));
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
  }

  function triggerCssReassembly(el, className, durationMs) {
    if (prefersReduced) return;
    el.classList.remove('is-reassembling-hover', 'is-reassembling-click');
    void el.offsetWidth;
    el.classList.add(className);
    if (el._reassembleTimer) {
      window.clearTimeout(el._reassembleTimer);
    }
    el._reassembleTimer = window.setTimeout(() => {
      el.classList.remove(className);
      el._reassembleTimer = null;
    }, durationMs);
  }

  function spawnReassemblyFx(el, mode, clientX, clientY, profile) {
    if (prefersReduced) return;
    const ctx = ensureFxCanvas();
    if (!ctx) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const cx = Number.isFinite(clientX) && clientX !== 0 ? clientX : rect.left + rect.width * 0.5;
    const cy = Number.isFinite(clientY) && clientY !== 0 ? clientY : rect.top + rect.height * 0.5;
    const count = mode === 'click' ? profile.shardCountClick : profile.shardCountHover;
    seedCounter = (seedCounter + 31) % 100000;

    const shards = generateReassemblyShards(mode, rect, cx, cy, count, seedCounter);
    const now = performance.now();
    for (const s of shards) {
      fxShards.push({
        ...s,
        bornAt: now + s.delay * 1000,
        durationMs: s.duration * 1000,
      });
    }

    // Add an animated chromatic lock-in frame / shockwave pulse around the button rect
    fxFrames.push({
      mode,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      bornAt: now,
      durationMs: mode === 'click' ? 420 : 320,
    });

    ensureTicking();
  }

  function startGlyphReassembly(el, mode) {
    if (prefersReduced) return;
    const node = findDecodeTextNode(el);
    if (!node || !node.nodeValue) return;

    const existing = activeDecodes.get(node);
    // Preserve true resting label if an earlier decode is still running (unless external JS changed it)
    let targetText = node.nodeValue;
    if (existing) {
      targetText = node.nodeValue === existing.lastWritten ? existing.targetText : node.nodeValue;
    }

    // Lock minWidth briefly so glyphs never shift surrounding flex siblings
    const rect = el.getBoundingClientRect();
    const shouldLockWidth = !el.style.minWidth && rect.width > 0 && !el.matches('.drawer-nav-link, .track-row');
    if (shouldLockWidth) {
      el.style.minWidth = `${Math.ceil(rect.width)}px`;
    }

    seedCounter = (seedCounter + 19) % 100000;
    activeDecodes.set(node, {
      el,
      node,
      targetText,
      lastWritten: node.nodeValue,
      startedAt: performance.now(),
      durationMs: mode === 'click' ? 260 : 210,
      seed: seedCounter,
      lockedMinWidth: shouldLockWidth,
    });

    ensureTicking();
  }

  function spawnRipple(el, clientX, clientY) {
    if (prefersReduced) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = Number.isFinite(clientX) && clientX !== 0 ? clientX - rect.left : rect.width * 0.5;
    const y = Number.isFinite(clientY) && clientY !== 0 ? clientY - rect.top : rect.height * 0.5;
    const size = Math.max(rect.width, rect.height) * 2.2;

    const ripple = document.createElement('span');
    ripple.className = 'fluid-ripple';
    ripple.style.width = `${size.toFixed(0)}px`;
    ripple.style.height = `${size.toFixed(0)}px`;
    ripple.style.left = `${x.toFixed(1)}px`;
    ripple.style.top = `${y.toFixed(1)}px`;
    el.appendChild(ripple);

    const cleanup = () => ripple.remove();
    ripple.addEventListener('animationend', cleanup, { once: true });
    window.setTimeout(cleanup, 680);
  }

  function renderFxOverlay(now) {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, fxWidth, fxHeight);

    // 1. Chromatic lock-in frame & horizontal scan-slice reassembly bars
    if (fxFrames.length > 0) {
      const nextFrames = [];
      for (const f of fxFrames) {
        const t = (now - f.bornAt) / f.durationMs;
        if (t >= 1) continue;
        nextFrames.push(f);
        const p = Math.max(0, t);
        const easeOut = 1 - Math.pow(1 - p, 3);

        if (f.mode === 'click') {
          // Expanding crimson + cyan chromatic shockwave outline
          const pad = 2 + easeOut * 16;
          const alpha = (1 - p) * 0.85;
          fxCtx.lineWidth = 1.5;

          // Cyan ghost offset
          fxCtx.strokeStyle = `rgba(46, 232, 255, ${(alpha * 0.65).toFixed(3)})`;
          fxCtx.strokeRect(f.left - pad - 2.5 * (1 - p), f.top - pad, f.width + pad * 2, f.height + pad * 2);

          // Crimson main shockwave
          fxCtx.strokeStyle = `rgba(255, 59, 59, ${alpha.toFixed(3)})`;
          fxCtx.strokeRect(f.left - pad + 2 * (1 - p), f.top - pad, f.width + pad * 2, f.height + pad * 2);

          // Converging chromatic scan slices across the button
          const sliceOffset = (1 - easeOut) * 18;
          const sliceAlpha = (1 - p) * 0.55;
          fxCtx.fillStyle = `rgba(46, 232, 255, ${sliceAlpha.toFixed(3)})`;
          fxCtx.fillRect(f.left - sliceOffset, f.top + f.height * 0.24, f.width, 2);
          fxCtx.fillStyle = `rgba(255, 59, 59, ${sliceAlpha.toFixed(3)})`;
          fxCtx.fillRect(f.left + sliceOffset, f.top + f.height * 0.72, f.width, 2);
        } else {
          // Hover reassembly: corner brackets & split scanlines snapping INWARD onto the button
          const pad = (1 - easeOut) * 12 + 2;
          const alpha = p < 0.25 ? (p / 0.25) * 0.9 : (1 - (p - 0.25) / 0.75) * 0.9;
          const arm = Math.min(10, f.height * 0.36);

          const x1 = f.left - pad;
          const y1 = f.top - pad;
          const x2 = f.left + f.width + pad;
          const y2 = f.top + f.height + pad;

          fxCtx.lineWidth = 1.75;
          fxCtx.strokeStyle = `rgba(255, 59, 59, ${alpha.toFixed(3)})`;
          fxCtx.beginPath();
          // Top-left
          fxCtx.moveTo(x1, y1 + arm);
          fxCtx.lineTo(x1, y1);
          fxCtx.lineTo(x1 + arm, y1);
          // Top-right
          fxCtx.moveTo(x2 - arm, y1);
          fxCtx.lineTo(x2, y1);
          fxCtx.lineTo(x2, y1 + arm);
          // Bottom-right
          fxCtx.moveTo(x2, y2 - arm);
          fxCtx.lineTo(x2, y2);
          fxCtx.lineTo(x2 - arm, y2);
          // Bottom-left
          fxCtx.moveTo(x1 + arm, y2);
          fxCtx.lineTo(x1, y2);
          fxCtx.lineTo(x1, y2 - arm);
          fxCtx.stroke();

          // Horizontal cyan/crimson slice lines sliding into lock
          const slide = (1 - easeOut) * 14;
          fxCtx.fillStyle = `rgba(46, 232, 255, ${(alpha * 0.55).toFixed(3)})`;
          fxCtx.fillRect(f.left - slide, f.top - 1, f.width * 0.65, 1.5);
          fxCtx.fillStyle = `rgba(255, 59, 59, ${(alpha * 0.7).toFixed(3)})`;
          fxCtx.fillRect(f.left + f.width * 0.35 + slide, f.top + f.height, f.width * 0.65, 1.5);
        }
      }
      fxFrames = nextFrames;
    }

    // 2. Pixel-fragment reassembly shards
    if (fxShards.length > 0) {
      const nextShards = [];
      for (const s of fxShards) {
        if (now < s.bornAt) {
          nextShards.push(s);
          continue;
        }
        const t = (now - s.bornAt) / s.durationMs;
        if (t >= 1) continue;
        nextShards.push(s);

        const pos = evaluateShardPosition(s, t);
        const w = Math.max(2, s.w * pos.scale);
        const h = Math.max(2, s.h * pos.scale);

        // Chromatic ghost trail behind moving shard
        fxCtx.globalAlpha = pos.alpha * 0.42;
        fxCtx.fillStyle = s.color === '#2ee8ff' ? '#ff3b3b' : '#2ee8ff';
        fxCtx.fillRect(pos.x - w * 0.5 - 2, pos.y - h * 0.5, w, h);

        // Primary crisp pixel shard
        fxCtx.globalAlpha = pos.alpha;
        fxCtx.fillStyle = s.color;
        fxCtx.fillRect(pos.x - w * 0.5, pos.y - h * 0.5, w, h);
      }
      fxCtx.globalAlpha = 1;
      fxShards = nextShards;
    }
  }

  function stepDecodes(now) {
    for (const [node, d] of Array.from(activeDecodes.entries())) {
      if (!node.isConnected) {
        activeDecodes.delete(node);
        continue;
      }
      // Detect external DOM text mutation (e.g., FM OFF -> FM 91.4 or Menu -> Close)
      if (node.nodeValue !== d.lastWritten) {
        d.targetText = node.nodeValue;
      }
      const t = (now - d.startedAt) / d.durationMs;
      if (t >= 1) {
        node.nodeValue = d.targetText;
        if (d.lockedMinWidth) {
          d.el.style.minWidth = '';
        }
        activeDecodes.delete(node);
      } else {
        const scrambled = scrambleReassembleText(d.targetText, Math.max(0, t), d.seed);
        node.nodeValue = scrambled;
        d.lastWritten = scrambled;
      }
    }
  }

  function tick(now) {
    const dt = Math.min(0.04, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    // 1. 5-axis damped spring kinematics on active buttons
    for (const ctrl of Array.from(activeSprings)) {
      ctrl.x = stepSpring(ctrl.x, ctrl.targetX, ctrl.profile.spring, dt);
      ctrl.y = stepSpring(ctrl.y, ctrl.targetY, ctrl.profile.spring, dt);
      ctrl.scale = stepSpring(ctrl.scale, ctrl.targetScale, ctrl.profile.spring, dt);
      ctrl.rx = stepSpring(ctrl.rx, ctrl.targetRx, ctrl.profile.spring, dt);
      ctrl.ry = stepSpring(ctrl.ry, ctrl.targetRy, ctrl.profile.spring, dt);

      ctrl.el.style.setProperty('--fluid-tx', `${ctrl.x.value.toFixed(2)}px`);
      ctrl.el.style.setProperty('--fluid-ty', `${ctrl.y.value.toFixed(2)}px`);
      ctrl.el.style.setProperty('--fluid-scale', ctrl.scale.value.toFixed(4));
      ctrl.el.style.setProperty('--fluid-rx', `${ctrl.rx.value.toFixed(2)}deg`);
      ctrl.el.style.setProperty('--fluid-ry', `${ctrl.ry.value.toFixed(2)}deg`);

      if (
        ctrl.x.settled &&
        ctrl.y.settled &&
        ctrl.scale.settled &&
        ctrl.rx.settled &&
        ctrl.ry.settled
      ) {
        activeSprings.delete(ctrl);
        if (!ctrl.hovered && !ctrl.pressed) {
          ctrl.el.style.removeProperty('--fluid-tx');
          ctrl.el.style.removeProperty('--fluid-ty');
          ctrl.el.style.removeProperty('--fluid-scale');
          ctrl.el.style.removeProperty('--fluid-rx');
          ctrl.el.style.removeProperty('--fluid-ry');
        }
      }
    }

    // 2. Kinetic glyph reassembly
    if (activeDecodes.size > 0) {
      stepDecodes(now);
    }

    // 3. Pixel-shard & scan-slice reassembly overlay
    if (fxShards.length > 0 || fxFrames.length > 0) {
      renderFxOverlay(now);
    } else if (fxCtx) {
      fxCtx.clearRect(0, 0, fxWidth, fxHeight);
    }

    if (activeSprings.size > 0 || activeDecodes.size > 0 || fxShards.length > 0 || fxFrames.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function ensureTicking() {
    if (!rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function wake(ctrl) {
    activeSprings.add(ctrl);
    ensureTicking();
  }

  function bindElement(el) {
    if (!el || el.dataset.fluidBound === '1') return;
    el.dataset.fluidBound = '1';
    el.classList.add('is-fluid-control');

    const profile = getButtonProfile(el);
    const ctrl = {
      el,
      profile,
      hovered: false,
      pressed: false,
      targetX: 0,
      targetY: 0,
      targetScale: 1,
      targetRx: 0,
      targetRy: 0,
      x: { value: 0, velocity: 0, settled: true },
      y: { value: 0, velocity: 0, settled: true },
      scale: { value: 1, velocity: 0, settled: true },
      rx: { value: 0, velocity: 0, settled: true },
      ry: { value: 0, velocity: 0, settled: true },
    };

    const syncScale = (impulse = 0) => {
      if (prefersReduced) return;
      ctrl.targetScale = computePressScale({
        pressed: ctrl.pressed,
        hovered: ctrl.hovered,
        hoverScale: profile.hoverScale,
        pressScale: profile.pressScale,
      });
      if (impulse !== 0) {
        ctrl.scale.velocity += impulse;
      }
      wake(ctrl);
    };

    el.addEventListener('pointerenter', (e) => {
      if (coarsePointer) return;
      ctrl.hovered = true;
      el.classList.add('is-fluid-hover');
      const rect = el.getBoundingClientRect();
      const { tx, ty, mx, my } = computeMagneticOffset(e.clientX, e.clientY, rect, profile);
      const { rx, ry } = computeTilt3D(e.clientX, e.clientY, rect, profile.maxTilt);
      el.style.setProperty('--btn-mx', `${(mx * 100).toFixed(1)}%`);
      el.style.setProperty('--btn-my', `${(my * 100).toFixed(1)}%`);

      if (!prefersReduced) {
        ctrl.targetX = tx;
        ctrl.targetY = ty - 2; // subtle spring lift on hover
        ctrl.targetRx = rx;
        ctrl.targetRy = ry;
        syncScale(0.65); // lively kinetic wake-up pop
        triggerCssReassembly(el, 'is-reassembling-hover', 420);
        spawnReassemblyFx(el, 'hover', e.clientX, e.clientY, profile);
        if (profile.decodeText) {
          startGlyphReassembly(el, 'hover');
        }
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (coarsePointer || !ctrl.hovered) return;
      const rect = el.getBoundingClientRect();
      const { tx, ty, mx, my } = computeMagneticOffset(e.clientX, e.clientY, rect, profile);
      const { rx, ry } = computeTilt3D(e.clientX, e.clientY, rect, profile.maxTilt);
      el.style.setProperty('--btn-mx', `${(mx * 100).toFixed(1)}%`);
      el.style.setProperty('--btn-my', `${(my * 100).toFixed(1)}%`);
      if (!prefersReduced) {
        ctrl.targetX = tx;
        ctrl.targetY = ty - 2;
        ctrl.targetRx = rx;
        ctrl.targetRy = ry;
        wake(ctrl);
      }
    });

    const resetPointer = () => {
      ctrl.hovered = false;
      ctrl.pressed = false;
      el.classList.remove('is-fluid-hover', 'is-fluid-pressed');
      if (!prefersReduced) {
        ctrl.targetX = 0;
        ctrl.targetY = 0;
        ctrl.targetRx = 0;
        ctrl.targetRy = 0;
        syncScale();
      }
    };

    el.addEventListener('pointerleave', resetPointer);
    el.addEventListener('pointercancel', resetPointer);

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      ctrl.pressed = true;
      el.classList.add('is-fluid-pressed');
      if (profile.ripple) {
        spawnRipple(el, e.clientX, e.clientY);
      }
      if (!prefersReduced) {
        ctrl.targetY = (ctrl.targetY || 0) + 3;
        syncScale(-1.4); // tactile press compression impulse
        triggerCssReassembly(el, 'is-reassembling-click', 440);
        spawnReassemblyFx(el, 'click', e.clientX, e.clientY, profile);
        if (profile.decodeText) {
          startGlyphReassembly(el, 'click');
        }
      }
    });

    el.addEventListener('pointerup', () => {
      if (!ctrl.pressed) return;
      ctrl.pressed = false;
      el.classList.remove('is-fluid-pressed');
      if (!prefersReduced) {
        ctrl.targetY = ctrl.hovered ? -2 : 0;
        syncScale(1.85); // crisp elastic spring rebound on release
      }
    });

    // Keyboard activation pulse & reassembly
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (profile.ripple) spawnRipple(el, 0, 0);
        if (!prefersReduced) {
          ctrl.pressed = true;
          syncScale(-1.2);
          triggerCssReassembly(el, 'is-reassembling-click', 440);
          spawnReassemblyFx(el, 'click', 0, 0, profile);
          if (profile.decodeText) startGlyphReassembly(el, 'click');
          window.setTimeout(() => {
            ctrl.pressed = false;
            syncScale(1.6);
          }, 120);
        }
      }
    });
  }

  function scan(root = document) {
    root.querySelectorAll(FLUID_BUTTON_SELECTOR).forEach(bindElement);
  }

  // Sliding fluid crimson indicator for the Gallery filter bar
  const filterBar = document.querySelector('.filter-bar');
  const filterIndicator = document.getElementById('filter-indicator');

  function syncFilterIndicator(activeTab, immediate = false) {
    if (!filterBar || !filterIndicator) return;
    const target = activeTab || filterBar.querySelector('.filter-tab.is-active');
    if (!target) return;

    const barRect = filterBar.getBoundingClientRect();
    const tabRect = target.getBoundingClientRect();
    if (!barRect.width || !tabRect.width) return;

    const { x, width } = computeFilterIndicator(tabRect, barRect, 4);
    if (immediate || prefersReduced) {
      filterIndicator.style.transition = 'none';
      filterIndicator.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      filterIndicator.style.width = `${width.toFixed(1)}px`;
      filterIndicator.style.opacity = '1';
      void filterIndicator.offsetWidth;
      filterIndicator.style.transition = '';
    } else {
      filterIndicator.style.opacity = '1';
      filterIndicator.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      filterIndicator.style.width = `${width.toFixed(1)}px`;
    }
  }

  scan(document);
  window.addEventListener(
    'resize',
    () => {
      resizeFxCanvas();
      syncFilterIndicator(null, true);
    },
    { passive: true }
  );

  return {
    scan,
    syncFilterIndicator,
  };
}
