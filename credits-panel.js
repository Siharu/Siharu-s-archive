// credits-panel.js — WNCORE Archive Credits & Unlock Tracker
//   <script src="credits-panel.js"></script>
//
// Shows a floating [CREDITS] button (bottom-right).
// Opens a panel listing: story credits, ARG discoverers, and unlock progress.
// Unlocks are read from the same localStorage keys as clearance.js.

(function WNCORECredits() {
  'use strict';

  // ── CREDITS DATA ──────────────────────────────────────────────
  const CREDITS = [
    { role: 'ARCHIVE DIRECTOR',    name: 'Siharu' },
    { role: 'STORY & LORE',        name: 'Siharu' },
    { role: 'BROADCAST NETWORK',   name: 'WNCORE' },
    { role: 'SIGNAL DESIGN',       name: 'NODE 09' },
    { role: 'FIELD TRANSMISSIONS', name: 'The Signal Chronicle' },
    { role: 'SURVIVOR NETWORK',    name: 'Ongoing — add yourself via chat' },
    { role: 'FREQUENCY SOURCE',    name: '88.7 FM' },
  ];

  // ── UNLOCK CATALOGUE ─────────────────────────────────────────
  // Each entry: { key: localStorage reason key, label, hint, secret }
  const UNLOCKS = [
    { key: 'frequency_88.7',               label: 'SIGNAL 88.7 FM',         hint: 'The tutorial frequency. You tuned in.',                          secret: false },
    { key: 'frequency_91.3',               label: 'SIGNAL 91.3',             hint: 'Second frequency found.',                                       secret: false },
    { key: 'frequency_99.9',               label: 'SIGNAL 99.9',             hint: 'Third frequency intercepted.',                                  secret: false },
    { key: 'frequency_103.5',              label: 'SIGNAL 103.5',            hint: 'Fourth frequency decoded.',                                     secret: false },
    { key: 'frequency_107.1',              label: 'SIGNAL 107.1',            hint: 'Final frequency. Deep in the archive.',                         secret: true  },
    { key: 'found_login_credentials',      label: 'CREDENTIALS FOUND',       hint: 'You found your way in without a guide.',                        secret: false },
    { key: 'decoded_classified_intercept', label: 'INTERCEPT DECODED',       hint: 'Classified Node 09 transmissions decrypted.',                   secret: true  },
    { key: 'wncore_authenticated',         label: 'ARCHIVE ACCESS GRANTED',  hint: 'Session authenticated.',                                        secret: false },
    { key: '_visited_classified',          label: 'CLASSIFIED ACCESSED',     hint: 'You found the restricted node.',                                secret: false },
    { key: '_visited_transmission_log',    label: 'TRANSMISSION LOG READ',   hint: 'Old broadcasts reviewed.',                                      secret: false },
    { key: '_visited_dead_channel',        label: 'DEAD CHANNEL TUNED',      hint: 'Static. But something was there.',                              secret: true  },
  ];

  // ── READ STATE ────────────────────────────────────────────────
  function getAwarded() {
    try { return JSON.parse(localStorage.getItem('wncore_clearance_awarded') || '{}'); }
    catch { return {}; }
  }
  function getClearanceLevel() {
    return parseInt(localStorage.getItem('wncore_clearance') || '0');
  }
  function isAuthenticated() {
    return localStorage.getItem('wncore_authenticated') === 'true';
  }
  function getVisits() {
    try { return JSON.parse(localStorage.getItem('wncore_page_visits') || '{}'); }
    catch { return {}; }
  }

  // Track page visits for unlock display
  (function recordVisit() {
    const page = location.pathname.split('/').pop().replace('.html','') || 'index';
    const visitMap = {
      'classified': '_visited_classified',
      'transmission-log': '_visited_transmission_log',
      'dead-channel': '_visited_dead_channel',
    };
    if (visitMap[page]) {
      const curr = {};
      curr[visitMap[page]] = true;
      // Merge into awarded so credits panel sees it (non-clearance visits)
      const awarded = getAwarded();
      if (!awarded[visitMap[page]]) {
        awarded[visitMap[page]] = Date.now();
        try { localStorage.setItem('wncore_clearance_awarded', JSON.stringify(awarded)); } catch {}
      }
    }
  })();

  // ── BUILD PANEL ───────────────────────────────────────────────
  function buildPanel() {
    const awarded = getAwarded();
    const level = getClearanceLevel();
    const totalUnlocks = UNLOCKS.length;
    const foundUnlocks = UNLOCKS.filter(u => awarded[u.key] || (u.key === 'wncore_authenticated' && isAuthenticated())).length;

    // Panel HTML
    const panel = document.createElement('div');
    panel.id = 'credits-panel';
    panel.setAttribute('aria-label', 'Credits and unlock tracker');
    panel.innerHTML = `
      <div id="cp-inner">
        <div id="cp-header">
          <span id="cp-title">// WNCORE ARCHIVE</span>
          <button id="cp-close" aria-label="Close">✕</button>
        </div>

        <div id="cp-section-credits">
          <div class="cp-section-label">CREDITS</div>
          ${CREDITS.map(c => `
            <div class="cp-credit-row">
              <span class="cp-credit-role">${c.role}</span>
              <span class="cp-credit-name">${c.name}</span>
            </div>
          `).join('')}
        </div>

        <div id="cp-divider"></div>

        <div id="cp-section-unlocks">
          <div class="cp-section-label">
            DISCOVERIES
            <span class="cp-unlock-count">${foundUnlocks} / ${totalUnlocks}</span>
          </div>
          <div id="cp-progress-bar-wrap">
            <div id="cp-progress-bar" style="width:${Math.round(foundUnlocks/totalUnlocks*100)}%"></div>
          </div>
          <div id="cp-clearance-row">
            CLEARANCE LEVEL: <span id="cp-level-val">${level}</span>
          </div>
          <div id="cp-unlock-list">
            ${UNLOCKS.map(u => {
              const got = awarded[u.key] || (u.key === 'wncore_authenticated' && isAuthenticated());
              return `
                <div class="cp-unlock-row ${got ? 'found' : 'locked'}">
                  <span class="cp-unlock-pip">${got ? '◆' : '◇'}</span>
                  <div class="cp-unlock-text">
                    <span class="cp-unlock-label">${got || !u.secret ? u.label : '[ REDACTED ]'}</span>
                    <span class="cp-unlock-hint">${got ? u.hint : (u.secret ? '???' : 'Not yet discovered.')}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div id="cp-footer">
          // FREQUENCY 88.7 FM — SIGNAL ARCHIVE<br>
          <span id="cp-footer-visits">Pages visited: ${Object.keys(getVisits()).length}</span>
        </div>
      </div>
    `;
    return panel;
  }

  // ── BUILD BUTTON ──────────────────────────────────────────────
  function buildButton() {
    const btn = document.createElement('button');
    btn.id = 'credits-btn';
    btn.setAttribute('aria-label', 'Open credits and unlock tracker');
    btn.innerHTML = `<span>CREDITS</span>`;
    return btn;
  }

  // ── STYLES ────────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    #credits-btn {
      position: fixed;
      bottom: 18px;
      right: 18px;
      z-index: 8900;
      background: transparent;
      border: 1px solid rgba(200,0,0,0.4);
      color: rgba(200,0,0,0.55);
      font-family: 'Space Mono', monospace;
      font-size: 0.38rem;
      letter-spacing: 2px;
      padding: 8px 14px;
      cursor: pointer;
      transition: border-color 0.2s, color 0.2s, background 0.2s;
      min-height: 36px; min-width: 44px;
      -webkit-tap-highlight-color: transparent;
    }
    #credits-btn:hover, #credits-btn:active {
      border-color: #cc0000;
      color: #cc0000;
      background: rgba(200,0,0,0.06);
    }

    /* Nudge up when chat is present */
    body.chat-open #credits-btn { bottom: 80px; }

    #credits-panel {
      position: fixed;
      bottom: 70px;
      right: 18px;
      z-index: 9100;
      width: min(92vw, 380px);
      max-height: 75dvh;
      background: #020000;
      border: 1px solid #2a0000;
      border-top: 2px solid #cc0000;
      box-shadow: 0 0 40px rgba(200,0,0,0.2), inset 0 0 80px rgba(0,0,0,0.8);
      display: none;
      flex-direction: column;
      overflow: hidden;
      font-family: 'Space Mono', monospace;
    }
    #credits-panel.open { display: flex; }

    #cp-inner {
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      flex: 1;
      padding: 0 0 12px;
    }

    #cp-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      background: #080000;
      border-bottom: 1px solid #1a0000;
      position: sticky;
      top: 0;
      z-index: 2;
    }
    #cp-title {
      font-size: 0.42rem;
      color: #cc0000;
      letter-spacing: 3px;
    }
    #cp-close {
      background: transparent;
      border: 1px solid #330000;
      color: #550000;
      font-family: 'Space Mono', monospace;
      font-size: 0.5rem;
      padding: 4px 10px;
      cursor: pointer;
      min-height: 32px;
      min-width: 36px;
      transition: color 0.15s, border-color 0.15s;
      -webkit-tap-highlight-color: transparent;
    }
    #cp-close:hover, #cp-close:active { color: #cc0000; border-color: #cc0000; }

    .cp-section-label {
      font-size: 0.32rem;
      letter-spacing: 3px;
      color: #440000;
      padding: 12px 14px 8px;
      border-bottom: 1px solid #0d0000;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .cp-unlock-count {
      color: #660000;
      font-size: 0.32rem;
    }

    .cp-credit-row {
      display: flex;
      justify-content: space-between;
      padding: 7px 14px;
      border-bottom: 1px solid #080000;
    }
    .cp-credit-role {
      font-size: 0.3rem;
      color: #330000;
      letter-spacing: 1px;
    }
    .cp-credit-name {
      font-size: 0.3rem;
      color: #664444;
      letter-spacing: 1px;
      text-align: right;
    }

    #cp-divider {
      height: 1px;
      background: #1a0000;
      margin: 6px 0;
    }

    #cp-progress-bar-wrap {
      margin: 8px 14px 6px;
      height: 2px;
      background: #0a0000;
      border-radius: 1px;
      overflow: hidden;
    }
    #cp-progress-bar {
      height: 100%;
      background: linear-gradient(90deg, #440000, #cc0000);
      transition: width 0.8s ease;
      min-width: 2px;
    }

    #cp-clearance-row {
      font-size: 0.3rem;
      color: #330000;
      letter-spacing: 2px;
      padding: 4px 14px 10px;
    }
    #cp-level-val { color: #660000; }

    #cp-unlock-list {
      padding: 0 14px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .cp-unlock-row {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      padding: 6px 0;
      border-bottom: 1px solid #060000;
    }
    .cp-unlock-pip {
      font-size: 0.5rem;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .cp-unlock-row.found .cp-unlock-pip { color: #cc0000; }
    .cp-unlock-row.locked .cp-unlock-pip { color: #1a0000; }

    .cp-unlock-text { display: flex; flex-direction: column; gap: 2px; }
    .cp-unlock-label { font-size: 0.32rem; letter-spacing: 1px; }
    .cp-unlock-row.found .cp-unlock-label { color: #884444; }
    .cp-unlock-row.locked .cp-unlock-label { color: #2a0000; }

    .cp-unlock-hint { font-size: 0.28rem; letter-spacing: 0.5px; line-height: 1.5; }
    .cp-unlock-row.found .cp-unlock-hint { color: #553333; }
    .cp-unlock-row.locked .cp-unlock-hint { color: #1a0000; }

    #cp-footer {
      font-size: 0.26rem;
      color: #220000;
      letter-spacing: 1px;
      padding: 10px 14px 4px;
      border-top: 1px solid #0a0000;
      line-height: 2;
      margin-top: 8px;
    }

    /* Mobile: slide up from bottom */
    @media (max-width: 600px) {
      #credits-panel {
        bottom: 0 !important;
        right: 0 !important;
        left: 0 !important;
        width: 100% !important;
        max-height: 72dvh !important;
        border-left: none !important;
        border-right: none !important;
        border-radius: 0 !important;
      }
      #credits-btn {
        bottom: 14px;
        right: 14px;
      }
    }

    /* Theme 2 (pale node / newspaper style) overrides */
    [data-theme="2"] #credits-btn { border-color: rgba(0,0,0,0.3); color: rgba(0,0,0,0.4); }
    [data-theme="2"] #credits-btn:hover { border-color: #000; color: #000; }
    [data-theme="2"] #credits-panel { background: #f4f1eb; border-color: #d0ccc4; border-top-color: #c8001e; }
    [data-theme="2"] #cp-header { background: #ece8e0; border-color: #d0ccc4; }
    [data-theme="2"] #cp-title { color: #c8001e; }
    [data-theme="2"] .cp-section-label { color: #888; }
    [data-theme="2"] .cp-credit-role { color: #999; }
    [data-theme="2"] .cp-credit-name { color: #333; }
    [data-theme="2"] .cp-unlock-row.found .cp-unlock-label { color: #333; }
    [data-theme="2"] .cp-unlock-row.locked .cp-unlock-label { color: #bbb; }
    [data-theme="2"] #cp-progress-bar { background: linear-gradient(90deg, #888, #c8001e); }
    [data-theme="2"] #cp-footer { color: #aaa; border-color: #ddd; }

    /* Theme 3 (archive of enders) */
    [data-theme="3"] #credits-btn { border-color: rgba(200,144,42,0.3); color: rgba(200,144,42,0.4); }
    [data-theme="3"] #credits-btn:hover { border-color: #c8902a; color: #c8902a; }
    [data-theme="3"] #credits-panel { background: #100c08; border-color: #3a2010; border-top-color: #c8902a; }
    [data-theme="3"] #cp-header { background: #1c1410; }
    [data-theme="3"] #cp-title { color: #c8902a; }

    /* Theme 4 (beyonders hub) */
    [data-theme="4"] #credits-btn { border-color: rgba(0,245,255,0.3); color: rgba(0,245,255,0.4); }
    [data-theme="4"] #credits-btn:hover { border-color: #00f5ff; color: #00f5ff; }
    [data-theme="4"] #credits-panel { background: #020408; border-color: #0a2030; border-top-color: #00f5ff; }
    [data-theme="4"] #cp-header { background: #050a10; }
    [data-theme="4"] #cp-title { color: #00f5ff; }
    [data-theme="4"] #cp-progress-bar { background: linear-gradient(90deg, #003040, #00f5ff); }
  `;
  document.head.appendChild(style);

  // ── INJECT INTO DOM ───────────────────────────────────────────
  window.addEventListener('DOMContentLoaded', () => {
    const btn = buildButton();
    const panel = buildPanel();
    document.body.appendChild(btn);
    document.body.appendChild(panel);

    btn.addEventListener('click', () => {
      // Rebuild to reflect any new unlocks since page load
      const freshPanel = buildPanel();
      const inner = freshPanel.querySelector('#cp-inner');
      panel.querySelector('#cp-inner').innerHTML = inner.innerHTML;
      panel.querySelector('#cp-close').addEventListener('click', closePanel);

      panel.classList.toggle('open');
      btn.style.opacity = panel.classList.contains('open') ? '0.4' : '1';
    });

    function closePanel() {
      panel.classList.remove('open');
      btn.style.opacity = '1';
    }

    panel.querySelector('#cp-close').addEventListener('click', closePanel);

    // Close on outside tap (mobile)
    document.addEventListener('click', e => {
      if (panel.classList.contains('open') && !panel.contains(e.target) && e.target !== btn) {
        closePanel();
      }
    });

    // Close on Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && panel.classList.contains('open')) closePanel();
    });
  });

  console.log('[credits-panel] loaded — WNCORE archive credits & unlock tracker ready');
})();
