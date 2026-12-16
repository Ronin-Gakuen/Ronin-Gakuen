# Ronin Gakuen

Bu dosya her Claude oturumunda ve her skill'de (SEO, içerik, fiyatlandırma, tasarım, kod incelemesi…) bağlam olarak okunur.
Sahibi emir; Türkçe yazar, Türkçe ve sade (teknik olmayan) cevap ister. Commit ve PR açıklamaları Türkçe.

## Ürün
- **Ne:** JLPT N5–N1 için ücretsiz Japonca okulu. Hiraganadan N1'e dersler, kana, kanji, kelime, okuma, dinleme,
  haftalık ve deneme sınavları, aralıklı tekrar, günlük program ("Bugün" sayfası), öğrenme yolu ("Yolculuk") ve
  "Kitsune'nin Yolu" hikâyesi (tilki çırak Kon ve yokai karakterler, `KARAKTERLER.md`).
- **Kime:** Japonca öğrenen Türkçe ve İngilizce konuşanlar, sıfırdan başlayanlardan N1'e. Açıklamalar Türkçe/İngilizce;
  Google Play mağaza metni 15+ dilde.
- **Nerede:** web https://roningakuen.app (hesapsız ve çevrimdışı da çalışır, PWA) + Android uygulaması (Google Play,
  paket `app.roningakuen.twa`, şu an kapalı testte; üretim başvurusu ~29 Aralık 2026).
- **Oyunlaştırma:** puan (arayüzde "XP" denmez), ryo (oyun parası), seri, başarımlar, rütbeler (Çırak, Ashigaru,
  Samuray, Hatamoto, Daimyo, Şogun; her biri I–III), haftalık sıralama, karakter avatarları.
- **Gelir:** Premium abonelik (`premium_monthly`, `premium_yearly`; satın alma şu an KAPALI, `js/premium.js`
  `PURCHASES_OPEN = false`) ve reklam. **16 Ara 2026'dan beri gerçek reklam açık** (`js/ads.js`): Android'de AdMob
  (alt banner, seyrek geçiş reklamı, isteğe bağlı ödüllü "seri koruma"), web'de AdSense otomatik sayfa içi banner
  (site onayı bekleniyor; yer paylaşımlı biçimler ve otomatik optimizasyon kapalı; AB izin mesajı yayında).
  Kurallar: reklam yalnız sakin sayfalarda (ALLOW listesi); ders, alıştırma, sınav, topluluk ve Premium'da yok; yeni
  kullanıcı ilk dersini bitirene ya da 24 saat geçene kadar reklam görmez; geçiş reklamı her 3 bitmiş dersten sonra
  en fazla bir, aralarında ≥6 dk, günde ≤3, yalnız sonuç ekranından çıkarken. Yeni reklam yeri eklemek onay ister.
- **Topluluk:** Discord sunucusu "Ronin Kitsune", https://discord.gg/twDwBMMAqx (sitede `#community`). Discord logosu
  kullanılmaz. Paylaşımlarda imza "Ronin Gakuen Ekibi/Team".
- Marka dili: samuray/okul teması, kırmızı-kâğıt paleti, maskot Kitsu (tilki). Görseller özgün olmalı; başka anime,
  oyun ya da markaya benzememeli.

## Mimari
- **Derleme adımı yok.** Düz HTML/CSS/JS. Tek sayfa `index.html`; ~50 `<script>` sırayla yüklenir (sıra önemli).
  Global nesne `window.APP` (kodda `A`), kullanıcı durumu `A.S` (localStorage + giriş yapmışsa Firestore).
- Rotalar hash ile: adres çubuğu İngilizce (`#today`, `#lesson-1-2`, `#lv-n4-vocab`), kod içi adlar Türkçe
  (`bugun`, `ders-`, `kelime`). Çeviri `js/core.js` → `A.rt()` / `A.enHash()`.
- `js/`: `core.js` (durum, kayıt, tekrar), `app.js` (N5), `levels.js` (N4–N1), `hub.js` + `today.js` (Bugün),
  `path.js` (Yolculuk), `learn.js` + `titles.js` (yeterlilik, rütbe), `league.js` (sıralama), `nav.js` + `layout.js`
  (menü, sayfa yerleşimi), `ads.js`, `premium.js`, `native.js` (Android köprüsü), `remind.js` (isteğe bağlı çalışma hatırlatıcıları; Android'de yerel bildirim; yerel saate göre günde genelde 1–2, en fazla 3; 3. yalnız seri/dostluk serisi uyarısı), `rate.js` (Play puan isteği: seyrek ve şartlı; paylaş düğmesi),
  `metrics.js` (kimliksiz günlük sayaçlar → `/api/m`, kişisel veri yok; geliştirici paneli → Kullanım), `feedback.js`, `community.js`.
- **`js/account.js` kaynaksız, küçültülmüş Firebase paketi:** yalnız küçük nokta düzeltmesi, yeniden yazılmaz.
- `data/`: içerik (n5-*, lv-n1..n4-*, `story.js`, i18n). İçerik ve ilerleme verisi onaysız değişmez.
- `css/`: `ds.css` tasarım sistemi (`--rg-*` değişkenleri, ortak bileşenler) + `shell`, `nav`, `layout`, `pages`,
  `gamify`, `interiors`. Yeni stil önce mevcut değişken ve bileşenleri kullanır.
  Kırılımlar: telefon ≤760 px, tablet 761–1023, masaüstü ≥1024. Açık + koyu tema.
- **Worker** (`worker/`, Cloudflare Workers, `wrangler.jsonc`): statik dosyaları sunar, yalnız `/api/*` koda gider
  (`/api/auth-email`, `/api/feedback`, `/api/play/*` Premium, `/api/lg/*` sıralama/puan/ryo, `/api/m` kimliksiz sayaçlar). Gizli anahtarlar
  (`FIREBASE_SA`, `RESEND_KEY`, `PLAY_RTDN_SECRET`) Cloudflare panelinden eklenir. Puan/ryo tablosunun tek kaynağı
  `worker/economy.js`; `node tools/gen-league-data.mjs` ile `js/economy.js` üretilir.
- **Firebase** projesi `roningakuen` (Auth + Firestore). `firebase-config.js` herkese açık; güvenlik `firestore.rules`.
- **Android** (`mobile/`, Capacitor) canlı siteyi açar: `main`'e giren her web değişikliği uygulamaya da anında gider.

## Değişiklik yaparken
- JS/CSS dosyası eklenir ya da değişirse `sw.js` içindeki `CACHE` sürümünü artır (`ronin-gakuen-YYYYMMDDHHMM`),
  yeni dosyayı `FILES` listesine ekle.
- `index.html`'deki satır içi `<script>` değişirse CSP hash'lerini `_headers`'ta güncelle (`python3 tools/csp-hashes.py index.html` denetler). `<meta>` CSP geri eklenmez: açılışı ~3 kat yavaşlatır.
- Yayına gitmeyecek dosyalar `.assetsignore`'da.
- Durum notları `DEVAM.md`'de: işe başlamadan oku, iş bitince kendi bölümünü güncelle. Büyük raporlar `docs/`.

## Test
- Birim: `node --test tests/*.test.mjs`.
- Yerel site: `node tests/dev-server.mjs 8799` (statik + bellek içi `/api/lg/*`, sahte oturum
  `Authorization: Bearer test:<uid>`). Playwright + Chromium ile 390, 820, 1440 px; açık/koyu; JS hatası ve yatay taşma 0.
- Android: `.github/workflows/android-test.yml` + `tools/android-probe.py` (emülatör).
- GitHub Actions dakikası sınırlı (özel depo, ayda 2.000): web testi yalnız PR'da; emülatör testi otomatikte yalnız API 34
  (üç sürüm elle, `tum_surumler`); AAB yalnız `build.gradle` değişince ya da elle. Gereksiz tetik ekleme.
- Raporda dürüst ol: tarayıcı öykünmesi ≠ emülatör ≠ fiziksel cihaz.

## Firestore kuralları
- `math.floor` ondalık döndürür: `string(math.floor(x))` → "123.0". Önce `int()`.
- `pub/{uid}` alan sayısı ve izin listeleri sınırlı; yeni alan eklerken ikisini de güncelle. `lg/lgc/lga/lgw`
  tarayıcıya kapalı, yalnız Worker yazar.
- Birleştirmek kuralı yayınlamaz: Firebase konsolu → Firestore → Kurallar'dan yayınlanır, önce eski kural yedeklenir.
  İstemci, kural reddederse geriye uyumlu yazmaya düşecek şekilde yazılır.

## Yayın
- Web: `main`'e birleşen her şey Cloudflare'de yayına girer. İş `claude/...` dalında ve PR ile; `main`'e onaysız alınmaz.
- Android: `mobile/android/app/build.gradle`'da `versionCode` +1. `android.yml` imzasız AAB üretir, yükleme anahtarıyla
  (depoda değil) imzalanıp Play Console'a yüklenir. Play'de "Yönetilen yayın" açık. `minifyEnabled false` kalmalı.

## Kurallar
- Yalnız ücretsiz araç ve servis; lisansı belirsiz görsel/font yok.
- Geri alınamaz adımlar (kural yayınlama, Play'de yayınlama, `main`'e birleştirme, dışarıya mesaj, gerçek reklam ya da
  satın almayı açma) için açık onay al.
