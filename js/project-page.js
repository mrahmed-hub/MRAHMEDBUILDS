/* =========================================================
   PROJECT PAGE (project.html?id=...)
   Shows one project from the Admin Panel's project list.
   ========================================================= */
(function () {
  'use strict';
  var box = document.getElementById('caseRoot');
  if (!box) return;

  function currentId() {
    var m = location.search.match(/[?&]id=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }

  function render(c) {
    var list = (c.projects && c.projects.items) || [];
    var id = currentId();
    var p = list.filter(function (x) { return x.id === id; })[0];
    box.className = '';
    if (!p) {
      box.innerHTML = '<section class="case"><div class="container case__hero">' +
        '<span class="case__cat">Not found</span><h1 class="case__title">This project is no longer here</h1>' +
        '<p class="case__short">It may have been removed or renamed.</p>' +
        '<div class="case__actions"><a class="btn btn--primary" href="index.html#projects">See all projects</a></div></div></section>';
      document.title = 'Project not found';
      return;
    }
    box.innerHTML = caseStudyHTML(p, list, {
      base: '',
      link: function (x) { return 'project.html?id=' + encodeURIComponent(x); },
      backHref: 'index.html#projects',
      contactHref: 'index.html#contact'
    });
    var name = (c.settings && c.settings.logoText) || '';
    document.title = p.title + (name ? ' | ' + name : '');
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', ((p.short || '') + ' ' + (p.description || '')).slice(0, 158));
  }

  if (window.onSiteContent) window.onSiteContent(render);
})();
