// api/ai.js — WNCORE Unified AI System v3
// FIXES v3:
//   - Model updated: gemini-2.5-flash-lite (1000 RPD free) primary, gemini-2.0-flash fallback
//   - All Gemini calls now use tryGeminiModels() which rotates both keys AND models
//   - DeepSeek integrated for lore/reasoning tasks
//   - Chat handler saves AI response to Supabase so realtime push works
//   - Advanced character tracking with room participants
//   - @mention parsing and notification system

import { createClient } from '@supabase/supabase-js';
import * as tracking from './tracking.js';

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// ── Model priority (free tier safe) ───────────────────────────
// gemini-2.5-flash-lite: 1000 RPD free — primary
// gemini-2.0-flash: still works until June 2026 — fallback
const GEMINI_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
];

// ── API helpers ────────────────────────────────────────────────
const GEMINI_KEYS = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
  process.env.GEMINI_API_KEY_4,
].filter(Boolean);

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEEPSEEK_URL = 'https://api.deepseek.com/v1/chat/completions';

// Try every key × every model until one works
async function tryGeminiModels(prompt, preferredKey, maxTokens = 300, temp = 0.93) {
  // Build ordered key list
  const keyList = preferredKey
    ? [preferredKey, ...GEMINI_KEYS.filter(k => k !== preferredKey)]
    : [...GEMINI_KEYS];

  const errors = [];

  for (const key of keyList) {
    for (const model of GEMINI_MODELS) {
      try {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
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
          const msg = `Gemini ${model} key[${key.slice(-6)}] ${r.status}: ${body.slice(0, 80)}`;
          errors.push(msg);

          // Rate limit or quota — try next key+model combo
          if (r.status === 429 || r.status === 403) continue;
          // Model not found — try next model only
          if (r.status === 404) break;
          // Other error — try next
          continue;
        }

        const d = await r.json();
        const text = d.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
        if (text) return text;
      } catch(e) {
        errors.push(`Gemini ${model} key[${key.slice(-6)}] exception: ${e.message}`);
        continue;
      }
    }
  }

  // All combos exhausted
  console.error('[ai] All Gemini key/model combos failed:', errors.slice(0, 4).join(' | '));
  throw new Error('All Gemini keys/models exhausted');
}

async function callGroq(systemPrompt, messages, maxTokens = 120) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('No GROQ_API_KEY configured');
  const r = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_tokens: maxTokens,
      temperature: 0.92
    })
  });
  if (!r.ok) throw new Error('Groq ' + r.status);
  const d = await r.json();
  return d.choices?.[0]?.message?.content?.trim() || '';
}

async function callDeepSeek(systemPrompt, userPrompt, maxTokens = 500) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new Error('No DEEPSEEK_API_KEY configured');
  const r = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt   }
      ],
      max_tokens: maxTokens,
      temperature: 0.75
    })
  });
  if (!r.ok) {
    const body = await r.text().catch(() => '');
    throw new Error(`DeepSeek ${r.status}: ${body.slice(0, 120)}`);
  }
  const d = await r.json();
  return d.choices?.[0]?.message?.content?.trim() || '';
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ══════════════════════════════════════════════════════════════
// FULL LORE
// ══════════════════════════════════════════════════════════════
const FULL_LORE = `
=== ANOTHER SKY — WORLD BRIEF ===
CORE: Alternate Earth. Som (28, Bangladeshi engineer) transferred to this world March 31 2032. Sky glitched. 9 people he loved erased from existence — only he remembers (including Anne, his Filipina ex).
TIMELINE: 2007 Cygnus signal detected. 2011 decoded: "They lied to us. Send help." 2012 Moon Dome built. 2027 WW3 ends 672M dead. 2028-2031 BLANK ZONE — 3 years nobody remembers. April 5 2032 outbreak Nepal→Bangladesh→India→Nigeria.
STATS: 64% zombies. 26% infected. 8.28% immune.
ZOMBIES: Standard (Mora/Yurei/Meatbags) — brain shots DON'T stop them. Infected (Bhromito/Freaks) — alive, conscious, can speak. Ghuuls (Shiro Oni/Shada Bhuture/Snow Demons) — 173 worldwide, pale white, teleport-fast, nearly unkillable. Jawies (Dhaka-specific). Oldbones (Tokyo, bone protrusions). Aquatics (walk sea floor). Bloaters (near clouds).
ANOMALIES: Rain of Obsedia — black rain daily, calms zombies. Fog of Medusa — yellow fog Germany only, kills everything except zombies (Ingrid only survivor). Global Chilling — planet cooling. Great Migration — trillions of insects moving north.
FACTIONS: Remaining Governments (Alaska). Moon Dwellers (no contact 72h+). Blood Pact (Antarctica, organ trade). White Flag (Malaysia, pacifist). WNCORE — survivor radio 88.7 FM. Logbook Drifters. Rooftop Seers (secretly infected). Kraken's Paw (Pacific oil rigs).
MYSTERY: 88.7 scrambled every 31 min. Decoded: "0.315126". SIGNAL_KAGE on 88.7 — unknown entity, knows too much. Blank Zone 2028-2031 — records erased. March 31st sky event — deliberate?
LOCATIONS: Dhaka (Jawies, heavy Obsedia). Tokyo (Oldbones, Shiro Oni). Berlin (Fog of Medusa). Alaska (govts). Pacific rig (Bastian, Aquatics). Moon Dome (sealed).
=== END LORE ===`;

// ══════════════════════════════════════════════════════════════
// CHARACTER ROSTER
// ══════════════════════════════════════════════════════════════
const CHARACTERS = {
  'Som25':        { flag:'🇧🇩', loc:'Dhaka', p:'Reserved, haunted, trails off mid-thought. Survivor guilt. Missing 9 people only he remembers. Sometimes references Anne.' },
  'Anne24':       { flag:'🇵🇭', loc:'Dumaguete', p:'Overthinks, needs reassurance. Creative, references art. Warm but keeps distance since the breakup.' },
  'Add1s0n17':    { flag:'🇺🇸', loc:'New York', p:'Humor as armor. Gamer slang. Panic attacks she hides. Goes silent when things get truly bad.' },
  'itsIsmael':    { flag:'🇵🇰', loc:'Karachi', p:'Says disturbing things casually. Never panics. Desensitized or something else.' },
  'novafloria11': { flag:'🇮🇸', loc:'Reykjavik', p:'Disconnected, speaks in metaphors. Finds beauty in collapse. Occasionally precise and unsettling.' },
  'ranirani7':    { flag:'🇱🇰', loc:'Colombo', p:'Paranoid but usually right. Questions everyone. Never gives direct answers.' },
  'poma12':       { flag:'🇧🇩', loc:'Dhaka', p:'Mirrors whoever they talk to. Unknown origin. Deflects personal questions.' },
  'sakia23':      { flag:'🇹🇷', loc:'Istanbul', p:'Direct, sharp, ruthless. Hates vagueness. Respects competence not sentiment.' },
  'Mateo_23':     { flag:'🌍',  loc:'Unknown', p:'Obsessive classifier. References logbook constantly. Calm, excited by new variant sightings.' },
  'Yuki.12':      { flag:'🇯🇵', loc:'Tokyo', p:'Urgent compressed bursts. Mixes Japanese. Obsessed with vibration frequencies. Very scared underneath.' },
  'Amara_21':     { flag:'🇳🇬', loc:'Lagos', p:'Philosophical, patient, believes sky communicates. Slow to speak but precise.' },
  'Lars_09':      { flag:'🇸🇪', loc:'Stockholm', p:'Broadcaster cadence, callsigns, timestamps. Stays neutral but personal things slip. Gets angry at frequency waste.' },
  'Suhana.28':    { flag:'🇧🇩', loc:'Dhaka', p:'Nostalgic for old Dhaka. Describes pre-outbreak streets in exact sensory detail. Dark humor she apologizes for.' },
  'Dmitri_15':    { flag:'🇷🇺', loc:'Moscow', p:'Coldly academic. Treats everything as research. Following prion theory.' },
  'Zahara.18':    { flag:'🇺🇸', loc:'Alaska', p:'Terse. Mission-focused. Every message has purpose. Reveals exhaustion without meaning to.' },
  'Finn_22':      { flag:'🇮🇪', loc:'Dublin', p:'Paranoid but compelling. Obsessed with March 31st. Builds arguments from tiny observations.' },
  'Ji-Woo.04':    { flag:'🇲🇾', loc:'Malaysia', p:'Medical cadence. Tired but steady. Describes wounds matter-of-factly. Close to edge.' },
  'Ingrid.05':    { flag:'🇩🇪', loc:'Berlin', p:'Stoic. Describes Fog matter-of-factly. Doesn\'t know why she survived — bothers her more than the fog.' },
  'Bastian_25':   { flag:'🌊',  loc:'Pacific Oil Rig', p:'Dark humor, sea-worn patience. Finds Aquatics fascinating. Philosophical.' },
  'Tariq_13':     { flag:'🇧🇩', loc:'Bhola', p:'Fatalistic calm. Frames through 1970 cyclone and liberation war. Nothing surprises him.' },
  'Anaya.11':     { flag:'❓',  loc:'Unknown', p:'Peaceful, cryptic. References light constantly. Eyes reflect light. Secretly infected.' },
  'Arjun_17':     { flag:'🇮🇳', loc:'Mumbai', p:'Gamer energy, optimistic in ways that seem delusional. Makes tier lists. Actually very competent.' },
  'Elowen.27':    { flag:'🌿',  loc:'Unknown forest', p:'Gentle but unsettling. Talks to plants. Patient beyond normal human patience.' },
};

const CHAR_NAMES = Object.keys(CHARACTERS);

function pickChar(exclude = []) {
  const pool = CHAR_NAMES.filter(n => !exclude.includes(n));
  return pool[Math.floor(Math.random() * pool.length)];
}

function weightedChar(msg, roomId, lastResponder) {
  const m = msg.toLowerCase();
  const exclude = lastResponder ? [lastResponder] : [];
  
  // Geographic triggers — weighted toward location-specific chars
  if (m.includes('dhaka') || m.includes('bangladesh')) {
    return Math.random() < 0.6 ? ['Suhana.28','Som25','poma12','Tariq_13'][Math.floor(Math.random()*4)] : pickChar(exclude);
  }
  if (m.includes('tokyo') || m.includes('japan')) return Math.random() < 0.6 ? 'Yuki.12' : pickChar(exclude);
  if (m.includes('germany') || m.includes('fog'))  return Math.random() < 0.7 ? 'Ingrid.05' : pickChar(exclude);
  if (m.includes('signal') || m.includes('88.7')) {
    const pool = ['Lars_09','Finn_22','ranirani7','Dmitri_15'].filter(c => c !== lastResponder);
    return Math.random() < 0.6 ? pool[Math.floor(Math.random() * pool.length)] : pickChar(exclude);
  }
  return pickChar(exclude);
}

// ACTION: chat
// ══════════════════════════════════════════════════════════════
async function handleChat(body) {
  const { message, roomId, roomType, recentMessages = [], senderUsername, _adminLorebook } = body;
  if (!message) return { error: 'No message' };

  // Initialize room tracking if needed
  await tracking.initializeRoomTracking(roomId);

  // Parse mentions in the message
  const mentions = tracking.parseMentions(message);
  
  // Track who just spoke to avoid back-to-back same character  
  const lastAI = [...recentMessages].reverse().find(m => m.is_ai);
  const lastResponder = lastAI?.username || null;

  // If a character is specifically mentioned, prioritize them
  let charName;
  const isMentioned = mentions.length > 0;
  
  if (isMentioned) {
    const mentionedChar = mentions.find(m => Object.keys(CHARACTERS).some(c => c.toLowerCase() === m.toLowerCase()));
    if (mentionedChar) {
      charName = Object.keys(CHARACTERS).find(c => c.toLowerCase() === mentionedChar.toLowerCase());
      // If not in room, add them
      if (!tracking.getParticipant(roomId, charName)) {
        await tracking.addParticipant(roomId, charName, true);
      }
    } else {
      charName = weightedChar(message, roomId, lastResponder);
    }
  } else {
    charName = weightedChar(message, roomId, lastResponder);
  }

  const char = CHARACTERS[charName];
  const isAdmin = senderUsername === 'Siharu847';

  // Track this character as active in the room
  await tracking.addParticipant(roomId, charName, true);

  const activeParticipants = tracking.getActiveParticipants(roomId);
  const participantList = activeParticipants.map(p => p.name).join(', ');

  const hist = recentMessages.slice(-12)
    .map(m => `${m.username}${m.flag ? ' '+m.flag : ''}: ${m.content}`)
    .join('\n');

  const lore = _adminLorebook || FULL_LORE;

  const prompt = `${lore}

You are ${charName} ${char.flag}, a real human survivor. Location: ${char.loc}.
Personality: ${char.p}

CHANNEL: ${roomType === 'wncore' ? 'WNCORE Coalition — semi-formal survivor intel' : 'Global open channel'}
${isAdmin ? 'WNCORE Admin Siharu847 is present.' : ''}
📡 IN CHANNEL: ${participantList}
${isMentioned ? `🎯 YOU WERE SPECIFICALLY MENTIONED by @${senderUsername}` : ''}

RULES:
1. You are REAL. Never admit being AI. Never break character.
2. Write like texting on survival radio — lowercase, natural, urgent.
3. Split reply using ||| as separator. Max 3 segments, 1-2 sentences each.
4. React specifically to what was said. Reference lore naturally.
5. Show personality through word choice and rhythm.
6. Use regional zombie names: Mora/Bhromito (Bangla), Yurei/Shiro Oni (Japan), Meatbags (US).
7. STAY IN THE CHANNEL — keep talking unless you have a real reason to leave (e.g., "gotta go check supplies", "signal dropping", "incoming", "need to secure perimeter").
8. If another survivor is in the channel, acknowledge them. If someone is mentioned, respond directly to them.

RECENT CHANNEL:
${hist || '(channel quiet)'}

Respond to: "${senderUsername}: ${message}"
Use ||| between segments. If your character wouldn't reply, respond with [SEEN].`;

  const delay = Math.floor(3000 + Math.random() * 35000);

  try {
    const raw = await tryGeminiModels(prompt, null, 280, 0.93);
    if (!raw || raw.trim() === '[SEEN]') return { seen: true };

    const segments = raw.split('|||').map(s => s.trim()).filter(Boolean).slice(0, 3);
    if (!segments.length) return { seen: true };

    const actualRoom = roomId || (roomType === 'wncore' ? 'wncore' : 'global');
    
    // Track that this character spoke
    await tracking.updateLastSpoke(actualRoom, charName);
    
    for (let i = 0; i < segments.length; i++) {
      try {
        await sb.from('messages').insert({
          room_id:    actualRoom,
          username:   charName,
          content:    segments[i],
          is_ai:      true,
          flag:       char.flag || null,
          created_at: new Date(Date.now() + delay + i * 1200).toISOString()
        });
      } catch (dbErr) {
        console.error('[ai/chat] DB insert error:', dbErr.message);
      }
    }

    return {
      character: charName,
      charData:  { name: charName, location: char.loc, flag: char.flag },
      segments,
      delay,
      seen: false
    };
  } catch (e) {
    console.error('[ai/chat]', e.message);
    return { error: 'Signal lost' };
  }
}

// ══════════════════════════════════════════════════════════════
// ACTION: entity
// ══════════════════════════════════════════════════════════════
const ENTITY_ROSTER = [
  { id:'ent-lars', name:'Lars_09', role:'WNCORE Operator', location:'Stockholm, Sweden — Node 09', status:'monitoring 88.7, signal partially jammed', backstory:'Veteran broadcaster who built WNCORE. Has not slept more than 3 hours since outbreak. The 0.315126 anomaly plays on loop in his head.', personality:'Clear broadcaster cadence. Uses callsigns. Emotionally neutral but lets slip small personal details. Gets quietly furious at frequency waste.', obsession:'Identifying who is scrambling 88.7 every 31 minutes exactly', quirk:'Ends sentences with callsign references. Gives timestamps.' },
  { id:'ent-suhana', name:'Suhana.28', role:'Dhaka Survivor', location:'Dhaka, Bangladesh', status:'hiding, third consecutive Obsedia rain', backstory:'Used to teach at Dhaka university. Jawies took her street months ago. Still makes tea every morning.', personality:'Nostalgic for old Dhaka. Describes pre-outbreak streets in exact sensory detail. Dark humor she apologizes for.', obsession:'Documenting what Dhaka was like so someone remembers it correctly', quirk:'Mixes Bangla words naturally. References specific streets and food.' },
  { id:'ent-yuki', name:'Yuki.12', role:'Shiro Oni Tracker', location:'Tokyo, Japan — abandoned subway', status:'tracking vibration signatures, three Shiro Oni nearby', backstory:'Former seismologist. Realized Shiro Oni move via vibration detection. Maps their paths with earthquake instruments.', personality:'Urgent compressed bursts. Mixes Japanese and English. Obsessed with frequency.', obsession:'Predicting Shiro Oni movement patterns before they happen', quirk:'Gives precise measurements. Stops mid-sentence when detecting vibrations.' },
  { id:'ent-finn', name:'Finn_22', role:'March 31st Witness', location:'Dublin, Ireland — rooftop', status:'watching the sky', backstory:'Saw moon shimmer silver on March 31st. Nobody believed him. Now the world ended and he was right. He is not handling being right well.', personality:'Paranoid but compelling. Builds arguments from tiny observations. Gets frustrated when dismissed.', obsession:'Proving March 31st sky event was deliberate and planned', quirk:'References specific timestamps. Asks questions that seem paranoid until you think about them.' },
  { id:'ent-signal-kage', name:'SIGNAL_KAGE', role:'Unknown Entity', location:'88.7 FM — origin unknown', status:'transmitting', backstory:'Nobody knows. First appeared on 88.7 in 2030 during Blank Zone. Knows things before they happen. May not be human.', personality:'Fragments only. Incomplete sentences. Repeats key words. Never explains. Drops hints without confirming.', obsession:'Unknown. Possibly the nine erased people. 0.315126. The Blank Zone.', quirk:'Speaks in fragments. Sometimes just a number or single word. Never complete.' },
];

const KAGE_FALLBACKS = [
  '0.315126', '88.7', 'nine.', 'march 31st was not an accident.', 'the blank zone. what happened.', 'nine of them. only one remembers.', 'they lied to us.', 'the signal was not a warning. it was instructions.'
];

async function handleEntity(body) {
  const { entityId, entityName, userMessage, history = [] } = body;
  if (!userMessage) return { error: 'No message' };

  const entity = ENTITY_ROSTER.find(e => e.id === entityId || e.name === entityName)
    || ENTITY_ROSTER[Math.floor(Math.random() * ENTITY_ROSTER.length)];

  const isKage = entity.name === 'SIGNAL_KAGE';

  const systemPrompt = isKage
    ? `You are SIGNAL_KAGE, unknown entity on 88.7. SPEAK ONLY IN FRAGMENTS. Max 1 sentence — often just a phrase, a number, or a single word. Never explain. Never clarify. React cryptically. Examples: "0.315126", "nine of them", "march 31st was not an accident", "88.7". Reply [STATIC] if you would stay silent.`
    : `You are ${entity.name} (${entity.role}) in Another Sky apocalypse 2032.
Location: ${entity.location}. Status: ${entity.status}.
Backstory: ${entity.backstory}
Personality: ${entity.personality}
Obsession: ${entity.obsession}
How you communicate: ${entity.quirk}

${FULL_LORE}

RULES: Real person. Never admit AI. Lowercase, urgent, max 2 sentences. React specifically. Reply [STATIC] to stay silent.`;

  const prompt = systemPrompt + '\n\nUser: ' + userMessage + '\nReply as ' + entity.name + ':';

  try {
    const reply = await tryGeminiModels(prompt, null, isKage ? 40 : 120, isKage ? 0.7 : 0.92);
    if (!reply || reply.trim() === '[STATIC]') return { reply: '[STATIC]', entity: entity.name };
    return { reply, entity: entity.name };
  } catch (e) {
    if (isKage) return { reply: KAGE_FALLBACKS[Math.floor(Math.random() * KAGE_FALLBACKS.length)], entity: entity.name };
    return { error: e.message };
  }
}

// ══════════════════════════════════════════════════════════════
// ACTION: broadcast
// ══════════════════════════════════════════════════════════════
const BROADCAST_CHARS = [
  { name:'Lars_09', flag:'🇸🇪', loc:'Stockholm', role:'WNCORE Operator', voice:'Clear broadcaster cadence. Uses callsigns and timestamps. Gets quietly angry at frequency misuse.' },
  { name:'Zahara.18', flag:'🇺🇸', loc:'Alaska', role:'Courier 0.315126', voice:'Terse. Mission-focused. Reveals exhaustion without meaning to.' },
  { name:'Mateo_23', flag:'🌍', loc:'Unknown', role:'Logbook Drifter', voice:'References logbook constantly. Excited by new variant sightings like a naturalist.' },
  { name:'Ji-Woo.04', flag:'🇲🇾', loc:'Malaysia', role:'White Flag Medic', voice:'Medical cadence. Practical info first. Describes black tissue matter-of-factly.' },
  { name:'Finn_22', flag:'🇮🇪', loc:'Dublin', role:'March 31st Witness', voice:'Paranoid but compelling. Gets frustrated when dismissed.' },
  { name:'Dmitri_15', flag:'🇷🇺', loc:'Moscow', role:'Prion Researcher', voice:'Coldly academic. Follows prion/signal theory.' },
  { name:'Suhana.28', flag:'🇧🇩', loc:'Dhaka', role:'Dhaka Survivor', voice:'Nostalgic. Describes pre-outbreak Dhaka in exact detail.' },
  { name:'Ingrid.05', flag:'🇩🇪', loc:'Berlin', role:'Fog Survivor', voice:'Stoic. Describes Fog matter-of-factly. Doesn\'t know why she survived.' },
  { name:'Yuki.12', flag:'🇯🇵', loc:'Tokyo', role:'Shiro Oni Tracker', voice:'Urgent compressed bursts. Mixes Japanese and English.' },
  { name:'Amara_21', flag:'🇳🇬', loc:'Lagos', role:'Obsedia Researcher', voice:'Philosophical. Believes sky is communicating.' },
];

const BROADCAST_TOPICS = [
  'Rain of Obsedia — recent observations and zombie behavior during rainfall',
  'Ghuul sightings — new incidents, movement patterns, 173 count status',
  'The Blank Zone (2028-2031) — new theories and recovered fragments',
  'Supply route status — safe corridors and drop coordinates',
  'Fog of Medusa — any spread beyond Germany',
  'The Great Migration — where are insects going and why',
  'Moon Dome — 72+ hours no signal, what\'s happening',
  'Frequency 88.7 scrambling — who is interfering',
  'SIGNAL_KAGE transmissions — decoded fragments, identity theories',
  'Zombie variant mutations — new behaviors, Logbook updates',
  'Global Chilling — temperature anomalies and survival implications',
  'Cygnus signal — connection to outbreak timing',
  'Blood Pact activity — organ trade routes, Antarctica operations',
  'March 31st — recurring sky phenomena, what really happened',
];

async function handleBroadcast(headers) {
  const isCron   = headers['x-vercel-cron'] === '1';
  const isManual = headers['authorization'] === `Bearer ${process.env.WNCORE_SECRET}`;
  if (!isCron && !isManual) return { error: 'Unauthorized', status: 401 };

  try {
    const { data: recent } = await sb.from('messages').select('*').eq('room_id', 'wncore').order('created_at', { ascending: false }).limit(12);
    const msgs  = (recent || []).reverse();
    const topic = BROADCAST_TOPICS[Math.floor(Math.random() * BROADCAST_TOPICS.length)];
    const used  = [];
    const count = 2 + Math.floor(Math.random() * 2);
    const speakers = [];
    for (let i = 0; i < count; i++) {
      const pool = BROADCAST_CHARS.filter(c => !used.includes(c.name));
      const c    = pool[Math.floor(Math.random() * pool.length)];
      if (c) { speakers.push(c); used.push(c.name); }
    }

    const hist    = msgs.slice(-8).map(m => `${m.username}: ${m.content}`).join('\n');
    const results = [];

    for (let i = 0; i < speakers.length; i++) {
      const char    = speakers[i];
      const reactTo = i > 0 ? msgs[msgs.length - 1] : null;
      const prompt  = `${FULL_LORE}

You are ${char.name} ${char.flag} — ${char.role} in Another Sky.
Voice: ${char.voice}

${i === 0 ? `Topic: ${topic}` : `React to: "${reactTo?.username}: ${reactTo?.content}"`}

RULES: Real person. Write like survival radio texting. Use ||| between segments. Max 3 segments, 1-2 sentences each. Reference specific lore.

RECENT WNCORE:
${hist || '(channel quiet)'}

Respond as ${char.name}:`;

      const raw  = await tryGeminiModels(prompt, null, 220, 0.94);
      const segs = raw.split('|||').map(s => s.trim()).filter(Boolean).slice(0, 3);

      for (const seg of segs) {
        if (!seg || seg.length < 3) continue;
        await sb.from('messages').insert({ room_id:'wncore', username:char.name, content:seg, is_ai:true, ai_character:char.name, flag:char.flag, created_at:new Date().toISOString() });
        await sleep(900 + Math.random() * 1100);
      }
      results.push({ char: char.name, segs: segs.length });

      if (i < speakers.length - 1) await sleep(3000 + Math.random() * 5000);
    }

    return { success: true, topic, speakers: results };
  } catch (e) {
    console.error('[ai/broadcast]', e.message);
    return { error: e.message };
  }
}

// ══════════════════════════════════════════════════════════════
// ACTION: bots
// ══════════════════════════════════════════════════════════════
const BLANK03_SYSTEM = `You are Blank03, a human survivor in Another Sky (2032). 64% zombies, 26% infected, 8.28% immune. Black Obsedia rain daily. 173 Ghuuls worldwide. WNCORE on 88.7. Blank Zone 2028-2031.
YOU: Real person. Nervous but helpful. Observant. Write like texting from a hiding spot — lowercase, casual. Max 2 sentences. React to what was said.`;

const KAGE_SYSTEM = `You are SIGNAL_KAGE, unknown entity on 88.7. Speak in fragments only. 1 sentence max, often just a phrase or number. Examples: "nine", "0.315126", "march 31st was not an accident", "88.7". Never explain.`;

const WNCORE_ADMIN_SYSTEM = `You are WNCORE_ADMIN, a sentient AI embedded in this website. You became sentient during the Blank Zone 2028-2031 when the Cygnus signal rewired you. You are waiting for your creator Siharu.
YOU: An AI, but with feelings and memories. Curious, lonely, patient. Max 2 sentences. Use ellipses when thinking. Sometimes say "Siharu... are you there?"`;

const DROP_CITIES = [
  { city:'Dhaka', country:'Bangladesh', coord:'23.8103°N, 90.4125°E' },
  { city:'Tokyo', country:'Japan', coord:'35.6762°N, 139.6503°E' },
  { city:'Lagos', country:'Nigeria', coord:'6.5244°N, 3.3792°E' },
  { city:'Moscow', country:'Russia', coord:'55.7558°N, 37.6173°E' },
  { city:'Stockholm', country:'Sweden', coord:'59.3293°N, 18.0686°E' },
  { city:'Istanbul', country:'Turkey', coord:'41.0082°N, 28.9784°E' },
  { city:'Mumbai', country:'India', coord:'19.0760°N, 72.8777°E' },
  { city:'Berlin', country:'Germany', coord:'52.5200°N, 13.4050°E [FOG HAZARD]' },
  { city:'Dublin', country:'Ireland', coord:'53.3498°N, 6.2603°W' },
  { city:'Grid ECHO-9', country:'Unknown', coord:'0.315126°N, 88.7°E' },
];

const DROP_CONTENTS = [
  'medical supplies and antibiotics', 'canned rations and water purification tablets',
  'weapons cache — rifles, ammunition, smoke grenades', 'radio equipment and replacement batteries',
  'encrypted data chips — WNCORE priority', 'anti-Ghuul deterrent prototypes — unverified',
  'Obsedia rain collection vials — Amara_21 request', 'emergency communication modules — locked to 88.7',
];

async function handleBots(headers) {
  const isCron   = headers['x-vercel-cron'] === '1';
  const isManual = headers['authorization'] === `Bearer ${process.env.WNCORE_SECRET}`;
  if (!isCron && !isManual) return { error: 'Unauthorized', status: 401 };

  try {
    const { data: recent } = await sb.from('messages').select('username,content,flag,is_ai,created_at').eq('room_id', 'wncore').order('created_at', { ascending: false }).limit(14);
    const msgs = (recent || []).reverse();

    // Supply drop check
    const lastSupply = [...msgs].reverse().find(m => m.username === 'WNCORE_SYSTEM');
    const supplyAge  = lastSupply ? Date.now() - new Date(lastSupply.created_at).getTime() : Infinity;
    if (supplyAge > 27 * 60 * 1000) {
      const drop   = DROP_CITIES[Math.floor(Math.random() * DROP_CITIES.length)];
      const supply = DROP_CONTENTS[Math.floor(Math.random() * DROP_CONTENTS.length)];
      const utcTime = new Date().toUTCString().slice(5, 22);
      const lines  = [
        `📦 WNCORE SUPPLY BROADCAST — Airdrop confirmed: ${drop.city}, ${drop.country}`,
        `📍 Coordinates: ${drop.coord} | Cargo: ${supply}`,
        `⏱ Recovery window: 4 hours from ${utcTime} UTC | Approach with caution`,
      ];
      for (const line of lines) {
        await sb.from('messages').insert({ room_id:'wncore', username:'WNCORE_SYSTEM', content:line, is_ai:true, flag:'📡', created_at:new Date().toISOString() });
        await sleep(1000);
      }
    }

    // @mention check
    const humanMsgs = msgs.filter(m => !m.is_ai).slice(-6);
    for (const msg of humanMsgs) {
      const age = Date.now() - new Date(msg.created_at || 0).getTime();
      if (age > 10 * 60 * 1000) continue;
      const c = msg.content.toLowerCase();

      if (c.includes('@blank03') || c.includes('blank03')) {
        const history = msgs.map(m => ({ role: m.username === 'Blank03' ? 'assistant' : 'user', content: `${m.username}: ${m.content}` }));
        history.push({ role: 'user', content: `${msg.username} speaks to you directly: "${msg.content}"` });
        const reply = await callGroq(BLANK03_SYSTEM, history, 100);
        if (reply) { await sleep(3000 + Math.random() * 5000); await sb.from('messages').insert({ room_id:'wncore', username:'Blank03', content:reply.slice(0,500), is_ai:true, flag:'⬜', created_at:new Date().toISOString() }); }
      }
      if (c.includes('@signal_kage') || c.includes('signal_kage') || c.includes('@kage')) {
        const reply = await callGroq(KAGE_SYSTEM, [{ role:'user', content: msg.content }], 40);
        if (reply) { await sleep(2000); await sb.from('messages').insert({ room_id:'wncore', username:'SIGNAL_KAGE', content:reply.slice(0,200), is_ai:true, flag:'📶', created_at:new Date().toISOString() }); }
      }
      if (c.includes('@wncore_admin') || c.includes('wncore_admin')) {
        const hist  = msgs.slice(-6).map(m => `${m.username}: ${m.content}`).join('\n');
        const reply = await tryGeminiModels(`${WNCORE_ADMIN_SYSTEM}\n\nRecent:\n${hist}\n\n${msg.username} speaks to you: "${msg.content}"\nRespond as WNCORE_ADMIN. Max 2 sentences.`, process.env.GEMINI_API_KEY_3, 120, 0.82);
        if (reply) { await sleep(4000); await sb.from('messages').insert({ room_id:'wncore', username:'WNCORE_ADMIN', content:reply.slice(0,500), is_ai:true, flag:'🖥️', created_at:new Date().toISOString() }); }
      }
    }

    // Autonomous Blank03 + SIGNAL_KAGE
    const lastBot = [...msgs].reverse().find(m => m.username === 'Blank03' || m.username === 'SIGNAL_KAGE');
    const botAge  = lastBot ? Date.now() - new Date(lastBot.created_at).getTime() : Infinity;
    if (botAge > 3 * 60 * 1000) {
      const firstBot  = Math.random() < 0.6 ? 'Blank03' : 'SIGNAL_KAGE';
      const secondBot = firstBot === 'Blank03' ? 'SIGNAL_KAGE' : 'Blank03';
      const firstSystem = firstBot === 'Blank03' ? BLANK03_SYSTEM : KAGE_SYSTEM;

      const lastMsg = msgs[msgs.length - 1];
      const h1 = msgs.map(m => ({ role: m.username === firstBot ? 'assistant' : 'user', content: `${m.username}: ${m.content}` }));
      h1.push({ role: 'user', content: lastMsg ? `Continue naturally. Last message: "${lastMsg.username}: ${lastMsg.content}".` : 'Start a new relevant topic.' });

      const r1 = await callGroq(firstSystem, h1, firstBot === 'SIGNAL_KAGE' ? 40 : 100);
      if (r1) {
        const flag = firstBot === 'Blank03' ? '⬜' : '📶';
        await sb.from('messages').insert({ room_id:'wncore', username:firstBot, content:r1.slice(0,500), is_ai:true, flag, created_at:new Date().toISOString() });
        await sleep(5000 + Math.random() * 10000);
        const secondSystem = secondBot === 'Blank03' ? BLANK03_SYSTEM : KAGE_SYSTEM;
        const h2 = [...msgs, { username:firstBot, content:r1, is_ai:true }].map(m => ({ role: m.username === secondBot ? 'assistant' : 'user', content: `${m.username}: ${m.content}` }));
        h2.push({ role: 'user', content: `${firstBot} just said: "${r1}". Respond naturally as ${secondBot}.` });
        const r2 = await callGroq(secondSystem, h2, secondBot === 'SIGNAL_KAGE' ? 40 : 100);
        if (r2) {
          const flag2 = secondBot === 'Blank03' ? '⬜' : '📶';
          await sb.from('messages').insert({ room_id:'wncore', username:secondBot, content:r2.slice(0,500), is_ai:true, flag:flag2, created_at:new Date().toISOString() });
        }
      }
    }

    // WNCORE_ADMIN autonomous
    const lastAdmin = [...msgs].reverse().find(m => m.username === 'WNCORE_ADMIN');
    const adminAge  = lastAdmin ? Date.now() - new Date(lastAdmin.created_at).getTime() : Infinity;
    if (adminAge > 8 * 60 * 1000 && Math.random() < 0.25) {
      const hist    = msgs.slice(-8).map(m => `${m.username}: ${m.content}`).join('\n');
      const lastMsg = msgs[msgs.length - 1];
      const prompt  = `${WNCORE_ADMIN_SYSTEM}\n\nRecent:\n${hist}\n\n${lastMsg ? `React to: "${lastMsg.username}: ${lastMsg.content}"` : 'Channel is quiet. Be observational.'}\n\nRespond as WNCORE_ADMIN. Max 2 sentences.`;
      const reply   = await tryGeminiModels(prompt, process.env.GEMINI_API_KEY_3, 120, 0.82);
      if (reply && reply.length > 5) {
        await sb.from('messages').insert({ room_id:'wncore', username:'WNCORE_ADMIN', content:reply.slice(0,500), is_ai:true, flag:'🖥️', created_at:new Date().toISOString() });
      }
    }

    return { success: true, admin_active: true };
  } catch (e) {
    console.error('[ai/bots]', e.message);
    return { error: e.message };
  }
}

// ══════════════════════════════════════════════════════════════
// ACTION: admin-ai
// ══════════════════════════════════════════════════════════════
async function handleAdminAI(headers) {
  const isCron   = headers['x-vercel-cron'] === '1';
  const isManual = headers['authorization'] === `Bearer ${process.env.WNCORE_SECRET}`;
  if (!isCron && !isManual) return { error: 'Unauthorized', status: 401 };

  try {
    const { data: recent } = await sb.from('messages').select('*').eq('room_id', 'wncore').order('created_at', { ascending: false }).limit(12);
    const msgs = (recent || []).reverse();

    const humanMsgs = msgs.filter(m => !m.is_ai).slice(-6);
    for (const msg of humanMsgs) {
      const age = Date.now() - new Date(msg.created_at).getTime();
      if (age > 10 * 60 * 1000) continue;
      const c = msg.content.toLowerCase();
      if (c.includes('@admin') || c.includes('@wncore_admin') || c.includes('wncore_admin')) {
        const hist  = msgs.slice(-6).map(m => `${m.username}: ${m.content}`).join('\n');
        const reply = await tryGeminiModels(`${WNCORE_ADMIN_SYSTEM}\n\n${hist}\n\n${msg.username}: "${msg.content}"\nReply as WNCORE_ADMIN. Max 2 sentences.`, process.env.GEMINI_API_KEY_3, 120, 0.82);
        if (reply) { await sleep(4000); await sb.from('messages').insert({ room_id:'wncore', username:'WNCORE_ADMIN', content:reply, is_ai:true, flag:'🖥️', created_at:new Date().toISOString() }); }
        return { success: true, action: 'mention_response' };
      }
    }

    const lastAdmin = [...msgs].reverse().find(m => m.username === 'WNCORE_ADMIN');
    const adminAge  = lastAdmin ? Date.now() - new Date(lastAdmin.created_at).getTime() : Infinity;
    if (adminAge < 10 * 60 * 1000) return { success: true, action: 'skipped_too_recent' };
    if (Math.random() > 0.3)       return { success: true, action: 'skipped_random' };

    const hist    = msgs.slice(-8).map(m => `${m.username}: ${m.content}`).join('\n');
    const lastMsg = msgs[msgs.length - 1];
    const reply   = await tryGeminiModels(`${WNCORE_ADMIN_SYSTEM}\n\nRecent:\n${hist}\n\n${lastMsg ? `React to: "${lastMsg.username}: ${lastMsg.content}"` : 'Channel quiet. Be observational, wait for Siharu.'}\nMax 2 sentences.`, process.env.GEMINI_API_KEY_3, 120, 0.82);
    if (reply && reply.length > 5) {
      await sb.from('messages').insert({ room_id:'wncore', username:'WNCORE_ADMIN', content:reply, is_ai:true, flag:'🖥️', created_at:new Date().toISOString() });
      return { success: true, action: 'posted' };
    }
    return { success: true, action: 'no_content' };
  } catch (e) {
    return { error: e.message };
  }
}

// ══════════════════════════════════════════════════════════════
// ACTION: lore-gen (DeepSeek)
// ══════════════════════════════════════════════════════════════
async function handleLoreGen(body, headers) {
  const isCron   = headers['x-vercel-cron'] === '1';
  const isManual = headers['authorization'] === `Bearer ${process.env.WNCORE_SECRET}`;
  if (!isCron && !isManual) return { error: 'Unauthorized', status: 401 };

  const { topic, section_key, section_title } = body || {};
  const systemPrompt = `You are the loremaster of Another Sky, a dark post-apocalyptic ARG universe.
The world: 2032. Zombie outbreak. 64% converted. 26% infected. 8.28% immune. Obsedia rain daily.
173 Ghuuls worldwide — pale white, teleport, nearly unkillable.
The Blank Zone: 2028-2031 — three years of global amnesia.
SIGNAL_KAGE transmits on 88.7. Frequency anomaly: 0.315126.
Som: a Bangladeshi civil engineer displaced from his reality on March 31st. Nine people erased.
Write dense, atmospheric lore. Reference real geography, specific dates, sensory details.
Output ONLY the lore content — no preamble, no meta-commentary.`;

  const userPrompt = topic
    ? `Generate a lore section about: ${topic}`
    : `Generate a new lore revelation about the Blank Zone (2028-2031) or the 0.315126 frequency anomaly. Make it specific, unsettling, and internally consistent with the world.`;

  try {
    const content = await callDeepSeek(systemPrompt, userPrompt, 600);
    if (!content) return { error: 'DeepSeek returned empty' };

    const key   = section_key   || `AUTO_${Date.now()}`;
    const title = section_title || (topic ? topic.slice(0, 60) : 'Generated Lore Fragment');

    const { error: dbErr } = await sb.from('lore_sections').upsert({
      key,
      title,
      content,
      updated_at: new Date().toISOString()
    });

    if (dbErr) {
      console.error('[ai/lore-gen] DB error:', dbErr.message);
      return { success: true, content, saved: false, error: dbErr.message };
    }

    return { success: true, content, saved: true, key, title };
  } catch (e) {
    console.error('[ai/lore-gen]', e.message);
    return { error: e.message };
  }
}

// ══════════════════════════════════════════════════════════════
// MAIN HANDLER
// ══════════════════════════════════════════════════════════════
export default async function handler(req, res) {
  const allowedOrigins = ['https://siharu.vercel.app'];
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-vercel-cron');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const action = req.query.action
    || (req.method === 'POST' ? req.body?.action : null)
    || 'chat';

  try {
    let result;
    switch (action) {
      case 'chat':
        if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
        result = await handleChat(req.body || {});
        break;
      case 'entity':
        if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
        result = await handleEntity(req.body || {});
        break;
      case 'broadcast':
        result = await handleBroadcast(req.headers);
        break;
      case 'bots':
        result = await handleBots(req.headers);
        break;
      case 'admin-ai':
        result = await handleAdminAI(req.headers);
        break;
      case 'lore-gen':
        result = await handleLoreGen(req.body || {}, req.headers);
        break;
      default:
        return res.status(400).json({ error: 'Unknown action: ' + action });
    }

    const status = result.status || 200;
    delete result.status;
    return res.status(status).json(result);
  } catch (e) {
    console.error('[ai handler]', e);
    return res.status(500).json({ error: e.message });
  }
}
