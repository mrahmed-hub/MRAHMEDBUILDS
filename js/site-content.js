/* =========================================================
   SITE CONTENT LOADER
   ---------------------------------------------------------
   All text, images, lists, prices, contact details and the
   colour theme come from ONE data file that the Admin Panel
   edits (data/content.json, read through api/content.php).
   This script loads it and fills in the page.
   If the server is not available (for example when you open
   the files on your own computer) the default content in
   js/content-default.js is used instead.
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var DEFAULT = window.DEFAULT_CONTENT || {};
  var isFile = location.protocol === 'file:';
  var BASE = (document.querySelector('meta[name="site-root"]') || {}).content || '';
  var listeners = [];

  /* ---------- small helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function get(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  // Paths in the data are relative to the website's main folder
  function url(v) {
    v = String(v || '');
    if (/^\s*(javascript|vbscript):/i.test(v)) return '#';
    if (!v || /^(https?:|data:|blob:|\/|#|mailto:|tel:)/i.test(v)) return v;
    if (window.__ASSETS && window.__ASSETS[v]) return window.__ASSETS[v];
    return BASE + v;
  }
  // Missing values fall back to the defaults (so an older data file never breaks the page)
  function merge(def, data) {
    if (Array.isArray(def) || typeof def !== 'object' || def === null) return data === undefined ? def : data;
    var out = {};
    Object.keys(def).forEach(function (k) { out[k] = merge(def[k], data ? data[k] : undefined); });
    if (data && typeof data === 'object') Object.keys(data).forEach(function (k) { if (!(k in out)) out[k] = data[k]; });
    return out;
  }
  function revealNew(container) {
    // Items rebuilt after the page animations started appear straight away
    if (!window.__revealsStarted || !container) return;
    container.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
    if (container.classList && container.classList.contains('reveal')) container.classList.add('is-visible');
  }
  window.siteAssetUrl = url;
  window.siteEsc = esc;

  var ICONS = {
    code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
    sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    video: '<rect x="2" y="5" width="15" height="14" rx="2"/><path d="M17 10l5-3v10l-5-3z"/><path d="M8 9.5l4 2.5-4 2.5z"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/>',
    idea: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4M9 6h6M9 10h6M9 14h3"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.3a2 2 0 0 0 2 1.7h8.6a2 2 0 0 0 2-1.6L22 7H6"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
    star: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.3 6.8 19l1-5.8L3.5 9.2l5.9-.9z"/>',
    home: '<path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3a3 3 0 0 1-3 4M7 5H4a3 3 0 0 0 3 4"/>'
  };
  function icon(name, size) {
    var s = size || 26;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.star) + '</svg>';
  }
  window.SITE_ICONS = ICONS;

  var ML = window.MediaLink || { parse: function (u) { return { url: u || '', type: /\.mp4/i.test(u || '') ? 'file' : 'link' }; }, norm: function (u) { return u || ''; },
    cover: function (p, U, d) { var i = p.image ? U(p.image) : d; return { img: i, fb: i, shot: false, live: { kind: '' } }; },
    coverImg: function (c, alt, x) { return '<img src="' + c.img + '" alt="' + (alt || '') + '" ' + (x || '') + '>'; }, sheetThumb: function () { return ''; } };
  var CATEGORY_NAMES = { web: 'Website', sheets: 'Spreadsheet Project' };
  function projectHref(id) {
    return window.__SINGLE ? '#case-' + id : BASE + 'project.html?id=' + encodeURIComponent(id);
  }
  window.siteProjectHref = projectHref;
  var PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';

  /* ---------- list builders ---------- */
  var R = {
    rotator: function (el, c) {
      var words = (c.home.rotatingWords || []).filter(Boolean);
      if (!words.length) words = [''];
      el.innerHTML = words.map(function (w, i) {
        return '<span class="rotator__word' + (i === 0 ? ' is-active' : '') + '">' + esc(w) + '</span>';
      }).join('');
      el.setAttribute('aria-label', words[0]);
    },
    techChips: function (el, c) {
      el.innerHTML = (c.home.techChips || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
      el.hidden = !(c.home.techChips || []).length;
    },
    aboutInfo: function (el, c) {
      el.innerHTML = (c.about.info || []).map(function (i) {
        return '<li><span>' + esc(i.label) + '</span><strong>' + esc(i.value) + '</strong></li>';
      }).join('');
    },
    stats: function (el, c) {
      var started = window.__revealsStarted;
      el.innerHTML = (c.about.stats || []).map(function (s) {
        var v = String(s.value == null ? '' : s.value).trim();
        var num = parseFloat(v);
        var dec = (v.split('.')[1] || '').length;
        var counter = isFinite(num) && /^[\d.]+$/.test(v)
          ? '<span class="counter" data-target="' + esc(num) + '" data-decimals="' + dec + '">' + (started ? esc(v) : '0') + '</span>'
          : esc(v);
        return '<li><strong>' + counter + esc(s.suffix || '') + '</strong><span>' + esc(s.label) + '</span></li>';
      }).join('');
      el.hidden = !(c.about.stats || []).length;
      el.style.gridTemplateColumns = 'repeat(' + Math.min(4, Math.max(1, (c.about.stats || []).length)) + ', minmax(0, 1fr))';
      if (window.innerWidth <= 900) el.style.gridTemplateColumns = '';
    },
    journey: function (el, c) {
      var items = c.about.journey || [];
      el.innerHTML = items.map(function (j, i) {
        return '<li class="timeline__item reveal' + (i === items.length - 1 ? ' timeline__item--now' : '') + '">' +
          '<span class="timeline__year">' + esc(j.tag) + '</span><h4>' + esc(j.title) + '</h4><p>' + esc(j.text) + '</p></li>';
      }).join('');
      var box = el.closest('.journey'); if (box) box.hidden = !items.length;
    },
    goals: function (el, c) {
      var icons = ['code', 'home', 'star', 'idea', 'chart', 'globe'];
      var items = c.about.goals || [];
      el.innerHTML = '<h3 class="sub-title reveal">My Goals</h3>' + items.map(function (g, i) {
        return '<article class="goal-card reveal"><span class="goal-card__icon" aria-hidden="true">' + icon(icons[i % icons.length], 22) + '</span>' +
          '<div><h4>' + esc(g.title) + '</h4><p>' + esc(g.text) + '</p></div></article>';
      }).join('');
      el.hidden = !items.length;
    },
    services: function (el, c) {
      var S = c.services;
      el.innerHTML = (S.items || []).map(function (sv, i) {
        var price = String(sv.price || '').trim();
        var priceHtml = '';
        if (S.showPrices && price) {
          var shown = /^\d/.test(price) ? (S.currency || '') + price : price;
          priceHtml = '<div class="service__price"><span>' + esc(sv.priceLabel || '') + '</span><strong>' + esc(shown) + '</strong></div>';
        }
        return '<article class="service reveal" data-service="' + esc(sv.title) + '">' +
          '<span class="service__num" aria-hidden="true">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
          '<span class="service__icon" aria-hidden="true">' + icon(sv.icon) + '</span>' +
          '<h3>' + esc(sv.title) + '</h3>' +
          '<p>' + esc(sv.description) + '</p>' +
          '<ul class="service__list">' + (sv.features || []).filter(Boolean).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
          priceHtml +
          '<a href="#contact" class="service__link">Get a quote <span aria-hidden="true">→</span></a>' +
        '</article>';
      }).join('');
      // the contact form's service list follows the services
      var sel = document.getElementById('cfService');
      if (sel) {
        var cur = sel.value;
        var names = (S.items || []).map(function (x) { return x.title; }).concat(['Client review', 'Something else']);
        sel.innerHTML = '<option value="">Choose a service</option>' + names.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('');
        if (cur && names.indexOf(cur) !== -1) sel.value = cur;
      }
    },
    process: function (el, c) {
      el.innerHTML = (c.services.process || []).map(function (p, i) {
        return '<li class="process__step reveal"><span class="process__dot">' + (i + 1) + '</span><h4>' + esc(p.title) + '</h4><p>' + esc(p.text) + '</p></li>';
      }).join('');
      el.style.gridTemplateColumns = window.innerWidth > 900 ? 'repeat(' + Math.max(1, (c.services.process || []).length) + ', minmax(0, 1fr))' : '';
      var box = el.closest('.process'); if (box) box.hidden = !(c.services.process || []).length;
    },
    featured: function (el, c) {
      var items = (c.projects.items || []).filter(function (p) { return p.featured; }).slice(0, 6);
      el.hidden = !items.length;
      var grid = el.querySelector('#featuredGrid');
      grid.innerHTML = items.map(function (p) {
        return '<a class="fcard reveal" href="' + esc(projectHref(p.id)) + '">' +
          '<span class="fcard__media">' + (function () { var cv = ML.cover(p, url, url('assets/img/og-image.jpg')); return ML.coverImg(cv, p.title, 'loading="lazy" width="800" height="500"') + ML.sheetThumb(cv); })() +
          '<span class="fcard__badge">' + esc(CATEGORY_NAMES[p.category] || '') + '</span></span>' +
          '<span class="fcard__body"><strong>' + esc(p.title) + '</strong><span>' + esc(p.short) + '</span>' +
          '<em>View project <span aria-hidden="true">→</span></em></span></a>';
      }).join('');
    },
    awards: function (el, c) {
      var items = c.awards.items || [];
      el.hidden = !items.length;
      el.querySelector('#awardsGrid').innerHTML = items.map(function (a) {
        var media = a.image
          ? '<img class="award__img" src="' + esc(url(a.image)) + '" alt="' + esc(a.title) + '" loading="lazy">'
          : '<span class="award__icon" aria-hidden="true">' + icon('trophy', 28) + '</span>';
        return '<article class="award reveal">' + media +
          '<div class="award__body">' +
            (a.year ? '<span class="award__year">' + esc(a.year) + '</span>' : '') +
            '<h3>' + esc(a.title) + '</h3>' +
            (a.issuer ? '<p class="award__issuer">' + esc(a.issuer) + '</p>' : '') +
            (a.description ? '<p class="award__text">' + esc(a.description) + '</p>' : '') +
            (a.link ? '<a class="award__link" href="' + esc(url(a.link)) + '" target="_blank" rel="noopener">View certificate →</a>' : '') +
          '</div></article>';
      }).join('');
    },
    showreel: function (el, c) {
      var s = c.videos.showreel || {};
      var player = el.querySelector('.player');
      var v = el.querySelector('video');
      var media = ML.parse(s.video);
      el.hidden = !s.video;
      if (!player || !s.video) return;
      var poster = s.poster ? url(s.poster) : media.thumb;
      if (media.type === 'file') {
        player.classList.remove('player--embed');
        player.removeAttribute('data-embed');
        if (v.getAttribute('src') !== url(media.url)) v.setAttribute('src', url(media.url));
        v.setAttribute('poster', poster || '');
      } else {
        // YouTube / Vimeo / Instagram ... : show the cover, play inside the page on click
        player.classList.add('player--embed');
        player.setAttribute('data-embed', media.embed || '');
        player.setAttribute('data-link', media.url);
        player.style.backgroundImage = poster ? 'url("' + poster.replace(/"/g, '%22') + '")' : '';
        v.removeAttribute('src'); v.load && v.load();
      }
      var lab = el.querySelector('.player__label');
      if (lab) { lab.innerHTML = '<span class="player__live"></span> ' + esc(s.label); lab.hidden = !s.label; }
    },
    reels: function (el, c) { el.innerHTML = vcards(c.videos.reels, true); hideBlock(el, c.videos.reels); },
    promos: function (el, c) { el.innerHTML = vcards(c.videos.promos, false); hideBlock(el, c.videos.promos); },
    thumbs: function (el, c) {
      var items = (c.videos.thumbnails || []).filter(function (t) { return t.image; });
      el.innerHTML = items.map(function (t) {
        return '<button class="thumb reveal" data-image="' + esc(url(t.image)) + '" data-title="' + esc(t.title) + '" data-link="' + esc(ML.norm(t.link)) + '">' +
          '<img src="' + esc(url(t.image)) + '" alt="Thumbnail: ' + esc(t.title) + '" loading="lazy" width="960" height="540"></button>';
      }).join('');
      hideBlock(el, items);
    }
  };
  function hideBlock(el, items) { var b = el.closest('.vblock'); if (b) b.hidden = !(items || []).length; }
  function vcards(items, vertical) {
    return (items || []).filter(function (v) { return v.video || v.link; }).map(function (v) {
      var media = ML.parse(v.video);
      var src = media.type === 'file' ? url(media.url) : media.url;
      var poster = v.poster ? url(v.poster) : media.thumb;
      var live = ML.norm(v.link);
      return '<button class="vcard' + (vertical ? ' vcard--reel' : ' reveal') + (poster ? '' : ' vcard--noposter') + '"' +
        ' data-video="' + esc(src) + '" data-poster="' + esc(poster || '') + '" data-link="' + esc(live) + '"' +
        ' data-title="' + esc(v.title + (v.subtitle ? ' · ' + v.subtitle : '')) + '"' +
        (vertical ? ' data-vertical' : '') + (media.type === 'file' ? ' data-file' : '') + '>' +
        (poster ? '<img src="' + esc(poster) + '" alt="' + esc(v.title) + '" loading="lazy" width="' + (vertical ? 540 : 960) + '" height="' + (vertical ? 960 : 540) + '">' : '') +
        (v.tag ? '<span class="vcard__tag">' + esc(v.tag) + '</span>' : '') +
        (v.duration ? '<span class="vcard__dur">' + esc(v.duration) + '</span>' : '') +
        '<span class="vcard__play" aria-hidden="true">' + PLAY + '</span>' +
        '<span class="vcard__info"><strong>' + esc(v.title) + '</strong><span>' + esc(v.subtitle) + '</span></span>' +
      '</button>';
    }).join('');
  }

  /* ---------- apply content to the page ---------- */
  function apply(c) {
    window.SITE = c;
    var theme = (c.settings && c.settings.theme) || 'slate-purple';
    var custom = c.settings && c.settings.customTheme;
    if (window.__palette) window.__palette(theme, custom); else root.setAttribute('data-palette', theme);
    try { localStorage.setItem('sitePalette', theme); localStorage.setItem('siteCustomTheme', JSON.stringify(custom || null)); } catch (e) {}
    // round logo in the browser tab (its colours follow the theme)
    if (window.SiteLogo) window.SiteLogo.setFavicon(c.settings, url);

    // Right side of the top section: "My 3D picture" (default) or the 3D laptop
    var heroEl = document.getElementById('home'), av = document.getElementById('avatar3d');
    if (heroEl && av && c.home) {
      var useAv = c.home.heroVisual !== 'laptop';
      heroEl.classList.toggle('hero--avatar', useAv);
      av.hidden = !useAv;
      // neck line: empty = found automatically from the picture
      var neck = parseFloat(c.home.neckLine);
      if (neck > 5 && neck < 95) { av.setAttribute('data-neck', neck); av.style.setProperty('--neck', neck + '%'); }
      else { av.removeAttribute('data-neck'); av.style.removeProperty('--neck'); }
      av.classList.toggle('avatar3d--still-head', c.home.headMove === false);
      window.dispatchEvent(new CustomEvent('herovisual'));
    }

    if (document.getElementById('home')) {
      if (c.settings.siteTitle) document.title = c.settings.siteTitle;
      var md = document.querySelector('meta[name="description"]');
      if (md && c.settings.metaDescription) md.setAttribute('content', c.settings.metaDescription);
    }

    document.querySelectorAll('[data-c]').forEach(function (el) {
      var v = get(c, el.getAttribute('data-c'));
      if (v !== undefined && v !== null && typeof v !== 'object') el.textContent = v;
    });
    document.querySelectorAll('[data-c-src]').forEach(function (el) {
      var v = get(c, el.getAttribute('data-c-src')); if (v) el.setAttribute('src', url(v));
    });
    document.querySelectorAll('[data-c-href]').forEach(function (el) {
      var v = get(c, el.getAttribute('data-c-href'));
      if (v) el.setAttribute('href', url(v));
      el.hidden = !v;
    });
    document.querySelectorAll('[data-c-show]').forEach(function (el) {
      var v = get(c, el.getAttribute('data-c-show'));
      el.hidden = !(Array.isArray(v) ? v.length : v);
    });
    document.querySelectorAll('[data-render]').forEach(function (el) {
      var fn = R[el.getAttribute('data-render')];
      if (fn) { try { fn(el, c); revealNew(el); } catch (e) { if (window.console) console.warn('render', e); } }
    });

    root.classList.remove('c-wait');
    listeners.forEach(function (cb) { try { cb(c); } catch (e) { if (window.console) console.warn(e); } });
    window.dispatchEvent(new CustomEvent('contentready', { detail: c }));
  }

  // Other scripts call this to (re)draw their part whenever content is ready or changes
  window.onSiteContent = function (cb) {
    listeners.push(cb);
    if (window.SITE) { try { cb(window.SITE); } catch (e) { if (window.console) console.warn(e); } }
  };

  /* ---------- load ---------- */
  function readJSON(key) { try { var s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  if (isFile) {
    // On your own computer: show the Admin Panel's demo changes (if any), otherwise the defaults
    var demo = readJSON('siteContentDemo2');
    apply(merge(DEFAULT, demo || DEFAULT));
    return;
  }

  var cached = readJSON('siteContentCache2');
  var shown = null;
  if (cached) { shown = JSON.stringify(cached); apply(merge(DEFAULT, cached)); }

  function useFresh(data) {
    var str = JSON.stringify(data);
    try { localStorage.setItem('siteContentCache2', str); } catch (e) {}
    if (str !== shown) { shown = str; apply(merge(DEFAULT, data)); }
  }
  function fallback() {
    // No Admin Panel server: try the plain data file, then the built-in defaults
    return fetch(BASE + 'data/content.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(useFresh)
      .catch(function () { if (!shown) apply(merge(DEFAULT, DEFAULT)); });
  }
  fetch(BASE + 'api/content.php?v=' + Date.now(), { cache: 'no-store' })
    .then(function (r) {
      var type = r.headers.get('content-type') || '';
      if (!r.ok || type.indexOf('json') === -1) throw 0;
      return r.json();
    })
    .then(function (data) { if (!data || typeof data !== 'object' || !data.home) throw 0; useFresh(data); })
    .catch(fallback);

  // Never keep the page hidden for long
  setTimeout(function () { if (!window.SITE) apply(merge(DEFAULT, DEFAULT)); }, 2500);
})();
