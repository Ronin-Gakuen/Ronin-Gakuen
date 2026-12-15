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
const lvOf = id => {
  const m = /(?:^|:)n([1-4])[vgk]/.exec(id); if (m) return 'N' + m[1];
  if (/^kj:/.test(id)) { const c = id.slice(3); if ((JD.kanji || []).some(k => k.k === c)) return 'N5'; const ix = JD.lvIndex || {}; for (const L of ['N4', 'N3', 'N2', 'N1']) if ((ix[L] && ix[L].kanji || '').includes(c)) return L; }
  const L = ITEM[id] && ITEM[id].lv; return LEVELS.includes(L) ? L : 'N5';
};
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

/* ================= destelerim =================
   Deste = kart kimlikleri listesi: uygulama kelimeleri (v12, n4v0…), kanjiler (kj:字) ve öğrencinin kendi yazdığı kartlar
   (my:…, A.S.myWords; okuma kütüphanesinin "tekrar listesine ekle" özelliğiyle aynı kayıt). Kart eklemenin dört yolu var:
   uygulamanın her yerindeki "＋ Deste" düğmesi, deste sayfasında arama, kendin yaz, toplu yapıştır (Anki/Excel'den de). */
const DECK_MAX = 50, DECK_CARDS = 2000;
const decks = () => (Array.isArray(A.S.decks) ? A.S.decks : (A.S.decks = []));
const deckById = id => decks().find(d => d.id === id);
const myWords = () => (A.S.myWords = A.S.myWords || {});
const clean1 = (x, n) => String(x || '').replace(/[<>"'\t\r\n]+/g, ' ').trim().slice(0, n || 120);
let openDeck = null;
const regMy = id => { const v = myWords()[id]; if (v && !ITEM[id]) ITEM[id] = Object.assign({ id, kind: 'word', ex: '', et: '', c: '' }, v); else if (v) Object.assign(ITEM[id], v); };
Object.keys(myWords()).forEach(regMy);
// Kartın gösterilecek bilgisi (kelime ya da kanji)
function info(id) {
  const x = ITEM[id]; if (!x) return null;
  if (x.kind === 'kanji') {
    const ws = (x.ws || []).map(w => ITEM[w]).filter(Boolean)[0];
    return { id, kind: 'kanji', jp: x.ch || x.k, rd: [(x.on || []).join('・'), (x.kun || []).join('・')].filter(Boolean).join(' / '), mean: x.tr || x.en || '', ex: ws ? `${ws.w} (${ws.r}) ${ws.tr}` : '', exm: '', note: '', lv: lvOf(id), say: ws ? ws.r : '' };
  }
  return { id, kind: 'word', my: id.startsWith('my:'), jp: x.w, rd: x.r || '', mean: x.tr || '', ex: A.plain(x.ex || ''), exr: x.ex || '', exm: x.et || '', note: x.note || '', lv: id.startsWith('my:') ? '' : lvOf(id), say: x.r || x.w };
}
const kindPill = f => f.kind === 'kanji' ? `<span class="pill">${T('Kanji', 'Kanji')}</span>` : f.my ? `<span class="pill">${T('Kendi', 'Own')}</span>` : '';
const deckStats = d => {
  const ids = d.w.filter(id => ITEM[id]), t = today();
  return { n: d.w.length, k: ids.filter(id => ITEM[id].kind === 'kanji').length, learned: ids.filter(id => A.isLearned && A.isLearned(id)).length, due: ids.filter(id => A.S.items[id] && A.S.items[id].b > 0 && A.S.items[id].due <= t).length, fresh: ids.filter(id => !A.S.items[id]).length };
};
const ensureDeck = d => ensureLevels(d.w);
function addTo(d, id) { if (d.w.includes(id)) return false; if (d.w.length >= DECK_CARDS) { A.toast(T(`Bir destede en fazla ${DECK_CARDS} kart`, `At most ${DECK_CARDS} cards per deck`)); return false; } d.w.push(id); A.S.deckLast = d.id; return true; }
function newDeck(name) {
  name = clean1(name, 40); if (!name) return null;
  if (decks().length >= DECK_MAX) { A.toast(T(`En fazla ${DECK_MAX} deste`, `At most ${DECK_MAX} decks`)); return null; }
  const d = { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, w: [], c: today() }; decks().push(d); return d;
}
// yazılış/okunuş → kelime kimlikleri dizini (yeni seviye yüklenince yeniden kurulur)
let IDX = null, IDXn = 0;
function index() {
  const n = Object.keys(ITEM).length; if (IDX && IDXn === n) return IDX;
  IDX = { w: {}, r: {} }; IDXn = n;
  for (const id in ITEM) { const x = ITEM[id]; if (x.kind !== 'word' || id.startsWith('my:')) continue; (IDX.w[x.w] = IDX.w[x.w] || []).push(id); (IDX.r[x.r] = IDX.r[x.r] || []).push(id); }
  // aynı yazılış birden çok seviyede varsa en alt seviye önce
  const ord = id => LEVELS.indexOf(lvOf(id));
  for (const m of [IDX.w, IDX.r]) for (const k in m) if (m[k].length > 1) m[k].sort((a, b) => ord(a) - ord(b));
  return IDX;
}
// Japonca yazılandan karta: bilinen kelime ya da kanji varsa onu, yoksa (anlam verilmişse) kendi kartını kullan
function resolve(jp, rd, mean, ex, note) {
  jp = clean1(jp, 40); rd = clean1(rd, 60); mean = clean1(mean, 160);
  if (!jp) return null;
  const X = index();
  let id = (X.w[jp] || []).find(i => !rd || ITEM[i].r === rd) || (!rd && !mean ? (X.r[jp] || [])[0] : null);
  if (!id && [...jp].length === 1 && /[一-鿿]/.test(jp) && ITEM['kj:' + jp]) id = 'kj:' + jp;
  if (id && !mean) return id;
  if (id && mean && ITEM[id].kind === 'word' && (!rd || ITEM[id].r === rd)) return id;
  if (!mean) return null;
  const my = 'my:' + jp + (rd && rd !== jp ? '|' + rd : '');
  myWords()[my] = { w: jp, r: rd || jp, tr: mean, ex: clean1(ex, 200), note: clean1(note, 200), c: today() }; regMy(my);
  return my;
}
A.deckBtn = (id, small) => `<button type="button" class="btn sm ghost rg-dbtn${small ? ' sm2' : ''}" data-deck-add="${esc(id)}" title="${esc(T('Desteye ekle', 'Add to a deck'))}" aria-label="${esc(T('Desteye ekle', 'Add to a deck'))}">＋ ${T('Deste', 'Deck')}</button>`;

/* ---- her yerden: "＋ Deste" seçicisi ---- */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-deck-add]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  picker(b.dataset.deckAdd);
}, true);
function picker(id) {
  if (!A.modal) return;
  if (!perk()) { A.modal(locked()); return; }
  const f = info(id); if (!f) return;
  const draw = () => {
    const D = decks().slice().sort((a, b) => (b.id === A.S.deckLast) - (a.id === A.S.deckLast));
    A.modal(`<h3 style="margin-top:0">${T('Desteye ekle', 'Add to a deck')}</h3>
      <p><span class="jp" style="font-size:26px">${esc(f.jp)}</span> <span class="muted jp">${esc(f.rd)}</span><br>${esc(f.mean)} ${kindPill(f)}</p>
      ${D.length ? `<div class="rg-dpick">${D.map(d => { const on = d.w.includes(id); return `<button type="button" class="btn ${on ? 'pri' : ''}" data-pk="${esc(d.id)}" aria-pressed="${on}">${on ? '✓ ' : '＋ '}${esc(d.name)} <span class="muted sm">(${d.w.length})</span></button>`; }).join('')}</div>` : `<p class="muted">${T('Henüz desten yok; aşağıdan bir tane oluştur.', 'No decks yet; create one below.')}</p>`}
      <form class="row" id="pk-new" style="gap:8px;margin-top:12px;align-items:flex-end"><label style="flex:1">${T('Yeni deste', 'New deck')}<input type="text" id="pk-name" maxlength="40" style="width:100%" placeholder="${esc(T('ör. Sınav listem', 'e.g. My exam list'))}"></label><button class="btn" type="submit">${T('Oluştur ve ekle', 'Create and add')}</button></form>
      <p class="sm" style="margin-top:12px"><a href="#decks" data-pk-go>${T('Destelerime git', 'Go to my decks')} →</a></p>`);
    const m = $('#modal');
    m.querySelectorAll('[data-pk]').forEach(x => x.onclick = () => { const d = deckById(x.dataset.pk); if (!d) return; if (d.w.includes(id)) d.w = d.w.filter(y => y !== id); else addTo(d, id); A.save(); draw(); });
    m.querySelector('#pk-new').onsubmit = ev => { ev.preventDefault(); const d = newDeck(m.querySelector('#pk-name').value); if (!d) return; addTo(d, id); A.save(); A.toast(T(`"${d.name}" destesine eklendi`, `Added to "${d.name}"`)); draw(); };
    const go = m.querySelector('[data-pk-go]'); if (go) go.onclick = () => { m.hidden = true; m.innerHTML = ''; };
  };
  ensureLevels([id]).then(draw);
}

/* ---- deste sayfası ---- */
V.desteler = {
  html() {
    return `<div class="crumbs"><a href="#vocab">${T('Kelime', 'Vocabulary')}</a></div>
    <div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">${T('Destelerim', 'My decks')}</h2>${tag()}</div>
    <div id="dk-box"><p class="muted">${T('Hazırlanıyor…', 'Preparing…')}</p></div>`;
  },
  bind() {
    if (!perk()) { $('#dk-box').innerHTML = locked(); return; }
    const d = openDeck && deckById(openDeck);
    if (d) ensureDeck(d).then(() => { if ($('#dk-box')) drawDeck(d); }); else drawList();
  }
};
function drawList() {
  openDeck = null;
  const D = decks(), favs = Object.keys(A.S.fav || {}).filter(id => ITEM[id] || /^(kj:|n\dv)/.test(id)), weakW = weakList().filter(x => x.kind === 'word' || x.kind === 'kanji');
  $('#dk-box').innerHTML = `<p class="lead">${T('Kendi kelime ve kanji destelerini kur, burada çalış ya da Anki\'ye aktar.', 'Build your own word and kanji decks, study them here or export them to Anki.')}</p>
    <ol class="rg-steps">
      <li><b>${T('Deste kur', 'Create a deck')}</b> ${T('(ör. "Sınav listem", "Anime kelimeleri")', '(e.g. "My exam list", "Anime words")')}</li>
      <li><b>${T('Kart ekle', 'Add cards')}</b>: ${T('uygulamanın her yerindeki <b>＋ Deste</b> düğmesiyle, deste içinde arayarak, kendin yazarak ya da listeni toplu yapıştırarak', 'with the <b>＋ Deck</b> button anywhere in the app, by searching in the deck, writing your own card or pasting a whole list')}</li>
      <li><b>${T('Çalış', 'Study')}</b>: ${T('kartlarla ya da testle; istersen Anki\'ye aktar', 'with cards or a quiz; export to Anki if you like')}</li></ol>
    ${D.length ? `<div class="grid2">${D.map(d => { const st = deckStats(d); return `<button type="button" class="card rg-deck" data-deck="${esc(d.id)}"><b>${esc(d.name)}</b><span class="muted sm">${T(`${st.n} kart`, `${st.n} cards`)}${st.k ? ' · ' + T(`${st.k} kanji`, `${st.k} kanji`) : ''} · ${T(`${st.learned} öğrenildi`, `${st.learned} learned`)}${st.due ? ' · <b>' + T(`${st.due} tekrar zamanı`, `${st.due} due`) + '</b>' : ''}</span></button>`; }).join('')}</div>` : ''}
    <form class="card row" id="dk-new" style="gap:8px;align-items:flex-end;margin-top:12px"><label style="flex:1">${T('Yeni deste adı', 'New deck name')}<input type="text" id="dk-name" maxlength="40" required style="width:100%"></label><button class="btn pri" type="submit">${T('Oluştur', 'Create')}</button></form>
    ${weakW.length || favs.length ? `<p class="row" style="gap:8px;flex-wrap:wrap">${weakW.length ? `<button type="button" class="btn ghost" id="dk-fromweak">${T('Zorlandıklarımdan deste', 'Deck from what I struggle with')} (${Math.min(weakW.length, 100)})</button>` : ''}${favs.length ? `<button type="button" class="btn ghost" id="dk-fromfav">${T('Favorilerimden deste', 'Deck from my favourites')} (${favs.length})</button>` : ''}</p>` : ''}`;
  $$('[data-deck]').forEach(b => b.onclick = () => { openDeck = b.dataset.deck; V.desteler.bind(); window.scrollTo(0, 0); });
  const open = d => { A.save(); openDeck = d.id; V.desteler.bind(); window.scrollTo(0, 0); };
  $('#dk-new').onsubmit = e => { e.preventDefault(); const d = newDeck($('#dk-name').value); if (d) open(d); };
  const fw = $('#dk-fromweak'); if (fw) fw.onclick = () => { const d = newDeck(T('Zorlandıklarım', 'My weak spots') + ' ' + today()); if (!d) return; weakW.slice(0, 100).forEach(x => addTo(d, x.id)); open(d); };
  const ff = $('#dk-fromfav'); if (ff) ff.onclick = () => { const d = newDeck(T('Favorilerim', 'My favourites')); if (!d) return; favs.forEach(id => addTo(d, id)); open(d); };
}
let tab = 'ara', sortBy = 'add';
function drawDeck(d, keep) {
  const st = deckStats(d);
  let rows = d.w.map(info).filter(Boolean);
  if (sortBy === 'jp') rows.sort((a, b) => a.rd.localeCompare(b.rd, 'ja'));
  else if (sortBy === 'weak') rows.sort((a, b) => weakScore(A.S.items[b.id] || {}) - weakScore(A.S.items[a.id] || {}));
  const tabs = [['ara', T('Ara', 'Search')], ['yaz', T('Kendin yaz', 'Write your own')], ['toplu', T('Toplu ekle', 'Bulk add')]];
  $('#dk-box').innerHTML = `<p><button type="button" class="btn sm ghost" id="dk-back">← ${T('Tüm desteler', 'All decks')}</button></p>
    <div class="card"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0" id="dk-title">${esc(d.name)}</h3><button type="button" class="btn sm ghost" id="dk-ren" aria-label="${esc(T('Adını değiştir', 'Rename'))}">✎</button></div>
    <p class="muted sm" style="margin:4px 0 10px">${T(`${st.n} kart`, `${st.n} cards`)}${st.k ? ' · ' + T(`${st.k} kanji`, `${st.k} kanji`) : ''} · ${T(`${st.learned} öğrenildi`, `${st.learned} learned`)} · ${T(`${st.fresh} yeni`, `${st.fresh} new`)}${st.due ? ' · <b>' + T(`${st.due} tekrar zamanı`, `${st.due} due`) + '</b>' : ''}</p>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <button type="button" class="btn pri" id="dk-cards" ${rows.length ? '' : 'disabled'}>${T('Kartlarla çalış', 'Study with cards')}</button>
      <button type="button" class="btn" id="dk-quiz" ${rows.length >= 2 ? '' : 'disabled'}>${T('Test', 'Quiz')}</button>
      <button type="button" class="btn" id="dk-anki" ${rows.length ? '' : 'disabled'}>${T("Anki'ye aktar", 'Export to Anki')}</button>
      <button type="button" class="btn ghost" id="dk-copy" ${rows.length ? '' : 'disabled'}>${T('Panoya kopyala', 'Copy')}</button></div>
    <details class="rg-opts"><summary>${T('Çalışma ayarları', 'Study settings')}</summary>
      <label>${T('Yön', 'Direction')} <select id="dk-dir"><option value="jp">${T('Japonca → anlam', 'Japanese → meaning')}</option><option value="mean">${T('Anlam → Japonca', 'Meaning → Japanese')}</option><option value="mix">${T('Karışık', 'Mixed')}</option></select></label>
      <label>${T('Hangi kartlar', 'Which cards')} <select id="dk-which"><option value="all">${T('Hepsi (en zayıflar önce)', 'All (weakest first)')}</option><option value="due">${T('Yalnız tekrar zamanı gelenler ve yeniler', 'Only due and new cards')}</option><option value="rand">${T('Rastgele', 'Random')}</option></select></label>
      <label>${T('En fazla', 'At most')} <select id="dk-max"><option>10</option><option selected>20</option><option>50</option><option value="9999">${T('Hepsi', 'All')}</option></select></label>
      <p class="muted sm">${T('Kartta "Biliyorum / Bilmiyorum" cevabın aralıklı tekrar sistemine yazılır; kart, unutmaya başlayacağın gün yeniden gelir.', 'Your "Know / Don\'t know" goes into spaced repetition; the card comes back when you are about to forget it.')}</p></details>
    <p class="muted sm" id="dk-msg" role="status"></p></div>
    <div class="card"><div class="rg-tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" class="rg-tab ${tab === k ? 'on' : ''}" aria-selected="${tab === k}" data-tab="${k}">${t}</button>`).join('')}</div>
    <div id="dk-add"></div></div>
    ${rows.length ? `<div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:8px 0">${T('Kartlar', 'Cards')}</h3><label class="sm">${T('Sırala', 'Sort')} <select id="dk-sort"><option value="add" ${sortBy === 'add' ? 'selected' : ''}>${T('Eklenme', 'Added')}</option><option value="jp" ${sortBy === 'jp' ? 'selected' : ''}>${T('Okunuş', 'Reading')}</option><option value="weak" ${sortBy === 'weak' ? 'selected' : ''}>${T('En zayıf', 'Weakest')}</option></select></label></div>
    <div class="scroll"><table class="atable rg-dtable"><thead><tr><th>${T('Japonca', 'Japanese')}</th><th>${T('Okunuş', 'Reading')}</th><th>${T('Anlam', 'Meaning')}</th><th></th></tr></thead><tbody>
    ${rows.map(f => `<tr><td class="jp">${esc(f.jp)} ${kindPill(f)}${A.isLearned && A.isLearned(f.id) ? ' <span title="' + esc(T('Öğrenildi', 'Learned')) + '">✓</span>' : ''}</td><td class="jp">${esc(f.rd)}</td><td>${esc(f.mean)}${f.note ? `<div class="muted sm">${esc(f.note)}</div>` : ''}</td><td class="nowrap">${f.my ? `<button type="button" class="btn sm ghost" data-ed="${esc(f.id)}" aria-label="${esc(T('Düzenle', 'Edit'))}">✎</button>` : ''}<button type="button" class="btn sm ghost" data-rm="${esc(f.id)}" aria-label="${esc(T('Desteden çıkar', 'Remove from deck'))}">✕</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">${T('Deste boş. Yukarıdan kart ekle ya da uygulamada gezerken ＋ Deste düğmesine bas.', 'The deck is empty. Add cards above, or press ＋ Deck while browsing the app.')}</p>`}
    <p style="margin-top:16px"><button type="button" class="btn sm ghost" id="dk-del">${T('Desteyi sil', 'Delete deck')}</button></p>`;
  const msg = t => { const m = $('#dk-msg'); if (m) m.textContent = t; };
  const redraw = k => { const y = window.scrollY; drawDeck(d, k); window.scrollTo(0, y); };
  $('#dk-back').onclick = () => { drawList(); window.scrollTo(0, 0); };
  $('#dk-ren').onclick = () => {
    const h = $('#dk-title'); h.innerHTML = `<form id="dk-rf" class="row" style="gap:6px"><input id="dk-rn" maxlength="40" value="${esc(d.name)}"><button class="btn sm pri">${T('Kaydet', 'Save')}</button></form>`;
    $('#dk-rn').focus(); $('#dk-rf').onsubmit = e => { e.preventDefault(); const n = clean1($('#dk-rn').value, 40); if (n) { d.name = n; A.save(); } redraw(); };
  };
  const pickIds = () => {
    const which = $('#dk-which').value, max = +$('#dk-max').value, t = today();
    let ids = d.w.filter(id => ITEM[id]);
    if (which === 'due') ids = ids.filter(id => !A.S.items[id] || (A.S.items[id].b > 0 && A.S.items[id].due <= t));
    ids = which === 'rand' ? shuffle(ids) : ids.slice().sort((a, b) => weakScore(A.S.items[b] || {}) - weakScore(A.S.items[a] || {}));
    return ids.slice(0, max);
  };
  $('#dk-cards').onclick = () => { const ids = pickIds(); if (!ids.length) return msg(T('Bu ayarla çalışılacak kart yok; bugün hepsini tekrar etmişsin.', 'No cards for these settings; you have reviewed them all today.')); cards(d, shuffle(ids), $('#dk-dir').value); };
  $('#dk-quiz').onclick = () => {
    const ids = pickIds(), dir = $('#dk-dir').value; if (!ids.length) return msg(T('Bu ayarla soru yok.', 'No questions for these settings.'));
    const q = id => ITEM[id].kind === 'kanji' ? A.qKanji(id) : A.qWord(id, (dir === 'mix' ? Math.random() < 0.5 : dir === 'mean') ? 'tr2jp' : 'jp2tr');
    A.startSession(shuffle(ids).map(q).filter(Boolean), { title: d.name, back: '#decks' });
  };
  const tsv = () => ['#separator:tab', '#html:false', '#tags column:7', '#columns:Japanese\tReading\tMeaning\tExample\tExample meaning\tNotes\tTags']
    .concat(rows.map(f => [f.jp, f.rd, f.mean, f.ex, f.exm, f.note, ['RoninGakuen', f.kind === 'kanji' ? 'kanji' : 'kelime', f.my ? 'kendi' : '', f.lv].filter(Boolean).join(' ')].map(x => clean1(x, 400)).join('\t'))).join('\n');
  $('#dk-anki').onclick = () => {
    try {
      const url = URL.createObjectURL(new Blob([tsv()], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = 'ronin-gakuen-' + d.name.replace(/[^\wÀ-ɏ぀-ヿ一-鿿-]+/g, '-').slice(0, 30) + '.txt';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      msg(T("Anki'de: Dosya → İçe aktar → bu dosyayı seç. Not tipi olarak \"Basic\" (iki yönlü kart için \"Basic (and reversed card)\") seç; alanlar kendiliğinden eşleşir.", 'In Anki: File → Import → pick this file. Choose the "Basic" note type ("Basic (and reversed card)" for both directions); fields match automatically.'));
    } catch (e) { msg(T('İndirme bu cihazda çalışmadı; "Panoya kopyala"yı dene.', 'Download did not work here; try "Copy".')); }
  };
  $('#dk-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(tsv()); msg(T("Kopyalandı. Bir metin dosyasına yapıştırıp .txt olarak kaydet, sonra Anki'de içe aktar.", 'Copied. Paste into a text file, save it as .txt, then import it in Anki.')); }
    catch (e) { msg(T('Kopyalanamadı.', 'Could not copy.')); }
  };
  $('#dk-del').onclick = e => {
    const b = e.currentTarget; if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = T(`Emin misin? ${d.w.length} kart silinir. Tekrar bas`, `Sure? ${d.w.length} cards will go. Press again`); return; }
    A.S.decks = decks().filter(x => x.id !== d.id); A.save(); drawList();
  };
  $$('[data-rm]').forEach(b => b.onclick = () => { d.w = d.w.filter(x => x !== b.dataset.rm); A.save(); redraw(); });
  $$('[data-ed]').forEach(b => b.onclick = () => { tab = 'yaz'; redraw({ edit: b.dataset.ed }); const f = $('#dy-jp'); if (f) f.scrollIntoView({ block: 'center' }); });
  const so = $('#dk-sort'); if (so) so.onchange = () => { sortBy = so.value; redraw(); };
  $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; redraw(); });
  addPanel(d, keep || {}, redraw);
}
function addPanel(d, keep, redraw) {
  const box = $('#dk-add'), msg = t => { const m = $('#dk-amsg'); if (m) m.innerHTML = t; };
  if (tab === 'ara') {
    box.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><input type="search" id="dk-q" placeholder="${esc(T('Japonca, okunuş ya da anlam', 'Japanese, reading or meaning'))}" style="flex:1;min-width:180px" autocomplete="off" lang="ja" aria-label="${esc(T('Ara', 'Search'))}">
      <select id="dk-type" aria-label="${esc(T('Tür', 'Type'))}"><option value="">${T('Kelime + kanji', 'Words + kanji')}</option><option value="word">${T('Kelime', 'Words')}</option><option value="kanji">Kanji</option></select>
      <select id="dk-src" aria-label="${esc(T('Seviye', 'Level'))}">${LEVELS.map(L => `<option ${L === (keep.L || (A.S.settings && A.S.settings.level) || 'N5') ? 'selected' : ''}>${L}</option>`).join('')}</select></div>
      <p class="muted sm" id="dk-amsg" role="status">${T('İpucu: romaji de yazabilirsin (ör. "taberu").', 'Tip: you can type romaji too (e.g. "taberu").')}</p><ul class="rg-dkres" id="dk-res"></ul>`;
    let tq = null;
    const search = () => {
      let q = norm($('#dk-q').value.trim()); const L = $('#dk-src').value, ty = $('#dk-type').value, out = $('#dk-res');
      if (!q) { out.innerHTML = ''; return; }
      const qk = /^[a-z\s-]+$/.test(q) && A.romajiToKana ? A.romajiToKana(q, true, 'h') : null;
      const inDeck = new Set(d.w);
      const hit = id => { const x = ITEM[id]; if (x.kind === 'word') { if (id.startsWith('my:') || (x.lv || 'N5') !== L) return false; return norm(x.w).includes(q) || norm(x.r).includes(q) || (qk && x.r.includes(qk)) || norm(x.tr).includes(q); }
        if (x.kind === 'kanji') { if (lvOf(id) !== L) return false; return (x.ch || '').includes(q) || norm(x.tr || x.en).includes(q) || (x.on || []).concat(x.kun || []).some(r => norm(r).includes(q) || (qk && A.toH && A.toH(r).replace(/[.-]/g, '').includes(qk))); }
        return false; };
      const hits = Object.keys(ITEM).filter(id => (ty ? ITEM[id].kind === ty : (ITEM[id].kind === 'word' || ITEM[id].kind === 'kanji')) && hit(id)).slice(0, 40);
      out.innerHTML = hits.length ? hits.map(id => { const f = info(id), on = inDeck.has(id); return `<li><span class="jp" style="font-size:18px">${esc(f.jp)}</span> <span class="muted jp">${esc(f.rd.slice(0, 30))}</span> ${kindPill(f)} · ${esc(String(f.mean).slice(0, 50))} <button type="button" class="btn sm ${on ? 'ghost' : ''}" data-add="${esc(id)}" ${on ? 'disabled' : ''}>${on ? '✓' : '+ ' + T('Ekle', 'Add')}</button></li>`; }).join('')
        : `<li class="muted">${T('Sonuç yok. Başka bir seviyede olabilir, ya da "Kendin yaz" ile kendi kartını ekle.', 'No results. It may be in another level, or add it with "Write your own".')}</li>`;
      out.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { if (addTo(d, b.dataset.add)) A.save(); redraw({ q: $('#dk-q').value, L: $('#dk-src').value, ty: $('#dk-type').value }); const q2 = $('#dk-q'); if (q2) q2.focus({ preventScroll: true }); });
    };
    const load = () => { const L = $('#dk-src').value; return (L === 'N5' || !A.loadLevel ? Promise.resolve() : A.loadLevel(L)).catch(() => msg(T('Seviye yüklenemedi.', 'Could not load the level.'))); };
    $('#dk-q').oninput = () => { clearTimeout(tq); tq = setTimeout(search, 150); };
    $('#dk-src').onchange = () => load().then(search);
    $('#dk-type').onchange = search;
    if (keep.ty) $('#dk-type').value = keep.ty;
    load().then(() => { if (keep.q) { $('#dk-q').value = keep.q; search(); } });
  } else if (tab === 'yaz') {
    const e = keep.edit && myWords()[keep.edit] ? myWords()[keep.edit] : null;
    box.innerHTML = `<form id="dk-yaz" class="rg-yaz" style="margin-top:10px">
      <p class="muted sm">${T('Listelerde olmayan bir kelime, deyim ya da kanji için kendi kartını yaz. Uygulamada zaten varsa onun hazır bilgisi (örnek cümle, ses) kullanılır.', 'Write your own card for a word, phrase or kanji that is not in the lists. If the app already has it, its ready-made info (example, audio) is used.')}</p>
      <label>${T('Japonca', 'Japanese')} *<input id="dy-jp" required maxlength="40" lang="ja" value="${esc(e ? e.w : '')}"></label>
      <label>${T('Okunuş (kana)', 'Reading (kana)')}<input id="dy-rd" maxlength="60" lang="ja" value="${esc(e && e.r !== e.w ? e.r : '')}"></label>
      <label>${T('Anlam', 'Meaning')} *<input id="dy-mn" maxlength="160" value="${esc(e ? e.tr : '')}"></label>
      <label>${T('Örnek cümle (isteğe bağlı)', 'Example sentence (optional)')}<input id="dy-ex" maxlength="200" lang="ja" value="${esc(e ? e.ex : '')}"></label>
      <label>${T('Not (isteğe bağlı)', 'Note (optional)')}<input id="dy-nt" maxlength="200" value="${esc(e ? e.note : '')}"></label>
      <div class="row" style="gap:8px"><button class="btn pri" type="submit">${e ? T('Kaydet', 'Save') : T('Desteye ekle', 'Add to deck')}</button></div>
      <p class="muted sm" id="dk-amsg" role="status"></p></form>`;
    if (A.attachKanaIME) { A.attachKanaIME($('#dy-rd'), {}); }
    $('#dk-yaz').onsubmit = ev => {
      ev.preventDefault();
      const jp = $('#dy-jp').value, rd = $('#dy-rd').value, mn = $('#dy-mn').value;
      if (!clean1(mn)) { const known = resolve(jp, rd, '', '', ''); if (!known) return msg(T('Bu kelime listelerde yok; anlamını da yaz.', 'This word is not in the lists; add its meaning too.')); }
      if (e && keep.edit) { myWords()[keep.edit] = Object.assign(myWords()[keep.edit], { w: clean1(jp, 40), r: clean1(rd, 60) || clean1(jp, 40), tr: clean1(mn, 160), ex: clean1($('#dy-ex').value, 200), note: clean1($('#dy-nt').value, 200) }); regMy(keep.edit); A.save(); redraw(); return; }
      const id = resolve(jp, rd, mn, $('#dy-ex').value, $('#dy-nt').value); if (!id) return;
      const added = addTo(d, id); A.save(); redraw();
      const m = $('#dk-amsg'); if (m) m.textContent = added ? T(`Eklendi: ${info(id).jp}${id.startsWith('my:') ? '' : ' (uygulamadaki hazır kart)'}`, `Added: ${info(id).jp}${id.startsWith('my:') ? '' : ' (the app\'s ready-made card)'}`) : T('Bu kart zaten destede.', 'This card is already in the deck.');
      const j = $('#dy-jp'); if (j) j.focus();
    };
  } else {
    box.innerHTML = `<div style="margin-top:10px"><p class="muted sm">${T('Her satıra bir kart. Yalnız Japoncayı yazarsan uygulamadaki karşılığı bulunur. Kendi kartın için noktalı virgül ya da sekmeyle ayır: <span class="jp">Japonca ; okunuş ; anlam ; örnek</span>. Anki ya da Excel\'den kopyaladığın sütunlar da olur.', 'One card per line. Write only the Japanese and the app finds it. For your own card separate with semicolons or tabs: <span class="jp">Japanese ; reading ; meaning ; example</span>. Columns copied from Anki or Excel work too.')}</p>
      <textarea id="dk-bulk" rows="7" class="ta" lang="ja" placeholder="${esc('食べる\n水\n猫 ; ねこ ; kedi\n木漏れ日 ; こもれび ; ağaç arasından süzülen güneş ışığı')}"></textarea>
      <div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn pri" id="dk-bgo">${T('Ekle', 'Add')}</button></div>
      <p class="sm" id="dk-amsg" role="status"></p></div>`;
    $('#dk-bgo').onclick = () => ensureLevels([]).then(() => Promise.all(['N4', 'N3', 'N2', 'N1'].map(L => A.loadLevel ? A.loadLevel(L).catch(() => { }) : null))).then(() => {
      const lines = $('#dk-bulk').value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 500);
      let ok = 0, dup = 0; const miss = [];
      for (const l of lines) {
        const p = l.split(/\t|\s*;\s*/);
        const id = resolve(p[0], p.length > 2 ? p[1] : (p.length === 2 && /^[ぁ-んァ-ヶー]+$/.test(p[1]) ? p[1] : ''), p.length > 2 ? p[2] : (p.length === 2 && !/^[ぁ-んァ-ヶー]+$/.test(p[1]) ? p[1] : ''), p[3] || '', p[4] || '');
        if (!id) { miss.push(p[0]); continue; }
        if (addTo(d, id)) ok++; else dup++;
      }
      A.save(); redraw();
      msg(T(`<b>${ok}</b> kart eklendi.`, `<b>${ok}</b> cards added.`) + (dup ? ' ' + T(`${dup} kart zaten destedeydi.`, `${dup} were already in the deck.`) : '')
        + (miss.length ? '<br>' + T('Bulunamadı (anlamını da yazarsan kendi kartın olur): ', 'Not found (add a meaning to make your own card): ') + `<span class="jp">${esc(miss.slice(0, 20).join('、'))}</span>` : ''));
    });
  }
}
/* ---- kart çalışması: Japonca (ya da anlam) → çevir → Biliyorum / Bilmiyorum; cevap aralıklı tekrara yazılır ---- */
function cards(d, ids, dir) {
  let i = 0, known = 0; const again = [];
  const end = () => {
    $('#view').innerHTML = `<div class="sess"><h2 class="c">${esc(d.name)}</h2><p class="lead c">${T(`${known} / ${ids.length} kartı bildin.`, `You knew ${known} / ${ids.length} cards.`)}</p>
      <div class="row c" style="gap:8px">${again.length ? `<button class="btn pri" id="fc-again">${T(`Bilmediklerini tekrar et (${again.length})`, `Repeat the ones you missed (${again.length})`)}</button>` : ''}<button class="btn" id="fc-back">${T('Desteye dön', 'Back to the deck')}</button></div></div>`;
    const ag = $('#fc-again'); if (ag) ag.onclick = () => cards(d, shuffle(again), dir);
    $('#fc-back').onclick = () => A.route();
  };
  const show = () => {
    if (i >= ids.length) return end();
    const f = info(ids[i]); if (!f) { i++; return show(); }
    const rev = dir === 'mean' || (dir === 'mix' && Math.random() < 0.5);
    const front = rev ? `<div style="font-size:24px">${esc(f.mean)}</div>` : `<div class="jp" style="font-size:${[...f.jp].length > 5 ? 34 : 56}px">${esc(f.jp)}</div>`;
    $('#view').innerHTML = `<div class="sess"><div class="shead"><button class="btn sm" id="fc-x" aria-label="${esc(T('Bitir', 'Finish'))}">✕</button><div class="bar"><i style="width:${i / ids.length * 100}%"></i></div><span class="muted">${i + 1}/${ids.length}</span></div>
      <p class="prompt"><b>${esc(d.name)}</b> · ${rev ? T('Japoncasını hatırla', 'Recall the Japanese') : T('Anlamını ve okunuşunu hatırla', 'Recall the meaning and reading')}</p>
      <div class="flash rg-fc" id="fc-card" tabindex="0" role="button" aria-label="${esc(T('Kartı çevir', 'Flip card'))}"><div class="front">${front} ${kindPill(f)}</div>
      <div class="back" hidden>${rev ? `<div class="jp" style="font-size:40px">${esc(f.jp)}</div>` : ''}<div class="jp muted">${esc(f.rd)}</div>${rev ? '' : `<div><b>${esc(f.mean)}</b></div>`}${f.exr ? `<div class="jp sm" style="margin-top:8px">${A.fmt(f.exr)}</div><div class="muted sm">${esc(f.exm)}</div>` : f.ex ? `<div class="jp sm" style="margin-top:8px">${esc(f.ex)}</div>` : ''}${f.note ? `<div class="muted sm">📝 ${esc(f.note)}</div>` : ''}</div></div>
      <div class="row c" style="gap:8px;margin-top:12px"><button class="btn" id="fc-flip">${T('Çevir (boşluk)', 'Flip (space)')}</button></div>
      <div class="row c" id="fc-grade" style="gap:8px;margin-top:12px" hidden><button class="btn" id="fc-no">${T('Bilmiyorum (1)', "Don't know (1)")}</button><button class="btn pri" id="fc-yes">${T('Biliyorum (2)', 'Know it (2)')}</button></div></div>`;
    const flip = () => { const b = $('#fc-card .back'); if (!b || !b.hidden) return; b.hidden = false; $('#fc-grade').hidden = false; $('#fc-flip').hidden = true; if (f.say && A.speak) A.speak(f.say); $('#fc-yes').focus(); };
    const grade = ok => { if (ITEM[f.id]) A.grade(f.id, ok); if (ok) known++; else again.push(f.id); i++; show(); };
    $('#fc-card').onclick = flip; $('#fc-flip').onclick = flip;
    $('#fc-no').onclick = () => grade(false); $('#fc-yes').onclick = () => grade(true);
    $('#fc-x').onclick = () => A.route();
  };
  const key = e => {
    if (!$('#fc-card') && !$('#fc-back')) { document.removeEventListener('keydown', key); return; }
    if (!$('#fc-card')) return;
    if (e.key === ' ' || e.key === 'Enter') { if ($('#fc-card .back').hidden) { e.preventDefault(); $('#fc-card').click(); } }
    else if (!$('#fc-grade').hidden && e.key === '1') $('#fc-no').click();
    else if (!$('#fc-grade').hidden && e.key === '2') $('#fc-yes').click();
  };
  document.addEventListener('keydown', key);
  window.scrollTo(0, 0); show();
}
const norm = s => String(s || '').toLocaleLowerCase('tr-TR').normalize('NFKC');
// sayfadan çıkınca açık deste unutulsun (menüden gelince liste görünsün)
window.addEventListener('hashchange', () => { const h = A.rt ? A.rt((location.hash || '').slice(1)) : ''; if (h !== 'desteler') openDeck = null; });
})();
