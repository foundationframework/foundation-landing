/* @ottili/foundation-landing · search island (14.1, LND-CHR-07: at most 25 KiB gzip).
   ARIA 1.2 combobox with listbox over a first-party static index. Queries never leave the browser and are never stored. */
var index = null, results = [], active = -1, pal, input, list, live, lang;
var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss'); };
var GROUPS = ['pages', 'docs', 'models', 'changelog'];

function t(key) { return (pal && pal.getAttribute('data-' + key)) || ''; }

function score(e, terms) {
  var title = norm(e.t), desc = norm(e.d), keys = norm(e.k);
  var s = 0;
  for (var i = 0; i < terms.length; i++) {
    var q = terms[i], hit = 0;
    if (title === q) hit = 120; else if (title.indexOf(q) === 0) hit = 90; else if (title.indexOf(' ' + q) > -1) hit = 70; else if (title.indexOf(q) > -1) hit = 55;
    else if (desc.indexOf(q) > -1) hit = 30; else if (keys.indexOf(q) > -1) hit = 18;
    if (!hit) return 0;
    s += hit;
  }
  return s;
}

function render(q) {
  var terms = norm(q).split(/\s+/).filter(Boolean);
  list.textContent = '';
  results = [];
  if (!terms.length) {
    /* suggestions: the first entries of each group */
    var sug = index.filter(function (e) { return e.g === 'pages'; }).slice(0, 8);
    sug.forEach(function (e) { results.push(e); });
    draw([{ g: 'pages', items: sug }]);
    return;
  }
  var scored = index.map(function (e) { return { e: e, s: score(e, terms) }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 24);
  var groups = GROUPS.map(function (g) { return { g: g, items: scored.filter(function (x) { return x.e.g === g; }).map(function (x) { return x.e; }) }; }).filter(function (g) { return g.items.length; });
  groups.forEach(function (g) { g.items.forEach(function (e) { results.push(e); }); });
  if (!results.length) {
    var p = document.createElement('p'); p.className = 'pal-empty'; p.textContent = (pal.getAttribute('data-empty') || '').replace('{q}', q.trim());
    list.appendChild(p); live.textContent = p.textContent; active = -1; input.removeAttribute('aria-activedescendant'); return;
  }
  draw(groups);
}

function draw(groups) {
  var n = 0;
  groups.forEach(function (g) {
    var wrap = document.createElement('div'); wrap.className = 'pal-g'; wrap.setAttribute('role', 'group');
    var h = document.createElement('p'); h.className = 'gh'; h.id = 'pal-g-' + g.g; h.textContent = pal.getAttribute('data-g-' + g.g) || g.g; wrap.appendChild(h); wrap.setAttribute('aria-labelledby', h.id);
    g.items.forEach(function (e) {
      var o = document.createElement('a'); o.className = 'pal-o'; o.setAttribute('role', 'option'); o.id = 'pal-o-' + n; o.href = e.u; o.setAttribute('aria-selected', 'false'); o.dataset.i = String(n);
      var box = document.createElement('span'); var a = document.createElement('span'); a.className = 'pt'; a.textContent = e.t; var b = document.createElement('span'); b.className = 'pd'; b.textContent = e.d; box.appendChild(a); box.appendChild(b); o.appendChild(box);
      wrap.appendChild(o); n++;
    });
    list.appendChild(wrap);
  });
  setActive(results.length ? 0 : -1);
  live.textContent = (pal.getAttribute(results.length === 1 ? 'data-count-one' : 'data-count-other') || '').replace('#', String(results.length));
}

function setActive(i) {
  var opts = list.querySelectorAll('[role="option"]');
  opts.forEach(function (o) { o.setAttribute('aria-selected', 'false'); });
  active = i;
  if (i < 0 || !opts[i]) { input.removeAttribute('aria-activedescendant'); return; }
  opts[i].setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', opts[i].id);
  if (opts[i].scrollIntoView) opts[i].scrollIntoView({ block: 'nearest' });
}

export function init(dialog) {
  pal = dialog; input = pal.querySelector('#pal-q'); list = pal.querySelector('#pal-list'); live = pal.querySelector('#pal-live'); lang = document.documentElement.lang;
  list.setAttribute('aria-busy', 'true');
  fetch('/search/' + lang + '.json', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (data) {
    index = data; list.removeAttribute('aria-busy'); render(input.value);
  }).catch(function () { list.textContent = ''; });
  input.addEventListener('input', function () { if (index) render(input.value); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (results.length) setActive((active + 1) % results.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (results.length) setActive((active - 1 + results.length) % results.length); }
    else if (e.key === 'Enter') { var o = list.querySelectorAll('[role="option"]')[active]; if (o) { e.preventDefault(); location.href = o.href; } }
  });
  list.addEventListener('mousemove', function (e) { var o = e.target.closest && e.target.closest('[role="option"]'); if (o) setActive(Number(o.dataset.i)); });
  /* a query in the URL (search page) opens with that text */
  var q = new URLSearchParams(location.search).get('q'); if (q && !input.value) { input.value = q; }
}
