// currentnews-globe-enhanced.js — Interactive rotating Earth with full survivor tracking
// Features: Real-time users, Ghuul sightings, signal coverage, Obsedia rain, tooltips, timeline
// NOW: Reads world state from Supabase (controlled via admin panel)

(function() {
  let globeCanvas, ctx, rotationAngle = 0, animFrame;
  let isOpen = false;
  let hoveredLocation = null;
  let timelineDay = 180;
  let obsediaRainDrops = [];
  let ghuulSightings = [];
  let activeUsers = [];
  let newsFeeds = [];

  // ── Load world state from Supabase ─────────────────────────
  let WORLD = {
    day: 180,
    infection: 64,
    ghuuls: 173,
    immune: 8.28,
    obsedia: false,
    fog: false,
    migration: false,
    chilling: false,
  };

  async function loadWorldStateForGlobe() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('world_state').select('*').single();
      if (data) {
        WORLD = {
          day:       data.day       || 180,
          infection: data.infection || 64,
          ghuuls:    data.ghuuls    || 173,
          immune:    data.immune    || 8.28,
          obsedia:   data.obsedia   || false,
          fog:       data.fog       || false,
          migration: data.migration || false,
          chilling:  data.chilling  || false,
        };
        timelineDay = WORLD.day;
        updateGlobeStats();
      }
    } catch(e) { /* silent */ }
  }

  async function loadGhuulsForGlobe() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('ghuul_sightings')
        .select('*').order('created_at', { ascending: false }).limit(20);
      if (data && data.length) {
        ghuulSightings = data.map(g => ({
          lat: parseFloat(g.lat),
          lon: parseFloat(g.lon),
          time: new Date(g.created_at).getTime(),
          intensity: parseFloat(g.intensity) || 0.8,
          variant: g.variant || 'Standard',
        }));
      }
    } catch(e) { /* silent */ }
  }

  async function loadLocationsForGlobe() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('locations').select('*');
      if (data && data.length) {
        const mapped = data.map(l => ({
          lat: parseFloat(l.lat),
          lon: parseFloat(l.lon),
          name: l.name,
          type: l.type || 'survivor',
          char: l.description || '',
          day: 0,
        }));
        LOCATIONS.splice(0, LOCATIONS.length, ...HARDCODED_LOCATIONS, ...mapped);
      }
    } catch(e) { /* silent */ }
  }

  async function loadBroadcastsForGlobe() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('broadcasts')
        .select('*').order('created_at', { ascending: false }).limit(8);
      if (data && data.length) {
        newsFeeds = data.map(b => ({
          text: b.msg || b.message || '',
          timestamp: new Date(b.created_at).getTime(),
          priority: b.priority || 'normal',
        }));
        populateSidebar();
      }
    } catch(e) { /* silent */ }
  }

  function updateGlobeStats() {
    const el = (id) => document.getElementById(id);
    if (el('globe-ghuul-count')) el('globe-ghuul-count').textContent = WORLD.ghuuls;
    if (el('timeline-day'))      el('timeline-day').textContent      = WORLD.day;
    const slider = el('timeline-slider');
    if (slider) { slider.max = WORLD.day; slider.value = WORLD.day; }
    populateSidebar();
  }

  // ── Subscribe to real-time world state changes ────────────
  function subscribeGlobeToAdmin() {
    try {
      if (!window.sb) return;
      window.sb.channel('globe-world-state')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'world_state' }, () => {
          loadWorldStateForGlobe();
          loadGhuulsForGlobe();
          loadBroadcastsForGlobe();
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ghuul_sightings' }, () => {
          loadGhuulsForGlobe().then(populateSidebar);
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'broadcasts' }, () => {
          loadBroadcastsForGlobe();
        })
        .subscribe();
    } catch(e) { /* silent */ }
  }

  // Hardcoded fallback locations
  const HARDCODED_LOCATIONS = [
    { lat: 23.8103, lon: 90.4125, name: 'Dhaka, Bangladesh', type: 'survivor', char: 'Som25, Suhana, Tariq', day: 0 },
    { lat: 35.6762, lon: 139.6503, name: 'Tokyo, Japan', type: 'survivor', char: 'Yuki.12', day: 15 },
    { lat: 40.7128, lon: -74.0060, name: 'New York, USA', type: 'survivor', char: 'Add1s0n17, J07nHe77ere', day: 45 },
    { lat: 24.8607, lon: 67.0011, name: 'Karachi, Pakistan', type: 'survivor', char: 'itsIsmael', day: 8 },
    { lat: 64.1466, lon: -21.9426, name: 'Reykjavik, Iceland', type: 'survivor', char: 'novafloria11', day: 90 },
    { lat: 6.9271, lon: 79.8612, name: 'Colombo, Sri Lanka', type: 'survivor', char: 'ranirani7', day: 12 },
    { lat: 41.0082, lon: 28.9784, name: 'Istanbul, Turkey', type: 'survivor', char: 'sakia23', day: 30 },
    { lat: 59.3293, lon: 18.0686, name: 'Stockholm, Sweden', type: 'wncore', char: 'Lars_09 (WNCORE)', day: 60 },
    { lat: 64.2008, lon: -149.4937, name: 'Alaska, USA', type: 'wncore', char: 'Zahara.18 (Gov HQ)', day: 50 },
    { lat: 3.1390, lon: 101.6869, name: 'Kuala Lumpur, Malaysia', type: 'wncore', char: 'Ji-Woo.04 (White Flag)', day: 70 },
    { lat: 53.3498, lon: -6.2603, name: 'Dublin, Ireland', type: 'survivor', char: 'Finn_22', day: 55 },
    { lat: 52.5200, lon: 13.4050, name: 'Berlin, Germany', type: 'fog', char: 'Ingrid.05 (Fog Zone)', day: 40 },
    { lat: 6.5244, lon: 3.3792, name: 'Lagos, Nigeria', type: 'survivor', char: 'Amara_21', day: 25 },
    { lat: 19.0760, lon: 72.8777, name: 'Mumbai, India', type: 'survivor', char: 'Arjun_17', day: 10 },
    { lat: 55.7558, lon: 37.6173, name: 'Moscow, Russia', type: 'survivor', char: 'Dmitri_15', day: 35 },
    { lat: -90, lon: 0, name: 'Antarctica', type: 'hostile', char: 'Blood Pact HQ', day: 120 },
  ];

  let LOCATIONS = [...HARDCODED_LOCATIONS];

  const INFECTION_DATA = [
    { region: 'Global',   zombies: () => WORLD.infection + '%', infected: '26%', immune: () => WORLD.immune.toFixed(2) + '%', ghuuls: () => WORLD.ghuuls },
    { region: 'Asia',     zombies: '68%', infected: '24%', immune: '7.1%',  ghuuls: () => Math.floor(WORLD.ghuuls * 0.47) },
    { region: 'Europe',   zombies: '61%', infected: '28%', immune: '9.4%',  ghuuls: () => Math.floor(WORLD.ghuuls * 0.26) },
    { region: 'Americas', zombies: '59%', infected: '29%', immune: '10.2%', ghuuls: () => Math.floor(WORLD.ghuuls * 0.18) },
    { region: 'Africa',   zombies: '71%', infected: '22%', immune: '6.5%',  ghuuls: () => Math.floor(WORLD.ghuuls * 0.09) },
  ];

  const SIGNAL_ZONES = [
    { lat: 59.3293, lon: 18.0686, strength: 0.9, radius: 800 },
    { lat: 64.2008, lon: -149.4937, strength: 0.95, radius: 1200 },
    { lat: 3.1390, lon: 101.6869, strength: 0.7, radius: 600 },
    { lat: 23.8103, lon: 90.4125, strength: 0.4, radius: 400 },
  ];

  function simulateActiveUsers() {
    activeUsers = [
      { lat: 23.8103, lon: 90.4125, username: 'Som25', status: 'online', lastSeen: Date.now() },
      { lat: 35.6762, lon: 139.6503, username: 'Yuki.12', status: 'online', lastSeen: Date.now() },
      { lat: 40.7128, lon: -74.0060, username: 'Add1s0n17', status: 'typing', lastSeen: Date.now() },
    ];
  }

  function initObsediaRain() {
    obsediaRainDrops = [];
    if (!WORLD.obsedia) return;
    [[27.7172, 85.3240], [23.8103, 90.4125]].forEach(([lat, lon]) => {
      for (let i = 0; i < 20; i++) {
        obsediaRainDrops.push({
          lat: lat + (Math.random() - 0.5) * 10,
          lon: lon + (Math.random() - 0.5) * 10,
          speed: 0.5 + Math.random() * 0.5,
          opacity: 0.3 + Math.random() * 0.4,
          length: 5 + Math.random() * 10,
        });
      }
    });
  }

  function createGlobeUI() {
    const trigger = document.createElement('div');
    trigger.id = 'globe-trigger';
    trigger.innerHTML = '<div class="globe-mini"></div><div class="globe-label">GLOBAL STATUS</div>';
    trigger.onclick = openGlobe;
    document.body.appendChild(trigger);

    const modal = document.createElement('div');
    modal.id = 'globe-modal';
    modal.innerHTML = `
      <div class="globe-shell">
        <div class="globe-header">
          <span class="globe-title">🌍 GLOBAL SURVIVOR NETWORK — DAY <span id="globe-day-title">${WORLD.day}</span></span>
          <div style="display:flex;gap:8px;align-items:center;">
            <button onclick="refreshGlobeData()" style="background:transparent;border:1px solid #330000;color:#550000;font-family:'Space Mono',monospace;font-size:0.36rem;padding:4px 8px;cursor:pointer;letter-spacing:1px;" onmouseover="this.style.color='#cc0000'" onmouseout="this.style.color='#550000'">🔄 SYNC</button>
            <button class="globe-close" onclick="closeGlobe()">✕</button>
          </div>
        </div>
        <div class="globe-body">
          <div class="globe-canvas-container">
            <canvas id="globe-canvas" width="500" height="500"></canvas>
            <div class="globe-info-overlay">
              <div class="globe-stat">DAY: <span id="globe-stat-day">${WORLD.day}</span></div>
              <div class="globe-stat">INFECTION: <span id="globe-stat-infection">${WORLD.infection}%</span></div>
              <div class="globe-stat">IMMUNE: <span id="globe-stat-immune">${WORLD.immune}%</span></div>
              <div class="globe-stat">GHUULS: <span id="globe-ghuul-count">${WORLD.ghuuls}</span></div>
              <div class="globe-stat">88.7 FM: <span id="globe-signal-status">ACTIVE</span></div>
              <div class="globe-stat">OBSEDIA RAIN: <span id="globe-obsedia-status">${WORLD.obsedia ? '🔴 ACTIVE' : '⬜ CLEAR'}</span></div>
              <div class="globe-stat">FOG MEDUSA: <span id="globe-fog-status">${WORLD.fog ? '🟡 SPREADING' : '⬜ CONTAINED'}</span></div>
            </div>
            <div class="globe-timeline">
              <div class="timeline-label">OUTBREAK DAY: <span id="timeline-day">${WORLD.day}</span></div>
              <input type="range" id="timeline-slider" min="0" max="${WORLD.day}" value="${WORLD.day}" step="1">
              <div class="timeline-marks">
                <span>DAY 0<br>Nepal</span>
                <span>DAY 45<br>Asia</span>
                <span>DAY 90<br>Europe</span>
                <span>DAY ${WORLD.day}<br>Current</span>
              </div>
            </div>
            <div id="globe-tooltip" class="globe-tooltip"></div>
          </div>
          <div class="globe-sidebar">
            <div class="globe-section">
              <div class="globe-section-title">⚡ BROADCASTS</div>
              <div id="globe-news-list"></div>
            </div>
            <div class="globe-section">
              <div class="globe-section-title">📊 INFECTION RATES</div>
              <div id="globe-infection-list"></div>
            </div>
            <div class="globe-section">
              <div class="globe-section-title">👁 GHUUL SIGHTINGS</div>
              <div id="globe-ghuul-list"></div>
            </div>
            <div class="globe-section">
              <div class="globe-section-title">📍 SURVIVOR LOCATIONS</div>
              <div id="globe-survivor-list"></div>
            </div>
            <div class="globe-section">
              <div class="globe-section-title">🌍 WORLD ANOMALIES</div>
              <div id="globe-anomalies-list"></div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    injectGlobeStyles();
    setupEventListeners();
  }

  async function refreshGlobeData() {
    await loadWorldStateForGlobe();
    await loadGhuulsForGlobe();
    await loadBroadcastsForGlobe();
    await loadLocationsForGlobe();
    initObsediaRain();
    populateSidebar();
    updateGlobeOverlayStats();
  }

  function updateGlobeOverlayStats() {
    const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    s('globe-day-title',     WORLD.day);
    s('globe-stat-day',      WORLD.day);
    s('globe-stat-infection', WORLD.infection + '%');
    s('globe-stat-immune',    WORLD.immune.toFixed(2) + '%');
    s('globe-ghuul-count',    WORLD.ghuuls);
    s('globe-obsedia-status', WORLD.obsedia ? '🔴 ACTIVE' : '⬜ CLEAR');
    s('globe-fog-status',     WORLD.fog ? '🟡 SPREADING' : '⬜ CONTAINED');
    s('timeline-day',         WORLD.day);
    const slider = document.getElementById('timeline-slider');
    if (slider) { slider.max = WORLD.day; slider.value = timelineDay; }
  }

  function setupEventListeners() {
    const slider = document.getElementById('timeline-slider');
    if (slider) {
      slider.addEventListener('input', e => {
        timelineDay = parseInt(e.target.value);
        document.getElementById('timeline-day').textContent = timelineDay;
        populateSidebar();
      });
    }
    const canvas = document.getElementById('globe-canvas');
    if (canvas) {
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mouseleave', () => { hoveredLocation = null; hideTooltip(); });
    }
  }

  function handleMouseMove(e) {
    const canvas = document.getElementById('globe-canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const W = canvas.width, H = canvas.height;
    const radius = Math.min(W, H) * 0.38;
    let closestLoc = null, minDist = 20;
    LOCATIONS.forEach(loc => {
      if (loc.lat === null || loc.day > timelineDay) return;
      const coords = project3D(loc.lat, loc.lon + rotationAngle, radius, W/2, H/2);
      if (coords.visible) {
        const dist = Math.sqrt((coords.x - mouseX)**2 + (coords.y - mouseY)**2);
        if (dist < minDist) { minDist = dist; closestLoc = loc; }
      }
    });
    if (closestLoc) { hoveredLocation = closestLoc; showTooltip(e.clientX, e.clientY, closestLoc); }
    else { hoveredLocation = null; hideTooltip(); }
  }

  function showTooltip(x, y, loc) {
    const tooltip = document.getElementById('globe-tooltip');
    if (!tooltip) return;
    const localInfection = 50 + Math.floor(Math.random() * 40);
    tooltip.innerHTML = `
      <div class="tooltip-title">${loc.name}</div>
      <div class="tooltip-chars">${loc.char}</div>
      <div class="tooltip-data">
        <div>Type: ${loc.type.toUpperCase()}</div>
        <div>Local Infection est: ${localInfection}%</div>
        ${loc.type === 'fog' ? '<div style="color:#ffcc00;">⚠ FOG OF MEDUSA ZONE</div>' : ''}
        ${loc.type === 'hostile' ? '<div style="color:#ff0000;">⚠ HOSTILE — DO NOT APPROACH</div>' : ''}
      </div>
    `;
    tooltip.style.display = 'block';
    tooltip.style.left = x + 15 + 'px';
    tooltip.style.top = y + 15 + 'px';
  }

  function hideTooltip() {
    const t = document.getElementById('globe-tooltip');
    if (t) t.style.display = 'none';
  }

  function injectGlobeStyles() {
    const style = document.createElement('style');
    style.textContent = `
      #globe-trigger { position:fixed;top:82px;left:50%;transform:translateX(-50%);z-index:150;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;transition:0.2s; }
      #globe-trigger:hover { transform:translateX(-50%) scale(1.05); }
      .globe-mini { width:32px;height:32px;background:radial-gradient(circle at 30% 30%,#cc0000,#440000);border-radius:50%;border:2px solid #660000;box-shadow:0 0 12px rgba(200,0,0,0.4),inset 0 0 8px rgba(0,0,0,0.6);animation:globePulse 3s ease-in-out infinite; }
      @keyframes globePulse { 0%,100%{box-shadow:0 0 12px rgba(200,0,0,0.4)}50%{box-shadow:0 0 20px rgba(255,0,0,0.6)} }
      .globe-label { font-size:0.3rem;color:#660000;letter-spacing:2px;font-family:'Space Mono',monospace; }
      #globe-modal { display:none;position:fixed;inset:0;z-index:9200;background:rgba(0,0,0,0.96);align-items:center;justify-content:center;padding:20px;font-family:'Space Mono',monospace; }
      #globe-modal.open { display:flex; }
      .globe-shell { width:min(1100px,96vw);max-height:90dvh;background:#030000;border:2px solid #330000;border-top:3px solid #cc0000;display:flex;flex-direction:column;overflow:hidden; }
      .globe-header { display:flex;justify-content:space-between;align-items:center;padding:10px 16px;background:#080000;border-bottom:1px solid #1a0000; }
      .globe-title { font-size:0.48rem;color:#cc0000;letter-spacing:2px; }
      .globe-close { background:transparent;border:1px solid #330000;color:#550000;font-size:0.5rem;padding:5px 12px;cursor:pointer;transition:0.15s;font-family:'Space Mono',monospace; }
      .globe-close:hover { border-color:#cc0000;color:#cc0000; }
      .globe-body { display:flex;flex:1;overflow:hidden; }
      .globe-canvas-container { flex:1;position:relative;display:flex;align-items:center;justify-content:center;background:#000;min-height:500px; }
      #globe-canvas { max-width:100%;max-height:100%;cursor:crosshair; }
      .globe-info-overlay { position:absolute;top:12px;left:12px;background:rgba(0,0,0,0.85);border:1px solid #330000;padding:8px 12px;display:flex;flex-direction:column;gap:4px; }
      .globe-stat { font-size:0.36rem;color:#660000;letter-spacing:1px; }
      .globe-stat span { color:#cc0000;font-weight:bold; }
      .globe-timeline { position:absolute;bottom:12px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.9);border:1px solid #330000;padding:12px 20px;width:90%;max-width:600px; }
      .timeline-label { font-size:0.4rem;color:#cc0000;letter-spacing:2px;margin-bottom:8px;text-align:center; }
      #timeline-slider { width:100%;height:6px;background:#1a0000;border-radius:3px;outline:none;-webkit-appearance:none;margin-bottom:8px; }
      #timeline-slider::-webkit-slider-thumb { -webkit-appearance:none;width:16px;height:16px;background:#cc0000;border-radius:50%;cursor:pointer;box-shadow:0 0 8px rgba(200,0,0,0.8); }
      .timeline-marks { display:flex;justify-content:space-between;font-size:0.28rem;color:#553333;line-height:1.3; }
      .globe-tooltip { position:fixed;display:none;background:rgba(0,0,0,0.95);border:2px solid #cc0000;padding:10px 14px;pointer-events:none;z-index:9999;max-width:280px; }
      .tooltip-title { font-size:0.42rem;color:#cc0000;font-weight:bold;margin-bottom:4px; }
      .tooltip-chars { font-size:0.34rem;color:#880000;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #330000; }
      .tooltip-data { font-size:0.32rem;color:#666666;line-height:1.6; }
      .globe-sidebar { width:300px;background:#040000;border-left:1px solid #1a0000;overflow-y:auto;display:flex;flex-direction:column;gap:12px;padding:12px;scrollbar-width:thin;scrollbar-color:#330000 transparent; }
      .globe-section { background:#060000;border:1px solid #1a0000;border-left:2px solid #440000;padding:10px; }
      .globe-section-title { font-size:0.38rem;color:#cc0000;letter-spacing:2px;margin-bottom:8px;border-bottom:1px solid #1a0000;padding-bottom:5px; }
      .news-item { padding:6px 0;border-bottom:1px solid rgba(50,0,0,0.3);position:relative;padding-left:16px; }
      .news-item::before { content:'';position:absolute;left:0;top:8px;width:6px;height:6px;border-radius:50%;background:#ff6600;animation:newsFlash 0.8s ease-in-out infinite; }
      .news-item.urgent::before { background:#ff0000;animation:urgentFlash 0.5s ease-in-out infinite; }
      @keyframes newsFlash { 0%,100%{opacity:1}50%{opacity:0.4} }
      @keyframes urgentFlash { 0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.6;transform:scale(1.2)} }
      .news-headline { font-size:0.34rem;color:#ff6600;margin-bottom:2px;line-height:1.4; }
      .news-item.urgent .news-headline { color:#ff0000;font-weight:bold; }
      .news-time { font-size:0.28rem;color:#553333; }
      .infection-item { padding:6px 0;border-bottom:1px solid rgba(50,0,0,0.3); }
      .infection-region { font-size:0.36rem;color:#880000;font-weight:bold;margin-bottom:3px; }
      .infection-data { font-size:0.32rem;color:#553333;line-height:1.5; }
      .ghuul-item { padding:6px 0;border-bottom:1px solid rgba(50,0,0,0.3);position:relative;padding-left:16px; }
      .ghuul-item::before { content:'';position:absolute;left:0;top:10px;width:8px;height:8px;border-radius:50%;background:#ffffff;box-shadow:0 0 8px rgba(255,255,255,0.9);animation:ghuulPulse 1s ease-in-out infinite; }
      @keyframes ghuulPulse { 0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.3);opacity:0.6} }
      .ghuul-location { font-size:0.36rem;color:#cccccc;margin-bottom:2px; }
      .ghuul-time { font-size:0.3rem;color:#666666; }
      .survivor-item { padding:6px 0;border-bottom:1px solid rgba(50,0,0,0.3);position:relative;padding-left:16px; }
      .survivor-item::before { content:'';position:absolute;left:0;top:10px;width:8px;height:8px;border-radius:50%;background:#cc0000;box-shadow:0 0 6px rgba(200,0,0,0.8);animation:dotBlink 2s ease-in-out infinite; }
      .survivor-item.wncore::before { background:#00cc44;box-shadow:0 0 6px rgba(0,200,70,0.8); }
      .survivor-item.fog::before { background:#ffcc00;box-shadow:0 0 6px rgba(255,200,0,0.8); }
      .survivor-item.hostile::before { background:#ff0000;box-shadow:0 0 8px rgba(255,0,0,1);animation:none; }
      @keyframes dotBlink { 0%,100%{opacity:1}50%{opacity:0.3} }
      .survivor-location { font-size:0.36rem;color:#880000;margin-bottom:2px; }
      .survivor-char { font-size:0.3rem;color:#553333; }
      .anomaly-item { padding:5px 0;font-size:0.34rem;display:flex;align-items:center;gap:8px;border-bottom:1px solid rgba(50,0,0,0.2); }
      .anomaly-dot { width:8px;height:8px;border-radius:50%;flex-shrink:0; }
      @media(max-width:768px) { .globe-body{flex-direction:column;} .globe-sidebar{width:100%;border-left:none;border-top:1px solid #1a0000;max-height:250px;} .globe-canvas-container{min-height:350px;} }
    `;
    document.head.appendChild(style);
  }

  function drawGlobe() {
    if (!globeCanvas || !ctx) return;
    const W = globeCanvas.width, H = globeCanvas.height;
    const cx = W/2, cy = H/2;
    const radius = Math.min(W,H)*0.38;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
    for (let i=0;i<100;i++) {
      ctx.fillStyle=`rgba(255,255,255,${0.2+Math.random()*0.6})`;
      ctx.fillRect((i*67+rotationAngle*2)%W,(i*103)%H,1,1);
    }
    const earthGrad = ctx.createRadialGradient(cx-radius*0.3,cy-radius*0.3,radius*0.1,cx,cy,radius);
    earthGrad.addColorStop(0,'rgba(80,0,0,0.9)');
    earthGrad.addColorStop(0.5,'rgba(40,0,0,0.95)');
    earthGrad.addColorStop(1,'rgba(10,0,0,1)');
    ctx.beginPath(); ctx.arc(cx,cy,radius,0,Math.PI*2); ctx.fillStyle=earthGrad; ctx.fill();
    ctx.strokeStyle='rgba(100,0,0,0.25)'; ctx.lineWidth=0.5;
    for (let i=-90;i<=90;i+=30) {
      ctx.beginPath();
      for (let lon=-180;lon<=180;lon+=5) {
        const c = project3D(i,lon+rotationAngle,radius,cx,cy);
        if (c.visible) { if(lon===-180) ctx.moveTo(c.x,c.y); else ctx.lineTo(c.x,c.y); }
      }
      ctx.stroke();
    }
    for (let lon=-180;lon<=180;lon+=30) {
      ctx.beginPath();
      for (let lat=-90;lat<=90;lat+=5) {
        const c = project3D(lat,lon+rotationAngle,radius,cx,cy);
        if (c.visible) { if(lat===-90) ctx.moveTo(c.x,c.y); else ctx.lineTo(c.x,c.y); }
      }
      ctx.stroke();
    }
    // Signal zones
    const sp = Math.sin(Date.now()*0.003)*0.5+0.5;
    SIGNAL_ZONES.forEach(z=>{
      const c=project3D(z.lat,z.lon+rotationAngle,radius,cx,cy);
      if(!c.visible) return;
      for(let i=1;i<=3;i++){
        ctx.strokeStyle=`rgba(0,200,70,${z.strength*0.3/i})`;
        ctx.lineWidth=2;
        ctx.beginPath();
        ctx.arc(c.x,c.y,(z.radius/15)*i*(0.7+sp*0.3),0,Math.PI*2);
        ctx.stroke();
      }
    });
    // Infection zones
    const pulse=Math.sin(Date.now()*0.002)*0.5+0.5;
    const infRate = WORLD.infection / 100;
    [[30,80,60*infRate],[50,10,45*infRate],[-20,-60,50*infRate],[10,110,55*infRate]].forEach(([lat,lon,size])=>{
      const c=project3D(lat,lon+rotationAngle,radius,cx,cy);
      if(!c.visible) return;
      const g=ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,size*pulse);
      g.addColorStop(0,'rgba(200,0,0,0.4)'); g.addColorStop(1,'rgba(200,0,0,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(c.x,c.y,size*pulse,0,Math.PI*2); ctx.fill();
    });
    // Fog zone (Germany) if active
    if (WORLD.fog) {
      const c=project3D(52.5,13.4+rotationAngle,radius,cx,cy);
      if(c.visible){
        const g=ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,30);
        g.addColorStop(0,'rgba(200,200,0,0.5)'); g.addColorStop(1,'rgba(150,150,0,0)');
        ctx.fillStyle=g; ctx.beginPath(); ctx.arc(c.x,c.y,30,0,Math.PI*2); ctx.fill();
      }
    }
    // Obsedia rain
    obsediaRainDrops.forEach(drop=>{
      const c=project3D(drop.lat,drop.lon+rotationAngle,radius,cx,cy);
      if(!c.visible) return;
      ctx.strokeStyle=`rgba(10,10,10,${drop.opacity})`;
      ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.moveTo(c.x,c.y); ctx.lineTo(c.x,c.y+drop.length); ctx.stroke();
      drop.lat-=drop.speed*0.3;
      if(drop.lat<-90) drop.lat=90;
    });
    // Ghuul sightings
    const now=Date.now();
    ghuulSightings.forEach(s=>{
      const age=now-s.time;
      const c=project3D(s.lat,s.lon+rotationAngle,radius,cx,cy);
      if(!c.visible) return;
      const opacity=Math.max(0.3, 1-(age/600000));
      const pulseSize=4+Math.sin(now*0.01)*2;
      ctx.shadowColor='rgba(255,255,255,0.8)'; ctx.shadowBlur=10;
      ctx.fillStyle=`rgba(255,255,255,${opacity*s.intensity})`;
      ctx.beginPath(); ctx.arc(c.x,c.y,pulseSize,0,Math.PI*2); ctx.fill();
      ctx.shadowBlur=0;
    });
    // Survivor locations
    LOCATIONS.forEach(loc=>{
      if(loc.lat===null||loc.day>timelineDay) return;
      const c=project3D(loc.lat,loc.lon+rotationAngle,radius,cx,cy);
      if(!c.visible) return;
      let color='#cc0000', size=4;
      if(loc.type==='wncore') color='#00cc44';
      else if(loc.type==='fog') color='#ffcc00';
      else if(loc.type==='hostile') color='#ff0000';
      if(hoveredLocation===loc){ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(c.x,c.y,12,0,Math.PI*2);ctx.stroke();}
      ctx.fillStyle=color; ctx.shadowColor=color; ctx.shadowBlur=8;
      ctx.beginPath(); ctx.arc(c.x,c.y,size,0,Math.PI*2); ctx.fill();
      ctx.shadowBlur=0;
      if(loc.type==='wncore'&&Math.sin(Date.now()*0.005)>0){
        ctx.strokeStyle=color; ctx.lineWidth=1.5;
        ctx.beginPath(); ctx.arc(c.x,c.y,8,0,Math.PI*2); ctx.stroke();
      }
    });
    // Atmosphere
    const atm=ctx.createRadialGradient(cx,cy,radius*0.95,cx,cy,radius*1.15);
    atm.addColorStop(0,'rgba(200,0,0,0)'); atm.addColorStop(1,'rgba(200,0,0,0.15)');
    ctx.fillStyle=atm; ctx.beginPath(); ctx.arc(cx,cy,radius*1.15,0,Math.PI*2); ctx.fill();
    rotationAngle+=0.3; if(rotationAngle>=360) rotationAngle=0;
    animFrame=requestAnimationFrame(drawGlobe);
  }

  function project3D(lat,lon,radius,cx,cy) {
    const latRad=lat*Math.PI/180, lonRad=lon*Math.PI/180;
    const x=radius*Math.cos(latRad)*Math.sin(lonRad);
    const y=radius*Math.sin(latRad);
    const z=radius*Math.cos(latRad)*Math.cos(lonRad);
    return { x:cx+x, y:cy-y, visible:z>0 };
  }

  function populateSidebar() {
    // Broadcasts/News
    const newsList = document.getElementById('globe-news-list');
    if (newsList) {
      if (newsFeeds.length) {
        newsList.innerHTML = newsFeeds.map(news => {
          const minutesAgo = Math.floor((Date.now()-news.timestamp)/60000);
          return `<div class="news-item ${news.priority==='urgent'?'urgent':''}">
            <div class="news-headline">${news.text}</div>
            <div class="news-time">${minutesAgo===0?'Just now':minutesAgo+'m ago'}</div>
          </div>`;
        }).join('');
      } else {
        newsList.innerHTML = '<div style="color:#553333;font-size:0.32rem;padding:8px 0;">No broadcasts. Send one from Admin → Globe → Broadcasts.</div>';
      }
    }
    // Infection
    const infList = document.getElementById('globe-infection-list');
    if (infList) {
      infList.innerHTML = INFECTION_DATA.map(d => `
        <div class="infection-item">
          <div class="infection-region">${d.region}</div>
          <div class="infection-data">
            Zombies: ${typeof d.zombies==='function'?d.zombies():d.zombies} | Infected: ${d.infected}<br>
            Immune: ${typeof d.immune==='function'?d.immune():d.immune} | Ghuuls: ${typeof d.ghuuls==='function'?d.ghuuls():d.ghuuls}
          </div>
        </div>`).join('');
    }
    // Ghuuls
    const ghuulList = document.getElementById('globe-ghuul-list');
    if (ghuulList) {
      const now = Date.now();
      if (ghuulSightings.length) {
        ghuulList.innerHTML = ghuulSightings.slice(0,8).map(s => {
          const ago = Math.floor((now-s.time)/60000);
          const locName = LOCATIONS.find(l=>l.lat&&Math.abs(l.lat-s.lat)<5&&Math.abs(l.lon-s.lon)<5)?.name||'Unknown';
          return `<div class="ghuul-item">
            <div class="ghuul-location">${s.variant} — ${locName}</div>
            <div class="ghuul-time">${ago<60?ago+'m ago':Math.floor(ago/60)+'h ago'} · Intensity: ${Math.round(s.intensity*100)}%</div>
          </div>`;
        }).join('');
      } else {
        ghuulList.innerHTML = `<div style="color:#553333;font-size:0.32rem;padding:8px 0;">No sightings logged. Spawn via Admin → Globe → Ghuul Sightings.</div>`;
      }
    }
    // Survivors
    const survList = document.getElementById('globe-survivor-list');
    if (survList) {
      const visible = LOCATIONS.filter(l=>l.lat!==null&&l.day<=timelineDay);
      survList.innerHTML = visible.map(loc=>`
        <div class="survivor-item ${loc.type}">
          <div class="survivor-location">${loc.name}</div>
          <div class="survivor-char">${loc.char}</div>
        </div>`).join('');
    }
    // Anomalies
    const anomList = document.getElementById('globe-anomalies-list');
    if (anomList) {
      const anomalies = [
        { name:'Obsedia Rain',    active:WORLD.obsedia, color:WORLD.obsedia?'#cc0000':'#333' },
        { name:'Fog of Medusa',   active:WORLD.fog,     color:WORLD.fog?'#ffcc00':'#333' },
        { name:'Great Migration', active:WORLD.migration,color:WORLD.migration?'#88cc44':'#333' },
        { name:'Global Chilling', active:WORLD.chilling, color:WORLD.chilling?'#4488ff':'#333' },
      ];
      anomList.innerHTML = anomalies.map(a=>`
        <div class="anomaly-item">
          <div class="anomaly-dot" style="background:${a.color};box-shadow:${a.active?'0 0 6px '+a.color:'none'};"></div>
          <span style="color:${a.active?a.color:'#333'};">${a.name}: ${a.active?'ACTIVE':'INACTIVE'}</span>
        </div>`).join('');
    }
  }

  window.openGlobe = async function() {
    const modal = document.getElementById('globe-modal');
    if (!modal) return;
    modal.classList.add('open');
    isOpen = true;
    globeCanvas = document.getElementById('globe-canvas');
    ctx = globeCanvas?.getContext('2d');
    // Load fresh data from Supabase
    await refreshGlobeData();
    simulateActiveUsers();
    initObsediaRain();
    if (globeCanvas && ctx) drawGlobe();
    subscribeGlobeToAdmin();
  };

  window.closeGlobe = function() {
    const modal = document.getElementById('globe-modal');
    if (modal) modal.classList.remove('open');
    isOpen = false;
    if (animFrame) cancelAnimationFrame(animFrame);
  };

  window.refreshGlobeData = refreshGlobeData;

  document.addEventListener('DOMContentLoaded', () => {
    createGlobeUI();
    // Load world state for badge/trigger display
    window.addEventListener('supabase-config-ready', () => {
      loadWorldStateForGlobe();
    });
    if (window.sb) loadWorldStateForGlobe();
  });

})();
