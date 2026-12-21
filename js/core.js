/* Ronin Gakuen — çekirdek: durum, kayıt (bulut + cihaz), göç, aralıklı tekrar, ses, yardımcılar */
(function () {
'use strict';
const A = window.APP = {};
/* ---------- adresler: İngilizce URL, Türkçe iç adlar ----------
   Adres çubuğundaki rotalar İngilizcedir (#today, #lesson-1-2, #lv-n4-vocab …). Görünümler ve modüllerin
   ayrıştırıcıları iç (Türkçe) adlarla çalışır: location.hash'i okuyan her yer A.rt() ile iç ada çevirir.
   Eski Türkçe adresler (yer imleri, e-postalardaki bağlantılar) İngilizce karşılığına yönlendirilir. */
const RT_FULL = [['bugun', 'today'], ['yol', 'journey'], ['dersler', 'lessons'], ['kelime', 'vocab'], ['okuma', 'reading'], ['dinleme', 'listening'],
  ['sinavlar', 'exams'], ['deneme', 'mock-exam'], ['ilerleme', 'progress'], ['ayarlar', 'settings'], ['giris', 'login'], ['hesap', 'account'],
  ['profil', 'profile'], ['sosyal', 'social'], ['hikaye', 'stories'], ['radikal', 'radicals'], ['rehber', 'guide'], ['ses-lab', 'audio-lab'],
  ['gelistirici', 'developer'], ['sifre-yenile', 'reset-password'], ['seviyeler', 'levels'], ['seviye-tespit-sonuc', 'placement-result'],
  ['seviye-tespit', 'placement'], ['kana-tespit', 'kana-test'], ['tespit', 'kana-check'], ['kanji-okuma', 'kanji-readings'],
  ['hata-bildir', 'bug-report'], ['bildir', 'report'], ['n5-kelime', 'n5-vocab'], ['n5-okuma', 'n5-reading'], ['n5-dinleme', 'n5-listening'],
  ['zayif', 'weak-spots'], ['desteler', 'decks'], ['sozluk', 'dictionary'], ['dogal', 'natural']];
const RT_PRE = [['ders-', 'lesson-'], ['okux-x', 'reading-x'], ['okuma-', 'reading-'], ['dinleme-', 'listening-'], ['hafta-', 'week-'],
  ['sosyal-', 'social-'], ['hikaye-', 'story-'], ['radikal-', 'radical-'], ['yaz-', 'write-'], ['sozluk-', 'dictionary-']];
const RT_LV = [['ders', 'lesson'], ['kelime', 'vocab'], ['dinle', 'listening'], ['oku', 'reading'], ['sinav', 'exam'], ['bugun', 'today']];
// d = 0: Türkçe → İngilizce, d = 1: İngilizce → Türkçe. '#' ile ya da '#' olmadan verilebilir; tanınmayan adres aynen döner.
const rtConv = (h, d) => {
  h = String(h || ''); const pre = h[0] === '#' ? '#' : ''; if (pre) h = h.slice(1);
  let o = null, p, m;
  if ((p = RT_FULL.find(q => q[d] === h))) o = p[1 - d];
  else if ((p = RT_PRE.find(q => h.startsWith(q[d])))) o = p[1 - d] + h.slice(p[d].length);
  else if ((m = h.match(/^lv-(n[1-4])-([a-z]+)(-.*)?$/)) && (p = RT_LV.find(q => q[d] === m[2]))) o = `lv-${m[1]}-${p[1 - d]}${m[3] || ''}`;
  return pre + (o === null ? h : o);
};
A.enHash = h => rtConv(h, 0);
A.rt = h => rtConv(h, 1);
// eski Türkçe adres → İngilizce (ilk açılışta geçmişe kayıt eklemeden; sonraki değişimlerde diğer dinleyicilerden önce)
(() => { const en = A.enHash(location.hash); if (en !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + en); })();
window.addEventListener('hashchange', e => {
  const en = A.enHash(location.hash);
  if (en !== location.hash) { e.stopImmediatePropagation(); location.replace(en); }
});
// Satır içi onclick yerine (sıkı CSP satır içi olay işleyicilerine izin vermez): data-act ile ortak tıklama işleyicisi
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act;
  if (act === 'lvpick') A.openLevelPicker && A.openLevelPicker();
  else if (act === 'reload') location.reload();
  else if (act === 'closemodal') { const m = document.getElementById('modal'); if (m) m.hidden = true; }
  else if (act === 'back' && history.length > 1) { e.preventDefault(); history.back(); }
  else if (act === 'lsecmore') {
    const p = el.previousElementSibling;
    if (p && p.classList.contains('lsec-txt')) {
      const open = p.classList.toggle('open');
      el.setAttribute('aria-expanded', String(open));
      el.textContent = open ? (A.isEn() ? 'Show less' : 'Daha az göster') : (A.isEn() ? 'Show more' : 'Devamını göster');
    }
  }
});
const CFG = window.RG_FIREBASE || {};
A.accountsOn = !!(CFG.apiKey && CFG.projectId && !window.claude); // web sitesinde hesap sistemi (Firebase) yapılandırıldıysa
const JD = window.JD;

/* ---------- yardımcılar ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n);
const today = () => new Date().toLocaleDateString('sv-SE');
const addDays = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return t.toLocaleDateString('sv-SE'); };
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const toK = s => [...s].map(c => { const n = c.charCodeAt(0); return n >= 0x3041 && n <= 0x3096 ? String.fromCharCode(n + 0x60) : c; }).join('');
const toH = s => [...s].map(c => { const n = c.charCodeAt(0); return n >= 0x30a1 && n <= 0x30f6 ? String.fromCharCode(n - 0x60) : c; }).join('');
Object.assign(A, { $, $$, esc, shuffle, sample, today, addDays, dayDiff, toK, toH });

/* ---------- ruby / biçim ---------- */
const RUBY = /\{([^|{}]+)\|([^|{}]+)\}/g;
A.plain = s => String(s).replace(RUBY, '$1');
A.reading = s => String(s).replace(RUBY, '$2');
// Japonca/Türkçe karışık metni güvenli HTML'e çevirir: {漢字|かな} → ruby, **x** → kalın, __x__ → altı çizili, \n → satır
A.fmt = s => esc(String(s))
  .replace(/\{([^|{}]+)\|([^|{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>')
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  .replace(/__(.+?)__/g, '<u>$1</u>')
  .replace(/\n/g, '<br>');
// uzun ders paragraflarını mobilde katlanabilir yapar: eşiği aşan metin "Devamını oku" ile açılır
let foldSeq = 0;
A.foldHtml = (html, threshold) => {
  const plain = String(html == null ? '' : html).replace(/<[^>]+>/g, '');
  if (plain.length <= (threshold || 320)) return `<p>${html}</p>`;
  const id = 'fo' + (++foldSeq);
  const Tf = (a, b) => (A.T ? A.T(a, b) : a);
  return `<div class="foldp" id="${id}"><p>${html}</p><button type="button" class="foldbtn" data-fold="${id}">${Tf('Devamını oku ▾', 'Read more ▾')}</button></div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-fold]'); if (!b) return;
  const el = document.getElementById(b.dataset.fold); if (!el) return;
  const open = el.classList.toggle('open');
  const Tf = (a, bb) => (A.T ? A.T(a, bb) : a);
  b.textContent = open ? Tf('Daha az göster ▴', 'Show less ▴') : Tf('Devamını oku ▾', 'Read more ▾');
});

/* ---------- kana verisi ---------- */
const HROWS = [['a', 'あいうえお', 'a i u e o'], ['ka', 'かきくけこ', 'ka ki ku ke ko'], ['sa', 'さしすせそ', 'sa shi su se so'], ['ta', 'たちつてと', 'ta chi tsu te to'], ['na', 'なにぬねの', 'na ni nu ne no'], ['ha', 'はひふへほ', 'ha hi fu he ho'], ['ma', 'まみむめも', 'ma mi mu me mo'], ['ya', 'や_ゆ_よ', 'ya _ yu _ yo'], ['ra', 'らりるれろ', 'ra ri ru re ro'], ['wa', 'わ___を', 'wa _ _ _ o|wo'], ['n', 'ん____', 'n|nn _ _ _ _']];
const DROWS = [['ga', 'がぎぐげご', 'ga gi gu ge go'], ['za', 'ざじずぜぞ', 'za ji zu ze zo'], ['da', 'だぢづでど', 'da ji|di zu|du de do'], ['ba', 'ばびぶべぼ', 'ba bi bu be bo'], ['pa', 'ぱぴぷぺぽ', 'pa pi pu pe po']];
const YBASE = [['き', 'k'], ['し', 'sh'], ['ち', 'ch'], ['に', 'n'], ['ひ', 'h'], ['み', 'm'], ['り', 'r'], ['ぎ', 'g'], ['じ', 'j'], ['び', 'b'], ['ぴ', 'p']];
const ITEM = A.ITEM = {};
const KANA = A.KANA = { h: [], k: [] };
function addKana(script, ch, ro, set) { const c = script === 'k' ? toK(ch) : ch; const id = script + ':' + c; ITEM[id] = { id, kind: 'kana', script, ch: c, ro, set }; KANA[script].push(id); }
for (const sc of ['h', 'k']) {
  for (const [s, chs, ros] of HROWS) { const r = ros.split(' '); [...chs].forEach((c, i) => { if (c !== '_') addKana(sc, c, r[i].split('|'), s); }); }
  for (const [, chs, ros] of DROWS) { const r = ros.split(' '); [...chs].forEach((c, i) => addKana(sc, c, r[i].split('|'), 'dak')); }
  for (const [b, p] of YBASE) [['ゃ', 'a'], ['ゅ', 'u'], ['ょ', 'o']].forEach(([sm, v]) => { const plain = ['sh', 'ch', 'j'].includes(p); addKana(sc, b + sm, [p + (plain ? '' : 'y') + v], 'yoon'); });
}
A.HROWS = HROWS;
A.SIMILAR = ['ぬめあね', 'ねれわ', 'はほけ', 'さちき', 'るろ', 'いり', 'こに', 'シツンソ', 'クケタ', 'ウワフ', 'ナメ', 'ユコヨ', 'ヌス', 'チテ', 'マム', 'ソリン'];

/* ---------- N5 içerik dizinleri ---------- */
// İngilizce arayüz: içerik çevirileri ve İngilizce anlamlar (js/l10n.js)
if (window.RG_L10N) { RG_L10N.apply('n5', JD); RG_L10N.apply('common', JD); RG_L10N.swapMeanings(JD.vocab); RG_L10N.swapMeanings(JD.kanji); }
const N5 = A.N5 = { vocab: {}, kanji: {}, lessons: {}, reading: {}, listening: {}, plan: JD.plan, mock: JD.mock };
for (const v of JD.vocab) { N5.vocab[v.id] = v; ITEM[v.id] = { id: v.id, kind: 'word', ...v }; }
for (const k of JD.kanji) { N5.kanji[k.k] = k; ITEM['kj:' + k.k] = { id: 'kj:' + k.k, kind: 'kanji', ch: k.k, ...k }; }
for (const L of JD.lessons) { N5.lessons[L.id] = L; L.quiz.forEach((q, i) => { ITEM[`q:${L.id}:${i}`] = { id: `q:${L.id}:${i}`, kind: 'gram', q: q[0], a: q[1], o: q[2], ex: q[3], les: L.id }; }); }
for (const R of JD.reading) N5.reading[R.id] = R;
for (const D of JD.listening) N5.listening[D.id] = D;
N5.lessonOrder = JD.lessons.map(L => L.id);
N5.vocabIds = JD.vocab.map(v => v.id);
N5.kanjiIds = JD.kanji.map(k => 'kj:' + k.k);
N5.CATS = { if: 'Temel ifadeler', ai: 'Aile', in: 'İnsanlar', me: 'Meslekler', ok: 'Okul', ye: 'Yiyecek ve içecek', hy: 'Hayvanlar', rn: 'Renkler', sy: 'Sayılar ve sayaçlar', tr: 'Tarihler', st: 'Saatler ve zaman', ul: 'Ulaşım', mk: 'Mekânlar', al: 'Alışveriş', gn: 'Günlük yaşam', fi: 'Fiiller', si: 'Sıfatlar', zm: 'Zamirler ve soru kelimeleri', zr: 'Zarflar ve bağlaçlar' };

/* ---------- seviyeler (N4–N1 altyapısı) ---------- */
A.LEVELS = [
  { id: 'N5', ready: true, kanji: '~100', vocab: '~800', desc: 'Temel ifadeler, kana, basit cümleler. Yavaş ve net konuşmayı anlama.', topics: ['Kana', 'です/ます', 'Parçacıklar', 'て/ない/た formları', 'Sıfatlar', 'Karşılaştırma'] },
  { id: 'N4', ready: false, kanji: '~300', vocab: '~1.500', desc: 'Günlük konular, temel gramerin tamamı.', topics: ['Yeterlilik formu', 'Koşul: たら/ば/と/なら', 'Verme–alma (くれる)', 'Edilgen ve ettirgen', 'そうだ/ようだ/らしい', 'Temel keigo'] },
  { id: 'N3', ready: false, kanji: '~650', vocab: '~3.750', desc: 'Günlük metinler, gazete başlıkları, doğal hızda konuşmalar.', topics: ['〜ように/〜ために', '〜ばかり/〜はず/〜わけ', 'Keigo', 'Uzun metin okuma'] },
  { id: 'N2', ready: false, kanji: '~1.000', vocab: '~6.000', desc: 'Gazete ve dergi yazıları, genel konularda doğal konuşma.', topics: ['Yazı dili (である体)', '〜に対して/〜にとって', 'Kango ve wago'] },
  { id: 'N1', ready: false, kanji: '~2.000', vocab: '~10.000', desc: 'Soyut ve karmaşık metinler, akademik ve edebî Japonca.', topics: ['İleri gramer', 'Edebî/akademik metin', 'Hızlı doğal konuşma'] }
];

/* ---------- durum ---------- */
const blankLevel = () => ({ les: {}, rd: {}, ls: {}, wk: {}, mock: [], days: {}, cur: 0 });
const blank = () => ({ v: 2, upd: 0, created: today(), settings: { minutes: 30, kanaMode: 'type', furigana: true, level: 'N5', reviewGoal: 30 }, items: {}, log: {}, tests: [], lv: { N5: blankLevel(), N4: blankLevel(), N3: blankLevel(), N2: blankLevel(), N1: blankLevel() } });
A.blank = blank;
function migrate(o) { return uiTrEn(safeSettings(migrate0(clean(o)))); }
// Güvenlik (13 Ara): durum, yedekten içe aktarma / buluttan yükleme ile dışarıdan gelebilir ve birçok yerde
// HTML şablonuna kaçışsız yazılıyor. Bu yüzden yüklenen her durumdaki tüm metin değerlerinden ve anahtarlardan
// HTML/öznitelik bozabilecek karakterler (< > " ') atılır; ayarlar beklenen türe zorlanır. Uygulamanın kendi
// kaydettiği durumda bu karakterler hiç geçmediği için gerçek veri değişmez.
function clean(v, depth) {
  depth = depth || 0;
  if (depth > 12) return null;
  if (typeof v === 'string') return v.replace(/[<>"']/g, '');
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (v === null || typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.map(x => clean(x, depth + 1));
  if (typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) { if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue; o[k.replace(/[<>"']/g, '')] = clean(v[k], depth + 1); } return o; }
  return null;
}
function safeSettings(s) {
  if (!s || !s.settings) return s;
  const st = s.settings, d = blank().settings;
  const num = (k, lo, hi, def) => { const n = +st[k]; st[k] = Number.isFinite(n) && n >= lo && n <= hi ? n : def; };
  num('minutes', 1, 600, d.minutes); num('reviewGoal', 1, 1000, d.reviewGoal);
  if (st.masteryGoal != null) num('masteryGoal', 1, 50, 5);
  if (st.fs != null) num('fs', 50, 300, 100);
  if (!['N5', 'N4', 'N3', 'N2', 'N1'].includes(st.level)) st.level = 'N5';
  if (!['type', 'mc'].includes(st.kanaMode)) st.kanaMode = d.kanaMode;
  if (st.theme != null && !['auto', 'light', 'dark'].includes(st.theme)) st.theme = 'auto';
  for (const k of ['furigana', 'slow', 'sfx', 'celebrate', 'lbHide', 'calm']) if (st[k] != null) st[k] = !!st[k];
  return s;
}
// 9 Ara (kullanıcı kararı): şimdilik yalnız Türkçe ve İngilizce seçilebilir; diğer 8 dil paketi silinmedi, gizlendi.
// Bu dillerden birini seçmiş olanlar İngilizceye geçer.
const UI_LANGS = ['tr', 'en'];
const devUi = () => { try { return localStorage.getItem('rg-ui'); } catch (e) { return null; } };
function uiTrEn(s) { const d = devUi(); if (s && s.settings && d) s.settings.ui = d; if (s && s.settings && s.settings.ui && !UI_LANGS.includes(s.settings.ui)) s.settings.ui = 'en'; return s; }
function migrate0(o) {
  if (!o || typeof o !== 'object') return blank();
  if (o.v === 2) { const b = blank(); const s = Object.assign(b, o); s.settings = Object.assign(blank().settings, o.settings || {}); s.lv = Object.assign({}, o.lv || {}); for (const L of ['N5', 'N4', 'N3', 'N2', 'N1']) s.lv[L] = Object.assign(blankLevel(), (o.lv || {})[L] || {}); return s; }
  if (o.v === 1) { // ilk sürümden göç: hiçbir veri kaybolmaz
    const s = blank();
    s.upd = o.upd || 0; s.created = o.start || today();
    s.settings.kanaMode = o.kanaMode || 'type'; s.settings.reviewGoal = o.goal || 30;
    s.items = Object.assign({}, o.items || {});
    for (const [id, it] of Object.entries(s.items)) { // eski kelime kimlikleri (w:かな) → N5 kelime listesi
      if (!id.startsWith('w:')) continue;
      const kana = id.slice(2), v = JD.vocab.find(x => x.r === kana || x.w === kana);
      if (v && !s.items[v.id]) s.items[v.id] = it;
    }
    for (const [d, L] of Object.entries(o.log || {})) s.log[d] = { r: L.r || 0, c: L.c || 0, s: 0, sec: {} };
    s.tests = (o.tests || []).slice();
    s.migratedFrom = 1;
    return s;
  }
  return blank();
}
A.migrate = migrate;
let S = blank();
const GUEST = 'jpn-defter-v1'; // misafir / bu cihaz (önceki sürümlerle aynı anahtar: eski ilerleme korunur)
let LK = GUEST;
const loadLocal = k => { try { const raw = localStorage.getItem(k); if (raw) return migrate(JSON.parse(raw)); } catch (e) { } return null; };
S = loadLocal(LK) || uiTrEn(blank());
Object.defineProperty(A, 'S', { get: () => S, set: v => { S = v; } });
A.lv = () => S.lv.N5; // N5 programı her zaman N5 kaydını kullanır (aktif seviye ayrı)
A.GUEST_KEY = GUEST;
A.storeKey = () => LK;
A.peekLocal = k => loadLocal(k);
// Gerçek bir ilerleme var mı? (hesaba aktarma sorusu için)
A.hasProgress = st => !!st && (Object.keys(st.items || {}).length > 0 || Object.keys((st.lv && st.lv.N5 && st.lv.N5.les) || {}).length > 0 || (st.tests || []).length > 0);

/* ---------- kayıt: cihaz + bulut ---------- */
// remote: { get(): Promise<{exists, data()}>, set(obj): Promise } — Claude db belgesi ya da hesap (Firebase) belgesi
let docRef = null, writing = false, dirty = false, saveT = null;
const setSync = t => { const el = $('#sync'); if (el) el.textContent = t; };
A.setSync = setSync;
A.save = function () {
  S.upd = Date.now();
  try { localStorage.setItem(LK, JSON.stringify(S)); } catch (e) { }
  dirty = true; if (!saveT) saveT = setTimeout(() => { saveT = null; flush(); }, 120000); // buluta en fazla ~2 dk'da bir yazma (ücretsiz kotayı korur); sekme kapanınca hemen yazılır
};
// sekme kapanırken / arka plana geçerken bekleyen kaydı hemen gönder
addEventListener('pagehide', () => { A.flushNow(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') A.flushNow(); });
async function flush() {
  if (!docRef || writing || !dirty) return;
  writing = true; dirty = false; const ref = docRef;
  try { await ref.set(JSON.parse(JSON.stringify(S))); if (ref === docRef) setSync(A.syncOk || '☁️ Bulutta kayıtlı'); }
  catch (e) { dirty = true; setSync(e && e.code === 'quota_exceeded' ? '⚠️ Bulut kotası dolu — bu cihazda saklandı' : '⚠️ Bulut kaydı başarısız — bu cihazda saklandı, tekrar denenecek'); }
  writing = false; if (dirty && docRef && !saveT) saveT = setTimeout(() => { saveT = null; flush(); }, 6000);
}
A.flushNow = async () => { clearTimeout(saveT); saveT = null; if (dirty) await flush(); };
// Kayıt yerini değiştir (hesaba giriş / çıkış). Yerel önbellek anahtarı + uzak belge.
// Arayüz dili İngilizce mi (tek yardımcı; A.lang diye bir alan yok)
A.isEn = () => !!(A.S && A.S.settings && A.S.settings.ui === 'en');
A.switchStore = function (key) {
  clearTimeout(saveT); saveT = null; docRef = null; dirty = false; LK = key; A.remoteLoaded = null;
  S = loadLocal(key) || uiTrEn(blank());
};
// Seçili seviye ayrı zaman damgasıyla (settings.levelAt) korunur: durumun geri kalanı hangi kopyadan gelirse gelsin,
// seviye en son bilerek seçildiği kopyadan alınır. Böylece eski seviyeyle açılan bir cihaz/sekme (ya da bulut yüklenmeden
// yapılan bir kayıt) seçimi geri çeviremez.
const LVS_ALL = ['N5', 'N4', 'N3', 'N2', 'N1'];
function keepLevel(win, other) {
  const a = win && win.settings, b = other && other.settings;
  if (!a || !b || !LVS_ALL.includes(b.level)) return win;
  if ((+b.levelAt || 0) > (+a.levelAt || 0)) { a.level = b.level; a.levelAt = b.levelAt; }
  return win;
}
A.keepLevel = keepLevel;
// Uzak belgeyi bağla; yerel ile karşılaştırıp yeni olanı kullan.
A.attachRemote = async function (ref, onLoaded) {
  docRef = ref;
  const snap = await ref.get();
  if (ref !== docRef) return;
  const r = snap.exists ? snap.data() : null;
  const lvBefore = S.settings && S.settings.level;
  if (r && (r.upd || 0) > (S.upd || 0)) { S = keepLevel(migrate(JSON.parse(JSON.stringify(r))), S); try { localStorage.setItem(LK, JSON.stringify(S)); } catch (e) { } onLoaded && onLoaded(); }
  else if (r) keepLevel(S, r);
  A.remoteLoaded = ref; // buluttaki ilerleme okundu (tanıtım turu bunu bekler)
  const lvFix = r && r.settings && S.settings && r.settings.level !== S.settings.level; // buluttaki seviye geride kaldıysa düzelt
  if (lvFix && (S.upd || 0) <= (r.upd || 0)) S.upd = (r.upd || 0) + 1;
  if (lvBefore !== (S.settings && S.settings.level)) { try { localStorage.setItem(LK, JSON.stringify(S)); } catch (e) { } }
  if (!r || r.v !== 2 || (S.upd || 0) > (r.upd || 0)) { dirty = true; await flush(); }
  else setSync(A.syncOk || '☁️ Bulutla eşitlendi');
  return r;
};
A.detachRemote = () => { docRef = null; };
A.initCloud = async function (onLoaded) {
  const C = window.claude;
  if (!C || !C.use) { if (!A.accountsOn) setSync('💾 Bu cihazda kayıtlı'); return; }
  const timer = setTimeout(() => { if (!docRef) setSync('💾 Bulut yanıt vermedi — bu cihazda kayıtlı'); }, 10000);
  let db = null;
  try { db = await C.use('db'); } catch (e) { }
  if (!db) { clearTimeout(timer); setSync('💾 Bu cihazda kayıtlı'); return; }
  try { await A.attachRemote(db.doc('progress/main'), onLoaded); clearTimeout(timer); }
  catch (e) { clearTimeout(timer); docRef = null; setSync('💾 Bulut kullanılamıyor — bu cihazda kayıtlı'); }
};
A.pullCloud = async function () { // başka cihazdan dönüldüğünde
  if (!docRef || dirty || writing) return false;
  const ref = docRef;
  try { const snap = await ref.get(); const r = snap.exists ? snap.data() : null; if (ref === docRef && r && (r.upd || 0) > (S.upd || 0)) { S = keepLevel(migrate(JSON.parse(JSON.stringify(r))), S); try { localStorage.setItem(LK, JSON.stringify(S)); } catch (e) { } return true; } } catch (e) { }
  return false;
};

// Aynı tarayıcıda iki sekme / uygulama + sekme açıkken: diğer sekme daha yeni bir durum yazdıysa onu al.
// (Önceden eski sekme bir sonraki kayıtta kendi eski seviyesini geri yazıyordu.)
addEventListener('storage', e => {
  if (e.key !== LK || !e.newValue) return;
  let o; try { o = JSON.parse(e.newValue); } catch (err) { return; }
  if (!o || (o.upd || 0) <= (S.upd || 0)) return;
  if (A.sess) { keepLevel(S, o); return; } // ders/sınav sürerken durumu değiştirme; yalnız seviye seçimini al
  S = keepLevel(migrate(o), S); dirty = false;
  if (A.route) A.route();
});

/* ---------- günlük kayıt ve süre ---------- */
A.dayLog = (d = today()) => { const L = S.log[d] || (S.log[d] = { r: 0, c: 0, s: 0, sec: {} }); L.sec = L.sec || {}; L.s = L.s || 0; return L; };
// alan istatistiği: g gramer, rd okuma, ls dinleme, v kelime, k kanji, kn kana
A.stat = (area, ok) => { const L = A.dayLog(); const a = L.sec[area] || (L.sec[area] = [0, 0]); a[1]++; if (ok) a[0]++; };
let lastAct = Date.now();
['click', 'keydown', 'input', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastAct < 90000) { A.dayLog().s += 20; A.save(); } }, 20000);

/* ---------- aralıklı tekrar ---------- */
const INT = A.INT = [0, 1, 2, 4, 7, 14, 30, 90];
A.grade = function (id, ok) {
  const it = S.items[id] || { b: 0, n: 0, e: 0 };
  it.n = (it.n || 0) + 1;
  // Aynı gün tekrar tekrar doğru cevaplamak ya da zamanı gelmeden tekrar etmek kutuyu yükseltmez:
  // bir öğe ancak farklı günlerde, aralıklarla doğru hatırlanınca kalıcılaşır.
  const early = ok && (it.b || 0) > 0 && it.due && it.due > today();
  if (!early) {
    if (ok) it.b = Math.min(7, (it.b || 0) + 1); else { it.b = 1; it.e = (it.e || 0) + 1; }
    // performansa göre ayar: çok hata yapılan öğe daha sık gelir
    let gap = ok ? INT[it.b] : 1;
    if (ok && it.e >= 3 && gap > 2) gap = Math.max(2, Math.round(gap * 0.6));
    it.due = addDays(today(), gap);
  }
  it.l = today(); S.items[id] = it;
  const L = A.dayLog(); L.r++; if (ok) L.c++;
  const area = { kana: 'kn', kanji: 'k', word: 'v', gram: 'g' }[ITEM[id] && ITEM[id].kind];
  if (area) A.stat(area, ok);
  A.save();
};
A.box = id => (S.items[id] && S.items[id].b) || 0;
A.dueIds = () => Object.entries(S.items).filter(([id, it]) => ITEM[id] && ['kana', 'kanji', 'word', 'gram'].includes(ITEM[id].kind) && it.b > 0 && it.due <= today())
  .sort((a, b) => a[1].b - b[1].b || (a[1].due < b[1].due ? -1 : 1)).map(x => x[0]);
/* Seri. S.frz[gün]: kaçırılan gün için seri koruması — 'ad' (ödüllü reklam izlendi), 'pm' (Premium), 'ry' (ryo harcandı), 'no' (vazgeçildi).
   Dün kaçırıldıysa ve henüz karar verilmediyse seri "tehlikede" sayılır ama bugün bitene kadar bozulmaz (js/streak.js sorar).
   Böylece seri 0'a düşüp kurtarılınca geri zıplamaz (herkese açık özetteki seri günde en fazla 1 artabilir). */
const dayAct = x => S.log[x] && (S.log[x].r || S.log[x].s >= 60);
const dayFrz = x => !!S.frz && (S.frz[x] === 'ad' || S.frz[x] === 'pm' || S.frz[x] === 'ry');
A.streakPending = () => {
  const y = addDays(today(), -1), yy = addDays(y, -1);
  if (dayAct(y) || (S.frz && S.frz[y])) return null;
  return dayAct(yy) || dayFrz(yy) ? y : null;
};
A.streak = () => {
  let n = 0, d = today(); const p = A.streakPending(), ok = x => dayAct(x) || dayFrz(x) || x === p;
  if (!dayAct(d)) d = addDays(d, -1);
  while (ok(d)) { if (dayAct(d)) n++; d = addDays(d, -1); }
  return n;
};
A.streakFreeze = (day, how) => {
  S.frz = S.frz || {};
  S.frz[day] = how;
  const old = addDays(today(), -90); // eski kayıtlar silinir, durum büyümesin
  for (const k of Object.keys(S.frz)) if (k < old) delete S.frz[k];
  A.save();
};

/* Ryo (両, eski Japon altın parası): çalışarak kazanılan uygulama içi para; gerçek parayla satılmaz.
   Ayrı bir sayaç tutulmaz: her 10 XP 1 ryo kazandırır, bakiye = ⌊XP / 10⌋ − harcanan (S.ryo.sp).
   XP zaten çalışmadan (cevap, ders, deneme, okuma, dinleme) hesaplandığı için ryo da yalnız çalışarak gelir. */
A.RYO_PER_XP = 10;
A.RYO_FREEZE = 30; // bir günlük seri koruması
A.ryoEarned = () => { try { return Math.floor(A.xp().xp / A.RYO_PER_XP); } catch (e) { return 0; } };
A.ryo = () => Math.max(0, A.ryoEarned() - ((S.ryo && S.ryo.sp) || 0));
A.ryoSpend = n => {
  if (!(n > 0) || A.ryo() < n) return false;
  S.ryo = S.ryo || {}; S.ryo.sp = (S.ryo.sp || 0) + n;
  A.save(); return true;
};

/* ---------- ses (sentetik) ---------- */
let ttsApi = null, jaVoices = [];
A.audio = { kind: 'yok' };
function pickVoices() { try { jaVoices = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang)); A.audio.kind = jaVoices.length ? 'cihaz' : (ttsApi ? 'claude' : 'yok'); } catch (e) { } }
try { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; } catch (e) { }
A.setTts = t => { ttsApi = t; if (!jaVoices.length && t) A.audio.kind = 'claude'; };
A.canSpeak = () => !!(jaVoices.length || ttsApi);
A.audioLabel = () => A.audio.kind === 'cihaz' ? 'Sentetik ses: cihazınızın Japonca sesi (insan kaydı değildir)' : A.audio.kind === 'claude' ? 'Sentetik ses: çevrimiçi ses (insan kaydı değildir)' : 'Bu cihazda Japonca ses bulunamadı';
function utter(text, voice, pitch) { return new Promise(res => { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; if (voice) u.voice = voice; u.rate = 0.85; u.pitch = pitch || 1; u.onend = res; u.onerror = res; speechSynthesis.speak(u); } catch (e) { res(); } }); }
// metni (ruby'li olabilir) okur; "A: ..." satırlarını konuşmacı olarak böler
A.speak = async function (text) {
  const lines = String(text).split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.match(/^([^:：]{1,12})[:：]\s*(.*)$/); return m ? { who: m[1], t: m[2] } : { who: '', t: l };
  });
  const speakers = [...new Set(lines.map(l => l.who).filter(Boolean))];
  if (jaVoices.length) {
    try { speechSynthesis.cancel(); } catch (e) { }
    for (const l of lines) { const i = speakers.indexOf(l.who); await utter(A.reading(l.t), jaVoices[(i < 0 ? 0 : i) % jaVoices.length], i === 1 ? 1.25 : 1); }
    return true;
  }
  if (ttsApi) {
    const voices = ['rounded', 'airy', 'glassy', 'buttery'];
    try { await ttsApi.speak(lines.map(l => ({ text: A.reading(l.t), voice: voices[Math.max(0, speakers.indexOf(l.who)) % 4], language: 'ja' })), { rate: 0.85 }); return true; } catch (e) { }
  }
  A.toast('Bu cihazda Japonca ses kullanılamıyor'); return false;
};
A.stopSpeak = () => { try { speechSynthesis.cancel(); } catch (e) { } try { ttsApi && ttsApi.stop(); } catch (e) { } };

/* ---------- arayüz yardımcıları ---------- */
let toastT;
A.toast = t => { const el = $('#toast'); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2800); };
A.copyText = async function (t) {
  try { await navigator.clipboard.writeText(t); A.toast('Kopyalandı'); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = t; ta.className = 'copybox'; document.body.appendChild(ta); ta.select(); A.toast('Metni seçip kopyala; bitince dışarı dokun'); ta.onblur = () => ta.remove(); ta.focus(); }
};
A.bindSay = root => (root || document).querySelectorAll('[data-say]').forEach(b => { b.onclick = e => { e.stopPropagation(); A.speak(b.dataset.say); }; });
A.sayBtn = (text, label) => A.canSpeak() ? `<button class="btn sm" data-say="${esc(text)}" aria-label="Dinle">🔊${label ? ' ' + label : ''}</button>` : '';
})();
