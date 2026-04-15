// admin-currentnews-auto.js
// Adds to admin.html: manual refresh + auto-refresh buttons for currentnews-globe.js
// Drop this script AFTER admin-fixes.js in admin.html
// Adds a new "GLOBE AUTO-UPDATE" section to the Globe & Map sidebar panel

(function AdminCurrentNewsAuto() {
  'use strict';

  // ── CONFIG ────────────────────────────────────────────────────
  const AUTO_INTERVAL_MINUTES = 15; // How often auto-refresh runs
  let autoRefreshTimer = null;
  let autoRefreshActive = false;
  let refreshCount = 0;

  // ── INJECT UI INTO GLOBE SECTION ─────────────────────────────
  function injectUI() {
    // Find the globe section to inject into
    const globeSection = document.getElementById('sec-globe-locations')
      || document.getElementById('sec-globe-broadcast')
      || document.querySelector('[id^="sec-globe"]');

    if (!globeSection) {
      console.warn('[AdminNewsAuto] Globe section not found, retrying...');
      setTimeout(injectUI, 1000);
      return;
    }

    // Inject before the first panel in the globe section
    const firstPanel = globeSection.querySelector('.panel');
    if (!firstPanel) return;

    const autoPanel = document.createElement('div');
    autoPanel.className = 'panel';
    autoPanel.id = 'currentnews-auto-panel';
    autoPanel.innerHTML = `
      <div class="panel-title">🌐 CURRENTNEWS GLOBE — AUTO-UPDATE CONTROL</div>
      <div class="alert-strip green" id="cn-status-strip">
        ⚡ Globe news auto-update: <b id="cn-auto-status">INACTIVE</b>
        &nbsp;|&nbsp; Refreshes every ${AUTO_INTERVAL_MINUTES} min
        &nbsp;|&nbsp; Last updated: <span id="cn-last-updated">never</span>
        &nbsp;|&nbsp; Runs: <span id="cn-run-count">0</span>
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;align-items:center;">
        <button class="btn btn-green" id="cn-manual-btn" onclick="currentNewsManualRefresh()">
          🔄 MANUAL REFRESH NOW
        </button>
        <button class="btn btn-red" id="cn-auto-start-btn" onclick="currentNewsAutoStart()">
          ▶ START AUTO (${AUTO_INTERVAL_MINUTES}min)
        </button>
        <button class="btn" id="cn-auto-stop-btn" onclick="currentNewsAutoStop()" disabled>
          ⏹ STOP AUTO
        </button>
        <select class="f-select" id="cn-interval-select" style="width:160px;" onchange="updateAutoInterval()">
          <option value="5">Every 5 min</option>
          <option value="15" selected>Every 15 min</option>
          <option value="30">Every 30 min</option>
          <option value="60">Every 60 min</option>
        </select>
      </div>

      <div class="panel-title" style="margin-top:18px;font-size:12px;">📋 REFRESH LOG</div>
      <div id="cn-log" style="
        background:var(--void);border:1px solid var(--border);
        max-height:180px;overflow-y:auto;padding:8px;
        scrollbar-width:thin;scrollbar-color:var(--blood-dim) transparent;
        font-family:var(--mono);font-size:10px;color:var(--text-dim);
      ">
        <div style="color:var(--text-dead);">Waiting for first refresh...</div>
      </div>
    `;

    globeSection.insertBefore(autoPanel, firstPanel);
    console.log('[AdminNewsAuto] UI injected into globe section ✓');
  }

  // ── ALSO ADD TO DASHBOARD QUICK COMMANDS ─────────────────────
  function injectDashboardCmd() {
    const cmdGrid = document.querySelector('.cmd-grid');
    if (!cmdGrid) return;

    const btn = document.createElement('button');
    btn.className = 'cmd-btn';
    btn.onclick = function() { nav('globe', 'locations'); setTimeout(currentNewsManualRefresh, 300); };
    btn.innerHTML = `<span class="cmd-icon">🌐</span><span class="cmd-label">REFRESH GLOBE</span>`;
    cmdGrid.appendChild(btn);
  }

  // ── LOG HELPER ─────────────────────────────────────────────────
  function cnLog(msg, type = 'info') {
    const log = document.getElementById('cn-log');
    if (!log) return;

    // Clear "waiting" message
    if (log.children.length === 1 && log.children[0].style.color.includes('text-dead')) {
      log.innerHTML = '';
    }

    const entry = document.createElement('div');
    const colors = { info: 'var(--text-dim)', ok: '#00cc44', err: 'var(--blood-hot)', warn: 'var(--ember)' };
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    entry.style.cssText = `color:${colors[type]||colors.info};padding:2px 0;border-bottom:1px solid rgba(50,0,0,0.2);`;
    entry.textContent = `[${ts}] ${msg}`;
    log.prepend(entry);

    // Keep max 30 entries
    while (log.children.length > 30) log.removeChild(log.lastChild);
  }

  // ── UPDATE STATUS DISPLAY ──────────────────────────────────────
  function updateStatusDisplay() {
    const statusEl = document.getElementById('cn-auto-status');
    const stripEl = document.getElementById('cn-status-strip');
    const startBtn = document.getElementById('cn-auto-start-btn');
    const stopBtn = document.getElementById('cn-auto-stop-btn');
    const countEl = document.getElementById('cn-run-count');

    if (statusEl) {
      statusEl.textContent = autoRefreshActive ? 'ACTIVE' : 'INACTIVE';
      statusEl.style.color = autoRefreshActive ? '#00cc44' : 'var(--blood)';
    }
    if (stripEl) {
      stripEl.className = 'alert-strip ' + (autoRefreshActive ? 'green' : 'ember');
    }
    if (startBtn) startBtn.disabled = autoRefreshActive;
    if (stopBtn) stopBtn.disabled = !autoRefreshActive;
    if (countEl) countEl.textContent = refreshCount;
  }

  // ── CORE REFRESH FUNCTION ──────────────────────────────────────
  async function doRefresh(source = 'manual') {
    cnLog(`Starting ${source} refresh...`, 'info');

    // Method 1: Call the globe's own refresh function
    if (typeof window.refreshGlobeNews === 'function') {
      try {
        await window.refreshGlobeNews();
        refreshCount++;
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const lastEl = document.getElementById('cn-last-updated');
        if (lastEl) lastEl.textContent = now;
        updateStatusDisplay();
        cnLog(`Globe news refreshed via refreshGlobeNews() ✓`, 'ok');
        toast('🌐 Globe news updated', 'success', 2000);
        return true;
      } catch(e) {
        cnLog(`refreshGlobeNews() failed: ${e.message}`, 'err');
      }
    }

    // Method 2: Re-trigger the globe's init/load functions
    if (typeof window.initCurrentNewsGlobe === 'function') {
      try {
        await window.initCurrentNewsGlobe();
        refreshCount++;
        cnLog(`Globe re-initialized via initCurrentNewsGlobe() ✓`, 'ok');
        toast('🌐 Globe re-initialized', 'success', 2000);
        return true;
      } catch(e) {
        cnLog(`initCurrentNewsGlobe() failed: ${e.message}`, 'err');
      }
    }

    // Method 3: Fetch news from the API and push to Supabase
    if (window.sb) {
      try {
        cnLog('Fetching news via /api/news-crawler...', 'info');
        const sections = ['mystery', 'crime', 'conspiracy'];
        const section = sections[Math.floor(Math.random() * sections.length)];
        const res = await fetch(`/api/news-crawler?section=${section}`);
        const data = await res.json();

        if (data.ok && data.articles && data.articles.length) {
          // Store in Supabase broadcasts table for globe to pick up
          const article = data.articles[0];
          await window.sb.from('broadcasts').insert({
            msg: `[${article.category || section.toUpperCase()}] ${article.headline}: ${(article.body||'').substring(0,200)}`,
            channel: 'SIGNAL CHRONICLE',
            priority: 'normal',
            created_at: new Date().toISOString()
          });
          refreshCount++;
          const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const lastEl = document.getElementById('cn-last-updated');
          if (lastEl) lastEl.textContent = now;
          updateStatusDisplay();
          cnLog(`Pushed ${data.articles.length} articles to Supabase ✓`, 'ok');
          toast('🌐 Globe data updated via Supabase', 'success', 2000);
          logActivity('Globe news auto-updated: ' + section);
          return true;
        }
      } catch(e) {
        cnLog(`Supabase push failed: ${e.message}`, 'err');
      }
    }

    // Method 4: Dispatch a custom event that currentnews-globe.js can listen to
    window.dispatchEvent(new CustomEvent('wncore:globe-refresh-requested', {
      detail: { source, timestamp: Date.now() }
    }));
    cnLog('Dispatched globe-refresh-requested event', 'warn');
    toast('🌐 Refresh signal sent to globe', 'warn', 2000);
    return false;
  }

  // ── EXPORTED FUNCTIONS (called by onclick) ─────────────────────
  window.currentNewsManualRefresh = async function() {
    const btn = document.getElementById('cn-manual-btn');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ REFRESHING...'; }
    await doRefresh('manual');
    if (btn) { btn.disabled = false; btn.textContent = '🔄 MANUAL REFRESH NOW'; }
  };

  window.currentNewsAutoStart = function() {
    if (autoRefreshActive) return;
    const intervalSel = document.getElementById('cn-interval-select');
    const mins = parseInt(intervalSel?.value || '15');
    autoRefreshActive = true;
    updateStatusDisplay();
    cnLog(`Auto-refresh started — every ${mins} min`, 'ok');

    // Run immediately
    doRefresh('auto');

    // Schedule repeating
    autoRefreshTimer = setInterval(async () => {
      if (!autoRefreshActive) { clearInterval(autoRefreshTimer); return; }
      await doRefresh('auto');
    }, mins * 60 * 1000);

    logActivity('Globe auto-refresh started');
  };

  window.currentNewsAutoStop = function() {
    if (!autoRefreshActive) return;
    autoRefreshActive = false;
    if (autoRefreshTimer) { clearInterval(autoRefreshTimer); autoRefreshTimer = null; }
    updateStatusDisplay();
    cnLog('Auto-refresh stopped', 'warn');
    logActivity('Globe auto-refresh stopped');
  };

  window.updateAutoInterval = function() {
    if (autoRefreshActive) {
      currentNewsAutoStop();
      setTimeout(currentNewsAutoStart, 200);
    }
  };

  // ── LISTEN FOR GLOBE REFRESH FROM OTHER SOURCES ───────────────
  window.addEventListener('wncore:globe-refresh-done', function(e) {
    refreshCount++;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const lastEl = document.getElementById('cn-last-updated');
    if (lastEl) lastEl.textContent = now;
    updateStatusDisplay();
    cnLog(`Globe confirmed refresh ✓ (${e.detail?.source || 'external'})`, 'ok');
  });

  // ── INIT ───────────────────────────────────────────────────────
  function init() {
    // Wait for admin panel to finish booting
    setTimeout(() => {
      injectUI();
      injectDashboardCmd();
    }, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  console.log('[AdminCurrentNewsAuto] Globe auto-update controller loaded ✓');
})();
