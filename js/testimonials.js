/* =========================================================
   TESTIMONIALS (client reviews)
   Reviews are added in the Admin Panel (Admin Panel > Reviews).
   ONLY add REAL reviews from REAL clients. While the list is
   empty, the website shows "Client reviews are on their way".
   ========================================================= */
(function () {
  'use strict';

  var root = document.getElementById('testi');
  if (!root) return;

  var summary = document.getElementById('testiSummary');
  var viewport = document.getElementById('testiViewport');
  var track = document.getElementById('testiTrack');
  var dotsBox = document.getElementById('testiDots');
  var empty = document.getElementById('testiEmpty');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stars(n) {
    var out = '';
    for (var i = 1; i <= 5; i++) {
      out += '<svg class="star' + (i <= Math.round(n) ? ' is-on' : '') + '" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L2.9 9.4l6.3-.9z"/></svg>';
    }
    return '<span class="stars" role="img" aria-label="' + n + ' out of 5 stars">' + out + '</span>';
  }
  function initials(name) {
    return String(name).trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
  }
  var QUOTE = '<svg class="testi-card__quote" viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M8 34c0-9 4-16 12-20l2 4c-4 2.5-6 6-6 9h6v11H8zm18 0c0-9 4-16 12-20l2 4c-4 2.5-6 6-6 9h6v11H26z" fill="currentColor"/></svg>';

  function U(v) { return window.siteAssetUrl ? window.siteAssetUrl(v) : v; }
  var cards = [], dots = [];
  function render(raw) {
  var list = (raw || []).filter(function (t) { return t && t.name && t.text; });
  summary.hidden = true; viewport.hidden = true; empty.hidden = true;
  cards = []; dots = [];

  /* ---------- No reviews yet: honest placeholder ---------- */
  if (!list.length) {
    empty.hidden = false;
    empty.innerHTML =
      '<div class="testi__ghosts" aria-hidden="true">' +
        [1, 2, 3].map(function () {
          return '<div class="ghost-card"><span class="ghost-card__stars">★★★★★</span>' +
                 '<i></i><i></i><i class="short"></i>' +
                 '<div class="ghost-card__who"><span></span><div><i></i><i class="short"></i></div></div></div>';
        }).join('') +
      '</div>' +
      '<div class="testi__empty-box">' +
        '<span class="testi__empty-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>' +
        '</span>' +
        '<h3>Client reviews are on their way</h3>' +
        '<p>I only share real feedback from real clients. Worked with me? I\'d love to hear how it went.</p>' +
        '<a href="#contact" class="btn btn--primary magnetic" id="leaveReview">Share your review</a>' +
      '</div>';
    var leave = document.getElementById('leaveReview');
    leave.addEventListener('click', function () {
      window.__selectedService = 'Client review';
      window.dispatchEvent(new CustomEvent('serviceselect', { detail: 'Client review' }));
    });
    return;
  }

  /* ---------- Rating summary ---------- */
  var avg = list.reduce(function (s, t) { return s + (Number(t.rating) || 5); }, 0) / list.length;
  summary.hidden = false;
  summary.innerHTML =
    '<div class="testi__score"><strong>' + avg.toFixed(1) + '</strong><span>/ 5</span></div>' +
    '<div>' + stars(avg) + '<p>Average rating from ' + list.length + ' client review' + (list.length > 1 ? 's' : '') + '</p></div>';

  /* ---------- Review cards ---------- */
  viewport.hidden = false;
  track.innerHTML = list.map(function (t, i) {
    var avatar = t.photo
      ? '<img src="' + esc(U(t.photo)) + '" alt="' + esc(t.name) + '" width="52" height="52" loading="lazy">'
      : '<span class="testi-card__initials" aria-hidden="true">' + esc(initials(t.name)) + '</span>';
    return '' +
      '<article class="testi-card" id="testi-' + i + '" aria-label="Review ' + (i + 1) + ' of ' + list.length + '">' +
        QUOTE +
        stars(Number(t.rating) || 5) +
        '<blockquote class="testi-card__text">' + esc(t.text) + '</blockquote>' +
        '<footer class="testi-card__who">' +
          avatar +
          '<div><strong>' + esc(t.name) + '</strong><span>' + esc(t.role) + '</span></div>' +
          (t.project ? '<em class="testi-card__project">' + esc(t.project) + '</em>' : '') +
        '</footer>' +
      '</article>';
  }).join('');

  cards = Array.prototype.slice.call(track.children);
  dotsBox.innerHTML = cards.map(function (c, i) {
    return '<button class="testi__dot" role="tab" aria-label="Review ' + (i + 1) + '" data-i="' + i + '"></button>';
  }).join('');
  dots = Array.prototype.slice.call(dotsBox.children);
  track.scrollLeft = 0;
  updateDots();
  }

  function perView() { return cards.length ? Math.max(1, Math.round(track.clientWidth / (cards[0].getBoundingClientRect().width || 1))) : 1; }
  function current() {
    var left = track.scrollLeft, best = 0, bestD = Infinity;
    cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft - track.offsetLeft - left); if (d < bestD) { bestD = d; best = i; } });
    return best;
  }
  function goTo(i) {
    if (!cards.length) return;
    var max = Math.max(0, cards.length - perView());
    if (i > max) i = 0;
    if (i < 0) i = max;
    track.scrollTo({ left: cards[i].offsetLeft - track.offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
  }
  function updateDots() {
    var c = current(), pv = perView();
    dots.forEach(function (d, i) {
      var on = i >= c && i < c + pv;
      d.classList.toggle('is-active', on);
      d.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var single = cards.length <= pv;
    viewport.classList.toggle('is-static', single);
  }

  document.getElementById('testiPrev').addEventListener('click', function () { goTo(current() - 1); });
  document.getElementById('testiNext').addEventListener('click', function () { goTo(current() + 1); });
  dotsBox.addEventListener('click', function (e) {
    var d = e.target.closest('.testi__dot'); if (d) goTo(parseInt(d.getAttribute('data-i'), 10));
  });
  var t;
  track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(updateDots, 80); }, { passive: true });
  window.addEventListener('resize', updateDots);

  // Auto-slide every 6 seconds; pauses while the visitor is reading (hover / touch / focus)
  if (!reduceMotion) {
    var paused = false, inView = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }, { threshold: 0.4 }).observe(viewport);
    } else { inView = true; }
    ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) { viewport.addEventListener(ev, function () { paused = true; }, { passive: true }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { viewport.addEventListener(ev, function () { paused = false; }); });
    setInterval(function () {
      if (cards.length > 1 && inView && !paused && !document.hidden && !viewport.classList.contains('is-static')) goTo(current() + 1);
    }, 6000);
  }

  /* ---------- Draw reviews whenever the content is ready or changes ---------- */
  if (window.onSiteContent) window.onSiteContent(function (c) { render((c.testimonials && c.testimonials.items) || []); });
})();
