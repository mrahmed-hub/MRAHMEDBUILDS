/* =========================================================
   Hero 3D scene (Three.js)
   - 3D laptop with a live "typing code" screen
   - Floating shapes around it
   - Star particles in the background
   - Follows the mouse; lighter version on phones
   ========================================================= */
(function () {
  'use strict';

  function boot() {

  var canvas = document.getElementById('heroCanvas');
  if (!canvas || typeof THREE === 'undefined') return;

  // Check WebGL support; if missing, the hero still works without 3D
  try {
    var test = document.createElement('canvas');
    if (!(test.getContext('webgl') || test.getContext('experimental-webgl'))) return;
  } catch (e) { return; }

  var hero = canvas.parentElement;
  var visualBox = hero.querySelector('.hero__visual');
  var isMobile = window.matchMedia('(max-width: 900px)').matches;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Renderer, scene, camera ---------- */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;

  // Devices without a real graphics card get a still image of the scene (saves battery and keeps the page fast)
  try {
    var gl = renderer.getContext();
    var dbg = gl.getExtension('WEBGL_debug_renderer_info');
    var gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software|basic render/i.test(gpu) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) reduceMotion = true;
  } catch (e) {}

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  /* ---------- Website colour theme (from the Admin Panel) ---------- */
  function cssColor(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    try { return new THREE.Color(v || fallback); } catch (e) { return new THREE.Color(fallback); }
  }
  var C1 = cssColor('--p1', '#7c5cff'), C2 = cssColor('--p2', '#22d3ee'), C3 = cssColor('--p3', '#ff4fa3');
  function dim(c) { return c.clone().multiplyScalar(0.33); }
  function rgba(c, a) { return 'rgba(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ',' + a + ')'; }

  /* ---------- Theme colours ---------- */
  var THEMES = {
    dark:  { body: 0x1b1e2e, keys: 0x11131f, frame: 0x14172a, particle: 0xbfc6ff, pOpacity: 0.75, blend: THREE.AdditiveBlending, ambient: 0.55 },
    light: { body: 0xd8dbec, keys: 0xb9bdd4, frame: 0x2a2e45, particle: C1.getHex(), pOpacity: 0.45, blend: THREE.NormalBlending, ambient: 0.95 }
  };
  function currentTheme() { return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  /* ---------- Lights ---------- */
  var ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);
  var keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);
  var violetLight = new THREE.PointLight(C1, 2.2, 22);
  violetLight.position.set(-4, 2, 4);
  scene.add(violetLight);
  var cyanLight = new THREE.PointLight(C2, 1.8, 22);
  cyanLight.position.set(5, -2, 5);
  scene.add(cyanLight);

  /* ---------- Laptop screen: canvas that "types" code ---------- */
  var screenCanvas = document.createElement('canvas');
  screenCanvas.width = 640; screenCanvas.height = 400;
  var sctx = screenCanvas.getContext('2d');
  var screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.encoding = THREE.sRGBEncoding;
  screenTex.anisotropy = 4;

  var NAME = String((window.SITE && window.SITE.home && window.SITE.home.name) || 'Ahmed').slice(0, 18);
  var C = { tag: '#ff6bb5', attr: '#22d3ee', str: '#a5f3a1', key: '#b39dff', txt: '#e6e8ff', dim: '#5c6285' };
  var CODE = [
    [['<', C.dim], ['section ', C.tag], ['class', C.attr], ['=', C.dim], ['"hero"', C.str], ['>', C.dim]],
    [['  <', C.dim], ['h1', C.tag], ['>', C.dim], ['Hi, I\'m ' + NAME, C.txt], ['</', C.dim], ['h1', C.tag], ['>', C.dim]],
    [['  <', C.dim], ['p', C.tag], ['>', C.dim], ['Web Developer', C.txt], ['</', C.dim], ['p', C.tag], ['>', C.dim]],
    [['</', C.dim], ['section', C.tag], ['>', C.dim]],
    [],
    [['const ', C.key], ['dev ', C.txt], ['= {', C.dim]],
    [['  name', C.attr], [': ', C.dim], ['"' + NAME + '"', C.str], [',', C.dim]],
    [['  skills', C.attr], [': [', C.dim], ['"HTML"', C.str], [', ', C.dim], ['"CSS"', C.str], [', ', C.dim], ['"JS"', C.str], ['],', C.dim]],
    [['  available', C.attr], [': ', C.dim], ['true', C.key]],
    [['};', C.dim]],
    [],
    [['dev', C.txt], ['.', C.dim], ['build', C.attr], ['(', C.dim], ['"something great"', C.str], [');', C.dim]]
  ];
  var totalChars = CODE.reduce(function (n, line) { return n + line.reduce(function (m, t) { return m + t[0].length; }, 0) + 1; }, 0);
  var typed = 0;

  function drawScreen() {
    var w = screenCanvas.width, h = screenCanvas.height;
    var bg = sctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0b0d18'); bg.addColorStop(1, '#121531');
    sctx.fillStyle = bg; sctx.fillRect(0, 0, w, h);

    // Window bar
    sctx.fillStyle = '#161936'; sctx.fillRect(0, 0, w, 34);
    ['#ff5f57', '#febc2e', '#28c840'].forEach(function (c, i) {
      sctx.fillStyle = c; sctx.beginPath(); sctx.arc(22 + i * 20, 17, 6, 0, Math.PI * 2); sctx.fill();
    });
    sctx.fillStyle = '#8a90b8'; sctx.font = '15px monospace'; sctx.fillText('portfolio.html', 92, 22);

    sctx.font = '19px monospace';
    var left = 62, top = 66, lh = 27, remaining = typed, cursorX = left, cursorY = top;
    for (var i = 0; i < CODE.length && remaining >= 0; i++) {
      var y = top + i * lh;
      sctx.fillStyle = C.dim; sctx.fillText(String(i + 1).padStart(2, ' '), 18, y);
      var x = left;
      for (var j = 0; j < CODE[i].length && remaining > 0; j++) {
        var text = CODE[i][j][0];
        var part = text.slice(0, remaining);
        sctx.fillStyle = CODE[i][j][1];
        sctx.fillText(part, x, y);
        x += sctx.measureText(part).width;
        remaining -= text.length;
      }
      cursorX = x; cursorY = y;
      remaining -= 1; // line break
    }
    // Blinking cursor
    if (Math.floor(Date.now() / 450) % 2 === 0) {
      sctx.fillStyle = '#22d3ee'; sctx.fillRect(cursorX + 2, cursorY - 17, 10, 21);
    }
    screenTex.needsUpdate = true;
  }

  /* ---------- Build the laptop ---------- */
  var laptop = new THREE.Group();
  var t0 = THEMES[currentTheme()];

  var bodyMat = new THREE.MeshStandardMaterial({ color: t0.body, metalness: 0.6, roughness: 0.35 });
  var keysMat = new THREE.MeshStandardMaterial({ color: t0.keys, metalness: 0.3, roughness: 0.7 });
  var frameMat = new THREE.MeshStandardMaterial({ color: t0.frame, metalness: 0.5, roughness: 0.4 });
  var glowMat = new THREE.MeshBasicMaterial({ color: C1, transparent: true, opacity: 0.9 });

  // Base
  var base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 2.4), bodyMat);
  laptop.add(base);
  // Keyboard area
  var keyboard = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.02, 1.15), keysMat);
  keyboard.position.set(0, 0.08, -0.38);
  laptop.add(keyboard);
  // Key caps (small grid)
  var keyGeo = new THREE.BoxGeometry(0.17, 0.03, 0.17);
  for (var r = 0; r < 5; r++) {
    for (var k = 0; k < 14; k++) {
      var key = new THREE.Mesh(keyGeo, bodyMat);
      key.position.set(-1.43 + k * 0.22, 0.1, -0.86 + r * 0.24);
      laptop.add(key);
    }
  }
  // Trackpad
  var pad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.62), keysMat);
  pad.position.set(0, 0.08, 0.68);
  laptop.add(pad);
  // Glow strip at the front
  var strip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 0.03), glowMat);
  strip.position.set(0, -0.02, 1.21);
  laptop.add(strip);

  // Screen (hinged at the back edge)
  var lid = new THREE.Group();
  lid.position.set(0, 0.07, -1.2);
  laptop.add(lid);
  var frame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.3, 0.1), frameMat);
  frame.position.set(0, 1.15, 0);
  lid.add(frame);
  var display = new THREE.Mesh(new THREE.PlaneGeometry(3.36, 2.1), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  display.position.set(0, 1.15, 0.052);
  lid.add(display);
  lid.rotation.x = -0.22; // tilted back slightly

  // Soft glow behind the laptop
  var haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 256;
  var hctx = haloCanvas.getContext('2d');
  var hg = hctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  hg.addColorStop(0, rgba(C1, 1)); hg.addColorStop(0.45, rgba(C1.clone().lerp(C2, 0.5), .45)); hg.addColorStop(1, rgba(C2, 0));
  hctx.fillStyle = hg; hctx.fillRect(0, 0, 256, 256);
  var halo = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(haloCanvas), transparent: true, opacity: 0.35, depthWrite: false })
  );
  halo.position.set(0, 1.1, -1.8);
  laptop.add(halo);

  laptop.rotation.set(0.32, -0.55, 0);
  var laptopHolder = new THREE.Group();
  laptopHolder.add(laptop);
  scene.add(laptopHolder);

  /* ---------- Floating shapes ---------- */
  var shapes = [];
  function addShape(geo, mat, pos, scale) {
    var m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.scale.setScalar(scale);
    m.userData = {
      base: m.position.clone(),
      speed: 0.4 + Math.random() * 0.6,
      offset: Math.random() * Math.PI * 2,
      spin: new THREE.Vector3(Math.random() * 0.6, Math.random() * 0.6, Math.random() * 0.3)
    };
    laptopHolder.add(m);
    shapes.push(m);
    return m;
  }
  var violetSolid = new THREE.MeshStandardMaterial({ color: C1, metalness: 0.4, roughness: 0.25, emissive: dim(C1), emissiveIntensity: 0.4 });
  var cyanSolid = new THREE.MeshStandardMaterial({ color: C2, metalness: 0.4, roughness: 0.25, emissive: dim(C2), emissiveIntensity: 0.4 });
  var pinkSolid = new THREE.MeshStandardMaterial({ color: C3, metalness: 0.3, roughness: 0.3, emissive: dim(C3), emissiveIntensity: 0.4 });
  var violetWire = new THREE.MeshBasicMaterial({ color: C1, wireframe: true, transparent: true, opacity: 0.55 });
  var cyanWire = new THREE.MeshBasicMaterial({ color: C2, wireframe: true, transparent: true, opacity: 0.5 });

  addShape(new THREE.IcosahedronGeometry(1, 1), violetWire, [-2.6, 2.4, -1], 0.75);
  addShape(new THREE.TorusGeometry(0.6, 0.2, 20, 48), cyanSolid, [2.7, 2.2, 0], 0.7);
  addShape(new THREE.OctahedronGeometry(0.6), pinkSolid, [2.9, -1.3, 0.8], 0.6);
  addShape(new THREE.BoxGeometry(0.7, 0.7, 0.7), violetSolid, [-2.9, -1.2, 0.6], 0.55);
  addShape(new THREE.SphereGeometry(0.35, 24, 24), cyanSolid, [-1.3, 3.1, 0.4], 0.6);
  addShape(new THREE.TorusKnotGeometry(0.45, 0.14, 80, 12), violetSolid, [1.2, 3.3, -1.2], 0.6);
  addShape(new THREE.IcosahedronGeometry(1, 0), cyanWire, [0.6, -2.2, 1], 0.45);

  /* ---------- Star particles ---------- */
  var count = isMobile ? 260 : 650;
  var positions = new Float32Array(count * 3);
  for (var p = 0; p < count; p++) {
    positions[p * 3] = (Math.random() - 0.5) * 30;
    positions[p * 3 + 1] = (Math.random() - 0.5) * 18;
    positions[p * 3 + 2] = (Math.random() - 0.5) * 14 - 3;
  }
  var pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  // Round, soft dot for each particle
  var dotCanvas = document.createElement('canvas');
  dotCanvas.width = dotCanvas.height = 64;
  var dctx = dotCanvas.getContext('2d');
  var grd = dctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  dctx.fillStyle = grd; dctx.fillRect(0, 0, 64, 64);

  var pMat = new THREE.PointsMaterial({
    size: isMobile ? 0.09 : 0.075, map: new THREE.CanvasTexture(dotCanvas),
    color: t0.particle, transparent: true, opacity: t0.pOpacity, depthWrite: false, blending: t0.blend
  });
  var particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  /* ---------- Theme switching ---------- */
  function applyTheme(name) {
    var t = THEMES[name];
    bodyMat.color.setHex(t.body);
    keysMat.color.setHex(t.keys);
    frameMat.color.setHex(t.frame);
    pMat.color.setHex(t.particle);
    pMat.opacity = t.pOpacity;
    pMat.blending = t.blend;
    pMat.needsUpdate = true;
    ambient.intensity = t.ambient;
    halo.material.opacity = name === 'light' ? 0.28 : 0.35;
    if (reduceMotion) render();
  }
  applyTheme(currentTheme());
  window.addEventListener('themechange', function (e) { applyTheme(e.detail); });

  /* ---------- Layout: laptop on the right (desktop) or below text (mobile) ---------- */
  function layout() {
    var w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    var visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    var visW = visH * camera.aspect;
    isMobile = w <= 900;

    // Place the laptop over the ".hero__visual" box, wherever the layout puts it
    var heroRect = hero.getBoundingClientRect();
    var box = visualBox.getBoundingClientRect();
    var cx = box.left - heroRect.left + box.width / 2;
    var cy = box.top - heroRect.top + box.height * (isMobile ? 0.36 : 0.45);
    var wx = (cx / w - 0.5) * visW;
    var wy = (0.5 - cy / h) * visH;
    var unitsPerPx = visH / h;

    if (isMobile) {
      laptopHolder.scale.setScalar(Math.min(0.75, (box.height * 0.8 * unitsPerPx) / 6.5));
    } else {
      laptopHolder.scale.setScalar(Math.min(1, (box.width * unitsPerPx) / 6.2));
    }
    laptopHolder.position.set(wx, wy, 0);
    if (reduceMotion) render();
  }
  window.addEventListener('resize', layout);
  window.addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  layout();

  /* ---------- Mouse interaction ---------- */
  var mouse = { x: 0, y: 0 }, smooth = { x: 0, y: 0 };
  window.addEventListener('mousemove', function (e) {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  /* ---------- Animation loop (pauses when hero is off-screen) ---------- */
  var clock = new THREE.Clock();
  var visible = true, running = false, lastType = 0, lastDrawnTyped = -1, lastBlink = -1;

  // "My 3D picture" mode (Admin Panel > Home page): the laptop is hidden, stars and shapes stay
  function render() {
    laptop.visible = !hero.classList.contains('hero--avatar');
    renderer.render(scene, camera);
  }

  function tick() {
    if (!visible || document.hidden) { running = false; return; }
    running = true;
    var t = clock.getElapsedTime();

    // Typing effect: a new character every ~45ms, restart after a pause
    if (t - lastType > 0.045) {
      lastType = t;
      typed += 1;
      if (typed > totalChars + 60) typed = 0;
    }
    var blink = Math.floor(Date.now() / 450) % 2;
    if (laptop.visible && (typed !== lastDrawnTyped || blink !== lastBlink)) { drawScreen(); lastDrawnTyped = typed; lastBlink = blink; }

    smooth.x += (mouse.x - smooth.x) * 0.05;
    smooth.y += (mouse.y - smooth.y) * 0.05;

    laptop.rotation.y = -0.55 + smooth.x * 0.35;
    laptop.rotation.x = 0.32 + smooth.y * 0.15;
    laptop.position.y = Math.sin(t * 0.8) * 0.12;

    shapes.forEach(function (m) {
      var d = m.userData;
      m.position.y = d.base.y + Math.sin(t * d.speed + d.offset) * 0.25;
      m.position.x = d.base.x + Math.cos(t * d.speed * 0.7 + d.offset) * 0.12 + smooth.x * 0.25;
      m.rotation.x += d.spin.x * 0.012;
      m.rotation.y += d.spin.y * 0.012;
      m.rotation.z += d.spin.z * 0.012;
    });

    particles.rotation.y = t * 0.015 + smooth.x * 0.08;
    particles.rotation.x = smooth.y * 0.05;

    camera.position.x = smooth.x * 0.4;
    camera.position.y = -smooth.y * 0.25;
    camera.lookAt(0, 0, 0);

    render();
    requestAnimationFrame(tick);
  }

  function start() { if (!running && visible && !document.hidden) { clock.getDelta(); requestAnimationFrame(tick); } }

  window.addEventListener('herovisual', function () { if (reduceMotion) render(); });
  if (reduceMotion) {
    // Still scene, no movement
    typed = totalChars;
    drawScreen();
    render();
  } else {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        start();
      }).observe(hero);
    }
    document.addEventListener('visibilitychange', start);
    start();
  }
    requestAnimationFrame(function () { canvas.classList.add('is-ready'); });
  }

  // Start the 3D scene only after the page has loaded and the browser is idle,
  // so the text and buttons appear first (faster page)
  function schedule() {
    var go = function () { try { boot(); } catch (e) { /* 3D is optional */ } };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 });
    else setTimeout(go, 300);
  }
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule);
})();
