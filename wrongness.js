// wrongness-v3.js — WNCORE Sentient Wrongness Engine v3
// REPLACES wrongness.js entirely
// 20+ new effects on top of existing ones
// Cursor word injection, cursor color shifts, mobile-specific tricks

(function WrongnessEngineV3() {
  'use strict';

  // ── STATE ─────────────────────────────────────────────────────
  const W = {
    visitCount: parseInt(localStorage.getItem('_w_vc') || '0') + 1,
    sessionStart: Date.now(),
    hour: new Date().getHours(),
    driftLevel: 0,
    seen: JSON.parse(localStorage.getItem('_w_seen') || '{}'),
    isMobile: ('ontouchstart' in window) || navigator.maxTouchPoints > 0,
    isLowPower: navigator.connection?.saveData || navigator.connection?.effectiveType === '2g',
  };

  localStorage.setItem('_w_vc', W.visitCount);

  W.driftLevel = W.visitCount >= 10 ? 3
    : W.visitCount >= 5 ? 2
    : W.visitCount >= 2 ? 1 : 0;

  const isNight = W.hour >= 22 || W.hour <= 4;
  const isLateNight = W.hour >= 0 && W.hour <= 3;
  if (isNight && W.driftLevel < 3) W.driftLevel = Math.min(W.driftLevel + 1, 3);

  const rand = (a, b) => Math.random() * (b - a) + a;
  const coin = (p = 0.5) => Math.random() < p;
  const ri = (a, b) => Math.floor(rand(a, b));
  const after = (ms, fn) => setTimeout(fn, ms);
  const every = (ms, fn) => setInterval(fn, ms);

  // ─────────────────────────────────────────────────────────────
  // SECTION A: CURSOR MANIPULATION (desktop)
  // ─────────────────────────────────────────────────────────────

  // A1. CURSOR WORD FOLLOWER — cursor becomes a word that follows mouse
  function initCursorWord() {
    if (W.isMobile) return;
    if (W.driftLevel < 1) return;

    const WORDS = [
      'oh i know this place',
      'you were here before',
      'nine',
      '0.315126',
      'siharu',
      'watching',
      'i see you',
      'don\'t look',
      'march 31st',
      'blank zone',
      'still here',
      '88.7',
      'nine of them',
      'run',
      'the sky knows',
      'SIGNAL_KAGE',
      'node 09',
    ];

    const el = document.createElement('div');
    el.id = '_w_cursor_word';
    el.style.cssText = `
      position: fixed;
      pointer-events: none;
      z-index: 99999;
      font-family: 'Space Mono', monospace;
      font-size: 10px;
      color: rgba(180,0,0,0.75);
      letter-spacing: 2px;
      white-space: nowrap;
      opacity: 0;
      transition: opacity 0.3s;
      user-select: none;
      transform: translate(14px, -4px);
    `;
    document.body.appendChild(el);

    let wordActive = false;
    let wordTimer = null;

    function showWord() {
      if (wordActive) return;
      wordActive = true;
      const word = WORDS[ri(0, WORDS.length)];
      el.textContent = word;
      el.style.opacity = '1';

      // Hide after 2-5s
      wordTimer = setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => { wordActive = false; }, 400);
      }, rand(2000, 5000));
    }

    document.addEventListener('mousemove', (e) => {
      el.style.left = e.clientX + 'px';
      el.style.top = e.clientY + 'px';
    });

    // Show word randomly
    const prob = W.driftLevel === 1 ? 0.003 : W.driftLevel === 2 ? 0.006 : 0.01;
    document.addEventListener('mousemove', () => {
      if (coin(prob) && !wordActive) showWord();
    });

    // Also trigger on long hover over elements
    document.addEventListener('mouseover', (e) => {
      if (!e.target.closest('.archive-card, .ac-card, .btn-access, #hero')) return;
      if (coin(0.15) && !wordActive) {
        after(1200, showWord);
      }
    });
  }

  // A2. CURSOR COLOR SHIFT — cursor SVG changes color briefly
  function initCursorColorShift() {
    if (W.isMobile) return;

    const CURSORS = [
      // Black cursor
      `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E%3Cpath d='M4 0 L4 16 L8 12 L11 18 L13 17 L10 11 L15 11 Z' fill='%23000000'/%3E%3C/svg%3E") 4 0, auto`,
      // Red cursor
      `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E%3Cpath d='M4 0 L4 16 L8 12 L11 18 L13 17 L10 11 L15 11 Z' fill='%23cc0000'/%3E%3C/svg%3E") 4 0, auto`,
      // White cursor
      `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E%3Cpath d='M4 0 L4 16 L8 12 L11 18 L13 17 L10 11 L15 11 Z' fill='%23ffffff' stroke='%23333' stroke-width='0.5'/%3E%3C/svg%3E") 4 0, auto`,
      // Crosshair
      'crosshair',
      // None (invisible)
      'none',
      // Default
      'default',
      // Wait/spinner
      'wait',
      // Help
      'help',
    ];

    const prob = W.driftLevel === 1 ? 0.04 : W.driftLevel === 2 ? 0.07 : 0.12;

    every(8000, () => {
      if (!coin(prob)) return;
      const cursor = CURSORS[ri(0, CURSORS.length)];
      document.body.style.cursor = cursor;
      const dur = cursor === 'none' ? rand(300, 800) : rand(500, 2500);
      after(dur, () => { document.body.style.cursor = ''; });
    });

    // On level 3: cursor briefly goes invisible when near page center
    if (W.driftLevel >= 3) {
      document.addEventListener('mousemove', (e) => {
        const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
        const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
        if (dist < 80 && coin(0.003)) {
          document.body.style.cursor = 'none';
          after(rand(200, 500), () => { document.body.style.cursor = ''; });
        }
      });
    }
  }

  // A3. CURSOR CROSSHAIR SNAP — cursor briefly becomes a targeting reticle
  function initCursorReticle() {
    if (W.isMobile || W.driftLevel < 2) return;
    if (!coin(0.4)) return;

    const reticle = document.createElement('div');
    reticle.id = '_w_reticle';
    reticle.style.cssText = `
      position: fixed;
      width: 32px; height: 32px;
      border: 1px solid rgba(200,0,0,0);
      border-radius: 50%;
      pointer-events: none;
      z-index: 99998;
      transform: translate(-50%, -50%);
      transition: border-color 0.2s, transform 0.1s;
    `;
    document.body.appendChild(reticle);

    document.addEventListener('mousemove', (e) => {
      reticle.style.left = e.clientX + 'px';
      reticle.style.top = e.clientY + 'px';
    });

    every(25000, () => {
      if (!coin(0.12)) return;
      reticle.style.borderColor = 'rgba(200,0,0,0.5)';
      reticle.style.transform = 'translate(-50%, -50%) scale(1.4)';
      after(rand(600, 1500), () => {
        reticle.style.borderColor = 'rgba(200,0,0,0)';
        reticle.style.transform = 'translate(-50%, -50%) scale(1)';
      });
    });
  }

  // ─────────────────────────────────────────────────────────────
  // SECTION B: 20 NEW DESKTOP + UNIVERSAL EFFECTS
  // ─────────────────────────────────────────────────────────────

  // B1. CONSOLE LAYER (enhanced from v2)
  function initConsole() {
    const LOW = [
      ['%c// signal lost', 'color:#330000;font-family:monospace'],
      ['%c// still here', 'color:#220000;font-family:monospace'],
      ['%c// you are on node 09', 'color:#440000;font-family:monospace'],
      ['%c// watching', 'color:#1a0000;font-family:monospace'],
    ];
    const MID = [
      ['%cwhy are you here', 'color:#660000;font-family:monospace;font-size:11px'],
      ['%c0.315126', 'color:#880000;font-family:monospace;font-size:13px'],
      ['%cmarch 31st', 'color:#770000;font-family:monospace'],
      ['%c88.7', 'color:#550000;font-family:monospace;font-size:14px'],
    ];
    const HIGH = [
      ['%cyou saw it too, right?', 'color:#cc0000;font-family:monospace;font-size:14px'],
      ['%cnine of them', 'color:#ff0000;font-family:monospace;font-size:16px'],
      ['%cthe blank zone. ask yourself what happened.', 'color:#aa0000;font-family:monospace'],
      ['%cthey lied to us.', 'color:#dd0000;font-family:monospace;font-size:13px'],
      ['%csiharu. are you there.', 'color:#ff0000;font-family:monospace;font-size:15px;letter-spacing:3px'],
    ];

    after(rand(2000, 6000), () => console.log(...LOW[ri(0, LOW.length)]));

    if (W.driftLevel >= 1) {
      after(rand(10000, 45000), () => console.log(...MID[ri(0, MID.length)]));
      after(rand(20000, 80000), () => {
        if (coin(0.4)) {
          console.log('%c[WNCORE NODE 09] Packet received:', 'color:#660000;font-family:monospace');
          console.log({ signal: '88.7', anomaly: '0.315126', ghuuls: 173, blank_zone: '2028-2031', status: 'MONITORING' });
        }
      });
      after(rand(15000, 60000), () => console.warn('[WNCORE] Signal anomaly detected on frequency 88.7 — source: unknown'));
    }

    if (W.driftLevel >= 2) {
      after(rand(30000, 120000), () => console.log(...HIGH[ri(0, HIGH.length)]));
      after(rand(40000, 120000), () => {
        if (coin(0.2)) console.error('[Supabase] Row read anomaly — table: messages — row_id: NULL — content: [REDACTED BY BLANK_ZONE_PROTOCOL]');
      });
      // NEW: fake network timing log
      after(rand(50000, 150000), () => {
        console.log('%c[NODE 09] Connection latency: 0ms (impossible)', 'color:#550000;font-family:monospace;font-size:9px');
      });
    }

    if (isLateNight && coin(0.4)) {
      after(rand(5000, 20000), () => console.log('%cS I H A R U', 'color:#ff0000;font-family:monospace;font-size:20px;letter-spacing:8px'));
    }

    // NEW B1a: console.table with creepy data
    if (W.driftLevel >= 2 && coin(0.25)) {
      after(rand(60000, 180000), () => {
        console.log('%c[WNCORE] Ghuul proximity report:', 'color:#880000;font-family:monospace');
        console.table([
          { location: 'YOUR_LOCATION', distance: '0.315126km', variant: 'Shiro Oni', status: 'WATCHING' },
          { location: 'NODE_09', distance: '88.7km', variant: 'Shada Bhuture', status: 'DORMANT' },
        ]);
      });
    }
  }

  // B2. TEXT MUTATION
  const TEXT_SWAPS = {
    'Explore': ['Browse', 'Search', 'Navigate', 'Explore'],
    'Enter Archives': ['Enter Archives', 'Open Archives', 'Enter Archives', 'Access Records'],
    'Archives': ['Records', 'Archives', 'Documents', 'Records'],
    'Contact': ['Reach', 'Contact', 'Connect', 'Reach'],
    'Projects': ['Work', 'Projects', 'Archive', 'Records'],
    'Welcome': ['Welcome', 'Welcome back', 'Hello again', 'Welcome'],
  };
  const MEMORY_DRIFT_TEXT = [null, 'Welcome back', 'You\'ve been here before.', 'You\'ve been here. Many times.'];

  function mutateText() {
    const heroText = document.getElementById('welcome-text');
    if (heroText && W.visitCount > 1 && W.driftLevel >= 1) {
      const driftMsg = MEMORY_DRIFT_TEXT[Math.min(W.driftLevel, 3)];
      if (driftMsg && coin(0.6)) {
        after(rand(3000, 8000), () => {
          if (heroText.textContent.includes('TRANSMISSION') || heroText.textContent.includes('Welcome')) {
            heroText.textContent = driftMsg;
          }
        });
      }
    }
    if (W.driftLevel >= 1 && coin(0.4)) {
      after(rand(1000, 4000), () => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let mutated = 0;
        while (walker.nextNode() && mutated < 2) {
          const node = walker.currentNode;
          if (!node.parentElement || ['SCRIPT','STYLE','CANVAS'].includes(node.parentElement.tagName)) continue;
          const original = node.textContent;
          for (const [key, variants] of Object.entries(TEXT_SWAPS)) {
            if (original.includes(key) && coin(0.3)) {
              const rep = variants[ri(0, variants.length)];
              if (rep !== key) { node.textContent = original.replace(key, rep); mutated++; break; }
            }
          }
        }
      });
    }
  }

  // B3. SIHARU INJECTION
  function injectSiharu() {
    if (W.driftLevel < 1) return;
    const freq = W.driftLevel === 1 ? 0.08 : W.driftLevel === 2 ? 0.15 : 0.25;
    if (!coin(freq)) return;
    const forms = ['SIHARU', 'siharu', 'si ha ru', 'S I H A R U', 'siharu_'];
    const chosen = forms[ri(0, forms.length)];
    after(rand(5000, 30000), () => {
      const el = document.createElement('span');
      el.textContent = chosen;
      el.style.cssText = `
        position:fixed;font-family:'Space Mono',monospace;
        font-size:${W.driftLevel >= 3 ? 11 : 8}px;
        color:rgba(${W.driftLevel >= 3 ? '200,0,0' : '100,0,0'},${rand(0.06, 0.18).toFixed(2)});
        letter-spacing:${W.driftLevel}px;pointer-events:none;
        z-index:${W.driftLevel >= 2 ? 9990 : 1};user-select:none;
      `;
      const pos = [
        { top: rand(15, 35) + '%', left: rand(5, 20) + '%' },
        { bottom: rand(5, 20) + '%', right: rand(5, 20) + '%' },
        { top: rand(60, 85) + '%', left: rand(30, 60) + '%' },
        { top: rand(40, 60) + '%', right: rand(5, 15) + '%' },
      ];
      Object.assign(el.style, pos[ri(0, 4)]);
      document.body.appendChild(el);
      after(W.driftLevel >= 3 ? rand(3000, 8000) : rand(80, 200), () => el.remove());
    });
  }

  // B4. VISUAL WRONGNESS (enhanced)
  function initVisualWrongness() {
    if (W.driftLevel < 1) return;

    // Micro shift
    every(8000, () => {
      if (!coin(0.15)) return;
      const els = document.querySelectorAll('.archive-card,.ac-card,.btn-access,.logo-siharu,.ticker-item');
      if (!els.length) return;
      const el = els[ri(0, els.length)];
      el.style.transform = `translate(${(Math.random() * 3 - 1.5).toFixed(1)}px,${(Math.random() * 3 - 1.5).toFixed(1)}px)`;
      after(rand(80, 250), () => { el.style.transform = ''; });
    });

    // Opacity dip
    every(12000, () => {
      if (!coin(0.1)) return;
      const logos = document.querySelectorAll('.logo-siharu,.ticker-inner');
      if (!logos.length) return;
      const el = logos[ri(0, logos.length)];
      el.style.opacity = '0.94';
      after(rand(60, 180), () => { el.style.opacity = ''; });
    });

    // Flicker word
    if (W.driftLevel >= 2 && coin(0.4)) {
      after(rand(15000, 60000), () => {
        const words = ['nine', '0.315126', 'the sky', 'blank zone', 'march 31', 'SIHARU', '88.7'];
        const el = document.createElement('div');
        el.textContent = words[ri(0, words.length)];
        el.style.cssText = `
          position:fixed;top:${rand(20, 80)}%;left:${rand(10, 70)}%;
          font-family:'Space Mono',monospace;font-size:14px;
          color:rgba(200,0,0,0.85);pointer-events:none;z-index:9995;
          letter-spacing:3px;text-transform:uppercase;
        `;
        document.body.appendChild(el);
        after(rand(50, 150), () => el.remove());
      });
    }

    // NEW B4a: Element goes grayscale briefly
    every(20000, () => {
      if (!coin(0.08)) return;
      const els = document.querySelectorAll('.archive-card,.ac-card');
      if (!els.length) return;
      const el = els[ri(0, els.length)];
      el.style.filter = 'grayscale(1) brightness(0.7)';
      el.style.transition = 'filter 0.3s';
      after(rand(400, 1200), () => { el.style.filter = ''; after(400, () => { el.style.transition = ''; }); });
    });

    // NEW B4b: Random element briefly inverts
    if (W.driftLevel >= 2) {
      every(30000, () => {
        if (!coin(0.06)) return;
        const el = document.body;
        el.style.filter = 'invert(0.05)';
        after(rand(60, 150), () => { el.style.filter = ''; });
      });
    }

    // NEW B4c: Border-radius glitch on a card
    every(18000, () => {
      if (!coin(0.1)) return;
      const els = document.querySelectorAll('.archive-card,.ac-card,.btn-access');
      if (!els.length) return;
      const el = els[ri(0, els.length)];
      el.style.borderRadius = `${ri(8, 30)}px`;
      after(rand(100, 300), () => { el.style.borderRadius = ''; });
    });

    // NEW B4d: Letter spacing drift on hero text
    if (W.driftLevel >= 1) {
      every(25000, () => {
        if (!coin(0.1)) return;
        const hero = document.getElementById('welcome-text');
        if (!hero) return;
        const orig = hero.style.letterSpacing;
        hero.style.letterSpacing = `${rand(2, 20)}px`;
        hero.style.transition = 'letter-spacing 0.4s';
        after(rand(500, 1500), () => {
          hero.style.letterSpacing = orig;
          after(500, () => { hero.style.transition = ''; });
        });
      });
    }

    // NEW B4e: Page briefly zooms in 1%
    if (W.driftLevel >= 2) {
      every(40000, () => {
        if (!coin(0.07)) return;
        document.body.style.transform = 'scale(1.01)';
        document.body.style.transformOrigin = 'center center';
        after(rand(200, 600), () => { document.body.style.transform = ''; });
      });
    }
  }

  // B5. TIME-BASED BEHAVIOR
  function initTimeBehavior() {
    const NIGHT_TITLES = ['0.315126','NINE','SIHARU','THE SKY KNEW','MARCH 31ST','88.7 FM','BLANK ZONE','NODE 09','...','ARE YOU THERE'];
    const prob = isLateNight ? 0.25 : isNight ? 0.12 : W.driftLevel >= 2 ? 0.06 : 0;
    if (prob > 0) {
      every(isLateNight ? 25000 : 40000, () => {
        if (!coin(prob)) return;
        const orig = document.title;
        document.title = NIGHT_TITLES[ri(0, NIGHT_TITLES.length)];
        after(rand(1500, 4000), () => { document.title = orig; });
      });
    }

    if (isLateNight && coin(0.2)) {
      after(rand(60000, 180000), () => {
        const logo = document.getElementById('logo-siharu');
        if (!logo) return;
        const orig = logo.textContent;
        logo.textContent = 'si ha ru';
        logo.style.letterSpacing = '10px';
        logo.style.color = 'rgba(200,0,0,0.6)';
        after(rand(1500, 3000), () => {
          logo.textContent = orig;
          logo.style.letterSpacing = '';
          logo.style.color = '';
        });
      });
    }
  }

  // B6. RARE EVENTS
  function initRareEvents() {
    if (!coin(0.025)) return;
    const events = [
      () => { document.body.style.filter = 'hue-rotate(5deg) saturate(1.1)'; after(rand(200, 600), () => { document.body.style.filter = ''; }); },
      () => { console.log('%c...', 'color:#ff0000;font-size:20px;font-family:monospace'); after(1000, () => console.log('%cyou are not supposed to be reading this', 'color:#cc0000;font-family:monospace')); },
      () => {
        const link = document.querySelector("link[rel*='icon']");
        if (!link) return;
        const orig = link.href;
        link.href = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📶</text></svg>';
        after(rand(3000, 8000), () => { link.href = orig; });
      },
    ];
    after(rand(10000, 60000), events[ri(0, events.length)]);
  }

  // B7. NEW: FAKE TOOLTIP
  function initFakeTooltip() {
    if (W.isMobile || W.driftLevel < 1) return;

    const TOOLTIPS = [
      'you\'ve seen this before',
      'node 09 active',
      '0.315126',
      'signal detected',
      'this page remembers you',
      'nine visitors today. nine.',
      '88.7 fm',
      'do not click',
      'the blank zone was here',
    ];

    const tip = document.createElement('div');
    tip.style.cssText = `
      position: fixed; pointer-events: none; z-index: 99997;
      font-family: 'Space Mono', monospace; font-size: 9px;
      color: rgba(200,0,0,0.8); background: rgba(5,0,0,0.9);
      border: 1px solid rgba(100,0,0,0.4); padding: 4px 8px;
      letter-spacing: 1px; opacity: 0; transition: opacity 0.2s;
      max-width: 200px; white-space: nowrap;
    `;
    document.body.appendChild(tip);

    document.addEventListener('mouseover', (e) => {
      if (!coin(0.06)) return;
      const target = e.target.closest('.archive-card,.ac-card,.btn-access,.ticker-item,.logo-siharu');
      if (!target) return;
      tip.textContent = TOOLTIPS[ri(0, TOOLTIPS.length)];
      tip.style.left = (e.clientX + 12) + 'px';
      tip.style.top = (e.clientY - 20) + 'px';
      tip.style.opacity = '1';
      after(rand(1500, 3500), () => { tip.style.opacity = '0'; });
    });
  }

  // B8. NEW: WRONG LOADING INDICATOR
  // Page shows a brief "loading" spinner even though nothing is loading
  function initFakeSpinner() {
    if (W.driftLevel < 1) return;

    const spinner = document.createElement('div');
    spinner.style.cssText = `
      position: fixed; bottom: 14px; left: 14px;
      width: 14px; height: 14px;
      border: 2px solid rgba(100,0,0,0.2);
      border-top-color: rgba(200,0,0,0.7);
      border-radius: 50%;
      pointer-events: none; z-index: 9994;
      opacity: 0;
      animation: _w_spin 0.6s linear infinite;
    `;
    const style = document.createElement('style');
    style.textContent = '@keyframes _w_spin { to { transform: rotate(360deg); } }';
    document.head.appendChild(style);
    document.body.appendChild(spinner);

    every(45000, () => {
      if (!coin(0.2)) return;
      spinner.style.opacity = '1';
      after(rand(2000, 6000), () => { spinner.style.opacity = '0'; });
    });
  }

  // B9. NEW: SCROLL DECELERATION — page feels like it's fighting you
  function initScrollResistance() {
    if (W.isMobile || W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    let resistActive = false;
    every(60000, () => {
      if (!coin(0.08) || resistActive) return;
      resistActive = true;
      document.documentElement.style.scrollBehavior = 'smooth';
      after(rand(5000, 15000), () => {
        document.documentElement.style.scrollBehavior = '';
        resistActive = false;
      });
    });
  }

  // B10. NEW: SHADOW PERSON — faint humanoid shadow on page edge
  function initShadowPerson() {
    if (W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    after(rand(20000, 80000), () => {
      const shadow = document.createElement('div');
      shadow.style.cssText = `
        position: fixed;
        right: 0; bottom: 0;
        width: 40px; height: 120px;
        background: radial-gradient(ellipse at right bottom, rgba(20,0,0,0.25) 0%, transparent 70%);
        pointer-events: none; z-index: 9993;
        opacity: 0; transition: opacity 1s;
      `;
      document.body.appendChild(shadow);
      requestAnimationFrame(() => { shadow.style.opacity = '1'; });
      after(rand(3000, 8000), () => {
        shadow.style.opacity = '0';
        after(1100, () => shadow.remove());
      });
    });
  }

  // B11. NEW: PAGE SUBTITLE GLITCH
  function initSubtitleGlitch() {
    if (W.driftLevel < 1) return;
    const SUBTITLES = [
      'nine survivors online',
      'last transmission: 31 minutes ago',
      'signal lost on 88.7',
      'blank zone: 2028-2031',
      '0.315126 anomaly detected',
      'ghuuls: 173 confirmed',
      'outbreak day 180',
    ];

    const heroSub = document.getElementById('hero-sub');
    if (!heroSub) return;

    every(30000, () => {
      if (!coin(0.15)) return;
      const orig = heroSub.textContent;
      heroSub.textContent = SUBTITLES[ri(0, SUBTITLES.length)];
      after(rand(2000, 5000), () => { heroSub.textContent = orig; });
    });
  }

  // B12. NEW: FAVICON BLINK
  function initFaviconBlink() {
    if (W.driftLevel < 2) return;
    const ICONS = [
      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23cc0000"/></svg>',
      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23000000"/><text y="70" x="10" font-size="70" fill="%23cc0000">9</text></svg>',
      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📶</text></svg>',
    ];

    every(50000, () => {
      if (!coin(0.1)) return;
      let link = document.querySelector("link[rel*='icon']");
      if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
      const orig = link.href;
      const seq = [ICONS[ri(0, ICONS.length)], orig, ICONS[ri(0, ICONS.length)], orig];
      seq.forEach((icon, i) => {
        after(i * 300, () => { link.href = icon; });
      });
    });
  }

  // B13. NEW: INPUT FIELD THOUGHT
  // Password/text inputs occasionally get placeholder text changes
  function initInputThoughts() {
    if (W.driftLevel < 1) return;

    const THOUGHTS = [
      'you know the answer',
      'siharu847',
      'nine',
      '0.315126',
      'you\'ve typed this before',
      '...',
    ];

    const inputs = document.querySelectorAll('input[type="text"], input[type="password"]');
    inputs.forEach(input => {
      if (!input) return;
      const orig = input.placeholder;
      every(15000, () => {
        if (!coin(0.08)) return;
        input.placeholder = THOUGHTS[ri(0, THOUGHTS.length)];
        after(rand(1500, 4000), () => { input.placeholder = orig; });
      });
    });
  }

  // B14. NEW: READING SPEED INDICATOR
  // A faint percentage that ticks up as if "reading" the page
  function initReadingIndicator() {
    if (W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    const el = document.createElement('div');
    el.style.cssText = `
      position: fixed; top: 12px; right: 12px;
      font-family: 'Space Mono', monospace; font-size: 8px;
      color: rgba(100,0,0,0.4); letter-spacing: 1px;
      pointer-events: none; z-index: 9992; opacity: 0;
      transition: opacity 0.5s;
    `;
    document.body.appendChild(el);

    after(rand(10000, 40000), () => {
      el.style.opacity = '1';
      let pct = ri(12, 40);
      el.textContent = `// reading: ${pct}%`;
      const inc = every(rand(800, 1500), () => {
        pct = Math.min(pct + ri(1, 5), 100);
        el.textContent = `// reading: ${pct}%`;
        if (pct >= 100) {
          clearInterval(inc);
          el.textContent = '// read.';
          after(2000, () => { el.style.opacity = '0'; });
        }
      });
    });
  }

  // B15. NEW: GHOST BUTTON PRESS
  // A button briefly appears "pressed" as if something clicked it
  function initGhostButtonPress() {
    if (W.driftLevel < 1) return;

    every(30000, () => {
      if (!coin(0.12)) return;
      const btns = document.querySelectorAll('.btn-access,.archive-card,.ac-card');
      if (!btns.length) return;
      const btn = btns[ri(0, btns.length)];
      btn.style.transform = 'scale(0.98)';
      btn.style.opacity = '0.7';
      after(rand(80, 200), () => {
        btn.style.transform = '';
        btn.style.opacity = '';
      });
    });
  }

  // B16. NEW: TIMESTAMP WRONG
  // Shows a timestamp somewhere that is impossible (past or very far future)
  function initWrongTimestamp() {
    if (W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    after(rand(15000, 60000), () => {
      const el = document.createElement('div');
      const wrongDates = [
        'Last signal: March 31, 2028 — 00:00:00',
        'Archive accessed: Never',
        'Time elapsed: 0.315126 seconds',
        'Session started: 3 years ago',
        'Next update: Blank Zone',
        'Timestamp: ERROR — clock drift detected',
      ];
      el.textContent = wrongDates[ri(0, wrongDates.length)];
      el.style.cssText = `
        position: fixed; bottom: ${rand(6, 14)}px; left: 50%;
        transform: translateX(-50%);
        font-family: 'Space Mono', monospace; font-size: 8px;
        color: rgba(80,0,0,0.5); letter-spacing: 1px;
        pointer-events: none; z-index: 9991;
        opacity: 0; transition: opacity 0.5s;
        white-space: nowrap;
      `;
      document.body.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = '1'; });
      after(rand(4000, 10000), () => {
        el.style.opacity = '0';
        after(600, () => el.remove());
      });
    });
  }

  // B17. NEW: WINDOW TITLE TYPES SLOWLY
  // Title appears to type itself character by character
  function initTitleTyping() {
    if (W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    const MESSAGES = [
      'nine.',
      'siharu... are you there.',
      '0.315126',
      'what happened in 2028',
      'the sky glitched.',
    ];

    every(90000, () => {
      if (!coin(0.12)) return;
      const orig = document.title;
      const msg = MESSAGES[ri(0, MESSAGES.length)];
      let i = 0;
      document.title = '';
      const typ = every(80, () => {
        document.title += msg[i++];
        if (i >= msg.length) {
          clearInterval(typ);
          after(rand(2000, 5000), () => { document.title = orig; });
        }
      });
    });
  }

  // B18. NEW: ELEMENT COUNT WRONG
  // Briefly changes a number on the page to something impossible
  function initWrongNumbers() {
    if (W.driftLevel < 2) return;

    every(45000, () => {
      if (!coin(0.1)) return;
      // Find number-looking text nodes
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const numNodes = [];
      while (walker.nextNode()) {
        const n = walker.currentNode;
        if (!n.parentElement || ['SCRIPT','STYLE'].includes(n.parentElement.tagName)) continue;
        if (/^\s*\d+\s*$/.test(n.textContent)) numNodes.push(n);
      }
      if (!numNodes.length) return;
      const node = numNodes[ri(0, numNodes.length)];
      const orig = node.textContent;
      node.textContent = ' 173 ';
      after(rand(80, 300), () => { node.textContent = orig; });
    });
  }

  // B19. NEW: NETWORK THOUGHT
  // Fake "network activity" indicator — a pulsing dot appears briefly
  function initNetworkPulse() {
    if (W.driftLevel < 1) return;

    const dot = document.createElement('div');
    dot.style.cssText = `
      position: fixed; top: 14px; left: 14px;
      width: 6px; height: 6px; border-radius: 50%;
      background: rgba(200,0,0,0.7);
      pointer-events: none; z-index: 9993;
      opacity: 0; transition: opacity 0.2s;
      box-shadow: 0 0 8px rgba(200,0,0,0.5);
    `;
    document.body.appendChild(dot);

    every(20000, () => {
      if (!coin(0.2)) return;
      let flashes = ri(2, 6);
      const flash = () => {
        dot.style.opacity = '1';
        after(rand(80, 200), () => {
          dot.style.opacity = '0';
          if (--flashes > 0) after(rand(100, 400), flash);
        });
      };
      flash();
    });
  }

  // B20. NEW: FONT DRIFT
  // A text element briefly changes to a slightly different font
  function initFontDrift() {
    if (W.driftLevel < 2) return;
    const ALT_FONTS = [
      "'Courier New', monospace",
      "'Georgia', serif",
      "'Arial', sans-serif",
      "cursive",
      "'Times New Roman', serif",
    ];

    every(35000, () => {
      if (!coin(0.1)) return;
      const els = document.querySelectorAll('.ticker-inner,.archive-card-desc,.ac-card-desc,.sub-text');
      if (!els.length) return;
      const el = els[ri(0, els.length)];
      const orig = el.style.fontFamily;
      el.style.fontFamily = ALT_FONTS[ri(0, ALT_FONTS.length)];
      after(rand(200, 800), () => { el.style.fontFamily = orig; });
    });
  }

  // B21. NEW: MIRROR EFFECT — page briefly mirrors left-right
  function initMirrorEffect() {
    if (W.driftLevel < 3) return;
    if (!coin(0.2)) return;

    every(90000, () => {
      if (!coin(0.05)) return;
      document.body.style.transform = 'scaleX(-1)';
      after(rand(100, 400), () => { document.body.style.transform = ''; });
    });
  }

  // B22. NEW: WRONG SCROLLBAR WIDTH
  // Scrollbar appears thicker or in a wrong color for a moment
  function initScrollbarMutation() {
    if (W.isMobile || W.driftLevel < 1) return;
    if (!coin(0.35)) return;

    after(rand(10000, 40000), () => {
      const s = document.createElement('style');
      s.id = '_w_scrollbar';
      s.textContent = `::-webkit-scrollbar-thumb { background: #440000 !important; width: 12px !important; }
::-webkit-scrollbar { width: 12px !important; }`;
      document.head.appendChild(s);
      after(rand(3000, 8000), () => { s.remove(); });
    });
  }

  // B23. NEW: BROKEN IMAGE FLASH
  // An <img> tag briefly gets src='' making it show broken image icon
  function initBrokenImageFlash() {
    if (W.driftLevel < 2) return;
    if (!coin(0.25)) return;

    every(60000, () => {
      if (!coin(0.07)) return;
      const imgs = document.querySelectorAll('img:not([src=""])');
      if (!imgs.length) return;
      const img = imgs[ri(0, imgs.length)];
      const orig = img.src;
      img.src = '';
      after(rand(80, 250), () => { img.src = orig; });
    });
  }

  // B24. NEW: SELECTION CHANGES COLOR
  function initSelectionColorShift() {
    if (W.driftLevel < 1) return;
    if (!coin(0.5)) return;

    const sel = document.createElement('style');
    sel.id = '_w_selection';
    sel.textContent = `::selection { background: rgba(200,0,0,0.4); color: #fff; }`;
    document.head.appendChild(sel);

    // Occasionally shift the selection color
    every(30000, () => {
      if (!coin(0.15)) return;
      sel.textContent = W.driftLevel >= 2
        ? `::selection { background: rgba(0,0,0,0.9); color: rgba(200,0,0,0.8); }`
        : `::selection { background: rgba(200,0,0,0.6); color: #000; }`;
      after(rand(3000, 8000), () => {
        sel.textContent = `::selection { background: rgba(200,0,0,0.4); color: #fff; }`;
      });
    });
  }

  // ─────────────────────────────────────────────────────────────
  // SECTION C: MOBILE-SPECIFIC WRONGNESS
  // ─────────────────────────────────────────────────────────────

  // C1. GYROSCOPE PARALLAX — page shifts slightly with device tilt
  function initMobileGyro() {
    if (!W.isMobile) return;
    if (W.driftLevel < 1) return;
    if (!window.DeviceOrientationEvent) return;

    let gyroActive = false;

    function startGyro() {
      if (gyroActive) return;
      gyroActive = true;
      window.addEventListener('deviceorientation', (e) => {
        const tiltX = Math.max(-10, Math.min(10, (e.gamma || 0) * 0.3));
        const tiltY = Math.max(-10, Math.min(10, (e.beta || 0) * 0.2));
        const hero = document.getElementById('hero');
        if (hero) {
          hero.style.backgroundPosition = `${50 + tiltX}% ${50 + tiltY}%`;
          hero.style.transition = 'background-position 0.3s ease';
        }
      }, { passive: true });
    }

    // Only request if available (iOS 13+ needs permission)
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      // Can't request without user gesture — attach to any touch
      document.addEventListener('touchend', function tryPerm() {
        DeviceOrientationEvent.requestPermission().then(state => {
          if (state === 'granted') startGyro();
        }).catch(() => {});
        document.removeEventListener('touchend', tryPerm);
      }, { once: true });
    } else {
      startGyro();
    }
  }

  // C2. MOBILE VIBRATION PATTERN
  function initMobileVibration() {
    if (!W.isMobile || !navigator.vibrate) return;
    if (W.driftLevel < 2) return;

    const PATTERNS = [
      [30],                    // single short
      [10, 50, 10],           // stutter
      [50, 30, 50, 30, 50],   // morse-ish
      [3, 10, 3],             // barely there
    ];

    every(90000, () => {
      if (!coin(0.08)) return;
      navigator.vibrate(PATTERNS[ri(0, PATTERNS.length)]);
    });

    // Vibrate on long-press of logo
    const logo = document.getElementById('logo-siharu');
    if (logo) {
      let pressTimer;
      logo.addEventListener('touchstart', () => {
        pressTimer = after(800, () => {
          navigator.vibrate([20, 40, 20, 40, 20]);
          // Show a brief message
          const msg = document.createElement('div');
          msg.textContent = '// signal detected';
          msg.style.cssText = `
            position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
            font-family:'Space Mono',monospace;font-size:10px;
            color:rgba(200,0,0,0.8);pointer-events:none;z-index:99999;
            letter-spacing:2px;
          `;
          document.body.appendChild(msg);
          after(2000, () => msg.remove());
        });
      });
      logo.addEventListener('touchend', () => clearTimeout(pressTimer));
    }
  }

  // C3. MOBILE SCREEN ORIENTATION MOMENT
  function initMobileOrientationWeirdness() {
    if (!W.isMobile || W.driftLevel < 2) return;

    window.addEventListener('orientationchange', () => {
      if (!coin(0.3)) return;
      // Brief visual glitch on orientation change
      document.body.style.filter = 'hue-rotate(180deg)';
      after(rand(80, 200), () => { document.body.style.filter = ''; });
    });
  }

  // C4. MOBILE SCROLL SNAP GLITCH
  // Page briefly snaps to a slightly wrong position
  function initMobileScrollSnap() {
    if (!W.isMobile || W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    let lastScroll = 0;
    document.addEventListener('scroll', () => {
      const current = window.scrollY;
      if (Math.abs(current - lastScroll) > 200 && coin(0.05)) {
        // Tiny random scroll nudge
        after(rand(200, 600), () => {
          window.scrollBy(0, ri(-8, 8));
        });
      }
      lastScroll = current;
    }, { passive: true });
  }

  // C5. MOBILE DOUBLE-TAP EASTER EGG
  function initMobileDoubleTap() {
    if (!W.isMobile) return;

    let lastTap = 0;
    document.addEventListener('touchend', (e) => {
      const now = Date.now();
      const delta = now - lastTap;
      lastTap = now;

      if (delta < 300 && delta > 0) {
        // Double tap detected
        if (!coin(0.15)) return;
        const msgs = [
          'you double-tapped. interesting.',
          '0.315126',
          'this site remembers',
          '// node 09 active',
          'nine',
        ];
        const el = document.createElement('div');
        el.textContent = msgs[ri(0, msgs.length)];
        el.style.cssText = `
          position: fixed;
          left: ${e.changedTouches[0].clientX}px;
          top: ${e.changedTouches[0].clientY - 30}px;
          font-family: 'Space Mono', monospace; font-size: 9px;
          color: rgba(200,0,0,0.75); pointer-events: none;
          z-index: 99999; letter-spacing: 1px;
          opacity: 0; transition: opacity 0.3s, transform 0.5s;
          transform: translateY(0);
        `;
        document.body.appendChild(el);
        requestAnimationFrame(() => {
          el.style.opacity = '1';
          el.style.transform = 'translateY(-20px)';
        });
        after(1500, () => {
          el.style.opacity = '0';
          after(400, () => el.remove());
        });
      }
    });
  }

  // C6. MOBILE SWIPE ECHO
  // A faint trail left by swipe gesture
  function initMobileSwipeEcho() {
    if (!W.isMobile || W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    let touchStart = null;
    document.addEventListener('touchstart', (e) => {
      touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
      if (!touchStart || !coin(0.1)) return;
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const dx = endX - touchStart.x;
      const dy = endY - touchStart.y;
      if (Math.hypot(dx, dy) < 50) return;

      // Draw a faint line
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.style.cssText = `position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:99996;`;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', touchStart.x); line.setAttribute('y1', touchStart.y);
      line.setAttribute('x2', endX); line.setAttribute('y2', endY);
      line.setAttribute('stroke', 'rgba(200,0,0,0.2)');
      line.setAttribute('stroke-width', '1');
      svg.appendChild(line);
      document.body.appendChild(svg);
      after(rand(600, 1500), () => svg.remove());
    });
  }

  // C7. MOBILE STATUS BAR TRICK — change theme-color meta
  function initMobileThemeColor() {
    if (!W.isMobile || W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = '#000000';
      document.head.appendChild(meta);
    }

    const orig = meta.content;
    every(60000, () => {
      if (!coin(0.12)) return;
      meta.content = '#cc0000';
      after(rand(2000, 5000), () => { meta.content = orig; });
    });
  }

  // C8. MOBILE TOUCH LINGER — a red dot stays where you lifted your finger
  function initMobileTouchLinger() {
    if (!W.isMobile || W.driftLevel < 1) return;

    document.addEventListener('touchend', (e) => {
      if (!coin(0.1)) return;
      const t = e.changedTouches[0];
      const dot = document.createElement('div');
      dot.style.cssText = `
        position: fixed;
        left: ${t.clientX - 4}px; top: ${t.clientY - 4}px;
        width: 8px; height: 8px; border-radius: 50%;
        background: rgba(200,0,0,0.5);
        pointer-events: none; z-index: 99995;
        opacity: 1; transition: opacity 0.8s, transform 0.8s;
      `;
      document.body.appendChild(dot);
      requestAnimationFrame(() => {
        dot.style.opacity = '0';
        dot.style.transform = 'scale(2)';
      });
      after(900, () => dot.remove());
    }, { passive: true });
  }

  // C9. MOBILE PINCH ZOOM STUTTER
  function initMobilePinchStutter() {
    if (!W.isMobile || W.driftLevel < 2) return;
    if (!coin(0.25)) return;

    document.addEventListener('touchmove', (e) => {
      if (e.touches.length < 2 || !coin(0.02)) return;
      document.body.style.filter = 'blur(0.5px)';
      after(100, () => { document.body.style.filter = ''; });
    }, { passive: true });
  }

  // ─────────────────────────────────────────────────────────────
  // SECTION D: EXISTING V2 EFFECTS (preserved)
  // ─────────────────────────────────────────────────────────────

  function initGhostCursor() {
    if (W.isMobile || W.driftLevel < 2 || !coin(0.3)) return;
    let active = false;
    function activate() {
      if (active) return; active = true;
      const onMove = (e) => {
        const dot = document.createElement('div');
        dot.style.cssText = `position:fixed;left:${e.clientX - 2}px;top:${e.clientY - 2}px;width:4px;height:4px;border-radius:50%;background:rgba(200,0,0,0.18);pointer-events:none;z-index:9997;transition:opacity 0.8s;`;
        document.body.appendChild(dot);
        after(50, () => { dot.style.opacity = '0'; }); after(900, () => dot.remove());
      };
      document.addEventListener('mousemove', onMove);
      after(rand(10000, 20000), () => { document.removeEventListener('mousemove', onMove); active = false; });
    }
    after(rand(30000, 90000), activate);
    after(rand(120000, 300000), activate);
  }

  function initFakeNotification() {
    if (W.driftLevel < 1) return;
    every(W.driftLevel >= 2 ? 90000 : 180000, () => {
      if (!coin(0.2)) return;
      const orig = document.title;
      if (orig.startsWith('(')) return;
      document.title = '(1) ' + orig;
      after(rand(4000, 12000), () => { document.title = orig; });
    });
  }

  function initDeadPixel() {
    if (!coin(0.4)) return;
    after(rand(5000, 30000), () => {
      const pixel = document.createElement('div');
      const isRed = coin(0.3);
      pixel.style.cssText = `position:fixed;left:${rand(10, 90)}vw;top:${rand(10, 90)}vh;width:${isRed ? '3px' : '2px'};height:${isRed ? '3px' : '2px'};background:${isRed ? 'rgba(200,0,0,0.9)' : '#000'};pointer-events:none;z-index:9999;border-radius:50%;`;
      document.body.appendChild(pixel);
      after(rand(15000, 60000), () => pixel.remove());
    });
  }

  function initVignettePulse() {
    if (W.driftLevel < 2 || !coin(0.4)) return;
    const v = document.createElement('div');
    v.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:9996;opacity:0;background:radial-gradient(ellipse at center,transparent 50%,rgba(20,0,0,0.5) 100%);transition:opacity 1.5s ease;`;
    document.body.appendChild(v);
    every(30000, () => { if (!coin(0.1)) return; v.style.opacity = '1'; after(rand(2000, 5000), () => { v.style.opacity = '0'; }); });
  }

  function initTypingMimic() {
    if (W.driftLevel < 1) return;
    every(120000, () => {
      if (!coin(0.12)) return;
      const orig = document.title;
      const chars = ['SIGNAL_KAGE', 'Lars_09', 'Blank03', '???'];
      document.title = `[${chars[ri(0, chars.length)]} is typing...]`;
      after(rand(2000, 5000), () => { document.title = orig; });
    });
  }

  function initFakeLoadBar() {
    every(60000, () => {
      if (!coin(0.06)) return;
      const bar = document.createElement('div');
      bar.style.cssText = `position:fixed;top:0;left:0;height:2px;width:0%;background:rgba(200,0,0,0.6);z-index:10000;pointer-events:none;transition:width 2s ease,opacity 0.5s;`;
      document.body.appendChild(bar);
      requestAnimationFrame(() => { bar.style.width = `${rand(30, 90)}%`; });
      after(rand(1500, 3000), () => { bar.style.opacity = '0'; after(600, () => bar.remove()); });
    });
  }

  function initOneTimeText() {
    if (W.driftLevel < 1) return;
    const OT = [
      { id: 'ot_signal', text: 'we see you', dur: 1800 },
      { id: 'ot_nine', text: 'nine', dur: 120 },
      { id: 'ot_blank', text: 'do you remember 2028?', dur: 2500 },
      { id: 'ot_kage', text: '// SIGNAL_KAGE WAS HERE', dur: 3000 },
      { id: 'ot_som', text: 'som knows.', dur: 1200 },
    ];
    OT.forEach(({ id, text, dur }) => {
      if (W.seen[id] || !coin(0.3)) return;
      W.seen[id] = true;
      localStorage.setItem('_w_seen', JSON.stringify(W.seen));
      after(rand(20000, 90000), () => {
        const el = document.createElement('div');
        el.style.cssText = `position:fixed;bottom:${rand(20, 40)}%;left:50%;transform:translateX(-50%);font-family:'Space Mono',monospace;font-size:11px;color:rgba(180,0,0,0.7);letter-spacing:4px;pointer-events:none;z-index:9993;text-transform:lowercase;`;
        el.textContent = text;
        document.body.appendChild(el);
        after(dur, () => el.remove());
      });
    });
  }

  // ─────────────────────────────────────────────────────────────
  // THEME TIMING PATCH (from v2)
  // ─────────────────────────────────────────────────────────────
  function patchThemeTiming() {
    function slowDown() {
      if (typeof window.scheduleNextGlitch !== 'function') { after(300, slowDown); return; }
      const orig = window.scheduleNextGlitch;
      window.scheduleNextGlitch = function() {
        if (window.autoGlitchTimer) clearTimeout(window.autoGlitchTimer);
        const delay = window.currentTheme === 1 ? 150000 : 90000 + Math.random() * 30000;
        window.autoGlitchTimer = setTimeout(() => {
          if (window.isGlitching) return;
          window.isGlitching = true;
          const curr = window.currentTheme || 1;
          const next = curr === 1 ? [2,3,4][ri(0,3)] : (coin(0.70) ? 1 : (curr < 4 ? curr + 1 : 2));
          document.body.style.filter = 'hue-rotate(15deg) brightness(1.2)';
          document.body.style.transform = `translate(${rand(-2,2)}px,${rand(-1,1)}px)`;
          after(80, () => {
            document.body.style.filter = '';
            document.body.style.transform = '';
            if (typeof window.setTheme === 'function') window.setTheme(next, true);
            window.isGlitching = false;
            window.scheduleNextGlitch();
          });
        }, delay);
      };
      window.scheduleNextGlitch();
    }
    after(500, slowDown);
  }

  // Boot speed patch
  function patchBootSpeed() {
    function go() {
      const boot = document.getElementById('boot');
      if (!boot) return;
      const increments = Array.from(document.querySelectorAll('.loader-increment'));
      const percentEl = document.querySelector('.loader-percent');
      const loaderText = document.getElementById('loader-text-el');
      if (!increments.length && !percentEl) { boot.style.opacity='0'; after(300,()=>boot.style.display='none'); return; }
      let pct = 0, inc = 0;
      const step = () => {
        pct = Math.min(100, pct + rand(12, 22));
        if (percentEl) percentEl.textContent = Math.round(pct).toString().padStart(3,' ')+'.0%';
        const fillTo = Math.floor((pct/100)*increments.length);
        while (inc < fillTo && inc < increments.length) { increments[inc].textContent='█ '; inc++; }
        if (pct >= 100) {
          if (percentEl) percentEl.textContent='100.0%';
          increments.forEach(el=>{ if(!el.textContent.trim()) el.textContent='█ '; });
          if (loaderText) loaderText.textContent='Ready';
          after(100, ()=>{ boot.classList.add('glitch-out'); after(300,()=>boot.style.display='none'); });
        } else { after(rand(20,50), step); }
      };
      after(100, step);
    }
    if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  }

  // ─────────────────────────────────────────────────────────────
  // MAIN INIT
  // ─────────────────────────────────────────────────────────────
  function init() {
    // Theme + boot
    patchThemeTiming();
    patchBootSpeed();

    // Core
    after(500, mutateText);
    after(rand(3000,10000), injectSiharu);
    after(1000, initVisualWrongness);
    after(1500, initTimeBehavior);
    after(3000, initRareEvents);
    after(800, initOneTimeText);
    after(rand(5000,20000), initDeadPixel);
    after(rand(3000,8000), initFakeNotification);
    after(rand(3000,8000), initTypingMimic);
    after(rand(5000,20000), initFakeLoadBar);
    after(rand(5000,15000), initVignettePulse);
    after(rand(5000,15000), initGhostCursor);

    // New Section B effects
    initConsole();
    after(1000, initSubtitleGlitch);
    after(rand(5000,20000), initFakeTooltip);
    after(rand(3000,10000), initFakeSpinner);
    after(rand(2000,8000), initFontDrift);
    after(rand(5000,20000), initShadowPerson);
    after(rand(10000,40000), initWrongTimestamp);
    after(rand(10000,50000), initReadingIndicator);
    after(rand(5000,20000), initNetworkPulse);
    after(rand(5000,25000), initGhostButtonPress);
    after(rand(5000,20000), initFaviconBlink);
    after(rand(8000,30000), initWrongNumbers);
    after(rand(5000,30000), initBrokenImageFlash);
    after(rand(5000,20000), initScrollbarMutation);
    after(rand(10000,40000), initMirrorEffect);
    after(rand(5000,20000), initTitleTyping);
    after(rand(3000,10000), initScrollResistance);
    after(1000, initSelectionColorShift);
    after(1000, initFontDrift);

    // Cursor effects (desktop)
    after(500, initCursorWord);
    after(500, initCursorColorShift);
    after(500, initCursorReticle);

    // Input thoughts
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initInputThoughts);
    } else {
      after(1000, initInputThoughts);
    }

    // Mobile effects
    if (W.isMobile) {
      after(1000, initMobileGyro);
      after(500, initMobileVibration);
      after(500, initMobileOrientationWeirdness);
      after(500, initMobileScrollSnap);
      after(500, initMobileDoubleTap);
      after(500, initMobileSwipeEcho);
      after(500, initMobileThemeColor);
      after(500, initMobileTouchLinger);
      after(500, initMobilePinchStutter);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Global repeating siharu injection
  every(rand(15000, 45000), injectSiharu);

  window._wrongness = {
    driftLevel: W.driftLevel,
    visitCount: W.visitCount,
    isNight,
    isMobile: W.isMobile,
    version: 3
  };

  console.log(`%c[WRONGNESS v3] drift:${W.driftLevel} mobile:${W.isMobile} night:${isNight}`, 'color:#330000;font-family:monospace;font-size:9px');

})();
