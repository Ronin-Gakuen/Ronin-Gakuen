/* Ronin Gakuen — 道場 (dojo): Yolculuk adımları soru soruyla öğretir (Duolingo tarzı).
   Yeni kelime ve kanji ilk kez bir şıklı soruyla gelir ("YENİ" etiketi + isteğe bağlı ipucu); cevaptan sonra
   anlam, okunuş, ses ve örnek cümle gösterilir. Yanlış sorular adımın sonunda yeniden sorulur; hepsi doğru
   bilinince adım tamamlanır. Ders adımları: dersin soruları + örnek cümlelerle dinleme ve cümle kurma;
   kural ipucu olarak gösterilir. Dinleme/okuma adımları: o bölümün kendi soruları. */
(function () {
'use strict';
const A = window.APP;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const EN = () => ((window.RG_L10N || {}).ui || 'tr') === 'en';
const hasK = s => /[一-鿿]/.test(s || '');
const clean = s => String(s || '').replace(/[〜～]/g, '');
const ruby = v => hasK(v.w) ? `{${clean(v.w)}|${clean(v.r)}}` : clean(v.w);
const short = s => String(s || '').split(/[;；]/)[0].split(/[,，]/).slice(0, 2).join(',').trim();
const exTr = v => EN() ? (v.ee || v.et || '') : (v.etr || v.et || '');
const fmt = s => A.fmt ? A.fmt(s) : esc(s);
const ITEM = () => A.ITEM;

/* ---------- çeldiriciler ---------- */
const POOL = {};
function pool(it) {
  const lv = it.lv || 'N5', k = it.kind + '|' + lv;
  if (!POOL[k]) POOL[k] = Object.keys(ITEM()).filter(id => { const x = ITEM()[id]; return x.kind === it.kind && (x.lv || 'N5') === lv && !/[〜～]/.test(x.w || ''); });
  return POOL[k];
}
function others(id, f, n, ctx, ok) {
  const it = ITEM()[id], ans = f(it), seen = new Set([ans]), out = [];
  const P = pool(it), same = P.filter(x => ITEM()[x].c === it.c);
  const cand = [...shuffle((ctx || []).filter(x => x !== id && ITEM()[x] && ITEM()[x].kind === it.kind)), ...pick(same, 60), ...pick(P, 120)];
  for (const x of cand) { const o = ITEM()[x]; if (ok && !ok(o)) continue; const v = f(o); if (v && !seen.has(v)) { seen.add(v); out.push(v); if (out.length >= n) break; } }
  return out;
}
const mOpts = (ans, rest, jp) => shuffle([ans, ...rest]).map(v => ({ v, html: jp ? fmt(v) : esc(v), jp }));

/* ---------- soru kurucular ---------- */
const wordAfter = v => `<div class="dj-learn"><div class="dj-w jp" lang="ja">${fmt(ruby(v))}</div><div class="dj-r jp" lang="ja">${esc(clean(v.r))}</div><div class="dj-m">${esc(v.tr)}</div>
  ${kanjiChips(v.w)}${v.ex ? `<div class="dj-exs"><span class="jp" lang="ja">${fmt(v.ex)}</span>${A.sayBtn ? A.sayBtn(v.ex) : ''}<div class="muted">${esc(exTr(v))}</div></div>` : ''}</div>`;
function kanjiChips(w) {
  const ks = [...new Set([...String(w || '')].filter(c => /[一-鿿]/.test(c)))].map(c => ITEM()['kj:' + c]).filter(Boolean);
  return ks.length ? `<div class="dj-kc">${ks.map(k => `<span><b class="jp" lang="ja">${esc(k.ch)}</b> ${esc(short(k.tr))}</span>`).join('')}</div>` : '';
}
// hl: soru bir kelimenin okunuşunu sorduysa o kelime (hatachi/二十歳 gibi kanjinin kendi on/kun'uyla
// örtüşmeyen okunuşlarda, aşağıdaki sabit 3 örnek listesine hl düşmeyebilirdi ve kelimenin anlamı hiç görünmezdi)
const kanjiAfter = (k, hl) => {
  const ws = (k.ws || []).map(id => ITEM()[id]).filter(v => v && hasK(v.w) && (!hl || v.id !== hl.id)).slice(0, hl ? 2 : 3);
  return `<div class="dj-learn">${hl ? `<div class="dj-w jp" lang="ja">${fmt(ruby(hl))}</div><div class="dj-m">${esc(hl.tr)}</div>` : ''}<div class="dj-w jp big" lang="ja">${esc(k.ch)}</div><div class="dj-m">${esc(k.tr)}</div>
   <div class="dj-rd"><span><small>On</small> <span class="jp" lang="ja">${esc((k.on || []).join('・') || '—')}</span></span><span><small>Kun</small> <span class="jp" lang="ja">${esc((k.kun || []).join('・') || '—')}</span></span></div>
   ${ws.length ? `<ul class="dj-ws">${ws.map(v => `<li><span class="jp" lang="ja">${fmt(ruby(v))}</span> <span class="muted">${esc(short(v.tr))}</span> ${A.sayBtn ? A.sayBtn(clean(v.r)) : ''}</li>`).join('')}</ul>` : ''}
   <button class="btn sm" data-stroke="${esc(k.ch)}">${T('Çizgi sırası', 'Stroke order')}</button></div>`;
};
// her soru: {t:'mc'|'match'|'build'|'spell', id?, isNew?, tag, prompt, glyph, audio, opts, ans, hint, after, ex, say}
function wordQ(id, mode, ctx, isNew) {
  const v = ITEM()[id]; if (!v) return null;
  const base = { t: 'mc', id, isNew, after: wordAfter(v), say: clean(v.r), gen: m => wordQ(id, m || mode, ctx) };
  if (mode === 'read' && !hasK(v.w)) mode = 'listenJp';
  if (mode === 'listen') return Object.assign(base, { tag: T('Dinleme', 'Listening'), prompt: T('Dinle: bu kelime ne demek?', 'Listen: what does this word mean?'), audio: clean(v.r), opts: mOpts(v.tr, others(id, x => x.tr, 3, ctx)), ans: v.tr });
  if (mode === 'listenJp') { const f = x => clean(x.w); return Object.assign(base, { tag: T('Dinleme', 'Listening'), prompt: T('Duyduğun kelimeyi seç', 'Pick the word you hear'), audio: clean(v.r), opts: mOpts(f(v), others(id, f, 3, ctx), true), ans: f(v) }); }
  if (mode === 'jp') { const f = x => ruby(x); return Object.assign(base, { prompt: T('Japoncası hangisi?', 'Which is the Japanese?'), glyph: `<span class="dj-g long">${esc(v.tr)}</span>`, opts: mOpts(f(v), others(id, f, 3, ctx), true), ans: f(v) }); }
  if (mode === 'read' && hasK(v.w)) { const rk = r => /^[ぁ-ゟー]+$/.test(r) ? 'h' : 'x'; return Object.assign(base, { tag: T('Okunuş', 'Reading'), prompt: T('Bu kelime nasıl okunur?', 'How is this word read?'), glyph: `<span class="dj-g jp" lang="ja">${esc(clean(v.w))}</span>`, opts: mOpts(clean(v.r), others(id, x => clean(x.r), 3, ctx, o => rk(clean(o.r)) === rk(clean(v.r)) && Math.abs(clean(o.r).length - clean(v.r).length) <= 2), true), ans: clean(v.r) }); }
  if (mode === 'spell') {
    const r = clean(v.r); if (!/^[ぁ-ゟァ-ヿー]{2,6}$/.test(r)) return wordQ(id, 'listen', ctx, isNew);
    const kana = r.match(/[ぁ-ゟァ-ヿー]/g), kat = /[ァ-ヿ]/.test(r);
    const pool2 = (kat ? 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモラリルレロワン' : 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもらりるれろわん').split('').filter(c => !kana.includes(c));
    return Object.assign(base, { t: 'spell', tag: T('Dinle ve yaz', 'Listen and spell'), prompt: T('Duyduğun kelimeyi hecelerle kur', 'Build the word you hear'), audio: r, tiles: shuffle([...kana, ...pick(pool2, 3)]), ans: kana.join('') });
  }
  // mean (varsayılan): yeni kelimede ipucu anlamı verir
  // kanjisiz kelimede yazılış = okunuş olduğundan "Okunuşu: <aynı kelime>" hiçbir şey öğretmez; yalnız kanjili kelimede okunuş ipucu verilir
  const readHint = hasK(v.w) ? `${T('Okunuşu', 'Reading')}: <span class="jp" lang="ja">${esc(clean(v.r))}</span>` : '';
  const hint = isNew ? `${readHint}${kanjiChips(v.w)}` || (v.ex ? `${T('Örnek', 'Example')}: <span class="jp" lang="ja">${fmt(v.ex)}</span>` : '') : '';
  return Object.assign(base, { tag: isNew ? T('Yeni kelime', 'New word') : '', prompt: T('Bu kelime ne demek?', 'What does this word mean?'), glyph: `<span class="dj-g jp ${clean(v.w).length > 5 ? 'mid' : ''}" lang="ja">${fmt(ruby(v))}</span>`, audio: isNew ? clean(v.r) : '', hint, opts: mOpts(v.tr, others(id, x => x.tr, 3, ctx)), ans: v.tr });
}
function kanjiQ(id, mode, ctx, isNew) {
  const k = ITEM()[id]; if (!k) return null;
  const base = { t: 'mc', id, isNew, after: kanjiAfter(k), gen: m => kanjiQ(id, m || mode, ctx) };
  const ws = (k.ws || []).map(i => ITEM()[i]).filter(v => v && hasK(v.w) && !/[〜～]/.test(v.w));
  if (mode === 'jp') return Object.assign(base, { prompt: T('Bu anlamın kanjisi hangisi?', 'Which kanji has this meaning?'), glyph: `<span class="dj-g long">${esc(k.tr)}</span>`, opts: mOpts(k.ch, others(id, x => x.ch, 3, ctx), true), ans: k.ch });
  if ((mode === 'read' || mode === 'listen') && ws.length) {
    const v = pick(ws, 1)[0], r = clean(v.r);
    if (mode === 'listen') { const wpool = (ctx || []).flatMap(c => ((ITEM()[c] || {}).ws || [])).map(i => ITEM()[i]).filter(o => o && o.id !== v.id && hasK(o.w)).map(o => clean(o.w)); const rest = [...new Set(wpool.filter(w => w !== clean(v.w)))]; const opts = shuffle(rest).slice(0, 3); if (opts.length < 3) opts.push(...others(v.id, x => clean(x.w), 3 - opts.length, [], o => hasK(o.w))); return Object.assign(base, { tag: T('Dinleme', 'Listening'), prompt: T(`Duyduğun kelimeyi seç (içinde ${k.ch} var)`, `Pick the word you hear (it contains ${k.ch})`), audio: r, say: r, opts: mOpts(clean(v.w), opts, true), ans: clean(v.w), after: kanjiAfter(k, v) }); }
    return Object.assign(base, { tag: T('Okunuş', 'Reading'), prompt: T('Bu kelime nasıl okunur?', 'How is this word read?'), glyph: `<span class="dj-g jp" lang="ja">${esc(clean(v.w))}</span>`, say: r, opts: mOpts(r, others(v.id, x => clean(x.r), 3, [], o => /^[ぁ-ゟー]+$/.test(clean(o.r)) && Math.abs(clean(o.r).length - r.length) <= 2), true), ans: r, after: kanjiAfter(k, v) });
  }
  const hint = isNew ? `On: <span class="jp" lang="ja">${esc((k.on || []).join('・') || '—')}</span> · Kun: <span class="jp" lang="ja">${esc((k.kun || []).join('・') || '—')}</span>${ws[0] ? `<br>${T('Örnek', 'Example')}: <span class="jp" lang="ja">${fmt(ruby(ws[0]))}</span> = ${esc(short(ws[0].tr))}` : ''}` : '';
  return Object.assign(base, { tag: isNew ? T('Yeni kanji', 'New kanji') : '', prompt: T('Bu kanji ne demek?', 'What does this kanji mean?'), glyph: `<span class="dj-g jp big" lang="ja">${esc(k.ch)}</span>`, hint, opts: mOpts(k.tr, others(id, x => x.tr, 3, ctx)), ans: k.tr });
}
const itemQ = (id, mode, ctx, isNew) => (ITEM()[id] && ITEM()[id].kind === 'kanji' ? kanjiQ : wordQ)(id, mode, ctx, isNew);
function matchQ(ids) {
  const its = ids.map(id => ITEM()[id]).filter(Boolean); if (its.length < 3) return null;
  const L = its.map(x => ({ id: x.id, html: x.kind === 'kanji' ? esc(x.ch) : fmt(ruby(x)), say: x.kind === 'kanji' ? '' : clean(x.r) })), R = its.map(x => ({ id: x.id, html: esc(short(x.tr)) }));
  if (new Set(R.map(r => r.html)).size < R.length) return null;
  return { t: 'match', tag: T('Eşleştir', 'Match'), prompt: T('Eşleri bul', 'Find the pairs'), L: shuffle(L), R: shuffle(R), gen: () => matchQ(ids) };
}
// cümle: {jp, tr, voice?}
const toks = s => String(s || '').replace(/[.,!?;:"“”«»…。、()（）]/g, ' ').split(/\s+/).filter(Boolean);
const norm = s => s.toLocaleLowerCase(EN() ? 'en' : 'tr');
function buildQ(sn, others2) {
  const ans = toks(sn.tr); if (ans.length < 2 || ans.length > 9) return null;
  const have = new Set(ans.map(norm));
  const extra = shuffle([...new Set(others2.flatMap(o => toks(o.tr)))].filter(w => !have.has(norm(w)))).slice(0, Math.min(4, Math.max(2, Math.round(ans.length / 2))));
  return { t: 'build', tag: T('Cümle kur', 'Build the sentence'), prompt: T('Bu cümleyi çevir', 'Translate this sentence'), glyph: `<span class="dj-g long jp" lang="ja">${fmt(sn.jp)}</span>`, audio: sn.jp, voice: sn.voice, tiles: shuffle([...ans, ...extra]), ans: ans.map(norm).join(' '), ansTxt: sn.tr, gen: () => buildQ(sn, others2) };
}
function sentQ(sn, others2, listen) {
  const rest = shuffle([...new Set(others2.map(o => o.tr).filter(t => t && t !== sn.tr))]).slice(0, 3); if (rest.length < 2) return null;
  return { t: 'mc', tag: listen ? T('Dinleme', 'Listening') : '', prompt: listen ? T('Dinle: ne denildi?', 'Listen: what was said?') : T('Bu cümle ne demek?', 'What does this sentence mean?'), glyph: listen ? '' : `<span class="dj-g long jp" lang="ja">${fmt(sn.jp)}</span>`, audio: sn.jp, voice: sn.voice, opts: mOpts(sn.tr, rest), ans: sn.tr, after: `<div class="dj-exs"><span class="jp" lang="ja">${fmt(sn.jp)}</span></div>`, gen: () => sentQ(sn, others2, listen) };
}
// ders sorusu: [soru, cevap, şıklar, açıklama]
function quizQ(q, hint, sec) {
  const cloze = /＿|（\s*）|\(\s*\)/.test(q[0]), jpq = hasK(q[0]) || /[ぁ-ヿ]/.test(q[0]);
  let say = '';
  if (cloze) { const full = q[0].replace(/＿+|（\s*）|\(\s*\)/, q[1]); say = (full.split(/(?<=[。？?！!])/)[0] || '').replace(/[（(][^）)]*[）)]\s*$/, '').replace(/^[^ぁ-ヿ一-鿿{「]*/, '').trim(); if (!/[ぁ-ヿ一-鿿]/.test(A.plain(say)) || /[A-Za-zÇĞİÖŞÜçğıöşü＿]/.test(A.plain(say))) say = ''; }
  const jpOpt = q[2].every(o => /[ぁ-ヿ一-鿿]/.test(o));
  return { t: 'mc', tag: sec || '', prompt: cloze ? T('Boşluğa ne gelir?', 'What goes in the blank?') : T('Doğru olanı seç', 'Choose the correct answer'), glyph: `<span class="dj-g long ${jpq ? 'jp' : ''}">${fmt(q[0])}</span>`, opts: shuffle(q[2]).map(v => ({ v, html: fmt(v), jp: jpOpt })), ans: q[1], ex: q[3], hint, say, area: 'g', gen: () => quizQ(q, hint, sec) };
}
function engineQ(p, prompt) { // engine.js soru nesnesini (A.qListen, A.qKana) dojo sorusuna çevirir
  if (!p) return null;
  return { t: 'mc', tag: p.listen ? T('Dinleme', 'Listening') : '', prompt: prompt || p.prompt, glyph: p.listen ? '' : `<span class="dj-g ${p.cls || ''} jp">${p.glyph}</span>`, audio: p.listen ? p.say : '', say: p.listen ? '' : p.say, opts: p.opts.map(v => ({ v, html: p.optJp || /\{/.test(v) ? fmt(v) : esc(v), jp: !!p.optJp })), ans: p.ans, ex: p.ex, after: p.after, id: p.id, area: p.area, gen: () => engineQ(p, prompt) };
}

/* ---------- akış kurucular ---------- */
A.dojoItems = function (ids, review) {
  ids = ids.filter(id => ITEM()[id]);
  const out = [], seen = [];
  const box = id => (A.S.items[id] ? (A.S.items[id].b || 1) : 0);
  const modesW = ['listen', 'jp', 'listenJp', 'read', 'spell'], modesK = ['jp', 'read', 'listen'];
  const mix = id => itemQ(id, pick(ITEM()[id].kind === 'kanji' ? modesK : modesW, 1)[0], ids);
  const groups = []; for (let i = 0; i < ids.length; i += 3) groups.push(ids.slice(i, i + 3));
  groups.forEach((g, gi) => {
    g.forEach(id => { const fresh = !review && !box(id); out.push(fresh ? itemQ(id, 'mean', ids, true) : mix(id)); seen.push(id); });
    g.forEach(id => { if (Math.random() < .5) out.push(mix(id)); });
    if (gi % 2 === 1) out.push(matchQ(pick(seen, Math.min(5, seen.length))));
  });
  out.push(matchQ(pick(ids, Math.min(5, ids.length))));
  const ws = ids.map(id => ITEM()[id]).filter(v => v.kind === 'word' && v.ex && exTr(v)).map(v => ({ jp: v.ex, tr: exTr(v) }));
  pick(ws, 2).forEach((s, i) => out.push(i ? sentQ(s, ws, true) : buildQ(s, ws)));
  return out.filter(Boolean);
};
A.dojoN5Lesson = function (L) {
  const out = [], secs = L.sec || [], quiz = shuffle(L.quiz || []).slice(0, 8);
  const hintOf = s => s ? `<b>${esc(s.h)}</b><br>${fmt(String(s.t).length > 360 ? String(s.t).slice(0, 360).replace(/\s\S*$/, '') + '…' : s.t)}` : '';
  const per = Math.max(1, Math.ceil(quiz.length / Math.max(1, secs.length)));
  quiz.forEach((q, i) => { const s = secs[Math.min(secs.length - 1, Math.floor(i / per))]; out.push(quizQ(q, hintOf(s), s ? s.h : '')); });
  if (L.drill && L.drill.t === 'kana' && A.KANA) { const set = (L.drill.sets || ['h']).flatMap(x => A.KANA[x] || []); pick(set, 5).forEach(id => out.splice(Math.floor(Math.random() * (out.length + 1)), 0, engineQ(A.qKana(id, 'listen'), T('Duyduğun karakteri seç', 'Pick the character you hear')))); }
  const ex = (L.ex || []).map(e => ({ jp: e[0], tr: e[1] }));
  pick(ex, 2).forEach(s => out.push(sentQ(s, ex, true)));
  const b = pick(ex, 2).map(s => buildQ(s, ex)).filter(Boolean); out.push(...b);
  return out.filter(Boolean);
};
A.dojoLvLesson = function (l) {
  const out = [], hint = `<b class="jp" lang="ja">${fmt(l.form || '')}</b><br>${fmt(String(l.exp || '').split(/(?<=[^0-9]\.)\s/).slice(0, 3).join(' '))}`;
  (l.quiz || []).forEach(q => out.push(quizQ(q, hint, l.title)));
  const ex = (l.ex || []).map(e => ({ jp: e.jp, tr: e.tr }));
  ex.forEach((s, i) => out.splice(Math.min(out.length, i * 2 + 1), 0, i % 2 ? buildQ(s, ex) : sentQ(s, ex, true)));
  return out.filter(Boolean);
};
A.dojoN5Listen = function (D) {
  const its = D.items || [], dk = its.filter(x => x.t === 'dikte'), out = [];
  its.forEach(it => {
    if (it.t === 'dikte') { const rest = dk.filter(x => x !== it).map(x => x.jp); if (rest.length >= 2) out.push({ t: 'mc', tag: T('Dinleme', 'Listening'), prompt: T('Duyduğunu seç', 'Pick what you hear'), audio: it.jp, opts: shuffle([it.jp, ...pick(rest, 3)]).map(v => ({ v, html: fmt(v), jp: true })), ans: it.jp, after: `<div class="dj-m">${esc(it.tr || '')}</div>`, area: 'ls', gen: null }); }
    else if (it.t === 'golge') { const o = its.filter(x => x !== it && x.tr && x.t !== 'cevap').map(x => ({ jp: x.jp, tr: x.tr })); const q = sentQ({ jp: it.jp, tr: it.tr }, o, true); if (q) out.push(q); }
    else if (it.o) out.push(engineQ(A.qListen(it), it.t === 'anla' ? it.q : T('Duyduğuna en uygun cevap hangisi?', 'Which is the best reply to what you hear?')));
  });
  return out.filter(Boolean);
};
A.dojoN5Reading = function (R) {
  const out = [];
  (R.texts || []).forEach(tx => (tx.q || []).forEach(q => { const z = quizQ(q, '', tx.type); z.passage = tx.jp; z.prompt = T('Metni oku ve cevapla', 'Read the text and answer'); z.glyph = `<span class="dj-g long">${esc(q[0])}</span>`; z.area = 'rd'; out.push(z); }));
  const sn = (R.texts || []).flatMap(tx => { const j = String(tx.jp).split('\n'), t = String(tx.tr).split('\n'); return j.length === t.length && j.length > 1 ? j.map((x, i) => ({ jp: x.replace(/^[A-ZＡ-Ｚ][:：]\s*/, ''), tr: t[i].replace(/^[A-Z][:：]\s*/, '') })) : []; });
  // okuma adımı yalnız okumayı ölçer: ses ile soru yok (cümle gösterilir, anlamı sorulur / çevirisi kurulur)
  pick(sn, 2).forEach((s, i) => { const q = i ? buildQ(s, sn) : sentQ(s, sn, false); if (q) { q.audio = ''; q.voice = null; q.tag = T('Okuma', 'Reading'); out.push(q); } });
  return out.filter(Boolean);
};
A.dojoLvListen = function (d) {
  const sp = []; d.lines.forEach(l => { if (!sp.includes(l.who)) sp.push(l.who); });
  const vf = who => [2, 11, 8, 10][sp.indexOf(who) % 4];
  const sn = d.lines.map(l => ({ jp: l.jp, tr: l.tr, voice: vf(l.who) })), out = [];
  pick(sn, Math.min(4, sn.length)).forEach((s, i) => out.push(i === 2 ? buildQ(s, sn) : sentQ(s, sn, true)));
  (d.quiz || []).forEach(q => { const z = quizQ(q, '', d.title); z.dialog = d.lines.map(l => ({ jp: l.jp, voice: vf(l.who) })); z.prompt = T('Diyaloğu dinle ve cevapla', 'Listen to the dialogue and answer'); z.glyph = `<span class="dj-g long">${esc(q[0])}</span>`; z.area = 'ls'; out.push(z); });
  return out.filter(Boolean);
};

/* ---------- oynatıcı ---------- */
let D = null;
A._dj = () => D; // testler için
const say = (t, voice) => { if (t && A.speak) A.speak(t, voice ? { voice } : {}); };
async function playDialog(lines) { for (const l of lines) { if (!D) return; const ok = await A.speak(l.jp, { voice: l.voice }); if (!ok) return; await new Promise(r => setTimeout(r, 300)); } }
A.dojo = function (qs, o) {
  qs = qs.filter(Boolean);
  if (!qs.length) { A.toast(T('Bu adım için soru bulunamadı', 'No questions found for this step')); return; }
  D = { qs, i: 0, first: new Map(), ok1: 0, n1: 0, t0: Date.now(), combo: 0, best: 0, o };
  document.body.classList.add('djon'); window.scrollTo(0, 0);
  render();
};
function exitDojo() { D = null; document.body.classList.remove('djon'); A.stopSpeak && A.stopSpeak(); }
window.addEventListener('hashchange', () => { if (D) exitDojo(); });
let xArm = 0;
function render() {
  const q = D.qs[D.i]; if (!q) return finish();
  D.sel = null; D.done = false; D.hintUsed = false;
  const total = D.qs.length, pct = Math.round(D.i / total * 100), retry = D.first.has(D.key = keyOf(q, D.i)) && D.first.get(D.key) === false;
  let body = '';
  if (q.t === 'mc') body = `${q.passage ? `<div class="passage jp dj-pass" lang="ja">${fmt(q.passage)}</div>` : ''}
    ${q.glyph ? `<div class="dj-glyph">${q.glyph}</div>` : ''}${q.audio || q.dialog ? `<div class="dj-play"><button class="dj-spk" id="dj-say" aria-label="${T('Dinle', 'Listen')}">🔊</button>${q.audio ? `<button class="dj-spk slow" id="dj-slow" aria-label="${T('Yavaş dinle', 'Listen slowly')}">🐢</button>` : ''}</div>` : ''}
    <div class="dj-opts">${q.opts.map((x, k) => `<button class="dj-opt ${x.jp ? 'jp' : ''}" data-k="${k}" ${x.jp ? 'lang="ja"' : ''}>${x.html}</button>`).join('')}</div>`;
  else if (q.t === 'match') body = `<div class="dj-match"><div>${q.L.map((x, k) => `<button class="dj-opt jp" lang="ja" data-l="${k}">${x.html}</button>`).join('')}</div><div>${q.R.map((x, k) => `<button class="dj-opt" data-r="${k}">${x.html}</button>`).join('')}</div></div>`;
  else body = `${q.glyph ? `<div class="dj-glyph">${q.glyph}</div>` : ''}${q.audio ? `<div class="dj-play"><button class="dj-spk" id="dj-say" aria-label="${T('Dinle', 'Listen')}">🔊</button><button class="dj-spk slow" id="dj-slow" aria-label="${T('Yavaş dinle', 'Listen slowly')}">🐢</button></div>` : ''}
    <div class="dj-ansline ${q.t === 'spell' ? 'jp' : ''}" id="dj-line" ${q.t === 'spell' ? 'lang="ja"' : ''}></div><div class="dj-bank ${q.t === 'spell' ? 'jp' : ''}" id="dj-bank" ${q.t === 'spell' ? 'lang="ja"' : ''}>${q.tiles.map((w, k) => `<button class="dj-tile" data-t="${k}">${esc(w)}</button>`).join('')}</div>`;
  $('#view').innerHTML = `<div class="dj">
   <div class="dj-top"><button class="dj-x" id="dj-x" aria-label="${T('Çık', 'Quit')}">✕</button><div class="dj-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><span class="dj-combo" ${D.combo >= 3 ? '' : 'hidden'}>${D.combo} ${T('seri', 'in a row')}</span></div>
   <div class="dj-body">
    <div class="dj-tags">${retry ? `<span class="dj-tag re">${T('Önceki hata', 'Previous mistake')}</span>` : ''}${q.isNew ? `<span class="dj-tag new">${esc(q.tag || T('Yeni', 'New'))}</span>` : q.tag ? `<span class="dj-tag">${esc(q.tag)}</span>` : ''}</div>
    <h3 class="dj-q">${esc(q.prompt)}</h3>${body}
    ${q.hint ? `<div class="dj-hintw"><button class="btn sm ghost" id="dj-hint">💡 ${T('İpucu', 'Hint')}</button><div class="dj-hint" id="dj-hintb" hidden>${q.hint}</div></div>` : ''}
   </div>
   <div class="dj-foot" id="dj-foot"><div class="dj-fb" id="dj-fb"></div><div class="dj-acts">${q.t === 'match' ? '' : `<button class="btn ghost" id="dj-skip">${T('Bilmiyorum', 'I don\'t know')}</button>`}<button class="btn pri" id="dj-go" ${q.t === 'match' ? 'hidden' : 'disabled'}>${T('Kontrol et', 'Check')}</button></div></div></div>`;
  $('#dj-x').onclick = () => { if (D.i < 2 || Date.now() - xArm < 4000) { const back = D.o.back || '#journey'; exitDojo(); location.hash === back ? (A.route ? A.route() : location.reload()) : (location.hash = back); return; } xArm = Date.now(); A.toast(T('Çıkmak için ✕ işaretine tekrar bas (ilerleme kaydedilmez)', 'Tap ✕ again to quit (progress is not saved)')); };
  const sb = $('#dj-say'); if (sb) { sb.onclick = () => q.dialog ? playDialog(q.dialog) : say(q.audio, q.voice); }
  const sl = $('#dj-slow'); if (sl) sl.onclick = () => A.speak(q.audio, Object.assign({ rate: 0.7 }, q.voice ? { voice: q.voice } : {}));
  // ses, dokunuşun içinde hemen başlatılır (iOS/Safari zamanlayıcıyla başlatılan sesi engeller)
  if (q.audio && !q.dialog) say(q.audio, q.voice);
  const hb = $('#dj-hint'); if (hb) hb.onclick = () => { $('#dj-hintb').hidden = false; hb.remove(); D.hintUsed = true; };
  const sk = $('#dj-skip'); if (sk) sk.onclick = () => { if (!D.done) grade(false, null); };
  const go = $('#dj-go');
  go.onclick = () => { if (D.done) return next(); if (q.t === 'mc') { if (D.sel == null) return; grade(q.opts[D.sel].v === q.ans, D.sel); } else if (q.t !== 'match') { const v = D.line.map(k => q.tiles[k]); if (!v.length) return; grade((q.t === 'spell' ? v.join('') : v.map(norm).join(' ')) === q.ans, null); } };
  if (q.t === 'mc') $$('.dj-opt').forEach(b => b.onclick = () => { if (D.done) return; $$('.dj-opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); D.sel = +b.dataset.k; go.disabled = false; });
  if (q.t === 'build' || q.t === 'spell') {
    D.line = [];
    const draw = () => { $('#dj-line').innerHTML = D.line.map((k, i) => `<button class="dj-tile" data-i="${i}">${esc(q.tiles[k])}</button>`).join(''); $$('#dj-bank .dj-tile').forEach(b => b.classList.toggle('used', D.line.includes(+b.dataset.t))); go.disabled = !D.line.length;
      $$('#dj-line .dj-tile').forEach(b => b.onclick = () => { if (D.done) return; D.line.splice(+b.dataset.i, 1); draw(); }); };
    $$('#dj-bank .dj-tile').forEach(b => b.onclick = () => { if (D.done || D.line.includes(+b.dataset.t)) return; D.line.push(+b.dataset.t); draw(); });
    draw();
  }
  if (q.t === 'match') {
    let selL = null, selR = null, left = q.L.length, miss = new Set();
    const tryPair = () => {
      if (selL == null || selR == null) return;
      const a = q.L[selL], b = q.R[selR], bl = $(`[data-l="${selL}"]`), br = $(`[data-r="${selR}"]`);
      if (a.id === b.id) { bl.classList.add('good'); br.classList.add('good'); bl.disabled = br.disabled = true; left--; if (A.sfx) A.sfx('ok'); if (!miss.has(a.id) && A.grade) A.grade(a.id, true); }
      else { bl.classList.add('bad'); br.classList.add('bad'); setTimeout(() => { bl.classList.remove('bad', 'sel'); br.classList.remove('bad', 'sel'); }, 450); if (A.sfx) A.sfx('bad'); if (!miss.has(a.id)) { miss.add(a.id); if (A.grade) A.grade(a.id, false); } D.matchMiss = true; }
      $$('.dj-opt').forEach(x => { if (!x.classList.contains('good')) x.classList.remove('sel'); });
      selL = selR = null;
      if (!left) grade(!D.matchMiss, null, true);
    };
    D.matchMiss = false;
    $$('[data-l]').forEach(b => b.onclick = () => { if (b.disabled) return; $$('[data-l]').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); selL = +b.dataset.l; const s = q.L[selL].say; if (s) say(s); tryPair(); });
    $$('[data-r]').forEach(b => b.onclick = () => { if (b.disabled) return; $$('[data-r]').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); selR = +b.dataset.r; tryPair(); });
  }
  A.bindSay && A.bindSay($('#view'));
}
const keyOf = (q, i) => q.id ? q.t + ':' + q.id : q.t + ':' + (q.ans || '') + ':' + (q.prompt || '');
function grade(ok, selK, matchDone) {
  const q = D.qs[D.i]; D.done = true;
  const k = keyOf(q, D.i);
  if (!D.first.has(k)) { D.first.set(k, ok); D.n1++; if (ok) D.ok1++; if (q.t !== 'match') { if (q.id && A.grade && !(q.isNew && D.hintUsed && ok)) A.grade(q.id, ok); else if (q.area && A.stat) A.stat(q.area, ok); } }
  D.combo = ok ? D.combo + 1 : 0; D.best = Math.max(D.best, D.combo);
  if (!ok && !matchDone) { const nq = (q.gen && q.gen()) || q; D.qs.push(Object.assign(nq, { isNew: false })); }
  if (!ok && matchDone) { const nq = q.gen && q.gen(); if (nq) D.qs.push(nq); }
  if (q.t === 'mc') $$('.dj-opt').forEach(b => { const v = q.opts[+b.dataset.k].v; b.disabled = true; if (v === q.ans) b.classList.add('good'); else if (+b.dataset.k === selK) b.classList.add('bad'); });
  if (A.sfx && q.t !== 'match') A.sfx(ok ? 'ok' : 'bad');
  const ansHtml = q.t === 'build' ? esc(q.ansTxt) : q.t === 'spell' ? `<span class="jp" lang="ja">${esc(q.ans)}</span>` : q.t === 'match' ? '' : (q.opts.find(x => x.v === q.ans) || {}).html || esc(q.ans);
  const foot = $('#dj-foot'); foot.classList.add(ok ? 'ok' : 'bad');
  $('#dj-fb').innerHTML = `<div class="dj-verdict"><span class="dj-stamp" lang="ja">${ok ? '正' : '誤'}</span><b>${ok ? pick([T('Doğru!', 'Correct!'), T('Harika!', 'Great!'), T('Aynen öyle!', 'Exactly!')], 1)[0] : (q.t === 'match' ? T('Birkaç eşi karıştırdın; bunlar sonra yeniden gelecek.', 'You mixed up a few pairs; they will come back later.') : T('Doğru cevap:', 'Correct answer:'))}</b>${!ok && ansHtml ? `<span class="dj-ans ${/lang="ja"|class="jp|ruby/.test(ansHtml) || (q.opts && (q.opts[0] || {}).jp) ? 'jp' : ''}">${ansHtml}</span>` : ''}</div>
    ${q.ex ? `<div class="dj-ex">${fmt(q.ex)}</div>` : ''}${q.after ? `<div class="dj-after">${q.after}</div>` : ''}`;
  A.bindSay && A.bindSay(foot); A.bindStroke && A.bindStroke(foot);
  const sk = $('#dj-skip'); if (sk) sk.remove();
  const go = $('#dj-go'); go.hidden = false; go.disabled = false; go.textContent = T('Devam', 'Continue'); go.focus();
  if (q.say && !q.audio) say(q.say); else if (q.t === 'build' && ok && q.audio) say(q.audio, q.voice);
  if (q.t === 'match') $('#dj-skip') && $('#dj-skip').remove();
  if (A.save) A.save();
}
function next() { D.i++; window.scrollTo(0, 0); render(); }
function finish() {
  const o = D.o, best = D.best, pct = D.n1 ? Math.round(D.ok1 / D.n1 * 100) : 100, mins = Math.max(1, Math.round((Date.now() - D.t0) / 60000));
  const res = o.onDone ? o.onDone({ pct, mins, best: D.best }) : null;
  D = null; document.body.classList.remove('djon');
  $('#view').innerHTML = `<div class="dj dj-end"><div class="dj-body c">
    <div class="dj-seal" lang="ja">皆</div><h2>${T('Adım tamamlandı', 'Step complete')}</h2>
    <p class="lead">${esc(o.title || '')}</p>
    <div class="dj-stats"><div><b>%${pct}</b><small>${T('ilk denemede doğru', 'right first time')}</small></div><div><b>${mins} ${T('dk', 'min')}</b><small>${T('süre', 'time')}</small></div><div><b>${best}</b><small>${T('en uzun seri', 'best streak')}</small></div></div>
    ${res && res.html ? res.html : ''}
    <div class="row c"><a class="btn pri" href="${esc(o.back || '#journey')}" id="dj-end-go">${o.backLabel ? esc(o.backLabel) : T('Yolculuğa dön', 'Back to the journey')}</a>${o.more ? `<a class="btn" href="${esc(o.more[0])}">${esc(o.more[1])}</a>` : ''}</div></div></div>`;
  if (A.sfx) A.sfx('win');
  const g = $('#dj-end-go'); if (g) { g.focus(); g.onclick = e => { if (location.hash === (o.back || '#journey')) { e.preventDefault(); A.route ? A.route() : location.reload(); } }; }
  window.scrollTo(0, 0);
}
document.addEventListener('keydown', ev => {
  if (!D) return; const q = D.qs[D.i]; if (!q) return;
  const t = ev.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  if (ev.key === 'Enter') { const g = $('#dj-go'); if (g && !g.hidden && !g.disabled) { ev.preventDefault(); g.click(); } return; }
  if (!D.done && q.t === 'mc' && /^[1-9]$/.test(ev.key)) { const b = $(`.dj-opt[data-k="${+ev.key - 1}"]`); if (b) b.click(); }
  if (ev.key === 'r' || ev.key === 'R') { const b = $('#dj-say'); if (b) b.click(); }
});
})();
