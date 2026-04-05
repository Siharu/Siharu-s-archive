/**
 * ADMIN PANEL FOR DIMENSIONAL ENTITIES
 * Allows admins to manage, edit, and create survivor personas
 */

let ADMIN_ENTITIES_UI = {
  currentEditId: null,
  all_entities: []
};

/**
 * Open admin entity management panel
 */
function openEntityAdmin() {
  if (!isAdmin) return;
  const modal = document.createElement('div');
  modal.id = 'entity-admin-modal';
  modal.className = 'modal open';
  modal.innerHTML = `
    <div class="login-shell" style="width:min(700px,96vw); max-height:90vh; overflow-y:auto;">
      <div class="lsh-title">⚡ ENTITY CONTROL PANEL</div>
      
      <div style="margin-bottom:14px;">
        <button class="btn-red" onclick="adminEntityTab('list')" style="flex:1; margin-right:10px;">📋 LIST</button>
        <button class="btn-red" onclick="adminEntityTab('edit')" style="flex:1; margin-right:10px;">✏️ EDIT</button>
        <button class="btn-red" onclick="adminEntityTab('create')" style="flex:1;">➕ NEW</button>
      </div>
      
      <!-- LIST TAB -->
      <div id="tab-list" style="display:block;">
        <div style="font-size:.4rem; color:#cc0000; margin-bottom:10px;">ACTIVE ENTITIES:</div>
        <div id="entity-list-container" style="background:#000; border:1px solid #330000; padding:10px; max-height:300px; overflow-y:auto; margin-bottom:14px; border-radius:2px;">
          Loading...
        </div>
        <button class="btn-red" onclick="regenerateAllEntities()" style="width:100%; margin-bottom:10px;">🔄 REGENERATE ALL (Gemini)</button>
        <button class="btn-dim" onclick="closeEntityAdmin()" style="width:100%;">CLOSE</button>
      </div>
      
      <!-- EDIT TAB -->
      <div id="tab-edit" style="display:none;">
        <div class="lsh-field">
          <label class="lsh-label">SELECT ENTITY:</label>
          <select id="edit-entity-sel" class="lsh-inp" onchange="loadEntityForEdit(this.value)" style="border:1px solid #440000; padding:8px;">
            <option value="">Choose...</option>
          </select>
        </div>
        
        <div id="edit-fields" style="display:none;">
          <div class="lsh-field">
            <label class="lsh-label">NAME:</label>
            <input type="text" id="edit-name" class="lsh-inp" maxlength="30" />
          </div>
          <div class="lsh-field">
            <label class="lsh-label">ROLE:</label>
            <input type="text" id="edit-role" class="lsh-inp" maxlength="30" />
          </div>
          <div class="lsh-field">
            <label class="lsh-label">LOCATION:</label>
            <input type="text" id="edit-location" class="lsh-inp" maxlength="50" />
          </div>
          <div class="lsh-field">
            <label class="lsh-label">STATUS:</label>
            <input type="text" id="edit-status" class="lsh-inp" maxlength="50" />
          </div>
          <div class="lsh-field">
            <label class="lsh-label">BACKSTORY:</label>
            <textarea id="edit-backstory" class="lsh-inp" style="min-height:80px; resize:vertical; border:1px solid #440000; padding:8px;"></textarea>
          </div>
          <div class="lsh-field">
            <label class="lsh-label">PERSONALITY:</label>
            <textarea id="edit-personality" class="lsh-inp" style="min-height:50px; resize:vertical; border:1px solid #440000; padding:8px;"></textarea>
          </div>
          <div class="lsh-field">
            <label class="lsh-label">OBSESSION:</label>
            <input type="text" id="edit-obsession" class="lsh-inp" />
          </div>
          <div class="lsh-field">
            <label class="lsh-label">COMMUNICATION QUIRK:</label>
            <input type="text" id="edit-quirk" class="lsh-inp" />
          </div>
          
          <div style="display:flex; gap:10px; margin-top:14px;">
            <button class="btn-red" onclick="saveEntityEdit()" style="flex:1;">▶ SAVE</button>
            <button class="btn-dim" onclick="deleteEntityAdmin()" style="flex:1; color:#ff0000;">🗑 DELETE</button>
            <button class="btn-dim" onclick="adminEntityTab('list')" style="flex:1;">BACK</button>
          </div>
        </div>
      </div>
      
      <!-- CREATE TAB -->
      <div id="tab-create" style="display:none;">
        <div class="lsh-field">
          <label class="lsh-label">NAME:</label>
          <input type="text" id="create-name" class="lsh-inp" maxlength="30" />
        </div>
        <div class="lsh-field">
          <label class="lsh-label">ROLE:</label>
          <input type="text" id="create-role" class="lsh-inp" maxlength="30" placeholder="e.g. Scout, Medic, Guard" />
        </div>
        <div class="lsh-field">
          <label class="lsh-label">LOCATION:</label>
          <input type="text" id="create-location" class="lsh-inp" maxlength="50" />
        </div>
        <div class="lsh-field">
          <label class="lsh-label">STATUS:</label>
          <input type="text" id="create-status" class="lsh-inp" maxlength="50" />
        </div>
        <div class="lsh-field">
          <label class="lsh-label">BACKSTORY:</label>
          <textarea id="create-backstory" class="lsh-inp" style="min-height:80px; resize:vertical; border:1px solid #440000; padding:8px; background:#000;"></textarea>
        </div>
        <div class="lsh-field">
          <label class="lsh-label">PERSONALITY:</label>
          <textarea id="create-personality" class="lsh-inp" style="min-height:50px; resize:vertical; border:1px solid #440000; padding:8px; background:#000;"></textarea>
        </div>
        <div class="lsh-field">
          <label class="lsh-label">OBSESSION:</label>
          <input type="text" id="create-obsession" class="lsh-inp" />
        </div>
        <div class="lsh-field">
          <label class="lsh-label">COMMUNICATION QUIRK:</label>
          <input type="text" id="create-quirk" class="lsh-inp" />
        </div>
        
        <div style="display:flex; gap:10px; margin-top:14px;">
          <button class="btn-red" onclick="createNewEntity()" style="flex:1;">➕ CREATE</button>
          <button class="btn-dim" onclick="adminEntityTab('list')" style="flex:1;">BACK</button>
        </div>
      </div>
      
      <div id="entity-admin-status" style="font-size:.38rem; color:#cc0000; margin-top:10px; min-height:16px;"></div>
    </div>
  `;
  document.body.appendChild(modal);
  loadEntityListUI();
}

function closeEntityAdmin() {
  const modal = document.getElementById('entity-admin-modal');
  if (modal) modal.remove();
}

function adminEntityTab(tab) {
  ['list', 'edit', 'create'].forEach(t => {
    const el = document.getElementById(`tab-${t}`);
    if (el) el.style.display = t === tab ? 'block' : 'none';
  });
  
  if (tab === 'list') {
    loadEntityListUI();
  } else if (tab === 'edit') {
    populateEntityEditSel();
  }
}

/**
 * Load and display all entities in list view
 */
async function loadEntityListUI() {
  const container = document.getElementById('entity-list-container');
  if (!ENTITIES.cache || ENTITIES.cache.length === 0) {
    container.innerHTML = '<div style="color:#999;">No entities loaded. Initialize first.</div>';
    return;
  }
  
  ADMIN_ENTITIES_UI.all_entities = ENTITIES.cache;
  
  let html = '';
  ENTITIES.cache.forEach((e, idx) => {
    html += `
      <div style="background:#040000; border-left:2px solid #ff6600; padding:10px; margin-bottom:8px; border-radius:2px;">
        <div style="font-size:.42rem; color:#ffaa66; font-weight:bold;">${e.name} <span style="font-size:.36rem; color:#999;">| ${e.role}</span></div>
        <div style="font-size:.36rem; color:#888; margin-top:4px;">→ ${e.location}</div>
        <div style="font-size:.36rem; color:#888;">Status: ${e.status}</div>
        <div style="margin-top:6px;">
          <button class="btn-dim" onclick="switchToEditEntity(${idx})" style="font-size:.36rem; padding:4px 8px;">✏️ EDIT</button>
          <button class="btn-dim" onclick="testEntityChat('${e.id}')" style="font-size:.36rem; padding:4px 8px;">💬 TEST</button>
        </div>
      </div>
    `;
  });
  
  container.innerHTML = html;
}

/**
 * Populate dropdown for selecting entity to edit
 */
function populateEntityEditSel() {
  const sel = document.getElementById('edit-entity-sel');
  sel.innerHTML = '<option value="">Choose...</option>';
  
  if (!ENTITIES.cache) return;
  
  ENTITIES.cache.forEach((e, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = `${e.name} (${e.role})`;
    sel.appendChild(opt);
  });
}

/**
 * Load entity data into edit form
 */
function loadEntityForEdit(idx) {
  if (!idx && idx !== 0) {
    document.getElementById('edit-fields').style.display = 'none';
    return;
  }
  
  const entity = ENTITIES.cache[idx];
  if (!entity) return;
  
  ADMIN_ENTITIES_UI.currentEditId = idx;
  document.getElementById('edit-name').value = entity.name || '';
  document.getElementById('edit-role').value = entity.role || '';
  document.getElementById('edit-location').value = entity.location || '';
  document.getElementById('edit-status').value = entity.status || '';
  document.getElementById('edit-backstory').value = entity.backstory || '';
  document.getElementById('edit-personality').value = entity.personality || '';
  document.getElementById('edit-obsession').value = entity.obsession || '';
  document.getElementById('edit-quirk').value = entity.quirk || '';
  
  document.getElementById('edit-fields').style.display = 'block';
}

/**
 * Shortcut to load entity for editing
 */
function switchToEditEntity(idx) {
  adminEntityTab('edit');
  setTimeout(() => {
    document.getElementById('edit-entity-sel').value = idx;
    loadEntityForEdit(idx);
  }, 100);
}

/**
 * Save edited entity
 */
function saveEntityEdit() {
  if (ADMIN_ENTITIES_UI.currentEditId === null) return;
  
  const idx = ADMIN_ENTITIES_UI.currentEditId;
  ENTITIES.cache[idx] = {
    ...ENTITIES.cache[idx],
    name: document.getElementById('edit-name').value.trim(),
    role: document.getElementById('edit-role').value.trim(),
    location: document.getElementById('edit-location').value.trim(),
    status: document.getElementById('edit-status').value.trim(),
    backstory: document.getElementById('edit-backstory').value.trim(),
    personality: document.getElementById('edit-personality').value.trim(),
    obsession: document.getElementById('edit-obsession').value.trim(),
    quirk: document.getElementById('edit-quirk').value.trim()
  };
  
  // Save to localStorage
  localStorage.setItem('dimensional_entities', JSON.stringify({
    entities: ENTITIES.cache,
    cached_at: Date.now()
  }));
  
  // Save to Supabase
  sb.from('entity_cache').update({ entities: ENTITIES.cache })
    .eq('id', 'primary')
    .then(() => {
      document.getElementById('entity-admin-status').textContent = '✓ Entity saved!';
      setTimeout(() => adminEntityTab('list'), 800);
    })
    .catch(e => {
      document.getElementById('entity-admin-status').textContent = '✗ Save failed: ' + e.message;
    });
}

/**
 * Delete entity
 */
function deleteEntityAdmin() {
  if (ADMIN_ENTITIES_UI.currentEditId === null) return;
  if (!confirm('Delete this entity? This cannot be undone.')) return;
  
  const idx = ADMIN_ENTITIES_UI.currentEditId;
  ENTITIES.cache.splice(idx, 1);
  
  // Save to localStorage
  localStorage.setItem('dimensional_entities', JSON.stringify({
    entities: ENTITIES.cache,
    cached_at: Date.now()
  }));
  
  // Save to Supabase
  sb.from('entity_cache').update({ entities: ENTITIES.cache })
    .eq('id', 'primary')
    .then(() => {
      document.getElementById('entity-admin-status').textContent = '✓ Entity deleted!';
      setTimeout(() => adminEntityTab('list'), 800);
    })
    .catch(e => {
      document.getElementById('entity-admin-status').textContent = '✗ Delete failed: ' + e.message;
    });
}

/**
 * Create new custom entity
 */
function createNewEntity() {
  const newEntity = {
    id: 'custom-' + Date.now(),
    name: document.getElementById('create-name').value.trim(),
    role: document.getElementById('create-role').value.trim(),
    location: document.getElementById('create-location').value.trim(),
    status: document.getElementById('create-status').value.trim(),
    backstory: document.getElementById('create-backstory').value.trim(),
    personality: document.getElementById('create-personality').value.trim(),
    obsession: document.getElementById('create-obsession').value.trim(),
    quirk: document.getElementById('create-quirk').value.trim()
  };
  
  if (!newEntity.name || !newEntity.role) {
    alert('Name and Role are required');
    return;
  }
  
  ENTITIES.cache.push(newEntity);
  
  // Save
  localStorage.setItem('dimensional_entities', JSON.stringify({
    entities: ENTITIES.cache,
    cached_at: Date.now()
  }));
  
  // Save to Supabase
  sb.from('entity_cache').update({ entities: ENTITIES.cache })
    .eq('id', 'primary')
    .then(() => {
      document.getElementById('entity-admin-status').textContent = '✓ Entity created!';
      // Clear form
      ['name', 'role', 'location', 'status', 'backstory', 'personality', 'obsession', 'quirk']
        .forEach(f => document.getElementById('create-' + f).value = '');
      setTimeout(() => adminEntityTab('list'), 800);
    })
    .catch(e => {
      document.getElementById('entity-admin-status').textContent = '✗ Create failed: ' + e.message;
    });
}

/**
 * Regenerate all entities from scratch (Gemini)
 */
async function regenerateAllEntities() {
  if (!confirm('Regenerate ALL entities? This will overwrite everything with fresh personas.')) return;
  
  document.getElementById('entity-admin-status').textContent = '🔄 Generating new entities...';
  
  try {
    await generateFreshEntities();
    document.getElementById('entity-admin-status').textContent = '✓ Entities regenerated!';
    setTimeout(() => loadEntityListUI(), 800);
  } catch (e) {
    document.getElementById('entity-admin-status').textContent = '✗ Generation failed: ' + e.message;
  }
}

/**
 * Test an entity's chat in real-time
 */
function testEntityChat(entityId) {
  const entity = ENTITIES.cache.find(e => e.id === entityId);
  if (!entity) return;
  
  ENTITIES.currentEntity = entity;
  openEntityChat();
  document.getElementById('entity-msg-input').placeholder = `Chat with ${entity.name}...`;
}
