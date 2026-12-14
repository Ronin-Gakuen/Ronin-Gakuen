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
