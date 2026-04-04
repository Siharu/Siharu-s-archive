// ═══════════════════════════════════════════════════════════════
// CONFIG.JS — SECURE VERSION (v4 Obfuscated)
// ⚠️ NO PASSWORDS, KEYS, OR SECRETS IN THIS FILE
// All credentials come from environment variables (Vercel/backend)
// ═══════════════════════════════════════════════════════════════

window.CONFIG = {
  supabase: { url: '', key: '' },
  admin: {
    sessionTimeout: 1800000,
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
fetch('/api/public-config')
  .then(r => r.json())
  .then(cfg => {
    if (cfg && cfg.supabase && cfg.supabase.url) {
      window.CONFIG.supabase = cfg.supabase;
      window.SB_URL          = cfg.supabase.url;
      window.SB_KEY          = cfg.supabase.key;
      window.SUPABASE_URL    = cfg.supabase.url;
      window.SUPABASE_ANON   = cfg.supabase.key;

      // ✅ Fire event so chat.js and other scripts know config is ready
      window.dispatchEvent(new CustomEvent('supabase-config-ready'));
    } else {
      console.warn('public-config returned empty supabase block');
      window.dispatchEvent(new CustomEvent('supabase-config-failed'));
    }
  })
  .catch(e => {
    console.warn('Config load failed:', e);
    window.dispatchEvent(new CustomEvent('supabase-config-failed'));
  });

// Security check
if (
  window.location.protocol !== 'https:' &&
  window.location.hostname !== 'localhost'
) {
  console.warn('⚠️ WARNING: Production domain must use HTTPS');
}
