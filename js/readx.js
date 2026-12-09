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
// tür görünümü: simge, Japonca etiket, renk
const GUI = { not: ['📝', 'メモ', '#d9a521'], eposta: ['✉️', 'メール', '#4f8cff'], ilan: ['📌', 'お知らせ', '#e0663f'], menu: ['🍽️', 'メニュー', '#c9794a'], bilgi: ['ℹ️', 'ご案内', '#2fa38a'], oyku: ['📖', '物語', '#9b6ad6'], diyalog: ['💬', '会話', '#2fa3c9'], haber: ['📰', 'ニュース', '#7a8699'], gorus: ['💭', '意見', '#d65a8a'], karsilastirma: ['⚖️', '比較', '#7c9a2a'], metin: ['📄', '文章', '#5b7bd6'] };
const gui = g => GUI[g] || ['📄', '文章', '#7a8699'];
A.readGenreUI = gui;
// cümle türü: 【başlık】, "A：" konuşmacı
const lineKind = j => { const p = plain(j).trim(); if (/^【.*】$/.test(p) || /^［.*］$/.test(p)) return { k: 'h' }; const m = j.match(/^([^：:{}\s]{1,8})[：:]\s*(.*)$/); return m ? { k: 'who', who: m[1], rest: m[2] } : { k: 'p' }; };
A.readLineKind = lineKind;
// N5 haftalık okuma ve seviye okumaları için tür eşlemesi (Türkçe tür adından)
const typeGenre = t => { t = String(t || '').toLocaleLowerCase('tr'); return /diyalo|konuşma|röportaj|mesajla/.test(t) ? 'diyalog' : /duyuru|ilan|kural/.test(t) ? 'ilan' : /e-posta|mektup|mesaj|davet/.test(t) ? 'eposta' : /menü/.test(t) ? 'menu' : /tarif|bilgi|tablo|anket/.test(t) ? 'bilgi' : /fikir|görüş|açıklama/.test(t) ? 'gorus' : /günlü|hikâye|hikaye|öykü|anlatı|seyahat/.test(t) ? 'oyku' : /not\b|not$/.test(t) ? 'not' : 'metin'; };
A.readTypeUI = t => gui(typeGenre(t));
// metni türüne göre 'kâğıt' görünümünde çiz (satır satır; diyaloglarda konuşma balonu)
A.paperHtml = (type, jp, opts) => {
  const g = (opts && opts.g) || typeGenre(type), u = gui(g), who = [];
  const lines = String(jp).split('\n').filter(l => l.trim()).map(l => {
    const lk = lineKind(l);
    if (lk.k === 'who' && g === 'diyalog') { if (!who.includes(lk.who)) who.push(lk.who); return `<div class="rxs bub ${who.indexOf(lk.who) % 2 ? 'sp2' : 'sp1'}"><span class="who">${esc(lk.who)}</span><div class="rxline"><span class="rxj">${A.fmt(lk.rest)}</span></div></div>`; }
    return `<div class="rxs ${lk.k === 'h' ? 'rxh' : ''}"><div class="rxline"><span class="rxj">${A.fmt(l)}</span></div></div>`;
  }).join('');
  return `<article class="paper g-${g}" lang="ja" style="--gc:${u[2]}"><div class="paper-h"><span aria-hidden="true">${u[0]}</span> ${u[1]}${type ? ` <span class="ptype" lang="tr">· ${esc(type)}</span>` : ''}</div><div class="rxtext jp">${lines}</div></article>`;
};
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
  const pct = Math.round(done / list.length * 100);
  return `<section class="rxlib" data-L="${L}"><div class="rxlib-head"><div><h3>${T('Okuma kütüphanesi', 'Reading library')} · ${L}</h3>
  <p class="muted sm">${T('Türlere göre kısa ve özgün metinler: notlar, e-postalar, duyurular, menüler, tablolar, öyküler, haberler ve görüş yazıları. Her metinde furigana, cümle cümle Türkçe çeviri, sözlükçe ve JLPT tarzı sorular var.', 'Original short texts by genre with furigana, sentence translations, glossary and JLPT-style questions.')}</p></div>
  <div class="rxlib-prog"><b>${done}<small>/${list.length}</small></b><span>${T('okundu', 'read')}</span><div class="bar"><i style="width:${pct}%"></i></div></div></div>${speed}
  <div class="lvchips rxf" role="group" aria-label="${T('Tür', 'Genre')}"><button class="chip on" data-g="">${T('Tümü', 'All')} <small>${list.length}</small></button>${genres.map(g => `<button class="chip" data-g="${g}">${gui(g)[0]} ${gname(g)} <small>${list.filter(x => x.g === g).length}</small></button>`).join('')}</div>
  <div class="grid rxgrid">${list.map(x => { const r = rx()[x.id], u = gui(x.g); return `<a class="card rxc ${r ? 'done' : ''}" data-g="${x.g}" href="#okux-${x.id}" style="--gc:${u[2]}"><span class="rxc-top"><span class="rxicon" aria-hidden="true">${u[0]}</span><span class="rxgn">${gname(x.g)}</span>${r ? `<span class="rxscore ${r.p >= 80 ? 'ok' : ''}">${r.p >= 80 ? '✓ ' : ''}%${r.p}</span>` : ''}</span><b>${esc(x.title)}</b><span class="rxprev jp" lang="ja">${esc(plain(x.s[0][0]))}${x.s[1] ? ' ' + esc(plain(x.s[1][0])) : ''}</span><span class="muted sm">~${mins(x)} ${T('dk', 'min')} · ${x.s.length} ${T('cümle', 'sentences')} · ${x.quiz.length} ${T('soru', 'questions')}${r && r.cpm ? ` · ${r.cpm} ${T('kr/dk', 'c/min')}` : ''}</span></a>`; }).join('')}</div></section>`;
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
    const u = gui(x.g); let who = [];
    const line = (s, i) => {
      const lk = lineKind(s[0]); let j = s[0], cls = 'rxs', lab = '';
      if (lk.k === 'h') cls += ' rxh';
      if (lk.k === 'who' && x.g === 'diyalog') { if (!who.includes(lk.who)) who.push(lk.who); const n = who.indexOf(lk.who) % 2; cls += ' bub ' + (n ? 'sp2' : 'sp1'); lab = `<span class="who">${esc(lk.who)}</span>`; j = lk.rest; }
      return `<div class="${cls}">${lab}<div class="rxline"><span class="rxj">${gloss(ruby(j), x.gl, used)}</span><span class="rxact"><button class="rxtb" data-i="${i}" aria-expanded="false" title="${T('Türkçesi', 'Translation')}" aria-label="${T('Türkçesi', 'Translation')}">${T('TR', 'EN')}</button>${A.sayBtn(s[0])}</span></div><span class="rxtr" id="rxt-${i}" hidden lang="${A.S.settings.ui === 'en' ? 'en' : 'tr'}">${esc(s[1])}</span></div>`;
    };
    return `<div class="crumbs"><a href="${back}">${x.L} ${T('okuma', 'reading')}</a> › ${esc(x.title)}</div>
    <div class="rxhead" style="--gc:${u[2]}"><div class="rxg"><span class="rxicon" aria-hidden="true">${u[0]}</span>${gname(x.g)} <span class="jp" lang="ja">· ${u[1]}</span><span class="pill">${x.L}</span></div><h2>${esc(x.title)}</h2>
     <p class="muted sm">~${mins(x)} ${T('dk', 'min')} · ${x.s.length} ${T('cümle', 'sentences')} · ${chars(x)} ${T('karakter', 'chars')} · ${x.quiz.length} ${T('soru', 'questions')}${r ? ` · ${T('son sonuç', 'last')} %${r.p}` : ''}</p>
     <ol class="rxsteps"><li>${T('Çeviriye bakmadan oku', 'Read without translation')}</li><li>${T('Takıldığın cümlede TR’ye bas, noktalı sözcüklere dokun', 'Tap TR on hard sentences, tap dotted words')}</li><li>${T('Soruları cevapla', 'Answer the questions')}</li></ol></div>
    <div class="rxbar">${A.sayBtn(x.s.map(s => s[0]).join('\n'), T('Tümünü dinle', 'Listen all'))}<button class="btn sm" id="rx-tr">${T('Tüm çevirileri göster', 'Show all translations')}</button><label class="btn sm rxfu"><input type="checkbox" id="rx-fu" ${A.S.settings.furigana === false ? '' : 'checked'}> ${T('Furigana', 'Furigana')}</label></div>
    <article class="paper g-${x.g}" lang="ja" style="--gc:${u[2]}"><div class="paper-h"><span aria-hidden="true">${u[0]}</span> ${u[1]}</div><div class="rxtext jp">${x.s.map(line).join('')}</div></article>
    <section class="card rxgl"><h3>📘 ${T('Sözlükçe', 'Glossary')} <span class="muted sm">${x.gl.length} ${T('sözcük', 'words')}</span></h3><div class="glgrid">${x.gl.map((g, i) => `<div class="glc"><span class="glw jp" lang="ja">${esc(g[0])}</span><span class="glr jp" lang="ja">${esc(g[1])}</span><span class="glm">${esc(g[2])}</span>${inReview(g[0]) ? `<span class="muted sm">✓ ${T('listede', 'in list')}</span>` : `<button class="btn sm rx-add" data-i="${i}">＋ ${T('Tekrar listesine ekle', 'Add to reviews')}</button>`}</div>`).join('')}</div><p class="muted sm">${T('Eklenen kelimeler bugünden itibaren günlük tekrarlarında sorulur.', 'Added words appear in your daily reviews from today.')}</p></section>
    <section class="card rxqs" id="rx-q"><h3>❓ ${T('Sorular', 'Questions')} <span class="muted sm" id="rx-qn">0/${x.quiz.length}</span></h3>${x.quiz.map((q, k) => `<div class="rxq" data-k="${k}"><p class="jp" lang="ja"><span class="qn">${k + 1}</span> ${esc(q[0])}</p><div class="opts">${shuf(q[2], x.id + k).map(o => `<button class="btn opt" data-o="${esc(o)}" lang="ja">${esc(o)}</button>`).join('')}</div><p class="rxexp sm" hidden></p></div>`).join('')}<div id="rx-res" class="rxres" hidden></div></section>
    <p class="muted sm">${T('Bu metinler uygulama için özgün olarak yazıldı; çeviriler insan eliyle yazılmış yaklaşık çevirilerdir.', 'Original texts; translations are approximate.')}</p>
    <div class="row">${nav(x)}<a class="btn" href="${back}">${T('Kütüphaneye dön', 'Back to library')}</a></div>`;
  },
  bind(id) {
    const x = find(id); if (!x) return;
    $$('.rxtb').forEach(b => b.onclick = () => { const t = $('#rxt-' + b.dataset.i); t.hidden = !t.hidden; b.setAttribute('aria-expanded', String(!t.hidden)); b.classList.toggle('on', !t.hidden); });
    const fu = $('#rx-fu'); if (fu) fu.onchange = () => $('.paper').classList.toggle('nofu', !fu.checked);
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
        qd.classList.add(ok ? 'right' : 'wrong'); const qn = $('#rx-qn'); if (qn) qn.textContent = (Object.keys(ans).length) + '/' + x.quiz.length;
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
          $('#rx-res').hidden = false; $('#rx-res').classList.toggle('ok', p >= 80); $('#rx-res').textContent = p >= 80 ? T(`%${p} — tebrikler, metni anladın.`, `${p}% — well done.`) : T(`%${p} — çevirilere bakıp metni bir kez daha oku.`, `${p}% — check the translations and read again.`);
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
