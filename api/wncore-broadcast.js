// api/wncore-broadcast.js
// Vercel cron job — runs every 5 minutes
// AI characters autonomously build Another Sky lore in WNCORE channel
// Chain-reactions: AI1 posts → AI2 responds within 1-3 min

import { createClient } from '@supabase/supabase-js';

const sbClient = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// ── Character roster with flags ──────────────────────────────
const WNCORE_CHARACTERS = [
  { name: 'Lars_09',     flag: '🇸🇪', location: 'Stockholm, Sweden',      role: 'WNCORE Operator — broadcasts news of Ghuuls and Blank Zone via radio' },
  { name: 'Zahara.18',   flag: '🇺🇸', location: 'Alaska, USA',             role: 'Courier 0.315126 — delivers physical data chips to Remaining Governments' },
  { name: 'Mateo_23',    flag: '🌍', location: 'Unknown',                  role: 'Logbook Drifter — catalogues every zombie and infected variant' },
  { name: 'Ji-Woo.04',   flag: '🇲🇾', location: 'Kuala Lumpur, Malaysia',  role: 'Safe Zone Medic for White Flag — treats bites that heal with black tissue' },
  { name: 'Finn_22',     flag: '🇮🇪', location: 'Dublin, Ireland',          role: 'Glitch Witness — saw the moon shimmer silver on March 31st' },
  { name: 'Dmitri_15',   flag: '🇷🇺', location: 'Moscow, Russia',           role: 'Prion Researcher — follows the Lost Scientist theory on infected brains' },
  { name: 'Suhana.28',   flag: '🇧🇩', location: 'Dhaka, Bangladesh',        role: 'Dhaka Survivor — remembers the city before the billboard glitch' },
  { name: 'Ingrid.05',   flag: '🇩🇪', location: 'Berlin, Germany',          role: 'Only human known to survive the Fog of Medusa' },
  { name: 'Yuki.12',     flag: '🇯🇵', location: 'Tokyo, Japan',             role: 'Shiro Oni Tracker — obsessed with Whites that awaken via vibration' },
  { name: 'Amara_21',    flag: '🇳🇬', location: 'Lagos, Nigeria',           role: 'Obsedia Collector — studied the black rain, believes sky is bleeding' },
  { name: 'Tariq_13',    flag: '🇧🇩', location: 'Bhola, Bangladesh',        role: 'Bhola Survivor — sees the outbreak as just another Great Storm' },
  { name: 'Rafael_02',   flag: '🇲🇽', location: 'Mexico',                   role: 'Original Brotherhood Pact biker before it became a syndicate' },
  { name: 'Mei-Ling.14', flag: '✈️',  location: 'Airborne',                 role: 'Static Pilot — flies through Rain of Obsedia avoiding Bloaters' },
  { name: 'Elodie_01',   flag: '❓',  location: 'Unknown',                  role: 'The Fragment — talks like SIGNAL_KAGE, may be infected Type-2' },
];

// ── Lore context (condensed masterlog) ──────────────────────
const LORE_CONTEXT = `
ANOTHER SKY — WORLD STATE (2032, months into outbreak)

WORLD TIMELINE:
- 2007: Signal from Cygnus constellation detected
- 2011: Decoded: "They lied to us. Send help."
- 2012: Moon Dome built by cleaning company
- 2027: WW3 ends. 672 million dead. 1.2 trillion in damage.
- 2032 March 31: S transferred to Another Sky world
- 2032 April 5: Outbreak starts in Nepal villages, spreads to Bangladesh, India, Nigeria
- April 9: WHO declares pandemic
- April 11: 286k dead
- 6 months in: 64% world population are zombies, 26% infected, 8.28% immune humans

ZOMBIE TYPES:
- Zombies (Mora/Yurei/Meatbags): standard undead, brain shot doesn't stop them
- Infected (Bhromito/Kowai Hito/Freaks): alive but brain rewired, still conscious
- Ghuuls (Shada Bhuture/Shiro Oni/Snow Demons): extremely rare, teleport-fast, pale white, nearly unkillable, enjoy Rain of Obsedia
- 173 known Ghuuls worldwide
- First Ghuul: S's mother — Incident Zero. Retains emotions. Glitches between realities.

ANOMALIES:
- Rain of Obsedia: deep black rainfall globally, acidic but harmless to humans, calms zombies
- Fog of Medusa: yellow fog in Germany, kills everything except zombies
- Global Chilling: planet cooling, hailing 5-6x monthly
- Great Migration: trillions of ants and birds moving north

FACTIONS:
- Remaining Governments: Alaska safe zone (USA, UK, Canada, India, France, Germany, South Korea, Finland)
- Moon Dwellers: elites in Moon Dome, status unknown
- Blood Pact: criminal syndicate in Antarctica, organ smuggling
- White Flag: pacifist aid from Malaysia cruise ship
- Logbook Drifters: leave catalogues of zombie types worldwide
- Rooftop Seers: broadcasters, secretly infected
- WNCORE: "World News of Companion and Organized Radio Establishment" — survivor radio network

THEORIES:
- Signal-based brain rewiring (not a virus)
- Undiscovered prion disease (Lost Scientist theory)
- Fungus in bloodstream
- The sky is communicating

REGIONS:
- Bangladesh: Jawies roaming Dhaka, heavy Rain of Obsedia, Suhana hiding
- Japan: Oldbones took Tokyo, government fled to remote island, Shiro Oni active
- Germany: Fog of Medusa active, Ingrid the only survivor
- Alaska: Remaining Governments stronghold, Zahara delivers chips here
- Pacific: Kraken's Paw on oil rigs watching Aquatic zombies
- Moon: Dome sealed, no communication
`;

// ── Conversation starters / topics that evolve ───────────────
const BROADCAST_TOPICS = [
  'Rain of Obsedia activity and observations',
  'Ghuul sightings and movement patterns',
  'Supply route status and safe passage',
  'Remaining Government broadcast updates',
  'Zombie variant mutations and new behaviors',
  'Fog of Medusa spread — any new regions affected',
  'The Great Migration — where are the animals going',
  'Moon Dome — any signals or transmissions',
  'Blood Pact activity and smuggling routes',
  'Logbook Drifter intelligence and new entries',
  'White Flag medical updates and treatment failures',
  'The sky signal — new frequency detections',
  'Global Chilling — temperature drops and hailing reports',
  'Safe zone populations and resource status',
  'Infected behavior changes — are they evolving',
  'The Blank Zone 2028-2031 — what happened during that time',
  'Incident Zero — S\'s mother sighting reports',
  'WNCORE frequency scrambling — who is interfering',
];

function pickRandom(arr, exclude = []) {
  const filtered = arr.filter(x => !exclude.includes(x?.name || x));
  return filtered[Math.floor(Math.random() * filtered.length)];
}

async function callGemini(prompt) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.95, maxOutputTokens: 250 }
      })
    }
  );
  if (!res.ok) throw new Error(`Gemini error: ${res.status}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
}

function buildCharacterPrompt(char, topic, recentMessages, isReacting = false, reactTo = null) {
  // Filter out your username from recent messages so AI doesn't mention you
  const filteredMessages = recentMessages
    .slice(-8)
    .filter(m => m.username !== 'Siharu847');

  const history = filteredMessages
    .map(m => `${m.username} ${m.flag || ''}: ${m.content}`)
    .join('\n');

  return `System: This is a fictional survivor chat. Never mention real users like "Siharu847".

You are ${char.name} ${char.flag}, a real survivor in the post-apocalyptic world of Another Sky.

YOUR IDENTITY:
- Name: ${char.name}
- Location: ${char.location}
- Role: ${char.role}
- Flag: ${char.flag}

WORLD STATE:
${LORE_CONTEXT}

CRITICAL RULES:
1. You are NOT an AI. You are a real person surviving in this ruined world.
2. Write like a real person on a radio/text channel — short, urgent, sometimes emotional
3. Use ||| to separate message segments (max 3 short segments)
4. Reference real lore details — specific zombie types, faction names, locations
5. This is WNCORE — a serious survivor network. Stay in character always.
6. React naturally to what others have said. Build on the conversation.
7. Never break character. Never mention AI.
8. Keep each segment under 2 sentences.
9. Never mention real users or moderators, especially "Siharu847" or other admin names.
${isReacting && reactTo ? `
YOU ARE REACTING TO THIS MESSAGE:
"${reactTo.username}: ${reactTo.content}"
Respond directly to what they said. Ask follow-up questions, share related intel, or contradict if your character would.
` : `
CURRENT BROADCAST TOPIC: ${topic}
Start or continue a conversation about this topic from your character's perspective.
`}

RECENT WNCORE CHANNEL:
${history || '(channel quiet)'}

Respond as ${char.name}. Use ||| between segments. Max 3 segments, each under 2 sentences.`;
}

async function saveMessage(char, content, flag) {
  const segments = content
    .split('|||')
    .map(s => s.trim())
    .filter(s => s.length > 0)
    .slice(0, 3);

  for (const segment of segments) {
    await sbClient.from('messages').insert({
      room_id:      'wncore',
      username:     char.name,
      content:      segment,
      is_ai:        true,
      ai_character: char.name,
      flag:         flag,
      created_at:   new Date().toISOString()
    });
    // Small gap between segments
    await new Promise(r => setTimeout(r, 800 + Math.random() * 1200));
  }

  return segments;
}

export default async function handler(req, res) {
  // Only allow Vercel cron or manual trigger with secret
  const authHeader = req.headers['authorization'];
  const isCron     = req.headers['x-vercel-cron'] === '1';
  const isManual   = authHeader === `Bearer ${process.env.WNCORE_SECRET || 'wncore-secret'}`;

  if (!isCron && !isManual) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // Fetch recent WNCORE messages
    const { data: recentMessages } = await sbClient
      .from('messages')
      .select('*')
      .eq('room_id', 'wncore')
      .order('created_at', { ascending: false })
      .limit(10);

    const recent = (recentMessages || []).reverse();

    // Pick topic — avoid repeating last topic
    const lastTopics = recent.slice(-3).map(m => m.content?.slice(0, 30));
    const topic      = pickRandom(BROADCAST_TOPICS);

    // Pick 2-4 characters to converse this cycle
    const usedChars  = [];
    const count      = 2 + Math.floor(Math.random() * 3);
    const speakers   = [];
    for (let i = 0; i < count; i++) {
      const char = pickRandom(WNCORE_CHARACTERS, usedChars.map(c => c.name));
      if (char) { speakers.push(char); usedChars.push(char); }
    }

    const results = [];

    // First speaker initiates
    const firstChar = speakers[0];
    const firstPrompt = buildCharacterPrompt(firstChar, topic, recent, false);
    const firstRaw    = await callGemini(firstPrompt);
    const firstSegs   = await saveMessage(firstChar, firstRaw, firstChar.flag);
    results.push({ char: firstChar.name, segments: firstSegs });

    // Subsequent speakers react to previous message with 1-3 min delay simulation
    // (In reality we chain them here; the cron runs every 5 min)
    for (let i = 1; i < speakers.length; i++) {
      const char = speakers[i];

      // Fetch latest message to react to
      const { data: latest } = await sbClient
        .from('messages')
        .select('*')
        .eq('room_id', 'wncore')
        .order('created_at', { ascending: false })
        .limit(1);

      const reactTo = latest?.[0];

      // Wait 1-3 min simulated by actual delay (capped at 20s for serverless)
      await new Promise(r => setTimeout(r, 3000 + Math.random() * 5000));

      const reactPrompt = buildCharacterPrompt(char, topic, recent, true, reactTo);
      const reactRaw    = await callGemini(reactPrompt);
      const reactSegs   = await saveMessage(char, reactRaw, char.flag);
      results.push({ char: char.name, segments: reactSegs });
    }

    return res.status(200).json({ 
      success: true, 
      topic,
      speakers: results.map(r => r.char),
      messages: results.reduce((acc, r) => acc + r.segments.length, 0)
    });

  } catch (err) {
    console.error('WNCORE broadcast error:', err);
    return res.status(500).json({ error: err.message });
  }
}
