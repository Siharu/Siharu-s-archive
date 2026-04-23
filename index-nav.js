(function indexNav() {
'use strict';
const NAV_ITEMS = [
{ label: 'CLASSIFIED', href: 'classified.html', title: 'Classified files archive' },
{ label: 'BLACK RAIN', href: 'blackrain.html', title: 'Black Rain incident logs' },
{ label: 'DEAD CHANNEL', href: 'dead-channel.html', title: 'Dead channel transmission' },
{ label: 'SIGNAL CHRONICLE', href: 'newspaper.html', title: 'The Signal Chronicle' },
];
const style = document.createElement('style');
style.textContent = `
#idx-nav {
display: flex;
align-items: center;
gap: 0;
margin-left: auto;
flex-shrink: 0;
}
.idx-nav-link {
font-family: 'Space Mono', 'Courier New', monospace;
font-size: 9px;
letter-spacing: 0.16em;
text-transform: uppercase;
color: #440000;
text-decoration: none;
padding: 5px 10px;
border-left: 1px solid #1a0000;
white-space: nowrap;
transition: color 0.15s, background 0.15s;
position: relative;
line-height: 1;
}
.idx-nav-link:first-child { border-left: none; }
.idx-nav-link:hover {
color: var(--red, #ff0000);
background: rgba(200, 0, 0, 0.06);
}
.idx-nav-link.idx-nav-active {
color: var(--red, #cc0000);
background: rgba(200, 0, 0, 0.04);
}
.idx-nav-link[data-pulse]::after {
content: '';
position: absolute;
top: 4px; right: 4px;
width: 4px; height: 4px;
border-radius: 50%;
background: var(--red, #cc0000);
animation: idxNavPulse 1.8s ease-in-out infinite;
}
@keyframes idxNavPulse {
0%,100% { opacity: 0.8; transform: scale(1); }
50% { opacity: 0.2; transform: scale(0.5); }
}
#idx-nav-sep {
width: 1px;
height: 14px;
background: #1a0000;
margin: 0 4px 0 10px;
flex-shrink: 0;
opacity: 0.5;
}
@media (max-width: 640px) {
.idx-nav-link { font-size: 8px; padding: 5px 7px; letter-spacing: 0.1em; }
.idx-nav-link[data-short]::before {
content: attr(data-short);
}
.idx-nav-link[data-short] .idx-nav-label { display: none; }
}
@media (max-width: 440px) {
.idx-nav-link { padding: 5px 6px; }
#idx-nav-sep { margin: 0 2px 0 6px; }
}
`;
document.head.appendChild(style);
function inject() {
const hc = document.querySelector('.header-container');
if (!hc || document.getElementById('idx-nav')) return;
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
const sep = document.createElement('div');
sep.id = 'idx-nav-sep';
hc.appendChild(sep);
const nav = document.createElement('nav');
nav.id = 'idx-nav';
nav.setAttribute('aria-label', 'Quick navigation');
NAV_ITEMS.forEach(item => {
const a = document.createElement('a');
a.className = 'idx-nav-link';
a.href = item.href;
a.title = item.title;
a.setAttribute('aria-label', item.title);
if (currentPage === item.href || window.location.href.includes(item.href)) {
a.classList.add('idx-nav-active');
}
const labelEl = document.createElement('span');
labelEl.className = 'idx-nav-label';
labelEl.textContent = item.label;
a.appendChild(labelEl);
nav.appendChild(a);
});
hc.appendChild(nav);
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', inject);
} else {
inject();
}
})();