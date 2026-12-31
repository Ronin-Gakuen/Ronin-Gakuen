// Sunucu tarafı sıralama/puan/ryo testleri. Çalıştır: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { memStore } from './memstore.mjs';
import * as LG from '../worker/league.js';
import { ECON } from '../worker/economy.js';

const H = 3600e3, D = 24 * H;
const T0 = Date.parse('2026-12-14T09:00:00Z'); // pazartesi
const day = t => new Date(t).toISOString().slice(0, 10);
function setup(users = { a: 'ayse', b: 'bora', c: 'cem' }) {
  const st = memStore();
  for (const [uid, un] of Object.entries(users)) st.docs.set('profiles/' + uid, { data: { username: un }, ut: 'p' });
  return st;
}
// ilk eşitleme (boş) — sonrasında olaylar "yeni" sayılır
async function join(st, uid, now = T0, extra = {}) { return LG.sync(st, uid, { events: [], ...extra }, now); }

test('ilk ders tamamlama puan ve ryo verir; aynı ders tekrar puan vermez', async () => {
  const st = setup(); await join(st, 'a');
  const r1 = await LG.sync(st, 'a', { events: [{ id: 'les:N5:1.1' }] }, T0 + 60e3);
  assert.equal(r1.added.pts, ECON.kinds.les.pts); assert.equal(r1.added.ryo, ECON.kinds.les.ryo);
  const r2 = await LG.sync(st, 'a', { events: [{ id: 'les:N5:1.1' }] }, T0 + 120e3);
  assert.equal(r2.added.pts, 0); assert.equal(r2.added.ryo, 0);
  assert.equal(r2.me.week, ECON.kinds.les.pts);
});

test('istemcinin gönderdiği puan/ryo alanları yok sayılır; uydurma içerik kimliği reddedilir', async () => {
  const st = setup(); await join(st, 'a');
  const r = await LG.sync(st, 'a', { events: [{ id: 'les:N5:99.9', p: 9999 }, { id: 'les:N5:1.2', p: 9999, r: 999 }, { id: 'xp:1000' }], pts: 1e6, ryo: 1e6 }, T0 + 60e3);
  assert.equal(r.added.pts, ECON.kinds.les.pts);
  assert.deepEqual(r.rejected.sort(), ['les:N5:99.9', 'xp:1000']);
});

test('günlük hedef günde bir kez; eski tarihli günlük olay reddedilir', async () => {
  const st = setup(); await join(st, 'a');
  const g = { id: 'goal:' + day(T0) };
  const r1 = await LG.sync(st, 'a', { events: [g] }, T0 + 60e3);
  assert.equal(r1.added.pts, ECON.kinds.goal.pts);
  const r2 = await LG.sync(st, 'a', { events: [g] }, T0 + 120e3);
  assert.equal(r2.added.pts, 0);
  const r3 = await LG.sync(st, 'a', { events: [{ id: 'goal:' + day(T0 - 5 * D) }] }, T0 + 180e3);
  assert.equal(r3.rejected.length, 1);
});

test('tekrar sayısı: yalnız artış ödüllenir; bot korumalı günlük üst sınır', async () => {
  const st = setup(); await join(st, 'a');
  const id = 'rev:' + day(T0);
  assert.equal((await LG.sync(st, 'a', { events: [{ id, n: 30 }] }, T0 + 60e3)).added.pts, 30);
  assert.equal((await LG.sync(st, 'a', { events: [{ id, n: 30 }] }, T0 + 120e3)).added.pts, 0);
  assert.equal((await LG.sync(st, 'a', { events: [{ id, n: 5000 }] }, T0 + 180e3)).added.pts, ECON.kinds.rev.max - 30);
});

test('puan tavanı yok: her yeni ders tam puan alır; çok hızlı kazanım kesilmez ama işaretlenir', async () => {
  const st = setup(); await join(st, 'a');
  const ids = ['1.1', '1.2', '1.3', '2.1', '2.2', '2.3', '3.1', '3.2', '3.3', '4.1', '4.2', '4.3', '5.1', '5.2', '5.3', '6.1', '6.2', '6.3'];
  const r = await LG.sync(st, 'a', { events: ids.map(x => ({ id: 'les:N5:' + x })) }, T0 + 60e3);
  assert.equal(r.added.pts, ids.length * ECON.kinds.les.pts); // 18 × 25 = 450
  assert.equal(st.docs.get('lg/a').data.fl, 1); // saatte 400 üstü: işaretlendi
  const again = await LG.sync(st, 'a', { events: ids.map(x => ({ id: 'les:N5:' + x })) }, T0 + 2 * H);
  assert.equal(again.added.pts, 0, 'aynı dersler ikinci kez puan vermez');
});

test('aynı istek iki kez aynı anda gönderilince ödül bir kez yazılır', async () => {
  const st = setup(); await join(st, 'a');
  const body = { events: [{ id: 'les:N5:1.1' }, { id: 'goal:' + day(T0) }] };
  const res = await Promise.allSettled([LG.sync(st, 'a', body, T0 + 60e3), LG.sync(st, 'a', body, T0 + 60e3)]);
  const ok = res.filter(r => r.status === 'fulfilled').map(r => r.value.added.pts);
  const total = st.docs.get('lg/a').data.tot;
  assert.equal(total, ECON.kinds.les.pts + ECON.kinds.goal.pts);
  assert.ok(ok.includes(ECON.kinds.les.pts + ECON.kinds.goal.pts));
});

test('çok sık eşitleme reddedilir (429)', async () => {
  const st = setup(); await join(st, 'a');
  await assert.rejects(LG.sync(st, 'a', { events: [] }, T0 + 1000), e => e.status === 429);
});

test('misafirden hesaba geçiş: geçmiş olaylar tüm zamanlara üst sınırla aktarılır, haftalığa girmez, iki kez sayılmaz', async () => {
  const st = setup();
  const hist = ['1.1', '1.2', '1.3', '2.1'].map(x => ({ id: 'les:N5:' + x }));
  const r1 = await LG.sync(st, 'a', { events: hist, open: 120 }, T0);
  assert.equal(r1.added.imp, 4 * ECON.kinds.les.pts); assert.equal(r1.me.week, 0); assert.equal(r1.me.ryo, 120);
  const r2 = await LG.sync(st, 'a', { events: hist }, T0 + 60e3);
  assert.equal(r2.added.pts, 0); assert.equal(r2.me.tot, 4 * ECON.kinds.les.pts);
  // açılış ryo bakiyesi üst sınırlı
  const st2 = setup(); const r3 = await LG.sync(st2, 'b', { events: [], open: 1e9 }, T0);
  assert.equal(r3.me.ryo, ECON.importRyo);
});

test('sıralamaya katılım isteğe bağlı; çıkan kullanıcı listede görünmez; kullanıcı adı olmadan katılınamaz', async () => {
  const st = setup({ a: 'ayse', b: 'bora' }); st.docs.set('profiles/z', { data: {}, ut: 'p' });
  for (const u of ['a', 'b']) { await join(st, u); await LG.sync(st, u, { events: [{ id: 'les:N5:1.1' }] }, T0 + 60e3); }
  let b = await LG.board(st, 'a', { p: 'week' }, T0 + 2 * 60e3);
  assert.equal(b.top.length, 0); // henüz kimse katılmadı
  await LG.prefs(st, 'a', { on: true }, T0 + 3 * 60e3); await LG.prefs(st, 'b', { on: true }, T0 + 3 * 60e3);
  b = await LG.board(st, 'a', { p: 'week' }, T0 + 4 * 60e3);
  assert.deepEqual(b.top.map(t => t.u).sort(), ['ayse', 'bora']);
  assert.ok(b.top.every(t => !('uid' in t) && !('email' in t) && !('c' in t)));
  await LG.prefs(st, 'b', { on: false }, T0 + 5 * 60e3);
  b = await LG.board(st, 'a', { p: 'week' }, T0 + 6 * 60e3);
  assert.deepEqual(b.top.map(t => t.u), ['ayse']);
  b = await LG.board(st, 'a', { p: 'all' }, T0 + 6 * 60e3);
  assert.deepEqual(b.top.map(t => t.u), ['ayse']);
  await join(st, 'z');
  await assert.rejects(LG.prefs(st, 'z', { on: true }, T0 + 7 * 60e3), e => e.code === 'need-username');
});

test('ülke tablosu yalnız ülke seçenlerde; ülke seçmeyen global tabloda kalır', async () => {
  const st = setup();
  for (const [u, c] of [['a', 'TR'], ['b', 'JP'], ['c', '']]) {
    await join(st, u); await LG.prefs(st, u, { on: true, c }, T0 + 30e3);
    await LG.sync(st, u, { events: [{ id: 'les:N5:1.1' }] }, T0 + 60e3);
  }
  assert.deepEqual((await LG.board(st, 'a', { p: 'week', s: 'country' }, T0 + 2 * 60e3)).top.map(t => t.u), ['ayse']);
  assert.equal((await LG.board(st, 'a', { p: 'all', s: 'country' }, T0 + 2 * 60e3)).top.length, 1);
  assert.equal((await LG.board(st, 'c', { p: 'week', s: 'country' }, T0 + 2 * 60e3)).needCountry, true);
  assert.equal((await LG.board(st, 'c', { p: 'week', s: 'global' }, T0 + 2 * 60e3)).top.length, 3);
  await assert.rejects(LG.prefs(st, 'a', { c: 'Türkiye' }, T0 + 3 * 60e3), e => e.code === 'bad-country');
});

test('ligler ayrı: N1 kullanıcısı N5 tablosunda görünmez; lig yalnız yeterlilik + en az puanla yükselir', async () => {
  const st = setup();
  // a: geçmişte N5–N2 yeterliliklerini kazanmış (ilk eşitleme) → N1 ligi
  const r = await LG.sync(st, 'a', { events: ['N5', 'N4', 'N3', 'N2'].map(L => ({ id: 'lvp:' + L })) }, T0);
  assert.equal(r.me.L, 'N1');
  await join(st, 'b');
  for (const u of ['a', 'b']) await LG.prefs(st, u, { on: true }, T0 + 30e3);
  await LG.sync(st, 'a', { events: [{ id: 'les:N1:n1g01' }] }, T0 + 60e3);
  await LG.sync(st, 'b', { events: [{ id: 'les:N5:1.1' }] }, T0 + 60e3);
  assert.deepEqual((await LG.board(st, 'b', { p: 'week' }, T0 + 2 * 60e3)).top.map(t => t.u), ['bora']);
  assert.deepEqual((await LG.board(st, 'a', { p: 'week' }, T0 + 2 * 60e3)).top.map(t => t.u), ['ayse']);
  // b: N5 yeterliliği bildirir ama N5 ligindeki puanı yetersiz → ligde kalır
  const m1 = await LG.sync(st, 'b', { events: [{ id: 'lvp:N5' }] }, T0 + 3 * 60e3);
  assert.equal(m1.me.L, 'N5');
  // yeterince puan toplayınca N4'e geçer; N5 geçmişi silinmez
  let t = T0 + D;
  const ids = JSON.parse(JSON.stringify((await import('../worker/content-ids.js')).CONTENT.les.N5)).slice(1);
  let moved = null;
  for (let i = 0; i < ids.length && !moved; i += 4, t += 2 * H) moved = (await LG.sync(st, 'b', { events: ids.slice(i, i + 4).map(x => ({ id: 'les:N5:' + x })) }, t)).moved;
  assert.equal(moved, 'N4');
  assert.ok(st.docs.get('lga/N5_b').data.s >= ECON.leagueMinPts);
  assert.ok(st.docs.get('lga/N4_b'));
  // lig aşağı alınamaz: istemcinin seviye seçimi lige etki etmez
  const m2 = await LG.sync(st, 'b', { events: [], L: 'N5', level: 'N5' }, t + H);
  assert.equal(m2.me.L, 'N4');
});

test('haftalık sıfırlama: yeni haftada haftalık puan 0, tüm zamanlar korunur; sıfırlama zamanı pazartesi 00:00 UTC', async () => {
  const st = setup(); await join(st, 'a'); await LG.prefs(st, 'a', { on: true }, T0 + 30e3);
  await LG.sync(st, 'a', { events: [{ id: 'les:N5:1.1' }] }, T0 + 60e3);
  const next = T0 + 7 * D;
  const b = await LG.board(st, 'a', { p: 'week' }, next);
  assert.equal(b.top.length, 0); assert.equal(b.me.week, 0);
  assert.equal((await LG.board(st, 'a', { p: 'all' }, next)).top[0].s, ECON.kinds.les.pts);
  assert.equal(new Date(LG.weekResetAt(T0)).toISOString(), '2026-12-21T00:00:00.000Z');
  assert.equal(LG.isoWeek(Date.parse('2026-12-20T23:59:59Z')), LG.isoWeek(T0));
  assert.notEqual(LG.isoWeek(Date.parse('2026-12-21T00:00:00Z')), LG.isoWeek(T0));
  assert.equal(LG.isoWeek(Date.parse('2027-01-01T12:00:00Z')), '2026_W53');
  // eski haftalık kayıtlar 8 haftadan sonra silinir
  assert.equal(await LG.prune(st, T0 + 9 * 7 * D), 1);
});

test('kendi sıran ilk 50 dışında da hesaplanır', async () => {
  const users = {}; for (let i = 0; i < 55; i++) users['u' + i] = 'user' + i;
  const st = setup(users);
  for (let i = 0; i < 55; i++) {
    const u = 'u' + i; await join(st, u); await LG.prefs(st, u, { on: true }, T0 + 30e3);
    await LG.sync(st, u, { events: [{ id: 'rev:' + day(T0), n: 1 + i }] }, T0 + 60e3);
  }
  const b = await LG.board(st, 'u0', { p: 'week' }, T0 + 2 * 60e3);
  assert.equal(b.top.length, 50); assert.equal(b.top[0].u, 'user54');
  assert.deepEqual(b.mine, { r: 55, s: 1 });
});

test('unvan üst sınırı yeterliliklere bağlı; geçersiz avatar yazılmaz', async () => {
  const st = setup();
  const r = await LG.sync(st, 'a', { events: [], ti: 9, av: 'javascript:alert(1)' }, T0);
  assert.equal(r.me.ti, 4); assert.equal(st.docs.get('lg/a').data.av, '');
  const r2 = await LG.sync(st, 'a', { events: [{ id: 'lvp:N5' }], ti: 9, av: 'c-kon' }, T0 + 60e3);
  assert.equal(r2.me.ti, 7); assert.equal(st.docs.get('lg/a').data.av, 'c-kon');
});

test('ryo harcama tekil ve bakiye kontrollü', async () => {
  const st = setup(); await LG.sync(st, 'a', { events: [], open: 40 }, T0);
  const id = 'frz:' + day(T0 - D);
  assert.equal((await LG.spend(st, 'a', { id }, T0 + 60e3)).me.ryo, 10);
  assert.equal((await LG.spend(st, 'a', { id }, T0 + 2 * 60e3)).already, true);
  await assert.rejects(LG.spend(st, 'a', { id: 'frz:' + day(T0) }, T0 + 3 * 60e3), e => e.status === 402);
  await assert.rejects(LG.spend(st, 'a', { id: 'frz:2020-01-01' }, T0 + 3 * 60e3), e => e.code === 'bad-id');
});

test('ryo günlük üst sınırı; seri kilometre taşı bir kez', async () => {
  const st = setup(); await join(st, 'a');
  const r = await LG.sync(st, 'a', { events: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map(w => ({ id: 'wk:N5:' + w })) }, T0 + 60e3);
  assert.equal(r.added.ryo, ECON.dayRyo);
  const s1 = await LG.sync(st, 'a', { events: [{ id: 'stk:7' }] }, T0 + 2 * 60e3);
  assert.equal(s1.added.ryo, 10);
  assert.equal((await LG.sync(st, 'a', { events: [{ id: 'stk:7' }] }, T0 + 3 * 60e3)).added.ryo, 0);
});

test('hesap silinince bütün sıralama verisi silinir', async () => {
  const st = setup(); await join(st, 'a'); await LG.prefs(st, 'a', { on: true }, T0 + 30e3);
  await LG.sync(st, 'a', { events: [{ id: 'les:N5:1.1' }] }, T0 + 60e3);
  await LG.wipe(st, 'a');
  assert.deepEqual([...st.docs.keys()].filter(k => !k.startsWith('profiles/')), []);
});

test('ryo haftalık üst sınırı; yeni haftada sıfırlanır', async () => {
  const st = setup(); await join(st, 'a');
  const N5 = ['1.1', '1.2', '1.3', '2.1', '2.2', '2.3', '3.1', '3.2', '3.3', '4.1', '4.2', '4.3', '5.1', '5.2', '5.3', '6.1', '6.2', '6.3', '7.1', '7.2', '7.3', '8.1', '8.2', '8.3', '9.1', '9.2', '9.3', '10.1', '10.2', '10.3', '11.1', '11.2', '11.3', '12.1', '12.2', '12.3'];
  const wkEv = Array.from({ length: 12 }, (_, i) => ({ id: 'wk:N5:' + (i + 1) }));
  let got = 0;
  for (let d = 0; d < 7; d++) {
    const evs = d < 2 ? wkEv.slice(d * 6, d * 6 + 6) : N5.slice((d - 2) * 7, (d - 2) * 7 + 7).map(id => ({ id: 'les:N5:' + id }));
    got += (await LG.sync(st, 'a', { events: evs }, T0 + d * D + 60e3)).added.ryo;
  }
  assert.ok(got <= ECON.weekRyo, `haftalık ${got}`);
  const me = await LG.me(st, 'a', T0 + 6 * D + 2 * 60e3);
  assert.equal(me.me.weekRyo, got);
  const next = await LG.sync(st, 'a', { events: [{ id: 'les:N5:12.3' }] }, T0 + 7 * D + 60e3);
  assert.ok(next.added.ryo > 0, 'yeni haftada yine kazanılır');
});


test('sıralama: kullanıcı yalnız kendi sırasına kadar olanları görür', async () => {
  const st = setup({ a: 'ayse', b: 'bora', c: 'cem' });
  const ev = n => ({ events: [...Array(n)].map((_, i) => ({ id: 'les:N5:1.' + (i + 1) })) });
  for (const [u, n] of [['a', 3], ['b', 2], ['c', 1]]) { await join(st, u); await LG.prefs(st, u, { on: true }, T0 + 30e3); await LG.sync(st, u, ev(n), T0 + 60e3); }
  assert.deepEqual((await LG.board(st, 'a', { p: 'week' }, T0 + 2 * 60e3)).top.map(t => t.u), ['ayse']);
  assert.deepEqual((await LG.board(st, 'b', { p: 'week' }, T0 + 2 * 60e3)).top.map(t => t.u), ['ayse', 'bora']);
  assert.deepEqual((await LG.board(st, 'c', { p: 'week' }, T0 + 2 * 60e3)).top.map(t => t.u), ['ayse', 'bora', 'cem']);
});

test('davet: ilk gerçek öğrenme olayıyla gelen geçerli kod davet edenin invN\'ini 1 artırır', async () => {
  const st = setup();
  const inviter = 'inviterUid1234567890';
  const r = await LG.sync(st, 'a', { events: [{ id: 'les:N5:1.1' }], inv: inviter }, T0);
  assert.equal(r.me.invN, 0); // davet eden bu, davet edilen değil
  const invMe = await LG.me(st, inviter, T0 + 60e3);
  assert.equal(invMe.me.invN, 1);
  // ikinci eşitlemede tekrar gönderilse bile ikinci kez sayılmaz (lg.invBy zaten dolu)
  await LG.sync(st, 'a', { events: [{ id: 'les:N5:1.2' }], inv: inviter }, T0 + 2 * 60e3);
  assert.equal((await LG.me(st, inviter, T0 + 3 * 60e3)).me.invN, 1);
});

test('davet: kendine davet ve hiç olaysız istek yok sayılır', async () => {
  const st = setup();
  const selfId = 'selfInviteUid1234567';
  await LG.sync(st, selfId, { events: [{ id: 'les:N5:1.1' }], inv: selfId }, T0); // kendine davet denemesi
  assert.equal(st.docs.get('lg/' + selfId).data.invBy, '');
  await LG.sync(st, 'b', { events: [], inv: 'someInviterUid123456' }, T0); // olaysız: davet işlenmez
  assert.equal((await LG.me(st, 'someInviterUid123456', T0 + 60e3)).me, null);
});
