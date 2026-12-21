/* Ronin Gakuen — motivasyon: ses efektleri, başarımlar (kademeli rozetler), kutlamalar,
   haftalık/aylık özet ve tüm seviyeleri kapsayan ilerleme tablosu.
   Ses efektleri Web Audio ile üretilir (dosya/lisans gerekmez) ve Ayarlar'dan kapatılabilir. */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, ITEM, today } = A, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const LV = ['N5', 'N4', 'N3', 'N2', 'N1'];

/* ---------- ses efektleri ----------
   21 Ara 2026: başarım/doğru cevap/ders tamam/hatırlatma/seri-uyarısı artık ElevenLabs ile üretilmiş,
   markaya özel kayıtlı sesler (audio/sfx/*.mp3) çalar; yanlış cevap hâlâ Web Audio ile üretiliyor
   (dosya/lisans gerekmez, ayrı bir ses üretilmedi). */
let ctx = null;
function tone(freq, t0, dur, type, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ctx.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.12, ctx.currentTime + t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
  o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur + 0.02);
}
const SFX_FILES = { badge: 'audio/sfx/achieve.mp3', ok: 'audio/sfx/correct.mp3', win: 'audio/sfx/correct.mp3', done: 'audio/sfx/correct.mp3', remind: 'audio/sfx/reminder.mp3', streak: 'audio/sfx/streak.mp3' };
const sfxEl = {};
function playFile(kind) {
  const src = SFX_FILES[kind]; if (!src) return false;
  let el = sfxEl[kind]; if (!el) { el = sfxEl[kind] = new Audio(src); el.preload = 'auto'; el.volume = 0.6; }
  el.currentTime = 0;
  const p = el.play(); if (p && p.catch) p.catch(() => { });
  return true;
}
A.sfx = function (kind) {
  if (A.S.settings.sfx === false) return;
  try {
    if (playFile(kind)) return;
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (kind === 'ok') { tone(784, 0, 0.12, 'triangle'); tone(1175, 0.09, 0.18, 'triangle'); }
    else if (kind === 'bad') { tone(220, 0, 0.18, 'sine', 0.08); tone(185, 0.12, 0.22, 'sine', 0.07); }
    else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.25, 'triangle', 0.1)); }
    else if (kind === 'badge') { [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.08, 0.3, 'sine', 0.11)); }
    else if (kind === 'done') tone(523, 0, 0.2, 'triangle', 0.08);
  } catch (e) { /* ses kullanılamıyorsa sessizce geç */ }
};

/* ---------- sayaçlar ---------- */
const learnedOf = pre => Object.keys(A.S.items).filter(id => id.startsWith(pre) || (pre === 'w' && ITEM[id] && ITEM[id].kind === 'word')).filter(id => ITEM[id] && A.isLearned(id));
function counts() {
  const S = A.S;
  const kanji = Object.keys(S.items).filter(id => id.startsWith('kj:') && A.isLearned(id)).length;
  const words = Object.keys(S.items).filter(id => ITEM[id] && ITEM[id].kind === 'word' && A.isLearned(id)).length;
  const n5les = Object.values((S.lv.N5 || {}).les || {}).filter(x => x && x.pass).length;
  const lvles = ['N4', 'N3', 'N2', 'N1'].reduce((a, L) => a + Object.values((S.lv[L] || {}).les || {}).filter(x => x && x.p >= 80).length, 0);
  const reads = ['N4', 'N3', 'N2', 'N1'].reduce((a, L) => a + Object.keys((S.lv[L] || {}).rd || {}).length, 0) + Object.keys((S.lv.N5 || {}).rd || {}).length;
  const listens = ['N4', 'N3', 'N2', 'N1'].reduce((a, L) => a + Object.keys((S.lv[L] || {}).ls || {}).length, 0) + Object.keys((S.lv.N5 || {}).ls || {}).length;
  const mocks = LV.flatMap(L => (S.lv[L] || {}).mock || []);
  const kana = Object.keys(ITEM).filter(id => ITEM[id].kind === 'kana' && !['dak', 'yoon'].includes(ITEM[id].set));
  const kanaDone = kana.length && kana.every(id => A.box(id) >= 2);
  const days = Object.keys(S.log || {}).filter(d => S.log[d].r || S.log[d].s >= 60);
  const goal = (S.settings.minutes || 30) * 60;
  const wk = [...Array(7)].map((_, i) => A.addDays(today(), -i)).filter(d => S.log[d] && S.log[d].s >= goal).length;
  const hrs = S.hrs || {};
  return { kanji, words, les: n5les + lvles, reads, listens, mocks, kanaDone, streak: A.streak(), days: days.length, wk, wr: S.wr || 0, sh: S.sh || 0, night: (hrs.n || 0), morning: (hrs.m || 0), placement: (S.tests || []).some(t => t.type === 'placement') };
}
// çalışma saatini kaydet (gece/sabah rozetleri için)
const g0 = A.grade;
A.grade = function (id, ok) { g0(id, ok); const h = new Date().getHours(), H = A.S.hrs || (A.S.hrs = {}); if (h >= 22 || h < 4) H.n = (H.n || 0) + 1; if (h >= 5 && h < 8) H.m = (H.m || 0) + 1; };

/* ---------- eski rütbe tablosu (XP seviyesine göre). 15 Ara: js/learn.js A.rank'i Unvan ile değiştirir; bu yalnız yedek. ---------- */
const RANKS = [
  { lv: 1, jp: '見習い', tr: 'Çırak', en: 'Apprentice', ic: '🌱' },
  { lv: 3, jp: '足軽', tr: 'Piyade', en: 'Foot soldier', ic: '🪵' },
  { lv: 6, jp: '侍', tr: 'Samuray', en: 'Samurai', ic: '⚔️' },
  { lv: 10, jp: '浪人', tr: 'Ronin', en: 'Ronin', ic: '🗡️' },
  { lv: 15, jp: '師範', tr: 'Usta öğretici', en: 'Master instructor', ic: '🥋' },
  { lv: 22, jp: '剣聖', tr: 'Kılıç ermişi', en: 'Sword saint', ic: '🌸' },
  { lv: 30, jp: '将軍', tr: 'Şogun', en: 'Shogun', ic: '🏯' }];
A.rank = function (x) {
  x = x || A.xp(); let i = 0; RANKS.forEach((r, k) => { if (x.lvl >= r.lv) i = k; });
  const r = RANKS[i], n = RANKS[i + 1];
  return { ...r, name: T(r.tr, r.en), idx: i, all: RANKS, next: n ? { ...n, name: T(n.tr, n.en), xp: 60 * (n.lv - 1) ** 2 } : null };
};
/* ---------- rozetler ---------- */
const TIER = ['🥉', '🥈', '🥇', '💎', '👑'];
function tiered(key, icon, name, value, steps, unit) {
  return steps.map((n, i) => ({ key: `${key}${n}`, fam: key, icon, tier: TIER[Math.min(i, TIER.length - 1)], ti: Math.min(i, TIER.length - 1), name: `${name} ${n}`, desc: `${n} ${unit}`, ok: value >= n, prog: Math.min(1, value / n), val: value, n }));
}
const one = (key, icon, name, desc, ok, prog) => ({ key, icon, name, desc, ok: !!ok, prog: prog == null ? null : Math.max(0, Math.min(1, prog)) });

/* ---------- 16 Ara: yeni başarımlar (kana, uzun hafıza/FSRS, desteler, Doğal Japonca, JLPT programı, alışkanlık, arkadaşlar) ----------
   Hepsi yalnız kaydedilmiş gerçek çalışmadan hesaplanır; PR 44'ün (desteler, FSRS, sınav programı) verisi yoksa ilgili başarım
   sessizce "henüz değil" kalır. Anahtarlar 16 harf/rakamı geçmez (ryo olayı bdg:<anahtar>, worker/league.js). */
function kanaSet(script, sets, excl) {
  const ids = Object.keys(ITEM).filter(id => { const x = ITEM[id]; return x.kind === 'kana' && (!script || x.script === script) && (sets ? sets.includes(x.set) : !excl.includes(x.set)); });
  const done = ids.filter(id => A.box(id) >= 2).length;
  return { ok: ids.length > 0 && done === ids.length, prog: ids.length ? done / ids.length : 0 };
}
function habit() {
  const S = A.S, log = S.log || {}, goal = (S.settings.minutes || 30) * 60;
  const act = d => log[d] && ((log[d].r || 0) > 0 || (log[d].s || 0) >= 60);
  const days = Object.keys(log).filter(act).sort();
  let comeback = false, wknd = 0, gRun = 0, gBest = 0, prev = null, maxR = 0, maxS = 0, sharp = false;
  const set = new Set(days);
  for (const d of days) {
    if (prev && (Date.parse(d) - Date.parse(prev)) / 864e5 >= 8) comeback = true;
    const L = log[d];
    maxR = Math.max(maxR, L.r || 0); maxS = Math.max(maxS, L.s || 0);
    if ((L.r || 0) >= 50 && (L.c || 0) / L.r >= 0.95) sharp = true;
    if (new Date(d + 'T12:00:00').getDay() === 0 && set.has(A.addDays(d, -1))) wknd++;
    prev = d;
  }
  // hedef serisi: üst üste günlük hedefi tutturulan gün
  const gd = Object.keys(log).filter(d => (log[d].s || 0) >= goal && (log[d].r || 0) >= 10).sort();
  gd.forEach((d, i) => { gRun = i && A.addDays(gd[i - 1], 1) === d ? gRun + 1 : 1; gBest = Math.max(gBest, gRun); });
  return { comeback, wknd, gBest, maxR, maxS, sharp, newyear: days.some(d => d.slice(5) === '01-01') };
}
function extra2() {
  const S = A.S, it = S.items || {}, h = habit(), soc = S.soc || {};
  const decks = Array.isArray(S.decks) ? S.decks : [], myW = Object.keys(S.myWords || {}).length;
  const ltm = Object.values(it).filter(x => x && (x.s || 0) >= 30).length;           // FSRS kararlılığı 30+ gün
  const jm = Object.keys(it).filter(id => id.startsWith('jm:') && (it[id].b || 0) >= 1).length; // Doğal Japonca: JLPT dışı sözlük kelimeleri
  const lvTouched = LV.filter(L => Object.keys(((S.lv || {})[L] || {}).les || {}).length > 0).length;
  const ex = S.settings && S.settings.jlptExam;
  const studiedToday = (S.log[today()] || {}).r > 0;
  const dueNow = Object.entries(it).filter(([id, x]) => ITEM[id] && x.b > 0 && x.due && x.due <= today()).length;
  if (studiedToday && dueNow === 0 && Object.keys(it).length >= 30) S.clean = 1;   // tekrar kuyruğu bir kez sıfırlandı
  const hk = kanaSet('h', null, ['dak', 'yoon']), kk = kanaSet('k', null, ['dak', 'yoon']), dk = kanaSet(null, ['dak']), yk = kanaSet(null, ['yoon']);
  return [
    // kana
    one('hira', 'ひ', T('Hiragana tamam', 'Hiragana done'), T('Temel hiraganaların hepsini öğren', 'Learn every basic hiragana'), hk.ok, hk.prog),
    one('kata', 'カ', T('Katakana tamam', 'Katakana done'), T('Temel katakanaların hepsini öğren', 'Learn every basic katakana'), kk.ok, kk.prog),
    one('dakuten', 'が', T('Nokta ve daire', 'Dots and circles'), T('Tüm dakuten ve handakuten kanaları öğren (が, ぱ…)', 'Learn every dakuten kana (が, ぱ…)'), dk.ok, dk.prog),
    one('yoon', 'きゃ', T('Küçük ya yu yo', 'Small ya yu yo'), T('Tüm birleşik kanaları öğren (きゃ, しゅ…)', 'Learn every combined kana (きゃ, しゅ…)'), yk.ok, yk.prog),
    // tekrar ve desteler
    ...tiered('ltm', '🧠', T('Uzun hafıza', 'Long memory'), ltm, [50, 250, 1000, 3000], T('kartı 1 aydan uzun hatırla (FSRS)', 'cards remembered 1+ month (FSRS)')),
    one('clean', '🧹', T('Temiz masa', 'Clean desk'), T('Bir gün tekrarı gelen bütün kartları bitir', 'Clear every due review in a day'), S.clean),
    one('deck1', '🗂', T('Deste kurucu', 'Deck builder'), T('Kendi desteni oluştur ve içine kart ekle', 'Create your own deck and add cards to it'), decks.some(d => d && Array.isArray(d.w) && d.w.length > 0)),
    ...tiered('myw', '🖋', T('Kendi kartların', 'Your own cards'), myW, [10, 50, 200], T('kartı kendin yaz ya da okumadan ekle', 'cards you wrote or saved from reading')),
    // Doğal Japonca
    ...tiered('dict', '🔎', T('Sözlük kâşifi', 'Dictionary explorer'), jm, [10, 100, 500], T('JLPT dışı sözlük kelimesi çalış', 'non-JLPT dictionary words studied')),
    // JLPT programı
    one('examset', '📅', T('Hedef tarih', 'Exam date set'), T('JLPT sınav tarihini programa ekle', 'Add your JLPT exam date to the plan'), !!(ex && ex.d)),
    one('alllv', '🗾', T('Beş seviye gezgini', 'All five levels'), T('N5\'ten N1\'e her seviyeden en az bir ders çalış', 'Study at least one lesson at every level'), lvTouched === 5, lvTouched / 5),
    // alışkanlık
    one('perfwk', '🏮', T('Kusursuz hafta', 'Perfect week'), T('7 gün üst üste günlük hedefi tuttur', 'Meet your daily goal 7 days in a row'), h.gBest >= 7, h.gBest / 7),
    one('comeback', '🌄', T('Geri dönüş', 'Comeback'), T('Bir haftalık aradan sonra yeniden başla', 'Come back after a week-long break'), h.comeback),
    ...tiered('wknd', '⛩', T('Hafta sonu savaşçısı', 'Weekend warrior'), h.wknd, [4, 12, 52], T('hafta sonu iki gün de çalış', 'weekends studying both days')),
    one('marathon', '🏃', T('Maraton', 'Marathon'), T('Bir günde 60 dakika çalış', 'Study 60 minutes in one day'), h.maxS >= 3600, h.maxS / 3600),
    one('day200', '⚡', T('Yoğun gün', 'Power day'), T('Bir günde 200 soru cevapla', 'Answer 200 questions in a day'), h.maxR >= 200, h.maxR / 200),
    one('sharp', '🎯', T('Keskin zihin', 'Sharp mind'), T('Bir günde en az 50 cevapta %95 doğru', '95% correct over 50+ answers in a day'), h.sharp),
    one('newyear', '🎍', T('Yeni yıl azmi', 'New Year resolve'), T('1 Ocak\'ta çalış (お正月)', 'Study on 1 January (お正月)'), h.newyear),
    // arkadaşlar (veri js/friends.js'ten: S.soc = { f: arkadaş sayısı, fs: en uzun dostluk serisi })
    one('fr1', '🤝', T('İlk dost', 'First friend'), T('Biriyle karşılıklı takipleş', 'Follow each other with someone'), (soc.f || 0) >= 1),
    ...tiered('frn', '👥', T('Dost çevresi', 'Circle of friends'), soc.f || 0, [3, 10], T('arkadaş edin', 'friends')),
    ...tiered('fs', '🔥', T('Dostluk serisi', 'Friend streak'), soc.fsb || 0, [3, 7, 30, 100], T('gün bir arkadaşınla birlikte çalış', 'days studying together with a friend'))
  ];
}

// Ek başarımlar: seviye yeterliliği, çalışma günleri, toplam cevap, kusursuz ders, haftalık sınavlar, okuma kütüphanesi,
// Kitsune'nin Yolu, deneme sınavları, N5 kanji/kelime listeleri, seri koruması, sıralama.
function extra() {
  const S = A.S, logs = Object.values(S.log || {});
  const ans = logs.reduce((a, l) => a + (l.r || 0), 0), study = logs.filter(l => (l.r || 0) >= 10).length;
  const goal = (S.settings.minutes || 30) * 60, goalDays = logs.filter(l => (l.s || 0) >= goal && (l.r || 0) >= 10).length;
  const wkPass = Object.values((S.lv.N5 || {}).wk || {}).filter(w => w && w.pass).length;
  const perfect = Object.values((S.lv.N5 || {}).les || {}).some(x => x && (x.best || 0) >= 100) || ['N4', 'N3', 'N2', 'N1'].some(L => Object.values((S.lv[L] || {}).les || {}).some(x => x && x.p >= 100));
  const rx = Object.values(S.rx || {}).filter(x => x && (x.p || 0) >= 80).length;
  const story = (() => { try { return Object.keys(S.story || {}).length; } catch (e) { return 0; } })();
  const mk = LV.flatMap(L => (S.lv[L] || {}).mock || []);
  const N5 = A.N5 || {}, allN5 = ids => (ids || []).length > 0 && ids.every(id => A.isLearned(id));
  const frz = Object.values(S.frz || {}).filter(v => v === 'ry' || v === 'ad' || v === 'pm').length;
  const lvp = S.lvp || {};
  return [
    ...['N5', 'N4', 'N3', 'N2', 'N1'].map(L => ({ key: 'lvp' + L, icon: '🎓', name: T(`${L} yeterliliği`, `${L} proficiency`), desc: T(`${L} seviye yeterliliğini kazan`, `Earn ${L} level proficiency`), ok: !!lvp[L] })),
    ...tiered('sday', '📆', T('Çalışma günü', 'Study days'), study, [10, 50, 100, 250, 500], T('gün çalış (en az 10 cevap)', 'study days (10+ answers)')),
    ...tiered('ans', '✅', T('Cevap', 'Answers'), ans, [500, 2000, 10000, 50000], T('soru cevapla', 'answers')),
    ...tiered('goal', '🎯', T('Hedef', 'Goal'), goalDays, [10, 50, 150], T('gün günlük hedefi tuttur', 'days meeting your goal')),
    ...tiered('wkx', '🗓', T('Haftalık sınav', 'Weekly tests'), wkPass, [3, 6, 12], T('N5 haftalık sınavını geç', 'N5 weekly tests passed')),
    ...tiered('rx', '📚', T('Kütüphane', 'Library'), rx, [10, 50, 100], T('okuma kütüphanesi metnini %80+ bitir', 'library readings 80%+')),
    ...tiered('fox', '🦊', T('Kitsune', 'Kitsune'), story, [1, 5, 10], T('Kitsune\'nin Yolu bölümü', 'Kitsune chapters')),
    ...tiered('mock', '📝', T('Deneme', 'Mocks'), mk.length, [5, 20], T('deneme sınavı bitir', 'mock exams finished')),
    { key: 'exam90', icon: '🏹', name: T('Usta nişancı', 'Marksman'), desc: T('Bir deneme sınavında %90+', '90%+ on a mock exam'), ok: mk.some(m => (m.pct || 0) >= 90) },
    { key: 'perfect', icon: '🌟', name: T('Kusursuz ders', 'Flawless lesson'), desc: T('Bir dersin alıştırmasını %100 bitir', '100% on a lesson practice'), ok: perfect },
    { key: 'n5kanji', icon: '字', name: T('N5 kanjileri', 'N5 kanji'), desc: T('N5 kanjilerinin hepsini kalıcılaştır', 'Master every N5 kanji'), ok: allN5(N5.kanjiIds) },
    { key: 'n5vocab', icon: '語', name: T('N5 kelimeleri', 'N5 words'), desc: T('N5 kelimelerinin hepsini kalıcılaştır', 'Master every N5 word'), ok: allN5(N5.vocabIds) },
    { key: 'shield', icon: '🛡', name: T('Seri koruyucu', 'Streak keeper'), desc: T('Serini ryo ile bir kez koru', 'Protect your streak with ryo once'), ok: frz > 0 },
    { key: 'board', icon: '🎌', name: T('Sahneye çık', 'On the board'), desc: T('Hesap aç ve sıralamada görün', 'Get an account and show on the leaderboard'), ok: !!(A.lgMe && A.lgMe.on) || !!(A.account && A.account.user && A.account.profile && A.account.profile.username && !(A.S.settings && A.S.settings.lbHide)) }
  ];
}
A.badges = function () {
  const c = counts(), mk = c.mocks;
  const lvDone = L => { const p = A.levelProgress && A.levelProgress(L); return p && p.lesDone === p.lesN && p.lesN > 0; };
  const list = [
    { key: 'first', icon: '🌱', name: T('İlk adım', 'First step'), desc: T('İlk cevabını ver', 'Answer once'), ok: Object.keys(A.S.items).length > 0 },
    { key: 'placement', icon: '🧭', name: T('Yön bulucu', 'Pathfinder'), desc: T('Seviye tespit sınavını bitir', 'Finish the placement test'), ok: c.placement },
    { key: 'kana', icon: 'あ', name: T('Kana ustası', 'Kana master'), desc: T('Tüm temel hiragana ve katakanayı öğren', 'Learn all basic kana'), ok: c.kanaDone },
    ...tiered('kanji', '漢', T('Kanji', 'Kanji'), c.kanji, [25, 100, 500, 1000, 2000], T('kanji öğren (%100 ustalık)', 'kanji learned')),
    ...tiered('word', '語', T('Kelime', 'Words'), c.words, [100, 500, 1000, 3000, 5000], T('kelime öğren', 'words learned')),
    ...tiered('les', '📘', T('Ders', 'Lessons'), c.les, [10, 50, 100], T('ders tamamla', 'lessons completed')),
    ...tiered('streak', '🔥', T('Seri', 'Streak'), c.streak, [3, 7, 30, 100, 365], T('gün üst üste çalış', 'days in a row')),
    ...tiered('read', '📖', T('Okur', 'Reader'), c.reads, [5, 25, 50], T('okuma metni bitir', 'readings finished')),
    ...tiered('listen', '🎧', T('Dinleyici', 'Listener'), c.listens, [5, 15, 30], T('dinleme diyaloğu bitir', 'dialogues finished')),
    ...tiered('write', '✍️', T('Kaligraf', 'Calligrapher'), c.wr, [10, 50, 200], T('kanjiyi hatasız yaz', 'flawless kanji')),
    ...tiered('shadow', '🎙', T('Gölge', 'Shadower'), c.sh, [10, 50], T('gölgeleme kaydı yap', 'shadowing recordings')),
    { key: 'exam1', icon: '📝', name: T('Sınava giren', 'Test taker'), desc: T('Bir deneme sınavı bitir', 'Finish a practice exam'), ok: mk.length > 0 },
    { key: 'exam80', icon: '🎯', name: T('Keskin nişancı', 'Sharpshooter'), desc: T('Bir deneme sınavında %80+', '80%+ on an exam'), ok: mk.some(m => (m.pct || 0) >= 80) },
    { key: 'week', icon: '📅', name: T('Haftanın yıldızı', 'Weekly star'), desc: T('Son 7 günün 5\'inde günlük hedefi tuttur', 'Meet daily goal 5 of 7 days'), ok: c.wk >= 5 },
    { key: 'night', icon: '🌙', name: T('Gece kuşu', 'Night owl'), desc: T('Gece 22:00–04:00 arası 20 soru çöz', '20 answers late at night'), ok: c.night >= 20 },
    { key: 'morning', icon: '🌅', name: T('Erkenci', 'Early bird'), desc: T('Sabah 05:00–08:00 arası 20 soru çöz', '20 answers early morning'), ok: c.morning >= 20 },
    ...['N4', 'N3', 'N2', 'N1'].map(L => ({ key: 'lv' + L, icon: '🏯', name: `${L} ${T('dersleri', 'lessons')}`, desc: T(`${L} derslerinin hepsini tamamla`, `Finish all ${L} lessons`), ok: lvDone(L) })),
    // 15 Ara: yeni başarımlar (yalnız kaydedilmiş gerçek çalışmadan)
    ...extra(),
    ...extra2()
  ];
  return list;
};
/* yeni kazanılan rozetleri bul, tarihini kaydet, kutla */
A.checkBadges = function () {
  if (!A.S) return;
  if (A._pendingBadges && A._pendingBadges.length && !A.sess) { const pb = A._pendingBadges; A._pendingBadges = null; A.celebrate('badge', pb); }
  const got = A.S.bdg || (A.S.bdg = {}); const first = !A.S.bdgInit;
  const fresh = A.badges().filter(b => b.ok && !got[b.key]);
  fresh.forEach(b => got[b.key] = today());
  A.S.bdgInit = 1; A.save();
  if (!first && fresh.length) {
    // oturum sürerken kutlama açma: sorunun üstünü kapatmasın, oturum bitince göster
    if (A.sess) { A._pendingBadges = (A._pendingBadges || []).concat(fresh); return; }
    A.celebrate('badge', fresh);
  }
};
/* ---------- kategori ve kademe (başarımlar sayfası ve kutlama kartı) ----------
   Kategori anahtardan çıkarılır; böylece başka dosyaların eklediği başarımlar da (ör. PR 44'ün nat500… Doğal Japonca rozetleri)
   doğru bölüme düşer. */
const CATS = () => [
  ['start', '始', T('Başlangıç ve kana', 'First steps & kana')],
  ['vocab', '字', T('Kanji ve kelime', 'Kanji & words')],
  ['srs', '憶', T('Tekrar ve desteler', 'Reviews & decks')],
  ['nat', '話', T('Doğal Japonca', 'Natural Japanese')],
  ['jlpt', '試', T('Dersler ve JLPT', 'Lessons & JLPT')],
  ['skill', '読', T('Okuma, dinleme, hikâye', 'Reading, listening, story')],
  ['habit', '続', T('Seri ve alışkanlık', 'Streaks & habits')],
  ['social', '友', T('Arkadaşlar', 'Friends')]];
A.badgeCats = CATS;
A.badgeCat = function (b) {
  const k = b.key || '';
  if (/^(first|placement|kana|hira|kata|dakuten|yoon)$/.test(k)) return 'start';
  if (/^(kanji|word|write|n5kanji|n5vocab)/.test(k)) return 'vocab';
  if (/^(ltm|clean|deck|myw)/.test(k)) return 'srs';
  if (/^(nat|dict)/.test(k)) return 'nat';
  if (/^(les|lv|exam|mock|wkx|perfect|alllv)/.test(k)) return 'jlpt';
  if (/^(read|listen|shadow|rx|fox)/.test(k)) return 'skill';
  if (/^(fr1|frn|fs\d|board)/.test(k)) return 'social';
  return 'habit';
};
const TIER_N = () => [T('Bronz', 'Bronze'), T('Gümüş', 'Silver'), T('Altın', 'Gold'), T('Elmas', 'Diamond'), T('Taç', 'Crown')];
const tierOf = b => b.ti != null ? b.ti : b.tier ? TIER.indexOf(b.tier) : -1;
A.badgeTier = b => { const i = tierOf(b); return i >= 0 ? { i, name: TIER_N()[i], cls: ['bronze', 'silver', 'gold', 'diamond', 'crown'][i] } : null; };
// aynı ailenin bir sonraki kademesi: "Sıradaki: Seri 30 · 7/30"
function nextOf(b, all) { if (!b.fam) return null; return all.find(x => x.fam === b.fam && !x.ok) || null; }

A.celebrate = function (kind, badges) {
  if (A.S.settings.celebrate === false) return;
  const old = document.querySelector('.ach-pop'); if (old) old.remove();
  const all = (() => { try { return A.badges(); } catch (e) { return []; } })(), earned = all.filter(x => x.ok).length;
  const list = kind === 'badge' ? (badges || []).slice(0, 6) : [null], extra = kind === 'badge' ? Math.max(0, (badges || []).length - 6) : 0;
  const signed = !!(A.account && A.account.user);
  const el = document.createElement('div'); el.className = 'ach-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'ap-h');
  let i = 0;
  const conf = cls => [...Array(18)].map((_, k) => `<i class="${cls}" style="--x:${(k * 37) % 100}%;--d:${((k * 13) % 10) / 20}s;--r:${(k * 53) % 360}deg"></i>`).join('');
  function draw() {
    const b = list[i], last = i === list.length - 1;
    if (!b) { // seviye tespiti vb.: genel tebrik
      el.innerHTML = `<div class="ap-card ap-plain"><div class="ap-conf" aria-hidden="true">${conf('')}</div>${A.mascot ? `<div class="ap-fox" aria-hidden="true">${A.konArt ? A.konArt('cheer', 96) : A.mascot('cheer', 84)}</div>` : ''}<h3 id="ap-h">${T('Tebrikler!', 'Congratulations!')}</h3><div class="ap-btns"><button class="btn pri" data-ap="ok">${T('Devam', 'Continue')}</button></div></div>`;
    } else {
      const tr = A.badgeTier(b), cat = CATS().find(c => c[0] === A.badgeCat(b)) || CATS()[6], nx = nextOf(b, all);
      const nxv = nx && nx.val != null ? `<span class="ap-nv">${Math.min(nx.val, nx.n).toLocaleString(A.isEn() ? 'en' : 'tr')}/${nx.n.toLocaleString(A.isEn() ? 'en' : 'tr')}</span>` : '';
      el.innerHTML = `<div class="ap-card ${tr ? 'ap-' + tr.cls : 'ap-' + cat[0]}">
        <div class="ap-conf" aria-hidden="true">${conf('')}</div>
        <div class="ap-top"><span class="ap-kicker"><span lang="ja">実績</span> ${T('Yeni başarım', 'New achievement')}</span>${list.length > 1 ? `<span class="ap-count">${i + 1}/${list.length}</span>` : ''}</div>
        <div class="ap-stage" aria-hidden="true"><div class="ap-rays"></div><div class="ap-medal"><span class="ap-ic">${b.icon || '★'}</span></div>${tr ? `<span class="ap-rib">${tr.name}</span>` : ''}${A.mascot ? `<div class="ap-fox">${A.konArt ? A.konArt('cheer', 64) : A.mascot('cheer', 54)}</div>` : ''}</div>
        <h3 id="ap-h">${esc(b.name)}</h3><p class="ap-desc">${esc(b.desc || '')}</p>
        <div class="ap-chips"><span class="ap-chip"><span lang="ja" aria-hidden="true">${cat[1]}</span> ${esc(cat[2])}</span>${b.key && signed && A.ryo ? `<span class="ap-chip ap-ryo">🪙 +3 ryo</span>` : ''}</div>
        ${nx ? `<div class="ap-next"><div class="ap-nt"><span>${T('Sıradaki', 'Next')}: <b>${esc(nx.name)}</b></span>${nxv}</div><div class="ap-bar"><i style="width:${Math.round((nx.prog || 0) * 100)}%"></i></div></div>` : ''}
        ${last && extra ? `<p class="ap-more">${T(`ve ${extra} başarım daha`, `and ${extra} more`)}</p>` : ''}
        <p class="ap-total">${T('Başarımlar', 'Achievements')} <b>${earned}</b>/${all.length || '?'}</p>
        <div class="ap-btns"><a class="btn ghost" href="#achievements" data-ap="all">${T('Tümünü gör', 'See all')}</a><button class="btn pri" data-ap="ok">${last ? T('Devam', 'Continue') : T('Sonraki', 'Next')} ${last ? '' : '›'}</button></div></div>`;
    }
    const ok = el.querySelector('[data-ap=ok]');
    ok.onclick = () => { if (i < list.length - 1) { i++; draw(); A.sfx('done'); } else close(); };
    const al = el.querySelector('[data-ap=all]'); if (al) al.onclick = () => close();
    setTimeout(() => ok.focus(), 50);
  }
  const close = () => { el.classList.add('out'); document.removeEventListener('keydown', key); setTimeout(() => el.remove(), 180); };
  const key = e => { if (e.key === 'Escape') close(); };
  el.onclick = e => { if (e.target === el) close(); };
  document.addEventListener('keydown', key);
  draw(); document.body.appendChild(el); A.sfx('badge');
};

/* ---------- ilerleme sayfası: unvan, rozetler, özet, tüm seviyeler tablosu (XP gösterilmez) ---------- */
function lvRow(L) {
  const S = A.S, idx = JD.lvIndex || {};
  if (L === 'N5') {
    const les = Object.values((S.lv.N5 || {}).les || {}).filter(x => x && x.pass).length;
    const w = A.N5.vocabIds.filter(A.isLearned).length, k = A.N5.kanjiIds.filter(A.isLearned).length;
    return { L, les, lesN: Object.keys(A.N5.lessons).length, w, wN: A.N5.vocabIds.length, k, kN: A.N5.kanjiIds.length };
  }
  const I = idx[L] || { les: 0, words: 0, kanji: '' };
  const s = S.lv[L] || {};
  const les = Object.values(s.les || {}).filter(x => x && x.p >= 80).length;
  const pre = 'n' + L[1] + 'v';
  const w = Object.keys(S.items).filter(id => id.startsWith(pre) && /^n\dv\d+$/.test(id) && A.isLearned(id)).length;
  const k = [...I.kanji].filter(c => A.isLearned('kj:' + c)).length;
  return { L, les, lesN: I.les, w, wN: I.words, k, kN: [...I.kanji].length };
}
const pc = (a, b) => b ? Math.round(a / b * 100) : 0;
function summary(days) {
  const from = A.addDays(today(), -days + 1), S = A.S;
  const inR = d => d && d >= from;
  const k = Object.keys(S.items).filter(id => id.startsWith('kj:') && inR(S.items[id].ld)).length;
  const w = Object.keys(S.items).filter(id => ITEM[id] && ITEM[id].kind === 'word' && inR(S.items[id].ld)).length;
  let r = 0, c = 0, s = 0; Object.keys(S.log || {}).filter(inR).forEach(d => { r += S.log[d].r || 0; c += S.log[d].c || 0; s += S.log[d].s || 0; });
  return { k, w, r, c, min: Math.round(s / 60) };
}
if (V.ilerleme) {
  const ih = V.ilerleme.html;
  V.ilerleme.html = function (a) {
    A.checkBadges();
    const x = A.xp(), b = A.badges(), got = A.S.bdg || {};
    const rows = LV.map(lvRow), tot = rows.reduce((t, r) => ({ les: t.les + r.les, lesN: t.lesN + r.lesN, w: t.w + r.w, wN: t.wN + r.wN, k: t.k + r.k, kN: t.kN + r.kN }), { les: 0, lesN: 0, w: 0, wN: 0, k: 0, kN: 0 });
    // aktif seviye: N5 için resmî tamamlanma ölçütü, diğerlerinde ders/kelime/kanji ortalaması
    const actL = A.activeLevel ? A.activeLevel() : 'N5', actR = rows.find(r => r.L === actL) || rows[0];
    const actPct = actL === 'N5' ? A.n5Progress().pct : Math.round((pc(actR.les, actR.lesN) + pc(actR.w, actR.wN) + pc(actR.k, actR.kN)) / 3);
    const cell = (a1, b1) => `<td class="num">${a1.toLocaleString('tr-TR')} / ${b1.toLocaleString('tr-TR')} <span class="muted sm">%${pc(a1, b1)}</span></td>`;
    const wk = summary(7), mo = summary(30);
    const earned = b.filter(z => z.ok).length;
    const timeline = Object.entries(got).sort((p, q) => q[1].localeCompare(p[1])).slice(0, 12).map(([k, d]) => { const z = b.find(y => y.key === k); return z ? `<li><span class="muted sm">${d}</span> ${z.icon}${z.tier || ''} <b>${esc(z.name)}</b></li>` : ''; }).join('');
    const rk = A.unvan ? A.unvan() : A.rank(x), lgL = A.leagueLevel ? A.leagueLevel() : actL, rd = A.readiness ? A.readiness(lgL) : null;
    return `${A.titleCard ? A.titleCard() : ''}
      ${rd && !rd.passed ? `<p class="sm muted rdline"><a href="#readiness">${T(`${lgL} yeterliliği`, `${lgL} proficiency`)}: %${rd.pct}</a>${rd.weak.length ? ` · ${T('eksik alanlar', 'gaps')}: ${rd.weak.slice(0, 3).map(w => `<a href="${w.href}">${esc(w.label)}</a>`).join(', ')}` : ''}</p>` : ''}
     <div class="grid sumgrid"><div class="card"><b>${T('Bu hafta', 'This week')}</b><p>${T(`${wk.k} kanji ve ${wk.w} kelime öğrendin; ${wk.r} soru çözdün (%${pc(wk.c, wk.r)} doğru), ${wk.min} dk çalıştın.`, `${wk.k} kanji, ${wk.w} words, ${wk.r} answers, ${wk.min} min.`)}</p></div>
      <div class="card"><b>${T('Son 30 gün', 'Last 30 days')}</b><p>${T(`${mo.k} kanji ve ${mo.w} kelime öğrendin; ${mo.r} soru çözdün (%${pc(mo.c, mo.r)} doğru), ${mo.min} dk çalıştın.`, `${mo.k} kanji, ${mo.w} words, ${mo.r} answers, ${mo.min} min.`)}</p></div></div>
     <div class="card"><div class="row between"><b>${T('Tüm seviyeler', 'All levels')}</b><span class="row nowrap"><span class="pill green">${T('Aktif', 'Active')}: ${actL} · %${actPct}</span><a class="btn sm" href="#levels">${T('Seviyeler', 'Levels')} →</a></span></div><div class="scroll"><table class="atable"><thead><tr><th></th><th class="num">${T('Ders', 'Lessons')}</th><th class="num">${T('Kelime', 'Words')}</th><th class="num">Kanji</th></tr></thead><tbody>
      ${rows.map(r => `<tr${r.L === actL ? ' class="act"' : ''}><td><b>${r.L}</b>${r.L === actL ? ` <span class="pill green sm">${T('aktif', 'active')}</span>` : ''}</td>${cell(r.les, r.lesN)}${cell(r.w, r.wN)}${cell(r.k, r.kN)}</tr>`).join('')}
      <tr class="total"><td><b>${T('TOPLAM', 'TOTAL')}</b></td>${cell(tot.les, tot.lesN)}${cell(tot.w, tot.wN)}${cell(tot.k, tot.kN)}</tr></tbody></table></div>
      <p class="muted sm">${T(`Kelime ve kanji, ustalık %100 olduğunda (Ayarlar'daki hedef: ${A.masteryGoal()} pekiştirme) "öğrenildi" sayılır. Ders: alıştırmada %80 ve üstü.`, 'Learned = 100% mastery.')}</p></div>
     <div class="card"><div class="row between"><b>${T('Başarımlar', 'Achievements')} ${earned}/${b.length}</b></div>
      ${(() => { // kazanılanlar ve en yakın olanlar önde; kalanı açılır listede (telefonda 41 rozet 4 ekran tutuyordu)
        const bd = z => `<div class="badge ${z.ok ? 'on' : ''}" title="${esc(z.desc)}"><span>${z.icon}${z.tier ? `<sup>${z.tier}</sup>` : ''}</span><b>${esc(z.name)}</b><small>${esc(z.desc)}</small>${!z.ok && z.prog != null ? `<div class="mbar"><i style="width:${Math.round(z.prog * 100)}%"></i></div>` : ''}</div>`;
        const on = b.filter(z => z.ok), near = b.filter(z => !z.ok).sort((x, y) => (y.prog || 0) - (x.prog || 0)), top = on.concat(near.slice(0, Math.max(3, 6 - on.length % 3))), rest = near.slice(top.length - on.length);
        return `<div class="badges">${top.map(bd).join('')}</div>${rest.length ? `<details class="badge-more"><summary>${T(`Diğer başarımlar (${rest.length})`, `More achievements (${rest.length})`)}</summary><div class="badges">${rest.map(bd).join('')}</div></details>` : ''}`;
      })()}
      ${timeline ? `<h4>${T('Son kazanılanlar', 'Recently earned')}</h4><ul class="tl">${timeline}</ul>` : ''}</div>
     ${ih.call(this, a)}`;
  };
}
setTimeout(() => A.checkBadges(), 1500);
})();
