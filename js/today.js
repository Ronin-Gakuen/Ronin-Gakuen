/* Ronin Gakuen — "Bugün" ekranının Durum bölümü
   - alan bazında son cevaplara göre başarı (örnek büyüklüğüyle: "son 10 soruda %90")
   - son 7 günün eğilimi ve çalışma süresi
   - zayıf alan için somut öneri, hedef tamamlanınca "bugünlük yeterli" kapanışı
   İlkeler: aralıklı tekrar, hatırlayarak çalışma, karışık çalışma, kısa ve düzenli oturumlar. */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, today } = A, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const AREAS = [['kn', T('Kana', 'Kana')], ['v', T('Kelime', 'Vocabulary')], ['k', T('Kanji', 'Kanji')], ['g', T('Gramer', 'Grammar')], ['rd', T('Okuma/çeviri', 'Reading')], ['ls', T('Dinleme', 'Listening')]];
// her cevabı alan bazında kaydet (son 60)
const s0 = A.stat;
A.stat = function (area, ok) {
  s0(area, ok);
  const map = { goi: 'v', bunpo: 'g', dokkai: 'rd', chokai: 'ls', r: 'rd', l: 'ls', ls: 'ls', rd: 'rd' };
  const a = map[area] || area;
  const H = A.S.hist || (A.S.hist = {}); const h = H[a] || (H[a] = []);
  h.push(ok ? 1 : 0); if (h.length > 60) h.splice(0, h.length - 60);
};
function areaStat(a) {
  const h = (A.S.hist || {})[a] || [];
  const last = h.slice(-20), prev = h.slice(-40, -20);
  const pct = x => x.length ? Math.round(x.reduce((p, q) => p + q, 0) / x.length * 100) : null;
  return { n: last.length, pct: pct(last), prev: pct(prev) };
}
function week() {
  const days = [...Array(7)].map((_, k) => A.addDays(today(), k - 6));
  return days.map(d => { const L = A.S.log[d] || {}; return { d, min: Math.round((L.s || 0) / 60), r: L.r || 0, c: L.c || 0 }; });
}
A.statusParts = function (L) {
  const goal = A.S.settings.minutes || 30, lg = A.dayLog(), studied = Math.round((lg.s || 0) / 60);
  const due = A.dueIds().filter(id => !L || L === 'N5' ? !(A.ITEM[id] && A.ITEM[id].lv && A.ITEM[id].lv !== 'N5' && A.ITEM[id].lv !== 'ek') : A.ITEM[id] && A.ITEM[id].lv === L).length;
  const st = AREAS.map(([a, n]) => ({ a, n, ...areaStat(a) })).filter(x => x.n);
  const weak = st.filter(x => x.n >= 5 && x.pct < 60).sort((p, q) => p.pct - q.pct);
  const wk = week(), maxMin = Math.max(goal, ...wk.map(x => x.min));
  const activeDays = wk.filter(x => x.min >= 5 || x.r).length;
  const enough = studied >= goal && !due;
  const tip = weak.length ? { kn: T('Kana: kana tespitini yap ve yalnızca bilmediğin karakterlerle çalış.', 'Kana: run the kana check.'), v: T('Kelime: yeni kelime eklemeden önce tekrarları bitir; kartlarda önce hatırlamaya çalış, sonra çevir.', 'Vocabulary: finish reviews first.'), k: T('Kanji: okunuş rehberini (on/kun) gözden geçir ve 10 kanjilik karışık alıştırma yap.', 'Kanji: review on/kun guide.'), g: T('Gramer: son dersin "Sık yapılan hatalar" bölümünü yeniden oku ve alıştırmayı tekrarla.', 'Grammar: reread common mistakes.'), rd: T('Okuma: kısa bir metni önce sorulara bakarak oku; bilmediğin kelimeleri listeye ekle.', 'Reading: read one short text.'), ls: T('Dinleme: bir diyaloğu önce metinsiz, sonra metinle dinle ve iki satırını gölgele.', 'Listening: one dialogue with shadowing.') }[weak[0].a] : null;
  const arrow = x => x.prev == null || x.pct == null ? '' : x.pct > x.prev + 4 ? ' <span class="up" title="önceki 20 cevaba göre">▲</span>' : x.pct < x.prev - 4 ? ' <span class="down" title="önceki 20 cevaba göre">▼</span>' : '';
  const parts = { head: `<h3>${T('Durum', 'Status')}</h3>
  ${enough ? `<div class="card fill done-day row" style="gap:14px;align-items:center;flex-wrap:nowrap">${A.mascot ? A.mascot('calm', 72) : ''}<div><b>🌸 ${T('Bugünlük bu kadar yeterli.', "That's enough for today.")}</b><p>${T(`Günlük hedefini (${goal} dk) tamamladın ve bekleyen tekrar yok. Öğrendiklerin uykuda pekişir; yarın tekrar uğra. İstersen ek çalışma yapabilirsin ama şart değil.`, 'Goal met, no reviews left. Come back tomorrow.')}</p></div></div>`
    : `<div class="card fill"><div class="row between"><b>${T('Bugün', 'Today')}: ${studied} / ${goal} ${T('dk', 'min')}</b><span class="muted sm">${due ? T(`${due} tekrar bekliyor`, `${due} reviews due`) : T('tekrarlar bitti', 'reviews done')}</span></div><div class="bar"><i style="width:${Math.min(100, studied / goal * 100)}%;background:var(--green)"></i></div>
      <p class="sm">${due ? T('Önce tekrarları bitir: unutmak üzere olduğun şeyleri hatırlamak, yeni şey öğrenmekten daha verimlidir.', 'Do reviews first.') : studied < goal ? T(`Hedefe ${goal - studied} dakika kaldı. Planın sıradaki adımıyla devam et.`, 'Continue with the plan.') : T('Süre hedefi tamam; kalan tekrarları bitirince günü kapatabilirsin.', 'Finish remaining reviews.')}</p></div>`}`,
    table: `${st.length ? `<div class="scroll"><table class="atable"><thead><tr><th>${T('Alan', 'Area')}</th><th class="num">${T('Son cevaplar', 'Recent')}</th><th class="num">${T('Başarı', 'Accuracy')}</th><th>${T('Durum', 'Status')}</th></tr></thead><tbody>${st.map(x => `<tr class="${x.pct < 60 && x.n >= 5 ? 'weak' : ''}"><td>${esc(x.n ? AREAS.find(y => y[0] === x.a)[1] : '')}</td><td class="num">${T(`son ${x.n} soru`, `last ${x.n}`)}</td><td class="num">%${x.pct}${arrow(x)}</td><td>${x.n < 5 ? `<span class="muted">${T('az veri', 'few answers')}</span>` : x.pct >= 85 ? '✓ ' + T('güçlü', 'strong') : x.pct >= 60 ? T('orta', 'ok') : '⚠ ' + T('çalışılmalı', 'needs work')}</td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">${T('Henüz yeterli cevap yok. Birkaç alıştırma yaptıktan sonra burada alan alan başarın görünecek.', 'Not enough answers yet.')}</p>`}`,
    tip: `${tip ? `<div class="card minus"><b>${T('Öneri', 'Tip')}</b><p>${tip}</p></div>` : ''}`,
    week: `${activeDays ? `  <h4>${T('Son 7 gün', 'Last 7 days')} <span class="muted sm">· ${activeDays}/7 ${T('gün çalışıldı', 'active days')} · ${T('seri', 'streak')} ${A.streak()} ${T('gün', 'days')}</span></h4>
  <div class="wkbars" role="img" aria-label="${T('Son 7 günün çalışma süreleri', 'Study minutes last 7 days')}">${wk.map(x => `<div class="wkb"><i style="height:${Math.round(x.min / maxMin * 100)}%" class="${x.min >= goal ? 'ok' : ''}"></i><small>${x.min}</small><span>${x.d.slice(8)}</span></div>`).join('')}</div>
  <p class="muted sm">${T('Başarı yüzdeleri her alandaki son 20 cevabına göre hesaplanır (▲▼ önceki 20 cevaba göre değişim). Süre, sayfa açık ve sen etkinken sayılır.', 'Accuracy uses your last 20 answers per area.')}</p>` : ''}` };
  parts.areas = st; parts.weak = weak;
  return parts;
};
A.statusHtml = function (L) { const x = A.statusParts(L); return x.head + '\n  ' + x.table + '\n  ' + x.tip + '\n  ' + x.week; };
// N5 Bugün ekranında eski Durum bölümünü yenisiyle değiştir
if (V.bugun) {
  const h0 = V.bugun.html;
  V.bugun.html = function (a) {
    const s = h0.call(this, a), i = s.indexOf('<h3>Durum</h3>');
    return (i >= 0 ? s.slice(0, i) : s) + A.statusHtml('N5');
  };
}
})();
