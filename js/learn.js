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
// Yeni unvan basamakları (Aralık 2026). Japonca öğrenme yolculuğunu anlatır: yola çıkan yolcu → yazıya başlayan talebe →
// ilk seviyesini bitiren ronin → kılıcını (dilini) kullanan kenshi → başkasına öğretebilen usta vekili → usta → üstat.
// Her biri bir seviye yeterliliği (JLPT seviyesinden AYRI bir başarı derecesi) ve gerçek çalışma günleri ister.
// ic: Bugün sayfası gibi düz metin yerlerinde kullanılan tek karakterlik işaret (arma çizimi js/titles.js'te).
const studyDays = () => Object.values(S().log || {}).filter(l => l && (l.r || 0) >= 10).length;
const kanaDone = () => { const k = levelData('N5').kana; return k.have >= need('N5', 'kana', k.total); };
const UNVAN = [
  { key: 'tabi', jp: '旅人', ro: 'tabibito', tr: 'Yolcu', en: 'Traveller', ic: '笠', req: [],
    m: ['Hasır şapkanı taktın, yola çıktın. Her ustanın ilk adımı.', 'You put on the straw hat and set out. Every master’s first step.'] },
  { key: 'shosei', jp: '書生', ro: 'shosei', tr: 'Talebe', en: 'Scholar', ic: '筆', req: [['kana'], ['days', 5]],
    m: ['Kana yazısını öğrendin; artık Japoncayı okuyabilen bir talebesin.', 'You learned kana; you can now read Japanese as a scholar.'] },
  { key: 'ronin', jp: '浪人', ro: 'rōnin', tr: 'Ronin', en: 'Ronin', ic: '波', req: [['lv', 'N5'], ['days', 15]],
    m: ['N5’i bitirdin. Ustasız ama kararlı: yol artık senin.', 'You completed N5. Masterless but resolute: the road is yours.'] },
  { key: 'kenshi', jp: '剣士', ro: 'kenshi', tr: 'Kılıççı', en: 'Swordsman', ic: '剣', req: [['lv', 'N4'], ['days', 40]],
    m: ['N4 ile günlük Japoncayı kılıç gibi kullanmaya başladın.', 'With N4 you wield everyday Japanese like a blade.'] },
  { key: 'shihandai', jp: '師範代', ro: 'shihandai', tr: 'Usta vekili', en: 'Assistant master', ic: '扇', req: [['lv', 'N3'], ['days', 80]],
    m: ['N3: gerçek metinleri anlıyor, yeni başlayanlara yol gösterebiliyorsun.', 'N3: you understand real texts and can guide beginners.'] },
  { key: 'shihan', jp: '師範', ro: 'shihan', tr: 'Usta', en: 'Master', ic: '門', req: [['lv', 'N2'], ['days', 140]],
    m: ['N2: gazete, iş ve resmî dil. Dojonun kapısı artık senin.', 'N2: newspapers, work and formal language. The dojo gate is yours.'] },
  { key: 'tatsujin', jp: '達人', ro: 'tatsujin', tr: 'Üstat', en: 'Grand master', ic: '峰', req: [['lv', 'N1'], ['days', 220]],
    m: ['N1: zirvedesin. Bilgi artık sende aktarılmayı bekliyor.', 'N1: you stand on the summit. The teaching now lives in you.'] }
];
A.UNVAN = UNVAN;
function reqState(r, days) {
  if (r[0] === 'kana') { const k = levelData('N5').kana, n = need('N5', 'kana', k.total); return { done: k.have >= n, have: Math.min(k.have, n), need: n, label: T('Temel hiragana ve katakanayı öğren', 'Learn basic hiragana and katakana'), href: '#kana' }; }
  if (r[0] === 'days') return { done: days >= r[1], have: Math.min(days, r[1]), need: r[1], label: T(`${r[1]} çalışma günü`, `${r[1]} study days`) };
  if (r[0] === 'lv') { let pct = 0; try { pct = A.levelPassed(r[1]) ? 100 : A.readiness(r[1]).pct; } catch (e) { } return { done: A.levelPassed(r[1]), have: pct, need: 100, pct: true, label: T(`${r[1]} seviye yeterliliği`, `${r[1]} level proficiency`), href: '#readiness' }; }
  return { done: false, have: 0, need: 1, label: '' };
}
// Karar (15 Ara 2026, kullanıcı): eski XP rütbeleri taban olarak KORUNMAZ; herkes yeni kurallarla hesaplanır.
function titleMigrate() { const s = S(); if (!s || s.tiV) return; s.tiV = 1; s.tiLog = s.tiLog || {}; A.save && A.save(); }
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

/* ---------- seviye erişimi (Yolculuk ve seviye seçici) ----------
   Bir seviye yalnız şu durumlarda AÇIK (aktif çalışılabilir) olur:
     - N5 her zaman açık;
     - bir önceki seviyenin yeterliliği kazanılmışsa;
     - seviye tespit sınavı o seviyeden (ya da üstünden) başlamayı önerdiyse;
     - kullanıcının bu değişiklikten ÖNCE o seviyede kaydedilmiş ilerlemesi varsa (geçiş: kazanılmış hak kaybolmaz).
   Açık en yüksek seviyenin altındaki her seviye de açıktır. Seviye seçicisi seviyeyi yükseltmez; kilitli seviye seçilemez. */
const lvIdx = L => LEVELS.indexOf(L);
function accessMigrate() {
  const s = S(); if (!s || s.lvAccV) return;
  const acc = s.lvAcc = s.lvAcc || {}, pn = (s.path && s.path.n) || {}, po = (s.path && s.path.open) || {};
  for (const L of LEVELS.slice(1)) {
    const x = (s.lv || {})[L] || {};
    const prog = Object.keys(x.les || {}).length || (x.mock || []).length || (x.jmock || []).length || Object.keys(x.rd || {}).length || Object.keys(x.ls || {}).length
      || Object.keys(pn).some(k => k.startsWith(L + ':')) || po[L];
    if (prog) acc[L] = { by: 'legacy', d: A.today ? A.today() : '' };
  }
  s.lvAccV = 1; A.save && A.save();
}
const placementTop = () => { let m = 0; for (const t of (S().tests || [])) if (t && t.type === 'placement' && !t.skipped && t.study) m = Math.max(m, lvIdx(t.study)); return m; };
A.maxLevelIdx = function () {
  if (!S()) return 0;
  accessMigrate();
  let m = 0;
  LEVELS.forEach((L, i) => { if (i && A.levelPassed(LEVELS[i - 1])) m = Math.max(m, i); if (i && (S().lvAcc || {})[L]) m = Math.max(m, i); });
  return Math.max(m, placementTop());
};
A.levelUnlocked = L => lvIdx(L) >= 0 && lvIdx(L) <= A.maxLevelIdx();
// Kilit nedeni ve açılış yolu (ekranlarda gösterilir)
A.levelLockInfo = function (L) {
  const i = lvIdx(L), prev = LEVELS[i - 1], mx = A.maxLevelIdx();
  if (A.levelUnlocked(L)) return null;
  const next = i === mx + 1; let r = null; try { r = A.readiness(prev); } catch (e) { }
  return { L, prev, next, readiness: r,
    why: next ? T(`${L}, ${prev} seviye yeterliliğini kazandığında açılır.`, `${L} opens when you earn ${prev} level proficiency.`)
      : T(`${L}, önce ${LEVELS[mx + 1]} ve sonraki seviyeler tamamlanınca açılır.`, `${L} opens after ${LEVELS[mx + 1]} and the levels after it.`),
    exam: prev === 'N5' ? '#mock-exam' : `#lv-${lo(prev)}-exam` };
};
// Seçilmiş seviye kilitliyse (ör. eski sürümde elle N3 seçilmişse) açık en yüksek seviye kullanılır; kayıt değiştirilmez
const act0 = A.activeLevel;
A.activeLevel = function () { const L = act0.call(this); if (A.levelUnlocked(L)) return L; return LEVELS[Math.min(lvIdx(L) < 0 ? 0 : lvIdx(L), A.maxLevelIdx())]; };
const set0 = A.setLevel;
A.setLevel = function (L) {
  if (!A.levelUnlocked(L)) { const k = A.levelLockInfo(L); A.toast && A.toast('🔒 ' + (k ? k.why : L)); return false; }
  return set0.call(this, L);
};
// Kilitli seviyenin sayfası: ne içerdiği, neden kilitli olduğu, nasıl açılacağı (kanji/kelime listeleri göz atmak için açık kalır)
function lockedHtml(L) {
  const k = A.levelLockInfo(L), ix = ((window.JD || {}).lvIndex || {})[L] || {}, r = k.readiness;
  const meta = (A.LEVELS || []).find(m => m.id === L) || {};
  const prevBar = r ? `<div class="lk-prog"><div class="row between"><b>${k.prev} ${T('yeterliliği', 'proficiency')}</b><span>%${r.pct}</span></div><div class="bar"><i style="width:${r.pct}%"></i></div>
    ${r.weak.length ? `<p class="sm muted">${T('Eksik alanlar', 'Gaps')}: ${r.weak.slice(0, 4).map(a => `<a href="${a.href}">${esc(a.label)}</a> ${a.have}/${a.need}`).join(' · ')}</p>` : ''}</div>` : '';
  return `<section class="lvlock card"><div class="lk-seal" aria-hidden="true"><span lang="ja">${L}</span><i>🔒</i></div>
    <div class="lk-body"><small class="muted">JLPT ${L} · ${esc(meta.desc || '')}</small><h2>${T(`${L} henüz kilitli`, `${L} is locked`)}</h2><p>${esc(k.why)}</p>
    <p class="sm muted">${T(`${ix.les || '?'} ders · ${ix.kanji ? [...ix.kanji].length : '?'} kanji · ${ix.words || '?'} kelime seni bekliyor.`, `${ix.les || '?'} lessons · ${ix.kanji ? [...ix.kanji].length : '?'} kanji · ${ix.words || '?'} words await you.`)}</p>
    ${k.next ? prevBar : ''}
    <div class="row">${k.next ? `<a class="btn pri" href="#readiness">${T('Ne gerekiyor?', 'What is needed?')}</a><a class="btn" href="${k.exam}">${T(`${k.prev} denemesiyle geç`, `Pass by the ${k.prev} mock`)}</a>` : ''}<a class="btn" href="#journey">${T('Yolculuğa dön', 'Back to the journey')}</a></div>
    <p class="sm muted">${T(`Seviyeyi zaten biliyorsan: ${k.prev} deneme sınavının ilk iki denemesinden birinde %80+ (her alanda %60+) ya da seviye tespit sınavı da kilidi açar. Kanji ve kelime listelerine göz atabilirsin.`, `Already know it? 80%+ (60%+ per area) in one of your first two ${k.prev} mocks, or the placement test, also unlocks it. You can browse the kanji and word lists.`)}
     <a href="#lv-${lo(L)}-kanji">${T('Kanji listesi', 'Kanji list')}</a> · <a href="#lv-${lo(L)}-vocab">${T('Kelime listesi', 'Word list')}</a> · <a href="#placement">${T('Seviye tespiti', 'Placement test')}</a></p></div></section>`;
}
A.levelLockedHtml = lockedHtml;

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
  const m = h.match(/^lv-(n[1-4])(?:-(ders|kelime|kanji|dinle|oku|sinav|bugun|program)(?:-(.+))?)?$/);
  if (m && !A.sess) {
    const L = m[1].toUpperCase(), sec = m[2] || 'hub';
    if (!A.levelUnlocked(L) && sec !== 'kanji' && sec !== 'kelime') {
      A.stopSpeak && A.stopSpeak();
      document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'yol'));
      $('#view').innerHTML = lockedHtml(L); window.scrollTo(0, 0); return;
    }
    if (!A.levelUnlocked(L)) { const out = r0.apply(this, arguments); setTimeout(() => { const v = $('#view'); if (v && !v.querySelector('.lvpeek')) v.insertAdjacentHTML('afterbegin', `<p class="notice sm lvpeek">🔒 ${T(`${L} kilitli: bu listeye yalnız göz atıyorsun. Çalışmaya ${A.levelLockInfo(L).next ? A.levelLockInfo(L).prev + ' yeterliliğinden' : 'önceki seviyeleri bitirdikten'} sonra başlarsın.`, `${L} is locked: you are only browsing this list.`)} <a href="#lv-${lo(L)}">${T('Neden?', 'Why?')}</a></p>`); }, 400); return out; }
  }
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
