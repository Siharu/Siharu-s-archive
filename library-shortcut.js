(function libraryShortcut() {
'use strict';
const VISIT_KEY = '_ch_vc';
const SEEN_KEY = '_lib_seen';
const THRESHOLD = 3;
const visits = parseInt(localStorage.getItem(VISIT_KEY) || '0');
if (visits < THRESHOLD) return;

const style = document.createElement('style');
style.textContent = `
#lib-shortcut {
  position: fixed;
  bottom: 28px;
  left: 22px;
  z-index: 8000;
  width: 34px;
  height: 34px;
  cursor: pointer;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  padding: 0;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 0.7s, transform 0.7s;
  text-decoration: none;
}
#lib-shortcut.visible {
  opacity: 1;
  transform: translateY(0);
}
#lib-book {
  width: 28px;
  height: 28px;
  display: block;
  filter: drop-shadow(0 0 4px rgba(200,0,0,0.0));
  transition: filter 0.3s;
}
#lib-shortcut:hover #lib-book {
  filter: drop-shadow(0 0 7px rgba(200,0,0,0.55));
  animation: bookHoverGlitch 0.35s steps(2) infinite;
}
@keyframes bookHoverGlitch {
  0%   { transform: translate(0,0) scaleX(1); }
  25%  { transform: translate(-1px,0) scaleX(0.98); }
  50%  { transform: translate(1px,1px) scaleX(1.01); }
  75%  { transform: translate(0,-1px) scaleX(0.99); }
  100% { transform: translate(0,0) scaleX(1); }
}
@keyframes libIdle {
  0%,94%,100% { opacity: 1; filter: drop-shadow(0 0 3px rgba(180,0,0,0.15)); }
  95%          { opacity: 0.4; filter: drop-shadow(2px 0 0 rgba(200,0,0,0.6)) drop-shadow(-2px 0 0 rgba(0,120,255,0.3)); }
  97%          { opacity: 0.85; filter: drop-shadow(0 0 5px rgba(200,0,0,0.4)); }
}
#lib-book { animation: libIdle 7s ease-in-out infinite; }
#lib-shortcut::after {
  content: 'LIBRARY';
  position: absolute;
  bottom: calc(100% + 6px);
  left: 0;
  background: #040000;
  border: 1px solid #2a0000;
  color: #883333;
  font-family: 'Space Mono','Courier New',monospace;
  font-size: 8px;
  letter-spacing: 0.15em;
  padding: 3px 7px;
  white-space: nowrap;
  border-radius: 1px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s 0.1s;
}
#lib-shortcut:hover::after { opacity: 1; }
@keyframes libFirstReveal {
  0%,100% { opacity: 1; }
  20%,60%  { opacity: 0.1; }
  40%,80%  { opacity: 0.8; }
}
#lib-shortcut.first-reveal #lib-book {
  animation: libIdle 7s ease-in-out infinite, libFirstReveal 1.4s ease-out 1;
}
`;
document.head.appendChild(style);

const btn = document.createElement('a');
btn.id = 'lib-shortcut';
btn.href = 'chapters.html';
btn.title = 'Return to the Archive';
btn.setAttribute('aria-label', 'Library — return to chapters');

// Glitchy closed book SVG
btn.innerHTML = `<svg id="lib-book" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg" fill="none">
  <defs>
    <clipPath id="lbc"><rect x="2" y="2" width="24" height="24" rx="1"/></clipPath>
  </defs>
  <!-- spine -->
  <rect x="2" y="3" width="3.5" height="22" rx="0.5" fill="#1a0000" stroke="#3a0000" stroke-width="0.5"/>
  <!-- cover -->
  <rect x="5" y="3" width="18" height="22" rx="0.5" fill="#0a0000" stroke="#2a0000" stroke-width="0.5"/>
  <!-- page stack edge -->
  <rect x="5.5" y="3.5" width="17" height="21" fill="none" stroke="#1f0000" stroke-width="0.4" stroke-dasharray="0.4 2"/>
  <!-- horizontal lines suggesting pages (barely visible) -->
  <line x1="8" y1="9" x2="20" y2="9" stroke="#150000" stroke-width="0.5"/>
  <line x1="8" y1="13" x2="20" y2="13" stroke="#150000" stroke-width="0.5"/>
  <line x1="8" y1="17" x2="18" y2="17" stroke="#110000" stroke-width="0.4"/>
  <!-- glitch slice: red offset bar -->
  <rect x="5" y="11.5" width="18" height="1.2" fill="rgba(180,0,0,0.12)" clip-path="url(#lbc)"/>
  <!-- clasp hint -->
  <rect x="21.5" y="12.5" width="1.5" height="3" rx="0.3" fill="#1a0000" stroke="#330000" stroke-width="0.3"/>
</svg>`;

document.body.appendChild(btn);

const isFirstReveal = !localStorage.getItem(SEEN_KEY);
if (isFirstReveal) {
  localStorage.setItem(SEEN_KEY, '1');
  setTimeout(() => {
    btn.classList.add('visible', 'first-reveal');
    setTimeout(() => btn.classList.remove('first-reveal'), 1500);
  }, 2200);
} else {
  setTimeout(() => btn.classList.add('visible'), 600);
}
})();
