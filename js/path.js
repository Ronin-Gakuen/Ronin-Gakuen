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
// Bölümler: geleneksel dövüş sanatı eğitim aşamaları (入門 → 皆伝)
const SEC = {
  N5: ['入門', 'nyūmon', ['Kapıdan giriş', 'Entering the gate'], ['Okulun kapısından girersin: kana, temel cümleler ve ilk kanjiler.', 'You step through the school gate: kana, basic sentences and your first kanji.']],
  N4: ['稽古', 'keiko', ['Talim', 'Practice'], ['Her gün tekrarlanan talim: günlük konuşma ve temel dilbilgisinin tamamı.', 'Daily practice: everyday conversation and the rest of the core grammar.']],
  N3: ['修行', 'shugyō', ['Sınanma yolculuğu', 'Training journey'], ['Ronin yola çıkar: gerçek metinler, doğal hızda konuşmalar.', 'The ronin takes to the road: real texts, natural-speed speech.']],
  N2: ['免許', 'menkyo', ['Ustalık izni', 'License'], ['Ustanın verdiği izin: gazete, iş ve resmî dil.', "The master's license: newspapers, work and formal language."]],
  N1: ['皆伝', 'kaiden', ['Tam aktarım', 'Full transmission'], ['Okulun bütün bilgisi aktarılır: soyut, akademik ve edebî Japonca.', "The school's whole teaching is passed on: abstract, academic and literary Japanese."]]
};
// durak simgeleri: kanji (ders 文, kanji 字, kelime 語, okuma 読, dinleme 聴, sınav 試, tekrar 復, seviye sınavı 城)
const ICON = { ders: '文', kelime: '語', kanji: '字', okuma: '読', okux: '読', dinleme: '聴', sinav: '試', tekrar: '復', deneme: '城' };
const PASS = 70, PER_Q = 22;
const st = () => { const S = A.S; S.path = S.path || {}; S.path.n = S.path.n || {}; S.path.open = S.path.open || {}; return S.path; };
const lvS = L => (A.S.lv && A.S.lv[L]) || {};
const sampleW = ids => ids.slice(0, 3).map(id => (A.ITEM[id] || {}).w).filter(Boolean).join('・') + (ids.length > 3 ? '…' : '');
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pDone = id => { const r = st().n[id]; return !!(r && (r.c || r.p >= PASS)); };

/* ---------- yolun kurulması ---------- */
const CACHE = {};
function buildN5() {
  const N5 = A.N5, units = [], rx = A.readXList ? A.readXList('N5') : [];
  const rxPer = Math.ceil(rx.length / 12);
  for (let w = 1; w <= 12; w++) {
    const les = A.weekLessons(w), R = Object.values(N5.reading).find(x => x.w === w), D = Object.values(N5.listening).find(x => x.w === w);
    const words = les.flatMap(l => l.words).filter(id => A.ITEM[id]), kanji = les.flatMap(l => l.kanji).map(k => 'kj:' + k).filter(id => A.ITEM[id]);
    const n = [];
    const ders = l => ({ les: l, id: `N5:ders:${l.id}`, t: 'ders', title: `${T('Ders', 'Lesson')} ${l.id}: ${l.title}`, href: '#lesson-' + l.id.replace('.', '-'), done: () => A.lessonPassed(l.id) });
    if (les[0]) n.push(ders(les[0]));
    const wc = chunk(words, Math.max(12, Math.ceil(words.length / 3)));
    if (wc[0]) n.push({ id: `N5:kelime:${w}a`, t: 'kelime', title: T(`${w}. hafta kelimeleri (1/3)`, `Week ${w} words (1/3)`) + ': ' + sampleW(wc[0]), items: wc[0] });
    if (les[1]) n.push(ders(les[1]));
    if (R) n.push({ rd: R, id: `N5:okuma:${R.id}`, t: 'okuma', title: `${T('Okuma', 'Reading')}: ${R.title}`, href: '#reading-' + R.id.toLowerCase(), done: () => A.readingDone(R.id) });
    if (kanji.length) n.push({ id: `N5:kanji:${w}`, t: 'kanji', title: T(`${w}. hafta kanjileri`, `Week ${w} kanji`) + `: ${kanji.map(id => id.slice(3)).join(' ')}`, items: kanji });
    if (les[2]) n.push(ders(les[2]));
    if (wc[1]) n.push({ id: `N5:kelime:${w}b`, t: 'kelime', title: T(`${w}. hafta kelimeleri (2/3)`, `Week ${w} words (2/3)`) + ': ' + sampleW(wc[1]), items: wc[1] });
    if (D) n.push({ ls: D, id: `N5:dinleme:${D.id}`, t: 'dinleme', title: `${T('Dinleme', 'Listening')}: ${D.title}`, href: '#listening-' + D.id.toLowerCase(), done: () => A.listenDone(D.id) });
    rx.slice((w - 1) * rxPer, w * rxPer).forEach(x => n.push({ id: `N5:okux:${x.id}`, t: 'okux', title: `${T('Okuma kütüphanesi', 'Reading library')}: ${x.title}`, href: '#reading-' + x.id, done: () => !!(A.S.rx || {})[x.id] }));
    if (wc[2]) n.push({ id: `N5:kelime:${w}c`, t: 'kelime', title: T(`${w}. hafta kelimeleri (3/3)`, `Week ${w} words (3/3)`) + ': ' + sampleW(wc[2]), items: wc[2].concat(wc.slice(3).flat()) });
    n.push({ id: `N5:sinav:${w}`, t: 'sinav', title: T(`${w}. hafta sınavı`, `Week ${w} exam`), href: '#week-' + w, done: () => A.weekPassed(w), check: true });
    units.push({ title: R ? R.title : T(`${w}. hafta`, `Week ${w}`), sub: les.map(l => l.title).join(' · '), nodes: n });
  }
  units[units.length - 1].nodes.push({ id: 'N5:deneme', t: 'deneme', title: T('N5 deneme sınavı', 'N5 practice exam'), href: '#mock-exam', done: () => (A.lv().mock || []).some(m => (m.pct || 0) >= 60), check: true });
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
    const ders = l => ({ lvles: l, id: `${L}:ders:${l.id}`, t: 'ders', title: `${T('Ders', 'Lesson')}: ${l.title}`, href: `#lv-${lo}-lesson-${l.id}`, done: () => !!((lvS(L).les || {})[l.id] && lvS(L).les[l.id].p >= 80) });
    const extra = [];
    if (kc[0]) extra.push({ id: `${L}:kanji:${ui}a`, t: 'kanji', title: `${T('Kanji talimi', 'Kanji drill')}: ${kc[0].map(id => id.slice(3)).join(' ')}`, items: kc[0] });
    if (wa.length) extra.push({ id: `${L}:kelime:${ui}a`, t: 'kelime', title: T('Kelime talimi', 'Word drill') + ': ' + sampleW(wa), items: wa });
    const lst = (D.listen || [])[ui];
    if (lst) extra.push({ lvls: lst, id: `${L}:dinleme:${lst.id}`, t: 'dinleme', title: `${T('Dinleme', 'Listening')}: ${lst.title}`, href: `#lv-${lo}-listening-${lst.id}`, done: () => !!(lvS(L).ls || {})[lst.id] });
    rx.slice(ui * rxPer, (ui + 1) * rxPer).forEach(x => extra.push({ id: `${L}:okux:${x.id}`, t: 'okux', title: `${T('Okuma', 'Reading')}: ${x.title}`, href: '#reading-' + x.id, done: () => !!(A.S.rx || {})[x.id] }));
    if (kc[1]) extra.push({ id: `${L}:kanji:${ui}b`, t: 'kanji', title: `${T('Kanji talimi', 'Kanji drill')}: ${kc[1].map(id => id.slice(3)).join(' ')}`, items: kc[1] });
    if (wb.length) extra.push({ id: `${L}:kelime:${ui}b`, t: 'kelime', title: T('Kelime talimi', 'Word drill') + ': ' + sampleW(wb), items: wb });
    if (ui === U - 1) (D.read || []).forEach(r => extra.push({ id: `${L}:okuma:${r.id}`, t: 'okuma', title: `${T('Uzun okuma', 'Long reading')}: ${r.title}`, href: `#lv-${lo}-reading-${r.id}`, done: () => !!(lvS(L).rd || {})[r.id] }));
    // dersleri diğer duraklarla sırayla karıştır
    const les = u.lessons.map(ders), step = Math.max(1, Math.ceil(extra.length / Math.max(1, les.length)));
    les.forEach((d, i) => { n.push(d); n.push(...extra.slice(i * step, (i + 1) * step)); });
    n.push(...extra.slice(les.length * step));
    n.push({ id: `${L}:tekrar:${ui}`, t: 'tekrar', title: T(`${ui + 1}. ünite tekrarı`, `Unit ${ui + 1} review`), items: [...ks, ...wa, ...wb], check: true });
    units.push({ title: u.title, sub: u.goal || '', nodes: n });
  });
  units[units.length - 1].nodes.push({ id: `${L}:deneme`, t: 'deneme', title: T(`${L} deneme sınavı`, `${L} practice exam`), href: `#lv-${lo}-exam`, done: () => (lvS(L).mock || []).some(m => (m.pct || 0) >= 60) || (lvS(L).jmock || []).some(m => m.passed), check: true });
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
// Bölüm yalnız seviye açıksa aktif olur (js/learn.js A.levelUnlocked): önceki seviyenin yeterliliği, seviye tespiti
// ya da bu değişiklikten önce o seviyede kaydedilmiş ilerleme. Seviye seçicisi ya da "göz at" bölümü açmaz.
function secOpen(L) { return LEVELS.indexOf(L) === 0 || (A.levelUnlocked ? A.levelUnlocked(L) : false); }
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
// adımı doğrudan sorularla başlat (öğretme de sorularla yapılır)
const dojoable = n => !!(n.items || n.les || n.lvles || n.rd || n.ls || n.lvls);
function startStep(node) {
  const review = pDone(node.id) || (node.done && node.done());
  const qs = node.items ? A.dojoItems(node.items, review || node.t === 'tekrar')
    : node.les ? A.dojoN5Lesson(node.les) : node.lvles ? A.dojoLvLesson(node.lvles)
    : node.rd ? A.dojoN5Reading(node.rd) : node.ls ? A.dojoN5Listen(node.ls) : A.dojoLvListen(node.lvls);
  A.dojo(qs, { title: node.title, back: '#journey', onDone: r => { const o = st().n[node.id]; st().n[node.id] = { p: Math.max(r.pct, (o && o.p) || 0), c: 1, d: today() }; A.save(); return { html: `<p class="c">${T('Yolculukta sıradaki adım açıldı.', 'The next step of your journey is open.')}</p>` }; } });
}
A.pathStartStep = startStep;
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-pstart]'); if (!a) return; const x = states(a.dataset.pl); const n = x && x.nodes.find(z => z.id === a.dataset.pstart); if (!n) return; e.preventDefault(); startStep(n); });

/* ---------- görünüm ---------- */
const KIND = () => ({ ders: T('Ders', 'Lesson'), kelime: T('Kelime talimi', 'Word drill'), kanji: T('Kanji talimi', 'Kanji drill'), okuma: T('Okuma', 'Reading'), okux: T('Okuma metni', 'Reading text'), dinleme: T('Dinleme', 'Listening'), sinav: T('Haftalık sınav', 'Weekly exam'), tekrar: T('Ünite tekrarı', 'Unit review'), deneme: T('Seviye sınavı', 'Level exam') });
const KNUM = n => { const d = '〇一二三四五六七八九'; if (n <= 10) return n === 10 ? '十' : d[n]; if (n < 20) return '十' + d[n - 10]; return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : ''); };
const X = [0, 46, 70, 46, 0, -46, -70, -46];
let expanded = null; const openU = new Set(), closedU = new Set();
function nodeHtml(n, s, i) {
  const lab = `${esc(n.title)} — ${s === 'done' ? T('tamamlandı', 'complete') : s === 'lock' ? T('kilitli', 'locked') : T('sıradaki', 'next')}`;
  return `<div class="pn-row" style="--x:${X[i % X.length]}px"><button type="button" class="pn ${s} t-${n.t} ${n.check ? 'chk' : ''}" data-i="${i}" aria-label="${lab}" title="${esc(n.title)}"><span class="pn-ic" lang="ja" aria-hidden="true">${ICON[n.t]}</span></button>${s === 'cur' ? `<span class="pn-start" aria-hidden="true">${T('Başla', 'Start')}</span>` : ''}<span class="pn-cap ${s}" aria-hidden="true">${esc(String(n.title).replace(/^(Ders|Lesson) [\d.]+:\s*/, ''))}</span></div>`;
}
const secName = i => T(`${i + 1}. Bölüm`, `Section ${i + 1}`);
function secHead(L, i, open, body, act) {
  const S = SEC[L];
  return `<div class="psec-h"><div class="psec-seal" lang="ja" aria-hidden="true">${S[0]}</div><div class="psec-t"><small>${secName(i)} · JLPT ${L} · <span lang="ja">${S[0]}</span> <i>${S[1]}</i></small><h3>${esc(T(...S[2]))}</h3><p>${esc(T(...S[3]))}</p>${body}</div><div class="psec-a">${act}</div></div>`;
}
// Kilitli bölüm: gelecekteki hedef. Dersleri/durakları gösterilmez; neden kilitli olduğu ve nasıl açılacağı yazar.
function lockedSec(L, i) {
  const k = A.levelLockInfo ? A.levelLockInfo(L) : null, idx = (JD.lvIndex || {})[L] || {}, r = k && k.readiness;
  const S0 = SEC[L];
  const prog = k && k.next && r ? `<div class="psec-prog lk"><div class="bar"><i style="width:${r.pct}%"></i></div><span>${k.prev} ${T('yeterliliği', 'proficiency')} %${r.pct}${r.weak.length ? ' · ' + T('eksik', 'gaps') + ': ' + r.weak.slice(0, 3).map(a => esc(a.label)).join(', ') : ''}</span></div>` : '';
  return `<section class="psec locked future ${k && k.next ? 'nextup' : ''}" data-l="${L}"><div class="psec-h"><div class="psec-seal" lang="ja" aria-hidden="true">${S0[0]}<i class="psec-lock">🔒</i></div>
    <div class="psec-t"><small>${secName(i)} · JLPT ${L} · <span lang="ja">${S0[0]}</span> <i>${S0[1]}</i> · ${T('kilitli', 'locked')}</small><h3>${esc(T(...S0[2]))}</h3>
    <p class="muted sm">${esc(k ? k.why : '')} ${T(`${idx.les || '?'} ders · ${idx.kanji ? [...idx.kanji].length : '?'} kanji · ${idx.words || '?'} kelime.`, `${idx.les || '?'} lessons · ${idx.kanji ? [...idx.kanji].length : '?'} kanji · ${idx.words || '?'} words.`)}</p>${prog}</div>
    <div class="psec-a">${k && k.next ? `<a class="btn sm" href="#readiness">${T('Ne gerekiyor?', 'What is needed?')}</a><a class="btn sm" href="${k.exam}">${T(`${k.prev} denemesiyle geç`, `Pass by ${k.prev} mock`)}</a>` : ''}</div></div></section>`;
}
function secHtml(L, i) {
  if (!secOpen(L)) return lockedSec(L, i);
  const open = true, x = states(L), exp = expanded === L, passed = A.levelPassed && A.levelPassed(L);
  if (!x) {
    const idx = (JD.lvIndex || {})[L] || {};
    return `<section class="psec ${passed ? 'passed' : ''}" data-l="${L}">${secHead(L, i, open, `<p class="muted sm">${T(`${idx.les || '?'} ders · ${idx.kanji ? idx.kanji.length : '?'} kanji · ${idx.words || '?'} kelime`, `${idx.les || '?'} lessons · ${idx.kanji ? idx.kanji.length : '?'} kanji · ${idx.words || '?'} words`)}</p>`,
      `<button class="btn pri" data-load="${L}">${T('Bölümü aç', 'Open section')}</button>`)}</section>`;
  }
  const d = x.s.filter(s => s === 'done').length, pct = Math.round(d / x.nodes.length * 100);
  const body = `<div class="psec-prog"><div class="bar"><i style="width:${pct}%"></i></div><span>${d}/${x.nodes.length} ${T('adım', 'steps')} · ${x.units.length} ${T('ünite', 'units')}</span></div>${passed ? `<p class="sm psec-pass"><span lang="ja">皆伝</span> ✓ ${T(`${L} yeterliliği kazanıldı`, `${L} proficiency earned`)}</p>` : ''}`;
  const act = `<button class="btn ${exp ? '' : 'pri'}" data-tog="${L}">${exp ? T('Kapat', 'Collapse') : passed ? T('Tekrar et', 'Review') : (d ? T('Devam et', 'Continue') : T('Başla', 'Start'))}</button>`;
  return `<section class="psec ${passed ? 'passed' : ''} ${exp ? 'exp' : ''}" data-l="${L}">${secHead(L, i, open, body, act)}
    ${exp ? x.units.map((u, ui) => { const ns = u.nodes, ud = ns.filter(n => x.s[x.nodes.indexOf(n)] === 'done').length, full = ud === ns.length;
      const curU = x.cur >= 0 && x.nodes[x.cur].ui === ui, uo = openU.has(L + ui) || (curU && !closedU.has(L + ui));
      return `<div class="punit ${uo ? 'uopen' : 'ushut'} ${curU ? 'ucur' : ''}" id="pu-${L}-${ui}"><div class="punit-h ${full ? 'full' : ''}" role="button" tabindex="0" aria-expanded="${uo}" data-unit="${L}|${ui}"><span class="punit-n" lang="ja" aria-hidden="true">第${KNUM(ui + 1)}課</span><div class="punit-t"><small>${secName(i)} · ${T(`${ui + 1}. Ünite`, `Unit ${ui + 1}`)}</small><b>${esc(u.title)}</b>${u.sub ? `<span>${esc(u.sub)}</span>` : ''}</div><span class="punit-c">${full ? '<span lang="ja">皆</span> ' : ''}${ud}/${ns.length}<i class="punit-ar" aria-hidden="true">${uo ? '▴' : '▾'}</i></span><div class="punit-bar"><i style="width:${Math.round(ud / ns.length * 100)}%"></i></div></div>
      ${uo ? '' : ''}<div class="ppath" ${uo ? '' : 'hidden'}><svg class="pline" aria-hidden="true"></svg>${ns.map(n => { const gi = x.nodes.indexOf(n); return nodeHtml(n, x.s[gi], gi); }).join('')}</div></div>`; }).join('') : ''}
   </section>`;
}
// durakları birleştiren mürekkep patika
function drawLines() {
  $$('.ppath').forEach(pp => {
    const svg = pp.querySelector('.pline'), bs = [...pp.querySelectorAll('.pn')]; if (!svg || bs.length < 2) return;
    const R = pp.getBoundingClientRect(), pts = bs.map(b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2 - R.left, r.top + r.height / 2 - R.top, b.classList.contains('done')]; });
    svg.setAttribute('width', R.width); svg.setAttribute('height', R.height); svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`);
    let html = '';
    for (let k = 1; k < pts.length; k++) { const [x0, y0, d0] = pts[k - 1], [x1, y1, d1] = pts[k], my = (y0 + y1) / 2; html += `<path d="M${x0} ${y0} C ${x0} ${my}, ${x1} ${my}, ${x1} ${y1}" class="${d0 && d1 ? 'on' : ''}"/>`; }
    svg.innerHTML = html;
  });
}
V.yol = {
  html() {
    const act = A.activeLevel ? A.activeLevel() : 'N5';
    if (!expanded || !secOpen(expanded)) { expanded = act; }
    const ps = A.pathStatus(act) || A.pathStatus('N5');
    return `<section class="hero phero"><div><div class="lvl-tag"><span lang="ja">武者修行</span> · musha shugyō</div><h2>${T('Ronin’in yolculuğu', 'The ronin’s journey')}</h2>
      <p class="lead">${T('Ronin, ustasını kaybedip talim için yola düşen samuraydı. Senin yolun beş bölümden geçer. Şu an açık olan bölümde çalışırsın; bir sonraki bölüm, bulunduğun seviyenin yeterliliğini kazanınca açılır.', 'A ronin was a masterless samurai who took to the road to train. Your road has five sections. You study in the open section; the next opens when you earn proficiency in your current level.')}</p></div>
      ${ps ? `<div class="ring" style="--p:${Math.round(ps.done / ps.total * 100)}"><b>${ps.done}</b><span>/${ps.total} ${T('adım', 'steps')}</span></div>` : ''}</section>
     ${ps && ps.cur ? todayCard(A.pathStatus(act) ? act : 'N5') : ''}
     <details class="plegd"><summary>${T('Simgeler ne anlama geliyor?', 'What do the symbols mean?')}</summary><ul class="plegend" aria-label="${T('Simgeler', 'Legend')}">${['ders', 'kanji', 'kelime', 'okuma', 'dinleme', 'sinav', 'deneme'].map(k => `<li><span class="pn mini t-${k}" aria-hidden="true"><span class="pn-ic" lang="ja">${ICON[k]}</span></span>${KIND()[k]}</li>`).join('')}</ul></details>
     <div id="psecs">${LEVELS.map(secHtml).join('')}</div>
     <p class="muted sm">${T('Kanji ve kelime talimleri, seviyenin en sık kullanılan kanjilerinden ve onları içeren kelimelerden seçilir; seviyenin tam listeleri Kanji ve Kelime sayfalarındadır.', 'Kanji and word drills use the most frequent kanji of the level and words containing them; the full lists are on the Kanji and Words pages.')}</p>`;
  },
  bind() {
    try { sessionStorage.removeItem('rgPath'); } catch (e) { }
    const re = () => { $('#psecs').innerHTML = LEVELS.map(secHtml).join(''); wire(); };
    const wire = () => {
      $$('[data-tog]').forEach(b => b.onclick = () => { const L = b.dataset.tog; expanded = expanded === L ? '' : L; re(); if (expanded) setTimeout(() => focusCur(L), 50); });
      $$('[data-load]').forEach(b => b.onclick = () => { const L = b.dataset.load; b.disabled = true; b.textContent = T('Yükleniyor…', 'Loading…'); A.loadLevel(L).then(() => { expanded = L; re(); setTimeout(() => focusCur(L), 50); }).catch(() => { b.disabled = false; A.toast(T('Bölüm yüklenemedi', 'Could not load section')); }); });
      $$('#psecs .pn').forEach(b => b.onclick = e => pop(b, e));
      $$('[data-unit]').forEach(h => { const tg = () => { const k = h.dataset.unit.replace('|', ''); const u = h.parentElement, on = u.classList.contains('uopen'); if (on) { openU.delete(k); closedU.add(k); } else { openU.add(k); closedU.delete(k); } re(); }; h.onclick = tg; h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } }; });
      requestAnimationFrame(drawLines);
    };
    wire();
    const L = expanded;
    if (L && L !== 'N5' && !section(L) && A.loadLevel) A.loadLevel(L).then(() => { if (location.hash === '#journey') { re(); focusCur(L); } }).catch(() => { });
    else setTimeout(() => focusCur(L), 60);
  }
};
window.addEventListener('resize', () => { if (location.hash === '#journey') drawLines(); });
function focusCur(L) { const c = $(`.psec[data-l="${L}"] .pn.cur`) || $(`.psec[data-l="${L}"] .psec-h`); if (c) c.scrollIntoView({ block: 'center', behavior: A.S.settings.calm ? 'auto' : 'smooth' }); }
function pop(btn, e) {
  e.stopPropagation();
  const L = btn.closest('.psec').dataset.l, x = states(L), i = +btn.dataset.i, n = x.nodes[i], s = x.s[i];
  $$('.ppop').forEach(p => p.remove()); $$('.pn-row.popon').forEach(r => r.classList.remove('popon'));
  const p = document.createElement('div'); p.className = 'ppop ' + s; p.setAttribute('role', 'dialog');
  const r = st().n[n.id];
  p.innerHTML = `<small><span lang="ja">${ICON[n.t]}</span> ${KIND()[n.t]}${s === 'done' ? ' · ' + T('tamamlandı', 'complete') : ''}</small><b>${esc(n.title)}</b>${r ? `<span class="sm">${T('En iyi', 'Best')}: %${r.p}</span>` : ''}
   ${s === 'lock' ? `<span class="sm">${T('Önce önceki adımları tamamla.', 'Finish the previous steps first.')}</span><button class="btn sm" data-go>${T('Yine de aç', 'Open anyway')}</button>` : `<button class="btn ${s === 'cur' ? 'pri' : ''}" data-go>${s === 'done' ? T('Tekrar et', 'Practise again') : T('Başla', 'Start')}</button>`}`;
  btn.parentElement.appendChild(p); btn.parentElement.classList.add('popon');
  p.querySelector('[data-go]').onclick = () => {
    if (dojoable(n)) { p.remove(); return startStep(n); }
    try { sessionStorage.setItem('rgPath', '1'); } catch (er) { }
    location.hash = n.href;
  };
  setTimeout(() => document.addEventListener('click', function h(ev) { if (!p.contains(ev.target)) { p.remove(); btn.parentElement.classList.remove('popon'); document.removeEventListener('click', h); } }), 0);
}
// yoldan açılan sayfalarda "Yolculuğa dön" düğmesi
function backChip() {
  let c = $('#pback'); let on = false; try { on = sessionStorage.getItem('rgPath') === '1'; } catch (e) { }
  const h = A.rt(location.hash.slice(1));
  if (!on || h === 'yol' || A.sess) { if (c) c.remove(); return; }
  if (!c) { c = document.createElement('a'); c.id = 'pback'; c.href = '#journey'; document.body.appendChild(c); }
  c.innerHTML = `<span lang="ja">道</span> ${T('Yolculuğa dön', 'Back to the journey')}`;
}
window.addEventListener('hashchange', () => setTimeout(backChip, 50));
// Bugün sayfasına "yolculukta sıradaki" kartı
const todayCard = L => { const ps = A.pathStatus(L); if (!ps || !ps.cur) return ''; const i = LEVELS.indexOf(L); return `<a class="card ptoday" href="#journey" ${dojoable(ps.cur) ? `data-pstart="${esc(ps.cur.id)}" data-pl="${L}"` : ''}><span class="pn cur t-${ps.cur.t}"><span class="pn-ic" lang="ja">${ICON[ps.cur.t]}</span></span><span><small>${secName(i)} <span lang="ja">${SEC[L][0]}</span> · ${T(`${ps.unit + 1}. Ünite`, `Unit ${ps.unit + 1}`)} · ${T('yolculukta sıradaki', 'next on your journey')}</small><b>${esc(ps.cur.title)}</b></span><span class="btn pri sm">${T('Devam et', 'Continue')}</span></a>`; };
if (V.bugun) { const h0 = V.bugun.html; V.bugun.html = function (a) { const h = h0.call(this, a); try { const c = todayCard(A.activeLevel ? A.activeLevel() : 'N5'); return c ? h.replace('</section>', '</section>' + c) : h; } catch (e) { return h; } }; }
if (A.lvViews && A.lvViews.today) { const t0 = A.lvViews.today; A.lvViews.today = L => { const h = t0(L); try { const c = todayCard(L); return c ? h.replace('</section>', '</section>' + c) : h; } catch (e) { return h; } }; }
A.pathInvalidate = () => { for (const k in CACHE) delete CACHE[k]; };
})();
