/* Ronin Gakuen — Unvan görsel dili: armalar (kamon), Unvanlar sayfası (#titles), kazanım ekranı.
   Veri ve koşullar js/learn.js'te (A.UNVAN, A.unvan). Burada yalnız görünüm var.

   Tasarım (2. sürüm): sade rozet; ayrıntı aşağıda A.titleCrest'te.
   Eski açıklama: Arma üç katmandan oluşur:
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

// Sade rozet: ince halka + yumuşak zemin + unvanın basit çizgi ikonu (yazı yok). Her unvanın kendi rengi var; seviye yeterliliğiyle
// kazanılan unvanlarda (tek sıralar: 3, 5, 7, 9, 11) ikinci ince halka bulunur. Kilitli unvan gri ve kesik çizgili.
const COL = ['#8B929A', '#65A58B', '#72A9C9', '#4D91B5', '#78A66A', '#548D55', '#C49A52', '#B7833D', '#A77BB5', '#8960A1', '#C16D62', '#C5A34D'];
A.TITLE_COL = COL;
// metin karşıtlığı için rengi %22 koyulaştır
const dark = h => '#' + [1, 3, 5].map(k => Math.round(parseInt(h.slice(k, k + 2), 16) * .78).toString(16).padStart(2, '0')).join('');
A.titleCrest = function (i, o = {}) {
  const u = (A.UNVAN || [])[i] || {}, s = o.size || 64, lock = !!o.locked;
  const c = lock ? 'var(--rg-mute)' : dark(COL[i] || COL[0]), milestone = i % 2 === 1 && i > 1;
  return `<svg class="tcrest t${i} ${lock ? 'locked' : ''} ${o.cls || ''}" width="${s}" height="${s}" viewBox="0 0 120 120" role="img" aria-label="${esc(o.label || '')}" ${o.label ? '' : 'aria-hidden="true"'}>
   <circle cx="60" cy="60" r="55" fill="var(--rg-surface)" stroke="${c}" stroke-width="${lock ? 2.5 : 4}" ${lock ? 'stroke-dasharray="6 6"' : ''}/>
   <circle cx="60" cy="60" r="46" fill="${c}" fill-opacity="${lock ? .06 : .12}"/>
   ${milestone && !lock ? `<circle cx="60" cy="60" r="49.5" fill="none" stroke="${c}" stroke-width="1.5"/>` : ''}
   <g transform="translate(30 30) scale(2.5)" fill="none" stroke="${c}" stroke-width="${s < 28 ? 2.6 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${u.svg || ''}</g></svg>`;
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
  const hero = `<section class="thero t${u.idx}"><div class="thero-crest">${A.titleCrest(u.idx, { size: 120, label: u.name })}</div>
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
  d.innerHTML = `<div class="tearn-box"><div class="tearn-rays" aria-hidden="true"></div><div class="tearn-crest">${A.titleCrest(u.idx, { size: 120, label: u.name })}</div>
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
