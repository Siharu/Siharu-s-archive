// mobile-universal.js — Siharu Archive Universal Mobile Layer v2
// Drop this as the FIRST script on every page:
//   <script src="mobile-universal.js"></script>
//
// What it does (reliably, everywhere):
//   1. Fixes viewport meta — adds viewport-fit=cover for notch support
//   2. Sets --vh CSS variable to fix iOS 100vh bug
//   3. Marks touch devices with .touch-device on <html>
//   4. Makes touch/wheel events passive globally (scroll jank fix)
//   5. Updates --vh when virtual keyboard opens (panels stay visible)
//   6. Injects base CSS: overflow prevention, safe-area insets, input zoom fix,
//      tap target floor, responsive image policy, focus ring, reduced motion
//
// What it does NOT do (and can't, without per-page work):
//   - Fix page-specific layout bugs (e.g., hardcoded pixel widths in index.html)
//   - Replace page-specific responsive CSS that each page needs itself
//   - Guarantee every page looks perfect — it gives you the foundation
//
// For full mobile coverage, each page that has complex layouts needs its own
// @media queries. This file handles the universal primitives only.

(function () {
  'use strict';

  /* ── 1. VIEWPORT META ── */
  (function fixViewport() {
    let vp = document.querySelector('meta[name="viewport"]');
    if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.prepend(vp); }
    vp.content = 'width=device-width, initial-scale=1.0, viewport-fit=cover';
  })();

  /* ── 2. THEME COLOR (ensure exists) ── */
  if (!document.querySelector('meta[name="theme-color"]')) {
    const tc = document.createElement('meta'); tc.name = 'theme-color'; tc.content = '#000000';
    document.head.appendChild(tc);
  }

  /* ── 3. BASE MOBILE CSS ── */
  const style = document.createElement('style');
  style.id = 'siharu-mobile-universal';
  style.textContent = `
    *, *::before, *::after { box-sizing: border-box; }

    /* Prevent horizontal bleed */
    html, body { max-width: 100%; overflow-x: hidden; }

    /* iOS momentum scroll + prevent pull-to-refresh on body */
    html {
      -webkit-text-size-adjust: 100%;
      text-size-adjust: 100%;
    }
    body {
      -webkit-overflow-scrolling: touch;
      overscroll-behavior-y: none;
    }

    /* Safe area insets — notch/home bar support */
    header, nav, #news-ticker-wrap, .sticky-bar {
      padding-left: env(safe-area-inset-left, 0px);
      padding-right: env(safe-area-inset-right, 0px);
    }
    /* Bottom-docked elements */
    #chat-input-row, .bottom-bar, #abi-iw {
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }

    /* iOS input zoom prevention: font-size must be >= 16px */
    input[type="text"], input[type="email"], input[type="password"],
    input[type="search"], input[type="tel"], input[type="url"],
    input[type="number"], textarea, select {
      font-size: max(16px, 1em);
      -webkit-appearance: none;
      appearance: none;
    }

    /* Minimum tap targets (WCAG 2.5.5 / Apple HIG) */
    button, [role="button"], input[type="submit"], input[type="button"],
    input[type="checkbox"], input[type="radio"], select {
      min-height: 44px;
      min-width: 44px;
    }
    /* Restore inline elements */
    p a, li a, .signal-cred, .ticker-item { min-height: unset; min-width: unset; }

    /* Responsive images */
    img, video, canvas { max-width: 100%; height: auto; }

    /* Hover effects: disable glitchy hover states on touch devices */
    @media (hover: none) {
      .hidden-signal        { opacity: 0 !important; }
      .hidden-signal:active { opacity: 1 !important; }
    }

    /* Focus ring: visible for keyboard, hidden for mouse/touch */
    :focus-visible { outline: 2px solid #e01b24; outline-offset: 2px; }
    :focus:not(:focus-visible) { outline: none; }

    /* Reduced motion (accessibility) */
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
      }
    }

    /* ── PAGE-SPECIFIC MOBILE OVERRIDES ── */
    /* These are best-effort — pages with hardcoded values need their own fixes */
    @media (max-width: 768px) {

      /* Hero */
      #hero {
        min-height: calc(var(--vh, 1vh) * 60) !important;
        padding: 40px 20px !important;
      }

      /* Archive/option grids → single column */
      .archive-options, .archive-grid {
        display: flex !important;
        flex-direction: column !important;
        gap: 14px !important;
      }

      /* Gallery → 2 columns */
      .gallery-grid {
        grid-template-columns: repeat(2, 1fr) !important;
      }

      /* Chat panel full-width */
      #chat-panel {
        width: 100% !important;
        max-width: 100% !important;
        left: 0 !important;
        right: 0 !important;
        border-radius: 0 !important;
        padding-bottom: env(safe-area-inset-bottom, 0px);
      }

      /* Globe canvas */
      #globe-canvas, canvas {
        max-width: 100vw !important;
        width: 100% !important;
      }

      /* Cassette / retro TV */
      #cassette-player, #retro-tv-container { max-width: 100%; }

      /* Classified / newspaper columns */
      .classified-grid, .newspaper-columns { columns: 1 !important; }

      /* Story/chapter reading */
      .story-content, .chapter-body, .lore-section {
        font-size: 15px; line-height: 1.75; padding: 0 16px;
      }

      /* Horizontal nav scroll */
      .chapter-tabs, .header-nav {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        white-space: nowrap;
      }
      .chapter-tabs::-webkit-scrollbar, .header-nav::-webkit-scrollbar { display: none; }

      /* Login box */
      .login-box { margin: 16px !important; padding: 24px 20px !important; }

      /* Flip phone decoder */
      #flip-phone, #flip-viewport { max-width: 100%; }
    }

    /* Tablet */
    @media (min-width: 601px) and (max-width: 900px) {
      .archive-options, .archive-grid {
        grid-template-columns: repeat(2, 1fr) !important;
      }
    }

    /* Landscape phone */
    @media (max-width: 900px) and (orientation: landscape) {
      #hero { min-height: 50vw !important; }
    }
  `;
  // Inject before any existing stylesheets so pages can override
  const first = document.head.querySelector('link[rel="stylesheet"], style');
  first ? document.head.insertBefore(style, first) : document.head.appendChild(style);

  /* ── 4. iOS 100VH FIX ── */
  function setVH() {
    document.documentElement.style.setProperty('--vh', (window.innerHeight * 0.01) + 'px');
  }
  setVH();
  window.addEventListener('resize', setVH, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(setVH, 160), { passive: true });

  /* ── 5. TOUCH CLASS ── */
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  document.documentElement.classList.add(isTouch ? 'touch-device' : 'no-touch');

  /* ── 6. PASSIVE EVENTS ── */
  // Makes touch/wheel listeners passive by default → eliminates scroll jank
  const passiveTypes = new Set(['touchstart','touchmove','touchend','wheel','mousewheel']);
  const _origAdd = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(type, handler, opts) {
    if (passiveTypes.has(type)) {
      if (opts === undefined || opts === false || opts === true) {
        opts = { passive: true, capture: typeof opts === 'boolean' ? opts : false };
      } else if (typeof opts === 'object' && opts.passive === undefined) {
        opts = { ...opts, passive: true };
      }
    }
    return _origAdd.call(this, type, handler, opts);
  };

  /* ── 7. VISUAL VIEWPORT (keyboard-aware --vh) ── */
  if ('visualViewport' in window) {
    window.visualViewport.addEventListener('resize', () => {
      const kbOpen = window.visualViewport.height < window.innerHeight * 0.75;
      document.documentElement.classList.toggle('keyboard-open', kbOpen);
      document.documentElement.style.setProperty('--vh', (window.visualViewport.height * 0.01) + 'px');
    }, { passive: true });
  }

  /* ── 8. DEV OVERFLOW AUDIT ── */
  // In local/Vercel preview: logs elements wider than viewport so layout bugs surface
  if (window.location.hostname === 'localhost' || window.location.hostname.includes('vercel.app')) {
    window.addEventListener('load', () => {
      const wide = [...document.querySelectorAll('*')].filter(el => {
        try { return el.scrollWidth > document.documentElement.clientWidth + 4; } catch { return false; }
      });
      if (wide.length) {
        console.warn(`[mobile-universal] ${wide.length} element(s) overflowing viewport:`,
          wide.slice(0,5).map(el=>el.tagName+(el.id?'#'+el.id:'')+(el.className?'.'+String(el.className).trim().split(/\s+/).join('.'):''))
        );
      }
    }, { once: true });
  }

  console.log('[mobile-universal] v2 loaded — viewport fixed, safe-area ready, passive events active');
})();
