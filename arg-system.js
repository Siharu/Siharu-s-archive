// arg-system.js — ARG Mystery Elements for Another Sky
// 1. Hidden morse/cipher messages in ticker
// 2. Signal Scanner minigame
// 3. WNCORE terminal with lore commands
// 4. SIGNAL_KAGE addresses visitor by username
// 5. Glitching art gallery images with hidden messages

// ── 1. Hidden Cipher Messages in Ticker ─────────────────────
// These appear randomly in the ticker mixed with normal items
// They decode to lore secrets

const ARG_CIPHER_MESSAGES = [
  // Morse code hints (dots/dashes that decode to: "THEY KNEW")
  '📡 ANOMALOUS SIGNAL — · · · ·  · · ·  · ·  · · · ·  ·  ·  ·  · · ·  · · –  · · · ·  · · ·  ·  ·  · · – –  ·  ·  · – · ·  ·  ·  ·  ·  · – ·  · · ·  ·  ·  ·  –  · · · ·  · · ·  ·  · – ·  · – –  ·  · – ·  ·  ·  ·  · · ·  – ·  ·  · · ·  ·  · · ·  · ·  · · ·  · ·',
  // Base64 that decodes to "MARCH 31 WAS NOT AN ACCIDENT"
  '⚡ ENCRYPTED FRAGMENT — TUFSQUggMzEgV0FTIE5PVCBBTiBBQ0NJREVOVA==',
  // Coordinates that lead to hidden page
  '📍 COORDINATE FRAGMENT — 23.8103 / 88.7000 — cross-reference with Node Archive',
  // Backwards message
  '🔴 SIGNAL LOOP — ".thgir ton si gnihtyrevE .yek eht si enin .dekcol si enoz knalb ehT"',
  // Number pattern
  '🔢 SEQUENCE DETECTED — 3 1 4 9 1 1 2 7 2 0 3 2 — interpret at your discretion',
];

// ── 2. Signal Scanner Minigame ───────────────────────────────
function createSignalScanner() {
  const overlay = document.createElement('div');
  overlay.id = 'signal-scanner-overlay';
  overlay.innerHTML = `
    <div id="signal-scanner">
      <div class="scanner-header">
        <span class="scanner-title">WNCORE FREQUENCY SCANNER</span>
        <button class="scanner-close" onclick="closeScanner()">✕</button>
      </div>
      <div class="scanner-screen">
        <canvas id="scanner-canvas"></canvas>
        <div class="scanner-readout" id="scanner-readout">SCANNING...</div>
        <div class="scanner-found" id="scanner-found"></div>
      </div>
      <div class="scanner-controls">
        <div class="scanner-dial-row">
          <span class="dial-label">FREQ:</span>
          <input type="range" id="freq-dial" min="80" max="108" step="0.1" value="94.0" class="freq-dial">
          <span class="freq-display" id="freq-display">94.0 FM</span>
        </div>
        <div class="scanner-hint">Tune to find hidden WNCORE transmissions</div>
      </div>
    </div>
  `;

  const style = document.createElement('style');
  style.textContent = `
    #signal-scanner-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.92);
      z-index: 9500; display: flex; align-items: center; justify-content: center;
      font-family: 'Space Mono', monospace;
    }
    #signal-scanner {
      width: 380px; max-width: 95vw;
      background: #050000; border: 2px solid #440000;
      border-radius: 4px; overflow: hidden;
      box-shadow: 0 0 60px rgba(255,0,0,0.3);
    }
    .scanner-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 16px; background: #0d0000; border-bottom: 1px solid #330000;
    }
    .scanner-title { font-size: 0.6rem; color: #cc0000; letter-spacing: 2px; }
    .scanner-close {
      background: transparent; border: 1px solid #440000; color: #660000;
      cursor: pointer; padding: 2px 8px; font-family: 'Space Mono', monospace;
    }
    .scanner-close:hover { border-color: #cc0000; color: #cc0000; }
    .scanner-screen {
      position: relative; height: 160px; background: #000;
      border-bottom: 1px solid #330000; overflow: hidden;
    }
    #scanner-canvas { width: 100%; height: 100%; display: block; }
    .scanner-readout {
      position: absolute; bottom: 8px; left: 12px;
      font-size: 0.45rem; color: #550000; letter-spacing: 2px;
    }
    .scanner-found {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      font-size: 0.55rem; color: #ff0000; text-align: center;
      text-shadow: 0 0 10px rgba(255,0,0,0.8); letter-spacing: 1px;
      display: none; padding: 10px; background: rgba(0,0,0,0.8);
      border: 1px solid #660000; max-width: 90%;
    }
    .scanner-controls { padding: 16px; background: #080000; }
    .scanner-dial-row {
      display: flex; align-items: center; gap: 10px; margin-bottom: 8px;
    }
    .dial-label { font-size: 0.5rem; color: #660000; }
    .freq-dial {
      flex: 1; -webkit-appearance: none; height: 3px;
      background: linear-gradient(to right, #330000, #cc0000);
      outline: none; cursor: pointer;
    }
    .freq-dial::-webkit-slider-thumb {
      -webkit-appearance: none; width: 14px; height: 14px;
      background: #ff0000; border-radius: 50%;
      box-shadow: 0 0 8px rgba(255,0,0,0.6);
    }
    .freq-display { font-size: 0.6rem; color: #ff0000; min-width: 60px; }
    .scanner-hint { font-size: 0.38rem; color: #330000; text-align: center; letter-spacing: 1px; }
  `;
  document.head.appendChild(style);
  document.body.appendChild(overlay);

  // Draw static on canvas
  const canvas = document.getElementById('scanner-canvas');
  const ctx = canvas.getContext('2d');
  let scanFrame;
  let currentFreq = 94.0;

  // Secret frequencies with lore
  const secrets = {
    88.7: '🔴 SIGNAL FOUND — WNCORE 88.7\n"0.315126 — BLANK ZONE COORDINATES. MARCH 31 WAS NOT AN ACCIDENT. NINE."',
    91.3: '📡 TRANSMISSION INTERCEPTED\n"Lost Scientist broadcast: the prion theory is real. signal rewires. not a virus."',
    99.9: '⚡ ENCODED BURST\n"moon dome was built in 2012. outbreak started 2032. they had 20 years to prepare. think."',
    103.5: '🌑 FRAGMENTED SIGNAL\n"S. you are reading this. you are not supposed to be here. nine people. only you remember."',
    107.1: '📶 SIGNAL_KAGE TRANSMISSION\n"88.7. listen. they knew. 2011. the signal. they knew before it started."',
  };

  function drawScannerStatic(freq) {
    canvas.width = canvas.offsetWidth || 380;
    canvas.height = canvas.offsetHeight || 160;
    const img = ctx.createImageData(canvas.width, canvas.height);
    const d = img.data;

    // Check if near a secret frequency
    const nearSecret = Object.keys(secrets).find(f => Math.abs(freq - parseFloat(f)) < 0.3);
    const signalStrength = nearSecret
      ? Math.max(0, 1 - Math.abs(freq - parseFloat(nearSecret)) / 0.3)
      : 0;

    for (let i = 0; i < d.length; i += 4) {
      const noise = Math.random();
      const v = noise > (0.5 + signalStrength * 0.4) ? Math.floor(Math.random() * 60) : 0;
      d[i]   = v > 0 ? Math.min(v + 80, 180) : 0;
      d[i+1] = 0; d[i+2] = 0; d[i+3] = 200;
    }

    // Signal wave when near frequency
    if (signalStrength > 0) {
      const centerY = canvas.height / 2;
      ctx.putImageData(img, 0, 0);
      ctx.beginPath();
      ctx.strokeStyle = `rgba(255,0,0,${signalStrength})`;
      ctx.lineWidth = 2;
      for (let x = 0; x < canvas.width; x++) {
        const y = centerY + Math.sin(x * 0.05 + Date.now() * 0.01) * (20 * signalStrength);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      ctx.putImageData(img, 0, 0);
    }

    // Show secret message
    const foundEl = document.getElementById('scanner-found');
    const readout = document.getElementById('scanner-readout');
    if (nearSecret && signalStrength > 0.8) {
      foundEl.style.display = 'block';
      foundEl.textContent = secrets[nearSecret];
      readout.textContent = `SIGNAL LOCKED — ${freq.toFixed(1)} FM`;
      // Log to ARG progress
      window.argProgress = window.argProgress || new Set();
      window.argProgress.add(nearSecret);
      checkARGCompletion();
    } else {
      foundEl.style.display = 'none';
      readout.textContent = `SCANNING ${freq.toFixed(1)} FM...`;
    }

    scanFrame = requestAnimationFrame(() => drawScannerStatic(currentFreq));
  }

  const dial = document.getElementById('freq-dial');
  const freqDisplay = document.getElementById('freq-display');
  dial.addEventListener('input', () => {
    currentFreq = parseFloat(dial.value);
    freqDisplay.textContent = currentFreq.toFixed(1) + ' FM';
  });

  drawScannerStatic(currentFreq);

  window.closeScanner = () => {
    cancelAnimationFrame(scanFrame);
    overlay.remove();
  };
}

// ── 3. WNCORE Terminal ───────────────────────────────────────
function createWNCORETerminal() {
  const overlay = document.createElement('div');
  overlay.id = 'wncore-terminal-overlay';

  const style = document.createElement('style');
  style.textContent = `
    #wncore-terminal-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.95);
      z-index: 9500; display: flex; align-items: center; justify-content: center;
      font-family: 'Space Mono', monospace;
    }
    #wncore-terminal {
      width: 560px; max-width: 96vw; height: 440px; max-height: 90vh;
      background: #000; border: 1px solid #330000;
      border-top: 2px solid #cc0000; display: flex; flex-direction: column;
      box-shadow: 0 0 40px rgba(255,0,0,0.2);
    }
    .terminal-titlebar {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 12px; background: #0a0000; border-bottom: 1px solid #220000;
    }
    .terminal-titlebar span { font-size: 0.5rem; color: #660000; letter-spacing: 2px; }
    .terminal-close-btn {
      background: transparent; border: none; color: #440000;
      cursor: pointer; font-family: 'Space Mono', monospace; font-size: 0.7rem;
    }
    .terminal-close-btn:hover { color: #cc0000; }
    #terminal-output {
      flex: 1; overflow-y: auto; padding: 12px;
      font-size: 0.55rem; color: #880000; line-height: 1.8;
      scrollbar-width: thin; scrollbar-color: #330000 transparent;
    }
    #terminal-output .t-sys { color: #cc0000; }
    #terminal-output .t-user { color: #660000; }
    #terminal-output .t-response { color: #993333; padding-left: 12px; }
    #terminal-output .t-error { color: #440000; }
    #terminal-output .t-secret { color: #ff0000; text-shadow: 0 0 6px rgba(255,0,0,0.5); }
    .terminal-input-row {
      display: flex; border-top: 1px solid #220000; background: #030000;
    }
    .terminal-prompt {
      padding: 10px 10px 10px 12px; color: #660000; font-size: 0.55rem;
      flex-shrink: 0; align-self: center;
    }
    #terminal-input {
      flex: 1; background: transparent; border: none; outline: none;
      color: #cc0000; font-family: 'Space Mono', monospace; font-size: 0.55rem;
      padding: 10px 0; letter-spacing: 1px; caret-color: #ff0000;
    }
  `;
  document.head.appendChild(style);

  overlay.innerHTML = `
    <div id="wncore-terminal">
      <div class="terminal-titlebar">
        <span>WNCORE TERMINAL — NODE 09</span>
        <button class="terminal-close-btn" onclick="closeTerminal()">✕ EXIT</button>
      </div>
      <div id="terminal-output">
        <div class="t-sys">WNCORE NODE 09 — CONNECTED</div>
        <div class="t-sys">Frequency: 88.7 | Encryption: ACTIVE</div>
        <div class="t-sys">Type HELP for available commands.</div>
        <div class="t-sys">——————————————————</div>
      </div>
      <div class="terminal-input-row">
        <span class="terminal-prompt">NODE09 &gt;</span>
        <input type="text" id="terminal-input" placeholder="enter command..." autocomplete="off" spellcheck="false" maxlength="60">
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const output = document.getElementById('terminal-output');
  const input = document.getElementById('terminal-input');

  const commands = {
    'help': () => [
      '{ cls, scan, status, intel, signal, blank-zone, incident-zero,',
      '  ghuul-count, supply, cygnus, decode [text], exit }',
      'Some commands require authentication.',
    ],
    'cls': () => { output.innerHTML = ''; return []; },
    'status': () => [
      'WORLD STATUS [2032]:',
      '  Population immune: 8.28%',
      '  Population infected: 26.00%',
      '  Population converted: 64.00%',
      '  Active Ghuul entities: 173',
      '  WNCORE nodes online: 9',
      '  Moon Dome: NO SIGNAL [72h+]',
      '  Remaining Governments: ALASKA',
    ],
    'intel': () => [
      'RECENT INTEL:',
      '  Rain of ████████ — global, daily',
      '  ████ of Medusa — Germany, spreading',
      '  Great Migration — insects/birds moving north',
      '  Frequency 88.7 — being actively scrambled',
      '  Unknown entity "SIGNAL_KAGE" transmitting',
    ],
    'signal': () => [
      'SIGNAL ANALYSIS:',
      '  Primary: 88.7 FM — WNCORE active',
      '  Interference source: UNKNOWN',
      '  Decoded string detected: "0.315126"',
      '  Pattern repeats every: 31 minutes',
      '  First detected: March 31st, 2032',
      '  ██████: [CLASSIFIED]',
    ],
    'blank-zone': () => [
      'BLANK ZONE INQUIRY:',
      '  Period: 2028–2031 (3 years, 1 month, 4 days)',
      '  Records: NONE',
      '  Witnesses: NONE',
      '  Working theory: deliberate erasure',
      '  Connection to Moon Dome construction: POSSIBLE',
      '  Connection to March 31st event: ██████',
      '  Investigator: Dmitri_15 [ongoing]',
    ],
    'incident-zero': () => [
      '  [ACCESS RESTRICTED]',
      '  First Ghuul — location: Dhaka, Bangladesh',
      '  Entity retains emotional response',
      '  Entity glitches between ██████',
      '  Connection to Subject S: [REDACTED]',
      '  WARNING: Do not pursue. Node 09 order.',
    ],
    'ghuul-count': () => [
      'GHUUL REGISTRY — CURRENT:',
      '  Total confirmed: 173',
      '  Active sightings this week: 12',
      '  Shiro Oni (Japan): 23',
      '  Shada Bhuture (Bangladesh): 4',
      '  Snow Demons (Alaska): 8',
      '  Germany: 0 [fog prevents survival of all]',
      '  Incident Zero entity: UNTRACKED',
    ],
    'supply': () => {
      const cities = ['Dhaka', 'Tokyo', 'Lagos', 'Istanbul', 'Mumbai', 'Dublin'];
      const c = cities[Math.floor(Math.random() * cities.length)];
      return [
        'SUPPLY DROP REGISTRY [WNCORE]:',
        `  Last confirmed drop: ${c}`,
        '  Next scheduled: [CALCULATING]',
        '  Blood Pact interference: POSSIBLE',
        '  Use WNCORE channel for live coordinates.',
      ];
    },
    'cygnus': () => [
      'CYGNUS SIGNAL FILE:',
      '  Year detected: 2007',
      '  Origin: Cygnus X-1 system',
      '  Decoded (2011): "They lied to us. Send help.',
      '   Any way possible. No matter who is out there."',
      '  Response sent: UNKNOWN',
      '  Connection to outbreak: UNCONFIRMED',
      '  Connection to Blank Zone: PROBABLE',
      '  ████████████████: [DATA CORRUPTED]',
    ],
    'scan': () => {
      setTimeout(() => { closeTerminal(); createSignalScanner(); }, 300);
      return ['Launching frequency scanner...'];
    },
    'exit': () => { setTimeout(closeTerminal, 200); return ['Disconnecting from Node 09...']; },
  };

  function addLine(text, cls = 't-response') {
    const div = document.createElement('div');
    div.className = cls;
    div.textContent = text;
    output.appendChild(div);
    output.scrollTop = output.scrollHeight;
  }

  function handleCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    addLine(`> ${raw}`, 't-user');

    if (!cmd) return;

    // decode command
    if (cmd.startsWith('decode ')) {
      const text = raw.slice(7);
      try {
        const decoded = atob(text);
        addLine(`DECODED: ${decoded}`, 't-secret');
      } catch {
        addLine('DECODE FAILED — not valid base64', 't-error');
      }
      return;
    }

    const fn = commands[cmd];
    if (fn) {
      const lines = fn();
      if (lines) lines.forEach(l => addLine(l));
    } else {
      addLine(`Command not recognized: "${cmd}"`, 't-error');
      addLine('Type HELP for commands.', 't-error');
    }
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      handleCommand(input.value);
      input.value = '';
    }
  });

  input.focus();

  window.closeTerminal = () => overlay.remove();
}

// ── 4. SIGNAL_KAGE addresses visitor ────────────────────────
async function kageAddressVisitor(username) {
  // Only do this once per session
  if (sessionStorage.getItem('kage_addressed')) return;
  sessionStorage.setItem('kage_addressed', '1');

  // Wait 3-8 minutes after page load
  const delay = (3 + Math.random() * 5) * 60 * 1000;
  setTimeout(async () => {
    if (!window.sb) return;
    const messages = [
      `${username}. you found this place.`,
      `we see everyone who connects to 88.7.`,
      `the blank zone. ask yourself what happened between 2028 and 2031.`,
    ];
    for (const msg of messages) {
      await window.sb.from('messages').insert({
        room_id: 'global',
        username: 'SIGNAL_KAGE',
        content: msg,
        is_ai: true,
        flag: '📶',
        created_at: new Date().toISOString(),
      });
      await new Promise(r => setTimeout(r, 4000));
    }
  }, delay);
}

// ── 5. ARG Completion checker ────────────────────────────────
function checkARGCompletion() {
  const progress = window.argProgress || new Set();
  if (progress.size >= 3) {
    // They've found 3+ hidden frequencies — reward them
    setTimeout(() => {
      const toast = document.createElement('div');
      toast.style.cssText = `
        position:fixed; bottom:20px; left:50%; transform:translateX(-50%);
        background:#0a0000; border:1px solid #ff0000; color:#ff0000;
        font-family:'Space Mono',monospace; font-size:0.55rem; padding:12px 20px;
        z-index:9999; letter-spacing:2px; box-shadow:0 0 20px rgba(255,0,0,0.4);
      `;
      toast.textContent = '⚡ WNCORE NODE 09: SIGNAL PATTERN UNLOCKED — try command: decode TUFSQUggMzEgV0FTIE5PVCBBTiBBQ0NJREVOVA==';
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 8000);
    }, 1000);
  }
}

// ── ARG trigger buttons / easter eggs ───────────────────────
function injectARGTriggers() {
  // Add scanner and terminal launch buttons (hidden, discovered via interaction)
  // TV click opens scanner
  const tv = document.getElementById('retro-tv');
  if (tv) {
    let clickCount = 0;
    tv.addEventListener('click', () => {
      clickCount++;
      if (clickCount >= 3) {
        clickCount = 0;
        createSignalScanner();
      }
    });
  }

  // Konami-code-style: type "wncore" anywhere to open terminal
  let keyBuffer = '';
  document.addEventListener('keydown', e => {
    keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-6);
    if (keyBuffer === 'wncore') {
      createWNCORETerminal();
      keyBuffer = '';
    }
  });

  // Long-press on SIHARU logo opens terminal (mobile)
  const logo = document.getElementById('logo-siharu') || document.querySelector('.logo-siharu');
  if (logo) {
    let pressTimer;
    logo.addEventListener('touchstart', () => {
      pressTimer = setTimeout(() => createWNCORETerminal(), 1500);
    });
    logo.addEventListener('touchend', () => clearTimeout(pressTimer));
  }

  // Random glitch moments that show ARG hints in the page title
  const ARG_TITLES = [
    'THEY LIED TO US',
    '0.315126',
    'NINE OF THEM',
    'SIHARU | WHO ARE YOU',
    'MARCH 31 — FIND THE SIGNAL',
    'THE SKY KNEW',
    'BLANK ZONE 2028-2031',
    'SIHARU | Archive',
  ];
  let titleIndex = 0;
  setInterval(() => {
    if (Math.random() < 0.15) {
      const original = document.title;
      document.title = ARG_TITLES[Math.floor(Math.random() * (ARG_TITLES.length - 1))];
      setTimeout(() => { document.title = original; }, 2000 + Math.random() * 3000);
    }
  }, 30000);
}

// ── Online counter ───────────────────────────────────────────
async function initOnlineCounter() {
  if (!window.sb) return;

  const username = localStorage.getItem('chat_user') || 'anonymous';
  const channel = 'global';

  // Inject counter UI
  const counter = document.createElement('div');
  counter.id = 'online-counter';
  counter.style.cssText = `
    position: fixed; top: var(--header-h, 58px); right: 12px;
    margin-top: 30px;
    background: #050000; border: 1px solid #220000;
    color: #440000; font-family: 'Space Mono', monospace;
    font-size: 0.4rem; padding: 4px 8px; z-index: 996;
    letter-spacing: 1px; border-radius: 2px;
  `;
  counter.innerHTML = '● 1 ONLINE';
  document.body.appendChild(counter);

  // Track presence via Supabase Realtime presence
  try {
    const presenceChannel = window.sb.channel('online-presence', {
      config: { presence: { key: username } }
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const count = Object.keys(state).length;
        counter.innerHTML = `● ${count} ONLINE`;
        counter.style.color = count > 1 ? '#660000' : '#330000';
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ username, online_at: new Date().toISOString() });
        }
      });
  } catch (e) {
    console.warn('Presence tracking unavailable:', e);
  }
}

// ── Boot ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  injectARGTriggers();
  // Start online counter after Supabase is ready
  const waitSB = setInterval(() => {
    if (window.sb) {
      clearInterval(waitSB);
      initOnlineCounter();
      // KAGE addresses visitor after a delay
      const username = localStorage.getItem('chat_user');
      if (username) setTimeout(() => kageAddressVisitor(username), 10000);
    }
  }, 1000);
});
