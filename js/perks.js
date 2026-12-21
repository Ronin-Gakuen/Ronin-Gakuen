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
  if (/^(jm|my):/.test(id)) return '';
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
// "Yeni içerikte öncelik": yeni eklenen içerik, eklendiği günden EARLY_DAYS gün sonra herkese açılır; Premium hemen erişir.
const EARLY_DAYS = 14;
A.earlyAccess = added => !added || perk() || (Date.now() - Date.parse(added + 'T00:00:00Z')) >= EARLY_DAYS * 864e5;
const earlyOpenDate = added => new Date(Date.parse(added + 'T00:00:00Z') + EARLY_DAYS * 864e5).toLocaleDateString(T('tr-TR', 'en-GB'), { day: 'numeric', month: 'long' });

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
// Zayıflık bugünkü duruma göre: hiç yanlış yapılmamış öğe zayıf değildir; yanlış yapılmış öğe, hafızada oturana kadar
// (FSRS kararlılığı 14 günü geçene ve hatırlama %85'in üstüne çıkana kadar) listede kalır, sonra kendiliğinden düşer.
const recallOf = id => { try { return A.fsrs ? A.fsrs.recall(id) : null; } catch (e) { return null; } };
const stabOf = id => { try { return A.fsrs ? A.fsrs.stability(id) : 0; } catch (e) { return 0; } };
const isWeak = (id, it) => {
  if (!(it.e > 0) || !(it.n > 0)) return false;
  const r = recallOf(id), st = stabOf(id);
  if (A.fsrs) return (it.b || 0) <= 1 || (r != null && r < 0.85) || st < 14;
  return (it.e || 0) >= 2 || (it.b || 0) <= 3;
};
const weakScore = (id, it) => { const r = recallOf(id); return (r == null ? 0.5 : 1 - r) * 4 + ((it.b || 0) <= 1 ? 2 : 0) + Math.min(it.e || 0, 6) * 0.5 + ((A.fsrs && A.fsrs.difficulty(id)) || 5) / 5; };
function weakList() {
  return Object.entries(A.S.items || {}).filter(([id, it]) => ITEM[id] && KINDS.some(k => k[0] === ITEM[id].kind) && isWeak(id, it))
    .map(([id, it]) => ({ id, it, sc: weakScore(id, it), kind: ITEM[id].kind, lv: ITEM[id].kind === 'kana' ? 'kana' : lvOf(id) })).sort((a, b) => b.sc - a.sc);
}
// neden zayıf: kısa açıklama
const whyWeak = (id, it) => {
  const r = recallOf(id), p = [];
  if ((it.b || 0) <= 1) p.push(T('son cevabın yanlıştı', 'last answer was wrong'));
  if (r != null) p.push(T(`şu an hatırlama %${Math.round(r * 100)}`, `recall now ${Math.round(r * 100)}%`));
  p.push(T(`${it.e} yanlış / ${it.n} cevap`, `${it.e} wrong / ${it.n} answers`));
  return p.join(' · ');
};
// alan bazında son 60 cevabın doğruluğu (okuma ve dinleme dahil)
const AREAS_W = [['kn', 'Kana', 'Kana', '#kana'], ['v', 'Kelime', 'Vocabulary', '#vocab'], ['k', 'Kanji', 'Kanji', '#kanji'], ['g', 'Gramer', 'Grammar', '#lessons'], ['rd', 'Okuma', 'Reading', '#reading'], ['ls', 'Dinleme', 'Listening', '#listening']];
function areaRows() {
  const H = A.S.hist || {};
  return AREAS_W.map(([a, tr, en, href]) => { const h = H[a] || []; return { a, name: T(tr, en), href, n: h.length, p: h.length ? Math.round(h.reduce((x, y) => x + y, 0) / h.length * 100) : null }; });
}
// okuma ve dinleme: puanı düşük kalan metin ve diyaloglar (tekrar için bağlantı)
function lowTexts() {
  const out = [], LV = A.S.lv || {}, JDx = window.JD || {};
  ['N4', 'N3', 'N2', 'N1'].forEach(L => {
    const st = LV[L] || {}, D = (JDx.lv && JDx.lv[L]) || {}, lo = L.toLowerCase();
    const name = (arr, id) => { const x = (arr || []).find(y => y.id === id); return x ? x.title : id; };
    Object.entries(st.rd || {}).forEach(([id, v]) => { if (v && v.p < 80) out.push({ k: 'rd', L, t: name(D.read, id), p: v.p, href: `#lv-${lo}-reading-${id}` }); });
    Object.entries(st.ls || {}).forEach(([id, v]) => { if (v && v.p < 80) out.push({ k: 'ls', L, t: name(D.listen, id), p: v.p, href: `#lv-${lo}-listening-${id}` }); });
  });
  const n5 = LV.N5 || {}, pass = A.LISTEN_PASS || 70;
  Object.entries(n5.ls || {}).forEach(([id, v]) => { if (v && v.att && v.best < pass) { const x = (JDx.listening || []).find(y => y.id === id); out.push({ k: 'ls', L: 'N5', t: x ? x.title : id, p: v.best, href: `#listening-${String(id).toLowerCase()}` }); } });
  Object.entries(A.S.rx || {}).forEach(([id, v]) => { if (v && v.p < 80) { let t = id, L = ''; try { for (const l of ['N5', 'N4', 'N3', 'N2', 'N1']) { const x = (A.readXList ? A.readXList(l) : []).find(y => y.id === id); if (x) { t = x.title; L = l; break; } } } catch (e) { } out.push({ k: 'rd', L, t, p: v.p, href: `#reading-${id}` }); } });
  return out.sort((a, b) => a.p - b.p);
}
function ltCard() {
  const LT = lowTexts().slice(0, 8);
  return LT.length ? `<div class="card"><b>${T('Tekrar edilecek okuma ve dinlemeler', 'Reading and listening to redo')}</b>
    <p class="muted sm" style="margin:4px 0 8px">${T('%80\'in altında kalan metin ve diyaloglar. Bu bölümler tek kartla değil, metnin tamamıyla çalışılır: önce dinle ya da oku, sonra soruları yeniden çöz.', 'Texts and dialogues below 80%. Redo the whole text: read or listen first, then answer again.')}</p>
    <div class="rg-wka">${LT.map(x => `<a class="rg-wka-r" href="${x.href}"><span>${x.k === 'ls' ? '🎧' : '📖'} ${x.L ? x.L + ' · ' : ''}${esc(x.t)}</span><span class="rg-nlv-bar"><i style="width:${x.p}%;background:${x.p >= 60 ? '#e0a106' : 'var(--red,#d33)'}"></i></span><b>%${x.p}</b></a>`).join('')}</div></div>` : '';
}
// gelişim: zayıf öğe sayısının günlük kaydı (son 30 gün)
function noteWeak(n) { const h = A.S.wkHist || (A.S.wkHist = []); const d = today(); const last = h[h.length - 1]; if (last && last.d === d) last.n = n; else h.push({ d, n }); if (h.length > 30) h.splice(0, h.length - 30); }
function trend(n) {
  const h = A.S.wkHist || [], wk = new Date(Date.now() - 7 * 864e5).toLocaleDateString('sv-SE');
  const old = h.filter(x => x.d <= wk).pop() || (h[0] && h[0].d < today() ? h[0] : null);
  if (!old) return '';
  const diff = n - old.n;
  return diff < 0 ? `<p class="sm">📉 ${T(`Zayıf öğe sayın ${old.n} → ${n}: ${-diff} tanesi artık oturdu. Böyle devam!`, `Weak items ${old.n} → ${n}: ${-diff} are now solid. Keep going!`)}</p>`
    : diff > 0 ? `<p class="sm">📈 ${T(`Zayıf öğe sayın ${old.n} → ${n}. Yeni öğrendiklerinde yanlışlar normaldir; buradaki testi haftada birkaç kez yap.`, `Weak items ${old.n} → ${n}. New material brings mistakes; drill here a few times a week.`)}</p>`
      : `<p class="sm">${T(`Zayıf öğe sayın bir haftadır ${n}.`, `Weak items unchanged at ${n} for a week.`)}</p>`;
}
const glyphOf = id => { const x = ITEM[id]; if (!x) return ''; return x.kind === 'kana' ? x.ch : x.kind === 'kanji' ? x.ch : x.kind === 'word' ? x.w : A.plain(String(x.q || '')).slice(0, 18) + '…'; };
const meanOf = id => { const x = ITEM[id]; if (!x) return ''; return x.kind === 'kana' ? (x.ro || [])[0] : x.kind === 'gram' ? x.a : x.tr; };

V.zayif = {
  html() {
    return `<div class="crumbs"><a href="#exams">${T('Sınavlar', 'Exams')}</a></div>
    <div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">${T('Zayıf noktaların', 'Your weak spots')}</h2>${tag()}</div>
    <p class="lead">${T('En çok yanlış yaptığın kana, kanji, kelime ve gramer soruları ile deneme sınavlarında kaçırdığın sorulardan sana özel bir test kurar. Önce en çok zorlandıkların gelir; bir öğe hafızanda oturunca (birkaç gün arayla doğru cevaplayınca) listeden kendiliğinden düşer.', 'Builds a test just for you from the kana, kanji, words and grammar you miss most and from mock exam questions you got wrong. The hardest come first; they drop off as you get them right.')}</p>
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
    $('#wk-box').innerHTML = ltCard() + `<div class="card"><p>${T('Henüz zayıf noktan yok: yeterince yanlış yapılmış bir soru birikmedi. Birkaç ders, tekrar ya da bir deneme sınavı yaptıktan sonra buraya dön.', 'No weak spots yet: not enough missed questions. Come back after a few lessons, reviews or a mock exam.')}</p>
      <div class="row"><a class="btn pri" href="#today">${T('Bugünün programı', "Today's plan")}</a><a class="btn" href="#mock-exam">${T('Deneme sınavı', 'Mock exam')}</a></div></div>`;
    return;
  }
  const chk = (v, label, n) => `<label class="chk rg-kchk"><input type="checkbox" name="wk-k" value="${v}" ${n ? 'checked' : 'disabled'}> ${esc(label)} <span class="muted">(${n})</span></label>`;
  const top = W.slice(0, 12), AR = areaRows().filter(x => x.n >= 5), worst = AR.filter(x => x.p < 80).sort((a, b) => a.p - b.p)[0];
  noteWeak(W.length); A.save();
  const areaHtml = AR.length ? `<div class="card"><b>${T('Bölümlere göre (son 60 cevap)', 'By section (last 60 answers)')}</b>
    <div class="rg-wka">${AR.map(x => `<a class="rg-wka-r ${worst && x.a === worst.a ? 'worst' : ''}" href="${x.href}"><span>${esc(x.name)}</span><span class="rg-nlv-bar"><i style="width:${x.p}%;background:${x.p >= 80 ? 'var(--green,#2a9d5b)' : x.p >= 60 ? '#e0a106' : 'var(--red,#d33)'}"></i></span><b>%${x.p}</b></a>`).join('')}</div>
    ${worst ? `<p class="sm" style="margin:6px 0 0">${T(`En zayıf bölümün: <b>${esc(worst.name)}</b>. ${worst.a === 'rd' || worst.a === 'ls' ? 'Bu bölüm tek tek kartla değil, metinle çalışılır: satıra dokunarak oku ya da dinle, sonra soruları çöz.' : 'Aşağıdaki testte bu türü seçili tut.'}`, `Weakest section: <b>${esc(worst.name)}</b>.`)}</p>` : ''}${trend(W.length)}</div>` : trend(W.length);
  const ltHtml = ltCard();
  $('#wk-box').innerHTML = areaHtml + ltHtml + `<div class="card">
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
    <div class="scroll"><table class="atable"><thead><tr><th>${T('Öğe', 'Item')}</th><th>${T('Anlam / cevap', 'Meaning / answer')}</th><th>${T('Neden', 'Why')}</th><th>${T('Seviye', 'Level')}</th></tr></thead><tbody>
    ${top.map(x => `<tr><td class="jp">${esc(glyphOf(x.id))}</td><td>${esc(A.plain(String(meanOf(x.id) || '')).slice(0, 60))}</td><td class="sm muted">${esc(whyWeak(x.id, x.it))}</td><td>${esc(x.lv === 'kana' ? 'Kana' : x.lv)}</td></tr>`).join('')}</tbody></table></div>` : ''}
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
const DECK_MAX_FREE = 5, DECK_MAX_PREMIUM = 60, DECK_CARDS = 5000; // js/premium.js'teki metinlerle aynı tut
const deckMax = () => perk() ? DECK_MAX_PREMIUM : DECK_MAX_FREE;
// Kendi kartları (my:) ITEM'e her erişimde kaydedilir: hesaba giriş ya da buluttan yükleme A.S'yi sonradan değiştirir
const decks = () => { syncMy(); return Array.isArray(A.S.decks) ? A.S.decks : (A.S.decks = []); };
const deckById = id => decks().find(d => d.id === id);
const myWords = () => (A.S.myWords = A.S.myWords || {});
const clean1 = (x, n) => String(x || '').replace(/[<>"'\t\r\n]+/g, ' ').trim().slice(0, n || 120);
let openDeck = null;
const regMy = id => { const v = myWords()[id]; if (v && !ITEM[id]) ITEM[id] = Object.assign({ id, kind: 'word', ex: '', et: '', c: '' }, v); else if (v) Object.assign(ITEM[id], v); };
let mySeen = null;
function syncMy() { const m = myWords(); if (m === mySeen) return; mySeen = m; Object.keys(m).forEach(regMy); }
syncMy();
// Kartın gösterilecek bilgisi (kelime ya da kanji)
function info(id) {
  if (!ITEM[id] && /^my:/.test(id)) regMy(id);
  const x = ITEM[id]; if (!x) return null;
  if (x.kind === 'kanji') {
    const ws = (x.ws || []).map(w => ITEM[w]).filter(Boolean)[0];
    return { id, kind: 'kanji', jp: x.ch || x.k, rd: [(x.on || []).join('・'), (x.kun || []).join('・')].filter(Boolean).join(' / '), mean: x.tr || x.en || '', ex: ws ? `${ws.w} (${ws.r}) ${ws.tr}` : '', exm: '', note: '', lv: lvOf(id), say: ws ? ws.r : '' };
  }
  return { id, kind: 'word', my: id.startsWith('my:'), jm: !!x.jm || id.startsWith('jm:'), jp: x.w, rd: x.r || '', mean: x.tr || '', ex: A.plain(x.ex || ''), exr: x.ex || '', exm: x.et || '', note: x.note || '', lv: id.startsWith('my:') ? '' : lvOf(id), say: x.r || x.w };
}
const kindPill = f => f.kind === 'kanji' ? `<span class="pill">${T('Kanji', 'Kanji')}</span>` : f.jm ? `<span class="pill">${T('Sözlük', 'Dictionary')}</span>` : f.my ? `<span class="pill">${T('Kendi', 'Own')}</span>` : '';
const deckStats = d => {
  const ids = d.w.filter(id => ITEM[id]), t = today(), F = A.fsrs;
  const it = id => A.S.items[id];
  const studied = ids.filter(id => it(id) && it(id).n > 0);
  const st = id => (F ? F.stability(id) : (it(id).b || 0) * 3);
  const rs = F ? studied.map(id => F.recall(id)).filter(x => x != null) : [];
  const fc = [...Array(7)].map((_, k) => { const day = new Date(Date.now() + k * 864e5).toLocaleDateString('sv-SE'); return studied.filter(id => k === 0 ? it(id).due <= day : it(id).due === day).length; });
  return { n: d.w.length, k: ids.filter(id => ITEM[id].kind === 'kanji').length, learned: ids.filter(id => A.isLearned && A.isLearned(id)).length,
    due: studied.filter(id => it(id).due <= t).length, fresh: ids.length - studied.length,
    young: studied.filter(id => st(id) < 21).length, mature: studied.filter(id => st(id) >= 21).length,
    avg: rs.length ? Math.round(rs.reduce((x, y) => x + y, 0) / rs.length * 100) : null, fc, newLeft: newLeft(d) };
};
const newLeft = d => { const lim = d.np || 10; return d.nt && d.nt.d === today() ? Math.max(0, lim - d.nt.n) : lim; };
const noteNew = d => { if (!d.nt || d.nt.d !== today()) d.nt = { d: today(), n: 0 }; d.nt.n++; };
const ensureDeck = d => ensureLevels(d.w).then(() => d.w.some(id => id.startsWith('jm:')) ? loadDict() : null);
function addTo(d, id) { if (d.w.includes(id)) return false; if (d.w.length >= DECK_CARDS) { A.toast(T(`Bir destede en fazla ${DECK_CARDS} kart`, `At most ${DECK_CARDS} cards per deck`)); return false; } d.w.push(id); A.S.deckLast = d.id; return true; }
function newDeck(name) {
  name = clean1(name, 40); if (!name) return null;
  if (decks().length >= deckMax()) {
    if (perk()) A.toast(T(`En fazla ${DECK_MAX_PREMIUM} deste`, `At most ${DECK_MAX_PREMIUM} decks`));
    else A.modal(`<h3 style="margin-top:0">${T('Ücretsiz deste sınırına ulaştın', "You've reached the free deck limit")}</h3><p>${T(`Ücretsiz hesapta en fazla ${DECK_MAX_FREE} deste kurabilirsin. Premium ile sınırsıza yakın (${DECK_MAX_PREMIUM}) deste kurabilirsin.`, `Free accounts can have up to ${DECK_MAX_FREE} decks. Premium gives you up to ${DECK_MAX_PREMIUM} decks.`)}</p><a class="btn pri" href="#premium">Premium</a>`);
    return null;
  }
  const d = { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, w: [], c: today() }; decks().push(d); return d;
}
// yazılış/okunuş → kelime kimlikleri dizini (yeni seviye yüklenince yeniden kurulur)
let IDX = null, IDXn = 0;
function index() {
  const n = Object.keys(ITEM).length; if (IDX && IDXn === n) return IDX;
  IDX = { w: {}, r: {} }; IDXn = n;
  for (const id in ITEM) { const x = ITEM[id]; if (x.kind !== 'word' || /^(my|jm):/.test(id)) continue; (IDX.w[x.w] = IDX.w[x.w] || []).push(id); (IDX.r[x.r] = IDX.r[x.r] || []).push(id); }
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
  const f = info(id); if (!f) return; // desteler herkese ücretsiz (16 Ara 2026 kararı: kullanıcının kendi verisi kilitlenmez)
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
    <div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">${T('Destelerim', 'My decks')}</h2></div>
    <div id="dk-box"><p class="muted">${T('Hazırlanıyor…', 'Preparing…')}</p></div>`;
  },
  bind() {
    const d = openDeck && deckById(openDeck);
    if (!d && pendingLib) { libView = pendingLib; pendingLib = null; drawLib(); return; }
    if (d) ensureDeck(d).then(() => { if ($('#dk-box')) drawDeck(d); }); else { drawList(); if (!DICT && decks().some(x => x.w.some(id => id.startsWith('jm:')))) loadDict().then(() => { if ($('#dk-box') && !openDeck && !libView) drawList(); }); }
  }
};
// Silinen son deste bu oturum boyunca geri alınabilir (kart ilerlemesi zaten silinmez, yalnız liste)
let lastDel = null;
function drawList() {
  openDeck = null; libView = null;
  const D = decks(), favs = Object.keys(A.S.fav || {}).filter(id => ITEM[id] || /^(kj:|n\dv)/.test(id)), weakW = weakList().filter(x => x.kind === 'word' || x.kind === 'kanji');
  const dueAll = D.reduce((x, d) => x + deckStats(d).due, 0);
  $('#dk-box').innerHTML = `<p class="lead">${T('Kendi kelime ve kanji destelerini kur ya da hazır kütüphaneden seç. Uygulama her kartı ne zaman unutmaya başlayacağını hesaplar ve tam o gün karşına çıkarır.', 'Build your own word and kanji decks or pick from the ready-made library. The app works out when you are about to forget each card and shows it on exactly that day.')}</p>
    <div class="grid2 rg-dkhead">
      <button type="button" class="card rg-deck rg-lib" id="dk-lib"><b>📚 ${T('Hazır kütüphane', 'Ready-made library')}</b><span class="muted sm">${T('Doğal Japonca (gerçek kullanımda en sık 15.000 kelime) ve JLPT N5–N1 (8.100+ kelime, 2.300+ kanji); sıklığa, konuya, türe ve derse göre', 'Natural Japanese (15,000 most used words) and JLPT N5–N1 (8,100+ words, 2,300+ kanji); by frequency, topic, word type and lesson')}</span></button>
      <form class="card" id="dk-new"><label><b>${T('Kendi desteni kur', 'Build your own deck')}</b><input type="text" id="dk-name" maxlength="40" required style="width:100%;margin-top:6px" placeholder="${esc(T('ör. Sınav listem, Anime kelimeleri', 'e.g. My exam list, Anime words'))}"></label><button class="btn pri" type="submit" style="margin-top:8px">${T('Oluştur', 'Create')}</button></form>
    </div>
    ${D.length ? `<h3>${T('Destelerim', 'My decks')}${dueAll ? ` <span class="pill red">${T(`bugün ${dueAll} tekrar`, `${dueAll} due today`)}</span>` : ''}</h3>
    ${!perk() ? `<p class="muted sm">${T(`${D.length}/${DECK_MAX_FREE} ücretsiz deste kullanıldı.`, `${D.length}/${DECK_MAX_FREE} free decks used.`)} <a href="#premium">${T(`Premium ile ${DECK_MAX_PREMIUM}'a kadar`, `Up to ${DECK_MAX_PREMIUM} with Premium`)}</a></p>` : ''}
    <div class="grid2">${D.map(d => { const st = deckStats(d), todo = st.due + Math.min(st.newLeft, st.fresh); return `<button type="button" class="card rg-deck" data-deck="${esc(d.id)}"><b>${esc(d.name)}</b><span class="muted sm">${T(`${st.n} kart`, `${st.n} cards`)}${st.k ? ' · ' + T(`${st.k} kanji`, `${st.k} kanji`) : ''} · ${T(`${st.mature} oturmuş`, `${st.mature} mature`)}${st.avg != null ? ' · ' + T(`hatırlama %${st.avg}`, `recall ${st.avg}%`) : ''}</span>${todo ? `<span class="sm"><b>${T(`Bugün: ${st.due} tekrar, ${Math.min(st.newLeft, st.fresh)} yeni`, `Today: ${st.due} due, ${Math.min(st.newLeft, st.fresh)} new`)}</b></span>` : `<span class="sm muted">${T('Bugünlük bitti ✓', 'Done for today ✓')}</span>`}</button>`; }).join('')}</div>` : ''}
    ${weakW.length || favs.length ? `<p class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px">${weakW.length ? `<button type="button" class="btn ghost" id="dk-fromweak">${T('Zorlandıklarımdan deste', 'Deck from what I struggle with')} (${Math.min(weakW.length, 100)})</button>` : ''}${favs.length ? `<button type="button" class="btn ghost" id="dk-fromfav">${T('Favorilerimden deste', 'Deck from my favourites')} (${favs.length})</button>` : ''}</p>` : ''}
    <details class="card rg-how"><summary><b>${T('Nasıl çalışır?', 'How does it work?')}</b></summary>
      <ol class="rg-steps"><li>${T('Deste kur ya da kütüphaneden hazır bir deste al.', 'Create a deck or take one from the library.')}</li>
      <li>${T('Kart ekle: uygulamanın her yerindeki <b>＋ Deste</b> düğmesiyle, deste içinde arayarak, kendin yazarak ya da listeni toplu yapıştırarak.', 'Add cards with the <b>＋ Deck</b> button anywhere in the app, by searching in the deck, writing your own or pasting a list.')}</li>
      <li>${T('Her gün <b>Bugünün çalışması</b>na bas: zamanı gelen kartlar ve birkaç yeni kart gelir. Kartı çevir, ne kadar iyi hatırladığını seç (Tekrar / Zor / İyi / Kolay).', 'Every day press <b>Today\'s study</b>: due cards plus a few new ones. Flip the card and rate how well you remembered (Again / Hard / Good / Easy).')}</li></ol>
      <p class="sm muted">${T('Arka planda FSRS çalışır: Anki\'nin de kullandığı, milyonlarca tekrar verisiyle eğitilmiş açık kaynak bellek modeli. Her kartın kararlılığını ve zorluğunu ölçer; hatırlama olasılığın hedefin (varsayılan %90) altına düşmeden kartı yeniden sorar. Kolay kartlar giderek aylarca seyrekleşir, zor kartlar sık gelir.', 'FSRS runs in the background: the open-source memory model also used by Anki, trained on millions of reviews. It measures each card\'s stability and difficulty and asks again just before your recall drops below your target (90% by default). Easy cards spread out to months; hard ones come back often.')}</p></details>`;
  if (lastDel && !deckById(lastDel.d.id)) {
    const u = document.createElement('p'); u.className = 'row'; u.style.cssText = 'gap:8px;align-items:center;flex-wrap:wrap';
    u.innerHTML = `<span class="muted">${T(`"${esc(lastDel.d.name)}" silindi.`, `"${esc(lastDel.d.name)}" deleted.`)}</span><button type="button" class="btn sm" id="dk-undo">${T('Geri al', 'Undo')}</button>`;
    $('#dk-box').prepend(u);
    $('#dk-undo').onclick = () => { const D = decks(); D.splice(Math.min(lastDel.i, D.length), 0, lastDel.d); lastDel = null; A.save(); drawList(); };
  }
  $$('[data-deck]').forEach(b => b.onclick = () => { openDeck = b.dataset.deck; V.desteler.bind(); window.scrollTo(0, 0); });
  $('#dk-lib').onclick = () => { libView = { L: (A.S.settings && A.S.settings.level) || 'N5', k: 'word' }; drawLib(); window.scrollTo(0, 0); };
  const open = d => { A.save(); openDeck = d.id; V.desteler.bind(); window.scrollTo(0, 0); };
  $('#dk-new').onsubmit = e => { e.preventDefault(); const d = newDeck($('#dk-name').value); if (d) open(d); };
  const fw = $('#dk-fromweak'); if (fw) fw.onclick = () => { const d = newDeck(T('Zorlandıklarım', 'My weak spots') + ' ' + today()); if (!d) return; weakW.slice(0, 100).forEach(x => addTo(d, x.id)); open(d); };
  const ff = $('#dk-fromfav'); if (ff) ff.onclick = () => { const d = newDeck(T('Favorilerim', 'My favourites')); if (!d) return; favs.forEach(id => addTo(d, id)); open(d); };
}

/* ---- hazır kütüphane ----
   Kelime: seviyeye göre tümü, türe göre (fiil, isim, sıfat…), konuya göre (N5'te elle; N4–N1'de İngilizce anlamdaki anahtar
   kelimelerle otomatik ve yaklaşık), N5'te derse göre. Kanji: seviyeye göre tümü, sıklık dilimleri, çizgi sayısı, N5'te derse göre. */
let libView = null, pendingLib = null, natWait = 0;
// Bugün sayfası kartı: hedef "doğal" ya da "ikisi" ise doğal Japonca destesine/kütüphanesine kısayol
const goal = () => (A.S.settings && A.S.settings.goal) || 'both';
A.openNatLib = () => { pendingLib = { L: 'NAT', k: 'word' }; openDeck = null; if (A.rt && A.rt(location.hash.slice(1)) === 'desteler') V.desteler.bind(); else location.hash = '#decks'; };
A.openDeckById = id => { openDeck = id; if (A.rt && A.rt(location.hash.slice(1)) === 'desteler') V.desteler.bind(); else location.hash = '#decks'; };
const asked = () => !!(A.S.settings && A.S.settings.goalAsked);
function goalCard() {
  return `<section class="card rg-natcard rg-goalcard"><b>${T('Hedefin ne?', 'What is your goal?')}</b><p class="sm muted" style="margin:4px 0 8px">${T('Bugün ekranını hedefine göre düzenleyelim. Sonra Ayarlar\'dan değiştirebilirsin; hiçbir bölüm kapanmaz.', 'We will tailor Today to your goal. Change it anytime in Settings.')}</p>
    <div class="rg-goals">${[['jlpt', '🎯', T('JLPT sınavı', 'The JLPT exam')], ['natural', '🌸', T('Doğal Japonca', 'Natural Japanese')], ['both', '⛩', T('İkisi de', 'Both')]].map(([v, ic, t]) => `<button type="button" class="rg-goal" data-setgoal="${v}"><span aria-hidden="true">${ic}</span><b>${t}</b></button>`).join('')}</div>
    <button type="button" class="btn sm ghost" data-setgoal="later">${T('Şimdi değil', 'Not now')}</button></section>`;
}
// Doğal Japonca seviyeleri: kalıcı bildiğin kelime sayısına göre (FSRS kararlılığı 7+ gün ya da ustalık %100)
const NLV = [[500, 'Başlangıç', 'Beginner', '🌱'], [1000, 'Temel', 'Basic', '🌿'], [2000, 'Orta', 'Intermediate', '🌳'], [5000, 'İleri', 'Advanced', '🏔'], [10000, 'Akıcı', 'Fluent', '🗻']];
const WORD_ID = /^(v\d|n[1-4]v\d|jm:|my:)/;
A.natKnown = () => {
  let n = 0; const F = A.fsrs;
  for (const id in (A.S.items || {})) {
    const it = A.S.items[id]; if (!it || !(it.n > 0)) continue;
    if (!(ITEM[id] ? ITEM[id].kind === 'word' : WORD_ID.test(id))) continue;
    if ((F && F.stability(id) >= 7) || (A.isLearned && A.isLearned(id))) n++;
  }
  return n;
};
A.natLevel = () => {
  const n = A.natKnown(); let i = -1; NLV.forEach((x, k) => { if (n >= x[0]) i = k; });
  const cur = i >= 0 ? NLV[i] : null, next = NLV[i + 1] || null, from = cur ? cur[0] : 0;
  return { n, cur, next, pct: next ? Math.min(100, Math.round((n - from) / (next[0] - from) * 100)) : 100 };
};
const nlName = x => x ? `${x[3]} ${T(x[1], x[2])}` : `🫘 ${T('Yeni başlayan', 'Newcomer')}`;
function natBar() {
  const v = A.natLevel(), f = x => x.toLocaleString(A.isEn() ? 'en' : 'tr');
  return `<div class="rg-nlv"><div class="rg-nlv-h"><b>${nlName(v.cur)}</b><span class="sm muted">${T(`${f(v.n)} kelimeyi kalıcı biliyorsun`, `You know ${f(v.n)} words for good`)}</span></div>
    <div class="rg-nlv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v.pct}"><i style="width:${v.pct}%"></i></div>
    <p class="sm muted" style="margin:4px 0 0">${v.next ? T(`${nlName(v.next)} seviyesine ${f(v.next[0] - v.n)} kelime kaldı`, `${f(v.next[0] - v.n)} words to ${nlName(v.next)}`) : T('En üst seviyedesin. Tebrikler!', 'Top level reached. Well done!')}</p><details class="rg-nlv-how sm muted"><summary>${T('Nasıl sayılır?', 'How is it counted?')}</summary>${T('Bir kelime, tekrarlarda en az 7 gün aklında kalınca ya da ustalığı %100 olunca kalıcı sayılır. Derslerdeki JLPT kelimeleri de, destelerindeki sözlük kelimeleri de sayılır. Seviyeler: Başlangıç 500, Temel 1.000, Orta 2.000, İleri 5.000, Akıcı 10.000 kelime.', 'A word counts once it stays in memory 7+ days or reaches 100% mastery. Lesson (JLPT) words and dictionary words in your decks both count. Levels: Beginner 500, Basic 1,000, Intermediate 2,000, Advanced 5,000, Fluent 10,000.')}</details></div>`;
}
if (A.badges) { const b0 = A.badges; A.badges = function () { const l = b0.apply(this, arguments); try { const n = A.natKnown(); return l.concat(NLV.map(x => ({ key: 'nat' + x[0], icon: x[3], name: T(`Doğal Japonca: ${x[1]}`, `Natural Japanese: ${x[2]}`), desc: T(`${x[0].toLocaleString('tr')} kelimeyi kalıcı öğren`, `Learn ${x[0]} words for good`), ok: n >= x[0] }))); } catch (e) { return l; } }; }
const firstLessonDone = () => Object.values(A.S.lv || {}).some(l => Object.values((l && l.les) || {}).some(x => x && (x.pass || x.p >= 80)));
function natCard() {
  // Karar 8: yeni gelen Bugün'de tek ana düğme görsün. Hedef sorusu ilk ders geçilene kadar ve turun görüldüğü gün çıkmaz
  // (turu atlayana aynı gün ikinci kez sorulmasın).
  if (!asked() && A.S.tourSeen) return (firstLessonDone() && A.S.onb !== today()) ? goalCard() : '';
  if (goal() === 'jlpt') return '';
  const nd = decks().filter(d => d.w.some(id => id.startsWith('jm:')) || /^(Doğal|Natural) · /.test(d.name));
  let body;
  if (nd.length && !DICT && nd.some(d => d.w.some(id => id.startsWith('jm:')))) { if (!natWait) { natWait = 1; loadDict().then(d => { if (!d) { natWait = 0; return; } const h = A.rt ? A.rt(location.hash.slice(1)) : ''; if (!h || h === 'bugun' || /bugun$/.test(h)) A.route(); }); } return `<section class="card rg-natcard"><b>🌸 ${T('Doğal Japonca', 'Natural Japanese')}</b><p class="muted sm">${T('Yükleniyor…', 'Loading…')}</p></section>`; }
  if (nd.length) {
    const rows = nd.slice(0, 3).map(d => { const st = deckStats(d), n = st.due + Math.min(st.newLeft, st.fresh); return `<button type="button" class="btn sm ${n ? 'pri' : ''}" data-natdeck="${esc(d.id)}">${esc(d.name.replace(/^(Doğal|Natural) · /, ''))}${n ? ` · ${n}` : ' ✓'}</button>`; }).join(' ');
    body = `<p class="sm" style="margin:4px 0 8px">${T('Destelerinden bugünün çalışması:', 'Today\'s study from your decks:')}</p><div class="row" style="gap:6px;flex-wrap:wrap">${rows}<button type="button" class="btn sm ghost" data-natlib>${T('Kütüphane', 'Library')}</button></div>`;
  } else body = `<p class="sm" style="margin:4px 0 8px">${T('Sınavdan bağımsız, Japonların gerçekte en sık kullandığı kelimeler. Günde 10 yeni kelimeyle başla; algoritma tekrarları senin için planlar.', 'Exam-independent: the words Japanese people really use most. Start with 10 new words a day; the algorithm plans your reviews.')}</p><button type="button" class="btn sm" data-natlib>${T('En sık kelimelerle başla', 'Start with the most common words')}</button>`;
  return `<section class="card rg-natcard"><b>🌸 ${T('Doğal Japonca', 'Natural Japanese')}</b>${natBar()}${body}</section>`;
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-natlib]'); if (a) { e.preventDefault(); A.openNatLib(); return; }
  const b = e.target.closest('[data-natdeck]'); if (b) { e.preventDefault(); A.openDeckById(b.dataset.natdeck); return; }
  const g = e.target.closest('[data-setgoal]'); if (g) { A.S.settings = A.S.settings || {}; if (g.dataset.setgoal !== 'later') { A.S.settings.goal = g.dataset.setgoal; try { A.remindOffer && A.remindOffer(); } catch (err) { } } A.S.settings.goalAsked = 1; A.save(); A.route(); }
});
const addNat = h => { try { const c = natCard(); if (!c) return h; const k = goal() === 'natural' || !asked() ? h.indexOf('hub-focus') : h.indexOf('hub-prog'), i = h.indexOf('</section>', Math.max(0, k)); return i >= 0 ? h.slice(0, i + 10) + c + h.slice(i + 10) : h + c; } catch (e) { return h; } };
if (V.bugun) { const h0 = V.bugun.html; V.bugun.html = function (a) { return addNat(h0.call(this, a)); }; }
if (A.lvViews && A.lvViews.today) { const t0 = A.lvViews.today; A.lvViews.today = L => addNat(t0(L)); }
const TOPICS = [
  ['food', 'Yiyecek ve içecek', 'Food and drink', /\b(eat|food|rice|meal|drink|cook|fish|meat|vegetable|fruit|tea|coffee|sugar|salt|bread|egg|soup|noodle|sweets?|taste|delicious|restaurant|breakfast|lunch|dinner|beans?|alcohol|sake|beer|milk|juice|dish|snack|soy)\b/i],
  ['body', 'Vücut ve sağlık', 'Body and health', /\b(body|head|hands?|foot|feet|legs?|eyes?|ears?|mouth|nose|face|tooth|teeth|hair|heart|blood|ill|illness|sick|disease|medicine|hospital|doctor|pain|injur\w*|health\w*|fever|skin|bones?|stomach|breath\w*)\b/i],
  ['nature', 'Doğa ve hava', 'Nature and weather', /\b(weather|rain|snow|wind|cloud|sky|sun|moon|stars?|mountain|river|sea|ocean|trees?|flowers?|forest|island|earth|season|spring|summer|autumn|winter|storm|typhoon|earthquake|nature|grass|leaf|leaves|stone|rock|lake|beach)\b/i],
  ['animal', 'Hayvanlar', 'Animals', /\b(animal|dog|cat|bird|horse|cow|insect|pig|mouse|bear|monkey|fox|wolf|snake|sheep|tiger|rabbit|chicken)\b/i],
  ['people', 'İnsanlar ve aile', 'People and family', /\b(mother|father|brother|sister|family|child|children|parents?|husband|wife|son|daughter|friend|person|people|man|woman|grand\w*|baby|relative|neighbou?r|adult|guest)\b/i],
  ['work', 'İş ve ekonomi', 'Work and economy', /\b(work|job|company|office|business|employ\w*|boss|staff|salary|meeting|contract|manager|industry|trade|econom\w*|profession|career|factory|product\w*|sales?|customer|profit)\b/i],
  ['school', 'Okul ve bilgi', 'School and knowledge', /\b(school|study|student|teacher|class|lesson|exam|test|university|book|read|write|learn|homework|research|science|dictionary|knowledge|education|subject|essay|lecture)\b/i],
  ['travel', 'Ulaşım ve seyahat', 'Transport and travel', /\b(travel|trip|train|station|car|bus|airport|plane|ticket|hotel|road|street|bridge|map|ship|driv\w*|bicycle|tour\w*|passport|traffic|journey)\b/i],
  ['home', 'Ev ve günlük yaşam', 'Home and daily life', /\b(house|home|room|door|window|bed|bath|toilet|clean\w*|wash|clothes|clothing|wear|shoes?|kitchen|furniture|desk|chair|key|telephone|phone|towel|umbrella|bag)\b/i],
  ['time', 'Zaman ve sayılar', 'Time and numbers', /\b(time|day|week|month|year|hour|minute|morning|evening|night|today|tomorrow|yesterday|date|calendar|number|counter|age|period|century|recently|soon)\b/i],
  ['money', 'Para ve alışveriş', 'Money and shopping', /\b(money|price|buy|sell|shop|store|pay\w*|cost|cheap|expensive|yen|bank|market|purchase|tax|fee|discount)\b/i],
  ['feel', 'Duygular', 'Feelings', /\b(feel\w*|happy|sad|angry|anger|fear|afraid|love|hate|worr\w*|surprise\w*|lonely|glad|emotion\w*|pleasant|enjoy|anxi\w*|embarrass\w*|ashamed|jealous|proud|regret)\b/i],
  ['society', 'Toplum ve siyaset', 'Society and politics', /\b(government|politic\w*|law|legal|society|social|country|nation\w*|war|peace|election|public|citizen|crime|police|court|rights?|military|policy|religion|culture)\b/i],
  ['talk', 'İletişim ve dil', 'Communication and language', /\b(say|speak|talk|tell|ask|answer|letter|mail|news|language|word|conversation|explain|call|message|reply|discuss\w*|opinion)\b/i]
];
const POS = [['fiil', 'Fiiller', 'Verbs'], ['isim', 'İsimler', 'Nouns'], ['i-sıfat', 'i-sıfatlar', 'i-adjectives'], ['na-sıfat', 'na-sıfatlar', 'na-adjectives'], ['zarf', 'Zarflar', 'Adverbs'], ['_other', 'Diğerleri (zamir, bağlaç, ek…)', 'Others (pronouns, conjunctions, affixes…)']];
// Etiketsiz kalmış kaba/müstehcen kelimeler (sözlükte işaret yok, ama hazır sete girmemeli)
const RUDE_JP = new Set(['くそ', '糞', 'クソ', 'ちくしょう', '畜生', 'おっぱい', '変態', 'エロ', '淫乱', 'レズ', 'ホモ', 'ちんちん', 'まんこ', 'ちんぽ']);
const RUDE = /\((?:[^)]*\b)?(kaba|argo|aşağılayıcı|ayrımcı|hakaret|küfür|müstehcen)|\b(seks|penis|vajina|genelev|fahişe|cinsel|bok|kahretsin|sapık|erotik|lezbiyen)/i;
// Yeni eklenen hazır desteler (20 Ara denetiminde: 5.000 üstü sıklık kademeleri daha önce hiç yoktu) —
// ilk 14 gün yalnız Premium'da, sonra herkese açılır (A.earlyAccess).
const NEW_BANDS_SINCE = '2026-12-21';
function libSets(L, k) {
  const out = [], add = (key, title, ids, sub, early) => { if (ids.length) out.push({ key, title, ids, sub, early }); };
  if (L === 'NAT') {
    // Doğal Japonca: gerçek kullanım sıklığı (altyazı, web, Tatoeba). Uygulamada olan kelime Türkçe, örnek cümleli kartıyla gelir
    if (!DICT) return out;
    const X = index(), seen = new Set(), F = [];
    for (const r of DICT.rows) {
      if (r[5] > 15000) break;
      if (r[4] === 'prt' || /^[Ａ-Ｚａ-ｚ０-９A-Za-z0-9Α-ω]/.test(r[0])) continue;
      if (RUDE_JP.has(r[0]) || (r.tr && RUDE.test(r.tr))) continue; // kaba, argo, aşağılayıcı kelimeler hazır setlere girmez (aramada etiketli görünür)
      const app = appIdFor(r, X); if (!app && !(r.tr || A.isEn())) continue;
      const id = app || regJm(r); if (seen.has(id)) continue; seen.add(id); F.push({ id, r, app });
    }
    const S1 = T('Gerçek kullanım sıklığına göre', 'By real-world frequency');
    for (const [a, b] of [[1, 500], [501, 1000], [1001, 2000], [2001, 3000], [3001, 5000]]) add(`fq:${a}`, T(`En sık ${a.toLocaleString('tr')}–${b.toLocaleString('tr')} kelime`, `Most common words ${a}–${b}`), F.slice(a - 1, b).map(x => x.id), S1);
    for (const [a, b] of [[5001, 6000], [6001, 7000], [7001, 8000], [8001, 9000], [9001, 10000]]) add(`fq:${a}`, T(`En sık ${a.toLocaleString('tr')}–${b.toLocaleString('tr')} kelime`, `Most common words ${a}–${b}`), F.slice(a - 1, b).map(x => x.id), S1, NEW_BANDS_SINCE);
    const beyond = F.filter(x => !x.app && x.r[5] <= 5000).map(x => x.id);
    for (let i = 0; i < beyond.length; i += 500) add(`bj:${i}`, T(`JLPT listelerinde olmayan sık kelimeler ${i + 1}–${Math.min(i + 500, beyond.length)}`, `Common words beyond the JLPT lists ${i + 1}–${Math.min(i + 500, beyond.length)}`), beyond.slice(i, i + 500), T('JLPT dışı', 'Beyond JLPT'));
    const top = F.slice(0, 8000);
    for (const [key, tr, en, re] of TOPICS) add('nt:' + key, T(tr, en), top.filter(x => re.test(x.r[3])).map(x => x.id).slice(0, 300), T('Konuya göre (sıklık sırasıyla, otomatik)', 'By topic (frequency order, automatic)'));
    return out;
  }
  if (k === 'word') {
    const all = L === 'N5' ? (JD.vocab || []).map(v => v.id) : ((JD.lv[L] || {}).vocab || []).map(v => v.id);
    const W = all.filter(id => ITEM[id]);
    add('all', T(`${L} kelimelerinin hepsi`, `All ${L} words`), W, T('Seviye listesi', 'Level list'));
    if (L === 'N5') {
      for (const [c, name] of Object.entries((A.N5 && A.N5.CATS) || {})) add('c:' + c, name, W.filter(id => ITEM[id].c === c), T('Konu', 'Topic'));
      (JD.lessons || []).forEach(l => add('l:' + l.id, T(`Ders ${l.id}: ${l.t || ''}`, `Lesson ${l.id}: ${l.te || l.t || ''}`).replace(/:\s*$/, ''), (l.words || []).filter(id => ITEM[id]), T('Derse göre', 'By lesson')));
    } else {
      for (const [c, tr, en] of POS) add('p:' + c, T(tr, en), W.filter(id => c === '_other' ? !['fiil', 'isim', 'i-sıfat', 'na-sıfat', 'zarf'].includes(ITEM[id].c) : ITEM[id].c === c), T('Türe göre', 'By word type'));
      for (const [key, tr, en, re] of TOPICS) add('t:' + key, T(tr, en), W.filter(id => re.test(ITEM[id].en || '')), T('Konuya göre (otomatik)', 'By topic (automatic)'));
    }
  } else {
    const KS = (L === 'N5' ? (JD.kanji || []) : ((JD.lv[L] || {}).kanji || [])).map(x => 'kj:' + x.k).filter(id => ITEM[id]);
    add('all', T(`${L} kanjilerinin hepsi`, `All ${L} kanji`), KS, T('Seviye listesi', 'Level list'));
    if (L === 'N5') (JD.lessons || []).forEach(l => add('l:' + l.id, T(`Ders ${l.id} kanjileri`, `Lesson ${l.id} kanji`), (l.kanji || []).map(c => 'kj:' + c).filter(id => ITEM[id]), T('Derse göre', 'By lesson')));
    const byF = KS.slice().sort((a, b) => (ITEM[a].freq || 9999) - (ITEM[b].freq || 9999));
    for (let i = 0; i < byF.length; i += 50) add('f:' + i, T(`En sık ${i + 1}–${Math.min(i + 50, byF.length)}`, `Most frequent ${i + 1}–${Math.min(i + 50, byF.length)}`), byF.slice(i, i + 50), T('Gazete sıklığına göre', 'By newspaper frequency'));
    for (const [a, b] of [[1, 4], [5, 7], [8, 10], [11, 13], [14, 30]]) add(`s:${a}`, T(`${a}–${b} çizgili`, `${a}–${b} strokes`), KS.filter(id => (ITEM[id].st || 0) >= a && (ITEM[id].st || 0) <= b), T('Çizgi sayısına göre', 'By stroke count'));
  }
  return out;
}
function drawLib() {
  const { L, k } = libView;
  $('#dk-box').innerHTML = `<p><button type="button" class="btn sm ghost" id="lb-back">← ${T('Destelerim', 'My decks')}</button></p>
    <h3 style="margin:0 0 6px">📚 ${T('Hazır kütüphane', 'Ready-made library')}</h3>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn sm ${L === 'NAT' ? 'pri' : ''}" data-lbl="NAT" aria-pressed="${L === 'NAT'}">🌸 ${T('Doğal Japonca', 'Natural Japanese')}</button>${LEVELS.map(x => `<button type="button" class="btn sm ${x === L ? 'pri' : ''}" data-lbl="${x}" aria-pressed="${x === L}">${x}</button>`).join('')}</div>
    ${L === 'NAT' ? natBar() : ''}${L === 'NAT' ? `<p class="muted sm" style="margin:8px 0 0">${T('Sınavdan bağımsız: Japonların gerçekte en sık kullandığı kelimeler (film ve dizi alt yazıları, web yazıları, örnek cümleler). Uygulamada olan kelimeler Türkçe ve örnek cümleleriyle gelir.', 'Exam-independent: the words Japanese people actually use most (subtitles, web text, example sentences).')}</p>` : ''}
    <div class="rg-tabs" role="tablist" style="margin-top:8px" ${L === 'NAT' ? 'hidden' : ''}>${[['word', T('Kelime', 'Words')], ['kanji', 'Kanji']].map(([x, t]) => `<button type="button" role="tab" class="rg-tab ${x === k ? 'on' : ''}" aria-selected="${x === k}" data-lbk="${x}">${t}</button>`).join('')}</div>
    <div id="lb-list"><p class="muted">${T('Yükleniyor…', 'Loading…')}</p></div>`;
  $('#lb-back').onclick = () => { drawList(); window.scrollTo(0, 0); };
  $$('[data-lbl]').forEach(b => b.onclick = () => { libView.L = b.dataset.lbl; drawLib(); });
  $$('[data-lbk]').forEach(b => b.onclick = () => { libView.k = b.dataset.lbk; drawLib(); });
  (L === 'NAT' ? Promise.all(['N4', 'N3', 'N2', 'N1'].map(x => A.loadLevel ? A.loadLevel(x).catch(() => { }) : null).concat([loadDict()])) : L === 'N5' || !A.loadLevel ? Promise.resolve() : A.loadLevel(L)).then(() => {
    const box = $('#lb-list'); if (!box) return;
    const sets = libSets(L, L === 'NAT' ? 'word' : k); let sub = '';
    box.innerHTML = sets.map((x, i) => {
      const head = x.sub !== sub ? `<h4 class="rg-lbh">${esc(x.sub)}</h4>` : ''; sub = x.sub;
      if (x.early && !A.earlyAccess(x.early)) {
        return `${head}<div class="card rg-lbset locked"><div style="flex:1;min-width:0"><b>🔒 ${esc(x.title)}</b> <span class="pill">Premium</span><span class="muted sm">${T(`${x.ids.length} kart · herkese açılış: ${earlyOpenDate(x.early)}`, `${x.ids.length} cards · opens to everyone: ${earlyOpenDate(x.early)}`)}</span></div>
        <a class="btn sm pri" href="#premium">Premium</a></div>`;
      }
      const learned = x.ids.filter(id => A.isLearned && A.isLearned(id)).length;
      const sample = x.ids.slice(0, 8).map(id => esc(info(id).jp)).join('・');
      return `${head}<div class="card rg-lbset"><div style="flex:1;min-width:0"><b>${esc(x.title)}</b>${x.early ? ` <span class="pill" title="${esc(T('Yeni eklendi', 'Newly added'))}">${T('Yeni', 'New')}</span>` : ''} <span class="muted sm">${T(`${x.ids.length} kart · ${learned} öğrenildi`, `${x.ids.length} cards · ${learned} learned`)}</span><div class="jp muted sm rg-lbs">${sample}${x.ids.length > 8 ? '…' : ''}</div></div>
        <div class="row" style="gap:6px"><button type="button" class="btn sm pri" data-lbmk="${i}">${T('Deste yap', 'Make deck')}</button>${decks().length ? `<button type="button" class="btn sm" data-lbadd="${i}">${T('Desteme ekle', 'Add to deck')}</button>` : ''}</div></div>`;
    }).join('') + (k === 'word' && L !== 'N5' ? `<p class="muted sm">${T('Konu grupları, kelimelerin İngilizce anlamındaki anahtar sözcüklerle otomatik oluşturuldu; bazı kelimeler birden çok konuda ya da hiçbirinde olmayabilir.', 'Topic groups are built automatically from keywords in the English meanings; some words may appear in several topics or none.')}</p>` : '');
    $$('[data-lbmk]').forEach(b => b.onclick = () => { const x = sets[+b.dataset.lbmk]; if (x.early && !A.earlyAccess(x.early)) return; const d = newDeck(`${L === 'NAT' ? T('Doğal', 'Natural') : L} · ${x.title}`.slice(0, 40)); if (!d) return; x.ids.forEach(id => addTo(d, id)); A.save(); openDeck = d.id; libView = null; V.desteler.bind(); window.scrollTo(0, 0); });
    $$('[data-lbadd]').forEach(b => b.onclick = () => {
      const x = sets[+b.dataset.lbadd];
      A.modal(`<h3 style="margin-top:0">${T('Hangi desteye?', 'Which deck?')}</h3><p class="muted">${esc(x.title)} · ${x.ids.length}</p><div class="rg-dpick">${decks().map(d => `<button type="button" class="btn" data-lbto="${esc(d.id)}">${esc(d.name)} <span class="muted sm">(${d.w.length})</span></button>`).join('')}</div>`);
      $$('#modal [data-lbto]').forEach(y => y.onclick = () => { const d = deckById(y.dataset.lbto); let n = 0; x.ids.forEach(id => { if (addTo(d, id)) n++; }); A.save(); $('#modal').hidden = true; $('#modal').innerHTML = ''; A.toast(T(`${n} kart "${d.name}" destesine eklendi`, `${n} cards added to "${d.name}"`)); });
    });
  }, () => { const box = $('#lb-list'); if (box) box.innerHTML = `<p>${T('Seviye yüklenemedi.', 'Could not load the level.')}</p>`; });
}
let tab = 'ara', sortBy = 'add', showAll = null;
const memCells = id => {
  const it = A.S.items[id]; if (!it || !(it.n > 0)) return `<td class="muted sm">${T('yeni', 'new')}</td><td></td>`;
  const r = A.fsrs ? A.fsrs.recall(id) : null, t = today(), dd = it.due ? dDiff(t, it.due) : 0;
  return `<td class="sm"${r != null && r < 0.8 ? ' style="color:var(--rg-red)"' : ''}>${r == null ? '–' : '%' + Math.round(r * 100)}</td><td class="sm nowrap">${dd <= 0 ? '<b>' + T('bugün', 'today') + '</b>' : A.fmtIvl(dd)}</td>`;
};
function drawDeck(d, keep) {
  const st = deckStats(d), todayN = todayQueue(d).length, srsOn = !A.fsrs || A.fsrs.on();
  let rows = d.w.map(info).filter(Boolean);
  if (sortBy === 'jp') rows.sort((a, b) => a.rd.localeCompare(b.rd, 'ja'));
  else if (sortBy === 'weak') rows.sort((a, b) => weakScore(b.id, A.S.items[b.id] || {}) - weakScore(a.id, A.S.items[a.id] || {}));
  else if (sortBy === 'due') rows.sort((a, b) => ((A.S.items[a.id] || {}).due || '9') < ((A.S.items[b.id] || {}).due || '9') ? -1 : 1);
  const tabs = [['ara', T('Ara', 'Search')], ['yaz', T('Kendin yaz', 'Write your own')], ['toplu', T('Toplu ekle', 'Bulk add')]];
  $('#dk-box').innerHTML = `<p><button type="button" class="btn sm ghost" id="dk-back">← ${T('Tüm desteler', 'All decks')}</button></p>
    <div class="card"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0" id="dk-title">${esc(d.name)}</h3><button type="button" class="btn sm ghost" id="dk-ren" aria-label="${esc(T('Adını değiştir', 'Rename'))}">✎</button></div>
    <p class="muted sm" style="margin:4px 0 10px">${T(`${st.n} kart`, `${st.n} cards`)}${st.k ? ' · ' + T(`${st.k} kanji`, `${st.k} kanji`) : ''}</p>
    <div class="rg-dstat">
      <div><b>${st.fresh}</b><span>${T('yeni', 'new')}</span></div>
      <div><b>${st.young}</b><span>${T('öğreniliyor', 'learning')}</span></div>
      <div><b>${st.mature}</b><span>${T('oturmuş', 'mature')}</span></div>
      <div><b>${st.avg == null ? '–' : '%' + st.avg}</b><span>${T('ort. hatırlama', 'avg. recall')}</span></div></div>
    ${st.fc.some(x => x) ? `<div class="rg-fcast" aria-label="${esc(T('7 günlük tekrar tahmini', '7-day review forecast'))}">${st.fc.map((x, k) => `<div title="${x}"><i style="height:${Math.max(4, x / Math.max(...st.fc) * 40)}px"></i><small>${k === 0 ? T('bugün', 'today') : new Date(Date.now() + k * 864e5).toLocaleDateString(A.isEn() ? 'en-GB' : 'tr-TR', { weekday: 'short' })}</small><b>${x}</b></div>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <button type="button" class="btn pri" id="dk-today" ${todayN ? '' : 'disabled'}>${todayN ? T(`Bugünün çalışması (${todayN})`, `Today's study (${todayN})`) : st.n ? T('Bugünlük bitti ✓', 'Done for today ✓') : T('Bugünün çalışması', "Today's study")}</button>
      <button type="button" class="btn" id="dk-cards" ${rows.length ? '' : 'disabled'}>${T('Serbest çalış', 'Free study')}</button>
      <button type="button" class="btn" id="dk-quiz" ${rows.length >= 2 ? '' : 'disabled'}>${T('Test', 'Quiz')}</button>
      <button type="button" class="btn" id="dk-anki" ${rows.length ? '' : 'disabled'}>${T("Anki'ye aktar", 'Export to Anki')}</button>
      <button type="button" class="btn ghost" id="dk-copy" ${rows.length ? '' : 'disabled'}>${T('Panoya kopyala', 'Copy')}</button></div>
    <p class="muted sm" style="margin:8px 0 0">${todayN ? T(`${st.due} tekrar + ${Math.min(st.fresh, st.newLeft)} yeni kart. Tekrarlar en çok unutmaya yakın olandan başlar.`, `${st.due} reviews + ${Math.min(st.fresh, st.newLeft)} new cards. Reviews start with the ones you are closest to forgetting.`) : st.n ? T(`Yarın yaklaşık ${tomorrowCount(d)} kart. İstersen "Serbest çalış" ile pekiştir.`, `About ${tomorrowCount(d)} cards tomorrow. Use "Free study" to reinforce if you like.`) : ''}</p>
    <details class="rg-opts"><summary>${T('Çalışma ayarları', 'Study settings')}</summary>
      <label>${T('Yön', 'Direction')} <select id="dk-dir"><option value="jp">${T('Japonca → anlam', 'Japanese → meaning')}</option><option value="mean">${T('Anlam → Japonca', 'Meaning → Japanese')}</option><option value="mix">${T('Karışık', 'Mixed')}</option></select></label>
      <label>${T('Günde yeni kart', 'New cards a day')} <select id="dk-np">${[5, 10, 20, 30, 50].map(n => `<option ${n === (d.np || 10) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>${T('Serbest çalışmada', 'Free study')} <select id="dk-which"><option value="all">${T('En zayıflar önce', 'Weakest first')}</option><option value="due">${T('Tekrar zamanı gelenler ve yeniler', 'Due and new cards')}</option><option value="rand">${T('Rastgele', 'Random')}</option></select></label>
      <label>${T('En fazla', 'At most')} <select id="dk-max"><option>10</option><option selected>20</option><option>50</option><option value="9999">${T('Hepsi', 'All')}</option></select></label>
      <hr style="margin:12px 0;border:0;border-top:1px solid var(--line,#ddd)">
      <p class="sm" style="margin:0"><b>${T('Öğrenme algoritması', 'Learning algorithm')}</b> <span class="muted">${T('(tüm uygulamada geçerli)', '(applies app-wide)')}</span></p>
      <label>${T('Yöntem', 'Method')} <select id="dk-srs"><option value="fsrs" ${srsOn ? 'selected' : ''}>FSRS (${T('önerilen', 'recommended')})</option><option value="classic" ${srsOn ? '' : 'selected'}>${T('Klasik kutular', 'Classic boxes')}</option></select></label>
      <label>${T('Hedef hatırlama', 'Target recall')} <select id="dk-ret" ${srsOn ? '' : 'disabled'}>${[[0.85, T('%85 · daha az tekrar', '85% · fewer reviews')], [0.9, T('%90 · dengeli', '90% · balanced')], [0.95, T('%95 · sınav öncesi', '95% · before an exam')]].map(([v, l]) => `<option value="${v}" ${Math.abs(v - (A.fsrs ? A.fsrs.ret() : 0.9)) < 0.001 ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="muted sm">${T('FSRS, Anki\'nin de kullandığı açık kaynak bellek modelidir. Her kart için ne kadar kalıcı olduğunu ve ne kadar zor olduğunu hesaplar, kartı tam unutmaya başlayacağın gün getirir. Cevabını dürüstçe seç: "Tekrar" unuttum, "Zor" zorlandım, "İyi" hatırladım, "Kolay" hiç düşünmeden bildim.', 'FSRS is the open-source memory model Anki uses too. It estimates how stable and how hard each card is, and brings it back right when you start to forget. Rate honestly: "Again" forgot, "Hard" with effort, "Good" remembered, "Easy" instantly.')}</p></details>
    <p class="muted sm" id="dk-msg" role="status"></p></div>
    <div class="card"><div class="rg-tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" class="rg-tab ${tab === k ? 'on' : ''}" aria-selected="${tab === k}" data-tab="${k}">${t}</button>`).join('')}</div>
    <div id="dk-add"></div></div>
    ${rows.length ? `<div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:8px 0">${T('Kartlar', 'Cards')}</h3><label class="sm">${T('Sırala', 'Sort')} <select id="dk-sort"><option value="add" ${sortBy === 'add' ? 'selected' : ''}>${T('Eklenme', 'Added')}</option><option value="jp" ${sortBy === 'jp' ? 'selected' : ''}>${T('Okunuş', 'Reading')}</option><option value="weak" ${sortBy === 'weak' ? 'selected' : ''}>${T('En zayıf', 'Weakest')}</option><option value="due" ${sortBy === 'due' ? 'selected' : ''}>${T('Sonraki tekrar', 'Next review')}</option></select></label></div>
    <div class="scroll"><table class="atable rg-dtable"><thead><tr><th>${T('Japonca', 'Japanese')}</th><th>${T('Okunuş', 'Reading')}</th><th>${T('Anlam', 'Meaning')}</th><th>${T('Hatırlama', 'Recall')}</th><th>${T('Sonraki', 'Next')}</th><th></th></tr></thead><tbody>
    ${rows.slice(0, showAll === d.id ? rows.length : 150).map(f => `<tr><td class="jp">${esc(f.jp)} ${kindPill(f)}${A.isLearned && A.isLearned(f.id) ? ' <span title="' + esc(T('Öğrenildi', 'Learned')) + '">✓</span>' : ''}</td><td class="jp">${esc(f.rd)}</td><td>${esc(f.mean)}${f.note ? `<div class="muted sm">${esc(f.note)}</div>` : ''}</td>${memCells(f.id)}<td class="nowrap">${f.my ? `<button type="button" class="btn sm ghost" data-ed="${esc(f.id)}" aria-label="${esc(T('Düzenle', 'Edit'))}">✎</button>` : ''}<button type="button" class="btn sm ghost" data-rm="${esc(f.id)}" aria-label="${esc(T('Desteden çıkar', 'Remove from deck'))}">✕</button></td></tr>`).join('')}</tbody></table></div>${rows.length > 150 && showAll !== d.id ? `<p><button type="button" class="btn sm" id="dk-all">${T(`Tüm ${rows.length} kartı göster`, `Show all ${rows.length} cards`)}</button></p>` : ''}` : `<p class="muted">${T('Deste boş. Yukarıdan kart ekle ya da uygulamada gezerken ＋ Deste düğmesine bas.', 'The deck is empty. Add cards above, or press ＋ Deck while browsing the app.')}</p>`}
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
    ids = which === 'rand' ? shuffle(ids) : ids.slice().sort((a, b) => weakScore(b, A.S.items[b] || {}) - weakScore(a, A.S.items[a] || {}));
    return ids.slice(0, max);
  };
  $('#dk-today').onclick = () => { const ids = todayQueue(d); if (ids.length) study(d, ids, $('#dk-dir').value, true); };
  $('#dk-cards').onclick = () => { const ids = pickIds(); if (!ids.length) return msg(T('Bu ayarla çalışılacak kart yok; bugün hepsini tekrar etmişsin.', 'No cards for these settings; you have reviewed them all today.')); study(d, shuffle(ids), $('#dk-dir').value, false); };
  $('#dk-np').onchange = e => { d.np = +e.target.value; A.save(); redraw(); };
  const S1 = () => (A.S.settings = A.S.settings || {});
  $('#dk-srs').onchange = e => { S1().srs = e.target.value; A.save(); redraw(); };
  $('#dk-ret').onchange = e => { S1().ret = +e.target.value; A.save(); msg(T('Hedef kaydedildi; yeni aralıklar bir sonraki cevaptan itibaren buna göre hesaplanır.', 'Saved; new intervals use it from your next answer.')); };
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
    lastDel = { d, i: decks().indexOf(d) };
    A.S.decks = decks().filter(x => x.id !== d.id); A.save(); drawList();
  };
  $$('[data-rm]').forEach(b => b.onclick = () => {
    const id = b.dataset.rm, i = d.w.indexOf(id); d.w = d.w.filter(x => x !== id); A.save(); redraw();
    const f = info(id), m = $('#dk-msg'); if (!m) return;
    m.innerHTML = `${T(`"${esc(f ? f.jp : id)}" desteden çıkarıldı.`, `"${esc(f ? f.jp : id)}" removed from the deck.`)} <button type="button" class="btn sm" id="dk-unrm">${T('Geri al', 'Undo')}</button>`;
    $('#dk-unrm').onclick = () => { if (!d.w.includes(id)) d.w.splice(Math.min(i, d.w.length), 0, id); A.save(); redraw(); };
  });
  $$('[data-ed]').forEach(b => b.onclick = () => { tab = 'yaz'; redraw({ edit: b.dataset.ed }); const f = $('#dy-jp'); if (f) f.scrollIntoView({ block: 'center' }); });
  const al = $('#dk-all'); if (al) al.onclick = () => { showAll = d.id; redraw(); };
  const so = $('#dk-sort'); if (so) so.onchange = () => { sortBy = so.value; redraw(); };
  $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; redraw(); });
  addPanel(d, keep || {}, redraw);
}
/* ---- genel sözlük: data/dict/jm-*.json (JMdict © EDRDG, CC BY-SA 4.0; sıklık sırası Langle/FrequencyWords). Yalnız arama açılınca yüklenir ---- */
let DICT = null, dictP = null;
function loadDict() {
  if (DICT || dictP) return dictP || Promise.resolve(DICT);
  const tr = fetch('data/dict/tr.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const exs = fetch('data/dict/ex.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  dictP = Promise.all([0, 1, 2].map(k => fetch(`data/dict/jm-${k}.json`).then(r => r.ok ? r.json() : [])).concat([exs, tr]))
    .then(parts => { const TR = parts.pop() || {}, EXS = parts.pop() || {}, rows = [].concat(...parts), byId = {}; if (!rows.length) throw new Error('dict-empty'); rows.forEach(r => { byId[r[6]] = r; r.h = A.toH ? A.toH(r[2]) : r[2]; r.e = r[3].toLowerCase(); const t = TR[r[6]]; if (t) { r.tr = t; r.t = norm(t); } const x = EXS[r[6]]; if (x) r.x = x; }); DICT = { rows, byId }; decks().forEach(d => d.w.forEach(id => { if (id.startsWith('jm:') && byId[id.slice(3)]) regJm(byId[id.slice(3)]); })); return DICT; })
    .catch(() => { dictP = null; return null; });
  return dictP;
}
const ITEM_W = () => index().w;
// sözlük kelimesini karta çevir: jm:<JMdict no> (veri her açılışta sözlükten gelir, kayda yalnız kimlik yazılır)
function regJm(r) {
  const id = 'jm:' + r[6];
  if (!ITEM[id]) ITEM[id] = { id, kind: 'word', w: r[0], r: r[2], tr: (!A.isEn() && r.tr) || r[3], en: r[3], note: r.tr && !A.isEn() ? r[3] : '', ex: r.x ? r.x[0] : '', et: r.x ? (A.isEn() && r.x[2] ? r.x[2] : r.x[1]) : '', c: '', jm: r[6], fr: r[5] };
  return id;
}
// sözlük satırı uygulamada zaten varsa (Türkçe, örnek cümleli kart) onun kimliği
function appIdFor(r, X) {
  for (const sp of [r[0]].concat(r[1] ? r[1].split('・') : [])) { const ids = X.w[sp]; if (ids) { const m = ids.find(id => (A.toH ? A.toH(ITEM[id].r) : ITEM[id].r) === r.h); if (m) return m; } }
  return null;
}
function dictSearch(q, qk, known) {
  if (!DICT || !q) return { rows: [], exact: false };
  const jp = /[぀-ヿ一-鿿]/.test(q), qh = jp && A.toH ? A.toH(q) : q, latin = /^[a-z\s'-]+$/.test(q);
  const wre = /^[a-z\s'-]+$/.test(q) && q.length >= 2 ? new RegExp('(^|[^a-z])' + q.replace(/[^a-z\s'-]/g, '') + '(?![a-z])') : null;
  const out = []; let exact = false;
  for (const r of DICT.rows) {
    let sc = -1;
    if (jp) { if (r[0] === q || r[2] === q || r.h === qh || r[1].split('・').includes(q)) sc = 0; else if (q.length >= 1 && (r[0].startsWith(q) || r.h.startsWith(qh))) sc = 1; else if (q.length >= 2 && (r[0].includes(q) || r[1].includes(q))) sc = 2; }
    else {
      if (qk && r.h === qk) sc = 0; else if (r.t && r.t.split(/[,;]\s*/).some(g => g.replace(/\s*\(.*?\)\s*/g, ' ').trim() === q)) sc = 0; else if (wre && r.e.split(/;\s*/).some(g => g.replace(/^to /, '').replace(/\s*\(.*?\)\s*/g, '').trim() === q)) sc = 0;
      else if (r.t && q.length >= 3 && (' ' + r.t).includes(' ' + q)) sc = 2;
      else if (qk && qk.length >= 2 && r.h.startsWith(qk)) sc = 1; else if (wre && wre.test(r.e)) sc = 2;
    }
    if (sc < 0) continue;
    if (sc === 0) exact = true;
    if ([r[0]].concat(r[1] ? r[1].split('・') : []).some(sp => known[sp] && known[sp].some(id => (A.toH ? A.toH(ITEM[id].r) : ITEM[id].r) === r.h))) continue; // uygulamada zaten var (Türkçe kartı yukarıda)
    out.push([sc, r]);
  }
  out.sort((a, b) => a[0] - b[0] || a[1][5] - b[1][5]);
  return { rows: out.slice(0, 25).map(x => x[1]), exact };
}
function addPanel(d, keep, redraw) {
  const box = $('#dk-add'), msg = t => { const m = $('#dk-amsg'); if (m) m.innerHTML = t; };
  if (tab === 'ara') {
    box.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><input type="search" id="dk-q" placeholder="${esc(T('Japonca, okunuş ya da anlam', 'Japanese, reading or meaning'))}" style="flex:1;min-width:180px" autocomplete="off" lang="ja" aria-label="${esc(T('Ara', 'Search'))}">
      <select id="dk-type" aria-label="${esc(T('Tür', 'Type'))}"><option value="">${T('Kelime + kanji', 'Words + kanji')}</option><option value="word">${T('Kelime', 'Words')}</option><option value="kanji">Kanji</option></select>
      <select id="dk-src" aria-label="${esc(T('Seviye', 'Level'))}"><option value="all">${T('Tüm seviyeler', 'All levels')}</option>${LEVELS.map(L => `<option ${L === keep.L ? 'selected' : ''}>${L}</option>`).join('')}</select></div>
      <p class="muted sm" id="dk-amsg" role="status">${T('İpucu: romaji de yazabilirsin (ör. "taberu").', 'Tip: you can type romaji too (e.g. "taberu").')}</p><ul class="rg-dkres" id="dk-res"></ul>`;
    let tq = null;
    const search = () => {
      let q = norm($('#dk-q').value.trim()); const L = $('#dk-src').value, ty = $('#dk-type').value, out = $('#dk-res');
      if (!q) { out.innerHTML = ''; return; }
      const qk = /^[a-z\s-]+$/.test(q) && A.romajiToKana ? A.romajiToKana(q, true, 'h') : null;
      const inDeck = new Set(d.w);
      const hit = id => { const x = ITEM[id]; if (x.kind === 'word') { if (/^(my|jm):/.test(id) || (L !== 'all' && (x.lv || 'N5') !== L)) return false; return norm(x.w).includes(q) || norm(x.r).includes(q) || (qk && x.r.includes(qk)) || norm(x.tr).includes(q); }
        if (x.kind === 'kanji') { if (L !== 'all' && lvOf(id) !== L) return false; return (x.ch || '').includes(q) || norm(x.tr || x.en).includes(q) || (x.on || []).concat(x.kun || []).some(r => norm(r).includes(q) || (qk && A.toH && A.toH(r).replace(/[.-]/g, '').startsWith(qk))); }
        return false; };
      const hits = Object.keys(ITEM).filter(id => (ty ? ITEM[id].kind === ty : (ITEM[id].kind === 'word' || ITEM[id].kind === 'kanji')) && hit(id));
      // tam eşleşenler ve kolay seviyeler önce
      const ex = id => { const f = ITEM[id]; return (norm(f.w || f.ch) === q || norm(f.r) === q || (qk && f.r === qk) || String(f.tr || '').split(/[,;]\s*/).some(t => norm(t) === q)) ? 0 : 1; };
      hits.sort((a, b) => ex(a) - ex(b) || LEVELS.indexOf(lvOf(a) || 'N5') - LEVELS.indexOf(lvOf(b) || 'N5')); hits.length = Math.min(hits.length, 40);
      const qraw = $('#dk-q').value.trim();
      const appHtml = hits.map(id => { const f = info(id), on = inDeck.has(id); return `<li><span class="jp" style="font-size:18px">${esc(f.jp)}</span> <span class="muted jp">${esc(f.rd.slice(0, 30))}</span> ${kindPill(f)}${f.lv || lvOf(id) ? ` <span class="pill">${esc(f.lv || lvOf(id))}</span>` : ''} · ${esc(String(f.mean).slice(0, 50))} <button type="button" class="btn sm ${on ? 'ghost' : ''}" data-add="${esc(id)}" ${on ? 'disabled' : ''}>${on ? '✓' : '+ ' + T('Ekle', 'Add')}</button></li>`; }).join('');
      // genel sözlük (JMdict, en sık 30.000 kelime): JLPT listelerinde olmayan kelimeler
      const dh = ty === 'kanji' ? { rows: [], exact: false } : dictSearch(q, qk, ITEM_W());
      const inMy = new Set(d.w.filter(id => id.startsWith('jm:')).map(id => +id.slice(3)).concat(d.w.map(id => myWords()[id] && myWords()[id].jm).filter(Boolean)));
      const dictHtml = dh.rows.map(r => { const on = inMy.has(r[6]); return `<li><span class="jp" style="font-size:18px">${esc(r[0])}</span> <span class="muted jp">${esc(r[2] !== r[0] ? r[2] : '')}</span> <span class="pill" title="${esc(T('Gerçek kullanımda sıklık sırası', 'Frequency rank in real use'))}">${T('Sözlük', 'Dictionary')} · #${r[5].toLocaleString(A.isEn() ? 'en' : 'tr')}</span> · ${r.tr && !A.isEn() ? `${esc(r.tr)} <span class="muted sm" lang="en">(${esc(r[3].slice(0, 40))})</span>` : `<span lang="en">${esc(r[3].slice(0, 70))}</span>`} <button type="button" class="btn sm ${on ? 'ghost' : ''}" data-jm="${r[6]}" ${on ? 'disabled' : ''}>${on ? '✓' : '+ ' + T('Ekle', 'Add')}</button></li>`; }).join('');
      const exact = hits.some(id => ex(id) === 0) || dh.exact;
      const mkLi = m2 => `<li class="muted">${m2} <button type="button" class="btn sm pri" id="dk-mk">${T('Kendi kartın olarak ekle', 'Add as your own card')}</button></li>`;
      const dictBlock = dictHtml ? `<li class="rg-dkh">${T('Genel sözlük · JLPT dışı, gerçek kullanımda sık kelimeler', 'General dictionary · beyond JLPT')}</li>` + dictHtml : '';
      const appExact = hits.some(id => ex(id) === 0);
      out.innerHTML = (dh.exact && !appExact ? dictBlock + (appHtml ? `<li class="rg-dkh">${T('Uygulamanın JLPT listeleri', "The app's JLPT lists")}</li>` + appHtml : '') : appHtml + dictBlock)
        + (!DICT && ty !== 'kanji' ? `<li class="muted sm">${T('Genel sözlük yükleniyor…', 'Loading the general dictionary…')}</li>` : '')
        + (exact ? '' : mkLi(appHtml || dictHtml ? T(`Tam olarak "${esc(qraw)}" bulunamadı.`, `No exact match for "${esc(qraw)}".`) : T(`"${esc(qraw)}" bulunamadı${L !== 'all' ? ' (yalnız ' + L + ' arandı)' : ''}.`, `"${esc(qraw)}" not found${L !== 'all' ? ' (only ' + L + ' searched)' : ''}.`)));
      out.querySelectorAll('[data-jm]').forEach(b => b.onclick = () => {
        const r = DICT && DICT.byId[b.dataset.jm]; if (!r) return;
        const id = regJm(r);
        if (id && addTo(d, id)) A.save();
        redraw({ q: $('#dk-q').value, L: $('#dk-src').value, ty: $('#dk-type').value }); const q2 = $('#dk-q'); if (q2) q2.focus({ preventScroll: true });
      });
      const mk = $('#dk-mk'); if (mk) mk.onclick = () => { const v = $('#dk-q').value.trim(), jp = /[\u3040-\u30ff\u4e00-\u9fff]/.test(v); tab = 'yaz'; redraw({ pre: jp ? { w: v } : { tr: v } }); const f = jp ? $('#dy-rd') : $('#dy-jp'); if (f) f.focus(); };
      out.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { if (addTo(d, b.dataset.add)) A.save(); redraw({ q: $('#dk-q').value, L: $('#dk-src').value, ty: $('#dk-type').value }); const q2 = $('#dk-q'); if (q2) q2.focus({ preventScroll: true }); });
    };
    const load = () => { const L = $('#dk-src').value; return (L === 'N5' || !A.loadLevel ? Promise.resolve() : L === 'all' ? Promise.all(['N4', 'N3', 'N2', 'N1'].map(x => A.loadLevel(x))) : A.loadLevel(L)).catch(() => msg(T('Seviye yüklenemedi.', 'Could not load the level.'))); };
    $('#dk-q').oninput = () => { clearTimeout(tq); tq = setTimeout(search, 150); };
    $('#dk-src').onchange = () => load().then(search);
    $('#dk-type').onchange = search;
    if (keep.ty) $('#dk-type').value = keep.ty;
    load().then(() => { if (keep.q) { $('#dk-q').value = keep.q; search(); } });
    if (!DICT) loadDict().then(d => {
      if (d) { if ($('#dk-q') && $('#dk-q').value.trim()) search(); return; }
      // ilk indirme başarısız (çoğunlukla internet yok): genel sözlük yalnız ilk kez internetle iner, sonra cihazda kalır
      const n = $('#dk-q'); if (!n) return;
      const w = document.createElement('p'); w.className = 'sm rg-dictoff'; w.setAttribute('role', 'status');
      w.textContent = T('Genel sözlük (30.000 kelime) ilk kez internetle indirilir, yaklaşık 4 MB. Şu an indirilemedi, bu yüzden yalnız seviye listelerinde arıyorum. İnternete bağlanınca bu sayfayı yeniden aç; sonra internetsiz de çalışır.', 'The general dictionary (30,000 words) downloads once with internet, about 4 MB. It could not be downloaded now, so only the level lists are searched. Reopen this page when online; after that it works offline.');
      n.closest('label, .row, div').after(w);
      window.addEventListener('online', () => { if ($('.rg-dictoff')) { $('.rg-dictoff').remove(); loadDict().then(x => { if (x && $('#dk-q') && $('#dk-q').value.trim()) search(); }); } }, { once: true });
    });
  } else if (tab === 'yaz') {
    const e = keep.edit && myWords()[keep.edit] ? myWords()[keep.edit] : (keep.pre ? Object.assign({ w: '', r: '', tr: '', ex: '', note: '' }, keep.pre) : null);
    box.innerHTML = `<form id="dk-yaz" class="rg-yaz" style="margin-top:10px">
      <p class="muted sm">${T('Listelerde olmayan bir kelime, deyim ya da kanji için kendi kartını yaz. Uygulamada zaten varsa onun hazır bilgisi (örnek cümle, ses) kullanılır.', 'Write your own card for a word, phrase or kanji that is not in the lists. If the app already has it, its ready-made info (example, audio) is used.')}</p>
      <label>${T('Japonca', 'Japanese')} *<input id="dy-jp" required maxlength="40" lang="ja" value="${esc(e ? e.w : '')}"></label>
      <label>${T('Okunuş (kana)', 'Reading (kana)')}<input id="dy-rd" maxlength="60" lang="ja" value="${esc(e && e.r !== e.w ? e.r : '')}"></label>
      <label>${T('Anlam', 'Meaning')} *<input id="dy-mn" maxlength="160" value="${esc(e ? e.tr : '')}"></label>
      <label>${T('Örnek cümle (isteğe bağlı)', 'Example sentence (optional)')}<input id="dy-ex" maxlength="200" lang="ja" value="${esc(e ? e.ex : '')}"></label>
      <label>${T('Not (isteğe bağlı)', 'Note (optional)')}<input id="dy-nt" maxlength="200" value="${esc(e ? e.note : '')}"></label>
      <div class="row" style="gap:8px"><button class="btn pri" type="submit">${keep.edit ? T('Kaydet', 'Save') : T('Desteye ekle', 'Add to deck')}</button></div>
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
/* ---- çalışma oturumu: kart → çevir → Tekrar / Zor / İyi / Kolay. Not FSRS'e gider, bir sonraki gün ondan çıkar ---- */
const dDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const isNew = id => !(A.S.items[id] && A.S.items[id].n > 0);
// bugünün kuyruğu: tekrar zamanı gelenler (en çok unutulan önce) + günlük sınır kadar yeni kart, aralara serpiştirilmiş
function todayQueue(d) {
  const t = today(), F = A.fsrs, ids = d.w.filter(id => ITEM[id]);
  const due = ids.filter(id => !isNew(id) && A.S.items[id].due <= t)
    .sort((a, b) => (F ? (F.recall(a) || 0) - (F.recall(b) || 0) : weakScore(b, A.S.items[b] || {}) - weakScore(a, A.S.items[a] || {})));
  const fresh = ids.filter(isNew).slice(0, newLeft(d));
  const q = []; let k = 0;
  due.forEach((id, i) => { q.push(id); if (i % 3 === 2 && k < fresh.length) q.push(fresh[k++]); });
  return q.concat(fresh.slice(k));
}
const tomorrowCount = d => { const t1 = new Date(Date.now() + 864e5).toLocaleDateString('sv-SE'); return d.w.filter(id => ITEM[id] && !isNew(id) && A.S.items[id].due <= t1).length + Math.min(d.w.filter(id => ITEM[id] && isNew(id)).length, d.np || 10); };
function study(d, ids, dir, daily) {
  const q = ids.slice(), again = {}, cnt = [0, 0, 0, 0]; let i = 0; const seen = new Set();
  const left = () => { const r = q.slice(i); return { n: r.filter(isNew).length, r: r.filter(id => !isNew(id)).length }; };
  const end = () => {
    document.removeEventListener('keydown', key);
    const tot = cnt.reduce((x, y) => x + y, 0), ok = tot - cnt[0];
    const lbl = [T('Tekrar', 'Again'), T('Zor', 'Hard'), T('İyi', 'Good'), T('Kolay', 'Easy')];
    $('#view').innerHTML = `<div class="sess"><h2 class="c">${esc(d.name)}</h2>
      <p class="lead c">${daily ? T('Bugünün çalışması bitti.', 'Today\'s study is done.') : T('Oturum bitti.', 'Session done.')} ${T(`${seen.size} kartın %${tot ? Math.round(ok / tot * 100) : 0} kadarını ilk seferde hatırladın.`, `You recalled ${tot ? Math.round(ok / tot * 100) : 0}% of ${seen.size} cards on the first try.`)}</p>
      <div class="rg-rate c" style="justify-content:center">${lbl.map((l, k) => `<span class="pill">${l}: ${cnt[k]}</span>`).join(' ')}</div>
      <p class="c muted">${T(`Yarın bu destede yaklaşık ${tomorrowCount(d)} kart seni bekliyor.`, `About ${tomorrowCount(d)} cards await you in this deck tomorrow.`)}</p>
      <div class="row c" style="gap:8px"><button class="btn pri" id="fc-back">${T('Desteye dön', 'Back to the deck')}</button></div></div>`;
    $('#fc-back').onclick = () => A.route();
    window.scrollTo(0, 0);
  };
  const show = () => {
    if (i >= q.length) return end();
    const id = q[i], f = info(id); if (!f) { i++; return show(); }
    const fresh = isNew(id), L = left();
    const rev = dir === 'mean' || (dir === 'mix' && Math.random() < 0.5);
    const front = rev ? `<div style="font-size:24px">${esc(f.mean)}</div>` : `<div class="jp" style="font-size:${[...f.jp].length > 5 ? 34 : 56}px">${esc(f.jp)}</div>`;
    const F = A.fsrs, canAgain = (again[id] || 0) < 2;
    const pv = g => F ? (g === 1 ? (canAgain ? T('birazdan', 'soon') : A.fmtIvl(1)) : A.fmtIvl(F.preview(id, g))) : '';
    const B = [[1, T('Tekrar', 'Again'), ''], [2, T('Zor', 'Hard'), ''], [3, T('İyi', 'Good'), 'pri'], [4, T('Kolay', 'Easy'), '']];
    $('#view').innerHTML = `<div class="sess"><div class="shead"><button class="btn sm" id="fc-x" aria-label="${esc(T('Bitir', 'Finish'))}">✕</button><div class="bar"><i style="width:${i / q.length * 100}%"></i></div>
      <span class="muted sm" title="${esc(T('yeni · tekrar', 'new · review'))}"><b class="rg-cn">${L.n}</b> · <b class="rg-cr">${L.r}</b></span></div>
      <p class="prompt"><b>${esc(d.name)}</b> · ${fresh ? `<span class="pill">${T('Yeni kart', 'New card')}</span> ` : ''}${rev ? T('Japoncasını hatırla', 'Recall the Japanese') : T('Anlamını ve okunuşunu hatırla', 'Recall the meaning and reading')}</p>
      <div class="flash rg-fc" id="fc-card" tabindex="0" role="button" aria-label="${esc(T('Kartı çevir', 'Flip card'))}"><div class="front">${front} ${kindPill(f)}</div>
      <div class="back" hidden>${rev ? `<div class="jp" style="font-size:40px">${esc(f.jp)}</div>` : ''}<div class="jp muted">${esc(f.rd)}</div>${rev ? '' : `<div><b>${esc(f.mean)}</b></div>`}${f.exr ? `<div class="jp sm" style="margin-top:8px">${A.fmt(f.exr)}</div><div class="muted sm">${esc(f.exm)}</div>` : f.ex ? `<div class="jp sm" style="margin-top:8px">${esc(f.ex)}</div>` : ''}${f.note ? `<div class="muted sm">📝 ${esc(f.note)}</div>` : ''}</div></div>
      <div class="row c" style="gap:8px;margin-top:12px"><button class="btn pri" id="fc-flip">${T('Cevabı göster (boşluk)', 'Show answer (space)')}</button></div>
      <div class="rg-rate" id="fc-grade" hidden>${B.map(([g, l, c]) => `<button type="button" class="btn ${c}" data-g="${g}"><span>${l}</span><small>${esc(pv(g))}</small><kbd>${g}</kbd></button>`).join('')}</div>
      <p class="muted sm c" id="fc-hint" hidden>${T('Dürüst ol: zorlanarak hatırladıysan "Zor", hiç hatırlamadıysan "Tekrar". Algoritma buna göre ayarlanır.', 'Be honest: "Hard" if it took effort, "Again" if you forgot. The algorithm adapts to it.')}</p></div>`;
    const flip = () => { const b = $('#fc-card .back'); if (!b || !b.hidden) return; b.hidden = false; $('#fc-grade').hidden = false; $('#fc-hint').hidden = false; $('#fc-flip').hidden = true; if (f.say && A.speak) A.speak(f.say); const g3 = $('[data-g="3"]'); if (g3) g3.focus(); };
    const grade = g => {
      if (ITEM[id]) { if (fresh && daily) noteNew(d); if (A.gradeAs) A.gradeAs(id, g); else A.grade(id, g > 1); }
      if (!seen.has(id)) cnt[g - 1]++;
      seen.add(id);
      if (g === 1 && canAgain) { again[id] = (again[id] || 0) + 1; q.splice(Math.min(q.length, i + 4), 0, id); }
      i++; show();
    };
    $('#fc-card').onclick = flip; $('#fc-flip').onclick = flip;
    $$('[data-g]').forEach(b => b.onclick = () => grade(+b.dataset.g));
    $('#fc-x').onclick = () => { document.removeEventListener('keydown', key); A.route(); };
  };
  const key = e => {
    if (!$('#fc-card')) { if (!$('#fc-back')) document.removeEventListener('keydown', key); return; }
    if (e.key === ' ' || e.key === 'Enter') { if ($('#fc-card .back').hidden) { e.preventDefault(); $('#fc-card').click(); } }
    else if (!$('#fc-grade').hidden && /^[1-4]$/.test(e.key)) { const b = $(`[data-g="${e.key}"]`); if (b) b.click(); }
  };
  document.addEventListener('keydown', key);
  window.scrollTo(0, 0); show();
}
const norm = s => String(s || '').toLocaleLowerCase('tr-TR').normalize('NFKC');

/* ================= SÖZLÜK: her yerden arama (#dictionary, #dictionary-<sözcük>) — 20 Ara 2026 =================
   Uygulamanın kendi kelime ve kanji kartları (N5–N1, Türkçe/İngilizce anlam, örnek cümle) önce, sonra genel sözlük (JMdict, 30.000).
   Açılış yolları: üst çubuktaki 🔎, menü (Öğren → Sözlük), derste sözcük baloncuğundaki "Sözlükte aç", metin seçince çıkan çip. */
const RECENT = 'rg-dict-recent';
const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT) || '[]').filter(x => typeof x === 'string').slice(0, 8); } catch (e) { return []; } };
const addRecent = q => { try { localStorage.setItem(RECENT, JSON.stringify([q].concat(recent().filter(x => x !== q)).slice(0, 8))); } catch (e) { } };
A.openDict = q => {
  q = String(q || '').trim().slice(0, 40);
  const h = '#dictionary' + (q ? '-' + encodeURIComponent(q) : '');
  if (location.hash === h) A.route(); else location.hash = h;
};
const kanjiHref = (L, ch) => L === 'N5' ? `#n5-kanji-${encodeURIComponent(ch)}` : `#lv-${L.toLowerCase()}-kanji-${encodeURIComponent(ch)}`;
let lvLoad = null;
const loadAllLevels = () => lvLoad || (lvLoad = A.loadLevel ? Promise.all(['N4', 'N3', 'N2', 'N1'].map(L => A.loadLevel(L).catch(() => { }))) : Promise.resolve());
// Uygulama kartlarında ara (deste aramasıyla aynı kurallar, tüm seviyeler)
function appSearch(q, qk) {
  // anlamda arama: Latin harfli sorguda sözcük başından (okul → okulda evet, "eat" → beneath hayır); Japonca sorguda içinde geçme
  const lat = !JPRE.test(q), wre = lat ? new RegExp('(^|[^\\p{L}])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u') : null;
  const inM = t => !!t && (wre ? wre.test(norm(t)) : norm(t).includes(q));
  const hit = id => { const x = ITEM[id];
    if (x.kind === 'word') { if (/^(my|jm):/.test(id)) return false; return norm(x.w).includes(q) || norm(x.r).includes(q) || (qk && x.r.includes(qk)) || inM(x.tr) || inM(x.en); }
    if (x.kind === 'kanji') return (x.ch || '').includes(q) || inM(x.tr || x.en) || (x.on || []).concat(x.kun || []).some(r => norm(r) === q || (qk && A.toH && A.toH(r).replace(/[.-]/g, '') === qk));
    return false; };
  const m1 = t => norm(String(t).replace(/\s*\(.*?\)\s*/g, ' ').trim()).replace(/^to /, '');
  const ex = id => { const f = ITEM[id]; return (norm(f.w || f.ch) === q || norm(f.r) === q || (qk && f.r === qk) || String(f.tr || '').split(/[,;]\s*/).some(t => m1(t) === q)) ? 0 : (norm(f.w || f.ch).startsWith(q) || norm(f.r).startsWith(q) ? 1 : 2); };
  const ids = Object.keys(ITEM).filter(id => (ITEM[id].kind === 'word' || ITEM[id].kind === 'kanji') && hit(id));
  ids.sort((a, b) => ex(a) - ex(b) || (ITEM[a].kind === 'kanji') - (ITEM[b].kind === 'kanji') || LEVELS.indexOf(lvOf(a) || 'N5') - LEVELS.indexOf(lvOf(b) || 'N5') || String(ITEM[a].w || ITEM[a].ch).length - String(ITEM[b].w || ITEM[b].ch).length);
  return { ids: ids.slice(0, 30), exact: ids.some(id => ex(id) === 0) };
}
function dictCard(id) {
  const f = info(id); if (!f) return '';
  const L = f.lv || lvOf(id), kj = f.kind === 'kanji';
  return `<li class="card rg-dcard"><div class="rg-dtop"><span class="jp rg-dw" lang="ja">${esc(f.jp)}</span>${f.rd && f.rd !== f.jp ? `<span class="jp muted" lang="ja">${esc(f.rd)}</span>` : ''}${L ? `<span class="pill">${esc(L)}</span>` : ''}${kindPill(f)}</div>
    <div class="rg-dm">${esc(f.mean)}</div>
    ${f.exr ? `<div class="rg-dex"><span class="jp" lang="ja">${A.fmt(f.exr)}</span>${f.exm ? `<span class="muted sm">${esc(f.exm)}</span>` : ''}</div>` : ''}
    <div class="row rg-dact">${f.say && A.sayBtn ? A.sayBtn(f.say) : ''}${A.deckBtn(id)}${kj && L ? `<a class="btn sm ghost" href="${kanjiHref(L, f.jp)}">${T('Kanji sayfası', 'Kanji page')} →</a>` : ''}</div></li>`;
}
function jmCard(r) {
  const id = regJm(r);
  return dictCard(id).replace('<span class="pill">' + T('Sözlük', 'Dictionary') + '</span>', `<span class="pill" title="${esc(T('Gerçek kullanımda sıklık sırası', 'Frequency rank in real use'))}">${T('Sözlük', 'Dictionary')} · #${r[5].toLocaleString(A.isEn() ? 'en' : 'tr')}</span>`);
}
V.sozluk = {
  html(q) {
    return `<div class="crumbs"><a href="#learn">${T('Öğren', 'Learn')}</a></div>
    <h2>${T('Sözlük', 'Dictionary')}</h2>
    <p class="lead">${T('Derste ya da okurken takıldığın kelimeyi ara: Japonca, okunuş, romaji, Türkçe ya da İngilizce yazabilirsin.', 'Look up a word you got stuck on: type Japanese, kana, romaji or an English meaning.')}</p>
    <form id="dc-f" role="search" class="rg-dform" autocomplete="off"><input type="search" id="dc-q" lang="ja" enterkeyhint="search" maxlength="40" value="${esc(q || '')}" placeholder="${esc(T('ör. 食べる, たべる, taberu, yemek', 'e.g. 食べる, たべる, taberu, eat'))}" aria-label="${esc(T('Sözlükte ara', 'Search the dictionary'))}"><button class="btn pri" type="submit">${T('Ara', 'Search')}</button></form>
    <p class="muted sm" id="dc-msg" role="status" aria-live="polite"></p>
    <div id="dc-res"></div>
    <p class="muted sm rg-dsrc">${T('Kaynak: uygulamanın N5–N1 listeleri ve genel sözlük (JMdict © EDRDG, CC BY-SA 4.0). Derslerde kelimeye dokunarak ya da metni seçerek de buraya gelebilirsin.', 'Sources: the app\'s N5–N1 lists and a general dictionary (JMdict © EDRDG, CC BY-SA 4.0). In lessons you can also tap a word or select text to come here.')}</p>`;
  },
  bind(q0) {
    const inp = $('#dc-q'), out = $('#dc-res'), msg = t => { const m = $('#dc-msg'); if (m) m.textContent = t || ''; };
    let tq = 0;
    const empty = () => {
      const rc = recent();
      out.innerHTML = rc.length ? `<p class="sm"><b>${T('Son aramaların', 'Recent searches')}</b></p><p class="row rg-drec">${rc.map(x => `<button type="button" class="btn sm ghost" data-rq="${esc(x)}" lang="ja">${esc(x)}</button>`).join('')}</p>` : '';
      out.querySelectorAll('[data-rq]').forEach(b => b.onclick = () => { inp.value = b.dataset.rq; run(true); });
      msg(T('İpucu: romaji de yazabilirsin (ör. "taberu"). Çekimli biçim de olur: 食べました → 食べる.', 'Tip: romaji works too (e.g. "taberu"), and so do inflected forms: 食べました → 食べる.'));
    };
    const run = save => {
      const raw = inp.value.trim();
      try { history.replaceState(history.state, '', location.pathname + location.search + '#dictionary' + (raw ? '-' + encodeURIComponent(raw) : '')); } catch (e) { }
      if (!raw) { empty(); return; }
      const q = norm(raw), qk = /^[a-z\s'-]+$/.test(q) && A.romajiToKana ? A.romajiToKana(q, true, 'h') : null;
      const both = (q1, qk1) => { // genel sözlükte bulunan ama uygulamada kartı olan kelime (TR arayüzde "eat" → 食べる) uygulama kartı olarak gösterilir
        const a1 = appSearch(q1, qk1), d1 = dictSearch(q1, qk1, {}), X = index(), fromD = [], rows = [];
        d1.rows.forEach(r => { const id = appIdFor(r, X); if (id) fromD.push(id); else rows.push(r); });
        return { a: { ids: [...new Set(a1.exact ? a1.ids.concat(fromD) : fromD.concat(a1.ids))].slice(0, 30), exact: a1.exact || (d1.exact && fromD.length > 0) }, d: { rows, exact: d1.exact } };
      };
      let { a, d } = both(q, qk), via = '';
      // çekimli biçim (食べました, 行って): sözlük biçimini bul ve onu da ara
      if (!a.exact && !d.exact && JPRE.test(raw) && A.lookupWord) {
        const m = raw.match(/^([一-鿿々]+)([ぁ-ゖ]*)/), hit = m ? A.lookupWord(m[1], '', m[2]) : null;
        if (hit && hit.w && !hit.kanji && hit.w !== raw) { via = hit.w; const r2 = both(norm(hit.w), null), a2 = r2.a, d2 = r2.d; a = { ids: [...new Set(a2.ids.concat(a.ids))].slice(0, 30), exact: a2.exact }; d = { rows: d2.rows.concat(d.rows.filter(r => !d2.rows.includes(r))).slice(0, 25), exact: d2.exact }; }
      }
      // tam bulunamazsa tek tek kanjiler
      const kjs = !a.exact && !d.exact && JPRE.test(raw) ? [...new Set([...raw].filter(c => /[一-鿿々]/.test(c)))].map(c => 'kj:' + c).filter(id => ITEM[id] && !a.ids.includes(id)) : [];
      const appHtml = a.ids.concat(kjs).map(dictCard).join('');
      const dictHtml = d.rows.map(jmCard).join('');
      const head = t => `<h3 class="rg-dh">${t}</h3>`;
      const blocks = [appHtml ? head(T('Uygulamanın JLPT listeleri', "The app's JLPT lists")) + `<ul class="rg-dlist">${appHtml}</ul>` : '', dictHtml ? head(T('Genel sözlük', 'General dictionary')) + `<ul class="rg-dlist">${dictHtml}</ul>` : ''];
      if (d.exact && !a.exact) blocks.reverse();
      out.innerHTML = (via ? `<p class="notice">${T(`"${esc(raw)}" çekimli bir biçim; sözlük biçimi: `, `"${esc(raw)}" is an inflected form; dictionary form: `)}<b class="jp" lang="ja">${esc(via)}</b></p>` : '') + blocks.join('')
        + (!DICT ? `<p class="muted sm">${T('Genel sözlük yükleniyor…', 'Loading the general dictionary…')}</p>` : '');
      if (A.bindSay) A.bindSay(out);
      const n = a.ids.length + kjs.length + d.rows.length;
      msg(n ? '' : T(`"${raw}" bulunamadı. Daha kısa yazmayı ya da sözlük biçimini (ör. 食べる) dene.`, `No results for "${raw}". Try a shorter word or the dictionary form (e.g. 食べる).`));
      if (save && n) addRecent(raw);
    };
    $('#dc-f').onsubmit = e => { e.preventDefault(); clearTimeout(tq); run(true); inp.blur(); };
    inp.oninput = () => { clearTimeout(tq); tq = setTimeout(() => run(false), 200); };
    const again = () => { if ($('#dc-q') === inp && inp.value.trim()) run(false); };
    if (q0) { run(true); } else { empty(); if (!matchMedia('(pointer: coarse)').matches) inp.focus(); }
    loadAllLevels().then(again);
    if (!DICT) loadDict().then(x => { if (x) again(); else if ($('#dc-q') === inp) msg(T('Genel sözlük (30.000 kelime) ilk kez internetle indirilir, yaklaşık 4 MB. Şu an indirilemedi; yalnız uygulamanın listelerinde arıyorum.', 'The general dictionary (30,000 words) downloads once with internet, about 4 MB. It could not be downloaded now; only the app\'s lists are searched.')); });
  }
};
// üst çubukta sözlük düğmesi (her sayfadan)
(() => {
  const hd = document.querySelector('header'); if (!hd || document.getElementById('dictbtn')) return;
  const b = document.createElement('a'); b.id = 'dictbtn'; b.className = 'btn sm dictbtn'; b.href = '#dictionary';
  b.setAttribute('aria-label', T('Sözlük', 'Dictionary')); b.title = T('Sözlükte ara', 'Search the dictionary');
  b.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><span class="dt">${T('Sözlük', 'Dictionary')}</span>`;
  const lv = hd.querySelector('.lvsel'); if (lv) hd.insertBefore(b, lv); else hd.appendChild(b);
})();
// sayfadan çıkınca açık deste unutulsun (menüden gelince liste görünsün)
window.addEventListener('hashchange', () => { const h = A.rt ? A.rt((location.hash || '').slice(1)) : ''; if (h !== 'desteler') openDeck = null; });

/* ================= Premium ilerleme raporu (#progress'e eklenir) =================
   js/motivation.js'in ücretsiz özetine (bu hafta/son 30 gün, tüm seviyeler tablosu) ek olarak:
   haftalık karşılaştırma (geçen haftaya göre değişim), 13 haftalık çalışma grafiği ve
   BÜTÜN JLPT seviyelerinde (yalnız aktif seviyede değil) hazırlık yüzdesi/eksikleri. */
function periodStats(offsetDays, days) {
  let r = 0, c = 0, s = 0;
  for (let i = 0; i < days; i++) { const L = A.S.log[A.addDays(today(), -(offsetDays + i))]; if (L) { r += L.r || 0; c += L.c || 0; s += L.s || 0; } }
  return { r, c, min: Math.round(s / 60), pct: r ? Math.round(c / r * 100) : null };
}
const trendTxt = (now, prev, unit) => {
  if (now == null || prev == null) return '';
  const d = now - prev;
  return `<span class="sm muted">${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${d === 0 ? T('değişim yok', 'no change') : Math.abs(d) + (unit || '')}</span>`;
};
function progressReportHtml() {
  if (!perk()) return `<div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${T('Ayrıntılı ilerleme raporu', 'Detailed progress report')}</h3>${tag()}</div>
    <p>${T('Geçen haftaya göre değişim, 13 haftalık çalışma grafiği ve bütün JLPT seviyelerinde hazırlık durumun.', 'Week-over-week change, a 13-week study chart and your readiness across every JLPT level.')}</p>
    <a class="btn pri" href="#premium">Premium</a></div>`;
  const tw = periodStats(0, 7), lw = periodStats(7, 7);
  const weekly = [...Array(13)].map((_, w) => periodStats(w * 7, 7).min).reverse();
  const mxW = Math.max(10, ...weekly);
  const LEVELS5 = ['N5', 'N4', 'N3', 'N2', 'N1'];
  const rds = LEVELS5.map(L => { try { return { L, r: A.readiness(L) }; } catch (e) { return { L, r: null }; } }).filter(x => x.r);
  return `<div class="card rg-report" style="margin-top:16px"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${T('Ayrıntılı ilerleme raporu', 'Detailed progress report')}</h3>${tag()}</div>
   <h4>${T('Bu hafta / geçen hafta', 'This week / last week')}</h4>
   <table class="atable"><thead><tr><th></th><th class="num">${T('Bu hafta', 'This week')}</th><th class="num">${T('Geçen hafta', 'Last week')}</th><th class="num">${T('Değişim', 'Change')}</th></tr></thead><tbody>
   <tr><td>${T('Çalışma', 'Study')}</td><td class="num">${tw.min} ${T('dk', 'min')}</td><td class="num">${lw.min} ${T('dk', 'min')}</td><td class="num">${trendTxt(tw.min, lw.min, ' ' + T('dk', 'min'))}</td></tr>
   <tr><td>${T('Soru', 'Answers')}</td><td class="num">${tw.r}</td><td class="num">${lw.r}</td><td class="num">${trendTxt(tw.r, lw.r)}</td></tr>
   <tr><td>${T('Doğruluk', 'Accuracy')}</td><td class="num">${tw.pct == null ? '—' : '%' + tw.pct}</td><td class="num">${lw.pct == null ? '—' : '%' + lw.pct}</td><td class="num">${trendTxt(tw.pct, lw.pct, '%')}</td></tr>
   </tbody></table>
   <h4>${T('13 haftalık çalışma', '13-week study')}</h4>
   <div class="chart">${weekly.map(m => `<div title="${m} ${T('dk', 'min')}"><span>${m || ''}</span><i style="height:${Math.max(2, m / mxW * 100)}%"></i></div>`).join('')}</div>
   <h4>${T('Seviye hazırlığı (bütün seviyeler)', 'Level readiness (all levels)')}</h4>
   <table class="atable"><thead><tr><th>JLPT</th><th class="num">%</th><th>${T('Eksik alanlar', 'Gaps')}</th></tr></thead><tbody>
   ${rds.map(x => `<tr><td><a href="#readiness">${x.L}</a>${A.levelPassed && A.levelPassed(x.L) ? ' ✓' : ''}</td><td class="num">%${x.r.pct}</td><td class="sm muted">${x.r.passed ? '—' : (x.r.weak.slice(0, 2).map(w => esc(w.label)).join(', ') || '—')}</td></tr>`).join('')}
   </tbody></table></div>`;
}
if (V.ilerleme) {
  const ih2 = V.ilerleme.html;
  V.ilerleme.html = function (a) { return ih2.call(this, a) + progressReportHtml(); };
}
})();
