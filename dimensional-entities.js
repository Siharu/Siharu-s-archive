// dimensional-entities.js — Uses unified /api/ai?action=entity

const ENTITY_ROSTER = [
  { id:'ent-lars', name:'Lars_09', role:'WNCORE Operator', location:'Stockholm, Sweden — Node 09', status:'monitoring 88.7, signal partially jammed' },
  { id:'ent-suhana', name:'Suhana.28', role:'Dhaka Survivor', location:'Dhaka, Bangladesh', status:'hiding, third consecutive Obsedia rain' },
  { id:'ent-yuki', name:'Yuki.12', role:'Shiro Oni Tracker', location:'Tokyo, Japan — abandoned subway', status:'tracking vibration signatures, three Shiro Oni nearby' },
  { id:'ent-finn', name:'Finn_22', role:'March 31st Witness', location:'Dublin, Ireland — rooftop', status:'watching the sky, always watching' },
  { id:'ent-signal-kage', name:'SIGNAL_KAGE', role:'Unknown Entity', location:'88.7 FM — origin unknown', status:'transmitting' },
];

const ENTITIES = {
  cache: ENTITY_ROSTER,
  currentEntity: null,
  conversationHistory: [],
  maxHistory: 8,
};

function initEntities() {
  selectRandomEntity();
}

function selectRandomEntity() {
  ENTITIES.currentEntity = ENTITY_ROSTER[Math.floor(Math.random() * ENTITY_ROSTER.length)];
  ENTITIES.conversationHistory = [];

  const banner = document.getElementById('entity-connect-banner');
  if (banner) {
    banner.innerHTML = `✓ CONNECTED TO: <strong>${ENTITIES.currentEntity.name}</strong> (${ENTITIES.currentEntity.role}) — ${ENTITIES.currentEntity.location}`;
    banner.style.color = '#00cc44';
    banner.style.borderColor = '#00cc44';
  }
  const statusEl = document.getElementById('entity-status');
  if (statusEl) statusEl.textContent = `Talking to: ${ENTITIES.currentEntity.name} — ${ENTITIES.currentEntity.status}`;
}

async function chatWithEntity(userMessage) {
  const entity = ENTITIES.currentEntity;
  if (!entity || !userMessage?.trim()) return { error: 'No connection.', from: 'SYSTEM' };

  if (ENTITIES.conversationHistory.filter(m => m.role === 'user').length >= 15) {
    return { text: `[SIGNAL DEGRADING] ${entity.name}: "...connection breaking up..."`, from: entity.name, degraded: true };
  }

  try {
    const res = await fetch('/api/ai?action=entity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entityId: entity.id,
        entityName: entity.name,
        userMessage,
        history: ENTITIES.conversationHistory.slice(-6),
      })
    });

    if (!res.ok) throw new Error('API ' + res.status);
    const data = await res.json();
    const reply = data.reply;

    if (!reply || reply === '[STATIC]') return { text: '[STATIC]', from: entity.name, static: true };

    ENTITIES.conversationHistory.push({ role: 'user', content: userMessage });
    ENTITIES.conversationHistory.push({ role: 'assistant', content: reply });
    if (ENTITIES.conversationHistory.length > ENTITIES.maxHistory * 2) {
      ENTITIES.conversationHistory = ENTITIES.conversationHistory.slice(-ENTITIES.maxHistory * 2);
    }

    return { text: reply, from: entity.name, entityId: entity.id };
  } catch (e) {
    console.error('[entity]', e);
    // Fallback for SIGNAL_KAGE
    if (entity.name === 'SIGNAL_KAGE') {
      const fallbacks = ['0.315126', '88.7', 'nine.', 'march 31st was not an accident.', 'the blank zone.'];
      return { text: fallbacks[Math.floor(Math.random() * fallbacks.length)], from: entity.name };
    }
    return { error: e.message, from: entity.name };
  }
}

function openEntityChat() {
  const modal = document.getElementById('entity-modal');
  if (!modal) return;
  modal.classList.add('open');
  const chatArea = document.getElementById('entity-chat-area');
  if (chatArea) {
    chatArea.innerHTML = `<div style="font-size:.38rem;color:#ffaa66;text-align:center;padding:20px;letter-spacing:1px;">
      📡 CONNECTED TO: ${ENTITIES.currentEntity?.name || 'UNKNOWN'}<br>
      <span style="color:#664422;font-size:.32rem;">${ENTITIES.currentEntity?.location || ''}</span>
    </div>`;
  }
  const banner = document.getElementById('entity-connect-banner');
  if (banner && ENTITIES.currentEntity) {
    banner.innerHTML = `✓ ${ENTITIES.currentEntity.name} — ${ENTITIES.currentEntity.role}`;
    banner.style.color = '#00cc44';
    banner.style.borderColor = '#00cc44';
  }
  setTimeout(() => document.getElementById('entity-msg-input')?.focus(), 100);
}

function closeEntityModal() {
  const modal = document.getElementById('entity-modal');
  if (modal) modal.classList.remove('open');
}

function switchEntityRandom() {
  selectRandomEntity();
  const chatArea = document.getElementById('entity-chat-area');
  if (chatArea) chatArea.innerHTML = `<div style="font-size:.38rem;color:#ffaa66;text-align:center;padding:20px;">📡 Switched to: <strong>${ENTITIES.currentEntity?.name}</strong></div>`;
}

function listEntities() { return ENTITIES.cache.map(e => ({ id: e.id, name: e.name, role: e.role })); }
function switchEntity(entityId) {
  const entity = ENTITIES.cache.find(e => e.id === entityId);
  if (entity) { ENTITIES.currentEntity = entity; ENTITIES.conversationHistory = []; }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEntities);
} else {
  initEntities();
}
