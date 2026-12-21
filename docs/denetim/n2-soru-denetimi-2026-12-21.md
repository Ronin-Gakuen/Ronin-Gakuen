# N2 soru denetimi (TR+EN) + JLPT seviye uygunluğu (2026-12-21)

japonca-icerik-denetimi becerisiyle, emir'in standing kuralına göre (doğruluk + JLPT seviye uygunluğu birlikte) N2 denetlendi.

## Kapsam
- `data/lv-n2-gram.js`: 10 ünite, 30 dilbilgisi dersi (ex/mis/cmp/quiz) — tamamı tek tek okundu.
- `data/lv-n2-listen.js`: 11 dinleme diyaloğu + 1 okuma parçası (quiz dahil) — tamamı okundu.
- `data/lv-n2-words.js`: 1905 kelime.
- `data/l10n/en/lv-n2.js`: 2788 EN geçersiz kılma (gram+listen+vocab).

## Yöntem
- N3/N4 denetimlerindeki gibi `js/l10n.js`'teki `setPath` mantığının bir kopyasıyla her EN geçersiz kılmanın TR kaynağa gerçekten uyduğu doğrulandı.
- Her `quiz` üçlüsünde doğru cevabın seçeneklerde tam bir kez geçtiği otomatik kontrol edildi.
- Kimlik/yerelleştirme taraması: `Türk|Turkey|Turkish|Türkiye|İstanbul` + "köprü" gibi anahtar kelimelerle tüm dosyalar tarandı.
- Her dilbilgisi dersi yaygın N2 kaynaklarıyla (Shin Kanzen Master N2, JLPT Sensei) karşılaştırıldı.

## Sonuç: sıfır hata
- **EN geçersiz kılma:** 2788/2788 uygulanıyor, 0 kayıp.
- **Quiz cevap anahtarı:** 0 sorun (doğru cevap her seçenek listesinde tam bir kez).
- **Kelime verisi:** 1905/1905 EN geçersiz kılma uygulanıyor; EN alanlarına sızan Türkçe karakter yok; eksik alan yok.
- **Dilbilgisi doğruluğu:** 30 dersin hepsi elle okundu — açıklama, örnek, `mis` (✗/✓) ve `cmp` karşılaştırmaları doğru ve N2 seviyesine uygun bulundu (örn. に応じて/に沿って/に従って, ざるを得ない, わけがない/に違いない, どころか/どころではない, っこない, からといって, に基づいて/をもとに — hepsi yaygın kaynaklarda da N2).
- **JLPT seviye uygunluğu:** belirgin bir uyumsuzluk bulunmadı (N5/N4'teki gibi alt/üst seviyeye kayan konu yok).
- **Yerelleştirme/kimlik:** gerçek bir sorun bulunmadı. Tek yanlış pozitif: `n2v439`/`n2v1729` (歌謡/民謡) Türkçe karşılığı "türkü" kelimesini içeriyor — "Turkey" ile alakasız, düzeltme gerekmiyor.

## Not: n3-question-audit.md düzeltmesi
Bu denetim sırasında paralel çalışan başka bir thread'in PR #99'u incelenirken, önceki N3 raporumdaki bir yargı hatası fark edildi: n3d1'deki "Ayşe Demir" karakteri "isimli karakter" olduğu için yerelleştirme kuralından muaf tutulmuştu, ama bu yanlıştı — kural yalnızca uygulamanın TEKRARLAYAN hikâye kadrosu (Kon'un hikâyesi, N5'in Ali/Ayşe/Mehmet'i) için geçerli, tek bir alıştırma için uydurulmuş isimli bir karakter için değil. PR #99 bunu doğru şekilde düzeltti. Bu denetimde (N2) ve bundan sonraki N1 denetiminde bu düzeltilmiş kural kullanıldı.

## Sonuç
Hiçbir veri/kod değişikliği gerekmedi — N2 içeriği tamamen sağlam.
