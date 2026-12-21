# N4 soru denetimi — 21 Aralık 2026

`japonca-icerik-denetimi` becerisiyle N4'teki tüm soru/alıştırma içeriği (36 dilbilgisi dersi — her biri
`ex`/`mis`/`quiz`; 12 dinleme diyaloğu — her biri `quiz`; 1 okuma parçası — `quiz`; 668 kelime) hem TR hem
EN sürümüyle denetlendi.

## Yöntem
- Node `vm` ile tarayıcısız yükleme, `js/l10n.js`'teki `setPath` mantığının birebir kopyasıyla TR verisine
  EN geçersiz kılmaları uygulanıp karşılaştırıldı.
- Her `quiz` için doğru cevabın seçenekler arasında (tam bir kez) olup olmadığı otomatik denetlendi.
- N4'te N5'teki gibi serbest çeviri (`trans`/`kp`) alıştırması yok, bu yüzden N5'te bulunan "kp alt dize
  eşleşmiyor" hata sınıfı burada söz konusu değil.
- Dilbilgisi açıklamaları (〜ば/たら/と/なら, 謙譲語/尊敬語, 使役受身 vb.) satır satır okunarak doğruluğu
  kontrol edildi.

## Genel sonuç
İçerik son derece sağlam: 36 ders + 12 dinleme + 1 okuma + 668 kelimede **sıfır** dilbilgisi hatası,
**sıfır** cevap anahtarı hatası bulundu. 996 EN geçersiz kılmanın (ve 668 kelime çevirisinin) tamamı TR
kaynağıyla birebir eşleşip uygulanıyor (hiç "yetim" / uygulanamayan çeviri yok).

## Düzeltildi (bu PR, yüksek güven)

| Yer | Alan | Şu an | Olması gereken | Neden | Güven |
|---|---|---|---|---|---|
| n4g26 (謙譲語), `ex[2]` | jp/tr (ve EN `l10n`) | jp: 私はトルコから参りました。 / tr: "Türkiye'den geldim." / en: "I came from Turkey." | jp: 私は大阪から参りました。 / tr: "Osaka'dan geldim." / en: "I came from Osaka." | emir'in standing kuralı (bkz. `content-audit.md`): İngilizce arayüzde okuyan kişi Türk olduğu varsayılmasın; bu cümle bir karakter anlatımı değil, öğrencinin kendi ağzından söyleyebileceği genel bir 謙譲語 örneği, dolayısıyla ülke adı nötr olmalı. Ülke yerine şehir/şube adı (Osaka) kullanıldı; hem TR hem EN okuyucu için nötr ve örneğin dilbilgisi amacı (参る kullanımı) değişmedi. | yüksek |

## Dokunulmayanlar
- N5'teki "Ben Türk'üm" / "I'm Turkish" gibi örnekler karakter anlatımı (Ali/Ayşe/Mehmet hikâyesi) olduğu için
  bu denetimde değiştirilmedi; N4'te böyle bir karakter-kimliği cümlesi yok, yalnızca yukarıdaki genel örnek
  cümle sorunluydu.
- `data/lv-n4-words.js` (kelime verisi) bu PR'da değiştirilmedi: açık PR #83 ve #92 bu dosyaya dokunuyor,
  çakışmayı önlemek için dokunulmadı (zaten otomatik denetimde 0 sorun bulundu — tüm 668 EN çevirisi TR
  kaynağıyla eşleşiyor, Türkçe karakter sızıntısı yok).
- `data/l10n/en/n5.js`, `lv-n1/n2/n3.js`: bu denetimin kapsamı dışında (N5 geçen hafta yapıldı; N3/N2/N1
  emir'in onayıyla ayrı haftalarda).

## Sonraki hafta için öneri
Bu hafta N4 bitti. Emir onay verirse sırayla N3 → N2 → N1, her biri kendi PR'ı ve TR+EN hata tablosuyla.

## Test
`node --test tests/*.test.mjs`: 50/50 geçti.
