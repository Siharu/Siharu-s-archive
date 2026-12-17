/**
 * Shared Pooled WebGL Renderer for Interactive 3D Card Dioramas.
 * Consolidates "A Different Sky" (Mountain Relay) and "FM Receiver" (Fireplace Study)
 * onto ONE shared offscreen WebGL context + ONE shared RoomEnvironment IBL texture,
 * blitting each rendered frame to its visible 2D canvas in the same animation tick.
 *
 * Eliminates WebGL context exhaustion & eviction of the primary Cosmic Voyage,
 * Hero Artwork, and Gallery Exhibition WebGL stages in preview panes and full tabs.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let sharedPool = null;
const ctx2dCache = new WeakMap();

export function detectSoftwareGlFromContext(gl) {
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

export function getSharedDioramaPool() {
  if (sharedPool && !sharedPool.disposed) {
    return sharedPool;
  }

  const offscreenCanvas = document.createElement('canvas');
  let renderer;
  try {
    const preKnownSoftware = Boolean(window.__siharuGpuInfo?.isSoftwareGl);
    renderer = new THREE.WebGLRenderer({
      canvas: offscreenCanvas,
      antialias: !preKnownSoftware,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
  } catch {
    return null;
  }

  const gl = renderer.getContext();
  const isSoftwareGl = detectSoftwareGlFromContext(gl);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const maxAniso = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);

  let envTex = null;
  function buildEnvTexture() {
    try {
      envTex?.dispose?.();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTex = pmrem.fromScene(roomEnv, 0.045).texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      envTex = null;
    }
    return envTex;
  }
  buildEnvTexture();

  let contextLost = false;
  let lastCssW = 0;
  let lastCssH = 0;
  let lastDpr = 0;
  const listeners = new Set();

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    listeners.forEach((fn) => fn(true));
  };
  const onContextRestored = () => {
    contextLost = false;
    lastCssW = 0;
    lastCssH = 0;
    buildEnvTexture();
    listeners.forEach((fn) => fn(false, envTex));
  };
  offscreenCanvas.addEventListener('webglcontextlost', onContextLost);
  offscreenCanvas.addEventListener('webglcontextrestored', onContextRestored);

  function ensureRendererSize(cssW, cssH) {
    const w = Math.max(2, Math.round(cssW));
    const h = Math.max(2, Math.round(cssH));
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    if (w !== lastCssW || h !== lastCssH || dpr !== lastDpr) {
      lastCssW = w;
      lastCssH = h;
      lastDpr = dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    }
    return { w, h, dpr };
  }

  function get2dContext(targetCanvas) {
    let ctx = ctx2dCache.get(targetCanvas);
    if (!ctx) {
      ctx = targetCanvas.getContext('2d', { alpha: false });
      if (ctx) ctx2dCache.set(targetCanvas, ctx);
    }
    return ctx;
  }

  function renderToCanvas(targetCanvas, cssW, cssH, { exposure = 1.12, updateShadowMap = false, render }) {
    if (!targetCanvas || contextLost || typeof render !== 'function') return false;
    const { w, h, dpr } = ensureRendererSize(cssW, cssH);

    renderer.toneMappingExposure = exposure;
    renderer.shadowMap.autoUpdate = false;
    if (updateShadowMap) {
      renderer.shadowMap.needsUpdate = true;
    }

    render(renderer, w, h, dpr);

    const ctx2d = get2dContext(targetCanvas);
    if (!ctx2d) return false;

    const bufW = renderer.domElement.width;
    const bufH = renderer.domElement.height;
    if (bufW < 2 || bufH < 2) return false;

    if (targetCanvas.width !== bufW || targetCanvas.height !== bufH) {
      targetCanvas.width = bufW;
      targetCanvas.height = bufH;
    }
    ctx2d.drawImage(renderer.domElement, 0, 0, bufW, bufH);
    return true;
  }

  function onContextChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  sharedPool = {
    renderer,
    get envTex() {
      return envTex;
    },
    isSoftwareGl,
    maxAniso,
    get contextLost() {
      return contextLost || Boolean(renderer.getContext()?.isContextLost?.());
    },
    disposed: false,
    renderToCanvas,
    onContextChange,
    dispose() {
      if (this.disposed) return;
      this.disposed = true;
      offscreenCanvas.removeEventListener('webglcontextlost', onContextLost);
      offscreenCanvas.removeEventListener('webglcontextrestored', onContextRestored);
      listeners.clear();
      envTex?.dispose?.();
      renderer.dispose();
      sharedPool = null;
    },
  };

  return sharedPool;
}
