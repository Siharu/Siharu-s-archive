// ═══════════════════════════════════════════════════════════════
// CONFIG.JS — SECURE VERSION (v4 Obfuscated)
// ⚠️ NO PASSWORDS, KEYS, OR SECRETS IN THIS FILE
// All credentials come from environment variables (Vercel/backend)
// ═══════════════════════════════════════════════════════════════

window.CONFIG = {
  supabase: {
    url: window.location.protocol === 'https:' ? (window.__env?.SUPABASE_URL || '') : '',
    key: window.location.protocol === 'https:' ? (window.__env?.SUPABASE_ANON_KEY || '') : ''
  },

  admin: {
    sessionTimeout: 1800000, // 30 minutes
    requireHttpsOnly: true,
    bcryptRounds: 12
  },

  api: {
    authEndpoint: '/api/auth',
    chatEndpoint: '/api/chat',
    groqEndpoint: '/api/chat-groq'
  }
};

// Load env from backend for browser (safe public values only)
fetch('/api/public-config').then(r => r.json()).then(cfg => {
  if (cfg.supabase) {
    window.CONFIG.supabase = cfg.supabase;
    window.SB_URL = cfg.supabase.url;
    window.SB_KEY = cfg.supabase.key;
    window.SUPABASE_URL = cfg.supabase.url;
    window.SUPABASE_ANON = cfg.supabase.key;
  }
}).catch(e => console.warn('Config load failed:', e));

// Fallback aliases
window.SB_URL = window.CONFIG.supabase.url;
window.SB_KEY = window.CONFIG.supabase.key;
window.SUPABASE_URL = window.CONFIG.supabase.url;
window.SUPABASE_ANON = window.CONFIG.supabase.key;

// Security check
if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
  console.warn('⚠️ WARNING: Production domain must use HTTPS');
}
