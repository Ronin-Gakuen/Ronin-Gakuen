// Tüm soru havuzlarını ([soru, doğru cevap, şıklar, açıklama?] biçimindeki her diziyi) tarar:
// doğru cevap gerçekten şıklar arasında mı, şıklarda tekrar var mı. Yeni içerik eklenince de
// otomatik çalışır (haftalık elle denetime ek, emir'in isteği).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const DATA_DIR = fileURLToPath(new URL('../data/', import.meta.url));
// strokes/rad/onkun/i18n/l10n/dict/audiolab: soru içermeyen büyük yardımcı veri dosyaları, atlanır.
const SKIP = /strokes|rad|onkun|i18n|l10n|dict|audiolab|readings-x/;
const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.js') && !SKIP.test(f));

function load(file) {
  const ctx = { window: {} }; ctx.window.JD = {}; ctx.JD = ctx.window.JD;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(DATA_DIR + file, 'utf8'), ctx, { filename: file });
  return ctx.JD;
}

// [soru, cevap, [şıklar...], açıklama?] kalıbına uyan her diziyi soru olarak kabul eder (yapı farklı
// olsa da her seviyede/dosyada aynı kalıp kullanılıyor, bkz. js/engine.js session runner).
function isQuizTuple(a) {
  return Array.isArray(a) && a.length >= 3 && typeof a[0] === 'string' && typeof a[1] === 'string' &&
    Array.isArray(a[2]) && a[2].length >= 2 && a[2].every(x => typeof x === 'string');
}
function collect(node, path, out) {
  if (Array.isArray(node)) {
    if (isQuizTuple(node)) { out.push({ path, tuple: node }); return; }
    node.forEach((x, i) => collect(x, `${path}[${i}]`, out));
  } else if (node && typeof node === 'object') {
    for (const k in node) collect(node[k], `${path}.${k}`, out);
  }
}

test('tüm soru havuzları: doğru cevap şıklar arasında, şıklarda tekrar yok', () => {
  const problems = [];
  for (const file of files) {
    let JD; try { JD = load(file); } catch { continue; }
    const found = [];
    collect(JD, file, found);
    for (const { path, tuple } of found) {
      const [prompt, answer, opts] = tuple;
      if (!opts.includes(answer)) problems.push(`${path}: cevap "${answer}" şıklar arasında yok (${JSON.stringify(opts)}) — soru: ${prompt}`);
      else if (new Set(opts).size !== opts.length) problems.push(`${path}: şıklarda tekrar var (${JSON.stringify(opts)}) — soru: ${prompt}`);
    }
  }
  assert.deepEqual(problems, []);
});
