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

const EXCEPTION_CODES = [
  { user: 'Siharu847',         pass: 'iwishiwasthere555' },
  { user: 'Kat242424',         pass: 'godlovesyou1111'   },
  { user: 'whatsyourbirthday', pass: '12345678910'       },
];

// ============================================================
// LOADER + BOOT OVERLAY
// ============================================================
window.addEventListener("load", () => {
  const boot      = document.getElementById("boot");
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
      loaded += 0.1;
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

if (enterBtn) {
  enterBtn.addEventListener('click', e => {
    e.preventDefault();
    heroSection.style.display  = 'none';
    loginScreen.style.display  = 'flex';
    startLoginStaticTimer();
  });
}

function showHome() {
  hideAllFx();
  stopLoginStatic();
  if (loginScreen)   loginScreen.style.display   = 'none';
  if (archiveSelect) archiveSelect.style.display  = 'none';
  if (heroSection)   heroSection.style.display    = 'flex';
}

// ============================================================
// LOGIN SCREEN — TV STATIC ON TITLE AFTER 10s
// ============================================================
let loginStaticTimer  = null;
let loginStaticFrame  = null;
let loginStaticActive = false;

function startLoginStaticTimer() {
  loginStaticTimer = setTimeout(() => {
    activateLoginStatic();
  }, 10000);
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
      // Tint slightly red to match the theme
      d[i]   = v > 0 ? 180 + Math.random() * 75 : 0;
      d[i+1] = 0;
      d[i+2] = 0;
      d[i+3] = 200;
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
const loginError  = document.getElementById('login-error');

if (loginSubmit) {
  loginSubmit.addEventListener('click', handleLogin);
  document.addEventListener('keydown', e => {
    if (loginScreen && loginScreen.style.display !== 'none' && e.key === 'Enter') handleLogin();
  });
}

function handleLogin() {
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-pass').value.trim();

  // Exception codes — always succeed
  const isException = EXCEPTION_CODES.some(c => c.user === user && c.pass === pass);
  if (isException) { loginSuccess(); return; }

  // RNG credentials — 47% success
  if (user === RNG_USER && pass === RNG_PASS) {
    if (Math.random() < 0.47) { loginSuccess(); return; }
    triggerFailEffect(); return;
  }

  // Everything else — 2% success
  if (Math.random() < 0.02) { loginSuccess(); return; }
  triggerFailEffect();
}

// ============================================================
// LOGIN SUCCESS — STRIPE REVEAL + FALCON LOGO
// ============================================================
function loginSuccess() {
  stopLoginStatic();
  loginScreen.style.display  = 'none';
  archiveSelect.style.display = 'block';

  // Run stripe reveal
  stripeReveal();

  // Random falcon moment within 5 seconds
  const falconDelay = Math.random() * 4000 + 500;
  setTimeout(triggerFalcon, falconDelay);
}

// --- Colorful stripe reveal (vanilla JS, inspired by reference) ---
function stripeReveal() {
  const canvas  = document.getElementById('stripe-canvas');
  if (!canvas) return;

  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx     = canvas.getContext('2d');

  const stripes = [];
  const count   = 80;

  for (let i = 0; i < count; i++) {
    const hue    = Math.round(Math.random() * 360);
    const color  = `hsl(${hue}, 80%, 65%)`;
    const height = Math.round(Math.random() * 12 + 2);
    const width  = Math.round(canvas.width / 10 + Math.random() * canvas.width / 8);
    const x      = Math.round((canvas.width + width) * Math.random() - width);
    const y      = Math.round(canvas.height * Math.random());
    const delay  = Math.random() * 400;
    const born   = performance.now() + delay;

    stripes.push({ x, y, width, height, color, born, life: 0, dead: false });
  }

  let startTime = null;
  const DURATION = 900;

  function drawStripes(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let allDead = true;
    for (const s of stripes) {
      if (now < s.born) { allDead = false; continue; }
      s.life = now - s.born;

      if (s.life > 300) { s.dead = true; continue; }
      allDead = false;

      // Phase 1: slide in (0-100ms) fully visible
      // Phase 2: shrink and fade (100-300ms)
      const progress = Math.min(s.life / 300, 1);
      const alpha    = 1 - Math.pow(progress, 2);
      const wobble   = Math.sin(s.life * 0.1) * 8;
      const shrinkW  = s.width * (1 - progress * 0.5);

      ctx.globalAlpha = alpha;
      ctx.fillStyle   = s.color;
      ctx.fillRect(s.x + wobble, s.y, shrinkW, s.height);
    }

    ctx.globalAlpha = 1;

    if (!allDead) {
      requestAnimationFrame(drawStripes);
    } else {
      // Done — clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  requestAnimationFrame(drawStripes);
}

// --- Falcon logo moment ---
function triggerFalcon() {
  const logoEl = document.getElementById('logo-siharu');
  if (!logoEl) return;

  const original = logoEl.textContent;
  // Replace with falcon emoji, styled
  logoEl.innerHTML = '<span class="logo-falcon">🦅</span>';

  setTimeout(() => {
    logoEl.textContent = original;
  }, 1200);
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
  loginScreen.style.display = 'none';
  stopLoginStatic();
  switch(effect) {
    case 1: fxBlood();     break;
    case 2: fxMalware();   break;
    case 3: fxWhiteRain(); break;
    case 4: fxStatic();    break;
    case 5: fxCountdown(); break;
  }
}

// --- Effect 1: Blood Rain ---
function fxBlood() {
  const overlay = document.getElementById('fx-blood');
  overlay.style.display = 'flex';
  const canvas = document.getElementById('blood-canvas');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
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

// --- Effect 2: Matrix / Malware ---
function fxMalware() {
  const overlay = document.getElementById('fx-malware');
  overlay.style.display = 'flex';
  const canvas = document.getElementById('matrix-canvas');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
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
      const char = String.fromCharCode(0x30A0 + Math.random() * 96);
      ctx.fillText(char, i * 16, y * 16);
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

// --- Effect 3: White Rain → Black Rain → Dark Puddle ---
function fxWhiteRain() {
  const overlay = document.getElementById('fx-rain');
  overlay.style.display = 'flex';
  overlay.style.background = '#000';
  const canvas = document.getElementById('rain-canvas');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');

  let phase = 'white';
  let bgWhiteness = 0;
  let puddleHeight = 0;
  let elapsed = 0;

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
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y + d.len);
        ctx.stroke();
        d.y += d.speed;
        if (d.y > canvas.height) { d.y = -d.len; d.x = Math.random() * canvas.width; }
      });
    }

    if (phase === 'puddle') {
      puddleHeight = Math.min(puddleHeight + 1.5, canvas.height * 0.4);
      const grad = ctx.createLinearGradient(0, canvas.height - puddleHeight, 0, canvas.height);
      grad.addColorStop(0, 'rgba(10,0,0,0)');
      grad.addColorStop(1, 'rgba(5,0,0,0.95)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, canvas.height - puddleHeight, canvas.width, puddleHeight);
    }

    frame = requestAnimationFrame(draw);
  }
  draw();

  setTimeout(() => {
    cancelAnimationFrame(frame);
    overlay.style.transition = 'opacity 1s';
    overlay.style.opacity = '0';
    setTimeout(() => {
      overlay.style.display='none'; overlay.style.opacity='1';
      overlay.style.background='#000'; showHome();
    }, 1000);
  }, 6000);
}

// --- Effect 4: TV Static ---
function fxStatic() {
  const overlay = document.getElementById('fx-static');
  overlay.style.display = 'flex';
  const canvas = document.getElementById('static-canvas');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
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

// --- Effect 5: Countdown ---
function fxCountdown() {
  const overlay = document.getElementById('fx-countdown');
  overlay.style.display = 'flex';
  const numEl = document.getElementById('countdown-num');
  let count = 10;
  if (numEl) numEl.textContent = count;

  const interval = setInterval(() => {
    count--;
    if (numEl) numEl.textContent = count;
    if (count <= 0) {
      clearInterval(interval);
      overlay.style.display = 'none';
      showHome();
    }
  }, 1000);
}

// ============================================================
// EXISTING EFFECTS (preserved)
// ============================================================

// Random page glitch
setInterval(() => {
  document.body.style.transform = `translate(${Math.random()*4-2}px,${Math.random()*4-2}px)`;
  setTimeout(() => { document.body.style.transform = ""; }, 120);
}, 7000);

// Click glitch
document.querySelectorAll(".art-card, .btn-access").forEach(el => {
  el.addEventListener("click", () => {
    el.classList.add("glitch");
    setTimeout(() => { el.classList.remove("glitch"); }, 250);
  });
});
