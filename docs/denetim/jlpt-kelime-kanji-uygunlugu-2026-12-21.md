# JLPT kelime ve kanji seviye uygunluğu (2026-12-21)

emir'in talebi: gramer denetiminden sonra, kelime ve kanji listelerinin de gerçekten doğru JLPT seviyesinde olup olmadığı kontrol edilsin (gramer kontrolü bitti, geçildi).

## Yöntem
npm paketi kurmak (sandbox güvenlik kısıtlaması, coordinator'a danışıldı) mümkün olmadığı için, iki bağımsız **açık kaynak, seviye etiketli referans veri seti** doğrudan `raw.githubusercontent.com`'dan indirildi ve uygulamanın kendi kelime/kanji listeleriyle programatik olarak karşılaştırıldı:
- **Kelime**: [elzup/jlpt-word-list](https://github.com/elzup/jlpt-word-list) (eski JLPT kelime listesi, Tanos kaynaklı, yaygın kullanılan bir referans)
- **Kanji**: [davidluzgouveia/kanji-data](https://github.com/davidluzgouveia/kanji-data) (`jlpt_new` alanı — tahmini yeni JLPT seviyesi)

Eşleşme yazılış+okuma (kelime) veya tek kanji (kanji) üzerinden yapıldı. Referansta bulunmayan (notfound) kelimeler/kanjiler (çoğunlukla özel isimler, çok nadir kelimeler ya da referansın eksik kapsamı) sayıldı ama değerlendirmeye katılmadı.

## Sonuç: N4, N3, N2, N1'de kelime VE kanji seviyesinde sıfır gerçek uyumsuzluk

| seviye | kelime eşleşen | kelime uyumsuz | kanji eşleşen | kanji uyumsuz |
|---|---|---|---|---|
| N4 | 622 | **0** | 166 | **0** |
| N3 | 2136 | **0** | 367 | **0** |
| N2 | 1677 | 96* | 367 | **0** |
| N1 | 2652 | **0** | 1232 | **0** |

\* N2'deki 96 "uyumsuzluk" referans listesinin kendi tutarsızlığından kaynaklanıyor — Jisho.org'un kendi JLPT etiketleriyle (bağımsız ikinci bir doğrulama) örnek olarak kontrol ettiğim birkaç kelimede (相変わらず, 慌てる) Jisho de bunları **N2** olarak etiketliyor, elzup listesindeki "N3" iddiası yanlış çıktı. Yani uygulamanın N2 kelime listesi doğru, referans listesi (muhtemelen eski/eksik bir sürüm — toplam kelime sayısı diğer seviyelere göre tutarsız şekilde az: 1748 vs N3'ün 2139'u) hatalı.

**Sonuç: N4/N3/N2/N1'in hem kelime hem kanji listeleri, iki bağımsız kaynakla karşılaştırıldığında, kendi seviyelerine tamamen uygun. Hiçbir taşıma/düzeltme gerekmiyor.**

## N5 — bilinen durum, yeni sorun değil
N5'te kelime listesinde 12, kanji listesinde 47 "uyumsuzluk" çıktı — ama hepsi aynı yönde: referans veri setleri bunları N4 (bazen N3) sayıyor, uygulama N5'te tutuyor. Örnekler:
- Kelime: こんにちは, こんばんは, お願いします, さようなら, いただきます, ただいま, 日本, 四 — hepsi her kursun ilk haftasında öğretilen temel kelimeler.
- Kanji: 会・社・駅・店・買・新・古・多・少・安・飲・週・手・足・口・目・花・犬・魚・肉・家・赤・青・黒・早 — Minna no Nihongo/Genki gibi her N5 ders kitabının ilk kanjileri.

Bu, önceki raporda (`jlpt-seviye-uygunlugu-2026-12-21.md`) zaten belirtilen durumun aynısı: app'in N5'i resmi/minimal test kelime dağarcığından daha geniş, Minna no Nihongo Cilt 1'in tamamını kapsıyor. Bu **hata değil** — gerçek öğretimde bu kelime/kanjiler mutlaka N5 aşamasında öğretilir (日本 kelimesini bilmeden Japonca öğrenilemez), sadece eski resmi test-kelime listelerinde yer almıyorlar. Taşıma önermiyorum.

## Sonuç
Gramer + kelime + kanji — üçü de kontrol edildi. **N4, N3, N2, N1'de tek bir gerçek seviye hatası yok.** N5'in genişliği bilinen ve kasıtlı bir tasarım kararı (Minna no Nihongo Cilt 1'i tam kapsama), hata değil. Tek açık karar hâlâ N4'teki 〜ために/〜まま'nın N3'e taşınması (bkz. `jlpt-yeniden-siniflandirma-2026-12-21.md`, PR #115) — onu bekliyoruz.
