/* Tavnit Gevurah Academy — site behaviour (no dependencies) */
(function () {
  'use strict';
  var WA = '2349016295461';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var now = new Date();
  var today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var longDate = function (iso) { var p = iso.split('-'); return +p[2] + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; };

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('[data-menu]'), nav = $('#site-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { menuBtn.click(); menuBtn.focus(); }
    });
  }

  /* ---------- Cohorts: the next two upcoming cohorts are open for registration ----------
     To change how many cohorts are open at once, change OPEN_COUNT. Cohorts roll forward
     automatically: when a cohort's registration closes it disappears and the next one opens. */
  var OPEN_COUNT = 2;
  $$('.cohort-grid').forEach(function (grid) {
    var live = [];
    $$('[data-cohort-card]', grid).forEach(function (card) {
      if (today > card.getAttribute('data-closes')) { card.hidden = true; return; }
      card.hidden = false; live.push(card);
    });
    live.forEach(function (card, i) {
      var active = i < OPEN_COUNT;
      var badge = $('[data-badge]', card), btn = $('[data-cohort-btn]', card), note = $('[data-note]', card);
      var status = $('[data-reg-status]', card), msg = $('[data-msg]', card);
      card.classList.toggle('is-open', active);
      card.classList.toggle('is-inactive', !active);
      card.classList.toggle('is-next', i === 0);
      if (badge) badge.textContent = active ? 'Registration open' : 'Not open yet';
      if (status) status.textContent = active ? 'Open now' : 'Not open yet';
      if (btn) {
        btn.classList.toggle('btn-muted', !active);
        btn.onclick = active ? null : function (e) {
          e.preventDefault();
          $$('[data-msg]').forEach(function (m) { m.hidden = true; });
          if (msg) { msg.hidden = false; }
        };
      }
      if (note) {
        note.textContent = active
          ? (note.getAttribute('data-note-active') || 'Classes start ' + longDate(card.getAttribute('data-start')) + '.')
          : 'Registration for this cohort is not open yet.';
      }
    });
  });

  /* ---------- Application form ---------- */
  var form = $('#apply-form');
  if (form) {
    var params = new URLSearchParams(location.search);
    var cls = $('#cls'), coh = $('#cohort'), ok = $('#ok'), sub = $('#sub'), hint = $('#cls-skills');

    var opts = $$('option[data-closes]', coh);
    var liveOpts = opts.filter(function (o) { return today <= o.getAttribute('data-closes'); });
    opts.forEach(function (o) {
      if (!o.getAttribute('data-label')) o.setAttribute('data-label', o.textContent.replace(' (not open yet)', ''));
      var i = liveOpts.indexOf(o), open = i > -1 && i < OPEN_COUNT;
      o.hidden = i === -1; o.disabled = !open;
      o.textContent = open ? o.getAttribute('data-label') : o.getAttribute('data-label') + ' (not open yet)';
    });
    var pc = params.get('c'), pk = params.get('cohort');
    if (pc) $$('option', cls).forEach(function (o) { if (o.getAttribute('data-s') === pc) cls.value = o.value; });
    if (pk) $$('option', coh).forEach(function (o) {
      if (o.getAttribute('data-id') !== pk) return;
      if (!o.disabled) { coh.value = o.value; }
      else { var nm = $('#cohort-msg'); if (nm) nm.hidden = false; }
    });

    var sum = function () {
      var c = $('[data-sum="cohort"]'), k = $('[data-sum="classroom"]');
      if (c) c.textContent = coh.value || 'Not selected';
      if (k) k.textContent = cls.value || 'Not selected';
      if (hint) {
        var o = cls.options[cls.selectedIndex];
        hint.textContent = cls.value && o ? 'Skills: ' + o.text.split(': ').slice(1).join(': ') : 'Open the list to see all four classrooms and the skills in each.';
      }
    };
    cls.addEventListener('change', sum); coh.addEventListener('change', sum); sum();

    ok.addEventListener('change', function () { sub.disabled = ok.value !== 'Yes'; });
    sub.disabled = ok.value !== 'Yes';

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (ok.value !== 'Yes') return;
      if (!form.reportValidity()) return;
      var data = new FormData(form), obj = {};
      data.forEach(function (v, k) { obj[k] = v; });
      try { sessionStorage.setItem('tga_app', JSON.stringify(obj)); localStorage.setItem('tga_app', JSON.stringify(obj)); } catch (x) {}
      sub.disabled = true; sub.textContent = 'Submitting...';
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data).toString() })
        .then(function (r) { if (!r.ok) throw new Error(r.status); location.href = '/payment/'; })
        .catch(function () {
          sub.disabled = false; sub.textContent = 'Submit Application';
          alert('Could not submit. Check your internet and try again, or chat the admission team on WhatsApp.');
        });
    });
  }

  /* ---------- Payment pages: pre-filled WhatsApp messages ---------- */
  var app = {};
  try { app = JSON.parse(sessionStorage.getItem('tga_app') || localStorage.getItem('tga_app') || '{}'); } catch (x) {}
  var hasApp = !!app.full_name;
  var details = function () {
    return 'Cohort: ' + (app.cohort || '') + '\nClassroom: ' + (app.classroom || '') + '\nFull name: ' + (app.full_name || '') +
      '\nWhatsApp: ' + (app.whatsapp || '') + '\nEmail: ' + (app.email || 'none') + '\nGender: ' + (app.gender || '') +
      '\nCountry: ' + (app.country || '') + '\nLevel: ' + (app.level || '');
  };
  var setWa = function (id, text) { var el = document.getElementById(id); if (el) el.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); };
  if (hasApp) {
    setWa('pay', 'Hello, Tavnit Gevurah Academy. I need the details to proceed with my payment for the academy. Below are my details:\n' + details());
    setWa('inst', 'Hello, Tavnit Gevurah Academy. I would like to pay in installments.\n' + details());
    setWa('proof', 'Hello, Tavnit Gevurah Academy. Below are my details:\n' + details() + '\nI have made my payment. Screenshot attached.');
    var s = $('[data-app-summary]');
    if (s) s.textContent = 'Application for ' + app.full_name + ': ' + (app.classroom || '') + (app.cohort ? ', ' + app.cohort : '') + '.';
  }
})();
