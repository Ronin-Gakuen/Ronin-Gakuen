# İçerik denetimi: Türkçe ve İngilizce (20 Aralık 2026)

Yöntem: site, Türkçe ve İngilizce arayüzde Playwright ile gezildi (her dilde ~700 sayfa, ayrıca soru ekranları);
görünen bütün metinler toplandı, yazım denetleyicisinden geçirildi (Türkçe: LibreOffice tr_TR, İngilizce: en_US/en_GB)
ve cümleler tek tek okundu. Veri dosyaları (ders, kelime, kanji, okuma) ve 427 statik JLPT sayfası da tarandı.
Japonca içeriğin doğruluğu bu denetimin konusu değildi.

Özet: **35 hata bulundu.** 30'u bu işte düzeltildi, 5'i paralel işte ("Fix known bugs in English UI and levels")
düzeltiliyor ya da oraya iletildi.

| # | Dil | Yer | Hata | Düzeltme | Durum |
|---|-----|-----|------|----------|-------|
| 1 | EN | Program (N5) | Haftalık ritim Türkçe: "Pzt, Çar…", "gramer + kelime", "Bir günü bitirmeden program ilerlemez." | İngilizce metin | ✅ Düzeltildi |
| 2 | EN | N4–N1 derslerindeki ses oynatıcı | "▶ Dinle", "🐢 Yavaş", "🔁 Tekrar", "Otomatik sonraki" | Listen / Slow / Repeat / Auto-advance | ✅ Düzeltildi |
| 3 | EN | İlerleme | "Son 7 gün toplam: … · günlük hedef 30 dk" | "Last 7 days total … daily goal 30 min" | ✅ Düzeltildi |
| 4 | EN | Bugün → günün blokları | Oturum başlıkları "Günün kelimeleri", "Eksik konular" ve 2 uyarı Türkçe | İngilizce | ✅ Düzeltildi |
| 5 | EN | N5 ders soruları | Cevaptan sonra "Yanlış." ve "Doğrusu:" | "Wrong." / "Answer:" | ✅ Düzeltildi |
| 6 | EN | Ses laboratuvarı | 100 kelimenin anlamı Türkçe | Kelimenin İngilizce anlamı | ✅ Düzeltildi |
| 7 | EN | Okuma (ör. N5 1. hafta) ve ders çeviri alıştırmaları | İngilizce arayüzde Türkçeye çeviri istiyor | — | 🔄 Diğer işte |
| 8 | EN | Ders 1.3, okuma r1 | Türk kullanıcıya özel cümleler: "I came from Türkiye.", "Where did Emine come from?" | — | 🔄 Diğer işte |
| 9 | EN | Bugün, İlerleme, Seviyeler, Kanji, Profil… | Yüzde Türkçe biçimde: "%0", "= %100", "≥ %80" | "0%", "100%", "≥ 80%" (tek genel kural, her sayfada) | ✅ Düzeltildi |
| 10 | EN | Seviyeler | Binlik ayırıcı nokta: "~1.500 words", "~10.000" | "~1,500", "~10,000" | ✅ Düzeltildi |
| 11 | EN | Deneme sınavı açıklaması | Bozuk cümle: "(~67 questions) random from a pool of 609 questions ;" | Cümle yeniden yazıldı | ✅ Düzeltildi |
| 12 | EN | Rehber, menü, profil, Premium | Hikâyenin adı iki türlü: "Kitsune's Path" ve "The Way of the Kitsune" | Hepsi "The Way of the Kitsune" (mağaza metniyle aynı) | ✅ Düzeltildi |
| 13 | EN | N1 kanji 寮 | "Tea Pavillion" | "Tea Pavilion" | ✅ Düzeltildi |
| 14 | EN | N1 kanji 檀 | "Sandlewood" | "Sandalwood" | ✅ Düzeltildi |
| 15 | EN | N1 kelime 模型 | "marquette" | "maquette" | ✅ Düzeltildi |
| 16 | EN | N2 kelime 切っ掛け | "occassion" | "occasion" | ✅ Düzeltildi |
| 17 | EN | N2 kelime 手ごろ | "convenient suitable, reasoanble" | "convenient, suitable, reasonable" | ✅ Düzeltildi |
| 18 | EN | N2 kanji 汚 | Anlamlarda "Rape" (öğrenme uygulamasına uygun değil) | "Defile" | ✅ Düzeltildi |
| 19 | EN | 13 kelime: 方 (N5); お宅, いらっしゃる, 致す, なさる, おる, 申す, 差し上げる, 見える, 召し上がる, おっしゃる (N4); ちょうだい (N3); 拝啓 (N1) | Sözlükten kalan işaretler: "-- honorific expression for … --", anlamın kendisi yok | Önce anlam, sonra not: "to do (honorific form of する)" | ✅ Düzeltildi |
| 20 | EN | Kanji ve radikal anlamları (N5 日, 西; radikal sayfalarında ~40 kayıt) | Özel adlar küçük harf: "japan", "spain", "chinese", "buddhist", "usa"… | Japan, Spain, Chinese, Buddhist, USA… | ✅ Düzeltildi |
| 21 | EN | N5 kelime 方, örnek çevirisi | あの方はどなたですか → "I wonder who that person over there is." (yanlış) | "Who is that person over there?" | 🔄 Diğer işte (o dosya orada) |
| 22 | EN | N5 kelime 人 ("counter for people") | Örnek cümle 私はトルコ人です sayaç kullanımını göstermiyor | — | 🔄 Diğer işte (sözlük örnekleri) |
| 23 | EN | Yolculuk, ders başlığı | "Verbs: the ます form and its four forms" (anlamı: dört zaman biçimi) | "…and its four tenses" önerisi | 🔄 Diğer işe iletildi |
| 24 | TR | N4 ders: ettirgen-edilgen | "待たせた (ben bekletettim)" diye bir fiil yok | "ben beklettim" | ✅ Düzeltildi |
| 25 | TR | N2 okuma sözlükçesi ve sözlük (入荷) | "stoğa girmesi" (TDK: stok, -ku) | "stoka girmesi" | ✅ Düzeltildi |
| 26 | TR | N1 gramer にひきかえ | "zıtlayarak" Türkçede yok | "karşılaştırarak" | ✅ Düzeltildi |
| 27 | TR | JLPT statik sayfaları, SSS | "Dil bilgisi (dilbilgisi) ve okuma" (aynı söz iki kez) | "Dil bilgisi (gramer) ve okuma" | ✅ Düzeltildi |
| 28 | TR | N4 kelime örneği | "doğalgaz" (TDK: ayrı) | "doğal gaz" | ✅ Düzeltildi |
| 29 | TR | N1 kelime ve N2 gramer | "önyargı" (TDK: ayrı) | "ön yargı" | ✅ Düzeltildi |
| 30 | TR | N1 kelime | "oybirliği" (TDK: ayrı) | "oy birliği" | ✅ Düzeltildi |
| 31 | TR | N1 kelime | "ipekböceği" (TDK: ayrı) | "ipek böceği" | ✅ Düzeltildi |
| 32 | TR | Desteler → Doğal Japonca açıklaması | "altyazıları" (TDK: ayrı) | "alt yazıları" | ✅ Düzeltildi |
| 33 | TR | Uygulama, statik sayfa başlıkları ve listeler, sözlük | "dilbilgisi" ve "dil bilgisi" karışık (TDK: "dil bilgisi") | Metinlerde her yerde "dil bilgisi"; sayfa adresleri (/jlpt/n5/dilbilgisi/) aynı kaldı (emir'in kararı) | ✅ Düzeltildi |
| 34 | TR/EN | Kanji sayfaları | Türkçe arayüzde de "EN: …" satırı İngilizce anlam gösteriyor | emir kararı: her arayüz kendi dilini gösterir; Türkçe arayüzde "EN:" satırı kaldırıldı (İngilizce arayüz İngilizce anlamı göstermeye devam eder) | ✅ Düzeltildi |
| 35 | EN | Ders oynatıcı ve soru ekranları | Ekran okuyucu etiketleri (aria-label) Türkçe | İngilizce | ✅ Düzeltildi |

Doğru bulunan ve değiştirilmeyenler (örnekler): Türkçe arayüz metinleri genel olarak doğru ve tutarlı; ayarlardaki dil
seçicide "Türkçe" yazması doğru (dil adı kendi dilinde yazılır); kelime anlamlarındaki "Thema, Karte, Neurose" gibi
sözcükler yazım hatası değil, Japoncaya giren yabancı kelimelerin kaynağını gösteriyor; Tatoeba cümlelerindeki
"turneth", "Sciss…" gibi bilerek yazılmış biçimler olduğu gibi bırakıldı.

Teknik: veri düzeltmeleri `tools/metin-duzeltme.mjs` içinde liste hâlinde (tekrar çalıştırılabilir),
`tests/metin-duzeltme.test.mjs` geri gelmediklerini denetler.
