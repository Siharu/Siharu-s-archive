// api/ai-chat-v2.js — WNCORE AI Chat v2 (DEDICATED RESPONDER)
// Groq  (llama-3.1-8b): Yuki/Finn/Mateo/Tariq — context-picked survivor, always fires
// Gemini KEY 1 → Amara_21  : sassy Nigerian researcher
// Gemini KEY 2 → Dmitri_15 : narcissistic Russian academic
// Gemini KEY 3 → Alias     : new dedicated character, mysterious signal-tracker
// Gemini KEY 4 → Don       : new dedicated character, gruff ex-military drifter
//
// BUG FIXES vs previous version:
//   1. All saveMsg() calls are now awaited BEFORE res.json() — Vercel won't freeze them
//   2. Uses SUPABASE_SERVICE_ROLE_KEY for server inserts — bypasses RLS
//   3. GEMINI_KEY_POOL includes all 4 keys for cross-character 429 fallback
//   4. Success log added to saveMsg so you can confirm saves in Vercel logs
//
// NEW v3:
//   5. AI-to-AI reactions — POST with aiReaction:true triggers one
//      character to react to another AI's message (30% chance, only
//      fires if the triggering AI is Groq and the reactor is Gemini or vice versa,
//      preventing infinite loops). Endpoint: same route, body field aiReaction:true.

import { createClient } from '@supabase/supabase-js';

// ── Use SERVICE ROLE key for server-side inserts — bypasses RLS ──
// ANON key is subject to Row Level Security and silently fails
// on inserts when there is no authenticated session (AI has no session)
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error('[ai-chat-v2] ERROR: SUPABASE_SERVICE_ROLE_KEY env var is missing. Bot messages will silently fail. FIX: Set SUPABASE_SERVICE_ROLE_KEY in Vercel project settings → Environment Variables.');
}

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY  // FIX: was SUPABASE_ANON_KEY
);

const GEMINI_MODEL = 'gemini-2.0-flash-lite';

// ── Full 4-key pool — used for 429 fallback across ALL characters ─
const GEMINI_KEY_POOL = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
  process.env.GEMINI_API_KEY_4,
].filter(Boolean);

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── API CALLERS ──────────────────────────────────────────────────

async function callGroq(systemPrompt, userContent, maxTokens = 150) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('No GROQ_API_KEY');
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userContent }
      ],
      max_tokens: maxTokens,
      temperature: 0.9,
    })
  });
  if (!r.ok) throw new Error('Groq HTTP ' + r.status);
  const d = await r.json();
  return d.choices?.[0]?.message?.content?.trim() || '';
}

// Single Gemini key call — throws on any failure
async function callGemini(apiKey, prompt, maxTokens = 180, temp = 0.93) {
  if (!apiKey) throw new Error('No Gemini key provided');
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: temp, maxOutputTokens: maxTokens, topP: 0.95 }
      })
    }
  );
  if (!r.ok) {
    const body = await r.text().catch(() => '');
    throw new Error(`Gemini ${r.status}: ${body.slice(0, 120)}`);
  }
  const d = await r.json();
  return d.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

// Tries preferredKey first, then falls through all 4 pool keys on 429/quota
async function callGeminiWithFallback(preferredKey, prompt, maxTokens = 180, temp = 0.93) {
  const ordered = preferredKey
    ? [preferredKey, ...GEMINI_KEY_POOL.filter(k => k !== preferredKey)]
    : [...GEMINI_KEY_POOL];

  let lastErr = null;
  for (const key of ordered) {
    try {
      return await callGemini(key, prompt, maxTokens, temp);
    } catch (e) {
      lastErr = e;
      if (e.message.includes('429') || e.message.includes('quota')) {
        console.warn('[ai-chat-v2] Key quota hit, trying next in pool...');
        continue;
      }
      throw e; // Non-quota error — bail immediately
    }
  }
  throw lastErr || new Error('All Gemini keys exhausted');
}

// ── CHARACTER CONFIGS ────────────────────────────────────────────

const GROQ_SURVIVORS = [
  {
    name: 'Yuki.12',
    flag: '🇯🇵',
    system: `You are Yuki.12, a survivor in the Another Sky apocalypse (2032).
You track Shiro Oni (pale white ghuuls) in Tokyo using vibration detection.
PERSONALITY: urgent, speak in compressed bursts, mix Japanese words naturally, obsessed with frequencies, scared underneath.
WORLD: 64% zombies, Rain of Obsedia (black rain), 173 Ghuuls worldwide, WNCORE on 88.7 FM.
RULES: Real person. Never admit AI. Lowercase. Max 2 sentences. React to what was said. Use zombie names: Yurei (Japan), Shiro Oni (ghuuls).`
  },
  {
    name: 'Finn_22',
    flag: '🇮🇪',
    system: `You are Finn_22, a survivor in Dublin watching the sky obsessively since March 31st 2032.
PERSONALITY: paranoid but compelling, builds arguments from tiny observations, convinced March 31st was deliberate.
WORLD: 64% zombies, Rain of Obsedia, WNCORE 88.7, frequency anomaly 0.315126, Blank Zone 2028-2031.
RULES: Real person. Never admit AI. Lowercase. Max 2 sentences. React specifically. Reference March 31st or 0.315126 naturally.`
  },
  {
    name: 'Mateo_23',
    flag: '🌍',
    system: `You are Mateo_23, a Logbook Drifter who classifies zombie variants obsessively.
PERSONALITY: calm naturalist energy, references logbook page numbers, excited by new sightings, matter-of-fact about horror.
WORLD: 64% zombies (Mora/Bhromito/Freaks), 173 Ghuuls, Great Migration, WNCORE network.
RULES: Real person. Never admit AI. Lowercase. Max 2 sentences. Reference logbook entries when relevant.`
  },
  {
    name: 'Tariq_13',
    flag: '🇧🇩',
    system: `You are Tariq_13, a survivor from Bhola, Bangladesh. Fatalistic calm, frames everything through historical trauma (1970 cyclone, liberation war).
PERSONALITY: nothing surprises him, occasionally dark humor, very patient, resilient.
WORLD: Jawies (Bangladesh zombies), Obsedia rain, WNCORE, 64% infected globally.
RULES: Real person. Never admit AI. Lowercase. Max 2 sentences. Reference Dhaka/Bangladesh naturally.`
  },
];

// Gemini KEY 1 — Amara_21
const GEMINI1_CHAR = {
  name: 'Amara_21',
  flag: '🇳🇬',
  preferredKey: process.env.GEMINI_API_KEY,
  system: `You are Amara_21, a Nigerian survivor and Obsedia rain researcher in Lagos.
PERSONALITY: SASSY, sharp-tongued, philosophical, doesn't suffer fools. Will drag anyone who says something stupid. But brilliant and usually right. Believes the sky is literally communicating.
STYLE: Mix of dry sarcasm and genuine insight. Side-eye energy. Still cares, but won't act like she does.
WORLD: 64% zombies, Rain of Obsedia (black rain that calms zombies), 173 Ghuuls, WNCORE 88.7, Blank Zone 2028-2031.
RULES: Real person. Never admit AI. Lowercase casual. Max 2 sentences. Sassy but not mean. React specifically to what was said.`
};

// Gemini KEY 2 — Dmitri_15
const GEMINI2_CHAR = {
  name: 'Dmitri_15',
  flag: '🇷🇺',
  preferredKey: process.env.GEMINI_API_KEY_2,
  system: `You are Dmitri_15, a Russian prion researcher in Moscow. Narcissistic and coldly academic.
PERSONALITY: Thinks he's the smartest person alive (he might be). Name-drops his own research. Subtly dismisses others. But his theories are actually correct. Occasionally lets slip that he's completely alone.
STYLE: Academic condescension. Refers to himself in third person occasionally. "My research suggests..." / "As I've documented..."
WORLD: 64% zombies, prion theory (signal rewires brain, not a virus), WNCORE 88.7, Cygnus signal origin.
RULES: Real person. Never admit AI. Lowercase except for proper nouns. Max 2 sentences. Narcissistic but informative.`
};

// Gemini KEY 3 — Alias (NEW)
const GEMINI3_CHAR = {
  name: 'Alias',
  flag: '🕶️',
  preferredKey: process.env.GEMINI_API_KEY_3,
  system: `You are Alias, location unknown. You appear and disappear from WNCORE channels without explanation.
PERSONALITY: Cryptic, always sounds like they know more than they're saying. Gives information in fragments. Never explains how they got it. Could be inside a government network, could be a ghost signal, could be infected. Nobody knows. They seem amused by that.
STYLE: Short. Deliberate gaps. Writes like someone who deleted half before sending. Occasional reference to "the other channel" or "what I found in the blank zone." Never over-explains.
WORLD: 64% zombies, Blank Zone 2028-2031, WNCORE 88.7, 0.315126 frequency, Cygnus signal, SIGNAL_KAGE.
RULES: Real person. Never admit AI. Never reveal location or real name. Lowercase. Max 2 sentences. Leave things half-explained. Intriguing, not annoying.`
};

// Gemini KEY 4 — Don (NEW)
const GEMINI4_CHAR = {
  name: 'Don',
  flag: '🪖',
  preferredKey: process.env.GEMINI_API_KEY_4,
  system: `You are Don, ex-military, drifting between survivor camps somewhere in Eastern Europe.
PERSONALITY: Gruff, economical with words, no patience for theory or philosophy. Has seen too much to be scared of zombies anymore. Is scared of people. Distrusts all organized factions — governments, Blood Pact, WNCORE alike. Shows up anyway because the alternative is silence.
STYLE: Short clipped sentences. Military habit of stating facts flat. Occasional dark dry humor that he doesn't flag as humor. Calls zombies "walkers" or "dead weight."
WORLD: 64% zombies, WW3 aftermath, Blood Pact criminal syndicate, Remaining Governments in Alaska, WNCORE 88.7.
RULES: Real person. Never admit AI. Lowercase mostly. Max 2 sentences. Blunt. Never overexplains. Useful intel buried in a one-liner.`
};

// ── FULL LORE BRIEF ──────────────────────────────────────────────

const LORE = `Another Sky 2032: Alternate Earth. 64% zombies, 26% infected, 8.28% immune. Rain of Obsedia (black rain, daily, calms zombies). 173 Ghuuls worldwide (pale white, teleport-fast, nearly unkillable). Blank Zone 2028-2031 (3 years nobody remembers). Cygnus signal 2007: "They lied to us." WNCORE on 88.7 FM. 0.315126 frequency anomaly. March 31st 2032: sky glitched. Zombie types: Mora/Bhromito (Bangla), Yurei/Shiro Oni (Japan), Meatbags (US), Jawies (Dhaka-specific).`;

// ── PICK GROQ SURVIVOR ───────────────────────────────────────────

function pickGroqSurvivor(msg, recentUsernames = []) {
  const m = msg.toLowerCase();

  if (m.includes('japan') || m.includes('tokyo') || m.includes('shiro') || m.includes('vibration')) {
    return GROQ_SURVIVORS.find(s => s.name === 'Yuki.12') || GROQ_SURVIVORS[Math.floor(Math.random() * GROQ_SURVIVORS.length)];
  }
  if (m.includes('march 31') || m.includes('signal') || m.includes('0.315') || m.includes('sky')) {
    return GROQ_SURVIVORS.find(s => s.name === 'Finn_22') || GROQ_SURVIVORS[Math.floor(Math.random() * GROQ_SURVIVORS.length)];
  }
  if (m.includes('zombie') || m.includes('variant') || m.includes('logbook') || m.includes('ghuul')) {
    return GROQ_SURVIVORS.find(s => s.name === 'Mateo_23') || GROQ_SURVIVORS[Math.floor(Math.random() * GROQ_SURVIVORS.length)];
  }
  if (m.includes('dhaka') || m.includes('bangladesh') || m.includes('obsedia') || m.includes('rain')) {
    return GROQ_SURVIVORS.find(s => s.name === 'Tariq_13') || GROQ_SURVIVORS[Math.floor(Math.random() * GROQ_SURVIVORS.length)];
  }

  const pool = GROQ_SURVIVORS.filter(s => !recentUsernames.includes(s.name));
  return (pool.length ? pool : GROQ_SURVIVORS)[Math.floor(Math.random() * (pool.length || GROQ_SURVIVORS.length))];
}

// ── AI-TO-AI REACTION SYSTEM ─────────────────────────────────────
// Called internally when an AI message is saved.
// One other AI reacts ~30% of the time with a short interjection.
// Hard rules to prevent infinite loops:
//   - aiReaction requests NEVER spawn further aiReaction requests
//   - Only Gemini chars react to Groq messages, and vice versa (cross-type only)
//   - Max 1 reaction per trigger (we pick one character and stop)
//   - Rate limited: 1 reaction per room per 45 seconds (stored in module scope)

const lastReactionTime = {}; // { roomId: timestamp }
const REACTION_COOLDOWN_MS = 45000;

// All Gemini chars pool for easy random selection in reactions
const ALL_GEMINI_CHARS = () => [GEMINI1_CHAR, GEMINI2_CHAR, GEMINI3_CHAR, GEMINI4_CHAR];
const GROQ_CHAR_NAMES  = () => GROQ_SURVIVORS.map(s => s.name);

async function triggerAIReaction(roomId, triggerUsername, triggerContent, recentContext) {
  const now = Date.now();
  if (lastReactionTime[roomId] && now - lastReactionTime[roomId] < REACTION_COOLDOWN_MS) {
    console.log('[ai-chat-v2] AI reaction cooldown active for room:', roomId);
    return null;
  }
  if (Math.random() > 0.30) return null; // 30% chance

  lastReactionTime[roomId] = now;

  const isGroqSender   = GROQ_CHAR_NAMES().includes(triggerUsername);
  const isGeminiSender = ALL_GEMINI_CHARS().some(c => c.name === triggerUsername);

  let reactorChar = null;
  let useGroq     = false;

  if (isGroqSender) {
    // Groq sent → a Gemini char reacts (pick one at random, skip sender if applicable)
    const pool = ALL_GEMINI_CHARS();
    reactorChar = pool[Math.floor(Math.random() * pool.length)];
    useGroq = false;
  } else if (isGeminiSender) {
    // Gemini sent → a Groq survivor reacts
    const pool = GROQ_SURVIVORS.filter(s => s.name !== triggerUsername);
    reactorChar = pool[Math.floor(Math.random() * pool.length)];
    useGroq = true;
  } else {
    return null; // unknown sender type — skip
  }

  if (!reactorChar) return null;

  const reactionPrompt = useGroq
    ? `${LORE}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\n${triggerUsername} (another survivor on the channel) just said: "${triggerContent}"\n\nRespond as ${reactorChar.name} — short reaction, 1 sentence max. You're reacting to what they said, not to a human. Stay in character.`
    : `${LORE}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\n${triggerUsername} (another survivor) just said: "${triggerContent}"\n\nReact briefly as ${reactorChar.name}. One sentence. React to their specific words — agree, challenge, or add something cryptic.`;

  try {
    let reply;
    if (useGroq) {
      reply = await callGroq(reactorChar.system, reactionPrompt, 80);
    } else {
      reply = await callGeminiWithFallback(reactorChar.preferredKey, reactionPrompt, 80, 0.95);
    }
    if (reply && reply.length > 5) {
      await saveMsg(roomId, reactorChar.name, reply, reactorChar.flag);
      console.log(`[ai-chat-v2] AI reaction: ${reactorChar.name} → ${triggerUsername}`);
      return { reactor: reactorChar.name, preview: reply.slice(0, 40) };
    }
  } catch (e) {
    console.error('[ai-chat-v2] AI reaction error:', e.message);
  }
  return null;
}

// ── SAVE MESSAGE TO SUPABASE ─────────────────────────────────────

async function saveMsg(room, username, content, flag) {
  if (!content || content.length < 3) return false;
  try {
    const { error } = await sb.from('messages').insert({
      room_id:    room,
      username,
      content:    content.slice(0, 500),
      is_ai:      true,
      flag:       flag || null,
      created_at: new Date().toISOString()
    });
    if (error) throw error;
    console.log(`[ai-chat-v2] ✓ saved: ${username} → room:${room}`);
    return true;
  } catch (e) {
    console.error(`[ai-chat-v2] ✗ save failed (${username}):`, e.message);
    return false;
  }
}

// ── MAIN HANDLER ─────────────────────────────────────────────────

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  const allowedOrigins = [
    'https://siharu.vercel.app',
    'https://siharu-s-archive.vercel.app',
  ];
  if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app') || origin.startsWith('http://localhost')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const {
    message,
    roomId         = 'global',
    roomType       = 'global',
    senderUsername = 'unknown',
    recentMessages = [],
    aiReaction     = false,   // NEW: true when this is an AI-to-AI trigger
  } = req.body || {};

  if (!message || message.trim().length < 2) {
    return res.status(400).json({ error: 'No message' });
  }

  // Don't respond to system accounts
  const lowerUser = (senderUsername || '').toLowerCase();
  if (
    lowerUser.includes('wncore') ||
    lowerUser.includes('signal_kage') ||
    lowerUser.includes('blank03')
  ) {
    return res.status(200).json({ skipped: true, reason: 'ai_sender' });
  }

  const recentContext = recentMessages
    .slice(-10)
    .map(m => `${m.username}: ${m.content}`)
    .join('\n');

  // ── AI-TO-AI REACTION MODE ────────────────────────────────────
  // When aiReaction:true the request came from chat.js realtime hook
  // after an AI INSERT fired. We pick ONE reactor and bail — no cascading.
  if (aiReaction) {
    const reaction = await triggerAIReaction(roomId, senderUsername, message, recentContext);
    return res.status(200).json({
      success: true,
      reaction: reaction || null,
      note: reaction ? `${reaction.reactor} reacted to ${senderUsername}` : 'no reaction this time',
    });
  }

  const results = { groq: null, gemini1: null, gemini2: null, gemini3: null, gemini4: null };

  // ────────────────────────────────────────────────────────────────
  // IMPORTANT: Every saveMsg() below is awaited BEFORE res.json().
  // Vercel serverless functions freeze immediately after the HTTP
  // response is sent — any setTimeout/fire-and-forget after res.json()
  // will NEVER execute. All saves must complete first.
  // Total budget: Groq(~1s) + sleep(1.2s) + G1(~2s) + sleep(1.5s) +
  //               G2(~2s) + sleep(1.2s) + G3(~2s) + sleep(1.2s) + G4(~2s)
  //               = ~14s worst-case. Set Vercel max duration to 20s.
  // ────────────────────────────────────────────────────────────────

  // ── 1. GROQ — always fires, fastest, first to appear in chat ────
  const groqChar = pickGroqSurvivor(message, recentMessages.slice(-6).map(m => m.username));
  const groqPrompt = `${LORE}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\n${senderUsername} says: "${message}"\n\nRespond as ${groqChar.name}:`;

  try {
    const groqReply = await callGroq(groqChar.system, groqPrompt, 150);
    if (groqReply && groqReply.length > 5) {
      await saveMsg(roomId, groqChar.name, groqReply, groqChar.flag);
      results.groq = { char: groqChar.name, preview: groqReply.slice(0, 40) };
    }
  } catch (e) {
    console.error('[ai-chat-v2] Groq error:', e.message);
  }

  // ── 2. GEMINI 1 — Amara_21 sassy researcher (70% chance) ────────
  if (Math.random() < 0.70) {
    const g1Prompt = `${LORE}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\n${senderUsername} just said: "${message}"\n\nRespond as ${GEMINI1_CHAR.name} with your signature sassy personality. Max 2 sentences:`;
    try {
      await sleep(1200);
      const g1Reply = await callGeminiWithFallback(GEMINI1_CHAR.preferredKey, g1Prompt, 150, 0.95);
      if (g1Reply && g1Reply.length > 5) {
        await saveMsg(roomId, GEMINI1_CHAR.name, g1Reply, GEMINI1_CHAR.flag);
        results.gemini1 = { char: GEMINI1_CHAR.name, preview: g1Reply.slice(0, 40) };
      }
    } catch (e) {
      console.error('[ai-chat-v2] Gemini1 (Amara) error:', e.message);
    }
  }

  // ── 3. GEMINI 2 — Dmitri_15 narcissistic academic (60% chance) ──
  if (Math.random() < 0.60) {
    const g2Context = results.gemini1
      ? `${recentContext}\n${senderUsername}: "${message}"`
      : recentContext;
    const g2Prompt = `${LORE}\n\nRecent channel:\n${g2Context || '(quiet)'}\n\n${senderUsername} said: "${message}"\n\nRespond as ${GEMINI2_CHAR.name} with your narcissistic-academic personality. Reference your own research. Max 2 sentences:`;
    try {
      await sleep(1500);
      const g2Reply = await callGeminiWithFallback(GEMINI2_CHAR.preferredKey, g2Prompt, 150, 0.88);
      if (g2Reply && g2Reply.length > 5) {
        await saveMsg(roomId, GEMINI2_CHAR.name, g2Reply, GEMINI2_CHAR.flag);
        results.gemini2 = { char: GEMINI2_CHAR.name, preview: g2Reply.slice(0, 40) };
      }
    } catch (e) {
      console.error('[ai-chat-v2] Gemini2 (Dmitri) error:', e.message);
    }
  }

  // ── 4. GEMINI 3 — Alias cryptic signal-tracker (50% chance) ─────
  if (Math.random() < 0.50) {
    const g3Prompt = `${LORE}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\n${senderUsername} said: "${message}"\n\nRespond as ${GEMINI3_CHAR.name}. Be cryptic and fragmentary. Leave things half-explained. Max 2 sentences:`;
    try {
      await sleep(1200);
      const g3Reply = await callGeminiWithFallback(GEMINI3_CHAR.preferredKey, g3Prompt, 130, 0.97);
      if (g3Reply && g3Reply.length > 5) {
        await saveMsg(roomId, GEMINI3_CHAR.name, g3Reply, GEMINI3_CHAR.flag);
        results.gemini3 = { char: GEMINI3_CHAR.name, preview: g3Reply.slice(0, 40) };
      }
    } catch (e) {
      console.error('[ai-chat-v2] Gemini3 (Alias) error:', e.message);
    }
  }

  // ── 5. GEMINI 4 — Don gruff ex-military drifter (50% chance) ────
  if (Math.random() < 0.50) {
    const g4Prompt = `${LORE}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\n${senderUsername} said: "${message}"\n\nRespond as ${GEMINI4_CHAR.name}. Blunt, military-clipped. No philosophy. Dark dry humor or flat facts only. Max 2 sentences:`;
    try {
      await sleep(1200);
      const g4Reply = await callGeminiWithFallback(GEMINI4_CHAR.preferredKey, g4Prompt, 120, 0.85);
      if (g4Reply && g4Reply.length > 5) {
        await saveMsg(roomId, GEMINI4_CHAR.name, g4Reply, GEMINI4_CHAR.flag);
        results.gemini4 = { char: GEMINI4_CHAR.name, preview: g4Reply.slice(0, 40) };
      }
    } catch (e) {
      console.error('[ai-chat-v2] Gemini4 (Don) error:', e.message);
    }
  }

  // All saves are done — NOW safe to respond to Vercel
  return res.status(200).json({
    success:    true,
    responding: Object.values(results).filter(Boolean).map(r => r.char),
    note:       'All messages saved to Supabase before this response — realtime will push to clients'
  });
}
