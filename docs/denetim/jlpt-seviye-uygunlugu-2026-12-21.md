# JLPT seviye uygunluğu kontrolü — N5, N4, N3 (2026-12-21)

emir'in talebi: her Japonca denetiminde artık içeriğin gerçekten kendi JLPT seviyesine uyup uymadığı da kontrol edilecek (sadece doğruluk/çeviri değil). Bu, daha önce biten N5/N4/N3 soru denetimlerine (PR 81→main, 97, 98) ek bir geriye dönük kontrol.

**Önemli sınırlama:** 2010'dan beri resmi JLPT kelime/dilbilgisi listesi yayımlanmıyor. Aşağıdaki seviyeler Minna no Nihongo, Tae Kim, JLPT Sensei, Nihongo Kyoshi gibi yaygın kaynakların *ortak* sınıflandırmasına dayanıyor — "kesin yanlış" değil, "yaygın kaynaklarla çelişiyor" olarak okunmalı. Hiçbir değişiklik yapılmadı; bu sadece bulgu raporu.

## Yöntem
`data/n5-lessons.js` (JD.lessons, 36 ders), `data/lv-n4-gram.js` (36 dilbilgisi noktası) ve `data/lv-n3-gram.js` (32 dilbilgisi noktası) içindeki her dilbilgisi konusu çıkarıldı ve yaygın JLPT dilbilgisi listeleriyle karşılaştırıldı. Kelime listeleri (vocab) bu turda kontrol edilmedi — bunun için bir morfoloji çözümleyici (kuromoji) kurulu değil ve binlerce kelimeyi elle karşılaştırmak bu turun kapsamı dışında; ayrı bir iş olarak önerilir.

## Bulgular

### N5 (data/n5-lessons.js) — orta güven
App'in "N5" seviyesi aslında Minna no Nihongo Cilt 1'in tamamını (ders 1-25) kapsıyor gibi görünüyor; bu ciltteki son derslerin bir kısmı yaygın kaynaklarda N4 sayılır:
| ders | konu | yaygın sınıflandırma |
|---|---|---|
| 9.3 | 〜てもいい・〜てはいけない | çoğu kaynakta N4'e sayılır (bazıları N5 der) |
| 10.1 | 〜なければなりません・〜なくてもいい | çoğunlukla N4 |
| 10.3 | 〜たことがある・〜たり〜たり・〜たほうがいい | çoğunlukla N4 |
| 11.3 | 〜と思います・〜でしょう・〜つもり | çoğunlukla N4 |

Bunlar "yanlış" değil — birçok ders kitabı da N5'i geniş tutar — ama resmi N5 kelime/dilbilgisi testine hazırlananlar için "bu N5'te çıkmayabilir" notu eklenmesi faydalı olabilir.

### N4 (data/lv-n4-gram.js) — karışık güven
| id | konu | not | güven |
|---|---|---|---|
| n4g25, n4g26 | 尊敬語・謙譲語 (keigo) | Çoğu kaynakta N3 sayılır, N4 değil | **yüksek** |
| n4g07 | 〜ないでください | Çoğu kaynakta N5 (N5 ders 10.1'de zaten var — tekrar) | yüksek |
| n4g12 | あげる・くれる・もらう (düz hali) | N5'te zaten var (ders 5.3); N4'te sadece 〜てあげる/てくれる/てもらう (n4g13) olmalıydı | orta |
| n4g16 | 使役受身形 | Çoğu kaynakta N3 | orta |
| n4g20 | 〜らしい | Çoğu kaynakta N3 | orta |
| n4g21 | 〜ために (amaç anlamı) | Çoğu kaynakta N3 | orta |
| n4g32 | 〜まま | Çoğu kaynakta N3 | orta |
| n4g33 | 〜ところだ ailesi | Çoğu kaynakta N3 (N3'te n3g10 ile neredeyse birebir çakışıyor) | orta |
| n4g36 | 〜なさい | Çoğu kaynakta N5 | düşük-orta |

### N3 (data/lv-n3-gram.js) — sorun yok
32 konunun hepsi (ようになる, ことになる, はずだ/わけだ/べきだ, によって/について/として, うちに, ばかりか, っぽい/がち/気味, とおりに, って/という, である体, させていただく, たびに/ごとに, ついでに, にしたがって, とたん, くせに, さえ〜ば, かわりに, わりに, ほど/くらい) yaygın kaynaklarla tutarlı şekilde N3. Belirgin bir uyumsuzluk bulunmadı.

## Öneri
Bunlar içerik yeniden düzenlemesi gerektiren yapısal kararlar (bir dersi bir seviyeden diğerine taşımak), tek satırlık "yüksek güven" düzeltmeler değil — bu yüzden otomatik düzeltme yapılmadı. emir'in kararı gerekiyor:
1. Olduğu gibi bırak (çoğu ders kitabı da seviyeleri geniş tutar), sadece bilgi notu ekle, veya
2. N4→N3'e taşınacak adaylar (keigo, 使役受身形, らしい, まま, ところだ ailesi) için ayrı bir PR planla.

Kelime (vocab) seviyesi kontrolü bu turda yapılmadı; istenirse ayrı bir hafta olarak planlanabilir.
