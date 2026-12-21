# JLPT ders taşıma: 〜ために ve 〜まま (N4 → N3) — uygulandı (2026-12-21)

emir'in onayı: `jlpt-yeniden-siniflandirma-2026-12-21.md` raporunda Bunpro ile doğrulanan iki ders
(〜ために・〜ように ve 〜まま), küçük bir kullanıcı-ilerleme etkisi göze alınarak N4'ten N3'e taşındı.

## Yapılan değişiklik
- `data/lv-n4-gram.js`: n4g21 (ünite 7, 1. ders) ve n4g32 (ünite 10, 3. ders) kaldırıldı. İçerik hiç
  değiştirilmedi, sadece dosya/konum değişti.
- `data/lv-n3-gram.js`: yeni bir ünite (12. ünite, "Amaç ve değişmeyen durum") eklendi; dersler n3g33
  (eski n4g21) ve n3g34 (eski n4g32) olarak yeniden adlandırıldı.
- `data/l10n/en/lv-n4.js`: etkilenen ünitelerdeki (7 ve 10) sonraki derslerin EN çeviri anahtarları
  (`units.X.lessons.Y.*`, index tabanlı) kaydırıldı.
- `data/l10n/en/lv-n3.js`: yeni ünitenin (12. ünite) EN çevirileri eklendi (n4'teki mevcut, zaten
  denetlenmiş çeviriler birebir taşındı).
- `worker/content-ids.js`: `node tools/gen-league-data.mjs` ile yeniden üretildi (yeni/kaldırılan ders
  kimlikleri sunucunun kabul listesine yansıdı).
- `sw.js`: CACHE sürümü artırıldı.

## Doğrulama
- `node --check` ile 4 dosyanın da sözdizimi doğrulandı.
- Özel bir script ile `js/l10n.js`'nin setPath mantığı taklit edilip tüm EN geçersiz kılmaların (N4: 1631,
  N3: 3109 toplam anahtar) hâlâ canlı TR kaynakla eşleştiği doğrulandı — 0 "bayat" anahtar.
- Yeni N3 derslerinin quiz'lerinde doğru cevap, seçenekler arasında (0 sorun).
- `node --test tests/*.test.mjs`: 53/53 geçti.

## Bilinen etki (emir onayladı)
Ders ilerlemesi uygulamada seviyeye özel saklanıyor (`A.S.lv[L].les[id]`, bkz. `js/levels.js`). Bu iki
dersi daha önce N4'te bitirmiş kullanıcıların o ilerleme kaydı N4'te öksüz kalacak (zararsız, sadece
kullanılmayan bir anahtar), ve N3'te bu iki ders "yapılmamış" görünecek. Diğer ilerleme verileri etkilenmiyor.

## Sonuç
Bu değişiklikle JLPT seviye denetim serisi (gramer, kelime, kanji — N5'ten N1'e) tamamen kapandı. N5'in
genişliği (Minna no Nihongo Cilt 1'i tam kapsaması) kasıtlı bırakıldı, hata değil.
