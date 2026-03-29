// chat.js — Another Sky Chat System
// Supabase realtime + Gemini AI characters + cat silhouette toggle

// ── Config ──────────────────────────────────────────────────
const SUPABASE_URL  = window.SUPABASE_URL  || '';
const SUPABASE_ANON = window.SUPABASE_ANON || '';

// Funny username generator
const ADJ = ['poggy','banana','fuzzy','glitch','static','hollow','signal','rainy','broken','neon','shadow','ghost','rusty','velvet','cursed'];
const NOUN= ['eater','man','walker','drifter','sender','watcher','catcher','runner','seeker','finder','bearer','caller','keeper','hunter','dreamer'];
function generateUsername() {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n = NOUN[Math.floor(Math.random() * NOUN.length)];
  const num = Math.floor(Math.random() * 99) + 1;
  return a + n + num;
}

// ── State ────────────────────────────────────────────────────
let supabase = null;
let currentUser = null;
let currentRoom = null;
let currentRoomType = 'global';
let realtimeChannel = null;
let chatOpen = false;
let messageHistory = [];

// ── Init Supabase ────────────────────────────────────────────
function initSupabase() {
  if (typeof window.supabase !== 'undefined') {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
  }
}

// ── Username ─────────────────────────────────────────────────
function getOrCreateUser() {
  let user = localStorage.getItem('chat_user');
  if (!user) {
    user = generateUsername();
    localStorage.setItem('chat_user', user);
  }
  return user;
}

// ── DOM Injection ────────────────────────────────────────────
function injectChatUI() {
  const html = `
  <!-- Cat silhouette toggle -->
  <div id="chat-cat" title="Open Signal Chat">
    <img src="images/cat.png" alt="Signal Cat" id="cat-img" />
    <div id="cat-pulse"></div>
  </div>

  <!-- Chat panel -->
  <div id="chat-panel" class="chat-hidden">
    <!-- Room selector -->
    <div id="chat-header">
      <div id="chat-title">
        <span id="chat-room-name">GLOBAL SIGNAL</span>
        <span id="chat-status-dot"></span>
      </div>
      <div id="chat-header-btns">
        <button id="chat-close-btn" title="Close">✕</button>
      </div>
    </div>

    <!-- Room tabs -->
    <div id="chat-rooms">
      <button class="room-tab active" data-room="global" data-type="global">🌐 GLOBAL</button>
      <button class="room-tab" data-room="wncore" data-type="wncore">📡 WNCORE</button>
      <button class="room-tab" data-room="private" data-type="private">🔒 PRIVATE</button>
    </div>

    <!-- Private room setup (hidden by default) -->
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

    <!-- User info bar -->
    <div id="chat-user-bar">
      <span id="chat-username-display"></span>
      <span id="chat-room-tag"></span>
    </div>

    <!-- Messages -->
    <div id="chat-messages"></div>

    <!-- Typing indicator -->
    <div id="chat-typing" style="display:none;">
      <span id="chat-typing-name"></span>
      <span class="typing-dots"><span>.</span><span>.</span><span>.</span></span>
    </div>

    <!-- Input -->
    <div id="chat-input-row">
      <input id="chat-input" class="chat-input-field" placeholder="Type a message..." maxlength="500" />
      <button id="chat-send-btn">▶</button>
    </div>
  </div>
  `;

  const wrapper = document.createElement('div');
  wrapper.id = 'chat-wrapper';
  wrapper.innerHTML = html;
  document.body.appendChild(wrapper);

  bindChatEvents();
}

// ── Events ───────────────────────────────────────────────────
function bindChatEvents() {
  document.getElementById('chat-cat').addEventListener('click', toggleChat);
  document.getElementById('chat-close-btn').addEventListener('click', toggleChat);

  document.querySelectorAll('.room-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.room-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const roomType = btn.dataset.type;
      const roomId   = btn.dataset.room;

      if (roomType === 'private') {
        document.getElementById('private-setup').style.display = 'flex';
      } else {
        document.getElementById('private-setup').style.display = 'none';
        joinRoom(roomId, roomType);
      }
    });
  });

  document.getElementById('private-join-btn').addEventListener('click', () => {
    const code = document.getElementById('private-room-input').value.trim();
    if (code) joinRoom('private_' + code, 'private');
  });

  document.getElementById('private-room-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('private-join-btn').click();
  });

  document.getElementById('chat-send-btn').addEventListener('click', sendMessage);
  document.getElementById('chat-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
}

// ── Toggle chat open/close ───────────────────────────────────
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
  }
}

// ── Join Room ────────────────────────────────────────────────
async function joinRoom(roomId, roomType) {
  currentRoom     = roomId;
  currentRoomType = roomType;

  // Update UI
  const names = {
    global:  'GLOBAL SIGNAL',
    wncore:  'WNCORE COALITION',
    private: 'PRIVATE CHANNEL'
  };
  document.getElementById('chat-room-name').textContent = names[roomType] || roomId.toUpperCase();
  document.getElementById('chat-room-tag').textContent  = '#' + roomId;
  document.getElementById('chat-messages').innerHTML    = '';
  messageHistory = [];

  // Unsubscribe from old channel
  if (realtimeChannel && supabase) {
    supabase.removeChannel(realtimeChannel);
  }

  if (!supabase) {
    appendSystemMsg('⚠ Supabase not connected. Running in offline mode.');
    return;
  }

  // Load existing messages
  let query = supabase
    .from('messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .limit(50);

  // Global: only last 24h
  if (roomType === 'global') {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    query = query.gte('created_at', cutoff);
  }

  const { data, error } = await query;
  if (data) {
    data.forEach(msg => renderMessage(msg));
    messageHistory = data;
    scrollToBottom();
  }

  // Subscribe to realtime
  realtimeChannel = supabase
    .channel('room:' + roomId)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `room_id=eq.${roomId}`
    }, payload => {
      const msg = payload.new;
      // Don't render own messages twice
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

  input.value = '';

  const msg = {
    room_id:   currentRoom,
    username:  currentUser,
    content,
    is_ai:     false,
    created_at: new Date().toISOString()
  };

  // Render immediately for sender
  renderMessage(msg);
  messageHistory.push(msg);
  scrollToBottom();

  // Save to Supabase
  if (supabase) {
    const goneMode = document.getElementById('gone-toggle')?.checked;
    if (!goneMode || currentRoomType !== 'private') {
      await supabase.from('messages').insert(msg);
    }
  }

  // Trigger AI response (don't await — let it come asynchronously)
  triggerAIResponse(content);
}

// ── AI Response with human-like behavior ────────────────────
async function triggerAIResponse(userMessage) {
  // Random chance to not respond at all
  if (Math.random() < 0.12) return;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userMessage,
        roomType: currentRoomType,
        recentMessages: messageHistory.slice(-10)
      })
    });

    if (!res.ok) return;
    const data = await res.json();

    // Left on seen — no reply
    if (data.seen) return;

    const { character, charData, segments, delay } = data;
    if (!segments || segments.length === 0) return;

    // Show typing indicator after a short initial delay
    const typingDelay = Math.min(delay * 0.3, 8000);
    setTimeout(() => {
      showTyping(charData.name);
    }, typingDelay);

    // Send segments one by one with human-like gaps
    let totalDelay = delay;
    segments.forEach((segment, idx) => {
      const segDelay = totalDelay + idx * (800 + Math.random() * 1200);

      setTimeout(async () => {
        if (idx === segments.length - 1) hideTyping();

        const aiMsg = {
          room_id:      currentRoom,
          username:     charData.name,
          content:      segment,
          is_ai:        true,
          ai_character: character,
          created_at:   new Date().toISOString()
        };

        renderMessage(aiMsg);
        messageHistory.push(aiMsg);
        scrollToBottom();

        // Save AI message to Supabase
        if (supabase) {
          await supabase.from('messages').insert(aiMsg);
        }
      }, segDelay);
    });

  } catch (err) {
    console.error('AI response error:', err);
  }
}

// ── Render a message bubble ──────────────────────────────────
function renderMessage(msg) {
  const messagesEl = document.getElementById('chat-messages');
  const isOwn      = msg.username === currentUser;
  const isAI       = msg.is_ai;
  const isSystem   = msg.username === 'SYSTEM';

  if (isSystem) {
    appendSystemMsg(msg.content);
    return;
  }

  const wrap = document.createElement('div');
  wrap.className = 'chat-msg-wrap ' + (isOwn ? 'msg-own' : 'msg-other');

  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble ' + (isOwn ? 'bubble-own' : isAI ? 'bubble-ai' : 'bubble-other');

  const sender = document.createElement('div');
  sender.className = 'msg-sender';
  sender.textContent = isOwn ? 'you' : msg.username;

  const text = document.createElement('div');
  text.className = 'msg-text';
  text.textContent = msg.content;

  const time = document.createElement('div');
  time.className = 'msg-time';
  time.textContent = formatTime(msg.created_at);

  bubble.appendChild(sender);
  bubble.appendChild(text);
  bubble.appendChild(time);
  wrap.appendChild(bubble);
  messagesEl.appendChild(wrap);
}

function appendSystemMsg(text) {
  const messagesEl = document.getElementById('chat-messages');
  const el = document.createElement('div');
  el.className = 'chat-system-msg';
  el.textContent = text;
  messagesEl.appendChild(el);
}

function showTyping(name) {
  const el = document.getElementById('chat-typing');
  document.getElementById('chat-typing-name').textContent = name;
  el.style.display = 'flex';
  scrollToBottom();
}
function hideTyping() {
  document.getElementById('chat-typing').style.display = 'none';
}

function scrollToBottom() {
  const el = document.getElementById('chat-messages');
  if (el) el.scrollTop = el.scrollHeight;
}

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ── Boot ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initSupabase();
  currentUser = getOrCreateUser();
  injectChatUI();

  // Show username in bar
  const el = document.getElementById('chat-username-display');
  if (el) el.textContent = currentUser;
});
