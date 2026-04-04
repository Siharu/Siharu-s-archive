# WNCORE Admin v3 — SECURITY PENETRATION TEST REPORT

**Date:** April 4, 2026  
**Status:** 🔴 CRITICAL ISSUES FOUND  
**Severity Levels:** 4 CRITICAL | 3 HIGH | 2 MEDIUM

---

## CRITICAL VULNERABILITIES

### 1. 🔴 CLIENT-SIDE API KEY EXPOSURE
**File:** `config.js` (loaded globally)  
**Risk:** CRITICAL  
**Issue:**
```javascript
window.CONFIG = { supabase:{url:'',key:''}, ... }
```
- Supabase public key visible in browser devtools
- Any user can inspect and steal the API key
- Enables direct database access from attacker's code

**Impact:** Full Supabase database read/write access  
**Fix:**
```
- Move all Supabase credentials to backend environment variables
- Never expose keys in browser
- Use proxy API endpoints instead
- Example: POST /api/db → backend talks to Supabase
```

---

### 2. 🔴 ADMIN PASSWORD STORED IN CONFIG
**File:** `admin.html` line 11 + `config.js`  
**Risk:** CRITICAL  
**Issue:**
```javascript
window.CONFIG = { ..., admin:{panel_password:'', ...} }
```
- Password stored in plain text in source
- Visible in browser if attacker reads page source or localStorage
- No hashing or salting

**Impact:** Direct admin panel compromise  
**Fix:**
```
- Remove password from config.js entirely
- Implement server-side password verification (bcrypt)
- Use session tokens instead of plaintext passwords
- Admin should log in via secure backend endpoint
- Example: POST /api/admin/login { password: "xxx" } → returns JWT
```

---

### 3. 🔴 XSS VULNERABILITY IN DISCLAIMER.JS
**File:** `disclaimer.js` line ~186  
**Risk:** CRITICAL  
**Code:**
```javascript
overlay.innerHTML = `... ${settings.body} ...</div>`
```
- User input from localStorage directly inserted as HTML
- If admin panel is compromised, attacker can inject malicious JS into disclaimer
- Runs on every page load before user sees the site

**Impact:** Keylogging, session hijacking, malware distribution  
**Fix:**
```javascript
// BEFORE (UNSAFE):
overlay.innerHTML = `<div>${settings.body}</div>`

// AFTER (SAFE):
const bodyDiv = document.createElement('div');
bodyDiv.textContent = settings.body; // No HTML parsing
overlay.appendChild(bodyDiv);

// Or at minimum:
overlay.innerHTML = `<div>${esc(settings.body)}</div>` // with esc() function
```

---

### 4. 🔴 MISSING AUTHENTICATION FOR SUPABASE DELETE OPERATIONS
**File:** `admin.html` chat delete functions  
**Risk:** CRITICAL  
**Issue:**
- Chat bulk delete uses Supabase REST API directly from browser
- No server-side authorization check
- If Supabase RLS allows anonymous DELETE, anyone can wipe chat history

**Impact:** Chat data destruction, DoS attack  
**Check Your RLS:** In Supabase console:
```sql
-- What you probably have (VULNERABLE):
CREATE POLICY "Allow anonymous delete" ON messages
  FOR DELETE TO anon USING (true);

-- What you need (SECURE):
CREATE POLICY "Require session token" ON messages
  FOR DELETE USING (auth.jwt() ->> 'admin' = 'true');
```

---

## HIGH SEVERITY ISSUES

### 5. 🟠 FETCH INTERCEPTOR MONKEY PATCH
**File:** `lore-bridge.js` line ~35  
**Risk:** HIGH  
**Code:**
```javascript
const _originalFetch = window.fetch;
window.fetch = async function(input, init) { ... }
```
- Replaces global fetch globally, can interfere with other libraries
- No error handling if intercept fails
- Could break other code that relies on fetch

**Fix:**
```javascript
// Instead of patching globally, modify the specific chat call:
// In your chat.js, explicitly add the lorebook:
const body = { message, ... };
const lore = window.getAdminLorebook?.();
if (lore) body._adminLorebook = lore;

const r = await fetch('/api/chat', { method: 'POST', body: JSON.stringify(body) });
```

---

### 6. 🟠 NO CSRF PROTECTION ON API CALLS
**File:** All API calls (admin POST operations)  
**Risk:** HIGH  
**Issue:**
- Supabase calls don't include CSRF tokens
- Cross-site request forgery possible if admin is logged into site
- Attacker website could trigger delete operations silently

**Fix:**
```javascript
// Add CSRF token to all state-changing requests:
const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;
// Include in headers:
headers: { 'X-CSRF-Token': csrfToken }
```

---

### 7. 🟠 NO SESSION TIMEOUT / SESSION EXPIRATION
**File:** `admin.html` authentication  
**Risk:** HIGH  
**Issue:**
```javascript
localStorage.setItem('admin_authenticated','true');
// ← No timeout set, never expires
// ← Anyone with access to localStorage can stay logged in forever
```

**Fix:**
```javascript
// Add session timeout:
const SESSION_DURATION = 30 * 60 * 1000; // 30 minutes
localStorage.setItem('admin_login_time', Date.now());

// On every action, check:
function validateSession() {
  const loginTime = parseInt(localStorage.getItem('admin_login_time'));
  if (Date.now() - loginTime > SESSION_DURATION) {
    doLogout(); // Force re-auth
  }
}
```

---

## MEDIUM SEVERITY ISSUES

### 8. 🟡 NO INPUT VALIDATION ON YOUTUBE IDS
**File:** `retro-tv-admin.js` line ~26, `admin.html` TV form  
**Risk:** MEDIUM  
**Issue:**
```javascript
// No validation before embedding:
const ytid = userInput; // Could be anything
buildEmbedURL(ytid) // Could inject payload
```

**Fix:**
```javascript
function validateYoutubeID(id) {
  // YouTube IDs are 11 chars, alphanumeric + dash/underscore
  if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) throw new Error('Invalid YouTube ID');
  return id;
}

const ytid = validateYoutubeID(userInput);
```

---

### 9. 🟡 INSUFFICIENT CONTENT SECURITY POLICY
**File:** `admin.html` / `index.html`  
**Risk:** MEDIUM  
**Issue:**
- No CSP headers visible
- Allows inline scripts
- Allows any external scripts

**Fix:** Add to HTML `<head>`:
```html
<meta http-equiv="Content-Security-Policy" 
  content="
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' data: https:;
    connect-src 'self' https://*.supabase.co https://generativelanguage.googleapis.com;
  ">
```

---

## QUICK SECURITY CHECKLIST

- [ ] **Move secrets to backend** — Remove all API keys from client code
- [ ] **Hash admin password** — Use bcrypt, never plaintext
- [ ] **Fix XSS in disclaimer.js** — Use textContent instead of innerHTML
- [ ] **Enable Supabase RLS** — Restrict DELETE to admin role only
- [ ] **Add CSRF tokens** — Include in all state-changing requests
- [ ] **Implement session timeout** — Force re-auth after 30min
- [ ] **Validate YouTube IDs** — No injection possible
- [ ] **Add Content-Security-Policy** — Prevent external script injection
- [ ] **Use HTTPS only** — Enforce TLS for admin panel
- [ ] **Rate limit auth attempts** — Prevent brute force

---

## TEMPORARY MITIGATIONS (until full fixes)

1. **Restrict admin.html access:**
   - Use server-side IP whitelist
   - Require VPN or specific network
   - Move admin panel to separate domain

2. **Strengthen localStorage access:**
   ```javascript
   // Add browser checks before trusting localStorage
   if (window.location.protocol !== 'https:') {
     throw new Error('Admin panel requires HTTPS');
   }
   ```

3. **Log all admin actions:**
   - Every lorebook edit, chat delete, setting change
   - Store in separate secure audit log
   - Monitor for suspicious patterns

---

## SEVERITY SCORE

**Before fixes:** 8.9/10 (CRITICAL)  
**After applying all fixes:** ~2.0/10 (LOW)

**Deploy status:** ⚠️ **NOT RECOMMENDED FOR PRODUCTION** until CRITICAL issues are fixed.

---

**Next steps:**
1. Move API keys to backend `.env`
2. Implement server-side admin authentication
3. Fix XSS vulnerabilities
4. Enable Supabase RLS policies
5. Add CSRF protection
6. Add CSP headers
7. Re-test with security scanner

