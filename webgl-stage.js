import * as THREE from 'three';

/* ═══════════════════════════════════════════════════════════════════════
   SIHARU — TRANSPARENT ARTWORK-FIRST WEBGL SHADER STAGE
   1. Dedicated full-bleed Hero Artwork Canvas (crossfading real SIHARU
      paintings with subtle liquid pointer refraction & mist grain)
   2. Transparent overlay DOM-to-WebGL Exhibition Planes (alpha: true,
      NEVER paints opaque backgrounds over CSS surfaces)
   3. Zero clunky primitive 3D cones or floating geometric clutter
   4. Automatic software-WebGL detection so headless/low-end devices stay
      crisp with native HTML imagery at 60fps
═══════════════════════════════════════════════════════════════════════ */

function probeSoftwareWebGL(renderer) {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /SwiftShader|llvmpipe|Software|Basic Render|Mesa OffScreen/i.test(String(name || ''));
  } catch {
    return false;
  }
}

// ── HERO FULL-BLEED ARTWORK SHADER STAGE ─────────────────────────────
export function createHeroArtworkStage(canvasEl, imageUrls = []) {
  const noop = {
    setPlate: () => {},
    setParams: () => {},
    renderTick: () => {},
    dispose: () => {},
    isActive: () => false,
  };

  if (!canvasEl || !imageUrls.length) return noop;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return noop;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return noop;
  }

  const isSoftwareGl = probeSoftwareWebGL(renderer);
  if (isSoftwareGl) {
    renderer.dispose();
    return noop;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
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
        if (viewAspect > imgAspect) {
          s.y = imgAspect / viewAspect;
        } else {
          s.x = viewAspect / imgAspect;
        }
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

        // Subtle atmospheric breathing + gentle pointer parallax
        vec2 drift = (uPointer - 0.5) * 0.018;
        float zoom = 1.04 + uScrollProgress * 0.06;
        vec2 baseUv = (vUv - 0.5) / zoom + 0.5 + drift;

        // Soft liquid ripple near cursor + during plate crossfade
        vec2 diff = vUv - uPointer;
        diff.x *= viewAspect;
        float dist = length(diff);
        float ripple = sin(dist * 18.0 - uTime * 3.0) * exp(-dist * 4.5) * (0.004 + uPointerVel * 0.018);
        float mist = (noise(vUv * 4.5 + vec2(uTime * 0.06, -uTime * 0.04)) - 0.5) * 0.006;

        float transitionWave = sin(uMix * 3.14159265) * 0.025;
        vec2 displace = vec2(ripple + mist + transitionWave * (noise(vUv * 6.0) - 0.5), ripple * 0.8 + mist);

        vec2 uvA = clamp(coverUv(baseUv + displace, uAspectA, viewAspect), 0.002, 0.998);
        vec2 uvB = clamp(coverUv(baseUv - displace * 0.7, uAspectB, viewAspect), 0.002, 0.998);

        // Micro chromatic edge split during motion
        float chroma = 0.0012 + uPointerVel * 0.005 + transitionWave * 0.14 + uAudioEnergy * 0.002;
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

        // Editorial vignette so top navigation and bottom hero title stay razor-legible
        float topShade = smoothstep(0.68, 1.0, vUv.y) * 0.42;
        float bottomShade = smoothstep(0.45, 0.0, vUv.y) * 0.68;
        float edgeShade = smoothstep(0.55, 1.1, length((vUv - 0.5) * vec2(1.2, 1.0))) * 0.28;
        color *= (1.0 - clamp(topShade + bottomShade + edgeShade, 0.0, 0.76));

        // Fine film grain
        float grain = (hash(vUv * uResolution + fract(uTime * 11.0)) - 0.5) * 0.025;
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

  imageUrls.forEach((url, idx) => {
    loader.load(
      url,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        textures[idx] = tex;
        if (tex.image && tex.image.naturalWidth && tex.image.naturalHeight) {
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
        }
      },
      undefined,
      () => {}
    );
  });

  const ptrTarget = { x: 0.5, y: 0.5 };
  const ptrCurr = { x: 0.5, y: 0.5 };
  let pointerVel = 0;
  let scrollProgress = 0;
  let audioEnergy = 0;

  const onPointerMove = (e) => {
    const nx = e.clientX / Math.max(1, window.innerWidth);
    const ny = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    pointerVel = Math.min(1, pointerVel + Math.hypot(nx - ptrTarget.x, ny - ptrTarget.y) * 5.0);
    ptrTarget.x = nx;
    ptrTarget.y = ny;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const resize = () => {
    const parent = canvasEl.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    renderer.setSize(w, h, false);
    uniforms.uResolution.value.set(w, h);
  };
  resize();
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
    if (!ready || document.hidden) return;
    // Skip rendering when hero is completely scrolled out of view
    const rect = canvasEl.getBoundingClientRect();
    if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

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

    renderer.render(scene, camera);
  }

  function dispose() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', resize);
    textures.forEach((t) => t?.dispose());
    material.dispose();
    quad.geometry.dispose();
    renderer.dispose();
  }

  return {
    setPlate,
    setParams,
    renderTick,
    dispose,
    isActive: () => ready && loadedCount > 0,
  };
}

// ── TRANSPARENT DOM-TO-WEBGL EXHIBITION PLANE OVERLAY ────────────────
export function createGalleryWebGLOverlay(containerEl) {
  const noop = {
    registerDomPlanes: () => {},
    syncDomBounds: () => {},
    setParams: () => {},
    renderTick: () => {},
    dispose: () => {},
  };

  if (!containerEl) return noop;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (prefersReduced || isTouch) return noop;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return noop;
  }

  if (probeSoftwareWebGL(renderer)) {
    renderer.dispose();
    return noop;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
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
  const planeGeo = new THREE.PlaneGeometry(1, 1, 20, 20);
  const domPlanes = [];

  let scrollY = window.scrollY || 0;
  let velocity = 0;

  function createPlaneMaterial(tex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTexture: { value: tex },
        uTime: { value: 0 },
        uVelocity: { value: 0 },
        uHover: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uImageAspect: { value: 1 },
        uPlaneAspect: { value: 1 },
      },
      vertexShader: /* glsl */ `
        uniform float uVelocity;
        uniform float uHover;
        uniform float uTime;
        uniform vec2 uPointer;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float bend = clamp(uVelocity, -40.0, 40.0) * 0.00085;
          pos.y += sin(uv.x * 3.14159265) * bend * 38.0;
          float d = distance(uv, uPointer);
          pos.z += sin(d * 10.0 - uTime * 3.2) * exp(-d * 3.0) * uHover * 12.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D uTexture;
        uniform float uHover;
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uVelocity;
        uniform float uImageAspect;
        uniform float uPlaneAspect;
        varying vec2 vUv;

        vec2 coverUv(vec2 uv, float imgA, float planeA) {
          vec2 s = vec2(1.0);
          if (planeA > imgA) s.y = imgA / planeA;
          else s.x = planeA / imgA;
          return (uv - 0.5) * s + 0.5;
        }

        void main() {
          vec2 uv = coverUv(vUv, uImageAspect, uPlaneAspect);
          float d = distance(vUv, uPointer);
          float wave = sin(d * 16.0 - uTime * 4.0) * exp(-d * 4.2) * uHover * 0.012;
          vec2 dir = normalize(vUv - uPointer + vec2(0.0001));
          vec2 sampleUv = clamp(uv + dir * wave, 0.002, 0.998);
          float shift = uHover * 0.0032 + abs(uVelocity) * 0.00009;
          vec3 col = vec3(
            texture2D(uTexture, clamp(sampleUv + vec2(shift, 0.0), 0.002, 0.998)).r,
            texture2D(uTexture, sampleUv).g,
            texture2D(uTexture, clamp(sampleUv - vec2(shift, 0.0), 0.002, 0.998)).b
          );
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  function registerDomPlanes(elements) {
    elements.forEach((el) => {
      // Skip white-cutout CRT plates that rely on CSS mix-blend-mode: multiply
      if (el.dataset.webglSkip === 'true') return;
      const img = el.querySelector('img');
      if (!img) return;
      const src = img.getAttribute('src');
      if (!src) return;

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
          tex.colorSpace = THREE.SRGBColorSpace;
          const mat = createPlaneMaterial(tex);
          if (tex.image?.naturalWidth && tex.image?.naturalHeight) {
            mat.uniforms.uImageAspect.value = tex.image.naturalWidth / tex.image.naturalHeight;
          }
          const mesh = new THREE.Mesh(planeGeo, mat);
          mesh.visible = false;
          scene.add(mesh);
          entry.mesh = mesh;
          entry.mat = mat;
          el.classList.add('is-webgl-bridged');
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
    renderer.setSize(width, height);
    syncDomBounds();
  };
  window.addEventListener('resize', onResize, { passive: true });

  function setParams(p = {}) {
    if (typeof p.scrollY === 'number') scrollY = p.scrollY;
    if (typeof p.velocity === 'number') velocity = p.velocity;
  }

  function renderTick(dt) {
    if (document.hidden || !domPlanes.length) return;
    let anyVisible = false;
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
      p.mesh.scale.set(p.rect.width, p.rect.height, 1);
      p.mesh.position.set(
        p.rect.left - width * 0.5 + p.rect.width * 0.5,
        height * 0.5 - viewTop - p.rect.height * 0.5,
        0
      );
      p.mat.uniforms.uTime.value += dt;
      p.mat.uniforms.uVelocity.value = velocity;
      p.mat.uniforms.uHover.value = p.hoverCurrent;
      p.mat.uniforms.uPointer.value.copy(p.pointer);
    }

    if (anyVisible) {
      renderer.render(scene, camera);
    } else {
      renderer.clear();
    }
  }

  function dispose() {
    window.removeEventListener('resize', onResize);
    domPlanes.forEach((p) => {
      p.mat?.uniforms.uTexture.value?.dispose();
      p.mat?.dispose();
    });
    planeGeo.dispose();
    renderer.dispose();
  }

  return { registerDomPlanes, syncDomBounds, setParams, renderTick, dispose };
}
