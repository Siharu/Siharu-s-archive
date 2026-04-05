// lore-bridge.js — Injects admin lorebook & assignments into all AI API calls
// Intercepts fetch calls to /api/chat, /api/chat-groq to add lorebook context

(function() {
  'use strict';

  function getLorebook() {
    try {
      const raw = localStorage.getItem('ai_lorebook');
      if (!raw) return null;
      const sections = JSON.parse(raw);
      if (!Array.isArray(sections) || !sections.length) return null;
      let lore = '=== ADMIN LOREBOOK — READ AND ACT ON THIS ===\n\n';
      sections.forEach(s => {
        lore += `== ${s.key}: ${s.title} ==\n${s.content}\n\n`;
      });
      lore += '=== END LOREBOOK ===';
      return lore;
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
      let txt = '=== ACTIVE CHARACTER ASSIGNMENTS ===\n';
      active.forEach(a => {
        txt += `${a.char} [${a.priority.toUpperCase()} PRIORITY]: ${a.desc}\n`;
      });
      return txt;
    } catch(e) { return null; }
  }

  function getWorldState() {
    try {
      const raw = localStorage.getItem('world_state');
      if (!raw) return null;
      const ws = JSON.parse(raw);
      return `WORLD STATE: Day ${ws.day}, ${ws.infection}% infection, ${ws.ghuuls} Ghuuls tracked.${ws.obsedia?' Obsedia rain active.':''}${ws.fog?' Fog of Medusa active.':''}${ws.migration?' Great Migration active.':''}${ws.chilling?' Global Chilling active.':''}`;
    } catch(e) { return null; }
  }

  function getBehaviors() {
    try {
      const raw = localStorage.getItem('ai_behaviors');
      if (!raw) return null;
      const b = JSON.parse(raw);
      return {
        maxTokens: b.maxLen || 150,
        temperature: b.temp || 0.93,
        globalInstructions: b.global || '',
      };
    } catch(e) { return null; }
  }

  // Intercept fetch to inject lorebook
  const _originalFetch = window.fetch;
  window.fetch = async function(input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';

    // Only inject into AI chat endpoints
    if ((url.includes('/api/chat') || url.includes('/api/wncore')) && init && init.method === 'POST') {
      try {
        let body = JSON.parse(init.body || '{}');

        const lore = getLorebook();
        const assignments = getAssignments();
        const worldState = getWorldState();
        const behaviors = getBehaviors();

        if (lore) body._adminLorebook = lore;
        if (assignments) body._assignments = assignments;
        if (worldState) body._worldState = worldState;
        if (behaviors && behaviors.globalInstructions) body._globalInstructions = behaviors.globalInstructions;
        if (behaviors && behaviors.maxTokens) body._maxTokens = behaviors.maxTokens;

        init = {
          ...init,
          body: JSON.stringify(body)
        };
      } catch(e) {
        // Parse failed — leave original request untouched
        console.warn('lore-bridge: could not inject into request:', e);
      }
    }

    return _originalFetch.call(this, input, init);
  };

  console.log('[lore-bridge] Active — lorebook will be injected into AI API calls');
})();
