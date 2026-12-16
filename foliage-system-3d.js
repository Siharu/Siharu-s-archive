/**
 * SpeedTree-inspired procedural 3D foliage & GPU wind system for Three.js.
 * Generates high-detail alpha-cutout botanical textures (feathery pine & spruce boughs,
 * rounded alpine juniper shrubs, lacy woodland ferns, wild alpine sedge grass & bark),
 * multi-whorl arched branch-card conifer crowns with spherical SpeedTree lighting normals
 * and baked interior AO, dense low-profile undergrowth, and two-frequency GPU wind sway.
 */
import * as THREE from 'three';
import { generateMountainFoliagePlacements } from '/card-dioramas-logic.js?v=4';

function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Draws a feathery, airy, irregular conifer spray (512x512) with crooked woody twigs,
 * fine distinct needle bursts, and generous negative space between sub-branchlets so
 * branches read as realistic organic boughs instead of flat filled triangles.
 */
function createPineBoughTexture(variant = 0, maxAniso = 4) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const stemCol = variant === 0 ? '#231912' : '#2a1d14';

  // Crooked central woody shoot
  ctx.strokeStyle = stemCol;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, size - 14);
  ctx.bezierCurveTo(
    cx + (variant === 0 ? 10 : -12),
    size * 0.72,
    cx + (variant === 0 ? -8 : 10),
    size * 0.36,
    cx + (variant === 0 ? 3 : -3),
    36
  );
  ctx.stroke();

  const twigs = [];
  const pairs = variant === 0 ? 6 : 5;
  for (let i = 0; i < pairs; i++) {
    const frac = i / (pairs - 1);
    const y0 = size - 54 - frac * (size - 130);
    // Irregular organic bough envelope (not a straight triangle edge!)
    const envelope = Math.sin(Math.pow(frac, 0.78) * Math.PI * 0.88 + 0.18);
    const baseSpan = (76 + envelope * 138) * (1 - frac * 0.36);

    for (const side of [-1, 1]) {
      const rA = hash1(i * 19 + side * 7 + variant * 101);
      const rB = hash1(i * 37 + side * 13 + variant * 211);
      const span = baseSpan * (0.76 + rA * 0.44);
      const ang = -Math.PI * 0.5 + side * (0.62 + (1 - frac) * 0.46 + (rB - 0.5) * 0.24);
      const x1 = cx + Math.cos(ang) * span;
      const y1 = y0 + Math.sin(ang) * span * 0.84;

      twigs.push({ x0: cx, y0, x1, y1, frac, density: 1.0, seed: i * 43 + (side + 2) * 17 + variant * 500 });

      ctx.strokeStyle = stemCol;
      ctx.lineWidth = Math.max(1.8, 4.4 * (1 - frac * 0.58));
      ctx.beginPath();
      ctx.moveTo(cx, y0);
      ctx.quadraticCurveTo((cx + x1) * 0.5, (y0 + y1) * 0.5 + 8, x1, y1);
      ctx.stroke();

      // Secondary feathered sub-twiglets branching off each side limb
      if (span > 70) {
        for (const subT of [0.38, 0.7]) {
          const sx = cx + (x1 - cx) * subT;
          const sy = y0 + (y1 - y0) * subT;
          const subSide = subT < 0.5 ? side : -side;
          const subAng = ang + subSide * (0.48 + rA * 0.25);
          const subLen = span * (0.34 + rB * 0.18);
          const ex = sx + Math.cos(subAng) * subLen;
          const ey = sy + Math.sin(subAng) * subLen;
          twigs.push({
            x0: sx,
            y0: sy,
            x1: ex,
            y1: ey,
            frac: Math.min(1, frac + 0.18),
            density: 0.82,
            seed: i * 89 + Math.round(subT * 100) + side * 29 + variant * 700,
          });
        }
      }
    }
  }

  // Feathered apical tip cluster (irregular soft crown spray, not a sharp dart)
  twigs.push({ x0: cx, y0: 112, x1: cx - 18, y1: 38, frac: 0.92, density: 0.85, seed: 910 + variant * 50 });
  twigs.push({ x0: cx, y0: 112, x1: cx + 20, y1: 42, frac: 0.92, density: 0.85, seed: 940 + variant * 50 });
  twigs.push({ x0: cx, y0: 120, x1: cx, y1: 22, frac: 1.0, density: 0.9, seed: 970 + variant * 50 });

  const drawFeatheryNeedles = (x0, y0, x1, y1, frac, density, seedBase) => {
    const segLen = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(6, Math.round((segLen / 10.5) * density));
    const dx = x1 - x0;
    const dy = y1 - y0;
    const baseAng = Math.atan2(dy, dx);

    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const px = x0 + dx * u;
      const py = y0 + dy * u;
      // Leave small organic breathing gaps along the shoot
      if (hash1(seedBase + s * 11.3) < 0.14) continue;

      const needlesHere = variant === 0 ? 5 : 6;
      for (let n = 0; n < needlesHere; n++) {
        const r1 = hash1(seedBase + s * 23 + n * 41);
        const r2 = hash1(seedBase + s * 59 + n * 17);
        const side = n % 2 === 0 ? 1 : -1;
        const spread = side * (0.34 + r1 * 0.92);
        const nLen = (15 + r2 * 22) * (1 - u * 0.28) * (1 - frac * 0.18);
        const nx = px + Math.cos(baseAng + spread) * nLen;
        const ny = py + Math.sin(baseAng + spread) * nLen;

        // Deep shadowed boreal spruce base -> subtle muted forest sage tips
        const tipMix = Math.min(1, u * 0.52 + frac * 0.35 + r2 * 0.18);
        const rCol = Math.round((variant === 0 ? 18 : 22) + tipMix * 24 + r1 * 10);
        const gCol = Math.round((variant === 0 ? 34 : 38) + tipMix * 38 + r1 * 14);
        const bCol = Math.round((variant === 0 ? 24 : 22) + tipMix * 18 + r1 * 8);

        ctx.strokeStyle = `rgb(${rCol},${gCol},${bCol})`;
        ctx.lineWidth = variant === 0 ? 2.6 + r2 * 1.1 : 2.9 + r2 * 1.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
    }
  };

  for (const tw of twigs) {
    drawFeatheryNeedles(tw.x0, tw.y0, tw.x1, tw.y1, tw.frac, tw.density, tw.seed);
  }
  drawFeatheryNeedles(cx, size - 48, cx, 78, 0.35, 0.72, 1660 + variant * 131);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Dedicated rounded evergreen alpine juniper / heather bush texture (no pointed triangles!).
 */
function createShrubSprigTexture(maxAniso = 4) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.56;

  // Branching woody bush twigs fanning into a wide rounded dome
  ctx.strokeStyle = '#241a13';
  ctx.lineCap = 'round';
  const stems = 7;
  const leafCenters = [];
  for (let s = 0; s < stems; s++) {
    const frac = s / (stems - 1);
    const ang = -Math.PI * 0.5 + (frac - 0.5) * 1.95;
    const len = 74 + Math.sin(frac * Math.PI) * 42;
    const ex = cx + Math.cos(ang) * len;
    const ey = size - 16 + Math.sin(ang) * len;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx, size - 14);
    ctx.quadraticCurveTo(cx + Math.cos(ang) * len * 0.5, cy + 16, ex, ey);
    ctx.stroke();

    for (let k = 1; k <= 6; k++) {
      const t = k / 6;
      const lx = cx + (ex - cx) * t + (hash1(s * 31 + k * 13) - 0.5) * 26;
      const ly = size - 16 + (ey - (size - 16)) * t + (hash1(s * 47 + k * 29) - 0.5) * 22;
      leafCenters.push({ x: lx, y: ly, t, seed: s * 100 + k * 17 });
    }
  }

  // Soft irregular micro-leaf clusters around the dome
  for (const lc of leafCenters) {
    const leaves = 11;
    for (let l = 0; l < leaves; l++) {
      const r1 = hash1(lc.seed + l * 19);
      const r2 = hash1(lc.seed + l * 43);
      const ang = r1 * Math.PI * 2;
      const dist = r2 * 20;
      const x = lc.x + Math.cos(ang) * dist;
      const y = lc.y + Math.sin(ang) * dist;
      const rx = 5.5 + r1 * 6.5;
      const ry = 2.6 + r2 * 3.2;

      const shade = lc.t * 0.65 + r2 * 0.35;
      const rCol = Math.round(18 + shade * 24);
      const gCol = Math.round(33 + shade * 36);
      const bCol = Math.round(21 + shade * 17);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createFernFrondTexture(maxAniso = 4) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  ctx.strokeStyle = '#23381f';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, size - 8);
  ctx.quadraticCurveTo(cx + 6, size * 0.5, cx, 14);
  ctx.stroke();

  const pairs = 20;
  for (let i = 0; i < pairs; i++) {
    const u = i / (pairs - 1);
    const y = size - 22 - u * (size - 40);
    const env = Math.sin(Math.pow(u, 0.74) * Math.PI);
    const len = 12 + env * 74;
    const width = 2.6 + env * 3.2;

    for (const side of [-1, 1]) {
      const ang = side * (1.26 - u * 0.4);
      const tx = cx + Math.sin(ang) * len;
      const ty = y - Math.cos(Math.abs(ang)) * len * 0.44;
      const rCol = Math.round(24 + u * 26);
      const gCol = Math.round(46 + u * 40);
      const bCol = Math.round(22 + u * 16);

      ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      ctx.beginPath();
      ctx.moveTo(cx, y - width * 0.4);
      ctx.quadraticCurveTo(cx + (tx - cx) * 0.55, y - width * 0.85, tx, ty);
      ctx.quadraticCurveTo(cx + (tx - cx) * 0.55, y + width * 0.5, cx, y + width * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createGrassTuftTexture(maxAniso = 4) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const blades = 56;
  for (let i = 0; i < blades; i++) {
    const r1 = hash1(i * 17.3 + 5);
    const r2 = hash1(i * 39.7 + 19);
    const r3 = hash1(i * 63.1 + 7);

    const bx = 18 + r1 * (size - 36);
    const height = 78 + r2 * 144;
    const lean = (r1 - 0.5) * 108 + (r3 - 0.5) * 44;
    const bw = 2.6 + r2 * 2.8;

    const grad = ctx.createLinearGradient(bx, size, bx + lean, size - height);
    grad.addColorStop(0, '#0c140d');
    grad.addColorStop(0.45, i % 5 === 0 ? '#243420' : '#1b2d1d');
    grad.addColorStop(1, i % 6 === 0 ? '#5b5539' : i % 3 === 0 ? '#465836' : '#32482c');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.5, size);
    ctx.quadraticCurveTo(bx + lean * 0.38 - bw * 0.2, size - height * 0.58, bx + lean, size - height);
    ctx.quadraticCurveTo(bx + lean * 0.38 + bw * 0.2, size - height * 0.58, bx + bw * 0.5, size);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBarkTexture(maxAniso = 4) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#211914';
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 95; i++) {
    const x = (i * 19) % 128;
    const y = (i * 43) % 256;
    const h = 28 + (i % 65);
    ctx.fillStyle = i % 4 === 0 ? 'rgba(18, 30, 22, 0.35)' : i % 2 === 0 ? 'rgba(12, 9, 7, 0.52)' : 'rgba(54, 42, 33, 0.26)';
    ctx.fillRect(x, y, 3 + (i % 5), h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Helper to append an arched botanical branch card into raw attribute buffers,
 * computing spherical SpeedTree-style foliage normals and baked interior AO vertex colors.
 */
function pushArchedCard(buf, {
  origin,
  yaw,
  pitch,
  roll = 0,
  width,
  length,
  arch = 0.22,
  cols = 2,
  rows = 2,
  crownCenterY = 1.8,
  aoInner = 0.45,
  aoOuter = 1.0,
  upwardNormalBias = 0.45,
}) {
  const verts = [];
  const uvs = [];
  const colsArr = [];

  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
  const v = new THREE.Vector3();

  for (let r = 0; r <= rows; r++) {
    const vt = r / rows; // 0 = stem attachment, 1 = outer tip
    const zLocal = vt * length;
    const droopY = -Math.sin(vt * Math.PI * 0.72) * arch * length;
    const ao = aoInner + (aoOuter - aoInner) * Math.pow(vt, 0.72);

    for (let c = 0; c <= cols; c++) {
      const ut = c / cols;
      const xLocal = (ut - 0.5) * width;
      const cupY = cols > 1 ? -Math.abs(ut - 0.5) * width * 0.15 : 0;

      v.set(xLocal, droopY + cupY, zLocal).applyQuaternion(q).add(origin);
      verts.push(v.clone());
      uvs.push(ut, vt);
      colsArr.push(ao);
    }
  }

  const stride = cols + 1;
  const normal = new THREE.Vector3();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = (r + 1) * stride + c;
      const i11 = i01 + 1;
      const tris = [i00, i10, i11, i00, i11, i01];
      for (const idx of tris) {
        const p = verts[idx];
        buf.positions.push(p.x, p.y, p.z);
        normal.set(p.x, (p.y - crownCenterY) * 0.65 + upwardNormalBias, p.z);
        if (normal.lengthSq() < 1e-4) normal.set(0, 1, 0);
        normal.normalize();
        buf.normals.push(normal.x, normal.y, normal.z);
        buf.uvs.push(uvs[idx * 2], uvs[idx * 2 + 1]);
        const ao = colsArr[idx];
        buf.colors.push(ao, ao, ao);
      }
    }
  }
}

function finalizeBuffers(buf) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.colors, 3));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds a SpeedTree-style multi-whorl conifer crown out of overlapping curved pine bough cards,
 * with low ground-sweeping skirts, layered horizontal/drooping whorls (dense even from above),
 * and a delicate tapered spire top (zero vertical shark-fin paddles).
 */
function createSpeedTreeCrownGeometry({
  height = 3.85,
  skirtY = 0.24,
  baseRadius = 1.52,
  whorls = 7,
  boughsPerWhorl = 5,
  droop = 0.34,
} = {}) {
  const buf = { positions: [], normals: [], uvs: [], colors: [] };
  const origin = new THREE.Vector3();

  for (let w = 0; w < whorls; w++) {
    const frac = w / (whorls - 1);
    const y = skirtY + frac * (height - skirtY - 0.56);
    const count = Math.max(3, Math.round(boughsPerWhorl - frac * 1.4));
    // Natural conical alpine conifer taper with lush full bottom skirt
    const taper = Math.pow(1 - frac * 0.78, 0.92);
    const boughLen = baseRadius * taper;
    const boughW = boughLen * 0.96;
    const baseAngle = w * 1.24;

    for (let b = 0; b < count; b++) {
      const yaw = baseAngle + (b / count) * Math.PI * 2 + Math.sin(w * 7 + b * 3) * 0.22;
      // Positive pitch tilts boughs outward & gently downward (classic snow-laden mountain spruce)
      const pitch = 0.16 + (1 - frac) * 0.28 + ((b % 2) - 0.5) * 0.08;
      const roll = ((b % 3) - 1) * 0.22;
      origin.set(0, y, 0);
      pushArchedCard(buf, {
        origin,
        yaw,
        pitch,
        roll,
        width: boughW,
        length: boughLen,
        arch: droop,
        cols: 2,
        rows: 2,
        crownCenterY: height * 0.45,
        aoInner: 0.36 + frac * 0.24,
        aoOuter: 0.92 + frac * 0.1,
        upwardNormalBias: 0.58,
      });
    }
  }

  // Compact feathered crown cap (4 small outward-angled upper boughlets)
  for (let k = 0; k < 4; k++) {
    const yaw = (k / 4) * Math.PI * 2 + 0.35;
    origin.set(0, height - 0.52, 0);
    pushArchedCard(buf, {
      origin,
      yaw,
      pitch: 0.06,
      roll: (k % 2 === 0 ? 1 : -1) * 0.18,
      width: 0.42,
      length: 0.44,
      arch: 0.18,
      cols: 1,
      rows: 2,
      crownCenterY: height * 0.55,
      aoInner: 0.62,
      aoOuter: 1.0,
      upwardNormalBias: 0.78,
    });
  }

  // Subtle narrow apical spire tuft snugly seated at the very peak
  for (let k = 0; k < 3; k++) {
    const yaw = (k / 3) * Math.PI * 2 + 0.9;
    origin.set(0, height - 0.32, 0);
    pushArchedCard(buf, {
      origin,
      yaw,
      pitch: -0.34,
      roll: 0,
      width: 0.24,
      length: 0.32,
      arch: 0.14,
      cols: 1,
      rows: 2,
      crownCenterY: height * 0.62,
      aoInner: 0.72,
      aoOuter: 1.02,
      upwardNormalBias: 0.92,
    });
  }

  return finalizeBuffers(buf);
}

function createGnarledTrunkGeometry(height = 3.1, rBottom = 0.15, rTop = 0.025) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, height, 6, 4);
  geo.translate(0, height * 0.5, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const hFrac = y / height;
    const flare = hFrac < 0.16 ? 1 + (0.16 - hFrac) * 2.1 : 1;
    const bendX = Math.sin(hFrac * Math.PI) * 0.07;
    const bendZ = Math.cos(hFrac * Math.PI * 1.4) * 0.04;
    p.setXYZ(i, x * flare + bendX, y, z * flare + bendZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Low, broad, rounded evergreen shrub cushions (~0.42m tall) hugging slopes & rocky rims.
 */
function createShrubClusterGeometry() {
  const buf = { positions: [], normals: [], uvs: [], colors: [] };
  const origin = new THREE.Vector3();
  const count = 7;
  for (let i = 0; i < count; i++) {
    const yaw = (i / count) * Math.PI * 2 + (i % 2) * 0.25;
    // Gently domed outward/horizontal orientation — never vertical spikes!
    const pitch = i % 2 === 0 ? 0.08 : -0.14;
    origin.set(0, 0.14 + (i % 2) * 0.08, 0);
    pushArchedCard(buf, {
      origin,
      yaw,
      pitch,
      roll: ((i % 3) - 1) * 0.28,
      width: 0.74,
      length: 0.66,
      arch: 0.38,
      cols: 1,
      rows: 2,
      crownCenterY: 0.22,
      aoInner: 0.36,
      aoOuter: 0.95,
      upwardNormalBias: 0.82,
    });
  }
  return finalizeBuffers(buf);
}

/**
 * Low, gracefully arching woodland fern rosettes (~0.28–0.38m tall).
 */
function createFernRosetteGeometry() {
  const buf = { positions: [], normals: [], uvs: [], colors: [] };
  const origin = new THREE.Vector3(0, 0.04, 0);
  const fronds = 6;
  for (let i = 0; i < fronds; i++) {
    const yaw = (i / fronds) * Math.PI * 2 + Math.sin(i * 4.1) * 0.22;
    const pitch = -0.24 + (i % 2) * 0.14;
    pushArchedCard(buf, {
      origin,
      yaw,
      pitch,
      roll: ((i % 3) - 1) * 0.12,
      width: 0.36,
      length: 0.62,
      arch: 0.64,
      cols: 1,
      rows: 2,
      crownCenterY: 0.18,
      aoInner: 0.38,
      aoOuter: 0.98,
      upwardNormalBias: 0.88,
    });
  }
  return finalizeBuffers(buf);
}

/**
 * Low, dense alpine sedge & wild heather grass tufts (~0.36–0.44m tall) carpeting the ground.
 */
function createGrassClumpGeometry() {
  const buf = { positions: [], normals: [], uvs: [], colors: [] };
  const planes = 3;
  const width = 1.04;
  const height = 0.39;
  for (let p = 0; p < planes; p++) {
    const ang = (p / planes) * Math.PI + 0.18;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const hw = width * 0.5;
    const lean = (p - 1) * 0.09;
    const v0 = [-ca * hw, 0, -sa * hw];
    const v1 = [ca * hw, 0, sa * hw];
    const v2 = [ca * hw + lean, height, sa * hw - lean * 0.5];
    const v3 = [-ca * hw + lean, height, -sa * hw - lean * 0.5];
    const verts = [v0, v1, v2, v0, v2, v3];
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    const aos = [0.32, 0.32, 0.98, 0.32, 0.98, 0.98];
    for (let k = 0; k < 6; k++) {
      buf.positions.push(verts[k][0], verts[k][1], verts[k][2]);
      buf.normals.push(0, 1, 0);
      buf.uvs.push(uvs[k][0], uvs[k][1]);
      buf.colors.push(aos[k], aos[k], aos[k]);
    }
  }
  return finalizeBuffers(buf);
}

/**
 * Injects SpeedTree-style hierarchical two-frequency GPU wind sway into a PBR material
 * while preserving full Three.js lighting, shadows, and fog.
 */
function attachSpeedTreeWind(material, windUniforms, { swayAmp = 0.12, flutterAmp = 0.032, heightNorm = 3.2 } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uWindTime;
    shader.uniforms.uWindStrength = windUniforms.uWindStrength;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWindTime;
        uniform float uWindStrength;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float stH = clamp(transformed.y / ${heightNorm.toFixed(2)}, 0.0, 1.35);
        float stMask = stH * stH;
        vec3 stInstPos = vec3(0.0);
        #ifdef USE_INSTANCING
          stInstPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #endif
        float stPhase = stInstPos.x * 0.27 + stInstPos.z * 0.21;
        float stGust = sin(uWindTime * 1.45 + stPhase) * 0.72 + sin(uWindTime * 0.62 - stPhase * 0.5) * 0.28;
        float stFlutter = sin(uWindTime * 4.6 + stPhase * 2.3 + transformed.x * 3.1 + transformed.z * 2.7);
        transformed.x += (stGust * ${swayAmp.toFixed(4)} + stFlutter * ${flutterAmp.toFixed(4)}) * stMask * uWindStrength;
        transformed.z += (stGust * ${(swayAmp * 0.62).toFixed(4)} - stFlutter * ${(flutterAmp * 0.8).toFixed(4)}) * stMask * uWindStrength;`
      );
  };
  material.customProgramCacheKey = () => `st-wind-v2-${swayAmp}-${flutterAmp}-${heightNorm}`;
}

export function createSpeedTreeMountainFoliage({ maxAniso = 4 } = {}) {
  const group = new THREE.Group();
  const windUniforms = {
    uWindTime: { value: 0 },
    uWindStrength: { value: 1.0 },
  };

  // 1. High-Detail Procedural Alpha-Cutout Botanical Textures
  const spruceTex = createPineBoughTexture(0, maxAniso);
  const pineTex = createPineBoughTexture(1, maxAniso);
  const shrubTex = createShrubSprigTexture(maxAniso);
  const fernTex = createFernFrondTexture(maxAniso);
  const grassTex = createGrassTuftTexture(maxAniso);
  const barkTex = createBarkTexture(maxAniso);

  // 2. PBR Materials with Alpha-Test & GPU Wind Sway
  const spruceMat = new THREE.MeshStandardMaterial({
    map: spruceTex,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.03,
    vertexColors: true,
  });
  attachSpeedTreeWind(spruceMat, windUniforms, { swayAmp: 0.21, flutterAmp: 0.04, heightNorm: 3.6 });

  const pineMat = new THREE.MeshStandardMaterial({
    map: pineTex,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.03,
    vertexColors: true,
  });
  attachSpeedTreeWind(pineMat, windUniforms, { swayAmp: 0.18, flutterAmp: 0.035, heightNorm: 3.0 });

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    roughness: 0.95,
    metalness: 0.02,
  });
  attachSpeedTreeWind(trunkMat, windUniforms, { swayAmp: 0.14, flutterAmp: 0.0, heightNorm: 3.4 });

  const shrubMat = new THREE.MeshStandardMaterial({
    map: shrubTex,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0.02,
    vertexColors: true,
  });
  attachSpeedTreeWind(shrubMat, windUniforms, { swayAmp: 0.06, flutterAmp: 0.022, heightNorm: 0.55 });

  const fernMat = new THREE.MeshStandardMaterial({
    map: fernTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.02,
    vertexColors: true,
  });
  attachSpeedTreeWind(fernMat, windUniforms, { swayAmp: 0.075, flutterAmp: 0.028, heightNorm: 0.42 });

  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0.02,
    vertexColors: true,
  });
  attachSpeedTreeWind(grassMat, windUniforms, { swayAmp: 0.095, flutterAmp: 0.036, heightNorm: 0.42 });

  // 3. SpeedTree Archetype Geometries
  const spruceCrownGeo = createSpeedTreeCrownGeometry({
    height: 3.85,
    skirtY: 0.24,
    baseRadius: 1.54,
    whorls: 7,
    boughsPerWhorl: 5,
    droop: 0.34,
  });
  const pineCrownGeo = createSpeedTreeCrownGeometry({
    height: 3.15,
    skirtY: 0.22,
    baseRadius: 1.72,
    whorls: 6,
    boughsPerWhorl: 5,
    droop: 0.24,
  });
  const trunkGeo = createGnarledTrunkGeometry(3.0, 0.14, 0.025);
  const shrubGeo = createShrubClusterGeometry();
  const fernGeo = createFernRosetteGeometry();
  const grassGeo = createGrassClumpGeometry();

  // 4. Deterministic Multi-Layer Mountain Forest & Undergrowth Placement
  const layout = generateMountainFoliagePlacements();
  const dummy = new THREE.Object3D();
  const colA = new THREE.Color();
  const colB = new THREE.Color();
  const colTmp = new THREE.Color();

  // Layer A: Tall Boreal Alpine Spruces
  const spruceInst = new THREE.InstancedMesh(spruceCrownGeo, spruceMat, layout.spruces.length);
  spruceInst.castShadow = true;
  spruceInst.receiveShadow = true;
  colA.setHex(0x465b4c);
  colB.setHex(0x74886a);
  for (let i = 0; i < layout.spruces.length; i++) {
    const t = layout.spruces[i];
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(t.tiltX, t.rotY, t.tiltZ);
    dummy.scale.set(t.scale, t.scale * t.heightStretch, t.scale);
    dummy.updateMatrix();
    spruceInst.setMatrixAt(i, dummy.matrix);
    colTmp.copy(colA).lerp(colB, t.tint);
    spruceInst.setColorAt(i, colTmp);
  }
  spruceInst.instanceMatrix.needsUpdate = true;
  if (spruceInst.instanceColor) spruceInst.instanceColor.needsUpdate = true;
  spruceInst.computeBoundingSphere();
  group.add(spruceInst);

  // Layer B: Wind-Swept Mountain Pines
  const pineInst = new THREE.InstancedMesh(pineCrownGeo, pineMat, layout.pines.length);
  pineInst.castShadow = true;
  pineInst.receiveShadow = true;
  colA.setHex(0x3f5443);
  colB.setHex(0x6b7e5e);
  for (let i = 0; i < layout.pines.length; i++) {
    const t = layout.pines[i];
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(t.tiltX, t.rotY, t.tiltZ);
    dummy.scale.set(t.scale, t.scale * t.heightStretch, t.scale);
    dummy.updateMatrix();
    pineInst.setMatrixAt(i, dummy.matrix);
    colTmp.copy(colA).lerp(colB, t.tint);
    pineInst.setColorAt(i, colTmp);
  }
  pineInst.instanceMatrix.needsUpdate = true;
  if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
  pineInst.computeBoundingSphere();
  group.add(pineInst);

  // Layer C: Shared Tree Trunks for both Spruces & Pines
  const allTrees = [...layout.spruces, ...layout.pines];
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, allTrees.length);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  for (let i = 0; i < allTrees.length; i++) {
    const t = allTrees[i];
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(t.tiltX, t.rotY, t.tiltZ);
    dummy.scale.set(t.scale, t.scale * t.heightStretch, t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  group.add(trunkInst);

  // Layer D: Low Rounded Mountain Juniper & Heather Shrubs hugging slopes & clearing
  const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, layout.shrubs.length);
  shrubInst.castShadow = true;
  shrubInst.receiveShadow = true;
  colA.setHex(0x3a4d3d);
  colB.setHex(0x657653);
  for (let i = 0; i < layout.shrubs.length; i++) {
    const s = layout.shrubs[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(s.tiltX, s.rotY, s.tiltZ);
    dummy.scale.set(s.scale * 1.15, s.scale * 0.88, s.scale * 1.15);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(i, dummy.matrix);
    colTmp.copy(colA).lerp(colB, s.tint);
    shrubInst.setColorAt(i, colTmp);
  }
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  group.add(shrubInst);

  // Layer E: Low Woodland Fern Rosettes around summit, bunker walls & boulders
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, layout.ferns.length);
  fernInst.receiveShadow = true;
  colA.setHex(0x3c5438);
  colB.setHex(0x6b8151);
  for (let i = 0; i < layout.ferns.length; i++) {
    const f = layout.ferns[i];
    dummy.position.set(f.x, f.y, f.z);
    dummy.rotation.set(f.tiltX, f.rotY, f.tiltZ);
    dummy.scale.setScalar(f.scale);
    dummy.updateMatrix();
    fernInst.setMatrixAt(i, dummy.matrix);
    colTmp.copy(colA).lerp(colB, f.tint);
    fernInst.setColorAt(i, colTmp);
  }
  fernInst.instanceMatrix.needsUpdate = true;
  if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
  fernInst.computeBoundingSphere();
  group.add(fernInst);

  // Layer F: Dense Low Alpine Grass & Wild Sedge Carpet blanketing the ground
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, layout.grassTufts.length);
  grassInst.receiveShadow = true;
  colA.setHex(0x384d35);
  colB.setHex(0x66754e);
  for (let i = 0; i < layout.grassTufts.length; i++) {
    const g = layout.grassTufts[i];
    dummy.position.set(g.x, g.y, g.z);
    dummy.rotation.set(g.tiltX, g.rotY, g.tiltZ);
    dummy.scale.set(g.scale * 1.18, g.scale * 0.94, g.scale * 1.18);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    colTmp.copy(colA).lerp(colB, g.tint);
    grassInst.setColorAt(i, colTmp);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  group.add(grassInst);

  const counts = {
    spruces: layout.spruces.length,
    pines: layout.pines.length,
    shrubs: layout.shrubs.length,
    ferns: layout.ferns.length,
    grassTufts: layout.grassTufts.length,
    total:
      layout.spruces.length +
      layout.pines.length +
      layout.shrubs.length +
      layout.ferns.length +
      layout.grassTufts.length,
  };

  return {
    group,
    counts,
    updateWind(elapsed, windStrength = 1.0) {
      windUniforms.uWindTime.value = elapsed;
      windUniforms.uWindStrength.value = 0.55 + windStrength * 0.85;
    },
    dispose() {
      spruceTex.dispose();
      pineTex.dispose();
      shrubTex.dispose();
      fernTex.dispose();
      grassTex.dispose();
      barkTex.dispose();
      spruceCrownGeo.dispose();
      pineCrownGeo.dispose();
      trunkGeo.dispose();
      shrubGeo.dispose();
      fernGeo.dispose();
      grassGeo.dispose();
      spruceMat.dispose();
      pineMat.dispose();
      trunkMat.dispose();
      shrubMat.dispose();
      fernMat.dispose();
      grassMat.dispose();
    },
  };
}
