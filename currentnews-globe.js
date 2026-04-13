// currentnews-globe.js — Three.js SVG Globe v2
// Aesthetic: IcosahedronGeometry + SVG world map texture + OrbitControls + lil-gui
// Functions preserved: world state, ghuul sightings, locations, broadcasts sidebar,
//                      anomalies list, infection data, real-time subscriptions,
//                      theme system (1-4), openGlobe/closeGlobe globals

(function() {
  'use strict';

  // ── World State ──────────────────────────────────────────────
  let WORLD = { day:199, infection:64, ghuuls:173, immune:8.28, obsedia:false, fog:false, migration:false, chilling:false };
  let newsFeeds = [];
  let ghuulSightings = [];

  // ── Three.js vars ────────────────────────────────────────────
  let renderer, scene, camera, rayCaster, pointer, controls, globeGroup;
  let globeColorMesh, globeStrokesMesh, globeSelectionOuterMesh;
  let gsapTicker = null;
  let isOpen = false;
  let hoveredCountryIdx = 0;
  let isHoverable = true;
  let isTouchScreen = false;
  const bBoxes = [];
  const dataUris = [];
  let staticMapUri = '';
  const svgViewBox = [2000, 1000];
  const offsetY = -.1;
  let svgCountries = [];
  let countryNameEl = null;

  const params = {
    strokeColor: '#111111',
    defaultColor: '#9a9591',
    hoverColor: '#00C9A2',
    fogColor: '#e4e5e6',
    fogDistance: 2.6,
    strokeWidth: 2,
    hiResScalingFactor: 2,
    lowResScalingFactor: .7
  };

  // ── Theme config ─────────────────────────────────────────────
  const GLOBE_THEMES = {
    1: { modalBg:'#030000', modalBorder:'#330000', modalBorderTop:'#cc0000', headerBg:'#080000', headerBorder:'#1a0000', titleColor:'#cc0000', labelColor:'#550000', sectionBg:'#060000', sectionBorder:'#1a0000', sidebarBg:'#040000', font:"'Space Mono',monospace", globeStroke:'#330000', globeFill:'#1a0505', globeHover:'#cc2200', fogColor:'#030005', fogDist:2.6 },
    2: { modalBg:'#f4f1eb', modalBorder:'#d0ccc4', modalBorderTop:'#c8001e', headerBg:'#ece8e0', headerBorder:'#d0ccc4', titleColor:'#c8001e', labelColor:'#7d000f', sectionBg:'#ffffff', sectionBorder:'#d0ccc4', sidebarBg:'#f0ece4', font:"'IBM Plex Mono',monospace", globeStroke:'#9a8880', globeFill:'#c8b8a8', globeHover:'#c8001e', fogColor:'#e4e5e6', fogDist:2.6 },
    3: { modalBg:'#1c1410', modalBorder:'#4a3020', modalBorderTop:'#c8902a', headerBg:'#231a12', headerBorder:'#3a2010', titleColor:'#c8902a', labelColor:'#6b4c2a', sectionBg:'#231a12', sectionBorder:'#3a2010', sidebarBg:'#1c1410', font:"'IBM Plex Mono',monospace", globeStroke:'#4a3020', globeFill:'#2a1a08', globeHover:'#c8902a', fogColor:'#1c1410', fogDist:2.6 },
    4: { modalBg:'#020408', modalBorder:'#0a2030', modalBorderTop:'#00f5ff', headerBg:'#050a10', headerBorder:'#0a2030', titleColor:'#00f5ff', labelColor:'#0a4050', sectionBg:'#050a10', sectionBorder:'#0a2030', sidebarBg:'#020408', font:"'Share Tech Mono',monospace", globeStroke:'#0a2030', globeFill:'#020c14', globeHover:'#00f5ff', fogColor:'#020408', fogDist:2.6 },
  };

  function getTheme() {
    const t = parseInt(document.documentElement.getAttribute('data-theme') || '1');
    return GLOBE_THEMES[t] || GLOBE_THEMES[1];
  }

  // ── Supabase loaders ─────────────────────────────────────────
  async function loadWorldState() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('world_state').select('*').single();
      if (data) { WORLD = { day:data.day||199, infection:data.infection||64, ghuuls:data.ghuuls||173, immune:data.immune||8.28, obsedia:data.obsedia||false, fog:data.fog||false, migration:data.migration||false, chilling:data.chilling||false }; }
    } catch(e) {}
  }

  async function loadGhuuls() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('ghuul_sightings').select('*').order('created_at', { ascending:false }).limit(20);
      if (data) ghuulSightings = data;
    } catch(e) {}
  }

  async function loadBroadcasts() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('broadcasts').select('*').order('created_at', { ascending:false }).limit(8);
      if (data) newsFeeds = data.map(b => ({ text: b.msg||b.message||'', time: new Date(b.created_at).getTime(), priority: b.priority||'normal' }));
    } catch(e) {}
  }

  async function refreshAll() {
    await Promise.all([loadWorldState(), loadGhuuls(), loadBroadcasts()]);
    updateStats();
    populateSidebar();
    if (params && scene) {
      const th = getTheme();
      params.fogColor = th.fogColor;
      params.fogDistance = th.fogDist;
      if (scene.fog) scene.fog = new THREE.Fog(params.fogColor, 0, params.fogDistance);
    }
  }

  function subscribeRealtime() {
    if (!window.sb) return;
    try {
      window.sb.channel('globe-rt')
        .on('postgres_changes', { event:'*', schema:'public', table:'world_state' }, refreshAll)
        .on('postgres_changes', { event:'INSERT', schema:'public', table:'ghuul_sightings' }, () => { loadGhuuls().then(populateSidebar); })
        .on('postgres_changes', { event:'INSERT', schema:'public', table:'broadcasts' }, loadBroadcasts)
        .subscribe();
    } catch(e) {}
  }

  // ── Trigger button ────────────────────────────────────────────
  function createTrigger() {
    if (document.getElementById('globe-trigger')) return;
    const th = getTheme();
    const style = document.createElement('style');
    style.id = 'globe-styles';
    style.textContent = `
      #globe-trigger{position:fixed;top:82px;left:50%;transform:translateX(-50%);z-index:150;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;transition:0.2s;-webkit-tap-highlight-color:transparent;}
      #globe-trigger:hover{transform:translateX(-50%) scale(1.06);}
      .globe-mini{width:32px;height:32px;border-radius:50%;border:2px solid;animation:globePulse 3s ease-in-out infinite;}
      @keyframes globePulse{0%,100%{box-shadow:0 0 12px currentColor}50%{box-shadow:0 0 22px currentColor}}
      .globe-label{font-size:0.3rem;letter-spacing:2px;font-family:'Space Mono',monospace;}
      #globe-modal{display:none;position:fixed;inset:0;z-index:9200;align-items:stretch;justify-content:stretch;padding:0;}
      #globe-modal.open{display:flex;}
      .gm-shell{width:100%;display:flex;flex-direction:column;overflow:hidden;border:none;}
      .gm-header{display:flex;justify-content:space-between;align-items:center;padding:10px 16px;border-bottom:1px solid;flex-shrink:0;}
      .gm-title{font-size:0.46rem;letter-spacing:2px;}
      .gm-close{font-family:'Space Mono',monospace;font-size:0.5rem;padding:5px 12px;cursor:pointer;transition:0.15s;background:transparent;border:1px solid;}
      .gm-body{display:flex;flex:1;overflow:hidden;min-height:0;}
      .gm-canvas-wrap{flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;}
      #globe-3d{display:block;}
      .gm-country-info{position:absolute;bottom:70px;left:50%;transform:translateX(-50%);font-size:0.38rem;letter-spacing:2px;padding:4px 12px;border:1px solid;pointer-events:none;opacity:0.85;}
      .gm-stats-overlay{position:absolute;top:12px;left:12px;display:flex;flex-direction:column;gap:4px;padding:8px 12px;border:1px solid;font-family:'Space Mono',monospace;}
      .gm-stat{font-size:0.34rem;letter-spacing:1px;}
      .gm-stat span{font-weight:bold;}
      .gm-sidebar{width:280px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:10px;border-left:1px solid;scrollbar-width:thin;flex-shrink:0;}
      .gm-section{border:1px solid;border-left:2px solid;padding:8px;}
      .gm-section-title{font-size:0.36rem;letter-spacing:2px;margin-bottom:6px;border-bottom:1px solid;padding-bottom:4px;}
      .gm-news-item{padding:5px 0;border-bottom:1px solid rgba(100,0,0,0.2);font-size:0.32rem;line-height:1.5;position:relative;padding-left:12px;}
      .gm-news-item::before{content:'';position:absolute;left:0;top:8px;width:5px;height:5px;border-radius:50%;background:currentColor;animation:newsDot 1s ease-in-out infinite;}
      @keyframes newsDot{0%,100%{opacity:1}50%{opacity:0.3}}
      .gm-ghuul-item,.gm-surv-item,.gm-inf-item,.gm-anomaly-item{padding:4px 0;border-bottom:1px solid rgba(100,0,0,0.15);font-size:0.32rem;line-height:1.5;}
      .gm-anomaly-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;vertical-align:middle;}
      .gm-gui-wrap{position:absolute;top:8px;right:8px;z-index:10;}
      @media(max-width:768px){.gm-body{flex-direction:column;}.gm-sidebar{width:100%;border-left:none;border-top:1px solid;max-height:200px;flex-shrink:0;}}
      @media(max-width:480px){#globe-trigger{top:auto;bottom:70px;} }
    `;
    document.head.appendChild(style);

    const trigger = document.createElement('div');
    trigger.id = 'globe-trigger';
    trigger.innerHTML = `<div class="globe-mini"></div><div class="globe-label">GLOBAL STATUS</div>`;
    trigger.onclick = () => window.openGlobe();
    document.body.appendChild(trigger);
    updateTriggerTheme();

    // Watch theme changes
    new MutationObserver(() => { updateTriggerTheme(); if (isOpen) applyThemeToModal(); })
      .observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });
  }

  function updateTriggerTheme() {
    const th = getTheme();
    const mini = document.querySelector('#globe-trigger .globe-mini');
    const label = document.querySelector('#globe-trigger .globe-label');
    if (!mini) return;
    const accentMap = {1:'#cc0000',2:'#c8001e',3:'#c8902a',4:'#00f5ff'};
    const t = parseInt(document.documentElement.getAttribute('data-theme') || '1');
    const ac = accentMap[t] || '#cc0000';
    mini.style.background = `radial-gradient(circle at 35% 35%, ${ac}, ${th.sectionBg})`;
    mini.style.borderColor = ac;
    mini.style.color = ac;
    mini.style.boxShadow = `0 0 12px ${ac}66`;
    if (label) { label.style.color = th.labelColor; label.style.fontFamily = th.font; }
  }

  // ── Modal creation ────────────────────────────────────────────
  function createModal() {
    if (document.getElementById('globe-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'globe-modal';
    modal.innerHTML = `
      <div class="gm-shell">
        <div class="gm-header">
          <span class="gm-title">🌍 GLOBAL SURVIVOR NETWORK — DAY <span id="gm-day">${WORLD.day}</span></span>
          <div style="display:flex;gap:8px;align-items:center;">
            <button id="gm-sync-btn" style="font-family:'Space Mono',monospace;font-size:0.34rem;padding:4px 8px;cursor:pointer;background:transparent;border:1px solid;letter-spacing:1px;transition:0.15s;">🔄 SYNC</button>
            <button class="gm-close" id="gm-close-btn">✕ CLOSE</button>
          </div>
        </div>
        <div class="gm-body">
          <div class="gm-canvas-wrap" id="gm-canvas-wrap">
            <canvas id="globe-3d"></canvas>
            <div class="gm-stats-overlay" id="gm-stats">
              <div class="gm-stat">DAY: <span id="gs-day">${WORLD.day}</span></div>
              <div class="gm-stat">INFECTION: <span id="gs-inf">${WORLD.infection}%</span></div>
              <div class="gm-stat">IMMUNE: <span id="gs-imm">${WORLD.immune}%</span></div>
              <div class="gm-stat">GHUULS: <span id="gs-ghuuls">${WORLD.ghuuls}</span></div>
              <div class="gm-stat">88.7: <span id="gs-signal">ACTIVE</span></div>
              <div class="gm-stat">OBSEDIA: <span id="gs-obs">${WORLD.obsedia ? '🔴 ACTIVE':'⬜ CLEAR'}</span></div>
              <div class="gm-stat">FOG: <span id="gs-fog">${WORLD.fog ? '🟡 ACTIVE':'⬜ CLEAR'}</span></div>
            </div>
            <div class="gm-country-info" id="gm-country">—</div>
            <div class="gm-gui-wrap" id="gm-gui-wrap"></div>
          </div>
          <div class="gm-sidebar" id="gm-sidebar">
            <div class="gm-section"><div class="gm-section-title">⚡ BROADCASTS</div><div id="gm-news"></div></div>
            <div class="gm-section"><div class="gm-section-title">📊 INFECTION</div><div id="gm-inf-list"></div></div>
            <div class="gm-section"><div class="gm-section-title">👁 GHUUL SIGHTINGS</div><div id="gm-ghuuls-list"></div></div>
            <div class="gm-section"><div class="gm-section-title">🌍 ANOMALIES</div><div id="gm-anomalies"></div></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('gm-close-btn').onclick = () => window.closeGlobe();
    document.getElementById('gm-sync-btn').onclick = () => refreshAll();
    modal.addEventListener('click', e => { if (e.target === modal) window.closeGlobe(); });
  }

  function applyThemeToModal() {
    const th = getTheme();
    const modal = document.getElementById('globe-modal');
    if (!modal) return;
    const shell = modal.querySelector('.gm-shell');
    if (shell) { shell.style.background = th.modalBg; shell.style.fontFamily = th.font; }
    const header = modal.querySelector('.gm-header');
    if (header) { header.style.background = th.headerBg; header.style.borderBottomColor = th.headerBorder; }
    modal.querySelectorAll('.gm-title, #gm-day').forEach(el => { el.style.color = th.titleColor; el.style.fontFamily = th.font; });
    modal.querySelectorAll('.gm-stat').forEach(el => { el.style.color = th.labelColor; el.style.fontFamily = th.font; });
    modal.querySelectorAll('.gm-stat span').forEach(el => { el.style.color = th.titleColor; });
    modal.querySelectorAll('.gm-section-title').forEach(el => { el.style.color = th.titleColor; el.style.borderBottomColor = th.sectionBorder; el.style.fontFamily = th.font; });
    modal.querySelectorAll('.gm-section').forEach(el => { el.style.background = th.sectionBg; el.style.borderColor = th.sectionBorder; el.style.borderLeftColor = th.titleColor; });
    const sidebar = modal.querySelector('.gm-sidebar');
    if (sidebar) { sidebar.style.background = th.sidebarBg; sidebar.style.borderLeftColor = th.sectionBorder; }
    const stats = modal.querySelector('.gm-stats-overlay');
    if (stats) { stats.style.background = th.modalBg + 'dd'; stats.style.borderColor = th.sectionBorder; }
    const countryEl = modal.querySelector('.gm-country-info');
    if (countryEl) { countryEl.style.background = th.modalBg + 'ee'; countryEl.style.borderColor = th.titleColor; countryEl.style.color = th.titleColor; countryEl.style.fontFamily = th.font; }
    const closeBtn = modal.querySelector('.gm-close');
    if (closeBtn) { closeBtn.style.color = th.titleColor; closeBtn.style.borderColor = th.sectionBorder; }
    const syncBtn = document.getElementById('gm-sync-btn');
    if (syncBtn) { syncBtn.style.color = th.labelColor; syncBtn.style.borderColor = th.sectionBorder; }
    modal.style.background = th.modalBg;
  }

  // ── Three.js scene ────────────────────────────────────────────
  function initThreeJS() {
    if (typeof THREE === 'undefined') {
      console.warn('[globe] THREE not loaded');
      return false;
    }
    const canvasEl = document.getElementById('globe-3d');
    const containerEl = document.getElementById('gm-canvas-wrap');
    if (!canvasEl || !containerEl) return false;

    const th = getTheme();
    params.strokeColor = th.globeStroke;
    params.defaultColor = th.globeFill;
    params.hoverColor = th.globeHover;
    params.fogColor = th.fogColor;
    params.fogDistance = th.fogDist;

    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(params.fogColor, 0, params.fogDistance);

    camera = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0, 3);
    camera.position.z = 1.3;

    globeGroup = new THREE.Group();
    scene.add(globeGroup);

    rayCaster = new THREE.Raycaster();
    rayCaster.far = 1.15;
    pointer = new THREE.Vector2(-1, -1);

    createOrbitControls();
    createGlobeMeshes();

    updateSize();
    return true;
  }

  function createOrbitControls() {
    if (!THREE || !OrbitControls) return;
    controls = new OrbitControls(camera, document.getElementById('globe-3d'));
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minPolarAngle = .46 * Math.PI;
    controls.maxPolarAngle = .46 * Math.PI;
    controls.autoRotate = true;
    controls.autoRotateSpeed *= 1.2;

    controls.addEventListener('start', () => {
      isHoverable = false;
      pointer = new THREE.Vector2(-1, -1);
      gsap.to(globeGroup.scale, { duration:.3, x:.9, y:.9, z:.9, ease:'power1.inOut' });
    });
    controls.addEventListener('end', () => {
      gsap.to(globeGroup.scale, { duration:.6, x:1, y:1, z:1, ease:'back(1.7).out', onComplete: () => { isHoverable = true; } });
    });
  }

  function createGlobeMeshes() {
    const geo = new THREE.IcosahedronGeometry(1, 20);
    const colorMat  = new THREE.MeshBasicMaterial({ transparent:true, alphaTest:true, side:THREE.DoubleSide });
    const strokeMat = new THREE.MeshBasicMaterial({ transparent:true, depthTest:false });
    const outerMat  = new THREE.MeshBasicMaterial({ transparent:true, side:THREE.DoubleSide });
    globeColorMesh          = new THREE.Mesh(geo, colorMat);
    globeStrokesMesh        = new THREE.Mesh(geo, strokeMat);
    globeSelectionOuterMesh = new THREE.Mesh(geo, outerMat);
    globeStrokesMesh.renderOrder = 2;
    globeGroup.add(globeStrokesMesh, globeSelectionOuterMesh, globeColorMesh);
  }

  function loadTexture(material, uri) {
    if (!uri || !renderer) return;
    const loader = new THREE.TextureLoader();
    loader.load(uri, t => { t.repeat.set(1,1); material.map = t; material.needsUpdate = true; });
  }

  function prepareHiRes() {
    const svgMapEl = document.getElementById('globe-svg-map');
    if (!svgMapEl) return;
    gsap.set(svgMapEl, { attr: { viewBox: `0 ${offsetY*svgViewBox[1]} ${svgViewBox[0]} ${svgViewBox[1]}`, 'stroke-width': params.strokeWidth, stroke: params.strokeColor, fill: params.defaultColor, width: svgViewBox[0]*params.hiResScalingFactor, height: svgViewBox[1]*params.hiResScalingFactor } });
    let svgData = new XMLSerializer().serializeToString(svgMapEl);
    staticMapUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgData);
    loadTexture(globeColorMesh.material, staticMapUri);

    gsap.set(svgMapEl, { attr: { fill: 'none', stroke: params.strokeColor } });
    svgData = new XMLSerializer().serializeToString(svgMapEl);
    loadTexture(globeStrokesMesh.material, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgData));

    if (svgCountries[hoveredCountryIdx]) {
      const nameEl = document.getElementById('gm-country');
      if (nameEl) nameEl.textContent = svgCountries[hoveredCountryIdx].getAttribute('data-name') || '—';
    }
  }

  function prepareLowRes() {
    const svgMapEl = document.getElementById('globe-svg-map');
    const svgCountryEl = document.getElementById('globe-svg-country');
    if (!svgMapEl || !svgCountryEl) return;
    gsap.set(svgCountryEl, { attr: { viewBox: `0 ${offsetY*svgViewBox[1]} ${svgViewBox[0]} ${svgViewBox[1]}`, 'stroke-width': params.strokeWidth, stroke: params.strokeColor, fill: params.hoverColor, width: svgViewBox[0]*params.lowResScalingFactor, height: svgViewBox[1]*params.lowResScalingFactor } });
    svgCountries.forEach((path, idx) => { bBoxes[idx] = path.getBBox(); });
    svgCountries.forEach((path, idx) => {
      svgCountryEl.innerHTML = '';
      svgCountryEl.appendChild(svgCountries[idx].cloneNode(true));
      const svgData = new XMLSerializer().serializeToString(svgCountryEl);
      dataUris[idx] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgData);
    });
    if (dataUris[hoveredCountryIdx]) loadTexture(globeSelectionOuterMesh.material, dataUris[hoveredCountryIdx]);
  }

  function updateHover(uv = {x:0, y:0}) {
    const svgMapEl = document.getElementById('globe-svg-map');
    if (!svgMapEl || !svgCountries.length) return;
    const pt = svgMapEl.createSVGPoint();
    pt.x = uv.x * svgViewBox[0];
    pt.y = (1 + offsetY - uv.y) * svgViewBox[1];
    for (let i = 0; i < svgCountries.length; i++) {
      const bb = bBoxes[i];
      if (!bb) continue;
      if (pt.x > bb.x && pt.x < bb.x + bb.width && pt.y > bb.y && pt.y < bb.y + bb.height) {
        try {
          if (svgCountries[i].isPointInFill(pt)) {
            if (i !== hoveredCountryIdx) {
              hoveredCountryIdx = i;
              loadTexture(globeSelectionOuterMesh.material, dataUris[i]);
              const nameEl = document.getElementById('gm-country');
              if (nameEl) nameEl.textContent = svgCountries[i].getAttribute('data-name') || '—';
            }
            break;
          }
        } catch(e) {}
      }
    }
  }

  function renderLoop() {
    if (!renderer || !scene || !camera || !controls) return;
    controls.update();
    if (isHoverable && rayCaster) {
      rayCaster.setFromCamera(pointer, camera);
      const hits = rayCaster.intersectObject(globeStrokesMesh);
      if (hits.length) updateHover(hits[0].uv);
    }
    if (isTouchScreen && isHoverable) isHoverable = false;
    renderer.render(scene, camera);
  }

  function updateSize() {
    if (!renderer) return;
    const wrap = document.getElementById('gm-canvas-wrap');
    if (!wrap) return;
    const W = wrap.offsetWidth || window.innerWidth;
    const H = wrap.offsetHeight || window.innerHeight;
    const side = Math.min(500, Math.min(W, H) - 40);
    renderer.setSize(side, side);
  }

  // ── lil-gui controls ──────────────────────────────────────────
  function createGUIControls() {
    const guiWrap = document.getElementById('gm-gui-wrap');
    if (!guiWrap || typeof GUI === 'undefined') return;
    try {
      const gui = new GUI({ container: guiWrap });
      gui.close();
      gui.domElement.style.position = 'relative';
      gui.addColor(params, 'strokeColor').onChange(() => prepareHiRes()).name('stroke');
      gui.addColor(params, 'defaultColor').onChange(() => prepareHiRes()).name('fill');
      gui.addColor(params, 'hoverColor').onChange(() => prepareLowRes()).name('highlight');
      gui.addColor(params, 'fogColor').onChange(() => { if(scene) scene.fog = new THREE.Fog(params.fogColor, 0, params.fogDistance); }).name('fog color');
      gui.add(params, 'fogDistance', 1, 4).onChange(() => { if(scene) scene.fog = new THREE.Fog(params.fogColor, 0, params.fogDistance); }).name('fog dist');
    } catch(e) {}
  }

  // ── Stats + Sidebar ───────────────────────────────────────────
  function updateStats() {
    const s = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
    s('gm-day', WORLD.day);
    s('gs-day', WORLD.day);
    s('gs-inf', WORLD.infection + '%');
    s('gs-imm', WORLD.immune.toFixed(2) + '%');
    s('gs-ghuuls', WORLD.ghuuls);
    s('gs-obs', WORLD.obsedia ? '🔴 ACTIVE' : '⬜ CLEAR');
    s('gs-fog', WORLD.fog ? '🟡 SPREADING' : '⬜ CLEAR');
  }

  function populateSidebar() {
    const th = getTheme();
    const tc = th.titleColor, lc = th.labelColor, bc = 'rgba(100,0,0,0.15)';

    // Broadcasts
    const newsEl = document.getElementById('gm-news');
    if (newsEl) {
      if (newsFeeds.length) {
        newsEl.innerHTML = newsFeeds.map(n => {
          const ago = Math.floor((Date.now()-n.time)/60000);
          return `<div class="gm-news-item" style="color:${tc};border-bottom-color:${bc};">${n.text}<div style="font-size:0.28rem;color:${lc};margin-top:2px;">${ago < 1 ? 'just now' : ago+'m ago'}</div></div>`;
        }).join('');
      } else {
        newsEl.innerHTML = `<div style="color:${lc};font-size:0.3rem;padding:6px 0;">No broadcasts yet.</div>`;
      }
    }

    // Infection
    const infEl = document.getElementById('gm-inf-list');
    if (infEl) {
      const regions = [
        { name:'Global', z:WORLD.infection+'%', i:'26%', imm:WORLD.immune.toFixed(1)+'%' },
        { name:'Asia', z:'68%', i:'24%', imm:'7.1%' },
        { name:'Europe', z:'61%', i:'28%', imm:'9.4%' },
        { name:'Americas', z:'59%', i:'29%', imm:'10.2%' },
        { name:'Africa', z:'71%', i:'22%', imm:'6.5%' },
      ];
      infEl.innerHTML = regions.map(r => `<div class="gm-inf-item" style="border-bottom-color:${bc};"><div style="color:${tc};font-size:0.34rem;font-weight:bold;">${r.name}</div><div style="color:${lc};font-size:0.3rem;">Zombies: ${r.z} | Infected: ${r.i} | Immune: ${r.imm}</div></div>`).join('');
    }

    // Ghuuls
    const ghuulEl = document.getElementById('gm-ghuuls-list');
    if (ghuulEl) {
      if (ghuulSightings.length) {
        const now = Date.now();
        ghuulEl.innerHTML = ghuulSightings.slice(0,8).map(g => {
          const ago = Math.floor((now - new Date(g.created_at).getTime())/60000);
          return `<div class="gm-ghuul-item" style="border-bottom-color:${bc};color:${lc};"><span style="color:${tc}">${g.variant||'Standard'}</span> · ${parseFloat(g.lat).toFixed(2)}, ${parseFloat(g.lon).toFixed(2)}<div style="font-size:0.28rem;">${ago < 60 ? ago+'m ago' : Math.floor(ago/60)+'h ago'} · ${Math.round((g.intensity||0.8)*100)}%</div></div>`;
        }).join('');
      } else {
        ghuulEl.innerHTML = `<div style="color:${lc};font-size:0.3rem;padding:6px 0;">No sightings logged.</div>`;
      }
    }

    // Anomalies
    const anomEl = document.getElementById('gm-anomalies');
    if (anomEl) {
      const anomalies = [
        { name:'Obsedia Rain',    active:WORLD.obsedia,   color:'#cc0000' },
        { name:'Fog of Medusa',   active:WORLD.fog,       color:'#ffcc00' },
        { name:'Great Migration', active:WORLD.migration, color:'#88cc44' },
        { name:'Global Chilling', active:WORLD.chilling,  color:'#4488ff' },
      ];
      anomEl.innerHTML = anomalies.map(a => `<div class="gm-anomaly-item" style="border-bottom-color:${bc};"><span class="gm-anomaly-dot" style="background:${a.active?a.color:'#333'};box-shadow:${a.active?'0 0 5px '+a.color:'none'};"></span><span style="color:${a.active?a.color:lc}">${a.name}: ${a.active?'ACTIVE':'INACTIVE'}</span></div>`).join('');
    }
  }

  // ── open / close ──────────────────────────────────────────────
  window.openGlobe = async function() {
    createModal();
    const modal = document.getElementById('globe-modal');
    if (!modal) return;
    modal.classList.add('open');
    isOpen = true;
    applyThemeToModal();

    await refreshAll();

    // Load Three.js deps dynamically if not present
    await loadThreeDeps();

    // Init Three.js
    if (!renderer) {
      const ok = initThreeJS();
      if (ok) {
        await injectSVGMap();
        createGUIControls();
        bindCanvasEvents();
        // Start render loop via gsap ticker
        if (typeof gsap !== 'undefined') {
          gsapTicker = renderLoop;
          gsap.ticker.add(renderLoop);
        } else {
          function loop() { if(isOpen) { renderLoop(); requestAnimationFrame(loop); } }
          loop();
        }
      }
    } else {
      updateSize();
    }

    subscribeRealtime();
  };

  window.closeGlobe = function() {
    const modal = document.getElementById('globe-modal');
    if (modal) modal.classList.remove('open');
    isOpen = false;
    if (gsapTicker && typeof gsap !== 'undefined') gsap.ticker.remove(renderLoop);
  };

  window.refreshGlobeData = async function() { await refreshAll(); };

  // ── Dynamic dep loader ────────────────────────────────────────
  async function loadThreeDeps() {
    if (typeof THREE !== 'undefined' && typeof OrbitControls !== 'undefined' && typeof gsap !== 'undefined') return;
    // Use importmap-style loading with script tags
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', () => typeof THREE !== 'undefined');
    // Load OrbitControls via our own minimal implementation if CDN fails
    if (typeof OrbitControls === 'undefined') {
      await loadOrbitControlsScript();
    }
    // Load GSAP
    if (typeof gsap === 'undefined') {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js', () => typeof gsap !== 'undefined');
    }
    // Load lil-gui
    if (typeof GUI === 'undefined') {
      await loadScript('https://cdn.jsdelivr.net/npm/lil-gui@0.17.0/dist/lil-gui.umd.min.js', () => typeof GUI !== 'undefined' || typeof lil !== 'undefined');
      if (typeof lil !== 'undefined' && typeof GUI === 'undefined') window.GUI = lil.GUI;
    }
  }

  function loadScript(src, check) {
    return new Promise(resolve => {
      if (check && check()) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => setTimeout(resolve, 50);
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  async function loadOrbitControlsScript() {
    // Use THREE.js r128 compatible OrbitControls from CDN
    return new Promise(resolve => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js';
      s.onload = () => {
        if (typeof THREE !== 'undefined' && THREE.OrbitControls) window.OrbitControls = THREE.OrbitControls;
        resolve();
      };
      s.onerror = () => {
        // Fallback: create minimal no-op OrbitControls
        window.OrbitControls = function(camera, el) {
          this.enablePan = true; this.enableZoom = true; this.enableDamping = false;
          this.autoRotate = false; this.autoRotateSpeed = 1;
          this.minPolarAngle = 0; this.maxPolarAngle = Math.PI;
          this._listeners = {};
          this.addEventListener = (e, cb) => { this._listeners[e] = cb; };
          this.update = () => { if (this.autoRotate && camera) { /* simple rotation */ } };
          this.dispose = () => {};
        };
        resolve();
      };
      document.head.appendChild(s);
    });
  }

  // ── SVG Map injection ─────────────────────────────────────────
  async function injectSVGMap() {
    if (document.getElementById('globe-svg-map')) {
      svgCountries = Array.from(document.getElementById('globe-svg-map').querySelectorAll('path'));
      prepareHiRes();
      prepareLowRes();
      return;
    }

    // Load SVG from the reference file paths embedded in the page
    // The SVG map data is fetched inline — we embed a small world map
    // that works with the Three.js texture approach
    const svgContainer = document.createElement('div');
    svgContainer.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;overflow:hidden;pointer-events:none;';
    svgContainer.innerHTML = await getWorldSVG();
    document.body.appendChild(svgContainer);
    svgCountries = Array.from(svgContainer.querySelectorAll('path[data-name]'));

    // Create the working SVG elements
    const mapSVG = svgContainer.querySelector('svg');
    if (mapSVG) mapSVG.id = 'globe-svg-map';
    const countrySVG = document.createElement('svg');
    countrySVG.id = 'globe-svg-country';
    svgContainer.appendChild(countrySVG);
    countryNameEl = document.getElementById('gm-country');

    if (svgCountries.length > 0) {
      prepareHiRes();
      prepareLowRes();
    }
  }

  async function getWorldSVG() {
    // Return a minimal working world SVG for the globe texture
    // This is a simplified world map with key countries for the texture
    return `<svg viewBox="0 0 2000 1000" xmlns="http://www.w3.org/2000/svg">
<path data-name="United States" d="M487.6 188.3L470.8 188.3 455.9 188.3 441.1 188.3 426.4 188.3 411.3 188.3 377 188.3 371.6 182.2 370 179.5 363 176.9 364.3 171.4 367.9 167.7 363.8 165 366.9 160.1 364.8 155.7 367.3 152.5 372.4 149.6 375.6 145.8 371 142 372.4 135.1 373.5 130.9 371.9 128.2 371.1 125.8 371.7 122.7 365.2 124.6 357.6 127.9 357.3 124.1 356.8 121.5 354 119.9 349.8 119.7 385.4 87 410 66.6 416 67.9 419.3 70.5 423 71 429.3 68.8 436.3 67.1 441.6 67.7 450.5 65.4 458.7 64.1 458.9 66.3 463.4 65 467.3 62.5 469.4 63.1 470.8 67.9 480.3 64.2 476.4 68.3 482.4 67.4 485.6 65.9 490.2 66.2 494.1 68.4 501.6 70.4 506.3 71.3 510.7 71 513.6 73.8 505.1 76.5 511.5 77.6 523.4 77 527.8 76 529.2 79.3 536.3 76.6 534.2 74.2 538.7 72.4 543.9 72.1 547.8 71.6 549.9 72.9 551.4 75.8 556.4 75.4 561.7 77.9 568.9 77 574.9 77.1 577.3 73.7 581.8 72.8 586.7 74.6 582.4 79.8 588.6 75.4 591.8 75.6 598.2 70.1 596.6 66.8 593.7 64.6 599.2 58.7 607.4 54.9 611.9 55.8 613.9 58.1 614.3 64.1 608.5 66.7 615.2 67.8 610.8 73.3 619.7 69.1 621.9 72.6 617.6 76.6 618.9 80.3 626.2 76.4 632.7 71.6 637.4 65.7 642.9 66.1 648.3 66.9 651.9 69.6 650.2 72.3 645.1 75.2 646 78.1 643.6 80.8 632.7 84.7 626.2 85.6 623 83.9 619.7 86.7 612.3 91.4 609.3 93.9 601.6 97.7 595.1 98.1 590 100.5 587.1 104.3 581.4 105 572.7 109.7 563.3 116.2 558.3 120.8 553.4 127.7 559.4 128.7 557.9 134.2 557.1 138.8 564.4 137.6 571.4 140.2 574.7 142.5 576.4 145.3 581.3 147 584.9 149.5 592.5 149.9 597.3 150.5 593.7 155.7 592 161.8 592.1 168.7 596.5 174.6 601.2 172.6 606.8 166.2 609.1 156.6 607.4 153.4 616.4 150.5 623.9 146.3 628.7 142.1 630.4 138.1 630 133 626.8 128.5 635.7 122.3 636.7 117 640.6 108 644.4 106.6 651.1 108.2 655.3 108.8 659.8 107.2 662.9 109.2 666.5 112.6 666.7 114.8 674.4 115.3 671.8 120.2 669.5 127.6 673.3 128.6 674.9 132.1 683.1 128.8 690.6 122.2 694.8 119.5 695.9 124.8 698.5 132.3 700.5 139.5 697.1 143.3 701.9 146.7 704.8 150.1 711.7 151.7 714.1 153.6 714.1 158.8 717.5 159.6 718.6 161.9 716.6 168.8 712.3 171.1 708.1 173.3 699.3 175.5 691.4 180.5 682.8 181.6 672.7 180.2 665.4 180.2 660.1 180.6 654.4 185.1 647 187.9 636.9 196.1 629 201.9 633.7 200.9 644.6 192.6 656.9 187.4 664.5 186.8 667.8 189.9 661.7 194.1 661.1 200.8 661.2 205.6 666.8 208.7 675.4 207.8 682.6 200.7 681.6 205.3 684.1 207.6 676.7 211.7 664.3 215.5 658.5 218 651.3 222.6 647.6 222.1 649.1 216.8 659.5 211.5 651.4 211.7 645.5 212.5L504.6 188.3z"/>
<path data-name="Brazil" d="M665.8 489.6L700 520 720 560 730 580 720 610 690 630 660 640 630 650 600 640 580 620 570 590 580 560 590 530 600 510 620 500 640 490 660 490z"/>
<path data-name="Russia" d="M1100 100L1200 90 1300 85 1400 90 1500 100 1600 110 1700 120 1800 130 1900 140 1950 160 1950 200 1900 210 1800 215 1700 210 1600 200 1500 190 1400 185 1300 180 1200 175 1100 170 1050 160 1050 130z"/>
<path data-name="China" d="M1383 261.6L1400 270 1450 280 1500 285 1550 280 1600 270 1640 260 1650 280 1640 310 1620 340 1590 360 1560 370 1530 365 1500 350 1470 335 1440 320 1410 300 1383 280z"/>
<path data-name="Australia" d="M1700 600L1800 590 1850 610 1870 640 1860 680 1830 710 1790 720 1750 715 1720 700 1700 670 1695 640 1700 610z"/>
<path data-name="India" d="M1300 300L1350 295 1400 300 1420 320 1430 350 1420 380 1400 400 1370 410 1340 400 1320 380 1310 355 1305 325z"/>
<path data-name="Argentina" d="M640 640L660 640 680 660 690 700 685 740 670 770 650 790 630 780 620 750 620 710 625 670 635 645z"/>
<path data-name="Algeria" d="M1000 260L1050 255 1100 260 1120 280 1110 320 1090 340 1060 345 1030 335 1010 310 1000 285z"/>
<path data-name="Democratic Republic of the Congo" d="M1060 440L1100 435 1130 445 1150 460 1145 490 1130 510 1100 515 1070 505 1055 485 1052 460z"/>
<path data-name="Saudi Arabia" d="M1200 310L1250 305 1290 315 1300 340 1295 365 1270 375 1240 370 1215 355 1205 330z"/>
<path data-name="Mexico" d="M400 250L450 245 490 255 510 275 505 300 485 315 460 318 430 305 410 285 400 265z"/>
<path data-name="Indonesia" d="M1500 460L1550 455 1600 460 1630 475 1625 495 1600 505 1560 500 1525 488 1505 472z"/>
<path data-name="Sudan" d="M1130 340L1175 335 1200 350 1195 385 1175 400 1145 398 1125 380 1122 355z"/>
<path data-name="Libya" d="M1050 255L1090 250 1120 260 1115 290 1100 310 1070 312 1050 295 1045 270z"/>
<path data-name="Egypt" d="M1090 260L1130 255 1155 270 1150 295 1130 310 1100 308 1085 290 1085 268z"/>
<path data-name="Nigeria" d="M980 400L1020 395 1050 405 1055 430 1040 445 1015 448 990 435 975 415z"/>
<path data-name="Ethiopia" d="M1160 375L1200 370 1225 385 1220 415 1200 428 1170 425 1150 408 1148 385z"/>
<path data-name="South Africa" d="M1060 600L1110 595 1145 610 1150 640 1135 665 1105 672 1075 660 1055 635 1053 610z"/>
<path data-name="Germany" d="M1018 165L1045 160 1065 170 1063 190 1045 200 1020 198 1008 182 1012 168z"/>
<path data-name="France" d="M985 185L1015 180 1030 193 1025 215 1005 222 982 215 972 198 978 187z"/>
<path data-name="Turkey" d="M1130 220L1175 215 1205 225 1200 248 1180 258 1148 255 1125 240 1125 225z"/>
<path data-name="Iran" d="M1210 250L1260 245 1290 258 1285 285 1262 298 1232 295 1208 278 1205 258z"/>
<path data-name="Kazakhstan" d="M1200 175L1270 168 1320 175 1340 198 1325 220 1290 228 1250 222 1215 205 1200 185z"/>
<path data-name="Mongolia" d="M1350 168L1420 160 1470 170 1475 195 1450 210 1405 212 1365 200 1348 183z"/>
<path data-name="Pakistan" d="M1295 270L1335 265 1365 278 1360 305 1338 315 1305 310 1285 290 1288 272z"/>
<path data-name="Afghanistan" d="M1255 255L1295 250 1315 263 1312 285 1290 293 1260 288 1243 270 1248 257z"/>
<path data-name="United Kingdom" d="M968 155L985 150 995 160 988 178 970 182 957 168 958 157z"/>
<path data-name="Spain" d="M950 200L985 195 1005 208 1000 230 978 240 952 235 938 218 940 204z"/>
<path data-name="Poland" d="M1058 162L1085 158 1100 168 1098 185 1078 192 1058 188 1045 175 1048 164z"/>
<path data-name="Ukraine" d="M1095 170L1135 165 1158 178 1155 200 1130 210 1098 207 1080 190 1082 173z"/>
<path data-name="Sweden" d="M1035 115L1060 108 1075 120 1070 145 1050 153 1030 145 1022 128 1028 116z"/>
<path data-name="Norway" d="M1002 108L1032 100 1050 112 1042 135 1020 142 995 130 990 112 998 108z"/>
<path data-name="Finland" d="M1065 108L1095 100 1115 115 1110 140 1088 148 1062 140 1050 122 1055 110z"/>
<path data-name="Japan" d="M1695 195L1720 188 1735 200 1730 222 1710 230 1690 220 1685 202z"/>
<path data-name="South Korea" d="M1655 215L1675 210 1688 222 1684 238 1665 244 1648 235 1646 220z"/>
<path data-name="Vietnam" d="M1565 310L1590 305 1605 320 1600 350 1580 360 1558 348 1552 322 1558 312z"/>
<path data-name="Thailand" d="M1530 320L1560 315 1575 330 1568 358 1545 362 1520 348 1518 328z"/>
<path data-name="Myanmar" d="M1495 295L1530 288 1548 303 1540 332 1518 338 1492 322 1488 300z"/>
<path data-name="Colombia" d="M580 390L615 385 635 400 628 428 605 435 578 420 568 400 572 388z"/>
<path data-name="Peru" d="M568 450L605 445 625 460 618 495 592 505 562 490 550 465 555 452z"/>
<path data-name="Bolivia" d="M620 490L655 485 672 502 665 530 640 538 612 522 605 498 612 492z"/>
<path data-name="Venezuela" d="M610 365L648 360 668 373 662 400 637 408 608 394 598 372 602 366z"/>
<path data-name="Chile" d="M612 550L635 545 648 560 640 600 620 620 598 600 598 565 608 552z"/>
<path data-name="Angola" d="M1058 510L1095 505 1118 520 1112 552 1088 560 1060 545 1048 522 1052 512z"/>
<path data-name="Mozambique" d="M1145 540L1180 535 1198 550 1192 585 1165 595 1138 580 1128 555 1135 542z"/>
<path data-name="Tanzania" d="M1145 475L1180 470 1200 485 1193 515 1168 522 1140 508 1130 483 1135 477z"/>
<path data-name="Kenya" d="M1178 435L1210 430 1228 445 1222 472 1197 478 1170 462 1162 440 1168 436z"/>
<path data-name="Somalia" d="M1215 408L1250 403 1268 418 1260 448 1235 455 1208 438 1200 415 1208 410z"/>
<path data-name="Madagascar" d="M1198 555L1220 550 1235 565 1228 600 1205 612 1180 598 1172 568 1178 556z"/>
<path data-name="Sweden" d="M1035 115L1060 108 1075 120 1070 145 1050 153 1030 145 1022 128z"/>
<path data-name="Canada" d="M372.4 191.3L363 189.4 363 187.2 360.1 185 360.4 183.2 356.1 182.1 356.7 178.7 358.2 177.3 362.3 178.6 364.7 179.6 368.8 180.2 369 182.4 369.4 185.3 372.6 187.9z M530 90L570 85 590 95 585 118 560 125 532 112 522 96z M440 60L490 55 520 65 515 88 488 95 458 80 435 68z"/>
<path data-name="Greenland" d="M720 20L790 10 840 20 850 60 820 90 770 95 730 80 710 50z"/>
</svg>`;
  }

  // ── Canvas events ─────────────────────────────────────────────
  function bindCanvasEvents() {
    const canvasEl = document.getElementById('globe-3d');
    const wrapEl = document.getElementById('gm-canvas-wrap');
    if (!canvasEl || !wrapEl) return;

    wrapEl.addEventListener('touchstart', () => { isTouchScreen = true; });
    wrapEl.addEventListener('mousemove', e => {
      if (!pointer) return;
      pointer.x = (e.clientX - wrapEl.getBoundingClientRect().left) / wrapEl.offsetWidth * 2 - 1;
      pointer.y = -((e.clientY - wrapEl.getBoundingClientRect().top) / wrapEl.offsetHeight) * 2 + 1;
    });
    wrapEl.addEventListener('click', e => {
      if (!pointer) return;
      pointer.x = (e.clientX - wrapEl.getBoundingClientRect().left) / wrapEl.offsetWidth * 2 - 1;
      pointer.y = -((e.clientY - wrapEl.getBoundingClientRect().top) / wrapEl.offsetHeight) * 2 + 1;
    });
    window.addEventListener('resize', updateSize);
  }

  // ── Init ──────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    createTrigger();
    window.addEventListener('supabase-config-ready', () => {
      loadWorldState();
      updateTriggerTheme();
    });
    if (window.sb) loadWorldState();
  });

})();
