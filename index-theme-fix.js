// index-theme-fix.js
// Drop this into index.html BEFORE the closing </script> of the THEME ENGINE block
// OR add as a separate <script src="index-theme-fix.js"> near the bottom
//
// WHAT THIS FIXES:
// 1. setTheme() saves to localStorage so stories.html reads the correct theme
// 2. Theme 1 lasts much longer (45s), others rotate back to 1 quickly
// 3. Globe/status button colors update with theme
// 4. Page load reads saved theme from localStorage

(function patchIndexTheme() {
  'use strict';

  // Wait for the main setTheme function to exist, then patch it
  function patchWhenReady() {
    if (typeof window.setTheme === 'function' && typeof window.scheduleNextGlitch === 'function') {
      applyPatches();
    } else {
      setTimeout(patchWhenReady, 50);
    }
  }

  function applyPatches() {

    // ── PATCH: setTheme saves to localStorage ──────────────
    const _origSetTheme = window.setTheme;
    window.setTheme = function(t, fromAuto) {
      // Save to localStorage for cross-page persistence
      localStorage.setItem('wncore_theme', t);
      _origSetTheme.call(this, t, fromAuto);
      updateGlobeColor(t);
    };

    // ── PATCH: scheduleNextGlitch — Theme 1 dominant ──────
    window.scheduleNextGlitch = function() {
      if (window.autoGlitchTimer) clearTimeout(window.autoGlitchTimer);
      // Theme 1: 105s (1m45s), other themes: 20-30s then often return to 1
      const delay = window.currentTheme === 1
        ? 105000
        : (20000 + Math.random() * 10000);
      window.autoGlitchTimer = setTimeout(function() {
        triggerAutoGlitchPatched();
      }, delay);
    };

    // ── PATCH: triggerAutoGlitch — returns to 1 often ─────
    function triggerAutoGlitchPatched() {
      if (window.isGlitching) return;
      window.isGlitching = true;

      let nextTheme;
      const curr = window.currentTheme;
      if (curr === 1) {
        // From theme 1: go to 2, 3, or 4 equally
        nextTheme = [2, 3, 4][Math.floor(Math.random() * 3)];
      } else {
        // From other themes: 65% chance back to 1
        if (Math.random() < 0.65) {
          nextTheme = 1;
        } else {
          nextTheme = curr < 4 ? curr + 1 : 2;
        }
      }

      const body = document.body;
      body.style.filter = 'hue-rotate(30deg) brightness(1.4) contrast(1.2)';
      body.style.transform = `translate(${Math.random() * 6 - 3}px, ${Math.random() * 4 - 2}px)`;
      setTimeout(function() {
        body.style.filter = '';
        body.style.transform = '';
        window.setTheme(nextTheme, true);
        window.isGlitching = false;
        window.scheduleNextGlitch();
      }, 120);
    }

    // ── Read saved theme on load ───────────────────────────
    const saved = parseInt(localStorage.getItem('wncore_theme') || '1');
    if (saved !== window.currentTheme) {
      window.setTheme(saved);
    }
    window.scheduleNextGlitch();
  }

  // ── Globe trigger color update ─────────────────────────────
  function updateGlobeColor(t) {
    const mini = document.querySelector('#globe-trigger .globe-mini');
    const label = document.querySelector('#globe-trigger .globe-label, .globe-label');
    const colors = {
      1: { bg: 'radial-gradient(circle at 30% 30%, #cc0000, #440000)', border: '#660000', label: '#550000', shadow: 'rgba(200,0,0,0.4)' },
      2: { bg: 'radial-gradient(circle at 30% 30%, #c8001e, #7d000f)', border: '#c8001e', label: '#7d000f', shadow: 'rgba(200,0,30,0.4)' },
      3: { bg: 'radial-gradient(circle at 30% 30%, #c8902a, #6b4c2a)', border: '#c8902a', label: '#6b4c2a', shadow: 'rgba(200,144,42,0.4)' },
      4: { bg: 'radial-gradient(circle at 30% 30%, #00f5ff, #0a4050)', border: '#00f5ff', label: '#0a4050', shadow: 'rgba(0,245,255,0.5)' },
    };
    const c = colors[t] || colors[1];
    if (mini) {
      mini.style.background = c.bg;
      mini.style.borderColor = c.border;
      mini.style.boxShadow = `0 0 12px ${c.shadow}`;
    }
    if (label) {
      label.style.color = c.label;
    }
  }

  // Also immediately update globe color on current theme
  document.addEventListener('DOMContentLoaded', function() {
    const saved = parseInt(localStorage.getItem('wncore_theme') || '1');
    updateGlobeColor(saved);
    // Let existing init run, then start patching
    setTimeout(patchWhenReady, 200);
  });

  // Early read of saved theme to avoid flash
  (function earlyApply() {
    const saved = parseInt(localStorage.getItem('wncore_theme') || '1');
    document.documentElement.setAttribute('data-theme', saved);
  })();

})();
