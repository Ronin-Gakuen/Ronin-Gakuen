/* Ronin Gakuen — çalışma hatırlatıcıları (isteğe bağlı bildirimler)
   İlke: isteyen açar, istemeyene hiç bildirim gelmez. Varsayılan KAPALI; açınca da günde en fazla 1 hatırlatma + (seri varsa) 1 akşam uyarısı.
   - Günlük hatırlatma: seçilen günlerde seçilen saatte. O gün zaten çalıştıysan gelmez.
     Tekrar zamanı gelen kart varsa (FSRS/aralıklı tekrar, js/fsrs.js) mesaj onu söyler: "12 tekrar hazır". Unutmak üzereyken hatırlamaya
     çalışmak (geri getirme alıştırması) en kalıcı öğrenmedir; mesaj bu yüzden tekrarı öne çıkarır, suçlamaz.
   - Seri uyarısı: seri 3 gün ve üstündeyse ve o gün çalışmadıysan, akşam bir kez.
   - Yorgunluk sınırı: bildirimler en fazla 7 gün ilerisi için kurulur ve uygulama her açıldığında yenilenir. Bir hafta açmazsan
     hatırlatıcılar kendiliğinden durur (bırakan kişiyi bildirim yağmuruna tutmayız).
   Nerede çalışır:
   - Android uygulaması: @capacitor/local-notifications ile telefonun kendisi zamanlar; uygulama kapalıyken ve internetsiz de gelir.
     Sunucu yok, veri dışarı gitmez. Eski uygulama sürümünde eklenti yoksa güncelleme önerilir.
   - Web: tarayıcı sekmesi açıkken bildirim (Notification API). Kapalıyken hatırlatma için takvim dosyası (js/ui.js downloadIcs).
   Ayarlar: A.S.settings.remind = { on, time:'HH:MM', days:['MO',..], rev, stk, ask:'no'|'yes', lastD, lastS }. Eski 'notif' anahtarı 'on' sayılır. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const KEYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const ID0 = 9100, ID1 = 9199;          // bu modülün yerel bildirim kimlik aralığı
const HORIZON = 7;                     // kaç gün ilerisi kurulur
const STREAK_MIN = 3;                  // seri uyarısı bu günden itibaren
const REV_MIN = 5;                     // "tekrar hazır" mesajı için en az kart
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

/* ---------- mesajlar ---------- */
// Kısa, suçlamayan, somut: ne kadar süreceğini ve neden işe yaradığını söyler.
const DAILY = () => [
  [T('Bugünün Japoncası hazır 🌸', 'Today\'s Japanese is ready 🌸'), T('Kısa bir ders ya da 5 dakikalık tekrar yeter. Her gün biraz, haftada bir çok çalışmaktan iyidir.', 'A short lesson or 5 minutes of review is enough. A little every day beats a lot once a week.')],
  [T('Kitsu seni bekliyor 🦊', 'Kitsu is waiting 🦊'), T('Günün planı hazır. İlk görev yaklaşık 5 dakika.', 'Today\'s plan is ready. The first task takes about 5 minutes.')],
  [T('Çalışma saatin geldi ⏰', 'It\'s study time ⏰'), T('Her gün aynı saatte çalışmak alışkanlığı kolaylaştırır.', 'Studying at the same time every day makes the habit easier.')],
  [T('Bir kelime daha, bir adım daha', 'One more word, one more step'), T('Hatırlamaya çalışmak, tekrar okumaktan daha kalıcıdır. Kısa bir test dene.', 'Trying to recall sticks better than re-reading. Try a short quiz.')],
  [T('5 dakikan var mı?', 'Got 5 minutes?'), T('Küçük bir oturum bile bugünü sayar. Kaldığın yerden devam et.', 'Even a short session counts for today. Pick up where you left off.')]
];
function dailyMsg(day, k) {
  const r = R(), due = r.rev ? dueOn(day) : 0;
  if (due >= REV_MIN) {
    const min = Math.max(2, Math.ceil(due * 8 / 60));
    return [T(`🔁 ${due} tekrar hazır`, `🔁 ${due} reviews ready`), T(`Bu kartları unutmak üzeresin; şimdi hatırlamak onları uzun süre kalıcı yapar. Yaklaşık ${min} dakika.`, `You are about to forget these cards; recalling them now makes them stick for much longer. About ${min} minutes.`)];
  }
  const L = DAILY(), seed = (+day.replace(/-/g, '') + k) % L.length; return L[seed];
}
const streakMsg = n => [T(`🔥 ${n} günlük serin bugün bitmesin`, `🔥 Keep your ${n}-day streak alive`), T('Bugün henüz çalışmadın. Tek bir kısa tekrar seriyi korur.', 'You have not studied today. One short review keeps your streak.')];
// seri uyarısının saati: günlük saatten en az 2 saat sonra, 20:30–22:00 arası; günlük saat 20:00'den geçse seri uyarısı yok
function streakTime(t) {
  const [h, m] = t.split(':').map(Number), x = Math.max(20 * 60 + 30, h * 60 + m + 120);
  return x > 22 * 60 ? null : `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
}

/* ---------- plan: önümüzdeki günlerde hangi bildirim, ne zaman ---------- */
function plan(now) {
  const r = R(), out = []; if (!r.on) return out;
  const st = streak(), today = ymd(now), didToday = studied(today);
  for (let k = 0; k < HORIZON; k++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k), day = ymd(d);
    if (!r.days.includes(KEYS[d.getDay()])) continue;
    if (k === 0 && didToday) continue;                     // bugün çalıştı: bugüne bildirim yok
    const at = t => { const [h, m] = t.split(':').map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m); };
    const a = at(r.time);
    if (a > now) { const [title, body] = dailyMsg(day, k); out.push({ id: ID0 + k * 2, at: a, title, body, kind: 'daily', day }); }
    // seri uyarısı yalnız bugün (çalışmadıysa) ve yarın (bugün çalıştıysa seri sürecek) için; sonrası belirsiz
    const s = streakTime(r.time);
    if (r.stk && s && (k === 0 ? st >= STREAK_MIN : k === 1 && didToday && st >= STREAK_MIN - 1)) {
      const b = at(s); if (b > now) { const [title, body] = streakMsg(k === 0 ? st : st + 1); out.push({ id: ID0 + k * 2 + 1, at: b, title, body, kind: 'streak', day }); }
    }
  }
  return out;
}
A.remindPlan = plan;

/* ---------- Android: telefonun kendisi zamanlar ---------- */
let sig = '', busy = null, chan = false;
async function syncNative(force) {
  const P = LN(); if (!P) return;
  const list = plan(new Date());
  const s = JSON.stringify(list.map(n => [n.id, +n.at, n.title]));
  if (!force && s === sig) return;
  if (busy) { await busy; return syncNative(force); }
  busy = (async () => {
    try {
      const pend = await P.getPending().catch(() => ({ notifications: [] }));
      const old = (pend.notifications || []).filter(n => n.id >= ID0 && n.id <= ID1).map(n => ({ id: n.id }));
      if (old.length) await P.cancel({ notifications: old });
      if (list.length && await permission(false)) {
        if (!chan) { await P.createChannel({ id: 'study', name: T('Çalışma hatırlatmaları', 'Study reminders'), description: T('Seçtiğin saatte günlük hatırlatma ve seri uyarısı', 'Daily reminder at your chosen time and streak alert'), importance: 3, visibility: 1 }).catch(() => { }); chan = true; }
        await P.schedule({ notifications: list.map(n => ({ id: n.id, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, channelId: 'study', smallIcon: 'ic_stat_rg', iconColor: '#D23A2B', autoCancel: true, isExactNotification: false, extra: { rg: 1, go: '#today', kind: n.kind } })) });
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
  try { P.addListener('localNotificationActionPerformed', a => { const x = a && a.notification && a.notification.extra; if (x && x.rg && x.go) location.hash = x.go; }); } catch (e) { }
})();

/* ---------- Web: sekme açıkken ---------- */
function show(title, body, tag) {
  const opt = { body, icon: 'icon-192.png', badge: 'icon-192.png', tag, data: { go: '#today' } };
  (navigator.serviceWorker && navigator.serviceWorker.ready ? navigator.serviceWorker.ready.then(g => g.showNotification(title, opt)) : Promise.reject())
    .catch(() => { try { const n = new Notification(title, opt); n.onclick = () => { window.focus(); location.hash = '#today'; n.close(); }; } catch (e) { } });
}
function tickWeb() {
  if (mode() !== 'web' || Notification.permission !== 'granted') return;
  const r = R(); if (!r.on) return;
  const now = new Date(), day = ymd(now), t = hm(now);
  if (!r.days.includes(KEYS[now.getDay()]) || studied(day)) return;
  if (t >= r.time && r.lastD !== day) { r.lastD = day; A.save(); const [a, b] = dailyMsg(day, 0); show(a, b, 'rg-remind'); return; }
  const s = streakTime(r.time), st = streak();
  if (r.stk && s && t >= s && r.lastS !== day && st >= STREAK_MIN) { r.lastS = day; A.save(); const [a, b] = streakMsg(st); show(a, b, 'rg-streak'); }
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
  if (r.on && turningOn) { r.lastD = studied(ymd(new Date())) ? ymd(new Date()) : r.lastD; }
  A.save(); await syncNative(true);
  return true;
};
A.remindMode = mode;
A.remindState = R;
A.remindTest = async () => {
  const P = LN();
  if (P) { if (!(await permission(true))) return false; await P.schedule({ notifications: [{ id: ID1, title: T('Ronin Gakuen hatırlatması', 'Ronin Gakuen reminder'), body: T('Bildirimler çalışıyor. Seçtiğin saatte böyle görünecek.', 'Notifications work. This is how they will look at your chosen time.'), schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true }, channelId: 'study', smallIcon: 'ic_stat_rg', iconColor: '#D23A2B', isExactNotification: false, extra: { rg: 1, go: '#today' } }] }).catch(() => { }); return true; }
  if (mode() === 'web' && await permission(true)) { show(T('Ronin Gakuen hatırlatması', 'Ronin Gakuen reminder'), T('Bildirimler çalışıyor. Bu sekme açıkken seçtiğin saatte böyle görünecek.', 'Notifications work. While this tab is open they will look like this at your chosen time.'), 'rg-test'); return true; }
  return false;
};
A.remindTick = tickWeb;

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
function card() {
  const r = R();
  if (r.on || r.ask || mode() === 'none' || mode() === 'app-old') return;
  const h = A.rt ? A.rt((location.hash || '#bugun').slice(1) || 'bugun') : '';
  if (!/^(bugun|lv-n[1-4]-bugun)?$/.test(h)) return;
  if (!studied(ymd(new Date()))) return;
  const v = document.getElementById('view'); if (!v || v.querySelector('#rm-card')) return;
  // Bugün'de hedef kartının (seri burada) hemen altı; başka düzende sayfanın en üstü
  const after = v.querySelector('.hub-prog'), host = after ? after.parentNode : (v.querySelector('.pg') || v); if (!host.firstElementChild) return;
  const el = document.createElement('section');
  el.id = 'rm-card'; el.className = 'card rm-card';
  el.setAttribute('aria-labelledby', 'rm-card-h');
  el.innerHTML = `<div class="rm-ic" aria-hidden="true">⏰</div><div class="rm-tx"><h3 id="rm-card-h">${T('Yarın da hatırlatayım mı?', 'Want a reminder tomorrow?')}</h3>
    <p class="muted sm">${T('Her gün aynı saatte kısa bir çalışma, alışkanlığı kolaylaştırır. O gün zaten çalıştıysan bildirim gelmez.', 'A short session at the same time each day makes the habit easier. No notification if you already studied that day.')}</p>
    <div class="row"><label class="rm-t"><span>${T('Saat', 'Time')}</span><input type="time" id="rm-card-t" value="${r.time}"></label>
    <button class="btn pri sm" id="rm-card-y">${T('Hatırlat', 'Remind me')}</button><button class="btn ghost sm" id="rm-card-n">${T('Gerek yok', 'No thanks')}</button></div></div>`;
  host.insertBefore(el, after ? after.nextSibling : host.children[1] || null);
  el.querySelector('#rm-card-y').onclick = async () => {
    const ok = await A.remindSet({ on: true, time: el.querySelector('#rm-card-t').value || r.time });
    if (ok) { el.innerHTML = `<p class="rm-done">✓ ${T(`Tamam. Seçtiğin günlerde ${R().time}'da hatırlatacağım. Ayarlar → Bildirimler'den değiştirebilirsin.`, `Done. I will remind you at ${R().time}. Change it in Settings → Notifications.`)}</p>`; setTimeout(() => el.remove(), 6000); }
  };
  el.querySelector('#rm-card-n').onclick = () => { r.ask = 'no'; A.save(); el.remove(); };
}
const r0 = A.route;
if (r0) A.route = function () { const o = r0.apply(this, arguments); setTimeout(() => { try { card(); } catch (e) { } }, 250); return o; };
})();
