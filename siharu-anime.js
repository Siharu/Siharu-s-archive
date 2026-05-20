/**
 * siharu-anime.js — Anime.js v4 Integration Layer
 * Siharu Archive × Anime.js
 *
 * LOAD ORDER — add this AFTER page-specific scripts, BEFORE closing </body>:
 *   <script src="https://cdn.jsdelivr.net/npm/animejs@4/lib/anime.iife.min.js"></script>
 *   <script src="siharu-anime.js" defer></script>
 *
 * Or self-host (recommended for Vercel):
 *   Download animejs@4/lib/anime.iife.min.js → /anime.min.js
 *   <script src="anime.min.js"></script>
 *   <script src="siharu-anime.js" defer></script>
 *
 * WHAT THIS FILE TOUCHES:
 *   1. index.html  — Boot → hero reveal timeline (replaces CSS animation-delay chain)
 *   2. index.html  — Archive cards stagger on entrance (replaces nth-child CSS hacks)
 *   3. index.html  — Login box entrance when section shows
 *   4. index.html  — Theme switch micro-flash
 *   5. index.html  — WNCORE arrival: alternate dramatic hero reveal (conditional)
 *   6. chapters.html — Chapter list items stagger on load
 *   7. gallery.html  — Gallery grid center-out stagger after cards are built
 *
 * WHAT THIS FILE DOES NOT TOUCH:
 *   — wrongness.js (vanilla micro-effects, too many DOM nodes, intentional)
 *   — The CSS ticker (translate3d animation, compositor-thread, fine as-is)
 *   — abi-m0.js physics loop (raw rAF with velocity/damping math, intentional)
 *   — Any Supabase/auth logic
 *
 * SAFE DEGRADATION:
 *   If Anime.js fails to load, all existing CSS fallbacks remain in effect.
 *   No visible breakage — the page just doesn't get the extra polish.
 */

(function SiharuAnime() {
  'use strict';

  /* ─────────────────────────────────────────────
     GUARD — bail gracefully if Anime.js not loaded
  ───────────────────────────────────────────── */
  if (typeof anime === 'undefined') {
    console.warn('[siharu-anime] Anime.js not found. Skipping animation layer.');
    return;
  }

  const { createTimeline, animate, stagger, onScroll } = anime;

  /* ─────────────────────────────────────────────
     PAGE DETECTION — mirrors siharu-shell.js logic
  ───────────────────────────────────────────── */
  const _path = location.pathname.split('/').pop().replace('.html', '') || 'index';
  const PAGE = {
    isIndex:    _path === 'index' || _path === '',
    isChapters: _path === 'chapters',
    isGallery:  _path === 'gallery',
  };

  /* ─────────────────────────────────────────────
     UTILS
  ───────────────────────────────────────────── */
  function el(id) { return document.getElementById(id); }
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return document.querySelectorAll(sel); }

  // Read wncore_signal_origin to know if this is a WNCORE arrival
  function isWncoreArrival() {
    try {
      const stored = localStorage.getItem('wncore_signal_origin');
      if (!stored) return false;
      const obj = JSON.parse(stored);
      // Fresh arrival = stored within last 5 minutes (same session navigation)
      return obj && obj.token === 'SIGNAL_KAGE' && (Date.now() - (obj.arrived || 0)) < 5 * 60 * 1000;
    } catch (e) { return false; }
  }

  /* ═══════════════════════════════════════════════
     1. INDEX — BOOT → HERO TIMELINE
     Replaces the CSS heroReveal animation-delay chain
     from SIHARU_MISSED_ITEMS.md #15.

     This fires after the boot screen dismisses.
     The existing boot JS sets boot.style.display='none'
     after the glitch-out animation — we hook into that
     via a MutationObserver on #boot's display/class.
  ═══════════════════════════════════════════════ */
  function initBootHeroTimeline() {
    const boot = el('boot');
    if (!boot) return;

    // Pre-hide hero elements so there's no flash before the timeline runs
    const heroTargets = ['.terminal-text', '.sub-text', '.btn-access'];
    heroTargets.forEach(sel => {
      qsa(sel).forEach(node => {
        node.style.opacity = '0';
        node.style.transform = 'translateY(10px)';
        // Remove any existing CSS animations that would conflict
        node.style.animation = 'none';
      });
    });

    function runHeroReveal() {
      // Check if WNCORE arrival — use alternate more dramatic reveal
      if (isWncoreArrival()) {
        runWncoreHeroReveal();
        return;
      }

      createTimeline({ defaults: { ease: 'out(3)' } })
        .add('.terminal-text', {
          opacity:    [0, 1],
          translateY: [10, 0],
          duration:   600,
          delay:      100,
        })
        .add('.sub-text', {
          opacity:    [0, 1],
          translateY: [8, 0],
          duration:   500,
        }, '-=200')
        .add('.btn-access', {
          opacity:    [0, 1],
          translateY: [8, 0],
          duration:   450,
        }, '-=150');
    }

    // Watch for boot being hidden (display:none set by boot JS)
    const observer = new MutationObserver(() => {
      const hidden = boot.style.display === 'none' || boot.classList.contains('glitch-out');
      if (hidden) {
        observer.disconnect();
        // Small delay to let the glitch-out CSS animation finish
        setTimeout(runHeroReveal, 550);
      }
    });
    observer.observe(boot, { attributes: true, attributeFilter: ['style', 'class'] });
  }

  /* ─────────────────────────────────────────────
     1b. WNCORE ALTERNATE HERO REVEAL
     More dramatic — used when player arrives from WNCORE.
     Signals that the archive "knew" they were coming.
  ───────────────────────────────────────────── */
  function runWncoreHeroReveal() {
    createTimeline({ defaults: { ease: 'out(4)' } })
      // Slight screen jolt — archive snapping to attention
      .add('body', {
        filter: ['brightness(1.8) contrast(1.3)', 'brightness(1) contrast(1)'],
        duration: 80,
        ease: 'linear',
      })
      // Title slams in faster, from further away
      .add('.terminal-text', {
        opacity:    [0, 1],
        translateY: [24, 0],
        duration:   400,
        delay:      50,
      }, '+=20')
      // Subtitle follows with a slight hesitation — like it's composing itself
      .add('.sub-text', {
        opacity:    [0, 1],
        translateY: [6, 0],
        duration:   700,
        ease:       'out(1)',
      }, '+=120')
      // Button fades in last, quietly
      .add('.btn-access', {
        opacity:    [0, 1],
        translateY: [4, 0],
        duration:   500,
      }, '-=300');
  }

  /* ═══════════════════════════════════════════════
     2. INDEX — ARCHIVE CARDS STAGGER
     Replaces nth-child CSS delay chain from
     SIHARU_MISSED_ITEMS.md #16.

     Fires when #archive-select becomes visible
     (the show('archive-select') call in the existing JS).
  ═══════════════════════════════════════════════ */
  function initArchiveCardsStagger() {
    const section = el('archive-select');
    if (!section) return;

    // Pre-hide cards
    function hideCards() {
      qsa('#archive-select .archive-card').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(14px)';
      });
    }

    function revealCards() {
      const cards = qsa('#archive-select .archive-card');
      if (!cards.length) return;

      animate(cards, {
        opacity:    [0, 1],
        translateY: [14, 0],
        duration:   420,
        ease:       'out(3)',
        delay:      stagger(75, { start: 40 }),
      });
    }

    // Hook into section visibility changes
    // The existing show() function sets display — watch for it
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(m => {
        if (m.attributeName === 'style') {
          const visible = section.style.display !== 'none' && section.style.display !== '';
          if (visible) {
            hideCards();
            // rAF so cards are measured after display change
            requestAnimationFrame(revealCards);
          }
        }
      });
    });
    observer.observe(section, { attributes: true, attributeFilter: ['style'] });

    // Also handle initial state if section is already visible on load
    hideCards();
  }

  /* ═══════════════════════════════════════════════
     3. INDEX — LOGIN BOX ENTRANCE
     Smooth entrance when #login-screen is shown.
     The existing code just flips display:flex — this
     adds a vertical slide + fade.
  ═══════════════════════════════════════════════ */
  function initLoginBoxEntrance() {
    const screen = el('login-screen');
    if (!screen) return;

    const observer = new MutationObserver(() => {
      const visible = screen.style.display === 'flex';
      if (visible) {
        const box = screen.querySelector('.login-box');
        if (!box) return;

        // Reset first (in case of re-entry)
        box.style.opacity = '0';
        box.style.transform = 'translateY(16px)';

        createTimeline()
          .add(box, {
            opacity:    [0, 1],
            translateY: [16, 0],
            duration:   450,
            ease:       'out(3)',
          });
      }
    });
    observer.observe(screen, { attributes: true, attributeFilter: ['style'] });
  }

  /* ═══════════════════════════════════════════════
     4. INDEX — THEME SWITCH MICRO-FLASH
     A brief overlay flash when the theme changes,
     so the colour shift feels intentional rather than
     a raw variable swap. Implements SIHARU_MISSED_ITEMS #14.

     Hooks into the siharu-theme-change event dispatched
     by siharu-shell.js on every theme change.
  ═══════════════════════════════════════════════ */
  function initThemeSwitchFlash() {
    // Create the flash overlay element
    const flash = document.createElement('div');
    flash.id = '_anime_theme_flash';
    flash.style.cssText = `
      position:fixed;inset:0;
      background:var(--bg,#000);
      z-index:99998;
      pointer-events:none;
      opacity:0;
    `;
    document.body.appendChild(flash);

    let flashing = false;
    document.addEventListener('siharu-theme-change', (e) => {
      // Skip auto-glitch theme changes (they're subtle by design)
      if (flashing) return;
      flashing = true;

      createTimeline()
        .add(flash, {
          opacity: [0, 0.12],
          duration: 80,
          ease: 'linear',
        })
        .add(flash, {
          opacity: [0.12, 0],
          duration: 280,
          ease: 'out(2)',
          onComplete: () => { flashing = false; },
        });
    });
  }

  /* ═══════════════════════════════════════════════
     5. CHAPTERS — CHAPTER LIST STAGGER
     .ch-btn items stagger in when chapters.html loads.
     They're rendered by the Supabase callback, so we
     wait for them to exist via MutationObserver.
  ═══════════════════════════════════════════════ */
  function initChapterListStagger() {
    function animateButtons(buttons) {
      if (!buttons.length) return;
      // Reset
      buttons.forEach(b => {
        b.style.opacity = '0';
        b.style.transform = 'translateX(-8px)';
      });

      animate(buttons, {
        opacity:    [0, 1],
        translateX: [-8, 0],
        duration:   350,
        ease:       'out(3)',
        delay:      stagger(35, { start: 60 }),
      });
    }

    // Try immediately (static render)
    const immediate = qsa('.ch-btn');
    if (immediate.length) {
      animateButtons(immediate);
      return;
    }

    // Watch for dynamic render (Supabase-loaded chapters)
    const list = qs('#chapter-list, .chapter-list, #sb-list, [id$="list"]');
    if (!list) return;

    const observer = new MutationObserver(() => {
      const buttons = qsa('.ch-btn');
      if (buttons.length) {
        observer.disconnect();
        animateButtons(buttons);
      }
    });
    observer.observe(list, { childList: true, subtree: true });

    // Also watch body as fallback if list container isn't found
    const bodyObserver = new MutationObserver(() => {
      const buttons = qsa('.ch-btn');
      if (buttons.length) {
        bodyObserver.disconnect();
        animateButtons(buttons);
      }
    });
    bodyObserver.observe(document.body, { childList: true, subtree: true });
    // Auto-disconnect after 10s to avoid memory leak if chapters never load
    setTimeout(() => bodyObserver.disconnect(), 10000);
  }

  /* ═══════════════════════════════════════════════
     6. GALLERY — CENTER-OUT STAGGER
     .art-card items activate from center out after
     buildGalleryCards() populates the grid.

     We intercept the MutationObserver pattern —
     gallery.html calls buildGalleryCards() which calls
     attachGalleryListeners() — we patch in after that.
  ═══════════════════════════════════════════════ */
  function initGalleryStagger() {
    const grid = el('gallery-grid');
    if (!grid) return;

    function animateGrid(cards) {
      if (!cards.length) return;
      const count = cards.length;
      const cols = Math.round(Math.sqrt(count)); // approximate grid columns

      // Pre-hide
      cards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'scale(0.92)';
        card.style.transition = 'none'; // disable CSS transitions during anime
      });

      animate(cards, {
        opacity:   [0, 1],
        scale:     [0.92, 1],
        duration:  500,
        ease:      'out(3)',
        // grid stagger: center-out pattern
        delay: stagger(60, {
          grid:   [cols, Math.ceil(count / cols)],
          from:   'center',
        }),
        onComplete: () => {
          // Re-enable CSS hover transitions after entrance
          cards.forEach(card => { card.style.transition = ''; });
        },
      });
    }

    // Watch for gallery cards being added to the grid
    const observer = new MutationObserver(() => {
      const cards = qsa('.art-card');
      if (cards.length) {
        observer.disconnect();
        // Brief delay so images start loading before animation begins
        setTimeout(() => animateGrid(cards), 80);
      }
    });
    observer.observe(grid, { childList: true });
  }

  /* ═══════════════════════════════════════════════
     7. SCROLL REVEAL — ARCHIVE CARDS (non-index pages)
     For pages that have .archive-card or story-entry
     style blocks, reveal on scroll rather than all at once.
     Uses Anime.js onScroll (Scroll Observer).
  ═══════════════════════════════════════════════ */
  function initScrollReveal() {
    // Cards that should scroll-reveal
    const scrollTargets = qsa('.archive-card, .story-entry, .char-card, .log-entry');
    if (!scrollTargets.length) return;

    scrollTargets.forEach(target => {
      target.style.opacity = '0';
      target.style.transform = 'translateY(16px)';
    });

    animate(scrollTargets, {
      opacity:    [0, 1],
      translateY: [16, 0],
      duration:   480,
      ease:       'out(3)',
      delay:      stagger(60),
      autoplay:   onScroll({
        target:  scrollTargets,
        enter:   'bottom-=80 top',
        leave:   'top+=20 bottom',
      }),
    });
  }

  /* ═══════════════════════════════════════════════
     INIT ROUTER — only run what's needed per page
  ═══════════════════════════════════════════════ */
  function init() {
    if (PAGE.isIndex) {
      initBootHeroTimeline();
      initArchiveCardsStagger();
      initLoginBoxEntrance();
      initThemeSwitchFlash();
    }

    if (PAGE.isChapters) {
      initChapterListStagger();
    }

    if (PAGE.isGallery) {
      initGalleryStagger();
    }

    // Scroll reveal runs on non-index pages with relevant elements
    if (!PAGE.isIndex) {
      // Small delay so page scripts finish rendering their content first
      setTimeout(initScrollReveal, 200);
    }

    console.log(`%c[siharu-anime] v1 — Page: ${_path} — Anime.js ${anime.version || 'v4'}`, 'color:#330000;font-family:monospace;font-size:9px');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
