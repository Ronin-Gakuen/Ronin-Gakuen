// İçerik denetimi düzeltmeleri (tools/metin-duzeltme.mjs) veri dosyalarında uygulanmış kalmalı.
// Bir birleştirme eski metni geri getirirse bu test düşer; çözüm: node tools/metin-duzeltme.mjs && node tools/gen-static.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('içerik denetimi düzeltmeleri uygulanmış', () => {
  let out = '';
  try { out = execFileSync(process.execPath, [path.join(root, 'tools/metin-duzeltme.mjs'), '--kontrol'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { assert.fail('bekleyen düzeltme var: ' + (e.stdout || '') + (e.stderr || '')); }
  assert.match(out, /bekleyen: 0, uygulanmış: \d+, bulunamayan: 0/);
});
