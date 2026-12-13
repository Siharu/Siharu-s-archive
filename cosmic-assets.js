import * as THREE from 'three';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — HIGH-FIDELITY PROCEDURAL PLANETARY, LUNAR & SPACE STATION ASSETS
   Seamless 3D Spherical Topography · Sobel Tangent-Space Normal Maps
   LRO Cratered Moon · Multi-Module ISS / Deep-Space Relay Station
═══════════════════════════════════════════════════════════════════════ */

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

function hash3(x, y, z, seed = 13.7) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453123;
  return s - Math.floor(s);
}

function noise3(x, y, z, seed = 13.7) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const n000 = hash3(ix, iy, iz, seed);
  const n100 = hash3(ix + 1, iy, iz, seed);
  const n010 = hash3(ix, iy + 1, iz, seed);
  const n110 = hash3(ix + 1, iy + 1, iz, seed);
  const n001 = hash3(ix, iy, iz + 1, seed);
  const n101 = hash3(ix + 1, iy, iz + 1, seed);
  const n011 = hash3(ix, iy + 1, iz + 1, seed);
  const n111 = hash3(ix + 1, iy + 1, iz + 1, seed);
  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function fbm3(x, y, z, octaves = 5, seed = 13.7) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += noise3(x * freq, y * freq, z * freq, seed + i * 19.3) * amp;
    norm += amp;
    freq *= 2.05;
    amp *= 0.5;
  }
  return val / norm;
}

function ridged3(x, y, z, octaves = 4, seed = 29.1) {
  let val = 0;
  let amp = 0.52;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(noise3(x * freq, y * freq, z * freq, seed + i * 23.7) * 2.0 - 1.0);
    val += n * n * amp;
    norm += amp;
    freq *= 2.1;
    amp *= 0.5;
  }
  return val / norm;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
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

function ridged2(x, y, octaves = 5, seed = 29.1) {
  let val = 0;
  let amp = 0.52;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(noise2(x * freq, y * freq, seed + i * 23.7) * 2.0 - 1.0);
    val += n * n * amp;
    norm += amp;
    freq *= 2.12;
    amp *= 0.5;
  }
  return val / norm;
}

function createSeededRand(seed = 42) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a crisp tangent-space normal map from a Float32Array heightfield using Sobel
 * central differences with seamless horizontal wrap-around (zero seam at u=0/1).
 */
export function buildNormalMapFromHeight(heightBuf, w, h, strength = 4.5, maxAniso = 4) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    // Damp horizontal gradient slightly near poles to avoid pinching artifacts
    const lat = ((0.5 - y / h) * Math.PI);
    const poleAtten = Math.max(0.25, Math.cos(lat));

    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;

      const tl = heightBuf[ym * w + xm];
      const tc = heightBuf[ym * w + x];
      const tr = heightBuf[ym * w + xp];
      const ml = heightBuf[y * w + xm];
      const mr = heightBuf[y * w + xp];
      const bl = heightBuf[yp * w + xm];
      const bc = heightBuf[yp * w + x];
      const br = heightBuf[yp * w + xp];

      const gx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * strength * poleAtten;
      const gy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * strength;

      let nx = -gx;
      let ny = -gy;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Cinema-Grade Seamless 3D-Spherical Procedural Earth Maps:
 * Albedo + Tangent-Space Normal + Specular Roughness + Night City Webs + Swirling Cyclones Cloud Deck
 * Zero hard rectangular box cutoffs, zero UV seams, crisp coastlines & alpine chains.
 */
export function createRealisticEarthTextures(maxAniso, quality = 'high') {
  const tier = quality === true ? 'high' : quality === false ? 'medium' : quality;
  const w = tier === 'mobile' ? 512 : tier === 'medium' ? 1024 : 1536;
  const h = tier === 'mobile' ? 256 : tier === 'medium' ? 512 : 768;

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

  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = w;
  nightCanvas.height = h;
  const nightCtx = nightCanvas.getContext('2d');
  const nightImg = nightCtx.createImageData(w, h);

  const heightBuf = new Float32Array(w * h);

  // Geographic continental lobes (smooth Gaussian elevation basins -> zero hard edges)
  const lobes = [
    // North America
    { lon: -102, lat: 46, rx: 32, ry: 19, w: 1.08 },
    { lon: -124, lat: 58, rx: 22, ry: 11, w: 0.92 },
    { lon: -94, lat: 25, rx: 13, ry: 9, w: 0.80 },
    { lon: -82, lat: 13, rx: 7.5, ry: 5, w: 0.66 },
    { lon: -42, lat: 72, rx: 16, ry: 9, w: 0.96 }, // Greenland
    // South America
    { lon: -58, lat: -10, rx: 19, ry: 20, w: 1.10 },
    { lon: -66, lat: -36, rx: 9.5, ry: 18, w: 0.90 },
    // Europe
    { lon: 14, lat: 50, rx: 22, ry: 11, w: 0.98 },
    { lon: 18, lat: 64, rx: 14, ry: 7.5, w: 0.86 },
    { lon: -3, lat: 40, rx: 7.5, ry: 6, w: 0.80 }, // Iberia
    // Africa
    { lon: 16, lat: 14, rx: 24, ry: 17, w: 1.16 },
    { lon: 25, lat: -14, rx: 15, ry: 19, w: 1.06 },
    { lon: 47, lat: -19, rx: 3.8, ry: 6.8, w: 0.78 }, // Madagascar
    // Eurasia & Middle East
    { lon: 45, lat: 24, rx: 14, ry: 10.5, w: 0.94 },
    { lon: 78, lat: 50, rx: 46, ry: 21, w: 1.20 },
    { lon: 104, lat: 31, rx: 23, ry: 14, w: 1.06 },
    { lon: 78, lat: 19, rx: 9.5, ry: 11.5, w: 0.90 }, // India
    { lon: 138, lat: 36, rx: 5.5, ry: 7.8, w: 0.80 }, // Japan
    { lon: 114, lat: -1, rx: 13.5, ry: 5.8, w: 0.70 }, // Maritime SE Asia
    // Australia
    { lon: 134, lat: -25, rx: 19, ry: 11.5, w: 1.06 },
  ];

  // Smooth Gaussian Alpine Mountain Chains (ZERO straight rectangular box edges!)
  const mountainBelts = [
    { lon: -70, lat: -22, rx: 5.5, ry: 23, w: 0.95 }, // Andes
    { lon: 84, lat: 32, rx: 18, ry: 7, w: 1.15 },    // Himalayas / Tibet
    { lon: -114, lat: 45, rx: 10, ry: 15, w: 0.85 }, // Rockies
    { lon: 11, lat: 46, rx: 9, ry: 3.5, w: 0.80 },   // Alps
    { lon: 36, lat: 4, rx: 5, ry: 14, w: 0.65 },     // East African Rift
  ];

  // Smooth Gaussian Desert Basins (Sahara, Arabia, Outback, Gobi, SW US)
  const desertBelts = [
    { lon: 12, lat: 22, rx: 24, ry: 10, w: 1.08 },
    { lon: 46, lat: 23, rx: 12, ry: 9, w: 1.02 },
    { lon: 133, lat: -25, rx: 14, ry: 8, w: 0.92 },
    { lon: 98, lat: 41, rx: 16, ry: 7, w: 0.82 },
    { lon: -112, lat: 32, rx: 9, ry: 7, w: 0.74 },
  ];

  // Metropolitan night-light corridors & coastal megalopolises
  const cityHubs = [
    { lon: -75, lat: 40, r: 17 },
    { lon: -87, lat: 35, r: 15 },
    { lon: -118, lat: 35, r: 12 },
    { lon: -99, lat: 20, r: 10 },
    { lon: -45, lat: -22, r: 13 },
    { lon: -58, lat: -34, r: 10 },
    { lon: 4, lat: 50, r: 19 },
    { lon: 14, lat: 44, r: 16 },
    { lon: 36, lat: 55, r: 14 },
    { lon: 31, lat: 30, r: 12 },
    { lon: 4, lat: 7, r: 11 },
    { lon: 28, lat: -26, r: 9 },
    { lon: 77, lat: 23, r: 18 },
    { lon: 116, lat: 33, r: 20 },
    { lon: 138, lat: 36, r: 12 },
    { lon: 150, lat: -33, r: 9 },
  ];

  const aData = albedoImg.data;
  const rData = roughImg.data;
  const nData = nightImg.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (0.5 - v) * 180;
    const absLat = Math.abs(lat);
    const latRad = (lat * Math.PI) / 180;
    const cosLat = Math.cos(latRad);
    const sinLat = Math.sin(latRad);

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const lon = u * 360 - 180;
      const lonRad = u * Math.PI * 2;
      const pIdx = y * w + x;
      const idx = pIdx * 4;

      // Seamless 3D unit sphere coordinates (100% isotropic, zero streaks, zero seam)
      const sx = cosLat * Math.cos(lonRad);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lonRad);

      // True isotropic 3D fractal topography & mountain ridges
      const warpX = fbm3(sx * 2.6 + 4.1, sy * 2.6 + 2.7, sz * 2.6 - 1.3, 4, 17.3);
      const warpY = fbm3(sx * 2.6 - 3.4, sy * 2.6 + 5.2, sz * 2.6 + 6.8, 4, 53.9);
      const f1 = fbm3((sx + warpX * 0.42) * 3.6, (sy + warpY * 0.42) * 3.6, (sz - warpX * 0.35) * 3.6, 5, 31.4);
      const f2 = fbm3(sx * 8.4 + warpY * 1.1, sy * 8.4 - warpX * 1.1, sz * 8.4 + 2.4, 4, 91.2);
      const f3 = fbm3(sx * 22.0, sy * 22.0, sz * 22.0, 3, 143.7);
      const ridge = ridged3(sx * 7.8 + warpX * 0.8, sy * 7.8 + warpY * 0.8, sz * 7.8 - warpX * 0.7, 4, 211.3);
      const micro = noise3(sx * 54.0, sy * 54.0, sz * 54.0, 57.1);

      // Fractal coast perturbation -> authentic ragged fjords, peninsulas, islands
      const wLon = lon + (warpX - 0.5) * 20 + (f2 - 0.5) * 9.5 + (f3 - 0.5) * 3.8;
      const wLat = lat + (warpY - 0.5) * 14 + (f2 - 0.5) * 6.5 + (f3 - 0.5) * 2.8;

      let continent = 0;
      for (let i = 0; i < lobes.length; i++) {
        const L = lobes[i];
        let dLon = wLon - L.lon;
        if (dLon > 180) dLon -= 360;
        if (dLon < -180) dLon += 360;
        const dLat = wLat - L.lat;
        const dist2 = (dLon * dLon) / (L.rx * L.rx) + (dLat * dLat) / (L.ry * L.ry);
        if (dist2 < 2.3) {
          continent = Math.max(continent, L.w * Math.exp(-dist2 * 1.25));
        }
      }

      if (wLat < -68) {
        continent = Math.max(continent, Math.min(1.18, (-68 - wLat) / 12 + 0.58));
      }

      let alpine = 0;
      for (let i = 0; i < mountainBelts.length; i++) {
        const M = mountainBelts[i];
        let dLon = wLon - M.lon;
        if (dLon > 180) dLon -= 360;
        if (dLon < -180) dLon += 360;
        const dLat = wLat - M.lat;
        const dist2 = (dLon * dLon) / (M.rx * M.rx) + (dLat * dLat) / (M.ry * M.ry);
        if (dist2 < 3.0) {
          alpine = Math.max(alpine, M.w * Math.exp(-dist2 * 1.45));
        }
      }

      let desert = 0;
      for (let i = 0; i < desertBelts.length; i++) {
        const D = desertBelts[i];
        let dLon = wLon - D.lon;
        if (dLon > 180) dLon -= 360;
        if (dLon < -180) dLon += 360;
        const dLat = wLat - D.lat;
        const dist2 = (dLon * dLon) / (D.rx * D.rx) + (dLat * dLat) / (D.ry * D.ry);
        if (dist2 < 2.8) {
          desert = Math.max(desert, D.w * Math.exp(-dist2 * 1.2));
        }
      }

      const elevation =
        continent +
        (f1 - 0.5) * 0.52 +
        (f2 - 0.5) * 0.28 +
        (f3 - 0.5) * 0.14 +
        alpine * ridge * 0.22;

      // Smooth anti-aliased land/ocean blend -> razor-sharp natural coastlines with ZERO cliff halo!
      const landMask = smoothstep(0.558, 0.582, elevation);

      // Rich deep sapphire abyssal ocean + turquoise shallow coastal shelves
      const shelf = Math.pow(smoothstep(0.45, 0.575, elevation), 2.0);
      const depth = smoothstep(0.575, 0.22, elevation);
      const trench = (f2 - 0.5) * 6 + (f3 - 0.5) * 3;
      let oR = 5 + shelf * 14 - depth * 3 + trench * 0.3;
      let oG = 21 + shelf * 56 - depth * 11 + trench * 0.5;
      let oB = 62 + shelf * 58 - depth * 24 + trench * 0.9;
      let oRough = 122; // Natural sunlit ocean shimmer (~0.48 roughness), ZERO hard plastic ball glint!

      // Arctic sea ice pack
      const seaIce = smoothstep(77.5, 81.5, lat + (f1 - 0.5) * 7 + (f2 - 0.5) * 3);
      if (seaIce > 0.01) {
        oR = oR * (1 - seaIce) + 218 * seaIce;
        oG = oG * (1 - seaIce) + 230 * seaIce;
        oB = oB * (1 - seaIce) + 242 * seaIce;
        oRough = Math.round(oRough * (1 - seaIce) + 214 * seaIce);
      }

      let r = oR;
      let g = oG;
      let b = oB;
      let rough = oRough;
      let nightR = 0;
      let nightG = 0;
      let nightB = 0;
      let elevH = seaIce * 0.03;

      if (landMask > 0.002) {
        const landH = smoothstep(0.565, 1.02, elevation);
        const mtnHeight = landH * 0.36 + ridge * (0.22 + alpine * 0.68) * landMask + (f3 - 0.5) * 0.08 * landMask;
        elevH = Math.max(0.0, Math.min(1.0, landMask * (0.04 + mtnHeight)));

        const rainMix = Math.exp(-Math.pow(absLat / 16, 2));
        const borealMix = Math.exp(-Math.pow((absLat - 56) / 10, 2));

        let lr = 20 + f2 * 24 + (1 - rainMix) * 14 - borealMix * 8;
        let lg = 52 + f1 * 32 + rainMix * 16 - borealMix * 10 + (f3 - 0.5) * 16;
        let lb = 20 + f2 * 14 + borealMix * 8;

        const dMix = Math.min(0.92, Math.max(0, (desert * (0.68 + f1 * 0.52) - 0.22) * 1.48));
        lr = lr * (1 - dMix) + (174 + f2 * 28 + (f3 - 0.5) * 20) * dMix;
        lg = lg * (1 - dMix) + (140 + f2 * 22 + (f3 - 0.5) * 14) * dMix;
        lb = lb * (1 - dMix) + (94 + f2 * 16 + (f3 - 0.5) * 10) * dMix;

        const rockMix = Math.min(0.72, Math.max(0, (mtnHeight - 0.36) * 1.65 + ridge * alpine * 0.42));
        lr = lr * (1 - rockMix) + (88 + f3 * 24 + micro * 10) * rockMix;
        lg = lg * (1 - rockMix) + (82 + f3 * 20 + micro * 8) * rockMix;
        lb = lb * (1 - rockMix) + (75 + f3 * 16 + micro * 6) * rockMix;

        const polarSnow = smoothstep(66, 76, absLat + (f1 - 0.5) * 9 + (f2 - 0.5) * 4);
        const alpineSnow = alpine > 0.04 ? Math.max(0, (mtnHeight - 0.52 + (f3 - 0.5) * 0.12) * 2.4 * alpine) : 0;
        const snowMix = Math.min(1, Math.max(polarSnow, alpineSnow));
        const lR = lr * (1 - snowMix) + 230 * snowMix;
        const lG = lg * (1 - snowMix) + 236 * snowMix;
        const lB = lb * (1 - snowMix) + 244 * snowMix;
        const lRough = 234 + Math.round(micro * 18);

        r = oR * (1 - landMask) + lR * landMask;
        g = oG * (1 - landMask) + lG * landMask;
        b = oB * (1 - landMask) + lB * landMask;
        rough = Math.round(oRough * (1 - landMask) + lRough * landMask);

        // Pinpoint ISS-grade golden metropolitan night constellations & razor-fine transit arteries
        if (landMask > 0.45 && absLat < 58 && mtnHeight < 0.54) {
          let city = 0;
          for (let i = 0; i < cityHubs.length; i++) {
            const C = cityHubs[i];
            let dLon = lon - C.lon;
            if (dLon > 180) dLon -= 360;
            if (dLon < -180) dLon += 360;
            const dist = Math.hypot(dLon, lat - C.lat);
            if (dist < C.r) {
              city = Math.max(city, Math.pow(1 - dist / C.r, 1.45));
            }
          }
          if (city > 0.08) {
            const coastalBonus = elevation < 0.66 ? 1.45 : 0.85;
            const filament = Math.pow(ridged3(sx * 32.0, sy * 32.0, sz * 32.0, 2, 307.9), 5.5);
            const cluster = Math.pow(noise3(sx * 82.0, sy * 82.0, sz * 82.0, 419.1), 4.0);
            const pinpoint = Math.pow(hash2(x, y, 73.1), 7.5);
            const sparkle = city * coastalBonus * (filament * 1.15 + cluster * 1.25 + pinpoint * 2.2);
            if (sparkle > 0.16) {
              const intensity = Math.min(1, (sparkle - 0.15) * 3.8);
              nightR = Math.round(255 * intensity);
              nightG = Math.round((184 + micro * 38) * intensity);
              nightB = Math.round((86 + micro * 34) * intensity);
            }
          }
        }
      }

      heightBuf[pIdx] = elevH;

      aData[idx] = Math.min(255, Math.max(0, Math.round(r)));
      aData[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      aData[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      aData[idx + 3] = 255;

      rData[idx] = rough;
      rData[idx + 1] = rough;
      rData[idx + 2] = rough;
      rData[idx + 3] = 255;

      nData[idx] = nightR;
      nData[idx + 1] = nightG;
      nData[idx + 2] = nightB;
      nData[idx + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  nightCtx.putImageData(nightImg, 0, 0);

  // Subtle realistic Tangent-Space Normal Map computed from smooth isotropic 3D terrain heightfield
  const normalMap = buildNormalMapFromHeight(heightBuf, w, h, 3.0, maxAniso);

  // High-Detail Swirling Baroclinic Cyclones & Trade-Wind Cloud Deck (Isotropic 3D Spherical)
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = w;
  cloudCanvas.height = h;
  const cloudCtx = cloudCanvas.getContext('2d');
  const cloudImg = cloudCtx.createImageData(w, h);
  const cData = cloudImg.data;

  const cyclones = [
    { x: 0.72, y: 0.45, z: 0.52, r: 0.38, spin: 4.2 },
    { x: -0.62, y: -0.52, z: 0.58, r: 0.42, spin: -4.4 },
    { x: 0.25, y: 0.62, z: -0.74, r: 0.36, spin: 3.6 },
    { x: -0.45, y: -0.35, z: -0.82, r: 0.40, spin: -3.8 },
  ];

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const latRad = (0.5 - v) * Math.PI;
    const cosLat = Math.cos(latRad);
    const sinLat = Math.sin(latRad);
    const jetShear = Math.sin(latRad * 3.0) * 0.52;

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const lonRad = u * Math.PI * 2 + jetShear;
      let sx = cosLat * Math.cos(lonRad);
      let sy = sinLat;
      let sz = cosLat * Math.sin(lonRad);

      for (let i = 0; i < cyclones.length; i++) {
        const cyc = cyclones[i];
        const dx = sx - cyc.x;
        const dy = sy - cyc.y;
        const dz = sz - cyc.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < cyc.r) {
          const k = Math.pow(1 - dist / cyc.r, 2.0) * cyc.spin;
          const ca = Math.cos(k);
          const sa = Math.sin(k);
          const rx = dx * ca - dz * sa;
          const rz = dx * sa + dz * ca;
          sx = cyc.x + rx;
          sz = cyc.z + rz;
        }
      }

      const swirlA = fbm3(sx * 2.6 + 3.1, sy * 2.6 + 1.9, sz * 2.6 - 2.3, 4, 41.3);
      const swirlB = fbm3(sx * 2.9 - 5.4, sy * 2.9 + 7.2, sz * 2.9 + 3.8, 4, 67.1);
      const wisps = fbm3(
        (sx + (swirlA - 0.5) * 0.95) * 4.8,
        (sy + (swirlB - 0.5) * 0.72) * 4.8,
        (sz - (swirlA - 0.5) * 0.95) * 4.8,
        5,
        83.7
      );
      const cumulus = fbm3(sx * 13.5 + swirlB * 1.8, sy * 13.5, sz * 13.5 - swirlA * 1.8, 4, 129.4);
      const fine = noise3(sx * 34.0, sy * 34.0, sz * 34.0, 211.7);
      const density = wisps * 0.56 + cumulus * 0.30 + fine * 0.14;

      // Crisp realistic ~42% cloud coverage with bright cumulus puffs & delicate cirrus tails
      const alpha = Math.pow(Math.max(0, Math.min(1, (density - 0.505) * 3.45)), 1.18);

      cData[idx] = 250;
      cData[idx + 1] = 252;
      cData[idx + 2] = 255;
      cData[idx + 3] = Math.round(alpha * 242);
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

  const nightMap = new THREE.CanvasTexture(nightCanvas);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.anisotropy = maxAniso;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.wrapS = THREE.RepeatWrapping;
  cloudMap.anisotropy = maxAniso;

  return { albedoMap, roughnessMap, normalMap, nightMap, cloudMap };
}

/**
 * High-Detail Lunar Reconnaissance Orbiter (LRO) Procedural Moon Maps:
 * Dark basalt Maria basins + bright anorthositic highlands + 72 multi-scale 3D impact craters
 * (raised rim walls, bowl floors, central peaks, Tycho-style bright ejecta rays) + Sobel Normal Map.
 */
export function createRealisticMoonTextures(maxAniso, quality = 'high') {
  const tier = quality === true ? 'high' : quality === false ? 'medium' : quality;
  const w = tier === 'mobile' ? 384 : tier === 'medium' ? 640 : 1024;
  const h = tier === 'mobile' ? 192 : tier === 'medium' ? 320 : 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const ctx = albedoCanvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const heightBuf = new Float32Array(w * h);

  const rand = createSeededRand(1969);

  // Dark lunar basalt Maria basins (3D unit-sphere anchors)
  const maria = [
    { x: 0.35, y: 0.42, z: 0.84, r: 0.48, depth: 0.44 },  // Mare Imbrium
    { x: -0.45, y: 0.22, z: 0.86, r: 0.52, depth: 0.40 }, // Oceanus Procellarum
    { x: 0.65, y: 0.16, z: 0.74, r: 0.36, depth: 0.42 },  // Mare Tranquillitatis
    { x: 0.52, y: 0.45, z: 0.72, r: 0.28, depth: 0.38 },  // Mare Serenitatis
    { x: 0.82, y: 0.25, z: 0.51, r: 0.22, depth: 0.46 },  // Mare Crisium
    { x: -0.18, y: -0.35, z: 0.92, r: 0.32, depth: 0.32 }, // Mare Nubium
    { x: -0.30, y: 0.55, z: -0.78, r: 0.42, depth: 0.35 },
    { x: 0.55, y: -0.42, z: -0.72, r: 0.36, depth: 0.38 },
  ];

  // 72 Multi-Scale Impact Craters (large basins + medium walled plains + crisp small impacts)
  const craters = [];
  for (let i = 0; i < 72; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const tier = i < 8 ? 'large' : i < 28 ? 'med' : 'small';
    const r =
      tier === 'large'
        ? 0.13 + rand() * 0.11
        : tier === 'med'
          ? 0.055 + rand() * 0.065
          : 0.022 + rand() * 0.035;
    craters.push({
      x: Math.sin(phi) * Math.cos(theta),
      y: Math.cos(phi),
      z: Math.sin(phi) * Math.sin(theta),
      r,
      depth: tier === 'large' ? 0.42 : tier === 'med' ? 0.32 : 0.24,
      rim: tier === 'large' ? 0.19 : 0.14,
      hasRays: i < 5, // Bright Tycho / Copernicus ray craters
      hasPeak: tier === 'large',
    });
  }

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const latRad = (0.5 - v) * Math.PI;
    const cosLat = Math.cos(latRad);
    const sinLat = Math.sin(latRad);

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const lonRad = u * Math.PI * 2;
      const pIdx = y * w + x;
      const idx = pIdx * 4;

      const sx = cosLat * Math.cos(lonRad);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lonRad);

      const macro = fbm2(sx * 3.8 + 4.2, sz * 3.8 + sy * 3.2 + 1.7, 5, 73.1);
      const detail = fbm2(sx * 14.0 + sy * 4.5, sz * 14.0 - sx * 4.1, 4, 157.3);
      const regolith = noise2(sx * 48.0 + 2.3, sz * 48.0 + sy * 38.0, 229.7);

      // Smooth dark Maria basins
      let mariaMask = 0;
      for (let i = 0; i < maria.length; i++) {
        const m = maria[i];
        const dist = Math.hypot(sx - m.x, sy - m.y, sz - m.z);
        const wobble = (macro - 0.5) * 0.18;
        if (dist < m.r + wobble) {
          const t = Math.max(0, 1 - dist / Math.max(0.05, m.r + wobble));
          mariaMask = Math.max(mariaMask, Math.pow(t, 1.45) * m.depth);
        }
      }

      // Stamp multi-scale impact craters onto height & ejecta rays
      let craterH = 0;
      let ejectaBright = 0;
      for (let i = 0; i < craters.length; i++) {
        const c = craters[i];
        const dx = sx - c.x;
        const dy = sy - c.y;
        const dz = sz - c.z;
        const dist = Math.hypot(dx, dy, dz);
        const maxRange = c.hasRays ? c.r * 3.4 : c.r * 1.45;
        if (dist > maxRange) continue;

        const q = dist / c.r;
        if (q < 1.0) {
          // Parabolic bowl floor + crisp raised rim + optional central peak
          const bowl = (q * q - 1.0) * c.depth;
          const peak = c.hasPeak && q < 0.24 ? Math.cos((q / 0.24) * Math.PI * 0.5) * c.depth * 0.36 : 0;
          craterH += bowl + peak;
        } else if (q < 1.38) {
          // Sharp elevated ejecta rim tapering cleanly outward
          const rt = (q - 1.0) / 0.38;
          const rimProfile = Math.sin(rt * Math.PI) * Math.pow(1 - rt, 1.4);
          craterH += rimProfile * c.rim;
          ejectaBright += rimProfile * 0.22;
        }

        if (c.hasRays && q > 0.9 && q < 3.4) {
          const ang = Math.atan2(dy + dz * 0.7, dx - dz * 0.6);
          const streak = Math.pow(Math.max(0, Math.sin(ang * 9.0 + i * 2.1) * 0.5 + 0.5), 4.0);
          const fade = Math.max(0, 1 - (q - 0.9) / 2.5);
          ejectaBright += streak * fade * 0.26;
        }
      }

      const hVal = 0.52 + (macro - 0.5) * 0.26 + (detail - 0.5) * 0.14 + (regolith - 0.5) * 0.06 - mariaMask * 0.25 + craterH;
      heightBuf[pIdx] = Math.max(0, Math.min(1, hVal));

      // Authentic lunar albedo: bright highlands (~175) vs dark iron-rich basalt Maria (~72)
      let lum = 154 + (macro - 0.5) * 44 + (detail - 0.5) * 26 + (regolith - 0.5) * 18 - mariaMask * 118 + ejectaBright * 78 + craterH * 28;
      lum = Math.max(44, Math.min(228, lum));

      d[idx] = Math.round(lum * 1.01);
      d[idx + 1] = Math.round(lum * 0.99);
      d[idx + 2] = Math.round(lum * 0.96);
      d[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.anisotropy = maxAniso;

  const normalMap = buildNormalMapFromHeight(heightBuf, w, h, 7.2, maxAniso);
  return { albedoMap, normalMap };
}

/**
 * Seamless 3D-Spherical High-Detail Sol System Planet Textures (Albedo + Tangent-Space Normal Map)
 * Supports turbulent banded gas giants (Jupiter eddies + Great Red Spot, Saturn fine bands)
 * and cratered rocky worlds (Mercury, Mars with Valles Marineris & polar ice caps).
 */
export function createSolPlanetTextures(preset, maxAniso, quality = 'high') {
  const tier = quality === true ? 'high' : quality === false ? 'medium' : quality;
  const w = tier === 'mobile' ? 256 : tier === 'medium' ? 512 : 768;
  const h = tier === 'mobile' ? 128 : tier === 'medium' ? 256 : 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const heightBuf = new Float32Array(w * h);

  const rand = createSeededRand(Math.round(preset.seed * 97));
  const rockCraters = [];
  if (preset.type === 'rock') {
    for (let i = 0; i < 36; i++) {
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      rockCraters.push({
        x: Math.sin(ph) * Math.cos(th),
        y: Math.cos(ph),
        z: Math.sin(ph) * Math.sin(th),
        r: 0.04 + rand() * 0.11,
        depth: 0.25 + rand() * 0.2,
      });
    }
  }

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (0.5 - v) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const lonRad = u * Math.PI * 2;
      const pIdx = y * w + x;
      const idx = pIdx * 4;

      const sx = cosLat * Math.cos(lonRad);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lonRad);

      const n1 = fbm2(sx * 4.5 + 3.2, sz * 4.5 + sy * 3.8 + 1.9, 5, preset.seed);
      const n2 = fbm2(sx * 11.5 + n1 * 1.4, sz * 11.5 + sy * 8.2, 4, preset.seed + 17.3);
      const fine = noise2(sx * 32.0, sz * 32.0 + sy * 24.0, preset.seed + 41.9);

      let r = 128;
      let g = 128;
      let b = 128;

      if (preset.type === 'gas') {
        // Turbulent zonal jet streams + Kelvin-Helmholtz eddies
        const eddy = (n1 - 0.5) * 0.28 + (n2 - 0.5) * 0.11;
        const latWarp = sy + eddy;
        const band1 = Math.sin(latWarp * Math.PI * preset.bands) * 0.5 + 0.5;
        const band2 = Math.cos(latWarp * Math.PI * preset.bands * 2.1 + n2 * 2.4) * 0.5 + 0.5;
        const mixT = Math.min(1, Math.max(0, band1 * 0.62 + band2 * 0.22 + n2 * 0.16));

        r = preset.c1[0] + (preset.c2[0] - preset.c1[0]) * mixT + (fine - 0.5) * 14;
        g = preset.c1[1] + (preset.c2[1] - preset.c1[1]) * mixT + (fine - 0.5) * 12;
        b = preset.c1[2] + (preset.c2[2] - preset.c1[2]) * mixT + (fine - 0.5) * 10;

        // Subtle polar storm darkening
        const poleDark = Math.pow(Math.abs(sy), 3.6) * 0.24;
        r *= 1 - poleDark;
        g *= 1 - poleDark;
        b *= 1 - poleDark * 0.6;

        let spotH = 0;
        if (preset.spot) {
          const du = ((u - 0.58 + 1.5) % 1) - 0.5;
          const dv = v - 0.62;
          const spotDist = Math.hypot(du * 10.5, dv * 20.5);
          if (spotDist < 1.15) {
            const swirl = Math.sin(spotDist * 11.0 + Math.atan2(dv * 20.5, du * 10.5) * 2.0) * 0.5 + 0.5;
            const k = Math.pow(Math.max(0, 1 - spotDist / 1.15), 1.35) * (0.72 + swirl * 0.24);
            r = r * (1 - k) + 206 * k;
            g = g * (1 - k) + 74 * k;
            b = b * (1 - k) + 46 * k;
            spotH = k * 0.35;
          }
        }
        heightBuf[pIdx] = 0.5 + (band1 - 0.5) * 0.22 + (n2 - 0.5) * 0.14 + spotH;
      } else {
        // Cratered rocky world (Mercury / Mars)
        let crH = 0;
        for (let i = 0; i < rockCraters.length; i++) {
          const cr = rockCraters[i];
          const dist = Math.hypot(sx - cr.x, sy - cr.y, sz - cr.z);
          if (dist < cr.r * 1.35) {
            const q = dist / cr.r;
            if (q < 1.0) crH += (q * q - 1.0) * cr.depth;
            else crH += Math.sin(((q - 1.0) / 0.35) * Math.PI) * cr.depth * 0.35;
          }
        }
        const polar = Math.pow(Math.abs(sy), 5.5) * (preset.polarIce || 0);
        const ridge = ridged2(sx * 7.5, sz * 7.5 + sy * 6.0, 4, preset.seed + 55);
        const terrain = Math.max(0, Math.min(1, n1 * 0.52 + n2 * 0.28 + ridge * 0.24 + crH * 0.45));
        heightBuf[pIdx] = terrain;

        r = preset.c1[0] + (preset.c2[0] - preset.c1[0]) * terrain + (fine - 0.5) * 18;
        g = preset.c1[1] + (preset.c2[1] - preset.c1[1]) * terrain + (fine - 0.5) * 14;
        b = preset.c1[2] + (preset.c2[2] - preset.c1[2]) * terrain + (fine - 0.5) * 12;

        if (polar > 0.12) {
          const pk = Math.min(1, (polar - 0.12) * 2.2);
          r = r * (1 - pk) + 236 * pk;
          g = g * (1 - pk) + 240 * pk;
          b = b * (1 - pk) + 245 * pk;
        }
      }

      d[idx] = Math.min(255, Math.max(0, Math.round(r)));
      d[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      d[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const albedoMap = new THREE.CanvasTexture(c);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.anisotropy = maxAniso;

  const normalMap = buildNormalMapFromHeight(
    heightBuf,
    w,
    h,
    preset.type === 'rock' ? 5.6 : 1.6,
    maxAniso
  );
  return { albedoMap, normalMap };
}

/**
 * Procedural 512x512 Aerospace Photovoltaic Solar Array Cell-Grid Texture (Copper/Gold + Sapphire Cells)
 */
function createSolarArrayTexture(maxAniso) {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Deep photovoltaic navy-sapphire silicon substrate
  ctx.fillStyle = '#0c1c3a';
  ctx.fillRect(0, 0, w, h);

  const cols = 16;
  const rows = 6;
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = r * ch;
      // Subtle per-cell iridescent silicon variation
      const grad = ctx.createLinearGradient(x, y, x + cw, y + ch);
      const tint = (r * 7 + col * 13) % 3;
      if (tint === 0) {
        grad.addColorStop(0, '#122954');
        grad.addColorStop(1, '#1b3d7a');
      } else if (tint === 1) {
        grad.addColorStop(0, '#10244a');
        grad.addColorStop(1, '#23457d');
      } else {
        grad.addColorStop(0, '#152d5c');
        grad.addColorStop(1, '#183568');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);

      // Fine silver-copper busbar traces across each cell
      ctx.fillStyle = 'rgba(218, 174, 96, 0.36)';
      ctx.fillRect(x + 2, y + ch * 0.5 - 0.5, cw - 4, 1);
      ctx.fillStyle = 'rgba(180, 206, 255, 0.16)';
      ctx.fillRect(x + cw * 0.5 - 0.5, y + 2, 1, ch - 4);
    }
  }

  // Structural gold-kapton inter-panel hinge frame dividers
  ctx.fillStyle = '#c89b44';
  ctx.fillRect(0, h * 0.5 - 2, w, 4);
  for (let i = 0; i <= 4; i++) {
    ctx.fillRect(i * (w / 4) - 2, 0, 4, h);
  }
  ctx.strokeStyle = '#9aa4b4';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Procedural Hull Panel / Micrometeoroid Whipple Shield Texture for Orbital Modules
 */
function createStationHullTexture(maxAniso) {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#d4d8df';
  ctx.fillRect(0, 0, w, h);

  // Subtle thermal-blanket machined panel seams & rivet ribs
  for (let i = 0; i < 16; i++) {
    const x = i * (w / 16);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(100,112,130,0.12)';
    ctx.fillRect(x, 0, w / 16, h);
    ctx.fillStyle = 'rgba(42, 48, 58, 0.45)';
    ctx.fillRect(x, 0, 1.5, h);
  }
  for (let j = 0; j < 6; j++) {
    const y = j * (h / 6);
    ctx.fillStyle = 'rgba(42, 48, 58, 0.35)';
    ctx.fillRect(0, y, w, 1.5);
  }
  // Crimson SIHARU Cygnus telemetry stripe
  ctx.fillStyle = '#c92b2b';
  ctx.fillRect(0, h * 0.44, w, 7);
  ctx.fillStyle = '#222630';
  ctx.fillRect(0, h * 0.44 + 9, w, 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * High-Detail 24+ Part Composite Orbital Space Station (ISS / Cygnus Deep-Space Observatory):
 * Machined anodized titanium truss girder, pressurized ribbed habitat & lab modules,
 * gold Kapton MLI aft service core, nadir Cupola dome with warm viewport windows,
 * 8 articulated photovoltaic solar array wings on alpha/beta rotary gimbals,
 * white thermal radiator fins, docked orbital capsule, LatheGeometry parabolic dish + tripod feedhorn,
 * and crimson transponder strobe. All meshes cast & receive crisp orbital shadows!
 */
export function buildOrbitalSpaceStation(maxAniso, isSoftwareGl, envMap = null) {
  const station = new THREE.Group();
  const cast = !isSoftwareGl;

  const hullTex = createStationHullTexture(maxAniso);
  const solarTex = createSolarArrayTexture(maxAniso);

  const hullWhiteMat = new THREE.MeshStandardMaterial({
    map: hullTex,
    color: 0xeef2f8,
    metalness: 0.42,
    roughness: 0.36,
    envMap,
    envMapIntensity: 0.32,
    transparent: true,
    opacity: 1,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x8a95a6,
    metalness: 0.84,
    roughness: 0.30,
    envMap,
    envMapIntensity: 0.48,
    transparent: true,
    opacity: 1,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x2c3442,
    metalness: 0.78,
    roughness: 0.40,
    envMap,
    envMapIntensity: 0.38,
    transparent: true,
    opacity: 1,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xe6b446,
    metalness: 0.92,
    roughness: 0.22,
    envMap,
    envMapIntensity: 0.65,
    transparent: true,
    opacity: 1,
  });
  const solarPanelMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    metalness: 0.58,
    roughness: 0.24,
    envMap,
    envMapIntensity: 0.52,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });
  const radiatorMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fc,
    metalness: 0.26,
    roughness: 0.44,
    envMap,
    envMapIntensity: 0.28,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });
  const cupolaGlassMat = new THREE.MeshStandardMaterial({
    color: 0x101824,
    emissive: new THREE.Color(0xffb45c),
    emissiveIntensity: 1.15,
    metalness: 0.88,
    roughness: 0.12,
    envMap,
    envMapIntensity: 0.72,
    transparent: true,
    opacity: 1,
  });
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaf2,
    metalness: 0.66,
    roughness: 0.28,
    envMap,
    envMapIntensity: 0.46,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xff3b3b,
    transparent: true,
    opacity: 1,
  });

  const addPart = (mesh, parent = station) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = cast;
    parent.add(mesh);
    return mesh;
  };

  // 1. Central Pressurized Spine (Forward Harmony Node + Destiny Lab + Aft Zvezda Service Module)
  const mainLab = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.34, 32), hullWhiteMat));
  mainLab.rotation.x = Math.PI * 0.5;

  // Machined structural collar rings along main habitat module
  [-0.14, -0.05, 0.05, 0.14].forEach((zPos) => {
    const collar = addPart(new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.008, 12, 32), titaniumMat));
    collar.position.z = zPos;
  });

  // Forward Spherical Pressurized Node + Docking Adapter Ring
  const fwdNode = addPart(new THREE.Mesh(new THREE.SphereGeometry(0.072, 28, 20), hullWhiteMat));
  fwdNode.position.z = 0.21;

  const dockingCone = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.056, 0.065, 24), titaniumMat));
  dockingCone.rotation.x = Math.PI * 0.5;
  dockingCone.position.z = 0.295;

  // Docked Orbital Capsule (Crew/Cargo ferry at forward port)
  const capsuleBody = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.11, 24), darkMetalMat));
  capsuleBody.rotation.x = Math.PI * 0.5;
  capsuleBody.position.z = 0.38;
  const capsuleNose = addPart(new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.068, 24), hullWhiteMat));
  capsuleNose.rotation.x = Math.PI * 0.5;
  capsuleNose.position.z = 0.468;

  // Transverse Science Modules (Columbus & Kibo pressurized cylinders branching off forward node)
  const portLab = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.22, 24), hullWhiteMat));
  portLab.rotation.z = Math.PI * 0.5;
  portLab.position.set(-0.15, 0, 0.21);
  const portCap = addPart(new THREE.Mesh(new THREE.SphereGeometry(0.054, 20, 16), titaniumMat));
  portCap.position.set(-0.26, 0, 0.21);

  const stbdLab = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.22, 24), hullWhiteMat));
  stbdLab.rotation.z = Math.PI * 0.5;
  stbdLab.position.set(0.15, 0, 0.21);
  const stbdCap = addPart(new THREE.Mesh(new THREE.SphereGeometry(0.054, 20, 16), titaniumMat));
  stbdCap.position.set(0.26, 0, 0.21);

  // Aft Gold Kapton MLI Service Propulsion Core + Dual Engine Nozzles
  const aftCore = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.19, 28), goldFoilMat));
  aftCore.rotation.x = Math.PI * 0.5;
  aftCore.position.z = -0.255;

  [-0.022, 0.022].forEach((xOff) => {
    const nozzle = addPart(new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.044, 16, 1, true), darkMetalMat));
    nozzle.rotation.x = -Math.PI * 0.5;
    nozzle.position.set(xOff, 0, -0.37);
  });

  // Earth-Facing Cupola Observatory Dome (warm glowing multi-pane window ring)
  const cupolaBase = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.035, 24), titaniumMat));
  cupolaBase.position.set(0, -0.072, 0.14);
  const cupolaDome = addPart(new THREE.Mesh(new THREE.SphereGeometry(0.040, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), cupolaGlassMat));
  cupolaDome.rotation.x = Math.PI;
  cupolaDome.position.set(0, -0.088, 0.14);

  // 2. Integrated Main Truss Girder Spine (4 Structural Bays + Rails)
  const trussLen = 1.24;
  const railGeo = new THREE.BoxGeometry(trussLen, 0.011, 0.011);
  [
    [0.026, 0.026],
    [0.026, -0.026],
    [-0.026, 0.026],
    [-0.026, -0.026],
  ].forEach(([ry, rz]) => {
    const rail = addPart(new THREE.Mesh(railGeo, titaniumMat));
    rail.position.set(0, 0.095 + ry, rz);
  });

  // Structural truss ribs / bay bulkheads along the spine
  const ribGeo = new THREE.BoxGeometry(0.012, 0.062, 0.062);
  for (let i = -5; i <= 5; i++) {
    const rib = addPart(new THREE.Mesh(ribGeo, darkMetalMat));
    rib.position.set(i * 0.115, 0.095, 0);
  }
  // Truss-to-Hull central mounting pylon
  const pylon = addPart(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.07), darkMetalMat));
  pylon.position.set(0, 0.052, 0);

  // 3. Four Dual-Wing Articulated Solar Array Gimbals (8 Large Detailed Solar Wings!)
  const solarPivots = [];
  const wingPositions = [-0.56, -0.36, 0.36, 0.56];
  const wingPanelGeo = new THREE.BoxGeometry(0.145, 0.005, 0.42);
  const mastGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.96, 10);

  wingPositions.forEach((xPos) => {
    const gimbal = new THREE.Group();
    gimbal.position.set(xPos, 0.095, 0);
    station.add(gimbal);

    // Rotary alpha/beta SARJ gimbal drum
    const drum = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.048, 20), goldFoilMat), gimbal);
    drum.rotation.z = Math.PI * 0.5;

    // Central telescoping mast
    const mast = addPart(new THREE.Mesh(mastGeo, titaniumMat), gimbal);
    mast.rotation.x = Math.PI * 0.5;

    // Fore & Aft solar array blankets
    const wingFore = addPart(new THREE.Mesh(wingPanelGeo, solarPanelMat), gimbal);
    wingFore.position.z = 0.265;
    const wingAft = addPart(new THREE.Mesh(wingPanelGeo, solarPanelMat), gimbal);
    wingAft.position.z = -0.265;

    solarPivots.push(gimbal);
  });

  // 4. White Thermal Radiator Panels (perpendicular to solar arrays)
  const radGeo = new THREE.BoxGeometry(0.11, 0.004, 0.24);
  [-0.18, 0.18].forEach((xPos) => {
    const rad = addPart(new THREE.Mesh(radGeo, radiatorMat));
    rad.position.set(xPos, 0.095, -0.17);
    rad.rotation.z = Math.PI * 0.18;
  });

  // 5. High-Gain Deep-Space Parabolic Dish (LatheGeometry + Tripod Feedhorn)
  const dishPts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const r = t * 0.095;
    const y = t * t * 0.036;
    dishPts.push(new THREE.Vector2(r, y));
  }
  const dishGroup = new THREE.Group();
  dishGroup.position.set(0, 0.165, -0.06);
  dishGroup.rotation.x = -0.35;
  station.add(dishGroup);

  addPart(new THREE.Mesh(new THREE.LatheGeometry(dishPts, 36), dishMat), dishGroup);
  const feedStem = addPart(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.068, 10), titaniumMat), dishGroup);
  feedStem.position.y = 0.034;
  const feedTip = addPart(new THREE.Mesh(new THREE.SphereGeometry(0.011, 14, 14), goldFoilMat), dishGroup);
  feedTip.position.y = 0.068;

  // 6. Crimson Cygnus Radio Transponder Strobe
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 14), beaconMat);
  beacon.position.set(0, 0.16, 0.21);
  station.add(beacon);

  // Orient station at a crisp 3/4 orbital flight attitude catching full sunlight at realistic LEO scale
  station.rotation.set(0.32, -0.44, 0.14);
  station.scale.setScalar(0.42);

  const fadeMaterials = [
    { mat: hullWhiteMat, baseOp: 1 },
    { mat: titaniumMat, baseOp: 1 },
    { mat: darkMetalMat, baseOp: 1 },
    { mat: goldFoilMat, baseOp: 1 },
    { mat: solarPanelMat, baseOp: 1 },
    { mat: radiatorMat, baseOp: 1 },
    { mat: cupolaGlassMat, baseOp: 1 },
    { mat: dishMat, baseOp: 1 },
    { mat: beaconMat, baseOp: 1 },
  ];

  return {
    group: station,
    fadeMaterials,
    update(elapsed) {
      // Gently feather solar array wings to track sunlight as the station orbits Earth
      const sunTrack = Math.sin(elapsed * 0.35) * 0.22 + 0.32;
      for (let i = 0; i < solarPivots.length; i++) {
        solarPivots[i].rotation.x = sunTrack;
      }
      // Subtle transponder pulse
      beaconMat.color.setHex(Math.sin(elapsed * 4.2) > 0.35 ? 0xff4646 : 0x7a1616);
    },
  };
}
