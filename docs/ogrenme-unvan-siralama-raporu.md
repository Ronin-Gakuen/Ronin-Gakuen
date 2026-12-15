# Ronin Gakuen — Öğrenme, Unvan, XP/Ryo ve Sıralama Raporu

Dal: `claude/project-thread-dk3t9s` (PR 28 → 31 üzerine kurulu). Tarih: 15 Aralık 2026.

## 1. Özet
Seviye atlama artık XP'ye değil, kanji, kelime, dilbilgisi, okuma, dinleme ve deneme sınavındaki gerçek yeterliliğe bağlı. Unvan, öğrenmeye bağlı ayrı bir basamak. XP arayüzden kaldırıldı, yalnız sıralamada "puan" olarak var ve sunucuda hesaplanıyor. Ryo sınırlı, her ödül bir kez. Sıralama N5–N1 liglerine ayrıldı; haftalık ve tüm zamanlar, global ve ülke tabloları var; katılım isteğe bağlı. Hiçbir şey yayına alınmadı.

## 2. Mevcut durum incelemesi
- Eski XP günlüklerden istemcide hesaplanıyordu; ryo = ⌊XP/10⌋ − harcanan. `pub/{uid}` belgesini istemci yazıyordu, yani hile yapılabilirdi.
- Eski unvan XP seviyesine bağlıydı.
- SRS: Leitner kutuları (0,1,2,4,7,14,30,90 gün), erken tekrar koruması vardı; korundu.

## 3. İçerik denetimi
| Seviye | Ders | Kelime | Kanji | Okuma | Dinleme |
|---|---:|---:|---:|---:|---:|
| N5 | 36 | 751 | 127 | 12 (+readX) | 12 |
| N4 | 26 | 668 | 139 | 1 + ~29 readX | 4 |
| N3 | 20 | 2140 | 391 | 1 + ~29 | 4 |
| N2 | 16 | 1905 | 398 | 1 + ~29 | 3 |
| N1 | 14 | 2699 | 1328 | 1 + ~29 | 3 |

Deneme sınavı havuzu seviye başına ~29 soru. N4–N1 dilbilgisi, dinleme ve sınav havuzları ince; sınav küçük havuzdan ezberlenebilir. İçerik silinmedi ve değiştirilmedi.

## 4. Öğrenme sistemi ve ön koşullar
`js/learn.js` → `A.readiness(L)`. Alanlar ve eşikler:
- Kana (yalnız N5) %90 · Dilbilgisi: derslerin %80'i · Haftalık sınav (N5) 12'de 9
- Kelime %60 (N5) / %50 · Kanji %60 · Okuma: min(10, toplamın %35'i) · Dinleme %75
- Deneme: N5 için uygulama sınavı geçişi; diğerlerinde genel ≥%60 ve her alanda ≥%50.
- Sınav yolu: ilk iki denemede genel ≥%80 ve (en az 3 sorulu) her alanda ≥%60.
Geçiş `S.lvp[L]` olarak bir kez kaydedilir ve kutlanır. `#readiness` ekranı zayıf alanları ve çalışma bağlantılarını gösterir.

## 5. SRS
Var olan Leitner sistemi korundu. Puan yalnız zamanında yapılan ve kutuyu yükselten doğru hatırlamalara verilir (aynı kart aynı gün bir kez). Ustalık günde en çok 2 artar.

## 6. JLPT notu
Seviye ekranlarında "Bu bir resmî JLPT sonucu değildir; uygulama içi yeterlilik tahminidir" uyarısı var.

## 7. Unvan
Çırak → Piyade (kana + 5 çalışma günü) → Samuray (N5 + 15) → Ronin (N4 + 40) → Usta öğretici 師範 (N3 + 80) → Kılıç ermişi (N2 + 140) → Şogun (N1 + 220). Çalışma günü: en az 10 tekrar/öğrenme yapılan gün. Koşullar Profil ve Motivasyon kartında önceden gösterilir. Karar: herkes yeni kurala göre hesaplanır. Kültürel not: 浪人 "sınav tekrarcısı" anlamına da gelir; 師範 için "Dojo ustası" daha doğal olabilir. Avatar kilitleri unvana bağlandı; açılmış öğeler açık kalır.

## 8. XP (sıralama puanı)
Tablo `worker/economy.js` (tarayıcı kopyası üretilir, test eşitliği denetler):
| Olay | Puan | Ryo | Sıklık |
|---|---:|---:|---|
| Ders tamamlama | 25 | 3 | bir kez |
| Haftalık sınav | 40 | 8 | bir kez |
| Okuma / dinleme | 15 | 2 | bir kez |
| Deneme geçişi | 60 | 15 | bir kez |
| Seviye yeterliliği | 150 | 50 | bir kez |
| Günlük hedef | 20 | 2 | günde bir |
| Deneme sınavı | 20 | 0 | günde bir |
| Tekrar | 1/kart | – | günde ≤80 |
| Yeni öğrenme | 3/kart | – | günde ≤15 |
| Seri 7/30/100/365 | – | 10/30/60/100 | bir kez |
Sınırlar: günde 250 puan, saatte 150 puan, günde 25 ryo (seviye ve seri ödülleri hariç).

## 9. Ryo
Defter `S.rw`: eski bakiye taban olarak korunur (test: 170 → 170). Her ödülün kimliği var, iki kez yazılmaz. Seri dondurma harcaması sunucuda idempotent (`frz:YYYY-MM-DD`). Yeni mağaza eklenmedi.

## 10. Ekonomi simülasyonu (haftalık)
| Senaryo | Eski XP | Yeni puan | Yeni ryo |
|---|---:|---:|---:|
| Günde 10 dk | 515 | 360 | 23 |
| Günde 30 dk | 1572 | 824 | 54 |
| Günde 60 dk | 3115 | 1508 | 89 |
| Haftada 3 gün × 30 dk | 674 | 353 | 23 |
| Kötüye kullanan (5 saat/gün) | 14875 | 1750 | 175 |
Kötüye kullanan ile 60 dk kullanıcısı arasındaki fark 4,8 kattan 1,2 kata indi.

## 11. Sıralama
- Ligler N5–N1, ayrı tablolar. Lig yalnız yukarı çıkar: mevcut ligin yeterliliği + ligde 400 puan.
- Haftalık (ISO hafta, Pazartesi 00:00 UTC, kullanıcının yerel saatiyle gösterilir) ve tüm zamanlar; global veya ülke.
- Ülke kullanıcı tarafından seçilir, isteğe bağlı; IP, GPS veya saat dilimi kullanılmaz.
- Katılım isteğe bağlı, kullanıcı ayrılabilir. Görünen: takma ad, avatar, unvan, lig, puan, sıra. Yanıtta uid yok.
- İlk 50 + kullanıcının kendi sırası (sayım sorgusuyla).

## 12. Güvenlik ve kötüye kullanım
Puan ve ryo yalnız Worker'da hesaplanır; Firestore koleksiyonları tarayıcıya kapalı. Olay kimlikleri idempotent, eşzamanlı istekler updateTime ön koşuluyla tek kez yazılır. Günlük/saatlik sınır, saatlik aşımda bayrak, 10 sn alt sınır, Cloudflare hız sınırı (30 istek/dk), olay sayısı ≤400, kimlik ve avatar doğrulaması. Bilinen sınır: olay tamamlanmasını istemci bildiriyor; zarar günlük sınırla sınırlı.

## 13. Misafir modu, çevrimdışı ve hesap taşıma
Misafirler sunucuya gönderilmez, sıralamada görünmez. Çevrimdışı tüm öğrenme çalışır, sıralama "çevrimdışı" mesajı gösterir. İlk eşitleme bir içe aktarmadır: tarihsiz eski olaylar yalnız tüm zamanlara (≤5000), haftalığa ve ryoya değil; açılış ryo bakiyesi ≤5000. Çift sayım testle doğrulandı.

## 14. Seri, hedefler, rozetler
Seri kilometre taşları ryo verir (bir kez). Günlük hedef günde bir kez puan verir. Rozetler 3 ryo, bir kez.

## 15. Profil, ilerleme ve arayüz
Profilde seviye/XP yerine lig, unvan gereksinimleri ve hazır olma durumu. Başka kullanıcının profilinde XP, seviye, unvan yok. Arkadaş satırı yalnız seri gösterir. Yeni ekranlar: `#readiness`, `#leaderboard`. Genel arayüz yenilemesi "Redesign the whole app experience" iş parçacığında.

## 16. Reklam izni ve gizlilik (KVKK/GDPR)
Denetimde bulunanlar düzeltildi: Android'de önce UMP, `canRequestAds` yoksa SDK başlatılmaz; Ayarlar → Reklam izinleri; web'de reklam envanteri yoksa AdSense kodu ve izin penceresi yüklenmez; Premium kullanıcıya izin sorulmaz. Test reklam ayarları değişmedi. Yapılacak: privacy.html ve Play Veri Güvenliği (ülke, sıralama, 8 hafta saklama), hesap silmede sıralama verisi de silinir (yapıldı), çocuk kullanıcılar dâhil hukuki inceleme.

## 17. Testler
Yapılan: Node 19/19 (ödül tekilliği, sahte alan reddi, sınırlar, eşzamanlılık, içe aktarma, katıl/ayrıl, ülke, ligler, haftalık sıfırlama, kendi sıra, harcama, silme, tablo eşitliği). Playwright, Chromium, telefon 390×844 ve masaüstü 1366×900, sahte oturumlu yerel sunucu. Yapılmayan: gerçek Firebase/Worker, kural emülatörü, Android/WebView, fiziksel cihaz, tablet, gerçek Google girişi.

## 18. Onay bekleyenler ve sonraki adımlar
Onay: Worker deploy (FIREBASE_SA, RL_LG, cron), `firestore.rules` ve `firestore.indexes.json` yayını, eski `pub` XP alanlarının sıfırlanması, gizlilik metni, içe aktarma sınırları (5000). Sonraki: N4–N1 dilbilgisi/dinleme/sınav havuzlarını büyütmek, olay doğrulamasını sunucuya taşımak, unvan adlarını gözden geçirmek.
