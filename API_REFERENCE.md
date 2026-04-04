# API ENDPOINTS REFERENCE

Secure API endpoints for WNCORE Archive v4

---

## Authentication & Admin

### POST /api/auth/verify
**Purpose:** Verify admin password and get session token
**For:** Admin login screen

**Request:**
```json
{
  "password": "YourPassword123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "token": "session_abc123def456",
  "expiresIn": 1800
}
```

**Error Responses:**
- 400: `{error: "Password required"}`
- 401: `{error: "Invalid password"}`
- 500: `{error: "Authentication failed"}`

**Usage (Browser):**
```javascript
fetch('/api/auth/verify', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({password: 'MyPassword'})
}).then(r => r.json()).then(data => {
  if (data.success) {
    localStorage.setItem('admin_session', data.token);
    console.log('Logged in for', data.expiresIn, 'seconds');
  }
});
```

---

### POST /api/auth/change-password
**Purpose:** Change admin password (requires current password verification)
**For:** Admin password management

**Request:**
```json
{
  "currentPassword": "OldPassword123",
  "newPassword": "NewPassword456",
  "token": "session_abc123def456"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Password changed successfully",
  "instruction": "Update ADMIN_PASSWORD_HASH in Vercel and redeploy",
  "newHash": "$2b$12$..."
}
```

**Error Responses:**
- 400: `{error: "Missing required fields"}` or `{error: "Password must be at least 12 characters"}`
- 401: `{error: "Unauthorized"}` or `{error: "Current password incorrect"}`
- 500: `{error: "Password change failed"}`

**Usage (Browser):**
```javascript
fetch('/api/auth/change-password', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    currentPassword: 'OldPassword',
    newPassword: 'NewPassword',
    token: localStorage.getItem('wncore_session')
  })
}).then(r => r.json()).then(data => {
  if (data.success) {
    alert('Password changed. Update ADMIN_PASSWORD_HASH in Vercel with: ' + data.newHash);
  }
});
```

---

### GET /api/public-config
**Purpose:** Fetch safe public configuration
**For:** Browser to load Subabase config on page load
**Security:** NO secrets exposed, safe for public consumption

**Request:**
```
GET https://your-domain.com/api/public-config
```

**Success Response (200):**
```json
{
  "supabase": {
    "url": "https://srxppxenkasomlrgyavr.supabase.co",
    "key": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "features": {
    "chatEnabled": true,
    "disclaimerEnabled": true,
    "tvEnabled": true
  }
}
```

**Caching:** Cached for 1 hour (3600 seconds)

**Usage (Browser):**
```javascript
fetch('/api/public-config')
  .then(r => r.json())
  .then(cfg => {
    window.SUPABASE_URL = cfg.supabase.url;
    window.SUPABASE_ANON = cfg.supabase.key;
    console.log('Config loaded:', cfg);
  });
```

---

## Chat & AI

### POST /api/chat
**Purpose:** Get AI response from Gemini (survivor characters)
**For:** Chat interface when sending regular messages
**Routing:** Non-support questions automatically route here
**Documentation:** See api/chat.js in codebase

**Request:**
```json
{
  "message": "Tell me about the apocalypse",
  "roomType": "global",
  "recentMessages": [...],
  "senderUsername": "player_name"
}
```

**Response:**
```json
{
  "seen": false,
  "charData": {
    "name": "Lars_09",
    "location": "Bunker 7",
    "flag": "🔴"
  },
  "segments": ["First part of response", "Second part"],
  "delay": 2500
}
```

---

### POST /api/chat-groq
**Purpose:** Get response from Groq (WNCORE Support character)
**For:** Chat when user asks help/support/how-to questions
**Routing:** Support questions automatically route here from chat.js
**Documentation:** See api/chat-groq.js in codebase

**Request:**
```json
{
  "message": "How do I join WNCORE?",
  "roomType": "global",
  "recentMessages": [...],
  "senderUsername": "player_name"
}
```

**Response:**
```json
{
  "support": true,
  "character": "WNCORE_SUPPORT",
  "charData": {
    "name": "WNCORE Support",
    "location": "88.7 FM",
    "flag": "📡"
  },
  "content": "Welcome to WNCORE...",
  "segments": ["Help response"],
  "delay": 1500
}
```

---

### POST /api/wncore-broadcast
**Purpose:** Broadcast system message to all users
**For:** Admin broadcasts (if implemented)
**Documentation:** See api/wncore-broadcast.js

**Request:**
```json
{
  "message": "Server maintenance in 5 minutes",
  "priority": "high",
  "token": "session_abc123"
}
```

---

## Admin Management

### POST /api/admin-settings/change-password
**Purpose:** Admin password change management
**For:** Change admin credentials
**Requires:** Valid session token

**Request:**
```json
{
  "currentPassword": "OldPassword",
  "newPassword": "NewPassword",
  "token": "session_abc123"
}
```

**Response:**
```json
{
  "success": true,
  "newHash": "$2b$12$...",
  "instruction": "Update ADMIN_PASSWORD_HASH in Vercel env vars"
}
```

---

## GitHub Actions

### Autonomous AI Conversations (via .github/survivor-chat.js)
**Purpose:** Generate automatic survivor conversations every 2 hours
**Trigger:** GitHub Actions cron schedule: `0 */2 * * *`
**Documentation:** See .github/survivor-chat.js

**Requires these GitHub Secrets:**
- `GEMINI_API_KEY_1`
- `GEMINI_API_KEY_2`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

**Saves to:** Supabase table `messages` with `room_id = 'ai_survivors'`

---

## HTTP STATUS CODES

All endpoints follow standard HTTP status codes:

- **200 OK** — Request succeeded
- **201 Created** — Resource created successfully
- **400 Bad Request** — Missing/invalid parameters
- **401 Unauthorized** — Invalid credentials or expired token
- **404 Not Found** — Endpoint doesn't exist
- **405 Method Not Allowed** — Wrong HTTP method (GET vs POST)
- **500 Internal Server Error** — Server-side error (check Vercel logs)

---

## Response Format (Standard)

All endpoints return JSON:

**Success:**
```json
{
  "success": true,
  "data": {...},
  "message": "Optional success message"
}
```

**Error:**
```json
{
  "error": "Error description",
  "code": "ERROR_CODE"
}
```

---

## Environment Variables Required

Each endpoint requires certain env vars to be set in Vercel:

| Endpoint | Requires |
|----------|----------|
| /api/auth/verify | ADMIN_PASSWORD_HASH |
| /api/auth/change-password | ADMIN_PASSWORD_HASH |
| /api/public-config | SUPABASE_URL, SUPABASE_ANON_KEY |
| /api/chat | GEMINI_API_KEY |
| /api/chat-groq | GROQ_API_KEY |

Missing env vars → Endpoints fail gracefully with 500 errors.

---

## Rate Limiting (Not Yet Implemented)

Recommended future additions:
- `/api/auth/verify` — Max 5 attempts per minute per IP
- `/api/chat` — Max 10 messages per minute
- `/api/public-config` — Cached for 1 hour

---

## CORS Headers

All endpoints support:
- `Content-Type: application/json`
- Origin: Your domain
- Methods: POST (except /api/public-config which is GET)

---

## Testing Endpoints

### Test public config (safe to run anytime):
```bash
curl https://your-domain.com/api/public-config
```

### Test auth verify:
```bash
curl -X POST https://your-domain.com/api/auth/verify \
  -H "Content-Type: application/json" \
  -d '{"password":"test"}'
```

### Test chat endpoint:
```bash
curl -X POST https://your-domain.com/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message":"Hello",
    "roomType":"global",
    "recentMessages":[],
    "senderUsername":"test_user"
  }'
```

---

## Monitoring

Check Vercel logs for endpoint usage:
```bash
vercel logs --follow

# Filter by endpoint:
vercel logs | grep "/api/auth"
vercel logs | grep "/api/chat"
```

---

**Last Updated:** 2026-04-04
**API Version:** 4.0 (Secure)
