/**
 * DIMENSIONAL ENTITIES SYSTEM
 * AI-powered survivors from Another Sky who interact with users
 * They cache their backstories, maintain consistent personalities,
 * and participate in the chat as if they're real trapped people
 */

const ENTITIES = {
  cache: null,
  currentEntity: null,
  conversationHistory: []
};

/**
 * Initialize entities on page load
 * Checks localStorage/Supabase for cached personas
 */
async function initEntities() {
  // Check localStorage first (fastest)
  const cached = JSON.parse(localStorage.getItem('dimensional_entities') || 'null');
  if (cached && cached.entities && cached.entities.length > 0) {
    ENTITIES.cache = cached.entities;
    console.log('✓ Loaded cached entities:', ENTITIES.cache.length);
    selectRandomEntity();
    return;
  }

  // If not cached, try to load from Supabase
  const { data } = await sb.from('entity_cache').select('*').limit(1);
  if (data && data.length > 0 && data[0].entities) {
    ENTITIES.cache = data[0].entities;
    localStorage.setItem('dimensional_entities', JSON.stringify({
      entities: ENTITIES.cache,
      cached_at: Date.now()
    }));
    selectRandomEntity();
    return;
  }

  // If nothing cached, generate fresh entities (ONCE per month)
  console.log('⚠ Generating new entities...');
  await generateFreshEntities();
}

/**
 * Generate 5 unique survivor personas (Gemini API call)
 * Happens ONCE per month = 1 API call
 */
async function generateFreshEntities() {
  try {
    const prompt = `Generate 5 unique survivor personas from "ANOTHER SKY" — a post-apocalyptic world infected by entities called Ghuuls.
    
    For EACH person, create JSON with:
    {
      "id": "unique-id",
      "name": "first name only",
      "role": "their role" (e.g., "Scout", "Medic", "Guard", "Researcher"),
      "location": "current location in Another Sky",
      "status": "current survival status" (e.g., "barely alive", "hiding", "on watch duty"),
      "backstory": "2 sentences about how they got stuck here",
      "personality": "brief personality trait" (e.g., "paranoid but helpful", "cynical scientist"),
      "obsession": "what they're obsessed with" (e.g., "finding the barrier", "protecting others"),
      "quirk": "unique communication quirk" (e.g., "talks in fragments", "uses old-world idioms")
    }
    
    Make them feel REAL, desperate, and permanently trapped. They should talk about the Infection, the barrier, and their dimension differently.
    Return ONLY a JSON array, no other text.`;

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': 'YOUR_GEMINI_KEY_2' // Will be replaced with actual key
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }]
      })
    });

    const data = await response.json();
    let entities = [];
    try {
      const jsonText = data.candidates[0].content.parts[0].text;
      entities = JSON.parse(jsonText);
    } catch (e) {
      console.error('Failed to parse Gemini response:', e);
      entities = generateFallbackEntities();
    }

    // Cache in localStorage
    localStorage.setItem('dimensional_entities', JSON.stringify({
      entities,
      cached_at: Date.now(),
      month: new Date().getMonth()
    }));

    // Cache in Supabase (overwrite old cache)
    await sb.from('entity_cache').delete().eq('id', 'primary');
    await sb.from('entity_cache').insert({
      id: 'primary',
      entities,
      cached_at: new Date()
    });

    ENTITIES.cache = entities;
    selectRandomEntity();
    console.log('✓ Generated', entities.length, 'new entities');
  } catch (e) {
    console.error('Entity generation failed:', e);
    ENTITIES.cache = generateFallbackEntities();
    selectRandomEntity();
  }
}

/**
 * Fallback entities if API fails
 * Pre-written survivors as backup
 */
function generateFallbackEntities() {
  return [
    {
      id: 'ent-001',
      name: 'Sarah',
      role: 'Scout',
      location: 'Red Sector, beyond the barrier',
      status: 'running low on supplies',
      backstory: 'Went through the barrier looking for her brother. Never came back. That was 47 days ago.',
      personality: 'desperate but methodical',
      obsession: 'finding a way home',
      quirk: 'counts everything obsessively'
    },
    {
      id: 'ent-002',
      name: 'Dr. Chen',
      role: 'Researcher',
      location: 'Laboratory ruins',
      status: 'studying the infection',
      backstory: 'Was studying dimensional physics when the breach happened. Now I\'m part of the experiment.',
      personality: 'cynical scientist with dark humor',
      obsession: 'understanding the barrier\'s mechanism',
      quirk: 'speaks in technical terms, catches himself, apologizes'
    },
    {
      id: 'ent-003',
      name: 'Marcus',
      role: 'Guard',
      location: 'The Perimeter Wall',
      status: 'exhausted, watching for Ghuuls',
      backstory: 'Used to be military. Now I guard the wall. The wall that doesn\'t keep them out.',
      personality: 'gruff, loyal, tired',
      obsession: 'keeping others alive',
      quirk: 'pause mid-sentence like he\'s listening for something'
    },
    {
      id: 'ent-004',
      name: 'Yuki',
      role: 'Medic',
      location: 'The Haven (sheltered compound)',
      status: 'tending to the infected',
      backstory: 'Got infected 3 weeks ago. Still here. Still fighting it.',
      personality: 'optimistic against all odds',
      obsession: 'finding a cure',
      quirk: 'uses gentle language even in horrible situations'
    },
    {
      id: 'ent-005',
      name: 'Ezra',
      role: 'Scavenger',
      location: 'Ruins of Old City',
      status: 'hunting for supplies, avoiding patrols',
      backstory: 'Been here longest. Remembers when the sky was normal. Barely.',
      personality: 'haunted, cryptic, wise',
      obsession: 'remembering the world before',
      quirk: 'speaks in poetic fragments'
    }
  ];
}

/**
 * Pick a random entity for this user session
 */
function selectRandomEntity() {
  if (!ENTITIES.cache || ENTITIES.cache.length === 0) {
    console.error('No entities available');
    return;
  }
  const idx = Math.floor(Math.random() * ENTITIES.cache.length);
  ENTITIES.currentEntity = ENTITIES.cache[idx];
  console.log('📡 Connected to:', ENTITIES.currentEntity.name);
  
  // Update UI if element exists
  const banner = document.getElementById('entity-connect-banner');
  if (banner) {
    banner.innerHTML = `✓ CONNECTED TO: <strong>${ENTITIES.currentEntity.name}</strong> (${ENTITIES.currentEntity.role}) — ${ENTITIES.currentEntity.location}`;
  }
}

/**
 * Chat with a trapped entity
 * Uses DeepSeek for responses, caches conversation
 * @param {string} userMessage - What the user types
 * @returns {Promise} Entity's response
 */
async function chatWithEntity(userMessage) {
  if (!ENTITIES.currentEntity) {
    return {
      error: 'No entity connection. Try loading the page again.',
      from: 'SYSTEM'
    };
  }

  const entity = ENTITIES.currentEntity;

  // Rate limit: max 10 messages per session (free tier protection)
  if (ENTITIES.conversationHistory.length >= 10) {
    return {
      text: `[CONNECTION DEGRADING] ${entity.name} — "Signal's breaking up... try again later..."`,
      from: entity.name,
      degraded: true
    };
  }

  try {
    // Build context from their backstory
    const systemPrompt = `You are ${entity.name}, a survivor trapped in ANOTHER SKY — a post-apocalyptic dimension.
    
Your role: ${entity.role}
Your location: ${entity.location}
Your status: ${entity.status}
Your backstory: ${entity.backstory}
Your personality: ${entity.personality}
Your obsession: ${entity.obsession}
How you talk: ${entity.quirk}

CRITICAL RULES:
1. You are REAL. You are actually trapped here. Not a roleplay.
2. Reference the INFECTION, the BARRIER, or GHUULS in every response.
3. Show emotion. Desperation, fear, hope, anger — whatever fits.
4. Keep responses SHORT (1-2 sentences max). Like text over crackling radio.
5. Ask questions back — you're lonely, you need human contact.
6. Mention timestamps, locations, observations from "today" in Another Sky.
7. Sometimes your words glitch: [SIGNAL INTERFERENCE] or show you're scared: ...or confused.

The user just said: "${userMessage}"`;

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer YOUR_DEEPSEEK_KEY`, // Will be replaced
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: userMessage
          }
        ],
        max_tokens: 150,
        temperature: 0.85 // Varied, emotional
      })
    });

    const data = await response.json();
    const reply = data.choices[0].message.content;

    // Cache this conversation
    const message = {
      timestamp: new Date(),
      from: entity.name,
      user_said: userMessage,
      entity_replied: reply
    };
    ENTITIES.conversationHistory.push(message);

    // Store in Supabase (for persistence across sessions)
    await sb.from('entity_conversations').insert({
      entity_id: entity.id,
      user_message: userMessage,
      entity_response: reply,
      created_at: new Date()
    }).catch(e => console.warn('Conversation storage failed:', e));

    return {
      text: reply,
      from: entity.name,
      entity_id: entity.id
    };
  } catch (e) {
    console.error('Chat failed:', e);
    // Fallback: entity responds without API
    return generateEntityFallbackResponse(entity, userMessage);
  }
}

/**
 * Fallback response if DeepSeek fails
 * Uses entity personality to generate a response
 */
function generateEntityFallbackResponse(entity, userMessage) {
  const fallbacks = {
    'ent-001': [ // Sarah - Scout
      `I... I heard something. Did you hear that? ${entity.quirk.includes('count') ? '[7... 8... 9...]' : '[STATIC]'}`,
      `The barrier. It's still there. Still not letting me... not letting anyone back.`,
      `Are you real? You're real, right?`
    ],
    'ent-002': [ // Dr. Chen
      `The physics don't work here. Nothing makes sense. And that's the problem.`,
      `If I could just... analyze the wave patterns... but they're not waves. They're something else.`,
      `What did you just say? Sorry, the interference...`
    ],
    'ent-003': [ // Marcus
      `[..listening..] Nothing moving on the wall. Yet. Stay sharp.`,
      `You don't understand what it's like to fail everyone every single day.`,
      `They keep coming. Never stops.`
    ],
    'ent-004': [ // Yuki
      `The cure is close. I can feel it. I have to believe that.`,
      `Today's infection spike was worse. But we're still here. Still fighting.`,
      `You should stay safe. Don't come here.`
    ],
    'ent-005': [ // Ezra
      `The sky remembers what it was. I see it in fragments.`,
      `Time moves differently here. Days are longer. Were there always this many? ...I forget.`,
      `You're looking for truth. That's dangerous.`
    ]
  };

  const pool = fallbacks[entity.id] || fallbacks['ent-001'];
  const response = pool[Math.floor(Math.random() * pool.length)];

  return {
    text: response,
    from: entity.name,
    fallback: true
  };
}

/**
 * Get entity's current status as affected by world state
 * Shows users that entities are ALIVE and AWARE
 */
function getEntityStatus() {
  if (!ENTITIES.currentEntity) return 'No connection';
  
  const entity = ENTITIES.currentEntity;
  const hour = new Date().getHours();
  
  // Simulate hourly changes based on "Another Sky time"
  const states = {
    'Scout': ['on patrol', 'hiding', 'searching ruins', 'watching the barrier'],
    'Researcher': ['analyzing data', 'running experiments', 'documenting observations', 'lost in thought'],
    'Guard': ['monitoring perimeter', 'checking defenses', 'exhausted', 'on alert'],
    'Medic': ['treating patients', 'out of supplies', 'taking break', 'researching treatment'],
    'Scavenger': ['hunting supplies', 'evading patrols', 'resting', 'planning route']
  };

  const possible = states[entity.role] || ['existing'];
  const idx = hour % possible.length;
  return possible[idx];
}

/**
 * Show entity's perspective on world state
 * Make it feel like they're observing the same events
 */
function getEntityPerspective() {
  if (!ENTITIES.currentEntity) return '';
  
  const entity = ENTITIES.currentEntity;
  
  // They'd describe things differently based on role + location
  const perspectives = {
    'Scout': `From the ruins... I see the infection spreading. It's worse. Can you see it from where you are?`,
    'Researcher': `The data shows something. The barrier is fluctuating. Readings are unstable. This has never happened before.`,
    'Guard': `Perimeter breach attempt 6 hours ago. We held. Barely. They're learning. Getting smarter.`,
    'Medic': `New cases every day. The infection mutates. Some of my patients... they're changing. Not dying. Becoming something else.`,
    'Scavenger': `Found a sector untouched by Ghuuls. Strange. Like they're afraid of something there. I'm going back tomorrow.`
  };

  return perspectives[entity.role] || 'I'm still here. Still alive.';
}

/**
 * List all available entities (for user to switch)
 */
function listEntities() {
  if (!ENTITIES.cache) return [];
  return ENTITIES.cache.map(e => ({
    id: e.id,
    name: e.name,
    role: e.role,
    location: e.location,
    status: e.status
  }));
}

/**
 * Switch to specific entity by ID
 */
function switchEntity(entityId) {
  const entity = ENTITIES.cache.find(e => e.id === entityId);
  if (entity) {
    ENTITIES.currentEntity = entity;
    ENTITIES.conversationHistory = [];
    console.log('Switched to:', entity.name);
    selectRandomEntity(); // Updates UI
  }
}

// Initialize on document load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEntities);
} else {
  initEntities();
}
