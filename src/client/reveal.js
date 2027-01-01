/* @ottili/foundation-landing · reveal island (11.3: at most 1 KiB gzip).
   Content is visible without scripts. Browsers with view timelines animate everything in CSS and this island only paints the card spotlight.
   Other browsers get the same rise through a class on scroll; if anything fails nothing stays hidden. Not used under reduced motion. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = root.dataset.motion === 'reduce' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce) return;
  var SPOT = '.card,.door,.plan,.entry,.lcard,.cap';
  document.addEventListener('pointermove', function (e) {
    var t = e.target; var c = t && t.closest ? t.closest(SPOT) : null;
    if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty('--mx', Math.round(e.clientX - r.left) + 'px');
    c.style.setProperty('--my', Math.round(e.clientY - r.top) + 'px');
  }, { passive: true });
  if (!('IntersectionObserver' in window) || (window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'))) return;
  var GROUPS = '.entries>*,.lcards>*,.cards3>*,.stepgrid>li,.caps>.cap,.plans>.plan,.stmts>li,.proofstrip>li,.intgrid>li,.rows>li,.doors>*,.fsplit>*';
  Array.prototype.forEach.call(document.querySelectorAll(GROUPS), function (el) {
    el.classList.add('rev');
    var i = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.setProperty('--i', Math.min(i, 6));
  });
  var items = document.querySelectorAll('.rev');
  root.dataset.reveal = 'on';
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
  Array.prototype.forEach.call(items, function (el) { var r = el.getBoundingClientRect(); if (r.top < window.innerHeight * 0.95) el.classList.add('is-in'); else io.observe(el); });
})();
