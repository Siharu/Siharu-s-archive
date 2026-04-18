// lore.js — MERGED: lore-bridge.js + lore-sync.js
// Injects admin lorebook into AI calls + Dynamic lore sync from Supabase

(function() {
  'use strict';

  function getLorebook() {
    try {
      const raw = localStorage.getItem('ai_lorebook');
      if (!raw) return null;
      const sections = JSON.parse(raw);
      if (!Array.isArray(sections) || !sections.length) return null;
      let lore = '=== ADMIN LOREBOOK ===\n\n';
      sections.forEach(s => { lore += `== ${s.key}: ${s.title} ==\n${s.content}\n\n`; });
      return lore + '=== END LOREBOOK ===';
    } catch(e) { return null; }
  }

  function getAssignments() {
    try {
      const raw = localStorage.getItem('ai_assignments');
      if (!raw) return null;
      const assignments = JSON.parse(raw);
      if (!Array.isArray(assignments) || !assignments.length) return null;
      const active = assignments.filter(a => a.active);
      if (!active.length) return null;
      let txt = '=== ACTIVE ASSIGNMENTS ===\n';
      active.forEach(a => { txt += `${a.char} [${a.priority?.toUpperCase()}]: ${a.desc}\n`; });
      return txt;
    } catch(e) { return null; }
  }

  function getWorldState() {
    try {
      const raw = localStorage.getItem('world_state');
      if (!raw) return null;
      const ws = JSON.parse(raw);
      return `WORLD STATE: Day ${ws.day}, ${ws.infection}% infection, ${ws.ghuuls} Ghuuls.${ws.obsedia?' Obsedia rain ACTIVE.':''}${ws.fog?' Fog of Medusa ACTIVE.':''}`;
    } catch(e) { return null; }
  }

  const _originalFetch = window.fetch;
  window.fetch = async function(input, init) {
    const url = typeof input === 'string' ? input : (input?.url) || '';

    const isAI = (url.includes('/api/ai') || url.includes('/api/chat') || url.includes('/api/wncore'))
                 && init?.method === 'POST'
                 && typeof init.body === 'string';

    if (isAI) {
      try {
        const body = JSON.parse(init.body);
        const lore = getLorebook();
        const assignments = getAssignments();
        const worldState = getWorldState();
        if (lore) body._adminLorebook = lore;
        if (assignments) body._assignments = assignments;
        if (worldState) body._worldState = worldState;
        init = { ...init, body: JSON.stringify(body) };
      } catch(e) {
        console.warn('[lore] Could not inject lorebook into request:', e.message);
      }
    }

    return _originalFetch.call(this, input, init);
  };

  console.log('[lore] Lorebook injection enabled');
})();

// ══════════════════════════════════════════════════════════════
// LORE SYNC — Dynamic lore loading from Supabase
// ══════════════════════════════════════════════════════════════

let LORE_DATA = {};

async function loadLoreDynamic() {
  try {
    if (!window.sb) {
      console.warn('[lore] Supabase not ready yet');
      return;
    }

    const { data, error } = await window.sb.from('lore_sections').select('*').order('updated_at', { ascending: false });

    if (error) {
      console.warn('[lore] Error loading lore:', error.message);
      return;
    }

    if (!data || data.length === 0) {
      console.log('[lore] No lore sections in database');
      return;
    }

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

    console.log('[lore] Dynamic lore loaded:', Object.keys(LORE_DATA));
  } catch (e) {
    console.error('[lore] Error:', e.message);
  }
}

function getLoreSection(key) {
  return LORE_DATA[key] || null;
}

function getAllLore() {
  return LORE_DATA;
}

function subscribeToLoreChanges() {
  try {
    if (!window.sb) return;
    // FIX: Supabase v2 removed .on() direct chaining from .from()
    // Must use .channel() + postgres_changes event instead
    window.sb.channel('lore_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lore_sections' }, payload => {
        console.log('[lore] Real-time lore update:', payload);
        loadLoreDynamic();
      })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') console.log('[lore] Realtime lore subscription active');
      });
  } catch (e) {
    console.warn('[lore] Could not subscribe to real-time changes:', e.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadLoreDynamic();
  subscribeToLoreChanges();
});

if (typeof window !== 'undefined') {
  window.addEventListener('supabase-config-ready', loadLoreDynamic);
}
