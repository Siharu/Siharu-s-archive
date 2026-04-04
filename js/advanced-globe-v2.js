// advanced-globe-v2.js — Enhanced global tracking system with admin control
// Real-time location sync, user presence, incident tracking, broadcast system

(function() {
  'use strict';

  // Global state
  const globeState = {
    isOpen: false,
    rotationAngle: 0,
    timelineDay: 180,
    canvas: null,
    ctx: null,
    animFrame: null,
    hoveredLocation: null,
    selectedLocations: new Set(),
    
    // Data from admin panel
    locations: JSON.parse(localStorage.getItem('admin_locations') || '[]'),
    users: JSON.parse(localStorage.getItem('admin_users') || '[]'),
    worldState: JSON.parse(localStorage.getItem('admin_world_state') || '{"day":180,"infection":64,"ghuuls":173,"immune":8.28,"obsedia":true,"fog":false}'),
    
    incidents: JSON.parse(localStorage.getItem('globe_incidents') || '[]'),
    broadcasts: JSON.parse(localStorage.getItem('globe_broadcasts') || '[]'),
  };

  // UI Configuration
  const UI = {
    colors: {
      survivor: '#ff00ff',
      wncore: '#00ff00',
      military: '#0099ff',
      hostile: '#ff0000',
      safe: '#ffff00',
      research: '#00ffff',
    },
    glows: {
      primary: '0 0 20px rgba(255,0,255,0.6)',
      secondary: '0 0 15px rgba(0,255,255,0.5)',
      danger: '0 0 20px rgba(255,0,0,0.7)',
    }
  };

  // ═════════════════════════════════════════════════════════════
  // INITIALIZATION
  // ═════════════════════════════════════════════════════════════

  function createGlobeUI() {
    // Trigger button
    const trigger = document.createElement('button');
    trigger.id = 'globe-trigger-btn';
    trigger.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; gap: 6px;">
        <div style="width: 36px; height: 36px; background: radial-gradient(circle at 30% 30%, rgba(255,0,255,0.8), rgba(100,0,100,0.6)); border-radius: 50%; border: 2px solid rgba(255,0,255,0.9); box-shadow: 0 0 15px rgba(255,0,255,0.6); position: relative;">
          <div style="position: absolute; inset: 4px; background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 3px); border-radius: 50%;"></div>
        </div>
        <span style="font-size: 10px; letter-spacing: 1px; color: rgba(255,0,255,0.8);">GLOBE</span>
      </div>
    `;
    trigger.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 1000;
      background: rgba(0,0,0,0.8);
      border: 2px solid rgba(255,0,255,0.5);
      padding: 12px;
      cursor: pointer;
      transition: all 150ms;
      border-radius: 4px;
      font-family: 'IBM Plex Mono', monospace;
    `;
    trigger.addEventListener('mouseenter', function() {
      this.style.transform = 'scale(1.1)';
      this.style.boxShadow = '0 0 20px rgba(255,0,255,0.8)';
    });
    trigger.addEventListener('mouseleave', function() {
      this.style.transform = 'scale(1)';
      this.style.boxShadow = 'none';
    });
    trigger.addEventListener('click', openGlobe);
    document.body.appendChild(trigger);

    // Modal
    const modal = document.createElement('div');
    modal.id = 'globe-modal';
    modal.innerHTML = buildGlobeHTML();
    modal.style.cssText = `
      display: none;
      position: fixed;
      inset: 0;
      z-index: 9500;
      background: rgba(0,0,0,0.95);
      align-items: center;
      justify-content: center;
      padding: 20px;
      font-family: 'IBM Plex Mono', monospace;
      color: #ffffff;
      animation: fadeIn 300ms ease-out;
    `;
    document.body.appendChild(modal);

    injectGlobeStyles();
    setupGlobeListeners();
  }

  function buildGlobeHTML() {
    return `
      <div style="width: min(1200px, 95vw); height: min(700px, 90vh); background: #000; border: 2px solid rgba(255,0,255,0.5); display: flex; flex-direction: column; box-shadow: 0 0 40px rgba(255,0,255,0.3); border-radius: 4px; overflow: hidden;">
        
        <!-- HEADER -->
        <div style="height: 50px; background: linear-gradient(180deg, rgba(20,0,40,1), rgba(0,0,0,1)); border-bottom: 1px solid rgba(255,0,255,0.3); display: flex; justify-content: space-between; align-items: center; padding: 0 20px;">
          <div style="font-size: 14px; font-weight: 700; letter-spacing: 2px; color: rgba(255,0,255,0.9);">🌍 GLOBAL SURVIVOR NETWORK v2</div>
          <button id="globe-close-btn" style="background: transparent; border: 1px solid rgba(255,0,0,0.5); color: rgba(255,0,0,0.7); padding: 6px 12px; cursor: pointer; font-size: 12px; transition: all 150ms;">CLOSE [X]</button>
        </div>
        
        <!-- MAIN CONTENT -->
        <div style="display: flex; flex: 1; overflow: hidden;">
          
          <!-- CANVAS -->
          <div style="flex: 1; position: relative; background: #000;">
            <canvas id="globe-canvas" style="display: block; width: 100%; height: 100%; cursor: crosshair;"></canvas>
            <div id="globe-tooltip" style="position: absolute; background: rgba(0,0,0,0.95); border: 2px solid rgba(255,0,255,0.7); padding: 12px; pointer-events: none; z-index: 9999; display: none; font-size: 10px; line-height: 1.6; max-width: 250px;"></div>
          </div>
          
          <!-- SIDEBAR -->
          <div style="width: 300px; background: rgba(0,0,0,0.8); border-left: 1px solid rgba(255,0,255,0.3); overflow-y: auto; display: flex; flex-direction: column; padding: 16px; gap: 16px;">
            
            <!-- STATS -->
            <div style="padding: 12px; background: rgba(255,0,255,0.08); border: 1px solid rgba(255,0,255,0.3); border-radius: 3px;">
              <div style="font-size: 9px; letter-spacing: 2px; color: rgba(0,255,0,0.8); margin-bottom: 8px;">⚡ WORLD STATUS</div>
              <div style="font-size: 10px; line-height: 1.8; color: rgba(200,200,200,0.8);">
                <div>Outbreak Day: <span id="globe-stat-day" style="color: rgba(255,0,255,0.9); font-weight: 600;">180</span></div>
                <div>Infection: <span id="globe-stat-infection" style="color: rgba(255,100,100,0.9); font-weight: 600;">64%</span></div>
                <div>Ghuuls: <span id="globe-stat-ghuuls" style="color: rgba(255,255,255,0.9); font-weight: 600;">173</span></div>
                <div>Survivors: <span id="globe-stat-survivors" style="color: rgba(0,255,0,0.9); font-weight: 600;">0</span></div>
              </div>
            </div>
            
            <!-- TIMELINE SLIDER -->
            <div>
              <div style="font-size: 9px; letter-spacing: 2px; color: rgba(255,0,255,0.7); margin-bottom: 8px;">OUTBREAK TIMELINE</div>
              <input type="range" id="globe-timeline-slider" min="0" max="365" value="180" style="width: 100%; cursor: pointer;">
            </div>
            
            <!-- BROADCASTS -->
            <div style="padding: 12px; background: rgba(255,100,0,0.08); border: 1px solid rgba(255,100,0,0.3); border-radius: 3px; max-height: 150px; overflow-y: auto;">
              <div style="font-size: 9px; letter-spacing: 2px; color: rgba(255,100,0,0.8); margin-bottom: 8px; text-shadow: 0 0 5px rgba(255,100,0,0.5);">📡 BROADCASTS</div>
              <div id="globe-broadcasts-list" style="font-size: 9px; line-height: 1.6; color: rgba(200,100,50,0.8);">
                <!-- Populated by JS -->
              </div>
            </div>
            
            <!-- INCIDENTS -->
            <div style="padding: 12px; background: rgba(255,0,0,0.08); border: 1px solid rgba(255,0,0,0.3); border-radius: 3px; max-height: 150px; overflow-y: auto;">
              <div style="font-size: 9px; letter-spacing: 2px; color: rgba(255,0,0,0.8); margin-bottom: 8px; text-shadow: 0 0 5px rgba(255,0,0,0.5);">⚠️ INCIDENTS</div>
              <div id="globe-incidents-list" style="font-size: 9px; line-height: 1.6; color: rgba(255,100,100,0.8);">
                <!-- Populated by JS -->
              </div>
            </div>
            
            <!-- ACTIVE USERS -->
            <div style="padding: 12px; background: rgba(0,255,0,0.08); border: 1px solid rgba(0,255,0,0.3); border-radius: 3px; max-height: 150px; overflow-y: auto;">
              <div style="font-size: 9px; letter-spacing: 2px; color: rgba(0,255,0,0.8); margin-bottom: 8px;">🟢 ONLINE USERS</div>
              <div id="globe-users-list" style="font-size: 9px; line-height: 1.8; color: rgba(100,255,100,0.8);">
                <!-- Populated by JS -->
              </div>
            </div>
          </div>
        </div>
        
        <!-- FOOTER -->
        <div style="height: 40px; background: rgba(0,0,0,0.8); border-top: 1px solid rgba(255,0,255,0.3); display: flex; align-items: center; padding: 0 20px; gap: 16px; font-size: 9px; color: rgba(150,150,150,0.8);">
          <span>Click location for details • Drag to rotate • Scroll to zoom (not impl.)</span>
          <div style="flex: 1;"></div>
          <span id="globe-fps">FPS: 60</span>
        </div>
      </div>
    `;
  }

  function injectGlobeStyles() {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeIn {
        from { opacity: 0; transform: scale(0.95); }
        to { opacity: 1; transform: scale(1); }
      }
      
      #globe-modal.open {
        display: flex !important;
      }
      
      #globe-canvas {
        background: #000;
      }
      
      #globe-tooltip {
        border-radius: 2px;
        box-shadow: 0 0 20px rgba(255,0,255,0.5);
      }
      
      input[type="range"] {
        width: 100%;
        height: 4px;
        background: rgba(255,0,255,0.2);
        border-radius: 2px;
        outline: none;
        -webkit-appearance: none;
      }
      
      input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 14px;
        height: 14px;
        background: rgba(255,0,255,0.9);
        border-radius: 50%;
        cursor: pointer;
        box-shadow: 0 0 10px rgba(255,0,255,0.7);
      }
      
      input[type="range"]::-moz-range-thumb {
        width: 14px;
        height: 14px;
        background: rgba(255,0,255,0.9);
        border-radius: 50%;
        cursor: pointer;
        border: none;
        box-shadow: 0 0 10px rgba(255,0,255,0.7);
      }
    `;
    document.head.appendChild(style);
  }

  function setupGlobeListeners() {
    document.getElementById('globe-close-btn').addEventListener('click', closeGlobe);
    document.getElementById('globe-modal').addEventListener('click', (e) => {
      if (e.target.id === 'globe-modal') closeGlobe();
    });
    document.getElementById('globe-timeline-slider').addEventListener('input', (e) => {
      globeState.timelineDay = parseInt(e.target.value);
      document.getElementById('globe-stat-day').textContent = globeState.timelineDay;
      updateGlobeSidebar();
    });
  }

  // ═════════════════════════════════════════════════════════════
  // CANVAS RENDERING
  // ═════════════════════════════════════════════════════════════

  function drawGlobe() {
    if (!globeState.ctx || !globeState.canvas) return;

    const canvas = globeState.canvas;
    const ctx = globeState.ctx;
    const W = canvas.width;
    const H = canvas.height;
    const centerX = W / 2;
    const centerY = H / 2;
    const radius = Math.min(W, H) * 0.35;

    // Clear
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Background stars
    for (let i = 0; i < 150; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.1 + Math.random() * 0.4})`;
      const x = (i * 73 + globeState.rotationAngle * 0.5) % W;
      const y = (i * 127) % H;
      ctx.fillRect(x, y, 1, 1);
    }

    // Earth sphere gradient
    const sphereGrad = ctx.createRadialGradient(
      centerX - radius * 0.2,
      centerY - radius * 0.2,
      radius * 0.1,
      centerX,
      centerY,
      radius
    );
    sphereGrad.addColorStop(0, 'rgba(80,0,80,0.9)');
    sphereGrad.addColorStop(0.5, 'rgba(40,0,80,0.95)');
    sphereGrad.addColorStop(1, 'rgba(10,0,30,1)');
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fillStyle = sphereGrad;
    ctx.fill();

    // Grid
    drawGrid(ctx, centerX, centerY, radius);

    // Infection zones
    drawInfectionZones(ctx, centerX, centerY, radius);

    // Obsedia rain
    drawObsedia(ctx, centerX, centerY, radius);

    // Locations
    drawLocations(ctx, centerX, centerY, radius);

    // Users
    drawUsers(ctx, centerX, centerY, radius);

    // Incidents
    drawIncidents(ctx, centerX, centerY, radius);

    // Atmosphere
    const atmGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.9, centerX, centerY, radius * 1.2);
    atmGrad.addColorStop(0, 'rgba(255,0,255,0)');
    atmGrad.addColorStop(1, 'rgba(255,0,255,0.15)');
    ctx.fillStyle = atmGrad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Rotate
    globeState.rotationAngle += 0.2;
    if (globeState.rotationAngle >= 360) globeState.rotationAngle = 0;

    globeState.animFrame = requestAnimationFrame(drawGlobe);
  }

  function drawGrid(ctx, cx, cy, r) {
    ctx.strokeStyle = 'rgba(255,0,255,0.15)';
    ctx.lineWidth = 0.5;
    
    // Latitude lines
    for (let lat = -90; lat <= 90; lat += 30) {
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 5) {
        const coords = project3D(lat, lon + globeState.rotationAngle, r, cx, cy);
        if (coords.visible) {
          if (lon === -180) ctx.moveTo(coords.x, coords.y);
          else ctx.lineTo(coords.x, coords.y);
        }
      }
      ctx.stroke();
    }
    
    // Longitude lines
    for (let lon = -180; lon <= 180; lon += 30) {
      ctx.beginPath();
      for (let lat = -90; lat <= 90; lat += 5) {
        const coords = project3D(lat, lon + globeState.rotationAngle, r, cx, cy);
        if (coords.visible) {
          if (lat === -90) ctx.moveTo(coords.x, coords.y);
          else ctx.lineTo(coords.x, coords.y);
        }
      }
      ctx.stroke();
    }
  }

  function drawInfectionZones(ctx, cx, cy, r) {
    const pulse = Math.sin(Date.now() * 0.002) * 0.5 + 0.5;
    const zones = [
      { lat: 27, lon: 85, size: 80 },
      { lat: 50, lon: 10, size: 60 },
      { lat: -20, lon: -60, size: 70 },
      { lat: 10, lon: 110, size: 65 },
    ];
    
    zones.forEach(zone => {
      const coords = project3D(zone.lat, zone.lon + globeState.rotationAngle, r, cx, cy);
      if (coords.visible) {
        const zoneGrad = ctx.createRadialGradient(coords.x, coords.y, 0, coords.x, coords.y, zone.size * pulse);
        zoneGrad.addColorStop(0, 'rgba(255,0,0,0.3)');
        zoneGrad.addColorStop(1, 'rgba(255,0,0,0)');
        ctx.fillStyle = zoneGrad;
        ctx.beginPath();
        ctx.arc(coords.x, coords.y, zone.size * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function drawObsedia(ctx, cx, cy, r) {
    if (!globeState.worldState.obsedia) return;
    
    ctx.strokeStyle = 'rgba(10,10,10,0.4)';
    ctx.lineWidth = 1;
    
    for (let i = 0; i < 80; i++) {
      const lat = Math.random() * 180 - 90;
      const lon = Math.random() * 360 - 180;
      const coords = project3D(lat, lon + globeState.rotationAngle, r, cx, cy);
      
      if (coords.visible) {
        const length = 3 + Math.random() * 5;
        ctx.beginPath();
        ctx.moveTo(coords.x, coords.y);
        ctx.lineTo(coords.x, coords.y + length);
        ctx.stroke();
      }
    }
  }

  function drawLocations(ctx, cx, cy, r) {
    globeState.locations.forEach(loc => {
      if (loc.lat === null || loc.day > globeState.timelineDay) return;
      
      const coords = project3D(loc.lat, loc.lon + globeState.rotationAngle, r, cx, cy);
      if (!coords.visible) return;
      
      const color = UI.colors[loc.type] || '#ffffff';
      const size = globeState.selectedLocations.has(loc.name) ? 8 : 5;
      
      // Main dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, size, 0, Math.PI * 2);
      ctx.fill();
      
      // Glow
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, size, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // Hovered highlight
      if (globeState.hoveredLocation === loc) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(coords.x, coords.y, 15, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }

  function drawUsers(ctx, cx, cy, r) {
    globeState.users.forEach(user => {
      const lat = Math.random() * 180 - 90;
      const lon = Math.random() * 360 - 180;
      const coords = project3D(lat, lon + globeState.rotationAngle, r, cx, cy);
      
      if (!coords.visible) return;
      
      // Status-based color
      let color = '#00ff00';
      if (user.status === 'idle') color = '#ffff00';
      if (user.status === 'offline') color = '#666666';
      
      // Blinking dot
      const opacity = Math.sin(Date.now() * 0.006) > 0 ? 1 : 0.3;
      ctx.fillStyle = color.replace(')', `,${opacity})`).replace('rgb', 'rgba');
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, 4, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function drawIncidents(ctx, cx, cy, r) {
    const now = Date.now();
    globeState.incidents.forEach(incident => {
      if (now - incident.time > 600000) return; // 10 minutes
      
      const coords = project3D(incident.lat, incident.lon + globeState.rotationAngle, r, cx, cy);
      if (!coords.visible) return;
      
      const age = now - incident.time;
      const opacity = 1 - (age / 600000);
      const size = 4 + Math.sin(now * 0.01) * 2;
      
      ctx.fillStyle = `rgba(255,0,0,${opacity * 0.8})`;
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, size, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowColor = `rgba(255,0,0,${opacity})`;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, size, 0, Math.PI * 2);
      ctx.fill();
    });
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

  // ═════════════════════════════════════════════════════════════
  // SIDEBAR UPDATES
  // ═════════════════════════════════════════════════════════════

  function updateGlobeSidebar() {
    updateBroadcasts();
    updateIncidents();
    updateUsers();
  }

  function updateBroadcasts() {
    const list = document.getElementById('globe-broadcasts-list');
    const recent = globeState.broadcasts.slice(-3).reverse();
    
    list.innerHTML = recent.length === 0 
      ? '<div style="color: rgba(100,100,100,0.6);">No broadcasts</div>'
      : recent.map(b => `<div style="margin-bottom: 6px; border-bottom: 1px solid rgba(255,100,0,0.2); padding-bottom: 6px;">${b.message}</div>`).join('');
  }

  function updateIncidents() {
    const list = document.getElementById('globe-incidents-list');
    const now = Date.now();
    const active = globeState.incidents.filter(i => now - i.time < 600000).slice(-3).reverse();
    
    list.innerHTML = active.length === 0
      ? '<div style="color: rgba(100,100,100,0.6);">No active incidents</div>'
      : active.map(i => `<div style="margin-bottom: 6px;">⚠️ ${i.type}</div>`).join('');
  }

  function updateUsers() {
    const list = document.getElementById('globe-users-list');
    const active = globeState.users.filter(u => u.status !== 'offline');
    
    list.innerHTML = active.length === 0
      ? '<div style="color: rgba(100,100,100,0.6);">No online users</div>'
      : active.map(u => `<div>● ${u.name}</div>`).join('');
  }

  // ═════════════════════════════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════════════════════════════

  window.openGlobe = function() {
    const modal = document.getElementById('globe-modal');
    modal.classList.add('open');
    globeState.isOpen = true;
    
    globeState.canvas = document.getElementById('globe-canvas');
    if (!globeState.canvas) {
      setTimeout(() => {
        globeState.canvas = document.getElementById('globe-canvas');
        if (globeState.canvas) {
          globeState.canvas.width = globeState.canvas.offsetWidth;
          globeState.canvas.height = globeState.canvas.offsetHeight;
          globeState.ctx = globeState.canvas.getContext('2d');
          drawGlobe();
        }
      }, 100);
      return;
    }
    
    globeState.canvas.width = globeState.canvas.offsetWidth;
    globeState.canvas.height = globeState.canvas.offsetHeight;
    globeState.ctx = globeState.canvas.getContext('2d');
    
    updateGlobeSidebar();
    drawGlobe();
    
    // Mouse tracking
    globeState.canvas.addEventListener('mousemove', (e) => {
      const rect = globeState.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      
      let closest = null;
      let minDist = 20;
      
      globeState.locations.forEach(loc => {
        const coords = project3D(loc.lat, loc.lon + globeState.rotationAngle, 
          Math.min(globeState.canvas.width, globeState.canvas.height) * 0.35,
          globeState.canvas.width / 2,
          globeState.canvas.height / 2
        );
        
        if (coords.visible) {
          const dist = Math.sqrt((coords.x - mouseX) ** 2 + (coords.y - mouseY) ** 2);
          if (dist < minDist) {
            minDist = dist;
            closest = loc;
          }
        }
      });
      
      if (closest) {
        globeState.hoveredLocation = closest;
        const tooltip = document.getElementById('globe-tooltip');
        tooltip.innerHTML = `
          <div style="color: rgba(255,0,255,0.9); font-weight: 600; margin-bottom: 6px;">${closest.name}</div>
          <div style="font-size: 9px; color: rgba(150,150,150,0.8);">
            Type: ${closest.type}<br>
            ${closest.lat.toFixed(4)}°, ${closest.lon.toFixed(4)}°<br>
            ${closest.description || ''}
          </div>
        `;
        tooltip.style.display = 'block';
        tooltip.style.left = (e.clientX - rect.left + 15) + 'px';
        tooltip.style.top = (e.clientY - rect.top + 15) + 'px';
      } else {
        globeState.hoveredLocation = null;
        document.getElementById('globe-tooltip').style.display = 'none';
      }
    });
  };

  window.closeGlobe = function() {
    const modal = document.getElementById('globe-modal');
    modal.classList.remove('open');
    globeState.isOpen = false;
    if (globeState.animFrame) cancelAnimationFrame(globeState.animFrame);
  };

  // Add location from admin panel
  window.globeAddLocation = function(location) {
    globeState.locations.push(location);
    localStorage.setItem('admin_locations', JSON.stringify(globeState.locations));
  };

  // Add incident
  window.globeAddIncident = function(type, lat, lon) {
    globeState.incidents.push({ type, lat, lon, time: Date.now() });
    localStorage.setItem('globe_incidents', JSON.stringify(globeState.incidents));
  };

  // Add broadcast
  window.globeAddBroadcast = function(message) {
    globeState.broadcasts.push({ message, time: Date.now() });
    localStorage.setItem('globe_broadcasts', JSON.stringify(globeState.broadcasts));
    updateGlobeSidebar();
  };

  // Initialize on load
  document.addEventListener('DOMContentLoaded', createGlobeUI);

  // Sync data periodically
  setInterval(() => {
    if (globeState.isOpen) {
      globeState.locations = JSON.parse(localStorage.getItem('admin_locations') || '[]');
      globeState.users = JSON.parse(localStorage.getItem('admin_users') || '[]');
      globeState.worldState = JSON.parse(localStorage.getItem('admin_world_state') || '{}');
    }
  }, 5000);

})();
