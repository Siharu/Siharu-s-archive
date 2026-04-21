# SIHARU ARCHIVE — AUDIT CONTINUATION (PART 2)
> Continuation of SIHARU_WEBSITE_AUDIT_V2.md — new findings from deeper codebase read
> Read Part 1 first. This file adds to it, does not replace it.
> April 2026

---

## CORRECTIONS TO PART 1

### Part 1 items that are ALREADY DONE (do not re-apply):

| Part 1 Item | Status |
|-------------|--------|
| IDEA 12 — Chat survival timestamps `[T+HH:MM:SS]` | ✅ ALREADY IMPLEMENTED — `chat.js:1214–1222` |
| Feature 3 — survival timestamps | ✅ Already done, skip |

---

## SECTION 1 — CRITICAL BUG NOT IN PART 1

---

### BUG L — `mobile-universal.js` exists but is loaded on ZERO pages (the file is dead)

**This is the single biggest unfixed bug in the codebase.**

**File:** `mobile-universal.js` — 9KB mobile layer that fixes: iOS viewport, `--vh` CSS variable, passive scroll events, safe-area insets, input zoom prevention, touch device detection. It was written to be the "first script on every page."

**Verification:**
```bash
grep -rn "mobile-universal" /path/to/*.html
# Returns: nothing. Zero pages load it.
```

**Problem:** Without it, on mobile devices:
- iOS 100vh bug causes sections to overflow behind the browser chrome
- Touch events are not passive (scroll jank on old iPhones)
- No `env(safe-area-inset)` for notched phones (content hides behind the notch)
- Input fields zoom the viewport when focused on iOS (very jarring UX break)
- `.touch-device` class never gets set, so any CSS that targets it never fires

**Fix — add this as the FIRST `<script>` tag in `<head>` on every HTML page (before config.js, before stylesheets):**

```html
<script src="mobile-universal.js"></script>
```

**Pages to add it to:**
1. `index.html` — add before `<link rel="stylesheet" href="style.css">`
2. `stories.html` — add before line 8 (`<link rel="stylesheet" href="style.css">`)
3. `chapters.html` — add as first script
4. `newspaper.html` — add as first script
5. `gallery.html` — add as first script
6. `characters.html` — add as first script
7. `classified.html` — add as first script
8. `404.html` — add as first script
9. `dead-channel.html` — can skip (intentionally broken experience)
10. `admin.html` — can skip (internal tool)

**Risk:** LOW — the script is already written, tested, and self-contained. Adding it is the fix.

---

### BUG M — `world_state` has a `fog` boolean field that is never reflected in the UI

**Files:** `world.js`, `page-readers.js`, `lore.js`, all HTML pages

**What exists:**
- `world.js` tracks `WORLD_STATE.fog` (boolean, synced from Supabase `world_state` table)
- `page-readers.js:37` toggles `body.classList.toggle('fog-active', data.fog)` when fog is active
- `lore.js:getWorldState()` includes `${ws.fog?' Fog of Medusa ACTIVE.':''}` in the AI system prompt

**What's missing:** Zero CSS rules for `.fog-active` exist in any stylesheet. The class gets toggled on `<body>` but nothing in `style.css`, `stories.css`, or `stories-theme.css` responds to it. The admin can flip the fog on, and absolutely nothing changes visually.

**Fix — add to `style.css` after the existing theme blocks:**

```css
/* ══════════════════════════════════════════════════════════════
   FOG OF MEDUSA — WORLD STATE VISUAL EFFECT
   Triggered when admin sets world_state.fog = true in Supabase
══════════════════════════════════════════════════════════════ */

/* Subtle yellow-green tint bleeds into the background */
body.fog-active {
  --fog-tint: rgba(180, 160, 0, 0.04);
}

/* Scanline color shifts from red to sulfur-yellow when fog is active */
body.fog-active::after {
  background: repeating-linear-gradient(
    0deg, transparent, transparent 2px,
    rgba(180, 160, 0, 0.025) 2px,
    rgba(180, 160, 0, 0.025) 4px
  ) !important;
}

/* Cards get a faint yellow border glow instead of red */
body.fog-active .card,
body.fog-active [class*="card"],
body.fog-active .story-card {
  box-shadow: 0 0 12px rgba(160, 140, 0, 0.08) !important;
}

/* Ticker label turns yellow-amber */
body.fog-active .ticker-label {
  background: #5a4800 !important;
  color: #e8d000 !important;
}

/* Emergency alert bar appears at top of page */
body.fog-active::before {
  content: '⚠ MEDUSA-CLASS ATMOSPHERIC EVENT ACTIVE — AVOID GROUND LEVEL — SEEK ELEVATION';
  display: block;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 99999;
  background: #1a1400;
  border-bottom: 1px solid #5a4800;
  color: #c8a800;
  font-family: 'Space Mono', monospace;
  font-size: 0.38rem;
  letter-spacing: 2px;
  text-align: center;
  padding: 6px 16px;
  pointer-events: none;
}

/* Push content down so the alert bar doesn't overlap the header */
body.fog-active > header,
body.fog-active > nav {
  margin-top: 28px;
}

/* Logo shifts to amber when fog is active */
body.fog-active .logo-siharu {
  color: #c8a800 !important;
  text-shadow: 0 0 20px rgba(200, 168, 0, 0.3) !important;
}
```

**Also add to `stories-theme.css`** (so themes 2–4 also respond correctly):

```css
/* Theme 2 + fog */
[data-theme="2"] body.fog-active::before {
  background: #f0e8c0;
  color: #5a4800;
  border-bottom-color: #c8a800;
}

/* Theme 4 + fog — cyberpunk fog is sickly green */
[data-theme="4"] body.fog-active {
  --fog-tint: rgba(100, 180, 0, 0.04);
}
[data-theme="4"] body.fog-active::after {
  background: repeating-linear-gradient(
    0deg, transparent, transparent 2px,
    rgba(100, 180, 0, 0.025) 2px,
    rgba(100, 180, 0, 0.025) 4px
  ) !important;
}
```

**Risk:** LOW — purely additive CSS, gated behind a class that isn't set unless admin toggles it

---

## SECTION 2 — ARG DEPTH IMPROVEMENTS

---

### ARG 1 — Add Simulunas frequency to the signal scanner (currently has 5 slots, needs one more)

**File:** `arg-system.js`
**Current scanner frequencies and what they do:**
- `88.7` — WNCORE origin, "0.315126", NINE
- `91.3` — Lost Scientist, prion theory
- `99.9` — Moon Dome intercept, billionaires
- `103.5` — SUBJECT S direct address
- `107.1` — SIGNAL_KAGE direct

**Gap:** Nothing in the scanner references the yellow fog, the Himalayan incident, or Simulunas. There's a natural empty space around `95.x` or `93.x`.

**Fix — add one new entry to the `SECRETS` object in `arg-system.js`:**

Find the `SECRETS` object (around line 79) and add this entry:

```javascript
// Add AFTER the 91.3 entry, BEFORE the 99.9 entry:
95.4: {
  msg: '🌫 HIMALAYAN RELAY — CORRUPTED\n"copper and old rain. ozone but warmer.\nlike the air before a storm that never comes.\nEVA battery: 12%. sending anyway. someone\nplease find this."',
  code: '954',
  lore: 'Believed to be the last transmission from an EVA unit in the contamination zone — Himalayan sector'
},
```

**Why 95.4:** It's between two existing frequencies, tucked away. Players who scan systematically find it. Players who scan casually might miss it. The frequency is close enough to the 91.3 "Lost Scientist" slot that the two transmissions feel connected.

**The message:** This IS the Simulunas narrator's final transmission, transmitted through his EVA. The smell description ("copper and old rain. ozone but warmer.") matches the Fog of Medusa archive Som finds in Another Sky. Readers who play the scanner AND read both stories will recognize it.

---

### ARG 2 — Add `simulunas` command to the WNCORE terminal

**File:** `arg-system.js`
**Current commands:** `help, cls, status, intel, signal, blank-zone, incident-zero, ghuul-count, cygnus, supply, scan, decode, exit`

**Missing:** No terminal command exists for the Simulunas world. The `intel` command mentions "████ of Medusa — Germany, spreading east" but a direct `medusa` command doesn't exist.

**Fix — add two new commands to the `COMMANDS` object in `arg-system.js`:**

Find the `COMMANDS` object and add before the closing `}`:

```javascript
medusa: () => [
  'FOG OF MEDUSA — CLASSIFICATION: ATMOSPHERIC EVENT TYPE-7',
  '  First detection: 6 years before current world state',
  '  Origin zone: Himalayan sector — specific coordinates [REDACTED]',
  '  Chemical composition: [DATABASE ENTRY BLANK — see EVA logs]',
  '  Effect on organics: fatal, sub-60 minute exposure',
  '  Effect on synthetics: NONE — machines unaffected',
  '  Spread: ground-level — elevation provides protection',
  '  Status: Germany, spreading east — [PARTIAL — classified]',
  '  EVA relay received from sector: YES — [see freq 95.4]',
  '  WNCORE note: This is not a natural event.'
],
simulunas: () => [
  '[ACCESS RESTRICTED]',
  '  Project SIMULUNAS — classified designation for the',
  '  Himalayan Relay documentation effort.',
  '  Single operative: environmental classification',
  '  EVA unit: functional',
  '  Last confirmed position: summit ridge, ~5,400m',
  '  Last contact: [calculating] days ago',
  '  Status: [SIGNAL LOST — see freq 95.4]',
  '  Note: the operative was not military.',
  '  Note: the operative knew what was happening.',
  '  Note: they kept writing anyway.',
],
```

**Also update the `help` command** to include the new commands:

Find:
```javascript
help: () => ['{ cls · status · intel · signal · blank-zone · incident-zero',
              '  ghuul-count · cygnus · supply · scan · decode [base64] · exit }'],
```

Replace with:
```javascript
help: () => ['{ cls · status · intel · signal · blank-zone · incident-zero',
              '  ghuul-count · cygnus · supply · medusa · simulunas',
              '  scan · decode [base64] · exit }'],
```

---

### ARG 3 — Add a `simulunas` tab to `classified.html` (restricted content)

**File:** `classified.html`
**Current tabs:** Check the existing tab structure with:
```bash
grep -n "cl-tab\|data-section\|tab-label" classified.html | head -20
```

**Add a new tab** that only becomes readable at Clearance Level 3. Content: fragments of the EVA logs from Simulunas, formatted as corrupted data dumps.

**Find the `#cl-tabs` div and add:**
```html
<button class="cl-tab locked" data-tab="simulunas">
  SIMULUNAS
  <span class="tab-lock">🔒 CLR:3</span>
</button>
```

**Add the corresponding panel:**
```html
<div class="cl-section-panel" id="panel-simulunas">
  <div class="cl-section">
    <div class="cl-section-label">// PROJECT SIMULUNAS — EVA LOG FRAGMENTS</div>

    <div class="cl-doc">
      <div class="cl-doc-classification">TOP SECRET</div>
      <div class="cl-doc-title">EVA UNIT LOG — PARTIAL RECOVERY</div>
      <div class="cl-doc-body">
        <p>LOG #003 FRAGMENT — BATTERY: <span class="redact-hover">54%</span> — COMM STATUS: DEGRADED</p>
        <p>"EVA just ran a second scan on the [████████████] compound. Database entry confirmed present. Last modified: 6 years, 4 months ago. Content field: <strong>EMPTY</strong>. Entry was not deleted. It was emptied. Someone removed the data but left the skeleton. EVA says this is consistent with <span class="redact-hover">deliberate removal by an authorized user</span>."</p>
        <p>LOG #005 FRAGMENT — BATTERY: <span class="redact-hover">31%</span></p>
        <p>"It's beautiful. I don't know why I keep writing that. The fog is a perfect <strong>sulfur-yellow</strong> from horizon to horizon. In this light it has a shimmer. The EVA says I'm anthropomorphizing an atmospheric event. I said yes, I know, and kept looking."</p>
        <p>LOG #007 — EVA TRANSMISSION — AUTO-SENT AT 12% BATTERY</p>
        <p class="scramble-box" style="font-size:.42rem;letter-spacing:2px;">copper and old rain. ozone but warmer. like air before a storm that never comes. EVA battery 12%. sending anyway. find this.</p>
        <p style="font-size:.36rem;color:#440000;letter-spacing:1px;margin-top:8px;">// RELAY FREQ: 95.4 — SIGNAL LOCKED IN SCANNER</p>
      </div>
    </div>

    <div class="cl-doc">
      <div class="cl-doc-classification">CROSS-REFERENCE</div>
      <div class="cl-doc-title">ANOTHER SKY — CHAPTER 6 ARCHIVE NOTE</div>
      <div class="cl-doc-body">
        <p>Subject S (Som25) locates a government environmental report referencing the Medusa Incident during routine research. Report contains: <span class="redact-hover">"localized yellow particulate event — Himalayan sector — chemical signature: [unclassified]"</span>.</p>
        <p>Subject S does not follow up. This is consistent with the <strong>normalization response</strong> documented in all Phase 2 subjects.</p>
        <p>Note from Node 09 analyst: <em>The smell description in EVA log #005 matches the archive language Som25 will read in Chapter 6, word for word. This is not a coincidence. The archive language was extracted from the EVA logs. Someone put Simulunas's words into the official record.</em></p>
      </div>
    </div>
  </div>
</div>
```

**Add unlock logic** — find the existing tab unlock JavaScript in `classified.html` and add the Simulunas tab to the Clearance Level 3 unlock block.

---

### ARG 4 — The `incident-zero` terminal command says "First Ghuul — Dhaka" but doesn't connect to Som

**File:** `arg-system.js`
**Current text:**
```javascript
'incident-zero': () => ['  [ACCESS RESTRICTED — PARTIAL ONLY]',
  '  First Ghuul — Dhaka, Bangladesh',
  '  Entity retains emotional response',
  '  Entity glitches between ██████ realities',
  '  Connection to Subject S: [REDACTED]',
  ...
```

**The connection to Som is already seeded in `classified.html:304`:** "Nine individuals have been confirmed as existing in the memory of Subject S (Som25)..."

**What's missing:** The `incident-zero` command says "glitches between ██████ realities" — this should reference the Another Sky worldshift. Add one more line to the command output:

Find the `'incident-zero'` command and add to its return array:
```javascript
'  ██████ event: March 31st sky observation',
'  Subject S observed the sky shift at 03:15 — see freq 88.7',
```

This creates a chain: `incident-zero` → mentions sky shift → `signal` command → mentions March 31st → `88.7` frequency → "MARCH 31 WAS NOT AN ACCIDENT. NINE." Players who follow this chain feel like detectives.

---

## SECTION 3 — NEW PAGES (FULL SPECIFICATION)

---

### NEW PAGE — `transmission-log.html`

**Purpose:** An in-world archive of radio transmissions, organized by date. Functions as the missing link between `newspaper.html` (surface-level world news) and `classified.html` (deep ARG content). Players who explore find it; casual readers never see it unless linked.

**How to add a link:** In `newspaper.html`, find the footer or a sidebar element and add:
```html
<a href="transmission-log.html" style="font-size:.34rem;color:#440000;letter-spacing:2px;text-decoration:none;border-bottom:1px solid #1a0000;">
  → FULL SIGNAL ARCHIVE [88.7 FM]
</a>
```

**Visual structure — create `transmission-log.html`:**

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>TRANSMISSION LOG — WNCORE 88.7</title>
<meta name="color-scheme" content="dark">
<script src="mobile-universal.js"></script>
<link rel="stylesheet" href="style.css">
<link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Share+Tech+Mono&display=swap" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="config.js"></script>
<script src="wrongness.js" defer></script>
<script src="clearance.js"></script>
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #000;
  color: #cc0000;
  font-family: 'Share Tech Mono', 'Space Mono', monospace;
  min-height: 100vh;
  padding: 0 0 80px;
}
body::after {
  content: '';
  position: fixed; inset: 0;
  background: repeating-linear-gradient(0deg, transparent, transparent 2px,
    rgba(200,0,0,0.018) 2px, rgba(200,0,0,0.018) 4px);
  pointer-events: none; z-index: 9999;
}
.tl-header {
  border-bottom: 2px solid #cc0000;
  padding: 24px 32px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  background: #000;
  position: sticky; top: 0; z-index: 100;
}
.tl-title { font-size: clamp(1rem, 3vw, 1.4rem); letter-spacing: 6px; color: #cc0000; }
.tl-meta { font-size: .34rem; color: #440000; letter-spacing: 2px; text-align: right; line-height: 1.8; }
.tl-body { max-width: 860px; margin: 0 auto; padding: 32px 24px; }
.tl-entry {
  border: 1px solid #1a0000;
  border-left: 3px solid #440000;
  padding: 16px 20px;
  margin-bottom: 16px;
  background: #030000;
  position: relative;
  transition: border-color .15s;
}
.tl-entry:hover { border-left-color: #cc0000; }
.tl-entry.classified { filter: blur(3px); user-select: none; cursor: not-allowed; }
.tl-entry.classified.unlocked { filter: none; cursor: default; }
.tl-entry-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-size: .34rem;
  color: #440000;
  letter-spacing: 2px;
}
.tl-date { color: #660000; }
.tl-freq { color: #cc0000; font-weight: bold; }
.tl-signal { color: #330000; }
.tl-content {
  font-size: .5rem;
  color: #884444;
  line-height: 1.9;
  letter-spacing: .3px;
}
.tl-content .corrupt { color: #220000; letter-spacing: 1px; }
.tl-content .highlight { color: #ff4444; }
.tl-stamp {
  position: absolute; top: 12px; right: 14px;
  font-size: .28rem; color: #220000;
  border: 1px solid #1a0000; padding: 2px 6px;
  letter-spacing: 2px;
}
.tl-clr-gate {
  text-align: center; padding: 10px;
  font-size: .36rem; color: #330000; letter-spacing: 2px;
}
a.tl-back {
  display: inline-block; margin: 32px 24px;
  font-size: .38rem; color: #440000; letter-spacing: 2px;
  text-decoration: none; border-bottom: 1px solid #220000;
}
a.tl-back:hover { color: #cc0000; border-bottom-color: #cc0000; }
</style>
</head>
<body>
<div class="tl-header">
  <div>
    <div style="font-size:.34rem;color:#440000;letter-spacing:2px;margin-bottom:6px;">← <a href="index.html" style="color:#440000;text-decoration:none;">WNCORE NODE 09</a></div>
    <div class="tl-title">TRANSMISSION LOG</div>
    <div style="font-size:.34rem;color:#440000;letter-spacing:2px;margin-top:4px;">88.7 FM — SIGNAL ARCHIVE — PARTIAL RECOVERY</div>
  </div>
  <div class="tl-meta">
    ENTRIES: <span id="entry-count">—</span><br>
    REDACTED: <span id="redact-count">—</span><br>
    CLEARANCE: <span id="clr-display">—</span>
  </div>
</div>

<div class="tl-body" id="tl-body">
  <!-- Entries injected by JS -->
  <div style="font-size:.36rem;color:#330000;letter-spacing:2px;text-align:center;padding:40px 0;">
    LOADING SIGNAL ARCHIVE...
  </div>
</div>

<script src="ticker.js"></script>
<script>
const TRANSMISSIONS = [
  {
    date: 'DAY 001 — MARCH 31ST, 2032',
    freq: '88.7 FM',
    signal: '100%',
    stamp: 'UNVERIFIED',
    content: 'First broadcast detected. Signal origin: <span class="highlight">unknown</span>. Content: static, then a single word. "NINE." Repeated 31 times. Then silence.',
    classified: false,
  },
  {
    date: 'DAY 003',
    freq: '91.3 FM',
    signal: '67%',
    stamp: 'LOGGED',
    content: 'Voice transmission — male, calm. "The prion theory is <span class="corrupt">████████</span>. Signal rewires the brain. Not a virus. The source <span class="corrupt">██ ████</span> transmitting." Signal cut at 91.3. Operator: Lost Scientist (unconfirmed identity).',
    classified: false,
  },
  {
    date: 'DAY 017',
    freq: '88.7 FM',
    signal: '100%',
    stamp: 'WNCORE',
    content: 'WNCORE established on 88.7. First structured broadcast. Survivor count at this time: <span class="corrupt">████</span>. Infection: 2%. Ghuul confirmed cases: 0. The world still had governments.',
    classified: false,
  },
  {
    date: 'DAY 041',
    freq: '99.9 FM',
    signal: '34%',
    stamp: 'INTERCEPT',
    content: 'Encrypted burst — decoded by Node 09 analyst. Content: "Built 2012. Cleaning company front. Billionaires knew <span class="corrupt">██</span> years in advance." Reference to Moon Dome construction timeline. See CLASSIFIED for full decode.',
    classified: false,
  },
  {
    date: 'DAY 089',
    freq: '95.4 FM',
    signal: '12%',
    stamp: 'EVA RELAY',
    content: '"copper and old rain. ozone but warmer. like air before a storm that never comes. EVA battery <span class="highlight">12%</span>. sending anyway. someone please find this." — Single transmission. Himalayan sector. No response possible. No subsequent signal.',
    classified: false,
  },
  {
    date: 'DAY 112',
    freq: '103.5 FM',
    signal: '51%',
    stamp: 'SUBJECT S',
    content: '<span class="corrupt">[CLEARANCE 2 REQUIRED]</span>',
    classified: true,
    clrRequired: 2,
    unlockedContent: '"You are not supposed to be here. Nine people. Only you remember. They still exist. The question is where did they go." — Direct transmission. Intended recipient: unknown. May be Subject S (Som25).',
  },
  {
    date: 'DAY 180 — CURRENT',
    freq: '88.7 FM',
    signal: '100%',
    stamp: 'LIVE',
    content: 'WNCORE broadcast active. World State: Day 180. Infection 64%. <span class="highlight">Fog of Medusa — spreading east from Germany.</span> Signal_Kage transmissions ongoing — frequency and pattern unresolved. Node 09 operational.',
    classified: false,
  },
];

document.addEventListener('DOMContentLoaded', () => {
  const body = document.getElementById('tl-body');
  const clrLevel = parseInt(localStorage.getItem('wncore_clearance') || '0');
  let shown = 0; let redacted = 0;

  document.getElementById('clr-display').textContent = 'CLR:' + clrLevel;

  body.innerHTML = '';

  TRANSMISSIONS.forEach(t => {
    const entry = document.createElement('div');
    entry.className = 'tl-entry' + (t.classified ? ' classified' : '');

    const hasAccess = !t.classified || (t.clrRequired && clrLevel >= t.clrRequired);
    if (t.classified && hasAccess) entry.classList.add('unlocked');

    const displayContent = (t.classified && !hasAccess)
      ? `<span style="color:#220000;letter-spacing:2px;">// CLEARANCE ${t.clrRequired} REQUIRED TO DECRYPT</span>`
      : (hasAccess && t.unlockedContent ? t.unlockedContent : t.content);

    entry.innerHTML = `
      <div class="tl-stamp">${t.stamp}</div>
      <div class="tl-entry-header">
        <span class="tl-date">${t.date}</span>
        <span class="tl-freq">${t.freq}</span>
        <span class="tl-signal">SIG: ${t.signal}</span>
      </div>
      <div class="tl-content">${displayContent}</div>
    `;

    body.appendChild(entry);
    shown++;
    if (t.classified && !hasAccess) redacted++;
  });

  document.getElementById('entry-count').textContent = shown;
  document.getElementById('redact-count').textContent = redacted;
});
</script>
</body>
</html>
```

---

### NEW SECTION — "Missing Persons" column in `newspaper.html`

**Purpose:** Anne's disappearance becomes discoverable in the newspaper. Players who read chapters AND the newspaper see the connection. This is the cross-media payoff moment.

**How to implement:** Find the section tabs in `newspaper.html` (around the `.section-nav` element) and add a new tab:

```html
<button class="section-tab" data-section="missing">MISSING PERSONS</button>
```

Then add the corresponding articles section. The key entry to include:

```html
<div class="articles-section" id="section-missing">
  <div class="section-header active">
    <div class="section-title-bar">
      <span class="section-title">MISSING PERSONS REGISTRY</span>
      <span class="section-date">UPDATED CONTINUOUSLY — SUBMIT VIA 88.7 FM</span>
    </div>
    <div class="section-rule"></div>
  </div>
  <div class="article-columns" style="column-count:2;">

    <article class="newspaper-article">
      <h3 class="article-headline">OFFICE WORKER VANISHES — COLLEAGUES REPORT NO MEMORY OF INDIVIDUAL</h3>
      <div class="article-byline">Staff Report | Day 178</div>
      <p class="article-body">
        A woman known to coworkers only as "Anne" was reported missing by an unnamed source who submitted this bulletin to WNCORE 88.7. Unusual detail: when investigators contacted her listed workplace, no employee by that name or matching that description could be confirmed. HR records show a gap in staffing numbers consistent with one position — but no name fills it.
      </p>
      <p class="article-body">
        Last known contact: a message exchange with an associate, exact date disputed. The associate — identified only as a male Dhaka resident — cannot be located for comment.
      </p>
      <p class="article-body" style="color:var(--redink);font-size:.8em;">
        WNCORE NOTE: This is the fourth case this month in which a missing person cannot be confirmed to have existed. We are tracking. If you remember someone no one else remembers — transmit to 88.7.
      </p>
    </article>

    <article class="newspaper-article">
      <h3 class="article-headline">READER SUBMISSION: "NINE PEOPLE I REMEMBER THAT NO ONE ELSE DOES"</h3>
      <div class="article-byline">Anonymous Transmission | Day 164</div>
      <p class="article-body">
        Received via burst signal, partially corrupted. The sender describes nine individuals they claim to know personally — names, faces, habits — none of whom appear in any database, photograph, or other person's memory.
      </p>
      <p class="article-body">
        "They're not gone. I know they're not gone. Something moved them. Something needed them somewhere else. The sky was wrong that night. The sky was wrong and then they weren't here anymore."
      </p>
      <p class="article-body" style="color:var(--redink);font-size:.8em;">
        This submission has been cross-referenced with Project SIMULUNAS documentation. Access via classified terminal.
      </p>
    </article>

  </div>
</div>
```

---

## SECTION 4 — VISUAL IMPROVEMENTS (CONTINUATION)

---

### VISUAL 5 — Chapter reading progress bar

**File:** `chapters.html` — add to the inline `<script>` block at the bottom

```javascript
// Reading progress indicator — thin red bar at top of viewport
(function readingProgress() {
  const bar = document.createElement('div');
  bar.id = '_reading_bar';
  bar.style.cssText = [
    'position:fixed', 'top:0', 'left:0', 'height:2px', 'width:0%',
    'background:linear-gradient(90deg,#440000,#cc0000)',
    'z-index:99997', 'transition:width 0.15s linear',
    'box-shadow:0 0 6px rgba(200,0,0,0.4)',
    'pointer-events:none',
  ].join(';');
  document.body.appendChild(bar);

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (docHeight > 0 ? (scrollTop / docHeight) * 100 : 0) + '%';
  }, { passive: true });
})();
```

---

### VISUAL 6 — Typewriter reveal for chapter text

**File:** `chapters.html` — add to the inline script

When a new chapter loads (via `loadChapters()` async call), chapter body text fades in paragraph by paragraph instead of appearing all at once. Respects `prefers-reduced-motion`.

```javascript
function revealChapterText(containerEl) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const paras = containerEl.querySelectorAll('p, .chapter-paragraph, [class*="chapter-text"]');
  paras.forEach((p, i) => {
    p.style.opacity = '0';
    p.style.transform = 'translateY(4px)';
    p.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    setTimeout(() => {
      p.style.opacity = '1';
      p.style.transform = 'translateY(0)';
    }, i * 80); // stagger: 80ms per paragraph
  });
}
```

Call `revealChapterText(chapterContainer)` after chapter HTML is injected into the DOM. **Find the `loadChapters()` function and add this call** after the chapter content is set.

---

### VISUAL 7 — `stories.html` entry cards get a "signal strength" indicator

**Purpose:** Each story card shows a faint signal-bar indicator (like phone signal bars) styled in the top-right corner. Another Sky has full bars (strong signal). Simulunas has 1–2 bars and flickers.

**Add to `stories.css`:**
```css
.entry-signal-bars {
  display: flex;
  gap: 2px;
  align-items: flex-end;
  position: absolute;
  top: 12px;
  right: 14px;
  height: 14px;
}
.entry-signal-bar {
  width: 3px;
  background: #330000;
  border-radius: 1px;
  transition: background .3s;
}
.entry-signal-bar.active { background: #cc0000; }
.entry-signal-bar:nth-child(1) { height: 4px; }
.entry-signal-bar:nth-child(2) { height: 7px; }
.entry-signal-bar:nth-child(3) { height: 10px; }
.entry-signal-bar:nth-child(4) { height: 14px; }

/* Simulunas signal flickering */
#entry-02 .entry-signal-bar.active {
  animation: _sig_flicker 3s steps(1) infinite;
}
@keyframes _sig_flicker {
  0%,90%,100% { background: #cc0000; }
  92%          { background: #330000; }
  94%          { background: #cc0000; }
  96%          { background: #220000; }
  98%          { background: #550000; }
}
```

**Add to `stories.html`** inside each `.entry-card`:

For Another Sky (`#entry-01`):
```html
<div class="entry-signal-bars">
  <div class="entry-signal-bar active"></div>
  <div class="entry-signal-bar active"></div>
  <div class="entry-signal-bar active"></div>
  <div class="entry-signal-bar active"></div>
</div>
```

For Simulunas (`#entry-02`):
```html
<div class="entry-signal-bars">
  <div class="entry-signal-bar active"></div>
  <div class="entry-signal-bar active"></div>
  <div class="entry-signal-bar"></div>
  <div class="entry-signal-bar"></div>
</div>
```

**Risk:** CSS + HTML only. Zero JS dependencies.

---

## SUMMARY TABLE — PART 2 ADDITIONS

| ID | Type | File(s) | Priority | Risk |
|----|------|---------|----------|------|
| L | Critical Bug | All HTML pages | CRITICAL | Low |
| M | Bug + Feature | style.css, stories-theme.css | HIGH | Low |
| ARG 1 | ARG depth | arg-system.js | HIGH | Low |
| ARG 2 | ARG depth | arg-system.js | HIGH | Low |
| ARG 3 | ARG depth | classified.html | MEDIUM | Low |
| ARG 4 | ARG depth | arg-system.js | MEDIUM | Low |
| New Page — transmission-log | New page | new file | MEDIUM | Zero |
| New Section — Missing Persons | Newspaper section | newspaper.html | HIGH (story) | Low |
| Visual 5 | Reading progress | chapters.html | MEDIUM | Zero |
| Visual 6 | Typewriter reveal | chapters.html | LOW | Low |
| Visual 7 | Signal bars | stories.html, stories.css | LOW | Zero |

---

## EXECUTION ORDER (recommended for another Claude to follow)

**Phase 1 — Fixes only, no features:**
1. BUG L — Add `mobile-universal.js` to all pages (9 files, 1 line each)
2. BUG A — Fix `transitions.js` ctrl+click (1 line change)
3. BUG B — Remove duplicate `initDecodedSignalsBoard` call (1 line removal)
4. BUG C — Gate wrongness.js scanlines to theme 1 only (3 line change)
5. BUG J — CORS restriction on 3 API files

**Phase 2 — World state fog visual:**
6. BUG M — Add `.fog-active` CSS to `style.css` and `stories-theme.css`

**Phase 3 — ARG depth (no new pages):**
7. ARG 1 — Add frequency 95.4 to scanner
8. ARG 2 — Add `medusa` and `simulunas` terminal commands
9. ARG 4 — Extend `incident-zero` command

**Phase 4 — New content:**
10. New page — `transmission-log.html`
11. New section — Missing Persons in `newspaper.html`
12. ARG 3 — Add Simulunas tab to `classified.html`

**Phase 5 — Visual polish:**
13. Visual 7 — Signal bars on story cards
14. Visual 5 — Reading progress bar
15. Visual 6 — Typewriter reveal
16. Feature 1 (Part 1) — Cursor trail
17. Feature 2 (Part 1) — Tab title drift
