// js/economy.js (tarayıcı) worker/economy.js (sunucu) ile aynı olmalı ve içerik kimlikleri güncel olmalı.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { ECON, LEVELS, TITLE_COUNT } from '../worker/economy.js';
test('tarayıcı tablosu sunucu tablosuyla aynı', () => {
  const w = {}; vm.runInNewContext(fs.readFileSync(new URL('../js/economy.js', import.meta.url), 'utf8'), { window: w });
  assert.deepEqual(JSON.parse(JSON.stringify(w.RG_ECON)), JSON.parse(JSON.stringify({ ...ECON, LEVELS, TITLE_COUNT })));
});
test('içerik kimlikleri veriyle güncel (node tools/gen-league-data.mjs)', async () => {
  const before = fs.readFileSync(new URL('../worker/content-ids.js', import.meta.url), 'utf8');
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, [new URL('../tools/gen-league-data.mjs', import.meta.url).pathname]);
  assert.equal(fs.readFileSync(new URL('../worker/content-ids.js', import.meta.url), 'utf8'), before);
});
