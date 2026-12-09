/* Controle Financeiro · PWA: faz a mesma interface falar direto com o Google Sheets, com login Google e bloqueio por digital */
(function () {
  'use strict';
  window.CF_PWA = true;
  var CFG = window.CF_CONFIG || {};
  var SHEET = CFG.sheetId, CLIENT = CFG.clientId;
  var SCOPE = 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile openid';
  var ls = {
    get: function (k) { try { return localStorage.getItem('cfp_' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('cfp_' + k, v); } catch (e) { /* */ } },
    del: function (k) { try { localStorage.removeItem('cfp_' + k); } catch (e) { /* */ } }
  };

  /* ---------- estilo da camada ---------- */
  var st = document.createElement('style');
  st.textContent = [
    '.cfp-bar{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 92px);z-index:9998;display:flex;align-items:center;gap:12px;padding:12px 12px 12px 16px;border-radius:20px;background:#1c1b22;color:#fff;font-family:Manrope,system-ui,sans-serif;box-shadow:0 12px 32px rgba(40,30,90,.28);animation:cfpbar .45s cubic-bezier(.2,.9,.3,1.2)}',
    '.cfp-bar span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.cfp-bar b{font-size:14px}.cfp-bar small{font-size:12px;opacity:.72}',
    '.cfp-bar button{flex-shrink:0;border:0;border-radius:14px;padding:10px 14px;background:#a99bff;color:#1c1b22;font:700 13px Manrope,system-ui,sans-serif;max-width:48%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cfp-bar button:disabled{opacity:.6}',
    '.cfp-bar.bye{transition:transform .35s,opacity .35s;transform:translateY(20px);opacity:0}@keyframes cfpbar{from{transform:translateY(24px) scale(.96);opacity:0}}',
    '.cfp-ov{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 56px) 28px calc(env(safe-area-inset-bottom,0px) + 40px);text-align:center;color:#1c1b22;background:#f7f6fb;font-family:Manrope,system-ui,sans-serif;overflow:hidden;isolation:isolate;transition:transform .55s cubic-bezier(.7,0,.3,1),opacity .45s}',
    '.cfp-ov::before,.cfp-ov::after{content:"";position:absolute;width:460px;height:460px;border-radius:50%;filter:blur(50px);z-index:-1;animation:cfpdrift 16s ease-in-out infinite alternate}',
    '.cfp-ov::before{background:radial-gradient(circle,#d9d2ff,transparent 68%);left:-200px;top:-140px}',
    '.cfp-ov::after{background:radial-gradient(circle,#ffdcbc,transparent 68%);right:-210px;bottom:-150px;animation-delay:-8s}',
    '@keyframes cfpdrift{to{transform:translate(50px,40px) scale(1.12)}}',
    '.cfp-ov.bye{transform:translateY(-100%);opacity:.5}',
    '.cfp-t{display:flex;flex-direction:column;gap:6px}',
    '.cfp-clock{font:800 64px/1 Manrope,system-ui,sans-serif;letter-spacing:-.045em;font-variant-numeric:tabular-nums;color:#1c1b22}',
    '.cfp-date{font:500 15px Inter,system-ui,sans-serif;color:#6e6b7b}',
    '.cfp-mid{display:flex;flex-direction:column;align-items:center;gap:10px}',
    '.cfp-ov .lgo{width:150px;height:150px;margin:-20px 0 -24px}',
    '.cfp-ov img{width:76px;height:76px;border-radius:24px;box-shadow:0 14px 34px rgba(60,50,120,.18)}',
    '.cfp-ov h2{margin:8px 0 0;font-size:24px;font-weight:800;letter-spacing:-.02em}',
    '.cfp-ov p{margin:0;max-width:290px;color:#6e6b7b;font:500 15px/1.45 Inter,system-ui,sans-serif}',
    '.cfp-fp{position:relative;width:88px;height:88px;border-radius:50%;border:0;background:#fff;color:#1c1b22;display:grid;place-items:center;cursor:pointer;box-shadow:0 16px 36px rgba(60,50,120,.16),inset 0 0 0 1px rgba(28,27,34,.06);transition:background .3s,transform .2s,color .3s}',
    '.cfp-fp:active{transform:scale(.94)}',
    '.cfp-fp svg{width:44px;height:44px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}',
    '.cfp-fp::before,.cfp-fp::after{content:"";position:absolute;inset:0;border-radius:50%;border:1.5px solid #a99cff;animation:cfpring 2.6s ease-out infinite;z-index:-1}',
    '.cfp-fp::after{animation-delay:1.3s;border-color:#ffb47a}',
    '@keyframes cfpring{from{transform:scale(1);opacity:.9}to{transform:scale(1.85);opacity:0}}',
    '.cfp-fp .ok{display:none}',
    '.cfp-ov.cfp-yes .cfp-fp{background:#7b6cf6;color:#fff}.cfp-ov.cfp-yes .cfp-fp .fp{display:none}.cfp-ov.cfp-yes .cfp-fp .ok{display:block;stroke-width:2.6;stroke-dasharray:30;stroke-dashoffset:30;animation:cfpck .35s forwards}',
    '.cfp-ov.cfp-yes .cfp-fp::before,.cfp-ov.cfp-yes .cfp-fp::after{animation:none;opacity:0}',
    '@keyframes cfpck{to{stroke-dashoffset:0}}',
    '.cfp-ov.cfp-no .cfp-fp{animation:cfpshake .45s;background:#ffe8e6;color:#c4362c}',
    '@keyframes cfpshake{20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}',
    '.cfp-bot{display:flex;flex-direction:column;align-items:center;gap:14px}',
    '.cfp-btn{border:0;border-radius:999px;padding:15px 26px;font:700 16px Manrope,system-ui,sans-serif;background:#1c1b22;color:#fff;cursor:pointer;box-shadow:0 14px 30px rgba(28,27,34,.22);display:inline-flex;align-items:center;gap:10px}',
    '.cfp-btn svg{background:#fff;border-radius:50%;padding:3px;width:24px;height:24px}',
    '.cfp-btn.alt{background:rgba(28,27,34,.06);color:#1c1b22;box-shadow:none;padding:11px 20px;font-size:14px}',
    '.cfp-ov small{color:#6e6b7b;min-height:18px;font:500 13px Inter,system-ui,sans-serif}',
    '@media (prefers-reduced-motion:reduce){.cfp-ov,.cfp-ov::before,.cfp-ov::after,.cfp-fp::before,.cfp-fp::after{animation:none!important;transition:none!important}}',
    '.cfp-gear{position:absolute;right:16px;top:calc(env(safe-area-inset-top,0px) + 14px);z-index:5}',
    '.cfp-sheet{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.4);display:flex;align-items:flex-end;justify-content:center}',
    '.cfp-card{width:100%;max-width:520px;background:var(--surface,#fff);color:var(--ink,#111);border-radius:30px 30px 0 0;padding:26px 20px calc(24px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;font-family:Inter,system-ui,sans-serif}',
    '.cfp-card h3{margin:0 0 4px;font:800 20px Manrope,system-ui,sans-serif}',
    '.cfp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:18px;background:color-mix(in srgb,var(--ink,#111) 6%,transparent);border:0;color:inherit;font:600 15px Inter,system-ui,sans-serif;text-align:left;width:100%;cursor:pointer}',
    '.cfp-row small{display:block;font-weight:400;color:var(--muted,#777);margin-top:2px}',
    '.cfp-pill{padding:4px 12px;border-radius:999px;font-size:13px;font-weight:700;background:var(--axis,#ddd)}',
    '.cfp-pill{flex:none;white-space:nowrap}.cfp-row>span:first-child{flex:1;min-width:0}',
    '.cfp-sheet{animation:cfpfade .28s ease-out both}.cfp-card{animation:cfpup .46s cubic-bezier(.2,.9,.25,1.12) both}',
    '.cfp-card>*{animation:cfprow .42s cubic-bezier(.2,.8,.2,1) both}',
    '.cfp-card>*:nth-child(2){animation-delay:.05s}.cfp-card>*:nth-child(3){animation-delay:.09s}.cfp-card>*:nth-child(4){animation-delay:.13s}.cfp-card>*:nth-child(5){animation-delay:.17s}.cfp-card>*:nth-child(6){animation-delay:.21s}.cfp-card>*:nth-child(7){animation-delay:.25s}.cfp-card>*:nth-child(n+8){animation-delay:.29s}',
    '.cfp-sheet.quiet,.cfp-sheet.quiet .cfp-card,.cfp-sheet.quiet .cfp-card>*{animation:none}',
    '.cfp-sheet.bye{animation:cfpfadeo .26s ease-in forwards}.cfp-sheet.bye .cfp-card{animation:cfpdown .26s ease-in forwards}',
    '.cfp-row{transition:transform .15s,background .2s}.cfp-row:active{transform:scale(.98)}',
    '.cfp-card::before{content:"";display:block;width:40px;height:5px;border-radius:9px;background:rgba(28,27,34,.14);margin:-12px auto 6px}',
    '.cfp-gear svg{transition:transform .6s cubic-bezier(.3,1.4,.4,1)}.cfp-gear.spin svg{transform:rotate(120deg)}',
    '@keyframes cfpfade{from{background:rgba(0,0,0,0)}}@keyframes cfpfadeo{to{background:rgba(0,0,0,0)}}',
    '@keyframes cfpup{from{transform:translateY(100%)}}@keyframes cfpdown{to{transform:translateY(100%)}}',
    '@keyframes cfprow{from{opacity:0;transform:translateY(14px)}}',
    '@media (prefers-reduced-motion:reduce){.cfp-sheet,.cfp-card,.cfp-card>*{animation:none!important}}',
    '.cfp-pill.on{background:#7b6cf6;color:#fff}'
  ].join('');
  document.head.appendChild(st);

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  var ICON = 'icons/icon-192.png';
  var LOGO_SVG = '<svg class="lgo" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="lgc1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9C0FF"/><stop offset="1" stop-color="#9D8FFF"/></linearGradient><linearGradient id="lgc2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD29A"/><stop offset="1" stop-color="#FFA863"/></linearGradient></defs><g class="lc1"><rect x="150" y="128" width="200" height="132" rx="26" fill="url(#lgc1)" transform="rotate(-14 250 194)"/></g><g class="lc2"><rect x="168" y="150" width="200" height="132" rx="26" fill="url(#lgc2)" transform="rotate(7 268 216)"/></g><g class="lw"><rect x="132" y="226" width="248" height="164" rx="40" fill="#1C1B22"/><rect x="300" y="282" width="96" height="56" rx="28" fill="#2C2B36"/><circle class="ld" cx="328" cy="310" r="12" fill="#FFB36B"/></g></svg>';
  var DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function clockHtml() { return '<div class="cfp-t"><div class="cfp-clock">--:--</div><div class="cfp-date"></div></div>'; }
  function tickClock(ov) {
    function upd() { var d = new Date(), c = ov.querySelector('.cfp-clock'), t = ov.querySelector('.cfp-date'); if (!c) return; c.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); var w = DIAS[d.getDay()]; t.textContent = w.charAt(0).toUpperCase() + w.slice(1) + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
    upd(); var iv = setInterval(function () { if (!ov.isConnected) return clearInterval(iv); upd(); }, 5000);
  }
  function greet() { var h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
  function leave(ov) { ov.classList.add('bye'); setTimeout(function () { ov.remove(); }, 560); }
  var FP = '<svg viewBox="0 0 24 24" aria-hidden="true"><g class="fp"><path d="M7.5 5.6A7.5 7.5 0 0 1 19.5 11v1.5"/><path d="M4.5 9.5A7.6 7.6 0 0 1 5.6 7"/><path d="M4.5 13.5v-2a7.5 7.5 0 0 1 .2-1.8"/><path d="M8.5 19.5c-.9-1.6-1.5-3.6-1.5-6.5a5 5 0 0 1 10 0v1"/><path d="M12 12.5v1.5c0 2.6.8 4.6 2 6"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0c0 2.8.6 4.8 1.6 6.4"/><path d="M17 16.5c.1 1 .4 1.9.8 2.7"/></g><path class="ok" d="M6 12.5l4 4 8-9"/></svg>';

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
          client_id: CLIENT, scope: SCOPE, prompt: prompt, login_hint: ls.get('email') || undefined,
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
      var ov = el('<div class="cfp-ov">' + clockHtml() + '<div class="cfp-mid">' + LOGO_SVG + '<h2>' + (firstTime ? 'Controle Financeiro' : greet()) + '</h2><p>' + (firstTime ? 'Entre com a conta Google dona da planilha para abrir seus dados.' : 'Um toque e você continua de onde parou.') + '</p></div><div class="cfp-bot"><button class="cfp-btn" type="button"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z"/><path fill="#EA4335" d="M12 5c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7 9 5 12 5z"/></svg>Entrar com Google</button><small></small></div></div>');
      tickClock(ov);
      var b = ov.querySelector('button'), sm = ov.querySelector('small');
      if (msg) sm.textContent = msg;
      b.onclick = function () {
        sm.textContent = '';
        askToken(firstTime ? 'select_account' : '').then(function (t) { leave(ov); inflight = null; res(t); }).catch(function (e) { sm.textContent = e.message; });
      };
      document.body.appendChild(ov);
    });
    return inflight;
  }
  /* renova a sessão sozinho: o Google só dá 1 h por vez para apps sem servidor.
     Faltando menos de 12 min, o próximo toque na tela renova sem pedir nada. */
  var renewing = false, lastTry = 0;
  document.addEventListener('click', function () {
    if (!tok || renewing || !ls.get('signed')) return;
    var left = tokExp - Date.now();
    if (left > 12 * 60000 || Date.now() - lastTry < 3 * 60000) return;
    renewing = true; lastTry = Date.now();
    askToken('').catch(function () { /* tenta de novo no próximo toque */ }).then(function () { renewing = false; });
  }, true);
  var appUp = false;
  function reconnectBar() {
    if (inflight) return inflight;
    inflight = new Promise(function (res) {
      var nm = (ls.get('gname') || '').split(' ')[0];
      var bar = el('<div class="cfp-bar" role="alert"><span><b>Sessão do Google pausada' + (nm ? ', ' + nm : '') + '</b><small>Seus dados estão salvos. Um toque e continua.</small></span><button type="button">Continuar</button></div>');
      var b = bar.querySelector('button'), sm = bar.querySelector('small');
      b.onclick = function () {
        b.disabled = true;
        askToken('').catch(function () { return askToken('select_account'); }).then(function (t) { bar.classList.add('bye'); setTimeout(function () { bar.remove(); }, 400); inflight = null; res(t); })
          .catch(function (e) { b.disabled = false; sm.textContent = e.message; });
      };
      document.body.appendChild(bar);
    });
    return inflight;
  }
  function getToken() {
    if (tok && tokExp > Date.now() + 30000) return Promise.resolve(tok);
    if (appUp && ls.get('signed')) return reconnectBar();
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
  var GRACE_OPTS = [1, 5, 15, 30, 60];
  function graceMin() { var g = +ls.get('grace'); return GRACE_OPTS.indexOf(g) >= 0 ? g : 5; }
  function seen() { ls.set('seen', String(Date.now())); }
  function awayTooLong() { var t = +ls.get('seen') || 0; return Date.now() - t > graceMin() * 60000; }
  setInterval(function () { if (!document.hidden && !locking) seen(); }, 10000);
  window.addEventListener('pagehide', function () { if (!locking) seen(); });
  function showLock() {
    if (!lockOn() || locking) return locking;
    if (!awayTooLong()) { seen(); return Promise.resolve(); }
    locking = new Promise(function (res) {
      var ov = el('<div class="cfp-ov" style="z-index:10000">' + clockHtml() + '<div class="cfp-mid">' + LOGO_SVG + '<h2>' + greet() + '</h2><p>Use a digital para abrir suas finanças.</p></div><div class="cfp-bot"><button class="cfp-fp" type="button" aria-label="Desbloquear com digital">' + FP + '</button><small>Toque para desbloquear</small><button class="cfp-btn alt" type="button" hidden>Desativar bloqueio</button></div></div>');
      tickClock(ov);
      var b = ov.querySelector('.cfp-fp'), off = ov.querySelector('.alt'), sm = ov.querySelector('small'), fails = 0;
      function go() {
        sm.textContent = 'Aguardando a digital…'; ov.classList.remove('cfp-no');
        verify().then(function () {
          sm.textContent = 'Desbloqueado'; ov.classList.add('cfp-yes');
          try { navigator.vibrate && navigator.vibrate(18); } catch (e) { /* */ }
          seen(); setTimeout(function () { leave(ov); locking = null; res(); }, 520);
        }).catch(function () {
          fails++; void ov.offsetWidth; ov.classList.add('cfp-no'); sm.textContent = 'Não consegui validar. Toque para tentar de novo.';
          if (fails >= 2) { off.hidden = false; }
        });
      }
      b.onclick = go;
      off.onclick = function () { if (confirm('Desativar o bloqueio por digital neste aparelho?')) { ls.del('lockid'); leave(ov); locking = null; res(); } };
      document.body.appendChild(ov);
      setTimeout(go, 250);
    });
    return locking;
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); if (!locking) seen(); }
    else if (lockOn() && hiddenAt) showLock();
  });

  /* ---------- notificações sem servidor ---------- */
  function swReg() { return Promise.race([navigator.serviceWorker.ready, new Promise(function (r) { setTimeout(function () { r(null); }, 4000); })]); }
  function notifOn() { return ls.get('notif') === '1' && 'Notification' in window && Notification.permission === 'granted'; }
  function notifInfo() {
    if (!('Notification' in window)) return 'Este navegador não mostra notificações.';
    if (!notifOn()) return 'Contas vencendo e atrasadas' + (/lastelabarros/i.test(ls.get('email') || '') ? ', e avisos do ciclo' : '') + '.';
    return ls.get('nsync') === '1' ? 'O Android confere os avisos algumas vezes por dia, mesmo com o app fechado.' : 'Precisa do app instalado na tela inicial para avisar com ele fechado.';
  }
  /* o app chama isto com a lista de avisos; fica guardada para o service worker */
  window.cfNotify = function (list) {
    if (ls.get('notif') !== '1' || !window.caches) return;
    caches.open('cf-notif').then(function (c) { return c.put('lembretes', new Response(JSON.stringify(list || []))); }).catch(function () { /* */ });
  };
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function (e) { var d = e.data || {}; if (d.t === 'abrir' && window.cfAbrir) window.cfAbrir(d.tab); });
  /* re-registra o periodic sync a cada abertura (o Chrome pode descartar) */
  if (ls.get('notif') === '1' && navigator.serviceWorker) navigator.serviceWorker.ready.then(function (r) { if (r.periodicSync) return r.periodicSync.register('cf-lembretes', { minInterval: 4 * 3600e3 }).then(function () { ls.set('nsync', '1'); }); }).catch(function () { /* */ });

  /* ---------- engrenagem e ajustes ---------- */
  function openSettings(quiet) {
    var sup = lockSupported;
    var sh = el('<div class="cfp-sheet"><div class="cfp-card" role="dialog" aria-modal="true"><h3>Ajustes do app</h3>' +
      '<button class="cfp-row" data-k="lock"><span>Bloqueio por digital<small>' + (sup ? 'Pede a digital só quando o app ficou fechado ou em segundo plano por mais de ' + graceMin() + ' min.' : 'Este navegador não oferece desbloqueio.') + '</small></span><span class="cfp-pill' + (lockOn() ? ' on' : '') + '">' + (lockOn() ? 'Ativado' : 'Desativado') + '</span></button>' +
      (lockOn() ? '<button class="cfp-row" data-k="grace"><span>Pedir a digital depois de<small>Tempo longe do app antes de pedir de novo.</small></span><span class="cfp-pill on">' + graceMin() + ' min</span></button>' : '') +
      '<button class="cfp-row" data-k="notif"><span>Notificações<small>' + (notifInfo()) + '</small></span><span class="cfp-pill' + (notifOn() ? ' on' : '') + '">' + (notifOn() ? 'Ativadas' : 'Desligadas') + '</span></button>' +
      (notifOn() ? '<button class="cfp-row" data-k="ntest"><span>Testar notificação<small>Mostra um aviso agora para conferir.</small></span></button>' : '') +
      '<button class="cfp-row" data-k="out"><span>Sair do Google<small>Pede o login de novo na próxima abertura.</small></span></button>' +
      '<button class="cfp-row" data-k="upd"><span>Atualizar o app<small>Baixa a versão mais recente agora.</small></span></button>' +
      '<button class="cfp-row" data-k="x"><span>Fechar</span></button><small id="cfp-msg" style="text-align:center;color:var(--muted,#777)"></small></div></div>');
    var msg = sh.querySelector('#cfp-msg');
    if (quiet) sh.classList.add('quiet');
    function closeSh() { if (sh.classList.contains('bye')) return; sh.classList.add('bye'); setTimeout(function () { sh.remove(); }, 280); }
    sh.onclick = async function (e) {
      if (e.target === sh) return closeSh();
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.dataset.k;
      if (k === 'x') return closeSh();
      if (k === 'grace') { var i = GRACE_OPTS.indexOf(graceMin()); ls.set('grace', String(GRACE_OPTS[(i + 1) % GRACE_OPTS.length])); sh.remove(); return openSettings(true); }
      if (k === 'lock') {
        if (!sup) return;
        try {
          if (lockOn()) { await verify(); ls.del('lockid'); } else { await enableLock(); }
          sh.remove(); openSettings(true);
        } catch (er) { msg.textContent = 'Não foi possível alterar o bloqueio. Confira se o celular tem digital ou PIN configurado.'; }
      }
      if (k === 'notif') {
        try {
          if (notifOn()) { ls.del('notif'); try { var r0 = await swReg(); if (r0 && r0.periodicSync) await r0.periodicSync.unregister('cf-lembretes'); } catch (er) { /* */ } sh.remove(); return openSettings(true); }
          if (!('Notification' in window) || !navigator.serviceWorker) { msg.textContent = 'Este navegador não mostra notificações.'; return; }
          var perm = await Notification.requestPermission();
          if (perm !== 'granted') { msg.textContent = 'Permissão negada. Libere em Configurações do Android › Apps › Controle Financeiro › Notificações.'; return; }
          ls.set('notif', '1');
          var reg = await swReg(), okSync = false;
          if (!reg) { ls.del('notif'); msg.textContent = 'Abra pelo app instalado para ativar as notificações.'; return; }
          if (reg.periodicSync) { try { await reg.periodicSync.register('cf-lembretes', { minInterval: 4 * 3600e3 }); okSync = true; } catch (er) { /* sem permissão */ } }
          ls.set('nsync', okSync ? '1' : '0');
          if (window.cfLembretes) window.cfLembretes();
          if (reg.active) reg.active.postMessage({ t: 'teste' });
          sh.remove(); openSettings(true);
        } catch (er) { msg.textContent = 'Não foi possível ativar as notificações.'; }
        return;
      }
      if (k === 'ntest') { try { var r1 = await swReg(); if (r1 && r1.active) r1.active.postMessage({ t: 'teste', b: 'Tudo certo. Os avisos aparecem assim.' }); } catch (er) { /* */ } return; }
      if (k === 'out') { try { if (tok && window.google) google.accounts.oauth2.revoke(tok, function () { }); } catch (er) { /* */ } tok = null; tokExp = 0; ls.del('tok'); ls.del('signed'); ls.del('email'); ls.del('gname'); location.reload(); }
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
      g.onclick = function () { g.classList.remove('spin'); void g.offsetWidth; g.classList.add('spin'); setTimeout(function () { g.classList.remove('spin'); }, 700); openSettings(); }; top.style.position = top.style.position || 'sticky'; top.appendChild(g);
    }
  });

  /* ---------- ponte: o app chama window.claude.use(...) ---------- */
  var ready = (async function () {
    if (!CLIENT || /COLE_AQUI/.test(CLIENT)) { var ov = el('<div class="cfp-ov"><img src="' + ICON + '" alt=""><h2>Falta o ID de cliente</h2><p>Abra o arquivo config.js e cole o ID de cliente do Google. O passo a passo está no LEIA-ME.</p></div>'); document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(ov); }); return new Promise(function () { }); }
    await new Promise(function (r) { if (document.readyState !== 'loading') r(); else document.addEventListener('DOMContentLoaded', r); });
    await showLock();
    await getToken();
    await whoAmI();
    appUp = true;
  })();
  async function whoAmI() {
    if (ls.get('email')) return ls.get('email');
    for (var i = 0; i < 2; i++) {
      var t = await getToken();
      try {
        var r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + t } });
        if (r.ok) { var j = await r.json(); ls.set('email', String(j.email || '').toLowerCase()); ls.set('gname', j.name || ''); return ls.get('email'); }
      } catch (e) { /* */ }
      tok = null; tokExp = 0; ls.del('tok');
    }
    return '';
  }
  window.claude = { use: function (n) {
    return ready.then(function () {
      if (n === 'db') return legacy;
      if (n === 'user') return { isOwner: function () { return true; }, email: ls.get('email') || '', name: ls.get('gname') || '' };
      if (n === 'mcp') return mcp;
      return null;
    });
  } };

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    var hadCtl = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.register('sw.js').then(function (r) { try { r.update(); } catch (e) { /* */ } }).catch(function () { /* */ });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadCtl && !reloaded) { reloaded = true; location.reload(); } });
  }
})();
