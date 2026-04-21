// transitions.js — IDEA 6: Smooth page fade transitions
(function() {
  const overlay = document.createElement('div');
  overlay.id = '_page_fade';
  overlay.style.cssText = `
    position:fixed;inset:0;background:#000;z-index:99999;
    opacity:0;pointer-events:none;transition:opacity 0.2s ease;
  `;
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(overlay));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto') || href.startsWith('javascript')) return;
    e.preventDefault();
    overlay.style.opacity = '1';
    overlay.style.pointerEvents = 'all';
    setTimeout(() => { window.location.href = href; }, 220);
  });
})();
