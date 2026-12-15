/* Ronin Gakuen — seviye yeterliliği (N5–N1) ve Unvan.

   Seviye yeterliliği: bir seviyeyi "tamamlamış" saymak için tek bir ölçü (XP, tek sınav, yalnız kelime) yetmez.
   Her seviye için aynı mantıkla ayrı alanlar ölçülür: (N5'te kana), dil bilgisi dersleri, kelime, kanji, okuma, dinleme
   ve deneme sınavı. Değerler yalnız kaydedilmiş gerçek çalışmadan hesaplanır (uydurma yüzde yok); her alanın nasıl
   ölçüldüğü ekranda yazar. İki yol var:
     1) Çalışma yolu: bütün alanlar eşiği geçer.
     2) Sınav yolu (seviyeyi zaten bilenler için): o seviyenin deneme sınavında İLK İKİ denemeden birinde %80+ ve her alanda %60+.
        İlk iki deneme şartı, soruları ezberleyip tekrar tekrar girerek geçmeyi önler.
   Kazanılan yeterlilik S.lvp[L] = tarih olarak bir kez kaydedilir, sonradan geri alınmaz (geçmiş korunur).
   Bu, uygulama içi bir değerlendirmedir; resmî JLPT sonucu ya da sertifikası değildir.

   Unvan: öğrenme yolculuğundaki kimlik. XP ile değil; seviye yeterliliği + gerçek çalışma günleriyle kazanılır.
   Çalışma günü: en az 10 soru cevaplanan gün (uygulamayı açık tutmak sayılmaz).
   Lig (sıralama): kullanıcının yeterliliğini kazanmadığı ilk seviye (seçili seviye değil). */
(function () {
'use strict';
const A = window.APP, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const lo = L => L.toLowerCase();
const S = () => A.S;
const lvS = L => (S().lv && S().lv[L]) || {};
const learnedPrefix = re => Object.keys(S().items || {}).filter(id => re.test(id) && A.isLearned(id)).length;

/* ---------- ölçümler ---------- */
// Deneme sınavı kaydından alan yüzdeleri (yalnız en az 3 sorulu alanlar)
const areaPcts = m => Object.values((m && m.areas) || {}).filter(a => a && a.n >= 3).map(a => a.ok / a.n * 100);
const mockPct = m => m.pct != null ? m.pct : 0;
function examRoute(L) {
  const ms = (lvS(L).mock || []).slice(0, 2); // ilk iki deneme
  return ms.some(m => !m.noAudio && mockPct(m) >= 80 && areaPcts(m).every(p => p >= 60) && areaPcts(m).length >= 2);
}
function levelData(L) {
  const s = lvS(L), JD = window.JD || {}, rx = S().rx || {};
  const rxIds = ((JD.readX || {})[L] || []).map(x => x.id), rxDone = rxIds.filter(id => rx[id] && rx[id].p >= 80).length;
  if (L === 'N5') {
    const N5 = A.N5, les = s.les || {}, wk = s.wk || {};
    const kana = Object.keys(A.ITEM).filter(id => A.ITEM[id].kind === 'kana' && !['dak', 'yoon'].includes(A.ITEM[id].set));
    const mocks = s.mock || [];
    return {
      kana: { have: kana.filter(id => A.box(id) >= 2).length, total: kana.length },
      gram: { have: N5.lessonOrder.filter(id => les[id] && les[id].pass).length, total: N5.lessonOrder.length },
      week: { have: Object.keys(wk).filter(w => wk[w] && wk[w].pass).length, total: 12 },
      vocab: { have: N5.vocabIds.filter(id => A.isLearned(id)).length, total: N5.vocabIds.length },
      kanji: { have: N5.kanjiIds.filter(id => A.isLearned(id)).length, total: N5.kanjiIds.length },
      read: { have: Object.keys(s.rd || {}).filter(id => s.rd[id] && s.rd[id].done).length + rxDone, total: Object.keys(N5.reading).length + rxIds.length },
      listen: { have: Object.keys(s.ls || {}).filter(id => s.ls[id] && s.ls[id].pass).length, total: Object.keys(N5.listening).length },
      exam: { have: mocks.some(m => m.appPass) ? 1 : 0, total: 1, tries: mocks.length }
    };
  }
  const ix = (JD.lvIndex || {})[L] || {}, n = lo(L)[1];
  const kanjiChars = [...String(ix.kanji || '')];
  const p80 = o => Object.values(o || {}).filter(x => x && x.p >= 80).length;
  const mocks = s.mock || [];
  return {
    gram: { have: p80(s.les), total: ix.les || 0 },
    vocab: { have: learnedPrefix(new RegExp(`^n${n}v\\d+$`)), total: ix.words || 0 },
    kanji: { have: kanjiChars.filter(k => A.isLearned('kj:' + k)).length, total: kanjiChars.length },
    read: { have: p80(s.rd) + rxDone, total: (ix.read || 0) + rxIds.length },
    listen: { have: p80(s.ls), total: ix.listen || 0 },
    exam: { have: mocks.some(m => mockPct(m) >= 60 && areaPcts(m).every(p => p >= 50)) ? 1 : 0, total: 1, tries: mocks.length }
  };
}
// Eşikler: her seviyede aynı mantık; okuma/dinleme sayıları içerik miktarına göre
const need = (L, k, total) => {
  if (k === 'kana') return Math.ceil(total * 0.9);
  if (k === 'gram') return Math.ceil(total * 0.8);
  if (k === 'week') return 9;
  if (k === 'vocab') return Math.ceil(total * (L === 'N5' ? 0.6 : 0.5));
  if (k === 'kanji') return Math.ceil(total * 0.6);
  if (k === 'read') return Math.min(10, Math.ceil(total * 0.35));
  if (k === 'listen') return Math.ceil(total * 0.75);
  return 1;
};
const AREA = {
  kana: () => [T('Kana', 'Kana'), T('Temel hiragana ve katakana harflerinin en az 2 kez farklı günlerde doğru hatırlanması', 'Basic hiragana and katakana recalled correctly on different days (box 2+)')],
  gram: L => [T('Dil bilgisi', 'Grammar'), L === 'N5' ? T('Geçilen dersler (ders sonu değerlendirmesi)', 'Lessons passed (end-of-lesson check)') : T('%80 ve üstüyle bitirilen dersler', 'Lessons finished with 80%+')],
  week: () => [T('Haftalık sınavlar', 'Weekly tests'), T('Geçilen haftalık sınavlar (dil bilgisi, kelime, okuma, dinleme karışık)', 'Weekly tests passed (mixed skills)')],
  vocab: () => [T('Kelime', 'Vocabulary'), T('Kalıcılaşan kelimeler (ustalık %100: farklı günlerde pekiştirilmiş)', 'Words mastered (reinforced on different days)')],
  kanji: () => [T('Kanji', 'Kanji'), T('Kalıcılaşan kanjiler (ustalık %100)', 'Kanji mastered (100%)')],
  read: () => [T('Okuma', 'Reading'), T('Soruları %80+ ile bitirilen okuma metinleri (ek okumalar dahil)', 'Readings finished with 80%+ (incl. extra readings)')],
  listen: () => [T('Dinleme', 'Listening'), T('%80+ ile geçilen dinleme diyalogları', 'Listening dialogues passed with 80%+')],
  exam: L => [T('Deneme sınavı', 'Practice exam'), L === 'N5' ? T('Uygulama ölçütüyle geçilen N5 denemesi', 'N5 mock passed by the app standard') : T('%60+ ve her alanda %50+ alınan deneme', 'Mock with 60%+ overall and 50%+ in every area')]
};
const HREF = (L, k) => L === 'N5'
  ? { kana: '#kana', gram: '#lessons', week: '#lessons', vocab: '#vocab', kanji: '#kanji', read: '#reading', listen: '#listening', exam: '#mock-exam' }[k]
  : { gram: `#lv-${lo(L)}-lesson`, vocab: `#lv-${lo(L)}-vocab`, kanji: `#lv-${lo(L)}-kanji`, read: `#lv-${lo(L)}-reading`, listen: `#lv-${lo(L)}-listening`, exam: `#lv-${lo(L)}-exam` }[k];

A.readiness = function (L) {
  const d = levelData(L);
  const areas = Object.entries(d).map(([k, v]) => {
    const nd = v.total ? need(L, k, v.total) : 0, [label, how] = AREA[k](L);
    return { k, label, how, have: v.have, total: v.total, need: nd, ok: v.total > 0 && v.have >= nd, ratio: nd ? Math.min(1, v.have / nd) : 0, href: HREF(L, k) };
  });
  const study = areas.every(a => a.ok), exam = examRoute(L);
  const weak = areas.filter(a => !a.ok).sort((a, b) => a.ratio - b.ratio);
  return { L, areas, weak, ready: study || exam, route: study ? 'study' : exam ? 'exam' : null, passed: (S().lvp || {})[L] || null, pct: Math.round(areas.reduce((x, a) => x + a.ratio, 0) / areas.length * 100) };
};
A.levelPassed = L => !!(S().lvp || {})[L];
// Lig seviyesi: yeterliliği kazanılmamış ilk seviye (seviye seçicisi lige etki etmez)
A.leagueLevel = () => LEVELS.find(L => !A.levelPassed(L)) || 'N1';

// Yeni kazanılan yeterlilikleri kaydet (bir kez; geri alınmaz) ve kutla
A.checkLevelPass = function () {
  if (!S() || A.sess) return [];
  const lvp = S().lvp || (S().lvp = {}), fresh = [];
  for (const L of LEVELS) {
    if (lvp[L]) continue;
    let r; try { r = A.readiness(L); } catch (e) { continue; }
    if (r.ready) { lvp[L] = { d: A.today(), by: r.route }; fresh.push(L); }
  }
  if (fresh.length) {
    A.save();
    if (A.celebrate) A.celebrate('badge', fresh.map(L => ({ icon: '🎓', tier: '', name: T(`${L} yeterliliği`, `${L} proficiency`), desc: T('Uygulama içi seviye değerlendirmesi (resmî JLPT sonucu değildir)', 'In-app level assessment (not an official JLPT result)') })));
  }
  return fresh;
};

/* ---------- Unvan ---------- */
const studyDays = () => Object.values(S().log || {}).filter(l => l && (l.r || 0) >= 10).length;
const kanaDone = () => { const k = levelData('N5').kana; return k.have >= need('N5', 'kana', k.total); };
const UNVAN = [
  { jp: '見習い', tr: 'Çırak', en: 'Apprentice', ic: '🌱', req: [] },
  { jp: '足軽', tr: 'Piyade', en: 'Foot soldier', ic: '🪵', req: [['kana'], ['days', 5]] },
  { jp: '侍', tr: 'Samuray', en: 'Samurai', ic: '⚔️', req: [['lv', 'N5'], ['days', 15]] },
  { jp: '浪人', tr: 'Ronin', en: 'Ronin', ic: '🗡️', req: [['lv', 'N4'], ['days', 40]] },
  { jp: '師範', tr: 'Usta öğretici', en: 'Master instructor', ic: '🥋', req: [['lv', 'N3'], ['days', 80]] },
  { jp: '剣聖', tr: 'Kılıç ermişi', en: 'Sword saint', ic: '🌸', req: [['lv', 'N2'], ['days', 140]] },
  { jp: '将軍', tr: 'Şogun', en: 'Shogun', ic: '🏯', req: [['lv', 'N1'], ['days', 220]] }
];
A.UNVAN = UNVAN;
function reqState(r, days) {
  if (r[0] === 'kana') return { done: kanaDone(), label: T('Temel hiragana ve katakanayı öğren', 'Learn basic hiragana and katakana') };
  if (r[0] === 'days') return { done: days >= r[1], label: T(`${r[1]} çalışma günü (${Math.min(days, r[1])}/${r[1]})`, `${r[1]} study days (${Math.min(days, r[1])}/${r[1]})`) };
  if (r[0] === 'lv') return { done: A.levelPassed(r[1]), label: T(`${r[1]} seviye yeterliliği`, `${r[1]} level proficiency`), href: '#readiness' };
  return { done: false, label: '' };
}
A.unvan = function () {
  const days = studyDays(); let idx = 0;
  for (let i = 1; i < UNVAN.length; i++) { if (UNVAN[i].req.every(r => reqState(r, days).done)) idx = i; else break; }
  const u = UNVAN[idx], n = UNVAN[idx + 1];
  return { ...u, name: T(u.tr, u.en), idx, all: UNVAN, days,
    next: n ? { ...n, name: T(n.tr, n.en), reqs: n.req.map(r => reqState(r, days)) } : null };
};
// Eski arayüz kodu A.rank'i çağırıyor: artık Unvan döner (XP'ye bakmaz)
A.rank = () => A.unvan();
A.unvanPill = (u = A.unvan()) => `<span class="pill">${u.ic} <span class="jp" lang="ja">${u.jp}</span> ${esc(u.name)}</span>`;

/* ---------- ekran: seviye yeterliliği ---------- */
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
function levelCard(L, open) {
  const r = A.readiness(L), passed = r.passed;
  const head = passed ? `<span class="pill green">✓ ${T('Yeterlilik kazanıldı', 'Proficiency earned')}</span> <span class="muted sm">${esc(passed.d || '')}${passed.by === 'exam' ? ' · ' + T('sınavla', 'by exam') : ''}</span>`
    : r.ready ? `<span class="pill green">${T('Hazır', 'Ready')}</span>` : `<span class="muted sm">%${r.pct}</span>`;
  const rows = r.areas.map(a => `<li class="${a.ok ? 'ok' : ''}"><a href="${a.href}"><span class="rd-l">${a.ok ? '✓' : '○'} ${esc(a.label)}</span><span class="rd-n">${a.have}/${a.need}${a.k === 'exam' ? '' : ` <small class="muted">(${T('toplam', 'of')} ${a.total})</small>`}</span></a>${bar(a.ratio * 100)}<small class="muted">${esc(a.how)}</small></li>`).join('');
  const weak = !passed && r.weak.length ? `<p class="sm"><b>${T('Neden henüz hazır değilsin', 'Why you are not ready yet')}:</b> ${r.weak.slice(0, 3).map(a => `<a href="${a.href}">${esc(a.label)}</a> (${a.have}/${a.need})`).join(', ')}. ${T('En zayıf alandan başlamanı öneririz.', 'Start with the weakest area.')}</p>` : '';
  const ex = !passed && !r.ready ? `<p class="sm muted">${T(`Bu seviyeyi zaten biliyorsan: ${L} deneme sınavının ilk iki denemesinden birinde %80+ ve her alanda %60+ alırsan yeterlilik sınavla da kazanılır.`, `Already know this level? Score 80%+ overall and 60%+ in every area in one of your first two ${L} mock exams.`)} <a href="${HREF(L, 'exam')}">${T('Deneme sınavı', 'Mock exam')}</a></p>` : '';
  return `<details class="card rdcard" ${open ? 'open' : ''}><summary><b>${L}</b> ${head}</summary><ul class="rdlist">${rows}</ul>${weak}${ex}</details>`;
}
function readinessHtml() {
  const cur = A.leagueLevel();
  return `<h2>${T('Seviye yeterliliği', 'Level proficiency')}</h2>
   <p class="muted">${T('Bir seviyeyi tamamlamış sayılmak için kelime, kanji, dil bilgisi, okuma, dinleme ve deneme sınavında yeterlilik gerekir. Puan ya da yalnız tek bir sınav yetmez. Değerler yalnız kaydedilmiş çalışmandan hesaplanır.', 'To complete a level you need proficiency in vocabulary, kanji, grammar, reading, listening and a mock exam. Points or a single test are not enough. Values come only from your recorded study.')}</p>
   <p class="notice sm">${T('Bu uygulama içi bir değerlendirmedir; resmî JLPT sonucu ya da sertifikası değildir. Resmî sınav için jlpt.jp.', 'This is an in-app assessment, not an official JLPT result or certificate. For the official test see jlpt.jp.')}</p>
   ${LEVELS.map(L => levelCard(L, L === cur)).join('')}`;
}
const r0 = A.route;
A.route = function () {
  const h = A.rt((location.hash || '').slice(1));
  if (h !== 'readiness') return r0.apply(this, arguments);
  if (A.sess) return;
  A.stopSpeak && A.stopSpeak();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'ilerleme'));
  A.checkLevelPass();
  $('#view').innerHTML = readinessHtml(); window.scrollTo(0, 0);
};
A.readinessCard = L => levelCard(L, true);
// Oturum bittiğinde ve sayfa değişiminde yeni yeterlilikleri denetle
window.addEventListener('hashchange', () => setTimeout(() => { try { A.checkLevelPass(); } catch (e) { } }, 300));
})();
