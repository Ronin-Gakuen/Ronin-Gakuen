# N1 soru denetimi (TR+EN) + JLPT seviye uygunluğu (2026-12-21)

japonca-icerik-denetimi becerisiyle, emir'in standing kuralına göre (doğruluk + JLPT seviye uygunluğu birlikte) N1 denetlendi. Denetim serisinin son seviyesi.

## Kapsam
- `data/lv-n1-gram.js`: 10 ünite, 28 dilbilgisi dersi (ex/mis/cmp/quiz) — tamamı tek tek okundu.
- `data/lv-n1-listen.js`: 11 dinleme diyaloğu + 1 okuma parçası (quiz dahil) — tamamı okundu.
- `data/lv-n1-words.js`: 2699 kelime.
- `data/l10n/en/lv-n1.js`: 3541 EN geçersiz kılma (gram+listen+vocab).

## Yöntem
N2/N3/N4'teki gibi: `setPath` kopyasıyla her EN geçersiz kılmanın TR kaynağa uyduğu doğrulandı; her `quiz` üçlüsünde doğru cevabın seçeneklerde tam bir kez geçtiği kontrol edildi; kimlik/yerelleştirme taraması yapıldı (bu kez düzeltilmiş kuralla: tekrarlayan hikâye kadrosu dışında isimli karakter de muaf değil); her dilbilgisi dersi yaygın N1 kaynaklarıyla (Shin Kanzen Master N1, JLPT Sensei) karşılaştırıldı.

## Sonuç: sıfır hata
- **EN geçersiz kılma:** 3541/3541 uygulanıyor, 0 kayıp.
- **Quiz cevap anahtarı:** 0 sorun.
- **Kelime verisi:** 2699/2699 EN geçersiz kılma uygulanıyor; EN alanlarına sızan Türkçe karakter yok (tek yanlış pozitif ihtimali olan "türkü" kelimesi ayrıca elendi, gerçek bir isabet çıkmadı); eksik alan yok.
- **Dilbilgisi doğruluğu:** 28 dersin hepsi elle okundu — açıklama, örnek, `mis` (✗/✓) ve `cmp` karşılaştırmaları doğru ve tutarlı. Klasik dilden gelen ileri kalıplar (べからず, べくして, んばかり, たるもの, であれ, ときたら, にひきかえ, を禁じ得ない, にかたくない, てやまない, きらいがある vb.) doğru açıklanmış ve örneklenmiş.
- **JLPT seviye uygunluğu:** belirgin bir uyumsuzluk bulunmadı — hepsi yaygın kaynaklarda da N1.
- **Yerelleştirme/kimlik:** sorun bulunmadı. `exp` alanındaki tek "Türkçe" referansı (n1g15, ときたら) zaten TR/EN için ayrı yazılmış: TR sürümde "Türkçedeki '… yok mu' ifadesine yakın", EN sürümde "English 'Honestly, X…'" — doğru yerelleştirilmiş, düzeltme gerekmiyor.

## N5→N1 denetim serisi tamamlandı
Bu, N5 (PR birleşti) → N4 (#97) → N3 (#98) → JLPT seviye raporu (#100) → N2 (#106) → N1 (bu PR) zincirinin son halkası. Toplamda 5 seviyede (N5-N1) sıfıra yakın gerçek hata bulundu (N4'te 1 yerelleştirme düzeltmesi, N3'te sonradan düzeltilen 1 yargı hatası); bu da içerik kalitesinin genel olarak çok sağlam olduğunu gösteriyor. Açık kalan tek karar: N5/N4'teki birkaç dersin seviye etiketi (bkz. docs/denetim/jlpt-seviye-uygunlugu-2026-12-21.md) — emir'in kararı bekleniyor.
