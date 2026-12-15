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
// Rütbeler (15 Ara, 4. sürüm, kullanıcı isteği: oyun tarzı rütbe). 6 kademe × 3 derece (I, II, III) = 18 rütbe.
// Kademe adları ve amblem ikonları/renkleri ChatGPT'nin önerisinden (katana ve kabuto ikonları elle sadeleştirildi).
// Kademe 1 başlangıç ve kana; kademe 2-6 sırasıyla N5-N1: I = seviye yeterliliğinin %33'ü, II = %66'sı, III = seviye
// yeterliliği. Her derece ayrıca gerçek çalışma günü ister. Puanla (XP) kazanılmaz. Amblem çizimi js/titles.js'te.
const studyDays = () => Object.values(S().log || {}).filter(l => l && (l.r || 0) >= 10).length;
const kanaDone = () => { const k = levelData('N5').kana; return k.have >= need('N5', 'kana', k.total); };
const TIERS = [
  { key: 'minarai', jp: '見習', ro: 'minarai', tr: 'Çırak', en: 'Apprentice', c: ['#A87952', '#60432F'],
    svg: '<path d="M12 21V10M12 14C7 14 5 11 5 7C10 7 12 10 12 14ZM12 11C12 6 15 3 20 3C20 8 17 11 12 11Z"/>',
    m: ['Yolun başındasın: kanayı öğren, çalışmayı alışkanlık yap.', 'The start of the road: learn kana, build the habit.'] },
  { key: 'ashigaru', jp: '足軽', ro: 'ashigaru', tr: 'Ashigaru', en: 'Ashigaru', L: 'N5', c: ['#CD8B45', '#805126'],
    svg: '<path d="M12 2L8 8L12 10L16 8L12 2ZM12 10V22M9 16H15"/>',
    m: ['N5 yolunda ilerleyen piyade.', 'A foot soldier advancing through N5.'] },
  { key: 'samurai', jp: '侍', ro: 'samurai', tr: 'Samuray', en: 'Samurai', L: 'N4', c: ['#C5CED8', '#788795'],
    svg: '<path d="M20 4C15 8 10 12 7.5 15M5 13l6 6M8 16.5 4 20.5"/>',
    m: ['N4 yolunda kılıcını bileyen samuray.', 'A samurai sharpening the blade through N4.'] },
  { key: 'hatamoto', jp: '旗本', ro: 'hatamoto', tr: 'Hatamoto', en: 'Hatamoto', L: 'N3', c: ['#F3C64E', '#A87919'],
    svg: '<path d="M6 22V3M6 4H19L15 9H6M15 9H6"/>',
    m: ['N3 yolunda sancak taşıyan seçkin.', 'An elite bannerman carrying the flag through N3.'] },
  { key: 'daimyo', jp: '大名', ro: 'daimyō', tr: 'Daimyo', en: 'Daimyō', L: 'N2', c: ['#39B58A', '#17664F'],
    svg: '<path d="M3 21H21M5 21V12H19V21M3 12L12 5L21 12M9 12V9H15V12M10 16H14V21"/>',
    m: ['N2 yolunda kendi kalesini kuran bey.', 'A lord building a castle through N2.'] },
  { key: 'shogun', jp: '将軍', ro: 'shōgun', tr: 'Şogun', en: 'Shōgun', L: 'N1', c: ['#A78BFA', '#6046A5'],
    svg: '<path d="M5 15c0-5 3-7.5 7-7.5s7 2.5 7 7.5M3 15h18M8 15v4h8v-4M12 7.5 7 2M12 7.5 17 2"/>',
    m: ['N1 yolunun en yüksek rütbesi.', 'The highest rank on the N1 road.'] }
];
const ROMAN = ['I', 'II', 'III'];
const DAYS = [0, 3, 5, 8, 12, 18, 25, 32, 40, 50, 60, 72, 85, 100, 115, 130, 150, 170];
const UNVAN = [];
TIERS.forEach((t, ti) => ROMAN.forEach((r, d) => {
  const i = ti * 3 + d;
  const req = ti === 0 ? (d === 0 ? [] : d === 1 ? [['days', 3]] : [['kana'], ['days', 5]])
    : [d === 2 ? ['lv', t.L] : ['pct', t.L, d === 0 ? 33 : 66], ['days', DAYS[i]]];
  UNVAN.push({ key: t.key + (d + 1), tier: ti, div: d, jp: t.jp, ro: `${t.ro} ${r}`, tr: `${t.tr} ${r}`, en: `${t.en} ${r}`, req, m: t.m, svg: t.svg,
    ic: `<svg class="tico" width="1.1em" height="1.1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.18em">${t.svg}</svg>` });
}));
A.TITLE_TIERS = TIERS;
A.UNVAN = UNVAN;
function reqState(r, days) {
  if (r[0] === 'kana') { const k = levelData('N5').kana, n = need('N5', 'kana', k.total); return { done: k.have >= n, have: Math.min(k.have, n), need: n, label: T('Temel hiragana ve katakanayı öğren', 'Learn basic hiragana and katakana'), href: '#kana' }; }
  if (r[0] === 'days') return { done: days >= r[1], have: Math.min(days, r[1]), need: r[1], label: T(`${r[1]} çalışma günü`, `${r[1]} study days`) };
  if (r[0] === 'pct') { let pct = 0; const n = r[2]; try { pct = A.levelPassed(r[1]) ? 100 : A.readiness(r[1]).pct; } catch (e) { } return { done: pct >= n, have: Math.min(pct, n), need: n, pct: true, label: T(`${r[1]} yeterliliğinin %${n}${n === 33 ? "'ü" : "'sı"}`, `${n}% of ${r[1]} proficiency`), href: '#readiness' }; }
  if (r[0] === 'lv') { let pct = 0; try { pct = A.levelPassed(r[1]) ? 100 : A.readiness(r[1]).pct; } catch (e) { } return { done: A.levelPassed(r[1]), have: pct, need: 100, pct: true, label: T(`${r[1]} seviye yeterliliği`, `${r[1]} level proficiency`), href: '#readiness' }; }
  return { done: false, have: 0, need: 1, label: '' };
}
// Karar (15 Ara 2026, kullanıcı): eski XP rütbeleri taban olarak KORUNMAZ; herkes yeni kurallarla hesaplanır.
// 4. sürüm (18 rütbe): sıra numaraları değişti, eski kazanım tarihleri ve kutlama işareti sıfırlanır; rütbe yeniden hesaplanır
// ve mevcut rütbe kutlama ekranı açılmadan kaydedilir (öğrenme verisine dokunulmaz).
function titleMigrate() { const s = S(); if (!s || (s.tiV || 0) >= 2) return; s.tiV = 2; s.tiLog = {}; delete s.tiSeen; A.save && A.save(); }
A.unvan = function () {
  titleMigrate();
  const days = studyDays();
  let idx = 0;
  for (let i = 1; i < UNVAN.length; i++) { if (UNVAN[i].req.every(r => reqState(r, days).done)) idx = i; else break; }
  const u = UNVAN[idx], n = UNVAN[idx + 1];
  return { ...u, name: T(u.tr, u.en), meaning: T(...u.m), idx, all: UNVAN, days,
    next: n ? { ...n, name: T(n.tr, n.en), meaning: T(...n.m), reqs: n.req.map(r => reqState(r, days)) } : null };
};
A.unvanReqs = (i, days = studyDays()) => (UNVAN[i] ? UNVAN[i].req.map(r => reqState(r, days)) : []);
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
  const h = decodeURIComponent(A.rt((location.hash || '').slice(1)));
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

/* ---------- N4–N1 ders akışı: ön koşul ve sonuçtan sonra yönlendirme ----------
   Ders sayfası zaten "hedef → kalıp → açıklama → örnekler → dinleme → gölgeleme → hatalar → alıştırma → tekrar" sırasındadır.
   Eksik iki adım burada eklenir (N5 dersleriyle aynı standart):
     1) Ön koşul: bir önceki ders %80 ile bitmemişse dersin başında uyarı ve bağlantı (engellemez).
     6) Gerekirse tekrar öner: alıştırma %80'in altındaysa açıklama/örneklere dönüş ve yanlışların tekrar listesine girdiği bilgisi;
        geçince sıradaki ders. */
(function lvLessonFlow() {
  const views = A.lvViews; if (!views || !views.ders) return;
  const d0 = views.ders, b0 = views.dersBind;
  views.ders = (L, id) => {
    const h = d0(L, id), D = (window.JD.lv || {})[L]; if (!D || !D.les[id]) return h;
    const i = D.lesOrder.indexOf(id), prev = D.lesOrder[i - 1], pr = prev && (lvS(L).les || {})[prev];
    if (!prev || (pr && pr.p >= 80)) return h;
    const note = `<p class="notice sm lpre">${T(`Ön koşul: bu ders "${esc(D.les[prev].title)}" dersinin üzerine kurulur${pr ? ` (en iyi sonucun %${pr.p})` : ''}. Önce onu %80 ile bitirmeni öneririz.`, `Prerequisite: this lesson builds on "${esc(D.les[prev].title)}"${pr ? ` (your best ${pr.p}%)` : ''}. We suggest finishing it with 80% first.`)} <a href="#lv-${lo(L)}-lesson-${prev}">${T('Önceki derse git', 'Go to previous lesson')}</a></p>`;
    return h.replace('<article class="lesson">', note + '<article class="lesson">');
  };
  views.dersBind = (L, id) => {
    b0(L, id);
    const btn = $('#l-quiz'); if (!btn || !btn.onclick) return;
    const orig = btn.onclick, D = window.JD.lv[L], i = D.lesOrder.indexOf(id), next = D.lesOrder[i + 1];
    btn.onclick = function () {
      const ss = A.startSession;
      A.startSession = (qs, o) => {
        A.startSession = ss;
        const od = o.onDone;
        o.onDone = r => {
          const x = od ? od(r) : {}, pass = r.pct >= 80;
          const more = pass
            ? `<div class="row center">${next ? `<a class="btn pri" href="#lv-${lo(L)}-lesson-${next}">${T('Sıradaki ders', 'Next lesson')}: ${esc(D.les[next].title)}</a>` : `<a class="btn pri" href="#readiness">${T(`${L} yeterliliğine bak`, `Check ${L} proficiency`)}</a>`}</div>`
            : `<div class="card"><b>${T('Önerilen tekrar', 'Suggested review')}</b><ol class="sm"><li>${T('Dersin "Açıklama" ve "Örnek cümleler" bölümlerini yeniden oku.', 'Re-read the explanation and examples.')}</li><li>${T('Aşağıdaki yanlışlarına bak; bunlar tekrar kartlarına eklendi.', 'Look at your mistakes below; they were added to your reviews.')}</li><li>${T('Alıştırmayı yeniden çöz (%80 hedef).', 'Retake the practice (80% target).')}</li></ol><a class="btn" href="#lv-${lo(L)}-lesson-${id}">${T('Derse dön', 'Back to lesson')}</a></div>`;
          return { ...x, pass, html: (x && x.html || '') + more };
        };
        return ss(qs, o);
      };
      try { return orig.apply(this, arguments); } finally { A.startSession = ss; }
    };
  };
})();
})();
