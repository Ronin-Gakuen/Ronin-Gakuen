# Product Marketing Context — Ronin Gakuen

**Document version:** v1
**Last updated:** 2026-12-21

## Product Overview
**One-liner (TR):** Hiraganadan JLPT N1'e, Türkçe ve İngilizce anlatımlı, tamamen ücretsiz Japonca okulu.
**One-liner (EN):** A free Japanese school, from hiragana to JLPT N1, explained in Turkish and English.
**Ne yapar:** Kana, kanji, kelime, dilbilgisi, okuma, dinleme derslerini JLPT N5→N1 sırasında verir; günlük program ("Bugün"), öğrenme yolu ("Yolculuk"), aralıklı tekrar (FSRS), haftalık/deneme sınavları ve "Kitsune'nin Yolu" adlı özgün bir hikâye ile oyunlaştırılmış bir yapıda sunar. Hesap açmadan ve çevrimdışı da kullanılabilir (PWA); aynı site Android'de de (Google Play, kapalı testte) çalışır.
**Ürün kategorisi:** Dil öğrenme uygulaması / JLPT hazırlık okulu (App Store'da "Eğitim").
**Ürün tipi:** Ücretsiz web uygulaması (PWA) + Android uygulaması, hesapsız kullanılabilir, isteğe bağlı Premium abonelik.
**İş modeli:** Freemium + reklam. Tüm dersler ücretsiz kalır (bkz. Brand Values). Gelir: reklam (AdSense web, AdMob Android, 16 Ara 2026'dan beri canlı) ve Premium abonelik (`premium_monthly`, `premium_yearly`; satın alma şu an KAPALI, fiyat henüz belirlenmedi — Play/Store dinamik fiyatlandırmasına bağlı).

## Target Audience
**Hedef kişi:** Japonca öğrenmek isteyen, Türkçe veya İngilizce konuşan biri — sıfırdan başlayan ile N1'e hazırlanan arasında herhangi bir seviyede. Yaş/segment sınırı yok; özellikle Türkiye'de Japonca kaynağının azlığından (anime/manga/J-pop ilgisi, JLPT hedefi, üniversite/iş için) dolayı gelen kullanıcı ağırlıklı.
**Birincil kullanım durumu:** "Sıfırdan başlayıp JLPT'ye (ya da en azından okuma-yazmaya) kendi hızımda, ücretsiz ve güvenilir Türkçe anlatımla hazırlanmak."
**Jobs to be done:**
- Hiragana/katakana/kanjiyi düzenli ve unutmadan öğrenmek (aralıklı tekrar).
- JLPT seviyesine göre yapılandırılmış bir yol izlemek (ne zaman ne çalışacağını bilmek).
- Günlük kısa bir alışkanlıkla ilerlemek (10 dakika/gün tarzı), can/ceza sistemi olmadan.
**Use cases / senaryolar:**
- Anime/manga'dan Japoncaya ilgi duyup sıfırdan başlamak.
- JLPT N5/N4 sınavına resmi hazırlık (Japan Foundation/JEES ile bağlantısız, bağımsız kaynak).
- Üniversite/değişim programı veya iş için temel Japonca ihtiyacı.
- Daha önce Duolingo/Anki gibi araçlarla başlayıp yapılandırılmış bir yola geçmek isteyenler.

## Personas
B2C ürün; resmi "persona tablosu" yerine kullanıcı segmentleri yukarıdaki Use cases bölümünde tutulur. Gerekirse ileride eklenir.

## Problems & Pain Points
**Ana problem:** Türkçe konuşan biri için kaliteli, güncel ve ücretsiz Japonca kaynağı çok az; İngilizce kaynaklar ya pahalı ya da JLPT yapısına göre düzenlenmemiş.
**Alternatiflerin yetersiz kaldığı yerler:**
- Duolingo: alışkanlık ve oyunlaştırma güçlü ama JLPT yapısı yok, dilbilgisi açıklaması zayıf, can/ceza sistemi çalışmayı kesiyor.
- WaniKani / Bunpro: tek alanda derin (sırasıyla kanji / dilbilgisi) ama ücretli ve tam bir müfredat değil; WaniKani'de tempo kilidi var.
- Renshuu: ücretsiz ve geniş ama arayüzü kalabalık, net bir "bugün ne yapmalıyım" akışı yok.
- Genel olarak: Türkçe anlatımlı, N5'ten N1'e tek bir ücretsiz yol sunan kaynak yok denecek kadar az.
**Bunun maliyeti:** Dağınık kaynaklar arasında zaman kaybı, motivasyon kaybı (ceza sistemleri), ücretli araçlara art arda abone olma.
**Duygusal gerilim:** "Baştan mı başlasam, hangi kaynağı takip etsem" kararsızlığı; JLPT'ye hazırlanırken "doğru sırada mı ilerliyorum" kaygısı.

## Competitive Landscape
(Kaynak: `denetim-2026-12-16/COMPETITOR_ANALYSIS.md`, 16 Ara 2026 — kullanıcı yorumu taraması sınırlı, genel kaynaklardan.)

**Direct (aynı çözüm, aynı problem):**
- Duolingo (~$7–14/ay, sınırlı ücretsiz) — JLPT yapısı yok, dilbilgisi açıklaması zayıf, can sistemi çalışmayı kesiyor.
- LingoDeer (~$9–12/ay) — başlangıç güçlü ama orta seviyede inceliyor.
- Renshuu (ücretsiz + Pro) — geniş ama kalabalık arayüz, öğrenme eğrisi yüksek.

**Secondary (farklı çözüm, aynı problem):**
- WaniKani ($9/ay–$299 ömür boyu) — yalnızca kanji/kelime, tempo kilidi var.
- Bunpro ($5/ay–$150 ömür boyu) — yalnızca dilbilgisi, tam başlangıç kursu değil.
- Anki (ücretsiz, iOS ücretli) — esnek SRS ama müfredat yok, kurulumu zor.

**Indirect (farklı yaklaşım, aynı problem):**
- JapanesePod101 (~$4–23/ay) — büyük ses/video arşivi ama dağınık, sık satış teklifi.
- Özel ders / birebir öğretmen — kural gereği bizim sunmadığımız bir yaklaşım.

## Differentiation
**Temel farklılaştırıcılar:**
- Türkçe anlatım + Türkçe-Japonca dilbilgisi yakınlığı (ikisi de SOV, eklemeli dil) — rakiplerin hiçbirinde yok.
- N5'ten N1'e **tüm dersler tamamen ücretsiz ve hesapsız**.
- Hepsi bir arada: kana + kanji + kelime + dilbilgisi + okuma + dinleme + deneme sınavı + aralıklı tekrar (FSRS) + Anki aktarımı + 30.000 kelimelik sözlük + çevrimdışı çalışma.
- Can/kalp cezası yok; seri ve günlük hedef gibi alışkanlık mekanikleri var ama çalışmayı durduran ceza yok.
- Özgün hikâye ve karakterler ("Kitsune'nin Yolu", maskot Kon) — başka hiçbir rakipte yok.
**Nasıl farklı çözüyoruz:** Tek bir yapılandırılmış yolda (Yolculuk) JLPT sırasına göre ilerleten, günlük sade bir plana ("Bugün") indirgenmiş deneyim; tempo kilidi yok, kullanıcı istediği hızda ilerler.
**Neden daha iyi:** Kullanıcı tek bir ücretsiz kaynakla sıfırdan N1'e kadar gidebilir; parça parça araç/abonelik biriktirmesi gerekmez.
**Neden bizi seçiyorlar:** Türkçe kaynak azlığı + "tamamen ücretsiz" + JLPT'ye göre net yapı.

## Objections & Anti-Personas
| Objection | Response |
|-----------|----------|
| "Sesler gerçek insan sesi değil, sentetik (VOICEVOX)" | Doğru ve dürüstçe böyle söylenir; pazarlamada asla "native audio" denmez. Rakiplerin çoğu gerçek ses kullanıyor — bu bizim zayıf yanımız, gizlenmez. |
| "Yeni bir uygulama, hiç yorumu/bilinirliği yok" | Ücretsiz ve risksiz denenebilir olması vurgulanır; hesap gerektirmemesi "önce dene" mesajını güçlendirir. |
| "Gerçekten tamamen ücretsiz mi, bir yerde para mı istenecek?" | Evet, dersler kalıcı olarak ücretsiz; Premium yalnız ekstra/kozmetik, reklamla finanse edilir (bkz. Brand Values). |
**Anti-persona:** Konuşma pratiği / birebir öğretmen arayan, ya da yalnızca sertifikalı/resmî (Japan Foundation onaylı) bir kurs arayan kullanıcı — bunlar bu ürünün kapsamı dışında ve pazarlamada söz verilmemeli.

## Switching Dynamics
**Push (mevcut çözümden iten):** Duolingo'nun can sistemi ve JLPT yapısı olmaması; WaniKani/Bunpro/JapanesePod101'in ücretli ve parçalı olması; Türkçe kaynak kıtlığı.
**Pull (bize çeken):** Türkçe anlatım, tamamen ücretsiz olması, hepsi bir arada olması, hesap gerektirmemesi (anında deneme).
**Habit (eski alışkanlıkta tutan):** Zaten biriktirdiği Anki destesi veya abone olduğu ücretli araç; alışkanlık haline gelmiş seri/puanlar.
**Anxiety (geçişte tedirginlik):** "Yeni, küçük bir ekip yaptı, içerik hatası olabilir mi" (N5-N1 içerik denetimi sürüyor); "sesler sentetik, kulağım alışır mı".

## Customer Language
**Problemi nasıl tanımlıyorlar:** "Türkçe kaynak yok", "JLPT'ye nasıl hazırlanacağımı bilmiyorum", "sıfırdan nereden başlasam".
**Bizi nasıl tanımlayacaklar (hedef):** "Ücretsiz ve Türkçe anlatan Japonca okulu", "N5'ten N1'e tek yol".
**Kullanılacak kelimeler:** "ücretsiz", "Türkçe açıklamalı", "JLPT", "hesapsız/çevrimdışı çalışır", "puan" (XP değil), "ryo" (oyun parası), "seri", "rütbe".
**Kullanılmayacak kelimeler:** "XP" (arayüzde "puan" denir), "leagues/ligler" (kaldırıldı; "haftalık sıralama" kullanılır), "native audio" (ses VOICEVOX sentetik, insan sesi değil), "full JLPT mock exams" (yerine "JLPT tarzı pratik testler/practice tests" — resmi sınav gibi algılanmasın), öğretmen/birebir ders vaadi, Japan Foundation/JEES onayı ima eden ifadeler (her dilde bağımsızlık notu eklenir).
**Sözlük:**
| Terim | Anlamı |
|------|---------|
| Puan | Arayüzdeki skor birimi (XP değil) |
| Ryo | Oyun içi para birimi |
| Rütbe | Çırak, Ashigaru, Samuray, Hatamoto, Daimyo, Şogun (her biri I–III) |
| Bugün | Günlük çalışma planı sayfası |
| Yolculuk | Öğrenme yolu / harita sayfası |
| Kitsune'nin Yolu | Maskot Kon ve yokai karakterlerin özgün hikâyesi |

## Brand Values
Aday değerler — emir'in onayı ve eksik maliyet/kanıt satırlarını doldurması gerekiyor.

**1. Dersler hep ücretsiz kalır.**
Japonca okulunu, parasız kalsan bile sonuna kadar bitirebilirsin.
*Costs us:* [emir onaylarsa doldurulacak — örn. Premium'u yalnız kozmetik/ekstra özelliklere sınırlı tutmak, çekirdek içeriği asla kilitlememek]
*Enforced in:* `js/premium.js` (PURCHASES_OPEN kapalı, dersler zaten ücretsiz), CLAUDE.md "Gelir" bölümü

**2. Dürüst olduğumuz kadar iddialıyız.**
Sana olmadığı bir şeyi olmuş gibi satmayız.
*Costs us:* [doldurulacak — örn. "native audio", "full JLPT mock exam" gibi güçlü ama yanlış satış cümlelerinden vazgeçmek]
*Enforced in:* `denetim-2026-12-16/ASO_STRATEGY.md` kullanılmayacak iddialar listesi, her dilde JLPT bağımsızlık notu

**3. Özgün olanı yaparız, kopya değil.**
Gördüğün karakter ve görseller başka bir animeden, oyundan ya da markadan değil, bizden.
*Costs us:* [doldurulacak — örn. hazır/fan-art görsel kullanamamak, her yeni karakter için üretim süresi]
*Enforced in:* `KARAKTERLER.md` kontrol listesi (7. madde: "başka bir anime, oyun ya da markanın karakterine benzememeli")

**4. Yapay zekâdan gizlenmeyiz.**
Üretimde yapay zekâ kullandığımız yerde bunu saklamayız.
*Costs us:* [doldurulacak — örn. bazı kullanıcıların AI görsellerine güvensizliği]
*Enforced in:* `KARAKTERLER.md` ("Yapay zekâ ile üretildiği gizlenmez: avatar seçicide not var")

**5. Geri alınamaz adımlardan önce dururuz.**
*Costs us:* [doldurulacak — örn. daha yavaş yayın hızı, emir'in onayını bekleme]
*Enforced in:* CLAUDE.md "Kurallar" bölümü (kural yayınlama, Play yayını, main'e birleştirme, dışarı mesaj, reklam/satın alma açma için açık onay şartı)

## Brand Voice
| Attribute | Means | Doesn't mean | Example line |
|-----------|-------|--------------|--------------|
| Sıcak ama abartısız | Samimi, "sen" diliyle konuşur | Aşırı şakacı/gırgır değil | "Hesapsız da çalışır, çevrimdışı kullanılabilir." |
| Dürüst/alçakgönüllü | Zayıf yanını saklamaz (sentetik ses, küçük ekip) | Kendini rakiple kıyaslayıp küçümsemez | "full JLPT mock exams" yerine "JLPT tarzı pratik testler" |
| Samuray/okul teması | Rütbe, dojo, hikâye diliyle oyunlaştırma | Şiddet/ağır tema değil, çocuk dostu | Rütbe adları: Çırak, Ashigaru, Samuray… |
| Net ve sade | Kısa cümle, teknik olmayan dil (emir'in kendi tercihi de bu) | Pazarlama jargonu yok | "Günde 10 dakikada JLPT'ye hazırlan" |

**Tone by context:**
- Mağaza/ana sayfa: net fayda cümlesi + dürüst kapsam (yukarıdaki kurallara uyar).
- Topluluk (Discord): imza "Ronin Gakuen Ekibi/Team".
- Hata/boş durum: sade, suçlamasız, çözüm odaklı (ayrı copy skill'i kapsamında detaylanır).

**Terms we own:** "Kitsune'nin Yolu", "Bugün" (günlük plan sayfası adı), maskot Kon.
**Never use (and why):** "XP" (arayüz "puan" diyor), "leagues/ligler" (kaldırıldı), "native audio" (ses sentetik), Discord logosu (marka kuralı).

## Proof Points
**Metrikler:** Henüz genel kullanıcıya açık değil (kapalı test aşaması); yayınlanmaya hazır bir sayı yok.
**Müşteriler/logolar:** Yok (yeni ürün).
**Testimonials:** Yok (yeni ürün, yorum/rating birikmedi).
**Value themes:**
| Theme | Proof |
|-------|-------|
| Tamamen ücretsiz | Tüm N5-N1 dersleri hesapsız erişilebilir, Premium satın alma şu an kapalı |
| Hepsi bir arada | Kana+kanji+kelime+dilbilgisi+okuma+dinleme+deneme sınavı+FSRS+Anki aktarımı+30.000 kelimelik sözlük tek uygulamada |
| Türkçe'ye özel | Türkçe-Japonca dilbilgisi benzerliği (SOV, eklemeli) hook'u |

## Goals
**İş hedefi:** Google Play üretim başvurusu (~29 Aralık 2026) ve sürdürülebilir, reklam + Premium gelirli ücretsiz bir Japonca okulu büyütmek.
**Dönüşüm eylemi (web/mağaza):** Hesapsız ilk dersi başlatmak/bitirmek (web); Play'de kurulum + ilk ders tamamlama (Android).
**Mevcut metrikler:** Henüz yayına girmedi; kapalı test aşamasında, kamuya açık rakam yok.

## Paid Ads
Şu an uygulanmıyor — proje kuralı yalnızca ücretsiz kanallar (bkz. `promotion.md`, `paid-ads.md`). Ücretli reklam planı var ama onaylanmadı (~5.150 TL Google test önerisi, emir'den onay bekliyor). Bu bölüm o onaylandığında doldurulur.

## Learnings
*Decisions and tested lessons. Newest first.*
| Date | Learning | Evidence | Applies to | Status |
|------|----------|----------|------------|--------|
| 2026-12-16 | "full JLPT mock exams" yanıltıcı bulunup "JLPT-style practice tests" ile değiştirildi | ASO_STRATEGY.md denetimi, 16 dilde uygulandı | Mağaza metni, ana sayfa metni | active |
| 2026-12-16 | "XP", "leagues", "native audio" kelimeleri pazarlamada kullanılmıyor (arayüz/gerçekle uyuşmuyor) | COMPETITOR_ANALYSIS.md + ASO_STRATEGY.md | Mağaza metni, ana sayfa metni, sosyal medya | active |
| 2026-12-16 | Türkçe-Japonca dilbilgisi benzerliği TR pazarlamasında ana kanca olarak seçildi | play-aso-marketing.md | TR mağaza metni, TR ana sayfa | active |

## Changelog
*Newest first.*
- v1 (2026-12-21) — İlk belge. Repo (CLAUDE.md, index.html, KARAKTERLER.md) ve proje hafızasındaki denetim/ASO araştırmasından (COMPETITOR_ANALYSIS.md, ASO_STRATEGY.md, master-audit.md, play-aso-marketing.md) otomatik taslak olarak çıkarıldı. Brand Values maliyet/kanıt satırları emir'in onayını bekliyor.
