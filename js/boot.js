/* Ronin Gakuen — tüm modüller yüklendikten sonra ilk yönlendirme */
(function () {
  // Bir uygulama dosyası yüklenemediyse (ör. yayın sırasında 404 ya da ağ kesintisi; mastery.js gelmeyince
  // ilerleme sayfası "A.isLearned is not a function" verir) yarım uygulamayla devam etme: sayfayı bir kez yenile.
  const bad = window.RG_BAD || [], k = 'rg-heal';
  if (bad.length && navigator.onLine !== false) {
    let last = 0; try { last = +sessionStorage.getItem(k) || 0; } catch (e) { }
    if (Date.now() - last > 60000) {
      try { sessionStorage.setItem(k, Date.now()); } catch (e) { }
      console.warn('Yüklenemeyen dosyalar, sayfa yenileniyor:', bad);
      location.reload(); return;
    }
  }
  window.APP.route();
})();
