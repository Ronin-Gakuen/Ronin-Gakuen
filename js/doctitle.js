/* Ronin Gakuen — sekme başlığı.
   Her sayfa değişiminde sekme başlığını o sayfanın başlığına göre yazar ("N4 kelimeleri (668) · Ronin Gakuen").
   Başlık yoksa ya da yalnız "Ronin Gakuen" ise genel başlık kullanılır. Genel başlık arayüz diline göre seçilir
   (önceden İngilizce arayüzde yalnız "Japonca" kelimesi değişiyor, "Japanese öğren" gibi karışık bir başlık çıkıyordu). */
(function () {
  const A = window.APP; if (!A || !A.route) return;
  const ui = (A.S && A.S.settings && A.S.settings.ui) || 'tr';
  const TR = 'Ronin Gakuen · Japonca öğren (JLPT N5–N1)';
  const EN = 'Ronin Gakuen · Learn Japanese (JLPT N5–N1)';
  const D = (window.JD && JD.i18nUI) || {};
  const base = ui === 'tr' ? TR : ((D[ui] && D[ui][EN]) || EN);
  // Başlıktaki emoji ve süs işaretlerini at; çok uzunsa kısalt
  const clean = s => String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
  function set() {
    // Bugün sayfasının ilk başlığı "sıradaki ders" kartıdır; orada genel başlık daha doğru
    const r = A.rt ? A.rt((location.hash || '').slice(1)) : '';
    if (!r || r === 'bugun' || r === 'today') { if (document.title !== base) document.title = base; return; }
    const h = document.querySelector('#view h1, #view h2');
    let t = h ? clean(h.textContent) : '';
    if (t.length > 60) t = t.slice(0, 57).trim() + '…';
    const next = t && t !== 'Ronin Gakuen' ? t + ' · Ronin Gakuen' : base;
    if (document.title !== next) document.title = next;
  }
  const r0 = A.route;
  A.route = function () { const o = r0.apply(this, arguments); setTimeout(set, 80); return o; };
  document.title = base;
  setTimeout(set, 300);
  // 16 Ara: bazı sayfalar (N4–N1 dersleri, seviye sınavları, Seviyeler) verisini sonradan yükleyip başlığı geç yazar;
  // 80 ms sonra okunan başlık önceki sayfanınki kalıyordu ("N1 dersleri" sekmesinde sınav sayfası). Görünüm değişince yeniden bak.
  const view = document.querySelector('#view');
  if (view && window.MutationObserver) { let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(set, 120); }).observe(view, { childList: true, subtree: true }); }
})();
