import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CYGNUS_STARS,
  CYGNUS_EDGES,
  evaluateCosmicStage,
} from '/cosmic-voyage-logic.js?v=12';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — HIGH-FIDELITY 3D POWERS-OF-TEN COSMIC DESCENT ENGINE
   Cygnus Constellation -> Interstellar Warp -> Sol System -> Realistic Earth
   Works identically on hardware GPUs and software WebGL (SwiftShader)
═══════════════════════════════════════════════════════════════════════ */

function detectSoftwareWebGL() {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(gpu);
  } catch {
    return true;
  }
}

// Deterministic hash & 2D smooth value noise for procedural planetary textures
function hash2(x, y, seed = 13.7) {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2(x, y, seed = 13.7) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x, y, octaves = 5, seed = 13.7) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += noise2(x * freq, y * freq, seed + i * 19.3) * amp;
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return val / norm;
}

function createRadialGlowTexture(innerRgba, midRgba, outerRgba = 'rgba(0,0,0,0)', size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.32, midRgba);
  g.addColorStop(1, outerRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarFlareTexture(tint = '#ffffff', size = 384, maxAniso = 4) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;

  // Razor-crisp intense stellar airy-disk core + smooth exponential chromatic aura
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.7);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.055, '#ffffff');
  g.addColorStop(0.14, tint);
  g.addColorStop(0.32, 'rgba(255,255,255,0.09)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Crisp 6-point optical diffraction spikes (astrograph / JWST HD fidelity)
  ctx.save();
  ctx.translate(mid, mid);
  ctx.globalCompositeOperation = 'lighter';
  const angles = [0, Math.PI / 2, Math.PI / 6, -Math.PI / 6];
  angles.forEach((ang, idx) => {
    ctx.save();
    ctx.rotate(ang);
    const len = idx < 2 ? mid * 0.98 : mid * 0.62;
    const thick = idx < 2 ? Math.max(1.8, size * 0.0058) : Math.max(1.1, size * 0.0034);
    const op = idx < 2 ? 0.92 : 0.48;
    const grad = ctx.createLinearGradient(-len, 0, len, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.28, `rgba(255,255,255,${op * 0.24})`);
    grad.addColorStop(0.46, `rgba(255,255,255,${op * 0.86})`);
    grad.addColorStop(0.5, `rgba(255,255,255,${op})`);
    grad.addColorStop(0.54, `rgba(255,255,255,${op * 0.86})`);
    grad.addColorStop(0.72, `rgba(255,255,255,${op * 0.24})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-len, -thick * 0.5, len * 2, thick);
    ctx.restore();
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// Procedural Domain-Warped Filamentary Deep-Space Nebula Cloud Texture (HD)
function createNebulaCloudTexture(cInner, cMid, cOuter, seed = 21.5, size = 512, maxAniso = 4) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const dist = Math.hypot(nx, ny * 1.12);
      const idx = (y * size + x) * 4;
      if (dist >= 1.0) {
        d[idx + 3] = 0;
        continue;
      }
      const wx = fbm2(nx * 2.2 + 3.0, ny * 2.2 + 1.4, 4, seed);
      const wy = fbm2(ny * 2.2 - 2.1, nx * 2.2 + 4.8, 4, seed + 13.7);
      const base = fbm2((nx + (wx - 0.5) * 0.9) * 3.1 + 5.0, (ny + (wy - 0.5) * 0.9) * 3.1 + 5.0, 5, seed + 31.1);
      // Ridged filaments for authentic Veil / Cygnus H-alpha wisps
      const filament = 1.0 - Math.abs(fbm2(nx * 5.6 + wx * 1.9, ny * 5.6 - wy * 1.9, 5, seed + 71.3) - 0.5) * 2.0;
      const falloff = Math.pow(Math.max(0, 1.0 - dist), 1.9);
      const density = (base * 0.52 + Math.pow(filament, 2.2) * 0.72) * falloff;
      const t1 = Math.min(1, density * 1.95);
      const t2 = Math.min(1, Math.max(0, (density - 0.36) * 2.45));

      const r = cOuter[0] * (1 - t1) + cMid[0] * t1 * (1 - t2) + cInner[0] * t2;
      const g = cOuter[1] * (1 - t1) + cMid[1] * t1 * (1 - t2) + cInner[1] * t2;
      const b = cOuter[2] * (1 - t1) + cMid[2] * t1 * (1 - t2) + cInner[2] * t2;

      d[idx] = Math.min(255, Math.round(r));
      d[idx + 1] = Math.min(255, Math.round(g));
      d[idx + 2] = Math.min(255, Math.round(b));
      d[idx + 3] = Math.min(255, Math.round(Math.max(0, (density - 0.08) * 1.48) * 255));
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// Procedural Banded / Cratered Planet Texture Generator
function createPlanetTexture(preset, maxAniso) {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (v - 0.5) * Math.PI;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const n1 = fbm2(u * 8, v * 5, 4, preset.seed);
      const n2 = fbm2(u * 18 + n1 * 1.4, v * 12, 3, preset.seed + 7);
      let r = 128;
      let g = 128;
      let b = 128;

      if (preset.type === 'gas') {
        const band = Math.sin(v * Math.PI * preset.bands + n1 * 2.6) * 0.5 + 0.5;
        const mixT = Math.min(1, Math.max(0, band * 0.72 + n2 * 0.28));
        r = preset.c1[0] + (preset.c2[0] - preset.c1[0]) * mixT;
        g = preset.c1[1] + (preset.c2[1] - preset.c1[1]) * mixT;
        b = preset.c1[2] + (preset.c2[2] - preset.c1[2]) * mixT;
        if (preset.spot) {
          const du = ((u - 0.62 + 1.5) % 1) - 0.5;
          const dv = v - 0.63;
          const spotDist = Math.hypot(du * 11, dv * 22);
          if (spotDist < 1) {
            const k = (1 - spotDist) * 0.75;
            r = r * (1 - k) + 196 * k;
            g = g * (1 - k) + 74 * k;
            b = b * (1 - k) + 48 * k;
          }
        }
      } else {
        const polar = Math.pow(Math.abs(Math.sin(lat)), 5) * (preset.polarIce || 0);
        const cr = n1 * 0.65 + n2 * 0.35;
        r = preset.c1[0] + (preset.c2[0] - preset.c1[0]) * cr;
        g = preset.c1[1] + (preset.c2[1] - preset.c1[1]) * cr;
        b = preset.c1[2] + (preset.c2[2] - preset.c1[2]) * cr;
        if (polar > 0.15) {
          const pk = Math.min(1, polar * 1.4);
          r = r * (1 - pk) + 235 * pk;
          g = g * (1 - pk) + 238 * pk;
          b = b * (1 - pk) + 242 * pk;
        }
      }

      d[idx] = Math.min(255, Math.max(0, Math.round(r)));
      d[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      d[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

// High-Resolution Realistic Procedural Earth Textures (Albedo + Roughness + Bump + Night Lights + Clouds)
function createRealisticEarthTextures(maxAniso, highRes = true) {
  const w = highRes ? 1536 : 1024;
  const h = highRes ? 768 : 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const albedoCtx = albedoCanvas.getContext('2d');
  const albedoImg = albedoCtx.createImageData(w, h);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx.createImageData(w, h);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bumpCtx = bumpCanvas.getContext('2d');
  const bumpImg = bumpCtx.createImageData(w, h);

  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = w;
  nightCanvas.height = h;
  const nightCtx = nightCanvas.getContext('2d');
  const nightImg = nightCtx.createImageData(w, h);

  // Geographic continental lobes (lon in [-180,180], lat in [-90,90]) for unmistakable Earth continents
  const lobes = [
    // North America
    { lon: -104, lat: 44, rx: 32, ry: 20, w: 1.08 },
    { lon: -124, lat: 57, rx: 22, ry: 12, w: 0.88 },
    { lon: -88, lat: 24, rx: 14, ry: 10, w: 0.78 },
    { lon: -42, lat: 72, rx: 16, ry: 9, w: 0.92 }, // Greenland
    // South America
    { lon: -60, lat: -12, rx: 19, ry: 22, w: 1.06 },
    { lon: -66, lat: -36, rx: 10, ry: 18, w: 0.86 },
    // Europe
    { lon: 14, lat: 50, rx: 22, ry: 12, w: 0.96 },
    { lon: 18, lat: 63, rx: 14, ry: 8, w: 0.82 },
    // Africa
    { lon: 18, lat: 14, rx: 24, ry: 18, w: 1.12 },
    { lon: 25, lat: -14, rx: 15, ry: 19, w: 1.02 },
    { lon: 47, lat: -19, rx: 4, ry: 7, w: 0.72 }, // Madagascar
    // Eurasia & Middle East
    { lon: 46, lat: 26, rx: 14, ry: 10, w: 0.88 },
    { lon: 78, lat: 48, rx: 44, ry: 22, w: 1.18 },
    { lon: 104, lat: 30, rx: 24, ry: 15, w: 1.04 },
    { lon: 78, lat: 18, rx: 10, ry: 12, w: 0.86 }, // India
    { lon: 138, lat: 36, rx: 6, ry: 8, w: 0.74 }, // Japan
    { lon: 118, lat: -2, rx: 14, ry: 6, w: 0.65 }, // Maritime SE Asia
    // Australia
    { lon: 134, lat: -25, rx: 19, ry: 12, w: 1.04 },
  ];

  // Metropolitan night-light hubs (dense glowing urban corridors on dark hemisphere)
  const cityHubs = [
    { lon: -75, lat: 40, r: 17 },
    { lon: -88, lat: 34, r: 15 },
    { lon: -118, lat: 35, r: 12 },
    { lon: -99, lat: 20, r: 10 },
    { lon: -46, lat: -22, r: 12 },
    { lon: -58, lat: -34, r: 9 },
    { lon: 5, lat: 49, r: 19 },
    { lon: 14, lat: 44, r: 15 },
    { lon: 36, lat: 55, r: 13 },
    { lon: 31, lat: 30, r: 11 },
    { lon: 4, lat: 7, r: 10 },
    { lon: 28, lat: -26, r: 9 },
    { lon: 77, lat: 23, r: 16 },
    { lon: 116, lat: 34, r: 18 },
    { lon: 138, lat: 36, r: 11 },
    { lon: 150, lat: -33, r: 8 },
  ];

  const aData = albedoImg.data;
  const rData = roughImg.data;
  const bData = bumpImg.data;
  const nData = nightImg.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (0.5 - v) * 180; // +90 North to -90 South
    const absLat = Math.abs(lat);
    const latRad = (lat * Math.PI) / 180;
    const cosLat = Math.cos(latRad);
    const sinLat = Math.sin(latRad);

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const lon = u * 360 - 180;
      const lonRad = u * Math.PI * 2;
      const idx = (y * w + x) * 4;

      // Seamless 3D spherical projection so zero seams or vertical polar streaks ever form
      const sx = cosLat * Math.cos(lonRad);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lonRad);

      // Multi-octave domain-warped FBM for genuinely ragged coastlines & realistic topography
      const warpX = fbm2(sx * 3.2 + sz * 1.4 + 4.1, sy * 3.2 - sx * 0.9 + 2.7, 4, 17.3);
      const warpY = fbm2(sz * 3.2 - sy * 1.3 + 7.5, sx * 3.2 + sy * 1.1 + 5.2, 4, 53.9);
      const f1 = fbm2((sx + warpX * 0.42) * 3.8 + 6.0, (sz + warpY * 0.42) * 3.8 + sy * 2.9, 5, 31.4);
      const f2 = fbm2((sx * 7.8 + warpY * 1.1) + sy * 3.2, (sz * 7.8 - warpX * 1.1) - sy * 2.7, 4, 91.2);
      const f3 = fbm2(sx * 16.5 + sz * 5.2, sy * 16.5 - sx * 4.8, 3, 143.7);
      const micro = noise2((sx + 1.5) * 44, (sz + sy + 2.5) * 44, 57.1);

      // Perturb lon/lat slightly with fractal warp so continental silhouettes look jagged & natural
      const wLon = lon + (warpX - 0.5) * 18 + (f2 - 0.5) * 7;
      const wLat = lat + (warpY - 0.5) * 12 + (f2 - 0.5) * 5;

      let continent = 0;
      for (let i = 0; i < lobes.length; i++) {
        const L = lobes[i];
        let dLon = wLon - L.lon;
        if (dLon > 180) dLon -= 360;
        if (dLon < -180) dLon += 360;
        const dLat = wLat - L.lat;
        const dist2 = (dLon * dLon) / (L.rx * L.rx) + (dLat * dLat) / (L.ry * L.ry);
        if (dist2 < 2.1) {
          continent = Math.max(continent, L.w * Math.exp(-dist2 * 1.25));
        }
      }

      // Antarctica shelf
      if (wLat < -69) {
        continent = Math.max(continent, Math.min(1.18, (-69 - wLat) / 13 + 0.58));
      }

      const elevation = continent + (f1 - 0.5) * 0.52 + (f2 - 0.5) * 0.28 + (f3 - 0.5) * 0.14;
      const isLand = elevation > 0.57;

      let r = 8;
      let g = 26;
      let b = 64;
      let rough = 122; // Crisp ocean sun-glint without washed-out white hotspot
      let bump = 94;
      let nightR = 0;
      let nightG = 0;
      let nightB = 0;

      if (!isLand) {
        // Deep oceanic bathymetry + subtle natural coastal shelf
        const shelf = Math.pow(Math.max(0, Math.min(1, (elevation - 0.47) / 0.10)), 2.0);
        const depth = Math.max(0, Math.min(1, (0.57 - elevation) * 2.6));
        const abyssNoise = (f2 - 0.5) * 6;
        r = 6 + shelf * 12 - depth * 3 + abyssNoise * 0.4;
        g = 24 + shelf * 32 - depth * 10 + abyssNoise * 0.6;
        b = 62 + shelf * 38 - depth * 18 + abyssNoise;

        // Polar sea ice
        if (lat > 78 + (f1 - 0.5) * 7) {
          r = 216;
          g = 228;
          b = 238;
          rough = 205;
        }
      } else {
        const landH = Math.min(1, (elevation - 0.57) * 2.2);
        rough = 224 + Math.round(micro * 22); // Crisp matte terrain
        const ridge = Math.abs(f3 - 0.5) * 2.0;
        bump = Math.min(255, Math.round(128 + landH * 92 + (1 - ridge) * 44));

        // Realistic biome gradients: equatorial rainforest, temperate olive, Sahara/Arabia/Outback arid sand
        const aridity =
          Math.exp(-Math.pow((absLat - 24) / 11, 2)) * (0.48 + f1 * 0.72) +
          (lon > 118 && lon < 146 && lat < -16 && lat > -32 ? 0.55 : 0);
        const polarSnow = Math.max(0, (absLat - 67 + (f1 - 0.5) * 9) / 11);
        // High mountain snow only in real alpine belts (Andes, Himalayas, Rockies, Alps)
        const alpineZone =
          (lon > 68 && lon < 102 && lat > 26 && lat < 42 ? 1 : 0) ||
          (lon > -78 && lon < -64 && lat > -50 && lat < 8 ? 0.85 : 0) ||
          (lon > -126 && lon < -104 && lat > 34 && lat < 60 ? 0.8 : 0) ||
          (lon > 4 && lon < 20 && lat > 43 && lat < 49 ? 0.75 : 0);
        const alpineSnow = alpineZone > 0 ? Math.max(0, (landH - 0.52 + (f3 - 0.5) * 0.25) * 2.4 * alpineZone) : 0;

        // Lush deep emerald forest -> temperate olive meadow
        const rainMix = Math.exp(-Math.pow(absLat / 14, 2));
        let lr = 24 + f2 * 26 + (1 - rainMix) * 14;
        let lg = 58 + f1 * 34 + rainMix * 16 + (f3 - 0.5) * 14;
        let lb = 26 + f2 * 16;

        // Arid desert ochre / terracotta sand
        const dMix = Math.min(0.92, Math.max(0, (aridity - 0.34) * 1.65));
        lr = lr * (1 - dMix) + (164 + f2 * 32 + (f3 - 0.5) * 18) * dMix;
        lg = lg * (1 - dMix) + (134 + f2 * 22 + (f3 - 0.5) * 14) * dMix;
        lb = lb * (1 - dMix) + (88 + f2 * 16) * dMix;

        // Rocky highland ridges & canyons
        const rockMix = Math.min(0.68, Math.max(0, (landH - 0.42) * 1.7 + (1 - ridge) * 0.22));
        lr = lr * (1 - rockMix) + (96 + f3 * 24) * rockMix;
        lg = lg * (1 - rockMix) + (88 + f3 * 20) * rockMix;
        lb = lb * (1 - rockMix) + (78 + f3 * 16) * rockMix;

        // Polar ice & alpine peaks
        const snowMix = Math.min(1, Math.max(polarSnow, alpineSnow));
        r = lr * (1 - snowMix) + 228 * snowMix;
        g = lg * (1 - snowMix) + 234 * snowMix;
        b = lb * (1 - snowMix) + 242 * snowMix;

        // Golden night-side city light networks along coasts & metro basins
        if (absLat < 60 && landH < 0.54) {
          let city = 0;
          for (let i = 0; i < cityHubs.length; i++) {
            const C = cityHubs[i];
            let dLon = lon - C.lon;
            if (dLon > 180) dLon -= 360;
            if (dLon < -180) dLon += 360;
            const dist = Math.hypot(dLon, lat - C.lat);
            if (dist < C.r) {
              city = Math.max(city, 1 - dist / C.r);
            }
          }
          const coastalBonus = elevation < 0.70 ? 1.38 : 0.92;
          const sparkle = city * coastalBonus * Math.pow(micro, 1.55) * (0.55 + f3 * 0.95);
          if (sparkle > 0.11) {
            const intensity = Math.min(1, (sparkle - 0.09) * 3.8);
            nightR = Math.round(255 * intensity);
            nightG = Math.round(188 * intensity);
            nightB = Math.round(92 * intensity);
          }
        }
      }

      aData[idx] = Math.min(255, Math.max(0, Math.round(r)));
      aData[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      aData[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      aData[idx + 3] = 255;

      rData[idx] = rough;
      rData[idx + 1] = rough;
      rData[idx + 2] = rough;
      rData[idx + 3] = 255;

      bData[idx] = bump;
      bData[idx + 1] = bump;
      bData[idx + 2] = bump;
      bData[idx + 3] = 255;

      nData[idx] = nightR;
      nData[idx + 1] = nightG;
      nData[idx + 2] = nightB;
      nData[idx + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  nightCtx.putImageData(nightImg, 0, 0);

  // Realistic Swirling Trade-Wind & Cyclone Cloud Deck (3D spherical coordinates -> zero vertical streaks)
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = w;
  cloudCanvas.height = h;
  const cloudCtx = cloudCanvas.getContext('2d');
  const cloudImg = cloudCtx.createImageData(w, h);
  const cData = cloudImg.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const latRad = (0.5 - v) * Math.PI;
    const cosLat = Math.cos(latRad);
    const sinLat = Math.sin(latRad);
    // Trade wind shear twists clouds horizontally along latitude bands
    const jetShear = Math.sin(latRad * 3.0) * 0.42;

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const lonRad = u * Math.PI * 2 + jetShear;
      const sx = cosLat * Math.cos(lonRad);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lonRad);

      const swirlA = fbm2(sx * 2.6 + 3.1, sz * 2.6 + sy * 2.4 + 1.9, 4, 41.3);
      const swirlB = fbm2(sz * 2.8 - sy * 2.1 + 7.2, sx * 2.8 + 5.4, 4, 67.1);
      const wisps = fbm2(
        (sx + (swirlA - 0.5) * 0.85) * 4.8 + sy * 1.9,
        (sz + (swirlB - 0.5) * 0.85) * 4.8 - sy * 1.7,
        5,
        83.7
      );
      const detail = fbm2(sx * 11.2 + swirlB * 2.0, sz * 11.2 + sy * 9.5, 3, 129.4);
      const density = wisps * 0.72 + detail * 0.28;
      // Realistic partial cloud cover (~42% coverage) so continents & oceans remain crisp underneath
      const alpha = Math.pow(Math.max(0, Math.min(1, (density - 0.51) * 3.1)), 1.25);

      cData[idx] = 244;
      cData[idx + 1] = 247;
      cData[idx + 2] = 252;
      cData[idx + 3] = Math.round(alpha * 218);
    }
  }
  cloudCtx.putImageData(cloudImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  const nightMap = new THREE.CanvasTexture(nightCanvas);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.anisotropy = maxAniso;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.wrapS = THREE.RepeatWrapping;
  cloudMap.anisotropy = maxAniso;

  return { albedoMap, roughnessMap, bumpMap, nightMap, cloudMap };
}

function createSaturnRingTexture(maxAniso) {
  const w = 512;
  const h = 32;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  for (let x = 0; x < w; x++) {
    const t = x / w;
    let alpha = 0;
    let r = 216;
    let g = 198;
    let b = 166;

    if (t > 0.08 && t < 0.96) {
      const fine = Math.sin(t * 240) * 0.14 + Math.cos(t * 95) * 0.12;
      alpha = 0.72 + fine;
      if (t < 0.22) alpha *= (t - 0.08) / 0.14 * 0.55;
      // Cassini division gap
      if (t > 0.60 && t < 0.67) alpha *= 0.08;
      // Outer Encke gap
      if (t > 0.84 && t < 0.86) alpha *= 0.2;
      if (t > 0.88) alpha *= (0.96 - t) / 0.08;
      r = 204 + fine * 55;
      g = 186 + fine * 48;
      b = 152 + fine * 40;
    }
    ctx.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.max(0, Math.min(0.92, alpha))})`;
    ctx.fillRect(x, 0, 1, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// Reusable scratch math objects (Zero GC inside render loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _curLook = new THREE.Vector3(0, 0, -14);
const _dummy = new THREE.Object3D();

export function createCosmicVoyageStage(canvasEl, onStateUpdate = () => {}) {
  const noop = {
    setProgress: () => {},
    getProgress: () => 0,
    setPointer: () => {},
    renderTick: () => {},
    renderImmediate: () => {},
    resize: () => {},
    dispose: () => {},
    isActive: () => false,
  };

  if (!canvasEl) return noop;
  const isSoftwareGl = detectSoftwareWebGL();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return noop;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x030306, 1);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030306);
  scene.fog = new THREE.FogExp2(0x030306, 0.0018);

  // Studio environment reflections (for orbital satellite metallic parts & subtle specular depth)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.24;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 450);
  camera.position.set(2.0, 1.4, 45);

  // Warm solar key light + cool deep-space hemisphere fill + subtle crimson rim
  const hemiLight = new THREE.HemisphereLight(0x88b4ff, 0x10080c, 0.22);
  scene.add(hemiLight);

  // Raking 3/4 orbital sun angle so Earth displays a crisp sunlit crescent + shadowed night hemisphere with glowing city lights
  const earthSunDir = new THREE.Vector3(8.8, 1.85, -0.35).normalize();
  const keyLight = new THREE.DirectionalLight(0xfff2de, 3.25);
  keyLight.position.copy(earthSunDir).multiplyScalar(28);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -9;
  keyLight.shadow.camera.near = 6;
  keyLight.shadow.camera.far = 48;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 3;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd42b2b, 0.36);
  rimLight.position.set(-14, -5, -18);
  scene.add(rimLight);

  // ── 1. DEEP-SPACE MULTI-SPECTRAL STARFIELD ──────────────────────────
  const starCount = 3400;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const spectralPalette = [
    new THREE.Color(0xdbeafe),
    new THREE.Color(0xf8fafc),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xfed7aa),
    new THREE.Color(0xfca5a5),
  ];

  for (let i = 0; i < starCount; i++) {
    const r = 75 + Math.random() * 195;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPos[i * 3 + 2] = r * Math.cos(phi);
    const c = spectralPalette[Math.floor(Math.random() * spectralPalette.length)];
    const bright = 0.55 + Math.random() * 0.45;
    starCol[i * 3] = c.r * bright;
    starCol[i * 3 + 1] = c.g * bright;
    starCol[i * 3 + 2] = c.b * bright;
    starSize[i] = 1.0 + Math.pow(Math.random(), 3.4) * 3.4;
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
      void main() {
        vColor = color;
        vTwinkle = 0.72 + 0.28 * sin(uTime * 1.8 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (195.0 / max(24.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.03, d);
        gl_FragColor = vec4(vColor * vTwinkle, core * core * core * 0.98);
      }
    `,
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // ── 2. STAGE 1: HIGH-FIDELITY CYGNUS CONSTELLATION & MILKY WAY RIFT ─
  const cygnusGroup = new THREE.Group();
  scene.add(cygnusGroup);

  const flareSize = isSoftwareGl ? 256 : 384;
  const nebulaSize = isSoftwareGl ? 384 : 512;
  const flareWhiteTex = createStarFlareTexture('#dbeafe', flareSize, maxAniso);
  const flareGoldTex = createStarFlareTexture('#fde68a', flareSize, maxAniso);
  const flareCrimsonTex = createStarFlareTexture('#ff3b3b', flareSize, maxAniso);
  const flareBlueTex = createStarFlareTexture('#7dd3fc', flareSize, maxAniso);

  // Procedural Domain-Warped Filamentary Nebulae (North America / Veil / Sadr Region)
  const nebulaCrimsonTex = createNebulaCloudTexture([255, 118, 96], [212, 43, 52], [44, 10, 18], 14.2, nebulaSize, maxAniso);
  const nebulaIndigoTex = createNebulaCloudTexture([136, 182, 255], [48, 84, 178], [12, 18, 44], 47.8, nebulaSize, maxAniso);
  const nebulaDustTex = createNebulaCloudTexture([255, 198, 128], [156, 62, 54], [24, 14, 28], 89.3, nebulaSize, maxAniso);

  const cygnusFadeMaterials = [];
  const cygnusLookup = new Map();

  // Layered 3D Filamentary Nebula Clouds spanning the Cygnus Rift
  const nebulaSpecs = [
    { pos: [-4.5, 7.5, -24], scale: 36, rot: 0.35, tex: nebulaCrimsonTex, baseOp: 0.52 },
    { pos: [7.5, 3.2, -26], scale: 42, rot: -0.4, tex: nebulaIndigoTex, baseOp: 0.58 },
    { pos: [1.5, -3.5, -22], scale: 34, rot: 0.9, tex: nebulaCrimsonTex, baseOp: 0.44 },
    { pos: [-11.5, -2.5, -25], scale: 34, rot: -0.7, tex: nebulaIndigoTex, baseOp: 0.48 },
    { pos: [12.5, 9.5, -28], scale: 36, rot: 0.2, tex: nebulaDustTex, baseOp: 0.36 },
    { pos: [-1.2, 1.2, -20], scale: 26, rot: 1.2, tex: nebulaDustTex, baseOp: 0.32 },
    { pos: [3.2, -10.5, -24], scale: 30, rot: -0.25, tex: nebulaIndigoTex, baseOp: 0.34 },
  ];
  nebulaSpecs.forEach((n) => {
    const mat = new THREE.SpriteMaterial({
      map: n.tex,
      transparent: true,
      opacity: n.baseOp,
      rotation: n.rot,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(n.pos[0], n.pos[1], n.pos[2]);
    sp.scale.set(n.scale, n.scale * 0.78, 1);
    cygnusGroup.add(sp);
    cygnusFadeMaterials.push({ mat, baseOp: n.baseOp });
  });

  // 1450-Star Galactic Milky Way Dust Band curving diagonally through the Northern Cross
  const mwCount = 1450;
  const mwPos = new Float32Array(mwCount * 3);
  const mwCol = new Float32Array(mwCount * 3);
  const mwSize = new Float32Array(mwCount);
  const mwPhase = new Float32Array(mwCount);
  for (let i = 0; i < mwCount; i++) {
    const along = (Math.random() - 0.5) * 68;
    const spread = (Math.random() - 0.5) * (Math.random() * 18 + 3.5);
    // Diagonal band along the Deneb-Sadr-Albireo galactic plane
    const angle = 0.62;
    mwPos[i * 3] = along * Math.cos(angle) - spread * Math.sin(angle);
    mwPos[i * 3 + 1] = along * Math.sin(angle) + spread * Math.cos(angle) - 1.5;
    mwPos[i * 3 + 2] = -26 + (Math.random() - 0.5) * 14;
    const isCrimsonDust = i % 9 === 0;
    const c = isCrimsonDust
      ? new THREE.Color(0xfca5a5)
      : spectralPalette[Math.floor(Math.random() * spectralPalette.length)];
    const br = 0.35 + Math.pow(Math.random(), 1.8) * 0.65;
    mwCol[i * 3] = c.r * br;
    mwCol[i * 3 + 1] = c.g * br;
    mwCol[i * 3 + 2] = c.b * br;
    mwSize[i] = 0.9 + Math.pow(Math.random(), 3.2) * 3.0;
    mwPhase[i] = Math.random() * Math.PI * 2;
  }
  const mwGeo = new THREE.BufferGeometry();
  mwGeo.setAttribute('position', new THREE.BufferAttribute(mwPos, 3));
  mwGeo.setAttribute('color', new THREE.BufferAttribute(mwCol, 3));
  mwGeo.setAttribute('aSize', new THREE.BufferAttribute(mwSize, 1));
  mwGeo.setAttribute('aPhase', new THREE.BufferAttribute(mwPhase, 1));
  const mwMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.92 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = color;
        vTwinkle = 0.68 + 0.32 * sin(uTime * 2.1 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (102.0 / max(14.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.03, d);
        gl_FragColor = vec4(vColor * vTwinkle, core * core * core * uOpacity);
      }
    `,
  });
  const cygnusMilkyWay = new THREE.Points(mwGeo, mwMat);
  cygnusGroup.add(cygnusMilkyWay);

  // Cygnus Named Stars (Composite: stellar photosphere + 6-point optical diffraction + Cygnus X-1 accretion disk)
  const beaconRings = [];
  let cygnusAccretionMat = null;
  let cygnusAccretionGroup = null;
  const coreGeo = new THREE.SphereGeometry(0.26, 28, 28);

  CYGNUS_STARS.forEach((st) => {
    cygnusLookup.set(st.id, st);
    const node = new THREE.Group();
    node.position.set(st.pos[0], st.pos[1], st.pos[2]);

    if (st.isBeacon) {
      // Composite Cygnus X-1 Micro-Quasar: Dark Event Horizon + Relativistic Accretion Disk + Polar Jets
      const ehMat = new THREE.MeshBasicMaterial({ color: 0x050204, transparent: true, opacity: 1 });
      const ehMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 48, 48), ehMat);
      node.add(ehMesh);
      cygnusFadeMaterials.push({ mat: ehMat, baseOp: 1 });

      cygnusAccretionGroup = new THREE.Group();
      cygnusAccretionGroup.rotation.x = 1.18;
      cygnusAccretionGroup.rotation.z = -0.35;

      cygnusAccretionMat = new THREE.ShaderMaterial({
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
            if (r < 0.24 || r > 1.0) discard;
            float ang = atan(p.y, p.x);
            float swirl = sin(ang * 4.0 - uTime * 3.4 + r * 14.0) * 0.5 + 0.5;
            float swirl2 = cos(ang * 7.0 + uTime * 2.2 - r * 22.0) * 0.5 + 0.5;
            float ringFade = smoothstep(0.22, 0.30, r) * (1.0 - smoothstep(0.42, 1.0, r));
            float photonRing = exp(-pow((r - 0.255) * 28.0, 2.0));
            vec3 hot = vec3(1.0, 0.88, 0.68);
            vec3 crim = vec3(0.96, 0.20, 0.20);
            vec3 col = mix(crim, hot, smoothstep(0.44, 0.24, r) * 0.82 + swirl * 0.25) + vec3(1.0, 0.92, 0.78) * photonRing * 1.1;
            float alpha = (ringFade * (0.55 + swirl * 0.34 + swirl2 * 0.18) + photonRing * 0.75) * uOpacity;
            gl_FragColor = vec4(col * 1.45, alpha);
          }
        `,
      });
      const accDisk = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), cygnusAccretionMat);
      cygnusAccretionGroup.add(accDisk);

      // Twin Polar Radio Jets
      const jetMat = new THREE.MeshBasicMaterial({
        color: 0xff5a5a,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const jetGeo = new THREE.CylinderGeometry(0.014, 0.16, 5.2, 24, 1, true);
      const jetTop = new THREE.Mesh(jetGeo, jetMat);
      jetTop.position.z = 2.6;
      jetTop.rotation.x = Math.PI * 0.5;
      const jetBot = new THREE.Mesh(jetGeo, jetMat);
      jetBot.position.z = -2.6;
      jetBot.rotation.x = -Math.PI * 0.5;
      cygnusAccretionGroup.add(jetTop, jetBot);
      cygnusFadeMaterials.push({ mat: jetMat, baseOp: 0.56 });

      node.add(cygnusAccretionGroup);

      // Expanding Radio-Frequency Carrier Wave Rings
      for (let r = 0; r < 3; r++) {
        const ringGeo = new THREE.RingGeometry(0.88, 0.95, 128);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xe83b3b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        node.add(ring);
        beaconRings.push({ mesh: ring, mat: ringMat, offset: r / 3 });
      }
    } else {
      const coreMat = new THREE.MeshBasicMaterial({
        color: st.color,
        transparent: true,
        opacity: 1,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.scale.setScalar(st.size * 0.72);
      node.add(core);
      cygnusFadeMaterials.push({ mat: coreMat, baseOp: 1 });

      // Authentic Albireo optical double star (golden primary + sapphire companion!)
      if (st.id === 'albireo') {
        const compMat = new THREE.SpriteMaterial({
          map: flareBlueTex,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const comp = new THREE.Sprite(compMat);
        comp.position.set(0.55, 0.32, 0.15);
        comp.scale.setScalar(1.65);
        node.add(comp);
        cygnusFadeMaterials.push({ mat: compMat, baseOp: 0.85 });
      }
    }

    const haloTex = st.isBeacon
      ? flareCrimsonTex
      : st.color === 0xfbbf24 || st.color === 0xfde68a
        ? flareGoldTex
        : flareWhiteTex;
    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: st.isBeacon ? 0.96 : 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.setScalar(st.size * (st.isBeacon ? 4.4 : 4.2));
    node.add(halo);
    cygnusFadeMaterials.push({ mat: haloMat, baseOp: st.isBeacon ? 0.96 : 0.92 });

    cygnusGroup.add(node);
  });

  // Dual-Layer Luminous Constellation Connection Filaments (Northern Cross + Crimson Beacon Link)
  const edgePositions = [];
  const edgeColors = [];
  const lineColMain = new THREE.Color(0xcbd8f6);
  const lineColBeacon = new THREE.Color(0xe83b3b);

  CYGNUS_EDGES.forEach(([aId, bId]) => {
    const a = cygnusLookup.get(aId);
    const b = cygnusLookup.get(bId);
    if (!a || !b) return;
    edgePositions.push(...a.pos, ...b.pos);
    const c = a.isBeacon || b.isBeacon ? lineColBeacon : lineColMain;
    edgeColors.push(c.r, c.g, c.b, c.r, c.g, c.b);
  });

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  edgeGeo.setAttribute('color', new THREE.Float32BufferAttribute(edgeColors, 3));
  const edgeMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
  });
  cygnusGroup.add(new THREE.LineSegments(edgeGeo, edgeMat));
  cygnusFadeMaterials.push({ mat: edgeMat, baseOp: 0.64 });

  // ── 3. STAGE 2: POWERS-OF-TEN WARP STREAKS + METRIC SCALE RINGS ─────
  const warpCount = 340;
  const warpGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.0, 5, 1, true);
  warpGeo.rotateX(Math.PI * 0.5);
  const warpMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const warpMesh = new THREE.InstancedMesh(warpGeo, warpMat, warpCount);
  warpMesh.frustumCulled = false;
  const warpSeeds = [];
  const warpTint = new THREE.Color();

  for (let i = 0; i < warpCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 2.2 + Math.pow(Math.random(), 0.72) * 26;
    const z = -90 + Math.random() * 135;
    const speed = 20 + Math.random() * 48;
    const len = 1.8 + Math.random() * 5.6;
    warpSeeds.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, z, speed, len });

    if (i % 5 === 0) warpTint.setHex(0xe83b3b);
    else if (i % 3 === 0) warpTint.setHex(0x93c5fd);
    else warpTint.setHex(0xf8fafc);
    warpMesh.setColorAt(i, warpTint);
  }
  if (warpMesh.instanceColor) warpMesh.instanceColor.needsUpdate = true;
  scene.add(warpMesh);

  // Powers-of-Ten Logarithmic Metric Scale Frames rushing past the camera during warp
  const warpRingsGroup = new THREE.Group();
  warpRingsGroup.visible = false;
  scene.add(warpRingsGroup);
  const warpScaleRings = [];
  const scaleRingGeo = new THREE.RingGeometry(4.2, 4.28, 64);
  for (let i = 0; i < 9; i++) {
    const isAccent = i % 3 === 0;
    const mat = new THREE.MeshBasicMaterial({
      color: isAccent ? 0xe83b3b : 0x94a3b8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(scaleRingGeo, mat);
    warpRingsGroup.add(ring);
    warpScaleRings.push({ mesh: ring, mat, offset: i / 9, isAccent });
  }

  // ── 4. STAGE 3: HIGH-FIDELITY 3D SOL SYSTEM ─────────────────────────
  const solGroup = new THREE.Group();
  solGroup.visible = false;
  scene.add(solGroup);

  const solSunLight = new THREE.PointLight(0xffdfb0, 0, 160, 0.78);
  solGroup.add(solSunLight);

  // Composite Animated Solar Photosphere (GLSL plasma convection shader)
  const sunShaderMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vPos;

      float hash(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
      }

      float noise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash(i);
        float n100 = hash(i + vec3(1,0,0));
        float n010 = hash(i + vec3(0,1,0));
        float n110 = hash(i + vec3(1,1,0));
        float n001 = hash(i + vec3(0,0,1));
        float n101 = hash(i + vec3(1,0,1));
        float n011 = hash(i + vec3(0,1,1));
        float n111 = hash(i + vec3(1,1,1));
        return mix(
          mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
          mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
          f.z
        );
      }

      void main() {
        vec3 p = normalize(vPos) * 4.2;
        float n = noise(p + vec3(uTime * 0.22, -uTime * 0.14, uTime * 0.18)) * 0.55
                + noise(p * 2.3 - vec3(uTime * 0.35)) * 0.30
                + noise(p * 5.0 + vec3(uTime * 0.5)) * 0.15;
        float rim = 1.0 - max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0)));
        vec3 deep = vec3(0.86, 0.22, 0.06);
        vec3 mid = vec3(1.0, 0.62, 0.16);
        vec3 hot = vec3(1.0, 0.96, 0.80);
        vec3 col = mix(deep, mid, smoothstep(0.22, 0.62, n));
        col = mix(col, hot, smoothstep(0.56, 0.86, n));
        col += vec3(0.95, 0.28, 0.12) * pow(rim, 2.2) * 0.65;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });

  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(2.65, 40, 40), sunShaderMat);
  sunGroup.add(sunCore);

  const sunCoronaTex = createRadialGlowTexture(
    'rgba(255,236,178,0.96)',
    'rgba(232,96,36,0.38)',
    'rgba(212,43,43,0)'
  );
  const sunCoronaMat = new THREE.SpriteMaterial({
    map: sunCoronaTex,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sunCorona = new THREE.Sprite(sunCoronaMat);
  sunCorona.scale.set(15.2, 15.2, 1);
  sunGroup.add(sunCorona);

  // Volumetric Animated Solar Coronal Streamer Rays (GLSL billboard shader)
  const sunRaysMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.8 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // Camera-facing billboard matrix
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
        float a = atan(p.y, p.x);
        float rays = pow(0.5 + 0.5 * sin(a * 11.0 + uTime * 0.45), 3.0) * 0.65
                   + pow(0.5 + 0.5 * cos(a * 19.0 - uTime * 0.62), 4.0) * 0.35;
        float fade = smoothstep(1.0, 0.22, r) * smoothstep(0.18, 0.32, r);
        vec3 col = mix(vec3(0.95, 0.34, 0.14), vec3(1.0, 0.85, 0.54), smoothstep(0.75, 0.25, r));
        gl_FragColor = vec4(col, fade * (0.28 + rays * 0.62) * uOpacity);
      }
    `,
  });
  const sunRays = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 13.5), sunRaysMat);
  sunGroup.add(sunRays);

  // Subtle Ecliptic Zodiacal Dust Plane Glow
  const eclipticMat = new THREE.MeshBasicMaterial({
    map: createRadialGlowTexture('rgba(255,168,96,0.16)', 'rgba(130,84,64,0.06)', 'rgba(0,0,0,0)'),
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const eclipticDisc = new THREE.Mesh(new THREE.PlaneGeometry(66, 66), eclipticMat);
  eclipticDisc.rotation.x = -Math.PI * 0.5;
  eclipticDisc.position.y = -0.05;
  solGroup.add(eclipticDisc);
  solGroup.add(sunGroup);

  // Build Realistic Earth Textures once and share between Sol Earth and Hero Earth
  const earthMaps = createRealisticEarthTextures(maxAniso, !isSoftwareGl);
  const saturnRingTex = createSaturnRingTexture(maxAniso);

  const planetSpecs = [
    { name: 'Mercury', r: 0.36, orbit: 4.9, speed: 0.55, angle: 0.7, preset: { type: 'rock', seed: 11, c1: [98, 94, 92], c2: [164, 156, 148] } },
    { name: 'Venus', r: 0.58, orbit: 7.0, speed: 0.41, angle: 2.3, preset: { type: 'gas', bands: 5, seed: 22, c1: [176, 138, 78], c2: [232, 206, 152] } },
    { name: 'Earth', r: 0.76, orbit: 9.6, speed: 0.31, angle: 0.52, isEarth: true },
    { name: 'Mars', r: 0.52, orbit: 12.2, speed: 0.24, angle: 4.1, preset: { type: 'rock', seed: 44, polarIce: 0.7, c1: [132, 54, 34], c2: [212, 108, 64] } },
    { name: 'Jupiter', r: 1.82, orbit: 18.2, speed: 0.14, angle: 1.92, preset: { type: 'gas', bands: 13, spot: true, seed: 55, c1: [148, 102, 72], c2: [232, 214, 186] } },
    { name: 'Saturn', r: 1.52, orbit: 24.2, speed: 0.10, angle: 5.28, hasRings: true, preset: { type: 'gas', bands: 10, seed: 66, c1: [172, 148, 106], c2: [236, 218, 174] } },
    { name: 'Uranus', r: 0.96, orbit: 29.5, speed: 0.075, angle: 3.1, preset: { type: 'gas', bands: 4, seed: 77, c1: [116, 184, 198], c2: [188, 232, 238] } },
    { name: 'Neptune', r: 0.94, orbit: 34.0, speed: 0.06, angle: 0.25, preset: { type: 'gas', bands: 6, seed: 88, c1: [34, 68, 168], c2: [96, 148, 238] } },
  ];

  const solPlanets = [];
  const solFadeMaterials = [
    { mat: sunCoronaMat, baseOp: 0.94 },
    { mat: eclipticMat, baseOp: 0.55 },
  ];
  let saturnRingUniforms = null;
  const sharedPlanetGeo = new THREE.SphereGeometry(1, 36, 28);

  planetSpecs.forEach((spec) => {
    // Hairline orbital ring
    const pts = [];
    const segs = 128;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * spec.orbit, 0, Math.sin(a) * spec.orbit));
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const orbitMat = new THREE.LineBasicMaterial({
      color: spec.isEarth ? 0xe83b3b : 0x64748b,
      transparent: true,
      opacity: spec.isEarth ? 0.58 : 0.2,
    });
    const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
    solGroup.add(orbitLine);
    solFadeMaterials.push({ mat: orbitMat, baseOp: spec.isEarth ? 0.58 : 0.2 });

    const pivot = new THREE.Group();
    const mat = spec.isEarth
      ? new THREE.MeshStandardMaterial({
          map: earthMaps.albedoMap,
          roughnessMap: earthMaps.roughnessMap,
          roughness: 0.85,
          metalness: 0.04,
          envMapIntensity: 0.03,
          transparent: true,
          opacity: 1,
        })
      : new THREE.MeshStandardMaterial({
          map: createPlanetTexture(spec.preset, maxAniso),
          roughness: 0.82,
          metalness: 0.03,
          envMapIntensity: 0.04,
          transparent: true,
          opacity: 1,
        });

    const mesh = new THREE.Mesh(sharedPlanetGeo, mat);
    mesh.scale.setScalar(spec.r);
    pivot.add(mesh);
    solFadeMaterials.push({ mat, baseOp: 1 });

    // Saturn translucent multi-band rings with analytic real-time planet-on-ring shadow!
    if (spec.hasRings) {
      const rGeo = new THREE.RingGeometry(spec.r * 1.35, spec.r * 2.48, 84);
      const posAttr = rGeo.attributes.position;
      const uvAttr = rGeo.attributes.uv;
      for (let i = 0; i < posAttr.count; i++) {
        const rx = posAttr.getX(i);
        const ry = posAttr.getY(i);
        const dist = Math.hypot(rx, ry);
        const u = (dist - spec.r * 1.35) / (spec.r * 1.13);
        uvAttr.setXY(i, u, 0.5);
      }
      saturnRingUniforms = {
        uMap: { value: saturnRingTex },
        uPlanetPos: { value: new THREE.Vector3() },
        uPlanetRadius: { value: spec.r * 0.99 },
        uOpacity: { value: 0.92 },
      };
      const rMat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        uniforms: saturnRingUniforms,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          uniform vec3 uPlanetPos;
          uniform float uPlanetRadius;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vec4 tex = texture2D(uMap, vUv);
            if (tex.a < 0.02) discard;
            // Analytic ray-sphere eclipse shadow cast by Saturn onto its rings away from the Sun at origin
            vec3 sunDir = normalize(-uPlanetPos);
            vec3 rel = vWorldPos - uPlanetPos;
            float along = dot(rel, sunDir);
            float shadow = 1.0;
            if (along < 0.0) {
              float perp = length(rel - sunDir * along);
              shadow = smoothstep(uPlanetRadius * 0.92, uPlanetRadius * 1.04, perp);
              shadow = mix(0.05, 1.0, shadow);
            }
            gl_FragColor = vec4(tex.rgb * shadow * 1.15, tex.a * uOpacity);
          }
        `,
      });
      const ringMesh = new THREE.Mesh(rGeo, rMat);
      ringMesh.rotation.x = Math.PI * 0.5 - 0.36;
      ringMesh.rotation.y = -0.16;
      pivot.add(ringMesh);
    }

    // Subtle crimson target lock reticle around Earth inside Sol System
    if (spec.isEarth) {
      const targetRingMat = new THREE.MeshBasicMaterial({
        color: 0xe83b3b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const targetRing = new THREE.Mesh(new THREE.RingGeometry(spec.r * 1.55, spec.r * 1.72, 48), targetRingMat);
      targetRing.rotation.x = Math.PI * 0.5;
      pivot.add(targetRing);
      solFadeMaterials.push({ mat: targetRingMat, baseOp: 0.78 });
    }

    solGroup.add(pivot);
    solPlanets.push({ pivot, mesh, spec });
  });

  // Instanced Main Asteroid Belt (180 faceted rocks between Mars & Jupiter)
  const asteroidCount = 180;
  const asteroidGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const asteroidMat = new THREE.MeshStandardMaterial({
    color: 0x9c9288,
    roughness: 0.9,
    metalness: 0.12,
    transparent: true,
    opacity: 0.82,
  });
  const asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
  const astColor = new THREE.Color();
  for (let i = 0; i < asteroidCount; i++) {
    const a = (i / asteroidCount) * Math.PI * 2 + Math.random() * 0.2;
    const rad = 14.0 + Math.random() * 2.1;
    const yOff = (Math.random() - 0.5) * 0.65;
    _dummy.position.set(Math.cos(a) * rad, yOff, Math.sin(a) * rad);
    _dummy.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    const sc = 0.5 + Math.random() * 1.1;
    _dummy.scale.set(sc * 1.2, sc * 0.8, sc);
    _dummy.updateMatrix();
    asteroidBelt.setMatrixAt(i, _dummy.matrix);
    const shade = 0.55 + Math.random() * 0.35;
    astColor.setRGB(shade, shade * 0.95, shade * 0.88);
    asteroidBelt.setColorAt(i, astColor);
  }
  asteroidBelt.instanceMatrix.needsUpdate = true;
  if (asteroidBelt.instanceColor) asteroidBelt.instanceColor.needsUpdate = true;
  asteroidBelt.computeBoundingSphere();
  solGroup.add(asteroidBelt);
  solFadeMaterials.push({ mat: asteroidMat, baseOp: 0.82 });

  // ── 5. STAGE 4: CINEMA-GRADE REALISTIC 3D EARTH COMPOSITE ───────────
  const earthHeroGroup = new THREE.Group();
  earthHeroGroup.visible = false;
  scene.add(earthHeroGroup);

  const earthSystem = new THREE.Group();
  earthSystem.rotation.z = THREE.MathUtils.degToRad(23.4); // Real axial tilt
  earthHeroGroup.add(earthSystem);

  // Earth Surface Sphere with moving cloud-cast shadows + terminator-masked night city lights
  const earthSurfaceUniforms = {
    uSunDir: { value: earthSunDir.clone() },
    uCloudMap: { value: earthMaps.cloudMap },
    uCloudOffset: { value: 0.02 },
  };
  const earthSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: earthMaps.albedoMap,
    roughnessMap: earthMaps.roughnessMap,
    bumpMap: earthMaps.bumpMap,
    bumpScale: 0.085,
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.02,
    emissive: new THREE.Color(0xffb454),
    emissiveMap: earthMaps.nightMap,
    emissiveIntensity: 3.1,
    transparent: true,
    opacity: 1,
  });

  earthSurfaceMat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = earthSurfaceUniforms.uSunDir;
    shader.uniforms.uCloudMap = earthSurfaceUniforms.uCloudMap;
    shader.uniforms.uCloudOffset = earthSurfaceUniforms.uCloudOffset;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWorldNormalEarth;`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vWorldNormalEarth = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform sampler2D uCloudMap;
        uniform float uCloudOffset;
        varying vec3 vWorldNormalEarth;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Cast soft real-time shadows from the elevated cloud deck onto oceans & continents
        float sunFace = smoothstep(-0.05, 0.35, dot(normalize(vWorldNormalEarth), normalize(uSunDir)));
        vec2 shadowUv = vec2(fract(vMapUv.x + uCloudOffset - 0.0085), clamp(vMapUv.y + 0.0045, 0.001, 0.999));
        float cloudShadow = texture2D(uCloudMap, shadowUv).a * sunFace * 0.52;
        diffuseColor.rgb *= (1.0 - cloudShadow);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float dayDot = dot(normalize(vWorldNormalEarth), normalize(uSunDir));
        float nightMask = smoothstep(0.12, -0.16, dayDot);
        totalEmissiveRadiance *= nightMask;`
      );
  };

  const earthSphere = new THREE.Mesh(new THREE.SphereGeometry(2.65, 64, 48), earthSurfaceMat);
  earthSphere.castShadow = !isSoftwareGl;
  earthSphere.receiveShadow = !isSoftwareGl;
  earthSystem.add(earthSphere);

  // Independent Swirling Cloud Layer Sphere
  const earthCloudMat = new THREE.MeshStandardMaterial({
    map: earthMaps.cloudMap,
    transparent: true,
    opacity: 0.86,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.04,
    depthWrite: false,
  });
  const earthClouds = new THREE.Mesh(new THREE.SphereGeometry(2.695, 56, 42), earthCloudMat);
  earthClouds.renderOrder = 2;
  earthSystem.add(earthClouds);

  // Layer A: Front-Side Rayleigh Limb Scattering (hugs surface tightly with blue horizon + warm terminator)
  const earthAtmoInnerMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uSunDir: { value: earthSunDir.clone() },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uOpacity;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 3.8);
        float ndotl = dot(N, L);
        float dayLit = smoothstep(-0.22, 0.42, ndotl);
        float terminator = exp(-pow((ndotl + 0.03) * 5.0, 2.0));
        vec3 blueRayleigh = vec3(0.26, 0.62, 1.0);
        vec3 sunsetScatter = vec3(0.96, 0.42, 0.24);
        vec3 col = mix(blueRayleigh, sunsetScatter, terminator * 0.42);
        float alpha = fresnel * (0.04 + dayLit * 0.88) * uOpacity;
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });
  const earthAtmoInner = new THREE.Mesh(new THREE.SphereGeometry(2.712, 56, 42), earthAtmoInnerMat);
  earthAtmoInner.renderOrder = 3;
  earthHeroGroup.add(earthAtmoInner);

  // Layer B: Soft Exosphere Outer Glow (fades smoothly to 0.0 at outer edge — zero hard ring!)
  const earthAtmoOuterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uSunDir: { value: earthSunDir.clone() },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uOpacity;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        // On BackSide, dot(-N, V) is 0.0 at silhouette edge and rises inward -> zero hard border
        float softHalo = pow(clamp(dot(-N, V), 0.0, 1.0), 4.6);
        float dayLit = smoothstep(-0.24, 0.52, dot(N, L));
        vec3 glowCol = vec3(0.24, 0.58, 1.0);
        float alpha = softHalo * dayLit * 0.92 * uOpacity;
        gl_FragColor = vec4(glowCol * alpha, alpha);
      }
    `,
  });
  const earthAtmoOuter = new THREE.Mesh(new THREE.SphereGeometry(2.86, 56, 42), earthAtmoOuterMat);
  earthAtmoOuter.renderOrder = 4;
  earthHeroGroup.add(earthAtmoOuter);

  // Orbiting Cratered Moon
  const moonTex = createPlanetTexture(
    { type: 'rock', seed: 109, c1: [84, 84, 88], c2: [186, 184, 180] },
    maxAniso
  );
  const moonMat = new THREE.MeshStandardMaterial({
    map: moonTex,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.02,
    transparent: true,
    opacity: 1,
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(0.52, 32, 24), moonMat);
  moonMesh.position.set(-5.2, 1.65, -2.4);
  earthHeroGroup.add(moonMesh);

  // Composite 5-Part Orbital Radio Relay Satellite (Gold foil bus + solar wings + dish + beacon)
  const satOrbitPivot = new THREE.Group();
  satOrbitPivot.rotation.z = 0.48;
  earthHeroGroup.add(satOrbitPivot);

  const satGroup = new THREE.Group();
  satGroup.position.set(3.45, 0, 0);

  const satBusMat = new THREE.MeshStandardMaterial({
    color: 0xd4a442,
    metalness: 0.85,
    roughness: 0.26,
    transparent: true,
    opacity: 1,
  });
  const satPanelMat = new THREE.MeshStandardMaterial({
    color: 0x162b4d,
    metalness: 0.55,
    roughness: 0.22,
    transparent: true,
    opacity: 1,
  });
  const satDishMat = new THREE.MeshStandardMaterial({
    color: 0xd9dce2,
    metalness: 0.72,
    roughness: 0.34,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });
  const satBeaconMat = new THREE.MeshBasicMaterial({
    color: 0xe83b3b,
    transparent: true,
    opacity: 1,
  });

  const satBus = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.19, 8), satBusMat);
  satGroup.add(satBus);
  const wingGeo = new THREE.BoxGeometry(0.46, 0.012, 0.14);
  const wingL = new THREE.Mesh(wingGeo, satPanelMat);
  wingL.position.x = -0.32;
  const wingR = new THREE.Mesh(wingGeo, satPanelMat);
  wingR.position.x = 0.32;
  satGroup.add(wingL, wingR);

  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.06, 16, 1, true), satDishMat);
  dish.rotation.z = Math.PI * 0.5;
  dish.position.x = -0.11;
  satGroup.add(dish);

  const beaconDot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), satBeaconMat);
  beaconDot.position.y = 0.13;
  satGroup.add(beaconDot);

  satOrbitPivot.add(satGroup);

  // Subtle crimson orbital radio relay trajectory ring around Earth
  const satTrackPts = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    satTrackPts.push(new THREE.Vector3(Math.cos(a) * 3.45, 0, Math.sin(a) * 3.45));
  }
  const satTrackMat = new THREE.LineBasicMaterial({
    color: 0xe83b3b,
    transparent: true,
    opacity: 0.38,
  });
  satOrbitPivot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(satTrackPts), satTrackMat));

  const earthFadeMaterials = [
    { mat: earthSurfaceMat, baseOp: 1 },
    { mat: earthCloudMat, baseOp: 0.88 },
    { mat: moonMat, baseOp: 1 },
    { mat: satBusMat, baseOp: 1 },
    { mat: satPanelMat, baseOp: 1 },
    { mat: satDishMat, baseOp: 1 },
    { mat: satBeaconMat, baseOp: 1 },
    { mat: satTrackMat, baseOp: 0.38 },
  ];

  // ── 6. STATE, RESIZE, SOFTWARE-WEBGL FENCE PACING & RENDER TICK ─────
  let progress = 0.02;
  let elapsed = 0;
  let ptrX = 0;
  let ptrY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;
  let lastStageInfo = evaluateCosmicStage(progress);

  // Software-WebGL GPU fence gate so CPU rendering never starves Playwright or main thread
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

    const targetDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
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
    starMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    mwMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    return true;
  }

  function resize() {
    if (ensureCanvasSize(true)) {
      renderer.render(scene, camera);
    }
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (ensureCanvasSize(false)) {
        renderer.render(scene, camera);
      }
    });
    if (canvasEl.parentElement) resizeObserver.observe(canvasEl.parentElement);
    resizeObserver.observe(canvasEl);
  }

  ensureCanvasSize(true);
  window.addEventListener('resize', resize, { passive: true });

  canvasEl.addEventListener('webglcontextlost', (e) => e.preventDefault());

  function applySceneState(dt, snapCamera = false) {
    elapsed += dt;
    const info = evaluateCosmicStage(progress);
    lastStageInfo = info;

    const ptrSmooth = snapCamera ? 1 : 1 - Math.exp(-5 * dt);
    smoothPtrX += (ptrX - smoothPtrX) * ptrSmooth;
    smoothPtrY += (ptrY - smoothPtrY) * ptrSmooth;

    // 1. Starfield slow rotation + twinkle
    starMat.uniforms.uTime.value = elapsed;
    starField.rotation.y = elapsed * 0.008 + smoothPtrX * 0.04;
    starField.rotation.x = smoothPtrY * 0.025;

    // 2. Cygnus Constellation, Milky Way dust & Cygnus X-1 accretion disk
    const cygOp = info.cygnusOpacity;
    cygnusGroup.visible = cygOp > 0.01;
    if (cygnusGroup.visible) {
      cygnusGroup.rotation.y = smoothPtrX * 0.08 + Math.sin(elapsed * 0.25) * 0.025;
      cygnusGroup.rotation.x = smoothPtrY * 0.05;
      mwMat.uniforms.uTime.value = elapsed;
      mwMat.uniforms.uOpacity.value = 0.92 * cygOp;
      mwMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      if (cygnusAccretionMat) {
        cygnusAccretionMat.uniforms.uTime.value = elapsed;
        cygnusAccretionMat.uniforms.uOpacity.value = cygOp;
      }
      if (cygnusAccretionGroup) {
        cygnusAccretionGroup.rotation.y = elapsed * 0.25;
      }
      cygnusFadeMaterials.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * cygOp;
      });
      beaconRings.forEach((b) => {
        const phase = (elapsed * 0.42 + b.offset) % 1;
        const sc = 0.6 + phase * 4.8;
        b.mesh.scale.setScalar(sc);
        b.mat.opacity = (1 - phase) * 0.65 * cygOp;
      });
    }

    // 3. Powers-of-Ten Interstellar Warp Streaks + Logarithmic Scale Rings
    const warpOp = info.warpIntensity;
    warpMesh.visible = warpOp > 0.015;
    warpRingsGroup.visible = warpOp > 0.04;
    if (warpMesh.visible) {
      warpMat.opacity = warpOp * 0.85;
      const streakStretch = 1.2 + warpOp * 5.2;
      for (let i = 0; i < warpCount; i++) {
        const s = warpSeeds[i];
        s.z += s.speed * dt * (0.6 + warpOp * 2.5);
        if (s.z > 50) s.z = -90;
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, s.len * streakStretch);
        _dummy.updateMatrix();
        warpMesh.setMatrixAt(i, _dummy.matrix);
      }
      warpMesh.instanceMatrix.needsUpdate = true;
    }
    if (warpRingsGroup.visible) {
      warpScaleRings.forEach((r) => {
        const phase = (elapsed * 0.55 + progress * 9.0 + r.offset) % 1;
        const z = -68 + phase * 82;
        const sc = 0.32 + Math.pow(phase, 2.2) * 3.4;
        r.mesh.position.set(0, 0, z);
        r.mesh.scale.setScalar(sc);
        r.mesh.rotation.z = elapsed * (r.isAccent ? 0.25 : -0.15) + r.offset * Math.PI;
        const env = Math.sin(phase * Math.PI);
        r.mat.opacity = env * warpOp * (r.isAccent ? 0.52 : 0.24);
      });
    }

    // 4. Sol System (Sun + Volumetric Corona + 8 Shadowed Planets + Saturn Ring Shadows + Asteroid Belt)
    const solOp = info.solOpacity;
    const earthOp = info.earthOpacity;
    // Dynamically crossfade lighting so Sol planets cast razor-sharp day/night shadows and Earth's night side is space-dark
    keyLight.intensity = 0.04 * solOp + 3.45 * (1 - solOp);
    hemiLight.intensity = 0.05 * solOp + 0.05 * earthOp + 0.24 * cygOp;
    rimLight.intensity = 0.06 * solOp + 0.18 * earthOp + 0.34 * cygOp;

    solGroup.visible = solOp > 0.01;
    if (solGroup.visible) {
      sunShaderMat.uniforms.uTime.value = elapsed;
      sunShaderMat.uniforms.uOpacity.value = solOp;
      sunRaysMat.uniforms.uTime.value = elapsed;
      sunRaysMat.uniforms.uOpacity.value = 0.85 * solOp;
      solSunLight.intensity = 95 * solOp;
      solFadeMaterials.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * solOp;
      });
      solGroup.rotation.y = smoothPtrX * 0.06;
      asteroidBelt.rotation.y = elapsed * 0.035;
      solPlanets.forEach(({ pivot, mesh, spec }) => {
        const a = spec.angle + elapsed * spec.speed * 0.35;
        pivot.position.set(Math.cos(a) * spec.orbit, 0, Math.sin(a) * spec.orbit);
        mesh.rotation.y += dt * (spec.isEarth ? 0.5 : 0.32);
        if (spec.hasRings && saturnRingUniforms) {
          pivot.getWorldPosition(saturnRingUniforms.uPlanetPos.value);
          saturnRingUniforms.uOpacity.value = 0.92 * solOp;
        }
      });
    } else {
      solSunLight.intensity = 0;
    }

    // 5. Realistic High-Fidelity 3D Earth Composite
    earthHeroGroup.visible = earthOp > 0.01;
    if (earthHeroGroup.visible) {
      earthFadeMaterials.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * earthOp;
      });
      earthAtmoInnerMat.uniforms.uOpacity.value = earthOp;
      earthAtmoOuterMat.uniforms.uOpacity.value = earthOp;
      // Rotate so Europe/Africa catch crisp sunlight while Americas & Atlantic sweep across the glowing night terminator
      const earthRot = 4.95 + elapsed * 0.055 + (progress - 0.72) * 1.1;
      const cloudRot = 5.08 + elapsed * 0.078 + (progress - 0.72) * 1.35;
      earthSphere.rotation.y = earthRot;
      earthClouds.rotation.y = cloudRot;
      // Keep moving cloud shadow UV locked to exact relative rotation between cloud sphere & Earth surface
      earthSurfaceUniforms.uCloudOffset.value = (cloudRot - earthRot) / (Math.PI * 2);
      satOrbitPivot.rotation.y = elapsed * 0.38;
      moonMesh.rotation.y = elapsed * 0.06;
      const moonAngle = 2.65 + elapsed * 0.04;
      moonMesh.position.set(Math.cos(moonAngle) * 5.8, 1.55, Math.sin(moonAngle) * 5.8 - 1.2);
    }

    // 6. Camera Path + Gentle Parallax Damping
    const [tx, ty, tz] = info.cameraPos;
    const [lx, ly, lz] = info.cameraLookAt;
    _camTargetPos.set(tx + smoothPtrX * 1.15, ty + smoothPtrY * 0.7, tz);
    _camTargetLook.set(lx, ly, lz);

    if (snapCamera) {
      camera.position.copy(_camTargetPos);
      _curLook.copy(_camTargetLook);
      camera.fov = info.fov;
      camera.updateProjectionMatrix();
    } else {
      const k = 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(_camTargetPos, k);
      _curLook.lerp(_camTargetLook, k);
      if (Math.abs(camera.fov - info.fov) > 0.05) {
        camera.fov += (info.fov - camera.fov) * k;
        camera.updateProjectionMatrix();
      }
    }
    camera.lookAt(_curLook);
    onStateUpdate(info);
  }

  function renderWithFence() {
    renderer.render(scene, camera);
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
      renderer.render(scene, camera);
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
      renderer.render(scene, camera);
    }
  }

  function renderImmediate() {
    ensureCanvasSize(false);
    applySceneState(0.016, true);
    renderer.render(scene, camera);
  }

  function dispose() {
    window.removeEventListener('resize', resize);
    resizeObserver?.disconnect();
    clearTimeout(swTimerId);
    envTex.dispose();
    renderer.dispose();
  }

  // Render initial frame immediately when canvas has real layout dimensions
  if (ensureCanvasSize(true)) {
    applySceneState(0.016, true);
    renderer.render(scene, camera);
  }

  return {
    setProgress,
    getProgress: () => progress,
    getStageInfo: () => lastStageInfo,
    setPointer,
    renderTick,
    renderImmediate,
    resize,
    dispose,
    isActive: () => true,
  };
}
