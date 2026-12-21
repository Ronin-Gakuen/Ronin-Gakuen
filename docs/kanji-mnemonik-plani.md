# Kanji mnemonik katmanı: plan ve pilot (2026-12-21)

## Durum
- `data/n5-kanji.js` (127 N5 kanjisi) her kanjide `"mn"` alanıyla kısa, görsel bir ezber ipucu taşıyor
  (örnek: 一 → "Tek bir yatay çizgi: bir parmak yatay tutulmuş.").
- N4–N1 kanjilerinde (`data/lv-n4-words.js`, `lv-n3-words.js`, `lv-n2-words.js`, `lv-n1-words.js` içindeki
  `kanji` dizileri) `"mn"` alanı hiç yok. Kanji sayıları: N4 183, N3 394, N2 398, N1 1328 (toplam 2303 kayıt,
  bazı kanjiler birden fazla listede tekrar edebilir).
- Ara bileşen/radikal verisi (`data/n5-kx.js`, `lv-nX-strokes.js` içindeki `JD.kx`) her kanji için `rad`
  (KanjiVG'ye göre görsel bileşen) ve `sim` (benzer kanjiler) taşıyor ama mnemonik yok.
- Arayüz zaten hazır: `js/levels.js:408` → `k.mn` varsa `🧠` ikonuyla gösteriyor, yoksa hiçbir şey basmıyor.
  Yani eklenen her `mn` otomatik olarak kanji detay sayfasında görünür, kod değişikliği gerekmez.

## Sistem: "radikal kadrosu"
Hikâye karakterleri (Kon, Kurogane vb., bkz. `KARAKTERLER.md`) yalnız `data/story.js`'teki bölümlerde
tanımlı; onları kanji mnemoniklerine karıştırmak kanona aykırı ve tutarsızlık riski taşır. Onun yerine
**radikal kadrosu**: sık geçen ~50 radikale, hikâyeden bağımsız, sabit bir görsel kimlik veriyoruz. Aynı
radikal her göründüğünde aynı tek cümlelik imge kullanılır; tekrar ezberi güçlendirir. N5'teki mevcut üslupla
aynı: gerçek etimoloji iddiası değil, hayal edilebilir bir görsel bağlantı (örn. mevcut 六 → "Şapkalı (亠) bir
kişi iki bacağıyla (八) duruyor: altı.").

Pilot kadro (ilk 20 kanjide kullanılanlar):

| Radikal | İmge |
|---|---|
| 人/亻 | yürüyen/duran bir insan |
| 口 | açık bir ağız / kutu |
| 土 | toprak yığını |
| 日 | güneş / pencereden gün ışığı |
| 木 | dallı bir ağaç |
| 門 | iki kanatlı kapı |
| 冂 | üç kenarlı çerçeve, açık kutu |
| 亅 | aşağı inen kanca |
| 礻 | sunak, adak taşı |
| 癶 | ayrılmış iki ayak |
| 耂 | bastonlu yaşlı başı |
| 丶 | düşen bir damla/nokta |
| 斤 | saplı balta |

Tam kadro (~50 radikal, N3–N1'de sık geçenler dahil) ve format kuralları ayrı bir referans dosyasında
tutulacak (`docs/kanji-radikal-kadrosu.md`, bu PR'dan sonra genişletilecek) ki her mnemonik yazımında aynı
imgeye bakılsın — skill'in 6. maddesi ("ezber ipucu yanlış etimoloji öğretiyor mu?") için tutarlılık denetimi
buradan yapılır.

## Pilot (bu PR)
`data/lv-n4-words.js` içindeki ilk 20 N4 kanjisine (会 同 事 自 社 発 者 地 業 方 新 場 員 立 開 手 力 問 代 明)
yukarıdaki kadroyla `"mn"` eklendi. Format N5 ile birebir aynı: tek cümle, radikal parantez içinde, sonda
kanjinin anlamı.

### İki seçenek: sade ve hikâyeli (emir'in isteği, 21 Ara)
emir sade mi hikâyeli mi diye seçmek yerine öğrencinin ikisi arasında **dokunarak geçiş yapabilmesini**
istedi. Bu yüzden ikinci bir alan eklendi: `"mns"` (mnemonic story) — aynı radikal kadrosunu kullanan, 2-3
cümlelik küçük bir sahne (`"mn"` tek cümlelik sade hali, `"mns"` aynı imgelerin hikâyeleştirilmiş hali).
Hikâye karakterleri (Kon vb.) yine karışmıyor — kanon riski aynı sebeple geçerli, bkz. yukarı.

Kanji detay sayfası (`js/levels.js`): `mn` varsa 🧠 ile sade metin gösterilir; `mns` da varsa yanına
"Hikâyeli gör" düğmesi eklenir, basınca 📖 ile hikâyeli metne geçilir (JS toggle, sayfa yenilenmez). `mns`
yoksa düğme hiç basılmaz, eski davranış aynen kalır (N5 kanjileri gibi).

## Durum (21 Ara, güncelleme)
emir 21 Aralık'ta hem pilotu hem genel ilerlemeyi onayladı ("devamlı olan bir iş varsa hepsi devam edebilir").
Bu onayla N4'ün **183 kanjisinin tamamına** `mn` (sade) + `mns` (hikâyeli) eklendi — pilot aşaması bitti, N4
tamamlandı. Her kanjide radikal (`kx.rad`) kontrol edilip mnemonik ona göre kuruldu; radikali olmayan kanjiler
(ör. 目, 手, 力, 犬, 魚, 鳥) piktografik/görsel bir anlatımla ele alındı. Testler: 50/50 geçti.

## Sonuç (21 Ara, tamamlandı)
1. ✅ N4'ün tamamı (183 kanji) tamamlandı, PR #92 main'e birleşti.
2. ✅ N3'ün tamamı (394 kanji) tamamlandı.
3. ✅ N2'nin tamamı (398 kanji) tamamlandı.
4. ✅ N1'in tamamı (1328 kanji) tamamlandı.

N5 (127, zaten vardı) + N4 + N3 + N2 + N1 = **uygulamadaki tüm 2430 kanji kaydında** hem sade (`mn`) hem
hikâyeli (`mns`) mnemonik var. N3+N2+N1 çalışması `claude/project-thread-sl25r3` dalında, PR #119'da
(emir'in GitHub üzerinden birleştirmesi bekleniyor — auto mode bu oturumun API ile merge yapmasına izin
vermiyor).

Açık kalan tek madde: N5'in 127 kanjisine de toggle için `"mns"` (hikâyeli) eklenip eklenmeyeceği — şu an
N5'te yalnız sade `"mn"` var, toggle düğmesi `mns` yoksa görünmüyor. Ayrı bir karar olarak bekliyor.

Her partide japonca-icerik-denetimi skill'inin denetim listesi uygulandı: radikal gerçekten o kanjide var mı
(`kx.rad` ile çapraz kontrol), cümle Türkçe olarak doğal mı, anlam kanjinin `tr`siyle tutarlı mı. Her partiden
sonra `node --test tests/*.test.mjs` ile regresyon kontrolü yapıldı (hep 53/53 geçti).
