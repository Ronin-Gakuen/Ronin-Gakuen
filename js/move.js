/* Ronin Gakuen — adres taşıma köprüsü (roningakuen.app)
   Site https://roningakuen.app adresine taşındı. Tarayıcıdaki ilerleme (localStorage) adrese bağlı olduğu için eski
   adreste (ronin-gakuen.github.io, workers.dev) kalan misafir ilerlemesi kendiliğinden yeni adrese geçmez. Bu dosya:
   1) Eski adreste: ilerleme anahtarlarını toplar, sıkıştırır ve adresin # kısmında (sunucuya gitmez) yeni adrese taşır.
   2) Yeni adreste: # içindeki paketi açar, kaydeder (var olan ilerlemenin üstüne körü körüne yazmaz) ve sayfayı yeniler.
   core.js localStorage'ı yüklenirken okuduğu için bu dosya ondan ÖNCE yüklenmelidir. */
(function () {
  'use strict';
  var NEW = 'https://roningakuen.app';
  var OLD_HOSTS = ['ronin-gakuen.github.io', 'ronin-gakuen.roningakuen.workers.dev'];
  var TAG = 'rg-tasi=';
  var MAIN = 'jpn-defter-v1'; // misafir ilerlemesi (core.js GUEST)
  var host = location.hostname;

  // Taşınacak anahtarlar: ilerleme + arayüz tercihleri. Hesap önbellekleri (rg-u-*) buluttan yeniden gelir; geliştirici
  // ve tek seferlik anahtarlar taşınmaz.
  function wanted(k) {
    if (k.indexOf('jpn-') === 0) return true;
    if (k.indexOf('rg-') !== 0) return false;
    return !/^rg-(u-|dev|elink|heal|tasi)/.test(k);
  }
  function b64u(bytes) {
    var s = '', i; for (i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(t) {
    t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '=';
    var s = atob(t), a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a;
  }
  function pipe(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function pack(obj) {
    var raw = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === 'function') return pipe(raw, new CompressionStream('gzip')).then(function (z) { return 'z' + b64u(z); });
    return Promise.resolve('j' + b64u(raw));
  }
  function unpack(t) {
    var kind = t.charAt(0), bytes = unb64u(t.slice(1));
    var p = kind === 'z' ? pipe(bytes, new DecompressionStream('gzip')) : Promise.resolve(bytes);
    return p.then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
  }
  function hide() { try { document.documentElement.style.visibility = 'hidden'; } catch (e) { } }
  function progressOf(raw) {
    try {
      var s = JSON.parse(raw); if (!s) return { has: false, upd: 0 };
      var has = Object.keys(s.items || {}).length > 0 || (s.tests || []).length > 0 ||
        Object.keys((s.lv && s.lv.N5 && s.lv.N5.les) || {}).length > 0;
      return { has: has, upd: +s.upd || 0 };
    } catch (e) { return { has: false, upd: 0 }; }
  }

  // 1) Eski adres: yeni adrese git, misafir ilerlemesini de götür
  if (OLD_HOSTS.indexOf(host) >= 0) {
    hide();
    var hash = location.hash || '', data = {}, n = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (wanted(k)) { data[k] = localStorage.getItem(k); n++; } } } catch (e) { }
    var go = function (frag) { location.replace(NEW + '/' + (frag || hash)); };
    if (!n) { go(); return; }
    pack({ v: 1, from: host, at: Date.now(), data: data })
      .then(function (p) { go('#' + TAG + p + '&git=' + encodeURIComponent(hash.slice(1))); })
      .catch(function () { go(); });
    return;
  }

  // 2) Yeni adres: gelen paketi kaydet
  if (location.hash.indexOf('#' + TAG) !== 0) return;
  hide();
  var rest = location.hash.slice(1 + TAG.length), amp = rest.indexOf('&git=');
  var payload = amp >= 0 ? rest.slice(0, amp) : rest;
  var back = amp >= 0 ? decodeURIComponent(rest.slice(amp + 5)) : '';
  // Yalnız # değişirse sayfa yenilenmez; core.js eski (boş) durumla açık kalırdı. Adresi düzeltip gerçekten yenile.
  var done = function () { try { history.replaceState(null, '', '/' + (back ? '#' + back : '')); } catch (e) { } location.reload(); };
  unpack(payload).then(function (pkg) {
    var data = (pkg && pkg.data) || {};
    Object.keys(data).forEach(function (k) {
      if (!wanted(k) || typeof data[k] !== 'string') return;
      var cur = null; try { cur = localStorage.getItem(k); } catch (e) { }
      if (k === MAIN && cur) {
        // İki adreste de ilerleme varsa: daha yeni olan kalır, öteki silinmez, yedek olarak saklanır
        var a = progressOf(cur), b = progressOf(data[k]);
        if (a.has && b.has && a.upd >= b.upd) { try { localStorage.setItem(k + '-tasima-yedek', data[k]); } catch (e) { } return; }
        if (a.has) { try { localStorage.setItem(k + '-tasima-yedek', cur); } catch (e) { } }
        try { localStorage.setItem(k, data[k]); } catch (e) { }
        return;
      }
      if (cur === null) { try { localStorage.setItem(k, data[k]); } catch (e) { } }
    });
  }).catch(function (e) { console.warn('Taşıma paketi okunamadı:', e); }).then(done, done);
})();
