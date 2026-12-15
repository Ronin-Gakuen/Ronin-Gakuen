/* Ronin Gakuen — Unvan görsel dili: armalar (kamon), Unvanlar sayfası (#titles), kazanım ekranı.
   Veri ve koşullar js/learn.js'te (A.UNVAN, A.unvan). Burada yalnız görünüm var.

   Tasarım: her unvan bir "mon" (aile arması) gibi çizilir. Arma üç katmandan oluşur:
     1) çerçeve — basamak yükseldikçe süslenir (tek halka → çift halka → noktalı halka → sekizgen → taraklı halka → ışınlı güneş → altın ışınlı çift halka);
     2) zemin rengi — her unvanın kendi geleneksel Japon rengi (kuri, ai, asagi, beni, fuji, kincha, kogane);
     3) motif — unvanın hikâyesi: hasır şapka, fırça, dalgalar, çapraz kılıçlar, yelpaze, torii kapısı, Fuji ve güneş.
   Kilitli unvanlar gri silüet olarak, koşullarıyla birlikte gösterilir. */
(function () {
'use strict';
const A = window.APP, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Geleneksel renkler: [zemin, koyu kenar, motif/ışık]
const PAL = [
  ['#9c7a4b', '#5e4627', '#f6ead2'], // 栗 kuri — yolcu: hasır ve toprak
  ['#2f3f6b', '#1a2442', '#f3efe3'], // 藍 ai — talebe: mürekkep
  ['#2b7a83', '#164a50', '#eef7f4'], // 浅葱 asagi — ronin: deniz dalgası
  ['#a8323a', '#651b21', '#fbeee6'], // 紅 beni — kılıççı
  ['#6d4a8c', '#3f2856', '#f6eefb'], // 藤 fuji — usta vekili
  ['#8a6420', '#4f380f', '#fff3d6'], // 金茶 kincha — usta
  ['#c0901f', '#6e4d07', '#fffaf0']  // 黄金 kogane — üstat
];
A.TITLE_PAL = PAL;
let uid = 0;
const P = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
const f = n => Math.round(n * 10) / 10;
function frame(i, c) {
  const [bg, dk, lt] = c;
  const ring = (r, w, col) => `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
  if (i === 0) return ring(54, 4, dk);
  if (i === 1) return ring(55, 3, dk) + ring(49, 1.6, lt);
  if (i === 2) { let d = ''; for (let k = 0; k < 12; k++) { const [x, y] = P(60, 60, 53, k * Math.PI / 6); d += `<circle cx="${f(x)}" cy="${f(y)}" r="2.4" fill="${lt}"/>`; } return ring(57, 2.4, dk) + d + ring(48, 1.4, lt); }
  if (i === 3) { const oct = r => Array.from({ length: 8 }, (_, k) => P(60, 60, r, Math.PI / 8 + k * Math.PI / 4).map(f).join(',')).join(' ');
    return `<polygon points="${oct(58)}" fill="none" stroke="${dk}" stroke-width="3"/><polygon points="${oct(51)}" fill="none" stroke="${lt}" stroke-width="1.4"/>`; }
  if (i === 4) { let d = ''; for (let k = 0; k < 16; k++) { const a0 = k * Math.PI / 8, a1 = a0 + Math.PI / 8; const [x0, y0] = P(60, 60, 52, a0), [x1, y1] = P(60, 60, 52, a1);
      d += `${k ? 'L' : 'M'}${f(x0)} ${f(y0)} A 7 7 0 0 1 ${f(x1)} ${f(y1)} `; }
    return `<path d="${d}Z" fill="none" stroke="${dk}" stroke-width="3"/>` + ring(46, 1.4, lt); }
  const rays = (n, r0, r1, w, col) => { let d = ''; for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, [x0, y0] = P(60, 60, r0, a), [x1, y1] = P(60, 60, r1, a); d += `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`; } return `<path d="${d}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; };
  if (i === 5) return rays(16, 50, 58, 3, dk) + ring(49, 2.4, dk) + ring(45, 1.2, lt);
  return rays(24, 50, 59, 2.6, '#e2b648') + ring(50, 3, dk) + ring(46, 1.4, lt) + ring(58.5, 1, '#e2b648');
}
function motif(i, c) {
  const lt = c[2], dk = c[1];
  switch (i) {
    case 0: // 笠 hasır şapka (kasa) ve yol
      return `<path d="M24 70 Q60 26 96 70 Q60 61 24 70Z" fill="${lt}"/><path d="M36 63 Q60 40 84 63" fill="none" stroke="${dk}" stroke-width="1.6" opacity=".55"/><path d="M47 54 L60 40 L73 54" fill="none" stroke="${dk}" stroke-width="1.4" opacity=".45"/><path d="M34 84 Q60 78 86 84" fill="none" stroke="${lt}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="5 5"/>`;
    case 1: // 筆 fırça ve mürekkep damlası
      return `<g transform="rotate(32 60 60)"><rect x="55" y="22" width="10" height="46" rx="2.5" fill="${lt}"/><rect x="55" y="34" width="10" height="3" fill="${dk}" opacity=".5"/><path d="M54.5 68 h11 q0 10 -5.5 22 q-5.5 -12 -5.5 -22Z" fill="${lt}"/></g><path d="M38 84 q4 -8 8 0 a4 4 0 1 1 -8 0Z" fill="${lt}"/>`;
    case 2: { // 青海波 dalgalar (seigaiha)
      const arc = (cx, cy) => [18, 12.5, 7].map((r, k) => `<path d="M${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="${k % 2 ? 'none' : c[0]}" stroke="${lt}" stroke-width="2.6"/>`).join('');
      return arc(60, 56) + arc(42, 76) + arc(78, 76) + arc(60, 94);
    }
    case 3: { // 剣 çapraz kılıçlar
      const sw = r => `<g transform="rotate(${r} 60 60)"><path d="M58.4 20 L61.6 20 L62 76 L58 76Z" fill="${lt}"/><path d="M60 16 L62 21 L58 21Z" fill="${lt}"/><rect x="51" y="75" width="18" height="4" rx="2" fill="${lt}"/><rect x="57.6" y="79" width="4.8" height="16" rx="1.5" fill="${lt}"/><path d="M58 82h4M58 86h4M58 90h4" stroke="${dk}" stroke-width="1"/></g>`;
      return sw(40) + sw(-40);
    }
    case 4: { // 扇 yelpaze
      const a0 = Math.PI * 1.12, a1 = Math.PI * 1.88, R = 40, cx = 60, cy = 84; const [x0, y0] = P(cx, cy, R, a0), [x1, y1] = P(cx, cy, R, a1);
      let ribs = ''; for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * k / 8, [x, y] = P(cx, cy, R - 2, a), [xi, yi] = P(cx, cy, 14, a); ribs += `M${f(xi)} ${f(yi)}L${f(x)} ${f(y)}`; }
      const [i0x, i0y] = P(cx, cy, 14, a0), [i1x, i1y] = P(cx, cy, 14, a1);
      return `<path d="M${f(i0x)} ${f(i0y)} L${f(x0)} ${f(y0)} A ${R} ${R} 0 0 1 ${f(x1)} ${f(y1)} L${f(i1x)} ${f(i1y)} A 14 14 0 0 0 ${f(i0x)} ${f(i0y)}Z" fill="${lt}"/><path d="${ribs}" stroke="${dk}" stroke-width="1.2" opacity=".55"/><circle cx="${cx}" cy="${cy}" r="4" fill="${lt}"/><circle cx="60" cy="50" r="6" fill="${c[0]}"/>`;
    }
    case 5: // 鳥居 torii kapısı
      return `<path d="M22 36 Q60 28 98 36 L96 43 Q60 36 24 43Z" fill="${lt}"/><rect x="30" y="50" width="60" height="5" rx="1" fill="${lt}"/><rect x="38" y="41" width="6.5" height="50" fill="${lt}"/><rect x="75.5" y="41" width="6.5" height="50" fill="${lt}"/><rect x="57" y="43" width="6" height="8" fill="${lt}"/><rect x="34" y="89" width="14" height="4" fill="${lt}"/><rect x="72" y="89" width="14" height="4" fill="${lt}"/>`;
    default: // 富士と日 Fuji ve güneş
      return `<circle cx="60" cy="42" r="15" fill="#d8432f"/><path d="M20 88 L50 46 Q60 38 70 46 L100 88Z" fill="${lt}"/><path d="M50 46 Q60 38 70 46 L74 52 L68 50 L64 55 L60 50 L56 55 L52 50 L46 52Z" fill="#ffffff"/><path d="M20 88 L100 88" stroke="${dk}" stroke-width="2"/>`;
  }
}
// Arma SVG'si. o.locked: gri silüet; o.size px
A.titleCrest = function (i, o = {}) {
  const c = PAL[i] || PAL[0], id = 'tc' + (++uid), s = o.size || 64;
  return `<svg class="tcrest t${i} ${o.locked ? 'locked' : ''} ${o.cls || ''}" width="${s}" height="${s}" viewBox="0 0 120 120" role="img" aria-label="${esc(o.label || '')}" ${o.label ? '' : 'aria-hidden="true"'}>
   <defs><radialGradient id="${id}" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${c[0]}" stop-opacity=".92"/><stop offset="1" stop-color="${c[1]}"/></radialGradient></defs>
   <circle cx="60" cy="60" r="${i === 3 ? 56 : 58}" fill="url(#${id})"/>${frame(i, c)}<g class="tc-m">${motif(i, c)}</g></svg>`;
};
const U = () => (A.UNVAN || []);
// Profil, sıralama ve kartlarda kullanılan küçük gösterim (arma + Japonca + ad)
A.unvanPill = (u = A.unvan()) => `<a class="tchip t${u.idx != null ? u.idx : 0}" href="#titles" title="${esc(T('Unvan', 'Title'))}">${A.titleCrest(u.idx || 0, { size: 22 })}<span class="jp" lang="ja">${esc(u.jp)}</span> <b>${esc(u.name)}</b></a>`;
A.titleTag = (i, small) => { const u = U()[i]; if (!u) return ''; return `<span class="tchip mini t${i}" title="${esc(T(u.tr, u.en))}">${A.titleCrest(i, { size: small ? 16 : 20 })}<span>${esc(T(u.tr, u.en))}</span></span>`; };

// Sonraki unvana ilerleme (gereksinim çubukları)
function reqList(reqs) {
  return `<ul class="treqs">${reqs.map(q => { const p = q.pct ? q.have : Math.round(q.have / Math.max(1, q.need) * 100);
    return `<li class="${q.done ? 'ok' : ''}"><div class="row between"><span>${q.done ? '✓' : '○'} ${q.href ? `<a href="${q.href}">${esc(q.label)}</a>` : esc(q.label)}</span><span class="muted sm">${q.pct ? (q.done ? '✓' : '%' + q.have) : `${q.have}/${q.need}`}</span></div><div class="bar"><i style="width:${Math.min(100, p)}%"></i></div></li>`; }).join('')}</ul>`;
}
const nextPct = u => u.next ? Math.round(u.next.reqs.reduce((a, q) => a + Math.min(1, q.pct ? q.have / 100 : q.have / Math.max(1, q.need)), 0) / u.next.reqs.length * 100) : 100;
// Kompakt unvan kartı (İlerleme ve Profil sayfalarında)
A.titleCard = function (opt = {}) {
  const u = A.unvan(), n = u.next;
  return `<section class="tcard t${u.idx}"><a class="tcard-crest" href="#titles" aria-label="${esc(T('Unvanlar', 'Titles'))}">${A.titleCrest(u.idx, { size: opt.size || 84, label: u.name })}</a>
   <div class="tcard-b"><small class="muted">${T('Unvan', 'Title')} · ${u.idx + 1}/${U().length}</small><h3><span class="jp" lang="ja">${esc(u.jp)}</span> ${esc(u.name)}</h3><p class="sm">${esc(u.meaning)}</p>
    ${n ? `<div class="tnext"><div class="row between"><span class="sm">${T('Sonraki', 'Next')}: ${A.titleCrest(u.idx + 1, { size: 18, locked: true })} <b>${esc(n.name)}</b></span><span class="sm muted">%${nextPct(u)}</span></div><div class="bar"><i style="width:${nextPct(u)}%"></i></div>
      <p class="sm muted">${n.reqs.map(q => `${q.done ? '✓' : '○'} ${esc(q.label)}${q.done ? '' : q.pct ? ` (%${q.have})` : ` (${q.have}/${q.need})`}`).join(' · ')}</p></div>` : `<p class="sm"><b>${T('En yüksek unvana ulaştın.', 'You reached the highest title.')}</b></p>`}
    <a class="btn sm" href="#titles">${T('Tüm unvanlar', 'All titles')} →</a></div></section>`;
};

/* ---------- Unvanlar sayfası ---------- */
function titlesHtml() {
  const u = A.unvan(), log = (A.S.tiLog || {});
  const hero = `<section class="thero t${u.idx}"><div class="thero-crest">${A.titleCrest(u.idx, { size: 148, label: u.name })}</div>
    <div class="thero-b"><small>${T('Şu anki unvanın', 'Your current title')} · ${u.idx + 1}/${U().length}</small><h2><span class="jp" lang="ja">${esc(u.jp)}</span> <i>${esc(u.ro)}</i></h2><p class="thero-n">${esc(u.name)}</p><p>${esc(u.meaning)}</p>
     ${u.next ? `<div class="tnext"><div class="row between"><b>${T('Sonraki', 'Next')}: <span lang="ja">${esc(u.next.jp)}</span> ${esc(u.next.name)}</b><span>%${nextPct(u)}</span></div>${reqList(u.next.reqs)}</div>` : `<p><b>${T('Yolun zirvesindesin.', 'You stand at the summit.')}</b></p>`}</div></section>`;
  const ladder = U().map((t, i) => {
    const got = i <= u.idx, cur = i === u.idx, reqs = A.unvanReqs(i);
    const state = cur ? T('şu an', 'current') : got ? T('kazanıldı', 'earned') : T('kilitli', 'locked');
    return `<li class="tstep t${i} ${got ? 'got' : 'lock'} ${cur ? 'cur' : ''}"><div class="tstep-crest">${A.titleCrest(i, { size: 72, locked: !got, label: T(t.tr, t.en) })}${got ? '' : '<i class="tlock" aria-hidden="true">🔒</i>'}</div>
     <div class="tstep-b"><div class="row between"><b><span class="jp" lang="ja">${esc(t.jp)}</span> ${esc(T(t.tr, t.en))}</b><span class="tstate">${got && log[i] && !cur ? esc(log[i]) : state}</span></div><p class="sm">${esc(T(...t.m))}</p>
      ${i === 0 ? `<p class="sm muted">${T('Başlangıç unvanı.', 'Starting title.')}</p>` : `<p class="sm ${got ? 'muted' : ''}">${reqs.map(q => `${q.done ? '✓' : '○'} ${esc(q.label)}`).join(' · ')}</p>`}</div></li>`;
  }).join('');
  return `<div class="crumbs"><a href="#progress">${T('İlerleme', 'Progress')}</a></div>
   ${hero}
   <h3 class="tl-h">${T('Unvan basamakları', 'Title ladder')}</h3><ol class="tladder">${ladder}</ol>
   <details class="card tsep"><summary>${T('Unvan, JLPT seviyesi, puan, ryo ve nişan farkı', 'Title vs JLPT level, points, ryo and badges')}</summary><ul class="sm">
    <li><b>${T('JLPT seviyesi', 'JLPT level')}</b>: ${T('Japonca hangi seviyede çalıştığın (N5 → N1). Bir seviye, öncekinin yeterliliğiyle açılır.', 'The level you study (N5 → N1). A level opens with proficiency in the previous one.')}</li>
    <li><b>${T('Unvan', 'Title')}</b>: ${T('Yolculuktaki başarı derecen. Seviye yeterliliği ve gerçek çalışma günleriyle kazanılır; puanla alınamaz.', 'Your rank on the journey. Earned with level proficiency and real study days; points cannot buy it.')}</li>
    <li><b>${T('Puan', 'Points')}</b>: ${T('Yalnız sıralamada görünür; sunucuda hesaplanır.', 'Shown only on the leaderboard; computed on the server.')}</li>
    <li><b>Ryo</b>: ${T('Sınırlı ödül parası (seri koruması gibi).', 'A limited reward currency (e.g. streak protection).')}</li>
    <li><b>${T('Nişan', 'Badge')}</b>: ${T('Belirli başarıların görsel ödülü.', 'A visual reward for specific achievements.')}</li></ul>
    <p class="sm muted">${T('Çalışma günü: en az 10 soru cevapladığın gün. Seviye yeterliliği resmî JLPT sonucu değildir.', 'Study day: a day with 10+ answers. Level proficiency is not an official JLPT result.')}</p></details>`;
}
const r0 = A.route;
A.route = function () {
  const h = A.rt((location.hash || '').slice(1));
  if (h !== 'titles' || A.sess) return r0.apply(this, arguments);
  A.stopSpeak && A.stopSpeak();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'ilerleme'));
  A.checkLevelPass && A.checkLevelPass();
  $('#view').innerHTML = titlesHtml(); window.scrollTo(0, 0);
};

/* ---------- kazanım ekranı ---------- */
// Yeni unvan bir kez kutlanır (S.tiSeen). İlk açılışta mevcut unvan kutlanmadan kaydedilir.
function checkNew() {
  const S = A.S; if (!S || A.sess || !A.unvan) return;
  const u = A.unvan(); S.tiLog = S.tiLog || {};
  if (S.tiSeen == null) { S.tiSeen = u.idx; for (let i = 0; i <= u.idx; i++) S.tiLog[i] = S.tiLog[i] || ''; A.save(); return; }
  if (u.idx <= S.tiSeen) return;
  for (let i = S.tiSeen + 1; i <= u.idx; i++) S.tiLog[i] = A.today ? A.today() : '';
  S.tiSeen = u.idx; A.save();
  if (S.settings && S.settings.celebrate === false) { A.toast && A.toast(T(`Yeni unvan: ${u.name}`, `New title: ${u.name}`)); return; }
  showEarn(u);
}
function showEarn(u) {
  const old = $('#tearn'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'tearn'; d.className = 'tearn t' + u.idx; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'tearn-h');
  d.innerHTML = `<div class="tearn-box"><div class="tearn-rays" aria-hidden="true"></div><div class="tearn-crest">${A.titleCrest(u.idx, { size: 168, label: u.name })}</div>
    <small>${T('Yeni unvan', 'New title')}</small><h2 id="tearn-h"><span class="jp" lang="ja">${esc(u.jp)}</span></h2><p class="tearn-n">${esc(u.name)} <i>· ${esc(u.ro)}</i></p><p>${esc(u.meaning)}</p>
    ${u.next ? `<p class="sm muted">${T('Sonraki', 'Next')}: ${esc(u.next.name)} — ${u.next.reqs.map(q => esc(q.label)).join(' · ')}</p>` : ''}
    <div class="row center"><button class="btn pri" data-x>${T('Devam', 'Continue')}</button><a class="btn" href="#titles" data-x>${T('Unvanlar', 'Titles')}</a></div></div>`;
  document.body.appendChild(d);
  const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 200); document.removeEventListener('keydown', k); };
  const k = e => { if (e.key === 'Escape') close(); };
  d.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', close));
  d.addEventListener('click', e => { if (e.target === d) close(); });
  document.addEventListener('keydown', k);
  setTimeout(() => { const b = d.querySelector('.btn.pri'); b && b.focus(); }, 50);
}
A.showTitleEarn = i => showEarn({ ...A.unvan(), ...U()[i], idx: i, name: T(U()[i].tr, U()[i].en), meaning: T(...U()[i].m), next: null });
window.addEventListener('hashchange', () => setTimeout(() => { try { checkNew(); } catch (e) { } }, 700));
setTimeout(() => { try { checkNew(); } catch (e) { } }, 2500);
})();
