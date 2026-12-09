/* Ronin Gakuen — ek okuma kütüphanesi (data/readings-x.js)
   #okux-<id> okuyucu: furigana, cümle cümle çeviri, sözlükçe, sesli okuma, JLPT tarzı sorular.
   Sonuçlar A.S.rx[id] = {p, d} */
(function () {
const A = window.APP, V = A.V || window.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const today = () => new Date().toLocaleDateString('sv-SE');
const GENRE = { not: ['Not', 'Note'], eposta: ['E-posta', 'E-mail'], ilan: ['Duyuru', 'Notice'], menu: ['Menü', 'Menu'], bilgi: ['Bilgi arama', 'Info search'], oyku: ['Öykü', 'Story'], diyalog: ['Diyalog', 'Dialogue'], haber: ['Haber', 'News'], gorus: ['Görüş yazısı', 'Opinion'], karsilastirma: ['Karşılaştırmalı', 'Comparative'] };
const gname = g => T(...(GENRE[g] || [g, g]));
const ruby = s => esc(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
const plain = s => s.replace(/\{([^|}]+)\|([^}]+)\}/g, '$1');
const kana = s => s.replace(/\{([^|}]+)\|([^}]+)\}/g, '$2');
const all = () => { const r = []; const X = (window.JD && JD.readX) || {}; for (const L in X) X[L].forEach(x => r.push(Object.assign({ L }, x))); return r; };
const find = id => all().find(x => x.id === id);
const chars = x => x.s.reduce((a, s) => a + plain(s[0]).length, 0);
// okuma hızı: N5 ~ 100, N1 ~ 300 karakter/dk (öğrenen için) + soru başına ~1 dk
const mins = x => Math.max(2, Math.round(chars(x) / ({ N5: 100, N4: 140, N3: 180, N2: 240, N1: 300 }[x.L]) + x.quiz.length));
const rx = () => (A.S.rx = A.S.rx || {});
// --- metinden tekrar listesine kelime ekleme ---
// Kelime uygulamanın listelerinde varsa o kayıt kullanılır; yoksa metindeki okunuş ve anlamla özel bir kayıt açılır.
const regCustom = () => { const M = A.S.myWords || {}; for (const id in M) if (!A.ITEM[id]) A.ITEM[id] = Object.assign({ id, kind: 'word', ex: '', et: '', c: '' }, M[id]); };
regCustom();
const findItem = w => Object.keys(A.ITEM).find(id => A.ITEM[id].kind === 'word' && A.ITEM[id].w === w);
A.addToReview = (w, r, tr) => {
  let id = findItem(w);
  if (!id) { id = 'my:' + w; A.S.myWords = A.S.myWords || {}; A.S.myWords[id] = { w, r, tr }; regCustom(); }
  const it = A.S.items[id];
  if (it && it.b > 0) return { id, already: true };
  A.S.items[id] = Object.assign(it || { n: 0, e: 0 }, { b: 1, due: today() }); A.save();
  return { id, already: false };
};
const inReview = w => { const id = findItem(w) || ('my:' + w); const it = A.S.items[id]; return !!(it && it.b > 0); };
A.readXList = L => ((window.JD && JD.readX && JD.readX[L]) || []).map(x => Object.assign({ L }, x));
A.readXDone = () => Object.keys(rx()).length;

// kütüphane bölümü (seviye okuma sayfalarının altına eklenir)
A.readXSection = L => {
  const list = A.readXList(L); if (!list.length) return '';
  const genres = [...new Set(list.map(x => x.g))];
  const done = list.filter(x => rx()[x.id]).length;
  const sp = (A.S.rxSpeed || []).filter(z => z.L === L), avg = a => a.length ? Math.round(a.reduce((t, z) => t + z.cpm, 0) / a.length) : 0;
  const first = avg(sp.slice(0, 3)), last = avg(sp.slice(-3));
  const speed = sp.length ? `<p class="sm">${T(`${L} okuma hızın (son ${Math.min(3, sp.length)} metin): yaklaşık ${last} karakter/dk`, `${L} reading speed (last texts): ~${last} chars/min`)}${sp.length >= 6 ? T(` · ilk metinlerinde ${first} karakter/dk idi`, ` · was ${first} at first`) : ''}. <span class="muted">${T('Süre, metni açtığın andan son soruyu cevapladığın ana kadar ölçülür.', 'Measured from opening the text to the last answer.')}</span></p>` : '';
  return `<section class="rxlib" data-L="${L}"><h3>${T('Okuma kütüphanesi', 'Reading library')} · ${L} <span class="muted sm">${done}/${list.length} ${T('okundu', 'read')}</span></h3>
  <p class="muted sm">${T('Türlere göre kısa ve özgün metinler: notlar, e-postalar, duyurular, menüler, tablolar, öyküler, haberler ve görüş yazıları. Her metinde furigana, cümle cümle Türkçe çeviri, sözlükçe ve JLPT tarzı sorular var.', 'Original short texts by genre with furigana, sentence translations, glossary and JLPT-style questions.')}</p>${speed}
  <div class="lvchips rxf" role="group" aria-label="${T('Tür', 'Genre')}"><button class="chip on" data-g="">${T('Tümü', 'All')}</button>${genres.map(g => `<button class="chip" data-g="${g}">${gname(g)}</button>`).join('')}</div>
  <div class="grid">${list.map(x => { const r = rx()[x.id]; return `<a class="card lcard rxc ${r ? 'done' : ''}" data-g="${x.g}" href="#okux-${x.id}"><span class="pill">${gname(x.g)}</span>${r ? `<span class="pill ${r.p >= 80 ? 'green' : ''}">%${r.p}</span>` : ''}${r && r.cpm ? `<span class="pill">${r.cpm} ${T('kr/dk', 'c/min')}</span>` : ''}<b>${esc(x.title)}</b><span class="muted sm">~${mins(x)} ${T('dk', 'min')} · ${x.s.length} ${T('cümle', 'sentences')} · ${x.quiz.length} ${T('soru', 'questions')}</span></a>`; }).join('')}</div></section>`;
};
A.bindReadX = root => {
  (root || document).querySelectorAll('.rxlib').forEach(sec => {
    sec.querySelectorAll('.rxf .chip').forEach(b => b.onclick = () => {
      sec.querySelectorAll('.rxf .chip').forEach(c => c.classList.toggle('on', c === b));
      sec.querySelectorAll('.rxc').forEach(c => { c.style.display = !b.dataset.g || c.dataset.g === b.dataset.g ? '' : 'none'; });
    });
  });
};

// okuyucu
V.okux = {
  html(id) {
    const x = find(id); if (!x) return `<p>${T('Metin bulunamadı.', 'Text not found.')}</p><a class="btn" href="#okuma">${T('Okuma', 'Reading')}</a>`;
    const back = x.L === 'N5' ? '#n5-okuma' : `#lv-${x.L.toLowerCase()}-oku`;
    const r = rx()[x.id];
    const used = new Set();
    return `<div class="crumbs"><a href="${back}">${x.L} ${T('okuma', 'reading')}</a> › ${esc(x.title)}</div>
    <h2>${esc(x.title)}</h2><p class="muted sm"><span class="pill">${x.L}</span> <span class="pill">${gname(x.g)}</span> ~${mins(x)} ${T('dk', 'min')} · ${chars(x)} ${T('karakter', 'chars')}${r ? ` · ${T('son sonuç', 'last')} %${r.p}` : ''}</p>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0">${A.sayBtn(x.s.map(s => s[0]).join('\n'), T('Tümünü dinle', 'Listen all'))}<button class="btn sm" id="rx-tr">${T('Tüm çevirileri göster', 'Show all translations')}</button></div>
    <p class="muted sm">${T('İpucu: önce çeviriye bakmadan oku. Takıldığın cümlenin yanındaki “TR” düğmesine bas. Altı çizili sözcüklere dokununca anlamı çıkar.', 'Tip: read first without translation; tap TR next to a sentence; tap underlined words for meaning.')}</p>
    <div class="card rxtext jp" lang="ja">${x.s.map((s, i) => `<p class="rxs"><span class="rxj">${gloss(ruby(s[0]), x.gl, used)}</span> <button class="btn sm ghost rxtb" data-i="${i}" aria-expanded="false" title="${T('Türkçesi', 'Translation')}">TR</button>${A.sayBtn(s[0])}<span class="rxtr muted" id="rxt-${i}" hidden lang="tr">${esc(s[1])}</span></p>`).join('')}</div>
    <div class="card"><h3>${T('Sözlükçe', 'Glossary')}</h3><table class="ktab">${x.gl.map((g, i) => `<tr><td class="jp" lang="ja">${esc(g[0])}</td><td class="jp" lang="ja">${esc(g[1])}</td><td>${esc(g[2])}</td><td>${inReview(g[0]) ? `<span class="muted sm">✓ ${T('listede', 'in list')}</span>` : `<button class="btn sm rx-add" data-i="${i}">＋ ${T('Tekrar listesine ekle', 'Add to reviews')}</button>`}</td></tr>`).join('')}</table><p class="muted sm">${T('Eklenen kelimeler bugünden itibaren günlük tekrarlarında sorulur.', 'Added words appear in your daily reviews from today.')}</p></div>
    <div class="card" id="rx-q"><h3>${T('Sorular', 'Questions')} (${x.quiz.length})</h3>${x.quiz.map((q, k) => `<div class="rxq" data-k="${k}"><p class="jp" lang="ja"><b>${k + 1}.</b> ${esc(q[0])}</p><div class="opts">${shuf(q[2], x.id + k).map(o => `<button class="btn opt" data-o="${esc(o)}" lang="ja">${esc(o)}</button>`).join('')}</div><p class="rxexp muted sm" hidden></p></div>`).join('')}<p id="rx-res" class="lead"></p></div>
    <p class="muted sm">${T('Bu metinler uygulama için özgün olarak yazıldı; çeviriler insan eliyle yazılmış yaklaşık çevirilerdir.', 'Original texts; translations are approximate.')}</p>
    ${nav(x)}`;
  },
  bind(id) {
    const x = find(id); if (!x) return;
    $$('.rxtb').forEach(b => b.onclick = () => { const t = $('#rxt-' + b.dataset.i); t.hidden = !t.hidden; b.setAttribute('aria-expanded', String(!t.hidden)); });
    const ta = $('#rx-tr'); if (ta) ta.onclick = () => { const show = $$('.rxtr').some(t => t.hidden); $$('.rxtr').forEach(t => t.hidden = !show); $$('.rxtb').forEach(b => b.setAttribute('aria-expanded', String(show))); ta.textContent = show ? T('Çevirileri gizle', 'Hide translations') : T('Tüm çevirileri göster', 'Show all translations'); };
    $$('.gw').forEach(w => w.onclick = () => { $$('.gpop').forEach(p => p.remove()); const p = document.createElement('span'); p.className = 'gpop'; p.textContent = `${w.dataset.r} — ${w.dataset.m}`; w.after(p); setTimeout(() => p.remove(), 4000); });
    document.querySelectorAll('.rx-add').forEach(b => b.onclick = () => { const g = x.gl[+b.dataset.i]; const r = A.addToReview(g[0], g[1], g[2]); b.outerHTML = `<span class="muted sm">✓ ${r.already ? T('zaten listede', 'already in list') : T('eklendi', 'added')}</span>`; });
    const t0 = Date.now();
    const ans = {};
    $$('.rxq').forEach(qd => {
      const k = +qd.dataset.k, q = x.quiz[k];
      qd.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        if (ans[k] !== undefined) return;
        const ok = b.dataset.o === q[1]; ans[k] = ok;
        qd.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.dataset.o === q[1]) o.classList.add('ok'); });
        if (!ok) b.classList.add('bad');
        const e = qd.querySelector('.rxexp'); e.hidden = false; e.textContent = (ok ? '✓ ' : '✗ ' + T('Doğru cevap: ', 'Answer: ') + q[1] + ' — ') + q[3];
        A.sfx && A.sfx(ok ? 'ok' : 'bad');
        if (A.stat) try { A.stat('dokkai', ok); } catch (e) {}
        if (Object.keys(ans).length === x.quiz.length) {
          const p = Math.round(100 * Object.values(ans).filter(Boolean).length / x.quiz.length);
          const mins = (Date.now() - t0) / 60000, cpm = mins >= 0.3 ? Math.round(chars(x) / mins) : null;
          const old = rx()[x.id]; rx()[x.id] = { p: old && old.p > p ? old.p : p, d: today(), cpm: cpm || (old && old.cpm) || null, n: ((old && old.n) || 0) + 1 };
          A.S.rxSpeed = (A.S.rxSpeed || []).concat(cpm ? [{ L: x.L, cpm, d: today() }] : []).slice(-60);
          A.S.log = A.S.log || {}; A.save();
          if (cpm) $('#rx-res').insertAdjacentHTML('afterend', `<p class="muted sm">${T(`Okuma ve cevaplama süren: ${Math.max(1, Math.round(mins))} dk · yaklaşık ${cpm} karakter/dk.`, `Time: ${Math.max(1, Math.round(mins))} min · about ${cpm} chars/min.`)}</p>`);
          $('#rx-res').textContent = p >= 80 ? T(`%${p} — tebrikler, metni anladın.`, `${p}% — well done.`) : T(`%${p} — çevirilere bakıp metni bir kez daha oku.`, `${p}% — check the translations and read again.`);
          A.checkBadges && A.checkBadges();
        }
      });
    });
  }
};
// sözlükçe kelimelerini metinde işaretle (ilk geçiş)
function gloss(html, gl, used) {
  const span = (r, m, inner) => `<span class="gw" tabindex="0" role="button" data-r="${esc(r)}" data-m="${esc(m)}">${inner}</span>`;
  // düz metinde (etiket ve ruby dışında) ilk geçişi işaretle
  const plainWrap = (str, r, m) => {
    if (!str) return false;
    let from = 0;
    for (;;) {
      const i = html.indexOf(str, from); if (i < 0) return false;
      const before = html.slice(0, i);
      const inRuby = (before.match(/<ruby>/g) || []).length !== (before.match(/<\/ruby>/g) || []).length;
      const inTag = /<[^>]*$/.test(before), inGw = before.lastIndexOf('class="gw"') > before.lastIndexOf('</span>');
      if (!inRuby && !inTag && !inGw) { html = before + span(r, m, str) + html.slice(i + str.length); return true; }
      from = i + str.length;
    }
  };
  gl.forEach(([w, r, m]) => {
    if (/〜/.test(w) || (used && used.has(w))) return;
    const n0 = (html.match(/class="gw"/g) || []).length;
    const stem = x => x.length > 2 ? x.replace(/[るうくすつぬむぶぐい]$/, '') : x;
    (() => {
      if (plainWrap(stem(w), r, m)) return;
      const k = (w.match(/^[\u4e00-\u9fff々]+/) || [])[0];
      if (k) { const tag = `<ruby>${k}<rt>`, j = html.indexOf(tag); if (j >= 0) { const e = html.indexOf('</ruby>', j) + 7; html = html.slice(0, j) + span(r, m, html.slice(j, e)) + html.slice(e); return; } }
      plainWrap(stem(r), r, m);
    })();
    if (used && (html.match(/class="gw"/g) || []).length > n0) used.add(w);
  });
  return html;
}
// kararlı karıştırma (her açılışta aynı sıra, sorular arasında farklı)
function shuf(a, seed) { let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0; const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) | 0; const j = Math.abs(h) % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }
function nav(x) { const l = A.readXList(x.L), i = l.findIndex(y => y.id === x.id), n = l[i + 1]; return n ? `<a class="btn pri" href="#okux-${n.id}">${T('Sonraki metin', 'Next text')}: ${esc(n.title)} →</a>` : ''; }

// rota
const r0 = A.route;
A.route = function () {
  if (A.sess) return;
  const h = decodeURIComponent((location.hash || '').slice(1));
  const m = h.match(/^okux-(x\d-\d+)$/);
  if (!m) return r0.apply(this, arguments);
  A.stopSpeak && A.stopSpeak();
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'okuma'));
  const xx = find(m[1]); if (xx && xx.L !== 'N5' && A.loadLevel) A.loadLevel(xx.L).catch(() => { }); // tekrar listesine eklerken seviyenin kelime kaydı kullanılsın
  $('#view').innerHTML = V.okux.html(m[1]); A.bindSay($('#view')); V.okux.bind(m[1]);
  window.scrollTo(0, 0); document.body.classList.toggle('nofuri', A.S.settings.furigana === false);
};
// N5 okuma sekmesine ve seviye okuma sayfalarına ekle
if (V.okuma) { const h0 = V.okuma.html, b0 = V.okuma.bind; V.okuma.html = function (a) { return h0.call(this, a) + A.readXSection('N5'); }; V.okuma.bind = function (a) { b0 && b0.call(this, a); A.bindReadX($('#view')); }; }
const LV = A.lvViews;
if (LV && LV.oku) { const h1 = LV.oku, b1 = LV.okuBind; LV.oku = L => h1(L) + A.readXSection(L); LV.okuBind = (L, a) => { b1 && b1(L, a); A.bindReadX($('#view')); }; }
})();
