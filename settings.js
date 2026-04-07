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

function getRandomSymbol(tab) {
  const symbols = DEAD_LANG_SYMBOLS[tab] || ['◈'];
  return symbols[Math.floor(Math.random() * symbols.length)];
}

const LANGUAGES = {
  'en': 'English',
  'zh': 'Mandarin Chinese',
  'hi': 'Hindi',
  'es': 'Spanish',
  'fr': 'French',
  'ar': 'Arabic',
  'pt': 'Portuguese',
  'ru': 'Russian',
  'ja': 'Japanese',
  'bn': 'Bengali',
  'de': 'German',
  'pa': 'Punjabi',
  'ko': 'Korean',
  'vi': 'Vietnamese',
  'mr': 'Marathi',
  'tr': 'Turkish',
  'it': 'Italian',
  'pl': 'Polish',
  'th': 'Thai',
  'uk': 'Ukrainian'
};

// Built-in English translations (no file fetch needed)
const EN_TRANSLATIONS = {
  "settings.title": "SETTINGS",
  "settings.language": "LANGUAGE",
  "settings.appearance": "APPEARANCE",
  "settings.accessibility": "ACCESSIBILITY",
  "settings.chat": "CHAT",
  "settings.activity": "SITE ACTIVITY",
  "lang.english": "English",
  "appearance.theme": "Theme",
  "appearance.dark": "Dark Mode",
  "appearance.sepia": "Sepia Mode",
  "appearance.light": "Light Mode (Galaxy)",
  "access.contrast": "High Contrast Mode",
  "access.motion": "Reduce Motion",
  "access.textsize": "Text Size",
  "chat.notifications": "Entity Chat Notifications",
  "activity.users": "Online Users",
  "activity.logs": "Recent Activity",
  "activity.loading": "Loading...",
};

class SihariSettings {
  constructor() {
    this.currentLang = localStorage.getItem('siharu_lang') || 'en';
    this.currentTheme = localStorage.getItem('siharu_theme') || 'dark';
    this.highContrast = localStorage.getItem('siharu_contrast') === 'true';
    this.reduceMotion = localStorage.getItem('siharu_motion') === 'true';
    this.textSize = parseInt(localStorage.getItem('siharu_textsize')) || 100;
    this.chatNotifications = localStorage.getItem('siharu_chat_notif') !== 'false';
    this.translations = { ...EN_TRANSLATIONS };
    this.init();
  }

  async init() {
    // Only try to fetch non-English translations
    if (this.currentLang !== 'en') {
      await this.loadTranslations();
    }
    this.applySettings();
    this.createSettingsButton();
    this.setupGalaxyForIndex();
  }

  async loadTranslations() {
    // Try to load translation file, fall back to English silently
    try {
      const response = await fetch(`locales/${this.currentLang}.json`);
      if (response.ok) {
        const data = await response.json();
        this.translations = { ...EN_TRANSLATIONS, ...data };
        return;
      }
    } catch (err) {
      // File not found or network error — use English
    }
    // Fall back to English built-ins
    this.translations = { ...EN_TRANSLATIONS };
  }

  t(key, defaultVal) {
    return this.translations[key] || defaultVal || key;
  }

  applySettings() {
    document.body.classList.remove('dark-mode', 'sepia-mode', 'light-mode');
    if (this.currentTheme === 'sepia') {
      document.body.classList.add('sepia-mode');
      document.body.classList.add('light-mode');
    } else if (this.currentTheme === 'light') {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.add('dark-mode');
    }

    document.body.classList.toggle('high-contrast-mode', this.highContrast);
    document.body.classList.toggle('reduce-motion', this.reduceMotion);
    document.documentElement.style.fontSize = (this.textSize / 100) * 16 + 'px';
  }

  setLanguage(lang) {
    this.currentLang = lang;
    localStorage.setItem('siharu_lang', lang);
    // Show a notice instead of full reload (since translations are mostly cosmetic)
    this.loadTranslations().then(() => {
      // Re-render any open settings modal
      const content = document.getElementById('settings-content');
      if (content) {
        // Rebuild current tab
        const activeTab = document.querySelector('.settings-tab-btn[style*="rgba(200"]');
        if (activeTab) this.switchTab(activeTab.dataset.tab, content, document.querySelector('#settings-modal .tab-buttons-wrap') || activeTab.parentElement);
      }
    });
  }

  setTheme(theme) {
    this.currentTheme = theme;
    localStorage.setItem('siharu_theme', theme);
    this.applySettings();
    if (theme === 'light') {
      this.initGalaxy();
    } else {
      const gc = document.getElementById('galaxy-container');
      if (gc) gc.remove();
    }
  }

  setHighContrast(enabled) {
    this.highContrast = enabled;
    localStorage.setItem('siharu_contrast', enabled);
    this.applySettings();
  }

  setReduceMotion(enabled) {
    this.reduceMotion = enabled;
    localStorage.setItem('siharu_motion', enabled);
    this.applySettings();
  }

  setTextSize(size) {
    this.textSize = size;
    localStorage.setItem('siharu_textsize', size);
    this.applySettings();
  }

  setChatNotifications(enabled) {
    this.chatNotifications = enabled;
    localStorage.setItem('siharu_chat_notif', enabled);
  }

  createSettingsButton() {
    const button = document.createElement('button');
    button.id = 'settings-btn';
    button.className = 'settings-btn';
    button.textContent = getRandomSymbol('appearance');
    button.title = 'Open Settings';
    button.style.cssText = `
      position: fixed;
      top: calc(var(--header-h, 76px) + 90px);
      left: 14px;
      z-index: 495;
      background: rgba(10, 0, 0, 0.95);
      border: 1px solid #330000;
      color: #cc0000;
      font-family: 'Space Mono', monospace;
      font-size: 1.2rem;
      width: 40px;
      height: 40px;
      border-radius: 2px;
      cursor: pointer;
      transition: 0.2s;
    `;
    button.onmouseover = () => {
      button.style.background = 'rgba(20, 0, 0, 0.95)';
      button.style.borderColor = '#cc0000';
    };
    button.onmouseout = () => {
      button.style.background = 'rgba(10, 0, 0, 0.95)';
      button.style.borderColor = '#330000';
    };
    button.onclick = () => this.openSettingsModal();
    document.body.appendChild(button);
  }

  openSettingsModal() {
    let modal = document.getElementById('settings-modal');
    if (!modal) {
      modal = this.createSettingsModal();
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
  }

  createSettingsModal() {
    const modal = document.createElement('div');
    modal.id = 'settings-modal';
    modal.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 9000;
      background: rgba(0, 0, 0, 0.97);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    `;

    const shell = document.createElement('div');
    shell.style.cssText = `
      width: min(600px, 96vw);
      max-height: 94dvh;
      overflow-y: auto;
      background: #030000;
      border: 2px solid #cc0000;
      padding: 24px;
      font-family: 'Space Mono', monospace;
      color: #ccbbbb;
      position: relative;
    `;

    const title = document.createElement('div');
    title.style.cssText = `font-size: 1.5rem; color: #ff0000; letter-spacing: 2px; margin-bottom: 20px; text-transform: uppercase;`;
    title.textContent = this.t('settings.title', 'SETTINGS');
    shell.appendChild(title);

    const tabsContainer = document.createElement('div');
    tabsContainer.className = 'tab-buttons-wrap';
    tabsContainer.style.cssText = `display: flex; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; border-bottom: 1px solid #330000; padding-bottom: 12px;`;
    shell.appendChild(tabsContainer);

    const contentArea = document.createElement('div');
    contentArea.id = 'settings-content';
    contentArea.style.cssText = `min-height: 300px;`;
    shell.appendChild(contentArea);

    const tabs = [
      { id: 'language',      label: this.t('settings.language', 'LANGUAGE') },
      { id: 'appearance',    label: this.t('settings.appearance', 'APPEARANCE') },
      { id: 'accessibility', label: this.t('settings.accessibility', 'ACCESSIBILITY') },
      { id: 'chat',          label: this.t('settings.chat', 'CHAT') },
    ];

    tabs.forEach(tab => {
      const btn = document.createElement('button');
      btn.className = 'settings-tab-btn';
      btn.dataset.tab = tab.id;
      btn.textContent = getRandomSymbol(tab.id) + ' ' + tab.label;
      btn.style.cssText = `background: transparent; border: 1px solid #330000; color: #550000; font-family: 'Space Mono', monospace; font-size: 0.5rem; padding: 8px 12px; cursor: pointer; letter-spacing: 1px; transition: 0.2s;`;
      btn.onmouseover = () => { btn.style.borderColor = '#cc0000'; btn.style.color = '#cc0000'; };
      btn.onmouseout  = () => { btn.style.borderColor = '#330000'; btn.style.color = '#550000'; };
      btn.onclick = () => this.switchTab(tab.id, contentArea, tabsContainer);
      tabsContainer.appendChild(btn);
    });

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕ CLOSE';
    closeBtn.style.cssText = `position: absolute; top: 14px; right: 14px; background: transparent; border: 1px solid #330000; color: #550000; font-family: 'Space Mono', monospace; font-size: 0.4rem; padding: 6px 12px; cursor: pointer; letter-spacing: 1px;`;
    closeBtn.onclick = () => modal.style.display = 'none';
    shell.appendChild(closeBtn);

    modal.appendChild(shell);
    setTimeout(() => this.switchTab('language', contentArea, tabsContainer), 100);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });

    return modal;
  }

  switchTab(tabId, contentArea, tabsContainer) {
    tabsContainer.querySelectorAll('.settings-tab-btn').forEach(btn => {
      if (btn.dataset.tab === tabId) {
        btn.style.background = 'rgba(200, 0, 0, 0.1)';
        btn.style.color = '#cc0000';
        btn.style.borderColor = '#cc0000';
      } else {
        btn.style.background = 'transparent';
        btn.style.color = '#550000';
        btn.style.borderColor = '#330000';
      }
    });
    contentArea.innerHTML = this.renderTabContent(tabId);
  }

  renderTabContent(tabId) {
    switch (tabId) {
      case 'language':      return this.renderLanguageTab();
      case 'appearance':    return this.renderAppearanceTab();
      case 'accessibility': return this.renderAccessibilityTab();
      case 'chat':          return this.renderChatTab();
      default: return '';
    }
  }

  renderLanguageTab() {
    let html = `<div style="padding: 16px 0; max-height: 400px; overflow-y: auto;">`;
    Object.entries(LANGUAGES).forEach(([code, name]) => {
      const isSelected = code === this.currentLang;
      html += `
        <button onclick="window.sihariSettings.setLanguage('${code}')" style="
          display: block; width: 100%; padding: 10px 12px; margin-bottom: 8px;
          background: ${isSelected ? 'rgba(200, 0, 0, 0.1)' : 'transparent'};
          border: 1px solid ${isSelected ? '#cc0000' : '#330000'};
          color: ${isSelected ? '#cc0000' : '#550000'};
          font-family: 'Space Mono', monospace; font-size: 0.5rem;
          cursor: pointer; text-align: left; letter-spacing: 1px; transition: 0.2s;
        " onmouseover="this.style.borderColor='#cc0000'; this.style.color='#cc0000';"
           onmouseout="this.style.borderColor='${isSelected ? '#cc0000' : '#330000'}'; this.style.color='${isSelected ? '#cc0000' : '#550000'}';">
          ${name} ${isSelected ? '✓' : ''}
        </button>`;
    });
    html += `<div style="font-size:0.35rem;color:#220000;margin-top:12px;letter-spacing:1px;">Note: Full translation files coming soon. Currently display-only.</div>`;
    html += `</div>`;
    return html;
  }

  renderAppearanceTab() {
    const themes = [
      { id: 'dark',  label: 'Dark Mode (Default)' },
      { id: 'sepia', label: 'Sepia Mode' },
      { id: 'light', label: 'Light Mode (Cygnus Galaxy)' }
    ];
    let html = `<div style="padding: 16px 0;">`;
    themes.forEach(theme => {
      const isSelected = theme.id === this.currentTheme;
      html += `
        <button onclick="window.sihariSettings.setTheme('${theme.id}')" style="
          display: block; width: 100%; padding: 10px 12px; margin-bottom: 8px;
          background: ${isSelected ? 'rgba(200, 0, 0, 0.1)' : 'transparent'};
          border: 1px solid ${isSelected ? '#cc0000' : '#330000'};
          color: ${isSelected ? '#cc0000' : '#550000'};
          font-family: 'Space Mono', monospace; font-size: 0.5rem;
          cursor: pointer; text-align: left; letter-spacing: 1px; transition: 0.2s;
        " onmouseover="this.style.borderColor='#cc0000'; this.style.color='#cc0000';"
           onmouseout="this.style.borderColor='${isSelected ? '#cc0000' : '#330000'}'; this.style.color='${isSelected ? '#cc0000' : '#550000'}';">
          ${theme.label} ${isSelected ? '✓' : ''}
        </button>`;
    });
    html += `</div>`;
    return html;
  }

  renderAccessibilityTab() {
    return `
      <div style="padding: 16px 0;">
        <div style="margin-bottom: 16px;">
          <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 0.5rem; color: #884444;">
            <input type="checkbox" ${this.highContrast ? 'checked' : ''}
              onchange="window.sihariSettings.setHighContrast(this.checked)"
              style="width: 16px; height: 16px; cursor: pointer; accent-color: #cc0000;">
            High Contrast Mode
          </label>
        </div>
        <div style="margin-bottom: 16px;">
          <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 0.5rem; color: #884444;">
            <input type="checkbox" ${this.reduceMotion ? 'checked' : ''}
              onchange="window.sihariSettings.setReduceMotion(this.checked)"
              style="width: 16px; height: 16px; cursor: pointer; accent-color: #cc0000;">
            Reduce Motion
          </label>
        </div>
        <div>
          <label style="display: block; margin-bottom: 8px; font-size: 0.5rem; color: #884444;">
            Text Size: ${this.textSize}%
          </label>
          <input type="range" min="80" max="150" value="${this.textSize}"
            oninput="this.previousElementSibling.textContent='Text Size: '+this.value+'%'; window.sihariSettings.setTextSize(this.value)"
            style="width: 100%; cursor: pointer; accent-color: #cc0000;">
        </div>
      </div>`;
  }

  renderChatTab() {
    return `
      <div style="padding: 16px 0;">
        <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 0.5rem; color: #884444;">
          <input type="checkbox" ${this.chatNotifications ? 'checked' : ''}
            onchange="window.sihariSettings.setChatNotifications(this.checked)"
            style="width: 16px; height: 16px; cursor: pointer; accent-color: #cc0000;">
          Entity Chat Notifications
        </label>
      </div>`;
  }

  setupGalaxyForIndex() {
    // Only init galaxy if theme is light
    if (this.currentTheme === 'light') {
      this.initGalaxy();
    }
  }

  initGalaxy() {
    // Remove existing if any
    const existing = document.getElementById('galaxy-container');
    if (existing) existing.remove();

    // Only show on index page
    if (document.body.id !== 'index-body') return;

    const galaxyContainer = document.createElement('div');
    galaxyContainer.id = 'galaxy-container';
    galaxyContainer.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      background: #000;
    `;

    const canvas = document.createElement('canvas');
    canvas.id = 'galaxy-canvas';
    canvas.style.cssText = `display: block; width: 100%; height: 100%;`;
    galaxyContainer.appendChild(canvas);
    document.body.insertBefore(galaxyContainer, document.body.firstChild);

    this.drawGalaxyCygnus(canvas);
  }

  drawGalaxyCygnus(canvas) {
    if (!canvas) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');

    // Dark space background
    ctx.fillStyle = '#000010';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Milky way band
    const mw = ctx.createLinearGradient(0, canvas.height * 0.2, canvas.width, canvas.height * 0.8);
    mw.addColorStop(0,   'rgba(30,10,60,0)');
    mw.addColorStop(0.4, 'rgba(60,30,100,0.12)');
    mw.addColorStop(0.6, 'rgba(80,40,120,0.15)');
    mw.addColorStop(1,   'rgba(30,10,60,0)');
    ctx.fillStyle = mw;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Dense star field
    for (let i = 0; i < 800; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      const r = Math.random() * 1.2;
      const brightness = 0.3 + Math.random() * 0.7;
      // Slight color variation: white, blue-white, yellow-white
      const hue = Math.random() < 0.3 ? 200 : Math.random() < 0.5 ? 60 : 0;
      ctx.fillStyle = `hsla(${hue}, 60%, ${60 + brightness * 40}%, ${brightness})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cygnus constellation — centered, visible
    const cx = canvas.width  * 0.55;
    const cy = canvas.height * 0.38;
    const scale = Math.min(canvas.width, canvas.height) * 0.0018;

    // Cygnus star positions (normalized offsets)
    const cygnus = [
      { name: 'Deneb',   dx:  0,   dy: -80, r: 5.0, color: 'rgba(200,220,255,0.95)' }, // top
      { name: 'Sadr',    dx:  0,   dy:  0,  r: 4.0, color: 'rgba(220,200,255,0.90)' }, // center
      { name: 'Albireo', dx:  0,   dy:  90, r: 3.5, color: 'rgba(255,180,80,0.90)'  }, // bottom (orange)
      { name: 'Gienah',  dx: -70,  dy:  10, r: 3.0, color: 'rgba(180,200,255,0.85)' }, // left wing
      { name: 'Epsilon', dx:  70,  dy:  10, r: 3.0, color: 'rgba(180,200,255,0.85)' }, // right wing
      { name: 'Delta',   dx: -40,  dy: -30, r: 2.5, color: 'rgba(200,210,255,0.80)' },
      { name: 'Zeta',    dx:  40,  dy: -30, r: 2.5, color: 'rgba(200,210,255,0.80)' },
    ].map(s => ({ ...s, x: cx + s.dx * scale * 55, y: cy + s.dy * scale * 55 }));

    // Draw constellation lines first (behind stars)
    const lines = [
      ['Deneb', 'Sadr'], ['Sadr', 'Albireo'],
      ['Gienah', 'Sadr'], ['Sadr', 'Epsilon'],
      ['Delta', 'Sadr'], ['Sadr', 'Zeta'],
    ];
    ctx.strokeStyle = 'rgba(150, 120, 255, 0.25)';
    ctx.lineWidth = 1;
    lines.forEach(([a, b]) => {
      const sa = cygnus.find(s => s.name === a);
      const sb = cygnus.find(s => s.name === b);
      if (!sa || !sb) return;
      ctx.beginPath();
      ctx.moveTo(sa.x, sa.y);
      ctx.lineTo(sb.x, sb.y);
      ctx.stroke();
    });

    // Draw stars with glow
    cygnus.forEach(star => {
      // Outer glow
      const g = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.r * 6);
      g.addColorStop(0,   star.color.replace('0.9', '0.3').replace('0.95', '0.3').replace('0.85', '0.2').replace('0.80', '0.15'));
      g.addColorStop(1,   'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r * 6, 0, Math.PI * 2);
      ctx.fill();

      // Star core
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Label "CYGNUS" faintly
    const deneb = cygnus[0];
    ctx.fillStyle = 'rgba(150, 120, 200, 0.4)';
    ctx.font = `${Math.max(10, canvas.width * 0.008)}px Space Mono, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('CYGNUS', cx, cy - 120 * scale * 55);

    // Subtle red nebula near center (Another Sky aesthetic)
    const neb = ctx.createRadialGradient(cx * 0.4, cy * 1.6, 0, cx * 0.4, cy * 1.6, canvas.width * 0.25);
    neb.addColorStop(0,   'rgba(180, 0, 30, 0.06)');
    neb.addColorStop(0.5, 'rgba(100, 0, 20, 0.03)');
    neb.addColorStop(1,   'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

window.sihariSettings = null;
document.addEventListener('DOMContentLoaded', () => {
  window.sihariSettings = new SihariSettings();
});

window.addEventListener('resize', () => {
  if (window.sihariSettings && window.sihariSettings.currentTheme === 'light') {
    const canvas = document.getElementById('galaxy-canvas');
    if (canvas) window.sihariSettings.drawGalaxyCygnus(canvas);
  }
});
