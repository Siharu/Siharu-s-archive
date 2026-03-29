// chat.js — Another Sky Chat System
// Supabase realtime + Gemini AI characters + cat silhouette toggle

// ── Config ──────────────────────────────────────────────────
const SUPABASE_URL  = window.SUPABASE_URL  || '';
const SUPABASE_ANON = window.SUPABASE_ANON || '';

// Funny username generator
const ADJ  = ['poggy','banana','fuzzy','glitch','static','hollow','signal','rainy','broken','neon','shadow','ghost','rusty','velvet','cursed'];
const NOUN = ['eater','man','walker','drifter','sender','watcher','catcher','runner','seeker','finder','bearer','caller','keeper','hunter','dreamer'];
function generateUsername() {
  const a   = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n   = NOUN[Math.floor(Math.random() * NOUN.length)];
  const num = Math.floor(Math.random() * 99) + 1;
  return a + n + num;
}

// ── State ────────────────────────────────────────────────────
let sbClient        = null;   // renamed from 'supabase' to avoid clash with CDN global
let currentUser     = null;
let currentRoom     = null;
let currentRoomType = 'global';
let realtimeChannel = null;
let chatOpen        = false;
let messageHistory  = [];

// ── Init Supabase ────────────────────────────────────────────
function initSupabase() {
  // The CDN exposes window.supabase — use that to create the client
  if (typeof window.supabase !== 'undefined' && SUPABASE_URL && SUPABASE_ANON) {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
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
        <button id="chat-close-btn" title="Close">✕</button>
      </div>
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

    <div id="chat-user-bar">
      <span id="chat-username-display"></span>
      <span id="chat-room-tag"></span>
    </div>

    <div id="chat-messages"></div>

    <div id="chat-typing" style="display:none;">
      <span id="chat-typing-name"></span>
      <span class="typing-dots"><span>.</span><span>.</span><span>.</span></span>
    </div>

    <div id="chat-input-row">
      <input id="chat-input" class="chat-input-field" placeholder="Type a message..." maxlength="500" />
      <button id="chat-send-btn">▶</button>
    </div>
  </div>
  `;

  const wrapper = document.createElement('div');
  wrapper.id    = 'chat-wrapper';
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
  }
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

  if (realtimeChannel && sbClient) {
    sbClient.removeChannel(realtimeChannel);
  }

  if (!sbClient) {
    appendSystemMsg('⚠ Supabase not connected. Check your keys.');
    return;
  }

  // Load messages
  let query = sbClient
    .from('messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .limit(50);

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

  // Realtime subscription
  realtimeChannel = sbClient
    .channel('room:' + roomId)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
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
  input.value = '';

  const msg = {
    room_id:    currentRoom,
    username:   currentUser,
    content,
    is_ai:      false,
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
          room_id:      currentRoom,
          username:     charData.name,
          content:      segment,
          is_ai:        true,
          created_at:   new Date().toISOString()
        };

        renderMessage(aiMsg);
        messageHistory.push(aiMsg);
        scrollToBottom();

        if (sbClient) {
          await sbClient.from('messages').insert(aiMsg);
        }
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

  const wrap   = document.createElement('div');
  wrap.className = 'chat-msg-wrap ' + (isOwn ? 'msg-own' : 'msg-other');

  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble ' + (isOwn ? 'bubble-own' : isAI ? 'bubble-ai' : 'bubble-other');

  const sender       = document.createElement('div');
  sender.className   = 'msg-sender';
  sender.textContent = isOwn ? 'you' : msg.username;

  const text       = document.createElement('div');
  text.className   = 'msg-text';
  text.textContent = msg.content;

  const time       = document.createElement('div');
  time.className   = 'msg-time';
  time.textContent = formatTime(msg.created_at);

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
  const el = document.getElementById('chat-username-display');
  if (el) el.textContent = currentUser;
});
