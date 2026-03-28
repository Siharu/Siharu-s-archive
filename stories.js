function handleStoryClick(card) {
    const box = card.querySelector('.synopsis-box');
    const rainContainer = card.querySelector('.rain-container');

    if (box.style.display === 'none' || box.style.display === '') {
        box.style.display = 'block';

        // Generate heavy storm rain for Another Sky
        if (rainContainer) {
            rainContainer.innerHTML = '';
            const isDay = document.body.classList.contains('light-mode');
            const dropCount = 90;

            for (let i = 0; i < dropCount; i++) {
                const drop = document.createElement('div');
                drop.className = 'drop';

                // Random horizontal start position spread wide so diagonal drops enter naturally
                drop.style.left = (Math.random() * 110 - 10) + '%';

                // Height: long streaks for heavy rain feel
                const height = Math.random() * 30 + 20;
                drop.style.height = height + 'px';

                // Width: slightly thicker for storm
                drop.style.width = (Math.random() * 1.2 + 0.8) + 'px';

                // Opacity variation
                drop.style.opacity = (Math.random() * 0.4 + 0.55).toString();

                // Speed: fast for heavy storm (0.3s–0.7s)
                const duration = (Math.random() * 0.4 + 0.3).toFixed(2);
                drop.style.animationDuration = duration + 's';

                // Stagger start so they don't all begin at once
                drop.style.animationDelay = (Math.random() * -2).toFixed(2) + 's';

                // How far each drop travels horizontally (wind push)
                // Day mode gets more wind
                const windX = isDay
                    ? (Math.random() * 60 + 60)   // 60–120px horizontal in day
                    : (Math.random() * 40 + 40);   // 40–80px in night
                drop.style.setProperty('--wind-x', windX + 'px');

                // Vertical travel distance — enough to clear the box
                drop.style.setProperty('--fall-y', (Math.random() * 200 + 700) + 'px');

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

    // Rebuild rain if a story is open — so wind/colour updates immediately
    document.querySelectorAll('.synopsis-box').forEach(box => {
        if (box.style.display === 'block') {
            const rainContainer = box.querySelector('.rain-container');
            if (!rainContainer) return;

            rainContainer.innerHTML = '';
            const dropCount = 90;

            for (let i = 0; i < dropCount; i++) {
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

                const windX = isLight
                    ? (Math.random() * 60 + 60)
                    : (Math.random() * 40 + 40);
                drop.style.setProperty('--wind-x', windX + 'px');
                drop.style.setProperty('--fall-y', (Math.random() * 200 + 700) + 'px');

                rainContainer.appendChild(drop);
            }
        }
    });
});
