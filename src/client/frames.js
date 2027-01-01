/* @ottili/foundation-landing · demo step-through island (22.4, 14: at most 1 KiB gzip budget for the frame mode).
   Static by default: every step is visible without scripts. Enhanced: one step at a time, no autoplay. */
(function () {
  'use strict';
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo]'), function (box) {
    var steps = box.querySelectorAll('.demo-step'), ctl = box.querySelector('.demo-ctl'), btn = box.querySelector('[data-demo-next]'), cnt = box.querySelector('[data-demo-count]');
    if (!steps.length || !btn) return;
    var n = 1;
    function paint() {
      Array.prototype.forEach.call(steps, function (s, i) { if (i < n) s.removeAttribute('data-hidden'); else s.setAttribute('data-hidden', ''); });
      cnt.textContent = n + ' / ' + steps.length; btn.hidden = n >= steps.length;
    }
    box.setAttribute('data-enhanced', ''); ctl.hidden = false; paint();
    btn.addEventListener('click', function () { if (n < steps.length) { n++; paint(); steps[n - 1].scrollIntoView({ block: 'nearest' }); } });
  });
})();
