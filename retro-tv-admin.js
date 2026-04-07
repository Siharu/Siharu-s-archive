// retro-tv-admin.js — Auto-loads videos from Supabase (admin panel)
// Videos added via admin panel are auto-detected here

(function() {
  'use strict';

  async function getAdminVideos() {
    // Wait for Supabase to be ready
    if (!window.sb) {
      await new Promise(resolve => {
        if (window.SUPABASE_URL && window.SUPABASE_ANON) return resolve();
        window.addEventListener('supabase-config-ready', () => resolve(), { once: true });
        setTimeout(resolve, 8000);
      });
    }
    // Create sb if needed
    if (!window.sb && window.SUPABASE_URL && window.SUPABASE_ANON && window.supabase) {
      window.sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON);
    }

    try {
      if (!window.sb) return [];
      const { data, error } = await window.sb.from('media_videos').select('*').order('created_at', { ascending: true });
      if (error || !data || !data.length) return [];
      return data.map(v => ({
        type:     v.type || 'youtube',
        id:       v.vid_id,
        title:    v.title,
        category: v.category || 'General',
        desc:     v.description || '',
      }));
    } catch(e) {
      console.warn('[RetroTV] Error loading videos:', e.message);
      return [];
    }
  }

  function buildYTUrl(id) {
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&controls=0&loop=1&playlist=${id}`;
  }

  let currentIdx = 0;
  let tvOpen = false;
  let videosList = [];

  function initRetroTV() {
    const tv = document.getElementById('retro-tv');
    if (!tv) return;

    tv.onclick = null;
    tv.addEventListener('click', openRetroTV);

    const closeBtn = document.getElementById('tv-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeRetroTV);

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
        <div id="retv-empty" style="display:none;color:#440000;font-family:'Space Mono',monospace;font-size:12px;text-align:center;padding:40px;letter-spacing:2px;">NO SIGNAL — Add videos via Admin Panel → Media → Retro TV Videos</div>
      `;
      document.body.appendChild(player);

      document.getElementById('retv-close').addEventListener('click', closeRetroTV);
      document.getElementById('retv-prev').addEventListener('click', prevVideo);
      document.getElementById('retv-next').addEventListener('click', nextVideo);
      player.addEventListener('click', e => { if(e.target===player) closeRetroTV(); });
    }
  }

  async function openRetroTV() {
    const player = document.getElementById('retro-tv-player');
    if (!player) return;

    // Show player immediately with loading state
    player.style.display = 'flex';
    const iframe = document.getElementById('retv-iframe');
    const empty = document.getElementById('retv-empty');
    const shell = document.getElementById('retv-shell');

    if (iframe) iframe.style.display = 'none';
    if (empty) empty.style.display = 'none';

    // Show loading
    const titleEl = document.getElementById('retv-title');
    if (titleEl) titleEl.textContent = 'LOADING SIGNAL...';

    const videos = await getAdminVideos();

    if (!videos.length) {
      if (iframe) iframe.style.display = 'none';
      if (empty) empty.style.display = 'block';
      if (shell) shell.style.display = 'none';
      return;
    }

    if (shell) shell.style.display = 'block';
    if (iframe) iframe.style.display = 'block';

    tvOpen = true;
    videosList = videos;
    currentIdx = 0;
    buildPlaylist(videos);
    playVideo(videos, 0);

    // Hide original fullscreen if open
    const orig = document.getElementById('tv-fullscreen');
    if (orig) orig.classList.remove('visible');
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

    if (iframe) {
      if (v.type === 'youtube') {
        iframe.src = buildYTUrl(v.id);
      } else {
        iframe.src = v.id;
      }
    }

    if (titleEl) titleEl.textContent = v.title || '';
    if (catEl) catEl.textContent = (v.category || '') + (v.desc ? ' · ' + v.desc : '');

    document.querySelectorAll('.retv-pl-item').forEach((el, i) => {
      el.style.borderColor = i === currentIdx ? '#cc0000' : '#220000';
      el.style.opacity = i === currentIdx ? '1' : '0.5';
    });
  }

  function prevVideo() { playVideo(videosList, currentIdx - 1); }
  function nextVideo() { playVideo(videosList, currentIdx + 1); }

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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRetroTV);
  } else {
    initRetroTV();
  }
})();
