/**
 * SIHARU SETTINGS SYSTEM v3
 * Unified settings panel with integrated:
 * - Appearance / Language / Accessibility / Chat
 * - Online Counter (live tab inside panel)
 * - Site Logs (view + admin edit inside panel)
 * 
 * Removes standalone floating site-logs-tab and online-counter pill
 * Everything lives inside the settings overlay
 */

// ══════════════════════════════════════════════════════════════
// GOOGLE TRANSLATE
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
    style.textContent = `.goog-te-banner-frame,.goog-te-menu-frame,#goog-gt-tt,.goog-te-balloon-frame,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-yAWNEb-VIpgJd-fmcmS-sn54Q,.skiptranslate iframe,body>.skiptranslate{display:none!important;visibility:hidden!important;opacity:0!important;height:0!important;width:0!important;}body{top:0!important;}#goog-gt-tt{display:none!important;}`;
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
// SITE LOGS DATA
// ══════════════════════════════════════════════════════════════

const LOGS_ADMIN_USER = 'theMainauthor345';
const LOGS_ADMIN_PASS = 'illgetoutofthisworld275745397';
let logsAdminMode = sessionStorage.getItem('logs_admin') === '1';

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
    { id: 2, date: '2032-04-05', title: 'OUTBREAK BEGINS',  content: 'Nepal reports confirmed. Signal spreading. Obsedia rain detected globally. Archive documenting everything.' },
  ];
}

// ══════════════════════════════════════════════════════════════
// INJECT SETTINGS CSS
// ══════════════════════════════════════════════════════════════

function injectSettingsCSS() {
  if (document.getElementById('siharu-sett-v3-css')) return;
  const style = document.createElement('style');
  style.id = 'siharu-sett-v3-css';
  style.textContent = `
/* ══ SETTINGS BUTTON ══ */
#header-right-controls {
  display: flex !important;
  align-items: center !important;
  gap: 8px;
  margin-left: auto;
  flex-shrink: 0;
}

#siharu-sett-btn {
  display:flex !important;
  align-items:center;
  gap:6px;
  padding:8px 14px;
  background:transparent;
  border:1px solid rgba(180,0,0,0.65);
  color:rgba(200,100,100,0.95);
  font-family:'Share Tech Mono','Space Mono',monospace;
  font-size:0.75rem;
  letter-spacing:1px;
  cursor:pointer;
  transition:all 0.2s;
  text-transform:uppercase;
  position:relative;
  overflow:hidden;
  white-space:nowrap;
  flex-shrink: 0;
}
#siharu-sett-btn::before{
  content:'';position:absolute;inset:0;
  background:linear-gradient(135deg,transparent,rgba(200,0,0,0.07),transparent);
  transform:translateX(-100%);transition:transform 0.4s;
}
#siharu-sett-btn:hover::before{transform:translateX(100%);}
#siharu-sett-btn:hover{border-color:rgba(200,0,0,0.85);color:#ff5555;box-shadow:0 0 14px rgba(200,0,0,0.22),inset 0 0 8px rgba(200,0,0,0.06);}
.sett-btn-icon{font-size:11px;display:inline-block;animation:settGearSpin 8s linear infinite;animation-play-state:paused;}
#siharu-sett-btn:hover .sett-btn-icon{animation-play-state:running;}
@keyframes settGearSpin{to{transform:rotate(360deg);}}

/* ══ OVERLAY ══ */
#siharu-sett-overlay{
  position:fixed;inset:0;z-index:11000;
  display:flex;align-items:center;justify-content:center;padding:16px;
  background:rgba(0,0,0,0);backdrop-filter:blur(0px);
  pointer-events:none;transition:background 0.3s,backdrop-filter 0.3s;
}
#siharu-sett-overlay.open{
  background:rgba(0,0,0,0.9);backdrop-filter:blur(8px);pointer-events:all;
}

/* ══ PANEL ══ */
#siharu-sett-panel{
  width:min(840px,96vw);max-height:min(88vh,680px);
  display:flex;flex-direction:column;
  background:#030000;border:1px solid rgba(200,0,0,0.35);
  position:relative;overflow:hidden;
  transform:scale(0.9) translateY(-20px);opacity:0;
  transition:transform 0.35s cubic-bezier(0.34,1.56,0.64,1),opacity 0.3s;
  box-shadow:0 0 80px rgba(200,0,0,0.15),0 0 160px rgba(100,0,0,0.08),inset 0 0 80px rgba(100,0,0,0.04);
}
#siharu-sett-overlay.open #siharu-sett-panel{transform:scale(1) translateY(0);opacity:1;}
#siharu-sett-panel::before{
  content:'';position:absolute;inset:-1px;
  background:linear-gradient(90deg,transparent,#cc0000,transparent,#880000,transparent);
  background-size:300% 100%;animation:settBorderFlow 3s linear infinite;z-index:-1;
}
#siharu-sett-panel::after{
  content:'';position:absolute;inset:0;
  background:repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(200,0,0,0.012) 3px,rgba(200,0,0,0.012) 4px);
  pointer-events:none;z-index:10;
}
@keyframes settBorderFlow{0%{background-position:0%}100%{background-position:300%}}

/* ══ PANEL HEADER ══ */
.sett-panel-head{
  display:flex;align-items:center;justify-content:space-between;
  padding:14px 20px;
  background:linear-gradient(180deg,rgba(20,0,0,0.9),rgba(8,0,0,0.8));
  border-bottom:1px solid rgba(200,0,0,0.25);
  flex-shrink:0;position:relative;z-index:5;
}
.sett-panel-head::before{
  content:'';position:absolute;top:0;left:0;right:0;height:2px;
  background:linear-gradient(90deg,#330000,#cc0000,#ff3300,#cc0000,#330000);
  background-size:200% 100%;animation:settTopFlow 2s linear infinite;
}
@keyframes settTopFlow{0%{background-position:0%}100%{background-position:200%}}
.sett-head-left{display:flex;align-items:center;gap:12px;}
.sett-head-sigil{font-size:14px;color:#cc0000;text-shadow:0 0 12px rgba(200,0,0,0.6);animation:settGearSpin 4s linear infinite;}
.sett-head-title{font-family:'Share Tech Mono','Space Mono',monospace;font-size:0.65rem;color:#ff3333;letter-spacing:4px;text-shadow:0 0 16px rgba(200,0,0,0.5);}
.sett-head-sub{font-family:'Space Mono',monospace;font-size:0.36rem;color:rgba(120,60,60,0.8);letter-spacing:2px;margin-top:2px;}
.sett-close-btn{
  background:transparent;border:1px solid rgba(150,0,0,0.4);color:rgba(180,60,60,0.7);
  font-family:'Space Mono',monospace;font-size:0.48rem;padding:6px 14px;cursor:pointer;
  letter-spacing:2px;transition:all 0.2s;position:relative;overflow:hidden;
}
.sett-close-btn::before{content:'';position:absolute;inset:0;background:rgba(200,0,0,0.1);transform:scaleX(0);transform-origin:left;transition:transform 0.2s;}
.sett-close-btn:hover::before{transform:scaleX(1);}
.sett-close-btn:hover{border-color:#cc0000;color:#cc0000;}

/* ══ PANEL BODY ══ */
.sett-panel-body{display:grid;grid-template-columns:170px 1fr;flex:1;overflow:hidden;position:relative;z-index:5;}

/* ══ SIDEBAR ══ */
.sett-sidebar{
  background:rgba(5,0,0,0.6);border-right:1px solid rgba(150,0,0,0.2);
  padding:8px 0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#330000 transparent;
}
.sett-sidebar-label{
  font-family:'Space Mono',monospace;font-size:0.36rem;color:rgba(100,30,30,0.6);
  letter-spacing:3px;padding:10px 14px 4px;text-transform:uppercase;
}
.sett-tab{
  display:flex;align-items:center;gap:8px;width:100%;padding:10px 14px;
  background:transparent;border:none;border-left:2px solid transparent;
  color:rgba(130,70,70,0.7);font-family:'Space Mono',monospace;font-size:0.42rem;
  letter-spacing:1px;cursor:pointer;text-align:left;transition:all 0.15s;text-transform:uppercase;position:relative;
}
.sett-tab .sett-tab-icon{font-size:10px;flex-shrink:0;}
.sett-tab:hover{color:#cc0000;background:rgba(150,0,0,0.06);border-left-color:rgba(150,0,0,0.4);}
.sett-tab.active{color:#ff4444;background:rgba(150,0,0,0.12);border-left-color:#cc0000;text-shadow:0 0 8px rgba(200,0,0,0.4);}
.sett-tab.active::after{content:'';position:absolute;right:0;top:20%;bottom:20%;width:2px;background:linear-gradient(180deg,transparent,rgba(200,0,0,0.5),transparent);}
.sett-tab-badge{
  margin-left:auto;background:rgba(200,0,0,0.25);border:1px solid rgba(200,0,0,0.4);
  color:#cc0000;font-size:0.32rem;padding:1px 5px;border-radius:2px;
}

/* ══ CONTENT AREA ══ */
.sett-content-area{overflow-y:auto;padding:20px;scrollbar-width:thin;scrollbar-color:#330000 transparent;}
.sett-tab-pane{display:none;}
.sett-tab-pane.active{display:block;animation:sett-fade-in 0.2s ease;}
@keyframes sett-fade-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
.sett-pane-title{
  font-family:'Space Mono',monospace;font-size:0.45rem;color:#cc0000;
  letter-spacing:3px;text-transform:uppercase;margin-bottom:16px;padding-bottom:8px;
  border-bottom:1px solid rgba(200,0,0,0.2);display:flex;align-items:center;gap:8px;
}
.sett-pane-title::before{content:'▶';font-size:0.38rem;opacity:0.6;}

/* ══ THEME CARDS ══ */
.theme-cards{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:16px;}
@media(max-width:600px){.theme-cards{grid-template-columns:1fr;}}
.theme-card{
  padding:14px 12px;background:rgba(10,0,5,0.6);
  border:1px solid rgba(80,0,0,0.4);cursor:pointer;transition:all 0.2s;position:relative;overflow:hidden;
}
.theme-card::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:transparent;transition:background 0.2s;}
.theme-card:hover{border-color:rgba(150,0,0,0.6);}
.theme-card.active{border-color:rgba(200,0,0,0.6);background:rgba(150,0,0,0.12);}
.theme-card.active::before{background:linear-gradient(90deg,transparent,#cc0000,transparent);}
.theme-preview{width:100%;height:32px;border:1px solid rgba(255,255,255,0.1);margin-bottom:8px;position:relative;overflow:hidden;}
.theme-preview.dark{background:linear-gradient(135deg,#030000,#0d0005);}
.theme-preview.dark::after{content:'';position:absolute;bottom:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#cc0000,transparent);}
.theme-preview.sepia{background:linear-gradient(135deg,#1a0a00,#2a1500);}
.theme-preview.light{background:linear-gradient(135deg,#e8e0f0,#f0e8ff);}
.theme-card-name{font-family:'Space Mono',monospace;font-size:0.42rem;color:rgba(180,120,120,0.9);letter-spacing:1px;}
.theme-card.active .theme-card-name{color:#ff4444;}
.theme-card-check{position:absolute;top:8px;right:8px;font-size:0.5rem;color:#cc0000;display:none;}
.theme-card.active .theme-card-check{display:block;}

/* ══ LANG LIST ══ */
.lang-search{
  width:100%;background:rgba(5,0,0,0.8);border:none;border-bottom:1px solid rgba(150,0,0,0.4);
  color:rgba(200,150,150,0.9);font-family:'Space Mono',monospace;font-size:0.52rem;
  padding:8px 10px;outline:none;letter-spacing:1px;margin-bottom:10px;
}
.lang-search::placeholder{color:rgba(80,30,30,0.5);}
.lang-search:focus{border-bottom-color:#cc0000;}
.lang-scroller{height:240px;overflow-y:auto;border:1px solid rgba(80,0,0,0.3);scrollbar-width:thin;scrollbar-color:#330000 transparent;}
.lang-option{
  display:flex;align-items:center;gap:10px;padding:9px 12px;cursor:pointer;
  border-bottom:1px solid rgba(40,0,0,0.3);transition:all 0.12s;position:relative;
}
.lang-option::before{content:'';position:absolute;left:0;top:0;bottom:0;width:2px;background:#cc0000;opacity:0;transition:opacity 0.12s;}
.lang-option:hover{background:rgba(100,0,0,0.08);}
.lang-option:hover::before{opacity:0.5;}
.lang-option.selected{background:rgba(150,0,0,0.12);}
.lang-option.selected::before{opacity:1;}
.lang-flag{font-size:16px;flex-shrink:0;}
.lang-names{flex:1;}
.lang-name-en{font-family:'Space Mono',monospace;font-size:0.42rem;color:rgba(180,120,120,0.9);letter-spacing:0.5px;}
.lang-option.selected .lang-name-en{color:#ff4444;}
.lang-name-native{font-size:0.38rem;color:rgba(100,50,50,0.6);margin-top:1px;}
.lang-check{font-size:0.5rem;color:#cc0000;display:none;}
.lang-option.selected .lang-check{display:block;}

/* ══ ACCESSIBILITY ══ */
.access-row{
  display:flex;align-items:center;justify-content:space-between;
  padding:12px 0;border-bottom:1px solid rgba(40,0,0,0.3);
}
.access-row:last-child{border-bottom:none;}
.access-label{font-family:'Space Mono',monospace;font-size:0.45rem;color:rgba(180,120,120,0.9);letter-spacing:0.5px;}
.access-hint{font-family:'Space Mono',monospace;font-size:0.36rem;color:rgba(80,30,30,0.7);margin-top:2px;letter-spacing:0.5px;}
.sett-toggle{position:relative;width:44px;height:22px;flex-shrink:0;}
.sett-toggle input{opacity:0;width:0;height:0;position:absolute;}
.sett-toggle-sl{
  position:absolute;inset:0;background:#020000;border:1px solid rgba(150,0,0,0.4);
  border-radius:11px;transition:all 0.25s;cursor:pointer;
}
.sett-toggle-sl::before{
  content:'';position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;
  background:rgba(100,30,30,0.8);transition:all 0.25s;
}
.sett-toggle input:checked+.sett-toggle-sl{background:rgba(0,120,0,0.12);border-color:#00cc44;box-shadow:0 0 8px rgba(0,200,70,0.2);}
.sett-toggle input:checked+.sett-toggle-sl::before{background:#00cc44;transform:translateX(22px);box-shadow:0 0 8px #00cc44;}
.sett-slider{
  width:100%;margin-top:8px;-webkit-appearance:none;height:4px;
  background:linear-gradient(90deg,rgba(200,0,0,0.3),rgba(200,0,0,0.1));
  border-radius:2px;cursor:pointer;border:none;outline:none;
}
.sett-slider::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#cc0000;box-shadow:0 0 8px rgba(200,0,0,0.5);cursor:pointer;}
.sett-slider::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#cc0000;box-shadow:0 0 8px rgba(200,0,0,0.5);cursor:pointer;border:none;}

/* ══ ONLINE COUNTER TAB ══ */
.online-tab-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;}
.online-stat-card{
  background:rgba(5,0,0,0.7);border:1px solid rgba(80,0,0,0.4);
  border-top:2px solid #cc0000;padding:14px;text-align:center;
}
.online-stat-val{font-family:'Share Tech Mono','Space Mono',monospace;font-size:1.8rem;color:#cc0000;text-shadow:0 0 12px rgba(200,0,0,0.4);}
.online-stat-lbl{font-family:'Space Mono',monospace;font-size:0.36rem;color:rgba(100,40,40,0.8);letter-spacing:2px;margin-top:4px;}
.online-pulse{
  display:inline-block;width:8px;height:8px;border-radius:50%;
  background:#00cc44;box-shadow:0 0 8px #00cc44;
  animation:onlinePulse 2s ease-in-out infinite;vertical-align:middle;margin-right:5px;
}
@keyframes onlinePulse{0%,100%{opacity:1;box-shadow:0 0 8px #00cc44}50%{opacity:0.4;box-shadow:0 0 3px #00cc44}}
.online-user-list{
  max-height:200px;overflow-y:auto;border:1px solid rgba(50,0,0,0.3);
  scrollbar-width:thin;scrollbar-color:#330000 transparent;
}
.online-user-row{
  display:flex;align-items:center;gap:8px;padding:8px 12px;
  border-bottom:1px solid rgba(30,0,0,0.3);font-family:'Space Mono',monospace;font-size:0.4rem;
  color:rgba(180,120,120,0.8);
}
.online-user-dot{width:6px;height:6px;border-radius:50%;background:#00cc44;box-shadow:0 0 5px #00cc44;flex-shrink:0;}
.online-refresh-btn{
  background:transparent;border:1px solid rgba(150,0,0,0.4);color:rgba(180,80,80,0.8);
  font-family:'Space Mono',monospace;font-size:0.4rem;letter-spacing:1px;
  padding:5px 10px;cursor:pointer;transition:0.15s;margin-top:10px;
}
.online-refresh-btn:hover{border-color:#cc0000;color:#cc0000;}

/* ══ SITE LOGS TAB ══ */
.logs-toolbar{display:flex;gap:6px;margin-bottom:10px;align-items:center;}
.sett-small-btn{
  background:transparent;border:1px solid rgba(150,0,0,0.4);color:rgba(180,60,60,0.8);
  font-family:'Space Mono',monospace;font-size:0.4rem;padding:5px 10px;cursor:pointer;letter-spacing:1px;transition:0.15s;
}
.sett-small-btn:hover{border-color:#cc0000;color:#cc0000;}
.sett-small-btn.active{border-color:#cc0000;color:#cc0000;background:rgba(200,0,0,0.1);}
.logs-container{
  max-height:220px;overflow-y:auto;border:1px solid rgba(80,0,0,0.3);
  scrollbar-width:thin;scrollbar-color:#330000 transparent;margin-bottom:12px;
}
.log-entry-sett{
  padding:10px 12px;border-bottom:1px solid rgba(40,0,0,0.3);border-left:2px solid rgba(100,0,0,0.3);
  transition:border-left-color 0.15s;
}
.log-entry-sett:hover{border-left-color:#cc0000;}
.log-date-sett{font-family:'Space Mono',monospace;font-size:0.32rem;color:rgba(100,40,40,0.7);letter-spacing:1px;margin-bottom:3px;}
.log-title-sett{font-family:'Space Mono',monospace;font-size:0.42rem;color:#cc0000;letter-spacing:1px;margin-bottom:4px;}
.log-body-sett{font-family:'Space Mono',monospace;font-size:0.38rem;color:rgba(140,80,80,0.7);line-height:1.65;}
.log-edit-btn-inline{
  background:transparent;border:none;color:#330000;font-family:'Space Mono',monospace;
  font-size:0.3rem;cursor:pointer;padding:2px 5px;transition:0.15s;float:right;
}
.log-edit-btn-inline:hover{color:#cc0000;}
.logs-admin-form{
  border:1px solid rgba(80,0,0,0.3);padding:12px;background:rgba(5,0,0,0.5);
}
.log-input-sett,.log-textarea-sett{
  width:100%;background:#000;border:none;border-bottom:1px solid rgba(150,0,0,0.4);
  color:rgba(200,120,120,0.9);font-family:'Space Mono',monospace;font-size:0.45rem;
  padding:6px;outline:none;letter-spacing:0.5px;margin-bottom:8px;box-sizing:border-box;
}
.log-textarea-sett{border:1px solid rgba(80,0,0,0.3);padding:8px;height:55px;resize:none;}
.log-input-sett::placeholder,.log-textarea-sett::placeholder{color:#330000;font-size:0.36rem;}
.log-form-row{display:flex;gap:6px;}
.log-form-row .log-input-sett{flex:1;}
.log-modal-overlay{
  display:none;position:fixed;inset:0;z-index:12000;
  background:rgba(0,0,0,0.95);align-items:center;justify-content:center;padding:16px;
}
.log-modal-overlay.open{display:flex;}
.log-modal-box{
  width:min(340px,96vw);background:#040000;border:1px solid #440000;border-top:2px solid #cc0000;
  padding:20px;display:flex;flex-direction:column;gap:10px;font-family:'Space Mono',monospace;
}
.log-modal-title{font-size:0.46rem;color:#cc0000;letter-spacing:2px;}
.log-modal-actions{display:flex;gap:7px;margin-top:4px;}
.log-del-btn{
  background:transparent;border:1px solid #440000;color:#660000;
  font-family:'Space Mono',monospace;font-size:0.38rem;padding:6px 10px;cursor:pointer;transition:0.15s;
}
.log-del-btn:hover{border-color:#ff0000;color:#ff0000;}

/* ══ NETWORK STATUS ══ */
.net-row{
  display:flex;align-items:center;justify-content:space-between;
  padding:10px 0;border-bottom:1px solid rgba(40,0,0,0.3);
}
.net-row:last-child{border-bottom:none;}
.net-label{font-family:'Space Mono',monospace;font-size:0.45rem;color:rgba(180,120,120,0.9);letter-spacing:0.5px;}

/* ══ FOOTER ══ */
.sett-panel-footer{
  display:flex;align-items:center;justify-content:space-between;
  padding:10px 20px;border-top:1px solid rgba(100,0,0,0.2);
  background:rgba(3,0,0,0.8);flex-shrink:0;position:relative;z-index:5;
}
.sett-footer-status{font-family:'Space Mono',monospace;font-size:0.38rem;color:rgba(80,30,30,0.8);letter-spacing:1px;}
.sett-footer-status em{color:#00cc44;font-style:normal;}
.sett-apply-btn{
  padding:8px 20px;background:linear-gradient(135deg,rgba(120,0,0,0.9),rgba(80,0,0,0.9));
  border:1px solid rgba(200,0,0,0.5);color:#ff4444;font-family:'Space Mono',monospace;
  font-size:0.45rem;letter-spacing:2px;cursor:pointer;transition:all 0.2s;position:relative;overflow:hidden;
}
.sett-apply-btn::before{content:'';position:absolute;inset:0;background:linear-gradient(135deg,transparent,rgba(255,100,100,0.08),transparent);transform:translateX(-100%);transition:transform 0.3s;}
.sett-apply-btn:hover::before{transform:translateX(100%);}
.sett-apply-btn:hover{background:linear-gradient(135deg,rgba(200,0,0,0.9),rgba(140,0,0,0.9));box-shadow:0 0 20px rgba(200,0,0,0.35);color:#fff;}

/* ══ MOBILE ══ */
@media(max-width:600px){
  .sett-panel-body{grid-template-columns:1fr;grid-template-rows:auto 1fr;}
  .sett-sidebar{display:flex;overflow-x:auto;border-right:none;border-bottom:1px solid rgba(100,0,0,0.2);padding:0;scrollbar-width:none;}
  .sett-sidebar::-webkit-scrollbar{display:none;}
  .sett-sidebar-label{display:none;}
  .sett-tab{border-left:none;border-bottom:2px solid transparent;flex-shrink:0;white-space:nowrap;padding:8px 12px;}
  .sett-tab.active{border-left:none;border-bottom-color:#cc0000;}
  .sett-tab.active::after{display:none;}
  .theme-cards{grid-template-columns:1fr 1fr;}
  .online-tab-grid{grid-template-columns:1fr;}
}
`;
  document.head.appendChild(style);
}

// ══════════════════════════════════════════════════════════════
// BUILD HEADER BUTTON
// ══════════════════════════════════════════════════════════════

function buildHeaderControls() {
  const container = document.querySelector('.header-container');
  if (!container) {
    console.warn('[Settings] header-container not found!');
    return;
  }

  console.log('[Settings] Building header controls, found container:', container);

  // FIRST: Hide the old theme button immediately
  const oldThemeBtn = document.getElementById('site-theme-btn');
  if (oldThemeBtn) {
    console.log('[Settings] Found and hiding old theme btn');
    oldThemeBtn.style.cssText = 'display:none !important;visibility:hidden !important;';
  }

  // Remove old separate controls
  ['settings-btn','hdr-settings-btn','hdr-logs-btn','hdr-online-btn',
   'site-logs-tab','online-counter','header-right-controls','siharu-online-pill'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      console.log('[Settings] Removing old control:', id);
      el.remove();
    }
  });

  const wrap = document.createElement('div');
  wrap.id = 'header-right-controls';
  wrap.style.cssText = 'display:flex !important;align-items:center !important;gap:8px;margin-left:auto;';
  wrap.innerHTML = `
    <button id="siharu-sett-btn" onclick="openSettingsPanel()" style="display:flex !important;">
      <span class="sett-btn-icon">⚙</span>
      SETTINGS
    </button>
  `;
  container.appendChild(wrap);
  console.log('[Settings] Header button created:', document.getElementById('siharu-sett-btn'));

  const newBtn = document.getElementById('siharu-sett-btn');
  if (newBtn) {
    // Verify button is visible
    console.log('[Settings] Button computed style:', {
      display: window.getComputedStyle(newBtn).display,
      visibility: window.getComputedStyle(newBtn).visibility,
      opacity: window.getComputedStyle(newBtn).opacity
    });
  }
}

// ══════════════════════════════════════════════════════════════
// ONLINE COUNTER (internal to settings)
// ══════════════════════════════════════════════════════════════

let _onlineInterval = null;

async function loadOnlineData() {
  const countEl = document.getElementById('sett-online-val');
  const listEl  = document.getElementById('sett-online-list');
  if (!countEl && !listEl) return;

  try {
    let count = 1;
    let users = [];
    if (window.sb) {
      const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data } = await window.sb.from('messages')
        .select('username,created_at')
        .gte('created_at', cutoff)
        .eq('is_ai', false)
        .order('created_at', { ascending: false })
        .limit(20);
      if (data) {
        const seen = new Set();
        users = data.filter(m => { if (seen.has(m.username)) return false; seen.add(m.username); return true; });
        count = Math.max(1, users.length + 1); // +1 for WNCORE_ADMIN always
      }
    }
    if (countEl) countEl.textContent = count;
    // Update header badge too if ever needed

    if (listEl) {
      const rows = [{ username: 'WNCORE_ADMIN', isAdmin: true }, ...users.slice(0,8)].map(u => `
        <div class="online-user-row">
          <div class="online-user-dot"></div>
          <span>${u.username || u}${u.isAdmin ? ' 🖥️' : ''}</span>
          ${u.created_at ? `<span style="margin-left:auto;font-size:0.32rem;color:rgba(80,30,30,0.6);">${Math.floor((Date.now()-new Date(u.created_at).getTime())/60000)}m ago</span>` : ''}
        </div>
      `).join('');
      listEl.innerHTML = rows || '<div class="online-user-row">No recent users</div>';
    }
  } catch {
    if (countEl) countEl.textContent = '1';
  }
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

      <div class="sett-panel-body">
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
            <span class="sett-tab-icon">♿</span>Accessibility
          </button>
          <button class="sett-tab" data-pane="chat" onclick="switchSettPane('chat')">
            <span class="sett-tab-icon">📡</span>Chat
          </button>
          <div class="sett-sidebar-label">// ARCHIVE</div>
          <button class="sett-tab" data-pane="online" onclick="switchSettPane('online')">
            <span class="sett-tab-icon">●</span>Online<span class="sett-tab-badge" id="sett-online-badge">—</span>
          </button>
          <button class="sett-tab" data-pane="logs" onclick="switchSettPane('logs')">
            <span class="sett-tab-icon">◈</span>Site Logs
          </button>
          <button class="sett-tab" data-pane="network" onclick="switchSettPane('network')">
            <span class="sett-tab-icon">⚡</span>Network
          </button>
        </div>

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
            <input type="text" class="lang-search" id="lang-search-input" placeholder="Search language..." autocomplete="off" oninput="filterLangs(this.value)" />
            <div class="lang-scroller" id="lang-scroller"></div>
          </div>

          <!-- ACCESSIBILITY -->
          <div class="sett-tab-pane" id="pane-access">
            <div class="sett-pane-title">Accessibility</div>
            <div class="access-row">
              <div><div class="access-label">High Contrast</div><div class="access-hint">// Increase border and text contrast</div></div>
              <label class="sett-toggle"><input type="checkbox" id="sett-contrast-chk" ${SS.contrast?'checked':''} onchange="SS.contrast=this.checked"><div class="sett-toggle-sl"></div></label>
            </div>
            <div class="access-row">
              <div><div class="access-label">Reduce Motion</div><div class="access-hint">// Disable animations and transitions</div></div>
              <label class="sett-toggle"><input type="checkbox" id="sett-motion-chk" ${SS.motion?'checked':''} onchange="SS.motion=this.checked"><div class="sett-toggle-sl"></div></label>
            </div>
            <div class="access-row" style="flex-direction:column;align-items:flex-start;gap:8px;">
              <div class="access-label">Text Size — <span id="sett-size-lbl">${SS.textSize}%</span></div>
              <input type="range" class="sett-slider" min="80" max="150" step="5" value="${SS.textSize}" oninput="SS.textSize=parseInt(this.value);document.getElementById('sett-size-lbl').textContent=this.value+'%'" />
              <div style="font-family:'Space Mono',monospace;font-size:0.36rem;color:rgba(100,40,40,0.6);letter-spacing:1px;">80% — 150%</div>
            </div>
          </div>

          <!-- CHAT -->
          <div class="sett-tab-pane" id="pane-chat">
            <div class="sett-pane-title">Chat Configuration</div>
            <div class="access-row">
              <div><div class="access-label">Notifications</div><div class="access-hint">// Alert when new signals arrive</div></div>
              <label class="sett-toggle"><input type="checkbox" id="sett-notif-chk" ${SS.chatNotif?'checked':''} onchange="SS.chatNotif=this.checked"><div class="sett-toggle-sl"></div></label>
            </div>
            <div class="access-row">
              <div class="access-label">Frequency</div>
              <div style="font-family:'Space Mono',monospace;font-size:0.48rem;color:#cc0000;letter-spacing:2px;">88.7 FM</div>
            </div>
          </div>

          <!-- ONLINE COUNTER -->
          <div class="sett-tab-pane" id="pane-online">
            <div class="sett-pane-title">Online Survivors</div>
            <div class="online-tab-grid">
              <div class="online-stat-card">
                <div class="online-stat-val" id="sett-online-val">—</div>
                <div class="online-stat-lbl">ONLINE NOW</div>
              </div>
              <div class="online-stat-card">
                <div class="online-stat-val" style="color:#00cc44;font-size:1.2rem;">
                  <span class="online-pulse"></span>LIVE
                </div>
                <div class="online-stat-lbl">WNCORE STATUS</div>
              </div>
            </div>
            <div style="font-family:'Space Mono',monospace;font-size:0.38rem;color:rgba(100,40,40,0.8);letter-spacing:1px;margin-bottom:8px;">RECENT ACTIVE USERS</div>
            <div class="online-user-list" id="sett-online-list">
              <div class="online-user-row"><div class="online-user-dot"></div>Loading...</div>
            </div>
            <button class="online-refresh-btn" onclick="loadOnlineData()">↻ REFRESH</button>
          </div>

          <!-- SITE LOGS -->
          <div class="sett-tab-pane" id="pane-logs">
            <div class="sett-pane-title">Site Transmission Log</div>
            <div class="logs-toolbar">
              <button class="sett-small-btn" onclick="renderSettLogs()">↻ Refresh</button>
              <button class="sett-small-btn" id="sett-log-auth-btn" onclick="settLogsAuth()">⚡ Edit Mode</button>
              <span id="sett-log-mode-lbl" style="font-family:'Space Mono',monospace;font-size:0.34rem;color:rgba(80,30,30,0.7);letter-spacing:1px;margin-left:auto;">VIEW ONLY</span>
            </div>
            <div class="logs-container" id="sett-logs-container">
              <div style="padding:14px;font-family:'Space Mono',monospace;font-size:0.4rem;color:rgba(100,40,40,0.5);letter-spacing:1px;">Loading logs...</div>
            </div>
            <div class="logs-admin-form" id="sett-log-form" style="display:none;">
              <div style="font-family:'Space Mono',monospace;font-size:0.36rem;color:#cc0000;letter-spacing:2px;margin-bottom:8px;">ADD LOG ENTRY</div>
              <div class="log-form-row">
                <input type="date" class="log-input-sett" id="sett-log-date" style="max-width:130px;"/>
                <input type="text" class="log-input-sett" id="sett-log-title" placeholder="LOG TITLE..." maxlength="80"/>
              </div>
              <textarea class="log-textarea-sett" id="sett-log-body" placeholder="Log content..."></textarea>
              <div style="display:flex;gap:6px;">
                <button class="sett-small-btn" onclick="addSettLog()">▶ ADD</button>
                <button class="sett-small-btn" onclick="settLogsLogout()" style="color:#440000;border-color:#330000;">LOGOUT</button>
              </div>
            </div>
          </div>

          <!-- NETWORK -->
          <div class="sett-tab-pane" id="pane-network">
            <div class="sett-pane-title">Network Status</div>
            <div class="net-row">
              <div class="net-label">Supabase</div>
              <div id="sett-sb-status" style="font-family:'Space Mono',monospace;font-size:0.45rem;color:rgba(100,40,40,0.6);">Checking...</div>
            </div>
            <div class="net-row">
              <div class="net-label">Signal</div>
              <div style="font-family:'Space Mono',monospace;font-size:0.45rem;color:#cc0000;">88.7 FM · NODE 09</div>
            </div>
            <div class="net-row">
              <div class="net-label">Newspaper</div>
              <a href="newspaper.html" style="font-family:'Space Mono',monospace;font-size:0.45rem;color:#cc0000;text-decoration:none;letter-spacing:1px;">→ THE SIGNAL CHRONICLE</a>
            </div>
            <div class="net-row">
              <div class="net-label">Decoded string</div>
              <div style="font-family:'Space Mono',monospace;font-size:0.45rem;color:#ff8800;letter-spacing:2px;">0.315126</div>
            </div>
          </div>

        </div>
      </div>

      <div class="sett-panel-footer">
        <div class="sett-footer-status">STATUS: <em>OPERATIONAL</em></div>
        <button class="sett-apply-btn" onclick="applySettingsAndClose()">▶ APPLY CHANGES</button>
      </div>
    </div>
  `;

  // Log edit modal
  const logModal = document.createElement('div');
  logModal.className = 'log-modal-overlay';
  logModal.id = 'sett-log-edit-modal';
  logModal.innerHTML = `
    <div class="log-modal-box">
      <div class="log-modal-title">EDIT LOG ENTRY</div>
      <input type="date" class="log-input-sett" id="sett-edit-date"/>
      <input type="text" class="log-input-sett" id="sett-edit-title" placeholder="Title..." maxlength="80"/>
      <textarea class="log-textarea-sett" id="sett-edit-content" style="height:70px;"></textarea>
      <div class="log-modal-actions">
        <button class="sett-small-btn" onclick="settLogSaveEdit()">▶ SAVE</button>
        <button class="log-del-btn" onclick="settLogDelete()">DELETE</button>
        <button class="log-del-btn" onclick="document.getElementById('sett-log-edit-modal').classList.remove('open')">CANCEL</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  document.body.appendChild(logModal);

  overlay.addEventListener('click', e => { if (e.target === overlay) closeSettingsPanel(); });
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
  loadOnlineData();
  checkSBStatus();
  if (_onlineInterval) clearInterval(_onlineInterval);
  _onlineInterval = setInterval(loadOnlineData, 15000);
}

function closeSettingsPanel() {
  const overlay = document.getElementById('siharu-sett-overlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
  if (_onlineInterval) { clearInterval(_onlineInterval); _onlineInterval = null; }
}

function switchSettPane(pane) {
  SS.activeTab = pane;
  document.querySelectorAll('.sett-tab').forEach(btn => btn.classList.toggle('active', btn.dataset.pane === pane));
  document.querySelectorAll('.sett-tab-pane').forEach(p => p.classList.remove('active'));
  const el = document.getElementById(`pane-${pane}`);
  if (el) el.classList.add('active');
  if (pane === 'online') loadOnlineData();
  if (pane === 'network') checkSBStatus();
}

// ══════════════════════════════════════════════════════════════
// THEME + LANG
// ══════════════════════════════════════════════════════════════

window.selectTheme = function(theme) {
  SS.theme = theme;
  applyTheme(theme);
  document.querySelectorAll('.theme-card').forEach(card => {
    const n = card.querySelector('.theme-card-name')?.textContent?.toLowerCase();
    card.classList.toggle('active', n && n.startsWith(theme));
  });
};

function buildLangList(filter = '') {
  const scroller = document.getElementById('lang-scroller');
  if (!scroller) return;
  const filtered = filter
    ? LANG_LIST.filter(l => l.name.toLowerCase().includes(filter.toLowerCase()) || l.native.toLowerCase().includes(filter.toLowerCase()))
    : LANG_LIST;
  scroller.innerHTML = filtered.map(l => `
    <div class="lang-option ${SS.lang === l.code ? 'selected' : ''}" onclick="selectLang('${l.code}')">
      <span class="lang-flag">${l.flag}</span>
      <div class="lang-names"><div class="lang-name-en">${l.name}</div><div class="lang-name-native">${l.native}</div></div>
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
// SITE LOGS
// ══════════════════════════════════════════════════════════════

let settEditingId = null;

function renderSettLogs() {
  const container = document.getElementById('sett-logs-container');
  if (!container) return;
  const logs = loadLogs();
  if (!logs.length) {
    container.innerHTML = '<div style="padding:12px;font-family:Space Mono,monospace;font-size:0.4rem;color:rgba(100,40,40,0.5);">No logs yet.</div>';
    return;
  }
  const sorted = [...logs].sort((a,b) => new Date(b.date) - new Date(a.date));
  container.innerHTML = sorted.map(log => `
    <div class="log-entry-sett">
      ${logsAdminMode ? `<button class="log-edit-btn-inline" onclick="settOpenLogEdit(${log.id})">✎</button>` : ''}
      <div class="log-date-sett">${log.date}</div>
      <div class="log-title-sett">${escHtml(log.title)}</div>
      <div class="log-body-sett">${escHtml(log.content)}</div>
    </div>
  `).join('');

  const form = document.getElementById('sett-log-form');
  const lbl  = document.getElementById('sett-log-mode-lbl');
  const btn  = document.getElementById('sett-log-auth-btn');
  if (form) form.style.display = logsAdminMode ? 'block' : 'none';
  if (lbl)  { lbl.textContent = logsAdminMode ? '⚡ OPERATOR' : 'VIEW ONLY'; lbl.style.color = logsAdminMode ? '#cc0000' : 'rgba(80,30,30,0.7)'; }
  if (btn)  btn.classList.toggle('active', logsAdminMode);
}

window.settLogsAuth = function() {
  if (logsAdminMode) { logsAdminMode = false; sessionStorage.removeItem('logs_admin'); renderSettLogs(); return; }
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

window.settLogsLogout = function() { logsAdminMode = false; sessionStorage.removeItem('logs_admin'); renderSettLogs(); };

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

window.settOpenLogEdit = function(id) {
  if (!logsAdminMode) return;
  const logs = loadLogs();
  const log  = logs.find(l => l.id == id);
  if (!log) return;
  settEditingId = id;
  document.getElementById('sett-edit-date').value = log.date;
  document.getElementById('sett-edit-title').value = log.title;
  document.getElementById('sett-edit-content').value = log.content;
  document.getElementById('sett-log-edit-modal').classList.add('open');
};

window.settLogSaveEdit = function() {
  if (!settEditingId) return;
  const logs = loadLogs();
  const log  = logs.find(l => l.id == settEditingId);
  if (!log) return;
  log.date    = document.getElementById('sett-edit-date').value;
  log.title   = document.getElementById('sett-edit-title').value.trim();
  log.content = document.getElementById('sett-edit-content').value.trim();
  saveLogs(logs);
  renderSettLogs();
  document.getElementById('sett-log-edit-modal').classList.remove('open');
  settEditingId = null;
};

window.settLogDelete = function() {
  if (!settEditingId) return;
  if (!confirm('Delete this log entry?')) return;
  let logs = loadLogs();
  logs = logs.filter(l => l.id != settEditingId);
  saveLogs(logs);
  renderSettLogs();
  document.getElementById('sett-log-edit-modal').classList.remove('open');
  settEditingId = null;
};

function escHtml(s) {
  return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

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
  const c = document.getElementById('sett-contrast-chk');
  const m = document.getElementById('sett-motion-chk');
  const n = document.getElementById('sett-notif-chk');
  if (c) SS.contrast  = c.checked;
  if (m) SS.motion    = m.checked;
  if (n) SS.chatNotif = n.checked;
  saveAndApply();
  closeSettingsPanel();
};

// Global aliases
window.openSettingsModal  = openSettingsPanel;
window.closeSettingsModal = closeSettingsPanel;
window.openSettingsPanel  = openSettingsPanel;
window.closeSettingsPanel = closeSettingsPanel;
window.switchSettPane     = switchSettPane;

// ══════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════

function initSettings() {
  console.log('[Settings] Initializing settings system...');
  injectSettingsCSS();
  console.log('[Settings] CSS injected');
  applyAllSettings();
  console.log('[Settings] All settings applied');
  hideGoogleBranding();
  injectGoogleTranslate();
  console.log('[Settings] Google Translate injected');
  buildHeaderControls();
  console.log('[Settings] Header controls built');
  if (SS.lang && SS.lang !== 'en') setTimeout(() => translatePage(SS.lang), 2000);
  console.log('[Settings] Init complete!');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSettings);
} else {
  initSettings();
}

window.sihariSettings = { open: openSettingsPanel, close: closeSettingsPanel, SS };
