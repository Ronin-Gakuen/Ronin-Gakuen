# DEVAM — Android uygulaması (yerel / Capacitor)

Son güncelleme: 15 Aralık 2026. Bu dosya her aşamanın sonunda güncellenir; bir sonraki oturum buradan devam eder.

## Durum özeti

| Sürüm | Play kapalı test | Not |
|---|---|---|
| 2.0.0 (versionCode 3) | Yayınlandı, **açılışta çöküyordu** | R8 küçültmesi WorkManager sınıfını siliyordu |
| 2.0.1 (versionCode 4) | Yayınlandı (14 Aralık) | Çökme düzeltildi; kullanıcı telefonunda açıldığını doğruladı |
| 2.0.2 (versionCode 5) | Play'e yüklendi, **incelemeye gönderilmedi** | Kullanıcı önce önizlemeyi görmek istedi |

- Site değişiklikleri [PR 28](https://github.com/Ronin-Gakuen/Ronin-Gakuen/pull/28)'de, **ana dala alınmadı** (onay bekliyor). Uygulama siteyi
  roningakuen.app'ten açtığı için giriş ekranı, kayma ve reklam değişiklikleri PR birleşince uygulamaya da gelir.
- Play Console'da **Yönetilen yayın açık**: Google onaylasa da sürüm "Yayınla"ya basılınca yayına girer.

## Bu aşamada yapılanlar (PR 28)

1. Açılış çökmesi: `minifyEnabled false` (2.0.1).
2. Açılış logosu vektör çizim (`mobile/android/app/src/main/res/drawable/splash_icon.xml`), 2.0.2 ile gelir.
3. Google ile giriş (`js/native.js`): önce alttan hesap listesi, hesap seçilmeden "iptal" dönerse standart pencere; başarısızlıkta
   ekranda kısa neden: "Bir hata oluştu (google: …)".
4. Giriş ekranı (uygulamada): tanıtım yazısı gizli, e-posta formu "E-posta ile giriş" düğmesiyle açılır; üstteki "Giriş yap"
   (`#userchip`) giriş ekranında gizli (web dahil).
5. Yatay kayma: `html{overflow-x:clip}` (web dahil). Uygulamada yakınlaştırma, dokunma vurgusu ve kenar esnemesi kapalı.
6. Ticari özellikler (kullanıcının ek talimatı):
   - **Premium satın alma geçici olarak kapalı** (`js/premium.js` → `PURCHASES_OPEN = false`). Mevcut Premium hakları korunur
     (Firestore'dan okunur, "Satın alımları geri yükle" çalışır).
   - **Gerçek reklam yayını yok**: AdMob `test: true` (yalnız Google test reklamları), AdSense ödüllü reklam `rewarded: false`,
     AdSense görüntülü reklam birimi boş (`slot: ''`). Geçiş reklamı kodu hazır ama kapalı (`interstitialOn: false`).
   - Banner ile alt menü arasında 8 px boşluk (yanlışlıkla dokunmaya karşı). Ders, alıştırma ve sınavda reklam yok.
7. Test altyapısı: `.github/workflows/android-test.yml` + `tools/android-probe.py`: emülatörde uygulamayı açar, WebView'a bağlanır,
   giriş, kayma ve reklam durumunu ölçer, ekran görüntüsü alır (taslak GitHub Release'e `probe.zip`).

## Ne test edildi, ne edilmedi

- **Emülatörde test edildi (Android 14, WebView 113, Google hesabı yok):** uygulama açılıyor ve çökmüyor; yerel köprü ve tüm
  eklentiler yüklü; yatay kaydırma yok (giriş, ana sayfa, kelimeler, kana); giriş ekranının yeni hâli; açılış logosu net;
  test banner'ı ana sayfada görünüyor; Google girişi yerel yoldan çalışıyor ("No credentials available": emülatörde hesap yok).
- **Fiziksel cihazda (kullanıcı):** 2.0.1 açılıyor (kullanıcı bildirdi). Logo bulanıktı, Google girişi "pencere kapatıldı" diyordu,
  giriş ekranı kayıyordu: bunlar 2.0.2 / PR 28 ile düzeltildi ama **fiziksel cihazda henüz denenmedi**.
- **Test edilemedi:** Google ile girişin gerçek bir hesapla tamamlanması, Premium satın alma (kapalı), geçiş reklamı (kapalı),
  ödüllü reklam akışı.

## Bilinen sorunlar

- Google girişinin telefondaki asıl nedeni kesin değil; yeni sürümde hata olursa ekrandaki "(google: …)" metni nedeni gösterir.
- Emülatörün eski WebView'ında (113) düğmeler stilsiz görünüyor; güncel telefonlarda sorun yok, ama eski WebView desteği incelenebilir.
- Küçük ekranlarda (320×616) giriş ekranı 12 px taşıyor.

## Sonraki adımlar

1. Kullanıcı onayıyla PR 28'i ana dala al, 2.0.2'yi incelemeye gönder, onaylanınca Play Console'da "Yayınla".
2. Kullanıcı telefonda Google girişini denesin; hata olursa "(google: …)" metnine göre düzelt.
3. Satıcı (ödeme) profili açılınca abonelikleri oluştur, `PURCHASES_OPEN = true`.
4. Reklam onayları ve üretim koşulları tamamlanınca: `RG_ADMOB.test = false`, istenirse `interstitialOn = true`, AdSense `slot`.

## Önemli bilgiler

- Paket: `app.roningakuen.twa`; yükleme anahtarı proje dosyalarında `android-imza/` (şifresi orada, depoda değil).
- Derleme: GitHub Actions `android.yml` imzasız AAB üretir → yerelde `jarsigner` ile imzalanır → Play Console'a yüklenir.
- AdMob uygulama `ca-app-pub-5641713458682248~4843272608`; birimler: banner `/1060453619`, ödüllü `/1196184986`, geçiş `/9389856427`.
- Google OAuth (Firebase projesi `roningakuen`): Web istemcisi + Android istemcileri (Play imza SHA-1 76:14:…, yükleme SHA-1 A0:0A:…).
