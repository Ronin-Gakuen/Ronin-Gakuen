/* Ronin Gakuen — uyarlanabilir seviye tespit sınavı (N5 → N1)
   Her aşama bir seviye: 7 soru (kelime 2, kanji okunuşu 1, gramer 2, okuma 1, dinleme 1).
   Aşamada 7'de 5 ve üzeri → bir üst seviyeye geçilir; altında kalınca sınav biter.
   En fazla 35 soru; yeni başlayan biri için 7 soruda biter. Sınav sırasında doğru/yanlış gösterilmez.
   Sonunda: tahmini seviye, önerilen çalışma seviyesi ve isteğe bağlı ayrıntılı rapor (artılar, eksikler, yanlışlar). */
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

let run = null;
function start() {
  run = { stage: 0, answers: [], qs: [], i: 0, t0: Date.now() };
  nextStage();
}
async function nextStage() {
  const L = LEVELS[run.stage];
  if (L !== 'N5') { $('#view').innerHTML = `<p class="muted c">${L} ${T('soruları hazırlanıyor…', 'loading…')}</p>`; try { await A.loadLevel(L); } catch (e) { return finish(); } }
  run.qs = stageQuestions(L); run.i = 0; render();
}
function render() {
  const q = run.qs[run.i], total = run.stage * PER + run.i + 1;
  const L = LEVELS[run.stage];
  $('#view').innerHTML = `<div class="sess pl">
   <div class="shead"><button class="btn sm" id="pl-x" aria-label="${T('Çık', 'Quit')}">✕</button><div class="bar"><i style="width:${(run.stage * PER + run.i) / (LEVELS.length * PER) * 100}%;background:var(--indigo)"></i></div><span class="muted">${total}</span></div>
   <p class="prompt"><b>${T('Seviye tespiti', 'Placement')}</b> · ${T('aşama', 'stage')} ${run.stage + 1}/5 (${L}) · ${esc(q.prompt)}</p>
   ${q.passage ? `<div class="passage jp">${A.fmt(q.passage)}</div>` : ''}
   <div class="genko ${q.cls === 'long' ? 'wide' : ''}"><div class="g ${q.cls || ''}">${q.glyph}</div></div>
   ${q.listen ? `<div class="row c"><button class="btn" id="pl-say">🔊 ${T('Tekrar dinle', 'Replay')}</button></div>` : ''}
   <div class="opts">${q.opts.map((o, k) => `<button class="opt" data-o="${k}"><span class="k">${k + 1}</span><span class="${q.optJp || /[぀-ヿ一-鿿]/.test(o) ? 'jp' : ''}">${A.fmt(String(o))}</span></button>`).join('')}</div>
   <div class="row c" style="margin-top:10px"><button class="btn sm" id="pl-idk">${T('Bilmiyorum', "I don't know")}</button></div>
   <p class="kbd">${T('Sınav boyunca doğru/yanlış gösterilmez; sonuçlar sonda.', 'No feedback during the test; results at the end.')}</p></div>`;
  if (q.listen) { setTimeout(() => A.speak(q.say), 250); $('#pl-say').onclick = () => A.speak(q.say); }
  $$('[data-o]').forEach(b => b.onclick = () => answer(q.opts[+b.dataset.o]));
  $('#pl-idk').onclick = () => answer('?');
  $('#pl-x').onclick = () => { if (confirm(T('Sınavdan çıkılsın mı? Sonuç kaydedilmez.', 'Quit? Result will not be saved.'))) { run = null; location.hash = '#seviye-tespit'; A.route(); } };
}
function onKey(e) { if (!run || !$('.pl')) return; const n = +e.key; if (n >= 1 && n <= 4) { const b = $(`[data-o="${n - 1}"]`); if (b) b.click(); } }
document.addEventListener('keydown', onKey);
A.placementState = () => run; // test ve hata ayıklama için (salt okunur kullanım)
function answer(v) {
  const q = run.qs[run.i];
  run.answers.push({ L: q.plLevel, area: q.plArea, ok: v === q.ans, given: v, ans: q.ans, glyph: q.glyph, prompt: q.prompt, passage: q.passage || null, ex: q.ex || '', say: q.say || '' });
  A.stat(q.plArea === 'g' ? 'g' : q.plArea === 'k' ? 'k' : 'v', v === q.ans);
  run.i++;
  if (run.i < run.qs.length) return render();
  const ok = run.answers.filter(a => a.L === LEVELS[run.stage] && a.ok).length;
  if (ok >= PASS && run.stage < LEVELS.length - 1) { run.stage++; return nextStage(); }
  finish();
}
function finish() {
  const by = {}; LEVELS.forEach(L => by[L] = { n: 0, ok: 0 });
  run.answers.forEach(a => { by[a.L].n++; if (a.ok) by[a.L].ok++; });
  let passed = -1; LEVELS.forEach((L, k) => { if (by[L].n && by[L].ok >= PASS) passed = k; });
  const level = passed >= 0 ? LEVELS[passed] : null;
  const next = passed + 1 < LEVELS.length ? LEVELS[passed + 1] : 'N1';
  const near = passed + 1 < LEVELS.length && by[LEVELS[passed + 1]] && by[LEVELS[passed + 1]].n && by[LEVELS[passed + 1]].ok >= PASS - 1;
  const res = { type: 'placement', date: today(), level, study: level ? next : 'N5', near, by, answers: run.answers, secs: Math.round((Date.now() - run.t0) / 1000) };
  A.S.tests.push(res); A.save(); run = null;
  location.hash = '#seviye-tespit-sonuc'; A.route();
}
A.placementReport = function (res, open) {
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
   <div class="row"><button class="btn pri" data-setstudy="${res.study}">${res.study} ${T('seviyesini aktif yap', 'make active')}</button><button class="btn" id="pl-detail" aria-expanded="${open ? 'true' : 'false'}">${T('Ayrıntıları gör', 'Show details')}</button><a class="btn ghost" href="#seviye-tespit">${T('Yeniden yap', 'Retake')}</a></div>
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
  const link = (h, t) => `<a href="#${h}">${t}</a>`;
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
    return `<div class="crumbs"><a href="#sinavlar">${T('Sınavlar', 'Exams')}</a></div><h2>${T('Seviye tespit sınavı', 'Placement test')}</h2>
    <div class="card"><p>${T('Kısa ve uyarlanabilir bir sınav: N5 sorularıyla başlar; bir seviyenin 7 sorusundan en az 5\'ini doğru cevaplarsan bir üst seviyeye geçer. Kelime, kanji okuma, gramer, okuma ve dinleme sorularından oluşur.', 'Short adaptive test from N5 up.')}</p>
    <ul class="sm"><li>${T('Süre: yaklaşık 5–20 dakika (en fazla 35 soru).', 'About 5–20 minutes (max 35 questions).')}</li><li>${T('Bilmediğin soruda tahmin yürütme, "Bilmiyorum"a bas; sonuç daha doğru çıkar.', 'Press "I don\'t know" instead of guessing.')}</li><li>${T('Sınav boyunca doğru/yanlış gösterilmez. Sonunda seviyen ve istersen ayrıntılı rapor gösterilir.', 'Detailed report at the end.')}</li><li>${T('Dinleme sorusu için sesi aç.', 'Turn sound on.')}</li></ul>
    <button class="btn pri" id="pl-go">${last ? T('Yeniden başla', 'Start again') : T('Başla', 'Start')}</button></div>
    <p class="muted sm">${T('Sadece hiragana/katakana eksiklerini bulmak için:', 'Only kana gaps:')} <a href="#kana-tespit">${T('Kana tespiti', 'Kana check')}</a></p>
    ${last ? `<h3>${T('Son sonuç', 'Last result')} (${last.date})</h3>${A.placementReport(last, false)}` : ''}`;
  },
  bind() { $('#pl-go').onclick = start; bindReport(); }
};
V['seviye-tespit-sonuc'] = {
  html() { const last = A.S.tests.filter(t => t.type === 'placement').slice(-1)[0]; return last ? `<div class="crumbs"><a href="#sinavlar">${T('Sınavlar', 'Exams')}</a> › <a href="#seviye-tespit">${T('Seviye tespiti', 'Placement')}</a></div><h2>${T('Sonuç', 'Result')}</h2>${A.placementReport(last, false)}` : `<p><a href="#seviye-tespit">${T('Seviye tespiti', 'Placement')}</a></p>`; },
  bind() { bindReport(); A.celebrate && A.celebrate('placement'); }
};
function bindReport() {
  const d = $('#pl-detail'); if (d) d.onclick = () => { const m = $('#pl-more'); m.hidden = !m.hidden; d.setAttribute('aria-expanded', String(!m.hidden)); d.textContent = m.hidden ? T('Ayrıntıları gör', 'Show details') : T('Ayrıntıları gizle', 'Hide details'); };
  $$('[data-setstudy]').forEach(b => b.onclick = () => { A.setLevel(b.dataset.setstudy); location.hash = '#bugun'; });
  A.bindSay($('#view'));
}
})();
