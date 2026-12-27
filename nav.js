/* ==========================================================================
   汐上云端 · 全站导航（首页 / 产品页共用）
   - 产品信息下拉：悬停展开、点击切换、Esc / 点外部关闭
   - 移动端抽屉菜单
   ========================================================================== */
(function () {
  'use strict';

  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- 产品信息下拉 ---------- */
  var drops = $$('.has-dd');
  drops.forEach(function (wrap) {
    var btn = wrap.querySelector('[aria-controls]');
    var panel = btn ? document.getElementById(btn.getAttribute('aria-controls')) : null;
    if (!btn || !panel) return;
    var closeTimer = 0;
    var hoverOpen = false;
    var pinned = false;

    function setOpen(open) {
      wrap.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (!open) pinned = false;
    }

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (wrap.classList.contains('is-open') && (pinned || !hoverOpen)) {
        pinned = false;
        setOpen(false);
      } else {
        pinned = true;
        setOpen(true);
      }
    });

    if (finePointer.matches) {
      wrap.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(closeTimer);
        hoverOpen = true;
        setOpen(true);
      });
      wrap.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'mouse') return;
        hoverOpen = false;
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function () { if (!pinned) setOpen(false); }, 140);
      });
    }

    wrap.addEventListener('focusout', function (e) {
      if (!wrap.contains(e.relatedTarget)) {
        pinned = false;
        hoverOpen = false;
        setOpen(false);
      }
    });

    $$('a', panel).forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
  });

  document.addEventListener('click', function (e) {
    drops.forEach(function (wrap) {
      if (!wrap.classList.contains('is-open')) return;
      if (wrap.contains(e.target)) return;
      wrap.classList.remove('is-open');
      var btn = wrap.querySelector('[aria-controls]');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------- 移动端菜单 ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var mobileMenu = document.getElementById('mobileMenu');

  function setMenu(open) {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
  }

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', mobileMenu).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024) setMenu(false);
    });
  }

  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    drops.forEach(function (wrap) {
      var wasOpen = wrap.classList.contains('is-open');
      wrap.classList.remove('is-open');
      var btn = wrap.querySelector('[aria-controls]');
      if (btn) {
        btn.setAttribute('aria-expanded', 'false');
        if (wasOpen) btn.focus();
      }
    });
    if (menuBtn && menuBtn.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuBtn.focus();
    }
  });
})();
