/* @ottili/foundation-landing · chrome island (14, LND-CHR-07: at most 18 KiB gzip).
   Enhances server-rendered markup: header state, mega menus, popovers, mobile dialog, display settings, tabs, copy buttons.
   Nothing here is required to read or navigate the page. All storage access is wrapped in try and catch (29.1). */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var KEY = 'ol.display';
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* storage blocked: the settings still apply for this page */ } }
  var mq = function (q) { return window.matchMedia && matchMedia(q).matches; };

  /* ---------- display settings (theme, contrast, motion) ---------- */
  function apply(o) {
    var t = o.theme || 'auto';
    
    root.dataset.theme = t === 'auto' ? (mq('(prefers-color-scheme:dark)') ? 'dark' : 'brand') : t;
    if (o.contrast === 'more' || mq('(prefers-contrast:more)')) root.dataset.contrast = 'more'; else delete root.dataset.contrast;
    if (o.motion === 'reduce' || mq('(prefers-reduced-motion:reduce)')) root.dataset.motion = 'reduce'; else delete root.dataset.motion;
    sync(o);
  }
  function sync(o) {
    $$('input[data-display]').forEach(function (i) { i.checked = (o[i.dataset.display] || 'auto') === i.value; });
  }
  d.addEventListener('change', function (e) {
    var i = e.target;
    if (i.matches && i.matches('input[data-display]')) { var o = read(); o[i.dataset.display] = i.value; write(o); apply(o); }
    if (i.matches && i.matches('[data-tax-toggle] input')) { var box = i.closest('[data-planbox]'); if (box) box.setAttribute('data-tax', i.value); }
  });
  sync(read());

  /* ---------- header: hairline after 8 px, glass fill over light sections (L-09) ---------- */
  var hz = $('[data-header-zone]');
  /* between the header and the first section (breadcrumbs): judge by the first opaque surface under the point */
  function surfaceIsDark(x, y) {
    var els = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [];
    for (var i = 0; i < els.length; i++) {
      if (hz && hz.contains(els[i])) continue;
      var m = getComputedStyle(els[i]).backgroundColor.match(/^(rgba?|color)\(([^)]+)\)/);
      if (!m) continue;
      var p = m[2].replace('srgb', '').split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      if (m[1] === 'color') p = [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1];
      if ((p.length < 4 ? 1 : p[3]) > 0.5) return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2] < 128;
    }
    return true;
  }
  function underTone() {
    if (!hz) return;
    var y = hz.getBoundingClientRect().top + 70;
    var secs = $$('main .sec, .ft');
    var cur = null;
    for (var k = 0; k < secs.length; k++) { var r = secs[k].getBoundingClientRect(); if (r.top <= y && r.bottom > y) { cur = secs[k]; break; } }
    var tone = cur ? cur.getAttribute('data-tone') : 'inverse';
    var dark = root.dataset.theme === 'dark' || tone === 'inverse' || (cur && cur.classList.contains('band-accent') && root.dataset.theme === 'brand');
    if (!cur && root.dataset.theme !== 'dark') dark = surfaceIsDark(window.innerWidth / 2, y);
    hz.setAttribute('data-under', dark ? 'dark' : 'light');
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (hz) { hz.setAttribute('data-scrolled', window.scrollY > 8 ? 'true' : 'false'); underTone(); }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- sliding highlight in the alran pill: the capsule follows the pointer and the focus ---------- */
  (function () {
    if (root.dataset.brand !== 'alran') return;
    var nav = $('.hz .nav'), list = nav && nav.querySelector('.nav-list');
    if (!nav || !list) return;
    var hl = nav.querySelector('.nav-hl');
    if (!hl) { hl = d.createElement('span'); hl.className = 'nav-hl'; hl.setAttribute('aria-hidden', 'true'); nav.insertBefore(hl, nav.firstChild); }
    list.setAttribute('data-hl', '');
    var placed = false;
    function place(el) {
      if (!el) { hl.removeAttribute('data-on'); placed = false; return; }
      var n = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
      if (!placed) hl.style.transition = 'none';
      hl.style.setProperty('--x', (r.left - n.left) + 'px');
      hl.style.setProperty('--w', r.width + 'px');
      if (!placed) { void hl.offsetWidth; hl.style.transition = ''; placed = true; }
      hl.setAttribute('data-on', '');
    }
    function rest() { place(list.querySelector('.ni[aria-expanded="true"]') || list.querySelector('.ni[aria-current="page"]')); }
    list.addEventListener('pointerover', function (e) { var t = e.target.closest ? e.target.closest('.ni') : null; if (t && e.pointerType !== 'touch') place(t); });
    list.addEventListener('focusin', function (e) { var t = e.target.closest ? e.target.closest('.ni') : null; if (t) place(t); });
    list.addEventListener('pointerleave', rest);
    list.addEventListener('focusout', function () { setTimeout(function () { if (!list.contains(d.activeElement)) rest(); }, 0); });
    new MutationObserver(function () { if (!list.matches(':hover')) rest(); }).observe(list, { attributes: true, subtree: true, attributeFilter: ['aria-expanded'] });
    window.addEventListener('resize', rest);
    rest();
  })();

  /* ---------- popovers (More, language, display) ---------- */
  var openPop = null;
  function closePop(restore) {
    if (!openPop) return;
    var b = $('[data-pop="' + openPop.id + '"]');
    openPop.hidden = true; if (b) { b.setAttribute('aria-expanded', 'false'); if (restore) b.focus(); }
    openPop = null;
  }
  d.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-pop]') : null;
    if (t) {
      var pop = d.getElementById(t.getAttribute('data-pop'));
      if (openPop === pop) { closePop(false); return; }
      closeMega(false); closePop(false);
      pop.hidden = false; t.setAttribute('aria-expanded', 'true'); openPop = pop;
      return;
    }
    if (openPop && !e.target.closest('.pop')) closePop(false);
    if (openMega && !e.target.closest('.mega-p') && !e.target.closest('[data-mega]')) closeMega(false);
  });

  /* ---------- mega menu: disclosure navigation (APG). Triggers are links to hub pages and become buttons when enhanced. ---------- */
  var openMega = null, intent = 0;
  function closeMega(restore) {
    if (!openMega) return;
    var id = openMega.getAttribute('data-mega-panel');
    var tr = $('[data-mega="' + id + '"]');
    openMega.removeAttribute('data-open');
    if (tr) { tr.setAttribute('aria-expanded', 'false'); if (restore) tr.focus(); }
    openMega = null;
  }
  function showMega(id) {
    var p = $('[data-mega-panel="' + id + '"]'), tr = $('[data-mega="' + id + '"]');
    if (!p || openMega === p) return;
    closeMega(false); closePop(false);
    p.setAttribute('data-open', 'true'); tr.setAttribute('aria-expanded', 'true'); openMega = p;
  }
  $$('[data-mega]').forEach(function (tr) {
    var id = tr.getAttribute('data-mega');
    tr.setAttribute('role', 'button'); tr.setAttribute('aria-haspopup', 'true');
    tr.addEventListener('click', function (e) { e.preventDefault(); if (openMega && openMega.getAttribute('data-mega-panel') === id) closeMega(false); else showMega(id); });
    tr.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); tr.click(); } });
    /* hover with 120 ms intent for pointers; never the only way in */
    tr.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; clearTimeout(intent); intent = setTimeout(function () { showMega(id); }, 120); });
    tr.addEventListener('pointerleave', function () { clearTimeout(intent); });
  });
  if (hz) hz.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { clearTimeout(intent); intent = setTimeout(function () { closeMega(false); }, 220); } });
  if (hz) hz.addEventListener('pointerenter', function () { clearTimeout(intent); });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (openMega) closeMega(true); else if (openPop) closePop(true); var m = $('.fam-menu:not([hidden])'); if (m) toggleFam(false); }
  });
  d.addEventListener('focusin', function (e) {
    if (openMega && !e.target.closest('.mega-p') && !e.target.closest('[data-mega]')) closeMega(false);
  });

  /* ---------- family menu below md ---------- */
  var famBtn = $('[data-fam-toggle]'), famMenu = $('#fam-menu');
  function toggleFam(open) { if (!famBtn) return; famBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); famMenu.hidden = !open; }
  if (famBtn) famBtn.addEventListener('click', function () { toggleFam(famMenu.hidden); });

  /* ---------- mobile dialog: native dialog, focus trap and scroll lock come from showModal() ---------- */
  var sheet = $('#sheet');
  $$('[data-sheet-open]').forEach(function (b) { b.addEventListener('click', function () { closeMega(false); if (sheet && sheet.showModal) { sheet.showModal(); root.style.overflow = 'hidden'; } }); });
  $$('[data-sheet-close]').forEach(function (b) { b.addEventListener('click', function () { sheet.close(); }); });
  if (sheet) {
    sheet.addEventListener('close', function () { root.style.overflow = ''; var o = $('[data-sheet-open]'); if (o) o.focus(); });
    sheet.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && sheet.contains(a)) sheet.close(); });
    $$('.acc > button', sheet).forEach(function (b) {
      b.addEventListener('click', function () { var p = d.getElementById(b.getAttribute('aria-controls')); var o = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', o ? 'false' : 'true'); p.hidden = o; });
    });
  }
  window.matchMedia && matchMedia('(min-width:1024px)').addEventListener('change', function (e) { if (e.matches && sheet && sheet.open) sheet.close(); });

  /* ---------- search: trigger is a link to /search without scripts; "/" and Ctrl K or Cmd K open the dialog ---------- */
  var pal = $('#pal'), searchMod = null;
  function openSearch() {
    if (!pal || !pal.showModal) return false;
    if (!pal.open) pal.showModal();
    var q = $('#pal-q'); if (q) q.focus();
    if (!searchMod) { searchMod = import('./search.js').then(function (m) { m.init(pal); return m; }).catch(function () { var l = $('#pal-list'); if (l) l.innerHTML = ''; }); }
    return true;
  }
  $$('[data-search-open]').forEach(function (a) { a.addEventListener('click', function (e) { if (openSearch()) e.preventDefault(); }); });
  d.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    var typing = /INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable);
    if (((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) { if (openSearch()) e.preventDefault(); }
  });
  if (pal) pal.addEventListener('click', function (e) { if (e.target === pal) pal.close(); });
  if (d.body.getAttribute('data-template') === 'T33') openSearch();

  /* ---------- confirmation page: show the reference from the URL (letters, digits, dash) ---------- */
  var rl = $('[data-receipt-line]');
  if (rl) { var rv = new URLSearchParams(location.search).get('r'); if (rv && /^[A-Za-z0-9_-]{4,64}$/.test(rv)) { $('[data-receipt]', rl).textContent = rv; rl.hidden = false; } }

  /* ---------- tabs (plans): links to panels without scripts; roving tabindex when enhanced (APG tablist) ---------- */
  $$('[data-tabs]').forEach(function (box) {
    var tabs = $$('[role="tab"]', box), panels = $$('[role="tabpanel"]', box);
    function select(tab, focus) {
      tabs.forEach(function (t, i) { var on = t === tab; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; if (on) { panels[i].removeAttribute('data-inactive'); } else panels[i].setAttribute('data-inactive', ''); });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function (e) { e.preventDefault(); select(t, false); });
      t.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(t), n = tabs.length;
        if (e.key === 'ArrowRight') { e.preventDefault(); select(tabs[(i + 1) % n], true); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); select(tabs[(i + n - 1) % n], true); }
        else if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
        else if (e.key === 'End') { e.preventDefault(); select(tabs[n - 1], true); }
      });
    });
  });

  /* ---------- copy buttons (feedback in text, 11.3 rule 8) ---------- */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var el = $(b.getAttribute('data-copy')); if (!el || !navigator.clipboard) return;
      navigator.clipboard.writeText(el.textContent).then(function () { var t = b.textContent; b.textContent = b.getAttribute('data-copied'); setTimeout(function () { b.textContent = t; }, 1600); });
    });
  });

  /* ---------- announcement dismissal, remembered per announcement id ---------- */
  var ann = $('[data-announcement]');
  if (ann) {
    var k = 'ol.ann.' + ann.getAttribute('data-announcement');
    try { if (localStorage.getItem(k)) ann.hidden = true; } catch (e) { /* storage blocked */ }
    var x = $('[data-ann-close]', ann);
    if (x) x.addEventListener('click', function () { ann.hidden = true; try { localStorage.setItem(k, '1'); } catch (e) { /* ignore */ } });
  }

  /* ---------- locale suggestion is the only thing stored about language (28.6): not shown unless the site renders it ---------- */
  var sug = $('[data-locale-suggest]');
  if (sug) {
    var seen = false;
    try { seen = !!localStorage.getItem('ol.locale'); } catch (e) { /* ignore */ }
    var lang = (navigator.language || '').slice(0, 2);
    sug.hidden = seen || lang !== sug.getAttribute('data-suggest');
    var c = $('[data-locale-dismiss]', sug); if (c) c.addEventListener('click', function () { sug.hidden = true; try { localStorage.setItem('ol.locale', '1'); } catch (e) { /* ignore */ } });
  }
  d.addEventListener('visibilitychange', onScroll);
  if (window.matchMedia) { var a = matchMedia('(prefers-color-scheme:dark)'); if (a.addEventListener) a.addEventListener('change', function () { apply(read()); }); }
})();
