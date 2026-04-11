// page-loader-fix.js — Universal page loading fix v1
// Prevents any page from hanging if Supabase config is slow or fails
// Include this BEFORE config.js on any page

(function() {
  'use strict';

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
      console.warn('[page-loader-fix] Config timeout — forcing supabase-config-failed');
      window.dispatchEvent(new CustomEvent('supabase-config-failed'));
    }
  }, 4000);

  // Ensure window.sb is never undefined — fallback to null so checks work
  if (typeof window.sb === 'undefined') window.sb = null;

  // If supabase JS loaded and we have creds, create sb immediately
  window.addEventListener('supabase-config-ready', () => {
    if (!window.sb && window.SUPABASE_URL && window.SUPABASE_ANON && window.supabase) {
      try {
        window.sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON);
      } catch(e) { console.warn('[page-loader-fix] Could not create sb client:', e); }
    }
  });
})();
