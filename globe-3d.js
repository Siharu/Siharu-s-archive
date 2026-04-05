/**
 * SIHARU INTERACTIVE 3D GLOBE
 * Canvas-based 3D sphere + Real-time data overlay
 * Shows: Survivor locations, WNCORE bases, Ghuul sightings, Obsedia zones, Signal coverage
 */

(function() {
  
  // ════════════════════════════════════════════════════════
  // CONFIG & STATE
  // ════════════════════════════════════════════════════════
  
  const config = {
    lat: 0,
    lng: 0,
    autoSpin: true,
    zoom: 0
  };

  let canvas, ctx;
  let world;
  let rX = 0, rY = 0;
  let dragX, dragY, dragLat, dragLng;
  let isMouseDown = false;
  let isTweening = false;

  // Map data from currentnews-globe.js
  let mapData = {
    locations: [],
    ghuulSightings: [],
    obsediaZones: [],
    signalZones: [],
    infectionData: []
  };

  // ════════════════════════════════════════════════════════
  // INITIALIZATION
  // ════════════════════════════════════════════════════════

  function init() {
    setupDOM();
    setupCanvas();
    loadMapData();
    setupEventListeners();
    animate();
  }

  function setupDOM() {
    world = document.querySelector('.world');
    if (!world) {
      console.error('Globe DOM not found');
      return;
    }
  }

  function setupCanvas() {
    canvas = document.createElement('canvas');
    canvas.id = 'globe-canvas';
    canvas.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 5;
    `;
    world.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  function resizeCanvas() {
    canvas.width = world.offsetWidth;
    canvas.height = world.offsetHeight;
  }

  function loadMapData() {
    // Try to load from localStorage (set by admin)
    const stored = localStorage.getItem('siharu_mapdata');
    if (stored) {
      try {
        mapData = JSON.parse(stored);
      } catch (e) {
        console.error('Failed to parse map data');
        loadDefaultMapData();
      }
    } else {
      loadDefaultMapData();
    }
  }

  function loadDefaultMapData() {
    mapData = {
      locations: [
        { lat: 23.8103, lon: 90.4125, name: 'Dhaka, Bangladesh', type: 'survivor', char: 'Som25, Suhana, Tariq' },
        { lat: 35.6762, lon: 139.6503, name: 'Tokyo, Japan', type: 'survivor', char: 'Yuki.12' },
        { lat: 40.7128, lon: -74.0060, name: 'New York, USA', type: 'survivor', char: 'Add1s0n17' },
        { lat: 59.3293, lon: 18.0686, name: 'Stockholm, Sweden', type: 'wncore', char: 'Lars_09 (WNCORE)' },
        { lat: 64.2008, lon: -149.4937, name: 'Alaska, USA', type: 'wncore', char: 'Zahara.18 (Gov HQ)' },
        { lat: 3.1390, lon: 101.6869, name: 'Kuala Lumpur, Malaysia', type: 'wncore', char: 'Ji-Woo.04' },
        { lat: 52.5200, lon: 13.4050, name: 'Berlin, Germany', type: 'fog', char: 'Fog Zone' },
        { lat: -90, lon: 0, name: 'Antarctica', type: 'hostile', char: 'Blood Pact HQ' }
      ],
      ghuulSightings: [
        { lat: 40.7128, lon: -74.0060, time: Date.now() - 120000, intensity: 0.8, variant: 'Standard' },
        { lat: 51.5074, lon: -0.1278, time: Date.now() - 300000, intensity: 0.6, variant: 'Standard' },
        { lat: 35.6762, lon: 139.6503, time: Date.now() - 60000, intensity: 0.9, variant: 'Shiro Oni' }
      ],
      obsediaZones: [
        { lat: 27.7172, lon: 85.3240, active: true, name: 'Nepal', radius: 3 },
        { lat: 23.8103, lon: 90.4125, active: true, name: 'Bangladesh', radius: 2.5 }
      ],
      signalZones: [
        { lat: 59.3293, lon: 18.0686, strength: 0.9, radius: 800 },
        { lat: 64.2008, lon: -149.4937, strength: 0.95, radius: 1200 },
        { lat: 3.1390, lon: 101.6869, strength: 0.7, radius: 600 }
      ],
      infectionData: [
        { region: 'Global', zombies: '64%', infected: '26%', immune: '8.28%', ghuuls: 173 }
      ]
    };
  }

  function setupEventListeners() {
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('touchstart', touchPass(onMouseDown));
    canvas.addEventListener('touchmove', touchPass(onMouseMove));
    canvas.addEventListener('touchend', touchPass(onMouseUp));
  }

  function touchPass(func) {
    return function(evt) {
      evt.preventDefault();
      func.call(this, {
        pageX: evt.changedTouches[0].pageX,
        pageY: evt.changedTouches[0].pageY
      });
    };
  }

  // ════════════════════════════════════════════════════════
  // MOUSE/TOUCH CONTROLS
  // ════════════════════════════════════════════════════════

  function onMouseDown(evt) {
    isMouseDown = true;
    dragX = evt.pageX;
    dragY = evt.pageY;
    dragLat = config.lat;
    dragLng = config.lng;
  }

  function onMouseMove(evt) {
    if (isMouseDown) {
      const dX = evt.pageX - dragX;
      const dY = evt.pageY - dragY;
      config.lat = clamp(dragLat + dY * 0.5, -90, 90);
      config.lng = clampLng(dragLng - dX * 0.5, -180, 180);
    }
  }

  function onMouseUp(evt) {
    isMouseDown = false;
  }

  // ════════════════════════════════════════════════════════
  // ANIMATION & RENDERING
  // ════════════════════════════════════════════════════════

  function animate() {
    requestAnimationFrame(animate);
    render();
  }

  function render() {
    if (config.autoSpin && !isMouseDown && !isTweening) {
      config.lng = clampLng(config.lng - 0.1);
    }

    rX = config.lat / 180 * Math.PI;
    rY = (clampLng(config.lng) - 270) / 180 * Math.PI;

    drawGlobe();
    drawOverlay();
  }

  function drawGlobe() {
    ctx.fillStyle = '#001a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const globeRadius = Math.min(canvas.width, canvas.height) / 3;

    // Draw sphere with gradient
    const gradient = ctx.createRadialGradient(cx - 30, cy - 30, globeRadius * 0.3, cx, cy, globeRadius);
    gradient.addColorStop(0, '#334455');
    gradient.addColorStop(0.7, '#223344');
    gradient.addColorStop(1, '#001133');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle grid effect
    ctx.strokeStyle = 'rgba(100, 150, 200, 0.1)';
    ctx.lineWidth = 0.5;
    for (let i = -180; i <= 180; i += 30) {
      const proj = latLonToXY(i, 0, cx, cy, globeRadius);
      if (proj.visible) {
        if (i === -180 || i === 180) continue;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 1, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Halo effect
    ctx.strokeStyle = 'rgba(200, 0, 0, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawOverlay() {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const globeRadius = Math.min(canvas.width, canvas.height) / 3;

    // Draw obsedia zones
    drawObsediaZones(cx, cy, globeRadius);

    // Draw signal zones
    drawSignalZones(cx, cy, globeRadius);

    // Draw ghuul sightings
    drawGhuulSightings(cx, cy, globeRadius);

    // Draw locations
    drawLocations(cx, cy, globeRadius);
  }

  function latLonToXY(lon, lat, cx, cy, radius) {
    // Project lat/lon onto 3D sphere, then rotate
    const phi = (lon + 180) * Math.PI / 180;
    const theta = (90 - lat) * Math.PI / 180;

    let x = Math.sin(theta) * Math.cos(phi);
    let y = Math.sin(theta) * Math.sin(phi);
    let z = Math.cos(theta);

    // Apply rotations
    let x0 = x * Math.cos(rY) - z * Math.sin(rY);
    let z0 = z * Math.cos(rY) + x * Math.sin(rY);
    let y0 = y * Math.cos(-rX) - z0 * Math.sin(-rX);
    z0 = z0 * Math.cos(-rX) + y * Math.sin(-rX);

    // Only show if visible (facing camera)
    if (z0 > -0.3) {
      return {
        x: cx + x0 * radius,
        y: cy + y0 * radius,
        visible: true,
        depth: z0
      };
    }
    return { visible: false };
  }

  function drawObsediaZones(cx, cy, radius) {
    mapData.obsediaZones.forEach(zone => {
      const proj = latLonToXY(zone.lon, zone.lat, cx, cy, radius);
      if (!proj.visible) return;

      const size = zone.radius * 8;
      ctx.fillStyle = 'rgba(255, 100, 0, 0.1)';
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, size, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 100, 0, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#ff6600';
      ctx.font = 'bold 9px Space Mono';
      ctx.textAlign = 'center';
      ctx.fillText(zone.name, proj.x, proj.y - size - 5);
    });
  }

  function drawSignalZones(cx, cy, radius) {
    mapData.signalZones.forEach(zone => {
      const proj = latLonToXY(zone.lon, zone.lat, cx, cy, radius);
      if (!proj.visible) return;

      const size = (zone.radius / 1000) * 30;
      ctx.strokeStyle = `rgba(0, 200, 255, ${zone.strength * 0.3})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, size, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  function drawGhuulSightings(cx, cy, radius) {
    mapData.ghuulSightings.forEach(sighting => {
      const proj = latLonToXY(sighting.lon, sighting.lat, cx, cy, radius);
      if (!proj.visible) return;

      const age = Date.now() - sighting.time;
      const alpha = Math.max(0, 1 - age / 600000); // Fade after 10 min
      const intensity = alpha * sighting.intensity;

      // Heat glow
      ctx.fillStyle = `rgba(255, 0, 0, ${intensity * 0.25})`;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, 12, 0, Math.PI * 2);
      ctx.fill();

      // Core dot
      ctx.fillStyle = `rgba(255, 50, 50, ${intensity})`;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Pulse ring
      ctx.strokeStyle = `rgba(255, 0, 0, ${intensity * 0.5})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  function drawLocations(cx, cy, radius) {
    mapData.locations.forEach(loc => {
      if (loc.lat === null || loc.lon === null) return;
      const proj = latLonToXY(loc.lon, loc.lat, cx, cy, radius);
      if (!proj.visible) return;

      const colors = {
        'survivor': '#cccccc',
        'wncore': '#00ff00',
        'military': '#ffff00',
        'hostile': '#ff0000',
        'safe': '#0099ff',
        'research': '#ff99ff',
        'fog': '#666666',
        'moon': '#ffffff'
      };

      const color = colors[loc.type] || '#999999';
      
      // Glow behind dot (semi-transparent version)
      const glowColor = color.replace('#', '#88').toLowerCase();
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, 6, 0, Math.PI * 2);
      ctx.fill();

      // Main dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Ring outline
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, 4, 0, Math.PI * 2);
      ctx.stroke();

      // Label on hover/top
      if (proj.depth > 0.5) {
        ctx.fillStyle = color;
        ctx.font = '7px Space Mono';
        ctx.textAlign = 'center';
        ctx.fillText(loc.name.split(',')[0], proj.x, proj.y - 12);
      }
    });
  }

  // ════════════════════════════════════════════════════════
  // UTILITIES & PUBLIC API
  // ════════════════════════════════════════════════════════

  function clamp(x, min, max) {
    return x < min ? min : x > max ? max : x;
  }

  function clampLng(lng) {
    return ((lng + 180) % 360) - 180;
  }

  window.SiharuGlobe = {
    init,
    updateMapData(newData) {
      mapData = Object.assign(mapData, newData);
      localStorage.setItem('siharu_mapdata', JSON.stringify(mapData));
    },
    goTo(lat, lng) {
      config.lat = lat;
      config.lng = lng;
    },
    setSpin(enabled) {
      config.autoSpin = enabled;
    }
  };

  // Auto-init when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
