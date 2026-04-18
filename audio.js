// Dynamic audio track loading — detects all wncore-audio-track elements
let AUDIO_TRACKS = [];
let currentTrack = 0;

function loadAudioTracksFromDOM() {
    const audioElements = document.querySelectorAll('audio.wncore-audio-track');
    AUDIO_TRACKS = [];
    audioElements.forEach((el) => {
        const filename = el.src.split('/').pop();
        const displayName = filename
            .replace(/\.mp3$/i, '')
            .replace(/_/g, ' ')
            .replace(/^(\w)/, ch => ch.toUpperCase());
        AUDIO_TRACKS.push({ el: el, name: displayName });
        el.volume = 0.6;
    });
    return AUDIO_TRACKS;
}

function updateRadioIndicator(isPlaying) {
    const indicator = document.getElementById('radio-indicator');
    if (indicator) {
        if (isPlaying) {
            indicator.classList.remove('offline');
            indicator.classList.add('online');
            indicator.innerText = '● ON AIR';
        } else {
            indicator.classList.remove('online');
            indicator.classList.add('offline');
            indicator.innerText = '○ OFFLINE';
        }
    }
}

function updateTrackDisplay() {
    const trackDisplay = document.getElementById('current-track-display');
    if (trackDisplay && AUDIO_TRACKS[currentTrack]) {
        trackDisplay.innerText = AUDIO_TRACKS[currentTrack].name;
    }
}

function playAnotherSkyAudio() {
    if (AUDIO_TRACKS.length === 0) {
        loadAudioTracksFromDOM();
    }
    if (AUDIO_TRACKS.length > 0 && AUDIO_TRACKS[currentTrack]) {
        const activeTrack = AUDIO_TRACKS[currentTrack].el;
        activeTrack.play();
        updateRadioIndicator(true);
        updateTrackDisplay();
    }
}

function togglePlayback() {
    if (AUDIO_TRACKS.length === 0) {
        loadAudioTracksFromDOM();
    }
    if (AUDIO_TRACKS.length === 0 || !AUDIO_TRACKS[currentTrack]) return;
    const activeTrack = AUDIO_TRACKS[currentTrack].el;
    if (activeTrack.paused) {
        activeTrack.play();
        updateRadioIndicator(true);
    } else {
        activeTrack.pause();
        updateRadioIndicator(false);
    }
}

function switchTrack() {
    if (AUDIO_TRACKS.length === 0) {
        loadAudioTracksFromDOM();
    }
    AUDIO_TRACKS.forEach(t => {
        t.el.pause();
        t.el.currentTime = 0;
    });
    currentTrack = (currentTrack + 1) % AUDIO_TRACKS.length;
    if (AUDIO_TRACKS[currentTrack]) {
        AUDIO_TRACKS[currentTrack].el.play();
    }
    
    updateTrackDisplay();
    updateRadioIndicator(true);
}

function stopAnotherSkyAudio() {
    if (AUDIO_TRACKS.length === 0) {
        loadAudioTracksFromDOM();
    }
    AUDIO_TRACKS.forEach(t => {
        t.el.pause();
        t.el.currentTime = 0;
    });
    updateRadioIndicator(false);
}

// ══════════════════════════════════════════════════════════════
// IDEA 2: Idle ambient audio trigger (90s of no interaction)
// ══════════════════════════════════════════════════════════════
(function idleAmbience() {
  let idleTimer, ambienceEl;
  const IDLE_MS = 90000;
  function resetIdle() {
    clearTimeout(idleTimer);
    if (ambienceEl) { ambienceEl.pause(); ambienceEl.currentTime = 0; }
    idleTimer = setTimeout(playAmbience, IDLE_MS);
  }
  function playAmbience() {
    if (document.hidden) return;
    if (!ambienceEl) {
      ambienceEl = new Audio('audio/Another_Sky_WWIII_Lament.mp3');
      ambienceEl.volume = 0.04;
      ambienceEl.loop = false;
    }
    ambienceEl.play().catch(() => {});
  }
  ['mousemove','keydown','scroll','touchstart','click'].forEach(ev => {
    document.addEventListener(ev, resetIdle, { passive: true });
  });
  resetIdle();
})();
