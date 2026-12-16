/**
 * Interactive 3D Three.js WNCORE MK-IV Analog FM Receiver in a Dark Fireplace Study.
 * Features:
 *  - Dark-lit nocturnal cabin study illuminated by a crackling masonry fireplace
 *    (soot-darkened procedural brickwork, oak mantel, forged iron grate, glowing
 *    ember coal bed, charred logs, 3-layer volumetric GLSL flames, rising sparks,
 *    and warm firelit dust motes)
 *  - Upgraded WNCORE MK-IV hardware: extruded beveled gunmetal chassis with brushed
 *    metal bump map, 3 exposed glowing glass vacuum tubes behind a brass guard rail,
 *    illuminated 88–108 MHz glass dial with sliding crimson needle, live audio-reactive
 *    S-meter VU gauge, knurled flywheel, flipping power switch & telescoping whip antenna
 *  - Weathered smoked-walnut desk with stoneware coffee mug, archival cassette & power cord
 *  - Real PCFShadowMap chiaroscuro firelight shadows + full EffectComposer post-processing
 *    (UnrealBloomPass + ChiaroscuroPostShader film grade/vignette/grain + OutputPass)
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  resolveStationPalette,
  computeDialNeedlePosition,
  computeFlywheelAngle,
  computeVuMeterAngle,
  computeDialBacklightIntensity,
  computeFireplaceFlicker,
  computeTuningPostFx,
  clampOrbitOffset,
  stepDampedValue,
} from '/card-dioramas-logic.js?v=6';

function detectSoftwareGl() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createWeatheredMetalTextures(maxAniso) {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  ctx.fillStyle = '#1e2228';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const v = 26 + ((y * 19) % 16);
    ctx.fillStyle = `rgba(${v + 8}, ${v + 11}, ${v + 15}, 0.24)`;
    ctx.fillRect(0, y, size, 1);
    const bv = 116 + ((y * 23) % 28);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 1);
  }

  for (let i = 0; i < 360; i++) {
    const x = (i * 113) % size;
    const y = (i * 197) % size;
    const r = 1 + (i % 5);
    ctx.fillStyle = i % 7 === 0 ? 'rgba(98, 56, 36, 0.24)' : 'rgba(138, 152, 168, 0.09)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = i % 2 === 0 ? 'rgba(170,170,170,0.22)' : 'rgba(84,84,84,0.24)';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createSmokedWalnutTextures(maxAniso) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bCtx = bc.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rCtx = rc.getContext('2d');

  ctx.fillStyle = '#23160f';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#929292';
  rCtx.fillRect(0, 0, size, size);

  const plankH = size / 4;
  for (let p = 0; p < 4; p++) {
    const py = p * plankH;
    const toneShift = (p % 2 === 0 ? 5 : -4) + ((p * 7) % 5);
    ctx.fillStyle = `rgb(${36 + toneShift}, ${23 + Math.round(toneShift * 0.6)}, ${15 + Math.round(toneShift * 0.4)})`;
    ctx.fillRect(0, py, size, plankH);

    // Organic walnut wood grain fibers
    for (let y = 0; y < plankH; y += 2) {
      const wave = Math.sin((py + y) * 0.14 + p * 2.1) * 0.5 + Math.cos((py + y) * 0.045) * 0.5;
      const alpha = 0.08 + Math.abs(wave) * 0.16;
      ctx.fillStyle = wave > 0 ? `rgba(68, 42, 24, ${alpha})` : `rgba(14, 8, 5, ${alpha * 1.1})`;
      ctx.fillRect(0, py + y, size, 2);

      const bv = Math.round(122 + wave * 24);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, py + y, size, 2);

      const rv = Math.round(128 - wave * 26);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(0, py + y, size, 2);
    }

    // Plank bevel seam
    ctx.fillStyle = 'rgba(7, 4, 3, 0.85)';
    ctx.fillRect(0, py, size, 3);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, py, size, 3);
    rCtx.fillStyle = '#e0e0e0';
    rCtx.fillRect(0, py, size, 3);
  }

  // Subtle knots & oil sheen wear
  for (let i = 0; i < 18; i++) {
    const kx = (i * 157 + 40) % size;
    const ky = (i * 93 + 24) % size;
    const kr = 8 + (i % 10);
    const g = ctx.createRadialGradient(kx, ky, 1, kx, ky, kr);
    g.addColorStop(0, 'rgba(12, 7, 4, 0.6)');
    g.addColorStop(0.6, 'rgba(48, 28, 16, 0.25)');
    g.addColorStop(1, 'rgba(30, 18, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(kx, ky, kr * 2.1, kr * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.4, 1.8);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.4, 1.8);
  bumpMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.4, 1.8);
  roughnessMap.anisotropy = maxAniso;

  return { map, bumpMap, roughnessMap };
}

function createHearthBrickTextures(maxAniso) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bCtx = bc.getContext('2d');

  // Deep ash mortar base
  ctx.fillStyle = '#141110';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, 0, size, size);

  const rows = 10;
  const cols = 5;
  const rowH = size / rows;
  const colW = size / cols;
  const mortar = 5;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset;
      const by = r * rowH;
      const seed = (r * 31 + col * 17 + 73) & 255;
      const red = 62 + (seed % 34);
      const grn = 36 + (seed % 18);
      const blu = 28 + (seed % 14);
      ctx.fillStyle = `rgb(${red},${grn},${blu})`;
      ctx.fillRect(bx + mortar * 0.5, by + mortar * 0.5, colW - mortar, rowH - mortar);

      // Soot smudge & brick grit
      ctx.fillStyle = seed % 3 === 0 ? 'rgba(12, 9, 8, 0.38)' : 'rgba(110, 62, 40, 0.14)';
      ctx.fillRect(bx + mortar, by + mortar, colW - mortar * 2, (rowH - mortar) * 0.45);

      const bv = 165 + (seed % 50);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(bx + mortar * 0.6, by + mortar * 0.6, colW - mortar * 1.2, rowH - mortar * 1.2);
    }
  }

  // Fine masonry pitting
  for (let i = 0; i < 600; i++) {
    const x = (i * 131) % size;
    const y = (i * 257) % size;
    const rad = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(130,90,65,0.1)';
    ctx.fillRect(x, y, rad, rad);
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(40,40,40,0.35)' : 'rgba(220,220,220,0.2)';
    bCtx.fillRect(x, y, rad, rad);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.6, 1.8);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.6, 1.8);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createDialScaleTexture(maxAniso) {
  const w = 1024;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#140b08');
  bg.addColorStop(0.5, '#26140c');
  bg.addColorStop(1, '#120907');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.56);
  glow.addColorStop(0, 'rgba(255, 162, 82, 0.28)');
  glow.addColorStop(0.65, 'rgba(232, 74, 48, 0.16)');
  glow.addColorStop(1, 'rgba(10, 6, 8, 0.65)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#f6cfa0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('WNCORE  MK-IV', 28, 36);
  ctx.fillStyle = '#ff6a52';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('FM 88–108 MHz  ·  CYGNUS BAND', w - 356, 36);

  ctx.strokeStyle = 'rgba(255, 194, 128, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 120);
  ctx.lineTo(w - 48, 120);
  ctx.moveTo(48, 186);
  ctx.lineTo(w - 48, 186);
  ctx.stroke();

  const padX = 56;
  const spanX = w - padX * 2;
  for (let step = 0; step <= 40; step++) {
    const t = step / 40;
    const x = padX + t * spanX;
    const isMajor = step % 4 === 0;
    const isMid = step % 2 === 0;
    ctx.strokeStyle = isMajor ? '#ffe0b5' : 'rgba(255, 188, 122, 0.55)';
    ctx.lineWidth = isMajor ? 2.5 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x, 120);
    ctx.lineTo(x, 120 - (isMajor ? 28 : isMid ? 18 : 11));
    ctx.stroke();

    if (isMajor) {
      const freqVal = 88 + (step / 4) * 2;
      ctx.fillStyle = '#ffe5c2';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(freqVal), x, 80);
    }
  }

  const stationFreqs = [90.2, 94.2, 98.2, 102.2, 106.2];
  stationFreqs.forEach((f, idx) => {
    const t = (f - 88) / 20;
    const x = padX + t * spanX;
    ctx.fillStyle = '#ff4b4b';
    ctx.fillRect(x - 3, 186, 6, 22);
    ctx.fillStyle = '#ff9d7a';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`CH${idx + 1}`, x, 232);
  });

  for (let i = 0; i <= 50; i++) {
    const x = padX + (i / 50) * spanX;
    ctx.strokeStyle = 'rgba(255, 140, 88, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 186);
    ctx.lineTo(x, 186 - (i % 5 === 0 ? 15 : 8));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createVuMeterTexture(maxAniso) {
  const w = 320;
  const h = 220;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.85, 10, w * 0.5, h * 0.6, w * 0.72);
  bg.addColorStop(0, '#3e2313');
  bg.addColorStop(0.65, '#1d120c');
  bg.addColorStop(1, '#100a08');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.94;
  const r = 136;
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#f5cb92';
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.18, Math.PI * 1.66);
  ctx.stroke();

  ctx.strokeStyle = '#ff4444';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.66, Math.PI * 1.82);
  ctx.stroke();

  const labels = ['1', '3', '5', '7', '9', '+20'];
  labels.forEach((lbl, idx) => {
    const a = Math.PI * (1.2 + (idx / (labels.length - 1)) * 0.6);
    const x1 = cx + Math.cos(a) * (r - 12);
    const y1 = cy + Math.sin(a) * (r - 12);
    const x2 = cx + Math.cos(a) * (r + 8);
    const y2 = cy + Math.sin(a) * (r + 8);
    ctx.strokeStyle = idx >= 4 ? '#ff5555' : '#ffe0b0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.fillStyle = idx >= 4 ? '#ff6a6a' : '#ffe0b5';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30));
  });

  ctx.fillStyle = 'rgba(255, 212, 162, 0.85)';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('S-METER  dB', cx, h * 0.72);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSpeakerGrilleTexture(maxAniso) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#14171c';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#040506';
  const step = 12;
  for (let y = 8; y < size; y += step) {
    for (let x = 8; x < size; x += step) {
      ctx.beginPath();
      ctx.arc(x + ((y / step) % 2 ? 3 : 0), y, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 64, 14, 128, 64, 118);
  g.addColorStop(0, 'rgba(0,0,0,0.92)');
  g.addColorStop(0.62, 'rgba(0,0,0,0.52)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Custom Chiaroscuro Film Post-Processing Shader:
 * Deepens nocturnal ambient occlusion shadow contrast, applies dynamic radial +
 * horizontal RF-carrier chromatic aberration during FM dial tuning, and layers
 * luminance-weighted dual-octave 24fps 35mm silver-halide film grain.
 */
const ChiaroscuroPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uWarmth: { value: 0.55 },
    uAberration: { value: 0.0022 },
    uHorizontalSplit: { value: 0.0 },
    uGrainIntensity: { value: 0.046 },
    uTuningActivity: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uWarmth;
    uniform float uAberration;
    uniform float uHorizontalSplit;
    uniform float uGrainIntensity;
    uniform float uTuningActivity;
    varying vec2 vUv;

    float hashGrain(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float radial = dot(centered, centered);

      // Dynamic dial-tuning chromatic aberration: radial optical dispersion + horizontal RF drift
      float scanWave = 0.85 + 0.32 * sin(vUv.y * 195.0 + uTime * 31.0);
      vec2 radialDisp = centered * uAberration * (0.45 + radial * 1.65);
      vec2 rfDisp = vec2(uHorizontalSplit * scanWave, 0.0);
      vec2 caOffset = radialDisp + rfDisp;

      vec2 uvR = clamp(vUv + caOffset, 0.001, 0.999);
      vec2 uvB = clamp(vUv - caOffset, 0.001, 0.999);
      float rCh = texture2D(tDiffuse, uvR).r;
      float gCh = texture2D(tDiffuse, vUv).g;
      float bCh = texture2D(tDiffuse, uvB).b;
      vec3 col = vec3(rCh, gCh, bCh);

      // Deep chiaroscuro shadow-toe curve complementing GTAO ambient occlusion crevices
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 darkLift = mix(vec3(0.93, 0.95, 1.05), vec3(1.07, 0.98, 0.88), smoothstep(0.05, 0.48, luma));
      col *= darkLift;
      col = mix(col * col * 1.18, col, smoothstep(0.015, 0.24, luma));

      // Subtle warm hearth bounce tint
      col *= mix(vec3(1.0), vec3(1.06, 0.98, 0.91), uWarmth * 0.36);

      // Cinematic dark vignette (floor 0.48 preserves crackling left fireplace & brickwork)
      float vig = smoothstep(0.96, 0.18, length(centered * vec2(1.08, 1.2)));
      col *= mix(0.48, 1.0, vig);

      // Dual-octave 24fps cinematic 35mm silver-halide film grain (richer in shadows/midtones)
      float filmTick = floor(uTime * 24.0);
      float fineG = hashGrain(vUv * 680.0 + vec2(filmTick * 17.3, filmTick * 31.7));
      float coarseG = hashGrain(floor(vUv * 320.0) + vec2(filmTick * 11.1, filmTick * 7.9));
      float organicGrain = (fineG * 0.65 + coarseG * 0.35) - 0.5;
      float grainWeight = mix(1.22, 0.38, smoothstep(0.14, 0.85, luma));
      // Subtle warm chroma film grain variation
      vec3 grainTint = vec3(1.04, 1.0, 0.94);
      col += organicGrain * uGrainIntensity * grainWeight * grainTint;

      // Subtle transient RF scan shimmer only when actively tuning between stations
      float rfLine = (sin(vUv.y * 340.0 + uTime * 42.0) * 0.5 + 0.5) * uTuningActivity * 0.035;
      col += vec3(rfLine * 0.9, rfLine * 0.55, rfLine * 0.35);

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

// Reusable scratchpad colors (zero GC in loop)
const _rimCol = new THREE.Color();
const _targetRimCol = new THREE.Color();
const _fireLowCol = new THREE.Color(0xe64d14);
const _fireHighCol = new THREE.Color(0xff9b42);
const _fireLiveCol = new THREE.Color();

export function createRadioDeck3D(canvasEl, { prefersReduced = false, postFx = {}, onInteract } = {}) {
  const postFxCfg = {
    filmGrain: Number.isFinite(postFx.filmGrain) ? postFx.filmGrain : 0.046,
    baseAberration: Number.isFinite(postFx.baseAberration) ? postFx.baseAberration : 0.0022,
    tuningAberrationPeak: Number.isFinite(postFx.tuningAberrationPeak) ? postFx.tuningAberrationPeak : 0.0165,
    aoBlendIntensity: Number.isFinite(postFx.aoBlendIntensity) ? postFx.aoBlendIntensity : 1.32,
    aoRadius: Number.isFinite(postFx.aoRadius) ? postFx.aoRadius : 0.44,
    aoDistanceExponent: Number.isFinite(postFx.aoDistanceExponent) ? postFx.aoDistanceExponent : 1.65,
    aoThickness: Number.isFinite(postFx.aoThickness) ? postFx.aoThickness : 1.15,
    aoScale: Number.isFinite(postFx.aoScale) ? postFx.aoScale : 1.28,
  };
  const noop = {
    setRadioState: () => {},
    renderTick: () => {},
    resize: () => {},
    getState: () => ({ freq: 90.2, isPowered: false, mounted: false }),
    dispose: () => {},
  };
  if (!canvasEl || prefersReduced) return noop;

  const isSoftwareGl = detectSoftwareGl();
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
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (isSoftwareGl) {
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
  }

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);

  const scene = new THREE.Scene();
  const initPal = resolveStationPalette(90.2);
  scene.background = new THREE.Color(0x0a0605);
  scene.fog = new THREE.FogExp2(0x0c0705, 0.032);

  // Restrained studio IBL so dark shadows remain rich and metallic rims still glint
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 45);
  camera.position.set(1.12, 1.84, 6.08);
  camera.lookAt(-0.56, 1.06, -0.35);

  // ── LIGHTING RIG (DARK NOCTURNAL STUDY + CRACKLING HEARTH SHADOWS) ──────
  const hemiLight = new THREE.HemisphereLight(0x202b44, 0x0a0503, 0.18);
  scene.add(hemiLight);

  // Primary directional-cone hearth firelight casting dramatic dark chiaroscuro shadows
  const fireSpotLight = new THREE.SpotLight(0xff7222, 28, 17, 0.94, 0.46, 1.55);
  fireSpotLight.position.set(-2.85, 1.24, -2.55);
  fireSpotLight.target.position.set(0.95, 0.58, 0.52);
  fireSpotLight.castShadow = true;
  fireSpotLight.shadow.mapSize.set(isSoftwareGl ? 512 : 1024, isSoftwareGl ? 512 : 1024);
  fireSpotLight.shadow.camera.near = 0.6;
  fireSpotLight.shadow.camera.far = 16;
  fireSpotLight.shadow.bias = -0.0006;
  fireSpotLight.shadow.normalBias = 0.025;
  scene.add(fireSpotLight);
  scene.add(fireSpotLight.target);

  // Local flickering firebox point light illuminating brickwork, charred logs & mantel
  const hearthPointLight = new THREE.PointLight(0xff681a, 16, 12.5, 1.72);
  hearthPointLight.position.set(-2.78, 1.14, -2.42);
  scene.add(hearthPointLight);

  // Cool nocturnal moonlight rim from unseen right window carving radio metallic edges
  _rimCol.setHex(initPal.rimColor);
  _targetRimCol.copy(_rimCol);
  const rimLight = new THREE.DirectionalLight(initPal.rimColor, 0.64);
  rimLight.position.set(4.2, 4.4, -1.8);
  scene.add(rimLight);

  // Subtle cool front fill so dark gunmetal dial & faceplate stay readable in standby
  const frontFill = new THREE.DirectionalLight(0x6e82a8, 0.2);
  frontFill.position.set(2.4, 2.2, 4.8);
  scene.add(frontFill);

  // Warm internal dial spill light onto knobs & smoked-walnut desk
  const dialSpillLight = new THREE.PointLight(0xff7838, 0.52, 4.2, 1.85);
  dialSpillLight.position.set(0.92, 1.12, 1.62);
  scene.add(dialSpillLight);

  // ── POST-PROCESSING PIPELINE (GTAO Shadows + Bloom + 35mm Film/CA Grade) ──
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Ground-Truth Ambient Occlusion (GTAOPass) for deep physical crevice & contact shadows
  const gtaoPass = new GTAOPass(scene, camera, 512, 320);
  gtaoPass.output = GTAOPass.OUTPUT.Default;
  gtaoPass.blendIntensity = postFxCfg.aoBlendIntensity;
  gtaoPass.updateGtaoMaterial({
    radius: postFxCfg.aoRadius,
    distanceExponent: postFxCfg.aoDistanceExponent,
    thickness: postFxCfg.aoThickness,
    distanceFallOff: 0.85,
    scale: postFxCfg.aoScale,
    samples: isSoftwareGl ? 8 : 16,
  });
  gtaoPass.updatePdMaterial({
    lumaPhi: 8.5,
    depthPhi: 2.0,
    normalPhi: 3.0,
    radius: 3.5,
    radiusExponent: 1.5,
    rings: 2,
    samples: isSoftwareGl ? 8 : 16,
  });
  // Exclude additive flame quads, sparks, dust motes & optical glass from solid AO GBuffer
  gtaoPass._overrideVisibility = function () {
    const sc = this.scene;
    const cache = this._visibilityCache;
    sc.traverse((obj) => {
      if (
        obj.visible &&
        (obj.isPoints || obj.isLine || obj.isLine2 || obj.userData?.skipGtao)
      ) {
        obj.visible = false;
        cache.push(obj);
      }
    });
  };
  composer.addPass(gtaoPass);

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(320, 180), 0.28, 0.42, 1.18);
  composer.addPass(bloomPass);

  const filmGradePass = new ShaderPass(ChiaroscuroPostShader);
  filmGradePass.uniforms.uAberration.value = postFxCfg.baseAberration;
  filmGradePass.uniforms.uGrainIntensity.value = postFxCfg.filmGrain;
  composer.addPass(filmGradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // ── PROCEDURAL PBR TEXTURES & MATERIALS ─────────────────────────────────
  const metalTex = createWeatheredMetalTextures(maxAniso);
  const walnutTex = createSmokedWalnutTextures(maxAniso);
  const brickTex = createHearthBrickTextures(maxAniso);
  const dialMap = createDialScaleTexture(maxAniso);
  const vuMap = createVuMeterTexture(maxAniso);
  const grilleMap = createSpeakerGrilleTexture(maxAniso);
  const shadowTex = createContactShadowTexture();

  const chassisMat = new THREE.MeshStandardMaterial({
    map: metalTex.map,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.018,
    color: 0x383e48,
    roughness: 0.52,
    metalness: 0.76,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    roughness: 0.4,
    metalness: 0.84,
  });
  const brushedAluminumMat = new THREE.MeshPhysicalMaterial({
    color: 0xbcc6d4,
    roughness: 0.22,
    metalness: 0.94,
    clearcoat: 0.28,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x0f1014,
    roughness: 0.92,
    metalness: 0.04,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a65a,
    roughness: 0.28,
    metalness: 0.9,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xf23d3d,
    emissive: 0xe83838,
    emissiveIntensity: 2.1,
    roughness: 0.28,
    metalness: 0.2,
  });
  const deskMat = new THREE.MeshStandardMaterial({
    map: walnutTex.map,
    bumpMap: walnutTex.bumpMap,
    bumpScale: 0.028,
    roughnessMap: walnutTex.roughnessMap,
    roughness: 0.54,
    metalness: 0.06,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bumpMap,
    bumpScale: 0.095,
    color: 0xa68574,
    roughness: 0.9,
    metalness: 0.04,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e1917,
    roughness: 0.88,
    metalness: 0.08,
  });
  const sootMat = new THREE.MeshStandardMaterial({
    color: 0x0b0806,
    roughness: 0.96,
    metalness: 0.02,
  });
  const plasterWallMat = new THREE.MeshStandardMaterial({
    color: 0x1c1512,
    roughness: 0.92,
    metalness: 0.02,
  });
  const darkTimberMat = new THREE.MeshStandardMaterial({
    map: walnutTex.map,
    bumpMap: walnutTex.bumpMap,
    bumpScale: 0.024,
    color: 0x452d1f,
    roughness: 0.72,
    metalness: 0.04,
  });
  const forgedIronMat = new THREE.MeshStandardMaterial({
    color: 0x161618,
    roughness: 0.58,
    metalness: 0.82,
  });

  // ── 1. DARK-LIT CABIN STUDY ROOM & SMOKED WALNUT DESK ───────────────────
  const desk = new THREE.Mesh(new THREE.BoxGeometry(14, 0.34, 7.6), deskMat);
  desk.position.set(0, -0.17, 0.6);
  desk.receiveShadow = true;
  scene.add(desk);

  // Deep contact shadow anchoring radio feet onto walnut desk (reinforces GTAO crevices)
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.84,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.55, 2.4), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.rotation.z = 0.26;
  contactShadow.position.set(1.08, 0.006, 0.52);
  contactShadow.userData.skipGtao = true;
  scene.add(contactShadow);

  // Enclosed dark study walls (back wall + wainscot + side return walls)
  const roomGroup = new THREE.Group();
  scene.add(roomGroup);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), plasterWallMat);
  backWall.position.set(0, 3.3, -4.18);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(18, 2.25, 0.1), darkTimberMat);
  wainscot.position.set(0, 0.85, -4.14);
  wainscot.receiveShadow = true;
  roomGroup.add(wainscot);

  const chairRail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 0.16), darkTimberMat);
  chairRail.position.set(0, 1.98, -4.11);
  roomGroup.add(chairRail);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), plasterWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-6.4, 3.3, -0.4);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), plasterWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(6.4, 3.3, -0.4);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  // Dark timber study bookshelf on right rear wall for architectural depth
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(2.95, 0.1, -3.72);
  roomGroup.add(shelfGroup);
  const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 4.1, 0.08), darkTimberMat);
  shelfBack.position.set(0, 2.05, -0.22);
  shelfGroup.add(shelfBack);
  for (const sx of [-1.12, 1.12]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.1, 0.5), darkTimberMat);
    side.position.set(sx, 2.05, 0);
    shelfGroup.add(side);
  }
  for (let sy = 0.65; sy <= 3.75; sy += 0.78) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.07, 0.48), darkTimberMat);
    board.position.set(0, sy, 0);
    shelfGroup.add(board);
  }
  // Instanced cloth-bound archival volumes on bookshelf
  const bookGeo = new THREE.BoxGeometry(0.11, 0.56, 0.34);
  const bookMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.04 });
  const booksMesh = new THREE.InstancedMesh(bookGeo, bookMat, 36);
  const bookDummy = new THREE.Object3D();
  const bookCol = new THREE.Color();
  const bookPalette = [0x3d1c18, 0x1e2833, 0x2f251b, 0x263024, 0x452c1c, 0x1e1b26];
  let bIdx = 0;
  for (let row = 0; row < 4; row++) {
    const baseY = 0.69 + row * 0.78;
    for (let k = 0; k < 9 && bIdx < 36; k++) {
      const hScale = 0.76 + ((bIdx * 19) % 10) * 0.036;
      const tilt = k === 8 ? -0.14 : ((bIdx % 5) - 2) * 0.015;
      bookDummy.position.set(-0.9 + k * 0.215, baseY + (0.56 * hScale) / 2, 0.02);
      bookDummy.rotation.set(0, ((bIdx % 3) - 1) * 0.05, tilt);
      bookDummy.scale.set(0.85 + (bIdx % 4) * 0.14, hScale, 0.9 + (bIdx % 3) * 0.07);
      bookDummy.updateMatrix();
      booksMesh.setMatrixAt(bIdx, bookDummy.matrix);
      bookCol.setHex(bookPalette[bIdx % bookPalette.length]);
      booksMesh.setColorAt(bIdx, bookCol);
      bIdx++;
    }
  }
  booksMesh.instanceMatrix.needsUpdate = true;
  if (booksMesh.instanceColor) booksMesh.instanceColor.needsUpdate = true;
  shelfGroup.add(booksMesh);

  // ── 2. CRACKLING MASONRY HEARTH FIREPLACE (UNOBSTRUCTED LEFT-THIRD) ─────
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(-3.15, 0.02, -3.15);
  hearthGroup.rotation.y = 0.42;
  scene.add(hearthGroup);

  // Raised stone hearth slab
  const hearthSlab = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.22, 1.38), darkStoneMat);
  hearthSlab.position.set(0, 0.11, 0.16);
  hearthSlab.receiveShadow = true;
  hearthGroup.add(hearthSlab);

  // Left & right masonry brick piers flanking firebox opening
  for (const px of [-1.24, 1.24]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.38, 1.05), brickMat);
    pier.position.set(px, 1.4, -0.05);
    pier.receiveShadow = true;
    hearthGroup.add(pier);
  }

  // Corbelled brick lintel & upper chimney breast
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.52, 1.12), brickMat);
  lintel.position.set(0, 2.46, -0.02);
  hearthGroup.add(lintel);

  const chimneyBreast = new THREE.Mesh(new THREE.BoxGeometry(2.96, 3.2, 0.96), brickMat);
  chimneyBreast.position.set(0, 4.32, -0.1);
  hearthGroup.add(chimneyBreast);

  // Heavy smoked-oak mantelpiece shelf + leaning frame & glowing taper candle
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.18, 1.32), darkTimberMat);
  mantel.position.set(0, 2.79, 0.08);
  hearthGroup.add(mantel);

  const candleBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.062, 0.34, 12),
    new THREE.MeshStandardMaterial({ color: 0xd8c7a6, roughness: 0.72 })
  );
  candleBody.position.set(1.16, 3.05, 0.38);
  hearthGroup.add(candleBody);

  const candleFlameMat = new THREE.MeshBasicMaterial({ color: 0xffc66b });
  const candleFlame = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 8), candleFlameMat);
  candleFlame.position.set(1.16, 3.28, 0.38);
  hearthGroup.add(candleFlame);

  const mantelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.94, 0.05), darkTimberMat);
  mantelFrame.position.set(-0.85, 3.34, 0.14);
  mantelFrame.rotation.x = -0.12;
  hearthGroup.add(mantelFrame);

  // Soot-darkened firebox interior chamber
  const fireback = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.15, 0.14), sootMat);
  fireback.position.set(0, 1.28, -0.52);
  hearthGroup.add(fireback);

  // Forged iron fire grate bars (InstancedMesh)
  const grateBarGeo = new THREE.BoxGeometry(0.055, 0.055, 0.62);
  const grateBars = new THREE.InstancedMesh(grateBarGeo, forgedIronMat, 7);
  const grateDummy = new THREE.Object3D();
  for (let i = 0; i < 7; i++) {
    grateDummy.position.set(-0.66 + i * 0.22, 0.34, -0.02);
    grateDummy.updateMatrix();
    grateBars.setMatrixAt(i, grateDummy.matrix);
  }
  grateBars.instanceMatrix.needsUpdate = true;
  hearthGroup.add(grateBars);

  const grateFrontRail = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 0.06), forgedIronMat);
  grateFrontRail.position.set(0, 0.36, 0.28);
  hearthGroup.add(grateFrontRail);

  // Pulsing incandescent ember coal bed shader
  const emberBedMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float mask = smoothstep(1.05, 0.12, length(c * vec2(0.92, 1.12)));
        float n1 = noise2(vUv * 12.0 + vec2(0.0, uTime * 0.35));
        float n2 = noise2(vUv * 26.0 - vec2(uTime * 0.22, 0.0));
        float pulse = 0.72 + 0.28 * sin(uTime * 3.1 + n1 * 6.28);
        float heat = clamp((n1 * 0.65 + n2 * 0.45) * mask * pulse * uIntensity, 0.0, 1.6);
        vec3 ash = vec3(0.06, 0.03, 0.02);
        vec3 coal = vec3(1.15, 0.24, 0.03);
        vec3 core = vec3(2.6, 1.25, 0.28);
        vec3 col = mix(ash, coal, smoothstep(0.12, 0.58, heat));
        col = mix(col, core, smoothstep(0.55, 1.1, heat));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const emberBed = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.72), emberBedMat);
  emberBed.rotation.x = -Math.PI / 2;
  emberBed.position.set(0, 0.26, -0.02);
  hearthGroup.add(emberBed);

  // 3 charred firewood logs stacked over the glowing embers
  const charredLogMat = new THREE.MeshStandardMaterial({
    color: 0x1e130d,
    emissive: 0xd9420a,
    emissiveIntensity: 0.42,
    roughness: 0.94,
    metalness: 0.02,
  });
  const logSpecs = [
    { pos: [-0.14, 0.46, -0.05], rot: [0.06, 0.26, Math.PI / 2 + 0.08], r: 0.12, len: 1.24 },
    { pos: [0.16, 0.49, 0.06], rot: [-0.08, -0.34, Math.PI / 2 - 0.14], r: 0.11, len: 1.16 },
    { pos: [0.02, 0.62, -0.14], rot: [0.14, 0.12, Math.PI / 2 + 0.24], r: 0.095, len: 1.02 },
  ];
  for (const lg of logSpecs) {
    const logMesh = new THREE.Mesh(new THREE.CylinderGeometry(lg.r * 0.88, lg.r, lg.len, 10), charredLogMat);
    logMesh.position.set(...lg.pos);
    logMesh.rotation.set(...lg.rot);
    hearthGroup.add(logMesh);
  }

  // 3-Layer Volumetric GLSL Fireplace Flame Tongues (vivid amber-gold core -> crimson tips)
  const flameUniforms = {
    uTime: { value: 0 },
    uEnergy: { value: 1.0 },
  };
  const createFlameMaterial = (phaseOffset, brightness) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: flameUniforms.uTime,
        uEnergy: flameUniforms.uEnergy,
        uPhase: { value: phaseOffset },
        uBright: { value: brightness },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float sway = sin(uTime * 4.8 + uv.y * 5.2 + uPhase) * 0.09 * uv.y;
          p.x += sway;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uEnergy;
        uniform float uPhase;
        uniform float uBright;
        varying vec2 vUv;

        float h21(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x),
            mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p) {
          float s = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            s += vnoise(p) * a;
            p *= 2.04;
            a *= 0.5;
          }
          return s;
        }

        void main() {
          vec2 uv = vUv;
          float dx = (uv.x - 0.5) * 2.0;
          float t = uTime * 2.35 + uPhase;

          // Multi-tongue rising flame turbulence
          float turb = fbm(vec2(uv.x * 4.4 + uPhase * 0.4, uv.y * 3.1 - t));
          float wisps = fbm(vec2(uv.x * 8.6 - uPhase, uv.y * 6.0 - t * 1.45));

          // Tapered hearth silhouette with lively flickering tips
          float widthProfile = mix(0.84, 0.14, pow(uv.y, 0.85));
          float radial = abs(dx + (turb - 0.5) * 0.52 * (0.35 + uv.y));
          float shape = 1.0 - smoothstep(widthProfile * 0.25, widthProfile, radial);
          float vertFade = smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.18 + turb * 0.42, uv.y);

          float density = clamp(shape * vertFade * (0.58 + turb * 0.65 + wisps * 0.35), 0.0, 1.5);
          if (density < 0.03) discard;

          vec3 crimson = vec3(0.95, 0.14, 0.015);
          vec3 orange = vec3(1.42, 0.44, 0.045);
          vec3 goldCore = vec3(1.88, 1.18, 0.34);

          vec3 col = mix(crimson, orange, smoothstep(0.18, 0.64, density));
          col = mix(col, goldCore, smoothstep(0.64, 1.18, density) * (1.0 - uv.y * 0.68));

          float alpha = clamp(density * 0.88, 0.0, 0.92);
          gl_FragColor = vec4(col * uBright * uEnergy, alpha);
        }
      `,
    });

  const flameMatA = createFlameMaterial(0.0, 0.94);
  const flameMatB = createFlameMaterial(2.15, 0.78);
  const flameMatC = createFlameMaterial(4.3, 0.66);

  const flamePlaneA = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 2.08, 8, 12), flameMatA);
  flamePlaneA.position.set(0.0, 1.24, 0.04);
  flamePlaneA.userData.skipGtao = true;
  hearthGroup.add(flamePlaneA);

  const flamePlaneB = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 1.88, 8, 12), flameMatB);
  flamePlaneB.position.set(-0.1, 1.18, 0.12);
  flamePlaneB.rotation.y = 0.32;
  flamePlaneB.userData.skipGtao = true;
  hearthGroup.add(flamePlaneB);

  const flamePlaneC = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 1.78, 8, 12), flameMatC);
  flamePlaneC.position.set(0.12, 1.14, -0.06);
  flamePlaneC.rotation.y = -0.34;
  flamePlaneC.userData.skipGtao = true;
  hearthGroup.add(flamePlaneC);

  // Rising luminous fireplace sparks (42 instances)
  const sparkCount = 42;
  const sparkGeo = new THREE.SphereGeometry(0.017, 6, 5);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparksMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  sparksMesh.userData.skipGtao = true;
  const sparkSeeds = Array.from({ length: sparkCount }, (_, i) => ({
    x0: (((i * 37) % 100) / 100 - 0.5) * 1.18,
    z0: (((i * 53) % 100) / 100 - 0.5) * 0.42,
    speed: 0.42 + ((i * 19) % 10) * 0.08,
    phase: ((i * 71) % 100) / 100,
    drift: 0.08 + ((i * 13) % 7) * 0.03,
    size: 0.65 + ((i * 29) % 10) * 0.08,
  }));
  hearthGroup.add(sparksMesh);

  // Warm firelit room dust motes drifting across the dark cabin air (48 instances)
  const moteCount = 48;
  const moteGeo = new THREE.SphereGeometry(0.014, 5, 4);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xffc68a,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  motesMesh.userData.skipGtao = true;
  const moteSeeds = Array.from({ length: moteCount }, (_, i) => ({
    x: (((i * 73) % 100) / 100 - 0.5) * 6.8,
    y: 0.35 + (((i * 41) % 100) / 100) * 3.1,
    z: -2.4 + (((i * 29) % 100) / 100) * 4.4,
    phase: i * 1.37,
    speed: 0.25 + (i % 6) * 0.08,
  }));
  scene.add(motesMesh);

  const particleDummy = new THREE.Object3D();

  // ── 3. COMPOSITE 3D WNCORE MK-IV ANALOG RADIO UNIT (RIGHT FOREGROUND) ───
  const radioGroup = new THREE.Group();
  radioGroup.position.set(1.08, 0, 0.52);
  radioGroup.rotation.y = -0.26;
  scene.add(radioGroup);

  // 4 rubber isolation feet grounded at y = 0
  for (const [fx, fz] of [
    [-1.42, -0.58],
    [1.42, -0.58],
    [-1.42, 0.58],
    [1.42, 0.58],
  ]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.09, 14), rubberMat);
    foot.position.set(fx, 0.045, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    radioGroup.add(foot);
  }

  // Extruded beveled main chassis shell
  const bodyW = 3.36;
  const bodyH = 1.62;
  const bodyD = 1.38;
  const cornerR = 0.09;
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-bodyW / 2 + cornerR, -bodyH / 2);
  bodyShape.lineTo(bodyW / 2 - cornerR, -bodyH / 2);
  bodyShape.quadraticCurveTo(bodyW / 2, -bodyH / 2, bodyW / 2, -bodyH / 2 + cornerR);
  bodyShape.lineTo(bodyW / 2, bodyH / 2 - cornerR);
  bodyShape.quadraticCurveTo(bodyW / 2, bodyH / 2, bodyW / 2 - cornerR, bodyH / 2);
  bodyShape.lineTo(-bodyW / 2 + cornerR, bodyH / 2);
  bodyShape.quadraticCurveTo(-bodyW / 2, bodyH / 2, -bodyW / 2, bodyH / 2 - cornerR);
  bodyShape.lineTo(-bodyW / 2, -bodyH / 2 + cornerR);
  bodyShape.quadraticCurveTo(-bodyW / 2, -bodyH / 2, -bodyW / 2 + cornerR, -bodyH / 2);

  const chassisGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: bodyD,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 3,
  });
  chassisGeo.center();
  const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
  chassisMesh.position.y = 0.09 + bodyH / 2;
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  radioGroup.add(chassisMesh);

  const frontZ = bodyD / 2 + 0.055;
  const centerY = 0.09 + bodyH / 2;
  const topY = centerY + bodyH / 2 + 0.045;

  // Recessed brushed dark aluminum faceplate frame
  const faceplate = new THREE.Mesh(new THREE.BoxGeometry(3.16, 1.44, 0.05), bezelMat);
  faceplate.position.set(0, centerY, frontZ);
  faceplate.receiveShadow = true;
  radioGroup.add(faceplate);

  // Protective side rack grab handles
  for (const sx of [-1, 1]) {
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.56, centerY - 0.5, frontZ + 0.01),
      new THREE.Vector3(sx * 1.66, centerY - 0.42, frontZ + 0.22),
      new THREE.Vector3(sx * 1.66, centerY + 0.42, frontZ + 0.22),
      new THREE.Vector3(sx * 1.56, centerY + 0.5, frontZ + 0.01),
    ]);
    const handle = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 18, 0.032, 10, false),
      brushedAluminumMat
    );
    handle.castShadow = true;
    radioGroup.add(handle);
  }

  // Top cooling louver slats (InstancedMesh, shifted right to make room for exposed tubes)
  const slatGeo = new THREE.BoxGeometry(1.38, 0.024, 0.06);
  const slats = new THREE.InstancedMesh(slatGeo, bezelMat, 8);
  const slatDummy = new THREE.Object3D();
  for (let i = 0; i < 8; i++) {
    slatDummy.position.set(0.58, topY + 0.005, -0.36 + i * 0.1);
    slatDummy.updateMatrix();
    slats.setMatrixAt(i, slatDummy.matrix);
  }
  slats.instanceMatrix.needsUpdate = true;
  radioGroup.add(slats);

  // ── 3B. EXPOSED GLOWING GLASS VACUUM TUBES + BRASS GUARD RAIL ───────────
  const tubeDeck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.035, 0.52), bezelMat);
  tubeDeck.position.set(-0.84, topY + 0.01, -0.04);
  tubeDeck.castShadow = true;
  radioGroup.add(tubeDeck);

  const tubeFilamentMat = new THREE.MeshStandardMaterial({
    color: 0xffa85c,
    emissive: 0xff5a14,
    emissiveIntensity: 1.45,
    roughness: 0.25,
  });
  const tubeGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe8d2,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const tubeCageMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f47,
    roughness: 0.45,
    metalness: 0.85,
  });

  const tubePositions = [-1.22, -0.84, -0.46];
  for (const tx of tubePositions) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, topY + 0.025, -0.04);

    // Ceramic socket collar
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.07, 16), brassMat);
    socket.position.y = 0.035;
    socket.castShadow = true;
    tGroup.add(socket);

    // Inner metal anode cage
    const anode = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.22, 10), tubeCageMat);
    anode.position.y = 0.17;
    tGroup.add(anode);

    // Glowing tungsten heater filament core
    const filament = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.16, 8), tubeFilamentMat);
    filament.position.y = 0.18;
    tGroup.add(filament);

    // Outer glass vacuum capsule + pinched tip
    const glassBody = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.3, 18), tubeGlassMat);
    glassBody.position.y = 0.22;
    glassBody.renderOrder = 3;
    glassBody.userData.skipGtao = true;
    tGroup.add(glassBody);

    const glassDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      tubeGlassMat
    );
    glassDome.position.y = 0.37;
    glassDome.renderOrder = 3;
    glassDome.userData.skipGtao = true;
    tGroup.add(glassDome);

    const getterTip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.045, 10), brushedAluminumMat);
    getterTip.position.y = 0.47;
    tGroup.add(getterTip);

    radioGroup.add(tGroup);
  }

  // Brass guard bar arching across the 3 vacuum tubes
  const guardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.42, topY + 0.02, 0.16),
    new THREE.Vector3(-1.42, topY + 0.38, 0.16),
    new THREE.Vector3(-0.26, topY + 0.38, 0.16),
    new THREE.Vector3(-0.26, topY + 0.02, 0.16),
  ]);
  const tubeGuard = new THREE.Mesh(new THREE.TubeGeometry(guardCurve, 22, 0.016, 8, false), brassMat);
  tubeGuard.castShadow = true;
  radioGroup.add(tubeGuard);

  // Subtle warm glow from the 3 vacuum tubes onto top deck
  const tubeSpillLight = new THREE.PointLight(0xff6b22, 1.35, 2.2, 2.0);
  tubeSpillLight.position.set(-0.84, topY + 0.36, -0.02);
  radioGroup.add(tubeSpillLight);

  // ── 4. ILLUMINATED 88–108 MHz DIAL + SLIDING PHYSICAL CRIMSON NEEDLE ────
  const dialW = 2.02;
  const dialH = 0.5;
  const dialX = -0.38;
  const dialY = centerY + 0.34;

  const dialBezel = new THREE.Mesh(new THREE.BoxGeometry(dialW + 0.1, dialH + 0.09, 0.06), bezelMat);
  dialBezel.position.set(dialX, dialY, frontZ + 0.02);
  radioGroup.add(dialBezel);

  const dialFaceMat = new THREE.MeshStandardMaterial({
    map: dialMap,
    emissiveMap: dialMap,
    emissive: new THREE.Color(0xffb478),
    emissiveIntensity: 0.48,
    roughness: 0.45,
    metalness: 0.05,
  });
  const dialFace = new THREE.Mesh(new THREE.PlaneGeometry(dialW, dialH), dialFaceMat);
  dialFace.position.set(dialX, dialY, frontZ + 0.052);
  dialFace.material.polygonOffset = true;
  dialFace.material.polygonOffsetFactor = -1;
  radioGroup.add(dialFace);

  const railWire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, dialW - 0.06, 6), brassMat);
  railWire.rotation.z = Math.PI / 2;
  railWire.position.set(dialX, dialY + 0.05, frontZ + 0.065);
  radioGroup.add(railWire);

  const dialSpan = dialW - 0.22;
  const needleGroup = new THREE.Group();
  needleGroup.position.set(dialX + computeDialNeedlePosition(90.2, dialSpan), dialY, frontZ + 0.072);
  const needleBlade = new THREE.Mesh(new THREE.BoxGeometry(0.022, dialH - 0.08, 0.014), crimsonMat);
  needleGroup.add(needleBlade);
  const needleCap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.024), brushedAluminumMat);
  needleCap.position.y = dialH / 2 - 0.03;
  needleGroup.add(needleCap);
  radioGroup.add(needleGroup);

  const dialGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe4cc,
    roughness: 0.07,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const dialGlass = new THREE.Mesh(new THREE.PlaneGeometry(dialW + 0.02, dialH + 0.02), dialGlassMat);
  dialGlass.position.set(dialX, dialY, frontZ + 0.09);
  dialGlass.renderOrder = 4;
  dialGlass.userData.skipGtao = true;
  radioGroup.add(dialGlass);

  // ── 5. LIVE AUDIO-REACTIVE ANALOG S-METER / VU GAUGE ────────────────────
  const vuW = 0.78;
  const vuH = 0.5;
  const vuX = 1.08;
  const vuY = dialY;

  const vuBezel = new THREE.Mesh(new THREE.BoxGeometry(vuW + 0.09, vuH + 0.09, 0.06), bezelMat);
  vuBezel.position.set(vuX, vuY, frontZ + 0.02);
  radioGroup.add(vuBezel);

  const vuFaceMat = new THREE.MeshStandardMaterial({
    map: vuMap,
    emissiveMap: vuMap,
    emissive: new THREE.Color(0xffb478),
    emissiveIntensity: 0.44,
    roughness: 0.48,
    metalness: 0.05,
  });
  const vuFace = new THREE.Mesh(new THREE.PlaneGeometry(vuW, vuH), vuFaceMat);
  vuFace.position.set(vuX, vuY, frontZ + 0.052);
  radioGroup.add(vuFace);

  const vuPivot = new THREE.Group();
  vuPivot.position.set(vuX, vuY - vuH * 0.42, frontZ + 0.072);
  vuPivot.rotation.z = computeVuMeterAngle({ isPowered: false });
  const vuNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.36, 0.01), crimsonMat);
  vuNeedle.position.y = 0.18;
  vuPivot.add(vuNeedle);
  const vuHub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), bezelMat);
  vuHub.rotation.x = Math.PI / 2;
  vuPivot.add(vuHub);
  radioGroup.add(vuPivot);

  const vuGlass = new THREE.Mesh(new THREE.PlaneGeometry(vuW + 0.02, vuH + 0.02), dialGlassMat);
  vuGlass.position.set(vuX, vuY, frontZ + 0.09);
  vuGlass.renderOrder = 4;
  vuGlass.userData.skipGtao = true;
  radioGroup.add(vuGlass);

  // ── 6. SPEAKER GRILLE, KNURLED FLYWHEEL KNOB, POWER TOGGLE & ANTENNA ────
  const speakerX = -1.04;
  const lowerY = centerY - 0.34;

  const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.04), bezelMat);
  grilleFrame.position.set(speakerX, lowerY, frontZ + 0.025);
  radioGroup.add(grilleFrame);

  const grilleFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.54),
    new THREE.MeshStandardMaterial({ map: grilleMap, roughness: 0.65, metalness: 0.55 })
  );
  grilleFace.position.set(speakerX, lowerY, frontZ + 0.048);
  radioGroup.add(grilleFace);

  const switchX = -0.38;
  const switchBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.05, 12), brushedAluminumMat);
  switchBase.rotation.x = Math.PI / 2;
  switchBase.position.set(switchX, lowerY - 0.04, frontZ + 0.04);
  radioGroup.add(switchBase);

  const togglePivot = new THREE.Group();
  togglePivot.position.set(switchX, lowerY - 0.04, frontZ + 0.06);
  togglePivot.rotation.x = 0.45;
  const toggleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.18, 10), brushedAluminumMat);
  toggleStem.rotation.x = Math.PI / 2;
  toggleStem.position.z = 0.09;
  togglePivot.add(toggleStem);
  const toggleTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), crimsonMat);
  toggleTip.position.z = 0.18;
  togglePivot.add(toggleTip);
  radioGroup.add(togglePivot);

  const pilotLampMat = new THREE.MeshStandardMaterial({
    color: 0x551212,
    emissive: 0xff3b30,
    emissiveIntensity: 0.4,
    roughness: 0.22,
  });
  const pilotLamp = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), pilotLampMat);
  pilotLamp.position.set(switchX, lowerY + 0.16, frontZ + 0.045);
  radioGroup.add(pilotLamp);

  const flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(0.32, lowerY, frontZ + 0.04);
  const knobProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.32, 0.08),
    new THREE.Vector2(0.29, 0.12),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.23, 0.27),
    new THREE.Vector2(0, 0.27),
  ];
  const knobGeo = new THREE.LatheGeometry(knobProfile, 32);
  knobGeo.rotateX(Math.PI / 2);
  const flywheelBody = new THREE.Mesh(knobGeo, brushedAluminumMat);
  flywheelBody.castShadow = true;
  flywheelGroup.add(flywheelBody);

  const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 24), bezelMat);
  knobCap.rotation.x = Math.PI / 2;
  knobCap.position.z = 0.265;
  flywheelGroup.add(knobCap);

  const fingerDimple = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 14), crimsonMat);
  fingerDimple.rotation.x = Math.PI / 2;
  fingerDimple.position.set(0.11, 0.06, 0.275);
  flywheelGroup.add(fingerDimple);
  radioGroup.add(flywheelGroup);

  for (const [kx, ky] of [
    [1.04, lowerY + 0.11],
    [1.04, lowerY - 0.16],
  ]) {
    const miniKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.16, 20), bezelMat);
    miniKnob.rotation.x = Math.PI / 2;
    miniKnob.position.set(kx, ky, frontZ + 0.09);
    miniKnob.castShadow = true;
    radioGroup.add(miniKnob);

    const miniTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), brushedAluminumMat);
    miniTrim.rotation.x = Math.PI / 2;
    miniTrim.position.set(kx, ky, frontZ + 0.175);
    radioGroup.add(miniTrim);
  }

  const antennaGroup = new THREE.Group();
  antennaGroup.position.set(1.38, topY, -0.42);
  antennaGroup.rotation.z = -0.14;
  antennaGroup.rotation.x = -0.08;
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), bezelMat);
  antBase.position.y = 0.06;
  antennaGroup.add(antBase);
  const antLower = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.9, 10), brushedAluminumMat);
  antLower.position.y = 0.54;
  antennaGroup.add(antLower);
  const antUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.016, 1.05, 10), brushedAluminumMat);
  antUpper.position.y = 1.48;
  antennaGroup.add(antUpper);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), brassMat);
  antTip.position.y = 2.02;
  antennaGroup.add(antTip);
  radioGroup.add(antennaGroup);

  // ── 7. DESK PROPS (ARCHIVAL CASSETTE, STONEWARE MUG & BRAIDED CORD) ─────
  // Weathered cassette tape catching hearth rim light & casting a dark shadow
  const tapeGroup = new THREE.Group();
  tapeGroup.position.set(-1.38, 0.055, 0.96);
  tapeGroup.rotation.y = 0.46;
  const tapeBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.11, 0.58), bezelMat);
  tapeBody.castShadow = true;
  tapeBody.receiveShadow = true;
  tapeGroup.add(tapeBody);
  const tapeLabel = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.015, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xc2b299, roughness: 0.88 })
  );
  tapeLabel.position.set(0, 0.06, -0.02);
  tapeGroup.add(tapeLabel);
  for (const rx of [-0.18, 0.18]) {
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14), brushedAluminumMat);
    reel.position.set(rx, 0.065, -0.02);
    tapeGroup.add(reel);
  }
  scene.add(tapeGroup);

  // Glazed dark stoneware coffee mug with curved handle
  const mugGroup = new THREE.Group();
  mugGroup.position.set(-0.74, 0, 1.56);
  mugGroup.rotation.y = -0.58;
  const mugMat = new THREE.MeshStandardMaterial({
    color: 0x382a23,
    roughness: 0.28,
    metalness: 0.12,
  });
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.185, 0.46, 20), mugMat);
  mugBody.position.y = 0.23;
  mugBody.castShadow = true;
  mugBody.receiveShadow = true;
  mugGroup.add(mugBody);

  const coffeeSurface = new THREE.Mesh(
    new THREE.CircleGeometry(0.185, 18),
    new THREE.MeshStandardMaterial({ color: 0x120905, roughness: 0.12, metalness: 0.15 })
  );
  coffeeSurface.rotation.x = -Math.PI / 2;
  coffeeSurface.position.y = 0.445;
  mugGroup.add(coffeeSurface);

  const mugHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.35, 0),
    new THREE.Vector3(0.32, 0.33, 0),
    new THREE.Vector3(0.32, 0.13, 0),
    new THREE.Vector3(0.17, 0.12, 0),
  ]);
  const mugHandle = new THREE.Mesh(new THREE.TubeGeometry(mugHandleCurve, 14, 0.026, 8, false), mugMat);
  mugHandle.castShadow = true;
  mugGroup.add(mugHandle);

  // Subtle AO contact grounding discs beneath coffee mug & archival cassette
  const mugContact = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), contactShadowMat);
  mugContact.rotation.x = -Math.PI / 2;
  mugContact.position.set(0, 0.005, 0);
  mugContact.userData.skipGtao = true;
  mugGroup.add(mugContact);
  scene.add(mugGroup);

  const tapeContact = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.88), contactShadowMat);
  tapeContact.rotation.x = -Math.PI / 2;
  tapeContact.position.set(0, -0.049, 0);
  tapeContact.userData.skipGtao = true;
  tapeGroup.add(tapeContact);

  // Coiled braided cloth power cord trailing from back of radio across walnut desk
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.85, 0.18, -0.18),
    new THREE.Vector3(2.45, 0.04, -0.25),
    new THREE.Vector3(2.78, 0.035, 0.38),
    new THREE.Vector3(2.58, 0.035, 1.05),
    new THREE.Vector3(3.35, 0.035, 1.48),
  ]);
  const powerCord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 28, 0.032, 8, false), rubberMat);
  powerCord.castShadow = true;
  powerCord.receiveShadow = true;
  scene.add(powerCord);

  // ── 8. RADIO HARDWARE STATE & INTERACTIVE ORBIT DRAG ────────────────────
  let radioState = {
    freq: 90.2,
    isPowered: false,
    signalStrength: 0.95,
  };
  let curNeedleX = computeDialNeedlePosition(90.2, dialSpan);
  let curFlywheelZ = computeFlywheelAngle(90.2);
  let curVuAngle = computeVuMeterAngle({ isPowered: false });
  let curToggleX = 0.45;
  let curBacklight = 0.34;
  let curTubeGlow = 1.45;
  let curAberration = postFxCfg.baseAberration;
  let curHorizontalSplit = 0;
  let curGrainIntensity = postFxCfg.filmGrain;
  let curTuningActivity = 0;
  let curAoIntensity = postFxCfg.aoBlendIntensity;
  let orbitTargetYaw = 0;
  let orbitTargetPitch = 0;
  let orbitYaw = 0;
  let orbitPitch = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragBaseYaw = 0;
  let dragBasePitch = 0;
  let hasInteracted = false;
  let elapsed = 0;
  let lastRenderMs = 0;
  let contextLost = false;

  const onPointerDown = (e) => {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragBaseYaw = orbitTargetYaw;
    dragBasePitch = orbitTargetPitch;
    canvasEl.setPointerCapture?.(e.pointerId);
    canvasEl.classList.add('is-dragging');
    if (!hasInteracted) {
      hasInteracted = true;
      onInteract?.();
    }
  };
  const onPointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    const clamped = clampOrbitOffset(
      { yaw: dragBaseYaw - dx * 0.006, pitch: dragBasePitch + dy * 0.004 },
      { maxYaw: 0.64, minPitch: -0.16, maxPitch: 0.32 }
    );
    orbitTargetYaw = clamped.yaw;
    orbitTargetPitch = clamped.pitch;
  };
  const onPointerUp = (e) => {
    if (!isDragging) return;
    isDragging = false;
    canvasEl.releasePointerCapture?.(e.pointerId);
    canvasEl.classList.remove('is-dragging');
  };

  canvasEl.addEventListener('pointerdown', onPointerDown);
  canvasEl.addEventListener('pointermove', onPointerMove);
  canvasEl.addEventListener('pointerup', onPointerUp);
  canvasEl.addEventListener('pointercancel', onPointerUp);

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
  };
  const onContextRestored = () => {
    contextLost = false;
  };
  canvasEl.addEventListener('webglcontextlost', onContextLost);
  canvasEl.addEventListener('webglcontextrestored', onContextRestored);

  function setRadioState(next = {}) {
    if (Number.isFinite(next.freq)) radioState.freq = next.freq;
    if (typeof next.isPowered === 'boolean') radioState.isPowered = next.isPowered;
    if (Number.isFinite(next.signalStrength)) radioState.signalStrength = next.signalStrength;

    const pal = resolveStationPalette(radioState.freq);
    _targetRimCol.setHex(pal.rimColor);
  }

  let lastW = 0;
  let lastH = 0;
  function resize() {
    const rect = canvasEl.getBoundingClientRect();
    const w = Math.max(2, Math.round(rect.width));
    const h = Math.max(2, Math.round(rect.height));
    if (w === lastW && h === lastH) return;
    lastW = w;
    lastH = h;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    gtaoPass.setSize(w, h);
    bloomPass.resolution.set(Math.max(2, Math.round(w * 0.5)), Math.max(2, Math.round(h * 0.5)));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function renderTick(
    dt = 0.016,
    { audioEnergy = 0, tuningImpulse = 0, tuningVelocity = 0, forceRender = false } = {}
  ) {
    if (contextLost || document.hidden) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    elapsed += safeDt;
    resize();

    // Throttle software WebGL (SwiftShader) cadence so compositor stays silky responsive
    if (isSoftwareGl && !forceRender && lastRenderMs > 0) {
      const nowMs = performance.now();
      const minGap = isDragging ? 220 : 520;
      if (nowMs - lastRenderMs < minGap) return;
    }
    lastRenderMs = performance.now();

    // Camera inspection orbit framed to showcase both left hearth fire & right WNCORE radio
    orbitYaw = stepDampedValue(orbitYaw, orbitTargetYaw, 6.2, safeDt);
    orbitPitch = stepDampedValue(orbitPitch, orbitTargetPitch, 6.2, safeDt);
    const idleYaw = Math.sin(elapsed * 0.42) * 0.032;
    const baseDist = 6.26;
    const az = 0.18 + orbitYaw + idleYaw;
    const el = 0.14 + orbitPitch;
    camera.position.set(
      Math.sin(az) * Math.cos(el) * baseDist,
      0.98 + Math.sin(el) * baseDist,
      Math.cos(az) * Math.cos(el) * baseDist
    );
    camera.lookAt(-0.56, 1.06, -0.35);

    // Organic fireplace flicker lighting, dancing shadow offset & flame shaders
    const flicker = computeFireplaceFlicker(elapsed, audioEnergy);
    _fireLiveCol.copy(_fireLowCol).lerp(_fireHighCol, flicker.colorTemp);
    fireSpotLight.color.copy(_fireLiveCol);
    fireSpotLight.intensity = 28 * flicker.intensity;
    fireSpotLight.position.set(-2.85 + flicker.posX, 1.24 + flicker.posY, -2.55);

    hearthPointLight.color.copy(_fireLiveCol);
    hearthPointLight.intensity = 16 * flicker.intensity;
    hearthPointLight.position.set(-2.78 + flicker.posX * 0.7, 1.14 + flicker.posY * 0.7, -2.42);

    flameUniforms.uTime.value = elapsed;
    flameUniforms.uEnergy.value = 0.88 + flicker.intensity * 0.26;
    emberBedMat.uniforms.uTime.value = elapsed;
    emberBedMat.uniforms.uIntensity.value = 0.85 + flicker.intensity * 0.35;
    charredLogMat.emissiveIntensity = 0.32 + flicker.intensity * 0.22;
    candleFlame.scale.set(1, 0.92 + Math.sin(elapsed * 9.3) * 0.12, 1);

    // Rising glowing fireplace sparks
    for (let i = 0; i < sparkCount; i++) {
      const s = sparkSeeds[i];
      const life = (elapsed * s.speed + s.phase) % 1;
      const sx = s.x0 + Math.sin(elapsed * 3.1 + i * 1.9) * s.drift * (0.4 + life);
      const sy = 0.34 + life * 1.95;
      const sz = s.z0 + Math.cos(elapsed * 2.6 + i * 1.3) * 0.08 * life;
      const fadeScale = s.size * Math.sin(life * Math.PI);
      particleDummy.position.set(sx, sy, sz);
      particleDummy.scale.setScalar(Math.max(0.01, fadeScale));
      particleDummy.updateMatrix();
      sparksMesh.setMatrixAt(i, particleDummy.matrix);
    }
    sparksMesh.instanceMatrix.needsUpdate = true;

    // Slowly drifting warm firelit dust motes in the cabin air
    for (let i = 0; i < moteCount; i++) {
      const m = moteSeeds[i];
      particleDummy.position.set(
        m.x + Math.sin(elapsed * m.speed + m.phase) * 0.26,
        m.y + Math.cos(elapsed * m.speed * 0.7 + m.phase) * 0.18,
        m.z + Math.sin(elapsed * m.speed * 0.5 + m.phase * 1.3) * 0.22
      );
      particleDummy.scale.setScalar(0.75 + 0.35 * Math.sin(elapsed * 1.8 + m.phase));
      particleDummy.updateMatrix();
      motesMesh.setMatrixAt(i, particleDummy.matrix);
    }
    motesMesh.instanceMatrix.needsUpdate = true;

    // Physical needle & machined flywheel kinematics
    const targetNeedleX = computeDialNeedlePosition(radioState.freq, dialSpan);
    const targetFlywheelZ = computeFlywheelAngle(radioState.freq);
    const needleDelta = Math.abs(targetNeedleX - curNeedleX);
    curNeedleX = stepDampedValue(curNeedleX, targetNeedleX, 8.5, safeDt);
    curFlywheelZ = stepDampedValue(curFlywheelZ, targetFlywheelZ, 7.2, safeDt);
    needleGroup.position.x = dialX + curNeedleX;
    flywheelGroup.rotation.z = curFlywheelZ;

    // Physical power switch, pilot jewel & exposed vacuum tubes
    const targetToggleX = radioState.isPowered ? -0.45 : 0.45;
    curToggleX = stepDampedValue(curToggleX, targetToggleX, 14.0, safeDt);
    togglePivot.rotation.x = curToggleX;
    pilotLampMat.emissiveIntensity = stepDampedValue(
      pilotLampMat.emissiveIntensity,
      radioState.isPowered ? 4.4 : 0.32,
      10.0,
      safeDt
    );
    const targetTubeGlow = radioState.isPowered ? 4.1 + audioEnergy * 0.85 : 1.45;
    curTubeGlow = stepDampedValue(curTubeGlow, targetTubeGlow, 4.8, safeDt);
    tubeFilamentMat.emissiveIntensity = curTubeGlow + Math.sin(elapsed * 7.4) * 0.08;
    tubeSpillLight.intensity = curTubeGlow * 0.72;

    // Live audio-reactive S-meter VU needle + subtle analog needle flutter
    const flutter = radioState.isPowered ? Math.sin(elapsed * 13.7) * 0.035 + Math.cos(elapsed * 7.3) * 0.025 : 0;
    const targetVu =
      computeVuMeterAngle({
        isPowered: radioState.isPowered,
        audioEnergy,
        signalStrength: radioState.signalStrength,
      }) + flutter;
    curVuAngle = stepDampedValue(curVuAngle, targetVu, 11.5, safeDt);
    vuPivot.rotation.z = curVuAngle;

    // Warm internal backlight & station rim color blend
    const targetBacklight = computeDialBacklightIntensity({
      isPowered: radioState.isPowered,
      signalStrength: radioState.signalStrength,
      audioEnergy,
    });
    curBacklight = stepDampedValue(curBacklight, targetBacklight, 6.5, safeDt);
    dialFaceMat.emissiveIntensity = curBacklight * 1.1;
    vuFaceMat.emissiveIntensity = curBacklight * 1.02;
    dialSpillLight.intensity = curBacklight * 0.92;

    const colAlpha = 1 - Math.exp(-3.5 * safeDt);
    _rimCol.lerp(_targetRimCol, colAlpha);
    rimLight.color.copy(_rimCol);

    // Dial-tuning chromatic aberration, 35mm cinematic film grain & GTAO depth update
    const needleSlew = Math.min(1, needleDelta * 2.4);
    const fxTargets = computeTuningPostFx({
      tuningVelocity: Math.max(tuningVelocity, needleSlew),
      tuningImpulse,
      signalStrength: radioState.signalStrength,
      isPowered: radioState.isPowered,
      baseAberration: postFxCfg.baseAberration,
      tuningAberrationPeak: postFxCfg.tuningAberrationPeak,
      baseGrain: postFxCfg.filmGrain,
      baseAoIntensity: postFxCfg.aoBlendIntensity,
    });
    const fxRate = forceRender ? 120.0 : 9.5;
    curAberration = stepDampedValue(curAberration, fxTargets.chromaticAberration, fxRate, safeDt);
    curHorizontalSplit = stepDampedValue(curHorizontalSplit, fxTargets.horizontalSplit, fxRate, safeDt);
    curGrainIntensity = stepDampedValue(curGrainIntensity, fxTargets.filmGrain, fxRate, safeDt);
    curTuningActivity = stepDampedValue(curTuningActivity, fxTargets.tuningActivity, fxRate, safeDt);
    curAoIntensity = stepDampedValue(curAoIntensity, fxTargets.aoIntensity, 6.0, safeDt);

    gtaoPass.blendIntensity = curAoIntensity;
    bloomPass.strength = 0.26 + flicker.intensity * 0.04 + (radioState.isPowered ? 0.05 : 0);
    filmGradePass.uniforms.uTime.value = elapsed;
    filmGradePass.uniforms.uWarmth.value = 0.42 + flicker.colorTemp * 0.3;
    filmGradePass.uniforms.uAberration.value = curAberration;
    filmGradePass.uniforms.uHorizontalSplit.value = curHorizontalSplit;
    filmGradePass.uniforms.uGrainIntensity.value = curGrainIntensity;
    filmGradePass.uniforms.uTuningActivity.value = curTuningActivity;

    composer.render();
  }

  resize();
  renderTick(0.016, { audioEnergy: 0, forceRender: true });

  return {
    setRadioState,
    renderTick,
    resize,
    getState: () => ({
      freq: radioState.freq,
      isPowered: radioState.isPowered,
      needleX: Number(curNeedleX.toFixed(3)),
      flywheelRad: Number(curFlywheelZ.toFixed(3)),
      vuAngleRad: Number(curVuAngle.toFixed(3)),
      postFx: {
        gtaoEnabled: gtaoPass.enabled,
        aoIntensity: Number(curAoIntensity.toFixed(3)),
        filmGrain: Number(curGrainIntensity.toFixed(4)),
        chromaticAberration: Number(curAberration.toFixed(5)),
        horizontalSplit: Number(curHorizontalSplit.toFixed(5)),
        tuningActivity: Number(curTuningActivity.toFixed(3)),
      },
      mounted: true,
    }),
    dispose: () => {
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointercancel', onPointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      envTex?.dispose();
      metalTex.map.dispose();
      metalTex.bumpMap.dispose();
      walnutTex.map.dispose();
      walnutTex.bumpMap.dispose();
      walnutTex.roughnessMap.dispose();
      brickTex.map.dispose();
      brickTex.bumpMap.dispose();
      dialMap.dispose();
      vuMap.dispose();
      grilleMap.dispose();
      shadowTex.dispose();
      gtaoPass.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
