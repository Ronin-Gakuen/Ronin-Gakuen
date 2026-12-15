// Ronin Gakuen — sıralama için üretilen dosyalar. Çalıştır: node tools/gen-league-data.mjs
// 1) worker/content-ids.js : sunucunun kabul ettiği içerik kimlikleri (ders, okuma, dinleme). Uydurma kimlikle puan alınamaz.
// 2) js/economy.js         : worker/economy.js tablosunun tarayıcı kopyası (tek kaynak sunucudaki dosyadır).
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} }; ctx.window.window = ctx.window; vm.createContext(ctx.window);
const files = ['n5-lessons.js', 'n5-reading.js', 'n5-listening.js', 'readings-x.js', 'readings-x2.js',
  ...['n4', 'n3', 'n2', 'n1'].flatMap(l => [`lv-${l}-gram.js`, `lv-${l}-listen.js`])];
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, 'data', f), 'utf8'), ctx.window);
const JD = ctx.window.JD;
const ids = { les: {}, rd: {}, ls: {} };
ids.les.N5 = JD.lessons.map(l => l.id);
ids.rd.N5 = JD.reading.map(r => r.id);
ids.ls.N5 = JD.listening.map(r => r.id);
for (const L of ['N4', 'N3', 'N2', 'N1']) {
  const D = JD.lv[L];
  ids.les[L] = D.units.flatMap(u => u.lessons.map(l => l.id));
  ids.rd[L] = (D.read || []).map(r => r.id);
  ids.ls[L] = (D.listen || []).map(r => r.id);
}
ids.rd.X = Object.values(JD.readX).flat().map(r => r.id);
const out = `// ÜRETİLDİ: node tools/gen-league-data.mjs — elle değiştirme.\nexport const CONTENT = ${JSON.stringify(ids)};\n`;
fs.writeFileSync(path.join(root, 'worker/content-ids.js'), out);
const { ECON, LEVELS, TITLE_COUNT } = await import(path.join(root, 'worker/economy.js'));
fs.writeFileSync(path.join(root, 'js/economy.js'),
  `/* ÜRETİLDİ: node tools/gen-league-data.mjs — tek kaynak worker/economy.js. Elle değiştirme. */\nwindow.RG_ECON = ${JSON.stringify({ ...ECON, LEVELS, TITLE_COUNT })};\n`);
console.log('les', Object.values(ids.les).flat().length, 'rd', Object.values(ids.rd).flat().length, 'ls', Object.values(ids.ls).flat().length);
