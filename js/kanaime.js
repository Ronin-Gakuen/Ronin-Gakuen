/* Ronin Gakuen — romajiden kanaya yazma (Japonca klavye gerekmez)
   - "taberu" → たべる, "kitte" → きって, "konnichiha" → こんにちは, "n'" / "nn" → ん (yazarken hemen), "kk" → っk, "-" → ー
   - Hiragana / katakana seçici; BÜYÜK harfle yazılan kısım katakana olur (ör. "KOOHII" → コーヒー)
   - Yalnız Latin harfleri çevrilir: Japonca klavyeyle yazılan kana/kanji olduğu gibi kalır. */
(function () {
'use strict';
const A = window.APP;
const T = (a, b) => (A.T ? A.T(a, b) : a);

const BASE = {
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  sa: 'さ', si: 'し', shi: 'し', su: 'す', se: 'せ', so: 'そ', za: 'ざ', zi: 'じ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  ta: 'た', ti: 'ち', chi: 'ち', tu: 'つ', tsu: 'つ', te: 'て', to: 'と', da: 'だ', di: 'ぢ', du: 'づ', dzu: 'づ', de: 'で', do: 'ど',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', hu: 'ふ', fu: 'ふ', he: 'へ', ho: 'ほ', ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ', pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も', ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', la: 'ら', li: 'り', lu: 'る', le: 'れ', lo: 'ろ',
  wa: 'わ', wi: 'うぃ', we: 'うぇ', wo: 'を', vu: 'ゔ', va: 'ゔぁ', vi: 'ゔぃ', ve: 'ゔぇ', vo: 'ゔぉ',
  sha: 'しゃ', shu: 'しゅ', she: 'しぇ', sho: 'しょ', cha: 'ちゃ', chu: 'ちゅ', che: 'ちぇ', cho: 'ちょ', ja: 'じゃ', ju: 'じゅ', je: 'じぇ', jo: 'じょ',
  tsa: 'つぁ', tse: 'つぇ', tso: 'つぉ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', ti_: 'てぃ', thi: 'てぃ', dhi: 'でぃ', twu: 'とぅ', dwu: 'どぅ',
  xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', xtu: 'っ', xtsu: 'っ', xwa: 'ゎ',
  ltu: 'っ', ltsu: 'っ', lya: 'ゃ', lyu: 'ゅ', lyo: 'ょ',
  '-': 'ー', '.': '。', ',': '、', '?': '？', '!': '！', '[': '「', ']': '」'
};
// ky*, gy*, sy*, zy*, ty*, dy*, ny*, hy*, by*, py*, my*, ry*, jy*, cy*
const YOON = { k: 'き', g: 'ぎ', s: 'し', z: 'じ', t: 'ち', d: 'ぢ', n: 'に', h: 'ひ', b: 'び', p: 'ぴ', m: 'み', r: 'り', l: 'り', j: 'じ', c: 'ち' };
const SMALL = { a: 'ゃ', u: 'ゅ', o: 'ょ', e: 'ぇ', i: 'ぃ' };
for (const [c, k] of Object.entries(YOON)) for (const v of 'auoei') { const key = c + 'y' + v; if (!BASE[key]) BASE[key] = k + SMALL[v]; }
delete BASE.ti_;
const KEYS = Object.keys(BASE).sort((a, b) => b.length - a.length);
const MAXK = KEYS[0].length;
const isPrefix = s => KEYS.some(k => k.startsWith(s) && k !== s);
const CONS = /^[bcdfghjklmpqrstvwxyz]$/;
const toKata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));

// str: yazılan metin; final: yazma bitti (sondaki "n" de ん olur). Latin olmayan karakterler olduğu gibi kalır.
// Büyük harfle yazılan heceler katakana olur; script = 'k' ise hepsi katakana.
A.romajiToKana = function (str, final, script) {
  let out = '', i = 0;
  const s = String(str);
  while (i < s.length) {
    const ch = s[i], low = ch.toLowerCase();
    if (!/[a-z'\-.,?!\[\]]/i.test(ch)) { out += ch; i++; continue; }
    // ん'den sonra kalan kesme işareti ayraçtır, yazıya geçmez ("kenn'i" → けんい)
    if (ch === "'" && /[んン]$/.test(out)) { i++; continue; }
    const kata = script === 'k' || (ch !== low);
    const put = h => { out += kata ? toKata(h) : h; };
    // çift ünsüz → っ (nn hariç)
    if (CONS.test(low) && low !== 'n' && i + 1 < s.length && s[i + 1].toLowerCase() === low) { put('っ'); i++; continue; }
    // "tch" → っち
    if (low === 't' && s.slice(i + 1, i + 3).toLowerCase() === 'ch') { put('っ'); i++; continue; }
    // n: sonra ünlü / y / ' gelmiyorsa ん
    if (low === 'n') {
      const nx = (s[i + 1] || '').toLowerCase();
      if (nx === "'") { put('ん'); i += 2; continue; }
      if (nx === 'n') { // "nn": ardından ünlü/y gelirse ilk n → ん, ikinci n heceyi başlatır (konnichiha → こんにちは)
        const n3 = (s[i + 2] || '').toLowerCase();
        // sonda "nn": yazarken de hemen ん olur. Ardından ünlü/y gelirse attachKanaIME ikinci n'yi geri koyar (konnichiha → こんにちは).
        if (!n3) { put('ん'); i += 2; continue; }
        if (/[aiueoy]/.test(n3)) { put('ん'); i += 1; continue; }
        put('ん'); i += 2; continue;
      }
      if (nx && /[a-z]/.test(nx) && !/[aiueoy]/.test(nx)) { put('ん'); i++; continue; }
      if (!nx) { if (final) { put('ん'); i++; continue; } out += s.slice(i); break; }
    }
    let hit = null;
    for (let L = Math.min(MAXK, s.length - i); L >= 1; L--) { const seg = s.slice(i, i + L).toLowerCase(); if (BASE[seg]) { hit = seg; break; } }
    if (hit) {
      // sona kadar tamamlanmamış daha uzun bir hece olabilir (ör. "s" → "sh…"): yazarken bekle
      const rest = s.slice(i).toLowerCase();
      if (!final && i + hit.length === s.length && hit.length === rest.length && KEYS.some(k => k.length > hit.length && k.startsWith(rest)) && hit !== 'n') { out += s.slice(i); break; }
      const k = BASE[hit]; out += (hit === '-' || /^[.,?!\[\]]$/.test(hit)) ? k : (kata ? toKata(k) : k); i += hit.length; continue;
    }
    // eşleşme yok: yazarken tamamlanmamış önek olabilir
    const tail = s.slice(i).toLowerCase();
    if (!final && /^[a-z']+$/.test(tail) && isPrefix(tail)) { out += s.slice(i); break; }
    out += ch; i++;
  }
  return out;
};


// ── kanji önerileri: uygulamanın kendi kelime listesinden okunuşa göre ──
const toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
let DICT = null, DICTN = -1;
const dict = () => {
  const IT = A.ITEM || {}, ids = Object.keys(IT);
  if (DICT && DICTN === ids.length) return DICT;
  const m = new Map(), add = (r, w, g) => {
    if (!r || !w || r === w || !/[一-龯々]/.test(w)) return;
    r = toHira(String(r).replace(/[〜～・\s]/g, '')); w = String(w).replace(/[〜～]/g, '');
    if (!r || !/^[ぁ-ゖー]+$/.test(r)) return;
    const a = m.get(r) || []; if (!a.some(x => x.w === w)) a.push({ w, g: g || '' }); m.set(r, a);
  };
  for (const id of ids) { const v = IT[id]; if (v && v.kind === 'word') add(v.r, v.w, v.m); }
  const JD = window.JD; if (JD && JD.lv) for (const L in JD.lv) (JD.lv[L].vocab || []).forEach(v => add(v.r, v.w, v.m));
  DICT = m; DICTN = ids.length; return m;
};
// imleçten önceki kana dizisinin sonu için öneriler: en uzun eşleşen okunuş önce
A.kanjiCandidates = function (before, max = 8) {
  const run = (before.match(/[ぁ-ゖァ-ヶー]+$/) || [''])[0];
  if (!run) return { len: 0, list: [] };
  const D = dict(), h = toHira(run);
  for (let k = h.length; k >= 1; k--) {
    const hit = D.get(h.slice(h.length - k));
    if (hit && hit.length) return { len: k, kana: run.slice(run.length - k), list: hit.slice(0, max) };
  }
  return { len: 0, list: [] };
};

// bir giriş alanına romaji → kana dönüşümü ve hiragana/katakana seçici ekler
A.attachKanaIME = function (input, opt = {}) {
  if (!input || input._kanaIME) return;
  let mode = opt.mode || (function () { try { return localStorage.getItem('rg-ime') || 'h'; } catch (e) { return 'h'; } })(); // h | k | off
  const bar = document.createElement('div'); bar.className = 'kime'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', T('Yazı türü', 'Script'));
  bar.innerHTML = `<button type="button" data-m="h" lang="ja" title="${T('Romaji yaz, hiragana olsun', 'Type romaji, get hiragana')}">あ <small>${T('hiragana', 'hiragana')}</small></button><button type="button" data-m="k" lang="ja" title="${T('Romaji yaz, katakana olsun', 'Type romaji, get katakana')}">ア <small>${T('katakana', 'katakana')}</small></button><button type="button" data-m="off" title="${T('Çevirme; Japonca klavyeyle yazıyorum', 'Don\'t convert; I use a Japanese keyboard')}">⌨ <small>${T('kapalı', 'off')}</small></button><span class="kime-tip">${T('Örn. taberu → たべる · KO-HI- → コーヒー (büyük harf katakana yazar)', 'e.g. taberu → たべる · KO-HI- → コーヒー (capitals write katakana)')}</span>`;
  const anchor = opt.anchor || (input.form && /\brow\b/.test(input.form.className) ? input.form : input); // satır içindeki formu bozmamak için formun altına
  anchor.insertAdjacentElement(opt.before ? 'beforebegin' : 'afterend', bar);
  const sync = () => bar.querySelectorAll('[data-m]').forEach(b => { b.classList.toggle('on', b.dataset.m === mode); b.setAttribute('aria-pressed', String(b.dataset.m === mode)); });
  bar.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; try { localStorage.setItem('rg-ime', mode); } catch (e) { } sync(); input.focus(); });
  sync();
  let composing = false;
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; });
  // nnAt: yazarken "nn" → ん yapıldıysa ん'den sonraki konum. Hemen ardından ünlü ya da y yazılırsa ikinci n
  // hecenin başıydı demektir: "こん" + "i" → "こんに" (konnichiha, minna, onna). "nnn" yazan da aynı sonucu alır.
  let nnAt = -1;
  const conv = final => {
    if (mode === 'off' || composing) return;
    const v = input.value, pos = input.selectionStart == null ? v.length : input.selectionStart;
    let before = v.slice(0, pos); const after = v.slice(pos);
    if (nnAt > 0 && before.length === nnAt + 1 && /[んン]/.test(before[nnAt - 1]) && /[aiueoy]/i.test(before[nnAt])) before = before.slice(0, nnAt) + (/[A-Z]/.test(before[nnAt]) ? 'N' : 'n') + before.slice(nnAt);
    nnAt = -1;
    const nb = A.romajiToKana(before, final, mode);
    if (!final && /nn$/i.test(before) && /[んン]$/.test(nb)) nnAt = nb.length;
    if (nb !== v.slice(0, pos)) { input.value = nb + after; try { input.setSelectionRange(nb.length, nb.length); } catch (e) { } }
  };
  // kanji önerileri (yalnız kanji yazılabilen alanlarda: çeviri kutuları)
  let cand = null, sel = -1, cur = { len: 0, list: [] };
  if (opt.kanji) {
    cand = document.createElement('div'); cand.className = 'kime-c'; cand.hidden = true; cand.setAttribute('role', 'listbox'); cand.setAttribute('aria-label', T('Kanji önerileri', 'Kanji suggestions'));
    bar.insertAdjacentElement('afterend', cand);
  }
  const pick = i => {
    const c = cur.list[i]; if (!c) return;
    const v = input.value, pos = input.selectionStart == null ? v.length : input.selectionStart;
    const nb = v.slice(0, pos - cur.len) + c.w;
    input.value = nb + v.slice(pos); try { input.setSelectionRange(nb.length, nb.length); } catch (e) { }
    hide(); input.focus(); input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const hide = () => { if (cand) { cand.hidden = true; cand.innerHTML = ''; } cur = { len: 0, list: [] }; sel = -1; };
  const paint = () => cand.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === sel); b.setAttribute('aria-selected', String(i === sel)); });
  const suggest = () => {
    if (!cand) return;
    const v = input.value, pos = input.selectionStart == null ? v.length : input.selectionStart;
    cur = A.kanjiCandidates(v.slice(0, pos)); sel = -1;
    if (!cur.list.length) return hide();
    cand.hidden = false;
    cand.innerHTML = `<span class="kime-ck jp" lang="ja">${cur.kana} →</span>` + cur.list.map((c, i) => `<button type="button" role="option" data-i="${i}" lang="ja" title="${String(c.g).replace(/"/g, '&quot;')}">${c.w}</button>`).join('') + `<span class="kime-ch">${T('Space/↓ seç · Enter yaz · Esc kapat', 'Space/↓ choose · Enter insert · Esc close')}</span>`;
    cand.querySelectorAll('button').forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => pick(+b.dataset.i); });
  };
  input.addEventListener('input', () => { conv(false); suggest(); });
  input.addEventListener('blur', () => { conv(true); setTimeout(() => { if (document.activeElement !== input) hide(); }, 150); });
  input.addEventListener('keydown', e => {
    if (cand && !cand.hidden && cur.list.length) {
      if (e.key === 'ArrowDown' || (e.key === ' ' && !e.shiftKey)) { e.preventDefault(); sel = (sel + 1) % cur.list.length; paint(); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + cur.list.length) % cur.list.length; paint(); return; }
      if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); e.stopPropagation(); pick(sel); return; }
      if (e.key === 'Escape') { e.preventDefault(); hide(); return; }
    }
    if (e.key === 'Backspace' || e.key === 'Delete') nnAt = -1;
    if (e.key === 'Enter') conv(true);
  });
  input.form && input.form.addEventListener('submit', () => conv(true), true);
  input._kanaIME = { flush: () => conv(true), mode: () => mode };
  input.setAttribute('autocapitalize', 'off'); input.setAttribute('autocorrect', 'off'); input.setAttribute('spellcheck', 'false');
};
})();
