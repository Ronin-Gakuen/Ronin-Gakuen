# JLPT seviye yeniden-sınıflandırma — araştırma sonucu (2026-12-21)

emir, önceki raporun (`jlpt-seviye-uygunlugu-2026-12-21.md`) bulgularını kendisi ham veriden değerlendiremediği için, bu konuda interneti kullanarak araştırma yapıp gerçekten emin olduğum derslerde karar verip taşımam için onay verdi. Bu doküman o araştırmanın sonucu.

## Yöntem
Önceki raporda "N3 olabilir" diye işaretlenen her N4 konusunu, modern ve aktif güncellenen bir referans olan **Bunpro** (bunpro.jp — her gramer noktasını kendi JLPT seviye etiketiyle yayınlıyor, N5-N1) üzerinden tek tek kontrol ettim.

## Sonuç: önceki raporun "yüksek güven" iddialarının çoğu YANLIŞTI

| id | konu | önceki rapor | Bunpro'ya göre gerçek seviye | karar |
|---|---|---|---|---|
| n4g25/26 | 尊敬語・謙譲語 (お〜になる/する + özel fiiller) | N3 (yüksek güven) | **N4** (お～になる, お～する, いらっしゃる hepsi Bunpro'da N4 Lesson 7) | **taşıma, olduğu gibi kalsın** |
| n4g16 | 使役受身形 | N3 (orta güven) | **N4** (Bunpro N4 Lesson 6) | **taşıma, olduğu gibi kalsın** |
| n4g20 | 〜らしい | N3 (orta güven) | **N4** (Bunpro N4 Lesson 4) | **taşıma, olduğu gibi kalsın** |
| n4g33 | 〜ところだ ailesi | N3 (orta güven) | **N4** (るところだ/たところだ, Bunpro N4 Lesson 2) | **taşıma, olduğu gibi kalsın** |
| n4g21 | 〜ために (amaç/sebep) | N3 (orta güven) | **N3** (Bunpro N3 Lesson 2, hem amaç hem sebep anlamı) | **doğrulandı — N3'e taşınmalı** |
| n4g32 | 〜まま | N3 (orta güven) | **N3** (Bunpro N3 Lesson 5) | **doğrulandı — N3'e taşınmalı** |

Yani önceki raporda "muhtemelen N3" dediğim 6 konudan sadece **2 tanesi** (ために, まま) gerçekten doğrulandı; diğer 4'ü (keigo, 使役受身形, らしい, ところだ) aslında yaygın modern kaynaklara göre N4'te doğru yerinde. Bu, önceki raporun "orta/düşük güven" uyarısının haklı çıktığı bir durum — ben de ilk seferde yeterince araştırmamışım, şimdi düzeltiyorum.

### Diğer kalemler
- **n4g07** (〜ないでください): Bunpro'da N5 (N5 Lesson 9) — N5'in 10.1 dersinde zaten var. Bu bir "yanlış seviye" değil, **tekrar/duplikasyon**: N4'e taşınacak bir şey yok, çünkü doğru yeri zaten N5. Öneri: n4g07'yi N4'ten tamamen kaldırmak (taşımak değil, silmek) ya da farklı bir içerikle (örn. ないでくれ gibi daha ileri bir varyant) değiştirmek.
- **n4g12** (düz あげる/くれる/もらう): aynı durum, N5'te zaten var (ders 5.3). Aynı öneri geçerli.
- **n4g36** (〜なさい): kontrol ettim, Bunpro N5 diyor. Aynı durum.
- **N5 9.3/10.1/10.3/11.3**: Bunpro'da karşılıkları karışık çıktı — örn. なければならない (resmi/kibar hali) Bunpro'da N4, ama なくてはいけない/なきゃ gibi konuşma dilindeki varyantlar N5. てもいい ise Bunpro'da da N5. Yani bu dört N5 dersi aslında tutarlı değil: bazı alt-noktalar gerçekten N5, bazıları N4 sınırında. **Net bir "yanlış" değil** — çoğu ders kitabı da (Minna no Nihongo dahil) bu karışıklığı taşır. Taşıma önermiyorum, olduğu gibi bırakılmalı.

## Önemli teknik risk — uygulamaya geçmeden önce emir'in onayı gerekiyor
Bir dersi bir seviyeden diğerine taşımak basit bir metin değişikliği değil: `js/levels.js`'e göre ders ilerlemesi `A.S.lv[L].les[dersId]` şeklinde **seviyeye özel** olarak tutuluyor. Yani n4g21'i N3 dosyasına taşırsam:
- O dersi daha önce bitirmiş gerçek kullanıcıların ilerleme kaydı (N4'teki) öksüz kalır, N3'te sıfırdan "yapılmamış" görünür.
- Ünite içindeki ders numaraları (7.1, 7.2…) kayar, SRS/sıradaki-ders mantığı etkilenebilir.
- `js/l10n.js`'deki EN çeviri anahtarları (`units.X.lessons.Y...`) yol değiştiği için yeniden eşlenmeli.

Bunlar geri alınamaz değil ama **canlı kullanıcı ilerleme verisini** etkiliyor — CLAUDE.md'nin "içerik ve ilerleme verisi onaysız değişmez" kuralına giriyor. Önerim: ために (n4g21) ve まま (n4g32) için küçük bir taşıma PR'ı hazırlayayım, ama göndermeden/main'e almadan önce bu iki kullanıcı-etkisi noktasını (ilerleme sıfırlanması, numaralandırma kayması) sana özet geçip onayını almak istiyorum — "doğru seviye" kararını zaten sen onayladın, bu sadece uygulama şekli için son bir kontrol.

## N3, N2, N1 — devam ediyor
Bu üç seviye için de aynı "gerçekten bu seviyeye mi ait" kontrolünü (Bunpro ile tek tek karşılaştırma + TR/EN gözüyle okuma) yapacağım; bu raporun kapsamı N4/N5 ile sınırlı. Sonraki parçada paylaşacağım.
