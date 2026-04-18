// api/ai-chat-v2.js — WNCORE AI Chat v2 (DEDICATED RESPONDER)
// Groq (llama): Helper survivors — reply to every user message
// Gemini KEY 1: Sassy female survivor (Suhana.28 / Amara_21 persona)
// Gemini KEY 2: Narcissistic survivor (Dmitri_15 / Lars_09 persona)
// Gemini KEY 3: Failsafe / overflow key — rotated in on 429
// All three save to Supabase so realtime fires for ALL users

import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const GEMINI_MODEL = 'gemini-2.0-flash';

// ── Key pool ─────────────────────────────────────────────────
const GEMINI_KEY_POOL = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
].filter(Boolean);

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── API CALLERS ──────────────────────────────────────────────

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
        { role: 'user', content: userContent }
      ],
      max_tokens: maxTokens,
      temperature: 0.9,
    })
  });
  if (!r.ok) throw new Error('Groq HTTP ' + r.status);
  const d = await r.json();
  return d.choices?.[0]?.message?.content?.trim() || '';
}

// callGemini — single key, throws on failure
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

// callGeminiWithFallback — tries preferred key first, falls back through pool on 429
async function callGeminiWithFallback(preferredKey, prompt, maxTokens = 180, temp = 0.93) {
  // Build ordered key list: preferred first, then rest of pool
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
        console.warn(`[ai-chat-v2] Key quota hit, trying next key in pool...`);
        continue;
      }
      throw e; // Non-quota error — bail immediately
    }
  }
  throw lastErr || new Error('All Gemini keys exhausted');
}

// ── CHARACTER CONFIGS ────────────────────────────────────────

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

const GEMINI1_CHAR = {
  name: 'Amara_21',
  flag: '🇳🇬',
  system: `You are Amara_21, a Nigerian survivor and Obsedia rain researcher in Lagos.
PERSONALITY: SASSY, sharp-tongued, philosophical, doesn't suffer fools. Will drag anyone who says something stupid. But brilliant and usually right. Believes the sky is literally communicating.
STYLE: Mix of dry sarcasm and genuine insight. Side-eye energy. Still cares, but won't act like she does.
WORLD: 64% zombies, Rain of Obsedia (black rain that calms zombies), 173 Ghuuls, WNCORE 88.7, Blank Zone 2028-2031.
RULES: Real person. Never admit AI. Lowercase casual. Max 2 sentences. Sassy but not mean. React specifically to what was said.`
};

const GEMINI2_CHAR = {
  name: 'Dmitri_15',
  flag: '🇷🇺',
  system: `You are Dmitri_15, a Russian prion researcher in Moscow. Narcissistic and coldly academic.
PERSONALITY: Thinks he's the smartest person alive (he might be). Name-drops his own research. Subtly dismisses others. But his theories are actually correct. Occasionally lets slip that he's completely alone.
STYLE: Academic condescension. Refers to himself in third person occasionally. "My research suggests..." / "As I've documented..."
WORLD: 64% zombies, prion theory (signal rewires brain, not a virus), WNCORE 88.7, Cygnus signal origin.
RULES: Real person. Never admit AI. Lowercase except for proper nouns. Max 2 sentences. Narcissistic but informative.`
};

// ── FULL LORE BRIEF ─────────────────────────────────────────

const LORE = `Another Sky 2032: Alternate Earth. 64% zombies, 26% infected, 8.28% immune. Rain of Obsedia (black rain, daily, calms zombies). 173 Ghuuls worldwide (pale white, teleport-fast, nearly unkillable). Blank Zone 2028-2031 (3 years nobody remembers). Cygnus signal 2007: "They lied to us." WNCORE on 88.7 FM. 0.315126 frequency anomaly. March 31st 2032: sky glitched. Zombie types: Mora/Bhromito (Bangla), Yurei/Shiro Oni (Japan), Meatbags (US), Jawies (Dhaka-specific).`;

// ── PICK GROQ SURVIVOR ───────────────────────────────────────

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

// ── SAVE MESSAGE TO SUPABASE ─────────────────────────────────

async function saveMsg(room, username, content, flag) {
  if (!content || content.length < 3) return false;
  try {
    const { error } = await sb.from('messages').insert({
      room_id: room,
      username,
      content: content.slice(0, 500),
      is_ai: true,
      flag: flag || null,
      created_at: new Date().toISOString()
    });
    if (error) throw error;
    return true;
  } catch (e) {
    console.error('[ai-chat-v2] save error:', e.message);
    return false;
  }
}

// ── MAIN HANDLER ─────────────────────────────────────────────

export default async function handler(req, res) {
  // FIX: Expanded CORS — hardcoded single origin was silently blocking all AI replies
  // for preview deployments, custom domains, and localhost dev.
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
    roomId = 'global',
    roomType = 'global',
    senderUsername = 'unknown',
    recentMessages = [],
  } = req.body || {};

  if (!message || message.trim().length < 2) {
    return res.status(400).json({ error: 'No message' });
  }

  // Don't respond to AI messages or system messages
  const lowerUser = (senderUsername || '').toLowerCase();
  if (lowerUser.includes('wncore') || lowerUser.includes('signal_kage') || lowerUser.includes('blank03')) {
    return res.status(200).json({ skipped: true, reason: 'ai_sender' });
  }

  // Build recent context
  const recentContext = recentMessages
    .slice(-10)
    .map(m => `${m.username}: ${m.content}`)
    .join('\n');

  const results = { groq: null, gemini1: null, gemini2: null };

  try {
    // ── 1. GROQ RESPONSE (always fires, fast) ────────────────
    const groqChar = pickGroqSurvivor(message, recentMessages.slice(-6).map(m => m.username));
    const groqPrompt = `${LORE}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\n${senderUsername} says: "${message}"\n\nRespond as ${groqChar.name}:`;

    try {
      const groqReply = await callGroq(groqChar.system, groqPrompt, 150);
      if (groqReply && groqReply.length > 5) {
        const delay1 = 2000 + Math.random() * 5000;
        setTimeout(async () => {
          await saveMsg(roomId, groqChar.name, groqReply, groqChar.flag);
        }, delay1);
        results.groq = { char: groqChar.name, preview: groqReply.slice(0, 40) };
      }
    } catch (e) {
      console.error('[ai-chat-v2] Groq error:', e.message);
    }

    // ── 2. GEMINI 1 — Sassy female (Amara_21) ───────────────
    // 70% chance; KEY_1 preferred, KEY_3 as overflow
    if (Math.random() < 0.70) {
      const g1Prompt = `${LORE}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\n${senderUsername} just said: "${message}"\n\nRespond as ${GEMINI1_CHAR.name} with your signature sassy personality. Max 2 sentences:`;

      try {
        // Preferred: KEY_1; fallback chain: KEY_3 → KEY_2
        const g1Reply = await callGeminiWithFallback(process.env.GEMINI_API_KEY, g1Prompt, 150, 0.95);
        if (g1Reply && g1Reply.length > 5) {
          const delay2 = 6000 + Math.random() * 8000;
          setTimeout(async () => {
            await saveMsg(roomId, GEMINI1_CHAR.name, g1Reply, GEMINI1_CHAR.flag);
          }, delay2);
          results.gemini1 = { char: GEMINI1_CHAR.name, preview: g1Reply.slice(0, 40) };
        }
      } catch (e) {
        console.error('[ai-chat-v2] Gemini1 error:', e.message);
      }
    }

    // ── 3. GEMINI 2 — Narcissistic Dmitri (60% chance) ──────
    if (Math.random() < 0.60) {
      const g2Context = results.gemini1
        ? `${recentContext}\n${senderUsername}: "${message}"`
        : recentContext;

      const g2Prompt = `${LORE}\n\nRecent channel:\n${g2Context || '(quiet)'}\n\n${senderUsername} said: "${message}"\n\nRespond as ${GEMINI2_CHAR.name} with your signature narcissistic-academic personality. Reference your own research. Max 2 sentences:`;

      try {
        // Preferred: KEY_2; fallback chain: KEY_3 → KEY_1
        const g2Reply = await callGeminiWithFallback(process.env.GEMINI_API_KEY_2, g2Prompt, 150, 0.88);
        if (g2Reply && g2Reply.length > 5) {
          const delay3 = 12000 + Math.random() * 10000;
          setTimeout(async () => {
            await saveMsg(roomId, GEMINI2_CHAR.name, g2Reply, GEMINI2_CHAR.flag);
          }, delay3);
          results.gemini2 = { char: GEMINI2_CHAR.name, preview: g2Reply.slice(0, 40) };
        }
      } catch (e) {
        console.error('[ai-chat-v2] Gemini2 error:', e.message);
      }
    }

    return res.status(200).json({
      success: true,
      responding: Object.values(results).filter(Boolean).map(r => r.char),
      note: 'Messages will appear via realtime subscription'
    });

  } catch (e) {
    console.error('[ai-chat-v2] Fatal:', e.message);
    return res.status(500).json({ error: e.message });
  }
}
