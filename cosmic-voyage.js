import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CYGNUS_STARS,
  CYGNUS_EDGES,
  evaluateCosmicStage,
} from '/cosmic-voyage-logic.js?v=22';
import {
  createRealisticEarthTextures,
  createRealisticMoonTextures,
  createSolPlanetTextures,
  buildOrbitalSpaceStation,
} from '/cosmic-assets.js?v=25';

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
  const isMobileViewport =
    window.innerWidth <= 820 ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
  const textureQuality = isMobileViewport ? 'mobile' : isSoftwareGl ? 'medium' : 'high';
  const useShadows = !isSoftwareGl && !isMobileViewport;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: isMobileViewport ? 'default' : 'high-performance',
    });
  } catch {
    return noop;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.5 : 2));
  renderer.setClearColor(0x030306, 1);
  renderer.shadowMap.enabled = useShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const maxAniso = isMobileViewport ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030306);
  scene.fog = new THREE.FogExp2(0x030306, 0.0018);

  // Lazy metallic reflection map ONLY for the Space Station (NEVER applied to scene.environment)
  let envTex = null;
  function getStationEnvTex() {
    if (!envTex) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }
    return envTex;
  }

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 450);
  camera.position.set(2.0, 1.4, 45);
  scene.add(camera);

  // Deep-space lighting (hemiLight & rimLight drop to ~0 in Sol & Earth regimes for pitch-black space night sides)
  const hemiLight = new THREE.HemisphereLight(0x88b4ff, 0x10080c, 0.22);
  scene.add(hemiLight);

  // Dramatic 3/4 raking orbital sunlight: ~60% sunlit day crescent on right, ~40% pitch-black space night on left
  const earthSunDir = new THREE.Vector3(8.5, 2.4, 2.2).normalize();
  const keyLight = new THREE.DirectionalLight(0xfff5e6, 3.55);
  keyLight.position.copy(earthSunDir).multiplyScalar(28);
  keyLight.castShadow = useShadows;
  keyLight.shadow.mapSize.set(isMobileViewport ? 1024 : 2048, isMobileViewport ? 1024 : 2048);
  keyLight.shadow.camera.left = -11;
  keyLight.shadow.camera.right = 11;
  keyLight.shadow.camera.top = 11;
  keyLight.shadow.camera.bottom = -11;
  keyLight.shadow.camera.near = 6;
  keyLight.shadow.camera.far = 48;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.018;
  keyLight.shadow.radius = 2.4;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd42b2b, 0.34);
  rimLight.position.set(-14, -5, -18);
  scene.add(rimLight);

  // ── 1. DEEP-SPACE MULTI-SPECTRAL STARFIELD ──────────────────────────
  const starCount = isMobileViewport ? 1800 : 3400;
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

  const flareSize = isMobileViewport ? 192 : isSoftwareGl ? 256 : 384;
  const nebulaSize = isMobileViewport ? 224 : isSoftwareGl ? 384 : 512;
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

  // Real shadow-casting Solar PointLight at origin (calibrated realistic irradiance across all 8 planets + pitch-black night sides)
  const solSunLight = new THREE.PointLight(0xfff2dc, 0, 240, 0.35);
  solSunLight.castShadow = !isSoftwareGl;
  solSunLight.shadow.mapSize.set(1024, 1024);
  solSunLight.shadow.camera.near = 2.8;
  solSunLight.shadow.camera.far = 48;
  solSunLight.shadow.bias = -0.0008;
  solSunLight.shadow.normalBias = 0.03;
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

  // Lazy-built Earth/Moon procedural maps (built after first Cygnus paint so mobile loads instantaneously!)
  let earthMaps = null;
  let moonMaps = null;
  function ensureEarthMaps() {
    if (!earthMaps) earthMaps = createRealisticEarthTextures(maxAniso, textureQuality);
    return earthMaps;
  }
  function ensureMoonMaps() {
    if (!moonMaps) moonMaps = createRealisticMoonTextures(maxAniso, textureQuality);
    return moonMaps;
  }

  const planetSpecs = [
    { name: 'Mercury', r: 0.36, orbit: 4.9, speed: 0.55, angle: 0.7, preset: { type: 'rock', seed: 11, c1: [84, 80, 78], c2: [168, 158, 150] } },
    { name: 'Venus', r: 0.58, orbit: 7.0, speed: 0.41, angle: 2.3, atmo: [0.98, 0.78, 0.44], preset: { type: 'gas', bands: 5, seed: 22, c1: [168, 128, 70], c2: [238, 212, 156] } },
    { name: 'Earth', r: 0.78, orbit: 9.6, speed: 0.31, angle: 0.52, isEarth: true, atmo: [0.32, 0.68, 1.0], moons: [{ r: 0.19, dist: 1.48, speed: 1.35, color: 0xbcb8b2 }] },
    { name: 'Mars', r: 0.54, orbit: 12.2, speed: 0.24, angle: 4.1, atmo: [0.92, 0.44, 0.26], preset: { type: 'rock', seed: 44, polarIce: 0.72, c1: [124, 48, 28], c2: [216, 108, 62] } },
    { name: 'Jupiter', r: 1.86, orbit: 18.2, speed: 0.14, angle: 1.92, atmo: [0.94, 0.76, 0.54], preset: { type: 'gas', bands: 14, spot: true, seed: 55, c1: [138, 92, 62], c2: [236, 218, 188] }, moons: [{ r: 0.14, dist: 2.65, speed: 1.5, color: 0xe6c878 }, { r: 0.12, dist: 3.15, speed: 1.05, color: 0xd9d2c4 }, { r: 0.18, dist: 3.78, speed: 0.72, color: 0xa69a8c }] },
    { name: 'Saturn', r: 1.54, orbit: 24.2, speed: 0.10, angle: 5.28, hasRings: true, atmo: [0.95, 0.84, 0.62], preset: { type: 'gas', bands: 11, seed: 66, c1: [166, 142, 98], c2: [240, 222, 178] }, moons: [{ r: 0.17, dist: 4.25, speed: 0.65, color: 0xdcb46c }] },
    { name: 'Uranus', r: 0.96, orbit: 29.5, speed: 0.075, angle: 3.1, atmo: [0.48, 0.86, 0.96], preset: { type: 'gas', bands: 4, seed: 77, c1: [108, 178, 194], c2: [192, 236, 242] } },
    { name: 'Neptune', r: 0.94, orbit: 34.0, speed: 0.06, angle: 0.25, atmo: [0.24, 0.52, 0.98], preset: { type: 'gas', bands: 6, seed: 88, c1: [28, 62, 164], c2: [94, 148, 242] } },
  ];

  const solPlanets = [];
  const solFadeMaterials = [
    { mat: sunCoronaMat, baseOp: 0.94 },
    { mat: eclipticMat, baseOp: 0.45 },
  ];
  const solAtmoMaterials = [];
  let saturnRingUniforms = null;
  let saturnPlanetUniforms = null;
  let asteroidBelt = null;
  let solBuilt = false;

  function ensureSolStageBuilt() {
    if (solBuilt) return;
    solBuilt = true;
    const eMaps = ensureEarthMaps();
    const saturnRingTex = createSaturnRingTexture(maxAniso);
    const sharedPlanetGeo = new THREE.SphereGeometry(1, isMobileViewport ? 36 : 64, isMobileViewport ? 28 : 48);
    const sharedMoonGeo = new THREE.SphereGeometry(1, isMobileViewport ? 16 : 24, isMobileViewport ? 12 : 18);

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
      opacity: spec.isEarth ? 0.56 : 0.18,
    });
    const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
    solGroup.add(orbitLine);
    solFadeMaterials.push({ mat: orbitMat, baseOp: spec.isEarth ? 0.56 : 0.18 });

    const pivot = new THREE.Group();
    let mat;
    if (spec.isEarth) {
      mat = new THREE.MeshStandardMaterial({
        map: eMaps.albedoMap,
        roughnessMap: eMaps.roughnessMap,
        normalMap: eMaps.normalMap,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughness: 1.0,
        metalness: 0.02,
        envMapIntensity: 0.0,
        transparent: true,
        opacity: 1,
      });
    } else {
      const pMaps = createSolPlanetTextures(spec.preset, maxAniso, textureQuality);
      mat = new THREE.MeshStandardMaterial({
        map: pMaps.albedoMap,
        normalMap: pMaps.normalMap,
        normalScale: new THREE.Vector2(spec.preset.type === 'rock' ? 1.8 : 0.55, spec.preset.type === 'rock' ? 1.8 : 0.55),
        roughness: spec.preset.type === 'rock' ? 0.94 : 0.86,
        metalness: 0.0,
        envMapIntensity: 0.0,
        transparent: true,
        opacity: 1,
      });
    }

    // Analytic Ring-on-Planet Shadow cast across Saturn's cloud bands!
    if (spec.hasRings) {
      saturnPlanetUniforms = {
        uPlanetPos: { value: new THREE.Vector3() },
        uRingNormal: { value: new THREE.Vector3(0, 1, 0) },
        uRingInner: { value: spec.r * 1.35 },
        uRingOuter: { value: spec.r * 2.48 },
        uRingMap: { value: saturnRingTex },
      };
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uPlanetPos = saturnPlanetUniforms.uPlanetPos;
        shader.uniforms.uRingNormal = saturnPlanetUniforms.uRingNormal;
        shader.uniforms.uRingInner = saturnPlanetUniforms.uRingInner;
        shader.uniforms.uRingOuter = saturnPlanetUniforms.uRingOuter;
        shader.uniforms.uRingMap = saturnPlanetUniforms.uRingMap;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vSaturnWorldPos;')
          .replace(
            '#include <worldpos_vertex>',
            '#include <worldpos_vertex>\nvSaturnWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform vec3 uPlanetPos;
            uniform vec3 uRingNormal;
            uniform float uRingInner;
            uniform float uRingOuter;
            uniform sampler2D uRingMap;
            varying vec3 vSaturnWorldPos;`
          )
          .replace(
            '#include <dithering_fragment>',
            `vec3 sunDirSat = normalize(-vSaturnWorldPos);
            float denomSat = dot(sunDirSat, uRingNormal);
            if (abs(denomSat) > 0.001) {
              float tHit = dot(uPlanetPos - vSaturnWorldPos, uRingNormal) / denomSat;
              if (tHit > 0.0) {
                vec3 hitP = vSaturnWorldPos + sunDirSat * tHit;
                float rHit = length(hitP - uPlanetPos);
                if (rHit > uRingInner && rHit < uRingOuter) {
                  float ringU = (rHit - uRingInner) / (uRingOuter - uRingInner);
                  float ringAlpha = texture2D(uRingMap, vec2(ringU, 0.5)).a;
                  gl_FragColor.rgb *= (1.0 - ringAlpha * 0.82);
                }
              }
            }
            #include <dithering_fragment>`
          );
      };
    }

    const mesh = new THREE.Mesh(sharedPlanetGeo, mat);
    mesh.scale.setScalar(spec.r);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    pivot.add(mesh);
    solFadeMaterials.push({ mat, baseOp: 1 });

    // Subtle sunlit-side atmospheric limb scattering shell for planets with atmospheres
    if (spec.atmo) {
      const atmoMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(spec.atmo[0], spec.atmo[1], spec.atmo[2]) },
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
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;
          void main() {
            vec3 N = normalize(vWorldNormal);
            vec3 V = normalize(cameraPosition - vWorldPos);
            vec3 L = normalize(-vWorldPos);
            float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.6);
            float lit = smoothstep(-0.18, 0.45, dot(N, L));
            float a = fresnel * lit * 0.72 * uOpacity;
            gl_FragColor = vec4(uColor * a, a);
          }
        `,
      });
      const atmoMesh = new THREE.Mesh(sharedPlanetGeo, atmoMat);
      atmoMesh.scale.setScalar(spec.r * 1.055);
      pivot.add(atmoMesh);
      solAtmoMaterials.push(atmoMat);
    }

    // Orbiting Moons with real solar shadows
    const planetMoons = [];
    if (spec.moons) {
      spec.moons.forEach((mSpec, mIdx) => {
        const mMat = new THREE.MeshStandardMaterial({
          color: mSpec.color,
          map: moonMaps.albedoMap,
          normalMap: moonMaps.normalMap,
          normalScale: new THREE.Vector2(1.6, 1.6),
          roughness: 0.95,
          metalness: 0.0,
          envMapIntensity: 0.0,
          transparent: true,
          opacity: 1,
        });
        const mMesh = new THREE.Mesh(sharedMoonGeo, mMat);
        mMesh.scale.setScalar(mSpec.r);
        mMesh.castShadow = !isSoftwareGl;
        mMesh.receiveShadow = !isSoftwareGl;
        pivot.add(mMesh);
        solFadeMaterials.push({ mat: mMat, baseOp: 1 });
        planetMoons.push({ mesh: mMesh, spec: mSpec, phase: mIdx * 2.1 + 0.6 });
      });
    }

    // Saturn translucent multi-band rings with analytic real-time planet-on-ring eclipse shadow!
    let ringMesh = null;
    if (spec.hasRings) {
      const rGeo = new THREE.RingGeometry(spec.r * 1.35, spec.r * 2.48, 128);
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
        uOpacity: { value: 0.94 },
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
              shadow = smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.03, perp);
              shadow = mix(0.03, 1.0, shadow);
            }
            gl_FragColor = vec4(tex.rgb * shadow * 1.12, tex.a * uOpacity);
          }
        `,
      });
      ringMesh = new THREE.Mesh(rGeo, rMat);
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
      const targetRing = new THREE.Mesh(new THREE.RingGeometry(spec.r * 1.55, spec.r * 1.72, 64), targetRingMat);
      targetRing.rotation.x = Math.PI * 0.5;
      pivot.add(targetRing);
      solFadeMaterials.push({ mat: targetRingMat, baseOp: 0.78 });
    }

    solGroup.add(pivot);
    solPlanets.push({ pivot, mesh, spec, moons: planetMoons, ringMesh });
  });

  // Instanced Main Asteroid Belt (faceted rocks between Mars & Jupiter, pure solar lighting)
  const asteroidCount = isMobileViewport ? 120 : 220;
  const asteroidGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const asteroidMat = new THREE.MeshStandardMaterial({
    color: 0x9c9288,
    roughness: 0.94,
    metalness: 0.06,
    envMapIntensity: 0.0,
    transparent: true,
    opacity: 0.85,
  });
  asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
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
  solFadeMaterials.push({ mat: asteroidMat, baseOp: 0.85 });
  }

  // ── 5. STAGE 4: CINEMA-GRADE REALISTIC 3D EARTH, LRO MOON & SPACE STATION (LAZY) ──
  const earthHeroGroup = new THREE.Group();
  earthHeroGroup.visible = false;
  scene.add(earthHeroGroup);

  let earthBuilt = false;
  let earthSphere = null;
  let earthClouds = null;
  let earthSurfaceUniforms = null;
  let earthAtmoInnerMat = null;
  let earthAtmoOuterMat = null;
  let moonMesh = null;
  let satOrbitPivot = null;
  let spaceStation = null;
  let earthFadeMaterials = [];

  function ensureEarthStageBuilt() {
    if (earthBuilt) return;
    earthBuilt = true;

    const eMaps = ensureEarthMaps();
    const mMaps = ensureMoonMaps();

    const earthSystem = new THREE.Group();
    earthSystem.rotation.z = THREE.MathUtils.degToRad(23.4); // Real axial tilt
    earthHeroGroup.add(earthSystem);

    // Earth Surface Sphere: Normal-Mapped Ridged Topography + Real Cloud Shadows + Golden Twilight + Night City Webs
    earthSurfaceUniforms = {
      uSunDir: { value: earthSunDir.clone() },
      uCloudMap: { value: eMaps.cloudMap },
      uCloudOffset: { value: 0.02 },
    };
    const earthSurfaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: eMaps.albedoMap,
      roughnessMap: eMaps.roughnessMap,
      normalMap: eMaps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 1.0,
      metalness: 0.02,
      emissive: new THREE.Color(0xffb85c),
      emissiveMap: eMaps.nightMap,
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
        // Cast crisp directional shadows from the elevated swirling cloud deck onto oceans & land
        float earthNdotL = dot(normalize(vWorldNormalEarth), normalize(uSunDir));
        float sunFace = smoothstep(-0.02, 0.28, earthNdotL);
        vec2 shadowUv = vec2(fract(vMapUv.x + uCloudOffset - 0.0075), clamp(vMapUv.y + 0.0038, 0.001, 0.999));
        float cloudShadow = texture2D(uCloudMap, shadowUv).a * sunFace * 0.56;
        diffuseColor.rgb *= (1.0 - cloudShadow);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float dayDot = dot(normalize(vWorldNormalEarth), normalize(uSunDir));
        float nightMask = smoothstep(0.03, -0.14, dayDot);
        totalEmissiveRadiance *= nightMask;`
      );
  };

  earthSphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.65, isMobileViewport ? 64 : 112, isMobileViewport ? 48 : 84),
    earthSurfaceMat
  );
  earthSphere.castShadow = useShadows;
  earthSphere.receiveShadow = useShadows;
  earthSystem.add(earthSphere);

  // Independent Swirling Cloud Layer Sphere with subtle twilight amber kiss & true pitch-black night falloff
  const earthCloudMat = new THREE.MeshStandardMaterial({
    map: eMaps.cloudMap,
    transparent: true,
    opacity: 0.92,
    roughness: 0.96,
    metalness: 0.0,
    depthWrite: false,
  });
  earthCloudMat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = earthSurfaceUniforms.uSunDir;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCloudWorldNormal;')
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nvCloudWorldNormal = normalize(mat3(modelMatrix) * objectNormal);'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;\nvarying vec3 vCloudWorldNormal;')
      .replace(
        '#include <dithering_fragment>',
        `float cNdotL = dot(normalize(vCloudWorldNormal), normalize(uSunDir));
        float cTwilight = exp(-pow((cNdotL - 0.02) * 14.0, 2.0));
        gl_FragColor.rgb += vec3(0.28, 0.10, 0.03) * cTwilight * gl_FragColor.a;
        float cDark = smoothstep(-0.18, 0.06, cNdotL);
        gl_FragColor.rgb *= (0.015 + 0.985 * cDark);
        #include <dithering_fragment>`
      );
  };
  earthClouds = new THREE.Mesh(
    new THREE.SphereGeometry(2.695, isMobileViewport ? 56 : 96, isMobileViewport ? 42 : 72),
    earthCloudMat
  );
  earthClouds.renderOrder = 2;
  earthSystem.add(earthClouds);

  // Layer A: Front-Side Rayleigh Limb Scattering (vivid sapphire horizon + warm crimson/amber terminator)
  earthAtmoInnerMat = new THREE.ShaderMaterial({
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
        float dayLit = smoothstep(-0.18, 0.40, ndotl);
        float terminator = exp(-pow((ndotl + 0.02) * 5.2, 2.0));
        vec3 blueRayleigh = vec3(0.24, 0.62, 1.0);
        vec3 sunsetScatter = vec3(1.0, 0.42, 0.18);
        vec3 col = mix(blueRayleigh, sunsetScatter, terminator * 0.56);
        float alpha = fresnel * (0.02 + dayLit * 0.92) * uOpacity;
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });
  const earthAtmoInner = new THREE.Mesh(new THREE.SphereGeometry(2.712, 72, 54), earthAtmoInnerMat);
  earthAtmoInner.renderOrder = 3;
  earthHeroGroup.add(earthAtmoInner);

  // Layer B: Soft Exosphere Outer Glow (fades smoothly to 0.0 at outer edge — zero hard ring!)
  earthAtmoOuterMat = new THREE.ShaderMaterial({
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
        float softHalo = pow(clamp(dot(-N, V), 0.0, 1.0), 4.6);
        float dayLit = smoothstep(-0.20, 0.50, dot(N, L));
        vec3 glowCol = vec3(0.24, 0.58, 1.0);
        float alpha = softHalo * dayLit * 0.94 * uOpacity;
        gl_FragColor = vec4(glowCol * alpha, alpha);
      }
    `,
  });
  const earthAtmoOuter = new THREE.Mesh(new THREE.SphereGeometry(2.86, 72, 54), earthAtmoOuterMat);
  earthAtmoOuter.renderOrder = 4;
  earthHeroGroup.add(earthAtmoOuter);

  // High-Detail LRO Cratered Moon with True Tangent-Space Normal Map & Pitch-Black Shadowed Crescent
  const moonMat = new THREE.MeshStandardMaterial({
    map: mMaps.albedoMap,
    normalMap: mMaps.normalMap,
    normalScale: new THREE.Vector2(2.3, 2.3),
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: true,
    opacity: 1,
  });
  moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.74, isMobileViewport ? 48 : 84, isMobileViewport ? 36 : 64),
    moonMat
  );
  moonMesh.castShadow = useShadows;
  moonMesh.receiveShadow = useShadows;
  // Positioned cleanly in Earth's upper-left background sky — outside Earth's shadow umbra & guaranteed inside the Earth showcase frustum
  moonMesh.position.set(-6.5, 2.25, -4.8);
  earthHeroGroup.add(moonMesh);

  // High-Detail 24-Part Composite Orbital Space Station (ISS / Cygnus Deep-Space Observatory in tight LEO)
  satOrbitPivot = new THREE.Group();
  satOrbitPivot.rotation.z = 0.34;
  earthHeroGroup.add(satOrbitPivot);

  const satOrbitRadius = 3.22;
  spaceStation = buildOrbitalSpaceStation(maxAniso, !useShadows, getStationEnvTex());
  spaceStation.group.position.set(satOrbitRadius, 0, 0);
  satOrbitPivot.add(spaceStation.group);

  // Subtle crimson orbital telemetry ring around Earth
  const satTrackPts = [];
  for (let i = 0; i < 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    satTrackPts.push(new THREE.Vector3(Math.cos(a) * satOrbitRadius, 0, Math.sin(a) * satOrbitRadius));
  }
  const satTrackMat = new THREE.LineBasicMaterial({
    color: 0xe83b3b,
    transparent: true,
    opacity: 0.24,
  });
  satOrbitPivot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(satTrackPts), satTrackMat));

  earthFadeMaterials = [
    { mat: earthSurfaceMat, baseOp: 1 },
    { mat: earthCloudMat, baseOp: 0.92 },
    { mat: moonMat, baseOp: 1 },
    ...spaceStation.fadeMaterials,
    { mat: satTrackMat, baseOp: 0.24 },
  ];
  }

  // ── 5B. VOLUMETRIC GLSL STRATOSPHERIC CLOUD-BREACH PASS ──────────────
  // Camera-mounted procedural FBM cloud-deck & Rayleigh twilight mist shader (zero chunky cartoon beams!)
  const reentryGroup = new THREE.Group();
  reentryGroup.visible = false;
  camera.add(reentryGroup);

  const reentryVeilMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uProgress: { value: 0 },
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
      uniform float uIntensity;
      uniform float uProgress;
      varying vec2 vUv;

      float h2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float n2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x),
          mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += n2(p) * a;
          p = p * 2.08 + vec2(1.7, -1.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p * vec2(1.0, 1.2));
        // Subtle radial cloud zoom as you dive through the stratosphere deck
        float zoom = 1.0 - clamp((uProgress - 0.88) * 3.8, 0.0, 0.65);
        vec2 uvCloud = p * zoom * 1.9 + vec2(uTime * 0.06, -uTime * 0.04);
        float c1 = fbm(uvCloud);
        float c2 = fbm(uvCloud * 2.15 + vec2(c1 * 1.1, -c1 * 0.8));
        float cloudMask = smoothstep(0.28, 0.82, c1 * 0.55 + c2 * 0.45);

        // Cinema color grade: high-altitude sapphire-silver rim -> moody nocturnal dusk matching "Another Sky"
        vec3 deepNocturne = vec3(0.05, 0.07, 0.11);
        vec3 stratosphereBlue = vec3(0.20, 0.44, 0.72);
        vec3 silverCloud = vec3(0.76, 0.84, 0.94);
        vec3 twilightGlow = vec3(0.54, 0.34, 0.38);

        vec3 col = mix(deepNocturne, stratosphereBlue, smoothstep(0.15, 0.78, c1));
        col = mix(col, silverCloud, smoothstep(0.54, 0.90, c2) * 0.68);
        col += twilightGlow * exp(-r * r * 1.6) * 0.28;

        // Soft peripheral cloud embrace that swells smoothly into full cloud-breach mist
        float vignette = smoothstep(0.18, 1.08, r);
        float alpha = clamp((cloudMask * 0.68 + vignette * 0.38) * uIntensity * 0.84, 0.0, 0.86);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const reentryVeilMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.6), reentryVeilMat);
  reentryVeilMesh.position.set(0, 0, -1.6);
  reentryVeilMesh.renderOrder = 10;
  reentryGroup.add(reentryVeilMesh);

  let smoothRoll = 0;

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

    const targetDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.5 : 2);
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

    // 4. Sol System (Sun + Volumetric Corona + 8 Shadowed Planets + Moons + Saturn Dual Shadows + Asteroid Belt)
    const solOp = info.solOpacity;
    const earthOp = info.earthOpacity;
    // Pure deep-space lighting: zero ambient washout on planets so night hemispheres plunge into true pitch-black vacuum
    keyLight.intensity = 3.55 * earthOp + 1.2 * cygOp;
    hemiLight.intensity = 0.002 * earthOp + 0.002 * solOp + 0.22 * cygOp;
    rimLight.intensity = 0.34 * cygOp;

    solGroup.visible = solOp > 0.01;
    if (solGroup.visible) {
      ensureSolStageBuilt();
      sunShaderMat.uniforms.uTime.value = elapsed;
      sunShaderMat.uniforms.uOpacity.value = solOp;
      sunRaysMat.uniforms.uTime.value = elapsed;
      sunRaysMat.uniforms.uOpacity.value = 0.85 * solOp;
      solSunLight.intensity = 10.5 * solOp;
      solFadeMaterials.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * solOp;
      });
      solAtmoMaterials.forEach((m) => {
        m.uniforms.uOpacity.value = solOp;
      });
      solGroup.rotation.y = smoothPtrX * 0.06;
      if (asteroidBelt) asteroidBelt.rotation.y = elapsed * 0.035;
      solPlanets.forEach(({ pivot, mesh, spec, moons, ringMesh }) => {
        const a = spec.angle + elapsed * spec.speed * 0.35;
        pivot.position.set(Math.cos(a) * spec.orbit, 0, Math.sin(a) * spec.orbit);
        mesh.rotation.y += dt * (spec.isEarth ? 0.5 : 0.32);
        if (moons && moons.length) {
          moons.forEach((m) => {
            const ma = m.phase + elapsed * m.spec.speed * 0.5;
            m.mesh.position.set(Math.cos(ma) * m.spec.dist, Math.sin(ma * 0.7) * 0.14, Math.sin(ma) * m.spec.dist);
            m.mesh.rotation.y = ma;
          });
        }
        if (spec.hasRings && saturnRingUniforms) {
          pivot.getWorldPosition(saturnRingUniforms.uPlanetPos.value);
          saturnRingUniforms.uOpacity.value = 0.94 * solOp;
          if (saturnPlanetUniforms && ringMesh) {
            saturnPlanetUniforms.uPlanetPos.value.copy(saturnRingUniforms.uPlanetPos.value);
            saturnPlanetUniforms.uRingNormal.value.set(0, 0, 1).applyQuaternion(ringMesh.getWorldQuaternion(_dummy.quaternion)).normalize();
          }
        }
      });
    } else {
      solSunLight.intensity = 0;
    }

    // Portrait mobile framing factor (0 on desktop landscape, up to 1 on narrow 390x844 phones)
    const portraitBoost = Math.max(0, Math.min(1, (0.95 - camera.aspect) / 0.52));

    // 5. Realistic High-Fidelity 3D Earth, LRO Moon & 24-Part Space Station Composite
    const reentryOp = info.reentryIntensity || 0;
    earthHeroGroup.visible = earthOp > 0.01;
    if (earthHeroGroup.visible) {
      ensureEarthStageBuilt();
      earthFadeMaterials.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * earthOp;
      });
      // Ignite Earth's Rayleigh atmospheric limb glow smoothly as we plunge into the stratosphere
      earthAtmoInnerMat.uniforms.uOpacity.value = earthOp * (1 + reentryOp * 0.78);
      earthAtmoOuterMat.uniforms.uOpacity.value = earthOp * (1 + reentryOp * 0.65);
      // Rotate so Americas/Atlantic/Europe straddle the crisp orbital day/night terminator with glowing city constellations
      const earthRot = 3.85 + elapsed * 0.042 + (progress - 0.72) * 0.9;
      const cloudRot = 3.96 + elapsed * 0.062 + (progress - 0.72) * 1.15;
      earthSphere.rotation.y = earthRot;
      earthClouds.rotation.y = cloudRot;
      earthSurfaceUniforms.uCloudOffset.value = (cloudRot - earthRot) / (Math.PI * 2);
      // Frame the realistically scaled 24-part Space Station gliding along Earth's sunlit upper-right LEO limb
      satOrbitPivot.rotation.y = -0.42 - portraitBoost * 0.52 + elapsed * 0.048;
      spaceStation.update(elapsed);
      // Stately lunar libration keeping the cratered Moon framed in Earth's upper-left sky on both landscape & portrait screens
      moonMesh.rotation.y = 1.38 + elapsed * 0.015;
      const moonBaseX = -6.5 + portraitBoost * 4.35;
      const moonBaseY = 2.25 + portraitBoost * 1.9;
      moonMesh.position.set(
        moonBaseX + Math.sin(elapsed * 0.032) * 0.36,
        moonBaseY + Math.cos(elapsed * 0.026) * 0.16,
        -4.8 + Math.cos(elapsed * 0.032) * 0.32
      );
    }

    // 5B. Volumetric Stratospheric Cloud-Breach Pass
    reentryGroup.visible = reentryOp > 0.01;
    if (reentryGroup.visible) {
      reentryVeilMat.uniforms.uTime.value = elapsed;
      reentryVeilMat.uniforms.uIntensity.value = reentryOp;
      reentryVeilMat.uniforms.uProgress.value = progress;
    }

    // 6. Camera Path + Gentle Parallax Damping + Portrait Mobile Pullback + Banked Atmospheric Roll
    const [tx, ty, tz] = info.cameraPos;
    const [lx, ly, lz] = info.cameraLookAt;
    const parallaxFade = 1 - reentryOp * 0.75;
    const plungeRelease = 1 - Math.min(1, Math.max(0, (progress - 0.87) / 0.08));
    const portraitZAdd = portraitBoost * plungeRelease * (progress < 0.46 ? 22 : progress < 0.74 ? 14 : 7.8);
    const portraitFovAdd = portraitBoost * plungeRelease * 8.5;
    const targetFov = info.fov + portraitFovAdd;
    _camTargetPos.set(
      tx + smoothPtrX * 1.15 * parallaxFade,
      ty + smoothPtrY * 0.7 * parallaxFade,
      tz + portraitZAdd
    );
    _camTargetLook.set(lx, ly, lz);
    const targetRoll = info.cameraRoll || 0;

    if (snapCamera) {
      camera.position.copy(_camTargetPos);
      _curLook.copy(_camTargetLook);
      smoothRoll = targetRoll;
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    } else {
      const k = 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(_camTargetPos, k);
      _curLook.lerp(_camTargetLook, k);
      smoothRoll += (targetRoll - smoothRoll) * k;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * k;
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

  let idleTimerA = 0;
  let idleTimerB = 0;
  let disposed = false;

  function scheduleDeepStages() {
    const schedule = (fn, delay) =>
      typeof window.requestIdleCallback === 'function'
        ? window.setTimeout(() => {
            if (!disposed) window.requestIdleCallback(() => !disposed && fn(), { timeout: 1400 });
          }, delay)
        : window.setTimeout(() => !disposed && fn(), delay);

    // Hydrate Earth/Moon & Sol System quietly in idle slices AFTER Cygnus has already painted
    idleTimerA = schedule(() => {
      ensureEarthStageBuilt();
      idleTimerB = schedule(() => {
        ensureSolStageBuilt();
      }, isMobileViewport ? 500 : 280);
    }, isMobileViewport ? 1200 : 220);
  }

  function dispose() {
    disposed = true;
    window.removeEventListener('resize', resize);
    resizeObserver?.disconnect();
    clearTimeout(swTimerId);
    clearTimeout(idleTimerA);
    clearTimeout(idleTimerB);
    envTex?.dispose();
    renderer.dispose();
  }

  // Render initial Cygnus frame immediately — zero blocking procedural Earth/Sol startup lag!
  if (ensureCanvasSize(true)) {
    applySceneState(0.016, true);
    renderer.render(scene, camera);
  }
  scheduleDeepStages();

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
