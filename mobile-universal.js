// mobile-universal.js — Siharu Archive Universal Mobile Layer v3
// Drop this as the FIRST script on every page:
//   <script src="mobile-universal.js"></script>
//
// v3 FIXES:
//   - Removed passive event override (was breaking touchmove preventDefault + scroll)
//   - Removed overscroll-behavior-y:none from body (was blocking normal page scroll on Android)
//   - Kept all layout, safe-area, vh, and touch-class features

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

    /* iOS text size & scroll — NO overscroll-behavior block on body (breaks Android scroll) */
    html {
      -webkit-text-size-adjust: 100%;
      text-size-adjust: 100%;
    }
    body {
      -webkit-overflow-scrolling: touch;
      /* overscroll-behavior intentionally NOT set here — pages set their own */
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

      /* Newspaper columns — MOBILE: force 1 column */
      .classified-grid, .newspaper-columns,
      .articles-grid { columns: 1 !important; column-count: 1 !important; }

      /* Inline column-count overrides for newspaper hardcoded styles */
      [style*="columns:2"], [style*="column-count:2"] {
        columns: 1 !important;
        column-count: 1 !important;
      }

      /* Story/chapter reading — comfortable mobile spacing */
      .story-content, .chapter-body, .lore-section,
      .synopsis-content {
        font-size: 15px !important;
        line-height: 1.8 !important;
        padding: 0 16px !important;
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

      /* Credits panel */
      #credits-panel {
        width: min(95vw, 400px) !important;
        max-height: 80dvh !important;
        overflow-y: auto !important;
      }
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

  /* ── 6. PASSIVE EVENTS — REMOVED in v3 ──
     The previous override forced passive:true on ALL touchmove/wheel events,
     which prevented preventDefault() from working in scrollable modals and
     custom scroll containers. Each page now manages its own passive flags.
     Standard touch/wheel scrolling works fine without this override.
  */

  /* ── 7. VISUAL VIEWPORT (keyboard-aware --vh) ── */
  if ('visualViewport' in window) {
    window.visualViewport.addEventListener('resize', () => {
      const kbOpen = window.visualViewport.height < window.innerHeight * 0.75;
      document.documentElement.classList.toggle('keyboard-open', kbOpen);
      document.documentElement.style.setProperty('--vh', (window.visualViewport.height * 0.01) + 'px');
    }, { passive: true });
  }

  /* ── 8. DEV OVERFLOW AUDIT ── */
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

  console.log('[mobile-universal] v3 loaded — scroll fixed, viewport ready, passive events preserved');
})();
