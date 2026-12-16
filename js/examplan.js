/* Ronin Gakuen — JLPT sınav programı: sınav tarihi, geri sayım ve programın yetişip yetişmeyeceği.
   Yeni menü maddesi yok: kart Program sayfasının başına ve (hedef JLPT ya da ikisi ise) Bugün sayfasına eklenir.
   JLPT dünyada Temmuz ve Aralık'ın ilk Pazar günü yapılır; her ülke iki dönemde de yapmayabilir. */
(function () {
'use strict';
const A = window.APP; if (!A || !A.V) return;
const V = A.V, esc = A.esc, T = (a, b) => (A.T ? A.T(a, b) : a);
const iso = d => d.toLocaleDateString('sv-SE');
const firstSunday = (y, m) => { const d = new Date(y, m, 1); d.setDate(1 + (7 - d.getDay()) % 7); return d; };
// bugünden sonraki iki sınav günü (Temmuz/Aralık ilk Pazar)
function nextExams() {
  const now = new Date(), y = now.getFullYear(), out = [];
  for (const yy of [y, y + 1, y + 2]) for (const m of [6, 11]) { const d = firstSunday(yy, m); if (iso(d) >= iso(now)) out.push(iso(d)); }
  return out.slice(0, 2);
}
const fmtD = s => new Date(s + 'T12:00:00').toLocaleDateString(A.lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
const ex = () => (A.S.settings && A.S.settings.jlptExam) || null;
const lvl = () => (A.S.settings && A.S.settings.level) || 'N5';
const daysTo = s => Math.round((new Date(s + 'T12:00:00') - new Date(iso(new Date()) + 'T12:00:00')) / 864e5);
// programda kalan gün sayısı (seviyenin programı yüklüyse)
function remaining(L) {
  try {
    if (L === 'N5') { const n = (A.PLAN || []).length; return n ? { left: n - A.currentDay(), total: n } : null; }
    const P = A.lvPlan && A.lvPlan(L); if (!P) return null;
    return { left: P.plan.length - A.lvPlanCurrent(L), total: P.plan.length };
  } catch (e) { return null; }
}
function pace(e) {
  const d = daysTo(e.d), L = e.L || lvl(), R = remaining(L);
  if (d < 0) return `<p class="sm">${T('Sınav tarihi geçti. Yeni dönemi seç.', 'The exam date has passed. Pick the next session.')}</p>`;
  if (!R) return '';
  const mins = +(A.S.settings.minutes || 60);
  if (R.left <= 0) return `<p class="sm">✅ ${T(`${L} programını bitirdin. Kalan ${d} günde haftada 1–2 deneme sınavı çöz ve zayıf noktalarını tekrar et.`, `You finished the ${L} plan. In the remaining ${d} days take 1–2 practice exams a week and review weak spots.`)}</p>`;
  const r = R.left / Math.max(1, d);
  if (r <= 0.8) return `<p class="sm">🟢 ${T(`Rahat yetişir: programda ${R.left} gün kaldı, sınava ${d} gün var. Programı bitirince kalan ~${d - R.left} günü deneme sınavlarına ve tekrara ayır.`, `On track: ${R.left} plan days left, ${d} days to the exam. Use the spare ~${d - R.left} days for practice exams and review.`)}</p>`;
  if (r <= 1) return `<p class="sm">🟡 ${T(`Tam yetişir: programda ${R.left} gün kaldı, sınava ${d} gün var. Her gün bir program günü bitir, gün atlama.`, `Just enough: ${R.left} plan days left, ${d} days to the exam. Finish one plan day every day.`)}</p>`;
  const need = Math.ceil(r * 10) / 10, sug = Math.min(180, Math.ceil(mins * r / 15) * 15);
  return `<p class="sm">🔴 ${T(`Bu hızla yetişmez: programda ${R.left} gün kaldı, sınava ${d} gün var. Günde ~${need.toLocaleString('tr')} program günü bitirmen gerekir. Günlük süreni ${mins} dakikadan ~${sug} dakikaya çıkar ya da bir sonraki sınav dönemini seç.`, `Not on track: ${R.left} plan days left, ${d} days to go. You'd need ~${need} plan days a day: raise your daily time from ${mins} to ~${sug} min, or pick the next session.`)}</p>`;
}
function tips(d) {
  const w = Math.floor(d / 7);
  const t = w > 8 ? T('Şimdi: programı her gün ilerlet, yeni kelime ve kanjiyi destelerinle pekiştir.', 'Now: move the plan forward daily and reinforce new words in your decks.')
    : w > 4 ? T('Son 2 ay: haftada 1 deneme sınavı çöz, sonuç raporundaki zayıf bölüme o hafta ağırlık ver.', 'Last 2 months: one practice exam a week; focus that week on the weakest section in your report.')
      : w > 1 ? T('Son haftalar: haftada 2 deneme sınavı, her gün Zayıf noktalar tekrarı, dinlemeyi süreli çalış.', 'Final weeks: two practice exams a week, daily weak-spot review, timed listening.')
        : T('Son hafta: yeni konu yok. Hafif tekrar, bir deneme sınavı, sınav günü saatine göre uyku düzeni.', 'Final week: nothing new. Light review, one practice exam, sleep on exam-day schedule.');
  return `<p class="sm" style="margin:6px 0 0">📌 ${t}</p><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><a class="btn sm" href="#mock-exam">${T('Deneme sınavı', 'Practice exam')}</a><a class="btn sm" href="#weak-spots">${T('Zayıf noktalar', 'Weak spots')}</a></div>`;
}
function card(compact) {
  const e = ex(), opts = nextExams();
  const sel = `<label class="sm">${T('Sınav tarihim', 'My exam date')} <select data-jx>
    <option value="">${T('Seçilmedi', 'Not set')}</option>${opts.map(d => `<option value="${d}" ${e && e.d === d ? 'selected' : ''}>${esc(fmtD(d))}</option>`).join('')}
    ${e && !opts.includes(e.d) ? `<option value="${e.d}" selected>${esc(fmtD(e.d))}</option>` : ''}<option value="custom">${T('Başka tarih…', 'Other date…')}</option></select></label>
    <label class="sm">${T('Seviye', 'Level')} <select data-jxl>${['N5', 'N4', 'N3', 'N2', 'N1'].map(L => `<option ${((e && e.L) || A.S.settings.jlptExamL || lvl()) === L ? 'selected' : ''}>${L}</option>`).join('')}</select></label>`;
  if (!e) return compact ? '' : `<section class="card rg-jx"><b>🎯 ${T('JLPT sınav programı', 'JLPT exam plan')}</b><p class="sm muted" style="margin:4px 0 8px">${T('Sınav tarihini seç: kalan günü sayalım, programın yetişip yetişmediğini ve son haftalarda ne yapacağını gösterelim. JLPT Temmuz ve Aralık\'ın ilk Pazar günü yapılır; Türkiye\'de hangi dönemde yapıldığını Japonya Vakfı\'ndan kontrol et.', 'Pick your exam date: we count down, check whether the plan fits and show what to do in the final weeks. The JLPT is held on the first Sunday of July and December; check which sessions run in your country.')}</p><div class="row" style="gap:8px;flex-wrap:wrap">${sel}</div></section>`;
  const d = daysTo(e.d);
  return `<section class="card rg-jx"><div class="rg-jx-h"><b>🎯 JLPT ${esc(e.L || lvl())}</b><span class="rg-jx-n">${d >= 0 ? T(`${d} gün kaldı`, `${d} days left`) : T('geçti', 'passed')}</span></div>
    <p class="sm muted" style="margin:2px 0 6px">${esc(fmtD(e.d))}</p>${pace(e)}${compact ? `<a class="btn sm" href="#program">${T('Programa git', 'Open plan')}</a>` : tips(Math.max(0, d)) + `<details class="sm" style="margin-top:8px"><summary>${T('Tarihi değiştir', 'Change date')}</summary><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">${sel}</div></details>`}</section>`;
}
document.addEventListener('change', ev => {
  const s = ev.target.closest('[data-jx],[data-jxl]'); if (!s) return;
  A.S.settings = A.S.settings || {}; const cur = ex() || {};
  if (s.matches('[data-jxl]')) { if (cur.d) A.S.settings.jlptExam = Object.assign({}, cur, { L: s.value }); else A.S.settings.jlptExamL = s.value; A.save(); A.route(); return; }
  let v = s.value;
  if (v === 'custom') { const inp = document.createElement('input'); inp.type = 'date'; inp.min = iso(new Date()); inp.className = 'sm'; inp.setAttribute('aria-label', T('Sınav tarihi', 'Exam date')); s.closest('label').after(inp); inp.focus(); inp.onchange = () => { if (inp.value) { A.S.settings.jlptExam = { d: inp.value, L: cur.L || A.S.settings.jlptExamL || lvl() }; A.save(); A.route(); } }; return; }
  if (!v) delete A.S.settings.jlptExam; else A.S.settings.jlptExam = { d: v, L: cur.L || A.S.settings.jlptExamL || lvl() };
  A.save(); A.route();
});
A.jlptExamCard = card;
const add = (h, c) => c ? h.replace(/(<\/section>)/, '$1' + c) : h;
// Program sayfası (N5 ve N4–N1): başlığın hemen altına tam kart
if (V.program) { const h0 = V.program.html; V.program.html = function (a) { const h = h0.call(this, a); try { const c = card(false); return h.includes('</section>') ? add(h, c) : c + h; } catch (e) { return h; } }; }
if (A.lvViews && A.lvViews.program) { const p0 = A.lvViews.program; A.lvViews.program = L => { const h = p0(L); try { return add(h, card(false)); } catch (e) { return h; } }; }
// Bugün: hedef JLPT ya da ikisi ise ve tarih seçildiyse kısa kart
const goal = () => (A.S.settings && A.S.settings.goal) || 'both';
const addToday = h => { try { if (goal() === 'natural' || !ex()) return h; const c = card(true); const k = h.indexOf('hub-prog'), i = h.indexOf('</section>', Math.max(0, k)); return i >= 0 ? h.slice(0, i + 10) + c + h.slice(i + 10) : h + c; } catch (e) { return h; } };
if (V.bugun) { const b0 = V.bugun.html; V.bugun.html = function (a) { return addToday(b0.call(this, a)); }; }
if (A.lvViews && A.lvViews.today) { const t0 = A.lvViews.today; A.lvViews.today = L => addToday(t0(L)); }
})();
