/* Ronin Gakuen — sıralama puanı ve ryo tablosu (TEK KAYNAK: sunucu).
   js/economy.js bunun tarayıcı kopyasıdır; tests/economy.test.mjs ikisinin aynı olduğunu denetler.

   İlkeler:
   - Puanı ve ryoyu istemci değil bu tablo belirler; istemci yalnız "şu öğrenme olayı oldu" der (olay kimliğiyle).
   - Her olay kimliği bir kez ödüllendirilir (ders, okuma, dinleme… ömür boyu bir kez; günlük olaylar günde bir kez).
   - Tekrarlanabilir etkinlikler (tekrar, kalıcılaşan öğe) sayıyla bildirilir ve günlük üst sınırı vardır.
   - Puan tavanı yok; ama aynı şey iki kez ödüllenmez, tekrarlar kart başına günde bir kez sayılır.
   - Ryo sınırlıdır; reklam izlemeye bağlı değildir. */
export const ECON = {
  v: 1,
  kinds: {
    les:   { pts: 25,  ryo: 3,  scope: 'once' },  // ders ilk kez başarıyla bitti (N5: geçti; N4–N1: %80+)
    wk:    { pts: 40,  ryo: 8,  scope: 'once' },  // haftalık sınav ilk kez geçildi
    rd:    { pts: 15,  ryo: 2,  scope: 'once' },  // okuma metni ilk kez tamamlandı/%80+
    ls:    { pts: 15,  ryo: 2,  scope: 'once' },  // dinleme ilk kez geçildi
    mockp: { pts: 60,  ryo: 15, scope: 'once' },  // seviyenin deneme sınavı ilk kez geçildi
    lvp:   { pts: 150, ryo: 50, scope: 'once', nocap: true }, // seviye yeterliliği kazanıldı
    goal:  { pts: 20,  ryo: 2,  scope: 'day' },   // günlük hedef (süre + en az 10 cevap)
    mock:  { pts: 20,  ryo: 0,  scope: 'day' },   // deneme sınavı bitirildi (günde en fazla bir kez)
    rev:   { pts: 1,   ryo: 0,  scope: 'count', max: 400 }, // zamanında, doğru hatırlanıp kutusu yükselen tekrar (her kart günde bir kez sayılır)
    lrn:   { pts: 3,   ryo: 0,  scope: 'count', max: 60 }, // bugün kalıcılaşan (ustalık %100) öğe
    stk:   { pts: 0,   ryo: { 7: 10, 30: 30, 100: 60, 365: 100 }, scope: 'once', nocap: true }, // seri kilometre taşı
    bdg:   { pts: 0,   ryo: 3,  scope: 'once' }   // başarım rozeti
  },
  // 15 Ara (kullanıcı kararı): sıralama puanında günlük/saatlik TAVAN YOK. Puan öğrenmeye orantılıdır ve şu mantıkla sınırlanır:
  // her ders/okuma/dinleme/sınav ömür boyu bir kez; günlük olaylar günde bir kez; tekrar ve kalıcılaşma her kart için günde bir kez
  // (max: insanın bir günde yapamayacağı kadar yüksek, yalnız bot/hile koruması). Saatte hourFlag üstü kazanım kesilmez, işaretlenir.
  hourFlag: 400,     // bir saatte bundan fazla puan şüpheli sayılır (lg.fl artar; puan kesilmez)
  dayRyo: 25,        // günlük en fazla ryo (nocap olaylar hariç)
  weekRyo: 120,      // haftalık en fazla ryo (ISO hafta; nocap olaylar hariç). 60 dk/gün çalışan ~90 kazanır
  importPts: 5000,   // ilk eşitlemede geçmiş (eski) olaylardan tüm zamanlar puanına aktarılabilecek en fazla puan
  importRyo: 5000,   // ilk eşitlemede eski ryo bakiyesinden aktarılabilecek en fazla ryo
  leagueMinPts: 400, // bir üst lige geçmek için bulunulan ligde kazanılmış en az puan
  freezeCost: 30,    // bir günlük seri koruması
  maxEvents: 400,    // bir istekte en fazla olay (ilk eşitleme bütün geçmişi tek istekte getirir)
  minGapMs: 10000    // iki eşitleme arasında en az süre
};
export const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
// Unvanlar (sıra = idx, 12 basamak; her seviyede iki unvan). Koşullar js/learn.js'te; sunucu yalnız üst sınırı denetler:
// idx ≤ 2 + 2 × (N5'ten başlayarak art arda kazanılmış yeterlilik sayısı).
export const TITLE_COUNT = 18;
