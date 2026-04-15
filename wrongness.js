// wrongness.js — WNCORE Psychological Dissonance Engine v2
// EXPANDED: 15+ new effects added
// Subtle wrongness that makes users distrust what they saw
// Works WITHOUT modifying existing code — pure overlay/patch system

(function WrongnessEngine() {
  'use strict';

  // ── STATE ─────────────────────────────────────────────────
  const W = {
    visitCount: parseInt(localStorage.getItem('_w_vc') || '0') + 1,
    sessionStart: Date.now(),
    hour: new Date().getHours(),
    driftLevel: 0,
    seen: JSON.parse(localStorage.getItem('_w_seen') || '{}'),
  };

  localStorage.setItem('_w_vc', W.visitCount);

  W.driftLevel = W.visitCount >= 10 ? 3
    : W.visitCount >= 5 ? 2
    : W.visitCount >= 2 ? 1 : 0;

  const isNight = W.hour >= 22 || W.hour <= 4;
  const isLateNight = W.hour >= 0 && W.hour <= 3;
  if (isNight && W.driftLevel < 3) W.driftLevel = Math.min(W.driftLevel + 1, 3);

  const rand = (min, max) => Math.random() * (max - min) + min;
  const coin = (p = 0.5) => Math.random() < p;
  const randInt = (min, max) => Math.floor(rand(min, max));

  // ── 1. CONSOLE LAYER ─────────────────────────────────────
  function initConsole() {
    const LOW = [
      ['%c// signal lost', 'color: #330000; font-family: monospace'],
      ['%c// still here', 'color: #220000; font-family: monospace'],
      ['%c// you are on node 09', 'color: #440000; font-family: monospace'],
      ['%c// watching', 'color: #1a0000; font-family: monospace'],
    ];
    const MID = [
      ['%cwhy are you here', 'color: #660000; font-family: monospace; font-size: 11px'],
      ['%c0.315126', 'color: #880000; font-family: monospace; font-size: 13px'],
      ['%cmarch 31st', 'color: #770000; font-family: monospace'],
      ['%c88.7', 'color: #550000; font-family: monospace; font-size: 14px'],
    ];
    const HIGH = [
      ['%cyou saw it too, right?', 'color: #cc0000; font-family: monospace; font-size: 14px'],
      ['%cnine of them', 'color: #ff0000; font-family: monospace; font-size: 16px'],
      ['%cthe blank zone. ask yourself what happened.', 'color: #aa0000; font-family: monospace'],
      ['%cthey lied to us.', 'color: #dd0000; font-family: monospace; font-size: 13px'],
      ['%csiharu. are you there.', 'color: #ff0000; font-family: monospace; font-size: 15px; letter-spacing: 3px'],
    ];

    setTimeout(() => {
      const entry = LOW[randInt(0, LOW.length)];
      console.log(...entry);
    }, rand(2000, 6000));

    if (W.driftLevel >= 1) {
      setTimeout(() => {
        const entry = MID[randInt(0, MID.length)];
        console.log(...entry);
      }, rand(10000, 45000));

      // Console "object" that looks like a data leak
      setTimeout(() => {
        if (coin(0.4)) {
          console.log('%c[WNCORE NODE 09] Packet received:', 'color: #660000; font-family: monospace');
          console.log({ signal: '88.7', anomaly: '0.315126', ghuuls: 173, blank_zone: '2028-2031', status: 'MONITORING' });
        }
      }, rand(20000, 80000));
    }

    if (W.driftLevel >= 2 && coin(0.4)) {
      setTimeout(() => {
        const entry = HIGH[randInt(0, HIGH.length)];
        console.log(...entry);
      }, rand(30000, 120000));
    }

    if (isLateNight && coin(0.4)) {
      setTimeout(() => {
        console.log('%cS I H A R U', 'color: #ff0000; font-family: monospace; font-size: 20px; letter-spacing: 8px');
      }, rand(5000, 20000));
    }

    // NEW: console.warn that looks like a real system warning
    if (W.driftLevel >= 1 && coin(0.3)) {
      setTimeout(() => {
        console.warn('[WNCORE] Signal anomaly detected on frequency 88.7 — source: unknown');
      }, rand(15000, 60000));
    }

    // NEW: console.error that looks like a real database error
    if (W.driftLevel >= 2 && coin(0.2)) {
      setTimeout(() => {
        console.error('[Supabase] Row read anomaly — table: messages — row_id: NULL — content: [REDACTED BY BLANK_ZONE_PROTOCOL]');
      }, rand(40000, 120000));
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
    null,
    'Welcome back',
    'You\'ve been here before.',
    'You\'ve been here. Many times.',
  ];

  function mutateText() {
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
    const chosen = forms[randInt(0, forms.length)];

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
      const positions = [
        { top: rand(15, 35) + '%', left: rand(5, 20) + '%' },
        { bottom: rand(5, 20) + '%', right: rand(5, 20) + '%' },
        { top: rand(60, 85) + '%', left: rand(30, 60) + '%' },
        { top: rand(40, 60) + '%', right: rand(5, 15) + '%' },
      ];
      Object.assign(el.style, positions[randInt(0, 4)]);
      document.body.appendChild(el);
      const duration = W.driftLevel >= 3 ? rand(3000, 8000) : rand(80, 200);
      setTimeout(() => el.remove(), duration);
    }, rand(5000, 30000));
  }

  // ── 4. VISUAL WRONGNESS ───────────────────────────────────
  function initVisualWrongness() {
    if (W.driftLevel < 1) return;

    // 4.1 Micro shift
    setInterval(() => {
      if (!coin(0.15)) return;
      const candidates = Array.from(document.querySelectorAll(
        '.archive-card, .ac-card, .btn-access, .logo-siharu, .ticker-item'
      ));
      if (!candidates.length) return;
      const el = candidates[randInt(0, candidates.length)];
      const dx = (Math.random() * 3 - 1.5).toFixed(1);
      const dy = (Math.random() * 3 - 1.5).toFixed(1);
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      setTimeout(() => { el.style.transform = ''; }, rand(80, 250));
    }, 8000);

    // 4.2 Flicker text
    if (W.driftLevel >= 2 && coin(0.4)) {
      setTimeout(() => {
        const words = ['nine', '0.315126', 'the sky', 'blank zone', 'march 31', 'SIHARU', '88.7'];
        const flicker = document.createElement('div');
        flicker.textContent = words[randInt(0, words.length)];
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

    // 4.3 Opacity dip
    setInterval(() => {
      if (!coin(0.1)) return;
      const logos = document.querySelectorAll('.logo-siharu, .ticker-inner');
      if (!logos.length) return;
      const el = logos[randInt(0, logos.length)];
      el.style.opacity = '0.94';
      setTimeout(() => { el.style.opacity = ''; }, rand(60, 180));
    }, 12000);

    // 4.4 Delayed section reappear
    if (W.driftLevel >= 2 && coin(0.3)) {
      setTimeout(() => {
        const sections = document.querySelectorAll('.archive-card, .ac-card');
        if (sections.length < 2) return;
        const target = sections[randInt(0, sections.length)];
        target.style.opacity = '0';
        setTimeout(() => {
          target.style.transition = 'opacity 0.4s';
          target.style.opacity = '1';
          setTimeout(() => { target.style.transition = ''; }, 500);
        }, rand(200, 800));
      }, rand(1000, 3000));
    }

    // NEW 4.5: Random element border flash — like a table glitch
    if (W.driftLevel >= 1) {
      setInterval(() => {
        if (!coin(0.12)) return;
        const els = document.querySelectorAll('.archive-card, .ac-card, #chat-panel, .nav-link');
        if (!els.length) return;
        const el = els[randInt(0, els.length)];
        const origBorder = el.style.outline;
        el.style.outline = '1px solid rgba(255,0,0,0.4)';
        setTimeout(() => { el.style.outline = origBorder; }, rand(60, 200));
      }, 15000);
    }

    // NEW 4.6: Horizontal scan line passes down page
    if (W.driftLevel >= 2 && coin(0.3)) {
      setInterval(() => {
        if (!coin(0.08)) return;
        const line = document.createElement('div');
        line.style.cssText = `
          position: fixed;
          left: 0; top: -2px;
          width: 100vw; height: 2px;
          background: rgba(255,0,0,0.15);
          pointer-events: none;
          z-index: 9998;
          transition: top 0.8s linear;
        `;
        document.body.appendChild(line);
        requestAnimationFrame(() => {
          line.style.top = '100vh';
        });
        setTimeout(() => line.remove(), 900);
      }, 20000);
    }

    // NEW 4.7: Page momentarily tilts 0.3 degrees
    if (W.driftLevel >= 2 && coin(0.2)) {
      setInterval(() => {
        if (!coin(0.05)) return;
        document.body.style.transform = `rotate(${(Math.random() * 0.6 - 0.3).toFixed(2)}deg)`;
        document.body.style.transition = 'transform 0.2s ease';
        setTimeout(() => {
          document.body.style.transform = '';
          setTimeout(() => { document.body.style.transition = ''; }, 300);
        }, rand(100, 300));
      }, 25000);
    }

    // NEW 4.8: Color temperature shift — everything goes slightly red for a moment
    if (W.driftLevel >= 3 && coin(0.25)) {
      setInterval(() => {
        if (!coin(0.06)) return;
        document.documentElement.style.filter = 'saturate(1.2) sepia(0.1)';
        setTimeout(() => { document.documentElement.style.filter = ''; }, rand(300, 800));
      }, 30000);
    }
  }

  // ── 5. NAVIGATION WRONGNESS ───────────────────────────────
  function initNavWrongness() {
    if (W.driftLevel < 1) return;

    // 5.1 False "visited" badge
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

    // NEW 5.2: Cursor briefly changes to crosshair
    if (W.driftLevel >= 2 && coin(0.2)) {
      setInterval(() => {
        if (!coin(0.05)) return;
        document.body.style.cursor = 'crosshair';
        setTimeout(() => { document.body.style.cursor = ''; }, rand(500, 1500));
      }, 40000);
    }

    // NEW 5.3: Scrollbar briefly appears on an element that doesn't need it
    if (W.driftLevel >= 1 && coin(0.3)) {
      setTimeout(() => {
        const els = document.querySelectorAll('.archive-card, .ac-card, main, section');
        if (!els.length) return;
        const el = els[randInt(0, els.length)];
        const orig = el.style.overflow;
        el.style.overflow = 'scroll';
        setTimeout(() => { el.style.overflow = orig; }, rand(200, 600));
      }, rand(10000, 40000));
    }
  }

  // ── 6. CONTRADICTION ENGINE ───────────────────────────────
  function initContradictions() {
    if (W.driftLevel < 2) return;

    const CONTRADICTIONS = [
      { key: 'last-updated', values: ['Last updated: March', 'Last updated: Never', 'Last updated: —'] },
      { key: 'visitors', values: ['173 survivors online', '0 survivors online', 'unknown survivors online'] },
    ];

    CONTRADICTIONS.forEach(({ key, values }) => {
      const stored = parseInt(W.seen[key] || '0');
      const nextIdx = (stored + 1) % values.length;
      W.seen[key] = nextIdx;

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
      { id: 'ot_kage', text: '// SIGNAL_KAGE WAS HERE', duration: 3000 },
      { id: 'ot_som', text: 'som knows.', duration: 1200 },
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
    const NIGHT_TITLES = [
      '0.315126', 'NINE', 'SIHARU', 'THE SKY KNEW',
      'MARCH 31ST', '88.7 FM', 'BLANK ZONE', 'NODE 09',
    ];

    // Title glitches — run at all drift levels, more at night
    const titleProb = isLateNight ? 0.25 : isNight ? 0.12 : (W.driftLevel >= 2 ? 0.06 : 0);
    if (titleProb > 0) {
      setInterval(() => {
        if (!coin(titleProb)) return;
        const orig = document.title;
        document.title = NIGHT_TITLES[randInt(0, NIGHT_TITLES.length)];
        setTimeout(() => { document.title = orig; }, rand(1500, 4000));
      }, isLateNight ? 25000 : 40000);
    }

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

  // ── 9. RARE EVENTS ───────────────────────────────────────
  function initRareEvents() {
    if (!coin(0.02)) return;

    const RARE_EVENTS = [
      () => {
        const body = document.body;
        body.style.filter = 'hue-rotate(5deg) saturate(1.1)';
        setTimeout(() => { body.style.filter = ''; }, rand(200, 600));
      },
      () => {
        console.log('%c...', 'color: #ff0000; font-size: 20px; font-family: monospace');
        setTimeout(() => {
          console.log('%cyou are not supposed to be reading this', 'color: #cc0000; font-family: monospace');
        }, 1000);
      },
      () => {
        const link = document.querySelector("link[rel*='icon']");
        if (!link) return;
        const orig = link.href;
        link.href = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📶</text></svg>';
        setTimeout(() => { link.href = orig; }, rand(3000, 8000));
      },
    ];

    const event = RARE_EVENTS[randInt(0, RARE_EVENTS.length)];
    setTimeout(event, rand(10000, 60000));
  }

  // ── 10. NEW: GHOST CURSOR TRAIL ─────────────────────────
  // At drift 2+, cursor leaves very faint red ghost trails for a few seconds
  function initGhostCursor() {
    if (W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    let trailActive = false;

    function activateTrail() {
      if (trailActive) return;
      trailActive = true;

      const onMove = (e) => {
        const dot = document.createElement('div');
        dot.style.cssText = `
          position: fixed;
          left: ${e.clientX - 2}px;
          top: ${e.clientY - 2}px;
          width: 4px; height: 4px;
          border-radius: 50%;
          background: rgba(200,0,0,0.18);
          pointer-events: none;
          z-index: 9997;
          transition: opacity 0.8s;
        `;
        document.body.appendChild(dot);
        setTimeout(() => { dot.style.opacity = '0'; }, 50);
        setTimeout(() => dot.remove(), 900);
      };

      document.addEventListener('mousemove', onMove);

      // Only active for 10-20 seconds, then turns off
      setTimeout(() => {
        document.removeEventListener('mousemove', onMove);
        trailActive = false;
      }, rand(10000, 20000));
    }

    // Activate once after a while
    setTimeout(activateTrail, rand(30000, 90000));

    // Activate again later
    setTimeout(activateTrail, rand(120000, 300000));
  }

  // ── 11. NEW: FAKE NOTIFICATION BADGE ────────────────────
  // Page title gets "(1) " prefix momentarily, like you have an unread message
  function initFakeNotification() {
    if (W.driftLevel < 1) return;

    const interval = W.driftLevel >= 2 ? 90000 : 180000;

    setInterval(() => {
      if (!coin(0.2)) return;
      const orig = document.title;
      if (orig.startsWith('(')) return; // Already has one
      document.title = '(1) ' + orig;
      setTimeout(() => { document.title = orig; }, rand(4000, 12000));
    }, interval);
  }

  // ── 12. NEW: DEAD PIXEL SIMULATION ──────────────────────
  // A tiny black or red dot appears fixed to the screen, then vanishes
  function initDeadPixel() {
    if (W.driftLevel < 1) return;
    if (!coin(0.4)) return;

    setTimeout(() => {
      const pixel = document.createElement('div');
      const isRed = coin(0.3);
      pixel.style.cssText = `
        position: fixed;
        left: ${rand(10, 90)}vw;
        top: ${rand(10, 90)}vh;
        width: ${isRed ? '3px' : '2px'};
        height: ${isRed ? '3px' : '2px'};
        background: ${isRed ? 'rgba(200,0,0,0.9)' : '#000'};
        pointer-events: none;
        z-index: 9999;
        border-radius: 50%;
      `;
      document.body.appendChild(pixel);

      // Stays for a long time (like a real dead pixel), then "fixes itself"
      const duration = rand(15000, 60000);
      setTimeout(() => pixel.remove(), duration);
    }, rand(5000, 30000));
  }

  // ── 13. NEW: SELECTION INTERFERENCE ─────────────────────
  // If user tries to select text, the selection briefly clears then comes back
  function initSelectionInterference() {
    if (W.driftLevel < 2) return;
    if (!coin(0.3)) return;

    document.addEventListener('selectstart', () => {
      if (!coin(0.15)) return;
      setTimeout(() => {
        if (window.getSelection) window.getSelection().removeAllRanges();
      }, rand(200, 600));
    });
  }

  // ── 14. NEW: GHOST MESSAGE IN CHAT ──────────────────────
  // Briefly inserts a "ghost" row in the chat messages div, then removes it
  function initGhostChatMessage() {
    if (W.driftLevel < 2) return;

    const GHOST_MSGS = [
      { user: '---', text: '...' },
      { user: 'SIGNAL_KAGE', text: 'nine' },
      { user: '???', text: 'you shouldn\'t be here' },
      { user: 'BLANK_NODE', text: '0.315126' },
      { user: '---', text: 'march 31st' },
    ];

    setTimeout(() => {
      setInterval(() => {
        if (!coin(0.08)) return;

        const chatEl = document.getElementById('chat-messages');
        if (!chatEl) return;

        const msg = GHOST_MSGS[randInt(0, GHOST_MSGS.length)];

        const wrap = document.createElement('div');
        wrap.style.cssText = 'opacity: 0; transition: opacity 0.3s; align-self: flex-start; max-width: 88%;';

        const bubble = document.createElement('div');
        bubble.style.cssText = `
          padding: 6px 9px;
          background: rgba(30,0,0,0.4);
          border: 1px solid rgba(100,0,0,0.3);
          border-radius: 3px;
          border-bottom-left-radius: 0;
        `;

        const sender = document.createElement('div');
        sender.style.cssText = 'font-size: 0.35rem; color: #550000; letter-spacing: 1px; margin-bottom: 2px; font-family: Space Mono, monospace;';
        sender.textContent = msg.user;

        const text = document.createElement('div');
        text.style.cssText = 'font-size: 0.55rem; color: rgba(150,50,50,0.7); font-family: Space Mono, monospace; letter-spacing: 1px;';
        text.textContent = msg.text;

        bubble.appendChild(sender);
        bubble.appendChild(text);
        wrap.appendChild(bubble);
        chatEl.appendChild(wrap);
        chatEl.scrollTop = chatEl.scrollHeight;

        // Fade in, then fade out and remove
        requestAnimationFrame(() => { wrap.style.opacity = '0.6'; });
        setTimeout(() => {
          wrap.style.opacity = '0';
          setTimeout(() => wrap.remove(), 400);
        }, rand(800, 2000));

      }, 45000);
    }, rand(60000, 180000));
  }

  // ── 15. NEW: SCREEN EDGE VIGNETTE PULSE ─────────────────
  // Screen edges briefly darken, like something is closing in
  function initVignettePulse() {
    if (W.driftLevel < 2) return;
    if (!coin(0.4)) return;

    const vignette = document.createElement('div');
    vignette.id = '_w_vignette';
    vignette.style.cssText = `
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 9996;
      opacity: 0;
      background: radial-gradient(ellipse at center, transparent 50%, rgba(20,0,0,0.5) 100%);
      transition: opacity 1.5s ease;
    `;
    document.body.appendChild(vignette);

    setInterval(() => {
      if (!coin(0.1)) return;
      vignette.style.opacity = '1';
      setTimeout(() => { vignette.style.opacity = '0'; }, rand(2000, 5000));
    }, 30000);
  }

  // ── 16. NEW: TYPING SOUND MIMIC ─────────────────────────
  // Document title briefly shows "[typing...]" when AI would be "composing"
  function initTypingMimic() {
    if (W.driftLevel < 1) return;

    setInterval(() => {
      if (!coin(0.12)) return;
      const orig = document.title;
      const chars = ['SIGNAL_KAGE', 'Lars_09', 'Blank03', '???'];
      const who = chars[randInt(0, chars.length)];
      document.title = `[${who} is typing...]`;
      setTimeout(() => { document.title = orig; }, rand(2000, 5000));
    }, 120000);
  }

  // ── 17. NEW: SCROLLBAR COLOR BLEED ──────────────────────
  // Injects a style that makes scrollbars briefly red
  function initScrollbarBleed() {
    if (W.driftLevel < 1) return;
    if (!coin(0.3)) return;

    setTimeout(() => {
      const style = document.createElement('style');
      style.id = '_w_scrollbar';
      style.textContent = `
        ::-webkit-scrollbar-thumb { background: #440000 !important; }
        ::-webkit-scrollbar-track { background: #0a0000 !important; }
      `;
      document.head.appendChild(style);

      // Remove after a few seconds
      setTimeout(() => {
        style.remove();
      }, rand(3000, 8000));
    }, rand(10000, 40000));
  }

  // ── 18. NEW: FAKE LOADING BAR ────────────────────────────
  // A thin red line at the top of the page, like a page is loading
  function initFakeLoadBar() {
    if (W.driftLevel < 1) return;
    if (!coin(0.3)) return;

    setInterval(() => {
      if (!coin(0.06)) return;

      const bar = document.createElement('div');
      bar.style.cssText = `
        position: fixed;
        top: 0; left: 0;
        height: 2px;
        width: 0%;
        background: rgba(200,0,0,0.6);
        z-index: 10000;
        pointer-events: none;
        transition: width 2s ease, opacity 0.5s;
      `;
      document.body.appendChild(bar);

      requestAnimationFrame(() => {
        bar.style.width = `${rand(30, 90)}%`;
      });

      setTimeout(() => {
        bar.style.opacity = '0';
        setTimeout(() => bar.remove(), 600);
      }, rand(1500, 3000));

    }, 60000);
  }

  // ── 19. NEW: ZERO-WIDTH CHARACTER INJECTION ──────────────
  // Inserts invisible zero-width chars into random text nodes
  // Makes copy-pasted text look wrong, subtly undermines trust
  function initZeroWidthInjection() {
    if (W.driftLevel < 3) return;
    if (!coin(0.2)) return;

    setTimeout(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let injected = 0;
      while (walker.nextNode() && injected < 3) {
        const node = walker.currentNode;
        if (!node.parentElement) continue;
        if (['SCRIPT','STYLE','INPUT','TEXTAREA'].includes(node.parentElement.tagName)) continue;
        const txt = node.textContent;
        if (txt.length < 5) continue;
        const pos = randInt(1, txt.length - 1);
        node.textContent = txt.slice(0, pos) + '\u200b' + txt.slice(pos);
        injected++;
      }
    }, rand(20000, 60000));
  }

  // ── 20. NEW: ELEMENT ECHO ────────────────────────────────
  // A very faint copy of a card appears slightly offset behind the real one
  function initElementEcho() {
    if (W.driftLevel < 2) return;
    if (!coin(0.25)) return;

    setTimeout(() => {
      const cards = document.querySelectorAll('.archive-card, .ac-card');
      if (!cards.length) return;
      const target = cards[randInt(0, cards.length)];
      const rect = target.getBoundingClientRect();

      const echo = target.cloneNode(true);
      echo.style.cssText = `
        position: fixed;
        top: ${rect.top + 4}px;
        left: ${rect.left + 4}px;
        width: ${rect.width}px;
        height: ${rect.height}px;
        opacity: 0.04;
        pointer-events: none;
        z-index: 1;
        filter: blur(1px) saturate(0.5);
        transform: none;
      `;
      document.body.appendChild(echo);
      setTimeout(() => echo.remove(), rand(3000, 8000));
    }, rand(15000, 60000));
  }

  // ── 10. THEME PERSISTENCE FIX ────────────────────────────
  function patchThemeTiming() {
    function slowDown() {
      if (typeof window.scheduleNextGlitch === 'function') {
        const orig = window.scheduleNextGlitch;
        window.scheduleNextGlitch = function() {
          if (window.autoGlitchTimer) clearTimeout(window.autoGlitchTimer);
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
            next = [2, 3, 4][randInt(0, 3)];
          } else {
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

        window.scheduleNextGlitch();
        console.log('[wrongness] Theme timing patched ✓');
      } else {
        setTimeout(slowDown, 300);
      }
    }
    setTimeout(slowDown, 500);
  }

  // ── 11. BOOT SPEED FIX ───────────────────────────────────
  function patchBootSpeed() {
    function accelerateBoot() {
      const boot = document.getElementById('boot');
      if (!boot) return;

      const increments = Array.from(document.querySelectorAll('.loader-increment'));
      const percentEl = document.querySelector('.loader-percent');
      const loaderText = document.getElementById('loader-text-el');

      if (!increments.length && !percentEl) {
        boot.style.opacity = '0';
        setTimeout(() => { boot.style.display = 'none'; }, 300);
        return;
      }

      let pct = 0;
      let inc = 0;
      const step = () => {
        pct = Math.min(100, pct + rand(12, 22));
        if (percentEl) percentEl.textContent = Math.round(pct).toString().padStart(3, ' ') + '.0%';

        const fillTo = Math.floor((pct / 100) * increments.length);
        while (inc < fillTo && inc < increments.length) {
          increments[inc].textContent = '█ ';
          inc++;
        }

        if (pct >= 100) {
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

    // Core effects
    setTimeout(mutateText, 500);
    setTimeout(injectSiharu, rand(3000, 10000));
    setTimeout(initVisualWrongness, 1000);
    setTimeout(initNavWrongness, 2000);
    setTimeout(initContradictions, 800);
    setTimeout(initOneTimeText, 3000);
    setTimeout(initTimeBehavior, 1500);
    setTimeout(initRareEvents, 5000);

    // New effects
    setTimeout(initGhostCursor, rand(5000, 15000));
    setTimeout(initFakeNotification, rand(2000, 8000));
    setTimeout(initDeadPixel, rand(3000, 12000));
    setTimeout(initSelectionInterference, 1000);
    setTimeout(initGhostChatMessage, rand(8000, 20000));
    setTimeout(initVignettePulse, rand(5000, 15000));
    setTimeout(initTypingMimic, rand(3000, 8000));
    setTimeout(initScrollbarBleed, rand(10000, 30000));
    setTimeout(initFakeLoadBar, rand(5000, 20000));
    setTimeout(initZeroWidthInjection, rand(15000, 45000));
    setTimeout(initElementEcho, rand(10000, 30000));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window._wrongness = { driftLevel: W.driftLevel, visitCount: W.visitCount, isNight, version: 2 };

})();
