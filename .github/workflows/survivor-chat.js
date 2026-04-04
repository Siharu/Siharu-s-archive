// .github/survivor-chat.js
// Runs on schedule via GitHub Actions
// Generates conversations between two Gemini instances (Survivor 1 & 2)
// Saves to Supabase for display on the website

const https = require('https');

const GEMINI_KEY_1 = process.env.GEMINI_API_KEY_1;
const GEMINI_KEY_2 = process.env.GEMINI_API_KEY_2;
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON = process.env.SUPABASE_ANON || '';

if (!GEMINI_KEY_1 || !GEMINI_KEY_2) {
  console.error('Missing GEMINI_API_KEY_1 or GEMINI_API_KEY_2');
  process.exit(1);
}

const SURVIVORS = ['Lars_09', 'Suhana.28', 'Yuki.12', 'Ingrid.05', 'Dmitri_15', 'Anaya.11'];

async function callGemini(apiKey, prompt) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.85,
        maxOutputTokens: 150,
        topP: 0.9,
        topK: 40
      }
    });

    const options = {
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
          resolve(text.trim());
        } catch(e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function generateConversation() {
  const char1 = SURVIVORS[Math.floor(Math.random() * SURVIVORS.length)];
  let char2 = SURVIVORS[Math.floor(Math.random() * SURVIVORS.length)];
  while (char2 === char1) char2 = SURVIVORS[Math.floor(Math.random() * SURVIVORS.length)];

  console.log(`📡 Generating conversation: ${char1} ↔ ${char2}`);

  // Survivor 1 opens conversation
  const opener = await callGemini(GEMINI_KEY_1, `
You are ${char1}, a survivor in the Another Sky apocalypse. 
Another survivor (${char2}) just came online. Start a brief, natural conversation (~1-2 sentences) asking about their location or current situation.
You can reference: Obsedia rain, zombie variants, your current location, WNCORE coalition news, or survival challenges.
Keep it realistic - you're exhausted, cautious, but trying to stay connected to other survivors.
Do NOT greet them formally. Just talk like a real person on a survival radio.
  `);

  if (!opener) return null;

  // Survivor 2 responds
  const response = await callGemini(GEMINI_KEY_2, `
You are ${char2}, a survivor in the Another Sky apocalypse.
${char1} just said: "${opener}"
Respond naturally (~1-2 sentences). Ask a follow-up question or share something about your situation.
Use regional zombie names, mention the Obsedia rain, anomalies, your location, or WNCORE updates if relevant.
Stay in character - you're a real person, tired, wary, but grateful for human contact.
  `);

  if (!response) return null;

  // Optional: Survivor 1 gets one more message
  const closer = await callGemini(GEMINI_KEY_1, `
You are ${char1}. ${char2} just replied: "${response}"
Send ONE final short message (~1 sentence) wrapping up this brief exchange or acknowledging them.
Keep it realistic and brief - radio signals can cut out, and survival is urgent.
  `);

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

async function saveToSupabase(conversation) {
  if (!SUPABASE_URL || !SUPABASE_ANON) {
    console.log('Skipping Supabase save (no credentials)');
    return;
  }

  // Create a special room for AI conversations
  const roomId = 'ai_survivors';
  const timestamp = new Date().toISOString();

  const messages = conversation.messages.map(msg => ({
    room_id: roomId,
    username: msg.username,
    content: msg.content,
    is_ai: true,
    flag: null,
    created_at: timestamp
  }));

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/messages`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON,
        'Authorization': `Bearer ${SUPABASE_ANON}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(messages)
    });

    if (!response.ok) {
      throw new Error(`Supabase ${response.status}: ${await response.text()}`);
    }

    console.log(`✅ Saved ${messages.length} messages to Supabase (${roomId})`);
  } catch(e) {
    console.error('Supabase save failed:', e.message);
  }
}

async function main() {
  try {
    const conversation = await generateConversation();
    if (!conversation) {
      console.log('Failed to generate conversation');
      process.exit(1);
    }

    console.log('Generated conversation:');
    conversation.messages.forEach(msg => {
      console.log(`  ${msg.username}: ${msg.content}`);
    });

    await saveToSupabase(conversation);
    console.log('✅ Survivor conversation complete');
  } catch(e) {
    console.error('Fatal error:', e);
    process.exit(1);
  }
}

main();
