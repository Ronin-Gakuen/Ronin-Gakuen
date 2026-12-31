/* Ronin Gakuen — JLPT liglerine göre sıralama, sıralama puanı ve ryo (sunucu tarafı).

   Uç noktalar (hepsi Firebase ID token ister: Authorization: Bearer …):
     POST /api/lg/sync   { events: [{ id, n? }], ti?, av?, open?, inv? }  → öğrenme olaylarını bildir; puanı ve ryoyu SUNUCU hesaplar
       inv: davet eden kullanıcının uid'i (yalnız HESABIN İLK eşitlemesinde ve en az bir gerçek olayla birlikte işleme alınır;
       kendine davet ve ikinci kez bildirim yok sayılır). Geçerliyse davet edenin lg.invN'i sunucuda 1 artırılır (js/avatars.js
       'tori' çerçevesi buna bakar). Davet edilenin hesabında bilgi amaçlı lg.invBy olarak saklanır.
     POST /api/lg/prefs  { on?, c? }                                → sıralamaya katılım ve (isteğe bağlı) ülke
     GET  /api/lg/board?p=week|all&s=global|country                 → kendi liginin ilk 50'si ve kendi sıran
     POST /api/lg/spend  { id: "frz:YYYY-MM-DD" }                   → seri koruması için ryo harca (tekil)
     POST /api/lg/wipe                                              → kullanıcının bütün sıralama/ryo verisini sil
     GET  /api/lg/me                                                → kendi özetin

   Firestore (yalnız bu Worker yazar ve okur; firestore.rules tarayıcıya tamamen kapatır):
     lg/{uid}              kullanıcının ligi, tercihleri, toplamları, günlük/saatlik sınır sayaçları, ryo
     lgc/{uid}_{olay}      ödüllendirilmiş olaylar (tekillik: aynı olay ikinci kez puan/ryo vermez)
     lga/{L}_{uid}         lig L'deki tüm zamanlar puanı (seviye geçince eski lig geçmişi kalır)
     lgw/{hafta}_{L}_{uid} lig L'deki haftalık puan (hafta: ISO haftası, pazartesi 00:00 UTC'de değişir)

   Güvenlik:
   - Puan/ryo miktarını istemci belirleyemez (worker/economy.js tablosu); yalnız bilinen içerik kimlikleri kabul edilir.
   - Her olay bir kez; sayılı olaylar (tekrar, kalıcılaşan öğe) günlük üst sınırlı; günlük ve saatlik toplam puan sınırlı.
   - lg belgesi her yazmada güncelleme zamanı ön koşuluyla yazılır: eşzamanlı istekler aynı ödülü iki kez yazamaz.
   - Lig yalnız yukarı ve yalnız seviye yeterliliği + bulunulan ligde en az leagueMinPts puan ile değişir.
   - Bilinen sınır: "dersi gerçekten bitirdi" bilgisini istemci bildirir (sorular tarayıcıda çözülür). Sahte olaylar en fazla
     günlük üst sınır kadar puan getirir; bu, düzenli çalışan bir kullanıcının alabileceğinden fazla değildir. */
import { ECON, LEVELS, TITLE_COUNT } from './economy.js';
import { CONTENT } from './content-ids.js';

export class ApiError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const DAY = 864e5;
export const utcDay = t => new Date(t).toISOString().slice(0, 10);
export function isoWeek(t) {
  const d = new Date(utcDay(t) + 'T00:00:00Z'), dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow + 3);
  const y = d.getUTCFullYear(), j4 = new Date(Date.UTC(y, 0, 4));
  const wk = 1 + Math.round(((d - j4) / DAY - 3 + ((j4.getUTCDay() + 6) % 7)) / 7);
  return `${y}_W${String(wk).padStart(2, '0')}`;
}
// Bir sonraki haftalık sıfırlama: pazartesi 00:00 UTC (arayüz bunu kullanıcının yerel saatinde gösterir)
export function weekResetAt(t) {
  const d = new Date(utcDay(t) + 'T00:00:00Z'), dow = (d.getUTCDay() + 6) % 7;
  return d.getTime() + (7 - dow) * DAY;
}
const nextLevel = L => LEVELS[LEVELS.indexOf(L) + 1] || null;
const AV_RE = /^(c-kon|c-kurogane|c-karakasa|c-ponta|c-kage|c-hana|c-sarujii|c-yuki|c-gonbe|c-usagi|c-kitsunebaba|x-kuro|x-taro|x-mochi|x-karasu|kitsune|tanuki|samurai|sakura|tsuki|yama|nami|ryu|neko|tsuru|take|hi)([.](ver|ind|sak|moss|ink|gold|jade|tori)?[.](sak|star|tea|lan|book|ong|fire|crown|fox)?)?$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* Olay kimliğini çözümle ve doğrula. Dönen: { id, kind, n, date? } ya da null (geçersiz). */
export function parseEvent(e, now) {
  if (!e || typeof e.id !== 'string' || e.id.length > 60) return null;
  const id = e.id, p = id.split(':'), kind = p[0], K = ECON.kinds[kind];
  if (!K) return null;
  const okDate = d => DATE_RE.test(d) && [utcDay(now - DAY), utcDay(now), utcDay(now + DAY)].includes(d);
  const isL = l => LEVELS.includes(l);
  let ok = false, date;
  switch (kind) {
    case 'les': ok = p.length === 3 && isL(p[1]) && CONTENT.les[p[1]].includes(p[2]); break;
    case 'rd': ok = p.length === 3 && (isL(p[1]) || p[1] === 'X') && CONTENT.rd[p[1]].includes(p[2]); break;
    case 'ls': ok = p.length === 3 && isL(p[1]) && CONTENT.ls[p[1]].includes(p[2]); break;
    case 'wk': ok = p.length === 3 && isL(p[1]) && /^\d{1,2}$/.test(p[2]) && +p[2] >= 1 && +p[2] <= 60; break;
    case 'mockp': case 'lvp': ok = p.length === 2 && isL(p[1]); break;
    case 'goal': case 'rev': case 'lrn': ok = p.length === 2 && okDate(p[1]); date = p[1]; break;
    case 'mock': ok = p.length === 3 && isL(p[1]) && okDate(p[2]); date = p[2]; break;
    case 'stk': ok = p.length === 2 && String(+p[1]) === p[1] && K.ryo[p[1]] != null; break;
    case 'bdg': ok = p.length === 2 && /^[A-Za-z0-9]{1,16}$/.test(p[1]); break;
  }
  if (!ok) return null;
  let n = 1;
  if (K.scope === 'count') { n = Math.floor(+e.n); if (!(n >= 1)) return null; n = Math.min(n, K.max); }
  return { id, kind, n, date };
}
const baseRyo = ev => { const r = ECON.kinds[ev.kind].ryo; return typeof r === 'object' ? r[ev.id.split(':')[1]] || 0 : r; };

function freshLg(uid, now) {
  return { uid, u: '', av: '', ti: 0, L: 'N5', c: '', on: false, tot: 0, lp: 0, lvs: '', ryo: 0, rsp: 0,
    dk: '', dp: 0, dr: 0, hk: 0, hp: 0, wk: '', wp: 0, wr: 0, fl: 0, imp: 0, since: now, upd: 0, invN: 0, invBy: '' };
}
// Davet eden uid'i, Firebase uid biçimine uyan bir dize olmalı (şekil denetimi; var olup olmadığına bakılmaz)
const INV_RE = /^[A-Za-z0-9_-]{16,40}$/;
// Unvan üst sınırı: 2 + 2 × N5'ten başlayarak art arda kazanılmış yeterlilik sayısı (ör. N5 → en fazla 4 = Mürit)
const maxTitle = lvs => { let k = 0; for (const L of LEVELS) { if (lvs.split(',').includes(L)) k++; else break; } return Math.min(TITLE_COUNT - 1, 4 + 3 * k); };
const meOf = (lg, now) => ({
  L: lg.L, on: !!lg.on, c: lg.c || '', u: lg.u || '', ti: lg.ti || 0,
  weekRyo: lg.wk === isoWeek(now) ? (lg.wr || 0) : 0, weekRyoCap: ECON.weekRyo,
  week: lg.wk === isoWeek(now) ? lg.wp : 0, all: lg.lp, tot: lg.tot, ryo: Math.max(0, lg.ryo - lg.rsp),
  passed: lg.lvs ? lg.lvs.split(',') : [], resetAt: weekResetAt(now), minPts: ECON.leagueMinPts, invN: lg.invN || 0
});
const boardMeta = lg => ({ uid: lg.uid, L: lg.L, c: lg.c || '', on: !!lg.on, u: lg.u || '', av: lg.av || '', ti: lg.ti || 0 });
const META = ['uid', 'L', 'c', 'on', 'u', 'av', 'ti'];

async function retry(fn) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) { if (!e.conflict || i >= 3) throw e; }
  }
}

/* ---------------- eşitleme: olayları ödüllendir ---------------- */
export async function sync(store, uid, body, now) {
  const raw = Array.isArray(body && body.events) ? body.events : [];
  if (raw.length > ECON.maxEvents) throw new ApiError(413, 'too-many-events');
  const seen = new Set(), evs = [], rejected = [];
  for (const e of raw) {
    const ev = parseEvent(e, now);
    if (!ev) { rejected.push(String(e && e.id).slice(0, 60)); continue; }
    if (seen.has(ev.id)) continue; seen.add(ev.id); evs.push(ev);
  }
  return retry(async () => {
    const cur = await store.get('lg/' + uid);
    if (cur && now - (cur.data.upd || 0) < ECON.minGapMs) throw new ApiError(429, 'too-soon');
    const first = !cur;
    const lg = cur ? { ...freshLg(uid, now), ...cur.data } : freshLg(uid, now);
    // kullanıcı adı her zaman sunucudaki profilden (başkasının adı yazılamaz)
    const prof = await store.get('profiles/' + uid);
    lg.u = (prof && typeof prof.data.username === 'string' && /^[a-z0-9_]{3,20}$/.test(prof.data.username)) ? prof.data.username : '';
    if (!lg.u) lg.on = false;
    if (typeof body.av === 'string') lg.av = AV_RE.test(body.av) ? body.av : '';
    // Davet: hesap henüz hiçbir puan kazanmamışken (ilk gerçek öğrenme anı) ve bu eşitlemede en az bir olayla birlikte;
    // daha önce bir davet işlenmişse ya da kendine davetse yok sayılır. "first" değil "henüz puansız" şartı aranır,
    // çünkü hesabın ilk eşitlemesinde hiç olay olmayabilir (o zaman davet bir sonraki gerçek eşitlemede işlenir).
    let invBy = null;
    if (!lg.invBy && !lg.tot && typeof body.inv === 'string' && evs.length > 0) {
      const code = body.inv.trim();
      if (INV_RE.test(code) && code !== uid) { invBy = code; lg.invBy = code; }
    }
    const claimPaths = evs.map(ev => `lgc/${uid}_${ev.id}`);
    const claims = claimPaths.length ? await store.getMany(claimPaths) : new Map();
    const today = utcDay(now), hour = Math.floor(now / 3600000), wk = isoWeek(now);
    if (lg.dk !== today) { lg.dk = today; lg.dp = 0; lg.dr = 0; }
    if (lg.hk !== hour) { lg.hk = hour; lg.hp = 0; }
    if (lg.wk !== wk) { lg.wk = wk; lg.wp = 0; lg.wr = 0; }
    const lvs = new Set(lg.lvs ? lg.lvs.split(',') : []);
    // ilk eşitlemede geçmişte kazanılmış yeterlilikler ligi önce belirler: bütün puanlar doğru lige yazılır
    if (first) { for (const ev of evs) if (ev.kind === 'lvp') lvs.add(ev.id.split(':')[1]); while (lvs.has(lg.L) && nextLevel(lg.L)) lg.L = nextLevel(lg.L); }
    const league = lg.L, ops = [], awarded = [];
    let pts = 0, ryo = 0, imp = 0, flagged = false;
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i], K = ECON.kinds[ev.kind], prev = claims.get(claimPaths[i]);
      const prevN = prev ? (prev.data.n || 1) : 0;
      if (K.scope !== 'count' && prev) continue;            // zaten ödüllendirildi
      if (K.scope === 'count' && ev.n <= prevN) continue;    // yeni bir şey yok
      const units = K.scope === 'count' ? ev.n - prevN : 1;
      let p = K.pts * units, r = baseRyo(ev) * (K.scope === 'count' ? 0 : 1);
      if (ev.kind === 'lvp') lvs.add(ev.id.split(':')[1]);
      if (first && !ev.date) {
        // ilk eşitleme: geçmişte tamamlanmış olaylar yalnız tüm zamanlar puanına, üst sınırla aktarılır; haftalığa ve ryoya girmez
        imp += p; p = 0; r = 0;
      } else if (!K.nocap) {
        if (lg.hp + p > ECON.hourFlag) flagged = true; // puan kesilmez; anormal hız işaretlenir
        r = Math.max(0, Math.min(r, ECON.dayRyo - lg.dr, ECON.weekRyo - (lg.wr || 0)));
        lg.dp += p; lg.hp += p; lg.dr += r; lg.wr = (lg.wr || 0) + r;
      }
      pts += p; ryo += r;
      ops.push({ path: claimPaths[i], data: { uid, id: ev.id, n: K.scope === 'count' ? ev.n : 1, t: now, p, r }, pre: prev ? { ut: prev.ut } : { exists: false } });
      if (p || r) awarded.push({ id: ev.id, p, r });
    }
    if (first) {
      imp = Math.min(imp, ECON.importPts);
      lg.imp = imp;
      const open = Math.floor(+((body && body.open) || 0));
      lg.ryo = Math.max(0, Math.min(isFinite(open) ? open : 0, ECON.importRyo));
    }
    if (flagged) lg.fl = (lg.fl || 0) + 1;
    lg.tot += pts + imp; lg.lp += pts + imp; lg.wp += pts; lg.ryo += ryo;
    lg.lvs = LEVELS.filter(L => lvs.has(L)).join(',');
    // lig ilerlemesi: bulunulan seviyenin yeterliliği + o ligde en az leagueMinPts (ilk eşitlemede geçmiş yeterlilikler doğrudan sayılır)
    const leagueBefore = league;
    while (lvs.has(lg.L) && nextLevel(lg.L) && (first || lg.lp >= ECON.leagueMinPts)) { lg.L = nextLevel(lg.L); lg.lp = 0; }
    const ti = Math.floor(+((body && body.ti) || 0));
    lg.ti = Math.max(0, Math.min(isFinite(ti) ? ti : 0, maxTitle(lg.lvs)));
    lg.upd = now;
    // tabloya yazılan puanlar, isteğin başındaki ligde sayılır
    const meta = { ...boardMeta(lg), L: league };
    const weekPts = pts, allPts = pts + imp;
    if (weekPts > 0) ops.push({ path: `lgw/${wk}_${league}_${uid}`, data: { ...meta, w: wk }, mask: [...META, 'w'], inc: { s: weekPts } });
    if (allPts > 0 || first) ops.push({ path: `lga/${league}_${uid}`, data: meta, mask: META, inc: { s: allPts } });
    if (lg.L !== leagueBefore) ops.push({ path: `lga/${lg.L}_${uid}`, data: boardMeta(lg), mask: META, inc: { s: 0 } });
    // Davet edenin kaydı (varsa) yoksa da zarar yok: alan basitçe 1'den başlar. uid'in kendi kaydıyla aynı atomik commit'te
    // gider, bu yüzden "first" ön koşulu tutmazsa (eşzamanlı ikinci istek) bütün yazma iptal olur ve davet iki kez sayılmaz.
    if (invBy) ops.push({ path: 'lg/' + invBy, data: {}, mask: [], inc: { invN: 1 } });
    ops.push({ path: 'lg/' + uid, data: lg, pre: cur ? { ut: cur.ut } : { exists: false } });
    await store.commit(ops);
    return { ok: true, added: { pts, ryo, imp }, awarded, rejected, moved: lg.L !== leagueBefore ? lg.L : null, me: meOf(lg, now) };
  });
}

/* ---------------- tercihler: katılım ve ülke ---------------- */
export async function prefs(store, uid, body, now) {
  return retry(async () => {
    const cur = await store.get('lg/' + uid);
    if (!cur) throw new ApiError(409, 'sync-first');
    const lg = { ...freshLg(uid, now), ...cur.data };
    if (body.on !== undefined) {
      if (body.on === true && !lg.u) throw new ApiError(409, 'need-username');
      lg.on = body.on === true;
    }
    if (body.c !== undefined) {
      if (body.c !== '' && !(typeof body.c === 'string' && /^[A-Z]{2}$/.test(body.c))) throw new ApiError(400, 'bad-country');
      lg.c = body.c;
    }
    const meta = boardMeta(lg), wk = isoWeek(now), ops = [];
    // görünürlük ve ülke bütün lig geçmişine ve bu haftanın tablosuna hemen yansır
    for (const L of LEVELS.slice(0, LEVELS.indexOf(lg.L) + 1)) ops.push({ path: `lga/${L}_${uid}`, data: { ...meta, L }, mask: META });
    ops.push({ path: `lgw/${wk}_${lg.L}_${uid}`, data: { ...meta, w: wk }, mask: [...META, 'w'] });
    ops.push({ path: 'lg/' + uid, data: lg, pre: { ut: cur.ut } });
    await store.commit(ops);
    return { ok: true, me: meOf(lg, now) };
  });
}

/* ---------------- sıralama tablosu ---------------- */
export async function board(store, uid, q, now) {
  const cur = await store.get('lg/' + uid);
  if (!cur) return { me: null, top: [], resetAt: weekResetAt(now) };
  const lg = { ...freshLg(uid, now), ...cur.data };
  const period = q.p === 'all' ? 'all' : 'week', scope = q.s === 'country' ? 'country' : 'global';
  if (scope === 'country' && !lg.c) return { me: meOf(lg, now), top: [], needCountry: true, period, scope, resetAt: weekResetAt(now) };
  const wk = isoWeek(now);
  const where = period === 'week' ? [['w', '==', wk], ['L', '==', lg.L], ['on', '==', true]] : [['L', '==', lg.L], ['on', '==', true]];
  if (scope === 'country') where.push(['c', '==', lg.c]);
  const col = period === 'week' ? 'lgw' : 'lga';
  const rows = await store.query({ col, where, order: ['s', 'desc'], limit: 50 });
  const top = rows.filter(r => (r.data.s || 0) > 0).map((r, i) => ({ r: i + 1, u: r.data.u, av: r.data.av || '', ti: r.data.ti || 0, s: r.data.s || 0, me: r.data.uid === uid }));
  let mine = null;
  const myS = period === 'week' ? (lg.wk === wk ? lg.wp : 0) : lg.lp;
  if (lg.on && myS > 0) {
    const inTop = top.find(t => t.me);
    mine = inTop ? { r: inTop.r, s: inTop.s } : { r: 1 + await store.count({ col, where: [...where, ['s', '>', myS]] }), s: myS };
  }
  // Kural (emir): herkes yalnız kendi sırasına kadar olanları görür; altındakiler gönderilmez. Puanı olmayan (sırası
  // olmayan) kullanıcı zaten herkesin altında, ilk 50'yi görür.
  const shown = mine ? top.filter(t => t.r <= mine.r || t.s >= mine.s) : top; // eşit puanlılar birbirini görür
  return { L: lg.L, period, scope, top: shown, mine, me: meOf(lg, now), resetAt: weekResetAt(now) };
}

/* ---------------- ryo harcama (seri koruması) ---------------- */
export async function spend(store, uid, body, now) {
  const id = String((body && body.id) || '');
  const m = /^frz:(\d{4}-\d{2}-\d{2})$/.exec(id);
  if (!m || !(Date.parse(m[1] + 'T00:00:00Z') >= Date.parse(utcDay(now - 3 * DAY) + 'T00:00:00Z')) || m[1] > utcDay(now + DAY)) throw new ApiError(400, 'bad-id');
  return retry(async () => {
    const cur = await store.get('lg/' + uid);
    if (!cur) throw new ApiError(409, 'sync-first');
    const path = `lgc/${uid}_${id}`, prev = await store.get(path);
    const lg = { ...freshLg(uid, now), ...cur.data };
    if (prev) return { ok: true, already: true, me: meOf(lg, now) };
    if (lg.ryo - lg.rsp < ECON.freezeCost) throw new ApiError(402, 'not-enough-ryo');
    lg.rsp += ECON.freezeCost;
    await store.commit([
      { path, data: { uid, id, n: 1, t: now, p: 0, r: -ECON.freezeCost }, pre: { exists: false } },
      { path: 'lg/' + uid, data: lg, pre: { ut: cur.ut } }]);
    return { ok: true, me: meOf(lg, now) };
  });
}

/* ---------------- kullanıcının bütün sıralama verisini sil ---------------- */
export async function wipe(store, uid) {
  const ops = [{ path: 'lg/' + uid, del: true }, ...LEVELS.map(L => ({ path: `lga/${L}_${uid}`, del: true }))];
  for (const col of ['lgw', 'lgc']) {
    for (let k = 0; k < 50; k++) {
      const rows = await store.query({ col, where: [['uid', '==', uid]], limit: 300 });
      if (!rows.length) break;
      await store.commit(rows.map(r => ({ path: `${col}/${r.id}`, del: true })));
    }
  }
  await store.commit(ops);
  return { ok: true };
}

/* ---------------- saklama: 8 haftadan eski haftalık tablolar silinir (zamanlanmış görev) ---------------- */
export async function prune(store, now) {
  const keep = isoWeek(now - 8 * 7 * DAY);
  let n = 0;
  for (let k = 0; k < 20; k++) {
    const rows = await store.query({ col: 'lgw', where: [['w', '<', keep]], limit: 300 });
    if (!rows.length) break;
    await store.commit(rows.map(r => ({ path: `lgw/${r.id}`, del: true }))); n += rows.length;
  }
  return n;
}

export async function me(store, uid, now) {
  const cur = await store.get('lg/' + uid);
  return { me: cur ? meOf({ ...freshLg(uid, now), ...cur.data }, now) : null };
}
