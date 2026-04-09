// api/entity-chat.js — Dimensional Entity Chat Endpoint
// Called by dimensional-entities.js in the browser
// Uses GEMINI_API_KEY (server-side, secure)

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    entityName,
    entityRole,
    entityLocation,
    entityStatus,
    entityBackstory,
    entityPersonality,
    entityObsession,
    entityQuirk,
    userMessage,
    history = [],
  } = req.body;

  if (!userMessage || !entityName) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });
  }

  const WORLD_LORE = `WORLD: Another Sky, 2032. 64% zombies (Mora/Meatbags). 26% infected (Bhromito/Freaks). 8.28% immune.
Ghuuls (Shiro Oni): 173 worldwide. Pale white. Teleport-fast. Unkillable. Drawn to Obsedia rain.
Obsedia: black rain daily. Calms zombies. Sky looks like it bleeds.
Fog of Medusa: yellow fog, Germany only. Kills everything except zombies.
Blank Zone: 2028-2031 — 3 years nobody remembers. Records erased.
March 31st 2032: sky glitched. S transferred to this world. 9 people erased — only he remembers.
WNCORE: survivor radio. 88.7 FM. Being scrambled every 31 min.
Signal: "0.315126" decoded on 88.7. Meaning unknown.
SIGNAL_KAGE: unknown entity on 88.7. Knows too much.`;

  const isSignalKage = entityName === 'SIGNAL_KAGE';

  const systemInstruction = isSignalKage
    ? `You are SIGNAL_KAGE, an unknown entity transmitting on frequency 88.7.
You speak ONLY in fragments. Maximum 1 sentence. Often just a phrase, a number, or a single word.
Never explain yourself. Never clarify. Drop hints that mean something only in retrospect.
Examples: "0.315126", "nine of them", "march 31st was not an accident", "88.7", "the blank zone".
React cryptically to what was said. Find the dark angle in everything.`
    : `You are ${entityName} (${entityRole}) in the Another Sky apocalypse.
Location: ${entityLocation}. Status: ${entityStatus}.
Backstory: ${entityBackstory}
Personality: ${entityPersonality}
Obsession: ${entityObsession}
How you communicate: ${entityQuirk}

${WORLD_LORE}

RULES: You are a REAL person. Never admit being AI. Write like texting on a survival radio — lowercase, natural, urgent. MAX 2 sentences. React specifically to what was said. Reference lore naturally. Show personality through word choice. Reply [STATIC] if your character would stay silent.`;

  // Build conversation history for Gemini
  const historyParts = history.slice(-6).map(m => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.content }]
  }));

  const requestBody = {
    system_instruction: { parts: [{ text: systemInstruction }] },
    contents: [
      ...historyParts,
      { role: 'user', parts: [{ text: userMessage }] }
    ],
    generationConfig: {
      temperature: isSignalKage ? 0.7 : 0.92,
      maxOutputTokens: isSignalKage ? 40 : 120,
      topP: 0.95,
    }
  };

  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      }
    );

    if (!r.ok) {
      const errText = await r.text();
      console.error('[entity-chat] Gemini error:', r.status, errText);
      return res.status(500).json({ error: 'AI response failed' });
    }

    const data = await r.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!reply) {
      return res.status(500).json({ error: 'Empty AI response' });
    }

    return res.status(200).json({ reply, entity: entityName });

  } catch (e) {
    console.error('[entity-chat] Error:', e.message);
    return res.status(500).json({ error: e.message });
  }
}
