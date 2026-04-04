// SIHARU Admin Control Panel
// Main functionality for all admin features
// Credentials stored in config.js for security

const ADMIN_DATA = {
  // ⚠️ NO PASSWORD STORED HERE — Server-side authentication only
  isAuthenticated: false,
  sessionToken: localStorage.getItem('admin_session_token'),
  sessionExpires: parseInt(localStorage.getItem('admin_session_expires') || 0),
  currentSection: 'overview',
  currentSubsection: null,
  
  // Data storage
  chapters: [],
  entries: [],
  news: [],
  locations: [],
  ghuuls: [],
  bots: [],
  logs: [],
  
  aiInstructions: {
    system: localStorage.getItem('ai_system_instructions') || 'Default system instructions for AI characters.',
    bots: JSON.parse(localStorage.getItem('ai_bot_profiles') || '[]')
  }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  checkAuthStatus(); // Must be first — checks session validity
  setupEventListeners();
  loadStoredData();
});

// ======================== AUTHENTICATION ========================
function setupEventListeners() {
  // Login
  document.getElementById('admin-login-btn')?.addEventListener('click', handleLogin);
  document.getElementById('admin-password')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleLogin();
  });

  // Logout
  document.getElementById('admin-logout-btn')?.addEventListener('click', handleLogout);
  document.getElementById('admin-close-btn')?.addEventListener('click', closeAdmin);

  // File tree navigation
  document.querySelectorAll('.folder-item').forEach(item => {
    item.addEventListener('click', () => navigateSection(item.dataset.section));
  });

  document.querySelectorAll('.subfile-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      const section = e.target.closest('.folder-item').dataset.section;
      const subsection = item.dataset.subsection;
      navigateSubsection(section, subsection);
    });
  });

  // Section navigation
  document.querySelectorAll('.overview-card').forEach(card => {
    card.addEventListener('click', () => {
      const cardIndex = Array.from(document.querySelectorAll('.overview-card')).indexOf(card);
      const sections = ['lore', 'chat', 'globe', 'ai', 'settings'];
      if (cardIndex < sections.length) {
        navigateSection(sections[cardIndex]);
      }
    });
  });

  // Toolbar buttons
  setupToolbarButtons();

  // Modal
  document.querySelector('.modal-close')?.addEventListener('click', closeModal);
  document.querySelector('.btn-modal-cancel')?.addEventListener('click', closeModal);
  document.querySelector('.btn-modal-save')?.addEventListener('click', saveModalData);

  // AI Instructions
  document.getElementById('btn-save-ai-system')?.addEventListener('click', saveAIInstructions);

  // Timeline
  document.getElementById('timeline-day-slider')?.addEventListener('input', (e) => {
    document.getElementById('timeline-day-display').textContent = `DAY: ${e.target.value}`;
    // Sync with globe if available
    window.timelineDay = parseInt(e.target.value);
  });
}

function handleLogin() {
  const password = document.getElementById('admin-password').value;
  const errorEl = document.getElementById('admin-login-error');
  const loginBtn = document.querySelector('#admin-login-btn');

  if (!password) {
    errorEl.textContent = '❌ PASSWORD REQUIRED';
    errorEl.classList.add('show');
    setTimeout(() => errorEl.classList.remove('show'), 3000);
    return;
  }

  // Disable button during authentication
  loginBtn.disabled = true;
  loginBtn.textContent = 'VERIFYING...';

  // Authenticate via server (never send unhashed password comparison)
  fetch('/api/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: password })
  })
  .then(r => r.json())
  .then(data => {
    if (data.success && data.token) {
      // Store session token
      ADMIN_DATA.sessionToken = data.token;
      ADMIN_DATA.sessionExpires = Date.now() + (data.expiresIn || 1800) * 1000;
      localStorage.setItem('admin_session_token', data.token);
      localStorage.setItem('admin_session_expires', ADMIN_DATA.sessionExpires);
      
      ADMIN_DATA.isAuthenticated = true;
      
      document.getElementById('admin-login-screen').style.display = 'none';
      document.getElementById('admin-panel').style.display = 'flex';
      
      loadStoredData();
      log('✅ Admin authenticated via server');
      showNotification('✅ AUTHENTICATED — Session: 30 minutes');
    } else {
      errorEl.textContent = '❌ INVALID PASSWORD';
      errorEl.classList.add('show');
      setTimeout(() => errorEl.classList.remove('show'), 3000);
      log('❌ Failed authentication attempt');
    }
  })
  .catch(err => {
    console.error('Auth error:', err);
    errorEl.textContent = '❌ AUTHENTICATION ERROR — Check console';
    errorEl.classList.add('show');
    log('Auth network error: ' + err.message);
  })
  .finally(() => {
    loginBtn.disabled = false;
    loginBtn.textContent = 'AUTHENTICATE';
    document.getElementById('admin-password').value = '';
  });
}

function handleLogout() {
  ADMIN_DATA.isAuthenticated = false;
  ADMIN_DATA.sessionToken = null;
  localStorage.removeItem('admin_session_token');
  localStorage.removeItem('admin_session_expires');
  document.getElementById('admin-panel').style.display = 'none';
  document.getElementById('admin-login-screen').style.display = 'flex';
  document.getElementById('admin-password').value = '';
  log('Admin logged out');
}

function closeAdmin() {
  handleLogout();
}

function checkAuthStatus() {
  const token = localStorage.getItem('admin_session_token');
  const expires = parseInt(localStorage.getItem('admin_session_expires') || 0);

  if (token && Date.now() < expires) {
    // Session still valid
    ADMIN_DATA.isAuthenticated = true;
    ADMIN_DATA.sessionToken = token;
    ADMIN_DATA.sessionExpires = expires;
    document.getElementById('admin-login-screen').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'flex';
    loadStoredData();
    
    // Set expiration warning (5 minutes before timeout)
    const timeUntilExpire = expires - Date.now();
    const warningTime = 5 * 60 * 1000; // 5 minutes
    if (timeUntilExpire <= warningTime) {
      showNotification('⚠️ Session expiring soon — Please save your work');
    }
  } else {
    // Session expired or missing
    handleLogout();
  }
}

// Validate session before operations
function validateSession() {
  const token = localStorage.getItem('admin_session_token');
  const expires = parseInt(localStorage.getItem('admin_session_expires') || 0);
  
  if (!token || Date.now() >= expires) {
    showNotification('⚠️ Session expired — Re-authenticate required');
    handleLogout();
    return false;
  }
  return true;
}

// ======================== NAVIGATION ========================
function navigateSection(section) {
  // Guard: prevent navigation without valid session
  if (!validateSession()) return;
  
  ADMIN_DATA.currentSection = section;
  
  // Update file tree
  document.querySelectorAll('.folder-item').forEach(item => {
    item.classList.toggle('active', item.dataset.section === section);
  });

  // Update content
  document.querySelectorAll('.content-section').forEach(sec => {
    sec.classList.remove('active');
  });

  const targetSection = document.getElementById(`section-${section}`);
  if (targetSection) {
    targetSection.classList.add('active');

    // Show first subsection by default
    const firstSubsection = targetSection.querySelector('.subsection');
    if (firstSubsection) {
      showSubsection(section, firstSubsection.id.replace(`section-${section}-`, ''));
    }
  }

  // Update path
  document.getElementById('content-path').textContent = `ROOT://${section.toUpperCase()}`;
}

function navigateSubsection(section, subsection) {
  navigateSection(section);
  showSubsection(section, subsection);
}

function showSubsection(section, subsection) {
  const contentSection = document.getElementById(`section-${section}`);
  if (!contentSection) return;

  // Hide all subsections
  contentSection.querySelectorAll('.subsection').forEach(sub => {
    sub.classList.remove('active');
  });

  // Show target subsection
  const targetSub = document.getElementById(`section-${section}-${subsection}`);
  if (targetSub) {
    targetSub.classList.add('active');
  }

  // Update file tree highlights
  document.querySelectorAll('.subfile-item').forEach(item => {
    item.classList.toggle('active', item.dataset.subsection === subsection);
  });

  // Load subsection data
  loadSubsectionData(section, subsection);

  document.getElementById('content-path').textContent = `ROOT://${section.toUpperCase()}/${subsection.toUpperCase()}`;
}

// ======================== TOOLBAR BUTTONS ========================
function setupToolbarButtons() {
  // Lore buttons
  document.getElementById('btn-add-chapter')?.addEventListener('click', () => editChapter(null));
  document.getElementById('btn-add-entry')?.addEventListener('click', () => editEntry(null));
  document.getElementById('btn-add-news')?.addEventListener('click', () => editNews(null));
  document.getElementById('btn-add-location')?.addEventListener('click', () => editLocation(null));
  document.getElementById('btn-spawn-ghuul')?.addEventListener('click', spawnGhuul);
  document.getElementById('btn-add-user')?.addEventListener('click', () => editUser(null));
  document.getElementById('btn-add-bot')?.addEventListener('click', () => editBot(null));

  // Delete logs
  document.getElementById('btn-clear-logs')?.addEventListener('click', clearLogs);

  // Broadcast
  document.getElementById('btn-send-broadcast')?.addEventListener('click', sendBroadcast);

  // Update password
  document.getElementById('btn-update-pass')?.addEventListener('click', updateAdminPassword);
}

// ======================== DATA MANAGEMENT ========================
function loadStoredData() {
  ADMIN_DATA.chapters = JSON.parse(localStorage.getItem('admin_chapters') || '[]');
  ADMIN_DATA.entries = JSON.parse(localStorage.getItem('admin_entries') || '[]');
  ADMIN_DATA.news = JSON.parse(localStorage.getItem('admin_news') || '[]');
  ADMIN_DATA.locations = JSON.parse(localStorage.getItem('admin_locations') || '[]');
  ADMIN_DATA.ghuuls = JSON.parse(localStorage.getItem('admin_ghuuls') || '[]');
  ADMIN_DATA.bots = JSON.parse(localStorage.getItem('admin_bots') || '[]');
  ADMIN_DATA.logs = JSON.parse(localStorage.getItem('admin_logs') || '[]');
  ADMIN_DATA.aiInstructions.system = localStorage.getItem('ai_system_instructions') || '';
  ADMIN_DATA.aiInstructions.bots = JSON.parse(localStorage.getItem('ai_bot_profiles') || '[]');
}

function saveStoredData() {
  localStorage.setItem('admin_chapters', JSON.stringify(ADMIN_DATA.chapters));
  localStorage.setItem('admin_entries', JSON.stringify(ADMIN_DATA.entries));
  localStorage.setItem('admin_news', JSON.stringify(ADMIN_DATA.news));
  localStorage.setItem('admin_locations', JSON.stringify(ADMIN_DATA.locations));
  localStorage.setItem('admin_ghuuls', JSON.stringify(ADMIN_DATA.ghuuls));
  localStorage.setItem('admin_bots', JSON.stringify(ADMIN_DATA.bots));
  localStorage.setItem('admin_logs', JSON.stringify(ADMIN_DATA.logs));
  localStorage.setItem('ai_system_instructions', ADMIN_DATA.aiInstructions.system);
  localStorage.setItem('ai_bot_profiles', JSON.stringify(ADMIN_DATA.aiInstructions.bots));
}

function loadSubsectionData(section, subsection) {
  if (section === 'lore' && subsection === 'chapters') renderChaptersList();
  if (section === 'lore' && subsection === 'entries') renderEntriesList();
  if (section === 'globe' && subsection === 'news') renderNewsList();
  if (section === 'globe' && subsection === 'locations') renderLocationsList();
  if (section === 'globe' && subsection === 'ghuuls') renderGhuulsList();
  if (section === 'chat' && subsection === 'messages') renderMessagesList();
  if (section === 'chat' && subsection === 'users') renderUsersList();
  if (section === 'chat' && subsection === 'logs') renderLogs();
  if (section === 'ai' && subsection === 'system') loadAISystem();
  if (section === 'ai' && subsection === 'bots') renderBotsList();
}

// ======================== CHAPTERS MANAGEMENT ========================
function renderChaptersList() {
  const list = document.getElementById('chapters-list');
  list.innerHTML = ADMIN_DATA.chapters.map((ch, i) => `
    <div class="list-item">
      <span class="list-item-name">CH ${i + 1}: ${ch.title || 'Untitled'}</span>
      <div class="list-item-actions">
        <button class="item-btn" onclick="editChapter(${i})">Edit</button>
        <button class="item-btn delete" onclick="deleteChapter(${i})">Delete</button>
      </div>
    </div>
  `).join('');
  if (ADMIN_DATA.chapters.length === 0) {
    list.innerHTML = '<div style="padding:10px;color:#888;">No chapters yet</div>';
  }
}

function editChapter(index) {
  const chapter = index !== null ? ADMIN_DATA.chapters[index] : {};
  showModal(`CHAPTER ${index !== null ? index + 1 : 'NEW'}`, `
    <div class="modal-field">
      <label>Title</label>
      <input type="text" id="modal-ch-title" value="${chapter.title || ''}" placeholder="Chapter title" />
    </div>
    <div class="modal-field">
      <label>Content</label>
      <textarea id="modal-ch-content" style="width:100%;height:150px;" placeholder="Chapter content...">${chapter.content || ''}</textarea>
    </div>
    <div class="modal-field">
      <label>Date</label>
      <input type="date" id="modal-ch-date" value="${chapter.date || ''}" />
    </div>
  `, () => {
    const newChapter = {
      title: document.getElementById('modal-ch-title').value,
      content: document.getElementById('modal-ch-content').value,
      date: document.getElementById('modal-ch-date').value,
      timestamp: Date.now()
    };
    
    if (index !== null) {
      ADMIN_DATA.chapters[index] = newChapter;
    } else {
      ADMIN_DATA.chapters.push(newChapter);
    }
    
    saveStoredData();
    renderChaptersList();
    log(`Chapter ${index !== null ? 'updated' : 'created'}`);
  });
}

function deleteChapter(index) {
  if (confirm(`Delete chapter ${index + 1}?`)) {
    ADMIN_DATA.chapters.splice(index, 1);
    saveStoredData();
    renderChaptersList();
    log(`Chapter ${index + 1} deleted`);
  }
}

// ======================== ENTRIES MANAGEMENT ========================
function renderEntriesList() {
  const list = document.getElementById('entries-list');
  list.innerHTML = ADMIN_DATA.entries.map((en, i) => `
    <div class="list-item">
      <span class="list-item-name">${en.section || `Entry ${i + 1}`}</span>
      <div class="list-item-actions">
        <button class="item-btn" onclick="editEntry(${i})">Edit</button>
        <button class="item-btn delete" onclick="deleteEntry(${i})">Delete</button>
      </div>
    </div>
  `).join('');
}

function editEntry(index) {
  const entry = index !== null ? ADMIN_DATA.entries[index] : {};
  showModal(`ENTRY ${index !== null ? index + 1 : 'NEW'}`, `
    <div class="modal-field">
      <label>Section Name</label>
      <input type="text" id="modal-en-section" value="${entry.section || ''}" placeholder="e.g., 'The Obsedia Rain'" />
    </div>
    <div class="modal-field">
      <label>Content</label>
      <textarea id="modal-en-content" style="width:100%;height:150px;" placeholder="Entry content...">${entry.content || ''}</textarea>
    </div>
  `, () => {
    const newEntry = {
      section: document.getElementById('modal-en-section').value,
      content: document.getElementById('modal-en-content').value,
      timestamp: Date.now()
    };
    
    if (index !== null) {
      ADMIN_DATA.entries[index] = newEntry;
    } else {
      ADMIN_DATA.entries.push(newEntry);
    }
    
    saveStoredData();
    renderEntriesList();
    log(`Entry ${index !== null ? 'updated' : 'created'}`);
  });
}

function deleteEntry(index) {
  if (confirm('Delete entry?')) {
    ADMIN_DATA.entries.splice(index, 1);
    saveStoredData();
    renderEntriesList();
    log(`Entry deleted`);
  }
}

// ======================== NEWS MANAGEMENT ========================
function renderNewsList() {
  const list = document.getElementById('news-list');
  list.innerHTML = ADMIN_DATA.news.map((news, i) => `
    <div class="list-item">
      <span class="list-item-name" style="color:${news.priority === 'urgent' ? '#ff0000' : '#ff6600'}">${news.headline}</span>
      <div class="list-item-actions">
        <button class="item-btn" onclick="editNews(${i})">Edit</button>
        <button class="item-btn delete" onclick="deleteNews(${i})">Delete</button>
      </div>
    </div>
  `).join('');
}

function editNews(index) {
  const news = index !== null ? ADMIN_DATA.news[index] : {};
  showModal(`NEWS ${index !== null ? index + 1 : 'NEW'}`, `
    <div class="modal-field">
      <label>Headline</label>
      <input type="text" id="modal-news-headline" value="${news.headline || ''}" placeholder="News headline" />
    </div>
    <div class="modal-field">
      <label>Priority</label>
      <select id="modal-news-priority" style="width:100%;padding:8px;background:#0a0000;border:1px solid #cc0000;color:#00cc44;">
        <option value="normal" ${news.priority === 'normal' ? 'selected' : ''}>Normal</option>
        <option value="urgent" ${news.priority === 'urgent' ? 'selected' : ''}>Urgent</option>
      </select>
    </div>
  `, () => {
    const newNews = {
      headline: document.getElementById('modal-news-headline').value,
      priority: document.getElementById('modal-news-priority').value,
      timestamp: Date.now()
    };
    
    if (index !== null) {
      ADMIN_DATA.news[index] = newNews;
    } else {
      ADMIN_DATA.news.push(newNews);
    }
    
    saveStoredData();
    renderNewsList();
    // Sync with globe if available
    if (window.newsFeeds) {
      window.newsFeeds = ADMIN_DATA.news;
    }
    log(`News ${index !== null ? 'updated' : 'created'}`);
  });
}

function deleteNews(index) {
  if (confirm('Delete news?')) {
    ADMIN_DATA.news.splice(index, 1);
    saveStoredData();
    renderNewsList();
    log(`News deleted`);
  }
}

// ======================== LOCATIONS MANAGEMENT ========================
function renderLocationsList() {
  const list = document.getElementById('locations-list');
  list.innerHTML = ADMIN_DATA.locations.map((loc, i) => `
    <div class="list-item">
      <span class="list-item-name">${loc.name || `Location ${i + 1}`}</span>
      <div class="list-item-actions">
        <button class="item-btn" onclick="editLocation(${i})">Edit</button>
        <button class="item-btn delete" onclick="deleteLocation(${i})">Delete</button>
      </div>
    </div>
  `).join('');
}

function editLocation(index) {
  const loc = index !== null ? ADMIN_DATA.locations[index] : {};
  showModal(`LOCATION ${index !== null ? index + 1 : 'NEW'}`, `
    <div class="modal-field">
      <label>Name</label>
      <input type="text" id="modal-loc-name" value="${loc.name || ''}" placeholder="Location name" />
    </div>
    <div class="modal-field">
      <label>Latitude</label>
      <input type="number" id="modal-loc-lat" value="${loc.lat || 0}" step="0.0001" />
    </div>
    <div class="modal-field">
      <label>Longitude</label>
      <input type="number" id="modal-loc-lon" value="${loc.lon || 0}" step="0.0001" />
    </div>
    <div class="modal-field">
      <label>Type</label>
      <select id="modal-loc-type" style="width:100%;padding:8px;background:#0a0000;border:1px solid #cc0000;color:#00cc44;">
        <option value="survivor" ${loc.type === 'survivor' ? 'selected' : ''}>Survivor</option>
        <option value="wncore" ${loc.type === 'wncore' ? 'selected' : ''}>WNCORE</option>
        <option value="fog" ${loc.type === 'fog' ? 'selected' : ''}>Fog Zone</option>
        <option value="hostile" ${loc.type === 'hostile' ? 'selected' : ''}>Hostile</option>
      </select>
    </div>
  `, () => {
    const newLoc = {
      name: document.getElementById('modal-loc-name').value,
      lat: parseFloat(document.getElementById('modal-loc-lat').value),
      lon: parseFloat(document.getElementById('modal-loc-lon').value),
      type: document.getElementById('modal-loc-type').value
    };
    
    if (index !== null) {
      ADMIN_DATA.locations[index] = newLoc;
    } else {
      ADMIN_DATA.locations.push(newLoc);
    }
    
    saveStoredData();
    renderLocationsList();
    log(`Location ${index !== null ? 'updated' : 'created'}`);
  });
}

function deleteLocation(index) {
  if (confirm('Delete location?')) {
    ADMIN_DATA.locations.splice(index, 1);
    saveStoredData();
    renderLocationsList();
    log(`Location deleted`);
  }
}

// ======================== GHUULS MANAGEMENT ========================
function renderGhuulsList() {
  const list = document.getElementById('ghuuls-list');
  list.innerHTML = ADMIN_DATA.ghuuls.map((gh, i) => {
    const age = Date.now() - gh.time;
    const minutesAgo = Math.floor(age / 60000);
    return `
      <div class="list-item">
        <span class="list-item-name">Sighting ${i + 1} (${minutesAgo}m ago)</span>
        <div class="list-item-actions">
          <button class="item-btn delete" onclick="deleteGhuul(${i})">Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

function spawnGhuul() {
  const locations = ADMIN_DATA.locations.length ? ADMIN_DATA.locations : [
    { lat: 0, lon: 0, name: 'Unknown' }
  ];
  const randomLoc = locations[Math.floor(Math.random() * locations.length)];
  
  const ghuul = {
    lat: randomLoc.lat + (Math.random() - 0.5) * 5,
    lon: randomLoc.lon + (Math.random() - 0.5) * 5,
    time: Date.now(),
    intensity: 0.5 + Math.random() * 0.5
  };
  
  ADMIN_DATA.ghuuls.push(ghuul);
  saveStoredData();
  renderGhuulsList();
  log('Ghuul spawned');
  
  // Sync with globe if available
  if (window.ghuulSightings) {
    window.ghuulSightings.push(ghuul);
  }
}

function deleteGhuul(index) {
  ADMIN_DATA.ghuuls.splice(index, 1);
  saveStoredData();
  renderGhuulsList();
  log('Ghuul removed');
}

// ======================== CHAT MANAGEMENT ========================
function renderMessagesList() {
  const list = document.getElementById('messages-list');
  // This would sync with chat.js data if available
  list.innerHTML = '<div style="padding:10px;color:#888;">Messages sync feature coming soon</div>';
}

function renderUsersList() {
  const list = document.getElementById('users-list');
  list.innerHTML = '<div style="padding:10px;color:#888;">User management coming soon</div>';
}

function editUser(index) {
  showModal('USER EDIT', '<input type="text" placeholder="Username" />', () => {
    log('User updated');
  });
}

function renderLogs() {
  const logsList = document.getElementById('logs-list');
  const logsText = ADMIN_DATA.logs.slice(-50).reverse().map(l => `[${new Date(l.time).toLocaleTimeString()}] ${l.message}`).join('\n');
  logsList.textContent = logsText || 'No logs yet';
}

function clearLogs() {
  if (confirm('Clear all logs?')) {
    ADMIN_DATA.logs = [];
    saveStoredData();
    renderLogs();
    log('Logs cleared');
  }
}

// ======================== AI INSTRUCTIONS ========================
function loadAISystem() {
  const textarea = document.getElementById('ai-system-instructions');
  if (textarea) {
    textarea.value = ADMIN_DATA.aiInstructions.system;
  }
}

function saveAIInstructions() {
  const instructions = document.getElementById('ai-system-instructions').value;
  ADMIN_DATA.aiInstructions.system = instructions;
  localStorage.setItem('ai_system_instructions', instructions);
  log('AI System instructions saved');
  alert('✓ AI instructions saved successfully!');
}

function renderBotsList() {
  const list = document.getElementById('bots-list');
  list.innerHTML = ADMIN_DATA.aiInstructions.bots.map((bot, i) => `
    <div class="list-item">
      <span class="list-item-name">${bot.name || `Bot ${i + 1}`}</span>
      <div class="list-item-actions">
        <button class="item-btn" onclick="editBot(${i})">Edit</button>
        <button class="item-btn delete" onclick="deleteBot(${i})">Delete</button>
      </div>
    </div>
  `).join('');
}

function editBot(index) {
  const bot = index !== null ? ADMIN_DATA.aiInstructions.bots[index] : {};
  showModal(`BOT ${index !== null ? index + 1 : 'NEW'}`, `
    <div class="modal-field">
      <label>Bot Name</label>
      <input type="text" id="modal-bot-name" value="${bot.name || ''}" placeholder="e.g., Lars_09" />
    </div>
    <div class="modal-field">
      <label>Role</label>
      <input type="text" id="modal-bot-role" value="${bot.role || ''}" placeholder="e.g., WNCORE Commander" />
    </div>
    <div class="modal-field">
      <label>Personality & Instructions</label>
      <textarea id="modal-bot-personality" style="width:100%;height:150px;" placeholder="Describe personality, speech patterns, and behavior...">${bot.personality || ''}</textarea>
    </div>
  `, () => {
    const newBot = {
      name: document.getElementById('modal-bot-name').value,
      role: document.getElementById('modal-bot-role').value,
      personality: document.getElementById('modal-bot-personality').value
    };
    
    if (index !== null) {
      ADMIN_DATA.aiInstructions.bots[index] = newBot;
    } else {
      ADMIN_DATA.aiInstructions.bots.push(newBot);
    }
    
    saveStoredData();
    renderBotsList();
    log(`Bot ${index !== null ? 'updated' : 'created'}`);
  });
}

function deleteBot(index) {
  if (confirm('Delete bot profile?')) {
    ADMIN_DATA.aiInstructions.bots.splice(index, 1);
    saveStoredData();
    renderBotsList();
    log('Bot deleted');
  }
}

// ======================== SETTINGS ========================
function updateAdminPassword() {
  const currentPass = document.getElementById('setting-admin-pass').value;
  if (currentPass === ADMIN_DATA.password) {
    const newPass = prompt('Enter new password:');
    if (newPass && newPass.length > 5) {
      ADMIN_DATA.password = newPass;
      localStorage.setItem('admin_password', newPass);
      alert('✓ Password updated');
      document.getElementById('setting-admin-pass').value = '';
      log('Admin password changed');
    } else {
      alert('Password must be at least 6 characters');
    }
  } else {
    alert('Current password incorrect');
  }
}

function sendBroadcast() {
  const message = document.getElementById('broadcast-message').value;
  const channel = document.getElementById('broadcast-channel').value;
  
  if (message.trim()) {
    const broadcast = {
      message,
      channel,
      timestamp: Date.now()
    };
    
    // Store broadcast
    localStorage.setItem('last_broadcast', JSON.stringify(broadcast));
    
    // Add to news
    ADMIN_DATA.news.unshift({
      headline: `📡 [${channel}] ${message.substring(0, 50)}...`,
      priority: 'urgent',
      timestamp: Date.now()
    });
    
    saveStoredData();
    
    document.getElementById('broadcast-message').value = '';
    document.getElementById('broadcast-channel').value = '';
    
    alert('✓ Broadcast sent!');
    log(`Broadcast sent on ${channel}`);
  } else {
    alert('Enter a message');
  }
}

// ======================== MODAL HELPERS ========================
function showModal(title, content, onSave) {
  const modal = document.getElementById('modal-edit-item');
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body-content').innerHTML = content;
  
  modal._onSave = onSave;
  modal.classList.add('open');
  modal.style.display = 'flex';
}

function closeModal() {
  document.getElementById('modal-edit-item').classList.remove('open');
  document.getElementById('modal-edit-item').style.display = 'none';
}

function saveModalData() {
  const modal = document.getElementById('modal-edit-item');
  if (modal._onSave) {
    modal._onSave();
    closeModal();
  }
}

// ======================== UTILITIES ========================
function log(message) {
  ADMIN_DATA.logs.push({
    message,
    time: Date.now()
  });
  
  // Keep only last 100 logs
  if (ADMIN_DATA.logs.length > 100) {
    ADMIN_DATA.logs = ADMIN_DATA.logs.slice(-100);
  }
  
  saveStoredData();
}

// Export admin functions to window for onclick handlers
window.editChapter = editChapter;
window.deleteChapter = deleteChapter;
window.editEntry = editEntry;
window.deleteEntry = deleteEntry;
window.editNews = editNews;
window.deleteNews = deleteNews;
window.editLocation = editLocation;
window.deleteLocation = deleteLocation;
window.spawnGhuul = spawnGhuul;
window.deleteGhuul = deleteGhuul;
window.editUser = editUser;
window.editBot = editBot;
window.deleteBot = deleteBot;
window.clearLogs = clearLogs;
window.navigateSection = navigateSection;
window.navigateSubsection = navigateSubsection;
window.showModal = showModal;
window.closeModal = closeModal;
window.saveModalData = saveModalData;

log('Admin panel initialized');
