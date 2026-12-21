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

// Rütbe amblemi: kademe renginde kalkan + kademe ikonu + derece işaretleri (I: 1, II: 2, III: 3 elmas).
// Hatamoto ve üstünde tepe süsü, Daimyo ve üstünde yan kanatlar, Şogun'da ikinci kanat çifti var. Kilitli rütbe soluk.
let gid = 0;
const TC = i => { const t = (A.TITLE_TIERS || [])[Math.floor(i / 3)]; return t ? t.c : ['#999', '#666']; };
A.titleCrest = function (i, o = {}) {
  const u = (A.UNVAN || [])[i] || {}, s = o.size || 64, lock = !!o.locked, t = u.tier || 0, d = u.div || 0;
  const [a, b] = TC(i), id = 'tg' + (++gid);
  const pips = Array.from({ length: d + 1 }, (_, k) => { const x = 60 + (k - d / 2) * 14; return `<path d="M${x} 88l5 5-5 5-5-5z" fill="#fff"/>`; }).join('');
  const crest = t >= 3 ? `<path d="M60 0l8 10H52z" fill="${b}"/>` : '';
  const w1 = t >= 4 ? `<path d="M19 30C8 32 3 42 3 54c7-3 12-8 16-14ZM101 30c11 2 16 12 16 24-7-3-12-8-16-14Z" fill="${b}"/>` : '';
  const w2 = t >= 5 ? `<path d="M20 58C10 62 7 72 9 82c6-4 10-10 13-17ZM100 58c10 4 13 14 11 24-6-4-10-10-13-17Z" fill="${a}" stroke="${b}" stroke-width="2"/>` : '';
  return `<svg class="tcrest t${i} ${lock ? 'locked' : ''} ${o.cls || ''}" width="${s}" height="${s}" viewBox="0 0 120 120" role="img" aria-label="${esc(o.label || '')}" ${o.label ? '' : 'aria-hidden="true"'}>
   <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${w1}${w2}${crest}
   <path d="M60 8 102 22V60c0 27-19 42-42 52C37 102 18 87 18 60V22Z" fill="url(#${id})" stroke="${b}" stroke-width="3"/>
   <path d="M60 16 95 28V60c0 22-15 35-35 44C40 95 25 82 25 60V28Z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
   <g transform="translate(37 28) scale(1.9)" fill="none" stroke="#fff" stroke-width="${s < 28 ? 2.8 : 2}" stroke-linecap="round" stroke-linejoin="round">${u.svg || ''}</g>${s >= 28 ? pips : ''}</svg>`;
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
    <div class="thero-b"><small>${T('Şu anki rütben', 'Your current rank')} · ${u.idx + 1}/${U().length}</small><h2><span class="jp" lang="ja">${esc(u.jp)}</span> <i>${esc(u.ro)}</i></h2><p class="thero-n">${esc(u.name)}</p><p>${esc(u.meaning)}</p>
     ${u.next ? `<div class="tnext"><div class="row between"><b>${T('Sonraki', 'Next')}: <span lang="ja">${esc(u.next.jp)}</span> ${esc(u.next.name)}</b><span>%${nextPct(u)}</span></div>${reqList(u.next.reqs)}</div>` : `<p><b>${T('Yolun zirvesindesin.', 'You stand at the summit.')}</b></p>`}
     ${A.storyTails && A.storyTails() > 1 ? `<a class="sm muted" href="#stories">🦊 ${T(`Kitsune'nin Yolu'nda ${A.storyTails()}/9 kuyruk kazandın`, `You've earned ${A.storyTails()}/9 tails on the Way of the Kitsune`)}</a>` : ''}</div></section>`;
  const ladder = U().map((t, i) => {
    const tt = (A.TITLE_TIERS || [])[t.tier] || {};
    const head = t.div === 0 ? `<li class="ttier t${i}"><b><span class="jp" lang="ja">${esc(tt.jp)}</span> ${esc(T(tt.tr, tt.en))}</b> <span class="muted sm">${tt.L ? tt.L + ' · ' : ''}${esc(T(...tt.m))}</span></li>` : '';
    const got = i <= u.idx, cur = i === u.idx, reqs = A.unvanReqs(i);
    const state = cur ? T('şu an', 'current') : got ? T('kazanıldı', 'earned') : T('kilitli', 'locked');
    return head + `<li class="tstep t${i} ${got ? 'got' : 'lock'} ${cur ? 'cur' : ''}"><div class="tstep-crest">${A.titleCrest(i, { size: 72, locked: !got, label: T(t.tr, t.en) })}${got ? '' : '<i class="tlock" aria-hidden="true">🔒</i>'}</div>
     <div class="tstep-b"><div class="row between"><b><span class="jp" lang="ja">${esc(t.jp)}</span> ${esc(T(t.tr, t.en))}</b><span class="tstate">${got && log[i] && !cur ? esc(log[i]) : state}</span></div>
      ${i === 0 ? `<p class="sm muted">${T('Başlangıç unvanı.', 'Starting title.')}</p>` : `<p class="sm ${got ? 'muted' : ''}">${reqs.map(q => `${q.done ? '✓' : '○'} ${esc(q.label)}`).join(' · ')}</p>`}</div></li>`;
  }).join('');
  return `<div class="crumbs"><a href="#progress">${T('İlerleme', 'Progress')}</a></div>
   ${hero}
   <h3 class="tl-h">${T('Rütbe basamakları', 'Rank ladder')}</h3><ol class="tladder">${ladder}</ol>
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
  const tailsBefore = tailsFor(S.tiSeen), tailsAfter = tailsFor(u.idx);
  for (let i = S.tiSeen + 1; i <= u.idx; i++) S.tiLog[i] = A.today ? A.today() : '';
  S.tiSeen = u.idx; A.save();
  const tailGrown = tailsAfter > tailsBefore ? tailsAfter : null;
  if (S.settings && S.settings.celebrate === false) { A.toast && A.toast(T(`Yeni rütbe: ${u.name}`, `New rank: ${u.name}`) + (tailGrown ? ' 🦊 ' + T(`+${tailGrown}. kuyruk`, `+tail ${tailGrown}`) : '')); return; }
  showEarn(u, tailGrown);
}
// Kuyruk sayısı (Kitsune'nin Yolu, js/story.js) artık rütbe kademesine bağlıdır, tek omurga: 18 rütbe / 2 = 9 kuyruk.
// Bölümlerin açılma şartı (ders/seviye ilerlemesi) değişmez; yalnız GÖSTERİLEN kuyruk sayacı buradan gelir.
const tailsFor = i => Math.max(1, Math.min(9, Math.ceil((i + 1) / 2)));
function showEarn(u, tailGrown) {
  const old = $('#tearn'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'tearn'; d.className = 'tearn t' + u.idx; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'tearn-h');
  d.innerHTML = `<div class="tearn-box"><div class="tearn-rays" aria-hidden="true"></div><div class="tearn-crest">${A.titleCrest(u.idx, { size: 120, label: u.name })}</div>
    <small>${T('Yeni rütbe', 'New rank')}</small><h2 id="tearn-h"><span class="jp" lang="ja">${esc(u.jp)}</span></h2><p class="tearn-n">${esc(u.name)} <i>· ${esc(u.ro)}</i></p><p>${esc(u.meaning)}</p>
    ${tailGrown ? `<p class="sm tearn-tail">🦊 ${esc(T(`Kon'un ${tailGrown}. kuyruğu çıktı!`, `Kon grew tail number ${tailGrown}!`))}</p>` : ''}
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

/* ---------- rütbe atlayışını Başarımlar'a bağla (21 Ara, tek omurga): her rütbe kazanınca otomatik, dürüst bir rozet
   ve js/motivation.js'in genel kuralıyla (worker/economy.js bdg: once → +3 ryo) ryo. Başarım listesi A.unvan'dan hesaplanır,
   ayrı bir koşul tutulmaz. ---------- */
const TIER_ICON = ['🌱', '🪨', '⚔️', '🚩', '🏯', '👑'];
if (A.badges) {
  const b0 = A.badges;
  A.badges = function () {
    const l = b0.apply(this, arguments);
    try {
      const cur = A.unvan().idx;
      return l.concat(U().map((t, i) => ({ key: 'rk' + i, fam: 'rk' + t.tier, ti: t.div, icon: TIER_ICON[t.tier] || '🎖',
        name: `${T('Rütbe', 'Rank')}: ${T(t.tr, t.en)}`, desc: T(...t.m), ok: i <= cur })));
    } catch (e) { return l; }
  };
}
if (A.badgeCat) {
  const bc0 = A.badgeCat;
  A.badgeCat = b => /^rk\d+$/.test(b.key || '') ? 'jlpt' : bc0(b);
}
})();
