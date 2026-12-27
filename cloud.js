/* ==========================================================================
   汐上云端 · 云服务接入（WorkBuddy Cloud Service · Database）
   - 公共配置来自云服务 publicConfig：endpoint / oauthRelayBaseUrl / publishableKey
   - 读取 download_counters（公开只读）展示两款作品的累计下载次数
   - 点击下载时调用 increment_download（RPC）累加；仅允许 flipclock / fudao
   - 任何失败只降级为「下载统计暂不可用」，不影响下载本身
   ========================================================================== */
(function () {
  'use strict';

  var PUBLIC_CONFIG = {
    endpoint: 'https://fudao-studio.app.workbuddy.host',
    oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
    publishableKey: 'wbpk_yEiQKJrZwUSf3ORdYlftYG_y9KqsuNyRtL8Fags6dTTxNuSYRN0ZUy9'
  };
  var TABLE = 'download_counters';
  var RPC = 'increment_download';
  var KEY_RE = /^[a-z0-9_-]{1,32}$/;
  var THROTTLE_MS = 600;

  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  var notes = $$('[data-dl-note]');
  if (!notes.length) return;

  var keys = [];
  notes.forEach(function (el) {
    var k = el.getAttribute('data-dl-note');
    if (k && keys.indexOf(k) === -1) keys.push(k);
  });

  var counts = {};
  var lastHit = {};
  var cloud = null;
  try {
    if (window.WorkBuddyCloud && typeof window.WorkBuddyCloud.createWorkBuddyCloud === 'function') {
      cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
        endpoint: PUBLIC_CONFIG.endpoint,
        oauthRelayBaseUrl: PUBLIC_CONFIG.oauthRelayBaseUrl,
        publishableKey: PUBLIC_CONFIG.publishableKey
      });
    }
  } catch (err) {
    cloud = null;
  }

  function fmt(n) {
    var v = Number(n);
    if (!isFinite(v) || v < 0) return null;
    try { return v.toLocaleString('zh-CN'); } catch (err) { return String(v); }
  }

  function paint(key, n) {
    var num = fmt(n);
    if (num === null) return false;
    counts[key] = Number(n);
    notes.forEach(function (el) {
      if (el.getAttribute('data-dl-note') !== key) return;
      el.classList.remove('is-error');
      el.removeAttribute('title');
      el.innerHTML = '累计下载 <b data-dl-count="' + key + '">' + num + '</b> 次';
    });
    return true;
  }

  function markUnavailable(key) {
    notes.forEach(function (el) {
      if (key && el.getAttribute('data-dl-note') !== key) return;
      el.classList.add('is-error');
      el.textContent = '下载统计暂不可用';
      el.title = '暂时无法连接云服务，下载不受影响';
    });
  }

  function markAllUnavailable() {
    keys.forEach(markUnavailable);
  }

  function parseCount(data) {
    var n = Array.isArray(data) ? data[0] : data;
    if (n && typeof n === 'object') {
      n = n.increment_download != null ? n.increment_download : n.count;
    }
    return n;
  }

  function loadCounts() {
    if (!cloud) { markAllUnavailable(); return; }
    Promise.resolve()
      .then(function () { return cloud.database.from(TABLE).select('product_key, count'); })
      .then(function (res) {
        if (!res || res.error) { markAllUnavailable(); return; }
        var rows = Array.isArray(res.data) ? res.data : [];
        var seen = {};
        rows.forEach(function (row) {
          if (!row || typeof row.product_key !== 'string') return;
          if (keys.indexOf(row.product_key) === -1) return;
          if (paint(row.product_key, row.count)) seen[row.product_key] = true;
        });
        keys.forEach(function (k) { if (!seen[k]) markUnavailable(k); });
      })
      .catch(function () { markAllUnavailable(); });
  }

  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[data-dl]') : null;
    if (!link) return;
    var key = link.getAttribute('data-dl');
    if (!KEY_RE.test(key || '') || keys.indexOf(key) === -1) return;
    if (!cloud) { markUnavailable(key); return; }
    var now = Date.now();
    if (lastHit[key] && now - lastHit[key] < THROTTLE_MS) return;
    lastHit[key] = now;
    Promise.resolve()
      .then(function () { return cloud.database.rpc(RPC, { p_key: key }); })
      .then(function (res) {
        if (!res || res.error) { markUnavailable(key); return; }
        if (!paint(key, parseCount(res.data))) markUnavailable(key);
      })
      .catch(function () { markUnavailable(key); });
  }, true);

  loadCounts();
})();
