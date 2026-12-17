import * as THREE from 'three';
import {
  evaluateMobileCosmicStage,
  createGalacticHelixFrame,
  computeHelicalBodyPosition,
  fillHelicalTrailBuffer,
} from '/cosmic-voyage-logic.js?v=35';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — MOBILE-EXCLUSIVE VERTICAL POWERS-OF-TEN COSMIC DESCENT ENGINE
   Portrait 9:16 vertical drop designed exclusively for mobile devices:
   01. Cygnus Polar Spire (Relativistic Twin Jets & Astrometric Rings)
   02. Logarithmic Signal Shaft (Vertical Instanced Cascade & Octagonal Gates)
   03. Vertical Helical Solar Orrery (Cascading Planets & Terran Crimson Lock)
   04. Aurora Relay Stratosphere (Composite PBR Relay Spire + Terran Aurora Limb)
   -> Seamless Ionosphere Cloud-Breach into "ANOTHER SKY" Hero
═══════════════════════════════════════════════════════════════════════ */

function detectSoftwareWebGLFromContext(gl) {
  if (typeof window !== 'undefined' && window.__siharuGpuInfo) {
    return window.__siharuGpuInfo.isSoftwareGl;
  }
  let isSoftwareGl = false;
  let rendererName = '';
  try {
    if (!gl) {
      isSoftwareGl = true;
    } else {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      rendererName = String(gl.getParameter(param) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(rendererName);
    }
  } catch {
    isSoftwareGl = false;
  }
  if (typeof window !== 'undefined') {
    window.__siharuGpuInfo = { isSoftwareGl, rendererName };
  }
  return isSoftwareGl;
}

function createGlowSpriteTex(innerRgba, midRgba, outerRgba = 'rgba(0,0,0,0)', size = 192) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.28, midRgba);
  g.addColorStop(1, outerRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAnamorphicFlareTex(coreRgba, streakRgba, w = 256, h = 96) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const cx = w * 0.5;
  const cy = h * 0.5;

  // Wide horizontal anamorphic lens streak
  ctx.save();
  ctx.scale(1, 0.16);
  const hGrad = ctx.createRadialGradient(cx, cy / 0.16, 0, cx, cy / 0.16, cx);
  hGrad.addColorStop(0, coreRgba);
  hGrad.addColorStop(0.22, streakRgba);
  hGrad.addColorStop(0.65, 'rgba(255, 65, 85, 0.08)');
  hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h / 0.16);
  ctx.restore();

  // Soft circular core bloom
  const rGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, h * 0.48);
  rGrad.addColorStop(0, coreRgba);
  rGrad.addColorStop(0.32, streakRgba);
  rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Deterministic pseudo-random helper for crisp procedural aerospace textures
function seededHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Procedural Aerospace PBR Texture Suite (Hull Panels, Crinkled Kapton Gold Foil, Solar Silicon Wafers, Brushed Titanium)
function createSatellitePbrTextures(maxAniso = 4) {
  const textures = [];
  const register = (canvas, isColor = true, repeatX = 1, repeatY = 1) => {
    const tex = new THREE.CanvasTexture(canvas);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.max(1, maxAniso);
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  // 1. Carbon-Titanium Spacecraft Bus Hull (Albedo + Bump + Roughness + Emissive Telemetry Slits)
  const hullW = 512;
  const hullH = 512;
  const hullColC = document.createElement('canvas');
  const hullBumpC = document.createElement('canvas');
  const hullRoughC = document.createElement('canvas');
  const hullEmitC = document.createElement('canvas');
  [hullColC, hullBumpC, hullRoughC, hullEmitC].forEach((c) => {
    c.width = hullW;
    c.height = hullH;
  });
  const hCol = hullColC.getContext('2d');
  const hBmp = hullBumpC.getContext('2d');
  const hRgh = hullRoughC.getContext('2d');
  const hEmt = hullEmitC.getContext('2d');

  hCol.fillStyle = '#1b202b';
  hCol.fillRect(0, 0, hullW, hullH);
  hBmp.fillStyle = '#808080';
  hBmp.fillRect(0, 0, hullW, hullH);
  hRgh.fillStyle = '#b4b4b4';
  hRgh.fillRect(0, 0, hullW, hullH);
  hEmt.fillStyle = '#000000';
  hEmt.fillRect(0, 0, hullW, hullH);

  // Subtle composite carbon weave grain
  for (let y = 0; y < hullH; y += 4) {
    for (let x = 0; x < hullW; x += 4) {
      const n = seededHash(x * 13 + y * 97);
      const shade = Math.round(24 + n * 14 + ((x + y) % 8 === 0 ? 4 : 0));
      hCol.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 12})`;
      hCol.fillRect(x, y, 4, 4);
      const bVal = Math.round(120 + n * 18);
      hBmp.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      hBmp.fillRect(x, y, 4, 4);
    }
  }

  // Modular armored spacecraft plating grid (8 vertical facets x 4 horizontal decks)
  const cols = 8;
  const rows = 4;
  const cellW = hullW / cols;
  const cellH = hullH / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * cellW;
      const py = r * cellH;
      const tone = Math.round(25 + seededHash(c * 31 + r * 73) * 18);
      hCol.fillStyle = `rgba(${tone + 6}, ${tone + 10}, ${tone + 20}, 0.55)`;
      hCol.fillRect(px + 3, py + 3, cellW - 6, cellH - 6);

      // Brushed alloy trim highlight along upper panel lip
      hCol.fillStyle = 'rgba(175, 198, 228, 0.16)';
      hCol.fillRect(px + 3, py + 3, cellW - 6, 2);

      // Deep dark panel seams
      hCol.strokeStyle = '#090b10';
      hCol.lineWidth = 2.5;
      hCol.strokeRect(px + 1, py + 1, cellW - 2, cellH - 2);
      hBmp.strokeStyle = '#1c1c1c';
      hBmp.lineWidth = 3;
      hBmp.strokeRect(px + 1, py + 1, cellW - 2, cellH - 2);
      hRgh.strokeStyle = '#4a4a4a';
      hRgh.lineWidth = 3;
      hRgh.strokeRect(px + 1, py + 1, cellW - 2, cellH - 2);

      // Corner micro-fasteners / titanium rivets
      const rivets = [
        [px + 7, py + 7],
        [px + cellW - 7, py + 7],
        [px + 7, py + cellH - 7],
        [px + cellW - 7, py + cellH - 7],
      ];
      rivets.forEach(([rx, ry]) => {
        hCol.fillStyle = '#9aa8bd';
        hCol.fillRect(rx - 1, ry - 1, 2.5, 2.5);
        hBmp.fillStyle = '#e8e8e8';
        hBmp.fillRect(rx - 1, ry - 1, 2.5, 2.5);
        hRgh.fillStyle = '#383838';
        hRgh.fillRect(rx - 1, ry - 1, 2.5, 2.5);
      });

      // Thermal radiator louvers on alternating mid decks
      if ((r === 1 || r === 2) && c % 2 === 0) {
        for (let lv = 0; lv < 7; lv++) {
          const ly = py + 24 + lv * 11;
          hCol.fillStyle = '#0d1018';
          hCol.fillRect(px + 11, ly, cellW - 22, 5);
          hCol.fillStyle = 'rgba(165, 185, 215, 0.25)';
          hCol.fillRect(px + 11, ly + 5, cellW - 22, 1.5);
          hBmp.fillStyle = '#242424';
          hBmp.fillRect(px + 11, ly, cellW - 22, 5);
          hBmp.fillStyle = '#d4d4d4';
          hBmp.fillRect(px + 11, ly + 5, cellW - 22, 2);
          hRgh.fillStyle = '#404040';
          hRgh.fillRect(px + 11, ly, cellW - 22, 6);
        }
      }

      // Illuminated telemetry status slits & warning stripe accent on upper/mid bays
      if (r === 1 && c % 2 === 1) {
        // Subtle crisp crimson/white orbital registry bar
        hCol.fillStyle = '#b9343a';
        hCol.fillRect(px + 12, py + 18, cellW - 24, 5);
        hCol.fillStyle = '#d4dee8';
        hCol.fillRect(px + 12, py + 28, (cellW - 24) * 0.62, 3);

        // Glowing cyan + crimson telemetry optical ports
        hEmt.fillStyle = '#38d6ff';
        hEmt.fillRect(px + 14, py + 52, cellW - 28, 4);
        hCol.fillStyle = '#70e4ff';
        hCol.fillRect(px + 14, py + 52, cellW - 28, 4);

        hEmt.fillStyle = '#ff3d47';
        hEmt.fillRect(px + 14, py + 64, 10, 4);
        hEmt.fillStyle = '#ffb84d';
        hEmt.fillRect(px + 28, py + 64, 6, 4);
      }
      if (r === 0 && c % 3 === 0) {
        hEmt.fillStyle = '#5ee8ff';
        hEmt.fillRect(px + 18, py + cellH - 22, cellW - 36, 3);
      }
    }
  }

  // 2. Crinkled Gold Kapton MLI Thermal Foil (Albedo + High-Contrast Faceted Crinkle Bump + Roughness)
  const foilSize = 512;
  const foilColC = document.createElement('canvas');
  const foilBumpC = document.createElement('canvas');
  const foilRoughC = document.createElement('canvas');
  [foilColC, foilBumpC, foilRoughC].forEach((c) => {
    c.width = foilSize;
    c.height = foilSize;
  });
  const fCol = foilColC.getContext('2d');
  const fBmp = foilBumpC.getContext('2d');
  const fRgh = foilRoughC.getContext('2d');

  fCol.fillStyle = '#cf922a';
  fCol.fillRect(0, 0, foilSize, foilSize);
  fBmp.fillStyle = '#7f7f7f';
  fBmp.fillRect(0, 0, foilSize, foilSize);
  fRgh.fillStyle = '#3e3e3e';
  fRgh.fillRect(0, 0, foilSize, foilSize);

  // Overlapping polygonal crinkled foil facets (creates authentic Kapton thermal blanket shimmer)
  for (let i = 0; i < 420; i++) {
    const cx = seededHash(i * 19.3 + 1) * foilSize;
    const cy = seededHash(i * 41.7 + 7) * foilSize;
    const rad = 14 + seededHash(i * 73.1 + 3) * 34;
    const sides = 3 + Math.floor(seededHash(i * 11.9) * 3);
    const baseAng = seededHash(i * 53.3) * Math.PI * 2;
    const lum = seededHash(i * 91.7);

    // Draw wrapped across seam edges so cylinder UV wraps cleanly
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const tx = cx + ox * foilSize;
        const ty = cy + oy * foilSize;
        if (tx < -rad || tx > foilSize + rad || ty < -rad || ty > foilSize + rad) continue;

        const drawPoly = (ctx) => {
          ctx.beginPath();
          for (let s = 0; s < sides; s++) {
            const a = baseAng + (s / sides) * Math.PI * 2 + (seededHash(i * 7 + s * 13) - 0.5) * 0.45;
            const r = rad * (0.65 + seededHash(i * 23 + s * 29) * 0.55);
            const vx = tx + Math.cos(a) * r;
            const vy = ty + Math.sin(a) * r;
            if (s === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();
        };

        const rCh = Math.round(168 + lum * 84);
        const gCh = Math.round(112 + lum * 88);
        const bCh = Math.round(24 + lum * 48);
        drawPoly(fCol);
        fCol.fillStyle = `rgba(${rCh}, ${gCh}, ${bCh}, 0.72)`;
        fCol.fill();
        fCol.strokeStyle = lum > 0.5 ? 'rgba(255, 232, 165, 0.52)' : 'rgba(84, 48, 8, 0.58)';
        fCol.lineWidth = 1.25;
        fCol.stroke();

        const bShade = Math.round(45 + lum * 195);
        drawPoly(fBmp);
        fBmp.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.78)`;
        fBmp.fill();
        fBmp.strokeStyle = lum > 0.5 ? '#ffffff' : '#181818';
        fBmp.lineWidth = 1.6;
        fBmp.stroke();

        const rShade = Math.round(32 + (1 - lum) * 95);
        drawPoly(fRgh);
        fRgh.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.65)`;
        fRgh.fill();
      }
    }
  }
  // Quilted thermal blanket stitch seams
  for (let y = 0; y < foilSize; y += 128) {
    fCol.fillStyle = 'rgba(72, 42, 8, 0.55)';
    fCol.fillRect(0, y, foilSize, 3);
    fBmp.fillStyle = '#141414';
    fBmp.fillRect(0, y, foilSize, 4);
  }

  // 3. Photovoltaic Solar Wing Wafer Array (Albedo + Bump + Roughness)
  const solW = 512;
  const solH = 256;
  const solColC = document.createElement('canvas');
  const solBumpC = document.createElement('canvas');
  const solRoughC = document.createElement('canvas');
  [solColC, solBumpC, solRoughC].forEach((c) => {
    c.width = solW;
    c.height = solH;
  });
  const sCol = solColC.getContext('2d');
  const sBmp = solBumpC.getContext('2d');
  const sRgh = solRoughC.getContext('2d');

  // Structural dark metallic backing frame
  sCol.fillStyle = '#090e1c';
  sCol.fillRect(0, 0, solW, solH);
  sBmp.fillStyle = '#202020';
  sBmp.fillRect(0, 0, solW, solH);
  sRgh.fillStyle = '#9c9c9c';
  sRgh.fillRect(0, 0, solW, solH);

  const waferCols = 10;
  const waferRows = 4;
  const padX = 12;
  const padY = 10;
  const wW = (solW - padX * 2) / waferCols;
  const wH = (solH - padY * 2) / waferRows;

  for (let r = 0; r < waferRows; r++) {
    for (let c = 0; c < waferCols; c++) {
      const x = padX + c * wW + 2;
      const y = padY + r * wH + 2;
      const cw = wW - 4;
      const ch = wH - 4;
      const tint = seededHash(c * 29 + r * 61);

      // Deep silicon wafer gradient (cobalt-indigo photovoltaic sheen)
      const grad = sCol.createLinearGradient(x, y, x + cw, y + ch);
      grad.addColorStop(0, tint > 0.5 ? '#102454' : '#0d1d44');
      grad.addColorStop(0.5, '#193b82');
      grad.addColorStop(1, tint > 0.5 ? '#0e1f48' : '#142f69');
      sCol.fillStyle = grad;
      sCol.fillRect(x, y, cw, ch);

      // Glossy low roughness on silicon glass surface
      sRgh.fillStyle = '#1e1e1e';
      sRgh.fillRect(x, y, cw, ch);
      sBmp.fillStyle = '#c8c8c8';
      sBmp.fillRect(x, y, cw, ch);

      // Fine horizontal silver collector fingers
      sCol.fillStyle = 'rgba(180, 214, 255, 0.24)';
      for (let f = 6; f < ch - 4; f += 6) {
        sCol.fillRect(x + 2, y + f, cw - 4, 1);
      }

      // Twin vertical metallic silver-gold busbars per cell
      sCol.fillStyle = 'rgba(218, 228, 245, 0.58)';
      sCol.fillRect(x + cw * 0.3, y + 1, 1.5, ch - 2);
      sCol.fillRect(x + cw * 0.7, y + 1, 1.5, ch - 2);
      sBmp.fillStyle = '#f0f0f0';
      sBmp.fillRect(x + cw * 0.3, y + 1, 1.5, ch - 2);
      sBmp.fillRect(x + cw * 0.7, y + 1, 1.5, ch - 2);

      // Chamfered corner interconnect diamonds (classic satellite cell silhouette)
      sCol.fillStyle = '#b4c2d8';
      sCol.fillRect(x, y, 3, 3);
      sCol.fillRect(x + cw - 3, y, 3, 3);
      sCol.fillRect(x, y + ch - 3, 3, 3);
      sCol.fillRect(x + cw - 3, y + ch - 3, 3, 3);
    }
  }
  // Brushed titanium outer panel border
  sCol.strokeStyle = '#9aa9be';
  sCol.lineWidth = 5;
  sCol.strokeRect(3, 3, solW - 6, solH - 6);
  sBmp.strokeStyle = '#ececec';
  sBmp.lineWidth = 5;
  sBmp.strokeRect(3, 3, solW - 6, solH - 6);

  // 4. Brushed Aerospace Titanium (Albedo + Bump)
  const tiSize = 256;
  const tiColC = document.createElement('canvas');
  const tiBumpC = document.createElement('canvas');
  [tiColC, tiBumpC].forEach((c) => {
    c.width = tiSize;
    c.height = tiSize;
  });
  const tCol = tiColC.getContext('2d');
  const tBmp = tiBumpC.getContext('2d');
  tCol.fillStyle = '#c4cfde';
  tCol.fillRect(0, 0, tiSize, tiSize);
  tBmp.fillStyle = '#808080';
  tBmp.fillRect(0, 0, tiSize, tiSize);
  for (let y = 0; y < tiSize; y++) {
    const n = seededHash(y * 37.1);
    const cVal = Math.round(175 + n * 48);
    tCol.fillStyle = `rgb(${cVal - 6}, ${cVal}, ${cVal + 10})`;
    tCol.fillRect(0, y, tiSize, 1);
    const bVal = Math.round(108 + n * 40);
    tBmp.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    tBmp.fillRect(0, y, tiSize, 1);
  }
  // Subtle machined radial seam lines
  for (let y = 32; y < tiSize; y += 64) {
    tCol.fillStyle = 'rgba(42, 52, 68, 0.35)';
    tCol.fillRect(0, y, tiSize, 2);
    tBmp.fillStyle = '#303030';
    tBmp.fillRect(0, y, tiSize, 2);
  }

  return {
    textures,
    hullMap: register(hullColC, true, 1, 1),
    hullBump: register(hullBumpC, false, 1, 1),
    hullRough: register(hullRoughC, false, 1, 1),
    hullEmissive: register(hullEmitC, true, 1, 1),
    foilMap: register(foilColC, true, 6, 1),
    foilBump: register(foilBumpC, false, 6, 1),
    foilRough: register(foilRoughC, false, 6, 1),
    solarMap: register(solColC, true, 1, 1),
    solarBump: register(solBumpC, false, 1, 1),
    solarRough: register(solRoughC, false, 1, 1),
    titaniumMap: register(tiColC, true, 2, 2),
    titaniumBump: register(tiBumpC, false, 2, 2),
  };
}

// 11-Part Composite Orbital Signal Relay Spire (Procedural PBR Textures + Fresnel Rim + Volumetric Optical Post FX)
function buildOrbitalRelaySpire(envTex, maxAniso = 4) {
  const group = new THREE.Group();
  const fadeMats = [];
  const shaderMats = [];
  const pbr = createSatellitePbrTextures(maxAniso);
  const flareCrimsonTex = createAnamorphicFlareTex(
    'rgba(255, 240, 240, 1)',
    'rgba(255, 62, 74, 0.72)',
    256,
    96
  );
  const flareGoldTex = createAnamorphicFlareTex(
    'rgba(255, 250, 232, 0.95)',
    'rgba(120, 215, 255, 0.48)',
    256,
    96
  );
  const beaconHaloTex = createGlowSpriteTex(
    'rgba(255, 235, 235, 1)',
    'rgba(255, 58, 72, 0.55)',
    'rgba(255, 30, 48, 0)',
    192
  );
  const disposableTextures = [...pbr.textures, flareCrimsonTex, flareGoldTex, beaconHaloTex];

  const obsidianHullMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8e0ec,
    map: pbr.hullMap,
    bumpMap: pbr.hullBump,
    bumpScale: 0.032,
    roughnessMap: pbr.hullRough,
    roughness: 0.76,
    metalness: 0.48,
    emissive: 0xffffff,
    emissiveMap: pbr.hullEmissive,
    emissiveIntensity: 1.85,
    clearcoat: 0.18,
    clearcoatRoughness: 0.42,
    envMap: envTex,
    envMapIntensity: 1.25,
    transparent: true,
    opacity: 1,
  });

  const titaniumTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe5f2,
    map: pbr.titaniumMap,
    bumpMap: pbr.titaniumBump,
    bumpScale: 0.015,
    roughness: 0.24,
    metalness: 0.94,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    envMap: envTex,
    envMapIntensity: 1.55,
    transparent: true,
    opacity: 1,
  });

  const darkAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x262c38,
    bumpMap: pbr.titaniumBump,
    bumpScale: 0.012,
    roughness: 0.42,
    metalness: 0.82,
    envMap: envTex,
    envMapIntensity: 1.15,
    transparent: true,
    opacity: 1,
  });

  const goldFoilMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd57a,
    map: pbr.foilMap,
    bumpMap: pbr.foilBump,
    bumpScale: 0.055,
    roughnessMap: pbr.foilRough,
    roughness: 0.24,
    metalness: 0.94,
    clearcoat: 0.42,
    clearcoatRoughness: 0.18,
    envMap: envTex,
    envMapIntensity: 1.65,
    transparent: true,
    opacity: 1,
  });

  const solarPanelMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: pbr.solarMap,
    bumpMap: pbr.solarBump,
    bumpScale: 0.024,
    roughnessMap: pbr.solarRough,
    emissive: 0x0b1f4a,
    emissiveIntensity: 0.36,
    roughness: 0.14,
    metalness: 0.56,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    iridescence: 0.55,
    iridescenceIOR: 1.35,
    envMap: envTex,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 1,
  });

  const sapphireLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a78b8,
    emissive: 0x28c8ff,
    emissiveIntensity: 1.35,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMap: envTex,
    envMapIntensity: 2.0,
    transparent: true,
    opacity: 0.96,
  });

  const crimsonBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5a,
    emissive: 0xff2838,
    emissiveIntensity: 2.6,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 1,
  });

  fadeMats.push(
    { mat: obsidianHullMat, baseOp: 1 },
    { mat: titaniumTrimMat, baseOp: 1 },
    { mat: darkAlloyMat, baseOp: 1 },
    { mat: goldFoilMat, baseOp: 1 },
    { mat: solarPanelMat, baseOp: 1 },
    { mat: sapphireLensMat, baseOp: 0.96 },
    { mat: crimsonBeaconMat, baseOp: 1 }
  );

  // 1. Primary silhouette: Octagonal Composite Carbon-Titanium Signal Bus + Bulkhead Rings
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 2.08, 8, 1), obsidianHullMat);
  group.add(bus);

  const upperBulkhead = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.50, 0.12, 16), titaniumTrimMat);
  upperBulkhead.position.y = 1.02;
  const lowerBulkhead = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.54, 0.11, 16), darkAlloyMat);
  lowerBulkhead.position.y = -1.0;
  group.add(upperBulkhead, lowerBulkhead);

  // Subtle Fresnel Orbital Atmospheric Rim-Light Shell around bus (Earthshine cyan below + solar warm rim above)
  const hullRimMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float fres = pow(1.0 - max(0.0, dot(n, v)), 3.2);
        float earthSide = smoothstep(0.65, -0.95, vLocalPos.y);
        float sunSide = smoothstep(-0.2, 0.95, dot(n, normalize(vec3(0.65, 0.55, 0.45))));
        vec3 earthCyan = vec3(0.22, 0.78, 1.0) * earthSide * 0.85;
        vec3 sunWarm = vec3(1.0, 0.86, 0.65) * sunSide * 0.72;
        float scan = 0.88 + 0.12 * sin(vLocalPos.y * 24.0 - uTime * 3.5);
        vec3 col = (earthCyan + sunWarm) * fres * scan;
        gl_FragColor = vec4(col, fres * 0.46 * uOpacity);
      }
    `,
  });
  shaderMats.push(hullRimMat);
  const hullRimShell = new THREE.Mesh(new THREE.CylinderGeometry(0.475, 0.575, 2.06, 8, 1, true), hullRimMat);
  group.add(hullRimShell);

  // 2. Crinkled Gold Kapton MLI Thermal Collar + Dual Structural Clamping Straps
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.585, 0.59, 0.38, 16), goldFoilMat);
  collar.position.y = -0.35;
  const strapTop = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.018, 8, 24), darkAlloyMat);
  strapTop.rotation.x = Math.PI * 0.5;
  strapTop.position.y = -0.17;
  const strapBot = new THREE.Mesh(new THREE.TorusGeometry(0.595, 0.018, 8, 24), darkAlloyMat);
  strapBot.rotation.x = Math.PI * 0.5;
  strapBot.position.y = -0.53;
  group.add(collar, strapTop, strapBot);

  // 3. Machined Brushed-Titanium Gyroscopic Astrometric Ring + 4 Micro Sensor Nodes + Volumetric Phase Halo
  const gyroPivot = new THREE.Group();
  gyroPivot.position.y = 0.25;
  gyroPivot.rotation.x = Math.PI * 0.44;
  const gyroRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.032, 16, 64), titaniumTrimMat);
  gyroPivot.add(gyroRing);
  const gyroNodeGeo = new THREE.BoxGeometry(0.08, 0.055, 0.055);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(gyroNodeGeo, i % 2 === 0 ? goldFoilMat : darkAlloyMat);
    node.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0);
    node.rotation.z = a;
    gyroPivot.add(node);
  }
  const gyroHaloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float ring = exp(-pow((r - 0.88) * 14.0, 2.0));
        float pulse = 0.55 + 0.45 * sin(ang * 3.0 - uTime * 2.6);
        vec3 col = mix(vec3(0.32, 0.82, 1.0), vec3(0.95, 0.98, 1.0), pulse);
        gl_FragColor = vec4(col, ring * pulse * 0.34 * uOpacity);
      }
    `,
  });
  shaderMats.push(gyroHaloMat);
  const gyroHalo = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), gyroHaloMat);
  gyroPivot.add(gyroHalo);
  group.add(gyroPivot);

  // 4. Articulated Twin Solar Wing Arrays (Photovoltaic Wafer Texture + Titanium Structural Rails & Truss Booms)
  const wingGeo = new THREE.BoxGeometry(1.56, 0.46, 0.032);
  const railHGeo = new THREE.BoxGeometry(1.60, 0.026, 0.044);
  const railVGeo = new THREE.BoxGeometry(0.026, 0.48, 0.044);
  const strutGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.72, 8);
  strutGeo.rotateZ(Math.PI * 0.5);
  const yokeGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10);
  yokeGeo.rotateZ(Math.PI * 0.5);

  const buildWingAssembly = (side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.54, 0.08, 0);

    const yoke = new THREE.Mesh(yokeGeo, darkAlloyMat);
    yoke.position.set(side * 0.05, 0, 0);

    const strutTop = new THREE.Mesh(strutGeo, titaniumTrimMat);
    strutTop.position.set(side * 0.34, 0.06, 0);
    const strutBot = new THREE.Mesh(strutGeo, titaniumTrimMat);
    strutBot.position.set(side * 0.34, -0.06, 0);

    const panelHolder = new THREE.Group();
    panelHolder.position.set(side * 1.26, 0, 0);
    panelHolder.rotation.x = 0.38;

    const panel = new THREE.Mesh(wingGeo, solarPanelMat);
    const topRail = new THREE.Mesh(railHGeo, titaniumTrimMat);
    topRail.position.y = 0.235;
    const botRail = new THREE.Mesh(railHGeo, titaniumTrimMat);
    botRail.position.y = -0.235;
    const outerRail = new THREE.Mesh(railVGeo, titaniumTrimMat);
    outerRail.position.x = side * 0.79;
    const innerRail = new THREE.Mesh(railVGeo, darkAlloyMat);
    innerRail.position.x = -side * 0.79;

    panelHolder.add(panel, topRail, botRail, outerRail, innerRail);
    wing.add(yoke, strutTop, strutBot, panelHolder);
    return { wing, panelHolder };
  };

  const leftWingObj = buildWingAssembly(-1);
  const rightWingObj = buildWingAssembly(1);
  group.add(leftWingObj.wing, rightWingObj.wing);

  // 5. Dorsal Parabolic High-Gain Telemetry Dish + Tripod Feed Horn + Volumetric Holographic RF Ring
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 1.18, 0.14);
  dishPivot.rotation.x = 0.45;

  const dishPts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    dishPts.push(new THREE.Vector2(t * 0.6, t * t * 0.25));
  }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 36), titaniumTrimMat);
  const dishCollar = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.014, 10, 48), darkAlloyMat);
  dishCollar.rotation.x = Math.PI * 0.5;
  dishCollar.position.y = 0.25;
  dishPivot.add(dish, dishCollar);

  // 3 slender feed struts supporting the central crimson RF feed horn
  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.12, 10), crimsonBeaconMat);
  feedHorn.position.y = 0.42;
  dishPivot.add(feedHorn);
  const strutFeedGeo = new THREE.CylinderGeometry(0.008, 0.01, 0.46, 6);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const fs = new THREE.Mesh(strutFeedGeo, titaniumTrimMat);
    fs.position.set(Math.cos(a) * 0.24, 0.28, Math.sin(a) * 0.24);
    fs.lookAt(0, 0.44, 0);
    fs.rotateX(Math.PI * 0.5);
    dishPivot.add(fs);
  }

  // Smooth volumetric crimson RF phase ring (replaces flat aliased torus)
  const dishSignalMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float coreRing = exp(-pow((r - 0.78) * 18.0, 2.0));
        float outerGlow = exp(-pow((r - 0.78) * 5.2, 2.0)) * 0.45;
        float wave = 0.72 + 0.28 * sin(ang * 4.0 + uTime * 3.8);
        vec3 col = mix(vec3(1.0, 0.22, 0.28), vec3(1.0, 0.82, 0.78), coreRing * 0.75);
        float alpha = (coreRing + outerGlow) * wave * 0.92 * uOpacity;
        gl_FragColor = vec4(col * 1.35, alpha);
      }
    `,
  });
  shaderMats.push(dishSignalMat);
  const dishSignalPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.56), dishSignalMat);
  dishSignalPlane.rotation.x = Math.PI * 0.5;
  dishSignalPlane.position.y = 0.27;
  dishPivot.add(dishSignalPlane);
  group.add(dishPivot);

  // 6. Dorsal Stepped Spire Mast + Ruby Crystal Strobe + Volumetric Bloom & Anamorphic Lens Flare
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.046, 1.16, 10), titaniumTrimMat);
  mast.position.y = 1.62;
  const mastCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.14, 10), goldFoilMat);
  mastCollar.position.y = 1.24;
  group.add(mast, mastCollar);

  const strobe = new THREE.Mesh(new THREE.OctahedronGeometry(0.078, 1), crimsonBeaconMat);
  strobe.position.y = 2.24;
  group.add(strobe);

  const strobeHaloMat = new THREE.SpriteMaterial({
    map: beaconHaloTex,
    color: 0xff4b56,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const strobeHalo = new THREE.Sprite(strobeHaloMat);
  strobeHalo.position.y = 2.24;
  strobeHalo.scale.set(0.68, 0.68, 1);
  group.add(strobeHalo);

  const strobeFlareMat = new THREE.SpriteMaterial({
    map: flareCrimsonTex,
    color: 0xff6b72,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const strobeFlare = new THREE.Sprite(strobeFlareMat);
  strobeFlare.position.y = 2.24;
  strobeFlare.scale.set(1.75, 0.42, 1);
  group.add(strobeFlare);

  // Subtle sunlit optical specular glint perched on the sunlit shoulder of the gold Kapton collar
  const sunGlintMat = new THREE.SpriteMaterial({
    map: flareGoldTex,
    color: 0xfff0d4,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sunGlint = new THREE.Sprite(sunGlintMat);
  sunGlint.position.set(0.46, -0.28, 0.36);
  sunGlint.scale.set(1.15, 0.32, 1);
  group.add(sunGlint);

  fadeMats.push(
    { mat: strobeHaloMat, baseOp: 0.9 },
    { mat: strobeFlareMat, baseOp: 0.85 },
    { mat: sunGlintMat, baseOp: 0.56 }
  );

  // 7. Lower Crinkled Gold Sensor Bell + Sapphire Optical Observation Lens + Volumetric Downlink RF Beam
  const lowerBell = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.46, 12), goldFoilMat);
  lowerBell.rotation.x = Math.PI;
  lowerBell.position.y = -1.24;
  group.add(lowerBell);

  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 24), darkAlloyMat);
  lensRing.rotation.x = Math.PI * 0.5;
  lensRing.position.y = -1.39;
  const sapphireLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 20, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    sapphireLensMat
  );
  sapphireLens.position.y = -1.34;
  group.add(lensRing, sapphireLens);

  // Translucent cyan-crimson downlink telemetry scan cone aimed downward toward Earth's aurora
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float y = vUv.y; // 1.0 at satellite aperture -> 0.0 downward
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.45);
        float pulse = pow(sin(y * 18.0 + uTime * 4.2) * 0.5 + 0.5, 4.0);
        float verticalFade = smoothstep(0.0, 0.58, y) * smoothstep(1.0, 0.85, y);
        vec3 col = mix(vec3(0.20, 0.82, 1.0), vec3(0.95, 0.30, 0.38), pulse * 0.42);
        float alpha = (0.14 + pulse * 0.24) * verticalFade * edge * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  shaderMats.push(beamMat);
  const downlinkBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 1.05, 2.35, 28, 1, true), beamMat);
  downlinkBeam.position.y = -2.56;
  group.add(downlinkBeam);

  // 8. Twin Attitude Thruster Pods + Subtle Ion RCS Plumes
  const podGeo = new THREE.CylinderGeometry(0.075, 0.105, 0.4, 10);
  const nozzleGeo = new THREE.ConeGeometry(0.072, 0.14, 10, 1, true);
  const plumeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float core = smoothstep(0.0, 0.92, vUv.y);
        float flicker = 0.72 + 0.28 * sin(uTime * 11.0 + vUv.y * 8.0);
        vec3 col = mix(vec3(0.18, 0.72, 1.0), vec3(0.82, 0.96, 1.0), core);
        gl_FragColor = vec4(col * 1.4, core * flicker * 0.48 * uOpacity);
      }
    `,
  });
  shaderMats.push(plumeMat);
  const plumeGeo = new THREE.ConeGeometry(0.055, 0.42, 10, 1, true);

  const podBandGeo = new THREE.TorusGeometry(0.095, 0.012, 8, 16);
  [
    [-0.54, -0.76, 0.16],
    [0.54, -0.76, -0.16],
  ].forEach(([px, py, pz]) => {
    const pod = new THREE.Mesh(podGeo, darkAlloyMat);
    pod.position.set(px, py, pz);
    const podBand = new THREE.Mesh(podBandGeo, titaniumTrimMat);
    podBand.rotation.x = Math.PI * 0.5;
    podBand.position.set(px, py + 0.05, pz);
    const nozzle = new THREE.Mesh(nozzleGeo, titaniumTrimMat);
    nozzle.position.set(px, py - 0.24, pz);
    const plume = new THREE.Mesh(plumeGeo, plumeMat);
    plume.rotation.x = Math.PI;
    plume.position.set(px, py - 0.48, pz);
    group.add(pod, podBand, nozzle, plume);
  });

  // Compact wing span so full solar array + strobe + anamorphic flare sit cleanly inside 390x844 portrait frame
  leftWingObj.wing.scale.set(0.76, 0.88, 1);
  rightWingObj.wing.scale.set(0.76, 0.88, 1);

  return {
    group,
    fadeMats,
    textures: disposableTextures,
    update(t, opacity = 1) {
      gyroPivot.rotation.z = t * 0.58;
      const pulse = 0.84 + 0.34 * Math.pow(Math.sin(t * 3.8) * 0.5 + 0.5, 2.0);
      strobe.scale.setScalar(0.86 + 0.26 * Math.sin(t * 4.5));
      strobeHalo.scale.setScalar(0.56 + 0.32 * pulse);
      strobeFlare.scale.set(1.45 + 0.65 * pulse, 0.34 + 0.14 * pulse, 1);
      sunGlint.scale.set(1.0 + 0.22 * Math.sin(t * 1.4), 0.28 + 0.06 * Math.sin(t * 1.4), 1);

      // Gentle solar-tracking gimbal articulation on the photovoltaic wings
      const panelTilt = 0.36 + Math.sin(t * 0.45) * 0.12;
      leftWingObj.panelHolder.rotation.x = panelTilt;
      rightWingObj.panelHolder.rotation.x = panelTilt;

      shaderMats.forEach((m) => {
        if (m.uniforms.uTime) m.uniforms.uTime.value = t;
        if (m.uniforms.uOpacity) m.uniforms.uOpacity.value = opacity;
      });

      group.rotation.y = Math.sin(t * 0.32) * 0.34 + 0.28;
      group.rotation.z = Math.cos(t * 0.24) * 0.07 - 0.09;
    },
  };
}

// Reusable scratch math (Zero GC inside render loop)
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _curLook = new THREE.Vector3(0, 0, 0);
const _dummy = new THREE.Object3D();

export function createMobileCosmicVoyageStage(canvasEl, onStateUpdate = () => {}) {
  const noop = {
    setProgress: () => {},
    getProgress: () => 0,
    getStageInfo: () => evaluateMobileCosmicStage(0),
    setPointer: () => {},
    renderTick: () => {},
    renderImmediate: () => {},
    resize: () => {},
    dispose: () => {},
    isActive: () => false,
  };

  if (!canvasEl) return noop;
  const preKnownSw = Boolean(window.__siharuGpuInfo?.isSoftwareGl);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: !preKnownSw,
      alpha: false,
      powerPreference: 'default',
    });
  } catch {
    return noop;
  }

  const isSoftwareGl = detectSoftwareWebGLFromContext(renderer.getContext());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.25));
  renderer.setClearColor(0x030308, 1);
  const maxAniso = isSoftwareGl ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030308);
  scene.fog = new THREE.FogExp2(0x030308, 0.0085);

  // Procedural studio reflection environment deferred until Stage 4 Relay Spire hydrates
  let envTex = null;

  const camera = new THREE.PerspectiveCamera(54, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 220);
  camera.position.set(0.9, 1.8, 19.5);
  scene.add(camera);

  // Warm solar key + cool hemisphere fill + cyan Earth-albedo bounce + crimson rim lighting
  const hemiLight = new THREE.HemisphereLight(0x8bb8ff, 0x152236, 0.68);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 3.1);
  keyLight.position.set(8, 10, 9);
  scene.add(keyLight);

  const earthBounceLight = new THREE.DirectionalLight(0x42c4ff, 2.15);
  earthBounceLight.position.set(-1.5, -10, 4.5);
  scene.add(earthBounceLight);

  const rimLight = new THREE.DirectionalLight(0xe83b3b, 1.55);
  rimLight.position.set(-9, -4, -8);
  scene.add(rimLight);

  // Cinematic Post-Processing Pipeline for hardware GPUs — dynamically imported AFTER Stage 1 paints
  let composer = null;
  let bloomPass = null;
  let opticalPostPass = null;
  let postFxLoading = false;

  function initPostProcessingAsync() {
    if (isSoftwareGl || composer || postFxLoading || disposed) return;
    postFxLoading = true;
    Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/ShaderPass.js'),
      import('three/addons/postprocessing/OutputPass.js'),
    ])
      .then(([{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }, { OutputPass }]) => {
        if (disposed || contextLost) return;
        const initW = Math.max(2, canvasEl.clientWidth || window.innerWidth);
        const initH = Math.max(2, canvasEl.clientHeight || window.innerHeight);
        const nextComposer = new EffectComposer(renderer);
        nextComposer.addPass(new RenderPass(scene, camera));

        const nextBloom = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.34, 0.48, 0.78);
        nextComposer.addPass(nextBloom);

        const nextOptical = new ShaderPass({
          uniforms: {
            tDiffuse: { value: null },
            uTime: { value: elapsed },
            uSatFocus: { value: 0 },
          },
          vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: /* glsl */ `
            uniform sampler2D tDiffuse;
            uniform float uTime;
            uniform float uSatFocus;
            varying vec2 vUv;
            float hash21(vec2 p) {
              p = fract(p * vec2(123.34, 456.21));
              p += dot(p, p + 45.32);
              return fract(p.x * p.y);
            }
            void main() {
              vec2 p = vUv - 0.5;
              float dist = length(p);
              // Subtle telephoto radial micro-dispersion strongest near corners on Stage 4
              float ca = (0.0007 + uSatFocus * 0.0014) * dist * dist;
              vec2 dir = dist > 0.0001 ? p / dist : vec2(0.0);
              float r = texture2D(tDiffuse, vUv + dir * ca).r;
              float g = texture2D(tDiffuse, vUv).g;
              float b = texture2D(tDiffuse, vUv - dir * ca).b;
              vec3 col = vec3(r, g, b);
              // Gentle orbital camera vignette & ultra-fine film grain
              float vig = 1.0 - smoothstep(0.42, 0.96, dist) * (0.14 + uSatFocus * 0.14);
              float grain = (hash21(vUv * 640.0 + fract(uTime * 13.7)) - 0.5) * (0.014 + uSatFocus * 0.012);
              col = max(vec3(0.0), col * vig + grain);
              gl_FragColor = vec4(col, 1.0);
            }
          `,
        });
        nextComposer.addPass(nextOptical);
        nextComposer.addPass(new OutputPass());
        composer = nextComposer;
        bloomPass = nextBloom;
        opticalPostPass = nextOptical;
        ensureCanvasSize(true);
      })
      .catch(() => {
        composer = null;
        bloomPass = null;
        opticalPostPass = null;
      });
  }

  // ── 0A. VOLUMETRIC 3D FBM MILKY WAY & COSMIC NEBULA DUST SKY-DOME ───
  const nebulaDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWarmth: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWarmth;
      varying vec3 vDir;

      float hash3(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash3(i);
        float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
        return mix(
          mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
          mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(1.7, -2.3, 1.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        // Inclined galactic Milky Way plane sweeping diagonally behind every stage
        float planeDist = abs(dot(d, normalize(vec3(0.76, -0.34, 0.55))));
        float galacticBand = exp(-planeDist * 3.6);
        float coreBand = exp(-planeDist * 7.8);

        vec3 flow = vec3(0.0, -uTime * 0.015, uTime * 0.008);
        vec3 q = d * 3.2 + flow;
        float warp = fbm(q * 0.95);
        float neb1 = fbm(q + vec3(warp * 1.4, -warp * 1.1, warp * 0.9));
        float neb2 = fbm(q * 2.15 - vec3(warp * 1.2) + vec3(3.1, 1.4, -2.2));
        // Dark molecular dust lane rifts cutting realistically through the Milky Way
        float dustRift = smoothstep(0.46, 0.78, fbm(d * 5.6 + vec3(warp * 1.6)));

        vec3 deepVoid = vec3(0.010, 0.012, 0.028);
        vec3 indigoGas = vec3(0.06, 0.13, 0.34);
        vec3 crimsonHa = vec3(0.66, 0.11, 0.21);
        vec3 goldDust = vec3(0.86, 0.52, 0.24);
        vec3 cyanWisp = vec3(0.14, 0.42, 0.68);

        vec3 col = deepVoid;
        col += indigoGas * smoothstep(0.32, 0.82, neb1) * (0.42 + galacticBand * 0.95);
        col += mix(crimsonHa, goldDust, uWarmth * 0.62) * smoothstep(0.46, 0.86, neb2) * (0.28 + galacticBand * 0.92);
        col += cyanWisp * smoothstep(0.55, 0.90, neb1 * neb2 * 1.7) * 0.52;
        col += mix(vec3(0.92, 0.36, 0.32), vec3(1.0, 0.78, 0.48), uWarmth) * coreBand * smoothstep(0.38, 0.82, neb2) * 0.45;

        // Carve rich dark interstellar dust lanes inside the galactic band (stars rendered by crisp pinpoint starField)
        col *= 1.0 - dustRift * galacticBand * 0.68;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const nebulaDome = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 24), nebulaDomeMat);
  scene.add(nebulaDome);

  // ── 0B. CRISP HIGH-DENSITY MULTI-SCALE STARFIELD (2,400 STARS) ──────
  const starCount = 2400;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const palette = [
    new THREE.Color(0xcce7ff),
    new THREE.Color(0xf8fafc),
    new THREE.Color(0xfff1d0),
    new THREE.Color(0xffb4a8),
    new THREE.Color(0x93c5fd),
  ];

  for (let i = 0; i < starCount; i++) {
    const r = 22 + Math.random() * 68;
    const ang = Math.random() * Math.PI * 2;
    starPos[i * 3] = Math.cos(ang) * r;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 115;
    starPos[i * 3 + 2] = Math.sin(ang) * r - 12;
    const c = palette[i % palette.length];
    const br = 0.42 + Math.pow(Math.random(), 1.6) * 0.58;
    starCol[i * 3] = c.r * br;
    starCol[i * 3 + 1] = c.g * br;
    starCol[i * 3 + 2] = c.b * br;
    starSize[i] = 0.85 + Math.pow(Math.random(), 4.2) * 4.2;
    starPhase[i] = Math.random() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));

  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBright;
      void main() {
        vColor = color;
        vBright = smoothstep(2.4, 4.6, aSize);
        vTwinkle = 0.72 + 0.28 * sin(uTime * 2.4 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (92.0 / max(18.0, -mv.z)), 1.1, 16.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBright;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        // Pinpoint stellar core + soft optical halo + subtle 4-point diffraction cross on giant stars
        float core = exp(-d * 11.0);
        float halo = exp(-d * 4.2) * 0.34;
        float crossSpike = (exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 5.0)
                          + exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 5.0)) * vBright * 0.42;
        float alpha = clamp((core + halo + crossSpike) * vTwinkle, 0.0, 1.0);
        gl_FragColor = vec4(vColor * (1.1 + core * 0.5), alpha);
      }
    `,
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // ── 0C. VOLUMETRIC 3D COSMIC NEBULA DUST CLOUD BAND (DEPTH PARALLAX) ──
  const dustCloudCount = 340;
  const dustCloudPos = new Float32Array(dustCloudCount * 3);
  const dustCloudCol = new Float32Array(dustCloudCount * 3);
  const dustCloudSize = new Float32Array(dustCloudCount);
  const dustPalette = [
    new THREE.Color(0x1e3a8a),
    new THREE.Color(0x991b1b),
    new THREE.Color(0xb45309),
    new THREE.Color(0x312e81),
    new THREE.Color(0x0e7490),
  ];
  for (let i = 0; i < dustCloudCount; i++) {
    const t = (Math.random() - 0.5) * 2.0;
    const spread = (Math.random() - 0.5) * 26;
    dustCloudPos[i * 3] = t * 24 + (Math.random() - 0.5) * 14;
    dustCloudPos[i * 3 + 1] = -t * 32 + (Math.random() - 0.5) * 22;
    dustCloudPos[i * 3 + 2] = -26 - Math.random() * 44 + spread * 0.3;
    const c = dustPalette[i % dustPalette.length];
    const br = 0.25 + Math.random() * 0.45;
    dustCloudCol[i * 3] = c.r * br;
    dustCloudCol[i * 3 + 1] = c.g * br;
    dustCloudCol[i * 3 + 2] = c.b * br;
    dustCloudSize[i] = 28 + Math.random() * 58;
  }
  const dustCloudGeo = new THREE.BufferGeometry();
  dustCloudGeo.setAttribute('position', new THREE.BufferAttribute(dustCloudPos, 3));
  dustCloudGeo.setAttribute('color', new THREE.BufferAttribute(dustCloudCol, 3));
  dustCloudGeo.setAttribute('aSize', new THREE.BufferAttribute(dustCloudSize, 1));
  const dustCloudMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uPixelRatio;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (52.0 / max(18.0, -mv.z)), 12.0, 180.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float puff = pow(1.0 - d * d, 2.4);
        gl_FragColor = vec4(vColor, puff * 0.14);
      }
    `,
  });
  const milkyWayDust = new THREE.Points(dustCloudGeo, dustCloudMat);
  scene.add(milkyWayDust);

  // ── 1. STAGE 1 (ZENITH): VERTICAL CYGNUS POLAR SPIRE & ASTROMETRIC RINGS ──
  const zenithGroup = new THREE.Group();
  scene.add(zenithGroup);
  const zenithFadeMats = [];

  // Flowing Vertical Crimson-Indigo FBM Nebula Backdrop Curtain (GLSL)
  const zenithNebulaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm2(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.05 + vec2(1.9, -1.3);
          a *= 0.5;
        }
        return v;
      }
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float spine = exp(-abs(p.x + sin(p.y * 2.4 + uTime * 0.42) * 0.16) * 2.8);
        float w1 = fbm2(vec2(p.x * 3.2, p.y * 2.2 - uTime * 0.18));
        float w2 = fbm2(vec2(p.x * 5.8 + w1 * 1.4, p.y * 4.2 + uTime * 0.24));
        float edgeFade = smoothstep(1.0, 0.14, abs(p.y)) * smoothstep(1.0, 0.12, abs(p.x));
        vec3 col = mix(vec3(0.12, 0.24, 0.68), vec3(0.95, 0.18, 0.24), smoothstep(0.28, 0.74, w2));
        col += vec3(1.0, 0.74, 0.54) * pow(spine * w2, 2.0) * 0.9;
        float a = (spine * 0.65 + 0.35) * smoothstep(0.26, 0.82, w1 * 0.55 + w2 * 0.55) * edgeFade * 0.64 * uOpacity;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const zenithCurtain = new THREE.Mesh(new THREE.PlaneGeometry(22, 30), zenithNebulaMat);
  zenithCurtain.position.z = -9;
  zenithGroup.add(zenithCurtain);

  // Obsidian Event Horizon Core + Gravitational Lensing Einstein Ring + Turbulent FBM Accretion Disc
  const pulsarCoreMat = new THREE.MeshBasicMaterial({ color: 0x020104, transparent: true, opacity: 1 });
  const pulsarCore = new THREE.Mesh(new THREE.SphereGeometry(0.76, 40, 32), pulsarCoreMat);
  zenithGroup.add(pulsarCore);
  zenithFadeMats.push({ mat: pulsarCoreMat, baseOp: 1 });

  // Camera-facing Gravitational-Lensing Photon Ring (wraps seamlessly around the black hole silhouette!)
  const lensingRingMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvCenter.xy += position.xy;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        // Razor-sharp relativistic photon ring right at the Schwarzschild shadow edge (r ~ 0.30)
        float einstein = exp(-pow((r - 0.31) * 26.0, 2.0));
        float upperArc = exp(-pow((r - 0.35) * 12.0, 2.0)) * smoothstep(-0.35, 0.65, abs(sin(ang)));
        float outerGlow = exp(-pow((r - 0.34) * 5.2, 2.0)) * smoothstep(0.24, 0.32, r);
        float shimmer = 0.84 + 0.16 * sin(ang * 4.0 - uTime * 3.4);
        // Doppler asymmetry: brighter incandescent gold on approaching left, ruby-crimson on right
        float doppler = 0.65 + 0.35 * cos(ang + 2.6);
        vec3 col = mix(vec3(0.98, 0.22, 0.24), vec3(1.0, 0.92, 0.78), clamp(einstein * 0.85 + doppler * 0.35, 0.0, 1.0));
        float alpha = (einstein * 1.05 + upperArc * 0.65 + outerGlow * 0.42) * shimmer * uOpacity;
        gl_FragColor = vec4(col * 1.25, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
  const lensingRing = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), lensingRingMat);
  zenithGroup.add(lensingRing);

  const photonHaloTex = createGlowSpriteTex(
    'rgba(255,232,204,0.85)',
    'rgba(232,59,59,0.44)',
    'rgba(10,4,14,0)'
  );
  const photonHaloMat = new THREE.SpriteMaterial({
    map: photonHaloTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const photonHalo = new THREE.Sprite(photonHaloMat);
  photonHalo.scale.set(6.4, 6.4, 1);
  zenithGroup.add(photonHalo);
  zenithFadeMats.push({ mat: photonHaloMat, baseOp: 0.78 });

  // Multi-Octave Turbulent FBM Relativistic Accretion Disc with Doppler Beaming
  const pulsarDiskMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r < 0.24 || r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float spiralAngle = ang - uTime * (1.8 / max(0.28, r)) + r * 14.0;
        float filament = noise(vec2(cos(spiralAngle) * 3.5 + r * 10.0, sin(spiralAngle) * 3.5 - uTime * 1.6)) * 0.62
                       + noise(vec2(ang * 4.0 + r * 22.0, r * 18.0 - uTime * 2.4)) * 0.38;
        float ring = smoothstep(0.24, 0.33, r) * (1.0 - smoothstep(0.42, 1.0, r));
        float innerHeat = exp(-pow((r - 0.28) * 16.0, 2.0));
        float doppler = 0.72 + 0.38 * smoothstep(-0.8, 0.8, -p.x);
        vec3 col = mix(vec3(0.92, 0.16, 0.22), vec3(1.0, 0.86, 0.66), smoothstep(0.58, 0.25, r) * 0.75 + filament * 0.35);
        col = mix(col, vec3(1.0, 0.97, 0.90), innerHeat * 0.75);
        float alpha = (ring * (0.34 + filament * 0.76) + innerHeat * 0.78) * doppler * uOpacity;
        gl_FragColor = vec4(col * 1.32, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
  const pulsarDisk = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), pulsarDiskMat);
  pulsarDisk.rotation.x = 1.26;
  pulsarDisk.rotation.y = 0.22;
  zenithGroup.add(pulsarDisk);

  // Orbiting Relativistic Accretion Embers spiraling around the Cygnus Pulsar
  const emberCount = 220;
  const emberPos = new Float32Array(emberCount * 3);
  const emberCol = new Float32Array(emberCount * 3);
  const emberSeeds = [];
  for (let i = 0; i < emberCount; i++) {
    const rad = 1.05 + Math.pow(Math.random(), 1.35) * 3.1;
    const ang = Math.random() * Math.PI * 2;
    const yOff = (Math.random() - 0.5) * 0.42;
    const speed = 1.4 / Math.sqrt(rad);
    emberSeeds.push({ rad, ang, yOff, speed });
    const hot = 1.0 - (rad - 1.05) / 3.1;
    emberCol[i * 3] = 1.0;
    emberCol[i * 3 + 1] = 0.28 + hot * 0.64;
    emberCol[i * 3 + 2] = 0.24 + hot * 0.58;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
  const emberMat = new THREE.PointsMaterial({
    size: 0.14,
    map: photonHaloTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const accretionEmbers = new THREE.Points(emberGeo, emberMat);
  accretionEmbers.rotation.x = 0.3;
  accretionEmbers.rotation.z = -0.22;
  zenithGroup.add(accretionEmbers);
  zenithFadeMats.push({ mat: emberMat, baseOp: 0.86 });

  // Twin Vertical Polar Relativistic Plasma Jets with soft volumetric Fresnel silhouette falloff
  const jetMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float y = vUv.y;
        float coreFalloff = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.6);
        float innerBeam = pow(coreFalloff, 2.2);
        float pulse = 0.72 + 0.28 * sin(y * 26.0 - uTime * 7.5);
        float tipFade = smoothstep(0.0, 0.16, y) * smoothstep(1.0, 0.06, y);
        vec3 outerCol = mix(vec3(0.96, 0.18, 0.24), vec3(0.45, 0.76, 1.0), smoothstep(0.2, 0.9, y) * 0.5);
        vec3 col = mix(outerCol, vec3(1.0, 0.94, 0.88), innerBeam * 0.85);
        gl_FragColor = vec4(col * 1.35, coreFalloff * tipFade * pulse * 0.86 * uOpacity);
      }
    `,
  });
  const jetTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.08, 12.2, 24, 1, true), jetMat);
  jetTop.position.y = 6.35;
  const jetBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.62, 12.2, 24, 1, true), jetMat);
  jetBottom.position.y = -6.35;
  zenithGroup.add(jetTop, jetBottom);

  // Three Counter-Rotating Vertical Astrometric Meridian Rings
  const zenithRings = [];
  const ringConfigs = [
    { r: 2.35, tube: 0.022, color: 0xe83b3b, op: 0.82, rx: 0.4, ry: 0.2, speed: 0.55 },
    { r: 3.15, tube: 0.016, color: 0x94b8e8, op: 0.56, rx: 1.15, ry: -0.5, speed: -0.38 },
    { r: 4.05, tube: 0.014, color: 0xf8fafc, op: 0.38, rx: -0.65, ry: 0.9, speed: 0.24 },
  ];
  ringConfigs.forEach((cfg) => {
    const rMat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: cfg.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, cfg.tube, 8, 72), rMat);
    ring.rotation.set(cfg.rx, cfg.ry, 0);
    zenithGroup.add(ring);
    zenithRings.push({ mesh: ring, speed: cfg.speed });
    zenithFadeMats.push({ mat: rMat, baseOp: cfg.op });
  });

  // ── 2. STAGE 2 (CASCADE): VERTICAL LOGARITHMIC SIGNAL SHAFT ─────────
  const cascadeGroup = new THREE.Group();
  cascadeGroup.visible = false;
  scene.add(cascadeGroup);

  const filamentCount = 180;
  const filamentGeo = new THREE.CylinderGeometry(0.016, 0.016, 1.0, 5, 1, true);
  const filamentMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const filamentMesh = new THREE.InstancedMesh(filamentGeo, filamentMat, filamentCount);
  filamentMesh.frustumCulled = false;
  const filamentSeeds = [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i < filamentCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 1.6 + Math.pow(Math.random(), 0.7) * 6.8;
    const y = -28 + Math.random() * 52;
    const speed = 16 + Math.random() * 28;
    const len = 1.6 + Math.random() * 4.5;
    filamentSeeds.push({ x: Math.cos(ang) * rad, z: Math.sin(ang) * rad - 1.5, y, speed, len });

    if (i % 4 === 0) tmpColor.setHex(0xe83b3b);
    else if (i % 3 === 0) tmpColor.setHex(0x7dd3fc);
    else tmpColor.setHex(0xf8fafc);
    filamentMesh.setColorAt(i, tmpColor);
  }
  if (filamentMesh.instanceColor) filamentMesh.instanceColor.needsUpdate = true;
  cascadeGroup.add(filamentMesh);

  // 10 Octagonal Metric Scale Aperture Gates rushing upward as we descend vertically
  const cascadeGates = [];
  const gateGeo = new THREE.RingGeometry(2.6, 2.72, 8);
  gateGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < 10; i++) {
    const isCrimson = i % 2 === 0;
    const gMat = new THREE.MeshBasicMaterial({
      color: isCrimson ? 0xe83b3b : 0x94a3b8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const gate = new THREE.Mesh(gateGeo, gMat);
    cascadeGroup.add(gate);
    cascadeGates.push({ mesh: gate, mat: gMat, offset: i / 10, isCrimson });
  }

  // ── 3. STAGE 3 (ORRERY): VERTICAL HELICAL SOLAR SPIRE ───────────────
  const orreryGroup = new THREE.Group();
  orreryGroup.position.y = -0.85;
  orreryGroup.visible = false;
  scene.add(orreryGroup);
  const orreryFadeMats = [];

  // High-Fidelity 4-Octave Domain-Warped 3D FBM Plasma Sun (zero plaid sine artifacts!)
  const orrerySunMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      varying vec3 vNorm;
      varying vec3 vViewDir;
      void main() {
        vPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vPos;
      varying vec3 vNorm;
      varying vec3 vViewDir;

      float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash3(i);
        float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
        return mix(
          mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
          mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
          f.z
        );
      }
      float fbm3(vec3 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.12 + vec3(1.3, -1.7, 0.9);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vPos);
        vec3 p = dir * 4.6;
        float w = fbm3(p * 0.9 + vec3(uTime * 0.16, -uTime * 0.22, uTime * 0.12));
        float gran = fbm3(p * 1.45 + vec3(w * 1.6) - vec3(0.0, uTime * 0.28, 0.0));
        float fineCells = noise3(dir * 22.0 + vec3(w * 2.0, -uTime * 0.45, 0.0));
        float sunspot = smoothstep(0.24, 0.38, gran);

        float ndv = clamp(dot(normalize(vNorm), normalize(vViewDir)), 0.0, 1.0);
        float limbDark = pow(ndv, 0.42);
        float chromoRim = pow(1.0 - ndv, 2.6);

        vec3 umbra = vec3(0.68, 0.12, 0.02);
        vec3 plasma = vec3(0.98, 0.46, 0.08);
        vec3 bright = vec3(1.0, 0.84, 0.36);
        vec3 coreHot = vec3(1.0, 0.98, 0.88);

        float heat = clamp(gran * 0.78 + fineCells * 0.26, 0.0, 1.0) * sunspot;
        vec3 col = mix(umbra, plasma, smoothstep(0.16, 0.52, heat));
        col = mix(col, bright, smoothstep(0.46, 0.78, heat));
        col = mix(col, coreHot, smoothstep(0.76, 0.96, heat));
        col *= (0.48 + 0.62 * limbDark);
        col += vec3(1.0, 0.36, 0.10) * chromoRim * 1.15;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
  const SUN_APEX_Y = 3.95;
  const orrerySun = new THREE.Mesh(new THREE.SphereGeometry(1.12, 48, 36), orrerySunMat);
  orrerySun.position.set(0, SUN_APEX_Y, 0);
  orreryGroup.add(orrerySun);

  // Organic Volumetric Solar Corona & Chromosphere Glow (zero mechanical spikes, zero hard boundary)
  const mobSunCoronaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvCenter.xy += position.xy;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm2(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p = p * 2.06 + vec2(1.4, -1.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r >= 1.0) discard;

        // Smooth physical inverse-exponential coronal light falloff (zero outer circle edge)
        float edgeMask = smoothstep(1.0, 0.24, r);
        float innerGlow = exp(-max(0.0, r - 0.16) * 8.4);
        float midCorona = exp(-r * 3.85);
        float outerVeil = exp(-r * 2.15) * edgeMask;

        // Subtle organic domain-warped coronal plasma wisps gently drifting backward in the wake (-Y)
        vec2 polarFlow = p * 3.2 + vec2(0.0, uTime * 0.24);
        float w1 = fbm2(polarFlow);
        float w2 = fbm2(p * 5.2 + vec2(w1 * 1.15, uTime * 0.36));
        float wisp = mix(0.76, 1.24, w2);

        // Very subtle downwind plasma elongation behind the surging Sun (-p.y)
        float wakeBias = 1.0 + smoothstep(-0.15, 0.75, -p.y) * 0.26 * (1.0 - smoothstep(0.18, 0.85, r));

        vec3 coreCol = vec3(1.0, 0.96, 0.82);
        vec3 midCol = vec3(1.0, 0.66, 0.24);
        vec3 outerCol = vec3(0.88, 0.28, 0.10);

        vec3 col = mix(outerCol, midCol, smoothstep(0.72, 0.26, r));
        col = mix(col, coreCol, smoothstep(0.38, 0.14, r));

        float intensity = (innerGlow * 0.72 + midCorona * 0.38 * wisp + outerVeil * 0.16 * w1) * wakeBias * edgeMask;
        gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0) * 0.88 * uOpacity);
      }
    `,
  });
  const mobSunCorona = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 8.8), mobSunCoronaMat);
  mobSunCorona.position.set(0, SUN_APEX_Y, 0);
  orreryGroup.add(mobSunCorona);

  // Soft Solar Galactic Trajectory Spine (subtle golden plasma stream trailing directly behind the Sun)
  const mobWakeSegs = 48;
  const mobWakePos = new Float32Array((mobWakeSegs + 1) * 3);
  const mobWakeProg = new Float32Array(mobWakeSegs + 1);
  for (let i = 0; i <= mobWakeSegs; i++) {
    const f = i / mobWakeSegs;
    mobWakePos[i * 3] = 0;
    mobWakePos[i * 3 + 1] = SUN_APEX_Y - f * 15.5;
    mobWakePos[i * 3 + 2] = 0;
    mobWakeProg[i] = f;
  }
  const mobWakeGeo = new THREE.BufferGeometry();
  mobWakeGeo.setAttribute('position', new THREE.BufferAttribute(mobWakePos, 3));
  mobWakeGeo.setAttribute('aProgress', new THREE.BufferAttribute(mobWakeProg, 1));
  const mobWakeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aProgress;
      varying float vProgress;
      void main() {
        vProgress = aProgress;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying float vProgress;
      void main() {
        float fade = pow(1.0 - vProgress, 1.55) * smoothstep(0.0, 0.06, vProgress);
        float pulse = 0.72 + 0.28 * sin(vProgress * 26.0 - uTime * 6.4);
        vec3 col = mix(vec3(1.0, 0.86, 0.56), vec3(0.95, 0.32, 0.20), smoothstep(0.06, 0.68, vProgress));
        gl_FragColor = vec4(col, fade * pulse * 0.52 * uOpacity);
      }
    `,
  });
  orreryGroup.add(new THREE.Line(mobWakeGeo, mobWakeMat));

  // High-Speed Interstellar Starlight Dust streaming downward (-Y) past the surging Solar System
  const mobDriftTex = createGlowSpriteTex(
    'rgba(244,249,255,0.95)',
    'rgba(186,230,253,0.42)',
    'rgba(0,0,0,0)',
    64
  );
  const mobDriftCount = 150;
  const mobDriftPos = new Float32Array(mobDriftCount * 3);
  const mobDriftSeeds = [];
  for (let i = 0; i < mobDriftCount; i++) {
    const rad = 1.6 + Math.sqrt(Math.random()) * 7.8;
    const ang = Math.random() * Math.PI * 2;
    mobDriftSeeds.push({
      x: Math.cos(ang) * rad,
      y: -10.5 + Math.random() * 19.5,
      z: Math.sin(ang) * rad,
      speed: 5.8 + Math.random() * 7.5,
    });
  }
  const mobDriftGeo = new THREE.BufferGeometry();
  mobDriftGeo.setAttribute('position', new THREE.BufferAttribute(mobDriftPos, 3));
  const mobDriftMat = new THREE.PointsMaterial({
    color: 0xe2eeff,
    map: mobDriftTex,
    size: 0.22,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mobDriftPoints = new THREE.Points(mobDriftGeo, mobDriftMat);
  mobDriftPoints.frustumCulled = false;
  orreryGroup.add(mobDriftPoints);
  orreryFadeMats.push({ mat: mobDriftMat, baseOp: 0.62 });

  // Delicate Interstellar Parallax Velocity Streaks (whisper-thin, neutral starlight streaks — never clunky sticks!)
  const mobWindCount = 34;
  const mobWindGeo = new THREE.CylinderGeometry(0.0028, 0.0028, 1.0, 4, 1, true);
  const mobWindMat = new THREE.MeshBasicMaterial({
    color: 0xcbe3ff,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mobWindMesh = new THREE.InstancedMesh(mobWindGeo, mobWindMat, mobWindCount);
  mobWindMesh.frustumCulled = false;
  const mobWindSeeds = [];
  for (let i = 0; i < mobWindCount; i++) {
    const rad = 3.2 + Math.random() * 6.5;
    const ang = Math.random() * Math.PI * 2;
    mobWindSeeds.push({
      x: Math.cos(ang) * rad,
      y: -10.5 + Math.random() * 19.5,
      z: Math.sin(ang) * rad,
      speed: 10.5 + Math.random() * 9.0,
      len: 0.85 + Math.random() * 1.4,
    });
  }
  orreryGroup.add(mobWindMesh);
  orreryFadeMats.push({ mat: mobWindMat, baseOp: 0.13 });

  // True Unified Galactic Helical Basis (+Y forward flight, ~22° natural ecliptic tilt for dramatic IRL vortex pull!)
  const mobHelixFrame = createGalacticHelixFrame([0, 1, 0], 0.36);
  const mobFwdVec = new THREE.Vector3(...mobHelixFrame.forward);
  const mobUpVec = new THREE.Vector3(...mobHelixFrame.up);
  const mobRightVec = new THREE.Vector3(...mobHelixFrame.right);
  const mobNormalVec = new THREE.Vector3(...mobHelixFrame.eclipticNormal);
  // Right-handed basis (det = +1): X = right, Y = eclipticNormal, Z = up -> X-Z lies in exact tilted orbital plane!
  const mobEclipticBasis = new THREE.Matrix4().makeBasis(mobRightVec, mobNormalVec, mobUpVec);
  const mobEclipticQuat = new THREE.Quaternion().setFromRotationMatrix(mobEclipticBasis);
  const _mobHelixPos = [0, 0, 0];

  // Unified Sun-Centered Planetary Vortex Group (all planets orbit ONE real tilted plane trailing the Sun's apex!)
  const orreryPlaneGroup = new THREE.Group();
  orreryPlaneGroup.position.set(0, SUN_APEX_Y, 0);
  orreryGroup.add(orreryPlaneGroup);

  // Subtle Gravitational Ecliptic Dust Veil (gives depth to the tilted orbital plane without rigid flat rings)
  const mobEclipticDiscMat = new THREE.MeshBasicMaterial({
    map: createGlowSpriteTex('rgba(255,204,132,0.16)', 'rgba(130,104,92,0.06)', 'rgba(0,0,0,0)', 128),
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mobEclipticDisc = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 13.2), mobEclipticDiscMat);
  mobEclipticDisc.quaternion.copy(mobEclipticQuat);
  mobEclipticDisc.rotateX(-Math.PI * 0.5);
  mobEclipticDisc.position.copy(mobFwdVec).multiplyScalar(-1.45);
  orreryPlaneGroup.add(mobEclipticDisc);
  orreryFadeMats.push({ mat: mobEclipticDiscMat, baseOp: 0.38 });

  // 6 Planets in ONE Shared Tilted Ecliptic Plane with Authentic Progressive Gravitational Wake Lag
  // Balanced starting phases & radii so every planet and its helical vortex ribbon read clearly in portrait & widescreen
  const orrerySpecs = [
    { name: 'Mercury', orbitR: 1.48, wakeLag: 0.46, size: 0.16, speed: 2.25, angle: 0.22, trailW: 0.042, trailColor: 0xdbeafe, colA: [0.58, 0.54, 0.52], colB: [0.30, 0.28, 0.28] },
    { name: 'Venus', orbitR: 2.02, wakeLag: 0.84, size: 0.24, speed: 1.56, angle: 4.65, trailW: 0.056, trailColor: 0xfde68a, colA: [0.95, 0.78, 0.48], colB: [0.64, 0.42, 0.22] },
    { name: 'Earth', orbitR: 2.66, wakeLag: 1.28, size: 0.32, speed: 1.16, angle: 2.45, isEarth: true, trailW: 0.078, trailColor: 0xff4048, colA: [0.22, 0.58, 0.98], colB: [0.14, 0.44, 0.28] },
    { name: 'Mars', orbitR: 3.22, wakeLag: 1.72, size: 0.23, speed: 0.88, angle: 5.45, trailW: 0.054, trailColor: 0xfb923c, colA: [0.88, 0.36, 0.22], colB: [0.46, 0.16, 0.12] },
    { name: 'Jupiter', orbitR: 4.18, wakeLag: 2.48, size: 0.48, speed: 0.54, angle: 0.88, trailW: 0.092, trailColor: 0xfdba74, colA: [0.92, 0.76, 0.56], colB: [0.58, 0.34, 0.22] },
    { name: 'Saturn', orbitR: 5.02, wakeLag: 3.18, size: 0.37, speed: 0.39, angle: 3.55, hasRing: true, trailW: 0.082, trailColor: 0xfef08a, colA: [0.94, 0.84, 0.62], colB: [0.62, 0.50, 0.32] },
  ];

  const orreryPlanets = [];
  const orreryShaderMats = [];
  const sharedOrbSphere = new THREE.SphereGeometry(1, 48, 36);

  // Authentic Tilted Main Asteroid Belt nestled naturally between Mars (3.22) & Jupiter (4.18) in the SAME ecliptic plane!
  const mobAsteroidPivot = new THREE.Group();
  mobAsteroidPivot.quaternion.copy(mobEclipticQuat);
  mobAsteroidPivot.position.copy(mobFwdVec).multiplyScalar(-2.10);
  orreryPlaneGroup.add(mobAsteroidPivot);

  // Layer A: Delicate Sunlit Zodiacal Micro-Debris Dust Cloud (420 pinpoint rocky glints)
  const mobAstDustCount = 420;
  const mobAstDustPos = new Float32Array(mobAstDustCount * 3);
  const mobAstDustCol = new Float32Array(mobAstDustCount * 3);
  for (let i = 0; i < mobAstDustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const gauss = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
    const rad = 3.68 + gauss * 0.54;
    const yOff = ((Math.random() + Math.random()) * 0.5 - 0.5) * 0.18;
    mobAstDustPos[i * 3] = Math.cos(a) * rad;
    mobAstDustPos[i * 3 + 1] = yOff;
    mobAstDustPos[i * 3 + 2] = Math.sin(a) * rad;
    const lum = 0.42 + Math.random() * 0.44;
    mobAstDustCol[i * 3] = lum * 1.02;
    mobAstDustCol[i * 3 + 1] = lum * 0.92;
    mobAstDustCol[i * 3 + 2] = lum * 0.82;
  }
  const mobAstDustGeo = new THREE.BufferGeometry();
  mobAstDustGeo.setAttribute('position', new THREE.BufferAttribute(mobAstDustPos, 3));
  mobAstDustGeo.setAttribute('color', new THREE.BufferAttribute(mobAstDustCol, 3));
  const mobAstDustMat = new THREE.PointsMaterial({
    size: 0.08,
    map: mobDriftTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mobAstDustPoints = new THREE.Points(mobAstDustGeo, mobAstDustMat);
  mobAsteroidPivot.add(mobAstDustPoints);
  orreryFadeMats.push({ mat: mobAstDustMat, baseOp: 0.48 });

  // Layer B: Subtle, Fine Dark Carbonaceous Micro-Asteroids scattered naturally inside the dust veil
  const mobAstCount = 88;
  const mobAstGeo = new THREE.IcosahedronGeometry(0.02, 0);
  const mobAstMat = new THREE.MeshStandardMaterial({
    color: 0x7a7169,
    roughness: 0.96,
    metalness: 0.04,
    transparent: true,
    opacity: 0.68,
  });
  const mobAsteroidBelt = new THREE.InstancedMesh(mobAstGeo, mobAstMat, mobAstCount);
  const mobAstCol = new THREE.Color();
  for (let i = 0; i < mobAstCount; i++) {
    const a = (i / mobAstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const gauss = (Math.random() + Math.random()) * 0.5 - 0.5;
    const rad = 3.68 + gauss * 0.46;
    const yOff = (Math.random() - 0.5) * 0.14;
    _dummy.position.set(Math.cos(a) * rad, yOff, Math.sin(a) * rad);
    _dummy.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    const sc = 0.55 + Math.random() * 0.9;
    _dummy.scale.set(sc * 1.25, sc * 0.72, sc * 0.95);
    _dummy.updateMatrix();
    mobAsteroidBelt.setMatrixAt(i, _dummy.matrix);
    const sh = 0.42 + Math.random() * 0.36;
    mobAstCol.setRGB(sh, sh * 0.93, sh * 0.86);
    mobAsteroidBelt.setColorAt(i, mobAstCol);
  }
  mobAsteroidBelt.instanceMatrix.needsUpdate = true;
  if (mobAsteroidBelt.instanceColor) mobAsteroidBelt.instanceColor.needsUpdate = true;
  mobAsteroidBelt.computeBoundingSphere();
  mobAsteroidPivot.add(mobAsteroidBelt);
  orreryFadeMats.push({ mat: mobAstMat, baseOp: 0.68 });

  // Zero-allocation camera-facing tapered helical ribbon updater (delivers sculptural, luminous gravitational pull)
  function updateHelicalRibbon(spine, ribbonPos, segs, headWidth, tailWidth, camX, camY, camZ) {
    for (let i = 0; i <= segs; i++) {
      const i3 = i * 3;
      const px = spine[i3];
      const py = spine[i3 + 1];
      const pz = spine[i3 + 2];

      const n3 = Math.min(segs, i + 1) * 3;
      const p3 = Math.max(0, i - 1) * 3;
      let tx = spine[n3] - spine[p3];
      let ty = spine[n3 + 1] - spine[p3 + 1];
      let tz = spine[n3 + 2] - spine[p3 + 2];
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen;
      ty /= tLen;
      tz /= tLen;

      // View vector from spine point toward camera
      const vx = camX - px;
      const vy = camY - py;
      const vz = camZ - pz;

      // Side = normalize(cross(T, V)) -> always faces camera cleanly without twisting edge-on
      let sx = ty * vz - tz * vy;
      let sy = tz * vx - tx * vz;
      let sz = tx * vy - ty * vx;
      const sLen = Math.hypot(sx, sy, sz) || 1;
      sx /= sLen;
      sy /= sLen;
      sz /= sLen;

      const frac = i / segs;
      const w = headWidth * (1 - frac * 0.72) + tailWidth * frac;
      const o = i * 6;
      ribbonPos[o] = px - sx * w;
      ribbonPos[o + 1] = py - sy * w;
      ribbonPos[o + 2] = pz - sz * w;
      ribbonPos[o + 3] = px + sx * w;
      ribbonPos[o + 4] = py + sy * w;
      ribbonPos[o + 5] = pz + sz * w;
    }
  }

  orrerySpecs.forEach((spec, idx) => {
    // Real-time 3D Volumetric Tapered Helical Corkscrew Ribbon streaming behind each orbiting planet
    const trailSegs = 128;
    const trailPosArray = new Float32Array((trailSegs + 1) * 3);
    const ribbonPosArray = new Float32Array((trailSegs + 1) * 2 * 3);
    const ribbonUvArray = new Float32Array((trailSegs + 1) * 2 * 2);
    const ribbonIndices = new Uint16Array(trailSegs * 6);
    for (let i = 0; i <= trailSegs; i++) {
      const f = i / trailSegs;
      ribbonUvArray[i * 4] = f;
      ribbonUvArray[i * 4 + 1] = 0;
      ribbonUvArray[i * 4 + 2] = f;
      ribbonUvArray[i * 4 + 3] = 1;
      if (i < trailSegs) {
        const a = i * 2;
        const idxOff = i * 6;
        ribbonIndices[idxOff] = a;
        ribbonIndices[idxOff + 1] = a + 1;
        ribbonIndices[idxOff + 2] = a + 2;
        ribbonIndices[idxOff + 3] = a + 1;
        ribbonIndices[idxOff + 4] = a + 3;
        ribbonIndices[idxOff + 5] = a + 2;
      }
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPosArray, 3));
    trailGeo.setAttribute('uv', new THREE.BufferAttribute(ribbonUvArray, 2));
    trailGeo.setIndex(new THREE.BufferAttribute(ribbonIndices, 1));
    const trailMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(spec.trailColor) },
        uOpacity: { value: 1 },
        uBaseAlpha: { value: spec.isEarth ? 0.96 : 0.78 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uBaseAlpha;
        varying vec2 vUv;
        void main() {
          float p = vUv.x;
          float across = abs(vUv.y - 0.5) * 2.0;
          // Crisp luminous filament core + silky soft plasma wake halo
          float core = exp(-across * across * 16.0);
          float halo = exp(-across * across * 3.2) * 0.45;
          float headGlow = exp(-p * 9.5) * 0.78;
          // Kinetic velocity pulses flowing backward from each planet along its corkscrew wake
          float wave = 0.72 + 0.28 * sin(p * 30.0 - uTime * 8.6);
          float tailFade = pow(1.0 - p, 1.32) * smoothstep(0.0, 0.012, p);
          vec3 col = mix(uColor, vec3(1.0, 0.97, 0.90), clamp(core * 0.45 + headGlow * 0.65, 0.0, 1.0));
          float alpha = (core + halo) * tailFade * wave * uBaseAlpha * uOpacity;
          gl_FragColor = vec4(col * 1.18, clamp(alpha, 0.0, 1.0));
        }
      `,
    });
    const trailMesh = new THREE.Mesh(trailGeo, trailMat);
    trailMesh.frustumCulled = false;
    orreryPlaneGroup.add(trailMesh);
    orreryShaderMats.push(trailMat);

    // High-Detail Multi-Octave 3D FBM Planetary Surface Shader (distinct physics per world!)
    const pMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 1 },
        uColA: { value: new THREE.Color(...spec.colA) },
        uColB: { value: new THREE.Color(...spec.colB) },
        uPlanetType: { value: idx },
        uSeed: { value: idx * 3.17 + 1.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vLocal;
        varying vec3 vViewDir;
        void main() {
          vLocal = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform float uPlanetType;
        uniform float uSeed;
        varying vec3 vNormal;
        varying vec3 vLocal;
        varying vec3 vViewDir;

        float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float noise3(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float n000 = hash3(i);
          float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
          float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
          float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
          float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
          float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
          float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
          float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
          return mix(
            mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
            mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
            f.z
          );
        }
        float fbm3(vec3 p) {
          float v = 0.0, a = 0.52;
          for (int i = 0; i < 4; i++) {
            v += a * noise3(p);
            p = p * 2.08 + vec3(1.7, -1.3, 2.1);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 nPos = normalize(vLocal);
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewDir);
          // Solar lighting radiating cleanly downward from the blazing Sun at the top!
          vec3 L = normalize(vec3(0.24, 0.90, 0.36));
          float ndl = max(dot(N, L), 0.0);
          float term = smoothstep(-0.08, 0.22, dot(N, L));
          float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);

          vec3 albedo = uColA;
          vec3 rimCol = uColA;
          float rimStr = 0.42;
          float spec = 0.0;
          vec3 emissive = vec3(0.0);

          if (uPlanetType < 0.5) {
            // Mercury: high-contrast cratered basalt
            float c1 = fbm3(nPos * 5.2 + vec3(uSeed));
            float craters = smoothstep(0.32, 0.68, noise3(nPos * 16.0));
            albedo = mix(vec3(0.24, 0.22, 0.22), vec3(0.68, 0.64, 0.60), c1 * 0.72 + craters * 0.28);
            rimStr = 0.14;
          } else if (uPlanetType < 1.5) {
            // Venus: thick swirling sulfur-gold cloud bands
            float w = fbm3(nPos * 3.4 + vec3(uTime * 0.05, 0.0, 0.0));
            float bands = fbm3(vec3(nPos.x * 2.5, nPos.y * 8.5 + w * 2.2, nPos.z * 2.5));
            albedo = mix(vec3(0.62, 0.40, 0.18), vec3(0.98, 0.85, 0.56), bands);
            rimCol = vec3(1.0, 0.84, 0.48);
            rimStr = 0.62;
          } else if (uPlanetType < 2.5) {
            // Earth: 3D FBM continents + deep ocean specular + swirling cloud deck + night city lights + Rayleigh halo
            float land = fbm3(nPos * 3.1 + vec3(1.8, -0.7, 2.3));
            float detail = fbm3(nPos * 7.8 + vec3(0.5));
            float isLand = smoothstep(0.50, 0.56, land);
            vec3 ocean = mix(vec3(0.02, 0.09, 0.26), vec3(0.05, 0.24, 0.52), detail);
            vec3 continent = mix(vec3(0.11, 0.36, 0.18), vec3(0.62, 0.54, 0.36), smoothstep(0.42, 0.78, detail));
            float polar = smoothstep(0.76, 0.90, abs(nPos.y) + (detail - 0.5) * 0.14);
            vec3 surface = mix(mix(ocean, continent, isLand), vec3(0.92, 0.96, 1.0), polar);
            float clouds = smoothstep(0.49, 0.78, fbm3(nPos * 4.4 + vec3(uTime * 0.06, 0.2, -uTime * 0.04)));
            albedo = mix(surface, vec3(0.96, 0.98, 1.0), clouds * 0.84);
            // Ocean sun specular glint
            vec3 H = normalize(L + V);
            spec = pow(max(dot(N, H), 0.0), 28.0) * (1.0 - isLand) * (1.0 - clouds) * 0.65;
            // Warm glowing night-side city constellations
            float nightMask = smoothstep(0.18, -0.18, dot(N, L));
            float cities = pow(noise3(nPos * 20.0), 5.0) * isLand * (1.0 - polar) * nightMask;
            emissive = vec3(1.0, 0.68, 0.28) * cities * 3.2;
            rimCol = vec3(0.28, 0.68, 1.0);
            rimStr = 0.95;
          } else if (uPlanetType < 3.5) {
            // Mars: dusty canyons + dark basalt plains + crisp white polar cap
            float rock = fbm3(nPos * 4.5 + vec3(3.1, -1.2, 0.8));
            float canyon = fbm3(nPos * 10.0);
            albedo = mix(vec3(0.42, 0.15, 0.09), vec3(0.90, 0.42, 0.22), rock * 0.75 + canyon * 0.25);
            float iceCap = smoothstep(0.82, 0.92, abs(nPos.y) + (rock - 0.5) * 0.08);
            albedo = mix(albedo, vec3(0.95, 0.92, 0.88), iceCap);
            rimCol = vec3(0.96, 0.50, 0.30);
            rimStr = 0.45;
          } else if (uPlanetType < 4.5) {
            // Jupiter: crisp turbulent zonal bands + swirling eddies + Great Red Spot
            float eddy = fbm3(vec3(nPos.x * 4.5, nPos.y * 12.0, nPos.z * 4.5));
            float yBand = nPos.y * 14.0 + (eddy - 0.5) * 2.2;
            float b1 = sin(yBand) * 0.5 + 0.5;
            float b2 = cos(yBand * 2.3 + eddy * 3.0) * 0.5 + 0.5;
            vec3 cream = vec3(0.94, 0.86, 0.74);
            vec3 ochre = vec3(0.76, 0.50, 0.32);
            vec3 rust = vec3(0.52, 0.26, 0.18);
            albedo = mix(ochre, cream, b1);
            albedo = mix(albedo, rust, smoothstep(0.55, 0.90, b2) * 0.62);
            // Great Red Spot
            vec3 spotCenter = normalize(vec3(0.42, -0.28, 0.86));
            float spotD = length((nPos - spotCenter) * vec3(1.0, 2.2, 1.0));
            float spotMask = smoothstep(0.24, 0.06, spotD);
            albedo = mix(albedo, vec3(0.84, 0.28, 0.16), spotMask * 0.88);
            rimCol = vec3(0.95, 0.78, 0.56);
            rimStr = 0.48;
          } else {
            // Saturn: refined golden-cream silk bands
            float haze = fbm3(vec3(nPos.x * 3.0, nPos.y * 10.0, nPos.z * 3.0));
            float band = sin(nPos.y * 16.0 + haze * 1.4) * 0.5 + 0.5;
            albedo = mix(vec3(0.68, 0.56, 0.36), vec3(0.96, 0.89, 0.70), band * 0.72 + haze * 0.28);
            rimCol = vec3(0.96, 0.86, 0.64);
            rimStr = 0.45;
          }

          vec3 col = albedo * (0.08 + ndl * 1.08 * term) + vec3(1.0, 0.94, 0.84) * spec + emissive;
          col += rimCol * fresnel * (0.18 + 0.82 * term) * rimStr;
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });
    orreryShaderMats.push(pMat);

    const pivot = new THREE.Group();
    const pMesh = new THREE.Mesh(sharedOrbSphere, pMat);
    pMesh.scale.setScalar(spec.size);
    pivot.add(pMesh);

    if (spec.isEarth) {
      const lockMat = new THREE.MeshBasicMaterial({
        color: 0xff3b3b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const lockRing = new THREE.Mesh(new THREE.RingGeometry(spec.size * 1.45, spec.size * 1.62, 48), lockMat);
      lockRing.rotation.x = Math.PI * 0.5;
      pivot.add(lockRing);
      orreryFadeMats.push({ mat: lockMat, baseOp: 0.88 });

      // Cratered FBM Lunar Shader (replaces flat white circle!)
      const moonMat = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { uOpacity: { value: 1 } },
        vertexShader: /* glsl */ `
          varying vec3 vNormal;
          varying vec3 vLocal;
          void main() {
            vLocal = position;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          varying vec3 vNormal;
          varying vec3 vLocal;
          float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float noise3(vec3 p) {
            vec3 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float n000 = hash3(i);
            float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
            float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
            float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
            float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
            float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
            float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
            float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
            return mix(
              mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
              mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
              f.z
            );
          }
          void main() {
            vec3 p = normalize(vLocal);
            float maria = noise3(p * 3.8) * 0.65 + noise3(p * 11.0) * 0.35;
            float ndl = max(dot(normalize(vNormal), normalize(vec3(0.24, 0.90, 0.36))), 0.0);
            vec3 col = mix(vec3(0.32, 0.31, 0.30), vec3(0.84, 0.82, 0.78), smoothstep(0.28, 0.78, maria));
            gl_FragColor = vec4(col * (0.08 + ndl * 1.12), uOpacity);
          }
        `,
      });
      const moon = new THREE.Mesh(sharedOrbSphere, moonMat);
      moon.scale.setScalar(0.14);
      moon.position.set(0.95, 0.25, 0.2);
      pivot.add(moon);
      orreryShaderMats.push(moonMat);
      spec._moon = moon;
    }

    if (spec.hasRing) {
      const satRingMat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        uniforms: { uOpacity: { value: 0.82 } },
        vertexShader: /* glsl */ `
          varying vec2 vPos;
          void main() {
            vPos = position.xy;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          varying vec2 vPos;
          void main() {
            float r = length(vPos);
            float t = clamp((r - 0.80) / 0.62, 0.0, 1.0);
            float bands = 0.62 + 0.38 * sin(t * 42.0);
            float cassini = smoothstep(0.03, 0.07, abs(t - 0.64));
            vec3 col = mix(vec3(0.76, 0.66, 0.48), vec3(0.95, 0.88, 0.72), bands);
            gl_FragColor = vec4(col, (0.35 + bands * 0.52) * cassini * uOpacity);
          }
        `,
      });
      const satRing = new THREE.Mesh(new THREE.RingGeometry(spec.size * 1.38, spec.size * 2.45, 56), satRingMat);
      satRing.rotation.x = Math.PI * 0.5 - 0.74;
      satRing.rotation.y = 0.22;
      pivot.add(satRing);
      orreryShaderMats.push(satRingMat);
    }

    orreryPlaneGroup.add(pivot);
    orreryPlanets.push({ pivot, mesh: pMesh, spec, trailGeo, trailPosArray, ribbonPosArray, trailSegs });
  });

  // ── 4. STAGE 4 (STRATOSPHERE): TERRAN AURORA HORIZON + 7-PART RELAY SPIRE ──
  const stratGroup = new THREE.Group();
  stratGroup.visible = false;
  scene.add(stratGroup);
  const stratFadeMats = [];

  // Giant curved Earth limb along the lower portrait frame (seamless 3D noise — zero UV pole pinch!)
  const limbMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uReentry: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalDir;
      void main() {
        vLocalDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uReentry;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalDir;

      float hash3(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash3(i);
        float n100 = hash3(i + vec3(1,0,0));
        float n010 = hash3(i + vec3(0,1,0));
        float n110 = hash3(i + vec3(1,1,0));
        float n001 = hash3(i + vec3(0,0,1));
        float n101 = hash3(i + vec3(1,0,1));
        float n011 = hash3(i + vec3(0,1,1));
        float n111 = hash3(i + vec3(1,1,1));
        return mix(
          mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
          mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
          f.z
        );
      }

      float fbm3(vec3 p) {
        float v = 0.0, a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.08 + vec3(1.7, -1.3, 2.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(vec3(0.54, 0.74, 0.40));
        float ndl = max(dot(N, L), 0.0);
        float term = smoothstep(-0.10, 0.24, dot(N, L));
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

        // Seamless 4-octave 3D planetary coordinates — zero pole pinching & crisp orbital coastlines!
        vec3 p3 = normalize(vLocalDir) * 6.2;
        float land = fbm3(p3 * 0.92 + vec3(1.4, -0.8, 2.2));
        float biome = fbm3(p3 * 2.6 - vec3(2.1, 1.3, 0.7));
        float isLand = smoothstep(0.50, 0.56, land);

        // Domain-warped cyclonic cloud deck + subtle offset shadow
        vec3 cPos = p3 * 1.35 + vec3(uTime * 0.045, 0.0, -uTime * 0.025);
        float cWarp = fbm3(cPos * 0.85);
        float clouds = smoothstep(0.47, 0.82, fbm3(cPos + vec3(cWarp * 1.5, -cWarp * 1.1, cWarp * 1.2)));
        float cloudShadow = smoothstep(0.50, 0.82, fbm3(cPos - L * 0.14 + vec3(cWarp * 1.5)));

        // Fine warm amber city networks along night-side continents
        float nightMask = smoothstep(0.22, -0.14, dot(N, L));
        float cityClusters = fbm3(p3 * 4.8);
        float citySpark = pow(noise3(p3 * 26.0), 4.6) * smoothstep(0.42, 0.72, cityClusters) * isLand * nightMask;

        vec3 ocean = mix(vec3(0.012, 0.042, 0.135), vec3(0.028, 0.11, 0.28), biome);
        vec3 continent = mix(vec3(0.042, 0.095, 0.072), vec3(0.16, 0.14, 0.10), smoothstep(0.45, 0.82, biome));
        vec3 ground = mix(ocean, continent, isLand) * (1.0 - cloudShadow * 0.42);

        // Subtle solar ocean glint near horizon
        vec3 H = normalize(L + V);
        float oceanSpec = pow(max(dot(N, H), 0.0), 32.0) * (1.0 - isLand) * (1.0 - clouds) * 0.48 * term;

        vec3 litGround = ground * (0.08 + ndl * 0.96 * term) + vec3(0.86, 0.94, 1.0) * oceanSpec;
        vec3 cloudCol = vec3(0.78, 0.88, 0.98) * clouds * (0.08 + ndl * 0.98 * term);
        vec3 cityGlow = vec3(1.0, 0.66, 0.28) * citySpark * 5.2 * (1.0 - clouds * 0.65);
        vec3 rayleigh = mix(vec3(0.22, 0.68, 1.0), vec3(0.98, 0.26, 0.30), uReentry * 0.62)
                      * fresnel * (1.55 + uReentry * 0.95) * (0.28 + 0.72 * term);

        vec3 col = mix(litGround, cloudCol, clouds * 0.86) + cityGlow + rayleigh;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
  const earthLimb = new THREE.Mesh(new THREE.SphereGeometry(9.0, 64, 48), limbMat);
  earthLimb.position.set(0, -11.9, -1.6);
  stratGroup.add(earthLimb);

  // Volumetric Aurora Borealis Curtain rising visibly ABOVE Earth's glowing horizon limb
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float x = vUv.x * 2.0 - 1.0;
        // Follow gentle planetary curvature across the lower screen
        float curveY = vUv.y + x * x * 0.28;
        float wave1 = sin(x * 8.5 + uTime * 0.95 + sin(x * 3.0 - uTime * 0.4) * 1.4) * 0.5 + 0.5;
        float wave2 = cos(x * 16.0 - uTime * 1.35 + curveY * 3.2) * 0.5 + 0.5;
        float curtain = pow(wave1 * 0.62 + wave2 * 0.38, 1.85);
        float verticalEnv = smoothstep(0.08, 0.32, curveY) * smoothstep(1.05, 0.28, curveY);
        float horizEnv = smoothstep(1.0, 0.12, abs(x));
        vec3 col = mix(vec3(0.16, 0.84, 0.96), vec3(0.96, 0.20, 0.28), smoothstep(0.28, 0.82, curveY));
        float a = curtain * verticalEnv * horizEnv * 0.72 * uOpacity;
        gl_FragColor = vec4(col * 1.35, a);
      }
    `,
  });
  const auroraSheet = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 4.4, 1, 1), auroraMat);
  auroraSheet.position.set(0, -1.65, -2.2);
  stratGroup.add(auroraSheet);

  // 11-Part Composite Orbital Signal Relay Spire — built lazily after Stage 1 paints (or immediately when entering Stage 4)
  let relaySpire = null;
  let roomEnvLoading = false;

  function loadRoomEnvAsync() {
    if (envTex || roomEnvLoading || disposed) return;
    roomEnvLoading = true;
    import('three/addons/environments/RoomEnvironment.js')
      .then(({ RoomEnvironment }) => {
        if (disposed || contextLost || envTex) return;
        const pmrem = new THREE.PMREMGenerator(renderer);
        envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
        if (relaySpire?.group) {
          relaySpire.group.traverse((obj) => {
            if (obj.isMesh && obj.material && 'envMap' in obj.material && !obj.material.envMap) {
              obj.material.envMap = envTex;
              obj.material.needsUpdate = true;
            }
          });
        }
      })
      .catch(() => {});
  }

  function ensureRelaySpireBuilt() {
    if (relaySpire) return relaySpire;
    if (!envTex) loadRoomEnvAsync();
    relaySpire = buildOrbitalRelaySpire(envTex, maxAniso);
    relaySpire.group.position.set(0.05, 0.95, 1.1);
    relaySpire.group.scale.setScalar(0.56);
    stratGroup.add(relaySpire.group);
    stratFadeMats.push(...relaySpire.fadeMats);
    return relaySpire;
  }

  // ── 5. IONOSPHERE CLOUD-BREACH SHADER (SEAMLESS HANDOFF TO HERO) ───
  const breachGroup = new THREE.Group();
  breachGroup.visible = false;
  const breachMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p);
        float mist = noise(vUv * 5.0 + vec2(0.0, uTime * 1.8)) * 0.65
                   + noise(vUv * 11.0 - vec2(uTime * 0.7, uTime * 2.4)) * 0.35;
        vec3 col = mix(vec3(0.08, 0.14, 0.28), vec3(0.88, 0.94, 1.0), mist * 0.7 + smoothstep(0.65, 0.0, r) * 0.45);
        col += vec3(0.95, 0.24, 0.26) * smoothstep(0.55, 0.1, r) * 0.25;
        float alpha = clamp(uIntensity * (0.48 + mist * 0.55), 0.0, 0.94);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const breachQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), breachMat);
  breachQuad.frustumCulled = false;
  breachQuad.renderOrder = 99;
  breachGroup.add(breachQuad);
  scene.add(breachGroup);

  let progress = 0;
  let elapsed = 0;
  let ptrX = 0;
  let ptrY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;
  let smoothRoll = 0;
  let lastStageInfo = evaluateMobileCosmicStage(0);

  let swDrawPending = false;
  let swTimerId = 0;
  let lastSwDrawAt = 0;
  let lastBufferW = 0;
  let lastBufferH = 0;

  function ensureCanvasSize(force = false) {
    const rect = canvasEl.getBoundingClientRect();
    const parent = canvasEl.parentElement;
    const w = Math.round(rect.width || (parent ? parent.clientWidth : 0));
    const h = Math.round(rect.height || (parent ? parent.clientHeight : 0));
    if (w < 2 || h < 2) return false;

    const targetDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.25);
    const targetBufW = Math.round(w * targetDpr);
    const targetBufH = Math.round(h * targetDpr);

    if (
      !force &&
      lastBufferW === targetBufW &&
      lastBufferH === targetBufH &&
      canvasEl.width === targetBufW &&
      canvasEl.height === targetBufH
    ) {
      return true;
    }

    lastBufferW = targetBufW;
    lastBufferH = targetBufH;
    renderer.setPixelRatio(targetDpr);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setPixelRatio(targetDpr);
      composer.setSize(w, h);
    }
    if (bloomPass) {
      bloomPass.setSize(w, h);
    }
    starMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    dustCloudMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    return true;
  }

  let contextLost = false;
  let hasAppliedInitialState = false;

  function renderFrame() {
    if (contextLost || renderer.getContext()?.isContextLost?.()) return;
    if (!hasAppliedInitialState) {
      hasAppliedInitialState = true;
      applySceneState(0.016, true);
    }
    if (composer && !isSoftwareGl) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  function resize() {
    if (ensureCanvasSize(true)) {
      renderFrame();
    }
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (ensureCanvasSize(false)) renderFrame();
    });
    if (canvasEl.parentElement) resizeObserver.observe(canvasEl.parentElement);
    resizeObserver.observe(canvasEl);
  }

  ensureCanvasSize(true);
  window.addEventListener('resize', resize, { passive: true });
  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
  };
  const onContextRestored = () => {
    contextLost = false;
    if (ensureCanvasSize(true)) {
      applySceneState(0.016, true);
      renderFrame();
    }
  };
  canvasEl.addEventListener('webglcontextlost', onContextLost);
  canvasEl.addEventListener('webglcontextrestored', onContextRestored);

  function applySceneState(dt, snapCamera = false) {
    elapsed += dt;
    const info = evaluateMobileCosmicStage(progress);
    lastStageInfo = info;

    const ptrSmooth = snapCamera ? 1 : 1 - Math.exp(-5 * dt);
    smoothPtrX += (ptrX - smoothPtrX) * ptrSmooth;
    smoothPtrY += (ptrY - smoothPtrY) * ptrSmooth;

    // 0. Deep-Space Nebula Sky-Dome, Milky Way Dust Band & Starfield
    nebulaDomeMat.uniforms.uTime.value = elapsed;
    nebulaDomeMat.uniforms.uWarmth.value = info.orreryOpacity || 0;
    nebulaDome.rotation.y = elapsed * 0.008 + smoothPtrX * 0.05;
    milkyWayDust.rotation.y = elapsed * 0.011 + smoothPtrX * 0.07;
    milkyWayDust.position.y = -(progress - 0.5) * 6.5;
    starMat.uniforms.uTime.value = elapsed;
    starField.rotation.y = elapsed * 0.014 + smoothPtrX * 0.06;

    // 1. Zenith Polar Spire
    const zenOp = info.zenithOpacity;
    zenithGroup.visible = zenOp > 0.01;
    if (zenithGroup.visible) {
      zenithNebulaMat.uniforms.uTime.value = elapsed;
      zenithNebulaMat.uniforms.uOpacity.value = zenOp;
      lensingRingMat.uniforms.uTime.value = elapsed;
      lensingRingMat.uniforms.uOpacity.value = zenOp;
      pulsarDiskMat.uniforms.uTime.value = elapsed;
      pulsarDiskMat.uniforms.uOpacity.value = zenOp;
      jetMat.uniforms.uTime.value = elapsed;
      jetMat.uniforms.uOpacity.value = zenOp;
      zenithFadeMats.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * zenOp;
      });
      zenithRings.forEach((r) => {
        r.mesh.rotation.z += dt * r.speed;
      });
      const eAttr = emberGeo.attributes.position;
      for (let i = 0; i < emberCount; i++) {
        const s = emberSeeds[i];
        const a = s.ang + elapsed * s.speed;
        eAttr.setXYZ(i, Math.cos(a) * s.rad, s.yOff + Math.sin(a * 2.0) * 0.08, Math.sin(a) * s.rad);
      }
      eAttr.needsUpdate = true;
      zenithGroup.rotation.y = smoothPtrX * 0.14 + Math.sin(elapsed * 0.28) * 0.06;
    }

    // 2. Logarithmic Vertical Signal Shaft
    const casOp = info.cascadeIntensity;
    cascadeGroup.visible = casOp > 0.015;
    if (cascadeGroup.visible) {
      filamentMat.opacity = casOp * 0.88;
      const stretch = 1.4 + casOp * 4.2;
      for (let i = 0; i < filamentCount; i++) {
        const s = filamentSeeds[i];
        s.y += s.speed * dt * (0.65 + casOp * 2.2);
        if (s.y > 24) s.y = -28;
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, s.len * stretch, 1);
        _dummy.updateMatrix();
        filamentMesh.setMatrixAt(i, _dummy.matrix);
      }
      filamentMesh.instanceMatrix.needsUpdate = true;

      cascadeGates.forEach((g) => {
        const phase = (elapsed * 0.52 + progress * 8.5 + g.offset) % 1;
        const y = -22 + phase * 34;
        const sc = 0.55 + Math.pow(phase, 1.7) * 2.1;
        g.mesh.position.set(0, y, -1.5);
        g.mesh.scale.setScalar(sc);
        g.mesh.rotation.y = elapsed * (g.isCrimson ? 0.45 : -0.3) + g.offset * Math.PI;
        g.mat.opacity = Math.sin(phase * Math.PI) * casOp * (g.isCrimson ? 0.68 : 0.34);
      });
    }

    // 3. Helical Solar Vortex (Sun surging upward + unified tilted ecliptic plane spiraling in its gravitational wake)
    const orrOp = info.orreryOpacity;
    orreryGroup.visible = orrOp > 0.01;
    if (orreryGroup.visible) {
      orrerySunMat.uniforms.uTime.value = elapsed;
      orrerySunMat.uniforms.uOpacity.value = orrOp;
      mobSunCoronaMat.uniforms.uTime.value = elapsed;
      mobSunCoronaMat.uniforms.uOpacity.value = orrOp;
      mobWakeMat.uniforms.uTime.value = elapsed;
      mobWakeMat.uniforms.uOpacity.value = orrOp;
      orreryShaderMats.forEach((m) => {
        if (m.uniforms.uTime) m.uniforms.uTime.value = elapsed;
        if (m.uniforms.uOpacity) m.uniforms.uOpacity.value = orrOp;
      });
      orreryFadeMats.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * orrOp;
      });
      orreryGroup.rotation.y = smoothPtrX * 0.14;
      mobAsteroidBelt.rotation.y = elapsed * 0.16;
      mobAstDustPoints.rotation.y = elapsed * 0.16;

      // Stream interstellar starlight dust & subtle parallax streaks briskly downward (-Y)
      const dAttr = mobDriftGeo.attributes.position;
      for (let i = 0; i < mobDriftCount; i++) {
        const s = mobDriftSeeds[i];
        s.y -= s.speed * dt;
        if (s.y < -10.5) s.y += 19.5;
        dAttr.setXYZ(i, s.x, s.y, s.z);
      }
      dAttr.needsUpdate = true;

      for (let i = 0; i < mobWindCount; i++) {
        const w = mobWindSeeds[i];
        w.y -= w.speed * dt;
        if (w.y < -10.5) w.y += 19.5;
        _dummy.position.set(w.x, w.y, w.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, w.len, 1);
        _dummy.updateMatrix();
        mobWindMesh.setMatrixAt(i, _dummy.matrix);
      }
      mobWindMesh.instanceMatrix.needsUpdate = true;

      const mobDriftSpeed = 2.85;
      const mobTrailDuration = 5.6;
      // Camera coordinates converted into orreryPlaneGroup local space for perfect billboard ribbon alignment
      const camLocalX = camera.position.x;
      const camLocalY = camera.position.y - (orreryGroup.position.y + SUN_APEX_Y);
      const camLocalZ = camera.position.z;
      orreryPlanets.forEach(({ pivot, mesh, spec, trailGeo, trailPosArray, ribbonPosArray, trailSegs }) => {
        const angularSpeed = spec.speed * 0.88;
        const a = spec.angle + elapsed * angularSpeed;
        computeHelicalBodyPosition({
          frame: mobHelixFrame,
          orbitRadius: spec.orbitR,
          angle: a,
          wakeLag: spec.wakeLag,
          out: _mobHelixPos,
        });
        pivot.position.set(_mobHelixPos[0], _mobHelixPos[1], _mobHelixPos[2]);
        mesh.rotation.y += dt * 0.5;

        fillHelicalTrailBuffer({
          frame: mobHelixFrame,
          orbitRadius: spec.orbitR,
          currentAngle: a,
          angularSpeed,
          driftSpeed: mobDriftSpeed,
          trailDuration: mobTrailDuration,
          segments: trailSegs,
          wakeLag: spec.wakeLag,
          outPositions: trailPosArray,
        });
        updateHelicalRibbon(
          trailPosArray,
          ribbonPosArray,
          trailSegs,
          spec.trailW || 0.06,
          0.014,
          camLocalX,
          camLocalY,
          camLocalZ
        );
        trailGeo.attributes.position.needsUpdate = true;

        if (spec._moon) {
          const ma = elapsed * 1.4;
          spec._moon.position.set(Math.cos(ma) * 0.72, 0.16, Math.sin(ma) * 0.72);
        }
      });
    }

    // 4. Stratosphere Aurora Horizon + 7-Part Composite Relay Spire
    const stratOp = info.stratosphereOpacity;
    const reentryOp = info.reentryIntensity || 0;
    stratGroup.visible = stratOp > 0.01;
    if (stratGroup.visible) {
      const spire = ensureRelaySpireBuilt();
      limbMat.uniforms.uTime.value = elapsed;
      limbMat.uniforms.uOpacity.value = stratOp;
      limbMat.uniforms.uReentry.value = reentryOp;
      auroraMat.uniforms.uTime.value = elapsed;
      auroraMat.uniforms.uOpacity.value = stratOp * (1 + reentryOp * 0.55);
      stratFadeMats.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * stratOp;
      });
      spire.update(elapsed, stratOp);
      // Relay rises gently out of frame as we plunge downward into the aurora clouds
      const plungeLift = Math.max(0, (progress - 0.85) / 0.15) * 4.5;
      spire.group.position.y = 0.95 + Math.sin(elapsed * 0.9) * 0.12 + plungeLift;
      earthLimb.rotation.y = elapsed * 0.04;
    }

    // Dynamic post-processing focus for the orbital satellite & stratosphere
    if (bloomPass) {
      bloomPass.strength = 0.34 + stratOp * 0.18;
      bloomPass.threshold = 0.78 - stratOp * 0.08;
    }
    if (opticalPostPass) {
      opticalPostPass.uniforms.uTime.value = elapsed;
      opticalPostPass.uniforms.uSatFocus.value = stratOp;
    }

    // 5. Ionosphere Cloud-Breach Veil
    breachGroup.visible = reentryOp > 0.01;
    if (breachGroup.visible) {
      breachMat.uniforms.uTime.value = elapsed;
      breachMat.uniforms.uIntensity.value = reentryOp;
    }

    // 6. Smooth Exponentially Damped Camera Choreography
    const [tx, ty, tz] = info.cameraPos;
    const [lx, ly, lz] = info.cameraLookAt;
    const parFade = 1 - reentryOp * 0.8;
    // Narrow portrait screens need gentle Z pullback during the Helical Orrery so Saturn & the outer belt stay inside frame
    const portraitBoost = Math.max(0, Math.min(1, (0.88 - camera.aspect) / 0.44));
    const effectiveTz = tz + orrOp * portraitBoost * 7.2;
    _camPos.set(tx + smoothPtrX * 0.85 * parFade, ty + smoothPtrY * 0.55 * parFade, effectiveTz);
    _camLook.set(lx, ly, lz);
    const targetRoll = info.cameraRoll || 0;

    if (snapCamera) {
      camera.position.copy(_camPos);
      _curLook.copy(_camLook);
      smoothRoll = targetRoll;
      camera.fov = info.fov;
      camera.updateProjectionMatrix();
    } else {
      const k = 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(_camPos, k);
      _curLook.lerp(_camLook, k);
      smoothRoll += (targetRoll - smoothRoll) * k;
      if (Math.abs(camera.fov - info.fov) > 0.05) {
        camera.fov += (info.fov - camera.fov) * k;
        camera.updateProjectionMatrix();
      }
    }
    camera.lookAt(_curLook);
    if (Math.abs(smoothRoll) > 0.0002) {
      camera.rotateZ(smoothRoll);
    }
    onStateUpdate(info);
  }

  function renderWithFence() {
    renderFrame();
    if (!isSoftwareGl) return;
    swDrawPending = true;
    lastSwDrawAt = performance.now();
    const gl = renderer.getContext();
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          swTimerId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          swTimerId = window.setTimeout(() => {
            swDrawPending = false;
          }, 80);
        }
      };
      swTimerId = window.setTimeout(poll, 8);
    } else {
      swTimerId = window.setTimeout(() => {
        swDrawPending = false;
      }, 95);
    }
  }

  function setProgress(nextProgress, { immediate = false } = {}) {
    progress = Math.min(1, Math.max(0, Number.isFinite(nextProgress) ? nextProgress : 0));
    if (immediate) {
      applySceneState(0.016, true);
      renderFrame();
    }
  }

  function setPointer(nx, ny) {
    ptrX = Math.max(-1, Math.min(1, nx));
    ptrY = Math.max(-1, Math.min(1, ny));
  }

  function renderTick(dt) {
    if (document.hidden) return;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

    ensureCanvasSize(false);
    applySceneState(dt, false);

    if (isSoftwareGl) {
      if (swDrawPending || performance.now() - lastSwDrawAt < 90) return;
      renderWithFence();
    } else {
      renderFrame();
    }
  }

  function renderImmediate() {
    ensureCanvasSize(false);
    applySceneState(0.016, true);
    renderFrame();
  }

  let idleSpireTimer = 0;
  let disposed = false;

  function dispose() {
    disposed = true;
    window.removeEventListener('resize', resize);
    canvasEl.removeEventListener('webglcontextlost', onContextLost);
    canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
    resizeObserver?.disconnect();
    clearTimeout(swTimerId);
    clearTimeout(idleSpireTimer);
    envTex?.dispose();
    photonHaloTex.dispose();
    sunHaloTex.dispose();
    mobDriftTex.dispose();
    relaySpire?.textures?.forEach((t) => t.dispose());
    composer?.dispose();
    renderer.dispose();
  }

  const sizedNow = ensureCanvasSize(true);
  applySceneState(0.016, true);
  if (sizedNow) {
    renderFrame();
  }

  // Upgrade hardware GPUs to selective bloom + telephoto post-FX right after Stage 1's initial paint
  initPostProcessingAsync();

  // Hydrate Stage 4 Relay Spire PBR textures quietly in idle time after Stage 1 paints
  idleSpireTimer = window.setTimeout(() => {
    if (disposed) return;
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => !disposed && ensureRelaySpireBuilt(), { timeout: 1800 });
    } else {
      ensureRelaySpireBuilt();
    }
  }, 650);

  return {
    setProgress,
    getProgress: () => progress,
    getStageInfo: () => lastStageInfo,
    setPointer,
    renderTick,
    renderImmediate,
    resize,
    dispose,
    isContextLost: () => contextLost || Boolean(renderer.getContext()?.isContextLost?.()),
    isActive: () => true,
  };
}
