import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Detect software WebGL strictly via GPU renderer string (never User-Agent)
export const isSoftwareGl = (() => {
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
})();

const PERSPECTIVE = 800;

function createEtchedDialTexture(maxAnisotropy) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141418';
  ctx.fillRect(0, 0, c.width, c.height);

  for (let i = 0; i < 128; i++) {
    const x = (i / 128) * c.width;
    const major = i % 8 === 0;
    ctx.strokeStyle = major ? 'rgba(201, 42, 42, 0.92)' : 'rgba(244, 242, 238, 0.32)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, major ? 16 : 28);
    ctx.lineTo(x, major ? 58 : 46);
    ctx.stroke();
  }

  ctx.fillStyle = '#f4f2ee';
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ['88.7 FM', 'CYGNUS 2007', 'MARE TRANQUILLITATIS', 'BLANK ZONE', 'MARCH 31 2032'].forEach(
    (label, idx, arr) => {
      ctx.fillText(label, ((idx + 0.5) / arr.length) * c.width, 118);
    }
  );

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// ═══════════════════════════════════════════════════════════════════════
// PERSISTENT SINGLE-CLOCK WEBGL ENGINE
// Renders:
//  1) Audio- & scroll-reactive atmospheric shader field (dark <-> light)
//  2) Composite 10-part sculpted 3D Node-09 Resonance Astrolabe
//  3) Perspective-calibrated DOM-to-WebGL liquid exhibition image planes
// ═══════════════════════════════════════════════════════════════════════
export function createStudioWebGL(mountEl, { showArtifact = true, bridgeDomPlanes = true } = {}) {
  if (!mountEl) {
    return {
      ready: Promise.resolve(),
      registerDomPlanes: () => {},
      syncDomBounds: () => {},
      setParams: () => {},
      renderTick: () => {},
      dispose: () => {},
    };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return {
      ready: Promise.resolve(),
      registerDomPlanes: () => {},
      syncDomBounds: () => {},
      setParams: () => {},
      renderTick: () => {},
      dispose: () => {},
    };
  }

  let width = window.innerWidth;
  let height = window.innerHeight;

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  mountEl.appendChild(renderer.domElement);

  // Calibrated PerspectiveCamera: 1 world unit == 1 CSS pixel at z = 0
  const calcFov = (h) => (2 * Math.atan(h / 2 / PERSPECTIVE) * 180) / Math.PI;
  const camera = new THREE.PerspectiveCamera(calcFov(height), width / Math.max(1, height), 10, 4000);
  camera.position.set(0, 0, PERSPECTIVE);

  const scene = new THREE.Scene();

  // Studio Environment Reflections via RoomEnvironment (PMREM)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // 3-Point Warm / Cool / Crimson Lighting Rig
  const keyLight = new THREE.DirectionalLight(0xfff2e2, 2.2);
  keyLight.position.set(360, 480, 620);
  scene.add(keyLight);

  const hemiFill = new THREE.HemisphereLight(0xc2cee8, 0x1a171c, 0.9);
  scene.add(hemiFill);

  const rimLight = new THREE.DirectionalLight(0xc92a2a, 1.9);
  rimLight.position.set(-460, -120, -320);
  scene.add(rimLight);

  // ── 1. PERSISTENT ATMOSPHERIC GLSL BACKDROP PLANE (z = -600) ────────
  const bgUniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uLightMix: { value: 0 },
    uAudio: { value: 0 },
    uScroll: { value: 0 },
  };

  const bgGeo = new THREE.PlaneGeometry(1, 1, 32, 24);
  const bgMat = new THREE.ShaderMaterial({
    uniforms: bgUniforms,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uAudio;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float dist = distance(uv, uMouse);
        float ripple = sin(dist * 12.0 - uTime * 2.2) * exp(-dist * 3.5) * (0.045 + uAudio * 0.06);
        float flow = sin(uv.x * 4.5 + uTime * 0.35) * cos(uv.y * 3.8 - uTime * 0.25) * 0.035;
        vWave = ripple + flow;
        pos.z += vWave * 240.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uLightMix;
      uniform float uAudio;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        // Dark obsidian silk palette
        vec3 darkBase = vec3(0.027, 0.027, 0.035);
        vec3 darkRidge = vec3(0.085, 0.082, 0.096);
        vec3 darkAccent = vec3(0.68, 0.14, 0.14);

        // Light archival bone palette (matches body.is-white-bg #f4f2ee)
        vec3 lightBase = vec3(0.957, 0.949, 0.933);
        vec3 lightRidge = vec3(0.895, 0.884, 0.865);
        vec3 lightAccent = vec3(0.76, 0.22, 0.20);

        float ridge = smoothstep(-0.04, 0.06, vWave);
        float cursorHalo = exp(-distance(vUv, uMouse) * 3.2);
        float horizon = exp(-abs(vUv.y - 0.46 - sin(vUv.x * 3.1415 + uTime * 0.28) * 0.05) * 8.5);

        vec3 darkCol = mix(darkBase, darkRidge, ridge * 0.85) + darkAccent * (horizon * (0.14 + uAudio * 0.28) + cursorHalo * 0.09);
        vec3 lightCol = mix(lightBase, lightRidge, ridge * 0.75) - vec3(0.03) * cursorHalo + lightAccent * (horizon * (0.04 + uAudio * 0.09));

        vec3 col = mix(darkCol, lightCol, uLightMix);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const bgMesh = new THREE.Mesh(bgGeo, bgMat);
  bgMesh.position.z = -600;
  scene.add(bgMesh);

  function sizeBackdrop() {
    // At z = -600 (distance 1400 from camera at z = 800), scale factor is 1400 / 800 = 1.75
    const scaleFactor = (PERSPECTIVE + 600) / PERSPECTIVE;
    bgMesh.scale.set(width * scaleFactor * 1.08, height * scaleFactor * 1.08, 1);
  }
  sizeBackdrop();

  // ── 2. COMPOSITE 10-PART 3D NODE-09 SCULPTURAL ARTIFACT ─────────────
  const artifactRoot = new THREE.Group();
  let artifactParts = null;
  let dialTexture = null;

  if (showArtifact) {
    const unit = Math.min(width, height) * 0.175;
    artifactRoot.scale.setScalar(unit);
    artifactRoot.position.set(width * 0.22, -height * 0.03, -80);
    scene.add(artifactRoot);

    const matObsidian = new THREE.MeshStandardMaterial({ color: 0x16161b, metalness: 0.22, roughness: 0.78 });
    const matTitanium = new THREE.MeshPhysicalMaterial({ color: 0xd8d5cf, metalness: 0.94, roughness: 0.16, clearcoat: 0.35 });
    const matBronze = new THREE.MeshStandardMaterial({ color: 0xb08b57, metalness: 0.9, roughness: 0.24 });
    const matGunmetal = new THREE.MeshStandardMaterial({ color: 0x30323a, metalness: 0.86, roughness: 0.34 });
    dialTexture = createEtchedDialTexture(renderer.capabilities.getMaxAnisotropy());
    const matDial = new THREE.MeshStandardMaterial({ map: dialTexture, metalness: 0.62, roughness: 0.32, side: THREE.DoubleSide });
    const matCrystal = new THREE.MeshPhysicalMaterial({
      color: 0xc92a2a,
      emissive: 0x520a0a,
      emissiveIntensity: 0.55,
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1.0,
      ior: 1.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.92,
    });

    // 1. Lathe pedestal base
    const basePts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.88, 0),
      new THREE.Vector2(0.82, 0.12),
      new THREE.Vector2(0.56, 0.28),
      new THREE.Vector2(0.28, 0.38),
      new THREE.Vector2(0, 0.38),
    ];
    const pedestal = new THREE.Mesh(new THREE.LatheGeometry(basePts, 48), matObsidian);
    pedestal.position.y = -1.58;
    artifactRoot.add(pedestal);

    // 2. Brushed titanium stator collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.28, 48), matTitanium);
    collar.position.y = -0.78;
    artifactRoot.add(collar);

    // 3. Etched frequency dial cylinder
    const dialBand = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.28, 64, 1, true), matDial);
    artifactRoot.add(dialBand);

    // 4. Outer bronze ring
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.055, 22, 96), matBronze);
    outerRing.rotation.x = Math.PI * 0.18;
    artifactRoot.add(outerRing);

    // 5. Inner gunmetal gimbal ring
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.044, 18, 72), matGunmetal);
    innerRing.rotation.y = Math.PI * 0.35;
    artifactRoot.add(innerRing);

    // 6. Faceted crimson optical crystal core
    const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), matCrystal);
    artifactRoot.add(crystalCore);

    // 7. Four extruded beveled telemetry fins
    const finShape = new THREE.Shape();
    finShape.moveTo(0, -0.3);
    finShape.lineTo(0.42, -0.12);
    finShape.lineTo(0.35, 0.28);
    finShape.lineTo(0, 0.18);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    finGeo.center();

    const fins = [];
    for (let i = 0; i < 4; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.y = (i / 4) * Math.PI * 2;
      const mesh = new THREE.Mesh(finGeo, i % 2 === 0 ? matTitanium : matGunmetal);
      mesh.position.set(1.16, 0, 0);
      pivot.add(mesh);
      artifactRoot.add(pivot);
      fins.push(mesh);
    }

    // 8. Upper lathe crown
    const crownPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.16, 0),
      new THREE.Vector2(0.22, 0.16),
      new THREE.Vector2(0.62, 0.34),
      new THREE.Vector2(0.54, 0.4),
      new THREE.Vector2(0.14, 0.2),
      new THREE.Vector2(0, 0.28),
    ];
    const crown = new THREE.Mesh(new THREE.LatheGeometry(crownPts, 48), matTitanium);
    crown.position.y = 0.88;
    artifactRoot.add(crown);

    // 9. Lower bronze spire
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 32), matBronze);
    spire.rotation.x = Math.PI;
    spire.position.y = -1.08;
    artifactRoot.add(spire);

    // 10. 36 Instanced orbital telemetry micro-beacons
    const beaconGeo = new THREE.OctahedronGeometry(0.032, 0);
    const beaconMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, metalness: 0.82, roughness: 0.2 });
    const beacons = new THREE.InstancedMesh(beaconGeo, beaconMat, 36);
    beacons.frustumCulled = false;
    const _dummy = new THREE.Object3D();
    const _col = new THREE.Color();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 1.76 + (i % 3) * 0.12;
      _dummy.position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.22, Math.sin(a) * r);
      _dummy.scale.setScalar(0.85 + (i % 4) * 0.12);
      _dummy.updateMatrix();
      beacons.setMatrixAt(i, _dummy.matrix);
      _col.setHex(i % 6 === 0 ? 0xc92a2a : 0xe4e0d8);
      beacons.setColorAt(i, _col);
    }
    beacons.instanceMatrix.needsUpdate = true;
    if (beacons.instanceColor) beacons.instanceColor.needsUpdate = true;
    artifactRoot.add(beacons);

    artifactParts = { pedestal, collar, dialBand, outerRing, innerRing, crystalCore, matCrystal, fins, crown, spire, beacons };
  }

  // ── 3. DOM-TO-WEBGL SYNCHRONIZED EXHIBITION PLANES ──────────────────
  const texLoader = new THREE.TextureLoader();
  const planeGeometry = new THREE.PlaneGeometry(1, 1, 24, 24);
  const domPlanes = [];

  const canBridgePlanes =
    bridgeDomPlanes &&
    !isSoftwareGl &&
    !window.matchMedia('(hover: none)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function createPlaneMaterial(tex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTexture: { value: tex },
        uTime: { value: 0 },
        uHover: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uVelocity: { value: 0 },
        uPlaneAspect: { value: 1.33 },
        uImgAspect: { value: 1.33 },
        uOpacity: { value: 1 },
      },
      vertexShader: `
        uniform float uVelocity;
        uniform float uHover;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;
          // Organic scroll-velocity vertical bend (Lusion / Codrops signature)
          float curve = sin(uv.x * 3.14159265) * clamp(uVelocity * 0.0022, -0.14, 0.14);
          pos.y += curve;
          pos.z += abs(curve) * 60.0 + sin(uv.x * 3.14159) * sin(uv.y * 3.14159) * uHover * 14.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform float uTime;
        uniform float uHover;
        uniform vec2 uMouse;
        uniform float uVelocity;
        uniform float uPlaneAspect;
        uniform float uImgAspect;
        uniform float uOpacity;
        varying vec2 vUv;

        vec2 coverUv(vec2 uv) {
          vec2 s = vec2(1.0);
          if (uPlaneAspect > uImgAspect) {
            s.y = uImgAspect / uPlaneAspect;
          } else {
            s.x = uPlaneAspect / uImgAspect;
          }
          return (uv - 0.5) * s + 0.5;
        }

        void main() {
          vec2 uv = coverUv(vUv);
          vec2 dVec = vUv - uMouse;
          float dist = length(dVec * vec2(uPlaneAspect, 1.0));

          float ripple = sin(dist * 20.0 - uTime * 5.0) * exp(-dist * 3.6) * 0.022 * uHover;
          vec2 offset = normalize(dVec + 0.0001) * ripple;
          float velSplit = clamp(abs(uVelocity) * 0.00025, 0.0, 0.012);

          float r = texture2D(uTexture, uv + offset * 1.2 + vec2(0.0, velSplit)).r;
          float g = texture2D(uTexture, uv + offset).g;
          float b = texture2D(uTexture, uv + offset * 0.8 - vec2(0.0, velSplit)).b;

          gl_FragColor = vec4(r, g, b, uOpacity);
        }
      `,
    });
  }

  function registerDomPlanes(mediaEls) {
    if (!canBridgePlanes || !mediaEls?.length) return;
    mediaEls.forEach((mediaEl) => {
      const img = mediaEl.querySelector('img');
      if (!img) return;

      const src = img.getAttribute('src');
      const mat = createPlaneMaterial(null);
      const mesh = new THREE.Mesh(planeGeometry, mat);
      mesh.visible = false;
      scene.add(mesh);

      const entry = {
        mediaEl,
        img,
        mesh,
        mat,
        ready: false,
        hoverTarget: 0,
        mouseTarget: { x: 0.5, y: 0.5 },
        docTop: 0,
        docLeft: 0,
        width: 0,
        height: 0,
      };

      texLoader.load(src, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        mat.uniforms.uTexture.value = tex;
        mat.uniforms.uImgAspect.value = tex.image.width / Math.max(1, tex.image.height);
        entry.ready = true;
        mediaEl.classList.add('is-webgl-bridged');
      });

      mediaEl.addEventListener('pointerenter', () => {
        entry.hoverTarget = 1;
      });
      mediaEl.addEventListener('pointermove', (e) => {
        const r = mediaEl.getBoundingClientRect();
        entry.mouseTarget.x = THREE.MathUtils.clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
        entry.mouseTarget.y = THREE.MathUtils.clamp(1 - (e.clientY - r.top) / Math.max(1, r.height), 0, 1);
      }, { passive: true });
      mediaEl.addEventListener('pointerleave', () => {
        entry.hoverTarget = 0;
      });

      domPlanes.push(entry);
    });
    syncDomBounds();
  }

  function syncDomBounds() {
    const sy = window.scrollY || window.pageYOffset || 0;
    domPlanes.forEach((p) => {
      const rect = p.mediaEl.getBoundingClientRect();
      p.width = rect.width;
      p.height = rect.height;
      p.docLeft = rect.left;
      p.docTop = rect.top + sy;
      if (rect.width > 0 && rect.height > 0) {
        p.mat.uniforms.uPlaneAspect.value = rect.width / rect.height;
      }
    });
  }

  // ── SHARED PARAMS DRIVEN BY GSAP + LENIS SINGLE CLOCK ───────────────
  const params = {
    scrollY: 0,
    scrollProgress: 0,
    velocity: 0,
    lightMixTarget: 0,
    artifactProgress: 0,
    artifactOpacity: 1,
    artifactXOffset: 0.22,
    audioEnergy: 0,
    pointerX: 0.5,
    pointerY: 0.5,
  };

  let smoothLightMix = 0;
  let smoothArtifactX = 0.22;
  let smoothArtifactScale = 1;
  let smoothVelocity = 0;
  let elapsed = 0;
  let contextLost = false;
  let softWaitPending = false;

  const onPointerMove = (e) => {
    params.pointerX = e.clientX / Math.max(1, width);
    params.pointerY = 1 - e.clientY / Math.max(1, height);
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const onResize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    camera.fov = calcFov(height);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    sizeBackdrop();
    if (showArtifact) {
      const unit = Math.min(width, height) * 0.175;
      artifactRoot.scale.setScalar(unit * smoothArtifactScale);
    }
    syncDomBounds();
  };
  window.addEventListener('resize', onResize, { passive: true });

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    contextLost = true;
    domPlanes.forEach((p) => p.mediaEl.classList.remove('is-webgl-bridged'));
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    contextLost = false;
  });

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  function renderTick(dt) {
    if (contextLost) return;
    if (isSoftwareGl && softWaitPending) return;

    const clampedDt = Math.min(Math.max(dt, 0.001), 0.05);
    elapsed += clampedDt;

    // Smoothly interpolate shared surface inversion & pointer uniforms
    smoothLightMix = THREE.MathUtils.damp(smoothLightMix, params.lightMixTarget, 5.5, clampedDt);
    smoothVelocity = THREE.MathUtils.damp(smoothVelocity, params.velocity, 8.0, clampedDt);

    bgUniforms.uTime.value = elapsed;
    bgUniforms.uLightMix.value = smoothLightMix;
    bgUniforms.uAudio.value = THREE.MathUtils.damp(bgUniforms.uAudio.value, params.audioEnergy, 9.0, clampedDt);
    bgUniforms.uScroll.value = params.scrollProgress;
    bgUniforms.uMouse.value.x = THREE.MathUtils.damp(bgUniforms.uMouse.value.x, params.pointerX, 5.0, clampedDt);
    bgUniforms.uMouse.value.y = THREE.MathUtils.damp(bgUniforms.uMouse.value.y, params.pointerY, 5.0, clampedDt);

    // Adjust studio light warmth as background shifts obsidian <-> bone-white
    hemiFill.intensity = 0.9 + smoothLightMix * 0.55;
    keyLight.intensity = 2.2 - smoothLightMix * 0.35;

    // Update composite 3D artifact
    if (showArtifact && artifactParts) {
      const p = params.artifactProgress;
      const explode = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI);
      const audioBoost = bgUniforms.uAudio.value;

      smoothArtifactX = THREE.MathUtils.damp(smoothArtifactX, params.artifactXOffset, 4.5, clampedDt);
      smoothArtifactScale = THREE.MathUtils.damp(smoothArtifactScale, params.artifactOpacity, 5.5, clampedDt);

      const unit = Math.min(width, height) * 0.175;
      artifactRoot.visible = smoothArtifactScale > 0.02;
      artifactRoot.scale.setScalar(Math.max(0.001, unit * smoothArtifactScale));
      artifactRoot.position.x = width * smoothArtifactX;
      artifactRoot.position.y = Math.sin(elapsed * 0.7) * 14 - height * 0.02;

      artifactRoot.rotation.y = p * Math.PI * 2.4 + elapsed * 0.18 + (bgUniforms.uMouse.value.x - 0.5) * 0.45;
      artifactRoot.rotation.x = 0.12 + (bgUniforms.uMouse.value.y - 0.5) * -0.28;

      artifactParts.crown.position.y = 0.88 + explode * 0.65 + audioBoost * 0.18;
      artifactParts.crown.rotation.y = -p * Math.PI * 1.6;
      artifactParts.spire.position.y = -1.08 - explode * 0.25;
      artifactParts.pedestal.position.y = -1.58 - explode * 0.14;
      artifactParts.collar.position.y = -0.78 - explode * 0.2;
      artifactParts.dialBand.rotation.y = -p * Math.PI * 3.0;
      artifactParts.dialBand.scale.setScalar(1 + explode * 0.15);
      artifactParts.outerRing.rotation.x = Math.PI * 0.18 + p * Math.PI * 2.1;
      artifactParts.outerRing.rotation.z = p * Math.PI * 1.1;
      artifactParts.innerRing.rotation.y = Math.PI * 0.35 - p * Math.PI * 2.4;
      artifactParts.innerRing.rotation.x = p * Math.PI * 1.5;

      artifactParts.crystalCore.rotation.y = elapsed * 0.55 + p * Math.PI * 4.0;
      artifactParts.crystalCore.scale.setScalar(1 + explode * 0.22 + audioBoost * 0.26);
      artifactParts.matCrystal.emissiveIntensity = 0.45 + explode * 0.65 + audioBoost * 1.1;

      artifactParts.fins.forEach((fin, idx) => {
        fin.position.x = 1.16 + explode * 0.52 + audioBoost * 0.12;
        fin.rotation.z = explode * 0.42 * (idx % 2 === 0 ? 1 : -1);
      });
      artifactParts.beacons.rotation.y = -elapsed * 0.24 + p * Math.PI;
      artifactParts.beacons.scale.setScalar(1 + explode * 0.18 + audioBoost * 0.1);
    }

    // Update DOM-synced exhibition image planes on the exact same frame clock
    if (domPlanes.length) {
      const sy = params.scrollY;
      domPlanes.forEach((entry) => {
        if (!entry.ready || entry.mediaEl.closest('.is-hidden')) {
          entry.mesh.visible = false;
          return;
        }
        const screenTop = entry.docTop - sy;
        const inView = screenTop + entry.height > -120 && screenTop < height + 120;
        entry.mesh.visible = inView;
        if (!inView) return;

        const worldX = entry.docLeft - width * 0.5 + entry.width * 0.5;
        const worldY = height * 0.5 - screenTop - entry.height * 0.5;
        entry.mesh.position.set(worldX, worldY, 0);
        entry.mesh.scale.set(entry.width, entry.height, 1);

        entry.mat.uniforms.uTime.value = elapsed;
        entry.mat.uniforms.uVelocity.value = smoothVelocity;
        entry.mat.uniforms.uHover.value = THREE.MathUtils.damp(entry.mat.uniforms.uHover.value, entry.hoverTarget, 7.0, clampedDt);
        entry.mat.uniforms.uMouse.value.x = THREE.MathUtils.damp(entry.mat.uniforms.uMouse.value.x, entry.mouseTarget.x, 9.0, clampedDt);
        entry.mat.uniforms.uMouse.value.y = THREE.MathUtils.damp(entry.mat.uniforms.uMouse.value.y, entry.mouseTarget.y, 9.0, clampedDt);
      });
    }

    renderer.render(scene, camera);

    // Fence-sync pacing on software WebGL so CPU rasterization never starves UI
    if (isSoftwareGl) {
      softWaitPending = true;
      const gl = renderer.getContext();
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            window.setTimeout(() => {
              softWaitPending = false;
            }, 80);
          }
        };
        window.setTimeout(poll, 5);
      } else {
        window.setTimeout(() => {
          softWaitPending = false;
        }, 85);
      }
    }
  }

  return {
    ready: Promise.resolve(),
    registerDomPlanes,
    syncDomBounds,
    setParams(next) {
      Object.assign(params, next);
    },
    renderTick,
    dispose() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      bgGeo.dispose();
      bgMat.dispose();
      planeGeometry.dispose();
      if (dialTexture) dialTexture.dispose();
      domPlanes.forEach((p) => {
        p.mat.uniforms.uTexture.value?.dispose();
        p.mat.dispose();
      });
      renderer.dispose();
    },
  };
}
