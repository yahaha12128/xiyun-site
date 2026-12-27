/* ==========================================================================
   汐上云端 · 官网交互
   Vanilla JS · no dependencies · respects prefers-reduced-motion
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = reduceQuery.matches;
  const isTouch = window.matchMedia('(hover: none)').matches;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  if (reduce) root.classList.add('reduce-motion');

  /* ----------------------------------------------------------------------
     Toast + clipboard
     ---------------------------------------------------------------------- */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* fall through to legacy copy */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  /* ----------------------------------------------------------------------
     Header, scroll progress, back to top
     ---------------------------------------------------------------------- */
  const header = $('#siteHeader');
  const scrollBar = $('#scrollBar');
  const toTop = $('#toTop');

  /* Deck state — filled in by the deck module further below.
     Declared here because updateScrollUI() (used on first paint and on flow scrolling) reads them. */
  let deckOn = false;
  let pageIndex = 0;
  let deckPages = [];
  let deckGoTo = () => {};

  function updateScrollUI() {
    const y = window.scrollY || window.pageYOffset || 0;
    const max = Math.max(0, root.scrollHeight - window.innerHeight);
    const progress = deckOn
      ? (deckPages.length > 1 ? pageIndex / (deckPages.length - 1) : 0)
      : (max > 0 ? clamp(y / max, 0, 1) : 0);
    if (header) header.classList.toggle('is-scrolled', deckOn ? pageIndex > 0 : y > 20);
    if (scrollBar) scrollBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    if (toTop) toTop.classList.toggle('is-visible', !deckOn && y > window.innerHeight * 0.85);
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  if (toTop) {
    toTop.addEventListener('click', () => {
      if (deckOn) deckGoTo(0);
      else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ----------------------------------------------------------------------
     Live clock chip
     ---------------------------------------------------------------------- */
  const liveClock = $('#liveClock');
  const liveDate = $('#liveDate');
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function tickClock() {
    if (!liveClock || !liveDate) return;
    const d = new Date();
    liveClock.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    liveDate.textContent = `${WEEKDAYS[d.getDay()]} · ${d.getMonth() + 1}月${d.getDate()}日`;
  }
  tickClock();
  setInterval(tickClock, 15000);

  /* ----------------------------------------------------------------------
     Hero theme toggle
     ---------------------------------------------------------------------- */
  const heroShotA = $('#heroShotA');
  const heroShotB = $('#heroShotB');
  const themeButtons = $$('.theme-toggle button');

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.theme;
      themeButtons.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (heroShotA) heroShotA.classList.toggle('is-active', theme === 'aurora');
      if (heroShotB) heroShotB.classList.toggle('is-active', theme === 'sakura');
    });
  });
  themeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.classList.contains('is-active'))));

  /* ----------------------------------------------------------------------
     Hero stage refs + pointer state
     ---------------------------------------------------------------------- */
  const hero = $('#top');
  const stage = $('#heroStage');
  const stagePanel = $('#stagePanel');
  const heroCopy = hero ? $('.hero__copy', hero) : null;
  const depthEls = stage ? $$('[data-depth]', stage).filter((el) => el !== stagePanel) : [];

  let px = 0, py = 0, sx = 0, sy = 0;

  if (hero && stage) {
    hero.addEventListener('pointermove', (e) => {
      if (reduce || e.pointerType === 'touch') return;
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      px = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      py = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    });
    hero.addEventListener('pointerleave', () => { px = 0; py = 0; });
  }

  /* ----------------------------------------------------------------------
     Product showcase tabs
     ---------------------------------------------------------------------- */
  const tabs = $$('.show-tab');
  const showShots = $$('.show-shot');
  const capIndex = $('#capIndex');
  const showPanel = $('#showPanel');

  function selectTab(index) {
    if (!tabs.length) return;
    const i = (index + tabs.length) % tabs.length;
    tabs.forEach((tab, idx) => {
      const on = idx === i;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    showShots.forEach((shot, idx) => {
      const on = idx === i;
      shot.classList.toggle('is-active', on);
      shot.setAttribute('aria-hidden', String(!on));
    });
    if (showPanel) showPanel.setAttribute('aria-labelledby', tabs[i].id);
    if (capIndex) capIndex.textContent = `0${i + 1} / 0${tabs.length}`;
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(i));
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next !== null) {
        e.preventDefault();
        selectTab(next);
        tabs[next].focus();
      }
    });
  });

  const showcaseStage = $('#showcaseStage');
  const showcaseDevice = $('#showcaseDevice');
  if (showcaseStage && showcaseDevice && !reduce && !isTouch) {
    showcaseStage.addEventListener('pointermove', (e) => {
      const r = showcaseStage.getBoundingClientRect();
      const x = clamp((e.clientX - (r.left + r.width / 2)) / r.width, -0.5, 0.5);
      const y = clamp((e.clientY - (r.top + r.height / 2)) / r.height, -0.5, 0.5);
      showcaseDevice.style.transform = `translateY(-4px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 6).toFixed(2)}deg)`;
    });
    showcaseStage.addEventListener('pointerleave', () => { showcaseDevice.style.transform = ''; });
  }

  /* ----------------------------------------------------------------------
     Reveal on scroll
     ---------------------------------------------------------------------- */
  const revealEls = $$('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    const revealIO = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    revealEls.forEach((el) => revealIO.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ----------------------------------------------------------------------
     Stats count-up
     ---------------------------------------------------------------------- */
  const statsWrap = $('#stats');
  const statEls = $$('#stats strong[data-count]');
  let statsDone = false;

  function runStats() {
    if (statsDone) return;
    statsDone = true;
    statEls.forEach((el) => {
      const target = parseInt(el.dataset.count, 10) || 0;
      if (reduce || target === 0) {
        el.textContent = String(target);
        return;
      }
      const start = performance.now();
      const dur = 1300;
      const step = (now) => {
        const p = clamp((now - start) / dur, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = String(target);
      };
      requestAnimationFrame(step);
    });
  }

  if (statEls.length) {
    if (reduce) {
      runStats();
    } else {
      statEls.forEach((el) => { el.textContent = '0'; });
      if ('IntersectionObserver' in window && statsWrap) {
        const statsIO = new IntersectionObserver((entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              runStats();
              obs.disconnect();
            }
          });
        }, { threshold: 0.35 });
        statsIO.observe(statsWrap);
      } else {
        runStats();
      }
    }
  }

  /* ----------------------------------------------------------------------
     Gallery — 8 cards on a ring: centre pair crisp, neighbours 0.9 blurred.
     Desktop slides one card per step; touch / narrow keeps a native snap rail.
     ---------------------------------------------------------------------- */
  const galleryPage = $('#gallery');
  const galleryRail = $('#galleryRail');
  const gallerySlidesEl = $('#gallerySlides');
  const galleryPrevBtn = $('#galleryPrev');
  const galleryNextBtn = $('#galleryNext');
  const galleryDotsEl = $('#galleryDots');
  const galleryFromEl = $('#galleryFrom');
  const galleryToEl = $('#galleryTo');
  const galleryCards = galleryPage ? $$('.gallery-card', galleryPage) : [];
  const galleryWide = window.matchMedia('(min-width: 901px)');
  const GAL_COUNT = galleryCards.length;
  const g2 = (n) => String(n).padStart(2, '0');
  let galIndex = 0;
  let galRings = [];
  let galDragMoved = false;
  let gallerySliderOn = false;
  let galNeedFresh = false;
  let galWheelDir = 0;
  let galWheelAcc = 0;
  let galWheelT = -1e4;
  let galWheelNext = 0;

  /* Ring slot of card i when the focus pair starts at card p:
     -1 / 2 = blurred neighbours, 0 / 1 = crisp centre pair, others off-screen. */
  function galleryRing(i, p) {
    const half = GAL_COUNT / 2;
    return (((i - p + half) % GAL_COUNT) + GAL_COUNT) % GAL_COUNT - half;
  }

  function buildGalleryDots() {
    if (!galleryDotsEl || galleryDotsEl.children.length) return;
    galleryCards.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.slide = String(i);
      b.setAttribute('aria-label', `定位到界面 ${g2(i + 1)}`);
      b.addEventListener('click', () => galleryGo(i));
      galleryDotsEl.appendChild(b);
    });
  }

  function galleryPaint(instant) {
    const p = galIndex;
    const jumped = [];
    galleryCards.forEach((card, i) => {
      const r = galleryRing(i, p);
      const prev = galRings[i];
      if (!instant && prev !== undefined && Math.abs(r - prev) > 1) jumped.push(card);
      galRings[i] = r;

      card.style.setProperty('--k', String(r + 1 - i));
      card.dataset.ring = String(r);
      const focus = r === 0 || r === 1;
      const side = r === -1 || r === 2;
      card.classList.toggle('is-focus', focus);
      card.classList.toggle('is-side', side);
      card.classList.toggle('is-far', !focus && !side);
      if (focus || side) {
        card.removeAttribute('inert');
        card.removeAttribute('aria-hidden');
      } else {
        card.setAttribute('inert', '');
        card.setAttribute('aria-hidden', 'true');
      }
    });
    // The card wrapping from one far side to the other is off-screen at both
    // ends; skip its transition so it does not fly across the stage.
    jumped.forEach((card) => {
      card.classList.add('no-anim');
      requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('no-anim')));
    });

    const from = p + 1;
    const to = ((p + 1) % GAL_COUNT) + 1;
    if (galleryFromEl) galleryFromEl.textContent = g2(from);
    if (galleryToEl) galleryToEl.textContent = g2(to);
    if (galleryDotsEl) {
      $$('button', galleryDotsEl).forEach((b, idx) => {
        const on = idx === p;
        b.classList.toggle('is-active', on);
        if (on) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
    }
  }

  function galleryGo(i, opts = {}) {
    if (!gallerySliderOn || !GAL_COUNT) return;
    galIndex = ((i % GAL_COUNT) + GAL_COUNT) % GAL_COUNT;
    if (opts.instant) {
      galleryCards.forEach((card) => card.classList.add('no-anim'));
      galleryPaint(true);
      void gallerySlidesEl.offsetWidth;
      galleryCards.forEach((card) => card.classList.remove('no-anim'));
    } else {
      galleryPaint(false);
    }
  }

  function setGalleryMode(on) {
    gallerySliderOn = on;
    if (!galleryRail || !gallerySlidesEl) return;
    galleryRail.classList.remove('is-dragging');
    gallerySlidesEl.style.removeProperty('--gdx');
    if (on) {
      galleryRail.scrollLeft = 0;
      galIndex = 0;
      galRings = [];
      galleryGo(0, { instant: true });
    } else {
      galleryCards.forEach((card) => {
        card.classList.remove('is-focus', 'is-side', 'is-far', 'no-anim');
        card.style.removeProperty('--k');
        card.removeAttribute('data-ring');
        card.removeAttribute('inert');
        card.removeAttribute('aria-hidden');
      });
      galRings = [];
      if (galleryDotsEl) $$('button', galleryDotsEl).forEach((b) => { b.classList.remove('is-active'); b.removeAttribute('aria-current'); });
    }
  }

  function galleryAtDeckPage() {
    return !!gallerySliderOn && deckOn && !!galleryPage && deckPages[pageIndex] === galleryPage;
  }

  /* Horizontal trackpad / wheel swipe while the gallery page is showing */
  function galleryWheel(dx, now) {
    if (!galleryAtDeckPage() || !dx) return false;
    const fresh = now - galWheelT > 170;
    galWheelT = now;
    if (now < galWheelNext) return true;
    if (galNeedFresh) {
      if (!fresh) return true;
      galNeedFresh = false;
      galWheelAcc = 0;
    }
    if (galWheelAcc && (fresh || Math.sign(dx) !== galWheelDir)) galWheelAcc = 0;
    galWheelDir = Math.sign(dx);
    galWheelAcc += dx;
    if (Math.abs(galWheelAcc) >= 36) {
      galWheelAcc = 0;
      galleryGo(galIndex + galWheelDir);
      galWheelNext = now + 640;
      galNeedFresh = true;
    }
    return true;
  }

  buildGalleryDots();
  setGalleryMode(galleryWide.matches);
  const onGalleryWide = () => setGalleryMode(galleryWide.matches);
  if (galleryWide.addEventListener) galleryWide.addEventListener('change', onGalleryWide);
  else if (galleryWide.addListener) galleryWide.addListener(onGalleryWide);

  if (galleryPrevBtn) galleryPrevBtn.addEventListener('click', () => galleryGo(galIndex - 1));
  if (galleryNextBtn) galleryNextBtn.addEventListener('click', () => galleryGo(galIndex + 1));

  if (galleryRail && gallerySlidesEl) {
    let dragId = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragDX = 0;
    let dragAxis = '';

    const endDrag = (e, cancelled) => {
      if (dragId === null) return;
      const horizontal = dragAxis === 'x';
      const dx = dragDX;
      dragId = null;
      dragAxis = '';
      dragDX = 0;
      galleryRail.classList.remove('is-dragging');
      gallerySlidesEl.style.removeProperty('--gdx');
      if (e && e.pointerId !== undefined && galleryRail.releasePointerCapture) {
        try {
          if (galleryRail.hasPointerCapture && galleryRail.hasPointerCapture(e.pointerId)) {
            galleryRail.releasePointerCapture(e.pointerId);
          }
        } catch (_) { /* ignore */ }
      }
      if (!horizontal || cancelled) return;
      const limit = Math.max(56, (galleryRail.clientWidth || 0) * 0.12);
      if (Math.abs(dx) > limit) galleryGo(galIndex + (dx < 0 ? 1 : -1));
    };

    galleryRail.addEventListener('pointerdown', (e) => {
      if (!gallerySliderOn) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragDX = 0;
      dragAxis = '';
      galDragMoved = false;
    });
    galleryRail.addEventListener('pointermove', (e) => {
      if (dragId !== e.pointerId) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (!dragAxis) {
        if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return;
        dragAxis = 'x';
        galDragMoved = true;
        galleryRail.classList.add('is-dragging');
        if (galleryRail.setPointerCapture) {
          try { galleryRail.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        }
      }
      if (dragAxis !== 'x') return;
      dragDX = dx;
      gallerySlidesEl.style.setProperty('--gdx', `${dragDX.toFixed(1)}px`);
    });
    galleryRail.addEventListener('pointerup', (e) => endDrag(e, false));
    galleryRail.addEventListener('pointercancel', (e) => endDrag(e, true));
    galleryRail.addEventListener('dragstart', (e) => e.preventDefault());
    galleryRail.addEventListener('click', (e) => {
      if (!gallerySliderOn) return;
      if (galDragMoved) { galDragMoved = false; e.preventDefault(); return; }
      const t = e.target instanceof Element ? e.target : null;
      const card = t ? t.closest('.gallery-card') : null;
      if (!card) return;
      const r = Number(card.dataset.ring);
      if (r === -1) galleryGo(galIndex - 1);
      else if (r === 2) galleryGo(galIndex + 1);
    });
    galleryRail.addEventListener('keydown', (e) => {
      if (!gallerySliderOn) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        galleryGo(galIndex + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });
  }

  /* ----------------------------------------------------------------------
     Bento: pointer spotlight
     ---------------------------------------------------------------------- */
  $$('.spotlight').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
    });
  });

  /* ----------------------------------------------------------------------
     Bento A: auto-group demo
     ---------------------------------------------------------------------- */
  const groupDemo = $('#groupDemo');
  const groupBtn = $('#groupBtn');
  const groupLabel = groupBtn ? $('span', groupBtn) : null;

  function measureGroupOffsets() {
    if (!groupDemo) return;
    const wasGrouped = groupDemo.classList.contains('is-grouped');
    if (wasGrouped) {
      groupDemo.classList.add('no-anim');
      groupDemo.classList.remove('is-grouped');
    }
    const folder = $('.gfolder', groupDemo);
    if (folder) {
      const fr = folder.getBoundingClientRect();
      if (fr.width) {
        const fcx = fr.left + fr.width / 2;
        const fcy = fr.top + fr.height / 2;
        $$('.gfile', groupDemo).forEach((f) => {
          const r = f.getBoundingClientRect();
          f.style.setProperty('--dx', `${(fcx - (r.left + r.width / 2)).toFixed(1)}px`);
          f.style.setProperty('--dy', `${(fcy - (r.top + r.height / 2)).toFixed(1)}px`);
        });
      }
    }
    if (wasGrouped) {
      void groupDemo.offsetWidth;
      groupDemo.classList.add('is-grouped');
      requestAnimationFrame(() => requestAnimationFrame(() => groupDemo.classList.remove('no-anim')));
    }
  }

  function setGrouped(on) {
    if (!groupDemo || !groupBtn) return;
    groupDemo.classList.toggle('is-grouped', on);
    groupBtn.setAttribute('aria-pressed', String(on));
    if (groupLabel) groupLabel.textContent = on ? '撤销归组' : '自动归组';
  }

  if (groupBtn && groupDemo) {
    groupBtn.addEventListener('click', () => {
      setGrouped(!groupDemo.classList.contains('is-grouped'));
    });
  }

  /* ----------------------------------------------------------------------
     Bento B: edge hide demo
     ---------------------------------------------------------------------- */
  const edgeDemo = $('#edgeDemo');
  let edgeTimer = 0;

  function closeEdgeSoon(delay = 650) {
    if (!edgeDemo) return;
    clearTimeout(edgeTimer);
    edgeTimer = setTimeout(() => edgeDemo.classList.remove('is-open'), delay);
  }

  if (edgeDemo) {
    edgeDemo.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(edgeTimer);
      edgeDemo.classList.add('is-open');
    });
    edgeDemo.addEventListener('pointerleave', () => closeEdgeSoon(650));
    edgeDemo.addEventListener('click', () => {
      if (edgeDemo.classList.contains('is-open')) closeEdgeSoon(650);
      else {
        clearTimeout(edgeTimer);
        edgeDemo.classList.add('is-open');
      }
    });
  }

  /* ----------------------------------------------------------------------
     Bento C: screenshot translation demo
     ---------------------------------------------------------------------- */
  const transDemo = $('#transDemo');
  const transBtn = $('#transBtn');
  const transLabel = transBtn ? $('span', transBtn) : null;
  let transBusy = false;
  let translated = false;

  function setTranslated(on) {
    translated = on;
    if (transDemo) transDemo.classList.toggle('is-translated', on);
    if (transBtn) transBtn.setAttribute('aria-pressed', String(on));
    if (transLabel) transLabel.textContent = on ? '还原原文' : '翻译这张截图';
  }

  if (transBtn && transDemo) {
    transBtn.addEventListener('click', () => {
      if (transBusy) return;
      if (translated) {
        transDemo.classList.remove('is-scanning');
        setTranslated(false);
        return;
      }
      if (reduce) {
        setTranslated(true);
        return;
      }
      transBusy = true;
      transDemo.classList.add('is-scanning');
      transBtn.disabled = true;
      setTimeout(() => {
        setTranslated(true);
        transBtn.disabled = false;
        transBusy = false;
      }, 560);
    });
  }

  /* ----------------------------------------------------------------------
     Bento F: fullscreen avoid demo
     ---------------------------------------------------------------------- */
  const fsDemo = $('#fsDemo');
  const fsBtn = $('#fsBtn');
  const fsLabel = fsBtn ? $('span', fsBtn) : null;
  let fsOn = false;

  if (fsBtn && fsDemo) {
    fsBtn.addEventListener('click', () => {
      fsOn = !fsOn;
      fsDemo.classList.toggle('is-fullscreen', fsOn);
      fsBtn.setAttribute('aria-pressed', String(fsOn));
      if (fsLabel) fsLabel.textContent = fsOn ? '退出全屏' : '进入全屏';
    });
  }

  /* ----------------------------------------------------------------------
     Lab: material playground
     ---------------------------------------------------------------------- */
  const labBlur = $('#labBlur');
  const labRadius = $('#labRadius');
  const labBlurOut = $('#labBlurOut');
  const labRadiusOut = $('#labRadiusOut');
  const labSwatches = $('#labSwatches');
  const labWidth = $('#labWidth');
  const labMagnet = $('#labMagnet');
  const labPanel = $('#labPanel');
  const labCode = $('#labCode');
  const labCopy = $('#labCopy');
  const labMagnetBtn = $('#labMagnetBtn');

  const labState = {
    blur: labBlur ? +labBlur.value : 24,
    radius: labRadius ? +labRadius.value : 22,
    accent: '#8FB0FF',
    width: 480
  };

  function fillRange(input) {
    if (!input) return;
    const min = +input.min;
    const max = +input.max;
    const val = +input.value;
    input.style.setProperty('--fill', `${(((val - min) / (max - min)) * 100).toFixed(1)}%`);
  }

  function renderLab() {
    if (labPanel) {
      labPanel.style.setProperty('--lab-blur', `${labState.blur}px`);
      labPanel.style.setProperty('--lab-radius', `${labState.radius}px`);
      labPanel.style.setProperty('--lab-accent', labState.accent);
      labPanel.style.setProperty('--lab-w', String(labState.width));
    }
    if (labBlurOut) labBlurOut.textContent = `${labState.blur}px`;
    if (labRadiusOut) labRadiusOut.textContent = `${labState.radius}px`;
    fillRange(labBlur);
    fillRange(labRadius);
    if (labCode) {
      labCode.textContent = `:root {\n  --glass-blur: ${labState.blur}px;\n  --radius-card: ${labState.radius}px;\n  --accent: ${labState.accent};\n  --panel-width: ${labState.width}px;\n}`;
    }
  }

  if (labBlur) labBlur.addEventListener('input', () => { labState.blur = +labBlur.value; renderLab(); });
  if (labRadius) labRadius.addEventListener('input', () => { labState.radius = +labRadius.value; renderLab(); });

  if (labSwatches) {
    labSwatches.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      $$('button', labSwatches).forEach((b) => b.classList.toggle('is-active', b === btn));
      labState.accent = btn.dataset.accent;
      renderLab();
    });
  }

  if (labWidth) {
    labWidth.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      $$('button', labWidth).forEach((b) => b.classList.toggle('is-active', b === btn));
      labState.width = +btn.dataset.width;
      renderLab();
    });
  }

  if (labCopy && labCode) {
    labCopy.addEventListener('click', async () => {
      const ok = await copyText(labCode.textContent);
      showToast(ok ? '已复制这组参数，去粘贴到你的项目里吧' : '复制失败，请手动选择代码');
    });
  }

  renderLab();

  /* ----------------------------------------------------------------------
     Magnetic buttons
     ---------------------------------------------------------------------- */
  function initMagnetic(el, opts) {
    const cfg = Object.assign({ radius: 100, pull: 10, scale: 1.025, enabled: () => true }, opts);
    const textEl = el.querySelector('.btn__label');
    const host = el.parentElement || el;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, active = false;

    function frame() {
      cx = lerp(cx, tx, 0.18);
      cy = lerp(cy, ty, 0.18);
      if (Math.abs(cx - tx) < 0.04 && Math.abs(cy - ty) < 0.04 && !active) {
        cx = tx;
        cy = ty;
        el.style.transform = '';
        if (textEl) textEl.style.transform = '';
        raf = 0;
        return;
      }
      el.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) scale(${active ? cfg.scale : 1})`;
      if (textEl) textEl.style.transform = `translate3d(${(cx * 0.32).toFixed(2)}px, ${(cy * 0.32).toFixed(2)}px, 0)`;
      raf = requestAnimationFrame(frame);
    }

    function kick() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function release() {
      if (tx === 0 && ty === 0 && !active) return;
      tx = 0;
      ty = 0;
      active = false;
      kick();
    }

    host.addEventListener('pointermove', (e) => {
      if (reduce || e.pointerType === 'touch' || !cfg.enabled()) {
        release();
        return;
      }
      const r = el.getBoundingClientRect();
      // subtract current translation so the field stays anchored to the resting position
      const centerX = r.left + r.width / 2 - cx;
      const centerY = r.top + r.height / 2 - cy;
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const dist = Math.hypot(dx, dy);
      if (dist > cfg.radius || dist < 0.001) {
        release();
        return;
      }
      const strength = Math.pow(1 - Math.min(dist / cfg.radius, 1), 1.6);
      tx = (dx / dist) * cfg.pull * strength;
      ty = (dy / dist) * cfg.pull * strength;
      active = true;
      kick();
    });
    host.addEventListener('pointerleave', release);
    window.addEventListener('blur', release);
  }

  $$('.magnetic').forEach((el) => {
    const isLab = el.id === 'labMagnetBtn';
    initMagnetic(el, {
      radius: isLab ? 72 : 96,
      pull: isLab ? 9 : 10,
      scale: isLab ? 1.05 : 1.02,
      enabled: isLab ? () => !!(labMagnet && labMagnet.checked) : () => true
    });
  });

  /* ----------------------------------------------------------------------
     Copy hash
     ---------------------------------------------------------------------- */
  const copyHashBtn = $('#copyHash');
  if (copyHashBtn) {
    copyHashBtn.addEventListener('click', async () => {
      const ok = await copyText(copyHashBtn.dataset.hash || '');
      showToast(ok ? 'SHA-256 已复制到剪贴板' : '复制失败，请手动复制');
    });
  }

  /* ----------------------------------------------------------------------
     Nav active section
     ---------------------------------------------------------------------- */
  const navLinks = $$('.nav-links a[href^="#"]');
  function setNavActive(href) {
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === href));
  }
  function flowNavRefresh() {
    let best = '';
    const mid = (window.scrollY || 0) + window.innerHeight * 0.5;
    ['product', 'details', 'tools', 'lab', 'log'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const top = el.getBoundingClientRect().top + (window.scrollY || 0);
      if (top <= mid) best = '#' + id;
    });
    setNavActive(best);
  }
  if (navLinks.length && 'IntersectionObserver' in window) {
    const linkById = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const navIO = new IntersectionObserver((entries) => {
      if (deckOn) return;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const link = linkById.get(entry.target.id);
        if (link) setNavActive(link.getAttribute('href'));
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    ['product', 'details', 'tools', 'lab', 'log'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) navIO.observe(el);
    });
  }

  /* ----------------------------------------------------------------------
     Deck — one screen per page (desktop)
     Wheel / keyboard / swipe / dots turn whole pages. Touch devices and
     narrow screens keep native scrolling (deckOn stays false there).
     ---------------------------------------------------------------------- */
  const deckEl = $('#main');
  const deckTrack = $('#deckTrack');
  const deckNav = $('#deckNav');
  deckPages = deckTrack ? $$('.page', deckTrack) : [];
  const deckMQ = window.matchMedia('(min-width: 901px) and (min-height: 560px) and (hover: hover) and (pointer: fine)');
  let deckAnimating = false;
  let deckAnimTimer = 0;
  let gestureAcc = 0;
  let gestureDir = 0;
  let wheelLockUntil = 0;
  let wheelPrevT = -1e4;
  let fitTimer = 0;
  let swipeStartY = null;

  const pad2 = (n) => String(n).padStart(2, '0');

  function pageHref(i) {
    const p = deckPages[i];
    if (!p) return '';
    if (p.id === 'why') return '';
    if (p.id === 'detailsB' || p.id === 'detailsC') return '#details';
    return '#' + p.id;
  }

  function buildDeckNav() {
    if (!deckNav) return;
    deckPages.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.page = String(i);
      const label = p.dataset.page || ('第 ' + (i + 1) + ' 页');
      b.dataset.label = label;
      b.setAttribute('aria-label', `第 ${i + 1} 页，共 ${deckPages.length} 页：${label}`);
      b.addEventListener('click', () => goTo(i));
      deckNav.appendChild(b);
    });
    const count = document.createElement('span');
    count.className = 'deck-nav__count';
    count.innerHTML = `<b id="deckNow">01</b>/${pad2(deckPages.length)}`;
    deckNav.appendChild(count);
  }

  function syncPageState() {
    deckPages.forEach((p, i) => {
      const on = i === pageIndex;
      p.classList.toggle('is-active', deckOn && on);
      p.classList.toggle('is-past', i < pageIndex);
      p.classList.toggle('is-future', i > pageIndex);
      if (deckOn && !on) {
        p.setAttribute('inert', '');
        p.setAttribute('aria-hidden', 'true');
      } else {
        p.removeAttribute('inert');
        p.removeAttribute('aria-hidden');
      }
    });
    if (deckNav) {
      $$('button', deckNav).forEach((b) => {
        const on = +b.dataset.page === pageIndex;
        b.classList.toggle('is-active', on);
        if (on) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
      const nowEl = $('#deckNow');
      if (nowEl) nowEl.textContent = pad2(pageIndex + 1);
    }
    if (deckOn) setNavActive(pageHref(pageIndex));
  }

  function onPageActive(i) {
    const p = deckPages[i];
    if (!p) return;
    if (p.id === 'why') {
      runStats();
    }
    if (p.id === 'gallery') {
      galWheelAcc = 0;
      galWheelDir = 0;
      galNeedFresh = false;
      galWheelNext = 0;
      galWheelT = -1e4;
      if (gallerySliderOn) galleryGo(0, { instant: true });
    }
    if (p.id === 'log') {
      const sc = $('#logScroll');
      if (sc) sc.scrollTop = 0;
    }
  }

  function goTo(idx, opts = {}) {
    if (!deckPages.length || !deckOn) return;
    const target = clamp(idx, 0, deckPages.length - 1);
    const changed = target !== pageIndex;
    pageIndex = target;
    deckAnimating = !opts.instant;
    clearTimeout(deckAnimTimer);
    if (!opts.instant) deckAnimTimer = setTimeout(() => { deckAnimating = false; }, 940);
    if (deckTrack) {
      if (opts.instant) deckTrack.classList.add('no-anim');
      deckTrack.style.setProperty('--i', String(target));
      if (opts.instant) {
        void deckTrack.offsetWidth;
        deckTrack.classList.remove('no-anim');
      }
    }
    syncPageState();
    updateScrollUI();
    if (changed || opts.instant) onPageActive(target);
    const p = deckPages[target];
    if (p && p.id && history.replaceState) history.replaceState(null, '', '#' + p.id);
  }
  deckGoTo = (idx) => goTo(idx);
  window.addEventListener('hashchange', () => {
    if (!deckOn) return;
    const idx = pageFromHash();
    if (idx >= 0 && idx !== pageIndex) goTo(idx);
  });

  function pageFromHash() {
    const id = (location.hash || '').replace(/^#/, '');
    if (!id) return -1;
    if (id === 'main') return 0;
    const el = document.getElementById(id);
    return deckPages.indexOf(el);
  }

  function pageFromFlow() {
    const mid = (window.scrollY || 0) + window.innerHeight * 0.5;
    let idx = 0;
    deckPages.forEach((p, i) => {
      const top = p.getBoundingClientRect().top + (window.scrollY || 0);
      if (top <= mid) idx = i;
    });
    return idx;
  }

  function fitPages() {
    if (!deckOn) return;
    deckPages.forEach((p) => p.classList.remove('is-overflow'));
    deckPages.forEach((p) => {
      // 首页首屏的装饰性光斑会超出页面边界，但不能让它变成可滚动页
      if (!p.classList.contains('hh-hero') && p.scrollHeight > p.clientHeight + 2) p.classList.add('is-overflow');
    });
  }

  function setDeck(on) {
    if (on === deckOn) return;
    deckOn = on;
    root.classList.toggle('deck-on', on);
    if (deckNav) deckNav.setAttribute('aria-hidden', String(!on));
    clearTimeout(deckAnimTimer);
    deckAnimating = false;
    gestureAcc = 0;
    gestureDir = 0;
    if (on) {
      const fromHash = pageFromHash();
      pageIndex = clamp(fromHash >= 0 ? fromHash : pageFromFlow(), 0, Math.max(0, deckPages.length - 1));
      fitPages();
      goTo(pageIndex, { instant: true });
    } else {
      if (deckTrack) {
        deckTrack.classList.remove('no-anim');
        deckTrack.style.removeProperty('--i');
      }
      const target = deckPages[pageIndex];
      syncPageState();
      if (target) {
        const y = target.getBoundingClientRect().top + (window.scrollY || 0);
        window.scrollTo(0, y);
      }
      flowNavRefresh();
      updateScrollUI();
    }
  }

  function scrollableUnder(target) {
    let el = target && target.nodeType === 1 ? target : (target && target.parentElement) || null;
    while (el && el !== document.documentElement) {
      if (el.nodeType === 1 && el.matches && el.matches('[data-scrollable], .page.is-overflow')) {
        const cs = getComputedStyle(el);
        if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 2) return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  function canScroll(el, dy) {
    if (!el) return false;
    if (dy > 0) return el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    return el.scrollTop > 2;
  }

  function turn(dir) {
    if (dir !== 1 && dir !== -1) return;
    wheelLockUntil = performance.now() + 860;
    gestureAcc = 0;
    gestureDir = 0;
    goTo(pageIndex + dir);
  }

  function onWheel(e) {
    if (!deckOn) return;
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? Math.max(1, window.innerHeight) : 1;
    const dx = (e.deltaX || 0) * unit;
    const dy = (e.deltaY || 0) * unit;
    if (!dx && !dy) return;
    const now = performance.now();
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 0.5 && galleryAtDeckPage()) {
      e.preventDefault();
      galleryWheel(dx, now);
      return;
    }
    if (!dy) return;
    const fresh = now - wheelPrevT > 110;
    wheelPrevT = now;

    const sc = scrollableUnder(e.target);
    if (sc && canScroll(sc, dy)) {
      gestureAcc = 0;
      gestureDir = 0;
      wheelLockUntil = now + 130;
      return; // let the inner area (changelog list, overflowing page) scroll natively
    }
    e.preventDefault();
    if (deckAnimating || now < wheelLockUntil) {
      gestureAcc = 0;
      gestureDir = 0;
      return;
    }
    const dir = Math.sign(dy);
    if (!gestureDir) {
      if (!fresh) return; // ignore trackpad inertia tails until a new gesture starts
      gestureDir = dir;
    } else if (dir !== gestureDir) {
      gestureAcc = 0;
      if (!fresh) return;
      gestureDir = dir;
    }
    gestureAcc += dy;
    if (Math.abs(gestureAcc) >= 42) turn(dir);
  }
  window.addEventListener('wheel', onWheel, { passive: false });

  function onDeckKey(e) {
    if (!deckOn) return;
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    const tag = t && t.tagName ? t.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    const key = e.key;
    if ((key === 'ArrowLeft' || key === 'ArrowRight') && deckPages[pageIndex] && deckPages[pageIndex].id === 'gallery') {
      if (!gallerySliderOn) return;
      e.preventDefault();
      galleryGo(galIndex + (key === 'ArrowRight' ? 1 : -1));
      return;
    }
    let dir = 0;
    if (key === 'ArrowDown' || key === 'PageDown') dir = 1;
    else if (key === 'ArrowUp' || key === 'PageUp') dir = -1;
    else if (key === ' ' || key === 'Spacebar') {
      const interactive = t && t.closest && t.closest('a, button, [role="tab"], summary, [contenteditable]');
      if (interactive) return;
      dir = e.shiftKey ? -1 : 1;
    } else if (key === 'Home') {
      e.preventDefault();
      goTo(0);
      return;
    } else if (key === 'End') {
      e.preventDefault();
      goTo(deckPages.length - 1);
      return;
    } else {
      return;
    }
    if (dir) {
      const sc = scrollableUnder(t);
      if (sc && canScroll(sc, dir)) return; // let the focused inner scroller move first
      e.preventDefault();
      if (deckAnimating) return;
      turn(dir);
    }
  }
  window.addEventListener('keydown', onDeckKey);

  if (deckEl) {
    deckEl.addEventListener('pointerdown', (e) => {
      if (!deckOn || e.pointerType !== 'touch') return;
      swipeStartY = e.clientY;
    }, { passive: true });
    deckEl.addEventListener('pointerup', (e) => {
      if (!deckOn || e.pointerType !== 'touch' || swipeStartY === null) return;
      const dy = e.clientY - swipeStartY;
      swipeStartY = null;
      if (Math.abs(dy) < 46) return;
      const dir = dy < 0 ? 1 : -1;
      const sc = scrollableUnder(e.target);
      if (sc && canScroll(sc, dir * 10)) return;
      if (!deckAnimating) turn(dir);
    }, { passive: true });
  }

  // In-page anchors flip to the matching page instead of native scrolling
  document.addEventListener('click', (e) => {
    if (!deckOn) return;
    const t = e.target instanceof Element ? e.target : null;
    const a = t ? t.closest('a[href^="#"]') : null;
    if (!a || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (!href || href === '#') return;
    if (href === '#main') {
      e.preventDefault();
      goTo(0);
      if (deckEl) deckEl.focus({ preventScroll: true });
      return;
    }
    const el = document.getElementById(href.slice(1));
    const idx = deckPages.indexOf(el);
    if (idx < 0) return;
    e.preventDefault();
    goTo(idx);
  });

  function scheduleFit() {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitPages, 120);
  }
  window.addEventListener('resize', scheduleFit);
  window.addEventListener('load', scheduleFit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit).catch(() => {});

  buildDeckNav();
  setDeck(deckMQ.matches);
  const onDeckMQ = () => setDeck(deckMQ.matches);
  if (deckMQ.addEventListener) deckMQ.addEventListener('change', onDeckMQ);
  else if (deckMQ.addListener) deckMQ.addListener(onDeckMQ);

  /* ----------------------------------------------------------------------
     Measurement + scroll/pointer motion loop
     ---------------------------------------------------------------------- */
  const metrics = { heroH: 0, manTop: 0, manH: 0 };
  let measureRaf = 0;

  function measure() {
    if (hero) metrics.heroH = hero.offsetHeight;
    measureGroupOffsets();
  }

  function requestMeasure() {
    cancelAnimationFrame(measureRaf);
    measureRaf = requestAnimationFrame(() => {
      measure();
      updateScrollUI();
    });
  }

  window.addEventListener('resize', requestMeasure);
  window.addEventListener('load', requestMeasure);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(requestMeasure).catch(() => {});
  }
  measure();

  function tick() {
    const y = window.scrollY || window.pageYOffset || 0;
    const vh = window.innerHeight;

    // Hero pointer + scroll parallax
    if (hero && stage) {
      sx = lerp(sx, px, 0.085);
      sy = lerp(sy, py, 0.085);

      if (y < metrics.heroH + 140) {
        depthEls.forEach((el) => {
          const d = parseFloat(el.dataset.depth) || 1;
          const rot = el.dataset.rot || '0deg';
          el.style.transform = `translate3d(${(sx * d * 16).toFixed(2)}px, ${(sy * d * 12).toFixed(2)}px, 0) rotate(${rot})`;
        });
        if (stagePanel) {
          stagePanel.style.transform = `translate3d(${(sx * 9).toFixed(2)}px, ${(sy * 7).toFixed(2)}px, 0) rotateY(${(sx * 5.5).toFixed(2)}deg) rotateX(${(-sy * 4).toFixed(2)}deg)`;
        }
        const hp = clamp(y / Math.max(metrics.heroH, 1), 0, 1);
        if (heroCopy) {
          heroCopy.style.transform = `translate3d(0, ${(hp * 40).toFixed(2)}px, 0)`;
          heroCopy.style.opacity = String((1 - hp * 0.82).toFixed(3));
        }
        stage.style.transform = `translate3d(0, ${(hp * 62).toFixed(2)}px, 0) scale(${(1 - hp * 0.035).toFixed(4)})`;
      }
    }

    requestAnimationFrame(tick);
  }

  if (!reduce) requestAnimationFrame(tick);
})();
