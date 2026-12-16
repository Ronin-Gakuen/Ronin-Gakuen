/* Ronin Gakuen — dostluk serileri (arkadaş bilgisi) ve onların başarım/bildirim verisi
   Arkadaş = karşılıklı takip (js/account.js, A.social). Dostluk serisi = ikinizin de çalıştığı ardışık gün sayısı.
   Bu modül giriş yapmış kullanıcının arkadaşlarını en fazla 6 saatte bir okur ve küçük bir özet saklar:
     A.S.soc = { f: arkadaş sayısı, fsb: şimdiye kadarki en uzun dostluk serisi, at: [{ u, n, t }], d: zaman, day }
       at: dostluk serisi 1+ olan arkadaşlar (en uzun 20), u = kullanıcı adı, n = seri, t = arkadaş bugün çalıştı mı
   Kullananlar: başarımlar (js/motivation.js: İlk dost, Dost çevresi, Dostluk serisi) ve akşam seri uyarısı (js/remind.js):
   10 arkadaşla seri tutan biri 10 bildirim almaz; tek bildirimde "3 dostluk serin bugün bitebilir · Ayşe 12, Can 5 ve 1 kişi daha" görür.
   Okuma sınırı: en fazla 40 arkadaşın herkese açık özeti (pub/{uid}) okunur. Sunucu yok; bildirim telefonda zamanlanır. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const MAX_FRIENDS = 40, EVERY = 6 * 3600e3;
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
    const next = { f: ids.length, fsb: best, at, d: Date.now(), day: today };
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

setTimeout(() => refresh(false), 6000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(false); });
// arkadaş eklenince/çıkınca (sosyal sayfa) bir sonraki açılışı beklemeden yenile
addEventListener('hashchange', () => { if (/^#(social|sosyal|u-)/.test(location.hash)) setTimeout(() => refresh(true), 1500); });
})();
