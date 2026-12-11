/* =========================================================
   SITE LOGO (the round "MR / Ahmed / Build" emblem)
   - Drawn in code, so its colours follow the colour theme
   - Used as the icon in the browser tab
   - Admin Panel > Site settings > Logo: change the words,
     or use an uploaded picture instead
   ========================================================= */
(function (root) {
  'use strict';

  function rgb(h) {
    h = String(h || '').trim().replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16);
    return h.length !== 6 || isNaN(n) ? null : [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function hex(c) { return '#' + c.map(function (x) { return ('0' + Math.max(0, Math.min(255, Math.round(x))).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { var x = rgb(a) || [0, 0, 0], y = rgb(b) || [0, 0, 0]; return hex([0, 1, 2].map(function (i) { return x[i] + (y[i] - x[i]) * t; })); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // a word that is too long is squeezed so it stays inside the circle
  function fit(text, size, ratio, max) {
    var w = String(text).length * size * ratio;
    return w > max ? ' textLength="' + max + '" lengthAdjust="spacingAndGlyphs"' : '';
  }

  /* o = { p1, p2, bg, top, mid, bot } -> SVG text (512 x 512) */
  function svg(o) {
    o = o || {};
    var p1 = rgb(o.p1) ? o.p1 : '#d4af37', p2 = rgb(o.p2) ? o.p2 : '#f3d27a';
    var bg = rgb(o.bg) ? mix(o.bg, '#000000', 0.35) : '#050505';
    var top = o.top == null ? 'MR' : o.top, mid = o.mid == null ? 'Ahmed' : o.mid, bot = o.bot == null ? 'Build' : o.bot;
    var t1 = String(top).charAt(0), t2 = String(top).slice(1);
    var serif = "Georgia, 'Times New Roman', serif", sans = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">' +
      '<defs>' +
        '<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + mix(p2, '#ffffff', 0.35) + '"/><stop offset=".35" stop-color="' + p1 + '"/><stop offset=".65" stop-color="' + p2 + '"/><stop offset="1" stop-color="' + mix(p1, '#000000', 0.35) + '"/></linearGradient>' +
        '<linearGradient id="acc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix(p2, '#ffffff', 0.25) + '"/><stop offset=".55" stop-color="' + p1 + '"/><stop offset="1" stop-color="' + mix(p1, '#000000', 0.3) + '"/></linearGradient>' +
        '<linearGradient id="sil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#d4d7de"/><stop offset="1" stop-color="#8f939c"/></linearGradient>' +
        '<radialGradient id="shine" cx="50%" cy="30%" r="60%"><stop offset="0" stop-color="' + p1 + '" stop-opacity=".16"/><stop offset="1" stop-color="' + p1 + '" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<circle cx="256" cy="256" r="250" fill="' + bg + '"/>' +
      '<circle cx="256" cy="256" r="232" fill="url(#shine)"/>' +
      '<circle cx="256" cy="256" r="236" fill="none" stroke="url(#ring)" stroke-width="22"/>' +
      '<circle cx="256" cy="256" r="219" fill="none" stroke="' + p1 + '" stroke-opacity=".45" stroke-width="3"/>' +
      // MR (first letter silver, the rest in the theme colour)
      '<text x="256" y="262" text-anchor="middle" font-family="' + serif + '" font-size="196" font-weight="900" letter-spacing="-4"' + fit(top, 196, 0.78, 330) + '>' +
        '<tspan fill="url(#sil)">' + esc(t1) + '</tspan><tspan fill="url(#acc)">' + esc(t2) + '</tspan></text>' +
      // swoosh through MR
      '<path d="M104 276 C 190 232, 300 178, 420 170 C 330 186, 230 228, 104 276 Z" fill="url(#acc)"/>' +
      // Ahmed
      '<text x="256" y="378" text-anchor="middle" font-family="' + sans + '" font-size="104" font-weight="900" fill="url(#sil)"' + fit(mid, 104, 0.72, 370) + '>' + esc(mid) + '</text>' +
      // — Build —
      '<line x1="98" y1="428" x2="150" y2="428" stroke="' + p1 + '" stroke-width="7" stroke-linecap="round"/>' +
      '<line x1="362" y1="428" x2="414" y2="428" stroke="' + p1 + '" stroke-width="7" stroke-linecap="round"/>' +
      '<text x="256" y="452" text-anchor="middle" font-family="' + serif + '" font-size="78" font-weight="900" fill="url(#acc)"' + fit(bot, 78, 0.5, 196) + '>' + esc(bot) + '</text>' +
    '</svg>';
  }

  function dataURL(s) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }

  // the colours of the theme that is on the page now
  function themeColors() {
    var cs = getComputedStyle(document.documentElement);
    return { p1: cs.getPropertyValue('--p1').trim(), p2: cs.getPropertyValue('--p2').trim(), bg: cs.getPropertyValue('--d-bg').trim() };
  }

  // settings -> { src, themed }   (U turns a saved file path into a link)
  function source(st, U) {
    st = st || {}; U = U || function (v) { return v; };
    if (st.logoMode === 'image') return { src: U(st.logoImage || 'assets/img/logo-original.webp'), themed: false };
    var c = themeColors();
    return { src: dataURL(svg({ p1: c.p1, p2: c.p2, bg: c.bg, top: st.logoTop, mid: st.logoMiddle, bot: st.logoBottom })), themed: true };
  }

  // puts the logo in the browser tab
  var lastIcon = '';
  function setFavicon(st, U) {
    if (typeof document === 'undefined') return;
    var s = source(st, U);
    if (s.src === lastIcon) return;
    lastIcon = s.src;
    var links = document.querySelectorAll('link[rel~="icon"]');
    var link = links[0];
    for (var i = 1; i < links.length; i++) links[i].parentNode.removeChild(links[i]);
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    if (!s.themed) { link.removeAttribute('type'); link.href = s.src; return; }
    link.type = 'image/svg+xml'; link.href = s.src;
    // also as a picture (PNG), for browsers that do not show drawn (SVG) tab icons
    try {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = c.height = 128;
          c.getContext('2d').drawImage(img, 0, 0, 128, 128);
          if (lastIcon !== s.src) return;
          link.type = 'image/png'; link.href = c.toDataURL('image/png');
        } catch (e) {}
      };
      img.src = s.src;
    } catch (e) {}
  }

  root.SiteLogo = { svg: svg, dataURL: dataURL, source: source, setFavicon: setFavicon, themeColors: themeColors };
})(typeof window !== 'undefined' ? window : globalThis);
