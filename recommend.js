/* 推荐软件：首页横向胶囊 + 详情页分类翻页 */
(function () {
  'use strict';
  var data = window.XIYUN_RECOMMEND || [];
  if (!data.length) return;

  function capsule(item) {
    var a = document.createElement('a');
    a.className = 'soft-capsule';
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.innerHTML =
      '<span class="soft-capsule__icon"><img src="' + item.icon + '" alt="" width="27" height="27" loading="lazy"></span>' +
      '<span class="soft-capsule__text"><strong>' + item.name + '</strong><small>' + item.advantage + '</small></span>' +
      '<span class="soft-capsule__arrow" aria-hidden="true">↗</span>';
    return a;
  }

  /* ---------- 首页：65 款胶囊从右向左无缝滚动 ---------- */
  var marquee = document.getElementById('recMarquee');
  if (marquee) {
    var track = document.createElement('div');
    track.className = 'rec-marquee__track';
    var all = [];
    data.forEach(function (cat) { all = all.concat(cat.items); });
    for (var g = 0; g < 2; g += 1) {
      var group = document.createElement('div');
      group.className = 'rec-marquee__group';
      if (g === 1) group.setAttribute('aria-hidden', 'true');
      all.forEach(function (item) {
        var a = capsule(item);
        if (g === 1) a.tabIndex = -1;
        group.appendChild(a);
      });
      track.appendChild(group);
    }
    marquee.appendChild(track);
    return;
  }

  /* ---------- 详情页 ---------- */
  var page = document.getElementById('recPage');
  if (!page) return;
  var nav = document.getElementById('recCats');
  var panelsBox = document.getElementById('recPanels');
  var dotsBox = document.getElementById('recDots');
  var prevBtn = document.getElementById('recPrev');
  var nextBtn = document.getElementById('recNext');
  var nowEl = document.getElementById('recNow');
  var totalEl = document.getElementById('recTotal');
  var root = document.documentElement;
  var desktop = false;
  var index = 0;
  var wheelLock = 0;
  var navBtns = [];
  var dotBtns = [];
  var panelEls = [];

  data.forEach(function (cat, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rec-cat-card';
    b.dataset.index = String(i);
    b.innerHTML = '<span class="rec-cat-no">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="rec-cat-name">' + cat.name + '</span>' +
      '<span class="rec-cat-count">' + cat.items.length + '</span>';
    b.addEventListener('click', function () {
      if (desktop) setActive(i);
      else {
        navBtns.forEach(function (x, k) { x.classList.toggle('is-active', k === i); });
        var p = document.getElementById('rec-panel-' + i);
        if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    nav.appendChild(b);
    navBtns.push(b);

    var panel = document.createElement('section');
    panel.className = 'rec-panel';
    panel.id = 'rec-panel-' + i;
    panel.dataset.index = String(i);
    var head = document.createElement('div');
    head.className = 'rec-panel__head';
    head.innerHTML = '<h1>' + cat.name + '</h1><span class="rec-panel__count">' + cat.items.length + ' 款</span>';
    var desc = document.createElement('p');
    desc.className = 'rec-panel__desc';
    desc.textContent = cat.desc;
    var list = document.createElement('div');
    list.className = 'rec-capsules';
    cat.items.forEach(function (item) { list.appendChild(capsule(item)); });
    panel.appendChild(head);
    panel.appendChild(desc);
    panel.appendChild(list);
    panelsBox.appendChild(panel);
    panelEls.push(panel);

    var dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'rec-dot';
    dot.setAttribute('aria-label', '第 ' + (i + 1) + ' 类：' + cat.name);
    dot.addEventListener('click', function () { setActive(i); });
    dotsBox.appendChild(dot);
    dotBtns.push(dot);
  });

  if (totalEl) totalEl.textContent = String(data.length).padStart(2, '0');
  if (nowEl) nowEl.textContent = '01';

  function setActive(i) {
    index = Math.max(0, Math.min(data.length - 1, i));
    panelEls.forEach(function (p, k) { p.classList.toggle('is-active', k === index); });
    navBtns.forEach(function (b, k) {
      b.classList.toggle('is-active', k === index);
      b.setAttribute('aria-current', k === index ? 'true' : 'false');
    });
    dotBtns.forEach(function (d, k) { d.classList.toggle('is-active', k === index); });
    if (nowEl) nowEl.textContent = String(index + 1).padStart(2, '0');
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === data.length - 1;
    if (desktop) history.replaceState(null, '', '#' + data[index].id);
  }

  function turn(dir) {
    if (index + dir < 0 || index + dir >= data.length) return;
    setActive(index + dir);
  }

  if (prevBtn) prevBtn.addEventListener('click', function () { turn(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { turn(1); });

  window.addEventListener('wheel', function (e) {
    if (!desktop || e.ctrlKey || e.metaKey) return;
    var dy = e.deltaY || 0;
    if (!dy) return;
    if (Math.abs(e.deltaX || 0) > Math.abs(dy)) return;
    e.preventDefault();
    var now = performance.now();
    if (now < wheelLock) return;
    if (Math.abs(dy) < 18) return;
    wheelLock = now + 900;
    turn(dy > 0 ? 1 : -1);
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (!desktop || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    var tag = t && t.tagName ? t.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    var key = e.key;
    var dir = 0;
    if (key === 'ArrowDown' || key === 'ArrowRight' || key === 'PageDown') dir = 1;
    else if (key === 'ArrowUp' || key === 'ArrowLeft' || key === 'PageUp') dir = -1;
    else if (key === ' ') {
      if (t && t.closest && t.closest('a, button, [role="button"]')) return;
      dir = e.shiftKey ? -1 : 1;
    } else if (key === 'Home') { e.preventDefault(); setActive(0); return; }
    else if (key === 'End') { e.preventDefault(); setActive(data.length - 1); return; }
    else return;
    if (!dir) return;
    e.preventDefault();
    turn(dir);
  });

  var mq = window.matchMedia('(min-width: 901px) and (min-height: 560px) and (hover: hover) and (pointer: fine)');

  function syncMode() {
    desktop = mq.matches;
    root.classList.toggle('rec-on', desktop);
    if (desktop) setActive(index);
  }
  if (mq.addEventListener) mq.addEventListener('change', syncMode);
  else if (mq.addListener) mq.addListener(syncMode);

  var hashIndex = -1;
  data.forEach(function (c, i) { if (location.hash === '#' + c.id) hashIndex = i; });
  if (hashIndex >= 0) index = hashIndex;
  syncMode();
})();
