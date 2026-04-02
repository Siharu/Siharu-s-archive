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

---

**Last Updated:** System v1.0 (Admin Panel Complete)
**Status:** ✅ Fully Functional
