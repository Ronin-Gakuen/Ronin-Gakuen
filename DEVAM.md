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

# DEVAM — Bugün sayfası: akıllı öğrenme merkezi

Son güncelleme: 15 Aralık 2026. Bu dosya her aşamanın sonunda güncellenir; bir sonraki oturum buradan devam eder.
(Android çalışmasının DEVAM notları PR 28'in dalında; iki PR birleşince bu iki bölüm aynı dosyada alt alta durmalı.)

## Durum

- Dal: `claude/project-thread-stv194`, ana dal (`main`) üzerine kuruldu. PR açıldı, **ana dala alınmadı** (kullanıcı onayı bekleniyor).
- Veri modeli, Firebase, XP/ryo/seri/rozet hesapları **değişmedi**. Yeni kayıt alanı yok; yalnız sekmeye özel geçici not
  (`sessionStorage['rg-hub-snap']`: göreve gitmeden önceki XP) tutuluyor.

## Bu aşamada yapılanlar

1. `js/hub.js` (yeni): Bugün sayfası N5 ve N4–N1 için tek merkezde.
   - **Günün ana görevi** gerçek verilerden seçilir, öncelik sırası:
     ilk kez gelen → günü bitirmiş (kapanış) → bugün zorlanıyor (bugün ≥12 cevap, doğruluk <%60) → tekrarlar birikmiş (≥10; tekrar bloğu
     bugün yapıldıysa ≥40) → N5'te hiragana oturmamış (46 temel harfin %80'i kutu 2+ değilse) → sınav günü → programın ana konusu
     (son tamamlanan ders, gecikme ve önceki deneme bilgisiyle) → programda kalan bloklar (dinleme zayıfsa önce dinleme) → tekrarlar.
   - **Günün programı**: mevcut N5 (`js/plan.js`) ve N4–N1 (`js/lvplan.js`) blokları aynen; görev sayısı, kalan dakika, yüzde.
     Bekleyen tekrar yokken "tekrar", ses yokken "dinleme" bloğu "bugün gerek yok" olarak gösterilir. Tek kırmızı düğme ana görevde.
   - **Öneriler** (en fazla 3, ana görevle ya da programdaki bloklarla aynı yere gidenler çıkarılır): yaklaşan haftalık sınav,
     geçilemeyen haftalık sınav (en zayıf alanıyla), yarım kalan ders, 3+ gündür bekleyen tekrarlar, zorlanılan kanji/kelimeler,
     dinleme/okuma eksikleri, yolculukta sıradaki adım.
   - **Geri bildirim**: Bugün'den bir göreve gidip dönünce `+XP · +ryo`, ilerleme çubuğunun eski değerden yeni değere ilerlemesi,
     tamamlanan bloğun vurgusu, yeni rütbe ve "Sıradaki:" ana görev.
   - **Maskot (Kitsu)** yalnız gün başında, hedef bitince, zorlanınca ve yeni rütbede. Rozet kutlaması mevcut sistemde (`A.celebrate`).
   - Seri yalnız "Bugünkü hedef" kartında küçük bağlantı (profile gider); XP/rütbe yalnız kazanım anında. Profil sayfası değişmedi.
2. Küçük dışa açmalar (davranış değişmedi): `A.runPlanBlock` (`js/app.js`), `A.lvPlanDay / lvRunBlock / lvMarkBlock / lvAdvanceDay`
   (`js/lvplan.js`, `runBlock`'a isteğe bağlı dönüş adresi), `A.statusParts` (`js/today.js`), `A.backupNote` (`js/ui.js`).
3. Stil (`index.html` sonu): mevcut renk değişkenleri (`--red`, `--paper`, `--ok`…) ve bileşenler (`.btn`, `.bar`, `.tile`, `.notice`) kullanıldı.
   Telefonda tek sütun (ana görev ilk ekranda); 1180 px üstü iki sütun; 1024–1279 px arası yan menü yalnız simgeler (ad ipucu olarak).
4. `sw.js` dosya listesine `js/hub.js` eklendi (çevrimdışı çalışma).

## Ne test edildi, ne edilmedi

**Yerel sunucuda, Playwright + Chromium (masaüstü tarayıcı motoru) ile test edildi:**
- Senaryolar: yeni kullanıcı, N5 orta düzey, N3 (ileri), 192 tekrar bekleyen, bugün zorlanan, günü bitirmiş; hepsi misafir hesapla.
- Gerçek tıklamayla: ana görev düğmesi (tekrar oturumu, Ders 1.1, N3 dersi, pekiştirme), program blokları (N5 kelime, N3 günlük sınav,
  N3 kelime dojo'su açılıyor), öneri bağlantısı (#week-1), seviye düğmesi, "Yarının konusuna geç" (program bir gün ilerledi).
- Oturum bitince Bugün'e dönüş, XP kazanımı (+30 XP · +3 ryo), ilerleme %0 → %16, tamamlanan bloğun işaretlenmesi.
- Görünümler: 360, 390, 768, 1024, 1366, 1440 px; açık/koyu tema; Türkçe/İngilizce; yatay taşma yok; sayfa hatası yok.
- Diğer sayfalar bozulmadı: Program (N5 ve N3), N3 program günü bloğu, Yolculuk, İlerleme, Dersler, Kana, Ayarlar, Profil.
- "Android WebView" yalnız **benzetim**: Pixel 7 ekranı + uygulamanın kullanıcı aracısı + alt banner payı. Gerçek uygulamada/emülatörde denenmedi.

**Test edilemedi:**
- Giriş yapmış kullanıcı (bu ortamda Firebase girişi yapılamıyor). Kod yolu aynı; fark yalnız yedek notunun gizlenmesi.
- Fiziksel Android cihaz ve gerçek WebView.
- Dojo (yolculuk tarzı) oturumunun sonuna kadar gidilmesi (tüm cevapların doğru olmasını istiyor); dönüş adresi kodda `#today`.

## Bilinen sorunlar / notlar

- Program blok başlıkları (ör. "Kana ve kanji tekrarı", "Yeni ders") `js/plan.js`'ten geldiği için İngilizce arayüzde de Türkçe kalıyor (eskiden de böyleydi).
- Selamlama saati cihaz saatine göre ("Günaydın", "İyi akşamlar"…).
- Hikâye kartı (Kitsune'nin Yolu) sayfanın en altında, olduğu gibi.

## Sonraki adımlar

1. Kullanıcı önizlemeyi onaylarsa PR'ı ana dala al.
2. Ortak tasarım sistemi (ek talimat madde 3): Bugün'deki kart/düğme/liste stillerini (`.hub-*`, `.hplan`, `.hs-item`) ortak bileşenlere
   çevirip Program, Dersler, Yolculuk sayfalarına aşamalı uygula.
3. Program blok başlıklarının İngilizce çevirisi.
4. Fiziksel telefonda (Android uygulaması) Bugün sayfasını kontrol et.
