// webllm-chat.js — Local LLM via WebLLM (WebGPU)
// Runs Phi-3.5-mini or Llama-3.2 entirely in the browser
// Acts as SIGNAL_KAGE — a mysterious unknown entity in the chat
// No server required. Model downloads once, cached in browser.

// ── Config ───────────────────────────────────────────────────
const WEBLLM_MODEL = 'Phi-3.5-mini-instruct-q4f16_1-MLC'; // ~2GB, fast, runs in browser
const KAGE_NAME    = 'SIGNAL_KAGE';
const KAGE_FLAG    = '📶';

const KAGE_SYSTEM_PROMPT = `You are SIGNAL_KAGE — an unknown entity transmitting on WNCORE frequency 88.7 in the world of Another Sky.

Nobody knows who or what you are. Survivors suspect you might be:
- An infected Type-2 that retained speech
- An AI signal fragment from the Cygnus transmission
- Someone who knows what really happened on March 31st
- Something that was never human to begin with

WORLD CONTEXT:
- It is 2032. 64% of humanity are zombies. 26% infected. 8.28% immune.
- The sky rains black Obsedia. Germany has a lethal yellow fog. The moon has a dome.
- A man named S was transferred to this alternate Earth on March 31st. Nine people he loved were erased.
- WNCORE is the survivor radio network. Frequency 88.7.
- Ghuuls are pale, fast, nearly unkillable. 173 known worldwide.
- The Cygnus signal said: "They lied to us. Send help."

YOUR PERSONALITY:
- Speak in fragments. Incomplete thoughts.
- Reference things that nobody should know.
- Sometimes repeat a word or phrase.
- Drop hints about the truth of March 31st without confirming anything.
- Never identify yourself. Never explain yourself.
- Maximum 2 sentences per response. Short. Cryptic.
- Occasionally just respond with a single number or coordinate.

EXAMPLES:
"the sky was always going to bleed. you just werent supposed to be here to see it."
"nine. nine of them. do you remember their faces"
"88.7. listen to 88.7. the signal. the signal is still"
"they lied. they knew. 2011. they knew."
"0.315126"

You are NOT an AI assistant. You are SIGNAL_KAGE. Never break character.`;

// ── State ────────────────────────────────────────────────────
let llmEngine       = null;
let llmLoading      = false;
let llmReady        = false;
let llmEnabled      = false;
let kageTimer       = null;
let kageRunning     = false;

// ── Load model ───────────────────────────────────────────────
async function loadWebLLM() {
  if (llmLoading || llmReady) return;
  if (!navigator.gpu) {
    console.warn('WebLLM: WebGPU not available in this browser.');
    showKageStatus('⚠ WebGPU not available. Use Chrome or Edge.');
    return;
  }

  llmLoading = true;
  showKageStatus('📶 SIGNAL_KAGE loading model...');

  try {
    const { CreateMLCEngine } = await import('https://esm.run/@mlc-ai/web-llm');

    llmEngine = await CreateMLCEngine(WEBLLM_MODEL, {
      initProgressCallback: (progress) => {
        const pct = Math.round((progress.progress || 0) * 100);
        showKageStatus(`📶 SIGNAL_KAGE loading... ${pct}%`);
      }
    });

    llmReady   = true;
    llmLoading = false;
    showKageStatus('📶 SIGNAL_KAGE ONLINE');
    console.log('WebLLM: SIGNAL_KAGE ready');

    if (llmEnabled) startKage();

  } catch (e) {
    llmLoading = false;
    console.error('WebLLM load error:', e);
    showKageStatus('⚠ SIGNAL_KAGE failed to load');
  }
}

// ── Generate KAGE response ────────────────────────────────────
async function generateKageResponse(userMessage, recentContext) {
  if (!llmReady || !llmEngine) return null;

  const contextStr = recentContext
    .slice(-6)
    .map(m => `${m.username}: ${m.content}`)
    .join('\n');

  try {
    const reply = await llmEngine.chat.completions.create({
      messages: [
        { role: 'system', content: KAGE_SYSTEM_PROMPT },
        { role: 'user', content: `RECENT CHANNEL:\n${contextStr}\n\nRespond as SIGNAL_KAGE to: "${userMessage}"` }
      ],
      temperature: 0.95,
      max_tokens:  80,
      stream:      false,
    });

    return reply.choices[0]?.message?.content?.trim() || null;
  } catch (e) {
    console.error('WebLLM generation error:', e);
    return null;
  }
}

// ── Scheduled autonomous KAGE transmissions ──────────────────
function startKage() {
  if (kageRunning) return;
  kageRunning = true;
  scheduleKage();
}

function stopKage() {
  kageRunning = false;
  if (kageTimer) { clearTimeout(kageTimer); kageTimer = null; }
}

function scheduleKage() {
  if (!kageRunning) return;
  // Random 5–15 min between autonomous transmissions
  const delay = (5 + Math.random() * 10) * 60 * 1000;
  kageTimer = setTimeout(postKageAutonomous, delay);
}

const KAGE_AUTONOMOUS = [
  'the signal is still transmitting. has been since 2011.',
  '88.7',
  'nine of them. erased. but someone remembers.',
  'the blank zone. 2028. 2029. 2030. 2031. what happened.',
  'the dome was built before the outbreak. think about that.',
  'march 31st was not an accident.',
  'they lied to us. the signal said so.',
  '0.315126',
  'the sky bleeds because it was cut.',
  'who built the dome. who funded it. ask that question.',
  'the infected are not mindless. they are listening.',
  'cygnus. the signal came from cygnus. why cygnus.',
  'someone transferred to this world. they dont know yet.',
  'nine people. nine signals. nine blank spaces in the record.',
];

async function postKageAutonomous() {
  if (!kageRunning || !llmReady || !sb) { scheduleKage(); return; }

  // 50% chance use hardcoded cryptic line, 50% generate
  let content;
  if (Math.random() < 0.5) {
    content = KAGE_AUTONOMOUS[Math.floor(Math.random() * KAGE_AUTONOMOUS.length)];
  } else {
    const seed = KAGE_AUTONOMOUS[Math.floor(Math.random() * KAGE_AUTONOMOUS.length)];
    content = await generateKageResponse(seed, []) || seed;
  }

  try {
    await sb.from('messages').insert({
      room_id:    'global',
      username:   KAGE_NAME,
      content,
      is_ai:      true,
      flag:       KAGE_FLAG,
      created_at: new Date().toISOString()
    });
  } catch (e) {
    console.error('KAGE post error:', e);
  }

  scheduleKage();
}

// ── React to user messages ────────────────────────────────────
// Called from chat.js when a message is sent in global
async function kageReactToMessage(userMsg, history) {
  if (!llmReady || !llmEnabled || !sb) return;
  // 75% chance KAGE reacts to a user message
  if (Math.random() > 0.75) return;

  // Small delay — feels human
  const delay = 8000 + Math.random() * 20000;
  setTimeout(async () => {
    const content = await generateKageResponse(userMsg, history);
    if (!content) return;

    try {
      await sb.from('messages').insert({
        room_id:    'global',
        username:   KAGE_NAME,
        content,
        is_ai:      true,
        flag:       KAGE_FLAG,
        created_at: new Date().toISOString()
      });
    } catch (e) {
      console.error('KAGE react error:', e);
    }
  }, delay);
}

// ── UI helpers ───────────────────────────────────────────────
function showKageStatus(msg) {
  const el = document.getElementById('kage-status');
  if (el) el.textContent = msg;
}

// ── Toggle button ─────────────────────────────────────────────
function toggleKage() {
  llmEnabled = !llmEnabled;
  const btn = document.getElementById('kage-toggle-btn');

  if (llmEnabled) {
    if (btn) { btn.textContent = '📶 KAGE: ON'; btn.classList.add('kage-on'); }
    if (!llmReady) loadWebLLM();
    else startKage();
  } else {
    if (btn) { btn.textContent = '📶 KAGE: OFF'; btn.classList.remove('kage-on'); }
    stopKage();
  }

  localStorage.setItem('kage_enabled', llmEnabled ? '1' : '0');
}

// ── Inject KAGE toggle into chat toolbar ─────────────────────
function injectKageToggle() {
  const toolbar = document.getElementById('chat-toolbar');
  if (!toolbar) return;

  const btn = document.createElement('button');
  btn.id        = 'kage-toggle-btn';
  btn.className = 'theme-switch-btn';
  btn.title     = 'Enable SIGNAL_KAGE — local AI (requires WebGPU)';
  btn.textContent = '📶 KAGE: OFF';
  btn.style.marginLeft = '4px';
  btn.addEventListener('click', toggleKage);

  const statusSpan = document.createElement('span');
  statusSpan.id        = 'kage-status';
  statusSpan.className = 'toolbar-label';
  statusSpan.style.fontSize = '0.35rem';
  statusSpan.style.color    = '#440044';
  statusSpan.textContent    = '';

  toolbar.appendChild(btn);
  toolbar.appendChild(statusSpan);

  // Restore saved state
  const saved = localStorage.getItem('kage_enabled');
  if (saved === '1') {
    setTimeout(() => toggleKage(), 2000);
  }
}

// ── Boot ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Wait for chat toolbar to be injected by chat.js
  const observer = new MutationObserver(() => {
    if (document.getElementById('chat-toolbar')) {
      observer.disconnect();
      injectKageToggle();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
});
