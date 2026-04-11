// cassette-supabase-fix.js
// Drop this BEFORE the cassette player <script> in stories.html
// Reads tracks from Supabase media_tracks, falls back to local audio/ files

(async function initCassetteFromSupabase() {
  'use strict';

  const DEFAULT_TRACKS = [
    { name: 'LAMENT',  src: 'audio/Another_Sky_WWIII_Lament.mp3', volume: 0.6 },
    { name: 'KAGE',    src: 'audio/Obsedia_no_Kage.mp3',           volume: 0.6 },
    { name: 'ECHOES',  src: 'audio/Echoes of a family.mp3',        volume: 0.6 },
  ];

  async function waitForSB(timeout = 8000) {
    if (window.sb) return window.sb;
    return new Promise(resolve => {
      const t = setTimeout(() => resolve(null), timeout);
      window.addEventListener('supabase-config-ready', () => {
        clearTimeout(t);
        if (!window.sb && window.SUPABASE_URL && window.SUPABASE_ANON && window.supabase) {
          window.sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON);
        }
        resolve(window.sb || null);
      }, { once: true });
    });
  }

  async function loadTracksFromSupabase(story) {
    try {
      const sb = await waitForSB();
      if (!sb) return null;
      let q = sb.from('media_tracks').select('*').eq('active', true).order('created_at', { ascending: true });
      if (story) q = q.or(`story.eq.${story},story.eq.all`);
      const { data, error } = await q;
      if (error || !data || data.length === 0) return null;
      return data.map(t => ({
        name:   (t.name || t.display || 'TRACK').toUpperCase().trim(),
        src:    t.path,
        volume: parseFloat(t.volume) || 0.6,
      }));
    } catch (e) {
      console.warn('[Cassette] Supabase load failed:', e.message);
      return null;
    }
  }

  // ── Build <audio> elements dynamically ──
  function buildAudioElements(tracks) {
    let container = document.getElementById('cassette-audio-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'cassette-audio-container';
      container.style.display = 'none';
      document.body.appendChild(container);
    }
    container.innerHTML = '';
    return tracks.map((t, i) => {
      const el = document.createElement('audio');
      el.id = `track-dynamic-${i}`;
      el.src = t.src;
      el.volume = t.volume;
      el.preload = 'none';
      container.appendChild(el);
      return { el, name: t.name };
    });
  }

  // ── Patch the global TRACKS array used by cassette controls ──
  function patchCassettePlayer(trackObjects) {
    // Override the global TRACKS array
    window.TRACKS = trackObjects;

    // Re-attach ended listeners
    trackObjects.forEach((t, i) => {
      t.el.addEventListener('ended', () => {
        if (typeof cassNext === 'function') cassNext();
      });
    });

    // Reset index and update UI
    window.cassIdx = 0;
    if (typeof cassUI === 'function') cassUI();

    console.log('[Cassette] Loaded', trackObjects.length, 'tracks from Supabase:',
      trackObjects.map(t => t.name).join(', '));
  }

  // ── Wait for DOM, then load ──
  const story = new URLSearchParams(location.search).get('story') || 'another-sky';

  async function run() {
    const supabaseTracks = await loadTracksFromSupabase(story);
    const tracks = supabaseTracks || DEFAULT_TRACKS;
    const trackObjects = buildAudioElements(tracks);

    // If cassette player already initialized, patch it
    if (window.TRACKS) {
      // Pause any playing track first
      if (Array.isArray(window.TRACKS)) {
        window.TRACKS.forEach(t => { if (t.el) { t.el.pause(); t.el.currentTime = 0; } });
      }
      patchCassettePlayer(trackObjects);
    } else {
      // Set it up so when cassette initializes it uses our tracks
      window.TRACKS = trackObjects;
      window.cassIdx = 0;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    // Small delay to let cassette player script initialize TRACKS first
    setTimeout(run, 200);
  }
})();
