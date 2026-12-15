/* Ronin Gakuen — N4–N1 seviye modülü
   Veriler data/lv-<seviye>-{words,gram,listen,strokes}.js dosyalarından ihtiyaç anında yüklenir.
   Rotalar: #lv-n4 · #lv-n4-lesson-<id> · #lv-n4-vocab · #lv-n4-kanji · #lv-n4-kanji-<字> · #lv-n4-listening · #lv-n4-listening-<id>
            #lv-n4-reading-<id> · #lv-n4-exam · #write-<字> */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, shuffle, sample, ITEM, today } = A;
const V = A.V;
const LVS = ['N4', 'N3', 'N2', 'N1'];
const lo = L => L.toLowerCase();
const T = (tr, en) => (A.S.settings.ui && A.S.settings.ui !== 'tr' ? en : tr);
A.T = T;

/* ---------- yükleme ---------- */
const loaded = {}, loading = {}, strokeP = {};
function script(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
}
A.loadLevel = function (L) {
  if (loaded[L]) return Promise.resolve();
  return loading[L] || (loading[L] = Promise.all(['words', 'gram', 'listen'].map(p => script(`data/lv-${lo(L)}-${p}.js`)).concat(window.RG_L10N ? [RG_L10N.load('lv-' + lo(L))] : []))
    .then(() => { if (window.RG_L10N) { RG_L10N.apply('lv-' + lo(L), JD.lv[L]); RG_L10N.swapMeanings(JD.lv[L].vocab); RG_L10N.swapMeanings(JD.lv[L].kanji); } register(L); loaded[L] = true; })
    .catch(e => { loading[L] = null; throw e; }));
};
// sıra önemli: N5 strokes.js JD.strokes'u baştan kurar, seviye dosyaları üzerine ekler
A.loadLevelStrokes = L => strokeP[L] || (strokeP[L] = A.loadStrokes().then(() => Promise.all([script(`data/lv-${lo(L)}-strokes.js`).catch(() => null), JD.kx && JD.kx['日'] ? null : script('data/n5-kx.js').catch(() => null)])));
function register(L) {
  const D = JD.lv[L];
  D.byId = {}; D.les = {}; D.lesOrder = [];
  for (const v of D.vocab) {
    const isTr = !A.S.settings.ui || A.S.settings.ui === 'tr';
    const it = Object.assign({}, v, { kind: 'word', lv: L, tr: (A.S.settings.ui && A.S.settings.ui !== 'tr' && v.en) ? v.en : (v.tr || v.en), trMissing: !v.tr, et: (isTr && v.etr) ? v.etr : (v.ee || '') });
    ITEM[v.id] = it; D.byId[v.id] = it;
  }
  for (const k of D.kanji) {
    const id = 'kj:' + k.k;
    k.trMissing = !k.tr;
    if (!ITEM[id]) ITEM[id] = Object.assign({ id, kind: 'kanji', ch: k.k, lv: L }, k, { tr: (A.S.settings.ui && A.S.settings.ui !== 'tr' && k.en) ? k.en : (k.tr || k.en) });
  }
  for (const u of D.units) for (const l of u.lessons) {
    l.unit = u.n; D.les[l.id] = l; D.lesOrder.push(l.id);
    l.quiz.forEach((q, i) => { const id = `q:${l.id}:${i}`; ITEM[id] = { id, kind: 'gram', lv: L, q: q[0], a: q[1], o: q[2], ex: q[3] }; });
  }
}
// tekrar zamanı gelen öğeler kaybolmasın: ilerlemesi olan seviyeleri açılışta yükle
function autoload() {
  const need = new Set();
  for (const id of Object.keys(A.S.items || {})) { const m = id.match(/^n(\d)v\d+$/) || id.match(/^q:n(\d)g/); if (m) need.add('N' + m[1]); }
  need.forEach(L => A.loadLevel(L).then(() => { if (!A.sess && /^#?(bugun)?$/.test(A.rt(location.hash.replace('#', '')))) A.route(); }).catch(() => { }));
}

/* ---------- durum yardımcıları ---------- */
const lvS = L => A.S.lv[L];
const fav = () => A.S.fav || (A.S.fav = {});
A.isFav = id => !!fav()[id];
A.toggleFav = id => { const f = fav(); if (f[id]) delete f[id]; else f[id] = today(); A.save(); return !!f[id]; };
function levelProgress(L) {
  const D = JD.lv && JD.lv[L]; if (!D || !D.byId) return null;
  const s = lvS(L);
  const lesDone = D.lesOrder.filter(id => s.les[id] && s.les[id].p >= 80).length;
  const words = D.vocab.length, wl = D.vocab.filter(v => A.isLearned(v.id)).length, ws = D.vocab.filter(v => A.S.items[v.id]).length;
  const kanji = D.kanji.length, kl = D.kanji.filter(k => A.isLearned('kj:' + k.k)).length;
  const ls = D.listen.filter(d => s.ls[d.id]).length, rd = D.read.filter(r => s.rd[r.id]).length;
  const pct = Math.round((lesDone / D.lesOrder.length * 40) + (wl / words * 25) + (kl / kanji * 15) + (ls / D.listen.length * 10) + (rd / D.read.length * 10));
  return { lesDone, lesN: D.lesOrder.length, words, wl, ws, kanji, kl, ls, lsN: D.listen.length, rd, rdN: D.read.length, pct };
}
A.levelProgress = levelProgress;
const bar = (p, c) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%;${c ? 'background:' + c : ''}"></i></div>`;
const LNAME = { N4: 'N4', N3: 'N3', N2: 'N2', N1: 'N1' };
const trNote = () => ''; // tüm seviyelerde Türkçe anlamlar mevcut

function subnav(L, on) {
  const l = lo(L);
  const items = [['', T('Dersler', 'Lessons')], ['kelime', T('Kelime', 'Vocabulary')], ['kanji', 'Kanji'], ['dinle', T('Dinleme', 'Listening')], ['oku', T('Okuma', 'Reading')], ['sinav', T('Sınav', 'Exam')]];
  return `<div class="lvnav" role="tablist">${items.map(([k, t]) => `<a class="btn sm ${on === k ? 'on' : ''}" ${on === k ? 'aria-current="page"' : ''} href="${A.enHash(`#lv-${l}${k ? '-' + k : ''}`)}">${t}</a>`).join('')}</div>`;
}
const head = (L, title, on) => `<p class="crumb crumbs"><a href="${L === 'N5' ? '#lessons' : '#lv-' + lo(L)}">${L}</a>${title ? ' › ' + esc(title) : ''}</p>`; // bölüm sekmeleri kaldırıldı: sol menü (ve telefonda alt menü) aktif seviyenin bölümlerini zaten açıyor

/* ================= SEVİYE MERKEZİ ================= */
V.seviyeler = {
  html() {
    const pr5 = A.n5Progress();
    return `<h2>${T('JLPT seviyeleri', 'JLPT levels')}</h2>
    <p class="lead">${T('Seviyeler sırayla açılır: bir seviye, öncekinin yeterliliğini kazanınca ya da seviye tespit sınavıyla açılır. Bu uygulama JLPT\'ye hazırlık içindir; resmî JLPT materyali değildir.', 'Levels open in order: a level opens when you earn proficiency in the previous one, or via the placement test. Unofficial JLPT preparation.')}</p>
    <div class="grid">
     <div class="card lvcard ${A.activeLevel() === 'N5' ? 'active' : ''}"><div class="row between"><b style="font-size:22px">N5 ${A.activeLevel() === 'N5' ? `<span class="pill green">${T('aktif', 'active')}</span>` : ''}</b><span class="pill green">%${pr5.pct}</span></div>
      <p>${esc(A.LEVELS[0].desc)}</p>${bar(pr5.pct)}<div class="row" style="margin-top:10px">${A.activeLevel() === 'N5' ? `<a class="btn pri sm" href="#program">${T('Programa git', 'Open plan')}</a>` : `<button class="btn pri sm" data-setlv="N5">${T('Aktif seviye yap', 'Make active')}</button>`}<a class="btn sm" href="#lessons">${T('Dersler', 'Lessons')}</a></div></div>
     ${LVS.map(L => { const meta = A.LEVELS.find(x => x.id === L); const p = levelProgress(L); return `<div class="card lvcard ${A.activeLevel() === L ? 'active' : ''}"><div class="row between"><b style="font-size:22px">${L} ${A.activeLevel() === L ? `<span class="pill green">${T('aktif', 'active')}</span>` : ''}</b><span class="pill">${p ? '%' + p.pct : A.levelUnlocked && !A.levelUnlocked(L) ? '🔒' : T('açık', 'open')}</span></div>
      <p>${esc(meta.desc)}</p>${p ? bar(p.pct) : ''}<p class="muted sm" data-lvstat="${L}">${p ? statLine(p) : ''}</p>
      <div class="row" style="margin-top:10px">${A.levelUnlocked && !A.levelUnlocked(L) ? `<span class="pill">🔒 ${T('kilitli', 'locked')}</span><a class="btn sm" href="#lv-${lo(L)}">${T('Neden kilitli?', 'Why locked?')}</a>` : `${A.activeLevel() === L ? '' : `<button class="btn pri sm" data-setlv="${L}">${T('Aktif seviye yap', 'Make active')}</button>`}<a class="btn ind sm" href="#lv-${lo(L)}">${T('Seviyeye gir', 'Open level')}</a>`}</div></div>`; }).join('')}
    </div>
    <p class="muted sm" style="margin-top:14px">${T('Kaynaklar: kelime listeleri open-anki-jlpt-decks (MIT, Jonathan Waller listelerine dayanır — JLPT resmî liste yayımlamaz), örnek cümleler Tatoeba (CC BY 2.0 FR), kanji bilgisi KANJIDIC2 (CC BY-SA 4.0), çizgi sırası KanjiVG (CC BY-SA 3.0). Gramer, dinleme ve okuma dersleri bu uygulama için özgün olarak yazıldı.', 'Sources: open-anki-jlpt-decks (MIT), Tatoeba (CC BY 2.0 FR), KANJIDIC2 (CC BY-SA 4.0), KanjiVG (CC BY-SA 3.0). Grammar, listening and reading lessons are original.')}</p>`;
  }
};
V.seviyeler.bind = function () { $$('[data-setlv]').forEach(b => b.onclick = () => { A.setLevel(b.dataset.setlv); A.route(); }); };
const statLine = p => `${T('Ders', 'Lessons')} ${p.lesDone}/${p.lesN} · ${T('Kelime', 'Words')} ${p.wl}/${p.words} · Kanji ${p.kl}/${p.kanji}`;

const views = {};
views.hub = L => {
  const D = JD.lv[L], p = levelProgress(L), s = lvS(L), meta = A.LEVELS.find(x => x.id === L) || {};
  const due = A.dueIds().filter(id => ITEM[id].lv === L).length;
  const next = D.lesOrder.find(id => !(s.les[id] && s.les[id].p >= 80));
  const tile = (n, of, t, href) => `<a class="tile" href="${href}"><b>${n}<small>/${of}</small></b><span>${t}</span></a>`;
  return `${head(L, '', '')}
  <section class="hero">
   <div><div class="lvl-tag">JLPT ${L}${A.activeLevel() === L ? ' · ' + T('aktif seviye', 'active level') : ''}</div><h2>${L} ${T('dersleri', 'lessons')}</h2>
    <p class="lead">${esc(meta.desc || '')}</p>
    <div class="row" style="margin-top:12px">${next ? `<a class="btn pri" href="#lv-${lo(L)}-lesson-${next}">${T('Sıradaki ders', 'Next lesson')}: ${esc(D.les[next].title)}</a>` : `<span class="pill green">✓ ${T('Tüm dersler tamamlandı', 'All lessons complete')}</span>`}${due ? `<button class="btn" id="h-due">${T('Tekrarları çalış', 'Review now')} (${due})</button>` : ''}</div></div>
   <div class="ring" style="--p:${p.pct}"><b>%${p.pct}</b><span>${L} ${T('tamamlandı', 'complete')}</span></div></section>
  <div class="tiles lvtiles">
   ${tile(p.lesDone, p.lesN, T('tamamlanan ders', 'lessons done'), '#lv-' + lo(L))}
   ${tile(p.wl, p.words, T('öğrenilen kelime', 'words learned'), '#lv-' + lo(L) + '-vocab')}
   ${tile(p.kl, p.kanji, T('öğrenilen kanji', 'kanji learned'), '#lv-' + lo(L) + '-kanji')}
   ${tile(p.ls, p.lsN, T('dinleme', 'listening'), '#lv-' + lo(L) + '-listening')}
   ${tile(p.rd, p.rdN, T('okuma', 'reading'), '#lv-' + lo(L) + '-reading')}
  </div>
  <p class="muted sm">${D.lesOrder.length} ${T('ders', 'lessons')}, ${D.units.length} ${T('ünite. Her ders: konu anlatımı, örnek cümleler ve alıştırma. Geçme eşiği: %80.', 'units. Each lesson: explanation, example sentences and practice. Pass mark: 80%.')}</p>
  ${D.units.map(u => { const dn = u.lessons.filter(l => s.les[l.id] && s.les[l.id].p >= 80).length, all = dn === u.lessons.length, cur = u.lessons.some(l => l.id === next) || (!next && u === D.units[D.units.length - 1]);
   return `<details class="wkgrp${all ? ' done' : ''}" ${cur ? 'open' : ''}><summary><span class="wkgrp-t">${T('Ünite', 'Unit')} ${u.n}</span><span class="wkgrp-s">${esc(u.title)} · ~${u.lessons.reduce((a, l) => a + (+l.mins || 0), 0)} ${T('dk', 'min')}</span><span class="wkgrp-n${all ? ' ok' : ''}">${dn}/${u.lessons.length}</span></summary>${u.goal ? `<p class="muted sm unit-goal">${esc(u.goal)}</p>` : ''}
   <div class="grid">${u.lessons.map((l, i) => { const r = s.les[l.id], ok = r && r.p >= 80; return `<a class="card lcard ${ok ? 'done' : ''} ${l.id === next ? 'next' : ''}" href="#lv-${lo(L)}-lesson-${l.id}"><span class="pill">${u.n}.${i + 1}</span>${ok ? '<span class="chk">✓</span>' : ''}<b>${esc(l.title)}</b>${l.form ? `<span class="muted sm jp-mix">${esc(l.form)}</span>` : ''}<span class="muted sm">~${l.mins} ${T('dk', 'min')}${r ? ` · ${T('En iyi', 'Best')}: %${r.p}` : ''}${l.id === next ? ` · <b class="nexttag">${T('sıradaki', 'next')}</b>` : ''}</span></a>`; }).join('')}</div></details>`; }).join('')}`;
};
views.hubBind = L => { if (window.matchMedia && matchMedia('(min-width:900px)').matches) $$('#view details.wkgrp').forEach(d => { d.open = true; }); const b = $('#h-due'); if (b) b.onclick = () => A.startSession(sample(A.dueIds().filter(id => ITEM[id].lv === L), 30).map(id => A.qFor(id)), { title: `${L} ${T('tekrar', 'review')}`, back: '#lv-' + lo(L) }); };


/* ================= BUGÜN (N4–N1 aktif seviye) ================= */
views.today = L => {
  const D = JD.lv[L], s = lvS(L), p = levelProgress(L), lg = A.dayLog();
  const due = A.dueIds().filter(id => ITEM[id].lv === L);
  const next = D.lesOrder.find(id => !(s.les[id] && s.les[id].p >= 80));
  const newW = D.vocab.filter(v => !A.S.items[v.id] && !/〜/.test(v.w)).length;
  const nextL = D.listen.find(d => !s.ls[d.id]), nextR = D.read.find(r => !s.rd[r.id]);
  const goal = A.S.settings.minutes || 30, mins = Math.round((lg.s || 0) / 60);
  const tasks = [
    due.length ? { k: 'due', t: T(`Tekrarlar: ${due.length} öğe`, `Reviews: ${due.length}`), m: Math.max(2, Math.round(Math.min(due.length, 40) * 0.2)), why: T('Unutmadan önce hatırlamak, öğrenmeyi en çok güçlendiren adımdır.', 'Retrieval before forgetting builds memory.') } : null,
    next ? { k: 'les', t: `${T('Ders', 'Lesson')}: ${D.les[next].title}`, m: +D.les[next].mins || 15, href: `#lv-${lo(L)}-lesson-${next}`, why: T('Günde bir yeni dilbilgisi kalıbı yeterli.', 'One new pattern a day is enough.') } : null,
    newW ? { k: 'new', t: T('10 yeni kelime', '10 new words'), m: 7, why: T('Kartları çevir, ardından kısa sınav.', 'Cards, then a short quiz.') } : null,
    nextL ? { k: 'ls', t: `${T('Dinleme', 'Listening')}: ${nextL.title}`, m: 8, href: `#lv-${lo(L)}-listening-${nextL.id}` } : null,
    nextR ? { k: 'rd', t: `${T('Okuma', 'Reading')}: ${nextR.title}`, m: 8, href: `#lv-${lo(L)}-reading-${nextR.id}` } : null
  ].filter(Boolean);
  { let cum = 0; const g = A.S.settings.minutes || 30; tasks.forEach((t, k) => { cum += t.m; if (k > 0 && cum > g + 5) t.opt = true; }); }
  const total = tasks.filter(t => !t.opt).reduce((a, t) => a + t.m, 0);
  const doneToday = mins >= goal && !due.length;
  return `<section class="hero"><div><div class="lvl-tag">JLPT ${L} · ${T('aktif seviye', 'active level')}</div><h2>${next ? `${T('Bugün', 'Today')}: ${esc(D.les[next].title)}` : T('Bugün', 'Today')}</h2>
   <p class="lead">${T('Tahmini toplam', 'Estimated total')} ~${total} ${T('dk', 'min')} · ${T('bugün çalışılan', 'studied today')} ${mins} ${T('dk', 'min')} / ${T('hedef', 'goal')} ${goal} ${T('dk', 'min')}</p></div>
   <div class="ring" style="--p:${p.pct}"><b>%${p.pct}</b><span>${L} ${T('tamamlandı', 'complete')}</span></div></section>
  <h3>${T('Günün programı', "Today's plan")} · ${goal} ${T('dakika', 'minutes')}</h3>
  <ol class="blocks">${tasks.map(t => `<li class="${t.opt ? 'optional' : ''}"><span class="bmin">${t.m} ${T('dk', 'min')}</span><div class="btxt"><b>${esc(t.t)}</b><span class="muted">${t.why ? esc(t.why) : ''}${t.opt ? (t.why ? ' · ' : '') + T('isteğe bağlı (vakit kalırsa)', 'optional (if you have time)') : ''}</span></div><span class="bact">${t.href ? `<a class="btn sm pri" href="${t.href}">${T('Başla', 'Start')}</a>` : `<button class="btn sm pri" data-task="${t.k}">${T('Başla', 'Start')}</button>`}</span></li>`).join('') || `<li><div class="btxt">${T('Bu seviyede bekleyen iş yok.', 'Nothing pending.')}</div></li>`}</ol>
  ${A.statusHtml ? A.statusHtml(L) : ''}
  <div class="card"><b>${L} ${T('ilerlemesi', 'progress')} %${p.pct}</b>${bar(p.pct)}<p class="muted sm">${statLine(p)}</p><a class="btn sm" href="#lv-${lo(L)}">${T('Seviye merkezi', 'Level hub')}</a> <button class="btn sm" type="button" data-act="lvpick">${T('Seviye değiştir', 'Change level')}</button></div>`;
};
views.todayBind = L => {
  const D = JD.lv[L], back = '#today';
  $$('[data-task]').forEach(b => b.onclick = () => {
    if (b.dataset.task === 'due') A.startSession(A.dueIds().filter(id => ITEM[id].lv === L).slice(0, 40).map(id => ITEM[id].kind === 'word' ? wordQ(id, 'mix') : A.qFor(id)), { title: T('Tekrar', 'Review'), back });
    if (b.dataset.task === 'new') { const ids = D.vocab.filter(v => !A.S.items[v.id] && !/〜/.test(v.w)).slice(0, 10).map(v => v.id); flash(L, ids, T('Yeni kelimeler', 'New words'), true); }
  });
};

/* ================= GRAMER DERSİ (12 bölüm) ================= */
const KIND = { olumlu: '＋', olumsuz: '－', soru: '？', 'günlük': '〜', resmî: '敬', resmi: '敬' };
views.ders = (L, id) => {
  const D = JD.lv[L], l = D.les[id]; if (!l) return views.hub(L);
  const i = D.lesOrder.indexOf(id), prev = D.lesOrder[i - 1], next = D.lesOrder[i + 1];
  const r = lvS(L).les[id];
  const sec = (n, t, body) => `<section class="lsec"><h3><span class="secn">${n}</span>${t}</h3>${body}</section>`;
  const exs = l.ex || [];
  return `${head(L, l.title, '')}
  <article class="lesson">
  ${sec(1, esc(l.title), `<p class="muted">${T('Ünite', 'Unit')} ${l.unit} · ${T('tahmini süre', 'est. time')} ~${l.mins} ${T('dk', 'min')}${r ? ` · ${T('en iyi sonuç', 'best')} %${r.p}` : ''}</p>`)}
  ${sec(2, T('Hedef', 'Goal'), `<p>${esc(l.goal || '')}</p>`)}
  ${sec(3, T('Kalıp', 'Pattern'), `<div class="formbox jp">${A.fmt(l.form || '')}</div>`)}
  ${sec(4, T('Açıklama', 'Explanation'), `<p>${A.fmt(l.exp || '')}</p>`)}
  ${sec(5, T('Örnek cümleler', 'Examples'), `<ul class="exlist">${exs.map(e => `<li><span class="kind" title="${esc(e.k)}">${KIND[e.k] || '・'}</span><div><div class="jp">${A.fmt(e.jp)}</div><div class="muted sm">${esc(e.tr)} <i>(${esc(e.k)})</i></div></div>${A.sayBtn(e.jp)}</li>`).join('')}</ul>`)}
  ${sec(6, T('Hepsini dinle', 'Listen to all'), A.playerHtml('l-player'))}
  ${sec(7, T('Gölgeleme (shadowing)', 'Shadowing'), `<p class="sm muted">${T('Cümleyi dinle, hemen ardından sesli tekrarla. İstersen kaydedip modelle karşılaştır. Uygulama telaffuz puanı vermez.', 'Listen, repeat aloud, optionally record and compare. No pronunciation score is given.')}</p>${exs.slice(0, 3).map((e, k) => shadowRow(e.jp, 'lx' + k)).join('')}`)}
  ${sec(8, T('Sık yapılan hatalar', 'Common mistakes'), (l.mis || []).length ? `<ul>${l.mis.map(m => `<li>${A.fmt(m)}</li>`).join('')}</ul>` : `<p class="muted">—</p>`)}
  ${sec(9, T('Karşılaştırma', 'Comparison'), `<p>${A.fmt(l.cmp || '—')}</p>`)}
  ${sec(10, T('Alıştırma', 'Practice'), `<p class="sm">${l.quiz.length} ${T('soru. %80 ve üstü dersi tamamlanmış sayar. Sorular tekrar kartlarına eklenir.', 'questions. 80% completes the lesson.')}</p><button class="btn pri" id="l-quiz">${T('Alıştırmaya başla', 'Start practice')}</button>`)}
  ${sec(11, T('Tekrar', 'Review'), `<p class="sm">${T('Bu dersin soruları aralıklı tekrar sistemine girer; zamanı gelince “Bugün” ekranında karşına çıkar.', 'Quiz items enter spaced repetition and come back on the Today screen.')}</p><p class="sm muted">${l.quiz.map((q, k) => { const b = A.box(`q:${id}:${k}`); return b ? `${T('kutu', 'box')} ${b}` : '·'; }).join(' · ')}</p>`)}
  ${sec(12, T('Sonraki adım', 'Next step'), `<div class="row">${prev ? `<a class="btn" href="#lv-${lo(L)}-lesson-${prev}">← ${esc(D.les[prev].title)}</a>` : ''}${next ? `<a class="btn ind" href="#lv-${lo(L)}-lesson-${next}">${esc(D.les[next].title)} →</a>` : `<a class="btn ind" href="#lv-${lo(L)}-sinav">${T('Seviye sınavı', 'Level exam')} →</a>`}</div>`)}
  </article>`;
};
views.dersBind = (L, id) => {
  const D = JD.lv[L], l = D.les[id]; if (!l) return views.hubBind(L);
  const host = $('#l-player'); if (host) A.bindPlayer(host, (l.ex || []).map(e => ({ say: e.jp, html: `<div class="jp">${A.fmt(e.jp)}</div><div class="muted sm">${esc(e.tr)}</div>` })));
  bindShadow($('#view'));
  $('#l-quiz').onclick = () => A.startSession(l.quiz.map((q, k) => A.qGram(`q:${id}:${k}`)), {
    title: l.title, back: `#lv-${lo(L)}-lesson-${id}`, doneLabel: T('Derse dön', 'Back to lesson'),
    onDone: r => { const s = lvS(L); const old = s.les[id]; if (!old || r.pct >= old.p) s.les[id] = { p: r.pct, d: today() }; A.save(); return { pass: r.pct >= 80, html: `<p class="lead c">${r.pct >= 80 ? T('Ders tamamlandı.', 'Lesson complete.') : T('%80 hedefi için açıklamaları okuyup tekrar dene.', 'Read the explanations and try again for 80%.')}</p>` }; }
  });
};

/* ---------- gölgeleme: kayıt ve karşılaştırma (puan yok) ---------- */
function shadowRow(jp, key, voice) {
  return `<div class="shadow" data-shadow="${esc(key)}" data-jp="${esc(jp)}" ${voice ? `data-voice="${voice}"` : ''}><div class="jp">${A.fmt(jp)}</div>
   <div class="row"><button class="btn sm" data-sh="model">🔊 ${T('Model', 'Model')}</button><button class="btn sm" data-sh="rec">🎙 ${T('Kaydet', 'Record')}</button><button class="btn sm" data-sh="mine" disabled>▶ ${T('Benim kaydım', 'My recording')}</button>${recogOK ? `<button class="btn sm ghost" data-sh="asr">${T('Ne anlaşıldı?', 'What was heard?')}</button>` : ''}</div><div class="sm muted" data-sh-out></div></div>`;
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const recogOK = !!SR;
let recNow = null;
function bindShadow(root) {
  root.querySelectorAll('[data-shadow]').forEach(box => {
    const jp = box.dataset.jp, voice = +box.dataset.voice || undefined, out = box.querySelector('[data-sh-out]');
    let url = null;
    box.querySelector('[data-sh="model"]').onclick = () => A.speak(jp, { voice });
    const recB = box.querySelector('[data-sh="rec"]'), mineB = box.querySelector('[data-sh="mine"]');
    recB.onclick = async () => {
      if (recNow && recNow.box === box) { recNow.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) { out.textContent = T('Bu tarayıcı ses kaydını desteklemiyor.', 'Recording not supported in this browser.'); return; }
      let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { out.textContent = T('Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verebilirsin.', 'Microphone permission denied.'); return; }
      const mr = new MediaRecorder(stream), chunks = [];
      mr.ondataavailable = e => e.data.size && chunks.push(e.data);
      mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); recNow = null; recB.textContent = '🎙 ' + T('Tekrar kaydet', 'Record again'); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' })); mineB.disabled = false; A.S.sh = (A.S.sh || 0) + 1; A.save(); out.textContent = T('Kayıt hazır. Önce modeli, sonra kendi kaydını dinle; ritim ve uzun sesleri karşılaştır.', 'Recording ready. Compare rhythm and long vowels with the model.'); };
      if (recNow) recNow.stop();
      recNow = { box, stop: () => { try { mr.stop(); } catch (e) { } } };
      mr.start(); recB.textContent = '⏹ ' + T('Durdur', 'Stop'); out.textContent = T('Kaydediliyor… (en fazla 15 sn)', 'Recording… (max 15 s)');
      setTimeout(() => { if (mr.state === 'recording') mr.stop(); }, 15000);
    };
    mineB.onclick = () => { if (url) { A.stopSpeak(); new Audio(url).play().catch(() => { }); } };
    const asr = box.querySelector('[data-sh="asr"]');
    if (asr) asr.onclick = () => {
      try {
        const r = new SR(); r.lang = 'ja-JP'; r.interimResults = false; r.maxAlternatives = 1;
        out.textContent = T('Dinleniyor… cümleyi söyle.', 'Listening… say the sentence.');
        r.onresult = e => { const t = e.results[0][0].transcript; out.innerHTML = `${T('Tarayıcının anladığı', 'Browser heard')}: <span class="jp">${esc(t)}</span> <span class="muted">(${T('bu bir telaffuz puanı değildir; tanıma hizmeti tarayıcınındır', 'not a pronunciation score')})</span>`; };
        r.onerror = e => { out.textContent = T('Tanıma çalışmadı: ', 'Recognition failed: ') + e.error; };
        r.start();
      } catch (e) { out.textContent = T('Konuşma tanıma bu tarayıcıda kullanılamıyor.', 'Speech recognition unavailable.'); }
    };
  });
}
A.shadowRow = shadowRow; A.bindShadow = bindShadow;

/* ================= KELİME ================= */
const kv = { q: '', c: '', f: 'all', page: 0 };
const PER = 40;
const wordRuby = v => /[一-鿿]/.test(v.w) ? `{${v.w.replace(/〜/g, '')}|${v.r.replace(/〜/g, '')}}` : v.w;
// N5 ve N4–N1 aynı kelime görünümünü kullanır (veri kaynağı farklı)
let N5ORDER = null; // N5: derslerde geçiş sırası, sonra kalanlar
const vocabOf = L => {
  if (L !== 'N5') return JD.lv[L].vocab.map(v => JD.lv[L].byId[v.id] || ITEM[v.id]).filter(Boolean);
  if (!N5ORDER) { const seen = new Set(), out = []; A.N5.lessonOrder.forEach(id => (A.N5.lessons[id].words || []).forEach(w => { if (!seen.has(w)) { seen.add(w); out.push(w); } })); Object.keys(A.N5.vocab).forEach(w => { if (!seen.has(w)) { seen.add(w); out.push(w); } }); N5ORDER = out; }
  return N5ORDER.map(id => ITEM[id]).filter(v => v && v.kind === 'word');
};
const lvOf = id => ITEM[id] && (ITEM[id].lv || 'N5');
const kelimeBack = L => L === 'N5' ? '#vocab' : '#lv-' + lo(L) + '-vocab';
function wordList(L) {
  const q = kv.q.trim().toLowerCase();
  return vocabOf(L).filter(v => {
    if (kv.c && v.c !== kv.c) return false;
    if (kv.f === 'fav' && !A.isFav(v.id)) return false;
    if (kv.f === 'wrong' && !((A.S.items[v.id] || {}).e > 0)) return false;
    if (kv.f === 'new' && A.S.items[v.id]) return false;
    if (kv.f === 'learn' && A.box(v.id) < 2) return false;
    if (q && !(v.w.includes(q) || v.r.includes(q) || (v.tr || '').toLowerCase().includes(q) || (v.en || '').toLowerCase().includes(q) || (A.romajiToKana && v.r.includes(A.romajiToKana(q, true, 'h'))))) return false;
    return true;
  });
}
const catName = c => (A.N5 && A.N5.CATS && A.N5.CATS[c]) || c || '';
views.kelime = L => {
  const VV = vocabOf(L), cats = [...new Set(VV.map(v => v.c).filter(Boolean))].sort();
  const p = { wl: VV.filter(v => A.box(v.id) >= 3).length, ws: VV.filter(v => A.S.items[v.id]).length };
  const lg = A.dayLog(), goal = A.S.settings.reviewGoal || 30;
  return `${levelChips('kelime', L)}${head(L, T('Kelime', 'Vocabulary'), 'kelime')}
  <h2>${L} ${T('kelimeleri', 'vocabulary')} <span class="muted sm">(${VV.length})</span></h2>
  <section class="card kstudy" aria-label="${T('Çalışma', 'Study')}">
   <div class="kstudy-top"><div class="kgoal"><b>${lg.r}<small>/${goal}</small></b><span>${T('günlük hedef · cevap', 'daily goal · answers')}</span></div>
    <span class="kstat muted sm">${T('Öğrenilen', 'Learned')} <b>${p.wl}</b> · ${T('başlanan', 'started')} <b>${p.ws}</b></span></div>
   ${bar(lg.r / goal * 100, 'var(--green)')}
   <div class="kstudy-acts"><button class="btn pri" id="k-new">${T('10 yeni kelime öğren', 'Learn 10 new words')}</button>
    <div class="seg" role="group" aria-label="${T('Tekrar seçenekleri', 'Review options')}"><button class="btn" id="k-due"><span aria-hidden="true">↻</span> ${T('Tekrar', 'Review')} <span class="cnt">${A.dueIds().filter(id => ITEM[id].kind === 'word' && lvOf(id) === L).length}</span></button><button class="btn" id="k-wrong"><span aria-hidden="true">✗</span> ${T('Yanlışlar', 'Mistakes')}</button><button class="btn" id="k-favq"><span aria-hidden="true">☆</span> ${T('Favoriler', 'Favorites')}</button></div></div></section>
  <details class="card kq"><summary><span class="kq-sum"><b>${T('Kendini dene', 'Test yourself')}</b><span class="muted sm">${T('15 soruluk kısa sınav', 'A short 15-question quiz')}</span></span></summary>
   <p class="kq-h">${T('Soru türü', 'Question type')}</p>
   <div class="kq-modes" role="radiogroup" aria-label="${T('Soru türü', 'Question type')}">${[
     ['mix', T('Karışık', 'Mixed'), T('Aşağıdakilerin hepsinden biraz. Önerilen.', 'A bit of everything below. Recommended.'), ''],
     ['jp2tr', T('Anlamı', 'Meaning'), T('Japonca kelimeyi görürsün, anlamını seçersin.', 'You see the Japanese word and pick its meaning.'), `食べる → ${T('yemek', 'to eat')}`],
     ['tr2jp', T('Japoncası', 'Japanese'), T('Anlamı görürsün, Japonca kelimeyi seçersin.', 'You see the meaning and pick the Japanese word.'), `${T('yemek', 'to eat')} → 食べる`],
     ['read', T('Okunuşu', 'Reading'), T('Kanjili kelimeyi görürsün, nasıl okunduğunu seçersin.', 'You see a kanji word and pick how it is read.'), '食べる → たべる'],
     ['listen', T('Dinleme', 'Listening'), T('Kelimeyi duyarsın, anlamını seçersin.', 'You hear the word and pick its meaning.'), `🔊 → ${T('yemek', 'to eat')}`],
     ['type', T('Yazma', 'Writing'), T('Anlamı görürsün, Japoncasını kana ile yazarsın.', 'You see the meaning and type the Japanese in kana.'), `${T('yemek', 'to eat')} → たべる ⌨`]
   ].map(([m, t, d, ex], i) => `<label class="kq-m" data-desc="${esc(d)}" data-ex="${esc(ex)}"><input type="radio" name="kqm" value="${m}" ${i === 0 ? 'checked' : ''}><b>${t}</b></label>`).join('')}</div>
   <p class="kq-desc muted sm" id="kq-desc" aria-live="polite">${T('Aşağıdakilerin hepsinden biraz. Önerilen.', 'A bit of everything below. Recommended.')}</p>
   <p class="kq-h">${T('Hangi kelimelerden?', 'Which words?')}</p>
   <div class="kq-row"><select id="kq-src" aria-label="${T('Hangi kelimelerden?', 'Which words?')}"></select><button class="btn pri" id="kq-go">${T('Sınavı başlat', 'Start quiz')}</button></div></details>
  <div class="ktools filters"><input type="search" id="k-q" placeholder="${T('Ara: kanji, kana, anlam', 'Search')}" value="${esc(kv.q)}" aria-label="${T('Ara', 'Search')}">
   <div class="ktools-row"><select id="k-c" aria-label="${T('Tür', 'Type')}"><option value="">${T('Tüm türler', 'All types')}</option>${cats.map(c => `<option value="${esc(c)}" ${kv.c === c ? 'selected' : ''}>${esc(catName(c))}</option>`).join('')}</select>
   <select id="k-f" aria-label="${T('Filtre', 'Filter')}">${[['all', T('Hepsi', 'All')], ['new', T('Yeni', 'New')], ['learn', T('Öğrenilen', 'Learned')], ['fav', T('Favoriler', 'Favorites')], ['wrong', T('Yanlışlar', 'Mistakes')]].map(([v, t]) => `<option value="${v}" ${kv.f === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
   <button class="btn sm" id="k-cards">${T('Kartla çalış', 'Flashcards')}</button></div></div>
  <div id="k-list"></div>`;
};
function renderWordList(L) {
  const list = wordList(L), pages = Math.max(1, Math.ceil(list.length / PER)); kv.page = Math.min(kv.page, pages - 1);
  const part = list.slice(kv.page * PER, kv.page * PER + PER);
  $('#k-list').innerHTML = `<p class="muted sm klist-h"><b>${list.length} ${T('kelime', 'words')}</b> · ${T('Örnek cümle için kelimeye dokun', 'Tap a word for an example sentence')}</p>
  <ul class="wlist wcards">${part.map(v => `<li class="wc">
   <button class="star ${A.isFav(v.id) ? 'on' : ''}" data-fav="${v.id}" aria-label="${T('Favori', 'Favorite')}">${A.isFav(v.id) ? '★' : '☆'}</button>
   <button type="button" class="wc-main" data-wx="${v.id}" aria-expanded="false">
     <span class="wc-top"><span class="wc-w jp${v.w.length > 6 ? ' lng' : ''}" lang="ja">${A.fmt(wordRuby(v))}</span>${v.r !== v.w ? `<span class="wc-r jp" lang="ja">${esc(v.r.replace(/〜/g, '～'))}</span>` : ''}</span>
     <span class="wc-m">${esc(v.tr)}${v.trMissing ? ' <span class="pill">EN</span>' : ''}</span>
     <span class="wc-meta">${v.c ? `<span class="pill">${esc(catName(v.c))}</span>` : ''}${A.S.items[v.id] ? ' ' + A.masteryBadge(v.id) : ''}${v.ex ? `<span class="wc-more">${T('örnek', 'example')} ▾</span>` : ''}</span>
   </button>
   <span class="wc-say">${A.sayBtn(v.r.replace(/〜/g, ''))}</span>
   <div class="wc-ex" id="wx-${v.id}" hidden>${v.ex ? `<div class="exs"><div class="jp" lang="ja">${A.fmt(v.ex)}</div><div class="muted sm">${esc(exTr(v) || v.et || '')}</div>${A.sayBtn(v.ex)}</div>${v.src ? `<p class="muted sm">${T('Örnek', 'Example')}: Tatoeba #${esc((v.src || '').split(':')[1] || '')} (CC BY 2.0 FR)</p>` : ''}` : ''}${v.en && !v.trMissing && A.S.settings.ui !== 'en' ? `<p class="sm muted">EN: ${esc(v.en)}</p>` : ''}</div></li>`).join('')}</ul>
  ${pages > 1 ? `<div class="row c"><button class="btn sm" id="k-prev" ${kv.page ? '' : 'disabled'}>←</button><span class="muted">${kv.page + 1} / ${pages}</span><button class="btn sm" id="k-next" ${kv.page < pages - 1 ? '' : 'disabled'}>→</button></div>` : ''}`;
  A.bindSay($('#k-list'));
  $$('[data-fav]').forEach(b => b.onclick = () => { const on = A.toggleFav(b.dataset.fav); b.textContent = on ? '★' : '☆'; b.classList.toggle('on', on); });
  $$('[data-wx]').forEach(b => b.onclick = () => { const x = $('#wx-' + b.dataset.wx); if (!x || !x.innerHTML.trim()) { A.speak(ITEM[b.dataset.wx].r); return; } x.hidden = !x.hidden; b.setAttribute('aria-expanded', String(!x.hidden)); if (!x.hidden) A.speak(ITEM[b.dataset.wx].r); });
  const pv = $('#k-prev'), nx = $('#k-next');
  if (pv) pv.onclick = () => { kv.page--; renderWordList(L); window.scrollTo(0, $('#k-list').offsetTop - 60); };
  if (nx) nx.onclick = () => { kv.page++; renderWordList(L); window.scrollTo(0, $('#k-list').offsetTop - 60); };
}
function typeQ(id) { const v = ITEM[id]; return { id, area: 'v', glyph: esc(v.tr), cls: 'long', prompt: T('Japoncasını kana ile yaz', 'Type it in kana'), type: 'kana', ans: [v.r.replace(/〜/g, ''), v.w.replace(/〜/g, '')], say: v.r, sayAfter: true, after: `<div class="jp" style="font-size:22px">${A.fmt(wordRuby(v))}</div>` }; }
function wordQ(id, m) {
  if (m === 'type') return typeQ(id);
  if (m === 'mix') m = sample(['jp2tr', 'tr2jp', 'read', 'listen', 'type'], 1)[0];
  if (m === 'type') return typeQ(id);
  if (m === 'read' && !/[一-鿿]/.test(ITEM[id].w)) m = 'jp2tr';
  return A.qWord(id, m);
}
views.kelimeBind = L => {
  const D = { vocab: vocabOf(L) };
  renderWordList(L);
  let t; $('#k-q').oninput = e => { clearTimeout(t); t = setTimeout(() => { kv.q = e.target.value; kv.page = 0; renderWordList(L); }, 200); };
  $('#k-c').onchange = e => { kv.c = e.target.value; kv.page = 0; renderWordList(L); };
  $('#k-f').onchange = e => { kv.f = e.target.value; kv.page = 0; renderWordList(L); };
  const back = kelimeBack(L);
  $('#k-new').onclick = () => { const ids = D.vocab.filter(v => !A.S.items[v.id] && !/^〜|〜$/.test(v.w)).slice(0, 10).map(v => v.id); if (!ids.length) return A.toast(T('Yeni kelime kalmadı', 'No new words left')); flash(L, ids, T('Yeni kelimeler', 'New words'), true); };
  $('#k-due').onclick = () => { const ids = A.dueIds().filter(id => ITEM[id].kind === 'word' && lvOf(id) === L); if (!ids.length) return A.toast(T('Şu an tekrar zamanı gelen kelime yok', 'Nothing due')); A.startSession(ids.slice(0, 40).map(id => wordQ(id, 'mix')), { title: T('Tekrar', 'Review'), back }); };
  $('#k-wrong').onclick = () => { const ids = D.vocab.filter(v => (A.S.items[v.id] || {}).e > 0).map(v => v.id); if (!ids.length) return A.toast(T('Henüz yanlış kaydın yok', 'No mistakes yet')); A.startSession(sample(ids, 20).map(id => wordQ(id, 'mix')), { title: T('Yanlışlar', 'Mistakes'), back }); };
  $('#k-favq').onclick = () => { const ids = D.vocab.filter(v => A.isFav(v.id)).map(v => v.id); if (!ids.length) return A.toast(T('Favori eklemek için listedeki ☆ işaretine dokun', 'Tap ☆ to add favorites')); flash(L, ids, T('Favoriler', 'Favorites'), false); };
  $('#k-cards').onclick = () => { const ids = wordList(L).slice(0, 50).map(v => v.id); if (!ids.length) return A.toast(T('Liste boş', 'List is empty')); flash(L, ids, T('Kartlar', 'Cards'), false); };
  const pools = () => {
    const ok = id => !/〜/.test(ITEM[id].w);
    return {
      studied: D.vocab.filter(v => A.S.items[v.id]).map(v => v.id).filter(ok),
      list: wordList(L).map(v => v.id).filter(ok),
      all: D.vocab.map(v => v.id).filter(ok)
    };
  };
  const fillSrc = () => {
    const sel = $('#kq-src'); if (!sel) return; const P = pools(), cur = sel.value;
    const opts = [['studied', T('Çalışmaya başladığım kelimeler', 'Words I have started')], ['list', T('Aşağıdaki listede görünenler (arama ve filtreye göre)', 'Words shown in the list below (search and filters)')], ['all', T(`Bütün ${L} kelimeleri`, `All ${L} words`)]];
    sel.innerHTML = opts.map(([k, t]) => `<option value="${k}" ${P[k].length < 4 ? 'disabled' : ''}>${t} — ${P[k].length}</option>`).join('');
    const pick = [cur, P.studied.length >= 4 ? 'studied' : 'all'].find(k => k && P[k] && P[k].length >= 4) || 'all';
    sel.value = pick;
  };
  fillSrc();
  ['#k-q', '#k-c', '#k-f'].forEach(q => { const el = $(q); if (el) el.addEventListener(q === '#k-q' ? 'input' : 'change', () => setTimeout(fillSrc, 260)); });
  $$('.kq-m input').forEach(r => r.addEventListener('change', () => { const l = r.closest('label'), d = $('#kq-desc'); if (d && l) d.textContent = l.dataset.desc + (l.dataset.ex ? ' · ' + l.dataset.ex : ''); }));
  const go = $('#kq-go'); if (go) go.onclick = () => {
    const m = ($('input[name=kqm]:checked') || {}).value || 'mix', src = $('#kq-src').value, pool = pools()[src] || [];
    if (pool.length < 4) return A.toast(T('Bu seçimde yeterli kelime yok', 'Not enough words for this choice'));
    const lab = $('input[name=kqm]:checked').closest('label').querySelector('b').textContent;
    A.startSession(sample(pool, Math.min(15, pool.length)).map(id => wordQ(id, m)), { title: T('Kendini dene', 'Test yourself') + ' · ' + lab, back });
  };
};

// kelimedeki kanjiler: kısa anlamlarıyla (kelimeyi tek başına öğretirken yardımcı)
const kanjiChipsW = w => { const ks = [...new Set([...String(w || '')].filter(c => /[一-鿿]/.test(c)))].map(c => ITEM['kj:' + c]).filter(Boolean); return ks.length ? `<div class="wc-kc">${ks.map(k => `<span><b class="jp" lang="ja">${esc(k.ch)}</b> ${esc(String(k.tr || '').split(/[;,]/)[0])}</span>`).join('')}</div>` : ''; };
// N5 kelime sekmesi de N4–N1 ile aynı düzeni kullanır
if (V.kelime) { V.kelime = { html: () => views.kelime('N5'), bind: () => views.kelimeBind('N5') }; }

/* ---------- kartlar: çevir, kendini değerlendir → SRS ---------- */
function flash(L, ids, title, thenQuiz) {
  let i = 0; const res = [];
  const back = kelimeBack(L);
  const show = () => {
    if (i >= ids.length) {
      const ok = res.filter(Boolean).length;
      $('#view').innerHTML = `<div class="sess"><h2 class="c">${title}: ${ok}/${ids.length} ${T('biliyorum', 'known')}</h2>
      <p class="lead c">${thenQuiz ? T('Şimdi aynı kelimelerle kısa bir sınav yap; öğrenme kalıcılaşsın.', 'Now a short quiz on the same words.') : ''}</p>
      <div class="row c">${thenQuiz ? `<button class="btn pri" id="f-quiz">${T('Sınava geç', 'Start quiz')}</button>` : ''}<a class="btn" href="${back}">${T('Listeye dön', 'Back to list')}</a></div></div>`;
      const q = $('#f-quiz'); if (q) q.onclick = () => A.startSession(shuffle(ids.slice()).map(id => wordQ(id, sample(['jp2tr', 'tr2jp', 'listen'], 1)[0])), { title, back });
      return;
    }
    const v = ITEM[ids[i]];
    $('#view').innerHTML = `<div class="sess"><div class="shead"><a class="btn sm" href="${back}" aria-label="${T('Bitir', 'Close')}">✕</a><div class="bar"><i style="width:${i / ids.length * 100}%;background:var(--indigo)"></i></div><span class="muted">${i + 1}/${ids.length}</span></div>
     <div class="flash" id="f-card" tabindex="0" role="button" aria-label="${T('Kartı çevir', 'Flip card')}"><div class="front"><div class="jp big ${v.w.length > 5 ? 'lng' : ''}">${esc(v.w)}</div><p class="muted sm">${T('Anlamını hatırla, sonra çevir', 'Recall, then flip')}</p></div>
      <div class="back" hidden>${v.r !== v.w ? `<div class="fc-r jp" lang="ja">${esc(v.r.replace(/〜/g, '～'))}</div>` : ''}<div class="fc-m">${esc(v.tr)}${v.trMissing ? ' <span class="pill">EN</span>' : ''}</div>${v.c ? `<div><span class="pill">${esc(catName(v.c))}</span></div>` : ''}${kanjiChipsW(v.w)}${v.ex ? `<button type="button" class="btn sm" id="f-ex">${T('Örnek cümleyi göster', 'Show an example sentence')}</button><div class="exs jp" id="f-exb" hidden>${A.fmt(v.ex)}<br><span class="muted sm">${esc(exTr(v) || v.et || '')}</span> ${A.sayBtn(v.ex)}</div>` : ''}</div></div>
     <div class="row c"><button class="btn" id="f-say">🔊</button><button class="btn" id="f-flip">${T('Çevir', 'Flip')}</button></div>
     <div class="row c" id="f-grade" hidden><button class="btn" id="f-no">✕ ${T('Bilmiyordum', 'Didn\'t know')}</button><button class="btn pri" id="f-yes">✓ ${T('Biliyordum', 'Knew it')}</button></div>
     <p class="kbd">${T('Boşluk: çevir · 1: bilmiyordum · 2: biliyordum', 'Space: flip · 1: no · 2: yes')}</p></div>`;
    const flip = () => { $('#f-card .back').hidden = false; $('#f-grade').hidden = false; A.speak(v.r); };
    $('#f-card').onclick = e => { if (e.target.closest('#f-ex, #f-exb')) return; flip(); }; $('#f-flip').onclick = flip; $('#f-say').onclick = () => A.speak(v.r);
    const fx = $('#f-ex'); if (fx) fx.onclick = e => { e.stopPropagation(); $('#f-exb').hidden = false; fx.remove(); A.bindSay($('#f-exb')); };
    const g = ok => { A.grade(v.id, ok); if (A.sfx) A.sfx(ok ? 'ok' : 'bad'); res.push(ok); i++; show(); };
    $('#f-no').onclick = () => g(false); $('#f-yes').onclick = () => g(true);
  };
  const key = e => { if (!$('#f-card')) { document.removeEventListener('keydown', key); return; } if (e.key === ' ') { e.preventDefault(); $('#f-card').click(); } if (!$('#f-grade').hidden) { if (e.key === '1') $('#f-no').click(); if (e.key === '2') $('#f-yes').click(); } };
  document.addEventListener('keydown', key);
  show();
}
A.flashcards = flash;

/* ================= KANJİ ================= */
// N5 ve N4–N1 aynı kanji görünümünü kullanır (veri kaynağı farklı). N5'te karta dokununca N5 kanji kartı (mnemonik, ders) açılır.
const kanjiOf = L => L === 'N5' ? JD.kanji : JD.lv[L].kanji;
const kanjiBack = L => L === 'N5' ? '#kanji' : '#lv-' + lo(L) + '-kanji';
const kanjiHref = (L, ch) => L === 'N5' ? `#n5-kanji-${encodeURIComponent(ch)}` : `#lv-${lo(L)}-kanji-${encodeURIComponent(ch)}`;
A.kanjiHref = kanjiHref;
views.kanji = L => {
  const KS = kanjiOf(L), n5 = L === 'N5';
  return `${levelChips('kanji', L)}${head(L, 'Kanji', 'kanji')}<h2>${L} kanji <span class="muted sm">(${KS.length})</span></h2>${trNote(L)}
  ${A.kanjiGuideCards ? A.kanjiGuideCards() : ''}
  ${A.kanjiManage(KS.map(k => 'kj:' + k.k).filter(id => ITEM[id]), L)}
  <div class="row"><button class="btn pri sm" id="kj-q1">${T('Anlam sınavı', 'Meaning quiz')}</button><button class="btn sm" id="kj-q2">${T('Okunuş sınavı', 'Reading quiz')}</button><button class="btn sm" id="kj-w">✍ ${T('Rastgele yazma', 'Random writing')}</button></div>
  <div class="kgrid">${KS.map(k => { const id = 'kj:' + k.k, b = A.box(id); return `<a class="kcell ${A.isLearned(id) ? 'learned' : b ? 'started' : ''}" href="${kanjiHref(L, k.k)}" title="${esc(k.tr || k.en)}"><span class="jp">${esc(k.k)}</span><small>${esc((k.tr || k.en || '').split(n5 ? /[;,]/ : ',')[0])}</small>${A.masteryBadge(id)}</a>`; }).join('')}</div>`;
};
views.kanjiBind = L => {
  const KS = kanjiOf(L), back = kanjiBack(L);
  const allIds = KS.map(k => 'kj:' + k.k).filter(id => ITEM[id]);
  A.bindKanjiManage(allIds, back);
  const pool = () => { const st = allIds.filter(id => A.S.items[id] && !A.isLearned(id)); return st.length >= 10 ? st : A.mixPool(allIds, 40); };
  $('#kj-q1').onclick = () => A.startSession(sample(pool(), 15).map(id => A.qKanji(id, 'mean')), { title: T('Kanji anlamı', 'Kanji meaning'), back });
  $('#kj-q2').onclick = () => { const ids = pool().filter(id => (ITEM[id].ws || []).some(w => ITEM[w] && /[一-鿿]/.test(ITEM[w].w))); A.startSession(sample(ids, 15).map(id => A.qKanji(id, 'read')), { title: T('Kanji okunuşu', 'Kanji reading'), back }); };
  $('#kj-w').onclick = () => { location.hash = `#write-${encodeURIComponent(sample(KS, 1)[0].k)}-${lo(L)}`; };
  if (L === 'N5') {
    const due = $('#kj-due'); if (due) due.onclick = () => { const ids = A.dueIds().filter(id => id.startsWith('kj:')); if (!ids.length) return A.toast(T('Günü gelen kanji yok', 'No kanji due')); A.startSession(ids.slice(0, 25).map(id => A.qKanji(id)), { title: T('Kanji tekrarı', 'Kanji review'), back }); };
  }
};
V.kanji = { html: () => views.kanji('N5'), bind: () => views.kanjiBind('N5') };
const kanjiDetailN5 = { html: ch => views.kanjiDetail('N5', ch), bind: ch => views.kanjiDetailBind('N5', ch) };
views.kanjiDetail = (L, ch) => {
  const k = kanjiOf(L).find(x => x.k === ch);
  if (!k) {
    // kanji başka bir seviyede olabilir: oraya yönlendir
    const n5 = (JD.kanji || []).some(x => x.k === ch);
    const other = n5 ? 'N5' : Object.keys(JD.lvIndex || {}).find(l => (JD.lvIndex[l].kanji || '').includes(ch));
    const link = !other ? '' : `<a class="btn pri" href="${kanjiHref(other, ch)}">${T(`${other} seviyesinde aç`, `Open in ${other}`)}</a>`;
    return `${head(L, ch, 'kanji')}<p>${other ? T(`${ch} kanjisi ${L} listesinde değil, ${other} seviyesinde.`, `${ch} is not in the ${L} list; it is ${other}.`) : T('Bu kanji uygulamanın N5–N1 listelerinde yok.', 'This kanji is not in the N5–N1 lists.')}</p>${link}`;
  }
  const kx = (JD.kx || {})[ch] || {}, ws = (k.ws || []).map(id => ITEM[id]).filter(Boolean);
  const where = c => { for (const l of ['N5', ...LVS]) { if (l === 'N5') { if (A.N5.kanji[c]) return 'N5'; } else if (JD.lv[l] && JD.lv[l].kanji && JD.lv[l].kanji.some(x => x.k === c)) return l; } return null; };
  return `${head(L, ch, 'kanji')}
  <div class="kdetail"><div class="kleft"><div id="kd-svg">${A.strokeSvg(ch)}</div><div class="row c"><button class="btn sm" id="kd-replay">${T('Çizgi sırasını oynat', 'Replay strokes')}</button><a class="btn sm ind" href="#write-${encodeURIComponent(ch)}-${lo(L)}">✍ ${T('Yaz', 'Write')}</a></div></div>
   <div class="kright"><div class="jp" style="font-size:64px;line-height:1">${esc(ch)}</div>
    <p><b>${esc(k.tr || k.en)}</b>${k.trTR !== undefined ? '' : k.trMissing ? ' <span class="pill">EN</span>' : `<br><span class="muted sm">EN: ${esc(k.en)}</span>`}</p>
    <table class="ktab"><tr><th>${T('On okunuş', 'On')}</th><td class="jp">${esc((k.on || []).join('・') || '—')}</td></tr><tr><th>${T('Kun okunuş', 'Kun')}</th><td class="jp">${esc((k.kun || []).join('・') || '—')}</td></tr>
    <tr><th>${T('Çizgi', 'Strokes')}</th><td>${k.st}</td></tr><tr><th>${T('Bileşen/radikal', 'Radical')}</th><td class="jp">${esc(kx.rad || k.rad || '—')}</td></tr><tr><th>${T('Sıklık', 'Frequency')}</th><td>${k.freq && k.freq < 9999 ? '#' + k.freq : '—'}</td></tr>${k.l ? `<tr><th>${T('Ders', 'Lesson')}</th><td><a href="#lesson-${k.l.replace('.', '-')}">${esc(k.l)}</a>${k.lv === 'ek' ? ` <span class="muted sm">${T('(N5 kelimelerinde geçen ek kanji)', '(extra kanji used in N5 words)')}</span>` : ''}</td></tr>` : ''}</table>
    ${k.mn ? `<p class="sm mn">🧠 ${esc(k.mn)}</p>` : ''}
    <p class="muted sm">${T('Kun okunuşta nokta, kanjiden sonra gelen hiraganayı (okurigana) ayırır: あ.う → 会う.', 'A dot in kun readings marks okurigana: あ.う → 会う.')} <a href="#kanji-readings">${T('On/kun ne zaman okunur?', 'When on/kun?')}</a></p>
    <div class="sm">${T('Ustalık', 'Mastery')}: %${A.mastery('kj:' + ch)}</div>${A.masteryBar('kj:' + ch)}${A.isLearned('kj:' + ch) ? `<button class="btn sm" id="kd-unl">${T('Öğrenildi işaretini kaldır', 'Unmark learned')}</button>` : ''}</div></div>
  <div id="kan-here"></div>
  <h3>${T('Örnek kelimeler', 'Example words')}</h3>${ws.length ? `<ul class="wlist">${ws.map(v => `<li><span class="jp w">${A.fmt(wordRuby(v))}</span> <span class="muted">${esc(v.r)}</span> — ${esc(v.tr)} ${A.sayBtn(v.r.replace(/〜/g, ''))}${L === 'N5' && v.ex ? `<div class="jp sm">${A.fmt(v.ex)}</div><div class="muted sm">${esc(v.et || '')}</div>` : ''}</li>`).join('')}</ul>` : `<p class="muted">${T('Bu seviyenin kelime listesinde örnek yok.', 'No example word in this level list.')}</p>`}
  <h3>${T('Benzer bileşenli kanji', 'Kanji with shared components')}</h3><div class="row">${(kx.sim || []).map(c => { const l = where(c); return l ? `<a class="btn sm jp" href="${kanjiHref(l, c)}">${esc(c)} <small>${l}</small></a>` : `<span class="btn sm jp" aria-disabled="true">${esc(c)} <small>${l || ''}</small></span>`; }).join('') || '—'}</div>
  <p class="muted sm">${T('Benzerlik KanjiVG bileşen bilgisine göre hesaplanır; karıştırılmaya yatkın kanjileri birlikte çalış.', 'Similarity is computed from KanjiVG components.')}</p>`;
};
views.kanjiDetailBind = (L, ch) => {
  const rb = $('#kd-replay'); if (!rb) return;
  if (A.fillKanjiParts) A.fillKanjiParts($('#kan-here'), ch);
  const u = $('#kd-unl'); if (u) u.onclick = () => { A.unlearn(['kj:' + ch]); A.toast(T('İşaret kaldırıldı; bu kanji yeniden sorulacak', 'Unmarked')); A.route(); };
  rb.onclick = () => { const s = $('#kd-svg svg'); if (s) s.replaceWith(s.cloneNode(true)); };
};

/* ================= YAZMA ALIŞTIRMASI ================= */
V.yaz = {
  html(a) { return `<p class="crumb">${a.L || A.N5.kanji[a.ch] ? `<a href="${kanjiHref(a.L || 'N5', a.ch)}">← ${esc(a.ch)}</a>` : `<a href="#kana" data-act="back">← ${T('Geri', 'Back')}</a>`}</p><h2>✍ ${T('Yazma alıştırması', 'Writing practice')}: <span class="jp">${esc(a.ch)}</span></h2><div id="wpad"></div>`; },
  bind(a) { (a.L ? A.loadLevelStrokes(a.L) : A.loadStrokes()).then(() => A.writePad($('#wpad'), a.ch, a.L)); }
};

/* ================= DİNLEME ================= */
views.dinle = L => {
  const D = JD.lv[L], s = lvS(L);
  return `${levelChips('dinleme', L)}${head(L, T('Dinleme', 'Listening'), 'dinle')}<h2>${L} ${T('dinleme ve konuşma laboratuvarı', 'listening & speaking lab')}</h2>
  <p class="lead">${T('Her diyalogda: önce metni görmeden dinle, soruları cevapla, sonra metni ve çeviriyi aç, en son gölgeleme yap.', 'Listen without text, answer, reveal transcript, then shadow.')}</p>
  <div class="card fill lsdrill"><b>🎧 ${T('Cümle dinleme pratiği', 'Sentence listening practice')}</b><p class="muted sm">${T(`${L} kelimelerinin örnek cümlelerinden 10 soru: cümleyi metni görmeden dinle, anlamını seç. Cevaptan sonra cümle ve çevirisi görünür.`, `10 questions from ${L} example sentences: listen without the text and pick the meaning. The sentence and translation appear after you answer.`)}</p>
   <div class="row"><button class="btn pri" id="ls-drill">▶ ${T('Başla', 'Start')}</button><label class="sm"><input type="checkbox" id="ls-mine"> ${T('Yalnız çalıştığım kelimelerden', 'Only words I have studied')}</label></div></div>
  <div class="grid">${D.listen.map(d => `<a class="card lcard" href="#lv-${lo(L)}-listening-${d.id}"><b>${esc(d.title)}</b><p class="muted sm">${esc(d.sc || '')} · ${d.lines.length} ${T('replik', 'lines')}</p>${s.ls[d.id] ? `<span class="pill green">%${s.ls[d.id].p}</span>` : ''}</a>`).join('')}</div>`;
};
const voiceMap = d => { const sp = []; d.lines.forEach(l => { if (!sp.includes(l.who)) sp.push(l.who); }); return who => [2, 11, 8, 10][sp.indexOf(who) % 4]; };
views.dinleBind = L => {
  const b = $('#ls-drill'); if (!b) return;
  b.onclick = () => {
    const mine = $('#ls-mine') && $('#ls-mine').checked;
    const pool = JD.lv[L].vocab.map(v => JD.lv[L].byId[v.id] || ITEM[v.id]).filter(v => v && v.ex && v.et && plainLen(v.ex) >= 6 && plainLen(v.ex) <= 40 && (!mine || A.S.items[v.id]));
    if (pool.length < 8) return A.toast(T('Bu seçimde yeterli örnek cümle yok', 'Not enough example sentences for this choice'));
    const pick = sample(pool, 10), qs = pick.map(v => {
      const others = sample(pool.filter(o => o !== v && o.et !== v.et), 3).map(o => o.et);
      return { id: null, area: 'ls', glyph: '🔊', prompt: T('Duyduğun cümlenin anlamı ne?', 'What does the sentence you heard mean?'), opts: shuffle([v.et, ...others]), ans: v.et, say: v.ex, listen: true,
        after: `<div class="jp" lang="ja" style="font-size:20px">${A.fmt(v.ex)}</div><div class="muted">${esc(v.et)}</div><div class="sm muted">${T('Kelime', 'Word')}: <span class="jp" lang="ja">${esc(v.w)}</span> — ${esc(v.tr)}</div>` };
    });
    A.startSession(qs, { title: T(`${L} cümle dinleme`, `${L} sentence listening`), back: `#lv-${lo(L)}-listening` });
  };
};
const plainLen = s => A.plain(String(s)).replace(/\s/g, '').length;
views.dinleDetail = (L, id) => {
  const D = JD.lv[L], d = D.listen.find(x => x.id === id); if (!d) return `${head(L, '', 'dinle')}<p>—</p>`;
  const vf = voiceMap(d);
  return `${head(L, d.title, 'dinle')}<h2>${esc(d.title)}</h2><p class="muted">${T('Sahne', 'Scene')}: ${esc(d.sc || '')}</p>
  <div class="card fill"><div class="row"><button class="btn pri" id="d-play">▶ ${T('Diyaloğu dinle', 'Play dialogue')}</button><button class="btn" id="d-stop">⏹</button>
   <label class="sm">${T('Hız', 'Speed')} <select id="d-rate">${[0.6, 0.75, 0.9, 1, 1.15].map(r => `<option value="${r}" ${r === 1 ? 'selected' : ''}>${r}×</option>`).join('')}</select></label></div>
   <div class="row sm" style="margin-top:8px"><label><input type="checkbox" id="d-tx"> ${T('Metni göster', 'Show transcript')}</label><label><input type="checkbox" id="d-fu" checked> ${T('Furigana', 'Furigana')}</label><label><input type="checkbox" id="d-kana"> ${T('Tamamen hiragana', 'All kana')}</label><label><input type="checkbox" id="d-tr"> ${T('Türkçe çeviri', 'Translation')}</label></div></div>
  <ol class="dlg hide-tx hide-tr" id="d-lines">${d.lines.map((l, i) => `<li data-i="${i}"><b class="who">${esc(l.who)}</b><div class="tx"><div class="jp jk">${A.fmt(l.jp)}</div><div class="jp kana" hidden>${esc(A.reading(l.jp))}</div><div class="trl muted sm">${esc(l.tr)}</div></div><button class="btn sm" data-line="${i}" aria-label="${T('Bu satırı dinle', 'Play line')}">🔊</button></li>`).join('')}</ol>
  <h3>${T('Sorular', 'Questions')}</h3><p class="sm muted">${T('Metni açmadan cevaplamaya çalış.', 'Try before opening the transcript.')}</p><button class="btn ind" id="d-quiz">${T('Soruları başlat', 'Start questions')} (${(d.quiz || []).length})</button>
  ${(d.vocab || []).length ? `<h3>${T('Kelimeler', 'Vocabulary')}</h3><ul class="wlist">${d.vocab.map(([w, t]) => `<li><span class="jp">${A.fmt(w)}</span> — ${esc(t)} ${A.sayBtn(w)}</li>`).join('')}</ul>` : ''}
  ${d.note ? `<h3>${T('Not', 'Note')}</h3><p>${A.fmt(d.note)}</p>` : ''}
  <h3>${T('Gölgeleme', 'Shadowing')}</h3><p class="sm muted">${T('Her repliği modelden dinle, aynı hız ve tonla tekrarla, istersen kaydedip karşılaştır. Puan verilmez.', 'Listen, repeat, record and compare. No score.')}</p>
  ${d.lines.map((l, i) => shadowRow(l.jp, 'dl' + i, vf(l.who))).join('')}`;
};
views.dinleDetailBind = (L, id) => {
  const D = JD.lv[L], d = D.listen.find(x => x.id === id); if (!d) return;
  const vf = voiceMap(d), box = $('#d-lines');
  const rate = () => +$('#d-rate').value;
  let run = 0;
  const mark = i => $$('#d-lines li').forEach(li => li.classList.toggle('now', +li.dataset.i === i));
  $('#d-play').onclick = async () => { const my = ++run; for (let i = 0; i < d.lines.length; i++) { if (my !== run) return; mark(i); const ok = await A.speak(d.lines[i].jp, { voice: vf(d.lines[i].who), rate: rate() }); if (!ok || my !== run) return; await new Promise(r => setTimeout(r, 350)); } mark(-1); };
  $('#d-stop').onclick = () => { run++; A.stopSpeak(); mark(-1); };
  $$('[data-line]').forEach(b => b.onclick = () => { run++; const l = d.lines[+b.dataset.line]; mark(+b.dataset.line); A.speak(l.jp, { voice: vf(l.who), rate: rate() }); });
  $('#d-tx').onchange = e => box.classList.toggle('hide-tx', !e.target.checked);
  $('#d-tr').onchange = e => box.classList.toggle('hide-tr', !e.target.checked);
  $('#d-fu').onchange = e => box.classList.toggle('nofu', !e.target.checked);
  $('#d-kana').onchange = e => { $$('#d-lines .jk').forEach(x => x.hidden = e.target.checked); $$('#d-lines .kana').forEach(x => x.hidden = !e.target.checked); };
  bindShadow($('#view'));
  $('#d-quiz').onclick = () => A.startSession((d.quiz || []).map(q => Object.assign(A.qRaw(q, 'ls'), { say: d.say, sec: T('Dinleme', 'Listening') })), {
    title: d.title, back: `#lv-${lo(L)}-listening-${id}`, srs: false, doneLabel: T('Diyaloğa dön', 'Back'),
    onDone: r => { const s = lvS(L); if (!s.ls[id] || r.pct >= s.ls[id].p) s.ls[id] = { p: r.pct, d: today() }; A.save(); return { pass: r.pct >= 80 }; }
  });
};

/* ================= OKUMA ================= */
views.oku = L => {
  const D = JD.lv[L], s = lvS(L);
  return `${levelChips('okuma', L)}${head(L, T('Okuma', 'Reading'), 'oku')}
  <section class="hero"><div><div class="lvl-tag">JLPT ${L} · 読解</div><h2>${L} ${T('okuma', 'reading')}</h2><p class="lead">${T('Önce uzun okuma metnini oku, sonra kütüphanedeki kısa metinlerle türleri (e-posta, duyuru, haber, görüş…) tanı.', 'Start with the long passage, then practise genres (e-mail, notices, news, opinion…) in the library.')}</p></div></section>
  <h3>📖 ${T('Uzun okuma', 'Long reading')}</h3>
  <div class="grid">${D.read.map(r => `<a class="card rxc rdlong ${s.rd[r.id] ? 'done' : ''}" href="#lv-${lo(L)}-reading-${r.id}" style="--gc:#9b6ad6"><span class="rxc-top"><span class="rxicon" aria-hidden="true">📖</span><span class="rxgn">${T('Uzun metin', 'Long text')}</span>${s.rd[r.id] ? `<span class="rxscore ${s.rd[r.id].p >= 80 ? 'ok' : ''}">%${s.rd[r.id].p}</span>` : ''}</span><b>${esc(r.title)}</b><span class="rxprev jp" lang="ja">${esc(A.plain(r.text).slice(0, 60))}…</span><span class="muted sm">${A.plain(r.text).length} ${T('karakter', 'chars')} · ${(r.quiz || []).length} ${T('soru', 'questions')}</span></a>`).join('')}</div>`;
};
views.okuDetail = (L, id) => {
  const D = JD.lv[L], r = D.read.find(x => x.id === id); if (!r) return `${head(L, '', 'oku')}<p>—</p>`;
  return `${head(L, r.title, 'oku')}<h2>${esc(r.title)}</h2>
  <div class="rxbar">${A.sayBtn(r.text, T('Metni dinle', 'Listen'))}<label class="btn sm rxfu"><input type="checkbox" id="o-fu" checked> Furigana</label><label class="btn sm rxfu"><input type="checkbox" id="o-tr"> ${T('Türkçe çeviri', 'Translation')}</label></div>
  <article class="paper g-oyku" lang="ja" style="--gc:#9b6ad6" id="o-text"><div class="paper-h"><span aria-hidden="true">📖</span> 読み物</div><div class="passage jp">${A.fmt(r.text)}</div></article>
  <div class="card glbox" id="o-trbox" hidden><p>${esc(r.tr || '')}</p></div>
  <button class="btn pri" id="o-quiz">❓ ${T('Anlama soruları', 'Comprehension questions')} (${(r.quiz || []).length})</button>`;
};
views.okuDetailBind = (L, id) => {
  const r = JD.lv[L].read.find(x => x.id === id); if (!r) return;
  $('#o-fu').onchange = e => $('#o-text').classList.toggle('nofu', !e.target.checked);
  if (A.bindWordTips) A.bindWordTips($('#view'), []);
  $('#o-tr').onchange = e => { $('#o-trbox').hidden = !e.target.checked; };
  $('#o-quiz').onclick = () => A.startSession((r.quiz || []).map(q => Object.assign(A.qRaw(q, 'rd'), { passage: r.text, sec: T('Okuma', 'Reading') })), {
    title: r.title, back: `#lv-${lo(L)}-reading-${id}`, srs: false,
    onDone: x => { const s = lvS(L); if (!s.rd[id] || x.pct >= s.rd[id].p) s.rd[id] = { p: x.pct, d: today() }; A.save(); return { pass: x.pct >= 80 }; }
  });
};

/* ================= SEVİYE SINAVI ================= */
views.sinav = L => {
  const past = (lvS(L).mock || []).slice(-8).reverse();
  return `${head(L, T('Sınav', 'Exam'), 'sinav')}<h2>${L} ${T('deneme sınavı', 'practice exam')}</h2>
  <p class="note">${T('Bu, uygulamanın kendi içeriğinden rastgele kurulan bir deneme sınavıdır. Resmî JLPT değildir; puanı resmî JLPT ölçeğine çevrilemez.', 'This is an unofficial practice exam built from this app\'s content; not an official JLPT score.')}</p>
  <div class="card fill"><div class="row"><label>${T('Soru sayısı', 'Questions')} <select id="x-n"><option>20</option><option selected>40</option><option>60</option></select></label>
   <label><input type="checkbox" id="x-t" checked> ${T('Süreli (soru başına 45 sn)', 'Timed (45 s per question)')}</label></div>
   <p class="sm muted">${T('Bölümler: kelime (文字・語彙), kanji, gramer (文法), okuma (読解), dinleme (聴解). Sonunda bölüm bölüm sonuç ve yanlışların açıklamaları gösterilir.', 'Sections: vocabulary, kanji, grammar, reading, listening. Results with explanations at the end.')}</p>
   <button class="btn pri" id="x-go">${T('Sınavı başlat', 'Start exam')}</button></div>
  ${past.length ? `<h3>${T('Geçmiş sonuçlar', 'Past results')}</h3><table class="atable"><thead><tr><th>${T('Tarih', 'Date')}</th><th class="num">${T('Soru', 'Qs')}</th><th class="num">%</th><th>${T('Süre', 'Time')}</th></tr></thead><tbody>${past.map(m => `<tr class="${m.pct < 60 ? 'weak' : ''}"><td>${esc(m.d)}</td><td class="num">${m.n}</td><td class="num">${m.pct}</td><td>${m.timed ? T('süreli', 'timed') : T('süresiz', 'untimed')}</td></tr>`).join('')}</tbody></table>` : ''}${otherLvNote()}${A.generalTests()}`;
};
function buildExam(L, n) {
  const D = JD.lv[L], qs = [];
  const cnt = { goi: Math.round(n * 0.25), k: Math.round(n * 0.15), bunpo: Math.round(n * 0.25), dokkai: Math.round(n * 0.15) }; cnt.chokai = n - cnt.goi - cnt.k - cnt.bunpo - cnt.dokkai;
  const words = D.vocab.filter(v => !/〜/.test(v.w)).map(v => v.id);
  sample(words, cnt.goi).forEach((id, i) => qs.push(Object.assign(A.qWord(id, ['jp2tr', 'tr2jp', 'read'][i % 3] === 'read' && !/[一-鿿]/.test(ITEM[id].w) ? 'jp2tr' : ['jp2tr', 'tr2jp', 'read'][i % 3]), { area: 'goi', sec: '文字・語彙' })));
  const kj = D.kanji.map(k => 'kj:' + k.k).filter(id => ITEM[id]);
  sample(kj, cnt.k).forEach((id, i) => qs.push(Object.assign(A.qKanji(id, i % 2 ? 'read' : 'mean'), { area: 'k', sec: 'Kanji' })));
  const gq = D.lesOrder.flatMap(id => D.les[id].quiz.map((q, k) => `q:${id}:${k}`));
  sample(gq, cnt.bunpo).forEach(id => qs.push(Object.assign(A.qGram(id), { area: 'bunpo', sec: '文法' })));
  const rq = shuffle(D.read.flatMap(r => (r.quiz || []).map(q => ({ r, q })))).slice(0, cnt.dokkai);
  rq.forEach(({ r, q }) => qs.push(Object.assign(A.qRaw(q, 'dokkai'), { passage: r.text, sec: '読解' })));
  let lq = shuffle(D.listen.flatMap(d => (d.quiz || []).map(q => ({ d, q })))).slice(0, cnt.chokai);
  lq.forEach(({ d, q }) => qs.push(Object.assign(A.qRaw(q, 'chokai'), { say: d.say, listen: true, glyph: '🔊', sec: '聴解', after: `<details><summary>${T('Metni göster', 'Show transcript')}</summary><div class="jp">${A.fmt(d.say).replace(/\n/g, '<br>')}</div></details>` })));
  const missing = n - qs.length;
  if (missing > 0) sample(words.filter(id => !qs.some(q => q.id === id)), missing).forEach(id => qs.push(Object.assign(A.qWord(id, 'listen'), { area: 'chokai', sec: '聴解' })));
  const order = ['goi', 'k', 'bunpo', 'dokkai', 'chokai'];
  return qs.sort((a, b) => order.indexOf(a.area) - order.indexOf(b.area));
}
views.sinavBind = L => {
  $('#x-go').onclick = () => {
    const n = +$('#x-n').value, timed = $('#x-t').checked;
    A.startSession(buildExam(L, n), {
      title: `${L} ${T('deneme', 'exam')}`, mode: 'exam', srs: false, limit: timed ? n * 45 : 0, back: `#lv-${lo(L)}-exam`, doneLabel: T('Sınav sayfasına dön', 'Back'),
      onDone: r => {
        const s = lvS(L); const pct = r.timeUp ? Math.round(r.ok / r.total * 100) : r.pct;
        s.mock = s.mock || []; s.mock.push({ d: today(), n, pct, timed, areas: r.areas }); A.save();
        return { pass: pct >= 60, html: `<p class="lead c">${r.timeUp ? T(`Süre doldu: ${r.unanswered} soru cevapsız kaldı ve yanlış sayıldı. Toplam başarı %${pct}.`, `Time up: ${r.unanswered} unanswered. Score ${pct}%.`) : ''} ${pct >= 60 ? T('İyi sonuç. Zayıf bölümlere odaklan.', 'Good. Focus on weak sections.') : T('Zayıf bölümlerin derslerine dön ve tekrar dene.', 'Review weak sections and retry.')}</p><p class="muted sm c">${T('Resmî JLPT puanı değildir.', 'Not an official JLPT score.')}</p>` };
      }
    });
  };
};


/* ================= SINAVLAR: yalnız seçili seviye =================
   N5'te bu sayfa (haftalık sınavlar + N5 denemesi), N4–N1'de o seviyenin sınav sayfası gösterilir (TAB2SEC → 'sinav').
   Seviye tespiti ve kana tespiti her seviyede sayfanın sonunda "Genel testler" olarak durur. */
const otherLvNote = () => `<p class="muted sm">${T('Başka bir seviyenin sınavları için sağ üstteki seviye seçiciyi kullan.', 'For another level\'s exams, use the level picker at the top right.')}</p>`;
A.generalTests = () => `<h3>${T('Genel testler', 'General tests')}</h3><div class="grid2"><a class="card lcard" href="#placement"><b>${T('Seviye tespit sınavı', 'Placement test')}</b><span class="muted sm">${T('ひ → カ → N5 → … → N1: hangi seviyeden başlamalısın?', 'ひ → カ → N5 → … → N1: where should you start?')}</span></a><a class="card lcard" href="#kana-test"><b>${T('Kana tespiti', 'Kana check')}</b><span class="muted sm">${T('Bilmediğin hiragana ve katakanaları bulur.', 'Finds the hiragana and katakana you don\'t know.')}</span></a></div>`;
if (V.sinavlar) {
  const sh = V.sinavlar.html;
  V.sinavlar.html = function (a) {
    let h = sh.call(this, a);
    h = h.replace(/<h2>[^<]*<\/h2>/, `<h2>JLPT N5 ${T('sınavları', 'exams')}</h2>`);
    // genel testler (seviye/kana tespiti) sona, ortak kartla
    const cut = h.indexOf('<h3>Seviye tespit sınavı</h3>');
    if (cut > 0) h = h.slice(0, cut);
    return h + otherLvNote() + A.generalTests();
  };
}

/* ================= YÖNLENDİRME ================= */
const baseRoute = A.route;
A.activeLevel = () => A.S.settings.level || 'N5';
A.setLevel = function (L) {
  // levelAt: seviyenin en son ne zaman bilerek seçildiği. Bulut/yerel/sekme eşitlemesinde en yeni seçim kazanır (core.js keepLevel).
  A.S.settings.level = L; A.S.settings.levelAt = Date.now(); A.save(); syncLevelUi();
  A.toast(`${T('Aktif seviye', 'Active level')}: ${L}`);
};
// sekme → seviye görünümü eşlemesi (aktif seviye N5 değilse)
const TAB2SEC = { bugun: 'today', program: 'program', dersler: 'hub', kanji: 'kanji', kelime: 'kelime', okuma: 'oku', dinleme: 'dinle', sinavlar: 'sinav' };
// örnek cümle çevirisi: Türkçe arayüzde Türkçe (madde 7), yoksa Tatoeba İngilizcesi
const exTr = v => ((!A.S.settings.ui || A.S.settings.ui === 'tr') && v.etr) ? v.etr : (v.ee || '');
A.exTr = exTr;
A.lvViews = views;
function showLevel(L, sec, arg, tab) {
  A.stopSpeak();
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === tab));
  if (!loaded[L]) $('#view').innerHTML = `<p class="muted">${L} ${T('yükleniyor…', 'loading…')}</p>`;
  const want = location.hash;
  const needStrokes = sec === 'kanji' && arg;
  Promise.all([A.loadLevel(L), needStrokes ? A.loadLevelStrokes(L) : null]).then(() => {
    if (location.hash !== want || A.sess) return;
    const key = { today: 'today', hub: 'hub', program: arg ? 'programDay' : 'program', ders: 'ders', kelime: 'kelime', kanji: arg ? 'kanjiDetail' : 'kanji', dinle: arg ? 'dinleDetail' : 'dinle', oku: arg ? 'okuDetail' : 'oku', sinav: 'sinav' }[sec];
    try {
      $('#view').innerHTML = views[key](L, arg);
      A.bindSay($('#view'));
      views[key + 'Bind'] && views[key + 'Bind'](L, arg);
    } catch (err) { console.error(err); $('#view').innerHTML = `<p>${T('Bu sayfa gösterilirken bir hata oluştu.', 'Something went wrong on this page.')}</p><a class="btn" href="#lv-${lo(L)}">${L}</a>`; }
    window.scrollTo(0, 0);
    document.body.classList.toggle('nofuri', !A.S.settings.furigana);
  }).catch(err => { console.error(err); $('#view').innerHTML = `<p>${T('Seviye verisi yüklenemedi. İnternet bağlantını kontrol et; çevrimdışı kullanım için seviyeyi bir kez çevrimiçiyken aç.', 'Could not load level data. Check your connection.')}</p><button class="btn" data-act="reload">${T('Yeniden dene', 'Retry')}</button>`; });
}
A.route = function () {
  if (A.sess) return;
  syncLevelUi(); // buluttan/başka sekmeden gelen durumla üstteki seçici hep aynı kalsın
  const h = decodeURIComponent(A.rt((location.hash || '').slice(1)));
  let m = h.match(/^yaz-(.+?)(?:-(n[1-5]))?$/);
  if (m) { renderView(V.yaz, { ch: m[1], L: m[2] && m[2] !== 'n5' ? m[2].toUpperCase() : null }, 'kanji'); return; }
  m = h.match(/^lv-(n[1-4])(?:-(ders|kelime|kanji|dinle|oku|sinav|bugun|program)(?:-(.+))?)?$/);
  if (m) {
    const L = m[1].toUpperCase(), sec = m[2] === 'bugun' ? 'today' : (m[2] || 'hub');
    // 13 Ara: adres (#lv-n3-…) aktif seviyeyi artık DEĞİŞTİRMEZ. Önceden radikal/benzer kanji bağlantısı ya da
    // eski bir sekme başka seviyenin sayfasını açınca seçili seviye sessizce N3 vb. oluyordu. Seviye yalnız seçiciden değişir.
    const tab = { hub: 'dersler', ders: 'dersler', kelime: 'kelime', kanji: 'kanji', dinle: 'dinleme', oku: 'okuma', sinav: 'sinavlar', today: 'bugun', program: 'program' }[sec];
    return showLevel(L, sec, m[3], tab);
  }
  // #n5-kanji-<字>: N5 kanji ayrıntı sayfası (N4–N1 ile aynı görünüm)
  m = h.match(/^n5-kanji-(.+)$/);
  if (m) {
    const want = location.hash;
    A.loadStrokes().then(() => { if (location.hash !== want || A.sess) return; renderView(kanjiDetailN5, m[1], 'kanji'); document.body.classList.toggle('nofuri', !A.S.settings.furigana); });
    return;
  }
  // #n5-kanji gibi: aktif seviye ne olursa olsun N5 görünümünü aç
  m = h.match(/^n5-(\w+)$/);
  if (m && V[m[1]]) { renderView(V[m[1]], null, m[1]); document.body.classList.toggle('nofuri', !A.S.settings.furigana); return; }
  if (h === 'seviyeler') { location.replace('#today'); setTimeout(() => A.openLevelPicker && A.openLevelPicker(), 300); return; }
  const name = h || 'bugun', L = A.activeLevel();
  if (L !== 'N5' && TAB2SEC[name]) return showLevel(L, TAB2SEC[name], null, name);
  return baseRoute();
};
// seviye seçme çipleri (Kanji, Kelime, Okuma, Dinleme sekmelerinin üstünde)
function levelChips(tab, cur) {
  // Madde 36 (9 Ara): sayfa içi seviye çipleri kaldırıldı; seviye yalnız sağ üstteki seçiciden değişir.
  return '';
}
A.levelChips = levelChips;
['kanji', 'kelime', 'okuma', 'dinleme'].forEach(tab => { const v = V[tab]; if (!v) return; const h0 = v.html; v.html = function (a) { return levelChips(tab, 'N5') + h0.call(this, a); }; });
// üst çubukta seviye seçici
function syncLevelUi() {
  const sel = $('#lvsel'); if (sel) { [...sel.options].forEach(o => { o.disabled = !!(A.levelUnlocked && !A.levelUnlocked(o.value)); }); sel.value = A.activeLevel(); }
  if (A.syncLevelLabel) A.syncLevelLabel();
}
function mountLevelSelect() {
  const hd = document.querySelector('header'); if (!hd || $('#lvsel')) return;
  const w = document.createElement('label'); w.className = 'lvsel';
  w.innerHTML = `<span class="sr">${T('Aktif seviye', 'Active level')}</span><select id="lvsel" aria-label="${T('Aktif seviye', 'Active level')}">${['N5', ...LVS].map(L => `<option>${L}</option>`).join('')}</select>`;
  hd.appendChild(w);
  const sel = w.querySelector('select'); sel.value = A.activeLevel();
  // Seviye seçici: açıklamalı ve ilerlemeli açılır panel (Seviyeler sayfasının yerini alır); asıl seçim gizli <select> üzerinden yapılır.
  sel.classList.add('sr'); sel.tabIndex = -1;
  const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'lvpick-btn'; pb.id = 'lvpick-btn'; pb.setAttribute('aria-haspopup', 'dialog'); pb.setAttribute('aria-expanded', 'false');
  const label = () => { pb.innerHTML = `<b>${A.activeLevel()}</b><span aria-hidden="true">▾</span>`; pb.title = T('Seviye seç', 'Choose level'); pb.setAttribute('aria-label', T('Aktif seviye', 'Active level') + ': ' + A.activeLevel()); };
  label(); w.appendChild(pb);
  A.openLevelPicker = () => {
    let pnl = $('#lvpick'); if (pnl) { pnl.remove(); pb.setAttribute('aria-expanded', 'false'); return; }
    pnl = document.createElement('div'); pnl.id = 'lvpick'; pnl.setAttribute('role', 'dialog'); pnl.setAttribute('aria-label', T('JLPT seviyeleri', 'JLPT levels'));
    const prog = L => { try { if (L === 'N5') return A.n5Progress().pct; const p = JD.lv && JD.lv[L] && levelProgress(L); return p ? p.pct : null; } catch (e) { return null; } };
    pnl.innerHTML = `<div class="lvp-head"><b>${T('JLPT seviyeleri', 'JLPT levels')}</b><button type="button" class="lvp-x" aria-label="${T('Kapat', 'Close')}">✕</button></div>
     ${A.LEVELS.map(m => { const L = m.id, on = L === A.activeLevel(), p = prog(L), lk = A.levelLockInfo ? A.levelLockInfo(L) : null, ps = A.levelPassed && A.levelPassed(L); return lk ? `<button type="button" class="lvp-item locked" data-l="${L}" data-locked="1" aria-disabled="true">
       <span class="lvp-id">${L}</span><span class="lvp-body"><span class="lvp-top"><b>${esc(m.desc)}</b><span class="pill">🔒 ${T('kilitli', 'locked')}</span></span>
       <span class="muted sm">${esc(lk.why)}</span></span></button>` : `<button type="button" class="lvp-item ${on ? 'on' : ''} ${ps ? 'passed' : ''}" data-l="${L}" aria-pressed="${on}">
       <span class="lvp-id">${L}</span><span class="lvp-body"><span class="lvp-top"><b>${esc(m.desc)}</b>${on ? `<span class="pill green">${T('aktif', 'active')}</span>` : ps ? `<span class="pill">✓ ${T('yeterlilik', 'proficient')}</span>` : ''}</span>
       <span class="muted sm">Kanji ${m.kanji} · ${T('kelime', 'words')} ${m.vocab}${p !== null ? ` · ${T('ilerleme', 'progress')} %${p}` : ''}</span>${p !== null ? bar(p) : ''}</span></button>`; }).join('')}
     <p class="muted sm lvp-note">${T('Bir seviye, öncekinin yeterliliğini kazanınca (ya da seviye tespit sınavıyla) açılır. Seviye seçmek seviyeni yükseltmez; yalnız açık seviyeler arasında geçiş yapar. Bu uygulama resmî JLPT materyali değildir.', 'A level opens when you earn proficiency in the previous one (or via the placement test). Choosing a level does not raise it. This is not official JLPT material.')} <a href="#readiness">${T('Yeterlilik', 'Proficiency')}</a></p>`;
    document.body.appendChild(pnl); pb.setAttribute('aria-expanded', 'true');
    const close = () => { pnl.remove(); pb.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', outside, true); document.removeEventListener('keydown', esc_); };
    const outside = e => { if (!pnl.contains(e.target) && e.target !== pb && !pb.contains(e.target)) close(); };
    const esc_ = e => { if (e.key === 'Escape') { close(); pb.focus(); } };
    setTimeout(() => document.addEventListener('click', outside, true), 0); document.addEventListener('keydown', esc_);
    pnl.querySelector('.lvp-x').onclick = close;
    pnl.querySelectorAll('.lvp-item').forEach(b => b.onclick = () => { close(); if (b.dataset.locked) { location.hash = '#lv-' + b.dataset.l.toLowerCase(); return; } if (b.dataset.l !== A.activeLevel()) { sel.value = b.dataset.l; sel.onchange(); } });
    const f = pnl.querySelector('.lvp-item.on') || pnl.querySelector('.lvp-item'); f && f.focus();
  };
  pb.onclick = () => A.openLevelPicker();
  window.addEventListener('hashchange', () => { const p = $('#lvpick'); if (p && location.hash !== '#today') { p.remove(); pb.setAttribute('aria-expanded', 'false'); } });
  A.syncLevelLabel = label;
  sel.onchange = () => {
    const v = sel.value, h = decodeURIComponent(A.rt((location.hash || '').slice(1)));
    let m = h.match(/^lv-n[1-4](?:-(ders|kelime|kanji|dinle|oku|sinav|bugun|program))?(?:-|$)/), sec = null;
    if (m) sec = m[1] || 'hub';
    else if ((m = h.match(/^n5-(\w+)$/))) sec = { kanji: 'kanji', kelime: 'kelime', okuma: 'oku', dinleme: 'dinle' }[m[1]] || null;
    if (A.setLevel(v) === false) { sel.value = A.activeLevel(); return; } if (A.sess) A.sess = null;
    if (sec) {
      const tabOf = { kelime: 'kelime', kanji: 'kanji', dinle: 'dinleme', oku: 'okuma', ders: 'dersler', sinav: 'sinavlar', bugun: 'bugun', hub: 'dersler', program: 'program' };
      const nh = A.enHash(v === 'N5' ? tabOf[sec] : `lv-${v.toLowerCase()}${sec === 'hub' ? '' : '-' + sec}`);
      if (location.hash.slice(1) !== nh) { location.hash = nh; return; }
    }
    A.route();
  };
  // hızlı furigana aç/kapa (Ayarlar'daki ayarla aynı)
  const fb = document.createElement('button'); fb.className = 'btn sm furibtn'; fb.type = 'button';
  const upd = () => { const on = A.S.settings.furigana !== false; fb.innerHTML = `<ruby>字<rt>じ</rt></ruby> ${on ? T('açık', 'on') : T('kapalı', 'off')}`; fb.setAttribute('aria-pressed', String(on)); fb.title = T('Kanji okunuşlarını (furigana) göster/gizle', 'Toggle furigana'); };
  fb.onclick = () => { A.S.settings.furigana = A.S.settings.furigana === false; A.save(); document.body.classList.toggle('nofuri', !A.S.settings.furigana); upd(); const f = $('#furi'); if (f) f.checked = A.S.settings.furigana; };
  upd(); hd.appendChild(fb);
}
function renderView(v, arg, tab) {
  A.stopSpeak();
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === tab));
  $('#view').innerHTML = v.html(arg); A.bindSay($('#view')); v.bind && v.bind(arg); window.scrollTo(0, 0);
}

/* ================= İLERLEME: XP, rozetler ================= */
A.xp = function () {
  const S = A.S; let xp = 0;
  for (const L of Object.values(S.log || {})) xp += (L.c || 0) * 2 + ((L.r || 0) - (L.c || 0)) + Math.floor((L.s || 0) / 60);
  for (const k of Object.keys(S.lv || {})) { const s = S.lv[k]; xp += Object.values(s.les || {}).filter(x => (x && x.p >= 80) || x === true || (x && x.done)).length * 20 + (s.mock || []).length * 30 + Object.keys(s.ls || {}).length * 10 + Object.keys(s.rd || {}).length * 10; }
  xp += (S.wr || 0) * 3;
  const lvl = Math.floor(Math.sqrt(xp / 60)) + 1, cur = 60 * (lvl - 1) ** 2, nxt = 60 * lvl ** 2;
  return { xp, lvl, cur, nxt };
};
A.badges = function () {
  const S = A.S, st = A.streak(), learned = Object.values(S.items || {}).filter(i => i.b >= 2).length;
  const lesAll = Object.values(S.lv || {}).reduce((a, s) => a + Object.keys(s.les || {}).length, 0);
  const mocks = Object.values(S.lv || {}).flatMap(s => s.mock || []);
  return [
    ['🌱', T('İlk adım', 'First step'), T('İlk cevabını ver', 'Answer once'), Object.keys(S.items || {}).length > 0],
    ['📘', T('İlk ders', 'First lesson'), T('Bir dersi tamamla', 'Finish a lesson'), lesAll > 0],
    ['🔥', T('7 gün seri', '7-day streak'), T('7 gün üst üste çalış', 'Study 7 days in a row'), st >= 7],
    ['🏯', T('30 gün seri', '30-day streak'), T('30 gün üst üste çalış', '30 days in a row'), st >= 30],
    ['🧠', T('100 öğe', '100 items'), T('100 öğeyi kalıcılaştır (kutu 2+)', '100 items at box 2+'), learned >= 100],
    ['📚', T('500 öğe', '500 items'), T('500 öğeyi kalıcılaştır', '500 items at box 2+'), learned >= 500],
    ['✍️', T('Kaligraf', 'Calligrapher'), T('10 kanjiyi hatasız yaz', 'Write 10 kanji flawlessly'), (S.wr || 0) >= 10],
    ['📝', T('Sınava giren', 'Test taker'), T('Bir deneme sınavı bitir', 'Finish a practice exam'), mocks.length > 0 || (S.tests || []).length > 0],
    ['🎯', T('Keskin nişancı', 'Sharpshooter'), T('Bir seviye sınavında %80+', '80%+ on a level exam'), mocks.some(m => m.pct >= 80)]
  ];
};
// İlerleme sayfası eklemeleri js/motivation.js içinde

/* ================= AYARLAR: tema ve arayüz dili ================= */
A.applyTheme = () => applyTheme();
function applyTheme() { const t = A.S.settings.theme || 'auto'; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  // Durum çubuğu rengi (theme-color) seçili temaya uysun: açık #ffffff, koyu #0e1320; 'auto' sistem temasını izler.
  document.querySelectorAll('meta[name=theme-color]').forEach(m => { const light = (m.dataset.media ??= m.getAttribute('media') || '').includes('light'); if (t === 'auto') m.setAttribute('media', m.dataset.media); else { m.removeAttribute('media'); m.setAttribute('content', t === 'dark' ? '#0e1320' : '#ffffff'); } if (t === 'auto') m.setAttribute('content', light ? '#ffffff' : '#0e1320'); }); }
A.applyTheme = applyTheme;
const NAV_EN = { rehber: 'Guide', bugun: 'Today', yol: 'Journey', program: 'Plan', dersler: 'Lessons', kana: 'Kana', kanji: 'Kanji', kelime: 'Words', okuma: 'Reading', dinleme: 'Listening', sinavlar: 'Exams', ilerleme: 'Progress', seviyeler: 'Levels', ayarlar: 'Settings' };
const navTr = {};
function applyUi() {
  const P = (window.JD && JD.i18n) || {}, u = A.S.settings.ui || 'tr', pk = P[u] || P.en || {};
  $$('#nav a').forEach(a => { if (!navTr[a.dataset.h]) navTr[a.dataset.h] = a.textContent; const lab = (pk.nav && pk.nav[a.dataset.h]) || (u === 'tr' ? navTr[a.dataset.h] : NAV_EN[a.dataset.h]) || a.textContent; a.innerHTML = `<span class="ni" aria-hidden="true"></span><span class="nl">${lab}</span>`; });
  document.documentElement.lang = { tr: 'tr', en: 'en', zh: 'zh-Hans', zht: 'zh-Hant', id: 'id', ko: 'ko', th: 'th', vi: 'vi', es: 'es', pt: 'pt-BR' }[u] || 'en';
  A.uiPack = pk;
}
A.applyUi = applyUi;
if (V.ayarlar) {
  const ah = V.ayarlar.html, ab = V.ayarlar.bind;
  V.ayarlar.html = function (a) {
    const t = A.S.settings.theme || 'auto', u = A.S.settings.ui || 'tr';
    return `<div class="card"><h3>${T('Görünüm ve dil', 'Appearance and language')}</h3>
     <div class="row"><label>${T('Tema', 'Theme')} <select id="st-theme"><option value="auto" ${t === 'auto' ? 'selected' : ''}>${T('Sistem', 'System')}</option><option value="light" ${t === 'light' ? 'selected' : ''}>${T('Açık', 'Light')}</option><option value="dark" ${t === 'dark' ? 'selected' : ''}>${T('Koyu', 'Dark')}</option></select></label>
     <label>${T('Arayüz dili', 'Interface language')} <select id="st-ui" data-noi18n>${Object.entries((window.JD && JD.i18n) || { tr: { name: 'Türkçe' }, en: { name: 'English' } }).filter(([k]) => k === 'tr' || k === 'en').map(([k, p]) => `<option value="${k}" ${u === k ? 'selected' : ''}>${p.name}</option>`).join('')}</select></label></div>
     <p class="muted sm">${T('Tema: "Sistem" cihazının açık/koyu ayarını izler. Arayüz dili değişince sayfa yeniden yüklenir; ilerlemen etkilenmez.', 'Theme: "System" follows your device. Changing the language reloads the page; your progress is kept.')}</p>
     <div class="row"><label>${T('Öğrenildi sayılması için gereken pekiştirme', 'Reinforcements needed to count as learned')} <select id="st-mg">${[5, 10, 20].map(n => `<option ${A.masteryGoal() === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
     <p class="muted sm">${T('Her doğru cevap 1 puan (aynı gün en fazla 2), yanlış cevap −2. Hedefe ulaşınca kanji/kelime %100 olur ve "öğrenildi" sayılır.', 'Each correct answer +1 (max 2/day), wrong −2.')}</p>
     <p class="muted sm">${T('Arayüz dili şimdilik Türkçe ya da İngilizce olabilir. İngilizce seçilince menü, düğmeler, ayarlar, oturum ve sonuç ekranları, kelime ve kanji anlamları İngilizceye geçer; ders anlatımları, ders ve gün başlıkları ile örnek cümle çevirileri şimdilik Türkçe kalır. Başka diller hazırlanıyor.', 'The interface can be Turkish or English for now. In English the menu, buttons, settings, session and result screens, and word and kanji meanings are in English; lesson explanations, lesson and day titles and example translations are still in Turkish. More languages are in preparation.')}</p></div>${ah.call(this, a)}`;
  };
  V.ayarlar.bind = function (a) {
    ab && ab.call(this, a);
    $('#st-theme').onchange = e => { A.S.settings.theme = e.target.value; A.save(); applyTheme(); };
    $('#st-mg').onchange = e => { A.S.settings.masteryGoal = +e.target.value; A.save(); A.toast(T('Kaydedildi', 'Saved')); };
    $('#st-ui').onchange = e => { A.S.settings.ui = e.target.value; try { localStorage.setItem('rg-ui', e.target.value); } catch (er) { } A.save(); location.reload(); };
  };
}

applyTheme(); applyUi(); autoload();
// aynı adrese tekrar tıklanınca da sayfayı yenile (ör. oturum/kart ekranından menüye dönüş)
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); if (A.sess) A.sess = null; A.route(); } });
mountLevelSelect();
// ilk yönlendirme en son yüklenen modülde (js/boot.js) yapılır
})();
