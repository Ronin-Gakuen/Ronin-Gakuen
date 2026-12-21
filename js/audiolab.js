/* Ronin Gakuen — Ses laboratuvarı (#audio-lab): 100 N5 örneğini ses motorlarıyla karşılaştırma ve insan dinleme puanlaması.
   Otomatik test telaffuzu garanti etmez; buradaki puanlar dinleyen kişinin kararıdır ve yalnız bu cihazda saklanır (dışa aktarılabilir). */
(function () {
'use strict';
const A = window.APP, V = A.V || window.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ENG = [['A', 2, 'VOICEVOX · 四国めたん', T('uygulamada şu an kullanılan', 'currently used in the app')], ['B', 8, 'VOICEVOX · 春日部つむぎ', ''], ['C', 13, 'VOICEVOX · 青山龍星', ''], ['D', 0, T('Cihazın Japonca sesi', 'Device Japanese voice'), T('tarayıcıya göre değişir', 'varies by browser')]];
const CAT = { long: T('uzun ünlü', 'long vowel'), tsu: T('çift ünsüz (っ)', 'double consonant (っ)'), n: 'ん', yoon: T('birleşik hece (ゃゅょ)', 'contracted (ゃゅょ)'), kanji: T('kanji okunuşu', 'kanji reading'), kata: T('katakana', 'katakana') };
let DATA = null;
// İngilizce arayüzde anlamı N5 kelime kaydının (İngilizceye çevrilmiş) anlamından al; bulunamazsa olduğu gibi kalır
let EN_M = null;
const mean = d => { if (!A.isEn || !A.isEn()) return d.m; if (!EN_M) { EN_M = {}; for (const x of Object.values(A.ITEM || {})) if (x && x.kind === 'word' && x.w && !EN_M[x.w]) EN_M[x.w] = x.en || x.tr; } return EN_M[d.w] || d.m; };
const KEY = 'rg-audiolab';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
function play(eng, r) {
  if (eng[1]) { const a = new Audio(A.audioUrl(A.audioKey(eng[1], r))); a.play().catch(() => A.toast(T('Ses dosyası bulunamadı', 'Audio file not found'))); return; }
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(r); u.lang = 'ja-JP'; const v = speechSynthesis.getVoices().find(x => /^ja/i.test(x.lang)); if (v) u.voice = v; else A.toast(T('Bu cihazda Japonca ses yok', 'No Japanese voice on this device')); speechSynthesis.speak(u); } catch (e) { }
}
V.seslab = {
  html() {
    if (!DATA) return `<p class="muted">${T('Yükleniyor…', 'Loading…')}</p>`;
    const R = load(), done = DATA.filter(d => ENG.every(e => R[d.w + '|' + e[0]])).length;
    const tally = ENG.map(e => { const v = DATA.map(d => R[d.w + '|' + e[0]]).filter(Boolean); return [e, v.filter(x => x === 'ok').length, v.filter(x => x === 'bad').length, v.length]; });
    return `<h2>🔊 ${T('Ses laboratuvarı', 'Audio lab')}</h2>
    <div class="card"><p>${T('100 N5 kelimesi; uzun ünlü, っ, ん, birleşik hece, kanji okunuşu ve katakana örnekleri. Her motoru dinle ve telaffuz doğru mu işaretle. Puanların yalnız bu cihazda saklanır; bitince JSON olarak indir.', '100 N5 words covering long vowels, っ, ん, contracted sounds, kanji readings and katakana. Listen to each engine and mark whether the pronunciation is correct. Ratings stay on this device; export them as JSON when done.')}</p>
     <p class="sm muted">${T('Not: otomatik denetim süre, sessizlik ve okunuş eşleşmesini ölçer; telaffuzun doğal olup olmadığını ancak insan kulağı söyler. Ücretli bulut ses servisleri API anahtarı ve ücretli hesap gerektirdiği için bu sayfada yok.', 'Note: automated checks measure duration, silence and reading match; only a human ear can judge natural pronunciation. Paid cloud voice services need an API key and a paid account, so they are not on this page.')}</p>
     <p><b>${done}/100</b> ${T('kelime tamamen puanlandı', 'words fully rated')}</p>
     <table class="atable sm"><thead><tr><th>${T('Motor', 'Engine')}</th><th class="num">✓</th><th class="num">✗</th><th class="num">${T('puanlanan', 'rated')}</th></tr></thead><tbody>${tally.map(([e, ok, bad, n]) => `<tr><td><b>${e[0]}</b> ${esc(e[2])} <span class="muted">${esc(e[3])}</span></td><td class="num">${ok}</td><td class="num">${bad}</td><td class="num">${n}</td></tr>`).join('')}</tbody></table>
     <div class="row"><button class="btn sm" id="sl-exp">⬇ ${T('Puanları indir (JSON)', 'Download ratings (JSON)')}</button></div></div>
    <div class="sl-list">${DATA.map((d, i) => `<div class="card sl-row"><div class="sl-w"><span class="jp" lang="ja">${esc(d.w)}</span><small class="jp" lang="ja">${esc(d.r)}</small><small class="muted">${i + 1} · ${esc(CAT[d.cat] || d.cat)} · ${esc(mean(d))}</small></div>
      <div class="sl-eng">${ENG.map(e => { const k = d.w + '|' + e[0], v = R[k] || ''; return `<span class="sl-e"><button class="btn sm" data-pl="${i}|${e[0]}" title="${esc(e[2])}">▶ ${e[0]}</button><button class="btn sm ${v === 'ok' ? 'pri' : 'ghost'}" data-rt="${esc(k)}|ok" aria-label="${T('doğru', 'correct')}">✓</button><button class="btn sm ${v === 'bad' ? 'pri' : 'ghost'}" data-rt="${esc(k)}|bad" aria-label="${T('yanlış', 'wrong')}">✗</button></span>`; }).join('')}</div></div>`).join('')}</div>`;
  },
  bind() {
    $$('[data-pl]').forEach(b => b.onclick = () => { const [i, e] = b.dataset.pl.split('|'); play(ENG.find(x => x[0] === e), DATA[+i].r); });
    $$('[data-rt]').forEach(b => b.onclick = () => { const p = b.dataset.rt.split('|'), v = p.pop(), k = p.join('|'), R = load(); R[k] = R[k] === v ? '' : v; save(R); const y = window.scrollY; A.route(); window.scrollTo(0, y); });
    const x = $('#sl-exp'); if (x) x.onclick = () => { const blob = new Blob([JSON.stringify({ date: new Date().toISOString(), engines: ENG.map(e => [e[0], e[2]]), ratings: load() }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ses-lab-puanlari.json'; a.click(); };
  }
};
const r0 = A.route;
A.route = function () {
  if (A.rt((location.hash || '').slice(1)) !== 'ses-lab') return r0.apply(this, arguments);
  const draw = () => { $('#view').innerHTML = V.seslab.html(); V.seslab.bind(); };
  if (DATA) draw(); else { $('#view').innerHTML = V.seslab.html(); fetch('data/audiolab.json').then(r => r.json()).then(d => { DATA = d; draw(); }).catch(() => { $('#view').innerHTML = '<p>—</p>'; }); }
};
})();
