import {
  resolvePlateFxProfile,
  hash11,
  computeRainTilt,
  evaluateFrequencyWave,
  evaluateNoiseBurst,
  normalizeScrollEnergy,
} from '/gallery-fx-logic.js?v=23';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — GALLERY NOISE · FREQUENCY · RAIN ATMOSPHERIC FX ENGINE
   - Renders crisp, hardware-agnostic Canvas 2D overlays directly inside
     every gallery & exhibition artwork card (.work-media) plus a subtle
     ambient rain & carrier-frequency field on the Full Exhibition view.
   - Viewport-culled & single-clock driven from studio-engine.js.
   - Reacts organically to pointer position/velocity, hover lock-on,
     scroll velocity, filter sweeps, and live FM Radio audio energy.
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
  for (let i = 0; i < count; i++) {
    const s = seed * 13.1 + i * 4.17;
    const depth = 0.45 + hash11(s + 0.3) * 0.85;
    drops.push({
      x: hash11(s + 1.1),
      y: hash11(s + 2.3),
      len: (0.075 + hash11(s + 3.7) * 0.13) * depth,
      speed: (0.52 + hash11(s + 4.9) * 0.72) * depth,
      alpha: (0.18 + hash11(s + 5.7) * 0.48) * Math.min(1, depth),
      width: depth > 0.95 ? 1.45 : 0.95,
      depth,
    });
  }
  return drops;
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
  let ambientDrops = createRainPool(52, 7.7);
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
      mediaEl.dataset.fxBound = '1';

      const canvas = document.createElement('canvas');
      canvas.className = 'work-fx-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      mediaEl.appendChild(canvas);

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const mode = figEl.dataset.shaderMode || mediaEl.dataset.shaderMode || 'focus';
      const profile = resolvePlateFxProfile(mode);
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
        drops: createRainPool(profile.rainCount, seed),
        ripples: [],
        lastRippleAt: 0,
      };

      const spawnRipple = (nx, ny, strength = 1) => {
        if (entry.ripples.length > 7) entry.ripples.shift();
        entry.ripples.push({
          x: nx,
          y: ny,
          r: 0.012,
          maxR: (0.11 + hash11(elapsed + nx * 17) * 0.09) * strength,
          alpha: 0.52 * strength,
          speed: 0.28 + hash11(elapsed + ny * 11) * 0.16,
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
          if (profile.rainWeight > 0.3) {
            spawnRipple(entry.pointerX, entry.pointerY, 1.15);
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

        if (profile.rainWeight > 0.25 && elapsed - entry.lastRippleAt > 0.16 && dist > 0.015) {
          entry.lastRippleAt = elapsed;
          spawnRipple(nx, ny, 0.9);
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

  function drawCardRain(entry, dt, audioEnergy) {
    const { ctx, w, h, profile, drops, hover, pointerX, pointerY, surge } = entry;
    const weight = profile.rainWeight;
    if (weight <= 0.05) return;

    const windAngle = computeRainTilt(
      profile.rainAngle,
      (pointerX - 0.5) * (0.4 + hover * 0.9),
      scrollSign * scrollEnergy
    );
    const sinA = Math.sin(windAngle);
    const cosA = Math.cos(windAngle);
    const speedMult = profile.rainSpeed * (1.05 + hover * 0.65 + scrollEnergy * 1.05 + audioEnergy * 0.45 + surge * 0.45);
    const alphaMult = weight * (0.62 + hover * 0.48 + scrollEnergy * 0.3 + audioEnergy * 0.25);

    ctx.save();
    ctx.lineCap = 'round';
    const [r, g, b] = profile.accentRgb;

    // Subtle atmospheric storm mist & rain-sheet darkening band at top/bottom for rain-heavy plates
    if (weight >= 0.65) {
      const mistGrad = ctx.createLinearGradient(0, 0, 0, h);
      mistGrad.addColorStop(0, `rgba(10, 14, 22, ${(0.22 + hover * 0.1).toFixed(3)})`);
      mistGrad.addColorStop(0.45, 'rgba(10, 14, 22, 0)');
      mistGrad.addColorStop(1, `rgba(8, 10, 16, ${(0.34 + hover * 0.12).toFixed(3)})`);
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, 0, w, h);
    }

    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      d.y += d.speed * speedMult * dt;
      d.x += sinA * d.speed * speedMult * dt * 0.68;

      if (d.y > 1.15) {
        d.y = -0.15 - hash11(elapsed * 3.1 + i) * 0.12;
        d.x = hash11(elapsed * 7.3 + i * 2.1 + entry.seed);
        if (weight > 0.5 && entry.ripples.length < 7 && hash11(elapsed * 13.7 + i) > 0.72) {
          entry.ripples.push({
            x: d.x,
            y: 0.58 + hash11(elapsed + i * 3.3) * 0.35,
            r: 0.008,
            maxR: 0.068 + hash11(i + elapsed) * 0.055,
            alpha: 0.58,
            speed: 0.24,
          });
        }
      }
      if (d.x < -0.15) d.x += 1.3;
      if (d.x > 1.15) d.x -= 1.3;

      // Aerodynamic deflection near hovered pointer
      let px = d.x * w;
      let py = d.y * h;
      if (hover > 0.04) {
        const dx = d.x - pointerX;
        const dy = d.y - pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.24 && dist > 0.001) {
          const push = (1 - dist / 0.24) * hover * 18;
          px += (dx / dist) * push;
          py += (dy / dist) * push * 0.45;
        }
      }

      const lenPx = d.len * h * (0.95 + scrollEnergy * 0.55 + hover * 0.25);
      const x2 = px + sinA * lenPx;
      const y2 = py + cosA * lenPx;
      const peakA = Math.min(0.92, d.alpha * alphaMult);

      // Dual-tone contrast: subtle dark shadow line + crisp luminous rain streak (visible on bright AND dark art)
      ctx.strokeStyle = `rgba(6, 10, 18, ${(peakA * 0.38).toFixed(3)})`;
      ctx.lineWidth = d.width + 1.1;
      ctx.beginPath();
      ctx.moveTo(px + 1, py);
      ctx.lineTo(x2 + 1, y2);
      ctx.stroke();

      const grad = ctx.createLinearGradient(px, py, x2, y2);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
      grad.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, ${(peakA * 0.72).toFixed(3)})`);
      grad.addColorStop(1, `rgba(248, 252, 255, ${peakA.toFixed(3)})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = d.width;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Tiny specular raindrop tip bead on foreground drops
      if (d.depth > 1.0 && peakA > 0.35) {
        ctx.fillStyle = `rgba(250, 252, 255, ${(peakA * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x2, y2, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Expanding elliptical raindrop / cursor impact ripples with dark-rim + bright-core contrast
    for (let i = entry.ripples.length - 1; i >= 0; i--) {
      const rp = entry.ripples[i];
      rp.r += rp.speed * dt;
      const t = rp.r / rp.maxR;
      if (t >= 1) {
        entry.ripples.splice(i, 1);
        continue;
      }
      const fade = (1 - t) * (1 - t) * rp.alpha * (0.68 + hover * 0.55);
      const rx = rp.r * w;
      const ry = rp.r * w * 0.38;

      ctx.strokeStyle = `rgba(6, 8, 14, ${(fade * 0.45).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(rp.x * w, rp.y * h + 1, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.9, fade).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(rp.x * w, rp.y * h, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (t > 0.18) {
        ctx.strokeStyle = `rgba(232, 59, 59, ${(fade * 0.58).toFixed(3)})`;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(rp.x * w, rp.y * h, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Diagonal wet glass sheen sweep on hover
    if (hover > 0.04 && weight > 0.45) {
      const sweepX = ((elapsed * 0.34 + entry.seed) % 1.8) - 0.4;
      const gx = sweepX * w;
      const sheen = ctx.createLinearGradient(gx - w * 0.2, 0, gx + w * 0.2, h);
      sheen.addColorStop(0, 'rgba(218, 234, 248, 0)');
      sheen.addColorStop(0.5, `rgba(218, 234, 248, ${(hover * 0.14).toFixed(3)})`);
      sheen.addColorStop(1, 'rgba(218, 234, 248, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  function drawCardFrequency(entry, audioEnergy) {
    const { ctx, w, h, profile, hover, pointerX, pointerY, surge } = entry;
    const weight = profile.freqWeight;
    if (weight <= 0.08) return;

    const bands = profile.freqBands;
    const activeEnergy = Math.min(1, hover * 0.8 + audioEnergy * 0.9 + scrollEnergy * 0.65 + surge * 0.85);
    const baseOpacity = weight * (0.42 + activeEnergy * 0.54);

    ctx.save();

    // Resonant vertical frequency tuner scan-beam sweeping across plate
    const beamSpeed = 0.17 + hover * 0.18 + audioEnergy * 0.12;
    const beamU = hover > 0.15
      ? pointerX * 0.82 + ((elapsed * beamSpeed + entry.seed) % 1) * 0.18
      : (elapsed * beamSpeed + entry.seed * 0.37) % 1;
    const beamX = beamU * w;
    const beamHalf = 18 + hover * 34;
    const beamGrad = ctx.createLinearGradient(beamX - beamHalf, 0, beamX + beamHalf, 0);
    beamGrad.addColorStop(0, 'rgba(232, 59, 59, 0)');
    beamGrad.addColorStop(0.5, `rgba(232, 59, 59, ${(baseOpacity * 0.28).toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(232, 59, 59, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(beamX - beamHalf, 0, beamHalf * 2, h);

    // Fine vertical carrier hairline + resonant phase circle on hover
    ctx.strokeStyle = `rgba(248, 246, 242, ${(baseOpacity * 0.36).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(beamX, 0);
    ctx.lineTo(beamX, h);
    ctx.stroke();

    const centerBaseY = hover > 0.08
      ? h * (0.72 * (1 - hover * 0.52) + pointerY * (hover * 0.52))
      : h * (profile.primary === 'frequency' ? 0.52 : 0.8);

    // Phase-lock concentric harmonic rings around pointer intersection
    if (hover > 0.08 && weight >= 0.4) {
      const cx = pointerX * w;
      const cy = pointerY * h;
      const pulse = 1 + Math.sin(elapsed * 5.2 + entry.seed) * 0.12;
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const rad = (18 + rIdx * 16) * pulse * (0.7 + hover * 0.45);
        ctx.strokeStyle = rIdx === 0
          ? `rgba(232, 59, 59, ${(hover * 0.62).toFixed(3)})`
          : `rgba(243, 241, 236, ${(hover * 0.34).toFixed(3)})`;
        ctx.lineWidth = rIdx === 0 ? 1.25 : 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Subtle horizontal oscilloscope graticule line behind waves
    ctx.strokeStyle = `rgba(10, 10, 14, ${(baseOpacity * 0.45).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.05, centerBaseY);
    ctx.lineTo(w * 0.95, centerBaseY);
    ctx.stroke();

    // Multi-harmonic oscilloscope carrier traces with crisp dark backing for 100% legibility on bright art
    const ampPx = h * (0.055 + weight * 0.052 + activeEnergy * 0.082);
    const samples = 64;
    const [ar, ag, ab] = profile.accentRgb;
    const [sr, sg, sb] = profile.secondaryRgb;

    for (let b = 0; b < bands; b++) {
      const bandOffset = (b - (bands - 1) * 0.5) * (11 + hover * 16);
      const isCrimsonTrace = b === 0;
      const strokeRgb = isCrimsonTrace ? [sr, sg, sb] : [ar, ag, ab];
      const traceAlpha = Math.min(0.95, baseOpacity * (isCrimsonTrace ? 1.0 : 0.62 - b * 0.08));

      // Compute points once so we can draw dark contrast casing + crisp luminous trace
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

      // Dark casing shadow so crimson & white waveforms pop even over sunlit skies
      ctx.strokeStyle = `rgba(6, 6, 10, ${(traceAlpha * 0.42).toFixed(3)})`;
      ctx.lineWidth = isCrimsonTrace ? 3.4 : 2.2;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();

      ctx.strokeStyle = `rgba(${strokeRgb[0]}, ${strokeRgb[1]}, ${strokeRgb[2]}, ${traceAlpha.toFixed(3)})`;
      ctx.lineWidth = isCrimsonTrace ? 1.7 + hover * 0.55 : 1.05;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();
    }

    // Precision frequency spectrometer comb along the bottom rail of the plate
    if (weight >= 0.4) {
      const barCount = 30;
      const padX = w * 0.05;
      const usableW = w - padX * 2;
      const stepX = usableW / (barCount - 1);
      for (let i = 0; i < barCount; i++) {
        const u = i / (barCount - 1);
        const level = Math.abs(
          evaluateFrequencyWave(u, {
            time: elapsed * 1.45,
            seed: entry.seed + 3.1,
            bandIndex: 1,
            hover,
            audioEnergy,
            scrollEnergy,
            pointerX,
          })
        );
        const barH = 4 + level * (18 + hover * 24 + audioEnergy * 20);
        const x = padX + i * stepX;
        const isHot = Math.abs(u - pointerX) < 0.16 && hover > 0.08;

        ctx.strokeStyle = 'rgba(6, 6, 10, 0.48)';
        ctx.lineWidth = isHot ? 3.2 : 2.2;
        ctx.beginPath();
        ctx.moveTo(x, h - 6);
        ctx.lineTo(x, h - 6 - barH);
        ctx.stroke();

        ctx.strokeStyle = isHot
          ? `rgba(232, 59, 59, ${(0.72 + hover * 0.25).toFixed(3)})`
          : `rgba(243, 241, 236, ${(0.32 + level * 0.52).toFixed(3)})`;
        ctx.lineWidth = isHot ? 1.8 : 1.15;
        ctx.beginPath();
        ctx.moveTo(x, h - 6);
        ctx.lineTo(x, h - 6 - barH);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawCardNoise(entry) {
    const { ctx, w, h, profile, hover, surge } = entry;
    const burst = evaluateNoiseBurst({
      time: elapsed,
      seed: entry.seed,
      hover,
      scrollEnergy,
      surge,
      noiseWeight: profile.noiseWeight,
    });

    if (burst.grainAlpha < 0.02 && !burst.slices.length) return;

    ctx.save();

    // Living analog RF static film grain (jittered UV tile)
    if (noiseTile && burst.grainAlpha > 0.02) {
      const ox = Math.floor(hash11(elapsed * 29.3 + entry.seed) * noiseTile.width);
      const oy = Math.floor(hash11(elapsed * 37.1 + entry.seed * 2) * noiseTile.height);
      const pattern = ctx.createPattern(noiseTile, 'repeat');
      if (pattern) {
        ctx.globalAlpha = Math.min(0.46, burst.grainAlpha * (0.85 + hover * 0.72 + surge * 0.6));
        ctx.translate(-ox, -oy);
        ctx.fillStyle = pattern;
        ctx.fillRect(ox, oy, w + ox, h + oy);
        ctx.setTransform(entry.dpr, 0, 0, entry.dpr, 0, 0);
      }
    }

    // Horizontal chromatic RF tear packets & signal-lock dropout blocks
    if (burst.slices.length) {
      for (let i = 0; i < burst.slices.length; i++) {
        const s = burst.slices[i];
        const y = s.yNorm * h;
        const sh = Math.max(2, s.heightNorm * h);

        // Dark analog dropout shadow strip for high visibility on light & dark plates
        ctx.fillStyle = `rgba(8, 8, 12, ${(s.alpha * 0.36).toFixed(3)})`;
        ctx.fillRect(0, y, w, sh * 0.75);

        // Crimson RF ghost packet
        ctx.fillStyle = `rgba(232, 59, 59, ${(s.alpha * 0.66).toFixed(3)})`;
        ctx.fillRect(Math.max(0, s.shiftPx), y, w * 0.85, sh * 0.5);

        // Cyan-ice chromatic phase split bar
        ctx.fillStyle = `rgba(118, 226, 244, ${(s.alpha * 0.48).toFixed(3)})`;
        ctx.fillRect(Math.min(0, -s.chromaPx * 1.6), y + sh * 0.35, w * 0.9, sh * 0.34);

        // Crisp 1.2px signal sync white tear line
        ctx.fillStyle = `rgba(250, 248, 244, ${(s.alpha * 0.72).toFixed(3)})`;
        ctx.fillRect(0, y + sh * 0.18, w, 1.2);
      }
    }

    // Rolling CRT vertical-hold interference sweep band on noise/signal cards
    if (profile.noiseWeight >= 0.45 || hover > 0.2 || surge > 0.18) {
      const scanY = ((elapsed * (0.28 + hover * 0.25) + entry.seed * 0.41) % 1.2 - 0.1) * h;
      const scanH = 30 + hover * 24;
      const g = ctx.createLinearGradient(0, scanY - scanH * 0.5, 0, scanY + scanH * 0.5);
      const a = 0.08 + profile.noiseWeight * 0.1 + hover * 0.14 + surge * 0.15;
      g.addColorStop(0, 'rgba(232, 59, 59, 0)');
      g.addColorStop(0.5, `rgba(232, 59, 59, ${Math.min(0.38, a).toFixed(3)})`);
      g.addColorStop(1, 'rgba(232, 59, 59, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, scanY - scanH * 0.5, w, scanH);
    }

    // Crisp architectural corner reticle ticks that lock inward on hover
    if (hover > 0.06) {
      const inset = 10 - hover * 4;
      const tick = 10 + hover * 6;
      ctx.strokeStyle = `rgba(232, 59, 59, ${(hover * 0.82).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(inset, inset + tick);
      ctx.lineTo(inset, inset);
      ctx.lineTo(inset + tick, inset);
      // Top-right
      ctx.moveTo(w - inset - tick, inset);
      ctx.lineTo(w - inset, inset);
      ctx.lineTo(w - inset, inset + tick);
      // Bottom-left
      ctx.moveTo(inset, h - inset - tick);
      ctx.lineTo(inset, h - inset);
      ctx.lineTo(inset + tick, h - inset);
      // Bottom-right
      ctx.moveTo(w - inset - tick, h - inset);
      ctx.lineTo(w - inset, h - inset);
      ctx.lineTo(w - inset, h - inset - tick);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawAmbientGalleryAtmosphere(dt, audioEnergy) {
    if (!ambientCanvas || !ambientCtx || !ambientW || !ambientH) return;
    const parentView = ambientCanvas.closest('.spa-view');
    if (parentView && parentView.hidden) return;

    const ctx = ambientCtx;
    ctx.clearRect(0, 0, ambientW, ambientH);

    // 1. Slanting nocturnal rain across the obsidian gallery chamber
    const tilt = computeRainTilt(-0.2, 0, scrollSign * scrollEnergy);
    const sinA = Math.sin(tilt);
    const cosA = Math.cos(tilt);
    const speedMult = 0.68 + scrollEnergy * 0.95 + filterSweepEnergy * 0.6;

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < ambientDrops.length; i++) {
      const d = ambientDrops[i];
      d.y += d.speed * speedMult * dt * 0.72;
      d.x += sinA * d.speed * speedMult * dt * 0.44;
      if (d.y > 1.1) {
        d.y = -0.1;
        d.x = hash11(elapsed * 5.7 + i * 3.1);
      }
      if (d.x < -0.1) d.x += 1.2;
      if (d.x > 1.1) d.x -= 1.2;

      const x1 = d.x * ambientW;
      const y1 = d.y * ambientH;
      const len = d.len * ambientH * 0.78;
      ctx.strokeStyle = `rgba(218, 228, 240, ${(d.alpha * 0.34).toFixed(3)})`;
      ctx.lineWidth = d.width * 0.95;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + sinA * len, y1 + cosA * len);
      ctx.stroke();
    }

    // 2. Twin drifting horizontal frequency carrier waves across the dark room
    const ribbons = [0.24, 0.78];
    ribbons.forEach((yNorm, rIdx) => {
      ctx.strokeStyle =
        rIdx === 0
          ? `rgba(232, 59, 59, ${(0.22 + audioEnergy * 0.24 + filterSweepEnergy * 0.22).toFixed(3)})`
          : `rgba(243, 241, 236, ${(0.12 + audioEnergy * 0.16).toFixed(3)})`;
      ctx.lineWidth = rIdx === 0 ? 1.25 : 0.95;
      ctx.beginPath();
      const segs = 76;
      const baseY = yNorm * ambientH;
      const amp = 18 + audioEnergy * 32 + scrollEnergy * 28 + filterSweepEnergy * 30;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const wv = evaluateFrequencyWave(u, {
          time: elapsed * 0.85,
          seed: 9.2 + rIdx * 4.1,
          bandIndex: rIdx,
          hover: filterSweepEnergy * 0.9,
          audioEnergy,
          scrollEnergy,
        });
        const x = u * ambientW;
        const y = baseY + wv * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });

    ctx.restore();
  }

  function renderTick(dt, { audioEnergy = 0 } = {}) {
    if (document.hidden) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    elapsed += safeDt;

    // Smoothly decay kinetic scroll & filter sweep energy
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

      drawCardRain(entry, safeDt, audioEnergy);
      drawCardFrequency(entry, audioEnergy);
      drawCardNoise(entry);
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
