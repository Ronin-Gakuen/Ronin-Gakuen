# DEVAM — Tasarım yenileme (Faz 1–12)

Son güncelleme: 15 Aralık 2026. Her fazın sonunda güncellenir; sonraki oturum buradan devam eder.
Diğer işler (Android PR 28, Bugün merkezi PR 29) kendi DEVAM bölümlerini tutar; birleşince bu dosyada alt alta durur.

## Kurallar (kullanıcının ek talimatı)
- Yalnız ücretsiz araçlar; ücretli servis/API/deneme başlatılmaz. Lisansı belirsiz görsel/font kullanılmaz.
- Aşamalı: incele → planla → uygula → test et → düzelt → commit → sonraki faz. Her faz ayrı PR; `main`'e onaysız alınmaz.
- Android uygulaması siteyi canlı adresten (roningakuen.app) açar: `main`'e giren her web değişikliği uygulamaya da anında gider.
- İçerik, ilerleme verisi, XP/Ryo/seri hesapları, sınav kuralları, bölüm kilitleri, Firestore kuralları DEĞİŞMEZ.
- Premium satın alma kapalı kalır (PR 28: `PURCHASES_OPEN = false`); gerçek reklam açılmaz.
- Test raporu dürüst: tarayıcı öykünmesi ≠ emülatör ≠ fiziksel cihaz.

## Faz 1 — Denetim (tamam)
Rapor: https://claude.ai/artifact/5o2v29y3woSnv9dH4t9YLv
Yöntem: Playwright + Chromium, misafir kullanıcı, 34 rota, 360×760 (dokunmatik) ve 1366×850; koyu tema ve 320 px örneklendi.
Ana bulgular: mobil üst çubuk 150 px; Kelime 9,9 ekran boyu (liste 2,5 ekran aşağıda); 87 renk / 32 yazı boyutu / 16 köşe
değeri; menüde Kitsune'nin Yolu, Premium, Discord yok; sabit "Bildir" balonu içeriği kapatıyor; `js/account.js` kaynaksız paket.

## Faz 2 — Tasarım sistemi (PR açık, onay bekliyor)
- `css/ds.css`: renk, yazı, boşluk, köşe, gölge, hareket değişkenleri (`--rg-*`) ve ortak bileşenler
  (buton, kart, etiket, durum kutusu, ilerleme çubuğu, form alanı, odak halkası, pencere, bildirim).
- Eski değişkenler (`--red`, `--ink`, `--paper` …) yeni değerlere bağlandı: bütün sayfalar aynı paleti kullanır.
- Düzen değişmedi (yerleşim, sıra, görünürlük aynı). `index.html`'e yalnız bir `<link>` satırı eklendi.
- `sw.js`: yeni dosya önbellek listesinde, sürüm 202612150100. `_headers`: `/css/*` no-cache.
- Test (tarayıcı öykünmesi, emülatör/cihaz değil): 34 rota × 2 boyut açıldı, JavaScript hatası 0, yatay taşma yok
  (giriş ekranındaki taşma PR 28'de düzeltiliyor). Önce/sonra görüntüleri: proje dosyaları `tasarim/faz2/`.
- Bilinen: Hesap ekranları (`js/account.js`) yalnız ortak sınıflar üzerinden etkilenir.

## Sonraki adımlar
- Faz 3: 56 px üst çubuk, alt menü Bugün · Yolculuk · Çalış · Sınavlar · Menü (kullanıcı onayı bekleniyor), gruplu Menü,
  sabit Bildir balonunun kaldırılması.
- Faz 4: önce Kelime (N5 + N4–N1), sonra Dersler, Okuma, Yolculuk, İlerleme, Radikaller.
- Kullanıcıdan: Kelime ekran görüntüleri; PR 28 → PR 29 birleşme sırası varsayıldı.
- Discord davet bağlantısı (doğrulandı): https://discord.gg/twDwBMMAqx
