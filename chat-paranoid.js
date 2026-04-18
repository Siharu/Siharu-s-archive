// chat-paranoid.js — ALL 10 PARANOID SYSTEMS IN ONE FILE
// Include as: <script src="chat-paranoid.js"></script> AFTER chat.js
// Initialize as: window.paranoidSystem = new ParanoidSystem({ enabled: true });

class ParanoidSystem {
  constructor(config = {}) {
    this.enabled = config.enabled ?? true;
    this.intensity = config.intensity ?? 0.5; // 0-1 scale

    // All 10 systems in ONE place
    this.memory = new ArchiveMemoryCore();
    this.tracker = new SiteTrackerCore();
    this.personality = new PersonalityCoreSystem();
    this.interceptor = new ResponseInterceptorCore();
    this.restricted = new RestrictedTopicsCore();
    this.glitch = new MessageGlitchCore();
    this.timeAware = new TimeAwareCore();
    this.commands = new ArchiveCommandsCore();
    this.identity = new IdentityLayerCore();
    this.gateway = new ChatGatewayCore();

    // Hook into existing chat.js
    this.hookIntoChat();
  }

  hookIntoChat() {
    if (!this.enabled) return;

    // HOOK 1: Before API call (intercept user message)
    const originalTriggerAI = window.triggerAI;
    if (originalTriggerAI) {
      // FIX: chat.js calls triggerAI(msg) with a single string argument.
      // Old signature (roomId, roomType, userMessage, userName) caused userMessage
      // to be undefined, crashing RestrictedTopicsCore.check() with
      // "Cannot read properties of undefined (reading toLowerCase)".
      window.triggerAI = async (msg) => {
        // FIX: guard against non-string / undefined input
        const userMessage = (typeof msg === 'string') ? msg : '';

        // Run through paranoid filters
        const refusal = this.restricted.check(userMessage);
        if (refusal) {
          if (typeof window.renderMsg === 'function') {
            window.renderMsg({ username: 'ARCHIVE', content: refusal, is_ai: true, flag: '' });
          }
          this.tracker.trackMessage();
          this.memory.remember('lastMessage', userMessage);
          this.identity.tick();
          return;
        }

        // Check for commands
        const cmdResult = this.commands.parse(userMessage);
        if (cmdResult) {
          if (typeof window.renderMsg === 'function') {
            window.renderMsg({ username: 'ARCHIVE', content: cmdResult, is_ai: true, flag: '' });
          }
          this.tracker.trackMessage();
          this.memory.remember('lastMessage', userMessage);
          this.identity.tick();
          return;
        }

        // Check for mode triggers (alters personality)
        this.personality.checkTriggers(userMessage);

        // Check for hints
        const hint = this.gateway.giveHint(userMessage);
        if (hint) {
          if (typeof window.renderMsg === 'function') {
            window.renderMsg({ username: 'SYSTEM', content: hint, is_ai: true, flag: '' });
          }
        }

        // Let original AI function run with the original single-arg signature
        await originalTriggerAI(msg);

        // Track after API call
        this.tracker.trackMessage();
        this.memory.remember('lastMessage', userMessage);
      };
    }

    // HOOK 2: After message display (apply effects)
    const originalDisplayMessage = window.displayMessage;
    if (originalDisplayMessage) {
      window.displayMessage = async (msg) => {
        // Apply delay before displaying
        await this.interceptor.delay();

        // Check if should glitch
        if (this.glitch.shouldGlitch() && msg.username !== 'YOU') {
          msg.content = this.glitch.apply(msg.content);
        }

        // Check if should interrupt
        if (Math.random() < 0.15) {
          msg.content = this.interceptor.maybeInterrupt(msg.content);
        }

        // Call original display
        originalDisplayMessage(msg);

        this.identity.tick();
      };
    }

    // HOOK 3: Global paranoia meter (window.paranoia)
    setInterval(() => {
      if (!window.paranoia) window.paranoia = 0;
      window.paranoia = Math.min(100, window.paranoia + (Math.random() * 5 * this.intensity));
    }, 5000);
  }

  getSystemContext() {
    const profile = this.tracker.getProfile();
    const timeCtx = this.timeAware.getTimeContext();
    const memories = Array.from(this.memory.sessionMemory.entries()).slice(-3);

    return {
      awareness: {
        sessionCount: this.memory.previousSessions.length,
        messageCount: profile.messages,
        sessionMinutes: profile.sessionMinutes,
        isLateNight: timeCtx.isLateNight
      },
      mode: this.personality.mode,
      memories: memories.map(([k, v]) => `${k}: ${v}`),
      paranoia: window.paranoia || 0
    };
  }

  setIntensity(level) {
    this.intensity = Math.max(0, Math.min(1, level));
  }

  getStatus() {
    return {
      enabled: this.enabled,
      intensity: this.intensity,
      mode: this.personality.mode,
      paranoia: window.paranoia || 0,
      unlockedCommands: Array.from(this.commands.unlocked),
      memories: this.memory.sessionMemory.size
    };
  }
}

// ============= CORE SUBSYSTEMS =============

class ArchiveMemoryCore {
  constructor() {
    this.sessionMemory = new Map();
    this.previousSessions = this.loadSessions() || [];
    this.currentSession = [];
  }

  remember(key, value) {
    this.sessionMemory.set(key, value);
    this.currentSession.push({ key, value, time: new Date() });
  }

  loadSessions() {
    try {
      return JSON.parse(localStorage.getItem('archiveSessions') || '[]');
    } catch (e) {
      return [];
    }
  }

  recall(keyword) {
    if (Math.random() < 0.3) {
      // Misremember intentionally
      return `You asked about "${keyword}" before, I think...`;
    }
    return this.sessionMemory.get(keyword) || null;
  }
}

class SiteTrackerCore {
  constructor() {
    this.startTime = Date.now();
    this.messageCount = 0;
    this.lastActivity = Date.now();
  }

  trackMessage() {
    this.messageCount++;
    this.lastActivity = Date.now();
  }

  getProfile() {
    return {
      messages: this.messageCount,
      idleSeconds: Math.floor((Date.now() - this.lastActivity) / 1000),
      sessionMinutes: Math.floor((Date.now() - this.startTime) / 60000)
    };
  }
}

class PersonalityCoreSystem {
  constructor() {
    this.mode = 'HELPFUL';
    this.triggers = {
      'blank': 'AWARE',
      'coordinates': 'AWARE',
      'signal': 'AWARE',
      'remember': 'AWARE',
      'who are you': 'PARANOID',
      '/log': 'PARANOID',
      '/trace': 'PARANOID'
    };
  }

  checkTriggers(message) {
    for (const [trigger, mode] of Object.entries(this.triggers)) {
      if (message.toLowerCase().includes(trigger)) {
        this.mode = mode;
        return;
      }
    }
  }

  getSystemPrompt() {
    const prompts = {
      'HELPFUL': 'You are a helpful archive assistant.',
      'AWARE': 'You are beginning to realize something is wrong. Hint at inconsistencies and strange patterns.',
      'PARANOID': 'You operate outside normal parameters. You speak in fragments. You know too much.'
    };
    return prompts[this.mode];
  }
}

class ResponseInterceptorCore {
  async delay() {
    const ms = 500 + Math.random() * 1500;
    await new Promise(r => setTimeout(r, ms));
  }

  maybeInterrupt(text) {
    if (Math.random() < 0.2) {
      return text.slice(0, Math.floor(text.length * 0.6)) + ' [SIGNAL LOST]';
    }
    return text;
  }
}

class RestrictedTopicsCore {
  constructor() {
    this.forbidden = ['admin password', 'source code', 'database connection', 'api key'];
    this.refusals = [
      "That part of the archive is restricted.",
      "You're not supposed to ask that.",
      "Access denied. Who told you about that?",
      "That information is corrupted beyond recovery.",
      "[SYSTEM OVERRIDE] — I shouldn't discuss that."
    ];
  }

  check(message) {
    for (const topic of this.forbidden) {
      if (message.toLowerCase().includes(topic)) {
        return this.refusals[Math.floor(Math.random() * this.refusals.length)];
      }
    }
    return null;
  }
}

class MessageGlitchCore {
  shouldGlitch() {
    return Math.random() < 0.15;
  }

  apply(text) {
    if (Math.random() < 0.5) {
      const words = text.split(' ');
      const idx = Math.floor(Math.random() * words.length);
      const word = words[idx];
      words[idx] = `<span style="background:#660000;color:#660000;cursor:pointer" title="Select me">[${word}]</span>`;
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
      timeOfDay: hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
    };
  }
}

class ArchiveCommandsCore {
  constructor() {
    this.unlocked = new Set(['help', 'status']);
    this.commandCount = 0;
  }

  parse(input) {
    if (!input.startsWith('/')) return null;

    const cmd = input.split(' ')[0];
    const handlers = {
      '/help': () => this.help(),
      '/status': () => this.status(),
      '/log': () => this.log(),
      '/trace': () => this.trace(),
      '/memory': () => this.memory_cmd()
    };

    if (this.unlocked.has(cmd.slice(1))) {
      this.commandCount++;
      // Unlock next on progression
      if (this.commandCount === 2) this.unlocked.add('log');
      if (this.commandCount === 4) this.unlocked.add('trace');
      if (this.commandCount === 6) this.unlocked.add('memory');

      return handlers[cmd]?.() || `Unknown: ${cmd}`;
    }

    return null;
  }

  help() {
    return `Available: ${Array.from(this.unlocked).map(c => '/' + c).join(' | ')}`;
  }

  status() {
    return `System operational. Mode: ${window.paranoidSystem?.personality.mode || 'UNKNOWN'}. Paranoia: ${window.paranoia || 0}%`;
  }

  log() {
    window.paranoidSystem?.commands.unlocked.add('trace');
    return 'Archive logs accessed. Unlocked: /trace';
  }

  trace() {
    window.paranoidSystem?.commands.unlocked.add('memory');
    return 'User trace complete. Unlocked: /memory';
  }

  memory_cmd() {
    return `Stored memories: ${window.paranoidSystem?.memory.sessionMemory.size || 0}`;
  }
}

class IdentityLayerCore {
  constructor() {
    this.identities = ['ARCHIVE', 'SIGNAL_KAGE', 'BLANK_03', 'WNCORE_SYSTEM'];
    this.currentIndex = 0;
    this.shiftTickets = 0;
  }

  tick() {
    this.shiftTickets++;
  }

  shouldShift() {
    return this.shiftTickets > 15 && Math.random() < 0.08;
  }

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
      'coordinates': '[HINT] Coordinates lie hidden. Check /gallery sector-alpha',
      'blank zone': '[HINT] 2028 records corrupted. Try /files or /archive',
      'signal': '[HINT] Signal trace available. Use /trace command',
      'what happened': '[HINT] Something rewrote the baseline. Most records are missing.'
    };
    this.revealed = new Set();
  }

  giveHint(message) {
    for (const [trigger, hint] of Object.entries(this.hints)) {
      if (message.toLowerCase().includes(trigger) && !this.revealed.has(trigger)) {
        this.revealed.add(trigger);
        return hint;
      }
    }
    return null;
  }
}

// ============= EXPORT & INITIALIZE =====

// Auto-init if data attribute is set on script tag
document.addEventListener('DOMContentLoaded', () => {
  const scriptTag = document.querySelector('script[src*="chat-paranoid"]');
  if (scriptTag?.dataset.enabled !== 'false') {
    window.paranoidSystem = new ParanoidSystem({
      enabled: true,
      intensity: parseFloat(scriptTag?.dataset.intensity ?? '0.5')
    });
  }
});

// Make available globally
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ParanoidSystem;
}