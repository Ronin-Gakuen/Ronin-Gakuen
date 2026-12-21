/* Ronin Gakuen — içerik çeviri katmanı (veri düzeyi).
   Arayüz dili Türkçe değilse:
   1) Kelime ve kanji kayıtlarında İngilizce anlam (en) varsa gösterilen anlam (tr) olarak kullanılır; Türkçesi trTR'de saklanır.
   2) data/l10n/<dil>/<anahtar>.js dosyalarındaki çeviriler veri nesnelerine uygulanır. Her kayıt [kaynak Türkçe, çeviri]
      biçimindedir; çeviri yalnız alandaki metin kaynakla birebir aynıysa uygulanır (ders metni sonradan değişirse
      eski çeviri yanlış yere düşmez, Türkçesi görünür).
   Veri dosyalarından SONRA, core.js'den ÖNCE yüklenir. */
(function () {
  const W = window; W.JD = W.JD || {};
  let ui = 'tr';
  // arayüz dili cihaz ayarıdır (rg-ui): hesapla girince de aynı dil kalır
  // Henüz seçilmemişse sistem/tarayıcı diline bakılır: Türkçe ise Türkçe, başka her dilde İngilizce.
  const sysUi = () => { try { const n = navigator, l = (n.languages && n.languages[0]) || n.language || n.userLanguage || ''; return /^tr\b/i.test(l) ? 'tr' : 'en'; } catch (e) { return 'en'; } };
  try { ui = localStorage.getItem('rg-ui') || ''; if (!ui) { const s = JSON.parse(localStorage.getItem('jpn-defter-v1') || '{}'); ui = (s.settings && s.settings.ui) || sysUi(); } localStorage.setItem('rg-ui', ui); } catch (e) { ui = ui || sysUi(); }
  if (ui !== 'tr' && ui !== 'en') ui = 'en';   // şimdilik yalnız tr/en seçilebilir (core.js ile aynı kural)
  const L = W.RG_L10N = { ui, packs: {} };
  JD.L10N = JD.L10N || {};
  const done = new WeakMap();
  // yol "lessons.0.sec.2.t" -> nesnede ilgili alan
  function setPath(root, path, src, val) {
    const ks = path.split('.'); let o = root;
    for (let i = 0; i < ks.length - 1; i++) { if (o == null) return false; o = o[ks[i]]; }
    const last = ks[ks.length - 1];
    // dizi/nesne alanı (ör. beklenen cevaplar kp) bütün olarak değiştirilebilir: kaynakla yapıca aynıysa
    if (o == null) return false;
    if (o[last] !== src && !(src && typeof src === 'object' && JSON.stringify(o[last]) === JSON.stringify(src))) return false;
    o[last] = val; return true;
  }
  L.apply = function (key, root) {
    if (ui === 'tr' || !root) return 0;
    const pack = (JD.L10N[ui] || {})[key]; if (!pack) return 0;
    const seen = done.get(root) || new Set(); if (seen.has(key)) return 0; seen.add(key); done.set(root, seen);
    let n = 0; for (const [p, pair] of Object.entries(pack)) if (setPath(root, p, pair[0], pair[1])) n++;
    L.packs[key] = n; return n;
  };
  // kelime/kanji: İngilizce anlamı göster
  L.swapMeanings = function (arr) {
    if (ui === 'tr' || !arr) return;
    for (const x of arr) if (x && x.en && x.trTR === undefined) { x.trTR = x.tr || ''; x.tr = x.en; }
  };
  // tembel yüklenen çeviri dosyası (seviye verileri, radikaller)
  L.load = function (key) {
    if (ui === 'tr') return Promise.resolve();
    if ((JD.L10N[ui] || {})[key]) return Promise.resolve();
    return new Promise(res => { const s = document.createElement('script'); s.src = `data/l10n/${ui}/${key}.js`; s.onload = res; s.onerror = res; document.head.appendChild(s); });
  };
  // N5 ve açılışta yüklü veriler: çeviri dosyasını eşzamanlı yükle (core.js'den önce hazır olsun)
  if (ui !== 'tr') document.write(`<script src="data/l10n/${ui}/n5.js"><\/script><script src="data/l10n/${ui}/common.js"><\/script>`);
})();
