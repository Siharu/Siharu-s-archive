// disclaimer.js — WNCORE Archive Disclaimer System
// Shows a one-time ARG disclaimer on first visit
// Styled to match the red/black terminal aesthetic

(function () {
  'use strict';

  const STORAGE_KEY = 'wncore_disclaimer_v2';
  const DISCLAIMER_SHOWN = localStorage.getItem(STORAGE_KEY);

  // Don't show on admin page
  if (window.location.pathname.includes('admin')) return;

  // Already dismissed — skip
  if (DISCLAIMER_SHOWN === 'accepted') return;

  function injectStyles() {
    if (document.getElementById('disclaimer-style')) return;
    const style = document.createElement('style');
    style.id = 'disclaimer-style';
    style.textContent = `
      #wncore-disclaimer-overlay {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: rgba(0, 0, 0, 0.97);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        font-family: 'Space Mono', monospace;
        backdrop-filter: blur(4px);
        animation: disclaimerFadeIn 0.4s ease;
      }

      @keyframes disclaimerFadeIn {
        from { opacity: 0; }
        to   { opacity: 1; }
      }

      #wncore-disclaimer-box {
        width: min(500px, 96vw);
        background: #020000;
        border: 1px solid rgba(200, 0, 0, 0.5);
        border-top: 3px solid #cc0000;
        position: relative;
        overflow: hidden;
        box-shadow:
          0 0 60px rgba(200, 0, 0, 0.15),
          inset 0 0 40px rgba(100, 0, 0, 0.05);
      }

      /* Scanlines */
      #wncore-disclaimer-box::before {
        content: '';
        position: absolute;
        inset: 0;
        background: repeating-linear-gradient(
          0deg,
          transparent,
          transparent 3px,
          rgba(255, 0, 0, 0.012) 3px,
          rgba(255, 0, 0, 0.012) 4px
        );
        pointer-events: none;
        z-index: 0;
      }

      /* Top gradient bar */
      .disc-topbar {
        height: 2px;
        background: linear-gradient(90deg, #220000, #cc0000, #ff4400, #cc0000, #220000);
        flex-shrink: 0;
      }

      .disc-header {
        padding: 18px 22px 14px;
        border-bottom: 1px solid rgba(150, 0, 0, 0.2);
        position: relative;
        z-index: 1;
      }

      .disc-sigil {
        font-size: 0.55rem;
        color: #cc0000;
        letter-spacing: 3px;
        text-transform: uppercase;
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 4px;
      }

      .disc-sigil-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #cc0000;
        box-shadow: 0 0 6px #cc0000;
        animation: discPulse 2s ease-in-out infinite;
        flex-shrink: 0;
      }

      @keyframes discPulse {
        0%, 100% { opacity: 1; box-shadow: 0 0 6px #cc0000; }
        50%       { opacity: 0.4; box-shadow: 0 0 2px #cc0000; }
      }

      .disc-subtitle {
        font-size: 0.34rem;
        color: rgba(100, 40, 40, 0.8);
        letter-spacing: 2px;
        margin-top: 2px;
      }

      .disc-body {
        padding: 18px 22px;
        position: relative;
        z-index: 1;
      }

      .disc-warning-strip {
        background: rgba(150, 0, 0, 0.08);
        border: 1px solid rgba(150, 0, 0, 0.25);
        border-left: 3px solid #cc0000;
        padding: 10px 14px;
        margin-bottom: 16px;
        font-size: 0.42rem;
        color: #cc4444;
        letter-spacing: 0.5px;
        line-height: 1.7;
      }

      .disc-text {
        font-size: 0.4rem;
        color: rgba(180, 130, 130, 0.85);
        line-height: 1.85;
        letter-spacing: 0.3px;
        margin-bottom: 14px;
      }

      .disc-text strong {
        color: #cc0000;
        font-weight: normal;
      }

      .disc-separator {
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(100, 0, 0, 0.4), transparent);
        margin: 14px 0;
      }

      .disc-meta {
        font-size: 0.34rem;
        color: rgba(80, 30, 30, 0.7);
        letter-spacing: 1px;
        line-height: 1.7;
      }

      .disc-footer {
        padding: 14px 22px 18px;
        border-top: 1px solid rgba(100, 0, 0, 0.2);
        display: flex;
        gap: 10px;
        align-items: center;
        position: relative;
        z-index: 1;
        background: rgba(5, 0, 0, 0.4);
      }

      .disc-accept-btn {
        flex: 1;
        padding: 11px 16px;
        background: linear-gradient(135deg, rgba(100, 0, 0, 0.8), rgba(60, 0, 0, 0.9));
        border: 1px solid rgba(200, 0, 0, 0.5);
        color: #ff3333;
        font-family: 'Space Mono', monospace;
        font-size: 0.42rem;
        letter-spacing: 2px;
        cursor: pointer;
        text-transform: uppercase;
        transition: all 0.15s;
        box-shadow: 0 0 10px rgba(150, 0, 0, 0.2);
      }

      .disc-accept-btn:hover {
        background: linear-gradient(135deg, rgba(180, 0, 0, 0.9), rgba(120, 0, 0, 0.9));
        box-shadow: 0 0 20px rgba(200, 0, 0, 0.4);
        color: #fff;
      }

      .disc-accept-btn:active {
        transform: scale(0.97);
      }

      .disc-dismiss-btn {
        padding: 11px 14px;
        background: transparent;
        border: 1px solid rgba(70, 0, 0, 0.4);
        color: rgba(100, 40, 40, 0.7);
        font-family: 'Space Mono', monospace;
        font-size: 0.36rem;
        letter-spacing: 1px;
        cursor: pointer;
        transition: all 0.15s;
      }

      .disc-dismiss-btn:hover {
        border-color: rgba(150, 0, 0, 0.5);
        color: rgba(180, 80, 80, 0.9);
      }

      /* Corner decorations */
      .disc-corner {
        position: absolute;
        width: 8px;
        height: 8px;
        z-index: 2;
      }
      .disc-corner.tl { top: 5px; left: 5px; border-top: 1px solid rgba(150,0,0,0.4); border-left: 1px solid rgba(150,0,0,0.4); }
      .disc-corner.tr { top: 5px; right: 5px; border-top: 1px solid rgba(150,0,0,0.4); border-right: 1px solid rgba(150,0,0,0.4); }
      .disc-corner.bl { bottom: 5px; left: 5px; border-bottom: 1px solid rgba(150,0,0,0.4); border-left: 1px solid rgba(150,0,0,0.4); }
      .disc-corner.br { bottom: 5px; right: 5px; border-bottom: 1px solid rgba(150,0,0,0.4); border-right: 1px solid rgba(150,0,0,0.4); }

      /* Fade out animation */
      #wncore-disclaimer-overlay.disc-exiting {
        animation: disclaimerFadeOut 0.35s ease forwards;
      }

      @keyframes disclaimerFadeOut {
        from { opacity: 1; }
        to   { opacity: 0; pointer-events: none; }
      }

      /* Mobile */
      @media (max-width: 480px) {
        #wncore-disclaimer-box {
          margin: 8px;
        }
        .disc-header { padding: 14px 16px 10px; }
        .disc-body   { padding: 14px 16px; }
        .disc-footer { padding: 12px 16px 14px; flex-direction: column; }
        .disc-accept-btn { width: 100%; }
        .disc-dismiss-btn { width: 100%; text-align: center; }
        .disc-text { font-size: 0.38rem; }
        .disc-warning-strip { font-size: 0.38rem; }
      }
    `;
    document.head.appendChild(style);
  }

  function buildDisclaimer() {
    const overlay = document.createElement('div');
    overlay.id = 'wncore-disclaimer-overlay';

    overlay.innerHTML = `
      <div id="wncore-disclaimer-box">
        <div class="disc-corner tl"></div>
        <div class="disc-corner tr"></div>
        <div class="disc-corner bl"></div>
        <div class="disc-corner br"></div>

        <div class="disc-topbar"></div>

        <div class="disc-header">
          <div class="disc-sigil">
            <div class="disc-sigil-dot"></div>
            WNCORE ARCHIVE — INCOMING TRANSMISSION
          </div>
          <div class="disc-subtitle">// SURVIVOR BROADCAST NETWORK — SECURE CHANNEL ACTIVE</div>
        </div>

        <div class="disc-body">
          <div class="disc-warning-strip">
            ⚠ ARCHIVE DISCLAIMER — READ BEFORE PROCEEDING
          </div>

          <div class="disc-text">
            This website is <strong> currently being used as the last known remaining Global Survivors Network</strong> as Vercel is the last active hosting service as of 3rd Oct,2032.
            <strong> WNCORE is </strong>. Fbjqxv lv fdoolqj brx. [CRITICAL_ERROR_LOG_2032]: 
            0xAF42 88%1_!kZ9*vR#5mP(2nL^7sX$3qB&9tW<y1C>b0Z|u7I[k4O]m2P{n9R}q3S(f8H)g5J_x1K=z4M?v6N!w2B&y0T^x7U*p5L$m3Q+n8R-q4S/v9W.y1C44A90901_CYG_NULL.
          </div>

          <div class="disc-text">
            The survivors who are active in this network will try their best to help you to survive and overcome this situation. 
            <strong>They are people whom you can trust and should trust.</strong> The WNCORE network trying their best to help you
          </div>

          <div class="disc-separator"></div>

          <div class="disc-text">
            This site contains <strong>news and informations</strong> about survival info, existential
            threat, and latest Ghuul location and old world news.
          </div>

          <div class="disc-meta">
            // Created by @WNCORENETWORK-2016 · MANAGED BY SIHARU437,LARS33,YUKI021 · WNCORE Archive <br>
            // All original content — all rights reserved
          </div>
        </div>

        <div class="disc-footer">
          <button class="disc-accept-btn" id="disc-accept-btn">
            ▶ ENTER THE ARCHIVE
          </button>
          <button class="disc-dismiss-btn" id="disc-dismiss-btn">
            ← LEAVE
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Event listeners
    document.getElementById('disc-accept-btn').addEventListener('click', acceptDisclaimer);
    document.getElementById('disc-dismiss-btn').addEventListener('click', leaveDisclaimer);

    // Close on overlay click (outside box)
    overlay.addEventListener('click', e => {
      if (e.target === overlay) acceptDisclaimer();
    });

    // Keyboard support
    document.addEventListener('keydown', handleDisclaimerKey);
  }

  function acceptDisclaimer() {
    localStorage.setItem(STORAGE_KEY, 'accepted');
    dismissOverlay();
  }

  function leaveDisclaimer() {
    // Redirect to a safe page (or just hide)
    window.location.href = 'https://www.google.com';
  }

  function dismissOverlay() {
    const overlay = document.getElementById('wncore-disclaimer-overlay');
    if (!overlay) return;

    overlay.classList.add('disc-exiting');
    document.removeEventListener('keydown', handleDisclaimerKey);

    setTimeout(() => {
      overlay.remove();
      const style = document.getElementById('disclaimer-style');
      if (style) style.remove();
    }, 350);
  }

  function handleDisclaimerKey(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      acceptDisclaimer();
    }
    if (e.key === 'Escape') {
      leaveDisclaimer();
    }
  }

  // ── INIT ────────────────────────────────────────────────────────────────────
  function init() {
    injectStyles();
    buildDisclaimer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // DOM already ready (script loaded async)
    // Small delay so the page renders first
    setTimeout(init, 100);
  }

})();
