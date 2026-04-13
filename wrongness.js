// wrongness.js — WNCORE Psychological Dissonance Engine v1
// Subtle wrongness that makes users distrust what they saw
// Works WITHOUT modifying existing code — pure overlay/patch system
// Implements: text mutation, memory drift, visual wrongness, console layer, time-based behavior

(function WrongnessEngine() {
  'use strict';

  // ── STATE ─────────────────────────────────────────────────
  const W = {
    visitCount: parseInt(localStorage.getItem('_w_vc') || '0') + 1,
    sessionStart: Date.now(),
    hour: new Date().getHours(),
    driftLevel: 0, // 0-3
    seen: JSON.parse(localStorage.getItem('_w_seen') || '{}'),
    mutations: [],
  };

  localStorage.setItem('_w_vc', W.visitCount);

  // Drift level based on visit count + time of day
  W.driftLevel = W.visitCount >= 10 ? 3
    : W.visitCount >= 5 ? 2
    : W.visitCount >= 2 ? 1 : 0;

  // Night amplifier (22:00 - 04:00)
  const isNight = W.hour >= 22 || W.hour <= 4;
  const isLateNight = W.hour >= 0 && W.hour <= 3;
  if (isNight && W.driftLevel < 3) W.driftLevel = Math.min(W.driftLevel + 1, 3);

  const rand = (min, max) => Math.random() * (max - min) + min;
  const coin = (p = 0.5) => Math.random() < p;

  // ── 1. CONSOLE LAYER ─────────────────────────────────────
  function initConsole() {
    const LOW = [
      '%c// signal lost', 'color: #330000; font-family: monospace',
      '%c// still here', 'color: #220000; font-family: monospace',
      '%c// you are on node 09', 'color: #440000; font-family: monospace',
    ];
    const MID = [
      '%cwhy are you here', 'color: #660000; font-family: monospace; font-size: 11px',
      '%c0.315126', 'color: #880000; font-family: monospace; font-size: 13px',
      '%cmarch 31st', 'color: #770000; font-family: monospace',
    ];
    const RARE = [
      '%cyou saw it too, right?', 'color: #cc0000; font-family: monospace; font-size: 14px',
      '%cnine of them', 'color: #ff0000; font-family: monospace; font-size: 16px',
      '%cthe blank zone. ask yourself what happened.', 'color: #aa0000; font-family: monospace',
    ];

    // Immediate low-drift log
    setTimeout(() => {
      if (W.driftLevel >= 0) console.log(...LOW.slice(0, 2));
    }, rand(2000, 6000));

    // Mid-drift logs
    if (W.driftLevel >= 1) {
      setTimeout(() => {
        const m = MID.slice(coin() ? 0 : 2, coin() ? 2 : 4);
        if (m.length >= 2) console.log(m[0], m[1]);
      }, rand(10000, 45000));
    }

    // Rare console events
    if (W.driftLevel >= 2 && coin(0.3)) {
      setTimeout(() => {
        const r = RARE[Math.floor(Math.random() * RARE.length)];
        console.log(r, RARE[RARE.indexOf(r) + 1] || 'color: #ff0000; font-family: monospace');
      }, rand(30000, 120000));
    }

    // Late night special
    if (isLateNight && coin(0.4)) {
      setTimeout(() => {
        console.log('%cS I H A R U', 'color: #ff0000; font-family: monospace; font-size: 20px; letter-spacing: 8px');
      }, rand(5000, 20000));
    }
  }

  // ── 2. TEXT MUTATION ─────────────────────────────────────
  const TEXT_SWAPS = {
    'Explore': ['Browse', 'Search', 'Navigate', 'Explore'],
    'Enter Archives': ['Enter Archives', 'Open Archives', 'Enter Archives', 'Access Records'],
    'Archives': ['Records', 'Archives', 'Documents', 'Records'],
    'Contact': ['Reach', 'Contact', 'Connect', 'Reach'],
    'Projects': ['Work', 'Projects', 'Archive', 'Records'],
    'Welcome': ['Welcome', 'Welcome back', 'Hello again', 'Welcome'],
  };

  const MEMORY_DRIFT_TEXT = [
    null, // drift 0: no change
    'Welcome back',
    'You\'ve been here before.',
    'You\'ve been here. Many times.',
  ];

  function mutateText() {
    // Memory drift on welcome/hero text
    const heroText = document.getElementById('welcome-text');
    if (heroText && W.visitCount > 1 && W.driftLevel >= 1) {
      const driftMsg = MEMORY_DRIFT_TEXT[Math.min(W.driftLevel, 3)];
      if (driftMsg && coin(0.6)) {
        setTimeout(() => {
          if (heroText.textContent.includes('TRANSMISSION') || heroText.textContent.includes('Welcome')) {
            heroText.dataset._original = heroText.textContent;
            heroText.textContent = driftMsg;
          }
        }, rand(3000, 8000));
      }
    }

    // Random synonym swaps (≤5% of text)
    if (W.driftLevel >= 1 && coin(0.4)) {
      setTimeout(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let mutated = 0;
        const maxMutations = 2;
        while (walker.nextNode() && mutated < maxMutations) {
          const node = walker.currentNode;
          if (node.parentElement && ['SCRIPT','STYLE','CANVAS'].includes(node.parentElement.tagName)) continue;
          const original = node.textContent;
          for (const [key, variants] of Object.entries(TEXT_SWAPS)) {
            if (original.includes(key) && coin(0.3)) {
              const replacement = variants[Math.floor(Math.random() * variants.length)];
              if (replacement !== key) {
                node.textContent = original.replace(key, replacement);
                mutated++;
                break;
              }
            }
          }
        }
      }, rand(1000, 4000));
    }
  }

  // ── 3. SIHARU INJECTION ───────────────────────────────────
  function injectSiharu() {
    if (W.driftLevel < 1) return;
    const frequency = W.driftLevel === 1 ? 0.08 : W.driftLevel === 2 ? 0.15 : 0.25;
    if (!coin(frequency)) return;

    const forms = ['SIHARU', 'siharu', 'si ha ru', 'S I H A R U', 'siharu_'];
    const chosen = forms[Math.floor(Math.random() * forms.length)];

    // Inject as a tiny, barely visible text element
    setTimeout(() => {
      const el = document.createElement('span');
      el.textContent = chosen;
      el.style.cssText = `
        position: fixed;
        font-family: 'Space Mono', monospace;
        font-size: ${W.driftLevel >= 3 ? '11' : '8'}px;
        color: rgba(${W.driftLevel >= 3 ? '200,0,0' : '100,0,0'}, ${rand(0.06, 0.18).toFixed(2)});
        letter-spacing: ${W.driftLevel}px;
        pointer-events: none;
        z-index: ${W.driftLevel >= 2 ? '9990' : '1'};
        user-select: none;
      `;

      // Random position
      const pos = Math.floor(Math.random() * 4);
      const positions = [
        { top: rand(15, 35) + '%', left: rand(5, 20) + '%' },
        { bottom: rand(5, 20) + '%', right: rand(5, 20) + '%' },
        { top: rand(60, 85) + '%', left: rand(30, 60) + '%' },
        { top: rand(40, 60) + '%', right: rand(5, 15) + '%' },
      ];
      Object.assign(el.style, positions[pos]);

      document.body.appendChild(el);

      // Flash briefly then remove
      const duration = W.driftLevel >= 3 ? rand(3000, 8000) : rand(80, 200);
      setTimeout(() => el.remove(), duration);
    }, rand(5000, 30000));
  }

  // ── 4. VISUAL WRONGNESS ───────────────────────────────────
  function initVisualWrongness() {
    if (W.driftLevel < 1) return;

    // 4.1 Micro shift — random element moves 1-3px on hover/idle
    if (W.driftLevel >= 1) {
      setInterval(() => {
        if (!coin(0.15)) return;
        const candidates = Array.from(document.querySelectorAll(
          '.archive-card, .ac-card, .btn-access, .logo-siharu, .ticker-item'
        ));
        if (!candidates.length) return;
        const el = candidates[Math.floor(Math.random() * candidates.length)];
        const dx = (Math.random() * 3 - 1.5).toFixed(1);
        const dy = (Math.random() * 3 - 1.5).toFixed(1);
        el.style.transform = `translate(${dx}px, ${dy}px)`;
        setTimeout(() => { el.style.transform = ''; }, rand(80, 250));
      }, 8000);
    }

    // 4.2 Flicker element — hidden text flashes briefly
    if (W.driftLevel >= 2 && coin(0.4)) {
      setTimeout(() => {
        const flicker = document.createElement('div');
        flicker.textContent = ['nine', '0.315126', 'the sky', 'blank zone', 'march 31'][Math.floor(Math.random() * 5)];
        flicker.style.cssText = `
          position: fixed;
          top: ${rand(20, 80)}%;
          left: ${rand(10, 70)}%;
          font-family: 'Space Mono', monospace;
          font-size: 14px;
          color: rgba(200,0,0,0.85);
          pointer-events: none;
          z-index: 9995;
          letter-spacing: 3px;
          text-transform: uppercase;
        `;
        document.body.appendChild(flicker);
        setTimeout(() => flicker.remove(), rand(50, 150));
      }, rand(15000, 60000));
    }

    // 4.3 Opacity dip — element briefly drops opacity
    if (W.driftLevel >= 1) {
      setInterval(() => {
        if (!coin(0.1)) return;
        const logos = document.querySelectorAll('.logo-siharu, .ticker-inner');
        if (!logos.length) return;
        const el = logos[Math.floor(Math.random() * logos.length)];
        el.style.opacity = '0.94';
        setTimeout(() => { el.style.opacity = ''; }, rand(60, 180));
      }, 12000);
    }

    // 4.4 Delayed section load effect (visual only)
    if (W.driftLevel >= 2 && coin(0.3)) {
      setTimeout(() => {
        const sections = document.querySelectorAll('.archive-card, .ac-card');
        if (sections.length < 2) return;
        const target = sections[Math.floor(Math.random() * sections.length)];
        target.style.opacity = '0';
        setTimeout(() => {
          target.style.transition = 'opacity 0.4s';
          target.style.opacity = '1';
          setTimeout(() => { target.style.transition = ''; }, 500);
        }, rand(200, 800));
      }, rand(1000, 3000));
    }
  }

  // ── 5. NAVIGATION WRONGNESS ───────────────────────────────
  function initNavWrongness() {
    if (W.driftLevel < 1) return;

    // 5.1 False "already visited" indicator
    if (W.driftLevel >= 2 && coin(0.25)) {
      setTimeout(() => {
        document.querySelectorAll('.archive-card, .ac-card').forEach(card => {
          if (coin(0.3)) {
            const badge = document.createElement('span');
            badge.textContent = 'visited';
            badge.style.cssText = `
              position: absolute;
              top: 6px;
              right: 8px;
              font-family: 'Space Mono', monospace;
              font-size: 8px;
              color: rgba(100,0,0,0.5);
              letter-spacing: 1px;
              pointer-events: none;
            `;
            card.style.position = 'relative';
            card.appendChild(badge);
          }
        });
      }, rand(2000, 6000));
    }
  }

  // ── 6. CONTRADICTION ENGINE ───────────────────────────────
  function initContradictions() {
    if (W.driftLevel < 2) return;

    const CONTRADICTIONS = [
      { key: 'last-updated', values: ['Last updated: March', 'Last updated: Never', 'Last updated: —'] },
      { key: 'visitors', values: ['173 survivors online', '0 survivors online', 'unknown survivors online'] },
    ];

    // On next visit, show different value for same element
    CONTRADICTIONS.forEach(({ key, values }) => {
      const stored = parseInt(W.seen[key] || '0');
      const nextIdx = (stored + 1) % values.length;
      W.seen[key] = nextIdx;

      // Inject contradiction into matching element if found
      setTimeout(() => {
        const el = document.querySelector(`[data-contradiction="${key}"]`);
        if (el) el.textContent = values[nextIdx];
      }, 1000);
    });

    localStorage.setItem('_w_seen', JSON.stringify(W.seen));
  }

  // ── 7. ONE-TIME TEXT ──────────────────────────────────────
  function initOneTimeText() {
    if (W.driftLevel < 1) return;

    const ONE_TIME = [
      { id: 'ot_signal', text: 'we see you', duration: 1800 },
      { id: 'ot_nine', text: 'nine', duration: 120 },
      { id: 'ot_blank', text: 'do you remember 2028?', duration: 2500 },
    ];

    ONE_TIME.forEach(({ id, text, duration }) => {
      if (W.seen[id]) return;
      if (!coin(0.3)) return;

      W.seen[id] = true;
      localStorage.setItem('_w_seen', JSON.stringify(W.seen));

      setTimeout(() => {
        const el = document.createElement('div');
        el.style.cssText = `
          position: fixed;
          bottom: ${rand(20, 40)}%;
          left: 50%;
          transform: translateX(-50%);
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          color: rgba(180,0,0,0.7);
          letter-spacing: 4px;
          pointer-events: none;
          z-index: 9993;
          text-transform: lowercase;
        `;
        el.textContent = text;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), duration);
      }, rand(20000, 90000));
    });
  }

  // ── 8. TIME-BASED BEHAVIOR ────────────────────────────────
  function initTimeBehavior() {
    if (!isNight) return;

    // Night: subtle page title changes
    const NIGHT_TITLES = [
      '0.315126', 'NINE', 'SIHARU', 'THE SKY KNEW',
      'MARCH 31ST', '88.7 FM', 'BLANK ZONE',
    ];

    // More frequent title glitches at night
    setInterval(() => {
      if (!coin(isLateNight ? 0.25 : 0.12)) return;
      const orig = document.title;
      document.title = NIGHT_TITLES[Math.floor(Math.random() * NIGHT_TITLES.length)];
      setTimeout(() => { document.title = orig; }, rand(1500, 4000));
    }, isLateNight ? 25000 : 40000);

    // Late night: rare unsettling header shift
    if (isLateNight && coin(0.2)) {
      setTimeout(() => {
        const logo = document.getElementById('logo-siharu');
        if (!logo) return;
        const orig = logo.textContent;
        logo.textContent = 'si ha ru';
        logo.style.letterSpacing = '10px';
        logo.style.color = 'rgba(200,0,0,0.6)';
        setTimeout(() => {
          logo.textContent = orig;
          logo.style.letterSpacing = '';
          logo.style.color = '';
        }, rand(1500, 3000));
      }, rand(60000, 180000));
    }
  }

  // ── 9. RARE EVENTS (<2%) ─────────────────────────────────
  function initRareEvents() {
    if (!coin(0.02)) return;

    const RARE_EVENTS = [
      // UI momentarily shifts
      () => {
        const body = document.body;
        body.style.filter = 'hue-rotate(5deg) saturate(1.1)';
        setTimeout(() => { body.style.filter = ''; }, rand(200, 600));
      },
      // Console awareness
      () => {
        console.log('%c...', 'color: #ff0000; font-size: 20px; font-family: monospace');
        setTimeout(() => {
          console.log('%cyou are not supposed to be reading this', 'color: #cc0000; font-family: monospace');
        }, 1000);
      },
      // Favicon flicker
      () => {
        const link = document.querySelector("link[rel*='icon']");
        if (!link) return;
        const orig = link.href;
        link.href = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📶</text></svg>';
        setTimeout(() => { link.href = orig; }, rand(3000, 8000));
      },
    ];

    const event = RARE_EVENTS[Math.floor(Math.random() * RARE_EVENTS.length)];
    setTimeout(event, rand(10000, 60000));
  }

  // ── 10. THEME PERSISTENCE FIX ────────────────────────────
  // Slow down auto-glitch: theme persists for 120 seconds
  function patchThemeTiming() {
    function slowDown() {
      if (typeof window.scheduleNextGlitch === 'function') {
        // Patch the schedule function to use 120s base
        const orig = window.scheduleNextGlitch;
        window.scheduleNextGlitch = function() {
          if (window.autoGlitchTimer) clearTimeout(window.autoGlitchTimer);
          // Theme 1: 150s, others: 90-120s, then often return to 1
          const delay = window.currentTheme === 1
            ? 150000
            : (90000 + Math.random() * 30000);
          window.autoGlitchTimer = setTimeout(() => {
            triggerSlowGlitch();
          }, delay);
        };

        function triggerSlowGlitch() {
          if (window.isGlitching) return;
          window.isGlitching = true;
          const curr = window.currentTheme || 1;
          let next;
          if (curr === 1) {
            next = [2, 3, 4][Math.floor(Math.random() * 3)];
          } else {
            // 70% chance back to theme 1 from any other theme
            next = coin(0.70) ? 1 : (curr < 4 ? curr + 1 : 2);
          }
          const body = document.body;
          body.style.filter = 'hue-rotate(15deg) brightness(1.2)';
          body.style.transform = `translate(${rand(-2, 2)}px, ${rand(-1, 1)}px)`;
          setTimeout(() => {
            body.style.filter = '';
            body.style.transform = '';
            if (typeof window.setTheme === 'function') window.setTheme(next, true);
            window.isGlitching = false;
            window.scheduleNextGlitch();
          }, 80);
        }

        // Restart schedule with new timing
        window.scheduleNextGlitch();
        console.log('[wrongness] Theme timing patched: 120s+ persistence ✓');
      } else {
        setTimeout(slowDown, 300);
      }
    }
    setTimeout(slowDown, 500);
  }

  // ── 11. BOOT SPEED FIX ───────────────────────────────────
  function patchBootSpeed() {
    // Override loader to complete in ~500ms
    function accelerateBoot() {
      const boot = document.getElementById('boot');
      if (!boot) return;

      const increments = Array.from(document.querySelectorAll('.loader-increment'));
      const percentEl = document.querySelector('.loader-percent');
      const loaderText = document.getElementById('loader-text-el');

      if (!increments.length && !percentEl) {
        // Simple fade out
        boot.style.opacity = '0';
        setTimeout(() => { boot.style.display = 'none'; }, 300);
        return;
      }

      // Rapid fill: complete in ~400ms
      let pct = 0;
      let inc = 0;
      const step = () => {
        pct = Math.min(100, pct + rand(12, 22));
        if (percentEl) percentEl.textContent = Math.round(pct).toString().padStart(3, ' ') + '.0%';

        // Fill increments proportionally
        const fillTo = Math.floor((pct / 100) * increments.length);
        while (inc < fillTo && inc < increments.length) {
          increments[inc].textContent = '█ ';
          inc++;
        }

        if (pct >= 100) {
          // Finish
          if (percentEl) percentEl.textContent = '100.0%';
          increments.forEach(el => { if (!el.textContent.trim()) el.textContent = '█ '; });
          if (loaderText) loaderText.textContent = 'Ready';
          setTimeout(() => {
            boot.classList.add('glitch-out');
            setTimeout(() => { boot.style.display = 'none'; }, 300);
          }, 100);
        } else {
          setTimeout(step, rand(20, 50));
        }
      };

      // Small intentional pause before starting (makes it feel real)
      setTimeout(step, 100);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', accelerateBoot);
    } else {
      accelerateBoot();
    }
  }

  // ── INIT ──────────────────────────────────────────────────
  function init() {
    initConsole();
    patchThemeTiming();
    patchBootSpeed();

    // Stagger non-critical effects
    setTimeout(mutateText, 500);
    setTimeout(injectSiharu, rand(3000, 10000));
    setTimeout(initVisualWrongness, 1000);
    setTimeout(initNavWrongness, 2000);
    setTimeout(initContradictions, 800);
    setTimeout(initOneTimeText, 3000);
    setTimeout(initTimeBehavior, 1500);
    setTimeout(initRareEvents, 5000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose for debugging
  window._wrongness = { driftLevel: W.driftLevel, visitCount: W.visitCount, isNight };

})();
