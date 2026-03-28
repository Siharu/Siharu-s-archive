const trackLament = document.getElementById('track-lament');
const trackKage = document.getElementById('track-kage');
const trackEchoes = document.getElementById('track-echoes');
let currentTrack = 0;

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
    const trackNames = ['LAMENT', 'KAGE', 'ECHOES'];
    const trackDisplay = document.getElementById('current-track-display');
    if (trackDisplay) {
        trackDisplay.innerText = trackNames[currentTrack];
    }
}

function playAnotherSkyAudio() {
    if (trackLament && trackKage && trackEchoes) {
        trackLament.volume = 0.6;
        trackKage.volume = 0.6;
        trackEchoes.volume = 0.6;
        const activeTrack = [trackLament, trackKage, trackEchoes][currentTrack];
        activeTrack.play();
        updateRadioIndicator(true);
        updateTrackDisplay();
    }
}

function togglePlayback() {
    const activeTrack = [trackLament, trackKage, trackEchoes][currentTrack];
    if (activeTrack.paused) {
        activeTrack.play();
        updateRadioIndicator(true);
    } else {
        activeTrack.pause();
        updateRadioIndicator(false);
    }
}

function switchTrack() {
    [trackLament, trackKage, trackEchoes].forEach(t => {
        t.pause();
        t.currentTime = 0;
    });
    currentTrack = (currentTrack + 1) % 3;
    const activeTrack = [trackLament, trackKage, trackEchoes][currentTrack];
    activeTrack.play();
    
    updateTrackDisplay();
    updateRadioIndicator(true);
}

function stopAnotherSkyAudio() {
    [trackLament, trackKage, trackEchoes].forEach(t => {
        t.pause();
        t.currentTime = 0;
    });
    updateRadioIndicator(false);
}
