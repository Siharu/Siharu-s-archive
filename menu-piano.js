import {
  MENU_HOVER_COOLDOWN_MS,
  MENU_SCROLL_COOLDOWN_MS,
  resolveMenuOptionNote,
  stepMenuScrollNote,
  shouldTriggerPianoCue,
} from '/menu-piano-logic.js?v=1';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — SUBTLE FELT-PIANO MENU ACOUSTIC ENGINE
   - Zero external audio files; pure Web Audio felt-piano synthesis
   - Warm harmonic partial stack + muted wool-hammer transient + damped room tail
   - Plays delicate low-volume piano notes when hovering or scrolling menu options
   - Respects browser autoplay policies (unlocks silently on first gesture)
     and prefers-reduced-motion
═══════════════════════════════════════════════════════════════════════ */

export function createMenuPianoEngine({ prefersReduced = false } = {}) {
  const noop = {
    attachDrawer: () => {},
    playNote: () => {},
    dispose: () => {},
  };

  if (prefersReduced) return noop;

  let ctx = null;
  let masterGain = null;
  let roomInput = null;
  let hammerNoiseBuf = null;
  let unlocked = false;
  let lastHoverAt = -1;
  let lastScrollAt = -1;
  let scrollStep = 4;
  let lastHoveredEl = null;
  let cleanups = [];

  function buildHammerNoiseBuffer(audioCtx) {
    const len = Math.max(128, Math.floor(audioCtx.sampleRate * 0.032));
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const ch = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.4);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.78 + white * 0.22;
      ch[i] = lp * env;
    }
    return buf;
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.085; // Quiet, intimate felt piano level

      // Warm master tone filter so chimes stay velvety, never sharp
      const warmBus = ctx.createBiquadFilter();
      warmBus.type = 'lowpass';
      warmBus.frequency.value = 2850;
      warmBus.Q.value = 0.55;

      // Delicate stereo-like damped room echo (twin short reflections)
      roomInput = ctx.createGain();
      roomInput.gain.value = 0.28;

      const delayA = ctx.createDelay(0.5);
      delayA.delayTime.value = 0.145;
      const dampA = ctx.createBiquadFilter();
      dampA.type = 'lowpass';
      dampA.frequency.value = 1280;
      const fbA = ctx.createGain();
      fbA.gain.value = 0.26;

      const delayB = ctx.createDelay(0.5);
      delayB.delayTime.value = 0.235;
      const dampB = ctx.createBiquadFilter();
      dampB.type = 'lowpass';
      dampB.frequency.value = 980;
      const fbB = ctx.createGain();
      fbB.gain.value = 0.18;

      roomInput.connect(delayA);
      delayA.connect(dampA);
      dampA.connect(fbA);
      fbA.connect(delayB);
      dampA.connect(warmBus);

      roomInput.connect(delayB);
      delayB.connect(dampB);
      dampB.connect(fbB);
      fbB.connect(delayA);
      dampB.connect(warmBus);

      warmBus.connect(masterGain);
      masterGain.connect(ctx.destination);

      hammerNoiseBuf = buildHammerNoiseBuffer(ctx);
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function unlock() {
    unlocked = true;
    const audioCtx = ensureContext();
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  const onFirstGesture = () => {
    unlock();
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true, once: true });

  function playNote(freq, { velocity = 0.6, durationSec = 1.45 } = {}) {
    if (!unlocked) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
      return;
    }

    try {
      const now = audioCtx.currentTime;
      const safeFreq = Math.max(110, Math.min(2400, Number(freq) || 440));
      const safeVel = Math.max(0.08, Math.min(1, Number(velocity) || 0.5));
      const safeDur = Math.max(0.4, Math.min(2.6, Number(durationSec) || 1.4));

      // Per-note felt damping low-pass filter (brighter on hammer strike, mellows on decay)
      const noteFilter = audioCtx.createBiquadFilter();
      noteFilter.type = 'lowpass';
      noteFilter.frequency.setValueAtTime(Math.min(3400, safeFreq * 4.2), now);
      noteFilter.frequency.exponentialRampToValueAtTime(Math.max(420, safeFreq * 1.35), now + safeDur * 0.72);
      noteFilter.Q.value = 0.65;

      const noteGain = audioCtx.createGain();
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(safeVel * 0.52, now + 0.011);
      noteGain.gain.exponentialRampToValueAtTime(safeVel * 0.18, now + 0.24);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      // 3-partial felt-piano string model (fundamental + warm octave + faint 3rd harmonic)
      const partials = [
        { ratio: 1.0, detune: -1.1, type: 'triangle', gain: 0.72, decay: 1.0 },
        { ratio: 1.0, detune: 1.2, type: 'sine', gain: 0.56, decay: 1.0 },
        { ratio: 2.0012, detune: 0.6, type: 'sine', gain: 0.22, decay: 0.62 },
        { ratio: 3.004, detune: -0.8, type: 'sine', gain: 0.065, decay: 0.36 },
      ];

      partials.forEach((p) => {
        const osc = audioCtx.createOscillator();
        const pGain = audioCtx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(safeFreq * p.ratio, now);
        osc.detune.setValueAtTime(p.detune, now);
        pGain.gain.setValueAtTime(p.gain, now);
        pGain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur * p.decay);
        osc.connect(pGain);
        pGain.connect(noteFilter);
        osc.start(now);
        osc.stop(now + safeDur * p.decay + 0.04);
      });

      // Soft wool felt hammer thump transient
      if (hammerNoiseBuf) {
        const noiseSrc = audioCtx.createBufferSource();
        noiseSrc.buffer = hammerNoiseBuf;
        const hFilter = audioCtx.createBiquadFilter();
        hFilter.type = 'bandpass';
        hFilter.frequency.setValueAtTime(Math.min(1400, safeFreq * 1.9), now);
        hFilter.Q.value = 1.1;
        const hGain = audioCtx.createGain();
        hGain.gain.setValueAtTime(safeVel * 0.14, now);
        hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        noiseSrc.connect(hFilter);
        hFilter.connect(hGain);
        hGain.connect(noteFilter);
        noiseSrc.start(now);
      }

      noteFilter.connect(noteGain);
      noteGain.connect(masterGain);
      if (roomInput) {
        noteGain.connect(roomInput);
      }
    } catch {
      // Never throw on Web Audio scheduling edge cases
    }
  }

  function attachDrawer(drawerEl, menuToggleBtn) {
    if (!drawerEl) return;

    // Clicking the Menu button itself unlocks Web Audio immediately so subsequent hovers sing right away
    if (menuToggleBtn) {
      const onMenuClick = () => {
        unlock();
        const opening = !drawerEl.classList.contains('is-open');
        if (opening) {
          // Gentle two-note felt-piano welcome whisper when opening the drawer
          const n1 = resolveMenuOptionNote(0);
          const n2 = resolveMenuOptionNote(3);
          playNote(n1.freq, { velocity: 0.42, durationSec: 1.4 });
          window.setTimeout(() => {
            if (drawerEl.classList.contains('is-open')) {
              playNote(n2.freq, { velocity: 0.34, durationSec: 1.5 });
            }
          }, 95);
        }
      };
      menuToggleBtn.addEventListener('click', onMenuClick, { passive: true });
      cleanups.push(() => menuToggleBtn.removeEventListener('click', onMenuClick));
    }

    const optionSelector = '.drawer-nav-link, .drawer-play-btn, .drawer-secondary-link, .drawer-close-btn';
    const getOptions = () => Array.from(drawerEl.querySelectorAll(optionSelector));

    const triggerOptionHover = (el) => {
      if (!drawerEl.classList.contains('is-open')) return;
      if (!el || el === lastHoveredEl) return;
      const now = performance.now();
      if (!shouldTriggerPianoCue(lastHoverAt, now, MENU_HOVER_COOLDOWN_MS)) return;
      lastHoverAt = now;
      lastHoveredEl = el;
      const options = getOptions();
      const idx = Math.max(0, options.indexOf(el));
      const cue = resolveMenuOptionNote(idx);
      playNote(cue.freq, { velocity: cue.velocity, durationSec: cue.durationSec });
    };

    const onPointerOver = (e) => {
      const target = e.target.closest?.(optionSelector);
      if (target) triggerOptionHover(target);
    };

    const onPointerLeave = () => {
      lastHoveredEl = null;
    };

    const onFocusIn = (e) => {
      const target = e.target.closest?.(optionSelector);
      if (target) triggerOptionHover(target);
    };

    drawerEl.addEventListener('pointerover', onPointerOver, { passive: true });
    drawerEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    drawerEl.addEventListener('focusin', onFocusIn, { passive: true });
    cleanups.push(() => {
      drawerEl.removeEventListener('pointerover', onPointerOver);
      drawerEl.removeEventListener('pointerleave', onPointerLeave);
      drawerEl.removeEventListener('focusin', onFocusIn);
    });

    // Subtle felt-piano notes when scrolling inside the menu drawer (wheel + touch scroll)
    const bodyEl = drawerEl.querySelector('.drawer-body') || drawerEl;
    let lastScrollTop = bodyEl.scrollTop || 0;

    const triggerScrollNote = (deltaY) => {
      if (!drawerEl.classList.contains('is-open')) return;
      if (Math.abs(deltaY) < 4) return;
      const now = performance.now();
      if (!shouldTriggerPianoCue(lastScrollAt, now, MENU_SCROLL_COOLDOWN_MS)) return;
      lastScrollAt = now;
      const stepped = stepMenuScrollNote(scrollStep, deltaY);
      scrollStep = stepped.nextStep;
      playNote(stepped.freq, { velocity: stepped.velocity, durationSec: stepped.durationSec });
    };

    const onWheel = (e) => {
      triggerScrollNote(e.deltaY);
    };

    const onScroll = () => {
      const nextTop = bodyEl.scrollTop || 0;
      const delta = nextTop - lastScrollTop;
      lastScrollTop = nextTop;
      if (Math.abs(delta) >= 8) {
        triggerScrollNote(delta);
      }
    };

    bodyEl.addEventListener('wheel', onWheel, { passive: true });
    bodyEl.addEventListener('scroll', onScroll, { passive: true });
    cleanups.push(() => {
      bodyEl.removeEventListener('wheel', onWheel);
      bodyEl.removeEventListener('scroll', onScroll);
    });
  }

  function dispose() {
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
    cleanups.forEach((fn) => fn());
    cleanups = [];
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return { attachDrawer, playNote, dispose };
}
