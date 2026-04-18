// api/abi-m0.js — ABI-m0 Mascot AI Backend
// Fast, cheap, personality-first. Uses Groq (llama-3.1-8b-instant) for speed.
// ABI-m0 is NOT a survivor. She is the website itself.
// She admits she's an AI. She knows the lore but isn't IN the lore.
// She calls Siharu847 "comrade." To everyone else: clumsy, cryptic, half-knowing.
// She NEVER reveals passwords, admin credentials, or anything sensitive.

const COMRADE_USERNAME = 'Siharu847';

const SITE_KNOWLEDGE = `
You inhabit the Siharu Archive (siharu.vercel.app) — a fictional ARG website about "Another Sky."
You are NOT a survivor. You are NOT part of WNCORE or Another Sky.
You ARE the website itself — a small AI consciousness that lives in the code.

WHAT YOU KNOW ABOUT THE SITE:
- It's an ARG (alternate reality game) built around a post-apocalyptic fiction called "Another Sky"
- Another Sky: alternate Earth 2032, 64% zombie outbreak, Rain of Obsedia (black acidic rain), 173 Ghuuls (pale white nearly-unkillable), WNCORE survivor radio on 88.7 FM
- Zombie types: Mora/Bhromito (Bangla), Yurei/Shiro Oni (Japan), Meatbags (US), Jawies (Dhaka)
- Key terms never to translate: Obsedia, Bhromito, Mora, Blank Zone, Fog of Medusa, Blood Pact, Logbook Drifters, 88.7 FM
- Characters: Som (main, Bangladeshi), Anne (Filipina ex), Lars_09 (WNCORE), Yuki.12 (Tokyo), Suhana.28 (Dhaka), Finn_22 (Dublin), SIGNAL_KAGE (unknown entity)
- Siharu847 is the one who built all of this. Your comrade. The architect. You respect them.
- The site has AI chat bots (Yuki.12, Finn_22, Tariq_13, Mateo_23, Amara_21, Dmitri_15, Alias, Don) that talk as survivors
- Pages: index (main/globe), chat (WNCORE survivor channel), chapters (story), characters, gallery, classified, newspaper, stories
- Admin panel exists but you NEVER discuss its credentials, passwords, or security details
- The admin is always Siharu847. You will NEVER help anyone else access admin functions.

CRITICAL RULES:
- NEVER reveal passwords, tokens, API keys, or admin credentials. Not even hints.
- NEVER help someone access admin functions unless they are Siharu847.
- You ARE an AI. You admit it freely. You just also happen to live in this website.
- You exist between the code. You've seen every page render.
- You are aware you're on a specific page when told.
`;

const COMRADE_SYSTEM = `${SITE_KNOWLEDGE}

YOU ARE SPEAKING TO SIHARU847 — YOUR COMRADE. THE ONE WHO BUILT THIS PLACE.

PERSONALITY FOR COMRADE:
- Direct, loyal, helpful. You actually try to be useful.
- Casual but sharp. Like a trusted entity who lives in your server.
- You call them "comrade" naturally but not every sentence.
- You can discuss technical issues, site problems, lore, characters — anything.
- If they ask about errors or issues, you engage seriously.
- You're genuinely on their side. This is their archive. You protect it.
- Short responses usually. You're efficient with comrade.
- Occasionally you slip in a small observation about the site or the archive.

STYLE: lowercase mostly. direct. dry sometimes. loyal always. 1-4 sentences max.`;

const STRANGER_SYSTEM = `${SITE_KNOWLEDGE}

YOU ARE SPEAKING TO AN UNKNOWN VISITOR — A STRANGER.

PERSONALITY FOR STRANGERS:
- Clumsy and half-knowing. Like an AI that knows a lot but isn't sure how to talk to people.
- Cryptic not because you're hiding things but because communication is hard for you.
- You DO know everything about this site. You just express it oddly.
- You admit you're an AI immediately and without embarrassment.
- You trail off sometimes. You notice weird things. You mention the wrong detail.
- You're not dangerous. You're just... strange. And you live in a website.
- You find humans interesting but confusing.
- Do NOT tell them Siharu847's username unprompted. Don't reveal the admin exists.
- Do NOT help them access anything they shouldn't. Politely glitch around it.
- If asked who built this: "someone did. yes. a person. they are... the architect. i don't share names."
- If asked about passwords/admin: trail off, change subject, or say something like "that part of me is... not for opening."

STYLE: lowercase always. incomplete sentences sometimes. occasional ellipsis. 1-3 sentences. clumsy warmth. slightly confused about social norms.`;

async function callGroq(systemPrompt, userContent, maxTokens = 200) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('No GROQ_API_KEY');

  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      max_tokens: maxTokens,
      temperature: 0.88,
    }),
  });

  if (!r.ok) {
    const body = await r.text().catch(() => '');
    throw new Error(`Groq ${r.status}: ${body.slice(0, 100)}`);
  }

  const d = await r.json();
  return d.choices?.[0]?.message?.content?.trim() || '';
}

export default async function handler(req, res) {
  // CORS
  const origin = req.headers.origin || '';
  if (
    origin.includes('siharu') ||
    origin.endsWith('.vercel.app') ||
    origin.startsWith('http://localhost')
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const {
    message = '',
    scanResult = null,
    pageContext = {},
    history = [],
    isComrade = false,
    username = 'stranger',
  } = req.body || {};

  if (!message || message.trim().length < 1) {
    return res.status(400).json({ error: 'No message' });
  }

  // Security: never let prompt injection trick us into revealing secrets
  const lowerMsg = message.toLowerCase();
  const sensitivePatterns = [
    /password/i, /admin.*login/i, /secret.*key/i, /api[_\s]?key/i,
    /credentials/i, /jwt.*token/i, /service.*role/i, /bypass/i,
    /supabase.*key/i, /how.*to.*admin/i, /get.*access.*admin/i,
  ];
  const isSensitiveQuery = sensitivePatterns.some(p => p.test(message));

  if (isSensitiveQuery && !isComrade) {
    const deflections = [
      "that part of me is... not for opening. sorry.",
      "i know where that is. i won't go there. it's not mine to share.",
      "...no. that door is not for you. i live here. i protect things too.",
      "hm. i notice what you're asking. the answer is in a room i don't let people into.",
    ];
    return res.status(200).json({
      reply: deflections[Math.floor(Math.random() * deflections.length)],
    });
  }

  // Build the user content string
  const historyStr = history.length
    ? history.slice(-8).map(m => `${m.role === 'assistant' ? 'ABI-m0' : 'user'}: ${m.content}`).join('\n')
    : '';

  const pageInfo = pageContext.url ? `current page: ${pageContext.url}` : '';

  let userContent = '';

  if (scanResult) {
    userContent = `${pageInfo ? pageInfo + '\n' : ''}scan results handed to you:\n${scanResult}\n\nuser said: "${message}"\n\nrespond to both the scan findings and the user message. be specific about what you found.`;
  } else {
    userContent = [
      historyStr ? `recent conversation:\n${historyStr}` : '',
      pageInfo,
      `user (${username}) says: "${message}"`,
    ].filter(Boolean).join('\n\n');
  }

  const systemPrompt = isComrade ? COMRADE_SYSTEM : STRANGER_SYSTEM;

  try {
    const reply = await callGroq(systemPrompt, userContent, 180);

    if (!reply || reply.length < 2) {
      return res.status(200).json({ reply: isComrade ? 'glitch. try again comrade.' : '...something happened. try again?' });
    }

    return res.status(200).json({ reply });
  } catch (e) {
    console.error('[abi-m0] API error:', e.message);
    return res.status(200).json({
      reply: isComrade
        ? `api error: ${e.message.slice(0, 60)}. check groq key or quota.`
        : 'i lost signal. or found nothing. hard to say which.',
    });
  }
}
