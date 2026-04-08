/**
 * SIHARU SETTINGS SYSTEM
 * Global configuration for language, appearance, accessibility
 * Applies across all non-admin pages
 */

const DEAD_LANG_SYMBOLS = {
  'language': ['⸘', '◷', '◹', 'Ⳙ', '𒀀', '𒁍', 'ᚱ', '𐘀'],
  'appearance': ['🌙', '◈', '✦', '𔖋', 'ᚁ', '𐤀', '⚔', '◆'],
  'accessibility': ['♿', '⚐', '⬟', '𐘂', 'ᚂ', '◇', '⬙', '🏛'],
  'chat': ['📡', '◬', '◭', '𐘃', 'ᚃ', '𐤁', '◉', '⬢'],
  'activity': ['📊', '◲', '◳', '𒂍', 'ᚄ', '𐤂', '⬚', '⬙'],
};

function injectGoogleTranslate() {
  // Hidden element GT requires
  const el = document.createElement('div');
  el.id = 'google_translate_element';
  el.style.cssText = 'position:absolute;top:-9999px;left:-9999px;opacity:0;pointer-events:none;';
  document.body.appendChild(el);

  window.googleTranslateElementInit = function() {
    new google.translate.TranslateElement({
      pageLanguage: 'en',
      autoDisplay: false,
      gaTrack: false,
    }, 'google_translate_element');
  };

  // Inject GT script
  const sc = document.createElement('script');
  sc.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  sc.async = true;
  document.head.appendChild(sc);
}

function hideGoogleBranding() {
  // Remove GT toolbar iframe + banner
  const style = document.createElement('style');
  style.id = 'gt-hide-style';
  style.textContent = `
    .goog-te-banner-frame,
    .goog-te-menu-frame,
    #goog-gt-tt,
    .goog-te-balloon-frame,
    .goog-te-ftab-float,
    .VIpgJd-ZVi9od-ORHb-OEVmcd,
    .VIpgJd-yAWNEb-VIpgJd-fmcmS-sn54Q,
    .skiptranslate iframe,
    body > .skiptranslate {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      height: 0 !important;
      width: 0 !important;
    }
    body { top: 0 !important; }
    #goog-gt-tt { display: none !important; }
  `;
  document.head.appendChild(style);

  // Also observe for GT adding toolbar back
  const obs = new MutationObserver(() => {
    document.querySelectorAll('.goog-te-banner-frame, .skiptranslate').forEach(el => {
      if (el.tagName !== 'SPAN' || !el.closest('#google_translate_element')) {
        el.style.cssText = 'display:none!important;height:0!important;';
      }
    });
    document.body.style.top = '0';
    document.body.style.removeProperty('margin-top');
  });
  obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
}

function translatePage(langCode) {
  if (langCode === 'en') {
    // Reset to English
    const select = document.querySelector('.goog-te-combo');
    if (select) {
      select.value = 'en';
      select.dispatchEvent(new Event('change'));
    } else {
      // Force reload without hash to reset
      const url = window.location.href.replace(/#googtrans\([^)]*\)/, '');
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=' + location.hostname;
      window.location.href = url;
    }
    return;
  }

  // Use cookie method (most reliable without showing GT toolbar)
  document.cookie = `googtrans=/en/${langCode}; path=/`;
  document.cookie = `googtrans=/en/${langCode}; path=/; domain=${location.hostname}`;

  // Trigger via hidden combo box
  const trySelect = () => {
    const select = document.querySelector('.goog-te-combo');
    if (select) {
      select.value = langCode;
      select.dispatchEvent(new Event('change'));
      return true;
    }
    return false;
  };

  if (!trySelect()) {
    const wait = setInterval(() => { if (trySelect()) clearInterval(wait); }, 300);
    setTimeout(() => clearInterval(wait), 5000);
  }
}

// ══════════════════════════════════════════════════════════════
// SETTINGS DATA
// ══════════════════════════════════════════════════════════════

const LANG_LIST = [
  { code: 'en',  name: 'ENGLISH',    flag: '🇺🇸' },
  { code: 'bn',  name: 'BENGALI',    flag: '🇧🇩' },
  { code: 'zh',  name: 'MANDARIN',   flag: '🇨🇳' },
  { code: 'hi',  name: 'HINDI',      flag: '🇮🇳' },
  { code: 'es',  name: 'SPANISH',    flag: '🇪🇸' },
  { code: 'fr',  name: 'FRENCH',     flag: '🇫🇷' },
  { code: 'ar',  name: 'ARABIC',     flag: '🇸🇦' },
  { code: 'pt',  name: 'PORTUGUESE', flag: '🇧🇷' },
  { code: 'ru',  name: 'RUSSIAN',    flag: '🇷🇺' },
  { code: 'ja',  name: 'JAPANESE',   flag: '🇯🇵' },
  { code: 'de',  name: 'GERMAN',     flag: '🇩🇪' },
  { code: 'pa',  name: 'PUNJABI',    flag: '🇵🇰' },
  { code: 'ko',  name: 'KOREAN',     flag: '🇰🇷' },
  { code: 'vi',  name: 'VIETNAMESE', flag: '🇻🇳' },
  { code: 'tr',  name: 'TURKISH',    flag: '🇹🇷' },
  { code: 'it',  name: 'ITALIAN',    flag: '🇮🇹' },
  { code: 'pl',  name: 'POLISH',     flag: '🇵🇱' },
  { code: 'th',  name: 'THAI',       flag: '🇹🇭' },
  { code: 'uk',  name: 'UKRAINIAN',  flag: '🇺🇦' },
  { code: 'id',  name: 'INDONESIAN', flag: '🇮🇩' },
];

// ══════════════════════════════════════════════════════════════
// SETTINGS STATE
// ══════════════════════════════════════════════════════════════

const SS = {
  lang:        localStorage.getItem('siharu_lang')        || 'en',
  theme:       localStorage.getItem('siharu_theme')       || 'dark',
  contrast:    localStorage.getItem('siharu_contrast')    === 'true',
  motion:      localStorage.getItem('siharu_motion')      === 'true',
  textSize:    parseInt(localStorage.getItem('siharu_textsize') || '100'),
  chatNotif:   localStorage.getItem('siharu_chat_notif')  !== 'false',
  activeTab:   'language',
};

// ══════════════════════════════════════════════════════════════
// APPLY SETTINGS
// ══════════════════════════════════════════════════════════════

function applyTheme(theme) {
  document.body.classList.remove('dark-mode', 'sepia-mode', 'light-mode', 'site-light');
  if (theme === 'sepia') {
    document.body.classList.add('sepia-mode', 'site-light');
  } else if (theme === 'light') {
    document.body.classList.add('light-mode', 'site-light');
  } else {
    document.body.classList.add('dark-mode');
  }
}

function applyAllSettings() {
  applyTheme(SS.theme);
  document.body.classList.toggle('high-contrast-mode', SS.contrast);
  document.body.classList.toggle('reduce-motion', SS.motion);
  document.documentElement.style.fontSize = (SS.textSize / 100) * 16 + 'px';
}

function saveAndApply() {
  localStorage.setItem('siharu_lang',       SS.lang);
  localStorage.setItem('siharu_theme',      SS.theme);
  localStorage.setItem('siharu_contrast',   SS.contrast);
  localStorage.setItem('siharu_motion',     SS.motion);
  localStorage.setItem('siharu_textsize',   SS.textSize);
  localStorage.setItem('siharu_chat_notif', SS.chatNotif);
  applyAllSettings();
}

// ══════════════════════════════════════════════════════════════
// HEADER BUTTONS — replaces floating buttons
// ══════════════════════════════════════════════════════════════

function buildHeaderButtons() {
  // Find header — supports multiple possible selectors
  const header = document.querySelector('header') || document.querySelector('.header-container')?.parentElement;
  if (!header) return;

  const container = header.querySelector('.header-container') || header;

  // Remove old floating buttons if any
  const oldSettings  = document.getElementById('settings-btn');
  const oldLogs      = document.getElementById('site-logs-tab');
  const oldOnline    = document.getElementById('online-counter');
  if (oldSettings)  oldSettings.remove();
  if (oldLogs)      oldLogs.style.cssText = 'display:none';
  if (oldOnline)    oldOnline.style.cssText = 'display:none';

  const wrap = document.createElement('div');
  wrap.id = 'header-right-controls';
  wrap.style.cssText = `
    display: flex;
    align-items: center;
    gap: 0;
    margin-left: auto;
    height: 100%;
  `;

  // Online counter
  const onlineBtn = document.createElement('button');
  onlineBtn.id = 'hdr-online-btn';
  onlineBtn.className = 'hdr-ctrl-btn';
  onlineBtn.innerHTML = `<span class="hdr-dot"></span><span id="hdr-online-num">—</span>&nbsp;ONLINE`;
  onlineBtn.title = 'Online survivors';
  wrap.appendChild(onlineBtn);

  const sep1 = document.createElement('div'); sep1.className = 'hdr-sep'; wrap.appendChild(sep1);

  // Logs button
  const logsBtn = document.createElement('button');
  logsBtn.id = 'hdr-logs-btn';
  logsBtn.className = 'hdr-ctrl-btn';
  logsBtn.innerHTML = `◈ LOGS`;
  logsBtn.title = 'Site activity logs';
  logsBtn.onclick = () => {
    const logs = document.getElementById('site-logs-panel');
    if (logs) logs.classList.toggle('visible');
    else if (typeof openSiteLogs === 'function') openSiteLogs();
  };
  wrap.appendChild(logsBtn);

  const sep2 = document.createElement('div'); sep2.className = 'hdr-sep'; wrap.appendChild(sep2);

  // Settings button
  const settBtn = document.createElement('button');
  settBtn.id = 'hdr-settings-btn';
  settBtn.className = 'hdr-ctrl-btn hdr-ctrl-btn--active';
  settBtn.innerHTML = `⚙ SETTINGS`;
  settBtn.title = 'System configuration';
  settBtn.onclick = openSettingsModal;
  wrap.appendChild(settBtn);

  container.appendChild(wrap);

  // Inject styles
  if (!document.getElementById('hdr-ctrl-style')) {
    const style = document.createElement('style');
    style.id = 'hdr-ctrl-style';
    style.textContent = `
      #header-right-controls { flex-shrink: 0; }

      .hdr-sep {
        width: 1px; height: 24px;
        background: linear-gradient(180deg, transparent, rgba(150,0,0,0.4), transparent);
      }

      .hdr-ctrl-btn {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 0 13px;
        height: 100%;
        background: transparent;
        border: none;
        border-left: 1px solid transparent;
        border-right: 1px solid transparent;
        color: var(--text-dim, #886666);
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 8px;
        letter-spacing: 1.5px;
        cursor: pointer;
        transition: all 0.15s;
        white-space: nowrap;
        position: relative;
      }
      .hdr-ctrl-btn::after {
        content: '';
        position: absolute; bottom: 0; left: 0; right: 0; height: 2px;
        background: linear-gradient(90deg, transparent, var(--blood, #cc0000), transparent);
        opacity: 0; transition: opacity 0.15s;
      }
      .hdr-ctrl-btn:hover,
      .hdr-ctrl-btn--active:hover {
        color: var(--blood, #cc0000);
        background: rgba(150,0,0,0.06);
        border-left-color: rgba(150,0,0,0.2);
        border-right-color: rgba(150,0,0,0.2);
      }
      .hdr-ctrl-btn:hover::after { opacity: 1; }

      .hdr-dot {
        width: 5px; height: 5px; border-radius: 50%;
        background: #00cc44;
        box-shadow: 0 0 5px #00cc44;
        animation: hdr-pulse 2s ease-in-out infinite;
        flex-shrink: 0;
      }
      @keyframes hdr-pulse {
        0%,100%{opacity:1;box-shadow:0 0 5px #00cc44}
        50%{opacity:0.5;box-shadow:0 0 2px #00cc44}
      }

      /* Mobile: collapse labels */
      @media(max-width: 600px) {
        .hdr-ctrl-btn { padding: 0 9px; font-size: 7px; letter-spacing: 0.5px; }
        #hdr-online-btn span:last-child { display: none; }
      }
    `;
    document.head.appendChild(style);
  }

  // Wire up online counter refresh
  refreshOnlineCount();
  setInterval(refreshOnlineCount, 30000);
}

async function refreshOnlineCount() {
  const el = document.getElementById('hdr-online-num');
  if (!el) return;
  try {
    // Reuse existing online count logic if available
    if (window.sb) {
      const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { count } = await window.sb.from('presence').select('*', { count: 'exact', head: true }).gte('last_seen', cutoff);
      el.textContent = (count ?? 1) + '';
    }
  } catch (e) { el.textContent = '1'; }
}

// ══════════════════════════════════════════════════════════════
// SETTINGS MODAL
// ══════════════════════════════════════════════════════════════

function openSettingsModal() {
  let modal = document.getElementById('siharu-settings-modal');
  if (!modal) {
    modal = buildSettingsModal();
    document.body.appendChild(modal);
  }
  renderTabContent(SS.activeTab);
  modal.classList.add('sett-open');
  document.body.style.overflow = 'hidden';
}

function closeSettingsModal() {
  const modal = document.getElementById('siharu-settings-modal');
  if (modal) {
    modal.classList.remove('sett-open');
    document.body.style.overflow = '';
  }
}

function buildSettingsModal() {
  // Inject modal CSS
  if (!document.getElementById('sett-modal-style')) {
    const style = document.createElement('style');
    style.id = 'sett-modal-style';
    style.textContent = `
      /* ── OVERLAY ── */
      #siharu-settings-modal {
        position: fixed; inset: 0; z-index: 10500;
        background: rgba(0,0,0,0.93);
        display: flex; align-items: center; justify-content: center;
        padding: 16px;
        opacity: 0; pointer-events: none;
        transition: opacity 0.2s ease;
        backdrop-filter: blur(4px);
      }
      #siharu-settings-modal.sett-open {
        opacity: 1; pointer-events: auto;
      }

      /* ── SHELL ── */
      .sett-shell {
        width: min(680px, 96vw);
        max-height: min(88vh, 600px);
        display: flex; flex-direction: column;
        background: #030000;
        border: 1px solid rgba(200,0,0,0.55);
        border-top: 2px solid #cc0000;
        position: relative;
        overflow: hidden;
        transform: translateY(-12px);
        transition: transform 0.2s ease;
        box-shadow: 0 0 40px rgba(200,0,0,0.2), inset 0 0 60px rgba(100,0,0,0.06);
      }
      .sett-open .sett-shell { transform: translateY(0); }

      /* Scanlines */
      .sett-shell::before {
        content: '';
        position: absolute; inset: 0; pointer-events: none; z-index: 0;
        background: repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(200,0,0,0.014) 3px, rgba(200,0,0,0.014) 4px);
      }

      /* Top glow bar */
      .sett-topbar {
        height: 2px; flex-shrink: 0;
        background: linear-gradient(90deg, #220000, #cc0000, #ff4400, #cc0000, #220000);
      }

      /* ── HEADER ── */
      .sett-head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 18px;
        border-bottom: 1px solid rgba(150,0,0,0.25);
        flex-shrink: 0; position: relative; z-index: 1;
        background: linear-gradient(180deg, rgba(20,0,0,0.6), transparent);
      }
      .sett-head-left { display: flex; align-items: center; gap: 10px; }
      .sett-head-icon {
        font-size: 13px; color: #cc0000;
        text-shadow: 0 0 10px rgba(200,0,0,0.5);
      }
      .sett-head-title {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 12px; color: #ff2222; letter-spacing: 4px;
        text-shadow: 0 0 12px rgba(200,0,0,0.4);
      }
      .sett-head-sub {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 7px; color: rgba(100,50,50,0.8); letter-spacing: 2px;
        margin-top: 1px;
      }
      .sett-close {
        background: transparent;
        border: 1px solid rgba(100,0,0,0.4);
        color: rgba(150,50,50,0.8);
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 8px; padding: 5px 12px; cursor: pointer;
        letter-spacing: 2px; transition: all 0.12s;
      }
      .sett-close:hover { border-color: #cc0000; color: #cc0000; box-shadow: 0 0 8px rgba(200,0,0,0.2); }

      /* Corner decorations */
      .sett-corner { position: absolute; width: 10px; height: 10px; z-index: 2; }
      .sett-corner.tl { top: 4px; left: 4px; border-top: 1px solid rgba(150,0,0,0.5); border-left: 1px solid rgba(150,0,0,0.5); }
      .sett-corner.tr { top: 4px; right: 4px; border-top: 1px solid rgba(150,0,0,0.5); border-right: 1px solid rgba(150,0,0,0.5); }
      .sett-corner.bl { bottom: 4px; left: 4px; border-bottom: 1px solid rgba(150,0,0,0.5); border-left: 1px solid rgba(150,0,0,0.5); }
      .sett-corner.br { bottom: 4px; right: 4px; border-bottom: 1px solid rgba(150,0,0,0.5); border-right: 1px solid rgba(150,0,0,0.5); }

      /* ── BODY ── */
      .sett-body {
        display: grid; grid-template-columns: 148px 1fr;
        flex: 1; overflow: hidden; position: relative; z-index: 1;
      }

      /* ── SIDEBAR ── */
      .sett-sidebar {
        background: linear-gradient(180deg, rgba(15,0,0,0.7), rgba(5,0,0,0.4));
        border-right: 1px solid rgba(100,0,0,0.2);
        padding: 8px 0;
        overflow-y: auto;
      }
      .sett-sb-section {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 7px; color: rgba(80,30,30,0.9); letter-spacing: 3px;
        padding: 10px 14px 4px;
      }
      .sett-sb-item {
        display: flex; align-items: center; gap: 8px;
        width: 100%;
        padding: 9px 14px;
        background: transparent; border: none;
        border-left: 2px solid transparent;
        color: rgba(120,70,70,0.9);
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 8px; letter-spacing: 1.5px;
        cursor: pointer; text-align: left;
        transition: all 0.12s; position: relative;
      }
      .sett-sb-item::after {
        content: '';
        position: absolute; right: 0; top: 15%; bottom: 15%;
        width: 1px; opacity: 0;
        background: linear-gradient(180deg, transparent, rgba(150,0,0,0.5), transparent);
        transition: opacity 0.12s;
      }
      .sett-sb-item:hover { color: #cc0000; border-left-color: rgba(150,0,0,0.4); background: rgba(100,0,0,0.05); }
      .sett-sb-item.active {
        color: #ff3333; border-left-color: #cc0000;
        background: rgba(150,0,0,0.1);
        text-shadow: 0 0 8px rgba(200,0,0,0.3);
      }
      .sett-sb-item.active::after { opacity: 1; }
      .sett-sb-icon { font-size: 10px; width: 14px; text-align: center; flex-shrink: 0; }

      /* ── CONTENT ── */
      .sett-content { padding: 16px 18px; overflow-y: auto; }
      .sett-content-title {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 8px; color: #cc0000; letter-spacing: 3px;
        margin-bottom: 14px; padding-bottom: 8px;
        border-bottom: 1px solid rgba(150,0,0,0.2);
        display: flex; align-items: center; gap: 8px;
      }
      .sett-content-title::before { content: '▶'; font-size: 7px; opacity: 0.7; }

      /* ── LANGUAGE GRID ── */
      .sett-lang-grid {
        display: grid; grid-template-columns: 1fr 1fr;
        gap: 5px;
      }
      .sett-lang-btn {
        display: flex; align-items: center; gap: 7px;
        padding: 8px 10px;
        background: transparent;
        border: 1px solid rgba(70,0,0,0.35);
        color: rgba(130,80,80,0.9);
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 8px; letter-spacing: 1px;
        cursor: pointer; text-align: left;
        transition: all 0.12s;
        position: relative; overflow: hidden;
      }
      .sett-lang-btn::before {
        content: '';
        position: absolute; left: 0; top: 0; bottom: 0; width: 2px;
        background: #cc0000; opacity: 0; transition: opacity 0.12s;
      }
      .sett-lang-btn:hover { border-color: rgba(150,0,0,0.5); color: #cc0000; background: rgba(100,0,0,0.05); }
      .sett-lang-btn:hover::before { opacity: 0.5; }
      .sett-lang-btn.active {
        border-color: rgba(200,0,0,0.5); color: #ff3333;
        background: rgba(150,0,0,0.1);
      }
      .sett-lang-btn.active::before { opacity: 1; }
      .sett-lang-flag { font-size: 12px; flex-shrink: 0; }
      .sett-lang-name { flex: 1; }
      .sett-lang-check { font-size: 8px; color: #cc0000; flex-shrink: 0; }

      /* ── THEME OPTIONS ── */
      .sett-theme-opt {
        display: flex; align-items: center; gap: 14px;
        padding: 12px 14px;
        border: 1px solid rgba(70,0,0,0.35);
        margin-bottom: 6px; cursor: pointer;
        transition: all 0.12s;
        position: relative; overflow: hidden;
        background: transparent;
        width: 100%;
      }
      .sett-theme-opt::before {
        content: '';
        position: absolute; left: 0; top: 0; bottom: 0; width: 2px;
        background: linear-gradient(180deg, transparent, #cc0000, transparent);
        opacity: 0; transition: opacity 0.12s;
      }
      .sett-theme-opt.active {
        border-color: rgba(200,0,0,0.5);
        background: rgba(150,0,0,0.08);
      }
      .sett-theme-opt.active::before { opacity: 1; }
      .sett-theme-opt:hover { border-color: rgba(150,0,0,0.4); }
      .sett-theme-preview {
        width: 36px; height: 22px;
        border: 1px solid rgba(100,0,0,0.3);
        flex-shrink: 0; position: relative; overflow: hidden;
      }
      .sett-theme-preview.dark {
        background: #030000;
        background-image: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(200,0,0,0.1) 2px, rgba(200,0,0,0.1) 3px);
      }
      .sett-theme-preview.sepia { background: linear-gradient(135deg, #1a0a00, #2a1500); }
      .sett-theme-preview.light { background: linear-gradient(135deg, #000010, #0a0020); }
      .sett-theme-preview.dark::after {
        content: ''; position: absolute; bottom: 2px; left: 3px; right: 3px; height: 1px;
        background: linear-gradient(90deg, transparent, rgba(200,0,0,0.6), transparent);
      }
      .sett-theme-info { flex: 1; text-align: left; }
      .sett-theme-name {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 9px; color: rgba(180,120,120,0.9); letter-spacing: 1px;
        display: block;
      }
      .sett-theme-opt.active .sett-theme-name { color: #ff3333; text-shadow: 0 0 6px rgba(200,0,0,0.3); }
      .sett-theme-desc {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 7px; color: rgba(80,40,40,0.8); letter-spacing: 0.5px;
        display: block; margin-top: 2px;
      }
      .sett-theme-badge {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 7px; padding: 2px 7px; letter-spacing: 1px;
        border: 1px solid rgba(150,0,0,0.35); color: rgba(150,70,70,0.9);
        flex-shrink: 0;
      }
      .sett-theme-opt.active .sett-theme-badge { border-color: #cc0000; color: #cc0000; }

      /* ── ACCESSIBILITY ── */
      .sett-access-row {
        display: flex; align-items: center; justify-content: space-between;
        padding: 11px 0; border-bottom: 1px solid rgba(50,0,0,0.3);
      }
      .sett-access-row:last-child { border-bottom: none; }
      .sett-access-lbl {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 9px; color: rgba(160,100,100,0.9); letter-spacing: 1px;
      }
      .sett-access-hint {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 7px; color: rgba(70,30,30,0.8); margin-top: 2px; letter-spacing: 0.5px;
      }

      /* Toggle */
      .sett-toggle { position: relative; width: 38px; height: 20px; flex-shrink: 0; }
      .sett-toggle input { opacity: 0; width: 0; height: 0; position: absolute; }
      .sett-toggle-sl {
        position: absolute; inset: 0;
        background: #020000; border: 1px solid rgba(100,0,0,0.4);
        border-radius: 10px; transition: all 0.2s; cursor: pointer;
      }
      .sett-toggle-sl::before {
        content: ''; position: absolute; left: 2px; top: 2px;
        width: 14px; height: 14px; border-radius: 50%;
        background: rgba(80,30,30,0.8); transition: all 0.2s;
      }
      .sett-toggle input:checked + .sett-toggle-sl {
        background: rgba(0,100,0,0.15); border-color: #00cc44;
      }
      .sett-toggle input:checked + .sett-toggle-sl::before {
        background: #00cc44; transform: translateX(18px);
        box-shadow: 0 0 6px #00cc44;
      }

      /* Range slider */
      .sett-slider {
        width: 100%; margin-top: 8px;
        appearance: none; height: 4px;
        background: rgba(100,0,0,0.3);
        border-radius: 2px; cursor: pointer;
        border: none; outline: none;
      }
      .sett-slider::-webkit-slider-thumb {
        appearance: none; width: 14px; height: 14px;
        border-radius: 50%; background: #cc0000;
        box-shadow: 0 0 6px rgba(200,0,0,0.4);
        cursor: pointer;
      }
      .sett-slider::-moz-range-thumb {
        width: 14px; height: 14px;
        border-radius: 50%; background: #cc0000;
        box-shadow: 0 0 6px rgba(200,0,0,0.4);
        cursor: pointer; border: none;
      }
      .sett-slider-lbl {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 7px; color: rgba(150,80,80,0.8); letter-spacing: 1px;
        margin-top: 6px; text-align: right;
      }

      /* ── FOOTER ── */
      .sett-footer {
        display: flex; align-items: center; justify-content: space-between;
        padding: 9px 18px;
        border-top: 1px solid rgba(100,0,0,0.2);
        background: rgba(5,0,0,0.5);
        flex-shrink: 0; position: relative; z-index: 1;
      }
      .sett-footer-status {
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 7px; color: rgba(80,30,30,0.8); letter-spacing: 1px;
      }
      .sett-footer-status em { color: #00cc44; font-style: normal; }
      .sett-apply-btn {
        padding: 7px 16px;
        background: linear-gradient(135deg, rgba(100,0,0,0.8), rgba(60,0,0,0.9));
        border: 1px solid rgba(200,0,0,0.5);
        color: #ff3333;
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        font-size: 8px; letter-spacing: 2px; cursor: pointer;
        transition: all 0.15s;
        box-shadow: 0 0 10px rgba(150,0,0,0.2), inset 0 1px 0 rgba(255,100,100,0.05);
      }
      .sett-apply-btn:hover {
        background: linear-gradient(135deg, rgba(180,0,0,0.9), rgba(120,0,0,0.9));
        box-shadow: 0 0 18px rgba(200,0,0,0.4);
        color: #fff;
      }
      .sett-apply-btn:active { transform: scale(0.97); }

      /* ── MOBILE ── */
      @media(max-width: 500px) {
        .sett-body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
        .sett-sidebar {
          display: flex; overflow-x: auto;
          border-right: none; border-bottom: 1px solid rgba(100,0,0,0.2);
          padding: 4px 0;
        }
        .sett-sb-section { display: none; }
        .sett-sb-item { border-left: none; border-bottom: 2px solid transparent; flex-shrink: 0; white-space: nowrap; }
        .sett-sb-item.active { border-bottom-color: #cc0000; border-left: none; }
        .sett-sb-item::after { display: none; }
      }
    `;
    document.head.appendChild(style);
  }

  const modal = document.createElement('div');
  modal.id = 'siharu-settings-modal';
  modal.innerHTML = `
    <div class="sett-shell">
      <div class="sett-corner tl"></div>
      <div class="sett-corner tr"></div>
      <div class="sett-corner bl"></div>
      <div class="sett-corner br"></div>
      <div class="sett-topbar"></div>
      <div class="sett-head">
        <div class="sett-head-left">
          <div class="sett-head-icon">⚙</div>
          <div>
            <div class="sett-head-title">SYSTEM_CONFIG</div>
            <div class="sett-head-sub">// WNCORE NEXUS — USER PREFERENCES</div>
          </div>
        </div>
        <button class="sett-close" onclick="closeSettingsModal()">✕ CLOSE</button>
      </div>
      <div class="sett-body">
        <div class="sett-sidebar">
          <div class="sett-sb-section">// CORE</div>
          <button class="sett-sb-item active" data-tab="language" onclick="switchSettTab('language')">
            <span class="sett-sb-icon">🌐</span>LANGUAGE
          </button>
          <button class="sett-sb-item" data-tab="appearance" onclick="switchSettTab('appearance')">
            <span class="sett-sb-icon">◈</span>APPEARANCE
          </button>
          <div class="sett-sb-section">// SYSTEM</div>
          <button class="sett-sb-item" data-tab="accessibility" onclick="switchSettTab('accessibility')">
            <span class="sett-sb-icon">♿</span>ACCESSIBILITY
          </button>
          <button class="sett-sb-item" data-tab="chat" onclick="switchSettTab('chat')">
            <span class="sett-sb-icon">💬</span>CHAT
          </button>
        </div>
        <div class="sett-content" id="sett-content-area"></div>
      </div>
      <div class="sett-footer">
        <div class="sett-footer-status">STATUS: <em>OPERATIONAL</em> · SESSION ACTIVE</div>
        <button class="sett-apply-btn" onclick="applySettingsAndClose()">▶ APPLY CHANGES</button>
      </div>
    </div>
  `;

  modal.addEventListener('click', e => { if (e.target === modal) closeSettingsModal(); });
  return modal;
}

function switchSettTab(tab) {
  SS.activeTab = tab;
  document.querySelectorAll('.sett-sb-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  renderTabContent(tab);
}

function renderTabContent(tab) {
  const area = document.getElementById('sett-content-area');
  if (!area) return;

  switch (tab) {
    case 'language':    area.innerHTML = buildLanguageTab(); break;
    case 'appearance':  area.innerHTML = buildAppearanceTab(); break;
    case 'accessibility': area.innerHTML = buildAccessibilityTab(); break;
    case 'chat':        area.innerHTML = buildChatTab(); break;
  }
}

function buildLanguageTab() {
  const items = LANG_LIST.map(l => `
    <button class="sett-lang-btn${SS.lang === l.code ? ' active' : ''}"
      onclick="selectLang('${l.code}')">
      <span class="sett-lang-flag">${l.flag}</span>
      <span class="sett-lang-name">${l.name}</span>
      ${SS.lang === l.code ? '<span class="sett-lang-check">✓</span>' : ''}
    </button>
  `).join('');
  return `
    <div class="sett-content-title">SELECT TARGET LANGUAGE</div>
    <div class="sett-lang-grid">${items}</div>
    <div style="font-family:'Share Tech Mono','Courier New',monospace;font-size:7px;color:rgba(70,30,30,0.7);margin-top:10px;letter-spacing:1px;line-height:1.6;">
      // Translation via neural bridge. No external identifiers transmitted.
    </div>
  `;
}

function buildAppearanceTab() {
  const themes = [
    { id: 'dark',  name: 'DARK MODE',  desc: 'Default. Void black, blood red.', badge: 'DEFAULT' },
    { id: 'sepia', name: 'SEPIA MODE', desc: 'Warm amber tones. Ember aesthetic.', badge: 'ALT' },
    { id: 'light', name: 'LIGHT MODE', desc: 'Cygnus galaxy theme. Light surfaces.', badge: 'ALT' },
  ];
  return `
    <div class="sett-content-title">INTERFACE THEME</div>
    ${themes.map(t => `
      <button class="sett-theme-opt${SS.theme === t.id ? ' active' : ''}" onclick="selectTheme('${t.id}')">
        <div class="sett-theme-preview ${t.id}"></div>
        <div class="sett-theme-info">
          <span class="sett-theme-name">${t.name}</span>
          <span class="sett-theme-desc">${t.desc}</span>
        </div>
        <div class="sett-theme-badge">${t.badge}</div>
      </button>
    `).join('')}
  `;
}

function buildAccessibilityTab() {
  return `
    <div class="sett-content-title">SYSTEM ACCESSIBILITY</div>
    <div class="sett-access-row">
      <div>
        <div class="sett-access-lbl">HIGH CONTRAST</div>
        <div class="sett-access-hint">// Increases border and text contrast</div>
      </div>
      <label class="sett-toggle">
        <input type="checkbox" id="sett-contrast" ${SS.contrast ? 'checked' : ''} onchange="SS.contrast=this.checked">
        <div class="sett-toggle-sl"></div>
      </label>
    </div>
    <div class="sett-access-row">
      <div>
        <div class="sett-access-lbl">REDUCE MOTION</div>
        <div class="sett-access-hint">// Disables animations and transitions</div>
      </div>
      <label class="sett-toggle">
        <input type="checkbox" id="sett-motion" ${SS.motion ? 'checked' : ''} onchange="SS.motion=this.checked">
        <div class="sett-toggle-sl"></div>
      </label>
    </div>
    <div class="sett-access-row" style="flex-direction:column;align-items:flex-start;gap:6px;">
      <div class="sett-access-lbl">TEXT SIZE — <span id="sett-size-lbl">${SS.textSize}%</span></div>
      <input type="range" class="sett-slider" min="80" max="150" step="5" value="${SS.textSize}"
        oninput="SS.textSize=parseInt(this.value);document.getElementById('sett-size-lbl').textContent=this.value+'%'">
      <div class="sett-slider-lbl">80% — 150%</div>
    </div>
  `;
}

function buildChatTab() {
  return `
    <div class="sett-content-title">CHAT CONFIGURATION</div>
    <div class="sett-access-row">
      <div>
        <div class="sett-access-lbl">SURVIVOR CHAT NOTIFICATIONS</div>
        <div class="sett-access-hint">// Alert when new signals arrive</div>
      </div>
      <label class="sett-toggle">
        <input type="checkbox" id="sett-notif" ${SS.chatNotif ? 'checked' : ''} onchange="SS.chatNotif=this.checked">
        <div class="sett-toggle-sl"></div>
      </label>
    </div>
    <div class="sett-access-row">
      <div class="sett-access-lbl">FREQUENCY</div>
      <div style="font-family:'Share Tech Mono','Courier New',monospace;font-size:9px;color:#cc0000;letter-spacing:2px;">88.7 FM</div>
    </div>
  `;
}

// ── Actions called from HTML ──
window.switchSettTab  = switchSettTab;
window.closeSettingsModal = closeSettingsModal;

window.selectLang = function(code) {
  SS.lang = code;
  translatePage(code);
  renderTabContent('language');
};

window.selectTheme = function(id) {
  SS.theme = id;
  applyTheme(id);
  renderTabContent('appearance');
};

window.applySettingsAndClose = function() {
  // Read current toggle states from DOM before saving
  const contrast = document.getElementById('sett-contrast');
  const motion   = document.getElementById('sett-motion');
  const notif    = document.getElementById('sett-notif');
  if (contrast) SS.contrast  = contrast.checked;
  if (motion)   SS.motion    = motion.checked;
  if (notif)    SS.chatNotif = notif.checked;
  saveAndApply();
  closeSettingsModal();
};

// ══════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════

function initSettings() {
  applyAllSettings();
  hideGoogleBranding();
  injectGoogleTranslate();
  buildHeaderButtons();

  // If user had a language set, re-apply GT on page load
  if (SS.lang && SS.lang !== 'en') {
    setTimeout(() => translatePage(SS.lang), 2000);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSettings);
} else {
  initSettings();
}

// Expose globally
window.sihariSettings = {
  open:  openSettingsModal,
  close: closeSettingsModal,
  SS,
};
