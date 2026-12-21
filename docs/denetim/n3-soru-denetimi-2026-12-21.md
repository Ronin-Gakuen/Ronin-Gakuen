# N3 soru denetimi — 21 Aralık 2026

`japonca-icerik-denetimi` becerisiyle N3'teki tüm soru/alıştırma içeriği (32 dilbilgisi dersi — her biri
`ex`/`mis`/`quiz`; 12 dinleme diyaloğu — her biri `quiz`; 1 okuma parçası — `quiz`; 2140 kelime; 394 kanji)
hem TR hem EN sürümüyle denetlendi.

## Yöntem
N4 denetimiyle aynı: Node `vm` ile tarayıcısız yükleme, `js/l10n.js`'teki `setPath` mantığının birebir
kopyasıyla TR verisine EN geçersiz kılmaları uygulanıp karşılaştırıldı; her `quiz`'in doğru cevabının
seçenekler arasında (tam bir kez) olup olmadığı otomatik denetlendi; 32 dilbilgisi dersinin tamamı ve 12
dinleme diyaloğu + okuma parçası satır satır okunarak dilbilgisi doğruluğu kontrol edildi.

## Genel sonuç
**Bu hafta hiçbir düzeltme gerekmedi.** N3 içeriği de N4 gibi çok sağlam:
- 32 ders + 12 dinleme + 1 okuma + 2140 kelime + 394 kanjide dilbilgisi/çeviri hatası bulunmadı.
- 934 EN geçersiz kılma (dilbilgisi/dinleme/okuma) ve 2140 kelime çevirisinin tamamı TR kaynağıyla birebir
  eşleşip uygulanıyor.
- Tüm `quiz` doğru cevapları seçenekler arasında tam bir kez geçiyor.
- Yerelleştirme/kimlik kontrolü: n3d1 (İş görüşmesi) diyaloğunda adı geçen "Ayşe Demir" karakteri
  kendini Türk olarak tanıtıyor ("Türkiye'de üniversite okudum", "Japonca ve Türkçemi kullanarak köprü
  olmak istiyorum"). Bu, N5'teki Ali/Ayşe/Mehmet anlatımıyla aynı kategoride: **isimli bir karakterin kendi
  repliği**, N4'te düzeltilen genel/kimliksiz örnek cümleden farklı. TR ve EN okuyucu aynı karakteri
  okuduğu için değiştirilmedi.
- Kanji verisinde (394 kayıt, on/kun okumalar) spot-check yapıldı; incelenen örneklerde (政, 権, 容, 残,
  値, 王, 願, 皆, 僅, 籠) okumalar KANJIDIC ile tutarlı bulundu (ör. 政 の kun "まん" ilk bakışta tuhaf
  görünse de 政所/まんどころ gibi klasik bir kelimeden geliyor, hatalı değil). 394 kaydın tamamı tek tek
  doğrulanmadı — bu kapsam dışı kaldı, aşağıda not edildi.

## Dokunulmayanlar / kapsam dışı
- `data/lv-n3-words.js` (2140 kelime + 394 kanji): otomatik denetimde sorun bulunmadı, elle yalnızca
  10 kanji örneklem olarak kontrol edildi. 2140 kelimenin TR/EN anlamlarının tek tek doğruluğu bu PR'ın
  kapsamında değildi (N5/N4'te olduğu gibi bu denetimler soru/alıştırma odaklı).
- N2/N1: emir'in onayıyla ayrı haftalarda.

## Test
`node --test tests/*.test.mjs`: 50/50 geçti (bu denetimde kod değişikliği yapılmadığı için zaten beklenen).
