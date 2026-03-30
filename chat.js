// chat.js — WNCORE Signal Chat System v2
// Draggable messenger popup | Fixed private rooms | Lore-aware AI | WNCORE logo

const SUPABASE_URL  = window.SUPABASE_URL  || '';
const SUPABASE_ANON = window.SUPABASE_ANON || '';
const WNCORE_USER   = 'Siharu847';
const WNCORE_PASS   = 'iwishiwasthere5555';

// ── Username generator ───────────────────────────────────────
const ADJ  = ['hollow','static','broken','signal','rainy','neon','shadow','ghost','rusty','cursed','misty','fallen','echo','void','drift','pale','silent','ashen','lost','dead'];
const NOUN = ['drifter','walker','sender','watcher','runner','seeker','bearer','caller','keeper','wanderer','lurker','signal','carrier','remnant','survivor','echo','trace','shard','ember','voice'];
function genUser() {
  return ADJ[Math.floor(Math.random()*ADJ.length)] +
         NOUN[Math.floor(Math.random()*NOUN.length)] +
         (Math.floor(Math.random()*99)+1);
}

// ── State ────────────────────────────────────────────────────
let sb              = null;
let me              = null;
let isAdmin         = false;
let wncoreUnlocked  = false;
let room            = null;
let roomType        = 'global';
let rtChannel       = null;
let panelOpen       = false;
let isFullscreen    = false;
let history         = [];
let unread          = 0;
let currentTheme    = 'wncore';

// Dragging state
let dragging = false;
let dragOffX = 0, dragOffY = 0;

// TV state
let tvAnimFrame = null;
let tvFullOpen  = false;

// ── Init ─────────────────────────────────────────────────────
function initSB() {
  if (typeof window.supabase !== 'undefined' && SUPABASE_URL && SUPABASE_ANON) {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
  }
}

function getUser() {
  let u = localStorage.getItem('chat_user');
  if (!u) { u = genUser(); localStorage.setItem('chat_user', u); }
  if (u === WNCORE_USER) { isAdmin = true; wncoreUnlocked = true; }
  return u;
}

// ── TV positions (random per refresh) ───────────────────────
const TV_POSITIONS = [
  { bottom: '120px', left: '20px' },
  { bottom: '80px',  right: '20px' },
  { top: '80px',     left: '60px' },
  { top: '120px',    right: '60px' },
  { bottom: '160px', left: '50%', transform: 'translateX(-50%)' }
];

function getRandomTVPos() {
  const saved = sessionStorage.getItem('tv_pos');
  if (saved) return JSON.parse(saved);
  const pos = TV_POSITIONS[Math.floor(Math.random() * TV_POSITIONS.length)];
  sessionStorage.setItem('tv_pos', JSON.stringify(pos));
  return pos;
}

// ── News ticker content ──────────────────────────────────────
const TICKER_ITEMS = [
  '⚠ WNCORE BROADCAST — Rain of Black ██████ reported over Japan, UK, Russia, Bangladesh, Nepal, Bhutan, AU, Singapore, India, and UAE for 3rd consecutive day[cite: 92, 93, 95]. Signal loss in non-WNCORE sectors; global blackout remains in effect[cite: 1, 82].',
  '📡 SIGNAL DETECTED — Frequency 88.7 intermittent[cite: 61]. Decoded transmission (2011) re-looping: "THEY LIED TO US. SEND HELP. ANY WAY POSSIBLE"[cite: 62].',
  '❗ CRITICAL ALERT — Unknown yellow gas spreading beyond German borders[cite: 108]. Contact renders water supplies toxic; fatal to all local fauna and humans[cite: 109]. Maintain 30m minimum distance from low-altitude smoke.',
  '☣ VARIANT IDENTIFIED — "INC██████ ZERO" variant spotted in South Asian sectors. High-speed ██████ confirmed ██████ween ██████[cite: 172, 175].',
  '❄ GLOBAL CHILLING — Rapid temperature drops recorded across 47 regions[cite: 110, 111]. Severe hail warning issued[cite: 113].██████infused ice detected[cite: 114].',
  '📖 WNCORE BULLETIN — "Logbook Drifters" formation confirmed by the only remaining active radio station in UK [cite: 252]. Verify entries against the Premium "OWL" stamp to avoid fabricated intelligence[cite: 259].',
  '🌑 LUNAR SILENCE — No transmissions from the Moon Structure in 72 hours[cite: 63, 226]. Status of high-society govermental and VIP residents unknown[cite: 227, 228].',
  '🦋 MIGRATION ANOMALY — Trillions of insects and birds moving North[cite: 115, 116]. Origin point: Unknown. Are they running? [cite: 117]',
  '📅 MARCH 31st — Survivors reporting recurring Sky phenomena[cite: 26, 273]. Moon shimmer detected[cite: 272]. THE SKY██████[cite: 3].',
  '🧪 LAB REPORT — Black rain samples contain an unknown acidic compound[cite: 99]. Molecular structure suggests it is not natural, maybe man-made?[cite: 100].',
  '⚓ MARITIME ALERT — Pacific oil rig signals active[cite: 245, 247]. Rare ██████ spotted walking on the sea floor[cite: 153, 154].',
  '📻 CASUALTY UPDATE — Global population reduction confirmed at 64%[cite: 76]. The transformation process is accelerating. Unknown causes of deaths are rising rapidly',
  '👤 THE ERASED — Reports of individuals vanishing from all records and memories[cite: 43, 52]. If you remember or have images someone who "does not exist," report to Node 09[cite: 55].',
  '🌸 BOTANIST REPORT — Flowerless trees spreading through Southern forests[cite: 129, 131]. Infected wood is toxic; flowers have lost all scent.',
  '✈ AIR CORRIDOR — Unknown Pilot reports temporary clear route at 30,000ft. Avoid the dark, gooey clouds [cite: 102, 103].',
  '🚫 ALASKA PERIMETER — Government remnants in the Safe Zone have authorized lethal force[cite: 216, 219]. Survivors killed within 80m of the military wall.',
  '⚡ VIBRATION ALERT — "WH██████nts awakening via ground movement[cite: 138]. Calcified fingers can penetrate concrete[cite: 140].',
  '🏙 ROOFTOP SEERS — Broadcast interrupted[cite: 239]. Warning: Some broadcasters are not what they seem[cite: 240].',
  '⚖ THEORETICAL DATA — Intercepted broadcast: "The outbreak is a system delete, not a virus"[cite: 208, 265]. Signal terminated at source.',
  '🏥 MEDICAL ADVISORY — Wounds from large██████ants heal with black, necrotic tissue[cite: 135, 152, 182]. No known cure[cite: 78, 80].',
  '👁 HIGH-THREAT SIGHTING — Extremely pale white figure spotted with ██████ agility. Avoid all contact[cite: 189].',
  '🕰 BLANK ZONE — Investigation into the 20███–20███ memory gap remains stagnant[cite: 68]. Three years of history have been erased.',
  '💀 THE UNSEEN — Reports of "OLD" 20███s protruding from their backsin Tokyo,Japan [cite: 141, 143].',
  '📡 FREQUENCY ANOMALY — Scrambling detected on 88.7. Decoded string: "0.315126". Source: UNKNOWN.',
  '👁 HIGH-THREAT SIGHTING — Extremely agile white-haired entities reported in D██████ sector. Hair color shifts to brown in dark rain[cite: 190, 195].',
  '🌑 LUNAR ANOMALY — Ground-based telescopes confirm a "silver shimmer" on the moon’s surface. R██████bility index: UNSTABLE[cite: 272, 273].',
  '❗ CRITICAL ADVISORY — Do not touch the bark of orange to dark brown infected trees. Growth mimics neural pathways; floral scent production has ceased[cite: 129, 131].',
  '🚶 SECTOR UPDATE — Early-stage ██████ variants have reached full decay. Minimal threat reported in arid zones[cite: 124].',
  '🌊 SUB-SURFACE WARNING — Rare variants confirmed walking underwater in European sectors. Not even the sea floor is a safe zone[cite: 154, 156].',
  '☣ VARIANT DATA — ██████ confirmed to possess metal-crushing bite force. Reinforce all survival base entry points[cite: 135, 136].',
  '👤 MEMORY AUDIT — Survivors report "Phantom Grief" for individuals they cannot name. ██████ is accelerating[cite: 48, 52, 54].',
  '⚡ VIBRATION WARNING — Certain female figures can detect ground movement from kilometers away. Avoid heavy machinery[cite: 138, 139].',
  '📻 WORLD NEWS — WNCORE reports 173 high-threat entities active worldwide. Avoid all pale, white-haired figures[cite: 190, 205].'
];

// ── DOM Injection ────────────────────────────────────────────
function inject() {
  const html = `
  <!-- WNCORE Chat Toggle Button -->
  <div id="chat-toggle-btn" title="WNCORE Signal Chat">
    <img src="images/wncorelogo.png" alt="WNCORE" />
    <div id="chat-unread-badge"></div>
  </div>

  <!-- Chat Panel -->
  <div id="chat-panel" class="chat-hidden">

    <div id="chat-header">
      <div id="chat-header-left">
        <img src="images/wncorelogo.png" alt="W" id="chat-header-logo" />
        <span id="chat-room-name">GLOBAL SIGNAL</span>
        <div id="chat-status-dot"></div>
      </div>
      <div id="chat-header-right">
        <button class="chat-hdr-btn" id="chat-fs-btn" title="Fullscreen">⛶</button>
        <button class="chat-hdr-btn" id="chat-close-btn" title="Close">✕</button>
      </div>
    </div>

    <div id="chat-toolbar">
      <button class="theme-switch-btn active" data-theme="wncore">WNCORE</button>
      <button class="theme-switch-btn" data-theme="classic">CLASSIC</button>
      <div class="color-dot color-dot-red"    data-color="red"    title="Red"></div>
      <div class="color-dot color-dot-green"  data-color="green"  title="Green"></div>
      <div class="color-dot color-dot-blue"   data-color="blue"   title="Blue"></div>
      <div class="color-dot color-dot-purple" data-color="purple" title="Purple"></div>
      <input type="color" id="color-custom" value="#ff0000" title="Custom" />
      <span class="toolbar-spacer"></span>
      <span class="toolbar-label">SIGNAL_HQ</span>
    </div>

    <div id="chat-tabs">
      <button class="chat-tab active" data-room="global"  data-type="global">🌐 GLOBAL</button>
      <button class="chat-tab"        data-room="wncore"  data-type="wncore">📡 WNCORE</button>
      <button class="chat-tab"        data-room="private" data-type="private">🔒 PRIVATE</button>
    </div>

    <div id="private-setup">
      <input id="private-room-input" placeholder="ENTER ROOM CODE..." maxlength="24" />
      <button id="private-join-btn">▶ JOIN / CREATE</button>
      <label class="gone-row">
        <input type="checkbox" id="gone-toggle" />
        <span>GONE MODE</span>
        <span class="gone-note">(vanish on exit)</span>
      </label>
    </div>

    <div id="wncore-login">
      <div class="wncore-login-title">⚡ WNCORE OPERATOR AUTH</div>
      <input type="text"     id="wncore-user-input" placeholder="OPERATOR ID..." autocomplete="off" spellcheck="false" />
      <input type="password" id="wncore-pass-input" placeholder="AUTH KEY..."    autocomplete="off" />
      <button id="wncore-auth-btn">AUTHENTICATE</button>
      <div id="wncore-auth-error"></div>
    </div>

    <div id="chat-userbar">
      <span id="chat-username"></span>
      <span id="chat-roomtag"></span>
    </div>

    <div id="chat-messages"></div>

    <div id="chat-typing">
      <span id="chat-typing-name"></span>
      <span class="typing-dots"><span>.</span><span>.</span><span>.</span></span>
    </div>

    <div id="wncore-viewonly">
      <span class="viewonly-text">👁 VIEW ONLY — WNCORE RESTRICTED</span>
    </div>

    <div id="chat-input-area">
      <input id="chat-input" placeholder="TRANSMIT MESSAGE..." maxlength="500" />
      <button id="chat-send-btn">▶</button>
    </div>

  </div>

  <!-- Retro TV -->
  <div id="retro-tv">
    <div class="tv-body">
      <div class="tv-screen-wrap">
        <canvas id="tv-canvas"></canvas>
        <div class="tv-screen-glare"></div>
      </div>
      <div class="tv-label">SIGNAL TV</div>
      <div class="tv-knobs">
        <div class="tv-knob"></div>
        <div class="tv-knob"></div>
      </div>
    </div>
  </div>

  <!-- TV Fullscreen -->
  <div id="tv-fullscreen">
    <canvas id="tv-fullscreen-canvas"></canvas>
    <button id="tv-close-btn">✕ CLOSE</button>
  </div>

  <!-- News Ticker -->
  <div id="news-ticker-wrap">
    <div class="ticker-label">📡 WNCORE</div>
    <div class="ticker-track">
      <div class="ticker-inner" id="ticker-inner"></div>
    </div>
  </div>
  `;

  const wrap = document.createElement('div');
  wrap.id    = 'chat-wrapper';
  wrap.innerHTML = html;
  document.body.appendChild(wrap);

  // Position toggle button
  positionToggleBtn();

  // Position TV
  positionTV();

  // Init ticker
  initTicker();

  // Restore theme
  const t = localStorage.getItem('chat_theme') || 'wncore';
  applyTheme(t);

  bindEvents();

  const el = document.getElementById('chat-username');
  if (el) el.textContent = isAdmin ? me + ' ⚡' : me;
}

function positionToggleBtn() {
  const btn = document.getElementById('chat-toggle-btn');
  // Get saved position or default
  const sx = localStorage.getItem('chat_btn_x');
  const sy = localStorage.getItem('chat_btn_y');
  if (sx && sy) {
    btn.style.left = sx + 'px';
    btn.style.top  = sy + 'px';
  } else {
    btn.style.bottom = '28px';
    btn.style.left   = '28px';
  }
}

function positionTV() {
  const tv  = document.getElementById('retro-tv');
  const pos = getRandomTVPos();
  Object.entries(pos).forEach(([k, v]) => { tv.style[k] = v; });
}

// ── Ticker ───────────────────────────────────────────────────
function initTicker() {
  const inner = document.getElementById('ticker-inner');
  if (!inner) return;

  // Duplicate items for seamless loop
  const all = [...TICKER_ITEMS, ...TICKER_ITEMS];
  inner.innerHTML = all.map(item =>
    `<span class="ticker-item">${item}</span><span class="ticker-sep"> ◆ </span>`
  ).join('');
}

// ── TV Static ────────────────────────────────────────────────
function startTVStatic(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function drawStatic() {
    canvas.width  = canvas.offsetWidth  || 120;
    canvas.height = canvas.offsetHeight || 90;
    const img = ctx.createImageData(canvas.width, canvas.height);
    const d   = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() > 0.5 ? Math.floor(Math.random() * 80) : 0;
      const r = v > 0 ? Math.min(v + Math.floor(Math.random()*30), 120) : 0;
      d[i]=r; d[i+1]=0; d[i+2]=0; d[i+3]=220;
    }
    ctx.putImageData(img, 0, 0);
    // Occasional horizontal glitch line
    if (Math.random() > 0.85) {
      const y = Math.floor(Math.random() * canvas.height);
      ctx.fillStyle = `rgba(255,0,0,${Math.random()*0.3})`;
      ctx.fillRect(0, y, canvas.width, 1 + Math.floor(Math.random()*3));
    }
    tvAnimFrame = requestAnimationFrame(drawStatic);
  }
  drawStatic();
}

function stopTVStatic() {
  if (tvAnimFrame) { cancelAnimationFrame(tvAnimFrame); tvAnimFrame = null; }
}

// ── Theme ────────────────────────────────────────────────────
const THEME_COLORS = {
  red:    { accent:'#cc0000', dim:'#330000', glow:'rgba(200,0,0,0.15)', border:'#1a0000', bg:'#060000', bgh:'#0a0000', bgi:'#000', text:'#ccaaaa', textd:'#550000', bo:'#180000', bother:'#0a0000', bai:'#0d0000', sender:'#990000', dot:'rgba(255,0,0,0.4)', tab:'#cc0000', sys:'#330000' },
  green:  { accent:'#00aa44', dim:'#003311', glow:'rgba(0,170,68,0.12)', border:'#001a00', bg:'#000600', bgh:'#000a00', bgi:'#000', text:'#aaccaa', textd:'#005500', bo:'#001500', bother:'#000a00', bai:'#001000', sender:'#009900', dot:'rgba(0,200,68,0.4)', tab:'#00aa44', sys:'#003311' },
  blue:   { accent:'#0077cc', dim:'#001133', glow:'rgba(0,100,200,0.12)', border:'#00001a', bg:'#000006', bgh:'#00000a', bgi:'#000', text:'#aabbcc', textd:'#002255', bo:'#000820', bother:'#00000a', bai:'#000010', sender:'#0055aa', dot:'rgba(0,120,255,0.4)', tab:'#0077cc', sys:'#001133' },
  purple: { accent:'#7700aa', dim:'#330033', glow:'rgba(100,0,200,0.12)', border:'#1a001a', bg:'#060006', bgh:'#0a000a', bgi:'#000', text:'#ccaacc', textd:'#550055', bo:'#1a0020', bother:'#0a000a', bai:'#080010', sender:'#770099', dot:'rgba(120,0,255,0.4)', tab:'#7700aa', sys:'#330033' },
};

function applyTheme(theme, customHex) {
  const wrap = document.getElementById('chat-wrapper');
  if (!wrap) return;

  currentTheme = theme;
  localStorage.setItem('chat_theme', theme);

  // Remove existing theme classes
  wrap.className = wrap.className.replace(/theme-\S+/g, '').trim();

  if (theme === 'classic') {
    wrap.classList.add('theme-classic');
    // Clear inline vars
    clearInlineVars(wrap);
  } else if (theme === 'wncore') {
    clearInlineVars(wrap);
  } else if (THEME_COLORS[theme]) {
    const c = THEME_COLORS[theme];
    applyColorVars(wrap, c);
  } else if (theme === 'custom' && customHex) {
    applyCustomColor(wrap, customHex);
    localStorage.setItem('chat_custom_color', customHex);
  }

  // Update active buttons
  document.querySelectorAll('.theme-switch-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.theme === (theme === 'wncore' || !THEME_COLORS[theme] ? theme : theme));
  });
}

function clearInlineVars(el) {
  ['--c-accent','--c-accent-dim','--c-glow','--c-border','--c-bg','--c-bg-head','--c-bg-input',
   '--c-text','--c-text-dim','--c-bubble-own','--c-bubble-other','--c-bubble-ai',
   '--c-sender','--c-dot','--c-tab-active','--c-system'].forEach(v => el.style.removeProperty(v));
}

function applyColorVars(el, c) {
  el.style.setProperty('--c-accent',       c.accent);
  el.style.setProperty('--c-accent-dim',   c.dim);
  el.style.setProperty('--c-glow',         c.glow);
  el.style.setProperty('--c-border',       c.border);
  el.style.setProperty('--c-bg',           c.bg);
  el.style.setProperty('--c-bg-head',      c.bgh);
  el.style.setProperty('--c-bg-input',     c.bgi);
  el.style.setProperty('--c-text',         c.text);
  el.style.setProperty('--c-text-dim',     c.textd);
  el.style.setProperty('--c-bubble-own',   c.bo);
  el.style.setProperty('--c-bubble-other', c.bother);
  el.style.setProperty('--c-bubble-ai',    c.bai);
  el.style.setProperty('--c-sender',       c.sender);
  el.style.setProperty('--c-dot',          c.dot);
  el.style.setProperty('--c-tab-active',   c.tab);
  el.style.setProperty('--c-system',       c.sys);
}

function applyCustomColor(el, hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  applyColorVars(el, {
    accent:  hex,
    dim:     `rgb(${Math.floor(r*.3)},${Math.floor(g*.3)},${Math.floor(b*.3)})`,
    glow:    `rgba(${r},${g},${b},0.12)`,
    border:  `rgb(${Math.floor(r*.15)},${Math.floor(g*.15)},${Math.floor(b*.15)})`,
    bg:      `rgb(${Math.floor(r*.02)},${Math.floor(g*.02)},${Math.floor(b*.02)})`,
    bgh:     `rgb(${Math.floor(r*.04)},${Math.floor(g*.04)},${Math.floor(b*.04)})`,
    bgi:     '#000',
    text:    `rgb(${Math.min(r+150,255)},${Math.min(g+150,255)},${Math.min(b+150,255)})`,
    textd:   `rgba(${r},${g},${b},0.5)`,
    bo:      `rgba(${r},${g},${b},0.08)`,
    bother:  `rgb(${Math.floor(r*.03)},${Math.floor(g*.03)},${Math.floor(b*.03)})`,
    bai:     `rgba(${r},${g},${b},0.05)`,
    sender:  hex,
    dot:     `rgba(${r},${g},${b},0.4)`,
    tab:     hex,
    sys:     `rgb(${Math.floor(r*.2)},${Math.floor(g*.2)},${Math.floor(b*.2)})`,
  });
}

// ── Events ───────────────────────────────────────────────────
function bindEvents() {
  const toggleBtn = document.getElementById('chat-toggle-btn');
  const panel     = document.getElementById('chat-panel');
  const header    = document.getElementById('chat-header');

  // Toggle open/close
  toggleBtn.addEventListener('click', e => {
    if (!dragging) togglePanel();
  });

  document.getElementById('chat-close-btn').addEventListener('click', () => {
    panelOpen = false;
    panel.classList.add('chat-hidden');
    panel.classList.remove('chat-visible');
    if (isFullscreen) exitFullscreen();
  });

  document.getElementById('chat-fs-btn').addEventListener('click', toggleFullscreen);

  // Dragging the toggle button
  toggleBtn.addEventListener('mousedown', startDrag);
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup',   endDrag);
  toggleBtn.addEventListener('touchstart', startDragTouch, { passive: true });
  document.addEventListener('touchmove',   onDragTouch,    { passive: false });
  document.addEventListener('touchend',    endDragTouch);

  // Theme switches
  document.querySelectorAll('.theme-switch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.theme-switch-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      applyTheme(btn.dataset.theme);
    });
  });

  document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => applyTheme(dot.dataset.color));
  });

  const picker = document.getElementById('color-custom');
  if (picker) {
    const saved = localStorage.getItem('chat_custom_color');
    if (saved) picker.value = saved;
    picker.addEventListener('input', () => applyTheme('custom', picker.value));
  }

  // Room tabs
  document.querySelectorAll('.chat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.chat-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const rt = tab.dataset.type;
      const ri = tab.dataset.room;

      document.getElementById('private-setup').classList.remove('visible');
      document.getElementById('wncore-login').classList.remove('visible');

      if (rt === 'private') {
        document.getElementById('private-setup').classList.add('visible');
      } else if (rt === 'wncore') {
        joinRoom(ri, rt);
      } else {
        joinRoom(ri, rt);
      }
    });
  });

  document.getElementById('private-join-btn').addEventListener('click', joinPrivate);
  document.getElementById('private-room-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') joinPrivate();
  });

  document.getElementById('wncore-auth-btn').addEventListener('click', handleWNCOREAuth);
  document.getElementById('wncore-pass-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') handleWNCOREAuth();
  });

  document.getElementById('chat-send-btn').addEventListener('click', send);
  document.getElementById('chat-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isFullscreen) exitFullscreen();
  });

  // TV
  const tv = document.getElementById('retro-tv');
  tv.addEventListener('click', openTVFullscreen);
  startTVStatic('tv-canvas');

  document.getElementById('tv-close-btn').addEventListener('click', closeTVFullscreen);
  document.getElementById('tv-fullscreen').addEventListener('click', e => {
    if (e.target === document.getElementById('tv-fullscreen')) closeTVFullscreen();
  });
}

// ── Dragging ─────────────────────────────────────────────────
let dragStartX, dragStartY, btnStartLeft, btnStartTop;

function startDrag(e) {
  const btn = document.getElementById('chat-toggle-btn');
  const r   = btn.getBoundingClientRect();
  dragOffX  = e.clientX - r.left;
  dragOffY  = e.clientY - r.top;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  dragging  = false;
  document.body.style.userSelect = 'none';
}

function onDrag(e) {
  if (!dragOffX && !dragOffY) return;
  const dx = Math.abs(e.clientX - dragStartX);
  const dy = Math.abs(e.clientY - dragStartY);
  if (dx > 5 || dy > 5) dragging = true;
  if (!dragging) return;

  const btn = document.getElementById('chat-toggle-btn');
  const x   = Math.max(0, Math.min(window.innerWidth  - btn.offsetWidth,  e.clientX - dragOffX));
  const y   = Math.max(0, Math.min(window.innerHeight - btn.offsetHeight, e.clientY - dragOffY));
  btn.style.left   = x + 'px';
  btn.style.top    = y + 'px';
  btn.style.bottom = 'auto';
  btn.style.right  = 'auto';

  // Move panel with button
  repositionPanel();
}

function endDrag() {
  if (dragging) {
    const btn = document.getElementById('chat-toggle-btn');
    localStorage.setItem('chat_btn_x', parseInt(btn.style.left));
    localStorage.setItem('chat_btn_y', parseInt(btn.style.top));
  }
  dragOffX = dragOffY = 0;
  document.body.style.userSelect = '';
  setTimeout(() => { dragging = false; }, 50);
}

function startDragTouch(e) {
  const t   = e.touches[0];
  const btn = document.getElementById('chat-toggle-btn');
  const r   = btn.getBoundingClientRect();
  dragOffX  = t.clientX - r.left;
  dragOffY  = t.clientY - r.top;
  dragStartX = t.clientX;
  dragStartY = t.clientY;
  dragging  = false;
}
function onDragTouch(e) {
  const t  = e.touches[0];
  const dx = Math.abs(t.clientX - dragStartX);
  const dy = Math.abs(t.clientY - dragStartY);
  if (dx > 5 || dy > 5) { dragging = true; e.preventDefault(); }
  if (!dragging) return;
  const btn = document.getElementById('chat-toggle-btn');
  const x   = Math.max(0, Math.min(window.innerWidth  - btn.offsetWidth,  t.clientX - dragOffX));
  const y   = Math.max(0, Math.min(window.innerHeight - btn.offsetHeight, t.clientY - dragOffY));
  btn.style.left = x + 'px'; btn.style.top = y + 'px';
  btn.style.bottom = 'auto'; btn.style.right = 'auto';
  repositionPanel();
}
function endDragTouch() { endDrag(); }

function repositionPanel() {
  const btn   = document.getElementById('chat-toggle-btn');
  const panel = document.getElementById('chat-panel');
  if (!panelOpen) return;
  const bRect = btn.getBoundingClientRect();
  const pw    = panel.offsetWidth;
  const ph    = panel.offsetHeight;
  let left    = bRect.right + 8;
  let top     = bRect.top - ph + btn.offsetHeight;
  if (left + pw > window.innerWidth)  left = bRect.left - pw - 8;
  if (top < 0)                        top  = bRect.bottom + 8;
  if (top + ph > window.innerHeight)  top  = window.innerHeight - ph - 8;
  panel.style.left = Math.max(0, left) + 'px';
  panel.style.top  = Math.max(0, top)  + 'px';
}

// ── Toggle panel ─────────────────────────────────────────────
function togglePanel() {
  panelOpen = !panelOpen;
  const panel = document.getElementById('chat-panel');
  const badge = document.getElementById('chat-unread-badge');

  if (panelOpen) {
    panel.classList.remove('chat-hidden');
    panel.classList.add('chat-visible');
    repositionPanel();
    if (!room) joinRoom('global', 'global');
    unread = 0;
    badge.classList.remove('visible');
  } else {
    panel.classList.add('chat-hidden');
    panel.classList.remove('chat-visible');
    if (isFullscreen) exitFullscreen();
  }
}

function toggleFullscreen() {
  isFullscreen = !isFullscreen;
  const panel = document.getElementById('chat-panel');
  const btn   = document.getElementById('chat-fs-btn');
  if (isFullscreen) {
    panel.classList.add('chat-fullscreen');
    btn.textContent = '⊡';
  } else {
    exitFullscreen();
  }
}
function exitFullscreen() {
  isFullscreen = false;
  document.getElementById('chat-panel').classList.remove('chat-fullscreen');
  document.getElementById('chat-fs-btn').textContent = '⛶';
}

// ── TV ───────────────────────────────────────────────────────
function openTVFullscreen() {
  tvFullOpen = true;
  const overlay = document.getElementById('tv-fullscreen');
  overlay.classList.add('visible');
  startTVStatic('tv-fullscreen-canvas');
}
function closeTVFullscreen() {
  tvFullOpen = false;
  document.getElementById('tv-fullscreen').classList.remove('visible');
}

// ── Join Room ────────────────────────────────────────────────
function joinPrivate() {
  const code = document.getElementById('private-room-input').value.trim();
  if (!code) return;
  document.getElementById('private-setup').classList.remove('visible');
  // Private rooms use a hashed room ID so they're truly isolated
  joinRoom('priv_' + btoa(code).replace(/[^a-zA-Z0-9]/g,'').slice(0,20), 'private');
}

async function joinRoom(rid, rtype) {
  room     = rid;
  roomType = rtype;

  const names = { global:'GLOBAL SIGNAL', wncore:'WNCORE COALITION', private:'PRIVATE CHANNEL' };
  document.getElementById('chat-room-name').textContent = names[rtype] || rid.toUpperCase();
  document.getElementById('chat-roomtag').textContent   = '#' + rid;
  document.getElementById('chat-messages').innerHTML    = '';
  history = [];

  // Reset UI state
  document.getElementById('wncore-login').classList.remove('visible');
  document.getElementById('wncore-viewonly').classList.remove('visible');
  document.getElementById('chat-input-area').style.display = 'flex';

  if (rtype === 'wncore' && !wncoreUnlocked) {
    document.getElementById('wncore-login').classList.add('visible');
    document.getElementById('wncore-viewonly').classList.add('visible');
    document.getElementById('chat-input-area').style.display = 'none';
    systemMsg('📡 WNCORE COALITION — Survivor Intelligence Network');
    systemMsg('👁 VIEW ONLY — Operator credentials required to broadcast');
  }

  if (rtChannel && sb) sb.removeChannel(rtChannel);
  if (!sb) { systemMsg('⚠ Signal lost. Supabase disconnected.'); return; }

  // Load messages — private rooms scoped by exact room ID (base64 encoded code)
  let q = sb.from('messages').select('*').eq('room_id', rid)
            .order('created_at', { ascending: true }).limit(60);

  if (rtype === 'global') {
    const cutoff = new Date(Date.now() - 86400000).toISOString();
    q = q.gte('created_at', cutoff);
  }

  const { data } = await q;
  if (data) { data.forEach(renderMsg); history = data; scrollBottom(); }

  rtChannel = sb.channel('room:' + rid)
    .on('postgres_changes', {
      event:'INSERT', schema:'public', table:'messages', filter:`room_id=eq.${rid}`
    }, p => {
      const msg = p.new;
      if (msg.username !== me) {
        renderMsg(msg);
        history.push(msg);
        scrollBottom();
        if (!panelOpen) {
          unread++;
          const badge = document.getElementById('chat-unread-badge');
          badge.textContent = unread > 9 ? '9+' : unread;
          badge.classList.add('visible');
        }
      }
    })
    .subscribe();
}

// ── WNCORE auth ───────────────────────────────────────────────
function handleWNCOREAuth() {
  const u   = document.getElementById('wncore-user-input').value.trim();
  const p   = document.getElementById('wncore-pass-input').value.trim();
  const err = document.getElementById('wncore-auth-error');

  if (u === WNCORE_USER && p === WNCORE_PASS) {
    wncoreUnlocked = true; isAdmin = true;
    me = WNCORE_USER;
    localStorage.setItem('chat_user', WNCORE_USER);
    document.getElementById('chat-username').textContent = WNCORE_USER + ' ⚡';
    document.getElementById('wncore-login').classList.remove('visible');
    document.getElementById('wncore-viewonly').classList.remove('visible');
    document.getElementById('chat-input-area').style.display = 'flex';
    document.getElementById('chat-input').placeholder = 'BROADCAST TO WNCORE...';
    systemMsg('⚡ OPERATOR ACCESS GRANTED — Welcome, ' + WNCORE_USER);
  } else {
    err.textContent = '// ACCESS DENIED';
    setTimeout(() => { err.textContent = ''; }, 2500);
  }
}

// ── Send ──────────────────────────────────────────────────────
async function send() {
  const inp     = document.getElementById('chat-input');
  const content = inp.value.trim();
  if (!content || !room) return;
  if (roomType === 'wncore' && !wncoreUnlocked) return;
  inp.value = '';

  const msg = {
    room_id: room, username: me, content,
    is_ai: false, flag: isAdmin ? '⚡' : null,
    created_at: new Date().toISOString()
  };

  renderMsg(msg);
  history.push(msg);
  scrollBottom();

  if (sb) {
    const gone = document.getElementById('gone-toggle')?.checked;
    if (!gone || roomType !== 'private') await sb.from('messages').insert(msg);
  }

  triggerAI(content);
}

// ── AI ────────────────────────────────────────────────────────
async function triggerAI(msg) {
  if (Math.random() < 0.12) return;
  if (roomType === 'wncore' && !isAdmin) return;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: msg, roomType,
        recentMessages: history.slice(-10),
        senderUsername: me
      })
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.seen || !data.segments?.length) return;

    const { charData, segments, delay } = data;
    setTimeout(() => showTyping(charData.name), Math.min(delay * 0.3, 8000));

    segments.forEach((seg, i) => {
      setTimeout(async () => {
        if (i === segments.length - 1) hideTyping();
        const aiMsg = {
          room_id: room, username: charData.name, content: seg,
          is_ai: true, flag: charData.flag || null,
          created_at: new Date().toISOString()
        };
        renderMsg(aiMsg);
        history.push(aiMsg);
        scrollBottom();
        if (sb) await sb.from('messages').insert(aiMsg);
      }, delay + i * (900 + Math.random() * 1100));
    });
  } catch(e) { console.error('AI err:', e); }
}

// ── Render ────────────────────────────────────────────────────
function renderMsg(msg) {
  const el    = document.getElementById('chat-messages');
  const isOwn = msg.username === me;
  const isAI  = msg.is_ai;
  const flag  = msg.flag || '';

  const wrap   = document.createElement('div');
  wrap.className = 'msg-wrap ' + (isOwn ? 'msg-own' : 'msg-other');

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble ' + (isOwn ? 'own' : isAI ? 'ai' : 'other');

  const sender = document.createElement('div');
  sender.className = 'msg-sender';
  const showFlag = isAI || msg.username === WNCORE_USER;
  sender.textContent = isOwn
    ? (isAdmin ? 'you ⚡' : 'you')
    : (showFlag && flag ? `${msg.username} ${flag}` : msg.username);

  const text = document.createElement('div');
  text.className = 'msg-text';
  text.textContent = msg.content;

  const time = document.createElement('div');
  time.className = 'msg-time';
  time.textContent = new Date(msg.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});

  bubble.append(sender, text, time);
  wrap.append(bubble);
  el.append(wrap);
}

function systemMsg(text) {
  const el = document.createElement('div');
  el.className = 'system-msg';
  el.textContent = text;
  document.getElementById('chat-messages').append(el);
}

function showTyping(name) {
  document.getElementById('chat-typing-name').textContent = name;
  document.getElementById('chat-typing').classList.add('visible');
  scrollBottom();
}
function hideTyping() { document.getElementById('chat-typing').classList.remove('visible'); }
function scrollBottom() {
  const el = document.getElementById('chat-messages');
  if (el) el.scrollTop = el.scrollHeight;
}

// ── Boot ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initSB();
  me = getUser();
  inject();
});
