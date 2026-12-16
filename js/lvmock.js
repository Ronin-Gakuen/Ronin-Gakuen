/* Ronin Gakuen — N4–N1 JLPT biçimli deneme sınavı.
   Bölüm sırası ve soru türleri JLPT'nin "大問" düzenini izler; soru sayıları JLPT'nin yaklaşık (目安) sayılarıdır,
   havuz yetmezse eldeki kadar soru sorulur ve bu ekranda açıkça yazılır. Süreler resmî sınav süreleridir.
   Kaynaklar: seviye kelime listesi (kanji okuma/yazım soruları üretilir), seviye gramer dersleri, okuma metinleri,
   dinleme diyalogları ve data/lv-mockpool.js'teki elle yazılmış sorular. */
(function () {
const A = window.APP, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const today = () => new Date().toLocaleDateString('sv-SE');

// JLPT yapısı (yaklaşık soru sayıları; süre dakika)
const SPEC = {
  N4: { time: [25, 55, 35], parts: [['kr', 7], ['hy', 5], ['bun', 8], ['ii', 4], ['yoho', 4], ['gf', 13], ['kumi', 4], ['dok', 3], ['cho', 8], ['soku', 8]],
        score: { secs: [['lk', 120, ['goi', 'bunpo', 'dokkai']], ['ls', 60, ['chokai']]], pass: 90, min: [38, 19], max: 180 } },
  N3: { time: [30, 70, 40], parts: [['kr', 8], ['hy', 6], ['bun', 11], ['ii', 5], ['yoho', 5], ['gf', 13], ['kumi', 5], ['dok', 4], ['cho', 12], ['soku', 9]],
        score: { secs: [['lk', 60, ['goi', 'bunpo']], ['rd', 60, ['dokkai']], ['ls', 60, ['chokai']]], pass: 95, min: [19, 19, 19], max: 180 } },
  N2: { time: [105, 0, 50], parts: [['kr', 5], ['hy', 5], ['gokei', 3], ['bun', 7], ['ii', 5], ['yoho', 5], ['gf', 12], ['kumi', 5], ['dok', 5], ['cho', 10], ['soku', 11]],
        score: { secs: [['lk', 60, ['goi', 'bunpo']], ['rd', 60, ['dokkai']], ['ls', 60, ['chokai']]], pass: 90, min: [19, 19, 19], max: 180 } },
  N1: { time: [110, 0, 55], parts: [['kr', 6], ['bun', 7], ['ii', 6], ['yoho', 6], ['gf', 10], ['kumi', 5], ['dok', 5], ['cho', 10], ['soku', 11]],
        score: { secs: [['lk', 60, ['goi', 'bunpo']], ['rd', 60, ['dokkai']], ['ls', 60, ['chokai']]], pass: 100, min: [19, 19, 19], max: 180 } }
};
const PART = {
  kr: ['goi', '漢字読み', T('Altı çizili kelimenin okunuşu', 'Reading of the underlined word')],
  hy: ['goi', '表記', T('Altı çizili kelimenin yazılışı', 'Writing of the underlined word')],
  gokei: ['goi', '語形成', T('Boşluğa gelen ek', 'Prefix/suffix for the blank')],
  bun: ['goi', '文脈規定', T('Boşluğa en uygun kelime', 'Best word for the blank')],
  ii: ['goi', '言い換え類義', T('Anlamca en yakın olan', 'Closest in meaning')],
  yoho: ['goi', '用法', T('Kelimenin doğru kullanıldığı cümle', 'Sentence that uses the word correctly')],
  gf: ['bunpo', '文法形式の判断', T('Boşluğa en uygun ifade', 'Best grammar form')],
  kumi: ['bunpo', '文の組み立て', T('★ yerine gelecek parça', 'Piece for ★')],
  dok: ['dokkai', '読解', T('Metni oku ve soruları cevapla', 'Read and answer')],
  cho: ['chokai', '課題・ポイント理解', T('Dinle ve soruyu cevapla', 'Listen and answer')],
  soku: ['chokai', '即時応答', T('Duyduğun söze en uygun cevap', 'Best response to what you hear')]
};

// --- tüm seviyelerin kelime ve kanji bilgisi (yazım sorusunda yanlış şıkların gerçek kelime olmaması için) ---
function allWords() {
  const s = new Set((JD.vocab || []).map(v => v.w));
  for (const L in (JD.lv || {})) (JD.lv[L].vocab || []).forEach(v => s.add(v.w));
  return s;
}
function readingsOf() { // kelime → okunuş kümesi (birden çok okunuşlu kelimeler okuma sorusundan çıkarılır)
  const m = {};
  const add = v => (m[v.w] = m[v.w] || new Set()).add(v.r);
  (JD.vocab || []).forEach(add); for (const L in (JD.lv || {})) (JD.lv[L].vocab || []).forEach(add);
  return m;
}
function onMap() { // on okunuşu → kanjiler (yazım sorusunun yanlış şıkları: aynı okunuşlu başka kanji)
  const m = {};
  const add = k => (k.on || []).forEach(o => { const r = A.toH ? A.toH(o.replace(/[-.]/g, '')) : o; (m[r] = m[r] || new Set()).add(k.k); });
  (JD.kanji || []).forEach(add); for (const L in (JD.lv || {})) (JD.lv[L].kanji || []).forEach(add);
  return m;
}
const AMBIG = new Set(['今日', '明日', '昨日', '一日', '上手', '下手', '大人', '一人', '二人', '何', '私', '方', '人気', '目下', '上', '下', '生物', '色紙', '風車', '最中', '心中', '大家', '日本', '入る', '後', '開く', '止める', '分かる']);

const CACHE = {};
const cached = (k, f) => CACHE[k] || (CACHE[k] = f());
function genKanjiRead(L) { return cached('kr' + L, () => genKanjiRead0(L)); }
function genKanjiRead0(L) {
  const D = JD.lv[L], rd = readingsOf();
  const pool = D.vocab.filter(v => v.ex && /[一-鿿]/.test(v.w) && !/[〜・～]/.test(v.w) && rd[v.w] && rd[v.w].size === 1 && !AMBIG.has(v.w) && v.ex.includes('{' + v.w + '|' + v.r + '}'));
  const reads = [...new Set(D.vocab.filter(o => !/[〜・～]/.test(o.r)).map(o => o.r))];
  return pool.map(v => {
    // yanlış şıklar: aynı seviyedeki başka kelimelerin okunuşlarından, uzunluğu ve sesleri benzer olanlar
    const score = r => [...r].filter((c, k) => v.r[k] === c).length + [...r].filter(c => v.r.includes(c)).length * 0.3 - Math.abs(r.length - v.r.length);
    const d = shuffle(reads.filter(r => r !== v.r && Math.abs(r.length - v.r.length) <= 1)).sort((a, b) => score(b) - score(a)).slice(0, 3);
    if (d.length < 3) return null;
    return { k: 'kr:' + v.id, q: [v.ex.replace('{' + v.w + '|' + v.r + '}', '__' + v.w + '__'), v.r, [v.r, ...d], `${v.w} = ${v.r} (${v.tr}).`] };
  }).filter(Boolean);
}
function genHyoki(L) { return cached('hy' + L, () => genHyoki0(L)); }
function genHyoki0(L) {
  const D = JD.lv[L], words = allWords(), om = onMap();
  // yanlış şıklarda yalnız bu seviyenin ve alt seviyelerin kanjileri (gerçek sınavdaki gibi tanıdık kanjiler)
  const ORDER = ['N5', 'N4', 'N3', 'N2', 'N1'], upto = ORDER.slice(0, ORDER.indexOf(L) + 1);
  const lvK = new Set((JD.kanji || []).map(k => k.k)); upto.forEach(x => ((JD.lv[x] || {}).kanji || []).forEach(k => lvK.add(k.k)));
  const KI = {}; (JD.kanji || []).forEach(k => KI[k.k] = k); for (const x in JD.lv) (JD.lv[x].kanji || []).forEach(k => KI[k.k] = KI[k.k] || k);
  const kinfo = c => KI[c];
  const out = [];
  for (const v of D.vocab) {
    if (!/^[一-鿿]{2}$/.test(v.w) || !v.ex || !v.ex.includes('{' + v.w + '|' + v.r + '}')) continue;
    const cand = new Set();
    for (let i = 0; i < 2; i++) {
      const ki = kinfo(v.w[i]); if (!ki) continue;
      (ki.on || []).forEach(o => { const r = A.toH ? A.toH(o.replace(/[-.]/g, '')) : o; (om[r] || []).forEach(c => { if (c !== v.w[i]) cand.add(i === 0 ? c + v.w[1] : v.w[0] + c); }); });
    }
    // gerçek kelime olan yazımlar (ör. 機会/機械) yanlış şık olamaz
    const d = shuffle([...cand].filter(w => !words.has(w) && [...w].every(c => lvK.has(c)))).slice(0, 3);
    if (d.length < 3) continue;
    out.push({ k: 'hy:' + v.id, q: [v.ex.replace('{' + v.w + '|' + v.r + '}', '__' + v.r + '__'), v.w, [v.w, ...d], `${v.r} = ${v.w} (${v.tr}). ${T('Diğer şıklar aynı okunuşlu başka kanjilerle yazılmış, gerçek kelime değil.', 'Other options use homophone kanji and are not real words.')}`] });
  }
  return out;
}
function gramPool(L) {
  const D = JD.lv[L], out = [];
  (D.units || []).forEach(u => u.lessons.forEach(l => (l.quiz || []).forEach((q, k) => out.push({ k: `gf:${l.id}:${k}`, q }))));
  return out;
}
function readPool(L) { // metin grupları: seviye okuma metni + okuma kütüphanesi
  const D = JD.lv[L], out = [];
  (D.read || []).forEach(r => { if (r.quiz && r.quiz.length) out.push({ k: 'rd:' + r.id, passage: r.text, items: r.quiz }); });
  ((JD.readX && JD.readX[L]) || []).forEach(x => out.push({ k: 'rx:' + x.id, passage: x.s.map(s => s[0]).join('\n'), items: x.quiz }));
  return out;
}
function listenPool(L) {
  const D = JD.lv[L], out = [];
  (D.listen || []).forEach(d => (d.quiz || []).forEach((q, k) => out.push({ k: `ls:${d.id}:${k}`, q, say: d.say })));
  return out;
}
function handPool(L, key) { const P = (JD.lvMockPool && JD.lvMockPool[L]) || {}; return (P[key] || []).map((q, i) => ({ k: `${key}:${L}:${i}`, q })); }

// 16 Ara 2026: el yazması soru havuzu (data/lv-mockpool.js, ~170 KB) açılışta değil, deneme sayfası açılınca yüklenir.
let poolP = null;
function loadPool() {
  if (JD.lvMockPool) return Promise.resolve();
  return poolP || (poolP = new Promise(res => {
    const s = document.createElement('script'); s.src = 'data/lv-mockpool.js';
    s.onload = () => { if (window.RG_L10N && JD.lvMockPool) RG_L10N.apply('common', { lvMockPool: JD.lvMockPool }); res(); };
    s.onerror = () => { poolP = null; res(); };
    document.head.appendChild(s);
  }));
}
A.lvMockReady = () => Promise.all([loadPool()].concat(['N4', 'N3', 'N2', 'N1'].map(x => A.loadLevel ? A.loadLevel(x).catch(() => { }) : null)));
A.lvMockPoolInfo = L => {
  const S = SPEC[L], info = {};
  const size = { kr: () => genKanjiRead(L).length, hy: () => genHyoki(L).length, gf: () => gramPool(L).length, dok: () => readPool(L).length, cho: () => listenPool(L).length };
  for (const [p, n] of S.parts) info[p] = { want: n, have: size[p] ? size[p]() : handPool(L, p).length };
  return info;
};

A.lvMock = function (L) {
  const S = SPEC[L], seen = new Set(A.S.examSeen || []), used = [], qs = [];
  const taken = new Set(); // aynı soru bir denemede iki kez gelmesin (havuzlar çakışabilir)
  const pick = (arr, n) => {
    const f = shuffle(arr.filter(x => !seen.has(x.k))), o = shuffle(arr.filter(x => seen.has(x.k))), out = [];
    for (const x of f.concat(o)) { if (out.length >= n) break; if (x.k != null && taken.has(x.k)) continue; if (x.k != null) taken.add(x.k); out.push(x); }
    return out;
  };
  for (const [p, n] of S.parts) {
    const [area, jp, tr] = PART[p], sec = `${jp} · ${tr}`;
    if (p === 'dok') {
      pick(readPool(L), n).forEach(g => { used.push(g.k); g.items.forEach(q => qs.push(A.qRaw(q, area, { sec, passage: g.passage, optJp: /[ぁ-んァ-ヶ一-鿿]/.test(q[1]), prompt: tr }))); });
      continue;
    }
    if (p === 'cho') {
      pick(listenPool(L), n).forEach(x => { used.push(x.k); qs.push(A.qRaw(x.q, area, { sec, say: x.say, listen: true, glyph: '🔊', cls: '', prompt: tr, optJp: /[ぁ-んァ-ヶ一-鿿]/.test(x.q[1]), after: `<details><summary>${T('Metni göster', 'Show transcript')}</summary><div class="jp">${A.fmt(x.say).replace(/\n/g, '<br>')}</div></details>` })); });
      continue;
    }
    if (p === 'soku') {
      pick(handPool(L, 'soku'), n).forEach(x => { used.push(x.k); qs.push(A.qRaw(x.q, area, { sec, say: x.q[0], listen: true, glyph: '🔊', cls: '', prompt: tr, optJp: true, after: `<details><summary>${T('Duyulan cümle', 'What was said')}</summary><div class="jp">${A.fmt(x.q[0])}</div></details>` })); });
      continue;
    }
    const src = p === 'kr' ? genKanjiRead(L) : p === 'hy' ? genHyoki(L) : p === 'gf' ? gramPool(L) : handPool(L, p);
    pick(src, n).forEach(x => {
      used.push(x.k);
      const extra = { sec, prompt: tr, optJp: true };
      if (p === 'yoho') Object.assign(extra, { glyph: A.fmt(x.q[0]), cls: 'mid' });
      qs.push(A.qRaw(x.q, area, extra));
    });
  }
  A.S.examSeen = (A.S.examSeen || []).concat(used).slice(-600);
  return qs;
};

// tahmini JLPT puanı (resmî değil): bölümlerdeki doğru oranı resmî puan aralığına ölçeklenir
A.lvMockScore = (L, r) => {
  const S = SPEC[L].score, a = r.areas || {};
  const secs = S.secs.map(([id, max, areas], i) => {
    const n = areas.reduce((x, k) => x + (a[k] ? a[k].n : 0), 0), ok = areas.reduce((x, k) => x + (a[k] ? a[k].ok : 0), 0);
    return { id, max, pts: n ? Math.round(ok / n * max) : 0, min: S.min[i], n };
  });
  const total = secs.reduce((x, s) => x + s.pts, 0);
  return { secs, total, max: S.max, pass: S.pass, passed: total >= S.pass && secs.every(s => s.pts >= s.min) };
};
const SECNAME = { lk: T('Dil bilgisi (kelime, gramer)', 'Language knowledge'), rd: T('Okuma', 'Reading'), ls: T('Dinleme', 'Listening') };

// Seviye sınav sayfasına JLPT biçimli deneme kartı
const LV = A.lvViews;
if (LV && LV.sinav) {
  const h0 = LV.sinav, b0 = LV.sinavBind;
  LV.sinav = L => {
    if (!SPEC[L]) return h0(L);
    const base = h0(L);
    const i = base.indexOf('<div class="card fill">');
    const card = `<div class="card" id="jm-card"><h3>${L} · ${T('JLPT biçiminde deneme sınavı', 'JLPT-format practice exam')}</h3><p class="muted sm" id="jm-wait">${T('Soru havuzu hazırlanıyor…', 'Preparing the question pool…')}</p></div>`;
    const quick = `<h3>${T('Hızlı karışık sınav', 'Quick mixed exam')}</h3><p class="muted sm">${T('İstediğin uzunlukta, bölüm yapısı olmadan karışık sorular.', 'Mixed questions of any length, without JLPT structure.')}</p>`;
    return i >= 0 ? base.slice(0, i) + card + quick + base.slice(i) : base + card;
  };
  function cardHtml(L) {
    const S = SPEC[L], info = A.lvMockPoolInfo(L);
    const total = S.parts.reduce((x, [p]) => x + Math.min(info[p].want, info[p].have) * (p === 'dok' ? 2 : 1), 0);
    const mins = S.time.reduce((a, b) => a + b, 0);
    const short = S.parts.filter(([p]) => info[p].have < info[p].want);
    const past = ((A.S.lv[L] || {}).jmock || []).slice(-6).reverse();
    return `<h3>${L} · ${T('JLPT biçiminde deneme sınavı', 'JLPT-format practice exam')}</h3>
      <p>${T('Bölümler JLPT sırasıyla gelir: kelime (文字・語彙), gramer (文法), okuma (読解) ve dinleme (聴解). Her denemede sorular havuzdan rastgele seçilir; son denemelerde çıkanlar mümkün olduğunca tekrar edilmez.', 'Sections in JLPT order; questions are drawn at random and recent ones are avoided.')}</p>
      <table class="atable sm"><thead><tr><th>${T('Bölüm', 'Part')}</th><th class="num">${T('Soru', 'Qs')}</th><th class="num">${T('JLPT (yaklaşık)', 'JLPT (approx.)')}</th><th class="num">${T('Havuz', 'Pool')}</th></tr></thead><tbody>
      ${S.parts.map(([p, n]) => `<tr class="${info[p].have < n ? 'weak' : ''}"><td>${PART[p][1]} · ${PART[p][2]}</td><td class="num">${Math.min(n, info[p].have)}${p === 'dok' ? ' ' + T('metin', 'texts') : ''}</td><td class="num">${n}</td><td class="num">${info[p].have}</td></tr>`).join('')}
      </tbody></table>
      <p class="muted sm">${T(`Bu deneme yaklaşık ${total} soru. Süre resmî sınav süresi kadardır: ${mins} dakika.`, `About ${total} questions; ${mins} minutes (official time).`)} ${short.length ? T('Havuzu resmî sayıdan küçük olan bölümler kırmızıyla işaretli; bu bölümlerde daha az soru sorulur ve sorular denemeler arasında daha çabuk tekrar eder.', 'Parts in red have smaller pools than the real exam.') : ''}
      ${T("Soru sayıları JLPT'nin yaklaşık (目安) sayılarıdır; gerçek sınavda biraz değişebilir. Puan tahminidir, resmî JLPT puanı değildir.", 'Counts are JLPT approximations; the score is an estimate, not official.')}</p>
      <label class="chk"><input type="checkbox" id="jm-time" checked> ${T(`Süreli (${mins} dk)`, `Timed (${mins} min)`)}</label>
      <div class="row"><button class="btn pri" id="jm-go">${T('JLPT biçiminde denemeyi başlat', 'Start JLPT-format exam')}</button></div>
      ${past.length ? `<h4>${T('Geçmiş denemeler', 'Past attempts')}</h4><table class="atable sm"><thead><tr><th>${T('Tarih', 'Date')}</th><th class="num">${T('Tahmini puan', 'Est. score')}</th><th>${T('Sonuç', 'Result')}</th></tr></thead><tbody>${past.map(m => `<tr><td>${esc(m.d)}</td><td class="num">${m.total}/${m.max}</td><td>${m.passed ? T('geçme düzeyinde', 'pass level') : T('geçme düzeyinin altında', 'below pass')}</td></tr>`).join('')}</tbody></table>` : ''}`;
  }
  LV.sinavBind = L => {
    b0 && b0(L);
    if (!SPEC[L] || !$('#jm-card')) return;
    A.lvMockReady().then(() => { const c = $('#jm-card'); if (!c) return; c.innerHTML = cardHtml(L); bindGo(L); });
  };
  function bindGo(L) {
    const go = $('#jm-go'); if (!go) return;
    go.onclick = () => {
      const S = SPEC[L], qs = A.lvMock(L), timed = $('#jm-time').checked, mins = S.time.reduce((a, b) => a + b, 0);
      A.startSession(qs, {
        title: `${L} JLPT ${T('denemesi', 'practice')}`, mode: 'exam', defer: true, srs: false, limit: timed ? mins * 60 : 0, back: `#lv-${L.toLowerCase()}-exam`, doneLabel: T('Sınav sayfasına dön', 'Back'),
        onDone: r => {
          const sc = A.lvMockScore(L, r), lv = A.S.lv[L] || (A.S.lv[L] = {});
          const prevM = (lv.jmock || []).slice(-1)[0];
          const rep = A.examReport ? A.examReport(r, { L, prev: prevM ? prevM.total : null, total: sc.total }) : '';
          lv.jmock = (lv.jmock || []).concat([{ d: today(), total: sc.total, max: sc.max, passed: sc.passed, secs: sc.secs.map(s => [s.id, s.pts]) }]).slice(-30); A.save();
          const rows = sc.secs.map(s => `<tr class="${s.pts < s.min ? 'weak' : ''}"><td>${SECNAME[s.id]}</td><td class="num">${s.pts} / ${s.max}</td><td class="num">${s.min}</td></tr>`).join('');
          return { pass: sc.passed, html: `<div class="card"><h3>${T('Tahmini JLPT puanı', 'Estimated JLPT score')}: ${sc.total} / ${sc.max}</h3>
            <table class="atable"><thead><tr><th>${T('Bölüm', 'Section')}</th><th class="num">${T('Puan', 'Score')}</th><th class="num">${T('Baraj', 'Minimum')}</th></tr></thead><tbody>${rows}</tbody></table>
            <p>${sc.passed ? T(`Geçme düzeyindesin (geçme puanı ${sc.pass}, her bölümde baraj ${sc.secs[0].min}).`, 'At pass level.') : T(`Geçme düzeyinin altında (geçme puanı ${sc.pass}; her bölümün barajı da geçilmeli).`, 'Below pass level.')}</p>
            <p class="muted sm">${T('Bu tahmin, bölümlerdeki doğru oranının resmî puan aralığına basitçe ölçeklenmesidir. Gerçek JLPT, soruların zorluğuna göre ölçeklenmiş puan kullanır; bu puan resmî değildir.', 'Simple scaling of your accuracy; not an official score.')}</p></div>${rep}` };
        }
      });
    };
  }
}
})();
