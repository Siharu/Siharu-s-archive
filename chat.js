// chat.js — WNCORE Signal Chat v6
// Fully immersive survivor chat — dynamic placeholders, theme-sync, specialized UI

let WNCORE_SESSION_TOKEN = null;

const ADJ  = ['hollow','static','broken','signal','rainy','neon','shadow','ghost','rusty','cursed','misty','fallen','echo','void','drift','pale','silent','ashen','lost','dead'];
const NOUN = ['drifter','walker','sender','watcher','runner','seeker','bearer','caller','keeper','wanderer','lurker','signal','carrier','remnant','survivor','echo','trace','shard','ember','voice'];
function genUser() {
  return ADJ[Math.floor(Math.random()*ADJ.length)] +
         NOUN[Math.floor(Math.random()*NOUN.length)] +
         (Math.floor(Math.random()*99)+1);
}

// Dynamic placeholder rotation — immersive survivor feel
const CHAT_PLACEHOLDERS = [
  'transmit on 88.7...',
  'signal lost. try again...',
  'no one is here. say something anyway.',
  'your words hang in the air...',
  'broadcasting into the void...',
  'channel open. is anyone listening?',
  'type and it drifts forever...',
  'frequency clear. speak now.',
  'survivors are listening...',
  'send before signal drops...',
  'the rain doesn\'t care. keep talking.',
  'node 09 is watching.',
  '0.315126...',
  'what do you remember?',
  'are you still there?',
];

const EMPTY_STATE_MSGS = [
  { line1: 'NO ONE IS HERE', line2: 'channel open — be the first signal' },
  { line1: 'DEAD AIR', line2: 'your words will hang in the void' },
  { line1: 'SIGNAL LOST', line2: 'reconnecting to survivor network...' },
  { line1: 'GHOST CHANNEL', line2: 'transmit and it echoes forever' },
  { line1: 'NODE 09 LISTENING', line2: 'survivors will respond when they can' },
  { line1: '88.7 CLEAR', line2: 'no transmissions detected in this sector' },
];

let placeholderInterval = null;
let placeholderIdx = 0;

function rotatePlaceholder() {
  const input = document.getElementById('chat-input');
  if (!input) return;
  placeholderIdx = (placeholderIdx + 1) % CHAT_PLACEHOLDERS.length;
  input.placeholder = CHAT_PLACEHOLDERS[placeholderIdx];
}

function startPlaceholderRotation() {
  if (placeholderInterval) clearInterval(placeholderInterval);
  placeholderIdx = Math.floor(Math.random() * CHAT_PLACEHOLDERS.length);
  const input = document.getElementById('chat-input');
  if (input) input.placeholder = CHAT_PLACEHOLDERS[placeholderIdx];
  placeholderInterval = setInterval(rotatePlaceholder, 4500);
}

let sb             = null;
let me             = null;
let isAdmin        = false;
let wncoreUnlocked = false;
let room           = null;
let roomType       = 'global';
let rtChannel      = null;
let panelOpen      = false;
let isFullscreen   = false;
let history        = [];
let unread         = 0;
let tvAnimFrame    = null;
let currentThemeKey = 'wncore';

function initSB() {
  const url  = window.SUPABASE_URL  || window.SB_URL  || '';
  const anon = window.SUPABASE_ANON || window.SB_KEY  || '';
  if (typeof window.supabase !== 'undefined' && url && anon) {
    sb = window.sb = window.supabase.createClient(url, anon);
    return true;
  }
  return false;
}

function getUser() {
  let u = localStorage.getItem('chat_user');
  if (!u) { u = genUser(); localStorage.setItem('chat_user', u); }
  return u;
}

// ── DOM Injection ─────────────────────────────────────────────
function inject() {
  const html = `
  <div id="chat-toggle-btn" title="WNCORE Signal Chat">
    <svg id="antenna-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 52" width="44" height="52" style="overflow:visible;">
      <defs>
        <style>
          #antenna-svg #dish-group {
            transform-origin: 22px 38px;
            animation: antennaSpin 6s linear infinite;
          }
          #antenna-svg #blink-dot {
            animation: redBlink 0.9s step-end infinite;
          }
          #antenna-svg #arc1 { animation: arcPulse 1.8s ease-in-out infinite; }
          #antenna-svg #arc2 { animation: arcPulse 1.8s ease-in-out infinite 0.35s; }
          #antenna-svg #arc3 { animation: arcPulse 1.8s ease-in-out infinite 0.7s; }
          @keyframes antennaSpin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
          @keyframes redBlink { 0%,49%{opacity:1} 50%,100%{opacity:0.1} }
          @keyframes arcPulse { 0%,100%{opacity:0.2} 50%{opacity:1} }
        </style>
      </defs>
      <rect x="16" y="44" width="12" height="4" rx="1" fill="#220000"/>
      <rect x="13" y="47" width="18" height="3" rx="1" fill="#180000"/>
      <rect x="21" y="24" width="2" height="20" fill="#3a0000"/>
      <g id="dish-group">
        <path d="M9 36 Q22 17 35 36" stroke="#770000" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <path d="M13 36 Q22 21 31 36" stroke="#440000" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <line x1="22" y1="38" x2="22" y2="25" stroke="#550000" stroke-width="1.8"/>
        <line x1="22" y1="38" x2="10" y2="33" stroke="#330000" stroke-width="1.1"/>
        <line x1="22" y1="38" x2="34" y2="33" stroke="#330000" stroke-width="1.1"/>
        <circle cx="22" cy="38" r="2.2" fill="#660000"/>
      </g>
      <path id="arc3" d="M12 13 Q22 3 32 13" stroke="#cc0000" stroke-width="1" fill="none" stroke-linecap="round"/>
      <path id="arc2" d="M15 16 Q22 8 29 16" stroke="#dd1100" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <path id="arc1" d="M18 19 Q22 14 26 19" stroke="#ff2200" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <circle id="blink-dot" cx="22" cy="8" r="3.5" fill="#ff0000"/>
      <circle cx="22" cy="8" r="5.5" fill="none" stroke="#ff0000" stroke-width="0.8" opacity="0.3"/>
    </svg>
    <div id="chat-unread-badge"></div>
    <div id="chat-toggle-label">WNCORE</div>
  </div>

  <div id="chat-panel" class="chat-hidden">

    <!-- HEADER -->
    <div id="chat-header">
      <div id="chat-header-left">
        <div id="chat-signal-indicator">
          <span class="signal-bar"></span>
          <span class="signal-bar"></span>
          <span class="signal-bar"></span>
          <span class="signal-bar"></span>
        </div>
        <div id="chat-header-info">
          <div id="chat-room-name">GLOBAL SIGNAL</div>
          <div id="chat-room-sub">88.7 FM · NODE 09 · ENCRYPTED</div>
        </div>
        <div id="chat-status-dot"></div>
      </div>
      <div id="chat-header-right">
        <button class="chat-hdr-btn" id="chat-theme-cycle" title="Cycle theme">◈</button>
        <button class="chat-hdr-btn" id="chat-fs-btn" title="Fullscreen">⛶</button>
        <button class="chat-hdr-btn" id="chat-close-btn" title="Close">✕</button>
      </div>
    </div>

    <!-- TRANSMISSION BAND (frequency display) -->
    <div id="chat-freq-band">
      <div id="freq-display-bar">
        <span class="freq-label">FREQ</span>
        <div id="freq-visualizer">
          ${Array(20).fill(0).map((_,i)=>`<span class="freq-bar" style="animation-delay:${i*0.08}s"></span>`).join('')}
        </div>
        <span class="freq-value" id="freq-readout">88.7 FM</span>
        <span class="freq-status" id="freq-status">● LIVE</span>
      </div>
    </div>

    <!-- TABS -->
    <div id="chat-tabs">
      <button class="chat-tab active" data-room="global"  data-type="global">
        <span class="tab-icon">🌐</span><span class="tab-label">GLOBAL</span>
      </button>
      <button class="chat-tab" data-room="wncore" data-type="wncore">
        <span class="tab-icon">📡</span><span class="tab-label">WNCORE</span>
      </button>
      <button class="chat-tab" data-room="private" data-type="private">
        <span class="tab-icon">🔒</span><span class="tab-label">PRIVATE</span>
      </button>
    </div>

    <!-- PRIVATE SETUP -->
    <div id="private-setup">
      <div class="private-setup-inner">
        <div class="private-setup-label">ENTER ROOM CODE</div>
        <div class="private-setup-row">
          <input id="private-room-input" placeholder="SECTOR-CODE..." maxlength="24" />
          <label class="gone-row">
            <input type="checkbox" id="gone-toggle" />
            <span class="gone-label">GHOST MODE</span>
          </label>
        </div>
        <button id="private-join-btn">▶ CONNECT TO SECTOR</button>
        <div class="private-note">Ghost mode: messages vanish when you leave</div>
      </div>
    </div>

    <!-- WNCORE AUTH -->
    <div id="wncore-login">
      <div class="wncore-auth-box">
        <div class="wncore-auth-icon">⚡</div>
        <div class="wncore-auth-title">OPERATOR AUTHENTICATION</div>
        <div class="wncore-auth-sub">WNCORE Coalition — Restricted Channel</div>
        <input type="text" id="wncore-user-input" placeholder="OPERATOR ID..." autocomplete="off" spellcheck="false" />
        <input type="password" id="wncore-pass-input" placeholder="AUTH KEY..." autocomplete="off" />
        <button id="wncore-auth-btn">▶ AUTHENTICATE</button>
        <div id="wncore-auth-error"></div>
      </div>
    </div>

    <!-- USER BAR -->
    <div id="chat-userbar">
      <div id="chat-userbar-left">
        <div id="chat-user-dot"></div>
        <span id="chat-username"></span>
      </div>
      <div id="chat-userbar-right">
        <span id="chat-roomtag"></span>
        <span id="chat-online-count">— online</span>
      </div>
    </div>

    <!-- MESSAGES -->
    <div id="chat-messages">
      <div id="chat-empty-state">
        <div class="empty-state-icon">📡</div>
        <div class="empty-state-title" id="empty-title">NO ONE IS HERE</div>
        <div class="empty-state-sub" id="empty-sub">channel open — be the first signal</div>
        <div class="empty-state-freq">88.7 FM · DEAD AIR</div>
      </div>
    </div>

    <!-- TYPING -->
    <div id="chat-typing">
      <span id="chat-typing-name"></span>
      <span class="typing-dots"><span>.</span><span>.</span><span>.</span></span>
      <span class="typing-freq">transmitting</span>
    </div>

    <!-- VIEW ONLY WNCORE -->
    <div id="wncore-viewonly">
      <span class="viewonly-icon">👁</span>
      <span class="viewonly-text">VIEW ONLY — OPERATOR AUTH REQUIRED</span>
    </div>

    <!-- INPUT AREA -->
    <div id="chat-input-area">
      <div id="chat-input-wrapper">
        <div id="chat-input-prefix">▶</div>
        <input id="chat-input" placeholder="transmit on 88.7..."
               maxlength="500" autocomplete="off" autocorrect="off"
               autocapitalize="off" spellcheck="false"
               enterkeyhint="send" inputmode="text" />
        <button id="chat-send-btn" title="Transmit">
          <span class="send-icon">▶</span>
        </button>
      </div>
      <div id="chat-input-meta">
        <span id="chat-input-char-count"></span>
        <span id="chat-signal-strength">◆◆◆◇ SIGNAL</span>
      </div>
    </div>

  </div>

  <div id="retro-tv">
    <div class="tv-body">
      <div class="tv-screen-wrap">
        <canvas id="tv-canvas"></canvas>
        <div class="tv-screen-glare"></div>
      </div>
      <div class="tv-label">SIGNAL TV</div>
      <div class="tv-knobs"><div class="tv-knob"></div><div class="tv-knob"></div></div>
    </div>
  </div>

  <div id="tv-fullscreen">
    <canvas id="tv-fullscreen-canvas"></canvas>
    <button id="tv-close-btn">✕ CLOSE</button>
  </div>
  `;

  const wrap = document.createElement('div');
  wrap.id = 'chat-wrapper';
  wrap.innerHTML = html;
  document.body.appendChild(wrap);

  injectChatStyles();
  initTicker();
  syncThemeFromMain();
  bindEvents();
  startPlaceholderRotation();

  const el = document.getElementById('chat-username');
  if (el) el.textContent = isAdmin ? me + ' ⚡' : me;

  randomizeEmptyState();
}

function randomizeEmptyState() {
  const state = EMPTY_STATE_MSGS[Math.floor(Math.random() * EMPTY_STATE_MSGS.length)];
  const t = document.getElementById('empty-title');
  const s = document.getElementById('empty-sub');
  if (t) t.textContent = state.line1;
  if (s) s.textContent = state.line2;
}

function initTicker() {
  const inner = document.getElementById('ticker-inner');
  if (!inner || inner.children.length > 0) return;
  if (window.buildTickerHTML) inner.innerHTML = window.buildTickerHTML();
}

// ── Injected Chat Styles ──────────────────────────────────────
function injectChatStyles() {
  if (document.getElementById('chat-injected-styles')) return;
  const style = document.createElement('style');
  style.id = 'chat-injected-styles';
  style.textContent = `
    #chat-wrapper {
      --ca: #ff0000;
      --ca2: #440000;
      --cb: #080808;
      --ch: #0d0000;
      --ci: #050000;
      --cbr: #2a0000;
      --ct: #ddbbbb;
      --ctd: #662222;
      --cbo: #1a0000;
      --cba: #0a0000;
      --cai: #110000;
      --cs: #cc0000;
      --cdot: rgba(255,0,0,0.5);
      --cta: #ff0000;
      --csys: #440000;
      --cfb: #330000;
    }

    /* TOGGLE BUTTON */
    #chat-toggle-btn {
      position: fixed;
      left: 20px; top: 50%;
      transform: translateY(-50%);
      z-index: 5001;
      cursor: pointer;
      width: 44px;
      display: flex; flex-direction: column; align-items: center;
      gap: 4px;
      background: transparent; border: none; padding: 0;
      transition: opacity 0.2s, transform 0.3s;
    }
    #chat-toggle-btn:hover { filter: brightness(1.3); }
    #chat-toggle-btn.chat-open { opacity: 0; pointer-events: none; transform: translateY(-50%) scale(0.8); }
    #chat-toggle-label {
      font-family: 'Space Mono', monospace;
      font-size: 0.26rem;
      color: var(--ca2);
      letter-spacing: 2px;
      text-align: center;
    }

    /* Unread badge */
    #chat-unread-badge {
      position: absolute; top: 2px; right: 0;
      background: var(--ca); color: #000;
      font-family: 'Space Mono', monospace; font-size: 0.38rem;
      width: 14px; height: 14px; border-radius: 50%;
      display: none; align-items: center; justify-content: center;
      font-weight: bold; box-shadow: 0 0 6px rgba(255,0,0,0.8);
    }
    #chat-unread-badge.visible { display: flex; }

    /* PANEL */
    #chat-panel {
      position: fixed;
      left: 14px; top: 50%;
      transform: translateY(-50%);
      width: 310px; height: 520px;
      min-width: 270px; min-height: 380px;
      display: flex; flex-direction: column;
      background: var(--cb);
      border: 1px solid var(--cbr);
      border-top: 2px solid var(--ca);
      box-shadow: 0 0 40px rgba(255,0,0,0.15), 0 8px 32px rgba(0,0,0,0.9);
      font-family: 'Space Mono', monospace;
      border-radius: 3px;
      overflow: hidden;
      transition: opacity 0.2s, transform 0.2s, visibility 0.2s;
      z-index: 4999;
    }
    #chat-panel.chat-hidden { opacity: 0; pointer-events: none; transform: translateY(-50%) scale(0.95); visibility: hidden; }
    #chat-panel.chat-visible { opacity: 1; pointer-events: all; transform: translateY(-50%) scale(1); visibility: visible; }
    #chat-panel.chat-fullscreen { top:0; left:0; width:100vw; height:100vh; transform:none; border-radius:0; z-index:7000; }
    #chat-panel::after {
      content: '';
      position: absolute; inset: 0;
      background: repeating-linear-gradient(to bottom, rgba(255,0,0,0.015) 0px, rgba(255,0,0,0.015) 1px, transparent 1px, transparent 4px);
      pointer-events: none; z-index: 200;
    }

    /* HEADER */
    #chat-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 10px 6px;
      background: var(--ch);
      border-bottom: 1px solid var(--cbr);
      flex-shrink: 0;
    }
    #chat-header-left { display: flex; align-items: center; gap: 8px; }
    #chat-header-info { display: flex; flex-direction: column; gap: 1px; }
    #chat-room-name { font-size: 0.46rem; color: var(--ca); letter-spacing: 2px; font-weight: bold; }
    #chat-room-sub { font-size: 0.3rem; color: var(--ctd); letter-spacing: 1px; }
    #chat-status-dot {
      width: 5px; height: 5px; border-radius: 50%;
      background: var(--ca); box-shadow: 0 0 4px var(--ca);
      animation: dotBlink 2s ease-in-out infinite; flex-shrink: 0;
    }
    @keyframes dotBlink { 0%,100%{opacity:1} 50%{opacity:0.2} }

    /* SIGNAL INDICATOR (bars) */
    #chat-signal-indicator {
      display: flex; align-items: flex-end; gap: 2px; height: 14px;
    }
    .signal-bar {
      width: 3px; border-radius: 1px;
      background: var(--ca2);
      animation: signalPulse 2s ease-in-out infinite;
    }
    .signal-bar:nth-child(1) { height: 4px; animation-delay: 0s; }
    .signal-bar:nth-child(2) { height: 7px; animation-delay: 0.15s; }
    .signal-bar:nth-child(3) { height: 10px; animation-delay: 0.3s; }
    .signal-bar:nth-child(4) { height: 14px; animation-delay: 0.45s; }
    .signal-bar.active { background: var(--ca); }
    @keyframes signalPulse { 0%,100%{opacity:0.4} 50%{opacity:1} }

    #chat-header-right { display: flex; align-items: center; gap: 3px; }
    .chat-hdr-btn {
      background: transparent; border: none; color: var(--ctd);
      font-size: 0.7rem; cursor: pointer; padding: 3px 5px;
      border-radius: 2px; transition: 0.2s; font-family: 'Space Mono', monospace;
      line-height: 1;
    }
    .chat-hdr-btn:hover { color: var(--ca); background: var(--ca2); }
    #chat-close-btn:hover { color: #fff; background: #550000; }

    /* FREQUENCY BAND */
    #chat-freq-band {
      background: linear-gradient(180deg, var(--ch), var(--cb));
      border-bottom: 1px solid var(--cbr);
      padding: 5px 10px;
      flex-shrink: 0;
    }
    #freq-display-bar {
      display: flex; align-items: center; gap: 8px;
    }
    .freq-label {
      font-size: 0.3rem; color: var(--cfb); letter-spacing: 2px; flex-shrink: 0;
    }
    #freq-visualizer {
      display: flex; align-items: center; gap: 1.5px; flex: 1; height: 12px;
    }
    .freq-bar {
      width: 2px; border-radius: 1px;
      background: var(--ca2);
      animation: freqWave 1.4s ease-in-out infinite;
      min-height: 2px;
    }
    @keyframes freqWave {
      0%,100% { height: 2px; opacity: 0.3; }
      50% { height: 10px; opacity: 0.8; }
    }
    .freq-bar:nth-child(odd) { animation-duration: 1.1s; }
    .freq-bar:nth-child(3n) { animation-duration: 1.8s; }
    .freq-value { font-size: 0.36rem; color: var(--ca); letter-spacing: 1px; flex-shrink: 0; font-weight: bold; }
    .freq-status { font-size: 0.28rem; color: #00cc44; letter-spacing: 2px; flex-shrink: 0; animation: dotBlink 2s step-end infinite; }

    /* TABS */
    #chat-tabs { display: flex; border-bottom: 1px solid var(--cbr); flex-shrink: 0; }
    .chat-tab {
      flex: 1; background: transparent; border: none;
      border-right: 1px solid var(--cbr);
      color: var(--ctd); font-family: 'Space Mono', monospace;
      font-size: 0.34rem; padding: 6px 2px;
      cursor: pointer; letter-spacing: 1px; transition: 0.2s;
      display: flex; flex-direction: column; align-items: center; gap: 1px;
    }
    .chat-tab:last-child { border-right: none; }
    .chat-tab:hover { color: var(--ca); background: rgba(255,0,0,0.04); }
    .chat-tab.active {
      color: var(--cta); background: var(--ch);
      border-bottom: 2px solid var(--cta);
    }
    .tab-icon { font-size: 0.7rem; }
    .tab-label { font-size: 0.3rem; letter-spacing: 1.5px; }

    /* PRIVATE SETUP */
    #private-setup { display: none; border-bottom: 1px solid var(--cbr); flex-shrink: 0; }
    #private-setup.visible { display: block; }
    .private-setup-inner { padding: 10px 12px; display: flex; flex-direction: column; gap: 7px; }
    .private-setup-label { font-size: 0.34rem; color: var(--ca); letter-spacing: 2px; }
    .private-setup-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    #private-room-input {
      flex: 1; background: var(--ci); border: none;
      border-bottom: 1px solid var(--ca2);
      color: var(--ct); font-family: 'Space Mono', monospace;
      font-size: 0.48rem; padding: 6px 7px; outline: none;
      letter-spacing: 1px; min-width: 100px;
    }
    #private-room-input:focus { border-bottom-color: var(--ca); }
    #private-room-input::placeholder { color: var(--ctd); }
    #private-join-btn {
      width: 100%; background: transparent;
      border: 1px solid var(--ca2); color: var(--ca);
      font-family: 'Space Mono', monospace; font-size: 0.4rem;
      padding: 7px; cursor: pointer; letter-spacing: 2px; transition: 0.2s;
    }
    #private-join-btn:hover { border-color: var(--ca); background: rgba(255,0,0,0.08); }
    .private-note { font-size: 0.28rem; color: var(--cfb); letter-spacing: 1px; }
    .gone-row { display: flex; align-items: center; gap: 5px; cursor: pointer; }
    .gone-row input { accent-color: var(--ca); }
    .gone-label { font-size: 0.32rem; color: var(--ctd); letter-spacing: 1px; }

    /* WNCORE AUTH */
    #wncore-login { display: none; border-bottom: 1px solid var(--cbr); flex-shrink: 0; }
    #wncore-login.visible { display: block; }
    .wncore-auth-box {
      padding: 14px 12px;
      display: flex; flex-direction: column; gap: 8px;
      background: linear-gradient(180deg, rgba(0,0,0,0.3), transparent);
      text-align: center;
    }
    .wncore-auth-icon { font-size: 1.2rem; }
    .wncore-auth-title { font-size: 0.42rem; color: var(--ca); letter-spacing: 2px; }
    .wncore-auth-sub { font-size: 0.3rem; color: var(--ctd); letter-spacing: 1px; margin-top: -4px; }
    #wncore-user-input, #wncore-pass-input {
      background: var(--ci); border: none;
      border-bottom: 1px solid var(--ca2);
      color: var(--ct); font-family: 'Space Mono', monospace;
      font-size: 0.48rem; padding: 7px 8px; outline: none;
      letter-spacing: 1px; width: 100%; box-sizing: border-box;
    }
    #wncore-user-input::placeholder, #wncore-pass-input::placeholder { color: var(--ctd); }
    #wncore-user-input:focus, #wncore-pass-input:focus { border-bottom-color: var(--ca); }
    #wncore-auth-btn {
      background: transparent; border: 1px solid var(--ca2);
      color: var(--ca); font-family: 'Space Mono', monospace;
      font-size: 0.4rem; padding: 8px; cursor: pointer;
      letter-spacing: 2px; transition: 0.2s;
    }
    #wncore-auth-btn:hover { border-color: var(--ca); background: rgba(255,0,0,0.1); }
    #wncore-auth-error { font-size: 0.34rem; color: var(--ca); min-height: 12px; letter-spacing: 1px; }

    /* USER BAR */
    #chat-userbar {
      display: flex; justify-content: space-between; align-items: center;
      padding: 4px 10px;
      background: linear-gradient(180deg, var(--ch), var(--cb));
      border-bottom: 1px solid var(--cbr); flex-shrink: 0;
    }
    #chat-userbar-left { display: flex; align-items: center; gap: 6px; }
    #chat-user-dot { width: 5px; height: 5px; border-radius: 50%; background: #00cc44; box-shadow: 0 0 4px #00cc44; }
    #chat-username { font-size: 0.36rem; color: var(--ct); letter-spacing: 1px; }
    #chat-userbar-right { display: flex; align-items: center; gap: 8px; }
    #chat-roomtag { font-size: 0.3rem; color: var(--ca2); }
    #chat-online-count { font-size: 0.28rem; color: #00cc44; letter-spacing: 1px; }

    /* MESSAGES */
    #chat-messages {
      flex: 1; overflow-y: auto; padding: 8px 10px;
      display: flex; flex-direction: column; gap: 5px;
      scrollbar-width: thin; scrollbar-color: var(--ca2) transparent;
      position: relative;
    }
    #chat-messages::-webkit-scrollbar { width: 3px; }
    #chat-messages::-webkit-scrollbar-thumb { background: var(--ca2); }

    /* EMPTY STATE */
    #chat-empty-state {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; flex: 1; gap: 8px;
      text-align: center; padding: 20px;
      animation: emptyFade 3s ease-in-out infinite alternate;
    }
    @keyframes emptyFade { 0%{opacity:0.4} 100%{opacity:0.8} }
    .empty-state-icon { font-size: 1.8rem; animation: dotBlink 3s ease-in-out infinite; }
    .empty-state-title { font-size: 0.5rem; color: var(--ca2); letter-spacing: 3px; font-weight: bold; }
    .empty-state-sub { font-size: 0.34rem; color: var(--cfb); letter-spacing: 1px; line-height: 1.6; }
    .empty-state-freq { font-size: 0.28rem; color: var(--cfb); letter-spacing: 2px; margin-top: 4px; opacity: 0.6; }

    /* MESSAGES */
    .msg-wrap { display: flex; flex-direction: column; max-width: 88%; }
    .msg-own { align-self: flex-end; align-items: flex-end; }
    .msg-other { align-self: flex-start; align-items: flex-start; }
    .msg-bubble { padding: 6px 9px; border-radius: 3px; max-width: 100%; position: relative; }
    .msg-bubble.own {
      background: var(--cbo); border: 1px solid var(--ca2);
      border-bottom-right-radius: 0;
      border-left: 2px solid var(--ca);
    }
    .msg-bubble.other {
      background: var(--cba); border: 1px solid var(--cbr);
      border-bottom-left-radius: 0;
    }
    .msg-bubble.ai {
      background: var(--cai); border: 1px solid var(--ca2);
      border-bottom-left-radius: 0;
      border-left: 2px solid rgba(255,102,0,0.5);
    }
    .msg-bubble.ai.kage {
      border-left: 2px solid rgba(100,0,255,0.5);
      background: rgba(50,0,100,0.15);
    }
    .msg-sender { font-size: 0.35rem; color: var(--cs); letter-spacing: 1px; margin-bottom: 2px; display: flex; align-items: center; gap: 4px; }
    .msg-sender .msg-flag { font-size: 0.55rem; }
    .msg-own .msg-sender { color: var(--ctd); justify-content: flex-end; }
    .msg-text { font-size: 0.55rem; color: var(--ct); line-height: 1.55; word-break: break-word; white-space: pre-wrap; }
    .msg-time { font-size: 0.3rem; color: var(--ca2); margin-top: 2px; }
    .msg-own .msg-time { text-align: right; }

    /* SYSTEM MESSAGES */
    .system-msg {
      text-align: center; font-size: 0.36rem; color: var(--csys);
      letter-spacing: 1px; padding: 3px 8px;
      border-top: 1px dashed var(--cbr); border-bottom: 1px dashed var(--cbr);
      align-self: center; width: 100%;
    }
    .system-broadcast-msg {
      background: rgba(200,0,0,0.06); border: 1px solid #2a0000;
      border-left: 3px solid #880000; padding: 7px 10px;
      font-size: 0.44rem; color: #770000; letter-spacing: 0.3px;
      line-height: 1.65; align-self: stretch; border-radius: 2px;
    }
    .system-join-msg {
      text-align: center; font-size: 0.3rem; color: var(--cfb);
      letter-spacing: 2px; padding: 5px; border-top: 1px solid var(--cbr);
      border-bottom: 1px solid var(--cbr); align-self: stretch;
      background: rgba(0,0,0,0.2);
    }

    /* DATE SEPARATOR */
    .msg-date-sep {
      text-align: center; font-size: 0.28rem; color: var(--cfb);
      letter-spacing: 2px; padding: 8px 0; align-self: stretch;
      display: flex; align-items: center; gap: 8px;
    }
    .msg-date-sep::before, .msg-date-sep::after {
      content: ''; flex: 1; height: 1px; background: var(--cbr);
    }

    /* TYPING */
    #chat-typing { display: none; align-items: center; gap: 5px; padding: 4px 10px; flex-shrink: 0; }
    #chat-typing.visible { display: flex; }
    #chat-typing-name { font-size: 0.36rem; color: var(--ca); letter-spacing: 1px; }
    .typing-dots { display: flex; gap: 2px; }
    .typing-dots span { display: inline-block; color: var(--ca); font-size: 0.85rem; line-height: 0.5; animation: tdot 1.2s ease-in-out infinite; }
    .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    .typing-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes tdot { 0%,100%{transform:translateY(0);opacity:0.3} 50%{transform:translateY(-3px);opacity:1} }
    .typing-freq { font-size: 0.28rem; color: var(--cfb); letter-spacing: 1px; margin-left: 2px; }

    /* VIEW ONLY */
    #wncore-viewonly { display: none; align-items: center; justify-content: center; gap: 6px; padding: 5px 10px; background: rgba(0,0,0,0.3); border-top: 1px solid var(--cbr); flex-shrink: 0; }
    #wncore-viewonly.visible { display: flex; }
    .viewonly-icon { font-size: 0.7rem; }
    .viewonly-text { font-size: 0.32rem; color: var(--ctd); letter-spacing: 1px; }

    /* INPUT AREA */
    #chat-input-area { border-top: 1px solid var(--cbr); flex-shrink: 0; }
    #chat-input-wrapper {
      display: flex; align-items: center;
      background: var(--ci); position: relative;
    }
    #chat-input-prefix { padding: 0 8px; color: var(--ca2); font-size: 0.5rem; flex-shrink: 0; }
    #chat-input {
      flex: 1; background: transparent; border: none;
      color: var(--ct); font-family: 'Space Mono', monospace;
      font-size: 0.52rem; padding: 10px 4px; outline: none;
      letter-spacing: 0.5px;
    }
    #chat-input::placeholder { color: var(--ctd); font-style: italic; }
    #chat-input:focus + #chat-send-btn, #chat-input:focus ~ * { }
    #chat-input:focus::placeholder { color: var(--ca2); }
    #chat-send-btn {
      background: rgba(200,0,0,0.1); border: none;
      border-left: 1px solid var(--cbr); color: var(--ca);
      padding: 0 12px; cursor: pointer; font-size: 0.8rem;
      transition: 0.2s; flex-shrink: 0; height: 100%; min-height: 38px;
      display: flex; align-items: center;
    }
    #chat-send-btn:hover { background: rgba(200,0,0,0.22); }
    #chat-send-btn:active { background: rgba(200,0,0,0.35); }
    .send-icon { animation: none; transition: transform 0.1s; }
    #chat-send-btn:active .send-icon { transform: translateX(3px); }

    #chat-input-meta {
      display: flex; justify-content: space-between; align-items: center;
      padding: 2px 10px;
      background: var(--ch);
    }
    #chat-input-char-count { font-size: 0.26rem; color: var(--cfb); letter-spacing: 1px; }
    #chat-signal-strength { font-size: 0.26rem; color: var(--ca2); letter-spacing: 1px; }

    /* TV */
    #retro-tv { position:fixed; right:20px; top:50%; transform:translateY(-50%); z-index:3000; cursor:pointer; transition:transform 0.3s,filter 0.3s; }
    #retro-tv:hover { filter:brightness(1.15); transform:translateY(-50%) scale(1.03); }
    .tv-body { width:100px; background:linear-gradient(135deg,#1a0000,#0d0000,#1a0505); border:3px solid #330000; border-radius:8px 8px 12px 12px; padding:6px; box-shadow:inset 0 0 8px rgba(255,0,0,.1),0 4px 18px rgba(0,0,0,.9); transform:perspective(200px) rotateY(10deg); position:relative; }
    .tv-screen-wrap { background:#000; border:2px solid #220000; border-radius:3px; overflow:hidden; position:relative; aspect-ratio:4/3; }
    #tv-canvas { width:100%; height:100%; display:block; }
    .tv-screen-glare { position:absolute; inset:0; background:linear-gradient(135deg,rgba(255,255,255,.04) 0%,transparent 50%); pointer-events:none; }
    .tv-label { text-align:center; font-family:'Space Mono',monospace; font-size:.28rem; color:#440000; letter-spacing:2px; margin-top:3px; }
    .tv-knobs { display:flex; justify-content:flex-end; gap:4px; margin-top:3px; }
    .tv-knob { width:7px; height:7px; border-radius:50%; background:radial-gradient(circle at 35% 35%,#330000,#0d0000); border:1px solid #440000; }
    #tv-fullscreen { position:fixed; inset:0; background:#000; z-index:9000; display:none; flex-direction:column; align-items:center; justify-content:center; }
    #tv-fullscreen.visible { display:flex; }
    #tv-fullscreen-canvas { width:80vw; max-width:800px; height:60vh; max-height:600px; display:block; border:2px solid #330000; }
    #tv-close-btn { position:absolute; top:20px; right:30px; background:transparent; border:1px solid #660000; color:#cc0000; font-family:'Space Mono',monospace; font-size:.65rem; padding:6px 14px; cursor:pointer; letter-spacing:2px; }
    #tv-close-btn:hover { background:#330000; }

    /* MOBILE */
    @media(max-width:600px) {
      #chat-toggle-btn { left:14px; top:auto; bottom:20px; transform:none; width:40px; height:48px; }
      #chat-toggle-btn.chat-open { opacity:0; pointer-events:none; transform:scale(0.8); }
      #chat-panel { left:0; top:auto; bottom:0; transform:none; width:100vw; height:92dvh; max-height:92dvh; border-radius:10px 10px 0 0; }
      #chat-panel.chat-hidden { transform:translateY(100%); opacity:1; }
      #chat-panel.chat-visible { transform:translateY(0); opacity:1; }
      #retro-tv .tv-body { width:56px; }
      #retro-tv { right:8px; bottom:50%; transform:translateY(50%); }
      #chat-toggle-label { display: none; }
    }

    @media(min-width:601px) and (max-width:768px) {
      #chat-toggle-btn { width:40px; height:48px; left:10px; }
      #chat-panel { width:280px; height:460px; }
    }

    #chat-panel.chat-fullscreen .msg-text { font-size:0.88rem; }
    #chat-panel.chat-fullscreen .msg-sender { font-size:0.55rem; }
    #chat-panel.chat-fullscreen .chat-tab { font-size:0.48rem; padding:10px; }
  `;
  document.head.appendChild(style);
}

// ── THEME SYSTEM ──────────────────────────────────────────────
// Maps global site themes (1-4) to chat accent colors
const THEME_MAP = {
  1: { '--ca':'#ff0000','--ca2':'#440000','--cb':'#080808','--ch':'#0d0000','--ci':'#050000','--cbr':'#2a0000','--ct':'#ddbbbb','--ctd':'#662222','--cbo':'#1a0000','--cba':'#0a0000','--cai':'#110000','--cs':'#cc0000','--cdot':'rgba(255,0,0,0.5)','--cta':'#ff0000','--csys':'#440000','--cfb':'#330000', name:'WNCORE' },
  2: { '--ca':'#c8001e','--ca2':'#7d000f','--cb':'#f4f1eb','--ch':'#ece8e0','--ci':'#ffffff','--cbr':'#d0ccc4','--ct':'#1a1a1a','--ctd':'#888','--cbo':'#e8e4dc','--cba':'#fff','--cai':'#f4f1eb','--cs':'#c8001e','--cdot':'rgba(200,0,30,0.6)','--cta':'#c8001e','--csys':'#7d000f','--cfb':'#999', name:'NEWS' },
  3: { '--ca':'#c8902a','--ca2':'#6b4c2a','--cb':'#1c1410','--ch':'#231a12','--ci':'#2a1f14','--cbr':'#4a3020','--ct':'#e8dcc8','--ctd':'#8a7060','--cbo':'#2a1f14','--cba':'#231a12','--cai':'#1c1410','--cs':'#c8902a','--cdot':'rgba(200,144,42,0.6)','--cta':'#c8902a','--csys':'#6b4c2a','--cfb':'#5a4030', name:'LIBRARY' },
  4: { '--ca':'#00f5ff','--ca2':'#0a4050','--cb':'#020408','--ch':'#050a10','--ci':'#080f18','--cbr':'#0a2030','--ct':'#e0f4ff','--ctd':'#3a6878','--cbo':'#050a10','--cba':'#080f18','--cai':'#020408','--cs':'#ff00a8','--cdot':'rgba(0,245,255,0.7)','--cta':'#00f5ff','--csys':'#0a4050','--cfb':'#1a4060', name:'GAMER' },
};

function syncThemeFromMain() {
  const t = parseInt(document.documentElement.getAttribute('data-theme') || '1');
  applyThemeVars(t);
  updateAntennaSVGForTheme(t);
  updateTVForTheme(t);
}

function applyThemeVars(themeNum) {
  const wrap = document.getElementById('chat-wrapper');
  if (!wrap) return;
  const vars = THEME_MAP[themeNum] || THEME_MAP[1];
  Object.entries(vars).forEach(([k, v]) => {
    if (k !== 'name') wrap.style.setProperty(k, v);
  });
  // Update freq bar label
  const names = { 1:'WNCORE', 2:'EDITORIAL', 3:'ARCHIVE', 4:'NEON' };
  const label = document.getElementById('chat-toggle-label');
  if (label) label.textContent = names[themeNum] || 'WNCORE';
  updateFreqBarsForTheme(themeNum);
}

function updateFreqBarsForTheme(t) {
  const bars = document.querySelectorAll('.freq-bar');
  const colors = { 1:'#330000', 2:'#c8001e40', 3:'#6b4c2a60', 4:'#0a203080' };
  const activeColors = { 1:'#660000', 2:'#c8001e', 3:'#c8902a', 4:'#00f5ff' };
  bars.forEach((b, i) => {
    if (i > 0 && i < bars.length - 1 && Math.random() > 0.5) {
      b.style.background = activeColors[t];
    } else {
      b.style.background = colors[t];
    }
  });
  const statusEl = document.getElementById('freq-status');
  if (statusEl) {
    const statusColors = { 1:'#00cc44', 2:'#c8001e', 3:'#c8902a', 4:'#00f5ff' };
    statusEl.style.color = statusColors[t];
  }
}

function updateAntennaSVGForTheme(t) {
  const svg = document.getElementById('antenna-svg');
  if (!svg) return;
  const colors = {
    1: { arc1:'#ff2200', arc2:'#dd1100', arc3:'#cc0000', dot:'#ff0000', dish:'#770000' },
    2: { arc1:'#c8001e', arc2:'#a80017', arc3:'#7d000f', dot:'#c8001e', dish:'#7d000f' },
    3: { arc1:'#c8902a', arc2:'#8a6d48', arc3:'#6b4c2a', dot:'#c8902a', dish:'#8a6d48' },
    4: { arc1:'#00f5ff', arc2:'#00d4cc', arc3:'#00b3a8', dot:'#00f5ff', dish:'#00f5ff' },
  };
  const c = colors[t] || colors[1];
  const arc1 = document.getElementById('arc1'); if (arc1) arc1.setAttribute('stroke', c.arc1);
  const arc2 = document.getElementById('arc2'); if (arc2) arc2.setAttribute('stroke', c.arc2);
  const arc3 = document.getElementById('arc3'); if (arc3) arc3.setAttribute('stroke', c.arc3);
  const dot  = document.getElementById('blink-dot'); if (dot) dot.setAttribute('fill', c.dot);
  const lbl = document.getElementById('chat-toggle-label');
  if (lbl) lbl.style.color = t === 1 ? '#440000' : t === 2 ? '#7d000f' : t === 3 ? '#6b4c2a' : '#0a4050';
}

function updateTVForTheme(t) {
  const body = document.querySelector('.tv-body');
  if (!body) return;
  const configs = {
    1: { bg:'linear-gradient(135deg,#1a0000,#0d0000,#1a0505)', border:'#330000', label:'#440000' },
    2: { bg:'linear-gradient(135deg,#fff,#ece8e0,#e8e4dc)', border:'#c8001e', label:'#7d000f' },
    3: { bg:'linear-gradient(135deg,#2a1f14,#1c1410,#231a12)', border:'#c8902a', label:'#c8902a' },
    4: { bg:'linear-gradient(135deg,#080f18,#050a10,#020408)', border:'#00f5ff', label:'#00f5ff' },
  };
  const cfg = configs[t] || configs[1];
  body.style.background = cfg.bg;
  body.style.borderColor = cfg.border;
  const lbl = document.querySelector('.tv-label');
  if (lbl) lbl.style.color = cfg.label;
}

// Listen for main theme changes
const _themeObs = new MutationObserver(() => syncThemeFromMain());
_themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
window.addEventListener('load', () => setTimeout(syncThemeFromMain, 100));

// ── TV Static ─────────────────────────────────────────────────
function startTVStatic(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const t = parseInt(document.documentElement.getAttribute('data-theme') || '1');
  const colors = { 1:[180,0,0], 2:[200,0,30], 3:[200,144,42], 4:[0,245,255] };
  const rgb = colors[t] || colors[1];
  function draw() {
    canvas.width = canvas.offsetWidth || 100;
    canvas.height = canvas.offsetHeight || 75;
    const img = ctx.createImageData(canvas.width, canvas.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() > 0.5 ? Math.floor(Math.random() * 75) : 0;
      d[i]=v?Math.min(v+50,rgb[0]):0; d[i+1]=v?Math.min(v*0.3,rgb[1]*0.3):0; d[i+2]=v?Math.min(v*0.3,rgb[2]*0.3):0; d[i+3]=220;
    }
    ctx.putImageData(img, 0, 0);
    if (Math.random() > 0.88) {
      const y = Math.floor(Math.random() * canvas.height);
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.random() * 0.4})`;
      ctx.fillRect(0, y, canvas.width, 1 + Math.floor(Math.random() * 3));
    }
    tvAnimFrame = requestAnimationFrame(draw);
  }
  draw();
}

// ── Events ────────────────────────────────────────────────────
function bindEvents() {
  const toggleBtn = document.getElementById('chat-toggle-btn');
  const panel = document.getElementById('chat-panel');

  toggleBtn.addEventListener('click', () => togglePanel());
  toggleBtn.addEventListener('touchend', e => { e.preventDefault(); togglePanel(); }, { passive: false });

  document.getElementById('chat-close-btn').addEventListener('click', () => {
    panelOpen = false;
    panel.classList.add('chat-hidden');
    panel.classList.remove('chat-visible');
    document.getElementById('chat-toggle-btn').classList.remove('chat-open');
    if (isFullscreen) exitFullscreen();
  });

  document.getElementById('chat-fs-btn').addEventListener('click', toggleFullscreen);

  document.getElementById('chat-theme-cycle').addEventListener('click', () => {
    const t = parseInt(document.documentElement.getAttribute('data-theme') || '1');
    const next = (t % 4) + 1;
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('wncore_theme', next);
  });

  document.querySelectorAll('.chat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.chat-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const rt = tab.dataset.type, ri = tab.dataset.room;
      document.getElementById('private-setup').classList.remove('visible');
      document.getElementById('wncore-login').classList.remove('visible');
      if (rt === 'private') document.getElementById('private-setup').classList.add('visible');
      else joinRoom(ri, rt);
    });
  });

  document.getElementById('private-join-btn').addEventListener('click', joinPrivate);
  document.getElementById('private-room-input').addEventListener('keydown', e => { if (e.key === 'Enter') joinPrivate(); });

  document.getElementById('wncore-auth-btn').addEventListener('click', handleWNCOREAuth);
  document.getElementById('wncore-pass-input').addEventListener('keydown', e => { if (e.key === 'Enter') handleWNCOREAuth(); });

  document.getElementById('chat-send-btn').addEventListener('click', send);
  const chatInput = document.getElementById('chat-input');
  chatInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });
  chatInput.addEventListener('input', () => {
    const len = chatInput.value.length;
    const counter = document.getElementById('chat-input-char-count');
    if (counter) {
      if (len > 0) {
        counter.textContent = `${len}/500`;
        counter.style.color = len > 450 ? '#ff0000' : '';
      } else {
        counter.textContent = '';
      }
    }
    // Activate signal bars when typing
    document.querySelectorAll('.signal-bar').forEach((b, i) => {
      b.classList.toggle('active', len > i * 60);
    });
  });

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isFullscreen) exitFullscreen(); });

  // TV
  const tv = document.getElementById('retro-tv');
  if (tv) { tv.addEventListener('click', openTVFullscreen); startTVStatic('tv-canvas'); }
  document.getElementById('tv-close-btn')?.addEventListener('click', closeTVFullscreen);
  document.getElementById('tv-fullscreen')?.addEventListener('click', e => {
    if (e.target === document.getElementById('tv-fullscreen')) closeTVFullscreen();
  });

  // Animate freq bars periodically
  setInterval(() => {
    const t = parseInt(document.documentElement.getAttribute('data-theme') || '1');
    updateFreqBarsForTheme(t);
  }, 3000);
}

// ── Panel ─────────────────────────────────────────────────────
function togglePanel() {
  panelOpen = !panelOpen;
  const panel = document.getElementById('chat-panel');
  const badge = document.getElementById('chat-unread-badge');
  const btn   = document.getElementById('chat-toggle-btn');
  if (panelOpen) {
    panel.classList.remove('chat-hidden');
    panel.classList.add('chat-visible');
    if (btn) btn.classList.add('chat-open');
    if (!room) joinRoom('global', 'global');
    unread = 0;
    badge.classList.remove('visible');
    startPlaceholderRotation();
  } else {
    panel.classList.add('chat-hidden');
    panel.classList.remove('chat-visible');
    if (btn) btn.classList.remove('chat-open');
    if (isFullscreen) exitFullscreen();
    if (placeholderInterval) { clearInterval(placeholderInterval); placeholderInterval = null; }
  }
}

function toggleFullscreen() {
  isFullscreen = !isFullscreen;
  const panel = document.getElementById('chat-panel');
  const btn   = document.getElementById('chat-fs-btn');
  if (isFullscreen) { panel.classList.add('chat-fullscreen'); if (btn) btn.textContent = '⊡'; }
  else exitFullscreen();
}
function exitFullscreen() {
  isFullscreen = false;
  document.getElementById('chat-panel').classList.remove('chat-fullscreen');
  const btn = document.getElementById('chat-fs-btn');
  if (btn) btn.textContent = '⛶';
}

// ── TV ────────────────────────────────────────────────────────
function openTVFullscreen()  { document.getElementById('tv-fullscreen').classList.add('visible'); startTVStatic('tv-fullscreen-canvas'); }
function closeTVFullscreen() { document.getElementById('tv-fullscreen').classList.remove('visible'); }

// ── Rooms ─────────────────────────────────────────────────────
function joinPrivate() {
  const code = document.getElementById('private-room-input').value.trim();
  if (!code) return;
  document.getElementById('private-setup').classList.remove('visible');
  joinRoom('priv_' + btoa(code).replace(/[^a-zA-Z0-9]/g, '').slice(0, 20), 'private');
}

async function joinRoom(rid, rtype) {
  room = rid; roomType = rtype;
  const names = { global:'GLOBAL SIGNAL', wncore:'WNCORE COALITION', private:'PRIVATE SECTOR' };
  const subs  = { global:'ALL SURVIVORS · OPEN CHANNEL', wncore:'OPERATORS ONLY · ENCRYPTED · NODE 09', private:'CLOSED SECTOR · GHOST MODE AVAILABLE' };
  document.getElementById('chat-room-name').textContent = names[rtype] || rid.toUpperCase();
  document.getElementById('chat-room-sub').textContent  = subs[rtype] || rid;
  document.getElementById('chat-roomtag').textContent   = '#' + rid;
  document.getElementById('chat-messages').innerHTML = '';
  history = [];

  // Re-add empty state
  showEmptyState();

  document.getElementById('wncore-login').classList.remove('visible');
  document.getElementById('wncore-viewonly').classList.remove('visible');
  document.getElementById('chat-input-area').style.display = 'flex';

  if (rtype === 'wncore' && !wncoreUnlocked) {
    document.getElementById('wncore-login').classList.add('visible');
    document.getElementById('wncore-viewonly').classList.add('visible');
    document.getElementById('chat-input-area').style.display = 'none';
    systemMsg('📡 WNCORE COALITION — Survivor Intelligence Network');
    systemMsg('👁 VIEW ONLY — Operator credentials required to transmit');
  }

  if (rtChannel && sb) sb.removeChannel(rtChannel);
  if (!sb) { systemMsg('⚠ Signal lost — no database connection'); return; }

  const { data } = await sb.from('messages').select('*').eq('room_id', rid)
    .order('created_at', { ascending: false }).limit(50);
  if (data) {
    const ordered = [...data].reverse();
    // Clear empty state since we have messages
    if (ordered.length > 0) hideEmptyState();
    ordered.forEach(renderMsg);
    history = ordered;
    scrollBottom();
  }

  rtChannel = sb.channel('room:' + rid)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${rid}` }, p => {
      const msg = p.new;
      if (msg.username !== me) {
        hideEmptyState();
        renderMsg(msg); history.push(msg); scrollBottom();
        if (!panelOpen) {
          unread++;
          const badge = document.getElementById('chat-unread-badge');
          badge.textContent = unread > 9 ? '9+' : unread;
          badge.classList.add('visible');
        }
      }
    }).subscribe();
}

function showEmptyState() {
  const el = document.getElementById('chat-messages');
  let empty = document.getElementById('chat-empty-state');
  if (!empty) {
    empty = document.createElement('div');
    empty.id = 'chat-empty-state';
    const state = EMPTY_STATE_MSGS[Math.floor(Math.random() * EMPTY_STATE_MSGS.length)];
    empty.innerHTML = `
      <div class="empty-state-icon">📡</div>
      <div class="empty-state-title">${state.line1}</div>
      <div class="empty-state-sub">${state.line2}</div>
      <div class="empty-state-freq">88.7 FM · DEAD AIR</div>
    `;
    el.appendChild(empty);
  }
  empty.style.display = 'flex';
  empty.style.flexDirection = 'column';
  empty.style.alignItems = 'center';
}

function hideEmptyState() {
  const empty = document.getElementById('chat-empty-state');
  if (empty) empty.style.display = 'none';
}

function handleWNCOREAuth() {
  const u   = document.getElementById('wncore-user-input').value.trim();
  const p   = document.getElementById('wncore-pass-input').value.trim();
  const err = document.getElementById('wncore-auth-error');
  if (!p) { err.textContent = '// PASSWORD REQUIRED'; setTimeout(() => err.textContent = '', 2500); return; }

  fetch('/api/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: p })
  })
  .then(r => r.json())
  .then(data => {
    if (data.success && data.token) {
      WNCORE_SESSION_TOKEN = data.token;
      localStorage.setItem('wncore_session', data.token);
      wncoreUnlocked = true; isAdmin = true;
      me = u || 'Operator';
      localStorage.setItem('chat_user', me);
      document.getElementById('chat-username').textContent = me + ' ⚡';
      document.getElementById('chat-user-dot').style.background = '#ff8800';
      document.getElementById('chat-user-dot').style.boxShadow = '0 0 4px #ff8800';
      document.getElementById('wncore-login').classList.remove('visible');
      document.getElementById('wncore-viewonly').classList.remove('visible');
      document.getElementById('chat-input-area').style.display = 'flex';
      systemMsg('⚡ AUTHENTICATED — WNCORE OPERATOR ONLINE · Session: 30 min');
    } else {
      err.textContent = '// ACCESS DENIED — INVALID CREDENTIALS';
      setTimeout(() => err.textContent = '', 2500);
    }
  })
  .catch(() => { err.textContent = '// NETWORK ERROR — SIGNAL LOST'; setTimeout(() => err.textContent = '', 2500); });
}

async function send() {
  const inp     = document.getElementById('chat-input');
  const content = inp.value.trim();
  if (!content || !room) return;
  if (roomType === 'wncore' && !wncoreUnlocked) return;
  inp.value = '';
  // Reset char count
  const counter = document.getElementById('chat-input-char-count');
  if (counter) counter.textContent = '';
  document.querySelectorAll('.signal-bar').forEach(b => b.classList.remove('active'));

  const msg = {
    room_id: room, username: me, content,
    is_ai: false, flag: isAdmin ? '⚡' : null,
    created_at: new Date().toISOString()
  };
  hideEmptyState();
  renderMsg(msg); history.push(msg); scrollBottom();

  if (sb) {
    const gone = document.getElementById('gone-toggle')?.checked;
    if (!gone || roomType !== 'private') {
      await sb.from('messages').insert(msg).catch(e => console.warn('Message insert:', e));
    }
  }

  if (roomType !== 'wncore') triggerAI(content);
}

async function triggerAI(msg) {
  try {
    const res = await fetch('/api/ai?action=chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'chat', message: msg, roomType,
        recentMessages: history.slice(-15),
        senderUsername: me
      })
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.error || data.seen || !data.segments?.length) return;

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
        renderMsg(aiMsg); history.push(aiMsg); scrollBottom();
        if (sb) await sb.from('messages').insert(aiMsg).catch(() => {});
      }, delay + i * (800 + Math.random() * 1200));
    });
  } catch (e) { console.error('[chat] AI error:', e); }
}

function renderMsg(msg) {
  const el    = document.getElementById('chat-messages');
  const isOwn = msg.username === me;
  const isAI  = msg.is_ai;
  const flag  = msg.flag || '';
  const isSys = msg.username === 'WNCORE_SYSTEM';
  const isKage = msg.username === 'SIGNAL_KAGE';

  hideEmptyState();

  if (isSys) {
    const div = document.createElement('div');
    div.className = 'system-broadcast-msg';
    div.textContent = msg.content;
    el.append(div); return;
  }

  const wrap   = document.createElement('div');
  wrap.className = 'msg-wrap ' + (isOwn ? 'msg-own' : 'msg-other');

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble ' + (isOwn ? 'own' : isAI ? 'ai' : 'other') + (isKage ? ' kage' : '');

  const sender = document.createElement('div');
  sender.className = 'msg-sender';
  if (flag) { const f = document.createElement('span'); f.className = 'msg-flag'; f.textContent = flag; sender.appendChild(f); }
  const senderName = document.createTextNode(isOwn ? (isAdmin ? 'you ⚡' : 'you') : msg.username);
  sender.appendChild(senderName);

  const text = document.createElement('div');
  text.className = 'msg-text';
  text.textContent = msg.content;

  const time = document.createElement('div');
  time.className = 'msg-time';
  time.textContent = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  bubble.append(sender, text, time);
  wrap.append(bubble);
  el.append(wrap);
}

function systemMsg(text) {
  const el = document.createElement('div');
  el.className = 'system-msg'; el.textContent = text;
  document.getElementById('chat-messages').append(el);
}

function showTyping(name) {
  document.getElementById('chat-typing-name').textContent = name;
  document.getElementById('chat-typing').classList.add('visible');
  scrollBottom();
}
function hideTyping() { document.getElementById('chat-typing').classList.remove('visible'); }
function scrollBottom() { const el = document.getElementById('chat-messages'); if (el) el.scrollTop = el.scrollHeight; }

// ── Boot ──────────────────────────────────────────────────────
function bootChat() {
  me = getUser();
  initSB();
  inject();
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.SUPABASE_URL && window.SUPABASE_ANON) { bootChat(); return; }
  let booted = false;
  function doBoot() { if (booted) return; booted = true; bootChat(); }
  window.addEventListener('supabase-config-ready',  doBoot, { once: true });
  window.addEventListener('supabase-config-failed', doBoot, { once: true });
  setTimeout(doBoot, 6000);
});
