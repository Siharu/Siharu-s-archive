// transitions.js — Unified zero-flash GPU curtain transitions & smooth scrolling across all SIHARU pages
(function () {
  if (window.__siharuTransitionsInit) return;
  window.__siharuTransitionsInit = true;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Create curtain element for seamless navigation between HTML pages
  const curtain = document.createElement('div');
  curtain.id = '_siharu_nav_curtain';
  curtain.setAttribute('aria-hidden', 'true');
  curtain.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:99999',
    'background:#070709',
    'transform:scaleY(0)',
    'transform-origin:bottom center',
    'transition:transform 0.42s cubic-bezier(0.76, 0, 0.24, 1)',
    'pointer-events:none',
    'will-change:transform',
  ].join(';');

  function mountCurtain() {
    if (!document.body.contains(curtain)) {
      document.body.appendChild(curtain);
    }
    // If arriving from an internal curtain transition, reveal smoothly from top
    if (sessionStorage.getItem('siharu_curtain_nav') === '1' && !prefersReduced) {
      sessionStorage.removeItem('siharu_curtain_nav');
      curtain.style.transition = 'none';
      curtain.style.transformOrigin = 'top center';
      curtain.style.transform = 'scaleY(1)';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          curtain.style.transition = 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)';
          curtain.style.transform = 'scaleY(0)';
        });
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountCurtain);
  } else {
    mountCurtain();
  }

  // Intercept internal page navigations for zero-flash curtain wipe
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button === 1) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;

    const href = a.getAttribute('href');
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('javascript:')
    ) {
      return;
    }

    if (prefersReduced) return;

    e.preventDefault();
    sessionStorage.setItem('siharu_curtain_nav', '1');
    curtain.style.pointerEvents = 'all';
    curtain.style.transformOrigin = 'bottom center';
    curtain.style.transition = 'transform 0.42s cubic-bezier(0.76, 0, 0.24, 1)';
    curtain.style.transform = 'scaleY(1)';

    setTimeout(() => {
      window.location.href = href;
    }, 390);
  });

  // Reset curtain if restored from bfcache
  window.addEventListener('pageshow', (evt) => {
    if (evt.persisted) {
      curtain.style.transform = 'scaleY(0)';
      curtain.style.pointerEvents = 'none';
    }
  });

  // Enable Lenis smooth scroll automatically on minimal standalone pages only
  if (!window.__siharuStudioEngine && !prefersReduced) {
    document.addEventListener('DOMContentLoaded', async () => {
      if (window.__siharuStudioEngine) return;
      try {
        const mod = await import('/vendor/lenis/lenis.mjs');
        const Lenis = mod.default;
        const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
        function raf(time) {
          lenis.raf(time);
          requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
      } catch (_err) {
        // Native scroll fallback
      }
    });
  }
})();
