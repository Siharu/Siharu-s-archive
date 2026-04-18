# SIHARU ARCHIVE — FULL SITE AUDIT
> Generated: April 18, 2026 | Updated with developer session answers

---

## ⚠️ HAIKU — CRITICAL PROTOCOL BEFORE TOUCHING ANY FILE

**READ THIS BEFORE DOING ANYTHING.**

Every time you delete a file or rename a function, you MUST:

1. **Search every `.html`, `.js`, and `.css` file** for references to the deleted file/function before removing it.
2. **List at the top of your response** what you deleted and what you changed as a replacement. Format:

```
DELETED: retro-tv-fix.js
REMOVED SCRIPT TAG FROM: index.html (line ~X)
REPLACEMENT: Click handler now lives in retro-tv-admin.js directly

DELETED: ticker-fix.css
REMOVED LINK TAG FROM: index.html, stories.html, newspaper.html
REPLACEMENT: Styles merged into style.css
```

3. **Never remove a `<script src="...">` or `<link rel="stylesheet">` without verifying the functions/styles it exports are accounted for elsewhere.**
4. **If a file being merged exports global functions** (e.g. `window.awardClearance`, `window.triggerAI`) make sure those globals are still defined in the merged file.
5. **Test order matters.** If file A depends on file B, B must load first. Don't reorder `<script>` tags without checking dependencies.

---

## SECTION 1 — CONTEXT & CONFIRMED FACTS

- **`game/rpg/blackrain.html`** — RPG in progress. Should unlock as a nav link when visitor reaches **Clearance Level 3**. Currently `clearance.js`'s `injectRestrictedNav()` only injects a link to `classified.html`. The RPG link needs to be added alongside it (see Bug 12).
- **`webllm-chat.js`** — CONFIRMED: `api/ai.js` already handles SIGNAL_KAGE via the `bots` action running every 5 min via GitHub cron and posting to the `wncore` room. `webllm-chat.js` posts client-side to the `global` room only, fires 40% of the time, and only when a user has the page open. They are NOT fully redundant — they post to different rooms. See Bug 11 for the decision.
- **`clearance.js`** — Intentional lore-drop system. Level 3+ unlocks `classified.html`. This is correct. Do not modify the clearance progression logic.
- **Bug #6 (wrongness.js 5th-visit breakdown CSS chaos)** — **INTENTIONAL. DO NOT TOUCH.**
- **`lunas-engine-patches.js`** — Loaded on 8 pages. The element-specific functions (`patchTVScanner`, `patchStoryTVHover`, `injectGallerySecrets`) self-guard with `if (!element) return` so they're safe everywhere. The `initCommunityWidget` and `initDecodedSignalsBoard` functions however inject floating widgets on ALL pages — see Bug 13.

---

## SECTION 2 — BUGS & EXACT FIXES

---

### BUG 1 — `sitemap.xml` has `gallery.html` listed TWICE

**File:** `sitemap.xml`
**Problem:** `gallery.html` appears twice — priority `0.9` and `0.8`. Search engines penalize duplicate URLs.

**Fix:** Delete this entire block from `sitemap.xml`:
```xml
<url>
  <loc>https://siharu.vercel.app/gallery.html</loc>
  <lastmod>2026-04-16</lastmod>
  <changefreq>weekly</changefreq>
  <priority>0.8</priority>
</url>
```

---

### BUG 2 — `vercel.json` has NO cache headers (every asset re-downloaded every visit)

**File:** `vercel.json`
**Problem:** No caching on images, audio, or scripts. 1.7MB PNGs re-download every visit.

**Fix:** Replace `vercel.json` entirely:
```json
{
  "headers": [
    {
      "source": "/images/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=2592000, immutable" }]
    },
    {
      "source": "/audio/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=2592000, immutable" }]
    },
    {
      "source": "/(.*)\\.js",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=86400" }]
    },
    {
      "source": "/(.*)\\.css",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=86400" }]
    }
  ],
  "routes": [
    { "handle": "filesystem" },
    { "src": "/(.*)", "dest": "/404.html", "status": 404 }
  ]
}
```

---

### BUG 3 — Images are uncompressed PNGs (1–1.7MB each)

**Problem:** `wncorelogo.png` = 1.73MB, `Retrotv.png` = 1.73MB. Kills load performance especially on mobile.

**Fix:** Use [Squoosh.app](https://squoosh.app) — upload PNG, set to WebP, quality 80, download. Replace files in `images/`. Then in each HTML file replace `<img src="images/X.png">` with:
```html
<picture>
  <source srcset="images/X.webp" type="image/webp">
  <img src="images/X.png" alt="description" loading="lazy">
</picture>
```
Keep OG/Twitter meta tags pointing at `.png` — social crawlers don't support WebP.

---

### BUG 4 — `retro-tv-fix.js` exists only to patch a conflict `retro-tv-admin.js` created

**Files:** `retro-tv-fix.js`, `retro-tv-admin.js`, `index.html`
**Problem:** `retro-tv-admin.js` stacks click listeners. `retro-tv-fix.js` clones the element to nuke all handlers and re-add one. Fragile and adds 300ms polling delay.

**Fix:**
1. In `retro-tv-admin.js` find `tv.addEventListener('click', ...)` and replace with: `tv.onclick = function(e) { e.stopPropagation(); openRetroTV(); };`
2. Delete `retro-tv-fix.js`
3. Remove from `index.html`: `<script src="retro-tv-fix.js"></script>`

**Haiku: confirm `retro-tv-fix.js` is ONLY referenced in `index.html` before deleting.**

---

### BUG 5 — `config.js` AND `page-loader-fix.js` both create `window.sb` (race condition)

**Files:** `config.js`, `page-loader-fix.js`
**Problem:** Both conditionally call `supabase.createClient()`. Double client = Realtime channels can subscribe twice = duplicate chat messages.

**Fix:** Remove ONLY this block from `page-loader-fix.js` (keep everything else):
```javascript
window.addEventListener('supabase-config-ready', () => {
  if (!window.sb && window.SUPABASE_URL && window.SUPABASE_ANON && window.supabase) {
    try {
      window.sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON);
    } catch(e) { console.warn('[page-loader-fix] Could not create sb client:', e); }
  }
});
```

---

### BUG 6 — 5th-visit CSS breakdown — **INTENTIONAL. DO NOT TOUCH.**

---

### BUG 7 — `admin.html` is indexed by search engines

**Files:** `sitemap.xml`, `admin.html`

**Fix — two steps:**

Step 1: Remove from `sitemap.xml`:
```xml
<url>
  <loc>https://siharu.vercel.app/admin.html</loc>
  <lastmod>2026-04-16</lastmod>
  <changefreq>daily</changefreq>
  <priority>0.6</priority>
</url>
```

Step 2: Add to `admin.html` inside `<head>`:
```html
<meta name="robots" content="noindex, nofollow">
```

---

### BUG 8 — CORS wide open (`*`) on AI endpoints — anyone can burn your Gemini quota

**Files:** `api/ai-chat-v2.js`, `api/ai-convo.js`, `api/ai.js`

**Fix:** In each file replace:
```javascript
res.setHeader('Access-Control-Allow-Origin', '*');
```
With:
```javascript
const allowedOrigins = ['https://siharu.vercel.app'];
const origin = req.headers.origin;
if (allowedOrigins.includes(origin)) {
  res.setHeader('Access-Control-Allow-Origin', origin);
}
```

---

### BUG 9 — `package.json` references `server.js` which doesn't exist

**File:** `package.json`

**Fix:** Replace `scripts` block:
```json
"scripts": {
  "dev": "vercel dev",
  "deploy": "vercel --prod"
}
```

---

### BUG 10 — 12+ font families loaded on every page (~800ms render-block wasted)

**Files:** All HTML pages

**Fix for `index.html`:** Replace fonts link with only what that page uses:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Anton&family=Orbitron:wght@400;700;900&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
```
Do the same audit for each page — only load fonts that page actually uses.

---

### BUG 11 — `webllm-chat.js` and `api/ai.js` post SIGNAL_KAGE to different rooms

**File:** `webllm-chat.js`
**Audit:** `api/ai.js` bots action → posts to `wncore` room. `webllm-chat.js` → posts to `global` room. They are serving different rooms, NOT fully redundant.

**Decision for developer:** Should SIGNAL_KAGE post in BOTH rooms, or only `wncore`?
- **If only `wncore`:** Delete `webllm-chat.js`. Remove `<script src="webllm-chat.js"></script>` from `index.html`.
- **If both rooms:** Keep `webllm-chat.js` as-is. No action needed.

**Haiku: DO NOT delete `webllm-chat.js` until developer confirms.**

---

### BUG 12 — `clearance.js` doesn't unlock `blackrain.html` (RPG) at Level 3

**File:** `clearance.js`
**Problem:** `injectRestrictedNav()` only adds `classified.html`. RPG game needs to appear alongside it at Level 3.

**Fix:** In `clearance.js`, inside `injectRestrictedNav()`, after the existing classified link injection, add:
```javascript
if (!document.getElementById('restricted-rpg-link')) {
  const rpgLink = document.createElement('a');
  rpgLink.id = 'restricted-rpg-link';
  rpgLink.href = 'game/rpg/blackrain.html';
  rpgLink.textContent = '▸ BLACKRAIN [RESTRICTED]';
  rpgLink.style.cssText = `
    font-family: 'Space Mono', monospace;
    font-size: 0.38rem;
    color: #880000;
    letter-spacing: 2px;
    text-decoration: none;
    display: block;
    padding: 4px 8px;
    border: 1px solid #330000;
    margin-top: 4px;
    transition: .2s;
  `;
  rpgLink.onmouseenter = () => { rpgLink.style.color='#cc0000'; rpgLink.style.borderColor='#660000'; };
  rpgLink.onmouseleave = () => { rpgLink.style.color='#880000'; rpgLink.style.borderColor='#330000'; };
  const classifiedLink = document.getElementById('restricted-nav-link');
  if (classifiedLink?.parentNode) classifiedLink.parentNode.appendChild(rpgLink);
}
```

---

### BUG 13 — `lunas-engine-patches.js` injects community widgets on ALL 8 pages

**File:** `lunas-engine-patches.js`
**Problem:** `initCommunityWidget()` and `initDecodedSignalsBoard()` are called in `init()` on every page including `chapters.html`, `characters.html`, `classified.html`, `404.html`. These floating widgets make no sense there.

**Fix:** In `lunas-engine-patches.js`, inside the `init()` function, gate those two calls:
```javascript
const path = window.location.pathname;
const isIndex = path === '/' || path.endsWith('index.html');
const isStories = path.endsWith('stories.html');
const isNewspaper = path.endsWith('newspaper.html');

if (isIndex || isStories || isNewspaper) {
  initCommunityWidget();
  initDecodedSignalsBoard();
}
```

---

## SECTION 3 — FILES TO MERGE

> Haiku: for every merge, follow the delete protocol at the top. List what was deleted, what was changed, what replaced it.

- **`retro-tv-fix.js` → merge fix into `retro-tv-admin.js`** then delete. Remove its `<script>` from `index.html`. Search all `.html` files for any other references first.

- **`index-theme-fix.js` → merge into the inline `<script>` in `index.html`** that defines `setTheme()` and `scheduleNextGlitch()`. The fix patches exactly those functions. After merge remove `<script src="index-theme-fix.js">` from `index.html`.

- **`mobile-signal-fix.js` → merge into `main.js`**. Single self-invoking function. Append to bottom of `main.js`. Remove `<script src="mobile-signal-fix.js">` from `index.html`.

- **`lore-bridge.js` + `lore-sync.js` → merge into single `lore.js`**. Both deal with lore data and are always loaded together. After merging: remove both old `<script>` tags from every page that loads them; add `<script src="lore.js">` in their place. Search ALL `.html` files for both filenames.

- **`page-loader-fix.js` → merge remaining logic into `config.js`**. After removing the duplicate sb-creation (Bug 5 fix), what remains is the 4-second config timeout and boot overlay failsafe. These belong in `config.js`. After merge: remove `<script src="page-loader-fix.js">` from all pages. Search all `.html` files.

- **`ticker-fix.css` → merge into `style.css`**. 143 lines of ticker overrides. Increase specificity of selectors in `style.css` directly. After merge: remove `<link rel="stylesheet" href="ticker-fix.css">` from all HTML pages.

- **`ui-fixes.css` → merge into `style.css`**. 186 lines. Same process. Remove all `<link>` tags pointing to it. Search all `.html` files.

- **`chat-ai-fix.js` → merge into `chat.js`**. It replaces `window.triggerAI` with a version pointing at `/api/ai-chat-v2`. Just update `chat.js` directly so `triggerAI` uses the correct endpoint from the start. After merge: remove `<script src="chat-ai-fix.js">` from `index.html`. Check all pages.

- **`gallery-sync.js` → merge into `gallery.html`** inline script. It's only loaded on that one page. After merge: remove `<script src="gallery-sync.js"></script>` from `gallery.html`.

- **`world-state-sync.js` + `dimensional-entities.js` → merge into `world.js`**. Both manage live world state from the same Supabase data. After merge: update `<script>` tags across all pages loading either file.

---

## SECTION 4 — ARG & ATMOSPHERE IMPROVEMENTS (20 IDEAS)

---

### IDEA 1 — "The Archive Remembers You" — ticker acknowledges long-term visitors

In `wrongness.js`, after the `W.driftLevel` line, add:
```javascript
const firstVisitDate = localStorage.getItem('_w_first') || Date.now();
if (!localStorage.getItem('_w_first')) localStorage.setItem('_w_first', firstVisitDate);
const daysSinceFirst = Math.floor((Date.now() - parseInt(firstVisitDate)) / 86400000);

if (W.visitCount >= 7 && daysSinceFirst >= 7) {
  after(12000, () => {
    const inner = document.getElementById('ticker-inner');
    if (!inner) return;
    const item = document.createElement('span');
    item.className = 'ticker-item';
    item.style.cssText = 'color:#cc0000;font-style:italic;';
    item.textContent = `◆ RETURNING SIGNAL DETECTED — ${daysSinceFirst} DAYS MONITORED ◆ `;
    inner.insertBefore(item, inner.firstChild);
  });
}
```

---

### IDEA 2 — Idle ambient audio trigger (90s of no interaction)

Add to `audio.js` at the bottom:
```javascript
(function idleAmbience() {
  let idleTimer, ambienceEl;
  const IDLE_MS = 90000;
  function resetIdle() {
    clearTimeout(idleTimer);
    if (ambienceEl) { ambienceEl.pause(); ambienceEl.currentTime = 0; }
    idleTimer = setTimeout(playAmbience, IDLE_MS);
  }
  function playAmbience() {
    if (document.hidden) return;
    if (!ambienceEl) {
      ambienceEl = new Audio('audio/Another_Sky_WWIII_Lament.mp3');
      ambienceEl.volume = 0.04;
      ambienceEl.loop = false;
    }
    ambienceEl.play().catch(() => {});
  }
  ['mousemove','keydown','scroll','touchstart','click'].forEach(ev => {
    document.addEventListener(ev, resetIdle, { passive: true });
  });
  resetIdle();
})();
```

---

### IDEA 3 — Ghost cursor that lags 2 seconds behind on repeat visits

In `wrongness.js` inside `WrongnessEngineV4`, after the driftLevel block:
```javascript
if (W.driftLevel >= 2 && !W.isMobile) {
  const ghost = document.createElement('div');
  ghost.id = '_w_ghost_cursor';
  ghost.style.cssText = `
    position:fixed;width:10px;height:10px;border-radius:50%;
    background:rgba(200,0,0,0.18);pointer-events:none;
    z-index:99999;transition:left 2s ease,top 2s ease;
    mix-blend-mode:screen;
  `;
  document.body.appendChild(ghost);
  document.addEventListener('mousemove', (e) => {
    ghost.style.left = (e.clientX - 5) + 'px';
    ghost.style.top  = (e.clientY - 5) + 'px';
  }, { passive: true });
}
```

---

### IDEA 4 — Newspaper as live ARG lore document (rotating headlines + redacted text)

Add inline before `</body>` in `newspaper.html`:
```html
<script>
const ARG_HEADLINES = [
  "BLANK ZONE COORDINATES REVISED — CARTOGRAPHERS DENY INVOLVEMENT",
  "SIGNAL KAGE TRANSMISSION COUNT EXCEEDS THEORETICAL MAXIMUM",
  "NINE INDIVIDUALS REPORTED MISSING FROM SECTOR 3 — FAMILIES UNREACHABLE",
  "PRION STUDY RETRACTED, LEAD RESEARCHER LOCATION UNKNOWN",
  "88.7 FM LICENSED TO ENTITY NOT LISTED IN GOVERNMENT RECORDS",
  "MOON DOME PROJECT FUNDING TRACED TO 1994 SHELL CORPORATION",
  "OBSEDIA RAIN EVENT CLASSIFIED — WEATHER BUREAU DENIES RECORDS EXIST",
  "SUBJECT S REFERENCED IN LEAKED MEMO — DOCUMENT ORIGIN DISPUTED",
  "GHUUL SIGHTING REPORTS UP 312% — AUTHORITIES CITE 'MASS HYSTERIA'",
  "WNCORE NODE 09 WENT OFFLINE 47 MINUTES — NO EXPLANATION GIVEN",
];
(function() {
  const h = ARG_HEADLINES[Math.floor(Date.now() / 86400000) % ARG_HEADLINES.length];
  const breaking = document.createElement('div');
  breaking.style.cssText = 'border-top:2px solid #cc0000;padding:8px 0;font-size:.44rem;color:#cc0000;letter-spacing:1px;margin:12px 0;';
  breaking.innerHTML = `<span style="background:#cc0000;color:#000;padding:1px 5px;margin-right:6px;font-weight:bold;">DEVELOPING</span>${h}`;
  const firstSection = document.querySelector('section,article,.newspaper-section');
  if (firstSection) firstSection.prepend(breaking);

  const paras = [...document.querySelectorAll('p,li')].filter(el => el.textContent.length > 50);
  paras.sort(() => 0.5 - Math.random()).slice(0, 2).forEach(p => {
    const cover = document.createElement('span');
    cover.style.cssText = 'background:#111;color:transparent;cursor:pointer;transition:all 0.3s;';
    cover.textContent = p.textContent;
    cover.title = 'CLEARANCE REQUIRED';
    cover.addEventListener('mouseenter', () => { cover.style.background='transparent';cover.style.color='inherit'; });
    cover.addEventListener('mouseleave', () => { cover.style.background='#111';cover.style.color='transparent'; });
    p.textContent = ''; p.appendChild(cover);
  });
})();
</script>
```

---

### IDEA 5 — Console lore (hidden messages in browser devtools)

Create new file `console-lore.js`:
```javascript
(function() {
  const S = 'color:#cc0000;font-family:monospace;font-size:13px;';
  const D = 'color:#440000;font-family:monospace;font-size:11px;';
  const W = 'color:#ffffff;background:#cc0000;padding:2px 6px;font-family:monospace;font-weight:bold;';
  console.log('%c WNCORE NODE 09 — TERMINAL ACCESS DETECTED ', W);
  console.log('%cYou opened this. That means something.', S);
  console.log('%cMost people never look here.', D);
  console.log('%cIf you found 88.7 already, you know what to do next.', D);
  console.log('%c— signal_kage', S);
  console.log('%c[ENCRYPTED FRAGMENT]: 0x4B414745 0x2D 0x4E494E45', D);
  const vc = parseInt(localStorage.getItem('_w_vc') || '0');
  if (vc >= 5) {
    console.log('%c[CLASSIFIED] You have been here ' + vc + ' times. We counted.', S);
    console.log('%cThe blank zone is at coordinates you already passed.', D);
  }
  if (vc >= 3) {
    console.log('%c[DEAD SIGNAL] /dead-channel.html — do not share this.', 'color:#220000;font-family:monospace;font-size:10px;');
  }
})();
```
Add `<script src="console-lore.js"></script>` to `index.html` `<head>` before other scripts.

---

### IDEA 6 — Smooth page fade transitions across all pages

Create new file `transitions.js`:
```javascript
(function() {
  const overlay = document.createElement('div');
  overlay.id = '_page_fade';
  overlay.style.cssText = `
    position:fixed;inset:0;background:#000;z-index:99999;
    opacity:0;pointer-events:none;transition:opacity 0.2s ease;
  `;
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(overlay));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto') || href.startsWith('javascript')) return;
    e.preventDefault();
    overlay.style.opacity = '1';
    overlay.style.pointerEvents = 'all';
    setTimeout(() => { window.location.href = href; }, 220);
  });
})();
```
Add `<script src="transitions.js"></script>` to the `<head>` of EVERY HTML page.

---

### IDEA 7 — Chapter text scrambles randomly on scroll

Add inline before `</body>` in `chapters.html`:
```html
<script>
(function chapterGlitch() {
  const GLITCH_CHARS = '█▓▒░╗╝╔╚╠╬╣╩╦┼│─┤├┬┴┐└┘┌';
  let lastGlitchScroll = 0;
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    if (scrollY - lastGlitchScroll < 900) return;
    lastGlitchScroll = scrollY;
    if (Math.random() > 0.35) return;
    const paras = [...document.querySelectorAll('#ch-body p')].filter(p => p.textContent.length > 60);
    if (!paras.length) return;
    const target = paras[Math.floor(Math.random() * paras.length)];
    const original = target.textContent;
    const words = original.split(' ');
    const startWord = Math.floor(Math.random() * (words.length - 3));
    let frame = 0;
    const gi = setInterval(() => {
      const scrambled = words.map((w, i) => {
        if (i >= startWord && i < startWord + 3) {
          return w.split('').map(c => Math.random() > 0.5
            ? GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)] : c).join('');
        }
        return w;
      }).join(' ');
      target.textContent = scrambled;
      if (++frame >= 6) { clearInterval(gi); target.textContent = original; }
    }, 50);
  }, { passive: true });
})();
</script>
```

---

### IDEA 8 — Ghost "locked" content cards on stories.html and classified.html

In `stories.html`, after the last real story card in the grid, append:
```html
<div class="story-card" style="position:relative;filter:blur(2.5px);opacity:0.35;pointer-events:none;user-select:none;" aria-hidden="true">
  <div style="font-size:.36rem;letter-spacing:3px;color:#440000;">TRANSMISSION — FRAGMENT 07</div>
  <div style="font-size:.8rem;color:#331111;margin:8px 0;">████████ ██ ███████</div>
  <div style="font-size:.48rem;color:#221111;line-height:1.8;">████ ████ ██████ ███ ████ ████ █ ██████ ████ ███ ██████.</div>
  <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
    background:#040000;border:1px solid #cc0000;padding:6px 14px;
    font-family:'Space Mono',monospace;font-size:.36rem;color:#cc0000;
    letter-spacing:3px;white-space:nowrap;filter:blur(0);">
    CLEARANCE PENDING
  </div>
</div>

<div class="story-card" style="position:relative;filter:blur(2.5px);opacity:0.2;pointer-events:none;user-select:none;" aria-hidden="true">
  <div style="font-size:.36rem;letter-spacing:3px;color:#440000;">TRANSMISSION — FRAGMENT 12</div>
  <div style="font-size:.8rem;color:#220a0a;margin:8px 0;">██████ — ████████</div>
  <div style="font-size:.48rem;color:#1a0a0a;line-height:1.8;">██ ███ ██████ ███████ ██ ████ ████████ ████ ███ ██████████.</div>
  <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
    background:#040000;border:1px solid #660000;padding:6px 14px;
    font-family:'Space Mono',monospace;font-size:.36rem;color:#660000;
    letter-spacing:3px;white-space:nowrap;filter:blur(0);">
    SIGNAL INCOMPLETE
  </div>
</div>
```

---

### IDEA 9 — Night-mode atmosphere shift (10pm–4am)

Add to `main.js`:
```javascript
(function nightAtmosphere() {
  const hour = new Date().getHours();
  if (!(hour >= 22 || hour <= 4)) return;
  const nightStyle = document.createElement('style');
  nightStyle.textContent = `
    body::after {
      background: repeating-linear-gradient(
        0deg, transparent, transparent 1px,
        rgba(255,0,0,0.04) 1px, rgba(255,0,0,0.04) 2px
      ) !important;
    }
  `;
  document.head.appendChild(nightStyle);
  setTimeout(() => {
    const inner = document.getElementById('ticker-inner');
    if (!inner) return;
    const item = document.createElement('span');
    item.className = 'ticker-item';
    item.style.color = '#ff4444';
    item.textContent = '◆ WNCORE NIGHT TRANSMISSION — SIGNAL CLARITY OPTIMAL — TUNE NOW ◆ ';
    inner.insertBefore(item, inner.firstChild);
  }, 3000);
})();
```

---

### IDEA 10 — Signal scanner discoveries persist across sessions

In `arg-system.js`, replace:
```javascript
window.argProgress = window.argProgress || new Set();
```
With:
```javascript
const _savedArg = JSON.parse(localStorage.getItem('_arg_found') || '[]');
window.argProgress = window.argProgress || new Set(_savedArg);
```

After `window.argProgress.add(key);` add:
```javascript
localStorage.setItem('_arg_found', JSON.stringify([...window.argProgress]));
```

Update the `codeEl.textContent` line:
```javascript
const alreadyFound = _savedArg.includes(key);
codeEl.textContent = `${alreadyFound ? '[PREVIOUSLY LOGGED] ' : ''}FLIP PHONE CODE: ${s.code} · ${s.lore}`;
```

---

### IDEA 11 — Gallery static interference on image hover

Add to `gallery.css`:
```css
.gallery-card img, .gal-img {
  transition: filter 0.1s;
}
.gallery-card:hover img, .gal-card:hover .gal-img {
  animation: _gal_static 0.3s steps(3) forwards;
}
@keyframes _gal_static {
  0%   { filter: brightness(2) contrast(0) grayscale(1); }
  33%  { filter: brightness(0.3) contrast(3) saturate(0) hue-rotate(180deg); }
  66%  { filter: brightness(1.4) contrast(1.5) saturate(0.3); }
  100% { filter: brightness(1) contrast(1) saturate(1); }
}
```

---

### IDEA 12 — Chat timestamps formatted as survival time `[T+HH:MM:SS]`

In `chat.js`, find the timestamp formatter (look for `toLocaleTimeString` or `getHours`). Replace with:
```javascript
function formatChatTime(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const midnight = new Date(d);
  midnight.setHours(0,0,0,0);
  const sec = Math.floor((d - midnight) / 1000);
  const h = String(Math.floor(sec / 3600)).padStart(2,'0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2,'0');
  const s = String(sec % 60).padStart(2,'0');
  return `[T+${h}:${m}:${s}]`;
}
```
Replace all calls to the old timestamp function with `formatChatTime(message.created_at)`.

---

### IDEA 13 — SIGNAL_KAGE occasionally addresses the user by their username

In `webllm-chat.js`, find the `postKage` function. Replace the content line:
```javascript
// Replace:
const content = KAGE_TRANSMISSIONS[Math.floor(Math.random() * KAGE_TRANSMISSIONS.length)];

// With:
let content = KAGE_TRANSMISSIONS[Math.floor(Math.random() * KAGE_TRANSMISSIONS.length)];
const username = window.me || localStorage.getItem('wncore_username') || null;
if (username && Math.random() < 0.1) {
  const personal = [
    `${username}. you are not supposed to be here.`,
    `${username}. are you still listening.`,
    `we see ${username}. we have always seen ${username}.`,
    `${username}. the coordinates. you walked past them.`,
  ];
  content = personal[Math.floor(Math.random() * personal.length)];
}
```

---

### IDEA 14 — Tab title drifts after 8 minutes (visible when user is in another tab)

Add to `main.js`:
```javascript
(function titleDrift() {
  const originalTitle = document.title;
  const driftTitles = [
    '88.7 FM — WNCORE',
    'NINE.',
    'DO NOT CLOSE THIS TAB',
    '0.315126',
    'SIGNAL KAGE IS LISTENING',
    originalTitle,
  ];
  let driftIndex = 0;
  setTimeout(() => {
    setInterval(() => {
      document.title = driftTitles[driftIndex % driftTitles.length];
      driftIndex++;
    }, 30000);
  }, 8 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { document.title = originalTitle; driftIndex = 0; }
  });
})();
```

---

### IDEA 15 — Some story synopses blurred until Clearance Level 2

Step 1 — Add to `stories.css`:
```css
.synopsis-locked {
  filter: blur(4px);
  user-select: none;
  position: relative;
  transition: filter 0.5s;
}
.synopsis-locked.unlocked { filter: none; }
.synopsis-lock-label {
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  font-size: .34rem;
  color: #cc0000;
  letter-spacing: 2px;
  background: #040000;
  padding: 4px 10px;
  border: 1px solid #440000;
  pointer-events: none;
  white-space: nowrap;
}
```

Step 2 — Add `class="synopsis-locked"` and a `.synopsis-lock-label` child to 2–3 story synopsis elements in `stories.html`.

Step 3 — Add to inline script in `stories.html`:
```javascript
function checkSynopsisUnlocks() {
  const level = parseInt(localStorage.getItem('wncore_clearance') || '0');
  if (level >= 2) {
    document.querySelectorAll('.synopsis-locked').forEach(el => {
      el.classList.add('unlocked');
      el.querySelector('.synopsis-lock-label')?.remove();
    });
  }
}
window.addEventListener('supabase-config-ready', checkSynopsisUnlocks);
document.addEventListener('DOMContentLoaded', checkSynopsisUnlocks);
```

---

### IDEA 16 — Logo "pulse" — slow heartbeat glow animation

Add to `style.css`:
```css
@keyframes _logo_pulse {
  0%, 100% { text-shadow: 0 0 8px rgba(200,0,0,0.15); }
  50%       { text-shadow: 0 0 22px rgba(200,0,0,0.45), 0 0 40px rgba(200,0,0,0.1); }
}
.logo, .site-logo, [class*="logo-"] {
  animation: _logo_pulse 4s ease-in-out infinite;
}
```
Check the actual logo class/ID in `index.html` and adjust selector to match exactly.

---

### IDEA 17 — AI chat messages briefly corrupt mid-render (interference effect)

In `chat.js`, find where incoming AI messages are appended to the DOM. After appending, call:
```javascript
function maybeGlitchAIMessage(el) {
  if (Math.random() > 0.125) return; // 1 in 8
  const GLITCH = '▓█▒░╬┼╠╣';
  const text = el.textContent;
  if (text.length < 10) return;
  const start = Math.floor(text.length * 0.3 + Math.random() * text.length * 0.4);
  const len = 2 + Math.floor(Math.random() * 3);
  el.textContent = text.slice(0, start)
    + Array.from({length: len}, () => GLITCH[Math.floor(Math.random() * GLITCH.length)]).join('')
    + text.slice(start + len);
  setTimeout(() => { el.textContent = text; }, 800 + Math.random() * 400);
}
```
Call `maybeGlitchAIMessage(messageTextElement)` right after each AI message element is inserted.

---

### IDEA 18 — Dhaka location echo in ticker (Bengali language visitors)

Add to `ticker.js` or main ticker init block in `main.js`:
```javascript
(function dhakaTicker() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const lang = navigator.language || '';
  if (!(tz === 'Asia/Dhaka' || lang.startsWith('bn'))) return;
  setTimeout(() => {
    const inner = document.getElementById('ticker-inner');
    if (!inner) return;
    const item = document.createElement('span');
    item.className = 'ticker-item';
    item.style.cssText = 'color:#cc0000;font-size:.9em;';
    item.textContent = '◆ ঢাকা নোড সক্রিয় — সিগন্যাল সনাক্ত হয়েছে ◆ ';
    inner.appendChild(item);
  }, 5000);
})();
```

---

### IDEA 19 — "Dead Channel" — a secret page only findable through console lore

Create `dead-channel.html`:
```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="robots" content="noindex, nofollow">
<title>— — —</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box;}
  body{background:#000;overflow:hidden;height:100vh;width:100vw;cursor:none;}
  canvas{display:block;width:100%;height:100%;}
  #msg{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
    font-family:'Space Mono',monospace;font-size:1rem;color:#cc0000;
    letter-spacing:4px;opacity:0;transition:opacity 4s ease;text-align:center;
    text-shadow:0 0 20px rgba(255,0,0,0.5);pointer-events:none;line-height:2;}
  #freq{position:fixed;bottom:20px;right:20px;font-family:'Space Mono',monospace;
    font-size:.38rem;color:#330000;letter-spacing:2px;}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="msg">you weren't supposed to find this.<br><span style="font-size:.5rem;color:#440000;">88.7 FM — WNCORE — SIGNAL INTACT</span></div>
<div id="freq">— — — FM</div>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
resize();
window.addEventListener('resize', resize);
function drawStatic() {
  const img = ctx.createImageData(canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.floor(Math.random() * 60);
    d[i] = v * 1.2; d[i+1] = 0; d[i+2] = 0; d[i+3] = 220;
  }
  ctx.putImageData(img, 0, 0);
  requestAnimationFrame(drawStatic);
}
drawStatic();
setTimeout(() => { document.getElementById('msg').style.opacity = '1'; }, 30000);
</script>
</body>
</html>
```

The URL is planted in `console-lore.js` (Idea 5) for Level 3+ visitors only.

---

### IDEA 20 — "The Weight of Visits" — scanlines get denser the more you return

In `wrongness.js` inside `WrongnessEngineV4`, after the driftLevel block:
```javascript
const densityLevel = Math.min(W.visitCount, 10);
if (densityLevel >= 3) {
  const densityStyle = document.createElement('style');
  const scanlineOpacity = (0.018 + (densityLevel - 3) * 0.004).toFixed(4);
  const glowIntensity = (0.15 + (densityLevel - 3) * 0.02).toFixed(2);
  densityStyle.textContent = `
    body::after {
      background: repeating-linear-gradient(
        0deg, transparent, transparent 2px,
        rgba(255,0,0,${scanlineOpacity}) 2px,
        rgba(255,0,0,${scanlineOpacity}) 4px
      ) !important;
    }
    .card, .story-card, [class*="card"] {
      box-shadow: 0 0 ${Math.round(parseFloat(glowIntensity) * 60)}px rgba(200,0,0,${glowIntensity}) !important;
    }
  `;
  document.head.appendChild(densityStyle);
}
```

---

## SUMMARY TABLE FOR HAIKU

| # | Type | Action | Files Affected |
|---|------|---------|----------------|
| B1 | Bug | Remove duplicate gallery.html from sitemap | sitemap.xml |
| B2 | Bug | Add cache headers | vercel.json |
| B3 | Bug | Convert images to WebP | images/, all HTML |
| B4 | Bug | Fix retro-tv click at source, delete fix file | retro-tv-admin.js, retro-tv-fix.js, index.html |
| B5 | Bug | Remove duplicate sb client creation | page-loader-fix.js |
| B6 | — | **INTENTIONAL — SKIP** | wrongness.js |
| B7 | Bug | Remove admin from sitemap, add noindex | sitemap.xml, admin.html |
| B8 | Bug | Restrict CORS to siharu.vercel.app | api/ai-chat-v2.js, api/ai-convo.js, api/ai.js |
| B9 | Bug | Fix package.json scripts | package.json |
| B10 | Bug | Trim font loading per page | all HTML pages |
| B11 | Bug | Audit webllm vs api/ai.js rooms — **ASK DEV BEFORE DELETE** | webllm-chat.js |
| B12 | Bug | Add blackrain.html link at clearance Level 3 | clearance.js |
| B13 | Bug | Gate community widget to index/stories/newspaper only | lunas-engine-patches.js |
| M1–M10 | Merge | File consolidations — follow delete protocol | various |
| I1–I20 | Ideas | New ARG/atmosphere features | various |