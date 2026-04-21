# SIHARU ARCHIVE — COMPLETE AUDIT V2
> For Claude (Haiku or any model) to execute. Read every section before touching any file.
> Last audited: April 2026 against the live codebase in Siharu-s-archive-main.zip

---

## ⚠️ MANDATORY PROTOCOL — READ BEFORE DOING ANYTHING

1. **Before deleting any file or function**, `grep -rn "filename_or_functionName"` across ALL `.html` and `.js` files first.
2. **List at the top of your reply** exactly what you changed, what file it was in, and what line number.
3. **Never reorder `<script>` tags** without mapping the dependency chain first.
4. **Never remove a global function** (`window.X = ...`) without confirming nothing else calls it.
5. If a section below says **"VERIFIED INTENTIONAL — DO NOT TOUCH"**, skip it completely.

---

## STATUS OF PREVIOUS AUDIT ITEMS

These were fixed in the codebase already — **DO NOT re-apply them:**

| Item | Status |
|------|--------|
| Bug 2 — Cache headers in vercel.json | ✅ FIXED — cache headers exist |
| Bug 5 — Duplicate `window.sb` creation | ✅ FIXED — `config.js` comment says "MERGED FROM page-loader-fix.js" |
| Bug 4 — retro-tv-fix.js stacking listeners | ✅ FIXED — `retro-tv-admin.js:84` uses `tv.onclick = function(e)` not `addEventListener` |
| Bug 9 — package.json wrong scripts | ✅ FIXED — scripts are `"dev": "vercel dev"` |
| Bug 13 — community widget on all pages | ✅ FIXED — `lunas-engine-patches.js:662` gates it to `isIndex || isStories || isNewspaper` |
| Bug 12 — blackrain.html missing from clearance | ✅ FIXED — `clearance.js:241` adds RPG link |
| Bug 19 — dead-channel.html | ✅ EXISTS — file is present and correctly hidden from robots |

**Still open from previous audit:** Bugs 1, 7, 8, 10, 3, and all Ideas. Covered below.

---

## SECTION 1 — CONFIRMED BUGS (NEW, NOT IN PREVIOUS AUDIT)

---

### BUG A — `transitions.js` breaks on Ctrl+click / middle-click

**File:** `transitions.js`
**Problem:** When a user Ctrl+clicks or middle-clicks a link (to open in a new tab), the overlay fades to black and stays stuck — blocking the page — because `window.location.href` doesn't change on the current tab. The `setTimeout` fires but navigates nowhere relevant.

**Exact current code (full file):**
```javascript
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
```

**Fix — add modifier key guard BEFORE the `e.preventDefault()` line:**
```javascript
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a) return;
  // NEW: let modifier-key clicks and middle-clicks open in new tab normally
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
  const href = a.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto') || href.startsWith('javascript')) return;
  e.preventDefault();
  overlay.style.opacity = '1';
  overlay.style.pointerEvents = 'all';
  setTimeout(() => { window.location.href = href; }, 220);
});
```

**Pages affected:** ALL pages (transitions.js loads everywhere)
**Risk:** LOW — adding a guard, not removing anything

---

### BUG B — `lunas-engine-patches.js` calls `initDecodedSignalsBoard()` TWICE on stories.html

**File:** `lunas-engine-patches.js`
**Lines:** 662–670 (approximately)

**Exact current code:**
```javascript
if (isIndex || isStories || isNewspaper) {
  initCommunityWidget();
  initDecodedSignalsBoard();   // ← FIRST CALL
}

if (isStories) {
  patchStoryTVHover();
  setTimeout(initDecodedSignalsBoard, 500);  // ← SECOND CALL 500ms later
}
```

`initDecodedSignalsBoard()` has an internal guard: `if (document.getElementById('decoded-signals-board')) return;`
So the second call won't inject a second widget — BUT it does fire a Supabase `.select()` query and set up a second Realtime subscription (`loadDecoded()` runs again inside the `setTimeout`). This means the stories page subscribes to the decoded-signals channel **twice**, doubling database read calls.

**Fix — remove the `setTimeout(initDecodedSignalsBoard, 500)` line only:**
```javascript
if (isIndex || isStories || isNewspaper) {
  initCommunityWidget();
  initDecodedSignalsBoard();
}

if (isStories) {
  patchStoryTVHover();
  // REMOVED: setTimeout(initDecodedSignalsBoard, 500);
}
```

**Pages affected:** `stories.html` only
**Risk:** LOW — removing a duplicate call, the first call already handles it

---

### BUG C — `wrongness.js` injects red scanlines on ALL themes (breaks themes 2 and 3)

**File:** `wrongness.js`
**Lines:** ~21–39

**Problem:** The "Weight of Visits" density effect (Idea 20) injects a `<style>` with `rgba(255,0,0,...)` scanlines via `!important`. This overrides themes 2 (newspaper/light) and 3 (library/sepia) which have completely different color palettes. On theme 2, red scanlines appear over a light cream background. On theme 3, they clash with the amber palette.

**Exact current code block:**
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
    ...
  `;
  document.head.appendChild(densityStyle);
}
```

**Fix — wrap the entire block in a theme check:**
```javascript
const densityLevel = Math.min(W.visitCount, 10);
// NEW: only apply scanline density on theme 1 (horror/dark) or unset theme
const currentTheme = document.documentElement.getAttribute('data-theme');
if (densityLevel >= 3 && (!currentTheme || currentTheme === '1')) {
  const densityStyle = document.createElement('style');
  const scanlineOpacity = (0.018 + (densityLevel - 3) * 0.004).toFixed(4);
  const glowIntensity = (0.15 + (densityLevel - 3) * 0.02).toFixed(2);
  // ... rest of the block unchanged ...
  document.head.appendChild(densityStyle);
}
```

**Pages affected:** All pages that load `wrongness.js` (index, stories, newspaper, gallery, characters, 404)
**Risk:** LOW — gating behind a condition, not removing

---

### BUG D — `performance.js` MutationObserver invalidates DOM cache on every mutation

**File:** `performance.js`
**Lines:** ~172–183

**Problem:** The observer is configured with `subtree: true` AND clears the entire cache on every mutation. The news ticker, chat messages, and any dynamic content update the DOM constantly. This means `clearDOMCache()` fires dozens of times per second, and the `queryCached` function is never actually faster than a direct `querySelector` because the cache is always being cleared.

**Exact current code:**
```javascript
const observer = new MutationObserver(() => {
  setupLazyLoading();
  clearDOMCache();
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
  attributes: false,
  characterData: false
});
```

**Fix — only re-run on direct children of body, with a debounce:**
```javascript
// NEW: debounce to avoid running on every ticker text node update
const debouncedRefresh = debounce(() => {
  setupLazyLoading();
  clearDOMCache();
}, 1000);

const observer = new MutationObserver((mutations) => {
  // Only care about new ELEMENT nodes added (not text changes in ticker etc.)
  const hasNewElements = mutations.some(m =>
    Array.from(m.addedNodes).some(n => n.nodeType === 1)
  );
  if (hasNewElements) debouncedRefresh();
});

observer.observe(document.body, {
  childList: true,
  subtree: false,  // CHANGED: was true — now only watches direct children of body
  attributes: false,
  characterData: false
});
```

**Pages affected:** All pages that load `performance.js` (stories.html, chapters.html per their script lists)
**Risk:** LOW — making it less aggressive, not removing

---

### BUG E — `dead-channel.html` runs uncapped canvas RAF loop (CPU spike on high-refresh monitors)

**File:** `dead-channel.html`
**Lines:** 29–39 (the `drawStatic` function and its call)

**Problem:** `drawStatic()` calls `requestAnimationFrame(drawStatic)` with no frame rate cap. On a 144Hz monitor it runs 144 times/second. Each call does a full `createImageData(width, height)` fill — on a 1920×1080 canvas that's 8.3 million pixel writes per frame × 144 = over a billion pixel operations per second. This will spike CPU and drain laptop batteries.

**Exact current code:**
```javascript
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
```

**Fix — cap to 20fps (static noise doesn't need more):**
```javascript
let _lastFrame = 0;
function drawStatic(timestamp) {
  requestAnimationFrame(drawStatic);
  // NEW: cap to ~20fps — static noise doesn't need high refresh
  if (timestamp - _lastFrame < 50) return;
  _lastFrame = timestamp;
  const img = ctx.createImageData(canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.floor(Math.random() * 60);
    d[i] = v * 1.2; d[i+1] = 0; d[i+2] = 0; d[i+3] = 220;
  }
  ctx.putImageData(img, 0, 0);
}
requestAnimationFrame(drawStatic);
```

**Note:** Also change `setTimeout(() => { document.getElementById('msg').style.opacity = '1'; }, 3000);` — the current timeout is already 3 seconds (not 30000 as in the audit idea). This is fine.

**Pages affected:** `dead-channel.html` only
**Risk:** ZERO — isolated page, no dependencies

---

### BUG F — `stories.js` has duplicate 90-drop rain loop (maintenance hazard + theming bug)

**File:** `stories.js`

**Problem:** The exact same `for (let i = 0; i < dropCount; i++)` loop for creating rain drops is written out **twice** — once inside `handleStoryClick()` and once inside the theme toggle handler. If rain behavior ever needs to change, both copies must be updated manually. They can also drift out of sync (the theme toggle version has slightly different variable naming).

**Fix — extract into a shared function. Add this function BEFORE `handleStoryClick`:**
```javascript
// NEW shared rain builder — called from handleStoryClick and theme toggle
function buildRainDrops(container, isLight) {
  container.innerHTML = '';
  for (let i = 0; i < 90; i++) {
    const drop = document.createElement('div');
    drop.className = 'drop';
    drop.style.left = (Math.random() * 110 - 10) + '%';
    const height = Math.random() * 30 + 20;
    drop.style.height = height + 'px';
    drop.style.width = (Math.random() * 1.2 + 0.8) + 'px';
    drop.style.opacity = (Math.random() * 0.4 + 0.55).toString();
    const duration = (Math.random() * 0.4 + 0.3).toFixed(2);
    drop.style.animationDuration = duration + 's';
    drop.style.animationDelay = (Math.random() * -2).toFixed(2) + 's';
    const windX = isLight ? (Math.random() * 60 + 60) : (Math.random() * 40 + 40);
    drop.style.setProperty('--wind-x', windX + 'px');
    drop.style.setProperty('--fall-y', (Math.random() * 200 + 700) + 'px');
    container.appendChild(drop);
  }
}
```

Then in `handleStoryClick`, replace the drop loop with: `buildRainDrops(rainContainer, document.body.classList.contains('light-mode'));`

Then in the theme toggle handler, replace the drop loop with: `buildRainDrops(rainContainer, isLight);`

**Pages affected:** `stories.html` only
**Risk:** LOW — pure refactor

---

### BUG G — `readChapters()` in `stories.js` is a placeholder `alert()`

**File:** `stories.js`
**Lines:** 60–62

**Problem:** 
```javascript
function readChapters(synopsisBox) {
  alert('Drifters are on their way...');
}
```
`grep -rn "readChapters"` shows this function exists in `stories.js` but is NOT called from `stories.html` — the HTML uses direct `onclick="location.href='chapters.html?story=...'` buttons instead. So this function is dead code. However it still exists and could confuse future editors.

**Fix — replace with a no-op comment or remove:**
```javascript
// readChapters() — deprecated. Navigation handled by inline onclick buttons in stories.html
// Kept as stub to avoid 'not defined' errors if any external script calls it
function readChapters(synopsisBox) {
  const storyId = synopsisBox?.closest('[data-story]')?.getAttribute('data-story') || 'another-sky';
  window.location.href = 'chapters.html?story=' + storyId;
}
```

**Pages affected:** `stories.html` only
**Risk:** ZERO — currently dead code

---

### BUG H — `sitemap.xml` still has `gallery.html` listed TWICE (from previous audit, unfixed)

**File:** `sitemap.xml`

**Confirmed:** Current sitemap has `gallery.html` at priority `0.9` only once — wait, let me clarify. The current sitemap in the zip does NOT contain a duplicate gallery.html entry. **This bug is already fixed.** Skip it.

---

### BUG I — `admin.html` not protected from search indexing (from previous audit, check status)

**File:** `admin.html`

**Check:** The current sitemap does NOT contain `admin.html`. However, `admin.html` itself needs a `<meta name="robots" content="noindex, nofollow">` tag in its `<head>`. Verify with:
```bash
grep -n "noindex\|robots" /path/to/admin.html
```
If not present, add it inside `<head>`:
```html
<meta name="robots" content="noindex, nofollow">
```

---

### BUG J — CORS is wide open on AI API endpoints (from previous audit, still unfixed)

**Files:** `api/ai-chat-v2.js`, `api/ai-convo.js`, `api/ai.js`

**Problem:** All three files contain:
```javascript
res.setHeader('Access-Control-Allow-Origin', '*');
```
This means anyone can call your AI endpoint from any domain and burn your API quota.

**Fix — in EACH of the three files, find the line above and replace it with:**
```javascript
const allowedOrigins = ['https://siharu.vercel.app'];
const reqOrigin = req.headers.origin;
if (allowedOrigins.includes(reqOrigin)) {
  res.setHeader('Access-Control-Allow-Origin', reqOrigin);
  res.setHeader('Vary', 'Origin');
}
```

**Important:** Do not remove the existing `Access-Control-Allow-Methods` or `Access-Control-Allow-Headers` lines — only replace the `Allow-Origin` line.

**Risk:** LOW but test locally first — if you have multiple Vercel preview URLs that need to hit the API, add them to `allowedOrigins`.

---

### BUG K — Font loading loads 10+ font families on every page (from previous audit, unfixed)

**File:** `index.html` (and others)

**Problem:** The main `index.html` font link loads 10 families in one request. Chapters.html, stories.html, and others load subsets. The issue is `display=swap` being applied to decorative fonts (Anton, Bebas Neue, Press Start 2P) — these fonts cause layout shift when they load because their character widths differ from fallbacks.

**Fix per page:**

`index.html` — split the one giant link into two:
```html
<!-- Body text fonts — swap acceptable -->
<link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Inter:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@300;400;500&family=Crimson+Pro:ital,wght@0,300;0,400;0,600;1,300;1,400&display=swap" rel="stylesheet">
<!-- Decorative fonts — optional (don't block, use fallback if slow) -->
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Press+Start+2P&family=Orbitron:wght@400;600;700;900&family=Rajdhani:wght@300;400;500;600;700&family=Share+Tech+Mono&family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&display=optional" rel="stylesheet">
```

Also add `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` alongside the existing `preconnect` to fonts.googleapis.com.

---

## SECTION 2 — OPTIMIZATIONS

---

### OPT 1 — Missing `color-scheme` meta tag causes white flash on cold load

**Files:** ALL html pages

**Problem:** Browsers show a white background before CSS loads on first visit. A one-line meta tag fixes this.

**Fix — add inside `<head>` on every HTML page:**
```html
<meta name="color-scheme" content="dark">
```
For `stories.html` which has a light mode: `<meta name="color-scheme" content="dark light">`

---

### OPT 2 — `wrongness.js` is loaded synchronously (blocks first paint)

**Files:** `index.html`, `stories.html`, `newspaper.html`, `gallery.html`, `characters.html`, `404.html`

**Problem:** `wrongness.js` is 57KB and loaded via `<script src="wrongness.js">` without `defer`. It runs during HTML parse, blocking render.

**Fix:** On every page that loads it, change:
```html
<script src="wrongness.js"></script>
```
to:
```html
<script src="wrongness.js" defer></script>
```

`wrongness.js` only runs logic on `DOMContentLoaded` and `localStorage` — it has no DOM writes that need to happen during parse. Deferring it is safe.

**Verify:** `grep -n "document.write\|innerHTML" wrongness.js` — if this returns nothing, defer is safe.

---

### OPT 3 — No `og:image` on `chapters.html` or `stories.html`

**Files:** `chapters.html`, `stories.html`

**Check result:** Neither file contains `og:image` meta tags. When readers share chapter links, social previews show nothing or inherit a bad default.

**Fix for `chapters.html` — add inside `<head>`:**
```html
<meta property="og:image" content="https://siharu.vercel.app/images/Retrotv.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="twitter:image" content="https://siharu.vercel.app/images/Retrotv.png">
<meta property="twitter:card" content="summary_large_image">
```

Same for `stories.html`.

**Note:** Ideally create a dedicated story card image (dark background, "ANOTHER SKY" in Space Mono), but the Retrotv.png is better than nothing.

---

### OPT 4 — Images are uncompressed PNGs (still unfixed from previous audit)

**Problem:** Large PNG files (1–1.7MB each) re-download on every visit even with caching, because cache only helps returning visitors.

**Fix:**
1. Go to https://squoosh.app
2. Upload each PNG in `/images/`
3. Set format to WebP, quality 80
4. Download and save as `.webp` alongside the `.png`
5. In HTML files, wrap image tags:
```html
<picture>
  <source srcset="images/Retrotv.webp" type="image/webp">
  <img src="images/Retrotv.png" alt="WNCORE Retro TV" loading="lazy">
</picture>
```
**Keep** OG/Twitter meta tags pointing at `.png` — social crawlers don't support WebP.

---

## SECTION 3 — NEW ARG & VISUAL FEATURES TO ADD

> These are additions only. Nothing below removes existing code.

---

### FEATURE 1 — Cursor trail on Theme 1 (horror aesthetic)

**File:** Add to `main.js` or `style.css` + `main.js`

**What it does:** A subtle red pixel trail follows the cursor only on Theme 1. Fades out after ~700ms. Uses a pool of 8 pre-created `div` elements (no layout reflow on mousemove).

**Add to `style.css`:**
```css
/* Cursor trail — theme 1 only */
[data-theme="1"] .cursor-trail-dot,
:root:not([data-theme]) .cursor-trail-dot {
  position: fixed;
  width: 4px;
  height: 4px;
  background: rgba(200, 0, 0, 0.7);
  border-radius: 50%;
  pointer-events: none;
  z-index: 99998;
  transition: opacity 0.7s ease, transform 0.7s ease;
}
.cursor-trail-dot.fade {
  opacity: 0;
  transform: scale(0.3);
}
```

**Add to bottom of `main.js` (before closing or after existing code):**
```javascript
// ── Cursor trail — Theme 1 only ──
(function cursorTrail() {
  const POOL_SIZE = 8;
  const dots = [];

  function isTheme1() {
    const t = document.documentElement.getAttribute('data-theme');
    return !t || t === '1';
  }

  // Create pool of dots
  for (let i = 0; i < POOL_SIZE; i++) {
    const d = document.createElement('div');
    d.className = 'cursor-trail-dot fade';
    document.body.appendChild(d);
    dots.push(d);
  }

  let head = 0;
  window.addEventListener('mousemove', (e) => {
    if (!isTheme1()) return;
    const dot = dots[head % POOL_SIZE];
    dot.style.left = e.clientX - 2 + 'px';
    dot.style.top  = e.clientY - 2 + 'px';
    dot.classList.remove('fade');
    clearTimeout(dot._t);
    dot._t = setTimeout(() => dot.classList.add('fade'), 60);
    head++;
  });
})();
```

**Pages affected:** Only index.html (where main.js loads) — can copy to other pages if desired
**Risk:** ZERO — additive only, gated to theme 1

---

### FEATURE 2 — Tab title drifts after 8 minutes (already in audit, confirming it's still missing)

**File:** `main.js`

**Check:** `grep -n "titleDrift\|document.title\|driftTitles" main.js` — if this returns nothing, the feature was never added.

**Add to `main.js`:**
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
    '— — —',
    'are you still here.',
  ];
  let driftIndex = 0;
  let driftInterval = null;

  setTimeout(() => {
    driftInterval = setInterval(() => {
      document.title = driftTitles[driftIndex % driftTitles.length];
      driftIndex++;
    }, 30000);
  }, 8 * 60 * 1000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      document.title = originalTitle;
      driftIndex = 0;
    }
  });
})();
```

---

### FEATURE 3 — `[T+HH:MM:SS]` survival timestamps in chat (still missing)

**File:** `chat.js`

**Check:** `grep -n "toLocaleTimeString\|getHours\|formatTime\|timestamp" chat.js | head -10`

Find where timestamps are formatted and replace that function with:
```javascript
function formatChatTime(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const midnight = new Date(d);
  midnight.setHours(0, 0, 0, 0);
  const sec = Math.floor((d - midnight) / 1000);
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `[T+${h}:${m}:${s}]`;
}
```

---

### FEATURE 4 — Gallery static interference on hover (still missing)

**File:** `gallery.css`

**Add to `gallery.css`:**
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

**Risk:** ZERO — CSS only, no JS

---

### FEATURE 5 — AI chat messages glitch mid-render (still missing)

**File:** `chat.js`

**After finding the block where incoming AI messages are inserted into the DOM**, call this function on the message element:
```javascript
function maybeGlitchAIMessage(el) {
  if (Math.random() > 0.125) return; // 1 in 8 chance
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

Call `maybeGlitchAIMessage(messageElement)` right after each AI message is inserted.

---

### FEATURE 6 — Dhaka location echo in ticker for Bengali visitors (still missing)

**File:** `ticker.js` or bottom of `main.js`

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

## SECTION 4 — NEW SECTIONS TO ADD TO THE WEBSITE

> These are whole new pages/sections. Each one is self-contained and doesn't modify existing pages.

---

### NEW PAGE A — `transmission-log.html` (Signal Archive / Lore Breadcrumb Page)

**Concept:** An in-world page that looks like a degraded radio transmission log — timestamps, garbled signal fragments, and decoded messages that hint at the story's lore. Clearance Level 1+ to view basic logs. Level 3+ reveals redacted entries.

**How it fits:** Links from `newspaper.html` as a "see full transmission archive" link and from `classified.html`. Adds a breadcrumb trail between the newspaper and the story.

**Visual style:**
- Monospace terminal aesthetic
- Each "log entry" is a row: `[DATE] [FREQ] [SIGNAL STRENGTH] MESSAGE`
- Some entries are corrupted with blocks: `████ detected at ████ — do not approach`
- Red blinking cursor at the end of the most recent entry
- Subtle scanline overlay

**ARG function:** Players decode fragments to find coordinates/keywords that unlock `classified.html` content. This replaces the current gap between "I found the newspaper" and "I found classified."

---

### NEW PAGE B — `signal-map.html` (Interactive World Map)

**Concept:** A static world map (SVG or canvas) showing "active signal nodes" — glowing dots on cities where WNCORE broadcasts. Dhaka is always the brightest. Other cities fade in/out based on the time of day. Clicking a node shows a short in-world broadcast snippet from that region.

**How it fits:** Linked from the index page hero section as "NETWORK STATUS — GLOBAL NODES."

**Visual style:**
- Dark world map silhouette on black
- Glowing red dots for active nodes, dim dots for lost signals
- Tooltip on hover: `DHAKA NODE — SIGNAL STRONG — 88.7 FM`
- Corrupted nodes show static tooltip: `████ — SIGNAL LOST — LAST CONTACT: [DATE]`

**ARG function:** Nodes "going offline" over time (via `wrongness.js` visit count) mirrors the deteriorating world in Another Sky. Nodes near the Himalayan region (for Simulunas) are always marked "DISRUPTED."

---

### NEW PAGE C — `field-reports.html` (Survivor Field Dispatches)

**Concept:** A page that looks like a collection of short handwritten dispatches — survivor notes found in the field. Format is "REPORT #XXX — LOCATION — DATE — CONTENT." Some are AI-generated (from existing chat AI), some are hardcoded lore.

**How it fits:** Linked from `stories.html` below the Simulunas synopsis as "READ FIELD DISPATCHES FROM THE GROUND."

**Visual style:**
- Paper texture (CSS — no image needed: `background: repeating-linear-gradient(...)` with parchment tones)
- Typewriter font
- Reports have stamps: "UNVERIFIED" / "CONFIRMED" / "CLASSIFIED"
- Clearance Level 2+ unlocks the classified dispatches

**ARG function:** Some dispatches reference the yellow fog (Fog of Medusa) from Simulunas — connecting both stories without stating it explicitly.

---

### NEW SECTION D — Parallax "Reality Drift" section on `index.html`

**Concept:** Between the hero section and the stories/news cards, add a full-width section that scrolls with a parallax effect. Three layers:
- Background: slowly drifting static (like dead-channel.html but subtle, 5% opacity)
- Middle: large text "REALITY IS NOT GUARANTEED" in very faint letters
- Foreground: a horizontal line of site stats that look like sensor readings: `VISITORS MONITORED: [count] | SIGNALS INTERCEPTED: [random] | DAYS SINCE INCIDENT: [date diff]`

**Implementation:** CSS `position: sticky` layers + slight `transform: translateY()` offset on scroll via `throttled-scroll` event (already exists in performance.js).

**ARG function:** The "DAYS SINCE INCIDENT" counter can be tied to a hardcoded date that matches the in-world timeline. Readers who track it realize it's counting toward something.

---

### NEW SECTION E — `newspaper.html` — "MISSING PERSONS" column

**Concept:** Add a recurring column to the newspaper page styled as a missing persons bulletin. Each "missing person" is a fictional character with a description, last known location, and a small black-and-white portrait (CSS-generated or placeholder). Anne from Another Sky appears here around Chapter 9 (when she disappears).

**How it fits:** Added as a new column section in the existing newspaper layout. No existing code needs changing.

**ARG function:** Players who read chapters AND the newspaper will see Anne's missing persons entry appear around the same time her messages stop in the story. This is the cross-media payoff.

---

### NEW SECTION F — Animated "Fog of Medusa" warning banner on `stories.html`

**Concept:** A dismissible banner at the top of `stories.html` (above the story cards) styled as an emergency alert:

```
⚠ ENVIRONMENTAL ADVISORY — MEDUSA-CLASS ATMOSPHERIC EVENT DETECTED IN SECTOR 7-B
Yellow particulate fog reported — do not approach ground level — seek elevated position
[DISMISS] [MORE INFO →]
```

"MORE INFO" links to a placeholder or `transmission-log.html`. This banner only appears after the user's 3rd visit (connecting to the `wrongness.js` visit counter).

**How it fits:** Connects Simulunas's fog directly to the Another Sky world without breaking the fourth wall. To a new reader it looks like site lore. To a careful reader it's a direct crossover.

**Implementation:**
```javascript
// Add to stories.html inline script
(function fogBanner() {
  const visits = parseInt(localStorage.getItem('_w_vc') || '0');
  if (visits < 3) return;
  if (localStorage.getItem('_fog_dismissed')) return;
  const banner = document.createElement('div');
  banner.style.cssText = `
    background: #0a0000; border: 1px solid #550000; border-left: 4px solid #cc0000;
    padding: 10px 16px; font-family: 'Space Mono', monospace; font-size: .38rem;
    color: #aa2222; letter-spacing: 1px; display: flex; justify-content: space-between;
    align-items: center; margin-bottom: 16px;
  `;
  banner.innerHTML = `
    <span>⚠ ENVIRONMENTAL ADVISORY — MEDUSA-CLASS ATMOSPHERIC EVENT IN SECTOR 7-B —
    Yellow particulate fog reported — avoid ground level</span>
    <span style="display:flex;gap:12px;flex-shrink:0;margin-left:16px;">
      <a href="transmission-log.html" style="color:#550000;text-decoration:none;border:1px solid #330000;padding:3px 8px;">MORE INFO →</a>
      <button onclick="this.parentElement.parentElement.remove();localStorage.setItem('_fog_dismissed','1')"
        style="background:none;border:1px solid #330000;color:#440000;cursor:pointer;padding:3px 8px;font-family:inherit;font-size:inherit;">DISMISS</button>
    </span>
  `;
  const container = document.querySelector('.stories-container, #stories, main') || document.body;
  container.prepend(banner);
})();
```

---

## SECTION 5 — VISUAL & ANIMATION IMPROVEMENTS

---

### VISUAL 1 — Logo heartbeat pulse (still missing from previous audit)

**File:** `style.css`

**Add:**
```css
@keyframes _logo_pulse {
  0%, 100% { text-shadow: 0 0 8px rgba(200,0,0,0.15); }
  50%       { text-shadow: 0 0 22px rgba(200,0,0,0.45), 0 0 40px rgba(200,0,0,0.1); }
}
.logo-siharu {
  /* ADD this line alongside existing animation: */
  animation: rgbSplit 15s infinite, _logo_pulse 4s ease-in-out infinite;
  animation-delay: 3s, 0s;
}
```

**Note:** Check that `.logo-siharu` doesn't already have a conflicting `animation` shorthand. If it does, extend it: `animation: rgbSplit 15s infinite 3s, _logo_pulse 4s ease-in-out infinite;`

---

### VISUAL 2 — Card hover shimmer effect (Theme 1)

**File:** `style.css`

**Add:**
```css
/* Subtle shimmer scan on card hover — Theme 1 only */
[data-theme="1"] .card,
:root:not([data-theme]) .card {
  overflow: hidden;
  position: relative;
}
[data-theme="1"] .card::before,
:root:not([data-theme]) .card::before {
  content: '';
  position: absolute;
  top: -100%;
  left: -60%;
  width: 40%;
  height: 300%;
  background: linear-gradient(
    105deg,
    transparent 40%,
    rgba(200,0,0,0.04) 50%,
    transparent 60%
  );
  transform: skewX(-10deg);
  transition: none;
  pointer-events: none;
  z-index: 1;
}
[data-theme="1"] .card:hover::before,
:root:not([data-theme]) .card:hover::before {
  animation: _card_shimmer 0.6s ease forwards;
}
@keyframes _card_shimmer {
  0%   { left: -60%; }
  100% { left: 120%; }
}
```

---

### VISUAL 3 — Smooth scroll behavior

**File:** `style.css`

**Add to `:root` block:**
```css
html {
  scroll-behavior: smooth;
}
```

---

### VISUAL 4 — Chapter reading progress indicator

**File:** `chapters.html` inline script

When a chapter is open and being read, a thin red progress bar at the top of the viewport (like a reading progress indicator) fills as the reader scrolls through the chapter content.

```javascript
(function readingProgress() {
  const bar = document.createElement('div');
  bar.style.cssText = `
    position: fixed; top: 0; left: 0; height: 2px; width: 0%;
    background: #cc0000; z-index: 99997;
    transition: width 0.1s linear;
    box-shadow: 0 0 6px rgba(200,0,0,0.5);
  `;
  document.body.appendChild(bar);

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = progress + '%';
  }, { passive: true });
})();
```

Add this to `chapters.html`'s inline script block.

---

## SUMMARY TABLE

| ID | Type | File(s) | Priority | Risk |
|----|------|---------|----------|------|
| A | Bug | transitions.js | HIGH | Low |
| B | Bug | lunas-engine-patches.js | HIGH | Low |
| C | Bug | wrongness.js | MEDIUM | Low |
| D | Bug | performance.js | MEDIUM | Low |
| E | Bug | dead-channel.html | MEDIUM | Zero |
| F | Bug | stories.js | LOW | Low |
| G | Bug | stories.js | LOW | Zero |
| H | — | sitemap.xml | ALREADY FIXED | — |
| I | Bug | admin.html | MEDIUM | Low |
| J | Bug | api/*.js | HIGH | Low |
| K | Bug | all HTML | MEDIUM | Low |
| OPT 1 | Optimization | all HTML | HIGH | Zero |
| OPT 2 | Optimization | all HTML | HIGH | Low |
| OPT 3 | Optimization | chapters.html, stories.html | LOW | Zero |
| OPT 4 | Optimization | images/ + HTML | MEDIUM | Low |
| Feature 1–6 | New ARG | various | — | Zero |
| New Page A–C | New pages | new files | — | Zero |
| New Section D–F | New sections | existing pages | — | Low |
| Visual 1–4 | Visual | style.css + scripts | — | Zero |
