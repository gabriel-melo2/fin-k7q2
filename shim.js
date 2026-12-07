/* Controle Financeiro · PWA: faz a mesma interface falar direto com o Google Sheets, com login Google e bloqueio por digital */
(function () {
  'use strict';
  window.CF_PWA = true;
  var CFG = window.CF_CONFIG || {};
  var SHEET = CFG.sheetId, CLIENT = CFG.clientId;
  var SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
  var ls = {
    get: function (k) { try { return localStorage.getItem('cfp_' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('cfp_' + k, v); } catch (e) { /* */ } },
    del: function (k) { try { localStorage.removeItem('cfp_' + k); } catch (e) { /* */ } }
  };

  /* ---------- estilo da camada ---------- */
  var st = document.createElement('style');
  st.textContent = [
    '.cfp-ov{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:32px;text-align:center;color:#fff;background:linear-gradient(160deg,#173a24,#2f6a3d 60%,#5b9250);font-family:Manrope,system-ui,sans-serif}',
    '.cfp-ov h2{margin:0;font-size:26px;font-weight:800;letter-spacing:-.02em}',
    '.cfp-ov p{margin:0;max-width:300px;color:rgba(255,255,255,.8);font:500 15px/1.45 Inter,system-ui,sans-serif}',
    '.cfp-ov img{width:92px;height:92px;border-radius:26px;box-shadow:0 18px 40px rgba(0,0,0,.35)}',
    '.cfp-btn{border:0;border-radius:999px;padding:15px 28px;font:700 16px Manrope,system-ui,sans-serif;background:#f2b23a;color:#2a1d00;cursor:pointer;box-shadow:0 12px 26px rgba(0,0,0,.28)}',
    '.cfp-btn.alt{background:rgba(255,255,255,.16);color:#fff;box-shadow:none}',
    '.cfp-ov small{color:rgba(255,255,255,.7);min-height:18px}',
    '.cfp-gear{position:absolute;right:16px;top:calc(env(safe-area-inset-top,0px) + 14px);z-index:5}',
    '.cfp-sheet{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.4);display:flex;align-items:flex-end;justify-content:center}',
    '.cfp-card{width:100%;max-width:520px;background:var(--surface,#fff);color:var(--ink,#111);border-radius:30px 30px 0 0;padding:26px 20px calc(24px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;font-family:Inter,system-ui,sans-serif}',
    '.cfp-card h3{margin:0 0 4px;font:800 20px Manrope,system-ui,sans-serif}',
    '.cfp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:18px;background:color-mix(in srgb,var(--ink,#111) 6%,transparent);border:0;color:inherit;font:600 15px Inter,system-ui,sans-serif;text-align:left;width:100%;cursor:pointer}',
    '.cfp-row small{display:block;font-weight:400;color:var(--muted,#777);margin-top:2px}',
    '.cfp-pill{padding:4px 12px;border-radius:999px;font-size:13px;font-weight:700;background:var(--axis,#ddd)}',
    '.cfp-pill.on{background:var(--accent,#2f6b3a);color:#fff}'
  ].join('');
  document.head.appendChild(st);

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  var ICON = 'icons/icon-192.png';

  /* ---------- login Google ---------- */
  var tok = null, tokExp = 0, tc = null, gisP = null;
  try { var saved = JSON.parse(ls.get('tok') || 'null'); if (saved && saved.exp > Date.now() + 60000) { tok = saved.t; tokExp = saved.exp; } } catch (e) { /* */ }
  function loadGis() {
    if (gisP) return gisP;
    gisP = new Promise(function (res, rej) {
      if (window.google && google.accounts && google.accounts.oauth2) return res();
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { gisP = null; rej(new Error('Sem conexão com o Google.')); };
      document.head.appendChild(s);
    });
    return gisP;
  }
  function askToken(prompt) {
    return loadGis().then(function () {
      return new Promise(function (res, rej) {
        tc = google.accounts.oauth2.initTokenClient({
          client_id: CLIENT, scope: SCOPE, prompt: prompt,
          callback: function (r) {
            if (r && r.access_token) { tok = r.access_token; tokExp = Date.now() + (r.expires_in || 3600) * 1000; ls.set('tok', JSON.stringify({ t: tok, exp: tokExp })); ls.set('signed', '1'); res(tok); }
            else rej(new Error((r && r.error) || 'Login cancelado.'));
          },
          error_callback: function (e) { rej(new Error((e && e.type) || 'Login cancelado.')); }
        });
        tc.requestAccessToken();
      });
    });
  }
  var inflight = null;
  function needLogin(msg, firstTime) {
    if (inflight) return inflight;
    inflight = new Promise(function (res) {
      var ov = el('<div class="cfp-ov"><img src="' + ICON + '" alt=""><h2>Controle Financeiro</h2><p>' + (firstTime ? 'Entre com a conta Google dona da planilha para abrir seus dados.' : 'A sessão expirou. Toque para reconectar.') + '</p><button class="cfp-btn" type="button">Entrar com Google</button><small></small></div>');
      var b = ov.querySelector('button'), sm = ov.querySelector('small');
      if (msg) sm.textContent = msg;
      b.onclick = function () {
        sm.textContent = '';
        askToken(firstTime ? 'select_account' : '').then(function (t) { ov.remove(); inflight = null; res(t); }).catch(function (e) { sm.textContent = e.message; });
      };
      document.body.appendChild(ov);
    });
    return inflight;
  }
  function getToken() {
    if (tok && tokExp > Date.now() + 30000) return Promise.resolve(tok);
    return needLogin('', !ls.get('signed'));
  }

  /* ---------- Sheets REST com a mesma interface do conector ---------- */
  var BASE = 'https://sheets.googleapis.com/v4/spreadsheets/';
  async function api(method, path, body, retry) {
    var t = await getToken();
    var r = await fetch(BASE + (SHEET) + path, { method: method, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401 && !retry) { tok = null; tokExp = 0; ls.del('tok'); return api(method, path, body, true); }
    if (!r.ok) { var tx = ''; try { tx = (await r.json()).error.message; } catch (e) { /* */ } throw new Error('Google Sheets ' + r.status + (tx ? ': ' + tx : '')); }
    return r.json();
  }
  var tools = {
    get_values: function (i) { return api('GET', '/values/' + encodeURIComponent(i.range) + '?valueRenderOption=FORMATTED_VALUE'); },
    update_values: function (i) { return api('PUT', '/values/' + encodeURIComponent(i.range) + '?valueInputOption=USER_ENTERED', { range: i.range, majorDimension: 'ROWS', values: i.values }); },
    append_values: function (i) { return api('POST', '/values/' + encodeURIComponent(i.range) + ':append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS', { majorDimension: 'ROWS', values: i.values }); },
    update_spreadsheet: function (i) { return api('POST', ':batchUpdate', { requests: i.requests }); }
  };
  var mcp = { callTool: function (srv, tool, input) { if (!tools[tool]) return Promise.reject(new Error('Ferramenta desconhecida: ' + tool)); return tools[tool](input); } };
  var legacy = { collection: function () { return { onSnapshot: function (ok) { setTimeout(function () { ok({ docs: [] }); }, 0); return function () { }; } }; } };

  /* ---------- bloqueio por digital (WebAuthn) ---------- */
  function b64(buf) { var s = ''; new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function rnd(n) { var u = new Uint8Array(n); crypto.getRandomValues(u); return u; }
  var lockSupported = !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create);
  function lockOn() { return !!ls.get('lockid'); }
  async function enableLock() {
    var c = await navigator.credentials.create({ publicKey: {
      rp: { name: 'Controle Financeiro' }, user: { id: rnd(16), name: 'dono', displayName: 'Dono do app' }, challenge: rnd(32),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } });
    ls.set('lockid', b64(c.rawId));
  }
  async function verify() {
    await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ id: unb64(ls.get('lockid')), type: 'public-key', transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
  }
  var locking = null, hiddenAt = 0;
  function showLock() {
    if (!lockOn() || locking) return locking;
    locking = new Promise(function (res) {
      var ov = el('<div class="cfp-ov" style="z-index:10000"><img src="' + ICON + '" alt=""><h2>Bloqueado</h2><p>Use sua digital ou o desbloqueio do celular para abrir.</p><button class="cfp-btn" type="button">Desbloquear</button><button class="cfp-btn alt" type="button" hidden>Desativar bloqueio</button><small></small></div>');
      var b = ov.querySelector('.cfp-btn'), off = ov.querySelector('.alt'), sm = ov.querySelector('small'), fails = 0;
      function go() {
        sm.textContent = '';
        verify().then(function () { ov.remove(); locking = null; res(); }).catch(function () {
          fails++; sm.textContent = 'Não consegui validar. Tente de novo.';
          if (fails >= 2) { off.hidden = false; }
        });
      }
      b.onclick = go;
      off.onclick = function () { if (confirm('Desativar o bloqueio por digital neste aparelho?')) { ls.del('lockid'); ov.remove(); locking = null; res(); } };
      document.body.appendChild(ov);
      setTimeout(go, 250);
    });
    return locking;
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (lockOn() && hiddenAt && Date.now() - hiddenAt > 30000) showLock();
  });

  /* ---------- engrenagem e ajustes ---------- */
  function openSettings() {
    var sup = lockSupported;
    var sh = el('<div class="cfp-sheet"><div class="cfp-card" role="dialog" aria-modal="true"><h3>Ajustes do app</h3>' +
      '<button class="cfp-row" data-k="lock"><span>Bloqueio por digital<small>' + (sup ? 'Pede a digital ao abrir e ao voltar depois de 30 s.' : 'Este navegador não oferece desbloqueio.') + '</small></span><span class="cfp-pill' + (lockOn() ? ' on' : '') + '">' + (lockOn() ? 'Ativado' : 'Desativado') + '</span></button>' +
      '<button class="cfp-row" data-k="out"><span>Sair do Google<small>Pede o login de novo na próxima abertura.</small></span></button>' +
      '<button class="cfp-row" data-k="upd"><span>Atualizar o app<small>Baixa a versão mais recente agora.</small></span></button>' +
      '<button class="cfp-row" data-k="x"><span>Fechar</span></button><small id="cfp-msg" style="text-align:center;color:var(--muted,#777)"></small></div></div>');
    var msg = sh.querySelector('#cfp-msg');
    sh.onclick = async function (e) {
      if (e.target === sh) return sh.remove();
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.dataset.k;
      if (k === 'x') return sh.remove();
      if (k === 'lock') {
        if (!sup) return;
        try {
          if (lockOn()) { await verify(); ls.del('lockid'); } else { await enableLock(); }
          sh.remove(); openSettings();
        } catch (er) { msg.textContent = 'Não foi possível alterar o bloqueio. Confira se o celular tem digital ou PIN configurado.'; }
      }
      if (k === 'out') { try { if (tok && window.google) google.accounts.oauth2.revoke(tok, function () { }); } catch (er) { /* */ } tok = null; tokExp = 0; ls.del('tok'); ls.del('signed'); location.reload(); }
      if (k === 'upd') {
        try { var rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(function (r) { return r.unregister(); })); var ks = await caches.keys(); await Promise.all(ks.map(function (x) { return caches.delete(x); })); } catch (er) { /* */ }
        location.reload();
      }
    };
    document.body.appendChild(sh);
  }
  document.addEventListener('DOMContentLoaded', function () {
    var top = document.querySelector('.top');
    if (top) {
      var g = el('<button class="ib cfp-gear" type="button" aria-label="Ajustes"><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>');
      g.onclick = openSettings; top.style.position = top.style.position || 'sticky'; top.appendChild(g);
    }
  });

  /* ---------- ponte: o app chama window.claude.use(...) ---------- */
  var ready = (async function () {
    if (!CLIENT || /COLE_AQUI/.test(CLIENT)) { var ov = el('<div class="cfp-ov"><img src="' + ICON + '" alt=""><h2>Falta o ID de cliente</h2><p>Abra o arquivo config.js e cole o ID de cliente do Google. O passo a passo está no LEIA-ME.</p></div>'); document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(ov); }); return new Promise(function () { }); }
    await new Promise(function (r) { if (document.readyState !== 'loading') r(); else document.addEventListener('DOMContentLoaded', r); });
    await showLock();
    await getToken();
  })();
  window.claude = { use: function (n) {
    return ready.then(function () {
      if (n === 'db') return legacy;
      if (n === 'user') return { isOwner: function () { return true; } };
      if (n === 'mcp') return mcp;
      return null;
    });
  } };

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { /* */ });
})();
