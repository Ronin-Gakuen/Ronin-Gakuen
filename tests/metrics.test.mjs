// Kimliksiz kullanım sayaçları (worker/metrics.js): yalnız izinli olaylar, platform eki, günlük belge, kişisel veri yok
import test from 'node:test';
import assert from 'node:assert/strict';
import { memStore } from './memstore.mjs';
import { counters, record, summary, dayKey, EVENTS } from '../worker/metrics.js';

test('yalnız bilinen olaylar sayılır, platform eki eklenir', () => {
  assert.deepEqual(counters({ e: ['open', 'les1', 'hack', '__proto__'], p: 'a' }), { open_a: 1, les1_a: 1 });
  assert.deepEqual(counters({ e: ['open'], p: 'zzz' }), { open_w: 1 });
  assert.deepEqual(counters(null), {});
  assert.deepEqual(counters({ e: 'open' }), {});
  assert.ok(Object.keys(counters({ e: Array(500).fill('open') })).length <= EVENTS.length);
});

test('günlük belgede artırır, öteki alanları silmez', async () => {
  const s = memStore(), t = Date.UTC(2026, 11, 20, 10);
  await record(s, { e: ['open', 'new'], p: 'w' }, t);
  await record(s, { e: ['open'], p: 'w' }, t + 1000);
  await record(s, { e: ['open'], p: 'a' }, t + 2000);
  assert.equal(await record(s, { e: ['nope'] }, t), false);
  const d = (await s.get('m/' + dayKey(t))).data;
  assert.deepEqual(d, { open_w: 2, new_w: 1, open_a: 1 });
  const keys = Object.keys(d).join(' ');
  assert.ok(!/uid|ip|id|ua/i.test(keys));
});

test('özet son n günü yeniden eskiye verir', async () => {
  const s = memStore(), t = Date.UTC(2026, 11, 20, 10);
  await record(s, { e: ['open'] }, t - 864e5);
  const r = await summary(s, 3, t);
  assert.deepEqual(r.days.map(x => x.d), ['2026-12-20', '2026-12-19', '2026-12-18']);
  assert.deepEqual(r.days[1].c, { open_w: 1 });
  assert.equal((await summary(s, 999, t)).days.length, 90);
});

test('kaynak yalnız açılış/yeni ile ve yalnız listedeki adlarla sayılır', () => {
  assert.deepEqual(counters({ e: ['open', 'new'], p: 'w', s: 'google' }), { open_w: 1, new_w: 1, src_google: 1, nsrc_google: 1 });
  assert.deepEqual(counters({ e: ['open'], p: 'w', s: 'evil.example/path?q=x' }), { open_w: 1, src_other: 1 });
  assert.deepEqual(counters({ e: ['les1'], p: 'w', s: 'google' }), { les1_w: 1 });
  assert.deepEqual(counters({ e: ['guest', 'acct'], p: 'a' }), { guest_a: 1, acct_a: 1 });
});

test('kampanya etiketi ayrı belgeye, yalnız güvenli adla', async () => {
  const s = memStore(), t = Date.UTC(2026, 11, 20, 10);
  await record(s, { e: ['open', 'new'], p: 'w', s: 'instagram', c: 'kis_2026' }, t);
  await record(s, { e: ['open'], p: 'w', s: 'direct', c: 'a.b/../x' }, t);
  assert.deepEqual((await s.get('mc/' + dayKey(t))).data, { o_kis_2026: 1, n_kis_2026: 1 });
  const r = await summary(s, 1, t);
  assert.deepEqual(r.days[0].k, { o_kis_2026: 1, n_kis_2026: 1 });
  assert.equal(r.days[0].c.src_instagram, 1);
});

test('nasıl açtı: uygulama/tarayıcı ve işletim sistemi yalnız listedeki adlarla', () => {
  assert.deepEqual(counters({ e: ['open', 'new'], p: 'a', s: 'play', v: 'app', o: 'android' }),
    { open_a: 1, new_a: 1, src_play: 1, nsrc_play: 1, via_app: 1, nvia_app: 1, os_android: 1 });
  assert.deepEqual(counters({ e: ['open'], p: 'w', v: 'Mozilla/5.0 (X11)', o: 'beos' }), { open_w: 1, via_other: 1, os_other: 1 });
  assert.deepEqual(counters({ e: ['study'], p: 'w', v: 'chrome' }), { study_w: 1 });
});

test('canlı sayaç: 5 dakikalık dilim, yalnız toplamlar, kimlik yok', async () => {
  const { recordLive, liveSummary, liveCounters, slotKey } = await import('../worker/metrics.js');
  const s = memStore(), t = Date.UTC(2026, 11, 20, 10, 7);
  assert.equal(slotKey(t), '20261220-1005');
  assert.deepEqual(liveCounters({ live: 1, p: 'a', v: 'app', u: 'g', s: 'play', id: 'x' }), { n: 1, p_a: 1, via_app: 1, u_g: 1, src_play: 1 });
  assert.deepEqual(liveCounters({ e: ['open'] }), {});
  await recordLive(s, { live: 1, p: 'w', v: 'chrome', u: 'h', s: 'google' }, t);
  await recordLive(s, { live: 1, p: 'w', v: 'weird', u: 'zz' }, t + 1000);
  const l = await liveSummary(s, t + 2000);
  assert.equal(l.length, 12);
  assert.deepEqual(l[0].c, { n: 2, p_w: 2, via_chrome: 1, via_other: 1, u_h: 1, src_google: 1 });
  assert.ok(!Object.keys(l[0].c).some(k => /uid|ip|id/i.test(k)));
});

test('ders tamamlama hunisi: yalnız içerikte var olan kimlikler sayılır, kişi kimliği yok', async () => {
  const { validLesson, recordLesson, funnelSummary } = await import('../worker/metrics.js');
  assert.equal(validLesson({ t: 'les', lv: 'N5', id: 'hack; drop table' }), null);
  assert.equal(validLesson({ t: 'les', lv: 'ZZ', id: '1.1' }), null);
  assert.equal(validLesson(null), null);
  assert.deepEqual(validLesson({ t: 'les', lv: 'N5', id: '1.1' }), { path: 'lf/les-N5', field: 'c_1_1' });
  const s = memStore();
  assert.equal(await recordLesson(s, { lid: { t: 'les', lv: 'N5', id: '1.1' } }), true);
  await recordLesson(s, { lid: { t: 'les', lv: 'N5', id: '1.1' } });
  await recordLesson(s, { lid: { t: 'les', lv: 'N5', id: '1.2' } });
  assert.equal(await recordLesson(s, { lid: { t: 'les', lv: 'N5', id: 'bilinmeyen' } }), false);
  const f = await funnelSummary(s);
  assert.deepEqual(f.lv.N5, { c_1_1: 2, c_1_2: 1 });
  assert.ok(Object.keys(f.lv.N5).every(k => !/uid|ip/i.test(k)));
  assert.ok(Array.isArray(f.order.N5) && f.order.N5.includes('1.1'));
});

test('saatlik aktiflik: canlı sinyal UTC saatine göre ömür boyu toplanır', async () => {
  const { recordLive, hourSummary } = await import('../worker/metrics.js');
  const s = memStore(), t = Date.UTC(2026, 11, 20, 14, 7);
  await recordLive(s, { live: 1, p: 'w' }, t);
  await recordLive(s, { live: 1, p: 'w' }, t + 60e3);
  await recordLive(s, { live: 1, p: 'w' }, Date.UTC(2026, 11, 21, 14, 7)); // ertesi gün aynı saat → aynı kovaya eklenir
  const h = await hourSummary(s);
  assert.deepEqual(h, { h_14: 3 });
});

test('aktif hesap sayısı: yalnız toplam, kişi listesi yok', async () => {
  const { activeAccounts } = await import('../worker/metrics.js');
  const s = memStore(), now = Date.UTC(2026, 11, 21);
  await s.commit([
    { path: 'seen/u1', data: { t: now - 864e5 } },
    { path: 'seen/u2', data: { t: now - 20 * 864e5 } },
    { path: 'seen/u3', data: { t: now - 60 * 864e5 } }
  ]);
  const a = await activeAccounts(s, now);
  assert.deepEqual(a, { d7: 1, d30: 2 });
});
