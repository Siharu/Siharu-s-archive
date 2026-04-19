// config.js — SECURE VERSION (v6 — fixes Supabase key name mismatch)
// Loads Supabase credentials from backend with hard timeout fallback

window.CONFIG = {
  supabase: { url: '', key: '' },
  api: { aiEndpoint: '/api/ai' }
};

(function loadConfig() {
  const TIMEOUT_MS = 5000;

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
        const url  = cfg.supabase.url;
        const anon = cfg.supabase.key || cfg.supabase.anon || '';

        window.CONFIG.supabase = { url, key: anon };

        // Set ALL the name variants chat.js + other scripts check for
        window.SB_URL        = url;
        window.SB_KEY        = anon;
        window.SUPABASE_URL  = url;
        window.SUPABASE_ANON = anon;           // what chat.js uses
        window.SUPABASE_ANON_KEY = anon;       // what api/ai.js uses

        // Create sb client once — guard with window.sb so re-imports of config.js
        // (e.g. from different pages loading it twice, or HMR in dev) can't spawn
        // multiple GoTrueClient instances which pollute localStorage and trigger
        // the "Multiple GoTrueClient instances detected" console warning.
        if (window.supabase && !window.sb) {
          window.sb = window.supabase.createClient(url, anon, {
            // Disable session persistence for pages that never use auth (most ARG pages).
            // This also prevents GoTrueClient from registering its storage listener on
            // every import and avoids the duplicate-listener warning.
            auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
          });
        }

        window.dispatchEvent(new CustomEvent('supabase-config-ready'));
      } else {
        console.warn('[config] Empty supabase block from /api/public-config');
        window.dispatchEvent(new CustomEvent('supabase-config-failed'));
      }
    })
    .catch(e => {
      clearTimeout(timer);
      if (e.name !== 'AbortError') console.warn('[config] Load failed:', e.message);
      window.dispatchEvent(new CustomEvent('supabase-config-failed'));
    });
})();

// Safety fallback — if neither event fires in 7s fire failed
setTimeout(() => {
  if (!window.SUPABASE_URL) {
    window.dispatchEvent(new CustomEvent('supabase-config-failed'));
  }
}, 7000);

// ══════════════════════════════════════════════════════════════
// MERGED FROM page-loader-fix.js
// ══════════════════════════════════════════════════════════════

// Remove any lingering boot overlay after 3.5s max
window.addEventListener('DOMContentLoaded', () => {
  const boot = document.getElementById('boot');
  if (boot) {
    setTimeout(() => {
      boot.style.opacity = '0';
      setTimeout(() => { boot.style.display = 'none'; }, 500);
    }, 3500);
  }
});

// If supabase-config-ready never fires in 4s, fire failed so scripts unblock
let configFired = false;
window.addEventListener('supabase-config-ready',  () => configFired = true, { once: true });
window.addEventListener('supabase-config-failed', () => configFired = true, { once: true });

setTimeout(() => {
  if (!configFired) {
    console.warn('[config] Config timeout — forcing supabase-config-failed');
    window.dispatchEvent(new CustomEvent('supabase-config-failed'));
  }
}, 4000);

// Ensure window.sb is never undefined — fallback to null so checks work
if (typeof window.sb === 'undefined') window.sb = null;
