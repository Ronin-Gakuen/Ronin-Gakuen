/* Ronin Gakuen — hata ayıklama kaydı (geliştirici paneli → "Hata ayıklama" sekmesi)
   Sayfa açılır açılmaz yüklenir; bu cihazda olan hataları, uyarıları ve başarısız ağ isteklerini bellekte tutar.
   - Hiçbir şey sunucuya GÖNDERİLMEZ (otomatik hata bildirimi ayrıdır: js/account.js, oturum başına en çok 5).
   - Son 40 kayıt sekme kapanana kadar sessionStorage'da kalır: sayfa yenilense de "yenilemeden hemen önce ne oldu" görülebilir.
   - "Hataları ekranda göster" açıksa (localStorage rg-debug-overlay = 1) her hata ekranın altında kısa bir şerit olarak görünür.
     Android uygulamasında tarayıcı konsolu olmadığından telefonda hata ayıklamak için kullanılır. Varsayılan kapalı. */
(function () {
  'use strict';
  if (window.RG_DEBUG) return;
  var MAX = 300, KEEP = 40, SKEY = 'rg-debug-log', t0 = Date.now();
  var log = [];
  try { log = JSON.parse(sessionStorage.getItem(SKEY) || '[]').map(function (e) { e.prev = 1; return e; }); } catch (e) { log = []; }
  var perf = { lcp: 0, cls: 0, longTasks: 0, longest: 0 };
  var counts = { error: 0, warn: 0, net: 0 };
  var saveT = 0;
  function save() {
    if (saveT) return;
    saveT = setTimeout(function () {
      saveT = 0;
      try { sessionStorage.setItem(SKEY, JSON.stringify(log.filter(function (e) { return !e.prev; }).slice(-KEEP))); } catch (e) { }
    }, 500);
  }
  function str(v) {
    if (v == null) return String(v);
    if (typeof v === 'string') return v;
    if (v instanceof Error) return (v.name || 'Error') + ': ' + v.message;
    try { return JSON.stringify(v); } catch (e) { return String(v); }
  }
  function add(level, msg, extra) {
    var e = { t: Date.now(), lv: level, msg: String(msg || '').slice(0, 500), page: (location.hash || '').slice(1, 80) };
    if (extra) e.x = String(extra).slice(0, 2000);
    log.push(e);
    if (log.length > MAX) log.splice(0, log.length - MAX);
    if (counts[level] != null) counts[level]++;
    save();
    if ((level === 'error' || level === 'net') && overlayOn()) overlay(e);
    return e;
  }
  function overlayOn() { try { return localStorage.getItem('rg-debug-overlay') === '1'; } catch (e) { return false; } }
  var box = null, hideT = 0;
  function overlay(e) {
    if (!document.body) return;
    if (!box) {
      box = document.createElement('div');
      box.id = 'rg-dbg-ov';
      box.setAttribute('role', 'status');
      box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483646;max-height:40vh;overflow:auto;' +
        'background:rgba(20,10,10,.94);color:#ffd7d0;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;border:1px solid #e25b45;' +
        'border-radius:8px;padding:6px 8px;white-space:pre-wrap;word-break:break-word';
      box.onclick = function () { box.remove(); box = null; };
      document.body.appendChild(box);
    }
    var line = document.createElement('div');
    line.textContent = '⚠ ' + new Date(e.t).toLocaleTimeString() + ' ' + e.lv.toUpperCase() + ' #' + e.page + ' — ' + e.msg;
    box.appendChild(line);
    while (box.childNodes.length > 6) box.removeChild(box.firstChild);
    clearTimeout(hideT);
    hideT = setTimeout(function () { if (box) { box.remove(); box = null; } }, 15000);
  }

  // Yakalanmamış hatalar ve reddedilen sözler
  addEventListener('error', function (ev) {
    var t = ev.target;
    if (t && t !== window && t.tagName) { // kaynak yüklenemedi (script, img, audio…)
      var src = t.src || t.href || '';
      if (t.tagName === 'SCRIPT' || t.tagName === 'LINK') add('error', 'Kaynak yüklenemedi: ' + t.tagName.toLowerCase(), src);
      return;
    }
    add('error', ev.message || 'Hata', (ev.error && ev.error.stack) || ((ev.filename || '') + ':' + (ev.lineno || 0) + ':' + (ev.colno || 0)));
  }, true);
  addEventListener('unhandledrejection', function (ev) {
    var r = ev && ev.reason;
    add('error', 'Yakalanmamış söz: ' + (r && (r.code || r.message) ? (r.code ? r.code + ' ' : '') + (r.message || '') : str(r)), r && r.stack);
  });
  addEventListener('securitypolicyviolation', function (ev) {
    add('warn', 'CSP engelledi: ' + ev.violatedDirective, ev.blockedURI);
  });

  // console.error / console.warn (asıl çıktı aynen kalır)
  ['error', 'warn'].forEach(function (k) {
    var orig = console[k];
    if (typeof orig !== 'function') return;
    console[k] = function () {
      try { add(k, Array.prototype.map.call(arguments, str).join(' ')); } catch (e) { }
      return orig.apply(console, arguments);
    };
  });

  // Başarısız ağ istekleri (fetch). İstek gövdesi ve başlıkları (oturum anahtarı vb.) KAYDEDİLMEZ; yalnız adres, durum ve süre.
  function cleanUrl(u) {
    try {
      var x = new URL(u, location.href);
      ['key', 'secret', 'token', 'oobCode', 'apiKey', 'access_token', 'idToken'].forEach(function (p) { if (x.searchParams.has(p)) x.searchParams.set(p, '…'); });
      return (x.origin === location.origin ? '' : x.origin) + x.pathname + x.search;
    } catch (e) { return String(u).slice(0, 200); }
  }
  if (window.fetch) {
    var of = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var method = (init && init.method) || (input && input.method) || 'GET';
      var s = Date.now();
      return of.apply(window, arguments).then(function (r) {
        if (!r.ok && r.type !== 'opaque' && r.status !== 304 && !(r.status === 404 && /\/audio\//.test(url))) add('net', method + ' ' + cleanUrl(url) + ' → ' + r.status, (Date.now() - s) + ' ms');
        return r;
      }, function (err) {
        add('net', method + ' ' + cleanUrl(url) + ' → ' + (err && err.name === 'AbortError' ? 'iptal' : 'ağ hatası'), (err && err.message) || '');
        throw err;
      });
    };
  }
  addEventListener('online', function () { add('info', 'Bağlantı geldi (online)'); });
  addEventListener('offline', function () { add('warn', 'Bağlantı koptu (offline)'); });

  // Başarım: LCP, CLS, uzun görevler
  try {
    new PerformanceObserver(function (l) { var es = l.getEntries(); if (es.length) perf.lcp = Math.round(es[es.length - 1].startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (e) { }
  try {
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (!e.hadRecentInput) perf.cls += e.value; }); }).observe({ type: 'layout-shift', buffered: true });
  } catch (e) { }
  try {
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { perf.longTasks++; perf.longest = Math.max(perf.longest, Math.round(e.duration)); }); }).observe({ type: 'longtask', buffered: true });
  } catch (e) { }

  window.RG_DEBUG = {
    t0: t0,
    log: log,
    perf: perf,
    counts: counts,
    add: add,
    clear: function () { log.length = 0; counts.error = counts.warn = counts.net = 0; try { sessionStorage.removeItem(SKEY); } catch (e) { } },
    overlay: function (on) {
      try { on ? localStorage.setItem('rg-debug-overlay', '1') : localStorage.removeItem('rg-debug-overlay'); } catch (e) { }
      if (!on && box) { box.remove(); box = null; }
    },
    overlayOn: overlayOn
  };
})();
