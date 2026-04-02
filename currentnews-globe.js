// currentnews-globe-enhanced.js — Interactive rotating Earth with full survivor tracking
// Features: Real-time users, Ghuul sightings, signal coverage, Obsedia rain, tooltips, timeline

(function() {
  let globeCanvas, ctx, rotationAngle = 0, animFrame;
  let isOpen = false;
  let hoveredLocation = null;
  let timelineDay = 180; // Current day (0 = outbreak start, 180 = current)
  let obsediaRainDrops = [];
  let ghuulSightings = [];
  let activeUsers = [];
  let newsFeeds = [];
  let survivorActivityLog = [];

  // Survivor locations (from chat characters + real users)
  const LOCATIONS = [
    // Core characters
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
    { lat: null, lon: null, name: 'Moon Dome', type: 'moon', char: 'SEALED — No Contact 72h+', day: 150 },
  ];

  // Infection rates by region
  const INFECTION_DATA = [
    { region: 'Global', zombies: '64%', infected: '26%', immune: '8.28%', ghuuls: 173 },
    { region: 'Asia', zombies: '68%', infected: '24%', immune: '7.1%', ghuuls: 82 },
    { region: 'Europe', zombies: '61%', infected: '28%', immune: '9.4%', ghuuls: 45 },
    { region: 'Americas', zombies: '59%', infected: '29%', immune: '10.2%', ghuuls: 31 },
    { region: 'Africa', zombies: '71%', infected: '22%', immune: '6.5%', ghuuls: 15 },
  ];

  // Random news headlines
  const NEWS_TEMPLATES = [
    'Signal lost in {LOCATION}',
    'Ghuul swarm detected near {LOCATION}',
    '{USER} reporting from {LOCATION}: All systems nominal',
    'Emergency broadcast from {LOCATION}: Obsedia spike detected',
    '{USER} established new relay station in {LOCATION}',
    'Survivors sheltering in place at {LOCATION}',
    'Supply run in progress at {LOCATION}',
    'Radio silence from {LOCATION} — checking backup channels',
    'Immune colony expanding in {LOCATION}',
    'New settlement founded in {LOCATION}',
    'Fever outbreak contained in {LOCATION}',
    'Signal degraded at {LOCATION} — weather related',
    'Successful evacuation from {LOCATION}',
    'WNCORE base {LOCATION} transferring medical supplies',
    'Survivor caravan spotted heading toward {LOCATION}',
  ];

  // Survivor activities (for random status messages)
  const SURVIVOR_ACTIVITIES = [
    'last_broadcast',
    'scavenging',
    'sheltering',
    'radio_check',
    'emergency',
    'moving_convoy',
    'supply_raid',
    'signal_boost'
  ];

  // Signal strength zones (88.7 FM coverage)
  const SIGNAL_ZONES = [
    { lat: 59.3293, lon: 18.0686, strength: 0.9, radius: 800 }, // Stockholm WNCORE
    { lat: 64.2008, lon: -149.4937, strength: 0.95, radius: 1200 }, // Alaska HQ
    { lat: 3.1390, lon: 101.6869, strength: 0.7, radius: 600 }, // KL White Flag
    { lat: 23.8103, lon: 90.4125, strength: 0.4, radius: 400 }, // Dhaka (weak)
  ];

  // Obsedia rain affected regions
  const OBSEDIA_ZONES = [
    { lat: 27.7172, lon: 85.3240, active: true }, // Nepal (origin)
    { lat: 23.8103, lon: 90.4125, active: true }, // Bangladesh
    { lat: 28.7041, lon: 77.1025, active: false }, // Delhi (cleared)
  ];

  // Initialize Ghuul sightings (random recent ones)
  function initGhuulSightings() {
    ghuulSightings = [
      { lat: 40.7128, lon: -74.0060, time: Date.now() - 120000, intensity: 0.8 }, // NYC 2min ago
      { lat: 51.5074, lon: -0.1278, time: Date.now() - 300000, intensity: 0.6 }, // London 5min ago
      { lat: 35.6762, lon: 139.6503, time: Date.now() - 60000, intensity: 0.9 }, // Tokyo 1min ago
    ];
  }

  // Simulate active chat users joining
  function simulateActiveUsers() {
    // In real implementation, this would track actual chat connections
    activeUsers = [
      { lat: 23.8103, lon: 90.4125, username: 'Som25', status: 'online', lastSeen: Date.now() },
      { lat: 35.6762, lon: 139.6503, username: 'Yuki.12', status: 'online', lastSeen: Date.now() },
      { lat: 40.7128, lon: -74.0060, username: 'Add1s0n17', status: 'typing', lastSeen: Date.now() },
    ];
  }

  // Generate random news headlines
  function generateNewsHeadline() {
    const template = NEWS_TEMPLATES[Math.floor(Math.random() * NEWS_TEMPLATES.length)];
    const randomLoc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
    const randomUser = activeUsers[Math.floor(Math.random() * activeUsers.length)] || { username: 'Unknown' };
    
    let headline = template
      .replace('{LOCATION}', randomLoc.name)
      .replace('{USER}', randomUser.username);
    
    return {
      text: headline,
      timestamp: Date.now(),
      location: randomLoc.name,
      priority: Math.random() > 0.7 ? 'urgent' : 'normal'
    };
  }

  // Add new random news periodically
  function addRandomNews() {
    const headline = generateNewsHeadline();
    newsFeeds.unshift(headline);
    if (newsFeeds.length > 8) newsFeeds.pop();
    populateSidebar();
  }

  // Generate survivor activity update
  function generateSurvivorActivity() {
    const randomLoc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
    const activity = SURVIVOR_ACTIVITIES[Math.floor(Math.random() * SURVIVOR_ACTIVITIES.length)];
    
    return {
      location: randomLoc.name,
      character: randomLoc.char,
      activity: activity,
      timestamp: Date.now()
    };
  }

  // Initialize Obsedia rain particles
  function initObsediaRain() {
    OBSEDIA_ZONES.forEach(zone => {
      if (zone.active) {
        for (let i = 0; i < 20; i++) {
          obsediaRainDrops.push({
            lat: zone.lat + (Math.random() - 0.5) * 10,
            lon: zone.lon + (Math.random() - 0.5) * 10,
            speed: 0.5 + Math.random() * 0.5,
            opacity: 0.3 + Math.random() * 0.4,
            length: 5 + Math.random() * 10
          });
        }
      }
    });
  }

  function createGlobeUI() {
    // Small trigger button under SIHARU logo
    const trigger = document.createElement('div');
    trigger.id = 'globe-trigger';
    trigger.innerHTML = '<div class="globe-mini"></div><div class="globe-label">GLOBAL STATUS</div>';
    trigger.onclick = openGlobe;
    document.body.appendChild(trigger);

    // Modal
    const modal = document.createElement('div');
    modal.id = 'globe-modal';
    modal.innerHTML = `
      <div class="globe-shell">
        <div class="globe-header">
          <span class="globe-title">🌍 GLOBAL SURVIVOR NETWORK</span>
          <button class="globe-close" onclick="closeGlobe()">✕</button>
        </div>
        <div class="globe-body">
          <div class="globe-canvas-container">
            <canvas id="globe-canvas" width="500" height="500"></canvas>
            <div class="globe-info-overlay">
              <div class="globe-stat">ACTIVE LOCATIONS: <span id="globe-loc-count">0</span></div>
              <div class="globe-stat">WNCORE BASES: <span id="globe-wncore-count">0</span></div>
              <div class="globe-stat">GHUULS TRACKED: <span id="globe-ghuul-count">173</span></div>
              <div class="globe-stat">ONLINE USERS: <span id="globe-user-count">0</span></div>
              <div class="globe-stat">88.7 FM SIGNAL: <span id="globe-signal-status">ACTIVE</span></div>
            </div>
            <div class="globe-timeline">
              <div class="timeline-label">OUTBREAK DAY: <span id="timeline-day">180</span></div>
              <input type="range" id="timeline-slider" min="0" max="180" value="180" step="1">
              <div class="timeline-marks">
                <span>DAY 0<br>Nepal</span>
                <span>DAY 45<br>Asia</span>
                <span>DAY 90<br>Europe</span>
                <span>DAY 135<br>Americas</span>
                <span>DAY 180<br>Global</span>
              </div>
            </div>
            <div id="globe-tooltip" class="globe-tooltip"></div>
          </div>
          <div class="globe-sidebar">
            <div class="globe-section">
              <div class="globe-section-title">⚡ BREAKING NEWS</div>
              <div id="globe-news-list"></div>
            </div>
            <div class="globe-section">
              <div class="globe-section-title">INFECTION RATES</div>
              <div id="globe-infection-list"></div>
            </div>
            <div class="globe-section">
              <div class="globe-section-title">RECENT GHUUL SIGHTINGS</div>
              <div id="globe-ghuul-list"></div>
            </div>
            <div class="globe-section">
              <div class="globe-section-title">SURVIVOR LOCATIONS</div>
              <div id="globe-survivor-list"></div>
            </div>
            <div class="globe-section">
              <div class="globe-section-title">ACTIVE USERS</div>
              <div id="globe-active-users"></div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Inject styles
    injectGlobeStyles();

    // Setup event listeners
    setupEventListeners();
  }

  function setupEventListeners() {
    // Timeline slider
    const slider = document.getElementById('timeline-slider');
    if (slider) {
      slider.addEventListener('input', (e) => {
        timelineDay = parseInt(e.target.value);
        document.getElementById('timeline-day').textContent = timelineDay;
        populateSidebar();
      });
    }

    // Canvas mouse tracking for tooltips
    const canvas = document.getElementById('globe-canvas');
    if (canvas) {
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mouseleave', () => {
        hoveredLocation = null;
        hideTooltip();
      });
    }
  }

  function handleMouseMove(e) {
    const canvas = document.getElementById('globe-canvas');
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const W = canvas.width;
    const H = canvas.height;
    const centerX = W / 2;
    const centerY = H / 2;
    const radius = Math.min(W, H) * 0.38;

    let closestLoc = null;
    let minDist = 20; // pixels

    LOCATIONS.forEach(loc => {
      if (loc.lat === null || loc.day > timelineDay) return;
      const coords = project3D(loc.lat, loc.lon + rotationAngle, radius, centerX, centerY);
      if (coords.visible) {
        const dist = Math.sqrt((coords.x - mouseX) ** 2 + (coords.y - mouseY) ** 2);
        if (dist < minDist) {
          minDist = dist;
          closestLoc = loc;
        }
      }
    });

    if (closestLoc) {
      hoveredLocation = closestLoc;
      showTooltip(e.clientX, e.clientY, closestLoc);
    } else {
      hoveredLocation = null;
      hideTooltip();
    }
  }

  function showTooltip(x, y, loc) {
    const tooltip = document.getElementById('globe-tooltip');
    if (!tooltip) return;

    const user = activeUsers.find(u => Math.abs(u.lat - loc.lat) < 0.1 && Math.abs(u.lon - loc.lon) < 0.1);
    const lastBroadcast = user ? 'Just now' : `${Math.floor(Math.random() * 60)}m ago`;
    
    // Get local infection rate (simulated)
    const localInfection = 50 + Math.floor(Math.random() * 40);
    
    tooltip.innerHTML = `
      <div class="tooltip-title">${loc.name}</div>
      <div class="tooltip-chars">${loc.char}</div>
      <div class="tooltip-data">
        <div>Last Broadcast: ${lastBroadcast}</div>
        <div>Local Infection: ${localInfection}%</div>
        <div>Status: ${loc.type === 'survivor' ? 'ACTIVE' : loc.type.toUpperCase()}</div>
        ${user ? `<div class="tooltip-online">● ${user.username} is ${user.status}</div>` : ''}
      </div>
    `;
    
    tooltip.style.display = 'block';
    tooltip.style.left = x + 15 + 'px';
    tooltip.style.top = y + 15 + 'px';
  }

  function hideTooltip() {
    const tooltip = document.getElementById('globe-tooltip');
    if (tooltip) tooltip.style.display = 'none';
  }

  function injectGlobeStyles() {
    const style = document.createElement('style');
    style.textContent = `
      #globe-trigger {
        position: absolute;
        top: 82px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 150;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        transition: 0.2s;
      }
      #globe-trigger:hover { transform: translateX(-50%) scale(1.05); }
      
      .globe-mini {
        width: 32px;
        height: 32px;
        background: radial-gradient(circle at 30% 30%, #cc0000, #440000);
        border-radius: 50%;
        border: 2px solid #660000;
        box-shadow: 0 0 12px rgba(200,0,0,0.4), inset 0 0 8px rgba(0,0,0,0.6);
        position: relative;
        animation: globePulse 3s ease-in-out infinite;
      }
      .globe-mini::before {
        content: '';
        position: absolute;
        inset: 4px;
        background: repeating-linear-gradient(
          0deg,
          transparent,
          transparent 3px,
          rgba(0,0,0,0.2) 3px,
          rgba(0,0,0,0.2) 4px
        );
        border-radius: 50%;
        pointer-events: none;
      }
      @keyframes globePulse {
        0%, 100% { box-shadow: 0 0 12px rgba(200,0,0,0.4), inset 0 0 8px rgba(0,0,0,0.6); }
        50% { box-shadow: 0 0 20px rgba(255,0,0,0.6), inset 0 0 12px rgba(0,0,0,0.8); }
      }
      
      .globe-label {
        font-size: 0.3rem;
        color: #660000;
        letter-spacing: 2px;
        font-family: 'Space Mono', monospace;
      }

      #globe-modal {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 9200;
        background: rgba(0,0,0,0.96);
        align-items: center;
        justify-content: center;
        padding: 20px;
        font-family: 'Space Mono', monospace;
      }
      #globe-modal.open { display: flex; }

      .globe-shell {
        width: min(1100px, 96vw);
        max-height: 90dvh;
        background: #030000;
        border: 2px solid #330000;
        border-top: 3px solid #cc0000;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .globe-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 16px;
        background: #080000;
        border-bottom: 1px solid #1a0000;
      }
      .globe-title {
        font-size: 0.48rem;
        color: #cc0000;
        letter-spacing: 2px;
      }
      .globe-close {
        background: transparent;
        border: 1px solid #330000;
        color: #550000;
        font-size: 0.5rem;
        padding: 5px 12px;
        cursor: pointer;
        transition: 0.15s;
      }
      .globe-close:hover { border-color: #cc0000; color: #cc0000; }

      .globe-body {
        display: flex;
        flex: 1;
        overflow: hidden;
      }

      .globe-canvas-container {
        flex: 1;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #000;
        min-height: 500px;
      }
      #globe-canvas {
        max-width: 100%;
        max-height: 100%;
        cursor: crosshair;
      }

      .globe-info-overlay {
        position: absolute;
        top: 12px;
        left: 12px;
        background: rgba(0,0,0,0.85);
        border: 1px solid #330000;
        padding: 8px 12px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .globe-stat {
        font-size: 0.36rem;
        color: #660000;
        letter-spacing: 1px;
      }
      .globe-stat span {
        color: #cc0000;
        font-weight: bold;
      }

      .globe-timeline {
        position: absolute;
        bottom: 12px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0,0,0,0.9);
        border: 1px solid #330000;
        padding: 12px 20px;
        width: 90%;
        max-width: 600px;
      }
      .timeline-label {
        font-size: 0.4rem;
        color: #cc0000;
        letter-spacing: 2px;
        margin-bottom: 8px;
        text-align: center;
      }
      #timeline-slider {
        width: 100%;
        height: 6px;
        background: #1a0000;
        border-radius: 3px;
        outline: none;
        -webkit-appearance: none;
        margin-bottom: 8px;
      }
      #timeline-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 16px;
        height: 16px;
        background: #cc0000;
        border-radius: 50%;
        cursor: pointer;
        box-shadow: 0 0 8px rgba(200,0,0,0.8);
      }
      #timeline-slider::-moz-range-thumb {
        width: 16px;
        height: 16px;
        background: #cc0000;
        border-radius: 50%;
        cursor: pointer;
        border: none;
        box-shadow: 0 0 8px rgba(200,0,0,0.8);
      }
      .timeline-marks {
        display: flex;
        justify-content: space-between;
        font-size: 0.28rem;
        color: #553333;
        line-height: 1.3;
      }

      .globe-tooltip {
        position: fixed;
        display: none;
        background: rgba(0,0,0,0.95);
        border: 2px solid #cc0000;
        padding: 10px 14px;
        pointer-events: none;
        z-index: 9999;
        max-width: 280px;
      }
      .tooltip-title {
        font-size: 0.42rem;
        color: #cc0000;
        font-weight: bold;
        margin-bottom: 4px;
      }
      .tooltip-chars {
        font-size: 0.34rem;
        color: #880000;
        margin-bottom: 8px;
        padding-bottom: 8px;
        border-bottom: 1px solid #330000;
      }
      .tooltip-data {
        font-size: 0.32rem;
        color: #666666;
        line-height: 1.6;
      }
      .tooltip-online {
        color: #00cc44 !important;
        margin-top: 4px;
      }

      .globe-sidebar {
        width: 300px;
        background: #040000;
        border-left: 1px solid #1a0000;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        scrollbar-width: thin;
        scrollbar-color: #330000 transparent;
      }

      .globe-section {
        background: #060000;
        border: 1px solid #1a0000;
        border-left: 2px solid #440000;
        padding: 10px;
      }
      .globe-section-title {
        font-size: 0.38rem;
        color: #cc0000;
        letter-spacing: 2px;
        margin-bottom: 8px;
        border-bottom: 1px solid #1a0000;
        padding-bottom: 5px;
      }

      .news-item {
        padding: 6px 0;
        border-bottom: 1px solid rgba(50,0,0,0.3);
        position: relative;
        padding-left: 16px;
      }
      .news-item:last-child { border-bottom: none; }
      .news-item::before {
        content: '';
        position: absolute;
        left: 0;
        top: 8px;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #ff6600;
        box-shadow: 0 0 6px rgba(255,100,0,0.9);
        animation: newsFlash 0.8s ease-in-out infinite;
      }
      .news-item.urgent::before {
        background: #ff0000;
        box-shadow: 0 0 8px rgba(255,0,0,1);
        animation: urgentFlash 0.5s ease-in-out infinite;
      }
      @keyframes newsFlash {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }
      @keyframes urgentFlash {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.6; transform: scale(1.2); }
      }
      .news-headline {
        font-size: 0.34rem;
        color: #ff6600;
        margin-bottom: 2px;
        line-height: 1.4;
      }
      .news-item.urgent .news-headline {
        color: #ff0000;
        font-weight: bold;
      }
      .news-time {
        font-size: 0.28rem;
        color: #553333;
      }

      .infection-item {
        padding: 6px 0;
        border-bottom: 1px solid rgba(50,0,0,0.3);
      }
      .infection-item:last-child { border-bottom: none; }
      .infection-region {
        font-size: 0.36rem;
        color: #880000;
        font-weight: bold;
        margin-bottom: 3px;
      }
      .infection-data {
        font-size: 0.32rem;
        color: #553333;
        line-height: 1.5;
      }

      .ghuul-item {
        padding: 6px 0;
        border-bottom: 1px solid rgba(50,0,0,0.3);
        position: relative;
        padding-left: 16px;
      }
      .ghuul-item:last-child { border-bottom: none; }
      .ghuul-item::before {
        content: '';
        position: absolute;
        left: 0;
        top: 10px;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ffffff;
        box-shadow: 0 0 8px rgba(255,255,255,0.9);
        animation: ghuulPulse 1s ease-in-out infinite;
      }
      @keyframes ghuulPulse {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.3); opacity: 0.6; }
      }
      .ghuul-location {
        font-size: 0.36rem;
        color: #cccccc;
        margin-bottom: 2px;
      }
      .ghuul-time {
        font-size: 0.3rem;
        color: #666666;
      }

      .survivor-item {
        padding: 6px 0;
        border-bottom: 1px solid rgba(50,0,0,0.3);
        position: relative;
        padding-left: 16px;
      }
      .survivor-item:last-child { border-bottom: none; }
      .survivor-item::before {
        content: '';
        position: absolute;
        left: 0;
        top: 10px;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #cc0000;
        box-shadow: 0 0 6px rgba(200,0,0,0.8);
        animation: dotBlink 2s ease-in-out infinite;
      }
      .survivor-item.wncore::before { background: #00cc44; box-shadow: 0 0 6px rgba(0,200,70,0.8); }
      .survivor-item.fog::before { background: #ffcc00; box-shadow: 0 0 6px rgba(255,200,0,0.8); }
      .survivor-item.hostile::before { background: #ff0000; box-shadow: 0 0 8px rgba(255,0,0,1); animation: none; }
      @keyframes dotBlink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.3; }
      }

      .survivor-location {
        font-size: 0.36rem;
        color: #880000;
        margin-bottom: 2px;
      }
      .survivor-char {
        font-size: 0.3rem;
        color: #553333;
      }

      .user-item {
        padding: 6px 0;
        border-bottom: 1px solid rgba(50,0,0,0.3);
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .user-item:last-child { border-bottom: none; }
      .user-status {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #00cc44;
        box-shadow: 0 0 6px rgba(0,200,70,0.8);
        flex-shrink: 0;
      }
      .user-status.typing {
        background: #ffcc00;
        box-shadow: 0 0 6px rgba(255,200,0,0.8);
        animation: typingPulse 0.8s ease-in-out infinite;
      }
      @keyframes typingPulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }
      .user-name {
        font-size: 0.36rem;
        color: #00cc44;
        flex: 1;
      }

      @media(max-width: 768px) {
        .globe-body { flex-direction: column; }
        .globe-sidebar { width: 100%; border-left: none; border-top: 1px solid #1a0000; max-height: 250px; }
        .globe-canvas-container { min-height: 350px; }
        .globe-timeline { width: 95%; padding: 10px; }
        .timeline-marks { font-size: 0.24rem; }
      }
    `;
    document.head.appendChild(style);
  }

  function drawGlobe() {
    if (!globeCanvas || !ctx) return;

    const W = globeCanvas.width;
    const H = globeCanvas.height;
    const centerX = W / 2;
    const centerY = H / 2;
    const radius = Math.min(W, H) * 0.38;

    ctx.clearRect(0, 0, W, H);

    // Space background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (let i = 0; i < 100; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.6})`;
      const x = (i * 67 + rotationAngle * 2) % W;
      const y = (i * 103) % H;
      ctx.fillRect(x, y, 1, 1);
    }

    // Earth sphere
    const earthGrad = ctx.createRadialGradient(
      centerX - radius * 0.3,
      centerY - radius * 0.3,
      radius * 0.1,
      centerX,
      centerY,
      radius
    );
    earthGrad.addColorStop(0, 'rgba(80,0,0,0.9)');
    earthGrad.addColorStop(0.5, 'rgba(40,0,0,0.95)');
    earthGrad.addColorStop(1, 'rgba(10,0,0,1)');
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fillStyle = earthGrad;
    ctx.fill();

    // Grid lines (latitude/longitude)
    ctx.strokeStyle = 'rgba(100,0,0,0.25)';
    ctx.lineWidth = 0.5;
    for (let i = -90; i <= 90; i += 30) {
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 5) {
        const coords = project3D(i, lon + rotationAngle, radius, centerX, centerY);
        if (coords.visible) {
          if (lon === -180) ctx.moveTo(coords.x, coords.y);
          else ctx.lineTo(coords.x, coords.y);
        }
      }
      ctx.stroke();
    }
    for (let lon = -180; lon <= 180; lon += 30) {
      ctx.beginPath();
      for (let lat = -90; lat <= 90; lat += 5) {
        const coords = project3D(lat, lon + rotationAngle, radius, centerX, centerY);
        if (coords.visible) {
          if (lat === -90) ctx.moveTo(coords.x, coords.y);
          else ctx.lineTo(coords.x, coords.y);
        }
      }
      ctx.stroke();
    }

    // Signal strength waves (88.7 FM)
    const signalPulse = Math.sin(Date.now() * 0.003) * 0.5 + 0.5;
    SIGNAL_ZONES.forEach(zone => {
      const coords = project3D(zone.lat, zone.lon + rotationAngle, radius, centerX, centerY);
      if (coords.visible) {
        for (let i = 1; i <= 3; i++) {
          const waveRadius = (zone.radius / 15) * i * (0.7 + signalPulse * 0.3);
          ctx.strokeStyle = `rgba(0,200,70,${zone.strength * 0.3 / i})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(coords.x, coords.y, waveRadius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    });

    // Red infection zones (pulsing blobs)
    const pulse = Math.sin(Date.now() * 0.002) * 0.5 + 0.5;
    const infZones = [
      { lat: 30, lon: 80, size: 60 },
      { lat: 50, lon: 10, size: 45 },
      { lat: -20, lon: -60, size: 50 },
      { lat: 10, lon: 110, size: 55 },
    ];
    infZones.forEach(zone => {
      const coords = project3D(zone.lat, zone.lon + rotationAngle, radius, centerX, centerY);
      if (coords.visible) {
        const zoneGrad = ctx.createRadialGradient(coords.x, coords.y, 0, coords.x, coords.y, zone.size * pulse);
        zoneGrad.addColorStop(0, 'rgba(200,0,0,0.4)');
        zoneGrad.addColorStop(1, 'rgba(200,0,0,0)');
        ctx.fillStyle = zoneGrad;
        ctx.beginPath();
        ctx.arc(coords.x, coords.y, zone.size * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Obsedia rain
    obsediaRainDrops.forEach(drop => {
      const coords = project3D(drop.lat, drop.lon + rotationAngle, radius, centerX, centerY);
      if (coords.visible) {
        ctx.strokeStyle = `rgba(10,10,10,${drop.opacity})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(coords.x, coords.y);
        ctx.lineTo(coords.x, coords.y + drop.length);
        ctx.stroke();
      }
      
      // Move rain down
      drop.lat -= drop.speed * 0.3;
      if (drop.lat < -90) drop.lat = 90; // Reset to top
    });

    // Ghuul sightings (white pulsing dots)
    const now = Date.now();
    ghuulSightings.forEach(sighting => {
      const age = now - sighting.time;
      if (age < 600000) { // Show for 10 minutes
        const coords = project3D(sighting.lat, sighting.lon + rotationAngle, radius, centerX, centerY);
        if (coords.visible) {
          const opacity = Math.max(0, 1 - (age / 600000));
          const pulseSize = 4 + Math.sin(now * 0.01) * 2;
          
          ctx.fillStyle = `rgba(255,255,255,${opacity * sighting.intensity})`;
          ctx.beginPath();
          ctx.arc(coords.x, coords.y, pulseSize, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.shadowColor = 'rgba(255,255,255,0.8)';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(coords.x, coords.y, pulseSize, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    });

    // Survivor location dots
    LOCATIONS.forEach(loc => {
      if (loc.lat === null || loc.day > timelineDay) return; // Skip moon and future locations
      const coords = project3D(loc.lat, loc.lon + rotationAngle, radius, centerX, centerY);
      if (coords.visible) {
        let color = '#cc0000';
        let size = 4;
        
        if (loc.type === 'wncore') color = '#00cc44';
        else if (loc.type === 'fog') color = '#ffcc00';
        else if (loc.type === 'hostile') color = '#ff0000';

        // Check if location has active user
        const hasActiveUser = activeUsers.some(u => 
          Math.abs(u.lat - loc.lat) < 0.1 && Math.abs(u.lon - loc.lon) < 0.1
        );
        if (hasActiveUser) {
          size = 6;
          // Blinking ring for active users
          if (Math.sin(Date.now() * 0.008) > 0) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(coords.x, coords.y, 10, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Highlight hovered location
        if (hoveredLocation === loc) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(coords.x, coords.y, 12, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Dot
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(coords.x, coords.y, size, 0, Math.PI * 2);
        ctx.fill();

        // Glow
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(coords.x, coords.y, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Blinking effect for WNCORE
        if (loc.type === 'wncore' && Math.sin(Date.now() * 0.005) > 0) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(coords.x, coords.y, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    });

    // Atmosphere glow
    const atmGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.95, centerX, centerY, radius * 1.15);
    atmGrad.addColorStop(0, 'rgba(200,0,0,0)');
    atmGrad.addColorStop(1, 'rgba(200,0,0,0.15)');
    ctx.fillStyle = atmGrad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Rotate
    rotationAngle += 0.3;
    if (rotationAngle >= 360) rotationAngle = 0;

    animFrame = requestAnimationFrame(drawGlobe);
  }

  function project3D(lat, lon, radius, cx, cy) {
    const latRad = (lat * Math.PI) / 180;
    const lonRad = (lon * Math.PI) / 180;
    
    const x = radius * Math.cos(latRad) * Math.sin(lonRad);
    const y = radius * Math.sin(latRad);
    const z = radius * Math.cos(latRad) * Math.cos(lonRad);
    
    return {
      x: cx + x,
      y: cy - y,
      visible: z > 0
    };
  }

  function populateSidebar() {
    // News feed
    const newsList = document.getElementById('globe-news-list');
    if (newsList) {
      newsList.innerHTML = newsFeeds.map(news => {
        const minutesAgo = Math.floor((Date.now() - news.timestamp) / 60000);
        return `
          <div class="news-item ${news.priority}">
            <div class="news-headline">${news.text}</div>
            <div class="news-time">${minutesAgo === 0 ? 'Just now' : minutesAgo + 'm ago'}</div>
          </div>
        `;
      }).join('') || '<div style="color:#553333;font-size:0.32rem;padding:8px 0;">Waiting for broadcasts...</div>';
    }

    // Infection rates
    const infList = document.getElementById('globe-infection-list');
    if (infList) {
      infList.innerHTML = INFECTION_DATA.map(d => `
        <div class="infection-item">
          <div class="infection-region">${d.region}</div>
          <div class="infection-data">
            Zombies: ${d.zombies} | Infected: ${d.infected}<br>
            Immune: ${d.immune} | Ghuuls: ${d.ghuuls}
          </div>
        </div>
      `).join('');
    }

    // Ghuul sightings
    const ghuulList = document.getElementById('globe-ghuul-list');
    if (ghuulList) {
      const now = Date.now();
      const recentSightings = ghuulSightings.filter(s => now - s.time < 600000);
      ghuulList.innerHTML = recentSightings.map(s => {
        const minutesAgo = Math.floor((now - s.time) / 60000);
        // Find closest location
        let locationName = 'Unknown Location';
        LOCATIONS.forEach(loc => {
          if (Math.abs(loc.lat - s.lat) < 5 && Math.abs(loc.lon - s.lon) < 5) {
            locationName = loc.name;
          }
        });
        return `
          <div class="ghuul-item">
            <div class="ghuul-location">${locationName}</div>
            <div class="ghuul-time">${minutesAgo}m ago • Intensity: ${Math.round(s.intensity * 100)}%</div>
          </div>
        `;
      }).join('') || '<div style="color:#553333;font-size:0.32rem;padding:8px 0;">No recent sightings</div>';
    }

    // Survivors (filtered by timeline)
    const survList = document.getElementById('globe-survivor-list');
    if (survList) {
      const visibleLocs = LOCATIONS.filter(l => l.day <= timelineDay);
      survList.innerHTML = visibleLocs.map(loc => `
        <div class="survivor-item ${loc.type}">
          <div class="survivor-location">${loc.name}</div>
          <div class="survivor-char">${loc.char}</div>
        </div>
      `).join('');
    }

    // Active users
    const userList = document.getElementById('globe-active-users');
    if (userList) {
      userList.innerHTML = activeUsers.map(u => `
        <div class="user-item">
          <div class="user-status ${u.status}"></div>
          <div class="user-name">${u.username}</div>
        </div>
      `).join('') || '<div style="color:#553333;font-size:0.32rem;padding:8px 0;">No users online</div>';
    }

    // Counts
    const visibleLocs = LOCATIONS.filter(l => l.lat !== null && l.day <= timelineDay);
    const wncoreCount = visibleLocs.filter(l => l.type === 'wncore').length;
    document.getElementById('globe-loc-count').textContent = visibleLocs.length;
    document.getElementById('globe-wncore-count').textContent = wncoreCount;
    document.getElementById('globe-user-count').textContent = activeUsers.length;
  }

  window.openGlobe = function() {
    const modal = document.getElementById('globe-modal');
    if (modal) {
      modal.classList.add('open');
      isOpen = true;
      globeCanvas = document.getElementById('globe-canvas');
      ctx = globeCanvas?.getContext('2d');
      
      // Initialize data
      initGhuulSightings();
      simulateActiveUsers();
      initObsediaRain();
      
      // Generate initial news
      for (let i = 0; i < 4; i++) {
        newsFeeds.push(generateNewsHeadline());
      }
      
      populateSidebar();
      setupEventListeners();
      
      if (globeCanvas && ctx) drawGlobe();
    }
  };

  window.closeGlobe = function() {
    const modal = document.getElementById('globe-modal');
    if (modal) {
      modal.classList.remove('open');
      isOpen = false;
      if (animFrame) cancelAnimationFrame(animFrame);
    }
  };

  // Simulate real-time Ghuul sighting updates
  setInterval(() => {
    if (isOpen && Math.random() > 0.7) {
      const randomLoc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
      if (randomLoc.lat !== null) {
        ghuulSightings.push({
          lat: randomLoc.lat + (Math.random() - 0.5) * 5,
          lon: randomLoc.lon + (Math.random() - 0.5) * 5,
          time: Date.now(),
          intensity: 0.5 + Math.random() * 0.5
        });
        // Keep only recent sightings
        ghuulSightings = ghuulSightings.filter(s => Date.now() - s.time < 600000);
        populateSidebar();
      }
    }
  }, 30000); // Every 30 seconds

  // Simulate random news broadcasts
  setInterval(() => {
    if (isOpen && Math.random() > 0.5) {
      addRandomNews();
    }
  }, 15000); // Every 15 seconds

  // Simulate random survivor activity changes
  setInterval(() => {
    if (isOpen && Math.random() > 0.6) {
      const newUser = Math.random() > 0.5 ? 
        { lat: Math.random() * 180 - 90, lon: Math.random() * 360 - 180, username: 'User' + Math.floor(Math.random() * 9999), status: 'online', lastSeen: Date.now() } :
        activeUsers[Math.floor(Math.random() * activeUsers.length)];
      
      if (newUser && !activeUsers.find(u => u.username === newUser.username)) {
        activeUsers.unshift(newUser);
        if (activeUsers.length > 5) activeUsers.pop();
      }
      populateSidebar();
    }
  }, 20000); // Every 20 seconds

  // Init
  document.addEventListener('DOMContentLoaded', () => {
    createGlobeUI();
  });

})();
