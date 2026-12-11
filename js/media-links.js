/* =========================================================
   MEDIA LINKS
   Understands links pasted in the Admin Panel:
   YouTube, YouTube Shorts, Instagram reels/posts, TikTok,
   Vimeo, Facebook videos, Google Drive videos, direct .mp4
   links, video files on the website, and normal web links.
   Gives back: how to play it on the website (embed), a
   picture to show (YouTube), and a button text.
   ========================================================= */
(function (root) {
  'use strict';

  // "youtube.com/..." or "www.site.com" -> "https://..."
  function norm(u) {
    u = String(u == null ? '' : u).trim();
    if (!u) return '';
    if (/^(https?:|data:|blob:|\/|#|mailto:|tel:)/i.test(u) || /^(assets|uploads)\//i.test(u)) return u;
    if (/^(www\.|[a-z0-9-]+(\.[a-z0-9-]+)+(\/|\?|$))/i.test(u)) return 'https://' + u;
    return u;
  }

  function host(u) { var m = String(u).match(/^https?:\/\/([^/?#]+)/i); return m ? m[1].toLowerCase().replace(/^www\.|^m\./, '') : ''; }

  function siteName(u) {
    var h = host(u);
    var known = { 'behance.net': 'Behance', 'dribbble.com': 'Dribbble', 'github.com': 'GitHub', 'instagram.com': 'Instagram',
      'youtube.com': 'YouTube', 'youtu.be': 'YouTube', 'tiktok.com': 'TikTok', 'vimeo.com': 'Vimeo', 'facebook.com': 'Facebook',
      'fb.watch': 'Facebook', 'linkedin.com': 'LinkedIn', 'drive.google.com': 'Google Drive', 'onedrive.live.com': 'OneDrive', '1drv.ms': 'OneDrive', 'sharepoint.com': 'SharePoint', 'canva.com': 'Canva', 'figma.com': 'Figma',
      'x.com': 'X', 'twitter.com': 'X', 'pinterest.com': 'Pinterest', 'netlify.app': '', 'github.io': '' };
    for (var k in known) if (h === k || h.slice(-(k.length + 1)) === '.' + k) return known[k];
    return '';
  }

  // Live picture of a website (free WordPress "mShots" service, no account needed).
  // The first time a link is used it takes a few seconds to make the picture.
  var NO_SHOT = /^(LinkedIn|Facebook|Instagram|X|TikTok|Pinterest|Google Drive|OneDrive|SharePoint|YouTube)$/;
  function shotUrl(u) { return 'https://s.wordpress.com/mshots/v1/' + encodeURIComponent(u) + '?w=1280&h=800'; }

  function parse(raw) {
    var u = norm(raw), m;
    var r = { url: u, type: '', embed: '', thumb: '', vertical: false, name: '', label: '', short: '' };
    if (!u) return r;

    // a video file (on the website or a direct .mp4 link)
    if (/^(assets|uploads)\//i.test(u) || /\.(mp4|webm|ogv|ogg|mov|m4v)(\?|#|$)/i.test(u)) {
      r.type = 'file'; r.label = 'Watch video'; r.short = 'Watch'; return r;
    }
    if (!/^https?:\/\//i.test(u)) { r.type = 'invalid'; return r; }

    if ((m = u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/i))) {
      r.type = 'youtube'; r.name = 'YouTube'; r.vertical = /\/shorts\//i.test(u);
      r.embed = 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0&playsinline=1';
      r.thumb = 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg';
    } else if ((m = u.match(/vimeo\.com\/(?:.*\/)?(\d{5,})/i))) {
      r.type = 'vimeo'; r.name = 'Vimeo';
      r.embed = 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1';
    } else if ((m = u.match(/instagram\.com\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/i))) {
      r.type = 'instagram'; r.name = 'Instagram'; r.vertical = true;
      r.embed = 'https://www.instagram.com/' + (m[1] === 'p' ? 'p' : 'reel') + '/' + m[2] + '/embed/';
    } else if ((m = u.match(/tiktok\.com\/(?:@[\w.-]+\/video|v|embed(?:\/v2)?)\/(\d+)/i))) {
      r.type = 'tiktok'; r.name = 'TikTok'; r.vertical = true;
      r.embed = 'https://www.tiktok.com/embed/v2/' + m[1];
    } else if (/(facebook\.com\/(?:.+\/videos\/|watch\/?\?v=|reel\/|share\/v\/|share\/r\/)|fb\.watch\/)/i.test(u)) {
      r.type = 'facebook'; r.name = 'Facebook'; r.vertical = /\/reel\/|\/share\/r\//i.test(u);
      r.embed = 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(u) + '&show_text=false&autoplay=true';
    } else if ((m = u.match(/docs\.google\.com\/(spreadsheets|document|presentation)\/d\/(?:e\/)?([\w-]{10,})/i))) {
      // Google Sheets / Docs / Slides: shown inside the website (the file must be shared as "Anyone with the link")
      r.type = 'gdoc'; r.name = m[1] === 'spreadsheets' ? 'Google Sheets' : m[1] === 'document' ? 'Google Docs' : 'Google Slides';
      r.embed = /\/d\/e\//.test(u) ? u.replace(/\/(pubhtml|pub|edit|view)[^/]*$/i, '/pubhtml?widget=true&headers=false')
        : 'https://docs.google.com/' + m[1] + '/d/' + m[2] + '/preview';
    } else if ((m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/i))) {
      r.type = 'drive'; r.name = 'Google Drive';
      r.embed = 'https://drive.google.com/file/d/' + m[1] + '/preview';
    } else {
      r.type = 'link'; r.name = siteName(u);
    }

    if (r.type === 'gdoc') {
      r.label = r.name === 'Google Sheets' ? 'Open spreadsheet' : 'Open ' + r.name;
      r.short = r.name;
    } else if (r.type === 'link' && /excel|onedrive|sharepoint|\.xlsx?(\?|#|$)/i.test(u + ' ' + r.name)) {
      r.label = 'Open spreadsheet'; r.short = r.name || 'Spreadsheet';
    } else if (r.type === 'link') {
      r.label = r.name ? 'View on ' + r.name : 'Visit live site';
      r.short = r.name || 'Live Site';
      if (!NO_SHOT.test(r.name)) r.shot = shotUrl(u);
    } else {
      r.label = (r.type === 'youtube' ? 'Watch on ' : 'View on ') + r.name;
      r.short = r.name;
    }
    return r;
  }

  // Text shown in the Admin Panel under a pasted link
  function describe(raw, ctx) {
    var p = parse(raw);
    if (!p.url) return '';
    if (p.type === 'invalid') return '⚠ This does not look like a link. Copy the full link from the address bar (it starts with https://).';
    if (p.type === 'file') return '✓ Video file: it plays on your website.';
    if (p.type === 'gdoc') return '✓ ' + p.name + ' detected: it opens inside your website. Make sure the file is shared as "Anyone with the link can view".';
    if (p.shot && ctx === 'live') return '✓ Website link. Its live picture is shown on your website automatically (no picture upload needed), and the button opens it in a new tab.';
    if (p.type === 'link' && /spreadsheet/i.test(p.label) && ctx === 'live') return '✓ Excel / OneDrive link: the button opens it in a new tab. Upload a picture of the sheet, or use a Google Sheets link to show the sheet itself on your website.';
    if (p.embed) return '✓ ' + p.name + (p.vertical ? ' (vertical video)' : '') + ' detected: it plays on your website, with a button to open the original.';
    return '✓ Link to ' + (p.name || 'a website') + '. It opens in a new tab (this kind of link cannot play inside your website).';
  }

  /* ---------- What a project shows from its Live link ----------
     sheet: a Google Sheet/Doc shown live inside the website
     site:  a live picture of the website */
  function live(p) {
    p = p || {};
    var d = parse(p.demo), v = parse(p.video);
    if (d.type === 'gdoc') return { kind: 'sheet', embed: d.embed, url: d.url, name: d.name };
    if (v.type === 'gdoc') return { kind: 'sheet', embed: v.embed, url: v.url, name: v.name };
    if (d.shot) return { kind: 'site', shot: d.shot, url: d.url };
    return { kind: '' };
  }
  // The picture of a project. U turns a saved file path into a link; def is the default picture.
  function cover(p, U, def) {
    p = p || {}; U = U || function (x) { return x; };
    var own = p.image ? U(p.image) : '';
    var fb = own || parse(p.video).thumb || def || '';
    var L = live(p);
    if (p.useOwnImage && own) L = { kind: '' };
    return { img: L.kind === 'site' ? L.shot : fb, fb: fb, shot: L.kind === 'site', live: L };
  }
  function attr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  // <img> for a cover; a live website picture falls back to the normal picture if it cannot be made
  function coverImg(c, alt, extra) {
    return '<img src="' + attr(c.img) + '" alt="' + attr(alt || '') + '"' + (c.shot ? ' data-shot="1" data-fallback="' + attr(c.fb) + '"' : '') + (extra ? ' ' + extra : '') + '>';
  }
  // a small, not clickable live view of a Google Sheet (used on cards)
  function sheetThumb(c) {
    return c.live.kind === 'sheet' ? '<span class="sheet-thumb" aria-hidden="true"><iframe src="' + attr(c.live.embed) + '" title="" tabindex="-1" loading="lazy"></iframe></span>' : '';
  }

  // The website-picture service needs a few seconds the first time: try again until it is ready
  function useFallback(im) {
    im.removeAttribute('data-shot');
    var f = im.getAttribute('data-fallback');
    if (f && im.getAttribute('src') !== f) im.src = f;
    else if (!f) im.hidden = true;
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('load', function (e) {
      var im = e.target;
      if (!im || im.tagName !== 'IMG' || !im.hasAttribute('data-shot')) return;
      if (im.naturalWidth >= 1000) { im.removeAttribute('data-shot'); im.classList.add('is-live-shot'); return; }
      var n = +(im.getAttribute('data-try') || 0) + 1;
      if (n > 10) { useFallback(im); return; }
      im.setAttribute('data-try', n);
      setTimeout(function () { im.src = im.src.replace(/&r=\d+$/, '') + '&r=' + n; }, 3000);
    }, true);
    document.addEventListener('error', function (e) {
      var im = e.target;
      if (im && im.tagName === 'IMG' && im.hasAttribute('data-shot')) useFallback(im);
    }, true);
  }

  root.MediaLink = { parse: parse, norm: norm, describe: describe, live: live, cover: cover, coverImg: coverImg, sheetThumb: sheetThumb };
})(typeof window !== 'undefined' ? window : globalThis);
