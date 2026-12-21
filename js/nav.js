/* Ronin Gakuen — gezinme (2026-12-15 talimatı, bölüm 2–3, 5).
   Eski düz menü (#nav, 20'ye yakın eşit giriş) gizlenir ama silinmez: başka modüller hâlâ ona yazabilir, bir şey kırılmaz.
   Yerine yedi ana alan gelir; her alanın alt sayfaları gruplanır. Hiçbir sayfa silinmez, yalnız yeri değişir.
     Bugün · Yolculuk (öğrenme yolu, Kitsune'nin Yolu) · Öğren (Program, Dersler, Kana, Kanji, Kelime, Okuma, Dinleme)
     Sınavlar · Topluluk (Arkadaşlar, Sıralama, Discord) · Profil (Profil, İlerleme, Unvanlar, Başarımlar) · Ayarlar
   Üç ayrı düzen (css/nav.css):
     telefon ≤760   altta 5 sekme: Bugün · Yolculuk · Öğren · Sınavlar · Daha fazla (alttan açılan sayfa)
     tablet 761–1023 üstte 7 ana alan + alanın alt sayfa şeridi
     masaüstü ≥1024 solda gruplu, açılır alt menülü ve daraltılabilir yan menü
   Ayrıca: "Öğren" ana sayfası (#learn) ve "Başarımlar" sayfası (#achievements). Bildir menüden kalktı; yerine js/feedback.js. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = s => document.querySelector(s);

// ---- simgeler: sade çizgi, 24 px, metinle birlikte (yalnız simge değil) ----
const P = {
  bugun: '<path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  yol: '<path d="M2.5 5.5c5 1.3 14 1.3 19 0M5 9.5h14M7 6.3V21M17 6.3V21"/>',
  ogren: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5V5.5M8 7.5h8M8 11h6"/>',
  sinav: '<path d="M9 3.5h6v3H9zM7.5 5H5v16h14V5h-2.5M8.5 13.5l2.5 2.5 4.5-5"/>',
  topluluk: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.6.2 4.5 2.2 4.5 5"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"/>',
  ayarlar: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  rehber: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6M12 16.8v.4"/>',
  dev: '<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15"/>',
  premium: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
  more: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  fold: '<path d="M14.5 6 8.5 12l6 6"/>',
  fb: '<path d="M4 5.5h16v10H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'
};
const ic = k => `<svg class="rg-ic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[k] || ''}</svg>`;
// Yolculuk ilk haftada gizli kalıyordu (emir, 21 Ara): kayıttan sonraki 7 gün, #journey hiç açılmadıysa
// menüdeki simgesinde küçük bir "yeni" rozeti çıkar; A.S.jSeen yazılınca (js/path.js) kalıcı olarak söner.
const jNew = () => { try { if (!A.S || A.S.jSeen) return false; const t = Date.parse(A.S.created || ''); return !isNaN(t) && (Date.now() - t) / 864e5 <= 7; } catch (e) { return false; } };
const icw = k => `<span class="rg-icw">${ic(k)}${k === 'yol' && jNew() ? '<i class="rg-dot" aria-hidden="true"></i>' : ''}</span>`;
const label = (id, t) => esc(t) + (id === 'yol' && jNew() ? `<span class="sr-only"> (${T('yeni', 'new')})</span>` : '');

// ---- yapı ----
// Unvanlar (#titles) ve Sıralama (#leaderboard) sayfaları ayrı bir güncellemeyle (js/titles.js, js/league.js) gelir;
// o dosyalar yokken menüde ölü bağlantı olmasın
const has = k => k === 'titles' ? !!A.titleCard : k === 'leaderboard' ? !!A.lgSync : true;
const G = () => G0().map(g => g.kids ? Object.assign(g, { kids: g.kids.filter(([k]) => has(k)) }) : g);
const G0 = () => [
  { id: 'bugun', href: '#today', t: T('Bugün', 'Today') },
  { id: 'yol', href: '#journey', t: T('Yolculuk', 'Journey'), kids: [['yol', '#journey', T('Öğrenme yolu', 'Learning path')], ['hikaye', '#stories', T("Kitsune'nin Yolu", "The Way of the Kitsune")]] },
  { id: 'ogren', href: '#learn', t: T('Öğren', 'Learn'), kids: [['learn', '#learn', T('Genel bakış', 'Overview')], ['program', '#program', T('Program', 'Plan')], ['dersler', '#lessons', T('Dersler', 'Lessons')], ['kana', '#kana', 'Kana'], ['kanji', '#kanji', 'Kanji'], ['kelime', '#vocab', T('Kelime', 'Vocabulary')], ['okuma', '#reading', T('Okuma', 'Reading')], ['dinleme', '#listening', T('Dinleme', 'Listening')], ['desteler', '#decks', T('Destelerim', 'My decks')], ['dogal', '#natural', T('Doğal Japonca', 'Natural Japanese')], ['sozluk', '#dictionary', T('Sözlük', 'Dictionary')]] },
  { id: 'sinav', href: '#exams', t: T('Sınavlar', 'Exams'), kids: [['sinavlar', '#exams', T('Sınavlar', 'Exams')], ['deneme', '#mock-exam', T('Deneme sınavı', 'Mock exam')], ['seviye-tespit', '#placement', T('Seviye tespiti', 'Placement')], ['zayif', '#weak-spots', T('Zayıf noktalar', 'Weak spots')]] },
  { id: 'topluluk', href: '#social', t: T('Topluluk', 'Community'), kids: [['sosyal', '#social', T('Arkadaşlar', 'Friends')], ['leaderboard', '#leaderboard', T('Sıralama', 'Leaderboard')], ['community', '#community', 'Discord']] },
  { id: 'profil', href: '#profile', t: T('Profil', 'Profile'), kids: [['profil', '#profile', T('Profil', 'Profile')], ['ilerleme', '#progress', T('İlerleme', 'Progress')], ['titles', '#titles', T('Unvanlar', 'Titles')], ['achievements', '#achievements', T('Başarımlar', 'Achievements')]] },
  { id: 'ayarlar', href: '#settings', t: T('Ayarlar', 'Settings') }
];
// Geliştirici paneli yalnız yetkili hesapta görünür: account.js bunu eski menüye ekler; yeni menü oradan okur
const isDev = () => !!document.querySelector('#nav [data-h=gelistirici]');
const EXTRA = () => [['rehber', '#guide', T('Rehber', 'Guide')], ['premium', '#premium', 'Premium']].concat(isDev() ? [['dev', '#developer', T('Geliştirici', 'Developer')]] : []);

// adres → { g: ana alan, k: alt sayfa }
function where() {
  let h = '';
  try { h = decodeURIComponent(A.rt((location.hash || '#today').slice(1))); } catch (e) { h = (location.hash || '').slice(1); }
  if (!h || h === 'bugun') return { g: 'bugun', k: 'bugun' };
  let m;
  if ((m = h.match(/^lv-n[1-4](?:-([a-z]+))?/))) {
    const s = m[1] || 'dersler';
    if (s === 'bugun') return { g: 'bugun', k: 'bugun' };
    if (s === 'sinav') return { g: 'sinav', k: 'sinavlar' };
    return { g: 'ogren', k: { ders: 'dersler', kelime: 'kelime', kanji: 'kanji', dinle: 'dinleme', oku: 'okuma', program: 'program' }[s] || 'dersler' };
  }
  const R = [
    [/^(yol|seviyeler|readiness)$/, 'yol', 'yol'], [/^hikaye/, 'yol', 'hikaye'],
    [/^learn$/, 'ogren', 'learn'], [/^program/, 'ogren', 'program'], [/^(dersler|ders-)/, 'ogren', 'dersler'],
    [/^(kana|tespit)/, 'ogren', 'kana'], [/^(kanji|radikal|yaz-|n5-kanji)/, 'ogren', 'kanji'], [/^(kelime|n5-kelime)/, 'ogren', 'kelime'],
    [/^(okuma|okux|n5-okuma)/, 'ogren', 'okuma'], [/^(dinleme|n5-dinleme|ses-lab)/, 'ogren', 'dinleme'],
    [/^(sinavlar|hafta-)/, 'sinav', 'sinavlar'], [/^deneme/, 'sinav', 'deneme'], [/^seviye-tespit/, 'sinav', 'seviye-tespit'], [/^zayif/, 'sinav', 'zayif'], [/^desteler/, 'ogren', 'desteler'], [/^dogal/, 'ogren', 'dogal'], [/^sozluk/, 'ogren', 'sozluk'],
    [/^(sosyal|u-)/, 'topluluk', 'sosyal'], [/^leaderboard/, 'topluluk', 'leaderboard'], [/^community/, 'topluluk', 'community'],
    [/^(profil|hesap|account)$/, 'profil', 'profil'], [/^ilerleme/, 'profil', 'ilerleme'], [/^(titles|ryo)/, 'profil', 'titles'], [/^achievements/, 'profil', 'achievements'],
    [/^ayarlar/, 'ayarlar', 'ayarlar'], [/^rehber/, 'more', 'rehber'], [/^premium/, 'more', 'premium'], [/^(bildir|hata-bildir)$/, 'more', 'bildir'], [/^gelistirici/, 'more', 'dev']
  ];
  for (const [re, g, k] of R) if (re.test(h)) return { g, k };
  return { g: '', k: h };
}
A.navWhere = where;

const LS = 'rg-nav-c';
const collapsed = () => { try { const v = localStorage.getItem(LS); if (v !== null) return v === '1'; } catch (e) { } return innerWidth < 1280; };

function sideHtml() {
  const w = where();
  const grp = g => {
    const on = w.g === g.id, open = on && g.kids;
    const kids = g.kids ? `<ul class="rg-kids" id="rgk-${g.id}" ${open ? '' : 'hidden'}>${g.kids.map(([k, href, t]) => `<li><a href="${href}" data-k="${k}" class="${on && w.k === k ? 'on' : ''}" ${on && w.k === k ? 'aria-current="page"' : ''}>${esc(t)}</a></li>`).join('')}</ul>` : '';
    return `<li class="rg-g ${on ? 'on' : ''}" data-g="${g.id}"><div class="rg-row"><a class="rg-a" href="${g.href}" data-g="${g.id}" ${on && (!g.kids || w.k === g.kids[0][0]) ? 'aria-current="page"' : ''} title="${esc(g.t)}">${icw(g.id)}<span class="nl">${label(g.id, g.t)}</span></a>${g.kids ? `<button type="button" class="rg-x" aria-expanded="${open ? 'true' : 'false'}" aria-controls="rgk-${g.id}" aria-label="${esc(T(g.t + ' alt sayfaları', g.t + ' pages'))}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m7 10 5 5 5-5"/></svg></button>` : ''}</div>${kids}</li>`;
  };
  return `<ul class="rg-list">${G().map(grp).join('')}</ul>
   <ul class="rg-list rg-foot">${EXTRA().map(([k, href, t]) => `<li class="rg-g ${w.k === k ? 'on' : ''}"><div class="rg-row"><a class="rg-a" href="${href}" title="${esc(t)}" ${w.k === k ? 'aria-current="page"' : ''}>${ic(k)}<span class="nl">${esc(t)}</span></a></div></li>`).join('')}
    <li class="rg-g"><div class="rg-row"><button type="button" class="rg-a" data-feedback title="${esc(T('Bu sayfa hakkında geri bildirim', 'Feedback about this page'))}">${ic('fb')}<span class="nl">${esc(T('Geri bildirim', 'Feedback'))}</span></button></div></li>
    <li class="rg-g"><div class="rg-row"><button type="button" class="rg-a rg-fold" id="rg-fold" aria-pressed="${collapsed() ? 'true' : 'false'}" title="${esc(T('Menüyü daralt / genişlet', 'Collapse / expand menu'))}">${ic('fold')}<span class="nl">${esc(T('Menüyü daralt', 'Collapse menu'))}</span></button></div></li></ul>`;
}
function barHtml() {
  const w = where(), g = G(), pick = ['bugun', 'yol', 'ogren', 'sinav'];
  const item = x => `<a href="${x.href}" class="rg-b ${w.g === x.id ? 'on' : ''}" ${w.g === x.id ? 'aria-current="page"' : ''}>${icw(x.id)}<span>${label(x.id, x.t)}</span></a>`;
  const moreOn = !pick.includes(w.g) && w.g !== '';
  return pick.map(id => item(g.find(x => x.id === id))).join('') + `<button type="button" class="rg-b ${moreOn ? 'on' : ''}" id="rg-more" aria-haspopup="dialog" aria-expanded="false">${ic('more')}<span>${esc(T('Daha fazla', 'More'))}</span></button>`;
}
function moreHtml() {
  const w = where(), g = G();
  const sec = x => `<section class="rgm-sec"><h3>${ic(x.id)}<span>${esc(x.t)}</span></h3><div class="rgm-links">${(x.kids || [[x.id, x.href, x.t]]).map(([k, href, t]) => `<a href="${href}" class="${w.k === k ? 'on' : ''}">${esc(t)}</a>`).join('')}</div></section>`;
  return `<div class="rgm-bg" data-close></div><div class="rgm-box" role="dialog" aria-modal="true" aria-label="${esc(T('Daha fazla', 'More'))}">
    <div class="rgm-head"><b>${esc(T('Daha fazla', 'More'))}</b><button type="button" class="btn sm" data-close aria-label="${esc(T('Kapat', 'Close'))}">✕</button></div>
    ${['profil', 'topluluk'].map(id => sec(g.find(x => x.id === id))).join('')}
    <section class="rgm-sec"><div class="rgm-links rgm-row">${[['ayarlar', '#settings', T('Ayarlar', 'Settings')]].concat(EXTRA()).map(([k, href, t]) => `<a href="${href}" class="rgm-big ${w.k === k ? 'on' : ''}">${ic(k)}<span>${esc(t)}</span></a>`).join('')}<button type="button" class="rgm-big" data-feedback>${ic('fb')}<span>${esc(T('Geri bildirim', 'Feedback'))}</span></button></div></section>
    <p class="rgm-tip muted">${esc(T("Kitsune'nin Yolu, Yolculuk sekmesinde; Program, Kana, Kanji, Kelime, Okuma ve Dinleme, Öğren sekmesinde.", "The Way of the Kitsune is under Journey; Plan, Kana, Kanji, Vocabulary, Reading and Listening are under Learn."))}</p></div>`;
}
function subHtml() {
  const w = where(), g = G().find(x => x.id === w.g);
  if (!g || !g.kids) return '';
  return `<div class="rg-sub-in">${g.kids.map(([k, href, t]) => `<a href="${href}" class="${w.k === k ? 'on' : ''}" ${w.k === k ? 'aria-current="page"' : ''}>${esc(t)}</a>`).join('')}</div>`;
}

let side, bar, sub, more;
function mount() {
  const old = document.getElementById('nav'), main = document.querySelector('main');
  if (!old || !main || document.getElementById('rgnav')) return;
  document.documentElement.classList.add('rg-newnav');
  side = document.createElement('nav'); side.id = 'rgnav'; side.className = 'rgnav'; side.setAttribute('aria-label', T('Ana menü', 'Main menu'));
  old.after(side);
  bar = document.createElement('nav'); bar.id = 'rgbar'; bar.className = 'rgbar'; bar.setAttribute('aria-label', T('Alt menü', 'Bottom menu'));
  document.body.appendChild(bar);
  sub = document.createElement('nav'); sub.id = 'rgsub'; sub.className = 'rgsub'; sub.setAttribute('aria-label', T('Bölüm sayfaları', 'Section pages'));
  main.before(sub); // #view'in içi her rotada yeniden yazılır; şerit dışarıda durur
  // klavye ve ekran okuyucu: menüyü atlayıp içeriğe geç (yalnız odaklanınca görünür)
  const skip = document.createElement('button'); skip.type = 'button'; skip.className = 'rg-skip'; skip.textContent = T('İçeriğe geç', 'Skip to content');
  skip.onclick = () => { main.setAttribute('tabindex', '-1'); main.focus(); };
  document.body.insertBefore(skip, document.body.firstChild);
  more = document.createElement('div'); more.id = 'rgmore'; more.hidden = true;
  document.body.appendChild(more);
  side.addEventListener('click', e => {
    const x = e.target.closest('.rg-x');
    if (x) { const ul = document.getElementById(x.getAttribute('aria-controls')); const open = x.getAttribute('aria-expanded') !== 'true'; x.setAttribute('aria-expanded', String(open)); if (ul) ul.hidden = !open; return; }
    if (e.target.closest('#rg-fold')) { const c = !document.body.classList.contains('nav-c'); try { localStorage.setItem(LS, c ? '1' : '0'); } catch (er) { } applyFold(); }
  });
  bar.addEventListener('click', e => { if (e.target.closest('#rg-more')) openMore(true); });
  more.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target.closest('a') || e.target.closest('[data-feedback]')) openMore(false); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !more.hidden) openMore(false); });
  addEventListener('resize', () => { if (!localStorageSet()) applyFold(); });
  render();
}
const localStorageSet = () => { try { return localStorage.getItem(LS) !== null; } catch (e) { return false; } };
// üst çubuğun yüksekliği: telefonda/tablette yapışkan şeritler onun altına otursun
function headH() { const h = document.querySelector('header'); if (h) document.documentElement.style.setProperty('--rg-hh', (getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0) + 'px'); }
function applyFold() { headH(); document.body.classList.toggle('nav-c', collapsed()); const f = document.getElementById('rg-fold'); if (f) f.setAttribute('aria-pressed', String(collapsed())); }
function openMore(on) {
  if (!more) return;
  if (on) { more.innerHTML = moreHtml(); more.hidden = false; document.body.classList.add('rg-sheet'); const f = more.querySelector('.rgm-box a, .rgm-box button'); f && f.focus(); }
  else { more.hidden = true; more.innerHTML = ''; document.body.classList.remove('rg-sheet'); const b = document.getElementById('rg-more'); b && b.focus({ preventScroll: true }); }
  const b = document.getElementById('rg-more'); if (b) b.setAttribute('aria-expanded', String(!!on));
}
// eski menü değişince (giriş/çıkış, geliştirici bağlantısı) yeni menüyü yeniden çiz
const oldNav = document.getElementById('nav');
if (oldNav) new MutationObserver(() => { const d = isDev(); if (d !== render.dev) { render.dev = d; render(); } }).observe(oldNav, { childList: true });
function render() {
  if (!side) return;
  // açık tutulan grupları koru
  const keep = [...side.querySelectorAll('.rg-x[aria-expanded="true"]')].map(x => x.getAttribute('aria-controls'));
  const top0 = side.querySelector('.rg-list'), st = top0 ? top0.scrollTop : 0; // üst bölümün kaydırma yeri sayfa değişince korunsun
  side.innerHTML = sideHtml();
  keep.forEach(id => { const ul = document.getElementById(id), x = side.querySelector(`[aria-controls="${id}"]`); if (ul && x) { ul.hidden = false; x.setAttribute('aria-expanded', 'true'); } });
  if (st) { const t1 = side.querySelector('.rg-list'); if (t1) t1.scrollTop = st; }
  bar.innerHTML = barHtml();
  const s = subHtml(); sub.innerHTML = s; sub.hidden = !s;
  document.body.dataset.rgg = where().g || 'x';
  applyFold();
  const on = sub.querySelector('a.on'); if (on && on.scrollIntoView && sub.scrollWidth > sub.clientWidth) { const c = sub.firstElementChild; c.scrollLeft = on.offsetLeft - 16; }
}
A.navRender = render;

/* ================= ÖĞREN ana sayfası (#learn) =================
   Yedi öğrenme aracını tek yerde toplar: her biri ne işe yarar, ne kadarı bitti, nereden devam edilir. */
const TOOLS = () => [
  ['program', '#program', '予', T('Program', 'Plan'), T('Gün gün çalışma planı. Ne yapacağını düşünmeden ilerle.', 'A day-by-day plan; just follow it.')],
  ['dersler', '#lessons', '文', T('Dersler', 'Lessons'), T('Dil bilgisi konuları, örnekler ve mini sınav.', 'Grammar topics with examples and a mini quiz.')],
  ['kana', '#kana', 'あ', 'Kana', T('Hiragana ve katakana tabloları ve testleri.', 'Hiragana and katakana charts and drills.')],
  ['kanji', '#kanji', '字', 'Kanji', T('Çizgi sırası, okunuşlar ve tekrar.', 'Stroke order, readings and review.')],
  ['kelime', '#vocab', '語', T('Kelime', 'Vocabulary'), T('Kartlarla yeni kelime, aralıklı tekrar.', 'New words with cards and spaced review.')],
  ['okuma', '#reading', '読', T('Okuma', 'Reading'), T('Kısa metinler, çeviri ve sorular.', 'Short texts with translation and questions.')],
  ['dinleme', '#listening', '聴', T('Dinleme', 'Listening'), T('Dikte, anlama ve gölge okuma.', 'Dictation, comprehension and shadowing.')],
  ['dogal', '#natural', '生', T('Doğal Japonca', 'Natural Japanese'), T('Sınavdan bağımsız, gerçek kullanımda en sık geçen kelimeler.', 'Exam-independent: the most common words in real-world use.')],
  ['desteler', '#decks', '束', T('Destelerim', 'My decks'), T('Kendi destelerin ve hazır kütüphaneden kelime/kanji setleri.', 'Your own decks and ready-made word/kanji sets.')]
];
function learnStats(L) {
  const N5 = window.N5 || A.N5;
  if (L === 'N5' && A.n5Progress && N5) {
    const p = A.n5Progress().parts, kana = Object.keys(A.ITEM || {}).filter(id => /^[hk]:/.test(id));
    const R = Object.values(N5.reading || {}), D = Object.values(N5.listening || {});
    const total = (A.PLAN || []).length, dd = (A.PLAN || []).filter((_, i) => A.dayDone && A.dayDone(i)).length;
    return {
      program: [dd, total], dersler: [p.lessons.done, p.lessons.total], kana: [A.learned ? A.learned(kana) : 0, kana.length],
      kanji: [p.kanji.done, p.kanji.total], kelime: [p.vocab.done, p.vocab.total],
      okuma: [R.filter(r => A.readingDone && A.readingDone(r.id)).length, R.length], dinleme: [D.filter(d => A.listenDone && A.listenDone(d.id)).length, D.length],
      dogal: natStat()
    };
  }
  const q = A.levelProgress && A.levelProgress(L); if (!q) return null;
  return { dersler: [q.lesDone, q.lesN], kanji: [q.kl, q.kanji], kelime: [q.wl, q.words], okuma: [q.rd, q.rdN], dinleme: [q.ls, q.lsN], dogal: natStat() };
}
// Doğal Japonca kutucuğu için seviye çubuğu: bir sonraki NLV eşiğine kalan kelime (js/perks.js)
function natStat() { try { if (!A.natLevel) return null; const v = A.natLevel(); return [v.n, v.next ? v.next[0] : v.n]; } catch (e) { return null; } }
V.learn = {
  html() {
    const L = A.activeLevel ? A.activeLevel() : 'N5', st = learnStats(L), due = A.dueIds ? A.dueIds().length : 0;
    const N5 = window.N5 || A.N5, nx = L === 'N5' && N5 && A.lessonPassed ? N5.lessonOrder.find(id => !A.lessonPassed(id)) : null;
    const pc = (a, b) => (b ? Math.round(a / b * 100) : 0);
    const rows = TOOLS().map(([k, href, g, t, d]) => {
      const s = st && st[k];
      return `<a class="lt-item" href="${href}"><span class="lt-ic jp" lang="ja" aria-hidden="true">${g}</span><span class="lt-t"><b>${esc(t)}</b><small>${esc(d)}</small>${s ? `<span class="lt-bar" role="img" aria-label="${s[0]}/${s[1]}"><i style="width:${pc(s[0], s[1])}%"></i></span>` : ''}</span><span class="lt-n">${s ? `<b>${s[0]}</b><small>/${s[1]}</small>` : ''}</span><span class="lt-go" aria-hidden="true">›</span></a>`;
    }).join('');
    return `<section class="hero lt-hero"><div><div class="lvl-tag">学ぶ · ${esc(T('Öğren', 'Learn'))} · JLPT ${esc(L)}</div><h2>${esc(T('Öğrenme araçları', 'Learning tools'))}</h2>
      <p class="lead">${esc(T('Hepsi aynı ilerlemeye yazar. Ne çalışacağını bilmiyorsan Bugün sayfası sıradaki adımı seçer.', 'Everything feeds the same progress. Not sure what to study? Today picks the next step.'))}</p>
      <div class="row hero-acts"><a class="btn pri" href="#today">${esc(T('Bugünün planına git', "Go to today's plan"))}</a>${due ? `<a class="btn ind" href="#vocab">${esc(T(`${due} tekrar bekliyor`, `${due} reviews due`))}</a>` : ''}</div></div></section>
      ${nx ? `<a class="lt-next" href="#lesson-${nx.replace('.', '-')}"><span class="lt-ic jp" aria-hidden="true">次</span><span class="lt-t"><small>${esc(T('Sıradaki ders', 'Next lesson'))}</small><b>${esc(nx)} · ${esc(N5.lessons[nx].title)}</b></span><span class="lt-go" aria-hidden="true">›</span></a>` : ''}
      ${!st ? `<p class="muted sm lt-load" role="status">${esc(T(`${L} ilerlemesi yükleniyor…`, `Loading ${L} progress…`))}</p>` : ''}
      <div class="lt-list">${rows}</div>
      <section class="card lt-more"><h3>${esc(T('Yardımcı sayfalar', 'Helper pages'))}</h3><div class="row"><a class="btn sm" href="#radicals">${esc(T('Radikaller', 'Radicals'))}</a><a class="btn sm" href="#kana-check">${esc(T('Kana tespiti', 'Kana check'))}</a><a class="btn sm" href="#guide">${esc(T('Nasıl çalışmalıyım?', 'How should I study?'))}</a></div></section>`;
  },
  bind() {
    const L = A.activeLevel ? A.activeLevel() : 'N5';
    if (L !== 'N5' && A.loadLevel && !(A.levelProgress && A.levelProgress(L))) A.loadLevel(L).then(() => { if (/^#learn/.test(location.hash) && !A.sess) A.route(); }).catch(() => {
      const m = document.querySelector('.lt-load'); if (!m) return;
      m.innerHTML = `${esc(T('İlerleme yüklenemedi; bağlantını kontrol et.', 'Could not load progress; check your connection.'))} <button type="button" class="btn sm" id="lt-retry">${esc(T('Tekrar dene', 'Try again'))}</button>`;
      m.classList.add('bad'); const b = document.getElementById('lt-retry'); if (b) b.onclick = () => A.route();
    });
  }
};

/* ================= BAŞARIMLAR (#achievements) =================
   Kazanılanlar, en yakın olanlar (ilerleme çubuğuyla) ve kalanlar ayrı bölümlerde. Veri: A.badges() (motivation.js). */
V.achievements = {
  html(arg) {
    const b = A.badges ? A.badges() : [];
    if (!b.length) return `<h2>${esc(T('Başarımlar', 'Achievements'))}</h2><div class="card empty-st"><p>${esc(T('Başarım listesi yüklenemedi. Sayfayı yenilemeyi dene.', 'Could not load achievements. Try reloading.'))}</p></div>`;
    const cats = A.badgeCats ? A.badgeCats() : [['all', '', '']], catOf = z => (A.badgeCat ? A.badgeCat(z) : 'habit');
    const got = A.S.bdg || {}, on = b.filter(z => z.ok);
    const near = b.filter(z => !z.ok && z.prog > 0).sort((x, y) => y.prog - x.prog).slice(0, 3);
    const recent = on.filter(z => got[z.key]).sort((x, y) => String(got[y.key]).localeCompare(String(got[x.key]))).slice(0, 4);
    const tcls = z => { const t = A.badgeTier && A.badgeTier(z); return t ? ' t-' + t.cls : ''; };
    const card = z => `<div class="ach2 ${z.ok ? 'on' : ''}${tcls(z)}"><span class="ach2-md" aria-hidden="true"><span>${z.icon}</span></span><span class="ach2-t"><b>${esc(z.name)}</b><small>${esc(z.desc)}</small>${!z.ok && z.prog != null ? `<span class="lt-bar"><i style="width:${Math.round((z.prog || 0) * 100)}%"></i></span>` : ''}${z.ok && got[z.key] ? `<small class="ach2-d">✓ ${esc(String(got[z.key]))}</small>` : ''}</span>${(A.badgeTier && A.badgeTier(z)) ? `<span class="ach2-tier">${esc(A.badgeTier(z).name)}</span>` : ''}</div>`;
    const groups = cats.map(c => { const l = b.filter(z => catOf(z) === c[0]); return { c, l, n: l.filter(z => z.ok).length }; }).filter(g => g.l.length);
    const pct = Math.round(on.length / b.length * 100);
    return `<p class="crumbs"><a href="#profile">${esc(T('Profil', 'Profile'))}</a></p>
     <section class="hero ach2-hero"><div><div class="lvl-tag">実績 · ${esc(T('Başarımlar', 'Achievements'))}</div><h2>${esc(T('Başarımlar', 'Achievements'))} ${on.length}/${b.length}</h2>
      <p class="lead">${esc(T('Belirli işlerin ödülü: ilk ders, seri, kanji sayısı, arkadaşınla tuttuğun seri. Unvandan ve JLPT seviyesinden ayrıdır.', 'Rewards for specific milestones: a first lesson, a streak, a kanji count, a streak with a friend. Separate from titles and JLPT level.'))}</p></div>
      <div class="ring" style="--p:${pct}"><b>${on.length}</b><span>/${b.length}</span></div></section>
     ${on.length ? '' : `<div class="card empty-st"><p>${esc(T('Henüz başarım yok. İlk cevabını verdiğinde ilk başarımın gelir.', 'No achievements yet. Your first answer earns the first one.'))}</p><a class="btn pri sm" href="#today">${esc(T('Çalışmaya başla', 'Start studying'))}</a></div>`}
     ${near.length ? `<section class="card ach2-near"><h3>${esc(T('Az kaldı', 'Almost there'))}</h3><div class="ach2-grid">${near.map(card).join('')}</div></section>` : ''}
     ${recent.length ? `<p class="ach2-recent muted sm">${esc(T('Son kazanılanlar', 'Recently earned'))}: ${recent.map(z => `<span>${z.icon} ${esc(z.name)}</span>`).join(' · ')}</p>` : ''}
     <nav class="ach2-tabs" aria-label="${esc(T('Kategoriler', 'Categories'))}">${groups.map(g => `<a href="#ach2-${g.c[0]}"><span lang="ja" aria-hidden="true">${g.c[1]}</span>${esc(g.c[2])} <small>${g.n}/${g.l.length}</small></a>`).join('')}</nav>
     ${groups.map(g => `<section class="ach2-sec" id="ach2-${g.c[0]}"><div class="ach2-sh"><span class="ach2-k" lang="ja" aria-hidden="true">${g.c[1]}</span><h3>${esc(g.c[2])}</h3><span class="pill">${g.n}/${g.l.length}</span></div>
       <div class="ach2-grid">${g.l.slice().sort((x, y) => (y.ok - x.ok) || ((y.prog || 0) - (x.prog || 0))).map(card).join('')}</div></section>`).join('')}`;
  },
  bind() { document.querySelectorAll('.ach2-tabs a').forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); }
};

// ---- bağla ----
const r0 = A.route;
A.route = function () { const o = r0.apply(this, arguments); try { render(); } catch (e) { console.error(e); } return o; };
addEventListener('hashchange', () => {
  // başka sayfaya geçince açık kalan pencere (ör. geri bildirim, çizgi sırası) yeni sayfanın üstünde kalmasın
  const m = document.getElementById('modal'); if (m && !m.hidden && !m.dataset.keep) { m.hidden = true; m.innerHTML = ''; }
  if (more && !more.hidden) openMore(false);
  setTimeout(render, 0);
});
addEventListener('rg-lang', () => setTimeout(render, 0));
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
// Uygulama ilk rotayı bu dosya yüklenmeden çizebilir: doğrudan #learn / #achievements ile açıldıysa yeniden çiz
const again = () => { try { const h = A.rt((location.hash || '').slice(1)); if ((h === 'learn' && !document.querySelector('#view .lt-list')) || (h === 'achievements' && !document.querySelector('#view .ach2-sec, #view .empty-st'))) { if (!A.sess) A.route(); } } catch (e) { } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(again, 0)); else setTimeout(again, 0);
})();
