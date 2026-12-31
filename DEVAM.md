# DEVAM — Android uygulaması (yerel / Capacitor)

Son güncelleme: 31 Aralık 2026. Bu dosya her aşamanın sonunda güncellenir; bir sonraki oturum buradan devam eder.

## 31 Aralık: arkadaş davet ödülü — davet bağlantısı + "Torii" avatar çerçevesi (dal `claude/project-thread-uvkvbn`)
- emir'in isteği: "Arkadaşını davet et" büyüme fikri (davet edene özel avatar çerçevesi), yeni menü öğesi yok, Play
  puanına bağlı olmasın, kişisel veri eklenmesin.
- Tasarım: yeni Firestore koleksiyonu / kural yayını gerektirmez. `lg/{uid}` zaten tamamen Worker'a kapalı
  (firestore.rules) olduğu için `invN` (davet sayısı) ve `invBy` (bilgi amaçlı) alanları doğrudan oraya eklendi.
  - Giriş yapmış kullanıcı "Arkadaşına öner" ile paylaştığında (`js/rate.js A.shareApp`) bağlantıya `?inv=<uid>` eklenir.
  - Bağlantıyla gelen biri sayfayı açınca kod `localStorage.rg-inv`'e yazılır, adres çubuğundan temizlenir
    (`js/rate.js captureInvite`).
  - O kişi hesabıyla **ilk kez gerçekten bir şey tamamlayınca** (ilk eşitleme + en az bir olay, `lg.tot` hâlâ 0),
    `js/league.js` bu kodu `/api/lg/sync` gövdesine ekler; `worker/league.js` kendine-davet ve tekrar sayılmayı
    engelleyip davet edenin `lg.invN`'ini **atomik commit** içinde 1 artırır (davet edilenin kendi yazmasıyla aynı
    transaction'da — biri başarısız olursa ikisi de olmaz).
  - Ödül: `js/avatars.js`'e yeni çerçeve `tori` (['inv', 1]), `A.inviteCount()` (`js/league.js`, sunucudan gelen
    `me.invN`) eşiği geçince açılır. Rozet eklenmedi (yalnız çerçeve istenmişti).
  - Ayarlar/Profil'deki mevcut "Arkadaşına öner" satırının alt yazısı, giriş yapmışken ödülü anlatacak şekilde
    güncellendi (`js/settings.js`); yeni satır/menü eklenmedi.
- `sw.js` CACHE sürümü `202612311600`'e bumplandı (avatars/league/rate/settings.js değişti, hepsi zaten FILES'ta).
- `tests/league.test.mjs`'e 2 yeni test eklendi (davet sayılır + tekrar sayılmaz, kendine davet ve olaysız istek yok
  sayılır). `node --test tests/*.test.mjs`: 70/70 geçti. Playwright ile gerçek tarayıcıda yalnız `?inv=` yakalamanın
  localStorage'a yazıldığı doğrulandı (bu ortamın ağ kısıtı yüzünden Firebase gerektiren tam oturum akışı yerel
  tarayıcıda denenemedi — gerçek iki hesapla uçtan uca denenmedi).
- Firestore kuralı yayını GEREKMİYOR (yeni alanlar zaten Worker-only `lg` belgesinde). emir'in onayı: PR, main'e
  alınmadı.
- **Düzeltme (aynı gün, koordinatör uyardı):** Android uygulaması TWA DEĞİL, Capacitor (`MainActivity extends
  BridgeActivity`, kendi WebView'i) — tarayıcıyla depolama PAYLAŞMAZ. Yani linki tarayıcıda açıp Play'den kuran biri
  için kod kaybolurdu. Düzeltme: zaten yayında olan Play Install Referrer mekanizması (`RGStorePlugin.installRef()`,
  `js/metrics.js playRef()`, utm_source/utm_campaign için kullanılıyordu) genişletildi. `js/rate.js`'e `A.playStoreUrl()`
  eklendi: bekleyen `rg-inv` kodu varsa Play bağlantısına `&referrer=utm_source=web&inv=KOD` ekler; `appbanner.js` ve
  `premium.js`'teki Play bağlantıları buna geçirildi. `playRef()` artık referrer'dan `inv`'i okuyup aynı
  `localStorage.rg-inv` anahtarına yazıyor — `js/league.js`'in geri kalanı değişmedi. utm_source/campaign sayımı
  aynen korundu. **Yeni Android build gerekmiyor** (installRef zaten yayındaki sürümde var). Kalan boşluk: kişi linke
  hiç dokunmadan Play'de doğrudan arayıp kurarsa ya da başka bir yoldan (reklam, ekran görüntüsü) kurarsa kod zaten
  hiç oluşmaz — izlenebilir bir paylaşımdan gelmiyor demektir, kapsam dışı. `privacy.html`'e `invBy`/davet için TR+EN
  bir satır eklendi. `sw.js` CACHE `202612311630`'a bumplandı.

## 21 Aralık: Play Console uyarıları — DEX küçültme + Android 15 kullanımdan kaldırılmış API (dal `claude/project-thread-nbe3tf`)
- Play Console "Bir sonraki sürümünüz için" iki uyarı gösterdi (son tarih Şubat 2027, sürüm adı 8/2.2.0):
  1. "DEX kod optimizasyonu eşiğin altında" (gizleme %7, istenen %25).
  2. "Uygulamanız uçtan uca bağlantı için kullanımdan kaldırılmış API'ler kullanıyor" (Android 15).
- **Uyarı 2 düzeltildi:** `RGSystemPlugin.java`'daki `window.setStatusBarColor`/`setNavigationBarColor` (SDK<35 dalı)
  kaldırıldı — zaten gereksizdi, `MainActivity`'deki `EdgeToEdge.enable()` tüm sürümlerde çubukları şeffaf yapıyor,
  zemin rengi `decor.setBackgroundColor` ile veriliyor.
- **Uyarı 1 için `minifyEnabled true` + `shrinkResources true` açıldı** — **DİKKAT:** CLAUDE.md "`minifyEnabled
  false` kalmalı" diyordu çünkü 2.0.0'da R8 WorkManager/Room sınıflarını silip açılışta çökertmişti. Bu sefer:
  - Agresif `proguard-android-optimize.txt` yerine daha güvenli `proguard-android.txt` kullanıldı (küçültme+gizleme
    var, riskli bayt kodu optimizasyonu yok).
  - `proguard-rules.pro`'ya AndroidX Startup (yansımayla kurulan bileşenler — WorkManager/Room'un kurulma yolu),
    WorkManager, Room, Play Core, Mobile Ads, Firebase ve `@JavascriptInterface` için keep kuralları eklendi.
  - `versionCode` 10→11, `versionName` 2.2.2→2.2.3 (vc10/2.2.2 ayrı bir thread tarafından yayınlanıyor, çakışmasın
    diye bir sonraki numara kullanıldı).
  - `android-test.yml` (API 26/30/34 emülatör açılış testi) bu değişikliği otomatik test ediyor — 2.0.0'daki çökme
    tam da bu testin yakalaması gereken türden.
  - **emir'in onayı gerekiyor:** minify daha önce üretimde bir kere çökmeye sebep olmuştu; CI yeşil olsa bile Play
    Console'da ilk yüklemeden önce gerçek cihaz/kapalı test ile ayrıca doğrulanması önerilir.

## 21 Aralık: çevrimdışı inceleme — ders/kelime/kanji içeriği zaten anında yükleniyor, bir gecikme düzeltildi (sw.js)
- emir'in sorusu üzerine incelendi: dersler, kelime, kanji, dilbilgisi (`data/*.js`) zaten `sw.js`'te önbellekten
  (cache-first) anında yükleniyor, internetsiz de çalışıyor. İlerleme önce bu cihaza (localStorage) anında yazılıyor,
  buluta (Firestore) yazma arka planda, en fazla ~2 dk'da bir, arayüzü bekletmiyor. Giriş durumu (Firebase Auth)
  yerel (IndexedDB) önbellekten geldiği için internetsiz de hızlı geliyor; 6 sn'lik bekleme yalnız yedek.
- Bulunan gerçek gecikme: `sw.js`'teki `.json` kuralı sözlük (`data/dict/*.json`, ~4 MB JMdict), ses dizini
  (`audio/index.json`) ve `data/audiolab.json`'u da **her istekte önce ağa** soruyordu — önbellekte olsalar bile.
  İnternetsiz/yavaş bağlantıda sözlük her açılışta yeniden boşa ağ denemesi yapıyordu.
- Düzeltme: bu içerik JSON'ları artık "önce önbellek, arkada ağdan tazele" (stale-while-revalidate) — önbellekte
  varsa anında döner, ağdan güncellemesi arka planda sürer, bir sonraki açılışta günceli gösterir. `app-version.json`
  (güncelleme kontrolü) hâlâ her zaman canlı sunucuya soruluyor, değişmedi. `CACHE` sürümü `202612211310`'a bumplandı.
  Güvenlik: değişiklik yalnız önbellek sırasını değiştiriyor; ilerleme/Premium/puan hâlâ sunucu (Firestore kuralları,
  Worker `/api/lg/*`) tarafından doğrulanıyor, istemci önbelleği hiçbir yetkiyi kendi başına veremiyor.
- Node ile `sw.js`'in fetch mantığı sahte önbellek/ağ ile doğrulandı (önbellekte olan anında dönüyor, ağa da tek
  istek gidiyor; app-version.json hâlâ doğrudan ağa gidiyor). `node --test tests/*.test.mjs`: 50/50 geçti.
- emir'in onayı bekleniyor (PR, main'e alınmadı). Ayrıca düşünüldü ama uygulanmadı: "seviyeyi indir" gibi açık bir
  çevrimdışı düğmesi — zaten tüm N5 ve açık seviyeler önbellekte olduğundan ayrı bir özelliğe gerek görülmedi.
## 21 Aralık: markaya özel bildirim/UI sesleri eklendi (PR, dal claude/project-thread-ix999v)
- emir'in bugün seçtiği ElevenLabs sesleri (A2 başarım, B1 doğru cevap/ders tamam, C3 nazik hatırlatma) gerçek
  dosya olarak eklendi: `audio/sfx/achieve.mp3`, `correct.mp3`, `reminder.mp3`. D (seri koruma uyarısı) hiçbir emir
  seçimi tutmamıştı; onun yerine iki yeni doku üretildi (sıcak şamisen pençe vuruşu / kağıt yelpaze+çan), şamisen
  seçilip `streak.mp3` yapıldı — emir isterse diğerini (kağıt yelpaze) ya da tamamen başka bir doku isteyebilir.
  Orijinal flow YkXZecuboPFqLymrjOgf'ün eski imzalı linkleri süresi dolmuş olabileceğinden, aynı promptlarla
  (A/B/C) ve iki yeni promptla (D adayları) node'lar yeniden çalıştırıldı — ses üsluplarının aynısı, tek tek
  dosyalar birebir aynı olmayabilir.
- `js/motivation.js` A.sfx(kind): artık `badge`→achieve, `ok`/`win`/`done`→correct, yeni `remind`→reminder, yeni
  `streak`→streak.mp3 çalar (Web Audio ile sentezlenen eski ton önce denenmeden, dosya varsa o çalınır); `bad`
  (yanlış cevap) hâlâ sentezlenmiş ton, yeni ses üretilmedi. Ayarlar → ses efekti anahtarına (`A.S.settings.sfx`)
  uyar.
- `js/streak.js`: seri tehlikede modalı (`show()`) açılırken `A.sfx('streak')` çalar.
- `js/remind.js`: web'de sekme açıkken gösterilen hatırlatma bildirimi (`show()`) artık `A.sfx('remind')` çalar.
  Android yerel bildirim kanalı `study` → `study2` olarak yeniden oluşturuldu (kanal sesi oluşturulduktan sonra
  değiştirilemediği için) ve `sound: 'rg_reminder.wav'` eklendi (`mobile/android/app/src/main/res/raw/rg_reminder.wav`,
  C sesinden ffmpeg ile wav'a çevrildi); eski `study` kanalı `deleteChannel` ile temizleniyor. Bunun için yeni bir
  AAB gerekir — `mobile/android/app/build.gradle` versionCode 9→10, versionName 2.2.1→2.2.2.
- `sw.js`: CACHE `202612211300`'e bumplandı, 4 yeni ses dosyası FILES'a eklendi (çevrimdışı önbellek/açılış).
- `node --test tests/*.test.mjs` 50/50, `node tests/smoke.mjs` geçti (JS hatası yok, 2 ekran boyutu × 14 sayfa).
- Açık kalanlar: emir'in E/F (şamisen/kağıt yelpaze) arasında kendi seçimi henüz yok — şamisen varsayılan olarak
  kullanıldı, isterse değiştirilir. iOS yok (uygulama yalnız web+Android).
- 21 Aralık 13:xx güncelleme: emir ilk başarım sesini "kulak tırmalayıcı" buldu. 3 yeni aday üretildi (parlak
  sıçramalı çan ×4 varyant, temple bell+power-up, ksilofon/marimba fanfarı); emir marimba fanfarını seçti.
  `audio/sfx/achieve.mp3` o sesle değiştirildi, sw.js CACHE tekrar bumplandı (aynı dosya adı farklı içerik).

## 21 Aralık: JLPT seviye düzeltmesi uygulandı — 〜ために ve 〜まま N4'ten N3'e taşındı
- emir'in onayıyla (Bunpro ile doğrulanmış karar), `data/lv-n4-gram.js`'teki n4g21 (〜ために・〜ように) ve
  n4g32 (〜まま) dersleri kaldırılıp `data/lv-n3-gram.js`'e yeni bir ünite (12. ünite, n3g33/n3g34) olarak
  eklendi. EN l10n anahtarları (`data/l10n/en/lv-n4.js`, `lv-n3.js`) buna göre yeniden indekslendi/taşındı —
  `js/l10n.js`'nin setPath mantığına göre 0 "bayat" anahtar kaldı (doğrulandı).
  `worker/content-ids.js`, `node tools/gen-league-data.mjs` ile yeniden üretildi.
- **Bilinen kullanıcı etkisi (emir onayladı):** bu dersleri daha önce N4'te bitirmiş gerçek kullanıcıların
  ilerleme kaydı (`A.S.lv.N4.les.n4g21/n4g32`) öksüz kalacak, N3'te sıfırdan görünecek. Ünitedeki diğer
  derslerin numarası da kaydı (7.1→7.1 kalıyor ama 7.2/7.3 kayıyor gibi, ünite içi index bazlı).
  Bu, ilerleme verisi kaybı değil sadece o 2 dersin "yapılmadı" görünmesi.
- `sw.js` CACHE sürümü artırıldı (içerik dosyaları değişti).
- Rapor: `docs/denetim/jlpt-ders-tasima-2026-12-21.md`.
- Bununla JLPT seviye denetim serisi (gramer + kelime + kanji, N5→N1) tamamen kapandı.

## 21 Aralık: PR #73 ikiye bölündü — yalnız aydınlatma/bilgilendirme kısmı yeni PR'da (claude/project-thread-yinnwd-aydinlatma)
- emir: "aydınlatma metni yayınlanabilir, künye şikâyet şu anda kalabilir" dedi. PR 73'ün tamamı yerine, yalnız
  bilgilendirme niteliğindeki kısımlar `main`'den yeni bir dala taşındı ve ayrı bir PR açıldı:
  `js/premium.js` (ödeme ekranında otomatik yenileme açıklaması), `privacy.html` (toplamadığımız veriler + şifre
  Firebase scrypt hash açıklaması, her iki dilde), `js/settings.js` ve `js/account.js` (gizlilik bağlantısı etiketi
  "Aydınlatma metni ve gizlilik"/"Privacy notice" olarak değişti), `sitemap.xml` (privacy.html lastmod), `worker/index.js`
  (hesap e-postalarına "pazarlama e-postası göndermeyiz" alt yazısı, contact.html'e link OLMADAN), `sw.js` (CACHE
  bump, FILES değişmedi).
  **Bilerek dışarıda bırakıldı**: `contact.html` (künye + adres + şikâyet süreci), `js/profile.js` ("Bu kullanıcıyı
  bildir" düğmesi), `js/feedback.js` ve `worker/feedback.js` (şikâyet geri bildirim türü), `terms.html` §3 şikâyet
  cümlesi. Bunlar PR 73'te (claude/project-thread-yinnwd, hâlâ açık) duruyor; emir "bir gün hatırlat" dedi, acil değil.
- `node --test tests/*.test.mjs` bu dalda da çalıştırılacak, sonra push + yeni PR.

## 21 Aralık: N1 soru denetimi (TR+EN) + JLPT seviye uygunluğu — hiç hata bulunmadı (N5→N1 serisi tamamlandı)
- N2'nin ardından N1 (10 ünite, 28 dilbilgisi dersi, 11 dinleme, 1 okuma, 2699 kelime, 3541 EN geçersiz
  kılma) denetlendi — doğruluk + JLPT seviye uygunluğu birlikte. Rapor: docs/denetim/n1-soru-denetimi-2026-12-21.md.
  Sıfır hata — kod/veri değişikliği yok.
- Bununla N5→N4→N3→N2→N1 soru denetim serisi tamamlandı. Açık kalan tek karar: N5/N4'teki birkaç dersin
  seviye etiketi (docs/denetim/jlpt-seviye-uygunlugu-2026-12-21.md) — emir'in kararı bekleniyor.

## 21 Aralık: N2 soru denetimi (TR+EN) + JLPT seviye uygunluğu — hiç hata bulunmadı
- emir kota sıfırlanınca N2/N1'e devam onayı verdi. N2 (10 ünite, 30 dilbilgisi dersi, 11 dinleme,
  1 okuma, 1905 kelime, 2788 EN geçersiz kılma) denetlendi; artık her denetimde JLPT seviye uygunluğu
  da kontrol ediliyor (emir'in yeni standing kuralı, bkz. docs/denetim/jlpt-seviye-uygunlugu-2026-12-21.md).
  Rapor: docs/denetim/n2-soru-denetimi-2026-12-21.md. Sıfır hata — kod/veri değişikliği yok.
- Düzeltme (kendi kendine): PR #99'u incelerken N3 raporumdaki "isimli karakter = muaf" kuralının
  yanlış uygulandığı görüldü (n3d1); doğrusu: muafiyet yalnızca TEKRARLAYAN hikâye kadrosu için
  geçerli, tek seferlik isimli bir alıştırma karakteri için değil. PR #99 bunu doğru düzeltti;
  bundan sonraki denetimlerde (N1 dahil) düzeltilmiş kural kullanılıyor.
- N1 denetimine devam ediliyor.

## 21 Aralık: JLPT seviye uygunluğu kontrolü (N5/N4/N3) — bulgu raporu, emir kararı bekleniyor
- emir'in yeni standing kuralı: her Japonca denetiminde doğruluk/çeviri yanında JLPT seviye uygunluğu da
  kontrol edilecek. N5/N4/N3'e geriye dönük kontrol yapıldı (sadece dilbilgisi; kelime listeleri bu turda
  kontrol edilmedi — tokenizer/kuromoji kurulu değil, kapsam dışı bırakıldı).
  Rapor: docs/denetim/jlpt-seviye-uygunlugu-2026-12-21.md.
- Bulgu: N5'in son dersleri (9.3, 10.1, 10.3, 11.3) ve N4'ün bazı konuları (özellikle 尊敬語/謙譲語,
  使役受身形, らしい, まま, ところだ ailesi) yaygın kaynaklarda farklı seviyeye (çoğunlukla bir seviye
  yukarı) sayılıyor. Resmi 2010-sonrası liste yok, bu yüzden "kesin hata" değil, emir'in kararına bırakıldı:
  olduğu gibi bırak mı, yoksa dersleri seviyeler arası taşıyacak ayrı bir PR mi planlansın.
- N2/N1 denetimi emir'in onayı gelene kadar başlamayacak (kota nedeniyle duraklatıldı).

## 21 Aralık: N3 soru denetimi (TR+EN) — hiç hata bulunmadı
- N4'ün ardından N3 (32 dilbilgisi dersi, 12 dinleme, 1 okuma, 2140 kelime, 394 kanji) denetlendi.
  Rapor: docs/denetim/n3-soru-denetimi-2026-12-21.md. Bu hafta kod değişikliği gerekmedi — içerik sağlam.
  n3d1'deki "Ayşe Demir" karakterinin Türk kimliği N4'tekinden farklı: isimli karakter repliği olduğu
  için (N5 hikâye karakterleri gibi) değiştirilmedi.
- N2/N1 onay sonrası ayrı haftalık denetimler olarak yapılacak.

## 21 Aralık: N4 soru denetimi (TR+EN), japonca-icerik-denetimi becerisi
- emir onayıyla N4'teki tüm soru/alıştırmalar (36 dilbilgisi dersi, 12 dinleme diyaloğu, 1 okuma, 668 kelime)
  TR ve EN sürümüyle denetlendi. Rapor: docs/denetim/n4-soru-denetimi-2026-12-21.md.
- Dilbilgisi ve cevap anahtarlarında sıfır hata bulundu (N4 içeriği çok sağlam). Tek düzeltme: n4g26 (謙譲語)
  örneğindeki "Türkiye'den geldim / I came from Turkey" → "Osaka'dan geldim / I came from Osaka" (emir'in
  yerelleştirme kuralı: İngilizce okuyucu Türk varsayılmasın; bu bir karakter repliği değil, genel örnekti).
  data/lv-n4-gram.js + data/l10n/en/lv-n4.js, 2 satır.
- data/lv-n4-words.js'ye dokunulmadı (açık PR #83, #92 orada çalışıyor); zaten 668 kelimenin tamamında sorun
  yoktu.
- N3/N2/N1 onay sonrası ayrı haftalık PR'lar olarak yapılacak.

## 21 Aralık: açık PR'lar tek PR'da birleştirildi, yasal metinler (#73) dışarıda bırakıldı (PR #82, claude/project-thread-khobkp)
- emir'in isteğiyle PR 75, 76, 77, 78, 79, 80, 81 tek bir dalda (`main`'den başlayarak sırayla merge) birleştirildi.
  **PR 73 (künye, şikâyet süreci, aydınlatma metni) bilerek dışarıda bırakıldı** — emir bu güncellemede yasal/hukuki
  metinlerin görünmesini istemedi ("yarın yayınlarız" dedi, bu PR o olmadan hazır). 73 ayrı açık PR olarak duruyor,
  istediğinde ayrı ya da bir sonraki birleştirmede eklenir.
- Çakışmalar (73 olmadan daha az ve basit): `sw.js` (CACHE her seferinde en yeniyle, sonda taze sürüme `202612210205`
  bumplandı; FILES 79/80'in yeni dosyalarıyla birleşti — contact.html YOK, img/scene/*, img/kon/* VAR), `DEVAM.md`
  (her bölüm korundu), `css/pages.css` + `js/nav.js` (79/80'in yeni bölümleri yan yana; hikâye başlığı PR77'nin
  kararına göre "The Way of the Kitsune" tutuldu, 80'in eski "Kitsune's Path"i reddedildi; 80'in sözlük menü girdisi
  korundu), `data/l10n/en/lv-n4.js` ve `data/l10n/en/n5.js` (76/77/81'in aynı anahtara dokunduğu birkaç satır:
  77'nin yazım düzeltmeleri — "beklettim", "dilbilgisi", "matcha" — kazandı; "Turkey" (Türkiye değil) kuralı korundu).
  `js/feedback.js` ve `terms.html` bu sefer çakışmasız birleşti (73 olmadığı için: feedback.js yalnız 76'nın simge
  sistemini taşıyor, report()/guestForm(o) yok; terms.html'de yalnız 78'in ElevenLabs cümlesi var, şikâyet cümlesi yok).
- `tests/en-ui.test.mjs` PR 81'in ders 33'teki üçüncü ipucu kelimesi ("vaktimiz") için eksik İngilizce çevirisini
  yakaladı; `data/l10n/en/n5.js`'e eklendi. `node --test tests/*.test.mjs`: 50/50 geçti. CSP hash denetimi temiz.
- PR 78 (ElevenLabs sesleri) birleştirme anında hâlâ aktif üretim alıyordu; en güncel commit (05eae3f) alındı.
- main'e alınmadı; emir'in onayını bekliyor (büyük olasılıkla yarın).

## 20 Aralık: N5 soru denetimi (TR+EN), japonca-icerik-denetimi becerisi
- emir'in isteğiyle N5'teki ~820 soru/alıştırmanın TR ve EN sürümleri denetlendi: Japonca
  cümle doğruluğu, kendi dilinde doğal çeviri, cevap anahtarı (kp) tutarlılığı, yerelleştirme.
  Rapor: `docs/denetim/n5-soru-denetimi-2026-12-20.md`.
- Gerçek hatalar düzeltildi: `data/n5-lessons.js`'te 2 TR kaynak hatası ("maça"→"matcha" yazım
  hatası L10.3; L12.1 çeviri alıştırmasının kp'sine "vaktimiz" eklendi — `js/engine.js`
  `checkTrans` alt dize aradığından "vaktimiz" içinde "vakit" geçmiyordu, doğru yazan öğrenci
  yanlış işaretlenebilirdi). `data/l10n/en/n5.js`'e PR 76'nın yöntemiyle (ek `Object.assign`
  bloğu, çakışmasız) 13 EN düzeltme eklendi: とても=very (öğrenci "often" görüyordu), テーブル=table
  (desk değil), コンビニ=convenience store (supermarket değil), デパート=department store, Ayşe için
  "he"→"she", tekrarlanan "English" seçeneği→"Turkish", birkaç kp (anahtar kelime) hatası.
- emir'in yerelleştirme isteği (TR sorusu Türk öğrenciye, EN sorusu kendi kitlesine göre)
  kontrol edildi: PR 76'nın zaten düzelttiği 3 alıştırma dışında, "Ben Türk'üm" örnekleri hep
  karakterin (Ali/Ayşe/Mehmet, hepsi Türk) kendi anlatımı olduğundan sorun değil; değiştirilmedi.
- PR 76 (bilinen hatalar) ve PR 77 (genel içerik denetimi) ile dosya çakışması yok: bu PR
  yalnız `data/n5-lessons.js`'te 2 satır ve `data/l10n/en/n5.js`'in sonuna yeni, ek satırlar
  ekliyor.
- N4/N3/N2/N1 denetimi emir'in onayıyla, her biri ayrı haftalık PR olarak yapılacak.

## 20 Aralık: bilinen hatalar (claude/project-thread-5kpj6d)
- 1) İngilizce arayüzde çeviri alıştırmaları: yön etiketi "Japanese → English / English → Japanese" (`js/engine.js` dirLabel, `data/i18n-ui.js`),
  geri bildirim metinleri (İyi çeviri, anahtar noktalar, model çeviri, uyarı) arayüz diline göre. Veride 142 alıştırmanın hepsi zaten
  çevrilmişti (doğru, değiştirilmedi); yalnız 2 beklenen cevap Türkçe kalmıştı: ders 2.2 "bu" → "this", ders 8.2 "su" → "water".
  Öğrenciyi Türk sayan 3 alıştırma İngilizcede yansız cümleyle değişti (Türkçe arayüz aynı): ders 2.1 "Anna is American.",
  ders 2.2 "I'm a student too.", okuma R1 "Ali is Turkish." (`data/l10n/en/n5.js` sondaki Object.assign bloğu).
  `js/l10n.js` artık dizi alanını (kp) bütün olarak değiştirebilir (kaynakla yapıca aynıysa).
  Test: `tests/en-ui.test.mjs` (veri taraması, izin listesi: Japonca + özel adlar) + `tests/smoke.mjs` 4b (İngilizce #reading-r1, #lesson-2-1
  ekranda tarama, "I am a student" kabul edilir; Türkçe arayüzde etiket "Japonca → Türkçe" kalır).
  Dokunulmadı (emin değilim, karar emir'in): kelime örnekleri ve okuma metinlerindeki Türk karakterler/İstanbul (içerik, 3. kişi).
- 1b) emir (20 Ara, başka bir dala yazdığı genel kural): her arayüz kendi diline göre yerelleştirilsin, İngilizce konuşana "Türküm"
  gibi cümleler verilmemeli. Bulunan açık hata düzeltildi: İngilizce metinde 6 yerde yanlışlıkla "Türkiye" (Türkçe yazım) kalmıştı,
  "Turkey" yapıldı (`data/l10n/en/n5.js`, `lv-n3.js`, `lv-n4.js`). `tests/en-ui.test.mjs` ALLOW listesinden "Türkiye" çıkarıldı.
  emir'in kararı (20 Ara, karar kartı): "başka ülkeye değiştir" — Ali/Emine/Mehmet/Ayşe ve Türkiye/İstanbul, İngilizce arayüzde
  Pierre/Claire/Marc/Sophie ve Fransa/Nice oldu (Türkçe arayüz aynı kaldı, temel veri değişmedi). `js/l10n.js`'nin aynı yol üzerinde
  hem Japonca metni hem çeviriyi bağımsızca değiştirebildiği doğrulandı (her ikisi de aynı yaprağın kayıtlı Türkçe/Japonca değeriyle
  eşleşmeli); ses: VOICEVOX dosyası yoksa cihaz TTS'ine düşüyor (`js/audio.js`), kırılma yok. Kapsam: `data/n5-lessons.js`,
  `n5-reading.js`, `n5-vocab.js`, `n5-listening.js` içinde 4 karakter + ülke/şehir geçen 145 yol, `data/l10n/en/n5.js` sonuna
  tek Object.assign bloğu olarak eklendi (üretici betik atıldı, tekrar lazım olursa yeniden yazılır). BİLEREK DEĞİŞMEDİ: ders 1.2
  (katakana alıştırması, トルコ/イスタンブール salt yabancı-sözcük örneği) ve vocab 738/739 ("トルコ人"/"トルコ" kelime kartlarının
  kendisi — öğretilen kelime bu, değiştirmek yanlış olur). vocab.4 örneği ("kırmızı-beyaz Türkiye'nin renkleri") Fransa bayrağı
  mavi-beyaz-kırmızı olduğu için yanlış olurdu; "Japonya'nın renkleri" yapıldı (gerçek ve nötr). Test: `node --test`, `tests/smoke.mjs`,
  elle #reading-r1/r2/r6/r11 ve ders 1.3/2.1/2.2 İngilizce arayüzde kontrol edildi.
- 2) Seviye seçici (`js/levels.js` sel.onchange): kodda doğrulandı, yalnız `lv-nX-…` ve `n5-…` tanınıyordu. Artık N5 ayrıntı adresinin ilk
  parçası bölüme eşlenir (ders→dersler, okuma/okux→okuma, dinleme→dinleme, hafta→sınavlar, yaz/n5-kanji→kanji) ve yeni seviyenin liste
  sayfasına gidilir. `tests/smoke.mjs`: 390 ve 1440 px'te 5 sayfadan N5 → N1 → N5 (eski kodla test başarısız oluyordu).
- 3) "Hata bildir" simgesi (`js/feedback.js` decorate, `css/nav.css` .rgfb-i): her sınav/alıştırma sorusunun (`.sess .genko`), çeviri
  alıştırmasının (`.card.trans`), anlama sorusunun (`.rq`), kelime kartının (`li.wc`), kelime tablosu satırının (`.vtable`, deste tablosu)
  ve deste aramasındaki sözlük sonucunun sağ altında küçük bayrak simgesi. Mevcut `[data-feedback]` akışını açar: misafirde form
  ("Nerede: Soru 3/25: …"), hesaplıda `js/account.js` formu ("Nerede?" alanı önceden dolu). Kayıt aynı (`reports`, `where` alanı;
  `worker/feedback.js` artık misafirden `where` alır). Süre duvar saatine bağlı, form açıkken işlemeye devam eder; form açıkken
  sınav kısayol tuşları soruyu cevaplamaz (`js/engine.js`). "Daha fazla" menüsündeki ve sayfa altındaki eski yer DURUYOR (emir'e soruldu).
  Test: `tests/smoke.mjs` (simge, formdaki öğe bilgisi, N4 süreli denemede süre ilerliyor, 1 tuşu cevaplamıyor).
- 4) Sözlük örnek cümleleri: `tools/check-dict-ex.mjs` (kuromoji ile kelime sınırı + furigana ile okunuş denetimi; kuromoji depoya
  eklenmedi, nasıl kurulacağı dosyanın başında). `data/dict/ex.json` 913 cümleden 110 şüpheli: 88 kesin yanlış, 22 emin değilim.
  Liste ve öneriler: `docs/denetim/ornek-cumleler.md`. VERİ DEĞİŞMEDİ, emir'in onayını bekliyor. Kök neden `tools/gen-dict-ex.mjs`
  (katakana "・" bölme, "adj" adlarını gövdeye kesme, okunuşa bakmama); üretici düzeltmesi de onay bekliyor.
- 5) Kitsune'nin Yolu: hikâye metinlerine dokunulmadı (emir yeni metin verecek). Kelime kontrolü ve 1. bölüm kilidi seçenekleri:
  `docs/denetim/kitsune-bolum1.md`. きつね/ちゃがま/ちょうちん hiçbir JLPT listesinde yok; しっぽ N2, かたな N3, さむらい N1'de.
  emir'in kararı (20 Ara): bölümler derse bağlı. İlk sürüm (yalnız N5: 9.1/10.3/11.3/12.3) emir'in isteğiyle tüm 20 bölümü
  kapsayan seviye denetimine göre değişti: `docs/denetim/kitsune-seviye.md` (bölüm bölüm tablo, seviye üstü yapı/kelime, TR/EN kaymaları).
  `js/story.js` LES: N5 1–4 → ders 11.3; N4 5 → 8.1, 6–8 → 11.3; N3 9–12 → 11.4; N2 13 → 6.3, 14–16 → 10.4; N1 17–20 → 2.2
  (N4–N1: dersten %80). Okunmuş bölüm ve seviyesi geçilmiş bölümler açık kalır. Duman testi kilit yazılarını ve N4 8.1 → 5. bölüm açılmasını denetler.
  17. bölümde büyük ihtimalle yazım hatası: 「道をにあらず」 (emir'e bildirildi, metne dokunulmadı).
  "Daha fazla" menüsündeki eski "Hata bildir" yeri: emir "Kalsın" dedi.
## 20 Aralık: Türkçe ve İngilizce içerik denetimi (claude/project-thread-qeqj4c)
- Site Playwright ile Türkçe ve İngilizce arayüzde ~700'er sayfa + soru ekranları gezilerek tarandı; görünen metinler hunspell
  (tr_TR LibreOffice, en_US/en_GB) ile denetlendi, cümleler okundu. Tam tablo: docs/denetim/icerik-denetimi-2026-12-20.md.
- İngilizce arayüzde kalan Türkçe: N5 program ritmi (js/app.js lead artık TL()), N4–N1 ses oynatıcı (js/audio.js), ilerleme özeti,
  Bugün blok başlıkları/uyarıları, N5 ders soru geri bildirimi ("Yanlış./Doğrusu"), ses laboratuvarı anlamları (js/audiolab.js).
- js/i18n-dom.js: İngilizcede sayı biçimi genel kural: "%80" → "80%", "~1.500" → "~1,500" (sözlükte olmayan metinlerde de).
- Hikâye adı İngilizcede tek: "The Way of the Kitsune" (eskiden yer yer "Kitsune's Path").
- Veri düzeltmeleri tools/metin-duzeltme.mjs listesinde (tekrar çalıştırılabilir; l10n kaynak metinleri de birlikte değişir).
  tests/metin-duzeltme.test.mjs düzeltmelerin bir birleştirmeyle geri gelmediğini denetler. Sonra `node tools/gen-static.mjs`.
- emir'in kararı (20 Ara): metinlerde TDK yazımı "dil bilgisi"; adresler /jlpt/nX/dilbilgisi/ aynı kalır (tools/metin-duzeltme.mjs DB_RE, gen-static).
- emir'in kararı (20 Ara): her arayüz kendi dilini gösterir. Kanji sayfasında Türkçe arayüzdeki "EN: …" satırı kaldırıldı (js/levels.js);
  İngilizce arayüz İngilizce anlamı gösterir. N4–N1 kanji ve kelimelerin hepsinde Türkçe anlam var ("EN" etiketi yalnız eksik olursa çıkar).
- Bu işte dokunulmadı (paralel "Fix known bugs in English UI and levels" işinde): çeviri alıştırmaları, Türk kullanıcıya özel
  İngilizce cümleler, data/i18n-ui.js, js/levels.js, js/story.js, sözlük örnek cümleleri. Oraya düşen bulgular tabloda "diğer işte".
## 20 Aralık: kana sesleri ElevenLabs ile yenilendi (claude/project-thread-pkfzw5)
- 104 hiragana + 104 katakana sesi ve uzun ünlü/っ alıştırmasının 12 kelimesi ElevenLabs "Kaori" sesiyle, `eleven_v3`
  modeliyle yeniden üretildi (emir dinleyip seçti; v2 Japoncada kötü, kullanılmaz). Dosya adları aynı (ses yuvası 2).
- Hiragana ve katakana aynı sesi paylaşır; tek kana katakana gönderilir (は/へ/を edat okunmasın).
- v3 kısa metinlerde sonu kesebiliyor: metnin sonuna "。" eklemek çözüyor (せんせい için "…"). 23 ses böyle yeniden üretildi.
- Araç: `tools/eleven_kana.py` (`--from <klasör>` indirilmiş MCP çıktısını kodlar). Harcama ~250 kredi (40.000'den).
- `sw.js`: CACHE artırıldı, eski kana sesleri cihaz önbelleğinden silinsin diye `stale-5`. Ses kredisi ve kullanım koşulları güncellendi.
- Sıradaki (emir onayı bekliyor): N5 sesleri parça parça. VOICEVOX'un yanlış okuduğu 22 N5 kelimesi bulundu
  (ör. 何曜日, 丈夫, 明後日); üretimde kanji değil okunuş gönderilecek. Veri tuhaflığı: n5-vocab 伯父 r=おじさん.
- 21 Aralık, N5 dersleri 1. parça: emir onayıyla (tüm 40.000 kredi gerekli seslere) N5 ders seslerinin 794'ü Kaori v3 ile
  yenilendi (aynı dosya adları, yuva 2). Metin kanjisiz okunuşla gönderilir (ruby okunuşu, ders sözlüğü, "X = kana" kısmı);
  Türkçe/Latin parçalar atılır, N5 → エヌご. "ははは" gibi gülme sanılabilecek yerlere boşluk konur (はは は).
  Kalite denetimi: sonu kesik görünen 35 ses (son 50 ms'de ses yüksek) bu parçaya alınmadı, sonuna "…。" ile yeniden üretilecek.
  `sw.js` STALE_AUDIO artık Set, işaret `stale-6`. 22 yanlış okunan kelime sorun değil: uygulama kelimede okunuşu çalar.
- ElevenLabs MCP'nin günlük üretim sınırı var (~800 ses/gün); kredi değil sınır bağlıyor (21 Ara 02:00'de 5.000/40.000 kredi kullanılmıştı).
  Kalan sıra: ~560 ders sesi (+35 yeniden), sonra N5 okuma, dinleme (erkek ses Tabata yOFvKyNPC53Rtmf3k3nI, yuva 11), deneme, kelime örnekleri, kanji; sonra N4.
## 20 Aralık: Higgsfield sahneleri ve boyalı Kon (claude/project-thread-hgy3zx)
- Görseller Higgsfield (seedream 5.5) ile özgün üretildi, küçük webp: `img/scene/` (Bugün gün doğumu/gece, Yolculuk haritası) ve `img/kon/<mood>.webp` (256 px, şeffaf).
- Bugün: `js/hub.js` `sceneHtml` üst sahne (TR/EN karşılama + seri). Görsel CSS arka planı (`css/pages.css`), temaya ve genişliğe göre yalnız biri iner.
- Yolculuk: `js/path.js` harita şeridi seçili seviyenin durağına kayar (N5 köy → N1 kale), "buradasın" rozeti.
- `A.konArt(mood,size)` (`js/mascot.js`): Bugün odağı, gün sonu kartı, başarım penceresinde boyalı kırmızı kimonolu Kon; < 48 px'te SVG kalır.
- Discord çıkartma/emoji paketi proje dosyalarında (`discord-kon-paketi/`), depoda değil.
## 20 Aralık: Sözlük her yerden, derslerde dokun-öğren (claude/project-thread-xfr5gx)
- Yeni sayfa `#dictionary` (iç ad `sozluk`, `#dictionary-<sözcük>` doğrudan arar): `js/perks.js` V.sozluk. Önce uygulamanın N5–N1 kelime/kanji
  kartları, sonra genel sözlük (JMdict, data/dict, ilk açılışta ~4 MB). Japonca, kana, romaji, Türkçe, İngilizce; çekimli biçim (食べました → 食べる,
  `A.lookupWord`). TR arayüzde İngilizce arama, sözlükte eşleşen uygulama kartını gösterir (eat → 食べる). Son 8 arama `localStorage rg-dict-recent`.
- Açılış yolları: üst çubukta 🔎 (`#dictbtn`, telefonda yalnız simge; ≤440 px aralıklar küçüldü, ≤374 px yalnız mühür), menü Öğren → Sözlük,
  sözcük baloncuğunda "Sözlükte aç" (`A.openDict`), metin seçince çıkan "Sözlükte ara" çipi (`#selchip`, sınav/alıştırma oturumlarında yok).
- Sözcük baloncuğu artık konu anlatım derslerinde de (N5 `#lesson-…`, N4–N1 `#lv-nX-lesson-…`): `js/readx.js` lessonTips, #view'i izler.
  Alıştırma, okuma soruları, çeviri ve mini sınav bölgeleri hariç (LESSON_SKIP). `A.bindWordTips(root, gl, {sel, box, skip})`.
- Yalnız web; yeni Android sürümü gerekmez.

## 20 Aralık: kana sesleri ElevenLabs ile yenilendi (claude/project-thread-pkfzw5)
- 104 hiragana + 104 katakana sesi ve uzun ünlü/っ alıştırmasının 12 kelimesi ElevenLabs "Kaori" sesiyle, `eleven_v3`
  modeliyle yeniden üretildi (emir dinleyip seçti; v2 Japoncada kötü, kullanılmaz). Dosya adları aynı (ses yuvası 2).
- Hiragana ve katakana aynı sesi paylaşır; tek kana katakana gönderilir (は/へ/を edat okunmasın).
- v3 kısa metinlerde sonu kesebiliyor: metnin sonuna "。" eklemek çözüyor (せんせい için "…"). 23 ses böyle yeniden üretildi.
- Araç: `tools/eleven_kana.py` (`--from <klasör>` indirilmiş MCP çıktısını kodlar). Harcama ~250 kredi (40.000'den).
- `sw.js`: CACHE artırıldı, eski kana sesleri cihaz önbelleğinden silinsin diye `stale-5`. Ses kredisi ve kullanım koşulları güncellendi.
- Sıradaki (emir onayı bekliyor): N5 sesleri parça parça. VOICEVOX'un yanlış okuduğu 22 N5 kelimesi bulundu
  (ör. 何曜日, 丈夫, 明後日); üretimde kanji değil okunuş gönderilecek. Veri tuhaflığı: n5-vocab 伯父 r=おじさん.
- 21 Aralık, N5 dersleri 1. parça: emir onayıyla (tüm 40.000 kredi gerekli seslere) N5 ders seslerinin 794'ü Kaori v3 ile
  yenilendi (aynı dosya adları, yuva 2). Metin kanjisiz okunuşla gönderilir (ruby okunuşu, ders sözlüğü, "X = kana" kısmı);
  Türkçe/Latin parçalar atılır, N5 → エヌご. "ははは" gibi gülme sanılabilecek yerlere boşluk konur (はは は).
  Kalite denetimi: sonu kesik görünen 35 ses (son 50 ms'de ses yüksek) bu parçaya alınmadı, sonuna "…。" ile yeniden üretilecek.
  `sw.js` STALE_AUDIO artık Set, işaret `stale-6`. 22 yanlış okunan kelime sorun değil: uygulama kelimede okunuşu çalar.
- ElevenLabs MCP'nin günlük üretim sınırı var (~800 ses/gün); kredi değil sınır bağlıyor (21 Ara 02:00'de 5.000/40.000 kredi kullanılmıştı).
  Kalan sıra: ~560 ders sesi (+35 yeniden), sonra N5 okuma, dinleme (erkek ses Tabata yOFvKyNPC53Rtmf3k3nI, yuva 11), deneme, kelime örnekleri, kanji; sonra N4.
- 21 Aralık, parça 2-7: toplam ~1.163/1.329 N5 ders cümlesi kalıcı olarak Kaori v3 ile yenilendi (PR 78). Günlük üretim sınırı
  saatte birkaç kez açılıp kapanıyor, her açılışta birkaç node çalıştırılıp hemen tekrar bloklanıyor; kredi sorun değil
  (40.000'in küçük bir kısmı kullanıldı). Tekrarlayan "sonu kesik" sorunu: aynı ~39-43 cümle her parçada yeniden eşleşip geri
  alınıyor (`eltools/regen-tail.json`, 77 madde, "…。" düzeltmesiyle yeniden üretilmeyi bekliyor — henüz gönderilmedi).
  21 Ara 09:20: main'e giren başka bir PR (#82 kombine, #76 bilinen hatalar) yüzünden PR 78 iki kez main ile birleştirildi
  (`sw.js` STALE_AUDIO iki taraftan gelen anahtarların birleşimi; ilk birleştirmede bir satır yanlışlıkla silinip sw.js syntax
  hatası oluşmuştu, hemen fark edilip düzeltildi, commit `53fcdf22`).
- 21 Aralık, parça 8-11: N5 ders cümlelerinin tamamı (1.329/1.329) en az bir kez üretildi, PR 78'de. Ayrıca `eltools/regen-tail.json`
  biriken "sonu kesik" listesinin tamamı (67 madde, dedupe edilmiş hali) "…。" eklenerek yeniden üretildi (RS00-RS03, commit
  `2bacbb4c` + `1422e632`); 49'u düzeldi, 18'i "…。" eklemesine rağmen hâlâ sonu kesik çıkıyor (v3'ün kısa/soru cümlelerinde
  tekrarlayan bir sınır gibi görünüyor — 「かえります」?, 「だから」?, 「まっすぐ」?, あしたくる？, こんばんは, ろっぴゃく,
  エヌいちと エヌにの あいだ, vb.); bunlar mevcut en iyi hal olduğu için tutuldu, daha fazla deneme yapılmadı.
  Bu parçalarda da PR 78 main ile birkaç kez daha çakıştı (main'e çok sayıda başka PR giriyor); her seferinde main birleştirilip
  `sw.js` CACHE/STALE_AUDIO çakışması çözüldü, testler (53/53) doğrulandı. Sıradaki: N5 okuma, dinleme (erkek ses Tabata
  `yOFvKyNPC53Rtmf3k3nI`, yuva 11), deneme sınavı, kelime örnekleri, kanji; sonra kredi kalırsa N4 → N1 (emir: tüm krediyi
  gerekli seslere harca). Yalnızca sesi gerçekten çalınan yerler güncellenir, sesi hiç kullanılmayan kanji/radikal metinlerine
  dokunulmaz.

## 18 Aralık: yasal önlemler (claude/project-thread-yinnwd)
- Premium ödeme ekranı (`js/premium.js`): her planda fiyat / dönem ve "kendiliğinden yenilenir" (deneme varsa deneme bitince alınacak ücret), düğmelerin altında "Otomatik yenileme" kutusu (nasıl iptal edilir, Play bağlantısı). Satın alma hâlâ KAPALI; görünüm sahte Play verisiyle test edildi.
- Yeni `contact.html` (TR/EN): künye (Ronin Studio, destek@/support@, barındırma), yanıt süreleri, şikâyet ve içerik kaldırma süreci (24 saat, 5651), e-posta/bildirim ve abonelikten çıkma politikası, Premium iptali. Ayarlar → Hakkında, privacy, terms ve iletişim e-postalarının altından bağlantılı. sw FILES + sitemap'e eklendi.
- Şikâyet: profilde "Bu kullanıcıyı bildir" (`js/profile.js`) → `A.feedback.report()` sade formu 'sikayet' türüyle açar; `/api/feedback` kabul eder (`worker/feedback.js` KINDS). Geliştirici paneli → Geri bildirim'de "⚑ Şikâyet / kaldırma" klasörü. Firestore kuralı değişmedi.
- `privacy.html`: toplanmayan veriler (konum yok, mikrofon kaydı cihazda, "Ne anlaşıldı?" tanımayı tarayıcı yapar), şifre saklama (Firebase Auth, tuzlanmış scrypt özeti). `terms.html` §3 şikâyet. Giriş ekranındaki bağlantı "Aydınlatma metni ve gizlilik".
- `worker/index.js` hesap e-postalarının altına gönderen satırı (Ronin Studio, destek adresi, "pazarlama e-postası göndermeyiz").
- Açık: künyede gerçek ad/adres yok (emir'in kararı); 5651 m.3 ve 6563 m.3 tanıtıcı bilgi olarak ad/unvan + adres ister. Premium satışı açılmadan sanal ofis ya da şahıs şirketi adresi önerildi.
- **21 Aralık güncelleme:** emir'in isteğiyle bu PR ikiye bölündü. Aydınlatma/bilgilendirme kısmı (premium.js, privacy.html,
  settings/account.js etiket değişimi, worker/index.js alt yazı) ayrı dalda (`claude/project-thread-yinnwd-aydinlatma`) ve
  ayrı PR'da (#85) `main`'e gönderildi. contact.html, "Bu kullanıcıyı bildir", şikâyet geri bildirim türü ve terms.html §3
  BU dalda (PR #73) kalmaya devam ediyor; emir "bir gün hatırlat" dedi, acil değil.

## 20 Aralık: bilinen hatalar (claude/project-thread-5kpj6d)
- 1) İngilizce arayüzde çeviri alıştırmaları: yön etiketi "Japanese → English / English → Japanese" (`js/engine.js` dirLabel, `data/i18n-ui.js`),
  geri bildirim metinleri (İyi çeviri, anahtar noktalar, model çeviri, uyarı) arayüz diline göre. Veride 142 alıştırmanın hepsi zaten
  çevrilmişti (doğru, değiştirilmedi); yalnız 2 beklenen cevap Türkçe kalmıştı: ders 2.2 "bu" → "this", ders 8.2 "su" → "water".
  Öğrenciyi Türk sayan 3 alıştırma İngilizcede yansız cümleyle değişti (Türkçe arayüz aynı): ders 2.1 "Anna is American.",
  ders 2.2 "I'm a student too.", okuma R1 "Ali is Turkish." (`data/l10n/en/n5.js` sondaki Object.assign bloğu).
  `js/l10n.js` artık dizi alanını (kp) bütün olarak değiştirebilir (kaynakla yapıca aynıysa).
  Test: `tests/en-ui.test.mjs` (veri taraması, izin listesi: Japonca + özel adlar) + `tests/smoke.mjs` 4b (İngilizce #reading-r1, #lesson-2-1
  ekranda tarama, "I am a student" kabul edilir; Türkçe arayüzde etiket "Japonca → Türkçe" kalır).
  Dokunulmadı (emin değilim, karar emir'in): kelime örnekleri ve okuma metinlerindeki Türk karakterler/İstanbul (içerik, 3. kişi).
- 1b) emir (20 Ara, başka bir dala yazdığı genel kural): her arayüz kendi diline göre yerelleştirilsin, İngilizce konuşana "Türküm"
  gibi cümleler verilmemeli. Bulunan açık hata düzeltildi: İngilizce metinde 6 yerde yanlışlıkla "Türkiye" (Türkçe yazım) kalmıştı,
  "Turkey" yapıldı (`data/l10n/en/n5.js`, `lv-n3.js`, `lv-n4.js`). `tests/en-ui.test.mjs` ALLOW listesinden "Türkiye" çıkarıldı.
  emir'in kararı (20 Ara, karar kartı): "başka ülkeye değiştir" — Ali/Emine/Mehmet/Ayşe ve Türkiye/İstanbul, İngilizce arayüzde
  Pierre/Claire/Marc/Sophie ve Fransa/Nice oldu (Türkçe arayüz aynı kaldı, temel veri değişmedi). `js/l10n.js`'nin aynı yol üzerinde
  hem Japonca metni hem çeviriyi bağımsızca değiştirebildiği doğrulandı (her ikisi de aynı yaprağın kayıtlı Türkçe/Japonca değeriyle
  eşleşmeli); ses: VOICEVOX dosyası yoksa cihaz TTS'ine düşüyor (`js/audio.js`), kırılma yok. Kapsam: `data/n5-lessons.js`,
  `n5-reading.js`, `n5-vocab.js`, `n5-listening.js` içinde 4 karakter + ülke/şehir geçen 145 yol, `data/l10n/en/n5.js` sonuna
  tek Object.assign bloğu olarak eklendi (üretici betik atıldı, tekrar lazım olursa yeniden yazılır). BİLEREK DEĞİŞMEDİ: ders 1.2
  (katakana alıştırması, トルコ/イスタンブール salt yabancı-sözcük örneği) ve vocab 738/739 ("トルコ人"/"トルコ" kelime kartlarının
  kendisi — öğretilen kelime bu, değiştirmek yanlış olur). vocab.4 örneği ("kırmızı-beyaz Türkiye'nin renkleri") Fransa bayrağı
  mavi-beyaz-kırmızı olduğu için yanlış olurdu; "Japonya'nın renkleri" yapıldı (gerçek ve nötr). Test: `node --test`, `tests/smoke.mjs`,
  elle #reading-r1/r2/r6/r11 ve ders 1.3/2.1/2.2 İngilizce arayüzde kontrol edildi.
- 2) Seviye seçici (`js/levels.js` sel.onchange): kodda doğrulandı, yalnız `lv-nX-…` ve `n5-…` tanınıyordu. Artık N5 ayrıntı adresinin ilk
  parçası bölüme eşlenir (ders→dersler, okuma/okux→okuma, dinleme→dinleme, hafta→sınavlar, yaz/n5-kanji→kanji) ve yeni seviyenin liste
  sayfasına gidilir. `tests/smoke.mjs`: 390 ve 1440 px'te 5 sayfadan N5 → N1 → N5 (eski kodla test başarısız oluyordu).
- 3) "Hata bildir" simgesi (`js/feedback.js` decorate, `css/nav.css` .rgfb-i): her sınav/alıştırma sorusunun (`.sess .genko`), çeviri
  alıştırmasının (`.card.trans`), anlama sorusunun (`.rq`), kelime kartının (`li.wc`), kelime tablosu satırının (`.vtable`, deste tablosu)
  ve deste aramasındaki sözlük sonucunun sağ altında küçük bayrak simgesi. Mevcut `[data-feedback]` akışını açar: misafirde form
  ("Nerede: Soru 3/25: …"), hesaplıda `js/account.js` formu ("Nerede?" alanı önceden dolu). Kayıt aynı (`reports`, `where` alanı;
  `worker/feedback.js` artık misafirden `where` alır). Süre duvar saatine bağlı, form açıkken işlemeye devam eder; form açıkken
  sınav kısayol tuşları soruyu cevaplamaz (`js/engine.js`). "Daha fazla" menüsündeki ve sayfa altındaki eski yer DURUYOR (emir'e soruldu).
  Test: `tests/smoke.mjs` (simge, formdaki öğe bilgisi, N4 süreli denemede süre ilerliyor, 1 tuşu cevaplamıyor).
- 4) Sözlük örnek cümleleri: `tools/check-dict-ex.mjs` (kuromoji ile kelime sınırı + furigana ile okunuş denetimi; kuromoji depoya
  eklenmedi, nasıl kurulacağı dosyanın başında). `data/dict/ex.json` 913 cümleden 110 şüpheli: 88 kesin yanlış, 22 emin değilim.
  Liste ve öneriler: `docs/denetim/ornek-cumleler.md`. VERİ DEĞİŞMEDİ, emir'in onayını bekliyor. Kök neden `tools/gen-dict-ex.mjs`
  (katakana "・" bölme, "adj" adlarını gövdeye kesme, okunuşa bakmama); üretici düzeltmesi de onay bekliyor.
- 5) Kitsune'nin Yolu: hikâye metinlerine dokunulmadı (emir yeni metin verecek). Kelime kontrolü ve 1. bölüm kilidi seçenekleri:
  `docs/denetim/kitsune-bolum1.md`. きつね/ちゃがま/ちょうちん hiçbir JLPT listesinde yok; しっぽ N2, かたな N3, さむらい N1'de.
  emir'in kararı (20 Ara): bölümler derse bağlı. İlk sürüm (yalnız N5: 9.1/10.3/11.3/12.3) emir'in isteğiyle tüm 20 bölümü
  kapsayan seviye denetimine göre değişti: `docs/denetim/kitsune-seviye.md` (bölüm bölüm tablo, seviye üstü yapı/kelime, TR/EN kaymaları).
  `js/story.js` LES: N5 1–4 → ders 11.3; N4 5 → 8.1, 6–8 → 11.3; N3 9–12 → 11.4; N2 13 → 6.3, 14–16 → 10.4; N1 17–20 → 2.2
  (N4–N1: dersten %80). Okunmuş bölüm ve seviyesi geçilmiş bölümler açık kalır. Duman testi kilit yazılarını ve N4 8.1 → 5. bölüm açılmasını denetler.
  17. bölümde büyük ihtimalle yazım hatası: 「道をにあらず」 (emir'e bildirildi, metne dokunulmadı).
  "Daha fazla" menüsündeki eski "Hata bildir" yeri: emir "Kalsın" dedi.

## 18 Aralık: ödüllü reklam sonrası takılma düzeltildi (claude/project-thread-nrw1hf)
- Otomatik hata (Android, #today, 18 Ara 16:57): `TypeError: h.then is not a function` → `js/ads.js` ödüllü reklam `finish`.
  AdMob köprüsünün `addListener`'ı bu cihazda söz değil doğrudan tutamaç döndürdü; `h.then` hata attı, `resolve` hiç çağrılmadı:
  seri koruma reklamı izlense de seri korunmadı, pencerenin düğmeleri kilitli kaldı, alt banner geri gelmedi.
  Düzeltme: `Promise.resolve(h)` (geçiş reklamında zaten böyleydi) + `place()` hata atsa da `resolve(v)` çağrılır.
  emir'in onayıyla etkilenen kullanıcıya (a_a) 17 Ara için bir kerelik seri koruması: `js/streak.js` GIFT (uid → gün).
  Seri zaten her etkinlikle işler (cevaplanan soru ya da ≥60 sn çalışma, `core.js` dayAct); kaçan gün ryo ya da reklamla korunur.

## 17 Aralık: Ayarlar → Gizlilik düzeltmeleri, arayüzde yapay zekâ adı yok (claude/project-thread-kvhypv)
- "Profilimi kimler görebilir" ve "Sıralamaya katılım" başka sayfaya bağlantıydı ve orada ayar yoktu (profil → ayarlara geri dönüyordu;
  sıralama sayfası varsayılan sekmede katılma seçeneği göstermiyordu). Artık Ayarlar → Gizlilik'te gerçek denetimler:
  `#st-pv` (Hesabı olan herkes / Yalnız arkadaşlarım → `settings.pv='f'`, pub'a `pv:1`) ve `#st-lb` (Genel sıralamada görün → `settings.lbHide`).
  `js/profile.js` uprofNew: `pv` varsa ve karşılıklı takip yoksa yalnız ad + avatar + kilit notu. Kısıt istemci tarafında (pub okuması hesaplı herkese açık).
- `firestore.rules` pub: isteğe bağlı `pv == 1`, alan sınırı 11, weekOk listesine `pv`. **Kural Firebase konsolundan yayımlanmalı.**
  Yayımlanana kadar `js/account.js` pv'yi düşürüp yeniden yazar (`APP._noPv`), Ayarlar'da "henüz etkin değil" notu çıkar.
- "Sahneye çık" başarımı: lig `on` artık ulaşılamadığı için hesap + kullanıcı adı + sıralamada gizli değil koşuluyla da kazanılır.
- Kimliksiz istatistik düğmesi web'de (misafir + hesaplı, yeniden yükleme sonrası) doğru kaydediyordu; açık/kapalı bildirimi netleştirildi.
- Arayüzden Claude/ChatGPT/OpenAI/"yapay zekâ" adları çıkarıldı (avatar künyesi, ses etiketi, ilerleme özeti, çeviri geri bildirimi, ses lab).
  N1 okuma/dinleme metinlerinin konusu "yapay zekâ" olanlar içeriktir, dokunulmadı.

## 16 Aralık: Bing ve IndexNow (claude/bing-indexnow)
- Site Bing Web Yöneticisi Araçları'na Search Console'dan aktarıldı (site haritasıyla). msvalidate etiketi gerekmiyor.
- IndexNow: kökte `abbf0d77f8e6c4b507dab874fa2077f0.txt` anahtar dosyası (silme, adını değiştirme). `tools/indexnow.mjs` değişen sayfaları
  api.indexnow.org'a bildirir; `.github/workflows/indexnow.yml` main'e her girişte yayını bekleyip çalışır, ilk seferde bütün siteyi gönderir.
  Elle: Actions → IndexNow → Run workflow (bütün site haritası). Yerelde deneme: `node tools/indexnow.mjs --dry --all`.
- llms.txt'deki "mock exams" ifadesi mağaza metniyle uyumlu olarak "JLPT-style practice tests" yapıldı.

## 16 Aralık: puan isteği, paylaşma, kimliksiz sayaçlar, ilk ders adımları, deneme sınavı (claude/project-thread-1vxtb5)
- `js/rate.js`: Play uygulama içi değerlendirme (yalnız Android, yerel `RGStorePlugin.java`, `com.google.android.play:review:2.0.2`).
  Şartların hepsi: başarılı oturum sonu (≥5 soru) ve sonuç ekranında, ≥3 çalışma günü, ≥5 oturum, kurulumdan ≥3 gün, o gün geçiş reklamı yok,
  son istekten ≥120 gün, toplam ≤3. Ön soru yok (Play kuralı). Neden sorulmadı: `APP.rateWhy()`. Reklam, istekten sonra 90 sn gelmez.
  Paylaş: `A.share` (Android `RGStore.share` → paylaş menüsü; web Share API; yoksa pano). Sonuç ekranında "Paylaş", Ayarlar → Hakkında'da
  "Arkadaşına öner" ve "Uygulamayı değerlendir". Yeni yerel eklenti → Android 2.2.0 (versionCode 8) gerekir; eski sürümde puan isteği yok, paylaş panoya düşer.
- `js/metrics.js` + `worker/metrics.js` (karar K16): `POST /api/m {e:[olay], p:'a'|'w'}` → Firestore `m/{UTC gün}` alanı `olay_p` +1.
  Kimlik/IP/çerez yok; her olay cihaz başına günde bir (bazıları ömür boyu bir). Olay listesi iki dosyada aynı tutulmalı.
  Okuma: geliştirici paneli → 📈 Kullanım (`GET /api/m?n=30`, yalnız ADMIN_UID). Ayarlar → Gizlilik'te kapatılabilir; privacy.html güncel.
  `firestore.rules`'a `m/{id}` kapalı kuralı eklendi (varsayılan zaten kapalı; yayın gerekmez).
- İlk ders (karar 7): `js/app.js` FIRST_STEPS, ders 1.1'de 3 küçük adım (あ satırı 5 soru → か〜な → は〜ん) + kelimeler/mini sınav.
  Durum `A.lv().les['1.1'].st`. Ders kimliği ve geçme ölçütü değişmedi. `js/layout.js` adım kartını başlığın altına koyar.
- Deneme sınavı (`defer: true`, N5 + N4–N1 iki deneme türü): cevap hemen puanlanmaz, Önceki/Sonraki ile değiştirilebilir, doğru cevaplar
  sonda; boş bırakılan yanlış sayılır (bitirirken uyarır). Süre dolunca boşlar "cevapsız". Aynı soru bir denemede iki kez gelmez.
- "Şu an aktif" (emir 16 Ara, "sadece canlı sayı"; PR 63): görünür + son 5 dk etkileşim varsa 5 dk dilim başına 1 sinyal
  (POST /api/m {live:1,p,v,u,s}) → Firestore ml/{YYYYMMDD-HHMM} toplamları; panelde kart + son 1 saat çubukları. Kimlik/IP yok.
- Kullanım sekmesi (emir 16 Ara): misafir/hesaplı sayısı (`guest`/`acct` olayları) ve "nereden geliyorlar" (kaynak ADI: google,
  discord, direct, jlpt sayfaları, android…; yeni cihaz + günlük ziyaret) + `utm_campaign` etiketleri (`mc/{gün}` ayrı belge).
  Tam adres/sayfa/arama sözcüğü tutulmaz; gizlilik metni güncellendi. Kişi listesi yok (kimlik tutulmuyor). Android'in Play'den
  kurulum kaynağı: Play Install Referrer (RGStore.installRef, 2.2.0/vc8; organik = "play"). "Nasıl açıyorlar": via_ (app/pwa/chrome/safari/samsung/firefox/edge/opera/yandex) + os_ ailesi; tam user-agent gönderilmez. Düzeltme: yeni cihazlar "new" sayılmıyordu (bugünün boş günlük kaydı).
- Hatırlatıcılar (`js/remind.js`, emir 16 Ara: "ortalama 2, en fazla 3"): kişinin yerel saatine göre günde en fazla 3 bildirim.
  1) seçilen saatte günlük; 2) hâlâ çalışmadıysa ~4 saat sonra "Hâlâ vaktin var" (yalnız dün/bugün çalışmış kişiye, en geç 19:30);
  3) yalnız akşam seri/dostluk serisi uyarısı ("serin bitiyor… yenile", 20:30–22:00). Çalışınca günün kalanı iptal. Kimlikler ID0+k*3+yuva. Bildirim söylediği yere açılır (ders → o ders). Alışkanlık saati (son 14 gün) yalnız ÖNERİLİR.
- İçerik: N4 okunuş alanları (n4v13/79/234/308/433/482/551/584/591), N2 n2v123, N5 v212 キロ → キロメートル (v211 キロ kaldı).
- `rg-sess-end` olayı (js/engine.js) oturum bitince {aborted, mode, defer, pct, n, pass} verir.

## 16 Aralık: giriş yapmışken açılışta giriş ekranı (claude/project-thread-nmwqfy)
- Neden: hızlı açılıştan (PR 56) sonra betikler Firebase oturumu geri gelmeden bitiyor; `js/story.js` DOMContentLoaded'da Bugün'ü
  yeniden çiziyor, `js/account.js`'in yönlendirmesi oturumu yok sanıp `#login`'e atıyordu (hesap yüklenince düzeliyordu).
- Düzeltme: `js/boot.js` `rg-auth-ready` gelince `window.RG_AUTH_OK` + `rg-auth-ok` (en geç 6 sn); `js/authfirst.js` (account.js'ten
  sonra) o zamana kadar misafir olmayan kullanıcıda yönlendirmeyi bekletir, sonra bir kez yapar; `js/shell.js` açılış perdesi oturumu
  en çok 6 sn bekler. Emülatörde giriş yapmış kullanıcıyla yeniden yükleme: önce giriş ekranı görünüyordu, artık görünmüyor.

## 16 Aralık: çıkış öncesi son geliştirmeler (claude/project-thread-07nudq, PR 56)
- Açılış: CSP artık `_headers`'ta (meta CSP önden yükleyiciyi kapatıyordu; geri ekleme). sw.js bu sürümün önbelleğindeki
  .js/.css/sayfayı doğrudan verir (CACHE her yayında artmalı, yoksa güncelleme gelmez); JSON önce ağdan. js/fonts.js,
  lv-mockpool tembel. Ölçüm araçları /tmp'deydi: Playwright + CDP ağ kısıtlama, yerel HTTP/2 + brotli.
- Desteler herkese ücretsiz (perk kontrolü kaldırıldı), silme/kart çıkarmada Geri al.
- İçerik: 25 Tatoeba örneği değişti (src alanı silindi = özgün). gen-dict-ex.mjs kelime sınırı; gen-static.mjs fitTitle + x-default EN.
- Sıralama: board() sırası olana altındakileri göndermez (tests/league.test.mjs).
- Kalan: ilk ders bölme (karar 7), kimliksiz sayaçlar (K16; presence zaten ≤10 dk'da bir yazıyor), konsol işleri.

## 16 Aralık: ana denetim 1. aşama (claude/project-thread-07nudq)
- Raporlar depoda DEĞİL (depo herkese açık): proje klasörü `denetim-2026-12-16/` (15 .md: ana rapor, Firebase, güvenlik, QA, SEO, ASO, Play, finans, rakip, sosyal, envanter, fatura, karar kaydı, yol haritası).
- `tests/rules-emulator.mjs`: 39 Firestore kural testi (emülatör; nasıl çalıştırılacağı dosyanın başında). Kural değişince çalıştır.
- `js/doctitle.js`: veri geç yüklenen sayfalarda (N3/N1 ders, deneme) sekme başlığı önceki sayfada kalıyordu; #view değişince yeniden okunur.
- Açık bulgular: liderlik tablosu kodu ilk 50'yi herkese gösteriyor (emir'in kararı "yalnız kendi sırana kadar"), çok cihazda bütün durum ezilir, ilerleme belgesi 900 KB sınırı, AdMob içerik derecesi sınırı yok.
## 16 Aralık: uçtan uca test turu ve hata düzeltmeleri (claude/project-thread-1m5o78)
- Düzeltildi: `js/interiors.js` Arkadaşlar sayfası kancası giriş yapmış kullanıcıda arama formunu siliyordu (arkadaş eklenemiyordu);
  `js/league.js` genel sıralamada "Sıralamada beni gizle" seçeneği yoktu (eklendi, `A.S.settings.lbHide` + `A.social.publish`);
  `js/placement.js` #placement-result her açılışta boş "Tebrikler" gösteriyordu (yalnız sınav az önce bittiyse; sonuç yoksa #placement);
  `js/ads.js` reklam SDK hataları sessiz yutuluyordu (artık `console.warn('[ads] …')`, debuglog yakalar); `js/feedback.js` Bugün'den
  gönderilen geri bildirimde sayfa adı "Ders 1.1" görünüyordu (artık "Bugün").
- Testler: `tests/smoke.mjs`'e regresyon adımları; `tests/rules-extra-emulator.mjs` (Firestore kuralları, emülatörde 53 kontrol, CI'da değil,
  çalıştırma notu dosyanın başında). Emülatörle hesaplı test düzeni: site kopyasında `firebase-config.js` emülatöre (9099/8080,
  proje demo-rg) yönlendirilir, CSP meta kaldırılır; Chromium `--disable-features=LocalNetworkAccessChecks`.
- Açık kalanlar (rapor): içerik verisi hataları (N4 okunuş alanları, N5 キロ iki kez), deneme sınavında cevap değiştirilemiyor ve doğru
  cevap anında görünüyor, ilk eşitlemede ryo içe aktarma tavanı 5000, `pub` gizli bayrağı yalnız istemcide süzülüyor.

## 16 Aralık: eksik sesler üretildi (claude/project-thread-tbmljm, PR 44)
- 621 yeni N4–N1 sesi + 19.243 genel sözlük sesi (kelime okunuşu ve ex.json örnekleri), VOICEVOX ile. Sözlük sesleri Ayarlar'da
  isteğe bağlı "Genel sözlük" paketi (228 MB, `audio/index-sozluk.json`).
- Yeni içerik eklenince: `node tools/audio-todo.mjs` (eksikleri `audio/todo.json`'a yazar) → VOICEVOX motoru 50021'de
  (`docker run -p 50021:50021 voicevox/voicevox_engine:cpu-latest --cpu_num_threads 4`) → `python3 tools/gen-audio.py --only <paket>`
  (kaldığı yerden devam eder, paket listelerini günceller). Bulut ortamında `sudo dockerd` ile çalışır; emir'in bilgisayarı gerekmez.

## 16 Aralık: şık seçince sayfa kayması (claude/project-thread-t42aj9)
- `js/engine.js`: cevaptan sonra "Sonraki" düğmesine odak `preventScroll` ile verilir (eskiden telefon sayfayı ~250 px aşağı atıyordu).
  "Sonraki" satırı (`.s-nextrow.live`, css/layout.css) ekranın altına yapışır; yeni soruda sayfa başa döner.
- `css/nav.css`: masaüstü/yatay tablet sol menü `100dvh` ve gerçek başlık yüksekliği (`--rg-hh`) ile: adres çubuğu açıkken menünün
  alt kısmı ekran dışında kalmıyor.
- 2. tur (emir): sol menüde yalnız üst bölüm (ana gruplar) kendi içinde kayar; alt bölüm (Rehber, Premium, Geri bildirim, Daralt) hep
  yerinde. Sayfa değişince üst bölümün kaydırma yeri korunur (`js/nav.js` render).

## 16 Aralık: çalışma hatırlatıcıları ve misafir simgesi (claude/project-thread-que5uk, PR 47'nin üstüne)
- `js/remind.js` (yeni): isteğe bağlı hatırlatıcılar, varsayılan KAPALI. Ayarlar → Bildirimler: aç/kapa, saat, günler, "Tekrar zamanı gelince
  söyle" (FSRS'e göre unutulmak üzere olan kart sayısı mesaja girer), "Serimi koru" (seri ≥3 ve o gün çalışılmadıysa akşam bir kez),
  deneme bildirimi, takvime ekle (.ics, eskisi). Günde en fazla 1 hatırlatma + 1 seri uyarısı; o gün çalışıldıysa gelmez;
  en fazla 7 gün ilerisi kurulur, uygulama açılmazsa kendiliğinden durur. Bugün sayfasında, kişi o gün çalıştıktan sonra bir kez
  "Yarın da hatırlatayım mı?" kartı (Gerek yok → bir daha sorulmaz). Durum: `A.S.settings.remind` {on,time,days,rev,stk,ask,lastD,lastS}.
- Android: `@capacitor/local-notifications` 9.0.0 (telefon kendisi zamanlar, sunucu yok). Tam zamanlı alarm izni manifestte kaldırıldı
  (Play beyanı gerekmesin), POST_NOTIFICATIONS eklendi, bildirim simgesi `res/drawable/ic_stat_rg.xml` (torii). Yeni yerel eklenti olduğu
  için yeni AAB gerekir (versionCode 6, PR 45 ile aynı yayınlanmamış sürüm). Eski uygulama sürümünde "uygulamayı güncelle" denir.
- 2. tur (emir: "boğmadan derse çağır"): günlük mesaj öncelik sırası: ara verdiyse "kaldığın yerden" → ≥5 tekrar → sıradaki ders adıyla
  ("📖 Bugünün dersi hazır: Ders 2.3 …") → genel. Geri çekilme: son çalışmadan bu yana 0–2 gün her gün, 3–6 iki günde bir, 7–13 üç günde bir,
  14+ hiç (hatırlatıcı açılmadan önceki boşluk sayılmaz, `remind.since`). Akşam bildirimi tek: arkadaş serileri `A.remindHooks.evening`
  ile aynı mesaja eklenir, veri değişince `A.remindResync()`. Hedef seçimi gibi akışlar `A.remindOffer('19:00')` ile kartı hemen sordurabilir.
- Web: sekme açıkken bildirim (eski `js/ui.js` remindTick buraya taşındı), sw.js'te notificationclick → #today.
- Üst çubuk: misafirde turuncu "?" yerine sade kişi simgesi (css/pages.css, `#userchip[href="#login"] .av`).

## 16 Aralık (3. tur): Premium vaatleri yapıldı, çıkışa kadar herkese açık (claude/project-thread-tbmljm, PR 41'in üstüne)
- `js/premium.js`: `PREVIEW_ALL = true` → `APP.perk()` herkes için true. Çıkışta false yapılınca bu özellikler yalnız Premium'a kalır.
  Reklamsızlık ve otomatik seri koruma yalnız gerçek Premium'da (değişmedi). Satın alma hâlâ kapalı. Karşılaştırma tablosu güncel;
  yalnız "Kitsune'nin Yolu yeni bölümlere erken erişim" hâlâ "Yakında" (yeni bölüm yok).
- `js/perks.js` (yeni): deneme sınavı ayrıntılı raporu (N5 ve N4–N1; bölüm bölüm %, önce çalışılacaklar, önceki denemeye göre fark,
  süre, "yanlışları çöz"); yanlış deneme soruları `A.S.missBank`'a (en çok 150, iki doğru cevapla çıkar);
  `#weak-spots` özel test (tür, seviye, soru sayısı); `#decks` kendi destelerin (`A.S.decks`), çalış, Anki .txt ve panoya kopyala.
- `js/avatars.js`: "Kurucu öğrenci" çerçevesi ve rozeti (koşul `['pm']`, açan kalıcı saklar). Yayındaki Firestore kuralı bu kimliği
  tanımadığı için herkese açık profile gönderilmez (`LOCAL_ONLY`). Depodaki `firestore.rules` avOk'a `kur` eklendi: kural yayınlanınca
  `LOCAL_ONLY` boşaltılır.
- `js/engine.js` qRaw sorunun ham hâlini `raw` alanında tutar (banka için). Menü: Öğren → Destelerim, Sınavlar → Zayıf noktalar.
- 16 Ara (emir'in isteği) desteler genişletildi: her yerde "＋ Deste" düğmesi (`A.deckBtn`: N4–N1 kelime kartları, N5 ders kelime ve
  kanji kartları, kanji ayrıntı sayfası ve örnek kelimeleri, test cevabından sonra) → deste seçici. Deste içinde 3 sekme: Ara (kelime+kanji,
  seviye, romaji), Kendin yaz (listede olmayan kelime/kanji → `my:` kartı, `A.S.myWords`, düzenlenebilir), Toplu ekle (satır başına bir kart;
  yalnız Japonca ya da `Japonca ; okunuş ; anlam ; örnek`, sekmeyle de). Kartlarla çalışma (çevir, Biliyorum/Bilmiyorum → `A.grade`,
  yön ve kart seçimi ayarı), test, Anki (Basic not tipi, etiketler), yeniden adlandırma, sıralama, favorilerden/zorlandıklarından deste.
- Test: birim 20/20, duman testi 14 sayfa (yeni iki sayfa eklendi), ek Playwright betiğiyle deneme → rapor → banka → özel test → deste → Anki indirme.

## 16 Aralık (2. tur): ikinci değerlendirmedeki işler (aynı PR)
Rapor: https://claude.ai/artifact/JxaLxdBU39PfKu2nJC3DBq (fiyat önerisi dahil; fiyat henüz kararlaştırılmadı).
- `js/authfirst.js`: giriş ekranında en üstte "Hemen başla, hesap gerekmez" (asıl #guest'e tıklar), 3 satırlık tanıtım; web'de e-posta formu
  "E-posta ile giriş yap" arkasına katlanır (Android'de native.js zaten yapıyordu); altta /jlpt/ bağlantısı. account.js'e dokunulmadı.
- Tanıtım turunun ilk adımı somut: "İlk dersin yaklaşık 8 dakika sürer" (js/kanjiguide.js STEPS[0]).
- `tools/gen-static.mjs`: /hiragana/, /katakana/ (+ /en/), kana tabloları js/core.js'teki HROWS/DROWS/YBASE'den okunur;
  dilbilgisi konusu başına sayfa (/jlpt/n4/dilbilgisi/n4g01/, /en/jlpt/n5/grammar/1-3/ …: açıklama, örnekler, sık hatalar);
  seviye sayfalarında 4 kısa soru-cevap. Toplam 329 sayfa, sitemap 332 adres. llms.txt güncellendi.
- `js/premium.js`: Ücretsiz / Premium karşılaştırma tablosu; yapılmamış özellikler "Yakında" işaretli (deneme sınavı raporu,
  zayıf nokta testi, kendi deste + Anki, hikâyeye erken erişim, destekçi rozeti). Satın alma hâlâ kapalı.
- Duman testi: giriş ekranında "Hemen başla" ilk ekranda görünmeli; kana ve konu sayfaları da gezilir.
- Sırada (rapordaki öncelik listesi): Premium'un "Yakında" özellikleri (önce deneme sınavı raporu), N5 kanji sayfaları,
  "Türkçe ile Japonca neden benzer" yazısı. Birleşince: Search Console "Doğrula" + sitemap.xml gönder, Bing'e aktar.

## 16 Aralık: uygulama değerlendirmesindeki işler (PR, claude/project-thread-16s0lm)

Rapor: https://claude.ai/artifact/4Azjnm25PgBZyMkFUL9YdU
- Sekme başlığı: `js/doctitle.js` her sayfaya kendi başlığını yazar; İngilizce arayüzdeki "Japanese öğren" hatası giderildi
  (`js/i18n-dom.js` artık başlığa dokunmuyor).
- Paylaşılan bağlantı (ör. `#lesson-1-2`) ile ilk kez gelen kişi giriş ekranı yerine içeriği görür: `js/boot.js` misafir
  modunu kendiliğinden açar. Ana sayfa, Bugün ve giriş/hesap sayfalarında giriş ekranı eskisi gibi.
- Tanıtım turu 8 adımdan 4'e indi (`js/kanjiguide.js`, TOUR); paylaşılan bağlantıyla gelinen ilk oturumda tur çıkmaz.
- Arama motorları için düz HTML sayfalar: `node tools/gen-static.mjs` → `/jlpt/…` (Türkçe) ve `/en/jlpt/…` (İngilizce),
  102 sayfa + `sitemap.xml`. İçerik (data/) değişince betiği yeniden çalıştır. Elle düzenleme yok. Stil: `jlpt/jlpt.css`.
- `llms.txt`, ana sayfaya JSON-LD (Organization, WebSite, WebApplication), Rehber'de JLPT listelerine bağlantı.
- Premium sayfasında emoji yerine çizgi ikonlar; furigana düğmesi "Furigana açık/kapalı" yazar.
- Test: `node tests/smoke.mjs` (Playwright; 390 ve 1440 px, 12 sayfa, paylaşılan bağlantı, İngilizce başlık, JLPT sayfaları).
  `.github/workflows/web-test.yml` bunu her PR'da çalıştırır.
- Bilerek yapılmayanlar: workers.dev kopyası asıl adrese yönlendirilmedi (js/move.js oradaki misafir ilerlemesini taşıyor;
  kanonik etiket yeterli). E-posta uçlarına bot koruması için önce Firebase App Check (reCAPTCHA) site anahtarı gerekir
  (`firebase-config.js` → appCheckSiteKey); anahtar gelince Worker'a eklenecek.
- Kullanıcının yapacakları: Search Console + Bing Webmaster'a siteyi ve sitemap.xml'i eklemek; Play'de ürün sayfalarına
  "Uygulama dili: Türkçe ve İngilizce" satırı; imza anahtarı yedeği; yayındaki Firestore kuralını depodakiyle karşılaştırmak.

## Durum özeti

| Sürüm | Play kapalı test | Not |
|---|---|---|
| 2.0.0 (versionCode 3) | Yayınlandı, **açılışta çöküyordu** | R8 küçültmesi WorkManager sınıfını siliyordu |
| 2.0.1 (versionCode 4) | Yayınlandı (14 Aralık) | Çökme düzeltildi; kullanıcı telefonunda açıldığını doğruladı |
| 2.0.2 (versionCode 5) | **İncelemeye gönderildi (15 Aralık, ~07:30 TSİ)** | Onaylanınca Yayınlama özetinde "Yayınla"ya basılacak |

- 15 Aralık yayını (kullanıcı onayladı): PR 28 (29, 30, 31, 32 dahil) ana dala alındı, site Cloudflare'de yayında
  (birleşik önizlemeyle birebir aynı). Firestore kuralları yayınlandı (eski kurallar yedeği:
  /mnt/project-files/firestore-yedek/firestore-rules-yayindaki-2026-12-15.rules). Sıralama için 4 bileşik dizin
  (lgw ×2, lga ×2) oluşturuldu; Google tarafında kuruluyordu.
- **Eksik: Worker'da `FIREBASE_SA` gizli anahtarı yok.** Yeni sıralama (/api/lg/*) bu yüzden 503 "not-configured"
  döndürüyor; uygulama "Sıralama sunucusu henüz etkin değil" yazıyor, başka bir şey bozulmuyor. Kullanıcı Firebase →
  Proje ayarları → Hizmet hesapları'ndan anahtar oluşturup Cloudflare → Worker → Ayarlar → Değişkenler ve gizli anahtarlar'a
  `FIREBASE_SA` olarak eklemeli (anahtarı Claude oluşturamaz/giremez).
- Play Console'da **Yönetilen yayın açık**: Google onaylasa da sürüm "Yayınla"ya basılınca yayına girer.

## Bu aşamada yapılanlar (PR 28)

1. Açılış çökmesi: `minifyEnabled false` (2.0.1).
2. Açılış logosu vektör çizim (`mobile/android/app/src/main/res/drawable/splash_icon.xml`), 2.0.2 ile gelir.
3. Google ile giriş (`js/native.js`): önce alttan hesap listesi, hesap seçilmeden "iptal" dönerse standart pencere; başarısızlıkta
   ekranda kısa neden: "Bir hata oluştu (google: …)".
4. Giriş ekranı (uygulamada): tanıtım yazısı gizli, e-posta formu "E-posta ile giriş" düğmesiyle açılır; üstteki "Giriş yap"
   (`#userchip`) giriş ekranında gizli (web dahil).
5. Yatay kayma: `html{overflow-x:clip}` (web dahil). Uygulamada yakınlaştırma, dokunma vurgusu ve kenar esnemesi kapalı.
6. Ticari özellikler (kullanıcının ek talimatı):
   - **Premium satın alma geçici olarak kapalı** (`js/premium.js` → `PURCHASES_OPEN = false`). Mevcut Premium hakları korunur
     (Firestore'dan okunur, "Satın alımları geri yükle" çalışır).
   - **16 Ara 2026: gerçek reklamlar açıldı** (bkz. sondaki "Gerçek reklamlar" bölümü). AdSense ödüllü reklam hâlâ `rewarded: false`,
     AdSense görüntülü reklam birimi boş (`slot: ''`; web'de yalnız otomatik sayfa içi banner).
   - Banner ile alt menü arasında 8 px boşluk (yanlışlıkla dokunmaya karşı). Ders, alıştırma ve sınavda reklam yok.
7. Test altyapısı: `.github/workflows/android-test.yml` + `tools/android-probe.py`: emülatörde uygulamayı açar, WebView'a bağlanır,
   giriş, kayma ve reklam durumunu ölçer, ekran görüntüsü alır (taslak GitHub Release'e `probe.zip`).

## Ne test edildi, ne edilmedi

- **Emülatörde test edildi (Android 14, WebView 113, Google hesabı yok):** uygulama açılıyor ve çökmüyor; yerel köprü ve tüm
  eklentiler yüklü; yatay kaydırma yok (giriş, ana sayfa, kelimeler, kana); giriş ekranının yeni hâli; açılış logosu net;
  test banner'ı ana sayfada görünüyor; Google girişi yerel yoldan çalışıyor ("No credentials available": emülatörde hesap yok).
- **Fiziksel cihazda (kullanıcı):** 2.0.1 açılıyor (kullanıcı bildirdi). Logo bulanıktı, Google girişi "pencere kapatıldı" diyordu,
  giriş ekranı kayıyordu: bunlar 2.0.2 / PR 28 ile düzeltildi ama **fiziksel cihazda henüz denenmedi**.
- **Test edilemedi:** Google ile girişin gerçek bir hesapla tamamlanması, Premium satın alma (kapalı), geçiş reklamı (kapalı),
  ödüllü reklam akışı.

## Bilinen sorunlar

- Google girişinin telefondaki asıl nedeni kesin değil; yeni sürümde hata olursa ekrandaki "(google: …)" metni nedeni gösterir.
- Emülatörün eski WebView'ında (113) düğmeler stilsiz görünüyor; güncel telefonlarda sorun yok, ama eski WebView desteği incelenebilir.
- Küçük ekranlarda (320×616) giriş ekranı 12 px taşıyor.

## Sonraki adımlar

1. Kullanıcı onayıyla PR 28'i ana dala al, 2.0.2'yi incelemeye gönder, onaylanınca Play Console'da "Yayınla".
2. Kullanıcı telefonda Google girişini denesin; hata olursa "(google: …)" metnine göre düzelt.
3. Satıcı (ödeme) profili açılınca abonelikleri oluştur, `PURCHASES_OPEN = true`.
4. Reklam onayları ve üretim koşulları tamamlanınca: `RG_ADMOB.test = false`, istenirse `interstitialOn = true`, AdSense `slot`.

## Önemli bilgiler

- Paket: `app.roningakuen.twa`; yükleme anahtarı proje dosyalarında `android-imza/` (şifresi orada, depoda değil).
- Derleme: GitHub Actions `android.yml` imzasız AAB üretir → yerelde `jarsigner` ile imzalanır → Play Console'a yüklenir.
- AdMob uygulama `ca-app-pub-5641713458682248~4843272608`; birimler: banner `/1060453619`, ödüllü `/1196184986`, geçiş `/9389856427`.
- Google OAuth (Firebase projesi `roningakuen`): Web istemcisi + Android istemcileri (Play imza SHA-1 76:14:…, yükleme SHA-1 A0:0A:…).

# DEVAM — Bugün sayfası: akıllı öğrenme merkezi

Son güncelleme: 15 Aralık 2026. Bu dosya her aşamanın sonunda güncellenir; bir sonraki oturum buradan devam eder.
(Android çalışmasının DEVAM notları PR 28'in dalında; iki PR birleşince bu iki bölüm aynı dosyada alt alta durmalı.)

## Durum

- Dal: `claude/project-thread-stv194`, ana dal (`main`) üzerine kuruldu. PR açıldı, **ana dala alınmadı** (kullanıcı onayı bekleniyor).
- Veri modeli, Firebase, XP/ryo/seri/rozet hesapları **değişmedi**. Yeni kayıt alanı yok; yalnız sekmeye özel geçici not
  (`sessionStorage['rg-hub-snap']`: göreve gitmeden önceki XP) tutuluyor.

## Bu aşamada yapılanlar

1. `js/hub.js` (yeni): Bugün sayfası N5 ve N4–N1 için tek merkezde.
   - **Günün ana görevi** gerçek verilerden seçilir, öncelik sırası:
     ilk kez gelen → günü bitirmiş (kapanış) → bugün zorlanıyor (bugün ≥12 cevap, doğruluk <%60) → tekrarlar birikmiş (≥10; tekrar bloğu
     bugün yapıldıysa ≥40) → N5'te hiragana oturmamış (46 temel harfin %80'i kutu 2+ değilse) → sınav günü → programın ana konusu
     (son tamamlanan ders, gecikme ve önceki deneme bilgisiyle) → programda kalan bloklar (dinleme zayıfsa önce dinleme) → tekrarlar.
   - **Günün programı**: mevcut N5 (`js/plan.js`) ve N4–N1 (`js/lvplan.js`) blokları aynen; görev sayısı, kalan dakika, yüzde.
     Bekleyen tekrar yokken "tekrar", ses yokken "dinleme" bloğu "bugün gerek yok" olarak gösterilir. Tek kırmızı düğme ana görevde.
   - **Öneriler** (en fazla 3, ana görevle ya da programdaki bloklarla aynı yere gidenler çıkarılır): yaklaşan haftalık sınav,
     geçilemeyen haftalık sınav (en zayıf alanıyla), yarım kalan ders, 3+ gündür bekleyen tekrarlar, zorlanılan kanji/kelimeler,
     dinleme/okuma eksikleri, yolculukta sıradaki adım.
   - **Geri bildirim**: Bugün'den bir göreve gidip dönünce `+XP · +ryo`, ilerleme çubuğunun eski değerden yeni değere ilerlemesi,
     tamamlanan bloğun vurgusu, yeni rütbe ve "Sıradaki:" ana görev.
   - **Maskot (Kitsu)** yalnız gün başında, hedef bitince, zorlanınca ve yeni rütbede. Rozet kutlaması mevcut sistemde (`A.celebrate`).
   - Seri yalnız "Bugünkü hedef" kartında küçük bağlantı (profile gider); XP/rütbe yalnız kazanım anında. Profil sayfası değişmedi.
2. Küçük dışa açmalar (davranış değişmedi): `A.runPlanBlock` (`js/app.js`), `A.lvPlanDay / lvRunBlock / lvMarkBlock / lvAdvanceDay`
   (`js/lvplan.js`, `runBlock`'a isteğe bağlı dönüş adresi), `A.statusParts` (`js/today.js`), `A.backupNote` (`js/ui.js`).
3. Stil (`index.html` sonu): mevcut renk değişkenleri (`--red`, `--paper`, `--ok`…) ve bileşenler (`.btn`, `.bar`, `.tile`, `.notice`) kullanıldı.
   Telefonda tek sütun (ana görev ilk ekranda); 1180 px üstü iki sütun; 1024–1279 px arası yan menü yalnız simgeler (ad ipucu olarak).
4. `sw.js` dosya listesine `js/hub.js` eklendi (çevrimdışı çalışma).

## Ne test edildi, ne edilmedi

**Yerel sunucuda, Playwright + Chromium (masaüstü tarayıcı motoru) ile test edildi:**
- Senaryolar: yeni kullanıcı, N5 orta düzey, N3 (ileri), 192 tekrar bekleyen, bugün zorlanan, günü bitirmiş; hepsi misafir hesapla.
- Gerçek tıklamayla: ana görev düğmesi (tekrar oturumu, Ders 1.1, N3 dersi, pekiştirme), program blokları (N5 kelime, N3 günlük sınav,
  N3 kelime dojo'su açılıyor), öneri bağlantısı (#week-1), seviye düğmesi, "Yarının konusuna geç" (program bir gün ilerledi).
- Oturum bitince Bugün'e dönüş, XP kazanımı (+30 XP · +3 ryo), ilerleme %0 → %16, tamamlanan bloğun işaretlenmesi.
- Görünümler: 360, 390, 768, 1024, 1366, 1440 px; açık/koyu tema; Türkçe/İngilizce; yatay taşma yok; sayfa hatası yok.
- Diğer sayfalar bozulmadı: Program (N5 ve N3), N3 program günü bloğu, Yolculuk, İlerleme, Dersler, Kana, Ayarlar, Profil.
- "Android WebView" yalnız **benzetim**: Pixel 7 ekranı + uygulamanın kullanıcı aracısı + alt banner payı. Gerçek uygulamada/emülatörde denenmedi.

**Test edilemedi:**
- Giriş yapmış kullanıcı (bu ortamda Firebase girişi yapılamıyor). Kod yolu aynı; fark yalnız yedek notunun gizlenmesi.
- Fiziksel Android cihaz ve gerçek WebView.
- Dojo (yolculuk tarzı) oturumunun sonuna kadar gidilmesi (tüm cevapların doğru olmasını istiyor); dönüş adresi kodda `#today`.

## Bilinen sorunlar / notlar

- Program blok başlıkları (ör. "Kana ve kanji tekrarı", "Yeni ders") `js/plan.js`'ten geldiği için İngilizce arayüzde de Türkçe kalıyor (eskiden de böyleydi).
- Selamlama saati cihaz saatine göre ("Günaydın", "İyi akşamlar"…).
- Hikâye kartı (Kitsune'nin Yolu) sayfanın en altında, olduğu gibi.

## Sonraki adımlar

1. Kullanıcı önizlemeyi onaylarsa PR'ı ana dala al.
2. Ortak tasarım sistemi (ek talimat madde 3): Bugün'deki kart/düğme/liste stillerini (`.hub-*`, `.hplan`, `.hs-item`) ortak bileşenlere
   çevirip Program, Dersler, Yolculuk sayfalarına aşamalı uygula.
3. Program blok başlıklarının İngilizce çevirisi.
4. Fiziksel telefonda (Android uygulaması) Bugün sayfasını kontrol et.

# DEVAM — Tasarım yenileme (Faz 1–12)

Son güncelleme: 15 Aralık 2026. Her fazın sonunda güncellenir; sonraki oturum buradan devam eder.
Diğer işler (Android PR 28, Bugün merkezi PR 29) kendi DEVAM bölümlerini tutar; birleşince bu dosyada alt alta durur.

## Kurallar (kullanıcının ek talimatı)
- Yalnız ücretsiz araçlar; ücretli servis/API/deneme başlatılmaz. Lisansı belirsiz görsel/font kullanılmaz.
- Aşamalı: incele → planla → uygula → test et → düzelt → commit → sonraki faz. Her faz ayrı PR; `main`'e onaysız alınmaz.
- Android uygulaması siteyi canlı adresten (roningakuen.app) açar: `main`'e giren her web değişikliği uygulamaya da anında gider.
- İçerik, ilerleme verisi, XP/Ryo/seri hesapları, sınav kuralları, bölüm kilitleri, Firestore kuralları DEĞİŞMEZ.
- Premium satın alma kapalı kalır (PR 28: `PURCHASES_OPEN = false`); gerçek reklam açılmaz.
- Test raporu dürüst: tarayıcı öykünmesi ≠ emülatör ≠ fiziksel cihaz.

## Faz 1 — Denetim (tamam)
Rapor: https://claude.ai/artifact/5o2v29y3woSnv9dH4t9YLv
Yöntem: Playwright + Chromium, misafir kullanıcı, 34 rota, 360×760 (dokunmatik) ve 1366×850; koyu tema ve 320 px örneklendi.
Ana bulgular: mobil üst çubuk 150 px; Kelime 9,9 ekran boyu (liste 2,5 ekran aşağıda); 87 renk / 32 yazı boyutu / 16 köşe
değeri; menüde Kitsune'nin Yolu, Premium, Discord yok; sabit "Bildir" balonu içeriği kapatıyor; `js/account.js` kaynaksız paket.

## Faz 2 — Tasarım sistemi (PR açık, onay bekliyor)
- `css/ds.css`: renk, yazı, boşluk, köşe, gölge, hareket değişkenleri (`--rg-*`) ve ortak bileşenler
  (buton, kart, etiket, durum kutusu, ilerleme çubuğu, form alanı, odak halkası, pencere, bildirim).
- Eski değişkenler (`--red`, `--ink`, `--paper` …) yeni değerlere bağlandı: bütün sayfalar aynı paleti kullanır.
- Düzen değişmedi (yerleşim, sıra, görünürlük aynı). `index.html`'e yalnız bir `<link>` satırı eklendi.
- `sw.js`: yeni dosya önbellek listesinde, sürüm 202612150100. `_headers`: `/css/*` no-cache.
- Test (tarayıcı öykünmesi, emülatör/cihaz değil): 34 rota × 2 boyut açıldı, JavaScript hatası 0, yatay taşma yok
  (giriş ekranındaki taşma PR 28'de düzeltiliyor). Önce/sonra görüntüleri: proje dosyaları `tasarim/faz2/`.
- Bilinen: Hesap ekranları (`js/account.js`) yalnız ortak sınıflar üzerinden etkilenir.

## Faz 3a — Mobil üst çubuk ve menü girişleri (PR 30'a ayrı commit)
- `css/shell.css`: telefonda (<900 px) üst çubuk tek satır, 150 px → 56 px; yapışkan, yarı saydam. Kayıt durumu yalnız simge
  (metin ekran okuyucuda), furigana düğmesi yalnız 字 (kapalıyken soluk + üstü çizili), hesap yalnız yuvarlak avatar.
  350–389 px'te marka yazısı 15 px, 350 px altında yalnız mühür.
- Telefonda sabit "Bildir" balonu gizlendi (içeriği kapatıyordu); masaüstünde aynen duruyor.
- `js/shell.js`: menüye "Kitsune'nin Yolu" (#stories) ve "Bildir" (#report) eklendi (masaüstü + Daha fazla). Rehber'in
  simgesizliği ve "Daha fazla"nın arkasına düşmesi düzeltildi. Hiçbir giriş silinmedi.
- Test (tarayıcı öykünmesi): 320/360/390/412 px'te yatay taşma 0, başlık 56 px; açık ve koyu tema; Bildir ve
  Kitsune girişleri doğru sayfayı açıyor; JavaScript hatası 0.

## Faz 4a — Kelime sayfası (PR 30'a ayrı commit)
- `js/levels.js` (`views.kelime`, N5 ve N4–N1 ortak): günlük hedef + "10 yeni kelime" + Tekrar/Yanlışlar/Favoriler tek
  "çalışma" kartında (üç tekrar düğmesi bitişik grup, tekrar sayısı rozetli). "Kendini dene" kapalı gelen açılır kutu;
  6 uzun radyo kartı yerine 6 çip, seçilenin açıklaması tek satır. Arama + süzgeçler tek blok (masaüstünde yapışkan).
  Açıklama paragrafı liste başlığına taşındı ("Örnek cümle için kelimeye dokun"). Bütün id'ler ve işlevler aynı.
- `css/pages.css` (yeni): kelime satırı sıkılaştı (ses/yavaş ses 36 px, yıldız 40 px, kategori etiketi küçük);
  furigana açıkken okunuş ikinci kez yazılmıyor; masaüstünde liste iki sütun. Bölüm başlık kartı (hero) telefonda küçüldü
  (bütün bölüm sayfalarını etkiler).
- Ölçüm (360 px): sayfa 7547 → 5023 px, liste başlangıcı ~1900 → 678 px. Masaüstü 6047 → 2751 px.
- Test (tarayıcı öykünmesi): N5 ve N4 kelime, 320/360/1366 px; çip seçimi + açıklama, favori, örnek aç/kapa, arama,
  sınav başlatma çalışıyor; JavaScript hatası 0; yatay taşma 0.

## Faz 4b — Dersler ve Okuma (PR 30'a ayrı commit)
- N5 Dersler (`js/app.js` V.dersler) ve N4–N1 ders merkezi (`js/levels.js` views.hub): haftalar/üniteler açılır grup
  (`details.wkgrp`): özet satırında başlıklar + "tamamlanan/toplam"; sıradaki dersin haftası açık gelir, masaüstünde hepsi açık.
  Telefonda ders kartı tek sıra (numara · başlık · bilgi).
- Okuma: haftalık okuma kartları tek sıra; kütüphane tür süzgeci tek satırda yana kayar; kartlardaki ilk cümle önizlemesi
  telefonda gizli.
- Ölçüm (360 px, ekran boyu): Dersler 8,5 → 2,2; N4 dersleri 7,4 → 2,4; Okuma 9,8 → 6,8.
- Test (tarayıcı öykünmesi): hafta aç + ders aç, tür süzgeci, N2/N4 merkezleri; hata 0, yatay taşma 0. sw.js 202612150400.

## Faz 4c (kısmi) — Yolculuk
- `css/pages.css`: telefonda bölüm/ünite başlıkları ve yol düğümleri küçüldü (64→56 px). 360 px'te 7,7 → 6,8 ekran.
  Yolun görsel yapısı ve kilit kuralları aynı. sw.js 202612150500.

- Radikaller (`js/kanjiguide.js`): N5…N1 radikal ızgaraları açılır grup (aktif seviye açık, özet satırında ilk
  radikaller ve görülen/toplam). 360 px'te 14 → 8,6 ekran. sw.js 202612150600.

- İlerleme (`js/motivation.js`): başarımlarda kazanılanlar + en yakın 3–6 rozet önde, kalanı "Diğer başarımlar" açılır
  listesinde; telefonda rozet ızgarası 3 sütun. 360 px'te 9,5 → 6,1 ekran. sw.js 202612150700.

## Faz 7 — Discord topluluğu (PR 30'a ayrı commit; Faz 5–6'dan önce yapıldı, bağımsız ve düşük riskli)
- `js/community.js` (yeni): `#community` sayfası (maskot + konuşma balonu, 5 fayda kartı, "Discord'a katıl", gizlilik notu)
  ve Arkadaşlar / Profil / Rehber sayfalarının sonuna küçük topluluk kartı. Menüye "Topluluk" (🏮) girişi (`js/shell.js`).
- Bağlantı: https://discord.gg/twDwBMMAqx (süresiz, #welcome). Faydalar Discord denetim dosyasındaki gerçek kanallara dayanır
  (günün kanjisi/kelimesi/cümlesi + pazar quiz'i, seviye etiketli yardım forumu, study-partners, TR/EN kanallar, etkinlikler).
- Açılır pencere yok; bağlantı yeni sekmede/tarayıcıda açılır (`rel="noopener noreferrer"`). Discord logosu kullanılmadı.
  Topluluk sayfasında reklam yok (ads.js izin listesinde değil).
- Test (tarayıcı öykünmesi): doğrudan #community açılışı (ilk yönlendirme düzeltmesi dahil), menüden geçiş, kartlar üç
  sayfada; hata 0. Android'de bağlantının Discord uygulamasını/tarayıcıyı açması emülatörde/cihazda test edilmedi. sw.js 202612150800.

## Faz 6a — Karakter avatarları (PR 30'a ayrı commit)
- `js/avatars.js` (yeni): hikâyedeki 10 gerçek karakter için özgün SVG portre (Kon, Kurogane Sensei, Karakasa, Ponta, Kage,
  Saru-jii, Yuki, Gonbe, Usagi, Kitsune-baba). Hana çizilmedi (hikâyedeki rolü veriden net değil).
  Açılma: karakterin ilk göründüğü bölüm okununca (`A.S.story[sXX]`); Kon herkese açık. Kilitliler gri siluet + "N. bölümüyle açılır".
- `js/profile.js`: avatar seçici iki grup: "Kitsune'nin Yolu karakterleri" + eski "Mühürler" (12 kanji mührü aynen).
  Kayıt alanı aynı (`A.S.prof.av`): veri göçü yok, eski seçimler çalışıyor (test edildi: 'tanuki' → 狸).
- Üst çubukta giriş yapmış kullanıcının hesap düğmesi seçili avatarı gösterir (`js/shell.js`). Misafirde "?" giriş işareti kalır.
- Yapılmadı (ayrı onay gerekiyor): arkadaş listesi, liderlik tablosu ve herkese açık profilde avatar. Bunlar için avatar kimliğinin
  Firestore'daki herkese açık profile yazılması ve güvenlik kuralına bir alan eklenmesi gerekir (`js/account.js` paketi kaynaksız).
- Test (tarayıcı öykünmesi): kilitli/açık görünüm, seçim + localStorage'a kayıt, eski mühür değeri; hata 0. sw.js 202612150900.

## Faz 6b — Herkese açık avatar (AYRI PR: `claude/public-avatar-profile`, PR 30'un üstüne; kullanıcı 15 Ara'da onayladı)
- Ne değişti: `pub/{uid}` belgesine isteğe bağlı `av` alanı (seçilen avatar kimliği). Arkadaşlar, Takip, Takipçiler,
  Sıralama listeleri ve `#u-<ad>` kullanıcı sayfası bu avatarı gösterir; `av` yoksa eskisi gibi baş harf.
- `firestore.rules`: `av` yalnız bilinen 22 kimlikten biri olabilir (10 karakter + 12 mühür); alan sayısı sınırı 8 → 9.
  Başka hiçbir kural gevşetilmedi (XP/seri/haftalık hız sınırları, okuma/listeleme izinleri aynı).
- `js/account.js` (kaynaksız paket, 5 küçük nokta düzeltmesi): özet yazılırken `av` eklenir; kural reddederse aynı yazma `av`'sız
  tekrar denenir ve oturum boyunca `av` gönderilmez. Böylece kural yayınlanmadan istemci yayına girse bile sıralama/seri bozulmaz.
- `js/profile.js`: `A.pubAvId()`, `A.pubAvHtml(id, cls)`; yalnız listedeki kimlikler çizilir, ham metin HTML'e girmez.
- Veri göçü yok, mevcut belgeler değişmez; kullanıcı bir sonraki yayında (≈1 dk) kendi `av`'ını yazar.
- YAYIN SIRASI: 1) Firebase konsolu → Firestore → Kurallar: mevcut kuralı kopyalayıp sakla (konsol geçmişi de tutar),
  yeni `firestore.rules`'u yayınla. 2) PR'ı birleştir. Ters sıra da güvenli (geri dönüş yazması), yalnız avatar görünmez.
- GERİ ALMA: kuralı eski sürüme döndür (konsol → Kurallar → geçmiş). İstemci reddi görünce `av`'sız yazar; `set` tüm belgeyi
  değiştirdiği için `av` alanı bir sonraki yayında kendiliğinden silinir. İstemciyi de geri almak için PR'ı geri al (revert).
- Test: Firestore + Auth emülatöründe (yerel, ücretsiz): kural birim testleri yeni/eski kurallarla 9+9 durum, hepsi beklenen
  sonuç; uçtan uca kayıt → avatar seç → özet yazıldı (`av` alanıyla) → sıralamada ve kullanıcı sayfasında avatar görünüyor;
  eski kurallarla geri dönüş: özet `av`'sız yazıldı. Gerçek Firebase projesinde, Android'de ve cihazda test edilmedi.
- 15 Ara (Faz 6c birleştirildi): `av` artık "kimlik.çerçeve.rozet" biçiminde de olabilir (ör. `c-ponta.ind.tea`); kural kimlik,
  çerçeve ve rozeti ayrı listelerle denetler (27 kimlik, 7 çerçeve, 9 rozet). Emülatör testi 16/16, uçtan uca çerçeve+rozet
  kullanıcı sayfasında görünüyor; 40 px'lik liste satırlarında rozet gizli.
- Bilinen: kilit açılma sunucuda denetlenemez (ilerleme şifresiz JSON metni); biri geliştirici araçlarıyla kilitli karakteri
  seçebilir. Yalnız görünüm, puana etkisi yok.

## Faz 6c — Yeni avatar görselleri ve kişiselleştirme (PR 30'a ayrı commit; kullanıcı istedi)
- Kullanıcı SVG portreleri beğenmedi; ChatGPT (ücretsiz, kullanıcının oturumu) ile 4 turda görsel üretildi ve hikâye metniyle
  karşılaştırıldı. Uymayanlar yeniden çizdirildi: Kurogane sekiz kuyruklu tilki, Kage mürekkep gölge, Gonbe kırmızı oni,
  Kitsune-baba kırmızı peçe, Karakasa tek bacaklı şemsiye. Ayrıntılar ve kontrol listesi: `KARAKTERLER.md`.
- `img/av/*.webp` (224 px, toplam ~220 KB, sw önbelleğinde): 11 hikâye karakteri (Hana eklendi, s05) + 4 ek karakter.
  Ek karakterler (kullanıcı onayı): Kuro 7 günlük seri, Tarō Sv. 5, Mochi 30 günlük seri, Karasu Sv. 15. Bir kez açılan
  `A.S.prof.unl` listesine yazılır, seri bozulsa da kilitlenmez. Hikâyeleri daha sonra yazılacak.
- Kişiselleştirme: çerçeve (`prof.avf`, 7 renk; Altın Sv. 10, Yeşim 14 günlük seri) ve köşe rozeti (`prof.avb`, 9 emoji;
  🔥 7 gün seri, 👑 Sv. 10, 🦊 10. bölüm). 40 px'ten küçük avatarlarda rozet gizlenir (container query).
- Seçici yenilendi: anında önizleme, seçim yapınca kapanmaz, mühürler katlanır bölümde. Avatar seçmemiş kullanıcıda
  varsayılan artık Kon portresi (önceden 狐 mührü). Eski mühür değerleri aynen çalışıyor.
- Lisans: OpenAI kullanım koşulları çıktının haklarını kullanıcıya devreder, ticari kullanım serbest; çıktı benzersiz olmayabilir;
  yapay zekâ ile üretildiği gizlenmez (seçicide not). Kaynak PNG'ler: proje dosyaları `tasarim/faz6/avatar-kaynak/`.
- Test (tarayıcı öykünmesi, 390 px, açık/koyu): karakter/çerçeve/rozet seçimi kaydediliyor (localStorage), seçici açık kalıyor,
  kilitli 9 karakter ve 5 öğe tıklanamıyor, eski 'tanuki' mührü çerçeve+rozetle çiziliyor; hata 0. Cihazda test edilmedi.
- PR 31 (herkese açık avatar) bu commit'ten sonra güncellenmeli: çerçeve/rozet de yayınlansın, kural listesine yeni kimlikler.

## Yeniden tasarım (2026-12-15 talimatı, bölüm 2–3): Bugün dışındaki sayfaların yerleşimi
- Bugün sayfasına DOKUNULMADI (hub.js / today.js / Bugün CSS'i değişmedi); tasarım dili ondan alındı: hafif kırmızı tonlu
  odak kartı, 16 px köşeli düz kartlar, 14 px satırlar, 40 px simge kareleri, kırmızı "şimdi" çizgisi.
- Yeni `js/layout.js`: görünümler HTML'ini aynen üretir; #view çizildikten sonra üst düzey öğeler sayfaya özgü tarifle dört
  bölgeye taşınır (.pg-hero, .pg-main, .pg-side, .pg-tail). Öğeler taşındığı için olay dinleyicileri ve id'ler korunur.
  Bugün, Yolculuk, giriş/hesap ve soru (oturum) ekranları kapsam dışı. Veri, hesap, Firebase değişmedi.
- Yeni `css/layout.css`: üç ayrı yerleşim. Telefon ≤760 (tek sütun, sayfaya göre sıra), tablet 761–1023 (başlık altında iki
  sütunlu panel şeridi, 2–3 sütunlu ızgaralar), masaüstü ≥1024 (içerik + 280–320 px sağ panel; Ders, Kelime, Kanji, Kana,
  Radikaller, Premium'da yapışkan).
- Sayfa tarifleri: Dersler (numaralı hafta çizelgesi + seviye durumu paneli), Ders detayı (masaüstünde yapışkan içindekiler,
  telefonda kayan bölüm çipleri), Kelime (çalış paneli + liste), Kanji (ustalık + sınav paneli, tam genişlik ızgara), Kana
  (alıştırma kur paneli, telefonda yana kayan seçenekler), Okuma, Dinleme (numaralı çalma listesi), Sınavlar (haftalık sınav
  merdiveni + deneme/genel testler paneli), Program (takvim: kapalı haftalar ızgara, açık hafta tam genişlik), İlerleme,
  Profil, Kitsune'nin Yolu (telefonda yatay bölüm rafları), Rehber (iki sütun akış), Radikaller, Ayarlar (iki sütun pano),
  Topluluk, Geri bildirim (bildirim yaz düğmesi), Arkadaşlar (misafir), Premium, sınav giriş ve ders içi okuma/dinleme (dar odak).
- Soru/sınav/sonuç ekranları (.sess): telefonda alt menü gizlenir (tam odak, gövdede `pg-sess`), şıklar 56 px, sonuç
  ekranında "Devam" düğmeleri altta yapışkan; masaüstünde ortalanmış sınav kâğıdı, şıklar iki sütun.
- Açılır pencereler (#modal): telefonda alttan açılan sayfa (tutamaklı), tablet/masaüstünde ortada kart.
- İlerleme yan paneli öğrenme dizisinin yeni unvan kartını (.tcard, A.titleCard) da alır.
- Test: PR 32'nin ucuna (9e387fa5) eklenerek yerelde Playwright ile 21 sayfa × 390/820/1440 px; JS hatası 0, yatay taşma 0.
  Bugün ve Yolculuk: aynı commit'te layout dosyaları varken/yokken piksel karşılaştırması, 6/6 ekranda 0 fark.
  Karşılaştırma görselleri: proje dosyaları `tasarim/yeniden-tasarim/`. Cihazda test edilmedi. sw.js 202612151300.

## Navigasyon ve geri bildirim (2026-12-15 03:03 talimatı)
- js/nav.js + css/nav.css: eski düz menü (#nav) gizlendi, silinmedi. Yedi ana alan: Bugün · Yolculuk (Öğrenme yolu, Kitsune'nin Yolu) · Öğren (Genel bakış, Program, Dersler, Kana, Kanji, Kelime, Okuma, Dinleme) · Sınavlar (Sınavlar, Deneme, Seviye tespiti) · Topluluk (Arkadaşlar, Sıralama, Discord) · Profil (Profil, İlerleme, Unvanlar, Başarımlar) · Ayarlar; ek: Rehber, Premium, Geri bildirim.
  - telefon ≤760: altta 5 sekme (Bugün, Yolculuk, Öğren, Sınavlar, Daha fazla); "Daha fazla" alttan açılan sayfa. Alanın alt sayfaları sayfanın üstünde çip şeridi.
  - tablet 761–1023: üstte 7 alan + çip şeridi. masaüstü ≥1024: solda gruplu, açılır, daraltılabilir menü (localStorage rg-nav-c; 1280 altı varsayılan dar).
  - Yeni sayfalar: #learn (Öğren genel bakış), #achievements (Başarımlar).
  - Sayfa değişince açık kalan pencere (#modal) kapanır (data-keep olan hariç).
- js/feedback.js: "Bildir" menüden kalktı, #report adresi duruyor. Telefonda her sayfanın altında küçük "Bu sayfa hakkında geri bildirim" satırı; tablet/masaüstünde sağ alttaki 💬; masaüstü menüsünde ve "Daha fazla"da "Geri bildirim".
  Giriş yapmışsa js/account.js'deki eski akış; misafirse üyeliksiz form → POST /api/feedback (worker/feedback.js) → reports/g_<dilim>_<rastgele>, uid "guest". Firestore kuralları DEĞİŞMEDİ (Worker hizmet hesabıyla yazar).
  Koruma: Origin, IP başına dk'da 2 (RL_EMAIL "fb:" anahtarı) + 10 (RL_IP), metin 3–2000, tuzak alan. Worker yayınlanmadan (main'e birleşme) misafir gönderimi "henüz açık değil" der.
- js/ads.js: telefondaki banner yeri artık yeni alt menüye (#rgbar) göre hesaplanır.
- js/settings.js: Ayarlar 10 kategori (Hesap, Görünüm, Öğrenme tercihleri, Ses, Bildirimler, Gizlilik, Erişilebilirlik, Dil, Reklam ve gizlilik tercihleri, Hakkında); denetim kimlikleri aynı. Yeni: seviye (#st-lv), tekrar hedefi (#st-rg), kana testi (#st-km), reklam kişiselleştirme (yalnız Europe/Istanbul; PR 32'deki A.adsConsentAvailable varsa onun düğmesi).
- js/guide.js: Rehber artık kullanım kılavuzu (V.rehber); eski tur ve öneri kartları js/kanjiguide.js'de (A.showTour, A.guideTips). Unvanlar/Sıralama yalnız A.titleCard / A.lgSync varsa anlatılır ve menüde gösterilir.
- Önizleme: claude/preview-nav = PR 32 + bu dal (çakışmalar çözülmüş: index.html ve worker ikisini de tutar, sw.js PR 32 listesi + yeni dosyalar, settings.js bu dalınki).
- Rapor: https://claude.ai/artifact/Kb99zJTKgop7VAtY6QDRJ4 · ekran görüntüleri: proje dosyaları tasarim/navigasyon/

## Sonraki adımlar
- Faz 3b: alt menü Bugün · Yolculuk · Çalış · Sınavlar · Menü (kullanıcı onayı bekleniyor), gruplu Menü,
  sabit Bildir balonunun kaldırılması.
- Faz 4 kalan: İlerleme'deki kana ustalık ızgaraları (1600 px), Profil, Ayarlar (küçük gün çipleri), Kana tablosu hedefleri. Sonra Faz 5 (Kitsune hikâye kartı).
- Kullanıcıdan: Kelime ekran görüntüleri; PR 28 → PR 29 birleşme sırası varsayıldı.
- Discord davet bağlantısı (doğrulandı): https://discord.gg/twDwBMMAqx

# DEVAM — Öğrenme, Unvan, XP/Ryo ve sıralama (dal: claude/project-thread-dk3t9s)

Ayrıntılı rapor: `docs/ogrenme-unvan-siralama-raporu.md` (18 başlık).

## Yapılanlar
- `js/learn.js`: N5–N1 seviye yeterliliği (`A.readiness`, `#readiness`): kana, dilbilgisi, kelime, kanji, okuma, dinleme, deneme sınavı. Sınav yolu: ilk iki denemede %80 genel + her alanda %60. "Resmî JLPT sonucu değildir" notu.
- Unvan: Çırak → Piyade → Samuray → Ronin → Usta öğretici → Kılıç ermişi → Şogun; seviye yeterliliği + çalışma günü ister, XP'ye bağlı değil. Karar: herkes yeni kurala göre hesaplanır (eski unvan tabanı yok).
- XP arayüzden kaldırıldı (yalnız sıralamada "puan"). Puan/ryo tablosu `worker/economy.js` (tek kaynak; `node tools/gen-league-data.mjs` ile `js/economy.js` üretilir).
- Ryo defteri `S.rw`: eski bakiye korunur, her ödül bir kez. Dondurma harcaması sunucuda idempotent.
- Sunucu: `worker/league.js` + `worker/fsrest.js` + `worker/league-http.js`, `/api/lg/sync|prefs|board|spend|wipe|me`. Lig N5–N1, haftalık (ISO hafta, Pazartesi 00:00 UTC) / tüm zamanlar, global / ülke (kullanıcı seçer, isteğe bağlı). Günlük/saatlik sınır, kötüye kullanım bayrağı, idempotent olaylar, hız sınırı (RL_LG), haftalık temizlik cron'u.
- `firestore.rules`: lg/lgc/lga/lgw tarayıcıya kapalı. `firestore.indexes.json` eklendi.
- Reklam izni: Android'de UMP → canRequestAds → SDK; web'de envanter yoksa AdSense kodu ve izin penceresi yüklenmez; Ayarlar → Reklam izinleri.

## Test edildi (yerel)
- `node --test tests/*.test.mjs`: 19/19.
- Playwright (Chromium, 390×844 ve 1366×900, sahte oturumlu yerel sunucu `node tests/dev-server.mjs`): ryo göçü, seviye geçişi, zayıf alanlar, sınav yolu, tekrar sınırı, ilk eşitleme, katıl/ülke/ayrıl, çevrimdışı, taşma yok, XP kelimesi 0 sayfada.
- Ekonomi simülasyonu (rapor §10).

## Test edilmedi
- Gerçek Firebase/Firestore/Worker (deploy yok), Firestore kuralları emülatörü, Android/WebView ve yerel reklam izni, fiziksel cihaz, tablet, gerçek Google hesabıyla giriş.

## Onay bekleyenler
- Worker deploy + FIREBASE_SA + RL_LG + cron; `firestore.rules` ve `firestore.indexes.json` yayını.
- Eski `pub` XP/wx alanlarının sıfırlanması (kural değişikliği).
- privacy.html ve Play Veri Güvenliği güncellemesi (ülke, sıralama, 8 hafta saklama); KVKK/GDPR hukuk incelemesi.

## Sonraki adımlar
- N4–N1 dilbilgisi, dinleme ve deneme sınavı havuzlarını genişletmek.
- 師範 için "Usta öğretici" yerine "Dojo ustası" düşünülebilir.
- Olay tamamlanmasını istemci bildiriyor; zarar günlük sınırla sınırlı. İleride sunucu tarafı doğrulama.

## 2. tur (15 Ara) — Unvan, Yolculuk kilitleri, Ryo
Rapor: `docs/unvan-yolculuk-raporu.md`. Yeni dosyalar: `js/titles.js` (armalar, `#titles`, kazanım ekranı), `css/gamify.css`.
- Seviye erişimi `js/learn.js` (`A.levelUnlocked`, `A.maxLevelIdx`, `A.levelLockInfo`): N5; önceki seviyenin yeterliliği; seviye tespiti; eski ilerleme (`S.lvAcc`, bir kez).
- Yolculuk'ta kilitli seviye = gelecek hedef kartı. Seçici kilitli seviyeyi seçtirmez.
- Unvanlar yeni: Yolcu, Talebe, Ronin, Kılıççı, Usta vekili, Usta, Üstat. Karar: herkes yeni kurallarla (taban yok).
- Ryo haftalık sınır 120, `#ryo` sayfası ve işlem geçmişi (`S.rw.h`).
- N4–N1 ders: ön koşul notu ve sonuç sonrası yönlendirme.
- Sonraki: Nişanları arma diline taşımak; N4–N1 içerik havuzları.

## 3. tur (15 Ara, kullanıcı geri bildirimi)
- Seviye kilitleri GERİ ALINDI: seçici serbest, sayfalar açık. Yolculuk artık yalnız seçili seviyenin bölümünü gösterir (`js/path.js` secOne).
- Unvanlar 12 basamak, sade rozet (ince halka + tek kanji, unvan rengi): 入門 Yeni gelen, 見習い Çırak, 書生 Talebe, 浪人 Ronin, 門弟 Mürit, 剣士 Kılıççı, 武士 Savaşçı, 師範代 Usta yardımcısı, 師範 Usta, 達人 Üstat, 名人 Ünlü usta, 皆伝 Tam ehliyet. Her seviyede iki unvan (%50 yeterlilik, yeterlilik). Sunucu üst sınırı 2 + 2k.
- Puan tavanı kaldırıldı (dayPts/hourPts yok). Mantık: olay başına bir kez; tekrar kart başına günde bir; rev 400 / lrn 60 bot koruması; saatte 400 üstü işaretlenir, kesilmez. Ryo sınırları sürüyor.
- Yeni başarımlar (js/motivation.js extra()): N5–N1 yeterlilik, çalışma günü, cevap, hedef, haftalık sınav, kütüphane, Kitsune, deneme, %90, kusursuz ders, N5 kanji/kelime, seri koruyucu, sıralama.
- Kullanıcı ChatGPT'den yardım alınmasını istedi; bu ortamda ChatGPT'ye erişim yok, isimler ve ikonlar burada hazırlandı.

### 3. tur ek (15 Ara, 05:50)
- Unvan adları ve renkleri ChatGPT (ücretsiz, oturumsuz) önerisinden alındı; 仮名士 yerine 見習い kullanıldı.
- Kullanıcı isteği: ikonlar yazı olmayacak. Kanji ikonlar kaldırıldı, yerine ChatGPT'nin ürettiği basit 24x24 çizgi SVG ikonlar
  kondu (`TITLE_ICONS`, js/learn.js). Torii, fırça, yelpaze, kiraz çiçeği ve bambu ikonları elle sadeleştirildi.
  `u.ic` artık metin içinde kullanılan küçük satır içi SVG; arma (`A.titleCrest`) `u.svg` çizer.

### 4. tur (15 Ara, 06:20): rütbe tarzı ünvanlar
- Kullanıcı: "ünvanlar ünvan gibi gelmiyor, rank vari olsun, biraz fazla olsun, rank görseli olsun, isimlere sen karar ver".
- 6 kademe × 3 derece = 18 rütbe: Çırak, Ashigaru (N5), Samuray (N4), Hatamoto (N3), Daimyo (N2), Şogun (N1); her biri I-II-III.
  I = seviye yeterliliğinin %33'ü, II = %66'sı, III = seviye yeterliliği; ayrıca artan çalışma günü (3 → 170).
- Amblem: kademe renginde kalkan, ortada kademe ikonu (ChatGPT önerisi; katana ve kabuto elle düzeltildi), derece elmasları,
  üst kademelerde tepe süsü ve kanatlar. Kilitli rütbe soluk renkli.
- Sunucu: TITLE_COUNT 18, rütbe tavanı min(17, 4 + 3 × geçilen seviye). Testler güncellendi (20/20).
- Geçiş: tiV 2. Eski ünvan tarihleri sıfırlanır, rütbe yeniden hesaplanır, kutlama ekranı açılmaz. Öğrenme verisine dokunulmadı.

### 2026-12-16 · Öğrenme algoritması (FSRS-6) ve hazır kütüphane (PR 44)
- `js/fsrs.js`: FSRS-6 (ts-fsrs 6.0.1, MIT, bağımlılıksız yeniden yazım). `A.grade`'i sarar; her öğe için `s` (kararlılık, gün) ve `fd` (zorluk) tutar, `due`'yu hedef hatırlamaya (`A.S.settings.ret`, varsayılan 0.9) göre koyar. `A.gradeAs(id, 1–4)` dört notlu cevap. `A.S.settings.srs = 'classic'` eski kutu sistemine döner. Zamanı gelmeden verilen doğru cevap tekrarı öne çekmez. Test: `tests/fsrs.test.mjs` (ts-fsrs referans değerleri).
- Desteler: "Bugünün çalışması" (tekrarlar en düşük hatırlamadan + günlük yeni kart sınırı `d.np`), Tekrar/Zor/İyi/Kolay + aralık önizlemesi, istatistik (yeni/öğreniliyor/oturmuş/ort. hatırlama), 7 günlük tahmin, tabloda hatırlama % ve sonraki tekrar. "Serbest çalış" eski seçimli çalışma.
- Hazır kütüphane: N5–N1 kelime (seviye, tür, konu, N5 ders) ve kanji (seviye, sıklık, çizgi, N5 ders) setleri → tek dokunuşla deste.
- Genel sözlük (Aşama 1, "doğal Japonca"): `data/dict/jm-0..2.json` = en sık 30.000 kelime (JMdict/EDRDG + sıklık sırası Langle/FrequencyWords, CC BY-SA 4.0; kaynaklar Ayarlar → Kaynaklar ve lisanslar). Üretici `tools/gen-dict.mjs` (`npm pack @langle/ja @langle/ja-en`). Yalnız deste aramasında yüklenir (~1,4 MB gzip). Eklenen sözlük kelimesi `my:` kartı olur (`jm`, `fr`, `en:1` alanları; anlam İngilizce, düzenlenebilir).
- Doğal Japonca kütüphanesi (Aşama 3): kütüphanede 🌸 Doğal Japonca = sıklık desteleri (1–500 … 3001–5000), JLPT dışı sık kelimeler, 14 konu (İngilizce anlamdan otomatik). Sözlük kartları `jm:<JMdict no>` kimliğiyle saklanır (kayda yalnız kimlik), veri desteler açılınca sözlükten yüklenir.
- Örnek cümleler (Aşama 4): `data/dict/ex.json` (tools/gen-dict-ex.mjs) sözlük kelimelerine uygulamanın kendi Türkçe çevirili cümlelerinden kelimeyi içerenleri eşler (~1.140 kelime). Ses: sözlük kartları A.speak ile okunuştan.
- Hedef seçimi (Aşama 5): Ayarlar → Öğrenme → Hedefim (`A.S.settings.goal` = both | jlpt | natural, varsayılan both). both/natural iken Bugün sayfasına 🌸 Doğal Japonca kartı eklenir (perks.js natCard; natural'da üstte). JLPT dersleri her hedefte açık.
- İlk açılış (A): tanıtım turunun 2. adımı 'Hedefin ne?' (kanjiguide.js GOAL; seçim settings.goal + settings.goalAsked), son adımın düğmeleri hedefe göre. Turu görmüş eski kullanıcılara Bugün'de bir kez kapatılabilir hedef kartı (perks.js goalCard).

## 2026-12-16 · Sözlüğün tamamı Türkçe
- data/dict/tr.json: 30.000 kelimenin hepsi Türkçe (önceden 1.462). Uygulamada kartı olan 6.901 kelime o kartın Türkçesini kullanır. Eski 1.462 anlam denetlendi, 28'i düzeltildi.
- Kaba/argo/aşağılayıcı anlamlar etiketli; perks.js RUDE ile hazır kütüphane setlerinden çıkarılır, aramada görünür.
- Doğal Japonca setleri artık 5.000 sırasından sonraki kelimeleri de Türkçe gösterir.

## 2026-12-16 · Okumada kelime ve ek açıklaması (Aşama D)
- js/gramtips.js: ~150 parçacık, koşaç, fiil ve sıfat eki için TR/EN kısa açıklama (A.gramTip, A.gramPrefix).
- js/readx.js kanaTips: okuma metinlerindeki kana bölümleri sözcük ve eklere ayrılır (.kw); dokununca açıklama. Fiil kökü + ek (いき+たい → いく, のっ+て → のる) çözülür; tanınmayan harften sonra sözcük tahmin edilmez. Kanjili sözcüğe dokununca ardındaki ek de gösterilir (+ ました: …).

## 2026-12-16 · Doğal Japonca seviyeleri (Aşama B)
- perks.js NLV: Başlangıç 500 / Temel 1.000 / Orta 2.000 / İleri 5.000 / Akıcı 10.000 kalıcı kelime. A.natKnown(): A.S.items içinde kelime türü (JLPT vocab, jm:, my:) ve FSRS kararlılığı ≥7 gün ya da ustalık %100. A.natLevel() → çubuk (natBar) Bugün'deki Doğal Japonca kartında ve kütüphanede. A.badges sarmalanır: nat500…nat10000 rozetleri.
- Menüye yeni madde eklenmedi (emir: menü kalabalık; sadeleştirme kararı sonra).

## 2026-12-16 · Soru kütüphanesi: boşluk doldurma (Aşama E)
- engine.js A.clozeOf(v): kelimenin örnek cümlesinde sözlük biçimiyle geçtiği yeri boşluk yapar (furigana korunur, yakut parçası kelimeyle tam örtüşmezse soru üretmez). qWord otomatik modda %25 'cloze' sorar; cümlenin çevirisi ipucu olarak altta. N5'te 751 kelimenin 548'i uygun; N4–N1 ve sözlük (jm:) örnekli kelimeler de.

## 2026-12-16 · JLPT sınav programı (Aşama C)
- js/examplan.js: settings.jlptExam = {d, L}. Sonraki iki sınav günü Temmuz/Aralık ilk Pazar'dan hesaplanır, "Başka tarih" de seçilebilir. Program sayfasında (N5 ve N4–N1, hero'dan sonra; .pg-main grid'inde grid-column:1/-1) tam kart: geri sayım, programda kalan gün / sınava kalan gün oranıyla yetişir mi (🟢/🟡/🔴, gerekirse önerilen günlük dakika), döneme göre ipucu, Deneme sınavı ve Zayıf noktalar bağlantıları. Bugün sayfasında (hedef JLPT/ikisi ve tarih seçiliyse) kısa kart. Yeni menü maddesi yok.
- Türkiye'de JLPT'nin hangi dönemlerde yapıldığı doğrulanamadı (jlpt.jp bakımdaydı); kart kullanıcıya Japonya Vakfı'ndan kontrol etmesini söylüyor.

## 2026-12-16 · Zayıf noktalar yenilendi
- Eski ölçüt (toplam yanlış e≥2) hiç azalmadığı için bir öğe bir kez zayıf sayılınca sonsuza kadar listede kalıyordu. Yeni isWeak: en az bir yanlış + (son cevap yanlış ya da FSRS hatırlama < %85 ya da kararlılık < 14 gün); oturunca kendiliğinden düşer. Sıralama: düşük hatırlama, son yanlış, zorluk.
- Bölüm paneli: A.S.hist (son 60 cevap) ile kana/kelime/kanji/gramer/okuma/dinleme doğruluğu, en zayıf bölüm ve ilgili sayfaya bağlantı.
- "Neden" sütunu (son cevap yanlış · hatırlama % · yanlış/cevap) ve gelişim satırı (A.S.wkHist, 30 gün; bir hafta önceye göre).

## 2026-12-16 · Başarımlar yenilendi + dostluk serisi uyarısı (dal claude/project-thread-gcmkbz, PR 48'in üstünde)
- Kutlama kartı yeniden tasarlandı (js/motivation.js A.celebrate, css/achieve.css): kademe renkli madalya (bronz→taç), kategori çipi,
  "Sıradaki" ilerleme çubuğu, birden çok başarımda tek tek "Sonraki", "Tümünü gör". Hareket azaltma ayarına uyar.
- Başarımlar sayfası (#achievements, js/nav.js) kategorilere ayrıldı: Başlangıç ve kana, Kanji ve kelime, Tekrar ve desteler,
  Doğal Japonca, Dersler ve JLPT, Okuma/dinleme, Seri ve alışkanlık, Arkadaşlar. Kategori anahtardan çıkar (A.badgeCat).
- ~40 yeni başarım (extra2): hiragana/katakana/dakuten/yoon, uzun hafıza (FSRS kararlılığı 30+ gün), temiz masa, deste, kendi kartların,
  sözlük kâşifi (jm: kelimeler), JLPT sınav tarihi, beş seviye, kusursuz hafta, geri dönüş, hafta sonu, maraton, yoğun gün, keskin zihin,
  yeni yıl, ilk dost, dost çevresi, dostluk serisi 3/7/30/100. Eski anahtarlar değişmedi.
- js/friends.js: giriş yapmışsa 6 saatte bir karşılıklı takipleşilen arkadaşları (en fazla 40) okur, A.S.soc'a özet yazar.
  Akşam bildirimine A.remindHooks.evening ile bağlanır: kaç arkadaş olursa olsun TEK bildirim. Ayar: Bildirimler → Dostluk serilerim.

## Gerçek reklamlar (16 Ara 2026, dal claude/project-thread-ansi1e)
- `js/ads.js`: AdMob `test: false`, geçiş reklamı açık (`interstitialOn: true`). Yerel kod değişmedi, yeni AAB gerekmez.
- İlk deneyim reklamsız: yeni kullanıcı ilk dersini/alıştırmasını bitirene ya da ilk açılıştan 24 saat geçene kadar reklam ve
  Türkiye reklam izni kutusu görmez (`rg-ad-first`, `rg-ad-done` localStorage; sunucuya gitmez).
- Geçiş reklamı: her 3 bitmiş dersten sonra en fazla bir, aralarında ≥6 dk, günde ≤3, en erken 3. dersten sonra, yalnız sonuç
  ekranından sakin sayfaya geçerken (`rg-ad-ist-day`). Banner ve web otomatik reklamları yalnız sakin sayfalarda (ALLOW listesi).
- AdSense paneli: otomatik reklamlarda yalnız sayfa içi banner açık, yer paylaşımlı (alt şerit/tam ekran) kapalı; "Otomatik
  optimizasyon" 16 Ara'da KAPATILDI (Google'ın deneme için tam ekran biçimleri açmasın). Site onayı: "Hazırlanıyor" (16 Ara).
- AdMob: AB izin mesajı yayında. Uygulama mağazaya bağlanmadığı için (kapalı test) AdMob sınırlı/az reklam gösterebilir;
  üretime çıkınca AdMob → Uygulamalar → "Mağazaya bağla".

## Maskot Kon yenilendi (17 Ara 2026)
- `js/mascot.js` baştan çizildi: tam boy çırak tilki Kon (kırmızı alın bandı, siyah kulak uçları, lacivert keikogi, kuyruk).
  `A.mascot(mood, size, opts)`; ifadeler happy, cheer, calm, think, sad (cesaret verir), sleep. 60 px altında yalnız baş.
  Koyu temada okunsun diye açık "çıkartma" kenarı var. `opts.colors` ile renk değişir (`A.mascotColors`).
- "Bugünlük yeterli" kartı artık `sleep` ifadesini kullanıyor. Taslaklar: proje dosyaları `kon-maskot/`.

## Japonca içerik: TR/EN yerelleştirme + N3 soru denetimi (21 Ara 2026)
- `japonca-icerik-denetimi` becerisiyle N3 tam denetlendi (32 dilbilgisi dersi, 12 dinleme
  diyaloğu, 2140 kelimenin tamamında kültürel tarama + %30'u elle okundu, mockpool N3 bölümü):
  dilbilgisinde 0 hata; 2 yerelleştirme bulgusu düzeltildi — `n3d1` dinleme diyaloğundaki
  jenerik iş görüşmesi senaryosu (adayın Türkiye kökenli olup Türkçe/Japonca ile "iki ülke
  arasında köprü olmak" istemesi → nötr/yurt dışı hâle getirildi) ve mockpool'daki bir cümle
  kalıbı sorusu (トルコ語 öğretme/öğrenme örneği → 英語).
- N2/N1: tüm dosyalarda (gram+listen+words+strokes+l10n) kültürel/milliyet taraflılığı regex
  taraması yapıldı (0 gerçek isabet), 15 dilbilgisi dersi + birkaç dinleme diyaloğu elle
  örneklendi (0 hata). Tam derinlemesine N2/N1 denetimi henüz yapılmadı — öneri: önümüzdeki
  haftalarda ayrı PR'larla (önce N2, sonra N1).
- Detaylı rapor: `docs/denetim/japonca-yerellestirme-denetimi-2026-12-21.md`.
- N4'ün soru tipi/kalıp denetimi eşzamanlı başka bir oturumda PR #97 ile yapıldı (bu PR'dan
  bağımsız, dosya çakışması yok).

## İçerik doğruluğu otomatik testi (21 Ara 2026, dal claude/project-thread-skslif)
- `tests/content-accuracy.test.mjs` eklendi, `node --test tests/*.test.mjs` ile (ve dolayısıyla `web-test.yml` CI'de)
  otomatik çalışıyor — elle haftalık denetime ek, her PR'de otomatik koruma.
- İki kontrol, JD verisini (N5 dersleri/okuma + N4–N1 dilbilgisi/dinleme/kelime) hem TR hem (data/l10n/en uygulanmış)
  EN olarak tarayarak: (1) her çeviri alıştırmasının (`trans`) model cevabı (`m`) kendi anahtar noktalarını (`kp`)
  gerçekten karşılıyor mu — js/engine.js A.checkTrans'ın birebir kopyasıyla; karşılamıyorsa kp yanlış/eksik ya da
  ZIT ANLAMLI demektir (geçmişte böyle gerçek hatalar bulunmuştu: "vaktimiz", "can swim" vb.). (2) her çoktan
  seçmeli soruda (`quiz`) doğru cevap seçenekler arasında tam bir kez mi geçiyor.
- İlk çalıştırmada EN tarafında 16 gerçek hata bulundu (data/l10n/en/n5.js): kp anahtar kelimesi ile model cümlenin
  kelime seçimi uyuşmuyordu (ör. kp "television" ama cümle "TV", kp "cigarette" ama cümle "smoking", lessons.2'de
  kp hâlâ "ali"/"turkey" derken cümle "Pierre"/"France" olmuştu). Hepsi düzeltildi (anlam değişmedi, sadece kp
  kelimesi cümledeki gerçek kelimeyle hizalandı). sw.js CACHE sürümü artırıldı (l10n dosyası değişti).
- Genel yöntem (yeni içerik eklerken de geçerli): kp dizisindeki her alternatif, model cevapta birebir (alt string
  olarak) geçmeli; geçmiyorsa testler CI'de kırmızı verir.
