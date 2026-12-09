/* Ronin Gakuen — öğrenme yolu (Duolingo tarzı): Bölüm (N5…N1) → Ünite → duraklar.
   Duraklar var olan içeriği kullanır: dersler, okuma ve dinleme dersleri, okuma kütüphanesi, haftalık/seviye sınavları;
   kanji ve kelime durakları seviye listelerinden (kanji sıklığına göre, kelimeler o kanjileri içerenlerden) oluşturulur.
   Kayıt: A.S.path = { n: {durakId: {p, d}}, open: {N4: true} }. Duraklar sırayla açılır; önceden yapılmış işler tamamlanmış sayılır. */
(function () {
const A = window.APP, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const today = () => new Date().toLocaleDateString('sv-SE');
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const SEC = { N5: ['Temeller', 'Foundations'], N4: ['Günlük yaşam', 'Everyday life'], N3: ['Ara seviye', 'Intermediate'], N2: ['İleri seviye', 'Upper intermediate'], N1: ['Ustalık', 'Mastery'] };
const ICON = { ders: '📘', kelime: '💬', kanji: '字', okuma: '📖', okux: '📰', dinleme: '🎧', sinav: '🏆', tekrar: '🔁', deneme: '🏯' };
const PASS = 70, PER_Q = 22;
const st = () => { const S = A.S; S.path = S.path || {}; S.path.n = S.path.n || {}; S.path.open = S.path.open || {}; return S.path; };
const lvS = L => (A.S.lv && A.S.lv[L]) || {};
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pDone = id => { const r = st().n[id]; return !!(r && r.p >= PASS); };

/* ---------- yolun kurulması ---------- */
const CACHE = {};
function buildN5() {
  const N5 = A.N5, units = [], rx = A.readXList ? A.readXList('N5') : [];
  const rxPer = Math.ceil(rx.length / 12);
  for (let w = 1; w <= 12; w++) {
    const les = A.weekLessons(w), R = Object.values(N5.reading).find(x => x.w === w), D = Object.values(N5.listening).find(x => x.w === w);
    const words = les.flatMap(l => l.words).filter(id => A.ITEM[id]), kanji = les.flatMap(l => l.kanji).map(k => 'kj:' + k).filter(id => A.ITEM[id]);
    const n = [];
    const ders = l => ({ id: `N5:ders:${l.id}`, t: 'ders', title: `${T('Ders', 'Lesson')} ${l.id}: ${l.title}`, href: '#ders-' + l.id.replace('.', '-'), done: () => A.lessonPassed(l.id) });
    if (les[0]) n.push(ders(les[0]));
    const wc = chunk(words, Math.max(12, Math.ceil(words.length / 3)));
    if (wc[0]) n.push({ id: `N5:kelime:${w}a`, t: 'kelime', title: T(`${w}. hafta kelimeleri (1)`, `Week ${w} words (1)`), items: wc[0] });
    if (les[1]) n.push(ders(les[1]));
    if (R) n.push({ id: `N5:okuma:${R.id}`, t: 'okuma', title: `${T('Okuma', 'Reading')}: ${R.title}`, href: '#okuma-' + R.id.toLowerCase(), done: () => A.readingDone(R.id) });
    if (kanji.length) n.push({ id: `N5:kanji:${w}`, t: 'kanji', title: T(`${w}. hafta kanjileri`, `Week ${w} kanji`) + ` · ${kanji.map(id => id.slice(3)).join(' ')}`, items: kanji });
    if (les[2]) n.push(ders(les[2]));
    if (wc[1]) n.push({ id: `N5:kelime:${w}b`, t: 'kelime', title: T(`${w}. hafta kelimeleri (2)`, `Week ${w} words (2)`), items: wc[1] });
    if (D) n.push({ id: `N5:dinleme:${D.id}`, t: 'dinleme', title: `${T('Dinleme', 'Listening')}: ${D.title}`, href: '#dinleme-' + D.id.toLowerCase(), done: () => A.listenDone(D.id) });
    rx.slice((w - 1) * rxPer, w * rxPer).forEach(x => n.push({ id: `N5:okux:${x.id}`, t: 'okux', title: `${T('Okuma kütüphanesi', 'Reading library')}: ${x.title}`, href: '#okux-' + x.id, done: () => !!(A.S.rx || {})[x.id] }));
    if (wc[2]) n.push({ id: `N5:kelime:${w}c`, t: 'kelime', title: T(`${w}. hafta kelimeleri (3)`, `Week ${w} words (3)`), items: wc[2].concat(wc.slice(3).flat()) });
    n.push({ id: `N5:sinav:${w}`, t: 'sinav', title: T(`${w}. hafta sınavı`, `Week ${w} exam`), href: '#hafta-' + w, done: () => A.weekPassed(w), check: true });
    units.push({ title: R ? R.title : T(`${w}. hafta`, `Week ${w}`), sub: les.map(l => l.title).join(' · '), nodes: n });
  }
  units[units.length - 1].nodes.push({ id: 'N5:deneme', t: 'deneme', title: T('N5 deneme sınavı', 'N5 practice exam'), href: '#deneme', done: () => (A.lv().mock || []).some(m => (m.pct || 0) >= 60), check: true });
  return units;
}
function buildLv(L) {
  const D = JD.lv[L], S = lvS(L), units = [], U = D.units.length;
  const lo = L.toLowerCase(), rx = A.readXList ? A.readXList(L) : [];
  const kPer = clamp(Math.ceil(D.kanji.length / (U * 2)), 6, 12), wPer = clamp(Math.ceil(D.vocab.length / (U * 2)), 8, 15);
  const kan = D.kanji.slice().sort((a, b) => (a.freq || 9999) - (b.freq || 9999)).map(k => 'kj:' + k.k).filter(id => A.ITEM[id]);
  const used = new Set(), okW = v => v && A.ITEM[v.id] && !/^〜|〜$/.test(v.w);
  const vmap = {}; D.vocab.forEach(v => vmap[v.id] = v);
  let vi = 0;
  const nextWords = (kids, n) => {
    const out = [];
    for (const id of kids) for (const wid of ((D.kanji.find(k => 'kj:' + k.k === id) || {}).ws || [])) { const v = vmap[wid]; if (out.length < n && okW(v) && !used.has(v.id)) { used.add(v.id); out.push(v.id); } }
    while (out.length < n && vi < D.vocab.length) { const v = D.vocab[vi++]; if (okW(v) && !used.has(v.id)) { used.add(v.id); out.push(v.id); } }
    return out;
  };
  const rxPer = Math.min(2, Math.ceil(rx.length / U));
  D.units.forEach((u, ui) => {
    const n = [], ks = kan.slice(ui * kPer * 2, (ui + 1) * kPer * 2), kc = chunk(ks, kPer);
    const wa = nextWords(kc[0] || [], wPer), wb = nextWords(kc[1] || [], wPer);
    const ders = l => ({ id: `${L}:ders:${l.id}`, t: 'ders', title: `${T('Ders', 'Lesson')}: ${l.title}`, href: `#lv-${lo}-ders-${l.id}`, done: () => !!((lvS(L).les || {})[l.id] && lvS(L).les[l.id].p >= 80) });
    const extra = [];
    if (kc[0]) extra.push({ id: `${L}:kanji:${ui}a`, t: 'kanji', title: `${T('Kanji', 'Kanji')}: ${kc[0].map(id => id.slice(3)).join(' ')}`, items: kc[0] });
    if (wa.length) extra.push({ id: `${L}:kelime:${ui}a`, t: 'kelime', title: T(`Kelimeler (${ui + 1}A)`, `Words (${ui + 1}A)`), items: wa });
    const lst = (D.listen || [])[ui];
    if (lst) extra.push({ id: `${L}:dinleme:${lst.id}`, t: 'dinleme', title: `${T('Dinleme', 'Listening')}: ${lst.title}`, href: `#lv-${lo}-dinle-${lst.id}`, done: () => !!(lvS(L).ls || {})[lst.id] });
    rx.slice(ui * rxPer, (ui + 1) * rxPer).forEach(x => extra.push({ id: `${L}:okux:${x.id}`, t: 'okux', title: `${T('Okuma', 'Reading')}: ${x.title}`, href: '#okux-' + x.id, done: () => !!(A.S.rx || {})[x.id] }));
    if (kc[1]) extra.push({ id: `${L}:kanji:${ui}b`, t: 'kanji', title: `${T('Kanji', 'Kanji')}: ${kc[1].map(id => id.slice(3)).join(' ')}`, items: kc[1] });
    if (wb.length) extra.push({ id: `${L}:kelime:${ui}b`, t: 'kelime', title: T(`Kelimeler (${ui + 1}B)`, `Words (${ui + 1}B)`), items: wb });
    if (ui === U - 1) (D.read || []).forEach(r => extra.push({ id: `${L}:okuma:${r.id}`, t: 'okuma', title: `${T('Uzun okuma', 'Long reading')}: ${r.title}`, href: `#lv-${lo}-oku-${r.id}`, done: () => !!(lvS(L).rd || {})[r.id] }));
    // dersleri diğer duraklarla sırayla karıştır
    const les = u.lessons.map(ders), step = Math.max(1, Math.ceil(extra.length / Math.max(1, les.length)));
    les.forEach((d, i) => { n.push(d); n.push(...extra.slice(i * step, (i + 1) * step)); });
    n.push(...extra.slice(les.length * step));
    n.push({ id: `${L}:tekrar:${ui}`, t: 'tekrar', title: T(`${ui + 1}. ünite tekrarı`, `Unit ${ui + 1} review`), items: [...ks, ...wa, ...wb], check: true });
    units.push({ title: u.title, sub: u.goal || '', nodes: n });
  });
  units[units.length - 1].nodes.push({ id: `${L}:deneme`, t: 'deneme', title: T(`${L} deneme sınavı`, `${L} practice exam`), href: `#lv-${lo}-sinav`, done: () => (lvS(L).mock || []).some(m => (m.pct || 0) >= 60) || (lvS(L).jmock || []).some(m => m.passed), check: true });
  return units;
}
function section(L) {
  if (L !== 'N5' && !(JD.lv && JD.lv[L])) return null;
  if (!CACHE[L]) CACHE[L] = L === 'N5' ? buildN5() : buildLv(L);
  return CACHE[L];
}
const isDone = n => (n.done ? n.done() : false) || pDone(n.id);
const flat = units => units.flatMap((u, ui) => u.nodes.map(n => Object.assign(n, { ui })));
function secDone(L) { const u = section(L); return !!u && flat(u).every(isDone); }
function secOpen(L) {
  const i = LEVELS.indexOf(L); if (i === 0) return true;
  if (st().open[L] || A.activeLevel() === L) return true;
  const s = lvS(L); if (Object.keys(s.les || {}).length || (s.mock || []).length) return true;
  return secDone(LEVELS[i - 1]);
}
// her düğümün durumu: done | cur | open | lock
function states(L) {
  const units = section(L); if (!units) return null;
  const nodes = flat(units), open = secOpen(L); let cur = -1;
  const out = nodes.map((n, i) => { const d = isDone(n); if (!d && cur < 0 && open) cur = i; return d ? 'done' : 'lock'; });
  if (cur >= 0) { out[cur] = 'cur'; }
  return { units, nodes, s: out, cur };
}
A.pathStatus = L => { const x = states(L); if (!x) return null; const d = x.s.filter(s => s === 'done').length; return { done: d, total: x.nodes.length, cur: x.cur >= 0 ? x.nodes[x.cur] : null, unit: x.cur >= 0 ? x.nodes[x.cur].ui : x.units.length - 1 }; };

/* ---------- alıştırma durakları (kanji / kelime / tekrar) ---------- */
function pickQ(items) {
  const weak = items.filter(id => (A.box ? A.box(id) : 0) < 3), rest = items.filter(id => !weak.includes(id));
  return [...weak.sort(() => Math.random() - .5), ...rest.sort(() => Math.random() - .5)].slice(0, PER_Q);
}
function qOf(id) {
  const it = A.ITEM[id]; if (!it) return null;
  if (it.kind === 'kanji') return A.qKanji(id, Math.random() < .55 ? 'mean' : 'read');
  return A.qWord(id, ['jp2tr', 'tr2jp', 'listen', 'jp2tr'][Math.floor(Math.random() * 4)]);
}
function intro(node, L) {
  const items = node.items.filter(id => A.ITEM[id]);
  const card = id => { const it = A.ITEM[id]; if (it.kind === 'kanji') return `<div class="pi"><span class="jp big" lang="ja">${esc(it.ch)}</span><b>${esc(String(it.tr || '').split(/[;,]/).slice(0, 2).join(','))}</b><small class="jp" lang="ja">${esc([...(it.on || []).slice(0, 2), ...(it.kun || []).slice(0, 2)].join('・'))}</small></div>`;
    return `<div class="pi"><span class="jp big" lang="ja">${A.fmt(it.w && it.r && it.w !== it.r ? `{${it.w}|${it.r}}` : (it.w || ''))}</span><b>${esc(it.tr)}</b>${A.sayBtn ? A.sayBtn(it.r || it.w) : ''}</div>`; };
  $('#view').innerHTML = `<div class="pintro"><div class="crumbs"><a href="#yol">${T('Yol', 'Path')}</a> › ${esc(node.title)}</div>
   <section class="hero"><div><div class="lvl-tag">${L} · ${ICON[node.t]} ${node.t === 'kanji' ? T('Kanji', 'Kanji') : node.t === 'tekrar' ? T('Ünite tekrarı', 'Unit review') : T('Kelime', 'Words')}</div><h2>${esc(node.title)}</h2>
   <p class="lead">${node.t === 'tekrar' ? T(`Ünitenin kanji ve kelimelerinden ${Math.min(PER_Q, items.length)} soru. Geçmek için %${PASS}.`, `${Math.min(PER_Q, items.length)} questions from this unit's kanji and words. Pass mark ${PASS}%.`) : T(`Önce kartlara göz at, sonra ${Math.min(PER_Q, items.length)} soruluk alıştırmayı yap. Geçmek için %${PASS}.`, `Look over the cards, then take the ${Math.min(PER_Q, items.length)}-question practice. Pass mark ${PASS}%.`)}</p>
   <div class="row hero-acts"><button class="btn pri" id="p-go">${T('Alıştırmaya başla', 'Start practice')}</button><a class="btn" href="#yol">${T('Yola dön', 'Back to path')}</a></div></div></section>
   ${node.t === 'tekrar' ? '' : `<div class="pgrid">${items.map(card).join('')}</div>`}</div>`;
  A.bindSay && A.bindSay($('#view')); window.scrollTo(0, 0);
  $('#p-go').onclick = () => A.startSession(pickQ(items).map(qOf), {
    title: node.title, back: '#yol', doneLabel: T('Yola dön', 'Back to path'),
    onDone: r => { const o = st().n[node.id]; st().n[node.id] = { p: Math.max(r.pct, (o && o.p) || 0), d: today() }; A.save(); const ok = r.pct >= PASS; return { pass: ok, html: `<p class="lead c">${ok ? T('Durak tamamlandı! Yolda bir sonraki durak açıldı.', 'Stop complete! The next stop on the path is open.') : T(`Geçmek için %${PASS} gerekiyor. Kartlara bir daha bak ve tekrar dene.`, `You need ${PASS}% to pass. Review the cards and try again.`)}</p>` }; }
  });
}

/* ---------- görünüm ---------- */
const X = [0, 52, 78, 52, 0, -52, -78, -52];
let expanded = null;
function nodeHtml(n, s, i) {
  const off = X[i % X.length];
  return `<div class="pn-row" style="--x:${off}px"><button type="button" class="pn ${s} t-${n.t} ${n.check ? 'chk' : ''}" data-i="${i}" aria-label="${esc(n.title)} — ${s === 'done' ? T('tamamlandı', 'complete') : s === 'lock' ? T('kilitli', 'locked') : T('sıradaki', 'next')}">
   <span class="pn-ic" aria-hidden="true">${s === 'done' && !n.check ? '✓' : ICON[n.t]}</span></button>${s === 'cur' ? `<span class="pn-start" aria-hidden="true">${T('BAŞLA', 'START')}</span>` : ''}</div>`;
}
function secHtml(L, i) {
  const name = T(`${i + 1}. Bölüm`, `Section ${i + 1}`), ttl = T(...SEC[L]), open = secOpen(L);
  const x = states(L);
  const exp = expanded === L;
  if (!x) {
    const idx = (JD.lvIndex || {})[L] || {}, les = Object.values(lvS(L).les || {}).filter(r => r && r.p >= 80).length;
    return `<section class="psec ${open ? '' : 'locked'}" data-l="${L}"><div class="psec-h"><div><div class="lvl-tag">${name} · JLPT ${L}</div><h3>${esc(ttl)}</h3><p class="muted sm">${T(`${idx.les || '?'} ders · ${idx.kanji ? idx.kanji.length : '?'} kanji · ${idx.words || '?'} kelime`, `${idx.les || '?'} lessons · ${idx.kanji ? idx.kanji.length : '?'} kanji · ${idx.words || '?'} words`)}${les ? ` · ${T('geçilen ders', 'lessons passed')} ${les}` : ''}</p></div>
     <div class="psec-a"><button class="btn ${open ? 'pri' : ''}" data-load="${L}">${open ? T('Bölümü aç', 'Open section') : '🔒 ' + T('Göz at', 'Preview')}</button>${open ? '' : `<a class="btn sm" href="#lv-${L.toLowerCase()}-sinav">${T('Sınavla atla', 'Test out')}</a>`}</div></div></section>`;
  }
  const d = x.s.filter(s => s === 'done').length, pct = Math.round(d / x.nodes.length * 100);
  let k = 0;
  return `<section class="psec ${open ? '' : 'locked'} ${exp ? 'exp' : ''}" data-l="${L}"><div class="psec-h"><div><div class="lvl-tag">${name} · JLPT ${L}</div><h3>${esc(ttl)}</h3>
    <div class="bar"><i style="width:${pct}%"></i></div><p class="muted sm">${d}/${x.nodes.length} ${T('durak', 'stops')} · ${x.units.length} ${T('ünite', 'units')}${open ? '' : ' · 🔒 ' + T('önceki bölümü bitir ya da sınavla atla', 'finish the previous section or test out')}</p></div>
    <div class="psec-a"><button class="btn ${exp ? '' : 'pri'}" data-tog="${L}">${exp ? T('Kapat', 'Collapse') : (d ? T('Devam et', 'Continue') : T('Başla', 'Start'))}</button>${open ? '' : `<a class="btn sm" href="${L === 'N5' ? '#deneme' : `#lv-${L.toLowerCase()}-sinav`}">${T('Sınavla atla', 'Test out')}</a>`}</div></div>
    ${exp ? x.units.map((u, ui) => { const ns = u.nodes, ud = ns.filter(n => x.s[x.nodes.indexOf(n)] === 'done').length; return `<div class="punit" id="pu-${L}-${ui}"><div class="punit-h u${ui % 6}"><div><small>${name}, ${T(`${ui + 1}. Ünite`, `Unit ${ui + 1}`)}</small><b>${esc(u.title)}</b>${u.sub ? `<span>${esc(u.sub)}</span>` : ''}</div><span class="punit-c">${ud}/${ns.length}</span></div>
      <div class="ppath">${ns.map(n => { const gi = x.nodes.indexOf(n); return nodeHtml(n, x.s[gi], gi); }).join('')}</div></div>`; }).join('') : ''}
   </section>`;
}
V.yol = {
  html() {
    const act = A.activeLevel ? A.activeLevel() : 'N5';
    if (!expanded) { expanded = LEVELS.find(L => secOpen(L) && section(L) && !secDone(L) && (L === act || LEVELS.indexOf(L) >= LEVELS.indexOf(act))) || act; }
    const ps = A.pathStatus('N5');
    return `<section class="hero"><div><div class="lvl-tag">道 · ${T('öğrenme yolu', 'learning path')}</div><h2>${T('Yol', 'Path')}</h2>
      <p class="lead">${T('Bölüm bölüm, ünite ünite ilerle: her durak bir ders, okuma, dinleme ya da kısa bir alıştırmadır. Durakları sırayla tamamladıkça yenisi açılır; önceden yaptıkların zaten işaretli.', 'Advance section by section, unit by unit: each stop is a lesson, reading, listening or short practice. Finishing a stop opens the next; what you have already done is marked.')}</p></div>
      ${ps ? `<div class="ring" style="--p:${Math.round(ps.done / ps.total * 100)}"><b>${ps.done}</b><span>/${ps.total} N5</span></div>` : ''}</section>
     <p class="muted sm">${T('Kanji ve kelime durakları en sık kullanılan kanjilerden ve onları içeren kelimelerden seçilir; seviyenin tam listeleri Kanji ve Kelime sayfalarında.', 'Kanji and word stops use the most frequent kanji and words containing them; full level lists are on the Kanji and Words pages.')}</p>
     <div id="psecs">${LEVELS.map(secHtml).join('')}</div>`;
  },
  bind() {
    try { sessionStorage.removeItem('rgPath'); } catch (e) { }
    const re = () => { $('#psecs').innerHTML = LEVELS.map(secHtml).join(''); wire(); };
    const wire = () => {
      $$('[data-tog]').forEach(b => b.onclick = () => { const L = b.dataset.tog; expanded = expanded === L ? '' : L; re(); if (expanded) setTimeout(() => focusCur(L), 50); });
      $$('[data-load]').forEach(b => b.onclick = () => { const L = b.dataset.load; b.disabled = true; b.textContent = T('Yükleniyor…', 'Loading…'); A.loadLevel(L).then(() => { expanded = L; re(); setTimeout(() => focusCur(L), 50); }).catch(() => { b.disabled = false; A.toast(T('Bölüm yüklenemedi', 'Could not load section')); }); });
      $$('.pn').forEach(b => b.onclick = e => pop(b, e));
    };
    wire();
    const L = expanded;
    if (L && L !== 'N5' && !section(L) && A.loadLevel) A.loadLevel(L).then(() => { if (location.hash === '#yol') { re(); focusCur(L); } }).catch(() => { });
    else setTimeout(() => focusCur(L), 60);
  }
};
function focusCur(L) { const c = $(`.psec[data-l="${L}"] .pn.cur`) || $(`.psec[data-l="${L}"] .psec-h`); if (c) c.scrollIntoView({ block: 'center', behavior: A.S.settings.calm ? 'auto' : 'smooth' }); }
function pop(btn, e) {
  e.stopPropagation();
  const L = btn.closest('.psec').dataset.l, x = states(L), i = +btn.dataset.i, n = x.nodes[i], s = x.s[i];
  $$('.ppop').forEach(p => p.remove()); $$('.pn-row.popon').forEach(r => r.classList.remove('popon'));
  const p = document.createElement('div'); p.className = 'ppop ' + s;
  const kind = { ders: T('Ders', 'Lesson'), kelime: T('Kelime alıştırması', 'Word practice'), kanji: T('Kanji alıştırması', 'Kanji practice'), okuma: T('Okuma', 'Reading'), okux: T('Okuma metni', 'Reading text'), dinleme: T('Dinleme', 'Listening'), sinav: T('Haftalık sınav', 'Weekly exam'), tekrar: T('Ünite tekrarı', 'Unit review'), deneme: T('Seviye sınavı', 'Level exam') }[n.t];
  const r = st().n[n.id];
  p.innerHTML = `<small>${ICON[n.t]} ${kind}</small><b>${esc(n.title)}</b>${r ? `<span class="sm">${T('En iyi', 'Best')}: %${r.p}</span>` : ''}
   ${s === 'lock' ? `<span class="sm">${T('Önce önceki durakları tamamla.', 'Finish the previous stops first.')}</span><button class="btn sm" data-go>${T('Yine de aç', 'Open anyway')}</button>` : `<button class="btn ${s === 'cur' ? 'pri' : ''}" data-go>${s === 'done' ? T('Tekrar et', 'Practice again') : T('Başla', 'Start')}</button>`}`;
  btn.parentElement.appendChild(p); btn.parentElement.classList.add('popon');
  p.querySelector('[data-go]').onclick = () => {
    if (n.items) return intro(n, L);
    try { sessionStorage.setItem('rgPath', '1'); } catch (er) { }
    location.hash = n.href;
  };
  setTimeout(() => document.addEventListener('click', function h(ev) { if (!p.contains(ev.target)) { p.remove(); btn.parentElement.classList.remove('popon'); document.removeEventListener('click', h); } }), 0);
}
// yoldan açılan sayfalarda "Yola dön" düğmesi
function backChip() {
  let c = $('#pback'); let on = false; try { on = sessionStorage.getItem('rgPath') === '1'; } catch (e) { }
  const h = location.hash.slice(1);
  if (!on || h === 'yol' || A.sess) { if (c) c.remove(); return; }
  if (!c) { c = document.createElement('a'); c.id = 'pback'; c.href = '#yol'; document.body.appendChild(c); }
  c.innerHTML = `🗺 ${T('Yola dön', 'Back to path')}`;
}
window.addEventListener('hashchange', () => setTimeout(backChip, 50));
// Bugün sayfasına yol özeti
if (V.bugun) { const h0 = V.bugun.html; V.bugun.html = function (a) { const h = h0.call(this, a); try { const L = A.activeLevel ? A.activeLevel() : 'N5', ps = A.pathStatus(L); if (!ps || !ps.cur) return h; const sec = LEVELS.indexOf(L) + 1; return h.replace('</section>', `</section><a class="card ptoday" href="#yol"><span class="pn cur t-${ps.cur.t}"><span class="pn-ic">${ICON[ps.cur.t]}</span></span><span><small>${T(`${sec}. Bölüm, ${ps.unit + 1}. Ünite · yolda sıradaki`, `Section ${sec}, unit ${ps.unit + 1} · next on your path`)}</small><b>${esc(ps.cur.title)}</b></span><span class="btn pri sm">${T('Devam et', 'Continue')}</span></a>`); } catch (e) { return h; } }; }
if (A.lvViews && A.lvViews.today) { const t0 = A.lvViews.today; A.lvViews.today = L => { const h = t0(L); try { const ps = A.pathStatus(L); if (!ps || !ps.cur) return h; const sec = LEVELS.indexOf(L) + 1; return h.replace('</section>', `</section><a class="card ptoday" href="#yol"><span class="pn cur t-${ps.cur.t}"><span class="pn-ic">${ICON[ps.cur.t]}</span></span><span><small>${T(`${sec}. Bölüm, ${ps.unit + 1}. Ünite · yolda sıradaki`, `Section ${sec}, unit ${ps.unit + 1} · next on your path`)}</small><b>${esc(ps.cur.title)}</b></span><span class="btn pri sm">${T('Devam et', 'Continue')}</span></a>`); } catch (e) { return h; } }; }
A.pathInvalidate = () => { for (const k in CACHE) delete CACHE[k]; };
})();
