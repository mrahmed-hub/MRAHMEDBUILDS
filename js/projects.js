/* =========================================================
   PROJECTS (Portfolio section)
   The project list now comes from the Admin Panel
   (Admin Panel > Portfolio projects). No code editing needed.
   ========================================================= */
var PROJECTS = [];

(function () {
  'use strict';

  var CATEGORY_NAMES = { web: 'Website', sheets: 'Spreadsheet Project' };

  var grid = document.getElementById('projectsGrid');
  if (!grid) return;
  var searchInput = document.getElementById('projectSearch');
  var clearBtn = document.getElementById('searchClear');
  var countText = document.getElementById('projectsCount');
  var empty = document.getElementById('projectsEmpty');
  var filters = document.querySelectorAll('.filter');
  var toast = document.getElementById('toast');
  var currentFilter = 'all';
  var FALLBACK_IMG = 'assets/img/og-image.jpg';
  function U(v) { return window.siteAssetUrl ? window.siteAssetUrl(v) : v; }
  var ML = window.MediaLink;
  function mediaOf(p) { return ML ? ML.parse(p.video) : { type: p.video ? 'file' : '', url: p.video || '' }; }
  // project picture; if there is none, the YouTube picture of its video; then a default picture
  function imgOf(p) { return p.image ? U(p.image) : (mediaOf(p).thumb || U(FALLBACK_IMG)); }
  // live picture of the website / live Google Sheet from the project's Live link
  function coverOf(p) { return ML && ML.cover ? ML.cover(p, U, U(FALLBACK_IMG)) : { img: imgOf(p), fb: imgOf(p), shot: false, live: { kind: '' } }; }
  function coverImg(c, alt, extra) { return ML && ML.coverImg ? ML.coverImg(c, alt, extra) : '<img src="' + esc(c.img) + '" alt="' + esc(alt) + '"' + (extra ? ' ' + extra : '') + '>'; }
  var LIVE_TAG = { site: 'Live website', sheet: 'Live sheet' };
  function noAutoplay(u) { return String(u || '').replace(/autoplay=(1|true)/i, 'autoplay=0'); }
  function embedHTML(u, vertical, title) {
    return '<div class="embed' + (vertical ? ' embed--vertical' : '') + '"><iframe src="' + esc(noAutoplay(u)) + '" title="' + esc(title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
  }
  function linkLabel(u, long) { if (!u || !ML) return 'Live Demo'; var r = ML.parse(u); return (long ? r.label : r.short) || 'Live Demo'; }

  // Safe text for HTML
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  var ICON_LINK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  var ICON_EYE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

  /* ---------- Build the cards ---------- */
  var cards = [];
  function renderProjects(list) {
  PROJECTS = list;
  grid.innerHTML = PROJECTS.map(function (p, i) {
    var mi = mediaOf(p), cv = coverOf(p);
    var media = coverImg(cv, p.title + ' preview', 'loading="lazy" width="800" height="500"') + (ML && ML.sheetThumb ? ML.sheetThumb(cv) : '');
    if (p.video && mi.type !== 'gdoc') {
      if (mi.type === 'file') media += '<video class="project__preview" src="' + esc(U(mi.url)) + '" muted loop playsinline preload="none" aria-hidden="true"></video>';
      media += '<span class="project__play" aria-hidden="true">' + ICON_PLAY + ' Video</span>';
    } else if (cv.live.kind) {
      media += '<span class="project__live" aria-hidden="true"><i></i>' + LIVE_TAG[cv.live.kind] + '</span>';
    }
    return '' +
      '<article class="project" data-id="' + esc(p.id) + '" data-category="' + esc(p.category) + '" style="--i:' + i + '">' +
        '<button class="project__media" data-open="' + esc(p.id) + '">' +
          '<span class="sr-only">View details: ' + esc(p.title) + '</span>' +
          media +
          '<span class="project__badge" aria-hidden="true">' + esc(CATEGORY_NAMES[p.category] || '') + '</span>' +
          '<span class="project__hover" aria-hidden="true">' + ICON_EYE + ' View details</span>' +
        '</button>' +
        '<div class="project__body">' +
          '<h3>' + esc(p.title) + '</h3>' +
          '<p>' + esc(p.short) + '</p>' +
          '<ul class="project__tags">' + (p.tools || []).slice(0, 3).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
          '<div class="project__actions">' +
            '<button class="project__btn project__btn--demo" data-demo="' + esc(p.id) + '">' + ICON_LINK + ' ' + esc(linkLabel(p.demo)) + '</button>' +
            '<button class="project__btn" data-open="' + esc(p.id) + '">Project Details <span aria-hidden="true">→</span></button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }).join('');

  cards = Array.prototype.slice.call(grid.querySelectorAll('.project'));

  // Counts on filter buttons
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var cat = el.getAttribute('data-count');
    var n = cat === 'all' ? PROJECTS.length : PROJECTS.filter(function (p) { return p.category === cat; }).length;
    el.textContent = n;
    var f = el.closest('.filter');
    if (f && cat !== 'all') {
      f.hidden = !n;
      if (!n && currentFilter === cat) { currentFilter = 'all'; filters[0].classList.add('is-active'); f.classList.remove('is-active'); }
    }
  });


  /* ---------- Video preview on hover ---------- */
  cards.forEach(function (card) {
    var v = card.querySelector('.project__preview');
    if (!v) return;
    card.addEventListener('mouseenter', function () {
      v.preload = 'auto';
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      card.classList.add('is-playing');
    });
    card.addEventListener('mouseleave', function () {
      v.pause(); card.classList.remove('is-playing');
    });
  });

    applyFilters();
  }

  /* ---------- Filter + search ---------- */
  function matches(p, words) {
    if (currentFilter !== 'all' && p.category !== currentFilter) return false;
    if (!words.length) return true;
    var hay = [p.title, p.short, p.description, p.client, p.role, CATEGORY_NAMES[p.category]].concat(p.tools || []).join(' ').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '');
    return words.every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function applyFilters() {
    var q = searchInput.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    var words = q ? q.split(/\s+/) : [];
    var shown = 0;
    cards.forEach(function (card) {
      var p = PROJECTS.filter(function (x) { return x.id === card.getAttribute('data-id'); })[0];
      var ok = p && matches(p, words);
      if (ok) {
        shown++;
        if (card.hidden) {
          card.hidden = false;
          card.classList.add('is-entering');
          requestAnimationFrame(function () { requestAnimationFrame(function () { card.classList.remove('is-entering'); }); });
        }
      } else {
        card.hidden = true;
      }
    });
    clearBtn.hidden = !q;
    empty.hidden = shown !== 0;
    countText.textContent = shown === PROJECTS.length ? 'Showing all ' + shown + ' projects'
      : 'Showing ' + shown + ' of ' + PROJECTS.length + ' projects';
  }

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentFilter = btn.getAttribute('data-filter');
      filters.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      applyFilters();
    });
  });
  searchInput.addEventListener('input', applyFilters);
  clearBtn.addEventListener('click', function () { searchInput.value = ''; applyFilters(); searchInput.focus(); });
  document.getElementById('resetProjects').addEventListener('click', function () {
    searchInput.value = '';
    filters[0].click();
  });

  /* ---------- Small message popup ---------- */
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-show'); }, 2800);
  }

  function openDemo(p) {
    if (!p.demo) { showToast('Live link coming soon for "' + p.title + '".'); return; }
    // a real link click works best on every device
    var a = document.createElement('a');
    a.href = ML ? ML.norm(p.demo) : p.demo; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  // Full project page: a separate page in the website folder,
  // or a full-screen view inside the all-in-one file
  function caseHref(id) { return window.siteProjectHref ? window.siteProjectHref(id) : '#case-' + id; }
  var ICON_ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* ---------- Details popup ---------- */
  var modal = document.getElementById('projectModal');
  var lastFocus = null;

  function openModal(p) {
    lastFocus = document.activeElement;
    var media = document.getElementById('modalMedia');
    var mi = mediaOf(p), cv = coverOf(p), img = cv.fb;
    var liveUrl = cv.live.url ? esc(cv.live.url) : '';
    media.innerHTML = '<div class="modal__bg" style="background-image:url(\'' + esc(img) + '\')"></div>' + (
      mi.type === 'file' ? '<video src="' + esc(U(mi.url)) + '" poster="' + esc(img) + '" controls playsinline preload="metadata"></video>'
      : mi.embed && mi.type !== 'gdoc' ? embedHTML(mi.embed, mi.vertical, p.title)
      : cv.live.kind === 'sheet' ? embedHTML(cv.live.embed, false, p.title).replace('class="embed"', 'class="embed embed--sheet"')
      : cv.live.kind === 'site' ? '<a class="live-shot" href="' + liveUrl + '" target="_blank" rel="noopener">' + coverImg(cv, p.title + ' — live website') + '<span class="live-shot__tag">' + ICON_LINK + ' Open the live website</span></a>'
      : '<img src="' + esc(img) + '" alt="' + esc(p.title) + '">');
    media.classList.toggle('modal__media--vertical', !!(mi.embed && mi.vertical && mi.type !== 'gdoc'));
    document.getElementById('modalCat').textContent = CATEGORY_NAMES[p.category] || '';
    document.getElementById('modalTitle').textContent = p.title;
    document.getElementById('modalDesc').textContent = p.description;
    document.getElementById('modalMeta').innerHTML =
      [['Client', p.client], ['Year', p.year], ['Role', p.role]].map(function (m) {
        return '<li><span>' + m[0] + '</span><strong>' + esc(m[1]) + '</strong></li>';
      }).join('');
    document.getElementById('modalFeatures').innerHTML = (p.features || []).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
    document.getElementById('modalTags').innerHTML = (p.tools || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    var actions = document.getElementById('modalActions');
    actions.innerHTML =
      '<a href="' + caseHref(p.id) + '" class="btn btn--primary btn--sm" data-close>View full project ' + ICON_ARROW + '</a>' +
      (p.demo ? '<button class="btn btn--ghost btn--sm" data-demo="' + esc(p.id) + '">' + ICON_LINK + ' ' + esc(linkLabel(p.demo, true)) + '</button>' : '') +
      (mi.embed && (!ML || ML.norm(p.demo) !== mi.url) ? '<a class="btn btn--ghost btn--sm" href="' + esc(mi.url) + '" target="_blank" rel="noopener">' + ICON_PLAY + ' ' + esc(mi.label) + '</a>' : '') +
      '<a href="#contact" class="btn btn--ghost btn--sm" data-close>Start a similar project</a>';

    modal.hidden = false;
    document.body.classList.add('modal-open');
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    modal.querySelector('.modal__close').focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    var v = modal.querySelector('video'); if (v) v.pause();
    setTimeout(function () { modal.hidden = true; document.getElementById('modalMedia').innerHTML = ''; }, 350);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  function findProject(id) { return PROJECTS.filter(function (p) { return p.id === id; })[0]; }

  document.addEventListener('click', function (e) {
    var openEl = e.target.closest('[data-open]');
    if (openEl) { openModal(findProject(openEl.getAttribute('data-open'))); return; }
    var demoEl = e.target.closest('[data-demo]');
    if (demoEl) { openDemo(findProject(demoEl.getAttribute('data-demo'))); return; }
    if (e.target.closest('[data-close]') && !modal.hidden) closeModal();
  });

  /* ---------- Full project view (all-in-one file only) ---------- */
  var caseView = null, caseReturn = 0;
  function showCase(id) {
    var p = findProject(id);
    if (!p || typeof caseStudyHTML !== 'function') return;
    if (!caseView) {
      caseView = document.createElement('div');
      caseView.className = 'case-view';
      caseView.setAttribute('role', 'dialog');
      caseView.setAttribute('aria-modal', 'true');
      caseView.setAttribute('aria-label', 'Project details');
      document.body.appendChild(caseView);
    }
    if (caseView.hidden !== false || !caseView.classList.contains('is-open')) caseReturn = window.scrollY;
    caseView.innerHTML =
      '<div class="case-view__bar"><div class="container case-view__bar-inner">' +
        '<a href="#projects" class="case-view__back">← Back to portfolio</a>' +
        '<span class="nav__logo">Ahmed<span>.</span></span>' +
      '</div></div>' +
      caseStudyHTML(p, PROJECTS, { base: '', link: function (x) { return '#case-' + x; }, backHref: '#projects', contactHref: '#contact' });
    caseView.hidden = false;
    caseView.scrollTop = 0;
    document.body.classList.add('modal-open');
    requestAnimationFrame(function () { caseView.classList.add('is-open'); });
    document.title = p.title + ' | Ahmed — Web Developer';
    var back = caseView.querySelector('.case-view__back'); if (back) back.focus({ preventScroll: true });
  }
  function hideCase() {
    if (!caseView || caseView.hidden) return;
    var v = caseView.querySelector('video'); if (v) v.pause();
    caseView.classList.remove('is-open');
    caseView.hidden = true;
    caseView.innerHTML = '';
    document.body.classList.remove('modal-open');
    document.title = DEFAULT_TITLE;
  }
  var DEFAULT_TITLE = document.title;
  function route() {
    var m = location.hash.match(/^#case-([\w-]+)$/);
    if (m && window.__SINGLE) { closeModal(); showCase(m[1]); }
    else hideCase();
  }
  if (window.__SINGLE) window.addEventListener('hashchange', route);

  /* ---------- Draw the projects whenever the content is ready or changes ---------- */
  var firstRoute = true;
  if (window.onSiteContent) {
    window.onSiteContent(function (c) {
      renderProjects((c.projects && c.projects.items) || []);
      if (firstRoute && window.__SINGLE) { firstRoute = false; route(); }
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && caseView && !caseView.hidden) { location.hash = 'projects'; return; }
    if (modal.hidden) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab') {
      // keep keyboard focus inside the popup
      var f = modal.querySelectorAll('button, a[href], video[controls]');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
