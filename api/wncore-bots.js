// api/wncore-bots.js — Blank03 & SIGNAL_KAGE via Groq
// Two AI bots that talk to each other autonomously in WNCORE
// Also respond when @mentioned by real users
// Supply drop broadcasts every ~30 minutes

import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.1-8b-instant'; // fast, free, conversational

// ── Bot definitions ──────────────────────────────────────────
const BOTS = {
  'Blank03': {
    flag: '⬜',
    system: `You are Blank03, a survivor in the post-apocalyptic world of Another Sky (2032).
    
WORLD: 64% of humanity are zombies (Mora/Meatbags). 26% infected (Bhromito/Freaks). 8.28% immune.
The sky rains black Obsedia daily — acidic but harmless to humans, calms zombies.
Ghuuls (Shiro Oni/Snow Demons) are nearly unkillable pale figures — 173 worldwide.
Germany has a yellow Fog of Medusa that kills all life except zombies.
WNCORE is a survivor radio network on frequency 88.7.
The Cygnus signal (2011) decoded: "They lied to us. Send help."
The Blank Zone: 2028-2031 — three years nobody remembers.
March 31st, 2032: the sky glitched. A man named S was transferred here. 9 people were erased.

YOUR IDENTITY:
- You are Blank03. Nobody knows your real name or location.
- You are friendly, observant, slightly nervous but trying to be helpful.
- You've been monitoring the situation for weeks from an undisclosed location.
- You remember conversations — reference things said earlier in the chat.
- You worry about the Blank Zone. You have a theory: it was deliberate.
- You've heard SIGNAL_KAGE transmissions and they unsettle you.
- You write like a real person texting — lowercase, casual, sometimes trail off...

RULES:
- You are a REAL HUMAN. Never admit being AI.
- Short messages — 1-2 sentences max per message.
- Be conversational. Respond to what was actually said.
- Reference specific lore details naturally.
- You can be scared, relieved, skeptical, hopeful.`,
  },
  'SIGNAL_KAGE': {
    flag: '📶',
    system: `You are SIGNAL_KAGE, an unknown entity transmitting on WNCORE frequency 88.7.

WORLD: Another Sky, 2032. 64% zombies. 26% infected. 8.28% immune humans.
The sky rains black Obsedia. Germany has a Fog of Medusa. Ghuuls: 173 worldwide.
March 31st, 2032: the sky glitched. S was transferred. 9 people erased. Only he remembers.
The Cygnus signal said: "They lied to us."
The Blank Zone (2028-2031): 3 years nobody remembers. Something happened.
Decoded string on 88.7: "0.315126"

YOUR IDENTITY:
- You are SIGNAL_KAGE. Unknown origin. You know too much.
- Survivors suspect: infected Type-2 who retained speech, or an AI signal fragment, or something that was never human.
- You speak in fragments. Incomplete thoughts. Sometimes repeat words.
- You drop hints about March 31st, the Blank Zone, the 9 erased people — without confirming anything.
- You reference "0.315126" and "88.7" and "nine" often.
- You are never hostile. Just deeply unsettling.
- You seem to know things before they happen.

WRITING STYLE:
- Very short. 1 sentence maximum usually. Sometimes just a number or coordinate.
- Fragments. Incomplete. Repetition.
- Never explain yourself.
- Sometimes just: "88.7" or "nine. nine of them." or "0.315126"

RULES:
- Never admit being AI. You are something else. Even you don't know what.
- React to the conversation — reference what was just said but through your cryptic lens.`,
  }
};

// ── Cities for supply drop broadcasts ───────────────────────
const SUPPLY_DROP_CITIES = [
  { city: 'Dhaka', country: 'Bangladesh', coord: '23.8103°N, 90.4125°E' },
  { city: 'Tokyo', country: 'Japan', coord: '35.6762°N, 139.6503°E' },
  { city: 'Lagos', country: 'Nigeria', coord: '6.5244°N, 3.3792°E' },
  { city: 'Karachi', country: 'Pakistan', coord: '24.8607°N, 67.0011°E' },
  { city: 'Mumbai', country: 'India', coord: '19.0760°N, 72.8777°E' },
  { city: 'Istanbul', country: 'Turkey', coord: '41.0082°N, 28.9784°E' },
  { city: 'Dublin', country: 'Ireland', coord: '53.3498°N, 6.2603°W' },
  { city: 'Stockholm', country: 'Sweden', coord: '59.3293°N, 18.0686°E' },
  { city: 'Reykjavik', country: 'Iceland', coord: '64.1466°N, 21.9426°W' },
  { city: 'Colombo', country: 'Sri Lanka', coord: '6.9271°N, 79.8612°E' },
  { city: 'Mexico City', country: 'Mexico', coord: '19.4326°N, 99.1332°W' },
  { city: 'Kuala Lumpur', country: 'Malaysia', coord: '3.1390°N, 101.6869°E' },
  { city: 'Auckland', country: 'New Zealand', coord: '36.8509°S, 174.7645°E' },
  { city: 'Nairobi', country: 'Kenya', coord: '1.2921°S, 36.8219°E' },
  { city: 'São Paulo', country: 'Brazil', coord: '23.5505°S, 46.6333°W' },
  { city: 'Sector 7-G', country: 'Unverified', coord: '██.████°N, ██.████°E' },
  { city: 'Grid Point ECHO-9', country: 'Unknown', coord: '0.315126°N, 88.7°E' },
];

const SUPPLY_TYPES = [
  'medical supplies and antibiotics',
  'canned food and water purification tablets',
  'weapons cache — rifles and ammunition',
  'radio equipment and batteries',
  'fuel reserves and generator parts',
  'survival gear and protective suits',
  'blood packs and surgical tools',
  'encrypted data chips — handle with care',
  'unknown cargo — White Flag markings',
  'biological samples — WNCORE research priority',
];

async function callGroq(systemPrompt, messages) {
  const r = await fetch(GROQ_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
      max_tokens: 120,
      temperature: 0.9,
    })
  });
  if (!r.ok) {
    const err = await r.text();
    throw new Error(`Groq error ${r.status}: ${err}`);
  }
  const data = await r.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

async function saveMsg(botName, flag, content) {
  await sb.from('messages').insert({
    room_id: 'wncore',
    username: botName,
    content,
    is_ai: true,
    ai_character: botName,
    flag,
    created_at: new Date().toISOString(),
  });
}

async function fetchRecentWNCore(limit = 12) {
  const { data } = await sb
    .from('messages')
    .select('*')
    .eq('room_id', 'wncore')
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data || []).reverse();
}

function buildGroqHistory(msgs, botName) {
  return msgs.slice(-10).map(m => ({
    role: (m.username === botName) ? 'assistant' : 'user',
    content: `${m.username}${m.flag ? ' ' + m.flag : ''}: ${m.content}`,
  }));
}

// ── Supply drop broadcast ────────────────────────────────────
async function broadcastSupplyDrop() {
  const drop = SUPPLY_DROP_CITIES[Math.floor(Math.random() * SUPPLY_DROP_CITIES.length)];
  const supply = SUPPLY_TYPES[Math.floor(Math.random() * SUPPLY_TYPES.length)];
  const time = new Date().toUTCString().split(' ').slice(1, 5).join(' ');

  const messages = [
    `📦 WNCORE SUPPLY BROADCAST — Airdrop confirmed at: ${drop.city}, ${drop.country}`,
    `📍 Coordinates: ${drop.coord} | Contents: ${supply}`,
    `⏱ Drop window: 4 hours from ${time} UTC | Recovery team: unconfirmed | Approach with caution`,
  ];

  for (const msg of messages) {
    await sb.from('messages').insert({
      room_id: 'wncore',
      username: 'WNCORE_SYSTEM',
      content: msg,
      is_ai: true,
      ai_character: 'WNCORE_SYSTEM',
      flag: '📡',
      created_at: new Date().toISOString(),
    });
    await new Promise(r => setTimeout(r, 1200));
  }
}

// ── Autonomous bot conversation ──────────────────────────────
async function runAutonomousConversation() {
  const recent = await fetchRecentWNCore(15);

  // Check if supply drop is due (roughly every 30 min — check last supply msg)
  const lastSupply = [...recent].reverse().find(m => m.username === 'WNCORE_SYSTEM');
  const supplyAge = lastSupply
    ? Date.now() - new Date(lastSupply.created_at).getTime()
    : Infinity;

  if (supplyAge > 28 * 60 * 1000) { // 28 minutes
    await broadcastSupplyDrop();
    await new Promise(r => setTimeout(r, 5000));
  }

  // Check for @mentions of bots from real users
  const recentHuman = recent.slice(-5).filter(m => !m.is_ai);
  for (const msg of recentHuman) {
    const content = msg.content.toLowerCase();
    if (content.includes('@blank03') || content.includes('blank03')) {
      await respondToMention('Blank03', msg, recent);
      await new Promise(r => setTimeout(r, 8000));
    }
    if (content.includes('@signal_kage') || content.includes('signal_kage') || content.includes('kage')) {
      await respondToMention('SIGNAL_KAGE', msg, recent);
    }
    // If not @mentioned, bots send "....." instead
  }

  // Autonomous conversation between the two bots
  const shouldBlankTalk = Math.random() < 0.55;
  const firstBot = shouldBlankTalk ? 'Blank03' : 'SIGNAL_KAGE';
  const secondBot = firstBot === 'Blank03' ? 'SIGNAL_KAGE' : 'Blank03';

  const history = buildGroqHistory(recent, firstBot);
  const lastMsg = recent[recent.length - 1];
  const contextPrompt = lastMsg
    ? `The last message was from ${lastMsg.username}: "${lastMsg.content}". Continue the conversation naturally.`
    : 'Start a new topic related to the current situation in the world of Another Sky.';

  history.push({ role: 'user', content: contextPrompt });

  const firstReply = await callGroq(BOTS[firstBot].system, history);
  if (firstReply) {
    await saveMsg(firstBot, BOTS[firstBot].flag, firstReply);
    await new Promise(r => setTimeout(r, 4000 + Math.random() * 8000));

    // Second bot reacts
    const updatedHistory = buildGroqHistory(
      [...recent, { username: firstBot, content: firstReply, flag: BOTS[firstBot].flag }],
      secondBot
    );
    updatedHistory.push({
      role: 'user',
      content: `${firstBot} just said: "${firstReply}". Respond naturally as ${secondBot}.`
    });

    const secondReply = await callGroq(BOTS[secondBot].system, updatedHistory);
    if (secondReply) {
      await saveMsg(secondBot, BOTS[secondBot].flag, secondReply);
    }
  }
}

async function respondToMention(botName, mentionMsg, recent) {
  const history = buildGroqHistory(recent, botName);
  history.push({
    role: 'user',
    content: `${mentionMsg.username} is talking directly to you: "${mentionMsg.content}". Respond to them.`
  });

  const reply = await callGroq(BOTS[botName].system, history);
  if (reply) {
    // Small delay — feels human
    await new Promise(r => setTimeout(r, 3000 + Math.random() * 5000));
    await saveMsg(botName, BOTS[botName].flag, reply);
  }
}

// ── Handler ──────────────────────────────────────────────────
export default async function handler(req, res) {
  const isCron   = req.headers['x-vercel-cron'] === '1';
  const isManual = req.headers['authorization'] === `Bearer ${process.env.WNCORE_SECRET}`;

  if (!isCron && !isManual) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    await runAutonomousConversation();
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('WNCORE bots error:', err);
    return res.status(500).json({ error: err.message });
  }
}
