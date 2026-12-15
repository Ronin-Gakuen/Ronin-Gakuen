# Kitsune'nin Yolu: karakter kartları

Her yeni görsel, avatar, metin, bildirim ya da tanıtım bu kartlara göre kontrol edilir. Kaynak: `data/story.js`, yani hikâye metninin kendisi.
Bir ayrıntı hikâyede yazmıyorsa "belirtilmemiş" diye kalır; görsel ya da metin onu kendiliğinden belirlemez.

Kontrol listesi (her görsel ve metin için):
1. **Tür:** tilki, tanuki, oni, eşya-yokai vb.
2. **Cinsiyet:** hikâyedeki zamire ve kendine hitaba göre.
3. **Yaş:** genç ya da yaşlı.
4. **İmza ayrıntılar:** aşağıdaki "olmazsa olmaz" sütunu.
5. **Rol:** dost, usta ya da kötü karakter. Kötü karakter çocuklar için korkutucu olmamalı.
6. **Stil:** aynı çizgi kalınlığı, daire çerçeve ve palet.
7. **Kaynak:** başka bir anime, oyun ya da markanın karakterine benzememeli.

| Avatar | Karakter | Bölüm | Tür | Cinsiyet | Yaş | Olmazsa olmaz | Hikâyedeki dayanak |
|---|---|---|---|---|---|---|---|
| c-kon | Kon | baş karakter | tilki | belirtilmemiş ("watashi", İngilizcede zamir yok) | genç, çırak | turuncu tilki | bahçeyi süpürür, çay demler |
| c-kurogane | Kurogane Sensei | s01 | tilki | erkek (he/his) | çok yaşlı | **sekiz kuyruk**, usta | "yaşlı bir tilki, sekiz kuyruğu var" |
| c-karakasa | Karakasa | s02 | şemsiye yokai | yok ("it") | yüz yaşında | **tek göz, tek bacak**, insan gövdesi yok | "tek gözü ve tek bacağı var" |
| c-ponta | Ponta | s03 | tanuki | erkek ("boku") | genç | şişman tanuki (Kitsune-baba ona "şişko tanuki" der) | yol arkadaşı |
| c-kage | Kage | s04 | mürekkep gölge | yok ("it") | belirsiz | siyah mürekkep, gölge eller | kelimeleri çalan gölgeler |
| c-hana | Hana | s05 | canlı ev | belirtilmemiş (adı kız adı, "watashi … yo") | belirsiz | ev, mutlu olunca zıplar | adını hatırlayan ev |
| c-sarujii | Saru-jii | s06 | maymun | erkek (his) | yaşlı | **beyaz sakal**, dağın tepesinde yaşar | Kurogane'yi tanır |
| c-yuki | Yuki | s07 | kar halkından kız | kız (she) | çocuk | dokunduğu şey donar | "sıcak" kelimesi çalınmış |
| c-gonbe | Gonbe | s08 | oni | erkek (his, "washi") | yetişkin | **kırmızı yüz, iki boynuz**, kocaman, bilmece, çay | köprünün bekçisi |
| c-usagi | Usagi | s09 | tavşan | belirtilmemiş | en yaşlı tavşan | posta, mektup damgalama | teslim edilmemiş mektupların postanesi |
| c-kitsunebaba | Kitsune-baba | s10 | tilki | kadın (she, "baba" = nine) | yaşlı | **kırmızı peçe**, pazar tezgâhı | "her şey kelimeyle alınır" |
| x-kuro | Kuro | hikâyesi yok | kara kedi ninja | belirlenecek | belirlenecek | kırmızı atkı, kılıç | 7 günlük seriyle açılır |
| x-taro | Tarō | hikâyesi yok | insan, çiftçi çocuk | erkek (görsel) | çocuk | hasır şapka, pirinç tarlası | 5. seviyede açılır |
| x-mochi | Mochi | hikâyesi yok | tavşan | belirlenecek | genç | kimono, mochi | 30 günlük seriyle açılır |
| x-karasu | Karasu | hikâyesi yok | karga tengu | belirlenecek | yetişkin | gözlük, kırmızı şapka, siyah haori | 15. seviyede açılır |

Ek karakterlerin (x-*) hikâyesi yazılınca bu tablo güncellenir.

## Görsel kaynakları

`img/av/*.webp` dosyaları ChatGPT'nin ücretsiz sürümündeki görsel üretimiyle bu proje için üretildi (15 Ara 2026).

- OpenAI kullanım koşullarına göre (https://openai.com/policies/row-terms-of-use/) çıktının hakları kullanıcıya devredilir.
- Çıktı benzersiz olmayabilir.
- Yapay zekâ ile üretildiği gizlenmez: avatar seçicide not var.
- Kaynak PNG'ler (512 px) proje dosyalarında `tasarim/faz6/avatar-kaynak/` klasöründe duruyor.
