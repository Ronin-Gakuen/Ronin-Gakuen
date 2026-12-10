/* Ronin Gakuen — görünümler ve yönlendirme */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, shuffle, sample, today, addDays, dayDiff, ITEM, N5, KANA } = A;
const PLAN = A.PLAN;
const TL = (a, b) => (A.T ? A.T(a, b) : a);
A.pctTxt = n => (A.S && A.S.settings && A.S.settings.ui === 'en' ? n + '%' : '%' + n);
const V = A.V = {}; // görünümler: name → {html, bind} (hesap modülü buraya görünüm ekler)

/* ---------- gezinme ---------- */
const TABS = [['bugun', 'Bugün'], ['yol', 'Yolculuk'], ['program', 'Program'], ['dersler', 'Dersler'], ['kana', 'Kana'], ['kanji', 'Kanji'], ['kelime', 'Kelime'], ['okuma', 'Okuma'], ['dinleme', 'Dinleme'], ['sinavlar', 'Sınavlar'], ['ilerleme', 'İlerleme'], ['ayarlar', 'Ayarlar']];
$('#nav').innerHTML = TABS.map(([h, t]) => `<a href="#${h}" data-h="${h}">${t}</a>`).join('');
A.route = function () {
  if (A.sess) return;
  A.stopSpeak();
  const h = (location.hash || '#bugun').slice(1);
  let m, name = h, arg = null;
  if ((m = h.match(/^ders-(\d+)-(\d+)(?:-(\w+))?$/))) { name = 'ders'; arg = { id: m[1] + '.' + m[2], anchor: m[3] }; }
  else if ((m = h.match(/^okuma-(r\d+)$/))) { name = 'okumaders'; arg = m[1].toUpperCase(); }
  else if ((m = h.match(/^dinleme-(d\d+)$/))) { name = 'dinlemeders'; arg = m[1].toUpperCase(); }
  else if ((m = h.match(/^hafta-(\d+)$/))) { name = 'hafta'; arg = +m[1]; }
  if (!V[name]) name = 'bugun';
  const tab = { hesap: '', giris: '', ders: 'dersler', okumaders: 'okuma', dinlemeders: 'dinleme', hafta: 'sinavlar', deneme: 'sinavlar', tespit: 'kana', 'kana-tespit': 'kana', 'seviye-tespit': 'sinavlar', 'seviye-tespit-sonuc': 'sinavlar', 'kanji-okuma': 'kanji', radikal: 'kanji', rehber: '' }[name] || name;
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === tab));
  const v = V[name];
  $('#view').innerHTML = v.html(arg);
  A.bindSay($('#view')); A.bindStroke($('#view'));
  v.bind && v.bind(arg);
  if (!(arg && arg.anchor)) window.scrollTo(0, 0);
  document.body.classList.toggle('nofuri', !A.S.settings.furigana);
};
window.addEventListener('hashchange', () => { if (A.sess) A.sess = null; A.route(); });
const link = (href, label, cls) => `<a class="btn ${cls || ''}" href="${href}">${label}</a>`;
const pctBar = (p, color) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%;${color ? 'background:' + color : ''}"></i></div>`;
const fmtMin = s => { const m = Math.round((s || 0) / 60); return m < 60 ? m + ' dk' : Math.floor(m / 60) + ' sa ' + (m % 60) + ' dk'; };

/* ================= BUGÜN ================= */
V.bugun = {
  html() {
    const pr = A.n5Progress(), i = A.currentDay(), p = PLAN[i], lv = A.lv(), d = lv.days[i] || { b: {} };
    const L = A.dayLog(), goalMin = A.S.settings.minutes, studied = Math.round((L.s || 0) / 60);
    const blocks = A.dayBlocks(i), done = A.dayDone(i);
    const late = d.start && d.start < today() && !done ? dayDiff(d.start, today()) : 0;
    const voc = A.learned(N5.vocabIds), kan = A.learned(N5.kanjiIds);
    const g = A.areaRate('g'), rd = A.areaRate('rd'), ls = A.areaRate('ls');
    const week = [...Array(7)].map((_, k) => addDays(today(), k - 6)), wkSec = week.reduce((a, x) => a + ((A.S.log[x] || {}).s || 0), 0);
    return `<section class="hero">
     <div><div class="lvl-tag">JLPT N5 · aktif seviye</div><h2>Bugün: ${esc(A.dayTitle(p))}</h2>
     <p class="lead">Hafta ${p.w <= 12 ? p.w : '—'} · ${p.w <= 12 ? (p.d + 1) + '. gün (' + p.day + ' programı)' : 'Final'} · ${esc(p.focus)}</p></div>
     <div class="ring" style="--p:${pr.pct}"><b>%${pr.pct}</b><span>N5 tamamlandı</span></div></section>
    ${late ? `<div class="notice">⏳ Bu günün programı ${late} gün önce başladı ve henüz tamamlanmadı. Program, bitirmediğin yerden devam ediyor; yeni konuya geçmeden önce bunu tamamla.</div>` : ''}
    ${A.S.migratedFrom === 1 && !A.S.migNote ? `<div class="notice">✓ Önceki sürümdeki ilerlemen (kana kutuları, kelimeler, sınavlar, günlük kayıtlar) bu sürüme aktarıldı. <button class="btn sm" id="mig-ok">Tamam</button></div>` : ''}
    <h3>Günün programı · ${goalMin} dakika</h3>
    <ol class="blocks">${blocks.map((b, k) => { const ok = b.k === 'main' ? A.dayMainDone(i) : !!(d.b && d.b[b.k]); return `<li class="${ok ? 'done' : ''}">
      <span class="bmin">${b.min} dk</span><div class="btxt"><b>${esc(b.t)}</b><span class="muted">${esc(b.d)}</span></div>
      <span class="bact">${ok ? '<span class="chk">✓</span>' : ''}${b.href ? `<a class="btn ${ok ? '' : 'pri'} sm" href="${b.href}">${ok ? 'Aç' : 'Başla'}</a>` : `<button class="btn ${ok ? '' : 'pri'} sm" data-blk="${b.k}">${ok ? 'Tekrar' : 'Başla'}</button>`}</span></li>`; }).join('')}</ol>
    ${done ? `<div class="notice good">🎉 Bugünün programı tamamlandı. ${i < PLAN.length - 1 ? `Yarın: <b>${esc(A.dayTitle(PLAN[i + 1]))}</b>. <button class="btn sm ind" id="adv">Hemen sonraki güne geç</button>` : 'N5 programının sonuna geldin.'}</div>` : ''}
    <h3>Durum</h3>
    <div class="tiles">
     <div class="tile"><b>${N5.lessonOrder.filter(A.lessonPassed).length}<small>/36</small></b><span>tamamlanan ders</span></div>
     <div class="tile"><b>${voc}<small>/${N5.vocabIds.length}</small></b><span>öğrenilen kelime (kutu 3+)</span></div>
     <div class="tile"><b>${kan}<small>/${N5.kanjiIds.length}</small></b><span>öğrenilen kanji (kutu 3+)</span></div>
     <div class="tile"><b>${g.pct === null ? '—' : '%' + g.pct}</b><span>gramer başarısı${g.n ? ` (${g.n} soru)` : ''}</span></div>
     <div class="tile"><b>${rd.pct === null ? '—' : '%' + rd.pct}</b><span>okuma ve çeviri başarısı</span></div>
     <div class="tile"><b>${ls.pct === null ? '—' : '%' + ls.pct}</b><span>dinleme başarısı</span></div>
     <div class="tile"><b>${studied}<small> dk</small></b><span>bugün çalışılan (hedef ${goalMin})</span>${pctBar(studied / goalMin * 100)}</div>
     <div class="tile"><b>${fmtMin(wkSec)}</b><span>son 7 gün</span></div>
     <div class="tile"><b>${A.dueIds().length}</b><span>tekrar bekleyen öğe</span></div>
     <div class="tile"><b>${A.streak()}</b><span>gün üst üste</span></div>
    </div>
    <p class="muted sm">Tüm değerler senin cevaplarından ve çalışma süreden hesaplanır. Süre, sayfa açık ve sen etkinken sayılır.</p>`;
  },
  bind() {
    const i = A.currentDay();
    $$('[data-blk]').forEach(b => b.onclick = () => runBlock(i, b.dataset.blk));
    const adv = $('#adv'); if (adv) adv.onclick = () => { A.advanceDay(); A.route(); };
    const mo = $('#mig-ok'); if (mo) mo.onclick = () => { A.S.migNote = 1; A.save(); A.route(); };
  }
};
function runBlock(i, k) {
  const f = (A.S.settings.minutes || 60) / 60, back = '#bugun';
  const fin = key => r => { if (!r.aborted) A.markBlock(i, key); return null; };
  if (k === 'rev') { const ids = A.dueIds().slice(0, Math.round(30 * f)); if (!ids.length) { A.markBlock(i, 'rev'); A.toast('Bugün tekrar zamanı gelen öğe yok — blok tamamlandı'); return A.route(); } return A.startSession(ids.map(id => A.qFor(id)), { title: 'Günün tekrarı', onDone: fin('rev'), back }); }
  if (k === 'voc') return A.startSession(A.dayWords(i).map(w => A.qWord(w)), { title: 'Günün kelimeleri', onDone: fin('voc'), back });
  if (k === 'lis') { if (!A.canSpeak()) { A.markBlock(i, 'lis'); A.toast('Ses olmadığı için dinleme bloğu atlandı'); return A.route(); } return A.startSession(A.dayListen(i), { title: 'Dinleme', onDone: fin('lis'), back }); }
  if (k === 'quiz') return A.startSession(A.dailyQuiz(i), { title: 'Günlük sınav', mode: 'quiz', srs: true, onDone: fin('quiz'), back });
  if (k === 'weak') { const ids = A.weakIds().slice(0, Math.round(25 * f)); if (!ids.length) { A.markBlock(i, 'weak'); A.toast('Zayıf öğe yok — blok tamamlandı'); return A.route(); } return A.startSession(ids.map(id => A.qFor(id)), { title: 'Eksik konular', onDone: fin('weak'), back }); }
  if (k === 'retake') { A.markBlock(i, 'retake'); location.hash = '#dersler'; }
}

/* ================= PROGRAM ================= */
V.program = {
  html() {
    const cur = A.currentDay();
    let h = `<h2>12 haftalık N5 programı</h2><p class="lead">Her hafta: Pazartesi gramer + kelime, Salı gramer + kanji, Çarşamba okuma ve çeviri, Perşembe gramer + kelime, Cuma dinleme ve konuşma, Cumartesi haftalık sınav, Pazar tekrar. Bir günü bitirmeden program ilerlemez.</p>`;
    for (let w = 1; w <= 13; w++) {
      const days = PLAN.map((p, i) => [p, i]).filter(([p]) => p.w === w); if (!days.length) continue;
      h += `<details class="card wk" ${days.some(([, i]) => i === cur) ? 'open' : ''}><summary>${w <= 12 ? w + '. hafta' : 'Final'} <span class="pill">${days.filter(([, i]) => A.dayDone(i)).length}/${days.length}</span></summary><ol class="days">${days.map(([p, i]) => `<li class="${A.dayDone(i) ? 'done' : ''} ${i === cur ? 'cur' : ''}"><span class="dname">${p.day}</span><span class="dtitle">${esc(A.dayTitle(p))}</span>${A.dayHref(p) ? `<a class="btn sm" href="${A.dayHref(p)}">Aç</a>` : ''}${A.dayDone(i) ? '<span class="chk">✓</span>' : i === cur ? '<span class="pill red">bugün</span>' : ''}</li>`).join('')}</ol></details>`;
    }
    return h;
  }
};

/* ================= DERSLER ================= */
V.dersler = {
  html() {
    let h = `<h2>N5 dersleri</h2><p class="lead">36 ders, 12 hafta. Her ders: konu anlatımı, yeni kelimeler, yeni kanji, örnekler, okuma, çeviri ve mini sınav. Geçme eşiği: mini sınavda %${A.LESSON_PASS}.</p>`;
    const nx = N5.lessonOrder.find(id => !A.lessonPassed(id));
    for (let w = 1; w <= 12; w++) h += `<h3>${w}. hafta</h3><div class="grid">${A.weekLessons(w).map(L => { const st = A.lv().les[L.id]; return `<a class="card lcard ${st && st.pass ? 'done' : ''} ${L.id === nx ? 'next' : ''}" href="#ders-${L.id.replace('.', '-')}"><span class="pill">${L.id}</span>${st && st.pass ? '<span class="chk">✓</span>' : ''}<b>${esc(L.title)}</b><span class="muted sm">${L.words.length} ${TL('kelime', 'words')} · ${L.kanji.length} kanji · ${L.kanji.join(' ')}</span>${st ? `<span class="muted sm">${TL('En iyi', 'Best')}: %${st.best}</span>` : ''}</a>`; }).join('')}</div>`;
    return h;
  }
};
V.ders = {
  html(arg) {
    const L = N5.lessons[arg.id]; if (!L) return '<p>Ders bulunamadı.</p>';
    const st = A.lv().les[L.id] || {};
    const idx = N5.lessonOrder.indexOf(L.id), prev = N5.lessonOrder[idx - 1], next = N5.lessonOrder[idx + 1];
    const words = L.words.map(w => N5.vocab[w]);
    const tasks = {}; L.trans.forEach((t, k) => tasks[L.id + ':' + k] = t); A._tasks = tasks;
    return `<div class="crumbs"><a href="#dersler">Dersler</a> › ${L.w}. hafta</div>
    <section class="hero"><div><div class="lvl-tag">JLPT N5 · ${TL('Ders', 'Lesson')} ${L.id} · ${TL(`${L.w}. hafta`, `Week ${L.w}`)}</div><h2>${esc(L.title)}</h2>
     <p class="lead">${words.length} ${TL('kelime', 'words')} · ${L.kanji.length} kanji ${L.kanji.length ? `<span class="jp" lang="ja">${L.kanji.join(' ')}</span>` : ''} · ${TL('mini sınav', 'mini quiz')} ≥ ${A.pctTxt(A.LESSON_PASS)}${st.best ? ` · ${TL('en iyi', 'best')} ${A.pctTxt(st.best)}` : ''}</p></div>${st.pass ? '<div class="ring" style="--p:100"><b>✓</b><span>' + TL('geçildi', 'passed') + '</span></div>' : ''}</section>
    ${st.pass ? `<div class="notice good">✓ Bu dersi geçtin (en iyi %${st.best}). Tekrar çalışabilirsin.</div>` : ''}
    <nav class="toc">${['Konu', 'Kelimeler', 'Kanji', 'Örnekler', 'Okuma', 'Çeviri', 'Mini sınav'].map((t, k) => `<a href="#ders-${L.id.replace('.', '-')}-s${k + 1}">${k + 1}. ${t}</a>`).join('')}</nav>
    <div class="card fill"><b>Bu dersin sonunda:</b><ul>${L.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
    <section id="s1"><h3>1. Konu anlatımı</h3>${L.sec.map(s => `<div class="lsec"><h4>${esc(s.h)}</h4><p>${A.fmt(s.t)}</p>${s.tb ? `<div class="scroll"><table class="jtable">${s.tb.map((r, ri) => `<tr>${r.map(c => ri === 0 ? `<th>${A.fmt(c)}</th>` : `<td>${A.fmt(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}</div>`).join('')}
     ${L.drill ? `<div class="row"><a class="btn ind" href="#kana">Kana pratiğine git</a></div>` : ''}</section>
    <section id="s2"><h3>2. Yeni kelimeler (${words.length})</h3>
     <div class="row"><button class="btn pri" id="l-voc">Bu kelimeleri çalış</button></div>
     <div class="scroll"><table class="vtable stack"><thead><tr><th>${TL('Kelime', 'Word')}</th><th>${TL('Türkçe', 'Meaning')}</th><th>${TL('Örnek', 'Example')}</th></tr></thead><tbody>${words.map(v => vocabRow(v)).join('')}</tbody></table></div></section>
    <section id="s3"><h3>3. Yeni kanji (${L.kanji.length})</h3><div class="grid">${L.kanji.map(k => kanjiCard(N5.kanji[k])).join('')}</div>
     <div class="row"><button class="btn" id="l-kan">Bu kanjileri test et</button></div></section>
    <section id="s4"><h3>4. Japonca örnekler</h3><ol class="exlist">${L.ex.map(e => `<li><div class="jp ex1">${A.fmt(e[0])} ${A.sayBtn(e[0])}</div><div class="muted">${esc(e[1])}</div></li>`).join('')}</ol></section>
    <section id="s5"><h3>5. Okuma alıştırması</h3>${readBlock(L.read, 'L' + L.id)}</section>
    <section id="s6"><h3>6. Çeviri alıştırması</h3><p class="muted">Önce kendin çevir; sonra kontrol et. Anahtar noktalar otomatik denetlenir.</p>${L.trans.map((t, k) => A.transBlock(t, L.id + ':' + k)).join('')}</section>
    <section id="s7"><h3>7. Mini sınav</h3><p>${L.quiz.length} gramer sorusu + kelime ve kanji soruları. Geçmek için %${A.LESSON_PASS}. ${st.att ? `Deneme: ${st.att} · en iyi %${st.best}` : ''}</p><button class="btn pri" id="l-quiz">Mini sınavı başlat</button></section>
    <div class="row between">${prev ? link('#ders-' + prev.replace('.', '-'), '← ' + prev) : '<span></span>'}${next ? link('#ders-' + next.replace('.', '-'), next + ' →') : ''}</div>`;
  },
  bind(arg) {
    const L = N5.lessons[arg.id]; if (!L) return;
    if (arg.anchor) { const el = arg.anchor === 'okuma' ? $('#s5') : $('#' + arg.anchor); if (el) setTimeout(() => el.scrollIntoView(), 50); }
    $$('.toc a').forEach(a => a.onclick = e => { e.preventDefault(); const id = a.getAttribute('href').split('-').pop(); const el = $('#' + id); if (el) el.scrollIntoView({ behavior: 'smooth' }); });
    const back = '#ders-' + L.id.replace('.', '-');
    $('#l-voc').onclick = () => { // bu derse kadar öğretilen kanjiler "bilinen" sayılır; diğerleri furiganalı gösterilir, okunuşu sorulmaz
      const ids = Object.keys(N5.lessons), upto = ids.slice(0, ids.indexOf(L.id) + 1);
      A.lessonKanjiCtx = new Set(upto.flatMap(i => N5.lessons[i].kanji || []));
      const qs = L.words.map(w => A.qWord(w)); A.lessonKanjiCtx = null;
      A.startSession(qs, { title: `Ders ${L.id} kelimeleri`, back });
    };
    $('#l-kan').onclick = () => A.startSession(L.kanji.flatMap(k => [A.qKanji('kj:' + k, 'mean'), A.qKanji('kj:' + k, 'read')]), { title: `Ders ${L.id} kanjileri`, back });
    $('#l-quiz').onclick = () => A.startSession(A.lessonQuiz(L), { title: `Ders ${L.id} mini sınavı`, mode: 'quiz', back, doneLabel: 'Derse dön', onDone: r => {
      const lv = A.lv(), st = lv.les[L.id] || (lv.les[L.id] = { att: 0, best: 0 });
      st.att++; st.best = Math.max(st.best, r.pct); st.last = r.pct; st.date = today();
      const pass = r.pct >= A.LESSON_PASS; if (pass) st.pass = true;
      const i = PLAN.findIndex(p => p.type === 'ders' && p.ref === L.id); if (i >= 0) { if (pass) A.markBlock(i, 'main'); }
      A.save();
      return { pass, html: `<p class="lead c">${pass ? `Ders geçildi (eşik %${A.LESSON_PASS}).` : `Eşik %${A.LESSON_PASS}. Konu anlatımını ve yanlışların açıklamalarını gözden geçirip tekrar dene.`}</p>` };
    } });
    bindRead($('#s5'), L.read, 'L' + L.id, () => { const i = PLAN.findIndex(p => p.type === 'ders' && p.ref === L.id); if (i >= 0) A.markBlock(i, 'read'); });
    A.bindTrans($('#s6'), A._tasks, () => { const i = PLAN.findIndex(p => p.type === 'ders' && p.ref === L.id); const lv = A.lv(); const st = lv.les[L.id] || (lv.les[L.id] = { att: 0, best: 0 }); st.tr = (st.tr || 0) + 1; if (i >= 0 && st.rq) A.markBlock(i, 'read'); A.save(); });
    bindKanjiCards($('#s3'));
  }
};
function vocabRow(v) {
  return `<tr><td data-l="${TL('Kelime', 'Word')}"><span class="jp vw">${A.fmt(/[一-鿿]/.test(v.w) ? `{${v.w}|${v.r}}` : v.w)}</span> ${A.sayBtn(v.r)}</td><td data-l="${TL('Türkçe', 'Meaning')}">${esc(v.tr)}</td><td data-l="${TL('Örnek', 'Example')}"><span class="jp">${A.fmt(v.ex)}</span><br><span class="muted sm">${esc(v.et)}</span></td></tr>`;
}
function kanjiCard(k) {
  return `<div class="card kcard"><div class="row nowrap" style="gap:12px;align-items:flex-start"><button class="kbig jp" data-kanji="${esc(k.k)}" aria-label="${esc(k.k)} ayrıntı">${esc(k.k)}</button>
   <div><b>${esc(k.tr)}</b> <span class="pill">${k.lv === 'N5' ? 'N5' : 'ek'}</span><div class="sm">On: <span class="jp">${esc(k.on.join('・') || '—')}</span></div><div class="sm">Kun: <span class="jp">${esc(k.kun.join('・') || '—')}</span></div><div class="muted sm">${k.st} çizgi · radikal ${esc(k.rad)}</div></div></div>
   <p class="sm mn">🧠 ${esc(k.mn)}</p></div>`;
}
function bindKanjiCards(root) { root.querySelectorAll('[data-kanji]').forEach(b => b.onclick = () => kanjiModal(b.dataset.kanji)); }
async function kanjiModal(ch) {
  await A.loadStrokes();
  const k = N5.kanji[ch]; const ws = (k.ws || []).map(w => N5.vocab[w]);
  A.modal(`<div class="kmodal"><div class="row nowrap" style="gap:16px;align-items:flex-start"><div>${A.strokeSvg(ch)}<div class="row c"><button class="btn sm" data-replay>Çizgi sırasını oynat</button><a class="btn sm ind" href="#yaz-${encodeURIComponent(ch)}" onclick="document.getElementById('modal').hidden=true">✍ Yaz</a></div></div>
   <div><div class="jp" style="font-size:20px">${esc(ch)} · <b>${esc(k.tr)}</b></div><div>On'yomi: <span class="jp">${esc(k.on.join('・') || '—')}</span></div><div>Kun'yomi: <span class="jp">${esc(k.kun.join('・') || '—')}</span></div><div class="muted">${k.st} çizgi · radikal ${esc(k.rad)} · ders ${k.l} · ${k.lv === 'N5' ? 'N5 listesi' : 'N5 kelimelerinde geçen ek kanji'}</div><p>🧠 ${esc(k.mn)}</p>
   <div class="sm">Ustalık: %${A.mastery('kj:' + ch)}</div>${A.masteryBar('kj:' + ch)}${A.isLearned('kj:' + ch) ? `<button class="btn sm" id="km-unl">Öğrenildi işaretini kaldır</button>` : ''}</div></div>
   <div id="kan-here-m"></div><h4>Kelimeler içinde</h4><ul class="kws">${ws.map(v => `<li><span class="jp">${A.fmt(`{${v.w}|${v.r}}`)}</span> — ${esc(v.tr)} ${A.sayBtn(v.r)}<div class="jp sm">${A.fmt(v.ex)}</div><div class="muted sm">${esc(v.et)}</div></li>`).join('')}</ul></div>`);
  if (A.fillKanjiParts) A.fillKanjiParts(document.getElementById('kan-here-m'), ch);
  const u = document.getElementById('km-unl'); if (u) u.onclick = () => { A.unlearn(['kj:' + ch]); A.toast('İşaret kaldırıldı; bu kanji yeniden sorulacak'); document.getElementById('modal').hidden = true; A.route(); };
}
/* okuma blokları (ders içi ve okuma dersleri ortak) */
function readBlock(r, key) {
  return `<div class="card">${r.jp ? `<div class="text jp">${A.fmt(r.jp)}</div>` : ''}<div class="row">${(r.say || r.jp) ? A.sayBtn(r.say || r.jp, 'Dinle') : ''}<button class="btn sm" data-showtr>Çeviriyi göster</button></div>
   <div class="muted trhid" hidden>${A.fmt(r.tr)}</div>
   ${r.q.map((q, k) => `<div class="rq" data-rq="${key}:${k}"><p><b>${k + 1}.</b> ${A.fmt(q[0])}</p><div class="opts">${shuffle(q[2]).map(o => `<button class="btn opt" data-v="${esc(o)}">${A.fmt(o)}</button>`).join('')}</div><div class="fb"></div></div>`).join('')}</div>`;
}
function bindRead(root, r, key, onAll) {
  if (!root) return;
  const sh = root.querySelector('[data-showtr]'); if (sh) sh.onclick = () => { root.querySelector('.trhid').hidden = false; };
  let answered = 0;
  root.querySelectorAll('.rq').forEach(div => {
    const k = +div.dataset.rq.split(':').pop(), q = r.q[k];
    div.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
      if (div.dataset.done) return; div.dataset.done = 1; answered++;
      const ok = b.dataset.v === q[1];
      div.querySelectorAll('[data-v]').forEach(x => { x.disabled = true; if (x.dataset.v === q[1]) x.classList.add('good'); else if (x === b) x.classList.add('bad'); });
      const fb = div.querySelector('.fb'); fb.classList.add('show'); fb.innerHTML = `${ok ? '<span class="okc">Doğru!</span>' : '<span class="bad-t">Yanlış.</span>'} ${q[3] ? A.fmt(q[3]) : ''}`;
      A.stat('rd', ok); const L = A.dayLog(); L.r++; if (ok) L.c++;
      if (key.startsWith('L')) { const lv = A.lv(), id = key.slice(1); const st = lv.les[id] || (lv.les[id] = { att: 0, best: 0 }); st.rq = (st.rq || 0) + 1; }
      A.save();
      if (answered === r.q.length && onAll) onAll();
    });
  });
}

/* ================= KANA ================= */
const LEG = `<div class="legend"><span><i class="b0"></i>yeni</span><span><i class="b1"></i>öğreniliyor / yanlış</span><span><i class="b2"></i>kutu 2–3</span><span><i class="b4"></i>kutu 4–5</span><span><i class="b6"></i>kalıcı</span></div>`;
function kanaGrid(script) {
  let out = '';
  for (const [, chs] of A.HROWS) for (const c of chs) { if (c === '_') { out += '<span class="kc empty"></span>'; continue; } const ch = script === 'k' ? A.toK(c) : c, id = script + ':' + ch; out += `<button class="kc b${A.box(id)}" data-kana="${ch}" title="${ITEM[id].ro[0]}">${ch}<small>${ITEM[id].ro[0]}</small></button>`; }
  return `<div class="kgrid">${out}</div>`;
}
V.kana = {
  html() {
    return `<h2>Hiragana ve katakana</h2><p class="lead">${TL('Okuma testi (karakter → romaji), yazma testi (romaji yazarsın, kendiliğinden kanaya çevrilir; Japonca klavye gerekmez) ve dinleme. Kareye dokununca ses ve çizgi sırası açılır.', 'Reading test (character → romaji), writing test (type romaji and it turns into kana automatically; no Japanese keyboard needed) and listening. Tap a square for its sound and stroke order.')}</p>
    <div class="card fill row between"><div><b>Kana tespiti</b><div class="muted sm">Hangi hiragana/katakanaları bilmediğini bul, sonra yalnızca onlarla çalış.</div></div><a class="btn pri sm" href="#kana-tespit">Tespit et</a></div>
    <div class="row" role="group" aria-label="Alfabe"><label class="chk"><input type="radio" name="sc" value="h" checked>Hiragana</label><label class="chk"><input type="radio" name="sc" value="k">Katakana</label><label class="chk"><input type="radio" name="sc" value="hk">Karışık</label></div>
    <h3>Setler</h3><div class="row" id="sets">${A.HROWS.map(r => `<label class="chk"><input type="checkbox" value="${r[0]}" checked><span class="jp" lang="ja" data-row="${esc(r[1].replace(/_/g, ''))}">${r[1].replace(/_/g, '')}</span></label>`).join('')}<label class="chk"><input type="checkbox" value="dak"><span class="jp" lang="ja" data-row="がぱ">゛゜</span></label><label class="chk"><input type="checkbox" value="yoon"><span class="jp" lang="ja" data-row="きゃ">きゃ…</span></label></div>
    <h3>Test türü</h3><div class="row"><label class="chk"><input type="radio" name="md" value="type" ${A.S.settings.kanaMode === 'type' ? 'checked' : ''}>Okuma: romaji yaz</label><label class="chk"><input type="radio" name="md" value="mc" ${A.S.settings.kanaMode === 'mc' ? 'checked' : ''}>Okuma: şık seç</label><label class="chk"><input type="radio" name="md" value="write">Yazma: kana yaz</label>${A.canSpeak() ? '<label class="chk"><input type="radio" name="md" value="listen">Dinleme</label>' : ''}</div>
    <div class="row" style="margin:16px 0"><button class="btn pri" id="k-go">20 soruluk test</button><button class="btn" id="k-weak">Sadece zayıflarım</button><button class="btn" id="k-special">Uzun ünlü ve っ testi</button></div>
    ${LEG}<div class="grid2" id="kgrids"><div data-g="h"><h3>Hiragana</h3>${kanaGrid('h')}</div><div data-g="k"><h3>Katakana</h3>${kanaGrid('k')}</div></div>`;
  },
  bind() {
    $$('[data-kana]').forEach(b => b.onclick = async () => { A.speak(b.dataset.kana); await A.loadStrokes(); A.modal(`<div class="c"><div class="jp" style="font-size:20px">${esc(b.dataset.kana)} · ${esc(ITEM[(A.toH(b.dataset.kana) === b.dataset.kana ? 'h:' : 'k:') + b.dataset.kana].ro.join(' / '))}</div>${A.strokeSvg(b.dataset.kana)}<div class="row c"><button class="btn" data-replay>Tekrar oynat</button><a class="btn ind" href="#yaz-${encodeURIComponent(b.dataset.kana)}" onclick="document.getElementById('modal').hidden=true">✍ Yaz</a>${A.sayBtn(b.dataset.kana, 'Dinle')}</div></div>`); });
    $$('input[name=md]').forEach(r => r.onchange = () => { if (r.value === 'type' || r.value === 'mc') { A.S.settings.kanaMode = r.value; A.save(); } });
    const pool = () => { const sc = $('input[name=sc]:checked').value, sets = $$('#sets input:checked').map(x => x.value); return [...'hk'].filter(x => sc.includes(x)).flatMap(x => KANA[x]).filter(id => sets.includes(ITEM[id].set)); };
    const mode = () => $('input[name=md]:checked').value;
    const syncSc = () => { const sc = $('input[name=sc]:checked').value;
      $$('#sets [data-row]').forEach(el => { const h = el.dataset.row, k = A.toK(h), lab = h === 'がぱ' ? '゛゜' : h === 'きゃ' ? 'きゃ…' : h; const kl = h === 'がぱ' ? 'ガパ' : h === 'きゃ' ? 'キャ…' : k; el.textContent = sc === 'k' ? kl : sc === 'hk' ? `${lab}／${kl}` : lab; });
      $$('#kgrids [data-g]').forEach(g => g.hidden = !sc.includes(g.dataset.g)); $('#kgrids').classList.toggle('one', sc !== 'hk');
      $('#k-go').textContent = (sc === 'h' ? 'Hiragana' : sc === 'k' ? 'Katakana' : TL('Karışık', 'Mixed')) + ' · ' + TL('20 soruluk test', '20-question test'); };
    $$('input[name=sc]').forEach(r => r.onchange = syncSc); syncSc();
    $('#k-go').onclick = () => { const p = pool(); if (!p.length) return A.toast('En az bir set seç'); const due = p.filter(id => A.box(id) > 0 && A.S.items[id].due <= today()), fresh = shuffle(p.filter(id => A.box(id) === 0)), rest = shuffle(p.filter(id => A.box(id) > 0 && A.S.items[id].due > today())); A.startSession(shuffle([...due, ...fresh, ...rest].slice(0, 20)).map(id => A.qKana(id, mode())), { title: 'Kana testi', back: '#kana' }); };
    $('#k-weak').onclick = () => { const p = pool().filter(id => A.S.items[id] && (A.S.items[id].b <= 2 || A.S.items[id].e > 0)); if (!p.length) return A.toast('Bu setlerde zayıf karakter yok'); A.startSession(shuffle(p).slice(0, 20).map(id => A.qKana(id, mode())), { title: 'Zayıf karakterler', back: '#kana' }); };
    $('#k-special').onclick = () => A.startSession(SPECIAL.map(([w, ok, ...bad]) => ({ id: null, area: 'kn', glyph: esc(w), cls: w.length > 4 ? 'long' : 'mid', prompt: 'Doğru okunuş hangisi?', opts: shuffle([ok, ...bad]), ans: ok, say: w, sayAfter: true })), { title: 'Uzun ünlü ve küçük っ', mode: 'quiz', back: '#kana' });
  }
};
const SPECIAL = [['きって', 'kitte', 'kite', 'kiite', 'kitto'], ['おばあさん', 'obaasan', 'obasan', 'oobasan', 'obaasaan'], ['おばさん', 'obasan', 'obaasan', 'obassan', 'oobasan'], ['がっこう', 'gakkou', 'gakou', 'gakko', 'gakkuu'], ['しゃしん', 'shashin', 'shiyashin', 'sashin', 'shashiin'], ['きょう', 'kyou', 'kiyou', 'kyo', 'kyuu'], ['びょういん', 'byouin', 'biyouin', 'byoin', 'byuuin'], ['ちょっと', 'chotto', 'choto', 'chiyotto', 'chottoo'], ['コーヒー', 'koohii', 'kohi', 'koohi', 'kohii'], ['パーティー', 'paatii', 'pati', 'paati', 'patii'], ['せんせい', 'sensei', 'sense', 'sennsei', 'senseii'], ['いっしょ', 'issho', 'isho', 'ishsho', 'iisho']];

/* ================= KANJİ ================= */
V.kanji = {
  html() {
    const all = Object.values(N5.kanji);
    return `<h2>N5 kanji programı (${all.length})</h2><p class="lead">${TL(`${all.filter(k => k.lv === 'N5').length} temel N5 kanjisi ve N5 kelimelerinde sık geçen ${all.filter(k => k.lv !== 'N5').length} ek kanji. Karta dokun: çizgi sırası, okunuşlar ve kelimeler içinde kullanım.`, `${all.filter(k => k.lv === 'N5').length} core N5 kanji plus ${all.filter(k => k.lv !== 'N5').length} extra kanji common in N5 words. Tap a card: stroke order, readings and use in words.`)}</p>
    ${A.kanjiManage(N5.kanjiIds, 'N5')}
    <div class="row"><button class="btn pri" id="kj-due">Günü gelen kanjiler</button><button class="btn" id="kj-all">Karışık 20 soru</button></div>${LEG}
    ${[...new Set(all.map(k => k.l))].map(l => `<h3>Ders ${l} <button class="btn sm" data-kl="${l}">Test</button></h3><div class="kgrid2">${all.filter(k => k.l === l).map(k => `<button class="kc b${A.box('kj:' + k.k)} ${A.isLearned('kj:' + k.k) ? 'learned' : ''}" data-kanji="${k.k}">${k.k}<small>${esc(k.tr.split(/[;,]/)[0])}</small>${A.masteryBadge('kj:' + k.k)}</button>`).join('')}</div>`).join('')}`;
  },
  bind() {
    bindKanjiCards($('#view'));
    $$('[data-kl]').forEach(b => b.onclick = () => { const ks = Object.values(N5.kanji).filter(k => k.l === b.dataset.kl); A.startSession(shuffle(ks.flatMap(k => [A.qKanji('kj:' + k.k, 'mean'), A.qKanji('kj:' + k.k, 'read')])), { title: 'Kanji testi', back: '#kanji' }); });
    A.bindKanjiManage(N5.kanjiIds, '#kanji');
    $('#kj-all').onclick = () => A.startSession(A.mixPool(N5.kanjiIds, 20).map(id => A.qKanji(id, Math.random() < .5 ? 'mean' : 'read')), { title: 'Kanji karışık', back: '#kanji' });
    $('#kj-due').onclick = () => { const ids = A.dueIds().filter(id => id.startsWith('kj:')); if (!ids.length) return A.toast('Günü gelen kanji yok'); A.startSession(ids.slice(0, 25).map(id => A.qKanji(id)), { title: 'Kanji tekrarı', back: '#kanji' }); };
  }
};

/* ================= KELİME ================= */
let vocFilter = { cat: '', q: '' };
V.kelime = {
  html() {
    const cats = Object.entries(N5.CATS).map(([c, t]) => [c, t, Object.values(N5.vocab).filter(v => v.c === c).length]);
    return `<h2>N5 kelime hazinesi (${N5.vocabIds.length})</h2>
    <p class="lead">${TL('Kategoriye göre süz, ara, dinle ve seçtiğin listeyi kartlarla çalış.', 'Filter by category, search, listen and study the list you choose with cards.')}</p>
    <div class="row"><input type="text" id="vq" placeholder="Ara: Japonca, okunuş veya Türkçe" value="${esc(vocFilter.q)}" style="max-width:340px"><select id="vc"><option value="">Tüm kategoriler</option>${cats.map(([c, t, n]) => `<option value="${c}" ${vocFilter.cat === c ? 'selected' : ''}>${esc(t)} (${n})</option>`).join('')}</select><button class="btn pri" id="v-go">Bu listeyi çalış</button></div>
    <p class="muted sm" id="vcount"></p><div class="scroll"><table class="vtable stack"><thead><tr><th>${TL('Kelime', 'Word')}</th><th>${TL('Türkçe', 'Meaning')}</th><th>${TL('Örnek cümle', 'Example sentence')}</th></tr></thead><tbody id="vbody"></tbody></table></div>`;
  },
  bind() {
    const list = () => Object.values(N5.vocab).filter(v => (!vocFilter.cat || v.c === vocFilter.cat) && (!vocFilter.q || [v.w, v.r, v.tr].some(x => x.toLocaleLowerCase('tr').includes(vocFilter.q.toLocaleLowerCase('tr')))));
    const draw = () => { const l = list(); $('#vcount').textContent = `${l.length} kelime · öğrenilen (kutu 3+): ${A.learned(l.map(v => v.id))}`; $('#vbody').innerHTML = l.slice(0, 300).map(vocabRow).join('') + (l.length > 300 ? `<tr><td colspan="3" class="muted">${TL('İlk 300 gösteriliyor; aramayı daralt.', 'Showing the first 300; narrow your search.')}</td></tr>` : ''); A.bindSay($('#vbody')); };
    draw();
    $('#vq').oninput = e => { vocFilter.q = e.target.value; draw(); };
    $('#vc').onchange = e => { vocFilter.cat = e.target.value; draw(); };
    $('#v-go').onclick = () => { const l = list(); const due = l.filter(v => A.box(v.id) > 0 && A.S.items[v.id].due <= today()), fresh = l.filter(v => A.box(v.id) === 0); A.startSession(shuffle([...due, ...fresh, ...l]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 20).map(v => A.qWord(v.id)), { title: 'Kelime çalışması', back: '#kelime' }); };
  }
};

/* ================= OKUMA ================= */
V.okuma = {
  html() {
    const RS = Object.values(N5.reading), rdone = RS.filter(R => A.readingDone(R.id)).length, nextR = RS.find(R => !A.readingDone(R.id));
    const xl = A.readXList ? A.readXList('N5') : [], xd = xl.filter(x => (A.S.rx || {})[x.id]).length;
    return `<section class="hero"><div><div class="lvl-tag">JLPT N5 · 読解</div><h2>${TL('Okuma ve çeviri', 'Reading and translation')}</h2><p class="lead">${TL('Her Çarşamba bir okuma dersi: kısa cümleler, diyaloglar, hikâyeler, mektuplar, duyurular ve açıklamalar. Önce kendin çevirirsin; uygulama anahtar noktaları denetler ve model çeviriyi gösterir.', 'A reading lesson every Wednesday: short sentences, dialogues, stories, letters, notices and explanations. You translate first; the app checks the key points and shows a model translation.')}</p>
     ${nextR ? `<div class="row" style="margin-top:12px"><a class="btn pri" href="#okuma-${nextR.id.toLowerCase()}">${TL('Sıradaki okuma', 'Next reading')}: ${esc(nextR.title)}</a></div>` : ''}</div>
     <div class="ring" style="--p:${Math.round((rdone + xd) / (RS.length + xl.length || 1) * 100)}"><b>${rdone + xd}</b><span>/${RS.length + xl.length} ${TL('metin', 'texts')}</span></div></section>
    <h3>${TL('Haftalık okuma dersleri', 'Weekly reading lessons')} <span class="muted sm">${rdone}/${RS.length}</span></h3>
    <div class="grid">${RS.map(R => `<a class="card lcard rdcard ${A.readingDone(R.id) ? 'done' : ''} ${R === nextR ? 'next' : ''}" href="#okuma-${R.id.toLowerCase()}"><span class="pill">${R.w}. hafta</span>${A.readingDone(R.id) ? '<span class="chk">✓</span>' : ''}<b>${esc(R.title)}</b><span class="rdtypes">${R.texts.map(t => `<span>${A.readTypeUI ? A.readTypeUI(t.type)[0] : ''} ${esc(t.type)}</span>`).join('')}</span></a>`).join('')}</div>
    <h3>Her dersin içindeki okuma metinleri</h3><p class="muted">36 dersin her birinde ayrıca bir okuma metni ve çeviri alıştırmaları var (Dersler → bölüm 5–6).</p>`;
  }
};
V.okumaders = {
  html(id) {
    const R = N5.reading[id]; if (!R) return '<p>Bulunamadı.</p>';
    const tasks = {}; R.texts.forEach((t, i) => t.trans.forEach((x, k) => tasks[`${R.id}:${i}:${k}`] = x)); A._tasks = tasks;
    return `<div class="crumbs"><a href="#okuma">Okuma</a> › ${R.w}. hafta</div><h2>${esc(R.title)}</h2>
    ${A.readingDone(R.id) ? '<div class="notice good">✓ Bu okuma dersi tamamlandı.</div>' : `<p class="muted">Tamamlamak için her metnin sorularını cevapla ve her metinde en az bir çeviri yap.</p>`}
    ${R.texts.map((t, i) => `<section class="rtext" data-ti="${i}"><h3 class="rtitle"><span class="muted sm">${TL('Metin', 'Text')} ${i + 1}/${R.texts.length}</span> ${esc(t.type)}</h3><h4 class="step"><span>1</span>${TL('Oku ve dinle', 'Read and listen')}</h4>
      ${A.paperHtml ? A.paperHtml(t.type, t.jp) : `<div class="card"><div class="text jp">${A.fmt(t.jp)}</div></div>`}<div class="row rxbar">${A.sayBtn(t.jp, 'Dinle')}<button class="btn sm" data-gl>📘 ${TL('Sözlükçe', 'Glossary')}</button></div><div class="card glbox gl" hidden>📘 ${A.fmt(t.gl)}</div>
      <h4 class="step"><span>2</span>${TL('Önce çevir', 'Translate first')}</h4>${t.trans.map((x, k) => A.transBlock(x, `${R.id}:${i}:${k}`)).join('')}
      <details class="card"><summary>${TL('Metnin tam model çevirisi', 'Full model translation of the text')}</summary><p>${A.fmt(t.tr)}</p></details>
      <h4 class="step"><span>3</span>${TL('Anlama soruları', 'Comprehension questions')}</h4><div class="rqwrap">${readBlock({ jp: '', say: t.jp, tr: t.tr, q: t.q }, `${R.id}:${i}`)}</div></section>`).join('')}`;
  },
  bind(id) {
    const R = N5.reading[id]; if (!R) return;
    const lv = A.lv(), st = lv.rd[id] || (lv.rd[id] = { q: {}, tr: {} });
    const check = () => { const allQ = R.texts.every((t, i) => t.q.every((_, k) => st.q[`${i}:${k}`] !== undefined)); const allT = R.texts.every((t, i) => Object.keys(st.tr).some(k => k.startsWith(i + ':'))); if (allQ && allT && !st.done) { st.done = today(); const di = PLAN.findIndex(p => p.type === 'okuma' && p.ref === id); if (di >= 0) A.markBlock(di, 'main'); A.toast('Okuma dersi tamamlandı ✓'); } A.save(); };
    $$('.rtext').forEach(sec => {
      const i = +sec.dataset.ti, t = R.texts[i];
      sec.querySelector('[data-gl]').onclick = () => { sec.querySelector('.gl').hidden = false; };
      sec.querySelectorAll('.rq').forEach(div => { const k = +div.dataset.rq.split(':').pop(); div.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { st.q[`${i}:${k}`] = b.dataset.v === t.q[k][1] ? 1 : 0; check(); })); });
      bindRead(sec.querySelector('.rqwrap'), { q: t.q }, `${R.id}:${i}`);
    });
    A.bindTrans($('#view'), A._tasks, (key, r) => { const [, i, k] = key.split(':'); st.tr[`${i}:${k}`] = Math.round(r.score * 100); check(); });
    // metindeki kanjili sözcüğe dokununca anlam baloncuğu (sözlükçe metni: "kelime: anlam · …")
    if (A.bindWordTips) $$('.rtext').forEach((sec, i) => A.bindWordTips(sec, String(R.texts[i].gl || '').split(/\s*·\s*/).map(x => x.split(/:\s*/)).filter(x => x.length > 1).map(([w, m]) => [w.trim(), '', m.trim()])));
  }
};

/* ================= DİNLEME ================= */
V.dinleme = {
  html() {
    return `<h2>Dinleme ve konuşma</h2>
    ${A.canSpeak() ? '' : `<p class="card fill">Bu cihazda Japonca ses bulunamadı, bu yüzden dinleme alıştırmaları sessiz gösterilmez. Windows: Ayarlar → Saat ve dil → Konuşma → Japonca ses ekle. Android: Ayarlar → Metin okuma → Google → Japonca. iPhone: Ayarlar → Erişilebilirlik → Seslendirilen içerik → Sesler → Japonca.</p>`}
    <div class="grid">${Object.values(N5.listening).map(D => `<a class="card lcard ${A.listenDone(D.id) ? 'done' : ''}" href="#dinleme-${D.id.toLowerCase()}"><span class="pill">${D.w}. hafta</span>${A.listenDone(D.id) ? '<span class="chk">✓</span>' : ''}<b>${esc(D.title)}</b><span class="muted sm">${D.items.length} ${TL('alıştırma: dikte, anlama, cevap seçme, gölge okuma', 'exercises: dictation, comprehension, choosing a reply, shadowing')}</span></a>`).join('')}</div>`;
  }
};
V.dinlemeders = {
  html(id) {
    const D = N5.listening[id]; if (!D) return '<p>Bulunamadı.</p>';
    const st = A.lv().ls[id] || {};
    const T = { dikte: 'Duyduğunu yaz (kana)', anla: 'Dinle ve cevapla', cevap: 'Uygun cevabı seç', golge: 'Gölge okuma (konuşma)' };
    return `<div class="crumbs"><a href="#dinleme">Dinleme</a> › ${D.w}. hafta</div><section class="hero"><div><div class="lvl-tag">JLPT N5 · 聴解 · ${TL(`${D.w}. hafta`, `Week ${D.w}`)}</div><h2>${esc(D.title)}</h2><p class="lead">${D.items.length} ${TL('alıştırma', 'exercises')} · ${TL('geçme', 'pass')} ${A.pctTxt(A.LISTEN_PASS)}${st.best ? ` · ${TL('en iyi', 'best')} ${A.pctTxt(st.best)}` : ''}</p></div>${st.pass ? '<div class="ring" style="--p:100"><b>✓</b><span>' + TL('geçildi', 'passed') + '</span></div>' : ''}</section>
    ${st.pass ? `<div class="notice good">✓ Tamamlandı (en iyi %${st.best}).</div>` : `<p>Geçmek için puanlanan alıştırmalarda %${A.LISTEN_PASS}.</p>`}
    ${!A.canSpeak() ? `<div class="notice">Bu cihazda Japonca ses olmadığı için bu ders yapılamaz. Ayarlar sekmesinden ses kurulumuna bak. <button class="btn sm" id="ls-skip">Bugünün programında bu dersi atla</button></div>` : ''}
    <ol class="litems">${D.items.map((it, k) => `<li class="card li" data-k="${k}"><div class="row between"><span class="pill">${T[it.t]}</span>${it.jp ? `<button class="btn sm" data-play>▶ Dinle</button>` : ''}</div>
      ${it.sit ? `<p><b>${esc(it.sit)}</b></p>` : ''}${it.q ? `<p>${esc(it.q)}</p>` : ''}
      ${it.t === 'dikte' ? `<form class="row nowrap"><input type="text" lang="ja" placeholder="Kana ile yaz" autocomplete="off"><button class="btn ind" type="submit">Kontrol</button></form>` : ''}
      ${it.o ? `<div class="opts">${shuffle(it.o).map(o => `<button class="btn opt ${/[ぁ-んァ-ン]/.test(o) ? 'jp' : ''}" data-v="${esc(o)}">${A.fmt(o)}</button>`).join('')}</div>` : ''}
      ${it.t === 'golge' ? `<p class="muted sm">Dinle → duraklat → aynı tonla yüksek sesle tekrar et (3 kez). Sonra metni açıp karşılaştır.</p><div class="row"><button class="btn sm" data-self="1">Rahat tekrar ettim</button><button class="btn sm" data-self="0">Zorlandım</button></div>` : ''}
      <div class="fb"></div>${it.jp ? `<details><summary>Metni göster</summary><div class="jp">${A.fmt(it.jp)}</div>${it.tr ? `<div class="muted">${esc(it.tr)}</div>` : ''}</details>` : ''}</li>`).join('')}</ol>
    <div class="row"><button class="btn pri" id="ls-fin">Sonucu kaydet</button><span class="muted" id="ls-score"></span></div>`;
  },
  bind(id) {
    const D = N5.listening[id]; if (!D) return;
    const res = {};
    const sk = $('#ls-skip'); if (sk) sk.onclick = () => { const i = PLAN.findIndex(p => p.type === 'dinleme' && p.ref === id); if (i >= 0) A.markBlock(i, 'main'); A.toast('Atlandı: ses olmadan yapılamadı'); A.route(); };
    $$('.li').forEach(li => {
      const k = +li.dataset.k, it = D.items[k], fb = li.querySelector('.fb');
      const pb = li.querySelector('[data-play]'); if (pb) pb.onclick = () => A.speak(it.jp);
      const done = (ok, msg) => { res[k] = ok; fb.classList.add('show'); fb.innerHTML = msg; A.stat('ls', ok); A.save(); $('#ls-score').textContent = `${Object.values(res).filter(Boolean).length}/${Object.keys(res).length} doğru`; };
      const f = li.querySelector('form'); if (f && A.attachKanaIME) A.attachKanaIME(f.querySelector('input')); if (f) f.onsubmit = e => { e.preventDefault(); const v = f.querySelector('input').value.trim(); if (!v) return; const n = x => A.toH(x).replace(/[\s。、！？!?.,「」]/g, ''); const ok = [A.reading(it.jp), A.plain(it.jp)].some(a => n(a) === n(v)); done(ok, ok ? '<span class="okc">Doğru!</span>' : `<span class="bad-t">Yanlış.</span> Doğrusu: <span class="jp">${A.fmt(it.jp)}</span> (${esc(it.tr || '')})`); };
      li.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (res[k] !== undefined) return; const ok = b.dataset.v === it.a; li.querySelectorAll('[data-v]').forEach(x => { x.disabled = true; if (x.dataset.v === it.a) x.classList.add('good'); else if (x === b) x.classList.add('bad'); }); done(ok, `${ok ? '<span class="okc">Doğru!</span>' : '<span class="bad-t">Yanlış.</span>'} ${it.ex ? A.fmt(it.ex) : ''}`); });
      li.querySelectorAll('[data-self]').forEach(b => b.onclick = () => { fb.classList.add('show'); fb.innerHTML = b.dataset.self === '1' ? 'Harika. Yarın aynı cümleyi bir kez daha tekrar et.' : 'Cümleyi parçalara böl, her parçayı ayrı tekrar et; sonra bütün olarak dene.'; li.dataset.self = b.dataset.self; });
    });
    $('#ls-fin').onclick = () => {
      const graded = D.items.map((it, k) => [it, k]).filter(([it]) => it.t !== 'golge');
      const answered = graded.filter(([, k]) => res[k] !== undefined);
      if (answered.length < graded.length) return A.toast(`Önce tüm alıştırmaları yap (${answered.length}/${graded.length})`);
      const pct = Math.round(answered.filter(([, k]) => res[k]).length / graded.length * 100);
      const lv = A.lv(), st = lv.ls[id] || (lv.ls[id] = { att: 0, best: 0 }); st.att++; st.best = Math.max(st.best, pct); st.date = today(); if (pct >= A.LISTEN_PASS) st.pass = true;
      const i = PLAN.findIndex(p => p.type === 'dinleme' && p.ref === id); if (i >= 0 && st.pass) A.markBlock(i, 'main');
      A.save(); A.toast(`Kaydedildi: %${pct}${st.pass ? ' ✓' : ''}`); A.route();
    };
  }
};

/* ================= SINAVLAR ================= */
V.sinavlar = {
  html() {
    const lv = A.lv(), last = (lv.mock || []).slice(-1)[0];
    return `<h2>Sınavlar</h2><p class="lead">N5'i tamamlamış sayılman için dersleri açmak yetmez: 36 mini sınav (≥%${A.LESSON_PASS}), 12 haftalık sınav (≥%${A.WEEK_PASS}, her alanda ≥%50), deneme sınavı ve kelime/kanji bilgisinin en az %70'inin kalıcılaşması gerekir.</p>
    <h3>Haftalık sınavlar</h3><div class="grid">${[...Array(12)].map((_, k) => { const w = k + 1, st = lv.wk[w]; return `<a class="card lcard ${st && st.pass ? 'done' : ''}" href="#hafta-${w}"><b>${TL(`${w}. hafta sınavı`, `Week ${w} exam`)}</b>${st && st.pass ? '<span class="chk">✓</span>' : ''}<span class="muted sm">${st ? TL(`En iyi %${st.best} · ${st.att} deneme`, `Best ${st.best}% · ${st.att} attempts`) : TL('Henüz girilmedi', 'Not taken yet')}</span></a>`; }).join('')}</div>
    <h3>JLPT N5 deneme sınavı</h3><div class="card"><p>Gerçek JLPT N5 yapısında, kısaltılmış: kelime (文字・語彙), gramer (文法), okuma (読解), dinleme (聴解). Puanlar JLPT ölçeğine (Dil Bilgisi・Okuma 0–120, Dinleme 0–60) yaklaşık olarak çevrilir.</p>${last ? `<p>Son: ${last.date} · ${last.total === null ? 'toplam yok' : last.total + '/180'} (Dil Bilgisi・Okuma ${last.lk}/120, Dinleme ${last.ls === null ? 'ses yok' : last.ls + '/60'}) ${last.appPass ? '<span class="pill green">geçti</span>' : '<span class="pill red">geçemedi</span>'}</p>` : ''}${link('#deneme', 'Deneme sınavına git', 'pri')}</div>
    <h3>Seviye tespit sınavı</h3><div class="card"><p>Kısa, uyarlanabilir sınav: N5'ten başlar, bildikçe zorlaşır; sonunda tahmini seviyeni ve istersen ayrıntılı artı/eksi raporunu gösterir.</p>${link('#seviye-tespit', 'Seviye tespitine git', 'pri')}</div>
    <h3>Kana tespiti</h3><div class="card"><p>Yalnızca hiragana ve katakana bilgini ölçer, bilmediğin karakterleri bulur ve onlarla çalışma başlatır. ${A.S.tests.filter(t => t.type === 'tespit').length ? 'Daha önce yapıldı.' : ''}</p>${link('#kana-tespit', 'Kana tespitine git')}</div>`;
  }
};
V.hafta = {
  html(w) {
    const st = A.lv().wk[w], Ls = A.weekLessons(w);
    return `<div class="crumbs"><a href="#sinavlar">Sınavlar</a></div><h2>${w}. hafta sınavı</h2>
    <p>${TL('Kapsam', 'Scope')}: ${Ls.map(L => `${L.id} ${esc(L.title)}`).join(' · ')} + ${TL('haftanın okuma ve dinleme dersleri', 'the week\'s reading and listening lessons')}.</p>
    <ul><li>Kelime (7), kanji (4), gramer (9), okuma (haftanın metinleri), dinleme (3${A.canSpeak() ? '' : ' — bu cihazda ses yok, çıkarılacak'})</li><li>Geçme: toplam ≥ %${A.WEEK_PASS} ve her alanda ≥ %50</li><li>Yanlış cevapların açıklamaları sınav sonunda gösterilir</li></ul>
    ${st ? `<p>En iyi: %${st.best} · son: %${st.last} ${st.pass ? '<span class="pill green">geçti</span>' : ''}</p>${A.areaTable(st.areas)}` : ''}
    <button class="btn pri" id="w-go">Sınavı başlat</button>`;
  },
  bind(w) {
    $('#w-go').onclick = () => A.startSession(A.weeklyExam(w), { title: `${w}. hafta sınavı`, mode: 'exam', srs: true, back: '#hafta-' + w, doneLabel: 'Sınav sayfasına dön', onDone: r => {
      const lv = A.lv(), st = lv.wk[w] || (lv.wk[w] = { att: 0, best: 0 });
      const areaOk = Object.values(r.areas).every(a => a.ok / a.n >= 0.5);
      const pass = r.pct >= A.WEEK_PASS && areaOk;
      st.att++; st.best = Math.max(st.best, r.pct); st.last = r.pct; st.areas = r.areas; st.date = today(); if (pass) st.pass = true;
      const i = PLAN.findIndex(p => p.type === 'hafta' && p.w === w); if (i >= 0) A.markBlock(i, 'main');
      A.save();
      const weak = Object.entries(r.areas).filter(([, a]) => a.ok / a.n < 0.6).map(([k]) => A.AREA[k]);
      return { pass, html: `<p class="lead c">${pass ? 'Haftalık sınav geçildi.' : `Geçme ölçütü: toplam %${A.WEEK_PASS} ve her alanda %50.`}${weak.length ? ` Eksik alanlar: <b>${weak.join(', ')}</b>.` : ''}</p>` };
    } });
  }
};
V.deneme = {
  html() {
    const ms = A.lv().mock || [];
    const n = 67, pool = A.mockPoolSize();
    return `<div class="crumbs"><a href="#sinavlar">Sınavlar</a></div><h2>${esc(N5.mock.title)}</h2>
    <div class="card"><p>Gerçek JLPT N5'te üç oturum vardır: Dil Bilgisi (kelime) 20 dk, Dil Bilgisi (gramer)・Okuma 40 dk, Dinleme 30 dk. Geçmek için toplam 80/180 ve bölüm barajları (Dil Bilgisi・Okuma 38/120, Dinleme 19/60) gerekir (jlpt.jp).</p>
    <p>Her deneme, gerçek sınavdaki soru türleri ve yaklaşık soru sayılarıyla (~${n} soru) <b>${pool} soruluk havuzdan rastgele</b> kurulur; son denemelerde çıkan sorular mümkün olduğunca tekrar edilmez, şıkların yeri de karışır. Puanın JLPT ölçeğine yaklaşık çevrilir; gerçek sınav ölçekli puanlama kullandığı için bu bir tahmindir. <b>Uygulamanın N5 tamamlama ölçütü daha sıkıdır:</b> toplam ≥ 108/180 (%60) ve her bölümde ≥ %50.</p>
    ${A.canSpeak() ? '' : '<p class="notice">Bu cihazda Japonca ses yok; dinleme bölümü çıkarılır ve sonuç tamamlama için sayılmaz.</p>'}
    ${A.weekPassed(12) ? '' : '<p class="muted">Öneri: 12 haftalık sınavı geçtikten sonra gir. Şimdi de pratik amaçlı girebilirsin.</p>'}
    <label class="row sm"><input type="checkbox" id="m-time" checked> Süreli (gerçek sınav gibi toplam 90 dk)</label><button class="btn pri" id="m-go">Deneme sınavını başlat</button></div>
    ${ms.length ? `<h3>Sonuçlar</h3><table><thead><tr><th>Tarih</th><th class="num">Toplam</th><th class="num">Dil Bilgisi・Okuma</th><th class="num">Dinleme</th><th>JLPT ölçütü</th><th>Uygulama ölçütü</th></tr></thead><tbody>${ms.slice().reverse().map(m => `<tr><td>${m.date}</td><td class="num">${m.total === null ? '—' : m.total + '/180'}</td><td class="num">${m.lk}/120</td><td class="num">${m.ls === null ? 'ses yok' : m.ls + '/60'}</td><td>${m.jlptPass ? '✓' : '✗'}</td><td>${m.appPass ? '✓' : '✗'}</td></tr>`).join('')}</tbody></table>` : ''}`;
  },
  bind() {
    $('#m-go').onclick = () => { const noAudio = !A.canSpeak(); A.startSession(A.mockExam(), { title: 'N5 deneme', mode: 'exam', srs: false, limit: $('#m-time').checked ? 90 * 60 : 0, back: '#deneme', doneLabel: 'Sonuçlara dön', onDone: r => {
      const sc = A.mockScore(r); if (noAudio) Object.assign(sc, { ls: null, total: null, jlptPass: false, appPass: false, noAudio: true });
      A.lv().mock.push(Object.assign({ date: today(), pct: r.pct, areas: r.areas }, sc));
      const i = PLAN.findIndex(p => p.type === 'deneme'); if (i >= 0 && sc.appPass) A.markBlock(i, 'main'); A.save();
      return { pass: sc.appPass, html: `<div class="card"><p class="c" style="font-size:20px">${noAudio ? `Dil Bilgisi・Okuma <b>${sc.lk}/120</b> · Dinleme yapılamadı (ses yok), toplam puan hesaplanmadı` : `<b>${sc.total}/180</b> · Dil Bilgisi・Okuma ${sc.lk}/120 · Dinleme ${sc.ls}/60`}</p><p class="c">JLPT geçme ölçütüne göre: ${noAudio ? '<b>hesaplanamadı</b>' : sc.jlptPass ? '<b>geçer</b>' : '<b>geçmez</b>'} · Uygulama ölçütü: ${sc.appPass ? '<b>geçti</b>' : '<b>geçemedi</b>'}${noAudio ? ' (dinleme yapılamadı)' : ''}</p></div>` };
    } }); };
  }
};
V.tespit = {
  html() {
    const last = A.S.tests.filter(t => t.type === 'tespit').slice(-1)[0];
    const all = last && last.all || {};
    const unk = sc => all[sc] ? TL('hepsi (bu alfabeye baştan başla)', 'all of them (start this script from the beginning)') : ((last.unknown && last.unknown[sc] || []).join(' ') || TL('yok', 'none'));
    return `<div class="crumbs"><a href="#kana">Kana</a></div><h2>${TL('Kana tespiti', 'Kana check')}</h2><p class="lead">${TL('Seviyeni değil, hiragana ve katakana eksiklerini bulur. Her satırdan (あ, か, さ… ve ゛゜, きゃ) bir karakter sorulur; yanlış yaptığın ya da bilmediğin satırın diğer karakterleri de sorulur. İlk 5 karakterin hiçbirini bilmiyorsan o alfabe atlanır ve baştan öğrenmen önerilir. Hepsini bilen biri için yaklaşık 25 soru, 3–5 dakika.', 'It finds gaps in your hiragana and katakana, not your level. One character is asked from each row (あ, か, さ… plus ゛゜ and きゃ); if you miss one, the rest of that row is asked too. If you know none of the first 5 characters of a script, that script is skipped and you are advised to learn it from the start. About 25 questions (3–5 minutes) if you know everything.')} ${TL('Okunuşu romaji ile yaz; bilmediğinde <b>Bilmiyorum</b>\'a bas.', 'Type the reading in romaji; press <b>I don\'t know</b> when you don\'t know.')}</p>
    <button class="btn pri" id="t-go">${last ? TL('Yeniden yap', 'Take it again') : TL('Başla', 'Start')}</button>
    ${last ? `<h3>${TL('Son sonuç', 'Last result')} (${last.date}): ${last.score}/${last.total}</h3><p><b>${TL('Bilinmeyen hiragana', 'Unknown hiragana')}:</b> <span class="jp">${unk('h')}</span></p><p><b>${TL('Bilinmeyen katakana', 'Unknown katakana')}:</b> <span class="jp">${unk('k')}</span></p>${(last.unknown && (last.unknown.h.length || last.unknown.k.length)) ? `<button class="btn pri" id="t-train">${TL('Eksik kanaları çalış', 'Practise the missing kana')}</button> ` : ''}<button class="btn" id="t-copy">${TL('Sonucu kopyala', 'Copy result')}</button>` : ''}`;
  },
  bind() {
    const c = $('#t-copy'); if (c) c.onclick = () => { const t = A.S.tests.filter(x => x.type === 'tespit').slice(-1)[0]; A.copyText(`Kana tespiti — ${t.date}: ${t.score}/${t.total}\nBilinmeyen hiragana: ${(t.unknown.h || []).join(' ') || 'yok'}\nBilinmeyen katakana: ${(t.unknown.k || []).join(' ') || 'yok'}`); };
    const tr = $('#t-train'); if (tr) tr.onclick = () => A.kanaTrain();
    $('#t-go').onclick = () => {
      // uyarlanabilir: her satırdan 1 karakter; yanlışsa satırın kalanı; ilk 5'i bilinmeyen alfabe atlanır
      const groups = sc => { const g = {}; KANA[sc].forEach(id => { const k = ITEM[id].set; (g[k] = g[k] || []).push(id); }); return g; };
      const G = { h: groups('h'), k: groups('k') }, probe = {}, cut = { h: false, k: false }, seen = { h: 0, k: 0 }, miss = { h: 0, k: 0 };
      const mk = id => Object.assign(A.qKana(id, 'type'), { sayAfter: false, sc: ITEM[id].script, grp: ITEM[id].set });
      const first = sc => shuffle(Object.keys(G[sc]).map(k => { const id = shuffle(G[sc][k])[0]; probe[id] = 1; return mk(id); }));
      const qs = [...first('h'), ...first('k')];
      A.startSession(qs, { title: TL('Kana tespiti', 'Kana check'), mode: 'exam', srs: false, autoSpeak: false, back: '#kana-tespit', doneLabel: TL('Sonuca dön', 'Back to the result'),
        onAnswer: (p, ok, s) => {
          if (!p.sc) return;
          seen[p.sc]++; if (!ok) miss[p.sc]++;
          if (seen[p.sc] === 5 && miss[p.sc] === 5) { cut[p.sc] = true; s.qs = s.qs.slice(0, s.i + 1).concat(s.qs.slice(s.i + 1).filter(q => q.sc !== p.sc)); return; }
          if (!ok && probe[p.id]) { const rest = (p.grp === 'dak' || p.grp === 'yoon' ? shuffle(G[p.sc][p.grp]).slice(0, 6) : G[p.sc][p.grp]).filter(id => id !== p.id); s.qs.splice(s.i + 1, 0, ...rest.map(mk)); }
        },
        onDone: r => {
          const res = { type: 'tespit', date: today(), unknown: { h: [], k: [] }, all: { h: cut.h, k: cut.k }, score: r.ok, total: r.n };
          for (const x of r.res) { if (!x.p.id) continue; const it = A.S.items[x.p.id] || { b: 0, n: 0, e: 0 }; it.n = (it.n || 0) + 1; if (x.ok) { it.b = Math.max(it.b || 0, 3); it.due = A.addDays(today(), 4); } else { it.b = 1; it.e = (it.e || 0) + (x.given === '?' ? 0 : 1); it.due = today(); res.unknown[ITEM[x.p.id].script].push(ITEM[x.p.id].ch); } it.l = today(); A.S.items[x.p.id] = it; }
          ['h', 'k'].forEach(sc => { if (cut[sc]) res.unknown[sc] = KANA[sc].filter(id => !['dak', 'yoon'].includes(ITEM[id].set)).map(id => ITEM[id].ch); });
          A.S.tests.push(res); A.save();
          const line = sc => cut[sc] ? TL('hepsi — bu alfabeyi baştan öğrenmen önerilir', 'all of them — learn this script from the start') : (res.unknown[sc].join(' ') || TL('yok', 'none'));
          return { pass: !res.unknown.h.length && !res.unknown.k.length, html: `${(res.unknown.h.length || res.unknown.k.length) ? `<p class="c"><a class="btn pri" href="#kana-tespit">${TL('Eksik kanaları çalışmaya git', 'Go and practise the missing kana')}</a></p>` : ''}<p class="lead c">${TL('Bilinmeyen hiragana', 'Unknown hiragana')}: <span class="jp">${line('h')}</span><br>${TL('Bilinmeyen katakana', 'Unknown katakana')}: <span class="jp">${line('k')}</span></p>` };
        } });
    };
  }
};

V['kana-tespit'] = V.tespit;
/* Kana eğitimi: kana tespitinde bilinmeyen karakterlerle öğretici çalışma
   1) her karakter önce gösterilir (okunuş + ses + çizgi sırası), 2) tanıma (dinle-seç), 3) yazma (romaji ile) — yanlışlar tekrar sorulur */
A.kanaTrain = function () {
  const t = A.S.tests.filter(x => x.type === 'tespit').slice(-1)[0]; if (!t) return;
  const chars = [...(t.unknown.h || []), ...(t.unknown.k || [])];
  const ids = chars.map(c => (A.toH(c) === c ? 'h:' : 'k:') + c).filter(id => ITEM[id]).slice(0, 20);
  if (!ids.length) return A.toast('Eksik kana yok');
  let i = 0;
  const intro = () => {
    if (i >= ids.length) return drill();
    const it = ITEM[ids[i]];
    A.loadStrokes().then(() => {
      $('#view').innerHTML = `<div class="sess"><div class="shead"><a class="btn sm" href="#kana-tespit">✕</a><div class="bar"><i style="width:${i / ids.length * 100}%;background:var(--indigo)"></i></div><span class="muted">${i + 1}/${ids.length}</span></div>
      <p class="prompt"><b>Eksik kanalar</b> · tanış</p><div class="c"><div class="jp" style="font-size:72px">${esc(it.ch)}</div><p style="font-size:22px"><b>${esc(it.ro.join(' / '))}</b></p>${A.strokeSvg(it.ch)}</div>
      <div class="row c">${A.sayBtn(it.ch, 'Dinle')}<a class="btn" href="#yaz-${encodeURIComponent(it.ch)}" target="_blank" rel="noopener">✍ Yaz</a><button class="btn pri" id="kt-next">Sonraki →</button></div></div>`;
      A.bindSay($('#view')); A.speak(it.ch);
      $('#kt-next').onclick = () => { i++; intro(); };
    });
  };
  const drill = () => {
    const qs = shuffle(ids.flatMap(id => [A.qKana(id, 'listen'), A.qKana(id, 'type')]));
    A.startSession(qs, { title: 'Eksik kana çalışması', back: '#kana-tespit', doneLabel: 'Kana tespitine dön' });
  };
  intro();
};

/* ================= İLERLEME ================= */
V.ilerleme = {
  html() {
    const pr = A.n5Progress(), P = pr.parts;
    const days = [...Array(14)].map((_, k) => addDays(today(), k - 13)), mxM = Math.max(30, ...days.map(d => ((A.S.log[d] || {}).s || 0) / 60));
    const rates = [['g', 'Gramer'], ['v', 'Kelime'], ['k', 'Kanji'], ['kn', 'Kana'], ['rd', 'Okuma ve çeviri'], ['ls', 'Dinleme']].map(([k, t]) => [t, A.areaRate(k), A.areaRate(k, 7)]);
    const weekTot = days.slice(-7).reduce((a, d) => a + ((A.S.log[d] || {}).s || 0), 0);
    const errs = Object.entries(A.S.items).filter(([id, i]) => ITEM[id] && i.e > 0).sort((a, b) => b[1].e - a[1].e).slice(0, 15);
    const lab = id => { const it = ITEM[id]; return it.kind === 'word' ? it.w : it.kind === 'gram' ? 'Ders ' + it.les + ' sorusu' : it.ch; };
    return `<h2>İlerleme</h2>
    <div class="card"><div class="row between"><b>JLPT N5 tamamlanma: %${pr.pct}</b>${pr.complete ? '<span class="pill green">N5 tamamlandı</span>' : ''}</div>${pctBar(pr.pct)}
     <table class="ptable"><tbody>${[['Dersler (mini sınav ≥%80)', P.lessons], ['Haftalık sınavlar', P.weeks], ['Kelime (kutu 3+)', P.vocab], ['Kanji (kutu 3+)', P.kanji], ['Deneme sınavı (108/180 hedef)', P.mock]].map(([t, p]) => `<tr><td>${t}</td><td class="num">${p.done}/${p.total}</td><td style="width:40%">${pctBar(p.done / p.total * 100, 'var(--indigo)')}</td><td class="num muted">ağırlık %${p.w}</td></tr>`).join('')}</tbody></table>
     <p class="muted sm">N5 tamamlandı sayılması için: 36 ders + 12 haftalık sınav geçilmeli, deneme sınavı uygulama ölçütüyle geçilmeli ve kelime/kanjinin en az %70'i kutu 3+ olmalı.</p></div>
    <h3>Alan başarıları</h3><table><thead><tr><th>Alan</th><th class="num">Tüm zamanlar</th><th class="num">Son 7 gün</th><th class="num">Soru</th></tr></thead><tbody>${rates.map(([t, a, b]) => `<tr><td>${t}</td><td class="num">${a.pct === null ? '—' : '%' + a.pct}</td><td class="num">${b.pct === null ? '—' : '%' + b.pct}</td><td class="num">${a.n}</td></tr>`).join('')}</tbody></table>
    <h3>Çalışma süresi · son 14 gün</h3><p class="muted sm">Son 7 gün toplam: ${fmtMin(weekTot)} · günlük hedef ${A.S.settings.minutes} dk</p>
    <div class="chart">${days.map(d => { const L = A.S.log[d] || {}; const m = Math.round((L.s || 0) / 60); return `<div title="${d}: ${m} dk, ${L.r || 0} soru"><span>${m || ''}</span><i style="height:${m / mxM * 100}%"></i></div>`; }).join('')}</div>
    <div class="chartx">${days.map(d => `<span>${d.slice(8)}</span>`).join('')}</div>
    ${LEG}<div class="grid2"><div><h3>Hiragana</h3>${kanaGrid('h')}</div><div><h3>Katakana</h3>${kanaGrid('k')}</div></div>
    <h3>En çok yanlış yapılanlar</h3>${errs.length ? `<div class="row">${errs.map(([id, i]) => `<span class="pill" style="font-size:15px"><span class="jp">${esc(lab(id))}</span> ×${i.e}</span>`).join('')}</div>` : '<p class="muted">Henüz yok.</p>'}
    <h3>Claude ile paylaş ve yedekle</h3><p class="muted">Özeti Claude sohbetine yapıştırırsan klasördeki ilerleme dosyalarını güncellerim. Yedek, tüm ilerlemeni metin olarak saklar.</p>
    <div class="row"><button class="btn ind" id="p-sum">Özeti kopyala</button><button class="btn" id="p-exp">Yedeği kopyala</button><button class="btn" id="p-imp">Yedekten geri yükle</button></div>
    <div id="impbox" hidden><textarea id="impta" placeholder="Yedek metnini buraya yapıştır"></textarea><div class="row"><button class="btn pri" id="imp-ok">Geri yükle (mevcut ilerlemenin yerine geçer)</button></div></div>
    <h3>Sıfırla</h3><div class="row"><button class="btn" id="rst">Tüm ilerlemeyi sil</button><span id="rst2" hidden><button class="btn pri" id="rst-ok">Evet, kalıcı olarak sil</button> <button class="btn" id="rst-no">Vazgeç</button></span></div>`;
  },
  bind() {
    $$('[data-kana]').forEach(b => b.onclick = () => A.speak(b.dataset.kana));
    $('#p-sum').onclick = () => A.copyText(summaryText());
    $('#p-exp').onclick = () => A.copyText(JSON.stringify(A.S));
    $('#p-imp').onclick = () => { $('#impbox').hidden = false; $('#impta').focus(); };
    $('#imp-ok').onclick = () => { try { const o = JSON.parse($('#impta').value); if (!o || !o.v || typeof o.items !== 'object') throw 0; A.S = A.migrate(o); A.save(); A.route(); A.toast('Yedek geri yüklendi'); } catch (e) { A.toast('Bu metin geçerli bir yedek değil'); } };
    $('#rst').onclick = () => { $('#rst2').hidden = false; }; $('#rst-no').onclick = () => { $('#rst2').hidden = true; };
    $('#rst-ok').onclick = () => { A.S = A.blank(); A.save(); A.route(); A.toast('İlerleme silindi'); };
  }
};
function summaryText() {
  const pr = A.n5Progress(), i = A.currentDay(), lv = A.lv();
  const r = k => { const a = A.areaRate(k); return a.pct === null ? '—' : '%' + a.pct + ' (' + a.n + ')'; };
  const failed = N5.lessonOrder.filter(id => lv.les[id] && !lv.les[id].pass).map(id => `${id} (%${lv.les[id].best})`).join(', ') || '—';
  const errs = Object.entries(A.S.items).filter(([id, x]) => ITEM[id] && x.e > 0).sort((a, b) => b[1].e - a[1].e).slice(0, 15).map(([id, x]) => (ITEM[id].w || ITEM[id].ch || id) + '×' + x.e).join(', ') || '—';
  const week = [...Array(7)].map((_, k) => addDays(today(), k - 6)).reduce((a, d) => a + ((A.S.log[d] || {}).s || 0), 0);
  return `Ronin Gakuen — Japonca ilerleme özeti (${today()})
Seviye: JLPT N5 · tamamlanma %${pr.pct}
Program günü: ${i + 1}/${PLAN.length} — ${A.dayTitle(PLAN[i])}
Geçilen dersler: ${pr.parts.lessons.done}/36 · haftalık sınavlar: ${pr.parts.weeks.done}/12 · deneme: ${(lv.mock || []).length ? (lv.mock.slice(-1)[0].total === null ? 'dinlemesiz' : lv.mock.slice(-1)[0].total + '/180') : '—'}
Öğrenilen kelime: ${pr.parts.vocab.done}/${pr.parts.vocab.total} · kanji: ${pr.parts.kanji.done}/${pr.parts.kanji.total}
Başarı — gramer ${r('g')}, kelime ${r('v')}, kanji ${r('k')}, kana ${r('kn')}, okuma ${r('rd')}, dinleme ${r('ls')}
Son 7 gün çalışma: ${fmtMin(week)} · seri ${A.streak()} gün · tekrar bekleyen ${A.dueIds().length}
Geçilemeyen dersler: ${failed}
En çok yanlış: ${errs}`;
}

/* ================= SEVİYELER ================= */
V.seviyeler = {
  html() {
    const pr = A.n5Progress();
    return `<h2>JLPT seviyeleri</h2><p class="lead">Her seviyenin ilerlemesi ayrı tutulur. N4 ve üstü, N5 tamamlanınca aktif eğitim seviyesi olarak açılır. Kanji ve kelime sayıları yaygın kullanılan tahminlerdir; JLPT resmî liste yayımlamaz.</p>
    <div class="grid">${A.LEVELS.map(L => { const active = L.id === 'N5', open = active || pr.complete; return `<div class="card lvcard ${active ? 'active' : ''} ${open ? '' : 'locked'}"><div class="row between"><b style="font-size:22px">${L.id}</b>${active ? `<span class="pill green">aktif · %${pr.pct}</span>` : `<span class="pill">${open ? 'içerik hazırlanıyor' : '🔒 N5 sonrası'}</span>`}</div>
      <p>${esc(L.desc)}</p><p class="muted sm">Kanji ${L.kanji} · kelime ${L.vocab} (kümülatif, yaklaşık)</p><p class="sm"><b>Başlıca konular:</b> ${L.topics.map(esc).join(' · ')}</p>
      ${active ? link('#program', 'Programa git', 'pri sm') : `<p class="muted sm">${open ? 'N5 tamamlandı. Bu seviyenin dersleri aynı yapıyla eklenecek: Claude sohbetinde "N4 içeriğini hazırla" de.' : 'Görüntülenebilir; N5 bitince açılır.'}</p>`}</div>`; }).join('')}</div>`;
  }
};

/* ================= AYARLAR ================= */
V.ayarlar = {
  html() {
    const s = A.S.settings;
    return `<h2>Ayarlar</h2>
    <div class="card"><h3>Günlük çalışma süresi</h3><p class="muted">Günün programındaki bloklar bu süreye göre ölçeklenir (varsayılan 30 dk).</p>
     <div class="row">${[15, 30, 45, 60, 90, 120].map(m => `<label class="chk"><input type="radio" name="min" value="${m}" ${s.minutes === m ? 'checked' : ''}>${m} dk</label>`).join('')}</div></div>
    <div class="card"><h3>Furigana</h3><label class="chk"><input type="checkbox" id="furi" ${s.furigana ? 'checked' : ''}>Kanjilerin üstünde okunuşu göster</label><p class="muted sm">Kapatınca okunuşlar gizlenir; kanji okumanı sınamak için kullan.</p></div>
    <div class="card"><h3>Ses</h3><p class="sm">${esc(A.audioLabel())}</p><p class="muted sm">Japonca sesler VOICEVOX ile üretilmiş dosyalardır; dosyası olmayan metinlerde cihazının Japonca sesi kullanılır.</p>
     <div class="row"><button class="btn" data-say="こんにちは。にほんごの べんきょうを がんばりましょう。">🔊 Sesi dene</button><button class="btn" data-say-slow="こんにちは。にほんごの べんきょうを がんばりましょう。">🐢 Yavaş dene</button></div>
     <label class="chk"><input type="checkbox" id="slowdef" ${s.slow ? 'checked' : ''}>Sesleri varsayılan olarak yavaş çal (%70 hız, ses perdesi korunur)</label>
     <h4>Çevrimdışı ses paketleri</h4><p class="muted sm">İndirilen paketler internet yokken de çalar. Paketler bu cihazın önbelleğinde tutulur.</p><div id="packs" class="stack"><p class="muted sm">Yükleniyor…</p></div>
     <p class="muted sm">Ses kredisi: ${esc(A.AUDIO_CREDIT)} (VOICEVOX kullanım şartları gereği).</p></div>
    <div class="card"><h3>Program günü</h3><p class="muted">Şu an: ${A.currentDay() + 1}. gün. Dilersen programda başka bir güne geç (ör. kana haftasını atlamak için). Dersleri ve sınavları geçmeden N5 tamamlanmaz.</p>
     <div class="row"><select id="dsel">${PLAN.map((p, i) => `<option value="${i}" ${i === A.lv().cur ? 'selected' : ''}>${i + 1}. gün — ${esc(A.dayTitle(p))}</option>`).join('')}</select><button class="btn" id="dgo">Bu güne geç</button></div></div>
    <div class="card"><h3>Bu uygulama hakkında</h3><p class="sm">Kelime listesi: Open Anki JLPT Decks (MIT) · Kanji okunuşları: KANJIDIC/EDRDG (kanji-data, D. Gouveia) · Çizgi sırası: KanjiVG (CC BY-SA 3.0) · Sınav yapısı ve geçme puanları: jlpt.jp. JLPT resmî kelime/kanji/gramer listesi yayımlamaz; listeler eğitim amaçlıdır.</p></div>`;
  },
  bind() {
    $$('input[name=min]').forEach(r => r.onchange = () => { A.S.settings.minutes = +r.value; A.save(); A.toast('Kaydedildi'); });
    $('#furi').onchange = e => { A.S.settings.furigana = e.target.checked; A.save(); document.body.classList.toggle('nofuri', !e.target.checked); };
    $('#slowdef').onchange = e => { A.S.settings.slow = e.target.checked; A.save(); A.toast('Kaydedildi'); };
    A.renderPacks && A.renderPacks($('#packs'));
    $('#dgo').onclick = () => { const lv = A.lv(); lv.cur = +$('#dsel').value; lv.days[lv.cur] = lv.days[lv.cur] || { start: today(), b: {} }; A.save(); A.toast('Program günü değişti'); location.hash = '#bugun'; };
  }
};

/* ================= BAŞLAT ================= */
// Hesap sistemi açıksa önce oturum durumu öğrenilir (giriş ekranı / doğru kullanıcının ilerlemesi), sonra çizilir.
let started = false;
const start = () => { if (started) return; started = true; A.route(); };
if (A.accountsOn) { window.addEventListener('rg-auth-ready', start, { once: true }); setTimeout(start, 6000); } else start();
A.initCloud(() => { if (!A.sess) A.route(); });
document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && !A.sess && await A.pullCloud()) { A.route(); A.toast('Diğer cihazdaki ilerleme yüklendi'); } });
try { speechSynthesis.onvoiceschanged = () => { const had = A.canSpeak(); try { A.audio.kind = speechSynthesis.getVoices().some(v => /^ja/i.test(v.lang)) ? 'cihaz' : A.audio.kind; } catch (e) { } if (!A.sess && !had) A.route(); }; } catch (e) { }
(async () => {
  const C = window.claude; if (!C || !C.use) return;
  try { const t = await C.use('tts'); if (t) { A.setTts(t); if (!A.sess) A.route(); } } catch (e) { }
  try { A.sampleOk = !!(await C.use('sample')); } catch (e) { }
  try { const d = await C.use('desktop'); if (d && d.install) { const st = await d.install.state(); const b = $('#install'); if (st === 'available') { b.hidden = false; b.onclick = async () => { try { await d.install.request(); } catch (e) { A.toast('Kurulum başlatılamadı'); } }; } else if (st === 'installed' && d.install.open) { b.hidden = false; b.textContent = 'Masaüstü uygulamasında aç'; b.onclick = () => { try { d.install.open(); } catch (e) { } }; } } } catch (e) { }
})();
})();
