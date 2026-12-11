/* =========================================================
   CONTACT: email, WhatsApp, social links and the contact form.
   Your details are set in the Admin Panel (Admin Panel > Contact & social).
   ========================================================= */
var CONTACT = { email: '', whatsapp: '', whatsappMessage: '', linkedin: '', instagram: '', facebook: '', youtube: '', tiktok: '', formEndpoint: '' };

(function () {
  'use strict';

  var toastEl = document.getElementById('toast');
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 3200);
  }

  var waNumber = '';
  function waLink(text) {
    return 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(text || CONTACT.whatsappMessage);
  }
  // +92 312 0156783 style, easier to read
  function prettyNumber(d) {
    if (/^92\d{10}$/.test(d)) return '+92 ' + d.slice(2, 5) + ' ' + d.slice(5);
    return '+' + d;
  }
  function openWhatsApp(text) {
    if (!waNumber) {
      toast('WhatsApp is coming soon. Please email me at ' + CONTACT.email);
      return false;
    }
    // A real link click is the most reliable way to open WhatsApp on every device
    var a = document.createElement('a');
    a.href = waLink(text);
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  }

  /* ---------- Email: let the visitor pick Gmail / Outlook / Yahoo / email app ----------
     A plain "mailto:" link only works when an email program is set up on the
     computer. Most people use Gmail or Outlook in the browser, so we offer those
     too, plus "copy the message" as a last resort that always works. */
  var mailModal = null, mailLastFocus = null;
  var ICONS = {
    gmail: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#4285f4" d="M2 6.5V18a1.5 1.5 0 0 0 1.5 1.5H6V10l-4-3.5z"/><path fill="#34a853" d="M18 19.5h2.5A1.5 1.5 0 0 0 22 18V6.5L18 10z"/><path fill="#fbbc04" d="M18 5.5V10l4-3.5V6a1.5 1.5 0 0 0-2.4-1.2z"/><path fill="#ea4335" d="M6 10V5.5l6 4.5 6-4.5V10l-6 4.5z"/><path fill="#c5221f" d="M2 6v.5L6 10V5.5L4.4 4.3A1.5 1.5 0 0 0 2 5.5z"/></svg>',
    outlook: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="8" y="4" width="14" height="16" rx="2" fill="#28a8ea"/><rect x="2" y="7" width="11" height="11" rx="2" fill="#0a64c8"/><ellipse cx="7.5" cy="12.5" rx="2.6" ry="3.1" fill="none" stroke="#fff" stroke-width="1.6"/></svg>',
    yahoo: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#6001d2"/><path fill="#fff" d="M6 8h2.6l1.9 4.4L12.4 8H15l-3.9 8.4H8.5l1-2.1z"/><circle cx="16.6" cy="15.6" r="1.2" fill="#fff"/><path fill="#fff" d="M16 7h2l-.7 6.4h-1z"/></svg>',
    app: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>'
  };
  function mailOptions(subject, body) {
    var to = encodeURIComponent(CONTACT.email), su = encodeURIComponent(subject || ''), bo = encodeURIComponent(body || '');
    var list = [
      { id: 'gmail', label: 'Gmail', sub: 'Opens in your browser', href: 'https://mail.google.com/mail/?view=cm&fs=1&to=' + to + '&su=' + su + '&body=' + bo },
      { id: 'outlook', label: 'Outlook / Hotmail', sub: 'Opens in your browser', href: 'https://outlook.live.com/mail/0/deeplink/compose?to=' + to + '&subject=' + su + '&body=' + bo },
      { id: 'yahoo', label: 'Yahoo Mail', sub: 'Opens in your browser', href: 'https://compose.mail.yahoo.com/?to=' + to + '&subject=' + su + '&body=' + bo },
      { id: 'app', label: 'Email app', sub: 'Mail app on this phone or computer', href: 'mailto:' + CONTACT.email + '?subject=' + su + '&body=' + bo }
    ];
    // On phones the email app (Gmail app, Apple Mail…) is usually the easiest
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) list.unshift(list.pop());
    return list;
  }
  function copyText(text, done) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text); done(); });
    } else { legacyCopy(text); done(); }
  }
  function legacyCopy(text) {
    var t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t);
  }
  function closeMailPicker() {
    if (!mailModal || mailModal.hidden) return;
    mailModal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    setTimeout(function () { mailModal.hidden = true; }, 250);
    if (mailLastFocus && mailLastFocus.focus) mailLastFocus.focus();
  }
  // opts: { subject, body, onPick(label) }
  function openMailPicker(opts) {
    opts = opts || {};
    if (!CONTACT.email) { toast('Email is not set up yet. Please use WhatsApp.'); return; }
    if (!mailModal) {
      mailModal = document.createElement('div');
      mailModal.className = 'mailpick';
      mailModal.setAttribute('role', 'dialog');
      mailModal.setAttribute('aria-modal', 'true');
      mailModal.setAttribute('aria-labelledby', 'mailpickTitle');
      mailModal.hidden = true;
      mailModal.innerHTML =
        '<div class="mailpick__backdrop" data-mclose></div>' +
        '<div class="mailpick__box">' +
          '<button type="button" class="mailpick__close" data-mclose aria-label="Close">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
          '<h3 class="mailpick__title" id="mailpickTitle">Send your message by email</h3>' +
          '<p class="mailpick__sub">Choose the email you use. Your message is already written, just press <strong>Send</strong> there.</p>' +
          '<div class="mailpick__list"></div>' +
          '<div class="mailpick__to"><span>Or write to</span> <strong class="mailpick__addr"></strong></div>' +
        '</div>';
      document.body.appendChild(mailModal);
      mailModal.addEventListener('click', function (e) { if (e.target.closest('[data-mclose]')) closeMailPicker(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMailPicker(); });
    }
    var list = mailModal.querySelector('.mailpick__list');
    list.innerHTML = '';
    mailOptions(opts.subject, opts.body).forEach(function (o) {
      var a = document.createElement('a');
      a.className = 'mailpick__opt mailpick__opt--' + o.id;
      a.href = o.href;
      if (o.id !== 'app') { a.target = '_blank'; a.rel = 'noopener'; }
      a.innerHTML = '<span class="mailpick__ic">' + ICONS[o.id] + '</span><span class="mailpick__txt"><b></b><small></small></span>' +
        '<svg class="mailpick__arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';
      a.querySelector('b').textContent = o.label;
      a.querySelector('small').textContent = o.sub;
      a.addEventListener('click', function () {
        if (opts.onPick) opts.onPick(o.label);
        setTimeout(closeMailPicker, 150);
      });
      list.appendChild(a);
    });
    // Copy: always works, even with no email account in this browser
    var c = document.createElement('button');
    c.type = 'button';
    c.className = 'mailpick__opt mailpick__opt--copy';
    c.innerHTML = '<span class="mailpick__ic">' + ICONS.copy + '</span><span class="mailpick__txt"><b>Copy message</b><small>Paste it into any email</small></span>';
    c.addEventListener('click', function () {
      var text = opts.body ? ('To: ' + CONTACT.email + '\nSubject: ' + (opts.subject || '') + '\n\n' + opts.body) : CONTACT.email;
      copyText(text, function () {
        c.querySelector('b').textContent = 'Copied!';
        c.querySelector('small').textContent = 'Now paste it in an email to ' + CONTACT.email;
        c.classList.add('is-done');
        if (opts.onCopy) opts.onCopy();
      });
    });
    list.appendChild(c);
    mailModal.querySelector('.mailpick__addr').textContent = CONTACT.email;
    mailLastFocus = document.activeElement;
    mailModal.hidden = false;
    document.body.classList.add('modal-open');
    void mailModal.offsetWidth;
    mailModal.classList.add('is-open');
    var first = list.querySelector('.mailpick__opt'); if (first) first.focus();
  }
  window.openMailPicker = openMailPicker;

  /* ---------- Fill in details from the settings (re-run whenever the Admin Panel content changes) ---------- */
  function applyContact(c) {
    CONTACT = c || CONTACT;
    waNumber = String(CONTACT.whatsapp || '').replace(/\D/g, '');
    document.querySelectorAll('[data-contact="email"]').forEach(function (a) {
      // allow a clean line break after "@" on small screens
      var parts = String(CONTACT.email || '').split('@');
      a.textContent = parts[0] + (parts.length > 1 ? '@' : '');
      if (parts.length > 1) { a.appendChild(document.createElement('wbr')); a.appendChild(document.createTextNode(parts.slice(1).join('@'))); }
      a.setAttribute('href', 'mailto:' + CONTACT.email);
      var card = a.closest('.ccard'); if (card) card.hidden = !CONTACT.email;
    });
    document.querySelectorAll('[data-contact="whatsapp-label"]').forEach(function (el) {
      el.textContent = waNumber ? prettyNumber(waNumber) : 'Chat with me directly';
    });
    document.querySelectorAll('[data-social]').forEach(function (a) {
      var url = CONTACT[a.getAttribute('data-social')];
      if (url) {
        a.setAttribute('href', url);
        a.setAttribute('target', '_blank');
        a.classList.remove('is-soon');
        a.removeAttribute('title');
      } else {
        a.setAttribute('href', '#');
        a.classList.add('is-soon');
        a.setAttribute('title', 'Coming soon');
        a.removeAttribute('target');
      }
    });
  }
  document.addEventListener('click', function (e) {
    var m = e.target.closest('[data-contact="email"]');
    if (m && CONTACT.email && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      openMailPicker({ subject: 'Project enquiry', body: '' });
      return;
    }
    var a = e.target.closest('[data-social].is-soon');
    if (a) { e.preventDefault(); toast(a.getAttribute('aria-label') + ' link coming soon.'); }
  });
  if (window.onSiteContent) window.onSiteContent(function (c) { applyContact(c.contact); });

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Copy email ---------- */
  var copyBtn = document.getElementById('copyEmail');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      function done() {
        copyBtn.textContent = 'Copied!';
        copyBtn.classList.add('is-done');
        setTimeout(function () { copyBtn.textContent = 'Copy'; copyBtn.classList.remove('is-done'); }, 1800);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(CONTACT.email).then(done, function () { fallbackCopy(); done(); });
      } else { fallbackCopy(); done(); }
    });
  }
  function fallbackCopy() {
    var t = document.createElement('textarea');
    t.value = CONTACT.email; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t);
  }

  /* ---------- WhatsApp buttons ---------- */
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-whatsapp]')) { e.preventDefault(); openWhatsApp(); }
  });

  // Floating button + small chat window
  var fab = document.getElementById('waFab');
  var chat = document.getElementById('waChat');
  var closeBtn = document.getElementById('waClose');
  function setChat(open) {
    chat.hidden = !open;
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    fab.classList.toggle('is-open', open);
  }
  fab.addEventListener('click', function () { setChat(chat.hidden); });
  closeBtn.addEventListener('click', function () { setChat(false); fab.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !chat.hidden) setChat(false); });

  // Show floating buttons after the visitor scrolls a little
  var toTop = document.getElementById('toTop');
  var widget = document.getElementById('waWidget');
  function onScroll() {
    var y = window.scrollY;
    toTop.classList.toggle('is-show', y > 700);
    widget.classList.toggle('is-show', y > 300);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Contact form ---------- */
  var form = document.getElementById('contactForm');
  if (!form) return;
  var note = document.getElementById('cfNote');
  var submitBtn = document.getElementById('cfSubmit');
  var service = document.getElementById('cfService');
  var nameEl = document.getElementById('cfName');
  var emailEl = document.getElementById('cfEmail');
  var msgEl = document.getElementById('cfMessage');
  var budgetEl = document.getElementById('cfBudget');
  var trap = form.querySelector('.cform__trap');

  // A service chosen elsewhere on the page ("Get a quote", "Share your review")
  function preselect(name) {
    if (!name) return;
    for (var i = 0; i < service.options.length; i++) {
      if (service.options[i].text === name) { service.selectedIndex = i; clearError(service); return; }
    }
  }
  window.addEventListener('serviceselect', function (e) { preselect(e.detail); });
  preselect(window.__selectedService);

  function fieldOf(el) { return el.closest('.field'); }
  function setError(el, msg) {
    var f = fieldOf(el);
    f.classList.add('has-error');
    f.querySelector('.field__error').textContent = msg;
    el.setAttribute('aria-invalid', 'true');
  }
  function clearError(el) {
    var f = fieldOf(el); if (!f) return;
    f.classList.remove('has-error');
    var err = f.querySelector('.field__error'); if (err) err.textContent = '';
    el.removeAttribute('aria-invalid');
  }

  function validate() {
    var ok = true, first = null;
    var name = nameEl, email = emailEl, msg = msgEl;
    [name, email, service, msg].forEach(clearError);
    if (name.value.trim().length < 2) { setError(name, 'Please enter your name.'); ok = false; first = first || name; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { setError(email, 'Please enter a valid email address.'); ok = false; first = first || email; }
    if (!service.value) { setError(service, 'Please choose a service.'); ok = false; first = first || service; }
    if (msg.value.trim().length < 10) { setError(msg, 'Please write a little more (at least 10 characters).'); ok = false; first = first || msg; }
    if (first) first.focus();
    return ok;
  }
  ['input', 'change'].forEach(function (ev) {
    form.addEventListener(ev, function (e) {
      if (fieldOf(e.target) && fieldOf(e.target).classList.contains('has-error')) clearError(e.target);
    });
  });

  function messageText() {
    return 'Name: ' + nameEl.value.trim() + '\n' +
           'Email: ' + emailEl.value.trim() + '\n' +
           'Service: ' + service.value + '\n' +
           'Budget: ' + (budgetEl.value || 'Not sure yet') + '\n\n' +
           msgEl.value.trim();
  }
  function showNote(text, type) {
    note.textContent = text;
    note.className = 'cform__note is-' + type;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (trap.value) return; // spam bot
    if (!validate()) { showNote('Please check the highlighted fields.', 'error'); return; }

    // 1) Form service set up: send directly
    if (CONTACT.formEndpoint) {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      showNote('Sending…', 'info');
      fetch(CONTACT.formEndpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      }).then(function (r) {
        if (!r.ok) throw new Error('failed');
        form.reset();
        showNote('Thank you! Your message has been sent. I\'ll get back to you soon.', 'success');
      }).catch(function () {
        showNote('Sorry, the message could not be sent directly. Please send it by email instead.', 'error');
        openMailPicker({ subject: 'New project enquiry: ' + service.value + ' (from ' + nameEl.value.trim() + ')', body: messageText() });
      }).then(function () {
        submitBtn.disabled = false;
        submitBtn.classList.remove('is-loading');
      });
      return;
    }

    // 2) No form service: let the visitor pick Gmail / Outlook / Yahoo / email app
    var subject = 'New project enquiry: ' + service.value + ' (from ' + nameEl.value.trim() + ')';
    openMailPicker({
      subject: subject,
      body: messageText(),
      onPick: function (label) {
        showNote(label + ' opened with your message ready. Just press Send there. (No window? Allow pop-ups, or use "Copy message".)', 'success');
      },
      onCopy: function () {
        showNote('Message copied. Paste it into an email to ' + CONTACT.email + ' and press Send.', 'success');
      }
    });
    showNote('Choose your email (Gmail, Outlook…) in the window to send your message.', 'info');
  });

  document.getElementById('cfWhatsapp').addEventListener('click', function () {
    if (!validate()) { showNote('Please check the highlighted fields.', 'error'); return; }
    if (openWhatsApp(messageText())) showNote('WhatsApp opened with your message ready to send.', 'success');
  });
})();
