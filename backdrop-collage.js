// backdrop-collage.js — Post-Apocalyptic Rendered & Post-Processed Backdrop Engine
// Renders atmospheric fallout lighting, distant ruined relay silhouettes, stylized brutalist
// rectangles, torn newsprint broadsheets, ransom-note cutout strips, chromatic fringe,
// film grain, and drifting ash/ember motes behind archive sections without touching artwork <img>s.

import {
  createSeededRng,
  buildTornEdgePoints,
  generateBackdropLayout,
} from '/backdrop-collage-logic.js?v=2';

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

function drawPolygonPath(ctx, pts) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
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
    { x: w * 0.18, y: upperY * 1.15, r: Math.max(w * 0.36, 360), c0: `rgba(220, 46, 48, ${0.12 * intensity})`, c1: 'rgba(220, 46, 48, 0)' },
    { x: w * 0.78, y: h * 0.22, r: Math.max(w, h) * 0.56, c0: `rgba(218, 146, 56, ${0.13 * intensity})`, c1: 'rgba(218, 146, 56, 0)' },
    { x: w * 0.16, y: h * 0.76, r: Math.max(w, h) * 0.52, c0: `rgba(220, 46, 48, ${0.15 * intensity})`, c1: 'rgba(220, 46, 48, 0)' },
    { x: w * 0.52, y: h * 0.42, r: Math.max(w, h) * 0.62, c0: `rgba(74, 134, 188, ${0.095 * intensity})`, c1: 'rgba(74, 134, 188, 0)' },
    { x: w * 0.88, y: h * 0.85, r: Math.max(w, h) * 0.44, c0: `rgba(176, 44, 46, ${0.11 * intensity})`, c1: 'rgba(176, 44, 46, 0)' },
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

  // Distant fractured ridge silhouette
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

  // Ruined lattice relay towers & fractured concrete monoliths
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
      // Tapered A-frame mast
      ctx.beginPath();
      ctx.moveTo(-tw * 0.55, 0);
      ctx.lineTo(-tw * 0.12, -th);
      ctx.moveTo(tw * 0.55, 0);
      ctx.lineTo(tw * 0.12, -th);
      // Cross lattice rungs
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
      // Top cross-arm antenna
      ctx.moveTo(-tw * 0.75, -th * 0.86);
      ctx.lineTo(tw * 0.75, -th * 0.86);
      ctx.moveTo(0, -th);
      ctx.lineTo(0, -th - 22);
      ctx.stroke();
    } else {
      // Fractured brutalist concrete tower ruin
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
    crimson: { stroke: 'rgba(232, 62, 64, 0.56)', fill: 'rgba(196, 36, 40, 0.14)', accent: '#e83b3b' },
    ochre: { stroke: 'rgba(223, 167, 66, 0.48)', fill: 'rgba(192, 134, 48, 0.12)', accent: '#dfa742' },
    cyan: { stroke: 'rgba(126, 190, 232, 0.42)', fill: 'rgba(66, 156, 212, 0.10)', accent: '#5ebcf5' },
  };

  for (const box of layout.boxes) {
    const bx = box.x * w;
    const by = box.y * h;
    const bw = Math.max(44, box.w * w);
    const bh = Math.max(22, box.h * h);
    const tone = toneMap[box.accentTone] || toneMap.ochre;

    ctx.save();
    ctx.translate(bx + bw * 0.5, by + bh * 0.5);
    ctx.rotate((box.rotDeg * Math.PI) / 180);
    ctx.globalAlpha = box.opacity;

    if (box.hasOffsetShadow) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fillRect(-bw * 0.5 + 8, -bh * 0.5 + 9, bw, bh);
    }

    if (box.kind === 'monolith-slab') {
      const slabGrad = ctx.createLinearGradient(-bw * 0.5, -bh * 0.5, bw * 0.5, bh * 0.5);
      slabGrad.addColorStop(0, 'rgba(26, 30, 42, 0.88)');
      slabGrad.addColorStop(1, 'rgba(11, 13, 19, 0.92)');
      ctx.fillStyle = slabGrad;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = tone.stroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      // Specular top bevel edge
      ctx.fillStyle = 'rgba(235, 226, 208, 0.18)';
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, 1.5);
    } else if (box.kind === 'wireframe') {
      // Subtle chromatic offset twin wireframe
      ctx.strokeStyle = 'rgba(232, 59, 59, 0.34)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw * 0.5 - 1.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = 'rgba(66, 196, 255, 0.28)';
      ctx.strokeRect(-bw * 0.5 + 1.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = tone.stroke;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      // Inner recessed frame
      if (bw > 80 && bh > 50) {
        ctx.strokeStyle = 'rgba(220, 214, 200, 0.16)';
        ctx.strokeRect(-bw * 0.5 + 7, -bh * 0.5 + 7, bw - 14, bh - 14);
      }
    } else if (box.kind === 'hatched') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.clip();
      ctx.fillStyle = tone.fill;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = tone.stroke;
      ctx.lineWidth = 1;
      const diag = bw + bh;
      ctx.beginPath();
      for (let d = -diag; d < diag; d += 10) {
        ctx.moveTo(-bw * 0.5 + d, -bh * 0.5);
        ctx.lineTo(-bw * 0.5 + d - bh, bh * 0.5);
      }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = tone.stroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
    } else if (box.kind === 'hazard-strip') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.clip();
      ctx.fillStyle = 'rgba(18, 17, 16, 0.85)';
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.fillStyle = box.accentTone === 'crimson' ? 'rgba(208, 48, 50, 0.65)' : 'rgba(212, 152, 54, 0.58)';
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
      ctx.restore();
      ctx.strokeStyle = 'rgba(228, 218, 198, 0.24)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
    }

    // Registration crop marks at corners
    if (box.hasCrops) {
      ctx.strokeStyle = 'rgba(235, 224, 206, 0.42)';
      ctx.lineWidth = 1;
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

function drawTornNewsprintClippings(ctx, w, h, layout) {
  for (const paper of layout.papers) {
    const px = paper.x * w;
    const py = paper.y * h;
    const pw = Math.max(120, Math.min(340, paper.w * w));
    const ph = Math.max(110, Math.min(320, paper.h * h));
    const rng = createSeededRng(paper.seed);
    const tornPts = buildTornEdgePoints(pw, ph, rng, 18);

    ctx.save();
    ctx.translate(px + pw * 0.5, py + ph * 0.5);
    ctx.rotate((paper.rotDeg * Math.PI) / 180);
    ctx.translate(-pw * 0.5, -ph * 0.5);
    ctx.globalAlpha = paper.opacity;

    // Deep drop shadow lifting torn newsprint off the wall
    ctx.save();
    ctx.translate(8, 10);
    drawPolygonPath(ctx, tornPts);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
    ctx.fill();
    ctx.restore();

    // Clip to deckled torn paper silhouette
    ctx.save();
    drawPolygonPath(ctx, tornPts);
    ctx.clip();

    // Weathered ash-parchment newsprint tone (darkened so it sits cinematically on obsidian)
    const paperGrad = ctx.createLinearGradient(0, 0, pw, ph);
    paperGrad.addColorStop(0, '#c8bea8');
    paperGrad.addColorStop(0.55, '#aba18c');
    paperGrad.addColorStop(1, '#787163');
    ctx.fillStyle = paperGrad;
    ctx.fillRect(0, 0, pw, ph);

    // Subtle fallout water/ash stain patches
    const stainGrad = ctx.createRadialGradient(pw * 0.72, ph * 0.25, 4, pw * 0.72, ph * 0.25, pw * 0.55);
    stainGrad.addColorStop(0, 'rgba(58, 44, 30, 0.34)');
    stainGrad.addColorStop(1, 'rgba(58, 44, 30, 0)');
    ctx.fillStyle = stainGrad;
    ctx.fillRect(0, 0, pw, ph);

    // Broadsheet masthead double rule & clipped headline
    ctx.fillStyle = 'rgba(18, 18, 20, 0.82)';
    ctx.fillRect(10, 12, pw - 20, 2.2);
    ctx.fillRect(10, 16, pw - 20, 1);

    ctx.font = `700 ${Math.max(11, Math.round(pw * 0.072))}px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = 'rgba(16, 16, 18, 0.88)';
    ctx.fillText(paper.headline, 11, 32);

    ctx.fillStyle = 'rgba(18, 18, 20, 0.65)';
    ctx.fillRect(10, 38, pw - 20, 1);

    // Optional halftone archival photo inset inside clipping
    let bodyTop = 46;
    if (paper.hasHalftonePhoto && ph > 135) {
      const imgH = Math.round(ph * 0.28);
      const imgW = pw - 22;
      ctx.fillStyle = 'rgba(16, 18, 22, 0.78)';
      ctx.fillRect(11, bodyTop, imgW, imgH);
      // Halftone dot matrix & horizon silhouette inside photo
      ctx.fillStyle = 'rgba(216, 206, 186, 0.22)';
      for (let gx = 14; gx < 11 + imgW - 3; gx += 5) {
        for (let gy = bodyTop + 3; gy < bodyTop + imgH - 3; gy += 5) {
          const r = 0.8 + ((gx * 7 + gy * 13) % 5) * 0.22;
          ctx.fillRect(gx, gy, r, r);
        }
      }
      // Subtle crimson stamp band across photo
      ctx.fillStyle = 'rgba(188, 34, 38, 0.45)';
      ctx.fillRect(11, bodyTop + imgH * 0.56, imgW * 0.58, 4);
      bodyTop += imgH + 9;
    }

    // Multi-column newspaper body lines + heavy ink redaction bars
    const cols = paper.columns;
    const gap = 9;
    const colW = (pw - 22 - gap * (cols - 1)) / cols;
    let redactionLeft = paper.redactions;

    for (let c = 0; c < cols; c++) {
      const cx = 11 + c * (colW + gap);
      if (c > 0) {
        ctx.fillStyle = 'rgba(20, 20, 22, 0.24)';
        ctx.fillRect(cx - gap * 0.5, bodyTop, 0.8, ph - bodyTop - 10);
      }
      for (let ly = bodyTop; ly < ph - 12; ly += 6.2) {
        const lineLen = colW * (0.64 + rng() * 0.36);
        if (redactionLeft > 0 && rng() < 0.16) {
          ctx.fillStyle = 'rgba(12, 12, 14, 0.92)';
          ctx.fillRect(cx, ly - 1.5, lineLen, 5.2);
          redactionLeft--;
        } else {
          ctx.fillStyle = 'rgba(22, 22, 24, 0.44)';
          ctx.fillRect(cx, ly, lineLen, 1.8);
        }
      }
    }

    // Vertical paper fold crease highlight & shadow
    const foldX = pw * (0.42 + rng() * 0.16);
    const foldGrad = ctx.createLinearGradient(foldX - 6, 0, foldX + 6, 0);
    foldGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    foldGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.24)');
    foldGrad.addColorStop(0.55, 'rgba(255, 248, 232, 0.16)');
    foldGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(foldX - 6, 0, 12, ph);

    ctx.restore();

    // Torn paper edge outline highlight
    drawPolygonPath(ctx, tornPts);
    ctx.strokeStyle = 'rgba(232, 222, 200, 0.36)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Weathered translucent tape holding corner
    if (paper.hasTape) {
      ctx.save();
      ctx.translate(pw * 0.52, 4);
      ctx.rotate((paper.tapeAngle * Math.PI) / 180);
      ctx.fillStyle = 'rgba(218, 202, 166, 0.34)';
      ctx.fillRect(-26, -8, 52, 15);
      ctx.strokeStyle = 'rgba(244, 236, 214, 0.25)';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(-26, -8, 52, 15);
      ctx.restore();
    }

    ctx.restore();
  }
}

function drawRansomStrips(ctx, w, h, layout) {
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
      const fontSize = Math.round(17 * chip.scale);
      const fontFace = chip.serif ? 'Georgia, "Times New Roman", serif' : '"Pixelify Sans", "Courier New", monospace';
      ctx.font = `${chip.fontStyle} ${fontSize}px ${fontFace}`;
      const textW = Math.max(10, ctx.measureText(chip.char).width);
      const cw = textW + chip.padX * 2;
      const ch = fontSize + chip.padY * 2;

      ctx.save();
      ctx.translate(cursorX + cw * 0.5, chip.offsetY);
      ctx.rotate((chip.rotDeg * Math.PI) / 180);

      // Subtle chromatic offset shadow + drop shadow
      ctx.fillStyle = 'rgba(232, 59, 59, 0.28)';
      ctx.fillRect(-cw * 0.5 - 1.5, -ch * 0.5 + 1, cw, ch);
      ctx.fillStyle = 'rgba(66, 196, 255, 0.22)';
      ctx.fillRect(-cw * 0.5 + 1.5, -ch * 0.5 - 0.5, cw, ch);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.fillRect(-cw * 0.5 + 3, -ch * 0.5 + 4, cw, ch);

      // Cutout box
      ctx.fillStyle = chip.bg;
      ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
      ctx.strokeStyle = chip.border;
      ctx.lineWidth = 0.9;
      ctx.strokeRect(-cw * 0.5, -ch * 0.5, cw, ch);

      // Inked character
      ctx.fillStyle = chip.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(chip.char, 0, 1);

      ctx.restore();
      cursorX += cw + 3;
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
  flareGrad.addColorStop(0.5, `rgba(226, 72, 64, ${0.065 * intensity})`);
  flareGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = flareGrad;
  ctx.fillRect(0, flareY - 22, w, 44);
  ctx.restore();

  // 2. Whisper-fine horizontal micro-scanlines
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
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
    Math.min(w, h) * 0.22,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  vig.addColorStop(0, 'rgba(7, 8, 12, 0.14)');
  vig.addColorStop(0.7, 'rgba(7, 8, 12, 0.42)');
  vig.addColorStop(1, 'rgba(5, 6, 9, 0.82)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Soft obsidian seam fades top & bottom so section borders blend seamlessly
  const edgeH = Math.min(120, h * 0.18);
  const topFade = ctx.createLinearGradient(0, 0, 0, edgeH);
  topFade.addColorStop(0, 'rgba(8, 8, 10, 0.74)');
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

  function bakeEntry(entry) {
    const rect = entry.host.getBoundingClientRect();
    const cssW = Math.round(rect.width);
    const cssH = Math.round(rect.height);
    if (cssW < 40 || cssH < 40) return false;

    // Cap backing bitmap size so very tall sections stay crisp AND ultra-fast
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const maxDim = 2200;
    const scaleX = cssW * dpr > maxDim ? maxDim / cssW : dpr;
    const scaleY = cssH * dpr > maxDim ? maxDim / cssH : dpr;
    const scale = Math.min(scaleX, scaleY);
    const bufW = Math.max(120, Math.round(cssW * scale));
    const bufH = Math.max(80, Math.round(cssH * scale));

    if (entry.bufW === bufW && entry.bufH === bufH && entry.offscreen) {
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

    drawFalloutAtmosphere(octx, cssW, cssH, layout);
    const beacons = drawRuinedSkyline(octx, cssW, cssH, layout);
    drawStylizedBoxes(octx, cssW, cssH, layout);
    drawTornNewsprintClippings(octx, cssW, cssH, layout);
    drawRansomStrips(octx, cssW, cssH, layout);
    applyPostProcessingPass(octx, cssW, cssH, layout, grainPattern);

    octx.restore();

    entry.offscreen = off;
    entry.layout = layout;
    entry.beacons = beacons;
    drawEntryFrame(entry, 0);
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
    window.removeEventListener('pointermove', onPointerMove);
    resizeObserver?.disconnect();
    entries.forEach((e) => e.canvas.remove());
    entries.length = 0;
  }

  return { mountAll, refreshAll, renderTick, destroy };
}
