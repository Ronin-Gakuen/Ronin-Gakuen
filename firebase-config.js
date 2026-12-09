/* Ronin Gakuen — hesap sistemi ayarı
   Firebase konsolu → Proje ayarları (⚙️) → Genel → "Uygulamalarınız" → Web uygulaması (</>) → "SDK setup and configuration" → Config
   Oradaki değerleri aşağıya yapıştır. Boş bırakılırsa site hesapsız (misafir) modda çalışır.
   Not: Bu değerler gizli değildir; Firebase web uygulamalarında herkese açık olması normaldir. Güvenliği firestore.rules sağlar. */
window.RG_FIREBASE = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  appId: ""
};
