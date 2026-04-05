// ═══════════════════════════════════════════════════════════════
// WNCORE — PAGE READER SNIPPETS
// Drop these into your existing pages to replace localStorage reads
// Each section is self-contained — copy only what each page needs
// All use window.sb (anon client) which config.js already sets up
// ═══════════════════════════════════════════════════════════════


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. SHARED BOOT — paste once into a shared <script> or config.js
//    (if you already have this pattern from config.js, skip it)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
/*
  config.js already fires 'supabase-config-ready' when window.sb is live.
  All readers below listen for that event.
*/


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. index.html — World State, Retro TV Videos, Broadcasts,
//                 Locations, Ghuuls, AI Behaviors
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ── World State (day counter, infection %, flags) ─────────────
async function loadWorldState() {
  const { data } = await window.sb.from('world_state').select('*').single();
  if (!data) return;

  // Update day counter wherever it appears
  document.querySelectorAll('[data-world-day]').forEach(el => el.textContent = data.day);
  document.querySelectorAll('[data-world-infection]').forEach(el => el.textContent = data.infection + '%');
  document.querySelectorAll('[data-world-ghuuls]').forEach(el => el.textContent = data.ghuuls);

  // Toggle body classes for active anomalies
  document.body.classList.toggle('obsedia-active', data.obsedia);
  document.body.classList.toggle('fog-active',      data.fog);
  document.body.classList.toggle('migration-active',data.migration);
  document.body.classList.toggle('chilling-active', data.chilling);

  // If you have a specific day display element:
  const dayEl = document.getElementById('outbreak-day');
  if (dayEl) dayEl.textContent = data.day;

  return data;
}

// ── Retro TV Videos ───────────────────────────────────────────
// Replace your existing localStorage read for wncore_video_library
async function loadRetroTVVideos() {
  const { data } = await window.sb.from('media_videos').select('*').order('created_at', { ascending: true });
  if (!data || !data.length) return [];

  return data.map(v => ({
    type:     v.type,
    id:       v.vid_id,        // YouTube ID or direct URL
    title:    v.title,
    category: v.category,
    desc:     v.description,
  }));
}

// Typical usage in index.html:
/*
  window.addEventListener('supabase-config-ready', async () => {
    const videos = await loadRetroTVVideos();
    // pass to your existing retro TV / video player logic
    initRetroTV(videos);
  });
*/

// ── Broadcasts (news ticker / feed) ───────────────────────────
async function loadBroadcasts(limit = 20) {
  const { data } = await window.sb.from('broadcasts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  return data || [];
}

// Real-time broadcast subscription (new messages appear instantly):
function subscribeToBroadcasts(onNew) {
  return window.sb
    .channel('broadcasts')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'broadcasts' }, payload => {
      onNew(payload.new);
    })
    .subscribe();
}

// ── Locations (globe / survivor map) ─────────────────────────
async function loadLocations() {
  const { data } = await window.sb.from('locations').select('*');
  return data || [];
}

// ── Ghuul Sightings (heatmap / globe) ────────────────────────
async function loadGhuulSightings(limit = 50) {
  const { data } = await window.sb.from('ghuul_sightings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  return data || [];
}

// ── AI Behaviors (used by chat.js / API calls) ────────────────
async function loadAIBehaviors() {
  const { data } = await window.sb.from('ai_behaviors').select('*').single();
  return data || { max_len: 150, temp: 0.93, emotion: 70, mention: 80, global: '' };
}

// ── AI Assignments (injected into AI system prompts) ──────────
async function loadActiveAssignments(character) {
  const query = window.sb.from('ai_assignments').select('*').eq('active', true);
  if (character) query.eq('character', character);
  const { data } = await query;
  return data || [];
}

// ── Lore (injected into AI prompts) ───────────────────────────
async function loadLorebook() {
  const { data } = await window.sb.from('lore_sections').select('*').order('updated_at', { ascending: false });
  if (!data) return '';
  // Returns a single concatenated string ready for AI system prompt injection
  return data.map(l => `== ${l.key}: ${l.title} ==\n${l.content}`).join('\n\n');
}

// Real-time lore subscription:
function subscribeToLore(onChange) {
  return window.sb
    .channel('lore')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lore_sections' }, onChange)
    .subscribe();
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. chapters.html — Chapters + Music Tracks
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ── Chapters ──────────────────────────────────────────────────
async function loadChapters(story = null) {
  let q = window.sb.from('chapters').select('*').order('num', { ascending: true });
  if (story) q = q.eq('story', story);
  const { data } = await q;
  return data || [];
}

// ── Music Tracks ──────────────────────────────────────────────
// Replace your localStorage.getItem('wncore_music_library') call with this:
async function loadMusicTracks(story = null) {
  let q = window.sb.from('media_tracks').select('*').eq('active', true).order('created_at', { ascending: true });
  if (story) q = q.or(`story.eq.${story},story.eq.all`);
  const { data } = await q;
  return data || [];
}

// Typical usage replacing your existing cassette player init:
/*
  window.addEventListener('supabase-config-ready', async () => {
    const tracks = await loadMusicTracks('another-sky');
    // was: const tracks = JSON.parse(localStorage.getItem('wncore_music_library') || '[]');
    initCassettePlayer(tracks.map(t => ({
      name:    t.display || t.name,
      src:     t.path,
      volume:  t.volume,
    })));

    const chapters = await loadChapters('another-sky');
    renderChapterList(chapters);
  });
*/


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 4. chat.js — Lore + Assignments injected into AI prompts
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Add this to your existing chat.js / AI character handler
// so that every AI response automatically uses current lore + assignments

async function buildAISystemPrompt(character) {
  // load in parallel
  const [lore, assignments, behaviors, worldState] = await Promise.all([
    loadLorebook(),
    loadActiveAssignments(character),
    loadAIBehaviors(),
    window.sb.from('world_state').select('*').single().then(r => r.data),
  ]);

  const assignmentText = assignments.length
    ? '\n\nACTIVE TASKS FOR YOU:\n' + assignments.map(a => `- [${a.priority.toUpperCase()}] ${a.description}`).join('\n')
    : '';

  const worldText = worldState
    ? `\n\nCURRENT WORLD STATE: Day ${worldState.day} of outbreak. Infection: ${worldState.infection}%. Ghuuls: ${worldState.ghuuls}. Obsedia rain: ${worldState.obsedia ? 'ACTIVE' : 'inactive'}.`
    : '';

  const globalInstructions = behaviors.global
    ? '\n\nGLOBAL RULES:\n' + behaviors.global
    : '';

  return `${lore}${worldText}${assignmentText}${globalInstructions}`;
}

// Usage in your existing API call (replace your current system prompt construction):
/*
  const systemPrompt = await buildAISystemPrompt('Lars_09');
  const response = await fetch('/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      character: 'Lars_09',
      systemPrompt,          // <-- now includes live lore + world state + assignments
      userMessage: msg,
      maxTokens: behaviors.max_len,
      temperature: behaviors.temp,
    })
  });
*/


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 5. game / Outbreak City (TV page)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ── Game reads world state to adjust difficulty ───────────────
async function loadGameConfig() {
  const [worldState, locations, ghuuls] = await Promise.all([
    window.sb.from('world_state').select('*').single().then(r => r.data),
    loadLocations(),
    loadGhuulSightings(20),
  ]);

  return {
    outbreakDay:       worldState?.day        || 180,
    infectionRate:     worldState?.infection  || 64,
    ghuulCount:        worldState?.ghuuls     || 173,
    obsediaActive:     worldState?.obsedia    || false,
    survivorLocations: locations,
    recentGhuuls:      ghuuls,
  };
}

// Real-time world state subscription so game reacts to admin changes live:
function subscribeToWorldState(onUpdate) {
  return window.sb
    .channel('world_state')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'world_state' }, payload => {
      onUpdate(payload.new);
    })
    .subscribe();
}

// Typical usage in game init:
/*
  window.addEventListener('supabase-config-ready', async () => {
    const config = await loadGameConfig();
    initOutbreakCity(config);

    // Admin changes world state → game updates in real time
    subscribeToWorldState(newState => {
      updateGameDifficulty(newState.infection, newState.ghuuls);
      if (newState.obsedia) triggerObsediaRain();
    });
  });
*/


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 6. Real-time subscriptions summary
//    (admin changes → instant update on live pages, no refresh)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/*
  Supabase Realtime is already enabled on your project.
  Enable replication for each table in:
    Dashboard → Database → Replication → Enable for table

  Tables to enable replication on:
    - world_state
    - lore_sections
    - broadcasts
    - ghuul_sightings
    - ai_assignments
    - media_tracks
    - media_videos
    - messages  (already works for chat)

  After enabling, the subscribeToXxx() functions above will fire
  in real time whenever admin makes a change — no polling needed.
*/
