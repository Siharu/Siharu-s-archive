// gallery-protection.js v2
// Password-protected gallery + admin caption live editing
// Admin can edit image titles/captions from the gallery page itself
// Also sync with admin panel gallery section via Supabase

(function() {
  'use strict';

  const STATIC_PASSWORD = 'jackiejackerjackingoffto991';
  const DYNAMIC_PASSWORD_KEY = 'wncore_gallery_dynamic_password';
  const ATTEMPTS_KEY = 'gallery_password_attempts';
  const MAX_ATTEMPTS = 5;
  const ADMIN_HASH_KEY = 'wncore_gallery_admin_session';

  // ── Simple hash for admin check (same as chapters.html) ───────
  function _h(s) { return [...s].reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 0); }
  const ADMIN_U_HASH = _h('theMainauthor345');
  const ADMIN_P_HASH = _h('illgetoutofthisworld275745397');

  function isGalleryAdmin() {
    const u = localStorage.getItem('chapters_admin_user') || '';
    return _h(u) === ADMIN_U_HASH;
  }

  // ── Auth checks ───────────────────────────────────────────────
  function isAuthenticated() {
    return sessionStorage.getItem('gallery_authenticated') === 'true';
  }

  function verifyPassword(input) {
    const trimmed = input.trim();
    const dynamic = localStorage.getItem(DYNAMIC_PASSWORD_KEY);
    return trimmed === STATIC_PASSWORD || (dynamic && trimmed === dynamic);
  }

  function getRemainingAttempts() {
    const attempts = parseInt(localStorage.getItem(ATTEMPTS_KEY) || '0');
    return Math.max(0, MAX_ATTEMPTS - attempts);
  }

  function recordFailedAttempt() {
    const attempts = parseInt(localStorage.getItem(ATTEMPTS_KEY) || '0');
    localStorage.setItem(ATTEMPTS_KEY, attempts + 1);
    return getRemainingAttempts();
  }

  function resetAttempts() {
    localStorage.removeItem(ATTEMPTS_KEY);
  }

  async function getRandomCatPicture() {
    try {
      const response = await fetch('https://api.thecatapi.com/v1/images/search');
      const data = await response.json();
      if (data[0]) return data[0].url;
    } catch (e) {}
    return 'https://placekitten.com/800/600?' + Math.random();
  }

  async function handleFailedAuth() {
    const options = [
      { action: async () => { const catUrl = await getRandomCatPicture(); window.location.href = catUrl; } },
      { action: () => { window.location.href = 'https://en.wikipedia.org/wiki/Dunning%E2%80%93Kruger_effect'; } },
      { action: () => { window.location.href = 'index.html'; } },
    ];
    const chosen = options[Math.floor(Math.random() * options.length)];
    await chosen.action();
  }

  // ── Password modal ────────────────────────────────────────────
  function showPasswordModal() {
    const modal = document.createElement('div');
    modal.id = 'gallery-password-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.95);display:flex;align-items:center;justify-content:center;z-index:99999;font-family:Space Mono,monospace;';
    const remaining = getRemainingAttempts();
    modal.innerHTML = `
      <div style="border:2px solid #330000;background:#000;padding:30px;max-width:400px;text-align:center;border-top:3px solid #cc0000;">
        <div style="font-size:1.2rem;color:#cc0000;letter-spacing:2px;margin-bottom:20px;font-weight:bold;">🔐 GALLERY ACCESS</div>
        <div style="font-size:0.9rem;color:#880000;margin-bottom:20px;line-height:1.6;">[AUTHORIZED PERSONALS ONLY]<br>Ask WNCORE editor SHADOW_KAGE<br>for your password via chat</div>
        <input id="gallery-password-input" type="password" placeholder="ENTER PASSWORD..."
          style="width:100%;background:#040000;border:none;border-bottom:1px solid #660000;color:#cc0000;font-family:Space Mono,monospace;padding:10px 5px;font-size:0.9rem;outline:none;margin-bottom:20px;"/>
        <div id="gallery-password-error" style="color:#330000;font-size:0.8rem;margin-bottom:15px;min-height:16px;"></div>
        <button onclick="window.submitGalleryPassword()"
          style="width:100%;padding:12px;background:transparent;border:1px solid #440000;color:#660000;font-family:Space Mono,monospace;font-size:0.9rem;cursor:pointer;letter-spacing:1px;transition:0.2s;margin-bottom:10px;"
          onmouseover="this.style.borderColor='#cc0000';this.style.color='#cc0000'"
          onmouseout="this.style.borderColor='#440000';this.style.color='#660000'">
          ▶ VERIFY
        </button>
        <div style="font-size:0.75rem;color:#330000;letter-spacing:1px;">${remaining > 0 ? `(${remaining} attempts left)` : ''}</div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('gallery-password-input').focus();
    document.getElementById('gallery-password-input').addEventListener('keydown', e => {
      if (e.key === 'Enter') window.submitGalleryPassword();
    });
  }

  window.submitGalleryPassword = function() {
    const input = document.getElementById('gallery-password-input');
    const error = document.getElementById('gallery-password-error');
    if (verifyPassword(input.value)) {
      resetAttempts();
      sessionStorage.setItem('gallery_authenticated', 'true');
      document.getElementById('gallery-password-modal').remove();
      location.reload();
    } else {
      const remaining = recordFailedAttempt();
      if (remaining <= 0) {
        error.textContent = '// ACCESS DENIED — Redirecting...';
        setTimeout(() => handleFailedAuth(), 2000);
      } else {
        error.textContent = `// WRONG USER — ${remaining} attempts left`;
        input.value = '';
      }
    }
  };

  window.setGalleryDynamicPassword = function(password) {
    localStorage.setItem(DYNAMIC_PASSWORD_KEY, password);
  };

  // ── ADMIN CAPTION EDITOR ──────────────────────────────────────
  // Only shows if logged in as admin (same creds as chapters.html)
  // Adds an edit button to each .art-card when admin mode active

  // Load captions from Supabase gallery table (if available)
  // Falls back to localStorage for offline editing
  const CAPTIONS_KEY = 'wncore_gallery_captions';

  function loadCaptions() {
    try { return JSON.parse(localStorage.getItem(CAPTIONS_KEY) || '{}'); } catch { return {}; }
  }

  function saveCaptions(captions) {
    localStorage.setItem(CAPTIONS_KEY, JSON.stringify(captions));
  }

  function applyCaption(card, title, caption) {
    // Update the span text label
    const span = card.querySelector('span');
    if (span && title) span.textContent = title;

    // Remove old caption overlay if exists
    const oldCap = card.querySelector('.gallery-caption-overlay');
    if (oldCap) oldCap.remove();

    if (!caption) return;

    // Add caption overlay
    const overlay = document.createElement('div');
    overlay.className = 'gallery-caption-overlay';
    overlay.style.cssText = `
      position:absolute;top:0;left:0;right:0;
      background:rgba(4,0,0,0.88);color:#553333;
      font-family:'Space Mono',monospace;font-size:0.32rem;
      padding:6px 8px;line-height:1.6;letter-spacing:0.5px;
      pointer-events:none;z-index:2;
      opacity:0;transition:opacity 0.3s;
    `;
    overlay.textContent = caption;
    card.style.position = 'relative';
    card.appendChild(overlay);

    card.addEventListener('mouseenter', () => { overlay.style.opacity = '1'; });
    card.addEventListener('mouseleave', () => { overlay.style.opacity = '0'; });
  }

  async function syncCaptionsFromSupabase() {
    if (!window.sb) return;
    try {
      const { data } = await window.sb.from('gallery').select('*').order('created_at', { ascending: true });
      if (!data || !data.length) return;

      const cards = document.querySelectorAll('.art-card');
      const captions = loadCaptions();

      data.forEach(item => {
        // Match by title or path
        cards.forEach(card => {
          const span = card.querySelector('span');
          if (!span) return;
          const cardTitle = span.textContent.trim().toUpperCase();
          const itemTitle = (item.title || '').toUpperCase();
          if (cardTitle === itemTitle || (item.path && card.querySelector('img')?.src?.includes(item.path.split('/').pop()))) {
            if (item.caption) {
              captions[cardTitle] = { title: item.title, caption: item.caption };
              applyCaption(card, item.title, item.caption);
            }
          }
        });
      });

      saveCaptions(captions);
    } catch (e) {
      console.warn('[GalleryProtection] Could not sync captions:', e.message);
    }
  }

  function applyStoredCaptions() {
    const captions = loadCaptions();
    document.querySelectorAll('.art-card').forEach(card => {
      const span = card.querySelector('span');
      if (!span) return;
      const key = span.textContent.trim().toUpperCase();
      if (captions[key]) {
        applyCaption(card, captions[key].title, captions[key].caption);
      }
    });
  }

  // ── ADMIN EDIT PANEL ──────────────────────────────────────────
  function openCaptionEditor(card) {
    const span = card.querySelector('span');
    const currentTitle = span?.textContent?.trim() || '';
    const captions = loadCaptions();
    const key = currentTitle.toUpperCase();
    const currentCaption = captions[key]?.caption || '';
    const img = card.querySelector('img');
    const currentPath = img?.getAttribute('src') || '';

    const modal = document.createElement('div');
    modal.id = 'gallery-edit-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,0.96);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Space Mono,monospace;';
    modal.innerHTML = `
      <div style="width:min(480px,96vw);background:#040000;border:1px solid #440000;border-top:3px solid #cc0000;">
        <div style="padding:14px 16px;background:#080000;border-bottom:1px solid #1a0000;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:.44rem;color:#cc0000;letter-spacing:2px;">⚡ EDIT GALLERY ENTRY</span>
          <button id="gep-close" style="background:transparent;border:1px solid #330000;color:#550000;font-family:Space Mono,monospace;font-size:.38rem;padding:4px 10px;cursor:pointer;">✕</button>
        </div>
        <div style="padding:20px 18px;display:flex;flex-direction:column;gap:14px;">
          <div>
            <div style="font-size:.36rem;color:#660000;letter-spacing:2px;margin-bottom:6px;">IMAGE PATH</div>
            <input id="gep-path" type="text" value="${currentPath}"
              style="width:100%;background:#000;border:none;border-bottom:1px solid #330000;color:#886666;font-family:Space Mono,monospace;font-size:.44rem;padding:8px 6px;outline:none;letter-spacing:1px;"/>
            <div style="font-size:.28rem;color:#330000;margin-top:4px;letter-spacing:1px;">Relative path e.g. images/my_art.png</div>
          </div>
          <div>
            <div style="font-size:.36rem;color:#660000;letter-spacing:2px;margin-bottom:6px;">DISPLAY TITLE</div>
            <input id="gep-title" type="text" value="${currentTitle}"
              style="width:100%;background:#000;border:none;border-bottom:1px solid #330000;color:#cc6666;font-family:Space Mono,monospace;font-size:.44rem;padding:8px 6px;outline:none;letter-spacing:1px;"/>
          </div>
          <div>
            <div style="font-size:.36rem;color:#660000;letter-spacing:2px;margin-bottom:6px;">LORE CAPTION (hover overlay)</div>
            <textarea id="gep-caption" rows="4"
              style="width:100%;background:#000;border:1px solid #1a0000;border-left:2px solid #440000;color:#885555;font-family:Space Mono,monospace;font-size:.42rem;padding:10px;outline:none;line-height:1.7;resize:vertical;letter-spacing:.3px;"
              placeholder="Enter lore text that appears on hover...">${currentCaption}</textarea>
          </div>
          <div id="gep-status" style="font-size:.38rem;color:#440000;min-height:16px;letter-spacing:1px;"></div>
          <div style="display:flex;gap:10px;">
            <button id="gep-save" style="flex:1;padding:10px;background:transparent;border:1px solid #cc0000;color:#cc0000;font-family:Space Mono,monospace;font-size:.44rem;cursor:pointer;letter-spacing:2px;transition:.2s;"
              onmouseover="this.style.background='rgba(200,0,0,0.1)'" onmouseout="this.style.background='transparent'">
              💾 SAVE TO ARCHIVE
            </button>
            <button id="gep-delete" style="padding:10px 16px;background:transparent;border:1px solid #330000;color:#550000;font-family:Space Mono,monospace;font-size:.44rem;cursor:pointer;letter-spacing:1px;transition:.2s;"
              onmouseover="this.style.borderColor='#880000';this.style.color='#880000'" onmouseout="this.style.borderColor='#330000';this.style.color='#550000'">
              🗑 DEL
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('gep-close').onclick = () => modal.remove();
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });

    document.getElementById('gep-save').onclick = async () => {
      const newPath = document.getElementById('gep-path').value.trim();
      const newTitle = document.getElementById('gep-title').value.trim();
      const newCaption = document.getElementById('gep-caption').value.trim();
      const status = document.getElementById('gep-status');

      if (!newTitle) { status.textContent = '// Title required'; return; }

      status.textContent = 'Saving...';

      // Save to localStorage
      const captions = loadCaptions();
      const newKey = newTitle.toUpperCase();
      captions[newKey] = { title: newTitle, caption: newCaption, path: newPath };
      // Remove old key if title changed
      if (key !== newKey && captions[key]) delete captions[key];
      saveCaptions(captions);

      // Update the card in the DOM
      if (newPath && img) {
        img.src = newPath;
        img.alt = newTitle;
      }
      applyCaption(card, newTitle, newCaption);

      // Sync to Supabase if connected
      if (window.sb) {
        try {
          // Check if entry exists
          const { data: existing } = await window.sb.from('gallery').select('id').eq('title', currentTitle).limit(1);
          if (existing && existing.length) {
            await window.sb.from('gallery').update({
              title: newTitle,
              path: newPath || currentPath,
              caption: newCaption || null,
              updated_at: new Date().toISOString()
            }).eq('id', existing[0].id);
            status.textContent = '✓ Saved to Supabase';
          } else {
            await window.sb.from('gallery').insert({
              title: newTitle,
              path: newPath || currentPath,
              caption: newCaption || null,
            });
            status.textContent = '✓ Created in Supabase';
          }
        } catch (e) {
          status.textContent = '✓ Saved locally (Supabase: ' + e.message.substring(0, 30) + ')';
        }
      } else {
        status.textContent = '✓ Saved locally';
      }

      setTimeout(() => modal.remove(), 1500);
    };

    document.getElementById('gep-delete').onclick = async () => {
      if (!confirm('Delete this gallery entry?')) return;
      const captions = loadCaptions();
      delete captions[key];
      saveCaptions(captions);

      // Remove caption overlay
      const overlay = card.querySelector('.gallery-caption-overlay');
      if (overlay) overlay.remove();

      // Remove from Supabase
      if (window.sb && currentTitle) {
        try {
          await window.sb.from('gallery').delete().eq('title', currentTitle);
        } catch {}
      }

      modal.remove();
    };
  }

  function initAdminEditButtons() {
    if (!isGalleryAdmin()) return;

    // Add admin indicator bar
    const bar = document.createElement('div');
    bar.id = 'gallery-admin-bar';
    bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9000;background:#0a0000;border-bottom:1px solid #440000;padding:5px 14px;font-family:Space Mono,monospace;font-size:.32rem;color:#660000;letter-spacing:2px;display:flex;justify-content:space-between;align-items:center;';
    bar.innerHTML = `
      <span>⚡ ADMIN MODE — CLICK ANY IMAGE TO EDIT CAPTION</span>
      <button id="gab-add-new" style="background:transparent;border:1px solid #440000;color:#660000;font-family:Space Mono,monospace;font-size:.3rem;padding:3px 8px;cursor:pointer;letter-spacing:1px;"
        onmouseover="this.style.color='#cc0000'" onmouseout="this.style.color='#660000'">+ ADD NEW IMAGE</button>
    `;
    document.body.appendChild(bar);
    document.body.style.paddingTop = '28px';

    // Add edit button to each card
    document.querySelectorAll('.art-card').forEach(card => {
      card.style.position = 'relative';

      const editBtn = document.createElement('button');
      editBtn.className = 'gallery-admin-edit-btn';
      editBtn.textContent = '✎';
      editBtn.title = 'Edit this entry';
      editBtn.style.cssText = `
        position:absolute;top:6px;right:6px;z-index:100;
        background:rgba(4,0,0,0.9);border:1px solid #440000;color:#660000;
        font-family:Space Mono,monospace;font-size:.5rem;
        padding:3px 7px;cursor:pointer;transition:.15s;
        opacity:0;
      `;
      editBtn.addEventListener('mouseenter', () => { editBtn.style.color = '#cc0000'; editBtn.style.borderColor = '#cc0000'; });
      editBtn.addEventListener('mouseleave', () => { editBtn.style.color = '#660000'; editBtn.style.borderColor = '#440000'; });
      editBtn.addEventListener('click', (e) => { e.stopPropagation(); openCaptionEditor(card); });
      card.appendChild(editBtn);

      card.addEventListener('mouseenter', () => { editBtn.style.opacity = '1'; });
      card.addEventListener('mouseleave', () => { editBtn.style.opacity = '0'; });
    });

    // Add new image button
    document.getElementById('gab-add-new').addEventListener('click', () => {
      const modal = document.createElement('div');
      modal.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,0.96);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Space Mono,monospace;';
      modal.innerHTML = `
        <div style="width:min(420px,96vw);background:#040000;border:1px solid #440000;border-top:3px solid #cc0000;">
          <div style="padding:14px 16px;background:#080000;border-bottom:1px solid #1a0000;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:.44rem;color:#cc0000;letter-spacing:2px;">➕ ADD NEW IMAGE</span>
            <button onclick="this.closest('div[style]').remove()" style="background:transparent;border:1px solid #330000;color:#550000;font-family:Space Mono,monospace;font-size:.38rem;padding:4px 10px;cursor:pointer;">✕</button>
          </div>
          <div style="padding:20px 18px;display:flex;flex-direction:column;gap:12px;">
            <div>
              <div style="font-size:.36rem;color:#660000;letter-spacing:2px;margin-bottom:5px;">IMAGE PATH</div>
              <input id="gan-path" type="text" placeholder="images/new_art.png"
                style="width:100%;background:#000;border:none;border-bottom:1px solid #330000;color:#886666;font-family:Space Mono,monospace;font-size:.44rem;padding:7px 6px;outline:none;"/>
            </div>
            <div>
              <div style="font-size:.36rem;color:#660000;letter-spacing:2px;margin-bottom:5px;">TITLE</div>
              <input id="gan-title" type="text" placeholder="ARTWORK TITLE"
                style="width:100%;background:#000;border:none;border-bottom:1px solid #330000;color:#cc6666;font-family:Space Mono,monospace;font-size:.44rem;padding:7px 6px;outline:none;"/>
            </div>
            <div>
              <div style="font-size:.36rem;color:#660000;letter-spacing:2px;margin-bottom:5px;">CAPTION (optional)</div>
              <textarea id="gan-caption" rows="3"
                style="width:100%;background:#000;border:1px solid #1a0000;color:#885555;font-family:Space Mono,monospace;font-size:.42rem;padding:8px;outline:none;resize:vertical;"
                placeholder="Hover lore text..."></textarea>
            </div>
            <div id="gan-status" style="font-size:.38rem;color:#440000;min-height:14px;"></div>
            <button id="gan-save"
              style="padding:10px;background:transparent;border:1px solid #cc0000;color:#cc0000;font-family:Space Mono,monospace;font-size:.44rem;cursor:pointer;letter-spacing:2px;"
              onmouseover="this.style.background='rgba(200,0,0,0.1)'" onmouseout="this.style.background='transparent'">
              ➕ ADD TO GALLERY
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });

      document.getElementById('gan-save').onclick = async () => {
        const path = document.getElementById('gan-path').value.trim();
        const title = document.getElementById('gan-title').value.trim();
        const caption = document.getElementById('gan-caption').value.trim();
        const status = document.getElementById('gan-status');
        if (!path || !title) { status.textContent = '// Path and title required'; return; }

        status.textContent = 'Adding...';

        // Add to page DOM
        const grid = document.querySelector('.masonry-grid');
        if (grid) {
          const card = document.createElement('div');
          card.className = 'art-card';
          card.style.position = 'relative';
          card.innerHTML = `<img src="${path}" alt="${title}" loading="lazy"><span>${title}</span>`;
          grid.appendChild(card);
          if (caption) applyCaption(card, title, caption);
        }

        // Save to localStorage
        const captions = loadCaptions();
        captions[title.toUpperCase()] = { title, caption, path };
        saveCaptions(captions);

        // Save to Supabase
        if (window.sb) {
          try {
            await window.sb.from('gallery').insert({ title, path, caption: caption || null });
            status.textContent = '✓ Added to Supabase gallery';
          } catch (e) {
            status.textContent = '✓ Added locally (Supabase error)';
          }
        } else {
          status.textContent = '✓ Added locally';
        }

        setTimeout(() => modal.remove(), 1500);
      };
    });
  }

  // ── INIT ──────────────────────────────────────────────────────
  function init() {
    if (!isAuthenticated() && window.location.pathname.includes('gallery.html')) {
      showPasswordModal();
      return;
    }

    // Apply stored captions
    applyStoredCaptions();

    // Sync from Supabase when available
    const waitSB = setInterval(() => {
      if (!window.sb) return;
      clearInterval(waitSB);
      syncCaptionsFromSupabase();
    }, 1000);

    // Admin edit buttons
    if (isGalleryAdmin()) {
      setTimeout(initAdminEditButtons, 500);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Public API
  window.galleryAuth = {
    isAuthenticated,
    getRemainingAttempts,
    setDynamicPassword: window.setGalleryDynamicPassword,
    isAdmin: isGalleryAdmin,
    openEditor: openCaptionEditor,
  };

})();
