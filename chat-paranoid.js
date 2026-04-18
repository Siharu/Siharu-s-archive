// chat-paranoid.js — ALL 10 PARANOID SYSTEMS IN ONE FILE
// Include as: <script src="chat-paranoid.js"></script> AFTER chat.js
// Initialize as: window.paranoidSystem = new ParanoidSystem({ enabled: true });
//
// FIX HISTORY v2:
//   CRASH FIX — RestrictedTopicsCore.check() received undefined because the hook
//     expected signature (roomId, roomType, userMessage, userName) but chat.js calls
//     triggerAI(content) with ONE arg. userMessage was always undefined.
//   HOOK1 — Rewrote to async(msg) matching chat.js's actual call pattern.
//     Added typeof guard: const userMessage = (typeof msg==='string') ? msg : ''
//   HOOK2 — Was wrapping window.displayMessage which doesn't exist in chat.js.
//     Replaced with window.renderMsg hook (the actual chat.js render function).
//   check() — Added null/undefined guard as final safety net.
//   chat.js — Must call (window.triggerAI||triggerAI)(content) not bare triggerAI(content).
//     Local function declarations bypass window reassignment, so the hook would never
//     intercept otherwise. See chat.js fix.

class ParanoidSystem {
  constructor(config = {}) {
    this.enabled = config.enabled ?? true;
    this.intensity = config.intensity ?? 0.5;

    this.memory      = new ArchiveMemoryCore();
    this.tracker     = new SiteTrackerCore();
    this.personality = new PersonalityCoreSystem();
    this.interceptor = new ResponseInterceptorCore();
    this.restricted  = new RestrictedTopicsCore();
    this.glitch      = new MessageGlitchCore();
    this.timeAware   = new TimeAwareCore();
    this.commands    = new ArchiveCommandsCore();
    this.identity    = new IdentityLayerCore();
    this.gateway     = new ChatGatewayCore();

    this.hookIntoChat();
  }

  hookIntoChat() {
    if (!this.enabled) return;

    // ── HOOK 1: Intercept triggerAI before API call ───────────
    // REQUIRES chat.js to call (window.triggerAI||triggerAI)(content)
    // Plain triggerAI(content) resolves the local fn declaration and bypasses this hook.
    const originalTriggerAI = window.triggerAI;
    if (originalTriggerAI) {
      window.triggerAI = async (msg) => {
        // Guard: chat.js passes a single string; anything else becomes empty string
        const userMessage = (typeof msg === 'string') ? msg : '';

        // Restricted topic check — block and respond in-channel
        const refusal = this.restricted.check(userMessage);
        if (refusal) {
          this._display('ARCHIVE', refusal);
          this.tracker.trackMessage();
          this.memory.remember('lastMessage', userMessage);
          this.identity.tick();
          return;
        }

        // Slash command handler
        const cmdResult = this.commands.parse(userMessage);
        if (cmdResult) {
          this._display('ARCHIVE', cmdResult);
          this.tracker.trackMessage();
          this.memory.remember('lastMessage', userMessage);
          this.identity.tick();
          return;
        }

        // Personality mode shift on trigger words
        this.personality.checkTriggers(userMessage);

        // Surface contextual ARG hints
        const hint = this.gateway.giveHint(userMessage);
        if (hint) this._display('SYSTEM', hint);

        // Pass through to original with the same single-arg signature
        await originalTriggerAI(msg);

        this.tracker.trackMessage();
        this.memory.remember('lastMessage', userMessage);
      };
    }

    // ── HOOK 2: Post-render glitch effects ────────────────────
    // FIX: was hooking window.displayMessage (doesn't exist in chat.js).
    // chat.js uses renderMsg() — hook that instead.
    const originalRenderMsg = window.renderMsg;
    if (typeof originalRenderMsg === 'function') {
      window.renderMsg = (msg) => {
        if (msg && msg.is_ai && msg.username !== 'YOU') {
          if (this.glitch.shouldGlitch()) {
            msg = { ...msg, content: this.glitch.apply(msg.content || '') };
          }
          if (Math.random() < 0.15) {
            msg = { ...msg, content: this.interceptor.maybeInterrupt(msg.content || '') };
          }
        }
        originalRenderMsg(msg);
        this.identity.tick();
      };
    }

    // ── HOOK 3: Paranoia meter ────────────────────────────────
    setInterval(() => {
      window.paranoia = Math.min(100, (window.paranoia || 0) + (Math.random() * 5 * this.intensity));
    }, 5000);
  }

  // Shared: display a message in chat using chat.js's renderMsg
  _display(username, content) {
    if (typeof window.renderMsg === 'function') {
      window.renderMsg({ username, content, is_ai: true, flag: '' });
    } else {
      console.log(`[${username}] ${content}`);
    }
  }

  getSystemContext() {
    const profile  = this.tracker.getProfile();
    const timeCtx  = this.timeAware.getTimeContext();
    const memories = Array.from(this.memory.sessionMemory.entries()).slice(-3);
    return {
      awareness: {
        sessionCount:   this.memory.previousSessions.length,
        messageCount:   profile.messages,
        sessionMinutes: profile.sessionMinutes,
        isLateNight:    timeCtx.isLateNight
      },
      mode:     this.personality.mode,
      memories: memories.map(([k, v]) => `${k}: ${v}`),
      paranoia: window.paranoia || 0
    };
  }

  setIntensity(level) { this.intensity = Math.max(0, Math.min(1, level)); }

  getStatus() {
    return {
      enabled:          this.enabled,
      intensity:        this.intensity,
      mode:             this.personality.mode,
      paranoia:         window.paranoia || 0,
      unlockedCommands: Array.from(this.commands.unlocked),
      memories:         this.memory.sessionMemory.size
    };
  }
}

// ============= CORE SUBSYSTEMS =============

class ArchiveMemoryCore {
  constructor() {
    this.sessionMemory    = new Map();
    this.previousSessions = this.loadSessions() || [];
    this.currentSession   = [];
  }

  remember(key, value) {
    this.sessionMemory.set(key, value);
    this.currentSession.push({ key, value, time: new Date() });
  }

  loadSessions() {
    try { return JSON.parse(localStorage.getItem('archiveSessions') || '[]'); }
    catch (e) { return []; }
  }

  recall(keyword) {
    if (Math.random() < 0.3) return `You asked about "${keyword}" before, I think...`;
    return this.sessionMemory.get(keyword) || null;
  }
}

class SiteTrackerCore {
  constructor() {
    this.startTime    = Date.now();
    this.messageCount = 0;
    this.lastActivity = Date.now();
  }

  trackMessage() { this.messageCount++; this.lastActivity = Date.now(); }

  getProfile() {
    return {
      messages:       this.messageCount,
      idleSeconds:    Math.floor((Date.now() - this.lastActivity) / 1000),
      sessionMinutes: Math.floor((Date.now() - this.startTime) / 60000)
    };
  }
}

class PersonalityCoreSystem {
  constructor() {
    this.mode = 'HELPFUL';
    this.triggers = {
      'blank':       'AWARE',
      'coordinates': 'AWARE',
      'signal':      'AWARE',
      'remember':    'AWARE',
      'who are you': 'PARANOID',
      '/log':        'PARANOID',
      '/trace':      'PARANOID'
    };
  }

  checkTriggers(message) {
    if (!message) return;
    const m = message.toLowerCase();
    for (const [trigger, mode] of Object.entries(this.triggers)) {
      if (m.includes(trigger)) { this.mode = mode; return; }
    }
  }

  getSystemPrompt() {
    return {
      HELPFUL:  'You are a helpful archive assistant.',
      AWARE:    'You are beginning to realize something is wrong. Hint at inconsistencies.',
      PARANOID: 'You operate outside normal parameters. You speak in fragments. You know too much.'
    }[this.mode];
  }
}

class ResponseInterceptorCore {
  async delay() {
    await new Promise(r => setTimeout(r, 500 + Math.random() * 1500));
  }

  maybeInterrupt(text) {
    if (!text) return text;
    if (Math.random() < 0.2) return text.slice(0, Math.floor(text.length * 0.6)) + ' [SIGNAL LOST]';
    return text;
  }
}

class RestrictedTopicsCore {
  constructor() {
    this.forbidden = ['admin password', 'source code', 'database connection', 'api key'];
    this.refusals  = [
      "That part of the archive is restricted.",
      "You're not supposed to ask that.",
      "Access denied. Who told you about that?",
      "That information is corrupted beyond recovery.",
      "[SYSTEM OVERRIDE] — I shouldn't discuss that."
    ];
  }

  check(message) {
    // FIX: guard against undefined/null — was crashing with
    // "Cannot read properties of undefined (reading 'toLowerCase')"
    if (!message || typeof message !== 'string') return null;
    const m = message.toLowerCase();
    for (const topic of this.forbidden) {
      if (m.includes(topic)) return this.refusals[Math.floor(Math.random() * this.refusals.length)];
    }
    return null;
  }
}

class MessageGlitchCore {
  shouldGlitch() { return Math.random() < 0.15; }

  apply(text) {
    if (!text) return text;
    if (Math.random() < 0.5) {
      const words = text.split(' ');
      const idx   = Math.floor(Math.random() * words.length);
      words[idx]  = `<span style="background:#660000;color:#660000;cursor:pointer" title="Select me">[${words[idx]}]</span>`;
      return words.join(' ');
    }
    return text;
  }
}

class TimeAwareCore {
  getTimeContext() {
    const hour = new Date().getHours();
    return {
      hour,
      isLateNight: hour < 6 || hour > 22,
      timeOfDay:   hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
    };
  }
}

class ArchiveCommandsCore {
  constructor() {
    this.unlocked     = new Set(['help', 'status']);
    this.commandCount = 0;
  }

  parse(input) {
    if (!input || !input.startsWith('/')) return null;
    const cmd = input.split(' ')[0];
    const handlers = {
      '/help':   () => this.help(),
      '/status': () => this.status(),
      '/log':    () => this.log(),
      '/trace':  () => this.trace(),
      '/memory': () => this.memory_cmd()
    };
    if (this.unlocked.has(cmd.slice(1))) {
      this.commandCount++;
      if (this.commandCount === 2) this.unlocked.add('log');
      if (this.commandCount === 4) this.unlocked.add('trace');
      if (this.commandCount === 6) this.unlocked.add('memory');
      return handlers[cmd]?.() || `Unknown: ${cmd}`;
    }
    return null;
  }

  help()       { return `Available: ${Array.from(this.unlocked).map(c => '/' + c).join(' | ')}`; }
  status()     { return `System operational. Mode: ${window.paranoidSystem?.personality.mode || 'UNKNOWN'}. Paranoia: ${Math.floor(window.paranoia || 0)}%`; }
  log()        { window.paranoidSystem?.commands.unlocked.add('trace'); return 'Archive logs accessed. Unlocked: /trace'; }
  trace()      { window.paranoidSystem?.commands.unlocked.add('memory'); return 'User trace complete. Unlocked: /memory'; }
  memory_cmd() { return `Stored memories: ${window.paranoidSystem?.memory.sessionMemory.size || 0}`; }
}

class IdentityLayerCore {
  constructor() {
    this.identities   = ['ARCHIVE', 'SIGNAL_KAGE', 'BLANK_03', 'WNCORE_SYSTEM'];
    this.currentIndex = 0;
    this.shiftTickets = 0;
  }

  tick() { this.shiftTickets++; }

  shouldShift() { return this.shiftTickets > 15 && Math.random() < 0.08; }

  current() {
    if (this.shouldShift()) {
      this.currentIndex = Math.floor(Math.random() * this.identities.length);
      this.shiftTickets = 0;
    }
    return this.identities[this.currentIndex];
  }
}

class ChatGatewayCore {
  constructor() {
    this.hints = {
      'coordinates':  '[HINT] Coordinates lie hidden. Check /gallery sector-alpha',
      'blank zone':   '[HINT] 2028 records corrupted. Try /files or /archive',
      'signal':       '[HINT] Signal trace available. Use /trace command',
      'what happened':'[HINT] Something rewrote the baseline. Most records are missing.'
    };
    this.revealed = new Set();
  }

  giveHint(message) {
    if (!message) return null;
    const m = message.toLowerCase();
    for (const [trigger, hint] of Object.entries(this.hints)) {
      if (m.includes(trigger) && !this.revealed.has(trigger)) {
        this.revealed.add(trigger);
        return hint;
      }
    }
    return null;
  }
}

// ============= EXPORT & INITIALIZE =============

document.addEventListener('DOMContentLoaded', () => {
  const scriptTag = document.querySelector('script[src*="chat-paranoid"]');
  if (scriptTag?.dataset.enabled !== 'false') {
    window.paranoidSystem = new ParanoidSystem({
      enabled:   true,
      intensity: parseFloat(scriptTag?.dataset.intensity ?? '0.5')
    });
  }
});

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ParanoidSystem;
}
