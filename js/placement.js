/* Ronin Gakuen — basamaklı seviye tespit sınavı (sürüm 2, 2026-12-10)
   Basamaklar (her biri 5 soru): ひ hiragana → カ katakana → N5 dil (furiganalı: kelime 2, gramer 2, dinleme 1)
   → N5 kanji (okunuş 3, anlam 2) → N4 dil → N4 kanji → … → N1 kanji. En fazla 60 (+ teyit) soru.
   Geçme: 5'te 4. 5'te 3 alınırsa aynı basamaktan 2 teyit sorusu sorulur ve 7'de 5 aranır.
   (4 şıklı 5 soruda tahminle 4 doğru olasılığı ≈ %1,6; 3 doğru ≈ %10 — bu yüzden 3/5 tek başına yetmez.)
   Bir basamakta kalınca sınav biter. Dil ve kanji ayrı ölçüldüğü için "konuşuyor ama kanji bilmiyor" ayrımı yapılır.
   Sınav sırasında doğru/yanlış gösterilmez. Sonuç Yolculuk'a yansır (bilinen kana dersleri tamamlanmış sayılır). */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, shuffle, sample, ITEM, today } = A, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const PASS = 5, PER = 7;
const AREA = { v: T('Kelime', 'Vocabulary'), k: T('Kanji okuma', 'Kanji reading'), g: T('Gramer', 'Grammar'), r: T('Okuma', 'Reading'), l: T('Dinleme', 'Listening') };

function n5Pools() {
  const vocab = Object.values(A.N5.vocab).filter(v => !/[〜・]/.test(v.w)).map(v => v.id);
  const kanjiN5 = Object.keys(A.N5.kanji).map(k => 'kj:' + k).filter(id => ITEM[id] && (ITEM[id].ws || []).some(w => ITEM[w] && /[一-鿿]/.test(ITEM[w].w) && !/〜/.test(ITEM[w].w)));
  // gramer: kana dersleri (1.1, 1.2) ve selamlaşma (1.3) hariç N5 ders soruları
  const gram = Object.keys(ITEM).filter(id => ITEM[id].kind === 'gram' && !ITEM[id].lv && /^q:\d+\.\d+:/.test(id) && !/^q:1\./.test(id));
  const read = [];
  const mock = A.N5.mock || JD.mock;
  mock.parts.filter(p => p.b === 'dokkai').forEach(p => p.items.forEach(q => read.push({ passage: p.passage, q })));
  ((JD.mockPool || {}).dok1 || []).concat((JD.mockPool || {}).dok2 || []).forEach(g => g.items.forEach(q => read.push({ passage: g.passage, q })));
  return { vocab, kanji: kanjiN5, gram, read };
}
function lvPools(L) {
  const D = JD.lv[L];
  return {
    vocab: D.vocab.filter(v => !/〜/.test(v.w)).map(v => v.id),
    kanji: D.kanji.map(k => 'kj:' + k.k).filter(id => ITEM[id] && (ITEM[id].ws || []).some(w => ITEM[w] && /[一-鿿]/.test(ITEM[w].w) && !/〜/.test(ITEM[w].w))),
    gram: D.lesOrder.flatMap(id => D.les[id].quiz.map((q, k) => `q:${id}:${k}`)),
    read: D.read.flatMap(r => (r.quiz || []).map(q => ({ passage: r.text, q })))
  };
}
function stageQuestions(L) {
  const P = L === 'N5' ? n5Pools() : lvPools(L);
  const qs = [];
  const tag = (q, area) => Object.assign(q, { plArea: area, plLevel: L });
  sample(P.vocab, 2).forEach((id, k) => qs.push(tag(A.qWord(id, k ? 'tr2jp' : 'jp2tr'), 'v')));
  if (P.kanji.length) qs.push(tag(A.qKanji(sample(P.kanji, 1)[0], 'read'), 'k'));
  sample(P.gram, 2).forEach(id => qs.push(tag(A.qGram(id), 'g')));
  if (P.read.length) { const r = sample(P.read, 1)[0]; qs.push(tag(A.qRaw(r.q, 'r', { passage: r.passage }), 'r')); }
  const lw = P.vocab.filter(id => !qs.some(q => q.id === id));
  qs.push(tag(A.qWord(sample(lw, 1)[0], 'listen'), 'l'));
  return shuffle(qs.slice(0, 1)).concat(qs.slice(1)).slice(0, PER);
}


/* ---------- basamaklar ---------- */
const STEPS = (() => { const o = [{ key: 'h', kind: 'kana', L: 'N5', name: () => T('Hiragana', 'Hiragana'), seal: 'ひ' }, { key: 'k', kind: 'kana', L: 'N5', name: () => T('Katakana', 'Katakana'), seal: 'カ' }];
  LEVELS.forEach(L => { o.push({ key: L, kind: 'lang', L, name: () => T(`${L} kelime ve dil bilgisi`, `${L} vocabulary and grammar`), seal: L }); o.push({ key: L + 'k', kind: 'kanji', L, name: () => T(`${L} kanji`, `${L} kanji`), seal: L + '漢' }); });
  return o; })();
const Q = 5, EXTRA = 2;
const SAREA = { kana: 'kn', lang: 'v', kanji: 'k' };
const kanaGlyph = id => ITEM[id].ch;
function kanaQs(sc, n, used) {
  const K = A.KANA[sc].filter(id => !used.has(id)), base = K.filter(id => !['dak', 'yoon'].includes(ITEM[id].set)), dak = K.filter(id => ITEM[id].set === 'dak'), yo = K.filter(id => ITEM[id].set === 'yoon');
  const pickIds = n >= 5 ? [...sample(base, 3), ...sample(dak, 1), ...sample(yo, 1)] : sample(base.concat(dak), n);
  return pickIds.map(id => { used.add(id); const q = A.qKana(id, 'mc'); return Object.assign(q, { plArea: 'kn', prompt: T('Bu karakter nasıl okunur?', 'How is this character read?') }); });
}
function langQs(L, n, used) {
  const P = L === 'N5' ? n5Pools() : lvPools(L), qs = [];
  const fresh = (arr, k) => sample(arr.filter(x => !used.has(x)), k).map(x => { used.add(x); return x; });
  const plan = n >= 5 ? ['v1', 'v2', 'g', 'g', 'l'] : ['v1', 'g'];
  for (const t of plan) {
    if (t === 'v1') fresh(P.vocab, 1).forEach(id => qs.push(Object.assign(A.qWord(id, 'jp2tr'), { plArea: 'v' })));
    if (t === 'v2') fresh(P.vocab, 1).forEach(id => qs.push(Object.assign(A.qWord(id, 'tr2jp'), { plArea: 'v' })));
    if (t === 'g') fresh(P.gram, 1).forEach(id => qs.push(Object.assign(A.qGram(id), { plArea: 'g' })));
    if (t === 'l') fresh(P.vocab, 1).forEach(id => qs.push(Object.assign(A.qWord(id, 'listen'), { plArea: 'l' })));
  }
  return qs.map(q => Object.assign(q, { furi: true }));
}
function kanjiQs(L, n, used) {
  const P = L === 'N5' ? n5Pools() : lvPools(L);
  const ids = sample(P.kanji.filter(x => !used.has(x)), n); ids.forEach(x => used.add(x));
  return ids.map((id, k) => Object.assign(A.qKanji(id, k < Math.ceil(n * 0.6) ? 'read' : 'mean'), { plArea: 'k', furi: false, after: '' }));
}
const stepQs = (st, n, used) => st.kind === 'kana' ? kanaQs(st.key, n, used) : st.kind === 'lang' ? langQs(st.L, n, used) : kanjiQs(st.L, n, used);

let run = null;
function start(si) {
  run = { si: si || 0, answers: [], qs: [], i: 0, extra: false, used: new Set(), steps: [], t0: Date.now() };
  nextStep();
}
A.placementStart = start; // dışarıdan (ör. onboard-fork.js) basamak atlayarak başlatmak için: start(2) kana basamaklarını atlar
async function nextStep() {
  const st = STEPS[run.si];
  if (!st) return finish();
  if (st.L !== 'N5' && !(JD.lv && JD.lv[st.L])) { $('#view').innerHTML = `<p class="muted c">${st.L} ${T('soruları hazırlanıyor…', 'questions loading…')}</p>`; try { await A.loadLevel(st.L); } catch (e) { return finish(); } }
  run.qs = stepQs(st, Q, run.used).filter(Boolean); run.i = 0; run.extra = false; run.cur = { key: st.key, kind: st.kind, L: st.L, n: 0, ok: 0 };
  if (!run.qs.length) { run.si++; return nextStep(); }
  render();
}
function chips() {
  return `<ol class="plsteps">${STEPS.map((s, k) => `<li class="${k < run.si ? 'done' : k === run.si ? 'cur' : ''}" title="${esc(s.name())}"><span lang="ja">${esc(s.seal)}</span></li>`).join('')}</ol>`;
}
function render() {
  const q = run.qs[run.i], st = STEPS[run.si];
  $('#view').innerHTML = `<div class="sess pl ${q.furi ? 'plf' : 'plnf'}">
   <div class="shead"><button class="btn sm" id="pl-x" aria-label="${T('Çık', 'Quit')}">✕</button>${chips()}</div>
   <p class="prompt"><b>${esc(st.name())}</b> · ${run.extra ? T('teyit sorusu', 'confirmation') + ` ${run.i - Q + 1}/${EXTRA}` : `${run.i + 1}/${Q}`} · ${esc(q.prompt)}</p>
   ${q.passage ? `<div class="passage jp">${A.fmt(q.passage)}</div>` : ''}
   <div class="genko ${q.cls === 'long' ? 'wide' : ''}"><div class="g ${q.cls || ''}">${q.glyph}</div></div>
   ${q.listen ? `<div class="row c"><button class="btn" id="pl-say">🔊 ${T('Tekrar dinle', 'Replay')}</button></div>` : ''}
   <div class="opts">${q.opts.map((o, k) => `<button class="opt" data-o="${k}"><span class="${q.optJp || /[぀-ヿ一-鿿]/.test(o) ? 'jp' : ''}">${A.fmt(String(o))}</span></button>`).join('')}</div>
   <div class="row c" style="margin-top:10px"><button class="btn sm" id="pl-idk">${T('Bilmiyorum', "I don't know")}</button></div>
   <p class="kbd">${T('Sınav boyunca doğru/yanlış gösterilmez; sonuçlar sonda.', 'No feedback during the test; results at the end.')}</p></div>`;
  if (q.listen) { A.speak(q.say); $('#pl-say').onclick = () => A.speak(q.say); }
  $$('[data-o]').forEach(b => b.onclick = () => answer(q.opts[+b.dataset.o]));
  $('#pl-idk').onclick = () => answer('?');
  $('#pl-x').onclick = () => { if (confirm(T('Sınavdan çıkılsın mı? Sonuç kaydedilmez.', 'Quit? Result will not be saved.'))) { run = null; location.hash = '#placement'; A.route(); } };
}
function onKey(e) { if (!run || !$('.pl')) return; const n = +e.key; if (n >= 1 && n <= 4) { const b = $(`[data-o="${n - 1}"]`); if (b) b.click(); } }
document.addEventListener('keydown', onKey);
A.placementState = () => run; // test ve hata ayıklama için (salt okunur kullanım)
function answer(v) {
  const q = run.qs[run.i], st = STEPS[run.si], ok = v === q.ans;
  run.answers.push({ L: st.L, step: st.key, area: q.plArea, ok, given: v, ans: q.ans, glyph: q.glyph, prompt: q.prompt, passage: q.passage || null, ex: q.ex || '', say: q.say || '' });
  A.stat(q.plArea === 'g' ? 'g' : q.plArea === 'k' ? 'k' : q.plArea === 'kn' ? 'kn' : 'v', ok);
  run.cur.n++; if (ok) run.cur.ok++;
  run.i++;
  if (run.i < run.qs.length) return render();
  const c = run.cur;
  if (!run.extra && c.ok === Q - 2) { run.extra = true; run.qs = run.qs.concat(stepQs(st, EXTRA, run.used)); if (run.i < run.qs.length) return render(); }
  c.pass = run.extra ? c.ok >= Q : c.ok >= Q - 1;
  run.steps.push(c);
  if (c.pass) { run.si++; return nextStep(); }
  finish();
}
function finish() {
  const S = run.steps, got = k => (S.find(s => s.key === k) || {}).pass;
  const kana = { h: !!got('h'), k: !!got('k') };
  let level = null, gap = null;
  LEVELS.forEach(L => { if (got(L) && got(L + 'k') && (level === null ? L === 'N5' : LEVELS.indexOf(L) === LEVELS.indexOf(level) + 1)) level = L; });
  const last = S[S.length - 1] || null, failed = last && !last.pass ? last : null;
  if (failed && failed.kind === 'kanji') gap = 'kanji';
  const nextL = level ? LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(level) + 1)] : 'N5';
  const study = level === 'N1' && !failed ? 'N1' : (failed && failed.kind !== 'kana' ? failed.L : nextL);
  const by = {}; LEVELS.forEach(L => by[L] = { n: 0, ok: 0 }); run.answers.forEach(a => { if (by[a.L]) { by[a.L].n++; if (a.ok) by[a.L].ok++; } });
  const res = { type: 'placement', v: 2, date: today(), level, study, kana, gap, failed: failed ? failed.key : null, steps: S, by, near: false, answers: run.answers, secs: Math.round((Date.now() - run.t0) / 1000) };
  // Yolculuk: bilinen kana dersleri tamamlanmış sayılır
  try { const P = A.S.path = A.S.path || {}; P.n = P.n || {}; P.open = P.open || {}; const mark = id => { if (!P.n[id]) P.n[id] = { p: 100, c: 1, d: today(), pl: 1 }; };
    if (kana.h) mark('N5:ders:1.1'); if (kana.h && kana.k) mark('N5:ders:1.2'); if (study !== 'N5') P.open[study] = 1; if (A.pathInvalidate) A.pathInvalidate(); } catch (e) { }
  A.S.tests.push(res); A.save(); run = null; justDone = true;
  location.hash = '#placement-result'; A.route();
}
A.placementSkip = function () { // "Hiç Japonca bilmiyorum": sınavsız başlangıç
  A.S.tests.push({ type: 'placement', v: 2, date: today(), level: null, study: 'N5', kana: { h: false, k: false }, gap: null, failed: 'h', steps: [], by: {}, near: false, answers: [], secs: 0, skipped: true }); A.save();
  location.hash = '#placement-result'; A.route();
};

A.placementReport = function (res, open) {
  if (res.v !== 2) return oldReport(res, open);
  const stepRows = (res.steps || []).map(s => { const st = STEPS.find(x => x.key === s.key) || { name: () => s.key, seal: s.key }; return `<tr class="${s.pass ? '' : 'weak'}"><td><span class="plseal" lang="ja">${esc(st.seal)}</span> ${esc(st.name())}</td><td class="num">${s.ok}/${s.n}</td><td>${s.pass ? '✓ ' + T('geçti', 'passed') : '✕ ' + T('geçmedi', 'not passed')}</td></tr>`; }).join('');
  const k = res.kana || {}, LV = res.level, f = res.failed;
  let head, body;
  if (res.skipped) { head = T('Sıfırdan başlıyorsun', 'You are starting from zero'); body = T('Hiragana ile başla; Yolculuk seni adım adım götürür.', 'Start with hiragana; the Journey will take you step by step.'); }
  else if (!k.h) { head = T('Başlangıç: önce hiragana', 'Beginner: hiragana first'); body = T('Hiragana henüz oturmamış. Yolculuk\'un ilk adımı olan hiragana dersiyle başla; Kana sayfasında karakterleri dinleyip çalışabilirsin.', 'Hiragana is not solid yet. Start with the hiragana lesson, the first step of the Journey; you can also practise the characters on the Kana page.'); }
  else if (!k.k) { head = T('Hiragana tamam, sırada katakana', 'Hiragana done, katakana next'); body = T('Hiragana\'yı biliyorsun. Katakana dersinden (Ders 1.2) devam et; hiragana dersi Yolculuk\'ta tamamlanmış sayıldı.', 'You know hiragana. Continue with the katakana lesson (Lesson 1.2); the hiragana lesson has been marked complete on your Journey.'); }
  else if (!LV && f === 'N5') { head = T('Kana tamam, N5\'e başla', 'Kana done, start N5'); body = T('Hiragana ve katakanayı biliyorsun; kana dersleri Yolculuk\'ta tamamlanmış sayıldı. N5 kelime ve dil bilgisiyle devam et.', 'You know hiragana and katakana; the kana lessons have been marked complete on your Journey. Continue with N5 vocabulary and grammar.'); }
  else if (!LV && f === 'N5k') { head = T('N5 dil bilgin var, kanjin eksik', 'Your N5 language is there, your kanji is not'); body = T('N5 kelime ve dil bilgisi sorularını geçtin ama N5 kanjilerinde kaldın. N5\'te kal ve kanji adımlarına ağırlık ver.', 'You passed the N5 vocabulary and grammar questions but not the N5 kanji. Stay at N5 and focus on the kanji steps.'); }
  else if (LV && res.gap === 'kanji') { head = T(`Seviyen: ${LV} · ${res.study} kanjileri eksik`, `Level: ${LV} · ${res.study} kanji missing`); body = T(`${res.study} kelime ve dil bilgisini geçtin, ${res.study} kanjilerinde kaldın. ${res.study} seviyesinde çalış; kanji adımlarına ağırlık ver.`, `You passed ${res.study} vocabulary and grammar but not ${res.study} kanji. Study at ${res.study} and focus on the kanji steps.`); }
  else if (LV) { head = T(`Tahmini seviyen: ${LV}`, `Estimated level: ${LV}`); body = LV === 'N1' && !f ? T('Bütün basamakları geçtin. N1\'de deneme sınavlarıyla devam et.', 'You passed every step. Continue at N1 with practice exams.') : T(`${LV} kelime, dil bilgisi ve kanjisini geçtin. Önerilen çalışma seviyesi: ${res.study}.`, `You passed ${LV} vocabulary, grammar and kanji. Recommended study level: ${res.study}.`); }
  else { head = T('Sonuç', 'Result'); body = ''; }
  const wrong = (res.answers || []).filter(a => !a.ok);
  return `<div class="card fill plres"><div class="big-level" lang="ja">${LV || (k.h && k.k ? 'かな' : '入門')}</div><p class="lead"><b>${head}</b></p><p>${body}</p>
   ${stepRows ? `<ol class="plsteps big">${STEPS.map((s, i) => { const r = (res.steps || []).find(x => x.key === s.key); return `<li class="${r ? (r.pass ? 'done' : 'fail') : ''}" title="${esc(s.name())}"><span lang="ja">${esc(s.seal)}</span></li>`; }).join('')}</ol>` : ''}
   <div class="row"><button class="btn pri" data-setstudy="${res.study}">${T('Yolculuğa başla', 'Start the Journey')} (${res.study})</button>${res.answers && res.answers.length ? `<button class="btn" id="pl-detail" aria-expanded="${open ? 'true' : 'false'}">${T('Ayrıntıları gör', 'Show details')}</button>` : ''}<a class="btn ghost" href="#placement">${T('Yeniden yap', 'Retake')}</a></div>
   <p class="muted sm">${T('Uygulamanın kendi sorularıyla yapılan kısa bir tahmindir; resmî JLPT sonucu değildir.', 'A short estimate made with the app\'s own questions; it is not an official JLPT result.')}${res.answers && res.answers.length ? ` ${res.answers.length} ${T('soru', 'questions')} · ${Math.floor(res.secs / 60)} ${T('dk', 'min')} ${res.secs % 60} ${T('sn', 's')}` : ''}</p></div>
  <div id="pl-more" ${open ? '' : 'hidden'}>
   <h3>${T('Basamak basamak', 'Step by step')}</h3><table class="atable"><tbody>${stepRows}</tbody></table>
   <h3>${T('Yanlış ya da boş bırakılan sorular', 'Missed questions')} (${wrong.length})</h3>
   ${wrong.map(a => { const st = STEPS.find(x => x.key === a.step); return `<details class="card wrongq"><summary><span class="pill">${esc(st ? st.seal : a.L)}</span> ${esc(a.prompt)}</summary><div class="jp" style="font-size:20px">${a.glyph}</div>${a.say && a.area === 'l' ? A.sayBtn(a.say, T('Dinle', 'Listen')) : ''}<p>${T('Senin cevabın', 'Your answer')}: <b>${a.given === '?' ? T('bilmiyorum', "don't know") : A.fmt(String(a.given))}</b> · ${T('Doğrusu', 'Correct')}: <b class="jp">${A.fmt(String(a.ans))}</b></p>${a.ex ? `<p class="muted sm">${A.fmt(a.ex)}</p>` : ''}</details>`; }).join('') || `<p class="muted">${T('Yanlış yok!', 'No mistakes!')}</p>`}
  </div>`;
};
function oldReport(res, open) {
  const areas = {}; Object.keys(AREA).forEach(k => areas[k] = { n: 0, ok: 0 });
  res.answers.forEach(a => { areas[a.area].n++; if (a.ok) areas[a.area].ok++; });
  const pct = x => x.n ? Math.round(x.ok / x.n * 100) : null;
  const plus = Object.keys(areas).filter(k => areas[k].n && pct(areas[k]) >= 75);
  const minus = Object.keys(areas).filter(k => areas[k].n && pct(areas[k]) < 50);
  const mid = Object.keys(areas).filter(k => areas[k].n && !plus.includes(k) && !minus.includes(k));
  const wrong = res.answers.filter(a => !a.ok);
  const lvRows = LEVELS.filter(L => res.by[L].n).map(L => `<tr><td>${L}</td><td class="num">${res.by[L].ok}/${res.by[L].n}</td><td>${res.by[L].ok >= PASS ? '✓ ' + T('geçti', 'passed') : '✕ ' + T('geçmedi', 'not passed')}</td></tr>`).join('');
  const LV = res.level;
  const headline = LV ? T(`Tahmini seviyen: <b>${LV}</b>${res.near ? ` <span class="muted">(${res.study}'e yakın)</span>` : ''}`, `Estimated level: <b>${LV}</b>`) : T('Tahmini seviyen: <b>Başlangıç</b> (N5 öncesi)', 'Estimated level: <b>Beginner</b>');
  return `<div class="card fill plres"><div class="big-level">${LV || '入門'}</div><p class="lead">${headline}</p>
   <p>${LV ? T(`${LV} düzeyindeki soruların çoğunu doğru cevapladın. Önerilen çalışma seviyesi: <b>${res.study}</b>.`, `Recommended study level: <b>${res.study}</b>.`) : T('Önerilen başlangıç: N5 programı, önce hiragana ve katakana.', 'Start with N5 and kana.')}</p>
   <div class="row"><button class="btn pri" data-setstudy="${res.study}">${res.study} ${T('seviyesini aktif yap', 'make active')}</button><button class="btn" id="pl-detail" aria-expanded="${open ? 'true' : 'false'}">${T('Ayrıntıları gör', 'Show details')}</button><a class="btn ghost" href="#placement">${T('Yeniden yap', 'Retake')}</a></div>
   <p class="muted sm">${T('Bu, uygulamanın kendi sorularıyla yapılan kısa bir tahmindir; resmî JLPT sonucu değildir.', 'Unofficial estimate.')} ${res.answers.length} ${T('soru', 'questions')} · ${Math.floor(res.secs / 60)} ${T('dk', 'min')} ${res.secs % 60} ${T('sn', 's')}</p></div>
  <div id="pl-more" ${open ? '' : 'hidden'}>
   <h3>${T('Artılar ve eksikler', 'Strengths and gaps')}</h3>
   <div class="grid"><div class="card plus"><b>＋ ${T('Güçlü yönler', 'Strengths')}</b><ul>${plus.map(k => `<li>${AREA[k]}: %${pct(areas[k])} (${areas[k].ok}/${areas[k].n})</li>`).join('') || `<li class="muted">${T('Henüz belirgin güçlü alan yok.', 'None yet.')}</li>`}</ul></div>
    <div class="card minus"><b>－ ${T('Geliştirilmesi gerekenler', 'To improve')}</b><ul>${minus.map(k => `<li>${AREA[k]}: %${pct(areas[k])} (${areas[k].ok}/${areas[k].n})</li>`).join('') || `<li class="muted">${T('Belirgin zayıf alan yok.', 'No clear weak area.')}</li>`}</ul>${mid.length ? `<p class="muted sm">${T('Orta düzey', 'Average')}: ${mid.map(k => `${AREA[k]} %${pct(areas[k])}`).join(', ')}</p>` : ''}</div></div>
   <h3>${T('Seviye seviye', 'By level')}</h3><table class="atable"><thead><tr><th>${T('Seviye', 'Level')}</th><th class="num">${T('Doğru', 'Correct')}</th><th></th></tr></thead><tbody>${lvRows}</tbody></table>
   <h3>${T('Alan alan', 'By area')}</h3><table class="atable"><tbody>${Object.keys(areas).filter(k => areas[k].n).map(k => `<tr class="${pct(areas[k]) < 50 ? 'weak' : ''}"><td>${AREA[k]}</td><td class="num">${areas[k].ok}/${areas[k].n}</td><td class="num">%${pct(areas[k])}</td></tr>`).join('')}</tbody></table>
   <h3>${T('Öneriler', 'Recommendations')}</h3><ul>${recs(minus, res).map(x => `<li>${x}</li>`).join('')}</ul>
   <h3>${T('Yanlış ya da boş bırakılan sorular', 'Missed questions')} (${wrong.length})</h3>
   ${wrong.map(a => `<details class="card wrongq"><summary><span class="pill">${a.L}</span> ${AREA[a.area]} — ${esc(a.prompt)}</summary>${a.passage ? `<div class="passage jp sm">${A.fmt(a.passage)}</div>` : ''}<div class="jp" style="font-size:20px">${a.glyph}</div>${a.say && a.area === 'l' ? A.sayBtn(a.say, T('Dinle', 'Listen')) : ''}<p>${T('Senin cevabın', 'Your answer')}: <b>${a.given === '?' ? T('bilmiyorum', "don't know") : esc(String(a.given))}</b> · ${T('Doğrusu', 'Correct')}: <b class="jp">${A.fmt(String(a.ans))}</b></p>${a.ex ? `<p class="muted sm">${A.fmt(a.ex)}</p>` : ''}</details>`).join('') || `<p class="muted">${T('Yanlış yok!', 'No mistakes!')}</p>`}
  </div>`;
};
function recs(minus, res) {
  const L = res.study, lk = L === 'N5' ? '' : `lv-${L.toLowerCase()}-`;
  const link = (h, t) => `<a href="${A.enHash('#' + h)}">${t}</a>`;
  const out = [];
  if (!res.level) out.push(T(`Önce ${link('kana', 'hiragana ve katakana')} öğren; ${link('kana-tespit', 'kana tespiti')} eksik karakterlerini gösterir.`, 'Learn kana first.'));
  out.push(T(`${L} ${link(L === 'N5' ? 'dersler' : 'lv-' + L.toLowerCase(), 'derslerine')} sırayla başla; her derste alıştırmayı %80'in üstünde bitir.`, `Start ${L} lessons in order.`));
  if (minus.includes('v')) out.push(T(`Kelime: her gün 10 yeni kelime + tekrarlar (${link(L === 'N5' ? 'kelime' : lk + 'kelime', 'Kelime')}).`, 'Vocabulary: 10 new words a day.'));
  if (minus.includes('k')) out.push(T(`Kanji okuma: önce ${link('kanji-okuma', 'on/kun okunuş rehberini')} oku, sonra kanji okunuş sınavlarını çöz.`, 'Kanji: read the on/kun guide.'));
  if (minus.includes('g')) out.push(T('Gramer: derslerdeki "Sık yapılan hatalar" ve "Karşılaştırma" bölümlerine özellikle dikkat et.', 'Grammar: review mistakes and comparisons.'));
  if (minus.includes('r')) out.push(T(`Okuma: günde bir kısa metin oku (${link(L === 'N5' ? 'okuma' : lk + 'oku', 'Okuma')}); önce soruları oku, sonra metinde cevabı ara.`, 'Reading: one short text a day.'));
  if (minus.includes('l')) out.push(T(`Dinleme: diyalogları önce metinsiz dinle, sonra gölgeleme yap (${link(L === 'N5' ? 'dinleme' : lk + 'dinle', 'Dinleme')}).`, 'Listening: listen first, then shadow.'));
  out.push(T('Günde 20–40 dakika düzenli çalışmak, ara ara uzun çalışmaktan daha etkilidir.', 'Short daily sessions beat long irregular ones.'));
  return out;
}

V['seviye-tespit'] = {
  html() {
    const last = A.S.tests.filter(t => t.type === 'placement').slice(-1)[0];
    return `<div class="crumbs"><a href="#exams">${T('Sınavlar', 'Exams')}</a></div><h2>${T('Seviye tespit sınavı', 'Placement test')}</h2>
    <div class="card"><p>${T('Basamaklı, kısa bir sınav. Her basamak 5 soru; 5\'te 4 doğru yaparsan bir sonrakine geçersin, kalınca sınav biter.', 'A short, step-by-step test. Each step has 5 questions; get 4 of 5 right to move on, and the test ends at the first step you miss.')}</p>
    <ol class="plsteps big">${STEPS.map(s => `<li title="${esc(s.name())}"><span lang="ja">${esc(s.seal)}</span></li>`).join('')}</ol>
    <ul class="sm"><li>${T('Sıra: hiragana → katakana → N5 kelime ve dil bilgisi → N5 kanji → N4 → N4 kanji → … → N1 kanji.', 'Order: hiragana → katakana → N5 vocabulary and grammar → N5 kanji → N4 → N4 kanji → … → N1 kanji.')}</li>
     <li>${T('Kelime ve dil bilgisi soruları furiganalıdır; kanji ayrı basamakta ölçülür. Böylece "konuşuyorum ama kanji bilmiyorum" durumu ayrı görünür.', 'Vocabulary and grammar questions show furigana; kanji is measured in its own step, so "I can speak but not read kanji" shows up separately.')}</li>
     <li>${T('5\'te 3 alırsan şans payını ayırmak için 2 teyit sorusu gelir (7\'de 5 gerekir).', 'If you get 3 of 5, two confirmation questions follow to rule out lucky guesses (5 of 7 needed).')}</li>
     <li>${T('Hiç bilmeyen biri için 5 soru; N1\'e kadar her şeyi bilen biri için en fazla 60 soru.', '5 questions for a complete beginner; at most 60 for someone who knows everything up to N1.')}</li>
     <li>${T('Tahmin yürütme, bilmediğinde "Bilmiyorum"a bas. Dinleme için sesi aç.', 'Don\'t guess; press "I don\'t know". Turn your sound on for listening.')}</li></ul>
    <div class="row"><button class="btn pri" id="pl-go">${last ? T('Yeniden başla', 'Start again') : T('Başla', 'Start')}</button><button class="btn" id="pl-zero">${T('Hiç Japonca bilmiyorum', 'I don\'t know any Japanese')}</button></div></div>
    <p class="muted sm">${T('Sadece hiragana/katakana eksiklerini bulmak için:', 'Only kana gaps:')} <a href="#kana-test">${T('Kana tespiti', 'Kana check')}</a></p>
    ${last ? `<h3>${T('Son sonuç', 'Last result')} (${last.date})</h3>${A.placementReport(last, false)}` : ''}`;
  },
  bind() { $('#pl-go').onclick = start; $('#pl-zero').onclick = A.placementSkip; bindReport(); }
};
// Tebrik yalnız sınav az önce bittiyse bir kez çıkar (sayfa yenilenince, sonradan açılınca ya da sonuç yokken değil)
let justDone = false;
V['seviye-tespit-sonuc'] = {
  html() { const last = A.S.tests.filter(t => t.type === 'placement').slice(-1)[0]; if (!last) { setTimeout(() => location.replace('#placement'), 0); return ''; } return `<div class="crumbs"><a href="#exams">${T('Sınavlar', 'Exams')}</a> › <a href="#placement">${T('Seviye tespiti', 'Placement')}</a></div><h2>${T('Sonuç', 'Result')}</h2>${A.placementReport(last, false)}`; },
  bind() { bindReport(); if (justDone) { justDone = false; A.celebrate && A.celebrate('placement'); } }
};
function bindReport() {
  const d = $('#pl-detail'); if (d) d.onclick = () => { const m = $('#pl-more'); m.hidden = !m.hidden; d.setAttribute('aria-expanded', String(!m.hidden)); d.textContent = m.hidden ? T('Ayrıntıları gör', 'Show details') : T('Ayrıntıları gizle', 'Hide details'); };
  $$('[data-setstudy]').forEach(b => b.onclick = () => { A.setLevel(b.dataset.setstudy); location.hash = '#journey'; });
  A.bindSay($('#view'));
}
})();
