# Product Marketing Context

**Document version:** v1
**Last updated:** 2026-12-21

Bu belge kod tabanından otomatik taslak olarak çıkarıldı (README/CLAUDE.md, index.html meta/schema, proje belleğindeki ASO/tanıtım notları). emir'in düzeltmesini bekliyor — özellikle Rakip Analizi, Hedef Kitle ve Fiyatlandırma bölümleri varsayım içeriyor.

## Product Overview
**One-liner:** JLPT N5'ten N1'e, Türkçe ve İngilizce açıklamalı, tamamen ücretsiz Japonca okulu.
**What it does:** Hiraganadan başlayıp N1'e kadar dersler, kana/kanji/kelime, okuma, dinleme, haftalık ve deneme sınavları, aralıklı tekrar (FSRS) ve günlük çalışma programı sunar. Hesapsız ve çevrimdışı da çalışan bir web uygulaması (PWA) + Android uygulaması (Google Play, kapalı testte). "Kitsune'nin Yolu" adlı özgün bir hikâye (tilki çırak Kon) içerikle birlikte ilerler.
**Product category:** Dil öğrenme uygulaması / JLPT hazırlık okulu (rakiplerin yanında "ücretsiz, Türkçe destekli JLPT okulu" rafında).
**Product type:** Tüketici (B2C), PWA + Android, hesapsız kullanılabilir.
**Business model:** Freemium. Bütün dersler, alıştırmalar ve sınavlar kalıcı olarak ücretsiz kalır (bu bir pazarlama vaadi, geri alınmaz). Gelir: Premium abonelik + reklam (AdMob/AdSense). Satın alma şu an kapalı (`PURCHASES_OPEN=false`); resmî çıkışa kadar yeni özellikler dahil her şey herkese açık.

## Target Audience
**Target companies:** Yok (B2C ürün).
**Decision-makers:** Bireysel öğrenen (genelde kendi kendine çalışan, okula/kursa parası ya da zamanı olmayan biri).
**Primary use case:** Sıfırdan ya da düşük seviyeden JLPT'ye (N5–N1) hazırlanmak; ikinci kullanım: sınavdan bağımsız "gerçek hayatta kullanılan Japonca" öğrenmek (altyazı/anime/manga motivasyonlu öğrenciler).
**Jobs to be done:**
- Türkçe açıklamalarla, ücretsiz ve güvenilir bir JLPT müfredatını baştan sona takip etmek.
- Günlük kısa oturumlarla seri/alışkanlık kurup ilerlemeyi somut görmek (Bugün sayfası, seri, rütbeler).
- Sınav formatına (deneme sınavı, bölüm bölüm sonuç) hazırlanmak.
**Use cases:**
- Sıfırdan hiragana/katakana öğrenme.
- Belli bir JLPT seviyesine (iş/okul başvurusu için) hazırlanma.
- Anime/manga/J-pop motivasyonlu, sınavsız "doğal Japonca" öğrenme (frekans tabanlı kelime desteleri).

## Personas
B2C ürün, resmî çoklu persona tablosu tutulmuyor. İki ana kullanıcı eğilimi:

| Persona | Cares about | Challenge | Value we promise |
|---------|-------------|-----------|------------------|
| JLPT adayı | Sınav formatı, somut ilerleme, Türkçe açıklama | Türkçe kaynak azlığı, ücretli kurslar pahalı | N5–N1 tam müfredat, deneme sınavı + ayrıntılı rapor, hepsi ücretsiz |
| Meraklı/"doğal Japonca" öğrencisi | Gerçek hayatta kullanılan kelime, sınavsız esneklik | JLPT odaklı uygulamalar onun ilgisini karşılamıyor | Sıklık tabanlı 15.000 kelimelik "Doğal Japonca" kütüphanesi, JLPT'den bağımsız |

## Problems & Pain Points
**Core problem:** Türkçe konuşanlar için kaliteli, ücretsiz ve JLPT'ye göre yapılandırılmış bir Japonca kaynağı neredeyse yok; var olanlar ya İngilizce (WaniKani, Renshuu) ya da dil öğrenimine özel değil (Duolingo'nun Japonca dalı yüzeysel).
**Why alternatives fall short:**
- Duolingo: Japonca içerik sığ, JLPT'ye yapılandırılmamış, oyunlaştırma öğrenmenin önüne geçiyor.
- WaniKani/Renshuu: İngilizce, ücretli/abonelik ağırlıklı, Türkçe konuşana hitap etmiyor.
- Özel ders/kurs: pahalı, zaman bağımlı.
**What it costs them:** Para (kurs/abone ücreti), zaman (dağınık kaynaklardan kendi müfredatını birleştirme), motivasyon kaybı (ilerlemeyi göremiyor).
**Emotional tension:** "Baştan mı başlasam, hangi kaynağı takip etsem" belirsizliği; JLPT'ye yaklaşırken "yeterince hazır mıyım" kaygısı.

## Competitive Landscape
(AlternativeTo listingi için seçilen set; doğrulanmamış, emir onayı bekliyor)
**Direct:** WaniKani, Renshuu — JLPT'ye yönelik kapsamlı dil öğrenme uygulamaları ama İngilizce, genelde ücretli/abonelikli.
**Secondary:** Duolingo — aynı sorunu (dil öğrenme) farklı, daha oyunlaştırılmış ve sığ bir yaklaşımla çözüyor.
**Indirect:** Özel ders / dershane / üniversite Japonca kursu — çakışan yaklaşım (insan öğretmen, ücretli, zaman bağımlı).

## Differentiation
**Key differentiators:**
- Türkçe açıklamalı, uçtan uca JLPT N5–N1 müfredatı (tamamı ücretsiz, kalıcı olarak).
- Hesapsız + çevrimdışı çalışan PWA.
- Özgün "Kitsune'nin Yolu" hikâyesiyle örülü, öğrenmeyle birlikte açılan içerik (başka hiçbir rakipte yok).
- FSRS tabanlı aralıklı tekrar + hem JLPT hem "doğal Japonca" (sınavdan bağımsız, sıklık tabanlı) yol seçeneği.
**How we do it differently:** Oyunlaştırma (seri, rütbe, ryo) öğrenmenin yerine değil üstüne; reklam ve Premium öğrenme deneyimini bozmayacak şekilde tasarlanıyor (ders/sınav sayfalarında reklam yok).
**Why that's better:** Öğrenci parayla değil emekle ilerliyor; Türkçe konuşan biri için gerçek bir alternatif kaynak yok denecek kadar azken burada tam bir okul var.
**Why customers choose us:** Ücretsiz + Türkçe + JLPT'ye yapılandırılmış + hesapsız denemeye başlanabilir (giriş engeli yok).

## Objections
| Objection | Response |
|-----------|----------|
| "Ücretsiz ise içerik zayıf/eksik olmalı" | Tam müfredat (N5–N1), deneme sınavları, FSRS tekrar; Premium yalnız ek konfor (reklamsızlık, sınırsız deste, ayrıntılı rapor, erken erişim) satıyor, öğrenmeyi değil. |
| "Türkçe bir ekip/şirket mi, güvenilir mi?" | Şeffaf gizlilik politikası, Discord topluluğu, açık geliştirme (GitHub public repo). |
| "Android uygulaması henüz Play'de yok / kapalı test" | Web sürümü (PWA) hesapsız hemen kullanılabilir; Android herkese açık yayın ~29 Aralık 2026 hedefleniyor. |

**Anti-persona:** Resmî/sertifikalı JLPT sonucu arayan kurumsal müşteri (uygulama içi değerlendirme resmî JLPT sertifikası değildir, bunu açıkça belirtiyoruz); oyunlaştırmayı öğrenmeden daha önemli bulan "XP avcısı" kullanıcı (arayüzde bilinçli olarak "XP" denmiyor, puan deniyor).

## Switching Dynamics
**Push:** Mevcut kaynağın (Duolingo/kurs/kitap) Türkçe desteği zayıf, pahalı ya da JLPT'ye göre yapılandırılmamış olması.
**Pull:** Ücretsiz + Türkçe + hesapsız deneme + JLPT'ye özel yapı + özgün hikâye/maskot ile motive edici deneyim.
**Habit:** Zaten bir uygulamaya alışmış olmak (Duolingo serisi, Anki destesi) — geçiş verisini taşımak zahmetli görünebilir.
**Anxiety:** "Küçük/bağımsız bir proje, yarın kapanır mı", "ilerlemem kaybolur mu" (hesapsız kullanımda cihaza bağlı kalma endişesi — hesap açınca bulutla eşitlenir, bu açıkça anlatılmalı).

## Customer Language
**How they describe the problem:** (doğrudan alıntı yok; emir'in gerçek kullanıcı/tester geri bildirimleri varsa eklenmeli)
**How they describe us:** —
**Words to use:** "ücretsiz", "Türkçe açıklamalı", "JLPT'ye hazırlık", "puan" (XP değil), "haftalık sıralama" (lig/league değil), "VOICEVOX ile üretilmiş ses" (doğal/native ses değil).
**Words to avoid:** "XP" (arayüzde kullanılmıyor), "lig/league" (PR 36'da kaldırıldı, haftalık sıralama kalıyor), "native/human audio" (sesler VOICEVOX sentez, insan kaydı değil — kredi verilmeli), resmî JLPT sertifikası/garantisi çağrıştıran ifadeler.
**Glossary:**
| Term | Meaning |
|------|---------|
| Ryo (両) | Çalışarak kazanılan oyun içi para; gerçek parayla satılmaz, seri koruma için harcanır. |
| Seri (streak) | Art arda çalışılan gün sayısı. |
| Rütbe (unvan) | XP ile değil, yeterlilik + gerçek çalışma günleriyle kazanılan kimlik (Çırak→Şogun). |
| Kitsune'nin Yolu | Öğrenmeyle birlikte açılan, özgün Japonca okuma hikâyesi (tilki çırak Kon). |
| Doğal Japonca | JLPT'den bağımsız, gerçek kullanım sıklığına göre sıralanmış kelime/kütüphane yolu. |

## Brand Values
**1. Hiçbir ders asla ücret duvarının arkasına girmez.**
*Costs us:* Premium'un satabileceği en güçlü şeyi (içeriğin kendisini) satamıyoruz; gelir modelini reklam + konfor özellikleriyle sınırlıyoruz.
*Enforced:* CLAUDE.md "Ürün/Gelir" bölümü + js/premium.js karşılaştırma tablosunda derslerin her zaman "Ücretsiz: ✓" olması.

**2. Reklam öğrenmenin önüne geçmez.**
*Costs us:* Ders/alıştırma/sınav/topluluk/Premium sayfalarında reklam geliri bırakıyoruz (yalnız "sakin" sayfalarda reklam var); yeni gelir fırsatlarını reddediyoruz.
*Enforced:* js/ads.js ALLOW listesi + CLAUDE.md "Kurallar" bölümündeki yerleşim sınırları.

**3. Özgünlük: başka hiçbir animeye/markaya benzemeyiz.**
*Costs us:* Hazır/ücretsiz stok görsel kullanamıyoruz; maskot (Kon) ve hikâye karakterleri özel olarak çizdiriliyor, bu daha yavaş ve emek yoğun.
*Enforced:* CLAUDE.md "Görseller özgün olmalı" kuralı + discord-kon-paketi/kon-maskot/ gibi özgün üretim klasörleri.

**4. Yalnız ücretsiz/lisansı belli araç ve içerik.**
*Costs us:* Bazı daha hızlı/kaliteli ücretli kütüphane, font ya da veri setlerinden vazgeçiyoruz (ör. ücretli JLPT ders setleri yerine kendi içeriğimizi/CC lisanslı JMdict verisini kullanmak).
*Enforced:* CLAUDE.md "Kurallar" bölümü; data/dict/ CC BY-SA kaynaklı (JMdict), lisansı belirsiz üçüncü taraf ders setleri (ör. Minna no Nihongo) reddedildi.

**5. Geri alınamaz adım atmadan önce dur.**
*Costs us:* Hız kaybı — kural yayınlama, Play'de yayınlama, main'e birleştirme, reklam/satın alma açma gibi adımlarda her zaman emir'in onayını bekliyoruz, otomatik ilerlemiyoruz.
*Enforced:* CLAUDE.md "Kurallar" bölümü, son satır.

**Where each one is enforced:**
1. js/premium.js (karşılaştırma tablosu, PLANS, PREVIEW_ALL mantığı)
2. js/ads.js (ALLOW listesi, sıklık sınırları)
3. js/mascot.js, discord-kon-paketi/, kon-maskot/ (özgün üretim)
4. data/dict/ (CC BY-SA kaynak), CLAUDE.md Kurallar
5. CLAUDE.md Kurallar (son madde)

## Brand Voice
| Attribute | Means | Doesn't mean | Example line |
|-----------|-------|--------------|--------------|
| Sıcak ve teşvik edici | Hatayı cezalandırmıyor, ilerlemeyi kutluyor | Aşırı şirin/çocuksu değil | "Bugünlük bitti ✓" |
| Sade/teknik olmayan | Jargonsuz, kısa cümleler | Yüzeysel değil — doğru bilgi veriyor | "Bu bir Premium özelliğidir." |
| Şeffaf | Sınırları ve varsayımları açıkça söylüyor (ör. "resmî JLPT sonucu değildir") | Abartılı pazarlama iddiası yok | "Bu, uygulama içi bir değerlendirmedir; resmî JLPT sonucu ya da sertifikası değildir." |
| Samuray/okul temalı ama ciddiyetsiz değil | Rütbe, dojo, ryo gibi temalı isimlendirme | Oyunlaştırma öğrenmenin önüne geçmiyor | "Çırak, Ashigaru, Samuray, Hatamoto, Daimyo, Şogun" |

**Tone by context:**
- Destek/hata: Sakin, çözüm odaklı, suçlamayan.
- Lansman/duyuru: Heyecanlı ama abartısız; somut sayı/özellik.
- Hatalar: Net, ne olduğunu söyler, suçlamaz.
- Satış (Premium): Baskı yok, "şimdilik herkese açık" gibi dürüst çerçeveleme.
- Sosyal medya: Kon maskotuyla sıcak, "Ronin Gakuen Ekibi/Team" imzası.

**Terms we own:** Ryo, Kitsune'nin Yolu, Kon, Ronin Gakuen.
**Never use (and why):** "XP" (UI'da puan deniyor), "lig/league" (kaldırıldı), Discord logosu (marka kısıtı).

## Proof Points
**Metrics:** Henüz genel kullanıcıya açık değil (kapalı test aşaması); Google Play prodüksiyon başvurusu ~29 Aralık 2026 hedefleniyor.
**Customers:** Yok (henüz halka açık değil).
**Testimonials:** Yok.
**Value themes:**
| Theme | Proof |
|-------|-------|
| Tam ve ücretsiz müfredat | N5–N1 dersler, kana/kanji/kelime, okuma/dinleme, deneme sınavları — hepsi kodda mevcut ve işliyor |
| Bilimsel tekrar | FSRS-6 (Anki'nin de kullandığı açık kaynak bellek modeli) tüm tekrar sisteminde |
| Özgün içerik | 20 bölümlük "Kitsune'nin Yolu" hikâyesi, VOICEVOX sesli |

## Goals
**Business goal:** Google Play'de herkese açık yayına (~29 Aralık 2026) sağlıklı geçiş; sürdürülebilir, tamamen ücretsiz kanallarla büyüme (bkz. promotion.md); reklam + Premium ile en az barındırma/geliştirme maliyetini karşılamak (growth-forecast.md: ay 12 gerçekçi senaryo ~$50-150/ay).
**Conversion action:** Web/Android'de ilk dersi bitirmek (aktivasyon); sonrasında günlük seri kurmak (retention); daha sonra Premium'a geçiş (satın alma hâlâ kapalı).
**Current metrics:** Henüz yok — kapalı test aşamasında, genel kullanıcı verisi toplanmıyor (KVKK kararıyla analytics şimdilik atlandı).

## Paid Ads (optional)
Şu an uygulanmıyor: proje kuralı "yalnız ücretsiz kanal" (bkz. promotion.md). paid-ads.md'de bir test planı var (TR + birkaç ülke, ~5.000-5.150 TL/21 gün) ama **onaylanmadı, hiçbir bütçe harcanmadı**. Onaylanırsa bu bölüm doldurulmalı (hedef CPA, bütçe, kampanya adlandırması).

## Learnings
| Date | Learning | Evidence | Applies to | Status |
|------|----------|----------|------------|--------|
| 2026-12-18 | Duyuru/tanıtım içeriği değil, yararlı/eğlenceli içerik (anime temalı, kısa video) büyümeyi tetikliyor; düz "uygulamamızı indirin" paylaşımı neredeyse hiç etkileşim almıyor | TikTok fotoğraf carousel'i (17 Aralık) 24-72 saatte ~0 izlenme/beğeni | Sosyal medya, social skill | active |
| 2026-12-16 | "XP", "lig/league", "native/human audio" gibi ifadeler mağaza/pazarlama metinlerinde kullanılmamalı (ürün gerçeğiyle uyuşmuyor) | Play listing v2 denetimi | ASO, mağaza metinleri, sosyal medya | active |

## Changelog
- v1 (2026-12-21) — Kod tabanından (CLAUDE.md, index.html, proje belleği) otomatik ilk taslak oluşturuldu; emir'in gözden geçirmesi bekleniyor.
