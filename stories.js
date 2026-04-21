// ── Shared rain builder — used by handleStoryClick and theme toggle ──
function buildRainDrops(container, isLight) {
    container.innerHTML = '';
    for (let i = 0; i < 90; i++) {
        const drop = document.createElement('div');
        drop.className = 'drop';
        drop.style.left = (Math.random() * 110 - 10) + '%';
        const height = Math.random() * 30 + 20;
        drop.style.height = height + 'px';
        drop.style.width = (Math.random() * 1.2 + 0.8) + 'px';
        drop.style.opacity = (Math.random() * 0.4 + 0.55).toString();
        const duration = (Math.random() * 0.4 + 0.3).toFixed(2);
        drop.style.animationDuration = duration + 's';
        drop.style.animationDelay = (Math.random() * -2).toFixed(2) + 's';
        const windX = isLight ? (Math.random() * 60 + 60) : (Math.random() * 40 + 40);
        drop.style.setProperty('--wind-x', windX + 'px');
        drop.style.setProperty('--fall-y', (Math.random() * 200 + 700) + 'px');
        container.appendChild(drop);
    }
}

function handleStoryClick(card) {
    const box = card.querySelector('.synopsis-box');
    const rainContainer = card.querySelector('.rain-container');

    if (box.style.display === 'none' || box.style.display === '') {
        box.style.display = 'block';
        if (rainContainer) {
            buildRainDrops(rainContainer, document.body.classList.contains('light-mode'));
        }
        if (typeof playAnotherSkyAudio === "function") playAnotherSkyAudio();
    } else {
        box.style.display = 'none';
        if (rainContainer) rainContainer.innerHTML = '';
        if (typeof stopAnotherSkyAudio === "function") stopAnotherSkyAudio();
    }
}

// readChapters — navigation fallback (main nav uses inline onclick buttons)
function readChapters(synopsisBox) {
    const storyId = synopsisBox?.closest('[data-story]')?.getAttribute('data-story') || 'another-sky';
    window.location.href = 'chapters.html?story=' + storyId;
}

function goHome() {
    window.location.href = 'index.html';
}

// Theme Toggle
const themeToggle = document.getElementById('theme-toggle');
const savedTheme = localStorage.getItem('theme') || 'dark';

if (savedTheme === 'light') {
    document.body.classList.add('light-mode');
}

themeToggle.addEventListener('click', () => {
    document.body.classList.add('tv-glitch');
    setTimeout(() => document.body.classList.remove('tv-glitch'), 400);

    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');

    // Rebuild rain if a story is open
    document.querySelectorAll('.synopsis-box').forEach(box => {
        if (box.style.display === 'block') {
            const rainContainer = box.querySelector('.rain-container');
            if (rainContainer) buildRainDrops(rainContainer, isLight);
        }
    });
});
