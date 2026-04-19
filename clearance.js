// clearance.js — WNCORE Clearance Level System
// Drop this into every page AFTER config.js
// Handles: awarding levels, displaying badge, restricted nav

(function WNCOREClearance() {
  'use strict';

  // ── STATE ─────────────────────────────────────────────────────
  function getLevel() {
    return parseInt(localStorage.getItem('wncore_clearance') || '0');
  }
  function setLevel(n) {
    localStorage.setItem('wncore_clearance', Math.max(0, n));
  }
  function getAwarded() {
    try { return JSON.parse(localStorage.getItem('wncore_clearance_awarded') || '{}'); }
    catch { return {}; }
  }
  function setAwarded(obj) {
    localStorage.setItem('wncore_clearance_awarded', JSON.stringify(obj));
  }

  // ── HARDENED CLEARANCE GATES ──────────────────────────────────
  // Minimum number of OTHER already-awarded actions required before
  // this reason will count.  Prevents Level 3 from a single-page grind.
  const PRIOR_ACTIONS_REQUIRED = {
    'frequency_88.7':               0,  // tutorial — always fires
    'frequency_91.3':               2,
    'frequency_99.9':               3,
    'frequency_103.5':              3,
    'frequency_107.1':              4,
    'found_login_credentials':      2,
    'decoded_classified_intercept': 4,
  };
  const DEFAULT_PRIOR_REQUIRED = 1;

  // Some reasons only fire after visiting a specific page N times
  const PAGE_VISIT_GATES = {
    'decoded_classified_intercept': { page: 'classified',  minVisits: 3 },
    'frequency_107.1':              { page: 'characters',  minVisits: 2 },
  };

  function getPageVisits() {
    try { return JSON.parse(localStorage.getItem('wncore_page_visits') || '{}'); }
    catch { return {}; }
  }
  function recordPageVisit(page) {
    const v = getPageVisits();
    v[page] = (v[page] || 0) + 1;
    localStorage.setItem('wncore_page_visits', JSON.stringify(v));
  }
  // Record visit for the current page
  (function() {
    const page = location.pathname.split('/').pop().replace('.html', '') || 'index';
    recordPageVisit(page);
  })();

  // Spam throttle — max 2 award events per 30 s window
  const _recentAwards = [];
  const AWARD_WINDOW_MS  = 30000;
  const AWARD_BURST_MAX  = 2;

  // ── CORE AWARD FUNCTION ───────────────────────────────────────
  window.awardClearance = function(reason) {
    const awarded = getAwarded();
    if (awarded[reason]) return; // already got this one

    // Gate 1 — prior-actions count
    const priorCount = Object.keys(awarded).length;
    const needed = PRIOR_ACTIONS_REQUIRED.hasOwnProperty(reason)
      ? PRIOR_ACTIONS_REQUIRED[reason] : DEFAULT_PRIOR_REQUIRED;
    if (priorCount < needed) {
      console.log(`%c[WNCORE] Blocked '${reason}' — need ${needed} prior actions, have ${priorCount}`, 'color:#440000;font-family:monospace');
      return;
    }

    // Gate 2 — page-visit requirement
    const pvg = PAGE_VISIT_GATES[reason];
    if (pvg) {
      const visits = getPageVisits()[pvg.page] || 0;
      if (visits < pvg.minVisits) {
        console.log(`%c[WNCORE] Blocked '${reason}' — need ${pvg.minVisits} visits to ${pvg.page}, have ${visits}`, 'color:#440000;font-family:monospace');
        return;
      }
    }

    // Gate 3 — spam throttle
    const now = Date.now();
    while (_recentAwards.length && now - _recentAwards[0] > AWARD_WINDOW_MS) _recentAwards.shift();
    if (_recentAwards.length >= AWARD_BURST_MAX) {
      console.log(`%c[WNCORE] Throttled '${reason}' — burst limit`, 'color:#440000;font-family:monospace');
      return;
    }
    _recentAwards.push(now);

    // All gates passed
    awarded[reason] = true;
    setAwarded(awarded);
    const prev = getLevel();
    setLevel(prev + 1);
    const next = getLevel();
    console.log(`%c[WNCORE] Clearance awarded: ${reason} -> Level ${next}`, 'color:#cc0000;font-family:monospace;font-size:11px');
    updateBadge(next);
    showClearanceToast(next, reason);
    if (next >= 3) injectRestrictedNav();
  };

  // ── SCANNER FREQUENCY AWARDS ─────────────────────────────────
  // Called from arg-system.js when a frequency is found
  window.awardFrequency = function(freq) {
    awardClearance('frequency_' + freq);
  };

  // ── FLIP PHONE CODE AWARDS ───────────────────────────────────
  window.awardFlipCode = function(code) {
    awardClearance('flipcode_' + code.toLowerCase().replace(/[^a-z0-9]/g, '_'));
  };

  // ── LOGIN AWARD ───────────────────────────────────────────────
  window.awardLogin = function() {
    awardClearance('found_login_credentials');
  };

  // ── BADGE UI ──────────────────────────────────────────────────
  function createBadge() {
    if (document.getElementById('wncore-clearance-badge')) return;
    const badge = document.createElement('div');
    badge.id = 'wncore-clearance-badge';
    badge.style.cssText = `
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: 'Space Mono', monospace;
      font-size: 0.3rem;
      color: #330000;
      letter-spacing: 2px;
      padding: 2px 7px;
      border: 1px solid #1a0000;
      border-radius: 1px;
      background: #050000;
      position: relative;
      cursor: default;
      user-select: none;
      flex-shrink: 0;
    `;
    badge.title = 'Your WNCORE clearance level';
    updateBadge(getLevel(), badge);

    // Inject into header
    const headerRight = document.querySelector('.header-container');
    if (headerRight) headerRight.appendChild(badge);
    return badge;
  }

  function updateBadge(level, el) {
    const badge = el || document.getElementById('wncore-clearance-badge');
    if (!badge) return;
    const colors = { 0:'#220000', 1:'#440000', 2:'#660000', 3:'#990000', 4:'#cc0000', 5:'#ff0000' };
    const color = colors[Math.min(level, 5)] || '#ff0000';
    badge.style.color = color;
    badge.style.borderColor = level >= 3 ? color : '#1a0000';
    badge.style.boxShadow = level >= 3 ? `0 0 6px ${color}44` : 'none';
    badge.textContent = `CLR:${level}`;
    if (level >= 3) badge.title = 'CLEARANCE LEVEL ' + level + ' — ACCESS TO RESTRICTED CONTENT';
  }

  // ── CLEARANCE TOAST ───────────────────────────────────────────
  function showClearanceToast(level, reason) {
    const messages = {
      'found_login_credentials': 'CREDENTIALS ACCEPTED',
      'frequency_88.7': 'SIGNAL 88.7 LOCKED',
      'frequency_91.3': 'LOST SCIENTIST INTERCEPTED',
      'frequency_99.9': 'MOON DOME INTERCEPTED',
      'frequency_103.5': 'SUBJECT S CONTACT',
      'frequency_107.1': 'KAGE DIRECT LINE',
      'decoded_classified_intercept': 'CLASSIFIED INTERCEPT DECODED',
    };
    const label = messages[reason] || 'SIGNAL ACQUIRED';
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #040000;
      border: 1px solid #cc0000;
      border-top: 2px solid #cc0000;
      color: #cc0000;
      font-family: 'Space Mono', monospace;
      font-size: 0.42rem;
      padding: 10px 20px;
      z-index: 99998;
      letter-spacing: 2px;
      box-shadow: 0 0 20px rgba(200,0,0,0.3);
      text-align: center;
      max-width: 90vw;
      white-space: nowrap;
    `;
    toast.innerHTML = `⚡ ${label} — CLEARANCE LEVEL ${level}`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.transition = 'opacity 0.5s'; toast.style.opacity = '0'; }, 3500);
    setTimeout(() => toast.remove(), 4100);
  }

  // ── RESTRICTED NAV (level 3+) ─────────────────────────────────
  function injectRestrictedNav() {
    if (document.getElementById('restricted-nav-link')) return;
    const link = document.createElement('a');
    link.id = 'restricted-nav-link';
    link.href = 'classified.html';
    link.style.cssText = `
      font-family: 'Space Mono', monospace;
      font-size: 0.38rem;
      color: #cc0000;
      letter-spacing: 2px;
      text-decoration: none;
      border: 1px solid #440000;
      padding: 2px 8px;
      animation: clrPulse 2s ease-in-out infinite;
      flex-shrink: 0;
    `;
    link.textContent = 'RESTRICTED';
    link.title = 'Clearance Level 3+ required';

    const style = document.createElement('style');
    style.textContent = `@keyframes clrPulse {0%,100%{border-color:#440000;color:#660000}50%{border-color:#cc0000;color:#cc0000;box-shadow:0 0 8px rgba(200,0,0,0.3)}}`;
    document.head.appendChild(style);

    const headerRight = document.querySelector('.header-container');
    if (headerRight) {
      // Insert before the badge if it exists
      const badge = document.getElementById('wncore-clearance-badge');
      if (badge) headerRight.insertBefore(link, badge);
      else headerRight.appendChild(link);
    }

    // Add RPG game link alongside classified.html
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
  }

  // ── SCANNER PATCH ─────────────────────────────────────────────
  // Intercept arg-system.js signal locks and award clearance
  function patchScanner() {
    const origCheck = window.argProgress;
    // Monitor argProgress Set for new additions
    if (!window.argProgress) window.argProgress = new Set();
    const _origAdd = window.argProgress.add.bind(window.argProgress);
    window.argProgress.add = function(freq) {
      _origAdd(freq);
      window.awardFrequency(freq);
    };
  }

  // ── FLIP PHONE PATCH ─────────────────────────────────────────
  function patchFlipPhone() {
    const origSubmit = window.submitFlipCode;
    if (!origSubmit) return;
    window.submitFlipCode = function() {
      const raw = (document.getElementById('fp-code-input')?.value || '').trim().toUpperCase();
      origSubmit.apply(this, arguments);
      // Check if this was a valid code — look at output for ✓
      setTimeout(() => {
        const out = document.getElementById('fp-output');
        if (out && out.innerHTML.includes('✓')) {
          window.awardFlipCode(raw);
          // Log to Supabase decoded_signals table
          logDecodedSignal(raw);
        }
      }, 100);
    };
  }

  // ── LOG DECODED SIGNAL ────────────────────────────────────────
  async function logDecodedSignal(code) {
    if (!window.sb) return;
    const username = localStorage.getItem('chat_user') || 'anonymous';
    try {
      await window.sb.from('decoded_signals').insert({
        username,
        code,
        created_at: new Date().toISOString()
      });
    } catch(e) {
      // Table may not exist yet — fail silently
      console.warn('[clearance] decoded_signals insert failed:', e.message);
    }
  }

  // ── INIT ──────────────────────────────────────────────────────
  function init() {
    createBadge();
    const level = getLevel();
    if (level >= 3) injectRestrictedNav();

    // Patch scanner and flip phone when they exist
    setTimeout(patchScanner, 1000);
    setTimeout(patchFlipPhone, 1500);

    // Retry flip phone patch if stories.html loads it late
    setTimeout(patchFlipPhone, 3000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 100);
  }

  console.log(`%c[WNCORE] Clearance system loaded — level: ${getLevel()}`, 'color:#330000;font-family:monospace;font-size:9px');
})();
