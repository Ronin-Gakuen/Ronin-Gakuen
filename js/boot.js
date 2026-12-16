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
  // Paylaşılan bir bağlantıyla (ör. #lesson-1-2, #lv-n4-vocab) ilk kez gelen kişi giriş ekranı yerine doğrudan o içeriği görsün:
  // misafir modunu kendiliğinden aç (ilerleme bu cihazda kalır, hesap açınca aktarılabilir). Ana sayfa, Bugün ve hesap/giriş
  // sayfaları için giriş ekranı eskisi gibi çıkar. Giriş yapmış kullanıcıyı etkilemez (misafir işareti yalnız oturum yokken okunur).
  try {
    const A = window.APP, h = A.rt ? A.rt((location.hash || '').slice(1)) : (location.hash || '').slice(1);
    const authish = /^(|today|bugun|login|giris|reset-password|sifre-yenile|account|hesap)$/.test(h) || /[?&](mode|oobCode)=/.test(location.search) || /rg-tasi=/.test(location.hash);
    if (!authish && !localStorage.getItem('rg-guest')) {
      localStorage.setItem('rg-guest', '1');
      sessionStorage.setItem('rg-deeplink', '1');
    }
  } catch (e) { }
  // Oturum durumu (Firebase, js/account.js) hazır olunca işaretle. Hazır olmadan yapılan bir yönlendirme giriş yapmış kişiyi de
  // "oturum yok" sanıp giriş ekranına atıyordu (16 Ara: hızlı açılıştan sonra betikler oturumdan önce bitiyor). js/authfirst.js
  // o aradaki yönlendirmeleri bekletir, js/shell.js açılış perdesini oturum gelene kadar tutar. En geç 6 sn sonra hazır sayılır.
  if (!window.RG_AUTH_OK) {
    const ok = () => { if (!window.RG_AUTH_OK) { window.RG_AUTH_OK = 1; window.dispatchEvent(new Event('rg-auth-ok')); } };
    if (!window.APP.accountsOn) ok();
    else { window.addEventListener('rg-auth-ready', ok, { once: true }); setTimeout(ok, 6000); }
  }
  window.APP.route();
  // Uygulama dosyaları artık önbellekten anında açılıyor (sw.js). Yeni sürüm yayınlanınca yeni service worker arka planda iner;
  // kullanıcı henüz hiçbir şeye dokunmadan devreye girerse sayfayı bir kez sessizce yenile (hızlı internette yeni sürüm hemen gelir).
  // Dokunduysa yarıda kesmeyiz: yeni sürüm bir sonraki açılışta gelir.
  try {
    const sw = navigator.serviceWorker; if (sw && sw.controller) {
      let touched = false; const t0 = Date.now();
      ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { touched = true; }, { once: true, capture: true }));
      sw.addEventListener('controllerchange', () => { if (!touched && Date.now() - t0 < 15000) location.reload(); });
    }
  } catch (e) { }
})();
