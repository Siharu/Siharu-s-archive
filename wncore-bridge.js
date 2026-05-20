/**
 * wncore-bridge.js — WNCORE × Siharu ARG Crossover Bridge v1
 *
 * DROP INTO SIHARU — load after siharu-shell.js, before wrongness.js:
 *   <script src="wncore-bridge.js"></script>
 *
 * WHAT THIS DOES:
 *
 * On SIHARU side:
 *   — Reads ?sig= URL param written by WNCORE's redirect (base64 token)
 *   — Validates the token (structure + freshness)
 *   — Stores origin in localStorage as wncore_signal_origin
 *   — Elevates clearance to at least 1 if arriving from WNCORE
 *   — Changes boot/hero behaviour for WNCORE arrivals vs cold visitors
 *   — Injects a different ticker message, different boot text
 *   — Makes the site *feel* like it already knows you came from WNCORE
 *   — Tracks repeat visits and escalates atmosphere over time
 *
 * On WNCORE side (modifications to bundle.js):
 *   — Before redirect fires, WNCORE should write:
 *       const token = { token: 'SIGNAL_KAGE', ts: Date.now(), node: '09',
 *                       visits: siharuVisits, clearance: currentClearance };
 *       window.location.href = `https://siharu.vercel.app?sig=${btoa(JSON.stringify(token))}`;
 *   — This file handles everything on the receiving end.
 *
 * DESIGN RULE:
 *   NEVER show a "welcome WNCORE user" banner.
 *   The site should FEEL like it already knew. Subtle. Atmospheric. Earned.
 */

(function WNCOREBridge() {
  'use strict';

  const STORAGE_KEY   = 'wncore_signal_origin';
  const VISIT_KEY     = 'wncore_bridge_visits';
  const CLEARANCE_KEY = 'wncore_clearance';
  const TOKEN_EXPIRY  = 30 * 24 * 3600 * 1000; // 30 days — origin persists
  const SIG_EXPIRY    = 3600 * 1000;            // 1h — fresh URL token only

  /* ═══════════════════════════════════════════════════
     1. READ & VALIDATE SIGNAL TOKEN
  ═══════════════════════════════════════════════════ */
  function readURLToken() {
    try {
      const sig = new URLSearchParams(location.search).get('sig');
      if (!sig) return null;
      const decoded = JSON.parse(atob(sig));
      if (!decoded || decoded.token !== 'SIGNAL_KAGE') return null;
      if (typeof decoded.ts !== 'number') return null;
      if (Date.now() - decoded.ts > SIG_EXPIRY) return null; // stale URL
      return decoded;
    } catch(e) { return null; }
  }

  function readStoredOrigin() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || obj.token !== 'SIGNAL_KAGE') return null;
      if (Date.now() - (obj.ts || 0) > TOKEN_EXPIRY) return null;
      return obj;
    } catch(e) { return null; }
  }

  function getVisitCount() {
    return parseInt(localStorage.getItem(VISIT_KEY) || '0');
  }
  function incrementVisits() {
    const n = getVisitCount() + 1;
    localStorage.setItem(VISIT_KEY, n);
    return n;
  }

  function getClearance() {
    return parseInt(localStorage.getItem(CLEARANCE_KEY) || '0');
  }
  function setClearance(n) {
    localStorage.setItem(CLEARANCE_KEY, Math.max(getClearance(), n));
  }

  /* ═══════════════════════════════════════════════════
     2. DETERMINE ORIGIN STATE
  ═══════════════════════════════════════════════════ */
  const urlToken    = readURLToken();
  const storedOrigin = readStoredOrigin();
  const isFreshArrival = !!urlToken;
  const hasHistory     = !!storedOrigin;
  const fromWncore     = isFreshArrival || hasHistory;

  // Merge/save origin
  if (isFreshArrival) {
    const origin = {
      ...urlToken,
      arrived:       Date.now(),
      visits:        urlToken.visits || 0,
      wncore_visits: urlToken.visits || 0,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(origin));
  }

  const bridgeVisits = fromWncore ? incrementVisits() : 0;
  window.WNCORE_BRIDGE = {
    fromWncore,
    isFreshArrival,
    bridgeVisits,
    origin: urlToken || storedOrigin || null,
  };

  // Clearance elevation
  if (fromWncore && getClearance() < 1) {
    setClearance(1);
    document.dispatchEvent(new CustomEvent('siharu-clearance-change'));
  }

  // Body class — used by CSS and wrongness.js
  if (fromWncore) {
    document.documentElement.classList.add('wncore-origin');
    if (isFreshArrival)  document.documentElement.classList.add('wncore-fresh');
    if (bridgeVisits >= 3) document.documentElement.classList.add('wncore-deep');
  }

  /* ═══════════════════════════════════════════════════
     3. BOOT / HERO TEXT OVERRIDE
     Only fires on index.html and ONLY for WNCORE arrivals.
     Makes the site feel like it already knew.
  ═══════════════════════════════════════════════════ */
  const isIndex = (location.pathname.split('/').pop().replace('.html','') || 'index') === 'index'
    || location.pathname === '/';

  if (fromWncore && isIndex) {
    // Different hero text based on how many times they've been here
    const heroVariants = [
      // First arrival from WNCORE
      {
        welcome: 'SIGNAL RECEIVED',
        sub:     'Node 09 identified your origin. You followed the frequency.',
        btn:     'Enter the Archive',
      },
      // Second visit
      {
        welcome: 'YOU RETURNED',
        sub:     'The archive has been expecting this.',
        btn:     'Continue',
      },
      // Third+ visit — deep
      {
        welcome: 'STILL HERE.',
        sub:     'You were supposed to stop at 88.7.',
        btn:     'Go deeper',
      },
    ];
    const variant = heroVariants[Math.min(bridgeVisits - 1, heroVariants.length - 1)];

    document.addEventListener('DOMContentLoaded', () => {
      // Delay slightly so index.html's own scripts don't overwrite
      setTimeout(() => {
        const welcomeEl = document.getElementById('welcome-text');
        const subEl     = document.getElementById('hero-sub');
        const btnEl     = document.getElementById('enter-archive');

        if (welcomeEl && !welcomeEl.dataset.bridgeSet) {
          welcomeEl.textContent = variant.welcome;
          welcomeEl.dataset.bridgeSet = '1';
        }
        if (subEl && !subEl.dataset.bridgeSet) {
          subEl.textContent = variant.sub;
          subEl.dataset.bridgeSet = '1';
        }
        if (btnEl && !btnEl.dataset.bridgeSet) {
          btnEl.textContent = variant.btn;
          btnEl.dataset.bridgeSet = '1';
        }
      }, 800); // after index.html's applyThemeCopy() runs
    }, { once: true });
  }

  /* ═══════════════════════════════════════════════════
     4. TICKER INJECTION
     Inject a WNCORE-origin breadcrumb into the ticker.
     Not a banner. Just a line that slides past.
  ═══════════════════════════════════════════════════ */
  if (fromWncore) {
    const tickerMessages = [
      'SIGNAL_KAGE ORIGIN CONFIRMED — NODE 09',
      'WNCORE HANDSHAKE VERIFIED — 88.7 FM',
      'ARCHIVE RECOGNISES THIS CONNECTION',
    ];
    const msg = tickerMessages[bridgeVisits % tickerMessages.length];

    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        // Use shell injector if available, otherwise find ticker directly
        if (window.SIHARU_SHELL && window.SIHARU_SHELL.injectTickerAnomaly) {
          window.SIHARU_SHELL.injectTickerAnomaly(msg);
        } else {
          const inner = document.getElementById('ticker-inner') || document.getElementById('sh-ticker-inner');
          if (inner) {
            const span = document.createElement('span');
            span.style.cssText = 'color:var(--accent,#cc0000);padding:0 20px;font-family:Space Mono,monospace;font-size:0.44rem;white-space:nowrap;';
            span.textContent = ' ⚡ ' + msg + ' ⚡ ';
            inner.insertBefore(span, inner.firstChild);
          }
        }
      }, 2000);
    }, { once: true });
  }

  /* ═══════════════════════════════════════════════════
     5. BOOT SEQUENCE OVERRIDE
     If index.html has a boot screen, subtly change it
     for WNCORE arrivals.
  ═══════════════════════════════════════════════════ */
  if (fromWncore && isIndex) {
    document.addEventListener('DOMContentLoaded', () => {
      const bootLabel = document.getElementById('boot-label');
      if (bootLabel) {
        // Replace the boot label with something that acknowledges the signal
        const bootMessages = [
          'SIGNAL TRACE CONFIRMED — LOADING ARCHIVE...',
          'WNCORE HANDSHAKE DETECTED — DECRYPTING...',
          'NODE 09 ORIGIN VERIFIED — ACCESSING...',
        ];
        bootLabel.textContent = bootMessages[bridgeVisits % bootMessages.length];
      }
    }, { once: true });
  }

  /* ═══════════════════════════════════════════════════
     6. WRONGNESS.JS ESCALATION
     WNCORE arrivals get slightly elevated wrongness drift
     because they've already been through the horror sequence.
     They should feel like they went deeper, not started over.
  ═══════════════════════════════════════════════════ */
  if (fromWncore && bridgeVisits >= 2) {
    // Nudge wrongness drift level up by 1 when it loads
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        if (window.WRONGNESS && typeof window.WRONGNESS.escalate === 'function') {
          window.WRONGNESS.escalate(1);
        }
        // Legacy API — try direct drift level set
        if (typeof window.__setWrongnessDrift === 'function') {
          window.__setWrongnessDrift(Math.min(bridgeVisits, 3));
        }
      }, 3000);
    }, { once: true });
  }

  /* ═══════════════════════════════════════════════════
     7. CONSOLE BREADCRUMB
     For players who inspect the console — a reward
     for the ones paying attention.
  ═══════════════════════════════════════════════════ */
  setTimeout(() => {
    if (fromWncore) {
      const visits = (window.WNCORE_BRIDGE.origin || {}).wncore_visits || 0;
      console.log(
        '%c[SIGNAL_KAGE] Origin: WNCORE Node 09 / 88.7 FM',
        'color:#cc0000;font-family:monospace;font-size:11px;font-weight:bold'
      );
      console.log(
        `%c[ARCHIVE] WNCORE visits logged: ${visits}. Bridge sessions: ${bridgeVisits}. Clearance: ${getClearance()}.`,
        'color:#440000;font-family:monospace;font-size:10px'
      );
      if (bridgeVisits >= 3) {
        console.log(
          '%c[NODE 09] You have been here enough times. You know this is not a radio station.',
          'color:#660000;font-family:monospace;font-size:10px;font-style:italic'
        );
      }
    } else {
      // Cold visitor — a different breadcrumb
      // Plant the seed without giving anything away
      console.log(
        '%c[SIHARU] If you found this without the signal, you are looking in the wrong place.',
        'color:#1a0000;font-family:monospace;font-size:10px'
      );
    }
  }, 1500);

  /* ═══════════════════════════════════════════════════
     8. SIHARU → WNCORE RETURN SIGNAL
     When a Siharu visitor navigates BACK to WNCORE,
     we write a return token so WNCORE knows they made it.
     WNCORE's bundle_append.js already checks for this via
     window.__siharuAwardVisit() — this makes it automatic.
  ═══════════════════════════════════════════════════ */
  window.WNCORE_BRIDGE.signalReturn = function() {
    // Called when player clicks a link back to WNCORE
    localStorage.setItem('siharu_return_signal', JSON.stringify({
      ts:            Date.now(),
      page:          location.pathname,
      bridgeVisits:  bridgeVisits,
      clearance:     getClearance(),
    }));
  };

  // Intercept any links pointing back to wncoreradio.net / wncore-radio.vercel.app
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href') || '';
      if (href.includes('wncoreradio') || href.includes('wncore-radio')) {
        a.addEventListener('click', () => window.WNCORE_BRIDGE.signalReturn(), { once: true });
      }
    });
  }, { once: true });

  console.log(
    `%c[WNCORE-BRIDGE] v1 loaded — fromWncore: ${fromWncore} — fresh: ${isFreshArrival} — visits: ${bridgeVisits}`,
    'color:#220000;font-family:monospace;font-size:9px'
  );

})();
