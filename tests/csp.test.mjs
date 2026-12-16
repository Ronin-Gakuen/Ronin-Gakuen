// index.html'deki satır içi betiklerin karmaları _headers CSP'sinde olmalı; <meta> CSP geri gelmemeli (önden yükleyiciyi kapatır).
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const hdr = readFileSync(new URL('../_headers', import.meta.url), 'utf8');
test('meta CSP yok', () => assert.ok(!/http-equiv=["']Content-Security-Policy/i.test(html)));
test('satır içi betik karmaları _headers içinde (/ ve /index.html)', () => {
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    const h = "'sha256-" + createHash('sha256').update(m[1]).digest('base64') + "'";
    assert.ok(hdr.split(h).length - 1 >= 2, 'eksik karma: ' + h + ' — python3 tools/csp-hashes.py index.html');
  }
});
