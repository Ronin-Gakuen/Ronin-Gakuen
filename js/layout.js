/* Ronin Gakuen — sayfa yerleşimleri (yeniden tasarım, Bugün hariç).
   Görünümlerin ürettiği HTML'e dokunmaz; #view çizildikten sonra üst düzey öğeleri sayfanın amacına göre
   dört bölgeye TAŞIR (olay dinleyicileri ve id'ler korunur):
     .pg-hero  başlık ve ana eylem        .pg-main  sayfanın asıl içeriği
     .pg-side  yan panel (durum, araçlar)  .pg-tail  ikincil bilgiler (yedek, topluluk…)
   Yerleşimin kendisi css/layout.css'tedir: telefonda tek sütun ve sayfaya özgü sıra, tablette geniş içerik ve
   iki sütunlu panel şeridi, masaüstünde içerik + sağ bilgi paneli.
   Bugün, Yolculuk, giriş/hesap ekranları ve çalışma oturumları (soru ekranları) bu dosyanın DIŞINDADIR. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const view = document.getElementById('view'); if (!view) return;

// adres → sayfa anahtarı (app.js / levels.js yönlendirmesiyle aynı kurallar)
function pageKey() {
  let h = '';
  try { h = decodeURIComponent(A.rt((location.hash || '#today').slice(1))); } catch (e) { h = (location.hash || '').slice(1); }
  if (!h || h === 'bugun') return 'bugun';
  let m;
  if ((m = h.match(/^lv-n[1-4](?:-(ders|kelime|kanji|dinle|oku|sinav|bugun|program)(?:-(.+))?)?$/))) {
    const s = m[1] || 'hub';
    if (m[2]) return { ders: 'ders', oku: 'okumaders', dinle: 'dinlemeders' }[s] || '';
    return { hub: 'dersler', ders: 'dersler', kelime: 'kelime', kanji: 'kanji', dinle: 'dinleme', oku: 'okuma', sinav: 'lvsinav', program: 'program', bugun: 'bugun' }[s];
  }
  if (/^ders-\d+-\d+/.test(h)) return 'ders';
  if (/^okuma-r\d+$/.test(h)) return 'okumaders';
  if (/^dinleme-d\d+$/.test(h)) return 'dinlemeders';
  if (/^hafta-\d+$/.test(h)) return 'hafta';
  if (/^(n5-kanji-|yaz-)/.test(h)) return 'kanjidetay';
  return h;
}

// ---- yardımcılar ----
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const box = (cls, title, nodes) => { const s = el('section', 'card pg-box ' + (cls || '')); if (title) s.appendChild(el('h3', 'pg-box-h', title)); nodes.filter(Boolean).forEach(n => s.appendChild(n)); return s; };
const is = (n, sel) => !!(n && n.matches && n.matches(sel));

/* Her tarif: kids (üst düzey öğeler) alır, bölgeleri döndürür. Bölgelere girmeyen her şey sırasıyla .pg-main'e gider.
   k: başlık kartının üstündeki küçük etiket (hero yoksa oluşturulan başlıkta kullanılır). */
const R = {
  // DERSLER: hafta/ünite çizelgesi (zaman çizgisi). Yan panel: seviye özeti.
  dersler: K => ({ cls: 'pg-syl', side: [stat(K, '.lvtiles', T('Seviye durumu', 'Level status'), K.filter(n => is(n, 'p.muted.sm')))] }),
  // DERS DETAYI: masaüstünde yapışkan içindekiler + hedefler; telefonda üstte kayan bölüm çipleri.
  // İlk dersin küçük adımları (#fsteps, js/app.js) varsa başlığın hemen altına, tam genişlikte: yeni gelen ilk ekranda görsün.
  ders: K => {
    const f = K.find(n => is(n, '#fsteps'));
    const head = f ? [pick(K, '.crumbs'), pick(K, 'section.hero'), take(K, f)] : undefined;
    return { cls: 'pg-lesson', head, side: [pick(K, 'nav.toc'), pick(K, '.card.fill')], tail: [pick(K, '.row.between')] };
  },
  // KELİME: sağda "çalış" paneli (günlük hedef, tekrar, kendini dene), solda arama + liste.
  kelime: K => ({ cls: 'pg-vocab', side: [pick(K, '.kstudy'), pick(K, 'details.kq')] }),
  // KANJİ: sağda ustalık + sınav düğmeleri; okunuş rehberi alt bilgiye iner; ızgara ana alanda.
  kanji: K => {
    const quiz = K.find(n => is(n, 'div.row') && n.querySelector('button, .btn'));
    return { cls: 'pg-kanji', side: [pick(K, '.kman'), quiz ? box('pg-quiz', T('Kendini dene', 'Test yourself'), [take(K, quiz)]) : null], tail: [pick(K, '.kguide')] };
  },
  // KANA: tablo ana alanda; "alıştırma kur" paneli (yazı, setler, test türü, başlat) yanda.
  kana: K => {
    const i0 = K.findIndex(n => is(n, '.legend, #kgrids')), hero = K.findIndex(n => is(n, '.hero'));
    if (i0 < 0) return {};
    const ctl = K.slice(hero + 1, i0), tesp = ctl.find(n => is(n, '.card.fill'));
    const rest = ctl.filter(n => n !== tesp); rest.forEach(n => take(K, n)); if (tesp) take(K, tesp);
    // kana tespiti her ekranda başlığın hemen altında (tablonun ya da panelin altında kaybolmasın)
    return { cls: 'pg-kana', head: [hero >= 0 ? K[hero] : null, tesp], side: [box('pg-drill', T('Alıştırma kur', 'Set up practice'), rest)] };
  },
  // OKUMA: haftalık okuma dersleri ana alanda, kütüphane altında; yanda hikâye kartı ve not.
  okuma: K => {
    const h = K.filter(n => is(n, 'h3')), note = h.find(n => /içindeki|inside|each lesson/i.test(n.textContent));
    const side = [pick(K, '.storyban')];
    if (note) { const p = note.nextElementSibling; side.push(box('pg-note', '', [take(K, note), is(p, 'p') ? take(K, p) : null])); }
    return { cls: 'pg-read', side };
  },
  // DİNLEME: çalma listesi düzeni (numaralı parçalar); N4+ için cümle dinleme pratiği yanda.
  dinleme: K => ({ cls: 'pg-listen', side: [pick(K, '.lsdrill')] }),
  // SINAVLAR: haftalık sınav merdiveni ana alanda; deneme sınavı ve genel testler yanda.
  sinavlar: K => {
    const h = K.filter(n => is(n, 'h3')); if (h.length < 2) return { cls: 'pg-exams' };
    const i = K.indexOf(h[1]), side = K.slice(i); side.forEach(n => take(K, n));
    const g = side.findIndex(n => is(n, 'h3') && n !== side[0]);
    const a = g > 0 ? side.slice(0, g) : side, b = g > 0 ? side.slice(g) : [];
    return { cls: 'pg-exams', side: [box('pg-mock', '', a), b.length ? box('pg-gen', '', b) : null] };
  },
  // N4–N1 sınav sayfası: JLPT biçimli deneme ana alanda, hızlı sınav ve genel testler yanda.
  lvsinav: K => {
    const h = K.filter(n => is(n, 'h3')); if (!h.length) return { cls: 'pg-exams' };
    const side = K.slice(K.indexOf(h[0])); side.forEach(n => take(K, n));
    const g = side.findIndex((n, i) => i > 0 && is(n, 'h3'));
    const a = g > 0 ? side.slice(0, g) : side, b = g > 0 ? side.slice(g) : [];
    return { cls: 'pg-exams', side: [box('pg-quick', '', a), b.length ? box('pg-gen', '', b) : null] };
  },
  // PROGRAM: takvim; kapalı haftalar ızgarada, açık hafta tam genişlikte.
  program: K => ({ cls: 'pg-plan', tail: K.filter(n => is(n, 'details.card') && !is(n, '.wk')).map(n => take(K, n)) }),
  // İLERLEME: yanda unvan + bu hafta özeti; ana alanda seviyeler, başarımlar, alan tablosu, grafik; altta veri işlemleri.
  ilerleme: K => {
    const h2 = K.find(n => is(n, 'h2')); if (h2) take(K, h2);
    const hs = K.filter(n => is(n, 'h3'));
    const bk = hs.find(n => /yedek|backup|paylaş|share/i.test(n.textContent)), rs = hs.find(n => /Sıfırla|Reset/i.test(n.textContent));
    let data = [];
    if (bk) { const i = K.indexOf(bk); data = K.slice(i); data.forEach(n => take(K, n)); }
    else if (rs) { const i = K.indexOf(rs); data = K.slice(i); data.forEach(n => take(K, n)); }
    return { cls: 'pg-prog', head: h2 ? [h2] : [], k: T('進歩 · İlerleme', '進歩 · Progress'), lead: T('Unvanın, seviyelerdeki ilerlemen, başarımların ve çalışma geçmişin tek yerde.', 'Your title, level progress, achievements and study history in one place.'),
      side: [pick(K, '.tcard, .rankcard'), pick(K, '.sumgrid')], tail: [data.length ? box('pg-data', T('Veriler', 'Your data'), data) : null] };
  },
  // PROFİL: kimlik kartı + avatar düzenleyici başta; istatistikler yanda; gizlilik ve topluluk altta.
  profil: K => ({ cls: 'pg-profile', head: [pick(K, '.phero2'), pick(K, '#pavpick')], side: [pick(K, '.pstats')], tail: [pick(K, '.pprivacy'), pick(K, '.cm-card')] }),
  // KİTSUNE'NİN YOLU: kısımlar bölüm rafları; telefonda yatay kaydırmalı raf.
  hikaye: K => {
    const intro = K.find((n, i) => i < 3 && is(n, 'p.muted'));
    const foot = K.slice().reverse().find(n => is(n, 'p.muted') && n !== intro);
    return { cls: 'pg-story', head: [pick(K, '.hero'), intro ? take(K, intro) : null], tail: [foot ? take(K, foot) : null] };
  },
  // REHBER: konu kartları masaüstünde iki sütunlu akış.
  rehber: K => ({ cls: 'pg-guide', k: T('案内 · Rehber', '案内 · Guide'), head: [pick(K, 'h2'), pick(K, '#rh-tour')], tail: [pick(K, '.cm-card')] }),
  // RADİKALLER: yanda "ne zaman öğrenilir" notu.
  radikal: K => ({ cls: 'pg-rad', k: T('部首 · Radikaller', '部首 · Radicals'), head: [pick(K, '.crumbs'), pick(K, 'h2'), pick(K, 'p.lead')], side: [pick(K, '.card.fill')] }),
  // AYARLAR: ayar grupları panosu.
  ayarlar: K => ({ cls: 'pg-set', k: T('設定 · Ayarlar', '設定 · Settings'), lead: T('Dil ve görünüm, günlük hedef, ses, hatırlatmalar ve hesabın.', 'Language and look, daily goal, sound, reminders and your account.'), head: [pick(K, 'h2')] }),
  // TOPLULUK
  community: K => ({ cls: 'pg-comm', side: [pick(K, '.cm-note')] }),
  // GERİ BİLDİRİM
  bildir: K => {
    // sayfa yalnız açıklama içeriyordu: bildirim penceresini doğrudan açan düğme eklenir (💬 düğmesiyle aynı işi yapar)
    const fab = document.getElementById('rp-fab'); let b = null;
    if (fab) { b = el('button', 'btn pri', T('Bildirim yaz', 'Write a report')); b.type = 'button'; b.addEventListener('click', () => fab.click()); }
    return { cls: 'pg-report pg-narrow', k: T('意見 · Geri bildirim', '意見 · Feedback'), head: [pick(K, 'h2'), pick(K, 'p.lead'), b] };
  },
  // ARKADAŞLAR (misafir görünümü; girişli görünüm league/account modüllerinindir)
  sosyal: K => (K.some(n => is(n, '.hero, .pg-skip')) ? null : { cls: 'pg-social', k: T('仲間 · Arkadaşlar', '仲間 · Friends'), lead: T('Arkadaşlarınla birlikte çalış, serilerinizi ve sıralamayı gör.', 'Study with friends and see your streaks and the leaderboard.'), head: [pick(K, 'h2')], tail: [pick(K, '.cm-card')] }),
  // PREMIUM: avantajlar solda, abonelik kutusu yanda.
  premium: K => {
    const h2 = pick(K, 'h2'), p = K[0] && is(K[0], 'p') ? take(K, K[0]) : null, promo = pick(K, '#pm-promo'), last = K.slice().reverse().find(n => is(n, 'p.muted'));
    return { cls: 'pg-prem', k: 'プレミアム · Premium', head: [h2, p, promo], side: [pick(K, '#pm-box'), last ? take(K, last) : null] };
  },
  // SINAV GİRİŞ EKRANLARI ve DERS İÇİ OKUMA/DİNLEME: odaklı, dar okuma sütunu.
  hafta: K => ({ cls: 'pg-focus pg-examstart', k: '試験 · ' + T('Haftalık sınav', 'Weekly exam'), head: [pick(K, '.crumbs'), pick(K, 'h2'), K[0] && is(K[0], 'p') ? take(K, K[0]) : null] }),
  deneme: K => ({ cls: 'pg-focus pg-examstart', k: '模試 · ' + T('Deneme sınavı', 'Mock exam'), head: [pick(K, '.crumbs'), pick(K, 'h2')] }),
  'seviye-tespit': K => ({ cls: 'pg-focus pg-examstart', k: '判定 · ' + T('Seviye tespiti', 'Placement'), head: [pick(K, '.crumbs'), pick(K, 'h2')] }),
  okumaders: K => ({ cls: 'pg-focus pg-readx', k: '読解 · ' + T('Okuma', 'Reading'), head: [pick(K, '.crumbs'), pick(K, '.hero') || pick(K, 'h2'), K[0] && is(K[0], 'p') ? take(K, K[0]) : null] }),
  dinlemeders: K => ({ cls: 'pg-focus pg-lsx', head: [pick(K, '.crumbs'), pick(K, '.hero'), K[0] && is(K[0], 'p') ? take(K, K[0]) : null] })
};
R.placement = R['seviye-tespit'];

// tarif yardımcıları: K dizisinden öğe çıkarır (çıkarılan öğe ana alana gitmez)
function take(K, n) { const i = K.indexOf(n); if (i >= 0) K.splice(i, 1); return n; }
function pick(K, sel) { const n = K.find(x => is(x, sel)); return n ? take(K, n) : null; }
function stat(K, sel, title, extra) { const n = pick(K, sel); if (!n) return null; (extra || []).forEach(x => take(K, x)); return box('pg-stat', title, [n].concat(extra || [])); }

const SKIP = /^(bugun|yol|giris|hesap|account|login|kayit|u-.*|kanjidetay)$/;

function layout() {
  if (A.sess) return;
  const kids = [...view.children];
  if (!kids.length || kids.some(n => is(n, '.pg, .sess, .dj, .hub, .auth, .path, .pth'))) return;
  const key = pageKey(); if (!key || SKIP.test(key) || !R[key]) return;
  let r;
  const K = kids.slice();
  try {
    // başlık: sırada önce gelen yol izi + hero
    const head = [];
    r = R[key](K); if (!r) return;
    (r.head || []).forEach(n => n && head.push(n));
    if (!r.head) {
      while (K.length && is(K[0], '.crumbs, .crumb')) head.push(K.shift());
      const h = K.find(n => is(n, 'section.hero, .phero2, .cm-hero'));
      if (h) { take(K, h); head.push(h); }
      else { const h2 = K.find(n => is(n, 'h2')); if (h2) { head.push(take(K, h2)); if (K[0] && is(K[0], 'p.lead')) head.push(K.shift()); } }
    }
    const side = (r.side || []).filter(Boolean), tail = (r.tail || []).filter(Boolean);
    // ---- yeni ağaç ----
    const pg = el('div', 'pg pg-' + key.replace(/[^a-z0-9-]/g, '') + ' ' + (r.cls || ''));
    const H = el('div', 'pg-hero'), M = el('div', 'pg-main'), C = el('div', 'pg-col'), S = el('aside', 'pg-side'), L = el('div', 'pg-tail');
    const crumbs = head.filter(n => is(n, '.crumbs, .crumb')), core = head.filter(n => !crumbs.includes(n));
    crumbs.forEach(n => H.appendChild(n));
    if (core.length && !core.some(n => is(n, 'section.hero, .phero2, .cm-hero'))) {
      // hero'su olmayan sayfa: başlık + açıklama + varsa eylem tek başlık kartında
      const hs = el('section', 'hero pg-h'), d = el('div');
      if (r.k) d.appendChild(el('div', 'lvl-tag', r.k));
      const acts = el('div', 'row hero-acts');
      core.forEach(n => (is(n, 'button, a.btn') ? acts : d).appendChild(n));
      if (r.lead && !core.some(n => is(n, 'p'))) d.appendChild(el('p', 'lead', r.lead));
      if (acts.children.length) d.appendChild(acts);
      hs.appendChild(d); H.appendChild(hs);
    } else core.forEach(n => H.appendChild(n));
    K.forEach(n => { if (!side.includes(n) && !tail.includes(n) && !head.includes(n)) M.appendChild(n); });
    side.forEach(n => S.appendChild(n)); tail.forEach(n => L.appendChild(n));
    pg.appendChild(H); pg.appendChild(M);
    if (S.children.length) C.appendChild(S);
    if (L.children.length) C.appendChild(L);
    if (C.children.length) pg.appendChild(C); else pg.classList.add('pg-solo');
    if (!S.children.length) pg.classList.add('pg-noside');
    view.appendChild(pg);
    view.classList.add('pg-on');
    // sayfaya özel iç düzen (js/interiors.js): yerleşim kurulduktan sonra çalışır
    const hk = A.pgHooks && A.pgHooks[key]; if (hk) try { hk(pg, { M, S, L, C }); } catch (e) { console.error('interior', key, e); }
  } catch (e) { console.error('layout', key, e); }
}
A.layoutPage = layout;
// #view her yeniden çizildiğinde (rota, seviye verisi geç gelince, sayfa içi yeniden çizim) yerleşimi kur
// çalışma/sınav oturumu açıkken gövdeye sınıf: telefonda alt menü gizlenir, soru ekranı tam odak olur
const sessMark = () => document.body.classList.toggle('pg-sess', !!view.querySelector(':scope > .sess'));
new MutationObserver(() => { sessMark(); if (!view.querySelector(':scope > .pg')) view.classList.remove('pg-on'); layout(); }).observe(view, { childList: true });
// bu dosya yüklenmeden önce çizilmiş ilk sayfa da düzenlensin
layout();
})();
