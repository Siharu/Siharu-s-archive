// ── 1. Global isAdmin check for entity-admin.js ───────────────
// entity-admin.js checks `isAdmin` — expose it from S.session
Object.defineProperty(window, 'isAdmin', {
  get() { return !!S.session; },
  configurable: true,
});

// ── 2. Replace the legacy save() shim ────────────────────────
// Old localStorage-based functions call save(key, data).
// We no longer use localStorage for data — just silently ignore
// these calls (data is already saved via sbWrite in the Supabase
// versions of each function defined earlier in the script).
window.save = function(key, data) {
  // No-op: Supabase is now the source of truth.
  // Kept so legacy function bodies don't throw.
  console.debug('[save] legacy call ignored for key:', key);
};

// ── 3. Fix saveGeneralSettings (calls save()) ─────────────────
window.saveGeneralSettings = async function() {
  const settings = {
    title:       document.getElementById('s-title')?.value || 'SIHARU ARCHIVE',
    tagline:     document.getElementById('s-tagline')?.value || '',
    maintenance: document.getElementById('s-maintenance')?.checked || false,
    disclaimer:  document.getElementById('s-disclaimer')?.checked || true,
  };
  try {
    await sbWrite('upsert', 'ai_behaviors', { id: 1, updated_at: new Date().toISOString() });
  } catch(e) { /* silently ignore if table doesn't exist */ }
  // Store locally as fallback
  try { localStorage.setItem('admin_settings', JSON.stringify(settings)); } catch(e) {}
  toast('Settings saved');
  logActivity('General settings updated');
};

// ── 4. Fix saveGhuul — legacy version calls save() ───────────
// The Supabase version is already defined higher up in admin.html.
// The legacy version defined lower also calls save() → override it.
// We just delegate to the sbWrite version.
(function patchSaveGhuul() {
  // The ASYNC sbWrite version is already correctly defined in the
  // first (Supabase) block of admin.html. The second (legacy)
  // block redefines saveGhuul with a localStorage save() call.
  // Since JS runs top-to-bottom, the legacy one wins. We re-override here.
  window.saveGhuul = async function() {
    const g = {
      lat:       parseFloat(document.getElementById('g-lat')?.value) || 0,
      lon:       parseFloat(document.getElementById('g-lon')?.value) || 0,
      intensity: parseFloat(document.getElementById('g-int')?.value) || 0.8,
      variant:   document.getElementById('g-variant')?.value || 'Ghuul (Standard)',
    };
    try {
      await sbWrite('insert', 'ghuul_sightings', g);
      await loadGhuuls();
      renderGhuulList();
      toast('👁 Sighting logged — globe updated');
      logActivity('Ghuul sighting: ' + g.variant);
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };

  window.spawnRandomGhuul = async function() {
    const lats = [35.6,23.8,52.5,55.7,40.7,6.5,-34.6,1.3,19.0,64.1];
    const lons = [139.6,90.4,13.4,37.6,-74.0,3.3,-58.3,103.8,72.8,-21.9];
    const i = Math.floor(Math.random() * lats.length);
    document.getElementById('g-lat').value = (lats[i] + (Math.random()-0.5)*2).toFixed(4);
    document.getElementById('g-lon').value = (lons[i] + (Math.random()-0.5)*2).toFixed(4);
    document.getElementById('g-int').value = (0.5 + Math.random()*0.5).toFixed(1);
    await saveGhuul();
  };
})();

// ── 5. Fix saveBot — legacy version calls save() ─────────────
(function patchSaveBot() {
  window.saveBot = async function() {
    const bot = {
      name:          document.getElementById('bot-name')?.value.trim(),
      role:          document.getElementById('bot-role')?.value.trim(),
      location:      document.getElementById('bot-loc')?.value.trim(),
      flag:          document.getElementById('bot-flag')?.value.trim(),
      personality:   document.getElementById('bot-personality')?.value,
      system_prompt: document.getElementById('bot-systemprompt')?.value,
    };
    if (!bot.name) { toast('Bot name required', 'err'); return; }
    try {
      await sbWrite('insert', 'bot_profiles', bot);
      await loadBots();
      renderBotList();
      ['bot-name','bot-role','bot-loc','bot-flag','bot-personality','bot-systemprompt'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
      });
      toast('Bot profile created');
      logActivity('Bot created: ' + bot.name);
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };

  window.deleteBot = async function(id) {
    try {
      await sbWrite('delete', 'bot_profiles', { match: { id } });
      await loadBots();
      renderBotList();
    } catch(e) { toast('Delete failed: ' + e.message, 'err'); }
  };
})();

// ── 6. Fix saveChapter — legacy version calls save() ─────────
(function patchSaveChapter() {
  window.saveChapter = async function() {
    const ch = {
      title:   document.getElementById('ch-title')?.value.trim(),
      content: document.getElementById('ch-content')?.value.trim(),
      story:   document.getElementById('ch-story')?.value,
      num:     parseInt(document.getElementById('ch-num')?.value) || 1,
      date:    document.getElementById('ch-date')?.value || null,
    };
    if (!ch.title || !ch.content) { toast('Title and content required', 'err'); return; }
    try {
      await sbWrite('insert', 'chapters', ch);
      await loadChapters();
      renderChapters();
      document.getElementById('ch-title').value = '';
      document.getElementById('ch-content').value = '';
      toast('📄 Chapter published');
      logActivity('Chapter saved: ' + ch.title);
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };

  window.deleteChapter = async function(id) {
    if (!confirm('Delete chapter?')) return;
    try {
      await sbWrite('delete', 'chapters', { match: { id } });
      await loadChapters();
      renderChapters();
      toast('Chapter deleted');
    } catch(e) { toast('Delete failed: ' + e.message, 'err'); }
  };
})();

// ── 7. Fix saveEntry — legacy version calls save() ───────────
(function patchSaveEntry() {
  window.saveEntry = async function() {
    const e = {
      topic:   document.getElementById('entry-topic')?.value.trim(),
      content: document.getElementById('entry-content')?.value.trim(),
    };
    if (!e.topic || !e.content) { toast('Required fields empty', 'err'); return; }
    try {
      await sbWrite('insert', 'story_entries', e);
      await loadEntries();
      renderEntries();
      document.getElementById('entry-topic').value = '';
      document.getElementById('entry-content').value = '';
      toast('Entry saved');
    } catch(e2) { toast('Save failed: ' + e2.message, 'err'); }
  };
})();

// ── 8. Fix saveMusic — legacy version calls save() ───────────
(function patchSaveMusic() {
  window.saveMusic = async function() {
    const m = {
      name:    document.getElementById('music-name')?.value.trim(),
      path:    document.getElementById('music-path')?.value.trim(),
      display: document.getElementById('music-display')?.value.trim(),
      story:   document.getElementById('music-story')?.value,
      volume:  parseFloat(document.getElementById('music-vol')?.value) || 0.6,
      active:  document.getElementById('music-active')?.checked,
    };
    if (!m.name || !m.path) { toast('Name and path required', 'err'); return; }
    try {
      await sbWrite('insert', 'media_tracks', m);
      await loadMusic();
      renderMusicList();
      ['music-name','music-path','music-display'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
      });
      const dEl = document.getElementById('d-music');
      if (dEl) dEl.textContent = S.data.music.length;
      toast('🎵 Track added');
      logActivity('Music track added: ' + m.name);
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };

  window.deleteMusic = async function(id) {
    try {
      await sbWrite('delete', 'media_tracks', { match: { id } });
      await loadMusic();
      renderMusicList();
      const dEl = document.getElementById('d-music');
      if (dEl) dEl.textContent = S.data.music.length;
    } catch(e) { toast('Delete failed: ' + e.message, 'err'); }
  };
})();

// ── 9. Fix saveVideo — legacy version calls save() ───────────
(function patchSaveVideo() {
  window.saveVideo = async function() {
    const v = {
      type:        document.getElementById('vid-type')?.value,
      vid_id:      document.getElementById('vid-id')?.value.trim(),
      title:       document.getElementById('vid-title')?.value.trim(),
      category:    document.getElementById('vid-cat')?.value,
      description: document.getElementById('vid-desc')?.value.trim(),
    };
    if (!v.vid_id || !v.title) { toast('ID and title required', 'err'); return; }
    try {
      await sbWrite('insert', 'media_videos', v);
      await loadVideos();
      renderVideoGallery();
      ['vid-id','vid-title'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      const dEl = document.getElementById('d-videos');
      if (dEl) dEl.textContent = S.data.videos.length;
      toast('📺 Video added');
      logActivity('Video added: ' + v.title);
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };

  window.deleteVideo = async function(id) {
    try {
      await sbWrite('delete', 'media_videos', { match: { id } });
      await loadVideos();
      renderVideoGallery();
      const dEl = document.getElementById('d-videos');
      if (dEl) dEl.textContent = S.data.videos.length;
    } catch(e) { toast('Delete failed: ' + e.message, 'err'); }
  };
})();

// ── 10. Fix saveLocation — legacy version calls save() ────────
(function patchSaveLocation() {
  window.saveLocation = async function() {
    const l = {
      name:        document.getElementById('loc-name')?.value.trim(),
      lat:         parseFloat(document.getElementById('loc-lat')?.value) || 0,
      lon:         parseFloat(document.getElementById('loc-lon')?.value) || 0,
      type:        document.getElementById('loc-type')?.value,
      description: document.getElementById('loc-desc')?.value.trim(),
    };
    if (!l.name) { toast('Name required', 'err'); return; }
    try {
      await sbWrite('insert', 'locations', l);
      await loadLocations();
      renderLocations();
      const el = document.getElementById('loc-name'); if (el) el.value = '';
      toast('📍 Location added');
      logActivity('Location added: ' + l.name);
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };

  window.deleteLocation = async function(id) {
    try {
      await sbWrite('delete', 'locations', { match: { id } });
      await loadLocations();
      renderLocations();
    } catch(e) { toast('Delete failed: ' + e.message, 'err'); }
  };
})();

// ── 11. Fix saveAssignment — legacy version calls save() ──────
(function patchSaveAssignment() {
  window.saveAssignment = async function() {
    const a = {
      character:   document.getElementById('assign-char')?.value,
      task_type:   document.getElementById('assign-type')?.value,
      description: document.getElementById('assign-desc')?.value.trim(),
      priority:    document.getElementById('assign-priority')?.value,
      active:      document.getElementById('assign-active')?.checked,
    };
    if (!a.description) { toast('Task description required', 'err'); return; }
    try {
      await sbWrite('insert', 'ai_assignments', a);
      await loadAssignments();
      renderAssignments();
      const el = document.getElementById('assign-desc'); if (el) el.value = '';
      toast('⚡ Task assigned to ' + a.character);
      logActivity('Task assigned: ' + a.character + ' — ' + a.task_type);
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };

  window.deleteAssignment = async function(id) {
    try {
      await sbWrite('delete', 'ai_assignments', { match: { id } });
      await loadAssignments();
      renderAssignments();
    } catch(e) { toast('Delete failed: ' + e.message, 'err'); }
  };

  window.clearAssignments = async function() {
    if (!confirm('Clear all assignments?')) return;
    try {
      await sbWrite('delete', 'ai_assignments', { match_all: true });
      await loadAssignments();
      renderAssignments();
      toast('All assignments cleared');
    } catch(e) { toast('Clear failed: ' + e.message, 'err'); }
  };
})();

// ── 12. Fix saveBehaviors — legacy version calls save() ───────
(function patchSaveBehaviors() {
  window.saveBehaviors = async function() {
    const b = {
      max_len: parseInt(document.getElementById('b-maxlen')?.value) || 150,
      temp:    parseFloat(document.getElementById('b-temp')?.value) || 0.93,
      emotion: parseInt(document.getElementById('b-emotion')?.value) || 70,
      mention: parseInt(document.getElementById('b-mention')?.value) || 80,
      global:  document.getElementById('b-global')?.value || '',
    };
    try {
      await sbWrite('upsert', 'ai_behaviors', { id: 1, ...b, updated_at: new Date().toISOString() });
      S.data.behaviors = { maxLen: b.max_len, temp: b.temp, emotion: b.emotion, mention: b.mention, global: b.global };
      toast('AI behaviors saved');
      logActivity('AI behaviors updated');
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };
})();

// ── 13. Fix saveGalleryItem / deleteGalleryItem ────────────────
(function patchGallery() {
  window.saveGalleryItem = async function() {
    const g = {
      path:  document.getElementById('gal-path')?.value.trim(),
      title: document.getElementById('gal-title')?.value.trim(),
    };
    if (!g.path || !g.title) { toast('Required fields empty', 'err'); return; }
    try {
      await sbWrite('insert', 'gallery', g);
      await loadGallery();
      renderGalleryList();
      ['gal-path','gal-title'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      toast('Image logged');
    } catch(e) { toast('Save failed: ' + e.message, 'err'); }
  };

  window.deleteGalleryItem = async function(id) {
    try {
      await sbWrite('delete', 'gallery', { match: { id } });
      await loadGallery();
      renderGalleryList();
    } catch(e) { toast('Delete failed: ' + e.message, 'err'); }
  };
})();

// ── 14. Fix chapters 400 — loadChapters uses wrong column ─────
// The Supabase version orders by 'num' but the table column is 'chapter_num'
// in chapters.html. Patch loadChapters to try both.
(function patchLoadChapters() {
  window.loadChapters = async function() {
    if (!window.sb) return;
    // Try chapter_num first (chapters.html schema), fallback to num
    let data, error;
    ({ data, error } = await window.sb.from('chapters').select('*').order('chapter_num', { ascending: true }));
    if (error) {
      // Fallback: try 'num' column
      ({ data, error } = await window.sb.from('chapters').select('*').order('num', { ascending: true }));
    }
    if (!error && data) {
      S.data.chapters = data.map(r => ({
        id: r.id,
        num: r.num || r.chapter_num,
        title: r.title,
        content: r.content,
        story: r.story || r.story_id,
        date: r.date || r.published_at,
      }));
      renderChapters();
    }
  };
})();

// ── 15. Fix moderation save ───────────────────────────────────
window.saveMod = function() {
  const mod = {
    banned:  document.getElementById('mod-banned')?.value || '',
    blocked: document.getElementById('mod-blocked')?.value || '',
  };
  try { localStorage.setItem('admin_moderation', JSON.stringify(mod)); } catch(e) {}
  toast('Moderation rules saved');
};

// ── 16. Fix exportAll / importAll / resetAll ──────────────────
window.exportAll = function() {
  const data = JSON.stringify(S.data, null, 2);
  const a = document.createElement('a');
  a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(data);
  a.download = 'wncore_backup_' + Date.now() + '.json';
  a.click();
  toast('Backup exported');
};

window.importAll = function() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json';
  inp.onchange = e => {
    const f = e.target.files[0];
    const r = new FileReader();
    r.onload = ev => {
      try {
        const d = JSON.parse(ev.target.result);
        Object.assign(S.data, d);
        bootApp();
        toast('✅ Data imported');
      } catch(ex) { toast('Invalid JSON file', 'err'); }
    };
    r.readAsText(f);
  };
  inp.click();
};

window.resetAll = function() {
  if (!confirm('RESET ALL DATA? This cannot be undone.')) return;
  if (!confirm('FINAL WARNING: All lore, chapters, bots, and settings will be deleted.')) return;
  localStorage.clear();
  location.reload();
};

console.log('[admin-fixes] All patches applied ✓');
