/* Ronin Gakuen — hesap sistemi ayarı
   Firebase konsolu → Proje ayarları (⚙️) → Genel → "Uygulamalarınız" → Web uygulaması (</>) → "SDK setup and configuration" → Config
   Oradaki değerleri aşağıya yapıştır. Boş bırakılırsa site hesapsız (misafir) modda çalışır.
   Not: Bu değerler gizli değildir; Firebase web uygulamalarında herkese açık olması normaldir. Güvenliği firestore.rules sağlar. */
window.RG_FIREBASE = {
  apiKey: "AIzaSyBEyJY9JyDJa-L0dcS3ZebGuJqnxXCuOwg",
  authDomain: "roningakuen.firebaseapp.com",
  projectId: "roningakuen",
  appId: "1:291623320624:web:05f89f880e67d3dc7881f5",
  // App Check (16 Ara 2026): Google Cloud → Fraud Defense anahtarı "Ronin Gakuen web (App Check)"; alan adları roningakuen.app, roningakuen.workers.dev.
  // Herkese açık site anahtarıdır (gizli değil). Firebase konsolunda App Check henüz ZORUNLU değil: önce ölçümler izlenir.
  appCheckSiteKey: "6LffcEguAAAAACJfe8EPVlmLztC8isUVH54CkMFx"
};
/* App Check (bot koruması): Firebase konsolu → App Check → Web uygulaması → reCAPTCHA Enterprise ile kaydet,
   verilen site anahtarını yukarıya appCheckSiteKey: "..." olarak ekle. Anahtar varsa js/appcheck.js yüklenir. */
if (window.RG_FIREBASE.appCheckSiteKey) document.write('<script src="js/appcheck.js"><\/script>');
