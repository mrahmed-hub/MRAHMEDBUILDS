/* =========================================================
   ADMIN PANEL
   Edits data/content.json through the server (api/*.php on
   normal hosting, or the Netlify function on Netlify).
   If no server is found it runs in "demo mode" and keeps the
   changes in this browser only.
   ========================================================= */
(function () {
  'use strict';

  var API = '../api/';
  // Where "View website" points (the all-in-one Admin-Panel.html file sets this to the preview file)
  var SITE_URL = window.__SITE_URL || '../index.html';
  var DEFAULT = window.DEFAULT_CONTENT || {};
  var DEMO_USER = 'admin', DEMO_PASS = 'Admin@123';

  var S = {
    content: null,      // the website content being edited
    saved: '',          // last saved version (to know about unsaved changes)
    token: null,
    user: '',
    isDefault: false,
    demo: false,
    section: 'dashboard',
    open: new WeakSet(), // list items that are expanded
    saving: false
  };

  /* =================== small helpers =================== */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'on') Object.keys(v).forEach(function (ev) { el.addEventListener(ev, v[ev]); });
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, kid) {
    if (kid == null || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (k) { add(el, k); }); return; }
    el.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
  }
  function get(obj, path) { return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj); }
  function set(obj, path, val) {
    var ks = path.split('.'), o = obj;
    for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = val;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(def, data) {
    if (Array.isArray(def) || typeof def !== 'object' || def === null) return data === undefined ? clone(def) : data;
    var out = {};
    Object.keys(def).forEach(function (k) { out[k] = merge(def[k], data ? data[k] : undefined); });
    if (data && typeof data === 'object') Object.keys(data).forEach(function (k) { if (!(k in out)) out[k] = data[k]; });
    return out;
  }
  function assetUrl(v) {
    v = String(v || '');
    if (!v) return '';
    if (window.__ASSETS && window.__ASSETS[v]) return window.__ASSETS[v];
    if (/^(https?:|data:|blob:|\/)/i.test(v)) return v;
    return '../' + v;
  }
  function slug(s) { return String(s || 'item').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'item'; }
  function rid() { return Math.random().toString(36).slice(2, 7); }
  function fileName(v) { v = String(v || ''); if (/^data:/.test(v)) return 'Uploaded in this browser (demo)'; return v.split('/').pop(); }

  var ICON_PATHS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    film: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M7 4v5M12 4v5M17 4v5"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3a3 3 0 0 1-3 4M7 5H4a3 3 0 0 0 3 4"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 19h16"/>',
    up: '<path d="M18 15l-6-6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    // service icons (same names as on the website)
    code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
    sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    video: '<rect x="2" y="5" width="15" height="14" rx="2"/><path d="M17 10l5-3v10l-5-3z"/>',
    idea: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.3a2 2 0 0 0 2 1.7h8.6a2 2 0 0 0 2-1.6L22 7H6"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
    star: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.3 6.8 19l1-5.8L3.5 9.2l5.9-.9z"/>'
  };
  function icon(name, size) {
    var s = size || 18;
    var span = document.createElement('span');
    span.style.display = 'inline-flex';
    span.innerHTML = '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || ICON_PATHS.star) + '</svg>';
    return span;
  }
  var SERVICE_ICONS = [['sheet', 'Spreadsheet'], ['code', 'Code'], ['layout', 'Website layout'], ['video', 'Video'], ['palette', 'Design / colours'], ['idea', 'Idea'], ['phone', 'Mobile app'], ['megaphone', 'Marketing'], ['camera', 'Photography'], ['search', 'SEO'], ['cart', 'Online shop'], ['pen', 'Writing'], ['globe', 'Web / global'], ['cube', '3D'], ['chart', 'Growth'], ['star', 'Star']];
  var CATEGORIES = [['web', 'Website'], ['sheets', 'Spreadsheet Project']];
  var THEMES = [
    { id: 'slate-purple', name: 'Slate Purple', c: ['#7c5cff', '#22d3ee', '#ff4fa3'], bg: '#07080d', bg2: '#0d0f18', lbg: '#f4f5fb' },
    { id: 'midnight-blue', name: 'Midnight Blue', c: ['#3b82f6', '#38bdf8', '#a78bfa'], bg: '#050a18', bg2: '#0a1328', lbg: '#f2f6fd' },
    { id: 'charcoal-orange', name: 'Charcoal Orange', c: ['#ff6a1a', '#ffb020', '#ff4f6d'], bg: '#0e0f12', bg2: '#16171c', lbg: '#f8f6f3' },
    { id: 'emerald-dark', name: 'Emerald Dark', c: ['#10b981', '#2dd4bf', '#a3e635'], bg: '#04110d', bg2: '#0a1a15', lbg: '#f2f8f5' },
    { id: 'black-white', name: 'Black & White', c: ['#f4f4f5', '#a1a1aa', '#ffffff'], bg: '#000000', bg2: '#0e0e10', lbg: '#f4f4f5' },
    { id: 'black-gold', name: 'Black & Gold', c: ['#d4af37', '#f3d27a', '#b8860b'], bg: '#0a0907', bg2: '#15120c', lbg: '#faf7ef' }
  ];
  var DEFAULT_CUSTOM = { p1: '#7c5cff', p2: '#22d3ee', p3: '#ff4fa3', bg: '#07080d', bg2: '#0d0f18', lbg: '#f4f5fb' };
  // puts the chosen theme on this page and remembers it (custom = your own colours)
  function applyPalette(st) {
    var id = st.theme || 'slate-purple';
    if (window.__palette) window.__palette(id, st.customTheme); else document.documentElement.setAttribute('data-palette', id);
    try { localStorage.setItem('sitePalette', id); localStorage.setItem('siteCustomTheme', JSON.stringify(st.customTheme || null)); } catch (e) {}
    refreshLogo(st);
  }
  // the round logo: browser tab of the Admin Panel + the preview in Site settings
  function logoSrc(st) { return window.SiteLogo ? window.SiteLogo.source(st, function (v) { return /^(https?:|data:|blob:|\/)/.test(v) ? v : '../' + v; }).src : ''; }
  function refreshLogo(st) {
    if (window.SiteLogo) window.SiteLogo.setFavicon(st, function (v) { return /^(https?:|data:|blob:|\/)/.test(v) ? v : '../' + v; });
    var pv = document.getElementById('logoPreview'); if (pv) pv.src = logoSrc(st);
  }
  function hexOk(v) { return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(v || '').trim()); }
  function hex6(v) { v = String(v).trim().toLowerCase(); return v.length === 4 ? '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3] : v; }
  function lumOf(v) { var n = parseInt(hex6(v).slice(1), 16); return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255; }
  function textOn(a, b) { return (lumOf(a) + lumOf(b)) / 2 > 0.6 ? '#0b0b0b' : '#ffffff'; }

  /* =================== messages =================== */
  var toastTimer;
  function toast(msg, kind, link) {
    var t = $('#toast');
    t.textContent = msg;
    if (link) t.appendChild(h('a', { href: link.href, target: '_blank', rel: 'noopener', text: link.text }));
    t.className = 'toast is-show' + (kind ? ' is-' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, kind === 'bad' ? 6000 : 4200);
  }
  function dialog(opts) {
    return new Promise(function (resolve) {
      var d = $('#dialog');
      $('#dialogTitle').textContent = opts.title;
      var body = $('#dialogBody'); body.innerHTML = '';
      add(body, typeof opts.body === 'string' ? h('p', { text: opts.body }) : opts.body);
      var acts = $('#dialogActions'); acts.innerHTML = '';
      function close(v) { d.hidden = true; document.removeEventListener('keydown', onKey); resolve(v); }
      function onKey(e) { if (e.key === 'Escape') close(false); }
      (opts.actions || [{ label: 'OK', kind: 'primary', value: true }]).forEach(function (a) {
        acts.appendChild(h('button', { class: 'btn btn--sm btn--' + (a.kind || 'ghost'), type: 'button', text: a.label, on: { click: function () { close(a.value); } } }));
      });
      d.querySelector('[data-dialog-close]').onclick = function () { close(false); };
      document.addEventListener('keydown', onKey);
      d.hidden = false;
      var last = acts.lastChild; if (last) last.focus();
    });
  }
  function confirmDelete(what) {
    return dialog({ title: 'Delete ' + what + '?', body: 'This removes it from your website when you save. You can undo it by not saving and reloading the page.', actions: [{ label: 'Cancel', value: false }, { label: 'Delete', kind: 'danger', value: true }] });
  }

  /* =================== server =================== */
  function api(path, opts) {
    opts = opts || {};
    var headers = opts.headers || {};
    if (S.token) headers['X-Admin-Token'] = S.token;
    if (opts.json !== undefined) { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(opts.json); }
    return fetch(API + path, { method: opts.method || 'GET', headers: headers, body: opts.body, cache: 'no-store' })
      .then(function (r) {
        return r.text().then(function (txt) {
          var data; try { data = JSON.parse(txt); } catch (e) { data = null; }
          if (!data) throw { message: 'The server did not answer correctly (status ' + r.status + ').', status: r.status, noServer: true };
          if (!r.ok || data.ok === false) {
            if (r.status === 401 && S.token && path !== 'login.php') sessionExpired();
            throw { message: data.error || 'Something went wrong.', status: r.status };
          }
          return data;
        });
      }, function () { throw { message: 'Could not reach the server.', noServer: true }; });
  }
  function detectServer() {
    if (location.protocol === 'file:') return Promise.resolve(false);
    return fetch(API + 'content.php?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok && (r.headers.get('content-type') || '').indexOf('json') !== -1; })
      .catch(function () { return false; });
  }
  function sessionExpired() {
    S.token = null;
    try { sessionStorage.removeItem('adminToken'); } catch (e) {}
    toast('Your login expired. Please log in again. (Unsaved changes are still on screen: log in in a new tab, then come back and save.)', 'bad');
  }

  /* =================== login =================== */
  function showLogin() {
    $('#appView').hidden = true;
    $('#loginView').hidden = false;
    $('#loginDemo').hidden = !S.demo;
    setTimeout(function () { $('#loginUser').focus(); }, 50);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-pw-toggle]');
    if (!t) return;
    var inp = document.getElementById(t.getAttribute('data-pw-toggle'));
    var show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    t.textContent = show ? 'Hide' : 'Show';
  });

  function demoAccount() {
    try { return JSON.parse(localStorage.getItem('adminDemoAccount')) || { username: DEMO_USER, password: DEMO_PASS, isDefault: true }; }
    catch (e) { return { username: DEMO_USER, password: DEMO_PASS, isDefault: true }; }
  }

  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var user = $('#loginUser').value.trim(), pass = $('#loginPass').value;
    var err = $('#loginError'); err.textContent = '';
    if (!user || !pass) { err.textContent = 'Please enter your username and password.'; return; }
    var btn = $('#loginBtn'); btn.disabled = true; btn.textContent = 'Logging in…';
    var done = function () { btn.disabled = false; btn.textContent = 'Log in'; };
    if (S.demo) {
      var a = demoAccount();
      if (user === a.username && pass === a.password) { S.token = 'demo'; S.user = a.username; S.isDefault = !!a.isDefault; done(); enterApp(); }
      else { done(); err.textContent = 'Wrong username or password.'; }
      return;
    }
    api('login.php', { method: 'POST', json: { username: user, password: pass } }).then(function (d) {
      S.token = d.token; S.user = d.username; S.isDefault = !!d.isDefault;
      try { sessionStorage.setItem('adminToken', d.token); } catch (x) {}
      done(); enterApp();
    }).catch(function (x) { done(); err.textContent = x.message; });
  });

  $('#logoutBtn').addEventListener('click', function () {
    if (isDirty() && !window.confirm('You have unsaved changes. Log out anyway?')) return;
    S.token = null;
    try { sessionStorage.removeItem('adminToken'); } catch (e) {}
    S.content = null; S.saved = '';
    if (window.AdminAssistant) window.AdminAssistant.stop();
    $('#loginPass').value = '';
    showLogin();
  });

  /* =================== content load / save =================== */
  function loadContent() {
    if (S.demo) {
      var demo = null;
      try { demo = JSON.parse(localStorage.getItem('siteContentDemo2')); } catch (e) {}
      return Promise.resolve(merge(DEFAULT, demo || DEFAULT));
    }
    return api('content.php?v=' + Date.now()).then(function (d) { return merge(DEFAULT, d); });
  }

  function isDirty() { return S.content && JSON.stringify(S.content) !== S.saved; }
  var dirtyTimer;
  function changed() {
    clearTimeout(dirtyTimer);
    dirtyTimer = setTimeout(updateStatus, 120);
  }
  function updateStatus() {
    var st = $('#saveStatus'), dirty = isDirty();
    st.className = 'status' + (S.saving ? ' is-saving' : dirty ? ' is-dirty' : '');
    st.lastChild.textContent = S.saving ? ' Saving…' : dirty ? ' Unsaved changes' : ' All changes saved';
    $('#saveBtn').disabled = !dirty || S.saving;
    updateCounts();
  }

  function validate(c) {
    var errs = [];
    var email = String(c.contact.email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errs.push(['contact', 'Contact & social: the email address does not look right.']);
    c.contact.whatsapp = String(c.contact.whatsapp || '').replace(/\D/g, '');
    if (c.contact.whatsapp && c.contact.whatsapp.length < 8) errs.push(['contact', 'Contact & social: the WhatsApp number is too short. Use the full number with country code.']);
    ['linkedin', 'instagram', 'facebook', 'youtube', 'tiktok', 'formEndpoint'].forEach(function (k) {
      var v = String(c.contact[k] || '').trim();
      if (v && !/^https?:\/\//i.test(v) && /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(v.replace(/^\/+/, ''))) v = 'https://' + v.replace(/^\/+/, '');
      c.contact[k] = v;
      if (v && !/^https?:\/\//i.test(v)) errs.push(['contact', 'Contact & social: the ' + k + ' link must be a full link, e.g. https://www.' + k + '.com/yourname']);
    });
    // links: add https:// when missing, and check they are real links
    function fixLink(o, k, where, allowFile) {
      var v = MLK.norm(o[k]); o[k] = v;
      if (!v) return;
      var ok = /^https?:\/\//i.test(v) || (allowFile && /^(assets|uploads)\//i.test(v));
      if (!ok) errs.push([where[0], where[1] + ': "' + v.slice(0, 40) + '" is not a full link. Copy it from the address bar (it starts with https://).']);
    }
    (c.projects.items || []).forEach(function (p, i) { var w = ['projects', 'Project "' + (p.title || i + 1) + '"']; fixLink(p, 'demo', w); fixLink(p, 'video', w, true); });
    var ids = {};
    (c.projects.items || []).forEach(function (p, i) {
      if (!p.id) p.id = slug(p.title) + '-' + rid();
      if (ids[p.id]) p.id = slug(p.title) + '-' + rid();
      ids[p.id] = 1;
      if (!String(p.title || '').trim()) errs.push(['projects', 'Portfolio project number ' + (i + 1) + ' has no title.']);
    });
    (c.services.items || []).forEach(function (s, i) {
      if (!s.id) s.id = slug(s.title) + '-' + rid();
      if (!String(s.title || '').trim()) errs.push(['services', 'Service number ' + (i + 1) + ' has no name.']);
    });
    (c.awards.items || []).forEach(function (a, i) {
      a.link = String(a.link || '').trim();
      if (a.link && !/^(https?:\/\/|uploads\/|data:)/i.test(a.link)) errs.push(['awards', 'Award "' + (a.title || i + 1) + '": the link must start with https://']);
      if (!String(a.title || '').trim()) errs.push(['awards', 'Award number ' + (i + 1) + ' has no title.']);
    });
    return errs;
  }

  function save(opts) {
    opts = opts || {};
    if (S.saving) return Promise.resolve(false);
    var errs = validate(S.content);
    if (errs.length) {
      dialog({ title: 'Please fix this first', body: h('div', null, errs.map(function (e) { return h('p', { text: '• ' + e[1] }); })), actions: [{ label: 'Go there', kind: 'primary', value: errs[0][0] }] })
        .then(function (sec) { if (sec) go(sec); });
      return Promise.resolve(false);
    }
    S.saving = true; updateStatus();
    var snapshot = JSON.stringify(S.content);
    var job;
    if (S.demo) {
      job = new Promise(function (res, rej) {
        try { localStorage.setItem('siteContentDemo2', snapshot); res(); }
        catch (e) { rej({ message: 'This browser has no more room for demo changes (images take space). On your real hosting there is no such limit.' }); }
      });
    } else {
      job = api('save.php', { method: 'POST', json: { content: S.content } });
    }
    return job.then(function () {
      S.saved = snapshot; S.saving = false; updateStatus();
      toast(opts.message || (S.demo ? 'Saved in this browser (demo mode).' : 'Saved! Your live website is updated.'), 'good', { href: SITE_URL, text: 'View website ↗' });
      return true;
    }).catch(function (x) {
      S.saving = false; updateStatus();
      toast('Not saved: ' + x.message, 'bad');
      return false;
    });
  }
  $('#saveBtn').addEventListener('click', function () { save(); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('#appView').hidden) { e.preventDefault(); if (isDirty()) save(); }
  });
  window.addEventListener('beforeunload', function (e) { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });

  /* =================== image / file upload =================== */
  function loadImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { res({ img: img, url: url }); };
      img.onerror = function () { URL.revokeObjectURL(url); rej({ message: 'This file is not an image the browser can read.' }); };
      img.src = url;
    });
  }
  // Makes photos smaller (max width) so the website stays fast
  function prepareImage(file, maxW, quality) {
    if (file.type === 'image/gif' && file.size < 4 * 1024 * 1024) return Promise.resolve(file);
    return loadImage(file).then(function (o) {
      var w = o.img.naturalWidth || 1200, hgt = o.img.naturalHeight || 800;
      var scale = Math.min(1, maxW / w);
      var cw = Math.round(w * scale), ch = Math.round(hgt * scale);
      var c = document.createElement('canvas'); c.width = cw; c.height = ch;
      var ctx = c.getContext('2d');
      var keepAlpha = /png|webp|svg|gif/.test(file.type);
      if (!keepAlpha) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch); }
      ctx.drawImage(o.img, 0, 0, cw, ch);
      URL.revokeObjectURL(o.url);
      var type = keepAlpha ? 'image/png' : 'image/jpeg';
      return new Promise(function (res) {
        c.toBlob(function (blob) {
          // keep the original if it is already smaller and allowed
          if (blob && /jpeg|png|webp/.test(file.type) && scale === 1 && file.size <= blob.size) res(file);
          else res(new File([blob], (file.name || 'image').replace(/\.[^.]+$/, '') + (type === 'image/png' ? '.png' : '.jpg'), { type: type }));
        }, type, quality);
      });
    });
  }
  function toDataURL(blob) {
    return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(blob); });
  }
  function uploadFile(file, kind) {
    var isPdf = kind === 'pdf';
    if (isPdf && file.type !== 'application/pdf') return Promise.reject({ message: 'Please choose a PDF file.' });
    if (!isPdf && !/^image\//.test(file.type)) return Promise.reject({ message: 'Please choose an image file (JPG, PNG, WEBP or GIF).' });
    var maxW = kind === 'thumb' ? 1280 : kind === 'avatar' ? 800 : 1600;
    var prep = isPdf ? Promise.resolve(file) : prepareImage(file, S.demo ? Math.min(maxW, 1000) : maxW, S.demo ? 0.78 : 0.86);
    return prep.then(function (f) {
      if (S.demo) {
        if (f.size > 1.5 * 1024 * 1024) throw { message: 'In demo mode files must be under 1.5 MB. On your real hosting larger files are fine.' };
        return toDataURL(f);
      }
      var limit = 8 * 1024 * 1024;
      if (f.size > limit) throw { message: 'This file is too large (max 8 MB).' };
      var fd = new FormData(); fd.append('file', f, f.name || 'upload');
      return api('upload.php', { method: 'POST', body: fd }).then(function (d) { return d.url; });
    });
  }

  /* =================== form fields =================== */
  function fieldWrap(spec, control) {
    return h('div', { class: 'field' + (spec.wide ? ' field--wide' : '') },
      spec.label ? h('label', { class: 'field__label', text: spec.label, for: control.id || null }) : null,
      control,
      spec.help ? h('span', { class: 'field__help', text: spec.help }) : null);
  }
  var fid = 0;
  function F(spec, base, onChange) {
    var key = spec.key, id = 'f' + (++fid);
    var val = get(base, key);
    var notify = function () { if (onChange) onChange(); changed(); };

    if (spec.type === 'toggle') {
      var cb = h('input', { type: 'checkbox', id: id });
      cb.checked = !!val;
      cb.addEventListener('change', function () { set(base, key, cb.checked); notify(); });
      return h('label', { class: 'toggle', for: id }, cb, h('span', { class: 'toggle__ui' }), h('span', { text: spec.label }));
    }
    if (spec.type === 'select' || spec.type === 'icon' || spec.type === 'rating') {
      var opts = spec.type === 'icon' ? SERVICE_ICONS : spec.type === 'rating' ? [[5, '★★★★★ (5)'], [4, '★★★★ (4)'], [3, '★★★ (3)'], [2, '★★ (2)'], [1, '★ (1)']] : spec.options;
      var sel = h('select', { id: id });
      opts.forEach(function (o) { var op = h('option', { value: String(o[0]), text: o[1] }); if (String(val) === String(o[0])) op.selected = true; sel.appendChild(op); });
      var prev = spec.type === 'icon' ? h('span', { class: 'icon-preview' }, icon(val || 'star', 22)) : null;
      sel.addEventListener('change', function () {
        set(base, key, spec.type === 'rating' ? Number(sel.value) : sel.value);
        if (prev) { prev.innerHTML = ''; prev.appendChild(icon(sel.value, 22)); }
        notify();
      });
      var ctl = prev ? h('div', { style: 'display:flex;gap:10px;align-items:center' }, prev, sel) : sel;
      if (prev) ctl.id = '';
      return fieldWrap(spec, prev ? ctl : sel);
    }
    if (spec.type === 'image' || spec.type === 'pdf') return imageField(spec, base, notify, id);

    var isArea = spec.type === 'textarea' || spec.type === 'lines';
    var inp = h(isArea ? 'textarea' : 'input', { id: id, placeholder: spec.placeholder || null, rows: isArea ? (spec.rows || (spec.type === 'lines' ? 4 : 3)) : null });
    if (!isArea) inp.type = spec.type === 'email' ? 'email' : spec.type === 'url' ? 'url' : spec.type === 'number' ? 'number' : 'text';
    if (spec.type === 'lines') inp.value = (val || []).join('\n');
    else if (spec.type === 'tags') inp.value = (val || []).join(', ');
    else inp.value = val == null ? '' : val;
    inp.addEventListener('input', function () {
      var v = inp.value;
      if (spec.type === 'lines') v = v.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      else if (spec.type === 'tags') v = v.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      else if (spec.type === 'number') v = v === '' ? '' : Number(v);
      set(base, key, v);
      if (spec.after) spec.after(v, hint);
      notify();
    });
    var hint = spec.after ? h('span', { class: 'field__help' }) : null;
    var wrap = fieldWrap(spec, inp);
    if (hint) { wrap.appendChild(hint); spec.after(val, hint); }
    return wrap;
  }

  function imageField(spec, base, notify, id) {
    var isPdf = spec.type === 'pdf';
    var file = h('input', { type: 'file', accept: isPdf ? 'application/pdf' : 'image/jpeg,image/png,image/webp,image/gif', id: id });
    var preview = isPdf ? h('div', { class: 'imgf__preview', style: 'display:grid;place-items:center;font-weight:800;color:var(--p2)', text: 'PDF' })
      : h('img', { class: 'imgf__preview' + (spec.round ? ' imgf__preview--round' : ''), alt: '' });
    var name = h('span', { class: 'imgf__name' });
    var upBtn = h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: 'Upload new' });
    var rmBtn = spec.optional ? h('button', { type: 'button', class: 'btn btn--danger btn--sm', text: 'Remove' }) : null;
    var openLink = isPdf ? h('a', { class: 'btn btn--ghost btn--sm', target: '_blank', rel: 'noopener', text: 'Open' }) : null;
    var box = h('div', { class: 'imgf' }, preview, h('div', { class: 'imgf__info' }, name, h('div', { class: 'imgf__btns' }, upBtn, openLink, rmBtn)), file);
    function show() {
      var v = get(base, spec.key);
      if (!isPdf) { if (v) preview.src = assetUrl(v); else preview.removeAttribute('src'); }
      name.textContent = v ? fileName(v) : (spec.emptyText || 'No image yet');
      upBtn.textContent = v ? 'Change' : 'Upload';
      if (rmBtn) rmBtn.hidden = !v;
      if (openLink) { openLink.href = assetUrl(v); openLink.hidden = !v; }
    }
    upBtn.addEventListener('click', function () { file.click(); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      box.classList.add('is-busy');
      name.textContent = 'Uploading…';
      uploadFile(f, isPdf ? 'pdf' : (spec.kind || 'photo')).then(function (url) {
        set(base, spec.key, url);
        show(); notify();
        toast(isPdf ? 'File uploaded. Press "Save changes" to publish it.' : 'Image uploaded. Press "Save changes" to publish it.', 'good');
      }).catch(function (x) { show(); toast(x.message || 'Upload failed.', 'bad'); })
        .then(function () { box.classList.remove('is-busy'); file.value = ''; });
    });
    if (rmBtn) rmBtn.addEventListener('click', function () { set(base, spec.key, ''); show(); notify(); });
    show();
    return fieldWrap(spec, box);
  }

  /* =================== lists (add / remove / reorder) =================== */
  function L(spec, base) {
    var arr = get(base, spec.key);
    if (!Array.isArray(arr)) { arr = []; set(base, spec.key, arr); }
    var listEl = h('div', { class: 'list' });
    var wrap = h('div', null,
      spec.label ? h('div', { class: 'field__label', style: 'margin-bottom:8px', text: spec.label }) : null,
      spec.help ? h('p', { class: 'field__help', style: 'margin:-4px 0 10px', text: spec.help }) : null,
      listEl);
    var addBtn = h('button', { type: 'button', class: 'btn btn--ghost btn--sm add-btn' }, icon('plus', 16), ' ' + (spec.addLabel || 'Add new'));
    wrap.appendChild(addBtn);

    function draw() {
      listEl.innerHTML = '';
      if (!arr.length) listEl.appendChild(h('div', { class: 'list-empty', text: spec.emptyText || 'Nothing here yet. Click "' + (spec.addLabel || 'Add new') + '" to add one.' }));
      arr.forEach(function (item, i) { listEl.appendChild(card(item, i)); });
    }
    function card(item, i) {
      var open = S.open.has(item);
      var titleEl = h('span', { class: 'item__title' });
      var metaEl = h('span', { class: 'item__meta' });
      var thumb = spec.thumb ? h('img', { class: 'item__thumb', alt: '' }) : h('span', { class: 'item__num', text: String(i + 1) });
      function refreshHead() {
        titleEl.textContent = (spec.title ? spec.title(item) : '') || 'Untitled';
        metaEl.textContent = spec.meta ? spec.meta(item) : '';
        if (spec.thumb) { var t = spec.thumb(item); if (t) thumb.src = assetUrl(t); else thumb.removeAttribute('src'); }
      }
      refreshHead();
      var body = h('div', { class: 'item__body' });
      var toggleBtn = h('button', { type: 'button', class: 'item__toggle', 'aria-expanded': open ? 'true' : 'false' }, thumb, h('span', { style: 'min-width:0;display:grid' }, titleEl, metaEl));
      var up = h('button', { type: 'button', class: 'icon-btn', title: 'Move up', 'aria-label': 'Move up', disabled: i === 0 }, icon('up'));
      var down = h('button', { type: 'button', class: 'icon-btn', title: 'Move down', 'aria-label': 'Move down', disabled: i === arr.length - 1 }, icon('down'));
      var del = h('button', { type: 'button', class: 'icon-btn icon-btn--del', title: 'Delete', 'aria-label': 'Delete' }, icon('trash'));
      var el = h('div', { class: 'item' + (open ? ' is-open' : '') },
        h('div', { class: 'item__head' }, toggleBtn, h('div', { class: 'item__tools' }, up, down, del)), body);
      function fill() {
        body.innerHTML = '';
        spec.fields.forEach(function (f) {
          if (f.row) { var g = h('div', { class: f.row === 3 ? 'grid3' : 'grid2' }); f.items.forEach(function (ff) { g.appendChild(F(ff, item, refreshHead)); }); body.appendChild(g); }
          else body.appendChild(F(f, item, refreshHead));
        });
      }
      body.hidden = !open;
      if (open) fill();
      toggleBtn.addEventListener('click', function () {
        var nowOpen = body.hidden;
        if (nowOpen) { S.open.add(item); fill(); } else S.open.delete(item);
        body.hidden = !nowOpen;
        el.classList.toggle('is-open', nowOpen);
        toggleBtn.setAttribute('aria-expanded', nowOpen ? 'true' : 'false');
      });
      up.addEventListener('click', function () { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); draw(); changed(); });
      down.addEventListener('click', function () { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); draw(); changed(); });
      del.addEventListener('click', function () {
        confirmDelete('"' + ((spec.title && spec.title(item)) || 'this item') + '"').then(function (ok) {
          if (!ok) return; arr.splice(arr.indexOf(item), 1); draw(); changed();
          toast('Deleted. Press "Save changes" to update your website.');
        });
      });
      return el;
    }
    addBtn.addEventListener('click', function () {
      var item = spec.create();
      if (spec.addToTop) arr.unshift(item); else arr.push(item);
      S.open.add(item);
      draw(); changed();
      var cards = listEl.querySelectorAll('.item');
      var target = cards[spec.addToTop ? 0 : cards.length - 1];
      if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); var inp = target.querySelector('input:not([type=checkbox]):not([type=file]), textarea'); if (inp) setTimeout(function () { inp.focus(); inp.select && inp.select(); }, 350); }
    });
    draw();
    return wrap;
  }

  /* =================== building blocks for pages =================== */
  function card(title, sub) {
    var c = h('div', { class: 'card' }, h('h2', { text: title }), sub ? h('p', { class: 'card__sub', text: sub }) : null);
    for (var i = 2; i < arguments.length; i++) add(c, arguments[i]);
    return c;
  }
  function row() { var g = h('div', { class: 'grid2' }); for (var i = 0; i < arguments.length; i++) add(g, arguments[i]); return g; }
  function pageHead(title, desc, anchor) {
    return h('div', { class: 'page-head' },
      h('div', null, h('h1', { text: title }), desc ? h('p', { text: desc }) : null),
      anchor ? h('a', { class: 'btn btn--ghost btn--sm', href: SITE_URL + anchor, target: '_blank', rel: 'noopener', text: 'See it on the website ↗' }) : null);
  }
  function headingFields(base) {
    return row(F({ key: 'title', label: 'Heading (normal colour)' }, base), F({ key: 'titleAccent', label: 'Heading (coloured part)' }, base));
  }
  function gotoBtn(label, sec) { return h('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: label, on: { click: function () { go(sec); } } }); }

  var MLK = window.MediaLink || { parse: function () { return {}; }, norm: function (u) { return u || ''; }, describe: function () { return ''; } };
  function linkHint(v, hint) { hint.textContent = MLK.describe(v); hint.style.color = /^⚠/.test(hint.textContent) ? 'var(--warn)' : ''; }
  // Live link of a project: says what will show, with a small live preview to check the link
  function liveHint(v, hint) {
    hint.textContent = MLK.describe(v, 'live');
    hint.style.color = /^⚠/.test(hint.textContent) ? 'var(--warn)' : '';
    clearTimeout(hint._t);
    var L = MLK.live ? MLK.live({ demo: v }) : { kind: '' };
    if (!L.kind) return;
    // wait until typing/pasting has stopped
    hint._t = setTimeout(function () { livePreview(L, hint); }, 900);
  }
  function livePreview(L, hint) {
    if (L.kind === 'site') {
      var im = h('img', { class: 'live-prev', alt: 'Live picture of the website', src: L.shot });
      im.setAttribute('data-shot', '1');
      im.setAttribute('data-fallback', '');
      hint.appendChild(h('span', { class: 'live-prev__wrap' }, im, h('small', { text: 'Live picture (can take up to 30 seconds the first time). If it stays empty, open the link to check it works.' })));
    } else if (L.kind === 'sheet') {
      hint.appendChild(h('span', { class: 'live-prev__wrap' }, h('iframe', { class: 'live-prev', src: L.embed, title: 'Sheet preview' }),
        h('small', { text: 'If you see "You need access" or a sign-in page here, in Google Sheets click Share → General access → "Anyone with the link" → Viewer.' })));
    }
  }
  var VIDEO_HELP = 'Paste a link and it plays on your website, nothing to download: YouTube, Instagram (reel, post or ad post), TikTok, Facebook, Vimeo or Google Drive. A Google Sheet link shows the sheet itself (share it as "Anyone with the link can view").';
  var LIVE_HELP = 'Where people can see the real project: the live website, the Google Sheet / Excel file, or a post about it. Opens in a new tab.';
  function coverOf(x) { return x.poster || x.image || MLK.parse(x.video).thumb || ''; }
  // project list picture: the live website picture when the project has one
  function projectCover(x) { var c = MLK.cover ? MLK.cover(x, function (v) { return v; }, '') : { img: coverOf(x) }; return c.img || coverOf(x); }
  var videoItemFields = [
    { key: 'video', label: 'Video link (plays on your website)', type: 'url', placeholder: 'https://www.youtube.com/…  or  https://www.instagram.com/reel/…', help: VIDEO_HELP, after: linkHint },
    { key: 'link', label: 'Live link (optional)', type: 'url', placeholder: 'https://…', help: LIVE_HELP, after: linkHint },
    { row: 2, items: [{ key: 'title', label: 'Title' }, { key: 'subtitle', label: 'Short description' }] },
    { row: 2, items: [{ key: 'tag', label: 'Label (e.g. Reel, Promo video)' }, { key: 'duration', label: 'Length (e.g. 0:30)' }] },
    { key: 'poster', label: 'Cover image (optional)', type: 'image', kind: 'thumb', optional: true, help: 'YouTube videos get their cover picture automatically. For Instagram/TikTok, upload a screenshot as the cover.' }
  ];

  /* =================== PAGES =================== */
  var C = function () { return S.content; };
  var PAGES = {
    dashboard: { label: 'Dashboard', icon: 'grid', render: renderDashboard },

    home: { group: 'Pages', label: 'Home page', icon: 'home', desc: 'The top of your website: your name, title, intro and buttons.', render: function () {
      var c = C();
      return [pageHead('Home page', 'Edit the first thing visitors see.', '#home'),
        card('Top of the page', 'Your name, title and introduction.',
          F({ key: 'available', label: 'Show the green "Available for work" badge', type: 'toggle' }, c.home),
          F({ key: 'availableText', label: 'Badge text' }, c.home),
          row(F({ key: 'hello', label: 'Small greeting' }, c.home), F({ key: 'name', label: 'Your name (big title)' }, c.home)),
          F({ key: 'titleStatic', label: 'Job title', help: 'Shown before the changing words.' }, c.home),
          F({ key: 'rotatingWords', label: 'Changing words after the job title', type: 'lines', help: 'One per line. They change every few seconds.' }, c.home),
          F({ key: 'intro', label: 'Introduction', type: 'textarea', rows: 4 }, c.home),
          row(F({ key: 'buttonPrimary', label: 'Main button text (goes to Contact)' }, c.home), F({ key: 'buttonSecondary', label: 'Second button text (goes to Projects)' }, c.home)),
          F({ key: 'techChips', label: 'Small skill labels', type: 'tags', help: 'Separate with commas, e.g. HTML, CSS, JavaScript' }, c.home)),
        card('Your 3D picture (right side of the top section)', 'Your picture stands there with your name in big letters behind you. It turns to look at the mouse.',
          F({ key: 'heroVisual', label: 'What to show on the right side', type: 'select', options: [['avatar', 'My 3D picture (looks at the mouse)'], ['laptop', '3D laptop with code']] }, c.home),
          F({ key: 'heroAvatar', label: 'Your 3D picture', type: 'image', kind: 'photo', help: 'Best: a PNG picture with NO background: only you, standing, the whole body from head to shoes, looking straight. A normal photo also works, but its background will show. Leave no empty space above your head.' }, c.images),
          row(F({ key: 'avatarHello', label: 'Small text behind you' }, c.home), F({ key: 'avatarName', label: 'Big name behind you' }, c.home)),
          F({ key: 'headMove', label: 'Head turns on its own (looks at the mouse)', type: 'toggle' }, c.home),
          F({ key: 'neckLine', label: 'Where your neck is in the picture (% from the top, optional)', type: 'number', help: 'Leave it empty: the website finds your neck by itself in a picture with no background. Only if you see a line or a jump at the collar, type a number (e.g. 24) and look at the website, or turn off "Head turns on its own".' }, c.home)),
        card('Profile card and photo', 'The small card next to your 3D picture. The photo is also used in About and in the WhatsApp chat.',
          F({ key: 'profile', label: 'Profile photo', type: 'image', round: true, kind: 'avatar' }, c.images),
          row(F({ key: 'profileRole', label: 'Role under your name' }, c.home), F({ key: 'location', label: 'Location line' }, c.home))),
        card('Featured work', 'The project cards under the top section. Choose which projects appear in "Portfolio projects" (tick "Show in Featured work").',
          row(F({ key: 'featuredTitle', label: 'Heading' }, c.home), F({ key: 'featuredSubtitle', label: 'Short line under it' }, c.home)),
          h('div', { style: 'margin-bottom:16px' }, gotoBtn('Choose featured projects →', 'projects')))];
    } },

    about: { group: 'Pages', label: 'About', icon: 'user', desc: 'Your story, numbers, journey, goals and CV.', render: function () {
      var a = C().about;
      return [pageHead('About', 'Your story, numbers, journey, goals and CV.', '#about'),
        card('Text', null, headingFields(a),
          F({ key: 'lead', label: 'First paragraph (bigger text)', type: 'textarea' }, a),
          F({ key: 'text', label: 'Second paragraph', type: 'textarea', rows: 4 }, a)),
        card('Badges on your photo', 'The small cards on top of your photo. (Change the photo in Home page or All images.)',
          row(F({ key: 'badgeYears', label: 'Years number (e.g. 5)' }, a), F({ key: 'badgeYearsText', label: 'Years text' }, a)),
          row(F({ key: 'badgeClients', label: 'Clients number (e.g. 50+)' }, a), F({ key: 'badgeClientsText', label: 'Clients text' }, a))),
        card('Info boxes', 'Small boxes like Name, Role, Languages.',
          L({ key: 'info', addLabel: 'Add info box', title: function (x) { return x.label + (x.value ? ': ' + x.value : ''); }, create: function () { return { label: 'New', value: '' }; },
            fields: [{ row: 2, items: [{ key: 'label', label: 'Label' }, { key: 'value', label: 'Value' }] }] }, a)),
        card('Numbers', 'The big counting numbers. Use only true numbers.',
          L({ key: 'stats', addLabel: 'Add number', title: function (x) { return (x.value || '') + (x.suffix || '') + ' ' + (x.label || ''); }, create: function () { return { value: '10', suffix: '+', label: 'New number' }; },
            fields: [{ row: 3, items: [{ key: 'value', label: 'Number (e.g. 50 or 4.9)' }, { key: 'suffix', label: 'After the number (e.g. + or /5)' }, { key: 'label', label: 'Text' }] }] }, a)),
        card('My journey', 'The timeline. The last step is highlighted as "today".',
          L({ key: 'journey', addLabel: 'Add step', title: function (x) { return x.title; }, meta: function (x) { return x.tag; }, create: function () { return { tag: 'New', title: 'New step', text: '' }; },
            fields: [{ row: 2, items: [{ key: 'tag', label: 'Small label (e.g. 2024 or Today)' }, { key: 'title', label: 'Title' }] }, { key: 'text', label: 'Text', type: 'textarea' }] }, a)),
        card('My goals', null,
          L({ key: 'goals', addLabel: 'Add goal', title: function (x) { return x.title; }, create: function () { return { title: 'New goal', text: '' }; },
            fields: [{ key: 'title', label: 'Title' }, { key: 'text', label: 'Text', type: 'textarea' }] }, a)),
        card('CV (download button)', 'Upload your CV as a PDF. Remove it to hide the "Download CV" button.',
          F({ key: 'cvFile', label: 'CV file (PDF)', type: 'pdf', optional: true, emptyText: 'No CV uploaded' }, a))];
    } },

    services: { group: 'Pages', label: 'Services & prices', icon: 'briefcase', count: function () { return C().services.items.length; }, desc: 'Add, remove and price your services.', render: function () {
      var s = C().services;
      return [pageHead('Services & prices', 'Add or remove services at any time and set a price for each one.', '#services'),
        card('Section text', null, headingFields(s), F({ key: 'subtitle', label: 'Text under the heading', type: 'textarea' }, s)),
        card('Prices', 'Prices appear on each service card. Leave a price empty to show only "Get a quote".',
          F({ key: 'showPrices', label: 'Show prices on the website', type: 'toggle' }, s),
          row(F({ key: 'currency', label: 'Currency sign', help: 'e.g. $  €  £  Rs  Ft' }, s), h('div'))),
        card('Your services', null,
          L({ key: 'items', addLabel: 'Add service', thumb: null, title: function (x) { return x.title; },
            meta: function (x) { return x.price ? ((/^\d/.test(x.price) ? (s.currency || '') : '') + x.price) : 'No price'; },
            create: function () { return { id: 'service-' + rid(), icon: 'star', title: 'New service', description: '', features: [], price: '', priceLabel: 'Starting from' }; },
            fields: [
              { row: 2, items: [{ key: 'title', label: 'Service name' }, { key: 'icon', label: 'Icon', type: 'icon' }] },
              { key: 'description', label: 'Short description', type: 'textarea' },
              { key: 'features', label: 'What is included', type: 'lines', help: 'One per line. Shown with green ticks.' },
              { row: 2, items: [{ key: 'price', label: 'Price', placeholder: 'e.g. 299', help: 'A number (currency is added) or text like "On request". Empty = no price.' }, { key: 'priceLabel', label: 'Text before the price', placeholder: 'Starting from' }] }
            ] }, s)),
        card('How I work', 'The steps under the services.',
          L({ key: 'process', addLabel: 'Add step', title: function (x) { return x.title; }, create: function () { return { title: 'New step', text: '' }; },
            fields: [{ key: 'title', label: 'Title' }, { key: 'text', label: 'Text', type: 'textarea' }] }, s)),
        card('Box at the end of Services', null,
          F({ key: 'ctaTitle', label: 'Heading' }, s), F({ key: 'ctaText', label: 'Text' }, s))];
    } },

    projects: { group: 'Pages', label: 'Portfolio projects', icon: 'folder', count: function () { return C().projects.items.length; }, desc: 'Add or remove projects, pictures and details.', render: function () {
      var p = C().projects;
      var catName = function (v) { return (CATEGORIES.filter(function (c) { return c[0] === v; })[0] || ['', ''])[1]; };
      return [pageHead('Portfolio projects', 'Add or remove projects. Each project also gets its own detail page automatically.', '#projects'),
        card('Section text', null, headingFields(p),
          F({ key: 'subtitle', label: 'Text under the heading', type: 'textarea' }, p),
          F({ key: 'note', label: 'Small note under the projects', help: 'Leave empty to hide it (delete it when your real projects are in).' }, p)),
        card('Projects', 'Click a project to edit it. Use the arrows to change the order.',
          L({ key: 'items', addLabel: 'Add project', addToTop: true, thumb: projectCover, title: function (x) { return x.title; },
            meta: function (x) { return catName(x.category) + (x.featured ? '  ·  ★ Featured' : ''); },
            create: function () { return { id: 'project-' + rid(), title: 'New project', category: 'web', image: '', short: '', description: '', client: '', year: String(new Date().getFullYear()), role: '', tools: [], features: [], challenge: '', solution: '', results: [], demo: '', featured: false }; },
            fields: [
              { key: 'featured', label: 'Show in "Featured work" on the Home page', type: 'toggle' },
              { row: 2, items: [{ key: 'title', label: 'Project name' }, { key: 'category', label: 'Category (for the filters)', type: 'select', options: CATEGORIES }] },
              { key: 'image', label: 'Project picture (thumbnail)', type: 'image', kind: 'photo', help: 'Not needed when the Live link below is a website or a Google Sheet: the live picture is shown automatically. This picture is then only used if the live picture cannot be made. Best size: wide, about 1600 × 1000 pixels.' },
              { key: 'short', label: 'One-line description (on the card)' },
              { key: 'description', label: 'Overview', type: 'textarea', rows: 4 },
              { row: 3, items: [{ key: 'client', label: 'Client' }, { key: 'year', label: 'Year' }, { key: 'role', label: 'My role' }] },
              { key: 'tools', label: 'Tools used', type: 'tags', help: 'Separate with commas.' },
              { key: 'features', label: 'What I did', type: 'lines', help: 'One per line.' },
              { key: 'challenge', label: 'The challenge (project page)', type: 'textarea' },
              { key: 'solution', label: 'The solution (project page)', type: 'textarea' },
              { key: 'results', label: 'The result (project page)', type: 'lines', help: 'One per line.' },
              { key: 'demo', label: 'Live link (website, Google Sheet, Excel file…)', type: 'url', placeholder: 'https://…', help: LIVE_HELP + ' A website link shows a live picture of the website, and a Google Sheet link shows the sheet itself, automatically. The button gets the right name automatically (e.g. "Open spreadsheet").', after: liveHint },
              { key: 'useOwnImage', label: 'Use my uploaded picture instead of the live picture', type: 'toggle' },
              { key: 'video', label: 'Video or preview (optional, shows inside your website)', type: 'url', placeholder: 'https://www.instagram.com/reel/…  or  https://docs.google.com/spreadsheets/…', help: VIDEO_HELP, after: linkHint }
            ] }, p))];
    } },


    awards: { group: 'Pages', label: 'Awards & achievements', icon: 'trophy', count: function () { return C().awards.items.length; }, desc: 'Certificates, awards and milestones.', render: function () {
      var a = C().awards;
      return [pageHead('Awards & achievements', 'Add or remove awards, certificates and milestones. The section is hidden on the website while the list is empty.', '#awards'),
        card('Section text', null, headingFields(a), F({ key: 'subtitle', label: 'Text under the heading' }, a)),
        card('Awards & achievements', null,
          L({ key: 'items', addLabel: 'Add award or achievement', addToTop: true, thumb: function (x) { return x.image; }, title: function (x) { return x.title; }, meta: function (x) { return [x.issuer, x.year].filter(Boolean).join(' · '); },
            emptyText: 'No awards yet. Add a certificate, award or milestone (for example a course certificate).',
            create: function () { return { title: 'New award', issuer: '', year: String(new Date().getFullYear()), description: '', image: '', link: '' }; },
            fields: [
              { row: 2, items: [{ key: 'title', label: 'Title' }, { key: 'year', label: 'Year' }] },
              { key: 'issuer', label: 'Given by (organisation)' },
              { key: 'description', label: 'Short description', type: 'textarea' },
              { key: 'image', label: 'Picture or certificate image (optional)', type: 'image', optional: true, kind: 'photo' },
              { key: 'link', label: 'Link to the certificate (optional)', type: 'url', placeholder: 'https://…' }
            ] }, a))];
    } },

    reviews: { group: 'Pages', label: 'Client reviews', icon: 'chat', count: function () { return C().testimonials.items.length; }, desc: 'Reviews from real clients.', render: function () {
      var t = C().testimonials;
      return [pageHead('Client reviews', 'Only add real reviews from real clients. While the list is empty, the website shows "Client reviews are on their way".', '#testimonials'),
        card('Section text', null, headingFields(t), F({ key: 'subtitle', label: 'Text under the heading' }, t)),
        card('Reviews', null,
          L({ key: 'items', addLabel: 'Add review', addToTop: true, thumb: function (x) { return x.photo; }, title: function (x) { return x.name; }, meta: function (x) { return '★'.repeat(Number(x.rating) || 5) + (x.role ? ' · ' + x.role : ''); },
            emptyText: 'No reviews yet.',
            create: function () { return { name: '', role: '', project: '', rating: 5, text: '', photo: '' }; },
            fields: [
              { row: 2, items: [{ key: 'name', label: 'Client name' }, { key: 'role', label: 'Job title and company' }] },
              { row: 2, items: [{ key: 'project', label: 'Service they used' }, { key: 'rating', label: 'Rating', type: 'rating' }] },
              { key: 'text', label: 'What they said', type: 'textarea', rows: 4 },
              { key: 'photo', label: 'Client photo (optional)', type: 'image', optional: true, round: true, kind: 'avatar' }
            ] }, t))];
    } },

    contact: { group: 'Pages', label: 'Contact & social', icon: 'mail', desc: 'Email, WhatsApp, social media links.', render: function () {
      var k = C().contact;
      return [pageHead('Contact & social media', 'How people reach you. These details are used everywhere on the website.', '#contact'),
        card('Section text', null, headingFields(k), F({ key: 'lead', label: 'Text under the heading', type: 'textarea' }, k)),
        card('Your contact details', null,
          F({ key: 'email', label: 'Email address', type: 'email' }, k),
          F({ key: 'whatsapp', label: 'WhatsApp number', help: 'Full number with country code, digits only. Example for Pakistan: 923120156783 (0312 0156783 without the first 0, with 92 in front).',
            after: function (v, hint) { var d = String(v || '').replace(/\D/g, ''); hint.textContent = d ? 'Visitors will chat with: +' + d + (d.length < 10 ? '  (looks too short)' : '') : 'Empty: WhatsApp buttons show "coming soon".'; } }, k),
          F({ key: 'whatsappMessage', label: 'Ready-made WhatsApp message', type: 'textarea', help: 'Visitors see this text already typed when WhatsApp opens.' }, k),
          F({ key: 'location', label: 'Location line' }, k),
          F({ key: 'available', label: 'Show the green "Available" label', type: 'toggle' }, k)),
        card('Social media links', 'Paste the full link to your profile. Leave a box empty to show that icon as "coming soon".',
          row(F({ key: 'linkedin', label: 'LinkedIn', type: 'url', placeholder: 'https://linkedin.com/in/…' }, k), F({ key: 'instagram', label: 'Instagram', type: 'url', placeholder: 'https://instagram.com/…' }, k)),
          row(F({ key: 'facebook', label: 'Facebook', type: 'url', placeholder: 'https://facebook.com/…' }, k), F({ key: 'youtube', label: 'YouTube', type: 'url', placeholder: 'https://youtube.com/@…' }, k)),
          F({ key: 'tiktok', label: 'TikTok', type: 'url', placeholder: 'https://www.tiktok.com/@…' }, k)),
        card('Contact form', 'Optional. Without this, "Send Message" opens the visitor\'s email app with the message ready.',
          F({ key: 'formEndpoint', label: 'Form service link (for messages straight to your inbox)', type: 'url', placeholder: 'https://formspree.io/f/…', help: 'Create a free form at formspree.io and paste its link here.' }, k))];
    } },

    theme: { group: 'Design', label: 'Colour theme', icon: 'palette', desc: 'Change the colours of the whole website.', render: renderThemes },
    images: { group: 'Design', label: 'All images', icon: 'image', desc: 'Every picture on your website in one place.', render: renderImages },
    settings: { group: 'Settings', label: 'Site settings', icon: 'settings', desc: 'Website name, Google text, footer.', render: function () {
      var st = C().settings;
      return [pageHead('Site settings', 'Your website name, the text Google shows, and the footer.'),
        card('Name and logo', null, F({ key: 'logoText', label: 'Logo text (top left)' }, st)),
        card('Round logo (browser tab icon)', 'Your round logo shows in the browser tab when someone opens your website.',
          h('div', { class: 'logo-edit' },
            h('img', { id: 'logoPreview', class: 'logo-edit__preview', alt: 'Your logo', src: logoSrc(st) }),
            h('div', { class: 'logo-edit__fields' },
              F({ key: 'logoMode', label: 'Which logo', type: 'select', options: [['theme', 'My logo, colours follow the theme'], ['image', 'A picture I upload']] }, st, function () { refreshLogo(st); render(); }),
              st.logoMode === 'image'
                ? F({ key: 'logoImage', label: 'Logo picture', type: 'image', kind: 'avatar', optional: true, help: 'A square picture (e.g. 512 × 512). Empty = your original gold logo. This picture keeps its own colours.' }, st, function () { refreshLogo(st); })
                : h('div', null,
                    row(F({ key: 'logoTop', label: 'Big letters' }, st, function () { refreshLogo(st); }), F({ key: 'logoMiddle', label: 'Middle word' }, st, function () { refreshLogo(st); })),
                    F({ key: 'logoBottom', label: 'Bottom word' }, st, function () { refreshLogo(st); }),
                    h('p', { class: 'field__help', text: 'The colours change by themselves with your colour theme (Colour theme page).' }))))),
        card('Google and social media', 'What appears in Google results and when your link is shared.',
          F({ key: 'siteTitle', label: 'Website title (browser tab and Google)' }, st),
          F({ key: 'metaDescription', label: 'Website description (Google)', type: 'textarea', help: 'About 150 characters.' }, st),
          F({ key: 'ogImage', label: 'Share image (WhatsApp, Facebook, LinkedIn preview)', type: 'image', kind: 'photo', help: 'Best size: 1200 × 630 pixels.' }, C().images)),
        card('Footer', null, F({ key: 'text', label: 'Footer text', type: 'textarea' }, C().footer))];
    } },
    backup: { group: 'Settings', label: 'Backup & restore', icon: 'download', desc: 'Download all your website content and pictures in one file, or bring a backup back.', render: renderBackup },
    account: { group: 'Settings', label: 'Account & password', icon: 'lock', desc: 'Change your username and password.', render: renderAccount }
  };

  function renderDashboard() {
    var c = C();
    var name = (c.home && c.home.name) || S.user;
    var tiles = Object.keys(PAGES).filter(function (k) { return k !== 'dashboard'; }).map(function (k) {
      var p = PAGES[k];
      return h('button', { type: 'button', class: 'dash-tile', on: { click: function () { go(k); } } },
        h('span', { class: 'dash-tile__icon' }, icon(p.icon, 20)),
        h('span', null, h('strong', { text: p.label }), h('span', { text: p.desc || '' })));
    });
    return [
      h('div', { class: 'dash-hello' },
        h('h1', { text: 'Hello, ' + name + ' 👋' }),
        h('p', { text: S.demo ? 'Demo mode: changes stay in this browser until your website is on your hosting.' : 'Every change you save goes live on your website straight away.' })),
      S.isDefault ? card('Change your password', 'You are using the default password (admin / Admin@123). Please change it before your website goes live.',
        h('div', { style: 'margin-bottom:16px' }, gotoBtn('Change password now →', 'account'))) : null,
      h('div', { class: 'dash-stats' },
        stat(c.projects.items.length, 'Projects'), stat(c.services.items.length, 'Services'),
        stat(c.awards.items.length, 'Awards'), stat(c.testimonials.items.length, 'Reviews')),
      h('h2', { style: 'font-size:17px;margin-bottom:8px', text: 'Quick actions' }),
      h('div', { class: 'quick' },
        gotoBtn('+ Add a project', 'projects'), gotoBtn('+ Add a service / price', 'services'), gotoBtn('+ Add an award', 'awards'),
        gotoBtn('Change profile photo', 'images'), gotoBtn('Change colour theme', 'theme'), gotoBtn('Update WhatsApp / email', 'contact')),
      h('h2', { style: 'font-size:17px;margin-bottom:10px', text: 'Everything you can edit' }),
      h('div', { class: 'dash-grid' }, tiles),
      c.updatedAt ? h('p', { class: 'field__help', style: 'margin-top:18px', text: 'Last saved: ' + new Date(c.updatedAt).toLocaleString() }) : null
    ];
    function stat(n, l) { return h('div', { class: 'dash-stat' }, h('strong', { text: String(n) }), h('span', { text: l })); }
  }

  function themeCard(t, active, onClick, extra) {
    var b = h('button', { type: 'button', class: 'theme' + (active ? ' is-active' : '') + (t.id === 'custom' ? ' theme--custom' : ''), 'aria-pressed': active ? 'true' : 'false' },
      h('div', { class: 'theme__preview', style: 'background-color:' + t.bg },
        h('i', { style: 'width:160px;height:160px;left:-40px;top:-60px;background:' + t.c[0] }),
        h('i', { style: 'width:140px;height:140px;right:-30px;bottom:-70px;background:' + t.c[1] }),
        h('div', { class: 'theme__mock' },
          h('b', { style: 'width:55%;background:#fff;opacity:.9' }),
          h('b', { style: 'width:38%;background:linear-gradient(90deg,' + t.c[0] + ',' + t.c[1] + ')' }),
          h('b', { style: 'width:70%;background:rgba(255,255,255,.18);height:8px' }),
          h('b', { class: 'btnm', style: 'background:linear-gradient(120deg,' + t.c[0] + ',' + t.c[1] + ')' }))),
      h('div', { class: 'theme__body', style: 'background:' + t.bg2 },
        h('div', null, h('strong', { text: t.name }), active ? h('div', { class: 'theme__check', text: '✓ Active on your website' }) : extra || null),
        h('div', { class: 'swatches' }, t.c.map(function (col) { return h('span', { style: 'background:' + col }); }))));
    b.addEventListener('click', onClick);
    return b;
  }

  function renderThemes() {
    var st = C().settings;
    if (!st.customTheme) st.customTheme = JSON.parse(JSON.stringify(DEFAULT_CUSTOM));
    var ct = st.customTheme;
    Object.keys(DEFAULT_CUSTOM).forEach(function (k) { if (!hexOk(ct[k])) ct[k] = DEFAULT_CUSTOM[k]; });
    var editor;

    function use(id, name) {
      st.theme = id;
      applyPalette(st);
      render();
      save({ message: (S.demo ? 'Theme saved in this browser (demo): ' : 'Theme applied to your whole website: ') + name });
    }
    var grid = h('div', { class: 'themes' });
    THEMES.forEach(function (t) {
      grid.appendChild(themeCard(t, st.theme === t.id, function () { if (st.theme !== t.id) use(t.id, t.name); }));
    });
    var customT = { id: 'custom', name: 'My own theme', c: [ct.p1, ct.p2, ct.p3], bg: ct.bg, bg2: ct.bg2 };
    grid.appendChild(themeCard(customT, st.theme === 'custom', function () {
      if (st.theme !== 'custom') use('custom', 'My own theme');
      else editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, h('div', { class: 'theme__edit', text: 'Your own colours (make it below)' })));

    /* ----- make your own theme ----- */
    var FIELDS = [
      ['p1', 'Main colour', 'Buttons, links, highlights'],
      ['p2', 'Second colour', 'Mixes with the main colour'],
      ['p3', 'Accent colour', 'Small details and glows'],
      ['bg', 'Background', 'Page background (dark mode)'],
      ['bg2', 'Card background', 'Boxes and cards (dark mode)'],
      ['lbg', 'Light-mode background', 'Page background in light mode']
    ];
    var sample = h('div', { class: 'live-sample' });
    var warn = h('p', { class: 'field__help', style: 'color:var(--warn)' });
    function drawSample() {
      var txt = textOn(ct.p1, ct.p2);
      sample.style.background = 'radial-gradient(circle at 15% 0%, ' + ct.p1 + '33, transparent 55%), ' + ct.bg;
      sample.innerHTML = '';
      sample.appendChild(h('span', { class: 'ls-pill', style: 'color:' + ct.p2 + ';background:' + ct.p2 + '22;border:1px solid ' + ct.p2 + '66', text: '● PORTFOLIO' }));
      sample.appendChild(h('h3', { style: 'color:#eef0ff' }, 'Selected ', h('span', { style: 'background:linear-gradient(120deg,' + ct.p1 + ',' + ct.p2 + ');-webkit-background-clip:text;background-clip:text;color:transparent', text: 'projects' })));
      sample.appendChild(h('div', { class: 'live-sample__row' },
        h('span', { class: 'ls-btn', style: 'background:linear-gradient(120deg,' + ct.p1 + ',' + ct.p2 + ');color:' + txt, text: 'Hire Me' }),
        h('span', { class: 'ls-ghost', style: 'color:#eef0ff;border-color:' + ct.p1 + ';background:' + ct.bg2, text: 'View My Work' }),
        h('span', { style: 'width:14px;height:14px;border-radius:50%;background:' + ct.p3 + ';box-shadow:0 0 12px ' + ct.p3 })));
      var w = [];
      if (lumOf(ct.bg) > 0.3) w.push('The background looks light: in dark mode the website text is white, so pick a dark background.');
      if (lumOf(ct.bg2) > 0.35) w.push('The card background looks light: pick a dark colour for it too.');
      if (lumOf(ct.lbg) < 0.75) w.push('The light-mode background looks dark: pick a very light colour for it.');
      warn.textContent = w.join(' ');
      warn.hidden = !w.length;
    }
    var inputs = {};
    function setColor(k, v, from) {
      if (!hexOk(v)) return false;
      ct[k] = hex6(v);
      if (from !== 'picker') inputs[k].picker.value = ct[k];
      if (from !== 'text') inputs[k].text.value = ct[k];
      drawSample();
      if (st.theme === 'custom') applyPalette(st);
      changed();
      return true;
    }
    var colorGrid = h('div', { class: 'custom-theme__grid' });
    FIELDS.forEach(function (f) {
      var picker = h('input', { type: 'color', value: ct[f[0]], 'aria-label': f[1] });
      var text = h('input', { type: 'text', value: ct[f[0]], maxlength: '7', spellcheck: 'false', 'aria-label': f[1] + ' (colour code)' });
      inputs[f[0]] = { picker: picker, text: text };
      picker.addEventListener('input', function () { setColor(f[0], picker.value, 'picker'); });
      text.addEventListener('input', function () {
        var v = text.value.trim(); if (v && v[0] !== '#') v = '#' + v;
        var ok = setColor(f[0], v, 'text');
        text.parentNode.parentNode.classList.toggle('is-invalid', !ok && text.value.trim() !== '');
      });
      colorGrid.appendChild(h('div', { class: 'field color-field' }, picker,
        h('div', { style: 'min-width:0;flex:1' }, h('span', { class: 'color-field__label', text: f[1] }), h('span', { class: 'color-field__help', text: f[2] }), text)));
    });
    var start = h('div', { class: 'custom-theme__start' });
    THEMES.forEach(function (t) {
      start.appendChild(h('button', { type: 'button', class: 'btn btn--ghost btn--sm', on: { click: function () {
        var m = { p1: t.c[0], p2: t.c[1], p3: t.c[2], bg: t.bg, bg2: t.bg2, lbg: t.lbg };
        Object.keys(m).forEach(function (k) { setColor(k, m[k]); });
        toast('Copied the colours of ' + t.name + '. Change any colour you like.');
      } } }, h('i', { style: 'background:linear-gradient(135deg,' + t.c[0] + ',' + t.c[1] + ')' }), t.name));
    });
    var useBtn = h('button', { type: 'button', class: 'btn btn--primary', text: st.theme === 'custom' ? 'Save my theme' : 'Use my theme on the website', on: { click: function () { use('custom', 'My own theme'); } } });
    drawSample();
    editor = card('Make your own theme', 'Pick your colours. The preview changes as you go. When you like it, press the button to put it on your website.',
      h('p', { class: 'field__help', text: 'Start from a ready-made theme (optional):' }), start,
      colorGrid, sample, warn,
      h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center' }, useBtn,
        h('span', { class: 'field__help', text: st.theme === 'custom' ? 'Your own theme is on the website now. Changes show here at once; press Save to update the website.' : 'Tip: click a colour square to open the colour picker, or type a colour code like #d4af37.' })));
    editor.classList.add('custom-theme');

    return [pageHead('Colour theme', 'Click a theme. It is applied to every page of your live website immediately.', '#home'), grid,
      h('p', { class: 'field__help', text: 'Visitors can still switch between dark and light mode with the moon / sun button. Both use your chosen theme colours.' }),
      editor];
  }

  function renderImages() {
    var c = C();
    function group(title, sub, slots) {
      if (!slots.length) return null;
      var g = h('div', { class: 'gallery' });
      slots.forEach(function (s) { g.appendChild(F(s.spec, s.base)); });
      return card(title, sub, g);
    }
    var proj = c.projects.items.map(function (p) { return { spec: { key: 'image', label: p.title || 'Project', type: 'image', kind: 'photo' }, base: p }; });
    var aw = c.awards.items.map(function (a) { return { spec: { key: 'image', label: a.title || 'Award', type: 'image', optional: true, kind: 'photo' }, base: a }; });
    var rv = c.testimonials.items.map(function (r) { return { spec: { key: 'photo', label: r.name || 'Client', type: 'image', optional: true, round: true, kind: 'avatar' }, base: r }; });
    return [pageHead('All images', 'Every picture used on your website. Click "Change" to upload a new one, then press "Save changes". Photos are made smaller automatically so your website stays fast.'),
      group('Your photo and share image', null, [
        { spec: { key: 'profile', label: 'Profile photo (Home, About, WhatsApp chat)', type: 'image', round: true, kind: 'avatar' }, base: c.images },
        { spec: { key: 'heroAvatar', label: 'Your 3D picture (top of the Home page)', type: 'image', kind: 'photo' }, base: c.images },
        { spec: { key: 'ogImage', label: 'Share image (link previews)', type: 'image', kind: 'photo' }, base: c.images }]),
      group('Project pictures', 'Used in Featured work (Home), Portfolio and each project page.', proj),
      group('Awards', null, aw),
      group('Client photos', null, rv)];
  }

  /* =================== backup & restore ===================
     Download: one .json file with ALL website content and every uploaded
     picture / file inside it (as data). Restore: upload that file again on
     any computer or hosting. The password is never part of a backup. */
  var UPLOAD_RX = /^(?:\.\.\/)?uploads\/[^\s"'<>?#]+$/;
  function walkStrings(o, fn) {
    if (Array.isArray(o)) { o.forEach(function (v, i) { if (typeof v === 'string') { var r = fn(v); if (r !== undefined) o[i] = r; } else walkStrings(v, fn); }); }
    else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { var v = o[k]; if (typeof v === 'string') { var r = fn(v); if (r !== undefined) o[k] = r; } else walkStrings(v, fn); });
  }
  function backupStats(c, files) {
    var pics = {}; walkStrings(JSON.parse(JSON.stringify(c)), function (v) { if (/^data:/.test(v) || UPLOAD_RX.test(v)) pics[v.length > 200 ? v.slice(0, 200) + v.length : v] = 1; });
    var n = Object.keys(pics).length;
    return [(c.projects.items || []).length + ' projects', (c.services.items || []).length + ' services',
      (c.testimonials.items || []).length + ' reviews', (c.awards.items || []).length + ' awards',
      n + (n === 1 ? ' uploaded picture / file' : ' uploaded pictures / files')].join(', ');
  }
  function stamp() { var d = new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + '-' + p(d.getMinutes()); }
  function makeBackup(progress) {
    var content = JSON.parse(S.saved || JSON.stringify(S.content));
    var paths = {};
    walkStrings(content, function (v) { if (UPLOAD_RX.test(v)) paths[v.replace(/^\.\.\//, '')] = true; });
    var list = Object.keys(paths), files = {}, missing = [], done = 0;
    return list.reduce(function (pr, p) {
      return pr.then(function () {
        return fetch('../' + p, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
          .then(toDataURL).then(function (d) { files[p] = d; })
          .catch(function () { missing.push(p); })
          .then(function () { done++; if (progress) progress(done, list.length); });
      });
    }, Promise.resolve()).then(function () {
      return { type: 'ahmed-portfolio-backup', version: 1, createdAt: new Date().toISOString(), site: location.host || 'computer', content: content, files: files, missing: missing };
    });
  }
  function downloadText(name, text) {
    var blob = new Blob([text], { type: 'application/json' });
    var a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function dataURLtoFile(d, name) {
    var m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(d); if (!m) return null;
    var bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new File([u], name, { type: m[1] || 'application/octet-stream' });
  }
  function restoreBackup(b, progress) {
    var content = JSON.parse(JSON.stringify(b.content)), files = b.files || {}, map = {};
    var names = Object.keys(files), done = 0;
    var put = S.demo
      ? function (p) { map[p] = files[p]; return Promise.resolve(); }   // demo: keep the picture inside the content
      : function (p) {
          var f = dataURLtoFile(files[p], p.split('/').pop());
          if (!f) return Promise.resolve();
          var fd = new FormData(); fd.append('file', f, f.name);
          return api('upload.php', { method: 'POST', body: fd }).then(function (d) { map[p] = d.url; });
        };
    // a backup made on a computer (demo mode) keeps pictures inside the text: upload those too
    var inline = {};
    if (!S.demo) walkStrings(JSON.parse(JSON.stringify(content)), function (v) { if (/^data:(image\/(png|jpe?g|webp|gif)|application\/pdf)[;,]/i.test(v)) inline[v] = 1; });
    var inl = Object.keys(inline), total = names.length + inl.length;
    var ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };
    return names.reduce(function (pr, p) {
      return pr.then(function () { return put(p); }).then(function () { done++; if (progress) progress(done, total); });
    }, Promise.resolve()).then(function () {
      return inl.reduce(function (pr, d, i) {
        return pr.then(function () {
          var mime = (/^data:([^;,]+)/.exec(d) || [])[1] || 'image/jpeg';
          var f = dataURLtoFile(d, 'restored-' + (i + 1) + '.' + (ext[mime.toLowerCase()] || 'jpg'));
          var fd = new FormData(); fd.append('file', f, f.name);
          return api('upload.php', { method: 'POST', body: fd }).then(function (r) { map[d] = r.url; });
        }).then(function () { done++; if (progress) progress(done, total); });
      }, Promise.resolve());
    }).then(function () {
      walkStrings(content, function (v) { var k = v.replace(/^\.\.\//, ''); if (UPLOAD_RX.test(v) && map[k]) return map[k]; if (/^data:/.test(v) && map[v]) return map[v]; });
      S.content = merge(DEFAULT, content);
      applyPalette(S.content.settings);
      return save({ message: 'Backup restored! Your website now shows the backup.' });
    });
  }
  function renderBackup() {
    var status = h('p', { class: 'field__help', style: 'margin-top:12px' });
    var dl = h('button', { type: 'button', class: 'btn btn--primary', text: '⬇  Download backup' });
    dl.addEventListener('click', function () {
      if (isDirty()) { toast('Please press "Save changes" first, so the backup has your latest changes.', 'bad'); return; }
      dl.disabled = true; status.textContent = 'Preparing the backup…';
      makeBackup(function (n, t) { status.textContent = 'Adding uploaded files: ' + n + ' of ' + t + '…'; }).then(function (b) {
        downloadText('website-backup-' + stamp() + '.json', JSON.stringify(b));
        status.textContent = '✓ Downloaded: ' + backupStats(b.content, b.files) + (b.missing.length ? '. ' + b.missing.length + ' file(s) could not be read and are not inside.' : '.') + ' Keep this file safe (Google Drive, USB, email to yourself).';
        status.style.color = 'var(--ok, #34d399)';
      }).catch(function (x) { status.textContent = 'Backup failed: ' + (x && x.message || 'please try again.'); status.style.color = 'var(--bad)'; })
        .then(function () { dl.disabled = false; });
    });

    var rstatus = h('p', { class: 'field__help', style: 'margin-top:12px' });
    var fileIn = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
    var rs = h('button', { type: 'button', class: 'btn btn--ghost', text: '⬆  Restore from a backup file' });
    rs.addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; fileIn.value = '';
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var b = null;
        try { b = JSON.parse(rd.result); } catch (e) {}
        if (!b || b.type !== 'ahmed-portfolio-backup' || !b.content || !b.content.home || !b.content.projects) {
          rstatus.textContent = 'This is not a backup file from this Admin Panel. Choose the file named website-backup-….json.'; rstatus.style.color = 'var(--bad)'; return;
        }
        var when = b.createdAt ? new Date(b.createdAt).toLocaleString() : 'unknown date';
        dialog({ title: 'Restore this backup?', body: h('div', null,
            h('p', { text: 'Backup from ' + when + ': ' + backupStats(b.content, b.files) + '.' }),
            h('p', { text: 'Everything on your website will be replaced with this backup. Your current password stays the same.' })),
          actions: [{ label: 'Cancel', value: false }, { label: 'Restore', kind: 'primary', value: true }] })
          .then(function (ok) {
            if (!ok) return;
            rs.disabled = true; rstatus.style.color = ''; rstatus.textContent = 'Restoring…';
            return restoreBackup(b, function (n, t) { rstatus.textContent = 'Uploading files: ' + n + ' of ' + t + '…'; })
              .then(function (saved) {
                if (saved) { rstatus.textContent = '✓ Backup restored.'; rstatus.style.color = 'var(--ok, #34d399)'; updateCounts(); }
                else { rstatus.textContent = 'The backup was loaded but not saved. Check the message and press "Save changes".'; }
              });
          })
          .catch(function (x) { rstatus.textContent = 'Restore failed: ' + (x && x.message || 'please try again.'); rstatus.style.color = 'var(--bad)'; })
          .then(function () { rs.disabled = false; });
      };
      rd.readAsText(f);
    });

    return [pageHead('Backup & restore', 'Save a copy of your whole website on your computer, and bring it back any time.'),
      card('Download a backup', 'One file with everything: your texts, details, email, WhatsApp, services and prices, projects, awards, client reviews, colour theme, and every picture and file you uploaded.',
        h('div', null, dl, status,
          h('ul', { class: 'field__help', style: 'margin:14px 0 0 18px;line-height:1.7' },
            h('li', { text: 'Do this after big changes, and before you reset your laptop or move to new hosting.' }),
            h('li', { text: 'Keep the file somewhere safe: Google Drive, a USB stick, or email it to yourself.' }),
            h('li', { text: 'For safety your password is not inside the backup.' })))),
      card('Restore from a backup', 'Choose a backup file you downloaded before. Works on any computer and on any hosting (Netlify or Hostinger).',
        h('div', null, rs, fileIn, rstatus))];
  }

  function renderAccount() {
    var cur = h('input', { type: 'password', id: 'accCur', autocomplete: 'current-password' });
    var user = h('input', { type: 'text', id: 'accUser', autocomplete: 'username', value: S.user });
    var p1 = h('input', { type: 'password', id: 'accNew', autocomplete: 'new-password' });
    var p2 = h('input', { type: 'password', id: 'accNew2', autocomplete: 'new-password' });
    var rules = h('div', { class: 'pw-rules' });
    var err = h('p', { class: 'form-error', role: 'alert' });
    var ok = h('p', { class: 'form-ok', role: 'status' });
    function checkRules() {
      var v = p1.value;
      var list = [[v.length >= 8, 'At least 8 characters'], [/[A-Za-z]/.test(v) && /\d/.test(v), 'Letters and numbers'], [v && v === p2.value, 'Both new passwords match'], [v && v !== 'Admin@123', 'Not the default password']];
      rules.innerHTML = '';
      list.forEach(function (r) { rules.appendChild(h('span', { class: r[0] ? 'ok' : '', text: (r[0] ? '✓ ' : '• ') + r[1] })); });
      return list.every(function (r) { return r[0]; });
    }
    p1.addEventListener('input', checkRules); p2.addEventListener('input', checkRules);
    checkRules();
    var btn = h('button', { type: 'submit', class: 'btn btn--primary', text: 'Save new password' });
    var form = h('form', { novalidate: true },
      h('label', { class: 'field' }, h('span', { text: 'Current password' }), h('span', { class: 'pw' }, cur, h('button', { type: 'button', class: 'pw__toggle', 'data-pw-toggle': 'accCur', text: 'Show' }))),
      h('label', { class: 'field' }, h('span', { text: 'Username' }), user, h('span', { class: 'field__help', text: 'You can keep "' + S.user + '" or choose a new one.' })),
      h('label', { class: 'field' }, h('span', { text: 'New password' }), h('span', { class: 'pw' }, p1, h('button', { type: 'button', class: 'pw__toggle', 'data-pw-toggle': 'accNew', text: 'Show' }))),
      h('label', { class: 'field' }, h('span', { text: 'New password again' }), p2),
      rules, err, ok, h('div', { style: 'margin-bottom:18px' }, btn));
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.textContent = ''; ok.textContent = '';
      if (!cur.value) { err.textContent = 'Please type your current password.'; return; }
      if (!checkRules()) { err.textContent = 'Please follow the password rules above.'; return; }
      var newUser = user.value.trim();
      if (!/^[A-Za-z0-9_.@-]{3,40}$/.test(newUser)) { err.textContent = 'Username: 3 to 40 letters or numbers (no spaces).'; return; }
      btn.disabled = true;
      var job = S.demo
        ? new Promise(function (res, rej) {
            var a = demoAccount();
            if (cur.value !== a.password) return rej({ message: 'Your current password is not correct.' });
            localStorage.setItem('adminDemoAccount', JSON.stringify({ username: newUser, password: p1.value, isDefault: false }));
            res({ username: newUser, token: 'demo' });
          })
        : api('account.php', { method: 'POST', json: { currentPassword: cur.value, newUsername: newUser, newPassword: p1.value } });
      job.then(function (d) {
        S.token = d.token; S.user = d.username; S.isDefault = false;
        if (!S.demo) try { sessionStorage.setItem('adminToken', d.token); } catch (x) {}
        $('#pwBanner').hidden = true;
        cur.value = p1.value = p2.value = ''; checkRules();
        ok.textContent = 'Done! From now on, log in with username "' + d.username + '" and your new password. Keep it somewhere safe.';
        toast('Password changed.', 'good');
      }).catch(function (x) { err.textContent = x.message; })
        .then(function () { btn.disabled = false; });
    });
    return [pageHead('Account & password', 'Change the username and password you use to log in to this Admin Panel.'),
      card('Change password', S.isDefault ? 'You are still using the default password (Admin@123). Change it before your website goes live.' : 'Choose a strong password you do not use anywhere else.', form),
      card('Forgot your password?', null, h('p', { class: 'field__help', style: 'margin-bottom:16px', text: S.demo
        ? 'Demo mode: clear this browser\'s site data to reset to admin / Admin@123.'
        : 'Normal hosting: in your hosting File Manager delete the file data/admin.php. The login goes back to admin / Admin@123; then change it again right away. Netlify: see the guide (HOW-TO-UPLOAD.html).' }))];
  }

  /* =================== navigation & rendering =================== */
  function buildNav() {
    var nav = $('#sideNav'); nav.innerHTML = '';
    var lastGroup = null;
    Object.keys(PAGES).forEach(function (k) {
      var p = PAGES[k];
      if (p.group && p.group !== lastGroup) { nav.appendChild(h('div', { class: 'side__group', text: p.group })); lastGroup = p.group; }
      var b = h('button', { type: 'button', class: 'side__item', 'data-sec': k }, icon(p.icon), h('span', { text: p.label }), p.count ? h('span', { class: 'side__count' }) : null);
      b.addEventListener('click', function () { go(k); closeMenu(); });
      nav.appendChild(b);
    });
    updateCounts();
  }
  function updateCounts() {
    if (!S.content) return;
    document.querySelectorAll('.side__item').forEach(function (b) {
      var p = PAGES[b.getAttribute('data-sec')], c = b.querySelector('.side__count');
      if (p && p.count && c) c.textContent = p.count();
    });
  }
  function go(sec) {
    if (!PAGES[sec]) sec = 'dashboard';
    S.section = sec;
    if (location.hash !== '#' + sec) history.replaceState(null, '', '#' + sec);
    render();
    window.scrollTo(0, 0);
    $('#content').focus({ preventScroll: true });
  }
  function render() {
    var sec = S.section, p = PAGES[sec];
    document.querySelectorAll('.side__item').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-sec') === sec); });
    $('#pageTitle').textContent = p.label;
    var el = $('#content'); el.innerHTML = '';
    add(el, p.render());
    updateStatus();
  }
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]'); if (g) go(g.getAttribute('data-goto'));
  });
  var menuBtn = $('#menuBtn'), side = $('#side');
  function closeMenu() { side.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function () { var o = side.classList.toggle('is-open'); menuBtn.setAttribute('aria-expanded', o ? 'true' : 'false'); });

  function enterApp() {
    loadContent().then(function (c) {
      S.content = c;
      S.saved = JSON.stringify(c);
      applyPalette(c.settings);
      $('#loginView').hidden = true;
      $('#appView').hidden = false;
      $('#demoBanner').hidden = !S.demo;
      $('#pwBanner').hidden = !S.isDefault;
      buildNav();
      go((location.hash || '').slice(1) || 'dashboard');
      // AI Assistant (only inside the Admin Panel)
      window.AdminBridge = {
        go: go,
        api: api,
        state: function () { return { demo: S.demo, section: S.section, isDefault: S.isDefault, content: S.content, dirty: isDirty() }; }
      };
      if (window.AdminAssistant) window.AdminAssistant.start();
      var seen = false; try { seen = sessionStorage.getItem('pwPromptShown') === '1'; sessionStorage.setItem('pwPromptShown', '1'); } catch (e) {}
      if (S.isDefault && !seen) {
        dialog({ title: 'Please change your password', body: h('div', null,
            h('p', { text: 'You logged in with the default test login (admin / Admin@123). Anyone who knows it could change your website.' }),
            h('p', { text: 'Change it now, or at the latest before your website goes live.' })),
          actions: [{ label: 'Later', value: false }, { label: 'Change now', kind: 'primary', value: true }] })
          .then(function (yes) { if (yes) go('account'); });
      }
    }).catch(function (x) {
      toast('Could not load your website content: ' + x.message, 'bad');
      showLogin();
    });
  }

  /* =================== start =================== */
  detectServer().then(function (server) {
    S.demo = !server;
    var saved = null;
    try { saved = sessionStorage.getItem('adminToken'); } catch (e) {}
    if (server && saved) {
      S.token = saved;
      api('session.php').then(function (d) { S.user = d.username; S.isDefault = !!d.isDefault; enterApp(); })
        .catch(function () { S.token = null; try { sessionStorage.removeItem('adminToken'); } catch (e) {} showLogin(); });
    } else {
      showLogin();
    }
  });
})();
