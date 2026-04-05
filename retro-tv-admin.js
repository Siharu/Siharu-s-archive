// retro-tv-admin.js — Auto-loads videos from admin panel localStorage
// Videos added via admin panel are auto-detected here

(function() {
  'use strict';

  // Default built-in videos (fallback if no admin videos set)
  const DEFAULT_VIDEOS = [];

  async function getAdminVideos() {
    try {
      const vids = await loadRetroTVVideos();
      if (Array.isArray(vids) && vids.length > 0) return vids;
    } catch(e) {}
    return DEFAULT_VIDEOS;
  }

  function buildYTUrl(id) {
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&controls=0&loop=1&playlist=${id}`;
  }

  let currentIdx = 0;
  let tvOpen = false;
  let videosList = []; // Cache for prev/next navigation

  function initRetroTV() {
    const tv = document.getElementById('retro-tv');
    const fsContainer = document.getElementById('tv-fullscreen');
    if (!tv || !fsContainer) return;

    // Override click to show video player
    const oldClick = tv.onclick;
    tv.onclick = null;

    tv.addEventListener('click', openRetroTV);
    const closeBtn = document.getElementById('tv-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeRetroTV);

    // Build fullscreen container with proper iframe
    if (!document.getElementById('retro-tv-player')) {
      const player = document.createElement('div');
      player.id = 'retro-tv-player';
      player.style.cssText = `
        position: fixed;
        inset: 0;
        background: #000;
        z-index: 9100;
        display: none;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      `;
      player.innerHTML = `
        <div id="retv-shell" style="position:relative;width:min(900px,95vw);aspect-ratio:16/9;">
          <iframe id="retv-iframe" style="width:100%;height:100%;border:2px solid #330000;background:#000;" allowfullscreen allow="autoplay; encrypted-media; fullscreen"></iframe>
          <div id="retv-overlay" style="position:absolute;bottom:0;left:0;right:0;padding:16px 20px;background:linear-gradient(transparent,rgba(0,0,0,0.9));pointer-events:none;">
            <div id="retv-title" style="font-family:'Space Mono',monospace;font-size:11px;color:#cc0000;letter-spacing:2px;"></div>
            <div id="retv-cat" style="font-family:'Space Mono',monospace;font-size:9px;color:#440000;letter-spacing:1px;margin-top:3px;"></div>
          </div>
          <button id="retv-close" style="position:absolute;top:12px;right:12px;background:transparent;border:1px solid #550000;color:#880000;font-family:'Space Mono',monospace;font-size:11px;padding:6px 14px;cursor:pointer;letter-spacing:2px;z-index:10;" onmouseover="this.style.color='#ff0000'" onmouseout="this.style.color='#880000'">✕ CLOSE</button>
          <button id="retv-prev" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);background:rgba(0,0,0,0.7);border:1px solid #330000;color:#660000;font-family:'Space Mono',monospace;font-size:14px;padding:8px 12px;cursor:pointer;" onmouseover="this.style.color='#cc0000'" onmouseout="this.style.color='#660000'">◀</button>
          <button id="retv-next" style="position:absolute;right:52px;top:50%;transform:translateY(-50%);background:rgba(0,0,0,0.7);border:1px solid #330000;color:#660000;font-family:'Space Mono',monospace;font-size:14px;padding:8px 12px;cursor:pointer;" onmouseover="this.style.color='#cc0000'" onmouseout="this.style.color='#660000'">▶</button>
        </div>
        <div id="retv-playlist" style="display:flex;gap:10px;margin-top:14px;max-width:min(900px,95vw);overflow-x:auto;padding:4px;"></div>
      `;
      document.body.appendChild(player);

      document.getElementById('retv-close').addEventListener('click', closeRetroTV);
      document.getElementById('retv-prev').addEventListener('click', prevVideo);
      document.getElementById('retv-next').addEventListener('click', nextVideo);
      player.addEventListener('click', e => { if(e.target===player) closeRetroTV(); });
    }
  }

  async function openRetroTV() {
    // Wait for Supabase to be ready if not already
    if (!window.sb) {
      await new Promise(resolve => window.addEventListener('supabase-config-ready', resolve, { once: true }));
    }
    
    const videos = await getAdminVideos();
    if (!videos.length) {
      // Show "no videos" message
      showNoVideos();
      return;
    }
    videosList = videos; // Cache for navigation
    tvOpen = true;
    currentIdx = 0;
    buildPlaylist(videos);
    playVideo(videos, 0);
    document.getElementById('retro-tv-player').style.display = 'flex';
    // Hide original fullscreen
    const orig = document.getElementById('tv-fullscreen');
    if(orig) orig.classList.remove('visible');
  }

  function closeRetroTV() {
    tvOpen = false;
    const player = document.getElementById('retro-tv-player');
    const iframe = document.getElementById('retv-iframe');
    if (player) player.style.display = 'none';
    if (iframe) iframe.src = '';
  }

  function playVideo(videos, idx) {
    if (!videos.length) return;
    currentIdx = ((idx % videos.length) + videos.length) % videos.length;
    const v = videos[currentIdx];
    const iframe = document.getElementById('retv-iframe');
    const titleEl = document.getElementById('retv-title');
    const catEl = document.getElementById('retv-cat');

    if (v.type === 'youtube') {
      iframe.src = buildYTUrl(v.id);
    } else {
      iframe.src = v.id; // direct URL
    }

    if (titleEl) titleEl.textContent = v.title || '';
    if (catEl) catEl.textContent = (v.category || '') + (v.desc ? ' · ' + v.desc : '');

    // Update playlist highlights
    document.querySelectorAll('.retv-pl-item').forEach((el, i) => {
      el.style.borderColor = i === currentIdx ? '#cc0000' : '#220000';
      el.style.opacity = i === currentIdx ? '1' : '0.5';
    });
  }

  function prevVideo() {
    playVideo(videosList, currentIdx - 1);
  }

  function nextVideo() {
    playVideo(videosList, currentIdx + 1);
  }

  function buildPlaylist(videos) {
    const pl = document.getElementById('retv-playlist');
    if (!pl) return;
    pl.innerHTML = videos.map((v, i) => `
      <div class="retv-pl-item" onclick="window._retvPlay(${i})" style="
        flex-shrink:0;width:120px;cursor:pointer;border:1px solid #220000;
        background:#050000;transition:all 0.15s;
      ">
        ${v.type === 'youtube' ? `<img src="https://img.youtube.com/vi/${v.id}/mqdefault.jpg" style="width:100%;display:block;" loading="lazy" onerror="this.style.display='none'"/>` : '<div style="height:67px;background:#0a0000;display:flex;align-items:center;justify-content:center;font-size:20px;">🎬</div>'}
        <div style="padding:5px 7px;font-family:Space Mono,monospace;font-size:8px;color:#550000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${v.title}</div>
      </div>
    `).join('');

    window._retvPlay = (i) => playVideo(videos, i);
  }

  function showNoVideos() {
    // Show in original TV fullscreen
    const orig = document.getElementById('tv-fullscreen');
    if (orig) {
      orig.classList.add('visible');
      const canvas = document.getElementById('tv-fullscreen-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        canvas.width = 800; canvas.height = 500;
        ctx.fillStyle = '#000';
        ctx.fillRect(0,0,800,500);
        ctx.fillStyle = '#330000';
        ctx.font = '14px Space Mono';
        ctx.textAlign = 'center';
        ctx.fillText('NO SIGNAL — Add videos via Admin Panel → Media → Retro TV Videos', 400, 250);
      }
    }
  }

  // Wait for DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRetroTV);
  } else {
    initRetroTV();
  }
})();
