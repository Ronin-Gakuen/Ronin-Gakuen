/* Ronin Gakuen — çalışma hatırlatıcıları (isteğe bağlı bildirimler)
   İlke: isteyen açar, istemeyene hiç bildirim gelmez. Varsayılan KAPALI; açınca da kişinin kendi yerel saatine göre günde en fazla 2 hatırlatma + (seri varsa) 1 akşam seri uyarısı.
   - Günlük hatırlatma: seçilen günlerde seçilen saatte. O gün zaten çalıştıysan gelmez.
     Tekrar zamanı gelen kart varsa (FSRS/aralıklı tekrar, js/fsrs.js) mesaj onu söyler: "12 tekrar hazır". Unutmak üzereyken hatırlamaya
     çalışmak (geri getirme alıştırması) en kalıcı öğrenmedir; mesaj bu yüzden tekrarı öne çıkarır, suçlamaz.
   - Seri uyarısı: seri 3 gün ve üstündeyse ve o gün çalışmadıysan, akşam bir kez.
   - Ders daveti: tekrar birikmemişse mesaj sıradaki dersi adıyla çağırır ("Ders 2.3 seni bekliyor, ~8 dk").
   - Geri çekilme (görmezden gelinince azalır): son çalışılan günden bu yana 0–2 gün → her gün; 3–6 gün → iki günde bir;
     7–13 gün → üç günde bir; 14+ gün → hiç. Ara verince mesaj "geri dön" diline geçer (suçlamaz, kaldığın yeri söyler).
     Ayrıca bildirimler en fazla 7 gün ilerisi için kurulur ve uygulama her açıldığında yenilenir: bir hafta açmazsan kendiliğinden durur.
   - Arkadaş başarımı (21 Ara, emir): bir arkadaşın (yalnız karşılıklı/mutual) serisi nadir bir eşiğe (7/30/100/365 gün)
     ulaşınca, akşamın TEK seri bildirimi zaten gidecekse teşvik edici bir satır olarak eklenir (js/friends.js
     A.remindHooks.achieve). Ayrı bildirim açmaz; akşam uyarısı o gün hiç gitmeyecekse başarım satırı da gitmez.
   - Toplam sınır (16 Ara, emir: "ortalama 2, en fazla 3"): telefonun/tarayıcının yerel saatine göre günde en fazla 3 bildirim.
     1) seçilen saatte günlük hatırlatma; 2) o gün hâlâ çalışılmadıysa ~4 saat sonra kısa bir "hâlâ vaktin var" hatırlatması
     (yalnız dün ya da bugün çalışan, yani aktif kişiye; en geç 19:30, akşam uyarısından en az 1 saat önce);
     3) ÜÇÜNCÜ bildirim yalnız seri uyarısı olabilir: "serin bitiyor" / "dostluk serin bitiyor, yenile" (akşam 20:30–22:00).
     Seri yoksa günde en fazla 2. Çalışınca o günün kalan bildirimleri iptal olur. Akşam bildirimi tektir: kendi serin ve
     (başka modüllerin A.remindHooks.evening ile eklediği) arkadaş seri uyarıları aynı mesajda toplanır.
   - Bildirime dokununca söylediği yere gider: "12 tekrar hazır" → tekrar, "Ders 2.3" → o ders, seri → Bugün.
   - Alışkanlık saati: kişinin genelde hangi saatte çalıştığı (son 14 gün, yalnız bu cihazda) öğrenilir; öneri kartı ve Ayarlar
     hatırlatma saati olarak bunun yarım saat öncesini ÖNERİR. Saat kendiliğinden değişmez, kişi onaylar.
   Nerede çalışır:
   - Android uygulaması: @capacitor/local-notifications ile telefonun kendisi zamanlar; uygulama kapalıyken ve internetsiz de gelir.
     Sunucu yok, veri dışarı gitmez. Eski uygulama sürümünde eklenti yoksa güncelleme önerilir.
   - Web: tarayıcı sekmesi açıkken bildirim (Notification API). Kapalıyken hatırlatma için takvim dosyası (js/ui.js downloadIcs).
   Ayarlar: A.S.settings.remind = { on, time:'HH:MM', days:['MO',..], rev, stk, ask:'no'|'yes', lastD, lastS, lastN, sentD }. Eski 'notif' anahtarı 'on' sayılır. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const KEYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const ID0 = 9100, ID1 = 9199;          // bu modülün yerel bildirim kimlik aralığı
const HORIZON = 7;                     // kaç gün ilerisi kurulur
const STREAK_MIN = 3;                  // seri uyarısı bu günden itibaren
const REV_MIN = 5;                     // "tekrar hazır" mesajı için en az kart
const PER_DAY = 3;                     // günde en fazla: günlük + ikinci hatırlatma + seri uyarısı (kimlik yuvaları)
const ymd = d => d.toLocaleDateString('sv-SE');
const hm = d => d.toTimeString().slice(0, 5);

/* ---------- ayarlar ---------- */
function R() {
  const s = A.S.settings; const r = s.remind = s.remind || {};
  if (r.on == null && r.notif) r.on = true;              // eski "uygulama açıkken bildir" açıksa yeni sistemde de açık
  if (!/^\d\d:\d\d$/.test(r.time || '')) r.time = '19:00';
  if (!Array.isArray(r.days)) r.days = KEYS.slice(1).concat('SU');
  if (r.rev == null) r.rev = true;
  if (r.stk == null) r.stk = true;
  return r;
}

/* ---------- platform ---------- */
const C = () => window.Capacitor;
const isApp = () => !!(window.RG_NATIVE && RG_NATIVE.android);
const LN = () => { const c = C(); return isApp() && c && c.Plugins && c.Plugins.LocalNotifications && (!c.isPluginAvailable || c.isPluginAvailable('LocalNotifications')) ? c.Plugins.LocalNotifications : null; };
const webOK = () => !isApp() && 'Notification' in window;
// 'app' | 'app-old' (uygulama eklentisiz eski sürüm) | 'web' | 'none'
const mode = () => LN() ? 'app' : isApp() ? 'app-old' : webOK() ? 'web' : 'none';

async function permission(ask) {
  const m = mode();
  if (m === 'app') {
    const P = LN();
    let p = await P.checkPermissions().catch(() => ({ display: 'denied' }));
    if (p.display !== 'granted' && ask) p = await P.requestPermissions().catch(() => ({ display: 'denied' }));
    return p.display === 'granted';
  }
  if (m === 'web') {
    if (Notification.permission === 'granted') return true;
    if (!ask || Notification.permission === 'denied') return false;
    return (await Notification.requestPermission()) === 'granted';
  }
  return false;
}

/* ---------- veriler ---------- */
const studied = d => { const L = (A.S.log || {})[d]; return !!(L && ((L.r || 0) > 0 || (L.s || 0) >= 60)); };
const streak = () => { try { return A.streak ? A.streak() : 0; } catch (e) { return 0; } };
// o gün (gün sonu) tekrarı gelmiş kart sayısı; bugünden sonra hiç tekrar yapılmazsa diye tahmin
function dueOn(day) {
  const I = A.ITEM || {}, K = ['kana', 'kanji', 'word', 'gram'];
  let n = 0; for (const [id, it] of Object.entries(A.S.items || {})) if (I[id] && K.includes(I[id].kind) && it.b > 0 && it.due && it.due <= day) n++;
  return n;
}

// son çalışılan günden bu yana kaç gün geçti (bugün çalıştıysa 0; hiç çalışmadıysa hesabın açıldığı günden)
function idleDays(now) {
  const L = A.S.log || {}; let d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // hatırlatıcı açıldıktan önceki boşluk sayılmaz (yeni açan ya da uzun aradan dönen kişi "ara vermiş" sayılmasın)
  const since = R().since, lim = since ? Math.max(0, Math.round((d - new Date(since + 'T00:00:00')) / 864e5)) : 60;
  for (let i = 0; i < Math.min(60, lim); i++) { if (studied(ymd(d))) return i; d.setDate(d.getDate() - 1); }
  return Math.min(60, lim);
}
// geri çekilme: o gün hatırlatma gönderilsin mi? (idle = o güne kadar çalışılmayan gün sayısı)
const sendOnIdle = i => i < 3 || (i < 7 ? i % 2 === 1 : i < 14 ? i % 3 === 1 : false);
A.remindSendOnIdle = sendOnIdle;
// sıradaki ders (aktif seviyede ilk geçilmemiş ders)
function nextLesson() {
  try {
    const L = A.activeLevel ? A.activeLevel() : 'N5';
    if (L === 'N5') { const N5 = A.N5, id = N5.lessonOrder.find(x => !A.lessonPassed(x)); return id ? { name: `${T('Ders', 'Lesson')} ${id}`, title: N5.lessons[id] && N5.lessons[id].title, go: '#lesson-' + id.replace('.', '-') } : null; }
    const D = window.JD && JD.lv && JD.lv[L], s = (A.S.lv && A.S.lv[L]) || {}; if (!D || !D.lesOrder) return null;
    const id = D.lesOrder.find(x => !(s.les && s.les[x] && s.les[x].p >= 80)); return id ? { name: `${L} ${T('dersi', 'lesson')}`, title: D.les[id] && D.les[id].title } : null;
  } catch (e) { return null; }
}

/* ---------- mesajlar ---------- */
// Kısa, suçlamayan, somut: ne kadar süreceğini ve neden işe yaradığını söyler.
// Kitsune'nin Yolu'nu haftada bir, mevcut günlük hatırlatma yuvasının İÇİNDE tanıtır (yeni bildirim eklemez, 3/gün sınırını bozmaz).
// Haftanın hangi günü olduğu, seçilen günler içinde o haftanın İLK hatırlatma günüdür: durum tutmadan (stateless), her hesapta aynı sonucu verir.
const STORY = () => [
  [T('🦊 Kon bu hafta ne öğrendi?', '🦊 What has Kon learned this week?'), T("Kon seni Kitsune'nin Yolu'nda bekliyor. Birkaç cümle okumak bile hikâyeyi ilerletir.", "Kon is waiting for you on the Way of the Kitsune. Even a few sentences move the story forward.")],
  [T('📖 Hikâyede yeni bir kapı aralandı mı?', '📖 Did a new door open in the story?'), T("Japonca öğrendikçe Kitsune'nin Yolu'nun yeni bölümleri açılır. Bir göz at.", "New chapters of the Way of the Kitsune open as you learn Japanese. Take a look.")],
  [T('🦊 Kon mürekkep gölgesine yaklaşıyor', '🦊 Kon is getting closer to the ink shadow'), T('Bu hafta birkaç ders daha bitirirsen, hikâyede bir adım daha ilerlersin.', 'Finish a few more lessons this week and the story moves one step further.')],
  [T('🦊 Bir kuyruk daha mı?', '🦊 One more tail?'), T("Kon'un kuyrukları senin ilerlemenle çıkar. Kaç tanesi senin yüzünden çıktı, bir bak.", "Kon's tails grow with your progress. Go see how many are thanks to you.")],
  [T('📚 Hikâye okumaya ara mı verdin?', '📚 Taking a break from the story?'), T("Kitsune'nin Yolu kaldığın yerde seni bekliyor.", 'The Way of the Kitsune is waiting right where you left it.')],
  [T('🦊 Kon bugün meraklı bakıyor', "🦊 Kon looks curious today"), T('Belki de bu hafta hikâyede neler olduğunu merak ediyordur. Bir bölüm oku.', 'Maybe it is wondering what happens in the story this week. Read a chapter.')],
  [T('狐の道 Bu hafta bir bölüm ister misin?', '狐の道 A chapter this week?'), T("Kısa bir bölüm oku, birkaç kelime öğren, Kon'un yolculuğuna devam et.", "Read a short chapter, learn a few words, and keep Kon's journey going.")]
];
const storyEngaged = () => Object.keys((A.S.story || {})).length >= 5; // hikâyeyi zaten epey okumuşsa tanıtım yapma
function weekMonday(day) { const d = new Date(day + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
function isoWeek(day) { const d = weekMonday(day); return Math.floor(d.getTime() / 864e5 / 7); }
// o haftanın seçili günler içindeki ilk günü mü? (durumsuz: aynı girdiyle her zaman aynı sonuç)
function isStoryDay(day, days) {
  const mon = weekMonday(day);
  for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(mon.getDate() + i); if (days.includes(KEYS[d.getDay()])) return ymd(d) === day; }
  return false;
}
const DAILY = () => [
  [T('Bugünün Japoncası hazır 🌸', 'Today\'s Japanese is ready 🌸'), T('Kısa bir ders ya da 5 dakikalık tekrar yeter. Her gün biraz, haftada bir çok çalışmaktan iyidir.', 'A short lesson or 5 minutes of review is enough. A little every day beats a lot once a week.')],
  [T('Kitsu seni bekliyor 🦊', 'Kitsu is waiting 🦊'), T('Günün planı hazır. İlk görev yaklaşık 5 dakika.', 'Today\'s plan is ready. The first task takes about 5 minutes.')],
  [T('Çalışma saatin geldi ⏰', 'It\'s study time ⏰'), T('Her gün aynı saatte çalışmak alışkanlığı kolaylaştırır.', 'Studying at the same time every day makes the habit easier.')],
  [T('Bir kelime daha, bir adım daha', 'One more word, one more step'), T('Hatırlamaya çalışmak, tekrar okumaktan daha kalıcıdır. Kısa bir test dene.', 'Trying to recall sticks better than re-reading. Try a short quiz.')],
  [T('5 dakikan var mı?', 'Got 5 minutes?'), T('Küçük bir oturum bile bugünü sayar. Kaldığın yerden devam et.', 'Even a short session counts for today. Pick up where you left off.')]
];
// öncelik: ara verdiyse "geri dön" → tekrar birikmişse tekrar → sıradaki ders (iki günde bir) → dönen genel mesajlar
function dailyMsg(day, k, idle, nth) {
  const r = R(), due = r.rev ? dueOn(day) : 0, nx = nextLesson(), seed = +day.replace(/-/g, '') + k;
  const lesTxt = nx ? (nx.title ? `${nx.name}: ${nx.title}` : nx.name) : '';
  const ever = Object.keys(A.S.log || {}).some(studied);
  if (idle >= 3 && ever) {
    if ((nth || 0) % 2 === 1) return [T('Japoncan seni bekliyor 🌙', 'Your Japanese is waiting 🌙'), T('Birkaç gün ara verdin, sorun değil. Bugün tek bir kısa tekrar, unuttuklarını geri getirir.', 'You took a few days off, that is fine. One short review today brings back what slipped.')];
    return [T('Kaldığın yerden devam edelim mi? 🦊', 'Shall we pick up where you left off? 🦊'),
      nx ? T(`${lesTxt} seni bekliyor. Baştan başlamana gerek yok; 5 dakika yeter.`, `${lesTxt} is waiting. No need to start over; 5 minutes is enough.`)
        : T('Ara vermek normal. Kısa bir tekrarla geri dönmek, öğrendiklerini tazeler.', 'Breaks are normal. A short review brings back what you learned.'), nx && nx.go];
  }
  if (due >= REV_MIN) {
    const min = Math.max(2, Math.ceil(due * 8 / 60));
    return [T(`🔁 ${due} tekrar hazır`, `🔁 ${due} reviews ready`), T(`Bu kartları unutmak üzeresin; şimdi hatırlamak onları uzun süre kalıcı yapar. Yaklaşık ${min} dakika.`, `You are about to forget these cards; recalling them now makes them stick for much longer. About ${min} minutes.`), '#today'];
  }
  if (isStoryDay(day, r.days) && !storyEngaged()) { const sv = STORY(); return [...sv[Math.abs(isoWeek(day)) % sv.length], '#stories']; }
  if (nx && (k % 2 === 0 || !ever)) return [T('📖 Bugünün dersi hazır', '📖 Today\'s lesson is ready'), T(`${lesTxt}. Yaklaşık 8 dakika; sonunda kısa bir test var.`, `${lesTxt}. About 8 minutes, with a short quiz at the end.`), nx.go];
  const L = DAILY(); return L[(seed >> 1) % L.length];
}
/* Akşam bildirimi tektir. Başka modüller arkadaş seri uyarılarını buraya ekler, ayrı bildirim kurmaz:
   A.remindHooks.evening.push((day, k) => ({ n: 3, names: ['Ayşe 12', 'Can 5', 'Ece 4'] }) | null)
   day: 'YYYY-MM-DD', k: 0 bugün / 1 yarın. Veri değişince A.remindResync() çağrılır. */
A.remindHooks = A.remindHooks || { evening: [] };
function friendsAt(day, k) {
  let n = 0; const names = [];
  for (const f of A.remindHooks.evening || []) { try { const x = f(day, k); if (x && x.n > 0) { n += x.n; names.push(...(x.names || [])); } } catch (e) { } }
  return { n, names };
}
/* Arkadaş başarımı (21 Ara, emir): akşamın TEK seri bildirimi zaten tetiklenecekse (kendi serin ya da dostluk serin
   bitiyorsa), en fazla bir tanesi teşvik edici bir satır olarak eklenir. Ayrı bildirim açmaz, günlük tavanı (en fazla
   3, bkz. dosya başı) artırmaz: akşam uyarısı zaten göndermeyecekse başarım satırı da gönderilmez. */
function friendAch() {
  const out = [];
  for (const f of (A.remindHooks.achieve || [])) { try { out.push(...(f() || [])); } catch (e) { } }
  return out;
}
function achieveLine(ach) {
  if (!ach || !ach.length) return '';
  const a = ach[0], more = ach.length - 1;
  const who = more > 0 ? T(`${a.u} ve ${more} arkadaşın daha`, `${a.u} and ${more} more friends`) : a.u;
  return ' ' + T(`🎉 ${who} ${a.st} günlük seriye ulaştı, ona ayak uydurmaya ne dersin?`, `🎉 ${who} reached a ${a.st}-day streak — keep pace with them?`);
}
function streakMsg(n, fr, ach) {
  const more = fr.n - Math.min(fr.n, 2), who = fr.names.slice(0, 2).join(', ') + (more > 0 ? T(` ve ${more} kişi daha`, ` and ${more} more`) : '');
  const extra = achieveLine(ach);
  if (n >= STREAK_MIN && fr.n) return [T(`🔥 ${n} günlük serin ve ${fr.n} dostluk serin bitiyor`, `🔥 Your ${n}-day streak and ${fr.n} friend streaks are ending`), T(`${who}. Tek bir kısa tekrarla hepsini yenile.`, `${who}. Renew them all with one short review.`) + extra];
  if (fr.n) return [T(`🤝 ${fr.n} dostluk serin bitiyor`, `🤝 ${fr.n} friend streaks are ending`), T(`${who}. Bugün kısa bir tekrarla yenile.`, `${who}. Renew them with a short review today.`) + extra];
  return [T(`🔥 ${n} günlük serin bitiyor`, `🔥 Your ${n}-day streak is ending`), T('Bugün henüz çalışmadın. Gece yarısından önce kısa bir tekrarla seriyi yenile.', 'You have not studied today. Renew your streak with a short review before midnight.') + extra];
}
// ikinci hatırlatma: günlük saatten 4 saat sonra; en geç 19:30 ve akşam seri uyarısından en az 1 saat önce, yoksa gönderilmez
function nudgeTime(t, s) {
  const [h, m] = t.split(':').map(Number), x = h * 60 + m + 240;
  let lim = 19 * 60 + 30; if (s) { const [sh, sm] = s.split(':').map(Number); lim = Math.min(lim, sh * 60 + sm - 60); }
  return x > lim ? null : `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
}
const nudgeOk = idle => idle < 2;      // ikinci hatırlatma yalnız aktif kişiye (dün ya da bugün çalışmış)
function nudgeMsg(day) {
  const nx = nextLesson(), due = R().rev ? dueOn(day) : 0;
  if (due >= REV_MIN) return [T('Hâlâ vaktin var ⏳', 'Still time today ⏳'), T(`${due} tekrar seni bekliyor. 3–4 dakikalık kısa bir tur bugünü sayar.`, `${due} reviews are waiting. A short 3–4 minute round counts for today.`), '#today'];
  if (nx) return [T('Hâlâ vaktin var ⏳', 'Still time today ⏳'), T(`${nx.name} seni bekliyor. 5 dakika ayırırsan bugünü tamamlarsın.`, `${nx.name} is waiting. Five minutes completes today.`), nx.go];
  return [T('Hâlâ vaktin var ⏳', 'Still time today ⏳'), T('Bugün henüz çalışmadın. Kısa bir tekrar bile yeter.', 'You have not studied today. Even a short review is enough.'), '#today'];
}
// seri uyarısının saati: günlük saatten en az 2 saat sonra, 20:30–22:00 arası; günlük saat 20:00'den geçse seri uyarısı yok
function streakTime(t) {
  const [h, m] = t.split(':').map(Number), x = Math.max(20 * 60 + 30, h * 60 + m + 120);
  return x > 22 * 60 ? null : `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
}

/* ---------- plan: önümüzdeki günlerde hangi bildirim, ne zaman ---------- */
function plan(now) {
  const r = R(), out = []; if (!r.on) return out;
  const st = streak(), today = ymd(now), didToday = studied(today), idle0 = idleDays(now);
  for (let k = 0; k < HORIZON; k++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k), day = ymd(d);
    if (!r.days.includes(KEYS[d.getDay()])) continue;
    if (k === 0 && didToday) continue;                     // bugün çalıştı: bugüne bildirim yok
    // o güne kadar hiç çalışmazsa kaç gün ara vermiş olur (bugün çalıştıysa yarın 1. gün sayılır)
    const idle = didToday ? k - 1 : idle0 + k;
    const at = t => { const [h, m] = t.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m); };
    const a = at(r.time);
    const dailyGoes = sendOnIdle(Math.max(0, idle)), s = streakTime(r.time);
    // 1) günlük hatırlatma
    if (a > now && dailyGoes) { const [title, body, go] = dailyMsg(day, k, idle, out.filter(x => x.kind === 'daily').length); out.push({ id: ID0 + k * PER_DAY, at: a, title, body, kind: 'daily', day, go: go || '#today' }); }
    // 2) ikinci hatırlatma: günlük gittiyse, kişi aktifse ve o gün hâlâ çalışmadıysa (çalışınca plan yenilenir, iptal olur)
    const nt = dailyGoes && nudgeOk(Math.max(0, idle)) && nudgeTime(r.time, r.stk ? s : null);
    if (nt) { const b = at(nt); if (b > now) { const [title, body, go] = nudgeMsg(day); out.push({ id: ID0 + k * PER_DAY + 1, at: b, title, body, kind: 'nudge', day, go: go || '#today' }); } }
    // 3) akşam seri uyarısı (günün tek üçüncü bildirimi). Yalnız bugün (çalışmadıysa) ve yarın (bugün çalıştıysa seri sürecek) için; sonrası belirsiz
    if (r.stk && s && (k === 0 || (k === 1 && didToday))) {
      const own = st, fr = friendsAt(day, k);
      if (own >= STREAK_MIN || fr.n) { const b = at(s); if (b > now) { const [title, body] = streakMsg(own >= STREAK_MIN ? own : 0, fr, friendAch()); out.push({ id: ID0 + k * PER_DAY + 2, at: b, title, body, kind: 'streak', day, go: '#today' }); } }
    }
  }
  return out;
}
A.remindPlan = plan;

/* ---------- 21 Ara: uzun aradan (30/60/100 gün) dönüş daveti ----------
   Normal plan yalnız 7 gün ilerisini kurar ve 14+ gün sessizlikten sonra hiç bildirim göndermez (emir'in "bunaltma" kuralı).
   Bu, çok uzun süre açılmayan birine gerçekten ulaşılamaması demek: uzak-gelecek bildirimleri son açılışta, kişinin SON
   çalıştığı günden itibaren kurulur, böylece uygulama hiç açılmasa bile zamanı gelince kendiliğinden gelir.
   Eski seri geri verilmez (js/comeback.js dürüst, yeni bir "Dönüş Yolu" rozetiyle karşılar); mesaj suçlamaz, ne
   değiştiğini ve dönüşün ödülünü söyler (js/remind.js'in geneli gibi "geri dön" dili, utanç değil). */
const WB_ID = 9150, WB_DAYS = [30, 60, 100];
function winbackMsgs() {
  return [
    [T('Kon seni özledi 🦊', 'Kon misses you 🦊'), T('Yeni bölümler ve rozetler eklendi. Kaldığın yerden ya da sıfırdan; 5 dakika yeter.', 'New chapters and badges were added. Pick up where you left off, or start fresh — 5 minutes is enough.')],
    [T('Aradan uzun zaman geçti 🦊', "It's been a while 🦊"), T('Eski serini istemene gerek yok: dönünce 9 günde 7 gün çalışırsan yeni bir rozet ve ryo seni bekliyor.', "No need to win your old streak back: study 7 of the next 9 days after you return for a new badge and ryo.")],
    [T('Hâlâ buradayız 🦊', 'Still here 🦊'), T('İstediğin an, kaldığın yerden ya da sıfırdan devam edebilirsin.', 'Whenever you want, pick up where you left off or start over.')]
  ];
}
// kişinin son çalıştığı günü bul (idleDays ile aynı mantık, 120 güne kadar ve yalnız hatırlatıcı açıldıktan sonrası)
function lastStudyDate(now) {
  const since = R().since, lim = since ? Math.max(0, Math.round((now - new Date(since + 'T00:00:00')) / 864e5)) : 120;
  let d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < Math.min(120, lim); i++) { if (studied(ymd(d))) return d; d.setDate(d.getDate() - 1); }
  return null;
}
function winbackPlan(now) {
  const r = R(); if (!r.on) return [];
  const last = lastStudyDate(now); if (!last) return [];
  const msgs = winbackMsgs(), out = [];
  WB_DAYS.forEach((days, i) => {
    const at = new Date(last); at.setDate(at.getDate() + days); at.setHours(11, 0, 0, 0);
    if (at > now) { const [title, body] = msgs[i]; out.push({ id: WB_ID + i, at, title, body, kind: 'winback', go: '#today' }); }
  });
  return out;
}
A.remindWinbackPlan = winbackPlan;

/* ---------- Android: telefonun kendisi zamanlar ---------- */
let sig = '', busy = null, chan = false;
async function syncNative(force) {
  const P = LN(); if (!P) return;
  const list = plan(new Date()).concat(winbackPlan(new Date()));
  const s = JSON.stringify(list.map(n => [n.id, +n.at, n.title]));
  if (!force && s === sig) return;
  if (busy) { await busy; return syncNative(force); }
  busy = (async () => {
    try {
      const pend = await P.getPending().catch(() => ({ notifications: [] }));
      const old = (pend.notifications || []).filter(n => n.id >= ID0 && n.id <= ID1).map(n => ({ id: n.id }));
      if (old.length) await P.cancel({ notifications: old });
      if (list.length && await permission(false)) {
        if (!chan) { await P.createChannel({ id: 'study2', name: T('Çalışma hatırlatmaları', 'Study reminders'), description: T('Seçtiğin saatte günlük hatırlatma ve seri uyarısı', 'Daily reminder at your chosen time and streak alert'), importance: 3, visibility: 1, sound: 'rg_reminder.wav' }).catch(() => { }); if (P.deleteChannel) P.deleteChannel({ id: 'study' }).catch(() => { }); chan = true; }
        await P.schedule({ notifications: list.map(n => ({ id: n.id, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, channelId: 'study2', smallIcon: 'ic_stat_rg', iconColor: '#D23A2B', autoCancel: true, isExactNotification: false, extra: { rg: 1, go: n.go || '#today', kind: n.kind } })) });
      }
      sig = s;
    } catch (e) { console.warn('[remind]', e && (e.message || e)); sig = ''; }
    busy = null;
  })();
  return busy;
}
// bildirime dokununca Bugün sayfası açılır (uygulama kapalıyken dokunulduysa da olay saklanır, dinleyici bağlanınca gelir)
(function listen() {
  const P = LN(); if (!P || !P.addListener) return;
  try { P.addListener('localNotificationActionPerformed', a => { const x = a && a.notification && a.notification.extra; if (x && x.rg && x.go) { location.hash = x.go; if (A.metric) A.metric('notif'); } }); } catch (e) { }
})();

/* ---------- Web: sekme açıkken ---------- */
function show(title, body, tag, go) {
  go = go || '#today';
  if (A.sfx) A.sfx('remind');
  const opt = { body, icon: 'icon-192.png', badge: 'icon-192.png', tag, data: { go } };
  (navigator.serviceWorker && navigator.serviceWorker.ready ? navigator.serviceWorker.ready.then(g => g.showNotification(title, opt)) : Promise.reject())
    .catch(() => { try { const n = new Notification(title, opt); n.onclick = () => { window.focus(); location.hash = go; n.close(); if (A.metric) A.metric('notif'); }; } catch (e) { } });
}
function tickWeb() {
  if (mode() !== 'web' || Notification.permission !== 'granted') return;
  const r = R(); if (!r.on) return;
  const now = new Date(), day = ymd(now), t = hm(now);
  if (!r.days.includes(KEYS[now.getDay()]) || studied(day)) return;
  const idle = idleDays(now);
  if (t >= r.time && r.lastD !== day) { r.lastD = day; A.save(); if (sendOnIdle(idle)) { const [a, b, go] = dailyMsg(day, 0, idle); show(a, b, 'rg-remind', go); r.sentD = day; } return; }
  const s = streakTime(r.time), st = streak(), fr = friendsAt(day, 0);
  // ikinci hatırlatma (plan() ile aynı kural): günlük gittiyse, aktifse, saat geldiyse; seri saatine girdiysek atlanır
  const nt = nudgeTime(r.time, r.stk ? s : null);
  if (nt && t >= nt && (!s || t < s) && r.sentD === day && r.lastN !== day && nudgeOk(idle)) { r.lastN = day; A.save(); const [a, b, go] = nudgeMsg(day); show(a, b, 'rg-nudge', go); return; }
  if (r.stk && s && t >= s && r.lastS !== day && (st >= STREAK_MIN || fr.n)) { r.lastS = day; A.save(); const [a, b] = streakMsg(st >= STREAK_MIN ? st : 0, fr, friendAch()); show(a, b, 'rg-streak'); }
}

/* ---------- dışarıya açılanlar ---------- */
// ayarlar sayfası ve öneri kartı bunu çağırır: açarken izin ister; izin yoksa açmaz
A.remindSet = async (patch) => {
  const r = R(), turningOn = patch && patch.on && !r.on;
  if (turningOn) {
    const m = mode();
    if (m === 'app-old') { A.toast && A.toast(T('Bildirimler için uygulamayı Google Play\'den güncelle', 'Update the app from Google Play to get notifications')); return false; }
    if (m === 'none') { A.toast && A.toast(T('Bu tarayıcı bildirimleri desteklemiyor; takvime ekleyebilirsin', 'This browser does not support notifications; you can add it to your calendar')); return false; }
    if (!(await permission(true))) { A.toast && A.toast(T('Bildirim izni verilmedi. Telefonun ayarlarından Ronin Gakuen için bildirimlere izin verebilirsin.', 'Notification permission was not granted. You can allow it in your phone settings for Ronin Gakuen.')); return false; }
  }
  Object.assign(r, patch || {}); if (patch && patch.on != null) { r.ask = r.ask || (patch.on ? 'yes' : 'no'); delete r.notif; }
  if (turningOn) { r.since = ymd(new Date()); if (A.metric) A.metric('remind'); }
  if (r.on && turningOn) { r.lastD = studied(ymd(new Date())) ? ymd(new Date()) : r.lastD; }
  A.save(); await syncNative(true);
  return true;
};
A.remindMode = mode;
/* Alışkanlık saati: her gün ilk biten çalışmanın saati (dakika), son 14 gün, yalnız bu cihazda (A.S.settings.remind.hab).
   habitTime(): en az 4 gün veri varsa ortanca saatin 30 dk öncesi, 15 dakikaya yuvarlanmış, 07:00–21:30 arası; yoksa null. */
function noteHabit() {
  const r = R(), now = new Date(), day = ymd(now), h = r.hab = Array.isArray(r.hab) ? r.hab : [];
  if (h.some(x => x[0] === day)) return;
  h.push([day, now.getHours() * 60 + now.getMinutes()]); while (h.length > 14) h.shift();
}
function habitTime() {
  const h = (R().hab || []).map(x => x[1]).sort((a, b) => a - b); if (h.length < 4) return null;
  let m = h[Math.floor(h.length / 2)] - 30; m = Math.round(m / 15) * 15; m = Math.max(7 * 60, Math.min(21 * 60 + 30, m));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
A.remindHabit = habitTime;
window.addEventListener('rg-sess-end', e => { if (e.detail && !e.detail.aborted) { noteHabit(); } });
A.remindState = R;
A.remindTest = async () => {
  const P = LN();
  if (P) {
    if (!(await permission(true))) return false;
    if (!chan) { await P.createChannel({ id: 'study2', name: T('Çalışma hatırlatmaları', 'Study reminders'), description: T('Seçtiğin saatte günlük hatırlatma ve seri uyarısı', 'Daily reminder at your chosen time and streak alert'), importance: 3, visibility: 1, sound: 'rg_reminder.wav' }).catch(() => { }); chan = true; }
    await P.schedule({ notifications: [{ id: ID1, title: T('Ronin Gakuen hatırlatması', 'Ronin Gakuen reminder'), body: T('Bildirimler çalışıyor. Seçtiğin saatte böyle görünecek.', 'Notifications work. This is how they will look at your chosen time.'), schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true }, channelId: 'study2', smallIcon: 'ic_stat_rg', iconColor: '#D23A2B', isExactNotification: false, extra: { rg: 1, go: '#today' } }] }).catch(() => { });
    return true;
  }
  if (mode() === 'web' && await permission(true)) { show(T('Ronin Gakuen hatırlatması', 'Ronin Gakuen reminder'), T('Bildirimler çalışıyor. Bu sekme açıkken seçtiğin saatte böyle görünecek.', 'Notifications work. While this tab is open they will look like this at your chosen time.'), 'rg-test'); return true; }
  return false;
};
A.remindTick = tickWeb;
A.remindResync = () => syncNative(true);

// çalışma kaydedildikçe (A.save) Android'deki plan yenilenir: bugün çalıştıysan bugünün hatırlatması ve seri uyarısı iptal olur
const save0 = A.save; let sT = null;
A.save = function () { const o = save0.apply(this, arguments); if (LN() && A.S.settings.remind && A.S.settings.remind.on && !sT) sT = setTimeout(() => { sT = null; syncNative(); }, 4000); return o; };

setInterval(tickWeb, 60000); setTimeout(tickWeb, 5000);
// açılışta ve uygulamaya her dönüşte 7 günlük plan yenilenir
setTimeout(() => syncNative(true), 3000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNative(); });

/* ---------- öneri kartı (Bugün sayfası) ----------
   İlk açılışta sorulmaz. Kişi bir gün gerçekten çalıştıktan sonra (değeri gördükten sonra), Bugün sayfasında bir kez sorar.
   "Gerek yok" derse bir daha sormaz; ayarlardan her zaman açılabilir. */
function card(force) {
  const r = R();
  if (r.on || r.ask || mode() === 'none' || mode() === 'app-old') return;
  const h = A.rt ? A.rt((location.hash || '#bugun').slice(1) || 'bugun') : '';
  if (!/^(bugun|lv-n[1-4]-bugun)?$/.test(h)) return;
  // Teklif (ör. hedef seçimi) de ancak kişi en az bir kez çalıştıktan sonra kartı açar: ilk açılışta hiç sorulmaz
  const ever = Object.keys(A.S.log || {}).some(studied);
  if (!force && !studied(ymd(new Date())) && !(r.offer && ever)) return;
  const v = document.getElementById('view'); if (!v || v.querySelector('#rm-card')) return;
  // Bugün'de hedef kartının (seri burada) hemen altı; başka düzende sayfanın en üstü
  const after = v.querySelector('.hub-prog'), host = after ? after.parentNode : (v.querySelector('.pg') || v); if (!host.firstElementChild) return;
  const el = document.createElement('section');
  el.id = 'rm-card'; el.className = 'card rm-card';
  el.setAttribute('aria-labelledby', 'rm-card-h');
  el.innerHTML = `<div class="rm-ic" aria-hidden="true">⏰</div><div class="rm-tx"><h3 id="rm-card-h">${studied(ymd(new Date())) ? T('Yarın da hatırlatayım mı?', 'Want a reminder tomorrow?') : T('Her gün hatırlatayım mı?', 'Want a daily reminder?')}</h3>
    <p class="muted sm">${T('Her gün aynı saatte kısa bir çalışma, alışkanlığı kolaylaştırır. O gün zaten çalıştıysan bildirim gelmez.', 'A short session at the same time each day makes the habit easier. No notification if you already studied that day.')}${mode() === 'web' ? ' ' + T('Tarayıcıda bildirim yalnız bu sekme açıkken gelir; telefonda uygulama ya da Ayarlar → Bildirimler → Takvime ekle her zaman çalışır.', 'In the browser, reminders only arrive while this tab is open; the Android app or Settings → Notifications → Add to calendar always work.') : ''}</p>
    <div class="row"><label class="rm-t"><span>${T('Saat', 'Time')}</span><input type="time" id="rm-card-t" value="${r.since ? r.time : (habitTime() || r.time)}"></label>
    <button class="btn pri sm" id="rm-card-y">${T('Hatırlat', 'Remind me')}</button><button class="btn ghost sm" id="rm-card-n">${T('Gerek yok', 'No thanks')}</button></div></div>`;
  host.insertBefore(el, after ? after.nextSibling : host.children[1] || null);
  el.querySelector('#rm-card-y').onclick = async () => {
    const ok = await A.remindSet({ on: true, time: el.querySelector('#rm-card-t').value || r.time });
    if (ok) { el.innerHTML = `<p class="rm-done">✓ ${T(`Tamam. Seçtiğin günlerde ${R().time}'da hatırlatacağım. Ayarlar → Bildirimler'den değiştirebilirsin.`, `Done. I will remind you at ${R().time}. Change it in Settings → Notifications.`)}</p>`; setTimeout(() => el.remove(), 6000); }
  };
  el.querySelector('#rm-card-n').onclick = () => { r.ask = 'no'; A.save(); el.remove(); };
}
// Başka akış (ör. ilk açılıştaki hedef seçimi) "şimdi sor" diyebilir: kart Bugün'e gelince bir kez çıkar. time: önerilecek saat.
A.remindOffer = (time) => { const r = R(); if (r.on || r.ask) return; if (time && /^\d\d:\d\d$/.test(time)) r.time = time; r.offer = 1; A.save(); setTimeout(() => { try { card(); } catch (e) { } }, 300); };
const r0 = A.route;
if (r0) A.route = function () { const o = r0.apply(this, arguments); setTimeout(() => { try { card(); } catch (e) { } }, 250); return o; };
})();
