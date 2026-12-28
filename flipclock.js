/* ==========================================================================
   汐上云端 · 汐上屏保产品页交互（flipclock.html）
   - 首屏外观切换（墨黑 / 纸白 / 巨幕 / 玻璃）
   - 细节页的显示开关演示
   - 「试一试」：用 URL 参数驱动真实 FlipClock 预览
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 首屏外观切换 ---------- */
  var stageShot = $('#fcHeroShot');
  var stageName = $('#fcHeroName');
  var stageBtns = $$('.fc-monitor__toggle button');
  var heroEl = $('.fc-hero');
  var swapTimer = 0;

  stageBtns.forEach(function (btn) {
    var pre = new Image();
    pre.src = btn.dataset.shot || '';
  });

  stageBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.classList.contains('is-active')) return;
      stageBtns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (stageName && btn.dataset.name) stageName.textContent = btn.dataset.name;
      if (heroEl && btn.dataset.scene) heroEl.setAttribute('data-scene', btn.dataset.scene);
      if (!stageShot) return;
      var src = btn.dataset.shot || '';
      var alt = '汐上屏保：' + (btn.dataset.name || '');
      clearTimeout(swapTimer);
      if (reduce) {
        stageShot.src = src;
        stageShot.alt = alt;
        return;
      }
      stageShot.classList.remove('is-active');
      swapTimer = setTimeout(function () {
        stageShot.src = src;
        stageShot.alt = alt;
        stageShot.classList.add('is-active');
      }, 170);
    });
  });

  /* ---------- 显示开关演示 ---------- */
  $$('.fc-set__row').forEach(function (row) {
    row.addEventListener('click', function () {
      var on = !row.classList.contains('is-on');
      row.classList.toggle('is-on', on);
      row.setAttribute('aria-pressed', String(on));
    });
  });

  /* ---------- 试一试：驱动真实预览 ---------- */
  var frame = $('#fcFrame');
  if (frame) {
    var state = { theme: 'midnight', font: 'classic', effect: 'solid', wallpaper: 'none' };
    var secInput = $('#fcSeconds');
    var fmtInput = $('#fcFormat');
    var frameTimer = 0;

    var buildSrc = function () {
      var p = new URLSearchParams();
      p.set('ui', '0');
      p.set('hint', '0');
      p.set('date', '1');
      p.set('art', 'none');
      p.set('theme', state.theme);
      p.set('font', state.font);
      p.set('effect', state.effect);
      p.set('wallpaper', state.wallpaper);
      p.set('seconds', secInput && secInput.checked ? '1' : '0');
      p.set('format', fmtInput && fmtInput.checked ? '24' : '12');
      return 'downloads/FlipClock.html?' + p.toString();
    };

    var refreshFrame = function (immediate) {
      clearTimeout(frameTimer);
      var apply = function () { frame.src = buildSrc(); };
      if (immediate) apply();
      else frameTimer = setTimeout(apply, 60);
    };

    $$('.fc-seg').forEach(function (seg) {
      var param = seg.dataset.param;
      seg.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-value]');
        if (!btn) return;
        $$('button[data-value]', seg).forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        if (param && Object.prototype.hasOwnProperty.call(state, param)) {
          state[param] = btn.dataset.value;
          refreshFrame(false);
        }
      });
    });

    if (secInput) secInput.addEventListener('change', function () { refreshFrame(false); });
    if (fmtInput) fmtInput.addEventListener('change', function () { refreshFrame(false); });

    // 以 iframe 现有的初始地址为准同步状态，避免页面一加载就把它再刷一遍
    var initialSrc = frame.getAttribute('src') || '';
    if (initialSrc) {
      var qp = new URLSearchParams(initialSrc.split('?')[1] || '');
      ['theme', 'font', 'effect', 'wallpaper'].forEach(function (k) {
        if (qp.get(k)) state[k] = qp.get(k);
      });
      if (secInput && qp.has('seconds')) secInput.checked = qp.get('seconds') === '1';
      if (fmtInput && qp.has('format')) fmtInput.checked = qp.get('format') !== '12';
      $$('.fc-seg').forEach(function (seg) {
        var param = seg.dataset.param;
        if (!Object.prototype.hasOwnProperty.call(state, param)) return;
        $$('button[data-value]', seg).forEach(function (b) {
          var on = b.dataset.value === state[param];
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      });
    } else {
      refreshFrame(true);
    }
  }
})();
