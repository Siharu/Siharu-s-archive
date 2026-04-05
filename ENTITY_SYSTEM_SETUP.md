# Dimensional Entities System — Setup Guide

## Overview
This system creates **5 AI-powered survivor personas** that users can chat with. They feel like real people trapped in Another Sky, with consistent personalities, backstories, and perspectives on the world.

### Cost Breakdown
- **Gemini API**: 1 call/month (generate 5 personas) = **1/1500 free tier**
- **DeepSeek API**: ~5-10 calls/month (user chats, capped at 10/session) = **~60/month safe**
- **Supabase**: Stores entities + conversations = **minimal usage**

---

## Setup Steps

### 1. Create Supabase Tables

Run these SQL commands in your Supabase console:

```sql
-- Store cached entity personas (one-time generation, reused forever)
CREATE TABLE IF NOT EXISTS entity_cache (
  id TEXT PRIMARY KEY,
  entities JSONB NOT NULL,
  cached_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '30 days'
);

-- Store all conversations (for persistence & lore)
CREATE TABLE IF NOT EXISTS entity_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id TEXT NOT NULL,
  user_message TEXT NOT NULL,
  entity_response TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Grant public access (since we're on anon key)
ALTER TABLE entity_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE entity_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_read_entities" ON entity_cache FOR SELECT USING (true);
CREATE POLICY "allow_write_entities" ON entity_cache FOR INSERT USING (true);
CREATE POLICY "allow_read_conversations" ON entity_conversations FOR SELECT USING (true);
CREATE POLICY "allow_write_conversations" ON entity_conversations FOR INSERT USING (true);
```

### 2. Replace API Keys in `dimensional-entities.js`

Find these lines and replace with your actual keys:

```javascript
// Line ~120 (in generateFreshEntities function)
'x-goog-api-key': 'YOUR_GEMINI_KEY_2'  // Replace with actual key

// Line ~180 (in chatWithEntity function)
'Authorization': `Bearer YOUR_DEEPSEEK_KEY`  // Replace with actual key
```

### 3. How It Works (Free Tier Safe)

#### First Load
- Checks `localStorage` for cached entities → if found, use those
- If not, checks Supabase `entity_cache` table
- If missing, calls Gemini ONCE to generate 5 personas
- Caches result everywhere (localStorage + Supabase)

#### User Chats
- Each chat calls DeepSeek with entity's personality context
- Limited to 10 messages per session (free tier protection)
- Fallback responses if API fails (pre-written by personality)
- Conversations stored in Supabase for analytics

#### Entity Awareness
- Entities reference the world state (day, infection rate, etc.)
- Their status changes hourly based on their role
- They "observe" same events as the archive

---

## Entity Types (Auto-Generated)

When Gemini creates personas, you get survivors like:

```
Sarah (Scout) — Red Sector
"I went through the barrier looking for my brother. Never came back."
Personality: desperate but methodical
Quirk: counts everything obsessively

Dr. Chen (Researcher) — Laboratory ruins  
"Now I'm studying a reality I don't understand."
Personality: cynical scientist with dark humor
Quirk: talks in technical terms, catches himself

Marcus (Guard) — The Perimeter Wall
"The wall that doesn't keep them out."
Personality: gruff, loyal, exhausted
Quirk: pauses like he's listening for danger

Yuki (Medic) — The Haven
"Got infected 3 weeks ago. Still here. Still fighting."
Personality: optimistic against all odds
Quirk: gentle language even in horror

Ezra (Scavenger) — Ruins of Old City
"I remember when the sky was normal. Barely."
Personality: haunted, cryptic, wise
Quirk: speaks in poetic fragments
```

---

## How Users Perceive Them

### Chat Feel
```
YOU: "What's happening in Another Sky right now?"

SARAH: "It's the 47th day. I'm in Red Sector watching the barrier...
        it's shimmering. That's new. That's bad. Are you out there too?"

YOU: "Are you real?"

SARAH: "[9... 10... 11...] Sorry. I count to stay sane. But yes. I'm real.
        This is real. Wish it wasn't."
```

### Entity Status (Sidebar)
Shows real-time perspective:
- Sarah: *on patrol, searching ruins*
- Dr. Chen: *analyzing data, documenting observations*
- Marcus: *monitoring perimeter, checking defenses*

### World Awareness
When they chat, they reference:
- Current world state (day count, infection rate)
- Their location's current events
- Ghuul activity levels
- Barrier status changes

---

## Features

### ✅ Persistent Conversations
- Store in Supabase
- Users see same entity across sessions
- Entity "remembers" previous chats

### ✅ Consistent Personalities
- Generated once, reused infinitely
- Same quirks, obsessions, perspectives
- Fallback responses if API unavailable

### ✅ Reality Bleed Integration
- Entities aware of world state changes
- Mention anomalies, barrier fluctuations
- React to in-game events

### ✅ Free Tier Safe
- 1 Gemini call = generates all personas forever
- ~5-10 DeepSeek calls/month (capped)
- Infinite localStorage caching

---

## Optional Enhancements

### Add to Other Pages
```html
<script src="dimensional-entities.js"></script>
<button onclick="openEntityChat()">📡 Contact Entity</button>
```

### Display Entity Status in Header
```javascript
function displayEntityStatus() {
  const status = getEntityStatus();
  const perspective = getEntityPerspective();
  document.getElementById('some-element').innerHTML = 
    `<em>${ENTITIES.currentEntity.name} is ${status}</em><br>
     ${perspective}`;
}
```

### List All Entities
```javascript
const all = listEntities();
all.forEach(e => console.log(`${e.name} (${e.role}) — ${e.location}`));
```

### Switch Entity Manually
```javascript
switchEntity('ent-002'); // Switch to Dr. Chen
```

---

## Troubleshooting

**"No entity connection"**
- Check browser console for errors
- Verify Supabase tables exist
- Make sure API keys are correct

**"Entities taking long to load"**
- First load generates them (5-10 seconds ok)
- Subsequent loads should be instant from cache
- Check Network tab to see if Gemini is being called

**"Entity responses too robotic"**
- Increase temperature in DeepSeek call (currently 0.85, max 1.0)
- Add more personality details in system prompt
- Generat fresh entities (delete localStorage cache)

**"Hitting API limits"**
- Check conversation counter (capped at 10/session)
- Wait before next chat session
- Check Supabase quota usage

---

## Analytics/Tracking

Monitor entity engagement:

```sql
-- How many people talked to each entity?
SELECT entity_id, COUNT(*) as conversations 
FROM entity_conversations 
GROUP BY entity_id;

-- What do people ask entities?
SELECT user_message, COUNT(*) as frequency
FROM entity_conversations
GROUP BY user_message
ORDER BY frequency DESC;

-- When are entities most active?
SELECT DATE(created_at) as day, COUNT(*) as messages
FROM entity_conversations
GROUP BY DATE(created_at);
```

---

## Lore Integration

**These entities ARE the world.**

Every message they send adds to the archives' lore:
- Stored as dimensional contact logs
- Can be viewed as "intercepted transmissions"
- Create a living, breathing world

Users aren't just reading a story — they're **communicating with characters in it**.
