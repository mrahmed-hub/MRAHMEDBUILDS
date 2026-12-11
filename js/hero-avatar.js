/* =========================================================
   "My 3D picture" in the top section
   - The whole figure turns in 3D towards the mouse
   - The head turns a little more, so it looks at the mouse
   - The big "HI, I AM MR AHMED" text behind moves the other way (depth)
   - On phones it sways gently by itself
   Turned on/off and the picture changed in Admin Panel > Home page.
   ========================================================= */
(function () {
  'use strict';
  var box = document.getElementById('avatar3d');
  if (!box) return;
  var stage = box.querySelector('.avatar3d__stage');
  var head = box.querySelector('.avatar3d__head');
  var text = box.querySelector('.avatar3d__text');
  var shine = box.querySelector('.avatar3d__shine');
  var glow = box.querySelector('.avatar3d__glow');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var body = box.querySelector('.avatar3d__body');
  var shape = null; // what the picture looks like (read from its see-through parts)

  // Reads the picture once: where the neck is, how wide the head is, and whether the legs are cut
  function analyse() {
    shape = null;
    try {
      var iw = head.naturalWidth, ih = head.naturalHeight;
      if (!iw || !ih) return;
      var W = 160, H = Math.max(1, Math.round(W * ih / iw));
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d'); g.drawImage(head, 0, 0, W, H);
      var d = g.getImageData(0, 0, W, H).data;
      var rows = [];
      for (var y = 0; y < H; y++) {
        var l = -1, r = -1;
        for (var x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 140) { if (l < 0) l = x; r = x; }
        rows.push(l < 0 ? null : [l, r]);
      }
      var top = 0; while (top < H && !rows[top]) top++;
      var last = rows[H - 1], cutLegs = !!last && (last[1] - last[0]) > W * 0.15;
      // the neck = the narrowest part between the head and the shoulders
      var from = top + Math.round((H - top) * 0.08), to = top + Math.round((H - top) * 0.42), best = -1, bw = 1e9;
      for (y = from; y < to; y++) { var rr = rows[y]; if (rr && rr[1] - rr[0] > W * 0.04 && rr[1] - rr[0] < bw) { bw = rr[1] - rr[0]; best = y; } }
      var hl = W, hr = 0;
      for (y = top; y <= best; y++) if (rows[y]) { hl = Math.min(hl, rows[y][0]); hr = Math.max(hr, rows[y][1]); }
      shape = { W: W, H: H, cut: cutLegs, neck: best > 0 ? best / H : 0, neckL: best > 0 ? rows[best][0] / W : 0, neckR: best > 0 ? rows[best][1] / W : 1, headL: hl / W, headR: hr / W };
    } catch (e) { shape = null; } // (pictures from other websites cannot be read: simple mode)
    box.classList.toggle('avatar3d--cut', !!(shape && shape.cut));
    place();
  }

  // Cuts the picture at the neck so only the head turns (the shoulders stay)
  function place() {
    var bw = body.clientWidth, bh = body.clientHeight;
    if (!bw || !bh) return;
    var iw = head.naturalWidth || 1, ih = head.naturalHeight || 1;
    var sc = Math.min(bw / iw, bh / ih), dw = iw * sc, dh = ih * sc, ox = (bw - dw) / 2, oy = bh - dh;
    var set = parseFloat(box.getAttribute('data-neck'));
    var neck = set > 5 && set < 95 ? set / 100 : (shape && shape.neck ? shape.neck + 0.015 : 0.22);
    var ny = oy + dh * neck;
    function X(f) { return (ox + dw * f).toFixed(1) + 'px'; }
    function Y(f) { return (oy + dh * f).toFixed(1) + 'px'; }
    body.style.clipPath = 'inset(' + ny.toFixed(1) + 'px 0 0 0)';
    if (shape && shape.neck) {
      var nl = shape.neckL - 0.03, nr = shape.neckR + 0.03, hl = shape.headL - 0.04, hr = shape.headR + 0.04, chin = neck - 0.05;
      // the head part: full head on top, only the neck at the bottom (a little overlap hides the join)
      head.style.clipPath = 'polygon(' + X(hl) + ' 0,' + X(hr) + ' 0,' + X(hr) + ' ' + Y(chin) + ',' + X(nr) + ' ' + Y(neck + 0.012) + ',' + X(nl) + ' ' + Y(neck + 0.012) + ',' + X(hl) + ' ' + Y(chin) + ')';
      head.style.transformOrigin = X((shape.neckL + shape.neckR) / 2) + ' ' + ny.toFixed(1) + 'px';
    } else {
      head.style.clipPath = 'inset(0 0 ' + (bh - ny - dh * 0.02).toFixed(1) + 'px 0)';
      head.style.transformOrigin = '50% ' + ny.toFixed(1) + 'px';
    }
    var m = 'url("' + (head.currentSrc || head.src).replace(/"/g, '%22') + '")';
    shine.style.webkitMaskImage = m; shine.style.maskImage = m;
  }
  function onImage() { analyse(); }
  head.addEventListener('load', onImage);
  if (head.complete && head.naturalWidth) onImage();
  window.addEventListener('resize', place);
  window.addEventListener('herovisual', place);

  if (reduce) return;

  var target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  var lastMove = -1e9, visible = true, running = false;
  function clamp(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }

  window.addEventListener('pointermove', function (e) {
    if (box.hidden) return;
    var r = stage.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height * 0.12; // about where the face is
    target.x = clamp((e.clientX - cx) / (window.innerWidth * 0.5));
    target.y = clamp((e.clientY - cy) / (window.innerHeight * 0.55));
    lastMove = performance.now();
    start();
  }, { passive: true });
  document.addEventListener('mouseleave', function () { target.x = 0; target.y = 0; });

  function frame(now) {
    if (!visible || document.hidden || box.hidden) { running = false; return; }
    running = true;
    var t = now / 1000;
    // no mouse for a while (or a phone): look around slowly by itself
    if (now - lastMove > 2500) {
      target.x = Math.sin(t * 0.55) * 0.45;
      target.y = Math.sin(t * 0.4 + 1) * 0.18;
    }
    cur.x += (target.x - cur.x) * 0.075;
    cur.y += (target.y - cur.y) * 0.075;
    var x = cur.x, y = cur.y, float = Math.sin(t * 1.1) * 6;

    stage.style.transform = 'translate3d(' + (x * 10).toFixed(2) + 'px,' + (float * 0.5).toFixed(2) + 'px,0) rotateY(' + (x * 12).toFixed(2) + 'deg) rotateX(' + (-y * 4).toFixed(2) + 'deg)';
    if (!box.classList.contains('avatar3d--still-head')) {
      head.style.transform = 'translate(' + (x * 4).toFixed(2) + 'px,' + (y * 3).toFixed(2) + 'px) rotate(' + (x * 3).toFixed(2) + 'deg) rotateY(' + (x * 14).toFixed(2) + 'deg) rotateX(' + (-y * 10).toFixed(2) + 'deg)';
    } else head.style.transform = '';
    text.style.transform = 'translate3d(' + (-x * 28).toFixed(2) + 'px,' + (-y * 14).toFixed(2) + 'px,0)';
    glow.style.transform = 'translate3d(' + (x * 30).toFixed(2) + 'px,' + (y * 20).toFixed(2) + 'px,0)';
    shine.style.backgroundPosition = (50 - x * 45).toFixed(1) + '% ' + (40 - y * 30).toFixed(1) + '%';
    requestAnimationFrame(frame);
  }
  function start() { if (!running && visible && !document.hidden && !box.hidden) requestAnimationFrame(frame); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; start(); }).observe(box);
  }
  document.addEventListener('visibilitychange', start);
  window.addEventListener('herovisual', start);
  start();
})();
