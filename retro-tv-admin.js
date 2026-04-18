// retro-tv-admin.js — Auto-loads videos from Supabase (admin panel)
// FIXED: When no videos exist, shows TV static instead of "add videos" instructions
// Users should never see admin instructions

(function() {
  'use strict';

  async function getAdminVideos() {
    if (!window.sb) {
      await new Promise(resolve => {
        if (window.SUPABASE_URL && window.SUPABASE_ANON) return resolve();
        window.addEventListener('supabase-config-ready', () => resolve(), { once: true });
        setTimeout(resolve, 8000);
      });
    }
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
  let staticAnimId = null;

  // Draw TV static on a canvas element
  function drawTVStatic(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const t = parseInt(document.documentElement.getAttribute('data-theme') || '1');
    const colors = {1:[180,0,0],2:[200,0,30],3:[200,144,42],4:[0,245,255]};
    const rgb = colors[t] || colors[1];

    function draw() {
      const w = canvas.offsetWidth || canvas.width || 300;
      const h = canvas.offsetHeight || canvas.height || 225;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;

      const imgData = ctx.createImageData(w, h);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() > 0.5 ? Math.floor(Math.random() * 80) : 0;
        d[i]   = v ? Math.min(v + 40, rgb[0]) : 0;
        d[i+1] = v ? Math.min(v * 0.3, Math.max(rgb[1] * 0.3, 1)) : 0;
        d[i+2] = v ? Math.min(v * 0.3, Math.max(rgb[2] * 0.3, 1)) : 0;
        d[i+3] = 225;
      }
      ctx.putImageData(imgData, 0, 0);
      staticAnimId = requestAnimationFrame(draw);
    }
    draw();
    return () => { if (staticAnimId) cancelAnimationFrame(staticAnimId); };
  }

  function stopStatic() {
    if (staticAnimId) { cancelAnimationFrame(staticAnimId); staticAnimId = null; }
  }

  function initRetroTV() {
    const tv = document.getElementById('retro-tv');
    if (!tv) return;

    tv.onclick = function(e) {
      e.stopPropagation();
      openRetroTV();
    };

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
          <canvas id="retv-static-canvas" style="width:100%;height:100%;position:absolute;top:0;left:0;display:none;"></canvas>
          <div id="retv-overlay" style="position:absolute;bottom:0;left:0;right:0;padding:16px 20px;background:linear-gradient(transparent,rgba(0,0,0,0.9));pointer-events:none;">
            <div id="retv-title" style="font-family:'Space Mono',monospace;font-size:11px;color:#cc0000;letter-spacing:2px;"></div>
            <div id="retv-cat" style="font-family:'Space Mono',monospace;font-size:9px;color:#440000;letter-spacing:1px;margin-top:3px;"></div>
          </div>
          <button id="retv-close" style="position:absolute;top:12px;right:12px;background:transparent;border:1px solid #550000;color:#880000;font-family:'Space Mono',monospace;font-size:11px;padding:6px 14px;cursor:pointer;letter-spacing:2px;z-index:10;" onmouseover="this.style.color='#ff0000'" onmouseout="this.style.color='#880000'">✕ CLOSE</button>
          <button id="retv-prev" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);background:rgba(0,0,0,0.7);border:1px solid #330000;color:#660000;font-family:'Space Mono',monospace;font-size:14px;padding:8px 12px;cursor:pointer;display:none;" onmouseover="this.style.color='#cc0000'" onmouseout="this.style.color='#660000'">◀</button>
          <button id="retv-next" style="position:absolute;right:52px;top:50%;transform:translateY(-50%);background:rgba(0,0,0,0.7);border:1px solid #330000;color:#660000;font-family:'Space Mono',monospace;font-size:14px;padding:8px 12px;cursor:pointer;display:none;" onmouseover="this.style.color='#cc0000'" onmouseout="this.style.color='#660000'">▶</button>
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

  window.openRetroTV = async function() {
    const player = document.getElementById('retro-tv-player');
    if (!player) return;

    player.style.display = 'flex';
    tvOpen = true;

    const iframe = document.getElementById('retv-iframe');
    const staticCanvas = document.getElementById('retv-static-canvas');
    const titleEl = document.getElementById('retv-title');
    const catEl = document.getElementById('retv-cat');
    const prevBtn = document.getElementById('retv-prev');
    const nextBtn = document.getElementById('retv-next');

    // Show loading state with static immediately
    if (iframe) iframe.style.display = 'none';
    if (staticCanvas) {
      staticCanvas.style.display = 'block';
      drawTVStatic(staticCanvas);
    }
    if (titleEl) { titleEl.textContent = 'SIGNAL SEARCHING...'; titleEl.style.color = '#440000'; }
    if (catEl) catEl.textContent = '88.7 FM · NODE 09';

    const videos = await getAdminVideos();

    if (!videos.length) {
      // No videos: show static with "NO SIGNAL" label — do NOT show admin instructions
      if (titleEl) { titleEl.textContent = 'NO SIGNAL'; titleEl.style.color = '#330000'; }
      if (catEl) catEl.textContent = '88.7 FM · DEAD AIR';
      // Keep showing static — users see TV static, not instructions
      return;
    }

    // Videos available — stop static and play video
    stopStatic();
    if (staticCanvas) staticCanvas.style.display = 'none';
    if (iframe) iframe.style.display = 'block';
    if (prevBtn) prevBtn.style.display = videos.length > 1 ? 'block' : 'none';
    if (nextBtn) nextBtn.style.display = videos.length > 1 ? 'block' : 'none';

    videosList = videos;
    currentIdx = 0;
    buildPlaylist(videos);
    playVideo(videos, 0);

    // Hide original fullscreen if open
    const orig = document.getElementById('tv-fullscreen');
    if (orig) orig.classList.remove('visible');
  };

  function closeRetroTV() {
    tvOpen = false;
    stopStatic();
    const player = document.getElementById('retro-tv-player');
    const iframe = document.getElementById('retv-iframe');
    const staticCanvas = document.getElementById('retv-static-canvas');
    if (player) player.style.display = 'none';
    if (iframe) { iframe.src = ''; iframe.style.display = 'none'; }
    if (staticCanvas) staticCanvas.style.display = 'none';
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

    if (titleEl) { titleEl.textContent = v.title || ''; titleEl.style.color = '#cc0000'; }
    if (catEl) catEl.textContent = (v.category || '') + (v.desc ? ' · ' + v.desc : '');

    document.querySelectorAll('.retv-pl-item').forEach((el, i) => {
      el.style.borderColor = i === currentIdx ? '#cc0000' : '#220000';
      el.style.opacity = i === currentIdx ? '1' : '0.5';
    });
  }

  function prevVideo() { if (videosList.length) playVideo(videosList, currentIdx - 1); }
  function nextVideo() { if (videosList.length) playVideo(videosList, currentIdx + 1); }

  function buildPlaylist(videos) {
    const pl = document.getElementById('retv-playlist');
    if (!pl) return;
    pl.innerHTML = videos.map((v, i) => `
      <div class="retv-pl-item" onclick="window._retvPlay(${i})" style="
        flex-shrink:0;width:120px;cursor:pointer;border:1px solid #220000;
        background:#050000;transition:all 0.15s;
      ">
        ${v.type === 'youtube' ? `<img src="https://img.youtube.com/vi/${v.id}/mqdefault.jpg" style="width:100%;display:block;" loading="lazy" onerror="this.style.display='none'"/>` : '<div style="height:67px;background:#0a0000;display:flex;align-items:center;justify-content:center;font-size:20px;">📺</div>'}
        <div style="padding:5px 7px;font-family:Space Mono,monospace;font-size:8px;color:#550000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${v.title || 'SIGNAL'}</div>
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
