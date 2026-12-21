# Kitsune'nin Yolu: 1. bölüm hazırlığı (20 Aralık 2026)

Hikâye metinlerine dokunulmadı. Bu not yalnız kontrol ve seçenekleri anlatır; karar emir'in.

## 1. Altı kelime hangi listede?

Tarama: N5 kelimeleri (`data/n5-vocab.js`), N4–N1 kelimeleri (`data/lv-n*-words.js`), N5 ders metinleri (`data/n5-lessons.js`),
genel sözlük (`data/dict/jm-*.json`). Arama okunuşla ve kanjili yazılışla yapıldı.

| Kelime | JLPT kelime listeleri | Genel sözlük | N5 derslerinde | Hikâyede ilk |
|---|---|---|---|---|
| きつね (狐) | yok | var (sıklık 4.144) | yok | 1. bölüm |
| しっぽ (尻尾) | **N2** (n2v787, "kuyruk (hayvan)") | var (2.645) | yok | 1. bölüm |
| かたな (刀) | **N3** (n3v618, "kılıç") | var (2.298) | yok | 1. bölüm |
| さむらい (侍) | **N1** (n1v206, "samuray") | var (7.019) | yok | 3. bölüm |
| ちゃがま (茶釜) | yok | yok | yok | 3. bölüm |
| ちょうちん (提灯) | yok | var (14.434) | yok | 4. bölüm |

Yani "hiçbirinde yok" bilgisi yarı doğru: きつね, ちゃがま, ちょうちん hiçbir JLPT listesinde yok; しっぽ (N2), かたな (N3) ve
さむらい (N1) var ama N5'ten çok sonra. Altısı da N5 öğrencisine hiç öğretilmiyor.

## 2. 1. bölüm bugün ne zaman açılıyor?

Kod: `js/story.js`, `gate()` (satır ~42) ve `firstStep()`. 1. bölüm şu üçünden biri olunca açılır:
Yolculuk'taki ilk ders (1.1 Hiragana) geçildi, ya da N5 yolunda bir adım bitti, ya da seviye tespit sınavı yapıldı.
Bölüm bir kez açılınca (`A.S.story.s01` kaydı) kapanmaz. Diğer N5 bölümleri N5 ilerlemesi %5 / %25 / %50 olunca açılır (`NEED`).

1. bölümün metni ise yalnız hiragana değil, şunları bilmeyi istiyor: あります・います (ders 7.1), い-sıfatlar (6.1), geçmiş zaman (4.1),
て-formu "そうじして / 持って" (9.1), sayaç 本 (7.3), 〜ないで (10.1), 〜と いう ve 〜と (koşul, N4) ve yukarıdaki kelimeler.
Ders 1.1'den hemen sonra okunamıyor; sorun bu.

## 3. Açılma koşulu nasıl değişebilir? (seçenekler)

1. **Belirli bir derse bağla (önerim, en az iş):** her bölüme "şu ders geçilince açılır" yaz. Ör. 1. bölüm → ders 9.1 (て-formu),
   kalan N5 bölümleri → 10.3, 11.3, 12.3. `gate()` içinde `A.lessonPassed('9.1')` kontrolü; kilit yazısı "Ders 9.1'i bitir".
   Yeni metinler daha kolay yazılırsa ders numarası öne çekilir. Önceden açmış olan kullanıcıda bölüm açık kalır.
2. **Yüzdeye bağla:** 1. bölüm de diğerleri gibi N5 ilerlemesi %X olunca açılır (ör. %60). Basit ama hangi dilbilgisinin
   öğrenildiğini garanti etmez.
3. **Bugünkü kapı + bölüm başında "yeni kelimeler" kartı:** ders 1.1 sonrası açılır, ama bölüm başında きつね, しっぽ, かたな gibi
   kelimeler anlamıyla gösterilir; çeviri ve furigana hep açık. Erken ama destekli okuma; dilbilgisi sorunu kalır.
4. **Otomatik denetim (1 ya da 2'ye ek):** her bölümün kelime ve dilbilgisini o bölüm açıldığında öğretilmiş içerikle karşılaştıran
   bir test (`tests/`); yeni metinler geldiğinde "bu bölüm ders 9.1'de okunamaz, şu 4 kelime öğretilmedi" diye uyarır.

Altı kelime için ayrıca karar gerekiyor: (a) N5 listesine "hikâye kelimesi" olarak eklemek (içerik değişikliği, onay ister),
(b) yalnız bölüm başındaki kelime kartında göstermek, (c) yeni metinlerde kullanmamak.
