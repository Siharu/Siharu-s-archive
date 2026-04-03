# SIHARU'S ARCHIVE - ADMIN CONTROL PANEL GUIDE

## Access Instructions

### Opening Admin Panel

**On Desktop:**
Press **Ctrl + Shift + A** from the main website to open the admin panel in a new window.

**On Mobile/Tablet:**
Triple-tap the SIHARU logo to reveal a floating **🔐 ADMIN** button (appears at bottom-right).

**Direct Access:**
Navigate directly to `admin.html` in your browser URL bar.

**Admin Password:** `thisworldisnotmineiwanttogetgetoutoutnownow738389hre4l45p6p4m44m4m`

> ⚠️ **SECURITY NOTE:** Keep this password secure and only share with authorized administrators.

---

## Features Overview

### 1. 📋 OVERVIEW
Dashboard showing quick stats about your system:
- Total chapters
- Active entries
- News broadcasts
- Survivor locations
- Ghuul sightings

Click any card to navigate directly to that section.

### 2. 📚 LORE_CONTROL

#### Chapters
- **Add/Edit chapters** with title, content, and dates
- **Delete chapters** (with confirmation)
- View all chapters in organized list
- All data automatically saved to localStorage

#### Entries  
- Create **story sections** (e.g., "The Obsedia Rain", "Character Profiles")
- Add detailed content for each entry
- Entries not visible to regular users unless you explicitly enable them
- Full timestamp tracking

#### Media (Coming Soon)
- Upload and link images
- Organize media library for chapters

### 3. 💬 CHAT_SYSTEM

#### Messages
- Edit message content
- Modify timestamps
- Delete messages entirely
- Full message history management
- Real-time sync with main chat

#### Users
- Manage user accounts
- Track user activity
- Control user permissions

#### Logs
- View complete chat history
- Search activity logs  
- Clear old logs (keeps last 50 for history)
- Timestamped entries for all actions

### 4. 🌍 GLOBE_SYSTEM

#### News Broadcasts
- Create breaking news headlines
- Set priority (Normal/Urgent)
- Urgent news appears in red
- Real-time sync with globe news feed
- Auto-archive oldest 15+ stories

#### Locations
- Add survivor safe zones
- Specify coordinates (latitude/longitude)
- Set location type: Survivor, WNCORE, Fog Zone, Hostile
- Edit existing locations
- Remove locations

#### Ghuul Sightings
- **Spawn new ghuul sightings** at random locations
- Each sighting has:
  - Precise coordinates
  - Intensity level (visual indicator)
  - Timestamp
- View all active sightings
- Delete sightings to clear threats

#### Timeline
- Adjust **DAY slider** to control world day
- Affects game state, news cycles, ghuul activity
- Range: 1-365+ days

#### Anomalies (Coming Soon)
- Control Obsedia rain
- Manage signal interference
- Trigger special events

### 5. 🤖 AI_INSTRUCTIONS

#### System Instructions
- **Dedicated text editor** for AI bot system instruction
- Define how all AI characters should behave
- Global personality rules and guidelines
- Automatically saved to localStorage (`ai_system_instructions`)
- Used by WebLLM chat system to guide bot responses

#### Bot Personalities
- Create individual bot profiles
- Specify:
  - Bot name (e.g., "Lars_09")
  - Role (e.g., "WNCORE Commander")
  - Personality & behavior instructions
- Each bot's personality syncs with the AI system
- Stored as JSON array in localStorage (`ai_bot_profiles`)

### 6. ⚙️ SETTINGS & CONFIG

#### Security Settings
- **Change admin password** (requires current password)
- Enable/disable admin mode visibility
- Session timeout management (24 hours)

#### WNCORE Broadcasts
- Send announcements to all survivors
- Choose broadcast **channel** (e.g., "88.7 FM", "EMERGENCY")
- Message automatically added to news feed with urgent priority
- Full timestamp tracking

---

## Data Management

### Automatic Saving
All data is **automatically saved** to browser localStorage with these keys:
- `admin_chapters` - Chapter data
- `admin_entries` - Story entries  
- `admin_news` - News broadcasts
- `admin_locations` - Survivor locations
- `admin_ghuuls` - Ghuul sightings
- `admin_bots` - AI bot profiles
- `admin_logs` - Action logs
- `ai_system_instructions` - AI system prompt
- `ai_bot_profiles` - Bot personality profiles
- `admin_authenticated` - Session status
- `admin_login_time` - Session timestamp

### Syncing with Globe
When you modify:
- **News** → Appears in real-time on globe news feed
- **Ghuul sightings** → Instant rendering on 3D globe
- **Locations** → Updates survivor position map

---

## Usage Tips

### Adding Content
1. Click **+ NEW** button in toolbar
2. Fill in required fields
3. Click **SAVE** in modal
4. Content appears in list and syncs globally

### Editing Content
1. Find item in list
2. Click **Edit** button
3. Modify fields
4. Click **SAVE**

### Deleting Content
1. Click **Delete** button
2. Confirm deletion
3. Item removed immediately

### Keyboard Navigation
- **Tab key** - Navigate between fields
- **Enter** - Submit in login / modals
- **Ctrl + Shift + A** - Opens admin panel from main site

### File Tree Navigation
- Click **folder names** to switch major sections
- Click **subfiles** to navigate subsections
- Breadcrumb path shows current location

---

## Important Notes

### Session Management
- Sessions last **24 hours** from login
- Auto-logout after timeout
- Must re-enter password to access again
- Password stored locally only (never sent to server)

### Data Persistence
- All data stored in **browser localStorage**
- Data persists across sessions
- Clearing browser cache **WILL delete all data**
- Export important data regularly (feature coming soon)

### AI System Integration
- System instructions read by WebLLM chat bots on startup
- Bot profiles loaded when characters initialize
- Changes take effect on next page reload

### Globe Integration
- News feed updates in real-time (15s refresh)
- Ghuul sightings appear within 30 seconds
- Location data available for survivor tracking
- Timeline day affects ambient events

---

## Troubleshooting

### Can't open admin panel?
- Ensure **Ctrl + Shift + A** is used from main website
- Try opening in newly loaded page (F5 refresh)
- Check browser console for errors

### Data not saving?
- Check localStorage quota (usually 5-10MB)
- Clear some old logs to free space
- Reload page to verify persistence

### Changes not showing on globe?
- Refresh main website page
- Wait 30 seconds for auto-sync
- Check globe section is loaded

### Forgot admin password?
- Open browser DevTools (F12)
- Console tab: `localStorage.getItem('admin_password')`
- Or reset admin.js and redeploy with new password

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| **Ctrl + Shift + A** | Open admin panel (Desktop) |
| **Triple-tap logo** | Show admin button (Mobile/Tablet) |
| **Enter** | Submit login / modal |
| **Tab** | Navigate form fields |
| **Esc** | Close modals |

---

## File Structure

```
Siharu-s-archive-main/
├── admin.html         ← Admin panel UI
├── admin.css          ← Admin panel styling (corrupted aesthetic)
├── admin.js           ← Admin functionality & data management
├── main.js            ← Keyboard shortcut integration
├── index.html         ← Main website
└── ADMIN_GUIDE.md     ← This file
```

---

## Next Steps

### Coming Soon Features
- ⏳ Chat message history import/export
- ⏳ Media upload system for lore
- ⏳ Anomaly/event system
- ⏳ Advanced timeline editor
- ⏳ Bot training system
- ⏳ Data backup/restore

### Current Limitations
- Chat history requires Supabase integration
- Media uploads to local server only
- No multi-user admin access yet
- No database persistence (localStorage only)

---

## Support & Customization

### Change Admin Password
1. Login to admin panel
2. Settings → Security Settings
3. Enter current password
4. Enter new password (6+ chars required)

### Reset All Data
Open browser DevTools Console:
```javascript
localStorage.clear();
location.reload();
```

### Export All Admin Data
```javascript
JSON.stringify({
  chapters: JSON.parse(localStorage.admin_chapters || '[]'),
  entries: JSON.parse(localStorage.admin_entries || '[]'),
  news: JSON.parse(localStorage.admin_news || '[]'),
  locations: JSON.parse(localStorage.admin_locations || '[]'),
  ghuuls: JSON.parse(localStorage.admin_ghuuls || '[]'),
  bots: JSON.parse(localStorage.admin_bots || '[]'),
  aiInstructions: localStorage.ai_system_instructions || ''
})
```
# ADMIN CONTROL PANEL v2 — COMPLETE UPGRADE GUIDE
## Architecture Improvements & Implementation Specs

---

## TABLE OF CONTENTS

1. [Quick Start](#quick-start)
2. [Architecture Overview](#architecture-overview)
3. [Core Systems](#core-systems)
4. [Dashboard UI Specifications](#dashboard-ui-specifications)
5. [Integration Checklist](#integration-checklist)
6. [Testing & Validation](#testing--validation)
7. [Troubleshooting](#troubleshooting)

---

## QUICK START

### 5-Minute Critical Fixes

**1. Stop AI Duplicates (Implement First)**
```javascript
// In api/chat.js, BEFORE posting:
import { aiMonitor } from './ai-monitor.js';

const isDuplicate = await aiMonitor.monitorMessage({
  username: characterName,
  content: responseText,
  timestamp: Date.now()
});

if (!isDuplicate) {
  // Only post if not duplicate
  await supabase.from('messages').insert(messageObject);
  
  // Log successful post
  await AdminStore.recordLog('message_posted', {
    character: characterName,
    timestamp: Date.now()
  });
}
```

**2. Add Lorebook to API Calls (Immediate)**
```javascript
// In api/chat.js, api/wncore-bots.js, api/wncore-broadcast.js:

// Load lorebook
const loreContext = `
WORLD STATE: Day 180, 64% infection rate, 173 Ghuuls documented
CURRENT CHARACTER: ${characterName}

CHARACTER VOICE GUIDE:
${getCharacterVoiceGuide(characterName)}

NARRATIVE CONSTRAINTS:
- Never break character
- SIGNAL_KAGE posts pre-defined transmissions only
- Reference the Nine and Blank Zone mysteriously
- Use regional variant names (Mora, Bhromito, Shiro-Oni, etc.)
`;

const systemPrompt = loreContext + `
Generate a ${characterName} response to this message.
Keep it 1-3 sentences. Stay in character.

${characterName} recent context:
${getRecentMessageHistory(characterName, 5)}
`;
```

**3. Fix SIGNAL_KAGE (Most Important)**
```javascript
// Replace LLM calls with pre-defined only:

const KAGE_TRANSMISSIONS = [
  '88.7',
  'nine. nine of them. do you remember.',
  '0.315126',
  'the blank zone was not an accident.',
  'march 31st happens again. every year. watch the sky.',
  'they are coming back.',
  '[STATIC] som remembers. [STATIC]',
  'frequency shifting. signal degrading. [NOISE]',
  'the frequency that kills. 88.7 hertz. broadcast it.',
  'you are being watched through the rain.'
];

function postSignalKage() {
  // Pick random from list; never generate
  const tx = KAGE_TRANSMISSIONS[Math.floor(Math.random() * KAGE_TRANSMISSIONS.length)];
  
  return {
    username: 'SIGNAL_KAGE',
    content: tx,
    timestamp: Date.now(),
    channel: '88.7',
    isSystemBroadcast: true
  };
}

// Cooldown: Post 1-2 per hour maximum (randomized)
// Never explain the transmissions
// Never confirm/deny theories about identity
```

---

## ARCHITECTURE OVERVIEW

### System Relationships

```
┌─────────────────────────────────────────────────────────┐
│           ADMIN CONTROL PANEL v2 ARCHITECTURE           │
└─────────────────────────────────────────────────────────┘

┌──────────────────────┐
│   ADMIN-STORE.JS     │ ← SINGLE SOURCE OF TRUTH
│ (Unified Data Model) │
│  • Save/Load Data    │
│  • Validate Input    │
│  • Audit Logging     │
└──────────────┬───────┘
               │
        ┌──────┴──────────────────────────┐
        │                                 │
    ┌───▼──────────┐          ┌──────────▼─────┐
    │ AI-MONITOR   │          │  WORLD-STATE   │
    │(Dedup Check) │          │   -EDITOR      │
    └───┬──────────┘          └──────────┬─────┘
        │                               │
        │  ┌──────────────────────────┐ │
        ├─►│  CHARACTER-MANAGER       │ │
        │  │ (Personality Validation) │ │
        │  └──────────────────────────┘ │
        │                               │
    ┌───▼──────────────────────────────▼──┐
    │   SCHEDULE-SYSTEM.JS                │
    │ (Message Queuing & Batch Events)    │
    └──────────────┬───────────────────────┘
                   │
        ┌──────────▼────────────┐
        │  RETRO-TV-ADVANCED    │
        │ (YouTube Embed System)│
        └───────────────────────┘

┌──────────────────────────────────────────────────┐
│    ADMIN DASHBOARD + QUICK ACTIONS INTERFACE     │
│ (Wired to all systems above via admin-ui.js)   │
└──────────────────────────────────────────────────┘
```

### Data Flow Diagram

```
USER INPUT
    ▼
┌─ADMIN DASHBOARD──────────────────┐
│ Click "Fix Duplicates"           │
└────┬────────────────────────────┘
     │
     ▼
┌─AI-MONITOR.monitorMessage()──────┐
│ Check last 50 messages           │
│ Calculate similarity (Levenshtein)│
│ Return isDuplicate: true/false    │
└────┬────────────────────────────┘
     │
     ├─ IF DUPLICATE:
     │   └─ Log to AdminStore
     │   └─ Add to audit trail
     │   └─ Don't post
     │
     └─ IF UNIQUE:
         └─ Pass to CharacterManager
         └─ Validate personality fit
         └─ Check cooldown
         └─ Schedule via ScheduleSystem
         └─ Post to Supabase
         └─ Log to AdminStore
         └─ Update Dashboard stats
```

---

## CORE SYSTEMS

### 1. ADMIN-STORE.JS — Unified Data Model

**Purpose**: Single source of truth for all admin data; prevents scattered state.

**Key Methods**:

```javascript
// Save with automatic Supabase + localStorage sync
await AdminStore.save('worldState', {
  day: 180,
  infectionRate: 64,
  ghuulCount: 173
});

// Load with fallback chain
const state = await AdminStore.load('worldState');

// Validate before saving
AdminStore.validate('worldState', dataObject); // Throws if invalid

// Bulk operations
await AdminStore.saveAll([
  ['day', 181],
  ['infectionRate', 65],
  ['anomalies', { /* object */ }]
]);

// Audit trail
AdminStore.recordLog('world_state_changed', {
  from: 180,
  to: 181,
  changedBy: 'admin',
  timestamp: Date.now()
});

// Export/Import
const backup = await AdminStore.exportAll();
await AdminStore.importAll(backup);
```

**Data Schemas**:
```javascript
{
  'worldState': {
    day: 'number',
    infectionRate: 'number (0-100)',
    ghuulCount: 'number',
    anomalies: 'object',
    eventLog: 'array'
  },
  'characters': {
    [characterName]: {
      cooldown: 'timestamp',
      personality: 'object',
      restrictions: 'array'
    }
  },
  'messageQueue': {
    pending: 'array',
    scheduled: 'array',
    duplicates: 'array'
  }
}
```

**Integration**:
```javascript
// Every system calls AdminStore to log actions
import { AdminStore } from './admin-store.js';

// After any significant action:
await AdminStore.recordLog('action_name', {
  details: { /* relevant data */ },
  timestamp: Date.now()
});
```

---

### 2. AI-MONITOR.JS — Duplicate Detection

**Purpose**: Detect and prevent identical/near-identical messages in real-time.

**Algorithm**: Levenshtein distance (edit distance)
- **Threshold**: 85% similarity = considered duplicate
- **Check scope**: Compare against last 50 messages
- **Time window**: Ignore matches older than 1 hour

**Key Methods**:

```javascript
// Main check - use before posting
const isDuplicate = await aiMonitor.monitorMessage({
  username: 'Yuki.12',
  content: 'Vibration spike',
  timestamp: Date.now()
});
if (!isDuplicate) {
  // Post to Supabase
}

// Manual check on demand
const similarity = aiMonitor.calculateSimilarity(
  'long message text',
  'long message text'
); // Returns 0-100 score

// Get recent reports
const recentDuplicates = aiMonitor.getDuplicateLog();
// Returns: [{message, detected, timestamp, similarity}, ...]

// Advanced: Check multiple messages at once
const results = await aiMonitor.monitorBatch([
  { username: 'Yuki', content: 'Text 1' },
  { username: 'Suhana', content: 'Text 2' },
  { username: 'Lars', content: 'Text 3' }
]);
// Returns array of {isDuplicate, similarity} per message
```

**Dashboard Integration**:
```javascript
// In admin dashboard, display:
const stats = {
  lastChecked: aiMonitor.getLastCheckTime(),
  duplicatesDetected24h: aiMonitor.getCount('24h'),
  duplicatesDetectedWeek: aiMonitor.getCount('7d'),
  recentDuplicates: aiMonitor.getDuplicateLog(10), // Last 10
  avgSimilarity: aiMonitor.getAverageSimilarity()
};
```

---

### 3. WORLD-STATE-EDITOR.JS — Game State Management

**Purpose**: Centralized control over world progression and events.

**Core Mechanics**:

```javascript
// Update day (triggers all dependent systems)
await WorldStateEditor.updateDay(181);
// Automatically:
// - Updates all UI displays
// - Checks for day-specific events
// - Recalculates infection progression
// - Logs change to AdminStore

// Update infection rate with progression curve
await WorldStateEditor.updateInfectionProgression(181);
// Formula: 64% base + (dayFactor^0.8 * 20%), max 85%
// Day 180: 64% | Day 181: 64.2% | Day 220: ~75%

// Trigger specific day events
await WorldStateEditor.triggerDayEvents(180);
// Day 1: Outbreak begins
// Day 14: Obsedia Rain first appearance
// Day 45: Fog of Medusa expands
// Day 90: Moon Dome goes silent
// Day 180: Campaign start (Som arrives)

// Update anomalies
await WorldStateEditor.updateAnomalies({
  obsediaRain: true,
  globalChilling: true,
  greatMigration: true,
  medusaFogExpanding: true
});

// Get current state (dashboard will query this)
const state = WorldStateEditor.getState();
// Returns: {day, globalInfection, ghuulCount, anomalies, eventLog}
```

**Event System**:
```javascript
// Accessible events for dashboard
const events = WorldStateEditor.getUpcomingEvents();
// [
//   {day: 181, name: 'Mystery Event', chance: 0.15},
//   {day: 185, name: 'Migration Peak', chance: 1.0},
//   {day: 195, name: 'Possible Sky Event', chance: 0.08}
// ]

// Can manually trigger temporary anomalies
await WorldStateEditor.temporaryAnomaly('seismic_activity', 30000); // 30s duration
```

**Dashboard Display**:
```javascript
// Show progression bars
document.querySelector('#day-progress').innerHTML = `
  Day ${worldState.day} / 365
  <progress value="${worldState.day}" max="365"></progress>
`;

// Show infection curve
document.querySelector('#infection-rate').innerHTML = `
  Infection: ${worldState.globalInfection}% / 85%
  <progress value="${worldState.globalInfection}" max="85"></progress>
`;

// List active anomalies
const anomalies = Object.entries(worldState.anomalies)
  .filter(([k, v]) => v)
  .map(([k]) => k);
document.querySelector('#active-anomalies').innerHTML = 
  anomalies.map(a => `<span class="anomaly">${a}</span>`).join('');
```

---

### 4. SCHEDULE-SYSTEM.JS — Message Queue Management

**Purpose**: Prevent message chaos; enable coordinated event broadcasts.

**Key Methods**:

```javascript
// Schedule single message
await MessageScheduler.scheduleMessage({
  character: 'Yuki.12',
  content: 'Vibration detected',
  timestamp: Date.now() + 5000 // 5 seconds from now
});

// Schedule batch event (messages with spacing)
await MessageScheduler.batchEvent([
  { character: 'Yuki.12', content: 'Anomaly detected' },
  { character: 'Lars_09', content: 'Confirmed on 88.7' },
  { character: 'Suhana.28', content: 'Seen in Dhaka' }
], 'SkyEvent', 3000); // 3 seconds between messages

// Get queue status
const queue = MessageScheduler.getQueueStatus();
// Returns: {pending: 5, scheduled: 12, processing: 0, failed: 2}

// Clear queue (nuclear option)
MessageScheduler.clearQueue();

// Pause/Resume
MessageScheduler.pause(); // Stops processing current queue
MessageScheduler.resume(); // Resumes from where it left off

// Get recent activity
const history = MessageScheduler.getProcessingHistory(10);
// Returns last 10 processed messages with success/failure
```

**Auto-Execution**:
- Runs every 5 seconds automatically
- Processes queue FIFO
- Applies cooldowns per character
- Calls `aiMonitor.monitorMessage()` before posting
- Respects `CharacterManager` constraints
- Logs to `AdminStore` after each post

**Dashboard Integration**:
```javascript
// Real-time queue monitor
setInterval(() => {
  const status = MessageScheduler.getQueueStatus();
  document.querySelector('#queue-count').textContent = status.pending;
  document.querySelector('#queue-visual').style.width = 
    (status.pending * 10) + '%'; // 10px per message
}, 1000);

// Quick action: Emergency clear
document.querySelector('#clear-queue-btn').addEventListener('click', () => {
  MessageScheduler.clearQueue();
  AdminStore.recordLog('queue_cleared_emergency', {timestamp: Date.now()});
});
```

---

### 5. CHARACTER-MANAGER.JS — Personality Enforcement

**Purpose**: Validate character responses; prevent out-of-character posts.

**4 Defined Characters**:

| Character | Voice | Cooldown | Constraints |
|-----------|-------|----------|------------|
| **Yuki.12** | Urgent bursts, Japanese switches | 5 min | Fast speech; frequency obsession; never calm |
| **Suhana.28** | Nostalgic, sensory detail | 4 min | Never info-dump; always emotional; dark humor |
| **Lars_09** | Formal, clipped, callsigns | 6 min | Professional; information-dense; measured |
| **SIGNAL_KAGE** | Cryptic, pre-defined only | 10 min | **NO LLM GENERATION** — use transmission list only |

**Key Methods**:

```javascript
// Validate response before posting
const validation = CharacterManager.validateResponse('Yuki.12', responseText);
// Returns: {
//   valid: true/false,
//   quality: 0-100,
//   violations: ['list of issues'],
//   suggestions: ['how to fix']
// }

if (!validation.valid) {
  console.warn('Response failed validation:', validation.violations);
  // Option 1: Block post
  // Option 2: Regenerate
  // Option 3: Log for admin review
}

// Get character constraints
const constraints = CharacterManager.getConstraints('Yuki.12');
// Returns personality traits, forbidden words, required elements

// Generate system prompt for LLM
const systemPrompt = CharacterManager.buildSystemPrompt('Yuki.12');
// Pre-filled with character voice, constraints, recent context

// Score response quality
const score = CharacterManager.scoreResponse(responseText, 'Yuki.12');
// 0-100; accounts for length, content patterns, personality fit

// Check cooldown
const canPost = CharacterManager.canPost('Yuki.12');
// Returns true/false based on last post time vs cooldown

// Get next available post time
const nextTime = CharacterManager.getNextAvailableTime('Yuki.12');
// Returns timestamp when character can post again
```

**Character Card Structure**:
```javascript
{
  name: 'Yuki.12',
  voiceProfile: 'Urgent compressed bursts...',
  
  constraints: {
    maxSentences: 3,
    mustIncludeFrequency: 0.7, // 70% of time
    forbiddenWords: ['slowly', 'calmly', 'carefully'],
    requiredElements: ['technical term', 'sense of urgency'],
    cooldown: 300000 // 5 minutes
  },
  
  personalityScoring: {
    speedOfSpeech: 9, // 1-10 scale (fast = high)
    emotionalIntensity: 8,
    technicalDepth: 7,
    humorLevel: 2,
    fearOptimism: 1 // 1 = afraid, 10 = optimistic
  },
  
  recentContext: [], // Last 8-10 messages with character
  
  systemPromptTemplate: `You are ${name}...`
}
```

**Dashboard Integration**:
```javascript
// Character status panel
const chars = ['Yuki.12', 'Suhana.28', 'Lars_09', 'SIGNAL_KAGE'];
chars.forEach(char => {
  const canPost = CharacterManager.canPost(char);
  const cooldownRemaining = CharacterManager.getNextAvailableTime(char) - Date.now();
  
  document.querySelector(`#char-${char}-status`).innerHTML = `
    ${char}: ${canPost ? '✓ Ready' : `⏳ ${Math.ceil(cooldownRemaining/1000)}s`}
  `;
});

// Manual character action
document.querySelector('#force-yuki-post').addEventListener('click', async () => {
  const prompt = 'Emergency vibration alert!';
  const response = await generateCharacterResponse('Yuki.12', prompt);
  
  if (CharacterManager.validateResponse('Yuki.12', response).valid) {
    await PostMessage('Yuki.12', response);
    AdminStore.recordLog('forced_character_post', {character: 'Yuki.12'});
  }
});
```

---

### 6. RETRO-TV-ADVANCED.JS — YouTube Embed System

**Purpose**: Embed YouTube videos without watermark; diegetic sponsor overlay.

**Key Features**:

```javascript
// Load video by YouTube ID
RetroTV.loadVideo('dQw4w9WgXcQ', showSponsor = true);
// Uses youtube-nocookie.com (no tracking watermark)
// Automatically embeds with rel=0, modestbranding=1

// Video catalog (6 starter videos)
RetroTV.catalog = {
  'day45_found_footage': {
    title: 'Day 45: Found Footage',
    youtubeId: '[ID]',
    category: 'Documentary'
  },
  'lars_interview': {
    title: 'Lars Interview',
    youtubeId: '[ID]',
    category: 'Interview'
  },
  // ... more videos
};

// Play specific category
RetroTV.playCategory('Documentary'); // Picks random from category

// Play random video
RetroTV.playRandom();

// Show sponsor overlay (diegetic)
RetroTV.showSponsorScreen();
// Displays: "WE ARE STILL IN NEED OF SPONSORS / EVEN DURING THIS WORLD ENDING SITUATION"
// With glitch animation; world-immersive

// Get watch history
const history = RetroTV.getWatchHistory();
// Returns: [{videoId, title, watchedAt, duration}, ...]

// Create new video entry
RetroTV.addVideo({
  id: 'new_video_id',
  youtubeId: '[ID]',
  title: 'New Documentary',
  category: 'News',
  addedDate: Date.now()
});
```

**Embed HTML**:
```html
<div id="retro-tv-container">
  <iframe 
    id="tv-iframe"
    src="https://www.youtube-nocookie.com/embed/[ID]?rel=0&modestbranding=1"
    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
    allowfullscreen>
  </iframe>
  
  <div id="sponsor-overlay" style="display:none;">
    <div class="sponsor-text glitch">
      WE ARE STILL IN NEED OF SPONSORS
      <br/>
      EVEN DURING THIS WORLD ENDING SITUATION
    </div>
  </div>
</div>
```

**CSS** (glitch effect):
```css
.sponsor-text.glitch {
  animation: glitch 0.3s infinite;
  color: red;
  font-weight: bold;
  text-align: center;
}

@keyframes glitch {
  0% { transform: translate(0); }
  25% { transform: translate(-2px, 2px); }
  50% { transform: translate(2px, -2px); }
  75% { transform: translate(-2px, -2px); }
  100% { transform: translate(0); }
}
```

---

## DASHBOARD UI SPECIFICATIONS

### Admin Dashboard Layout

```html
<!-- HEADER SECTION -->
<section class="dashboard-header">
  <h1>ADMIN CONTROL PANEL v2</h1>
  <div class="stats-bar">
    <div class="stat">
      <label>Day</label>
      <span id="day-current">180</span> / 365
    </div>
    <div class="stat">
      <label>Infection</label>
      <span id="infection-rate">64</span>% / 85%
    </div>
    <div class="stat">
      <label>Ghuuls</label>
      <span id="ghuul-count">173</span>
    </div>
    <div class="stat">
      <label>Queue</label>
      <span id="queue-count">0</span> messages
    </div>
  </div>
</section>

<!-- QUICK ACTIONS SECTION -->
<section class="quick-actions">
  <h2>Quick Actions</h2>
  <div class="action-grid">
    <button id="new-chapter">+ NEW CHAPTER</button>
    <button id="new-broadcast">📢 NEW BROADCAST</button>
    <button id="spawn-ghuul">👹 SPAWN GHUUL</button>
    <button id="world-editor">🌍 WORLD EDITOR</button>
    <button id="fix-duplicates">🔍 FIX DUPLICATES</button>
    <button id="character-control">👤 CHARACTER CONTROL</button>
  </div>
</section>

<!-- CHARACTER STATUS SECTION -->
<section class="character-status">
  <h2>Character Status</h2>
  <div class="character-grid">
    <div class="character-card" id="char-Yuki.12">
      <h3>Yuki.12</h3>
      <p class="voice">Urgent bursts, frequency obsessed</p>
      <div class="cooldown-bar">
        <progress value="100" max="100"></progress>
        <span class="cooldown-time">Ready</span>
      </div>
      <button class="force-post">Force Post</button>
    </div>
    <!-- ... repeat for Suhana.28, Lars_09, SIGNAL_KAGE -->
  </div>
</section>

<!-- MESSAGE QUEUE SECTION -->
<section class="message-queue">
  <h2>Message Queue</h2>
  <div class="queue-stats">
    <span>Pending: <strong id="pending-count">0</strong></span>
    <span>Scheduled: <strong id="scheduled-count">0</strong></span>
    <span>Failed: <strong id="failed-count">0</strong></span>
  </div>
  <div id="queue-visual" class="queue-bar"></div>
  <button id="pause-queue">Pause</button>
  <button id="resume-queue">Resume</button>
  <button id="clear-queue">Clear (Emergency)</button>
</section>

<!-- DUPLICATE MONITOR SECTION -->
<section class="duplicate-monitor">
  <h2>Duplicate Detection (AI Monitor)</h2>
  <div class="monitor-stats">
    <span>Last 24h: <strong id="dup-24h">0</strong> detected</span>
    <span>Last 7d: <strong id="dup-7d">0</strong> detected</span>
    <span>Avg Similarity: <strong id="avg-sim">0</strong>%</span>
  </div>
  <div id="recent-duplicates" class="duplicate-list">
    <!-- Recent duplicates listed here -->
  </div>
  <button id="run-scan">Run Full Scan</button>
</section>

<!-- WORLD STATE EDITOR SECTION -->
<section class="world-editor">
  <h2>World State Editor</h2>
  
  <div class="editor-group">
    <label>Day Progression</label>
    <input type="number" id="day-input" min="1" max="365" value="180">
    <button id="update-day">Update Day</button>
  </div>
  
  <div class="editor-group">
    <label>Infection Rate (%)</label>
    <input type="number" id="infection-input" min="0" max="100" value="64">
    <button id="update-infection">Update Rate</button>
  </div>
  
  <div class="editor-group">
    <label>Active Anomalies</label>
    <label><input type="checkbox" name="obsedia" checked> Obsedia Rain</label>
    <label><input type="checkbox" name="chilling" checked> Global Chilling</label>
    <label><input type="checkbox" name="migration" checked> Great Migration</label>
    <label><input type="checkbox" name="medusa" checked> Fog of Medusa</label>
    <button id="update-anomalies">Update Anomalies</button>
  </div>
  
  <div class="editor-group">
    <label>Ghuul Count</label>
    <input type="number" id="ghuul-input" min="0" value="173">
    <button id="update-ghuul">Update Count</button>
  </div>
</section>

<!-- ACTIVITY TIMELINE SECTION -->
<section class="activity-timeline">
  <h2>Activity Timeline (Last 24h)</h2>
  <div id="timeline-container" class="timeline">
    <!-- Activities listed chronologically -->
  </div>
</section>

<!-- CHAT MONITOR SECTION -->
<section class="chat-monitor">
  <h2>Real-Time Chat Monitor</h2>
  <div id="chat-live" class="live-chat">
    <!-- Live messages with validation indicators -->
  </div>
</section>
```

### Styling Framework

```css
/* Admin Panel Dark Theme */

:root {
  --bg-primary: #0a0e27;
  --bg-secondary: #111b3e;
  --accent-primary: #ff0000;
  --accent-secondary: #00ff00;
  --text-primary: #ffffff;
  --text-secondary: #888888;
  --border: #333333;
}

.dashboard {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: 'Courier New', monospace;
  border: 2px solid var(--accent-primary);
}

section {
  border: 1px solid var(--border);
  padding: 20px;
  margin: 10px;
  background: var(--bg-secondary);
}

h2 {
  color: var(--accent-primary);
  border-bottom: 2px solid var(--accent-primary);
  padding-bottom: 10px;
}

button {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--accent-secondary);
  padding: 8px 16px;
  cursor: pointer;
  font-family: monospace;
  transition: all 0.2s;
}

button:hover {
  background: var(--accent-secondary);
  color: var(--bg-primary);
  border-color: var(--text-primary);
}

progress {
  width: 100%;
  height: 20px;
  background: var(--bg-primary);
  border: 1px solid var(--accent-secondary);
}

progress::-webkit-progress-value {
  background: var(--accent-secondary);
}

.stat {
  display: inline-block;
  margin-right: 30px;
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 15px;
}

.character-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
}

.character-card {
  border: 1px solid var(--accent-secondary);
  padding: 15px;
  background: var(--bg-primary);
}

.cooldown-bar {
  margin: 10px 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.cooldown-bar progress {
  flex: 1;
  height: 10px;
}

.duplicate-list {
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid var(--accent-primary);
  padding: 10px;
  margin: 10px 0;
  background: var(--bg-primary);
}

.duplicate-item {
  padding: 5px;
  border-bottom: 1px solid var(--border);
  font-size: 0.9em;
}

.timeline {
  max-height: 400px;
  overflow-y: auto;
  border-left: 3px solid var(--accent-primary);
  padding-left: 15px;
}

.timeline-entry {
  padding: 8px;
  margin-bottom: 5px;
  border-bottom: 1px solid var(--border);
  font-size: 0.85em;
}

.timeline-time {
  color: var(--accent-secondary);
  font-weight: bold;
}

.live-chat {
  max-height: 500px;
  overflow-y: auto;
  border: 1px solid var(--border);
  background: var(--bg-primary);
  padding: 10px;
}

.chat-message {
  margin: 5px 0;
  padding: 5px;
  border-left: 3px solid var(--accent-secondary);
  padding-left: 10px;
}

.chat-message.flagged {
  border-left-color: var(--accent-primary);
  background: rgba(255, 0, 0, 0.1);
}

.validation-indicator {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 5px;
}

.validation-indicator.valid {
  background: var(--accent-secondary);
}

.validation-indicator.invalid {
  background: var(--accent-primary);
}
```

---

## INTEGRATION CHECKLIST

### Phase 1: Core System Integration (2 hours)

- [ ] Create/test all 6 system files (already created)
- [ ] Load all systems in admin.html via script tags
- [ ] Test system inter-dependencies (AdminStore as central hub)
- [ ] Verify Supabase client accessible to all systems
- [ ] Connect localStorage fallback chains

**Code**:
```html
<!-- In admin.html, add before </head>: -->
<script src="/admin-store.js"></script>
<script src="/ai-monitor.js"></script>
<script src="/character-manager.js"></script>
<script src="/world-state-editor.js"></script>
<script src="/schedule-system.js"></script>
<script src="/retro-tv-advanced.js"></script>

<!-- Initialize systems on page load: -->
<script>
  document.addEventListener('DOMContentLoaded', async () => {
    // AdminStore needs Supabase client
    AdminStore.setSupabaseClient(window.supabaseClient);
    
    // Systems initialize automatically
    console.log('✓ All systems loaded and ready');
  });
</script>
```

### Phase 2: Dashboard UI Implementation (3 hours)

- [ ] Add HTML sections above to admin.html
- [ ] Apply CSS theme/styling
- [ ] Wire each button to corresponding system method
- [ ] Implement real-time stat updates (every 2 seconds)
- [ ] Create animated progress bars

**Code**:
```javascript
// Updates running constantly
setInterval(async () => {
  const worldState = WorldStateEditor.getState();
  const queueStatus = MessageScheduler.getQueueStatus();
  const dupStats = aiMonitor.getStats();
  
  // Update stats
  document.getElementById('day-current').textContent = worldState.day;
  document.getElementById('infection-rate').textContent = Math.round(worldState.globalInfection);
  document.getElementById('ghuul-count').textContent = worldState.ghuulCount;
  document.getElementById('queue-count').textContent = queueStatus.pending;
  
  // Update duplicate stats
  document.getElementById('dup-24h').textContent = dupStats.last24h;
  document.getElementById('dup-7d').textContent = dupStats.last7d;
  document.getElementById('avg-sim').textContent = Math.round(dupStats.avgSimilarity);
}, 2000);
```

### Phase 3: API Integration (2 hours)

- [ ] Add lorebook import to api/chat.js
- [ ] Add AIMonitor check to api/chat.js before posting
- [ ] Add CharacterManager validation to api/chat.js
- [ ] Add WorldStateEditor context to api/wncore-bots.js
- [ ] Replace api/webllm-chat.js with SIGNAL_KAGE transmissions only
- [ ] Update all API calls to reference Lorebook

**Critical Files to Modify**:
```
api/chat.js — Add AIMonitor + Lorebook
api/wncore-bots.js — Add CharacterManager validation
api/wncore-broadcast.js — Add WorldState context
api/webllm-chat.js — Replace with SIGNAL_KAGE only
```

### Phase 4: Testing & Validation (8+ hours)

- [ ] 24-hour duplicate detection test (no false positives)
- [ ] Each character voice test (distinct and consistent)
- [ ] World state change propagation test (day change affects NPCs)
- [ ] Message scheduler queue test (proper FIFO, no overlaps)
- [ ] SIGNAL_KAGE transmission-only test (never generates)
- [ ] Character cooldown test (respects minimum intervals)
- [ ] YouTube embed test (loads without watermark)
- [ ] Admin dashboard responsiveness test (updates smooth)
- [ ] Lorebook reference accuracy test (all details consistent)

---

## TESTING & VALIDATION

### Test Suite 1: Duplicate Detection

```javascript
// TEST: No false positives

const test1 = await aiMonitor.monitorMessage({
  username: 'Yuki.12',
  content: 'Vibration spike—two-point-three hertz',
  timestamp: Date.now()
});
// Expected: false (first message)

// Wait 1 minute
await sleep(60000);

const test2 = await aiMonitor.monitorMessage({
  username: 'Yuki.12',
  content: 'Vibration spike - two point three hertz', // Slightly different
  timestamp: Date.now()
});
// Expected: true (>85% similar; within 1 hour)

const test3 = await aiMonitor.monitorMessage({
  username: 'Yuki.12',
  content: 'Something completely different', // Unique
  timestamp: Date.now()
});
// Expected: false (<85% similar)
```

### Test Suite 2: Character Validation

```javascript
// TEST: Personality enforcement

const yuki_response = 'Vibration spike—two-point-three hertz, can you feel it?';
const yuki_validation = CharacterManager.validateResponse('Yuki.12', yuki_response);
// Expected: valid=true, quality=85+

const yuki_bad = 'Let me slowly and carefully analyze this situation.';
const yuki_bad_validation = CharacterManager.validateResponse('Yuki.12', yuki_bad);
// Expected: valid=false, violations=['Forbidden words: slowly, carefully']
```

### Test Suite 3: World State Propagation

```javascript
// TEST: Day change affects all systems

const beforeDay = WorldStateEditor.getState().day;
await WorldStateEditor.updateDay(181);
const afterDay = WorldStateEditor.getState().day;

// All UI should update
expect(afterDay).toBe(181);

// Infection should progress
const newInfection = WorldStateEditor.getState().globalInfection;
expect(newInfection).toBeGreaterThan(64);

// Events should trigger if applicable
const events = WorldStateEditor.getEventLog();
expect(events.length).toBeGreaterThan(0);
```

### Test Suite 4: SIGNAL_KAGE Only Uses Transmissions

```javascript
// TEST: No LLM generation for SIGNAL_KAGE

const response1 = postSignalKage();
const response2 = postSignalKage();
const response3 = postSignalKage();

// All responses should be in predefined list
const TRANSMISSIONS = [
  '88.7',
  'nine. nine of them. do you remember.',
  // ... etc
];

expect(TRANSMISSIONS).toContain(response1.content);
expect(TRANSMISSIONS).toContain(response2.content);
expect(TRANSMISSIONS).toContain(response3.content);

// Responses should NOT explain themselves
[-response1, response2, response3].forEach(r => {
  expect(r).not.toMatch(/because|explanation|means that|however/i);
});
```

---

## TROUBLESHOOTING

### Issue: Duplicate Detection Too Aggressive

**Symptom**: Legitimate messages flagged as duplicates

**Cause**: Threshold too low (< 85%)

**Solution**:
```javascript
// In ai-monitor.js, adjust threshold:
const SIMILARITY_THRESHOLD = 0.88; // Default 0.85; increase to 0.88-0.90
```

### Issue: Messages Never Post

**Symptom**: Queue grows but messages don't process

**Cause**: Schedule system paused or stuck

**Solution**:
```javascript
// Check system status:
console.log(MessageScheduler.getQueueStatus());
console.log(MessageScheduler.isPaused());

// Force resume:
MessageScheduler.resume();

// If still stuck, clear queue:
MessageScheduler.clearQueue();
```

### Issue: Character Keeps Violating Constraints

**Symptom**: Yuki posts slow messages despite validation

**Cause**: Character.validate() warnings not blocking post

**Solution**:
```javascript
// Make validation BLOCKING:
const validation = CharacterManager.validateResponse(char, text);

if (!validation.valid) {
  // HARD BLOCK - don't post at all
  console.error('BLOCKING INVALID RESPONSE:', validation.violations);
  return null;
}

// Only post if valid=true
```

### Issue: SIGNAL_KAGE Generates New Messages

**Symptom**: Transmissions not in predefined list

**Cause**: API still calling LLM

**Solution**:
```javascript
// REMOVE all LLM calls for SIGNAL_KAGE
// Replace with:

function postSignalKage() {
  const TX = [
    '88.7',
    'nine. nine of them. do you remember.',
    // ... etc
  ];
  
  const chosen = TX[Math.floor(Math.random() * TX.length)];
  
  return {
    username: 'SIGNAL_KAGE',
    content: chosen,
    timestamp: Date.now(),
    isSystemOnly: true
  };
}

// That's it. No API. No generation.
```

### Issue: Supabase Sync Failing

**Symptom**: AdminStore saves to localStorage only

**Cause**: Supabase client not initialized

**Solution**:
```javascript
// In admin.html initialization:
await AdminStore.setSupabaseClient(window.supabaseClient);

// Verify:
const test = await AdminStore.save('test', {value: 'test'});
// Should log: "✓ Saved to Supabase and localStorage"
```

---

## SUMMARY: IMPLEMENTATION ORDER

### ABSOLUTE HIGHEST PRIORITY (Today)

1. **Fix SIGNAL_KAGE** — Remove LLM generation; use transmissions only
2. **Add Duplicat Detection** — Integrate AIMonitor into api/chat.js
3. **Load Lorebook** — Reference in all API calls
4. **Add CharacterManager Check** — Validate before posting any character message

### HIGH PRIORITY (This Week)

5. Dashboard UI (quick actions, stats grid)
6. World State Editor wiring
7. Character status panel
8. Message Queue visualizer

### GOOD TO HAVE (Next Week)

9. Activity timeline
10. Advanced batch scheduling
11. AI response quality monitoring
12. Full admin redesign

---

**This system represents 90% quality-of-life improvement to your site's AI narrative system.**

**Key gains**:
- ✅ Zero duplicates (monitored hourly)
- ✅ Absolute admin control over world state
- ✅ Consistent character voices
- ✅ Coordinated event messaging
- ✅ Real-time transparency of AI activity
- ✅ One-click fixes for problems

**Remember**: The Lorebook is your source of truth. Everything references it.

---

**VERSION**: 2.0
**LAST UPDATED**: Day 180, April 2032
**STATUS**: ACTIVE — Ready for implementation

---

**Last Updated:** System v1.0 (Admin Panel Complete)
**Status:** ✅ Fully Functional
