// mobile-signal-fix.js
// Makes the RNG credentials visible on mobile via tap, since hover doesn't work on touch

(function mobilizeHiddenSignal() {
  'use strict';

  function init() {
    const signal = document.getElementById('hidden-signal');
    if (!signal) return;

    // On mobile (touch devices), show on tap with auto-hide
    let signalVisible = false;
    let hideTimer = null;

    // Create a tiny invisible tap zone at bottom-right for mobile
    const tapZone = document.createElement('div');
    tapZone.id = '_mobile_signal_tap';
    tapZone.style.cssText = `
      position: fixed;
      bottom: 0;
      right: 0;
      width: 44px;
      height: 44px;
      z-index: 9990;
      background: transparent;
      -webkit-tap-highlight-color: transparent;
      display: none;
    `;
    document.body.appendChild(tapZone);

    // Detect touch device
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

    if (isTouch) {
      tapZone.style.display = 'block';

      // Override the CSS to allow mobile display
      const mobileStyle = document.createElement('style');
      mobileStyle.textContent = `
        #hidden-signal {
          pointer-events: auto !important;
        }
        #hidden-signal.mobile-visible {
          opacity: 1 !important;
          background: rgba(0,0,0,0.85);
          padding: 8px 10px;
          border: 1px solid rgba(200,0,0,0.5);
          border-radius: 2px;
        }
      `;
      document.head.appendChild(mobileStyle);

      tapZone.addEventListener('touchend', function(e) {
        e.preventDefault();
        if (signalVisible) return;

        signalVisible = true;
        signal.classList.add('mobile-visible');
        signal.style.opacity = '1';
        signal.style.display = 'flex';
        signal.style.flexDirection = 'column';
        signal.style.alignItems = 'flex-end';
        signal.style.gap = '4px';
        signal.style.right = '18px';
        signal.style.bottom = '18px';
        signal.style.position = 'fixed';
        signal.style.zIndex = '9991';

        // Auto-hide after 6 seconds
        hideTimer = setTimeout(function() {
          signal.classList.remove('mobile-visible');
          signal.style.opacity = '0';
          signalVisible = false;
        }, 6000);
      });

      // Triple-tap anywhere to reveal (ARG mechanic for mobile)
      let tapCount = 0;
      let tapResetTimer = null;
      document.addEventListener('touchend', function(e) {
        // Ignore taps on interactive elements
        if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A' || e.target.tagName === 'INPUT') return;
        tapCount++;
        clearTimeout(tapResetTimer);
        tapResetTimer = setTimeout(() => { tapCount = 0; }, 600);

        if (tapCount === 5) {
          tapCount = 0;
          if (signalVisible) return;
          signalVisible = true;
          signal.classList.add('mobile-visible');
          signal.style.opacity = '1';
          clearTimeout(hideTimer);
          hideTimer = setTimeout(function() {
            signal.classList.remove('mobile-visible');
            signal.style.opacity = '0';
            signalVisible = false;
          }, 8000);
        }
      });

      console.log('[MobileSignal] Touch tap zone active — tap bottom-right corner or 5-tap to reveal');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
