// FSRS-6 uygulamamızın (js/fsrs.js) başvuru kütüphanesiyle (ts-fsrs 6.0.1, MIT) aynı sonucu verdiğini denetler.
// Beklenen değerler ts-fsrs ile üretildi: [kararlılık, zorluk, %90 hedefle aralık].
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../js/fsrs.js', import.meta.url), 'utf8');
function load() {
  const items = {}, APP = { S: { items, settings: {} }, INT: [0, 1, 2, 4, 7, 14, 30, 90], grade(id, ok) { const it = items[id] || (items[id] = { b: 0, n: 0, e: 0 }); it.n++; if (ok) it.b++; else { it.b = 1; it.e++; } it.l = new Date().toLocaleDateString('sv-SE'); }, save() { } };
  const ctx = { window: { APP }, Math, Date, Object, console }; vm.createContext(ctx); vm.runInContext(src, ctx); return APP;
}
test('FSRS-6 adımları ts-fsrs ile aynı', () => {
  const A = load(), F = A.fsrs;
  const ref = [[2.3065, 2.1181, 2], [10.9643, 2.1112, 11], [3.3253, 7.3922, 3], [0.7183, 9.1281, 1], [1.6792, 9.1142, 2], [7.4523, 8.8034, 7], [12.1017, 9.1909, 12]];
  let st = null;
  [[0, 3], [2, 3], [0, 1], [3, 1], [1, 3], [5, 4], [10, 2]].forEach(([t, g], i) => {
    st = F._step(st, t, g);
    assert.ok(Math.abs(st.s - ref[i][0]) < 1e-3, `adım ${i}: s ${st.s} ≠ ${ref[i][0]}`);
    assert.ok(Math.abs(st.d - ref[i][1]) < 1e-3, `adım ${i}: d ${st.d} ≠ ${ref[i][1]}`);
    assert.equal(F._interval(st.s), ref[i][2]);
  });
});
test('hatırlama eğrisi: t = s iken %90', () => { const A = load(); assert.ok(Math.abs(A.fsrs.R(7, 7) - 0.9) < 1e-6); });
test('A.grade sonrası kart durumu ve tekrar günü', () => {
  const A = load();
  A.gradeAs('w1', 3);
  const it = A.S.items.w1;
  assert.ok(it.s > 2 && it.s < 2.4 && it.fd > 1 && it.l && it.due > it.l);
  A.gradeAs('w2', 1);
  assert.equal(A.fsrs.preview('w2', 1), 0);
  A.S.settings.srs = 'classic'; const before = A.S.items.w1.due; A.grade('w1', true); assert.equal(A.S.items.w1.due, before, 'klasik modda FSRS tekrar gününe dokunmaz');
});
test('zamanı gelmeden doğru cevap planlanmış tekrarı öne çekmez; eski kart klasik kutudan başlar', () => {
  const A = load();
  A.S.items.w1 = { b: 5, n: 6, e: 0, due: '2099-01-01', l: new Date().toLocaleDateString('sv-SE') };
  A.gradeAs('w1', 3);
  assert.equal(A.S.items.w1.due, '2099-01-01');
  assert.ok(A.S.items.w1.s >= 14, 'kutu 5 → ~14 günlük kararlılıktan başlar');
  A.gradeAs('w1', 1);
  assert.ok(A.S.items.w1.due < '2099-01-01', 'unutulan kart yarına gelir');
});
