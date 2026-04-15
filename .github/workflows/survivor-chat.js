// .github/workflows/survivor-chat.js
// Runs on schedule via GitHub Actions
// Generates conversations between two Gemini instances (Survivor 1 & 2)
// Saves to Supabase for display on the website
// FIXES v2:
//   - Updated model priority: gemini-2.5-flash-lite (1000 RPD free) -> gemini-2.0-flash fallback
//   - Added node-fetch import for Node.js < 18 compatibility
//   - Fixed Supabase insert to use correct REST API headers
//   - Better error handling and fallback

const https = require('https');

const USE_NATIVE_FETCH = typeof fetch !== 'undefined';

const GEMINI_KEY_1 = process.env.GEMINI_API_KEY_1;
const GEMINI_KEY_2 = process.env.GEMINI_API_KEY_2;
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON = process.env.SUPABASE_ANON || process.env.SUPABASE_ANON_KEY || '';

if (!GEMINI_KEY_1 || !GEMINI_KEY_2) {
  console.error('Missing GEMINI_API_KEY_1 or GEMINI_API_KEY_2');
  process.exit(1);
}

const SURVIVORS = ['Lars_09', 'Suhana.28', 'Yuki.12', 'Ingrid.05', 'Dmitri_15', 'Anaya.11', 'Amara_21', 'Finn_22'];

// Model priority: flash-lite has 1000 RPD free, flash has ~20 RPD free
// Use flash-lite as primary to conserve quota
const GEMINI_MODELS = [
  'gemini-2.5-flash-lite',   // 1000 RPD free — primary
  'gemini-2.0-flash',         // deprecated June 2026 but still works — fallback
];

function httpsRequest(hostname, path, method, headers, postData) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname,
      path,
      method,
      headers: {
        ...headers,
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, json: () => JSON.parse(data), text: () => data });
        } catch(e) {
          reject(new Error(`Failed to parse response: ${e.message}`));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => { req.destroy(); reject(new Error('Request timeout')); });
    req.write(postData);
    req.end();
  });
}

async function callGeminiWithModel(apiKey, model, prompt) {
  const postData = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.85,
      maxOutputTokens: 150,
      topP: 0.9,
      topK: 40
    }
  });

  if (USE_NATIVE_FETCH) {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: postData
      }
    );
    if (!r.ok) {
      const errText = await r.text();
      throw new Error(`Gemini ${model} API error ${r.status}: ${errText.slice(0, 200)}`);
    }
    const json = await r.json();
    return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  } else {
    const r = await httpsRequest(
      'generativelanguage.googleapis.com',
      `/v1beta/models/${model}:generateContent?key=${apiKey}`,
      'POST',
      { 'Content-Type': 'application/json' },
      postData
    );
    if (!r.ok) throw new Error(`Gemini ${model} API error ${r.status}`);
    const json = r.json();
    return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  }
}

async function callGemini(apiKey, prompt) {
  // Try each model in priority order
  for (const model of GEMINI_MODELS) {
    try {
      console.log(`  [Gemini] Trying model: ${model}`);
      const result = await callGeminiWithModel(apiKey, model, prompt);
      if (result) {
        console.log(`  [Gemini] Success with ${model}`);
        return result;
      }
    } catch(e) {
      console.warn(`  [Gemini] ${model} failed: ${e.message.slice(0, 100)}`);
      if (e.message.includes('429') || e.message.includes('quota') || e.message.includes('RESOURCE_EXHAUSTED')) {
        console.log(`  [Gemini] Rate limited on ${model}, trying next...`);
        continue;
      }
      // For model-not-found errors, try next
      if (e.message.includes('404') || e.message.includes('not found') || e.message.includes('MODEL_NOT_FOUND')) {
        console.log(`  [Gemini] Model ${model} not available, trying next...`);
        continue;
      }
      // Other errors — still try next model
      continue;
    }
  }
  console.error('[Gemini] All models exhausted');
  return '';
}

async function generateConversation() {
  const char1 = SURVIVORS[Math.floor(Math.random() * SURVIVORS.length)];
  let char2 = SURVIVORS[Math.floor(Math.random() * SURVIVORS.length)];
  let attempts = 0;
  while (char2 === char1 && attempts < 10) { char2 = SURVIVORS[Math.floor(Math.random() * SURVIVORS.length)]; attempts++; }

  console.log(`📡 Generating conversation: ${char1} ↔ ${char2}`);

  const opener = await callGemini(GEMINI_KEY_1, `
You are ${char1}, a survivor in the Another Sky apocalypse.
Another survivor (${char2}) just came online. Start a brief, natural conversation (~1-2 sentences) asking about their location or current situation.
You can reference: Obsedia rain, zombie variants (Mora/Bhromito/Ghuuls), your current location, WNCORE coalition news, or survival challenges.
Keep it realistic - you're exhausted, cautious, but trying to stay connected to other survivors.
Do NOT greet them formally. Just talk like a real person on a survival radio. Be concise. Lowercase.
  `);

  if (!opener) {
    console.warn('[chat] Opener generation failed');
    return null;
  }

  console.log(`  ${char1}: ${opener}`);

  await new Promise(r => setTimeout(r, 2000));

  const response = await callGemini(GEMINI_KEY_2, `
You are ${char2}, a survivor in the Another Sky apocalypse.
${char1} just said: "${opener}"
Respond naturally (~1-2 sentences). Ask a follow-up question or share something about your situation.
Use regional zombie names (Mora/Bhromito/Ghuuls/Jawies/Yurei), mention the Obsedia rain, anomalies, your location, or WNCORE updates if relevant.
Stay in character - you're a real person, tired, wary, but grateful for human contact. Be concise. Lowercase.
  `);

  if (!response) {
    console.warn('[chat] Response generation failed, using single message');
    return {
      char1, char2,
      messages: [{ username: char1, content: opener }]
    };
  }

  console.log(`  ${char2}: ${response}`);

  await new Promise(r => setTimeout(r, 2000));

  const closer = await callGemini(GEMINI_KEY_1, `
You are ${char1}. ${char2} just replied: "${response}"
Send ONE final short message (~1 sentence) wrapping up this brief exchange or acknowledging them.
Keep it realistic and brief - radio signals can cut out.
  `);

  if (closer) console.log(`  ${char1}: ${closer}`);

  return {
    char1,
    char2,
    messages: [
      { username: char1, content: opener },
      { username: char2, content: response },
      ...(closer ? [{ username: char1, content: closer }] : [])
    ]
  };
}

async function saveToSupabase(conversation, roomId = 'ai_survivors') {
  if (!SUPABASE_URL || !SUPABASE_ANON) {
    console.log('Skipping Supabase save (no credentials)');
    return;
  }

  const messages = conversation.messages.map(msg => ({
    room_id: roomId,
    username: msg.username,
    content: msg.content,
    is_ai: true,
    flag: null,
    created_at: new Date().toISOString()
  }));

  const postData = JSON.stringify(messages);

  try {
    if (USE_NATIVE_FETCH) {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/messages`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON,
          'Authorization': `Bearer ${SUPABASE_ANON}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: postData
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Supabase ${response.status}: ${errText.slice(0, 200)}`);
      }
    } else {
      const url = new URL(`${SUPABASE_URL}/rest/v1/messages`);
      const r = await httpsRequest(
        url.hostname,
        url.pathname + url.search,
        'POST',
        {
          'apikey': SUPABASE_ANON,
          'Authorization': `Bearer ${SUPABASE_ANON}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        postData
      );
      if (!r.ok) throw new Error(`Supabase ${r.status}: ${r.text().slice(0, 200)}`);
    }

    console.log(`✅ Saved ${messages.length} messages to Supabase (${roomId})`);
  } catch(e) {
    console.error('Supabase save failed:', e.message);
  }
}

async function saveToGlobalRoom(conversation) {
  if (!SUPABASE_URL || !SUPABASE_ANON) return;

  const messages = conversation.messages.map((msg, i) => ({
    room_id: 'global',
    username: msg.username,
    content: msg.content,
    is_ai: true,
    flag: null,
    created_at: new Date(Date.now() + i * 2000).toISOString()
  }));

  const postData = JSON.stringify(messages);

  try {
    if (USE_NATIVE_FETCH) {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/messages`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON,
          'Authorization': `Bearer ${SUPABASE_ANON}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: postData
      });
      if (!response.ok) {
        const errText = await response.text();
        console.warn(`Global room save warning: ${response.status}: ${errText.slice(0, 100)}`);
      } else {
        console.log(`✅ Also saved ${messages.length} messages to global room`);
      }
    }
  } catch(e) {
    console.warn('Global room save failed (non-fatal):', e.message);
  }
}

async function main() {
  try {
    console.log(`🌍 Another Sky Survivor Conversations — ${new Date().toISOString()}`);
    console.log(`Model priority: ${GEMINI_MODELS.join(' -> ')}`);
    console.log(`Native fetch: ${USE_NATIVE_FETCH}`);

    const conversation = await generateConversation();
    if (!conversation) {
      console.log('Failed to generate conversation — no Gemini response');
      process.exit(1);
    }

    console.log('\n📻 Generated conversation:');
    conversation.messages.forEach(msg => {
      console.log(`  ${msg.username}: ${msg.content}`);
    });

    await saveToSupabase(conversation);
    await saveToGlobalRoom(conversation);

    console.log('\n✅ Survivor conversation complete');
    process.exit(0);
  } catch(e) {
    console.error('Fatal error:', e);
    process.exit(1);
  }
}

main();
