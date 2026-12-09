/* Ronin Gakuen — bölüm sayfalarına ortak başlık kartı (hero): seviye etiketi, ilerleme halkası, ana eylem ve özet kutuları.
   N5 bölümleri (Dersler, Program, Kana, Kanji, Kelime, Dinleme, Sınavlar) ve N4–N1 bölüm sayfaları aynı görünümü kullanır. */
(function () {
const A = window.APP, V = A.V || window.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pc = (a, b) => (b ? Math.round(a / b * 100) : 0);

// İlk <h2> (ve hemen ardından gelen <p class="lead">) başlık kartına dönüştürülür.
function heroize(html, o) {
  const re = /<h2>([\s\S]*?)<\/h2>\s*(?:<p class="lead">([\s\S]*?)<\/p>)?/;
  const m = html.match(re); if (!m) return html;
  const ring = o.ring ? `<div class="ring" style="--p:${Math.max(0, Math.min(100, o.ring.p))}"><b>${o.ring.b}</b><span>${o.ring.s}</span></div>` : '';
  const acts = (o.actions || []).filter(Boolean);
  const hero = `<section class="hero">${''}<div><div class="lvl-tag">${o.tag}</div><h2>${m[1]}</h2>${m[2] ? `<p class="lead">${m[2]}</p>` : (o.lead ? `<p class="lead">${o.lead}</p>` : '')}${acts.length ? `<div class="row hero-acts">${acts.join('')}</div>` : ''}</div>${ring}</section>`;
  const tiles = o.tiles && o.tiles.length ? `<div class="tiles lvtiles">${o.tiles.map(t => `<${t.href ? 'a' : 'div'} class="tile" ${t.href ? `href="${t.href}"` : ''}><b>${t.n}<small>/${t.of}</small></b><span>${t.t}</span></${t.href ? 'a' : 'div'}>`).join('')}</div>` : '';
  return html.replace(re, hero + tiles);
}
A.heroize = heroize;
const wrap = (v, fn) => { if (!v || v._hero) return; const h0 = v.html; v.html = function (a) { const h = h0.call(this, a); try { return heroize(h, fn(a)); } catch (e) { console.error(e); return h; } }; v._hero = true; };

const N5 = window.N5 || A.N5;
const prog = () => A.n5Progress();
const nextLesson = () => N5.lessonOrder.find(id => !A.lessonPassed(id));
const lessonHref = id => '#ders-' + id.replace('.', '-');

wrap(V.dersler, () => {
  const p = prog().parts, n = nextLesson();
  return {
    tag: 'JLPT N5 · 文法', ring: { p: pc(p.lessons.done, 36), b: '%' + pc(p.lessons.done, 36), s: T('dersler', 'lessons') },
    actions: [n ? `<a class="btn pri" href="${lessonHref(n)}">${T('Sıradaki ders', 'Next lesson')}: ${esc(N5.lessons[n].title)}</a>` : `<span class="pill green">✓ ${T('Tüm dersler tamamlandı', 'All lessons complete')}</span>`],
    tiles: [
      { n: p.lessons.done, of: 36, t: T('tamamlanan ders', 'lessons done') },
      { n: p.weeks.done, of: 12, t: T('geçilen haftalık sınav', 'weekly exams passed'), href: '#sinavlar' },
      { n: p.vocab.done, of: p.vocab.total, t: T('öğrenilen kelime', 'words learned'), href: '#kelime' },
      { n: p.kanji.done, of: p.kanji.total, t: T('öğrenilen kanji', 'kanji learned'), href: '#kanji' }
    ]
  };
});
wrap(V.program, () => {
  const total = (A.PLAN || []).length, done = (A.PLAN || []).filter((_, i) => A.dayDone(i)).length, cur = A.currentDay(), d = (A.PLAN || [])[cur];
  return {
    tag: 'JLPT N5 · ' + T('12 hafta', '12 weeks'), ring: { p: pc(done, total), b: done, s: '/' + total + ' ' + T('gün', 'days') },
    actions: [d ? `<a class="btn pri" href="#bugun">${T('Bugünün programı', "Today's plan")}: ${esc(A.dayTitle(d))}</a>` : '']
  };
});
wrap(V.kana, () => {
  const ids = Object.keys(A.ITEM || {}).filter(id => /^[hk]:/.test(id)), l = A.learned(ids);
  return {
    tag: 'かな · ' + T('temel', 'basics'), ring: { p: pc(l, ids.length), b: l, s: '/' + ids.length + ' kana' }
  };
});
wrap(V.kanji, () => {
  const p = prog().parts, due = A.dueIds().filter(id => id.startsWith('kj:')).length;
  return {
    tag: 'JLPT N5 · 漢字', ring: { p: pc(p.kanji.done, p.kanji.total), b: p.kanji.done, s: '/' + p.kanji.total + ' kanji' },
    actions: [due ? `<span class="pill red">${due} ${T('kanjinin tekrar zamanı geldi', 'kanji due')}</span>` : '']
  };
});
wrap(V.kelime, () => {
  const p = prog().parts;
  return { tag: 'JLPT N5 · 語彙', ring: { p: pc(p.vocab.done, p.vocab.total), b: p.vocab.done, s: '/' + p.vocab.total + ' ' + T('kelime', 'words') } };
});
wrap(V.dinleme, () => {
  const L = Object.values(N5.listening), d = L.filter(x => A.listenDone(x.id)).length, n = L.find(x => !A.listenDone(x.id));
  return {
    tag: 'JLPT N5 · 聴解', ring: { p: pc(d, L.length), b: d, s: '/' + L.length + ' ' + T('ders', 'lessons') },
    actions: [n ? `<a class="btn pri" href="#dinleme-${n.id.toLowerCase()}">${T('Sıradaki dinleme', 'Next listening')}: ${esc(n.title)}</a>` : '']
  };
});
if (V.sinavlar) { const h1 = V.sinavlar.html; V.sinavlar.html = function (a) { return h1.call(this, a).replace(/<hr>\s*<h2>([\s\S]*?)<\/h2>\s*<p class="lead">/, () => `<h3 class="sec-h">${T('N5 sınavları', 'N5 exams')}</h3><p class="muted">`); }; }
wrap(V.sinavlar, () => {
  const p = prog().parts, w = [...Array(12)].findIndex((_, i) => !A.weekPassed(i + 1));
  return {
    tag: '試験 · ' + T('sınavlar', 'exams'), ring: { p: pc(p.weeks.done, 12), b: p.weeks.done, s: '/12 ' + T('hafta', 'weeks') },
    actions: [w >= 0 ? `<a class="btn pri" href="#hafta-${w + 1}">${T(`${w + 1}. hafta sınavı`, `Week ${w + 1} exam`)}</a>` : '', `<a class="btn" href="#deneme">JLPT N5 ${T('denemesi', 'practice')}</a>`]
  };
});

// N4–N1 bölüm sayfaları
const LV = A.lvViews;
if (LV) {
  const lvw = (key, fn) => { const f = LV[key]; if (!f || f._hero) return; LV[key] = (L, a) => { const h = f(L, a); try { return heroize(h, fn(L, a)); } catch (e) { console.error(e); return h; } }; LV[key]._hero = true; };
  const lp = L => A.levelProgress(L);
  lvw('kanji', L => { const p = lp(L); return { tag: `JLPT ${L} · 漢字`, ring: { p: pc(p.kl, p.kanji), b: p.kl, s: '/' + p.kanji + ' kanji' }, lead: T('Karta dokun: çizgi sırası, okunuşlar ve kelimeler içinde kullanım.', 'Tap a card: stroke order, readings and use in words.') }; });
  lvw('kelime', L => { const p = lp(L); return { tag: `JLPT ${L} · 語彙`, ring: { p: pc(p.wl, p.words), b: p.wl, s: '/' + p.words + ' ' + T('kelime', 'words') }, lead: T('Kartlarla yeni kelime öğren, tekrarlarını yap ve sınav modlarıyla kendini dene.', 'Learn new words with cards, review them and test yourself.') }; });
  lvw('dinle', L => { const p = lp(L), D = JD.lv[L], n = D.listen.find(d => !(A.S.lv[L] && A.S.lv[L].ls && A.S.lv[L].ls[d.id])); return { tag: `JLPT ${L} · 聴解`, ring: { p: pc(p.ls, p.lsN), b: p.ls, s: '/' + p.lsN + ' ' + T('diyalog', 'dialogues') }, actions: [n ? `<a class="btn pri" href="#lv-${L.toLowerCase()}-dinle-${n.id}">${T('Sıradaki dinleme', 'Next listening')}: ${esc(n.title)}</a>` : ''] }; });
  lvw('sinav', L => { const last = ((A.S.lv[L] || {}).mock || []).slice(-1)[0]; return { tag: `JLPT ${L} · 試験`, ring: last ? { p: last.pct, b: '%' + last.pct, s: T('son deneme', 'last exam') } : null, lead: T('JLPT biçiminde ya da hızlı karışık deneme sınavı çöz; sonunda bölüm bölüm sonuç görürsün.', 'Take a JLPT-format or quick mixed practice exam and see results by section.') }; });
}
})();
