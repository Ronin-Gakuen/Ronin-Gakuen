/* Ronin Gakuen — kanji/kana yazma alıştırması: GERÇEK çizgi denetimi
   Her çizgi, KanjiVG'deki karşılık gelen şablon çizgiyle karşılaştırılır:
   - sıra: yalnızca sıradaki çizgi kabul edilir; başka bir çizgiye benziyorsa "sıra yanlış" denir
   - yön: tersten çizilen çizgi reddedilir
   - şekil/konum: iki çizgi eşit aralıklı 32 noktaya örneklenir; ortalama nokta uzaklığı, başlangıç/bitiş
     uzaklığı ve uzunluk oranı eşiklerin altında olmalıdır (109×109 KanjiVG koordinatlarında). */
(function () {
'use strict';
const A = window.APP, { esc } = A;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const N = 32;

function resample(pts, n) {
  if (pts.length < 2) return Array.from({ length: n }, () => pts[0] || [0, 0]);
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = d[d.length - 1] || 1, out = []; let j = 0;
  for (let k = 0; k < n; k++) {
    const t = L * k / (n - 1);
    while (j < d.length - 2 && d[j + 1] < t) j++;
    const seg = d[j + 1] - d[j] || 1, r = (t - d[j]) / seg;
    out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * r, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * r]);
  }
  return out;
}
const plen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
const mean = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]); return s / a.length; };

// şablon çizgilerini tarayıcının SVG motoruyla örnekle (gerçek yol geometrisi)
function samplePaths(ds) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute'; document.body.appendChild(svg);
  const res = ds.map(d => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); svg.appendChild(p); const L = p.getTotalLength(), pts = []; for (let i = 0; i < 64; i++) { const q = p.getPointAtLength(L * i / 63); pts.push([q.x, q.y]); } return { pts: resample(pts, N), len: L }; });
  svg.remove(); return res;
}

// tek çizgi karşılaştırması → {ok, reason, score}
function compare(user, tpl) {
  // el titremesini yok saymak için uzunluğu hafif yumuşatılmış yoldan ölç
  const sm = user.map((p, i) => { const a = user[Math.max(0, i - 2)], b = user[Math.min(user.length - 1, i + 2)]; return [(a[0] + p[0] + b[0]) / 3, (a[1] + p[1] + b[1]) / 3]; });
  const u = resample(user, N), uL = plen(sm);
  const dist = mean(u, tpl.pts), rev = mean(u.slice().reverse(), tpl.pts);
  const tol = Math.min(19, Math.max(11, tpl.len * 0.2));
  const sd = Math.hypot(u[0][0] - tpl.pts[0][0], u[0][1] - tpl.pts[0][1]);
  const ed = Math.hypot(u[N - 1][0] - tpl.pts[N - 1][0], u[N - 1][1] - tpl.pts[N - 1][1]);
  const ratio = uL / (tpl.len || 1);
  if (rev < dist && rev < tol) return { ok: false, reason: 'dir', dist };
  if (dist > tol) return { ok: false, reason: 'shape', dist };
  if (sd > tol * 1.7 || ed > tol * 1.9) return { ok: false, reason: 'ends', dist };
  if (tpl.len > 18 && (ratio < 0.45 || ratio > 2.3)) return { ok: false, reason: 'len', dist };
  return { ok: true, dist };
}
A.strokeCompare = compare; A.strokeResample = resample;

A.writePad = function (host, ch, L) {
  const data = window.JD.strokes && window.JD.strokes[ch];
  if (!data) { host.innerHTML = `<p class="muted">${T('Bu karakter için çizgi verisi yok.', 'No stroke data for this character.')}</p>`; return; }
  const tpls = samplePaths(data.p);
  let k = 0, miss = 0, missHere = 0, guide = true, cur = null, done = false;
  host.innerHTML = `<div class="wpad">
   <div class="wbox"><svg viewBox="0 0 109 109" class="wsvg" aria-label="${T('Yazma alanı', 'Writing area')}">
    <g class="guide"><line x1="54.5" y1="0" x2="54.5" y2="109"/><line x1="0" y1="54.5" x2="109" y2="54.5"/></g>
    <g class="wghost">${data.p.map(d => `<path d="${esc(d)}"/>`).join('')}</g><g class="wdone"></g><g class="whint"></g><path class="wlive" d=""/></svg></div>
   <div class="wside"><p id="w-msg" class="wmsg" aria-live="polite">${T('1. çizgiyi çiz', 'Draw stroke 1')} (${data.p.length} ${T('çizgi', 'strokes')})</p>
    <div class="row"><label class="sm"><input type="checkbox" id="w-guide" checked> ${T('Silik şablon', 'Show guide')}</label></div>
    <div class="row"><button class="btn sm" id="w-hint">${T('İpucu', 'Hint')}</button><button class="btn sm" id="w-undo">${T('Geri al', 'Undo')}</button><button class="btn sm" id="w-reset">${T('Baştan', 'Restart')}</button></div>
    <p class="muted sm">${T('Her çizgi şablonla sıra, yön, konum ve şekil bakımından gerçekten karşılaştırılır. Parmakla ya da fareyle çiz.', 'Each stroke is checked for order, direction, position and shape.')}</p></div></div>`;
  const svg = host.querySelector('svg'), live = host.querySelector('.wlive'), doneG = host.querySelector('.wdone'), hintG = host.querySelector('.whint'), ghost = host.querySelector('.wghost'), msg = host.querySelector('#w-msg');
  const say = (t, cls) => { msg.textContent = t; msg.className = 'wmsg ' + (cls || ''); };
  const toLocal = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109]; };
  const redraw = () => { doneG.innerHTML = data.p.slice(0, k).map(d => `<path d="${esc(d)}"/>`).join(''); ghost.style.display = guide ? '' : 'none'; hintG.innerHTML = ''; };
  const hint = () => { hintG.innerHTML = `<path d="${esc(data.p[k])}" pathLength="1" class="anim"/><circle cx="${tpls[k].pts[0][0]}" cy="${tpls[k].pts[0][1]}" r="3.2"/>`; };
  svg.addEventListener('pointerdown', e => { if (done) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); cur = [toLocal(e)]; live.setAttribute('d', ''); });
  svg.addEventListener('pointermove', e => { if (!cur) return; e.preventDefault(); cur.push(toLocal(e)); live.setAttribute('d', 'M' + cur.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L')); });
  const up = e => {
    if (!cur) return; const pts = cur; cur = null; live.setAttribute('d', '');
    if (plen(pts) < 3) { if (tpls[k].len < 8) { /* çok kısa nokta çizgiler */ } else return; }
    const r = compare(pts, tpls[k]);
    if (r.ok) {
      k++; missHere = 0; redraw();
      if (k >= tpls.length) { done = true; const perfect = miss === 0; say(perfect ? T('Mükemmel! Tüm çizgiler doğru sırada ve yönde.', 'Perfect! All strokes correct.') : T(`Tamamlandı. ${miss} hatalı deneme.`, `Done with ${miss} mistakes.`), 'ok'); A.stat('k', perfect); if (perfect) { A.S.wr = (A.S.wr || 0) + 1; } A.save(); finish(perfect); }
      else say(`✓ ${T('Doğru', 'Correct')} — ${k + 1}. ${T('çizgi', 'stroke')}`, 'ok');
      return;
    }
    miss++; missHere++;
    // başka bir (çizilmemiş) çizgiye mi benziyor? → sıra hatası
    let other = -1; for (let j = k + 1; j < tpls.length; j++) if (compare(pts, tpls[j]).ok) { other = j; break; }
    const why = other >= 0 ? T(`Sıra yanlış: bu ${other + 1}. çizgi. Şimdi ${k + 1}. çizgiyi çiz.`, `Wrong order: that is stroke ${other + 1}. Draw stroke ${k + 1}.`)
      : r.reason === 'dir' ? T('Yön ters: çizgiyi diğer uçtan başlat.', 'Wrong direction.')
      : r.reason === 'ends' ? T('Başlangıç ya da bitiş noktası yanlış yerde.', 'Start or end point is off.')
      : r.reason === 'len' ? T('Çizgi boyu uymuyor.', 'Stroke length is off.')
      : T('Şekil ya da konum uymuyor.', 'Shape or position is off.');
    say('✕ ' + why, 'bad');
    live.classList.add('bad'); live.setAttribute('d', 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L')); setTimeout(() => { live.classList.remove('bad'); live.setAttribute('d', ''); }, 600);
    if (missHere >= 2) hint();
  };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', () => { cur = null; live.setAttribute('d', ''); });
  host.querySelector('#w-guide').onchange = e => { guide = e.target.checked; redraw(); };
  host.querySelector('#w-hint').onclick = () => { if (!done) { hint(); } };
  host.querySelector('#w-undo').onclick = () => { if (k > 0 && !done) { k--; redraw(); say(`${k + 1}. ${T('çizgiyi çiz', 'draw stroke')}`); } };
  host.querySelector('#w-reset').onclick = () => { k = 0; miss = 0; missHere = 0; done = false; redraw(); host.querySelector('.wfin') && host.querySelector('.wfin').remove(); say(`${T('1. çizgiyi çiz', 'Draw stroke 1')}`); };
  function finish(perfect) {
    const d = document.createElement('div'); d.className = 'wfin row';
    d.innerHTML = `<button class="btn pri sm" id="w-again">${T('Tekrar yaz', 'Write again')}</button><button class="btn sm" id="w-blind">${T('Şablonsuz dene', 'Try without guide')}</button>`;
    host.querySelector('.wside').appendChild(d);
    d.querySelector('#w-again').onclick = () => host.querySelector('#w-reset').click();
    d.querySelector('#w-blind').onclick = () => { host.querySelector('#w-guide').checked = false; guide = false; host.querySelector('#w-reset').click(); };
  }
};
})();
