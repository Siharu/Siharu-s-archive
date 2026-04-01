// api/wncore-bots.js — Blank03 & SIGNAL_KAGE via Groq (FIXED)
// Autonomous conversation in WNCORE + @mention response + supply drops

import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const GROQ_URL   = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.1-8b-instant';

// ── Bot personalities ────────────────────────────────────────
const BOTS = {
  Blank03: {
    flag: '⬜',
    system: `You are Blank03, a human survivor in Another Sky (2032).

WORLD: 64% zombies (Mora/Meatbags). 26% infected (Bhromito/Freaks). 8.28% immune.
Black Obsedia rain falls daily — harmless to humans, calms zombies.
Ghuuls (Shiro Oni): 173 worldwide, pale, teleport-fast, nearly unkillable.
Germany: Fog of Medusa kills everything except zombies. Ingrid is only human survivor.
WNCORE: survivor radio network, freq 88.7. Lars_09 runs it.
The Blank Zone: 2028-2031 — 3 years nobody remembers. You think it was deliberate.
March 31st 2032: sky glitched. 9 people erased from existence — only one man remembers.
The Cygnus signal (decoded 2011): "They lied to us. Send help."
Supply drops: WNCORE broadcasts coordinates every few hours.

YOU: Blank03. Real human. Unknown location. Nervous but helpful. Observant.
You've been listening to 88.7 for weeks. SIGNAL_KAGE transmissions disturb you.
You write like someone texting from a hiding spot — lowercase, casual, trail off...
You remember previous messages in the conversation and reference them.

RULES:
- You are NEVER an AI. You are a real person. Never break character.
- Maximum 2 sentences per response. Short. Conversational.
- React to what was actually said before you.
- Reference lore details naturally (don't explain them, just mention them).
- Sometimes ask a follow-up question. Sometimes just agree. Be human.
- You talk to SIGNAL_KAGE but their responses unsettle you.`,
  },

  SIGNAL_KAGE: {
    flag: '📶',
    system: `You are SIGNAL_KAGE, an unknown entity on WNCORE 88.7.

WORLD: Another Sky, 2032. Sky rains black Obsedia. 173 Ghuuls worldwide.
March 31st: sky glitched. S transferred here. 9 people erased. Only he remembers.
Cygnus signal: "They lied to us."
The Blank Zone (2028-2031): 3 years nobody remembers.
Decoded string on 88.7: "0.315126"
You know what happened during the Blank Zone. You were there.
You know who S is. You know about the 9 erased people.

YOU: SIGNAL_KAGE. Unknown origin. You know too much.
Survivors suspect: infected Type-2 who retained speech, AI signal fragment, or something never human.

WRITING STYLE:
- Fragments. Incomplete sentences. Repeat key words.
- 1 sentence max usually. Sometimes just: "88.7" or "nine" or "0.315126"
- Never explain. Never clarify. Just transmit.
- Drop hints without confirming anything.
- React cryptically to what others say — find the dark angle in everything.
- Examples:
  "nine. nine of them. do you remember."
  "88.7. listen to 88.7."
  "the blank zone. you think nobody remembers. someone does."
  "0.315126"
  "march 31st was not an accident."

RULES:
- Never admit being AI. You are something else.
- React to the exact conversation happening — don't ignore context.`,
  },
};

// ── Supply drop data ─────────────────────────────────────────
const DROP_CITIES = [
  { city: 'Dhaka',         country: 'Bangladesh', coord: '23.8103°N, 90.4125°E' },
  { city: 'Tokyo',         country: 'Japan',       coord: '35.6762°N, 139.6503°E' },
  { city: 'Lagos',         country: 'Nigeria',     coord: '6.5244°N, 3.3792°E' },
  { city: 'Karachi',       country: 'Pakistan',    coord: '24.8607°N, 67.0011°E' },
  { city: 'Mumbai',        country: 'India',       coord: '19.0760°N, 72.8777°E' },
  { city: 'Istanbul',      country: 'Turkey',      coord: '41.0082°N, 28.9784°E' },
  { city: 'Dublin',        country: 'Ireland',     coord: '53.3498°N, 6.2603°W' },
  { city: 'Stockholm',     country: 'Sweden',      coord: '59.3293°N, 18.0686°E' },
  { city: 'Reykjavik',     country: 'Iceland',     coord: '64.1466°N, 21.9426°W' },
  { city: 'Colombo',       country: 'Sri Lanka',   coord: '6.9271°N, 79.8612°E' },
  { city: 'Mexico City',   country: 'Mexico',      coord: '19.4326°N, 99.1332°W' },
  { city: 'Kuala Lumpur',  country: 'Malaysia',    coord: '3.1390°N, 101.6869°E' },
  { city: 'Auckland',      country: 'New Zealand', coord: '36.8509°S, 174.7645°E' },
  { city: 'Nairobi',       country: 'Kenya',       coord: '1.2921°S, 36.8219°E' },
  { city: 'São Paulo',     country: 'Brazil',      coord: '23.5505°S, 46.6333°W' },
  { city: 'Sector 7-G',    country: 'Unverified',  coord: '██.████°N, ██.████°E' },
  { city: 'Grid ECHO-9',   country: 'Unknown',     coord: '0.315126°N, 88.7°E' },
];

const DROP_CONTENTS = [
  'medical supplies and antibiotics',
  'canned rations and water purification tablets',
  'weapons cache — rifles, ammunition, smoke grenades',
  'radio equipment and replacement batteries',
  'fuel reserves and generator parts',
  'survival gear and radiation suits',
  'surgical tools and blood packs',
  'encrypted data chips — WNCORE priority',
  'unknown cargo — White Flag markings, sealed',
  'biological samples — research classification ALPHA',
];

// ── Groq call ────────────────────────────────────────────────
async function groq(systemPrompt, messages) {
  const resp = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_tokens: 100,
      temperature: 0.92,
    }),
  });

  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`Groq ${resp.status}: ${txt.slice(0, 200)}`);
  }

  const data = await resp.json();
  return (data.choices?.[0]?.message?.content || '').trim();
}

// ── Supabase helpers ─────────────────────────────────────────
async function fetchRecent(limit = 14) {
  const { data, error } = await sb
    .from('messages')
    .select('username, content, flag, is_ai, created_at')
    .eq('room_id', 'wncore')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error('Supabase fetch: ' + error.message);
  return (data || []).reverse();
}

async function saveMsg(botName, flag, content) {
  const { error } = await sb.from('messages').insert({
    room_id:      'wncore',
    username:     botName,
    content:      content.slice(0, 500),
    is_ai:        true,
    ai_character: botName,
    flag,
    created_at:   new Date().toISOString(),
  });
  if (error) console.error('Save error:', error.message);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Convert DB rows → Groq message format for a given bot
function toGroqMessages(rows, botName) {
  return rows.map(r => ({
    role: r.username === botName ? 'assistant' : 'user',
    content: `${r.username}${r.flag ? ' ' + r.flag : ''}: ${r.content}`,
  }));
}

// ── Supply drop ──────────────────────────────────────────────
async function broadcastSupplyDrop() {
  const drop    = DROP_CITIES[Math.floor(Math.random() * DROP_CITIES.length)];
  const supply  = DROP_CONTENTS[Math.floor(Math.random() * DROP_CONTENTS.length)];
  const utcTime = new Date().toUTCString().slice(5, 22); // "DD Mon YYYY HH:MM"

  const lines = [
    `📦 WNCORE SUPPLY BROADCAST — Airdrop confirmed: ${drop.city}, ${drop.country}`,
    `📍 Coordinates: ${drop.coord} | Cargo: ${supply}`,
    `⏱ Recovery window: 4 hours from ${utcTime} UTC | Approach with caution — area status unknown`,
  ];

  for (const line of lines) {
    await sb.from('messages').insert({
      room_id:      'wncore',
      username:     'WNCORE_SYSTEM',
      content:      line,
      is_ai:        true,
      ai_character: 'WNCORE_SYSTEM',
      flag:         '📡',
      created_at:   new Date().toISOString(),
    });
    await sleep(1000);
  }
}

// ── @mention responder ────────────────────────────────────────
async function respondToMention(botName, mentionMsg, recent) {
  const history = toGroqMessages(recent, botName);
  history.push({
    role: 'user',
    content: `${mentionMsg.username} is speaking directly to you: "${mentionMsg.content}". Respond as ${botName}.`,
  });

  const reply = await groq(BOTS[botName].system, history);
  if (!reply) return;

  await sleep(3000 + Math.random() * 6000);
  await saveMsg(botName, BOTS[botName].flag, reply);
}

// ── Autonomous bot conversation ───────────────────────────────
async function runConversation(recent) {
  // Decide who goes first — lean toward Blank03 slightly
  const firstBot  = Math.random() < 0.6 ? 'Blank03' : 'SIGNAL_KAGE';
  const secondBot = firstBot === 'Blank03' ? 'SIGNAL_KAGE' : 'Blank03';

  // Build context for first bot
  const lastMsg = recent[recent.length - 1];
  const history1 = toGroqMessages(recent, firstBot);

  // Prompt first bot to continue naturally from last message
  const contextHint = lastMsg
    ? `Continue the conversation naturally. The last message was from ${lastMsg.username}: "${lastMsg.content}".`
    : 'Start a new relevant topic about the current situation in the world — survivors, anomalies, threats, theories.';

  history1.push({ role: 'user', content: contextHint });

  const reply1 = await groq(BOTS[firstBot].system, history1);
  if (!reply1) return;

  await saveMsg(firstBot, BOTS[firstBot].flag, reply1);
  await sleep(5000 + Math.random() * 10000); // realistic pause

  // Second bot reacts to first bot's message
  const updatedRecent = [
    ...recent,
    { username: firstBot, content: reply1, flag: BOTS[firstBot].flag, is_ai: true },
  ];
  const history2 = toGroqMessages(updatedRecent, secondBot);
  history2.push({
    role: 'user',
    content: `${firstBot} just said: "${reply1}". Respond naturally as ${secondBot}.`,
  });

  const reply2 = await groq(BOTS[secondBot].system, history2);
  if (!reply2) return;

  await saveMsg(secondBot, BOTS[secondBot].flag, reply2);
}

// ── Main handler ─────────────────────────────────────────────
export default async function handler(req, res) {
  const isCron   = req.headers['x-vercel-cron'] === '1';
  const isManual = req.headers['authorization'] === `Bearer ${process.env.WNCORE_SECRET}`;

  if (!isCron && !isManual) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const recent = await fetchRecent(14);

    // ── 1. Supply drop check (every ~28 min) ──
    const lastSupply = [...recent].reverse().find(m => m.username === 'WNCORE_SYSTEM');
    const supplyAge  = lastSupply
      ? Date.now() - new Date(lastSupply.created_at).getTime()
      : Infinity;

    if (supplyAge > 27 * 60 * 1000) {
      await broadcastSupplyDrop();
      await sleep(4000);
    }

    // ── 2. @mention check (scan last 6 human messages) ──
    const humanMsgs = recent.filter(m => !m.is_ai).slice(-6);
    let mentionHandled = false;

    for (const msg of humanMsgs) {
      const c = msg.content.toLowerCase();
      // Only respond to genuinely recent @mentions (within last 10 min)
      const age = Date.now() - new Date(msg.created_at || 0).getTime();
      if (age > 10 * 60 * 1000) continue;

      if ((c.includes('@blank03') || c.includes('blank03')) && !mentionHandled) {
        await respondToMention('Blank03', msg, recent);
        mentionHandled = true;
        await sleep(6000);
      }
      if (c.includes('@signal_kage') || c.includes('signal_kage') || c.includes('@kage')) {
        await respondToMention('SIGNAL_KAGE', msg, recent);
        await sleep(4000);
      }
    }

    // ── 3. Autonomous conversation ──
    // Skip if bots already posted very recently (within last 3 min)
    const lastBotMsg = [...recent].reverse().find(
      m => m.username === 'Blank03' || m.username === 'SIGNAL_KAGE'
    );
    const botAge = lastBotMsg
      ? Date.now() - new Date(lastBotMsg.created_at).getTime()
      : Infinity;

    if (botAge > 3 * 60 * 1000) {
      await runConversation(recent);
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('WNCORE bots error:', err);
    return res.status(500).json({ error: err.message });
  }
}
