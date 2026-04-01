// site-logs.js — Site Log System v1
// Small drawer bottom-left — only Siharu847 can add/edit logs
// Others can read public logs

(function() {

// ── Auth check ────────────────────────────────
function _h(s) { return [...s].reduce((h,c)=>((h<<5)-h+c.charCodeAt(0))|0,0); }
const _ADMIN_HASH = -1308874739; // hash('Siharu847')
function isAdmin() {
  const u = localStorage.getItem('chat_user') || '';
  return _h(u) === _ADMIN_HASH;
}

// ── Styles ────────────────────────────────────
const style = document.createElement('style');
style.textContent = `
#site-logs-trigger {
  position:fixed;
  bottom:8px;
  left:8px;
  z-index:3000;
  background:#040000;
  border:1px solid #1a0000;
  border-radius:3px;
  padding:3px 7px;
  font-family:'Space Mono',monospace;
  font-size:0.3rem;
  color:#220000;
  cursor:pointer;
  letter-spacing:1px;
  transition:0.2s;
  user-select:none;
}
#site-logs-trigger:hover {
  border-color:#440000;
  color:#440000;
}
#site-logs-trigger.has-new::after {
  content:'·';
  color:#ff0000;
  margin-left:3px;
  animation:slblink 1.5s infinite;
}
@keyframes slblink { 0%,100%{opacity:1}50%{opacity:0} }

/* ── LOG PANEL ── */
#site-logs-panel {
  display:none;
  position:fixed;
  bottom:28px;
  left:8px;
  width:min(300px,90vw);
  max-height:70vh;
  z-index:3001;
  background:#030000;
  border:1px solid #330000;
  border-top:2px solid #880000;
  font-family:'Space Mono',monospace;
  box-shadow:0 0 20px rgba(100,0,0,0.2);
  display:none;
  flex-direction:column;
  border-radius:2px;
}
#site-logs-panel.open { display:flex; }

.sl-header {
  display:flex;
  justify-content:space-between;
  align-items:center;
  padding:6px 10px;
  background:#080000;
  border-bottom:1px solid #1a0000;
  flex-shrink:0;
}
.sl-header-title {
  font-size:0.38rem;
  color:#880000;
  letter-spacing:2px;
}
.sl-close {
  background:transparent;
  border:none;
  color:#440000;
  font-family:'Space Mono',monospace;
  font-size:0.6rem;
  cursor:pointer;
  padding:0 4px;
  line-height:1;
}
.sl-close:hover { color:#ff0000; }

/* Log list */
#sl-list {
  flex:1;
  overflow-y:auto;
  padding:6px 8px;
  scrollbar-width:thin;
  scrollbar-color:#220000 transparent;
}
.sl-entry {
  border-bottom:1px solid #0a0000;
  padding:6px 0;
  position:relative;
}
.sl-entry:last-child { border-bottom:none; }
.sl-entry-date {
  font-size:0.3rem;
  color:#440000;
  letter-spacing:1px;
  margin-bottom:2px;
}
.sl-entry-content {
  font-size:0.38rem;
  color:#cc6666;
  line-height:1.6;
  white-space:pre-wrap;
  word-break:break-word;
}
.sl-entry-tag {
  font-size:0.28rem;
  color:#220000;
  letter-spacing:1px;
  margin-top:2px;
}
.sl-entry-actions {
  display:none;
  gap:4px;
  margin-top:4px;
}
.sl-entry:hover .sl-entry-actions { display:flex; }
.sl-act-btn {
  background:transparent;
  border:1px solid #330000;
  color:#440000;
  font-family:'Space Mono',monospace;
  font-size:0.28rem;
  padding:2px 6px;
  cursor:pointer;
  transition:0.15s;
}
.sl-act-btn:hover { border-color:#880000; color:#880000; }
.sl-empty {
  font-size:0.36rem;
  color:#220000;
  text-align:center;
  padding:16px 8px;
  letter-spacing:1px;
}

/* Add log form */
#sl-form {
  display:none;
  flex-direction:column;
  gap:6px;
  padding:8px 10px;
  border-top:1px solid #1a0000;
  background:#040000;
  flex-shrink:0;
}
#sl-form.visible { display:flex; }
.sl-form-row { display:flex; gap:6px; }
#sl-date-input {
  flex:1;
  background:#000;
  border:none;
  border-bottom:1px solid #330000;
  color:#cc8888;
  font-family:'Space Mono',monospace;
  font-size:0.38rem;
  padding:4px 6px;
  outline:none;
  letter-spacing:1px;
}
#sl-date-input:focus { border-bottom-color:#880000; }
#sl-tag-input {
  width:80px;
  background:#000;
  border:none;
  border-bottom:1px solid #330000;
  color:#884444;
  font-family:'Space Mono',monospace;
  font-size:0.36rem;
  padding:4px 6px;
  outline:none;
  letter-spacing:1px;
}
#sl-tag-input:focus { border-bottom-color:#660000; }
#sl-content-input {
  width:100%;
  background:#000;
  border:1px solid #1a0000;
  color:#cc8888;
  font-family:'Space Mono',monospace;
  font-size:0.38rem;
  padding:6px;
  outline:none;
  resize:vertical;
  min-height:60px;
  max-height:120px;
  line-height:1.5;
  letter-spacing:0.5px;
}
#sl-content-input:focus { border-color:#330000; }
.sl-form-btns { display:flex; gap:6px; }
.sl-submit-btn {
  flex:1;
  padding:5px;
  background:transparent;
  border:1px solid #660000;
  color:#880000;
  font-family:'Space Mono',monospace;
  font-size:0.35rem;
  cursor:pointer;
  letter-spacing:1px;
  transition:0.15s;
}
.sl-submit-btn:hover { border-color:#cc0000; color:#cc0000; }
.sl-cancel-btn {
  padding:5px 8px;
  background:transparent;
  border:1px solid #220000;
  color:#330000;
  font-family:'Space Mono',monospace;
  font-size:0.35rem;
  cursor:pointer;
  transition:0.15s;
}
.sl-cancel-btn:hover { color:#550000; }

/* Admin add button */
#sl-add-btn {
  display:none;
  width:100%;
  padding:6px;
  background:transparent;
  border:none;
  border-top:1px solid #1a0000;
  color:#330000;
  font-family:'Space Mono',monospace;
  font-size:0.33rem;
  cursor:pointer;
  letter-spacing:1px;
  flex-shrink:0;
  transition:0.15s;
}
#sl-add-btn:hover { color:#660000; background:#040000; }
#sl-add-btn.visible { display:block; }

/* Edit overlay */
#sl-edit-overlay {
  display:none;
  position:absolute;
  inset:0;
  background:rgba(0,0,0,0.95);
  flex-direction:column;
  gap:6px;
  padding:10px;
  z-index:10;
}
#sl-edit-overlay.open { display:flex; }
.sl-edit-title { font-size:0.38rem; color:#880000; letter-spacing:2px; }
#sl-edit-date {
  background:#000; border:none; border-bottom:1px solid #330000;
  color:#cc8888; font-family:'Space Mono',monospace; font-size:0.38rem;
  padding:4px 6px; outline:none; letter-spacing:1px; width:100%;
}
#sl-edit-date:focus { border-bottom-color:#880000; }
#sl-edit-content {
  flex:1; background:#000; border:1px solid #1a0000;
  color:#cc8888; font-family:'Space Mono',monospace; font-size:0.38rem;
  padding:6px; outline:none; resize:none; line-height:1.5;
  min-height:80px;
}
#sl-edit-content:focus { border-color:#330000; }
.sl-edit-btns { display:flex; gap:6px; margin-top:auto; }
`;
document.head.appendChild(style);

// ── HTML ──────────────────────────────────────
const wrap = document.createElement('div');
wrap.innerHTML = `
<div id="site-logs-trigger">[SITE_LOGS]</div>
<div id="site-logs-panel">
  <div class="sl-header">
    <span class="sl-header-title">// SITE_LOGS</span>
    <button class="sl-close" onclick="window._sitelogs.close()">✕</button>
  </div>
  <div id="sl-list"></div>
  <div id="sl-edit-overlay">
    <div class="sl-edit-title">EDIT LOG</div>
    <input type="text" id="sl-edit-date" placeholder="DATE (e.g. 2032.03.31)" />
    <textarea id="sl-edit-content" placeholder="Log content..."></textarea>
    <div class="sl-edit-btns">
      <button class="sl-submit-btn" onclick="window._sitelogs.saveEdit()">▶ SAVE</button>
      <button class="sl-cancel-btn" onclick="window._sitelogs.cancelEdit()">CANCEL</button>
    </div>
  </div>
  <button id="sl-add-btn" onclick="window._sitelogs.toggleForm()">+ ADD LOG ENTRY</button>
  <div id="sl-form">
    <div class="sl-form-row">
      <input type="text" id="sl-date-input"   placeholder="DATE..." maxlength="20" />
      <input type="text" id="sl-tag-input"    placeholder="TAG..." maxlength="12" />
    </div>
    <textarea id="sl-content-input" placeholder="Log entry text..."></textarea>
    <div class="sl-form-btns">
      <button class="sl-submit-btn" onclick="window._sitelogs.submit()">▶ SAVE LOG</button>
      <button class="sl-cancel-btn" onclick="window._sitelogs.toggleForm()">CANCEL</button>
    </div>
  </div>
</div>
`;
document.body.appendChild(wrap);

// ── Storage key ───────────────────────────────
const STORAGE_KEY = 'site_logs_data';
let logs = [];
let editIdx = -1;
let panelOpen = false;
let formOpen = false;

function loadLogs() {
  try {
    logs = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch { logs = []; }
}

function saveLogs() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
}

function renderLogs() {
  const list = document.getElementById('sl-list');
  if (!list) return;

  if (logs.length === 0) {
    list.innerHTML = '<div class="sl-empty">// NO LOGS YET</div>';
    return;
  }

  list.innerHTML = '';
  const admin = isAdmin();

  // Newest first
  [...logs].reverse().forEach((log, ri) => {
    const i = logs.length - 1 - ri; // real index
    const el = document.createElement('div');
    el.className = 'sl-entry';
    el.innerHTML = `
      <div class="sl-entry-date">${escHtml(log.date || 'UNKNOWN DATE')}</div>
      <div class="sl-entry-content">${escHtml(log.content || '')}</div>
      ${log.tag ? `<div class="sl-entry-tag">[${escHtml(log.tag)}]</div>` : ''}
      ${admin ? `
      <div class="sl-entry-actions">
        <button class="sl-act-btn" onclick="window._sitelogs.openEdit(${i})">EDIT</button>
        <button class="sl-act-btn" onclick="window._sitelogs.deleteLog(${i})">DELETE</button>
      </div>` : ''}
    `;
    list.appendChild(el);
  });
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ── Trigger ───────────────────────────────────
const trigger = document.getElementById('site-logs-trigger');
trigger.addEventListener('click', () => {
  panelOpen ? close() : open();
});

function open() {
  panelOpen = true;
  document.getElementById('site-logs-panel').classList.add('open');
  document.getElementById('site-logs-trigger').classList.remove('has-new');
  const addBtn = document.getElementById('sl-add-btn');
  if (isAdmin()) addBtn.classList.add('visible');
  else addBtn.classList.remove('visible');
  renderLogs();
}

function close() {
  panelOpen = false;
  document.getElementById('site-logs-panel').classList.remove('open');
  formOpen = false;
  document.getElementById('sl-form').classList.remove('visible');
  cancelEdit();
}

function toggleForm() {
  formOpen = !formOpen;
  const form = document.getElementById('sl-form');
  if (formOpen) {
    form.classList.add('visible');
    // Set today's date as default
    const now = new Date();
    document.getElementById('sl-date-input').value =
      `${now.getFullYear()}.${String(now.getMonth()+1).padStart(2,'0')}.${String(now.getDate()).padStart(2,'0')}`;
    setTimeout(() => document.getElementById('sl-content-input').focus(), 50);
  } else {
    form.classList.remove('visible');
    document.getElementById('sl-date-input').value = '';
    document.getElementById('sl-content-input').value = '';
    document.getElementById('sl-tag-input').value = '';
  }
}

function submit() {
  if (!isAdmin()) return;
  const date    = (document.getElementById('sl-date-input').value || '').trim();
  const content = (document.getElementById('sl-content-input').value || '').trim();
  const tag     = (document.getElementById('sl-tag-input').value || '').trim();
  if (!content) return;
  logs.push({ date: date || new Date().toLocaleDateString(), content, tag, ts: Date.now() });
  saveLogs();
  renderLogs();
  toggleForm();
}

function openEdit(idx) {
  if (!isAdmin()) return;
  editIdx = idx;
  const log = logs[idx];
  document.getElementById('sl-edit-date').value    = log.date || '';
  document.getElementById('sl-edit-content').value = log.content || '';
  document.getElementById('sl-edit-overlay').classList.add('open');
  setTimeout(() => document.getElementById('sl-edit-content').focus(), 50);
}

function saveEdit() {
  if (!isAdmin() || editIdx < 0) return;
  const date    = (document.getElementById('sl-edit-date').value || '').trim();
  const content = (document.getElementById('sl-edit-content').value || '').trim();
  if (!content) return;
  logs[editIdx].date    = date;
  logs[editIdx].content = content;
  logs[editIdx].edited  = true;
  saveLogs();
  cancelEdit();
  renderLogs();
}

function cancelEdit() {
  editIdx = -1;
  document.getElementById('sl-edit-overlay')?.classList.remove('open');
}

function deleteLog(idx) {
  if (!isAdmin()) return;
  if (!confirm('Delete this log entry?')) return;
  logs.splice(idx, 1);
  saveLogs();
  renderLogs();
}

// ── Public API ────────────────────────────────
window._sitelogs = { open, close, toggleForm, submit, openEdit, saveEdit, cancelEdit, deleteLog };

// ── Notify about new logs ─────────────────────
function checkNewLogs() {
  if (!logs.length) return;
  const lastSeen = parseInt(localStorage.getItem('logs_last_seen') || '0');
  const newest = Math.max(...logs.map(l => l.ts || 0));
  if (newest > lastSeen && !panelOpen) {
    document.getElementById('site-logs-trigger').classList.add('has-new');
    localStorage.setItem('logs_last_seen', newest);
  }
}

// ── Boot ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadLogs();
  checkNewLogs();
});

})();
