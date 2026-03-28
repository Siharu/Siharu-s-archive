function handleStoryClick(card) {
    const box = card.querySelector('.synopsis-box');
    const rainContainer = card.querySelector('.rain-container');

    if (box.style.display === 'none' || box.style.display === '') {
        // UI Toggle
        box.style.display = 'block';

        // Generate Rain for Another Sky
        if (rainContainer) {
            for(let i = 0; i < 45; i++) {
                const drop = document.createElement('div');
                drop.className = 'drop';
                drop.style.left = Math.random() * 100 + '%';
                drop.style.width = (Math.random() * 2 + 1) + 'px';
                drop.style.height = (Math.random() * 8 + 12) + 'px';
                drop.style.opacity = Math.random() * 0.5 + 0.4;
                drop.style.animationDuration = (Math.random() * 1 + 2) + 's, ' + (Math.random() * 3 + 2) + 's, ' + (Math.random() * 2 + 1) + 's';
                drop.style.animationDelay = Math.random() * 2 + 's, ' + Math.random() * 0.5 + 's, ' + Math.random() * 0.5 + 's';
                drop.style.setProperty('--wind-drift', (Math.random() * 40 - 20) + 'px');
                rainContainer.appendChild(drop);
            }
        }

        if (typeof playAnotherSkyAudio === "function") playAnotherSkyAudio();
    } else {
        box.style.display = 'none';
        if (rainContainer) rainContainer.innerHTML = '';
        if (typeof stopAnotherSkyAudio === "function") stopAnotherSkyAudio();
    }
}

function readChapters(synopsisBox) {
    alert('Drifters are on their way...');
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
});
