// config.js — SECURE VERSION (v5 — never hangs)
// Loads Supabase credentials from backend with hard timeout fallback

window.CONFIG = {
  supabase: { url: '', key: '' },
  api: { aiEndpoint: '/api/ai' }
};

(function loadConfig() {
  const TIMEOUT_MS = 5000; // 5s hard timeout — pages never hang

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
    console.warn('[config] Timed out — firing config-failed');
    window.dispatchEvent(new CustomEvent('supabase-config-failed'));
  }, TIMEOUT_MS);

  fetch('/api/public-config', { signal: controller.signal })
    .then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(cfg => {
      clearTimeout(timer);
      if (cfg && cfg.supabase && cfg.supabase.url) {
        window.CONFIG.supabase = cfg.supabase;
        window.SB_URL          = cfg.supabase.url;
        window.SB_KEY          = cfg.supabase.key;
        window.SUPABASE_URL    = cfg.supabase.url;
        window.SUPABASE_ANON   = cfg.supabase.key;
        // Create sb client immediately
        if (window.supabase && !window.sb) {
          window.sb = window.supabase.createClient(cfg.supabase.url, cfg.supabase.key);
        }
        window.dispatchEvent(new CustomEvent('supabase-config-ready'));
      } else {
        console.warn('[config] Empty supabase block');
        window.dispatchEvent(new CustomEvent('supabase-config-failed'));
      }
    })
    .catch(e => {
      clearTimeout(timer);
      if (e.name !== 'AbortError') console.warn('[config] Load failed:', e.message);
      window.dispatchEvent(new CustomEvent('supabase-config-failed'));
    });
})();

// Safety: if neither event fires in 7s, fire failed
setTimeout(() => {
  if (!window.SUPABASE_URL) {
    window.dispatchEvent(new CustomEvent('supabase-config-failed'));
  }
}, 7000);
