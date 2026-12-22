/* Yakalanmayan giriş hataları için son çare bildirim (22 Ara).
   Görüldü: bazı giriş hataları (ör. Google/Firebase yardımcı sayfasına erişim engeli) hiçbir ekranda
   görünmüyordu — promise reddi hiçbir try/catch'e düşmüyordu. js/account.js kaynaksız olduğu için
   değiştirilmiyor (CLAUDE.md); bu dosya onun dışında, genel bir ağ olarak çalışır: Firebase/hesap
   hatası (kod "auth/" ile başlıyor ya da Firestore/FirebaseError) kaçarsa en azından bir toast gösterir,
   kullanıcıya ham hata kodunu da verir (ör. "(auth/requests-from-referer-...)") ki tekrar ettiğinde
   hangi durum olduğu anlaşılsın. Giriş ekranındaki kendi hata kutusu (#a-err) zaten çalışan hataları
   gösteriyor; bu sadece ondan kaçanlar için. */
(function () {
  'use strict';
  const A = window.APP;
  if (!A) return;
  const T = (tr, en) => (A.T ? A.T(tr, en) : tr);
  let last = 0;
  window.addEventListener('unhandledrejection', (e) => {
    const r = e && e.reason;
    const code = r && typeof r.code === 'string' ? r.code : '';
    if (!/^auth\//.test(code) && r && r.name !== 'FirebaseError') return;
    // Giriş ekranı kendi kutusunda zaten gösteriyor olabilir; aynı anda ikinci bir bildirimle boğmayalım
    const now = Date.now();
    if (now - last < 4000) return;
    last = now;
    const msg = T('Giriş yapılamadı, bağlantını kontrol edip tekrar dene.', "Couldn't sign in; check your connection and try again.");
    if (A.toast) A.toast(msg + (code ? ' (' + code + ')' : ''));
    console.error('[auth]', r);
  });
})();
