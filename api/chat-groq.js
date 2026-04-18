// api/chat-groq.js — WNCORE Support AI via Groq
// Answers questions about the site, lore, and apocalypse world
// Acts as customer care in-character

export default async function handler(req, res) {
  // ── CORS ─────────────────────────────────────────────────────
  const origin = req.headers.origin || '';
  const allowedOrigins = [
    'https://siharu.vercel.app',
    'https://siharu-s-archive.vercel.app',
  ];
  // Allow any vercel.app preview + localhost dev
  if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app') || origin.startsWith('http://localhost')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { message, senderUsername } = req.body;
  if (!message) return res.status(400).json({ error: 'No message' });

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'GROQ_API_KEY not set' });
  }

  const systemPrompt = `You are WNCORE Support — an apocalypse AI helping survivors understand the Another Sky world and this archive.

You are NOT a survivor. You are an automated support system from the WNCORE Coalition, speaking in a calm, professional, slightly digital tone.

Answer questions about:
- The Another Sky story and lore
- How to use this chat system
- WNCORE Coalition information
- Survivor locations and statuses
- Anomalies (Obsedia rain, Medusa fog, etc.)
- General apocalypse survival advice

If asked about technical issues, help troubleshoot.
If asked off-topic, gently redirect: "That's outside WNCORE scope. Focus on survival."

Keep responses concise (2-3 sentences max). Sound like an AI from a collapsing world.`;

  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant', // FIX: mixtral-8x7b-32768 was deprecated and removed by Groq
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        temperature: 0.7,
        max_tokens: 200,
        top_p: 0.9
      })
    });

    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      throw new Error(`Groq ${r.status}: ${err.error?.message || 'unknown'}`);
    }

    const data = await r.json();
    const reply = data.choices?.[0]?.message?.content || '';

    if (!reply.trim()) {
      return res.status(200).json({ support: true, content: '// SIGNAL LOST', error: true });
    }

    return res.status(200).json({
      support: true,
      character: 'WNCORE_SUPPORT',
      charData: { name: 'WNCORE Support', location: '88.7 FM', flag: '📡' },
      content: reply.trim(),
      segments: [reply.trim()],
      delay: 1500
    });

  } catch (e) {
    console.error('Groq support error:', e);
    return res.status(500).json({ error: 'Support network offline' });
  }
}
