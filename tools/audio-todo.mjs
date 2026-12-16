// Eksik ses listesi: uygulamanın çaldığı metinleri toplar, js/audio.js ile aynı anahtarı (fnv1a(voice|norm(text)))
// hesaplar, audio/ altında dosyası olmayanları audio/todo.json'a yazar. Üretim: python tools/gen-audio.py
// Kullanım: node tools/audio-todo.mjs [--no-dict]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const VOICES = [2, 11, 8, 10];
const RUBY = /\{([^|{}]+)\|([^|{}]+)\}/g;
const norm = s => String(s).replace(RUBY, '$2').replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
const fnv = str => { const b = Buffer.from(str, 'utf8'); let h = 0x811c9dc5; for (const c of b) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); };
const JP = /[぀-ヿ㐀-鿿々〆ー]/;
const speechText = text => { const n = norm(text); if (/\n/.test(String(text)) || !/^[\s぀-ヿ〜ー・()（）、]+$/.test(n) || !/[()（）〜]/.test(n)) return text; return n.replace(/〜/g, '').replace(/[（(][^)）]*[)）]/g, ' ').replace(/\s+/g, ' ').trim() || text; };
function splitLines(text) {
  const lines = String(text).split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^([^:：]{1,12})[:：]\s*(.*)$/); return m && !/[0-9０-９]/.test(m[1]) && /[。？！?!]/.test(m[2]) ? { who: m[1], t: m[2] } : { who: '', t: l }; });
  const sp = [...new Set(lines.map(l => l.who).filter(Boolean))];
  return lines.map(l => ({ ...l, voice: VOICES[Math.max(0, sp.indexOf(l.who)) % 4] })).filter(l => JP.test(norm(l.t)));
}
const todo = new Map();
const add = (text, pack, voice) => { if (!text) return; for (const l of splitLines(speechText(text))) { const v = voice || l.voice, t = norm(l.t), k = fnv(v + '|' + t); if (!todo.has(k) && !fs.existsSync(path.join(ROOT, 'audio', k.slice(0, 2), k + '.mp3'))) todo.set(k, [k, v, t, pack]); } };
// lv verisi
const ctx = { window: {} }; ctx.window.JD = {}; ctx.JD = ctx.window.JD; vm.createContext(ctx);
for (const f of fs.readdirSync(path.join(ROOT, 'data')).filter(f => /^lv-(n\d-(gram|listen)|mockpool)\.js$/.test(f))) vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'), ctx);
const JD = ctx.window.JD;
for (const L of ['N4', 'N3', 'N2', 'N1']) {
  const D = JD.lv[L] || {};
  for (const d of D.listen || []) {
    const sp = []; (d.lines || []).forEach(l => { if (!sp.includes(l.who)) sp.push(l.who); });
    (d.lines || []).forEach(l => add(l.jp, 'lv', VOICES[sp.indexOf(l.who) % 4]));
    add(d.say, 'lv'); (d.vocab || []).forEach(([w]) => add(w, 'lv'));
  }
  for (const r of D.read || []) add(r.text, 'lv');
  for (const u of D.units || []) for (const les of u.lessons || []) (les.ex || []).forEach(e => add(e.jp, 'lv'));
  for (const it of ((JD.lvMockPool || {})[L] || {}).soku || []) add(it[0], 'lv');
}
// genel sözlük: kelime okunuşu (kartlar r[2]'yi çalar) + örnek cümleler
if (!process.argv.includes('--no-dict')) {
  for (const k of [0, 1, 2]) for (const r of JSON.parse(fs.readFileSync(path.join(ROOT, 'data/dict', `jm-${k}.json`), 'utf8'))) add(r[2], 'sozluk');
  for (const x of Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/dict/ex.json'), 'utf8')))) add(x[0], 'sozluk');
}
const out = [...todo.values()];
fs.writeFileSync(path.join(ROOT, 'audio/todo.json'), JSON.stringify(out));
const c = {}; out.forEach(x => c[x[3]] = (c[x[3]] || 0) + 1);
console.log('eksik ses:', out.length, c);
