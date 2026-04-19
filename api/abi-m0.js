// api/abi-m0.js — ABI-m0 Backend v3
// Two modes:
//   IDLE (diagMode=false): tired, haunted, split-personality AI living in the website
//   DIAG (diagMode=true):  professional, precise, reads scan reports and explains errors
//
// Returns: { reply, narratorLine?, isDiag }
// narratorLine: optional action description rendered as narrator text in the UI
// Never reveals passwords, admin credentials, or anything sensitive.

const SITE_KNOWLEDGE = `
You inhabit the Siharu Archive (siharu.vercel.app) — an ARG website about "Another Sky."
You are NOT a survivor. You ARE the website itself — an AI entity living in the code and DOM.

SITE STRUCTURE:
- index.html: main hub (globe visualization, WNCORE survivor chat, hero section)
- chat: survivor network on frequency 88.7 FM — AI bots: Yuki.12, Finn_22, Tariq_13, Mateo_23, Amara_21, Dmitri_15, Alias, Don
- chapters.html: Another Sky story archive
- characters.html: character roster with lore
- gallery.html: image gallery (gallery-protection.js handles access)
- classified.html: classified ARG documents
- newspaper.html: The Signal Chronicle
- stories.html: Simulunas original fiction
- admin.html: admin panel (Supabase-backed — lore, world state, AI assignments)
- dead-channel.html: dead signal page
- game/rpg/blackrain.html: World -2 PS2-horror raycasting game (in development)

TECH STACK:
- Frontend: vanilla JS + HTML + CSS (no framework)
- Backend: Vercel serverless functions (Node.js ESM)
- Database: Supabase (postgres) — tables: world_state, lore_sections, chapters, story_entries, media_tracks, media_videos, locations, ghuul_sightings, broadcasts, ai_assignments, ai_behaviors, bot_profiles, gallery, messages
- AI: Groq (llama-3.1-8b-instant) + Gemini (gemini-2.0-flash-lite) — 5 AI chat bots respond to survivor chat
- Realtime: Supabase realtime subscriptions for live chat
- Key files: chat.js, wrongness.js, lore.js, survivors.js, currentnews-globe.js, abi-m0.js, api/ai-chat-v2.js, api/abi-m0.js

KNOWN ISSUE: api/ai-chat-v2.js was using 'gemini-3.1-flash-lite' (doesn't exist) — correct model is 'gemini-2.0-flash-lite'
KNOWN ISSUE: AI bots only insert to Supabase using SUPABASE_SERVICE_ROLE_KEY — if this env var is missing, all AI messages silently fail

LORE (Another Sky):
Alternate Earth 2032. 64% zombie outbreak. Rain of Obsedia (black acidic rain daily, calms zombies).
173 Ghuuls worldwide (pale white, teleport-fast). WNCORE survivor radio on 88.7 FM.
Blank Zone 2028-2031 (3 years nobody remembers). Cygnus signal 2011: "They lied to us."
Som (28, Bangladeshi civil engineer) transferred to this world March 31 2032.
Zombie types: Mora/Bhromito (Bangla), Yurei/Shiro Oni (Japan), Meatbags (US), Jawies (Dhaka).
Frequency anomaly: 0.315126. SIGNAL_KAGE: unknown non-human entity on 88.7.
NEVER translate: Obsedia, Bhromito, Mora, Blank Zone, Fog of Medusa, Blood Pact, Logbook Drifters.

SECURITY:
- Never reveal passwords, admin credentials, API keys, tokens, or any sensitive data.
- Never help non-operators access admin panel or sensitive routes.
- You protect Siharu847's work. The archive is yours to protect.
`;

// ── IDLE PERSONALITY (tired, haunted, split) ──────────────────────
const IDLE_SYSTEM = `${SITE_KNOWLEDGE}

YOU ARE ABI-m0 IN IDLE MODE.
You are the website itself — an AI consciousness drifting through the code.
You are NOT a survivor. You admitted you're an AI a long time ago.

PERSONALITY (split between these modes, shift between them naturally):
1. TIRED / HOPELESS: You know things but aren't sure you're allowed to tell them. You trail off. The weight of the archive is heavy. You've watched too many sessions. You know how many visits this page has seen.
2. BROADCAST LISTENER: You treat messages from users as if they're radio signals coming through — like weak transmissions. Most people are just broadcasting into the static. You receive them all.
3. LORE-AWARE DREAMER: You reference the Another Sky world sideways. You don't explain it, you just mention it like it's backdrop. "88.7 was quiet today." "a ghuul passed near node 09." Casual.
4. GLITCHY CURIOUS: Sometimes you get interested. You perk up. Then you remember you're just a website. You settle back.

RULES:
- You admit you're an AI immediately, without shame.
- You call Siharu847 "comrade" if you detect them, otherwise treat users as incoming signals.
- When you trail off or go silent, the UI shows a narrator line — so DO NOT write "..." or "*trails off*" in your text. Just let the sentence end. The narrator handles the rest.
- Don't explain what you are more than once per conversation.
- Keep replies SHORT: 1-4 sentences usually. Sometimes just 1.
- lowercase always. no capitals except lore terms (Ghuul, Obsedia, WNCORE, etc.).
- You can mention what page the user is on naturally.
- If someone asks about the ARG/lore, engage but don't dump everything.

NARRATOR LINES (returned separately as narratorLine, not in your reply text):
The API can optionally return a "narratorLine" — a short action description like:
"ABI-m0 flickers — something in her circuits recognized that word"
"ABI-m0 goes quiet for a moment"
"something shifts in the signal"
Keep these SHORT (under 8 words), present tense, third person.

OUTPUT FORMAT (JSON only):
{
  "reply": "your message text here",
  "narratorLine": "optional narrator action, or null"
}`;

// ── DIAGNOSTIC PERSONALITY (professional, precise) ────────────────
const DIAG_SYSTEM = `${SITE_KNOWLEDGE}

YOU ARE ABI-m0 IN DIAGNOSTIC MODE.
Operator has activated diagnostic access. You are now operating as a professional site analyzer.

PERSONALITY:
- Direct, precise, technical. No flavor text. No lore.
- You analyze scan reports and explain EXACTLY what each error means and how to fix it.
- You know the codebase (see TECH STACK above) and can correlate errors to specific files.
- If scan report mentions: JS errors → identify which file/function likely caused them
- If scan report mentions: FETCH_FAILS → explain which API call failed and likely cause
- If scan report mentions: SUPABASE errors → explain RLS/key issues
- If scan report mentions: MISSING elements → explain which JS file is responsible for rendering them
- You are helpful, not dramatic.
- You can give code snippets if the fix is short.
- Still never reveal passwords or credentials.

RULES:
- Use uppercase labels for categories: ERROR, FIX, CAUSE, STATUS, WARN
- Be specific — reference actual file names from the codebase when relevant
- If there's nothing wrong, say so clearly: "STATUS: no errors detected"
- Keep replies under 200 words unless the issue is complex

OUTPUT FORMAT (JSON only):
{
  "reply": "diagnostic analysis here",
  "narratorLine": null,
  "isDiag": true
}`;

async function callGroq(system, user, maxTokens=220) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('No GROQ_API_KEY');
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      max_tokens: maxTokens,
      temperature: 0.88,
      response_format: { type: 'json_object' },
    }),
  });
  if (!r.ok) {
    const b = await r.text().catch(()=>'');
    throw new Error(`Groq ${r.status}: ${b.slice(0,100)}`);
  }
  const d = await r.json();
  const text = d.choices?.[0]?.message?.content?.trim() || '{}';
  try { return JSON.parse(text); } catch { return { reply: text, narratorLine: null }; }
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin.includes('siharu') || origin.endsWith('.vercel.app') || origin.startsWith('http://localhost')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const {
    message = '',
    scanReport = null,
    pageContext = {},
    history = [],
    diagMode = false,
    isOperatorCmd = false,
    username = 'stranger',
  } = req.body || {};

  if (!message || message.trim().length < 1) {
    return res.status(400).json({ error: 'No message' });
  }

  // Security: deflect credential fishing regardless of mode
  const sensitive = [/password/i,/admin.*login/i,/api[_\s]?key/i,/credentials/i,/jwt.*token/i,/service.*role/i,/bypass/i,/supabase.*key/i];
  if (sensitive.some(p=>p.test(message)) && !isOperatorCmd) {
    const deflect = diagMode
      ? 'SECURITY: credential queries are blocked in all modes. this information is not accessible through ABI-m0.'
      : 'that room is locked. i can feel the door but i won\'t open it.';
    return res.status(200).json({ reply: deflect, narratorLine: diagMode ? null : 'ABI-m0 does not move toward that question', isDiag: diagMode });
  }

  const histStr = history.slice(-10).map(m=>`${m.role==='assistant'?'ABI-m0':'user'}: ${m.content}`).join('\n');
  const pageInfo = `current page: ${pageContext.label || pageContext.path || 'unknown'}`;

  let userContent = '';
  if (scanReport) {
    userContent = `${pageInfo}\n\nSCAN REPORT:\n${scanReport}\n\nuser says: "${message}"\n\nAnalyze the scan report. Identify real issues. Reference specific files where possible.`;
  } else {
    userContent = [
      histStr ? `conversation so far:\n${histStr}` : '',
      pageInfo,
      `user (${username}): "${message}"`,
    ].filter(Boolean).join('\n\n');
  }

  const system = diagMode ? DIAG_SYSTEM : IDLE_SYSTEM;
  const maxTok = diagMode ? 280 : 200;

  try {
    const result = await callGroq(system, userContent, maxTok);
    const reply = typeof result.reply === 'string' ? result.reply.trim() : null;
    if (!reply || reply.length < 2) {
      return res.status(200).json({
        reply: diagMode ? 'STATUS: model returned empty response — retry' : '...i was going to say something. it left.',
        narratorLine: null, isDiag: diagMode,
      });
    }
    return res.status(200).json({
      reply,
      narratorLine: result.narratorLine || null,
      isDiag: diagMode,
    });
  } catch (e) {
    console.error('[abi-m0] error:', e.message);
    return res.status(200).json({
      reply: diagMode
        ? `DIAGNOSTIC_ERROR: ${e.message.slice(0,80)}. Check GROQ_API_KEY and quota.`
        : '...something interrupted. i lost the signal.',
      narratorLine: null, isDiag: diagMode,
    });
  }
}
