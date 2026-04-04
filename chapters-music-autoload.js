// chapters-music-autoload.js
// Drop this script into chapters.html BEFORE the cassette player initialization
// It reads the admin-managed music library and auto-populates the cassette player
// No manual coding needed — just add tracks via Admin Panel → Media → Music Tracks

(function() {
  'use strict';

  // Default tracks (hardcoded fallback)
  const DEFAULT_TRACKS = [
    { name: 'LAMENT',  path: 'audio/Another_Sky_WWIII_Lament.mp3', display: 'Another Sky — WWIII Lament', story: 'another-sky', volume: 0.6, active: true },
    { name: 'KAGE',    path: 'audio/Obsedia_no_Kage.mp3',          display: 'Obsedia no Kage',            story: 'another-sky', volume: 0.6, active: true },
    { name: 'ECHOES',  path: 'audio/Echoes of a family.mp3',       display: 'Echoes of a Family',         story: 'all',         volume: 0.6, active: true },
  ];

  function getAdminTracks(currentStory) {
    try {
      const raw = localStorage.getItem('wncore_music_library');
      if (raw) {
        const tracks = JSON.parse(raw);
        if (Array.isArray(tracks) && tracks.length > 0) {
          // Filter by story if specified
          const filtered = tracks.filter(t => 
            t.active !== false && 
            (t.story === 'all' || !currentStory || t.story === currentStory)
          );
          if (filtered.length > 0) return filtered;
        }
      }
    } catch(e) {}
    return DEFAULT_TRACKS;
  }

  // Override the TRACKS array and audio elements for chapters.html
  window.addEventListener('DOMContentLoaded', function() {
    // Get current story from URL or default
    const qp = new URLSearchParams(location.search);
    const currentStory = qp.get('story') || 'another-sky';

    const adminTracks = getAdminTracks(currentStory);

    // Build audio elements dynamically
    const audioContainer = document.createElement('div');
    audioContainer.style.display = 'none';
    audioContainer.id = 'dynamic-audio-tracks';

    const dynamicTracks = adminTracks.map((t, i) => {
      const audio = document.createElement('audio');
      audio.id = 'track-dynamic-' + i;
      audio.src = t.path;
      audio.volume = t.volume || 0.6;
      audio.preload = 'none';
      audioContainer.appendChild(audio);
      return { el: audio, name: t.name || t.display || 'TRACK '+(i+1), display: t.display || t.name };
    });

    document.body.appendChild(audioContainer);

    // Override the cassette player globals if they exist
    if (typeof window.TRACKS !== 'undefined') {
      window.TRACKS = dynamicTracks;
    } else {
      // Store for when cassette player initializes
      window._pendingTracks = dynamicTracks;
    }

    // Update cassette display name list
    if (document.getElementById('cass-track-name')) {
      const updateCassDisplay = () => {
        const idx = window.cassIdx || 0;
        const tracks = window.TRACKS || dynamicTracks;
        if (tracks[idx]) {
          const nameEl = document.getElementById('cass-track-name');
          if (nameEl) nameEl.textContent = tracks[idx].name || tracks[idx].display || 'TRACK';
        }
      };
      setTimeout(updateCassDisplay, 500);
    }
  });
})();
