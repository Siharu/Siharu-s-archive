/**
 * SIHARU SETTINGS SYSTEM 
 * All controls unified: day/night, language, accessibility, chat, site logs, online
 * Settings button in header — cyberpunk animated overlay
 */

// ══════════════════════════════════════════════════════════════
// GOOGLE TRANSLATE (keep from v1)
// ══════════════════════════════════════════════════════════════

function injectGoogleTranslate() {
  const el = document.createElement('div');
  el.id = 'google_translate_element';
  el.style.cssText = 'position:absolute;top:-9999px;left:-9999px;opacity:0;pointer-events:none;';
  document.body.appendChild(el);
  window.googleTranslateElementInit = function() {
    new google.translate.TranslateElement({ pageLanguage:'en', autoDisplay:false, gaTrack:false }, 'google_translate_element');
  };
  const sc = document.createElement('script');
  sc.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  sc.async = true;
  document.head.appendChild(sc);
}

function hideGoogleBranding() {
  if (!document.getElementById('gt-hide-style')) {
    const style = document.createElement('style');
    style.id = 'gt-hide-style';
    style.textContent = `.goog-te-banner-frame,.goog-te-menu-frame,#goog-gt-tt,.goog-te-balloon-frame,.goog-te-ftab-float,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-yAWNEb-VIpgJd-fmcmS-sn54Q,.skiptranslate iframe,body>.skiptranslate{display:none!important;visibility:hidden!important;opacity:0!important;height:0!important;width:0!important;}body{top:0!important;}#goog-gt-tt{display:none!important;}`;
    document.head.appendChild(style);
  }
  const obs = new MutationObserver(() => {
    document.querySelectorAll('.goog-te-banner-frame,.skiptranslate').forEach(el => {
      if (el.tagName !== 'SPAN' || !el.closest('#google_translate_element')) el.style.cssText='display:none!important;height:0!important;';
    });
    document.body.style.top = '0';
    document.body.style.removeProperty('margin-top');
  });
  obs.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['style'] });
}

function translatePage(langCode) {
  if (langCode === 'en') {
    const select = document.querySelector('.goog-te-combo');
    if (select) { select.value = 'en'; select.dispatchEvent(new Event('change')); }
    else {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=' + location.hostname;
    }
    return;
  }
  document.cookie = `googtrans=/en/${langCode}; path=/`;
  document.cookie = `googtrans=/en/${langCode}; path=/; domain=${location.hostname}`;
  const trySelect = () => {
    const select = document.querySelector('.goog-te-combo');
    if (select) { select.value = langCode; select.dispatchEvent(new Event('change')); return true; }
    return false;
  };
  if (!trySelect()) {
    const wait = setInterval(() => { if (trySelect()) clearInterval(wait); }, 300);
    setTimeout(() => clearInterval(wait), 5000);
  }
}

// ══════════════════════════════════════════════════════════════
// LANGUAGE DATA
// ══════════════════════════════════════════════════════════════

const LANG_LIST = [
  { code:'en',  name:'English',    native:'English',    flag:'🇺🇸' },
  { code:'bn',  name:'Bengali',    native:'বাংলা',       flag:'🇧🇩' },
  { code:'zh',  name:'Mandarin',   native:'中文',         flag:'🇨🇳' },
  { code:'hi',  name:'Hindi',      native:'हिंदी',        flag:'🇮🇳' },
  { code:'es',  name:'Spanish',    native:'Español',     flag:'🇪🇸' },
  { code:'fr',  name:'French',     native:'Français',    flag:'🇫🇷' },
  { code:'ar',  name:'Arabic',     native:'العربية',     flag:'🇸🇦' },
  { code:'pt',  name:'Portuguese', native:'Português',   flag:'🇧🇷' },
  { code:'ru',  name:'Russian',    native:'Русский',     flag:'🇷🇺' },
  { code:'ja',  name:'Japanese',   native:'日本語',        flag:'🇯🇵' },
  { code:'de',  name:'German',     native:'Deutsch',     flag:'🇩🇪' },
  { code:'pa',  name:'Punjabi',    native:'ਪੰਜਾਬੀ',      flag:'🇵🇰' },
  { code:'ko',  name:'Korean',     native:'한국어',        flag:'🇰🇷' },
  { code:'vi',  name:'Vietnamese', native:'Tiếng Việt',  flag:'🇻🇳' },
  { code:'tr',  name:'Turkish',    native:'Türkçe',      flag:'🇹🇷' },
  { code:'it',  name:'Italian',    native:'Italiano',    flag:'🇮🇹' },
  { code:'pl',  name:'Polish',     native:'Polski',      flag:'🇵🇱' },
  { code:'th',  name:'Thai',       native:'ภาษาไทย',     flag:'🇹🇭' },
  { code:'uk',  name:'Ukrainian',  native:'Українська',  flag:'🇺🇦' },
  { code:'id',  name:'Indonesian', native:'Bahasa',      flag:'🇮🇩' },
];

// ══════════════════════════════════════════════════════════════
// STATE
// ══════════════════════════════════════════════════════════════

const SS = {
  lang:      localStorage.getItem('siharu_lang')       || 'en',
  theme:     localStorage.getItem('siharu_theme')      || 'dark',
  contrast:  localStorage.getItem('siharu_contrast')   === 'true',
  motion:    localStorage.getItem('siharu_motion')     === 'true',
  textSize:  parseInt(localStorage.getItem('siharu_textsize') || '100'),
  chatNotif: localStorage.getItem('siharu_chat_notif') !== 'false',
  activeTab: 'appearance',
};

// ══════════════════════════════════════════════════════════════
// APPLY SETTINGS
// ══════════════════════════════════════════════════════════════

function applyTheme(theme) {
  document.body.classList.remove('dark-mode','sepia-mode','light-mode','site-light');
  if (theme === 'sepia') document.body.classList.add('sepia-mode','site-light');
  else if (theme === 'light') document.body.classList.add('light-mode','site-light');
  else document.body.classList.add('dark-mode');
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
// INJECT SETTINGS CSS
// ══════════════════════════════════════════════════════════════

function injectSettingsCSS() {
  if (document.getElementById('siharu-sett-v2-css')) return;
  const style = document.createElement('style');
  style.id = 'siharu-sett-v2-css';
  style.textContent = `
/* ══ SETTINGS BUTTON (header) ══ */
#siharu-sett-btn {
  display: flex; align-items: center; gap: 6px;
  padding: 5px 12px;
  background: transparent;
  border: 1px solid rgba(180,0,0,0.4);
  color: rgba(200,100,100,0.8);
  font-family: 'Share Tech Mono','Space Mono',monospace;
  font-size: 0.48rem; letter-spacing: 1.5px; cursor: pointer;
  transition: all 0.2s; text-transform: uppercase;
  position: relative; overflow: hidden;
}
#siharu-sett-btn::before {
  content: '';
  position: absolute; inset: 0;
  background: linear-gradient(135deg, transparent, rgba(200,0,0,0.06), transparent);
  transform: translateX(-100%);
  transition: transform 0.4s;
}
#siharu-sett-btn:hover::before { transform: translateX(100%); }
#siharu-sett-btn:hover {
  border-color: rgba(200,0,0,0.8); color: #ff4444;
  box-shadow: 0 0 12px rgba(200,0,0,0.2), inset 0 0 8px rgba(200,0,0,0.05);
}
.sett-btn-icon {
  font-size: 10px; display: inline-block;
  animation: settGearSpin 8s linear infinite;
  animation-play-state: paused;
}
#siharu-sett-btn:hover .sett-btn-icon { animation-play-state: running; }
@keyframes settGearSpin { to { transform: rotate(360deg); } }

/* ══ ONLINE PILL ══ */
#siharu-online-pill {
  display: flex; align-items: center; gap: 5px;
  padding: 4px 10px;
  border: 1px solid rgba(0,150,50,0.3);
  font-family: 'Space Mono',monospace; font-size: 0.38rem;
  color: rgba(0,180,70,0.7); letter-spacing: 1px;
  background: transparent; cursor: default;
}
.online-dot {
  width: 5px; height: 5px; border-radius: 50%;
  background: #00cc44; box-shadow: 0 0 6px #00cc44;
  animation: onlinePulse 2s ease-in-out infinite;
}
@keyframes onlinePulse { 0%,100%{opacity:1;box-shadow:0 0 6px #00cc44}50%{opacity:0.4;box-shadow:0 0 2px #00cc44} }

/* ══ SETTINGS OVERLAY ══ */
#siharu-sett-overlay {
  position: fixed; inset: 0; z-index: 11000;
  display: flex; align-items: center; justify-content: center;
  padding: 16px;
  background: rgba(0,0,0,0);
  backdrop-filter: blur(0px);
  pointer-events: none;
  transition: background 0.3s, backdrop-filter 0.3s;
}
#siharu-sett-overlay.open {
  background: rgba(0,0,0,0.88);
  backdrop-filter: blur(6px);
  pointer-events: all;
}

/* ══ SETTINGS PANEL ══ */
#siharu-sett-panel {
  width: min(820px, 96vw);
  max-height: min(90vh, 700px);
  display: flex; flex-direction: column;
  background: #030000;
  border: 1px solid rgba(200,0,0,0.4);
  position: relative;
  transform: scale(0.9) translateY(-20px);
  opacity: 0;
  transition: transform 0.35s cubic-bezier(0.34,1.56,0.64,1), opacity 0.3s;
  box-shadow:
    0 0 80px rgba(200,0,0,0.15),
    0 0 160px rgba(100,0,0,0.1),
    inset 0 0 80px rgba(100,0,0,0.04);
  overflow: hidden;
}
#siharu-sett-overlay.open #siharu-sett-panel {
  transform: scale(1) translateY(0);
  opacity: 1;
}

/* Animated border glow */
#siharu-sett-panel::before {
  content: '';
  position: absolute; inset: -1px;
  background: linear-gradient(90deg, transparent, #cc0000, transparent, #880000, transparent);
  background-size: 300% 100%;
  animation: settBorderFlow 3s linear infinite;
  z-index: -1;
  border-radius: inherit;
}
@keyframes settBorderFlow { 0%{background-position:0%} 100%{background-position:300%} }

/* Scanlines */
#siharu-sett-panel::after {
  content: '';
  position: absolute; inset: 0;
  background: repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(200,0,0,0.012) 3px, rgba(200,0,0,0.012) 4px);
  pointer-events: none; z-index: 10;
}

/* ══ PANEL HEADER ══ */
.sett-panel-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 20px;
  background: linear-gradient(180deg, rgba(20,0,0,0.9), rgba(8,0,0,0.8));
  border-bottom: 1px solid rgba(200,0,0,0.25);
  flex-shrink: 0; position: relative; z-index: 5;
}
/* Animated top bar */
.sett-panel-head::before {
  content: '';
  position: absolute; top: 0; left: 0; right: 0; height: 2px;
  background: linear-gradient(90deg, #330000, #cc0000, #ff3300, #cc0000, #330000);
  background-size: 200% 100%;
  animation: settTopFlow 2s linear infinite;
}
@keyframes settTopFlow { 0%{background-position:0%} 100%{background-position:200%} }

.sett-head-left { display: flex; align-items: center; gap: 12px; }

.sett-head-sigil {
  font-size: 14px; color: #cc0000;
  text-shadow: 0 0 12px rgba(200,0,0,0.6);
  animation: settGearSpin 4s linear infinite;
}

.sett-head-title {
  font-family: 'Share Tech Mono','Space Mono',monospace;
  font-size: 0.65rem; color: #ff3333; letter-spacing: 4px;
  text-shadow: 0 0 16px rgba(200,0,0,0.5);
}
.sett-head-sub {
  font-family: 'Space Mono',monospace;
  font-size: 0.36rem; color: rgba(120,60,60,0.8); letter-spacing: 2px;
  margin-top: 2px;
}

.sett-close-btn {
  background: transparent;
  border: 1px solid rgba(150,0,0,0.4);
  color: rgba(180,60,60,0.7);
  font-family: 'Space Mono',monospace; font-size: 0.48rem;
  padding: 6px 14px; cursor: pointer; letter-spacing: 2px;
  transition: all 0.2s; position: relative; overflow: hidden;
}
.sett-close-btn::before {
  content: '';
  position: absolute; inset: 0;
  background: rgba(200,0,0,0.1);
  transform: scaleX(0); transform-origin: left;
  transition: transform 0.2s;
}
.sett-close-btn:hover::before { transform: scaleX(1); }
.sett-close-btn:hover { border-color: #cc0000; color: #cc0000; }

/* ══ PANEL BODY ══ */
.sett-panel-body {
  display: grid; grid-template-columns: 160px 1fr;
  flex: 1; overflow: hidden; position: relative; z-index: 5;
}

/* ══ SIDEBAR TABS ══ */
.sett-sidebar {
  background: rgba(5,0,0,0.6);
  border-right: 1px solid rgba(150,0,0,0.2);
  padding: 8px 0; overflow-y: auto;
  scrollbar-width: thin; scrollbar-color: #330000 transparent;
}

.sett-sidebar-label {
  font-family: 'Space Mono',monospace; font-size: 0.36rem;
  color: rgba(100,30,30,0.6); letter-spacing: 3px;
  padding: 10px 14px 4px; text-transform: uppercase;
}

.sett-tab {
  display: flex; align-items: center; gap: 8px;
  width: 100%; padding: 10px 14px;
  background: transparent; border: none;
  border-left: 2px solid transparent;
  color: rgba(130,70,70,0.7);
  font-family: 'Space Mono',monospace; font-size: 0.42rem;
  letter-spacing: 1px; cursor: pointer; text-align: left;
  transition: all 0.15s; text-transform: uppercase;
  position: relative;
}
.sett-tab .sett-tab-icon { font-size: 10px; flex-shrink: 0; }
.sett-tab:hover { color: #cc0000; background: rgba(150,0,0,0.06); border-left-color: rgba(150,0,0,0.4); }
.sett-tab.active {
  color: #ff4444; background: rgba(150,0,0,0.12);
  border-left-color: #cc0000;
  text-shadow: 0 0 8px rgba(200,0,0,0.4);
}
.sett-tab.active::after {
  content: '';
  position: absolute; right: 0; top: 20%; bottom: 20%; width: 2px;
  background: linear-gradient(180deg, transparent, rgba(200,0,0,0.5), transparent);
}

/* ══ TAB CONTENT ══ */
.sett-content-area {
  overflow-y: auto; padding: 20px;
  scrollbar-width: thin; scrollbar-color: #330000 transparent;
}

.sett-tab-pane { display: none; }
.sett-tab-pane.active { display: block; animation: sett-fade-in 0.2s ease; }
@keyframes sett-fade-in { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }

.sett-pane-title {
  font-family: 'Space Mono',monospace; font-size: 0.45rem;
  color: #cc0000; letter-spacing: 3px; text-transform: uppercase;
  margin-bottom: 16px; padding-bottom: 8px;
  border-bottom: 1px solid rgba(200,0,0,0.2);
  display: flex; align-items: center; gap: 8px;
}
.sett-pane-title::before { content: '▶'; font-size: 0.38rem; opacity: 0.6; }

/* ══ APPEARANCE: Theme cards ══ */
.theme-cards {
  display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;
  margin-bottom: 16px;
}
@media(max-width:600px) { .theme-cards { grid-template-columns: 1fr; } }

.theme-card {
  padding: 14px 12px;
  background: rgba(10,0,5,0.6);
  border: 1px solid rgba(80,0,0,0.4);
  cursor: pointer; transition: all 0.2s;
  position: relative; overflow: hidden;
}
.theme-card::before {
  content: '';
  position: absolute; top: 0; left: 0; right: 0; height: 2px;
  background: transparent; transition: background 0.2s;
}
.theme-card:hover { border-color: rgba(150,0,0,0.6); }
.theme-card.active { border-color: rgba(200,0,0,0.6); background: rgba(150,0,0,0.12); }
.theme-card.active::before { background: linear-gradient(90deg, transparent, #cc0000, transparent); }

.theme-preview {
  width: 100%; height: 32px; border: 1px solid rgba(255,255,255,0.1);
  margin-bottom: 8px; position: relative; overflow: hidden;
}
.theme-preview.dark { background: linear-gradient(135deg, #030000, #0d0005); }
.theme-preview.dark::after { content:''; position:absolute; bottom:0; left:0; right:0; height:2px; background:linear-gradient(90deg,transparent,#cc0000,transparent); }
.theme-preview.sepia { background: linear-gradient(135deg, #1a0a00, #2a1500); }
.theme-preview.light { background: linear-gradient(135deg, #e8e0f0, #f0e8ff); }

.theme-card-name {
  font-family: 'Space Mono',monospace; font-size: 0.42rem;
  color: rgba(180,120,120,0.9); letter-spacing: 1px;
}
.theme-card.active .theme-card-name { color: #ff4444; }
.theme-card-check {
  position: absolute; top: 8px; right: 8px;
  font-size: 0.5rem; color: #cc0000;
  display: none;
}
.theme-card.active .theme-card-check { display: block; }

/* ══ LANGUAGE: Scrollable picker ══ */
.lang-search-wrap {
  position: relative; margin-bottom: 10px;
}
.lang-search {
  width: 100%; background: rgba(5,0,0,0.8);
  border: none; border-bottom: 1px solid rgba(150,0,0,0.4);
  color: rgba(200,150,150,0.9);
  font-family: 'Space Mono',monospace; font-size: 0.52rem;
  padding: 8px 10px; outline: none; letter-spacing: 1px;
}
.lang-search::placeholder { color: rgba(80,30,30,0.5); }
.lang-search:focus { border-bottom-color: #cc0000; }

.lang-scroller {
  height: 260px; overflow-y: auto;
  border: 1px solid rgba(80,0,0,0.3);
  scrollbar-width: thin; scrollbar-color: #330000 transparent;
}
.lang-option {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 12px; cursor: pointer;
  border-bottom: 1px solid rgba(40,0,0,0.3);
  transition: all 0.12s;
  position: relative;
}
.lang-option::before {
  content: '';
  position: absolute; left: 0; top: 0; bottom: 0; width: 2px;
  background: #cc0000; opacity: 0; transition: opacity 0.12s;
}
.lang-option:hover { background: rgba(100,0,0,0.08); }
.lang-option:hover::before { opacity: 0.5; }
.lang-option.selected { background: rgba(150,0,0,0.12); }
.lang-option.selected::before { opacity: 1; }
.lang-flag { font-size: 16px; flex-shrink: 0; }
.lang-names { flex: 1; }
.lang-name-en {
  font-family: 'Space Mono',monospace; font-size: 0.42rem;
  color: rgba(180,120,120,0.9); letter-spacing: 0.5px;
}
.lang-option.selected .lang-name-en { color: #ff4444; }
.lang-name-native {
  font-size: 0.38rem; color: rgba(100,50,50,0.6); margin-top: 1px;
}
.lang-check { font-size: 0.5rem; color: #cc0000; display: none; }
.lang-option.selected .lang-check { display: block; }

/* ══ ACCESSIBILITY ══ */
.access-row {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 0; border-bottom: 1px solid rgba(40,0,0,0.3);
}
.access-row:last-child { border-bottom: none; }
.access-label {
  font-family: 'Space Mono',monospace; font-size: 0.45rem;
  color: rgba(180,120,120,0.9); letter-spacing: 0.5px;
}
.access-hint {
  font-family: 'Space Mono',monospace; font-size: 0.36rem;
  color: rgba(80,30,30,0.7); margin-top: 2px; letter-spacing: 0.5px;
}

/* Cyberpunk toggle */
.sett-toggle { position: relative; width: 44px; height: 22px; flex-shrink: 0; }
.sett-toggle input { opacity: 0; width: 0; height: 0; position: absolute; }
.sett-toggle-sl {
  position: absolute; inset: 0;
  background: #020000; border: 1px solid rgba(150,0,0,0.4);
  border-radius: 11px; transition: all 0.25s; cursor: pointer;
}
.sett-toggle-sl::before {
  content: '';
  position: absolute; left: 2px; top: 2px;
  width: 16px; height: 16px; border-radius: 50%;
  background: rgba(100,30,30,0.8); transition: all 0.25s;
}
.sett-toggle input:checked + .sett-toggle-sl {
  background: rgba(0,120,0,0.12); border-color: #00cc44;
  box-shadow: 0 0 8px rgba(0,200,70,0.2);
}
.sett-toggle input:checked + .sett-toggle-sl::before {
  background: #00cc44; transform: translateX(22px);
  box-shadow: 0 0 8px #00cc44;
}

/* Text size slider */
.sett-slider {
  width: 100%; margin-top: 8px;
  -webkit-appearance: none; height: 4px;
  background: linear-gradient(90deg, rgba(200,0,0,0.3), rgba(200,0,0,0.1));
  border-radius: 2px; cursor: pointer; border: none; outline: none;
}
.sett-slider::-webkit-slider-thumb {
  -webkit-appearance: none; width: 16px; height: 16px;
  border-radius: 50%; background: #cc0000;
  box-shadow: 0 0 8px rgba(200,0,0,0.5); cursor: pointer;
}
.sett-slider::-moz-range-thumb {
  width: 16px; height: 16px; border-radius: 50%;
  background: #cc0000; box-shadow: 0 0 8px rgba(200,0,0,0.5);
  cursor: pointer; border: none;
}

/* ══ SITE LOGS ══ */
.logs-container {
  max-height: 240px; overflow-y: auto;
  border: 1px solid rgba(80,0,0,0.3);
  scrollbar-width: thin; scrollbar-color: #330000 transparent;
}
.log-entry-sett {
  padding: 10px 12px; border-bottom: 1px solid rgba(40,0,0,0.3);
  border-left: 2px solid rgba(100,0,0,0.3);
  transition: border-left-color 0.15s;
}
.log-entry-sett:hover { border-left-color: #cc0000; }
.log-date-sett {
  font-family: 'Space Mono',monospace; font-size: 0.36rem;
  color: rgba(100,40,40,0.7); letter-spacing: 1px; margin-bottom: 3px;
}
.log-title-sett {
  font-family: 'Space Mono',monospace; font-size: 0.45rem;
  color: rgba(200,100,100,0.9); margin-bottom: 4px;
}
.log-body-sett {
  font-family: 'Space Mono',monospace; font-size: 0.4rem;
  color: rgba(150,80,80,0.7); line-height: 1.6;
}

.logs-admin-form {
  margin-top: 12px; padding: 12px;
  border: 1px solid rgba(80,0,0,0.3); background: rgba(5,0,0,0.5);
  display: none;
}
.logs-admin-form.visible { display: block; }
.log-input, .log-textarea-sett {
  width: 100%; background: #000;
  border: none; border-bottom: 1px solid rgba(150,0,0,0.4);
  color: rgba(200,120,120,0.9);
  font-family: 'Space Mono',monospace; font-size: 0.45rem;
  padding: 6px 6px; outline: none; letter-spacing: 0.5px;
  margin-bottom: 8px; box-sizing: border-box;
}
.log-textarea-sett { border: 1px solid rgba(80,0,0,0.3); padding: 8px; height: 60px; resize: none; }
.sett-small-btn {
  background: transparent;
  border: 1px solid rgba(150,0,0,0.4);
  color: rgba(180,60,60,0.8);
  font-family: 'Space Mono',monospace; font-size: 0.4rem;
  padding: 5px 10px; cursor: pointer; letter-spacing: 1px; transition: 0.15s;
}
.sett-small-btn:hover { border-color: #cc0000; color: #cc0000; }

/* ══ FOOTER ══ */
.sett-panel-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 20px;
  border-top: 1px solid rgba(100,0,0,0.2);
  background: rgba(3,0,0,0.8);
  flex-shrink: 0; position: relative; z-index: 5;
}
.sett-footer-status {
  font-family: 'Space Mono',monospace; font-size: 0.38rem;
  color: rgba(80,30,30,0.8); letter-spacing: 1px;
}
.sett-footer-status em { color: #00cc44; font-style: normal; }

.sett-apply-btn {
  padding: 8px 20px;
  background: linear-gradient(135deg, rgba(120,0,0,0.9), rgba(80,0,0,0.9));
  border: 1px solid rgba(200,0,0,0.5);
  color: #ff4444;
  font-family: 'Space Mono',monospace; font-size: 0.45rem;
  letter-spacing: 2px; cursor: pointer;
  transition: all 0.2s; position: relative; overflow: hidden;
}
.sett-apply-btn::before {
  content: '';
  position: absolute; inset: 0;
  background: linear-gradient(135deg, transparent, rgba(255,100,100,0.08), transparent);
  transform: translateX(-100%); transition: transform 0.3s;
}
.sett-apply-btn:hover::before { transform: translateX(100%); }
.sett-apply-btn:hover {
  background: linear-gradient(135deg, rgba(200,0,0,0.9), rgba(140,0,0,0.9));
  box-shadow: 0 0 20px rgba(200,0,0,0.35); color: #fff;
}

/* ══ MOBILE ══ */
@media(max-width: 600px) {
  .sett-panel-body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
  .sett-sidebar {
    display: flex; overflow-x: auto;
    border-right: none; border-bottom: 1px solid rgba(100,0,0,0.2);
    padding: 0; scrollbar-width: none;
  }
  .sett-sidebar::-webkit-scrollbar { display: none; }
  .sett-sidebar-label { display: none; }
  .sett-tab {
    border-left: none; border-bottom: 2px solid transparent;
    flex-shrink: 0; white-space: nowrap; padding: 8px 12px;
  }
  .sett-tab.active { border-left: none; border-bottom-color: #cc0000; }
  .sett-tab.active::after { display: none; }
  .theme-cards { grid-template-columns: 1fr 1fr; }
}
`;
  document.head.appendChild(style);
}

// ══════════════════════════════════════════════════════════════
// BUILD HEADER CONTROLS
// ══════════════════════════════════════════════════════════════

function buildHeaderControls() {
  const container = document.querySelector('.header-container');
  if (!container) return;

  // Remove old separate buttons
  ['settings-btn','hdr-settings-btn','hdr-logs-btn','hdr-online-btn',
   'site-logs-tab','online-counter','header-right-controls'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });

  const wrap = document.createElement('div');
  wrap.id = 'header-right-controls';
  wrap.style.cssText = 'display:flex;align-items:center;gap:8px;margin-left:auto;';

  // Online pill
  wrap.innerHTML = `
    <div id="siharu-online-pill">
      <div class="online-dot"></div>
      <span id="online-count">—</span>&nbsp;ONLINE
    </div>
    <button id="siharu-sett-btn" onclick="openSettingsPanel()">
      <span class="sett-btn-icon">⚙</span>
      SETTINGS
    </button>
  `;
  container.appendChild(wrap);

  // Also keep the old site-theme-btn if it exists
  const oldThemeBtn = document.getElementById('site-theme-btn');
  if (oldThemeBtn) oldThemeBtn.style.display = 'none';

  refreshOnlineCount();
  setInterval(refreshOnlineCount, 30000);
}

async function refreshOnlineCount() {
  const el = document.getElementById('online-count');
  if (!el) return;
  try {
    if (window.sb) {
      // Count recent messages as a proxy for online users
      const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { count } = await window.sb.from('messages').select('username', { count: 'exact', head: true }).gte('created_at', cutoff).eq('is_ai', false);
      el.textContent = Math.max(1, (count || 0) + 1);
    } else {
      el.textContent = '1';
    }
  } catch { el.textContent = '1'; }
}

// ══════════════════════════════════════════════════════════════
// BUILD SETTINGS PANEL
// ══════════════════════════════════════════════════════════════

function buildSettingsPanel() {
  if (document.getElementById('siharu-sett-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'siharu-sett-overlay';
  overlay.innerHTML = `
    <div id="siharu-sett-panel">
      <!-- Header -->
      <div class="sett-panel-head">
        <div class="sett-head-left">
          <div class="sett-head-sigil">⚙</div>
          <div>
            <div class="sett-head-title">SYSTEM_CONFIG</div>
            <div class="sett-head-sub">// WNCORE NEXUS · USER PREFERENCES</div>
          </div>
        </div>
        <button class="sett-close-btn" onclick="closeSettingsPanel()">✕ CLOSE</button>
      </div>

      <!-- Body -->
      <div class="sett-panel-body">
        <!-- Sidebar -->
        <div class="sett-sidebar">
          <div class="sett-sidebar-label">// DISPLAY</div>
          <button class="sett-tab active" data-pane="appearance" onclick="switchSettPane('appearance')">
            <span class="sett-tab-icon">◈</span>Appearance
          </button>
          <button class="sett-tab" data-pane="language" onclick="switchSettPane('language')">
            <span class="sett-tab-icon">🌐</span>Language
          </button>
          <div class="sett-sidebar-label">// SYSTEM</div>
          <button class="sett-tab" data-pane="access" onclick="switchSettPane('access')">
            <span class="sett-tab-icon">♿</span>Access
          </button>
          <button class="sett-tab" data-pane="chat" onclick="switchSettPane('chat')">
            <span class="sett-tab-icon">📡</span>Chat
          </button>
          <div class="sett-sidebar-label">// ARCHIVE</div>
          <button class="sett-tab" data-pane="logs" onclick="switchSettPane('logs')">
            <span class="sett-tab-icon">◈</span>Site Logs
          </button>
          <button class="sett-tab" data-pane="network" onclick="switchSettPane('network')">
            <span class="sett-tab-icon">●</span>Network
          </button>
        </div>

        <!-- Content -->
        <div class="sett-content-area">

          <!-- APPEARANCE -->
          <div class="sett-tab-pane active" id="pane-appearance">
            <div class="sett-pane-title">Interface Theme</div>
            <div class="theme-cards">
              <div class="theme-card ${SS.theme==='dark'?'active':''}" onclick="selectTheme('dark')">
                <div class="theme-preview dark"></div>
                <div class="theme-card-name">DARK MODE</div>
                <div class="theme-card-check">✓</div>
              </div>
              <div class="theme-card ${SS.theme==='sepia'?'active':''}" onclick="selectTheme('sepia')">
                <div class="theme-preview sepia"></div>
                <div class="theme-card-name">SEPIA</div>
                <div class="theme-card-check">✓</div>
              </div>
              <div class="theme-card ${SS.theme==='light'?'active':''}" onclick="selectTheme('light')">
                <div class="theme-preview light"></div>
                <div class="theme-card-name">LIGHT</div>
                <div class="theme-card-check">✓</div>
              </div>
            </div>
          </div>

          <!-- LANGUAGE -->
          <div class="sett-tab-pane" id="pane-language">
            <div class="sett-pane-title">Language / Translation</div>
            <div class="lang-search-wrap">
              <input type="text" class="lang-search" id="lang-search-input" placeholder="Search language..." autocomplete="off" oninput="filterLangs(this.value)" />
            </div>
            <div class="lang-scroller" id="lang-scroller"></div>
          </div>

          <!-- ACCESSIBILITY -->
          <div class="sett-tab-pane" id="pane-access">
            <div class="sett-pane-title">Accessibility</div>
            <div class="access-row">
              <div>
                <div class="access-label">High Contrast</div>
                <div class="access-hint">// Increase border and text contrast</div>
              </div>
              <label class="sett-toggle">
                <input type="checkbox" id="sett-contrast-chk" ${SS.contrast?'checked':''} onchange="SS.contrast=this.checked">
                <div class="sett-toggle-sl"></div>
              </label>
            </div>
            <div class="access-row">
              <div>
                <div class="access-label">Reduce Motion</div>
                <div class="access-hint">// Disable animations and transitions</div>
              </div>
              <label class="sett-toggle">
                <input type="checkbox" id="sett-motion-chk" ${SS.motion?'checked':''} onchange="SS.motion=this.checked">
                <div class="sett-toggle-sl"></div>
              </label>
            </div>
            <div class="access-row" style="flex-direction:column;align-items:flex-start;gap:8px;">
              <div class="access-label">Text Size — <span id="sett-size-lbl">${SS.textSize}%</span></div>
              <input type="range" class="sett-slider" min="80" max="150" step="5" value="${SS.textSize}"
                oninput="SS.textSize=parseInt(this.value);document.getElementById('sett-size-lbl').textContent=this.value+'%'" />
              <div style="font-family:'Space Mono',monospace;font-size:0.36rem;color:rgba(100,40,40,0.6);letter-spacing:1px;">80% — 150%</div>
            </div>
          </div>

          <!-- CHAT -->
          <div class="sett-tab-pane" id="pane-chat">
            <div class="sett-pane-title">Chat Configuration</div>
            <div class="access-row">
              <div>
                <div class="access-label">Notifications</div>
                <div class="access-hint">// Alert when new signals arrive</div>
              </div>
              <label class="sett-toggle">
                <input type="checkbox" id="sett-notif-chk" ${SS.chatNotif?'checked':''} onchange="SS.chatNotif=this.checked">
                <div class="sett-toggle-sl"></div>
              </label>
            </div>
            <div class="access-row">
              <div class="access-label">Frequency</div>
              <div style="font-family:'Space Mono',monospace;font-size:0.48rem;color:#cc0000;letter-spacing:2px;">88.7 FM</div>
            </div>
          </div>

          <!-- SITE LOGS -->
          <div class="sett-tab-pane" id="pane-logs">
            <div class="sett-pane-title">Site Transmission Log</div>
            <div style="display:flex;gap:8px;margin-bottom:10px;">
              <button class="sett-small-btn" onclick="renderSettLogs()">↻ Refresh</button>
              <button class="sett-small-btn" id="sett-log-auth-btn" onclick="settLogsAuth()">⚡ Edit Mode</button>
            </div>
            <div class="logs-container" id="sett-logs-container">
              <div style="padding:16px;font-family:'Space Mono',monospace;font-size:0.4rem;color:rgba(100,40,40,0.5);letter-spacing:1px;">Loading logs...</div>
            </div>
            <div class="logs-admin-form" id="sett-log-form">
              <div class="access-label" style="margin-bottom:6px;">ADD LOG ENTRY</div>
              <input type="date" class="log-input" id="sett-log-date" />
              <input type="text" class="log-input" id="sett-log-title" placeholder="LOG TITLE..." maxlength="80" />
              <textarea class="log-textarea-sett" id="sett-log-body" placeholder="Log content..."></textarea>
              <button class="sett-small-btn" onclick="addSettLog()">▶ ADD</button>
            </div>
          </div>

          <!-- NETWORK -->
          <div class="sett-tab-pane" id="pane-network">
            <div class="sett-pane-title">Network Status</div>
            <div class="access-row">
              <div class="access-label">Online Survivors</div>
              <div style="font-family:'Space Mono',monospace;font-size:0.55rem;color:#00cc44;" id="sett-online-count">—</div>
            </div>
            <div class="access-row">
              <div class="access-label">Signal</div>
              <div style="font-family:'Space Mono',monospace;font-size:0.45rem;color:#cc0000;">88.7 FM · NODE 09</div>
            </div>
            <div class="access-row">
              <div class="access-label">Supabase</div>
              <div id="sett-sb-status" style="font-family:'Space Mono',monospace;font-size:0.45rem;color:rgba(100,40,40,0.6);">Checking...</div>
            </div>
            <div class="access-row">
              <div class="access-label">Newspaper</div>
              <a href="newspaper.html" style="font-family:'Space Mono',monospace;font-size:0.45rem;color:#cc0000;text-decoration:none;letter-spacing:1px;">
                → THE SIGNAL CHRONICLE
              </a>
            </div>
          </div>

        </div>
      </div>

      <!-- Footer -->
      <div class="sett-panel-footer">
        <div class="sett-footer-status">STATUS: <em>OPERATIONAL</em></div>
        <button class="sett-apply-btn" onclick="applySettingsAndClose()">▶ APPLY CHANGES</button>
      </div>
    </div>
  `;

  overlay.addEventListener('click', e => { if (e.target === overlay) closeSettingsPanel(); });
  document.body.appendChild(overlay);

  // Build language list
  buildLangList();
}

// ══════════════════════════════════════════════════════════════
// PANEL CONTROL
// ══════════════════════════════════════════════════════════════

function openSettingsPanel() {
  buildSettingsPanel();
  const overlay = document.getElementById('siharu-sett-overlay');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  switchSettPane(SS.activeTab || 'appearance');
  renderSettLogs();
  checkSBStatus();
  const onlineEl = document.getElementById('sett-online-count');
  const onlinePill = document.getElementById('online-count');
  if (onlineEl && onlinePill) onlineEl.textContent = onlinePill.textContent;
}

function closeSettingsPanel() {
  const overlay = document.getElementById('siharu-sett-overlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

function switchSettPane(pane) {
  SS.activeTab = pane;
  document.querySelectorAll('.sett-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.pane === pane);
  });
  document.querySelectorAll('.sett-tab-pane').forEach(p => {
    p.classList.remove('active');
  });
  const el = document.getElementById(`pane-${pane}`);
  if (el) el.classList.add('active');
}

// ══════════════════════════════════════════════════════════════
// THEME + LANG
// ══════════════════════════════════════════════════════════════

window.selectTheme = function(theme) {
  SS.theme = theme;
  applyTheme(theme);
  document.querySelectorAll('.theme-card').forEach(card => {
    const isActive = card.querySelector('.theme-card-name')?.textContent?.toLowerCase().startsWith(theme);
    card.classList.toggle('active', isActive);
  });
};

function buildLangList(filter = '') {
  const scroller = document.getElementById('lang-scroller');
  if (!scroller) return;
  const filtered = filter ? LANG_LIST.filter(l =>
    l.name.toLowerCase().includes(filter.toLowerCase()) ||
    l.native.toLowerCase().includes(filter.toLowerCase())
  ) : LANG_LIST;

  scroller.innerHTML = filtered.map(l => `
    <div class="lang-option ${SS.lang === l.code ? 'selected' : ''}" onclick="selectLang('${l.code}')">
      <span class="lang-flag">${l.flag}</span>
      <div class="lang-names">
        <div class="lang-name-en">${l.name}</div>
        <div class="lang-name-native">${l.native}</div>
      </div>
      <span class="lang-check">✓</span>
    </div>
  `).join('');
}

window.filterLangs = function(val) { buildLangList(val); };

window.selectLang = function(code) {
  SS.lang = code;
  translatePage(code);
  buildLangList(document.getElementById('lang-search-input')?.value || '');
};

// ══════════════════════════════════════════════════════════════
// SITE LOGS (integrated)
// ══════════════════════════════════════════════════════════════

const LOGS_ADMIN_USER = 'theMainauthor345';
const LOGS_ADMIN_PASS = 'illgetoutofthisworld275745397';
let logsAdminMode = false;

function loadLogs() {
  try {
    const raw = localStorage.getItem('site_logs_data');
    return raw ? JSON.parse(raw) : getDefaultLogs();
  } catch { return getDefaultLogs(); }
}

function saveLogs(logs) {
  localStorage.setItem('site_logs_data', JSON.stringify(logs));
}

function getDefaultLogs() {
  return [
    { id: 1, date: '2032-03-31', title: 'SITE INITIALIZED', content: 'WNCORE archive established. Signal active on 88.7. Waiting.' },
    { id: 2, date: '2032-04-05', title: 'OUTBREAK BEGINS', content: 'Nepal reports confirmed. Signal spreading. Archive documenting everything.' },
  ];
}

function renderSettLogs() {
  const container = document.getElementById('sett-logs-container');
  if (!container) return;
  const logs = loadLogs();
  if (!logs.length) {
    container.innerHTML = '<div style="padding:12px;font-family:Space Mono,monospace;font-size:0.4rem;color:rgba(100,40,40,0.5);">No logs yet.</div>';
    return;
  }
  container.innerHTML = [...logs].sort((a,b) => new Date(b.date) - new Date(a.date)).map(log => `
    <div class="log-entry-sett">
      <div class="log-date-sett">${log.date}</div>
      <div class="log-title-sett">${log.title}</div>
      <div class="log-body-sett">${log.content}</div>
    </div>
  `).join('');

  const form = document.getElementById('sett-log-form');
  if (form) form.classList.toggle('visible', logsAdminMode);
  const authBtn = document.getElementById('sett-log-auth-btn');
  if (authBtn) authBtn.textContent = logsAdminMode ? '⚡ EDIT ON' : '⚡ Edit Mode';
}

window.settLogsAuth = function() {
  if (logsAdminMode) { logsAdminMode = false; renderSettLogs(); return; }
  const u = prompt('Operator ID:');
  const p = prompt('Auth Key:');
  if (u === LOGS_ADMIN_USER && p === LOGS_ADMIN_PASS) {
    logsAdminMode = true;
    sessionStorage.setItem('logs_admin', '1');
    const today = new Date().toISOString().split('T')[0];
    const dateEl = document.getElementById('sett-log-date');
    if (dateEl) dateEl.value = today;
    renderSettLogs();
  } else {
    alert('// ACCESS DENIED');
  }
};

window.addSettLog = function() {
  if (!logsAdminMode) return;
  const date  = document.getElementById('sett-log-date')?.value;
  const title = document.getElementById('sett-log-title')?.value.trim();
  const body  = document.getElementById('sett-log-body')?.value.trim();
  if (!date || !title || !body) { alert('All fields required'); return; }
  const logs = loadLogs();
  logs.unshift({ id: Date.now(), date, title, content: body });
  saveLogs(logs);
  document.getElementById('sett-log-title').value = '';
  document.getElementById('sett-log-body').value = '';
  renderSettLogs();
};

// ══════════════════════════════════════════════════════════════
// NETWORK STATUS
// ══════════════════════════════════════════════════════════════

async function checkSBStatus() {
  const el = document.getElementById('sett-sb-status');
  if (!el) return;
  try {
    if (window.sb) {
      const { error } = await window.sb.from('world_state').select('day').limit(1);
      el.textContent = error ? '⚠ CONNECTED (error)' : '✓ CONNECTED';
      el.style.color = error ? '#cc8800' : '#00cc44';
    } else {
      el.textContent = '○ NOT CONNECTED';
      el.style.color = 'rgba(150,0,0,0.6)';
    }
  } catch { el.textContent = '✗ OFFLINE'; el.style.color = '#cc0000'; }
}

// ══════════════════════════════════════════════════════════════
// APPLY + CLOSE
// ══════════════════════════════════════════════════════════════

window.applySettingsAndClose = function() {
  const contrast = document.getElementById('sett-contrast-chk');
  const motion   = document.getElementById('sett-motion-chk');
  const notif    = document.getElementById('sett-notif-chk');
  if (contrast) SS.contrast  = contrast.checked;
  if (motion)   SS.motion    = motion.checked;
  if (notif)    SS.chatNotif = notif.checked;
  saveAndApply();
  closeSettingsPanel();
};

// Keep these global for backward compat
window.openSettingsModal  = openSettingsPanel;
window.closeSettingsModal = closeSettingsPanel;
window.switchSettTab      = switchSettPane;

// ══════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════

function initSettings() {
  injectSettingsCSS();
  applyAllSettings();
  hideGoogleBranding();
  injectGoogleTranslate();
  buildHeaderControls();

  if (SS.lang && SS.lang !== 'en') {
    setTimeout(() => translatePage(SS.lang), 2000);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSettings);
} else {
  initSettings();
}

window.sihariSettings = { open: openSettingsPanel, close: closeSettingsPanel, SS };
