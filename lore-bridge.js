// lore-bridge.js — Injects admin lorebook & assignments into AI calls
// Works with unified /api/ai endpoint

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

    // Inject into unified AI endpoint and any legacy chat endpoints
    const isAI = url.includes('/api/ai') || url.includes('/api/chat') || url.includes('/api/wncore');
    if (isAI && init?.method === 'POST') {
      try {
        let body = JSON.parse(init.body || '{}');
        const lore = getLorebook();
        const assignments = getAssignments();
        const worldState = getWorldState();
        if (lore) body._adminLorebook = lore;
        if (assignments) body._assignments = assignments;
        if (worldState) body._worldState = worldState;
        init = { ...init, body: JSON.stringify(body) };
      } catch(e) {
        console.warn('[lore-bridge] body parse failed, leaving unchanged:', e.message);
        // init is unchanged — original request still goes through
      }
    }

    return _originalFetch.call(this, input, init);
  };

  console.log('[lore-bridge] Active — lorebook injection enabled');
})();
