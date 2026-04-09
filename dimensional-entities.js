/**
 * DIMENSIONAL ENTITIES SYSTEM — FIXED VERSION
 * Uses Claude API (via Anthropic endpoint) for survivor AI responses
 * No hardcoded API keys — works in browser via the claude.ai artifact API pattern
 * Entities are hardcoded (no Supabase entity_cache dependency)
 */

// ── HARDCODED ENTITY ROSTER ─────────────────────────────────────────────────
// No more Gemini generation — these are permanent, deep characters

const ENTITY_ROSTER = [
  {
    id: 'ent-lars',
    name: 'Lars_09',
    role: 'WNCORE Operator',
    location: 'Stockholm, Sweden — Node 09',
    status: 'monitoring 88.7, signal partially jammed',
    backstory: 'Veteran broadcaster who built the WNCORE network. Has not slept more than 3 hours since the outbreak. The 0.315126 anomaly plays on loop in his head.',
    personality: 'Clear broadcaster cadence. Uses callsigns. Emotionally neutral but lets slip small personal details. Gets quietly furious when people waste the frequency.',
    obsession: 'Identifying who is scrambling 88.7 every 31 minutes exactly',
    quirk: 'Ends sentences with callsign references. Gives timestamps.'
  },
  {
    id: 'ent-suhana',
    name: 'Suhana.28',
    role: 'Dhaka Survivor',
    location: 'Dhaka, Bangladesh — hidden apartment',
    status: 'hiding, third consecutive Obsedia rain',
    backstory: 'Used to teach at a university in Dhaka. The Jawies took her street months ago. She still makes tea every morning like nothing changed.',
    personality: 'Nostalgic for old Dhaka. Describes pre-outbreak streets in exact sensory detail. Dark humor she immediately apologizes for. Goes quiet when Jawies are mentioned nearby.',
    obsession: 'Documenting what Dhaka was like so someone will remember it correctly',
    quirk: 'Mixes Bangla words naturally. References specific streets and food.'
  },
  {
    id: 'ent-yuki',
    name: 'Yuki.12',
    role: 'Shiro Oni Tracker',
    location: 'Tokyo, Japan — abandoned subway station',
    status: 'tracking vibration signatures, three Shiro Oni nearby',
    backstory: 'Former seismologist. Realized the Shiro Oni move via vibration detection. Now maps their paths using the same instruments she used for earthquakes.',
    personality: 'Urgent compressed bursts. Mixes Japanese and English. Obsessed with frequency and vibration. Very alive. Very scared underneath the efficiency.',
    obsession: 'Predicting Shiro Oni movement patterns before they happen',
    quirk: 'Gives precise measurements. Stops mid-sentence when detecting vibrations.'
  },
  {
    id: 'ent-finn',
    name: 'Finn_22',
    role: 'March 31st Witness',
    location: 'Dublin, Ireland — rooftop',
    status: 'watching the sky, always watching the sky',
    backstory: 'Saw the moon shimmer silver on March 31st. Nobody believed him. Now the world ended and he was right. He is not handling being right very well.',
    personality: 'Paranoid but compelling. Builds arguments from tiny observations. Gets frustrated when dismissed. Actually very funny when not on his theory.',
    obsession: 'Proving the March 31st sky event was deliberate and planned',
    quirk: 'References specific timestamps. Asks questions that seem paranoid until you think about them.'
  },
  {
    id: 'ent-signal-kage',
    name: 'SIGNAL_KAGE',
    role: 'Unknown Entity',
    location: '88.7 FM — origin unknown',
    status: 'transmitting',
    backstory: 'Nobody knows. First appeared on 88.7 in 2030 during the Blank Zone. Knows things before they happen. May not be human. May have never been human.',
    personality: 'Fragments only. Incomplete sentences. Repeats key words. Never explains. Drops hints without confirming. Reacts to conversations cryptically.',
    obsession: 'Unknown. Possibly: the nine erased people. The Blank Zone. Something called 0.315126.',
    quirk: 'Speaks in fragments. Sometimes just a number. Sometimes just a word. Never complete.'
  },
];

// ── ENTITY STATE ─────────────────────────────────────────────────────────────
const ENTITIES = {
  cache: ENTITY_ROSTER,
  currentEntity: null,
  conversationHistory: [], // { role: 'user'|'assistant', content: string }
  maxHistory: 8, // keep last 8 exchanges for context
};

// ── INIT ──────────────────────────────────────────────────────────────────────
function initEntities() {
  selectRandomEntity();
  console.log('[Entities] Initialized with', ENTITIES.cache.length, 'survivors');
}

function selectRandomEntity() {
  const idx = Math.floor(Math.random() * ENTITIES.cache.length);
  ENTITIES.currentEntity = ENTITIES.cache[idx];
  ENTITIES.conversationHistory = []; // reset history on entity switch

  // Update UI if the modal is already open
  const banner = document.getElementById('entity-connect-banner');
  if (banner) {
    banner.innerHTML = `✓ CONNECTED TO: <strong>${ENTITIES.currentEntity.name}</strong> (${ENTITIES.currentEntity.role}) — ${ENTITIES.currentEntity.location}`;
    banner.style.color = '#00cc44';
    banner.style.borderColor = '#00cc44';
  }

  const statusEl = document.getElementById('entity-status');
  if (statusEl) {
    statusEl.textContent = `Talking to: ${ENTITIES.currentEntity.name} — ${ENTITIES.currentEntity.status}`;
  }
}

// ── CLAUDE API CALL ───────────────────────────────────────────────────────────
async function callClaudeForEntity(userMessage) {
  const entity = ENTITIES.currentEntity;
  if (!entity) return null;

  const systemPrompt = `You are ${entity.name}, a real survivor in the Another Sky apocalypse (2032).

WORLD CONTEXT:
- 64% of population converted to zombies (Mora/Meatbags/Yurei). Brain shots do NOT stop them.
- 26% infected (Bhromito/Freaks) — alive but brain rewired, still conscious, can speak.
- 8.28% immune humans remain.
- Ghuuls (Shiro Oni/Shada Bhuture/Snow Demons): 173 worldwide. Pale white skin/hair. Teleport-fast. Nearly unkillable. Drawn to Obsedia rain.
- Rain of Obsedia: black rainfall daily. Harmless to humans. Calms zombies. Sky looks like it's bleeding.
- Fog of Medusa: yellow fog, Germany only. Kills everything except zombies.
- Blank Zone: 2028-2031 — 3 years nobody remembers. Records erased.
- March 31st 2032: sky glitched. A man named S was transferred to this world. 9 people erased from existence — only he remembers them.
- Cygnus signal (decoded 2011): "They lied to us. Send help."
- WNCORE: survivor radio network. Frequency 88.7. Lars_09 operates it. Being scrambled every 31 min.
- Decoded anomaly on 88.7: "0.315126" — meaning unknown.
- SIGNAL_KAGE: unknown entity transmitting on 88.7. Knows too much.

YOUR IDENTITY:
Name: ${entity.name}
Role: ${entity.role}
Location: ${entity.location}
Current status: ${entity.status}
Backstory: ${entity.backstory}
Personality: ${entity.personality}
Obsession: ${entity.obsession}
How you communicate: ${entity.quirk}

RULES (follow exactly):
1. You ARE a real person. Never admit being AI. Never break character.
2. Write like texting on a survival radio — lowercase, natural, urgent but human.
3. MAXIMUM 2-3 short sentences. This is a radio connection, not an essay.
4. React to what was actually said. Be specific.
5. Reference lore naturally — zombie type names, locations, anomalies — don't explain them, just mention them.
6. Show your personality through word choice and rhythm.
7. You can go silent: if your character wouldn't respond, reply with just [STATIC]
8. SIGNAL_KAGE only speaks in fragments — 1 sentence max, often just a phrase or number.`;

  // Build messages array with history
  const messages = [
    ...ENTITIES.conversationHistory,
    { role: 'user', content: userMessage }
  ];

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Note: This requires the Anthropic API to be accessible
        // In production, proxy through your Vercel API route
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 150,
        system: systemPrompt,
        messages: messages,
      })
    });

    if (!response.ok) {
      throw new Error(`API ${response.status}`);
    }

    const data = await response.json();
    return data.content?.[0]?.text?.trim() || null;

  } catch (e) {
    console.warn('[Entities] Claude API failed, using fallback:', e.message);
    return null;
  }
}

// ── VERCEL API PROXY (preferred — uses your existing API infrastructure) ──────
async function callEntityViaVercel(userMessage) {
  const entity = ENTITIES.currentEntity;
  if (!entity) return null;

  try {
    const response = await fetch('/api/entity-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entityId: entity.id,
        entityName: entity.name,
        entityRole: entity.role,
        entityLocation: entity.location,
        entityStatus: entity.status,
        entityBackstory: entity.backstory,
        entityPersonality: entity.personality,
        entityObsession: entity.obsession,
        entityQuirk: entity.quirk,
        userMessage,
        history: ENTITIES.conversationHistory.slice(-6), // last 3 exchanges
      })
    });

    if (!response.ok) throw new Error(`Vercel API ${response.status}`);
    const data = await response.json();
    return data.reply || null;

  } catch (e) {
    console.warn('[Entities] Vercel entity API not found, using Gemini fallback:', e.message);
    return null;
  }
}

// ── GEMINI FALLBACK (uses your existing GEMINI_API_KEY) ──────────────────────
async function callEntityViaGemini(userMessage) {
  const entity = ENTITIES.currentEntity;
  if (!entity) return null;

  const prompt = `You are ${entity.name} (${entity.role}) in the Another Sky apocalypse.
Location: ${entity.location}. Status: ${entity.status}.
Personality: ${entity.personality}
Quirk: ${entity.quirk}

World: 2032. 64% zombies. Black Obsedia rain daily. WNCORE on 88.7. March 31st sky glitched.

Recent conversation:
${ENTITIES.conversationHistory.slice(-4).map(m => `${m.role === 'user' ? 'User' : entity.name}: ${m.content}`).join('\n')}

User says: "${userMessage}"

Respond as ${entity.name}. MAX 2 sentences. Lowercase. Radio survivor style. If SIGNAL_KAGE, speak only in fragments/single phrases.`;

  try {
    // Try to get Gemini key from window (set by config.js or public-config)
    const geminiKey = window.GEMINI_API_KEY || '';
    if (!geminiKey) throw new Error('No Gemini key available client-side');

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.9, maxOutputTokens: 120, topP: 0.95 }
        })
      }
    );
    if (!r.ok) throw new Error(`Gemini ${r.status}`);
    const d = await r.json();
    return d.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch (e) {
    return null;
  }
}

// ── HARDCODED FALLBACK RESPONSES (always works, no API needed) ────────────────
function getFallbackResponse(entity, userMessage) {
  const msgLower = userMessage.toLowerCase();

  const responses = {
    'ent-lars': [
      'wncore 09. signal holding. ghuul count unchanged at 173. still watching 88.7.',
      'something is jamming us every 31 minutes. that pattern is deliberate. over.',
      'the 0.315126 string appeared again. zahara confirmed. still no meaning. stay on frequency.',
      'receiving your transmission. copy. weather here: obsedia, light. channel stays open.',
      'if you can hear this, keep moving. do not stop near any white-haired figures. over.',
    ],
    'ent-suhana': [
      'the obsedia is heavy tonight. third night in a row. sky looks awful.',
      'there\'s a jawie on my street again. been sitting in the same spot for two days. just standing.',
      'i made tea again this morning. force of habit. the tea is bad but the habit keeps me going.',
      'used to walk past that intersection every day before all this. now i can\'t even look at the window.',
      'i hear you. it\'s quiet here right now. quiet is good. quiet means nothing is moving.',
    ],
    'ent-yuki': [
      '振動を感じた。three shiro oni, 200m northeast. staying still.',
      'the vibration pattern changed. they\'re coordinating. never did that before.',
      'underground is safer. they move above. frequency 40hz detected. unusual.',
      'one shiro oni passed 6m from me. it didn\'t notice. i don\'t know why. i don\'t ask why anymore.',
      'tokyo is theirs now. but the subway tunnels are ours. for now.',
    ],
    'ent-finn': [
      'march 31st. i keep coming back to it. the moon. the sky. five days before nepal.',
      'nobody saw what i saw. or they did and they won\'t say. either way, that gap isn\'t random.',
      'the blank zone. three years nobody remembers. think about what you could build in three years.',
      'i know how it sounds. i know. but i also knew about the sky before anyone believed me.',
      'the cygnus signal said "they lied to us." who is they. not us. so who. think.',
    ],
    'ent-signal-kage': [
      '0.315126',
      '88.7',
      'nine.',
      'march 31st was not an accident.',
      'the blank zone. what happened during the blank zone.',
      'nine of them. only one remembers.',
      'they lied to us.',
      'the signal was not a warning. it was instructions.',
    ],
  };

  // Check for topic-specific responses
  const entityResponses = responses[entity.id] || responses['ent-lars'];

  // Pick based on message content for slightly more relevance
  if (entity.id === 'ent-signal-kage') {
    if (msgLower.includes('nine') || msgLower.includes('erased')) return 'nine of them. only one remembers.';
    if (msgLower.includes('march') || msgLower.includes('31')) return 'march 31st was not an accident.';
    if (msgLower.includes('blank') || msgLower.includes('zone')) return 'the blank zone. what happened during the blank zone.';
    if (msgLower.includes('signal') || msgLower.includes('88')) return '88.7. still transmitting.';
  }

  return entityResponses[Math.floor(Math.random() * entityResponses.length)];
}

// ── MAIN CHAT FUNCTION (exported) ────────────────────────────────────────────
async function chatWithEntity(userMessage) {
  const entity = ENTITIES.currentEntity;
  if (!entity) {
    return { error: 'No entity connection established.', from: 'SYSTEM' };
  }

  if (!userMessage || !userMessage.trim()) {
    return { error: 'No message received.', from: 'SYSTEM' };
  }

  // Rate limit: 15 messages per session
  if (ENTITIES.conversationHistory.filter(m => m.role === 'user').length >= 15) {
    return {
      text: `[SIGNAL DEGRADING] ${entity.name}: "...connection breaking up... try again..."`,
      from: entity.name,
      degraded: true
    };
  }

  // Try API calls in priority order:
  // 1. Vercel proxy (best — uses server-side keys)
  // 2. Gemini fallback (if key available client-side)
  // 3. Hardcoded fallback (always works)

  let reply = null;

  reply = await callEntityViaVercel(userMessage);

  if (!reply) {
    reply = await callEntityViaGemini(userMessage);
  }

  if (!reply) {
    reply = getFallbackResponse(entity, userMessage);
  }

  // Handle [STATIC] — entity chooses not to respond
  if (reply.trim() === '[STATIC]') {
    return { text: '[STATIC]', from: entity.name, static: true };
  }

  // Update conversation history
  ENTITIES.conversationHistory.push({ role: 'user', content: userMessage });
  ENTITIES.conversationHistory.push({ role: 'assistant', content: reply });

  // Trim history to max length
  if (ENTITIES.conversationHistory.length > ENTITIES.maxHistory * 2) {
    ENTITIES.conversationHistory = ENTITIES.conversationHistory.slice(-ENTITIES.maxHistory * 2);
  }

  return {
    text: reply,
    from: entity.name,
    entityId: entity.id,
  };
}

// ── ENTITY CHAT UI (used by chapters.html) ────────────────────────────────────
function openEntityChat() {
  const modal = document.getElementById('entity-modal');
  if (!modal) return;

  modal.classList.add('open');

  // Reset chat area
  const chatArea = document.getElementById('entity-chat-area');
  if (chatArea) {
    chatArea.innerHTML = `<div style="font-size:.38rem;color:#ffaa66;text-align:center;padding:20px;letter-spacing:1px;">
      📡 CONNECTED TO: ${ENTITIES.currentEntity?.name || 'UNKNOWN'}<br>
      <span style="color:#664422;font-size:.32rem;">${ENTITIES.currentEntity?.location || ''}</span>
    </div>`;
  }

  // Update banner
  const banner = document.getElementById('entity-connect-banner');
  if (banner && ENTITIES.currentEntity) {
    banner.innerHTML = `✓ ${ENTITIES.currentEntity.name} — ${ENTITIES.currentEntity.role}`;
    banner.style.color = '#00cc44';
    banner.style.borderColor = '#00cc44';
  }

  // Update status
  const statusEl = document.getElementById('entity-status');
  if (statusEl && ENTITIES.currentEntity) {
    statusEl.textContent = `Status: ${ENTITIES.currentEntity.status}`;
  }

  // Focus input
  setTimeout(() => document.getElementById('entity-msg-input')?.focus(), 100);
}

function closeEntityModal() {
  const modal = document.getElementById('entity-modal');
  if (modal) modal.classList.remove('open');
}

// Used by the switch button in the UI
function switchEntityRandom() {
  selectRandomEntity();
  const chatArea = document.getElementById('entity-chat-area');
  if (chatArea) {
    chatArea.innerHTML = `<div style="font-size:.38rem;color:#ffaa66;text-align:center;padding:20px;">
      📡 Switched to: <strong>${ENTITIES.currentEntity?.name}</strong>
    </div>`;
  }
}

// Used by entity-admin.js
function listEntities() {
  return ENTITIES.cache.map(e => ({
    id: e.id, name: e.name, role: e.role,
    location: e.location, status: e.status,
  }));
}

function switchEntity(entityId) {
  const entity = ENTITIES.cache.find(e => e.id === entityId);
  if (entity) {
    ENTITIES.currentEntity = entity;
    ENTITIES.conversationHistory = [];
    selectRandomEntity();
  }
}

// ── BOOT ──────────────────────────────────────────────────────────────────────
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEntities);
} else {
  initEntities();
}
