# Japonca içerik: TR/EN yerelleştirme + N3 soru denetimi — 2026-12-21

`japonca-icerik-denetimi` becerisiyle N5–N1'in soru tipleri ve kalıpları, TR/EN arayüz
yerelleştirme taraflılığı (jenerik/karaktersiz örneklerde Türkiye'ye özgü varsayımlar) ve
Japonca doğruluğu açısından denetlendi. Bu denetim, önceki oturumlarda yapılan N5 (tam, PR'lar
main'de) ve N4 (tam, PR #97 bu denetimle eşzamanlı açıldı) denetimlerinin üzerine, **N3'ü tam**,
**N2/N1'i taramalı** olarak tamamlıyor.

Not: N4'teki soru tipi/kalıp denetimi, bu oturumla eşzamanlı çalışan başka bir oturum tarafından
PR #97 ("N4 soru denetimi: yerelleştirme hatası düzeltildi") ile zaten yapıldı — 0 dilbilgisi
hatası, 1 yerelleştirme düzeltmesi (n4g26: トルコ→大阪). Bu PR onunla çakışmıyor, N4 dosyalarına
dokunmuyor.

## Kapsam ve yöntem

- **N3 (tam denetim):** `data/lv-n3-gram.js` (32 dilbilgisi dersi, tamamı elle okundu),
  `data/lv-n3-listen.js` (12 dinleme diyaloğu, tamamı elle okundu), `data/lv-n3-words.js`
  (2140 kelime; tamamında kültürel/milliyet anahtar kelime taraması + %30 rastgele örnekleme
  elle okundu), `data/lv-mockpool.js`'in N3 bölümü (95 soru), `data/l10n/en/lv-n3.js`.
- **N2/N1 (taramalı):** Tüm `lv-n2-*.js` / `lv-n1-*.js` dosyalarında (gram, listen, words,
  strokes) ve `l10n/en/lv-n2.js` / `lv-n1.js`'te kültürel/milliyet taraflılığı regex taraması
  (トルコ/Turkey/Türk*/TL/lira/İstanbul/Ankara/şehir adları/bayram adları) yapıldı; ayrıca N2'den
  8, N1'den 7 olmak üzere 15 dilbilgisi dersi ve her seviyeden birkaç dinleme diyaloğu elle
  okunarak örneklendi.
- **Yapısal doğrulama (otomatik, tüm seviyeler):** N3/N2/N1 gram+listen+mockpool'daki **toplam
  220+ (76+74+70 gram, 32+30+30 listen) + 397 (mockpool N1-N4) quiz sorusunun** doğru cevabının
  gerçekten şıklar arasında olup olmadığı bir script ile kontrol edildi: **sıfır hata**.

## Bulgular ve düzeltmeler (yüksek güven, bu PR'da uygulandı)

| id | dosya | alan | önce | sonra | neden |
|---|---|---|---|---|---|
| n3d1 "İş görüşmesi" | `data/lv-n3-listen.js` + `data/l10n/en/lv-n3.js` | Karaktersiz dinleme diyaloğu (iş görüşmesi), TR ve EN okuyucuya **aynı** metin | Adayın adı "アイシェ・デミル" (Ayşe Demir), Türkiye'den geldiği, şirketin Türkiye/Orta Doğu ihracatına odaklandığı, Japonca+Türkçe bilerek "iki ülke arasında köprü olmak" istediği anlatılıyordu | Ad "田中恵" (Megumi Tanaka), ülke referansları "海外" (yurt dışı) olarak genelleştirildi, Türkçe→İngilizce dil becerisi | Bu, emir'in N4g26'da zaten onayladığı kalıpla birebir aynı sorun: jenerik/karaktersiz bir örnek (tekrarlayan bir hikâye karakteri değil, tek seferlik bir dinleme senaryosu), hem TR hem EN okuyucuya **aynen** sunuluyor ve "milliyet Türk" varsayımını örtük olarak jenerikleştiriyor. Diyalog, quiz soruları (TR+EN), `note` ve `say` alanlarının hepsi tutarlı şekilde güncellendi. |
| N3 mockpool, 文の組み立て (kumi) sorusu | `data/lv-mockpool.js` | "{私|わたし}は{日本人|にほんじん}の{友人|ゆうじん}にトルコ{語|ご}を…もらっている" (jenerik "ben" cümlesi, Japon arkadaşıma Türkçe öğretiyorum karşılığında Japonca öğreniyorum) | トルコ語 → 英語 (İngilizce) | Bu cümlenin öznesi "watashi" (ben) = uygulamayı kullanan öğrenci; cümle örtük olarak okuyucunun Türkçe konuştuğunu varsayıyordu. İngilizce-Japonca dil değişimi, JLPT ders kitaplarında standart ve nötr bir örnektir. |

İkisi de CLAUDE.md'nin "Japonca'ya özgü, okuyucunun arayüz diline göre yerelleştirilmiş olmalı"
kuralına göre **yüksek güvenli** düzeltmeler: jenerik/karaktersiz içerikti, hikâye karakteri
(Kon, Ali/Ayşe/Mehmet gibi sabit anlatı kişileri) değildi.

Toplam etkilenen kayıt: 2 (1 dinleme diyaloğu + 1 mockpool sorusu), 3 dosya
(`data/lv-n3-listen.js`, `data/lv-mockpool.js`, `data/l10n/en/lv-n3.js`).

## N3 sonucu (tam denetim)

- **Dilbilgisi (32 ders, 76 quiz sorusu):** 0 hata. Açıklamalar (`exp`), karşılaştırmalar
  (`cmp`), sık hatalar (`mis`) ve örnek cümleler doğru, seviyeye uygun ve iç tutarlı.
- **Dinleme (12 diyalog, 32 quiz sorusu):** 1 yerelleştirme bulgusu (yukarıda, düzeltildi).
  Geri kalan 11 diyalog kültürel açıdan nötr (iş yeri, hastane, market, üniversite, taşınma,
  belediye, otobüs/uçak gecikmesi, kulüp antrenmanı — hiçbiri milliyet/ülke varsayımı
  içermiyor) ve Japonca açısından hatasız.
- **Kelime (2140 kayıt):** Kültürel anahtar kelime taramasında (トルコ/Turkey/Türk*/TL/lira vb.)
  sıfır isabet. %30 rastgele örneklemde (642 kayıt, tamamı okundu) çeviri/örnek cümle kalitesi
  yüksek, Tatoeba kaynaklı örneklerin çoğunda `src` alanı (CC BY lisans ataması) mevcut; bazı
  kayıtlarda (`src` alanı boş, örn. n3v35 自殺) kaynak/özgün notu yok — bu düşük öncelikli, ayrı
  bir lisans denetimi gerektirir (aşağıda not edildi).
- **Mockpool (95 soru, 4 tip: bun/ii/kumi/soku):** 1 yerelleştirme bulgusu (yukarıda,
  düzeltildi). Geri kalanı yapısal olarak sağlam (cevap şıklar arasında) ve okunan örneklerde
  doğal.

## N2/N1 tarama sonucu

- **Kültürel/milliyet taraflılığı regex taraması (gram+listen+words+strokes+l10n, her iki
  seviye, tüm dosyalar):** Gerçek isabet **sıfır**. Üç yanlış pozitif elendi: `n1g01`'de
  "Türkçedeki" (dilbilgisi karşılaştırması, taraflılık değil), `n1-words.js`'de "Turkey Red"
  (kökboya/茜 kanjisinin İngilizce adı, ülke değil), mockpool'da yukarıda düzeltilen tek gerçek
  isabet N3'teydi.
- **Dilbilgisi örnekleme (N2: 8 ders / 30 — n2g01, 04, 08, 12, 16, 20, 25, 29; N1: 7 ders / 28 —
  n1g01, 05, 09, 13, 17, 22, 27):** 0 hata. Tüm `exp`/`mis`/`quiz` içerikleri doğru ve tutarlı.
- **Dinleme örnekleme (her seviyeden 2-3 diyalog, iş toplantısı/haber/panel/deprem
  açıklaması gibi):** 0 hata, kültürel olarak nötr (jenerik Japonya bağlamı).
- **Yapısal quiz doğrulaması (tüm N2/N1 gram+listen, otomatik):** 74+30 (N2) ve 70+30 (N1) quiz
  sorusunun tamamında doğru cevap şıklar arasında — 0 hata.

**N2/N1'in tam (derinlemesine) denetimi bu PR'a dahil değil** — CLAUDE.md'nin haftalık onay
politikasına göre, N2 (30 ders, 11 diyalog, ~1770 kelime) ve N1 (28 ders, 11 diyalog, ~2400+
kelime) için tüm derslerin, tüm dinleme/okuma sorularının ve kelime listesinin tam elle
denetimi gelecek haftalara bırakılmalı. Taramanın bulduğu sıfır isabet ve örneklemedeki sıfır
hata, N2/N1'in genel kalitesinin N3/N4 ile aynı düzeyde olduğuna işaret ediyor, ama bu bir
garanti değil — öneri: önümüzdeki 1-2 hafta içinde önce N2, sonra N1 için ayrı tam denetim
PR'ları (N3'teki gibi: tüm gram dersleri + tüm dinleme + kelimenin tamamı veya en az %50'si).

## Diğer

- Değişen üç dosya `sw.js`'nin `FILES` listesinde zaten var; `CACHE` sürümü
  `ronin-gakuen-202612211132` olarak artırıldı.
- `node --test tests/*.test.mjs`: **50/50 geçti**.
- `node --check` ile değişen dosyaların sözdizimi doğrulandı.
- Düşük öncelik (ayrı görev): N3 kelime listesinde birkaç kayıtta (`src` alanı boş) kaynak/özgün
  notu eksik; CLAUDE.md'nin lisans kuralına göre bunlar ayrı bir geçişte işaretlenmeli.
