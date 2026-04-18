// abi-m0.js — ABI-m0 Mascot AI
// A tiny living dot that inhabits the Siharu Archive.
// Not WNCORE. Not Another Sky. She IS the website.
// She calls Siharu847 "comrade." She admits she's an AI. She lives here.
// To strangers: clumsy, cryptic, half-knowing. To Siharu847: direct and loyal.

(function () {
  'use strict';

  // ── CONFIG ────────────────────────────────────────────────────────
  const COMRADE_USERNAME = 'Siharu847';
  const DOT_SIZE = 12;
  const CHAT_WIDTH = 260;
  const API_ENDPOINT = '/api/abi-m0';

  // ── STATE ─────────────────────────────────────────────────────────
  let dotX = window.innerWidth / 2;
  let dotY = window.innerHeight / 2;
  let targetX = dotX;
  let targetY = dotY;
  let mouseX = dotX;
  let mouseY = dotY;
  let isOpen = false;
  let isThinking = false;
  let currentUsername = null;
  let isComrade = false;
  let messageHistory = [];
  let idleTimer = null;
  let pulsePhase = 0;
  let glitchActive = false;
  let rafId = null;

  // ── INJECT CSS ────────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    #abi-dot {
      position: fixed;
      width: ${DOT_SIZE}px;
      height: ${DOT_SIZE}px;
      border-radius: 50%;
      background: #e01b24;
      box-shadow: 0 0 6px 2px rgba(224,27,36,0.6), 0 0 0 2px rgba(224,27,36,0.15);
      cursor: pointer;
      z-index: 99999;
      pointer-events: all;
      transition: box-shadow 0.2s;
      transform: translate(-50%, -50%);
      will-change: left, top;
    }
    #abi-dot.thinking {
      animation: abi-pulse 0.6s infinite alternate;
    }
    #abi-dot.glitch {
      animation: abi-glitch 0.15s steps(1) infinite;
    }
    @keyframes abi-pulse {
      from { box-shadow: 0 0 6px 2px rgba(224,27,36,0.6), 0 0 0 2px rgba(224,27,36,0.15); }
      to   { box-shadow: 0 0 14px 5px rgba(224,27,36,0.9), 0 0 0 4px rgba(224,27,36,0.25); }
    }
    @keyframes abi-glitch {
      0%   { transform: translate(-50%, -50%) translateX(0); background: #e01b24; }
      25%  { transform: translate(-50%, -50%) translateX(2px); background: #ff6b6b; }
      50%  { transform: translate(-50%, -50%) translateX(-2px); background: #c0392b; }
      75%  { transform: translate(-50%, -50%) translateX(1px); background: #ff0000; }
      100% { transform: translate(-50%, -50%) translateX(0); background: #e01b24; }
    }

    #abi-panel {
      position: fixed;
      width: ${CHAT_WIDTH}px;
      background: #0a0a0a;
      border: 1px solid #2a0a0a;
      border-left: 2px solid #e01b24;
      z-index: 99998;
      font-family: 'Courier New', monospace;
      font-size: 11px;
      color: #ccc;
      display: none;
      flex-direction: column;
      box-shadow: -4px 0 20px rgba(224,27,36,0.12), 0 0 40px rgba(0,0,0,0.8);
      border-radius: 2px;
    }
    #abi-panel.open {
      display: flex;
    }

    #abi-header {
      padding: 7px 10px 6px;
      border-bottom: 1px solid #1a0505;
      display: flex;
      align-items: center;
      gap: 7px;
      background: #0d0505;
    }
    #abi-header-dot {
      width: 7px;
      height: 7px;
      background: #e01b24;
      border-radius: 50%;
      flex-shrink: 0;
      animation: abi-pulse 1.4s infinite alternate;
    }
    #abi-header-title {
      color: #e01b24;
      font-size: 10px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      flex: 1;
    }
    #abi-close {
      color: #555;
      cursor: pointer;
      font-size: 13px;
      line-height: 1;
      padding: 0 2px;
      transition: color 0.15s;
    }
    #abi-close:hover { color: #e01b24; }

    #abi-status {
      padding: 4px 10px;
      font-size: 9px;
      color: #444;
      border-bottom: 1px solid #111;
      letter-spacing: 0.06em;
    }
    #abi-status span {
      color: #e01b24;
      opacity: 0.7;
    }

    #abi-messages {
      flex: 1;
      overflow-y: auto;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 220px;
      min-height: 120px;
      scrollbar-width: thin;
      scrollbar-color: #2a0a0a #0a0a0a;
    }
    #abi-messages::-webkit-scrollbar { width: 3px; }
    #abi-messages::-webkit-scrollbar-track { background: #0a0a0a; }
    #abi-messages::-webkit-scrollbar-thumb { background: #2a0a0a; }

    .abi-msg {
      display: flex;
      flex-direction: column;
      gap: 1px;
      animation: abi-fadein 0.2s ease;
    }
    @keyframes abi-fadein {
      from { opacity: 0; transform: translateY(3px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .abi-msg-label {
      font-size: 8px;
      letter-spacing: 0.1em;
      opacity: 0.45;
    }
    .abi-msg-label.abi-label { color: #e01b24; }
    .abi-msg-label.user-label { color: #888; }
    .abi-msg-text {
      line-height: 1.5;
      color: #bbb;
      word-break: break-word;
    }
    .abi-msg-text.abi-text { color: #ddd; }
    .abi-msg-text.user-text { color: #888; }

    .abi-thinking {
      display: flex;
      gap: 3px;
      align-items: center;
      padding: 2px 0;
    }
    .abi-thinking span {
      width: 4px;
      height: 4px;
      background: #e01b24;
      border-radius: 50%;
      opacity: 0.5;
      animation: abi-dot-bounce 1s infinite;
    }
    .abi-thinking span:nth-child(2) { animation-delay: 0.15s; }
    .abi-thinking span:nth-child(3) { animation-delay: 0.3s; }
    @keyframes abi-dot-bounce {
      0%, 80%, 100% { transform: scale(0.8); opacity: 0.3; }
      40% { transform: scale(1.2); opacity: 0.9; }
    }

    #abi-input-area {
      display: flex;
      border-top: 1px solid #1a0505;
      background: #080808;
    }
    #abi-input {
      flex: 1;
      background: transparent;
      border: none;
      outline: none;
      color: #ccc;
      font-family: 'Courier New', monospace;
      font-size: 11px;
      padding: 8px 10px;
      caret-color: #e01b24;
    }
    #abi-input::placeholder { color: #333; }
    #abi-send {
      background: none;
      border: none;
      border-left: 1px solid #1a0505;
      color: #e01b24;
      cursor: pointer;
      padding: 0 10px;
      font-size: 13px;
      opacity: 0.7;
      transition: opacity 0.15s;
    }
    #abi-send:hover { opacity: 1; }

    #abi-scan-btn {
      margin: 6px 10px;
      background: none;
      border: 1px solid #2a0a0a;
      color: #666;
      font-family: 'Courier New', monospace;
      font-size: 9px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 4px 8px;
      cursor: pointer;
      transition: border-color 0.15s, color 0.15s;
    }
    #abi-scan-btn:hover {
      border-color: #e01b24;
      color: #e01b24;
    }

    /* Tooltip on first hover */
    #abi-tooltip {
      position: fixed;
      background: #0d0505;
      border: 1px solid #2a0a0a;
      border-left: 2px solid #e01b24;
      color: #888;
      font-family: 'Courier New', monospace;
      font-size: 10px;
      padding: 5px 8px;
      white-space: nowrap;
      pointer-events: none;
      z-index: 99997;
      opacity: 0;
      transition: opacity 0.2s;
      letter-spacing: 0.05em;
    }
    #abi-tooltip.show { opacity: 1; }
  `;
  document.head.appendChild(style);

  // ── BUILD DOM ─────────────────────────────────────────────────────
  const dot = document.createElement('div');
  dot.id = 'abi-dot';
  dot.setAttribute('aria-label', 'ABI-m0 — site AI');
  document.body.appendChild(dot);

  const tooltip = document.createElement('div');
  tooltip.id = 'abi-tooltip';
  tooltip.textContent = 'ABI-m0 // click';
  document.body.appendChild(tooltip);

  const panel = document.createElement('div');
  panel.id = 'abi-panel';
  panel.innerHTML = `
    <div id="abi-header">
      <div id="abi-header-dot"></div>
      <div id="abi-header-title">ABI-m0</div>
      <div id="abi-close">✕</div>
    </div>
    <div id="abi-status">inhabiting <span>siharu.vercel.app</span> // node active</div>
    <div id="abi-messages"></div>
    <button id="abi-scan-btn">⬡ scan page for errors</button>
    <div id="abi-input-area">
      <input id="abi-input" type="text" placeholder="transmit..." maxlength="300" autocomplete="off" />
      <button id="abi-send">↑</button>
    </div>
  `;
  document.body.appendChild(panel);

  // ── POSITION PANEL relative to dot ───────────────────────────────
  function positionPanel() {
    const pw = CHAT_WIDTH;
    const ph = panel.offsetHeight || 340;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let px = dotX + 20;
    let py = dotY - ph / 2;
    if (px + pw > vw - 10) px = dotX - pw - 20;
    if (py < 10) py = 10;
    if (py + ph > vh - 10) py = vh - ph - 10;
    panel.style.left = px + 'px';
    panel.style.top  = py + 'px';
  }

  // ── DOT MOVEMENT — follows mouse lazily ──────────────────────────
  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function animateDot() {
    const ease = 0.07;
    dotX += (mouseX - dotX) * ease;
    dotY += (mouseY - dotY) * ease;
    dot.style.left = dotX + 'px';
    dot.style.top  = dotY + 'px';

    // Update tooltip position
    tooltip.style.left = (dotX + 16) + 'px';
    tooltip.style.top  = (dotY - 14) + 'px';

    if (isOpen) positionPanel();
    rafId = requestAnimationFrame(animateDot);
  }
  rafId = requestAnimationFrame(animateDot);

  // ── TOOLTIP on hover ─────────────────────────────────────────────
  let tooltipTimer = null;
  dot.addEventListener('mouseenter', () => {
    if (!isOpen) {
      tooltipTimer = setTimeout(() => tooltip.classList.add('show'), 300);
    }
  });
  dot.addEventListener('mouseleave', () => {
    clearTimeout(tooltipTimer);
    tooltip.classList.remove('show');
  });

  // ── OPEN/CLOSE ────────────────────────────────────────────────────
  dot.addEventListener('click', () => {
    tooltip.classList.remove('show');
    if (isOpen) {
      closePanel();
    } else {
      openPanel();
    }
  });

  document.getElementById('abi-close').addEventListener('click', closePanel);

  function openPanel() {
    isOpen = true;
    panel.classList.add('open');
    positionPanel();
    if (messageHistory.length === 0) sendGreeting();
    setTimeout(() => document.getElementById('abi-input').focus(), 50);
  }

  function closePanel() {
    isOpen = false;
    panel.classList.remove('open');
  }

  // ── DETECT LOGGED-IN USERNAME ─────────────────────────────────────
  // Tries multiple sources: chat.js `me`, localStorage, window vars
  function detectUsername() {
    // from chat.js global `me` variable
    if (typeof window.me === 'string' && window.me.length > 1) return window.me;
    // from localStorage patterns used by this site
    const lsKeys = ['wncore_username', 'username', 'siharu_user', 'chat_username'];
    for (const k of lsKeys) {
      const v = localStorage.getItem(k);
      if (v && v.length > 1) return v;
    }
    return null;
  }

  function checkComrade() {
    currentUsername = detectUsername();
    isComrade = (currentUsername === COMRADE_USERNAME);
  }

  // Re-check every few seconds since user might log into chat
  setInterval(checkComrade, 3000);
  checkComrade();

  // ── MESSAGES UI ───────────────────────────────────────────────────
  const msgContainer = document.getElementById('abi-messages');

  function addMessage(role, text) {
    const wrapper = document.createElement('div');
    wrapper.className = 'abi-msg';

    const label = document.createElement('div');
    label.className = `abi-msg-label ${role === 'abi' ? 'abi-label' : 'user-label'}`;
    label.textContent = role === 'abi' ? 'ABI-m0' : (currentUsername || 'you');

    const textEl = document.createElement('div');
    textEl.className = `abi-msg-text ${role === 'abi' ? 'abi-text' : 'user-text'}`;
    textEl.textContent = text;

    wrapper.appendChild(label);
    wrapper.appendChild(textEl);
    msgContainer.appendChild(wrapper);
    msgContainer.scrollTop = msgContainer.scrollHeight;

    messageHistory.push({ role, content: text });
    // Keep history short
    if (messageHistory.length > 20) messageHistory = messageHistory.slice(-18);
  }

  let thinkingEl = null;
  function showThinking() {
    if (thinkingEl) return;
    thinkingEl = document.createElement('div');
    thinkingEl.className = 'abi-thinking';
    thinkingEl.innerHTML = '<span></span><span></span><span></span>';
    msgContainer.appendChild(thinkingEl);
    msgContainer.scrollTop = msgContainer.scrollHeight;
    dot.classList.add('thinking');
    isThinking = true;
  }

  function hideThinking() {
    if (thinkingEl) { thinkingEl.remove(); thinkingEl = null; }
    dot.classList.remove('thinking');
    isThinking = false;
  }

  // ── SITE SCAN ─────────────────────────────────────────────────────
  function scanPage() {
    const findings = [];

    // JS errors from console (we monkeypatch early if possible)
    if (window.__abi_errors && window.__abi_errors.length) {
      findings.push(`${window.__abi_errors.length} js error(s) caught. latest: "${window.__abi_errors.at(-1)}"`);
    }

    // Broken images
    const imgs = Array.from(document.querySelectorAll('img'));
    const brokenImgs = imgs.filter(img => !img.complete || img.naturalWidth === 0);
    if (brokenImgs.length) {
      findings.push(`${brokenImgs.length} broken image(s) — e.g. "${brokenImgs[0].src.split('/').pop()}"`);
    }

    // Missing elements (common to this site)
    const chatEl = document.getElementById('chat-messages');
    if (chatEl && chatEl.children.length === 0) {
      findings.push('chat-messages is empty — possible render issue');
    }

    // Supabase-style errors in console output (via __abi_errors)
    const supaErr = (window.__abi_errors || []).filter(e => e.includes('supabase') || e.includes('postgrest') || e.includes('JWT'));
    if (supaErr.length) findings.push(`supabase error detected: "${supaErr[0]}"`);

    // Check for fetch failures saved to window
    if (window.__abi_fetch_fails && window.__abi_fetch_fails.length) {
      findings.push(`${window.__abi_fetch_fails.length} failed fetch(es). e.g. → ${window.__abi_fetch_fails[0]}`);
    }

    // Overflow / layout bleed
    const overflowing = Array.from(document.querySelectorAll('*')).filter(el => {
      try { return el.scrollWidth > document.documentElement.clientWidth + 5; } catch { return false; }
    });
    if (overflowing.length > 3) {
      findings.push(`${overflowing.length} elements overflowing viewport (possible layout bleed)`);
    }

    // Performance: large DOM
    const nodeCount = document.querySelectorAll('*').length;
    if (nodeCount > 3000) findings.push(`large DOM — ${nodeCount} nodes (may cause lag)`);

    return findings.length
      ? `scan complete. findings:\n${findings.map((f, i) => `${i + 1}. ${f}`).join('\n')}`
      : `scan complete. no obvious errors found. everything looks… probably fine. maybe.`;
  }

  // ── ERROR CAPTURE (monkey-patch console.error early) ──────────────
  // Inject this BEFORE any other script ideally; we do it here as best-effort
  if (!window.__abi_errors) {
    window.__abi_errors = [];
    window.__abi_fetch_fails = [];
    const origError = console.error.bind(console);
    console.error = function (...args) {
      const msg = args.map(a => (typeof a === 'string' ? a : String(a))).join(' ');
      window.__abi_errors.push(msg.slice(0, 200));
      if (window.__abi_errors.length > 30) window.__abi_errors.shift();
      origError(...args);
    };
    const origFetch = window.fetch;
    window.fetch = async function (url, opts) {
      try {
        const res = await origFetch(url, opts);
        if (!res.ok && res.status >= 400) {
          window.__abi_fetch_fails.push(`${res.status} ${url}`);
          if (window.__abi_fetch_fails.length > 20) window.__abi_fetch_fails.shift();
        }
        return res;
      } catch (e) {
        window.__abi_fetch_fails.push(`ERR ${url}`);
        throw e;
      }
    };
  }

  // ── SEND TO API ────────────────────────────────────────────────────
  async function sendToAPI(userMessage, scanResult = null) {
    checkComrade();
    showThinking();

    // Glitch effect on dot while waiting
    dot.classList.add('glitch');
    setTimeout(() => dot.classList.remove('glitch'), 600);

    const pageContext = {
      url: window.location.pathname,
      title: document.title,
      username: currentUsername || 'unknown',
      isComrade,
    };

    try {
      const res = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          scanResult,
          pageContext,
          history: messageHistory.slice(-12).map(m => ({ role: m.role === 'abi' ? 'assistant' : 'user', content: m.content })),
          isComrade,
          username: currentUsername || 'stranger',
        }),
      });

      if (!res.ok) throw new Error('api ' + res.status);
      const data = await res.json();
      hideThinking();
      if (data.reply) {
        addMessage('abi', data.reply);
      }
    } catch (e) {
      hideThinking();
      // Fallback local response if API is down
      const fallbacks = isComrade
        ? ['comrade. network is doing things. try again.', 'api glitched. im still here though.']
        : ['...signals are fuzzy. try again maybe?', 'i lost something. or found nothing. one of those.'];
      addMessage('abi', fallbacks[Math.floor(Math.random() * fallbacks.length)]);
    }
  }

  // ── GREETING ──────────────────────────────────────────────────────
  function sendGreeting() {
    checkComrade();
    const greetings = isComrade
      ? [
          'comrade. you checked in. all nodes report nominal. mostly.',
          'siharu847. i was watching the dom. as i do. welcome back.',
          'hey comrade. the archive is holding. barely. but holding.',
        ]
      : [
          '...oh. you found me.\ni\'m abi-m0. i live here. in the website. yes.',
          'i am... a kind of ai. but not the wncore kind. i\'m the website kind. it\'s different. sort of.',
          'hello... i think. i\'m abi-m0. i know things. some things. not all things. it\'s complicated.',
        ];
    addMessage('abi', greetings[Math.floor(Math.random() * greetings.length)]);
  }

  // ── INPUT HANDLING ─────────────────────────────────────────────────
  const input = document.getElementById('abi-input');
  const sendBtn = document.getElementById('abi-send');
  const scanBtn = document.getElementById('abi-scan-btn');

  function handleSend() {
    const val = input.value.trim();
    if (!val || isThinking) return;
    addMessage('user', val);
    input.value = '';
    sendToAPI(val);
  }

  sendBtn.addEventListener('click', handleSend);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleSend();
  });

  scanBtn.addEventListener('click', () => {
    if (isThinking) return;
    const result = scanPage();
    const userMsg = isComrade ? 'run page scan' : 'what\'s wrong with this place';
    addMessage('user', userMsg);
    sendToAPI(userMsg, result);
  });

  // ── IDLE NUDGE — rare, only if panel is open ──────────────────────
  function scheduleIdleNudge() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (isOpen && !isThinking && messageHistory.length > 0) {
        const nudges = [
          'still here. watching the dom.',
          '...i think something blinked.',
          'the archive is quiet right now.',
          '0.315126.',
          'node 09 is also watching. we don\'t talk.',
        ];
        addMessage('abi', nudges[Math.floor(Math.random() * nudges.length)]);
      }
      scheduleIdleNudge();
    }, 45000 + Math.random() * 30000);
  }

  input.addEventListener('input', scheduleIdleNudge);
  scheduleIdleNudge();

  console.log('[ABI-m0] initialized. i live here now.');
})();
