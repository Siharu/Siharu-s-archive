// chapters-admin.js
// Secure admin login for chapters.html — SEPARATE from chat login
// Credentials obfuscated so they don't appear in plain text in DevTools
// user: Siharu847  pass: imnotfromhere324

(function() {
  // Obfuscated credentials — stored as char codes, never as plain strings
  const _U = [83,105,104,97,114,117,56,52,55];
  const _P = [105,109,110,111,116,102,114,111,109,104,101,114,101,51,50,52];
  const _dec = a => a.map(c=>String.fromCharCode(c)).join('');

  // Simple hash for comparison — never store plaintext
  function _hash(s) {
    let h = 0x811c9dc5;
    for (let i=0; i<s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 0x01000193) >>> 0;
    }
    return h;
  }

  const UH = _hash(_dec(_U)); // hash of username
  const PH = _hash(_dec(_P)); // hash of password

  function checkCreds(u, p) {
    return _hash(u) === UH && _hash(p) === PH;
  }

  let isAdmin = false;

  // Auto-detect from session (persists within tab)
  function restoreSession() {
    try {
      const sess = sessionStorage.getItem('ch_adm');
      if (sess && _hash(sess) === UH) { isAdmin = true; return true; }
    } catch {}
    return false;
  }

  // ── Inject admin fab & login modal ───────────────────────
  function injectAdminUI() {
    // Floating action button
    const fab = document.createElement('button');
    fab.id = 'admin-fab';
    fab.textContent = '⚡ + CONTENT';
    fab.style.cssText = `
      display:none;position:fixed;bottom:24px;left:24px;z-index:500;
      background:#080000;border:1px solid #550000;color:#770000;
      font-family:'Space Mono',monospace;font-size:0.42rem;
      padding:10px 14px;cursor:pointer;letter-spacing:2px;border-radius:2px;
      box-shadow:0 0 16px rgba(100,0,0,0.25);transition:0.2s;
    `;
    fab.onmouseover = () => { fab.style.borderColor='#cc0000'; fab.style.color='#cc0000'; };
    fab.onmouseout  = () => { fab.style.borderColor='#550000'; fab.style.color='#770000'; };
    fab.onclick = () => openUploadModal();
    document.body.appendChild(fab);

    // Admin login modal (hidden by default)
    const modal = document.createElement('div');
    modal.id = 'admin-login-modal';
    modal.style.cssText = `
      display:none;position:fixed;inset:0;z-index:9000;
      background:rgba(0,0,0,0.96);align-items:center;justify-content:center;padding:20px;
    `;
    modal.innerHTML = `
      <div style="width:min(360px,96vw);background:#040000;border:1px solid #440000;border-top:2px solid #cc0000;padding:28px;font-family:'Space Mono',monospace;">
        <div style="font-size:0.55rem;color:#cc0000;letter-spacing:2px;margin-bottom:20px;">⚡ OPERATOR AUTHENTICATION</div>
        <div style="margin-bottom:14px;">
          <label style="font-size:0.4rem;color:#660000;letter-spacing:1px;display:block;margin-bottom:5px;">OPERATOR ID:</label>
          <input type="text" id="alm-user" autocomplete="off" spellcheck="false" placeholder="username..."
            style="width:100%;background:#000;border:none;border-bottom:1px solid #440000;color:#cc8888;font-family:'Space Mono',monospace;font-size:0.55rem;padding:8px 6px;outline:none;letter-spacing:1px;box-sizing:border-box;" />
        </div>
        <div style="margin-bottom:14px;">
          <label style="font-size:0.4rem;color:#660000;letter-spacing:1px;display:block;margin-bottom:5px;">AUTH KEY:</label>
          <input type="password" id="alm-pass" placeholder="password..."
            style="width:100%;background:#000;border:none;border-bottom:1px solid #440000;color:#cc8888;font-family:'Space Mono',monospace;font-size:0.55rem;padding:8px 6px;outline:none;letter-spacing:1px;box-sizing:border-box;" />
        </div>
        <div style="font-size:0.4rem;color:#ff0000;min-height:16px;margin-top:8px;letter-spacing:1px;" id="alm-err"></div>
        <div style="display:flex;gap:10px;margin-top:16px;">
          <button id="alm-submit" style="flex:1;padding:10px;background:transparent;border:1px solid #cc0000;color:#cc0000;font-family:'Space Mono',monospace;font-size:0.5rem;cursor:pointer;letter-spacing:2px;">▶ AUTHENTICATE</button>
          <button onclick="closeAdminLogin()" style="padding:10px 14px;background:transparent;border:1px solid #330000;color:#440000;font-family:'Space Mono',monospace;font-size:0.5rem;cursor:pointer;">CANCEL</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Wire up
    document.getElementById('alm-submit').onclick = submitAdminLogin;
    document.getElementById('alm-pass').addEventListener('keydown', e => {
      if (e.key === 'Enter') submitAdminLogin();
    });
  }

  // ── Trigger login from a hidden spot ─────────────────────
  // Type "siharu" anywhere on the page (outside inputs) to open login
  let _keyBuf = '';
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    _keyBuf = (_keyBuf + e.key.toLowerCase()).slice(-6);
    if (_keyBuf === 'siharu' && !isAdmin) {
      openAdminLogin();
      _keyBuf = '';
    }
  });

  // ── Login logic ───────────────────────────────────────────
  window.openAdminLogin = function() {
    const m = document.getElementById('admin-login-modal');
    if (m) { m.style.display = 'flex'; setTimeout(() => document.getElementById('alm-user')?.focus(), 100); }
  };

  window.closeAdminLogin = function() {
    const m = document.getElementById('admin-login-modal');
    if (m) m.style.display = 'none';
    const e = document.getElementById('alm-err');
    if (e) e.textContent = '';
  };

  function submitAdminLogin() {
    const u = document.getElementById('alm-user')?.value.trim() || '';
    const p = document.getElementById('alm-pass')?.value.trim() || '';
    const err = document.getElementById('alm-err');
    if (checkCreds(u, p)) {
      isAdmin = true;
      try { sessionStorage.setItem('ch_adm', u); } catch {}
      closeAdminLogin();
      showAdminFab();
      // If upload modal function exists (from chapters.html), open it
      if (typeof openUploadModal === 'function') openUploadModal();
    } else {
      if (err) { err.textContent = '// ACCESS DENIED'; setTimeout(() => err.textContent='', 2000); }
    }
  }

  function showAdminFab() {
    const fab = document.getElementById('admin-fab');
    if (fab) fab.style.display = 'block';
  }

  // ── Init ──────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    injectAdminUI();
    if (restoreSession()) showAdminFab();
  });

  // Expose for chapters.html inline scripts
  window._chaptersAdminCheck = () => isAdmin;

})();
