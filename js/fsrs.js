/* Ronin Gakuen — öğrenme algoritması: FSRS-6 (Free Spaced Repetition Scheduler)
   Anki'nin 23.10'dan beri kullandığı, açık kaynak (MIT) bellek modeli. Her kart için iki sayı tutulur:
   - s (kararlılık, gün): hatırlama olasılığının %90'a düştüğü süre
   - d (zorluk, 1–10)
   Bir sonraki tekrar, hatırlama olasılığı öğrencinin hedefine (varsayılan %90) düştüğü güne konur. Böylece kolay kartlar
   gittikçe seyrek, zor kartlar sık gelir; ezber yükü aynı başarı için klasik kutu sistemine göre belirgin biçimde azalır.
   Formüller ve varsayılan ağırlıklar: open-spaced-repetition/ts-fsrs 6.0.1 (MIT) — burada bağımlılık eklemeden yeniden yazıldı.
   Uygulamadaki her A.grade(id, ok) çağrısı (dersler, testler, desteler) bu modeli günceller. Klasik kutu (b) ve ustalık
   sayacı aynen sürer (başarımlar, "öğrenildi" işareti onlara bakar); FSRS yalnız bir sonraki tekrar gününü (due) belirler.
   Ayarlar: A.S.settings.srs = 'fsrs' (varsayılan) | 'classic'; A.S.settings.ret = hedef hatırlama (0.80–0.97). */
(function () {
'use strict';
const A = window.APP; if (!A || !A.grade) return;
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const S_MIN = 0.001, S_MAX = 36500, MAX_IVL = 3650;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const DECAY = -W[20], FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
const today = () => new Date().toLocaleDateString('sv-SE');
const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return t.toLocaleDateString('sv-SE'); };
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);

// --- model ---
const R = (t, s) => Math.pow(1 + FACTOR * t / s, DECAY);                       // hatırlama olasılığı
const initS = g => clamp(W[g - 1], S_MIN, S_MAX);
const initD = g => W[4] - Math.exp((g - 1) * W[5]) + 1;
const nextD = (d, g) => { const dd = -W[6] * (g - 3), nd = d + dd * (10 - d) / 9; return clamp(W[7] * initD(4) + (1 - W[7]) * nd, 1, 10); };
const recallS = (d, s, r, g) => clamp(s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp((1 - r) * W[10]) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1)), S_MIN, S_MAX);
const forgetS = (d, s, r) => clamp(W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - r) * W[14]), S_MIN, S_MAX);
const shortS = (s, g) => { const inc = Math.pow(s, -W[19]) * Math.exp(W[17] * (g - 3 + W[18])); return clamp(s * (g >= 2 ? Math.max(inc, 1) : inc), S_MIN, S_MAX); };
function step(st, t, g) {
  if (!st || !st.s) return { s: initS(g), d: clamp(initD(g), 1, 10) };
  const { s, d } = st, r = R(t, s);
  let ns;
  if (t === 0) ns = shortS(s, g);
  else if (g === 1) ns = clamp(s / Math.exp(W[17] * W[18]), S_MIN, forgetS(d, s, r));
  else ns = recallS(d, s, r, g);
  return { s: ns, d: nextD(d, g) };
}
const ret = () => { const x = +(A.S.settings && A.S.settings.ret); return x >= 0.7 && x <= 0.99 ? x : 0.9; };
const interval = s => clamp(Math.round(s / FACTOR * (Math.pow(ret(), 1 / DECAY) - 1)), 1, MAX_IVL);
// küçük, kimliğe bağlı sapma: aynı gün eklenen kartlar hep aynı güne yığılmasın
const fuzz = (id, ivl) => { if (ivl < 3) return ivl; let h = 0; for (const c of id + today()) h = (h * 31 + c.charCodeAt(0)) | 0; const f = ((h >>> 0) % 1000) / 1000 - 0.5; return Math.max(2, Math.round(ivl * (1 + f * 0.1))); };
const on = () => !A.S.settings || A.S.settings.srs !== 'classic';
const INT = A.INT || [0, 1, 2, 4, 7, 14, 30, 90];
// FSRS'e geçmeden önce çalışılmış kartın başlangıç durumu: klasik kutudan ve hata oranından tahmin
function boot(it) {
  const b = Math.max(1, it.b || 1), n = Math.max(1, it.n || 1), e = it.e || 0;
  return { s: Math.max(0.5, INT[Math.min(b, INT.length - 1)] || 1), d: clamp(4 + e / n * 6 + Math.min(e, 4) * 0.5, 1, 10) };
}
function current(it, d0) {
  if (!it || !(it.n > 0)) return null;
  if (it.s) return { s: it.s, d: it.fd || 5, t: it.l ? Math.max(0, dayDiff(it.l, d0)) : 0 };
  const st = boot(it); return Object.assign(st, { t: it.l ? Math.max(0, dayDiff(it.l, d0)) : 0 });
}
// --- A.grade'e bağlanma: önce klasik işlem (kutu, hata sayısı, istatistik), sonra FSRS bir sonraki günü belirler ---
let pending = null;
A.gradeAs = (id, g) => { pending = clamp(g | 0, 1, 4); try { A.grade(id, g > 1); } finally { pending = null; } };
const g0 = A.grade;
A.grade = function (id, ok) {
  const d0 = today(), before = A.S.items[id] ? Object.assign({}, A.S.items[id]) : null;
  const g = pending || (ok ? 3 : 1);
  g0(id, ok);
  const it = A.S.items[id]; if (!it) return;
  const prev = before && before.n > 0 ? current(before, d0) : null;
  const ns = step(prev, prev ? prev.t : 0, g);
  it.s = +ns.s.toFixed(2) || 0.01; it.fd = +ns.d.toFixed(2); delete it.lr; delete it.rt; // son tekrar günü zaten it.l'de (kayıt boyutu küçük kalsın)
  if (on()) {
    let due = addDays(d0, g === 1 ? 1 : fuzz(id, interval(it.s)));
    // zamanı gelmeden doğru cevaplanan kart (ör. ders içinde) planlanmış tekrarını öne çekmesin
    if (g > 1 && before && before.due && before.due > due) due = before.due;
    it.due = due; if (it.b < 1) it.b = 1;
  }
  if (A.save) A.save();
};
// --- dışarıya açık yardımcılar (desteler, istatistik) ---
A.fsrs = {
  on, ret, R,
  // şu anki hatırlama olasılığı (0–1), hiç çalışılmamışsa null
  recall(id) { const it = A.S.items[id], c = current(it, today()); return c ? R(c.t, c.s) : null; },
  // g notu verilirse kaç gün sonra tekrar gelir (önizleme; 1 = yarın, 0 = bu oturumda tekrar)
  preview(id, g) {
    const it = A.S.items[id], d0 = today(), c = current(it, d0);
    const st = step(c, c ? c.t : 0, g);
    return g === 1 ? 0 : interval(st.s);
  },
  stability: id => { const it = A.S.items[id]; return it && it.s ? it.s : (it && it.n ? boot(it).s : 0); },
  difficulty: id => { const it = A.S.items[id]; return it && it.fd ? it.fd : null; },
  W, _step: step, _interval: interval
};
A.fmtIvl = n => n <= 0 ? (A.T ? A.T('birazdan', 'soon') : 'birazdan') : n === 1 ? (A.T ? A.T('yarın', '1 d') : 'yarın') : n < 31 ? n + (A.T ? A.T(' gün', ' d') : ' gün') : n < 365 ? Math.round(n / 30) + (A.T ? A.T(' ay', ' mo') : ' ay') : (n / 365).toFixed(1).replace(/\.0$/, '') + (A.T ? A.T(' yıl', ' y') : ' yıl');
})();
