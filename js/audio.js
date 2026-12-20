/* Ronin Gakuen — ses sistemi
   1) Uygulamayla gelen VOICEVOX ses dosyaları (audio/xx/xxxxxxxx.mp3) — her cihazda çalışır, çevrimdışı önbelleğe alınabilir
   2) Dosya yoksa: cihazın Japonca sesi (speechSynthesis)
   3) O da yoksa: açık bir uyarı
   Anahtar kuralı audio/collect.py ile birebir aynıdır. */
(function () {
'use strict';
const A = window.APP, { esc } = A;
const VOICES = [2, 11, 8, 10];               // 四国めたん, 玄野武宏, 春日部つむぎ, 雨晴はう
A.AUDIO_CREDIT = 'Kana: ElevenLabs (Kaori) · VOICEVOX:四国めたん · VOICEVOX:玄野武宏 · VOICEVOX:春日部つむぎ · VOICEVOX:雨晴はう';

const RUBY = /\{([^|{}]+)\|([^|{}]+)\}/g;
const norm = s => String(s).replace(RUBY, '$2').replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
function fnv(str) {
  const b = new TextEncoder().encode(str); let h = 0x811c9dc5;
  for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
A.audioKey = (voice, text) => fnv(voice + '|' + norm(text));
A.audioUrl = h => `audio/${h.slice(0, 2)}/${h}.mp3`;
const JP = /[぀-ヿ㐀-鿿々〆ー]/;

function splitLines(text) {
  const lines = String(text).split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    // "Ad: cümle." konuşmacı etiketidir; "Tarih: 9:00〜", "レストラン: 七階" gibi bilgi satırları ve saatler değildir (etiket de okunur)
    const m = l.match(/^([^:：]{1,12})[:：]\s*(.*)$/); return m && !/[0-9０-９]/.test(m[1]) && /[。？！?!]/.test(m[2]) ? { who: m[1], t: m[2] } : { who: '', t: l };
  });
  const sp = [...new Set(lines.map(l => l.who).filter(Boolean))];
  return lines.map(l => { const i = Math.max(0, sp.indexOf(l.who)); return { ...l, voice: VOICES[i % VOICES.length], idx: i }; })
    .filter(l => JP.test(norm(l.t)));
}

/* ---------- cihaz sesi (yedek) ---------- */
let jaVoices = [];
function pickVoices() { try { jaVoices = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang)); } catch (e) { } }
try { pickVoices(); speechSynthesis.addEventListener('voiceschanged', pickVoices); } catch (e) { }
function utter(text, idx, rate) {
  return new Promise(res => {
    try {
      const u = new SpeechSynthesisUtterance(norm(text)); u.lang = 'ja-JP';
      if (jaVoices.length) u.voice = jaVoices[idx % jaVoices.length];
      u.rate = 0.9 * rate; u.pitch = idx === 1 ? 0.8 : 1; u.onend = () => res(true); u.onerror = () => res(false);
      speechSynthesis.speak(u);
    } catch (e) { res(false); }
  });
}

/* ---------- oynatıcı ---------- */
const el = new Audio(); el.preload = 'auto';
try { el.preservesPitch = true; el.mozPreservesPitch = true; el.webkitPreservesPitch = true; } catch (e) { }
let token = 0;                 // her yeni çalma öncekini iptal eder
A.audio = { kind: 'dosya', last: null, missing: 0 };
const st = () => (A.S && A.S.settings) || {};
A.rate = () => st().slow ? 0.7 : 1;

function playFile(url, rate, my) {
  return new Promise(res => {
    if (my !== token) return res('stop');
    const done = r => { el.onended = el.onerror = null; res(r); };
    el.onended = () => done('ok');
    el.onerror = () => done('err');
    el.src = url; el.playbackRate = rate;
    const p = el.play();
    if (p && p.catch) p.catch(e => done(e && e.name === 'NotAllowedError' ? 'blocked' : 'err'));
  });
}

// metni (ruby'li ya da "A: ..." diyalog satırlı olabilir) okur. opts.rate: 1 normal, 0.7 yavaş
// Yalnız kanadan oluşan okunuşlarda (ör. "〜ちゃん", "(て) しまう", "いち (にほんいち)") ek işaretleri ve parantez içi açıklamalar okunmaz.
A.speechText = text => { const n = norm(text); if (/\n/.test(String(text)) || !/^[\s\u3040-\u30ff〜ー・()（）、]+$/.test(n) || !/[()（）〜]/.test(n)) return text; return n.replace(/〜/g, '').replace(/[（(][^)）]*[)）]/g, ' ').replace(/\s+/g, ' ').trim() || text; };
A.speak = async function (text, opts = {}) {
  text = A.speechText(text);
  const my = ++token; A.stopSpeak(true);
  const rate = opts.rate || A.rate();
  const lines = splitLines(text);
  if (!lines.length) return false;
  A.audio.last = text;
  let any = false;
  for (const l of lines) {
    if (my !== token) return any;
    const r = await playFile(A.audioUrl(A.audioKey(opts.voice || l.voice, l.t)), rate, my);
    if (r === 'ok') { any = true; A.audio.kind = 'dosya'; continue; }
    if (r === 'stop') return any;
    if (r === 'blocked') { A.toast('Tarayıcı sesi engelledi — bir kez daha dokun'); return any; }
    // dosya yok ya da çalınamadı → cihaz sesi
    A.audio.missing++;
    if (jaVoices.length) { A.audio.kind = 'cihaz'; try { speechSynthesis.cancel(); } catch (e) { } if (await utter(l.t, l.idx, rate)) { any = true; continue; } }
    if (!any) A.toast(navigator.onLine === false ? 'Çevrimdışısın: bu ses henüz indirilmedi (Ayarlar → Sesleri indir)' : 'Bu metnin sesi bulunamadı');
    return any;
  }
  return any;
};
A.say = A.speak;
A.stopSpeak = function (keepToken) { if (!keepToken) token++; try { el.pause(); } catch (e) { } try { speechSynthesis.cancel(); } catch (e) { } };
A.canSpeak = () => true;
A.setTts = () => { };
A.audioLabel = () => 'Sesler: VOICEVOX ile üretilmiş doğal Japonca sentetik ses (insan kaydı değildir). Dosya bulunamazsa cihazın Japonca sesi kullanılır.';

/* ---------- düğmeler ---------- */
A.sayBtn = (text, label) => `<span class="saygrp"><button class="btn sm" data-say="${esc(text)}" aria-label="${A.T ? A.T('Dinle', 'Listen') : 'Dinle'}" title="${A.T ? A.T('Dinle', 'Listen') : 'Dinle'}">🔊${label ? ' ' + esc(label) : ''}</button><button class="btn sm ghost" data-say-slow="${esc(text)}" aria-label="${A.T ? A.T('Yavaş dinle', 'Listen slowly') : 'Yavaş dinle'}" title="${A.T ? A.T('Yavaş dinle', 'Listen slowly') : 'Yavaş dinle'}">🐢</button></span>`;
A.bindSay = root => {
  (root || document).querySelectorAll('[data-say]').forEach(b => { b.onclick = e => { e.stopPropagation(); A.speak(b.dataset.say); }; });
  (root || document).querySelectorAll('[data-say-slow]').forEach(b => { b.onclick = e => { e.stopPropagation(); A.speak(b.dataset.saySlow, { rate: 0.7 }); }; });
};
// sayfadaki tüm düğmeleri otomatik bağla (yeni eklenenler dahil)
new MutationObserver(() => { document.querySelectorAll('[data-say]:not([data-sb]),[data-say-slow]:not([data-sb])').forEach(b => { b.dataset.sb = 1; if (!b.onclick) A.bindSay(b.parentNode); }); })
  .observe(document.documentElement, { childList: true, subtree: true });

/* ---------- liste oynatıcı: dinle / yavaş / tekrar / önceki / sonraki / otomatik ---------- */
// items: [{say, html?}] ; host: HTMLElement
A.playerHtml = (id) => { const T = (a, b) => (A.T ? A.T(a, b) : a); return `<div class="player card" id="${id}" role="group" aria-label="${T('Ses oynatıcı', 'Audio player')}">
  <div class="pl-now jp" data-now>—</div>
  <div class="row pl-ctl">
    <button class="btn sm" data-pl="prev" aria-label="${T('Önceki', 'Previous')}">⏮</button>
    <button class="btn sm pri" data-pl="play" aria-label="${T('Dinle', 'Listen')}">▶ ${T('Dinle', 'Listen')}</button>
    <button class="btn sm" data-pl="slow" aria-label="${T('Yavaş dinle', 'Listen slowly')}">🐢 ${T('Yavaş', 'Slow')}</button>
    <button class="btn sm" data-pl="again" aria-label="${T('Tekrar', 'Repeat')}">🔁 ${T('Tekrar', 'Repeat')}</button>
    <button class="btn sm" data-pl="next" aria-label="${T('Sonraki', 'Next')}">⏭</button>
    <label class="sm"><input type="checkbox" data-pl="auto"> ${T('Otomatik sonraki', 'Auto-advance')}</label>
    <span class="muted sm" data-pos></span>
  </div></div>`; };
A.bindPlayer = function (host, items, onShow) {
  let i = 0, auto = false, slow = false, runId = 0;
  const now = host.querySelector('[data-now]'), pos = host.querySelector('[data-pos]');
  const show = () => { const it = items[i]; now.innerHTML = it.html || A.fmt(it.say); pos.textContent = `${i + 1} / ${items.length}`; onShow && onShow(i); };
  const play = async () => {
    const my = ++runId; show();
    const ok = await A.speak(items[i].say, { rate: slow ? 0.7 : 1 });
    if (ok && auto && my === runId && i < items.length - 1) { await new Promise(r => setTimeout(r, 900)); if (my === runId && auto) { i++; play(); } }
  };
  host.querySelectorAll('[data-pl]').forEach(b => {
    const k = b.dataset.pl;
    if (k === 'auto') return b.onchange = () => { auto = b.checked; if (auto) play(); else runId++; };
    b.onclick = () => {
      if (k === 'prev') { i = Math.max(0, i - 1); slow = false; play(); }
      if (k === 'next') { i = Math.min(items.length - 1, i + 1); slow = false; play(); }
      if (k === 'play') { slow = false; play(); }
      if (k === 'slow') { slow = true; play(); }
      if (k === 'again') play();
    };
  });
  show();
  return { go: n => { i = Math.max(0, Math.min(items.length - 1, n)); slow = false; play(); }, stop: () => { runId++; A.stopSpeak(); } };
};

/* ---------- çevrimdışı ses paketleri ---------- */
A.AUDIO_CACHE = 'rg-audio-v1';
A.audioPackStatus = async function (pack) {
  try {
    const list = await (await fetch(`audio/index-${pack}.json`)).json();
    const c = await caches.open(A.AUDIO_CACHE); const keys = new Set((await c.keys()).map(r => new URL(r.url).pathname.split('/').pop()));
    return { total: list.length, have: list.filter(h => keys.has(h + '.mp3')).length, list };
  } catch (e) { return { total: 0, have: 0, list: [] }; }
};
A.downloadAudioPack = async function (pack, onProg) {
  const s = await A.audioPackStatus(pack); const c = await caches.open(A.AUDIO_CACHE);
  const have = new Set((await c.keys()).map(r => new URL(r.url).pathname.split('/').pop()));
  const todo = s.list.filter(h => !have.has(h + '.mp3')); let n = s.have, fail = 0;
  const worker = async () => { while (todo.length) { const h = todo.pop(); try { const r = await fetch(A.audioUrl(h)); if (r.ok) { await c.put(A.audioUrl(h), r); n++; } else fail++; } catch (e) { fail++; } onProg && onProg(n, s.total); } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  return { have: n, total: s.total, fail };
};
})();
(function () {
const A = window.APP, { esc } = A;
A.renderPacks = async function (host) {
  if (!host) return;
  if (!('caches' in window)) { host.innerHTML = '<p class="muted sm">Bu tarayıcı çevrimdışı önbelleği desteklemiyor.</p>'; return; }
  let packs = [];
  try { packs = await (await fetch('audio/index.json')).json(); } catch (e) { host.innerHTML = '<p class="muted sm">Paket listesi alınamadı (çevrimdışı olabilirsin).</p>'; return; }
  host.innerHTML = packs.map(p => `<div class="row" data-pack="${esc(p.id)}"><b>${esc(p.name)}</b><span class="muted sm" data-st>…</span><span class="muted sm">${(p.mb).toFixed(1)} MB</span><button class="btn sm" data-dl>İndir</button></div>`).join('');
  for (const p of packs) {
    const row = host.querySelector(`[data-pack="${p.id}"]`), stEl = row.querySelector('[data-st]'), btn = row.querySelector('[data-dl]');
    const s = await A.audioPackStatus(p.id); stEl.textContent = `${s.have}/${s.total} ses`; if (s.total && s.have >= s.total) { btn.textContent = '✓ İndirildi'; btn.disabled = true; }
    btn.onclick = async () => { btn.disabled = true; const r = await A.downloadAudioPack(p.id, (n, t) => { stEl.textContent = `${n}/${t} ses`; }); btn.textContent = r.have >= r.total ? '✓ İndirildi' : 'Tekrar dene'; btn.disabled = r.have >= r.total; if (r.fail) A.toast(`${r.fail} dosya indirilemedi`); };
  }
};
})();
