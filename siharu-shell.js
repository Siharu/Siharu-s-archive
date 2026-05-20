/**
 * siharu-shell.js — Siharu Archive Site Shell v1
 *
 * Drop this as the FIRST script on every page (after mobile-universal.js):
 *   <script src="siharu-shell.js"></script>
 *
 * What this does:
 *   1. Reads/writes wncore_theme (1–4) from localStorage — site-wide persistence
 *   2. Applies data-theme to <html> before first paint (no flash)
 *   3. Injects a unified <header> into every page that has id="siharu-header-target"
 *      OR replaces any existing <header> if already present
 *   4. Injects the ticker with rotating ARG content
 *   5. Wires the theme switcher across all pages
 *   6. Reads wncore_clearance for restricted nav visibility
 *   7. SIHARU name ambiguity — rotates meaning in meta + header subtitle
 *   8. Detects WNCORE signal origin (wncore-bridge handshake)
 *
 * Pages that intentionally have NO header (classified.html, dead-channel.html):
 *   Add data-no-shell="true" to <html> tag — shell will skip header injection.
 */

(function SiharuShell() {
  'use strict';

  /* ═══════════════════════════════════════════════════
     1. THEME — apply before paint
  ═══════════════════════════════════════════════════ */
  const THEME_KEY = 'wncore_theme';

  function getTheme() {
    const t = parseInt(localStorage.getItem(THEME_KEY) || '1');
    return (t >= 1 && t <= 4) ? t : 1;
  }

  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem(THEME_KEY, t);
    // Expose globally for index.html's setTheme() to stay in sync
    window.__siharuCurrentTheme = t;
    document.dispatchEvent(new CustomEvent('siharu-theme-change', { detail: { theme: t } }));
  }

  // Apply immediately — before any paint
  applyTheme(getTheme());

  // Expose setter globally so any page can call window.SIHARU_SHELL.setTheme(n)
  window.SIHARU_SHELL = window.SIHARU_SHELL || {};
  window.SIHARU_SHELL.setTheme = function(t) {
    applyTheme(t);
    // Sync index.html's internal currentTheme if it exists
    if (typeof window.setTheme === 'function') {
      window.setTheme(t);
    } else {
      // Update badge buttons if shell-injected header is present
      document.querySelectorAll('.sh-theme-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i + 1 === t);
      });
    }
  };

  window.SIHARU_SHELL.getTheme = getTheme;

  /* ═══════════════════════════════════════════════════
     2. SIHARU NAME AMBIGUITY POOL
     Trickled across meta tags, header subtitle, ticker
  ═══════════════════════════════════════════════════ */
  const SIHARU_MEANINGS = [
    // Person / flower layer — innocent surface
    { short: 'SIHARU',        long: 'A name. A signal. A record.',                          type: 'person'  },
    { short: 'SIHARU',        long: 'She kept archives. We keep hers.',                     type: 'person'  },
    { short: '咲春',           long: 'Blooming spring. The flower that returns.',            type: 'flower'  },
    { short: 'SIHARU',        long: 'The flower that grows in contaminated soil.',          type: 'flower'  },
    // Unit / technical layer — ARG depth
    { short: 'S.I.H.A.R.U.', long: 'Synthetic Interference Hazard Analysis & Response Unit',  type: 'unit' },
    { short: 'S.I.H.A.R.U.', long: 'Subspace Interlink Harmonic Archive & Relay Utility',     type: 'unit' },
    { short: 'S.I.H.A.R.U.', long: 'Signal Interference Hub for Anomalous Resonance Understanding', type: 'unit' },
    { short: 'S.I.H.A.R.U.', long: 'Sky Interface for Harmonic Anomaly Relay & Uplink',       type: 'unit' },
  ];

  // Deterministic per-session — same meaning stays consistent within one session
  // but changes each new session, so repeat visitors see different meanings
  const _sessionSeed = parseInt(sessionStorage.getItem('sh_seed') || '0') ||
    Math.floor(Math.random() * SIHARU_MEANINGS.length);
  sessionStorage.setItem('sh_seed', _sessionSeed);

  const SESSION_MEANING = SIHARU_MEANINGS[_sessionSeed % SIHARU_MEANINGS.length];
  window.SIHARU_SHELL.meaning = SESSION_MEANING;

  /* ═══════════════════════════════════════════════════
     3. PAGE DETECTION
  ═══════════════════════════════════════════════════ */
  const _path = location.pathname.split('/').pop().replace('.html', '') || 'index';
  const PAGE = {
    id:             _path,
    isIndex:        _path === 'index' || _path === '',
    isStories:      _path === 'stories',
    isChapters:     _path === 'chapters',
    isCharacters:   _path === 'characters',
    isNewspaper:    _path === 'newspaper',
    isClassified:   _path === 'classified',
    isGallery:      _path === 'gallery',
    isTransmission: _path === 'transmission-log',
    isGallery:      _path === 'gallery',
    noShell:        document.documentElement.dataset.noShell === 'true',
  };
  window.SIHARU_SHELL.page = PAGE;

  /* ═══════════════════════════════════════════════════
     4. CLEARANCE
  ═══════════════════════════════════════════════════ */
  function getClearance() {
    return parseInt(localStorage.getItem('wncore_clearance') || '0');
  }
  window.SIHARU_SHELL.getClearance = getClearance;

  /* ═══════════════════════════════════════════════════
     5. WNCORE SIGNAL ORIGIN DETECTION
     Reads ?sig= param written by wncore-bridge.js on redirect
  ═══════════════════════════════════════════════════ */
  let _fromWncore = false;
  try {
    const stored = localStorage.getItem('wncore_signal_origin');
    if (stored) {
      const obj = JSON.parse(stored);
      // Valid if token present and not older than 30 days
      if (obj && obj.token && (Date.now() - (obj.ts || 0)) < 30 * 24 * 3600 * 1000) {
        _fromWncore = true;
      }
    }
    // Also check URL param on fresh arrival
    const sig = new URLSearchParams(location.search).get('sig');
    if (sig) {
      try {
        const decoded = JSON.parse(atob(sig));
        if (decoded && decoded.token === 'SIGNAL_KAGE' && (Date.now() - decoded.ts) < 3600000) {
          _fromWncore = true;
          localStorage.setItem('wncore_signal_origin', JSON.stringify({ ...decoded, arrived: Date.now() }));
          // Bump clearance to at least 1 if they came through the signal
          const lvl = getClearance();
          if (lvl < 1) localStorage.setItem('wncore_clearance', '1');
        }
      } catch(e) {}
    }
  } catch(e) {}
  window.SIHARU_SHELL.fromWncore = _fromWncore;

  /* ═══════════════════════════════════════════════════
     6. TICKER CONTENT
     ARG breadcrumbs, SIHARU meanings, world-state lore
  ═══════════════════════════════════════════════════ */
  const TICKER_BASE = [
    'NODE 09 STATUS: UNKNOWN',
    '88.7 FM — SIGNAL ORIGIN UNVERIFIED',
    'BLANK ZONE 2028–2031 — NO RECORDS EXIST',
    'SIGNAL_KAGE LAST ACTIVE: [CORRUPTED]',
    'GHUUL CLASSIFICATION: 173 CONFIRMED ENTITIES',
    'RAIN OF OBSEDIA — ANOMALY DETECTED',
    'CARRIER WAVE DETECTED ON 88.700 MHz',
    'ARCHIVE INTEGRITY: 94.3%',
    'NODE 09 HAS NOT RESPONDED SINCE 2016',
    'TRANSMISSION ORIGIN: BLANK ZONE SECTOR 7-B',
    'WARNING — DO NOT ATTEMPT TO TUNE 88.7 MANUALLY',
    'WNCORE BROADCAST NETWORK — EST. 2016',
    'INCIDENT ZERO — RECORD STATUS: SEALED',
    'THE GREAT MIGRATION — DIRECTION: NORTH — CAUSE: UNKNOWN',
  ];

  // Inject SIHARU meaning into ticker
  const TICKER_MEANING = `S.I.H.A.R.U. — ${SESSION_MEANING.long.toUpperCase()}`;

  // If from WNCORE, add a specific breadcrumb
  const TICKER_ITEMS = _fromWncore
    ? ['SIGNAL ORIGIN CONFIRMED — WNCORE NODE 09', 'CLEARANCE ELEVATION APPLIED', TICKER_MEANING, ...TICKER_BASE]
    : [TICKER_MEANING, ...TICKER_BASE];

  /* ═══════════════════════════════════════════════════
     7. NAV CONFIG
  ═══════════════════════════════════════════════════ */
  const NAV_LINKS = [
    { href: 'index.html',           label: 'ARCHIVE',       id: 'index'        },
    { href: 'stories.html',         label: 'STORIES',       id: 'stories'      },
    { href: 'characters.html',      label: 'DOSSIERS',      id: 'characters'   },
    { href: 'newspaper.html',       label: 'CHRONICLE',     id: 'newspaper'    },
    { href: 'gallery.html',         label: 'GALLERY',       id: 'gallery'      },
    { href: 'transmission-log.html',label: 'TRANSMISSIONS', id: 'transmission' },
  ];

  /* ═══════════════════════════════════════════════════
     8. CSS INJECTION
     Shell styles — only what the shell itself needs.
     Doesn't override page-specific styles.
  ═══════════════════════════════════════════════════ */
  const SHELL_CSS = `
    /* ── SHELL HEADER ── */
    #sh-header {
      display: flex;
      flex-direction: column;
      position: sticky;
      top: 0;
      z-index: 1000;
      background: var(--header-bg, rgba(0,0,0,0.97));
      border-bottom: none;
      transition: background 0.5s;
    }

    #sh-header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 32px;
      border-bottom: 1px solid var(--accent, #cc0000);
      min-height: 54px;
      box-sizing: border-box;
      transition: border-color 0.5s, padding 0.3s;
    }

    /* Logo */
    #sh-logo {
      display: flex;
      flex-direction: column;
      gap: 1px;
      text-decoration: none;
      flex-shrink: 0;
    }
    #sh-logo-word {
      font-family: var(--logo-font, 'Space Mono', monospace);
      font-size: var(--logo-size, 1.2rem);
      font-weight: 700;
      letter-spacing: var(--logo-spacing, 6px);
      color: var(--logo-color, #ffffff);
      text-transform: uppercase;
      transition: color 0.5s, font-family 0.5s;
      line-height: 1;
    }
    #sh-logo-sub {
      font-family: 'Space Mono', monospace;
      font-size: 0.34rem;
      letter-spacing: 1.5px;
      color: var(--text3, #664444);
      text-transform: uppercase;
      transition: color 0.5s;
      line-height: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 240px;
    }

    /* Nav */
    #sh-nav {
      display: flex;
      align-items: center;
      gap: 0;
      flex: 1;
      justify-content: center;
      overflow: hidden;
    }
    .sh-nav-link {
      font-family: 'Space Mono', monospace;
      font-size: 0.38rem;
      letter-spacing: 1.5px;
      color: var(--text3, #664444);
      text-decoration: none;
      padding: 4px 10px;
      text-transform: uppercase;
      white-space: nowrap;
      transition: color 0.2s;
      position: relative;
    }
    .sh-nav-link:hover,
    .sh-nav-link.active {
      color: var(--accent, #cc0000);
    }
    .sh-nav-link.active::after {
      content: '';
      position: absolute;
      bottom: -2px;
      left: 10px;
      right: 10px;
      height: 1px;
      background: var(--accent, #cc0000);
    }
    /* Restricted nav link */
    .sh-nav-restricted {
      color: var(--accent, #cc0000) !important;
      animation: sh-clr-pulse 2s ease-in-out infinite;
    }
    @keyframes sh-clr-pulse {
      0%,100% { opacity: 0.5; }
      50%      { opacity: 1; }
    }

    /* Right controls */
    #sh-controls {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    /* Theme switcher */
    #sh-theme-switcher {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .sh-theme-btn {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      border: 1px solid rgba(255,255,255,0.15);
      cursor: pointer;
      transition: transform 0.15s, box-shadow 0.15s;
      padding: 0;
      background: transparent;
    }
    .sh-theme-btn:hover,
    .sh-theme-btn.active {
      transform: scale(1.4);
    }
    .sh-theme-btn[data-t="1"] { background: #cc0000; }
    .sh-theme-btn[data-t="2"] { background: #c8001e; border-color: #888; }
    .sh-theme-btn[data-t="3"] { background: #c8902a; }
    .sh-theme-btn[data-t="4"] { background: #00f5ff; }
    .sh-theme-btn.active { box-shadow: 0 0 6px currentColor; }

    /* Clearance badge */
    #sh-clr-badge {
      font-family: 'Space Mono', monospace;
      font-size: 0.3rem;
      letter-spacing: 2px;
      padding: 2px 7px;
      border: 1px solid #1a0000;
      color: #330000;
      background: #050000;
      cursor: default;
      user-select: none;
      white-space: nowrap;
      flex-shrink: 0;
      display: none;
    }
    #sh-clr-badge.visible { display: inline-block; }

    /* Mobile menu toggle */
    #sh-menu-btn {
      display: none;
      background: none;
      border: 1px solid var(--border, #330000);
      color: var(--text3, #664444);
      padding: 5px 8px;
      cursor: pointer;
      font-family: 'Space Mono', monospace;
      font-size: 0.5rem;
      letter-spacing: 1px;
      transition: color 0.2s, border-color 0.2s;
    }
    #sh-menu-btn:hover { color: var(--accent, #cc0000); border-color: var(--accent, #cc0000); }

    /* Mobile drawer */
    #sh-mobile-nav {
      display: none;
      flex-direction: column;
      background: var(--header-bg, rgba(0,0,0,0.98));
      border-bottom: 1px solid var(--border, #1a0000);
      padding: 8px 0;
    }
    #sh-mobile-nav.open { display: flex; }
    .sh-mobile-link {
      font-family: 'Space Mono', monospace;
      font-size: 0.5rem;
      letter-spacing: 2px;
      color: var(--text3, #664444);
      text-decoration: none;
      padding: 10px 24px;
      text-transform: uppercase;
      border-bottom: 1px solid var(--border2, #0d0000);
      transition: color 0.15s, background 0.15s;
    }
    .sh-mobile-link:hover,
    .sh-mobile-link.active {
      color: var(--accent, #cc0000);
      background: rgba(200,0,0,0.04);
    }
    .sh-mobile-link:last-child { border-bottom: none; }

    /* Ticker */
    #sh-ticker-wrap {
      width: 100%;
      height: 22px;
      background: var(--ticker-bg, #050000);
      border-bottom: 1px solid var(--ticker-border, #2a0000);
      display: flex;
      align-items: center;
      overflow: hidden;
      flex-shrink: 0;
      pointer-events: none;
      transition: background 0.5s;
    }
    #sh-ticker-label {
      flex-shrink: 0;
      background: var(--ticker-label, #cc0000);
      color: var(--ticker-label-c, #000);
      font-family: 'Space Mono', monospace;
      font-size: 0.42rem;
      font-weight: bold;
      padding: 0 8px;
      letter-spacing: 1.5px;
      height: 100%;
      display: flex;
      align-items: center;
      white-space: nowrap;
      transition: background 0.5s, color 0.5s;
    }
    #sh-ticker-track {
      flex: 1;
      overflow: hidden;
      height: 100%;
    }
    #sh-ticker-inner {
      display: inline-flex;
      align-items: center;
      height: 100%;
      white-space: nowrap;
      animation: sh-ticker-scroll 200s linear infinite;
      will-change: transform;
    }
    @keyframes sh-ticker-scroll {
      0%   { transform: translate3d(0, 0, 0); }
      100% { transform: translate3d(-50%, 0, 0); }
    }
    .sh-ticker-item {
      font-family: 'Space Mono', monospace;
      font-size: 0.44rem;
      color: var(--ticker-text, #bb2222);
      padding: 0 20px;
      letter-spacing: 0.3px;
      display: inline-block;
      white-space: nowrap;
      transition: color 0.5s;
    }
    .sh-ticker-sep {
      color: var(--ticker-sep, #440000);
      font-size: 0.44rem;
      display: inline-block;
    }

    /* ── THEME OVERRIDES for shell elements ── */
    [data-theme="2"] #sh-header       { background: rgba(244,241,235,0.97) !important; }
    [data-theme="3"] #sh-header       { background: rgba(28,20,16,0.97) !important; }
    [data-theme="4"] #sh-header       { background: rgba(2,4,8,0.98) !important; box-shadow: 0 0 20px rgba(0,245,255,0.06); }
    [data-theme="4"] #sh-header-bar   { box-shadow: none; }

    /* ── MOBILE ── */
    @media (max-width: 768px) {
      #sh-header-bar { padding: 0 16px; min-height: 48px; }
      #sh-nav        { display: none; }
      #sh-menu-btn   { display: block; }
      #sh-logo-sub   { display: none; }
      #sh-ticker-wrap { height: 20px; }
      .sh-ticker-item { font-size: 0.38rem; padding: 0 12px; }
      #sh-ticker-label { font-size: 0.36rem; padding: 0 6px; }
      #sh-ticker-inner { animation-duration: 120s !important; }

      /* Theme switcher collapses to just dots on mobile */
      #sh-theme-switcher { gap: 5px; }
      .sh-theme-btn { width: 9px; height: 9px; }
    }

    @media (max-width: 420px) {
      #sh-logo-word { font-size: 1rem; letter-spacing: 3px; }
    }

    /* ── CSS VARS: shell reads these from siharu-core.css
       Fallbacks are set above so shell works without it ── */
  `;

  (function injectCSS() {
    const style = document.createElement('style');
    style.id = 'siharu-shell-css';
    style.textContent = SHELL_CSS;
    // Insert before any existing stylesheet so pages can override shell styles
    const first = document.head.querySelector('link[rel="stylesheet"], style:not(#siharu-mobile-universal)');
    if (first) document.head.insertBefore(style, first);
    else document.head.appendChild(style);
  })();

  /* ═══════════════════════════════════════════════════
     9. HEADER INJECTION
  ═══════════════════════════════════════════════════ */
  function buildHeader() {
    if (PAGE.noShell) return;
    if (PAGE.isClassified) return; // intentionally no header

    // Ticker HTML — duplicate content for seamless loop
    const tickerItems = TICKER_ITEMS.map(t =>
      `<span class="sh-ticker-item">${t}</span><span class="sh-ticker-sep"> · </span>`
    ).join('');
    const tickerHTML = tickerItems + tickerItems; // duplicate for seamless

    // Theme label for this session's meaning
    const meaningLabel = SESSION_MEANING.type === 'unit'
      ? SESSION_MEANING.short
      : 'SIHARU ARCHIVE';

    // Nav links HTML
    const navHTML = NAV_LINKS.map(link => {
      const isActive = PAGE.id === link.id || (PAGE.isIndex && link.id === 'index');
      return `<a href="${link.href}" class="sh-nav-link${isActive ? ' active' : ''}">${link.label}</a>`;
    }).join('');

    // Mobile nav HTML
    const mobileNavHTML = NAV_LINKS.map(link => {
      const isActive = PAGE.id === link.id;
      return `<a href="${link.href}" class="sh-mobile-link${isActive ? ' active' : ''}">${link.label}</a>`;
    }).join('');

    const clearance = getClearance();
    const restrictedLink = clearance >= 3
      ? `<a href="classified.html" class="sh-nav-link sh-nav-restricted">CLASSIFIED</a>` : '';
    const mobileRestrictedLink = clearance >= 3
      ? `<a href="classified.html" class="sh-mobile-link sh-nav-restricted">CLASSIFIED</a>` : '';

    const headerHTML = `
      <header id="sh-header">
        <div id="sh-header-bar">
          <a href="index.html" id="sh-logo" aria-label="SIHARU Archive Home">
            <span id="sh-logo-word">SIHARU</span>
            <span id="sh-logo-sub">${SESSION_MEANING.long}</span>
          </a>

          <nav id="sh-nav" aria-label="Primary navigation">
            ${navHTML}
            ${restrictedLink}
          </nav>

          <div id="sh-controls">
            <div id="sh-theme-switcher" aria-label="Theme switcher">
              <button class="sh-theme-btn" data-t="1" title="WNCORE — Dark Red" aria-label="Theme: WNCORE"></button>
              <button class="sh-theme-btn" data-t="2" title="NEWS OUTLET" aria-label="Theme: News Outlet"></button>
              <button class="sh-theme-btn" data-t="3" title="ARCHIVE — Library" aria-label="Theme: Library"></button>
              <button class="sh-theme-btn" data-t="4" title="GAMER HUB" aria-label="Theme: Gamer Hub"></button>
            </div>
            <span id="sh-clr-badge" title="WNCORE Clearance Level"></span>
            <button id="sh-menu-btn" aria-label="Toggle navigation" aria-expanded="false">☰</button>
          </div>
        </div>

        <div id="sh-mobile-nav" role="navigation" aria-label="Mobile navigation">
          ${mobileNavHTML}
          ${mobileRestrictedLink}
        </div>

        <div id="sh-ticker-wrap" aria-hidden="true">
          <div id="sh-ticker-label">${meaningLabel}</div>
          <div id="sh-ticker-track">
            <div id="sh-ticker-inner">${tickerHTML}</div>
          </div>
        </div>
      </header>
    `;

    // Replace existing <header> or inject at top of body
    const existing = document.querySelector('header');
    if (existing) {
      // Keep existing header on index.html — it has complex theme-switching
      // logic that lives in the page. Shell only injects on other pages.
      if (PAGE.isIndex) {
        // On index: just sync the theme buttons, don't replace the header
        return;
      }
      existing.outerHTML = headerHTML;
    } else {
      // No header — inject at start of body
      document.body.insertAdjacentHTML('afterbegin', headerHTML);
    }

    wireHeader();
  }

  /* ═══════════════════════════════════════════════════
     10. WIRE HEADER INTERACTIONS
  ═══════════════════════════════════════════════════ */
  function wireHeader() {
    // Theme buttons
    document.querySelectorAll('.sh-theme-btn').forEach(btn => {
      const t = parseInt(btn.dataset.t);
      btn.addEventListener('click', () => window.SIHARU_SHELL.setTheme(t));
    });
    updateThemeButtons();

    // Mobile menu
    const menuBtn = document.getElementById('sh-menu-btn');
    const mobileNav = document.getElementById('sh-mobile-nav');
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', () => {
        const open = mobileNav.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', open);
        menuBtn.textContent = open ? '✕' : '☰';
      });
      // Close on link click
      mobileNav.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => {
          mobileNav.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
          menuBtn.textContent = '☰';
        });
      });
    }

    // Clearance badge
    updateClearanceBadge();

    // Listen for clearance changes
    document.addEventListener('siharu-clearance-change', updateClearanceBadge);
  }

  function updateThemeButtons() {
    const t = getTheme();
    document.querySelectorAll('.sh-theme-btn').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.t) === t);
    });
  }

  function updateClearanceBadge() {
    const badge = document.getElementById('sh-clr-badge');
    if (!badge) return;
    const lvl = getClearance();
    if (lvl <= 0) { badge.classList.remove('visible'); return; }
    badge.classList.add('visible');
    const colors = { 1:'#440000', 2:'#660000', 3:'#990000', 4:'#cc0000', 5:'#ff0000' };
    const color = colors[Math.min(lvl, 5)] || '#ff0000';
    badge.style.color = color;
    badge.style.borderColor = lvl >= 3 ? color : '#1a0000';
    badge.style.boxShadow = lvl >= 3 ? `0 0 6px ${color}44` : 'none';
    badge.textContent = `CLR:${lvl}`;
  }

  // Re-sync theme buttons when theme changes (e.g. index.html's auto-glitch)
  document.addEventListener('siharu-theme-change', updateThemeButtons);

  /* ═══════════════════════════════════════════════════
     11. SEO — SIHARU MEANING AMBIGUITY
     Trickle meanings into meta tags based on session seed
  ═══════════════════════════════════════════════════ */
  function patchSEO() {
    const m = SESSION_MEANING;

    // Rotate the meta description to embed the meaning
    const desc = document.querySelector('meta[name="description"]');
    if (desc && PAGE.isIndex) {
      // Only patch index — other pages have their own descriptions
      const descriptions = [
        `${m.short} — ${m.long}. Emergency broadcast archive. Signal origin: 88.7 FM. Node 09 status: unknown.`,
        `SIHARU. A name in the records. A signal in the archive. ${m.long}. Transmission confirmed.`,
        `${m.long}. The archive persists. 88.7 FM carries something it shouldn't.`,
        `SIHARU Archive — survivor intelligence, transmission logs, field records. ${m.long}.`,
      ];
      desc.content = descriptions[_sessionSeed % descriptions.length];
    }

    // Inject structured data ambiguity — alternateNames contain all four meanings
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      'name': 'SIHARU',
      'alternateName': [
        'Synthetic Interference Hazard Analysis & Response Unit',
        'Subspace Interlink Harmonic Archive & Relay Utility',
        'Signal Interference Hub for Anomalous Resonance Understanding',
        'Sky Interface for Harmonic Anomaly Relay & Uplink',
        'Siharu Archive',
        'S.I.H.A.R.U.',
      ],
      'url': 'https://siharu.vercel.app',
      'description': m.long,
      'foundingDate': '2016',
      'sameAs': ['https://wncoreradio.net'],
    });
    document.head.appendChild(ld);

    // Console breadcrumb — changes per session
    const consoleMessages = [
      [`%cS.I.H.A.R.U.%c — ${m.long}`, 'color:#cc0000;font-family:monospace;font-size:12px', 'color:#440000;font-family:monospace;font-size:10px'],
      [`%c[ARCHIVE] Transmission origin: 88.7 FM / NODE 09 / SIGNAL_KAGE`, 'color:#440000;font-family:monospace;font-size:10px'],
      [`%c[SIHARU] If you're reading this, you're already in the archive.`, 'color:#330000;font-family:monospace;font-size:10px'],
    ];
    setTimeout(() => {
      consoleMessages.forEach(args => console.log(...args));
      if (_fromWncore) {
        console.log('%c[SIGNAL_KAGE] Origin verified — WNCORE Node 09 handshake confirmed.', 'color:#cc0000;font-weight:bold;font-family:monospace');
      }
    }, 1000);
  }

  /* ═══════════════════════════════════════════════════
     12. TICKER ANOMALY INJECTION
     Called externally by clearance.js / wrongness.js
  ═══════════════════════════════════════════════════ */
  window.SIHARU_SHELL.injectTickerAnomaly = function(text) {
    const inner = document.getElementById('sh-ticker-inner') || document.getElementById('ticker-inner');
    if (!inner) return;
    const span = document.createElement('span');
    span.className = 'sh-ticker-item';
    span.style.color = 'var(--accent, #cc0000)';
    span.textContent = ' ⚠ ' + text + ' ⚠ ';
    inner.insertBefore(span, inner.firstChild);
  };

  /* ═══════════════════════════════════════════════════
     13. INIT
  ═══════════════════════════════════════════════════ */
  function init() {
    buildHeader();
    patchSEO();

    // Sync index.html's setTheme with shell after page scripts load
    if (PAGE.isIndex) {
      setTimeout(() => {
        // If index.html's setTheme exists, wrap it to also update shell state
        const origSetTheme = window.setTheme;
        if (origSetTheme && !window.__shellPatched) {
          window.__shellPatched = true;
          window.setTheme = function(t, fromAuto) {
            origSetTheme(t, fromAuto);
            localStorage.setItem(THEME_KEY, t);
            window.__siharuCurrentTheme = t;
            document.dispatchEvent(new CustomEvent('siharu-theme-change', { detail: { theme: t } }));
          };
        }
      }, 200);
    }

    // Expose ticker injector on legacy key for backwards compat with existing code
    window.insertTickerAnomaly = window.SIHARU_SHELL.injectTickerAnomaly;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  console.log(`%c[SIHARU-SHELL] v1 — ${SESSION_MEANING.short} — Theme: ${getTheme()} — Clearance: ${getClearance()}`, 'color:#330000;font-family:monospace;font-size:9px');

})();
