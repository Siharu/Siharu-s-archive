import * as THREE from 'three';
import {
  CYGNUS_STARS,
  CYGNUS_EDGES,
  evaluateCosmicStage,
  createGalacticHelixFrame,
  computeHelicalBodyPosition,
  fillHelicalTrailBuffer,
} from '/cosmic-voyage-logic.js?v=35';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — HIGH-FIDELITY 3D POWERS-OF-TEN COSMIC DESCENT ENGINE
   Cygnus Constellation -> Interstellar Warp -> Sol System -> Realistic Earth
   Works identically on hardware GPUs and software WebGL (SwiftShader)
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

// Procedural Dark Molecular Dust Shadow Cloud (Great Rift / Bok Globules with subtle backlit scatter rim)
function createDarkDustShadowTexture(rimColor = [175, 76, 62], seed = 63.4, size = 384, maxAniso = 4) {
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
      const dist = Math.hypot(nx * 0.92, ny * 1.18);
      const idx = (y * size + x) * 4;
      if (dist >= 1.0) {
        d[idx + 3] = 0;
        continue;
      }
      const wx = fbm2(nx * 2.4 + 1.9, ny * 2.4 - 2.6, 4, seed);
      const wy = fbm2(ny * 2.4 + 4.1, nx * 2.4 + 0.8, 4, seed + 17.3);
      const n = fbm2((nx + (wx - 0.5) * 0.95) * 3.2 + 2.0, (ny + (wy - 0.5) * 0.95) * 3.2 + 2.0, 5, seed + 41.7);
      const env = Math.pow(Math.max(0, 1.0 - dist), 1.65);
      const dens = Math.max(0, (n - 0.30) * 1.95) * env;
      // Backlit warm dust-scattering rim along thinner edges, deep opaque carbonaceous shadow inside dense core
      const rim = Math.exp(-Math.pow((dens - 0.24) * 5.2, 2.0)) * 0.42;
      const coreDark = Math.min(1, dens * 1.35);
      d[idx] = Math.min(255, Math.round(6 + rimColor[0] * rim));
      d[idx + 1] = Math.min(255, Math.round(5 + rimColor[1] * rim));
      d[idx + 2] = Math.min(255, Math.round(12 + rimColor[2] * rim));
      d[idx + 3] = Math.min(255, Math.round(Math.min(0.86, coreDark * 0.84) * 255));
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
  const isMobileViewport =
    window.innerWidth <= 820 &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const preKnownSw = Boolean(window.__siharuGpuInfo?.isSoftwareGl);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: !preKnownSw,
      alpha: false,
      powerPreference: isMobileViewport ? 'default' : 'high-performance',
    });
  } catch {
    return noop;
  }

  const isSoftwareGl = detectSoftwareWebGLFromContext(renderer.getContext());
  const textureQuality = isMobileViewport ? 'mobile' : isSoftwareGl ? 'medium' : 'high';
  const useShadows = !isSoftwareGl && !isMobileViewport;

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.5 : 2));
  renderer.setClearColor(0x030306, 1);
  renderer.shadowMap.enabled = useShadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const maxAniso = isMobileViewport ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030306);
  scene.fog = new THREE.FogExp2(0x030306, 0.0018);

  // Lazy metallic reflection map ONLY for metallic gimbals & Space Station (NEVER blocks Stage 1 paint)
  let envTex = null;
  let roomEnvLoading = false;
  const envMappedMaterials = [];

  function loadRoomEnvAsync() {
    if (envTex || roomEnvLoading || disposed) return;
    roomEnvLoading = true;
    import('three/addons/environments/RoomEnvironment.js')
      .then(({ RoomEnvironment }) => {
        if (disposed || contextLost || envTex) return;
        const pmrem = new THREE.PMREMGenerator(renderer);
        envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
        envMappedMaterials.forEach((mat) => {
          if (mat && !mat.envMap) {
            mat.envMap = envTex;
            mat.needsUpdate = true;
          }
        });
        if (spaceStation?.group) {
          spaceStation.group.traverse((obj) => {
            if (obj.isMesh && obj.material && 'envMap' in obj.material && !obj.material.envMap) {
              obj.material.envMap = envTex;
              obj.material.needsUpdate = true;
            }
          });
        }
      })
      .catch(() => {});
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

  // Dedicated Dynamic Cygnus Stage Starlight Rig (illuminates 3D PBR astrometric gimbals & dust monoliths with shadows/rims)
  const cygnusX1Light = new THREE.PointLight(0xff5244, 7.5, 48, 1.35);
  cygnusX1Light.position.set(2.8, -2.2, -11.6);
  scene.add(cygnusX1Light);

  const cygnusDenebLight = new THREE.PointLight(0x96c8ff, 5.2, 58, 1.25);
  cygnusDenebLight.position.set(-0.6, 12.2, -14.0);
  scene.add(cygnusDenebLight);

  // ── 0A. HARDWARE POST-PROCESSING PIPELINE — dynamically imported AFTER Stage 1 paints ──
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

        const nextBloom = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.38, 0.52, 0.72);
        nextComposer.addPass(nextBloom);

        const nextOptical = new ShaderPass({
          uniforms: {
            tDiffuse: { value: null },
            uTime: { value: elapsed },
            uCygnusFocus: { value: 1 },
            uEarthFocus: { value: 0 },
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
            uniform float uCygnusFocus;
            uniform float uEarthFocus;
            varying vec2 vUv;
            float hash21(vec2 p) {
              p = fract(p * vec2(123.34, 456.21));
              p += dot(p, p + 45.32);
              return fract(p.x * p.y);
            }
            void main() {
              vec2 p = vUv - 0.5;
              float dist = length(p);
              float focusBoost = max(uCygnusFocus, uEarthFocus);
              // Subtle astrograph telephoto radial dispersion near frame edges
              float ca = (0.00065 + focusBoost * 0.00125) * dist * dist;
              vec2 dir = dist > 0.0001 ? p / dist : vec2(0.0);
              float r = texture2D(tDiffuse, vUv + dir * ca).r;
              float g = texture2D(tDiffuse, vUv).g;
              float b = texture2D(tDiffuse, vUv - dir * ca).b;
              vec3 col = vec3(r, g, b);
              // Deep-space shadow contrast depth + subtle warm-cool observatory grade
              col = mix(col, col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0)), 0.09 * uCygnusFocus);
              // Gentle optical lens vignette & ultra-fine silver-halide astrophotography grain
              float vig = 1.0 - smoothstep(0.42, 0.98, dist) * (0.14 + focusBoost * 0.14);
              float grain = (hash21(vUv * 720.0 + fract(uTime * 13.7)) - 0.5) * (0.012 + focusBoost * 0.010);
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

  // ── 0B. VOLUMETRIC 3D FBM MILKY WAY & CYGNUS GREAT RIFT SKY-DOME ───
  const nebulaDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWarmth: { value: 0 },
      uCygnusBoost: { value: 1 },
      uEarthDim: { value: 0 },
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
      uniform float uCygnusBoost;
      uniform float uEarthDim;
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
        // Diagonal Milky Way Galactic Plane aligned with Cygnus (Deneb -> Sadr -> Albireo)
        float planeDist = abs(dot(d, normalize(vec3(0.56, -0.68, 0.47))));
        float galacticBand = exp(-planeDist * 3.15);
        float coreBand = exp(-planeDist * 6.8);

        vec3 flow = vec3(uTime * 0.008, -uTime * 0.006, uTime * 0.004);
        vec3 q = d * 3.3 + flow;
        float warp = fbm(q * 0.92);
        float neb1 = fbm(q + vec3(warp * 1.45, -warp * 1.15, warp * 0.85));
        float neb2 = fbm(q * 2.2 - vec3(warp * 1.25) + vec3(3.1, 1.4, -2.2));
        // Authentic Great Rift dark molecular dust shadows carving through the glowing Milky Way
        float dustRift = smoothstep(0.43, 0.77, fbm(d * 5.8 + vec3(warp * 1.75)));
        float riftEdge = exp(-pow((dustRift - 0.34) * 5.2, 2.0));

        vec3 deepVoid = vec3(0.008, 0.010, 0.022);
        vec3 indigoGas = vec3(0.055, 0.13, 0.34);
        vec3 crimsonHa = vec3(0.54, 0.10, 0.19);
        vec3 goldDust = vec3(0.84, 0.48, 0.22);
        vec3 cyanVeil = vec3(0.14, 0.42, 0.68);

        float stageGain = (0.76 + uCygnusBoost * 0.24) * (1.0 - uEarthDim * 0.64);
        vec3 col = deepVoid;
        col += indigoGas * smoothstep(0.32, 0.84, neb1) * (0.34 + galacticBand * 0.96) * stageGain;
        col += mix(crimsonHa, goldDust, uWarmth * 0.68) * smoothstep(0.48, 0.88, neb2) * (0.20 + galacticBand * 0.88) * stageGain;
        col += cyanVeil * smoothstep(0.54, 0.90, neb1 * neb2 * 1.72) * 0.48 * stageGain;
        col += mix(vec3(0.82, 0.28, 0.24), vec3(1.0, 0.76, 0.44), uWarmth) * coreBand * smoothstep(0.38, 0.84, neb2) * 0.42 * stageGain;
        // Subtle warm backlit dust-rim scatter right along the edges of the Great Rift dark lanes
        col += vec3(0.86, 0.38, 0.24) * riftEdge * galacticBand * 0.20 * stageGain;

        // Carve rich dark interstellar dust shadows across both the galactic band and outer molecular clouds
        col *= 1.0 - dustRift * (0.38 + galacticBand * 0.48);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const nebulaDome = new THREE.Mesh(new THREE.SphereGeometry(240, 36, 28), nebulaDomeMat);
  scene.add(nebulaDome);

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

  // ── 2. STAGE 1: HIGH-FIDELITY CYGNUS CONSTELLATION & MILKY WAY GREAT RIFT ─
  const cygnusGroup = new THREE.Group();
  scene.add(cygnusGroup);

  const flareSize = isMobileViewport ? 192 : isSoftwareGl ? 256 : 384;
  const nebulaSize = isMobileViewport ? 224 : isSoftwareGl ? 384 : 512;
  const dustShadowSize = isMobileViewport ? 192 : isSoftwareGl ? 256 : 384;
  const flareWhiteTex = createStarFlareTexture('#dbeafe', flareSize, maxAniso);
  const flareGoldTex = createStarFlareTexture('#fde68a', flareSize, maxAniso);
  const flareCrimsonTex = createStarFlareTexture('#ff3b3b', flareSize, maxAniso);
  const flareBlueTex = createStarFlareTexture('#7dd3fc', flareSize, maxAniso);
  const softGlowTex = createRadialGlowTexture('rgba(255,234,210,0.92)', 'rgba(232,59,59,0.44)', 'rgba(0,0,0,0)', 256);
  const blueGlowTex = createRadialGlowTexture('rgba(224,244,255,0.94)', 'rgba(92,168,255,0.42)', 'rgba(0,0,0,0)', 256);

  // Procedural Domain-Warped Filamentary Nebulae (North America / Cygnus Veil / Sadr Region)
  const nebulaCrimsonTex = createNebulaCloudTexture([255, 124, 98], [218, 42, 56], [42, 8, 18], 14.2, nebulaSize, maxAniso);
  const nebulaIndigoTex = createNebulaCloudTexture([148, 198, 255], [46, 88, 192], [10, 16, 44], 47.8, nebulaSize, maxAniso);
  const nebulaDustTex = createNebulaCloudTexture([255, 206, 134], [168, 68, 52], [24, 12, 26], 89.3, nebulaSize, maxAniso);
  // Backlit Dark Molecular Dust Silhouette Clouds (Great Rift & Bok Globules casting authentic 3D dust shadows)
  const darkDustWarmTex = createDarkDustShadowTexture([205, 86, 62], 63.4, dustShadowSize, maxAniso);
  const darkDustCoolTex = createDarkDustShadowTexture([96, 138, 215], 112.9, dustShadowSize, maxAniso);

  const cygnusFadeMaterials = [];
  const cygnusShaderMats = [];
  const cygnusLookup = new Map();

  // Wide-Field Layered 3D Filamentary Emission Nebula Clouds spanning the full widescreen Cygnus Rift
  const nebulaSpecs = [
    { pos: [-5.5, 8.5, -26], scale: 42, rot: 0.35, tex: nebulaCrimsonTex, baseOp: 0.56 },
    { pos: [8.8, 3.8, -28], scale: 48, rot: -0.42, tex: nebulaIndigoTex, baseOp: 0.62 },
    { pos: [2.4, -3.2, -23.5], scale: 38, rot: 0.88, tex: nebulaCrimsonTex, baseOp: 0.48 },
    { pos: [-14.5, -2.8, -27], scale: 42, rot: -0.68, tex: nebulaIndigoTex, baseOp: 0.54 },
    { pos: [16.5, 10.5, -30], scale: 44, rot: 0.22, tex: nebulaDustTex, baseOp: 0.42 },
    { pos: [-1.4, 1.8, -22], scale: 30, rot: 1.18, tex: nebulaDustTex, baseOp: 0.36 },
    { pos: [4.2, -12.0, -26], scale: 38, rot: -0.25, tex: nebulaIndigoTex, baseOp: 0.42 },
    { pos: [-22.0, 6.2, -31], scale: 40, rot: 0.52, tex: nebulaCrimsonTex, baseOp: 0.34 },
    { pos: [21.0, -7.8, -30], scale: 42, rot: -0.58, tex: nebulaIndigoTex, baseOp: 0.38 },
    { pos: [-8.5, -13.5, -27], scale: 36, rot: 0.72, tex: nebulaDustTex, baseOp: 0.32 },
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
    sp.scale.set(n.scale, n.scale * 0.76, 1);
    cygnusGroup.add(sp);
    cygnusFadeMaterials.push({ mat, baseOp: n.baseOp });
  });

  // Backlit Dark Molecular Dust Shadow Rifts positioned IN FRONT of deep nebula clouds for true 3D occlusion & light/shadow depth
  const darkRiftSpecs = [
    { pos: [-6.8, 3.6, -20.5], scale: 26, rot: 0.48, tex: darkDustWarmTex, baseOp: 0.62 },
    { pos: [7.6, -5.8, -20.2], scale: 24, rot: -0.32, tex: darkDustCoolTex, baseOp: 0.58 },
    { pos: [12.4, 6.4, -21.2], scale: 25, rot: 0.84, tex: darkDustWarmTex, baseOp: 0.52 },
    { pos: [-15.2, -6.2, -21.5], scale: 28, rot: -0.64, tex: darkDustCoolTex, baseOp: 0.54 },
    { pos: [-2.2, -9.2, -19.6], scale: 20, rot: 1.15, tex: darkDustWarmTex, baseOp: 0.46 },
    { pos: [1.2, 11.4, -21.8], scale: 24, rot: -0.45, tex: darkDustCoolTex, baseOp: 0.48 },
  ];
  darkRiftSpecs.forEach((dSpec) => {
    const mat = new THREE.SpriteMaterial({
      map: dSpec.tex,
      transparent: true,
      opacity: dSpec.baseOp,
      rotation: dSpec.rot,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(dSpec.pos[0], dSpec.pos[1], dSpec.pos[2]);
    sp.scale.set(dSpec.scale, dSpec.scale * 0.68, 1);
    cygnusGroup.add(sp);
    cygnusFadeMaterials.push({ mat, baseOp: dSpec.baseOp });
  });

  // 1800-Star Galactic Milky Way Dust Band curving diagonally through the Northern Cross
  const mwCount = 1800;
  const mwPos = new Float32Array(mwCount * 3);
  const mwCol = new Float32Array(mwCount * 3);
  const mwSize = new Float32Array(mwCount);
  const mwPhase = new Float32Array(mwCount);
  for (let i = 0; i < mwCount; i++) {
    const along = (Math.random() - 0.5) * 78;
    const spread = (Math.random() - 0.5) * (Math.random() * 20 + 4.0);
    const angle = 0.58;
    mwPos[i * 3] = along * Math.cos(angle) - spread * Math.sin(angle);
    mwPos[i * 3 + 1] = along * Math.sin(angle) + spread * Math.cos(angle) - 1.2;
    mwPos[i * 3 + 2] = -25 + (Math.random() - 0.5) * 16;
    const isCrimsonDust = i % 8 === 0;
    const c = isCrimsonDust
      ? new THREE.Color(0xfca5a5)
      : spectralPalette[Math.floor(Math.random() * spectralPalette.length)];
    const br = 0.38 + Math.pow(Math.random(), 1.7) * 0.62;
    mwCol[i * 3] = c.r * br;
    mwCol[i * 3 + 1] = c.g * br;
    mwCol[i * 3 + 2] = c.b * br;
    mwSize[i] = 0.9 + Math.pow(Math.random(), 3.0) * 3.1;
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
        gl_PointSize = aSize * uPixelRatio * (104.0 / max(14.0, -mv.z));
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

  // 3D Illuminated Volumetric Cosmic Dust Motes drifting in parallax around the Swan
  const dustMoteCount = 520;
  const dustMotePos = new Float32Array(dustMoteCount * 3);
  const dustMoteCol = new Float32Array(dustMoteCount * 3);
  const dustMoteSize = new Float32Array(dustMoteCount);
  const dustMotePhase = new Float32Array(dustMoteCount);
  for (let i = 0; i < dustMoteCount; i++) {
    dustMotePos[i * 3] = (Math.random() - 0.5) * 52;
    dustMotePos[i * 3 + 1] = (Math.random() - 0.5) * 34;
    dustMotePos[i * 3 + 2] = -6 - Math.random() * 18;
    const warm = Math.random();
    if (warm < 0.36) {
      dustMoteCol[i * 3] = 1.0;
      dustMoteCol[i * 3 + 1] = 0.48;
      dustMoteCol[i * 3 + 2] = 0.38;
    } else if (warm < 0.72) {
      dustMoteCol[i * 3] = 0.56;
      dustMoteCol[i * 3 + 1] = 0.78;
      dustMoteCol[i * 3 + 2] = 1.0;
    } else {
      dustMoteCol[i * 3] = 1.0;
      dustMoteCol[i * 3 + 1] = 0.84;
      dustMoteCol[i * 3 + 2] = 0.62;
    }
    dustMoteSize[i] = 2.4 + Math.pow(Math.random(), 2.2) * 6.5;
    dustMotePhase[i] = Math.random() * Math.PI * 2;
  }
  const dustMoteGeo = new THREE.BufferGeometry();
  dustMoteGeo.setAttribute('position', new THREE.BufferAttribute(dustMotePos, 3));
  dustMoteGeo.setAttribute('color', new THREE.BufferAttribute(dustMoteCol, 3));
  dustMoteGeo.setAttribute('aSize', new THREE.BufferAttribute(dustMoteSize, 1));
  dustMoteGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustMotePhase, 1));
  const dustMoteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.42 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vec3 pos = position;
        pos.x += sin(uTime * 0.22 + aPhase) * 0.42;
        pos.y += cos(uTime * 0.18 + aPhase * 1.3) * 0.35;
        vAlpha = 0.52 + 0.48 * sin(uTime * 0.9 + aPhase);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (52.0 / max(10.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float soft = exp(-d * d * 18.0);
        gl_FragColor = vec4(vColor, soft * vAlpha * uOpacity);
      }
    `,
  });
  const cygnusDustMotes = new THREE.Points(dustMoteGeo, dustMoteMat);
  cygnusGroup.add(cygnusDustMotes);

  // Cygnus Named Stars + Hero-Grade Relativistic Cygnus X-1 Micro-Quasar Binary System
  const beaconRings = [];
  const cygnusGyroRings = [];
  let cygnusAccretionGroup = null;
  let cygnusEmberGeo = null;
  let cygnusEmberSeeds = null;
  let cygnusCompanionPivot = null;
  const coreGeo = new THREE.SphereGeometry(0.28, 32, 32);

  CYGNUS_STARS.forEach((st) => {
    cygnusLookup.set(st.id, st);
    const node = new THREE.Group();
    node.position.set(st.pos[0], st.pos[1], st.pos[2]);

    if (st.isBeacon) {
      // 1. Pure Obsidian Schwarzschild Event Horizon
      const ehMat = new THREE.MeshBasicMaterial({ color: 0x020104, transparent: true, opacity: 1 });
      const ehMesh = new THREE.Mesh(new THREE.SphereGeometry(0.66, 48, 48), ehMat);
      node.add(ehMesh);
      cygnusFadeMaterials.push({ mat: ehMat, baseOp: 1 });

      // 2. Camera-Facing Gravitational-Lensing Einstein Photon Ring (Doppler Beaming + Bent Upper/Lower Light Arcs)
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
            // Razor-sharp relativistic photon ring right at the Schwarzschild shadow edge
            float einstein = exp(-pow((r - 0.295) * 32.0, 2.0));
            float lensedArc = exp(-pow((r - 0.34) * 14.5, 2.0)) * smoothstep(-0.25, 0.72, abs(sin(ang + 0.26)));
            float outerAura = exp(-pow((r - 0.34) * 5.6, 2.0)) * smoothstep(0.24, 0.33, r);
            float shimmer = 0.86 + 0.14 * sin(ang * 4.0 - uTime * 3.2);
            float doppler = 0.62 + 0.38 * cos(ang + 2.45);
            vec3 col = mix(vec3(0.95, 0.22, 0.18), vec3(1.0, 0.88, 0.68), clamp(einstein * 0.82 + doppler * 0.34, 0.0, 1.0));
            float alpha = (einstein * 0.92 + lensedArc * 0.44 + outerAura * 0.22) * shimmer * uOpacity;
            gl_FragColor = vec4(col * 1.08, clamp(alpha, 0.0, 1.0));
          }
        `,
      });
      const lensingRing = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), lensingRingMat);
      node.add(lensingRing);
      cygnusShaderMats.push(lensingRingMat);

      // Subtle Deep-Crimson Ambient Photon Glow (kept restrained so turbulent disc filaments stay crisp!)
      const bhHaloMat = new THREE.SpriteMaterial({
        map: softGlowTex,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const bhHalo = new THREE.Sprite(bhHaloMat);
      bhHalo.scale.set(5.6, 5.6, 1);
      node.add(bhHalo);
      cygnusFadeMaterials.push({ mat: bhHaloMat, baseOp: 0.34 });

      // 3. Multi-Octave Turbulent FBM Relativistic Accretion Disc with Keplerian Shear & Doppler Asymmetry
      cygnusAccretionGroup = new THREE.Group();
      cygnusAccretionGroup.rotation.x = 1.28;
      cygnusAccretionGroup.rotation.z = -0.26;

      const cygnusAccretionMat = new THREE.ShaderMaterial({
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
            if (r < 0.22 || r > 1.0) discard;
            float ang = atan(p.y, p.x);
            float spiral = ang - uTime * (1.85 / max(0.26, r)) + r * 16.0;
            float filament = noise(vec2(cos(spiral) * 3.8 + r * 11.0, sin(spiral) * 3.8 - uTime * 1.6)) * 0.62
                           + noise(vec2(ang * 5.0 + r * 24.0, r * 19.0 - uTime * 2.4)) * 0.38;
            float ringFade = smoothstep(0.22, 0.31, r) * (1.0 - smoothstep(0.44, 1.0, r));
            float innerHeat = exp(-pow((r - 0.255) * 20.0, 2.0));
            float doppler = 0.66 + 0.42 * smoothstep(-0.85, 0.85, -p.x);
            vec3 col = mix(vec3(0.92, 0.16, 0.18), vec3(1.0, 0.78, 0.46), smoothstep(0.62, 0.24, r) * 0.72 + filament * 0.34);
            col = mix(col, vec3(1.0, 0.96, 0.86), innerHeat * 0.72);
            float alpha = (ringFade * (0.28 + filament * 0.68) + innerHeat * 0.66) * doppler * uOpacity;
            gl_FragColor = vec4(col * 1.12, clamp(alpha, 0.0, 1.0));
          }
        `,
      });
      const accDisk = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), cygnusAccretionMat);
      cygnusAccretionGroup.add(accDisk);
      cygnusShaderMats.push(cygnusAccretionMat);

      // 4. Twin Volumetric Fresnel Relativistic Polar Plasma Jets (soft glowing beams with traveling plasma knots)
      const cygnusJetMat = new THREE.ShaderMaterial({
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
            float coreFalloff = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.5);
            float innerBeam = pow(coreFalloff, 2.2);
            float pulse = 0.72 + 0.28 * sin(y * 28.0 - uTime * 7.8);
            float tipFade = smoothstep(0.0, 0.14, y) * smoothstep(1.0, 0.05, y);
            vec3 outerCol = mix(vec3(0.98, 0.20, 0.26), vec3(0.42, 0.76, 1.0), smoothstep(0.22, 0.88, y) * 0.54);
            vec3 col = mix(outerCol, vec3(1.0, 0.94, 0.88), innerBeam * 0.86);
            gl_FragColor = vec4(col * 1.38, coreFalloff * tipFade * pulse * 0.88 * uOpacity);
          }
        `,
      });
      const jetTop = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.06, 9.2, 24, 1, true), cygnusJetMat);
      jetTop.position.z = 4.8;
      jetTop.rotation.x = Math.PI * 0.5;
      const jetBot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.48, 9.2, 24, 1, true), cygnusJetMat);
      jetBot.position.z = -4.8;
      jetBot.rotation.x = Math.PI * 0.5;
      cygnusAccretionGroup.add(jetTop, jetBot);
      cygnusShaderMats.push(cygnusJetMat);

      // 5. Real-Life Blue Supergiant Companion Star HDE 226868 + Curved Tidal Plasma Accretion Stream!
      cygnusCompanionPivot = new THREE.Group();
      const compPos = new THREE.Vector3(3.45, 0.72, 0.35);
      const compStarMat = new THREE.MeshBasicMaterial({ color: 0xbce6ff, transparent: true, opacity: 1 });
      const compStar = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 32), compStarMat);
      compStar.position.copy(compPos);
      cygnusCompanionPivot.add(compStar);
      cygnusFadeMaterials.push({ mat: compStarMat, baseOp: 1 });

      const compGlowMat = new THREE.SpriteMaterial({
        map: blueGlowTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const compGlow = new THREE.Sprite(compGlowMat);
      compGlow.position.copy(compPos);
      compGlow.scale.setScalar(2.4);
      cygnusCompanionPivot.add(compGlow);
      cygnusFadeMaterials.push({ mat: compGlowMat, baseOp: 0.78 });

      const compFlareMat = new THREE.SpriteMaterial({
        map: flareBlueTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const compFlare = new THREE.Sprite(compFlareMat);
      compFlare.position.copy(compPos);
      compFlare.scale.setScalar(3.15);
      cygnusCompanionPivot.add(compFlare);
      cygnusFadeMaterials.push({ mat: compFlareMat, baseOp: 0.92 });

      // Curved Roche-lobe tidal plasma stream siphoning sapphire plasma into Cygnus X-1's amber-crimson disc
      const streamCurve = new THREE.CatmullRomCurve3([
        compPos.clone(),
        new THREE.Vector3(2.45, 1.18, 0.28),
        new THREE.Vector3(1.38, 0.96, 0.16),
        new THREE.Vector3(0.84, 0.26, 0.04),
      ]);
      const streamMat = new THREE.ShaderMaterial({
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
          void main() {
            float flow = 0.62 + 0.38 * sin(vUv.x * 28.0 - uTime * 6.5);
            float core = pow(sin(vUv.y * 3.14159), 1.45);
            float ends = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
            vec3 col = mix(vec3(0.42, 0.82, 1.0), vec3(1.0, 0.66, 0.32), smoothstep(0.16, 0.90, vUv.x));
            gl_FragColor = vec4(col * 1.55, core * ends * flow * 0.88 * uOpacity);
          }
        `,
      });
      const streamTube = new THREE.Mesh(new THREE.TubeGeometry(streamCurve, 48, 0.095, 10, false), streamMat);
      cygnusCompanionPivot.add(streamTube);
      cygnusShaderMats.push(streamMat);
      cygnusAccretionGroup.add(cygnusCompanionPivot);

      // 6. 240 Orbiting Relativistic Accretion Embers spiraling in 3D around Cygnus X-1
      const emberCount = 240;
      const emberPos = new Float32Array(emberCount * 3);
      const emberCol = new Float32Array(emberCount * 3);
      cygnusEmberSeeds = [];
      for (let i = 0; i < emberCount; i++) {
        const rad = 0.92 + Math.pow(Math.random(), 1.35) * 2.85;
        const ang = Math.random() * Math.PI * 2;
        const zOff = (Math.random() - 0.5) * 0.38;
        const speed = 1.45 / Math.sqrt(rad);
        cygnusEmberSeeds.push({ rad, ang, zOff, speed });
        const hot = 1.0 - (rad - 0.92) / 2.85;
        emberCol[i * 3] = 1.0;
        emberCol[i * 3 + 1] = 0.28 + hot * 0.64;
        emberCol[i * 3 + 2] = 0.24 + hot * 0.58;
      }
      cygnusEmberGeo = new THREE.BufferGeometry();
      cygnusEmberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
      cygnusEmberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
      const emberMat = new THREE.PointsMaterial({
        size: 0.16,
        map: softGlowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const accretionEmbers = new THREE.Points(cygnusEmberGeo, emberMat);
      cygnusAccretionGroup.add(accretionEmbers);
      cygnusFadeMaterials.push({ mat: emberMat, baseOp: 0.88 });

      node.add(cygnusAccretionGroup);

      // 7. Three Counter-Rotating 3D Astrometric Meridian Rings (1 Sleek Brushed-Titanium Gimbal catching metallic reflections & starlight + 2 Luminous Meridian Rings)
      const pbrGimbalMat = new THREE.MeshStandardMaterial({
        color: 0x8ea2be,
        metalness: 0.88,
        roughness: 0.26,
        emissive: 0x5c1c24,
        emissiveIntensity: 0.68,
        envMap: envTex,
        envMapIntensity: 1.35,
        transparent: true,
        opacity: 0.88,
      });
      envMappedMaterials.push(pbrGimbalMat);
      const pbrGimbal = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.026, 16, 96), pbrGimbalMat);
      pbrGimbal.rotation.set(0.42, 0.28, 0);
      pbrGimbal.castShadow = useShadows;
      pbrGimbal.receiveShadow = useShadows;
      node.add(pbrGimbal);
      cygnusGyroRings.push({ mesh: pbrGimbal, speed: 0.36 });
      cygnusFadeMaterials.push({ mat: pbrGimbalMat, baseOp: 0.88 });

      const gyroConfigs = [
        { r: 3.15, tube: 0.018, color: 0xe83b3b, op: 0.72, rx: 1.05, ry: -0.45, speed: -0.44 },
        { r: 3.92, tube: 0.014, color: 0x94b8e8, op: 0.44, rx: -0.62, ry: 0.86, speed: 0.24 },
      ];
      gyroConfigs.forEach((cfg) => {
        const gMat = new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: cfg.op,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const gRing = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, cfg.tube, 8, 96), gMat);
        gRing.rotation.set(cfg.rx, cfg.ry, 0);
        node.add(gRing);
        cygnusGyroRings.push({ mesh: gRing, speed: cfg.speed });
        cygnusFadeMaterials.push({ mat: gMat, baseOp: cfg.op });
      });

      // Subtle Expanding Radio-Frequency Carrier Wave Rings
      for (let r = 0; r < 2; r++) {
        const ringGeo = new THREE.RingGeometry(0.94, 0.985, 128);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xe83b3b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        node.add(ring);
        beaconRings.push({ mesh: ring, mat: ringMat, offset: r / 2 });
      }
    } else {
      // Named Cygnus Supergiants: Luminous Photosphere + Volumetric Stellar Scattering Glow + 6-Point JWST Diffraction
      const coreMat = new THREE.MeshBasicMaterial({
        color: st.color,
        transparent: true,
        opacity: 1,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.scale.setScalar(st.size * 0.78);
      node.add(core);
      cygnusFadeMaterials.push({ mat: coreMat, baseOp: 1 });

      // Soft Colored Stellar Nebula Scattering Halo around major stars
      const isWarmStar = st.color === 0xfbbf24 || st.color === 0xfde68a || st.color === 0xfed7aa;
      const scatterMat = new THREE.SpriteMaterial({
        map: isWarmStar ? softGlowTex : blueGlowTex,
        color: st.color,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const scatter = new THREE.Sprite(scatterMat);
      scatter.scale.setScalar(st.size * 3.8);
      node.add(scatter);
      cygnusFadeMaterials.push({ mat: scatterMat, baseOp: 0.34 });

      // Authentic Albireo optical double star (golden primary + sapphire companion!)
      if (st.id === 'albireo') {
        const compMat = new THREE.SpriteMaterial({
          map: flareBlueTex,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const comp = new THREE.Sprite(compMat);
        comp.position.set(0.58, 0.34, 0.16);
        comp.scale.setScalar(1.95);
        node.add(comp);
        cygnusFadeMaterials.push({ mat: compMat, baseOp: 0.92 });
      }
    }

    if (!st.isBeacon) {
      const haloTex =
        st.color === 0xfbbf24 || st.color === 0xfde68a
          ? flareGoldTex
          : flareWhiteTex;
      const haloMat = new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.setScalar(st.size * 4.6);
      node.add(halo);
      cygnusFadeMaterials.push({ mat: haloMat, baseOp: 0.95 });
    }

    cygnusGroup.add(node);
  });

  // Sculptural Dual-Layer Luminous Constellation Energy Filaments (Northern Cross + Crimson Signal Conduit)
  const edgePositions = [];
  const edgeColors = [];
  const lineColMain = new THREE.Color(0xdbe8ff);
  const lineColBeacon = new THREE.Color(0xff4a4a);

  const filamentBeamMatMain = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uColorA: { value: new THREE.Color(0x9ec5ff) },
      uColorB: { value: new THREE.Color(0xf8fafc) },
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
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float pulse = 0.65 + 0.35 * sin(vUv.x * 16.0 - uTime * 2.4);
        float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float radial = pow(sin(vUv.y * 3.14159), 1.4);
        vec3 col = mix(uColorA, uColorB, 0.45 + pulse * 0.35);
        gl_FragColor = vec4(col * 1.15, radial * ends * pulse * 0.42 * uOpacity);
      }
    `,
  });
  const filamentBeamMatBeacon = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uColorA: { value: new THREE.Color(0xe83b3b) },
      uColorB: { value: new THREE.Color(0xffcaa0) },
    },
    vertexShader: filamentBeamMatMain.vertexShader,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float surge = exp(-pow(fract(vUv.x * 1.4 - uTime * 0.55) - 0.5, 2.0) * 18.0);
        float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float radial = pow(sin(vUv.y * 3.14159), 1.3);
        vec3 col = mix(uColorA, uColorB, surge * 0.85);
        gl_FragColor = vec4(col * 1.45, radial * ends * (0.48 + surge * 0.52) * 0.72 * uOpacity);
      }
    `,
  });
  cygnusShaderMats.push(filamentBeamMatMain, filamentBeamMatBeacon);

  CYGNUS_EDGES.forEach(([aId, bId]) => {
    const a = cygnusLookup.get(aId);
    const b = cygnusLookup.get(bId);
    if (!a || !b) return;
    edgePositions.push(...a.pos, ...b.pos);
    const isBeaconEdge = Boolean(a.isBeacon || b.isBeacon);
    const c = isBeaconEdge ? lineColBeacon : lineColMain;
    edgeColors.push(c.r, c.g, c.b, c.r, c.g, c.b);

    // Volumetric glowing starlight conduit along each constellation edge
    const lineCurve = new THREE.LineCurve3(
      new THREE.Vector3(a.pos[0], a.pos[1], a.pos[2]),
      new THREE.Vector3(b.pos[0], b.pos[1], b.pos[2])
    );
    const beamTube = new THREE.Mesh(
      new THREE.TubeGeometry(lineCurve, 16, isBeaconEdge ? 0.068 : 0.044, 8, false),
      isBeaconEdge ? filamentBeamMatBeacon : filamentBeamMatMain
    );
    cygnusGroup.add(beamTube);
  });

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  edgeGeo.setAttribute('color', new THREE.Float32BufferAttribute(edgeColors, 3));
  const edgeMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
  });
  cygnusGroup.add(new THREE.LineSegments(edgeGeo, edgeMat));
  cygnusFadeMaterials.push({ mat: edgeMat, baseOp: 0.72 });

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

  // Organic Volumetric Solar Corona & Chromosphere Glow (zero mechanical spikes, zero force-field dome)
  const sunRaysMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.9 },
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
          p = p * 2.05 + vec2(1.3, -1.6);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r >= 1.0) discard;
        float edgeMask = smoothstep(1.0, 0.24, r);
        float innerGlow = exp(-max(0.0, r - 0.15) * 8.2);
        float midCorona = exp(-r * 3.75);
        float outerVeil = exp(-r * 2.1) * edgeMask;

        float w1 = fbm2(p * 3.2 - vec2(uTime * 0.16, uTime * 0.08));
        float w2 = fbm2(p * 5.2 + vec2(w1 * 1.1 - uTime * 0.24, uTime * 0.14));
        float wisp = mix(0.78, 1.22, w2);

        vec3 coreCol = vec3(1.0, 0.96, 0.82);
        vec3 midCol = vec3(1.0, 0.66, 0.24);
        vec3 outerCol = vec3(0.88, 0.28, 0.10);

        vec3 col = mix(outerCol, midCol, smoothstep(0.72, 0.25, r));
        col = mix(col, coreCol, smoothstep(0.38, 0.14, r));

        float intensity = (innerGlow * 0.70 + midCorona * 0.36 * wisp + outerVeil * 0.15 * w1) * edgeMask;
        gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0) * 0.88 * uOpacity);
      }
    `,
  });
  const sunRays = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 19.5), sunRaysMat);
  sunGroup.add(sunRays);

  // ── Helical Galactic Flight Basis (Sun charging forward at ~60° ecliptic tilt) ──
  const solHelixFrame = createGalacticHelixFrame([0.88, 0.22, -0.42], Math.PI / 6);
  const solForwardVec = new THREE.Vector3(...solHelixFrame.forward);
  const solUpVec = new THREE.Vector3(...solHelixFrame.up);
  const solRightVec = new THREE.Vector3(...solHelixFrame.right);
  const solNormalVec = new THREE.Vector3(...solHelixFrame.eclipticNormal);
  // Right-handed basis (det = +1): X = right, Y = eclipticNormal, Z = up -> X-Z lies in exact orbital plane!
  const solEclipticBasis = new THREE.Matrix4().makeBasis(solRightVec, solNormalVec, solUpVec);
  const solEclipticQuat = new THREE.Quaternion().setFromRotationMatrix(solEclipticBasis);
  const _helicalPos = [0, 0, 0];

  // Align Zodiacal Dust Plane into the 60°-inclined ecliptic plane
  const eclipticMat = new THREE.MeshBasicMaterial({
    map: createRadialGlowTexture('rgba(255,168,96,0.14)', 'rgba(130,84,64,0.05)', 'rgba(0,0,0,0)'),
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const eclipticDisc = new THREE.Mesh(new THREE.PlaneGeometry(62, 62), eclipticMat);
  eclipticDisc.quaternion.copy(solEclipticQuat);
  eclipticDisc.rotateX(-Math.PI * 0.5);
  solGroup.add(eclipticDisc);
  solGroup.add(sunGroup);

  // Luminous Solar Galactic Trajectory Spine trailing straight behind the Sun
  const sunWakeSegs = 48;
  const sunWakePos = new Float32Array((sunWakeSegs + 1) * 3);
  const sunWakeProg = new Float32Array(sunWakeSegs + 1);
  for (let i = 0; i <= sunWakeSegs; i++) {
    const f = i / sunWakeSegs;
    const dist = f * 52.0;
    sunWakePos[i * 3] = -solHelixFrame.forward[0] * dist;
    sunWakePos[i * 3 + 1] = -solHelixFrame.forward[1] * dist;
    sunWakePos[i * 3 + 2] = -solHelixFrame.forward[2] * dist;
    sunWakeProg[i] = f;
  }
  const sunWakeGeo = new THREE.BufferGeometry();
  sunWakeGeo.setAttribute('position', new THREE.BufferAttribute(sunWakePos, 3));
  sunWakeGeo.setAttribute('aProgress', new THREE.BufferAttribute(sunWakeProg, 1));
  const sunWakeMat = new THREE.ShaderMaterial({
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
        float fade = pow(1.0 - vProgress, 1.55) * smoothstep(0.0, 0.04, vProgress);
        float pulse = 0.78 + 0.22 * sin(vProgress * 22.0 - uTime * 4.5);
        vec3 col = mix(vec3(1.0, 0.86, 0.56), vec3(0.95, 0.26, 0.22), smoothstep(0.05, 0.75, vProgress));
        gl_FragColor = vec4(col, fade * pulse * 0.72 * uOpacity);
      }
    `,
  });
  const sunWakeLine = new THREE.Line(sunWakeGeo, sunWakeMat);
  solGroup.add(sunWakeLine);

  // Streaming Interstellar Galactic Stardust flowing past the rushing Solar System along -forward
  const solDriftCount = isMobileViewport ? 140 : 260;
  const solDriftPositions = new Float32Array(solDriftCount * 3);
  const solDriftSeeds = [];
  for (let i = 0; i < solDriftCount; i++) {
    const along = -48 + Math.random() * 68;
    const rad = 3.5 + Math.sqrt(Math.random()) * 32;
    const ang = Math.random() * Math.PI * 2;
    const speed = 10 + Math.random() * 14;
    solDriftSeeds.push({ along, rad, ang, speed });
  }
  const solDriftGeo = new THREE.BufferGeometry();
  solDriftGeo.setAttribute('position', new THREE.BufferAttribute(solDriftPositions, 3));
  const solDriftMat = new THREE.PointsMaterial({
    color: 0xdbeafe,
    map: flareWhiteTex,
    size: 0.55,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const solDriftPoints = new THREE.Points(solDriftGeo, solDriftMat);
  solDriftPoints.frustumCulled = false;
  solGroup.add(solDriftPoints);

  // Lazy-loaded cosmic-assets.js & procedural Earth/Moon/Planet maps (zero boot stall on Stage 1 Cygnus!)
  let cosmicAssetsMod = null;
  let cosmicAssetsPromise = null;
  let pendingSolBuild = false;
  let pendingEarthBuild = false;
  let earthMaps = null;
  let moonMaps = null;

  function loadCosmicAssetsAsync() {
    if (cosmicAssetsMod) return Promise.resolve(cosmicAssetsMod);
    if (!cosmicAssetsPromise) {
      cosmicAssetsPromise = import('/cosmic-assets.js?v=25')
        .then((mod) => {
          cosmicAssetsMod = mod;
          if (!disposed) {
            let builtAny = false;
            if (pendingEarthBuild && !earthBuilt) {
              pendingEarthBuild = false;
              ensureEarthStageBuilt();
              builtAny = true;
            }
            if (pendingSolBuild && !solBuilt) {
              pendingSolBuild = false;
              ensureSolStageBuilt();
              builtAny = true;
            }
            if (builtAny) {
              applySceneState(0.016, true);
              renderFrame();
            }
          }
          return mod;
        })
        .catch(() => null);
    }
    return cosmicAssetsPromise;
  }

  function ensureEarthMaps() {
    if (!earthMaps && cosmicAssetsMod) {
      earthMaps = cosmicAssetsMod.createRealisticEarthTextures(maxAniso, textureQuality);
    }
    return earthMaps;
  }
  function ensureMoonMaps() {
    if (!moonMaps && cosmicAssetsMod) {
      moonMaps = cosmicAssetsMod.createRealisticMoonTextures(maxAniso, textureQuality);
    }
    return moonMaps;
  }

  const planetSpecs = [
    { name: 'Mercury', r: 0.36, orbit: 4.9, speed: 0.92, angle: 2.95, trailW: 0.14, trailColor: 0xcbd5e1, preset: { type: 'rock', seed: 11, c1: [84, 80, 78], c2: [168, 158, 150] } },
    { name: 'Venus', r: 0.58, orbit: 7.0, speed: 0.68, angle: 2.45, trailW: 0.18, trailColor: 0xfcd34d, atmo: [0.98, 0.78, 0.44], preset: { type: 'gas', bands: 5, seed: 22, c1: [168, 128, 70], c2: [238, 212, 156] } },
    { name: 'Earth', r: 0.78, orbit: 9.6, speed: 0.52, angle: 2.18, isEarth: true, trailW: 0.26, trailColor: 0xff4048, atmo: [0.32, 0.68, 1.0], moons: [{ r: 0.19, dist: 1.48, speed: 1.35, color: 0xbcb8b2 }] },
    { name: 'Mars', r: 0.54, orbit: 12.2, speed: 0.40, angle: 4.25, trailW: 0.18, trailColor: 0xf97316, atmo: [0.92, 0.44, 0.26], preset: { type: 'rock', seed: 44, polarIce: 0.72, c1: [124, 48, 28], c2: [216, 108, 62] } },
    { name: 'Jupiter', r: 1.86, orbit: 17.8, speed: 0.24, angle: 4.85, trailW: 0.34, trailColor: 0xfdba74, atmo: [0.94, 0.76, 0.54], preset: { type: 'gas', bands: 14, spot: true, seed: 55, c1: [138, 92, 62], c2: [236, 218, 188] }, moons: [{ r: 0.14, dist: 2.65, speed: 1.5, color: 0xe6c878 }, { r: 0.12, dist: 3.15, speed: 1.05, color: 0xd9d2c4 }, { r: 0.18, dist: 3.78, speed: 0.72, color: 0xa69a8c }] },
    { name: 'Saturn', r: 1.54, orbit: 23.6, speed: 0.17, angle: 3.55, hasRings: true, trailW: 0.30, trailColor: 0xfde68a, atmo: [0.95, 0.84, 0.62], preset: { type: 'gas', bands: 11, seed: 66, c1: [166, 142, 98], c2: [240, 222, 178] }, moons: [{ r: 0.17, dist: 4.25, speed: 0.65, color: 0xdcb46c }] },
    { name: 'Uranus', r: 0.96, orbit: 28.6, speed: 0.125, angle: 5.55, trailW: 0.24, trailColor: 0x67e8f9, atmo: [0.48, 0.86, 0.96], preset: { type: 'gas', bands: 4, seed: 77, c1: [108, 178, 194], c2: [192, 236, 242] } },
    { name: 'Neptune', r: 0.94, orbit: 33.2, speed: 0.095, angle: 5.1, trailW: 0.24, trailColor: 0x60a5fa, atmo: [0.24, 0.52, 0.98], preset: { type: 'gas', bands: 6, seed: 88, c1: [28, 62, 164], c2: [94, 148, 242] } },
  ];

  const solPlanets = [];
  const solFadeMaterials = [
    { mat: sunCoronaMat, baseOp: 0.94 },
    { mat: eclipticMat, baseOp: 0.34 },
    { mat: solDriftMat, baseOp: 0.62 },
  ];
  const solAtmoMaterials = [];
  const solTrailMaterials = [];
  let saturnRingUniforms = null;
  let saturnPlanetUniforms = null;
  let asteroidBelt = null;
  let asteroidBeltPivot = null;
  let solBuilt = false;

  function ensureSolStageBuilt() {
    if (solBuilt) return true;
    if (!cosmicAssetsMod) {
      pendingSolBuild = true;
      loadCosmicAssetsAsync();
      return false;
    }
    solBuilt = true;
    const eMaps = ensureEarthMaps();
    const mMaps = ensureMoonMaps();
    const saturnRingTex = createSaturnRingTexture(maxAniso);
    const sharedPlanetGeo = new THREE.SphereGeometry(1, isMobileViewport ? 36 : 64, isMobileViewport ? 28 : 48);
    const sharedMoonGeo = new THREE.SphereGeometry(1, isMobileViewport ? 16 : 24, isMobileViewport ? 12 : 18);

    planetSpecs.forEach((spec) => {
    // Progressive gravitational wake lag behind the rushing Sun's apex
    const wakeLag = spec.orbit * 0.145;
    const pts = [];
    const segs = 96;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const p3 = computeHelicalBodyPosition({ frame: solHelixFrame, orbitRadius: spec.orbit, angle: a, wakeLag });
      pts.push(new THREE.Vector3(p3[0], p3[1], p3[2]));
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const orbitMat = new THREE.LineBasicMaterial({
      color: spec.isEarth ? 0xe83b3b : 0x64748b,
      transparent: true,
      opacity: spec.isEarth ? 0.14 : 0.04,
    });
    const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
    solGroup.add(orbitLine);
    solFadeMaterials.push({ mat: orbitMat, baseOp: spec.isEarth ? 0.14 : 0.04 });

    // Real-Time 3D Volumetric Tapered Helical Corkscrew Ribbon streaming behind the planet along -solHelixFrame.forward
    const trailSegments = 128;
    const trailPosArray = new Float32Array((trailSegments + 1) * 3);
    const ribbonPosArray = new Float32Array((trailSegments + 1) * 2 * 3);
    const ribbonUvArray = new Float32Array((trailSegments + 1) * 2 * 2);
    const ribbonIndices = new Uint16Array(trailSegments * 6);
    for (let i = 0; i <= trailSegments; i++) {
      const f = i / trailSegments;
      ribbonUvArray[i * 4] = f;
      ribbonUvArray[i * 4 + 1] = 0;
      ribbonUvArray[i * 4 + 2] = f;
      ribbonUvArray[i * 4 + 3] = 1;
      if (i < trailSegments) {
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
        uColor: { value: new THREE.Color(spec.trailColor || 0x94a3b8) },
        uOpacity: { value: 1 },
        uBaseAlpha: { value: spec.isEarth ? 0.96 : 0.74 },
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
          float core = exp(-across * across * 15.0);
          float halo = exp(-across * across * 3.0) * 0.42;
          float headBoost = exp(-p * 9.5) * 0.72;
          float momentumFlow = 0.74 + 0.26 * sin(p * 30.0 - uTime * 8.2);
          float tailFade = pow(1.0 - p, 1.42) * smoothstep(0.0, 0.012, p);
          vec3 col = mix(uColor, vec3(1.0, 0.97, 0.92), clamp(core * 0.4 + headBoost * 0.65, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.15, clamp((core + halo) * tailFade * momentumFlow * uBaseAlpha * uOpacity, 0.0, 1.0));
        }
      `,
    });
    const trailMesh = new THREE.Mesh(trailGeo, trailMat);
    trailMesh.frustumCulled = false;
    solGroup.add(trailMesh);
    solTrailMaterials.push(trailMat);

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
      const pMaps = cosmicAssetsMod.createSolPlanetTextures(spec.preset, maxAniso, textureQuality);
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
          map: mMaps.albedoMap,
          normalMap: mMaps.normalMap,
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
    solPlanets.push({
      pivot,
      mesh,
      spec,
      moons: planetMoons,
      ringMesh,
      wakeLag,
      trailGeo,
      trailPosArray,
      ribbonPosArray,
      trailSegments,
    });
  });

  // Delicate Astrophysical Main Asteroid Belt aligned inside the 60°-tilted ecliptic plane between Mars & Jupiter
  asteroidBeltPivot = new THREE.Group();
  asteroidBeltPivot.quaternion.copy(solEclipticQuat);
  asteroidBeltPivot.position.copy(solForwardVec).multiplyScalar(-15.0 * 0.145);

  // Layer A: Subtle sunlit zodiacal micro-debris dust cloud
  const astDustCount = isMobileViewport ? 220 : 460;
  const astDustPos = new Float32Array(astDustCount * 3);
  const astDustCol = new Float32Array(astDustCount * 3);
  for (let i = 0; i < astDustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const gauss = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
    const rad = 14.9 + gauss * 2.2;
    const yOff = ((Math.random() + Math.random()) * 0.5 - 0.5) * 0.55;
    astDustPos[i * 3] = Math.cos(a) * rad;
    astDustPos[i * 3 + 1] = yOff;
    astDustPos[i * 3 + 2] = Math.sin(a) * rad;
    const lum = 0.42 + Math.random() * 0.44;
    astDustCol[i * 3] = lum * 1.02;
    astDustCol[i * 3 + 1] = lum * 0.92;
    astDustCol[i * 3 + 2] = lum * 0.82;
  }
  const astDustGeo = new THREE.BufferGeometry();
  astDustGeo.setAttribute('position', new THREE.BufferAttribute(astDustPos, 3));
  astDustGeo.setAttribute('color', new THREE.BufferAttribute(astDustCol, 3));
  const astDustMat = new THREE.PointsMaterial({
    size: 0.24,
    map: flareWhiteTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const astDustPoints = new THREE.Points(astDustGeo, astDustMat);
  asteroidBeltPivot.add(astDustPoints);
  solFadeMaterials.push({ mat: astDustMat, baseOp: 0.46 });

  // Layer B: Fine, dark irregular carbonaceous micro-asteroids nestled inside the dust cloud
  const asteroidCount = isMobileViewport ? 80 : 140;
  const asteroidGeo = new THREE.IcosahedronGeometry(0.056, 0);
  const asteroidMat = new THREE.MeshStandardMaterial({
    color: 0x766d65,
    roughness: 0.96,
    metalness: 0.04,
    envMapIntensity: 0.0,
    transparent: true,
    opacity: 0.72,
  });
  asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
  const astColor = new THREE.Color();
  for (let i = 0; i < asteroidCount; i++) {
    const a = (i / asteroidCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const gauss = (Math.random() + Math.random()) * 0.5 - 0.5;
    const rad = 14.9 + gauss * 1.85;
    const yOff = (Math.random() - 0.5) * 0.42;
    _dummy.position.set(Math.cos(a) * rad, yOff, Math.sin(a) * rad);
    _dummy.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    const sc = 0.5 + Math.random() * 0.9;
    _dummy.scale.set(sc * 1.25, sc * 0.72, sc * 0.95);
    _dummy.updateMatrix();
    asteroidBelt.setMatrixAt(i, _dummy.matrix);
    const shade = 0.42 + Math.random() * 0.36;
    astColor.setRGB(shade, shade * 0.94, shade * 0.87);
    asteroidBelt.setColorAt(i, astColor);
  }
  asteroidBelt.instanceMatrix.needsUpdate = true;
  if (asteroidBelt.instanceColor) asteroidBelt.instanceColor.needsUpdate = true;
  asteroidBelt.computeBoundingSphere();
  asteroidBeltPivot.add(asteroidBelt);
  solGroup.add(asteroidBeltPivot);
  solFadeMaterials.push({ mat: asteroidMat, baseOp: 0.72 });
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
    if (earthBuilt) return true;
    if (!cosmicAssetsMod) {
      pendingEarthBuild = true;
      loadCosmicAssetsAsync();
      return false;
    }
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
  if (!envTex) loadRoomEnvAsync();
  spaceStation = cosmicAssetsMod.buildOrbitalSpaceStation(maxAniso, !useShadows, envTex);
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
    if (composer) {
      composer.setPixelRatio(targetDpr);
      composer.setSize(w, h);
    }
    if (bloomPass) {
      bloomPass.resolution.set(w, h);
    }
    starMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    mwMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    dustMoteMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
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
    if (composer) {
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
      if (ensureCanvasSize(false)) {
        renderFrame();
      }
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
    const info = evaluateCosmicStage(progress);
    lastStageInfo = info;

    const ptrSmooth = snapCamera ? 1 : 1 - Math.exp(-5 * dt);
    smoothPtrX += (ptrX - smoothPtrX) * ptrSmooth;
    smoothPtrY += (ptrY - smoothPtrY) * ptrSmooth;

    const cygOp = info.cygnusOpacity;
    const solOp = info.solOpacity;
    const earthOp = info.earthOpacity;

    // 0. Full-Sky Volumetric Milky Way & Cygnus Great Rift Nebula Dome
    nebulaDomeMat.uniforms.uTime.value = elapsed;
    nebulaDomeMat.uniforms.uWarmth.value = solOp;
    nebulaDomeMat.uniforms.uCygnusBoost.value = cygOp;
    nebulaDomeMat.uniforms.uEarthDim.value = earthOp;
    nebulaDome.rotation.y = elapsed * 0.006 + smoothPtrX * 0.045;
    nebulaDome.rotation.x = smoothPtrY * 0.025;

    // 1. Starfield slow rotation + twinkle
    starMat.uniforms.uTime.value = elapsed;
    starField.rotation.y = elapsed * 0.008 + smoothPtrX * 0.04;
    starField.rotation.x = smoothPtrY * 0.025;

    // 2. Cygnus Constellation, Great Rift Dark Dust Shadows, HDE 226868 Companion & Cygnus X-1 Microquasar
    cygnusGroup.visible = cygOp > 0.01;
    cygnusX1Light.intensity = 7.5 * cygOp;
    cygnusDenebLight.intensity = 5.2 * cygOp;
    if (cygnusGroup.visible) {
      cygnusGroup.rotation.y = smoothPtrX * 0.08 + Math.sin(elapsed * 0.25) * 0.025;
      cygnusGroup.rotation.x = smoothPtrY * 0.05;
      mwMat.uniforms.uTime.value = elapsed;
      mwMat.uniforms.uOpacity.value = 0.92 * cygOp;
      mwMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      dustMoteMat.uniforms.uTime.value = elapsed;
      dustMoteMat.uniforms.uOpacity.value = 0.44 * cygOp;
      dustMoteMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      cygnusShaderMats.forEach((m) => {
        if (m.uniforms.uTime) m.uniforms.uTime.value = elapsed;
        if (m.uniforms.uOpacity) m.uniforms.uOpacity.value = cygOp;
      });
      if (cygnusAccretionGroup) {
        cygnusAccretionGroup.rotation.y = elapsed * 0.16;
      }
      if (cygnusCompanionPivot) {
        cygnusCompanionPivot.rotation.z = elapsed * 0.22;
      }
      if (cygnusEmberGeo && cygnusEmberSeeds) {
        const eAttr = cygnusEmberGeo.attributes.position;
        for (let i = 0; i < cygnusEmberSeeds.length; i++) {
          const s = cygnusEmberSeeds[i];
          const a = s.ang + elapsed * s.speed;
          eAttr.setXYZ(i, Math.cos(a) * s.rad, Math.sin(a) * s.rad, s.zOff + Math.sin(a * 2.0 + elapsed) * 0.08);
        }
        eAttr.needsUpdate = true;
      }
      cygnusGyroRings.forEach((r) => {
        r.mesh.rotation.z += dt * r.speed;
        r.mesh.rotation.x += dt * r.speed * 0.28;
      });
      cygnusFadeMaterials.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * cygOp;
      });
      beaconRings.forEach((b) => {
        const phase = (elapsed * 0.36 + b.offset) % 1;
        const sc = 0.85 + phase * 4.4;
        b.mesh.scale.setScalar(sc);
        b.mat.opacity = (1 - phase) * 0.42 * cygOp;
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
    // Pure deep-space lighting: zero ambient washout on planets so night hemispheres plunge into true pitch-black vacuum
    keyLight.intensity = 3.55 * earthOp + 1.65 * cygOp;
    hemiLight.intensity = 0.002 * earthOp + 0.002 * solOp + 0.26 * cygOp;
    rimLight.intensity = 0.58 * cygOp;

    solGroup.visible = solOp > 0.01;
    if (solGroup.visible) {
      ensureSolStageBuilt();
      sunShaderMat.uniforms.uTime.value = elapsed;
      sunShaderMat.uniforms.uOpacity.value = solOp;
      sunRaysMat.uniforms.uTime.value = elapsed;
      sunRaysMat.uniforms.uOpacity.value = 0.9 * solOp;
      sunWakeMat.uniforms.uTime.value = elapsed;
      sunWakeMat.uniforms.uOpacity.value = solOp;
      solSunLight.intensity = 10.5 * solOp;
      solFadeMaterials.forEach(({ mat, baseOp }) => {
        mat.opacity = baseOp * solOp;
      });
      solAtmoMaterials.forEach((m) => {
        m.uniforms.uOpacity.value = solOp;
      });
      solTrailMaterials.forEach((m) => {
        if (m.uniforms.uTime) m.uniforms.uTime.value = elapsed;
        m.uniforms.uOpacity.value = solOp;
      });
      solGroup.rotation.y = smoothPtrX * 0.05;
      if (asteroidBeltPivot) asteroidBeltPivot.children.forEach((c) => { c.rotation.y = elapsed * 0.045; });

      // Stream interstellar dust backward along -solHelixFrame.forward so the Sun's forward flight feels kinetic
      const driftPosAttr = solDriftGeo.attributes.position;
      const fwd = solHelixFrame.forward;
      const upB = solHelixFrame.up;
      const rtB = solHelixFrame.right;
      for (let i = 0; i < solDriftCount; i++) {
        const s = solDriftSeeds[i];
        s.along -= s.speed * dt;
        if (s.along < -52) s.along += 74;
        const ca = Math.cos(s.ang) * s.rad;
        const sa = Math.sin(s.ang) * s.rad;
        driftPosAttr.setXYZ(
          i,
          fwd[0] * s.along + upB[0] * ca + rtB[0] * sa,
          fwd[1] * s.along + upB[1] * ca + rtB[1] * sa,
          fwd[2] * s.along + upB[2] * ca + rtB[2] * sa
        );
      }
      driftPosAttr.needsUpdate = true;

      // Update all 8 planets + live 3D volumetric helical corkscrew ribbons
      const helicalDriftSpeed = 7.2;
      const helicalTrailDuration = 10.5;
      const camX = camera.position.x;
      const camY = camera.position.y;
      const camZ = camera.position.z;
      solPlanets.forEach(({ pivot, mesh, spec, moons, ringMesh, wakeLag, trailGeo, trailPosArray, ribbonPosArray, trailSegments }) => {
        const angularSpeed = spec.speed * 0.92;
        const currentAngle = spec.angle + elapsed * angularSpeed;
        computeHelicalBodyPosition({
          frame: solHelixFrame,
          orbitRadius: spec.orbit,
          angle: currentAngle,
          wakeLag,
          out: _helicalPos,
        });
        pivot.position.set(_helicalPos[0], _helicalPos[1], _helicalPos[2]);
        mesh.rotation.y += dt * (spec.isEarth ? 0.5 : 0.32);

        fillHelicalTrailBuffer({
          frame: solHelixFrame,
          orbitRadius: spec.orbit,
          currentAngle,
          angularSpeed,
          driftSpeed: helicalDriftSpeed,
          trailDuration: helicalTrailDuration,
          segments: trailSegments,
          wakeLag,
          outPositions: trailPosArray,
        });

        const headW = spec.trailW || 0.2;
        const tailW = 0.04;
        for (let i = 0; i <= trailSegments; i++) {
          const i3 = i * 3;
          const px = trailPosArray[i3];
          const py = trailPosArray[i3 + 1];
          const pz = trailPosArray[i3 + 2];
          const n3 = Math.min(trailSegments, i + 1) * 3;
          const p3 = Math.max(0, i - 1) * 3;
          let tx = trailPosArray[n3] - trailPosArray[p3];
          let ty = trailPosArray[n3 + 1] - trailPosArray[p3 + 1];
          let tz = trailPosArray[n3 + 2] - trailPosArray[p3 + 2];
          const tLen = Math.hypot(tx, ty, tz) || 1;
          tx /= tLen;
          ty /= tLen;
          tz /= tLen;
          const vx = camX - px;
          const vy = camY - py;
          const vz = camZ - pz;
          let sx = ty * vz - tz * vy;
          let sy = tz * vx - tx * vz;
          let sz = tx * vy - ty * vx;
          const sLen = Math.hypot(sx, sy, sz) || 1;
          sx /= sLen;
          sy /= sLen;
          sz /= sLen;
          const frac = i / trailSegments;
          const w = headW * (1 - frac * 0.72) + tailW * frac;
          const o = i * 6;
          ribbonPosArray[o] = px - sx * w;
          ribbonPosArray[o + 1] = py - sy * w;
          ribbonPosArray[o + 2] = pz - sz * w;
          ribbonPosArray[o + 3] = px + sx * w;
          ribbonPosArray[o + 4] = py + sy * w;
          ribbonPosArray[o + 5] = pz + sz * w;
        }
        trailGeo.attributes.position.needsUpdate = true;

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
    if (earthHeroGroup.visible && ensureEarthStageBuilt()) {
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

    // 5C. Dynamic Post-Processing Grading & Bloom Tuning Across Cosmic Stages
    if (bloomPass) {
      bloomPass.strength = 0.32 + cygOp * 0.14 + earthOp * 0.10;
      bloomPass.threshold = 0.78 - cygOp * 0.08 - earthOp * 0.06;
    }
    if (opticalPostPass) {
      opticalPostPass.uniforms.uTime.value = elapsed;
      opticalPostPass.uniforms.uCygnusFocus.value = cygOp;
      opticalPostPass.uniforms.uEarthFocus.value = earthOp;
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

  let idleTimerA = 0;
  let idleTimerB = 0;
  let disposed = false;

  function scheduleDeepStages() {
    // Upgrade hardware post-FX & metallic reflections right after Stage 1 Cygnus paints
    initPostProcessingAsync();
    loadRoomEnvAsync();

    // Hydrate Sol System FIRST (encountered right after Powers-of-Ten warp), then Earth right after
    idleTimerA = window.setTimeout(() => {
      if (disposed) return;
      loadCosmicAssetsAsync().then((mod) => {
        if (disposed || !mod) return;
        requestAnimationFrame(() => {
          if (disposed) return;
          ensureSolStageBuilt();
          idleTimerB = window.setTimeout(() => {
            if (!disposed) ensureEarthStageBuilt();
          }, 40);
        });
      });
    }, 32);
  }

  function dispose() {
    disposed = true;
    window.removeEventListener('resize', resize);
    canvasEl.removeEventListener('webglcontextlost', onContextLost);
    canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
    resizeObserver?.disconnect();
    clearTimeout(swTimerId);
    clearTimeout(idleTimerA);
    clearTimeout(idleTimerB);
    composer?.dispose?.();
    envTex?.dispose();
    renderer.dispose();
  }

  // Render initial Cygnus frame immediately and always emit initial portal state
  const sizedNow = ensureCanvasSize(true);
  applySceneState(0.016, true);
  if (sizedNow) {
    renderFrame();
  }
  scheduleDeepStages();

  return {
    setProgress,
    getProgress: () => progress,
    getStageInfo: () => lastStageInfo,
    getDebugStats: () => ({
      solBuilt,
      earthBuilt,
      planetCount: solPlanets.length,
      isSoftwareGl,
    }),
    setPointer,
    renderTick,
    renderImmediate,
    resize,
    dispose,
    isContextLost: () => contextLost || Boolean(renderer.getContext()?.isContextLost?.()),
    isActive: () => true,
  };
}
