// ══════════════════════════════════════════════════════════════
// LORE SYNC — Dynamic lore loading from Supabase
// ══════════════════════════════════════════════════════════════

let LORE_DATA = {};

/**
 * Load lore sections from Supabase lore_sections table
 */
async function loadLoreDynamic() {
  try {
    if (!window.supabase) {
      console.warn('[LoreSync] Supabase not loaded yet');
      return;
    }

    const url = window.SUPABASE_URL || window.SB_URL;
    const key = window.SUPABASE_ANON || window.SB_KEY;
    if (!url || !key) {
      console.warn('[LoreSync] Supabase config not available');
      return;
    }

    const sb = window.supabase.createClient(url, key);
    const { data, error } = await sb.from('lore_sections').select('*').order('updated_at', { ascending: false });

    if (error) {
      console.warn('[LoreSync] Error loading lore:', error.message);
      return;
    }

    if (!data || data.length === 0) {
      console.log('[LoreSync] No lore sections in database');
      return;
    }

    // Cache lore data
    LORE_DATA = {};
    data.forEach(section => {
      LORE_DATA[section.key] = {
        id: section.id,
        key: section.key,
        title: section.title,
        content: section.content,
        updated: new Date(section.updated_at).getTime()
      };
    });

    console.log('[LoreSync] Lore loaded:', Object.keys(LORE_DATA));
  } catch (e) {
    console.error('[LoreSync] Error:', e.message);
  }
}

/**
 * Get lore section by key
 */
function getLoreSection(key) {
  return LORE_DATA[key] || null;
}

/**
 * Get all lore sections
 */
function getAllLore() {
  return LORE_DATA;
}

/**
 * Subscribe to real-time lore changes
 */
function subscribeToLoreChanges() {
  try {
    const url = window.SUPABASE_URL || window.SB_URL;
    const key = window.SUPABASE_ANON || window.SB_KEY;
    if (!url || !key) return;

    const sb = window.supabase.createClient(url, key);
    sb.from('lore_sections')
      .on('*', payload => {
        console.log('[LoreSync] Real-time lore update:', payload);
        loadLoreDynamic();
      })
      .subscribe();
  } catch (e) {
    console.warn('[LoreSync] Could not subscribe to real-time changes:', e.message);
  }
}

// Load lore on page load
document.addEventListener('DOMContentLoaded', () => {
  loadLoreDynamic();
  subscribeToLoreChanges();
});

// Also load when Supabase config is ready
if (typeof window !== 'undefined') {
  window.addEventListener('supabase-config-ready', loadLoreDynamic);
}
