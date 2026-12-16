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

function drawRuinedSkyline(ctx, w, h, layout) {
  const baseY = h * 0.96;
  const beaconNodes = [];

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  const steps = 18;
  const rng = createSeededRng(layout.width + 811);
  for (let i = 0; i <= steps; i++) {
    const px = (i / steps) * w;
    const py = baseY - (18 + rng() * (h * 0.085));
    ctx.lineTo(px, py);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  const ridgeGrad = ctx.createLinearGradient(0, baseY - h * 0.12, 0, h);
  ridgeGrad.addColorStop(0, `rgba(18, 22, 32, ${0.52 * layout.intensity})`);
  ridgeGrad.addColorStop(1, 'rgba(6, 7, 11, 0.85)');
  ctx.fillStyle = ridgeGrad;
  ctx.fill();

  // Sagging broken power/signal cables connecting distant towers
  if (layout.towers.length >= 2) {
    ctx.strokeStyle = `rgba(186, 174, 154, ${0.11 * layout.intensity})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < layout.towers.length - 1; i++) {
      const a = layout.towers[i];
      const b = layout.towers[i + 1];
      const ax = a.x * w;
      const ay = baseY - a.heightRatio * h * 0.72;
      const bx = b.x * w;
      const by = baseY - b.heightRatio * h * 0.72;
      const midX = (ax + bx) * 0.5;
      const sag = Math.max(ay, by) + 28 + (i % 2) * 20;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(midX, sag, bx, by);
      ctx.stroke();
    }
  }

  for (const t of layout.towers) {
    const tx = t.x * w;
    const th = Math.min(340, t.heightRatio * h);
    const tw = t.widthPx;
    ctx.save();
    ctx.translate(tx, baseY);
    ctx.rotate((t.leanDeg * Math.PI) / 180);

    if (t.style === 'lattice-pylon') {
      ctx.strokeStyle = `rgba(164, 176, 196, ${t.alpha * 0.95})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-tw * 0.55, 0);
      ctx.lineTo(-tw * 0.12, -th);
      ctx.moveTo(tw * 0.55, 0);
      ctx.lineTo(tw * 0.12, -th);
      const rungs = 6;
      for (let r = 1; r < rungs; r++) {
        const u = r / rungs;
        const y0 = -th * u;
        const y1 = -th * ((r - 1) / rungs);
        const hw0 = tw * (0.55 - 0.43 * u);
        const hw1 = tw * (0.55 - 0.43 * ((r - 1) / rungs));
        ctx.moveTo(-hw0, y0);
        ctx.lineTo(hw0, y0);
        ctx.moveTo(-hw1, y1);
        ctx.lineTo(hw0, y0);
        ctx.moveTo(hw1, y1);
        ctx.lineTo(-hw0, y0);
      }
      ctx.moveTo(-tw * 0.75, -th * 0.86);
      ctx.lineTo(tw * 0.75, -th * 0.86);
      ctx.moveTo(0, -th);
      ctx.lineTo(0, -th - 22);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(22, 26, 36, ${t.alpha * 1.45})`;
      ctx.beginPath();
      ctx.moveTo(-tw * 0.7, 0);
      ctx.lineTo(-tw * 0.7, -th * 0.92);
      ctx.lineTo(-tw * 0.18, -th);
      ctx.lineTo(tw * 0.22, -th * 0.78);
      ctx.lineTo(tw * 0.7, -th * 0.84);
      ctx.lineTo(tw * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(218, 174, 114, ${t.alpha * 0.52})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (t.hasBeacon) {
      const rad = (t.leanDeg * Math.PI) / 180;
      const tipY = -(th + (t.style === 'lattice-pylon' ? 22 : 2));
      const bx = tx - Math.sin(rad) * tipY;
      const by = baseY + Math.cos(rad) * tipY;
      beaconNodes.push({ x: bx, y: by, phase: t.beaconPhase });
    }
    ctx.restore();
  }
  ctx.restore();
  return beaconNodes;
}

function drawStylizedBoxes(ctx, w, h, layout) {
  const toneMap = {
    crimson: { stroke: 'rgba(214, 66, 68, 0.44)', fill: 'rgba(176, 36, 40, 0.09)', accent: '#d64244' },
    ochre: { stroke: 'rgba(212, 162, 78, 0.40)', fill: 'rgba(182, 130, 52, 0.08)', accent: '#d4a24e' },
    cyan: { stroke: 'rgba(122, 178, 214, 0.34)', fill: 'rgba(62, 138, 188, 0.07)', accent: '#7ab2d6' },
  };

  for (const box of layout.boxes) {
    const bx = box.x * w;
    const by = box.y * h;
    const bw = Math.max(52, box.w * w);
    const bh = Math.max(20, box.h * h);
    const tone = toneMap[box.accentTone] || toneMap.ochre;
    const rng = createSeededRng(box.seed || 77);

    ctx.save();
    ctx.translate(bx + bw * 0.5, by + bh * 0.5);
    ctx.rotate((box.rotDeg * Math.PI) / 180);
    ctx.globalAlpha = box.opacity;

    if (box.hasOffsetShadow) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.fillRect(-bw * 0.5 + 7, -bh * 0.5 + 8, bw, bh);
    }

    if (box.kind === 'monolith-slab') {
      const slabGrad = ctx.createLinearGradient(-bw * 0.5, -bh * 0.5, bw * 0.5, bh * 0.5);
      slabGrad.addColorStop(0, 'rgba(24, 27, 36, 0.86)');
      slabGrad.addColorStop(1, 'rgba(10, 12, 17, 0.92)');
      ctx.fillStyle = slabGrad;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = tone.stroke;
      ctx.lineWidth = 0.9;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.fillStyle = 'rgba(232, 222, 200, 0.14)';
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, 1.2);
    } else if (box.kind === 'wireframe') {
      // Archival contact-sheet / darkroom drafting frame with ruler ticks & accession code
      ctx.strokeStyle = 'rgba(218, 62, 62, 0.24)';
      ctx.lineWidth = 0.85;
      ctx.strokeRect(-bw * 0.5 - 1.2, -bh * 0.5, bw, bh);
      ctx.strokeStyle = tone.stroke;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);

      if (bw > 90 && bh > 56) {
        ctx.strokeStyle = 'rgba(220, 212, 194, 0.14)';
        ctx.strokeRect(-bw * 0.5 + 7, -bh * 0.5 + 7, bw - 14, bh - 14);
        // Fine millimeter scale ticks along top rail
        ctx.beginPath();
        for (let tx = -bw * 0.5 + 14; tx < bw * 0.5 - 14; tx += 12) {
          const tickH = Math.round(tx) % 36 === 0 ? 5 : 2.5;
          ctx.moveTo(tx, -bh * 0.5);
          ctx.lineTo(tx, -bh * 0.5 + tickH);
        }
        ctx.stroke();
        if (box.code) {
          ctx.font = '600 7.5px "Courier New", monospace';
          ctx.fillStyle = 'rgba(228, 218, 198, 0.42)';
          ctx.fillText(box.code, -bw * 0.5 + 10, bh * 0.5 - 10);
        }
      }
    } else if (box.kind === 'hatched') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.clip();
      ctx.fillStyle = tone.fill;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = tone.stroke;
      ctx.lineWidth = 0.75;
      const diag = bw + bh;
      ctx.beginPath();
      for (let d = -diag; d < diag; d += 11) {
        ctx.moveTo(-bw * 0.5 + d, -bh * 0.5);
        ctx.lineTo(-bw * 0.5 + d - bh, bh * 0.5);
      }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = tone.stroke;
      ctx.lineWidth = 0.85;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
    } else if (box.kind === 'hazard-strip') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.clip();
      ctx.fillStyle = 'rgba(18, 17, 15, 0.88)';
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.fillStyle = box.accentTone === 'crimson' ? 'rgba(186, 46, 48, 0.56)' : 'rgba(196, 144, 58, 0.50)';
      const step = 18;
      for (let x = -bw * 0.5 - bh; x < bw * 0.5 + bh; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, bh * 0.5);
        ctx.lineTo(x + bh * 0.65, -bh * 0.5);
        ctx.lineTo(x + bh * 0.65 + 7, -bh * 0.5);
        ctx.lineTo(x + 7, bh * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      // Weathered paint chipping & soot grime over hazard tape
      ctx.fillStyle = 'rgba(14, 14, 16, 0.55)';
      for (let g = 0; g < 18; g++) {
        ctx.fillRect(-bw * 0.5 + rng() * bw, -bh * 0.5 + rng() * bh, 2 + rng() * 9, 1 + rng() * 3);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(222, 212, 192, 0.22)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
    }

    if (box.hasCrops) {
      ctx.strokeStyle = 'rgba(232, 222, 202, 0.36)';
      ctx.lineWidth = 0.85;
      const c = 7;
      const x0 = -bw * 0.5;
      const y0 = -bh * 0.5;
      const x1 = bw * 0.5;
      const y1 = bh * 0.5;
      ctx.beginPath();
      ctx.moveTo(x0 - 4, y0); ctx.lineTo(x0 + c, y0);
      ctx.moveTo(x0, y0 - 4); ctx.lineTo(x0, y0 + c);
      ctx.moveTo(x1 + 4, y1); ctx.lineTo(x1 - c, y1);
      ctx.moveTo(x1, y1 + 4); ctx.lineTo(x1, y1 - c);
      ctx.stroke();
    }

    ctx.restore();
  }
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
    drawStylizedBoxes(octx, cssW, cssH, layout);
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
    bakeEntry(entry);

    if (resizeObserver) {
      resizeObserver.observe(hostEl);
    }
  }

  function mountAll(root = document) {
    preloadArchivalPhotos();
    if (typeof ResizeObserver !== 'undefined' && !resizeObserver) {
      resizeObserver = new ResizeObserver((list) => {
        for (const item of list) {
          const entry = entries.find((e) => e.host === item.target);
          if (entry) bakeEntry(entry);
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
      bakeEntry(entry);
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
      if (r.bottom < -120 || r.top > vh + 120) continue;
      if (!entry.offscreen) bakeEntry(entry);
      if (!prefersReduced) {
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
