/* Ronin Gakuen — soru motoru, oturumlar, sınav kurucular, çeviri denetleyici, çizgi sırası */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, shuffle, sample, ITEM, N5 } = A;

/* ---------- çeldiriciler ---------- */
function distract(id, field, n, filter) {
  const it = ITEM[id]; let pool;
  if (it.kind === 'kana') {
    pool = A.KANA[it.script].filter(x => x !== id && !'ぢづヂヅ'.includes(ITEM[x].ch) && (['dak', 'yoon'].includes(ITEM[x].set)) === (['dak', 'yoon'].includes(it.set)));
    const sim = A.SIMILAR.find(g => g.includes(it.ch)); const s = sim ? pool.filter(x => sim.includes(ITEM[x].ch)) : [];
    pool = [...shuffle(s), ...shuffle(pool.filter(x => !s.includes(x)))];
  } else if (it.kind === 'word') {
    const src = it.lv ? Object.keys(ITEM).filter(x => ITEM[x].kind === 'word' && ITEM[x].lv === it.lv && !/〜/.test(ITEM[x].w) && Math.abs(ITEM[x].r.length - it.r.length) <= 2) : Object.keys(N5.vocab);
    const same = src.filter(x => x !== id && ITEM[x].c === it.c);
    const other = src.filter(x => x !== id && ITEM[x].c !== it.c);
    pool = [...shuffle(same), ...shuffle(other)];
  } else pool = shuffle(Object.keys(ITEM).filter(x => x !== id && ITEM[x].kind === it.kind && ITEM[x].lv === it.lv));
  if (filter) pool = pool.filter(filter);
  const out = [], seen = new Set([field(it)]);
  for (const x of pool) { const v = field(ITEM[x]); if (v && !seen.has(v)) { seen.add(v); out.push(v); } if (out.length >= n) break; }
  return out;
}
const hasKanji = s => /[一-鿿]/.test(s);
const wordRuby = v => hasKanji(v.w) ? `{${v.w.replace(/〜/g, '')}|${v.r.replace(/〜/g, '')}}` : v.w;

/* ---------- soru kurucular ---------- */
A.qKana = function (id, mode) {
  const it = ITEM[id], big = it.ch.length > 1 ? 'mid' : '';
  if (mode === 'type') return { id, area: 'kn', glyph: esc(it.ch), cls: big, prompt: 'Okunuşunu romaji ile yaz', type: 'romaji', ans: it.ro, say: it.ch, sayAfter: true };
  if (mode === 'write') return { id, area: 'kn', glyph: esc(it.ro[0]), cls: 'mid', prompt: A.T ? A.T((it.script === 'h' ? 'Hiragana' : 'Katakana') + ' ile yaz', 'Write it in ' + (it.script === 'h' ? 'hiragana' : 'katakana')) : (it.script === 'h' ? 'Hiragana' : 'Katakana') + ' ile yaz', type: 'kana', kanaScript: it.script, ans: [it.ch], say: it.ch, sayAfter: true, after: `<span class="jp big">${esc(it.ch)}</span> <button class="btn sm" data-stroke="${esc(it.ch)}">${TT('Çizgi sırası', 'Stroke order')}</button>` };
  if (mode === 'listen') return { id, area: 'kn', glyph: '🔊', prompt: 'Duyduğun karakteri seç', opts: shuffle([it.ch, ...distract(id, x => x.ch, 3)]), ans: it.ch, optJp: true, say: it.ch, listen: true };
  return { id, area: 'kn', glyph: esc(it.ch), cls: big, prompt: 'Okunuşu hangisi?', opts: shuffle([it.ro[0], ...distract(id, x => x.ro[0], 3)]), ans: it.ro[0], say: it.ch, sayAfter: true };
};
A.qKanji = function (id, mode) {
  const it = ITEM[id];
  const words = (it.ws || []).map(w => ITEM[w]).filter(v => v && hasKanji(v.w) && !/〜/.test(v.w));
  if (mode === 'read' && words.length) {
    const v = sample(words, 1)[0];
    const opts = [v.r, ...distract(v.id, x => x.r, 3, x => ITEM[x].r.length >= v.r.length - 1 && ITEM[x].r.length <= v.r.length + 2 && /^[ぁ-ゟー]+$/.test(ITEM[x].r) && !/〜/.test(ITEM[x].w))];
    // açıklama önce sorulan kelimenin kendi anlamını göstermeli (özellikle hatachi/二十歳 gibi okunuşu
    // kanjinin on'yomi/kun'yomi'siyle örtüşmeyen kelimelerde, salt kanji bilgisi anlamı tamamen gizliyordu)
    const after = `<div class="jp" style="font-size:22px">${A.fmt(wordRuby(v))}</div><div class="muted">${esc(v.tr)}</div>` + A.kanjiMini(it);
    return { id, area: 'k', glyph: esc(v.w), cls: v.w.length > 2 ? 'long' : 'mid', prompt: 'Bu kelimenin okunuşu hangisi?', opts: shuffle(opts), ans: v.r, optJp: true, say: v.r, sayAfter: true, after };
  }
  return { id, area: 'k', glyph: esc(it.ch), prompt: 'Anlamı hangisi?', opts: shuffle([it.tr, ...distract(id, x => x.tr, 3)]), ans: it.tr, after: A.kanjiMini(it) };
};
// Öğrencinin henüz öğrenmediği kanji: okunuşu sorulmaz, kanji furiganalı gösterilir.
// Bilinen kanji = ders bağlamında o derse kadar öğretilenler + daha önce çalışılmış (kaydı olan) kanjiler.
A.lessonKanjiCtx = null;
A.kanjiKnown = w => [...w].filter(c => /[一-鿿]/.test(c)).every(c => (A.lessonKanjiCtx && A.lessonKanjiCtx.has(c)) || !!A.S.items['kj:' + c]);
// okunuş türü: 〜 ekli (sayaç), yalnız hiragana, diğer (katakana karışık)
const rKind = r => /[〜～]/.test(r) ? 'affix' : /^[ぁ-ゟー]+$/.test(r) ? 'h' : 'x';
// örnek cümlede kelimenin yerini boşluk yap (furigana korunur). Kelime cümlede sözlük biçimiyle geçmiyorsa null
A.clozeOf = function (v) {
  const w = String(v.w || '').replace(/〜/g, ''); if (!v.ex || !w || w.length > 8) return null;
  const toks = []; String(v.ex).replace(/\{([^|{}]+)\|([^|{}]+)\}|([^{]+?)(?=\{|$)|(\{)/g, (m, b, r, t, br) => { if (b) toks.push({ s: b, raw: m }); else [...(t || br || '')].forEach(c => toks.push({ s: c, raw: c })); return ''; });
  const plain = toks.map(t => t.s).join(''), at = plain.indexOf(w); if (at < 0) return null;
  let pos = 0, out = '', done = false;
  for (const t of toks) {
    const a = pos, b = pos + t.s.length; pos = b;
    if (b <= at || a >= at + w.length) { out += t.raw; continue; }
    if (a < at || b > at + w.length) return null; // yakut parçası kelimeyle tam örtüşmüyor
    if (!done) { out += '＿＿＿'; done = true; }
  }
  return done && out.replace(/＿＿＿/, '').replace(/\{[^}]*\}|[\s。、！？「」]/g, '').length >= 2 ? out : null;
};
A.qWord = function (id, mode) {
  const v = ITEM[id];
  const auto = !mode, untaught = hasKanji(v.w) && !A.kanjiKnown(v.w);
  const after = `<div class="jp" style="font-size:22px">${A.fmt(wordRuby(v))}</div><div class="muted">${esc(v.tr)}</div><div class="exs">${A.fmt(v.ex)}<br><span class="muted">${esc(v.et)}</span></div>`;
  if (!mode) mode = hasKanji(v.w) && !untaught && Math.random() < 0.34 ? 'read' : (Math.random() < 0.5 ? 'jp2tr' : 'tr2jp');
  if (auto && mode === 'read' && untaught) mode = 'jp2tr';
  if (auto && Math.random() < 0.25 && A.clozeOf(v)) mode = 'cloze';
  if (mode === 'cloze') {
    const cz = A.clozeOf(v);
    if (cz) { const rb = o => hasKanji(o.w) ? wordRuby(o) : o.w.replace(/〜/g, ''); const a = rb(v); return { id, area: 'v', glyph: A.fmt(cz) + (v.et ? `<div class="muted sm" style="font-size:15px;margin-top:6px">${esc(v.et)}</div>` : ''), cls: 'long', prompt: A.T ? A.T('Boşluğa hangisi gelir?', 'Which word fills the blank?') : 'Boşluğa hangisi gelir?', opts: shuffle([a, ...distract(id, rb, 3, x => !/〜/.test(ITEM[x].w))]), ans: a, optJp: true, say: v.r, sayAfter: true, after }; }
    mode = 'jp2tr';
  }
  if (mode === 'listen') return { id, area: 'v', glyph: '🔊', prompt: 'Duyduğun kelimenin anlamı?', opts: shuffle([v.tr, ...distract(id, x => x.tr, 3)]), ans: v.tr, say: v.r, listen: true, after };
  if (mode === 'read' && hasKanji(v.w)) return { id, area: 'v', glyph: esc(v.w), cls: v.w.length > 3 ? 'long' : 'mid', prompt: 'Okunuşu hangisi?', opts: shuffle([v.r, ...distract(id, x => x.r, 3, x => rKind(ITEM[x].r) === rKind(v.r))]), ans: v.r, optJp: true, say: v.r, sayAfter: true, after };
  if (mode === 'tr2jp') { const rb = o => hasKanji(o.w) && !A.kanjiKnown(o.w) ? wordRuby(o) : o.w; const a = rb(v); return { id, area: 'v', glyph: esc(v.tr), cls: 'long', prompt: 'Japoncası hangisi?', opts: shuffle([a, ...distract(id, rb, 3)]), ans: a, optJp: true, say: v.r, sayAfter: true, after }; }
  return { id, area: 'v', glyph: A.fmt(wordRuby(v)), cls: v.w.length > 4 ? 'long' : 'mid', prompt: 'Türkçesi hangisi?', opts: shuffle([v.tr, ...distract(id, x => x.tr, 3)]), ans: v.tr, say: v.r, sayAfter: true, after };
};
A.qGram = function (id) { const it = ITEM[id]; return { id, area: 'g', glyph: A.fmt(it.q), cls: 'long', prompt: 'Doğru olanı seç', opts: shuffle(it.o), ans: it.a, ex: it.ex }; };
A.qRaw = function (q, area, extra) { // [soru, cevap, seçenekler, açıklama]
  return Object.assign({ id: null, raw: q, area, glyph: A.fmt(q[0]), cls: 'long', prompt: 'Doğru olanı seç', opts: shuffle(q[2]), ans: q[1], ex: q[3] }, extra || {});
};
A.qFor = function (id, opt = {}) {
  const it = ITEM[id]; if (!it) return null;
  if (it.kind === 'kana') return A.qKana(id, opt.listen ? 'listen' : (opt.kanaMode || A.S.settings.kanaMode));
  if (it.kind === 'kanji') return A.qKanji(id, Math.random() < 0.5 ? 'read' : 'mean');
  if (it.kind === 'word') return A.qWord(id, opt.listen ? 'listen' : opt.wordMode);
  if (it.kind === 'gram') return A.qGram(id);
  return null;
};

/* ---------- oturum motoru ---------- */
let sess = null, timerT = null;
function TT(tr, en) { return A.T ? A.T(tr, en) : tr; }
Object.defineProperty(A, 'sess', { get: () => sess, set: v => { sess = v; } });
A.startSession = function (qs, o) {
  qs = qs.filter(Boolean);
  if (!qs.length) return A.toast('Çalışılacak soru yok');
  if (qs.some(q => q.listen) && !A.canSpeak()) { qs = qs.filter(q => !q.listen); if (!qs.length) return A.toast('Bu cihazda Japonca ses yok; dinleme soruları atlanamıyor'); A.toast('Ses olmadığı için dinleme soruları çıkarıldı'); }
  sess = { qs, i: 0, ok: 0, done: 0, wrong: [], res: [], requeued: new Set(), o: Object.assign({ mode: 'practice', title: 'Çalışma' }, o), t0: Date.now() };
  // Deneme sınavı (o.defer): gerçek JLPT gibi cevap hemen değerlendirilmez; soru soru gezilip cevap değiştirilebilir,
  // doğru cevaplar ve puan sınav bitince görünür. Seçimler sess.pick'te, puanlama endSession'da (gradeDeferred).
  if (sess.o.defer && sess.o.mode !== 'practice') { sess.defer = true; sess.pick = []; }
  $$('#nav a').forEach(a => a.classList.remove('on'));
  clearInterval(timerT);
  if (sess.o.limit) { sess.deadline = Date.now() + sess.o.limit * 1000; timerT = setInterval(() => { if (!sess) return clearInterval(timerT); const left = Math.max(0, Math.round((sess.deadline - Date.now()) / 1000)); const el = $('#s-timer'); if (el) el.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (!left) { clearInterval(timerT); A.toast('Süre doldu'); sess.timeUp = true; endSession(false); } }, 500); }
  renderQ();
};
function optHtml(p, o, k) { return `<button class="btn opt ${p.optJp ? 'jp' : ''}" data-o="${k}">${p.optJp || /\{/.test(o) ? A.fmt(o) : esc(o)}</button>`; }
function renderQ() {
  const s = sess; if (s.i >= s.qs.length) return endSession();
  if (s.defer && !s.qs[s.i].type) return renderDeferQ();
  const p = s.qs[s.i]; s.ans = null;
  const exam = s.o.mode !== 'practice';
  $('#view').innerHTML = `<div class="sess">
   <div class="shead"><button class="btn sm" id="s-x" aria-label="Bitir">✕</button><div class="bar"><i style="width:${s.i / s.qs.length * 100}%;background:var(--indigo)"></i></div><span class="muted">${s.i + 1}/${s.qs.length}</span>${s.o.limit ? '<span class="pill" id="s-timer">⏱</span>' : ''}</div>
   <p class="prompt"><b>${esc(s.o.title)}</b>${p.sec ? ' · ' + esc(p.sec) : ''} · ${esc(p.prompt)}</p>
   ${p.passage ? `<div class="passage jp">${A.fmt(p.passage)}</div>` : ''}
   <div class="genko ${p.cls === 'long' ? 'wide' : ''}"><div class="g ${p.cls || ''}">${p.glyph}</div><div id="stamp"></div></div>
   ${p.listen ? `<div class="row c"><button class="btn" id="s-say">🔊 ${A.T ? A.T('Tekrar dinle', 'Replay') : 'Tekrar dinle'}</button></div>` : ''}
   ${p.type ? `<form id="s-f" class="row nowrap"><input type="text" id="s-in" autocomplete="off" autocapitalize="off" spellcheck="false" ${p.type === 'romaji' ? 'lang="en"' : 'lang="ja"'} aria-label="Cevap"><button class="btn pri" type="submit">Kontrol</button></form>
     <div class="row c" style="margin-top:10px"><button class="btn" id="s-idk">Bilmiyorum</button></div>`
     : `<div class="opts">${p.opts.map((o, k) => optHtml(p, o, k)).join('')}</div>${exam || s.o.tespit ? '' : ''}<div class="row c" style="margin-top:10px"><button class="btn sm" id="s-idk">Bilmiyorum</button></div>`}
   <div class="fb" id="s-fb"></div>
   <div class="row c s-nextrow"><button class="btn ind" id="s-next" hidden>Sonraki →</button></div>
   <p class="kbd">${p.type ? TT('Enter: kontrol / sonraki', 'Enter: check / next') : TT('1–4: şık seç · 0: bilmiyorum · Enter: sonraki', "1–4: pick · 0: don't know · Enter: next")}${p.say ? TT(' · R: dinle', ' · R: listen') : ''}${TT(' · Esc: çık · ?: kısayollar', ' · Esc: quit · ?: shortcuts')}</p></div>`;
  $('#s-x').onclick = () => { if (exam && !confirmAbort()) return; endSession(true); };
  if (p.listen) { A.speak(p.say); $("#s-say").onclick = () => A.speak(p.say); } // hemen: iOS zamanlayıcıyla başlayan sesi engeller
  if (p.type) {
    const inp = $('#s-in');
    if (p.type === 'kana' && A.attachKanaIME) A.attachKanaIME(inp, { mode: p.kanaScript || (/katakana/i.test(p.prompt || '') ? 'k' : undefined), before: false });
    inp.focus();
    $('#s-f').onsubmit = ev => { ev.preventDefault(); if (s.ans === null) { if (!inp.value.trim()) return; answer(matchAns(p, inp.value), inp.value); } else next(); };
  } else $$('[data-o]').forEach(b => b.onclick = () => { if (s.ans !== null) return; const v = p.opts[+b.dataset.o]; answer(v === p.ans, v, b); });
  $('#s-idk').onclick = () => { if (s.ans === null) answer(false, '?'); };
  $('#s-next').onclick = next;
}
/* Deneme sınavı sorusu: seçim işaretlenir ama doğru/yanlış gösterilmez; Önceki/Sonraki ile gezilir, son soruda "Sınavı bitir". */
function renderDeferQ() {
  const s = sess, p = s.qs[s.i], last = s.i === s.qs.length - 1;
  const answered = s.pick.filter(x => x !== undefined).length;
  $('#view').innerHTML = `<div class="sess s-defer">
   <div class="shead"><button class="btn sm" id="s-x" aria-label="${TT('Bitir', 'Quit')}">✕</button><div class="bar"><i style="width:${answered / s.qs.length * 100}%;background:var(--indigo)"></i></div><span class="muted">${s.i + 1}/${s.qs.length}</span>${s.o.limit ? '<span class="pill" id="s-timer">⏱</span>' : ''}</div>
   <p class="prompt"><b>${esc(s.o.title)}</b>${p.sec ? ' · ' + esc(p.sec) : ''} · ${esc(p.prompt)}</p>
   ${p.passage ? `<div class="passage jp">${A.fmt(p.passage)}</div>` : ''}
   <div class="genko ${p.cls === 'long' ? 'wide' : ''}"><div class="g ${p.cls || ''}">${p.glyph}</div></div>
   ${p.listen ? `<div class="row c"><button class="btn" id="s-say">🔊 ${TT('Tekrar dinle', 'Replay')}</button></div>` : ''}
   <div class="opts">${p.opts.map((o, k) => optHtml(p, o, k)).join('')}</div>
   <p class="muted sm c s-dnote">${TT('Cevabını sınav bitene kadar değiştirebilirsin. Doğru cevaplar sonda görünür.', 'You can change your answer until you finish. Correct answers are shown at the end.')} · ${TT(`${answered}/${s.qs.length} cevaplandı`, `${answered}/${s.qs.length} answered`)}</p>
   <div class="row c s-nextrow live s-dnav">${s.i ? `<button class="btn" id="s-prev">← ${TT('Önceki', 'Back')}</button>` : ''}<button class="btn ${last ? 'pri' : 'ind'}" id="s-next">${last ? TT('Sınavı bitir', 'Finish exam') : TT('Sonraki →', 'Next →')}</button></div>
   <p class="kbd">${TT('1–4: şık seç · ←/→: önceki/sonraki · Esc: çık', '1–4: pick · ←/→: back/next · Esc: quit')}</p></div>`;
  const mark = () => $$('[data-o]').forEach(b => { const on = p.opts[+b.dataset.o] === s.pick[s.i]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  mark();
  $('#s-x').onclick = () => { if (!confirmAbort()) return; endSession(true); };
  if (p.listen) { A.speak(p.say); $('#s-say').onclick = () => A.speak(p.say); }
  $$('[data-o]').forEach(b => b.onclick = () => {
    s.pick[s.i] = p.opts[+b.dataset.o]; mark();
    const n = s.pick.filter(x => x !== undefined).length, note = $('.s-dnote'), bar = $('.shead .bar i');
    if (bar) bar.style.width = (n / s.qs.length * 100) + '%';
    if (note) note.textContent = note.textContent.replace(/\d+\/\d+/, n + '/' + s.qs.length);
  });
  const pv = $('#s-prev'); if (pv) pv.onclick = () => deferGo(-1);
  $('#s-next').onclick = () => last ? deferFinish() : deferGo(1);
}
function deferGo(d) { const s = sess; if (!s) return; s.i = Math.max(0, Math.min(s.qs.length - 1, s.i + d)); if (window.scrollY) window.scrollTo(0, 0); renderQ(); }
let finishArmed = 0;
function deferFinish() {
  const s = sess; if (!s) return;
  const blank = s.qs.length - s.pick.filter(x => x !== undefined).length;
  if (blank && Date.now() - finishArmed > 4000) {
    finishArmed = Date.now();
    const first = s.qs.findIndex((q, k) => s.pick[k] === undefined && !q.type);
    A.toast(TT(`${blank} soru boş. Boşlar yanlış sayılır; bitirmek için tekrar bas.`, `${blank} unanswered (counted as wrong). Press again to finish.`));
    if (first >= 0 && first !== s.i) { s.i = first; renderQ(); }
    return;
  }
  endSession(false);
}
// Sınav bitince seçimleri sırayla puanla (cevap ekranındaki answer() ile aynı kayıt). Süre dolduysa boşlar cevapsız sayılır
// (sonuç ekranı r.unanswered'ı gösterir); kişi bitirdiyse boşlar "bilmiyorum" olarak yanlış sayılır.
function gradeDeferred(s) {
  if (s.graded) return; s.graded = true;
  s.qs.forEach((p, k) => {
    if (p.type && s.res.some(r => r.p === p)) return; // yazmalı soru zaten anında puanlandı
    const v = s.pick[k];
    if (v === undefined && s.timeUp) return;
    record(s, p, v !== undefined && v === p.ans, v === undefined ? '?' : v);
  });
}
function record(s, p, ok, given) {
  s.done++; if (ok) s.ok++;
  s.res.push({ p, ok, given });
  if (p.id && s.o.srs !== false) A.grade(p.id, ok); else if (p.area) { A.stat(p.area, ok); const L = A.dayLog(); L.r++; if (ok) L.c++; A.save(); }
  if (!ok) s.wrong.push(p);
  if (s.o.onAnswer) s.o.onAnswer(p, ok, s);
}
function matchAns(p, v) {
  p._scriptMiss = false;
  if (p.type === 'romaji') { const n = x => x.trim().toLowerCase().replace(/\s+/g, ''); return p.ans.map(n).includes(n(v)); }
  if (A.romajiToKana && /[a-z]/i.test(v)) v = A.romajiToKana(v, true, 'h');
  // hiragana ile katakana AYRI sayılır; uzun ünlü işareti ー de önemlidir
  const strip = x => String(x).replace(/[\s。、！？!?.,「」・〜]/g, '');
  const n = x => strip(A.plain(x)), m = x => strip(A.reading(x));
  if (p.ans.some(a => n(a) === n(v) || m(a) === n(v))) return true;
  const h = x => A.toH(x);
  if (p.ans.some(a => h(n(a)) === h(n(v)) || h(m(a)) === h(n(v)))) p._scriptMiss = true; // yalnız yazı türü yanlış
  return false;
}
let abortArmed = 0;
function confirmAbort() { if (Date.now() - abortArmed < 4000) return true; abortArmed = Date.now(); A.toast('Çıkmak için ✕ işaretine tekrar bas (sonuç kaydedilmez)'); return false; }
function answer(ok, given, btn) {
  const s = sess, p = s.qs[s.i]; s.ans = { ok, given };
  if (!ok && s.o.mode === 'practice' && p.id && !s.requeued.has(p.id)) { s.requeued.add(p.id); s.qs.push(A.qFor(p.id, { listen: p.listen }) || p); }
  record(s, p, ok, given);
  $('#stamp').innerHTML = ok ? '<div class="stamp">正</div>' : '<div class="stamp x">✕</div>';
  if (A.sfx) A.sfx(ok ? 'ok' : 'bad');
  if (!p.type) $$('[data-o]').forEach(b => { const v = p.opts[+b.dataset.o]; if (v === p.ans) b.classList.add('good'); else if (b === btn) b.classList.add('bad'); b.disabled = true; });
  const ansTxt = Array.isArray(p.ans) ? p.ans.join(' / ') : p.ans;
  const fb = $('#s-fb'); fb.classList.add('show');
  fb.innerHTML = `${ok ? '<div class="okc">Doğru!</div>' : `<div><span class="muted">Doğru cevap:</span> <span class="ans ${p.optJp ? 'jp' : ''}">${/\{/.test(ansTxt) ? A.fmt(ansTxt) : esc(ansTxt)}</span></div>`}
   ${!ok && p._scriptMiss ? `<div class="ex">✍ ${A.T ? A.T('Kelime doğru ama yazı türü yanlış: ' + (/[ァ-ヿ]/.test(Array.isArray(p.ans) ? p.ans[0] : p.ans) ? 'katakana' : 'hiragana') + ' bekleniyordu.', 'Right word, wrong script: ' + (/[ァ-ヿ]/.test(Array.isArray(p.ans) ? p.ans[0] : p.ans) ? 'katakana' : 'hiragana') + ' was expected.') : ''}</div>` : ''}   ${p.ex ? `<div class="ex">💡 ${A.fmt(p.ex)}</div>` : ''}${p.after ? `<div class="after">${p.after}</div>` : ''}
   ${p.say && !p.listen && A.canSpeak() ? `<button class="btn sm" data-say="${esc(p.say)}">🔊 Dinle</button>` : ''}`;
  if (p.id && A.deckBtn && ITEM[p.id] && (ITEM[p.id].kind === 'word' || ITEM[p.id].kind === 'kanji')) fb.insertAdjacentHTML('beforeend', ' ' + A.deckBtn(p.id));
  A.bindSay(fb); bindStroke(fb);
  if (p.sayAfter && p.say && s.o.autoSpeak !== false && A.canSpeak()) A.speak(p.say);
  // Sayfayı kaydırma: soru ekranda kalsın. "Sonraki" satırı CSS ile ekranın altına yapışır (layout.css .s-nextrow.live)
  const nx = $('#s-next'); nx.hidden = false; nx.parentElement.classList.add('live'); nx.focus({ preventScroll: true });
}
function next() { sess.i++; if (window.scrollY) window.scrollTo(0, 0); renderQ(); }
document.addEventListener('keydown', ev => {
  if (!sess || !sess.qs[sess.i] || sess.qs[sess.i].type) return;
  const md = document.getElementById('modal'); if (md && !md.hidden) return; // hata bildirim formu açıkken tuşlar soruyu cevaplamasın (süre işlemeye devam eder)
  const t = ev.target; if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || (t.tagName === 'BUTTON' && ev.key === 'Enter'))) return;
  if (sess.defer) {
    if (/^[1-4]$/.test(ev.key)) { const b = document.querySelector(`[data-o="${+ev.key - 1}"]`); if (b) b.click(); }
    else if (ev.key === 'ArrowRight' && sess.i < sess.qs.length - 1) deferGo(1);
    else if (ev.key === 'ArrowLeft' && sess.i > 0) deferGo(-1);
    return;
  }
  if (sess.ans === null && /^[1-4]$/.test(ev.key)) { const b = document.querySelector(`[data-o="${+ev.key - 1}"]`); if (b) b.click(); }
  else if (sess.ans !== null && ev.key === 'Enter') { ev.preventDefault(); next(); }
});
const AREA = A.AREA = { g: 'Gramer', v: 'Kelime', k: 'Kanji', kn: 'Kana', rd: 'Okuma', ls: 'Dinleme', goi: 'Kelime (文字・語彙)', bunpo: 'Gramer (文法)', dokkai: 'Okuma (読解)', chokai: 'Dinleme (聴解)' };
function summarize(s) {
  const areas = {};
  for (const r of s.res) { const a = r.p.area || 'g'; const x = areas[a] || (areas[a] = { ok: 0, n: 0 }); x.n++; if (r.ok) x.ok++; }
  return { res: s.res, ok: s.ok, n: s.done, pct: s.done ? Math.round(s.ok / s.done * 100) : 0, areas, wrong: s.res.filter(r => !r.ok), min: Math.max(1, Math.round((Date.now() - s.t0) / 60000)) };
}
function endSession(aborted) {
  const s = sess; if (!s) return; sess = null; clearInterval(timerT); A.stopSpeak();
  if (s.defer && !aborted) gradeDeferred(s);
  const r = summarize(s); r.aborted = !!aborted;
  if (s.timeUp) { r.timeUp = true; r.total = s.qs.length; r.unanswered = s.qs.length - s.done; }
  if (s.o.mode !== 'practice' && aborted) { A.route(); return; }
  const custom = s.o.onDone ? s.o.onDone(r) : null; // onDone sonuç HTML'i ve geçme bilgisini döndürebilir
  const pass = custom && custom.pass !== undefined ? custom.pass : r.pct >= 85;
  if (A.sfx) A.sfx(pass ? 'win' : 'done');
  // Başarı paylaşımı: yalnız geçilen ve en az 5 soruluk bir oturumdan sonra, kişi isterse (js/rate.js A.shareResult)
  const canShare = pass && !aborted && r.n >= 5 && !!A.shareResult;
  setTimeout(() => A.checkBadges && A.checkBadges(), 400);
  $('#view').innerHTML = `<div class="sess">
   <div class="genko"><div class="g ${pass ? '' : 'mid'}">${pass ? '合格' : r.pct + '%'}</div>${pass ? '<div class="stamp">正</div>' : ''}</div>
   <h2 class="c">${r.ok} / ${r.n} doğru · %${r.pct}</h2>
   ${custom && custom.html ? custom.html : `<p class="lead c">${pass ? 'Harika. Yanlışların tekrar listesine eklendi.' : 'Yanlış yaptıkların tekrar listesine eklendi; yarın tekrar karşına çıkacak.'} · ~${r.min} dk</p>`}
   ${A.areaTable(r.areas)}
   ${A.wrongList(r.wrong)}
   <div class="row c" style="margin-top:18px">${r.wrong.some(w => w.p.id) && s.o.mode === 'practice' ? '<button class="btn pri" id="e-again">Yanlışları tekrar çalış</button>' : ''}<button class="btn ind" id="e-done">${esc(s.o.doneLabel || 'Devam')}</button>${canShare ? `<button class="btn ghost" id="e-share">↗ ${TT('Paylaş', 'Share')}</button>` : ''}</div></div>`;
  A.bindSay($('#view')); bindStroke($('#view'));
  const ag = $('#e-again'); if (ag) ag.onclick = () => A.startSession(r.wrong.filter(w => w.p.id).map(w => A.qFor(w.p.id, { listen: w.p.listen })), { title: 'Yanlışlar' });
  $('#e-done').onclick = () => { if (s.o.back && location.hash !== s.o.back) location.hash = s.o.back; else A.route(); };
  const sh = $('#e-share'); if (sh) sh.onclick = () => A.shareResult({ title: s.o.title, pct: r.pct, mode: s.o.mode });
  // Oturum bitti: puan isteği (js/rate.js), alışkanlık saati (js/remind.js) ve kimliksiz sayaçlar (js/metrics.js) dinler
  try { window.dispatchEvent(new CustomEvent('rg-sess-end', { detail: { aborted: !!aborted, mode: s.o.mode, defer: !!s.defer, pct: r.pct, n: r.n, pass: !!pass } })); } catch (e) { }
}
A.areaTable = areas => { const e = Object.entries(areas || {}); if (e.length < 2) return ''; return `<table class="atable"><thead><tr><th>Alan</th><th class="num">Doğru</th><th class="num">%</th></tr></thead><tbody>${e.map(([a, x]) => { const p = Math.round(x.ok / x.n * 100); return `<tr class="${p < 60 ? 'weak' : ''}"><td>${esc(AREA[a] || a)}${p < 60 ? ' <span class="pill red">eksik</span>' : ''}</td><td class="num">${x.ok}/${x.n}</td><td class="num">${p}</td></tr>`; }).join('')}</tbody></table>`; };
A.wrongList = wrong => wrong && wrong.length ? `<details class="card" open><summary>Yanlış cevaplar ve açıklamaları (${wrong.length})</summary><ol class="wl">${wrong.map(w => `<li><div class="jp">${w.p.passage ? '' : w.p.glyph}</div><div><span class="muted">Senin cevabın:</span> ${w.given === '?' ? 'bilmiyorum' : (/\{/.test(w.given) ? A.fmt(w.given) : esc(w.given))} · <span class="muted">Doğru:</span> <b>${/\{/.test(String(w.p.ans)) ? A.fmt(String(w.p.ans)) : esc(Array.isArray(w.p.ans) ? w.p.ans.join(' / ') : w.p.ans)}</b></div>${w.p.ex ? `<div class="ex">💡 ${A.fmt(w.p.ex)}</div>` : ''}</li>`).join('')}</ol></details>` : '';

/* ---------- sınav kurucular ---------- */
A.lessonQuiz = function (L) {
  const qs = L.quiz.map((q, i) => A.qGram(`q:${L.id}:${i}`));
  const ids = N5.lessonOrder, upto = ids.slice(0, ids.indexOf(L.id) + 1);
  A.lessonKanjiCtx = new Set(upto.flatMap(i => N5.lessons[i].kanji || []));
  sample(L.words, 2).forEach(w => qs.push(A.qWord(w)));
  A.lessonKanjiCtx = null;
  sample(L.kanji, 1).forEach(k => qs.push(A.qKanji('kj:' + k)));
  return shuffle(qs);
};
A.weekLessons = w => N5.lessonOrder.filter(id => N5.lessons[id].w === w).map(id => N5.lessons[id]);
A.weeklyExam = function (w) {
  const Ls = A.weekLessons(w), R = Object.values(N5.reading).find(r => r.w === w), D = Object.values(N5.listening).find(d => d.w === w);
  const words = Ls.flatMap(L => L.words), kanji = Ls.flatMap(L => L.kanji);
  A.lessonKanjiCtx = new Set(N5.lessonOrder.slice(0, N5.lessonOrder.indexOf(Ls[Ls.length - 1].id) + 1).flatMap(i => N5.lessons[i].kanji || []));
  const qs = [];
  sample(words, 7).forEach((wid, i) => qs.push(Object.assign(A.qWord(wid, i % 3 === 0 ? 'tr2jp' : (i % 3 === 1 && /[一-鿿]/.test(ITEM[wid].w) && A.kanjiKnown(ITEM[wid].w) ? 'read' : 'jp2tr')), { sec: 'Kelime' })));
  sample(kanji, 4).forEach((k, i) => qs.push(Object.assign(A.qKanji('kj:' + k, i % 2 ? 'read' : 'mean'), { sec: 'Kanji' })));
  sample(Ls.flatMap(L => L.quiz.map((q, i) => `q:${L.id}:${i}`)), 9).forEach(id => qs.push(Object.assign(A.qGram(id), { sec: 'Gramer' })));
  if (R) R.texts.forEach(t => t.q.forEach(q => qs.push(A.qRaw(q, 'rd', { sec: 'Okuma', passage: t.jp }))));
  if (D) sample(D.items.filter(it => it.t === 'anla' || (it.t === 'cevap' && it.jp)), 3).forEach(it => qs.push(A.qListen(it)));
  A.lessonKanjiCtx = null;
  return qs;
};
A.qListen = it => it.t === 'anla'
  ? { id: null, area: 'ls', sec: 'Dinleme', glyph: '🔊', prompt: it.q, opts: shuffle(it.o), ans: it.a, ex: it.ex, say: it.jp, listen: true, after: `<details><summary>Metni göster</summary><div class="jp">${A.fmt(it.jp)}</div></details>` }
  : it.sit ? { id: null, area: 'ls', sec: 'Konuşma', glyph: esc(it.sit), cls: 'long', prompt: 'Uygun ifadeyi seç', opts: shuffle(it.o), ans: it.a, optJp: true, ex: it.ex }
  : { id: null, area: 'ls', sec: 'Dinleme', glyph: '🔊', prompt: 'Duyduğuna en uygun cevap', opts: shuffle(it.o), ans: it.a, optJp: true, ex: it.ex, say: it.jp, listen: true, after: `<details><summary>Metni göster</summary><div class="jp">${A.fmt(it.jp)}</div></details>` };
/* N5 deneme sınavı: gerçek JLPT N5 bölüm yapısı, her seferinde havuzdan rastgele sorular.
   Havuz = n5-mock.js (özgün) + n5-exampool.js (özgün ek sorular) + N5 kelime listesinden üretilen okunuş/yazılış soruları.
   Son denemelerde çıkan sorular mümkün olduğunca tekrar edilmez. */
const MOCK_COUNT = { goi1: 7, goi2: 5, goi3: 6, goi4: 3, bun1: 9, bun2: 4, bun3: 1, dok1: 2, dok2: 1, dok3: 1, cho1: 7, cho2: 6, cho3: 5, cho4: 6 }; // passage bölümlerinde sayı = metin sayısı
const SIMILAR_KANA = { 'ソ': 'ン', 'ン': 'ソ', 'シ': 'ツ', 'ツ': 'シ', 'ビ': 'ピ', 'ピ': 'ビ', 'ル': 'レ', 'レ': 'ル', 'ク': 'タ', 'タ': 'ク', 'ウ': 'ワ', 'ワ': 'ウ', 'ヌ': 'ス', 'ス': 'ヌ', 'メ': 'ナ', 'ナ': 'メ', 'ハ': 'バ', 'バ': 'パ', 'パ': 'バ', 'ト': 'ド', 'ド': 'ト', 'テ': 'デ', 'デ': 'テ', 'キ': 'ギ', 'ギ': 'キ', 'カ': 'ガ', 'ガ': 'カ', 'ー': 'ッ', 'ッ': 'ー' };
function genGoi1() { // altı çizili kanjili kelimenin okunuşu (yalnız örnek cümlede aynen {w|r} geçen kelimeler)
  const all = Object.values(N5.vocab), rd = {};
  all.forEach(o => (rd[o.w] = rd[o.w] || new Set()).add(o.r));
  const AMBIG = ['一日', '明日', '昨日', '今日', '私', '何', '一人', '上', '下', '方', '日', '月']; // birden çok okunuşu olan ya da bağlama göre değişen kelimeler
  const V5 = all.filter(v => v.ex && /[一-鿿]/.test(v.w) && !/[〜・]/.test(v.w) && rd[v.w].size === 1 && !AMBIG.includes(v.w) && v.ex.includes('{' + v.w + '|' + v.r + '}'));
  return V5.map(v => {
    const share = o => [...o.r].filter((c, k) => v.r[k] === c).length + [...o.r].filter(c => v.r.includes(c)).length * 0.3;
    const cand = [...new Set(Object.values(N5.vocab).filter(o => o.r !== v.r && !/[〜・]/.test(o.r) && Math.abs(o.r.length - v.r.length) <= 1).map(o => o.r))];
    const d = shuffle(cand).sort((a, b) => share({ r: b }) - share({ r: a })).slice(0, 3); if (d.length < 3) return null;
    return [v.ex.replace('{' + v.w + '|' + v.r + '}', '__' + v.w + '__'), v.r, [v.r, ...d], `${v.w} = ${v.r} (${v.tr}).`];
  }).filter(Boolean);
}
function genGoi2() { // altı çizili kelimenin yazılışı: kana → doğru kanji/katakana
  const all = Object.values(N5.vocab);
  const out = [];
  for (const v of all) {
    if (!v.ex || /[〜・]/.test(v.w)) continue;
    if (/^[ァ-ヿ]+$/.test(v.w) && v.w.length >= 3 && v.ex.includes(v.w)) { // katakana: benzer karakterli yanlış yazımlar
      const d = new Set();
      for (let k = 0; k < v.w.length && d.size < 3; k++) { const c = SIMILAR_KANA[v.w[k]]; if (c) d.add(v.w.slice(0, k) + c + v.w.slice(k + 1)); }
      if (d.size === 3) out.push([v.ex.replace(v.w, '__' + A.toH(v.w) + '__'), v.w, [v.w, ...d], `Doğru yazılış: ${v.w}.`]);
    } else if (/^[一-鿿]+$/.test(v.w) && v.w.length === 2 && v.ex.includes('{' + v.w + '|' + v.r + '}')) { // iki kanjili: bir kanjisi benzer başka kelimelerden
      const shares = all.filter(o => o.w !== v.w && /^[一-鿿]{2}$/.test(o.w) && (o.w[0] === v.w[0] || o.w[1] === v.w[1])).map(o => o.w);
      const kan = Object.keys(N5.kanji).filter(k => !v.w.includes(k));
      const d = new Set(shuffle(shares).slice(0, 1));
      while (d.size < 3) { const k = sample(kan, 1)[0]; d.add(Math.random() < 0.5 ? v.w[0] + k : k + v.w[1]); }
      out.push([v.ex.replace('{' + v.w + '|' + v.r + '}', '__' + v.r + '__'), v.w, [v.w, ...[...d].slice(0, 3)], `${v.r} = ${v.w} (${v.tr}).`]);
    }
  }
  return out;
}
A.mockExam = function (opt = {}) {
  const pool = JD.mockPool || {};
  const seen = new Set(A.S.examSeen || []);
  const used = [];
  // Aynı soru (aynı cümle/metin) bir denemede iki kez gelmesin: havuzlar ve üretilen sorular çakışabilir, anahtara göre tekilleştir
  const taken = new Set();
  const pick = (arr, n, key) => {
    const fresh = shuffle(arr.filter(x => !seen.has(key(x)))), old = shuffle(arr.filter(x => seen.has(key(x))));
    const out = [];
    for (const x of fresh.concat(old)) { if (out.length >= n) break; const k = key(x); if (taken.has(k)) continue; taken.add(k); out.push(x); }
    return out;
  };
  const qs = [];
  for (const P of N5.mock.parts) {
    const n = MOCK_COUNT[P.id] || P.items.length;
    const mk = (q, passage) => {
      const base = A.qRaw(q, P.b, { sec: P.h, passage: passage || null, optJp: P.b !== 'chokai' || /[ぁ-ん]/.test(q[1]) });
      if (P.listen) Object.assign(base, { glyph: '🔊', cls: '', prompt: P.id === 'cho4' ? 'Duyduğuna en uygun cevap' : 'Dinle ve soruyu cevapla', say: q[0], listen: true, after: `<details><summary>Metni göster</summary><div class="jp">${A.fmt(q[0]).replace(/\n/g, '<br>')}</div></details>` });
      used.push(q[0]); return base;
    };
    if (P.passage || (pool[P.id] && pool[P.id][0] && pool[P.id][0].passage)) {
      const groups = [{ passage: P.passage, items: P.items }].concat(pool[P.id] || []).filter(g => g.passage);
      pick(groups, n, g => g.passage).forEach(g => { g.items.forEach(q => qs.push(mk(q, g.passage))); used.push(g.passage); });
    } else {
      let arr = P.items.concat(pool[P.id] || []);
      if (P.id === 'goi1') arr = arr.concat(genGoi1());
      if (P.id === 'goi2') arr = arr.concat(genGoi2());
      pick(arr, n, q => q[0]).forEach(q => qs.push(mk(q)));
    }
  }
  A.S.examSeen = (A.S.examSeen || []).concat(used).slice(-400);
  return qs;
};
A.mockPoolSize = () => { const pool = JD.mockPool || {}; let n = 0; for (const P of N5.mock.parts) { const g = pool[P.id] || []; n += P.items.length + g.reduce((a, x) => a + (x.items ? x.items.length : 1), 0); } return n + genGoi1().length + genGoi2().length; };
A.mockScore = function (r) {
  const a = r.areas, pct = k => a[k] ? a[k].ok / a[k].n : 0;
  const lkN = ['goi', 'bunpo', 'dokkai'].reduce((x, k) => x + (a[k] ? a[k].n : 0), 0), lkOk = ['goi', 'bunpo', 'dokkai'].reduce((x, k) => x + (a[k] ? a[k].ok : 0), 0);
  const lk = Math.round(lkN ? lkOk / lkN * 120 : 0), ls = Math.round(pct('chokai') * 60), total = lk + ls;
  const jlptPass = total >= 80 && lk >= 38 && ls >= 19;
  const appPass = total >= 108 && lk >= 60 && ls >= 30; // uygulama ölçütü: %60 toplam, her bölüm %50
  return { lk, ls, total, jlptPass, appPass };
};

/* ---------- çeviri denetleyici ---------- */
const foldTR = s => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }[c])).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ');
const normJP = s => String(s).replace(/[\s。、！？!?.,「」・『』（）()]/g, ''); // hiragana ≠ katakana
// çeviri yönü etiketi: Türkçe arayüzde "Türkçe", İngilizce arayüzde "English"
const dirLabel = d => d === 'jt' ? TT('Japonca → Türkçe', 'Japanese → English') : TT('Türkçe → Japonca', 'English → Japanese');
A.checkTrans = function (t, input) {
  const pts = t.kp.map(alts => {
    let ok;
    if (t.d === 'jt') { const u = ' ' + foldTR(input) + ' '; ok = alts.some(a => u.includes(foldTR(a).trim())); }
    else { const u = normJP(input); ok = alts.some(a => u.includes(normJP(A.plain(a))) || u.includes(normJP(A.reading(a)))); }
    return { exp: alts.join(' / '), ok };
  });
  const score = pts.filter(p => p.ok).length / pts.length;
  return { pts, score, level: score >= 0.8 ? 'iyi' : score >= 0.5 ? 'kısmen' : 'eksik' };
};
A.transBlock = function (t, key) { // key: kaydetme anahtarı
  const src = t.d === 'jt' ? `<div class="text jp">${A.fmt(t.s)}</div>${A.sayBtn(t.s, 'Dinle')}` : `<div class="trsrc">${esc(t.s)}</div>`;
  return `<div class="card trans" data-tk="${esc(key)}">
   <div class="row"><span class="pill" data-noi18n>${dirLabel(t.d)}</span></div>
   ${src}
   <textarea class="ta" ${t.d === 'tj' ? `lang="ja" placeholder="${TT('Japonca yaz (kana veya kanji)', 'Write in Japanese (kana or kanji)')}"` : `placeholder="${TT('Türkçe çevirini yaz', 'Write your English translation')}"`}></textarea>
   <div class="row"><button class="btn ind" data-chk>${TT('Önce kendin çevir, sonra kontrol et', 'Translate it yourself first, then check')}</button></div>
   <div class="fb tfb"></div></div>`;
};
A.bindTrans = function (root, tasks, onScore) {
  root.querySelectorAll('.trans').forEach(card => {
    const key = card.dataset.tk, t = tasks[key]; if (!t) return;
    if (t.d === 'tj' && A.attachKanaIME) A.attachKanaIME(card.querySelector('.ta'), { kanji: true });
    card.querySelector('[data-chk]').onclick = () => {
      const val = card.querySelector('.ta').value.trim(); if (!val) return A.toast(TT('Önce çevirini yaz', 'Write your translation first'));
      const r = A.checkTrans(t, val);
      const fb = card.querySelector('.tfb'); fb.classList.add('show');
      const nOk = r.pts.filter(p => p.ok).length;
      fb.innerHTML = `<div class="lvl ${r.level}">${r.level === 'iyi' ? TT('İyi çeviri', 'Good translation') : r.level === 'kısmen' ? TT('Kısmen doğru', 'Partly correct') : TT('Eksik çeviri', 'Incomplete translation')} · ${TT('anahtar noktalar', 'key points')} ${nOk}/${r.pts.length}</div>
       <ul class="kp">${r.pts.map(p => `<li class="${p.ok ? 'ok' : 'no'}">${p.ok ? '✓' : '✗'} <span class="${t.d === 'tj' ? 'jp' : ''}">${t.d === 'tj' ? A.fmt(p.exp) : esc(p.exp)}</span>${p.ok ? '' : TT(' — çevirinde bulunamadı', ' — not found in your translation')}</li>`).join('')}</ul>
       <div><b>${t.d === 'jt' ? TT('Model çeviri', 'Model translation') : TT('Model cümle', 'Model sentence')}:</b> <span class="${t.d === 'tj' ? 'jp' : ''}">${A.fmt(t.m)}</span> ${t.d === 'tj' ? A.sayBtn(t.m) : ''}</div>
       <p class="muted sm">${TT('Otomatik denetim yalnızca anahtar kelime ve yapıları arar; anlamca doğru farklı bir çeviri de geçerli olabilir.', 'The automatic check only looks for key words and structures; a different translation with the same meaning can also be correct.')}</p>
       <div class="row">${A.sampleOk ? `<button class="btn" data-claude>${TT('Ayrıntılı hata analizi', 'Detailed error analysis')}</button>` : ''}</div><div class="claude-out"></div>`;
      A.bindSay(fb);
      A.stat('rd', r.level === 'iyi'); A.save();
      onScore && onScore(key, r);
      const cb = fb.querySelector('[data-claude]'); if (cb) cb.onclick = () => A.claudeAnalyze(t, val, fb.querySelector('.claude-out'), cb);
    };
  });
};
A.claudeAnalyze = async function (t, val, out, btn) {
  let sampleFn = null; try { sampleFn = await window.claude.use('sample'); } catch (e) { }
  if (!sampleFn) { out.textContent = 'Ayrıntılı analiz bu görünümde kullanılamıyor.'; return; }
  btn.disabled = true; out.textContent = 'Analiz hazırlanıyor…';
  const prompt = `Sen Türkçe konuşan bir öğrenciye Japonca öğreten sabırlı bir öğretmensin. JLPT N5 seviyesindeki bir çeviri alıştırmasını değerlendir.
Görev: ${t.d === 'jt' ? 'Japonca → ' + TT('Türkçe', 'İngilizce') : TT('Türkçe', 'İngilizce') + ' → Japonca'}
Kaynak cümle: ${A.plain(t.s)}${t.d === 'jt' ? ' (okunuş: ' + A.reading(t.s) + ')' : ''}
Model çeviri: ${A.plain(t.m)}
Öğrencinin çevirisi: ${val}
Yanıtını yalnızca ${TT('Türkçe', 'İngilizce (English)')} yaz, Markdown kullanma, en fazla 150 kelime. Şu başlıklarla yaz:
Doğru olanlar:
Hatalar ve nedenleri: (her hata için hangi kural; Türkçe etkisi varsa belirt)
Bilinmeyen kelimeler/okunuşlar:
Daha doğal çeviri:`;
  try { const r = await sampleFn(prompt, { modelTier: 'quick', onText: ({ text }) => { out.textContent = text; } }); out.textContent = r.text; }
  catch (e) { out.textContent = e && e.code === 'rate_limited' ? 'Şu an çok fazla istek var; biraz sonra tekrar dene.' : 'Analiz alınamadı.'; }
  btn.disabled = false;
};

/* ---------- kanji kartı ve çizgi sırası ---------- */
A.kanjiMini = k => `<div class="row" style="gap:14px;align-items:center"><span class="jp" style="font-size:44px">${esc(k.k || k.ch)}</span><div><b>${esc(k.tr)}</b><div class="muted sm">On: ${esc(k.on.join('・') || '—')} · Kun: ${esc(k.kun.join('・') || '—')}</div></div></div>`;
let strokesLoading = null;
A.loadStrokes = () => strokesLoading || (strokesLoading = new Promise(res => { if (window.JD.strokes) return res(); const s = document.createElement('script'); s.src = 'data/strokes.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); }));
A.strokeSvg = function (ch) {
  const d = window.JD.strokes && window.JD.strokes[ch]; if (!d) return '<p class="muted">Çizgi sırası verisi yok.</p>';
  const n = d.p.length;
  return `<svg class="strokes" viewBox="0 0 109 109" role="img" aria-label="${esc(ch)} çizgi sırası, ${n} çizgi">
   <g class="guide"><line x1="54.5" y1="0" x2="54.5" y2="109"/><line x1="0" y1="54.5" x2="109" y2="54.5"/></g>
   <g class="ghost">${d.p.map(p => `<path d="${esc(p)}"/>`).join('')}</g>
   <g class="ink">${d.p.map((p, i) => `<path d="${esc(p)}" pathLength="1" style="animation-delay:${i * 0.55}s"/>`).join('')}</g>
   <g class="num">${d.n.map((xy, i) => `<text x="${xy[0]}" y="${xy[1]}">${i + 1}</text>`).join('')}</g></svg>`;
};
function bindStroke(root) { root.querySelectorAll('[data-stroke]').forEach(b => b.onclick = async () => { await A.loadStrokes(); A.modal(`<div class="c"><div class="jp" style="font-size:20px">${esc(b.dataset.stroke)}</div>${A.strokeSvg(b.dataset.stroke)}<div class="row c"><button class="btn" data-replay>Tekrar oynat</button></div><p class="muted sm">Çizgi sırası verisi: KanjiVG (CC BY-SA 3.0, Ulrich Apel).</p></div>`); }); }
A.bindStroke = bindStroke;
A.modal = function (html) {
  let m = $('#modal'); if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="mbg"></div><div class="mbox" role="dialog" aria-modal="true"><button class="btn sm mclose" aria-label="Kapat">✕</button>${html}</div>`;
  m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ''; };
  m.querySelector('.mbg').onclick = close; m.querySelector('.mclose').onclick = close;
  const rp = m.querySelector('[data-replay]'); if (rp) rp.onclick = () => { const svg = m.querySelector('svg.strokes'); if (svg) { const c = svg.cloneNode(true); svg.replaceWith(c); } };
  A.bindSay(m);
};
})();
