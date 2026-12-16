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
