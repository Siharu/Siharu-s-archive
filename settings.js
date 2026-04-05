/**
 * SIHARU SETTINGS SYSTEM
 * Global configuration for language, appearance, accessibility
 * Applies across all non-admin pages
 */

// Dead language symbols for each tab (randomized)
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

// Languages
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

class SihariSettings {
  constructor() {
    this.currentLang = localStorage.getItem('siharu_lang') || 'en';
    this.currentTheme = localStorage.getItem('siharu_theme') || 'dark';
    this.highContrast = localStorage.getItem('siharu_contrast') === 'true';
    this.reduceMotion = localStorage.getItem('siharu_motion') === 'true';
    this.textSize = parseInt(localStorage.getItem('siharu_textsize')) || 100;
    this.chatNotifications = localStorage.getItem('siharu_chat_notif') !== 'false';
    this.translations = {};
    this.init();
  }

  async init() {
    await this.loadTranslations();
    this.applySettings();
    this.createSettingsButton();
    this.setupGalaxyForIndex();
  }

  async loadTranslations() {
    try {
      const response = await fetch(`locales/${this.currentLang}.json`);
      if (!response.ok) {
        // Fallback to English
        const fallback = await fetch('locales/en.json');
        this.translations = await fallback.json();
      } else {
        this.translations = await response.json();
      }
    } catch (err) {
      console.error('Failed to load translations:', err);
      this.translations = {};
    }
  }

  t(key, defaultVal = key) {
    return this.translations[key] || defaultVal;
  }

  applySettings() {
    // Theme
    document.body.classList.remove('dark-mode', 'sepia-mode', 'light-mode');
    if (this.currentTheme === 'sepia') {
      document.body.classList.add('sepia-mode');
      document.body.classList.add('light-mode'); // Sepia inherits light styles
    } else if (this.currentTheme === 'light') {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.add('dark-mode');
    }

    // Accessibility
    document.body.classList.toggle('high-contrast-mode', this.highContrast);
    document.body.classList.toggle('reduce-motion', this.reduceMotion);
    document.documentElement.style.fontSize = (this.textSize / 100) * 16 + 'px';
  }

  setLanguage(lang) {
    this.currentLang = lang;
    localStorage.setItem('siharu_lang', lang);
    this.loadTranslations().then(() => {
      location.reload(); // Reload to apply translations
    });
  }

  setTheme(theme) {
    this.currentTheme = theme;
    localStorage.setItem('siharu_theme', theme);
    this.applySettings();
    // Refresh galaxy if on index
    if (window.setupGalaxy) window.setupGalaxy();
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
    `;

    // Title
    const title = document.createElement('div');
    title.style.cssText = `
      font-size: 1.5rem;
      color: #ff0000;
      letter-spacing: 2px;
      margin-bottom: 20px;
      text-transform: uppercase;
    `;
    title.textContent = this.t('settings.title', 'SETTINGS');
    shell.appendChild(title);

    // Tabs
    const tabsContainer = document.createElement('div');
    tabsContainer.style.cssText = `
      display: flex;
      gap: 8px;
      margin-bottom: 20px;
      flex-wrap: wrap;
      border-bottom: 1px solid #330000;
      padding-bottom: 12px;
    `;
    shell.appendChild(tabsContainer);

    const tabs = [
      { id: 'language', label: this.t('settings.language', 'LANGUAGE') },
      { id: 'appearance', label: this.t('settings.appearance', 'APPEARANCE') },
      { id: 'accessibility', label: this.t('settings.accessibility', 'ACCESSIBILITY') },
      { id: 'chat', label: this.t('settings.chat', 'CHAT') },
      { id: 'activity', label: this.t('settings.activity', 'SITE ACTIVITY') },
    ];

    const contentArea = document.createElement('div');
    contentArea.id = 'settings-content';
    contentArea.style.cssText = `min-height: 300px;`;
    shell.appendChild(contentArea);

    tabs.forEach(tab => {
      const btn = document.createElement('button');
      btn.className = 'settings-tab-btn';
      btn.dataset.tab = tab.id;
      btn.textContent = getRandomSymbol(tab.id) + ' ' + tab.label;
      btn.style.cssText = `
        background: transparent;
        border: 1px solid #330000;
        color: #550000;
        font-family: 'Space Mono', monospace;
        font-size: 0.5rem;
        padding: 8px 12px;
        cursor: pointer;
        letter-spacing: 1px;
        transition: 0.2s;
      `;
      btn.onmouseover = () => {
        btn.style.borderColor = '#cc0000';
        btn.style.color = '#cc0000';
      };
      btn.onmouseout = () => {
        btn.style.borderColor = '#330000';
        btn.style.color = '#550000';
      };
      btn.onclick = () => this.switchTab(tab.id, contentArea, tabsContainer);
      tabsContainer.appendChild(btn);
    });

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕ CLOSE';
    closeBtn.style.cssText = `
      position: absolute;
      top: 14px;
      right: 14px;
      background: transparent;
      border: 1px solid #330000;
      color: #550000;
      font-family: 'Space Mono', monospace;
      font-size: 0.4rem;
      padding: 6px 12px;
      cursor: pointer;
      letter-spacing: 1px;
    `;
    closeBtn.onclick = () => modal.style.display = 'none';
    shell.appendChild(closeBtn);

    modal.appendChild(shell);

    // Show first tab
    setTimeout(() => this.switchTab('language', contentArea, tabsContainer), 100);

    // Close on background click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.style.display = 'none';
    });

    return modal;
  }

  switchTab(tabId, contentArea, tabsContainer) {
    // Update tab buttons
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

    // Render tab content
    contentArea.innerHTML = this.renderTabContent(tabId);
  }

  renderTabContent(tabId) {
    switch (tabId) {
      case 'language':
        return this.renderLanguageTab();
      case 'appearance':
        return this.renderAppearanceTab();
      case 'accessibility':
        return this.renderAccessibilityTab();
      case 'chat':
        return this.renderChatTab();
      case 'activity':
        return this.renderActivityTab();
      default:
        return '';
    }
  }

  renderLanguageTab() {
    let html = `<div style="padding: 16px 0;">`;
    Object.entries(LANGUAGES).forEach(([code, name]) => {
      const isSelected = code === this.currentLang;
      html += `
        <button onclick="window.sihariSettings.setLanguage('${code}')" style="
          display: block;
          width: 100%;
          padding: 10px 12px;
          margin-bottom: 8px;
          background: ${isSelected ? 'rgba(200, 0, 0, 0.1)' : 'transparent'};
          border: 1px solid ${isSelected ? '#cc0000' : '#330000'};
          color: ${isSelected ? '#cc0000' : '#550000'};
          font-family: 'Space Mono', monospace;
          font-size: 0.5rem;
          cursor: pointer;
          text-align: left;
          letter-spacing: 1px;
          transition: 0.2s;
        " onmouseover="this.style.borderColor='#cc0000'; this.style.color='#cc0000';" onmouseout="this.style.borderColor='${isSelected ? '#cc0000' : '#330000'}'; this.style.color='${isSelected ? '#cc0000' : '#550000'}';">
          ${name}
        </button>
      `;
    });
    html += `</div>`;
    return html;
  }

  renderAppearanceTab() {
    const themes = [
      { id: 'dark', label: this.t('appearance.dark', 'Dark Mode') },
      { id: 'sepia', label: this.t('appearance.sepia', 'Sepia Mode') },
      { id: 'light', label: this.t('appearance.light', 'Light Mode (Galaxy)') }
    ];
    let html = `<div style="padding: 16px 0;">`;
    themes.forEach(theme => {
      const isSelected = theme.id === this.currentTheme;
      html += `
        <button onclick="window.sihariSettings.setTheme('${theme.id}')" style="
          display: block;
          width: 100%;
          padding: 10px 12px;
          margin-bottom: 8px;
          background: ${isSelected ? 'rgba(200, 0, 0, 0.1)' : 'transparent'};
          border: 1px solid ${isSelected ? '#cc0000' : '#330000'};
          color: ${isSelected ? '#cc0000' : '#550000'};
          font-family: 'Space Mono', monospace;
          font-size: 0.5rem;
          cursor: pointer;
          text-align: left;
          letter-spacing: 1px;
          transition: 0.2s;
        " onmouseover="this.style.borderColor='#cc0000'; this.style.color='#cc0000';" onmouseout="this.style.borderColor='${isSelected ? '#cc0000' : '#330000'}'; this.style.color='${isSelected ? '#cc0000' : '#550000'}';">
          ${theme.label}
        </button>
      `;
    });
    html += `</div>`;
    return html;
  }

  renderAccessibilityTab() {
    return `
      <div style="padding: 16px 0;">
        <div style="margin-bottom: 16px;">
          <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 0.5rem;">
            <input type="checkbox" ${this.highContrast ? 'checked' : ''} 
              onchange="window.sihariSettings.setHighContrast(this.checked)" 
              style="width: 16px; height: 16px; cursor: pointer;">
            ${this.t('access.contrast', 'High Contrast Mode')}
          </label>
        </div>
        <div style="margin-bottom: 16px;">
          <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 0.5rem;">
            <input type="checkbox" ${this.reduceMotion ? 'checked' : ''} 
              onchange="window.sihariSettings.setReduceMotion(this.checked)" 
              style="width: 16px; height: 16px; cursor: pointer;">
            ${this.t('access.motion', 'Reduce Motion')}
          </label>
        </div>
        <div>
          <label style="display: block; margin-bottom: 8px; font-size: 0.5rem;">
            ${this.t('access.textsize', 'Text Size')}: ${this.textSize}%
          </label>
          <input type="range" min="80" max="150" value="${this.textSize}" 
            onchange="window.sihariSettings.setTextSize(this.value)" 
            style="width: 100%; cursor: pointer;">
        </div>
      </div>
    `;
  }

  renderChatTab() {
    return `
      <div style="padding: 16px 0;">
        <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 0.5rem;">
          <input type="checkbox" ${this.chatNotifications ? 'checked' : ''} 
            onchange="window.sihariSettings.setChatNotifications(this.checked)" 
            style="width: 16px; height: 16px; cursor: pointer;">
          ${this.t('chat.notifications', 'Entity Chat Notifications')}
        </label>
      </div>
    `;
  }

  renderActivityTab() {
    return `
      <div style="padding: 16px 0;">
        <div style="margin-bottom: 16px; font-size: 0.45rem; color: #888;">
          ${this.t('activity.users', 'Online Users')}: <span id="user-count" style="color: #cc0000;">Loading...</span>
        </div>
        <div style="margin-bottom: 16px;">
          <div style="font-size: 0.45rem; color: #888; margin-bottom: 8px;">
            ${this.t('activity.logs', 'Recent Activity')}
          </div>
          <div id="activity-logs" style="max-height: 200px; overflow-y: auto; border: 1px solid #330000; padding: 8px; font-size: 0.4rem; color: #666;">
            ${this.t('activity.loading', 'Loading...')}
          </div>
        </div>
      </div>
    `;
  }

  setupGalaxyForIndex() {
    if (document.body.id !== 'index-body') return;
    
    // Only show galaxy in light mode on index
    if (this.currentTheme === 'light') {
      window.setupGalaxy = this.initGalaxy.bind(this);
      window.setupGalaxy();
    }
  }

  initGalaxy() {
    let galaxyContainer = document.getElementById('galaxy-container');
    if (!galaxyContainer && this.currentTheme === 'light') {
      galaxyContainer = document.createElement('div');
      galaxyContainer.id = 'galaxy-container';
      galaxyContainer.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background: #f2eded;
      `;
      const canvas = document.createElement('canvas');
      canvas.id = 'galaxy-canvas';
      canvas.style.cssText = `
        display: block;
        width: 100%;
        height: 100%;
      `;
      galaxyContainer.appendChild(canvas);
      document.body.insertBefore(galaxyContainer, document.body.firstChild);
      
      this.drawGalaxyCygnus();
    } else if (galaxyContainer && this.currentTheme !== 'light') {
      galaxyContainer.remove();
    }
  }

  drawGalaxyCygnus() {
    const canvas = document.getElementById('galaxy-canvas');
    if (!canvas) return;
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');

    // Stars
    ctx.fillStyle = 'rgba(100, 100, 150, 0.6)';
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      const r = Math.random() * 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cygnus constellation - bright stars
    const cygnus = [
      { name: 'Deneb', x: 0.5, y: 0.2, brightness: 1 },
      { name: 'Albireo', x: 0.5, y: 0.7, brightness: 0.8 },
      { name: 'Sadr', x: 0.5, y: 0.45, brightness: 0.7 },
      { name: 'Gienah', x: 0.3, y: 0.4, brightness: 0.6 },
      { name: 'Epsilon', x: 0.7, y: 0.4, brightness: 0.6 }
    ];

    cygnus.forEach(star => {
      const x = star.x * canvas.width;
      const y = star.y * canvas.height;
      const size = 3 * star.brightness;
      
      // Glow
      ctx.fillStyle = `rgba(200, 100, 200, ${0.3 * star.brightness})`;
      ctx.beginPath();
      ctx.arc(x, y, size * 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Star
      ctx.fillStyle = `rgba(255, 200, 255, ${star.brightness})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Lines connecting Cygnus
    ctx.strokeStyle = 'rgba(200, 100, 200, 0.3)';
    ctx.lineWidth = 1;
    const deneb = { x: cygnus[0].x * canvas.width, y: cygnus[0].y * canvas.height };
    const albireo = { x: cygnus[1].x * canvas.width, y: cygnus[1].y * canvas.height };
    const sadr = { x: cygnus[2].x * canvas.width, y: cygnus[2].y * canvas.height };
    const gienah = { x: cygnus[3].x * canvas.width, y: cygnus[3].y * canvas.height };
    const epsilon = { x: cygnus[4].x * canvas.width, y: cygnus[4].y * canvas.height };

    ctx.beginPath();
    ctx.moveTo(deneb.x, deneb.y);
    ctx.lineTo(sadr.x, sadr.y);
    ctx.lineTo(albireo.x, albireo.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(sadr.x, sadr.y);
    ctx.lineTo(gienah.x, gienah.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(sadr.x, sadr.y);
    ctx.lineTo(epsilon.x, epsilon.y);
    ctx.stroke();
  }
}

// Initialize on DOM ready
window.sihariSettings = null;
document.addEventListener('DOMContentLoaded', () => {
  window.sihariSettings = new SihariSettings();
});

// Re-draw galaxy on resize
window.addEventListener('resize', () => {
  if (window.setupGalaxy) window.setupGalaxy();
});
