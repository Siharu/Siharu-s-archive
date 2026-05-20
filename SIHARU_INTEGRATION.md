# SIHARU INTEGRATION GUIDE — Shell + Core + Mobile + Bridge
# Read this before touching any file.

---

## FILES DELIVERED

| File | Purpose |
|------|---------|
| siharu-shell.js  | Unified header, theme sync, SIHARU meaning rotation, SEO |
| siharu-core.css  | Single source of truth for all 4 theme variables + shared components |
| siharu-mobile.css | All responsive overrides — ONE file, replaces scattered @media blocks |
| wncore-bridge.js  | WNCORE→Siharu ARG crossover — token reader, atmosphere escalation |

---

## LOAD ORDER (every page, in this exact order)

```html
<head>
  <!-- 1. Theme applied before paint — no flash -->
  <script src="siharu-shell.js"></script>

  <!-- 2. Core variables and base styles -->
  <link rel="stylesheet" href="siharu-core.css">

  <!-- 3. All responsive overrides -->
  <link rel="stylesheet" href="siharu-mobile.css">

  <!-- 4. mobile-universal.js still loads (handles gyro/vibration/touch JS) -->
  <script src="mobile-universal.js"></script>

  <!-- 5. Fonts (one shared set across all pages) -->
  <link href="https://fonts.googleapis.com/css2?family=Space+Mono:ital,wght@0,400;0,700;1,400&family=Anton&family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=IBM+Plex+Mono:wght@300;400;500&family=Share+Tech+Mono&family=Orbitron:wght@400;600;700;900&family=Crimson+Pro:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">

  <!-- 6. Supabase -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

  <!-- 7. Config -->
  <script src="config.js"></script>

  <!-- 8. WNCORE bridge (reads ?sig= param, sets up crossover) -->
  <script src="wncore-bridge.js"></script>

  <!-- 9. Page-specific CSS (can override core vars) -->
  <link rel="stylesheet" href="[page].css">

  <!-- 10. Page-specific scripts -->
  <script src="clearance.js"></script>
  <script src="wrongness.js" defer></script>
  <!-- ...etc -->
</head>
```

---

## PER-PAGE CHANGES

### index.html
- KEEP the existing `<header>` — shell detects it's index and skips injection
- REMOVE inline `<style>` blocks that duplicate `:root` / `[data-theme]` vars — siharu-core.css covers them
- REMOVE the inline `@media` blocks — siharu-mobile.css covers them
- ADD `id="welcome-text"` to the hero welcome span if not already there (wncore-bridge.js looks for it)
- ADD `id="hero-sub"` to the hero subtitle element
- ADD `id="enter-archive"` to the main CTA button
- WRAP `window.setTheme` remains — shell patches it automatically on load

### chapters.html
- REMOVE existing `<header>` — shell injects a unified one
- REMOVE inline `:root` style block (entire `<style>` tag at top)
- The sidebar nav stays — it's chapters-specific and not touched by shell

### characters.html
- REMOVE existing `<header>` (logo + dark/light toggle)
- REMOVE inline CSS (entire `<style>` tag) — all vars now come from core
- The dark/light toggle is replaced by the shell's 4-theme switcher

### stories.html
- REMOVE existing `<header>` (logo-only header)
- REMOVE `stories-theme.css` load — siharu-core.css handles all theme vars
- Keep `stories.css` for layout

### newspaper.html
- REMOVE existing `<header>` ("← SIHARU" text header)
- REMOVE inline `:root` block with `--ink`, `--paper`, `--aged` vars
  → These were newspaper-only vars. Map them to core vars in newspaper.css:
    ```css
    /* newspaper.css additions */
    [data-theme="2"] { --ink: var(--text); --paper: var(--bg); --aged: var(--bg2); }
    ```

### classified.html
- ADD `data-no-shell="true"` to `<html>` tag — shell skips header injection
- ADD siharu-shell.js load (still needed for theme + clearance access)
- ADD siharu-core.css and siharu-mobile.css
- Keep all existing classified content as-is

### gallery.html
- REMOVE existing `<header>` (the one with the "SHIHARU" typo)
- REMOVE `gallery.css` header section — use core vars
- REMOVE `responsive-mobile.css` — siharu-mobile.css replaces it
- Keep `gallery.css` for the grid/lightbox layout

### transmission-log.html
- Has no header — shell injects one
- ADD the 3 new CSS/JS files
- REMOVE inline `:root` / body styles that duplicate core

### dead-channel.html
- ADD `data-no-shell="true"` to `<html>` tag
- ADD siharu-shell.js (for clearance/theme access only)

---

## WHAT TO REMOVE FROM style.css

These sections are now fully handled by siharu-core.css and can be deleted
from style.css to prevent conflicts. Search and remove:

1. All `:root, [data-theme="N"] { ... }` blocks (lines ~93–200)
2. All `@media (max-width: 600px)` blocks scattered through the file
3. All `@media (min-width: 601px) and (max-width: 900px)` blocks
4. `.scan-beam` and `body::after` scanline definition (in core now)
5. `@keyframes logoGlitch1` and `@keyframes logoGlitch4` (in core now)
6. `.logo-siharu` animation rules (in core now)

Keep in style.css: all index-specific layout (hero, archive grid, ac-cards,
login box, globe, cassette player, retro TV, etc.)

---

## WNCORE REDIRECT PATCH
### File: WNCORE bundle.js — find the `_d` redirect lines

Current code (3 locations):
```javascript
window.location.href = _d;
```

Replace ALL THREE with:
```javascript
(function() {
  const _origin = {
    token:   'SIGNAL_KAGE',
    ts:      Date.now(),
    node:    '09',
    visits:  parseInt(localStorage.getItem('siharu_visits') || '0'),
    // clearance: pass through if WNCORE tracks it
  };
  const _sig = btoa(JSON.stringify(_origin));
  window.location.href = _d + '?sig=' + _sig;
})();
```

That's it. The receiving end (wncore-bridge.js on Siharu) handles everything else.

---

## TRANSITIONS.JS BUG FIX (from audit — low risk, worth doing now)

In transitions.js, add the modifier key guard:
```javascript
// BEFORE: e.preventDefault();
if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
// THEN: e.preventDefault();
```

---

## WHAT THE SHELL DOES NOT TOUCH

- index.html's `setTheme()` function — shell wraps it, doesn't replace it
- Any Supabase calls — untouched
- wrongness.js, abi-m0.js, clearance.js, lore-bridge.js — untouched
- Page content below the header — untouched
- classified.html content — completely skipped when data-no-shell="true"
- The RPG/game pages — untouched

---

## SIHARU MEANING DISTRIBUTION

The shell seeds one of 8 meanings per session. Across many visitors:

| Meaning | Type | Frequency |
|---------|------|-----------|
| SIHARU — A name. A signal. A record. | person | ~12% |
| She kept archives. We keep hers. | person | ~12% |
| 咲春 — Blooming spring | flower | ~12% |
| The flower that grows in contaminated soil | flower | ~12% |
| Synthetic Interference Hazard Analysis & Response Unit | unit | ~13% |
| Subspace Interlink Harmonic Archive & Relay Utility | unit | ~13% |
| Signal Interference Hub for Anomalous Resonance Understanding | unit | ~13% |
| Sky Interface for Harmonic Anomaly Relay & Uplink | unit | ~13% |

The header logo subtitle, meta description, structured data, and console log
all reflect the session's meaning — so a screenshot will "prove" whichever
one the player saw, making discussion boards argue about which is real.

---

## TESTING CHECKLIST

- [ ] index.html: theme buttons still work, auto-glitch still fires
- [ ] index.html: ?sig= param in URL triggers WNCORE arrival state
- [ ] characters.html: dark/light toggle replaced by 4-theme switcher
- [ ] gallery.html: no more "SHIHARU" typo
- [ ] Any page: switching theme persists on navigation to another page
- [ ] Mobile 375px: no overlapping elements in header
- [ ] Mobile 375px: ticker still scrolls (check duration)
- [ ] classified.html: NO header injected
- [ ] Console: SIHARU meaning shows in console on load
- [ ] Console: SIGNAL_KAGE message shows for WNCORE arrivals
- [ ] Cold visitor: no WNCORE-specific text visible anywhere
