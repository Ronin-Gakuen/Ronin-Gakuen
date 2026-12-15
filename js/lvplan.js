/* Ronin Gakuen — N4–N1 haftalık çalışma programları (N5'teki 12 haftalık programın karşılığı)
   Rotalar: #program (aktif seviye N4–N1 ise) = #lv-n4-program · gün ayrıntısı #lv-n4-program-<gün no>
   Program, seviyenin kendi içeriğinden (gramer dersleri, kelime ve kanji listeleri, okuma metinleri, diyaloglar,
   JLPT biçimli deneme) her açılışta aynı biçimde kurulur; ilerleme A.S.lv[L].days / .cur / .wk içinde tutulur.

   Hafta sayıları (öğrenme haftası + final haftası):
     N4 16 · N3 26 · N2 36 · N1 48
   Dayanak:
   - JLEC (日本語教育センター) "JLPT Study Hour Comparison Data 2010–2015": kanji geçmişi olmayan öğrenciler için
     toplam çalışma saati N5 325–600, N4 575–1000, N3 950–1700, N2 1600–2800, N1 3000–4800. Seviyeler arası artış
     N4 ~250–400, N3 ~375–700, N2 ~650–1100, N1 ~1400–2000 saat. Hafta sayıları bu sırayı ve N4→N3 oranını
     (~1,5–1,75×) izler; N2 ve N1'de oran, günlük yeni öğe yükü makul kalacak biçimde (günde ~10–18 kelime,
     ~2–6 kanji) içerik hızıyla sınırlandı.
   - Uygulamanın kendi içeriği: kelime/kanji listeleri, ders, okuma ve dinleme sayıları (aşağıda hesaplanır).
   Günde 60 dk ile program N4 ~110, N3 ~180, N2 ~250, N1 ~335 saat eder; araştırmadaki saatlere ulaşmak için
   programın dışında okuma/dinleme yapılması gerektiği program sayfasında açıkça yazılır. */
(function () {
'use strict';
const A = window.APP, V = A.V, views = A.lvViews;
if (!views) return;
const { $, $$, esc, shuffle, sample, ITEM, today } = A;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const lo = L => L.toLowerCase();

// öğrenme haftası sayısı (son hafta: final denemesi ayrıca eklenir)
const WEEKS = { N4: 16, N3: 26, N2: 36, N1: 48 };
// JLEC 2010–2015, kanji geçmişi olmayanlar: [önceki seviyeden artış alt–üst, toplam alt–üst] saat
const HOURS = { N4: [250, 400, 575, 1000], N3: [375, 700, 950, 1700], N2: [650, 1100, 1600, 2800], N1: [1400, 2000, 3000, 4800] };
const DAYS = [['Pazartesi', 'Monday'], ['Salı', 'Tuesday'], ['Çarşamba', 'Wednesday'], ['Perşembe', 'Thursday'], ['Cuma', 'Friday'], ['Cumartesi', 'Saturday'], ['Pazar', 'Sunday']];
const dayName = d => T(...DAYS[d]);
const WEEK_PASS = 70;
A.LV_PLAN_WEEKS = WEEKS; A.LV_PLAN_HOURS = HOURS;

/* ---------- programı kur ---------- */
const CACHE = {};
const split = (arr, n) => { const out = [...Array(n)].map(() => []); arr.forEach((x, i) => out[Math.floor(i * n / arr.length)].push(x)); return out; };
function build(L) {
  if (CACHE[L]) return CACHE[L];
  const D = JD.lv[L], W = WEEKS[L];
  // kanji: sıklık sırasına göre (sık kullanılan önce), haftalara eşit dağıt
  const kan = D.kanji.slice().sort((a, b) => (a.freq || 9999) - (b.freq || 9999)).map(k => k.k).filter(c => ITEM['kj:' + c]);
  const kWeek = {}; const kByW = split(kan, W); kByW.forEach((ks, w) => ks.forEach(c => kWeek[c] = w));
  // kelime: içindeki bu seviye kanjilerinin en geç öğretildiği haftadan önce gelmesin
  const okW = v => ITEM[v.id] && !/^〜|〜$/.test(v.w);
  const words = D.vocab.filter(okW).map((v, i) => ({ id: v.id, i, k: Math.max(-1, ...[...v.w].map(c => kWeek[c] === undefined ? -1 : kWeek[c])) }));
  words.sort((a, b) => a.k - b.k || a.i - b.i);
  const per = Math.ceil(words.length / W), wByW = [...Array(W)].map(() => []);
  let wk = 0;
  for (const x of words) { while (wk < W - 1 && (wByW[wk].length >= per)) wk++; wByW[Math.max(wk, Math.min(W - 1, x.k))].push(x.id); }
  // gramer dersleri: haftalara eşit aralıkla
  const lesW = [...Array(W)].map(() => []); D.lesOrder.forEach((id, j) => lesW[Math.floor(j * W / D.lesOrder.length)].push(id));
  // okuma: ek okuma kütüphanesi + uzun okuma (ortaya), Çarşambalara
  const rx = (A.readXList ? A.readXList(L) : []).map(x => ({ id: x.id, href: '#reading-' + x.id, title: x.title, x: 1 }));
  const long = D.read.map(r => ({ id: r.id, href: `#lv-${lo(L)}-reading-${r.id}`, title: r.title, long: 1 }));
  const texts = rx.slice(); texts.splice(Math.floor(rx.length / 2), 0, ...long);
  const rdW = [...Array(W)].map(() => []); texts.forEach((t, j) => rdW[Math.floor(j * W / texts.length)].push(t));
  // diyaloglar: Cumalara eşit aralıkla; diğer Cumalar cümle dinleme pratiği
  const lsW = {}; D.listen.forEach((d, j) => { lsW[Math.floor((j + 0.5) * W / D.listen.length)] = d.id; });
  const plan = [];
  for (let w = 0; w < W; w++) {
    const wd = split(wByW[w], 5), ks = split(kByW[w], 2), ls = lesW[w];
    const base = (d, type, o) => plan.push(Object.assign({ L, w: w + 1, d, day: dayName(d), type, words: [], kanji: [], les: [], rd: [] }, o));
    base(0, ls.length ? 'ders' : 'kelime', { les: ls.slice(0, 1), words: wd[0] });
    base(1, 'kanji', { kanji: ks[0], words: wd[1] });
    base(2, rdW[w].length ? 'okuma' : 'kelime', { rd: rdW[w], words: wd[2] });
    base(3, ls.length > 1 ? 'ders' : 'kanji', { les: ls.slice(1), kanji: ks[1], words: wd[3] });
    base(4, 'dinleme', { ls: lsW[w] || null, words: wd[4] });
    base(5, 'hafta', {});
    base(6, 'tekrar', {});
  }
  plan.push({ L, w: W + 1, d: 0, day: '—', type: 'deneme', words: [], kanji: [], les: [], rd: [] });
  plan.forEach((p, i) => p.i = i);
  const weekOf = w => plan.filter(p => p.w === w);
  const res = { plan, W, weekOf, stats: { words: words.length, kanji: kan.length, les: D.lesOrder.length, texts: texts.length, listen: D.listen.length } };
  return (CACHE[L] = res);
}
A.lvPlan = L => (JD.lv && JD.lv[L] && JD.lv[L].byId ? build(L) : null);

/* ---------- ilerleme ---------- */
const lvS = L => A.S.lv[L];
const dayRec = (L, i) => { const s = lvS(L); s.days = s.days || {}; return s.days[i] || (s.days[i] = { start: today(), b: {} }); };
const lesOk = (L, id) => !!(lvS(L).les[id] && lvS(L).les[id].p >= 80);
const rdOk = (L, t) => t.x ? !!(A.S.rx || {})[t.id] : !!lvS(L).rd[t.id];
const weekOk = (L, w) => !!((lvS(L).wk || {})[w] && lvS(L).wk[w].pass);
const mockDone = L => (lvS(L).jmock || []).length > 0 || (lvS(L).mock || []).length > 0;
const blkDone = (L, i, k) => { const d = (lvS(L).days || {})[i]; return !!(d && d.b && d.b[k]); };
function markBlock(L, i, k) { const d = dayRec(L, i); d.b = d.b || {}; d.b[k] = today(); if (dayDone(L, i) && !d.done) d.done = today(); A.save(); }

// günün blokları (60 dk şablonu; kullanıcının günlük hedefine göre ölçeklenir)
function blocks(L, i) {
  const P = build(L), p = P.plan[i], f = (A.S.settings.minutes || 60) / 60, m = x => Math.max(2, Math.round(x * f));
  const due = dueOf(L).length, lv = lo(L), out = [];
  const rev = mins => ({ k: 'rev', min: m(mins), t: T('Tekrar', 'Review'), d: T(`Günü gelen ${due} ${L} öğesi`, `${due} ${L} items due`), done: () => blkDone(L, i, 'rev') });
  if (p.type === 'deneme') return [{ k: 'main', min: m(165), t: T(`${L} JLPT biçimli deneme sınavı`, `${L} JLPT-format practice exam`), d: T('Resmî süre ve bölüm düzeniyle; sonuç tahmini puan olarak kaydedilir', 'Official timing and section order; an estimated score is saved'), href: `#lv-${lv}-exam`, done: () => mockDone(L) }];
  if (p.type === 'hafta') return [rev(10),
    { k: 'main', min: m(45), t: T(`${p.w}. hafta sınavı`, `Week ${p.w} exam`), d: T(`Bu haftanın kelime, kanji, gramer ve okumasından · geçme %${WEEK_PASS}`, `This week's words, kanji, grammar and reading · pass ${WEEK_PASS}%`), run: 'week', done: () => weekOk(L, p.w) },
    { k: 'weak', min: m(5), t: T('Yanlışları tekrar', 'Redo mistakes'), d: T('En çok yanlış yapılan öğeler', 'Your most-missed items'), run: 'weak', done: () => blkDone(L, i, 'weak') }];
  if (p.type === 'tekrar') return [rev(20),
    { k: 'weak', min: m(20), t: T('Eksik konular', 'Weak spots'), d: T('Bu seviyede en çok yanlış yaptığın kelime, kanji ve gramer', 'Your weakest words, kanji and grammar at this level'), run: 'weak', done: () => blkDone(L, i, 'weak') },
    { k: 'retake', min: m(15), t: T('Geçilemeyen dersler', 'Unpassed lessons'), d: retakeTxt(L, p.w), href: `#lv-${lv}`, done: () => blkDone(L, i, 'retake') || !unpassed(L, p.w).length },
    { k: 'quiz', min: m(5), t: T('Günlük sınav', 'Daily quiz'), d: T('Haftanın konularından 8 karışık soru', '8 mixed questions from this week'), run: 'quiz', done: () => blkDone(L, i, 'quiz') }];
  out.push(rev(10));
  p.les.forEach(id => out.push({ k: 'les:' + id, min: m(+JD.lv[L].les[id].mins || 20), t: T('Gramer dersi', 'Grammar lesson'), d: JD.lv[L].les[id].title + T(' · alıştırma ≥ %80', ' · practice ≥ 80%'), href: `#lv-${lv}-lesson-${id}`, main: 1, done: () => lesOk(L, id) }));
  if (p.kanji.length) out.push({ k: 'kanji', min: m(Math.min(20, 6 + p.kanji.length)), t: T(`Yeni kanji (${p.kanji.length})`, `New kanji (${p.kanji.length})`), d: p.kanji.join(' '), jp: 1, run: 'kanji', main: p.type === 'kanji' ? 1 : 0, done: () => blkDone(L, i, 'kanji') });
  p.rd.forEach(t => out.push({ k: 'rd:' + t.id, min: m(t.long ? 20 : 12), t: t.long ? T('Uzun okuma', 'Long reading') : T('Okuma', 'Reading'), d: t.title, href: t.href, main: 1, done: () => rdOk(L, t) }));
  if (p.type === 'dinleme') {
    const d = p.ls && JD.lv[L].listen.find(x => x.id === p.ls);
    out.push(d ? { k: 'ls', min: m(20), t: T('Dinleme ve konuşma', 'Listening and speaking'), d: d.title, href: `#lv-${lv}-listening-${d.id}`, main: 1, done: () => !!lvS(L).ls[d.id] || blkDone(L, i, 'ls') }
      : { k: 'ls', min: m(15), t: T('Cümle dinleme', 'Sentence listening'), d: T('Bu güne kadarki kelimelerin örnek cümlelerinden 10 soru', '10 questions from example sentences of words so far'), run: 'listen', main: 1, done: () => blkDone(L, i, 'ls') });
  }
  if (p.words.length) out.push({ k: 'voc', min: m(Math.min(20, 5 + p.words.length)), t: T(`Yeni kelimeler (${p.words.length})`, `New words (${p.words.length})`), d: p.words.slice(0, 6).map(id => ITEM[id].w).join('、') + (p.words.length > 6 ? '…' : ''), jp: 1, run: 'voc', main: p.type === 'kelime' ? 1 : 0, done: () => blkDone(L, i, 'voc') });
  out.push({ k: 'quiz', min: m(5), t: T('Günlük sınav', 'Daily quiz'), d: T('8 karışık soru (bugünkü konu + tekrar)', '8 mixed questions (today + review)'), run: 'quiz', done: () => blkDone(L, i, 'quiz') });
  return out;
}
const dueOf = L => A.dueIds().filter(id => ITEM[id] && ITEM[id].lv === L);
const unpassed = (L, w) => build(L).plan.filter(p => p.w <= w).flatMap(p => p.les).filter(id => !lesOk(L, id));
const retakeTxt = (L, w) => { const u = unpassed(L, w); return u.length ? T(`%80 altında kalan ${u.length} ders: `, `${u.length} lessons below 80%: `) + u.slice(0, 3).map(id => JD.lv[L].les[id].title).join(', ') : T('Bütün dersler geçildi', 'All lessons passed'); };
// günün bitmesi için gereken bloklar (N5'teki gibi): normal günlerde tekrar dışındaki tüm içerik + günlük sınav;
// hafta sınavı gününde sınav, tekrar gününde tekrar + eksik konular, finalde deneme
function required(L, i) {
  const p = build(L).plan[i], bs = blocks(L, i);
  if (p.type === 'hafta' || p.type === 'deneme') return bs.filter(b => b.k === 'main');
  if (p.type === 'tekrar') return bs.filter(b => b.k === 'rev' || b.k === 'weak');
  return bs.filter(b => b.k !== 'rev');
}
function dayDone(L, i) { return required(L, i).every(b => b.done()); }
function currentDay(L) {
  const P = build(L), s = lvS(L); let i = s.cur || 0;
  while (i < P.plan.length - 1 && dayDone(L, i) && s.days[i] && s.days[i].done && s.days[i].done < today()) i++;
  if (i !== s.cur) { s.cur = i; A.save(); }
  dayRec(L, i); return i;
}
A.lvPlanCurrent = L => (A.lvPlan(L) ? currentDay(L) : null);
function dayTitle(L, p) {
  const D = JD.lv[L];
  if (p.type === 'ders') return `${T('Gramer', 'Grammar')}: ${p.les.map(id => D.les[id].title).join(' · ')}`;
  if (p.type === 'okuma') return `${T('Okuma', 'Reading')}: ${p.rd.map(t => t.title).join(' · ')}`;
  if (p.type === 'dinleme') { const d = p.ls && D.listen.find(x => x.id === p.ls); return d ? `${T('Dinleme', 'Listening')}: ${d.title}` : T('Dinleme: cümle dinleme pratiği', 'Listening: sentence practice'); }
  if (p.type === 'kanji') return `${T('Kanji', 'Kanji')}: ${p.kanji.slice(0, 8).join(' ')}${p.kanji.length > 8 ? '…' : ''}`;
  if (p.type === 'kelime') return T(`Kelime günü (${p.words.length} kelime)`, `Vocabulary day (${p.words.length} words)`);
  if (p.type === 'hafta') return T(`${p.w}. hafta sınavı`, `Week ${p.w} exam`);
  if (p.type === 'tekrar') return T(`${p.w}. hafta tekrarı ve eksik konular`, `Week ${p.w} review and gaps`);
  return T(`JLPT ${L} deneme sınavı`, `JLPT ${L} practice exam`);
}
A.lvDayTitle = (L, i) => dayTitle(L, build(L).plan[i]);
// Bugün merkezi (js/hub.js) için: günün blokları, gerekli bloklar ve blok çalıştırma (dönüş adresi verilebilir)
A.lvPlanDay = (L, i) => ({ p: build(L).plan[i], W: build(L).W, blocks: blocks(L, i), required: required(L, i).map(b => b.k), done: dayDone(L, i), title: dayTitle(L, build(L).plan[i]) });
A.lvRunBlock = (L, i, k, back) => runBlock(L, i, k, back);
A.lvMarkBlock = (L, i, k) => markBlock(L, i, k);
A.lvAdvanceDay = L => { const P = build(L), s = lvS(L); if (dayDone(L, s.cur) && s.cur < P.plan.length - 1) { s.cur++; dayRec(L, s.cur); A.save(); } };

/* ---------- blokları çalıştır ---------- */
function weekPool(L, w) { const ps = build(L).weekOf(w); return { words: ps.flatMap(p => p.words), kanji: ps.flatMap(p => p.kanji).map(c => 'kj:' + c), les: ps.flatMap(p => p.les), rd: ps.flatMap(p => p.rd) }; }
function runBlock(L, i, k, back0) {
  const P = build(L), p = P.plan[i], back = back0 || `#lv-${lo(L)}-program-${i + 1}`, f = (A.S.settings.minutes || 60) / 60;
  const fin = key => r => { if (!r.aborted) markBlock(L, i, key); return null; };
  const dojo = (ids, title, key) => A.dojo ? A.dojo(A.dojoItems(ids), { title, back, backLabel: back0 ? T('Bugün\'e dön', 'Back to Today') : T('Programa dön', 'Back to the plan'), onDone: () => { markBlock(L, i, key); return null; } })
    : A.startSession(ids.map(id => ITEM[id].kind === 'kanji' ? A.qKanji(id) : A.qWord(id)), { title, back, onDone: fin(key) });
  if (k === 'rev') { const ids = dueOf(L).slice(0, Math.round(30 * f)); if (!ids.length) { markBlock(L, i, 'rev'); A.toast(T('Bugün tekrar zamanı gelen öğe yok — blok tamamlandı', 'Nothing due today — block done')); return A.route(); } return A.startSession(ids.map(id => A.qFor(id)), { title: T('Günün tekrarı', "Today's review"), back, onDone: fin('rev') }); }
  if (k === 'voc') return dojo(p.words, T('Günün kelimeleri', "Today's words"), 'voc');
  if (k === 'kanji') return dojo(p.kanji.map(c => 'kj:' + c), T('Günün kanjileri', "Today's kanji"), 'kanji');
  if (k === 'weak') {
    const ids = Object.entries(A.S.items).filter(([id, it]) => ITEM[id] && ITEM[id].lv === L && ['kanji', 'word', 'gram'].includes(ITEM[id].kind) && (it.e >= 2 || it.b <= 1)).sort((a, b) => b[1].e - a[1].e).map(x => x[0]).slice(0, Math.round(25 * f));
    if (!ids.length) { markBlock(L, i, 'weak'); A.toast(T('Zayıf öğe yok — blok tamamlandı', 'No weak items — block done')); return A.route(); }
    return A.startSession(ids.map(id => A.qFor(id)), { title: T('Eksik konular', 'Weak spots'), back, onDone: fin('weak') });
  }
  if (k === 'retake') { markBlock(L, i, 'retake'); const u = unpassed(L, p.w); location.hash = u.length ? `#lv-${lo(L)}-lesson-${u[0]}` : `#lv-${lo(L)}`; return; }
  if (k === 'quiz') {
    const pool = p.type === 'tekrar' ? weekPool(L, p.w) : { words: p.words, kanji: p.kanji.map(c => 'kj:' + c), les: p.les.length ? p.les : weekPool(L, p.w).les };
    const qs = [];
    sample(pool.les.flatMap(id => JD.lv[L].les[id].quiz.map((_, n) => `q:${id}:${n}`)), 3).forEach(id => qs.push(A.qGram(id)));
    sample(pool.words, 3).forEach(id => qs.push(A.qWord(id)));
    sample(pool.kanji, 1).forEach(id => qs.push(A.qKanji(id)));
    sample(dueOf(L).filter(id => !pool.words.includes(id)), 8 - qs.length).forEach(id => qs.push(A.qFor(id)));
    if (qs.length < 8) sample(weekPool(L, p.w).words.filter(id => !pool.words.includes(id)), 8 - qs.length).forEach(id => qs.push(A.qWord(id)));
    return A.startSession(shuffle(qs.filter(Boolean)), { title: T('Günlük sınav', 'Daily quiz'), mode: 'quiz', back, onDone: fin('quiz') });
  }
  if (k === 'listen') {
    const seen = new Set(P.plan.filter(x => x.i <= i).flatMap(x => x.words));
    const pool = [...seen].map(id => ITEM[id]).filter(v => v && v.ex && v.et && A.plain(String(v.ex)).length >= 6 && A.plain(String(v.ex)).length <= 40);
    if (!A.canSpeak()) { markBlock(L, i, 'ls'); A.toast(T('Bu cihazda Japonca ses yok; dinleme bloğu atlandı', 'No Japanese voice on this device; listening skipped')); return A.route(); }
    if (pool.length < 4) { markBlock(L, i, 'ls'); A.toast(T('Yeterli örnek cümle yok — blok tamamlandı', 'Not enough sentences — block done')); return A.route(); }
    const qs = sample(pool, 10).map(v => ({ id: null, area: 'ls', glyph: '🔊', prompt: T('Duyduğun cümlenin anlamı ne?', 'What does the sentence mean?'), opts: shuffle([v.et, ...sample(pool.filter(o => o !== v && o.et !== v.et), 3).map(o => o.et)]), ans: v.et, say: v.ex, listen: true,
      after: `<div class="jp" lang="ja" style="font-size:20px">${A.fmt(v.ex)}</div><div class="muted">${esc(v.et)}</div>` }));
    return A.startSession(qs, { title: T('Cümle dinleme', 'Sentence listening'), back, onDone: fin('ls') });
  }
  if (k === 'week') {
    const pool = weekPool(L, p.w), qs = [];
    sample(pool.words, 10).forEach((id, n) => qs.push(Object.assign(A.qWord(id, ['jp2tr', 'tr2jp', 'listen'][n % 3]), { sec: T('Kelime', 'Vocabulary') })));
    sample(pool.kanji, 5).forEach((id, n) => qs.push(Object.assign(A.qKanji(id, n % 2 ? 'read' : 'mean'), { sec: 'Kanji' })));
    const les = pool.les.length ? pool.les : build(L).plan.filter(x => x.w <= p.w).flatMap(x => x.les).slice(-2);
    sample(les.flatMap(id => JD.lv[L].les[id].quiz.map((_, n) => `q:${id}:${n}`)), 6).forEach(id => qs.push(Object.assign(A.qGram(id), { sec: T('Gramer', 'Grammar') })));
    const rq = pool.rd.flatMap(t => { const x = t.x ? (A.readXList(L).find(y => y.id === t.id)) : JD.lv[L].read.find(y => y.id === t.id); if (!x) return []; const text = t.x ? x.s.map(s => s[0]).join('') : x.text; return (x.quiz || []).map(q => Object.assign(A.qRaw(q, 'rd'), { passage: text, sec: T('Okuma', 'Reading') })); });
    sample(rq, 3).forEach(q => qs.push(q));
    return A.startSession(qs.filter(Boolean), { title: T(`${L} · ${p.w}. hafta sınavı`, `${L} · week ${p.w} exam`), mode: 'exam', back, doneLabel: back0 ? T('Bugün\'e dön', 'Back to Today') : T('Programa dön', 'Back to the plan'),
      onDone: r => { if (r.aborted) return null; const s = lvS(L); s.wk = s.wk || {}; const old = s.wk[p.w]; const pass = r.pct >= WEEK_PASS; if (!old || r.pct >= (old.p || 0)) s.wk[p.w] = { p: r.pct, pass: pass || !!(old && old.pass), d: today() }; markBlock(L, i, 'main'); return { pass, html: `<p class="lead c">${pass ? T('Hafta sınavı geçildi.', 'Week exam passed.') : T(`Geçmek için %${WEEK_PASS} gerekiyor; yanlışlarını tekrar edip yeniden dene.`, `You need ${WEEK_PASS}%; review your mistakes and try again.`)}</p>` }; } });
  }
}

/* ---------- görünümler ---------- */
const pctBar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
function sourcesHtml() {
  return `<details class="card"><summary>${T('Hafta sayıları neye dayanıyor?', 'Where do the week counts come from?')}</summary>
   <p class="sm">${T('Hafta sayıları seviyeler arasındaki gerçek çalışma süresi farkını izler. Japonya Dil Eğitim Merkezi\'nin (JLEC) 2010–2015 JLPT çalışma saati verilerine göre kanji bilmeden başlayan öğrenciler (Türkçe konuşanlar dahil) için toplam süre:', 'Week counts follow the real study-time gap between levels. JLEC 2010–2015 JLPT study-hour data for learners without a kanji background:')}</p>
   <table class="atable sm"><thead><tr><th>${T('Seviye', 'Level')}</th><th class="num">${T('Toplam saat', 'Total hours')}</th><th class="num">${T('Önceki seviyeden artış', 'Gain over previous level')}</th><th class="num">${T('Bu program', 'This plan')}</th></tr></thead><tbody>
   <tr><td>N5</td><td class="num">325–600</td><td class="num">—</td><td class="num">12 ${T('hafta', 'weeks')}</td></tr>
   ${Object.keys(WEEKS).map(L => `<tr><td>${L}</td><td class="num">${HOURS[L][2]}–${HOURS[L][3]}</td><td class="num">~${HOURS[L][0]}–${HOURS[L][1]}</td><td class="num">${WEEKS[L]} ${T('hafta', 'weeks')}</td></tr>`).join('')}</tbody></table>
   <p class="sm">${T('N4→N3 oranı (~1,6×) araştırmayla aynıdır. N2 ve N1\'de hafta sayısı, günlük yeni öğe yükü makul kalacak (günde ~10–18 kelime, ~2–6 kanji) biçimde uygulamanın içerik miktarına göre belirlendi. Program günde 60 dakikalık bir şablonla yazılmıştır; araştırmadaki saatlere ulaşmak için programın dışında da Japonca okumak, dinlemek ve konuşmak gerekir.', 'The N4→N3 ratio (~1.6×) matches the data. For N2 and N1 the length is set by the app\'s content at a sustainable daily load. The plan uses a 60-minute daily template; reaching the researched hours needs extra reading, listening and speaking outside the plan.')}</p>
   <p class="muted sm">${T('Kaynak: JLEC, "JLPT Study Hour Comparison Data 2010–2015" (Wikipedia: Japanese-Language Proficiency Test). Eski JLPT\'nin resmî ölçütü (4. seviye ~150, 3. ~300, 2. ~600, 1. ~900 ders saati) sınıf içi saattir ve bağımsız çalışmayı içermez.', 'Source: JLEC, "JLPT Study Hour Comparison Data 2010–2015". The old JLPT guideline (~150/300/600/900 classroom hours) excludes self-study.')}</p></details>`;
}
views.program = L => {
  const P = build(L), cur = currentDay(L), W = P.W, st = P.stats, s = lvS(L);
  const done = P.plan.filter(p => dayDone(L, p.i)).length, pct = Math.round(done / P.plan.length * 100);
  const mins = A.S.settings.minutes || 60;
  let h = `<section class="hero"><div><div class="lvl-tag">JLPT ${L} · ${T('çalışma programı', 'study plan')}</div><h2>${T(`${W} haftalık ${L} programı`, `${W}-week ${L} plan`)}</h2>
   <p class="lead">${T('Her hafta: Pazartesi gramer + kelime, Salı kanji + kelime, Çarşamba okuma + kelime, Perşembe gramer ya da kanji + kelime, Cuma dinleme + kelime, Cumartesi haftalık sınav, Pazar tekrar. Bir günü bitirmeden program ilerlemez; sonda JLPT biçimli deneme var.', 'Each week: Mon grammar + words, Tue kanji + words, Wed reading + words, Thu grammar or kanji + words, Fri listening + words, Sat weekly exam, Sun review. The plan only moves on when a day is done; it ends with a JLPT-format practice exam.')}</p>
   <p class="muted sm">${T(`Bu programda: ${st.les} gramer dersi · ${st.words} kelime · ${st.kanji} kanji · ${st.texts} okuma metni · ${st.listen} diyalog. Haftada ~${Math.round(st.words / W)} kelime ve ~${Math.round(st.kanji / W)} kanji. Günlük hedefin ${mins} dk; ${W} haftada yaklaşık ${Math.round(W * 7 * mins / 60)} saat.`, `This plan: ${st.les} grammar lessons · ${st.words} words · ${st.kanji} kanji · ${st.texts} texts · ${st.listen} dialogues. ~${Math.round(st.words / W)} words and ~${Math.round(st.kanji / W)} kanji a week. Daily goal ${mins} min; about ${Math.round(W * 7 * mins / 60)} hours over ${W} weeks.`)}</p>
   <div class="row" style="margin-top:10px"><a class="btn pri" href="#lv-${lo(L)}-program-${cur + 1}">${T('Bugünün programı', "Today's plan")}: ${esc(dayTitle(L, P.plan[cur]))}</a></div></div>
   <div class="ring" style="--p:${pct}"><b>%${pct}</b><span>${T('program', 'plan')}</span></div></section>`;
  for (let w = 1; w <= W + 1; w++) {
    const days = P.weekOf(w);
    const wr = s.wk && s.wk[w];
    h += `<details class="card wk" ${days.some(p => p.i === cur) ? 'open' : ''}><summary>${w <= W ? T(`${w}. hafta`, `Week ${w}`) : 'Final'} <span class="pill">${days.filter(p => dayDone(L, p.i)).length}/${days.length}</span>${wr ? ` <span class="pill ${wr.pass ? 'green' : ''}">${T('sınav', 'exam')} %${wr.p}</span>` : ''}</summary><ol class="days">${days.map(p => `<li class="${dayDone(L, p.i) ? 'done' : ''} ${p.i === cur ? 'cur' : ''}"><span class="dname">${esc(p.day)}</span><span class="dtitle">${esc(dayTitle(L, p))}</span><a class="btn sm" href="#lv-${lo(L)}-program-${p.i + 1}">${T('Aç', 'Open')}</a>${dayDone(L, p.i) ? '<span class="chk">✓</span>' : p.i === cur ? `<span class="pill red">${T('bugün', 'today')}</span>` : ''}</li>`).join('')}</ol></details>`;
  }
  return h + sourcesHtml();
};
views.programBind = () => {};
views.programDay = (L, n) => {
  const P = build(L), i = Math.max(0, Math.min(P.plan.length - 1, (+n || 1) - 1)), p = P.plan[i], cur = currentDay(L), d = dayRec(L, i);
  const bs = blocks(L, i), done = dayDone(L, i), total = bs.reduce((a, b) => a + b.min, 0);
  const late = i === cur && d.start && d.start < today() && !done;
  return `<p class="crumb crumbs"><a href="#lv-${lo(L)}-program">${T(`${L} programı`, `${L} plan`)}</a> › ${p.w <= P.W ? T(`${p.w}. hafta`, `Week ${p.w}`) : 'Final'}</p>
  <section class="hero"><div><div class="lvl-tag">JLPT ${L} · ${p.w <= P.W ? T(`${p.w}. hafta · ${p.d + 1}. gün (${p.day})`, `Week ${p.w} · day ${p.d + 1} (${p.day})`) : 'Final'}${i === cur ? ' · ' + T('bugün', 'today') : ''}</div><h2>${esc(dayTitle(L, p))}</h2>
   <p class="lead">~${total} ${T('dk', 'min')} · ${T('günlük hedefine göre ölçeklendi', 'scaled to your daily goal')}</p></div></section>
  ${late ? `<div class="notice">⏳ ${T('Bu gün henüz tamamlanmadı; program bitirmediğin yerden devam eder.', 'This day is not finished yet; the plan continues from here.')}</div>` : ''}
  <ol class="blocks">${bs.map(b => { const ok = b.done(); return `<li class="${ok ? 'done' : ''}"><span class="bmin">${b.min} ${T('dk', 'min')}</span><div class="btxt"><b>${esc(b.t)}</b><span class="muted ${b.jp ? 'jp-mix' : ''}" ${b.jp ? 'lang="ja"' : ''}>${esc(b.d)}</span></div>
    <span class="bact">${ok ? '<span class="chk">✓</span>' : ''}${b.href ? `<a class="btn ${ok ? '' : 'pri'} sm" href="${b.href}" data-lpvisit="${esc(b.k)}">${ok ? T('Aç', 'Open') : T('Başla', 'Start')}</a>` : `<button class="btn ${ok ? '' : 'pri'} sm" data-lpb="${esc(b.run || b.k)}">${ok ? T('Tekrar', 'Again') : T('Başla', 'Start')}</button>`}</span></li>`; }).join('')}</ol>
  ${done ? `<div class="notice good">🎉 ${T('Bu günün programı tamamlandı.', 'This day is complete.')} ${i === cur && i < P.plan.length - 1 ? `${T('Sıradaki', 'Next')}: <b>${esc(dayTitle(L, P.plan[i + 1]))}</b>. <button class="btn sm ind" id="lp-adv">${T('Hemen sonraki güne geç', 'Go to the next day now')}</button>` : i === P.plan.length - 1 ? T(`${L} programının sonuna geldin.`, `You reached the end of the ${L} plan.`) : ''}</div>` : ''}
  <div class="row between">${i > 0 ? `<a class="btn" href="#lv-${lo(L)}-program-${i}">← ${T('Önceki gün', 'Previous day')}</a>` : '<span></span>'}${i < P.plan.length - 1 ? `<a class="btn" href="#lv-${lo(L)}-program-${i + 2}">${T('Sonraki gün', 'Next day')} →</a>` : ''}</div>`;
};
views.programDayBind = (L, n) => {
  const P = build(L), i = Math.max(0, Math.min(P.plan.length - 1, (+n || 1) - 1));
  $$('[data-lpb]').forEach(b => b.onclick = () => runBlock(L, i, b.dataset.lpb));
  $$('[data-lpvisit="retake"]').forEach(a => a.addEventListener('click', () => markBlock(L, i, 'retake')));
  const adv = $('#lp-adv'); if (adv) adv.onclick = () => { const s = lvS(L); if (dayDone(L, s.cur) && s.cur < P.plan.length - 1) { s.cur++; dayRec(L, s.cur); A.save(); } location.hash = `#lv-${lo(L)}-program-${s.cur + 1}`; };
};

/* ---------- Bugün ekranına (N4–N1) program kartı ---------- */
if (views.today) {
  const t0 = views.today;
  views.today = L => {
    const h = t0(L);
    try {
      const P = build(L), i = currentDay(L), p = P.plan[i], bs = blocks(L, i), left = bs.filter(b => !b.done());
      const card = `<div class="card lvplan-today"><div class="row between"><span><small class="muted">${T(`${L} programı`, `${L} plan`)} · ${p.w <= P.W ? T(`${p.w}. hafta, ${p.day}`, `week ${p.w}, ${p.day}`) : 'Final'} · ${left.length ? T(`${left.length}/${bs.length} adım kaldı`, `${left.length}/${bs.length} steps left`) : T('tamamlandı ✓', 'done ✓')}</small><br><b>${esc(dayTitle(L, p))}</b></span><a class="btn pri sm" href="#lv-${lo(L)}-program-${i + 1}">${left.length ? T('Programı aç', 'Open plan') : T('Aç', 'Open')}</a></div></div>`;
      return h.replace('</section>', '</section>' + card);
    } catch (e) { return h; }
  };
}
})();
