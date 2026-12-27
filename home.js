/* ==========================================================================
   汐上云端 · 首页交互
   - 顶栏滚动态
   - 滚动显现
   - 作品集横向滑动（按钮 / 圆点 / 键盘 / 指针拖拽）
   - 导航当前区块高亮
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 顶栏滚动态 ---------- */
  var header = $('#siteHeader');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', (window.scrollY || 0) > 12);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 滚动显现 ---------- */
  var revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if (!('IntersectionObserver' in window) || reduce) {
      revealEls.forEach(function (el) { el.classList.add('in'); });
    } else {
      var revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          revealIO.unobserve(entry.target);
        });
      }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach(function (el) { revealIO.observe(el); });
    }
  }

  /* ---------- 作品集横向滑动 ---------- */
  var carousel = $('#worksCarousel');
  if (carousel) {
    var viewport = $('#worksViewport');
    var track = $('#worksTrack');
    var slides = $$('.hh-work', track);
    var prevBtn = $('#worksPrev');
    var nextBtn = $('#worksNext');
    var dots = $$('#worksDots button', carousel);
    var nowEl = $('#worksNow');
    var count = slides.length;
    var index = 0;

    var pad2 = function (n) { return (n < 9 ? '0' : '') + (n + 1); };
    var offset = function (dragPx) {
      var base = -index * viewport.clientWidth + (dragPx || 0);
      return 'translate3d(' + base + 'px, 0, 0)';
    };

    function go(i, instant) {
      if (!count) return;
      index = ((i % count) + count) % count;
      if (instant || reduce) track.style.transition = 'none';
      track.style.transform = offset(0);
      if (instant || reduce) {
        // 强制回流后恢复过渡
        void track.offsetWidth;
        track.style.transition = '';
      }
      slides.forEach(function (s, k) {
        var on = k === index;
        s.classList.toggle('is-current', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        if ('inert' in s) s.inert = !on;
      });
      dots.forEach(function (d, k) {
        var on = k === index;
        d.classList.toggle('is-active', on);
        d.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (nowEl) nowEl.textContent = pad2(index);
      carousel.setAttribute('data-index', String(index));
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { go(index - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1); });
    dots.forEach(function (d, k) {
      d.addEventListener('click', function () { go(k); });
    });

    viewport.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(count - 1); }
    });

    // 指针拖拽 / 触摸滑动
    var dragging = false;
    var axis = '';
    var startX = 0, startY = 0, dx = 0;
    var suppressClick = false;

    viewport.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; axis = ''; dx = 0;
      startX = e.clientX; startY = e.clientY;
    });

    viewport.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var mx = e.clientX - startX;
      var my = e.clientY - startY;
      if (!axis) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        axis = Math.abs(mx) > Math.abs(my) * 1.1 ? 'x' : 'y';
        if (axis === 'x') {
          carousel.classList.add('is-dragging');
          viewport.classList.add('is-dragging');
          track.style.transition = 'none';
          // 触摸本身就有隐式捕获（事件会沿原目标冒泡到 viewport），只给鼠标/笔显式捕获
          if (e.pointerType !== 'touch' && viewport.setPointerCapture) {
            try { viewport.setPointerCapture(e.pointerId); } catch (err) {}
          }
        }
      }
      if (axis !== 'x') return;
      // 首个卡片向右拖 / 末个卡片向左拖时加一点阻力
      var atEdge = (index === 0 && mx > 0) || (index === count - 1 && mx < 0);
      dx = atEdge ? mx * 0.32 : mx;
      track.style.transform = offset(dx);
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      var moved = axis === 'x' && Math.abs(dx) > 8;
      carousel.classList.remove('is-dragging');
      viewport.classList.remove('is-dragging');
      track.style.transition = '';
      if (axis === 'x') {
        var threshold = Math.max(44, viewport.clientWidth * 0.13);
        if (dx <= -threshold) go(index + 1);
        else if (dx >= threshold) go(index - 1);
        else go(index);
      }
      if (moved) {
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 60);
      }
      axis = ''; dx = 0;
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // 阻止图片被浏览器原生拖拽，保证拖拽滑动顺畅
    viewport.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // 拖拽结束后不触发卡片内链接
    viewport.addEventListener('click', function (e) {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); suppressClick = false; }
    }, true);

    window.addEventListener('resize', function () { track.style.transform = offset(0); });

    go(0, true);
  }

  /* ---------- 导航当前区块高亮 ---------- */
  var navEls = $$('[data-nav]');
  var sectionIds = ['home', 'products', 'recommend', 'about'];
  var sections = sectionIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);

  function setActive(id) {
    navEls.forEach(function (el) {
      el.classList.toggle('is-active', el.getAttribute('data-nav') === id);
    });
  }
  if (sections.length && 'IntersectionObserver' in window) {
    var visible = {};
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
      });
      var best = 'home', bestScore = -1;
      sectionIds.forEach(function (id) {
        var score = visible[id] || 0;
        if (score > bestScore + 0.001) { best = id; bestScore = score; }
      });
      setActive(best);
    }, { threshold: [0, 0.18, 0.36, 0.55, 0.75], rootMargin: '-18% 0px -38% 0px' });
    sections.forEach(function (s) { navIO.observe(s); });
  } else {
    setActive('home');
  }

  // 点击页内导航时即时高亮
  $$('a[data-nav][href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () {
      setActive(a.getAttribute('data-nav'));
    });
  });
  $$('a.hh-scroll, .hh-footer a[href="#products"]').forEach(function (a) {
    a.addEventListener('click', function () { setActive('products'); });
  });
})();
