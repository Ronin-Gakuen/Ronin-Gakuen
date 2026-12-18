/* Ronin Gakuen — sayfa içleri (2026-12-15 talimatı, bölüm 4).
   js/layout.js her sayfanın iskeletini (başlık · ana alan · yan panel · alt bölüm) kurar; burası o iskeletin
   İÇİNİ sayfanın amacına göre düzenler. Kurallar:
     - Hiçbir veri, düğme kimliği veya işlev silinmez; öğeler yalnızca gruplanır, katlanır ya da özetlenir.
     - Bugün sayfasına dokunulmaz (layout.js zaten atlar).
     - Her kanca A.pgHooks[sayfa](pg, {M: ana alan, S: yan panel, L: alt bölüm, C: yan sütun}) biçimindedir
       ve layout.js her yeniden çizimde çağırır; hata olursa sayfa eski hâliyle kalır. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const is = (n, sel) => !!(n && n.nodeType === 1 && n.matches(sel));
const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || (A.S && A.S.settings && A.S.settings.calm);
const H = A.pgHooks = A.pgHooks || {};

// yan sütunu olmayan (tek sütun) sayfaya yan panel ekler
function sideOf(pg, R) {
  if (R.S.parentNode !== R.C) R.C.insertBefore(R.S, R.C.firstChild);
  if (R.C.parentNode !== pg) pg.appendChild(R.C);
  pg.classList.remove('pg-solo', 'pg-noside');
  return R.S;
}
// başlıkla başlayan gevşek öğe dizilerini kartlara toplar: h3 + ardındakiler (bir sonraki h3 ya da karta kadar)
function groupLoose(M, map) {
  const out = [];
  let box = null;
  [...M.children].forEach(n => {
    if (is(n, 'h3')) {
      const m = map.find(x => x.re.test(n.textContent));
      box = el('section', 'card pg-box pg-grp' + (m && m.cls ? ' ' + m.cls : ''));
      if (m && m.id) box.id = m.id;
      n.classList.add('pg-box-h');
      M.insertBefore(box, n); box.appendChild(n); out.push(box);
    } else if (box && !is(n, '.card, section, details')) box.appendChild(n);
    else box = null;
  });
  return out;
}
// sayfa içi atlama şeridi (bölümlere kaydırır; adres değişmez, geri tuşu sayfadan çıkar)
function jumpBar(items, label) {
  const nav = el('div', 'pg-jump'); nav.setAttribute('role', 'navigation'); nav.setAttribute('aria-label', label);
  nav.innerHTML = items.map(([id, t]) => `<button type="button" data-j="${id}">${esc(t)}</button>`).join('');
  nav.addEventListener('click', e => {
    const b = e.target.closest('[data-j]'); if (!b) return;
    const t = document.getElementById(b.dataset.j); if (!t) return;
    if (t.tagName === 'DETAILS') t.open = true;
    t.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
    t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
  });
  return nav;
}

/* ---------- İLERLEME ----------
   Önce: 2.600 px tek akış; 41 başarım kartı burada da tam ızgara (Başarımlar sayfasının kopyası), kana tabloları
   768 px, başlıksız tablolar. Şimdi: üstte bölümlere atlama şeridi; her bölüm kendi kartında; başarımlar özet +
   "tümü" bağlantısı; kana haritası katlanır. */
H.ilerleme = (pg, R) => {
  const M = R.M;
  // başarımlar kartı → özet
  const bc = [...M.querySelectorAll(':scope > .card')].find(c => c.querySelector('.badges'));
  if (bc && A.badges) {
    const b = A.badges(), on = b.filter(z => z.ok), near = b.filter(z => !z.ok).sort((x, y) => (y.prog || 0) - (x.prog || 0)).slice(0, 3);
    const tl = bc.querySelector('ul.tl'), pct = b.length ? Math.round(on.length / b.length * 100) : 0;
    const row = z => `<li class="ach-mini"><span class="ach-ic" aria-hidden="true">${esc(z.icon)}${z.tier ? `<sup>${esc(z.tier)}</sup>` : ''}</span><span><b>${esc(z.name)}</b><small>${esc(z.desc)}</small>${z.prog != null ? `<span class="mbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(z.prog * 100)}" aria-label="${esc(z.name)}"><i style="width:${Math.round(z.prog * 100)}%"></i></span>` : ''}</span></li>`;
    const nb = el('section', 'card pg-box pg-grp pg-ach');
    nb.id = 'pr-ach';
    nb.innerHTML = `<div class="row between"><h3 class="pg-box-h">${T('Başarımlar', 'Achievements')}</h3><a class="btn sm" href="#achievements">${T('Tümü', 'All')} →</a></div>
      <div class="ach-sum"><b>${on.length}<small>/${b.length}</small></b><span>${T('kazanıldı', 'earned')}</span><div class="bar"><i style="width:${pct}%"></i></div></div>
      ${near.length ? `<p class="muted sm">${T('Kazanmaya en yakın olanlar', 'Closest to earning')}</p><ul class="ach-near">${near.map(row).join('')}</ul>` : ''}`;
    if (tl) { const h = el('p', 'muted sm', T('Son kazanılanlar', 'Recently earned')); nb.appendChild(h); nb.appendChild(tl); }
    bc.replaceWith(nb);
  }
  // kana haritası: açıklama + iki tablo → katlanır kart
  const g2 = M.querySelector(':scope > .grid2');
  if (g2) {
    const d = el('details', 'card pg-box pg-grp pg-kmap'); d.id = 'pr-kana';
    const leg = g2.previousElementSibling && is(g2.previousElementSibling, '.legend') ? g2.previousElementSibling : null;
    d.innerHTML = `<summary><span class="pg-box-h">${T('Kana haritası', 'Kana map')}</span><span class="muted sm">${T('Hiragana ve katakana ustalığın; harfe dokununca okunur', 'Your hiragana and katakana mastery; tap a letter to hear it')}</span></summary>`;
    M.insertBefore(d, leg || g2);
    if (leg) d.appendChild(leg);
    d.appendChild(g2);
    const go = el('p', 'sm', `<a href="#kana">${T('Kana sayfasında çalış', 'Practise on the Kana page')} →</a>`); d.appendChild(go);
  }
  // başlıksız akış → bölüm kartları
  groupLoose(M, [
    { re: /Alan|Area/i, id: 'pr-area' },
    { re: /Çalışma süresi|Study time/i, id: 'pr-time', cls: 'pg-time' },
    { re: /yanlış|mistake/i, id: 'pr-err' }
  ]);
  const xp = M.querySelector(':scope > .xpcard'), lv = [...M.querySelectorAll(':scope > .card')].find(c => c.querySelector('.atable'));
  if (lv) lv.id = 'pr-lv';
  if (xp) xp.id = 'pr-xp';
  // veri bölümü: geliştirici notu yerine kullanıcıya ne yaptığını söyleyen metin (düğmeler ve işlevleri aynı)
  const dt = pg.querySelector('.pg-data');
  if (dt) {
    dt.id = 'pr-data';
    dt.querySelectorAll('h3').forEach(h => {
      if (/Claude|^(Özet ve yedek|Summary and backup)$/.test(h.textContent.trim())) {
        h.textContent = T('Özet ve yedek', 'Summary and backup');
        const p = h.nextElementSibling;
        if (is(p, 'p')) p.textContent = T('"Özeti kopyala" ilerlemeni kısa bir metin olarak panoya alır. "Yedeği kopyala" tüm ilerlemeni metin olarak saklar; başka bir cihazda "Yedekten geri yükle" ile geri yüklersin.', '"Copy summary" puts a short text of your progress on the clipboard. "Copy backup" keeps all your progress as text; restore it on another device with "Restore from backup".');
      }
      if (/Sıfırla|Reset/.test(h.textContent)) h.classList.add('pg-danger-h');
    });
  }
  const items = [['pr-lv', T('Seviyeler', 'Levels')], ['pr-ach', T('Başarımlar', 'Achievements')], ['pr-area', T('Alanlar', 'Areas')], ['pr-time', T('Süre', 'Time')], ['pr-kana', 'Kana'], ['pr-err', T('Zorlananlar', 'Mistakes')], ['pr-data', T('Veriler', 'Data')]]
    .filter(([id]) => pg.querySelector('#' + id));
  M.insertBefore(jumpBar(items, T('İlerleme bölümleri', 'Progress sections')), M.firstChild);
};

/* ---------- DERSLER ----------
   Önce: masaüstünde 12 haftanın hepsi açık (3.100 px). Şimdi: yalnız sıradaki dersin haftası açık, diğerleri tek
   satırlık özet; "tümünü aç/kapat" düğmesi; sıradaki haftaya git. */
H.dersler = (pg, R) => {
  const ws = [...R.M.querySelectorAll('details.wkgrp')]; if (ws.length < 2) return;
  let cur = ws.find(d => d.querySelector('.lcard.next')) || ws.find(d => !d.classList.contains('done')) || ws[ws.length - 1];
  ws.forEach(d => { d.open = d === cur; });
  cur.classList.add('wk-cur');
  const bar = el('div', 'pg-tools');
  const done = ws.filter(d => d.classList.contains('done')).length;
  bar.innerHTML = `<span class="muted sm">${T(`${ws.length} hafta · ${done} tamamlandı`, `${ws.length} weeks · ${done} done`)}</span><span class="row nowrap"><button type="button" class="btn sm" data-wk="cur">${T('Bu haftaya git', 'Go to this week')}</button><button type="button" class="btn sm" data-wk="all" aria-pressed="false">${T('Tümünü aç', 'Expand all')}</button></span>`;
  ws[0].before(bar);
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-wk]'); if (!b) return;
    if (b.dataset.wk === 'cur') { cur.open = true; cur.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); cur.querySelector('summary').focus({ preventScroll: true }); return; }
    const open = b.getAttribute('aria-pressed') !== 'true';
    ws.forEach(d => { d.open = open || d === cur; });
    b.setAttribute('aria-pressed', String(open)); b.textContent = open ? T('Tümünü kapat', 'Collapse all') : T('Tümünü aç', 'Expand all');
  });
};

/* ---------- PROGRAM ----------
   Önce: haftanın ritmi başlıkta tek uzun cümle (telefonda 9 satır). Şimdi: yedi günlük ritim şeridi;
   cümle yalnızca biçim bulunamazsa olduğu gibi kalır. */
const DAYS = [['Pazartesi', 'Pzt'], ['Salı', 'Sal'], ['Çarşamba', 'Çar'], ['Perşembe', 'Per'], ['Cuma', 'Cum'], ['Cumartesi', 'Cmt'], ['Pazar', 'Paz'],
  ['Monday', 'Mon'], ['Tuesday', 'Tue'], ['Wednesday', 'Wed'], ['Thursday', 'Thu'], ['Friday', 'Fri'], ['Saturday', 'Sat'], ['Sunday', 'Sun']];
H.program = (pg, R) => {
  const p = [...pg.querySelectorAll('.pg-hero p')].find(x => /^(Her hafta|Every week):/.test(x.textContent.trim()));
  if (!p || pg.querySelector('.wk-rhythm')) return;
  const tn = [...p.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!tn) return;
  const m = tn.textContent.trim().match(/^(?:Her hafta|Every week):\s*([^.]+)\.\s*(.*)$/);
  if (!m) return;
  const parts = m[1].split(/,\s*/).map(x => { const d = DAYS.find(([n]) => x.startsWith(n + ' ')); return d ? [d[1], d[0], x.slice(d[0].length + 1)] : null; });
  if (parts.length !== 7 || parts.some(x => !x)) return;
  const ol = el('ol', 'wk-rhythm'); ol.setAttribute('aria-label', T('Haftanın ritmi', 'Weekly rhythm'));
  ol.innerHTML = parts.map(([ab, full, what]) => `<li><abbr title="${esc(full)}">${esc(ab)}</abbr><span>${esc(what)}</span></li>`).join('');
  tn.textContent = m[2] || '';
  const box = el('section', 'card pg-box pg-rhythm', `<h3 class="pg-box-h">${T('Her haftanın ritmi', 'Every week')}</h3>`);
  box.appendChild(ol);
  R.M.insertBefore(box, R.M.firstChild);
};

/* ---------- DİNLEME ----------
   Önce: tek sütun parça listesi, sıradaki parça belli değil, nasıl çalışılacağı anlatılmıyor.
   Şimdi: sıradaki parça vurgulu; yanda dört adımlı çalışma yöntemi ve ses ipuçları. */
H.dinleme = (pg, R) => {
  const nx = pg.querySelector('.pg-hero a.btn.pri[href^="#listening-"]');
  const cards = [...R.M.querySelectorAll('a.lcard')];
  const c = nx && cards.find(a => a.getAttribute('href') === nx.getAttribute('href'));
  if (c) { c.classList.add('next'); const s = el('span', 'pill nxt', T('Sıradaki', 'Next')); c.insertBefore(s, c.children[1] || null); }
  const done = cards.filter(a => a.classList.contains('done')).length;
  if (pg.querySelector('.lsdrill')) return; // N4+ sayfasında yan panel zaten cümle pratiği
  const S = sideOf(pg, R);
  const st = el('section', 'card pg-box pg-how');
  st.innerHTML = `<h3 class="pg-box-h">${T('Bir parça nasıl çalışılır?', 'How to work through a track')}</h3>
    <ol class="how-steps">
      <li><b>${T('Dinle', 'Listen')}</b><span>${T('Önce metne bakmadan dinle; anlamadığın yerde tekrar çal.', 'Listen without the text first; replay what you miss.')}</span></li>
      <li><b>${T('Dikte', 'Dictation')}</b><span>${T("Duyduğunu kana ile yaz. Japonca klavye gerekmez: romaji yazarsan kanaya çevrilir. ん'den sonra ünlü ya da y geliyorsa n' yaz: kin'youbi → きんようび.", "Write what you hear in kana. No Japanese keyboard needed: romaji turns into kana. Before a vowel or y, type n' for ん: kin'youbi → きんようび.")}</span></li>
      <li><b>${T('Anla ve cevapla', 'Understand and reply')}</b><span>${T('Soruyu ve uygun cevabı seç.', 'Pick the answer and the fitting reply.')}</span></li>
      <li><b>${T('Gölge okuma', 'Shadowing')}</b><span>${T('Cümleyi duyar duymaz aynı ritimle yüksek sesle tekrarla.', 'Repeat the line aloud right after it, in the same rhythm.')}</span></li>
    </ol>
    <p class="muted sm">${T(`${cards.length} parçadan ${done} tanesi bitti. Kulaklık önerilir.`, `${done} of ${cards.length} tracks done. Headphones help.`)}</p>
    <p class="sm"><a href="#settings">${T('Ses ve efekt ayarları', 'Sound settings')} →</a></p>`;
  S.appendChild(st);
};

/* ---------- ARKADAŞLAR (misafir) ----------
   Önce: tek paragraf + düğme. Şimdi: hesapla neyin açıldığını gösteren gerçek boş durum. */
H.sosyal = (pg, R) => {
  const card = R.M.querySelector(':scope > .card'); if (!card || card.querySelector('.empty-st')) return;
  // 16 Ara: yalnız misafir kartı (paragraf + "Giriş yap"). Giriş yapmış kullanıcıda ilk kart arama formudur; eskiden bu kanca
  // formu siliyordu: arama kutusu kayboluyor, "Ara" düğmesi hiçbir şey yapmıyordu (arkadaş eklenemiyordu).
  if ((A.account && A.account.user) || card.querySelector('form, input')) return;
  const btn = card.querySelector('a, button'), p = card.querySelector('p') || null;
  const box = el('div', 'empty-st soc-empty');
  box.innerHTML = `<div class="es-ic" aria-hidden="true">仲間</div><h3>${T('Arkadaşlarınla birlikte çalış', 'Study together with friends')}</h3>
    <ul class="soc-list"><li>${T('Arkadaş ekle ve takip et', 'Add and follow friends')}</li><li>${T('Birlikte dostluk serisi tut', 'Keep a friendship streak together')}</li><li>${T('Sıralamada yerini gör', 'See where you stand on the leaderboard')}</li></ul>`;
  if (p) { p.classList.add('muted', 'sm'); box.appendChild(p); }
  if (btn) { btn.classList.add('pri'); box.appendChild(btn); }
  card.innerHTML = ''; card.appendChild(box);
};
// bu dosyadan önce çizilmiş ilk sayfa (doğrudan açılan bağlantı) kancasız kaldıysa bir kez yeniden çiz
const pg0 = document.querySelector('#view > .pg');
if (pg0 && [...pg0.classList].some(c => H[c.replace(/^pg-/, '')]) && A.route) A.route();
})();
