# Ronin Gakuen · 浪人学園

Türkçe konuşanlar için JLPT N5–N1 Japonca öğrenme uygulaması. Kurulabilir web uygulaması (PWA): telefonda ve bilgisayarda çalışır, internet olmadan da açılır. Hesap gerektirmez (misafir modu: ilerleme cihazda saklanır). İsteğe bağlı Firebase hesap kurulumu aşağıdadır.

## İçerik

| Bölüm | Ne var |
|---|---|
| N5 | 12 haftalık program, kana, dersler, kelime/kanji tekrar sistemi, okuma, dinleme, haftalık ve deneme sınavları |
| N4–N1 | Ünite ve derslere bölünmüş özgün gramer dersleri (N4 26, N3 20, N2 16, N1 14 ders; her ders 12 bölüm), kelime listeleri (N4 668, N3 2140, N2 1905, N1 2699), kanji (N4 166, N3 367, N2 367, N1 1232), dinleme diyalogları ve okuma metinleri |
| Kelime | Tüm seviyelerde Türkçe + İngilizce anlam, arama/filtre, favoriler, yanlış geçmişi, kartlar, 6 sınav modu (anlam, Japonca, okunuş, dinleme, yazarak, karışık), aralıklı tekrar (Leitner, 1–90 gün), günlük hedef |
| Kanji | On/kun, anlam, çizgi sayısı, bileşen, sıklık, çizgi sırası animasyonu, örnek kelimeler, benzer bileşenli kanji |
| Yazma | Parmak/fare ile yazma; her çizgi şablonla sıra, yön, konum ve şekil bakımından gerçekten denetlenir (kanji ve kana) |
| Dinleme lab | Metni gizle/göster, furigana, tamamen hiragana, çeviri, hız 0.6×–1.15×, satır satır dinleme, gölgeleme için mikrofon kaydı ve karşılaştırma (telaffuz puanı verilmez) |
| Sınav | Seviye başına rastgele deneme sınavı (kelime, kanji, gramer, okuma, dinleme), süreli/süresiz, bölüm sonuçları ve açıklamalar. Resmî JLPT değildir. |
| Okuma kütüphanesi | 45 özgün metin (N5 14, N4 10, N3 8, N2 7, N1 6), 10 tür (not, e-posta, duyuru, menü, tablo, öykü, diyalog, haber, görüş, karşılaştırmalı); furigana, cümle cümle çeviri, dokunulabilir sözlükçe, JLPT tarzı sorular, ses |
| Seviye tespiti | Uyarlanabilir N5→N1 sınavı (en çok 35 soru) ve artı/eksik raporu; ayrıca kana tespiti |
| Kanji destek | On/kun okunuş dersi, 52 radikal + fonetik seriler, % ustalık, işaret kaldırma |
| Motivasyon | Seri, XP ve seviye, ~41 kademeli başarım, kutlama ekranı, ses efektleri, "bugünlük yeterli" durum kartı |
| Görünüm | Masaüstünde yan menü, telefonda alt sekme çubuğu; açık/koyu tema, yazı boyutu, hareket azaltma, yüksek kontrast; 10 dil paketi (menü) |
| Veri | Yedek dosyası indir / geri yükle, tüm ilerlemeyi sıfırla (önceki kayıt `-onceki` anahtarında tutulur) |
| Ses | VOICEVOX ile üretilmiş ses dosyaları (çevrimdışı paket olarak indirilebilir); dosya yoksa cihazın Japonca sesi |

## Telefona/bilgisayara kurma

Site https adresinde yayınlandıktan sonra:
- **Android (Chrome):** siteyi aç → ⋮ menü → **Ana ekrana ekle / Uygulamayı yükle**.
- **iPhone (Safari):** Paylaş → **Ana Ekrana Ekle**.
- **Bilgisayar (Chrome/Edge):** adres çubuğundaki **Yükle** simgesi.
- Sesleri internetsiz kullanmak için: **Ayarlar → Ses → paketleri indir**.

## Yayınlama

Bu klasör statik bir sitedir; herhangi bir statik barındırmaya olduğu gibi yüklenebilir (GitHub Pages, Netlify, Cloudflare Pages). Service worker yalnızca https üzerinde çalışır.

## Kaynaklar ve lisanslar

- Kelime listeleri: open-anki-jlpt-decks (MIT), Jonathan Waller'ın JLPT listelerine dayanır. JLPT resmî kelime listesi yayımlamaz; seviyeler yaklaşıktır.
- Örnek cümleler: Tatoeba (CC BY 2.0 FR); her örnekte cümle numarası gösterilir.
- Kanji bilgisi: KANJIDIC2, EDRDG (CC BY-SA 4.0).
- Çizgi sırası ve bileşenler: KanjiVG, Ulrich Apel (CC BY-SA 3.0).
- Furigana: UniDic (fugashi + unidic-lite) ile üretildi ve elle düzeltildi.
- Ses: VOICEVOX:四国めたん, VOICEVOX:玄野武宏, VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう. Okunuşlar beklenen okunuşla otomatik karşılaştırıldı, farklı olanlar kanadan yeniden üretildi.
- Gramer, dinleme ve okuma dersleri ile Türkçe çeviriler bu uygulama için özgün olarak yazıldı. Telifli ders kitabı içeriği kopyalanmadı.

## Bilinen eksikler

- N4–N1 örnek cümlelerinin çevirisi Tatoeba'dan İngilizcedir (kelime ve kanji anlamları Türkçedir; İngilizce anlam da gösterilir).
- Türkçe dışı arayüz dilleri N5 ders anlatımlarını çevirmez (menü, N4–N1 bölümleri ve kelime/kanji anlamları İngilizceye geçer). Dil paketi menü çevirileri Claude tarafından yazıldı; ana dili konuşanlarca gözden geçirilmedi.
- Hesap sistemi kurulu değil (misafir modu). Kurmak için aşağıdaki adımlar.
- Telaffuz puanlaması yoktur (bilinçli olarak: güvenilir puanlama olmadan sahte puan gösterilmez).

---

## İsteğe bağlı: Firebase hesap sistemi


Türkçe konuşanlar için JLPT N5 Japonca eğitim sitesi. Hesap sistemi vardır: Google ile, e-posta ile veya kullanıcı adı ile giriş yapılır ve her kullanıcının ilerlemesi kendi hesabına kaydedilir.

Site statik dosyalardan oluşur. Hesaplar ve ilerleme kayıtları için **Firebase** (Google'ın ücretsiz başlanabilen hizmeti) kullanılır. Kurulum bir kez yapılır, yaklaşık 15 dakika sürer.

---

## 1. Firebase projesini oluştur

1. https://console.firebase.google.com adresine Google hesabınla gir.
2. **Proje oluştur** → ad: `ronin-gakuen` → Google Analytics'i kapatabilirsin → **Proje oluştur**.

## 2. Giriş yöntemlerini aç

1. Sol menü: **Derleme (Build) → Authentication → Başlayın (Get started)**.
2. **Sign-in method** sekmesi:
   - **E-posta/Şifre (Email/Password)** → Etkinleştir → Kaydet. (Hem e-postayla hem kullanıcı adıyla giriş bunu kullanır.)
   - **Google** → Etkinleştir → "Proje destek e-postası" olarak kendi adresini seç → Kaydet.

## 3. Veritabanını oluştur ve güvenlik kurallarını yükle

1. Sol menü: **Derleme → Firestore Database → Veritabanı oluştur**.
2. Sürüm sorulursa **Standard edition** seç. Konum: Avrupa (ör. `eur3` veya `europe-west1`). Mod: **Production mode**.
3. Oluşunca **Kurallar (Rules)** sekmesini aç, içindekileri sil, bu klasördeki **`firestore.rules`** dosyasının tamamını yapıştır → **Yayınla (Publish)**.
   Bu kurallar sayesinde herkes yalnızca kendi ilerlemesini okuyup yazabilir.

## 4. Web uygulamasını ekle ve ayarları kopyala

1. Proje ana sayfasında **</> (Web)** simgesine tıkla → takma ad: `ronin-gakuen-web` → **Uygulamayı kaydet** (Firebase Hosting kutusunu işaretlemene gerek yok).
2. Ekranda `const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", ... }` görünecek.
3. Bu klasördeki **`firebase-config.js`** dosyasını bir metin düzenleyiciyle aç; `apiKey`, `authDomain`, `projectId`, `appId` değerlerini tırnakların içine yapıştır ve kaydet.
   (Bu değerler gizli şifre değildir; Firebase web sitelerinde açıkta olmaları normaldir. Güvenliği 3. adımdaki kurallar sağlar.)

## 5. Siteyi yayınla

**Netlify Drop (en kolayı)**
1. https://app.netlify.com/drop → bu klasörü (`ronin-gakuen`) sürükle-bırak.
2. Site settings → **Change site name** → `ronin-gakuen` → adres: `https://ronin-gakuen.netlify.app`.

**Alternatifler:** GitHub Pages (depoya yükle → Settings → Pages) veya Cloudflare Pages (Upload assets). Firebase CLI kullanmayı biliyorsan bu klasörde `firebase deploy` ile Firebase Hosting'e de yükleyebilirsin (`firebase.json` hazır).

## 6. Site adresini Firebase'e yetkilendir (Google girişi için şart)

Firebase → **Authentication → Settings → Authorized domains → Add domain** → sitenin adresini ekle (ör. `ronin-gakuen.netlify.app`, kendi alan adın varsa onu da).

Hazır. Siteyi açınca giriş ekranı gelir.

---

## Kullanıcılar için nasıl çalışır?

- **Google ile devam et:** Tek tıkla hesap açılır; ilk girişte kullanıcı adı seçilir.
- **Hesap oluştur:** Kullanıcı adı + şifre (en az 8 karakter). E-posta isteğe bağlıdır:
  - E-posta verilirse doğrulama e-postası gider ve şifre unutulunca sıfırlanabilir. Giriş e-postayla yapılır.
  - E-posta verilmezse giriş **kullanıcı adı + şifre** ile yapılır, ama **şifre sıfırlanamaz** (kayıt ekranında uyarı var).
- **Hesap açmadan dene:** Misafir modu; ilerleme yalnızca o tarayıcıda kalır. Sonra hesap açılınca ilerleme hesaba aktarılabilir (uygulama sorar).
- İlerleme hesaba kaydedilir; telefon ve bilgisayarda aynı hesapla girince kaldığın yerden devam edilir. İnternet yokken de çalışır, bağlantı gelince eşitlenir.
- **Hesabım** sayfasında: kullanıcı adı değiştirme, doğrulama e-postası, şifre sıfırlama, çıkış ve hesabı kalıcı silme.
- Kullanıcı listesi: Firebase → Authentication → Users. Kullanıcı verileri: Firestore → `progress`, `profiles`, `usernames`.

## Ücretsiz kullanım sınırı

Firebase'in ücretsiz (Spark) planında giriş sistemi ücretsizdir. Firestore'da günde 50.000 okuma ve 20.000 yazma ücretsizdir. Uygulama, çalışırken ilerlemeyi en fazla ~30 saniyede bir buluta yazar. Bu da ücretsiz sınırın günde toplam yaklaşık 160 saatlik aktif çalışmaya yettiği anlamına gelir; küçük ve orta bir öğrenci topluluğu için yeterlidir. Sınır aşılırsa o gün kayıtlar cihazda tutulur, ertesi gün eşitlenir. Kullanım: Firestore → Usage.

## Kişisel veriler (KVKK)

Site herkese açık kullanılacaksa kısa bir aydınlatma metni eklemen önerilir: hangi verilerin tutulduğu (kullanıcı adı, varsa e-posta, çalışma ilerlemesi), nerede saklandığı (Google Firebase) ve hesabın Hesabım → "Hesabı sil" ile kalıcı olarak silinebildiği. Bu bir hukuki danışmanlık değildir.

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Site |
| `firebase-config.js` | **Senin dolduracağın** Firebase ayarları |
| `firestore.rules` | Veritabanı güvenlik kuralları (Firebase'e yapıştırılır) |
| `js/`, `data/` | Uygulama kodu ve N5 içerikleri |
| `manifest.webmanifest`, `sw.js`, `icon*` | Telefona/bilgisayara uygulama gibi kurulum ve çevrimdışı çalışma |
| `firebase.json` | Yalnızca Firebase Hosting kullanırsan |

## Lisanslar ve kaynaklar

- Kelime listesi: Open Anki JLPT Decks (MIT), J. Waller / tanos.co.uk listelerine dayanır.
- Kanji okunuşları: KANJIDIC — © EDRDG (CC BY-SA 4.0), davidluzgouveia/kanji-data üzerinden.
- Çizgi sırası: KanjiVG — © Ulrich Apel (CC BY-SA 3.0).
- Sınav yapısı ve geçme puanları: jlpt.jp. JLPT resmî kelime/kanji listesi yayımlamaz.
- Firebase JS SDK (Apache 2.0).
