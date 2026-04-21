// ============================================================
// RNG CREDENTIALS
// ============================================================
const RNG_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function randStr(len) {
  let s = '';
  for (let i = 0; i < len; i++) s += RNG_CHARS[Math.floor(Math.random() * RNG_CHARS.length)];
  return s;
}
const RNG_USER = randStr(8 + Math.floor(Math.random() * 5));
const RNG_PASS = randStr(10 + Math.floor(Math.random() * 6));

// ============================================================
// LOADER + BOOT OVERLAY
// ============================================================
window.addEventListener("load", () => {
  const boot = document.getElementById("boot");
  if (!boot) return;

  const sigUser = document.getElementById('signal-user');
  const sigPass = document.getElementById('signal-pass');
  if (sigUser) sigUser.textContent = 'USER: ' + RNG_USER;
  if (sigPass) sigPass.textContent = 'PASS: ' + RNG_PASS;

  const increments = Array.from(document.querySelectorAll('.loader-increment'));
  const percentEl  = document.querySelector('.loader-percent');
  const loaderText = document.querySelector('.loader-text');

  if (!increments.length || !percentEl || !loaderText) {
    boot.style.opacity = "1";
    setTimeout(() => {
      boot.style.opacity = "0";
      setTimeout(() => { boot.style.display = "none"; }, 500);
    }, 1800);
    return;
  }

  const loaderLength = increments.length;
  const ratio = 100 / loaderLength;
  let loaded = 0;
  let currentInc = null;

  function formatPercent(val) {
    const rounded = Math.round(val * 10) / 10;
    let str = rounded.toFixed(1);
    if (val < 10) str = "  " + str;
    else if (val < 100) str = " " + str;
    return str + "%";
  }

  function updateDisplay() {
    percentEl.textContent = formatPercent(loaded);
    const newInc = Math.round(loaded / ratio);
    if (newInc !== currentInc && newInc < loaderLength) {
      currentInc = newInc;
      increments[currentInc].textContent = "█ ";
    }
  }

  const loading = setInterval(() => {
    if (loaded < 99.9) {
      loaded += 13.0;
      updateDisplay();
    } else {
      clearInterval(loading);
      loaderText.textContent = "Loaded";
      percentEl.textContent  = "100.0%";
      increments.forEach(inc => { if (inc.textContent.trim() === '') inc.textContent = "█ "; });
      setTimeout(() => {
        boot.classList.add('glitch-out');
        setTimeout(() => { boot.style.display = "none"; }, 500);
      }, 400);
    }
  }, 10);
});

// ============================================================
// NAVIGATION
// ============================================================
const enterBtn      = document.getElementById('enter-archive');
const heroSection   = document.getElementById('hero');
const loginScreen   = document.getElementById('login-screen');
const archiveSelect = document.getElementById('archive-select');

// "Enter Archives" shows the access-choice modal
if (enterBtn) {
  enterBtn.addEventListener('click', e => {
    e.preventDefault();
    show('access-choice');
  });
}

// ── show / hide helper ─────────────────────────────────────
function show(id) {
  hideAllScreens();
  const el = document.getElementById(id);
  if (el) el.style.display = 'flex';
}

function hideAllScreens() {
  const ids = ['hero', 'login-screen', 'archive-select', 'access-choice'];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function showHome() {
  hideAllFx();
  stopLoginStatic();
  hideAllScreens();
  if (heroSection) heroSection.style.display = 'flex';
}

// ============================================================
// ACCESS CHOICE HANDLERS
// ============================================================

// Called when the access-choice modal buttons are clicked
window.chooseVisitor = function(type) {
  if (type === 'network') {
    // Show login screen for authentication
    show('login-screen');
    startLoginStaticTimer();
    setTimeout(() => {
      const userInput = document.getElementById('login-user');
      if (userInput) userInput.focus();
    }, 150);
  } else if (type === 'external') {
    // External visitor — go straight to archive select
    loginSuccess();
  }
};

// ============================================================
// ACCESS CHOICE MODAL — inject if not present in DOM
// ============================================================
(function injectAccessChoiceModal() {
  if (document.getElementById('access-choice')) return; // already in HTML

  const modal = document.createElement('div');
  modal.id = 'access-choice';
  modal.style.cssText = `
    display: none;
    position: fixed;
    inset: 0;
    z-index: 8000;
    background: rgba(0,0,0,0.97);
    align-items: center;
    justify-content: center;
    padding: 20px;
    font-family: 'Space Mono', monospace;
  `;
  modal.innerHTML = `
    <div style="width:min(480px,96vw);background:#030000;border:1px solid #440000;border-top:3px solid #cc0000;">
      <!-- Header -->
      <div style="padding:20px 24px;background:#080000;border-bottom:1px solid #1a0000;">
        <div style="font-size:.36rem;color:#440000;letter-spacing:4px;margin-bottom:6px;">WNCORE NODE 09 — ACCESS REQUEST</div>
        <div style="font-family:'Anton',sans-serif;font-size:1.4rem;color:#fff;letter-spacing:4px;text-shadow:0 0 16px rgba(255,0,0,0.3);">IDENTIFY YOURSELF</div>
      </div>

      <!-- Body -->
      <div style="padding:24px;">
        <div style="font-size:.44rem;color:#553333;line-height:1.9;margin-bottom:24px;">
          Two access tiers are available.<br>
          Your choice determines what you can see.
        </div>

        <!-- Option A: Part of network -->
        <div id="choice-network" onclick="chooseVisitor('network')" style="
          border:1px solid #220000;border-left:3px solid #440000;
          padding:18px 20px;margin-bottom:12px;cursor:pointer;
          background:#040000;transition:.2s;
        " onmouseover="this.style.borderColor='#880000';this.style.borderLeftColor='#cc0000';"
           onmouseout="this.style.borderColor='#220000';this.style.borderLeftColor='#440000';">
          <div style="font-size:.42rem;color:#660000;letter-spacing:3px;margin-bottom:6px;">OPTION A</div>
          <div style="font-size:.65rem;color:#cc0000;letter-spacing:2px;margin-bottom:8px;">PART OF THE NETWORK</div>
          <div style="font-size:.4rem;color:#443333;line-height:1.7;">
            You know the credentials.<br>
            Full access. Restricted areas unlocked.<br>
            <span style="color:#330000;font-size:.34rem;">// Requires authentication</span>
          </div>
        </div>

        <!-- Option B: External visitor -->
        <div id="choice-external" onclick="chooseVisitor('external')" style="
          border:1px solid #1a0000;border-left:3px solid #1a0000;
          padding:18px 20px;cursor:pointer;
          background:#020000;transition:.2s;
        " onmouseover="this.style.borderColor='#330000';this.style.borderLeftColor='#440000';"
           onmouseout="this.style.borderColor='#1a0000';this.style.borderLeftColor='#1a0000';">
          <div style="font-size:.42rem;color:#330000;letter-spacing:3px;margin-bottom:6px;">OPTION B</div>
          <div style="font-size:.65rem;color:#553333;letter-spacing:2px;margin-bottom:8px;">EXTERNAL VISITOR</div>
          <div style="font-size:.4rem;color:#332222;line-height:1.7;">
            You found this place by accident.<br>
            Limited access. Clearance level: 0.<br>
            <span style="color:#220000;font-size:.34rem;">// No credentials required</span>
          </div>
        </div>

        <!-- Cancel -->
        <div style="text-align:center;margin-top:16px;">
          <button onclick="showHome()" style="
            background:transparent;border:none;color:#220000;
            font-family:'Space Mono',monospace;font-size:.36rem;
            cursor:pointer;letter-spacing:2px;padding:8px 16px;
          " onmouseover="this.style.color='#440000'" onmouseout="this.style.color='#220000'">
            ← GO BACK
          </button>
        </div>
      </div>

      <!-- Footer note -->
      <div style="padding:10px 24px;background:#040000;border-top:1px solid #0d0000;font-size:.3rem;color:#1a0000;letter-spacing:2px;">
        WNCORE NODE 09 · 88.7 FM · ALL TRANSMISSIONS MONITORED
      </div>
    </div>
  `;
  document.body.appendChild(modal);
})();

// ============================================================
// LOGIN SCREEN — TV STATIC ON TITLE AFTER 10s
// ============================================================
let loginStaticTimer  = null;
let loginStaticFrame  = null;
let loginStaticActive = false;

function startLoginStaticTimer() {
  clearTimeout(loginStaticTimer);
  loginStaticTimer = setTimeout(() => { activateLoginStatic(); }, 10000);
}

function activateLoginStatic() {
  loginStaticActive = true;
  const canvas = document.getElementById('login-static-canvas');
  const title  = document.getElementById('login-title');
  if (!canvas || !title) return;

  canvas.classList.add('active');
  title.classList.add('hidden');

  const ctx = canvas.getContext('2d');
  function drawStatic() {
    if (!loginStaticActive) return;
    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const imgData = ctx.createImageData(canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      d[i]   = v > 0 ? 180 + Math.random() * 75 : 0;
      d[i+1] = 0; d[i+2] = 0; d[i+3] = 200;
    }
    ctx.putImageData(imgData, 0, 0);
    loginStaticFrame = requestAnimationFrame(drawStatic);
  }
  drawStatic();
}

function stopLoginStatic() {
  loginStaticActive = false;
  if (loginStaticTimer) { clearTimeout(loginStaticTimer); loginStaticTimer = null; }
  if (loginStaticFrame) { cancelAnimationFrame(loginStaticFrame); loginStaticFrame = null; }
  const canvas = document.getElementById('login-static-canvas');
  const title  = document.getElementById('login-title');
  if (canvas) canvas.classList.remove('active');
  if (title)  title.classList.remove('hidden');
}

// ============================================================
// LOGIN LOGIC
// ============================================================
const loginSubmit = document.getElementById('login-submit');

if (loginSubmit) {
  loginSubmit.addEventListener('click', handleLogin);
  document.addEventListener('keydown', e => {
    if (loginScreen && loginScreen.style.display !== 'none' && e.key === 'Enter') handleLogin();
  });
}

// Back button from login screen to access choice
const loginBackBtn = document.getElementById('login-back');
if (loginBackBtn) {
  loginBackBtn.addEventListener('click', () => {
    stopLoginStatic();
    show('access-choice');
  });
}

// ============================================================
// ADMIN ACCESS SHORTCUT (Ctrl+Shift+A on desktop)
// ============================================================
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && e.key === 'A') {
    e.preventDefault();
    window.open('admin.html', '_blank');
  }
});

// ============================================================
// ADMIN ACCESS ON MOBILE (triple-tap logo)
// ============================================================
let logoTapCount = 0;
let logoTapTimer = null;
const logoEl = document.getElementById('logo-siharu');

if (logoEl) {
  const logoLink = logoEl.closest('a');
  logoEl.addEventListener('touchend', (e) => {
    logoTapCount++;
    if (logoTapCount === 1) {
      if (logoLink) e.preventDefault();
      logoTapTimer = setTimeout(() => {
        logoTapCount = 0;
        if (logoLink) logoLink.click();
      }, 600);
    }
    if (logoTapCount === 3) {
      e.preventDefault();
      clearTimeout(logoTapTimer);
      logoTapCount = 0;
      window.open('admin.html', '_blank');
    }
  });
}

function handleLogin() {
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-pass').value.trim();

  if (user === RNG_USER && pass === RNG_PASS) {
    if (Math.random() < 0.47) { loginSuccess(); return; }
    triggerFailEffect(); return;
  }

  if (Math.random() < 0.02) { loginSuccess(); return; }
  triggerFailEffect();
}

// ============================================================
// LOGIN SUCCESS — STRIPE REVEAL
// ============================================================
function loginSuccess() {
  stopLoginStatic();
  hideAllScreens();
  if (archiveSelect) {
    archiveSelect.style.display = 'block';
  }
  stripeReveal();

  // Award login clearance
  if (typeof window.awardLogin === 'function') window.awardLogin();
  if (typeof window.awardClearance === 'function') window.awardClearance('found_login_credentials');

  const falconDelay = Math.random() * 4000 + 500;
  setTimeout(triggerFalcon, falconDelay);
}

function stripeReveal() {
  const canvas = document.getElementById('stripe-canvas');
  if (!canvas) return;
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  const stripes = [];

  for (let i = 0; i < 80; i++) {
    const hue    = Math.round(Math.random() * 360);
    const color  = `hsl(${hue}, 80%, 65%)`;
    const height = Math.round(Math.random() * 12 + 2);
    const width  = Math.round(canvas.width / 10 + Math.random() * canvas.width / 8);
    const x      = Math.round((canvas.width + width) * Math.random() - width);
    const y      = Math.round(canvas.height * Math.random());
    const born   = performance.now() + Math.random() * 400;
    stripes.push({ x, y, width, height, color, born, life: 0 });
  }

  function drawStripes(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let allDead = true;
    for (const s of stripes) {
      if (now < s.born) { allDead = false; continue; }
      s.life = now - s.born;
      if (s.life > 300) continue;
      allDead = false;
      const progress = Math.min(s.life / 300, 1);
      const alpha    = 1 - Math.pow(progress, 2);
      const wobble   = Math.sin(s.life * 0.1) * 8;
      const shrinkW  = s.width * (1 - progress * 0.5);
      ctx.globalAlpha = alpha;
      ctx.fillStyle   = s.color;
      ctx.fillRect(s.x + wobble, s.y, shrinkW, s.height);
    }
    ctx.globalAlpha = 1;
    if (!allDead) requestAnimationFrame(drawStripes);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(drawStripes);
}

// --- Shadowy SVG Falcon ---
function triggerFalcon() {
  const logoEl = document.getElementById('logo-siharu');
  if (!logoEl) return;
  const originalHTML = logoEl.innerHTML;
  const falconSVG = `
    <span class="logo-falcon">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 60" width="60" height="30">
        <defs>
          <filter id="falcon-glow">
            <feGaussianBlur stdDeviation="3" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <path d="M55 28 C48 22 30 18 10 20 C20 24 35 26 42 30 C30 32 15 36 5 42 C18 38 38 36 50 35 C52 40 54 46 58 50 C60 44 60 38 58 33 C68 30 85 25 100 18 C85 20 70 24 60 28 Z"
              fill="#0a0a0a" filter="url(#falcon-glow)" opacity="0.95"/>
        <path d="M58 28 C70 18 90 8 115 5 C100 12 80 20 65 28 Z"
              fill="#111" filter="url(#falcon-glow)" opacity="0.9"/>
        <ellipse cx="54" cy="22" rx="7" ry="5" fill="#0d0d0d" filter="url(#falcon-glow)"/>
        <path d="M47 21 C44 22 43 24 45 25 C47 24 49 23 47 21 Z" fill="#1a1a1a"/>
        <circle cx="51" cy="21" r="1.2" fill="#ff0000" opacity="0.8"/>
        <path d="M58 48 C55 52 52 56 56 58 C58 54 60 50 58 48 Z" fill="#0a0a0a" opacity="0.85"/>
        <path d="M60 47 C58 52 57 57 61 58 C61 53 62 49 60 47 Z" fill="#0a0a0a" opacity="0.75"/>
      </svg>
    </span>
  `;
  logoEl.innerHTML = falconSVG;
  setTimeout(() => { logoEl.innerHTML = originalHTML; }, 1200);
}

// ============================================================
// FAILURE EFFECTS
// ============================================================
function hideAllFx() {
  ['fx-blood','fx-malware','fx-rain','fx-static','fx-countdown'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.style.display = 'none'; el.style.opacity = '1'; }
  });
}

function triggerFailEffect() {
  const effect = Math.floor(Math.random() * 5) + 1;
  hideAllScreens();
  stopLoginStatic();
  switch(effect) {
    case 1: fxBlood();     break;
    case 2: fxMalware();   break;
    case 3: fxWhiteRain(); break;
    case 4: fxStatic();    break;
    case 5: fxCountdown(); break;
  }
}

function fxBlood() {
  const overlay = document.getElementById('fx-blood');
  if (!overlay) { showHome(); return; }
  overlay.style.display = 'flex';
  const canvas = document.getElementById('blood-canvas');
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  const drops = Array.from({length: 80}, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * -canvas.height,
    speed: 4 + Math.random() * 6,
    len: 15 + Math.random() * 30,
    width: 1 + Math.random() * 3,
  }));
  let frame;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drops.forEach(d => {
      ctx.beginPath();
      ctx.strokeStyle = `rgba(${180 + Math.floor(Math.random()*75)},0,0,0.85)`;
      ctx.lineWidth = d.width;
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x, d.y + d.len);
      ctx.stroke();
      d.y += d.speed;
      if (d.y > canvas.height) { d.y = -d.len; d.x = Math.random() * canvas.width; }
    });
    frame = requestAnimationFrame(draw);
  }
  draw();
  setTimeout(() => {
    cancelAnimationFrame(frame);
    overlay.style.transition = 'opacity 1s';
    overlay.style.opacity = '0';
    setTimeout(() => { overlay.style.display='none'; overlay.style.opacity='1'; showHome(); }, 1000);
  }, 4000);
}

function fxMalware() {
  const overlay = document.getElementById('fx-malware');
  if (!overlay) { showHome(); return; }
  overlay.style.display = 'flex';
  const canvas = document.getElementById('matrix-canvas');
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  const cols = Math.floor(canvas.width / 16);
  const drops = Array(cols).fill(1);
  let frame;
  function drawMatrix() {
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#00ff00';
    ctx.font = '14px monospace';
    drops.forEach((y, i) => {
      ctx.fillText(String.fromCharCode(0x30A0 + Math.random() * 96), i * 16, y * 16);
      if (y * 16 > canvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i]++;
    });
    if (Math.random() > 0.7) {
      ctx.fillStyle = `rgba(255,0,0,${Math.random()*0.3})`;
      ctx.fillRect(Math.random()*canvas.width, Math.random()*canvas.height, Math.random()*200+50, Math.random()*10+2);
    }
    frame = requestAnimationFrame(drawMatrix);
  }
  drawMatrix();
  setTimeout(() => {
    cancelAnimationFrame(frame);
    overlay.style.display = 'none';
    window.location.href = 'https://www.google.com';
  }, 3000);
}

function fxWhiteRain() {
  const overlay = document.getElementById('fx-rain');
  if (!overlay) { showHome(); return; }
  overlay.style.display = 'flex';
  overlay.style.background = '#000';
  const canvas = document.getElementById('rain-canvas');
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  let phase = 'white', bgWhiteness = 0, puddleHeight = 0, elapsed = 0;
  const drops = Array.from({length: 120}, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * -canvas.height,
    speed: 5 + Math.random() * 7,
    len: 12 + Math.random() * 20,
  }));
  let frame;
  function draw() {
    elapsed += 16;
    if (elapsed > 2000 && phase === 'white') phase = 'black';
    if (elapsed > 4000 && phase === 'black') phase = 'puddle';
    if (phase === 'white') {
      bgWhiteness = Math.min(bgWhiteness + 2, 255);
      overlay.style.background = `rgb(${bgWhiteness},${bgWhiteness},${bgWhiteness})`;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (phase !== 'puddle') {
      drops.forEach(d => {
        ctx.beginPath();
        ctx.strokeStyle = phase === 'white' ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 1.5;
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y + d.len); ctx.stroke();
        d.y += d.speed;
        if (d.y > canvas.height) { d.y = -d.len; d.x = Math.random() * canvas.width; }
      });
    }
    if (phase === 'puddle') {
      puddleHeight = Math.min(puddleHeight + 1.5, canvas.height * 0.4);
      const grad = ctx.createLinearGradient(0, canvas.height - puddleHeight, 0, canvas.height);
      grad.addColorStop(0, 'rgba(10,0,0,0)'); grad.addColorStop(1, 'rgba(5,0,0,0.95)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, canvas.height - puddleHeight, canvas.width, puddleHeight);
    }
    frame = requestAnimationFrame(draw);
  }
  draw();
  setTimeout(() => {
    cancelAnimationFrame(frame);
    overlay.style.transition = 'opacity 1s'; overlay.style.opacity = '0';
    setTimeout(() => {
      overlay.style.display = 'none'; overlay.style.opacity = '1'; overlay.style.background = '#000';
      showHome();
    }, 1000);
  }, 6000);
}

function fxStatic() {
  const overlay = document.createElement('div');
  overlay.id = 'fx-static';
  overlay.style.cssText = 'position:fixed;inset:0;background:#000;z-index:9999;opacity:1;';
  document.body.appendChild(overlay);
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;z-index:9999;';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  function draw() {
    const imgData = ctx.createImageData(canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() > 0.5 ? 200 : 50;
      d[i] = v; d[i+1] = 0; d[i+2] = 0; d[i+3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    setTimeout(draw, 50);
  }
  draw();
  setTimeout(() => { overlay.style.opacity='0'; canvas.style.opacity='0'; }, 8000);
}

// ══════════════════════════════════════════════════════════════
// MOBILE SIGNAL FIX — Makes RNG credentials visible on mobile via tap
// ══════════════════════════════════════════════════════════════
(function mobilizeHiddenSignal() {
  'use strict';

  function init() {
    const signal = document.getElementById('hidden-signal');
    if (!signal) return;

    let signalVisible = false;
    let hideTimer = null;

    const tapZone = document.createElement('div');
    tapZone.id = '_mobile_signal_tap';
    tapZone.style.cssText = `
      position: fixed;
      bottom: 0;
      right: 0;
      width: 44px;
      height: 44px;
      z-index: 9990;
      background: transparent;
      -webkit-tap-highlight-color: transparent;
      display: none;
    `;
    document.body.appendChild(tapZone);

    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

    if (isTouch) {
      tapZone.style.display = 'block';

      const mobileStyle = document.createElement('style');
      mobileStyle.textContent = `
        #hidden-signal {
          pointer-events: auto !important;
        }
        #hidden-signal.mobile-visible {
          opacity: 1 !important;
          background: rgba(0,0,0,0.85);
          padding: 8px 10px;
          border: 1px solid rgba(200,0,0,0.5);
          border-radius: 2px;
        }
      `;
      document.head.appendChild(mobileStyle);

      tapZone.addEventListener('touchend', function(e) {
        e.preventDefault();
        if (signalVisible) return;

        signalVisible = true;
        signal.classList.add('mobile-visible');
        signal.style.opacity = '1';
        signal.style.display = 'flex';
        signal.style.flexDirection = 'column';
        signal.style.alignItems = 'flex-end';
        signal.style.gap = '4px';
        signal.style.right = '18px';
        signal.style.bottom = '18px';
        signal.style.position = 'fixed';
        signal.style.zIndex = '9991';

        hideTimer = setTimeout(function() {
          signal.classList.remove('mobile-visible');
          signal.style.opacity = '0';
          signalVisible = false;
        }, 6000);
      });

      let tapCount = 0;
      let tapResetTimer = null;
      document.addEventListener('touchend', function(e) {
        if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A' || e.target.tagName === 'INPUT') return;
        tapCount++;
        clearTimeout(tapResetTimer);
        tapResetTimer = setTimeout(() => { tapCount = 0; }, 600);

        if (tapCount === 5) {
          tapCount = 0;
          if (signalVisible) return;
          signalVisible = true;
          signal.classList.add('mobile-visible');
          signal.style.opacity = '1';
          clearTimeout(hideTimer);
          hideTimer = setTimeout(function() {
            signal.classList.remove('mobile-visible');
            signal.style.opacity = '0';
            signalVisible = false;
          }, 8000);
        }
      });

      console.log('[MobileSignal] Touch tap zone active — tap bottom-right or 5-tap to reveal');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// ══════════════════════════════════════════════════════════════
// IDEA 9: Night-mode atmosphere shift (10pm–4am)
// ══════════════════════════════════════════════════════════════
(function nightAtmosphere() {
  const hour = new Date().getHours();
  if (!(hour >= 22 || hour <= 4)) return;
  const nightStyle = document.createElement('style');
  nightStyle.textContent = `
    body::after {
      background: repeating-linear-gradient(
        0deg, transparent, transparent 1px,
        rgba(255,0,0,0.04) 1px, rgba(255,0,0,0.04) 2px
      ) !important;
    }
  `;
  document.head.appendChild(nightStyle);
  setTimeout(() => {
    const inner = document.getElementById('ticker-inner');
    if (!inner) return;
    const item = document.createElement('span');
    item.className = 'ticker-item';
    item.style.color = '#ff4444';
    item.textContent = '◆ WNCORE NIGHT TRANSMISSION — SIGNAL CLARITY OPTIMAL — TUNE NOW ◆ ';
    inner.insertBefore(item, inner.firstChild);
  }, 3000);
})();

// ══════════════════════════════════════════════════════════════
// IDEA 14: Tab title drifts after 8 minutes (visible when in another tab)
// ══════════════════════════════════════════════════════════════
(function titleDrift() {
  const originalTitle = document.title;
  const driftTitles = [
    '88.7 FM — WNCORE',
    'NINE.',
    'DO NOT CLOSE THIS TAB',
    '0.315126',
    'SIGNAL KAGE IS LISTENING',
    originalTitle,
  ];
  let driftIndex = 0;
  setTimeout(() => {
    setInterval(() => {
      document.title = driftTitles[driftIndex % driftTitles.length];
      driftIndex++;
    }, 30000);
  }, 8 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { document.title = originalTitle; driftIndex = 0; }
  });
})();

// ══════════════════════════════════════════════════════════════
// IDEA 18: Dhaka location echo in ticker
// ══════════════════════════════════════════════════════════════
(function dhakaTicker() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const lang = navigator.language || '';
  if (!(tz === 'Asia/Dhaka' || lang.startsWith('bn'))) return;
  setTimeout(() => {
    const inner = document.getElementById('ticker-inner');
    if (!inner) return;
    const item = document.createElement('span');
    item.className = 'ticker-item';
    item.style.cssText = 'color:#cc0000;font-size:.9em;';
    item.textContent = '◆ ঢাকা নোড সক্রিয় — সিগন্যাল সনাক্ত হয়েছে ◆ ';
    inner.appendChild(item);
  }, 5000);
})();

// Remaining fxStatic code
  if (!overlay) { showHome(); return; }
  overlay.style.display = 'flex';
  const canvas = document.getElementById('static-canvas');
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  let frame;
  function drawStatic() {
    const imgData = ctx.createImageData(canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      d[i]=v; d[i+1]=v; d[i+2]=v; d[i+3]=180;
    }
    ctx.putImageData(imgData, 0, 0);
    frame = requestAnimationFrame(drawStatic);
  }
  drawStatic();
  setTimeout(() => {
    cancelAnimationFrame(frame);
    overlay.style.display = 'none';
    showHome();
  }, 3000);
}

function fxCountdown() {
  const overlay = document.getElementById('fx-countdown');
  if (!overlay) { showHome(); return; }
  overlay.style.display = 'flex';
  const numEl = document.getElementById('countdown-num');
  let count = 10;
  if (numEl) numEl.textContent = count;
  const interval = setInterval(() => {
    count--;
    if (numEl) numEl.textContent = count;
    if (count <= 0) { clearInterval(interval); overlay.style.display = 'none'; showHome(); }
  }, 1000);
}

// ============================================================
// MISC EFFECTS
// ============================================================
setInterval(() => {
  document.body.style.transform = `translate(${Math.random()*4-2}px,${Math.random()*4-2}px)`;
  setTimeout(() => { document.body.style.transform = ""; }, 120);
}, 7000);

document.querySelectorAll(".art-card, .btn-access").forEach(el => {
  el.addEventListener("click", () => {
    el.classList.add("glitch");
    setTimeout(() => { el.classList.remove("glitch"); }, 250);
  });
});

// ── Cursor trail — Theme 1 only ──────────────────────────────────────────────
(function cursorTrail() {
  const POOL = 8;
  const dots = [];
  function isTheme1() {
    const t = document.documentElement.getAttribute('data-theme');
    return !t || t === '1';
  }
  const style = document.createElement('style');
  style.textContent = `
    .cursor-trail-dot{position:fixed;width:4px;height:4px;background:rgba(200,0,0,0.7);
    border-radius:50%;pointer-events:none;z-index:99998;
    transition:opacity 0.7s ease,transform 0.7s ease;}
    .cursor-trail-dot.fade{opacity:0;transform:scale(0.3);}
  `;
  document.head.appendChild(style);
  for (let i = 0; i < POOL; i++) {
    const d = document.createElement('div');
    d.className = 'cursor-trail-dot fade';
    document.body.appendChild(d);
    dots.push(d);
  }
  let head = 0;
  window.addEventListener('mousemove', (e) => {
    if (!isTheme1()) return;
    const dot = dots[head % POOL];
    dot.style.left = e.clientX - 2 + 'px';
    dot.style.top  = e.clientY - 2 + 'px';
    dot.classList.remove('fade');
    clearTimeout(dot._t);
    dot._t = setTimeout(() => dot.classList.add('fade'), 60);
    head++;
  }, { passive: true });
})();

// ── Tab title drift — activates after 8 minutes of idle ─────────────────────
(function titleDrift() {
  const originalTitle = document.title;
  const driftTitles = [
    '88.7 FM — WNCORE',
    'NINE.',
    'DO NOT CLOSE THIS TAB',
    '0.315126',
    'SIGNAL KAGE IS LISTENING',
    originalTitle,
    '— — —',
    'are you still here.',
  ];
  let driftIndex = 0;
  let driftInterval = null;
  setTimeout(() => {
    driftInterval = setInterval(() => {
      document.title = driftTitles[driftIndex % driftTitles.length];
      driftIndex++;
    }, 30000);
  }, 8 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      document.title = originalTitle;
      driftIndex = 0;
    }
  });
})();
