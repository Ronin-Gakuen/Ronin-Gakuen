/* Ronin Gakuen — ek okuma kütüphanesi (data/readings-x.js)
   #reading-<id> okuyucu: furigana, cümle cümle çeviri, sözlükçe, sesli okuma, JLPT tarzı sorular.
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
  <div class="grid rxgrid">${list.map(x => { const r = rx()[x.id], u = gui(x.g); return `<a class="card rxc ${r ? 'done' : ''}" data-g="${x.g}" href="#reading-${x.id}" style="--gc:${u[2]}"><span class="rxc-top"><span class="rxicon" aria-hidden="true">${u[0]}</span><span class="rxgn">${gname(x.g)}</span>${r ? `<span class="rxscore ${r.p >= 80 ? 'ok' : ''}">${r.p >= 80 ? '✓ ' : ''}%${r.p}</span>` : ''}</span><b>${esc(x.title)}</b><span class="rxprev jp" lang="ja">${esc(plain(x.s[0][0]))}${x.s[1] ? ' ' + esc(plain(x.s[1][0])) : ''}</span><span class="muted sm">~${mins(x)} ${T('dk', 'min')} · ${x.s.length} ${T('cümle', 'sentences')} · ${x.quiz.length} ${T('soru', 'questions')}${r && r.cpm ? ` · ${r.cpm} ${T('kr/dk', 'c/min')}` : ''}</span></a>`; }).join('')}</div></section>`;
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
    const x = find(id); if (!x) return `<p>${T('Metin bulunamadı.', 'Text not found.')}</p><a class="btn" href="#reading">${T('Okuma', 'Reading')}</a>`;
    const back = x.L === 'N5' ? '#n5-reading' : `#lv-${x.L.toLowerCase()}-reading`;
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
     <ol class="rxsteps"><li>${T('Çeviriye bakmadan oku', 'Read without translation')}</li><li>${T('Bilmediğin sözcüğe ya da eke (を, ました…) dokun, Türkçe açıklaması çıksın; takıldığın cümlede TR’ye bas', 'Tap an unknown word or ending (を, ました…) for its meaning; tap TR on hard sentences')}</li><li>${T('Soruları cevapla', 'Answer the questions')}</li></ol></div>
    <div class="rxbar">${A.sayBtn(x.s.map(s => s[0]).join('\n'), T('Tümünü dinle', 'Listen all'))}<button class="btn sm" id="rx-tr">${T('Tüm çevirileri göster', 'Show all translations')}</button><label class="btn sm rxfu"><input type="checkbox" id="rx-fu" ${A.S.settings.furigana === false ? '' : 'checked'}> ${T('Furigana', 'Furigana')}</label></div>
    <article class="paper g-${x.g}" lang="ja" style="--gc:${u[2]}"><div class="paper-h"><span aria-hidden="true">${u[0]}</span> ${u[1]}</div><div class="rxtext jp">${x.s.map(line).join('')}</div></article>
    <section class="card rxgl"><h3>📘 ${T('Sözlükçe', 'Glossary')} <span class="muted sm">${x.gl.length} ${T('sözcük', 'words')}</span></h3><div class="glgrid">${x.gl.map((g, i) => `<div class="glc"><span class="glw jp" lang="ja">${esc(g[0])}</span><span class="glr jp" lang="ja">${esc(g[1])}</span><span class="glm">${esc(g[2])}</span>${inReview(g[0]) ? `<span class="muted sm">✓ ${T('listede', 'in list')}</span>` : `<button class="btn sm rx-add" data-i="${i}">＋ ${T('Tekrar listesine ekle', 'Add to reviews')}</button>`}</div>`).join('')}</div><p class="muted sm">${T('Eklenen kelimeler bugünden itibaren günlük tekrarlarında sorulur.', 'Added words appear in your daily reviews from today.')}</p></section>
    <section class="card rxqs" id="rx-q"><h3>❓ ${T('Sorular', 'Questions')} <span class="muted sm" id="rx-qn">0/${x.quiz.length}</span></h3>${x.quiz.map((q, k) => `<div class="rxq" data-k="${k}"><p class="jp" lang="ja"><span class="qn">${k + 1}</span> ${esc(q[0])}</p><div class="opts">${shuf(q[2], x.id + k).map(o => `<button class="btn opt" data-o="${esc(o)}" lang="ja">${esc(o)}</button>`).join('')}</div><p class="rxexp sm" hidden></p></div>`).join('')}<div id="rx-res" class="rxres" hidden></div></section>
    <div class="row">${nav(x)}<a class="btn" href="${back}">${T('Kütüphaneye dön', 'Back to library')}</a></div>`;
  },
  bind(id) {
    const x = find(id); if (!x) return;
    $$('.rxtb').forEach(b => b.onclick = () => { const t = $('#rxt-' + b.dataset.i); t.hidden = !t.hidden; b.setAttribute('aria-expanded', String(!t.hidden)); b.classList.toggle('on', !t.hidden); });
    const fu = $('#rx-fu'); if (fu) fu.onchange = () => $('.paper').classList.toggle('nofu', !fu.checked);
    const ta = $('#rx-tr'); if (ta) ta.onclick = () => { const show = $$('.rxtr').some(t => t.hidden); $$('.rxtr').forEach(t => t.hidden = !show); $$('.rxtb').forEach(b => b.setAttribute('aria-expanded', String(show))); ta.textContent = show ? T('Çevirileri gizle', 'Hide translations') : T('Tüm çevirileri göster', 'Show all translations'); };
    A.bindWordTips($('#view'), x.gl);
    $$('.gw').forEach(w => { if (w.querySelector('ruby')) return; w.tabIndex = 0; w.setAttribute('role', 'button'); const go = ev => { ev.preventDefault(); ev.stopPropagation(); closeTip(); openTip(w, { w: w.dataset.w, r: w.dataset.r, m: w.dataset.m }); }; w.onclick = go; w.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') go(e); }; });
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
  const span = (r, m, inner, w) => `<span class="gw" data-w="${esc(w || '')}" data-r="${esc(r)}" data-m="${esc(m)}">${inner}</span>`;
  // düz metinde (etiket ve ruby dışında) ilk geçişi işaretle
  const plainWrap = (str, r, m) => {
    if (!str) return false;
    let from = 0;
    for (;;) {
      const i = html.indexOf(str, from); if (i < 0) return false;
      const before = html.slice(0, i);
      const inRuby = (before.match(/<ruby>/g) || []).length !== (before.match(/<\/ruby>/g) || []).length;
      const inTag = /<[^>]*$/.test(before), inGw = before.lastIndexOf('class="gw"') > before.lastIndexOf('</span>');
      if (!inRuby && !inTag && !inGw) { html = before + span(r, m, str, W) + html.slice(i + str.length); return true; }
      from = i + str.length;
    }
  };
  let W = '';
  gl.forEach(([w, r, m]) => {
    W = w;
    if (/〜/.test(w) || (used && used.has(w))) return;
    const n0 = (html.match(/class="gw"/g) || []).length;
    const stem = x => x.length > 2 ? x.replace(/[るうくすつぬむぶぐい]$/, '') : x;
    (() => {
      if (plainWrap(stem(w), r, m)) return;
      const k = (w.match(/^[\u4e00-\u9fff々]+/) || [])[0];
      if (k) { const tag = `<ruby>${k}<rt>`, j = html.indexOf(tag); if (j >= 0) { const e = html.indexOf('</ruby>', j) + 7; html = html.slice(0, j) + span(r, m, html.slice(j, e), W) + html.slice(e); return; } }
      plainWrap(stem(r), r, m);
    })();
    if (used && (html.match(/class="gw"/g) || []).length > n0) used.add(w);
  });
  return html;
}
// kararlı karıştırma (her açılışta aynı sıra, sorular arasında farklı)
function shuf(a, seed) { let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0; const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) | 0; const j = Math.abs(h) % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }
function nav(x) { const l = A.readXList(x.L), i = l.findIndex(y => y.id === x.id), n = l[i + 1]; return n ? `<a class="btn pri" href="#reading-${n.id}">${T('Sonraki metin', 'Next text')}: ${esc(n.title)} →</a>` : ''; }


// ---- okuma metinlerinde sözcük baloncuğu: kanjili sözcüğe dokununca okunuş ve anlam (sınavlarda yok) ----
const isEn = () => A.S.settings.ui === 'en';
const mean = o => (isEn() ? (o.en || o.tr) : (o.tr || o.en)) || '';
const firstSense = m => String(m).split(/;\s*/).slice(0, 2).join('; ');
function dicts() {
  const out = [];
  if (A.N5 && A.N5.vocab) out.push(Object.values(A.N5.vocab));
  for (const L in (JD.lv || {})) if (JD.lv[L].vocab) out.push(JD.lv[L].vocab);
  return out;
}
let IDX = null, IDXn = -1, IDXLVL = new WeakMap();
// seviye sırası (N5 en sık/temel → N1 en nadir): çekim çakışmalarında (もって → もる/もつ) daha temel sözcüğü seç
function index() {
  const ds = dicts(), n = ds.reduce((a, d) => a + d.length, 0);
  if (IDX && IDXn === n) return IDX;
  IDX = new Map(); IDXn = n; IDXLVL = new WeakMap();
  ds.forEach((d, lvl) => d.forEach(v => { if (!v || !v.w) return; IDXLVL.set(v, lvl); for (const w of String(v.w).split(/[;；・、]/)) { const k = w.trim(); if (!k) continue; if (!IDX.has(k)) IDX.set(k, []); IDX.get(k).push(v); } }));
  return IDX;
}
const toH = s => String(s).replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
function kanjiInfo(ch) {
  const k = (A.N5 && A.N5.kanji && A.N5.kanji[ch]) || null; if (k) return k;
  for (const L in (JD.lv || {})) { const f = (JD.lv[L].kanji || []).find(x => x.k === ch); if (f) return f; }
  return null;
}
// base: kanji kısmı, rt: okunuşu, follow: ardından gelen kana, gl: metnin sözlükçesi
A.lookupWord = function (base, rt, follow, gl) {
  follow = (String(follow || '').match(/^[ぁ-ゖ]+/) || [''])[0].slice(0, 5);
  const I = index();
  for (const g of (gl || [])) { const w = g[0].replace(/〜/g, ''); if (w && (w === base || (w.startsWith(base) && (base + follow).startsWith(w.replace(/[るうくすつぬむぶぐい]$/, ''))))) return { w: g[0], r: g[1], m: g[2], src: 'gl' }; }
  // ます/ました/ません… önündeki fiil kökü (帰ります → 帰る, 帰り değil)
  const I2 = { る: 'り', う: 'い', く: 'き', す: 'し', つ: 'ち', ぬ: 'に', む: 'み', ぶ: 'び', ぐ: 'ぎ' };
  if (base === '来' && /^[きくこ]$/.test(rt)) { const v = (I.get('来る') || [])[0]; if (v) return { w: v.w, r: v.r, m: firstSense(mean(v)), v }; }
  const masu = follow.match(/^([\u3041-\u3096]?)(ま[すしせ]|たい|なが)/);
  if (masu) {
    const stem = base + masu[1];
    const verbs = [...I.keys()].filter(w => w.startsWith(base) && w.length <= base.length + 3).flatMap(w => I.get(w)).filter(v => toH(v.r || '').startsWith(rt));
    const v = verbs.find(v => { const w = v.w, last = w.slice(-1); return (I2[last] && w.slice(0, -1) + I2[last] === stem) || (last === 'る' && w.slice(0, -1) === stem); });
    if (v) return { w: v.w, r: v.r, m: firstSense(mean(v)), v };
  }
  for (let k = follow.length; k >= 0; k--) {
    const w = base + follow.slice(0, k), c = I.get(w); if (!c) continue;
    const v = c.find(x => toH(x.r || '').startsWith(rt)) || c[0];
    return { w: v.w, r: v.r, m: firstSense(mean(v)), v };
  }
  // çekimli fiil/sıfat: aynı kanjiyle başlayan ve okunuşu uyan sözlük biçimi (行こう → 行く)
  const pre = [...I.keys()].filter(w => w.startsWith(base) && w.length <= base.length + 3 && /^[ぁ-ゖ]*$/.test(w.slice(base.length)));
  const vv = pre.map(w => I.get(w)[0]).filter(v => toH(v.r || '').startsWith(rt)).sort((a, b) => a.w.length - b.w.length)[0];
  if (vv) return { w: vv.w, r: vv.r, m: firstSense(mean(vv)), v: vv };
  const ks = [...base].map(ch => [ch, kanjiInfo(ch)]).filter(x => x[1]);
  if (ks.length) return { w: base, r: rt, m: ks.map(([ch, k]) => (ks.length > 1 ? ch + ': ' : '') + firstSense(String(mean(k)).replace(/,\s*/g, '; ').toLowerCase()).replace(/;\s*/g, ', ')).join(' · '), kanji: true };
  return null;
};
function closeTip() { const t = document.getElementById('wtip'); if (t) t.remove(); document.querySelectorAll('.wsel').forEach(x => x.classList.remove('wsel')); }
function openTip(rb, hit) {
  rb.classList.add('wsel');
  const t = document.createElement('div'); t.id = 'wtip'; t.setAttribute('role', 'tooltip');
  t.innerHTML = `<div class="wt-w"><span class="jp" lang="ja">${esc(hit.w)}</span>${hit.r && hit.r !== hit.w ? ` <span class="wt-r jp" lang="ja">${esc(hit.r)}</span>` : ''}</div><div class="wt-m">${esc(hit.m)}</div>${hit.suf ? `<div class="wt-s"><span class="jp" lang="ja">+ ${esc(hit.suf[0])}</span>: ${esc(hit.suf[1])}</div>` : ''}${(() => { const add = hit.none || hit.kanji || hit.gram ? '' : (inReview(hit.w) ? `<span class="muted sm">✓ ${T('tekrar listende', 'in your reviews')}</span>` : `<button type="button" class="btn sm" id="wt-add">＋ ${T('Tekrar listesine ekle', 'Add to reviews')}</button>`);
    const dq = hit.gram ? '' : String(hit.w || '').replace(/〜/g, '').trim(), dic = dq && A.openDict ? `<button type="button" class="btn sm ghost" id="wt-dict">🔎 ${T('Sözlükte aç', 'Open in dictionary')}</button>` : '';
    return add || dic ? `<div class="wt-a">${add}${dic}</div>` : ''; })()}`;
  document.body.appendChild(t);
  const r = rb.getBoundingClientRect(), tw = t.offsetWidth, th = t.offsetHeight;
  let x = r.left + r.width / 2 - tw / 2 + window.scrollX; x = Math.max(8 + window.scrollX, Math.min(x, window.scrollX + document.documentElement.clientWidth - tw - 8));
  let y = r.top + window.scrollY - th - 10; if (r.top < th + 70) { y = r.bottom + window.scrollY + 10; t.classList.add('below'); }
  t.style.left = x + 'px'; t.style.top = y + 'px'; t.style.setProperty('--ax', (r.left + r.width / 2 + window.scrollX - x) + 'px');
  const dk = t.querySelector('#wt-dict'); if (dk) dk.onclick = e => { e.stopPropagation(); closeTip(); A.openDict(String(hit.w).replace(/〜/g, '').trim()); };
  const ad = t.querySelector('#wt-add'); if (ad) ad.onclick = e => { e.stopPropagation(); const res = A.addToReview(hit.w, hit.r, hit.m); ad.outerHTML = `<span class="muted sm">✓ ${res.already ? T('zaten listede', 'already in list') : T('eklendi', 'added')}</span>`; };
}
A.openWordTip = openTip;
// o: { sel: dokunulacak ruby seçicisi, box: kana sözcükleri aranacak kapsayıcı seçicisi, skip: dokunulmayacak bölgeler (alıştırma, sınav) }
A.bindWordTips = function (root, gl, o) {
  o = o || {};
  const sel = o.sel || '.paper ruby', skip = o.skip || null;
  (root || document).querySelectorAll(sel).forEach(rb => {
    if (rb.dataset.wt || (skip && rb.closest(skip))) return; rb.dataset.wt = '1'; rb.tabIndex = 0; rb.setAttribute('role', 'button');
    const show = ev => {
      ev.preventDefault(); ev.stopPropagation(); closeTip();
      // yan yana ruby'leri tek sözcük olarak dene ({一|いち}{日|にち} → 一日)
      const grp = [rb]; let p = rb.previousSibling, n = rb.nextSibling;
      while (p && p.nodeName === 'RUBY') { grp.unshift(p); p = p.previousSibling; }
      while (n && n.nodeName === 'RUBY') { grp.push(n); n = n.nextSibling; }
      const bt = r => r.firstChild ? r.firstChild.textContent : '', rtt = r => (r.querySelector('rt') || {}).textContent || '';
      const after = r => { let s = '', x = r.nextSibling; while (x && (x.nodeType === 3 || (x.classList && x.classList.contains('kw')))) { s += x.textContent; x = x.nextSibling; } return s; };
      const gw = rb.closest('.gw');
      let hit = null;
      if (gw) hit = { w: gw.dataset.w || bt(rb), r: gw.dataset.r, m: gw.dataset.m, src: 'gl' };
      if (!hit && grp.length > 1) hit = A.lookupWord(grp.map(bt).join(''), grp.map(rtt).join(''), after(grp[grp.length - 1]), gl);
      if (!hit) hit = A.lookupWord(bt(rb), rtt(rb), after(rb), gl);
      if (!hit) hit = { w: bt(rb), r: rtt(rb), m: T('Bu sözcük için sözlük kaydı bulunamadı.', 'No dictionary entry for this word.'), none: true };
      const suf = sufAfter(after(gw || grp[grp.length - 1]));
      if (suf && !hit.suf) hit = Object.assign({}, hit, { suf });
      openTip(rb, hit);
    };
    rb.addEventListener('click', show);
    rb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') show(e); });
  });
  kanaTips(root, o.box, skip);
};
// kanjili sözcüğün ardındaki ek (帰りました → ました): okurigana'yı atlayıp ilk ek eşleşmesi
function sufAfter(txt) {
  if (!A.gramPrefix) return null;
  const s = (String(txt || '').match(/^[ぁ-ゖ]+/) || [''])[0];
  for (let i = 0; i <= Math.min(2, s.length - 1); i++) { const k = A.gramPrefix(s.slice(i), 2); if (k) return [k, A.gramTip(k)]; }
  return null;
}
// metindeki kana sözcüklere ve eklere dokununca açıklama (を, に, ました, ありがとう…)
let KANA = null, KANAn = -1;
function kanaWords() {
  const I = index(); if (KANA && KANAn === I.size) return KANA;
  KANA = new Map(); KANAn = I.size;
  const isK = k => k.length >= 2 && /^[ぁ-ゖァ-ヺー]+$/.test(k);
  I.forEach((v, k) => { if (isK(k)) KANA.set(k, v[0]); });
  // kana ile yazılmış kanjili sözcükler (へや = 部屋): okunuştan, yazılışı kana olan kayıt önce gelir
  I.forEach(vs => vs.forEach(v => { const r = String(v.r || '').trim(); if (isK(r) && !KANA.has(r)) KANA.set(r, v); }));
  return KANA;
}
function tokens(run, afterRuby) {
  const out = [], K = kanaWords(); let i = 0, plain = '';
  const max = Math.max(8, A.GRAM_MAX || 0);
  // kanjinin hemen ardındaki kana önce okuriganadır (大きくて → き + くて, 帰ります → り + ます): ilk eke kadar sözcük arama
  if (afterRuby) {
    let j = 0; const lim = Math.min(3, run.length);
    while (j < lim && !(A.gramPrefix && A.gramPrefix(run.slice(j)))) j++;
    if (j === lim) j = Math.min(2, run.length);
    plain = run.slice(0, j); i = j;
  }
  const U = { い: 'う', き: 'く', し: 'す', ち: 'つ', に: 'ぬ', み: 'む', び: 'ぶ', ぎ: 'ぐ', り: 'る' };
  const STEM = /^(ます|ました|ません|ませんでした|ましょう|まして|たい|たく|たかった|ながら|なさい)/;
  let prevOk = afterRuby; // önceki parça tanındı mı (tek harfli ekler yalnız tanınan sözcükten sonra)
  while (i < run.length) {
    let best = null;
    for (let n = Math.min(max, run.length - i); n >= 1; n--) {
      const s = run.slice(i, i + n), rest = run.slice(i + n);
      if (A.gramTip && A.gramTip(s)) { if (n > 1 || prevOk || !rest) { best = { s, g: 1 }; break; } continue; }
      if (!prevOk && i > 0) continue; // tanınmayan harften sonra sözcük tahmin etme (とうきょう → きょう değil)
      if (STEM.test(rest)) { // fiil kökü + ek: いき+たい → いく, たべ+ます → たべる (tek heceli kök çok belirsiz: いたします → し → 知る gibi yanlış eşleşmeyi önle)
        const d1 = U[s.slice(-1)] ? s.slice(0, -1) + U[s.slice(-1)] : null, d2 = s + 'る';
        const v = (d1 && K.get(d1)) || K.get(d2); if (v && s.length >= 2) { best = { s, v }; break; }
      }
      if (/^[てでただ]/.test(rest) && n >= 1) { // te/ta biçimi: のっ+て → のる, よん+で → よむ, かい+て → かく
        const st = s.slice(0, -1), e = s.slice(-1);
        const c = e === 'っ' ? ['る', 'う', 'つ', 'く'] : e === 'ん' ? ['む', 'ぶ', 'ぬ'] : e === 'い' ? ['く', 'ぐ'] : [];
        const isVerb = x => x && (x.c === 'fi' || x.c === 'fiil'); // sözlük biçimiyle aynı okunuşlu ama fiil olmayan sözcükleri ele (もう=zarf, もつ=fiil değil)
        const cands = c.map(x => K.get(st + x)).filter(isVerb);
        if (!cands.length) { const extra = K.get(s + 'る') || (e === 'し' && K.get(st + 'す')); if (isVerb(extra)) cands.push(extra); }
        // birden fazla fiil aynı çekime düşüyorsa (もって → もる/もつ gibi) daha temel (düşük JLPT) seviyeli olanı seç
        const v = cands.length ? cands.reduce((a, b) => (IDXLVL.get(b) ?? 99) < (IDXLVL.get(a) ?? 99) ? b : a) : null;
        if (v && s.length >= 2) { best = { s, v }; break; }
      }
      if (n >= 2 && K.has(s)) { best = { s, v: K.get(s) }; break; }
    }
    if (!best) { plain += run[i]; i++; prevOk = false; continue; }
    if (plain) { out.push({ s: plain }); plain = ''; }
    out.push(best); i += best.s.length; prevOk = true;
  }
  if (plain) out.push({ s: plain });
  return out;
}
function kanaTips(root, box, skip) {
  const R = root || document, bs = box || '.paper', papers = [...R.querySelectorAll(bs)].filter(x => !(skip && x.closest(skip)) && !x.dataset.kt);
  if (R.matches && R.matches(bs) && !R.dataset.kt) papers.push(R);
  papers.forEach(pp => {
    if (box) pp.dataset.kt = '1'; // ders sayfası her değişimde yeniden taranır: aynı kutuya ikinci kez dokunma
    const walk = document.createTreeWalker(pp, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('rt, rp, .gw, .kw, .rxtr, .who, .paper-h, button, .rxact, ruby, a, input, textarea, select' + (skip ? ', ' + skip : '')) ? NodeFilter.FILTER_REJECT : (/[ぁ-ゖァ-ヺ]/.test(n.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(n => {
      const txt = n.textContent, frag = document.createDocumentFragment(), re = /[ぁ-ゖァ-ヺー]+/g;
      const prevRuby = n.previousSibling && n.previousSibling.nodeName === 'RUBY';
      let last = 0, m, any = false;
      while ((m = re.exec(txt))) {
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        tokens(m[0], prevRuby && m.index === 0).forEach(t => {
          if (!t.g && !t.v) { frag.appendChild(document.createTextNode(t.s)); return; }
          any = true;
          const sp = document.createElement('span'); sp.className = 'kw'; sp.textContent = t.s; sp.tabIndex = 0; sp.setAttribute('role', 'button');
          const hit = t.g ? { w: t.s, r: '', m: A.gramTip(t.s), gram: true } : { w: t.v.w, r: t.v.r, m: firstSense(mean(t.v)), v: t.v };
          const go = ev => { ev.preventDefault(); ev.stopPropagation(); closeTip(); openTip(sp, hit); };
          sp.addEventListener('click', go); sp.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
          frag.appendChild(sp);
        });
        last = m.index + m[0].length;
      }
      if (!any) return;
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  });
}

// ---- konu anlatım derslerinde de sözcük baloncuğu (20 Ara 2026) ----
// N5 dersleri (#lesson-1-2) ve N4–N1 dersleri (#lv-n4-lesson-…): kanjili sözcüğe ve tanınan kana sözcüğe dokununca okunuş + anlam
// + "Sözlükte aç". Alıştırma, mini sınav, çeviri ve okuma soruları hariç: cevabı ele vermesin.
const LESSON_SKIP = '.rq, .opts, .fb, .trans, .trhid, .hero, .crumbs, .toc, .kcard, .shadow, #fsteps, .saygrp, .pg-hero, .notice';
const LESSON_BOX = '.lsec p, .lsec li, .jtable td, .exlist .jp, .formbox, .text.jp, .vtable td';
const curRoute = () => { try { return decodeURIComponent(A.rt((location.hash || '').slice(1))); } catch (e) { return ''; } };
const isLesson = () => /^(ders-\d|lv-n[1-4]-ders-)/.test(curRoute());
let lt = 0;
function lessonTips() {
  if (A.sess || !isLesson() || !A.bindWordTips) return;
  const v = document.getElementById('view'); if (!v) return;
  A.bindWordTips(v, [], { sel: 'ruby', box: LESSON_BOX, skip: LESSON_SKIP });
}
(() => { const v = document.getElementById('view'); if (v && window.MutationObserver) new MutationObserver(() => { clearTimeout(lt); lt = setTimeout(lessonTips, 150); }).observe(v, { childList: true, subtree: true }); })();

// ---- metin seçince "Sözlükte ara" çipi: dersler, okuma, kelime sayfaları… (sınav ve alıştırma oturumlarında yok) ----
const NO_SEL = /^(deneme|hafta-|seviye-tespit|tespit|kana-tespit|lv-n[1-4]-sinav|sozluk|giris|hesap)/;
const JP = /[ぁ-ゖァ-ヺ一-鿿々]/;
let selT = 0;
function selChip() {
  const old = document.getElementById('selchip');
  const sel = window.getSelection && window.getSelection();
  const txt = sel && !sel.isCollapsed ? String(sel).replace(/\s+/g, '').replace(/[。、！？「」『』（）()・.,!?]+$/g, '').replace(/^[。、！？「」『』（）()・.,!?]+/g, '') : '';
  const node = sel && sel.anchorNode, el = node && (node.nodeType === 1 ? node : node.parentElement);
  const ok = txt && [...txt].length <= 20 && JP.test(txt) && el && el.closest('#view') && !el.closest('input, textarea, select, .rq, .opts, .fb, .trans, .trhid, #fsteps') && !A.sess && !NO_SEL.test(curRoute()) && A.openDict;
  if (!ok) { if (old) old.remove(); return; }
  const r = sel.getRangeAt(0).getBoundingClientRect(); if (!r.width && !r.height) { if (old) old.remove(); return; }
  const c = old || document.createElement('button');
  if (!old) {
    c.id = 'selchip'; c.type = 'button'; c.className = 'btn sm pri';
    const keepSel = e => e.preventDefault(); // seçim kaybolmasın (masaüstünde mousedown, telefonda touchstart)
    c.addEventListener('mousedown', keepSel);
    c.addEventListener('touchstart', keepSel, { passive: false });
    c.addEventListener('click', e => { e.stopPropagation(); const q = c.dataset.q; c.remove(); closeTip(); if (window.getSelection) window.getSelection().removeAllRanges(); A.openDict(q); });
    document.body.appendChild(c);
  }
  c.dataset.q = txt; c.textContent = `🔎 ${T('Sözlükte ara', 'Look up')}: ${txt.length > 8 ? txt.slice(0, 8) + '…' : txt}`;
  const cw = c.offsetWidth, ch = c.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
  // telefonda sistemin kopyala/paylaş menüsü seçimin üstünde çıkar: çip altta durur; altta yer yoksa (son satır) seçimin üstüne taşınır
  c.style.left = Math.max(8, Math.min(r.left + r.width / 2 - cw / 2, vw - cw - 8)) + window.scrollX + 'px';
  const below = r.bottom + 10, above = r.top - ch - 10;
  c.style.top = (below + ch <= vh ? below : Math.max(8, above)) + window.scrollY + 'px';
}
document.addEventListener('selectionchange', () => { clearTimeout(selT); selT = setTimeout(selChip, 250); });
window.addEventListener('hashchange', () => { const c = document.getElementById('selchip'); if (c) c.remove(); });

document.addEventListener('click', e => { const t = document.getElementById('wtip'); if (t && !t.contains(e.target)) closeTip(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTip(); });
window.addEventListener('hashchange', closeTip);

// rota
const r0 = A.route;
A.route = function () {
  if (A.sess) return;
  const h = decodeURIComponent(A.rt((location.hash || '').slice(1)));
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
