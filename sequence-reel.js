// sequence-reel.js — 120-Frame Wordless Cryptic Demoscene Canvas
// Five pure-geometry obsidian & crimson demoscene movements tied to SIHARU's visual motifs
// Zero gallery images · Zero letters, words, or digits inside the viewport

export const FRAME_COUNT = 120;

const TAU = Math.PI * 2;

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
}

// 3D rotation & perspective projection helpers for pure geometric wireframe demoscene acts
function project3D(x, y, z, cx, cy, scale, rx, ry, rz) {
  // Rotate X
  const cy1 = y * Math.cos(rx) - z * Math.sin(rx);
  const cz1 = y * Math.sin(rx) + z * Math.cos(rx);
  // Rotate Y
  const cx2 = x * Math.cos(ry) + cz1 * Math.sin(ry);
  const cz2 = -x * Math.sin(ry) + cz1 * Math.cos(ry);
  // Rotate Z
  const fx = cx2 * Math.cos(rz) - cy1 * Math.sin(rz);
  const fy = cx2 * Math.sin(rz) + cy1 * Math.cos(rz);
  const depth = 4.6 + cz2;
  const persp = scale / Math.max(0.8, depth);
  return { x: cx + fx * persp, y: cy + fy * persp, z: cz2, persp };
}

// Precomputed icosahedron vertices & edges for Act II wireframe vault
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_VERTS = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
});

const ICO_EDGES = [];
for (let i = 0; i < ICO_VERTS.length; i++) {
  for (let j = i + 1; j < ICO_VERTS.length; j++) {
    const a = ICO_VERTS[i];
    const b = ICO_VERTS[j];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d < 1.15) ICO_EDGES.push([i, j]);
  }
}

// Precomputed deterministic star lattice for Act V gravitational singularity
const LENS_STARS = Array.from({ length: 140 }, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 3.1) * 43758.5453;
  const s2 = Math.sin(i * 311.7 + 9.4) * 43758.5453;
  const s3 = Math.sin(i * 74.7 + 1.7) * 43758.5453;
  const ang = (s1 - Math.floor(s1)) * TAU;
  const rad = 0.16 + Math.pow(s2 - Math.floor(s2), 0.72) * 0.92;
  const size = 0.8 + (s3 - Math.floor(s3)) * 1.9;
  const crimson = i % 7 === 0;
  return { ang, rad, size, crimson };
});

// ── ACT I: CATHODE INTERFERENCE LATTICE (Moiré wavefronts & diffraction) ──
function drawActInterference(ctx, w, h, t, liveTime, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const cx = w * 0.5;
  const cy = h * 0.5;
  const minDim = Math.min(w, h);
  const phase = t * 5.2 + liveTime * 0.65;

  // Dual counter-orbiting moiré centers
  const sep = minDim * (0.14 + Math.sin(phase * 0.7) * 0.06);
  const ax = cx + Math.cos(phase * 0.45) * sep;
  const ay = cy + Math.sin(phase * 0.45) * sep * 0.62;
  const bx = cx - Math.cos(phase * 0.45) * sep;
  const by = cy - Math.sin(phase * 0.45) * sep * 0.62;

  const ringCount = 26;
  const maxR = Math.hypot(w, h) * 0.58;

  for (let i = 1; i <= ringCount; i++) {
    const f = ((i / ringCount) + (phase * 0.08)) % 1;
    const r = f * maxR;
    const fade = Math.sin(f * Math.PI);

    // Source A (crimson carrier rings)
    ctx.strokeStyle = `rgba(232, 59, 59, ${(0.08 + fade * 0.44).toFixed(3)})`;
    ctx.lineWidth = i % 4 === 0 ? 1.8 : 0.95;
    ctx.beginPath();
    ctx.arc(ax, ay, r, 0, TAU);
    ctx.stroke();

    // Source B (bone-white interference rings)
    ctx.strokeStyle = `rgba(238, 234, 226, ${(0.06 + fade * 0.28).toFixed(3)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, TAU);
    ctx.stroke();
  }

  // Central cryptic sacred crosshair diamond
  const dia = minDim * (0.18 + Math.sin(phase) * 0.025);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(phase * 0.28);
  ctx.strokeStyle = 'rgba(243, 241, 236, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-dia * 0.5, -dia * 0.5, dia, dia);
  ctx.rotate(Math.PI * 0.25);
  ctx.strokeStyle = 'rgba(232, 59, 59, 0.85)';
  ctx.strokeRect(-dia * 0.44, -dia * 0.44, dia * 0.88, dia * 0.88);
  ctx.restore();

  // Horizontal wave interference ribbons across equator
  ctx.beginPath();
  for (let x = 0; x <= w; x += 6) {
    const nx = x / w;
    const env = Math.sin(nx * Math.PI);
    const y =
      cy +
      Math.sin(nx * 18 + phase * 1.9) * minDim * 0.065 * env +
      Math.cos(nx * 31 - phase * 2.4) * minDim * 0.025 * env;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(255, 86, 86, 0.88)';
  ctx.lineWidth = 1.7;
  ctx.stroke();

  ctx.restore();
}

// ── ACT II: WIREFRAME CYGNUS ASTROLABE VAULT (3D rotating sacred geometry) ──
function drawActAstrolabe(ctx, w, h, t, liveTime, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const cx = w * 0.5;
  const cy = h * 0.5;
  const scale = Math.min(w, h) * 1.24;
  const rx = t * 3.1 + liveTime * 0.35;
  const ry = t * 4.4 + liveTime * 0.52;
  const rz = t * 1.6;

  // Radial faint polar astrolabe spokes
  ctx.strokeStyle = 'rgba(243, 241, 236, 0.07)';
  ctx.lineWidth = 1;
  const outerR = Math.min(w, h) * 0.44;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU + t * 0.35;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * outerR * 0.24, cy + Math.sin(a) * outerR * 0.24);
    ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
    ctx.stroke();
  }

  // Three nested 3D rotating gimbal rings
  const gimbals = [
    { rad: 1.55, rx: rx * 0.9, ry: ry * 0.5, rz: 0.2, col: 'rgba(232, 59, 59, 0.78)', lw: 1.6 },
    { rad: 1.28, rx: -rx * 0.6, ry: ry * 1.15, rz: 0.9, col: 'rgba(243, 241, 236, 0.55)', lw: 1.2 },
    { rad: 1.02, rx: rx * 1.2, ry: -ry * 0.7, rz: 1.4, col: 'rgba(148, 197, 255, 0.36)', lw: 1.0 },
  ];

  gimbals.forEach((g) => {
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * TAU;
      const p = project3D(Math.cos(a) * g.rad, Math.sin(a) * g.rad, 0, cx, cy, scale, g.rx, g.ry, g.rz);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = g.col;
    ctx.lineWidth = g.lw;
    ctx.stroke();
  });

  // 3D Wireframe Icosahedron with chromatic R/C offset ghost
  const drawPoly = (ox, oy, strokeStyle, lineWidth, rScale) => {
    const pts = ICO_VERTS.map(([vx, vy, vz]) =>
      project3D(vx * rScale, vy * rScale, vz * rScale, cx + ox, cy + oy, scale, rx, ry, rz)
    );
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ICO_EDGES.forEach(([i, j]) => {
      ctx.moveTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[j].x, pts[j].y);
    });
    ctx.stroke();
    return pts;
  };

  drawPoly(-3.5, 0, 'rgba(232, 59, 59, 0.42)', 1.2, 0.92);
  drawPoly(3.5, 0, 'rgba(92, 225, 255, 0.28)', 1.1, 0.92);
  const mainPts = drawPoly(0, 0, 'rgba(245, 243, 238, 0.92)', 1.5, 0.92);

  // Inner counter-rotating tetrahedron core in crimson
  drawPoly(0, 0, 'rgba(232, 59, 59, 0.85)', 1.25, 0.48);

  // Crisp vertex nodes
  mainPts.forEach((pt) => {
    const r = Math.max(1.5, (pt.z + 1.6) * 1.45);
    ctx.fillStyle = pt.z > 0 ? '#e83b3b' : 'rgba(243,241,236,0.5)';
    ctx.fillRect(pt.x - r, pt.y - r, r * 2, r * 2);
  });

  ctx.restore();
}

// ── ACT III: MONOLITH HORIZON & ECLIPSE TUNNEL (Brutalist spires & solar eclipse) ──
function drawActMonolith(ctx, w, h, t, liveTime, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const cx = w * 0.5;
  const horizonY = h * 0.56;
  const minDim = Math.min(w, h);
  const drift = (t * 4.0 + liveTime * 0.55) % 1;

  // Crimson-obsidian sky horizon glow
  const skyGrad = ctx.createRadialGradient(cx, horizonY, minDim * 0.04, cx, horizonY, minDim * 0.62);
  skyGrad.addColorStop(0, 'rgba(232, 59, 59, 0.44)');
  skyGrad.addColorStop(0.35, 'rgba(130, 22, 28, 0.20)');
  skyGrad.addColorStop(1, 'rgba(5, 5, 8, 0)');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Receding perspective wireframe floor grid
  ctx.strokeStyle = 'rgba(232, 59, 59, 0.44)';
  ctx.lineWidth = 1.1;
  const cols = 18;
  for (let i = -cols; i <= cols; i++) {
    const spread = i / cols;
    ctx.beginPath();
    ctx.moveTo(cx + spread * w * 0.08, horizonY);
    ctx.lineTo(cx + spread * w * 1.35, h);
    ctx.stroke();
  }

  for (let r = 0; r < 14; r++) {
    const z = ((r + drift) / 14);
    const y = horizonY + Math.pow(z, 2.35) * (h - horizonY);
    ctx.strokeStyle = `rgba(232, 59, 59, ${(0.14 + z * 0.52).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Upper mirrored ceiling perspective rails (cryptic corridor framing)
  for (let r = 0; r < 8; r++) {
    const z = ((r + drift) / 8);
    const y = horizonY - Math.pow(z, 2.4) * horizonY * 0.92;
    ctx.strokeStyle = `rgba(243, 241, 236, ${(0.05 + z * 0.16).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Solar Eclipse Orb above horizon
  const sunR = minDim * (0.145 + Math.sin(t * Math.PI * 2) * 0.012);
  const sunY = horizonY - sunR * 0.72;

  // Corona diffraction halo
  ctx.strokeStyle = 'rgba(255, 112, 96, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, sunY, sunR * 1.04, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(243, 241, 236, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, sunY, sunR * 1.32, 0, TAU);
  ctx.stroke();

  // Pitch-black eclipsing disk
  ctx.fillStyle = '#050508';
  ctx.beginPath();
  ctx.arc(cx, sunY, sunR, 0, TAU);
  ctx.fill();

  // Flanking brutalist silhouette monolith spires rising symmetrically from horizon
  const spireCount = 5;
  for (let side = -1; side <= 1; side += 2) {
    for (let s = 1; s <= spireCount; s++) {
      const k = s / spireCount;
      const sway = Math.sin(t * 4.0 + s) * 0.008;
      const sx = cx + side * (minDim * (0.19 + Math.pow(k, 1.35) * 0.42 + sway));
      const sw = minDim * (0.018 + k * 0.022);
      const sh = minDim * (0.16 + Math.pow(k, 1.2) * 0.34);
      const sy = horizonY - sh + k * minDim * 0.08;

      ctx.fillStyle = '#07070b';
      ctx.fillRect(sx - sw * 0.5, sy, sw, sh + minDim * 0.14);
      ctx.strokeStyle = s % 2 === 0 ? 'rgba(232, 59, 59, 0.65)' : 'rgba(243, 241, 236, 0.32)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(sx - sw * 0.5, sy, sw, sh + minDim * 0.14);

      // Vertical crimson signal slit inside each monolith
      ctx.fillStyle = 'rgba(232, 59, 59, 0.8)';
      ctx.fillRect(sx - 1, sy + 8, 2, sh * 0.48);
    }
  }

  ctx.restore();
}

// ── ACT IV: HARMONIC LISSAJOUS SIGNAL ATTRACTOR (Chromatic phase ribbons) ──
function drawActAttractor(ctx, w, h, t, liveTime, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const cx = w * 0.5;
  const cy = h * 0.5;
  const rx = w * 0.34;
  const ry = h * 0.33;
  const phase = t * 6.0 + liveTime * 0.85;

  // Minimal oscilloscope graticule crosshair (no numbers/text)
  ctx.strokeStyle = 'rgba(243, 241, 236, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.stroke();

  const passes = [
    { dx: -4.5, dy: -1.5, col: 'rgba(232, 59, 59, 0.82)', lw: 1.8, freqA: 3, freqB: 4 },
    { dx: 4.5, dy: 1.5, col: 'rgba(96, 224, 255, 0.42)', lw: 1.2, freqA: 3, freqB: 4 },
    { dx: 0, dy: 0, col: 'rgba(246, 244, 238, 0.92)', lw: 1.5, freqA: 3, freqB: 4 },
    { dx: 0, dy: 0, col: 'rgba(232, 59, 59, 0.46)', lw: 1.0, freqA: 5, freqB: 6 },
  ];

  passes.forEach((p, idx) => {
    ctx.beginPath();
    const steps = 320;
    const mod = idx === 3 ? 0.62 : 1.0;
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * TAU;
      const env = 0.72 + 0.28 * Math.cos(s * 2 - phase * 0.7);
      const x = cx + p.dx + Math.sin(s * p.freqA + phase) * rx * env * mod;
      const y = cy + p.dy + Math.sin(s * p.freqB + phase * 1.35 + Math.PI * 0.25) * ry * env * mod;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = p.col;
    ctx.lineWidth = p.lw;
    ctx.stroke();
  });

  // Orbiting harmonic phase beacons along the curve
  for (let b = 0; b < 6; b++) {
    const s = ((b / 6) * TAU + phase * 0.5) % TAU;
    const env = 0.72 + 0.28 * Math.cos(s * 2 - phase * 0.7);
    const x = cx + Math.sin(s * 3 + phase) * rx * env;
    const y = cy + Math.sin(s * 4 + phase * 1.35 + Math.PI * 0.25) * ry * env;
    ctx.strokeStyle = 'rgba(232, 59, 59, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x - 5, y - 5, 10, 10);
  }

  ctx.restore();
}

// ── ACT V: GRAVITATIONAL LENSING SINGULARITY (Cryptic event horizon) ──
function drawActSingularity(ctx, w, h, t, liveTime, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const cx = w * 0.5;
  const cy = h * 0.5;
  const minDim = Math.min(w, h);
  const phase = t * 4.5 + liveTime * 0.55;
  const holeR = minDim * (0.13 + Math.sin(phase) * 0.012);

  // Gravitationally lensed procedural star arcs orbiting the dark core
  LENS_STARS.forEach((st) => {
    const a = st.ang + phase * (0.22 / Math.max(0.22, st.rad));
    const baseR = holeR * 1.12 + st.rad * minDim * 0.44;
    // Einstein-ring deflection stretch near the photon sphere
    const warp = Math.exp(-Math.pow((baseR - holeR * 1.32) / (holeR * 0.65), 2));
    const arcLen = 0.015 + warp * 0.34;
    ctx.strokeStyle = st.crimson
      ? `rgba(232, 59, 59, ${(0.45 + warp * 0.5).toFixed(3)})`
      : `rgba(240, 242, 248, ${(0.28 + warp * 0.62).toFixed(3)})`;
    ctx.lineWidth = st.size * (1 + warp * 0.7);
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, a - arcLen, a + arcLen);
    ctx.stroke();
  });

  // Glowing accretion plasma halo rings (dual chromatic offset)
  const ringGrad = ctx.createRadialGradient(cx, cy, holeR * 0.92, cx, cy, holeR * 2.4);
  ringGrad.addColorStop(0, 'rgba(255, 210, 175, 0.92)');
  ringGrad.addColorStop(0.22, 'rgba(232, 59, 59, 0.68)');
  ringGrad.addColorStop(0.55, 'rgba(130, 18, 28, 0.22)');
  ringGrad.addColorStop(1, 'rgba(4, 4, 7, 0)');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, holeR * 2.4, 0, TAU);
  ctx.fill();

  // Tilted relativistic accretion ellipse
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.28 + Math.sin(phase * 0.4) * 0.08);
  for (let i = 0; i < 6; i++) {
    const k = i / 5;
    ctx.strokeStyle = i < 2 ? 'rgba(255, 224, 196, 0.85)' : `rgba(232, 59, 59, ${(0.72 - k * 0.45).toFixed(3)})`;
    ctx.lineWidth = 2.4 - k * 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, holeR * (1.35 + k * 1.15), holeR * (0.28 + k * 0.22), 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Event Horizon Void Core
  ctx.fillStyle = '#030306';
  ctx.beginPath();
  ctx.arc(cx, cy, holeR, 0, TAU);
  ctx.fill();

  // Razor photon-sphere white rim
  ctx.strokeStyle = 'rgba(255, 232, 220, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, holeR * 1.01, 0, TAU);
  ctx.stroke();

  ctx.restore();
}

export function createSequenceReel({ canvas, sliderEl }) {
  if (!canvas) return { setProgress: () => {}, renderTick: () => {}, destroy: () => {} };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setProgress: () => {}, renderTick: () => {}, destroy: () => {} };

  let w = 1280;
  let h = 720;
  let currentFrame = 0;
  let liveTime = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(320, Math.round((rect.width || 1280) * dpr));
    h = Math.max(200, Math.round((rect.height || 720) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    drawFrame(currentFrame);
  }

  function drawFrame(frameIndex) {
    const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, Math.floor(frameIndex)));
    currentFrame = clamped;
    const p = clamped / (FRAME_COUNT - 1);

    // Pure obsidian CRT canvas background
    ctx.fillStyle = '#040407';
    ctx.fillRect(0, 0, w, h);

    // Smooth overlapping weights across the 5 cryptic wordless demoscene acts
    const w1 = 1 - smoothstep(0.16, 0.25, p);
    const w2 = smoothstep(0.16, 0.25, p) * (1 - smoothstep(0.37, 0.46, p));
    const w3 = smoothstep(0.37, 0.46, p) * (1 - smoothstep(0.58, 0.67, p));
    const w4 = smoothstep(0.58, 0.67, p) * (1 - smoothstep(0.78, 0.86, p));
    const w5 = smoothstep(0.78, 0.86, p);

    drawActInterference(ctx, w, h, clamp01(p / 0.25), liveTime, w1);
    drawActAstrolabe(ctx, w, h, clamp01((p - 0.16) / 0.30), liveTime, w2);
    drawActMonolith(ctx, w, h, clamp01((p - 0.37) / 0.30), liveTime, w3);
    drawActAttractor(ctx, w, h, clamp01((p - 0.58) / 0.28), liveTime, w4);
    drawActSingularity(ctx, w, h, clamp01((p - 0.78) / 0.22), liveTime, w5);

    // Crisp horizontal CRT phosphor scanlines & analog frame vignette (no text/numbers)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }

    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.54);
    vig.addColorStop(0, 'rgba(4,4,7,0)');
    vig.addColorStop(1, 'rgba(4,4,7,0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Minimal geometric corner optical registration marks (pure lines, zero text)
    const pad = Math.round(Math.min(w, h) * 0.045);
    const arm = Math.round(Math.min(w, h) * 0.028);
    ctx.strokeStyle = 'rgba(232, 59, 59, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(pad, pad + arm); ctx.lineTo(pad, pad); ctx.lineTo(pad + arm, pad);
    // Top-right
    ctx.moveTo(w - pad - arm, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + arm);
    // Bottom-left
    ctx.moveTo(pad, h - pad - arm); ctx.lineTo(pad, h - pad); ctx.lineTo(pad + arm, h - pad);
    // Bottom-right
    ctx.moveTo(w - pad - arm, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - arm);
    ctx.stroke();

    if (sliderEl && document.activeElement !== sliderEl) {
      sliderEl.value = String(clamped);
    }
  }

  if (sliderEl) {
    sliderEl.max = String(FRAME_COUNT - 1);
    sliderEl.addEventListener('input', (e) => {
      drawFrame(Number(e.target.value));
    });
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();

  return {
    setProgress(progress) {
      const clampedP = clamp01(progress);
      drawFrame(Math.min(FRAME_COUNT - 1, Math.floor(clampedP * FRAME_COUNT)));
    },
    setFrame(frameIndex) {
      drawFrame(frameIndex);
    },
    renderTick(dt) {
      const rect = canvas.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > window.innerHeight + 80) return;
      liveTime += dt;
      drawFrame(currentFrame);
    },
    destroy() {
      window.removeEventListener('resize', resize);
    },
  };
}
