import * as THREE from 'three';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — PER-ARTWORK WEBGL SHADER ENGINE (FLAT STRAIGHT EDGES)
   - Zero vertex bending (100% razor-straight architectural rectangles)
   - True 1:1 sRGB brightness (NoColorSpace on ShaderMaterial textures)
   - 6 Individual per-plate live ambient + hover shader personalities:
     0 = water (horizon shimmer + tidal reflection)
     1 = rain  (falling diagonal silver rain + atmospheric flicker)
     2 = glitch (periodic micro-scanline drift + crimson prism split)
     3 = heat  (rising convection heat haze + ember glow)
     4 = signal (subtle CRT scanlines + crimson phosphor bloom)
     5 = focus (slow breathing depth parallax + spotlight vignette)
═══════════════════════════════════════════════════════════════════════ */

const MODE_INDEX = {
  water: 0,
  rain: 1,
  glitch: 2,
  heat: 3,
  signal: 4,
  frequency: 4,
  focus: 5,
  dust: 5,
  bokeh: 5,
  film: 5,
};

const REVEAL_INDEX = {
  'curtain-up': 0,
  'curtain-down': 1,
  'curtain-right': 2,
  'iris-expand': 3,
  'split-horiz': 4,
  'parallax-rise': 5,
};

function probeSoftwareWebGL(renderer) {
  if (typeof window !== 'undefined' && window.__siharuGpuInfo) {
    return window.__siharuGpuInfo.isSoftwareGl;
  }
  let isSoftwareGl = false;
  let rendererName = '';
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    rendererName = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(rendererName);
  } catch {
    isSoftwareGl = false;
  }
  if (typeof window !== 'undefined') {
    window.__siharuGpuInfo = { isSoftwareGl, rendererName };
  }
  return isSoftwareGl;
}

function isTouchOnlyDevice() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches
  );
}

// ── HERO FULL-BLEED ARTWORK SHADER STAGE ─────────────────────────────
export function createHeroArtworkStage(canvasEl, imageUrls = []) {
  const noop = {
    setPlate: () => {},
    setParams: () => {},
    renderTick: () => {},
    resize: () => {},
    dispose: () => {},
    isActive: () => false,
  };

  if (!canvasEl || !imageUrls.length) return noop;
  if (isTouchOnlyDevice()) return noop;

  let renderer;
  try {
    const preKnownSw = Boolean(window.__siharuGpuInfo?.isSoftwareGl);
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: !preKnownSw,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return noop;
  }

  const isSoftwareGl = probeSoftwareWebGL(renderer);

  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const loader = new THREE.TextureLoader();
  loader.crossOrigin = 'anonymous';

  const textures = new Array(imageUrls.length).fill(null);
  const aspects = new Array(imageUrls.length).fill(16 / 9);
  let loadedCount = 0;

  const uniforms = {
    uTexA: { value: null },
    uTexB: { value: null },
    uAspectA: { value: 16 / 9 },
    uAspectB: { value: 16 / 9 },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uMix: { value: 0 },
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uPointerVel: { value: 0 },
    uScrollProgress: { value: 0 },
    uAudioEnergy: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D uTexA;
      uniform sampler2D uTexB;
      uniform float uAspectA;
      uniform float uAspectB;
      uniform vec2 uResolution;
      uniform float uMix;
      uniform float uTime;
      uniform vec2 uPointer;
      uniform float uPointerVel;
      uniform float uScrollProgress;
      uniform float uAudioEnergy;
      varying vec2 vUv;

      vec2 coverUv(vec2 uv, float imgAspect, float viewAspect) {
        vec2 s = vec2(1.0);
        if (viewAspect > imgAspect) s.y = imgAspect / viewAspect;
        else s.x = viewAspect / imgAspect;
        return (uv - 0.5) * s + 0.5;
      }

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float viewAspect = uResolution.x / max(1.0, uResolution.y);
        vec2 drift = (uPointer - 0.5) * 0.014;
        float zoom = 1.03 + uScrollProgress * 0.05;
        vec2 baseUv = (vUv - 0.5) / zoom + 0.5 + drift;

        vec2 diff = vUv - uPointer;
        diff.x *= viewAspect;
        float dist = length(diff);
        float ripple = sin(dist * 16.0 - uTime * 2.8) * exp(-dist * 4.5) * (0.002 + uPointerVel * 0.012);
        float transitionWave = sin(uMix * 3.14159265) * 0.022;
        vec2 displace = vec2(ripple + transitionWave * (noise(vUv * 5.0) - 0.5), ripple * 0.75);

        vec2 uvA = clamp(coverUv(baseUv + displace, uAspectA, viewAspect), 0.002, 0.998);
        vec2 uvB = clamp(coverUv(baseUv - displace * 0.65, uAspectB, viewAspect), 0.002, 0.998);

        float chroma = 0.0008 + uPointerVel * 0.0035 + transitionWave * 0.1 + uAudioEnergy * 0.0018;
        vec3 colA = vec3(
          texture2D(uTexA, clamp(uvA + vec2(chroma, 0.0), 0.002, 0.998)).r,
          texture2D(uTexA, uvA).g,
          texture2D(uTexA, clamp(uvA - vec2(chroma, 0.0), 0.002, 0.998)).b
        );
        vec3 colB = vec3(
          texture2D(uTexB, clamp(uvB + vec2(chroma, 0.0), 0.002, 0.998)).r,
          texture2D(uTexB, uvB).g,
          texture2D(uTexB, clamp(uvB - vec2(chroma, 0.0), 0.002, 0.998)).b
        );

        vec3 color = mix(colA, colB, smoothstep(0.0, 1.0, uMix));

        float topShade = smoothstep(0.72, 1.0, vUv.y) * 0.36;
        float bottomShade = smoothstep(0.42, 0.0, vUv.y) * 0.62;
        color *= (1.0 - clamp(topShade + bottomShade, 0.0, 0.72));
        color += vec3(0.06, 0.008, 0.01) * smoothstep(0.32, 0.0, vUv.y) * (0.45 + uAudioEnergy * 0.5);

        float grain = (hash(vUv * uResolution + fract(uTime * 11.0)) - 0.5) * 0.018;
        color += grain;

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  let currentIdx = 0;
  let targetIdx = 0;
  let mixProgress = 0;
  let transitioning = false;
  let ready = false;

  const loadPlateTex = (idx) => {
    const url = imageUrls[idx];
    if (!url || textures[idx]) return;
    loader.load(
      url,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.colorSpace = THREE.NoColorSpace;
        textures[idx] = tex;
        if (tex.image?.naturalWidth && tex.image?.naturalHeight) {
          aspects[idx] = tex.image.naturalWidth / tex.image.naturalHeight;
        }
        loadedCount++;
        if (idx === 0) {
          uniforms.uTexA.value = tex;
          uniforms.uTexB.value = tex;
          uniforms.uAspectA.value = aspects[0];
          uniforms.uAspectB.value = aspects[0];
          ready = true;
          canvasEl.classList.add('is-webgl-ready');
          // Load secondary plates lazily during idle time instead of blocking first paint
          window.setTimeout(() => {
            for (let i = 1; i < imageUrls.length; i++) loadPlateTex(i);
          }, 900);
        }
      },
      undefined,
      () => {}
    );
  };
  loadPlateTex(0);

  const ptrTarget = { x: 0.5, y: 0.5 };
  const ptrCurr = { x: 0.5, y: 0.5 };
  let pointerVel = 0;
  let scrollProgress = 0;
  let audioEnergy = 0;

  const onPointerMove = (e) => {
    const nx = e.clientX / Math.max(1, window.innerWidth);
    const ny = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    pointerVel = Math.min(1, pointerVel + Math.hypot(nx - ptrTarget.x, ny - ptrTarget.y) * 4.5);
    ptrTarget.x = nx;
    ptrTarget.y = ny;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  let contextLost = false;
  let lastSwRenderAt = 0;
  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    canvasEl.classList.remove('is-webgl-ready');
  };
  const onContextRestored = () => {
    contextLost = false;
    if (ready) {
      canvasEl.classList.add('is-webgl-ready');
      ensureSize(true);
      renderer.render(scene, camera);
    }
  };
  canvasEl.addEventListener('webglcontextlost', onContextLost);
  canvasEl.addEventListener('webglcontextrestored', onContextRestored);

  let lastBufW = 0;
  let lastBufH = 0;
  const ensureSize = (force = false) => {
    const rect = canvasEl.getBoundingClientRect();
    const parent = canvasEl.parentElement;
    const w = Math.round(rect.width || (parent ? parent.clientWidth : 0));
    const h = Math.round(rect.height || (parent ? parent.clientHeight : 0));
    if (w < 2 || h < 2) return false;
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    const bufW = Math.round(w * dpr);
    const bufH = Math.round(h * dpr);
    if (!force && lastBufW === bufW && lastBufH === bufH && canvasEl.width === bufW && canvasEl.height === bufH) {
      return true;
    }
    lastBufW = bufW;
    lastBufH = bufH;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    uniforms.uResolution.value.set(w, h);
    return true;
  };
  const resize = () => {
    if (!contextLost && ensureSize(true) && ready) {
      renderer.render(scene, camera);
    }
  };
  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (!contextLost && ensureSize(false) && ready) renderer.render(scene, camera);
    });
    if (canvasEl.parentElement) resizeObserver.observe(canvasEl.parentElement);
    resizeObserver.observe(canvasEl);
  }
  ensureSize(true);
  window.addEventListener('resize', resize, { passive: true });

  function setPlate(idx) {
    const next = ((idx % imageUrls.length) + imageUrls.length) % imageUrls.length;
    if (next === targetIdx || !textures[next]) return;
    if (transitioning && textures[targetIdx]) {
      currentIdx = targetIdx;
      uniforms.uTexA.value = textures[currentIdx];
      uniforms.uAspectA.value = aspects[currentIdx];
    }
    targetIdx = next;
    uniforms.uTexB.value = textures[targetIdx];
    uniforms.uAspectB.value = aspects[targetIdx];
    mixProgress = 0;
    uniforms.uMix.value = 0;
    transitioning = true;
  }

  function setParams(p = {}) {
    if (typeof p.scrollProgress === 'number') scrollProgress = p.scrollProgress;
    if (typeof p.audioEnergy === 'number') audioEnergy = p.audioEnergy;
  }

  function renderTick(dt) {
    if (!ready || contextLost || document.hidden) return;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

    ensureSize(false);

    const smooth = 1 - Math.exp(-5.5 * dt);
    ptrCurr.x += (ptrTarget.x - ptrCurr.x) * smooth;
    ptrCurr.y += (ptrTarget.y - ptrCurr.y) * smooth;
    pointerVel *= Math.exp(-5.0 * dt);

    if (transitioning) {
      mixProgress = Math.min(1, mixProgress + dt * 1.45);
      uniforms.uMix.value = mixProgress;
      if (mixProgress >= 1) {
        currentIdx = targetIdx;
        uniforms.uTexA.value = textures[currentIdx];
        uniforms.uAspectA.value = aspects[currentIdx];
        uniforms.uMix.value = 0;
        transitioning = false;
      }
    }

    uniforms.uTime.value += dt;
    uniforms.uPointer.value.set(ptrCurr.x, ptrCurr.y);
    uniforms.uPointerVel.value = pointerVel;
    uniforms.uScrollProgress.value = scrollProgress;
    uniforms.uAudioEnergy.value = audioEnergy;

    if (isSoftwareGl) {
      const now = performance.now();
      const gap = pointerVel > 0.02 || transitioning ? 75 : 220;
      if (lastSwRenderAt > 0 && now - lastSwRenderAt < gap) return;
      lastSwRenderAt = now;
    }

    renderer.render(scene, camera);
  }

  function dispose() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', resize);
    canvasEl.removeEventListener('webglcontextlost', onContextLost);
    canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
    resizeObserver?.disconnect();
    textures.forEach((t) => t?.dispose());
    material.dispose();
    quad.geometry.dispose();
    renderer.dispose();
  }

  return {
    setPlate,
    setParams,
    renderTick,
    resize,
    dispose,
    isActive: () => ready && !contextLost && loadedCount > 0,
  };
}

// ── TRANSPARENT DOM-TO-WEBGL EXHIBITION PLANES (INDIVIDUAL SHADERS) ──
export function createGalleryWebGLOverlay(containerEl) {
  const noop = {
    registerDomPlanes: () => {},
    syncDomBounds: () => {},
    setParams: () => {},
    renderTick: () => {},
    dispose: () => {},
  };

  if (!containerEl) return noop;
  if (isTouchOnlyDevice()) return noop;

  let renderer;
  try {
    const preKnownSw = Boolean(window.__siharuGpuInfo?.isSoftwareGl);
    renderer = new THREE.WebGLRenderer({
      antialias: !preKnownSw,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return noop;
  }

  const isSoftwareGl = probeSoftwareWebGL(renderer);

  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(window.innerWidth, window.innerHeight);
  containerEl.innerHTML = '';
  containerEl.appendChild(renderer.domElement);

  const PERSPECTIVE = 800;
  let width = window.innerWidth;
  let height = window.innerHeight;
  const fovForHeight = (h) => (2 * Math.atan(h / 2 / PERSPECTIVE) * 180) / Math.PI;
  const camera = new THREE.PerspectiveCamera(fovForHeight(height), width / height, 10, 4000);
  camera.position.z = PERSPECTIVE;

  const scene = new THREE.Scene();
  const texLoader = new THREE.TextureLoader();
  texLoader.crossOrigin = 'anonymous';
  const planeGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
  const domPlanes = [];

  let scrollY = window.scrollY || 0;
  let audioEnergy = 0;
  let scrollVel = 0;

  function createPlaneMaterial(tex, modeNum, revealNum, seed) {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTexture: { value: tex },
        uTime: { value: seed * 10.0 },
        uHover: { value: 0 },
        uMode: { value: modeNum },
        uRevealType: { value: revealNum },
        uReveal: { value: 1 },
        uSeed: { value: seed },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uImageAspect: { value: 1 },
        uPlaneAspect: { value: 1 },
        uAudioEnergy: { value: 0 },
        uScrollVel: { value: 0 },
      },
      // Perfectly flat straight-edged rectangle — ZERO vertex bowing
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D uTexture;
        uniform float uHover;
        uniform float uTime;
        uniform float uMode;
        uniform float uRevealType;
        uniform float uReveal;
        uniform float uSeed;
        uniform vec2 uPointer;
        uniform float uImageAspect;
        uniform float uPlaneAspect;
        uniform float uAudioEnergy;
        uniform float uScrollVel;
        varying vec2 vUv;

        vec2 coverUv(vec2 uv, float imgA, float planeA) {
          vec2 s = vec2(1.0);
          if (planeA > imgA) s.y = imgA / planeA;
          else s.x = planeA / imgA;
          return (uv - 0.5) * s + 0.5;
        }

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        void main() {
          float rev = clamp(uReveal, 0.0, 1.0);
          float alpha = 1.0;

          if (rev < 0.999) {
            if (uRevealType < 0.5) {
              // curtain-up
              if (vUv.y > rev) discard;
            } else if (uRevealType < 1.5) {
              // curtain-down
              if (1.0 - vUv.y > rev) discard;
            } else if (uRevealType < 2.5) {
              // curtain-right
              if (vUv.x > rev) discard;
            } else if (uRevealType < 3.5) {
              // iris-expand
              float pad = 0.22 * (1.0 - rev);
              if (vUv.x < pad || vUv.x > 1.0 - pad || vUv.y < pad || vUv.y > 1.0 - pad) discard;
              alpha = rev;
            } else if (uRevealType < 4.5) {
              // split-horiz
              float halfW = 0.5 * rev;
              if (abs(vUv.x - 0.5) > halfW) discard;
            } else {
              // parallax-rise
              alpha = rev;
            }
          }

          float zoom = 1.015 + uHover * 0.04 + (1.0 - rev) * 0.08;
          vec2 drift = (uPointer - 0.5) * uHover * 0.014;
          vec2 zUv = (vUv - 0.5) / zoom + 0.5 + drift;
          vec2 uv = coverUv(zUv, uImageAspect, uPlaneAspect);
          float d = distance(vUv, uPointer);

          vec2 modUv = uv;
          float energy = clamp(uHover * 0.65 + uAudioEnergy * 0.7 + abs(uScrollVel) * 0.55, 0.0, 1.25);
          float chroma = 0.00025 + uHover * 0.0011 + abs(uScrollVel) * 0.0014 + uAudioEnergy * 0.0008;
          vec3 fxAdd = vec3(0.0);
          float rainMist = 0.0;

          if (uMode < 0.5) {
            // MODE 0: WATER & MIST RAIN — tidal horizon ripples + pointer raindrop refraction
            float waterMask = smoothstep(0.62, 0.05, vUv.y);
            float tide = sin(vUv.y * 46.0 - uTime * 2.1 + uSeed * 6.0) * (0.0024 + energy * 0.0026) * waterMask;
            float ripple = sin(d * 26.0 - uTime * 5.2) * exp(-d * 4.2) * (0.0018 + uHover * 0.0075);
            modUv.x += tide + ripple;
            modUv.y += ripple * 0.55;
            fxAdd += vec3(0.03, 0.045, 0.06) * abs(ripple) * 16.0;
          } else if (uMode < 1.5) {
            // MODE 1: HIGH-FIDELITY OPTICAL RAIN — 3 parallax depth layers of razor-fine slanted needles,
            // delicate droplet lens refraction, and soft atmospheric horizon mist (zero blocky bars)
            float windSlope = -0.22 + (uPointer.x - 0.5) * 0.22 - uScrollVel * 0.14;
            vec2 ap = vec2((vUv.x - 0.5) * max(0.6, uPlaneAspect), vUv.y);
            float streakAccum = 0.0;
            float tipAccum = 0.0;
            vec2 refractPush = vec2(0.0);

            for (int layerIdx = 0; layerIdx < 3; layerIdx++) {
              float layer = float(layerIdx);
              float densityX = 56.0 + layer * 34.0;
              float stretchY = 3.2 + layer * 1.45;
              float speed = (2.15 + layer * 0.78) * (1.0 + uHover * 0.35 + abs(uScrollVel) * 0.4);
              float depthFade = 1.0 - layer * 0.27;

              vec2 rp = vec2((ap.x + ap.y * windSlope) * densityX + layer * 17.3, ap.y * stretchY + uTime * speed);
              float colId = floor(rp.x);
              float colRand = hash(vec2(colId, uSeed * 3.1 + layer * 11.7));
              float yShift = rp.y + colRand * 19.0;
              float rowId = floor(yShift);
              float cellRand = hash(vec2(colId, rowId + layer * 23.0 + uSeed));

              // Razor-thin vertical filament centered in column with slight organic jitter
              float xOffset = (cellRand - 0.5) * 0.52;
              float xLocal = abs(fract(rp.x) - 0.5 - xOffset);
              float thinWidth = mix(0.042, 0.022, layer * 0.5);
              float xMask = smoothstep(thinWidth, thinWidth * 0.14, xLocal);

              // Elongated falling streak with soft trailing tail and luminous leading tip
              float yLocal = fract(yShift);
              float lenSpan = 0.42 + colRand * 0.36;
              float tail = smoothstep(0.02, lenSpan, yLocal) * smoothstep(lenSpan + 0.08, lenSpan - 0.03, yLocal);
              float tip = smoothstep(0.055, 0.0, abs(yLocal - lenSpan)) * xMask;
              float dropOn = step(0.46 + layer * 0.08, cellRand);

              float needle = xMask * tail * dropOn * depthFade;
              streakAccum += needle;
              tipAccum += tip * dropOn * depthFade;

              // Micro optical refraction along close foreground needles
              if (layer < 1.5) {
                refractPush += vec2(windSlope, 1.0) * needle * 0.0022 * (0.45 + uHover * 0.75);
              }
            }

            // Subtle out-of-focus foreground rain bokeh beads (lens depth-of-field shimmer)
            vec2 bokehGrid = vec2(ap.x * 8.5 + ap.y * windSlope * 1.4, ap.y * 5.2 + uTime * 0.32);
            vec2 bCell = floor(bokehGrid);
            vec2 bLocal = fract(bokehGrid) - 0.5;
            float bRand = hash(bCell + uSeed * 5.7);
            float bDist = length(bLocal - (vec2(bRand, fract(bRand * 13.7)) - 0.5) * 0.45);
            float bRadius = 0.065 + fract(bRand * 7.3) * 0.06;
            float bokehMask = smoothstep(bRadius, bRadius * 0.25, bDist) * step(0.86, bRand);
            float bokehRim = smoothstep(bRadius * 0.35, 0.0, abs(bDist - bRadius * 0.72)) * step(0.86, bRand);
            refractPush += normalize(bLocal + 0.001) * bokehMask * 0.0028 * (0.35 + uHover * 0.65);

            modUv -= refractPush;
            // Restrain chromatic split on rain plates so painted birds/foliage stay crisp
            chroma = 0.00018 + (streakAccum * 0.00065 + bokehMask * 0.0008) * (0.5 + uHover * 0.5);

            // Cool silver-sapphire atmospheric lighting + subtle horizon rain-mist veil
            float mistBand = smoothstep(0.58, 0.0, vUv.y) * (0.045 + uHover * 0.035);
            float windSheet = sin(ap.x * 5.5 + ap.y * 2.2 - uTime * 1.35) * 0.5 + 0.5;
            rainMist = mistBand * (0.65 + windSheet * 0.35);

            vec3 rainTint = mix(vec3(0.68, 0.78, 0.88), vec3(0.92, 0.96, 1.0), clamp(tipAccum, 0.0, 1.0));
            fxAdd += rainTint * (streakAccum * (0.16 + energy * 0.14) + tipAccum * (0.24 + uHover * 0.18));
            fxAdd += vec3(0.76, 0.86, 0.96) * (bokehMask * 0.045 + bokehRim * 0.07) * (0.55 + uHover * 0.65);
          } else if (uMode < 2.5) {
            // MODE 2: NOISE / GLITCH — RF static slice tear + strong crimson/cyan prism split
            float band = floor(vUv.y * 28.0);
            float pulse = step(0.78, sin(uTime * 2.1 + uSeed * 4.0) * 0.5 + 0.5);
            float jitter = (hash(vec2(band, floor(uTime * 9.0))) - 0.5) * 0.022 * (pulse * 0.55 + energy);
            modUv.x += jitter;
            chroma += (pulse * 0.0032 + energy * 0.0075);
            float snow = (hash(vUv * 240.0 + fract(uTime * 19.0)) - 0.5) * (0.045 + energy * 0.055);
            fxAdd += vec3(snow) + vec3(0.07, 0.008, 0.012) * uHover * smoothstep(0.65, 0.0, d);
          } else if (uMode < 3.5) {
            // MODE 3: HEAT / THERMAL NOISE — rising harmonic convection + granular ember haze
            float haze = sin(vUv.y * 28.0 - uTime * 3.1 + vUv.x * 9.0) * (0.0024 + energy * 0.0048);
            modUv.x += haze;
            float grain = (hash(vUv * 180.0 + fract(uTime * 13.0)) - 0.5) * 0.035;
            fxAdd += vec3(0.08, 0.02, 0.008) * (0.25 + energy * 0.5) * smoothstep(0.75, 0.0, d) + vec3(grain);
          } else if (uMode < 4.5) {
            // MODE 4: SIGNAL / FREQUENCY — harmonic horizontal wave modulation + CRT scan resonance
            float carrier = sin(vUv.y * 36.0 - uTime * 4.2 + uSeed) * (0.0018 + energy * 0.0045);
            modUv.x += carrier * smoothstep(0.6, 0.0, abs(vUv.y - uPointer.y) + (1.0 - uHover) * 0.45);
            float scan = sin(vUv.y * 240.0 + uTime * 10.0) * 0.032;
            fxAdd -= vec3(scan);
            chroma += 0.0018 + energy * 0.0042;
          } else {
            // MODE 5: FOCUS / HARMONIC RESONANCE — frequency wave breathing + resonant pointer spotlight
            float wave = sin(vUv.y * 22.0 + uTime * 2.4 + uSeed * 3.0) * (0.0012 + energy * 0.0028);
            modUv.x += wave * (0.4 + uHover * 0.8);
            float breath = sin(uTime * 1.1 + uSeed * 5.0) * 0.01;
            modUv = (modUv - 0.5) / (1.0 + breath) + 0.5;
            fxAdd += vec3(0.045, 0.008, 0.01) * uHover * smoothstep(0.58, 0.0, d);
          }

          modUv = clamp(modUv, 0.002, 0.998);
          vec3 col = vec3(
            texture2D(uTexture, clamp(modUv + vec2(chroma, 0.0), 0.002, 0.998)).r,
            texture2D(uTexture, modUv).g,
            texture2D(uTexture, clamp(modUv - vec2(chroma, 0.0), 0.002, 0.998)).b
          );

          if (rainMist > 0.001) {
            col = mix(col, vec3(0.58, 0.65, 0.72), clamp(rainMist, 0.0, 0.14));
          }
          col += fxAdd;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }

  let contextLost = false;
  let lastSwRenderAt = 0;
  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    domPlanes.forEach((p) => p.el.classList.remove('is-webgl-bridged'));
  };
  const onContextRestored = () => {
    contextLost = false;
    domPlanes.forEach((p) => {
      if (p.mesh) p.el.classList.add('is-webgl-bridged');
    });
    syncDomBounds();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  function registerDomPlanes(elements) {
    elements.forEach((el) => {
      if (!el || el.dataset.webglSkip === 'true' || el.dataset.webglRegistered === '1') return;
      const img = el.querySelector('img');
      if (!img) return;
      const lazySrc = img.dataset?.lazySrc;
      const attrSrc = img.getAttribute('src');
      const src = lazySrc || attrSrc;
      if (!src || src.startsWith('data:image/gif')) return;

      el.dataset.webglRegistered = '1';
      const idx = domPlanes.length;
      const modeKey = el.dataset.shaderMode || 'focus';
      const modeNum = MODE_INDEX[modeKey] ?? 5;
      const revealKey = el.closest('.work-figure')?.dataset.reveal || 'curtain-up';
      const revealNum = REVEAL_INDEX[revealKey] ?? 0;
      const seed = (idx + 1) * 1.37;

      const entry = {
        el,
        mesh: null,
        mat: null,
        hoverTarget: 0,
        hoverCurrent: 0,
        pointer: new THREE.Vector2(0.5, 0.5),
        rect: { left: 0, topDoc: 0, width: 0, height: 0 },
      };

      texLoader.load(
        src,
        (tex) => {
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          tex.colorSpace = THREE.NoColorSpace;
          const mat = createPlaneMaterial(tex, modeNum, revealNum, seed);
          if (tex.image?.naturalWidth && tex.image?.naturalHeight) {
            mat.uniforms.uImageAspect.value = tex.image.naturalWidth / tex.image.naturalHeight;
          }
          const mesh = new THREE.Mesh(planeGeo, mat);
          mesh.visible = false;
          scene.add(mesh);
          entry.mesh = mesh;
          entry.mat = mat;
          if (!contextLost) {
            el.classList.add('is-webgl-bridged');
          }
          syncDomBounds();
        },
        undefined,
        () => {}
      );

      el.addEventListener('pointerenter', () => {
        entry.hoverTarget = 1;
      });
      el.addEventListener('pointerleave', () => {
        entry.hoverTarget = 0;
      });
      el.addEventListener(
        'pointermove',
        (e) => {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          entry.pointer.set(
            THREE.MathUtils.clamp((e.clientX - r.left) / r.width, 0, 1),
            THREE.MathUtils.clamp(1 - (e.clientY - r.top) / r.height, 0, 1)
          );
        },
        { passive: true }
      );

      domPlanes.push(entry);
    });
  }

  function syncDomBounds() {
    const sy = window.scrollY || 0;
    domPlanes.forEach((p) => {
      const r = p.el.getBoundingClientRect();
      p.rect.left = r.left;
      p.rect.topDoc = r.top + sy;
      p.rect.width = r.width;
      p.rect.height = r.height;
      if (p.mat && r.height > 0) {
        p.mat.uniforms.uPlaneAspect.value = r.width / r.height;
      }
    });
  }

  const onResize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    camera.fov = fovForHeight(height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    syncDomBounds();
  };
  window.addEventListener('resize', onResize, { passive: true });

  function setParams(p = {}) {
    if (typeof p.scrollY === 'number') scrollY = p.scrollY;
    if (typeof p.audioEnergy === 'number') audioEnergy = p.audioEnergy;
    if (typeof p.scrollVel === 'number') scrollVel = p.scrollVel;
  }

  function renderTick(dt) {
    if (document.hidden || contextLost || !domPlanes.length) return;
    let anyVisible = false;
    let anyHovered = false;
    const smooth = 1 - Math.exp(-8 * dt);

    for (let i = 0; i < domPlanes.length; i++) {
      const p = domPlanes[i];
      if (!p.mesh || !p.mat) continue;
      if (p.rect.width < 2 || p.rect.height < 2) {
        p.mesh.visible = false;
        continue;
      }

      const viewTop = p.rect.topDoc - scrollY;
      const inView = viewTop + p.rect.height > -100 && viewTop < height + 100;
      p.mesh.visible = inView;
      if (!inView) continue;

      anyVisible = true;
      p.hoverCurrent += (p.hoverTarget - p.hoverCurrent) * smooth;
      if (p.hoverTarget > 0 || p.hoverCurrent > 0.02) anyHovered = true;
      p.mesh.scale.set(p.rect.width, p.rect.height, 1);
      p.mesh.position.set(
        p.rect.left - width * 0.5 + p.rect.width * 0.5,
        height * 0.5 - viewTop - p.rect.height * 0.5,
        0
      );
      p.mat.uniforms.uTime.value += dt;
      p.mat.uniforms.uHover.value = p.hoverCurrent;
      p.mat.uniforms.uPointer.value.copy(p.pointer);
      p.mat.uniforms.uAudioEnergy.value = audioEnergy;
      p.mat.uniforms.uScrollVel.value = scrollVel;
      const revRaw = p.el.dataset.revealProgress;
      p.mat.uniforms.uReveal.value = revRaw !== undefined ? Number(revRaw) : 1;
    }

    if (anyVisible) {
      if (isSoftwareGl) {
        const now = performance.now();
        const gap = anyHovered ? 75 : 220;
        if (lastSwRenderAt > 0 && now - lastSwRenderAt < gap) return;
        lastSwRenderAt = now;
      }
      renderer.render(scene, camera);
    } else {
      renderer.clear();
    }
  }

  function dispose() {
    window.removeEventListener('resize', onResize);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
    domPlanes.forEach((p) => {
      p.el.classList.remove('is-webgl-bridged');
      delete p.el.dataset.webglRegistered;
      p.mat?.uniforms.uTexture.value?.dispose();
      p.mat?.dispose();
    });
    planeGeo.dispose();
    renderer.dispose();
  }

  return { registerDomPlanes, syncDomBounds, setParams, renderTick, dispose };
}
