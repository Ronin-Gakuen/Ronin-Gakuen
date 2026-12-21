/* Ronin Gakuen — dostluk serileri (arkadaş bilgisi) ve onların başarım/bildirim verisi
   Arkadaş = karşılıklı takip (js/account.js, A.social). Dostluk serisi = ikinizin de çalıştığı ardışık gün sayısı.
   Bu modül giriş yapmış kullanıcının arkadaşlarını en fazla 6 saatte bir okur ve küçük bir özet saklar:
     A.S.soc = { f: arkadaş sayısı, fsb: şimdiye kadarki en uzun dostluk serisi, at: [{ u, n, t }], d: zaman, day,
                 pst: {uid: son görülen seri}, ach: [{u, st, day}] }
       at: dostluk serisi 1+ olan arkadaşlar (en uzun 20), u = kullanıcı adı, n = seri, t = arkadaş bugün çalıştı mı
       pst/ach: arkadaş başarımı takibi (aşağıya bakınız)
   Kullananlar: başarımlar (js/motivation.js: İlk dost, Dost çevresi, Dostluk serisi) ve akşam seri uyarısı (js/remind.js):
   10 arkadaşla seri tutan biri 10 bildirim almaz; tek bildirimde "3 dostluk serin bugün bitebilir · Ayşe 12, Can 5 ve 1 kişi daha" görür.
   Okuma sınırı: en fazla 40 arkadaşın herkese açık özeti (pub/{uid}) okunur. Sunucu yok; bildirim telefonda zamanlanır.

   21 Ara: arkadaş başarımı bildirimi (emir). Yalnız mutual arkadaşlar, her başarımda değil: arkadaşın kendi SERİSİ
   nadir bir eşiği (7/30/100/365 gün) geçince "başarım" sayılır (pub/{uid}.st zaten herkese açık, yeni alan/kural
   gerekmez). Ayrı bir bildirim AÇILMAZ (günlük bildirim tavanını aşmamak için, bkz. js/remind.js PR61 kuralı):
   akşamın TEK seri bildirimine (zaten tetiklenmişse) teşvik edici bir satır olarak eklenir, bkz. A.remindHooks.achieve.
   Her başarım en fazla 2 gün "canlı" kalır (gösterilmezse sessizce düşer; eskimiş kutlama gönderilmez). */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const MAX_FRIENDS = 40, EVERY = 6 * 3600e3;
const ACH_MS = [7, 30, 100, 365], ACH_SHELF = 2; // gün
const ymd = d => d.toLocaleDateString('sv-SE');

// iki gün listesinin ortak ardışık gün sayısı (bugün ikiniz de çalışmadıysanız dünden geriye sayılır)
function together(mine, theirs, today) {
  const a = new Set(mine || []), b = new Set(theirs || []), both = d => a.has(d) && b.has(d);
  let d = today; if (!both(d)) d = A.addDays(d, -1);
  let n = 0; while (both(d) && n < 400) { n++; d = A.addDays(d, -1); }
  return n;
}
A.friendTogether = together;
const myDays = () => Object.keys(A.S.log || {}).filter(d => { const L = A.S.log[d]; return L && ((L.r || 0) > 0 || (L.s || 0) >= 60); });

let busy = false;
async function refresh(force) {
  const So = A.social, me = A.account && A.account.user;
  if (!So || !me || busy) return;
  const old = A.S.soc || {};
  if (!force && old.d && Date.now() - old.d < EVERY && old.day === A.today()) return;
  busy = true;
  try {
    const [fo, fr] = await Promise.all([So.following(me.uid), So.followers(me.uid)]);
    const ids = fo.filter(x => fr.includes(x)).slice(0, MAX_FRIENDS);
    const pubs = await Promise.all(ids.map(id => So.pub(id).catch(() => null)));
    const today = A.today(), mine = myDays();
    const at = pubs.filter(p => p && p.u).map(p => ({ u: String(p.u).slice(0, 20), n: together(mine, p.d, today), t: (p.d || []).includes(today) }))
      .filter(x => x.n > 0).sort((x, y) => y.n - x.n).slice(0, 20);
    const best = Math.max(old.fsb || 0, ...at.map(x => x.n), 0);
    // arkadaş serisi eşik geçişi: ilk okumada temel alınır (o anki seri "başarım" sayılmaz), sonraki okumalarda eşik geçişi yakalanır
    const oldest = A.addDays(today, -(ACH_SHELF - 1));
    const pst = {}, ach = (old.ach || []).filter(a => a.day && a.day >= oldest);
    ids.forEach((id, i) => {
      const p = pubs[i]; if (!p || typeof p.st !== 'number' || !p.u) return;
      const prev = old.pst ? old.pst[id] : undefined;
      if (prev != null) { const ms = ACH_MS.filter(x => prev < x && p.st >= x); if (ms.length) ach.push({ u: String(p.u).slice(0, 20), st: ms[ms.length - 1], day: today }); }
      pst[id] = p.st;
    });
    const next = { f: ids.length, fsb: best, at, d: Date.now(), day: today, pst, ach: ach.slice(-5) };
    const changed = JSON.stringify({ ...next, d: 0 }) !== JSON.stringify({ ...old, d: 0 });
    A.S.soc = next;
    if (changed) { A.save(); A.checkBadges && setTimeout(() => A.checkBadges(), 300); A.remindResync && A.remindResync(); }
  } catch (e) { /* çevrimdışı ya da izin yok: eski özet kalır */ }
  busy = false;
}
A.friendsRefresh = refresh;

/* Akşam "serin bitebilir" bildirimine dostluk serilerini ekle (js/remind.js A.remindHooks.evening).
   Ayrı bildirim kurulmaz: remind.js kendi serinle birlikte TEK mesaj yazar, o gün çalıştıysan hiç göndermez.
   k = 0 (bugün): ben henüz çalışmadıysam dünden süren her 2+ günlük dostluk serisi tehlikede.
   k = 1 (yarın): yalnız bugün ikimizin de çalıştığı seriler yarına taşınır; arkadaş bugün çalışmadıysa seri zaten biter.
   Ayar: settings.remind.fst = false ise dostluk serileri eklenmez. */
function atRisk(k) {
  const soc = A.S.soc, rm = (A.S.settings || {}).remind || {};
  if (rm.fst === false || !soc || !Array.isArray(soc.at) || soc.day !== A.today()) return [];
  return soc.at.filter(x => x.n >= 2 && (k === 0 || x.t));
}
A.friendsAtRisk = atRisk;
A.remindHooks = A.remindHooks || { evening: [] };
A.remindHooks.evening.push((day, k) => { const l = atRisk(k); return l.length ? { n: l.length, names: l.map(x => `${x.u} ${x.n}`) } : null; });

/* Arkadaş başarımı (21 Ara): geçerli (2 gün içinde kaydedilmiş, henüz eskimemiş) başarımlar.
   Ayrı bildirim AÇMAZ: js/remind.js yalnız akşamın seri bildirimi zaten tetiklenmişse (kendi serin ya da
   dostluk serin bitiyorsa) bu listeden en fazla bir satır ekler — günlük bildirim tavanını (en fazla 3) artırmaz. */
function achievements() {
  const soc = A.S.soc; if (!soc || !Array.isArray(soc.ach)) return [];
  const oldest = A.addDays(A.today(), -(ACH_SHELF - 1));
  return soc.ach.filter(a => a.day >= oldest);
}
A.friendsAchievements = achievements;
A.remindHooks.achieve = A.remindHooks.achieve || [];
A.remindHooks.achieve.push(() => achievements().map(a => ({ u: a.u, st: a.st })));

setTimeout(() => refresh(false), 6000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(false); });
// arkadaş eklenince/çıkınca (sosyal sayfa) bir sonraki açılışı beklemeden yenile
addEventListener('hashchange', () => { if (/^#(social|sosyal|u-)/.test(location.hash)) setTimeout(() => refresh(true), 1500); });
})();
