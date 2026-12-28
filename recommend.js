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

  /* ---------- 首页：65 款胶囊，五行独立从右向左滚动 ---------- */
  var marquee = document.getElementById('recMarquee');
  if (marquee) {
    var all = [];
    data.forEach(function (cat) { all = all.concat(cat.items); });
    var rowCount = 5;
    var perRow = Math.ceil(all.length / rowCount);
    var durations = [86, 69, 79, 94, 74];
    var delays = ['0s', '-18s', '-35s', '-9s', '-27s'];
    for (var r = 0; r < rowCount; r += 1) {
      var items = all.slice(r * perRow, (r + 1) * perRow);
      if (!items.length) continue;
      var row = document.createElement('div');
      row.className = 'rec-marquee__row';
      var track = document.createElement('div');
      track.className = 'rec-marquee__track';
      track.style.setProperty('--rec-duration', durations[r] + 's');
      track.style.setProperty('--rec-delay', delays[r]);
      for (var g = 0; g < 2; g += 1) {
        var group = document.createElement('div');
        group.className = 'rec-marquee__group';
        if (g === 1) group.setAttribute('aria-hidden', 'true');
        items.forEach(function (item) {
          var a = capsule(item);
          if (g === 1) a.tabIndex = -1;
          group.appendChild(a);
        });
        track.appendChild(group);
      }
      row.appendChild(track);
      marquee.appendChild(row);
    }
    return;
  }

  /* ---------- 详情页 ---------- */
  var page = document.getElementById('recPage');
  if (!page) return;
  var nav = document.getElementById('recCats');
  var panelsBox = document.getElementById('recPanels');
  var root = document.documentElement;
  var desktop = false;
  var index = 0;
  var wheelLock = 0;
  var navBtns = [];
  var panelEls = [];

  data.forEach(function (cat, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rec-cat-card';
    b.dataset.index = String(i);
    b.innerHTML = '<span class="rec-cat-no">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="rec-cat-name">' + cat.name + '</span>';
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
    head.innerHTML = '<h1>' + cat.name + '</h1>';
    var list = document.createElement('div');
    list.className = 'rec-capsules';
    cat.items.forEach(function (item) { list.appendChild(capsule(item)); });
    panel.appendChild(head);
    panel.appendChild(list);
    panelsBox.appendChild(panel);
    panelEls.push(panel);

  });


  function setActive(i) {
    index = Math.max(0, Math.min(data.length - 1, i));
    panelEls.forEach(function (p, k) { p.classList.toggle('is-active', k === index); });
    navBtns.forEach(function (b, k) {
      b.classList.toggle('is-active', k === index);
      b.setAttribute('aria-current', k === index ? 'true' : 'false');
    });
    if (desktop) history.replaceState(null, '', '#' + data[index].id);
  }

  function turn(dir) {
    if (index + dir < 0 || index + dir >= data.length) return;
    setActive(index + dir);
  }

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
