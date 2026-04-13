// currentnews-globe-enhanced.js — Interactive rotating Earth with full survivor tracking
// NOW: Full theme support (1-4) + reads world state from Supabase

(function() {
  let globeCanvas, ctx, rotationAngle = 0, animFrame;
  let isOpen = false;
  let hoveredLocation = null;
  let timelineDay = 199;
  let obsediaRainDrops = [];
  let ghuulSightings = [];
  let activeUsers = [];
  let newsFeeds = [];

  // ── THEME SYSTEM ──────────────────────────────────────────────
  const GLOBE_THEMES = {
    1: {
      bg: '#000000',
      triggerBg: '#050000',
      triggerBorder: '#2a0000',
      triggerBorderTop: '#cc0000',
      miniBg: 'radial-gradient(circle at 30% 30%, #cc0000, #440000)',
      miniBorder: '#660000',
      miniShadow: 'rgba(200,0,0,0.4)',
      labelColor: '#550000',
      modalBg: '#030000',
      modalBorder: '#330000',
      modalBorderTop: '#cc0000',
      headerBg: '#080000',
      headerBorder: '#1a0000',
      titleColor: '#cc0000',
      statColor: '#cc0000',
      sectionTitleColor: '#cc0000',
      sectionBorder: '#1a0000',
      sectionBg: '#060000',
      closeBtn: '#cc0000',
      closeBg: 'transparent',
      closeBorder: '#330000',
      sidebarBg: '#040000',
      sidebarBorder: '#1a0000',
      infoOverlayBg: 'rgba(0,0,0,0.85)',
      infoOverlayBorder: '#330000',
      sliderThumb: '#cc0000',
      sliderTrack: '#1a0000',
      font: "'Space Mono', monospace",
      pulse: 'rgba(255,0,0,0.2)',
      globeGrad: ['rgba(80,0,0,0.9)', 'rgba(40,0,0,0.95)', 'rgba(10,0,0,1)'],
      infectionColor: [200, 0, 0],
      signalColor: [0, 200, 70],
    },
    2: {
      bg: '#f4f1eb',
      triggerBg: '#ece8e0',
      triggerBorder: '#d0ccc4',
      triggerBorderTop: '#c8001e',
      miniBg: 'radial-gradient(circle at 30% 30%, #c8001e, #7d000f)',
      miniBorder: '#c8001e',
      miniShadow: 'rgba(200,0,30,0.4)',
      labelColor: '#7d000f',
      modalBg: '#f4f1eb',
      modalBorder: '#d0ccc4',
      modalBorderTop: '#c8001e',
      headerBg: '#ece8e0',
      headerBorder: '#d0ccc4',
      titleColor: '#c8001e',
      statColor: '#c8001e',
      sectionTitleColor: '#c8001e',
      sectionBorder: '#d0ccc4',
      sectionBg: '#ffffff',
      closeBtn: '#c8001e',
      closeBg: 'transparent',
      closeBorder: '#c8001e',
      sidebarBg: '#f0ece4',
      sidebarBorder: '#d0ccc4',
      infoOverlayBg: 'rgba(255,255,255,0.92)',
      infoOverlayBorder: '#c8001e',
      sliderThumb: '#c8001e',
      sliderTrack: '#d0ccc4',
      font: "'IBM Plex Mono', monospace",
      pulse: 'rgba(200,0,30,0.15)',
      globeGrad: ['rgba(200,180,160,0.8)', 'rgba(180,160,140,0.9)', 'rgba(160,140,120,1)'],
      infectionColor: [200, 0, 30],
      signalColor: [0, 140, 90],
    },
    3: {
      bg: '#1c1410',
      triggerBg: '#231a12',
      triggerBorder: '#4a3020',
      triggerBorderTop: '#c8902a',
      miniBg: 'radial-gradient(circle at 30% 30%, #c8902a, #6b4c2a)',
      miniBorder: '#c8902a',
      miniShadow: 'rgba(200,144,42,0.4)',
      labelColor: '#6b4c2a',
      modalBg: '#1c1410',
      modalBorder: '#4a3020',
      modalBorderTop: '#c8902a',
      headerBg: '#231a12',
      headerBorder: '#3a2010',
      titleColor: '#c8902a',
      statColor: '#c8902a',
      sectionTitleColor: '#c8902a',
      sectionBorder: '#3a2010',
      sectionBg: '#231a12',
      closeBtn: '#c8902a',
      closeBg: 'transparent',
      closeBorder: '#6b4c2a',
      sidebarBg: '#1c1410',
      sidebarBorder: '#3a2010',
      infoOverlayBg: 'rgba(28,20,16,0.92)',
      infoOverlayBorder: '#c8902a',
      sliderThumb: '#c8902a',
      sliderTrack: '#4a3020',
      font: "'IBM Plex Mono', monospace",
      pulse: 'rgba(200,144,42,0.15)',
      globeGrad: ['rgba(100,70,30,0.8)', 'rgba(60,40,15,0.9)', 'rgba(28,20,10,1)'],
      infectionColor: [200, 120, 30],
      signalColor: [150, 200, 80],
    },
    4: {
      bg: '#020408',
      triggerBg: '#050a10',
      triggerBorder: '#0a2030',
      triggerBorderTop: '#00f5ff',
      miniBg: 'radial-gradient(circle at 30% 30%, #00f5ff, #0a4050)',
      miniBorder: '#00f5ff',
      miniShadow: 'rgba(0,245,255,0.5)',
      labelColor: '#0a4050',
      modalBg: '#020408',
      modalBorder: '#0a2030',
      modalBorderTop: '#00f5ff',
      headerBg: '#050a10',
      headerBorder: '#0a2030',
      titleColor: '#00f5ff',
      statColor: '#00f5ff',
      sectionTitleColor: '#00f5ff',
      sectionBorder: '#0a2030',
      sectionBg: '#050a10',
      closeBtn: '#00f5ff',
      closeBg: 'transparent',
      closeBorder: '#00f5ff',
      sidebarBg: '#020408',
      sidebarBorder: '#0a2030',
      infoOverlayBg: 'rgba(2,4,8,0.88)',
      infoOverlayBorder: '#00f5ff',
      sliderThumb: '#00f5ff',
      sliderTrack: '#0a2030',
      font: "'Share Tech Mono', monospace",
      pulse: 'rgba(0,245,255,0.12)',
      globeGrad: ['rgba(0,80,120,0.7)', 'rgba(0,40,70,0.9)', 'rgba(2,4,8,1)'],
      infectionColor: [255, 0, 168],
      signalColor: [0, 245, 255],
    },
  };

  function getTheme() {
    const t = parseInt(document.documentElement.getAttribute('data-theme') || '1');
    return GLOBE_THEMES[t] || GLOBE_THEMES[1];
  }

  function applyThemeToModal() {
    const th = getTheme();
    const modal = document.getElementById('globe-modal');
    if (!modal) return;

    const shell = modal.querySelector('.globe-shell');
    if (shell) {
      shell.style.background = th.modalBg;
      shell.style.borderColor = th.modalBorder;
      shell.style.borderTopColor = th.modalBorderTop;
      shell.style.fontFamily = th.font;
    }

    const header = modal.querySelector('.globe-header');
    if (header) {
      header.style.background = th.headerBg;
      header.style.borderBottomColor = th.headerBorder;
    }

    modal.querySelectorAll('.globe-title, #globe-day-title').forEach(el => {
      el.style.color = th.titleColor;
      el.style.fontFamily = th.font;
    });

    modal.querySelectorAll('.globe-stat span').forEach(el => { el.style.color = th.statColor; });
    modal.querySelectorAll('.globe-stat').forEach(el => { el.style.color = th.labelColor; el.style.fontFamily = th.font; });

    modal.querySelectorAll('.globe-section-title').forEach(el => {
      el.style.color = th.sectionTitleColor;
      el.style.borderBottomColor = th.sectionBorder;
      el.style.fontFamily = th.font;
    });

    modal.querySelectorAll('.globe-section').forEach(el => {
      el.style.background = th.sectionBg;
      el.style.borderColor = th.sectionBorder;
      el.style.borderLeftColor = th.titleColor;
    });

    modal.querySelectorAll('.globe-sidebar').forEach(el => {
      el.style.background = th.sidebarBg;
      el.style.borderLeftColor = th.sectionBorder;
    });

    const closeBtn = modal.querySelector('.globe-close');
    if (closeBtn) {
      closeBtn.style.color = th.closeBtn;
      closeBtn.style.borderColor = th.closeBorder;
    }

    const infoOverlay = modal.querySelector('.globe-info-overlay');
    if (infoOverlay) {
      infoOverlay.style.background = th.infoOverlayBg;
      infoOverlay.style.border = `1px solid ${th.infoOverlayBorder}`;
    }

    const timelineEl = modal.querySelector('.globe-timeline');
    if (timelineEl) {
      timelineEl.style.background = th.infoOverlayBg;
      timelineEl.style.borderColor = th.sectionBorder;
    }

    // Slider
    const slider = modal.querySelector('#timeline-slider');
    if (slider) {
      slider.style.accentColor = th.sliderThumb;
    }

    // Refresh button
    const refreshBtn = modal.querySelector('button[onclick="refreshGlobeData()"]');
    if (refreshBtn) {
      refreshBtn.style.borderColor = th.sectionBorder;
      refreshBtn.style.color = th.labelColor;
    }

    // All text in sidebar items
    modal.querySelectorAll('.news-headline, .ghuul-location, .survivor-location, .infection-region').forEach(el => {
      el.style.color = th.sectionTitleColor;
    });

    modal.querySelectorAll('.news-time, .ghuul-time, .survivor-char, .infection-data').forEach(el => {
      el.style.color = th.labelColor;
    });

    // Entire modal background
    modal.style.background = th.bg === '#f4f1eb' ? 'rgba(244,241,235,0.97)' : 'rgba(0,0,0,0.96)';
  }

  // ── WORLD STATE ──────────────────────────────────────────────
  let WORLD = { day:199, infection:64, ghuuls:173, immune:8.28, obsedia:false, fog:false, migration:false, chilling:false };

  async function loadWorldStateForGlobe() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('world_state').select('*').single();
      if (data) {
        WORLD = { day:data.day||199, infection:data.infection||64, ghuuls:data.ghuuls||173, immune:data.immune||8.28, obsedia:data.obsedia||false, fog:data.fog||false, migration:data.migration||false, chilling:data.chilling||false };
        timelineDay = WORLD.day;
        updateGlobeStats();
      }
    } catch(e) { /* silent */ }
  }

  async function loadGhuulsForGlobe() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('ghuul_sightings').select('*').order('created_at', { ascending: false }).limit(20);
      if (data && data.length) {
        ghuulSightings = data.map(g => ({ lat:parseFloat(g.lat), lon:parseFloat(g.lon), time:new Date(g.created_at).getTime(), intensity:parseFloat(g.intensity)||0.8, variant:g.variant||'Standard' }));
      }
    } catch(e) { /* silent */ }
  }

  async function loadLocationsForGlobe() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('locations').select('*');
      if (data && data.length) {
        const mapped = data.map(l => ({ lat:parseFloat(l.lat), lon:parseFloat(l.lon), name:l.name, type:l.type||'survivor', char:l.description||'', day:0 }));
        LOCATIONS.splice(0, LOCATIONS.length, ...HARDCODED_LOCATIONS, ...mapped);
      }
    } catch(e) { /* silent */ }
  }

  async function loadBroadcastsForGlobe() {
    try {
      if (!window.sb) return;
      const { data } = await window.sb.from('broadcasts').select('*').order('created_at', { ascending: false }).limit(8);
      if (data && data.length) {
        newsFeeds = data.map(b => ({ text:b.msg||b.message||'', timestamp:new Date(b.created_at).getTime(), priority:b.priority||'normal' }));
        populateSidebar();
      }
    } catch(e) { /* silent */ }
  }

  function updateGlobeStats() {
    const s = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    s('globe-ghuul-count', WORLD.ghuuls);
    s('globe-day-title', WORLD.day);
    s('globe-stat-day', WORLD.day);
    s('globe-stat-infection', WORLD.infection + '%');
    s('globe-stat-immune', WORLD.immune.toFixed(2) + '%');
    s('globe-obsedia-status', WORLD.obsedia ? '🔴 ACTIVE' : '⬜ CLEAR');
    s('globe-fog-status', WORLD.fog ? '🟡 SPREADING' : '⬜ CONTAINED');
    s('timeline-day', WORLD.day);
    const slider = document.getElementById('timeline-slider');
    if (slider) { slider.max = WORLD.day; slider.value = WORLD.day; }
    populateSidebar();
  }

  function subscribeGlobeToAdmin() {
    try {
      if (!window.sb) return;
      window.sb.channel('globe-world-state')
        .on('postgres_changes', { event:'UPDATE', schema:'public', table:'world_state' }, () => { loadWorldStateForGlobe(); loadGhuulsForGlobe(); loadBroadcastsForGlobe(); })
        .on('postgres_changes', { event:'INSERT', schema:'public', table:'ghuul_sightings' }, () => { loadGhuulsForGlobe().then(populateSidebar); })
        .on('postgres_changes', { event:'INSERT', schema:'public', table:'broadcasts' }, () => { loadBroadcastsForGlobe(); })
        .subscribe();
    } catch(e) { /* silent */ }
  }

  const HARDCODED_LOCATIONS = [
    { lat:23.8103, lon:90.4125, name:'Dhaka, Bangladesh', type:'survivor', char:'Som25, Suhana, Tariq', day:0 },
    { lat:35.6762, lon:139.6503, name:'Tokyo, Japan', type:'survivor', char:'Yuki.12', day:15 },
    { lat:40.7128, lon:-74.0060, name:'New York, USA', type:'survivor', char:'Add1s0n17', day:45 },
    { lat:24.8607, lon:67.0011, name:'Karachi, Pakistan', type:'survivor', char:'itsIsmael', day:8 },
    { lat:64.1466, lon:-21.9426, name:'Reykjavik, Iceland', type:'survivor', char:'novafloria11', day:90 },
    { lat:6.9271, lon:79.8612, name:'Colombo, Sri Lanka', type:'survivor', char:'ranirani7', day:12 },
    { lat:41.0082, lon:28.9784, name:'Istanbul, Turkey', type:'survivor', char:'sakia23', day:30 },
    { lat:59.3293, lon:18.0686, name:'Stockholm, Sweden', type:'wncore', char:'Lars_09 (WNCORE)', day:60 },
    { lat:64.2008, lon:-149.4937, name:'Alaska, USA', type:'wncore', char:'Zahara.18 (Gov HQ)', day:50 },
    { lat:3.1390, lon:101.6869, name:'Kuala Lumpur, Malaysia', type:'wncore', char:'Ji-Woo.04', day:70 },
    { lat:53.3498, lon:-6.2603, name:'Dublin, Ireland', type:'survivor', char:'Finn_22', day:55 },
    { lat:52.5200, lon:13.4050, name:'Berlin, Germany', type:'fog', char:'Ingrid.05 (Fog Zone)', day:40 },
    { lat:6.5244, lon:3.3792, name:'Lagos, Nigeria', type:'survivor', char:'Amara_21', day:25 },
    { lat:19.0760, lon:72.8777, name:'Mumbai, India', type:'survivor', char:'Arjun_17', day:10 },
    { lat:55.7558, lon:37.6173, name:'Moscow, Russia', type:'survivor', char:'Dmitri_15', day:35 },
    { lat:-90, lon:0, name:'Antarctica', type:'hostile', char:'Blood Pact HQ', day:120 },
  ];

  let LOCATIONS = [...HARDCODED_LOCATIONS];

  const INFECTION_DATA = [
    { region:'Global', zombies:()=>WORLD.infection+'%', infected:'26%', immune:()=>WORLD.immune.toFixed(2)+'%', ghuuls:()=>WORLD.ghuuls },
    { region:'Asia', zombies:'68%', infected:'24%', immune:'7.1%', ghuuls:()=>Math.floor(WORLD.ghuuls*0.47) },
    { region:'Europe', zombies:'61%', infected:'28%', immune:'9.4%', ghuuls:()=>Math.floor(WORLD.ghuuls*0.26) },
    { region:'Americas', zombies:'59%', infected:'29%', immune:'10.2%', ghuuls:()=>Math.floor(WORLD.ghuuls*0.18) },
    { region:'Africa', zombies:'71%', infected:'22%', immune:'6.5%', ghuuls:()=>Math.floor(WORLD.ghuuls*0.09) },
  ];

  const SIGNAL_ZONES = [
    { lat:59.3293, lon:18.0686, strength:0.9, radius:800 },
    { lat:64.2008, lon:-149.4937, strength:0.95, radius:1200 },
    { lat:3.1390, lon:101.6869, strength:0.7, radius:600 },
    { lat:23.8103, lon:90.4125, strength:0.4, radius:400 },
  ];

  function initObsediaRain() {
    obsediaRainDrops = [];
    if (!WORLD.obsedia) return;
    [[27.7172,85.3240],[23.8103,90.4125]].forEach(([lat,lon]) => {
      for (let i=0;i<20;i++) {
        obsediaRainDrops.push({ lat:lat+(Math.random()-0.5)*10, lon:lon+(Math.random()-0.5)*10, speed:0.5+Math.random()*0.5, opacity:0.3+Math.random()*0.4, length:5+Math.random()*10 });
      }
    });
  }

  function createGlobeUI() {
    const th = getTheme();

    // Inject styles
    if (!document.getElementById('globe-theme-styles')) {
      const style = document.createElement('style');
      style.id = 'globe-theme-styles';
      style.textContent = `
        #globe-trigger { position:fixed;top:82px;left:50%;transform:translateX(-50%);z-index:150;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;transition:0.2s; }
        #globe-trigger:hover { transform:translateX(-50%) scale(1.05); }
        .globe-mini { width:32px;height:32px;border-radius:50%;border:2px solid;box-shadow:0 0 12px;animation:globePulse 3s ease-in-out infinite;transition:all 0.3s; }
        @keyframes globePulse { 0%,100%{box-shadow:0 0 12px var(--globe-shadow)}50%{box-shadow:0 0 20px var(--globe-shadow)} }
        .globe-label { font-size:0.3rem;letter-spacing:2px;font-family:'Space Mono',monospace;transition:color 0.3s; }
        #globe-modal { display:none;position:fixed;inset:0;z-index:9200;align-items:center;justify-content:center;padding:20px;font-family:'Space Mono',monospace; }
        #globe-modal.open { display:flex; }
        .globe-shell { width:min(1100px,96vw);max-height:90dvh;display:flex;flex-direction:column;overflow:hidden;border:2px solid;border-top:3px solid;transition:all 0.3s; }
        .globe-header { display:flex;justify-content:space-between;align-items:center;padding:10px 16px;border-bottom:1px solid;transition:all 0.3s; }
        .globe-title { font-size:0.48rem;letter-spacing:2px;transition:color 0.3s; }
        .globe-close { font-family:'Space Mono',monospace;font-size:0.5rem;padding:5px 12px;cursor:pointer;transition:all 0.15s;background:transparent;border:1px solid; }
        .globe-body { display:flex;flex:1;overflow:hidden; }
        .globe-canvas-container { flex:1;position:relative;display:flex;align-items:center;justify-content:center;min-height:500px;background:#000; }
        #globe-canvas { max-width:100%;max-height:100%;cursor:crosshair; }
        .globe-info-overlay { position:absolute;top:12px;left:12px;padding:8px 12px;display:flex;flex-direction:column;gap:4px;border:1px solid;transition:all 0.3s; }
        .globe-stat { font-size:0.36rem;letter-spacing:1px;transition:color 0.3s; }
        .globe-stat span { font-weight:bold; }
        .globe-timeline { position:absolute;bottom:12px;left:50%;transform:translateX(-50%);padding:12px 20px;width:90%;max-width:600px;border:1px solid;transition:all 0.3s; }
        .timeline-label { font-size:0.4rem;letter-spacing:2px;margin-bottom:8px;text-align:center; }
        #timeline-slider { width:100%;height:6px;border-radius:3px;outline:none;-webkit-appearance:none;margin-bottom:8px; }
        #timeline-slider::-webkit-slider-thumb { -webkit-appearance:none;width:16px;height:16px;border-radius:50%;cursor:pointer; }
        .timeline-marks { display:flex;justify-content:space-between;font-size:0.28rem;line-height:1.3; }
        .globe-tooltip { position:fixed;display:none;padding:10px 14px;pointer-events:none;z-index:9999;max-width:280px;border:2px solid;background:rgba(0,0,0,0.95); }
        .tooltip-title { font-size:0.42rem;font-weight:bold;margin-bottom:4px; }
        .tooltip-chars { font-size:0.34rem;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid; }
        .tooltip-data { font-size:0.32rem;line-height:1.6; }
        .globe-sidebar { width:300px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;padding:12px;scrollbar-width:thin;border-left:1px solid;transition:all 0.3s; }
        .globe-section { border:1px solid;border-left:2px solid;padding:10px;transition:all 0.3s; }
        .globe-section-title { font-size:0.38rem;letter-spacing:2px;margin-bottom:8px;border-bottom:1px solid;padding-bottom:5px;transition:all 0.3s; }
        .news-item { padding:6px 0;border-bottom:1px solid rgba(100,0,0,0.3);position:relative;padding-left:16px; }
        .news-item::before { content:'';position:absolute;left:0;top:8px;width:6px;height:6px;border-radius:50%;background:#ff6600;animation:newsFlash 0.8s ease-in-out infinite; }
        .news-item.urgent::before { background:#ff0000;animation:urgentFlash 0.5s ease-in-out infinite; }
        @keyframes newsFlash { 0%,100%{opacity:1}50%{opacity:0.4} }
        @keyframes urgentFlash { 0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.6;transform:scale(1.2)} }
        .news-headline { font-size:0.34rem;margin-bottom:2px;line-height:1.4; }
        .news-time { font-size:0.28rem; }
        .infection-item { padding:6px 0;border-bottom:1px solid rgba(100,0,0,0.3); }
        .infection-region { font-size:0.36rem;font-weight:bold;margin-bottom:3px; }
        .infection-data { font-size:0.32rem;line-height:1.5; }
        .ghuul-item { padding:6px 0;border-bottom:1px solid rgba(100,0,0,0.3);position:relative;padding-left:16px; }
        .ghuul-item::before { content:'';position:absolute;left:0;top:10px;width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 8px rgba(255,255,255,0.9);animation:ghuulPulse 1s ease-in-out infinite; }
        @keyframes ghuulPulse { 0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.3);opacity:0.6} }
        .ghuul-location { font-size:0.36rem;margin-bottom:2px; }
        .ghuul-time { font-size:0.3rem; }
        .survivor-item { padding:6px 0;border-bottom:1px solid rgba(100,0,0,0.3);position:relative;padding-left:16px; }
        .survivor-item::before { content:'';position:absolute;left:0;top:10px;width:8px;height:8px;border-radius:50%;background:#cc0000;box-shadow:0 0 6px rgba(200,0,0,0.8);animation:dotBlink2 2s ease-in-out infinite; }
        .survivor-item.wncore::before { background:#00cc44;box-shadow:0 0 6px rgba(0,200,70,0.8); }
        .survivor-item.fog::before { background:#ffcc00;box-shadow:0 0 6px rgba(255,200,0,0.8); }
        .survivor-item.hostile::before { background:#ff0000;box-shadow:0 0 8px rgba(255,0,0,1);animation:none; }
        @keyframes dotBlink2 { 0%,100%{opacity:1}50%{opacity:0.3} }
        .survivor-location { font-size:0.36rem;margin-bottom:2px; }
        .survivor-char { font-size:0.3rem; }
        .anomaly-item { padding:5px 0;font-size:0.34rem;display:flex;align-items:center;gap:8px;border-bottom:1px solid rgba(100,0,0,0.2); }
        .anomaly-dot { width:8px;height:8px;border-radius:50%;flex-shrink:0; }
        @media(max-width:768px) { .globe-body{flex-direction:column;} .globe-sidebar{width:100%;border-left:none;border-top:1px solid;max-height:250px;} .globe-canvas-container{min-height:350px;} }
      `;
      document.head.appendChild(style);
    }

    // Trigger button
    const trigger = document.createElement('div');
    trigger.id = 'globe-trigger';
    trigger.innerHTML = `<div class="globe-mini"></div><div class="globe-label">GLOBAL STATUS</div>`;
    trigger.onclick = openGlobe;
    document.body.appendChild(trigger);
    updateTriggerTheme();

    // Modal
    const modal = document.createElement('div');
    modal.id = 'globe-modal';
    modal.innerHTML = `
      <div class="globe-shell">
        <div class="globe-header">
          <span class="globe-title">🌍 GLOBAL SURVIVOR NETWORK — DAY <span id="globe-day-title">${WORLD.day}</span></span>
          <div style="display:flex;gap:8px;align-items:center;">
            <button onclick="refreshGlobeData()" style="font-family:'Space Mono',monospace;font-size:0.36rem;padding:4px 8px;cursor:pointer;letter-spacing:1px;background:transparent;border:1px solid;transition:0.15s;">🔄 SYNC</button>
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
              <div class="globe-stat">OBSEDIA: <span id="globe-obsedia-status">${WORLD.obsedia?'🔴 ACTIVE':'⬜ CLEAR'}</span></div>
              <div class="globe-stat">FOG: <span id="globe-fog-status">${WORLD.fog?'🟡 SPREADING':'⬜ CONTAINED'}</span></div>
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
            <div class="globe-section"><div class="globe-section-title">⚡ BROADCASTS</div><div id="globe-news-list"></div></div>
            <div class="globe-section"><div class="globe-section-title">📊 INFECTION RATES</div><div id="globe-infection-list"></div></div>
            <div class="globe-section"><div class="globe-section-title">👁 GHUUL SIGHTINGS</div><div id="globe-ghuul-list"></div></div>
            <div class="globe-section"><div class="globe-section-title">📍 SURVIVOR LOCATIONS</div><div id="globe-survivor-list"></div></div>
            <div class="globe-section"><div class="globe-section-title">🌍 WORLD ANOMALIES</div><div id="globe-anomalies-list"></div></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    setupEventListeners();

    // Watch for theme changes
    const obs = new MutationObserver(() => {
      updateTriggerTheme();
      if (isOpen) applyThemeToModal();
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function updateTriggerTheme() {
    const th = getTheme();
    const trigger = document.getElementById('globe-trigger');
    if (!trigger) return;
    const mini = trigger.querySelector('.globe-mini');
    const label = trigger.querySelector('.globe-label');
    if (mini) {
      mini.style.background = th.miniBg;
      mini.style.borderColor = th.miniBorder;
      mini.style.setProperty('--globe-shadow', th.miniShadow);
      mini.style.boxShadow = `0 0 12px ${th.miniShadow}`;
    }
    if (label) { label.style.color = th.labelColor; label.style.fontFamily = th.font; }
  }

  async function refreshGlobeData() {
    await loadWorldStateForGlobe();
    await loadGhuulsForGlobe();
    await loadBroadcastsForGlobe();
    await loadLocationsForGlobe();
    initObsediaRain();
    populateSidebar();
    updateGlobeStats();
    if (isOpen) applyThemeToModal();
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
    const mouseX = e.clientX - rect.left, mouseY = e.clientY - rect.top;
    const W = canvas.width, H = canvas.height;
    const radius = Math.min(W, H) * 0.38;
    let closestLoc = null, minDist = 20;
    LOCATIONS.forEach(loc => {
      if (loc.lat === null || loc.day > timelineDay) return;
      const coords = project3D(loc.lat, loc.lon + rotationAngle, radius, W/2, H/2);
      if (coords.visible) {
        const dist = Math.sqrt((coords.x-mouseX)**2 + (coords.y-mouseY)**2);
        if (dist < minDist) { minDist = dist; closestLoc = loc; }
      }
    });
    if (closestLoc) { hoveredLocation = closestLoc; showTooltip(e.clientX, e.clientY, closestLoc); }
    else { hoveredLocation = null; hideTooltip(); }
  }

  function showTooltip(x, y, loc) {
    const tooltip = document.getElementById('globe-tooltip');
    if (!tooltip) return;
    const th = getTheme();
    tooltip.style.borderColor = th.titleColor;
    tooltip.innerHTML = `
      <div class="tooltip-title" style="color:${th.titleColor}">${loc.name}</div>
      <div class="tooltip-chars" style="color:${th.labelColor};border-bottom-color:${th.sectionBorder}">${loc.char}</div>
      <div class="tooltip-data" style="color:${th.labelColor}">
        <div>Type: ${loc.type.toUpperCase()}</div>
        ${loc.type==='fog'?`<div style="color:#ffcc00;">⚠ FOG OF MEDUSA ZONE</div>`:''}
        ${loc.type==='hostile'?`<div style="color:#ff0000;">⚠ HOSTILE</div>`:''}
      </div>
    `;
    tooltip.style.display = 'block';
    tooltip.style.left = x + 15 + 'px';
    tooltip.style.top  = y + 15 + 'px';
  }

  function hideTooltip() {
    const t = document.getElementById('globe-tooltip');
    if (t) t.style.display = 'none';
  }

  function drawGlobe() {
    if (!globeCanvas || !ctx) return;
    const th = getTheme();
    const W = globeCanvas.width, H = globeCanvas.height;
    const cx = W/2, cy = H/2, radius = Math.min(W,H)*0.38;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle = '#000'; ctx.fillRect(0,0,W,H);

    // Stars
    for (let i=0;i<100;i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.2+Math.random()*0.6})`;
      ctx.fillRect((i*67+rotationAngle*2)%W, (i*103)%H, 1, 1);
    }

    // Globe
    const [gr,gg,gb] = th.globeGrad;
    const earthGrad = ctx.createRadialGradient(cx-radius*0.3, cy-radius*0.3, radius*0.1, cx, cy, radius);
    earthGrad.addColorStop(0, gr); earthGrad.addColorStop(0.5, gg); earthGrad.addColorStop(1, gb);
    ctx.beginPath(); ctx.arc(cx,cy,radius,0,Math.PI*2); ctx.fillStyle=earthGrad; ctx.fill();

    // Grid
    const [ir,ig,ib] = th.infectionColor;
    ctx.strokeStyle = `rgba(${ir},${ig},${ib},0.2)`; ctx.lineWidth = 0.5;
    for (let lat=-90;lat<=90;lat+=30) {
      ctx.beginPath();
      for (let lon=-180;lon<=180;lon+=5) {
        const c = project3D(lat, lon+rotationAngle, radius, cx, cy);
        if (c.visible) { if(lon===-180) ctx.moveTo(c.x,c.y); else ctx.lineTo(c.x,c.y); }
      }
      ctx.stroke();
    }
    for (let lon=-180;lon<=180;lon+=30) {
      ctx.beginPath();
      for (let lat=-90;lat<=90;lat+=5) {
        const c = project3D(lat, lon+rotationAngle, radius, cx, cy);
        if (c.visible) { if(lat===-90) ctx.moveTo(c.x,c.y); else ctx.lineTo(c.x,c.y); }
      }
      ctx.stroke();
    }

    // Signal zones
    const [sr,sg,sb2] = th.signalColor;
    const sp = Math.sin(Date.now()*0.003)*0.5+0.5;
    SIGNAL_ZONES.forEach(z => {
      const c = project3D(z.lat, z.lon+rotationAngle, radius, cx, cy);
      if (!c.visible) return;
      for (let i=1;i<=3;i++) {
        ctx.strokeStyle = `rgba(${sr},${sg},${sb2},${z.strength*0.3/i})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(c.x, c.y, (z.radius/15)*i*(0.7+sp*0.3), 0, Math.PI*2); ctx.stroke();
      }
    });

    // Infection zones
    const pulse = Math.sin(Date.now()*0.002)*0.5+0.5;
    const infRate = WORLD.infection / 100;
    [[30,80,60*infRate],[50,10,45*infRate],[-20,-60,50*infRate],[10,110,55*infRate]].forEach(([lat,lon,size]) => {
      const c = project3D(lat, lon+rotationAngle, radius, cx, cy);
      if (!c.visible) return;
      const g = ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,size*pulse);
      g.addColorStop(0, `rgba(${ir},${ig},${ib},0.35)`);
      g.addColorStop(1, `rgba(${ir},${ig},${ib},0)`);
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(c.x,c.y,size*pulse,0,Math.PI*2); ctx.fill();
    });

    // Fog zone
    if (WORLD.fog) {
      const c = project3D(52.5, 13.4+rotationAngle, radius, cx, cy);
      if (c.visible) {
        const g = ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,30);
        g.addColorStop(0,'rgba(200,200,0,0.5)'); g.addColorStop(1,'rgba(150,150,0,0)');
        ctx.fillStyle=g; ctx.beginPath(); ctx.arc(c.x,c.y,30,0,Math.PI*2); ctx.fill();
      }
    }

    // Obsedia rain
    obsediaRainDrops.forEach(drop => {
      const c = project3D(drop.lat, drop.lon+rotationAngle, radius, cx, cy);
      if (!c.visible) return;
      ctx.strokeStyle = `rgba(10,10,10,${drop.opacity})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(c.x,c.y); ctx.lineTo(c.x,c.y+drop.length); ctx.stroke();
      drop.lat -= drop.speed*0.3;
      if (drop.lat < -90) drop.lat = 90;
    });

    // Ghuuls
    const now = Date.now();
    ghuulSightings.forEach(s => {
      const age = now - s.time;
      const c = project3D(s.lat, s.lon+rotationAngle, radius, cx, cy);
      if (!c.visible) return;
      const opacity = Math.max(0.3, 1-(age/600000));
      const pulseSize = 4 + Math.sin(now*0.01)*2;
      ctx.shadowColor = 'rgba(255,255,255,0.8)'; ctx.shadowBlur = 10;
      ctx.fillStyle = `rgba(255,255,255,${opacity*s.intensity})`;
      ctx.beginPath(); ctx.arc(c.x,c.y,pulseSize,0,Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0;
    });

    // Locations
    LOCATIONS.forEach(loc => {
      if (loc.lat === null || loc.day > timelineDay) return;
      const c = project3D(loc.lat, loc.lon+rotationAngle, radius, cx, cy);
      if (!c.visible) return;
      let color = `rgb(${ir},${ig},${ib})`, size = 4;
      if (loc.type==='wncore') color = `rgb(${sr},${sg},${sb2})`;
      else if (loc.type==='fog') color = '#ffcc00';
      else if (loc.type==='hostile') color = '#ff0000';
      if (hoveredLocation === loc) { ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(c.x,c.y,12,0,Math.PI*2); ctx.stroke(); }
      ctx.fillStyle=color; ctx.shadowColor=color; ctx.shadowBlur=8;
      ctx.beginPath(); ctx.arc(c.x,c.y,size,0,Math.PI*2); ctx.fill();
      ctx.shadowBlur=0;
    });

    // Atmosphere
    const atm = ctx.createRadialGradient(cx,cy,radius*0.95,cx,cy,radius*1.15);
    atm.addColorStop(0, `rgba(${ir},${ig},${ib},0)`);
    atm.addColorStop(1, `rgba(${ir},${ig},${ib},0.12)`);
    ctx.fillStyle=atm; ctx.beginPath(); ctx.arc(cx,cy,radius*1.15,0,Math.PI*2); ctx.fill();

    rotationAngle += 0.3;
    if (rotationAngle >= 360) rotationAngle = 0;
    animFrame = requestAnimationFrame(drawGlobe);
  }

  function project3D(lat, lon, radius, cx, cy) {
    const latRad = lat*Math.PI/180, lonRad = lon*Math.PI/180;
    const x = radius*Math.cos(latRad)*Math.sin(lonRad);
    const y = radius*Math.sin(latRad);
    const z = radius*Math.cos(latRad)*Math.cos(lonRad);
    return { x:cx+x, y:cy-y, visible:z>0 };
  }

  function populateSidebar() {
    const th = getTheme();

    const newsList = document.getElementById('globe-news-list');
    if (newsList) {
      if (newsFeeds.length) {
        newsList.innerHTML = newsFeeds.map(news => {
          const minutesAgo = Math.floor((Date.now()-news.timestamp)/60000);
          return `<div class="news-item ${news.priority==='urgent'?'urgent':''}">
            <div class="news-headline" style="color:${th.sectionTitleColor}">${news.text}</div>
            <div class="news-time" style="color:${th.labelColor}">${minutesAgo===0?'Just now':minutesAgo+'m ago'}</div>
          </div>`;
        }).join('');
      } else {
        newsList.innerHTML = `<div style="color:${th.labelColor};font-size:0.32rem;padding:8px 0;">Awaiting Broadcast.</div>`;
      }
    }

    const infList = document.getElementById('globe-infection-list');
    if (infList) {
      infList.innerHTML = INFECTION_DATA.map(d => `
        <div class="infection-item">
          <div class="infection-region" style="color:${th.sectionTitleColor}">${d.region}</div>
          <div class="infection-data" style="color:${th.labelColor}">
            Zombies: ${typeof d.zombies==='function'?d.zombies():d.zombies} | Infected: ${d.infected}<br>
            Immune: ${typeof d.immune==='function'?d.immune():d.immune} | Ghuuls: ${typeof d.ghuuls==='function'?d.ghuuls():d.ghuuls}
          </div>
        </div>`).join('');
    }

    const ghuulList = document.getElementById('globe-ghuul-list');
    if (ghuulList) {
      const n2 = Date.now();
      if (ghuulSightings.length) {
        ghuulList.innerHTML = ghuulSightings.slice(0,8).map(s => {
          const ago = Math.floor((n2-s.time)/60000);
          const locName = LOCATIONS.find(l=>l.lat&&Math.abs(l.lat-s.lat)<5&&Math.abs(l.lon-s.lon)<5)?.name||'Unknown';
          return `<div class="ghuul-item">
            <div class="ghuul-location" style="color:${th.ct||'#cccccc'}">${s.variant} — ${locName}</div>
            <div class="ghuul-time" style="color:${th.labelColor}">${ago<60?ago+'m ago':Math.floor(ago/60)+'h ago'} · ${Math.round(s.intensity*100)}%</div>
          </div>`;
        }).join('');
      } else {
        ghuulList.innerHTML = `<div style="color:${th.labelColor};font-size:0.32rem;padding:8px 0;">No sightings logged.</div>`;
      }
    }

    const survList = document.getElementById('globe-survivor-list');
    if (survList) {
      const visible = LOCATIONS.filter(l=>l.lat!==null&&l.day<=timelineDay);
      survList.innerHTML = visible.map(loc=>`
        <div class="survivor-item ${loc.type}">
          <div class="survivor-location" style="color:${th.sectionTitleColor}">${loc.name}</div>
          <div class="survivor-char" style="color:${th.labelColor}">${loc.char}</div>
        </div>`).join('');
    }

    const anomList = document.getElementById('globe-anomalies-list');
    if (anomList) {
      const anomalies = [
        { name:'Obsedia Rain', active:WORLD.obsedia, color:WORLD.obsedia?'#cc0000':'#333' },
        { name:'Fog of Medusa', active:WORLD.fog, color:WORLD.fog?'#ffcc00':'#333' },
        { name:'Great Migration', active:WORLD.migration, color:WORLD.migration?'#88cc44':'#333' },
        { name:'Global Chilling', active:WORLD.chilling, color:WORLD.chilling?'#4488ff':'#333' },
      ];
      anomList.innerHTML = anomalies.map(a=>`
        <div class="anomaly-item">
          <div class="anomaly-dot" style="background:${a.color};box-shadow:${a.active?'0 0 6px '+a.color:'none'};"></div>
          <span style="color:${a.active?a.color:th.labelColor}">${a.name}: ${a.active?'ACTIVE':'INACTIVE'}</span>
        </div>`).join('');
    }
  }

  window.openGlobe = async function() {
    const modal = document.getElementById('globe-modal');
    if (!modal) return;
    const th = getTheme();
    modal.style.background = th.bg === '#f4f1eb' ? 'rgba(244,241,235,0.97)' : 'rgba(0,0,0,0.96)';
    modal.classList.add('open');
    isOpen = true;
    globeCanvas = document.getElementById('globe-canvas');
    ctx = globeCanvas?.getContext('2d');
    applyThemeToModal();
    await refreshGlobeData();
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
    window.addEventListener('supabase-config-ready', () => {
      loadWorldStateForGlobe();
      updateTriggerTheme();
    });
    if (window.sb) loadWorldStateForGlobe();
  });

})();
