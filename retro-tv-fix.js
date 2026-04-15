// retro-tv-fix.js — Patches the RetroTV open conflict on index.html
// Drop this AFTER retro-tv-admin.js in index.html
// Ensures clicking the TV widget actually opens the player

(function patchRetroTVOpen() {
  'use strict';

  function waitForTV() {
    const tv = document.getElementById('retro-tv');
    if (!tv) { setTimeout(waitForTV, 300); return; }

    // Remove all existing click handlers by cloning
    const fresh = tv.cloneNode(true);
    tv.parentNode.replaceChild(fresh, tv);

    // Reattach single clean handler
    fresh.addEventListener('click', function(e) {
      e.stopPropagation();
      if (typeof window.openRetroTV === 'function') {
        window.openRetroTV();
      }
    });

    // Also wire close button if it exists
    const closeBtn = document.getElementById('tv-close-btn');
    if (closeBtn) {
      const freshClose = closeBtn.cloneNode(true);
      closeBtn.parentNode.replaceChild(freshClose, closeBtn);
      freshClose.addEventListener('click', function(e) {
        e.stopPropagation();
        const player = document.getElementById('retro-tv-player');
        if (player) player.style.display = 'none';
        const iframe = document.getElementById('retv-iframe');
        if (iframe) { iframe.src = ''; }
        // stop static if running
        if (window._retvStaticId) {
          cancelAnimationFrame(window._retvStaticId);
          window._retvStaticId = null;
        }
      });
    }

    console.log('[RetroTV-Fix] Click handler reattached ✓');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', waitForTV);
  } else {
    setTimeout(waitForTV, 200);
  }
})();
