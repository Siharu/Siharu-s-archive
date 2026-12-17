// backdrop-collage.js — Post-Apocalyptic Rendered & Post-Processed Archival Backdrop Engine
// Renders atmospheric fallout lighting, distant ruined relay silhouettes, weathered archival
// drafting frames, realistic story-driven torn newsprint broadsheets (with real halftone-screened
// SIHARU photography, wrapped lore columns, paper pulp fibers, fold creases, water rings, rubber
// stamps, and torn masking tape), scissors-cut ransom strips, darkroom grain, and ash/ember motes.

import {
  STORY_ARTICLES,
  createSeededRng,
  buildTornEdgePoints,
  buildScissorsCutPoly,
  generateBackdropLayout,
} from '/backdrop-collage-logic.js?v=4';

// 4x4 Bayer threshold matrix for authentic newsprint halftone dot screening
const BAYER_4X4 = [
  0 / 16, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
];

function createGrainPattern(ctx) {
  const tile = document.createElement('canvas');
  tile.width = 128;
  tile.height = 128;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const img = tctx.createImageData(128, 128);
  const data = img.data;
  const rng = createSeededRng(1337);
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.floor(rng() * 255);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = Math.floor(14 + rng() * 22);
  }
  tctx.putImageData(img, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}

/**
 * Generates an organic newsprint pulp & fibrous paper pattern so broadsheets and
 * ransom cutouts have tactile physical tooth instead of flat digital fills.
 */
function createPaperFiberPattern(ctx) {
  const size = 144;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  const img = tctx.createImageData(size, size);
  const data = img.data;
  const rng = createSeededRng(4242);

  for (let i = 0; i < data.length; i += 4) {
    const n = rng();
    const darkSpeck = n < 0.035;
    const warmMottle = n > 0.88;
    if (darkSpeck) {
      data[i] = 44;
      data[i + 1] = 38;
      data[i + 2] = 30;
      data[i + 3] = 42;
    } else if (warmMottle) {
      data[i] = 248;
      data[i + 1] = 238;
      data[i + 2] = 216;
      data[i + 3] = 26;
    } else {
      const shade = Math.floor(105 + n * 75);
      data[i] = shade;
      data[i + 1] = Math.floor(shade * 0.96);
      data[i + 2] = Math.floor(shade * 0.87);
      data[i + 3] = 22;
    }
  }
  tctx.putImageData(img, 0, 0);

  // Subtle embedded cellulose paper fibers
  tctx.lineWidth = 0.65;
  for (let f = 0; f < 46; f++) {
    const fx = rng() * size;
    const fy = rng() * size;
    const len = 4 + rng() * 11;
    const ang = rng() * Math.PI * 2;
    tctx.strokeStyle = rng() > 0.45 ? 'rgba(54, 46, 36, 0.16)' : 'rgba(245, 236, 214, 0.18)';
    tctx.beginPath();
    tctx.moveTo(fx, fy);
    tctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    tctx.stroke();
  }

  return ctx.createPattern(tile, 'repeat');
}

/**
 * Converts a loaded SIHARU plate image into a vintage monochrome/sepia newsprint
 * halftone photograph cached on an offscreen canvas.
 */
function buildHalftonePlate(img) {
  const pw = 240;
  const ph = 136;
  const off = document.createElement('canvas');
  off.width = pw;
  off.height = ph;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  // Center-crop cover draw
  const iw = img.naturalWidth || img.width || pw;
  const ih = img.naturalHeight || img.height || ph;
  const scale = Math.max(pw / iw, ph / ih);
  const sw = iw * scale;
  const sh = ih * scale;
  ctx.drawImage(img, (pw - sw) * 0.5, (ph - sh) * 0.5, sw, sh);

  let frame;
  try {
    frame = ctx.getImageData(0, 0, pw, ph);
  } catch {
    return off;
  }

  const d = frame.data;
  const rng = createSeededRng(909);
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const idx = (y * pw + x) * 4;
      // Luminance with punchy documentary S-curve contrast
      let lum = (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]) / 255;
      lum = Math.max(0, Math.min(1, (lum - 0.5) * 1.38 + 0.52));

      // Blend continuous tone with crisp 4x4 halftone newsprint dot screen
      const bayer = BAYER_4X4[(y & 3) * 4 + (x & 3)];
      const dot = lum > bayer ? 1 : 0;
      const grain = (rng() - 0.5) * 0.08;
      const tone = Math.max(0, Math.min(1, lum * 0.68 + dot * 0.32 + grain));

      // Aged newsprint ink (#171512) -> oxidized warm bone paper (#d8ceb8)
      d[idx] = Math.round(23 + tone * (216 - 23));
      d[idx + 1] = Math.round(21 + tone * (206 - 21));
      d[idx + 2] = Math.round(18 + tone * (184 - 18));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);

  // Subtle darkroom photo border vignette
  const vig = ctx.createRadialGradient(pw * 0.5, ph * 0.5, ph * 0.25, pw * 0.5, ph * 0.5, pw * 0.7);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18, 15, 11, 0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, pw, ph);

  return off;
}

function drawPolygonPath(ctx, pts) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

/**
 * Wraps prose into measured lines inside a fixed pixel column width.
 */
function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const candidate = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length >= maxLines) break;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }
  return lines;
}

/**
 * Draws a ragged hand-torn strip of translucent aged masking tape with diagonal adhesive fibers.
 */
function drawTornMaskingTape(ctx, x, y, width, height, angleDeg, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);

  const hw = width * 0.5;
  const hh = height * 0.5;
  const pts = [{ x: -hw, y: -hh }];
  // Top slightly wavy edge
  pts.push({ x: 0, y: -hh + (rng() - 0.5) * 1.0 });
  pts.push({ x: hw, y: -hh });
  // Jagged torn right end
  const teeth = 5;
  for (let i = 1; i < teeth; i++) {
    const ty = -hh + (i / teeth) * height;
    const tx = hw - (i % 2 === 0 ? 0.5 : 3.2 + rng() * 2.2);
    pts.push({ x: tx, y: ty });
  }
  pts.push({ x: hw, y: hh });
  pts.push({ x: 0, y: hh + (rng() - 0.5) * 1.0 });
  pts.push({ x: -hw, y: hh });
  // Jagged torn left end
  for (let i = teeth - 1; i >= 1; i--) {
    const ty = -hh + (i / teeth) * height;
    const tx = -hw + (i % 2 === 0 ? 0.5 : 3.2 + rng() * 2.2);
    pts.push({ x: tx, y: ty });
  }

  // Subtle shadow beneath tape
  ctx.save();
  ctx.translate(1.5, 2.2);
  drawPolygonPath(ctx, pts);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fill();
  ctx.restore();

  // Translucent aged tape body
  ctx.save();
  drawPolygonPath(ctx, pts);
  ctx.clip();
  const tapeGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
  tapeGrad.addColorStop(0, 'rgba(218, 202, 166, 0.44)');
  tapeGrad.addColorStop(0.5, 'rgba(232, 220, 188, 0.34)');
  tapeGrad.addColorStop(1, 'rgba(196, 178, 140, 0.48)');
  ctx.fillStyle = tapeGrad;
  ctx.fillRect(-hw - 2, -hh - 2, width + 4, height + 4);

  // Subtle adhesive sheen & horizontal crepe striations
  ctx.strokeStyle = 'rgba(255, 248, 230, 0.18)';
  ctx.lineWidth = 0.6;
  for (let sy = -hh + 2; sy < hh; sy += 2.6) {
    ctx.beginPath();
    ctx.moveTo(-hw, sy);
    ctx.lineTo(hw, sy + (rng() - 0.5) * 1.2);
    ctx.stroke();
  }
  ctx.restore();

  drawPolygonPath(ctx, pts);
  ctx.strokeStyle = 'rgba(244, 234, 208, 0.28)';
  ctx.lineWidth = 0.6;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a distressed archival rubber ink stamp across a broadsheet corner.
 */
function drawRubberStamp(ctx, x, y, text, angleDeg, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);

  const label = String(text || 'ARCHIVED').toUpperCase();
  ctx.font = '700 8.5px "Courier New", Courier, monospace';
  const tw = ctx.measureText(label).width;
  const bw = tw + 14;
  const bh = 16;

  const isCrimson = rng() > 0.32;
  const ink = isCrimson ? 'rgba(156, 28, 30, 0.68)' : 'rgba(26, 24, 22, 0.58)';

  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
  ctx.lineWidth = 0.6;
  ctx.strokeRect(-bw * 0.5 + 2, -bh * 0.5 + 2, bw - 4, bh - 4);

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0.5);

  // Tiny distressed ink-void specks so the stamp looks hand-inked on rough newsprint
  ctx.fillStyle = 'rgba(202, 192, 170, 0.45)';
  for (let i = 0; i < 14; i++) {
    const dx = (rng() - 0.5) * bw;
    const dy = (rng() - 0.5) * bh;
    ctx.fillRect(dx, dy, 1.4, 1.1);
  }

  ctx.restore();
}

/**
 * Draws an organic hand-stroked charcoal marker redaction bar (slightly uneven edges).
 */
function drawMarkerRedaction(ctx, x, y, width, height, rng) {
  ctx.save();
  ctx.fillStyle = 'rgba(16, 15, 14, 0.88)';
  ctx.beginPath();
  ctx.moveTo(x - 1, y + (rng() - 0.5) * 0.8);
  ctx.lineTo(x + width * 0.5, y - 0.4 + (rng() - 0.5) * 0.9);
  ctx.lineTo(x + width + 1, y + (rng() - 0.5) * 0.8);
  ctx.lineTo(x + width + 0.5, y + height + (rng() - 0.5) * 0.9);
  ctx.lineTo(x + width * 0.5, y + height + 0.3 + (rng() - 0.5) * 0.8);
  ctx.lineTo(x - 0.6, y + height + (rng() - 0.5) * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFalloutAtmosphere(ctx, w, h, layout) {
  const intensity = layout.intensity;

  // Deep obsidian-ash base gradient
  const baseGrad = ctx.createLinearGradient(0, 0, w * 0.85, h);
  baseGrad.addColorStop(0, '#07090f');
  baseGrad.addColorStop(0.48, '#0b0e16');
  baseGrad.addColorStop(1, '#09090d');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Volumetric fallout haze blooms (burnt sodium-ochre + crimson relay bleed + cold storm slate)
  const upperY = Math.min(h * 0.22, 240);
  const blooms = [
    { x: w * 0.50, y: upperY, r: Math.max(w * 0.45, 420), c0: `rgba(218, 146, 56, ${0.14 * intensity})`, c1: 'rgba(218, 146, 56, 0)' },
    { x: w * 0.18, y: upperY * 1.15, r: Math.max(w * 0.36, 360), c0: `rgba(220, 46, 48, ${0.11 * intensity})`, c1: 'rgba(220, 46, 48, 0)' },
    { x: w * 0.78, y: h * 0.22, r: Math.max(w, h) * 0.56, c0: `rgba(218, 146, 56, ${0.12 * intensity})`, c1: 'rgba(218, 146, 56, 0)' },
    { x: w * 0.16, y: h * 0.76, r: Math.max(w, h) * 0.52, c0: `rgba(220, 46, 48, ${0.14 * intensity})`, c1: 'rgba(220, 46, 48, 0)' },
    { x: w * 0.52, y: h * 0.42, r: Math.max(w, h) * 0.62, c0: `rgba(74, 134, 188, ${0.09 * intensity})`, c1: 'rgba(74, 134, 188, 0)' },
    { x: w * 0.88, y: h * 0.85, r: Math.max(w, h) * 0.44, c0: `rgba(176, 44, 46, ${0.10 * intensity})`, c1: 'rgba(176, 44, 46, 0)' },
  ];
  for (const b of blooms) {
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, b.c0);
    g.addColorStop(1, b.c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Dramatic diagonal crepuscular ash shafts piercing through dark overcast
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const shaftCount = 4;
  for (let i = 0; i < shaftCount; i++) {
    const sx = w * (0.14 + i * 0.24);
    const sw = w * (0.07 + (i % 2) * 0.05);
    ctx.save();
    ctx.translate(sx, -h * 0.1);
    ctx.rotate(-0.34);
    const sg = ctx.createLinearGradient(0, 0, 0, h * 1.4);
    sg.addColorStop(0, `rgba(224, 198, 158, ${0.052 * intensity})`);
    sg.addColorStop(0.55, `rgba(148, 178, 212, ${0.028 * intensity})`);
    sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-sw * 0.5, 0, sw, h * 1.4);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Hand-inked organic nib stroke helper — subdivides straight segments with subtle
 * architectural hand tremor, slight joint overshoot, and an optional second pen pass
 * so steel lattice and contour ink feels genuinely hand-drawn on heavy paper.
 */
function inkStrokeLine(ctx, x0, y0, x1, y1, rng, opts = {}) {
  const {
    jitter = 0.65,
    overshoot = 1.4,
    doublePass = false,
    segments = 4,
  } = opts;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const steps = Math.max(2, Math.min(10, Math.round(len / 26) + segments - 2));

  const trace = (extraJitter, ext) => {
    const sx = x0 - ux * ext;
    const sy = y0 - uy * ext;
    const ex = x1 + ux * ext;
    const ey = y1 + uy * ext;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    for (let i = 1; i < steps; i++) {
      const u = i / steps;
      const bow = Math.sin(u * Math.PI) * (rng() - 0.5) * extraJitter * 1.6;
      const micro = (rng() - 0.5) * extraJitter;
      ctx.lineTo(sx + (ex - sx) * u + nx * (bow + micro), sy + (ey - sy) * u + ny * (bow + micro));
    }
    ctx.lineTo(ex, ey);
    ctx.stroke();
  };

  trace(jitter, overshoot * (0.4 + rng() * 0.6));
  if (doublePass) {
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * 0.45;
    trace(jitter * 1.45, overshoot * 0.3);
    ctx.globalAlpha = prevAlpha;
  }
}

/**
 * Draws an architectural hand-inked catenary sag cable between two points.
 */
function inkCatenaryWire(ctx, x0, y0, x1, y1, sagPx, rng, strokeStyle, lineWidth = 0.85) {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = x0 + (x1 - x0) * u;
    const sag = 4 * u * (1 - u) * sagPx;
    const tremor = (i === 0 || i === segs) ? 0 : (rng() - 0.5) * 0.55;
    const y = y0 + (y1 - y0) * u + sag + tremor;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a layered pen-and-ink mountain ridge with multi-octave contour linework
 * and diagonal architectural cross-hatching on the shadow slopes.
 */
function drawInkedMountainRidge(ctx, w, h, baseY, amp, freqSeed, rng, style) {
  const pts = [];
  const samples = Math.max(36, Math.round(w / 28));
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = u * w;
    const wave =
      Math.sin(u * Math.PI * 2.1 + freqSeed) * 0.48 +
      Math.sin(u * Math.PI * 5.3 + freqSeed * 1.9) * 0.28 +
      Math.sin(u * Math.PI * 11.7 + freqSeed * 3.1) * 0.14 +
      (rng() - 0.5) * 0.08;
    const y = baseY - (0.35 + (wave * 0.5 + 0.5) * 0.65) * amp;
    pts.push({ x, y });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.lineTo(w, h);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, baseY - amp, 0, h);
  grad.addColorStop(0, style.fillTop);
  grad.addColorStop(0.55, style.fillMid);
  grad.addColorStop(1, style.fillBottom);
  ctx.fillStyle = grad;
  ctx.fill();

  // Clip inside ridge silhouette for diagonal pen cross-hatching along shadow slopes
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = style.hatchStroke;
  ctx.lineWidth = 0.7;
  const step = style.hatchStep || 11;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    // Hatch descending right-facing shadow slopes more densely
    const slope = (b.y - a.y) / Math.max(1, b.x - a.x);
    if (slope < -0.18 && rng() > 0.35) continue;
    const segSpan = b.x - a.x;
    const count = Math.max(1, Math.floor(segSpan / step));
    for (let k = 0; k < count; k++) {
      const f = k / count;
      const hx = a.x + segSpan * f;
      const hy = a.y + (b.y - a.y) * f;
      const len = (18 + rng() * 34) * (slope > 0 ? 1.35 : 0.72);
      ctx.beginPath();
      ctx.moveTo(hx, hy + 1);
      ctx.lineTo(hx - len * 0.52, hy + len);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Crisp ink contour rim along mountain crest (double nib stroke)
  ctx.strokeStyle = style.rimStroke;
  ctx.lineWidth = style.rimWidth || 1.05;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();

  // Soft ink-wash ground mist separating depth layers
  const mist = ctx.createLinearGradient(0, baseY - amp * 0.25, 0, baseY + 26);
  mist.addColorStop(0, 'rgba(14, 17, 24, 0)');
  mist.addColorStop(0.55, style.mistColor);
  mist.addColorStop(1, 'rgba(7, 8, 12, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, baseY - amp * 0.25, w, amp * 0.25 + 26);
  ctx.restore();
}

/**
 * Draws an authentic hand-inked architectural steel broadcast & relay lattice tower
 * in subtle 3/4 perspective: concrete piers, tapered 4-leg truss, X/K bracing,
 * cantilevered maintenance catwalks with safety railings, coaxial ladder spine,
 * parabolic microwave dishes & drums, dipole/Yagi arrays, lightning mast, and
 * sweeping catenary guy wires.
 */
function drawInkedRadioTower(ctx, tx, baseY, th, tw, alpha, leanDeg, rng) {
  ctx.save();
  ctx.translate(tx, baseY);
  ctx.rotate((leanDeg * Math.PI) / 180);

  const inkBright = `rgba(218, 212, 198, ${(alpha * 0.94).toFixed(3)})`;
  const inkMid = `rgba(176, 182, 194, ${(alpha * 0.72).toFixed(3)})`;
  const inkBack = `rgba(130, 142, 160, ${(alpha * 0.42).toFixed(3)})`;
  const inkFill = `rgba(12, 14, 20, ${(Math.min(0.92, alpha * 1.45)).toFixed(3)})`;
  const warmAccent = `rgba(216, 176, 122, ${(alpha * 0.56).toFixed(3)})`;

  // Taper profile: wide structural base narrowing smoothly into upper mast shaft
  const halfWidthAt = (u) => {
    // u = 0 at base, u = 1 at top of lattice
    const flared = Math.pow(1 - u, 1.38);
    return tw * (0.11 + 0.56 * flared);
  };

  // Subtle 3/4 perspective depth offset for the rear two legs
  const depthX = tw * 0.14;
  const depthY = -3.5;

  // 1. Sweeping catenary guy wires anchored at 38%, 68%, and 90% height
  const guyTiers = [0.42, 0.72, 0.92];
  for (let g = 0; g < guyTiers.length; g++) {
    const u = guyTiers[g];
    const gy = -th * u;
    const hw = halfWidthAt(u);
    const reach = tw * (1.85 + g * 0.95);
    const wireCol = `rgba(192, 190, 182, ${(alpha * (0.28 + g * 0.06)).toFixed(3)})`;
    // Left guy wire + turnbuckle tick
    inkCatenaryWire(ctx, -hw, gy, -reach, 6, 10 + g * 7, rng, wireCol, 0.7);
    // Right guy wire
    inkCatenaryWire(ctx, hw, gy, reach, 6, 10 + g * 7, rng, wireCol, 0.7);
    // Ground tension anchor block
    ctx.fillStyle = inkFill;
    ctx.strokeStyle = inkMid;
    ctx.lineWidth = 0.85;
    ctx.fillRect(-reach - 4, 1, 8, 5);
    ctx.strokeRect(-reach - 4, 1, 8, 5);
    ctx.fillRect(reach - 4, 1, 8, 5);
    ctx.strokeRect(reach - 4, 1, 8, 5);
  }

  // 2. Concrete foundation piers & small ground equipment relay hut
  const baseHw = halfWidthAt(0);
  ctx.fillStyle = inkFill;
  ctx.strokeStyle = inkBright;
  ctx.lineWidth = 1.05;
  for (const side of [-1, 1]) {
    const px = side * baseHw - 6;
    ctx.beginPath();
    ctx.moveTo(px - 2, 4);
    ctx.lineTo(px + 1, -11);
    ctx.lineTo(px + 11, -11);
    ctx.lineTo(px + 14, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cross-hatching on pier shadow side
    ctx.strokeStyle = inkBack;
    ctx.lineWidth = 0.65;
    for (let hLine = -8; hLine <= 2; hLine += 3) {
      ctx.beginPath();
      ctx.moveTo(px + 5, hLine);
      ctx.lineTo(px + 11, hLine + 2);
      ctx.stroke();
    }
    ctx.strokeStyle = inkBright;
    ctx.lineWidth = 1.05;
  }

  // Ground equipment relay box beside base
  const hutW = Math.max(18, tw * 0.44);
  const hutH = Math.max(13, tw * 0.28);
  const hutX = baseHw * 0.22;
  ctx.fillStyle = inkFill;
  ctx.fillRect(hutX, -hutH, hutW, hutH + 3);
  ctx.strokeStyle = inkMid;
  ctx.lineWidth = 0.9;
  inkStrokeLine(ctx, hutX, -hutH, hutX + hutW, -hutH, rng, { jitter: 0.4, overshoot: 1.5 });
  inkStrokeLine(ctx, hutX, -hutH, hutX, 3, rng, { jitter: 0.35, overshoot: 1.0 });
  inkStrokeLine(ctx, hutX + hutW, -hutH, hutX + hutW, 3, rng, { jitter: 0.35, overshoot: 1.0 });
  // Small louvered vent hatch lines on relay hut
  ctx.strokeStyle = inkBack;
  ctx.lineWidth = 0.65;
  for (let v = 0; v < 4; v++) {
    const vy = -hutH + 4 + v * 2.4;
    ctx.beginPath();
    ctx.moveTo(hutX + 4, vy);
    ctx.lineTo(hutX + hutW * 0.48, vy);
    ctx.stroke();
  }

  // 3. Rear truss legs & receding back-face X-bracing (creates genuine 3D steel lattice depth)
  const bays = Math.max(9, Math.min(14, Math.round(th / 24)));
  ctx.strokeStyle = inkBack;
  ctx.lineWidth = 0.75;
  for (let b = 0; b < bays; b++) {
    const u0 = b / bays;
    const u1 = (b + 1) / bays;
    const y0 = -th * u0 + depthY;
    const y1 = -th * u1 + depthY;
    const hw0 = halfWidthAt(u0) * 0.86;
    const hw1 = halfWidthAt(u1) * 0.86;
    const ox = depthX * (1 - u0 * 0.45);
    const ox1 = depthX * (1 - u1 * 0.45);
    // Back legs
    inkStrokeLine(ctx, -hw0 + ox, y0, -hw1 + ox1, y1, rng, { jitter: 0.4, overshoot: 0.5, segments: 2 });
    inkStrokeLine(ctx, hw0 + ox, y0, hw1 + ox1, y1, rng, { jitter: 0.4, overshoot: 0.5, segments: 2 });
    // Back diagonal bracing
    inkStrokeLine(ctx, -hw0 + ox, y0, hw1 + ox1, y1, rng, { jitter: 0.35, overshoot: 0.4, segments: 2 });
    inkStrokeLine(ctx, hw0 + ox, y0, -hw1 + ox1, y1, rng, { jitter: 0.35, overshoot: 0.4, segments: 2 });
  }

  // 4. Inner vertical coaxial waveguide trunk & service climbing ladder
  ctx.strokeStyle = inkMid;
  ctx.lineWidth = 0.9;
  const spineX = -tw * 0.04;
  inkStrokeLine(ctx, spineX, -4, spineX, -th * 0.96, rng, { jitter: 0.3, overshoot: 0.6, segments: 6 });
  inkStrokeLine(ctx, spineX + 3.2, -4, spineX + 3.2, -th * 0.96, rng, { jitter: 0.3, overshoot: 0.6, segments: 6 });
  ctx.strokeStyle = inkBack;
  ctx.lineWidth = 0.65;
  for (let ry = -10; ry > -th * 0.94; ry -= 7.5) {
    ctx.beginPath();
    ctx.moveTo(spineX, ry);
    ctx.lineTo(spineX + 3.2, ry);
    ctx.stroke();
  }

  // 5. Primary foreground steel truss legs (heavy double-pass architectural ink) & X/K bracing
  for (let b = 0; b < bays; b++) {
    const u0 = b / bays;
    const u1 = (b + 1) / bays;
    const y0 = -th * u0;
    const y1 = -th * u1;
    const hw0 = halfWidthAt(u0);
    const hw1 = halfWidthAt(u1);

    // Structural main corner chords (heavier nib near base, tapering upward)
    ctx.strokeStyle = inkBright;
    ctx.lineWidth = 1.65 - u0 * 0.55;
    inkStrokeLine(ctx, -hw0, y0, -hw1, y1, rng, { jitter: 0.55, overshoot: 1.1, doublePass: true, segments: 3 });
    inkStrokeLine(ctx, hw0, y0, hw1, y1, rng, { jitter: 0.55, overshoot: 1.1, doublePass: true, segments: 3 });

    // Horizontal bay tie-beam
    ctx.strokeStyle = inkBright;
    ctx.lineWidth = 1.05 - u0 * 0.25;
    inkStrokeLine(ctx, -hw1, y1, hw1, y1, rng, { jitter: 0.45, overshoot: 1.6, segments: 3 });

    // X-bracing diagonals (with K-brace center tie on wider bottom bays)
    ctx.strokeStyle = inkMid;
    ctx.lineWidth = 0.92 - u0 * 0.2;
    inkStrokeLine(ctx, -hw0, y0, hw1, y1, rng, { jitter: 0.45, overshoot: 0.8, segments: 2 });
    inkStrokeLine(ctx, hw0, y0, -hw1, y1, rng, { jitter: 0.45, overshoot: 0.8, segments: 2 });

    // Gusset plate dots at structural joints
    ctx.fillStyle = inkBright;
    ctx.fillRect(-hw1 - 1.1, y1 - 1.1, 2.2, 2.2);
    ctx.fillRect(hw1 - 1.1, y1 - 1.1, 2.2, 2.2);

    if (b < 3) {
      // Mid-bay vertical stiffener on wide lower bays
      const midY = (y0 + y1) * 0.5;
      ctx.strokeStyle = inkBack;
      ctx.lineWidth = 0.7;
      inkStrokeLine(ctx, 0, y0, 0, y1, rng, { jitter: 0.3, overshoot: 0.4, segments: 2 });
      inkStrokeLine(ctx, -(hw0 + hw1) * 0.5, midY, (hw0 + hw1) * 0.5, midY, rng, { jitter: 0.3, overshoot: 0.5, segments: 2 });
    }
  }

  // 6. Cantilevered Steel Maintenance Catwalk Platforms with Safety Railings
  const platforms = [
    { u: 0.56, overhang: 14, railH: 7.5 },
    { u: 0.84, overhang: 11, railH: 6.5 },
  ];
  for (const plat of platforms) {
    const py = -th * plat.u;
    const hw = halfWidthAt(plat.u) + plat.overhang;
    // Deck slab silhouette + diagonal under-struts
    ctx.fillStyle = inkFill;
    ctx.fillRect(-hw, py - 2.4, hw * 2, 3.2);
    ctx.strokeStyle = inkBright;
    ctx.lineWidth = 1.25;
    inkStrokeLine(ctx, -hw, py, hw, py, rng, { jitter: 0.35, overshoot: 2.0, doublePass: true });
    // Angled knee braces supporting cantilever deck
    ctx.strokeStyle = inkMid;
    ctx.lineWidth = 0.85;
    const innerHw = halfWidthAt(Math.max(0, plat.u - 0.06));
    inkStrokeLine(ctx, -hw + 2, py + 1, -innerHw, py + 13, rng, { jitter: 0.3, overshoot: 0.5, segments: 2 });
    inkStrokeLine(ctx, hw - 2, py + 1, innerHw, py + 13, rng, { jitter: 0.3, overshoot: 0.5, segments: 2 });
    // Handrail top & mid bars + vertical stanchions
    ctx.strokeStyle = inkMid;
    ctx.lineWidth = 0.8;
    inkStrokeLine(ctx, -hw, py - plat.railH, hw, py - plat.railH, rng, { jitter: 0.3, overshoot: 1.0 });
    ctx.strokeStyle = inkBack;
    inkStrokeLine(ctx, -hw, py - plat.railH * 0.5, hw, py - plat.railH * 0.5, rng, { jitter: 0.25, overshoot: 0.5 });
    const posts = Math.max(5, Math.round((hw * 2) / 9));
    for (let p = 0; p <= posts; p++) {
      const px = -hw + (p / posts) * hw * 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - plat.railH);
      ctx.stroke();
    }
  }

  // 7. Parabolic Microwave Dish & Cylindrical Relay Drum Antennas
  const drawParabolicDish = (cx, cy, dir, radius) => {
    ctx.save();
    ctx.translate(cx, cy);
    // Mounting strut back to tower chord
    ctx.strokeStyle = inkBright;
    ctx.lineWidth = 1.05;
    inkStrokeLine(ctx, -dir * (radius * 0.9), 0, 0, 0, rng, { jitter: 0.3, overshoot: 0.5, segments: 2 });
    // Shrouded parabolic drum body (inked fill + rim + cross-hatched interior)
    ctx.fillStyle = inkFill;
    ctx.strokeStyle = inkBright;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(dir * radius * 0.22, 0, radius * 0.36, radius, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rear backing cone
    ctx.beginPath();
    ctx.moveTo(dir * radius * 0.1, -radius * 0.82);
    ctx.lineTo(-dir * radius * 0.55, -radius * 0.35);
    ctx.lineTo(-dir * radius * 0.55, radius * 0.35);
    ctx.lineTo(dir * radius * 0.1, radius * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Feed horn tripod & central receiver needle
    ctx.strokeStyle = warmAccent;
    ctx.lineWidth = 0.85;
    const tipX = dir * radius * 0.95;
    ctx.beginPath();
    ctx.moveTo(dir * radius * 0.22, -radius * 0.72);
    ctx.lineTo(tipX, 0);
    ctx.lineTo(dir * radius * 0.22, radius * 0.72);
    ctx.moveTo(dir * radius * 0.1, 0);
    ctx.lineTo(tipX + dir * 2, 0);
    ctx.stroke();
    ctx.restore();
  };

  const dishY1 = -th * 0.67;
  drawParabolicDish(halfWidthAt(0.67) + 8, dishY1, 1, Math.max(7.5, tw * 0.22));
  const dishY2 = -th * 0.76;
  drawParabolicDish(-(halfWidthAt(0.76) + 7), dishY2, -1, Math.max(6.2, tw * 0.17));

  // Cylindrical microwave drum on upper deck
  const drumY = -th * 0.89;
  const drumX = halfWidthAt(0.89) + 5;
  ctx.fillStyle = inkFill;
  ctx.strokeStyle = inkBright;
  ctx.lineWidth = 0.95;
  ctx.fillRect(drumX, drumY - 5, 9, 10);
  ctx.strokeRect(drumX, drumY - 5, 9, 10);
  inkStrokeLine(ctx, drumX - 5, drumY, drumX, drumY, rng, { jitter: 0.2, overshoot: 0.4, segments: 2 });

  // 8. Upper Cross-Arm Dipole / Yagi Antenna Array & Stepped Lightning Finial Spire
  const topY = -th;
  const mastH = Math.max(30, th * 0.16);
  const crossY1 = topY - mastH * 0.26;
  const crossY2 = topY - mastH * 0.56;

  // Lower dipole cross-arm with vertical elements
  const arm1 = Math.max(16, tw * 0.48);
  ctx.strokeStyle = inkBright;
  ctx.lineWidth = 1.05;
  inkStrokeLine(ctx, -arm1, crossY1, arm1, crossY1, rng, { jitter: 0.35, overshoot: 1.5 });
  ctx.lineWidth = 0.85;
  for (const f of [-0.92, -0.62, 0.62, 0.92]) {
    const ex = arm1 * f;
    inkStrokeLine(ctx, ex, crossY1 - 6.5, ex, crossY1 + 6.5, rng, { jitter: 0.25, overshoot: 0.8, segments: 2 });
  }

  // Upper stacked Yagi cross-arm
  const arm2 = arm1 * 0.66;
  ctx.strokeStyle = inkMid;
  ctx.lineWidth = 0.95;
  inkStrokeLine(ctx, -arm2, crossY2, arm2, crossY2, rng, { jitter: 0.3, overshoot: 1.2 });
  for (const f of [-0.85, -0.48, 0.48, 0.85]) {
    const ex = arm2 * f;
    inkStrokeLine(ctx, ex, crossY2 - 4.5, ex, crossY2 + 4.5, rng, { jitter: 0.2, overshoot: 0.6, segments: 2 });
  }

  // Stepped broadcast spire & lightning arrestor rod
  ctx.strokeStyle = inkBright;
  ctx.lineWidth = 1.8;
  inkStrokeLine(ctx, 0, topY + 2, 0, topY - mastH * 0.45, rng, { jitter: 0.25, overshoot: 0.5, segments: 3 });
  ctx.lineWidth = 1.15;
  inkStrokeLine(ctx, 0, topY - mastH * 0.45, 0, topY - mastH, rng, { jitter: 0.2, overshoot: 0.5, segments: 3 });

  // Aviation obstruction beacon housing at tip
  ctx.fillStyle = `rgba(232, 62, 62, ${(alpha * 0.95).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, topY - mastH, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return mastH;
}

/**
 * Draws a hand-inked brutalist concrete relay lookout / coastal signal bunker
 * with cross-hatched ink shadows, cantilevered observation slit, roof whip masts,
 * and a tilted receiver dish.
 */
function drawInkedRelayBunker(ctx, tx, baseY, th, tw, alpha, leanDeg, rng) {
  ctx.save();
  ctx.translate(tx, baseY);
  ctx.rotate((leanDeg * Math.PI) / 180);

  const inkBright = `rgba(210, 206, 194, ${(alpha * 0.88).toFixed(3)})`;
  const inkMid = `rgba(164, 172, 186, ${(alpha * 0.62).toFixed(3)})`;
  const inkBack = `rgba(122, 134, 152, ${(alpha * 0.36).toFixed(3)})`;
  const inkFill = `rgba(14, 17, 24, ${(Math.min(0.92, alpha * 1.55)).toFixed(3)})`;
  const bw = Math.max(30, tw * 1.15);
  const bh = Math.min(180, th * 0.72);

  // Main concrete tower core + cantilevered upper observation gallery
  ctx.fillStyle = inkFill;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.42, 4);
  ctx.lineTo(-bw * 0.36, -bh * 0.72);
  ctx.lineTo(-bw * 0.56, -bh * 0.76);
  ctx.lineTo(-bw * 0.56, -bh);
  ctx.lineTo(bw * 0.56, -bh);
  ctx.lineTo(bw * 0.56, -bh * 0.76);
  ctx.lineTo(bw * 0.36, -bh * 0.72);
  ctx.lineTo(bw * 0.44, 4);
  ctx.closePath();
  ctx.fill();

  // Hand-inked structural contour & concrete seam lines
  ctx.strokeStyle = inkBright;
  ctx.lineWidth = 1.15;
  inkStrokeLine(ctx, -bw * 0.42, 4, -bw * 0.36, -bh * 0.72, rng, { jitter: 0.5, overshoot: 1.2, doublePass: true });
  inkStrokeLine(ctx, bw * 0.44, 4, bw * 0.36, -bh * 0.72, rng, { jitter: 0.5, overshoot: 1.2, doublePass: true });
  inkStrokeLine(ctx, -bw * 0.56, -bh, bw * 0.56, -bh, rng, { jitter: 0.45, overshoot: 2.0, doublePass: true });
  inkStrokeLine(ctx, -bw * 0.56, -bh, -bw * 0.56, -bh * 0.76, rng, { jitter: 0.4, overshoot: 1.0 });
  inkStrokeLine(ctx, bw * 0.56, -bh, bw * 0.56, -bh * 0.76, rng, { jitter: 0.4, overshoot: 1.0 });
  inkStrokeLine(ctx, -bw * 0.56, -bh * 0.76, bw * 0.56, -bh * 0.76, rng, { jitter: 0.4, overshoot: 1.4 });

  // Recessed observation window slit
  ctx.fillStyle = `rgba(218, 174, 114, ${(alpha * 0.22).toFixed(3)})`;
  ctx.fillRect(-bw * 0.42, -bh * 0.91, bw * 0.84, Math.max(4, bh * 0.08));
  ctx.strokeStyle = inkMid;
  ctx.lineWidth = 0.85;
  ctx.strokeRect(-bw * 0.42, -bh * 0.91, bw * 0.84, Math.max(4, bh * 0.08));
  // Window mullions
  for (const mx of [-0.14, 0.14]) {
    ctx.beginPath();
    ctx.moveTo(bw * mx, -bh * 0.91);
    ctx.lineTo(bw * mx, -bh * 0.91 + Math.max(4, bh * 0.08));
    ctx.stroke();
  }

  // Diagonal pen cross-hatching on right concrete shadow face
  ctx.strokeStyle = inkBack;
  ctx.lineWidth = 0.65;
  for (let y = -bh * 0.7; y < 0; y += 6.5) {
    ctx.beginPath();
    ctx.moveTo(bw * 0.06, y);
    ctx.lineTo(bw * 0.36, y + 7);
    ctx.stroke();
  }

  // Concrete horizontal form-tie seams
  ctx.strokeStyle = inkBack;
  for (let s = 1; s <= 4; s++) {
    const sy = -bh * 0.72 * (s / 5);
    inkStrokeLine(ctx, -bw * 0.36, sy, bw * 0.36, sy, rng, { jitter: 0.3, overshoot: 0.4, segments: 2 });
  }

  // Roof whip antennas & small receiver mast
  const spireH = 26;
  ctx.strokeStyle = inkBright;
  ctx.lineWidth = 1.05;
  inkStrokeLine(ctx, -bw * 0.22, -bh, -bw * 0.22, -bh - spireH, rng, { jitter: 0.25, overshoot: 0.5, segments: 2 });
  inkStrokeLine(ctx, -bw * 0.36, -bh - spireH * 0.45, -bw * 0.08, -bh - spireH * 0.45, rng, { jitter: 0.2, overshoot: 0.8, segments: 2 });
  ctx.strokeStyle = inkMid;
  ctx.lineWidth = 0.8;
  inkStrokeLine(ctx, bw * 0.24, -bh, bw * 0.24, -bh - spireH * 0.62, rng, { jitter: 0.2, overshoot: 0.4, segments: 2 });

  ctx.restore();
  return bh + spireH;
}

/**
 * Draws a weathered hand-inked timber/concrete utility pole with cross-arm,
 * ceramic pin insulators, and a side-mounted cylindrical transformer drum.
 */
function drawInkedUtilityPole(ctx, x, baseY, poleH, alpha, rng) {
  const ink = `rgba(182, 184, 190, ${(alpha * 0.66).toFixed(3)})`;
  const inkFill = `rgba(12, 14, 20, ${(Math.min(0.85, alpha * 1.2)).toFixed(3)})`;
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.35;
  inkStrokeLine(ctx, x, baseY + 6, x + 0.8, baseY - poleH, rng, { jitter: 0.35, overshoot: 0.6, segments: 3 });

  // Double cross-arms with diagonal knee braces
  const armY = baseY - poleH + 9;
  const armW = Math.max(12, poleH * 0.16);
  ctx.lineWidth = 1.1;
  inkStrokeLine(ctx, x - armW, armY, x + armW, armY, rng, { jitter: 0.25, overshoot: 1.0, segments: 2 });
  ctx.lineWidth = 0.7;
  inkStrokeLine(ctx, x - armW * 0.55, armY, x, armY + 7, rng, { jitter: 0.2, overshoot: 0.4, segments: 2 });
  inkStrokeLine(ctx, x + armW * 0.55, armY, x, armY + 7, rng, { jitter: 0.2, overshoot: 0.4, segments: 2 });

  // Ceramic pin insulators
  ctx.fillStyle = ink;
  for (const f of [-0.85, -0.45, 0.45, 0.85]) {
    ctx.fillRect(x + armW * f - 1, armY - 3, 2, 3);
  }

  // Pole-mounted cylindrical transformer drum
  ctx.fillStyle = inkFill;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.85;
  ctx.fillRect(x + 2, armY + 9, 6.5, 11);
  ctx.strokeRect(x + 2, armY + 9, 6.5, 11);
  ctx.restore();
  return { xLeft: x - armW * 0.85, xRight: x + armW * 0.85, y: armY - 1 };
}

function drawRuinedSkyline(ctx, w, h, layout) {
  const baseY = h * 0.96;
  const beaconNodes = [];
  const rng = createSeededRng(layout.width + 811);
  const intensity = layout.intensity;

  ctx.save();

  // 1. Far misty mountain ridge (light atmospheric ink wash)
  drawInkedMountainRidge(ctx, w, h, baseY - h * 0.05, Math.min(130, h * 0.14), 1.3, rng, {
    fillTop: `rgba(24, 28, 38, ${(0.34 * intensity).toFixed(3)})`,
    fillMid: `rgba(14, 17, 25, ${(0.48 * intensity).toFixed(3)})`,
    fillBottom: 'rgba(7, 8, 12, 0.76)',
    hatchStroke: `rgba(176, 184, 198, ${(0.08 * intensity).toFixed(3)})`,
    hatchStep: 15,
    rimStroke: `rgba(196, 200, 210, ${(0.18 * intensity).toFixed(3)})`,
    rimWidth: 0.85,
    mistColor: `rgba(154, 166, 188, ${(0.055 * intensity).toFixed(3)})`,
  });

  // 2. Midground cross-hatched ridge where the broadcast towers stand
  drawInkedMountainRidge(ctx, w, h, baseY, Math.min(96, h * 0.10), 4.1, rng, {
    fillTop: `rgba(16, 19, 27, ${(0.64 * intensity).toFixed(3)})`,
    fillMid: `rgba(10, 12, 18, ${(0.82 * intensity).toFixed(3)})`,
    fillBottom: 'rgba(6, 7, 11, 0.94)',
    hatchStroke: `rgba(194, 190, 180, ${(0.13 * intensity).toFixed(3)})`,
    hatchStep: 11,
    rimStroke: `rgba(216, 210, 198, ${(0.28 * intensity).toFixed(3)})`,
    rimWidth: 1.05,
    mistColor: `rgba(138, 152, 174, ${(0.045 * intensity).toFixed(3)})`,
  });

  // 3. Weathered utility poles & multi-strand drooping catenary powerlines across the horizon
  const poleCount = w < 640 ? 3 : 5;
  const poleTops = [];
  for (let p = 0; p < poleCount; p++) {
    const px = w * (0.06 + (p / (poleCount - 1)) * 0.88 + (rng() - 0.5) * 0.04);
    const poleH = Math.min(110, Math.max(54, h * (0.085 + rng() * 0.035)));
    const top = drawInkedUtilityPole(ctx, px, baseY - 6, poleH, 0.36 * intensity, rng);
    poleTops.push(top);
  }
  const lineColA = `rgba(196, 190, 178, ${(0.18 * intensity).toFixed(3)})`;
  const lineColB = `rgba(170, 176, 188, ${(0.12 * intensity).toFixed(3)})`;
  for (let p = 0; p < poleTops.length - 1; p++) {
    const a = poleTops[p];
    const b = poleTops[p + 1];
    const dist = Math.abs(b.xLeft - a.xRight);
    const sag = Math.min(48, Math.max(16, dist * 0.11));
    inkCatenaryWire(ctx, a.xLeft, a.y, b.xLeft, b.y, sag, rng, lineColA, 0.8);
    inkCatenaryWire(ctx, a.xRight, a.y + 1, b.xRight, b.y + 1, sag * 1.12, rng, lineColB, 0.65);
  }

  // 4. Hand-drawn hero lattice radio broadcast towers & concrete signal bunkers
  const towerFeederAnchors = [];
  for (const t of layout.towers) {
    const tx = t.x * w;
    const th = Math.min(390, Math.max(170, t.heightRatio * h * 1.15));
    const tw = Math.max(38, t.widthPx * 1.35);
    const drawAlpha = Math.min(0.86, t.alpha * 1.45 + 0.14);

    let tipOffsetY = th;
    if (t.style === 'lattice-pylon') {
      const mastH = drawInkedRadioTower(ctx, tx, baseY, th, tw, drawAlpha, t.leanDeg * 0.55, rng);
      tipOffsetY = th + mastH;
      towerFeederAnchors.push({ x: tx, y: baseY - th * 0.56 });
    } else {
      tipOffsetY = drawInkedRelayBunker(ctx, tx, baseY, th, tw, drawAlpha, t.leanDeg * 0.35, rng);
      towerFeederAnchors.push({ x: tx, y: baseY - th * 0.48 });
    }

    if (t.hasBeacon) {
      const rad = ((t.leanDeg * (t.style === 'lattice-pylon' ? 0.55 : 0.35)) * Math.PI) / 180;
      const tipY = -tipOffsetY;
      const bx = tx - Math.sin(rad) * tipY;
      const by = baseY + Math.cos(rad) * tipY;
      beaconNodes.push({ x: bx, y: by, phase: t.beaconPhase });
    }
  }

  // High-span transmission feeder cables sagging gently between distant towers
  if (towerFeederAnchors.length >= 2) {
    const spanCol = `rgba(202, 194, 180, ${(0.14 * intensity).toFixed(3)})`;
    for (let i = 0; i < towerFeederAnchors.length - 1; i++) {
      const a = towerFeederAnchors[i];
      const b = towerFeederAnchors[i + 1];
      inkCatenaryWire(ctx, a.x, a.y, b.x, b.y, 34 + (i % 2) * 18, rng, spanCol, 0.72);
    }
  }

  ctx.restore();
  return beaconNodes;
}

/**
 * Fallback documentary halftone silhouette drawn while the real SIHARU plate image loads.
 */
function drawFallbackHalftoneScene(ctx, x, y, w, h, rng) {
  const skyGrad = ctx.createLinearGradient(x, y, x, y + h);
  skyGrad.addColorStop(0, '#464139');
  skyGrad.addColorStop(0.58, '#8a8171');
  skyGrad.addColorStop(0.62, '#22201c');
  skyGrad.addColorStop(1, '#141311');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(x, y, w, h);

  // Distant relay tower silhouette inside archival photograph
  const tx = x + w * (0.28 + rng() * 0.44);
  const hy = y + h * 0.62;
  ctx.strokeStyle = 'rgba(18, 16, 14, 0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(tx - 7, hy + 8);
  ctx.lineTo(tx - 2, y + h * 0.14);
  ctx.moveTo(tx + 7, hy + 8);
  ctx.lineTo(tx + 2, y + h * 0.14);
  ctx.moveTo(tx - 11, y + h * 0.24);
  ctx.lineTo(tx + 11, y + h * 0.24);
  ctx.stroke();

  // Subtle halftone screen grain
  ctx.fillStyle = 'rgba(220, 210, 190, 0.12)';
  for (let gx = x + 2; gx < x + w - 2; gx += 3) {
    for (let gy = y + 2; gy < y + h - 2; gy += 3) {
      if ((gx + gy) % 2 === 0) ctx.fillRect(gx, gy, 1, 1);
    }
  }
}

function drawTornNewsprintClippings(ctx, w, h, layout, paperFiberPattern, photoPlates) {
  for (const paper of layout.papers) {
    const px = paper.x * w;
    const py = paper.y * h;
    const pw = Math.max(190, Math.min(350, paper.w * w));
    const ph = Math.max(185, Math.min(345, paper.h * h));
    const rng = createSeededRng(paper.seed);
    const tornPts = buildTornEdgePoints(pw, ph, rng, 11);
    const article = paper.article || STORY_ARTICLES[0];

    ctx.save();
    ctx.translate(px + pw * 0.5, py + ph * 0.5);
    ctx.rotate((paper.rotDeg * Math.PI) / 180);
    ctx.translate(-pw * 0.5, -ph * 0.5);
    ctx.globalAlpha = paper.opacity;

    // 1. Realistic soft multi-layer cast shadow lifting torn broadsheet off the dark wall
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 10;
    drawPolygonPath(ctx, tornPts);
    ctx.fillStyle = 'rgba(18, 16, 13, 0.92)';
    ctx.fill();
    ctx.restore();

    // 2. Clip to deckled torn paper silhouette
    ctx.save();
    drawPolygonPath(ctx, tornPts);
    ctx.clip();

    // Warm oxidized newsprint base (uneven aging toward edges)
    const paperGrad = ctx.createLinearGradient(0, 0, pw * 0.9, ph);
    paperGrad.addColorStop(0, '#cfc4ad');
    paperGrad.addColorStop(0.45, '#bfb39b');
    paperGrad.addColorStop(0.85, '#9d917c');
    paperGrad.addColorStop(1, '#7c7261');
    ctx.fillStyle = paperGrad;
    ctx.fillRect(0, 0, pw, ph);

    // Real wood-pulp cellulose fiber texture across the paper
    if (paperFiberPattern) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = paperFiberPattern;
      ctx.fillRect(0, 0, pw, ph);
      ctx.restore();
    }

    // Perimeter oxidation & soot aging halo along exposed torn edges
    const edgeAge = ctx.createRadialGradient(pw * 0.48, ph * 0.48, Math.min(pw, ph) * 0.25, pw * 0.5, ph * 0.5, Math.max(pw, ph) * 0.72);
    edgeAge.addColorStop(0, 'rgba(60, 44, 24, 0)');
    edgeAge.addColorStop(0.75, 'rgba(68, 50, 28, 0.16)');
    edgeAge.addColorStop(1, 'rgba(34, 24, 15, 0.42)');
    ctx.fillStyle = edgeAge;
    ctx.fillRect(0, 0, pw, ph);

    // 3. Broadsheet Masthead + Dateline + Classic Editorial Rules
    const padX = 12;
    const innerW = pw - padX * 2;
    let cursorY = 11;

    // Top thin rule + masthead title
    ctx.fillStyle = 'rgba(22, 20, 18, 0.86)';
    ctx.fillRect(padX, cursorY, innerW, 1.8);
    cursorY += 4;

    ctx.font = `700 ${Math.max(7.5, Math.round(pw * 0.035))}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = 'rgba(20, 18, 16, 0.88)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(article.masthead, pw * 0.5, cursorY);
    cursorY += Math.max(10, Math.round(pw * 0.044));

    ctx.fillStyle = 'rgba(24, 22, 19, 0.52)';
    ctx.fillRect(padX, cursorY, innerW, 0.7);
    cursorY += 2.5;

    // Dateline bar
    ctx.font = `600 ${Math.max(5.5, Math.round(pw * 0.022))}px "Courier New", Courier, monospace`;
    ctx.fillStyle = 'rgba(30, 27, 23, 0.74)';
    ctx.fillText(article.dateline, pw * 0.5, cursorY);
    cursorY += 8.5;

    ctx.fillStyle = 'rgba(20, 18, 16, 0.82)';
    ctx.fillRect(padX, cursorY, innerW, 1.4);
    ctx.fillRect(padX, cursorY + 2.4, innerW, 0.6);
    cursorY += 6.5;

    // 4. Real Multi-Line Story Headline + Italic Subhead Deck
    ctx.textAlign = 'left';
    const headSize = Math.max(10.5, Math.min(16, Math.round(pw * 0.056)));
    ctx.font = `700 ${headSize}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = 'rgba(16, 15, 13, 0.94)';
    const headLines = wrapTextLines(ctx, article.headline, innerW, 2);
    for (const hl of headLines) {
      ctx.fillText(hl, padX, cursorY);
      cursorY += headSize * 1.08;
    }

    // Italic subhead deck
    cursorY += 1.5;
    const subSize = Math.max(6.8, Math.min(8.5, pw * 0.028));
    ctx.font = `italic ${subSize}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = 'rgba(28, 25, 22, 0.80)';
    const subLines = wrapTextLines(ctx, article.subhead, innerW, 2);
    for (const sl of subLines) {
      ctx.fillText(sl, padX, cursorY);
      cursorY += subSize * 1.22;
    }

    cursorY += 3;
    ctx.fillStyle = 'rgba(26, 24, 21, 0.36)';
    ctx.fillRect(padX, cursorY, innerW, 0.6);
    cursorY += 5;

    // 5. Real Halftone Archival Photograph from the SIHARU World + Figure Caption
    if (paper.hasHalftonePhoto && ph - cursorY > 68) {
      const imgW = innerW;
      const imgH = Math.max(46, Math.min(96, Math.round(ph * 0.30)));
      const plateCanvas = photoPlates.get(article.photoSrc);

      ctx.save();
      if (plateCanvas) {
        ctx.drawImage(plateCanvas, padX, cursorY, imgW, imgH);
      } else {
        drawFallbackHalftoneScene(ctx, padX, cursorY, imgW, imgH, rng);
      }
      // Print border frame
      ctx.strokeStyle = 'rgba(18, 16, 14, 0.82)';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(padX, cursorY, imgW, imgH);
      ctx.restore();

      cursorY += imgH + 3;
      // Italic photo caption
      ctx.font = `italic ${Math.max(5.8, Math.round(pw * 0.023))}px Georgia, "Times New Roman", serif`;
      ctx.fillStyle = 'rgba(22, 19, 16, 0.84)';
      const capLines = wrapTextLines(ctx, article.photoCaption, innerW, 1);
      if (capLines[0]) {
        ctx.fillText(capLines[0], padX, cursorY);
        cursorY += 8.5;
      }
      ctx.fillStyle = 'rgba(24, 21, 18, 0.36)';
      ctx.fillRect(padX, cursorY, innerW, 0.5);
      cursorY += 4.5;
    }

    // 6. Real Multi-Column Typeset Story Copy with Drop Cap & Brushed Marker Redactions
    const cols = pw > 255 ? paper.columns : 2;
    const colGap = 9;
    const colW = (innerW - colGap * (cols - 1)) / cols;
    const bodyText = Array.isArray(article.body) ? article.body.join(' ') : '';
    const bodyFontSize = Math.max(6.4, Math.min(7.4, pw * 0.025));
    const lineH = bodyFontSize * 1.32;
    const maxRowsPerCol = Math.max(2, Math.floor((ph - cursorY - 9) / lineH));

    ctx.font = `${bodyFontSize}px Georgia, "Times New Roman", serif`;
    const allLines = wrapTextLines(ctx, bodyText, colW, maxRowsPerCol * cols + 8);

    let lineCursor = 0;
    let redactionsLeft = paper.redactions;
    let measuredDropW = 11;

    for (let c = 0; c < cols; c++) {
      const cx = padX + c * (colW + colGap);
      if (c > 0) {
        ctx.fillStyle = 'rgba(22, 20, 17, 0.28)';
        ctx.fillRect(cx - colGap * 0.5, cursorY, 0.65, ph - cursorY - 9);
      }

      for (let r = 0; r < maxRowsPerCol; r++) {
        const ly = cursorY + r * lineH;
        if (ly + lineH > ph - 7) break;
        const txt = allLines[lineCursor % Math.max(1, allLines.length)] || '';
        lineCursor++;

        // Authentic editorial drop cap at start of Column 1
        if (c === 0 && r === 0 && txt.length > 1) {
          const dropSize = Math.round(lineH * 2.1);
          ctx.font = `700 ${dropSize}px Georgia, "Times New Roman", serif`;
          ctx.fillStyle = 'rgba(14, 13, 11, 0.94)';
          ctx.fillText(txt[0], cx, ly - 1.5);
          measuredDropW = ctx.measureText(txt[0]).width + 3;
          ctx.font = `${bodyFontSize}px Georgia, "Times New Roman", serif`;
          ctx.fillStyle = 'rgba(18, 16, 14, 0.88)';
          ctx.fillText(txt.slice(1), cx + measuredDropW, ly, Math.max(14, colW - measuredDropW));
        } else if (c === 0 && r === 1) {
          ctx.font = `${bodyFontSize}px Georgia, "Times New Roman", serif`;
          ctx.fillStyle = 'rgba(18, 16, 14, 0.88)';
          ctx.fillText(txt, cx + measuredDropW, ly, Math.max(14, colW - measuredDropW));
        } else {
          ctx.font = `${bodyFontSize}px Georgia, "Times New Roman", serif`;
          ctx.fillStyle = `rgba(18, 16, 14, ${0.82 + (r % 3) * 0.04})`;
          ctx.fillText(txt, cx, ly, colW);

          // Occasional realistic hand-brushed black marker redaction over sensitive phrase
          if (redactionsLeft > 0 && r >= 2 && rng() < 0.14) {
            const rw = colW * (0.45 + rng() * 0.45);
            drawMarkerRedaction(ctx, cx + rng() * (colW - rw), ly - 0.5, rw, lineH * 0.82, rng);
            redactionsLeft--;
          }
        }
      }
    }

    // 7. Realistic Rain / Coffee Water-Stain Ring (delicate pigment tide ring, not solid blob)
    if (paper.hasWaterRing) {
      const rx = pw * (0.18 + rng() * 0.64);
      const ry = ph * (0.24 + rng() * 0.56);
      const rad = 22 + rng() * 34;
      const ringGrad = ctx.createRadialGradient(rx, ry, rad * 0.65, rx, ry, rad);
      ringGrad.addColorStop(0, 'rgba(92, 64, 34, 0.02)');
      ringGrad.addColorStop(0.80, 'rgba(84, 56, 28, 0.08)');
      ringGrad.addColorStop(0.93, 'rgba(66, 42, 20, 0.24)');
      ringGrad.addColorStop(1, 'rgba(66, 42, 20, 0)');
      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. Sharp Physical Paper Fold Creases (vertical + subtle horizontal)
    const foldX = pw * (0.44 + rng() * 0.14);
    const vFold = ctx.createLinearGradient(foldX - 7, 0, foldX + 7, 0);
    vFold.addColorStop(0, 'rgba(0,0,0,0)');
    vFold.addColorStop(0.46, 'rgba(18, 14, 10, 0.28)');
    vFold.addColorStop(0.52, 'rgba(255, 248, 232, 0.26)');
    vFold.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = vFold;
    ctx.fillRect(foldX - 7, 0, 14, ph);

    const foldY = ph * (0.46 + rng() * 0.16);
    const hFold = ctx.createLinearGradient(0, foldY - 5, 0, foldY + 5);
    hFold.addColorStop(0, 'rgba(0,0,0,0)');
    hFold.addColorStop(0.45, 'rgba(18, 14, 10, 0.18)');
    hFold.addColorStop(0.55, 'rgba(255, 248, 232, 0.18)');
    hFold.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hFold;
    ctx.fillRect(0, foldY - 5, pw, 10);

    // 9. Distressed Vintage Rubber Stamp
    if (paper.hasStamp && article.stamp) {
      drawRubberStamp(
        ctx,
        pw * (0.68 + rng() * 0.14),
        ph * (0.74 + rng() * 0.12),
        article.stamp,
        paper.stampAngle || -12,
        rng
      );
    }

    ctx.restore(); // end torn-paper clip

    // 10. Raw fibrous deckled paper tear rim (outer dark bevel + inner pale exposed pulp)
    drawPolygonPath(ctx, tornPts);
    ctx.strokeStyle = 'rgba(240, 230, 206, 0.48)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 11. Realistic Hand-Torn Translucent Masking Tape Holding the Clipping
    if (paper.hasTape) {
      drawTornMaskingTape(ctx, pw * (0.46 + (rng() - 0.5) * 0.24), 4, 58, 15, paper.tapeAngle, rng);
    }
    if (paper.hasSecondTape) {
      drawTornMaskingTape(ctx, pw * 0.86, ph - 6, 44, 13, -38 + rng() * 18, rng);
    }

    ctx.restore();
  }
}

function drawRansomStrips(ctx, w, h, layout, paperFiberPattern) {
  for (const strip of layout.ransomStrips) {
    const sx = strip.x * w;
    const sy = strip.y * h;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((strip.rotDeg * Math.PI) / 180);
    ctx.scale(strip.scale, strip.scale);
    ctx.globalAlpha = strip.opacity;

    let cursorX = 0;
    for (const chip of strip.chips) {
      if (chip.isSpace) {
        cursorX += 11;
        continue;
      }
      const chipRng = createSeededRng(chip.seed || 515);
      const fontSize = Math.round(16 * chip.scale);
      const fontFace = chip.fontFamily || (chip.serif ? 'Georgia, "Times New Roman", serif' : '"Courier New", monospace');
      ctx.font = `${chip.fontStyle} ${fontSize}px ${fontFace}`;
      const textW = Math.max(10, ctx.measureText(chip.char).width);
      const cw = textW + chip.padX * 2;
      const ch = fontSize + chip.padY * 2;
      const poly = buildScissorsCutPoly(cw, ch, chipRng);

      ctx.save();
      ctx.translate(cursorX + cw * 0.5, chip.offsetY);
      ctx.rotate((chip.rotDeg * Math.PI) / 180);

      // Soft physical drop shadow lifting hand-cut chip off background
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.64)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 2.5;
      ctx.shadowOffsetY = 3.5;
      drawPolygonPath(ctx, poly);
      ctx.fillStyle = chip.bg;
      ctx.fill();
      ctx.restore();

      // Clip to irregular scissors-cut paper chip polygon
      ctx.save();
      drawPolygonPath(ctx, poly);
      ctx.clip();

      const grad = ctx.createLinearGradient(-cw * 0.5, -ch * 0.5, cw * 0.5, ch * 0.5);
      grad.addColorStop(0, chip.bg);
      grad.addColorStop(1, chip.bg2 || chip.bg);
      ctx.fillStyle = grad;
      ctx.fillRect(-cw * 0.5 - 3, -ch * 0.5 - 3, cw + 6, ch + 6);

      if (paperFiberPattern) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = paperFiberPattern;
        ctx.fillRect(-cw * 0.5 - 3, -ch * 0.5 - 3, cw + 6, ch + 6);
        ctx.restore();
      }

      // Inked letterform with slight press-wear alpha
      ctx.save();
      ctx.globalAlpha = chip.inkWear || 0.92;
      ctx.fillStyle = chip.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(chip.char, 0, 1);
      ctx.restore();

      ctx.restore();

      // Raw paper cut bevel highlight
      drawPolygonPath(ctx, poly);
      ctx.strokeStyle = chip.border;
      ctx.lineWidth = 0.75;
      ctx.stroke();

      ctx.restore();
      cursorX += cw + 3.2;
    }

    ctx.restore();
  }
}

function applyPostProcessingPass(ctx, w, h, layout, grainPattern) {
  const intensity = layout.intensity;

  // 1. Subtle anamorphic optical light flare bar across mid-upper frame
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const flareY = h * 0.26;
  const flareGrad = ctx.createLinearGradient(0, flareY - 22, 0, flareY + 22);
  flareGrad.addColorStop(0, 'rgba(0,0,0,0)');
  flareGrad.addColorStop(0.5, `rgba(226, 72, 64, ${0.058 * intensity})`);
  flareGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = flareGrad;
  ctx.fillRect(0, flareY - 22, w, 44);
  ctx.restore();

  // 2. Whisper-fine horizontal micro-scanlines
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.restore();

  // 3. Tactile darkroom film grain
  if (grainPattern) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = grainPattern;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 4. Deep cinematic edge vignette & legibility shadow scrim
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.48,
    Math.min(w, h) * 0.24,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.80
  );
  vig.addColorStop(0, 'rgba(7, 8, 12, 0.12)');
  vig.addColorStop(0.7, 'rgba(7, 8, 12, 0.40)');
  vig.addColorStop(1, 'rgba(5, 6, 9, 0.82)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Soft obsidian seam fades top & bottom so section borders blend seamlessly
  const edgeH = Math.min(120, h * 0.18);
  const topFade = ctx.createLinearGradient(0, 0, 0, edgeH);
  topFade.addColorStop(0, 'rgba(8, 8, 10, 0.72)');
  topFade.addColorStop(1, 'rgba(8, 8, 10, 0)');
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, w, edgeH);

  const botFade = ctx.createLinearGradient(0, h - edgeH, 0, h);
  botFade.addColorStop(0, 'rgba(8, 8, 10, 0)');
  botFade.addColorStop(1, 'rgba(8, 8, 10, 0.78)');
  ctx.fillStyle = botFade;
  ctx.fillRect(0, h - edgeH, w, edgeH);
}

export function createBackdropCollageEngine({ prefersReduced = false } = {}) {
  const entries = [];
  const photoPlates = new Map();
  let photoLoadsStarted = false;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;
  let elapsed = 0;
  let resizeObserver = null;

  const onPointerMove = (e) => {
    pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
  };
  if (!prefersReduced) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  let reBakeTimer = null;

  function scheduleRebakeForPhotos() {
    if (reBakeTimer) clearTimeout(reBakeTimer);
    reBakeTimer = setTimeout(() => {
      reBakeTimer = null;
      for (const entry of entries) {
        if (!entry.host.isConnected) continue;
        const r = entry.host.getBoundingClientRect();
        if (r.width >= 40 && r.height >= 40) {
          bakeEntry(entry, true);
        }
      }
    }, 160);
  }

  function preloadArchivalPhotos() {
    if (photoLoadsStarted) return;
    photoLoadsStarted = true;
    const uniqueSrcs = new Set(STORY_ARTICLES.map((a) => a.photoSrc).filter(Boolean));
    for (const src of uniqueSrcs) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const plate = buildHalftonePlate(img);
        if (plate) {
          photoPlates.set(src, plate);
          scheduleRebakeForPhotos();
        }
      };
      img.src = src;
    }
  }

  function bakeEntry(entry, force = false) {
    const rect = entry.host.getBoundingClientRect();
    const cssW = Math.round(rect.width);
    const cssH = Math.round(rect.height);
    if (cssW < 40 || cssH < 40) return false;

    // Higher cap for sharp newsprint typography while remaining fast on tall sections
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const maxDim = 2400;
    const scaleX = cssW * dpr > maxDim ? maxDim / cssW : dpr;
    const scaleY = cssH * dpr > maxDim ? maxDim / cssH : dpr;
    const scale = Math.min(scaleX, scaleY);
    const bufW = Math.max(120, Math.round(cssW * scale));
    const bufH = Math.max(80, Math.round(cssH * scale));

    if (!force && entry.bufW === bufW && entry.bufH === bufH && entry.offscreen) {
      return true;
    }

    entry.cssW = cssW;
    entry.cssH = cssH;
    entry.bufW = bufW;
    entry.bufH = bufH;
    entry.scale = scale;

    entry.canvas.width = bufW;
    entry.canvas.height = bufH;

    const off = document.createElement('canvas');
    off.width = bufW;
    off.height = bufH;
    const octx = off.getContext('2d');
    if (!octx) return false;

    octx.save();
    octx.scale(scale, scale);

    const layout = generateBackdropLayout({
      theme: entry.theme,
      width: cssW,
      height: cssH,
    });
    const grainPattern = createGrainPattern(octx);
    const paperFiberPattern = createPaperFiberPattern(octx);

    drawFalloutAtmosphere(octx, cssW, cssH, layout);
    const beacons = drawRuinedSkyline(octx, cssW, cssH, layout);
    drawTornNewsprintClippings(octx, cssW, cssH, layout, paperFiberPattern, photoPlates);
    drawRansomStrips(octx, cssW, cssH, layout, paperFiberPattern);
    applyPostProcessingPass(octx, cssW, cssH, layout, grainPattern);

    octx.restore();

    entry.offscreen = off;
    entry.layout = layout;
    entry.beacons = beacons;
    drawEntryFrame(entry, elapsed);
    return true;
  }

  function drawEntryFrame(entry, timeSec) {
    if (!entry.offscreen || !entry.ctx || !entry.layout) return;
    const ctx = entry.ctx;
    const w = entry.cssW;
    const h = entry.cssH;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, entry.bufW, entry.bufH);

    // Subtle pointer parallax shift on baked post-apocalyptic composite
    const shiftX = prefersReduced ? 0 : -smoothPtrX * 5.5 * entry.scale;
    const shiftY = prefersReduced ? 0 : -smoothPtrY * 4.0 * entry.scale;
    ctx.drawImage(entry.offscreen, shiftX, shiftY);

    ctx.scale(entry.scale, entry.scale);

    // Pulsing distant crimson relay-tower beacons
    if (entry.beacons?.length) {
      for (const b of entry.beacons) {
        const pulse = prefersReduced ? 0.65 : 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * 2.1 + b.phase), 2.5);
        const bx = b.x + shiftX / entry.scale;
        const by = b.y + shiftY / entry.scale;
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, 18);
        g.addColorStop(0, `rgba(255, 86, 72, ${0.72 * pulse})`);
        g.addColorStop(0.45, `rgba(232, 46, 48, ${0.26 * pulse})`);
        g.addColorStop(1, 'rgba(232, 46, 48, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Drifting post-apocalyptic ash flakes & rising warm ember sparks
    if (!prefersReduced && entry.layout.motes?.length) {
      for (const m of entry.layout.motes) {
        const mx = (((m.x + timeSec * m.speedX + Math.sin(timeSec * 0.7 + m.phase) * 0.015) % 1) + 1) % 1;
        const my = (((m.y + timeSec * m.speedY) % 1) + 1) % 1;
        const px = mx * w;
        const py = my * h;
        const flicker = 0.6 + 0.4 * Math.sin(timeSec * 3.1 + m.phase);
        if (m.isEmber) {
          ctx.fillStyle = `rgba(255, 146, 74, ${m.alpha * flicker})`;
          ctx.beginPath();
          ctx.arc(px, py, m.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(timeSec * 0.4 + m.phase);
          ctx.fillStyle = `rgba(210, 204, 192, ${m.alpha * flicker})`;
          ctx.fillRect(-m.size * 0.6, -m.size * 0.35, m.size * 1.2, m.size * 0.7);
          ctx.restore();
        }
      }
    }

    ctx.restore();
  }

  let photosPreloaded = false;
  function ensurePhotosPreloaded() {
    if (photosPreloaded) return;
    photosPreloaded = true;
    preloadArchivalPhotos();
  }

  function isHostNearViewport(hostEl, margin = 480) {
    if (!hostEl || !hostEl.isConnected) return false;
    const vh = window.innerHeight || 900;
    const r = hostEl.getBoundingClientRect();
    return r.width >= 40 && r.height >= 40 && r.bottom >= -margin && r.top <= vh + margin;
  }

  function registerHost(hostEl, theme) {
    if (!hostEl || hostEl.dataset.backdropMounted === '1') return;
    hostEl.dataset.backdropMounted = '1';

    const canvas = document.createElement('canvas');
    canvas.className = 'backdrop-collage-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.backdropCanvas = theme;
    hostEl.insertBefore(canvas, hostEl.firstChild);

    const ctx = canvas.getContext('2d');
    const entry = {
      host: hostEl,
      theme: theme || hostEl.dataset.backdropTheme || 'exhibition',
      canvas,
      ctx,
      offscreen: null,
      layout: null,
      beacons: [],
      cssW: 0,
      cssH: 0,
      bufW: 0,
      bufH: 0,
      scale: 1,
    };
    entries.push(entry);

    // Only bake immediately if already near viewport; off-screen sections bake lazily on scroll
    if (isHostNearViewport(hostEl, 240)) {
      ensurePhotosPreloaded();
      bakeEntry(entry);
    }

    if (resizeObserver) {
      resizeObserver.observe(hostEl);
    }
  }

  function mountAll(root = document) {
    if (typeof ResizeObserver !== 'undefined' && !resizeObserver) {
      resizeObserver = new ResizeObserver((list) => {
        for (const item of list) {
          const entry = entries.find((e) => e.host === item.target);
          if (entry && (entry.offscreen || isHostNearViewport(entry.host, 360))) {
            ensurePhotosPreloaded();
            bakeEntry(entry);
          }
        }
      });
    }
    const hosts = Array.from(root.querySelectorAll('[data-backdrop-theme]'));
    for (const host of hosts) {
      registerHost(host, host.dataset.backdropTheme);
    }
  }

  function refreshAll() {
    for (const entry of entries) {
      if (entry.offscreen || isHostNearViewport(entry.host, 360)) {
        ensurePhotosPreloaded();
        bakeEntry(entry);
      }
    }
  }

  function renderTick(dt) {
    if (document.hidden || !entries.length) return;
    elapsed += dt;
    const smooth = 1 - Math.exp(-5 * dt);
    smoothPtrX += (pointerX - smoothPtrX) * smooth;
    smoothPtrY += (pointerY - smoothPtrY) * smooth;

    const vh = window.innerHeight || 900;
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (!entry.host.isConnected) continue;
      const r = entry.host.getBoundingClientRect();
      if (r.width < 40 || r.height < 40) continue;
      if (!entry.offscreen && r.bottom >= -480 && r.top <= vh + 480) {
        ensurePhotosPreloaded();
        bakeEntry(entry);
      }
      if (r.bottom < -120 || r.top > vh + 120) continue;
      if (!prefersReduced && entry.offscreen) {
        drawEntryFrame(entry, elapsed);
      }
    }
  }

  function destroy() {
    if (reBakeTimer) clearTimeout(reBakeTimer);
    window.removeEventListener('pointermove', onPointerMove);
    resizeObserver?.disconnect();
    entries.forEach((e) => e.canvas.remove());
    entries.length = 0;
  }

  return { mountAll, refreshAll, renderTick, destroy };
}
