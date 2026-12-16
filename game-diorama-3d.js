/**
 * Interactive 3D Three.js Mountain Relay Diorama for "A Different Sky".
 * Features:
 *  - High-resolution multi-octave ridged alpine mountain range & cliff summit
 *  - Procedural PBR granite/basalt rock & weathered concrete albedo/bump/roughness maps
 *  - Monumental concrete retaining foundation, brutalist relay bunker with warm amber window,
 *    and 7-tier steel lattice communications tower with microwave drums, guy wires, and
 *    pulsing crimson aviation beacons (no human figure)
 *  - Instanced wind-swept alpine conifers & cliff boulders for monumental scale
 *  - Volumetric drifting valley cloud/mist layers + directional sky-matched sun/moon glow
 *  - Real PCFShadowMap directional shadows + three-point lighting + RoomEnvironment IBL
 *  - Full EffectComposer post-processing (UnrealBloomPass + Cinematic Film Grade / Vignette /
 *    Chromatic Aberration / Grain ShaderPass + OutputPass ACES Filmic tone mapping)
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  GAME_DIORAMA_SECTORS,
  MOUNTAIN_SUMMIT_Y,
  sampleMountainHeight,
  resolveGameSector,
  clampOrbitOffset,
  stepDampedValue,
} from '/card-dioramas-logic.js?v=4';
import { createSpeedTreeMountainFoliage } from '/foliage-system-3d.js?v=3';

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

function createAlpineRockTextures(maxAniso) {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  ctx.fillStyle = '#5a6069';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c4c4c4';
  rctx.fillRect(0, 0, size, size);

  // Stratified alpine slate bands & rock cleavage veins
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * size;
    const h = 4 + ((i * 17) % 14);
    const shade = 74 + ((i * 29) % 34);
    ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 9}, 0.42)`;
    ctx.fillRect(0, y, size, h);

    const bVal = 95 + ((i * 43) % 70);
    bctx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.5)`;
    bctx.fillRect(0, y, size, h);
  }

  // Craggy fracture streaks, mineral grit & wet seepage patches
  for (let i = 0; i < 950; i++) {
    const px = (i * 197 + 13) % size;
    const py = (i * 313 + 29) % size;
    const rw = 3 + (i % 24);
    const rh = 2 + ((i * 7) % 10);
    const dark = i % 3 === 0;
    ctx.fillStyle = dark
      ? 'rgba(26, 30, 36, 0.34)'
      : i % 5 === 0
        ? 'rgba(130, 140, 152, 0.22)'
        : 'rgba(62, 74, 68, 0.2)';
    ctx.fillRect(px, py, rw, rh);

    const bv = dark ? 42 : 204;
    bctx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.35)`;
    bctx.fillRect(px, py, rw, rh);

    if (i % 7 === 0) {
      const rv = i % 14 === 0 ? 78 : 220;
      rctx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.28)`;
      rctx.fillRect(px, py, rw * 1.5, rh * 1.6);
    }
  }

  // Sharp diagonal tectonic fissure lines
  ctx.strokeStyle = 'rgba(18, 22, 28, 0.48)';
  bctx.strokeStyle = 'rgba(22, 22, 22, 0.72)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 131) % size;
    const sy = (i * 89) % size;
    const len = 36 + (i % 70);
    const angle = -0.35 + ((i % 7) - 3) * 0.14;
    ctx.lineWidth = 1 + (i % 2);
    bctx.lineWidth = 1.5 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(sx, sy);
    bctx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 16);
  bumpMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(16, 16);
  roughnessMap.anisotropy = maxAniso;

  return { map, bumpMap, roughnessMap };
}

function createWeatheredConcreteTextures(maxAniso) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#4f555c';
  ctx.fillRect(0, 0, size, size);

  // Brutalist formwork board lines & tie-rod dimples
  for (let r = 0; r < 8; r++) {
    const y = (r / 8) * size;
    ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, size / 8);
    ctx.fillStyle = 'rgba(15,18,22,0.45)';
    ctx.fillRect(0, y, size, 1.5);
  }

  // Vertical rain-stain streaks & moss weathering
  for (let i = 0; i < 160; i++) {
    const x = (i * 53) % size;
    const y = (i * 97) % size;
    const h = 14 + (i % 48);
    ctx.fillStyle = i % 5 === 0
      ? 'rgba(34, 52, 42, 0.24)'
      : 'rgba(18, 22, 26, 0.22)';
    ctx.fillRect(x, y, 2 + (i % 4), h);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAniso;
  return map;
}

function createRadialGlowTexture(innerRgba, midRgba) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.28, midRgba);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCraggyBoulderGeometry(seed) {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n1 = Math.sin(x * 3.7 + seed) * Math.cos(z * 3.1 - seed * 0.6);
    const n2 = Math.sin(y * 5.2 + x * 2.8 + seed * 1.4) * 0.45;
    const scale = 0.72 + Math.abs(n1) * 0.36 + n2 * 0.16;
    pos.setXYZ(i, x * scale, y * scale * 0.78, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

const SECTOR_SKY_PALETTES = {
  'last-tower': {
    zenith: 0x070713,
    mid: 0x1d1633,
    horizon: 0x52345e,
    cloudHi: 0x9f7ec8,
    sunColor: 0xd9c2ff,
    mistColor: 0x2a2242,
    gradeTint: 0x9aa4d8,
  },
  'outer-ridge': {
    zenith: 0x120d1b,
    mid: 0x4b262d,
    horizon: 0xd97343,
    cloudHi: 0xffba78,
    sunColor: 0xffb874,
    mistColor: 0x623732,
    gradeTint: 0xf2a67a,
  },
  'flooded-shore': {
    zenith: 0x0a1624,
    mid: 0x1f3f59,
    horizon: 0x72afc9,
    cloudHi: 0xc2e6f5,
    sunColor: 0xd2f1ff,
    mistColor: 0x3b6078,
    gradeTint: 0x9ad2e6,
  },
  'night-beacon': {
    zenith: 0x040714,
    mid: 0x111e44,
    horizon: 0x2f437d,
    cloudHi: 0x7492e0,
    sunColor: 0xa2bcff,
    mistColor: 0x19254c,
    gradeTint: 0x7c97e0,
  },
};

const CinematicPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uTint: { value: new THREE.Color(0x9aa4d8) },
    uVignette: { value: 0.48 },
    uChromatic: { value: 0.0014 },
    uGrain: { value: 0.01 },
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
    uniform vec3 uTint;
    uniform float uVignette;
    uniform float uChromatic;
    uniform float uGrain;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      vec2 caOffset = centered * dist * uChromatic;

      float r = texture2D(tDiffuse, vUv + caOffset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - caOffset).b;
      vec3 col = vec3(r, g, b);

      // Subtle atmospheric film split-tone & cinematic contrast curve
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = mix(vec3(1.0), uTint * 1.15, (1.0 - smoothstep(0.0, 0.55, luma)) * 0.24);
      col *= shadowTint;

      // Gentle highlight warmth & micro S-curve contrast (preserves HDR before OutputPass)
      col = mix(col, col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0)), 0.14);

      // Soft cinematic lens vignette
      float vig = smoothstep(0.92, 0.24, dist * (1.0 + uVignette * 0.55));
      col *= mix(0.46, 1.0, vig);

      // Fine 35mm film grain
      float grain = (rand(vUv * 640.0 + vec2(fract(uTime * 13.7), fract(uTime * 7.3))) - 0.5) * uGrain;
      col = max(vec3(0.0), col + grain);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

// Reusable math scratchpad (zero GC inside renderTick)
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _orbitVec = new THREE.Vector3();
const _keyPos = new THREE.Vector3();
const _keyPosTarget = new THREE.Vector3();
const _skyCol = new THREE.Color();
const _fogCol = new THREE.Color();
const _keyCol = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGnd = new THREE.Color();
const _targetSkyCol = new THREE.Color();
const _targetFogCol = new THREE.Color();
const _targetKeyCol = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGnd = new THREE.Color();
const _skyZenithTarget = new THREE.Color();
const _skyMidTarget = new THREE.Color();
const _skyHorizonTarget = new THREE.Color();
const _skyCloudTarget = new THREE.Color();
const _skySunTarget = new THREE.Color();
const _mistTarget = new THREE.Color();
const _gradeTarget = new THREE.Color();
const _dummy = new THREE.Object3D();

export function createGameWorldDiorama(canvasEl, { prefersReduced = false, onInteract } = {}) {
  const noop = {
    setSector: () => {},
    renderTick: () => {},
    resize: () => {},
    getState: () => ({ sectorId: 'last-tower', mounted: false }),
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
  renderer.toneMappingExposure = 1.18;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);

  const scene = new THREE.Scene();
  const initialSector = GAME_DIORAMA_SECTORS[0];
  const initSkyPal = SECTOR_SKY_PALETTES[initialSector.id];
  _skyCol.setHex(initialSector.skyColor);
  _fogCol.setHex(initialSector.fogColor);
  scene.background = _skyCol.clone();
  scene.fog = new THREE.FogExp2(initialSector.fogColor, initialSector.fogDensity);

  // Studio IBL environment reflection map for wet alpine granite & steel truss
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.52;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.25, 165);
  _camPos.set(...initialSector.cameraPos);
  _camTarget.set(...initialSector.cameraTarget);
  camera.position.copy(_camPos);
  camera.lookAt(_camTarget);

  // ── LIGHTING RIG & REAL PCF SHADOW MAP ──────────────────────────────────
  const hemiLight = new THREE.HemisphereLight(initialSector.hemiSky, initialSector.hemiGround, 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(initialSector.keyColor, initialSector.keyIntensity);
  _keyPos.set(...initialSector.keyPos);
  _keyPosTarget.copy(_keyPos);
  keyLight.position.copy(_keyPos);
  keyLight.target.position.set(0, MOUNTAIN_SUMMIT_Y + 1.5, 0);
  scene.add(keyLight.target);
  keyLight.castShadow = true;
  const shadowSize = isSoftwareGl ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 68;
  keyLight.shadow.camera.left = -19;
  keyLight.shadow.camera.right = 19;
  keyLight.shadow.camera.top = 20;
  keyLight.shadow.camera.bottom = -14;
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.035;
  scene.add(keyLight);

  // Cool atmospheric rim light carving cliff edges & steel truss silhouettes
  const rimLight = new THREE.DirectionalLight(0x7c9cf2, 0.85);
  rimLight.position.set(16, 12, 14);
  scene.add(rimLight);

  // ── POST-PROCESSING PIPELINE (EffectComposer + Bloom + Film Grade) ──────
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(320, 180),
    initialSector.bloomStrength,
    0.58,
    0.86
  );
  composer.addPass(bloomPass);

  const filmGradePass = new ShaderPass(CinematicPostShader);
  filmGradePass.uniforms.uTint.value.setHex(initSkyPal.gradeTint);
  composer.addPass(filmGradePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // ── SHARED PBR MATERIALS ────────────────────────────────────────────────
  const rockTex = createAlpineRockTextures(maxAniso);
  const concreteMap = createWeatheredConcreteTextures(maxAniso);

  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.42,
    roughnessMap: rockTex.roughnessMap,
    roughness: 0.84,
    metalness: 0.08,
    vertexColors: true,
  });

  const boulderMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.25,
    roughness: 0.86,
    metalness: 0.1,
    flatShading: true,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x8d939b,
    map: concreteMap,
    bumpMap: concreteMap,
    bumpScale: 0.08,
    roughness: 0.88,
    metalness: 0.08,
  });

  const rustedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x5c4f4c,
    roughness: 0.52,
    metalness: 0.78,
  });

  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.36,
    metalness: 0.86,
  });

  const radomeMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ad,
    roughness: 0.48,
    metalness: 0.22,
  });

  const coniferMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
  });

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x261f1a,
    roughness: 0.94,
    metalness: 0.02,
  });

  // ── 1. PROCEDURAL ATMOSPHERIC SKY DOME WITH DIRECTIONAL SUN/MOON GLOW ───
  const skyUniforms = {
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(initSkyPal.zenith) },
    uMid: { value: new THREE.Color(initSkyPal.mid) },
    uHorizon: { value: new THREE.Color(initSkyPal.horizon) },
    uCloudHi: { value: new THREE.Color(initSkyPal.cloudHi) },
    uSunColor: { value: new THREE.Color(initSkyPal.sunColor) },
    uSunDir: { value: _keyPos.clone().normalize() },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(118, 40, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uCloudHi;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        varying vec3 vDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 5; i++) {
            v += a * noise(p);
            p = p * 2.04 + vec2(11.3, 6.7);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);

          // Rayleigh atmospheric gradient
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uZenith, smoothstep(0.24, 0.78, h));

          // Directional Mie atmospheric scattering around key sun/moon (calibrated below bloom blow-out)
          float sunDot = max(0.0, dot(d, normalize(uSunDir)));
          float mieWide = pow(sunDot, 4.5) * 0.34;
          float mieCore = pow(sunDot, 32.0) * 0.32;
          float sunDisc = smoothstep(0.997, 0.9994, sunDot) * 0.48;
          col += uSunColor * (mieWide + mieCore + sunDisc) * smoothstep(-0.05, 0.16, d.y);

          // Volumetric backlit mountain storm clouds
          vec2 cloudUv = d.xz / (h + 0.18) * 0.92;
          float c1 = fbm(cloudUv + vec2(uTime * 0.012, -uTime * 0.007));
          float c2 = fbm(cloudUv * 2.15 - vec2(uTime * 0.019, 0.006 * uTime));
          float cloudDensity = smoothstep(0.38, 0.78, c1 * 0.68 + c2 * 0.32) * smoothstep(0.01, 0.22, h);
          float silverLining = pow(sunDot, 3.0) * (1.0 - c1) * 1.35 + 0.22;
          vec3 cloudDark = uMid * 0.52;
          vec3 cloudLit = mix(uCloudHi, uSunColor * 1.15, clamp(silverLining, 0.0, 1.0));
          vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.25, 0.82, c2) * silverLining);
          col = mix(col, cloudCol, cloudDensity * 0.82);

          // Crisp high-altitude stars peeking through breaks in zenith clouds
          float star = smoothstep(0.9955, 0.9994, hash(floor(d.xz * 290.0)))
            * smoothstep(0.26, 0.74, h)
            * (1.0 - cloudDensity * 0.9);
          col += vec3(0.88, 0.93, 1.0) * star * 0.9;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  scene.add(skyDome);

  // ── 2. HIGH-RESOLUTION SCULPTED ALPINE MOUNTAIN RANGE ────────────────────
  const terrainSize = 96;
  const terrainSegs = 136;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
  terrainGeo.rotateX(-Math.PI / 2);

  const tPos = terrainGeo.attributes.position;
  const colors = new Float32Array(tPos.count * 3);
  const eps = 0.35;

  // Deep shaded forest-floor humus, moss & dark granite soil so foliage undergrowth merges seamlessly
  const colDeepValley = new THREE.Color(0x0b120e);
  const colAlpineMoss = new THREE.Color(0x162417);
  const colGraniteCliff = new THREE.Color(0x212924);
  const colSummitFrost = new THREE.Color(0x283527);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const y = sampleMountainHeight(x, z);
    tPos.setY(i, y);

    // Finite-difference slope for forest humus / mossy rock blending
    const hx = sampleMountainHeight(x + eps, z) - sampleMountainHeight(x - eps, z);
    const hz = sampleMountainHeight(x, z + eps) - sampleMountainHeight(x, z - eps);
    const slope = Math.min(1, Math.hypot(hx, hz) / (eps * 2.2));

    tmpColor.copy(colDeepValley);
    const mossMask = Math.max(0, 1 - slope * 1.15) * Math.min(1, Math.max(0, (y - 0.2) / 3.2));
    tmpColor.lerp(colAlpineMoss, mossMask * 0.92);
    const rockMask = Math.min(1, Math.max(slope * 1.15, (y - 6.2) / 5.2));
    tmpColor.lerp(colGraniteCliff, rockMask * 0.72);
    const ridgeMoss = Math.max(0, (y - 5.2) / 5.5) * (1 - slope * 0.45);
    tmpColor.lerp(colSummitFrost, Math.min(0.55, ridgeMoss));

    const ao = 0.54 + 0.42 * Math.min(1, Math.max(0, (y + 1.5) / 7.5));
    colors[i * 3] = tmpColor.r * ao;
    colors[i * 3 + 1] = tmpColor.g * ao;
    colors[i * 3 + 2] = tmpColor.b * ao;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const mountainMesh = new THREE.Mesh(terrainGeo, mountainMat);
  mountainMesh.castShadow = true;
  mountainMesh.receiveShadow = true;
  scene.add(mountainMesh);

  // ── 3. SPEEDTREE-STYLE FOREST CANOPY, SHRUBS, FERNS & ALPINE GRASS ──────
  const foliageSystem = createSpeedTreeMountainFoliage({ maxAniso });
  scene.add(foliageSystem.group);

  // Embedded craggy granite summit & slope boulders
  const boulderGeo = createCraggyBoulderGeometry(3.7);
  const boulderSlots = [];
  for (let i = 0; i < 48; i++) {
    const a = i * 2.39996 + 0.5;
    const r = 2.85 + (i % 12) * 1.15;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;
    const by = sampleMountainHeight(bx, bz);
    const sx = 0.42 + (i % 5) * 0.24;
    const sy = 0.32 + (i % 4) * 0.18;
    const sz = 0.4 + ((i + 2) % 5) * 0.22;
    boulderSlots.push({ x: bx, y: by - sy * 0.28, z: bz, sx, sy, sz, ry: a });
  }
  const boulderInst = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderSlots.length);
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  for (let i = 0; i < boulderSlots.length; i++) {
    const b = boulderSlots[i];
    _dummy.position.set(b.x, b.y, b.z);
    _dummy.rotation.set(0.15 * (i % 3), b.ry, 0.1 * (i % 2));
    _dummy.scale.set(b.sx, b.sy, b.sz);
    _dummy.updateMatrix();
    boulderInst.setMatrixAt(i, _dummy.matrix);
  }
  boulderInst.instanceMatrix.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  scene.add(boulderInst);

  // ── 4. SUMMIT CONCRETE RETAINING TERRACE & BRUTALIST RELAY BUNKER ───────
  const compoundGroup = new THREE.Group();
  compoundGroup.position.set(0, MOUNTAIN_SUMMIT_Y, 0);

  // Heavy retaining foundation sunk deep into summit rock so nothing ever floats
  const mainRetainingPad = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.5, 4.2), concreteMat);
  mainRetainingPad.position.set(-0.2, -1.05, 0.05);
  mainRetainingPad.castShadow = true;
  mainRetainingPad.receiveShadow = true;
  compoundGroup.add(mainRetainingPad);

  // Concrete cantilevered upper terrace slab
  const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.22, 4.5), concreteMat);
  deckSlab.position.set(-0.2, 0.24, 0.05);
  deckSlab.castShadow = true;
  deckSlab.receiveShadow = true;
  compoundGroup.add(deckSlab);

  // Heavy angled concrete retaining buttresses bracing the terrace into the cliff
  for (const [bx, bz, rotY] of [
    [-2.45, 1.5, 0],
    [-2.45, -1.2, 0],
    [2.05, 1.5, Math.PI],
    [2.05, -1.2, Math.PI],
    [-1.4, 2.15, Math.PI / 2],
    [1.0, 2.15, Math.PI / 2],
  ]) {
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.34), concreteMat);
    buttress.position.set(bx, -0.95, bz);
    buttress.rotation.y = rotY;
    buttress.rotation.z = 0.22;
    buttress.castShadow = true;
    buttress.receiveShadow = true;
    compoundGroup.add(buttress);
  }

  // Steel perimeter safety railings along the cliff-side deck edges
  const railPosts = [
    [-2.65, 2.2], [-1.3, 2.2], [0.1, 2.2], [1.4, 2.2], [2.25, 2.2],
    [2.25, 0.7], [2.25, -0.8], [2.25, -2.1],
    [-2.65, -2.1], [-1.2, -2.1], [0.6, -2.1],
  ];
  for (const [px, pz] of railPosts) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.62, 6), darkIronMat);
    post.position.set(px, 0.66, pz);
    post.castShadow = true;
    compoundGroup.add(post);
  }
  const frontTopRail = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.035, 0.035), darkIronMat);
  frontTopRail.position.set(-0.2, 0.95, 2.2);
  compoundGroup.add(frontTopRail);
  const frontMidRail = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.025, 0.025), darkIronMat);
  frontMidRail.position.set(-0.2, 0.68, 2.2);
  compoundGroup.add(frontMidRail);
  const rightTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 4.34), darkIronMat);
  rightTopRail.position.set(2.25, 0.95, 0.05);
  compoundGroup.add(rightTopRail);

  // Brutalist Concrete Relay Bunker (West side of summit terrace)
  const bunkerGroup = new THREE.Group();
  bunkerGroup.position.set(-1.38, 0.35, 0.55);

  const bunkerBody = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.38, 2.15), concreteMat);
  bunkerBody.position.y = 0.69;
  bunkerBody.castShadow = true;
  bunkerBody.receiveShadow = true;
  bunkerGroup.add(bunkerBody);

  // Sloped weathered steel roof with overhanging eaves
  const bunkerRoof = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, 2.38), rustedSteelMat);
  bunkerRoof.position.set(0, 1.44, 0);
  bunkerRoof.rotation.z = -0.08;
  bunkerRoof.castShadow = true;
  bunkerRoof.receiveShadow = true;
  bunkerGroup.add(bunkerRoof);

  // Armored recessed steel door facing the tower pad
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 0.62), darkIronMat);
  doorFrame.position.set(0.96, 0.48, 0.45);
  bunkerGroup.add(doorFrame);

  // Warm amber control-room observation slit window (front & side) — triggers real bloom!
  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffd39c,
    emissive: 0xff8c32,
    emissiveIntensity: 2.35,
    roughness: 0.14,
    metalness: 0.1,
  });
  const frontWindow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.06), windowGlassMat);
  frontWindow.position.set(-0.1, 0.88, 1.07);
  bunkerGroup.add(frontWindow);

  const windowHood = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.22), darkIronMat);
  windowHood.position.set(-0.1, 1.06, 1.13);
  windowHood.castShadow = true;
  bunkerGroup.add(windowHood);

  // Vertical window security mullions
  for (const mx of [-0.32, 0.12]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.3, 0.09), darkIronMat);
    mullion.position.set(mx, 0.88, 1.08);
    bunkerGroup.add(mullion);
  }

  // Warm amber tungsten interior spill light onto wet deck & summit rocks
  const bunkerLight = new THREE.PointLight(0xff9238, 6.2, 9.5, 1.7);
  bunkerLight.position.set(-0.1, 0.92, 1.55);
  bunkerGroup.add(bunkerLight);

  // Roof ventilation chimney & auxiliary equipment unit
  const ventUnit = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.56), darkIronMat);
  ventUnit.position.set(-0.42, 1.66, -0.45);
  ventUnit.castShadow = true;
  bunkerGroup.add(ventUnit);

  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.65, 8), rustedSteelMat);
  exhaustPipe.position.set(0.42, 1.76, -0.6);
  exhaustPipe.castShadow = true;
  bunkerGroup.add(exhaustPipe);

  // Backup diesel generator box tucked beside bunker
  const generatorBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.68, 0.95), rustedSteelMat);
  generatorBox.position.set(-0.2, 0.34, -1.55);
  generatorBox.castShadow = true;
  generatorBox.receiveShadow = true;
  bunkerGroup.add(generatorBox);

  compoundGroup.add(bunkerGroup);

  // Industrial Summit Floodlight Mast illuminating the tower footings & deck
  const floodGroup = new THREE.Group();
  floodGroup.position.set(1.85, 0.35, 1.72);
  const floodPole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.058, 3.05, 8), darkIronMat);
  floodPole.position.y = 1.52;
  floodPole.castShadow = true;
  floodGroup.add(floodPole);

  const floodArm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.05), darkIronMat);
  floodArm.position.set(-0.22, 3.02, -0.18);
  floodArm.rotation.y = 0.65;
  floodGroup.add(floodArm);

  const floodLampMat = new THREE.MeshStandardMaterial({
    color: 0xe6fff9,
    emissive: 0x8ef7df,
    emissiveIntensity: 4.2,
    roughness: 0.16,
  });
  const floodHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.16), floodLampMat);
  floodHead.position.set(-0.36, 2.95, -0.28);
  floodHead.rotation.set(0.3, 0.65, -0.25);
  floodGroup.add(floodHead);

  const floodPointLight = new THREE.PointLight(0x88f5dc, initialSector.lampIntensity, 10.5, 1.5);
  floodPointLight.position.set(-0.42, 2.75, -0.34);
  floodGroup.add(floodPointLight);

  const floodConeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0x82f5d8) },
      uOpacity: { value: 0.14 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float fade = pow(vUv.y, 2.1) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
        gl_FragColor = vec4(uColor, fade * uOpacity);
      }
    `,
  });
  const floodCone = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.1, 24, 1, true), floodConeMat);
  floodCone.position.set(-0.78, 1.48, -0.62);
  floodCone.rotation.set(-0.18, 0, -0.22);
  floodGroup.add(floodCone);
  compoundGroup.add(floodGroup);

  // ── 5. MONUMENTAL 7-TIER STEEL LATTICE MOUNTAIN RELAY TOWER ─────────────
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0.42, 0.35, -0.38);

  // Four reinforced concrete pier footings
  const baseHalf = 0.92;
  const topHalf = 0.21;
  const towerH = 8.25;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  for (const [cx, cz] of corners) {
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), concreteMat);
    footing.position.set(cx * baseHalf, 0.18, cz * baseHalf);
    footing.castShadow = true;
    footing.receiveShadow = true;
    towerGroup.add(footing);
  }

  function addStrut(p1, p2, radius, mat = rustedSteelMat, cast = true) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const geom = new THREE.CylinderGeometry(radius, radius, len, 6);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(p1).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = cast;
    towerGroup.add(mesh);
  }

  // 4 heavy tapered main steel legs
  for (const [cx, cz] of corners) {
    addStrut(
      new THREE.Vector3(cx * baseHalf, 0.3, cz * baseHalf),
      new THREE.Vector3(cx * topHalf, 0.3 + towerH, cz * topHalf),
      0.056,
      rustedSteelMat,
      true
    );
  }

  // 7 crisp cross-braced X-truss lattice tiers
  const tiers = 7;
  for (let t = 0; t < tiers; t++) {
    const f0 = t / tiers;
    const f1 = (t + 1) / tiers;
    const y0 = 0.3 + f0 * towerH;
    const y1 = 0.3 + f1 * towerH;
    const h0 = baseHalf + (topHalf - baseHalf) * f0;
    const h1 = baseHalf + (topHalf - baseHalf) * f1;
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i];
      const [bx, bz] = corners[(i + 1) % 4];
      const pA0 = new THREE.Vector3(ax * h0, y0, az * h0);
      const pB0 = new THREE.Vector3(bx * h0, y0, bz * h0);
      const pA1 = new THREE.Vector3(ax * h1, y1, az * h1);
      const pB1 = new THREE.Vector3(bx * h1, y1, bz * h1);
      addStrut(pA1, pB1, 0.028, darkIronMat, t < 5);
      addStrut(pA0, pB1, 0.019, rustedSteelMat, t < 4);
      addStrut(pB0, pA1, 0.019, rustedSteelMat, t < 4);
    }
  }

  // Central vertical coaxial cable waveguide & climb ladder spine
  const spinePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, towerH - 0.5, 8), darkIronMat);
  spinePipe.position.set(0, 0.3 + (towerH - 0.5) * 0.5, 0);
  spinePipe.castShadow = true;
  towerGroup.add(spinePipe);

  // Mid-tower steel service balcony + cellular sector arrays
  const midDeck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.18), darkIronMat);
  midDeck.position.y = 4.65;
  midDeck.castShadow = true;
  towerGroup.add(midDeck);

  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.24), radomeMat);
    panel.position.set(Math.cos(ang) * 0.62, 5.05, Math.sin(ang) * 0.62);
    panel.rotation.y = -ang;
    panel.castShadow = true;
    towerGroup.add(panel);
  }

  // Upper cantilevered observation & microwave dish deck + safety railing
  const topDeckY = 7.12;
  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 1.36), darkIronMat);
  topDeck.position.y = topDeckY;
  topDeck.castShadow = true;
  towerGroup.add(topDeck);

  const railLoop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.035, 1.4), rustedSteelMat);
  railLoop.position.y = topDeckY + 0.42;
  // Build hollow top railing with 4 bars instead of solid box
  towerGroup.remove(railLoop);
  for (const s of [-0.68, 0.68]) {
    const barX = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.03, 0.03), rustedSteelMat);
    barX.position.set(0, topDeckY + 0.44, s);
    towerGroup.add(barX);
    const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.38), rustedSteelMat);
    barZ.position.set(s, topDeckY + 0.44, 0);
    towerGroup.add(barZ);
  }
  for (const [cx, cz] of corners) {
    const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6), rustedSteelMat);
    stanchion.position.set(cx * 0.67, topDeckY + 0.22, cz * 0.67);
    towerGroup.add(stanchion);
  }

  // Sculpted Parabolic Microwave Drum Antennas (LatheGeometry + Radome Cover)
  const dishProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.16, 0.04),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.38, 0.28),
    new THREE.Vector2(0.36, 0.3),
  ];
  const dishGeo = new THREE.LatheGeometry(dishProfile, 18);
  dishGeo.rotateX(Math.PI / 2);

  for (const [dx, dy, dz, rotY, scale] of [
    [-0.52, 7.65, 0.36, -0.45, 1.05],
    [0.54, 7.92, 0.24, 0.55, 0.92],
    [0.08, 6.25, -0.52, Math.PI + 0.25, 0.85],
  ]) {
    const drumGroup = new THREE.Group();
    drumGroup.position.set(dx, dy, dz);
    drumGroup.rotation.y = rotY;
    drumGroup.scale.setScalar(scale);

    const dishShell = new THREE.Mesh(dishGeo, darkIronMat);
    dishShell.castShadow = true;
    drumGroup.add(dishShell);

    const radomeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 18), radomeMat);
    radomeCap.rotation.x = Math.PI / 2;
    radomeCap.position.z = 0.28;
    drumGroup.add(radomeCap);

    towerGroup.add(drumGroup);
  }

  // Lightning arrestor mast + top & mid crimson aviation beacons
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.046, 1.25, 8), rustedSteelMat);
  spire.position.y = 8.95;
  towerGroup.add(spire);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff8080,
    emissive: 0xff2929,
    emissiveIntensity: 6.2,
    roughness: 0.15,
  });
  const topBeaconY = 9.55;
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), beaconMat);
  beaconBulb.position.y = topBeaconY;
  towerGroup.add(beaconBulb);

  const midBeaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), beaconMat);
  midBeaconBulb.position.set(0.64, 4.76, 0.64);
  towerGroup.add(midBeaconBulb);

  const beaconLight = new THREE.PointLight(0xff3030, initialSector.beaconIntensity, 19, 1.45);
  beaconLight.position.set(0, topBeaconY, 0);
  towerGroup.add(beaconLight);

  const beaconGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('rgba(255,190,190,0.98)', 'rgba(235,44,44,0.44)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beaconGlowSprite.position.set(0, topBeaconY, 0);
  beaconGlowSprite.scale.set(3.2, 3.2, 1);
  towerGroup.add(beaconGlowSprite);

  // Tensioned steel guy-wires anchored into surrounding cliff ledges
  const wireMat = new THREE.LineBasicMaterial({ color: 0x627084, transparent: true, opacity: 0.45 });
  for (const [ax, az] of [
    [-4.9, 3.2],
    [5.2, 2.8],
    [0.5, -5.6],
  ]) {
    const worldX = towerGroup.position.x + ax;
    const worldZ = towerGroup.position.z + az;
    const anchorY = sampleMountainHeight(worldX, worldZ) - MOUNTAIN_SUMMIT_Y;

    const anchorBlock = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.45), concreteMat);
    anchorBlock.position.set(ax, anchorY + 0.1, az);
    anchorBlock.castShadow = true;
    towerGroup.add(anchorBlock);

    const ptsHigh = [new THREE.Vector3(0, topDeckY, 0), new THREE.Vector3(ax, anchorY + 0.26, az)];
    towerGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsHigh), wireMat));
    const ptsMid = [new THREE.Vector3(0, 4.65, 0), new THREE.Vector3(ax * 0.78, anchorY + 0.6, az * 0.78)];
    towerGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsMid), wireMat));
  }

  compoundGroup.add(towerGroup);
  scene.add(compoundGroup);

  // ── 6. MOUNTAIN RIDGE UTILITY POLE & CATENARY POWER LINES ───────────────
  const poleX = -5.8;
  const poleZ = 4.4;
  const poleBaseY = sampleMountainHeight(poleX, poleZ);
  const poleGroup = new THREE.Group();
  poleGroup.position.set(poleX, poleBaseY - 0.15, poleZ);
  const poleMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.4, 7), trunkMat);
  poleMast.position.y = 1.7;
  poleMast.castShadow = true;
  poleGroup.add(poleMast);
  const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), trunkMat);
  crossArm.position.y = 3.15;
  crossArm.rotation.y = 0.6;
  crossArm.castShadow = true;
  poleGroup.add(crossArm);
  scene.add(poleGroup);

  // Sagging catenary power cables from utility pole up to relay bunker roof
  const cableMat = new THREE.LineBasicMaterial({ color: 0x3b4452, transparent: true, opacity: 0.65 });
  for (const offset of [-0.36, 0.36]) {
    const pStart = new THREE.Vector3(poleX + offset * 0.8, poleBaseY + 3.0, poleZ - offset * 0.55);
    const pEnd = new THREE.Vector3(-2.15, MOUNTAIN_SUMMIT_Y + 1.65, 0.55 + offset * 0.8);
    const pMid = pStart.clone().lerp(pEnd, 0.5);
    pMid.y -= 0.72;
    const curve = new THREE.QuadraticBezierCurve3(pStart, pMid, pEnd);
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)), cableMat));
  }

  // Distant ghost relay tower on the far left alpine peak for world depth
  const farPeakX = -22;
  const farPeakZ = -18;
  const farPeakY = sampleMountainHeight(farPeakX, farPeakZ);
  const farSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.32, 4.4, 4), darkIronMat);
  farSpire.position.set(farPeakX, farPeakY + 2.0, farPeakZ);
  scene.add(farSpire);
  const farBeaconSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture('rgba(255,155,155,0.9)', 'rgba(235,45,45,0.34)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  farBeaconSprite.position.set(farPeakX, farPeakY + 4.35, farPeakZ);
  farBeaconSprite.scale.set(1.85, 1.85, 1);
  scene.add(farBeaconSprite);

  // ── 7. VOLUMETRIC DRIFTING MOUNTAIN VALLEY CLOUD / MIST DECKS ───────────
  const mistUniforms = {
    uTime: { value: 0 },
    uMistColor: { value: new THREE.Color(initSkyPal.mistColor) },
    uSunColor: { value: new THREE.Color(initSkyPal.sunColor) },
    uOpacity: { value: 0.56 },
  };
  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: mistUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uMistColor;
      uniform vec3 uSunColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.02 + vec2(9.1, 4.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 centered = vUv - 0.5;
        float edgeFade = 1.0 - smoothstep(0.24, 0.5, length(centered));
        vec2 p = vWorldPos.xz * 0.068 + vec2(uTime * 0.028, -uTime * 0.015);
        float n1 = fbm(p);
        float n2 = fbm(p * 1.9 - vec2(uTime * 0.02, 0.0));
        float cloud = smoothstep(0.32, 0.78, n1 * 0.65 + n2 * 0.35);
        vec3 col = mix(uMistColor, uSunColor * 0.65, smoothstep(0.45, 0.85, n2) * 0.45);
        gl_FragColor = vec4(col, cloud * edgeFade * uOpacity);
      }
    `,
  });

  const mistDecks = [];
  for (const [my, scale] of [
    [1.65, 86],
    [2.95, 78],
    [4.25, 68],
  ]) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale), mistMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = my;
    scene.add(plane);
    mistDecks.push(plane);
  }

  // ── 8. FINE WIND-DRIVEN ALPINE RAIN / MIST STREAKS ──────────────────────
  const rainCount = 130;
  const rainGeo = new THREE.BoxGeometry(0.012, 0.65, 0.012);
  const rainMat = new THREE.MeshBasicMaterial({
    color: 0xd0e2f8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.frustumCulled = false;
  const rainData = new Float32Array(rainCount * 4);
  for (let i = 0; i < rainCount; i++) {
    rainData[i * 4] = (((i * 73) % 100) / 100 - 0.5) * 24;
    rainData[i * 4 + 1] = MOUNTAIN_SUMMIT_Y - 1.5 + ((i * 41) % 100) / 100 * 14.5;
    rainData[i * 4 + 2] = (((i * 89) % 100) / 100 - 0.5) * 24;
    rainData[i * 4 + 3] = 7.5 + (i % 5) * 1.3;
  }
  scene.add(rainMesh);

  // ── 9. INTERACTIVE STATE, ORBIT DRAG & SECTOR TRANSITIONS ───────────────
  let activeSector = initialSector;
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
  let currentRainIntensity = initialSector.rainIntensity;
  let currentFogDensity = initialSector.fogDensity;
  let currentLampIntensity = initialSector.lampIntensity;
  let currentBeaconBase = initialSector.beaconIntensity;
  let currentBloomStrength = initialSector.bloomStrength;
  let contextLost = false;
  let lastSwRenderAt = 0;
  let forceRenderFrames = 4;

  _targetSkyCol.setHex(initialSector.skyColor);
  _targetFogCol.setHex(initialSector.fogColor);
  _targetKeyCol.setHex(initialSector.keyColor);
  _targetHemiSky.setHex(initialSector.hemiSky);
  _targetHemiGnd.setHex(initialSector.hemiGround);
  _keyCol.copy(_targetKeyCol);
  _hemiSky.copy(_targetHemiSky);
  _hemiGnd.copy(_targetHemiGnd);
  _skyZenithTarget.setHex(initSkyPal.zenith);
  _skyMidTarget.setHex(initSkyPal.mid);
  _skyHorizonTarget.setHex(initSkyPal.horizon);
  _skyCloudTarget.setHex(initSkyPal.cloudHi);
  _skySunTarget.setHex(initSkyPal.sunColor);
  _mistTarget.setHex(initSkyPal.mistColor);
  _gradeTarget.setHex(initSkyPal.gradeTint);

  function markInteracted() {
    if (hasInteracted) return;
    hasInteracted = true;
    onInteract?.();
  }

  const onPointerDown = (e) => {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragBaseYaw = orbitTargetYaw;
    dragBasePitch = orbitTargetPitch;
    canvasEl.setPointerCapture?.(e.pointerId);
    canvasEl.classList.add('is-dragging');
    markInteracted();
  };
  const onPointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    const clamped = clampOrbitOffset({
      yaw: dragBaseYaw - dx * 0.0052,
      pitch: dragBasePitch + dy * 0.0036,
    });
    orbitTargetYaw = clamped.yaw;
    orbitTargetPitch = clamped.pitch;
    forceRenderFrames = Math.max(forceRenderFrames, 3);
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
    forceRenderFrames = 4;
  };
  canvasEl.addEventListener('webglcontextlost', onContextLost);
  canvasEl.addEventListener('webglcontextrestored', onContextRestored);

  function setSector(sectorId, { immediate = false } = {}) {
    const next = resolveGameSector(sectorId);
    const pal = SECTOR_SKY_PALETTES[next.id] || SECTOR_SKY_PALETTES['last-tower'];
    activeSector = next;
    _targetSkyCol.setHex(next.skyColor);
    _targetFogCol.setHex(next.fogColor);
    _targetKeyCol.setHex(next.keyColor);
    _targetHemiSky.setHex(next.hemiSky);
    _targetHemiGnd.setHex(next.hemiGround);
    _keyPosTarget.set(...next.keyPos);
    _skyZenithTarget.setHex(pal.zenith);
    _skyMidTarget.setHex(pal.mid);
    _skyHorizonTarget.setHex(pal.horizon);
    _skyCloudTarget.setHex(pal.cloudHi);
    _skySunTarget.setHex(pal.sunColor);
    _mistTarget.setHex(pal.mistColor);
    _gradeTarget.setHex(pal.gradeTint);
    orbitTargetYaw = 0;
    orbitTargetPitch = 0;
    forceRenderFrames = isSoftwareGl ? 2 : 24;
    renderer.shadowMap.needsUpdate = true;

    if (immediate) {
      _camPos.set(...next.cameraPos);
      _camTarget.set(...next.cameraTarget);
      _keyPos.copy(_keyPosTarget);
      _skyCol.copy(_targetSkyCol);
      _fogCol.copy(_targetFogCol);
      _keyCol.copy(_targetKeyCol);
      _hemiSky.copy(_targetHemiSky);
      _hemiGnd.copy(_targetHemiGnd);
      skyUniforms.uZenith.value.copy(_skyZenithTarget);
      skyUniforms.uMid.value.copy(_skyMidTarget);
      skyUniforms.uHorizon.value.copy(_skyHorizonTarget);
      skyUniforms.uCloudHi.value.copy(_skyCloudTarget);
      skyUniforms.uSunColor.value.copy(_skySunTarget);
      mistUniforms.uMistColor.value.copy(_mistTarget);
      mistUniforms.uSunColor.value.copy(_skySunTarget);
      filmGradePass.uniforms.uTint.value.copy(_gradeTarget);
      currentRainIntensity = next.rainIntensity;
      currentFogDensity = next.fogDensity;
      currentLampIntensity = next.lampIntensity;
      currentBeaconBase = next.beaconIntensity;
      currentBloomStrength = next.bloomStrength;
    }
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
    bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    forceRenderFrames = Math.max(forceRenderFrames, 2);
  }

  function renderTick(dt = 0.016) {
    if (contextLost || document.hidden) return;
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    elapsed += safeDt;
    resize();

    // Smooth camera & lighting interpolation runs every tick so transitions converge cleanly
    const dampRate = 3.8;
    _camPos.x = stepDampedValue(_camPos.x, activeSector.cameraPos[0], dampRate, safeDt);
    _camPos.y = stepDampedValue(_camPos.y, activeSector.cameraPos[1], dampRate, safeDt);
    _camPos.z = stepDampedValue(_camPos.z, activeSector.cameraPos[2], dampRate, safeDt);

    _camTarget.x = stepDampedValue(_camTarget.x, activeSector.cameraTarget[0], dampRate, safeDt);
    _camTarget.y = stepDampedValue(_camTarget.y, activeSector.cameraTarget[1], dampRate, safeDt);
    _camTarget.z = stepDampedValue(_camTarget.z, activeSector.cameraTarget[2], dampRate, safeDt);

    _keyPos.x = stepDampedValue(_keyPos.x, _keyPosTarget.x, 3.0, safeDt);
    _keyPos.y = stepDampedValue(_keyPos.y, _keyPosTarget.y, 3.0, safeDt);
    _keyPos.z = stepDampedValue(_keyPos.z, _keyPosTarget.z, 3.0, safeDt);

    orbitYaw = stepDampedValue(orbitYaw, orbitTargetYaw, 6.2, safeDt);
    orbitPitch = stepDampedValue(orbitPitch, orbitTargetPitch, 6.2, safeDt);

    const breathYaw = Math.sin(elapsed * 0.34) * 0.036;
    const breathPitch = Math.cos(elapsed * 0.25) * 0.014;
    _orbitVec.copy(_camPos).sub(_camTarget);
    const radius = _orbitVec.length();
    const baseTheta = Math.atan2(_orbitVec.x, _orbitVec.z);
    const basePhi = Math.acos(Math.min(0.99, Math.max(-0.99, _orbitVec.y / Math.max(0.001, radius))));
    const theta = baseTheta + orbitYaw + breathYaw;
    const phi = Math.min(Math.PI * 0.56, Math.max(0.32, basePhi - (orbitPitch + breathPitch)));

    camera.position.set(
      _camTarget.x + radius * Math.sin(phi) * Math.sin(theta),
      Math.max(MOUNTAIN_SUMMIT_Y + 0.6, _camTarget.y + radius * Math.cos(phi)),
      _camTarget.z + radius * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(_camTarget);

    const colAlpha = 1 - Math.exp(-3.4 * safeDt);
    _skyCol.lerp(_targetSkyCol, colAlpha);
    _fogCol.lerp(_targetFogCol, colAlpha);
    _keyCol.lerp(_targetKeyCol, colAlpha);
    _hemiSky.lerp(_targetHemiSky, colAlpha);
    _hemiGnd.lerp(_targetHemiGnd, colAlpha);

    skyUniforms.uZenith.value.lerp(_skyZenithTarget, colAlpha);
    skyUniforms.uMid.value.lerp(_skyMidTarget, colAlpha);
    skyUniforms.uHorizon.value.lerp(_skyHorizonTarget, colAlpha);
    skyUniforms.uCloudHi.value.lerp(_skyCloudTarget, colAlpha);
    skyUniforms.uSunColor.value.lerp(_skySunTarget, colAlpha);
    skyUniforms.uSunDir.value.copy(_keyPos).normalize();
    skyUniforms.uTime.value = elapsed;

    mistUniforms.uTime.value = elapsed;
    mistUniforms.uMistColor.value.lerp(_mistTarget, colAlpha);
    mistUniforms.uSunColor.value.lerp(_skySunTarget, colAlpha);

    filmGradePass.uniforms.uTime.value = elapsed;
    filmGradePass.uniforms.uTint.value.lerp(_gradeTarget, colAlpha);

    scene.background.copy(_skyCol);
    scene.fog.color.copy(_fogCol);
    currentFogDensity = stepDampedValue(currentFogDensity, activeSector.fogDensity, 3.2, safeDt);
    scene.fog.density = currentFogDensity;

    keyLight.position.copy(_keyPos);
    keyLight.color.copy(_keyCol);
    keyLight.intensity = stepDampedValue(keyLight.intensity, activeSector.keyIntensity, 3.2, safeDt);
    hemiLight.color.copy(_hemiSky);
    hemiLight.groundColor.copy(_hemiGnd);

    currentBloomStrength = stepDampedValue(currentBloomStrength, activeSector.bloomStrength, 3.0, safeDt);
    bloomPass.strength = currentBloomStrength;

    currentLampIntensity = stepDampedValue(currentLampIntensity, activeSector.lampIntensity, 3.2, safeDt);
    const lampFlicker = 0.95 + Math.sin(elapsed * 6.8) * 0.025 + Math.sin(elapsed * 18.4) * 0.02;
    floodPointLight.intensity = currentLampIntensity * lampFlicker;
    floodConeMat.uniforms.uOpacity.value = 0.13 * lampFlicker * (currentLampIntensity / 5.5);

    currentBeaconBase = stepDampedValue(currentBeaconBase, activeSector.beaconIntensity, 3.2, safeDt);
    const beaconWave = 0.48 + 0.52 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.2), 2.0);
    beaconLight.intensity = currentBeaconBase * beaconWave;
    beaconMat.emissiveIntensity = 3.2 + beaconWave * 4.2;
    beaconGlowSprite.scale.setScalar(2.4 + beaconWave * 1.45);
    farBeaconSprite.scale.setScalar(1.35 + (1 - beaconWave * 0.5) * 0.8);

    currentRainIntensity = stepDampedValue(currentRainIntensity, activeSector.rainIntensity, 2.5, safeDt);
    foliageSystem.updateWind(elapsed, currentRainIntensity);
    rainMat.opacity = 0.22 * currentRainIntensity;
    for (let i = 0; i < rainCount; i++) {
      let ry = rainData[i * 4 + 1] - rainData[i * 4 + 3] * safeDt;
      let rx = rainData[i * 4] - 1.35 * safeDt;
      if (ry < MOUNTAIN_SUMMIT_Y - 2.2) {
        ry = MOUNTAIN_SUMMIT_Y + 12.8;
        rx = (((i * 73) % 100) / 100 - 0.5) * 24;
      }
      rainData[i * 4] = rx;
      rainData[i * 4 + 1] = ry;
      _dummy.position.set(rx, ry, rainData[i * 4 + 2]);
      _dummy.rotation.set(0, 0, -0.18);
      _dummy.scale.set(1, 0.75 + currentRainIntensity * 0.55, 1);
      _dummy.updateMatrix();
      rainMesh.setMatrixAt(i, _dummy.matrix);
    }
    rainMesh.instanceMatrix.needsUpdate = true;

    if (!isSoftwareGl && _keyPos.distanceToSquared(_keyPosTarget) > 0.04) {
      renderer.shadowMap.needsUpdate = true;
    }

    // Pace software WebGL cleanly so full shadow map + post-processing never starves the CPU
    if (isSoftwareGl) {
      const now = performance.now();
      const minGap = isDragging ? 220 : 520;
      if (forceRenderFrames <= 0 && now - lastSwRenderAt < minGap) return;
      if (forceRenderFrames > 0) forceRenderFrames--;
      lastSwRenderAt = now;
    }

    composer.render();
  }

  resize();
  renderTick(0.016);

  return {
    setSector,
    renderTick,
    resize,
    getState: () => ({
      sectorId: activeSector.id,
      caption: activeSector.caption,
      orbitYaw: Number(orbitYaw.toFixed(3)),
      orbitPitch: Number(orbitPitch.toFixed(3)),
      postProcessing: true,
      shadowsEnabled: renderer.shadowMap.enabled,
      foliage: foliageSystem.counts,
      mounted: true,
    }),
    dispose: () => {
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointercancel', onPointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      foliageSystem.dispose();
      envTex?.dispose();
      rockTex.map.dispose();
      rockTex.bumpMap.dispose();
      rockTex.roughnessMap.dispose();
      concreteMap.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
