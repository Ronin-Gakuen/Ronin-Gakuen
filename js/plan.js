/* Ronin Gakuen — 12 haftalık program, günlük bloklar, ilerleme hesapları */
(function () {
'use strict';
const A = window.APP, { esc, shuffle, sample, today, dayDiff, ITEM, N5 } = A;
const PLAN = N5.plan;
const T = (a, b) => (A.T ? A.T(a, b) : a);

/* ---------- ilerleme ölçütleri (gerçek kullanıcı verisinden) ---------- */
A.LESSON_PASS = 80; A.WEEK_PASS = 70; A.LISTEN_PASS = 70;
A.lessonPassed = id => !!(A.lv().les[id] && A.lv().les[id].pass);
A.readingDone = id => !!(A.lv().rd[id] && A.lv().rd[id].done);
A.listenDone = id => !!(A.lv().ls[id] && A.lv().ls[id].pass);
A.weekPassed = w => !!(A.lv().wk[w] && A.lv().wk[w].pass);
A.mockPassed = () => (A.lv().mock || []).some(m => m.appPass);
A.learned = ids => ids.filter(id => A.box(id) >= 3).length;
A.areaRate = (area, days) => { let ok = 0, n = 0; const keys = Object.keys(A.S.log).sort().slice(-(days || 99999)); for (const d of keys) { const x = (A.S.log[d].sec || {})[area]; if (x) { ok += x[0]; n += x[1]; } } return n ? { ok, n, pct: Math.round(ok / n * 100) } : { ok: 0, n: 0, pct: null }; };
A.n5Progress = function () {
  const les = N5.lessonOrder.filter(A.lessonPassed).length, wk = [...Array(12)].filter((_, i) => A.weekPassed(i + 1)).length;
  const voc = A.learned(N5.vocabIds), kan = A.learned(N5.kanjiIds);
  const best = Math.max(0, ...(A.lv().mock || []).map(m => m.total || 0));
  const parts = {
    lessons: { done: les, total: 36, w: 40 }, weeks: { done: wk, total: 12, w: 20 },
    vocab: { done: voc, total: N5.vocabIds.length, w: 15 }, kanji: { done: kan, total: N5.kanjiIds.length, w: 10 },
    mock: { done: Math.min(best, 108), total: 108, w: 15 }
  };
  const pct = Math.round(Object.values(parts).reduce((a, p) => a + p.w * p.done / p.total, 0));
  const complete = les === 36 && wk === 12 && A.mockPassed() && voc / N5.vocabIds.length >= 0.7 && kan / N5.kanjiIds.length >= 0.7;
  return { pct: complete ? 100 : Math.min(99, pct), parts, complete };
};

/* ---------- plan günleri ---------- */
A.PLAN = PLAN;
A.dayMainDone = function (i) {
  const p = PLAN[i]; if (!p) return false; const lv = A.lv(), d = lv.days[i] || {};
  if (p.type === 'ders') return A.lessonPassed(p.ref);
  if (p.type === 'okuma') return A.readingDone(p.ref) || !!(d.b && d.b.main);
  if (p.type === 'dinleme') return A.listenDone(p.ref) || !!(d.b && d.b.main);
  if (p.type === 'hafta') return A.weekPassed(p.w);
  if (p.type === 'tekrar') return !!(d.b && d.b.rev && d.b.weak);
  if (p.type === 'deneme') return A.mockPassed();
  return false;
};
A.dayDone = i => A.dayMainDone(i) && (['hafta', 'deneme', 'tekrar'].includes(PLAN[i].type) || !!((A.lv().days[i] || {}).b || {}).quiz);
A.markBlock = function (i, key) { const lv = A.lv(); const d = lv.days[i] || (lv.days[i] = { start: today(), b: {} }); d.b = d.b || {}; d.b[key] = today(); if (A.dayDone(i) && !d.done) d.done = today(); A.save(); };
// Bugünün plan günü: tamamlanmamış ilk gün; tamamlanan gün ancak ertesi takvim gününde (ya da kullanıcı isterse) ilerler
A.currentDay = function () {
  const lv = A.lv(); let i = lv.cur || 0;
  while (i < PLAN.length - 1 && A.dayDone(i) && (lv.days[i] && lv.days[i].done && lv.days[i].done < today())) i++;
  if (i !== lv.cur) { lv.cur = i; A.save(); }
  const d = lv.days[i] || (lv.days[i] = { start: today(), b: {} }); if (!d.start) d.start = today();
  return i;
};
A.advanceDay = function () { const lv = A.lv(); if (A.dayDone(lv.cur) && lv.cur < PLAN.length - 1) { lv.cur++; lv.days[lv.cur] = lv.days[lv.cur] || { start: today(), b: {} }; A.save(); } };
A.dayTitle = function (p) {
  if (p.type === 'ders') { const L = N5.lessons[p.ref]; return `${T('Ders', 'Lesson')} ${L.id}: ${L.title}`; }
  if (p.type === 'okuma') return `${T('Okuma ve çeviri', 'Reading and translation')}: ${N5.reading[p.ref].title}`;
  if (p.type === 'dinleme') return `${T('Dinleme ve konuşma', 'Listening and speaking')}: ${N5.listening[p.ref].title}`;
  if (p.type === 'hafta') return T(`${p.w}. hafta sınavı`, `Week ${p.w} exam`);
  if (p.type === 'tekrar') return T(`${p.w}. hafta tekrarı ve eksik konular`, `Week ${p.w} review and gaps`);
  return T('JLPT N5 deneme sınavı', 'JLPT N5 practice exam');
};
A.dayHref = p => p.type === 'ders' ? '#lesson-' + p.ref.replace('.', '-') : p.type === 'okuma' ? '#reading-' + p.ref.toLowerCase() : p.type === 'dinleme' ? '#listening-' + p.ref.toLowerCase() : p.type === 'hafta' ? '#week-' + p.w : p.type === 'deneme' ? '#mock-exam' : null;

/* ---------- günün kelimeleri, dinlemesi, sınavı ---------- */
A.dayWords = function (i) {
  const p = PLAN[i];
  if (p.type === 'ders') return N5.lessons[p.ref].words;
  const ws = A.weekLessons(p.w).flatMap(L => L.words);
  return ws.filter(id => A.box(id) < 3).slice(0, 15).concat(ws).slice(0, 15);
};
A.dayKanji = i => { const p = PLAN[i]; return p.type === 'ders' ? N5.lessons[p.ref].kanji : A.weekLessons(p.w).flatMap(L => L.kanji); };
A.dayListen = function (i) {
  const p = PLAN[i], qs = [];
  const Ls = p.type === 'ders' ? [N5.lessons[p.ref]] : A.weekLessons(p.w);
  const exs = Ls.flatMap(L => L.ex);
  sample(exs, 4).forEach(e => { const others = shuffle(exs.filter(x => x !== e)).slice(0, 3).map(x => x[1]); qs.push({ id: null, area: 'ls', glyph: '🔊', prompt: 'Duyduğun cümlenin anlamı?', opts: shuffle([e[1], ...others]), ans: e[1], say: e[0], listen: true, after: `<div class="jp">${A.fmt(e[0])}</div>` }); });
  sample(Ls.flatMap(L => L.words), 4).forEach(w => qs.push(A.qWord(w, 'listen')));
  return qs;
};
A.dailyQuiz = function (i) {
  const p = PLAN[i], qs = [];
  const Ls = p.type === 'ders' ? [N5.lessons[p.ref]] : A.weekLessons(p.w);
  sample(Ls.flatMap(L => L.quiz.map((q, k) => `q:${L.id}:${k}`)), 3).forEach(id => qs.push(A.qGram(id)));
  sample(Ls.flatMap(L => L.words), 2).forEach(w => qs.push(A.qWord(w)));
  sample(Ls.flatMap(L => L.kanji), 1).forEach(k => qs.push(A.qKanji('kj:' + k)));
  sample(A.dueIds().filter(id => ITEM[id].kind !== 'kana'), 2).forEach(id => qs.push(A.qFor(id)));
  return shuffle(qs.filter(Boolean));
};
A.weakIds = () => Object.entries(A.S.items).filter(([id, it]) => ITEM[id] && ['kana', 'kanji', 'word', 'gram'].includes(ITEM[id].kind) && (it.e >= 2 || it.b <= 1)).sort((a, b) => b[1].e - a[1].e).map(x => x[0]);

/* ---------- blok tanımları (60 dk şablonu, kullanıcının süresine göre ölçeklenir) ---------- */
A.dayBlocks = function (i) {
  const p = PLAN[i], f = (A.S.settings.minutes || 60) / 60, m = x => Math.max(2, Math.round(x * f));
  const due = A.dueIds().length;
  if (p.type === 'hafta') return [
    { k: 'rev', min: m(10), t: 'Isınma: tekrar', d: `Günü gelen ${due} öğeden en fazla ${m(10) * 3} tanesi` },
    { k: 'main', min: m(45), t: 'Haftalık sınav', d: `Kelime, kanji, gramer, okuma ve dinleme · geçme: %${A.WEEK_PASS} ve her alanda en az %50`, href: A.dayHref(p) },
    { k: 'weak', min: m(5), t: 'Sınav yanlışlarını tekrar', d: 'En çok yanlış yapılan öğeler' }];
  if (p.type === 'tekrar') return [
    { k: 'rev', min: m(20), t: 'Haftalık tekrar', d: `Günü gelen ${due} öğe` },
    { k: 'weak', min: m(20), t: 'Eksik konular', d: 'En çok yanlış yaptığın kana, kanji, kelime ve gramer soruları' },
    { k: 'retake', min: m(15), t: 'Geçilemeyen dersler', d: 'Mini sınavı %80 altında kalan dersleri yeniden çöz', href: '#lessons' },
    { k: 'quiz', min: m(5), t: 'Günlük sınav', d: '8 karışık soru' }];
  if (p.type === 'deneme') return [{ k: 'main', min: m(105), t: 'N5 deneme sınavı', d: 'JLPT yapısında kısaltılmış sınav', href: '#mock-exam' }];
  const main = p.type === 'ders' ? { k: 'main', min: m(15), t: 'Yeni ders', d: A.dayTitle(p) + ` · mini sınav ≥ %${A.LESSON_PASS}`, href: A.dayHref(p) }
    : p.type === 'okuma' ? { k: 'main', min: m(25), t: 'Okuma ve çeviri dersi', d: A.dayTitle(p), href: A.dayHref(p) }
    : { k: 'main', min: m(25), t: 'Dinleme ve konuşma dersi', d: A.dayTitle(p), href: A.dayHref(p) };
  const blocks = [
    { k: 'rev', min: m(10), t: 'Kana ve kanji tekrarı', d: `Günü gelen ${due} öğe` },
    main,
    { k: 'voc', min: m(10), t: 'Kelime öğrenimi', d: `${A.dayWords(i).length} kelime` }];
  if (p.type === 'ders') blocks.push({ k: 'read', min: m(10), t: 'Okuma ve çeviri', d: 'Dersin okuma metni ve çeviri alıştırmaları', href: A.dayHref(p) + '-okuma' });
  if (p.type !== 'dinleme') blocks.push({ k: 'lis', min: m(10), t: 'Dinleme', d: A.canSpeak() ? 'Örnek cümleleri ve kelimeleri dinle' : 'Bu cihazda Japonca ses yok' });
  blocks.push({ k: 'quiz', min: m(5), t: 'Günlük sınav', d: T('8 karışık soru (bugünkü konu + tekrar)', '8 mixed questions (today\'s topic + review)') });
  return blocks;
};
})();
