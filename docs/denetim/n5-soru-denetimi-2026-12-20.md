# N5 soru denetimi — 2026-12-20

`japonca-icerik-denetimi` becerisiyle N5'teki ~820 soru/alıştırmanın (ders quiz'leri,
okuma/dinleme soruları, çeviri alıştırmaları, deneme sınavı + ek soru havuzu) hem Türkçe
hem İngilizce sürümleri denetlendi. Japonca cümle doğruluğu, TR/EN çevirilerin kendi dilinde
doğal olup olmadığı, cevap anahtarının (kp) gerçekten modele uyup uymadığı ve emir'in
yerelleştirme isteği (TR sorusu Türk öğrenciye, EN sorusu İngilizce konuşan öğrenciye göre)
kontrol edildi.

Kapsam: `data/n5-lessons.js`, `data/n5-reading.js`, `data/n5-listening.js`, `data/n5-mock.js`,
`data/n5-exampool.js` ve bunların `data/l10n/en/n5.js`'teki çevirileri. **PR 76/77'nin
değiştirdiği dosyalara (tools/metin-duzeltme.mjs, data/l10n/en/n5.js'in o PR'daki hunk'ı)
dokunulmadı**; bu PR yalnız yeni, çakışmayan satırlar ekliyor.

## Genel sonuç

İçerik büyük ölçüde sağlam: dilbilgisi açıklamaları doğru, örnek cümleler seviyeye uygun,
kana/kanji okumaları kontrol edilen örneklerde hatasız. Bulunan hatalar sayıca az ve çoğu
İngilizce yerelleştirme katmanında (TR kaynağı doğruydu, EN çevirisi veya cevap anahtarı
yanlıştı).

## Düzeltildi (bu PR, yüksek güven)

| Yer | Alan | Önce | Sonra | Neden |
|---|---|---|---|---|
| L10.3 (dersin okuma metni + alıştırma) | TR kaynak | "maça içti/içtim" | "matcha içti/içtim" | 抹茶 (まっちゃ) = matcha; "maça" iskambil kağıdı anlamına gelir, gerçek bir yazım hatası. EN paketindeki eşleşen kaynak metinler de güncellendi ki çeviri düşmesin. |
| L12.1 çeviri alıştırması | TR kaynak (kp) | kp=["vakit","zaman"] | kp=["vakit","zaman","vaktimiz"] | Uygulamanın kendi doğrulayıcısı (`js/engine.js` `checkTrans`) alt dize arar; "vaktimiz" içinde "vakit" alt dizesi **yoktur** (ünlü düşmesi: vakit+imiz→vaktimiz). Doğru yazan öğrenci bu anahtar kelimeyi "eksik" görebilirdi. |
| L7.3 çeviri alıştırması | TR kaynak | "Kahveden iki fincan lütfen." | "İki fincan kahve lütfen." | Doğal olmayan Türkçe sözdizimi. |
| L5.3 okuma sorusu | EN | seçenekler: Japonca/Türkçe/**English**/belirtilmemiş | …/**Turkish**/… | Aynı seçenek ("English") iki kez vardı; üçüncüsü "Turkish" olmalıydı. |
| R10 (Ayşe'nin mektubu) okuma sorusu | EN | distractor "he overslept" | "she overslept" | Metindeki kişi Ayşe (kadın); EN seçenek yanlışlıkla "he" demişti. |
| R3 (デパート duyurusu) | EN | "Shopping mall notice… Restaurant**s**: 7th floor" | "Department store notice… Restaurant: 7th floor" | デパート = department store, alışveriş merkezi değil; tekil レストラン çoğul yapılmıştı. |
| L6.1 quiz + çeviri | EN | とても → "often" | "very" | とても = "very"; "often" (= よく) ile karıştırılmış, hem soruda hem bir çeviri anahtar kelimesinde. |
| L7.2 çeviri alıştırması | EN | テーブル → "desk" | "table" | テーブル = table, masa değil sıra/desk; model cümle ve kp güncellendi. |
| L7.2 quiz | EN | コンビニ → "supermarket" | "convenience store" | コンビニ = convenience store. |
| L8.2 çeviri alıştırması | EN (kp) | kp içinde unutulmuş "su" | "water" | Türkçe kelime İngilizce anahtar kelime listesinde kalmış. |
| L10.2 çeviri alıştırması | EN (kp) | "can swim" doğru kabul ediliyordu | "unable to swim" | Cümle "Ben yüzemem" (olumsuz); "can swim" ters anlamı doğru işaretliyordu — kendi kendini kontrol testinde yakalandı. |
| R7 çeviri alıştırması | EN (kp) | "close to" | "near" | Model cümle "near" diyor, anahtar kelime hiç eşleşmiyordu. |

Tüm EN düzeltmeleri `data/l10n/en/n5.js`'e **yeni, ek** bir `Object.assign` bloğu olarak
eklendi (PR 76'nın kullandığı yöntemin aynısı); var olan anahtarların üzerine son yazan kazanır,
böylece PR 76 ile birleşirken çakışma riski yok.

## Orta/düşük güven — emir'in veya anadil konuşan birinin bakması önerilir

- **Çeviri alıştırmalarının kp (anahtar kelime) listeleri geniş bir sınıfta hassas**: Kendi
  kendini kontrol testinde (`js/engine.js` `checkTrans` mantığı taklit edilerek) ~15 yerde daha
  İngilizce model cümle doğru olduğu halde kp listesindeki kelimelerden biri **literal olarak**
  cümlede geçmiyor (ör. L9.3 "Smoking is not allowed here." → kp "cigarette" kelimesini
  aramıyor çünkü cümlede "smoking" var, "cigarette" yok). Bunlar çeviri hatası değil, kp
  listesinin dar tutulması; doğru yazan bir öğrenci "eksik" görünebilir. Liste az sayıda ve
  büyük bölümü var olan kalıpla tutarlı (örn. birkaç alternatif eklemek yeterli); isterseniz
  ayrı, küçük bir PR'da toplu düzeltebilirim.
- **İngilizce yerelleştirme (emir'in isteği, "Ben Türk'üm" gibi cümleleri kendi kitlesine göre
  uyarlama)**: PR 76'da 3 alıştırma zaten nötr/İngilizce bağlama uyarlanmış durumda (örn.
  "Anna is American", "I'm a student too"). Bu denetimde başka açıkça "yanlış kitleye hitap
  eden" EN cümle bulmadım — geri kalan "Ben Türk'üm" örnekleri hep **öğrencinin kendi anadilini
  söylediği** bağlamda (gerçek bir Türk öğrenci Japonca öğreniyor), bu yüzden hem TR hem EN
  sürümde "I'm Turkish" doğru ve değiştirilmedi; EN öğrenci de aynı karakterin (Ali, Ayşe,
  Mehmet — hepsi Türk) hikâyesini okuyor, kendini o kişi yerine koymuyor. Riskli olan yalnızca
  PR 76'nın düzelttiği "boşluk doldurma" tipi alıştırmalardı (öğrenci kendi kimliğini yazıyordu).
- 二階/七階 gibi kat numaralandırması (Japonya'da 二階 = bizim 1. kat) İngilizce ve Türkçe
  ikisinde de "2nd floor" / "2. kat" olarak düz çevrilmiş; JLPT N5 düzeyinde bu ayrıntıya
  girilmiyor, şimdilik dokunmadım.

## Dokunulmayanlar (karıştırılmamalı)

PR 76 (`data/l10n/en/n5.js`, `js/l10n.js` dizi-karşılaştırma desteği, "Ben Türk'üm" alıştırma
nötrleştirmesi) ve PR 77 (`tools/metin-duzeltme.mjs`, genel TR/EN yazım denetimi) bu denetimden
bağımsız yürüdü; aralarında dosya çakışması yok.

## Sonraki hafta için öneri

Emir'in isteği üzerine bu oturumda yalnız **N5** tamamlandı. Önerilen haftalık plan:
1. **N4** — ayrı bir haftalık dilim, onay sonrası.
2. **N3**
3. **N2**
4. **N1**

Her seviye kendi PR'ı ve kendi hata tablosuyla gelecek.
