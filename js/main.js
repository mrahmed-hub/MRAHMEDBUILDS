/* =========================================================
   Ahmed — Web Developer Portfolio
   Main script: preloader, cursor, navbar, theme, animations
   ========================================================= */
(function () {
  'use strict';
  window.__siteReady = true;

  var root = document.documentElement;
  var body = document.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- SETTINGS ---------- */
  // Loading animation on phones. Set to false for a faster first view on mobile
  // (Google's mobile speed score goes up by about 20 points).
  var PRELOADER_ON_PHONES = true;

  /* ---------- 1. Preloader ---------- */
  var preloader = document.getElementById('preloader');
  var tag = document.getElementById('preloaderTag');
  var loaderStart = Date.now(), LOADER_MIN = 1900; // long enough to read the name
  var progress = 0;
  var pageLoaded = false;
  var finished = false;

  function setProgress(v) {
    progress = Math.min(100, v);
    if (tag) tag.style.setProperty('--p', progress + '%');
  }

  // Show the loader only on the first visit of a session, and keep it short
  var seen = false;
  try { seen = sessionStorage.getItem('loaderSeen') === '1'; sessionStorage.setItem('loaderSeen', '1'); } catch (e) {}
  var isPhone = window.matchMedia('(max-width: 900px)').matches;
  if (preloader && (seen || (isPhone && !PRELOADER_ON_PHONES))) { preloader.parentNode.removeChild(preloader); preloader = null; }

  // Count up quickly; finish as soon as the page content is ready (max ~1.6s)
  var timer = null;
  if (preloader) {
    timer = setInterval(function () {
      var ok = pageLoaded && Date.now() - loaderStart > LOADER_MIN;
      var limit = ok ? 100 : 90;
      var step = ok ? 9 : Math.max(0.6, (90 - progress) / 22);
      setProgress(Math.min(limit, progress + step));
      if (progress >= 100) finishLoading();
    }, 30);
  } else {
    // Pages without a preloader (e.g. project pages): start right away
    finished = true;
    body.classList.remove('is-loading');
    setTimeout(function () { startReveals(); announceReady(); }, 0);
  }

  function finishLoading() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    setProgress(100);
    setTimeout(function () {
      preloader.classList.add('is-done');
      body.classList.remove('is-loading');
      startReveals();
      announceReady();
    }, 250);
  }

  function announceReady() {
    window.__siteShown = true;
    window.dispatchEvent(new Event('siteready'));
  }

  // The text is ready once the HTML and fonts are in; images and videos keep loading behind
  function ready() { setTimeout(function () { pageLoaded = true; }, 150); }
  if (document.readyState !== 'loading') ready(); else document.addEventListener('DOMContentLoaded', ready);
  // Safety: never keep the visitor waiting long
  setTimeout(function () { pageLoaded = true; }, 1200);

  /* ---------- 2. Cursor glow (desktop with mouse only) ----------
     The normal mouse pointer stays (so it is always instant), and a soft
     coloured light follows it. The light only moves while the mouse moves. */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer && !reduceMotion) {
    var glow = document.getElementById('cursorGlow');
    if (glow) {
      var mx = -999, my = -999, gx = mx, gy = my, glowRunning = false, firstMove = true;
      var glowStep = function () {
        gx += (mx - gx) * 0.22;
        gy += (my - gy) * 0.22;
        glow.style.transform = 'translate3d(' + gx + 'px,' + gy + 'px,0)';
        if (Math.abs(mx - gx) > 0.3 || Math.abs(my - gy) > 0.3) requestAnimationFrame(glowStep);
        else glowRunning = false;
      };
      window.addEventListener('mousemove', function (e) {
        mx = e.clientX; my = e.clientY;
        if (firstMove) { gx = mx; gy = my; firstMove = false; }
        if (!body.classList.contains('has-glow')) body.classList.add('has-glow');
        if (!glowRunning) { glowRunning = true; requestAnimationFrame(glowStep); }
      }, { passive: true });
      document.addEventListener('mouseleave', function () { body.classList.remove('has-glow'); });
      // A little brighter over anything clickable
      document.addEventListener('mouseover', function (e) {
        if (e.target.closest('a, button, .magnetic')) glow.classList.add('is-hover');
      });
      document.addEventListener('mouseout', function (e) {
        if (e.target.closest('a, button, .magnetic')) glow.classList.remove('is-hover');
      });
    }

    // Magnetic buttons: they lean towards the mouse
    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - (r.left + r.width / 2);
        var y = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + x * 0.25 + 'px,' + y * 0.35 + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- 3. Navbar ---------- */
  var nav = document.getElementById('nav');
  var burger = document.getElementById('navBurger');
  var links = document.getElementById('navLinks');

  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 30); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    links.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
  }
  burger.addEventListener('click', function () {
    var open = links.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  // Highlight the menu item of the section on screen
  var navAnchors = links.querySelectorAll('a');
  var sections = document.querySelectorAll('main section[id]');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navAnchors.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 4. Dark / Light mode ---------- */
  var toggle = document.getElementById('themeToggle');
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    metaTheme.setAttribute('content', theme === 'dark' ? '#07080d' : '#f4f5fb');
    try { localStorage.setItem('theme', theme); } catch (e) {}
    window.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  }
  toggle.addEventListener('click', function () {
    applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  /* ---------- 5. Rotating job titles ---------- */
  var current = 0;
  if (!reduceMotion) {
    setInterval(function () {
      // read the words each time: the Admin Panel can change them
      var words = document.querySelectorAll('#rotator .rotator__word');
      if (words.length < 2) return;
      if (current >= words.length) current = 0;
      var prev = words[current];
      prev.classList.remove('is-active');
      prev.classList.add('is-leaving');
      setTimeout(function () { prev.classList.remove('is-leaving'); }, 600);
      current = (current + 1) % words.length;
      words[current].classList.add('is-active');
    }, 2600);
  }

  /* ---------- 7. Number counters (About section) ---------- */
  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-target'));
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    if (reduceMotion) { el.textContent = target.toFixed(decimals); return; }
    var duration = 1800, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('.counter');
  if ('IntersectionObserver' in window) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { runCounter(entry.target); countIO.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { countIO.observe(c); });
  } else {
    counters.forEach(function (c) { c.textContent = c.getAttribute('data-target'); });
  }

  /* ---------- 8. Journey line fills up while scrolling ---------- */
  var timeline = document.getElementById('timeline');
  var timelineFill = document.getElementById('timelineFill');
  if (timeline && timelineFill) {
    var fillTimeline = function () {
      var r = timeline.getBoundingClientRect();
      var p = (innerHeight * 0.7 - r.top) / r.height;
      timelineFill.style.height = Math.max(0, Math.min(1, p)) * 100 + '%';
    };
    window.addEventListener('scroll', fillTimeline, { passive: true });
    window.addEventListener('resize', fillTimeline);
    fillTimeline();
  }

  /* ---------- 9. 3D tilt cards (desktop) ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.tilt').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
        card.style.transition = 'transform .15s ease-out';
        card.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * 8) + 'deg) rotateY(' + ((px - 0.5) * 10) + 'deg) translateY(-4px)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1)';
        card.style.transform = '';
      });
    });
  }

  /* ---------- 10. Remember which service was clicked (used by the contact form) ---------- */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('.service__link');
    if (!link) return;
    var card = link.closest('.service');
    window.__selectedService = card.getAttribute('data-service');
    window.dispatchEvent(new CustomEvent('serviceselect', { detail: window.__selectedService }));
  });

  /* ---------- 11. Load the 3D hero after the page is visible (faster first view) ---------- */
  function load3D() {
    if (!document.getElementById('heroCanvas') || window.__hero3dInline || window.__hero3dRequested) return;
    window.__hero3dRequested = true;
    var files = (window.THREE ? [] : ['js/vendor/three.min.js']).concat(['js/hero3d.js']);
    (function next(i) {
      if (i >= files.length) return;
      var sc = document.createElement('script');
      sc.src = files[i];
      sc.onload = function () { next(i + 1); };
      document.body.appendChild(sc);
    })(0);
  }
  function when3D() {
    if ('requestIdleCallback' in window) requestIdleCallback(load3D, { timeout: 2000 });
    else setTimeout(load3D, 400);
  }
  // Start only after the loader is gone and the hero text has appeared
  window.addEventListener('siteready', function () { setTimeout(when3D, 900); });
  if (window.__siteShown) setTimeout(when3D, 900);

  /* ---------- 6. Reveal on scroll ---------- */
  function startReveals() {
    window.__revealsStarted = true;
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          el.classList.add('is-visible');
          io.unobserve(el);
          // remove the stagger delay afterwards so hover effects react instantly
          if (el.style.transitionDelay) setTimeout(function () { el.style.transitionDelay = ''; }, 1800);
        }
      });
    }, { threshold: 0.15 });
    items.forEach(function (el, i) {
      // Small stagger for items in the hero and inside card grids
      if (el.closest('.hero')) el.style.transitionDelay = (i * 0.06) + 's';
      else if (el.parentElement.matches('.skills__grid, .tools, .goals, .services__grid, .process__steps')) {
        var idx = Array.prototype.indexOf.call(el.parentElement.children, el);
        el.style.transitionDelay = (idx * 0.08) + 's';
      }
      io.observe(el);
    });
  }
})();
