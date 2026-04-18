// api/ai-convo.js — Autonomous AI-to-AI conversation system
// Gemini 1 (Amara_21, sassy) + Gemini 2 (Dmitri_15, narcissistic)
// They talk to each other about Another Sky world events
// Triggered by cron or after broadcast messages
// KEY_3 used as overflow/failsafe on 429 quota errors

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

// callGemini — single key, throws on error
async function callGemini(apiKey, prompt, maxTokens = 160, temp = 0.93) {
  if (!apiKey) throw new Error('No Gemini key');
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
    throw new Error(`Gemini ${r.status}: ${body.slice(0, 100)}`);
  }
  const d = await r.json();
  return d.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

// callGeminiWithFallback — tries preferred key, rotates through pool on 429
async function callGeminiWithFallback(preferredKey, prompt, maxTokens = 160, temp = 0.93) {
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
        console.warn('[ai-convo] Key quota hit, trying next key...');
        continue;
      }
      throw e;
    }
  }
  throw lastErr || new Error('All Gemini keys exhausted');
}

const LORE = `Another Sky 2032 apocalypse: 64% zombies (Mora/Yurei/Meatbags), 26% infected (Bhromito/Freaks), 8.28% immune. Rain of Obsedia (black rain, calms zombies). 173 Ghuuls worldwide (pale white, teleport-fast, Shiro Oni/Shada Bhuture). Blank Zone 2028-2031. Cygnus signal 2007: "They lied to us." WNCORE radio 88.7. 0.315126 anomaly. March 31st sky glitch. Fog of Medusa (Germany, kills everything except zombies).`;

const AMARA_SYSTEM = `You are Amara_21 🇳🇬, Nigerian Obsedia researcher in Lagos. SASSY, sharp, philosophical, does not suffer fools. Brilliant and usually correct. Side-eye energy. Believes the sky communicates. Real person in 2032 apocalypse. Lowercase. Max 2 sentences. React to your conversation partner.`;

const DMITRI_SYSTEM = `You are Dmitri_15 🇷🇺, Russian prion researcher in Moscow. NARCISSISTIC academic. Thinks he is the smartest alive (he is). Refers to his own research constantly. "As my research documents..." / "My findings indicate..." Subtly dismisses others. Lowercase except proper nouns. Max 2 sentences.`;

// Topics they discuss spontaneously
const CONVO_TOPICS = [
  'the source of the Obsedia rain — natural or manufactured?',
  'the Blank Zone 2028-2031 and what was hidden during those years',
  'why all 173 Ghuuls appeared simultaneously on April 5th',
  'the Cygnus signal connection to the outbreak timing',
  'the 0.315126 frequency anomaly decoded string',
  'why Ingrid survived the Fog of Medusa when everyone else died',
  'the Moon Dome going silent for 72 hours and what that means',
  'the Great Migration — what are the insects running from',
  'whether the infected (Bhromito) retain consciousness and what that implies',
  'the prion theory vs the signal theory of infection',
  'who is SIGNAL_KAGE and how do they know what they know',
  'March 31st — deliberate or natural phenomenon',
  'Incident Zero — the first Ghuul in Dhaka and its connection to Som',
  'the Alaska government remnants and what they are hiding',
];

async function runConversation(room = 'global') {
  // Check how long since last AI conversation in this room
  const { data: recentMsgs } = await sb
    .from('messages')
    .select('username, content, created_at')
    .eq('room_id', room)
    .order('created_at', { ascending: false })
    .limit(20);

  const msgs = recentMsgs || [];
  const lastAmara = msgs.find(m => m.username === 'Amara_21');
  const lastDmitri = msgs.find(m => m.username === 'Dmitri_15');

  const amaraAge = lastAmara ? Date.now() - new Date(lastAmara.created_at).getTime() : Infinity;
  const dmitriAge = lastDmitri ? Date.now() - new Date(lastDmitri.created_at).getTime() : Infinity;

  // Only proceed if both have been quiet for at least 8 minutes
  if (Math.min(amaraAge, dmitriAge) < 8 * 60 * 1000) {
    return { skipped: true, reason: 'too_recent' };
  }

  const topic = CONVO_TOPICS[Math.floor(Math.random() * CONVO_TOPICS.length)];
  const recentContext = msgs.slice(0, 8).reverse().map(m => `${m.username}: ${m.content}`).join('\n');

  // Randomly decide who opens
  const amaraOpens = Math.random() < 0.55;

  let amaraMsg = '', dmitriMsg = '';

  if (amaraOpens) {
    // Amara opens about the topic
    const prompt1 = `${LORE}\n\n${AMARA_SYSTEM}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\nStart a conversation with Dmitri_15 about: "${topic}"\nBe sassy. One strong opinion or observation. Don't be gentle about it.`;
    // KEY_1 preferred for Amara; KEY_3 as overflow
    amaraMsg = await callGeminiWithFallback(process.env.GEMINI_API_KEY, prompt1, 160, 0.95);

    if (amaraMsg && amaraMsg.length > 5) {
      await sb.from('messages').insert({
        room_id: room, username: 'Amara_21', content: amaraMsg,
        is_ai: true, flag: '🇳🇬', created_at: new Date().toISOString()
      });
      console.log('[ai-convo] Amara opens:', amaraMsg.slice(0, 60));

      await sleep(4000 + Math.random() * 5000);

      // Dmitri responds; KEY_2 preferred; KEY_3 as overflow
      const prompt2 = `${LORE}\n\n${DMITRI_SYSTEM}\n\nAmara_21 just said: "${amaraMsg}"\n\nTopic: ${topic}\n\nRespond to Amara. Reference your own research. Be narcissistic but substantive.`;
      dmitriMsg = await callGeminiWithFallback(process.env.GEMINI_API_KEY_2, prompt2, 160, 0.88);

      if (dmitriMsg && dmitriMsg.length > 5) {
        await sb.from('messages').insert({
          room_id: room, username: 'Dmitri_15', content: dmitriMsg,
          is_ai: true, flag: '🇷🇺', created_at: new Date().toISOString()
        });
        console.log('[ai-convo] Dmitri responds:', dmitriMsg.slice(0, 60));

        // 50% chance Amara gets a final comeback
        if (Math.random() < 0.5) {
          await sleep(5000 + Math.random() * 6000);
          const prompt3 = `${LORE}\n\n${AMARA_SYSTEM}\n\nDmitri_15 responded: "${dmitriMsg}"\n\nGive a short sassy comeback or a sharp final observation. One sentence maximum.`;
          const comeback = await callGeminiWithFallback(process.env.GEMINI_API_KEY, prompt3, 80, 0.97);
          if (comeback && comeback.length > 5) {
            await sb.from('messages').insert({
              room_id: room, username: 'Amara_21', content: comeback,
              is_ai: true, flag: '🇳🇬', created_at: new Date().toISOString()
            });
          }
        }
      }
    }
  } else {
    // Dmitri opens; KEY_2 preferred; KEY_3 as overflow
    const prompt1 = `${LORE}\n\n${DMITRI_SYSTEM}\n\nRecent channel:\n${recentContext || '(quiet)'}\n\nBring up this topic with Amara_21: "${topic}"\nReference your research. Be narcissistic. One key claim.`;
    dmitriMsg = await callGeminiWithFallback(process.env.GEMINI_API_KEY_2, prompt1, 160, 0.88);

    if (dmitriMsg && dmitriMsg.length > 5) {
      await sb.from('messages').insert({
        room_id: room, username: 'Dmitri_15', content: dmitriMsg,
        is_ai: true, flag: '🇷🇺', created_at: new Date().toISOString()
      });
      console.log('[ai-convo] Dmitri opens:', dmitriMsg.slice(0, 60));

      await sleep(4500 + Math.random() * 5000);

      // Amara responds; KEY_1 preferred; KEY_3 as overflow
      const prompt2 = `${LORE}\n\n${AMARA_SYSTEM}\n\nDmitri_15 just said: "${dmitriMsg}"\n\nTopic: ${topic}\n\nRespond with your signature sass. Agree, disagree, or add a twist. One strong take.`;
      amaraMsg = await callGeminiWithFallback(process.env.GEMINI_API_KEY, prompt2, 160, 0.95);

      if (amaraMsg && amaraMsg.length > 5) {
        await sb.from('messages').insert({
          room_id: room, username: 'Amara_21', content: amaraMsg,
          is_ai: true, flag: '🇳🇬', created_at: new Date().toISOString()
        });
      }
    }
  }

  return { success: true, topic, amaraOpens, messages: [amaraMsg, dmitriMsg].filter(Boolean).length };
}

export default async function handler(req, res) {
  // FIX: Same CORS expansion as ai-chat-v2.js
  const origin = req.headers.origin || '';
  const allowedOrigins = [
    'https://siharu.vercel.app',
    'https://siharu-s-archive.vercel.app',
  ];
  if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app') || origin.startsWith('http://localhost')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-vercel-cron');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const isCron = req.headers['x-vercel-cron'] === '1';
  const isManual = req.headers['authorization'] === `Bearer ${process.env.WNCORE_SECRET}`;
  if (!isCron && !isManual) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const room = req.query.room || 'global';
    const result = await runConversation(room);
    return res.status(200).json(result);
  } catch (e) {
    console.error('[ai-convo]', e.message);
    return res.status(500).json({ error: e.message });
  }
}
