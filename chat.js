// chat.js — Another Sky Chat System
// Supabase realtime + Gemini AI + WNCORE admin system + colour themes + fullscreen

const SUPABASE_URL  = window.SUPABASE_URL  || '';
const SUPABASE_ANON = window.SUPABASE_ANON || '';

// WNCORE admin credentials
const WNCORE_ADMIN_USER = 'Siharu847';
const WNCORE_ADMIN_PASS = 'iwishiwasthere5555';

// Funny username generator
const ADJ  = ['poggy','banana','fuzzy','glitch','static','hollow','signal','rainy','broken','neon','shadow','ghost','rusty','velvet','cursed','misty','fallen','echo','void','drift'];
const NOUN = ['eater','man','walker','drifter','sender','watcher','catcher','runner','seeker','finder','bearer','caller','keeper','hunter','dreamer','signer','fader','ghost','wanderer','lurker'];
function generateUsername() {
  const a   = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n   = NOUN[Math.floor(Math.random() * NOUN.length)];
  const num = Math.floor(Math.random() * 99) + 1;
  return a + n + num;
}

// ── State ────────────────────────────────────────────────────
let sbClient        = null;
let currentUser     = null;
let isAdmin         = false;
let wncoreUnlocked  = false;
let currentRoom     = null;
let currentRoomType = 'global';
let realtimeChannel = null;
let chatOpen        = false;
let isFullscreen    = false;
let messageHistory  = [];

function initSupabase() {
  if (typeof window.supabase !== 'undefined' && SUPABASE_URL && SUPABASE_ANON) {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
  }
}

function getOrCreateUser() {
  let user = localStorage.getItem('chat_user');
  if (!user) {
    user = generateUsername();
    localStorage.setItem('chat_user', user);
  }
  // Check if user is admin
  if (user === WNCORE_ADMIN_USER) isAdmin = true;
  return user;
}

// ── DOM Injection ────────────────────────────────────────────
function injectChatUI() {
  const html = `
  <div id="chat-cat" title="Open Signal Chat">
    <img src="images/cat.png" alt="Signal Cat" id="cat-img" />
    <div id="cat-pulse"></div>
  </div>

  <div id="chat-panel" class="chat-hidden">

    <div id="chat-header">
      <div id="chat-title">
        <span id="chat-room-name">GLOBAL SIGNAL</span>
        <span id="chat-status-dot"></span>
      </div>
      <div id="chat-header-btns">
        <button id="chat-fullscreen-btn" title="Expand">⛶</button>
        <button id="chat-close-btn" title="Close">✕</button>
      </div>
    </div>

    <div id="chat-theme-bar">
      <div class="theme-dot theme-dot-purple active" data-theme="purple" title="Purple"></div>
      <div class="theme-dot theme-dot-red"    data-theme="red"    title="Red"></div>
      <div class="theme-dot theme-dot-green"  data-theme="green"  title="Green"></div>
      <div class="theme-dot theme-dot-blue"   data-theme="blue"   title="Blue"></div>
      <div class="theme-custom-wrap" title="Custom colour">
        <input type="color" id="theme-custom-picker" value="#7700aa" />
      </div>
      <span class="theme-bar-label">SIGNAL_COLOR</span>
    </div>

    <div id="chat-rooms">
      <button class="room-tab active" data-room="global" data-type="global">🌐 GLOBAL</button>
      <button class="room-tab" data-room="wncore" data-type="wncore">📡 WNCORE</button>
      <button class="room-tab" data-room="private" data-type="private">🔒 PRIVATE</button>
    </div>

    <div id="private-setup" style="display:none;">
      <input id="private-room-input" class="chat-input-field" placeholder="Enter room code..." maxlength="20" />
      <button id="private-join-btn">JOIN / CREATE</button>
      <div id="private-gone-row">
        <label class="gone-label">
          <input type="checkbox" id="gone-toggle" />
          <span>GONE MODE</span>
          <span class="gone-desc">(messages vanish when you leave)</span>
        </label>
      </div>
    </div>

    <!-- WNCORE admin login prompt -->
    <div id="wncore-login" style="display:none;">
      <div class="wncore-login-title">⚡ WNCORE OPERATOR ACCESS</div>
      <input type="text"     id="wncore-user-input" class="chat-input-field" placeholder="OPERATOR ID..." autocomplete="off" spellcheck="false"/>
      <input type="password" id="wncore-pass-input" class="chat-input-field" placeholder="AUTH KEY..." autocomplete="off"/>
      <button id="wncore-auth-btn">AUTHENTICATE</button>
      <div id="wncore-auth-error"></div>
    </div>

    <div id="chat-user-bar">
      <span id="chat-username-display"></span>
      <span id="chat-room-tag"></span>
    </div>

    <div id="chat-messages"></div>

    <div id="chat-typing" style="display:none;">
      <span id="chat-typing-name"></span>
      <span class="typing-dots"><span>.</span><span>.</span><span>.</span></span>
    </div>

    <!-- View-only bar for non-admin WNCORE -->
    <div id="wncore-viewonly" style="display:none;">
      <span class="viewonly-label">👁 VIEW ONLY — WNCORE RESTRICTED CHANNEL</span>
    </div>

    <div id="chat-input-row">
      <input id="chat-input" class="chat-input-field" placeholder="Type a message..." maxlength="500" />
      <button id="chat-send-btn">▶</button>
    </div>

  </div>
  `;

  const wrapper     = document.createElement('div');
  wrapper.id        = 'chat-wrapper';
  wrapper.innerHTML = html;
  document.body.appendChild(wrapper);

  const savedTheme = localStorage.getItem('chat_theme') || 'purple';
  if (savedTheme === 'custom') {
    const savedColor = localStorage.getItem('chat_theme_color');
    if (savedColor) applyTheme('custom', savedColor);
  } else {
    applyTheme(savedTheme);
  }

  bindChatEvents();
}

// ── Theme system ─────────────────────────────────────────────
function applyTheme(theme, customColor) {
  const wrapper = document.getElementById('chat-wrapper');
  if (!wrapper) return;
  wrapper.classList.remove('theme-red','theme-green','theme-blue','theme-custom');

  // Clear any inline custom props first
  ['--chat-accent','--chat-accent-dim','--chat-accent-glow','--chat-border',
   '--chat-text','--chat-text-dim','--chat-sender','--chat-dot-glow',
   '--chat-bubble-own','--chat-bubble-ai'].forEach(p => wrapper.style.removeProperty(p));

  if (theme === 'custom' && customColor) {
    wrapper.classList.add('theme-custom');
    setCustomThemeColor(wrapper, customColor);
    localStorage.setItem('chat_theme', 'custom');
    localStorage.setItem('chat_theme_color', customColor);
  } else if (theme !== 'purple') {
    wrapper.classList.add('theme-' + theme);
    localStorage.setItem('chat_theme', theme);
  } else {
    localStorage.setItem('chat_theme', 'purple');
  }

  document.querySelectorAll('.theme-dot').forEach(d => d.classList.remove('active'));
  const dot = document.querySelector(`.theme-dot[data-theme="${theme}"]`);
  if (dot) dot.classList.add('active');
}

function setCustomThemeColor(wrapper, hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  const dim = `rgba(${Math.floor(r*0.3)},${Math.floor(g*0.3)},${Math.floor(b*0.3)},1)`;
  wrapper.style.setProperty('--chat-accent',      hex);
  wrapper.style.setProperty('--chat-accent-dim',  dim);
  wrapper.style.setProperty('--chat-accent-glow', `rgba(${r},${g},${b},0.15)`);
  wrapper.style.setProperty('--chat-border',      dim);
  wrapper.style.setProperty('--chat-text',        `rgba(${Math.min(r+150,255)},${Math.min(g+150,255)},${Math.min(b+150,255)},0.85)`);
  wrapper.style.setProperty('--chat-text-dim',    `rgba(${r},${g},${b},0.5)`);
  wrapper.style.setProperty('--chat-sender',      hex);
  wrapper.style.setProperty('--chat-dot-glow',    `rgba(${r},${g},${b},0.4)`);
  wrapper.style.setProperty('--chat-bubble-own',  `rgba(${r},${g},${b},0.08)`);
  wrapper.style.setProperty('--chat-bubble-ai',   `rgba(${r},${g},${b},0.05)`);
}

// ── Events ───────────────────────────────────────────────────
function bindChatEvents() {
  document.getElementById('chat-cat').addEventListener('click', toggleChat);
  document.getElementById('chat-close-btn').addEventListener('click', toggleChat);
  document.getElementById('chat-fullscreen-btn').addEventListener('click', toggleFullscreen);

  document.querySelectorAll('.theme-dot').forEach(dot => {
    dot.addEventListener('click', () => applyTheme(dot.dataset.theme));
  });

  const picker = document.getElementById('theme-custom-picker');
  if (picker) {
    const saved = localStorage.getItem('chat_theme_color');
    if (saved) picker.value = saved;
    picker.addEventListener('input', () => applyTheme('custom', picker.value));
  }

  document.querySelectorAll('.room-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.room-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const roomType = btn.dataset.type;
      const roomId   = btn.dataset.room;
      if (roomType === 'private') {
        document.getElementById('private-setup').style.display = 'flex';
        document.getElementById('wncore-login').style.display  = 'none';
        document.getElementById('wncore-viewonly').style.display = 'none';
        document.getElementById('chat-input-row').style.display  = 'flex';
      } else if (roomType === 'wncore') {
        document.getElementById('private-setup').style.display = 'none';
        joinRoom(roomId, roomType);
      } else {
        document.getElementById('private-setup').style.display  = 'none';
        document.getElementById('wncore-login').style.display   = 'none';
        document.getElementById('wncore-viewonly').style.display = 'none';
        document.getElementById('chat-input-row').style.display  = 'flex';
        joinRoom(roomId, roomType);
      }
    });
  });

  document.getElementById('private-join-btn').addEventListener('click', () => {
    const code = document.getElementById('private-room-input').value.trim();
    if (code) {
      document.getElementById('private-setup').style.display = 'none';
      joinRoom('private_' + code, 'private');
    }
  });
  document.getElementById('private-room-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('private-join-btn').click();
  });

  // WNCORE admin auth
  document.getElementById('wncore-auth-btn').addEventListener('click', handleWNCOREAuth);
  document.getElementById('wncore-pass-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') handleWNCOREAuth();
  });

  document.getElementById('chat-send-btn').addEventListener('click', sendMessage);
  document.getElementById('chat-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isFullscreen) toggleFullscreen();
  });
}

// ── WNCORE admin auth ────────────────────────────────────────
function handleWNCOREAuth() {
  const user = document.getElementById('wncore-user-input').value.trim();
  const pass = document.getElementById('wncore-pass-input').value.trim();
  const err  = document.getElementById('wncore-auth-error');

  if (user === WNCORE_ADMIN_USER && pass === WNCORE_ADMIN_PASS) {
    wncoreUnlocked = true;
    isAdmin        = true;
    currentUser    = WNCORE_ADMIN_USER;
    localStorage.setItem('chat_user', WNCORE_ADMIN_USER);
    document.getElementById('chat-username-display').textContent = WNCORE_ADMIN_USER + ' (ADM)';
    document.getElementById('wncore-login').style.display    = 'none';
    document.getElementById('chat-input-row').style.display  = 'flex';
    document.getElementById('chat-input').placeholder        = 'Broadcast to WNCORE...';
    appendSystemMsg('⚡ WNCORE OPERATOR ACCESS GRANTED — Welcome, Siharu847');
  } else {
    err.textContent = '// ACCESS DENIED — INVALID CREDENTIALS';
    setTimeout(() => { err.textContent = ''; }, 3000);
  }
}

// ── Toggle chat ──────────────────────────────────────────────
function toggleChat() {
  chatOpen = !chatOpen;
  const panel = document.getElementById('chat-panel');
  const cat   = document.getElementById('chat-cat');
  if (chatOpen) {
    panel.classList.remove('chat-hidden');
    panel.classList.add('chat-visible');
    cat.classList.add('cat-active');
    if (!currentRoom) joinRoom('global', 'global');
  } else {
    panel.classList.add('chat-hidden');
    panel.classList.remove('chat-visible');
    cat.classList.remove('cat-active');
    if (isFullscreen) { isFullscreen = false; panel.classList.remove('chat-fullscreen'); }
  }
}

function toggleFullscreen() {
  isFullscreen = !isFullscreen;
  const panel = document.getElementById('chat-panel');
  const btn   = document.getElementById('chat-fullscreen-btn');
  if (isFullscreen) {
    panel.classList.add('chat-fullscreen');
    btn.textContent = '⊡'; btn.title = 'Exit fullscreen';
  } else {
    panel.classList.remove('chat-fullscreen');
    btn.textContent = '⛶'; btn.title = 'Expand';
  }
  scrollToBottom();
}

// ── Join Room ────────────────────────────────────────────────
async function joinRoom(roomId, roomType) {
  currentRoom     = roomId;
  currentRoomType = roomType;

  const names = { global: 'GLOBAL SIGNAL', wncore: 'WNCORE COALITION', private: 'PRIVATE CHANNEL' };
  document.getElementById('chat-room-name').textContent = names[roomType] || roomId.toUpperCase();
  document.getElementById('chat-room-tag').textContent  = '#' + roomId;
  document.getElementById('chat-messages').innerHTML    = '';
  messageHistory = [];

  if (realtimeChannel && sbClient) sbClient.removeChannel(realtimeChannel);

  // WNCORE access control
  if (roomType === 'wncore') {
    if (!wncoreUnlocked && !isAdmin) {
      // Show view-only + login prompt for non-admin
      document.getElementById('wncore-viewonly').style.display  = 'flex';
      document.getElementById('chat-input-row').style.display   = 'none';
      document.getElementById('wncore-login').style.display     = 'flex';
      appendSystemMsg('📡 WNCORE COALITION — Survivor Intelligence Network');
      appendSystemMsg('👁 You are in VIEW MODE. Operator credentials required to broadcast.');
    } else {
      document.getElementById('wncore-viewonly').style.display  = 'none';
      document.getElementById('chat-input-row').style.display   = 'flex';
      document.getElementById('wncore-login').style.display     = 'none';
    }
  } else {
    document.getElementById('wncore-viewonly').style.display  = 'none';
    document.getElementById('wncore-login').style.display     = 'none';
    document.getElementById('chat-input-row').style.display   = 'flex';
    document.getElementById('chat-input').placeholder         = 'Type a message...';
  }

  if (!sbClient) {
    appendSystemMsg('⚠ Supabase not connected.');
    return;
  }

  let query = sbClient
    .from('messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .limit(60);

  if (roomType === 'global') {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    query = query.gte('created_at', cutoff);
  }

  const { data } = await query;
  if (data) {
    data.forEach(msg => renderMessage(msg));
    messageHistory = data;
    scrollToBottom();
  }

  realtimeChannel = sbClient
    .channel('room:' + roomId)
    .on('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'messages',
      filter: `room_id=eq.${roomId}`
    }, payload => {
      const msg = payload.new;
      if (msg.username !== currentUser) {
        renderMessage(msg);
        messageHistory.push(msg);
        scrollToBottom();
      }
    })
    .subscribe();
}

// ── Send Message ─────────────────────────────────────────────
async function sendMessage() {
  const input   = document.getElementById('chat-input');
  const content = input.value.trim();
  if (!content || !currentRoom) return;

  // Block non-admin from WNCORE
  if (currentRoomType === 'wncore' && !wncoreUnlocked && !isAdmin) return;

  input.value = '';

  const msg = {
    room_id:    currentRoom,
    username:   currentUser,
    content,
    is_ai:      false,
    flag:       isAdmin ? '⚡' : null,
    created_at: new Date().toISOString()
  };

  renderMessage(msg);
  messageHistory.push(msg);
  scrollToBottom();

  if (sbClient) {
    const goneMode = document.getElementById('gone-toggle')?.checked;
    if (!goneMode || currentRoomType !== 'private') {
      await sbClient.from('messages').insert(msg);
    }
  }

  triggerAIResponse(content);
}

// ── AI Response ──────────────────────────────────────────────
async function triggerAIResponse(userMessage) {
  if (Math.random() < 0.12) return;
  // In WNCORE only admin triggers AI responses
  if (currentRoomType === 'wncore' && !isAdmin) return;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userMessage,
        roomType: currentRoomType,
        recentMessages: messageHistory.slice(-10),
        senderUsername: currentUser
      })
    });

    if (!res.ok) return;
    const data = await res.json();
    if (data.seen) return;

    const { charData, segments, delay } = data;
    if (!segments || segments.length === 0) return;

    const typingDelay = Math.min(delay * 0.3, 8000);
    setTimeout(() => showTyping(charData.name), typingDelay);

    segments.forEach((segment, idx) => {
      const segDelay = delay + idx * (800 + Math.random() * 1200);
      setTimeout(async () => {
        if (idx === segments.length - 1) hideTyping();
        const aiMsg = {
          room_id:    currentRoom,
          username:   charData.name,
          content:    segment,
          is_ai:      true,
          flag:       charData.flag || null,
          created_at: new Date().toISOString()
        };
        renderMessage(aiMsg);
        messageHistory.push(aiMsg);
        scrollToBottom();
        if (sbClient) await sbClient.from('messages').insert(aiMsg);
      }, segDelay);
    });

  } catch (err) {
    console.error('AI response error:', err);
  }
}

// ── Render message ───────────────────────────────────────────
function renderMessage(msg) {
  const messagesEl = document.getElementById('chat-messages');
  const isOwn      = msg.username === currentUser;
  const isAI       = msg.is_ai;
  const flag       = msg.flag || '';

  const wrap       = document.createElement('div');
  wrap.className   = 'chat-msg-wrap ' + (isOwn ? 'msg-own' : 'msg-other');

  const bubble     = document.createElement('div');
  bubble.className = 'chat-bubble ' + (isOwn ? 'bubble-own' : isAI ? 'bubble-ai' : 'bubble-other');

  const sender       = document.createElement('div');
  sender.className   = 'msg-sender';
  // Show flag only for AI characters and admin — others see just username
  const showFlag     = isAI || msg.username === 'Siharu847';
  sender.textContent = isOwn
    ? (isAdmin ? 'you (ADM) ⚡' : 'you')
    : (showFlag && flag ? `${msg.username} ${flag}` : msg.username);

  const text         = document.createElement('div');
  text.className     = 'msg-text';
  text.textContent   = msg.content;

  const time         = document.createElement('div');
  time.className     = 'msg-time';
  time.textContent   = formatTime(msg.created_at);

  bubble.appendChild(sender);
  bubble.appendChild(text);
  bubble.appendChild(time);
  wrap.appendChild(bubble);
  messagesEl.appendChild(wrap);
}

function appendSystemMsg(text) {
  const el       = document.createElement('div');
  el.className   = 'chat-system-msg';
  el.textContent = text;
  document.getElementById('chat-messages').appendChild(el);
}

function showTyping(name) {
  document.getElementById('chat-typing-name').textContent = name;
  document.getElementById('chat-typing').style.display    = 'flex';
  scrollToBottom();
}
function hideTyping() { document.getElementById('chat-typing').style.display = 'none'; }
function scrollToBottom() { const el = document.getElementById('chat-messages'); if (el) el.scrollTop = el.scrollHeight; }
function formatTime(iso) { const d = new Date(iso); return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

// ── Boot ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initSupabase();
  currentUser = getOrCreateUser();
  injectChatUI();
  const el = document.getElementById('chat-username-display');
  if (el) el.textContent = isAdmin ? currentUser + ' (ADM)' : currentUser;
});
