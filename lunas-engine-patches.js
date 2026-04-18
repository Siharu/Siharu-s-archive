// ══════════════════════════════════════════════════════════════
// LUNAS ENGINE PATCHES — lunas-engine-patches.js
// Drop this AFTER all other scripts on every page
// Handles: scanner triggers, login patches, gallery lore,
//          KAGE aggressive mode, world state panel,
//          audio easter egg, text selection response,
//          community board, gallery red flash, discord widget
// ══════════════════════════════════════════════════════════════

(function LunasEngine() {
  'use strict';

  // ══════════════════════════════════════════════════════════════
  // 1. SCANNER TRIGGER — ticker flash after login
  // ══════════════════════════════════════════════════════════════
  function flashScannerTicker() {
    const inner = document.getElementById('ticker-inner');
    if (!inner) return;
    // Inject a special item at the start
    const item = document.createElement('span');
    item.className = 'ticker-item';
    item.style.cssText = 'color:#ff0000;font-weight:bold;animation:none;';
    item.textContent = '📡 TUNE TO 88.7 — WNCORE FREQUENCY SCANNER ACTIVE ◆ ';
    inner.insertBefore(item, inner.firstChild);
    // Remove after 30s
    setTimeout(() => item.remove(), 30000);
  }

  // Patch the login success function in index.html
  const origLoginSuccess = window.loginSuccess;
  if (origLoginSuccess) {
    window.loginSuccess = function() {
      origLoginSuccess.apply(this, arguments);
      setTimeout(flashScannerTicker, 800);
      if (typeof window.awardLogin === 'function') window.awardLogin();
    };
  }

  // Also fire if wncore_authenticated gets set
  const _origSetItem = localStorage.setItem.bind(localStorage);
  // Watch for auth set
  window.addEventListener('storage', (e) => {
    if (e.key === 'wncore_authenticated' && e.newValue === 'true') {
      setTimeout(flashScannerTicker, 800);
    }
  });

  // ══════════════════════════════════════════════════════════════
  // 2. TRIPLE-CLICK TV → SCANNER (index.html)
  // ══════════════════════════════════════════════════════════════
  function patchTVScanner() {
    const tv = document.getElementById('retro-tv');
    if (!tv) return;
    let clickCount = 0, clickTimer;
    tv.addEventListener('click', (e) => {
      clickCount++;
      clearTimeout(clickTimer);
      clickTimer = setTimeout(() => { clickCount = 0; }, 600);
      if (clickCount >= 3) {
        clickCount = 0;
        clearTimeout(clickTimer);
        if (typeof createSignalScanner === 'function') createSignalScanner();
      }
    });
  }

  // ══════════════════════════════════════════════════════════════
  // 3. SIGNAL TV HOVER SECRET (stories.html)
  // ══════════════════════════════════════════════════════════════
  function patchStoryTVHover() {
    const tv = document.getElementById('story-tv');
    const badge = tv?.querySelector('.stv-badge');
    if (!tv || !badge) return;

    let hoverTimer = null;
    let secretShown = false;

    tv.addEventListener('mouseenter', () => {
      hoverTimer = setTimeout(() => {
        if (secretShown) return;
        secretShown = true;
        // Show secret button
        const secret = document.createElement('button');
        secret.id = 'stv-secret-scanner';
        secret.style.cssText = `
          position: fixed;
          left: 80px;
          bottom: 80px;
          z-index: 300;
          background: #040000;
          border: 1px solid #cc0000;
          color: #cc0000;
          font-family: 'Space Mono', monospace;
          font-size: 0.35rem;
          padding: 5px 10px;
          letter-spacing: 2px;
          cursor: pointer;
          animation: stv-secret-fade 0.5s ease;
        `;
        secret.textContent = '📡 88.7 SCANNER';
        secret.title = 'Open frequency scanner';
        const style = document.createElement('style');
        style.textContent = '@keyframes stv-secret-fade {from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:translateX(0)}}';
        document.head.appendChild(style);
        document.body.appendChild(secret);
        secret.addEventListener('click', () => {
          if (typeof createSignalScanner === 'function') createSignalScanner();
          secret.remove();
        });
        // Auto-hide after 8s
        setTimeout(() => { secret?.remove(); secretShown = false; }, 8000);
      }, 3000);
    });

    tv.addEventListener('mouseleave', () => {
      clearTimeout(hoverTimer);
    });
  }

  // ══════════════════════════════════════════════════════════════
  // 4. GALLERY LORE — inject data-lore attributes invisibly
  // ══════════════════════════════════════════════════════════════
  const GALLERY_LORE = {
    'DAWNING SUNSET': 'the last sunset before the Obsedia rain turned the sky black.',
    'DEATH IN THE MORNING': 'Photographed by Mateo_23, Day 47. The Bhromito leave no bodies. Only this.',
    'DREAM': 'nine figures at the edge of something that might be water, might be sky.',
    'EVER LASTING PARADISE 2': 'No record of who took it.',
    'HAPPY BIRTHDAY KAT': 'The last photograph taken before the signal scrambled every camera in the northern districts.',
    'HARD LIFE': 'Ingrid.05 transmitted this from the German border on Day 33',
    'HER VIEW': 'Anne\'s face. Photographed by Som before March 25th. He cannot stop looking at it.',
    'MINDSPACE': 'Recovered from a corrupted drive in the Blank Zone archive. No creator identified. Timestamp: 2029.',
    'MURMURATION': 'The Great Migration photographed mid-flight. The birds know something. They have always known.',
    'NIBIUS': 'Earth does not look the same after the black rain started. Are we still on Earth?.',
    'PRIMO': 'A cute fluffy dog. Who\'s dog you ask? Yuki.12 was the photographer. She likes them doggos.',
    'SCROCHING': 'The summer that made every single Skorks die off.',
    'SERPHIRIC BLOOM': 'Events from a dream where I saw a meteor broke down and burst into a great blue haze.',
    'STRANGERS': 'Node 09 received this with no sender information. The faces are not recognizable. The location is not identifiable. It arrived on 88.7.',
    'THE STRANGE DREAMS': 'Documented dream imagery consistent across fourteen unconnected survivors who have never met. The shape appears in all of them.',
  };

  function injectGalleryLore() {
    const cards = document.querySelectorAll('.art-card');
    cards.forEach(card => {
      const span = card.querySelector('span');
      if (!span) return;
      const title = span.textContent.trim().toUpperCase();
      const lore = GALLERY_LORE[title];
      if (lore) {
        card.setAttribute('data-lore', lore);
        // Inject lore display on hover
        if (!card.querySelector('.lore-tag')) {
          const lt = document.createElement('div');
          lt.className = 'lore-tag';
          lt.style.cssText = `
            position: absolute;
            bottom: 28px;
            left: 0; right: 0;
            background: rgba(5,0,0,0.92);
            color: #553333;
            font-family: 'Space Mono', monospace;
            font-size: 0.35rem;
            padding: 6px 10px;
            letter-spacing: 0.5px;
            line-height: 1.6;
            transform: translateY(100%);
            transition: transform 0.3s;
            border-top: 1px solid #1a0000;
          `;
          lt.textContent = lore;
          card.style.overflow = 'hidden';
          card.style.position = 'relative';
          card.appendChild(lt);
          card.addEventListener('mouseenter', () => { lt.style.transform = 'translateY(0)'; });
          card.addEventListener('mouseleave', () => { lt.style.transform = 'translateY(100%)'; });
        }
      }
    });
  }

  // ══════════════════════════════════════════════════════════════
  // 5. GALLERY SECRET IMAGES — lore overlay + flip codes
  // ══════════════════════════════════════════════════════════════
  const GALLERY_SECRETS = {
    'NIBIUS': {
      lore: 'Something about the way it moves suggests it is not fully here. Node 09 has been tracking this entity since Day 91. It does not appear in the same location twice.',
      code: 'N1B1',
      reward: 'NIBIUS CLASSIFIED: The entity at coordinates 47.4979° N, 19.0402° E is logged as Anomaly-7. It has been seen near every major WNCORE relay. It is not a coincidence.',
    },
    'MURMURATION': {
      lore: 'The birds follow a path that matches the signal route of 88.7 FM. This has been verified independently by three ornithologists who have since gone silent.',
      code: 'MRM8',
      reward: 'MURMURATION CLASSIFIED: The Great Migration route overlaps precisely with the Obsedia rain distribution map. Something is guiding them.',
    },
    'THE STRANGE DREAMS': {
      lore: 'Fourteen survivors. Zero connection. One dream. The shape they all describe is not a place that exists in any satellite record. It exists in the Blank Zone.',
      code: 'DR3M',
      reward: 'DREAM CLASSIFIED: The shape is the Moon Dome, seen from below the lunar surface. No survivor has been to the Moon. The dream is a transmission.',
    },
  };

  function injectGallerySecrets() {
    const cards = document.querySelectorAll('.art-card');
    cards.forEach(card => {
      const span = card.querySelector('span');
      if (!span) return;
      const title = span.textContent.trim().toUpperCase();
      const secret = GALLERY_SECRETS[title];
      if (!secret) return;

      card.addEventListener('click', (e) => {
        e.stopPropagation(); // don't open fullscreen viewer yet
        if (document.getElementById('gallery-secret-overlay')) return;

        const ov = document.createElement('div');
        ov.id = 'gallery-secret-overlay';
        ov.style.cssText = `
          position: fixed;
          inset: 0;
          z-index: 9500;
          background: rgba(0,0,0,0.97);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          font-family: 'Space Mono', monospace;
        `;
        ov.innerHTML = `
          <div style="width:min(500px,96vw);background:#040000;border:1px solid #440000;border-top:3px solid #cc0000;">
            <div style="padding:16px 18px;background:#080000;border-bottom:1px solid #1a0000;display:flex;justify-content:space-between;">
              <span style="font-size:.44rem;color:#cc0000;letter-spacing:2px;">⚡ CLASSIFIED FRAGMENT — ${title}</span>
              <button onclick="document.getElementById('gallery-secret-overlay').remove()" style="background:transparent;border:none;color:#440000;font-size:.6rem;cursor:pointer;">✕</button>
            </div>
            <div style="padding:20px 18px;">
              <div style="font-size:.5rem;color:#664444;line-height:1.8;margin-bottom:16px;border-left:2px solid #330000;padding-left:12px;">${secret.lore}</div>
              <div style="background:#000;border:1px solid #1a0000;padding:12px;text-align:center;">
                <div style="font-size:.34rem;color:#330000;letter-spacing:2px;margin-bottom:6px;">FLIP PHONE DECODER CODE</div>
                <div style="font-size:.8rem;color:#cc0000;letter-spacing:6px;">${secret.code}</div>
                <div style="font-size:.32rem;color:#220000;margin-top:6px;letter-spacing:1px;">Enter this in the decoder for the full transmission</div>
              </div>
            </div>
          </div>
        `;
        document.body.appendChild(ov);
        ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });

        // Add the code to flip phone system
        if (window.FLIP_CODES) {
          window.FLIP_CODES[secret.code] = { title: title + ' — CLASSIFIED', text: secret.reward };
        }

        // Award clearance
        if (typeof window.awardClearance === 'function') {
          window.awardClearance('gallery_secret_' + title.toLowerCase().replace(/\s/g, '_'));
        }
      }, { capture: true });
    });
  }

  // ══════════════════════════════════════════════════════════════
  // 6. AGGRESSIVE SIGNAL_KAGE MODE
  // ══════════════════════════════════════════════════════════════
  const KAGE_DIRECT = [
    (u) => `${u}. you found this place.`,
    (u) => `${u}. we see everyone who connects to 88.7.`,
    (u) => `the blank zone. ask yourself what happened between 2028 and 2031.`,
    (u) => `${u}. the nine people. only one person remembers them. do you understand what that means.`,
    (u) => `you are reading the newspaper. the signal chronicle. note what it does not say.`,
    (u) => `${u}. you just read about som. or about the sky. the archive noticed.`,
  ];

  async function postKageDirect(username, msgIndex) {
    if (!window.sb) return;
    const lines = KAGE_DIRECT[msgIndex] ? [KAGE_DIRECT[msgIndex](username)] : [];
    for (const content of lines) {
      try {
        await window.sb.from('messages').insert({
          room_id: 'global', username: 'SIGNAL_KAGE', content,
          is_ai: true, flag: '📶', created_at: new Date().toISOString()
        });
      } catch {}
      await new Promise(r => setTimeout(r, 3000));
    }
  }

  function initAggressiveKage() {
    const username = localStorage.getItem('chat_user') || 'anonymous';
    if (sessionStorage.getItem('kage_fired_1')) return;
    sessionStorage.setItem('kage_fired_1', '1');

    // Fire within 90s of page load
    const delay = 30000 + Math.random() * 60000;
    setTimeout(() => postKageDirect(username, 0), delay);
    setTimeout(() => postKageDirect(username, 1), delay + 4500);

    // Newspaper page: extra message
    if (window.location.pathname.includes('newspaper')) {
      setTimeout(() => postKageDirect(username, 4), delay + 10000);
    }

    // Chapters page: chapter-specific message
    if (window.location.pathname.includes('chapters')) {
      setTimeout(() => postKageDirect(username, 5), delay + 10000);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // 7. WORLD STATE PANEL (all pages except index.html, stories.html, chapters.html)
  // ══════════════════════════════════════════════════════════════
  function initWorldStatePanel() {
    // Don't show on index.html, stories.html, or chapters.html
    if (window.location.pathname === '/' || window.location.pathname.endsWith('index.html') || 
        window.location.pathname.endsWith('stories.html') || window.location.pathname.endsWith('chapters.html')) return;
    if (document.getElementById('world-state-panel')) return;
    const panel = document.createElement('div');
    panel.id = 'world-state-panel';
    panel.style.cssText = `
      position: fixed;
      top: calc(var(--header-h, 76px) + 8px);
      right: 16px;
      z-index: 400;
      background: rgba(4,0,0,0.92);
      border: 1px solid #1a0000;
      border-left: 2px solid #cc0000;
      font-family: 'Space Mono', monospace;
      font-size: 0.3rem;
      color: #440000;
      letter-spacing: 1px;
      padding: 6px 10px;
      line-height: 1.9;
      min-width: 130px;
      display: none;
      pointer-events: none;
    `;
    panel.innerHTML = `
      <div style="color:#330000;letter-spacing:2px;margin-bottom:4px;font-size:.26rem;">// WORLD STATE</div>
      <div>DAY: <span id="ws-day" style="color:#550000;">—</span></div>
      <div>OBSEDIA: <span id="ws-obs" style="color:#550000;">—</span></div>
      <div>GHUULS: <span id="ws-ghuul" style="color:#550000;">—</span></div>
    `;
    document.body.appendChild(panel);

    async function loadWS() {
      if (!window.sb) return;
      try {
        const { data } = await window.sb.from('world_state').select('*').limit(1).single();
        if (!data) return;
        const d = document.getElementById('ws-day');
        const o = document.getElementById('ws-obs');
        const g = document.getElementById('ws-ghuul');
        if (d) d.textContent = data.day || '180';
        if (o) {
          o.textContent = data.obsedia ? 'ACTIVE' : 'INACTIVE';
          o.style.color = data.obsedia ? '#cc0000' : '#330000';
        }
        if (g) g.textContent = data.ghuuls || '173';
        panel.style.display = 'block';
      } catch {}
    }

    // Only show if authenticated
    if (localStorage.getItem('wncore_authenticated') === 'true') {
      loadWS();
      // Subscribe to realtime updates
      const waitSB = setInterval(() => {
        if (!window.sb) return;
        clearInterval(waitSB);
        loadWS();
        window.sb.channel('world_state_panel')
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'world_state' },
            () => loadWS()
          ).subscribe();
        // Refresh every 5min
        setInterval(loadWS, 5 * 60 * 1000);
      }, 1000);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // 8. 88.7 AUDIO EASTER EGG
  // ══════════════════════════════════════════════════════════════
  window._88_7_audio_played = false;

  function play887Audio() {
    if (window._88_7_audio_played) return;
    window._88_7_audio_played = true;

    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const freq = 88.7;

    // 3 second sine wave
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 2.8);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 3);

    // Morse for "NINE": -. .. -. .
    // N = -. (dash dot) I = .. (dot dot) N = -. (dash dot) E = . (dot)
    const MORSE_NINE = [
      [true, 0.15], [false, 0.05], [true, 0.05], [false, 0.15], // N
      [true, 0.05], [false, 0.05], [true, 0.05], [false, 0.15], // I
      [true, 0.15], [false, 0.05], [true, 0.05], [false, 0.15], // N
      [true, 0.05], [false, 0.3],                                // E
    ];

    let t = ctx.currentTime + 3.3;
    MORSE_NINE.forEach(([on, dur]) => {
      if (on) {
        const m = ctx.createOscillator();
        const mg = ctx.createGain();
        m.connect(mg);
        mg.connect(ctx.destination);
        m.type = 'sine';
        m.frequency.value = freq;
        mg.gain.setValueAtTime(0.12, t);
        m.start(t);
        m.stop(t + dur);
      }
      t += dur;
    });

    console.log('%c// 88.7 FM — morse transmission: NINE', 'color:#cc0000;font-family:monospace;font-size:11px');
    if (typeof window.awardClearance === 'function') {
      window.awardClearance('frequency_88.7_audio');
    }
  }

  // Patch the existing scanner to fire audio when exactly at 88.7
  function patchScannerAudio() {
    const dial = document.getElementById('freq-dial');
    if (!dial) return;
    dial.addEventListener('input', (e) => {
      const v = parseFloat(e.target.value);
      if (Math.abs(v - 88.7) < 0.2 && !window._88_7_audio_played) {
        play887Audio();
      }
    });
  }

  // ══════════════════════════════════════════════════════════════
  // 9. TEXT SELECTION RESPONSE (chapters.html)
  // ══════════════════════════════════════════════════════════════
  function initTextSelectionResponse() {
    const body = document.getElementById('ch-body');
    if (!body) return;

    const TRIGGER_WORDS = ['sky', 'nine', 'anne', 'Sky', 'Nine', 'Anne'];

    document.addEventListener('selectionchange', () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;
      const text = sel.toString().toLowerCase();
      const hit = TRIGGER_WORDS.some(w => text.includes(w.toLowerCase()));
      if (hit) {
        body.classList.add('text-respond');
        console.log('%c// the archive noticed what you read', 'color:#550000;font-family:monospace;font-size:9px');
        setTimeout(() => body.classList.remove('text-respond'), 2000);
      }
    });

    // Inject the CSS class
    const style = document.createElement('style');
    style.textContent = `
      #ch-body.text-respond {
        text-shadow: 0 0 6px rgba(200,0,0,0.35);
        letter-spacing: 0.04em;
        transition: text-shadow 0.3s, letter-spacing 0.3s;
      }
      #ch-body {
        transition: text-shadow 0.5s, letter-spacing 0.5s;
      }
    `;
    document.head.appendChild(style);
  }

  // ══════════════════════════════════════════════════════════════
  // 10. GALLERY RED FLASH — 3 random images, 2-frame red flash
  // ══════════════════════════════════════════════════════════════
  function initGalleryRedFlash() {
    const cards = Array.from(document.querySelectorAll('.art-card'));
    if (cards.length < 3) return;

    // Pick 3 random
    const shuffled = cards.sort(() => Math.random() - 0.5).slice(0, 3);

    shuffled.forEach(card => {
      const img = card.querySelector('img');
      if (!img) return;

      const origSrc = img.src;
      // Create solid red 1x1 data URI
      const redSrc = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1" fill="%23cc0000"/></svg>';

      setInterval(() => {
        img.src = redSrc;
        console.log('%c// you saw that', 'color:#cc0000;font-family:monospace;font-size:9px');
        // 2 frames ≈ 33ms at 60fps
        setTimeout(() => { img.src = origSrc; }, 33);
      }, 45000);
    });
  }

  // ══════════════════════════════════════════════════════════════
  // 11. DISCORD / COMMUNITY WIDGET (stories.html)
  // ══════════════════════════════════════════════════════════════
  function initCommunityWidget() {
    const stories = document.getElementById('stories');
    if (!stories) return;
    if (document.getElementById('community-widget')) return;

    const widget = document.createElement('div');
    widget.id = 'community-widget';
    widget.style.cssText = `
      margin: 0 0 24px;
      background: #050000;
      border: 1px solid #1a0000;
      border-top: 2px solid #440000;
      font-family: 'Space Mono', monospace;
    `;
    widget.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#080000;border-bottom:1px solid #1a0000;">
        <div>
          <div style="font-size:.44rem;color:#880000;letter-spacing:2px;font-weight:bold;">WNCORE SURVIVOR NETWORK</div>
          <div style="font-size:.3rem;color:#330000;letter-spacing:1px;margin-top:2px;">// BROADCAST ON DISCORD</div>
        </div>
        <a href="https://discord.com/invite/QzUkqwbZ" target="_blank" rel="noopener" style="font-family:'Space Mono',monospace;font-size:.38rem;color:#550000;border:1px solid #330000;padding:5px 10px;text-decoration:none;letter-spacing:1px;transition:.2s;" onmouseover="this.style.color='#cc0000'" onmouseout="this.style.color='#550000'">JOIN ↗</a>
      </div>
      <div id="community-live-msgs" style="padding:10px 14px;">
        <div style="font-size:.32rem;color:#220000;letter-spacing:2px;margin-bottom:8px;">// LIVE GLOBAL SIGNAL</div>
        <div class="clm-item" style="color:#1a0000;font-size:.36rem;font-style:italic;letter-spacing:1px;">loading transmissions...</div>
      </div>
    `;
    stories.insertBefore(widget, stories.firstChild);

    // Load last 3 global messages
    async function loadMsgs() {
      if (!window.sb) return;
      try {
        const { data } = await window.sb
          .from('messages')
          .select('username,content,created_at')
          .eq('room_id', 'global')
          .order('created_at', { ascending: false })
          .limit(3);
        if (!data?.length) return;
        const container = document.getElementById('community-live-msgs');
        if (!container) return;
        const label = container.querySelector('.clm-item')?.parentElement?.querySelector('div');
        container.innerHTML = '<div style="font-size:.32rem;color:#220000;letter-spacing:2px;margin-bottom:8px;">// LIVE GLOBAL SIGNAL</div>';
        data.reverse().forEach(m => {
          const el = document.createElement('div');
          el.style.cssText = 'display:flex;gap:8px;padding:4px 0;border-bottom:1px solid #0d0000;';
          el.innerHTML = `
            <span style="color:#440000;font-size:.34rem;flex-shrink:0;">${m.username}:</span>
            <span style="color:#442222;font-size:.34rem;line-height:1.6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.content.substring(0,80)}${m.content.length>80?'…':''}</span>
          `;
          container.appendChild(el);
        });
      } catch {}
    }

    const waitSB = setInterval(() => {
      if (!window.sb) return;
      clearInterval(waitSB);
      loadMsgs();
      // Realtime
      window.sb.channel('community_widget')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.global' },
          () => loadMsgs()
        ).subscribe();
    }, 1000);
  }

  // ══════════════════════════════════════════════════════════════
  // 12. DECODED SIGNALS BOARD (stories.html)
  // ══════════════════════════════════════════════════════════════
  function initDecodedSignalsBoard() {
    const stories = document.getElementById('stories');
    if (!stories) return;
    if (document.getElementById('decoded-signals-board')) return;

    const board = document.createElement('div');
    board.id = 'decoded-signals-board';
    board.style.cssText = `
      margin: 0 0 32px;
      background: #030000;
      border: 1px solid #1a0000;
      border-top: 2px solid #330000;
      font-family: 'Space Mono', monospace;
    `;
    board.innerHTML = `
      <div style="padding:10px 14px;background:#060000;border-bottom:1px solid #1a0000;">
        <div style="font-size:.42rem;color:#440000;letter-spacing:2px;">📟 DECODED SIGNALS — COMMUNITY BOARD</div>
        <div style="font-size:.28rem;color:#220000;letter-spacing:1px;margin-top:2px;">Survivors who have cracked the transmission codes</div>
      </div>
      <div id="dsb-list" style="padding:10px 14px;display:flex;flex-direction:column;gap:4px;">
        <div style="font-size:.34rem;color:#1a0000;font-style:italic;">// scanning for decoded signals...</div>
      </div>
    `;

    // Append at bottom of stories section
    stories.appendChild(board);

    function timeAgo(iso) {
      const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
      if (m < 2) return 'just now';
      if (m < 60) return m + 'm ago';
      const h = Math.floor(m / 60);
      if (h < 24) return h + 'h ago';
      return Math.floor(h / 24) + 'd ago';
    }

    async function loadDecoded() {
      if (!window.sb) return;
      try {
        const { data } = await window.sb
          .from('decoded_signals')
          .select('username,code,created_at')
          .order('created_at', { ascending: false })
          .limit(5);
        const list = document.getElementById('dsb-list');
        if (!list || !data?.length) return;
        list.innerHTML = '';
        data.forEach(d => {
          const el = document.createElement('div');
          el.style.cssText = 'font-size:.36rem;color:#442222;padding:5px 0;border-bottom:1px dashed #0d0000;letter-spacing:.5px;';
          el.innerHTML = `<span style="color:#550000;">${d.username}</span> decoded <span style="color:#880000;letter-spacing:2px;">${d.code}</span> <span style="color:#220000;font-size:.28rem;">— ${timeAgo(d.created_at)}</span>`;
          list.appendChild(el);
        });
      } catch {}
    }

    const waitSB = setInterval(() => {
      if (!window.sb) return;
      clearInterval(waitSB);
      loadDecoded();
      setInterval(loadDecoded, 60000);
    }, 1000);
  }

  // ══════════════════════════════════════════════════════════════
  // INIT — run appropriate effects per page
  // ══════════════════════════════════════════════════════════════
  function init() {
    const path = window.location.pathname;
    const isIndex = path === '/' || path.endsWith('index.html');
    const isStories = path.endsWith('stories.html');
    const isNewspaper = path.endsWith('newspaper.html');

    // Universal
    initWorldStatePanel();
    patchTVScanner();
    patchScannerAudio();
    initAggressiveKage();

    // Community widgets — only on index, stories, newspaper
    if (isIndex || isStories || isNewspaper) {
      initCommunityWidget();
      initDecodedSignalsBoard();
    }

    // Stories page
    if (isStories) {
      patchStoryTVHover();
      setTimeout(initDecodedSignalsBoard, 500);
    }

    // Gallery page
    if (path.includes('gallery')) {
      setTimeout(() => {
        injectGalleryLore();
        injectGallerySecrets();
        initGalleryRedFlash();
      }, 800);
    }

    // Chapters page
    if (path.includes('chapters')) {
      initTextSelectionResponse();
    }

    // Scanner (arg-system) — patch audio after it loads
    if (document.getElementById('freq-dial')) {
      patchScannerAudio();
    }
    // Delayed patch in case scanner is opened later
    window.addEventListener('wncore:scanner-opened', patchScannerAudio);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 100);
  }

})();
