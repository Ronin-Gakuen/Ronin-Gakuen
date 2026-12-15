/* Ronin Gakuen — Premium öğrenme özellikleri (16 Ara)
   - Deneme sınavı ayrıntılı raporu: bölüm (大問) bölüm sonuç, en zayıf bölümler için çalışma önerisi, önceki denemeye göre
     değişim, süre. Yanlış soruları "deneme yanlışları" bankasına (A.S.missBank) kaydeder.
   - Zayıf noktalar (#weak-spots): aralıklı tekrar kayıtlarında en çok yanlış yapılan kana/kanji/kelime/gramer ve deneme
     yanlışlarından istenen uzunlukta özel test. Banka sorusu iki kez doğru cevaplanınca bankadan çıkar.
   - Destelerim (#decks): kendi kelime destelerini kur, çalış, Anki'ye aktar (sekmeyle ayrılmış metin, Anki 2.1.55+ başlıklı).
   Erişim APP.perk() ile (js/premium.js): resmî çıkışa kadar herkese açık. Veriler ilerleme kaydında (A.S) tutulur, giriş
   yapılmışsa bulutla eşitlenir. Satın alma, reklam ya da Firestore kuralı gerektiren bir şey yok. */
(function () {
'use strict';
const A = window.APP; if (!A || !A.V) return;
const V = A.V, ITEM = A.ITEM;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const today = () => new Date().toLocaleDateString('sv-SE');
const perk = () => !A.perk || A.perk();
const tag = () => (A.perkTag ? A.perkTag() : '');
const JPRE = /[ぁ-んァ-ヶ一-鿿]/;
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const lvOf = id => { const m = /(?:^|:)n([1-4])[vgk]/.exec(id); return m ? 'N' + m[1] : (ITEM[id] && ITEM[id].lv) || 'N5'; };
// Kimliklerine bakarak gereken seviye dosyalarını yükle (N5 hep yüklü)
const ensureLevels = ids => {
  const need = new Set(); ids.forEach(id => { const L = lvOf(id); if (L !== 'N5' && !ITEM[id]) need.add(L); });
  return Promise.all([...need].map(L => (A.loadLevel ? A.loadLevel(L).catch(() => { }) : null)));
};
const locked = () => `<div class="card"><p>${T('Bu bir Premium özelliğidir.', 'This is a Premium feature.')}</p><a class="btn pri" href="#premium">Premium</a></div>`;

/* ================= deneme yanlışları bankası ================= */
const BANK_MAX = 150;
const bank = () => (Array.isArray(A.S.missBank) ? A.S.missBank : (A.S.missBank = []));
const keyOf = q => String(q[0]).slice(0, 80) + '|' + String(q[1]).slice(0, 40);
function bankAdd(res, lv) {
  const B = bank(), have = new Set(B.map(x => x.k));
  let n = 0;
  for (const r of res) {
    const p = r.p; if (r.ok || !p || !p.raw || p.id) continue;
    const k = keyOf(p.raw); if (have.has(k)) continue;
    have.add(k); n++;
    B.push({ k, q: p.raw, a: p.area || 'g', s: String(p.sec || '').slice(0, 80), pa: p.passage ? String(p.passage).slice(0, 1500) : '', say: p.say ? String(p.say).slice(0, 600) : '', l: p.listen ? 1 : 0, lv, d: today(), ok: 0 });
  }
  if (B.length > BANK_MAX) B.splice(0, B.length - BANK_MAX);
  return n;
}
function bankQ(e) {
  const extra = { sec: e.s, prompt: T('Doğru olanı seç', 'Choose the correct answer'), optJp: JPRE.test(String(e.q[1])), _bank: e.k };
  if (e.pa) extra.passage = e.pa;
  if (e.l) Object.assign(extra, { listen: true, say: e.say || e.q[0], glyph: '🔊', cls: '', after: `<details><summary>${T('Metni göster', 'Show transcript')}</summary><div class="jp">${A.fmt(e.say || e.q[0]).replace(/\n/g, '<br>')}</div></details>` });
  return A.qRaw(e.q, e.a, extra);
}
// Banka sorusu iki kez doğru cevaplanınca bankadan çıkar
function bankAnswer(p, ok) {
  if (!p || !p._bank) return;
  const B = bank(), i = B.findIndex(x => x.k === p._bank); if (i < 0) return;
  if (ok) { B[i].ok = (B[i].ok || 0) + 1; if (B[i].ok >= 2) B.splice(i, 1); } else B[i].ok = 0;
  A.save();
}

/* ================= deneme sınavı ayrıntılı raporu ================= */
const AREA_LINK = (L, a) => {
  const n5 = L === 'N5', lo = L.toLowerCase();
  return {
    goi: [n5 ? '#vocab' : `#lv-${lo}-vocab`, T('Kelime listesine dön', 'Go to vocabulary')],
    bunpo: [n5 ? '#lessons' : `#lv-${lo}-lesson`, T('Gramer derslerine dön', 'Go to grammar lessons')],
    dokkai: [n5 ? '#reading' : `#lv-${lo}-reading`, T('Okuma çalış', 'Practise reading')],
    chokai: [n5 ? '#listening' : `#lv-${lo}-listening`, T('Dinleme çalış', 'Practise listening')]
  }[a] || ['#weak-spots', T('Zayıf noktalar', 'Weak spots')];
};
let lastMiss = [];
/* o = { L: 'N5'…'N1', prev: önceki toplam puan ya da null, total, max } */
A.examReport = function (r, o) {
  try {
    const L = o.L || 'N5';
    lastMiss = (r.res || []).filter(x => !x.ok && x.p && x.p.raw).map(x => x.p);
    const added = bankAdd(r.res || [], L); A.save();
    if (!perk()) return `<div class="card"><p>${T('Bölüm bölüm ayrıntılı rapor ve yanlışlarından özel test Premium\'da.', 'Per-part report and drills from your mistakes are in Premium.')} <a href="#premium">Premium</a></p></div>`;
    // 大問 (bölüm) bazında sonuç, sınavdaki sırayla
    const secs = [], by = {};
    for (const x of r.res || []) {
      const s = x.p.sec || A.AREA[x.p.area] || '—';
      if (!by[s]) { by[s] = { s, a: x.p.area, ok: 0, n: 0 }; secs.push(by[s]); }
      by[s].n++; if (x.ok) by[s].ok++;
    }
    const pc = x => Math.round(x.ok / x.n * 100);
    const weak = secs.filter(x => x.n && pc(x) < 60).sort((a, b) => pc(a) - pc(b));
    const rows = secs.map(x => { const p = pc(x); return `<tr class="${p < 60 ? 'weak' : ''}"><td>${esc(x.s)}</td><td class="num">${x.ok}/${x.n}</td><td class="num">${p}</td><td style="min-width:80px"><div class="bar"><i style="width:${p}%"></i></div></td></tr>`; }).join('');
    // öneriler: en zayıf bölümlerin alanına göre (aynı alan bir kez)
    const seen = new Set(), adv = [];
    for (const x of weak) { if (seen.has(x.a) || adv.length >= 3) continue; seen.add(x.a); const [href, t] = AREA_LINK(L, x.a); adv.push(`<li><b>${esc(x.s)}</b> · ${A.pctTxt ? A.pctTxt(pc(x)) : '%' + pc(x)} → <a href="${href}">${esc(t)}</a></li>`); }
    const delta = o.prev != null && o.total != null ? o.total - o.prev : null;
    const answered = r.n || 0, sec = answered ? Math.round(r.min * 60 / answered) : 0;
    const timeLine = r.timeUp ? T(`Süre doldu: ${r.unanswered} soru cevapsız kaldı.`, `Time ran out: ${r.unanswered} questions unanswered.`)
      : T(`Yaklaşık ${r.min} dakika sürdü (soru başına ~${sec} sn).`, `About ${r.min} minutes (~${sec} s per question).`);
    return `<div class="card rg-report"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${T('Ayrıntılı rapor', 'Detailed report')}</h3>${tag()}</div>
      <p class="sm">${timeLine}${delta != null ? ' ' + (delta >= 0 ? T(`Önceki denemene göre <b>+${delta}</b> puan.`, `<b>+${delta}</b> points vs your previous attempt.`) : T(`Önceki denemene göre <b>${delta}</b> puan.`, `<b>${delta}</b> points vs your previous attempt.`)) : ''}</p>
      <div class="scroll"><table class="atable"><thead><tr><th>${T('Bölüm', 'Part')}</th><th class="num">${T('Doğru', 'Correct')}</th><th class="num">%</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      ${adv.length ? `<h4>${T('Önce bunlara çalış', 'Work on these first')}</h4><ul class="rg-adv">${adv.join('')}</ul>` : `<p>${T('Hiçbir bölümde %60\'ın altına düşmedin. Süreli dene ya da bir üst seviyeye bak.', 'No part below 60%. Try it timed, or look at the next level.')}</p>`}
      <div class="row" style="margin-top:10px">${lastMiss.length ? `<button type="button" class="btn pri" data-rg-drill="last">${T(`Bu denemenin yanlışlarını çöz (${lastMiss.length})`, `Redo this exam's mistakes (${lastMiss.length})`)}</button>` : ''}<a class="btn" href="#weak-spots">${T('Zayıf noktalar', 'Weak spots')}</a></div>
      ${added ? `<p class="muted sm">${T(`${added} yanlış soru "Zayıf noktalar" sayfasındaki deneme yanlışlarına eklendi; iki kez doğru cevaplayınca listeden çıkar.`, `${added} missed questions were added to your mock-exam mistakes on the Weak spots page; they leave the list after two correct answers.`)}</p>` : ''}</div>`;
  } catch (e) { return ''; }
};
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-rg-drill]'); if (!b) return;
  if (b.dataset.rgDrill === 'last' && lastMiss.length) {
    const qs = lastMiss.map(p => Object.assign({}, p, { opts: p.opts ? shuffle(p.opts) : p.opts, _bank: keyOf(p.raw) }));
    A.startSession(qs, sessOpts({ title: T('Deneme yanlışları', 'Mock exam mistakes'), back: '#weak-spots', doneLabel: T('Zayıf noktalar', 'Weak spots') }));
  }
});
// Oturum seçenekleri: banka sorusu cevaplanınca bankayı güncelle (startSession onAnswer(p, ok, s) çağırır)
function sessOpts(o) { return Object.assign({ onAnswer: (p, ok) => bankAnswer(p, ok) }, o); }

/* ================= zayıf noktalar ================= */
const KINDS = [['kana', 'Kana', 'Kana'], ['kanji', 'Kanji', 'Kanji'], ['word', 'Kelime', 'Vocabulary'], ['gram', 'Gramer', 'Grammar']];
const weakScore = it => (it.e || 0) * 2 + (3 - Math.min(it.b || 0, 3)) + (it.n ? (it.e || 0) / it.n * 3 : 0);
function weakList() {
  return Object.entries(A.S.items || {}).filter(([id, it]) => ITEM[id] && KINDS.some(k => k[0] === ITEM[id].kind) && ((it.e || 0) >= 2 || ((it.e || 0) >= 1 && (it.b || 0) <= 3)))
    .sort((a, b) => weakScore(b[1]) - weakScore(a[1])).map(([id, it]) => ({ id, it, kind: ITEM[id].kind, lv: ITEM[id].kind === 'kana' ? 'kana' : lvOf(id) }));
}
const glyphOf = id => { const x = ITEM[id]; if (!x) return ''; return x.kind === 'kana' ? x.ch : x.kind === 'kanji' ? x.ch : x.kind === 'word' ? x.w : A.plain(String(x.q || '')).slice(0, 18) + '…'; };
const meanOf = id => { const x = ITEM[id]; if (!x) return ''; return x.kind === 'kana' ? (x.ro || [])[0] : x.kind === 'gram' ? x.a : x.tr; };

V.zayif = {
  html() {
    return `<div class="crumbs"><a href="#exams">${T('Sınavlar', 'Exams')}</a></div>
    <div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">${T('Zayıf noktaların', 'Your weak spots')}</h2>${tag()}</div>
    <p class="lead">${T('En çok yanlış yaptığın kana, kanji, kelime ve gramer soruları ile deneme sınavlarında kaçırdığın sorulardan sana özel bir test kurar. Önce en çok zorlandıkların gelir; doğru cevapladıkça listeden düşerler.', 'Builds a test just for you from the kana, kanji, words and grammar you miss most and from mock exam questions you got wrong. The hardest come first; they drop off as you get them right.')}</p>
    <div id="wk-box"><p class="muted">${T('Hazırlanıyor…', 'Preparing…')}</p></div>`;
  },
  bind() {
    if (!perk()) { $('#wk-box').innerHTML = locked(); return; }
    ensureLevels(Object.keys(A.S.items || {})).then(() => { if ($('#wk-box')) draw(); });
  }
};
function draw() {
  const W = weakList(), B = bank();
  const cnt = k => W.filter(x => x.kind === k).length;
  const lvs = LEVELS.filter(L => W.some(x => x.lv === L) || B.some(x => x.lv === L));
  if (!W.length && !B.length) {
    $('#wk-box').innerHTML = `<div class="card"><p>${T('Henüz zayıf noktan yok: yeterince yanlış yapılmış bir soru birikmedi. Birkaç ders, tekrar ya da bir deneme sınavı yaptıktan sonra buraya dön.', 'No weak spots yet: not enough missed questions. Come back after a few lessons, reviews or a mock exam.')}</p>
      <div class="row"><a class="btn pri" href="#today">${T('Bugünün programı', "Today's plan")}</a><a class="btn" href="#mock-exam">${T('Deneme sınavı', 'Mock exam')}</a></div></div>`;
    return;
  }
  const chk = (v, label, n) => `<label class="chk rg-kchk"><input type="checkbox" name="wk-k" value="${v}" ${n ? 'checked' : 'disabled'}> ${esc(label)} <span class="muted">(${n})</span></label>`;
  const top = W.slice(0, 12);
  $('#wk-box').innerHTML = `<div class="card">
    <fieldset class="rg-fs"><legend>${T('Neleri çalışalım?', 'What to practise?')}</legend>
    ${KINDS.map(k => chk(k[0], T(k[1], k[2]), cnt(k[0]))).join('')}
    ${chk('bank', T('Deneme sınavı yanlışları', 'Mock exam mistakes'), B.length)}</fieldset>
    <div class="row" style="gap:12px;flex-wrap:wrap;margin-top:8px">
      <label>${T('Seviye', 'Level')} <select id="wk-lv"><option value="">${T('Hepsi', 'All')}</option>${lvs.map(L => `<option>${L}</option>`).join('')}</select></label>
      <label>${T('Soru sayısı', 'Questions')} <select id="wk-n"><option>10</option><option selected>20</option><option>30</option></select></label>
    </div>
    <div class="row" style="margin-top:12px"><button type="button" class="btn pri" id="wk-go">${T('Özel testi başlat', 'Start my drill')}</button></div>
    <p class="muted sm" id="wk-msg" role="status"></p></div>
    ${top.length ? `<h3>${T('En çok zorlandıkların', 'What you struggle with most')}</h3>
    <div class="scroll"><table class="atable"><thead><tr><th>${T('Öğe', 'Item')}</th><th>${T('Anlam / cevap', 'Meaning / answer')}</th><th class="num">${T('Yanlış', 'Misses')}</th><th>${T('Seviye', 'Level')}</th></tr></thead><tbody>
    ${top.map(x => `<tr><td class="jp">${esc(glyphOf(x.id))}</td><td>${esc(A.plain(String(meanOf(x.id) || '')).slice(0, 60))}</td><td class="num">${x.it.e || 0}</td><td>${esc(x.lv === 'kana' ? 'Kana' : x.lv)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${B.length ? `<p class="muted sm">${T(`Deneme yanlışları: ${B.length} soru. Bir soru iki kez doğru cevaplanınca listeden çıkar.`, `Mock exam mistakes: ${B.length} questions. A question leaves the list after two correct answers.`)} <button type="button" class="btn sm ghost" id="wk-clear">${T('Listeyi temizle', 'Clear list')}</button></p>` : ''}
    <p class="muted sm">${T('İpucu: kelimelerden kendi desteni kurmak için', 'Tip: to build your own deck from these words, see')} <a href="#decks">${T('Destelerim', 'My decks')}</a>.</p>`;
  $('#wk-go').onclick = () => {
    const kinds = $$('input[name=wk-k]:checked').map(x => x.value), L = $('#wk-lv').value, n = +$('#wk-n').value;
    if (!kinds.length) { $('#wk-msg').textContent = T('En az bir tür seç.', 'Pick at least one type.'); return; }
    const items = W.filter(x => kinds.includes(x.kind) && (!L || x.lv === L));
    const bq = kinds.includes('bank') ? B.filter(x => !L || x.lv === L) : [];
    // Banka varsa sorunun yaklaşık üçte biri oradan; en zayıflar önce, sonra karıştırılır
    const nb = bq.length ? Math.min(bq.length, items.length ? Math.ceil(n / 3) : n) : 0;
    const qs = items.slice(0, n - nb).map(x => A.qFor(x.id)).concat(shuffle(bq).slice(0, nb).map(bankQ)).filter(Boolean);
    if (!qs.length) { $('#wk-msg').textContent = T('Bu seçimle soru bulunamadı.', 'No questions for this selection.'); return; }
    A.startSession(shuffle(qs), sessOpts({ title: T('Zayıf noktalar', 'Weak spots'), back: '#weak-spots', doneLabel: T('Zayıf noktalar', 'Weak spots') }));
  };
  const cl = $('#wk-clear'); if (cl) cl.onclick = () => { if (cl.dataset.armed) { A.S.missBank = []; A.save(); draw(); } else { cl.dataset.armed = 1; cl.textContent = T('Emin misin? Tekrar bas', 'Sure? Press again'); } };
}

/* ================= destelerim ================= */
const DECK_MAX = 30, DECK_WORDS = 1000;
const decks = () => (Array.isArray(A.S.decks) ? A.S.decks : (A.S.decks = []));
const deckById = id => decks().find(d => d.id === id);
let openDeck = null;
const wordIds = () => Object.keys(ITEM).filter(id => ITEM[id].kind === 'word');
const norm = s => String(s || '').toLocaleLowerCase('tr-TR').normalize('NFKC');

V.desteler = {
  html() {
    return `<div class="crumbs"><a href="#vocab">${T('Kelime', 'Vocabulary')}</a></div>
    <div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">${T('Destelerim', 'My decks')}</h2>${tag()}</div>
    <p class="lead">${T('Kendi kelime destelerini kur: sınav listen, bir anime bölümü, iş Japoncası… Desteyi burada çalış ya da Anki\'ye aktar.', 'Build your own word decks: an exam list, an anime episode, business Japanese… Study them here or export them to Anki.')}</p>
    <div id="dk-box"></div>`;
  },
  bind() {
    if (!perk()) { $('#dk-box').innerHTML = locked(); return; }
    const d = openDeck && deckById(openDeck);
    if (d) ensureLevels(d.w).then(() => { if ($('#dk-box')) drawDeck(d); }); else drawList();
  }
};
function drawList() {
  openDeck = null;
  const D = decks();
  $('#dk-box').innerHTML = `${D.length ? `<div class="grid2">${D.map(d => `<button type="button" class="card rg-deck" data-deck="${esc(d.id)}"><b>${esc(d.name)}</b><span class="muted sm">${T(`${d.w.length} kelime`, `${d.w.length} words`)}</span></button>`).join('')}</div>` : `<p class="muted">${T('Henüz destem yok.', 'No decks yet.')}</p>`}
    <form class="card row" id="dk-new" style="gap:8px;align-items:flex-end;margin-top:12px"><label style="flex:1">${T('Yeni deste adı', 'New deck name')}<input type="text" id="dk-name" maxlength="40" required style="width:100%"></label><button class="btn pri" type="submit">${T('Oluştur', 'Create')}</button></form>
    ${weakList().some(x => x.kind === 'word') ? `<p><button type="button" class="btn ghost" id="dk-fromweak">${T('Zorlandığım kelimelerden deste oluştur', 'Make a deck from words I struggle with')}</button></p>` : ''}`;
  $$('[data-deck]').forEach(b => b.onclick = () => { openDeck = b.dataset.deck; V.desteler.bind(); window.scrollTo(0, 0); });
  $('#dk-new').onsubmit = e => {
    e.preventDefault();
    const name = $('#dk-name').value.replace(/[<>"']/g, '').trim().slice(0, 40); if (!name) return;
    if (decks().length >= DECK_MAX) return A.toast(T(`En fazla ${DECK_MAX} deste`, `At most ${DECK_MAX} decks`));
    const d = { id: 'd' + Date.now().toString(36), name, w: [], c: today() }; decks().push(d); A.save();
    openDeck = d.id; drawDeck(d);
  };
  const fw = $('#dk-fromweak'); if (fw) fw.onclick = () => {
    const ids = weakList().filter(x => x.kind === 'word').slice(0, 50).map(x => x.id);
    const d = { id: 'd' + Date.now().toString(36), name: T('Zorlandığım kelimeler', 'Words I struggle with') + ' ' + today(), w: ids, c: today() };
    decks().push(d); A.save(); openDeck = d.id; drawDeck(d);
  };
}
function drawDeck(d, keep) {
  const rows = d.w.filter(id => ITEM[id]);
  $('#dk-box').innerHTML = `<p><button type="button" class="btn sm ghost" id="dk-back">← ${T('Tüm desteler', 'All decks')}</button></p>
    <div class="card"><h3 style="margin:0 0 6px">${esc(d.name)} <span class="muted sm">· ${T(`${rows.length} kelime`, `${rows.length} words`)}</span></h3>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <button type="button" class="btn pri" id="dk-study" ${rows.length ? '' : 'disabled'}>${T('Çalış', 'Study')}</button>
      <button type="button" class="btn" id="dk-anki" ${rows.length ? '' : 'disabled'}>${T("Anki'ye aktar (.txt)", 'Export to Anki (.txt)')}</button>
      <button type="button" class="btn" id="dk-copy" ${rows.length ? '' : 'disabled'}>${T('Panoya kopyala', 'Copy to clipboard')}</button>
      <button type="button" class="btn ghost" id="dk-del">${T('Desteyi sil', 'Delete deck')}</button></div>
    <p class="muted sm" id="dk-msg" role="status"></p></div>
    <div class="card"><label for="dk-q"><b>${T('Kelime ekle', 'Add words')}</b></label>
    <div class="row" style="gap:8px;flex-wrap:wrap"><input type="search" id="dk-q" placeholder="${esc(T('Japonca, okunuş ya da anlam', 'Japanese, reading or meaning'))}" style="flex:1;min-width:180px" autocomplete="off" lang="ja">
    <select id="dk-src" aria-label="${esc(T('Kaynak seviye', 'Source level'))}">${LEVELS.map(L => `<option ${L === ((A.S.settings && A.S.settings.level) || 'N5') ? 'selected' : ''}>${L}</option>`).join('')}</select></div>
    <ul class="rg-dkres" id="dk-res"></ul></div>
    ${rows.length ? `<div class="scroll"><table class="atable"><thead><tr><th>${T('Kelime', 'Word')}</th><th>${T('Okunuş', 'Reading')}</th><th>${T('Anlam', 'Meaning')}</th><th></th></tr></thead><tbody>
    ${rows.map(id => { const v = ITEM[id]; return `<tr><td class="jp">${esc(v.w)}</td><td class="jp">${esc(v.r)}</td><td>${esc(v.tr)}</td><td><button type="button" class="btn sm ghost" data-rm="${esc(id)}" aria-label="${esc(T('Desteden çıkar', 'Remove from deck'))}">✕</button></td></tr>`; }).join('')}</tbody></table></div>` : ''}`;
  $('#dk-back').onclick = () => { drawList(); window.scrollTo(0, 0); };
  $('#dk-study').onclick = () => A.startSession(shuffle(rows).slice(0, 30).map(id => A.qWord(id)), { title: d.name, back: '#decks' });
  const tsv = () => ['#separator:tab', '#html:false', '#columns:Japanese\tReading\tMeaning\tExample\tExample meaning\tTags']
    .concat(rows.map(id => { const v = ITEM[id], c = x => String(x || '').replace(/[\t\r\n]+/g, ' ').trim(); return [c(v.w), c(v.r), c(v.tr), c(A.plain(v.ex || '')), c(v.et), 'RoninGakuen ' + lvOf(id)].join('\t'); })).join('\n');
  const msg = t => { const m = $('#dk-msg'); if (m) m.textContent = t; };
  $('#dk-anki').onclick = () => {
    try {
      const url = URL.createObjectURL(new Blob([tsv()], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = 'ronin-gakuen-' + d.name.replace(/[^\wÀ-ɏ぀-ヿ一-鿿-]+/g, '-').slice(0, 30) + '.txt';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      msg(T("Anki'de: Dosya → İçe aktar → bu dosyayı seç. Alanlar sekmeyle ayrılmış; ilk satırlar ayarları kendisi yapar.", 'In Anki: File → Import → pick this file. Fields are tab-separated; the header lines set it up.'));
    } catch (e) { msg(T('İndirme bu cihazda çalışmadı; "Panoya kopyala"yı dene.', 'Download did not work here; try "Copy to clipboard".')); }
  };
  $('#dk-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(tsv()); msg(T("Kopyalandı. Bir metin dosyasına yapıştırıp .txt olarak kaydet, sonra Anki'de içe aktar.", 'Copied. Paste into a text file, save as .txt, then import it in Anki.')); }
    catch (e) { msg(T('Kopyalanamadı.', 'Could not copy.')); }
  };
  $('#dk-del').onclick = e => {
    const b = e.currentTarget; if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = T('Emin misin? Tekrar bas', 'Sure? Press again'); return; }
    A.S.decks = decks().filter(x => x.id !== d.id); A.save(); drawList();
  };
  $$('[data-rm]').forEach(b => b.onclick = () => { d.w = d.w.filter(x => x !== b.dataset.rm); A.save(); drawDeck(d); });
  // arama
  let tq = null;
  const search = () => {
    const q = norm($('#dk-q').value.trim()), L = $('#dk-src').value, out = $('#dk-res');
    if (q.length < 1) { out.innerHTML = ''; return; }
    const inDeck = new Set(d.w);
    const hits = wordIds().filter(id => { const v = ITEM[id]; return (L === 'N5' ? !v.lv || String(id).startsWith('my:') : v.lv === L) && (norm(v.w).includes(q) || norm(v.r).includes(q) || norm(v.tr).includes(q)); }).slice(0, 25);
    out.innerHTML = hits.length ? hits.map(id => { const v = ITEM[id], on = inDeck.has(id); return `<li><span class="jp">${esc(v.w)}</span> <span class="muted jp">${esc(v.r)}</span> · ${esc(String(v.tr).slice(0, 50))} <button type="button" class="btn sm ${on ? 'ghost' : ''}" data-add="${esc(id)}" ${on ? 'disabled' : ''}>${on ? '✓' : '+ ' + T('Ekle', 'Add')}</button></li>`; }).join('') : `<li class="muted">${T('Sonuç yok', 'No results')}</li>`;
    out.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
      if (d.w.length >= DECK_WORDS) return A.toast(T(`Bir destede en fazla ${DECK_WORDS} kelime`, `At most ${DECK_WORDS} words per deck`));
      if (!d.w.includes(b.dataset.add)) { d.w.push(b.dataset.add); A.save(); }
      // listeyi ve düğmeleri yenile; arama kutusu ve sonuçlar yerinde kalsın
      const y = window.scrollY; drawDeck(d, { q: $('#dk-q').value, L: $('#dk-src').value }); window.scrollTo(0, y);
      const q = $('#dk-q'); if (q) q.focus({ preventScroll: true });
    });
  };
  $('#dk-q').oninput = () => { clearTimeout(tq); tq = setTimeout(search, 150); };
  $('#dk-src').onchange = () => { const L = $('#dk-src').value; (L === 'N5' || !A.loadLevel ? Promise.resolve() : A.loadLevel(L)).then(search, () => msg(T('Seviye yüklenemedi.', 'Could not load the level.'))); };
  if (keep) { $('#dk-q').value = keep.q || ''; $('#dk-src').value = keep.L || 'N5'; search(); }
  else if ($('#dk-src').value !== 'N5' && A.loadLevel) A.loadLevel($('#dk-src').value).catch(() => { });
}
// sayfadan çıkınca açık deste unutulsun (menüden gelince liste görünsün)
window.addEventListener('hashchange', () => { const h = A.rt ? A.rt((location.hash || '').slice(1)) : ''; if (h !== 'desteler') openDeck = null; });
})();
