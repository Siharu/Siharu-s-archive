/* ============================================================
   WNCORE CHAT SYSTEM — chat.css
   Draggable messenger popup + Classic / WNCORE Original themes
   ============================================================ */

/* ── Default (WNCORE Original) theme variables ───────────── */
#chat-wrapper {
  --c-accent:      #ff0000;
  --c-accent-dim:  #440000;
  --c-glow:        rgba(255, 0, 0, 0.15);
  --c-bg:          #080808;
  --c-bg-head:     #0d0000;
  --c-bg-input:    #050000;
  --c-border:      #2a0000;
  --c-text:        #ddbbbb;
  --c-text-dim:    #662222;
  --c-bubble-own:  #1a0000;
  --c-bubble-other:#0a0000;
  --c-bubble-ai:   #110000;
  --c-sender:      #cc0000;
  --c-dot:         rgba(255,0,0,0.5);
  --c-tab-active:  #ff0000;
  --c-system:      #440000;
}

/* Classic theme */
#chat-wrapper.theme-classic {
  --c-accent:      #00cc44;
  --c-accent-dim:  #003311;
  --c-glow:        rgba(0, 200, 68, 0.1);
  --c-bg:          #0a0a0a;
  --c-bg-head:     #0d0d0d;
  --c-bg-input:    #050505;
  --c-border:      #1a1a1a;
  --c-text:        #aabbaa;
  --c-text-dim:    #336633;
  --c-bubble-own:  #001a00;
  --c-bubble-other:#0a0a0a;
  --c-bubble-ai:   #001100;
  --c-sender:      #00aa33;
  --c-dot:         rgba(0,200,68,0.5);
  --c-tab-active:  #00cc44;
  --c-system:      #003311;
}

/* ── WNCORE Logo Button ───────────────────────────────────── */
#chat-toggle-btn {
  position: fixed;
  z-index: 5000;
  cursor: pointer;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #000;
  border: 2px solid #330000;
  box-shadow: 0 0 16px rgba(255,0,0,0.3), 0 4px 20px rgba(0,0,0,0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: box-shadow 0.3s ease, transform 0.2s ease;
  overflow: hidden;
  user-select: none;
}
#chat-toggle-btn:hover {
  box-shadow: 0 0 28px rgba(255,0,0,0.6), 0 4px 20px rgba(0,0,0,0.8);
  transform: scale(1.08);
}
#chat-toggle-btn.chat-open {
  box-shadow: 0 0 32px rgba(255,0,0,0.8), 0 4px 20px rgba(0,0,0,0.8);
  border-color: #ff0000;
}
#chat-toggle-btn img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

/* Unread badge */
#chat-unread-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  background: #ff0000;
  color: #fff;
  font-family: 'Space Mono', monospace;
  font-size: 0.45rem;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: none;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  box-shadow: 0 0 6px rgba(255,0,0,0.8);
}
#chat-unread-badge.visible { display: flex; }

/* ── Chat panel — messenger popup ────────────────────────── */
#chat-panel {
  position: fixed;
  z-index: 4999;
  width: 340px;
  height: 520px;
  min-width: 280px;
  min-height: 360px;
  display: flex;
  flex-direction: column;
  background: var(--c-bg);
  border: 1px solid var(--c-border);
  border-top: 2px solid var(--c-accent);
  box-shadow: 0 0 40px var(--c-glow), 0 8px 32px rgba(0,0,0,0.9);
  font-family: 'Space Mono', monospace;
  border-radius: 4px;
  overflow: hidden;
  transition: opacity 0.2s ease, transform 0.2s ease;
}

#chat-panel.chat-hidden {
  opacity: 0;
  pointer-events: none;
  transform: scale(0.95) translateY(10px);
}
#chat-panel.chat-visible {
  opacity: 1;
  pointer-events: all;
  transform: scale(1) translateY(0);
}

/* Fullscreen */
#chat-panel.chat-fullscreen {
  top: 0 !important;
  left: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  border-radius: 0 !important;
  z-index: 7000;
}

/* Scanlines */
#chat-panel::after {
  content: '';
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    to bottom,
    rgba(255,0,0,0.02) 0px,
    rgba(255,0,0,0.02) 1px,
    transparent 1px,
    transparent 4px
  );
  pointer-events: none;
  z-index: 200;
}

/* Drag handle / header */
#chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--c-bg-head);
  border-bottom: 1px solid var(--c-border);
  cursor: grab;
  flex-shrink: 0;
  user-select: none;
}
#chat-header:active { cursor: grabbing; }

#chat-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

#chat-header-logo {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--c-accent-dim);
}

#chat-room-name {
  font-size: 0.55rem;
  color: var(--c-accent);
  letter-spacing: 2px;
  font-weight: bold;
}

#chat-status-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--c-accent);
  box-shadow: 0 0 4px var(--c-accent);
  animation: dotBlink 2s ease-in-out infinite;
  flex-shrink: 0;
}
@keyframes dotBlink { 0%,100%{opacity:1;} 50%{opacity:0.2;} }

#chat-header-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.chat-hdr-btn {
  background: transparent;
  border: none;
  color: var(--c-text-dim);
  font-size: 0.8rem;
  cursor: pointer;
  padding: 3px 6px;
  border-radius: 2px;
  transition: color 0.2s, background 0.2s;
  font-family: 'Space Mono', monospace;
  line-height: 1;
}
.chat-hdr-btn:hover { color: var(--c-accent); background: var(--c-accent-dim); }
#chat-close-btn:hover { color: #fff; background: #660000; }

/* ── Theme + colour bar ──────────────────────────────────── */
#chat-toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  background: var(--c-bg-head);
  border-bottom: 1px solid var(--c-border);
  flex-shrink: 0;
}

.theme-switch-btn {
  font-family: 'Space Mono', monospace;
  font-size: 0.4rem;
  padding: 3px 7px;
  background: transparent;
  border: 1px solid var(--c-border);
  color: var(--c-text-dim);
  cursor: pointer;
  letter-spacing: 1px;
  transition: 0.2s;
  border-radius: 2px;
}
.theme-switch-btn.active { border-color: var(--c-accent); color: var(--c-accent); }
.theme-switch-btn:hover { border-color: var(--c-accent); color: var(--c-accent); }

.color-dot {
  width: 10px; height: 10px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid transparent;
  transition: transform 0.2s, border-color 0.2s;
  flex-shrink: 0;
}
.color-dot:hover { transform: scale(1.3); }
.color-dot.active { border-color: #fff; }
.color-dot-red    { background: #cc0000; }
.color-dot-green  { background: #00aa44; }
.color-dot-blue   { background: #0077cc; }
.color-dot-purple { background: #7700aa; }

#color-custom {
  width: 14px; height: 14px;
  border: none; padding: 0;
  border-radius: 50%; cursor: pointer;
  background: none; overflow: hidden;
  flex-shrink: 0;
}

.toolbar-spacer { flex: 1; }
.toolbar-label {
  font-size: 0.35rem;
  color: var(--c-text-dim);
  letter-spacing: 1px;
}

/* ── Room tabs ───────────────────────────────────────────── */
#chat-tabs {
  display: flex;
  border-bottom: 1px solid var(--c-border);
  flex-shrink: 0;
}
.chat-tab {
  flex: 1;
  background: transparent;
  border: none;
  border-right: 1px solid var(--c-border);
  color: var(--c-text-dim);
  font-family: 'Space Mono', monospace;
  font-size: 0.45rem;
  padding: 6px 2px;
  cursor: pointer;
  letter-spacing: 1px;
  transition: 0.2s;
  white-space: nowrap;
}
.chat-tab:last-child { border-right: none; }
.chat-tab:hover { color: var(--c-accent); background: rgba(255,0,0,0.05); }
.chat-tab.active {
  color: var(--c-tab-active);
  background: var(--c-bg-head);
  border-bottom: 2px solid var(--c-tab-active);
}

/* ── Private setup ───────────────────────────────────────── */
#private-setup {
  display: none;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--c-border);
  background: var(--c-bg-head);
  flex-shrink: 0;
}
#private-setup.visible { display: flex; }

#private-room-input {
  background: var(--c-bg-input);
  border: 1px solid var(--c-border);
  border-bottom: 1px solid var(--c-accent-dim);
  color: var(--c-text);
  font-family: 'Space Mono', monospace;
  font-size: 0.55rem;
  padding: 7px 8px;
  outline: none;
  letter-spacing: 1px;
  width: 100%;
}
#private-room-input:focus { border-bottom-color: var(--c-accent); }
#private-room-input::placeholder { color: var(--c-text-dim); }

#private-join-btn {
  background: transparent;
  border: 1px solid var(--c-accent-dim);
  color: var(--c-accent);
  font-family: 'Space Mono', monospace;
  font-size: 0.5rem;
  padding: 6px;
  cursor: pointer;
  letter-spacing: 1px;
  transition: 0.2s;
}
#private-join-btn:hover { border-color: var(--c-accent); background: rgba(255,0,0,0.05); }

.gone-row {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--c-text-dim);
  font-size: 0.45rem;
  letter-spacing: 1px;
  cursor: pointer;
}
.gone-row input { accent-color: var(--c-accent); }
.gone-note { font-size: 0.4rem; color: var(--c-accent-dim); }

/* ── WNCORE admin login ───────────────────────────────────── */
#wncore-login {
  display: none;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--c-border);
  background: var(--c-bg-head);
  flex-shrink: 0;
}
#wncore-login.visible { display: flex; }

.wncore-login-title {
  font-size: 0.45rem;
  color: var(--c-accent);
  letter-spacing: 2px;
}
#wncore-user-input,
#wncore-pass-input {
  background: var(--c-bg-input);
  border: none;
  border-bottom: 1px solid var(--c-accent-dim);
  color: var(--c-text);
  font-family: 'Space Mono', monospace;
  font-size: 0.55rem;
  padding: 7px 8px;
  outline: none;
  letter-spacing: 1px;
  width: 100%;
}
#wncore-user-input::placeholder,
#wncore-pass-input::placeholder { color: var(--c-text-dim); }
#wncore-user-input:focus,
#wncore-pass-input:focus { border-bottom-color: var(--c-accent); }

#wncore-auth-btn {
  background: transparent;
  border: 1px solid var(--c-accent-dim);
  color: var(--c-accent);
  font-family: 'Space Mono', monospace;
  font-size: 0.5rem;
  padding: 6px;
  cursor: pointer;
  letter-spacing: 2px;
  transition: 0.2s;
}
#wncore-auth-btn:hover { border-color: var(--c-accent); background: rgba(255,0,0,0.05); }
#wncore-auth-error { font-size: 0.4rem; color: #ff0000; min-height: 10px; letter-spacing: 1px; }

/* ── User info bar ───────────────────────────────────────── */
#chat-userbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 12px;
  background: var(--c-bg-head);
  border-bottom: 1px solid var(--c-border);
  flex-shrink: 0;
}
#chat-username { font-size: 0.45rem; color: var(--c-text-dim); letter-spacing: 1px; }
#chat-roomtag  { font-size: 0.4rem;  color: var(--c-accent-dim); }

/* ── View-only bar ───────────────────────────────────────── */
#wncore-viewonly {
  display: none;
  align-items: center;
  justify-content: center;
  padding: 5px 12px;
  background: var(--c-bg-head);
  border-top: 1px solid var(--c-border);
  flex-shrink: 0;
}
#wncore-viewonly.visible { display: flex; }
.viewonly-text {
  font-size: 0.4rem;
  color: var(--c-text-dim);
  letter-spacing: 1px;
  text-align: center;
}

/* ── Messages area ───────────────────────────────────────── */
#chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  scrollbar-width: thin;
  scrollbar-color: var(--c-accent-dim) transparent;
}
#chat-messages::-webkit-scrollbar { width: 3px; }
#chat-messages::-webkit-scrollbar-thumb { background: var(--c-accent-dim); }

.msg-wrap { display: flex; flex-direction: column; max-width: 82%; }
.msg-own   { align-self: flex-end;   align-items: flex-end;   }
.msg-other { align-self: flex-start; align-items: flex-start; }

.msg-bubble {
  padding: 7px 10px;
  border-radius: 3px;
  position: relative;
  max-width: 100%;
}
.msg-bubble.own {
  background: var(--c-bubble-own);
  border: 1px solid var(--c-accent-dim);
  border-bottom-right-radius: 0;
}
.msg-bubble.other {
  background: var(--c-bubble-other);
  border: 1px solid var(--c-border);
  border-bottom-left-radius: 0;
}
.msg-bubble.ai {
  background: var(--c-bubble-ai);
  border: 1px solid var(--c-accent-dim);
  border-bottom-left-radius: 0;
}

.msg-sender {
  font-size: 0.42rem;
  color: var(--c-sender);
  letter-spacing: 1px;
  margin-bottom: 3px;
}
.msg-own .msg-sender { color: var(--c-text-dim); }
.msg-text {
  font-size: 0.62rem;
  color: var(--c-text);
  line-height: 1.5;
  word-break: break-word;
  white-space: pre-wrap;
}
.msg-time {
  font-size: 0.38rem;
  color: var(--c-accent-dim);
  margin-top: 3px;
  text-align: right;
}

.system-msg {
  text-align: center;
  font-size: 0.42rem;
  color: var(--c-system);
  letter-spacing: 1px;
  padding: 3px 8px;
  border-top: 1px dashed var(--c-border);
  border-bottom: 1px dashed var(--c-border);
  align-self: center;
  width: 100%;
}

/* Fullscreen text scale */
#chat-panel.chat-fullscreen .msg-text   { font-size: 0.9rem; }
#chat-panel.chat-fullscreen .msg-sender { font-size: 0.6rem; }
#chat-panel.chat-fullscreen .msg-time   { font-size: 0.5rem; }
#chat-panel.chat-fullscreen .chat-tab   { font-size: 0.6rem; padding: 10px; }
#chat-panel.chat-fullscreen #chat-room-name { font-size: 0.75rem; }

/* ── Typing indicator ────────────────────────────────────── */
#chat-typing {
  display: none;
  align-items: center;
  gap: 5px;
  padding: 3px 12px;
  flex-shrink: 0;
}
#chat-typing.visible { display: flex; }
#chat-typing-name { font-size: 0.42rem; color: var(--c-accent); letter-spacing: 1px; }
.typing-dots { display: flex; gap: 2px; }
.typing-dots span {
  display: inline-block;
  color: var(--c-accent);
  font-size: 0.9rem;
  line-height: 0.5;
  animation: tdot 1.2s ease-in-out infinite;
}
.typing-dots span:nth-child(2) { animation-delay: 0.2s; }
.typing-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes tdot {
  0%,100%{ transform:translateY(0); opacity:0.3; }
  50%    { transform:translateY(-4px); opacity:1; }
}

/* ── Input area ──────────────────────────────────────────── */
#chat-input-area {
  display: flex;
  border-top: 1px solid var(--c-border);
  flex-shrink: 0;
}
#chat-input {
  flex: 1;
  background: var(--c-bg-input);
  border: none;
  color: var(--c-text);
  font-family: 'Space Mono', monospace;
  font-size: 0.58rem;
  padding: 10px 12px;
  outline: none;
  letter-spacing: 1px;
  resize: none;
  height: 40px;
  line-height: 1.4;
}
#chat-input::placeholder { color: var(--c-text-dim); }
#chat-input:focus { background: #060000; }
#chat-send-btn {
  background: var(--c-bg-head);
  border: none;
  border-left: 1px solid var(--c-border);
  color: var(--c-accent);
  padding: 0 14px;
  cursor: pointer;
  font-size: 0.85rem;
  transition: 0.2s;
  flex-shrink: 0;
}
#chat-send-btn:hover { background: var(--c-accent-dim); }

/* ── RETRO TV ────────────────────────────────────────────── */
#retro-tv {
  position: fixed;
  z-index: 3000;
  cursor: pointer;
  transition: transform 0.3s ease, filter 0.3s ease;
}
#retro-tv:hover { filter: brightness(1.2); }
#retro-tv:hover * { cursor: none; }

/* Glitchy cursor on TV hover */
#retro-tv { cursor: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><text y='24' font-size='20'>📺</text></svg>") 16 16, pointer; }

.tv-body {
  width: 120px;
  background: linear-gradient(135deg, #1a0000 0%, #0d0000 60%, #1a0505 100%);
  border: 3px solid #330000;
  border-radius: 8px 8px 12px 12px;
  padding: 8px;
  box-shadow:
    inset 0 0 10px rgba(255,0,0,0.1),
    0 4px 20px rgba(0,0,0,0.9),
    0 0 20px rgba(255,0,0,0.08);
  transform: perspective(200px) rotateY(-15deg);
  position: relative;
}

.tv-screen-wrap {
  background: #000;
  border: 2px solid #220000;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
  aspect-ratio: 4/3;
}

#tv-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.tv-screen-glare {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.04) 0%, transparent 50%);
  pointer-events: none;
}

.tv-label {
  text-align: center;
  font-family: 'Space Mono', monospace;
  font-size: 0.35rem;
  color: #440000;
  letter-spacing: 2px;
  margin-top: 4px;
  text-transform: uppercase;
}

.tv-knobs {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  margin-top: 3px;
}
.tv-knob {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #330000, #0d0000);
  border: 1px solid #440000;
}

/* TV fullscreen overlay */
#tv-fullscreen {
  position: fixed;
  inset: 0;
  background: #000;
  z-index: 9000;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
#tv-fullscreen.visible { display: flex; }
#tv-fullscreen-canvas {
  width: 80vw;
  max-width: 800px;
  height: 60vh;
  max-height: 600px;
  display: block;
  border: 2px solid #330000;
}
#tv-close-btn {
  position: absolute;
  top: 20px; right: 30px;
  background: transparent;
  border: 1px solid #660000;
  color: #cc0000;
  font-family: 'Space Mono', monospace;
  font-size: 0.7rem;
  padding: 6px 14px;
  cursor: pointer;
  letter-spacing: 2px;
}
#tv-close-btn:hover { background: #330000; }

/* ── NEWS TICKER ─────────────────────────────────────────── */
#news-ticker-wrap {
  position: fixed;
  top: 57px; /* below header */
  left: 0;
  right: 0;
  z-index: 990;
  background: #0a0000;
  border-bottom: 1px solid #330000;
  border-top: 1px solid #1a0000;
  overflow: hidden;
  height: 24px;
  display: flex;
  align-items: center;
}

.ticker-label {
  flex-shrink: 0;
  background: #ff0000;
  color: #000;
  font-family: 'Space Mono', monospace;
  font-size: 0.45rem;
  font-weight: bold;
  padding: 0 8px;
  letter-spacing: 2px;
  height: 100%;
  display: flex;
  align-items: center;
  white-space: nowrap;
}

.ticker-track {
  flex: 1;
  overflow: hidden;
  height: 100%;
  position: relative;
}

.ticker-inner {
  display: flex;
  align-items: center;
  height: 100%;
  white-space: nowrap;
  animation: tickerScroll 60s linear infinite;
  will-change: transform;
}

.ticker-item {
  font-family: 'Space Mono', monospace;
  font-size: 0.5rem;
  color: #cc4444;
  padding: 0 30px;
  letter-spacing: 1px;
}

.ticker-sep {
  color: #660000;
  font-size: 0.6rem;
}

@keyframes tickerScroll {
  0%   { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

/* ── MOBILE ──────────────────────────────────────────────── */
@media (max-width: 600px) {
  #chat-panel {
    width: 100vw !important;
    height: 65vh !important;
    border-radius: 0 !important;
    border-left: none !important;
    border-right: none !important;
  }
  #chat-panel.chat-fullscreen {
    height: 100vh !important;
  }
  #chat-toggle-btn {
    width: 52px;
    height: 52px;
  }
  .tv-body { width: 90px; }
  #news-ticker-wrap { top: 49px; }
}
