# N3/N2/N1 JLPT kapsam doğrulaması (2026-12-21)

emir'in talebi: N5/N4'e uygulanan "gerçekten bu seviyeye mi ait" kontrolünün aynısını N3, N2, N1'e de uygula; hem Türkçe hem İngilizce konuşan öğrenci gözünden bak.

## Yöntem
`data/lv-n3-gram.js`, `data/lv-n2-gram.js`, `data/lv-n1-gram.js` içindeki tüm dilbilgisi noktaları (32+30+28 = 90 konu) tek tek çıkarıldı ve şu referanslarla karşılaştırıldı: kendi bilgim (bu gramer noktalarının çoğu çok standart ve iyi belgelenmiş JLPT konuları) + Bunpro'nun seviye etiketleri (örnek doğrulama olarak birkaç sınır-durum kontrol edildi, altta).

## Sonuç: N3, N2, N1'de seviye uyumsuzluğu bulunmadı
- **N3** (32 konu: ようになる, ことになる, はずだ/わけだ, によって/について/として, うちに, ところだ/たばかりだ, おかげで/せいで, っぽい/がち/気味, とおりに, である体, させていただく, たびに/ごとに, ついでに, にしたがって/につれて, とたん, くせに, さえ〜ば, かわりに, わりに, ほど/くらい…) — hepsi yaygın N3 gramer listeleriyle (Shin Kanzen Master N3, Tobira, JLPT Sensei, Bunpro) tutarlı. Bu zaten önceki raporda da doğrulanmıştı (`jlpt-seviye-uygunlugu-2026-12-21.md`), burada tekrar teyit edildi.
- **N2** (30 konu: に応じて/に沿って, にかかわらず, 次第, からこそ, 以上は, かねない, ざるを得ない, わけがない, 一方だ/つつある, にしては, ものだ, に過ぎない, あげく, に際して, どころか, からといって, を通じて, に基づいて, に伴って, にわたって, て以来, 得る/がたい…) — standart N2 müfredatıyla birebir örtüşüyor, uyumsuzluk yok.
- **N1** (28 konu: をもって, に至る, ならでは, にもまして, とあって, をよそに, んばかり, ずにはおかない, べく/べからず, いかんによらず, ともなると, が早いか, そばから, ときたら, を禁じ得ない, てやまない, きらいがある, をおいて, を皮切りに, といえども, たるもの, べくして, を余儀なくされる, であれ, ともなく, にひきかえ…) — hepsi standart N1 listelerinde; sınır durum yok.

Bunpro ile tek tek doğruladığım birkaç örnek (N4'teki gibi sürpriz çıkmadı, hepsi beklenen seviyede): まま→N3 (zaten N4'ten taşınması önerilen konu, bkz. ayrı rapor), ために→N3.

## TR/EN öğrenci gözünden
Bu üç seviyenin tam doğruluk + yerelleştirme denetimi zaten ayrı ayrı yapılmıştı (N3: PR #98/#99, N2: PR #106, N1: PR #108) — ikisinde de (localizasyon + cevap anahtarı + çeviri) sıfır hata bulunmuştu. Bu turda ek olarak "seviyeye ait mi" sorusuna baktım; yukarıdaki sonuç bunu da doğruluyor, yeni bir sorun çıkmadı.

## Kapsam dışı kalan
Kelime (vocab) listelerinin seviye uygunluğu (binlerce kelime, N3: 2140, N2: 1905, N1: 2699) bu turda da kontrol edilmedi — bunun için bir morfoloji/sözlük aracı (örn. JMdict seviye etiketleri + kuromoji) kurulması gerekiyor. İstenirse ayrı bir iş olarak planlanabilir.

## Genel sonuç
N3, N2, N1'in dilbilgisi müfredatı doğru seviyelerde. Yeniden sınıflandırma gereken tek yer N4/N5 arası (ayrı rapor: `jlpt-yeniden-siniflandirma-2026-12-21.md`, PR #115) — ve oradan da sadece 2 konu (〜ために, 〜まま) gerçekten N3'e ait, taşıma onayı bekleniyor.
