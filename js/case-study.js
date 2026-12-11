/* =========================================================
   PROJECT DETAIL PAGE (case study) template
   Used for:
   - the separate pages in the projects/ folder
   - the full-page project view inside Ahmed-Portfolio.html
   The content comes from js/projects.js, so you only edit
   projects in one place.
   ========================================================= */
(function (root) {
  'use strict';

  var CATEGORY_NAMES = { web: 'Website', sheets: 'Spreadsheet Project' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ARROW_L = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var LINK = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';

  /**
   * p     one project from PROJECTS
   * all   the full PROJECTS list (for previous / next)
   * o     { base: '' or '../', link: function(id){...}, backHref, contactHref }
   */
  function caseStudyHTML(p, all, o) {
    var base = o.base || '';
    function U(v) { v = String(v || 'assets/img/og-image.jpg'); if (window.__ASSETS && window.__ASSETS[v]) return window.__ASSETS[v]; return /^(https?:|data:|blob:|\/)/i.test(v) ? v : base + v; }
    var i = all.indexOf(p);
    var prev = all.length > 1 ? all[(i - 1 + all.length) % all.length] : null;
    var next = all.length > 1 ? all[(i + 1) % all.length] : null;

    var ML = root.MediaLink;
    var mi = ML ? ML.parse(p.video) : { type: p.video ? 'file' : '', url: p.video || '' };
    var cv = ML && ML.cover ? ML.cover(p, U, U('')) : { img: p.image ? U(p.image) : (mi.thumb || U('')), shot: false, live: { kind: '' } };
    cv.fb = cv.fb || cv.img;
    var img = cv.fb;
    function frame(src) { return '<div class="embed embed--sheet"><iframe src="' + esc(src) + '" title="' + esc(p.title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>'; }
    var media = mi.type === 'file'
      ? '<video src="' + esc(U(mi.url)) + '" poster="' + esc(img) + '" controls playsinline preload="metadata"></video>'
      : mi.embed && mi.type !== 'gdoc'
        ? '<div class="embed' + (mi.vertical ? ' embed--vertical' : '') + '"><iframe src="' + esc(String(mi.embed).replace(/autoplay=(1|true)/i, 'autoplay=0')) + '" title="' + esc(p.title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>'
        : cv.live.kind === 'sheet' ? frame(cv.live.embed)
        : cv.live.kind === 'site'
          ? '<a class="live-shot" href="' + esc(cv.live.url) + '" target="_blank" rel="noopener">' + ML.coverImg(cv, p.title + ' — live website', 'width="800" height="500"') + '<span class="live-shot__tag">' + LINK + ' Open the live website</span></a>'
          : '<img src="' + esc(img) + '" alt="' + esc(p.title) + ' — main preview" width="800" height="500">';

    var demo = ML ? ML.norm(p.demo) : p.demo;
    var demoBtn = demo
      ? '<a class="btn btn--primary" href="' + esc(demo) + '" target="_blank" rel="noopener">' + LINK + ' ' + esc(ML ? ML.parse(demo).label : 'Live Demo') + '</a>'
      : '<span class="btn btn--ghost is-disabled" aria-disabled="true">' + LINK + ' Live link coming soon</span>';
    if (mi.embed && mi.url !== demo) demoBtn += '<a class="btn btn--ghost" href="' + esc(mi.url) + '" target="_blank" rel="noopener">' + esc(mi.label) + ' ↗</a>';

    function list(items) {
      return '<ul class="case__list">' + items.map(function (t) { return '<li><span class="case__tick">' + CHECK + '</span>' + esc(t) + '</li>'; }).join('') + '</ul>';
    }
    function pager(q, dir) {
      return '<a class="case__pager-link case__pager-link--' + dir + '" href="' + esc(o.link(q.id)) + '">' +
        (ML && ML.cover ? ML.coverImg(ML.cover(q, U, U('')), '', 'width="160" height="100" loading="lazy"') : '<img src="' + esc(U(q.image)) + '" alt="" width="160" height="100" loading="lazy">') +
        '<span><em>' + (dir === 'prev' ? ARROW_L + ' Previous project' : 'Next project ' + ARROW_R) + '</em><strong>' + esc(q.title) + '</strong></span>' +
      '</a>';
    }

    return '' +
    '<article class="case" data-project="' + esc(p.id) + '">' +
      '<header class="case__hero container">' +
        '<a class="case__back" href="' + esc(o.backHref) + '">' + ARROW_L + ' All projects</a>' +
        '<span class="case__cat">' + esc(CATEGORY_NAMES[p.category] || '') + '</span>' +
        '<h1 class="case__title">' + esc(p.title) + '</h1>' +
        '<p class="case__short">' + esc(p.short) + '</p>' +
        '<ul class="case__meta">' +
          (p.client ? '<li><span>Client</span><strong>' + esc(p.client) + '</strong></li>' : '') +
          (p.year ? '<li><span>Year</span><strong>' + esc(p.year) + '</strong></li>' : '') +
          (p.role ? '<li><span>My role</span><strong>' + esc(p.role) + '</strong></li>' : '') +
          '<li><span>Category</span><strong>' + esc(CATEGORY_NAMES[p.category] || '') + '</strong></li>' +
        '</ul>' +
        '<div class="case__actions">' + demoBtn +
          '<a class="btn btn--ghost" href="' + esc(o.contactHref) + '">Start a similar project</a>' +
        '</div>' +
      '</header>' +

      '<div class="case__media container"><div class="case__frame' + (mi.embed && mi.vertical ? ' case__frame--vertical' : '') + '">' + media + '</div></div>' +

      '<div class="case__body container">' +
        '<div class="case__main">' +
          '<section class="case__block"><h2>Overview</h2><p>' + esc(p.description) + '</p></section>' +
          (p.challenge ? '<section class="case__block"><h2>The challenge</h2><p>' + esc(p.challenge) + '</p></section>' : '') +
          (p.solution ? '<section class="case__block"><h2>The solution</h2><p>' + esc(p.solution) + '</p></section>' : '') +
          ((p.features || []).length ? '<section class="case__block"><h2>What I did</h2>' + list(p.features) + '</section>' : '') +
          (p.results && p.results.length ? '<section class="case__block case__block--results"><h2>The result</h2>' + list(p.results) + '</section>' : '') +
        '</div>' +
        '<aside class="case__side">' +
          '<div class="case__card">' +
            '<h3>Tools used</h3>' +
            '<div class="case__tools">' + (p.tools || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
          '</div>' +
          '<div class="case__card case__card--cta">' +
            '<h3>Want something like this?</h3>' +
            '<p>Tell me about your project and I\'ll reply with ideas and a quote.</p>' +
            '<a class="btn btn--primary btn--sm" href="' + esc(o.contactHref) + '">Let\'s talk ' + ARROW_R + '</a>' +
          '</div>' +
          (/\(sample\)/i.test(p.client || '') ? '<p class="case__note">Sample project shown for layout. Real client work will replace it.</p>' : '') +
        '</aside>' +
      '</div>' +

      (prev ? '<nav class="case__pager container" aria-label="More projects">' + pager(prev, 'prev') + pager(next, 'next') + '</nav>' : '') +
    '</article>';
  }

  root.caseStudyHTML = caseStudyHTML;
  root.CASE_CATEGORY_NAMES = CATEGORY_NAMES;
  if (typeof module !== 'undefined' && module.exports) module.exports = { caseStudyHTML: caseStudyHTML, CATEGORY_NAMES: CATEGORY_NAMES };
})(typeof window !== 'undefined' ? window : globalThis);
