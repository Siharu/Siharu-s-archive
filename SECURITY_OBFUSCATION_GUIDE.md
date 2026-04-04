# ════════════════════════════════════════════════════════════════
# WNCORE SECURITY HARDENING v4
# Complete Obfuscation & Secure Credential Management
# ════════════════════════════════════════════════════════════════

## OVERVIEW

This deployment hardens the entire WNCORE archive against credential exposure and unauthorized access:

✅ **No plaintext passwords/keys in source code**
✅ **Server-side authentication via bcrypt hashing**
✅ **Session tokens for admin panel access**
✅ **Environment-variable-only secrets**
✅ **Public/safe config endpoint for browser**
✅ **Password change API with verification**
✅ **Production-grade session timeout**

---

## CHANGES MADE

### 1. config.js (REPLACED)
- ❌ REMOVED: All hardcoded passwords, Supabase keys, API credentials
- ✅ ADDED: Environment variable loading
- ✅ ADDED: Public config endpoint integration
- ✅ ADDED: HTTPS enforcement check

**What happens when site loads:**
1. Browser loads config.js (now safe, no secrets)
2. config.js calls `/api/public-config` endpoint
3. Server returns only PUBLIC values (Supabase URL, feature flags)
4. Browser never sees private keys or password hashes

### 2. chat.js (HARDENED)
- ❌ REMOVED: `const WNCORE_USER` & `const WNCORE_PASS`
- ✅ MODIFIED: `handleWNCOREAuth()` now posts to `/api/auth/verify`
- ✅ ADDED: Session token storage in localStorage
- ✅ ADDED: Session expiration check (30 minutes)

**Authentication flow:**
1. User enters password in login form
2. Browser sends password to `/api/auth/verify` (HTTPS only)
3. Server uses bcrypt.compare() to verify against ADMIN_PASSWORD_HASH
4. Server returns session token (NOT the password hash)
5. Browser stores token, uses for future admin requests

### 3. api/auth.js (NEW)
- Endpoint: `POST /api/auth/verify`
- Endpoint: `POST /api/auth/change-password`
- Uses bcryptjs for secure password comparison
- Returns session tokens instead of password hashes
- Handles password changes with verification

### 4. api/public-config.js (NEW)
- Endpoint: `GET /api/public-config`
- Safe for public consumption (no secrets exposed)
- Returns: Supabase URL, feature flags, API endpoints
- Cacheable for 1 hour to reduce server load

### 5. scripts/generate-password.js (NEW)
- Utility to create bcrypt hashes locally
- Usage: `node scripts/generate-password.js "MyPassword123"`
- Output: Hash to paste in Vercel environment variables

### 6. .env.example (NEW)
- Template showing all required environment variables
- Deployment checklist included
- Copy as `.env` for local development
- Never commit actual `.env` to git

---

## DEPLOYMENT STEPS

### Step 1: Generate Admin Password Hash

```bash
# Install bcryptjs if not already installed
npm install bcryptjs

# Generate hash for your admin password
node scripts/generate-password.js "MyVerySecurePassword123"

# Output:
# ✅ Password hash generated:
# ============================================================
# $2b$12$abcdef1234567890...
# ============================================================
```

### Step 2: Set Environment Variables in Vercel

```bash
# Via Vercel CLI:
vercel env add ADMIN_PASSWORD_HASH
# Paste the hash from step 1

vercel env add SUPABASE_URL
# https://your-project.supabase.co

vercel env add SUPABASE_ANON_KEY
# eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# For Gemini API keys:
vercel env add GEMINI_API_KEY
vercel env add GEMINI_API_KEY_1
vercel env add GEMINI_API_KEY_2

# For Groq support:
vercel env add GROQ_API_KEY
```

Or via Vercel Dashboard:
1. Go to Project Settings → Environment Variables
2. Add each variable from .env.example
3. Redeploy: `vercel --prod`

### Step 3: Update .gitignore

```bash
# At project root, add:
.env
.env.local
.env.*.local
node_modules/

# Never commit:
config.js (if you add credentials for testing)
scripts/* (except generate-password.js)
```

### Step 4: Deploy to Vercel

```bash
# Commit your changes (no .env file)
git add .
git commit -m "Security hardening: remove plaintext passwords, add bcrypt auth"
git push

# Deploy
vercel --prod

# Verify public config works:
curl https://your-site.vercel.app/api/public-config
# Should return: {"supabase":{"url":"...","key":"..."},...}

# Verify auth endpoint works:
curl -X POST https://your-site.vercel.app/api/auth/verify \
  -H "Content-Type: application/json" \
  -d '{"password":"your_password_here"}'
# Should return: {"success":true,"token":"session_...","expiresIn":1800}
```

### Step 5: Test Admin Login

1. Open your site in browser
2. Click chat panel → PRIVATE or WNCORE tab
3. Click WNCORE tab
4. Enter password in login form
5. Should see "AUTHENTICATED — Session active for 30 minutes"

---

## PASSWORD CHANGE WORKFLOW

Users can change their password via admin panel:

```javascript
// In browser console, or via admin panel UI:
fetch('/api/auth/change-password', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    currentPassword: 'OldPassword123',
    newPassword: 'NewPassword456',
    token: 'session_...' // from localStorage
  })
})
.then(r => r.json())
.then(data => {
  if (data.success) {
    console.log('✅ Password changed');
    console.log('Update Vercel ADMIN_PASSWORD_HASH with:', data.newHash);
  }
});
```

**Important:** After changing password locally, you MUST update ADMIN_PASSWORD_HASH in Vercel environment variables and redeploy.

---

## WHAT'S NOW SECURE

### Before (Vulnerable)
```javascript
// config.js (EXPOSED)
const WNCORE_PASS = 'thisworldisnotmine...';
const SUPABASE_URL = 'https://srxppxen...';
const SUPABASE_ANON_KEY = 'eyJhbGc...';

// Anyone viewing source = instant compromised
```

### After (Hardened)
```javascript
// config.js (SAFE)
// No secrets at all

// chat.js
POST /api/auth/verify
Headers: Authorization: Bearer session_token
Body: {password: "user_input"}

// Server (SECURE)
bcrypt.compare(password, ADMIN_PASSWORD_HASH) → YES/NO
```

---

## SESSION MANAGEMENT

**Session Duration:** 30 minutes
**Session Storage:** localStorage (`wncore_session`)
**Session Verification:** Checked on admin requests
**Auto-Logout:** localStorage expires after 30 min

To check session expiration:

```javascript
// In browser console:
const sessionExpires = localStorage.getItem('wncore_session_expires');
new Date(parseInt(sessionExpires));
```

---

## OBFUSCATION RECOMMENDATIONS

### 1. Minify JavaScript (Production)

```bash
npm install -g terser

# Minify admin.js
terser admin.js -c -m -o admin.min.js

# Minify chat.js
terser chat.js -c -m -o chat.min.js

# Update index.html to load .min.js files
```

### 2. Enable Vercel Production Obfuscation

In `vercel.json`:
```json
{
  "buildCommand": "npm run build && npm run minify",
  "env": {
    "NODE_ENV": "production"
  }
}
```

### 3. Content Security Policy (CSP) Headers

Add to `vercel.json`:
```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'nonce-{nonce}'; style-src 'self' 'unsafe-inline'"
        },
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        }
      ]
    }
  ]
}
```

---

## SECURITY CHECKLIST

- [ ] config.js has NO passwords, API keys, or secrets
- [ ] ADMIN_PASSWORD_HASH set in Vercel (bcrypt hash only)
- [ ] All other API keys in Vercel env vars
- [ ] .env.example in repo (no actual .env file)
- [ ] .gitignore includes .env, .env.local
- [ ] chat.js uses `/api/auth/verify` for authentication
- [ ] public-config endpoint returns only safe data
- [ ] HTTPS enforced (protocol check in config.js)
- [ ] Session timeout set (30 minutes)
- [ ] JavaScript is minified for production
- [ ] No console.log() calls in production code
- [ ] CSP headers enabled in Vercel
- [ ] 2FA recommended for Vercel account
- [ ] Password at least 12 characters
- [ ] Database RLS policies verified in Supabase

---

## TROUBLESHOOTING

**Problem:** "Config load failed"
- Check: `/api/public-config` is returning valid JSON
- Check: Network tab shows 200 response
- Solution: Verify SUPABASE_URL & SUPABASE_ANON_KEY in Vercel env

**Problem:** "Authentication failed"
- Check: ADMIN_PASSWORD_HASH is set (not empty)
- Check: Password is correct (case-sensitive)
- Check: HTTPS is being used (not HTTP)
- Solution: Regenerate hash: `node scripts/generate-password.js "password"`

**Problem:** "Session expired"
- Check: localStorage shows `wncore_session_expires`
- Check: 30 minutes have NOT passed
- Solution: Re-authenticate via login form

**Problem:** Password change doesn't work
- Check: Current password is correct
- Check: New password is 12+ characters
- Check: Session token is valid (not expired)
- Solution: Get new session token, try again

---

## NEXT STEPS FOR MAXIMUM SECURITY

1. **Enable 2FA** on Vercel account
2. **Review Supabase RLS policies** — ensure only authenticated requests can insert/delete
3. **Set up audit logging** — log all auth attempts
4. **Certificate pinning** — prevent MITM attacks on mobile
5. **Rate limiting** — limit password attempts to 5/minute per IP
6. **Email alerts** — notify on successful admin login

---

## USEFUL COMMANDS

```bash
# Check current env vars
vercel env ls

# Remove a variable
vercel env remove ADMIN_PASSWORD_HASH

# Redeploy after env changes
vercel --prod

# Test config endpoint locally
npm run dev
curl http://localhost:3000/api/public-config

# Test auth endpoint locally
curl -X POST http://localhost:3000/api/auth/verify \
  -H "Content-Type: application/json" \
  -d '{"password":"test123"}'
```

---

Generated: 2026-04-04
Version: WNCORE Security v4
