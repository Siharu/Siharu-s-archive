// ══════════════════════════════════════════════════════════════
// WORLD STATE SYNC — Single Source of Truth from Supabase
// ══════════════════════════════════════════════════════════════
// All global world state (Day, Infection %, Ghuuls, Weather) 
// is fetched from world_state table and automatically synced to UI

let WORLD_STATE = {
  day: 180,
  infection: 64,
  ghuuls: 173,
  immune: 8.28,
  obsedia: false,
  fog: false,
  migration: false,
  chilling: false,
};

/**
 * Fetch world_state from Supabase and cache it
 */
async function syncWorldState() {
  try {
    // Wait for Supabase to be ready
    if (!window.supabase) {
      console.warn('[WorldStateSync] Supabase not loaded yet, waiting...');
      await new Promise(resolve => {
        const check = setInterval(() => {
          if (window.supabase) {
            clearInterval(check);
            resolve();
          }
        }, 100);
        setTimeout(() => { clearInterval(check); resolve(); }, 5000);
      });
    }

    // Get Supabase config
    const url = window.SUPABASE_URL || window.SB_URL;
    const key = window.SUPABASE_ANON || window.SB_KEY;
    if (!url || !key) {
      console.warn('[WorldStateSync] Supabase config not available');
      return;
    }

    // Create client and fetch
    const sb = window.supabase.createClient(url, key);
    const { data, error } = await sb.from('world_state').select('*').limit(1).single();

    if (error) {
      console.warn('[WorldStateSync] Error fetching world_state:', error.message);
      return;
    }

    if (!data) {
      console.warn('[WorldStateSync] No world_state row found');
      return;
    }

    // Update global cache
    WORLD_STATE = {
      day: data.day || 180,
      infection: data.infection || 64,
      ghuuls: data.ghuuls || 173,
      immune: data.immune || 8.28,
      obsedia: data.obsedia || false,
      fog: data.fog || false,
      migration: data.migration || false,
      chilling: data.chilling || false,
    };

    // Inject values into DOM
    updateUIFromWorldState();
    console.log('[WorldStateSync] State synced:', WORLD_STATE);
  } catch (e) {
    console.error('[WorldStateSync] Error:', e.message);
  }
}

/**
 * Update all DOM elements with data-binding classes
 */
function updateUIFromWorldState() {
  // Day binding
  document.querySelectorAll('.ds-day, [data-world-day]').forEach(el => {
    el.textContent = WORLD_STATE.day;
  });

  // Infection % binding
  document.querySelectorAll('.ds-inf, [data-world-infection]').forEach(el => {
    el.textContent = WORLD_STATE.infection + '%';
  });

  // Ghuul count binding
  document.querySelectorAll('.ds-ghuul, [data-world-ghuuls]').forEach(el => {
    el.textContent = WORLD_STATE.ghuuls;
  });

  // Immune rate binding
  document.querySelectorAll('.ds-immune, [data-world-immune]').forEach(el => {
    el.textContent = WORLD_STATE.immune.toFixed(2) + '%';
  });

  // Weather/Fog status binding
  document.querySelectorAll('[data-world-fog]').forEach(el => {
    el.textContent = WORLD_STATE.fog ? 'ACTIVE' : 'INACTIVE';
    el.classList.toggle('status-active', WORLD_STATE.fog);
  });

  document.querySelectorAll('[data-world-obsedia]').forEach(el => {
    el.textContent = WORLD_STATE.obsedia ? 'ACTIVE' : 'INACTIVE';
    el.classList.toggle('status-active', WORLD_STATE.obsedia);
  });

  document.querySelectorAll('[data-world-migration]').forEach(el => {
    el.textContent = WORLD_STATE.migration ? 'ACTIVE' : 'INACTIVE';
    el.classList.toggle('status-active', WORLD_STATE.migration);
  });

  document.querySelectorAll('[data-world-chilling]').forEach(el => {
    el.textContent = WORLD_STATE.chilling ? 'ACTIVE' : 'INACTIVE';
    el.classList.toggle('status-active', WORLD_STATE.chilling);
  });
}

/**
 * Subscribe to real-time changes from Supabase
 */
function subscribeToWorldStateChanges() {
  try {
    const url = window.SUPABASE_URL || window.SB_URL;
    const key = window.SUPABASE_ANON || window.SB_KEY;
    if (!url || !key) return;

    const sb = window.supabase.createClient(url, key);
    sb.from('world_state')
      .on('*', payload => {
        console.log('[WorldStateSync] Real-time update received:', payload);
        // Refetch to ensure we have latest data
        syncWorldState();
      })
      .subscribe();
  } catch (e) {
    console.warn('[WorldStateSync] Could not subscribe to real-time changes:', e.message);
  }
}

// Auto-sync on page load
document.addEventListener('DOMContentLoaded', () => {
  syncWorldState();
  subscribeToWorldStateChanges();
});

// Also sync when Supabase config is ready
if (typeof window !== 'undefined') {
  window.addEventListener('supabase-config-ready', syncWorldState);
}
