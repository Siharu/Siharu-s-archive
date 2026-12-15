import {
  resolvePlateFxProfile,
  hash11,
  computeRainTilt,
  evaluateFrequencyWave,
  evaluateNoiseBurst,
  normalizeScrollEnergy,
} from '/gallery-fx-logic.js?v=28';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — ART-DIRECTED PER-PLATE ATMOSPHERIC FX ENGINE
   - Each artwork gets ONE tailored visual mood instead of blanket rain
     or scanlines:
       rain      -> slanting silver rain streaks + puddle ripples
       water     -> shimmering sea caustics + liquid surface ripples
       glitch    -> chromatic RF fracture tears + analog grain
       heat      -> rising thermal ember motes + warm solar shimmer
       frequency -> clean harmonic oscilloscope traces + spectrum comb
       dust      -> floating backlit dust motes + soft sunbeam shaft
       bokeh     -> warm sodium-lamp out-of-focus nocturnal light orbs
       film      -> warm 35mm emulsion light-leak + silver-halide specks
       none      -> completely skipped (pure untouched artwork)
   - Viewport-culled & single-clock driven from studio-engine.js.
═══════════════════════════════════════════════════════════════════════ */

function buildNoiseTileCanvas() {
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const img = tctx.createImageData(tile.width, tile.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() > 0.5 ? 238 : 18;
    const crimsonBias = Math.random() > 0.92;
    d[i] = crimsonBias ? 236 : v;
    d[i + 1] = crimsonBias ? 48 : v;
    d[i + 2] = crimsonBias ? 54 : v;
    d[i + 3] = Math.floor(Math.random() * 140);
  }
  tctx.putImageData(img, 0, 0);
  return tile;
}

function createRainPool(count, seed) {
  const drops = [];
  const total = Math.max(count, 42);
  for (let i = 0; i < total; i++) {
    const s = seed * 13.1 + i * 4.17;
    // 3 distinct depth strata: distant mist needles (0), mid-field rain (1), foreground sharp streaks (2)
    const layer = i % 3;
    const depth = layer === 0
      ? 0.36 + hash11(s + 0.3) * 0.24
      : layer === 1
        ? 0.66 + hash11(s + 0.3) * 0.28
        : 0.96 + hash11(s + 0.3) * 0.38;
    drops.push({
      x: hash11(s + 1.1),
      y: hash11(s + 2.3),
      len: (0.068 + hash11(s + 3.7) * 0.145) * depth,
      speed: (0.58 + hash11(s + 4.9) * 0.78) * depth,
      alpha: (layer === 0 ? 0.16 : layer === 1 ? 0.32 : 0.5) * (0.65 + hash11(s + 5.7) * 0.55),
      width: layer === 0 ? 0.55 : layer === 1 ? 0.85 : 1.2,
      phase: hash11(s + 6.9) * Math.PI * 2,
      layer,
      depth,
    });
  }
  return drops;
}

function createRainBokehPool(count, seed) {
  const beads = [];
  for (let i = 0; i < count; i++) {
    const s = seed * 29.7 + i * 7.13;
    beads.push({
      x: hash11(s + 0.9),
      y: hash11(s + 2.1),
      vy: 0.04 + hash11(s + 3.4) * 0.08,
      radius: 2.2 + hash11(s + 4.8) * 5.2,
      phase: hash11(s + 6.1) * Math.PI * 2,
      alpha: 0.14 + hash11(s + 7.7) * 0.22,
    });
  }
  return beads;
}

function createParticlePool(count, seed) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const s = seed * 17.3 + i * 5.29;
    items.push({
      x: hash11(s + 0.7),
      y: hash11(s + 1.9),
      vx: (hash11(s + 3.1) - 0.5) * 0.045,
      vy: 0.025 + hash11(s + 4.3) * 0.065,
      size: 0.5 + hash11(s + 5.7) * 1.6,
      phase: hash11(s + 6.9) * Math.PI * 2,
      alpha: 0.25 + hash11(s + 8.3) * 0.65,
      warmth: hash11(s + 9.7),
    });
  }
  return items;
}

export function createGalleryFxEngine({ prefersReduced = false } = {}) {
  const noop = {
    registerCards: () => {},
    attachAmbientBackdrop: () => {},
    triggerFilterSweep: () => {},
    setScrollVelocity: () => {},
    renderTick: () => {},
    resize: () => {},
    dispose: () => {},
  };

  if (prefersReduced) return noop;

  const noiseTile = buildNoiseTileCanvas();
  const cards = [];
  let ambientCanvas = null;
  let ambientCtx = null;
  const ambientMotes = createParticlePool(34, 4.9);
  let ambientW = 0;
  let ambientH = 0;

  let elapsed = 0;
  let scrollSpeedRaw = 0;
  let scrollEnergy = 0;
  let scrollSign = 0;
  let filterSweepEnergy = 0;

  function ensureCanvasSize(entry) {
    const rect = entry.mediaEl.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 8 || h < 8) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const cw = Math.round(w * dpr);
    const ch = Math.round(h * dpr);
    if (entry.cw !== cw || entry.ch !== ch) {
      entry.cw = cw;
      entry.ch = ch;
      entry.w = w;
      entry.h = h;
      entry.dpr = dpr;
      entry.canvas.width = cw;
      entry.canvas.height = ch;
    }
    return true;
  }

  function registerCards(figureElements = []) {
    figureElements.forEach((figEl, idx) => {
      const mediaEl = figEl.querySelector('.work-media');
      if (!mediaEl || mediaEl.dataset.fxBound === '1') return;

      const mode = figEl.dataset.shaderMode || mediaEl.dataset.shaderMode || 'dust';
      const profile = resolvePlateFxProfile(mode);

      // Completely exclude opted-out plates (e.g. Last Tower and both CRT TV cutouts)
      if (mediaEl.dataset.fxSkip === 'true' || figEl.dataset.fxSkip === 'true' || profile.effectType === 'none') {
        mediaEl.dataset.fxBound = '1';
        return;
      }
      mediaEl.dataset.fxBound = '1';

      const canvas = document.createElement('canvas');
      canvas.className = 'work-fx-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      mediaEl.appendChild(canvas);

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const seed = (idx + 1) * 1.618;

      const entry = {
        figEl,
        mediaEl,
        canvas,
        ctx,
        mode,
        profile,
        seed,
        cw: 0,
        ch: 0,
        w: 0,
        h: 0,
        dpr: 1,
        hoverTarget: 0,
        hover: 0,
        surge: 0,
        pointerX: 0.5,
        pointerY: 0.5,
        pointerVel: 0,
        drops: profile.rainCount > 0 ? createRainPool(profile.rainCount, seed) : [],
        rainBokeh: profile.rainCount > 0 ? createRainBokehPool(10, seed) : [],
        particles: profile.particleCount > 0 ? createParticlePool(profile.particleCount, seed) : [],
        ripples: [],
        lastRippleAt: 0,
      };

      const canRipple = profile.effectType === 'rain' || profile.effectType === 'water';

      const spawnRipple = (nx, ny, strength = 1) => {
        if (entry.ripples.length > 6) entry.ripples.shift();
        entry.ripples.push({
          x: nx,
          y: ny,
          r: 0.012,
          maxR: (0.1 + hash11(elapsed + nx * 17) * 0.08) * strength,
          alpha: 0.48 * strength,
          speed: 0.24 + hash11(elapsed + ny * 11) * 0.14,
        });
      };

      const onEnter = (e) => {
        entry.hoverTarget = 1;
        entry.surge = Math.max(entry.surge, 0.85);
        figEl.classList.add('is-fx-active');
        const r = mediaEl.getBoundingClientRect();
        if (r.width && r.height) {
          entry.pointerX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          entry.pointerY = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
          if (canRipple) {
            spawnRipple(entry.pointerX, entry.pointerY, 1.1);
          }
        }
      };

      const onLeave = () => {
        entry.hoverTarget = 0;
        figEl.classList.remove('is-fx-active');
      };

      const onMove = (e) => {
        const r = mediaEl.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        const ny = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        const dist = Math.hypot(nx - entry.pointerX, ny - entry.pointerY);
        entry.pointerVel = Math.min(1, entry.pointerVel + dist * 6.0);
        entry.pointerX = nx;
        entry.pointerY = ny;

        if (canRipple && elapsed - entry.lastRippleAt > 0.18 && dist > 0.015) {
          entry.lastRippleAt = elapsed;
          spawnRipple(nx, ny, 0.85);
        }
      };

      figEl.addEventListener('pointerenter', onEnter);
      figEl.addEventListener('pointerleave', onLeave);
      figEl.addEventListener('pointermove', onMove, { passive: true });
      figEl.addEventListener('focus', () => {
        entry.hoverTarget = 1;
        entry.surge = Math.max(entry.surge, 0.72);
        figEl.classList.add('is-fx-active');
      });
      figEl.addEventListener('blur', () => {
        entry.hoverTarget = 0;
        figEl.classList.remove('is-fx-active');
      });

      entry._cleanup = () => {
        figEl.removeEventListener('pointerenter', onEnter);
        figEl.removeEventListener('pointerleave', onLeave);
        figEl.removeEventListener('pointermove', onMove);
      };

      cards.push(entry);
    });
  }

  function attachAmbientBackdrop(canvasEl) {
    if (!canvasEl) return;
    ambientCanvas = canvasEl;
    ambientCtx = canvasEl.getContext('2d');
    resizeAmbient();
  }

  function resizeAmbient() {
    if (!ambientCanvas) return;
    const rect = ambientCanvas.getBoundingClientRect();
    const w = Math.round(rect.width || window.innerWidth);
    const h = Math.round(rect.height || window.innerHeight);
    if (w < 8 || h < 8) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    ambientW = w;
    ambientH = h;
    ambientCanvas.width = Math.round(w * dpr);
    ambientCanvas.height = Math.round(h * dpr);
    if (ambientCtx) ambientCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function triggerFilterSweep(figures = []) {
    filterSweepEnergy = 1.0;
    const targetSet = figures.length ? new Set(figures) : null;
    cards.forEach((entry, i) => {
      if (!targetSet || targetSet.has(entry.figEl)) {
        entry.surge = Math.min(1, 0.78 + (i % 4) * 0.06);
      }
    });
  }

  function setScrollVelocity(pxPerSec) {
    if (!Number.isFinite(pxPerSec)) return;
    scrollSpeedRaw = pxPerSec;
    scrollSign = Math.sign(pxPerSec);
  }

  // ── 1. HIGH-FIDELITY OPTICAL RAIN (Murmuration, Death in the Morning) ─
  function drawCardRain(entry, dt, audioEnergy) {
    const { ctx, w, h, profile, drops, rainBokeh, hover, pointerX, pointerY, surge, seed } = entry;
    const windAngle = computeRainTilt(
      profile.rainAngle,
      (pointerX - 0.5) * (0.4 + hover * 0.85),
      scrollSign * scrollEnergy
    );
    const sinA = Math.sin(windAngle);
    const cosA = Math.cos(windAngle);
    const speedMult = profile.rainSpeed * (1.0 + hover * 0.52 + scrollEnergy * 0.85 + audioEnergy * 0.3 + surge * 0.35);
    const alphaMult = 0.68 + hover * 0.36 + scrollEnergy * 0.22;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    const [r, g, b] = profile.accentRgb;

    // 1. Subtle wind-drifting volumetric rain-mist veil along the lower horizon
    const mistDrift = Math.sin(elapsed * 0.55 + seed) * w * 0.06;
    const mistGrad = ctx.createLinearGradient(mistDrift, h * 0.38, mistDrift + sinA * h * 0.4, h);
    mistGrad.addColorStop(0, 'rgba(182, 206, 228, 0)');
    mistGrad.addColorStop(0.55, `rgba(190, 214, 236, ${(0.045 + hover * 0.045 + audioEnergy * 0.025).toFixed(3)})`);
    mistGrad.addColorStop(1, `rgba(174, 200, 224, ${(0.085 + hover * 0.06).toFixed(3)})`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, h * 0.35, w, h * 0.65);

    // 2. Soft backlit storm light sheen shifting subtly with pointer
    const sheenX = (0.36 + (pointerX - 0.5) * (0.18 + hover * 0.26)) * w;
    const sheen = ctx.createRadialGradient(sheenX, h * 0.22, 0, sheenX, h * 0.22, Math.max(w, h) * 0.58);
    sheen.addColorStop(0, `rgba(214, 232, 248, ${(0.055 + hover * 0.055).toFixed(3)})`);
    sheen.addColorStop(1, 'rgba(214, 232, 248, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // 3. 3-Layer parallax razor-thin tapered rain needles with specular leading tips
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      d.y += d.speed * speedMult * dt;
      d.x += sinA * d.speed * speedMult * dt * 0.65;

      if (d.y > 1.15) {
        d.y = -0.16 - hash11(elapsed * 3.1 + i) * 0.14;
        d.x = hash11(elapsed * 7.3 + i * 2.1 + seed);
        if (d.layer >= 1 && entry.ripples.length < 6 && hash11(elapsed * 13.7 + i) > 0.74) {
          entry.ripples.push({
            x: d.x,
            y: 0.68 + hash11(elapsed + i * 3.3) * 0.27,
            r: 0.006,
            maxR: 0.048 + hash11(i + elapsed) * 0.042,
            alpha: 0.38,
            speed: 0.2,
          });
        }
      }
      if (d.x < -0.15) d.x += 1.3;
      if (d.x > 1.15) d.x -= 1.3;

      let px = d.x * w;
      let py = d.y * h;
      if (hover > 0.04) {
        const dx = d.x - pointerX;
        const dy = d.y - pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.22 && dist > 0.001) {
          const push = (1 - dist / 0.22) * hover * (8 + d.depth * 9);
          px += (dx / dist) * push;
          py += (dy / dist) * push * 0.35;
        }
      }

      const lenPx = d.len * h * (0.95 + scrollEnergy * 0.42 + hover * 0.18);
      const x2 = px + sinA * lenPx;
      const y2 = py + cosA * lenPx;
      const glint = 0.78 + 0.22 * Math.sin(elapsed * 5.2 + d.phase);
      const peakA = Math.min(0.76, d.alpha * alphaMult * glint);

      // Soft optical halo sheath on foreground drops
      if (d.layer === 2 && peakA > 0.24) {
        const halo = ctx.createLinearGradient(px, py, x2, y2);
        halo.addColorStop(0, 'rgba(130, 198, 244, 0)');
        halo.addColorStop(0.75, `rgba(148, 206, 246, ${(peakA * 0.22).toFixed(3)})`);
        halo.addColorStop(1, `rgba(215, 236, 255, ${(peakA * 0.34).toFixed(3)})`);
        ctx.strokeStyle = halo;
        ctx.lineWidth = d.width * 2.8;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Crisp tapered silver-sapphire needle core
      const grad = ctx.createLinearGradient(px, py, x2, y2);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(peakA * 0.55).toFixed(3)})`);
      grad.addColorStop(0.92, `rgba(232, 244, 255, ${(peakA * 0.92).toFixed(3)})`);
      grad.addColorStop(1, `rgba(255, 255, 255, ${peakA.toFixed(3)})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = d.width;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Pinpoint specular raindrop catchlight at leading tip of foreground needles
      if (d.layer === 2) {
        ctx.fillStyle = `rgba(244, 250, 255, ${(peakA * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x2, y2, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Delicate out-of-focus foreground optical rain bokeh droplets
    if (rainBokeh && rainBokeh.length) {
      for (let i = 0; i < rainBokeh.length; i++) {
        const bk = rainBokeh[i];
        bk.y += bk.vy * dt * (1 + hover * 0.65);
        bk.x += sinA * bk.vy * dt * 0.35;
        if (bk.y > 1.08) {
          bk.y = -0.08;
          bk.x = hash11(elapsed * 5.7 + i * 3.1 + seed);
        }
        const bx = bk.x * w;
        const by = bk.y * h;
        const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.4 + bk.phase);
        const rad = bk.radius * (0.9 + hover * 0.25);
        const ba = bk.alpha * pulse * (0.55 + hover * 0.55);
        const orb = ctx.createRadialGradient(bx, by, rad * 0.1, bx, by, rad);
        orb.addColorStop(0, `rgba(236, 246, 255, ${(ba * 0.55).toFixed(3)})`);
        orb.addColorStop(0.7, `rgba(176, 212, 240, ${(ba * 0.28).toFixed(3)})`);
        orb.addColorStop(0.9, `rgba(220, 240, 255, ${(ba * 0.52).toFixed(3)})`);
        orb.addColorStop(1, 'rgba(176, 212, 240, 0)');
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawRipples(entry, dt, 206, 226, 244, false);
    ctx.restore();
  }

  function drawRipples(entry, dt, r, g, b, luminousWarm) {
    const { ctx, w, h, hover } = entry;
    for (let i = entry.ripples.length - 1; i >= 0; i--) {
      const rp = entry.ripples[i];
      rp.r += rp.speed * dt;
      const t = rp.r / rp.maxR;
      if (t >= 1) {
        entry.ripples.splice(i, 1);
        continue;
      }
      const fade = (1 - t) * (1 - t) * rp.alpha * (0.62 + hover * 0.55);
      const rx = rp.r * w;
      const ry = rp.r * w * 0.34;

      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.82, fade).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(rp.x * w, rp.y * h, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (luminousWarm && t > 0.15) {
        ctx.strokeStyle = `rgba(255, 224, 174, ${(fade * 0.55).toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(rp.x * w, rp.y * h, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // ── 2. WATER SHIMMER & CAUSTICS (Dawning Sunset, Everlasting Paradise, Serphiric Bloom) ──
  function drawCardWater(entry, dt, audioEnergy) {
    const { ctx, w, h, particles, hover, pointerX, pointerY, seed } = entry;
    ctx.save();

    // Soft luminous horizontal sea-glint ribbons across lower water plane
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const yNorm = 0.54 + (p.y * 0.43);
      const driftX = (p.x + Math.sin(elapsed * (0.45 + p.vy * 4) + p.phase) * 0.04 + 1) % 1;
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(elapsed * (1.8 + p.size * 0.9) + p.phase + seed), 2.2);
      const glintW = w * (0.04 + p.size * 0.045) * (0.75 + pulse * 0.5 + hover * 0.35);
      const glintH = 1.2 + p.size * 0.65;
      const cx = driftX * w;
      const cy = yNorm * h;
      const alpha = (0.14 + pulse * 0.36 + hover * 0.18 + audioEnergy * 0.12) * p.alpha;

      const grad = ctx.createLinearGradient(cx - glintW * 0.5, cy, cx + glintW * 0.5, cy);
      const rgb = p.warmth > 0.55 ? '255, 226, 176' : '206, 232, 248';
      grad.addColorStop(0, `rgba(${rgb}, 0)`);
      grad.addColorStop(0.5, `rgba(${rgb}, ${Math.min(0.75, alpha).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);

      ctx.fillStyle = grad;
      ctx.fillRect(cx - glintW * 0.5, cy - glintH * 0.5, glintW, glintH);
    }

    // Gentle moving horizon mist reflection band
    const mistY = h * (0.56 + Math.sin(elapsed * 0.65 + seed) * 0.02);
    const mistGrad = ctx.createLinearGradient(0, mistY - h * 0.1, 0, mistY + h * 0.12);
    mistGrad.addColorStop(0, 'rgba(218, 236, 248, 0)');
    mistGrad.addColorStop(0.5, `rgba(232, 242, 250, ${(0.07 + hover * 0.08).toFixed(3)})`);
    mistGrad.addColorStop(1, 'rgba(218, 236, 248, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, mistY - h * 0.1, w, h * 0.22);

    // Subtle periodic natural water ring on the sea surface
    if (entry.ripples.length < 3 && hash11(Math.floor(elapsed * 1.4) + seed * 11) > 0.88) {
      if (elapsed - entry.lastRippleAt > 1.35) {
        entry.lastRippleAt = elapsed;
        entry.ripples.push({
          x: 0.18 + hash11(elapsed * 2.7 + seed) * 0.64,
          y: 0.62 + hash11(elapsed * 5.3 + seed) * 0.28,
          r: 0.01,
          maxR: 0.085,
          alpha: 0.42,
          speed: 0.14,
        });
      }
    }

    // Interactive sun-reflection shimmer near pointer on hover
    if (hover > 0.04) {
      const px = pointerX * w;
      const py = pointerY * h;
      const glow = ctx.createRadialGradient(px, py, 0, px, py, Math.max(w, h) * 0.22);
      glow.addColorStop(0, `rgba(255, 234, 198, ${(hover * 0.18).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255, 234, 198, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    drawRipples(entry, dt, 212, 234, 248, true);
    ctx.restore();
  }

  // ── 3. HARMONIC FREQUENCY WAVE (Dream) ───────────────────────────────
  function drawCardFrequency(entry, audioEnergy) {
    const { ctx, w, h, profile, hover, pointerX, pointerY, surge } = entry;
    const bands = profile.freqBands || 3;
    const activeEnergy = Math.min(1, hover * 0.8 + audioEnergy * 0.9 + scrollEnergy * 0.6 + surge * 0.8);
    const baseOpacity = 0.46 + activeEnergy * 0.48;

    ctx.save();
    const centerBaseY = hover > 0.08
      ? h * (0.64 * (1 - hover * 0.48) + pointerY * (hover * 0.48))
      : h * 0.62;

    if (hover > 0.08) {
      const cx = pointerX * w;
      const cy = pointerY * h;
      const pulse = 1 + Math.sin(elapsed * 4.8 + entry.seed) * 0.1;
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const rad = (16 + rIdx * 15) * pulse * (0.75 + hover * 0.4);
        ctx.strokeStyle = rIdx === 0
          ? `rgba(232, 59, 59, ${(hover * 0.58).toFixed(3)})`
          : `rgba(243, 241, 236, ${(hover * 0.3).toFixed(3)})`;
        ctx.lineWidth = rIdx === 0 ? 1.2 : 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const ampPx = h * (0.065 + activeEnergy * 0.075);
    const samples = 64;
    const [ar, ag, ab] = profile.accentRgb;
    const [sr, sg, sb] = profile.secondaryRgb;

    for (let b = 0; b < bands; b++) {
      const bandOffset = (b - (bands - 1) * 0.5) * (10 + hover * 14);
      const isCrimsonTrace = b === 0;
      const strokeRgb = isCrimsonTrace ? [sr, sg, sb] : [ar, ag, ab];
      const traceAlpha = Math.min(0.92, baseOpacity * (isCrimsonTrace ? 0.95 : 0.58 - b * 0.08));

      const pts = [];
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const wave = evaluateFrequencyWave(u, {
          time: elapsed,
          seed: entry.seed,
          bandIndex: b,
          hover,
          audioEnergy,
          scrollEnergy: Math.max(scrollEnergy, surge),
          pointerX,
        });
        pts.push([u * w, centerBaseY + bandOffset + wave * ampPx]);
      }

      ctx.strokeStyle = `rgba(6, 6, 10, ${(traceAlpha * 0.38).toFixed(3)})`;
      ctx.lineWidth = isCrimsonTrace ? 3.0 : 2.0;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();

      ctx.strokeStyle = `rgba(${strokeRgb[0]}, ${strokeRgb[1]}, ${strokeRgb[2]}, ${traceAlpha.toFixed(3)})`;
      ctx.lineWidth = isCrimsonTrace ? 1.65 + hover * 0.5 : 1.0;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();
    }

    // Subtle bottom phosphor spectrum bars
    const barCount = 26;
    const padX = w * 0.06;
    const usableW = w - padX * 2;
    const stepX = usableW / (barCount - 1);
    for (let i = 0; i < barCount; i++) {
      const u = i / (barCount - 1);
      const level = Math.abs(
        evaluateFrequencyWave(u, {
          time: elapsed * 1.35,
          seed: entry.seed + 3.1,
          bandIndex: 1,
          hover,
          audioEnergy,
          scrollEnergy,
          pointerX,
        })
      );
      const barH = 3 + level * (16 + hover * 20 + audioEnergy * 18);
      const x = padX + i * stepX;
      const isHot = Math.abs(u - pointerX) < 0.16 && hover > 0.08;
      ctx.strokeStyle = isHot
        ? `rgba(232, 59, 59, ${(0.72 + hover * 0.25).toFixed(3)})`
        : `rgba(243, 241, 236, ${(0.28 + level * 0.45).toFixed(3)})`;
      ctx.lineWidth = isHot ? 1.7 : 1.1;
      ctx.beginPath();
      ctx.moveTo(x, h - 6);
      ctx.lineTo(x, h - 6 - barH);
      ctx.stroke();
    }

    ctx.restore();
  }

  // ── 4. CHROMATIC RF GLITCH & STATIC (Mindspace, The Strangest Dreams) ─
  function drawCardGlitch(entry) {
    const { ctx, w, h, profile, hover, surge } = entry;
    const burst = evaluateNoiseBurst({
      time: elapsed,
      seed: entry.seed,
      hover,
      scrollEnergy,
      surge,
      noiseWeight: profile.noiseWeight || 0.9,
    });

    if (burst.grainAlpha < 0.02 && !burst.slices.length && hover < 0.05) return;

    ctx.save();

    if (noiseTile && burst.grainAlpha > 0.02) {
      const ox = Math.floor(hash11(elapsed * 29.3 + entry.seed) * noiseTile.width);
      const oy = Math.floor(hash11(elapsed * 37.1 + entry.seed * 2) * noiseTile.height);
      const pattern = ctx.createPattern(noiseTile, 'repeat');
      if (pattern) {
        ctx.globalAlpha = Math.min(0.42, burst.grainAlpha * (0.78 + hover * 0.72 + surge * 0.55));
        ctx.translate(-ox, -oy);
        ctx.fillStyle = pattern;
        ctx.fillRect(ox, oy, w + ox, h + oy);
        ctx.setTransform(entry.dpr, 0, 0, entry.dpr, 0, 0);
      }
    }

    for (let i = 0; i < burst.slices.length; i++) {
      const s = burst.slices[i];
      const y = s.yNorm * h;
      const sh = Math.max(2, s.heightNorm * h);

      ctx.fillStyle = `rgba(8, 8, 12, ${(s.alpha * 0.34).toFixed(3)})`;
      ctx.fillRect(0, y, w, sh * 0.7);

      ctx.fillStyle = `rgba(232, 59, 59, ${(s.alpha * 0.62).toFixed(3)})`;
      ctx.fillRect(Math.max(0, s.shiftPx), y, w * 0.85, sh * 0.48);

      ctx.fillStyle = `rgba(118, 226, 244, ${(s.alpha * 0.45).toFixed(3)})`;
      ctx.fillRect(Math.min(0, -s.chromaPx * 1.5), y + sh * 0.34, w * 0.9, sh * 0.32);

      ctx.fillStyle = `rgba(250, 248, 244, ${(s.alpha * 0.65).toFixed(3)})`;
      ctx.fillRect(0, y + sh * 0.16, w, 1.1);
    }

    if (hover > 0.06) {
      const inset = 10 - hover * 4;
      const tick = 10 + hover * 6;
      ctx.strokeStyle = `rgba(232, 59, 59, ${(hover * 0.78).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(inset, inset + tick);
      ctx.lineTo(inset, inset);
      ctx.lineTo(inset + tick, inset);
      ctx.moveTo(w - inset - tick, inset);
      ctx.lineTo(w - inset, inset);
      ctx.lineTo(w - inset, inset + tick);
      ctx.moveTo(inset, h - inset - tick);
      ctx.lineTo(inset, h - inset);
      ctx.lineTo(inset + tick, h - inset);
      ctx.moveTo(w - inset - tick, h - inset);
      ctx.lineTo(w - inset, h - inset);
      ctx.lineTo(w - inset, h - inset - tick);
      ctx.stroke();
    }

    ctx.restore();
  }

  // ── 5. SOLAR HEAT & RISING EMBERS (Scorching) ────────────────────────
  function drawCardHeat(entry, dt, audioEnergy) {
    const { ctx, w, h, particles, hover, pointerX, pointerY, seed } = entry;
    ctx.save();

    // Warm radiant solar corona glow drifting near upper-center / pointer
    const gx = (0.5 + (pointerX - 0.5) * (0.2 + hover * 0.6)) * w;
    const gy = (0.36 + (pointerY - 0.5) * (0.15 + hover * 0.5)) * h;
    const rad = Math.max(w, h) * (0.42 + hover * 0.16);
    const sunGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
    sunGrad.addColorStop(0, `rgba(255, 194, 112, ${(0.18 + hover * 0.16 + audioEnergy * 0.08).toFixed(3)})`);
    sunGrad.addColorStop(0.55, `rgba(238, 108, 52, ${(0.08 + hover * 0.08).toFixed(3)})`);
    sunGrad.addColorStop(1, 'rgba(238, 108, 52, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    // Rising shimmering heat-convection wisps
    for (let b = 0; b < 3; b++) {
      const yBase = h * (0.55 + b * 0.15);
      ctx.strokeStyle = `rgba(255, 212, 146, ${(0.1 + hover * 0.14).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const wave = Math.sin(u * 12 + elapsed * (2.6 + b * 0.5) + seed) * (3 + hover * 5) * Math.sin(u * Math.PI);
        const x = u * w;
        const y = yBase + wave;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Rising glowing ember sparks
    const riseMult = 1 + hover * 0.9 + scrollEnergy * 0.8;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y -= p.vy * riseMult * dt * 1.4;
      p.x += (Math.sin(elapsed * 2.2 + p.phase) * 0.035 + p.vx) * dt;
      if (p.y < -0.06) {
        p.y = 1.06;
        p.x = hash11(elapsed * 4.3 + i * 2.7 + seed);
      }
      const px = p.x * w;
      const py = p.y * h;
      const flicker = 0.55 + 0.45 * Math.sin(elapsed * 6.5 + p.phase);
      const a = Math.min(0.88, p.alpha * flicker * (0.65 + hover * 0.45));
      const r = 1.1 + p.size * 1.15;

      const glow = ctx.createRadialGradient(px, py, 0, px, py, r * 3.2);
      glow.addColorStop(0, `rgba(255, 232, 178, ${a.toFixed(3)})`);
      glow.addColorStop(0.4, `rgba(252, 134, 62, ${(a * 0.55).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(252, 134, 62, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ── 6. ATMOSPHERIC DUST MOTES & SUNBEAM SHAFT (Her View, Nibius) ─────
  function drawCardDust(entry, dt) {
    const { ctx, w, h, particles, hover, pointerX, pointerY, seed } = entry;
    ctx.save();

    // Soft slanted volumetric skylight beam shifting subtly with pointer
    const shift = (pointerX - 0.5) * w * (0.14 + hover * 0.18) + Math.sin(elapsed * 0.35 + seed) * w * 0.04;
    ctx.save();
    const beamGrad = ctx.createLinearGradient(w * 0.15 + shift, 0, w * 0.72 + shift, h);
    beamGrad.addColorStop(0, `rgba(246, 240, 224, ${(0.12 + hover * 0.11).toFixed(3)})`);
    beamGrad.addColorStop(0.55, `rgba(222, 230, 242, ${(0.05 + hover * 0.06).toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(222, 230, 242, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.08 + shift, 0);
    ctx.lineTo(w * 0.44 + shift, 0);
    ctx.lineTo(w * 0.88 + shift, h);
    ctx.lineTo(w * 0.36 + shift, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Floating backlit atmospheric dust motes
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += (Math.sin(elapsed * 0.65 + p.phase) * 0.018 + p.vx * 0.4) * dt;
      p.y += (Math.cos(elapsed * 0.52 + p.phase * 1.3) * 0.015 - p.vy * 0.22) * dt;
      if (p.y < -0.05) p.y = 1.05;
      if (p.y > 1.05) p.y = -0.05;
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;

      let px = p.x * w;
      let py = p.y * h;
      if (hover > 0.04) {
        const dx = p.x - pointerX;
        const dy = p.y - pointerY;
        const d = Math.hypot(dx, dy);
        if (d < 0.28 && d > 0.001) {
          const push = (1 - d / 0.28) * hover * 14;
          px += (dx / d) * push;
          py += (dy / d) * push;
        }
      }

      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * (1.4 + p.size) + p.phase);
      const a = Math.min(0.85, p.alpha * twinkle * (0.55 + hover * 0.45));
      const r = 0.9 + p.size * 1.1;

      const mote = ctx.createRadialGradient(px, py, 0, px, py, r * 2.6);
      mote.addColorStop(0, `rgba(252, 248, 238, ${a.toFixed(3)})`);
      mote.addColorStop(1, 'rgba(252, 248, 238, 0)');
      ctx.fillStyle = mote;
      ctx.beginPath();
      ctx.arc(px, py, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ── 7. NOCTURNAL SODIUM BOKEH ORBS (Strangers, Hard Life) ────────────
  function drawCardBokeh(entry, dt, audioEnergy) {
    const { ctx, w, h, particles, hover, pointerX, pointerY } = entry;
    ctx.save();

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += (Math.sin(elapsed * 0.42 + p.phase) * 0.012 + p.vx * 0.25) * dt;
      p.y += (Math.cos(elapsed * 0.36 + p.phase) * 0.01 - p.vy * 0.14) * dt;
      if (p.y < -0.1) p.y = 1.1;
      if (p.x < -0.1) p.x = 1.1;
      if (p.x > 1.1) p.x = -0.1;

      const parallaxX = (pointerX - 0.5) * hover * (10 + p.size * 12);
      const parallaxY = (pointerY - 0.5) * hover * (8 + p.size * 10);
      const px = p.x * w + parallaxX;
      const py = p.y * h + parallaxY;
      const breathe = 0.85 + 0.15 * Math.sin(elapsed * 1.6 + p.phase) + audioEnergy * 0.18;
      const radius = (8 + p.size * 14) * breathe;
      const alpha = (0.14 + p.alpha * 0.18 + hover * 0.14) * (0.75 + 0.25 * Math.sin(elapsed * 2.1 + p.phase));

      const rgb = p.warmth > 0.35 ? '255, 192, 108' : '244, 128, 86';
      const orb = ctx.createRadialGradient(px, py, radius * 0.15, px, py, radius);
      orb.addColorStop(0, `rgba(255, 236, 196, ${(alpha * 0.95).toFixed(3)})`);
      orb.addColorStop(0.65, `rgba(${rgb}, ${(alpha * 0.55).toFixed(3)})`);
      orb.addColorStop(0.88, `rgba(${rgb}, ${(alpha * 0.72).toFixed(3)})`);
      orb.addColorStop(1, `rgba(${rgb}, 0)`);

      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ── 8. ARCHIVAL 35MM FILM LIGHT-LEAK & EMULSION (Primo, Happy Birthday Kat) ──
  function drawCardFilm(entry, dt) {
    const { ctx, w, h, particles, hover, pointerX, seed } = entry;
    ctx.save();

    // Soft warm amber/rose celluloid light-leak breathing along frame edge
    const leakPulse = 0.55 + 0.45 * Math.sin(elapsed * 0.9 + seed * 2.3);
    const leakSide = seed % 2 > 1 ? w : 0;
    const leakX = hover > 0.08 ? leakSide * (1 - hover * 0.35) + pointerX * w * (hover * 0.35) : leakSide;
    const leakRad = Math.max(w, h) * (0.55 + hover * 0.2);
    const leak = ctx.createRadialGradient(leakX, h * 0.38, 0, leakX, h * 0.38, leakRad);
    const leakAlpha = (0.12 + leakPulse * 0.11 + hover * 0.14);
    leak.addColorStop(0, `rgba(252, 168, 104, ${leakAlpha.toFixed(3)})`);
    leak.addColorStop(0.45, `rgba(224, 82, 74, ${(leakAlpha * 0.45).toFixed(3)})`);
    leak.addColorStop(1, 'rgba(224, 82, 74, 0)');
    ctx.fillStyle = leak;
    ctx.fillRect(0, 0, w, h);

    // Whisper-fine drifting archival emulsion specks (subtle silver-halide flecks)
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y += p.vy * dt * 0.08;
      if (p.y > 1) p.y -= 1;
      const blink = hash11(Math.floor(elapsed * 6) + i * 7.3 + seed);
      if (blink < 0.78 && hover < 0.2) continue;
      const px = ((p.x + hash11(Math.floor(elapsed * 4) + i) * 0.01) % 1) * w;
      const py = p.y * h;
      ctx.fillStyle = `rgba(250, 240, 224, ${(0.22 + hover * 0.26).toFixed(3)})`;
      ctx.fillRect(px, py, 1.3, 1.3);
    }

    // Warm darkroom vignette framing on hover
    if (hover > 0.05) {
      const pad = 12 - hover * 3;
      ctx.strokeStyle = `rgba(246, 218, 182, ${(hover * 0.48).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    }

    ctx.restore();
  }

  // ── CALM GALLERY CHAMBER BACKDROP (NO GLOBAL RAIN!) ──────────────────
  function drawAmbientGalleryAtmosphere(dt, audioEnergy) {
    if (!ambientCanvas || !ambientCtx || !ambientW || !ambientH) return;
    const parentView = ambientCanvas.closest('.spa-view');
    if (parentView && parentView.hidden) return;

    const ctx = ambientCtx;
    ctx.clearRect(0, 0, ambientW, ambientH);

    ctx.save();
    // Ultra-subtle drifting obsidian light motes (calm gallery atmosphere, zero rain)
    for (let i = 0; i < ambientMotes.length; i++) {
      const m = ambientMotes[i];
      m.y -= (m.vy * 0.14 + scrollEnergy * 0.04) * dt;
      m.x += Math.sin(elapsed * 0.35 + m.phase) * 0.008 * dt;
      if (m.y < -0.04) m.y = 1.04;
      if (m.x < -0.04) m.x = 1.04;
      if (m.x > 1.04) m.x = -0.04;

      const x = m.x * ambientW;
      const y = m.y * ambientH;
      const tw = 0.4 + 0.6 * Math.sin(elapsed * 1.1 + m.phase);
      const a = m.alpha * tw * (0.16 + audioEnergy * 0.14 + filterSweepEnergy * 0.18);
      ctx.fillStyle = m.warmth > 0.82
        ? `rgba(232, 59, 59, ${a.toFixed(3)})`
        : `rgba(243, 241, 236, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 0.8 + m.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderTick(dt, { audioEnergy = 0 } = {}) {
    if (document.hidden) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    elapsed += safeDt;

    const targetScroll = normalizeScrollEnergy(scrollSpeedRaw);
    scrollSpeedRaw *= Math.exp(-8.5 * safeDt);
    scrollEnergy += (targetScroll - scrollEnergy) * (1 - Math.exp(-9.0 * safeDt));
    filterSweepEnergy *= Math.exp(-3.4 * safeDt);

    drawAmbientGalleryAtmosphere(safeDt, audioEnergy);

    const vh = window.innerHeight || 900;
    const smoothHover = 1 - Math.exp(-7.5 * safeDt);

    for (let i = 0; i < cards.length; i++) {
      const entry = cards[i];
      if (entry.figEl.classList.contains('is-hidden')) continue;
      const spaView = entry.figEl.closest('.spa-view');
      if (spaView && spaView.hidden) continue;

      const rect = entry.mediaEl.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) continue;
      if (rect.bottom < -80 || rect.top > vh + 80) continue;

      if (!ensureCanvasSize(entry)) continue;

      entry.hover += (entry.hoverTarget - entry.hover) * smoothHover;
      entry.surge *= Math.exp(-3.2 * safeDt);
      entry.pointerVel *= Math.exp(-5.0 * safeDt);

      const { ctx, w, h, dpr } = entry;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      switch (entry.profile.effectType) {
        case 'rain':
          drawCardRain(entry, safeDt, audioEnergy);
          break;
        case 'water':
          drawCardWater(entry, safeDt, audioEnergy);
          break;
        case 'frequency':
          drawCardFrequency(entry, audioEnergy);
          break;
        case 'glitch':
          drawCardGlitch(entry);
          break;
        case 'heat':
          drawCardHeat(entry, safeDt, audioEnergy);
          break;
        case 'bokeh':
          drawCardBokeh(entry, safeDt, audioEnergy);
          break;
        case 'film':
          drawCardFilm(entry, safeDt);
          break;
        case 'dust':
          drawCardDust(entry, safeDt);
          break;
        default:
          break;
      }
    }
  }

  function resize() {
    resizeAmbient();
    cards.forEach((entry) => {
      entry.cw = 0;
      entry.ch = 0;
    });
  }

  window.addEventListener('resize', resize, { passive: true });

  function dispose() {
    window.removeEventListener('resize', resize);
    cards.forEach((entry) => {
      entry._cleanup?.();
      entry.canvas.remove();
    });
    cards.length = 0;
  }

  return {
    registerCards,
    attachAmbientBackdrop,
    triggerFilterSweep,
    setScrollVelocity,
    renderTick,
    resize,
    dispose,
  };
}
