/* Ronin Gakuen — öğrenme olayları, ryo defteri ve JLPT liglerine göre sıralama ekranı (#leaderboard).

   XP artık arayüzde gösterilmez. Sıralama puanı yalnız sıralama ekranında görünür ve SUNUCUDA hesaplanır
   (worker/league.js, tablo worker/economy.js). Tarayıcı yalnız "şu öğrenme olayı oldu" der; olaylar kayıtlı
   ilerlemeden türetilir, böylece aynı olay iki kez sayılmaz (misafirden hesaba geçişte de).

   Ryo:
   - Geçişte (ilk açılış) eski bakiye (⌊XP/10⌋ − harcanan) aynen korunur: S.rw.base. Kimsenin bakiyesi değişmez.
   - Sonrası yalnız anlamlı ilk tamamlamalar, günlük hedef, seri kilometre taşları ve başarımlardan, günlük üst sınırla gelir.
   - Hesaplı kullanıcıda bakiyenin doğrusu sunucudadır (S.rw.srv); misafirde bu cihazdaki defter kullanılır.

   Sıralama: hesap gerekir (öğrenmek için gerekmez). Katılım isteğe bağlı, ülke isteğe bağlı ve kullanıcı seçer
   (IP, GPS, saat dilimi kullanılmaz). Lig = yeterliliği kazanılmamış ilk seviye; seviye seçicisi ligi değiştirmez. */
(function () {
'use strict';
const A = window.APP, V = A.V, E = window.RG_ECON;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const S = () => A.S;
const today = () => A.today();
const yday = () => A.addDays(today(), -1);

/* ---------- tekrar sayacı: zamanında, doğru hatırlanıp kutusu yükselen tekrarlar (S.log[gün].rv) ---------- */
const g0 = A.grade;
A.grade = function (id, ok) {
  const it = S().items[id], pb = it ? (it.b || 0) : 0, pd = it && it.due;
  g0.apply(this, arguments);
  const n = S().items[id];
  if (ok && pb >= 1 && pd && pd <= today() && n && (n.b || 0) > pb) { const L = A.dayLog(); L.rv = (L.rv || 0) + 1; }
};

/* ---------- olaylar: kayıtlı ilerlemeden türetilir (kimlik başına tek ödül) ---------- */
A.rwEvents = function () {
  const s = S(), out = [], add = (id, n) => out.push(n ? { id, n } : { id });
  const days = [today(), yday()];
  const lv = L => (s.lv && s.lv[L]) || {};
  const N5 = lv('N5');
  for (const [id, x] of Object.entries(N5.les || {})) if (x && x.pass) add(`les:N5:${id}`);
  for (const [w, x] of Object.entries(N5.wk || {})) if (x && x.pass) add(`wk:N5:${w}`);
  for (const [id, x] of Object.entries(N5.rd || {})) if (x && x.done) add(`rd:N5:${id}`);
  for (const [id, x] of Object.entries(N5.ls || {})) if (x && x.pass) add(`ls:N5:${id}`);
  if ((N5.mock || []).some(m => m.appPass)) add('mockp:N5');
  for (const d of days) if ((N5.mock || []).some(m => m.date === d)) add(`mock:N5:${d}`);
  for (const L of LEVELS.slice(1)) {
    const v = lv(L);
    for (const [id, x] of Object.entries(v.les || {})) if (x && x.p >= 80) add(`les:${L}:${id}`);
    for (const [w, x] of Object.entries(v.wk || {})) if (x && x.pass) add(`wk:${L}:${w}`);
    for (const [id, x] of Object.entries(v.rd || {})) if (x && x.p >= 80) add(`rd:${L}:${id}`);
    for (const [id, x] of Object.entries(v.ls || {})) if (x && x.p >= 80) add(`ls:${L}:${id}`);
    if ((v.mock || []).some(m => (m.pct || 0) >= 60)) add(`mockp:${L}`);
    for (const d of days) if ((v.mock || []).some(m => m.d === d)) add(`mock:${L}:${d}`);
  }
  for (const [id, x] of Object.entries(s.rx || {})) if (x && x.p >= 80) add(`rd:X:${id}`);
  for (const L of Object.keys(s.lvp || {})) add(`lvp:${L}`);
  const goal = (s.settings.minutes || 30) * 60;
  for (const d of days) {
    const g = s.log[d];
    if (g && (g.s || 0) >= goal && (g.r || 0) >= 10) add(`goal:${d}`);
    if (g && g.rv) add(`rev:${d}`, g.rv);
  }
  const ld = {}; for (const it of Object.values(s.items || {})) if (it && it.ld && days.includes(it.ld)) ld[it.ld] = (ld[it.ld] || 0) + 1;
  for (const [d, n] of Object.entries(ld)) add(`lrn:${d}`, n);
  const st = A.streak ? A.streak() : 0;
  for (const k of [7, 30, 100, 365]) if (st >= k) add(`stk:${k}`);
  for (const k of Object.keys(s.bdg || {})) if (/^[A-Za-z0-9]{1,16}$/.test(k)) add(`bdg:${k}`);
  return out;
};
const kindOf = id => id.split(':')[0];
const ryoOf = id => { const r = E.kinds[kindOf(id)].ryo; return typeof r === 'object' ? (r[id.split(':')[1]] || 0) : r; };

/* ---------- ryo defteri (yerel) ---------- */
const oldBalance = () => { try { return Math.max(0, Math.floor(A.xp().xp / 10) - ((S().ryo && S().ryo.sp) || 0)); } catch (e) { return 0; } };
// ISO hafta anahtarı (yerel gün için; sunucu UTC kullanır — küçük fark yalnız misafir defterini etkiler)
const isoWeekL = d => { const t = new Date(d + 'T12:00:00Z'), day = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - day + 3); const y = t.getUTCFullYear(), f = new Date(Date.UTC(y, 0, 4)); return y + '_W' + String(1 + Math.round(((t - f) / 864e5 - 3 + ((f.getUTCDay() + 6) % 7)) / 7)).padStart(2, '0'); };
function ledger() {
  const s = S();
  if (!s.rw || s.rw.v !== 1) {
    // geçiş: eski bakiye korunur; şu ana kadarki olaylar "ödenmiş" sayılır (eski bakiyenin içinde)
    const ev = {}; for (const e of A.rwEvents()) ev[e.id] = e.n || 1;
    s.rw = { v: 1, base: oldBalance(), earned: 0, sp: 0, ev, dk: today(), dr: 0, ack: {}, at: today() };
    A.save();
  }
  return s.rw;
}
A.rwTick = function () {
  const rw = ledger(); let got = 0, changed = false;
  if (rw.dk !== today()) { rw.dk = today(); rw.dr = 0; }
  const wk = isoWeekL(today()); if (rw.wk !== wk) { rw.wk = wk; rw.wr = 0; }
  rw.h = rw.h || [];
  for (const e of A.rwEvents()) {
    const K = E.kinds[kindOf(e.id)], prev = rw.ev[e.id] || 0, n = e.n || 1;
    if (prev >= n) continue;
    rw.ev[e.id] = n; changed = true;
    if (K.scope === 'count') continue;
    let r = ryoOf(e.id);
    if (!K.nocap) { r = Math.max(0, Math.min(r, E.dayRyo - rw.dr, E.weekRyo - (rw.wr || 0))); rw.dr += r; rw.wr = (rw.wr || 0) + r; }
    rw.earned += r; got += r;
    if (r > 0) rw.h.unshift({ d: today(), id: e.id, r });
  }
  if (rw.h.length > 60) rw.h.length = 60;
  // tarihli olay kayıtları bir hafta sonra silinir (kayıt büyümesin)
  const old = A.addDays(today(), -7);
  for (const id of Object.keys(rw.ev)) { const m = id.match(/(\d{4}-\d{2}-\d{2})$/); if (m && m[1] < old) { delete rw.ev[id]; delete rw.ack[id]; changed = true; } }
  if (changed) A.save();
  return got;
};
const signedIn = () => !!(A.account && A.account.user);
A.RYO_FREEZE = E.freezeCost;
A.ryoEarned = () => { const rw = ledger(); return rw.base + rw.earned; };
A.ryo = () => {
  const rw = ledger();
  if (signedIn() && rw.srv && rw.srv.uid === A.account.user.uid) return Math.max(0, rw.srv.ryo);
  return Math.max(0, rw.base + rw.earned - rw.sp);
};
A.ryoSpend = n => {
  if (!(n > 0) || A.ryo() < n) return false;
  const rw = ledger(); rw.sp += n; rw.h = rw.h || []; rw.h.unshift({ d: today(), id: 'spend', r: -n }); if (rw.h.length > 60) rw.h.length = 60;
  if (rw.srv && signedIn()) rw.srv.ryo -= n; // sunucuya seri koruması günüyle bildirilir (aşağıda)
  A.save(); return true;
};
const f0 = A.streakFreeze;
A.streakFreeze = function (day, how) {
  f0.apply(this, arguments);
  if (how === 'ry' && signedIn()) api('POST', '/api/lg/spend', { id: 'frz:' + day }).then(r => { if (r && r.me) setSrv(r.me); }).catch(() => { });
};

/* ---------- sunucu ---------- */
let busy = false, lastSync = 0;
async function api(method, path, body) {
  const u = A.account && A.account.user; if (!u) throw Object.assign(new Error('auth'), { code: 'auth' });
  const tok = await u.getIdToken();
  const r = await fetch(path, { method, headers: { Authorization: 'Bearer ' + tok, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (e) { }
  if (!r.ok) throw Object.assign(new Error((j && j.error) || 'http'), { code: (j && j.error) || 'http', status: r.status });
  return j;
}
function setSrv(me) {
  const rw = ledger(); rw.srv = { uid: A.account.user.uid, ryo: me.ryo, L: me.L, on: me.on, c: me.c, at: Date.now() };
  A.lgMe = me; A.save();
}
A.lgSync = async function (force) {
  if (!signedIn() || busy || !navigator.onLine) return null;
  if (Date.now() - lastSync < (force ? 12000 : 60000)) return null; // sunucu iki eşitleme arasında en az 10 sn ister
  A.rwTick();
  const rw = ledger(), uid = A.account.user.uid;
  if (rw.ackUid !== uid) { rw.ack = {}; rw.ackUid = uid; } // başka hesap: sunucu kendi kayıtlarına göre tekilleştirir
  const evs = A.rwEvents().filter(e => (rw.ack[e.id] || 0) < (e.n || 1)).slice(0, 400);
  if (!evs.length && !force && rw.srv && rw.srv.uid === uid) return null;
  busy = true; lastSync = Date.now();
  try {
    const u = A.unvan ? A.unvan() : { idx: 0 };
    const body = { events: evs, ti: u.idx, av: (A.pubAvId && A.pubAvId()) || '' };
    if (!rw.srv || rw.srv.uid !== uid) body.open = Math.max(0, rw.base + rw.earned - rw.sp);
    // Davet: bu cihazda bekleyen bir davet kodu varsa gönderilir (worker yalnız hesap henüz puansızken kabul eder).
    let inv = null; if (evs.length) { try { inv = localStorage.getItem('rg-inv') || null; } catch (e) { } if (inv) body.inv = inv; }
    const r = await api('POST', '/api/lg/sync', body);
    for (const e of evs) if (!r.rejected.includes(e.id)) rw.ack[e.id] = e.n || 1;
    setSrv(r.me);
    if (inv) { try { localStorage.removeItem('rg-inv'); } catch (e) { } }
    if (r.moved && A.toast) A.toast(T(`🎌 Yeni lig: ${r.moved}`, `🎌 New league: ${r.moved}`));
    return r;
  } catch (e) { return null; } finally { busy = false; }
};
// Oturum bitince, sayfa değişince ve arka plana geçince (en sık dakikada bir) eşitle
window.addEventListener('hashchange', () => setTimeout(() => { if (!A.sess) { A.rwTick(); A.lgSync(); } }, 800));
document.addEventListener('visibilitychange', () => { if (document.hidden) A.lgSync(); });
setInterval(() => { if (!A.sess) A.lgSync(); }, 5 * 60000);
setTimeout(() => { try { A.rwTick(); } catch (e) { } A.lgSync(true); }, 4000);
A.league = { wipe: () => api('POST', '/api/lg/wipe').then(() => { const rw = ledger(); delete rw.srv; rw.ack = {}; A.save(); }), sync: A.lgSync };
// Davet ettiği, gerçekten çalışmaya başlamış arkadaş sayısı (sunucuda tutulur; js/avatars.js 'tori' çerçevesi).
A.inviteCount = () => (A.lgMe && A.lgMe.invN) || 0;

/* ---------- ülke listesi (ISO 3166-1; adlar tarayıcının diliyle) ---------- */
const CC = 'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW'.split(' ');
let dn = null;
const cname = c => { try { dn = dn || new Intl.DisplayNames([T('tr', 'en')], { type: 'region' }); return dn.of(c) || c; } catch (e) { return c; } };
const countryOptions = sel => `<option value="">${T('— Seçilmedi —', '— Not set —')}</option>` + CC.map(c => [c, cname(c)]).sort((a, b) => a[1].localeCompare(b[1], T('tr', 'en'))).map(([c, n]) => `<option value="${c}" ${c === sel ? 'selected' : ''}>${esc(n)}</option>`).join('');

/* ---------- sıralama ekranı ---------- */
// p: xpw (bu haftanın XP'si) · xp (toplam XP); ekranda "puan" ve rütbe gösterilir, "XP" yazmaz (15 Ara, kullanıcı isteği) — eski, herkese açık XP tablosu (pub; "sıralamada gizle" seçenler görünmez)
//    week · all — lig tablosu (yalnız "Sıralamaya katıl" diyenler). Varsayılan XP: sayfa boş açılmasın.
const st = { p: 'xpw', s: 'global' };
const isXp = () => st.p === 'xp' || st.p === 'xpw';
const titleOf = i => (A.titleTag ? A.titleTag(i, true) : '');
const avOf = (av, u) => (A.pubAvHtml && A.pubAvHtml(av, '')) || `<span class="av">${esc(((u || '?')[0] || '?').toUpperCase())}</span>`;
const num = n => (+n || 0).toLocaleString(T('tr-TR', 'en-GB'));
const resetText = t => new Date(t).toLocaleString(T('tr-TR', 'en-GB'), { weekday: 'long', hour: '2-digit', minute: '2-digit' });
function shell(inner) {
  return `<div class="crumbs"><a href="#social">${T('Arkadaşlar', 'Friends')}</a></div><h2>${T('Sıralama', 'Leaderboard')}</h2>${inner}`;
}
function joinCard(me) {
  return `<div class="card lg-join"><h3>${T('Sıralamaya katıl', 'Join the leaderboard')}</h3>
   <p class="sm">${T('Katılırsan diğer kullanıcılar yalnız şunları görür: kullanıcı adın, avatarın, unvanın, ligin, sıralama puanın ve sıran. E-postan, gerçek adın, konumun ve çalışma ayrıntıların görünmez.', 'If you join, others only see your username, avatar, title, league, leaderboard points and rank. Your email, real name, location and study details are never shown.')}</p>
   <p class="sm muted">${T('Katılmak isteğe bağlıdır; puanların katılmasan da sayılır ve istediğin an çıkabilirsin.', 'Joining is optional; your points count even if you don\'t join, and you can leave any time.')}</p>
   <button class="btn pri" id="lg-on">${T('Sıralamada görün', 'Show me on the leaderboard')}</button></div>`;
}
function prefsCard(me) {
  return `<details class="card lg-prefs"><summary><b>${T('Sıralama tercihleri', 'Leaderboard preferences')}</b></summary>
   <label class="row sm"><input type="checkbox" id="lg-vis" ${me.on ? 'checked' : ''}> ${T('Sıralamada görün', 'Show me on the leaderboard')}</label>
   <p class="sm muted">${T('Sıralama verilerin hesabını silince silinir; haftalık tablolar 8 hafta saklanır.', 'Your leaderboard data is deleted when you delete your account; weekly boards are kept 8 weeks.')}</p></details>`;
}
function boardHtml(b) {
  const me = b.me;
  const tabs = `<div class="lg-tabs"><div class="soc-tabs" role="tablist" aria-label="${T('Genel sıralama', 'Overall ranking')}">
     <a role="tab" href="#leaderboard" data-p="xpw" class="${st.p === 'xpw' ? 'on' : ''}" aria-selected="${st.p === 'xpw'}">${T('Bu hafta', 'This week')}</a>
     <a role="tab" href="#leaderboard" data-p="xp" class="${st.p === 'xp' ? 'on' : ''}" aria-selected="${st.p === 'xp'}">${T('Tüm zamanlar', 'All time')}</a></div>
     </div>`; // 15 Ara: ülke tablosu kaldırıldı (kullanıcı isteği); lig tablosu yalnız global

  const head = `<div class="card lg-head"><div class="row between"><b>🎌 ${esc(me.L)} ${T('ligi', 'league')}</b><span class="sm muted">${T('Bu hafta', 'This week')}: <b>${num(me.week)}</b> · ${T('bu ligde', 'in league')}: <b>${num(me.all)}</b> ${T('puan', 'pts')}</span></div>
     <p class="sm muted">${T(`Her JLPT seviyesinin ligi ayrıdır. Ligin seviye yeterliliğine göre belirlenir (seviye seçicisi değiştirmez); ${me.L} yeterliliğini kazanıp bu ligde ${me.minPts} puana ulaşınca bir üst lige geçersin. Önceki liglerdeki puanların silinmez.`, `Each JLPT level has its own league, set by your level proficiency (not the level picker). Earn ${me.L} proficiency and ${me.minPts} points here to move up. Earlier league points are kept.`)}
     ${st.p === 'week' ? `<br>${T('Haftalık tablo sıfırlanır', 'Weekly board resets')}: <b>${esc(resetText(b.resetAt))}</b> (${T('senin saatinle', 'your time')})` : ''}</p></div>`;
  let list;
  if (isXp()) {
    const wk = st.p === 'xpw', key = wk && A.social ? 'wx_' + A.social.weekKey() : 'xp', uid = A.account.user.uid;
    const rows = (b.xp || []).filter(r => (+r[key] || 0) > 0 || !wk);
    list = rows.length ? `<p class="sm muted">${T('Genel sıralama: hesabı olan herkes, çalışma puanına göre ("sıralamada gizle" seçenler hariç). ', 'Overall ranking: everyone with an account, by study points (except those who chose to hide).')}</p>
      <div class="card lg-card"><ol class="lb">${rows.map((r, i) => `<li class="${r.id === uid ? 'me' : ''}"><span class="lbn">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><div class="row between soc-row"><a class="row nowrap soc-u" href="#u-${esc(r.u)}">${avOf(r.av, r.u)}<span><b>${esc(r.u)}</b>${r.id === uid ? ` <span class="pill sm">${T('sen', 'you')}</span>` : ''}<small class="lbmeta">${Number.isInteger(r.ti) ? titleOf(r.ti) : ''} 🔥 ${+r.st || 0}</small></span></a><b class="lbx">${num(r[key])} ${T('puan', 'pts')}</b></div></li>`).join('')}</ol></div>`
      : `<div class="card"><p class="muted">${T('Bu hafta henüz kimse puan kazanmadı.', 'Nobody has earned points this week yet.')}</p></div>`;
  } else if (b.needCountry) list = `<div class="card"><p>${T('Ülke tablosu için önce ülkeni seç (aşağıda, isteğe bağlı).', 'Choose your country first (below, optional).')}</p></div>`;
  else if (!b.top.length) list = `<div class="card"><p class="muted">${T('Bu tabloda henüz kimse yok. İlk sen ol!', 'Nobody here yet. Be the first!')}</p></div>`;
  else {
    const mineTop = b.top.find(r => r.me), mine = mineTop || b.mine;
    const meCard = me.on ? `<div class="card lg-you"><div class="row between"><span>${T('Senin sıran', 'Your rank')}: <b class="lg-you-r">${mine ? mine.r : '—'}</b>${mine ? ` · ${num(mine.s)} ${T('puan', 'pts')}` : ` · ${T('bu tabloda henüz puanın yok', 'no points on this board yet')}`}</span>${mineTop ? `<button type="button" class="btn sm" id="lg-jump">${T('Listede göster', 'Show in list')}</button>` : ''}</div></div>` : '';
    list = meCard + `<div class="card lg-card"><ol class="lb">${b.top.map(r => `<li class="${r.me ? 'me' : ''}" ${r.me ? 'id="lg-me"' : ''}><span class="lbn">${r.r <= 3 ? ['🥇', '🥈', '🥉'][r.r - 1] : r.r}</span><div class="row between soc-row"><a class="row nowrap soc-u" href="#u-${esc(r.u)}">${avOf(r.av, r.u)}<span><b>${esc(r.u)}</b>${r.me ? ` <span class="pill sm">${T('sen', 'you')}</span>` : ''}<small class="lbmeta">${titleOf(r.ti)} <span class="lvchip">${esc(me.L)}</span></small></span></a><b class="lbx">${num(r.s)} ${T('puan', 'pts')}</b></div></li>`).join('')}</ol></div>`
      + (b.mine && !mineTop ? `<div class="card lg-mine"><span class="lbn">${b.mine.r}</span> <b>${T('Sen', 'You')}</b> · ${num(b.mine.s)} ${T('puan', 'pts')} <span class="muted sm">${T('(ilk 50 dışında)', '(outside the top 50)')}</span></div>` : '')
      + (b.mine ? `<p class="muted sm" style="margin:6px 2px 0">${T('Tabloda senin önündekiler ve sen görünürsün. Yükseldikçe daha azı kalır.', 'You see the people ahead of you and yourself. The higher you climb, the fewer remain.')}</p>` : '');
  }
  const how = `<details class="card sm"><summary>${T('Puan nasıl kazanılır?', 'How are points earned?')}</summary><ul class="sm">
    <li>${T('Yeni bir dersi ilk kez başarıyla bitirmek', 'Finishing a new lesson for the first time')}: ${E.kinds.les.pts}</li>
    <li>${T('Haftalık sınavı ilk kez geçmek', 'Passing a weekly test for the first time')}: ${E.kinds.wk.pts}</li>
    <li>${T('Okuma ya da dinlemeyi ilk kez geçmek', 'Passing a reading or listening for the first time')}: ${E.kinds.rd.pts}</li>
    <li>${T('Zamanı gelen tekrarı doğru hatırlamak', 'Recalling a due review correctly')}: ${E.kinds.rev.pts} (${T('günde en fazla', 'max per day')} ${E.kinds.rev.max})</li>
    <li>${T('Bir kelime/kanjiyi kalıcılaştırmak', 'Mastering a word/kanji')}: ${E.kinds.lrn.pts} (${T('günde en fazla', 'max per day')} ${E.kinds.lrn.max})</li>
    <li>${T('Günlük hedefi tamamlamak', 'Completing your daily goal')}: ${E.kinds.goal.pts} · ${T('deneme sınavı bitirmek', 'finishing a mock exam')}: ${E.kinds.mock.pts} ${T('(günde bir)', '(once a day)')}</li>
    <li>${T('Seviye yeterliliği', 'Level proficiency')}: ${E.kinds.lvp.pts}</li></ul>
    <p class="sm muted">${T(`Puan tavanı yok: ne kadar çok yeni şey öğrenirsen o kadar puan kazanırsın. Ama aynı ders ya da sınav ikinci kez puan vermez, bir kartın tekrarı günde bir kez sayılır. Puanı sunucu hesaplar. Ryo ayrıdır ve günde en fazla ${E.dayRyo}, haftada en fazla ${E.weekRyo} kazanılır (seviye ve seri ödülleri hariç).`, `No points ceiling: the more new things you learn, the more you earn. A lesson or test never pays twice and a card's review counts once a day. Points are calculated on the server. Ryo is separate: max ${E.dayRyo} a day and ${E.weekRyo} a week (level and streak rewards excluded).`)}</p></details>`;
  // 15 Ara (kullanıcı isteği): lig sekmeleri, lig tercihleri ve lig puanı açıklaması sayfadan kaldırıldı; yalnız genel sıralama
  // (bu hafta / tüm zamanlar) gösterilir. Lig sunucusu ryo için çalışmaya devam eder.
  // 16 Ara: genel (XP) sıralamada "sıralamada gizle" seçeneği. Eskiden bu görünümde hiç tercih yoktu: açıklama metni
  // "gizle seçenler hariç" dese de seçeneğe ulaşılamıyordu (eski #lb-hide kutusu yalnız artık açılmayan eski görünümdeydi).
  const hideCard = isXp() ? `<details class="card lg-prefs"><summary><b>${T('Gizlilik', 'Privacy')}</b></summary>
   <label class="row sm"><input type="checkbox" id="lb-hide" ${A.S.settings && A.S.settings.lbHide ? 'checked' : ''}> ${T('Sıralamada beni gizle', 'Hide me on the leaderboard')}</label>
   <p class="sm muted">${T('Açıksa adın ve puanın genel sıralamada başkalarına gösterilmez. Arkadaş listeleri ve dostluk serisi etkilenmez.', 'When on, your name and points are not shown to others on the overall leaderboard. Friend lists and friendship streaks are not affected.')}</p></details>` : '';
  return shell(`${isXp() ? '' : head}${me.on || isXp() ? '' : joinCard(me)}${tabs}<div id="lg-list">${list}</div>${isXp() ? hideCard : prefsCard(me) + how}`);
}
async function render() {
  const view = $('#view');
  if (!signedIn()) {
    view.innerHTML = shell(`<div class="card"><p>${T('Sıralama için bir hesap gerekir; öğrenmek için gerekmez. Misafir olarak çalışmaya devam edebilirsin, ilerlemen bu cihazda saklanır ve hesap açınca kaybolmadan aktarılır.', 'The leaderboard needs an account; learning does not. You can keep studying as a guest; your progress stays on this device and moves to your account when you sign up.')}</p><a class="btn pri" href="#login">${T('Giriş yap veya hesap aç', 'Sign in or create an account')}</a></div>`);
    return;
  }
  if (!(A.account.profile && A.account.profile.username)) {
    view.innerHTML = shell(`<div class="card"><p>${T('Sıralamada kullanıcı adınla (takma ad) görünürsün; önce bir kullanıcı adı seç. Gerçek adını kullanmak zorunda değilsin.', 'You appear on the leaderboard by your username (a nickname); choose one first. You don\'t have to use your real name.')}</p><a class="btn pri" href="#account">${T('Hesabım', 'My account')}</a></div>`);
    return;
  }
  if (!navigator.onLine) { view.innerHTML = shell(`<div class="card"><p>${T('Sıralama çevrimdışıyken görüntülenemez. Çalışmaya devam edebilirsin; puanların bağlantı gelince eşitlenir.', 'The leaderboard is unavailable offline. Keep studying; your points sync when you are back online.')}</p></div>`); return; }
  view.innerHTML = shell(`<p class="muted">${T('Yükleniyor…', 'Loading…')}</p>`);
  let b;
  try {
    await A.lgSync(true);
    if (isXp()) {
      // lig sunucusu kapalı olsa bile XP tablosu açılsın
      const xp = A.social ? await A.social.board(st.p === 'xpw' ? 'week' : 'xp') : [];
      b = await api('GET', '/api/lg/board?p=week&s=global').catch(() => ({ top: [] }));
      b.xp = xp;
    } else b = await api('GET', `/api/lg/board?p=${st.p}&s=${st.s}`);
  } catch (e) {
    if (location.hash !== '#leaderboard') return;
    view.innerHTML = shell(`<div class="card"><p>${e.code === 'not-configured' ? T('Sıralama sunucusu henüz etkin değil.', 'The leaderboard server is not active yet.') : T('Sıralama yüklenemedi; bağlantını kontrol edip tekrar dene.', 'Could not load the leaderboard; check your connection and try again.')}</p><button class="btn" id="lg-retry">${T('Tekrar dene', 'Retry')}</button></div>`);
    const r = $('#lg-retry'); if (r) r.onclick = render; return;
  }
  if (location.hash !== '#leaderboard' || A.sess) return;
  if (!b.me) b.me = { L: A.leagueLevel ? A.leagueLevel() : 'N5', on: false, c: '', week: 0, all: 0, minPts: E.leagueMinPts };
  view.innerHTML = boardHtml(b);
  $$('[data-p]').forEach(a => a.onclick = e => { e.preventDefault(); st.p = a.dataset.p; render(); });
  const jb = $('#lg-jump'); if (jb) jb.onclick = () => { const r = $('#lg-me'); if (r) { r.scrollIntoView({ block: 'center', behavior: 'smooth' }); r.classList.add('flash'); setTimeout(() => r.classList.remove('flash'), 1600); } };
  const pref = async (body, btn) => {
    if (btn) btn.disabled = true;
    try { const r = await api('POST', '/api/lg/prefs', body); setSrv(r.me); A.toast && A.toast(T('Kaydedildi', 'Saved')); render(); }
    catch (e) { A.toast && A.toast(e.code === 'need-username' ? T('Önce kullanıcı adı seç', 'Choose a username first') : T('Kaydedilemedi', 'Could not save')); if (btn) btn.disabled = false; }
  };
  const on = $('#lg-on'); if (on) on.onclick = () => pref({ on: true }, on);
  const vis = $('#lg-vis'); if (vis) vis.onchange = () => pref({ on: vis.checked });
  const hide = $('#lb-hide'); if (hide) hide.onchange = async () => {
    hide.disabled = true; A.S.settings.lbHide = hide.checked; A.save();
    try { if (A.social && A.social.publish) await A.social.publish(true); A.toast && A.toast(hide.checked ? T('Sıralamada artık gizlisin', 'You are now hidden on the leaderboard') : T('Sıralamada yeniden görünüyorsun', 'You are visible on the leaderboard again')); }
    catch (e) { A.toast && A.toast(T('Kaydedildi; bağlantı gelince sunucuya iletilecek', 'Saved; it will reach the server when you are online')); }
    render();
  };
}
const r0 = A.route;
A.route = function () {
  const h = A.rt((location.hash || '').slice(1));
  if (h !== 'leaderboard') return r0.apply(this, arguments);
  if (A.sess) return;
  A.stopSpeak && A.stopSpeak();
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'sosyal'));
  window.scrollTo(0, 0); render();
};

/* ---------- Ryo sayfası (#ryo): bakiye, günlük/haftalık sınır, işlem geçmişi ---------- */
const RYO_LABEL = id => { const k = kindOf(id), p = id.split(':');
  return { les: T(`Yeni ders (${p[1]} ${p[2]})`, `New lesson (${p[1]} ${p[2]})`), wk: T(`${p[2]}. hafta sınavı`, `Week ${p[2]} test`), rd: T('Okuma metni', 'Reading'), ls: T('Dinleme', 'Listening'),
    mockp: T(`${p[1]} deneme sınavı geçildi`, `${p[1]} mock passed`), lvp: T(`${p[1]} seviye yeterliliği`, `${p[1]} level proficiency`), goal: T('Günlük hedef', 'Daily goal'),
    stk: T(`${p[1]} günlük seri`, `${p[1]}-day streak`), bdg: T('Başarım', 'Achievement') }[k] || (id === 'spend' ? T('Seri koruması', 'Streak protection') : id); };
function ryoHtml() {
  A.rwTick(); const rw = ledger(), bal = A.ryo(), srv = signedIn() && rw.srv && rw.srv.uid === A.account.user.uid;
  const wkR = srv && A.lgMe ? A.lgMe.weekRyo : (rw.wr || 0), dR = rw.dk === today() ? rw.dr : 0;
  const bar = (v, m) => `<div class="bar"><i style="width:${Math.min(100, Math.round(v / m * 100))}%"></i></div>`;
  const hist = (rw.h || []).slice(0, 30);
  return `<div class="crumbs"><a href="#profile">${T('Profil', 'Profile')}</a></div>
   <section class="ryohero card"><div class="ryo-coin" aria-hidden="true"><span lang="ja">両</span></div><div><small class="muted">${T('Ryo bakiyen', 'Your ryo balance')}</small><h2>${num(bal)} <span class="muted">ryo</span></h2>
    <p class="sm muted">${srv ? T('Bakiye sunucuda tutulur; cihazlar arasında aynıdır.', 'Balance is kept on the server and is the same on all devices.') : T('Misafir: bakiye bu cihazda. Hesap açınca aktarılır.', 'Guest: balance is on this device and moves to your account when you sign up.')}</p></div></section>
   <div class="grid2"><div class="card"><div class="row between"><b>${T('Bugün', 'Today')}</b><span class="sm">${dR}/${E.dayRyo}</span></div>${bar(dR, E.dayRyo)}</div>
    <div class="card"><div class="row between"><b>${T('Bu hafta', 'This week')}</b><span class="sm">${wkR}/${E.weekRyo}</span></div>${bar(wkR, E.weekRyo)}</div></div>
   <p class="sm muted">${T(`Ryo sınırlıdır: günde en fazla ${E.dayRyo}, haftada en fazla ${E.weekRyo} (seviye yeterliliği ve seri kilometre taşları hariç). Aynı etkinliği tekrar etmek ryo vermez. Ryo puan (sıralama) değildir.`, `Ryo is limited: max ${E.dayRyo} a day and ${E.weekRyo} a week (level proficiency and streak milestones excluded). Repeating an activity gives none. Ryo is not leaderboard points.`)}</p>
   <h3>${T('Nereye harcanır?', 'What is it for?')}</h3><div class="card"><p class="sm"><b>${T('Seri koruması', 'Streak protection')}</b> — ${E.freezeCost} ryo: ${T('çalışamadığın bir günde serin bozulmaz. Seri sayfasından kullanılır.', 'keeps your streak on a day you could not study. Used from the streak card.')}</p>
    <p class="sm muted">${T('İleride kozmetik ve temalar eklenebilir; şimdilik başka mağaza yok.', 'Cosmetics and themes may come later; there is no other shop for now.')}</p></div>
   <h3>${T('Nasıl kazanılır?', 'How to earn')}</h3><ul class="sm ryoearn"><li>${T('Yeni bir dersi ilk kez bitirmek', 'Finishing a new lesson')}: ${E.kinds.les.ryo}</li><li>${T('Haftalık sınavı ilk kez geçmek', 'Passing a weekly test')}: ${E.kinds.wk.ryo}</li><li>${T('Okuma / dinleme', 'Reading / listening')}: ${E.kinds.rd.ryo}</li><li>${T('Deneme sınavını geçmek', 'Passing a mock exam')}: ${E.kinds.mockp.ryo}</li><li>${T('Günlük hedef', 'Daily goal')}: ${E.kinds.goal.ryo}</li><li>${T('Seviye yeterliliği', 'Level proficiency')}: ${E.kinds.lvp.ryo}</li><li>${T('Seri 7 / 30 / 100 / 365 gün', 'Streak 7 / 30 / 100 / 365 days')}: ${Object.values(E.kinds.stk.ryo).join(' / ')}</li></ul>
   <h3>${T('İşlem geçmişi', 'History')}</h3>${hist.length ? `<ol class="card ryohist">${hist.map(h => `<li><span class="muted sm">${esc(h.d)}</span><span>${esc(RYO_LABEL(h.id))}</span><b class="${h.r < 0 ? 'neg' : 'pos'}">${h.r > 0 ? '+' : ''}${h.r}</b></li>`).join('')}</ol>` : `<p class="card muted sm">${T('Henüz kayıt yok. Bir ders bitirdiğinde burada görünür.', 'Nothing yet. Finish a lesson and it shows up here.')}</p>`}
   <p class="sm muted">${T('Geçmiş bu cihazda tutulur (son 60 işlem). Bu değişiklikten önceki bakiyen başlangıç bakiyesi olarak korunur.', 'History is kept on this device (last 60). Your earlier balance is kept as the opening balance.')}</p>`;
}
const rr0 = A.route;
A.route = function () {
  const h = A.rt((location.hash || '').slice(1));
  if (h !== 'ryo' || A.sess) return rr0.apply(this, arguments);
  A.stopSpeak && A.stopSpeak();
  $('#view').innerHTML = ryoHtml(); window.scrollTo(0, 0);
};
})();
