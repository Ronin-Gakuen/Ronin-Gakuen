# Unvan, Yolculuk seviye kilitleri, XP/Ryo ve sıralama — 2. tur raporu

Dal: `claude/project-thread-dk3t9s` (PR 32). Tarih: 15 Aralık 2026. Yayına alınmadı.

> **3. tur güncellemesi:** Kullanıcının isteğiyle seviye kilitleri geri alındı (seçici serbest; Yolculuk yalnız seçili seviyeyi gösterir), unvanlar 12 basamaklı sade rozetlere geçti, puanın günlük/saatlik tavanı kaldırıldı, yeni başarımlar eklendi. Aşağıdaki §4 ve unvan tablosu 2. turu anlatır; güncel durum DEVAM.md "3. tur" bölümünde.
Bu iş parçacığının kapsamı talimatın 4–9. bölümleri. 2, 3 ve 10. bölümler (diğer sayfaların yeniden tasarımı, mobil/tablet/masaüstü yerleşimleri) tasarım iş parçacığında (PR 30).
Önce/sonra görüntüleri: `/mnt/project-files/unvan-yolculuk/` (önce = birleşik önizleme `claude/preview-all`, sonra = bu dal; ikisi de yerelde, aynı tohumlanmış N5 kullanıcısıyla).

## 1. Gerçekte değiştirilen sayfalar
Yolculuk, Unvanlar (yeni, `#titles`), Ryo (yeni, `#ryo`), İlerleme (unvan kartı), Profil (unvan rozeti, ryo bağlantısı), Sıralama (unvan arması, seviye, kendi sıran), seviye seçici, Seviyeler, kilitli seviye sayfası (yeni), N4–N1 ders sayfası ve ders sonucu, unvan kazanım ekranı (yeni).

## 2. Değiştirilen dosyalar
- Yeni: `js/titles.js`, `css/gamify.css`, `docs/unvan-yolculuk-raporu.md`
- Değişen: `js/learn.js`, `js/path.js`, `js/levels.js` (yalnız seviye seçici, Seviyeler kartları, `syncLevelUi`), `js/league.js`, `js/motivation.js`, `js/profile.js`, `worker/league.js`, `worker/economy.js`, `js/economy.js` (üretildi), `tests/league.test.mjs`, `tests/dev-server.mjs`, `index.html`, `sw.js`, `DEVAM.md`

## 3. Unvan sistemi: eski ve yeni
| | Eski (canlı) | Yeni |
|---|---|---|
| Kazanma | XP seviyesi | Seviye yeterliliği + gerçek çalışma günü (≥10 cevap) |
| Basamaklar | Çırak, Piyade, Samuray, Ronin, Usta öğretici, Kılıç ermişi, Şogun | 旅人 Yolcu · 書生 Talebe (kana + 5 gün) · 浪人 Ronin (N5 + 15) · 剣士 Kılıççı (N4 + 40) · 師範代 Usta vekili (N3 + 80) · 師範 Usta (N2 + 140) · 達人 Üstat (N1 + 220) |
| Görsel | emoji (🌱 ⚔️ 🏯) | her unvana özel arma (kamon): kendi geleneksel rengi, basamakla süslenen çerçeve (halka → çift halka → noktalı → sekizgen → taraklı → ışınlı → altın ışınlı), hikâyesini anlatan motif (hasır şapka, fırça, dalga, çapraz kılıç, yelpaze, torii, Fuji ve güneş) |
| Kilitli | — | gri silüet + kilit + koşullar |
| İlerleme | XP çubuğu | her koşul için ayrı çubuk (yeterlilik %, gün x/y) |
| Kazanım | metin bildirimi | tam ekran mühür animasyonu (azaltılmış harekette kapalı) |
| Yerler | profil, ilerleme | Unvanlar sayfası, İlerleme kartı, Profil rozeti, Sıralama satırı, kazanım ekranı |
Geçiş: senin kararınla herkes yeni kurallarla hesaplanır; eski XP rütbesi taban olarak korunmaz. Daha önce açılmış avatarlar açık kalır. JLPT seviyesi, Unvan, puan, ryo ve nişan farkı Unvanlar sayfasında yazılı.

## 4. Yolculuk seviye görünürlüğü
- Bir seviye yalnız şu durumlarda açılır: N5 her zaman; önceki seviyenin yeterliliği; seviye tespit sınavının önerdiği seviye; bu değişiklikten önce o seviyede kaydedilmiş ilerleme (geçiş, kimsenin ilerlemesi kaybolmaz).
- Yolculuk'ta kilitli seviyeler ders/durak göstermeyen "gelecek hedef" kartıdır: kesik çizgili, kilit simgesi, neden kilitli olduğu, içerik sayısı. Bir sonraki seviyenin kartında önceki seviyenin yeterlilik yüzdesi, eksik alanlar, "Ne gerekiyor?" ve "N5 denemesiyle geç" düğmeleri var. "Göz at" ve "Sınavla atla" kaldırıldı.
- Yeterliliği kazanılmış seviye yeşil mühür ve 皆伝 ✓ işaretiyle ayrışır.
- Seviye seçici kilitli seviyeleri kilitli gösterir ve seçtirmez; seçmek seviyeyi yükseltmez. Eskiden elle N3 seçmiş ama ilerlemesi olmayan kullanıcı N5'te açılır (kayıt değiştirilmez).
- Kilitli seviyenin ders, okuma, dinleme, sınav ve program adresleri kilit sayfası gösterir; kanji ve kelime listelerine "göz atıyorsun" notuyla bakılabilir.

## 5–7. Mobil, tablet, masaüstü
Bu iş parçacığındaki ekranlar üç boyuta ayrı yerleşimle yapıldı: Unvan basamakları mobilde tek sütun (küçük arma), tablette iki sütun, masaüstünde üç sütunlu kartlar; Unvan başlığı mobilde ortalanmış tek sütun, geniş ekranda arma + metin yan yana; kilit sayfası mobilde dikey. Diğer sayfaların yerleşimi tasarım iş parçacığında.

## 8. Bugün sayfası
Değiştirilmedi. Önce/sonra ekran görüntüleri piksel karşılaştırması: tablet birebir aynı; telefonda 3 piksellik, masaüstünde 6×3 piksellik fark (canlandırma anı), görsel fark yok.

## 9. N5–N1 öğrenme sistemi
N4–N1 dersleri zaten "hedef → kalıp → açıklama → örnekler → dinleme → gölgeleme → hatalar → alıştırma (%80) → aralıklı tekrar" sırasındaydı. Eksik iki adım eklendi: ön koşul uyarısı (önceki ders %80 ile bitmediyse) ve sonuçtan sonra yönlendirme (geçemeyene tekrar adımları, geçene sıradaki ders ya da yeterlilik). Seviye geçişi 1. turda kurulan yeterlilik ölçüsüne bağlı. İçerik eklenmedi, uydurulmadı. N4–N1 dil bilgisi, dinleme ve deneme havuzları hâlâ ince (1. tur raporu §3).

## 10. XP
Arayüzde hiçbir yerde görünmüyor (kodda yalnız yorumlarda geçiyor); yalnız Sıralama ekranında "puan". Puan sunucuda, olay başına bir kez, günlük 250 / saatlik 150 sınırla; saatlik aşım işaretlenir.

## 11. Ryo
Yeni: haftalık üst sınır 120 (günlük 25 sürüyor; seviye ve seri ödülleri hariç), sunucu ve misafir defterinde aynı. Yeni Ryo sayfası: bakiye, bugün/bu hafta çubukları, nereye harcanır (yalnız seri koruması), nasıl kazanılır, son 60 işlemlik geçmiş. Yeni mağaza yok.

## 12. Sıralama
N5–N1 ligleri, haftalık/tüm zamanlar, global/ülke (1. tur). Yeni: satırda unvan arması ve seviye; üstte "Senin sıran" kartı ve "Listede göster" (satıra kaydırır, vurgular); ilk 50 dışındaysan sıran altta.

## 13. Korunan özellikler
Dersler, kelimeler, kanjiler, sesler, sınavlar, hikâyeler silinmedi. Mevcut ilerleme, eski ryo bakiyesi, açılmış avatarlar, daha önce ilerleme kaydedilmiş seviyelere erişim korundu. Misafir modu çalışıyor.

## 14. Çalıştırılan testler
- `node --test tests/*.test.mjs`: 20/20 (yeni: haftalık ryo sınırı).
- Playwright, yerel Chromium, 390×844 / 820×1180 / 1366×900:
  - yeni kullanıcı: açık en yüksek seviye N5; N3 seçimi reddedildi; unvan Yolcu.
  - kilitli N4 dersi kilit sayfası gösterdi; N4 kanji listesi göz atma notuyla açıldı.
  - Yolculuk: 4 kilitli gelecek kartı, 1 "sıradaki", "Göz at" yok, yalnız N5 aktif.
  - eski N3 ilerlemesi olan kullanıcı: N4 ve N3 açık, N2 kilitli, ilerleme korunmuş.
  - seçicide yalnız N2 seçili kullanıcı: N5'te açıldı, kayıt değişmedi.
  - seviye tespiti N4 önerisi N4'ü açtı. N5+N4 yeterliliği N3'ü açtı.
  - 200 gün çalışma, XP seviyesi 15, öğrenme yok: unvan Yolcu kaldı.
  - Ryo: 30 ders → günlük sınır 25, harcama −10, geçmişe yazıldı.
  - N4 dersi: ön koşul notu göründü; başarısız sonuçta tekrar önerisi göründü.
  - Yatay taşma yok, sayfa hatası yok.

## 15. Başarısız testler
Yok. Bir test betiği ilk denemede rozet kutlama penceresi yüzünden ekran görüntüsünü kapattı; betik düzeltildi.

## 16. Tamamlanmayan maddeler
- 2, 3 ve 10. bölümler (diğer sayfaların yeniden tasarımı): tasarım iş parçacığında.
- Nişanlar (rozetler) hâlâ emoji; unvan arma diliyle yeniden çizilmedi.
- N4–N1 içerik havuzlarının büyütülmesi (doğrulanmış içerik gerekir).
- Gerçek Firebase/Worker, Android ve fiziksel cihaz testleri.

## 17. Yayından önce gerekenler
Worker deploy (FIREBASE_SA, RL_LG, cron), `firestore.rules` ve `firestore.indexes.json` yayını, gizlilik metni ve Play Veri Güvenliği güncellemesi, PR 28 → 31 → 32 sırasıyla birleşme. Hepsi onayını bekliyor.

## Kabul kriterleri
| Madde | Durum |
|---|---|
| Bugün sayfasının görsel tasarımı korunmuş | TAMAMLANDI |
| Unvanların adları, tasarımları ve görselleri değiştirilmiş | TAMAMLANDI |
| Yolculuk'ta mevcut seviyeye uygun içerik aktif | TAMAMLANDI |
| N5 kullanıcısı N4–N1'i aktif ders seçeneği olarak görmüyor | TAMAMLANDI |
| Seviye kilitleri ve geçiş koşulları doğru çalışıyor | TAMAMLANDI (yerel tarayıcı testi) |
| Mobil arayüz yeniden tasarlanmış | TAMAMLANMADI (bu iş parçacığında yalnız Unvan/Yolculuk/Ryo ekranları; geneli tasarım iş parçacığında) |
| Tablet arayüzü yeniden tasarlanmış | TAMAMLANMADI (aynı) |
| Masaüstü arayüzü yeniden tasarlanmış | TAMAMLANMADI (aynı) |
| Kanji, Kana, Kelime, Dersler, Okuma, Dinleme yenilenmiş | TAMAMLANMADI (tasarım iş parçacığı) |
| Sınav ve sonuç ekranları yenilenmiş | TAMAMLANMADI (yalnız N4–N1 ders sonucuna yönlendirme eklendi) |
| Profil, İlerleme, Arkadaşlar, Ayarlar yenilenmiş | TAMAMLANMADI (Profil ve İlerleme'de yalnız unvan/ryo blokları) |
| Kitsune'nin Yolu ve Rehber yenilenmiş | TAMAMLANMADI (tasarım iş parçacığı) |
| Modallar ve alt bileşenler kontrol edilmiş | TAMAMLANMADI (yalnız seviye seçici ve kazanım ekranı) |
| N5–N1 öğrenme sistemi tutarlı çalışıyor | TAMAMLANDI (ölçüm ve akış); içerik derinliği N4–N1'de ince |
| XP normal arayüzden kaldırılmış | TAMAMLANDI |
| XP yalnız sıralamada puan olarak görünüyor | TAMAMLANDI |
| Ryo dengeli ve suistimale karşı korunmuş | TAMAMLANDI (sunucu testleri); gerçek sunucuda DOĞRULANAMADI |
| Unvan ve JLPT seviyesi ayrılmış | TAMAMLANDI |
| Mevcut kullanıcı verileri korunmuş | TAMAMLANDI (unvanlar karar gereği yeniden hesaplanır) |
| Misafir modu çalışıyor | TAMAMLANDI |
| Sesler, dersler ve sınavlar bozulmamış | TAMAMLANDI (yerel açılış); ses çalma DOĞRULANAMADI |
| Mobil, tablet, masaüstü testleri yapılmış | TAMAMLANDI (yerel Chromium; fiziksel cihazda DOĞRULANAMADI) |
