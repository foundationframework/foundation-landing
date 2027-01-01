/* @ottili/foundation-landing · form island (23, LND-FRM-09: at most 10 KiB gzip).
   Progressive enhancement: the forms post and redirect without JavaScript. Here: a form token, client checks that mirror the server rules,
   an error summary that receives focus, entered values kept (WCAG 3.3.7), and an inline success state. */
(function () {
  'use strict';
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function msg(form, key) { return form.getAttribute('data-m-' + key) || ''; }
  function fieldErrors(form) {
    var errs = [];
    Array.prototype.forEach.call(form.querySelectorAll('[data-field]'), function (el) {
      var v = (el.value || '').trim(), req = el.getAttribute('aria-required') === 'true', box = el.closest('.field'), out = box.querySelector('.err-msg');
      var m = '';
      if (req && !v) m = msg(form, 'required'); else if (v && el.type === 'email' && !EMAIL.test(v)) m = msg(form, 'email');
      box.classList.toggle('err', !!m); el.setAttribute('aria-invalid', m ? 'true' : 'false');
      out.hidden = !m; out.textContent = m;
      if (m) errs.push({ id: el.id, label: box.querySelector('label').firstChild.textContent.trim(), m: m });
    });
    return errs;
  }
  function summary(form, errs) {
    var box = form.querySelector('[data-error-summary]'), ul = box.querySelector('ul');
    ul.textContent = '';
    errs.forEach(function (e) { var li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + e.id; a.textContent = e.label + ': ' + e.m; li.appendChild(a); ul.appendChild(li); });
    box.hidden = !errs.length; if (errs.length) box.focus();
  }
  function init(form) {
    var id = form.getAttribute('data-form'), btn = form.querySelector('button[type="submit"]'), ft = form.querySelector('[data-ft]');
    /* the token is time-boxed and signed by the server; it replaces cookies for cross-site-post protection (23.4) */
    fetch('/api/forms/' + id + '/token', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.token) ft.value = j.token; }).catch(function () { /* the form still works without a token */ });
    form.addEventListener('submit', function (e) {
      var errs = fieldErrors(form); summary(form, errs);
      if (errs.length) { e.preventDefault(); return; }
      if (!window.fetch || !window.FormData) return;
      e.preventDefault();
      btn.setAttribute('aria-busy', 'true'); btn.textContent = btn.getAttribute('data-busy'); btn.disabled = true;
      var body = new FormData(form), key = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now());
      fetch(form.action, { method: 'POST', body: body, credentials: 'omit', headers: { Accept: 'application/json', 'Idempotency-Key': key } })
        .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
        .then(function (res) {
          btn.removeAttribute('aria-busy'); btn.disabled = false; btn.textContent = btn.getAttribute('data-label');
          var st = form.querySelector('[data-form-status]');
          if (res.s === 201 || res.s === 202) {
            var tpl = form.getAttribute(res.j.next === 'confirm_email' ? 'data-m-confirm' : 'data-m-success');
            st.textContent = (tpl || '').replace('{receipt}', res.j.receipt_id);
            Array.prototype.forEach.call(form.querySelectorAll('.field, .check, .help, .row'), function (n) { n.hidden = true; });
            st.setAttribute('tabindex', '-1'); st.focus();
          } else if (res.s === 422 && res.j.fields) {
            var errs2 = [];
            Object.keys(res.j.fields).forEach(function (name) { var el = form.querySelector('[name="' + name + '"]'); if (!el) return; var box = el.closest('.field'); box.classList.add('err'); var o = box.querySelector('.err-msg'); o.hidden = false; o.textContent = msg(form, res.j.fields[name] === 'form.error.email' ? 'email' : 'required'); errs2.push({ id: el.id, label: box.querySelector('label').firstChild.textContent.trim(), m: o.textContent }); });
            summary(form, errs2);
          } else {
            var a = form.querySelector('[data-error-summary]'); a.hidden = false; a.querySelector('ul').innerHTML = ''; var p = document.createElement('li'); p.textContent = msg(form, res.s === 429 ? 'rate' : 'service'); a.querySelector('ul').appendChild(p); a.focus();
          }
        })
        .catch(function () {
          btn.removeAttribute('aria-busy'); btn.disabled = false; btn.textContent = btn.getAttribute('data-label');
          var a = form.querySelector('[data-error-summary]'); a.hidden = false; a.querySelector('ul').textContent = ''; var p = document.createElement('li'); p.textContent = msg(form, 'service'); a.querySelector('ul').appendChild(p); a.focus();
        });
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('form[data-form]'), init);
})();
