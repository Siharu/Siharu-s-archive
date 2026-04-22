// library-shortcut.js
// Injects a glowing RGB "LIBRARY" button in the bottom-left corner
// after the user has visited chapters.html 3+ times.
// Add <script src="library-shortcut.js" defer></script> to index.html (or any page).

(function libraryShortcut() {
  'use strict';

  const VISIT_KEY  = '_ch_vc';      // written by chapters.html on each visit
  const SEEN_KEY   = '_lib_seen';   // whether button has been revealed before
  const THRESHOLD  = 3;             // visits before button appears

  const visits = parseInt(localStorage.getItem(VISIT_KEY) || '0');
  if (visits < THRESHOLD) return;   // not yet earned

  // ── CSS ──────────────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
  #lib-shortcut {
    position: fixed;
    bottom: 28px;
    left: 22px;
    z-index: 8000;
    font-family: 'Space Mono', 'Courier New', monospace;
    font-size: 10px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #fff;
    background: #040000;
    border: 1px solid transparent;
    padding: 7px 13px;
    cursor: pointer;
    user-select: none;
    border-radius: 2px;
    text-decoration: none;
    display: flex;
    align-items: center;
    gap: 6px;
    opacity: 0;
    transform: translateY(6px);
    transition: opacity 0.7s, transform 0.7s, background 0.2s;
    animation: libRgbBorder 3s linear infinite;
    box-shadow: 0 0 0 1px rgba(255,0,0,0.0);
  }
  #lib-shortcut.visible {
    opacity: 1;
    transform: translateY(0);
  }
  #lib-shortcut:hover {
    background: rgba(20, 0, 0, 0.95);
  }
  #lib-shortcut:hover #lib-icon {
    animation: libIconPulse 0.4s ease-in-out infinite alternate;
  }
  /* RGB border via hue-rotation on a pseudo overlay */
  @keyframes libRgbBorder {
    0%   { border-color: rgba(255, 30,  30,  0.75); box-shadow: 0 0 7px 1px rgba(255,30,30,.18); }
    16%  { border-color: rgba(255,160,  0,  0.75); box-shadow: 0 0 7px 1px rgba(255,160,0,.18); }
    33%  { border-color: rgba( 80,255, 80,  0.75); box-shadow: 0 0 7px 1px rgba(80,255,80,.18); }
    50%  { border-color: rgba( 30,200,255,  0.75); box-shadow: 0 0 7px 1px rgba(30,200,255,.18); }
    66%  { border-color: rgba(140, 60,255,  0.75); box-shadow: 0 0 7px 1px rgba(140,60,255,.18); }
    83%  { border-color: rgba(255, 30,160,  0.75); box-shadow: 0 0 7px 1px rgba(255,30,160,.18); }
    100% { border-color: rgba(255, 30,  30,  0.75); box-shadow: 0 0 7px 1px rgba(255,30,30,.18); }
  }
  @keyframes libIconPulse {
    from { transform: scale(1);   opacity: 0.8; }
    to   { transform: scale(1.2); opacity: 1;   }
  }
  /* First-time reveal flash */
  @keyframes libFirstReveal {
    0%,100% { opacity: 1; }
    20%,60% { opacity: 0.2; }
    40%,80% { opacity: 0.8; }
  }
  #lib-shortcut.first-reveal {
    animation: libRgbBorder 3s linear infinite, libFirstReveal 1.4s ease-out 1;
  }
  /* Tooltip */
  #lib-shortcut::after {
    content: 'You\\'ve been here before.';
    position: absolute;
    bottom: calc(100% + 8px);
    left: 0;
    background: #0a0000;
    border: 1px solid #330000;
    color: #aa3333;
    font-size: 9px;
    letter-spacing: 0.1em;
    padding: 4px 8px;
    white-space: nowrap;
    border-radius: 1px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s 0.15s;
  }
  #lib-shortcut:hover::after { opacity: 1; }
  `;
  document.head.appendChild(style);

  // ── ELEMENT ──────────────────────────────────────────────────────
  const btn = document.createElement('a');
  btn.id   = 'lib-shortcut';
  btn.href = 'chapters.html';
  btn.title = 'Return to the Archive';
  btn.setAttribute('aria-label', 'Library — return to chapters');

  const icon = document.createElement('span');
  icon.id = 'lib-icon';
  icon.textContent = '⬛'; // replaced below with SVG-like book glyph
  icon.style.cssText = 'font-size:11px;line-height:1;display:inline-block;';
  icon.textContent = '📖';

  const label = document.createElement('span');
  label.textContent = 'LIBRARY';

  btn.appendChild(icon);
  btn.appendChild(label);
  document.body.appendChild(btn);

  // ── REVEAL ───────────────────────────────────────────────────────
  const isFirstReveal = !localStorage.getItem(SEEN_KEY);
  if (isFirstReveal) {
    localStorage.setItem(SEEN_KEY, '1');
    // Delay first reveal so page finishes loading
    setTimeout(() => {
      btn.classList.add('visible', 'first-reveal');
      // Remove first-reveal class after animation so RGB loop continues cleanly
      setTimeout(() => btn.classList.remove('first-reveal'), 1500);
    }, 2200);
  } else {
    // Returning visitor — just fade in quietly
    setTimeout(() => btn.classList.add('visible'), 600);
  }

})();
