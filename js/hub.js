/* Ronin Gakuen — Bugün: kişisel öğrenme merkezi
   Bugün sayfası tek bir soruyu cevaplar: "Bugün Japoncamı geliştirmek için ne yapmalıyım?"
   - Günün ana görevi: aktif seviye, programdaki gün, bekleyen tekrarlar, kana bilgisi, bugünkü doğruluk,
     son dersler ve sınav günü gibi GERÇEK verilerden seçilir (sabit metin yok).
   - Günün programı: mevcut 12 haftalık N5 programı (js/plan.js) ve N4–N1 programları (js/lvplan.js) aynen kullanılır;
     yalnız hedef, tamamlanan/kalan görev, kalan süre ve yüzde olarak özetlenir. Gereksiz blok (bekleyen tekrar yokken
     "tekrar", ses yokken "dinleme") "gerek yok" olarak gösterilir.
   - Öneriler: en fazla 3; uzun süredir bekleyen tekrarlar, zorlanılan kanji/kelimeler, geçilemeyen ders/sınavlar,
     dinleme/okuma eksikleri, yaklaşan haftalık sınav ve yolculuktaki sıradaki adım arasından puanla seçilir.
   - Geri bildirim: Bugün'den bir göreve gidip dönünce kazanılan ryo, ilerlemenin artışı (animasyonla) ve sıradaki görev gösterilir.
     (15 Ara: XP arayüzde gösterilmez; iç XP yalnız "bir şey yapıldı mı" anlamak için okunur. Rütbe yerine Unvan: js/learn.js.)
   - Maskot yalnız gün başında, hedef tamamlanınca, öğrenci zorlanınca ve yeni rütbede görünür.
   Hiçbir hesap (XP, ryo, seri, rozet) ve kayıt biçimi değişmez; bu dosya yalnız okur ve var olan oturum/blok işlevlerini çağırır.
   Yalnız bu sekmeye ait geçici not (görevden önceki XP) sessionStorage'da tutulur. */
(function () {
'use strict';
const A = window.APP, V = A && A.V;
if (!A || !V || !V.bugun) return;
const { esc, today, addDays, dayDiff, ITEM, N5 } = A;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const T = (a, b) => (A.T ? A.T(a, b) : a);
const PLAN = A.PLAN;
const SNAP = 'rg-hub-snap';
const JD = window.JD;
const lo = L => L.toLowerCase();
const pc = (a, b) => (b ? Math.round(a / b * 100) : 0);
const P_ = n => (A.pctTxt ? A.pctTxt(n) : '%' + n);
const dk = n => `${n} ${T('dk', 'min')}`;
// Yolculuk (öğrenme yolu) ilk haftada gizli kalıyordu: kayıttan sonraki 7 gün boyunca, kişi #journey'i hiç
// açmadıysa "yolculukta sıradaki adım" önerisi diğer önerilerle yarışmaz, en üstte çıkar (emir, 21 Ara).
const jSoon = () => { try { if (A.S.jSeen) return false; const t = Date.parse(A.S.created || ''); return !isNaN(t) && (Date.now() - t) / 864e5 <= 7; } catch (e) { return false; } };

/* ---------- veri yardımcıları ---------- */
// seviyeye ait öğe mi? (N5: seviyesiz kana + N5 + "ek" kanji; N4–N1: kendi seviyesi)
const inLevel = (id, L) => { const it = ITEM[id]; if (!it) return false; return L === 'N5' ? !(it.lv && it.lv !== 'N5' && it.lv !== 'ek') : it.lv === L; };
const dueOf = L => A.dueIds().filter(id => inLevel(id, L));
const weakOf = (L, kinds) => Object.entries(A.S.items).filter(([id, it]) => ITEM[id] && inLevel(id, L) && kinds.includes(ITEM[id].kind) && (it.e >= 2 || (it.b <= 1 && (it.n || 0) >= 2)))
  .sort((a, b) => (b[1].e || 0) - (a[1].e || 0)).map(x => x[0]);
function kanaInfo() {
  const base = A.KANA.h.filter(id => !['dak', 'yoon'].includes(ITEM[id].set));
  return { base, total: base.length, known: base.filter(id => A.box(id) >= 2).length, seen: base.filter(id => A.S.items[id]).length };
}
function lastLesson(L) {
  if (L === 'N5') {
    const les = A.lv().les || {}; let best = null;
    for (const id of N5.lessonOrder) { const s = les[id]; if (s && s.pass && (!best || (s.date || '') >= (best.s.date || ''))) best = { id, s }; }
    return best ? { title: `${T('Ders', 'Lesson')} ${best.id}: ${N5.lessons[best.id].title}`, pct: best.s.best, d: best.s.date } : null;
  }
  const D = JD.lv[L], les = (A.S.lv[L] || {}).les || {}; let best = null;
  for (const id of D.lesOrder) { const s = les[id]; if (s && s.p >= 80 && (!best || (s.d || '') >= (best.s.d || ''))) best = { id, s }; }
  return best ? { title: D.les[best.id].title, pct: best.s.p, d: best.s.d } : null;
}
function levelPct(L) { try { return L === 'N5' ? A.n5Progress().pct : A.levelProgress(L).pct; } catch (e) { return null; } }

/* ---------- günün programı (N5 ve N4–N1 için ortak biçim) ---------- */
function planN5() {
  const i = A.currentDay(), p = PLAN[i], d = A.lv().days[i] || { b: {} }, due = dueOf('N5').length, weakN = A.weakIds().length;
  const bs = A.dayBlocks(i).map(b => {
    const done = b.k === 'main' ? A.dayMainDone(i) : !!(d.b && d.b[b.k]);
    const skip = !done && ((b.k === 'rev' && !due) || (b.k === 'lis' && !A.canSpeak()) || (b.k === 'weak' && !weakN));
    return { k: b.k, t: b.t, d: b.d, ft: b.k === 'main' ? A.dayTitle(p) : b.t, min: b.min, href: b.href || null, done, skip, main: b.k === 'main' };
  });
  const dayDone = A.dayDone(i);
  return { L: 'N5', i, p, type: p.type, w: p.w, W: 12, day: p.day, title: A.dayTitle(p), bs, dayDone,
    late: d.start && d.start < today() && !dayDone ? dayDiff(d.start, today()) : 0,
    next: i < PLAN.length - 1 ? { title: A.dayTitle(PLAN[i + 1]), type: PLAN[i + 1].type, href: A.dayHref(PLAN[i + 1]) } : null, next2: PLAN[i + 2] ? PLAN[i + 2].type : null };
}
function planLv(L) {
  if (!A.lvPlanDay || !A.lvPlan || !A.lvPlan(L)) return null;
  const i = A.lvPlanCurrent(L), x = A.lvPlanDay(L, i), due = dueOf(L).length, plan = A.lvPlan(L).plan, rec = ((A.S.lv[L] || {}).days || {})[i] || {};
  const D = JD.lv[L];
  const ft = b => b.k.startsWith('les:') ? `${T('Gramer', 'Grammar')}: ${D.les[b.k.slice(4)].title}` : b.k.startsWith('rd:') || b.k === 'ls' ? `${b.t}: ${b.d}` : b.k === 'kanji' ? `${b.t}: ${b.d}` : b.t;
  const bs = x.blocks.map(b => { const done = b.done(); return { k: b.k, t: b.t, d: b.d, ft: ft(b), jp: b.jp, min: b.min, href: b.href || null, run: b.run || b.k, done, skip: !done && b.k === 'rev' && !due, main: !!b.main || b.k === 'main' }; });
  return { L, i, p: x.p, type: x.p.type, w: x.p.w, W: x.W, day: x.p.day, title: x.title, bs, dayDone: x.done,
    late: rec.start && rec.start < today() && !x.done ? dayDiff(rec.start, today()) : 0,
    next: i < plan.length - 1 ? { title: A.lvDayTitle(L, i + 1), type: plan[i + 1].type } : null, next2: plan[i + 2] ? plan[i + 2].type : null };
}

/* ---------- eylemler ---------- */
let ACT = {}, CUR = null;
function snap() {
  try {
    const x = A.xp(), P = CUR && CUR.P;
    sessionStorage.setItem(SNAP, JSON.stringify({ t: Date.now(), L: CUR && CUR.L, xp: x.xp, ryo: A.ryo ? A.ryo() : 0, rank: A.rank ? A.rank(x).idx : 0, pct: CUR ? CUR.prog.pct : 0, done: P ? P.bs.filter(b => b.done).map(b => b.k) : [] }));
  } catch (e) { }
}
function readSnap(L) {
  try {
    const s = JSON.parse(sessionStorage.getItem(SNAP) || 'null');
    if (!s || s.L !== L || Date.now() - s.t > 6 * 3600e3) return null;
    const x = A.xp(), gain = x.xp - s.xp;
    if (gain <= 0) return null;
    sessionStorage.removeItem(SNAP);
    if (A.rwTick) A.rwTick();
    const rk = A.rank ? A.rank(x) : null;
    return { gain, ryo: (A.ryo ? A.ryo() : 0) - s.ryo, rankUp: rk && rk.idx > s.rank ? rk : null, fromPct: s.pct, done: s.done || [] };
  } catch (e) { return null; }
}
function session(ids, title) {
  const qs = ids.map(id => ITEM[id] && ITEM[id].kind === 'kanji' ? A.qKanji(id, Math.random() < 0.5 ? 'mean' : 'read') : A.qFor(id)).filter(Boolean);
  if (!qs.length) { A.toast(T('Çalışılacak öğe kalmadı', 'Nothing left to study')); return A.route(); }
  A.startSession(qs, { title, back: '#today' });
}
function runBlock(P, k) {
  if (P.L === 'N5') return A.runPlanBlock(P.i, k);
  const b = P.bs.find(x => x.k === k);
  return A.lvRunBlock(P.L, P.i, (b && b.run) || k, '#today');
}

/* ---------- günün ana görevi ---------- */
function hello() {
  const h = new Date().getHours();
  return h >= 5 && h < 11 ? T('Günaydın!', 'Good morning!') : h < 17 && h >= 11 ? T('İyi günler!', 'Hello!') : h < 22 && h >= 17 ? T('İyi akşamlar!', 'Good evening!') : T('Gece çalışması mı?', 'Studying late?');
}
function decide(c) {
  const { L, P, due, lg, kana } = c;
  const undone = P ? P.bs.filter(b => !b.done && !b.skip) : [];
  const blk = k => undone.find(b => b.k === k);
  const mainB = undone.find(b => b.main);
  const acc = lg.r ? Math.round(lg.c / lg.r * 100) : null;
  const revDone = P && P.bs.some(b => b.k === 'rev' && b.done);
  const old = due.filter(id => A.S.items[id].due <= addDays(today(), -3)).length;
  const revMin = n => Math.max(2, Math.round(Math.min(n, 30) * 0.25));
  const reviews = (kick, mood) => {
    const b = blk('rev'), n = Math.min(due.length, 30);
    return { id: 'rev', cat: 'rev', blk: b ? 'rev' : null, fn: b ? null : () => session(due.slice(0, 30), T('Tekrar', 'Review')), kick, mood,
      title: T(`${due.length} tekrar seni bekliyor`, `${due.length} reviews are waiting`),
      why: (old ? T(`${old} tanesi 3 günden uzun süredir bekliyor. `, `${old} have waited more than 3 days. `) : '') + T('Unutmak üzere olduklarını hatırlamak, yeni şey öğrenmekten daha verimlidir; yeni konuya sonra geç.', 'Recalling what you are about to forget beats learning something new; new material comes after.'),
      min: b ? b.min : revMin(n), btn: T('Tekrarlara başla', 'Start reviews'), meta: n < due.length ? T(`ilk ${n} öğe`, `first ${n} items`) : '' };
  };
  const fromBlock = (b, kick, why, mood) => ({ id: 'b:' + b.k, cat: b.main ? 'main' : b.k, blk: b.href ? null : b.k, href: b.href, retake: b.k === 'retake', kick, mood,
    title: b.ft || b.t, why: why != null ? why : (b.d || ''), min: b.min, btn: T('Başla', 'Start') });

  // 0) ilk kez gelen öğrenci
  if (c.fresh && mainB) return Object.assign(fromBlock(mainB, T('Hoş geldin! İlk adımın', 'Welcome! Your first step'),
    L === 'N5' ? T('Japonca yazının temeli hiragana. Bu ders ses sistemini ve ilk harfleri anlatır, sonunda kısa bir mini sınav var. Acele etme; günde 10–30 dakika yeterli.', 'Hiragana is the base of written Japanese. This lesson covers the sound system and the first characters, then a short quiz. Take your time; 10–30 minutes a day is enough.') : '', 'happy'), { greet: true });
  // 1) günün programı bitti ve bekleyen tekrar yok
  if (P && (P.dayDone || !undone.length) && !due.length) return { id: 'done', done: true, mood: 'cheer', kick: T('Günlük hedef tamam', 'Daily goal complete'),
    title: T('Bugünlük bu kadar yeterli 🌸', "That's enough for today 🌸"),
    why: T(`Bugün ${c.studied} dakika çalıştın ve programdaki görevleri bitirdin. Öğrendiklerin uykuda pekişir; yarın aynı saatte gel.`, `You studied ${c.studied} minutes today and finished the plan. Sleep consolidates what you learned; come back tomorrow.`) };
  // 2) bugün zorlanıyor: önce zayıf öğeleri pekiştir
  const weak = weakOf(L, ['kana', 'kanji', 'word', 'gram']);
  if (lg.r >= 12 && acc < 60 && weak.length >= 3) {
    const b = blk('weak');
    return { id: 'weak', cat: 'weak', blk: b ? 'weak' : null, fn: b ? null : () => session(weak.slice(0, 15), T('Zorlandıkların', 'Your weak spots')), mood: 'think', kick: T('Önce pekiştir', 'Consolidate first'),
      title: T(`Zorlandığın ${Math.min(weak.length, 15)} öğeyi tekrar et`, `Review ${Math.min(weak.length, 15)} items you struggle with`),
      why: T(`Bugün cevaplarının ${P_(acc)}'i doğru. Bu normal; yeni konuya geçmeden önce en çok yanlış yaptıklarını bir kez daha görmek kalıcılığı artırır.`, `${acc}% of today's answers were right. That's normal; going over your most-missed items before new material makes them stick.`),
      min: Math.max(3, Math.round(Math.min(weak.length, 15) * 0.4)), btn: T('Pekiştir', 'Practise') };
  }
  // 3) tekrarlar birikmiş
  if (due.length >= (revDone ? 40 : 10)) return reviews(T('Önce tekrarlar', 'Reviews first'));
  // 4) N5: hiragana henüz oturmadıysa
  if (L === 'N5' && kana.known < Math.ceil(kana.total * 0.8) && (kana.seen > 0 || A.lessonPassed('1.1')) && N5.lessonOrder.filter(A.lessonPassed).length < 6) {
    const next = kana.base.filter(id => A.box(id) < 2).slice(0, 10);
    const rows = [...new Set(next.map(id => ITEM[id].set))].map(s => (A.HROWS.find(r => r[0] === s) || [, ''])[1].replace(/_/g, '')[0] + T(' satırı', ' row')).slice(0, 3).join(', ');
    return { id: 'kana', cat: 'kana', fn: () => A.startSession(next.map(id => A.qKana(id, 'mc')), { title: 'Hiragana', back: '#today' }), kick: T('Temeli sağlamlaştır', 'Build the foundation'),
      title: T('Hiragana öğrenmeye devam et', 'Keep learning hiragana'), progress: { n: kana.known, of: kana.total, lab: T('harf kalıcı', 'characters solid') },
      why: T(`46 temel harften ${kana.known} tanesi kalıcı. Sıradaki ${next.length} harf: ${rows}. Kelime ve kanji, hiragana oturunca çok daha kolay gelir.`, `${kana.known} of the 46 basic characters are solid. Next ${next.length}: ${rows}. Words and kanji come much easier once hiragana is solid.`),
      min: 5, btn: T('Harflere çalış', 'Practise characters') };
  }
  // 5) sınav günü
  if (P && P.type === 'hafta' && mainB) return fromBlock(mainB, T('Sınav günü', 'Exam day'),
    T(`${P.w}. haftanın kelime, kanji, gramer, okuma ve dinlemesinden. Geçme ölçütü %70; sonunda eksik alanların gösterilir.`, `Covers week ${P.w}'s words, kanji, grammar, reading and listening. Pass mark 70%; your weak areas are shown at the end.`));
  // 6) programın bugünkü ana konusu
  if (mainB) {
    const ll = lastLesson(L), tried = L === 'N5' && P.type === 'ders' && A.lv().les[P.p.ref] && A.lv().les[P.p.ref].att ? A.lv().les[P.p.ref] : null;
    const why = (P.late ? T(`Bu gün ${P.late} gün önce başladı; program bitirmediğin yerden devam ediyor. `, `This day started ${P.late} days ago; the plan continues where you left off. `) : '')
      + (ll ? T(`Son tamamladığın: ${ll.title} (${P_(ll.pct)}). `, `Last completed: ${ll.title} (${ll.pct}%). `) : '')
      + (tried ? T(`Bu dersi daha önce denedin (en iyi ${P_(tried.best)}); geçmek için ${P_(A.LESSON_PASS)} gerekiyor. Konu anlatımına kısaca göz atıp mini sınavı yeniden dene.`, `You tried this lesson before (best ${tried.best}%); you need ${A.LESSON_PASS}% to pass. Skim the explanation and retake the quiz.`)
        : P.type === 'ders' ? T('Bugünün yeni konusu bu.', "This is today's new topic.") : T('Programının bugünkü ana adımı.', "Today's main step in your plan."));
    return fromBlock(mainB, T('Günün ana görevi', "Today's main task"), why);
  }
  // 7) programda kalan diğer bloklar (dinleme zayıfsa önce o)
  if (undone.length) {
    const ls = (c.parts.areas || []).find(x => x.a === 'ls');
    const lb = ls && ls.n >= 5 && ls.pct < 60 && (blk('lis') || blk('ls'));
    const b = lb || undone[0];
    return fromBlock(b, T('Sıradaki adım', 'Next step'), lb ? T(`Dinleme başarın ${P_(ls.pct)}. Kısa ve düzenli dinleme en hızlı gelişen alandır.`, `Your listening accuracy is ${ls.pct}%. Short, regular listening improves fastest.`) : (b.d || ''));
  }
  // 8) yalnız tekrarlar kaldı
  if (due.length) return reviews(T('Son adım', 'Last step'));
  return null;
}

/* ---------- akıllı öneriler (en fazla 3) ---------- */
function suggest(c, main) {
  const { L, P, due, parts } = c, out = [];
  // ana görevle ya da programdaki bir blokla (bugün/yarın) aynı yere giden öneri gösterilmez
  const taken = new Set([main.href, ...(P ? P.bs.filter(b => !b.done).map(b => b.href) : []), P && P.next && P.next.href].filter(Boolean));
  const same = { weak: ['wword', 'wkanji'], rev: ['rev'] };
  const add = o => { if (o && o.cat !== main.cat && !(same[main.cat] || []).includes(o.cat) && !(o.href && o.href !== '#journey' && taken.has(o.href))) out.push(o); };
  const lv = L === 'N5' ? A.lv() : (A.S.lv[L] || {});
  // yaklaşan haftalık sınav
  if (P && P.type !== 'hafta' && (P.next && P.next.type === 'hafta' || P.next2 === 'hafta')) {
    const pool = L === 'N5' ? (() => { const ls = A.weekLessons(P.w); return [...ls.flatMap(l => l.words), ...ls.flatMap(l => l.kanji.map(k => 'kj:' + k)), ...ls.flatMap(l => l.quiz.map((q, n) => `q:${l.id}:${n}`))]; })()
      : (() => { const ps = A.lvPlan(L).plan.filter(p => p.w === P.w); return [...ps.flatMap(p => p.words), ...ps.flatMap(p => p.kanji.map(k => 'kj:' + k)), ...ps.flatMap(p => p.les).flatMap(id => JD.lv[L].les[id].quiz.map((q, n) => `q:${id}:${n}`))]; })();
    const seen = pool.filter(id => A.S.items[id] && ITEM[id]), weakP = seen.filter(id => A.S.items[id].e >= 1 || A.box(id) <= 1);
    const ids = (weakP.length >= 5 ? weakP : seen).slice(0, 15);
    if (ids.length >= 4) add({ id: 'exam', cat: 'exam', ic: '試', score: 90, t: P.next && P.next.type === 'hafta' ? T('Yarın haftalık sınav var', 'Weekly exam tomorrow') : T('Haftalık sınav yaklaşıyor', 'Weekly exam is coming'),
      d: weakP.length >= 5 ? T(`Bu haftanın en çok yanlış yaptığın ${ids.length} öğesini tekrar et`, `Review this week's ${ids.length} most-missed items`) : T(`Bu haftanın ${ids.length} öğesiyle kısa bir ısınma`, `A short warm-up with ${ids.length} items from this week`),
      fn: () => session(ids, T('Sınava hazırlık', 'Exam prep')) });
  }
  // geçilemeyen haftalık sınav (en zayıf alanıyla)
  const wk = Object.entries(lv.wk || {}).filter(([, s]) => s && (s.att || s.p != null) && !s.pass).sort((a, b) => +a[0] - +b[0])[0];
  if (wk) {
    const s = wk[1], areas = Object.entries(s.areas || {}).filter(([, a]) => a.n).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n);
    const wa = areas[0] && areas[0][1].ok / areas[0][1].n < 0.6 ? `${({ g: T('Gramer', 'Grammar'), v: T('Kelime', 'Vocabulary'), k: 'Kanji', kn: 'Kana', rd: T('Okuma', 'Reading'), ls: T('Dinleme', 'Listening') })[areas[0][0]] || (A.AREA || {})[areas[0][0]] || areas[0][0]} ${P_(Math.round(areas[0][1].ok / areas[0][1].n * 100))}` : '';
    const href = L === 'N5' ? '#week-' + wk[0] : (() => { const p = A.lvPlan(L).plan.find(x => x.type === 'hafta' && x.w === +wk[0]); return p ? `#lv-${lo(L)}-program-${p.i + 1}` : `#lv-${lo(L)}-program`; })();
    add({ id: 'wexam', cat: 'wexam', ic: '試', score: 80, t: T(`${wk[0]}. hafta sınavını yeniden dene`, `Retake the week ${wk[0]} exam`), d: T(`En iyi sonucun ${P_(s.best != null ? s.best : s.p)}`, `Best so far ${s.best != null ? s.best : s.p}%`) + (wa ? T(` · en zayıf alan: ${wa}`, ` · weakest: ${wa}`) : ''), href });
  }
  // geçilemeyen ders
  if (L === 'N5') {
    const id = N5.lessonOrder.find(x => lv.les[x] && lv.les[x].att && !lv.les[x].pass);
    if (id) add({ id: 'retake', cat: 'retake', ic: '文', score: 70, t: T(`Ders ${id}'i tamamla`, `Finish lesson ${id}`), d: `${N5.lessons[id].title} · ${T('en iyi', 'best')} ${P_(lv.les[id].best)} / ${P_(A.LESSON_PASS)}`, href: '#lesson-' + id.replace('.', '-') });
  } else {
    const D = JD.lv[L], id = D.lesOrder.find(x => lv.les && lv.les[x] && lv.les[x].p < 80);
    if (id) add({ id: 'retake', cat: 'retake', ic: '文', score: 70, t: T('Yarım kalan dersi tamamla', 'Finish an unfinished lesson'), d: `${D.les[id].title} · ${T('en iyi', 'best')} ${P_(lv.les[id].p)} / ${P_(80)}`, href: `#lv-${lo(L)}-lesson-${id}` });
  }
  // uzun süredir tekrar edilmeyenler
  const old = due.filter(id => A.S.items[id].due <= addDays(today(), -3));
  if (old.length >= 3 && main.cat !== 'rev') add({ id: 'old', cat: 'rev', ic: '復', score: 75, t: T(`Uzun süredir görmediğin ${old.length} öğe`, `${old.length} items you haven't seen in a while`), d: T('3 günden uzun süredir tekrar bekliyor; unutulmadan yakala', 'Overdue by 3+ days; catch them before they fade'), fn: () => session(old.slice(0, 20), T('Uzun süredir bekleyenler', 'Long overdue')) });
  // zorlanılan kanji / kelimeler
  const wkj = weakOf(L, ['kanji']), wwd = weakOf(L, ['word']);
  if (wkj.length >= 3) add({ id: 'wkanji', cat: 'wkanji', ic: '字', score: 60 + Math.min(10, wkj.length), t: T(`Zorlandığın ${Math.min(wkj.length, 12)} kanji`, `${Math.min(wkj.length, 12)} kanji you find hard`), d: wkj.slice(0, 6).map(id => ITEM[id].ch).join(' ') + T(' · anlam ve okunuş', ' · meaning and reading'), jp: 1, fn: () => session(wkj.slice(0, 12), T('Zorlandığın kanjiler', 'Hard kanji')) });
  if (wwd.length >= 3) add({ id: 'wword', cat: 'wword', ic: '語', score: 55 + Math.min(10, wwd.length), t: T(`Zorlandığın ${Math.min(wwd.length, 15)} kelime`, `${Math.min(wwd.length, 15)} words you find hard`), d: wwd.slice(0, 5).map(id => ITEM[id].w).join('、'), jp: 1, fn: () => session(wwd.slice(0, 15), T('Zorlandığın kelimeler', 'Hard words')) });
  // dinleme / okuma eksikleri
  const ar = a => (parts.areas || []).find(x => x.a === a);
  const recent = a => Object.keys(A.S.log).filter(d => d >= addDays(today(), -6)).reduce((n, d) => n + (((A.S.log[d].sec || {})[a] || [0, 0])[1]), 0);
  const active = Object.keys(A.S.items).length >= 20;
  const nextLs = L === 'N5' ? (() => { const d = Object.values(N5.listening).find(x => !A.listenDone(x.id)); return d && { t: d.title, href: '#listening-' + d.id.toLowerCase() }; })() : (() => { const d = JD.lv[L].listen.find(x => !(lv.ls || {})[x.id]); return d && { t: d.title, href: `#lv-${lo(L)}-listening-${d.id}` }; })();
  const nextRd = L === 'N5' ? (() => { const r = Object.values(N5.reading).find(x => !A.readingDone(x.id)); return r && { t: r.title, href: '#reading-' + r.id.toLowerCase() }; })() : (() => { const r = JD.lv[L].read.find(x => !(lv.rd || {})[x.id]); return r && { t: r.title, href: `#lv-${lo(L)}-reading-${r.id}` }; })();
  const ls = ar('ls'), rd = ar('rd');
  if (nextLs && main.cat !== 'lis' && A.canSpeak()) {
    if (ls && ls.n >= 5 && ls.pct < 60) add({ id: 'ls', cat: 'ls', ic: '聴', score: 68, t: T(`Dinleme başarın ${P_(ls.pct)}`, `Listening accuracy ${ls.pct}%`), d: T(`Kısa bir dinleme: ${nextLs.t}`, `A short listen: ${nextLs.t}`), href: nextLs.href });
    else if (active && !recent('ls')) add({ id: 'ls', cat: 'ls', ic: '聴', score: 50, t: T('Bu hafta hiç dinleme yapmadın', 'No listening this week'), d: nextLs.t, href: nextLs.href });
  }
  if (nextRd && main.cat !== 'read') {
    if (rd && rd.n >= 5 && rd.pct < 60) add({ id: 'rd', cat: 'rd', ic: '読', score: 64, t: T(`Okuma başarın ${P_(rd.pct)}`, `Reading accuracy ${rd.pct}%`), d: T(`Kısa bir metin: ${nextRd.t}`, `A short text: ${nextRd.t}`), href: nextRd.href });
    else if (active && !recent('rd')) add({ id: 'rd', cat: 'rd', ic: '読', score: 45, t: T('Bu hafta hiç okuma yapmadın', 'No reading this week'), d: nextRd.t, href: nextRd.href });
  }
  // yolculukta sıradaki adım (programın ana konusuyla aynı değilse)
  try {
    const ps = A.pathStatus && A.pathStatus(L);
    const core = String(ps && ps.cur ? ps.cur.title : '').replace(/^(Ders|Lesson)( [\d.]+)?:\s*/, '');
    if (ps && ps.cur && !(ps.cur.href && taken.has(ps.cur.href)) && String(main.title || '').indexOf(core) < 0)
      add({ id: 'path', cat: 'path', ic: '道', score: jSoon() ? 95 : (main.done ? 85 : 40), t: T('Yolculukta sıradaki adım', 'Next on your journey'), d: ps.cur.title, href: '#journey', pstart: ps.cur.id });
  } catch (e) { }
  const seenCat = new Set();
  return out.sort((a, b) => b.score - a.score).filter(o => !seenCat.has(o.cat) && seenCat.add(o.cat)).slice(0, c.fresh ? 1 : 3);
}

/* ---------- görünüm ---------- */
function focusHtml(m, c, rw) {
  const mood = rw && rw.rankUp ? 'cheer' : m.mood || (m.greet ? 'happy' : null) || (c.dayStart && !rw ? 'happy' : null);
  const kick = rw ? `<span class="hf-reward" aria-live="polite">✓${rw.ryo > 0 ? ` 🪙 +${rw.ryo} ryo` : ''}</span> ${rw.rankUp ? T(`Yeni unvan: ${rw.rankUp.ic} ${rw.rankUp.name}!`, `New title: ${rw.rankUp.ic} ${rw.rankUp.name}!`) : m.done ? '' : T('Harika! Sıradaki:', 'Nice! Next up:')}`
    : c.dayStart && !m.done ? `${hello()} ${m.greet ? esc(m.kick) : T('Bugünün ilk adımı', "Today's first step")}` : '';
  let act = '';
  if (!m.done) {
    const lab = esc(m.btn || T('Başla', 'Start'));
    act = m.href ? `<a class="btn pri big" href="${esc(m.href)}" data-hubgo="${esc(m.id)}">${lab} →</a>` : `<button type="button" class="btn pri big" data-hubgo="${esc(m.id)}">${lab} →</button>`;
  } else {
    const P = c.P;
    act = P && P.dayDone && P.next ? `<button type="button" class="btn big" data-hubadv>${T('Yarının konusuna şimdi geç', "Start tomorrow's topic now")}</button>` : '';
  }
  const prog = m.progress ? `<div class="hf-prog"><div class="bar"><i style="width:${pc(m.progress.n, m.progress.of)}%"></i></div><span>${m.progress.n}/${m.progress.of} ${esc(m.progress.lab)}</span></div>` : '';
  return `<section class="hub-focus ${m.done ? 'is-done' : ''} ${rw ? 'is-reward' : ''}" aria-labelledby="hf-t">
    ${mood && A.mascot ? `<div class="hf-mascot" aria-hidden="true">${A.konArt ? A.konArt(mood, 92) : A.mascot(mood, 84)}</div>` : ''}
    <div class="hf-body"><span class="hf-kick">${kick || esc(m.kick || '')}</span>
    <h2 class="hf-title" id="hf-t">${esc(m.title)}</h2>
    ${m.why ? `<p class="hf-why">${esc(m.why)}</p>` : ''}${prog}
    <div class="hf-acts">${act}${!m.done && m.min ? `<span class="hf-min">⏱ ~${dk(m.min)}${m.meta ? ' · ' + esc(m.meta) : ''}</span>` : ''}${m.done && c.P && c.P.next ? `<span class="hf-min">${T('Yarın', 'Tomorrow')}: ${esc(c.P.next.title)}</span>` : ''}</div></div></section>`;
}
// Bugün'ün üst sahnesi: Kon tepede parşömen okuyor (açık temada gün doğumu, koyuda fenerli gece; görsel CSS'te temaya göre seçilir)
function sceneHtml(c) {
  const st = A.streak ? A.streak() : 0, fresh = c.fresh;
  const kick = fresh ? '<span lang="ja">ようこそ</span> · yōkoso' : '<span lang="ja">おかえり</span> · okaeri';
  const title = fresh ? T('Hoş geldin, çırak!', 'Welcome, apprentice!') : T('Tekrar hoş geldin, çırak!', 'Welcome back, apprentice!');
  const sub = st > 0 ? T(`🔥 ${st} günlük seri. Bugün de bir adım at.`, `🔥 ${st}-day streak. Take one more step today.`) : T('Kon bugünün parşömenini hazırladı.', "Kon has today's scroll ready.");
  return `<section class="hub-scene" aria-label="${T('Karşılama', 'Welcome')}"><div class="hs-txt"><span class="hs-kick">${kick}</span><b class="hs-title">${title}</b><span class="hs-sub">${sub}</span></div></section>`;
}
function progHtml(c, rw) {
  const { prog } = c, from = rw ? Math.min(rw.fromPct, prog.pct) : prog.pct, st = A.streak();
  return `<section class="hub-prog" aria-label="${T('Bugünkü ilerleme', "Today's progress")}">
    <div class="hp-top"><b>${T('Bugünkü hedef', "Today's goal")}</b><span class="hp-pct" data-to="${prog.pct}">${P_(prog.pct)}</span></div>
    <div class="bar hp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${prog.pct}" aria-label="${T('Günlük ilerleme', 'Daily progress')}"><i style="width:${from}%" data-to="${prog.pct}"></i></div>
    <div class="hp-stats">
      <div><b>${prog.done}<small>/${prog.total}</small></b><span>${T('görev tamam', 'tasks done')}</span></div>
      <div><b>${prog.left ? '~' + prog.left : '0'}<small> ${T('dk', 'min')}</small></b><span>${T('kalan süre', 'time left')}</span></div>
      <div><b>${c.studied}<small>/${c.goal}</small></b><span>${T('dk çalışıldı', 'min studied')}</span></div>
    </div>
    <div class="hp-foot">${st ? `<a href="#profile" class="hp-streak" title="${T('Seri ve unvan profilinde', 'Streak and title are on your profile')}">🔥 ${T(`${st} günlük seri`, `${st}-day streak`)}</a>` : `<span class="muted">${T('Bugün çalışınca serin başlar', 'Study today to start a streak')}</span>`}
      ${c.lvPct != null ? `<button type="button" class="hp-lv" data-act="lvpick" title="${T('Seviye değiştir', 'Change level')}">JLPT ${c.L} · ${P_(c.lvPct)}</button>` : ''}</div></section>`;
}
function planHtml(c, m, rw) {
  const P = c.P; if (!P) return '';
  const nowK = m.id && m.id.startsWith('b:') ? m.id.slice(2) : m.id === 'rev' ? 'rev' : m.id === 'weak' ? 'weak' : null;
  const head = P.w <= P.W ? T(`${P.w}. hafta · ${P.day}`, `Week ${P.w} · ${P.day}`) : 'Final';
  let n = 0;
  return `<section class="hub-plan" aria-labelledby="hp-h"><div class="hp-h"><h3 id="hp-h">${T('Günün programı', "Today's plan")}</h3><span class="muted sm">${esc(head)} · <a href="${P.L === 'N5' ? '#program' : `#lv-${lo(P.L)}-program`}">${T('tüm program', 'full plan')}</a></span></div>
   <ol class="hplan">${P.bs.map(b => { const now = b.k === nowK && !b.done, just = rw && b.done && !rw.done.includes(b.k); if (!b.done && !b.skip) n++;
      const cls = [b.done ? 'done' : '', b.skip ? 'skip' : '', now ? 'now' : '', just ? 'just' : ''].join(' ');
      const btn = b.skip ? `<span class="muted sm">${T('bugün gerek yok', 'not needed today')}</span>` : b.href ? `<a class="btn sm ${b.done ? 'ghost' : ''}" href="${esc(b.href)}" data-hblkh="${esc(b.k)}">${b.done ? T('Aç', 'Open') : T('Başla', 'Start')}</a>` : `<button type="button" class="btn sm ${b.done ? 'ghost' : ''}" data-hblk="${esc(b.k)}">${b.done ? T('Tekrar', 'Again') : T('Başla', 'Start')}</button>`;
      return `<li class="${cls}"><span class="ck" aria-hidden="true">${b.done ? '✓' : b.skip ? '–' : n}</span><div class="hp-t"><b>${esc(b.t)}${now ? ` <span class="tag-now">${T('şimdi', 'now')}</span>` : ''}</b>${b.d ? `<span class="${b.jp ? 'jp-mix' : ''}" ${b.jp ? 'lang="ja"' : ''}>${esc(b.d)}</span>` : ''}</div><div class="hp-a"><span class="min">${b.done ? `<span class="sr">${T('tamamlandı', 'done')}</span>` : b.skip ? '' : dk(b.min)}</span>${now ? '' : btn}</div></li>`; }).join('')}</ol>
   ${P.dayDone && P.next && !m.done ? `<p class="muted sm hp-next">✓ ${T('Bugünün programı tamamlandı. Yarın', "Today's plan is complete. Tomorrow")}: <b>${esc(P.next.title)}</b></p>` : ''}</section>`;
}
function suggHtml(list) {
  if (!list.length) return '';
  return `<section class="hub-sugg" aria-labelledby="hs-h"><h3 id="hs-h">${T('Senin için öneriler', 'Suggested for you')}</h3><div class="hs-list">${list.map(s => {
    const inner = `<span class="hs-ic" lang="ja" aria-hidden="true">${s.ic}</span><span class="hs-t"><b>${esc(s.t)}</b><small class="${s.jp ? 'jp-mix' : ''}">${esc(s.d)}</small></span><span class="hs-go" aria-hidden="true">›</span>`;
    return s.href ? `<a class="hs-item" href="${esc(s.href)}" data-hubs="${esc(s.id)}" ${s.pstart ? `data-pstart="${esc(s.pstart)}" data-pl="${esc(s.L || '')}"` : ''}>${inner}</a>` : `<button type="button" class="hs-item" data-hubs="${esc(s.id)}">${inner}</button>`;
  }).join('')}</div></section>`;
}
function statHtml(c) {
  const x = c.parts, L = c.L;
  let tiles = '';
  try {
    if (L === 'N5') {
      const voc = A.learned(N5.vocabIds), kan = A.learned(N5.kanjiIds);
      tiles = `<div class="tiles"><a class="tile" href="#lessons"><b>${N5.lessonOrder.filter(A.lessonPassed).length}<small>/${N5.lessonOrder.length}</small></b><span>${T('tamamlanan ders', 'lessons done')}</span></a><a class="tile" href="#vocab"><b>${voc}<small>/${N5.vocabIds.length}</small></b><span>${T('öğrenilen kelime', 'words learned')}</span></a><a class="tile" href="#kanji"><b>${kan}<small>/${N5.kanjiIds.length}</small></b><span>${T('öğrenilen kanji', 'kanji learned')}</span></a><a class="tile" href="#progress"><b>${c.due.length}</b><span>${T('tekrar bekleyen', 'reviews due')}</span></a></div>`;
    } else {
      const p = A.levelProgress(L);
      tiles = `<div class="tiles"><a class="tile" href="#lv-${lo(L)}"><b>${p.lesDone}<small>/${p.lesN}</small></b><span>${T('tamamlanan ders', 'lessons done')}</span></a><a class="tile" href="#lv-${lo(L)}-vocab"><b>${p.wl}<small>/${p.words}</small></b><span>${T('öğrenilen kelime', 'words learned')}</span></a><a class="tile" href="#lv-${lo(L)}-kanji"><b>${p.kl}<small>/${p.kanji}</small></b><span>${T('öğrenilen kanji', 'kanji learned')}</span></a><a class="tile" href="#lv-${lo(L)}-listening"><b>${p.ls}<small>/${p.lsN}</small></b><span>${T('dinleme', 'listening')}</span></a></div>`;
    }
  } catch (e) { tiles = ''; }
  return `<details class="hub-stat"><summary>${T('Ayrıntılı durum', 'Detailed status')} <span class="muted sm">${T('alan başarıları, son 7 gün', 'accuracy by area, last 7 days')}</span></summary>${tiles}${x.table}${x.tip}${x.week}</details>`;
}

function build(L) {
  const P = L === 'N5' ? planN5() : planLv(L);
  const lg = A.dayLog(), goal = A.S.settings.minutes || 30, studied = Math.round((lg.s || 0) / 60), due = dueOf(L);
  const kana = kanaInfo();
  const fresh = L === 'N5' && !Object.keys(A.S.items).length && !N5.lessonOrder.some(A.lessonPassed);
  const parts = A.statusParts ? A.statusParts(L) : { table: '', tip: '', week: '', areas: [] };
  const bs = P ? P.bs : [], countable = bs.filter(b => !b.skip);
  const totalMin = countable.reduce((a, b) => a + b.min, 0), doneMin = countable.filter(b => b.done).reduce((a, b) => a + b.min, 0);
  const prog = { done: countable.filter(b => b.done).length, total: countable.length, left: totalMin - doneMin, pct: pc(doneMin, totalMin) };
  if (!countable.length) prog.pct = pc(Math.min(studied, goal), goal);
  const c = { L, P, lg, goal, studied, due, kana, fresh, parts, prog, lvPct: levelPct(L), dayStart: !lg.r && studied < 1 };
  return c;
}
function render(L) {
  ACT = {};
  const c = build(L), rw = readSnap(L);
  const m = decide(c) || { id: 'path', cat: 'none', kick: T('Serbest çalışma', 'Free study'), title: T('Yolculuğuna devam et', 'Continue your journey'), href: '#journey', btn: T('Yolculuğu aç', 'Open journey') };
  const sg = suggest(c, m).map(s => Object.assign(s, { L }));
  CUR = { L, P: c.P, prog: c.prog, m, sg };
  // eylemleri kaydet
  if (m.blk) ACT[m.id] = () => runBlock(c.P, m.blk); else if (m.fn) ACT[m.id] = m.fn;
  sg.forEach(s => { if (s.fn) ACT['s:' + s.id] = s.fn; });
  const P = c.P, migr = A.S.migratedFrom === 1 && !A.S.migNote ? `<div class="notice">✓ ${T('Önceki sürümdeki ilerlemen (kana kutuları, kelimeler, sınavlar, günlük kayıtlar) bu sürüme aktarıldı.', 'Your progress from the previous version was carried over.')} <button class="btn sm" id="mig-ok">${T('Tamam', 'OK')}</button></div>` : '';
  const guest = !(A.account && A.account.user);
  return `<div class="hub" id="hub">
    ${sceneHtml(c)}
    <div class="hub-main">${focusHtml(m, c, rw)}${planHtml(c, m, rw)}</div>
    <div class="hub-side">${progHtml(c, rw)}${suggHtml(sg)}${statHtml(c)}</div>
    ${migr || (guest && A.backupNote ? A.backupNote() : '') ? `<div class="hub-notes">${migr}${guest && A.backupNote ? A.backupNote() : ''}</div>` : ''}
  </div>`;
}
function bind(L) {
  const root = $('#hub'); if (!root || !CUR) return;
  const P = CUR.P;
  // Bugün'den ayrılmadan önce XP'yi not et (dönüşte kazanım gösterilir)
  root.addEventListener('click', e => { if (e.target.closest('a[href], button[data-hubgo], button[data-hblk], button[data-hubs]')) snap(); }, true);
  const go = root.querySelector('[data-hubgo]');
  if (go) go.addEventListener('click', e => {
    const m = CUR.m;
    if (m.retake && P) { if (P.L === 'N5') A.markBlock(P.i, 'retake'); else A.lvMarkBlock(P.L, P.i, 'retake'); }
    if (ACT[m.id]) { e.preventDefault(); ACT[m.id](); }
  });
  $$('#hub [data-hblk]').forEach(b => b.onclick = () => runBlock(P, b.dataset.hblk));
  $$('#hub [data-hblkh="retake"]').forEach(a => a.addEventListener('click', () => { if (P.L === 'N5') A.markBlock(P.i, 'retake'); else A.lvMarkBlock(P.L, P.i, 'retake'); }));
  $$('#hub button[data-hubs]').forEach(b => b.onclick = () => { const f = ACT['s:' + b.dataset.hubs]; if (f) f(); });
  const adv = root.querySelector('[data-hubadv]'); if (adv) adv.onclick = () => { if (P.L === 'N5') A.advanceDay(); else A.lvAdvanceDay(P.L); A.route(); };
  const mo = $('#mig-ok'); if (mo) mo.onclick = () => { A.S.migNote = 1; A.save(); A.route(); };
  // ilerleme çubuğu: eski değerden yenisine (hareket azaltma açıksa anında)
  const bar = root.querySelector('.hp-bar i');
  if (bar && bar.style.width !== bar.dataset.to + '%') requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = bar.dataset.to + '%'; }));
  if (root.querySelector('.is-reward') && A.sfx) A.sfx('done');
}

/* ---------- bağlama: N5 (V.bugun) ve N4–N1 (A.lvViews.today) ---------- */
V.bugun.html = function () { try { return render('N5'); } catch (e) { console.error(e); return `<p>${T('Bugün sayfası yüklenemedi.', 'Could not load Today.')}</p><button class="btn" data-act="reload">${T('Yenile', 'Reload')}</button>`; } };
V.bugun.bind = function () { try { bind('N5'); } catch (e) { console.error(e); } };
if (A.lvViews) {
  A.lvViews.today = L => { try { return render(L); } catch (e) { console.error(e); return `<p>${T('Bugün sayfası yüklenemedi.', 'Could not load Today.')}</p><button class="btn" data-act="reload">${T('Yenile', 'Reload')}</button>`; } };
  A.lvViews.todayBind = L => { try { bind(L); } catch (e) { console.error(e); } };
}
// dar masaüstünde menü yalnız simgelerle görünür: adlar ipucu olarak kalsın
const tip = () => $$('#nav a, #navmore').forEach(a => {
  if (a.dataset.h && !a.querySelector('.nl')) { const t0 = a.textContent.trim(); a.innerHTML = `<span class="ni" aria-hidden="true"></span><span class="nl">${esc(t0)}</span>`; } // sonradan eklenen bağlantılar (ör. Rehber) da simgeli olsun
  const t = (a.querySelector('.nl') || a).textContent.trim(); if (t && a.title !== t) a.title = t;
});
const r0 = A.route; A.route = function () { const o = r0.apply(this, arguments); try { tip(); } catch (e) { } return o; };
A.hubDecide = L => { const c = build(L || (A.activeLevel ? A.activeLevel() : 'N5')); const m = decide(c); return { main: m, suggestions: suggest(c, m || {}), progress: c.prog }; }; // test ve hata ayıklama için
})();
