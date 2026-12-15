// Duman testi: siteyi yerel sunucuda açar, ana sayfaları telefon (390 px, açık tema) ve masaüstü (1440 px, koyu tema)
// boyutunda gezer. Başarısız sayılır: JavaScript hatası, yatay taşma, paylaşılan bağlantının giriş ekranına düşmesi,
// İngilizce arayüzde karışık sekme başlığı. Çalıştır: node tests/smoke.mjs   (Playwright + Chromium gerekir)
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8790 + Math.floor(Math.random() * 100), BASE = `http://localhost:${PORT}/`;
const srv = spawn(process.execPath, [path.join(root, 'tests/dev-server.mjs'), String(PORT)], { stdio: 'ignore' });
const ROUTES = ['#lesson-1-1', '#kana', '#kanji', '#lv-n4-vocab', '#reading', '#listening', '#journey', '#mock', '#premium', '#community', '#guide', '#settings'];
// Dışarıya giden (reklam, yazı tipi, Firebase) istekler testte kesilir; bunlardan doğan ağ hataları sayılmaz
const NET = /Failed to load resource|ERR_|net::|googlesyndication|gstatic|googleapis|firebase/i;
const fails = [];
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
try {
  for (const [w, h, scheme] of [[390, 844, 'light'], [1440, 900, 'dark']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, locale: 'tr-TR' });
    await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
    const page = await ctx.newPage(), tag = `${w}px`;
    let cur = '';
    page.on('pageerror', e => fails.push(`${tag} ${cur}: JS hatası: ${String(e).slice(0, 200)}`));
    page.on('console', m => { if (m.type() === 'error' && !NET.test(m.text())) fails.push(`${tag} ${cur}: konsol: ${m.text().slice(0, 200)}`); });
    // 1) Yeni ziyaretçi, paylaşılan ders bağlantısı: giriş ekranı değil ders açılmalı
    cur = 'paylaşılan bağlantı';
    await page.goto(BASE + '#lesson-1-1'); await page.waitForTimeout(1500);
    if (await page.evaluate(() => document.body.classList.contains('authscreen'))) fails.push(`${tag}: paylaşılan ders bağlantısı giriş ekranına düştü`);
    // 2) Sayfalar
    for (const r of ROUTES) {
      cur = r;
      await page.evaluate(x => { location.hash = x; }, r); await page.waitForTimeout(700);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h: (document.querySelector('#view h1, #view h2') || {}).textContent || '', t: document.title }));
      if (m.sw > m.cw + 1) fails.push(`${tag} ${r}: yatay taşma ${m.sw - m.cw} px`);
      if (!m.h.trim()) fails.push(`${tag} ${r}: sayfa başlığı yok`);
      if (!/Ronin Gakuen/.test(m.t)) fails.push(`${tag} ${r}: sekme başlığı beklenmedik: ${m.t}`);
    }
    // 3) Arama motorları için üretilen düz HTML sayfalar (tools/gen-static.mjs)
    for (const u of ['jlpt/', 'jlpt/n4/kelime/', 'jlpt/n5/kanji/', 'en/jlpt/n3/grammar/']) {
      cur = '/' + u;
      const r = await page.goto(BASE + u); await page.waitForTimeout(200);
      if (!r || r.status() !== 200) { fails.push(`${tag} /${u}: durum ${r && r.status()}`); continue; }
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1: (document.querySelector('h1') || {}).textContent || '', rows: document.querySelectorAll('tbody tr, ol.gram li').length }));
      if (m.sw > m.cw + 1) fails.push(`${tag} /${u}: yatay taşma ${m.sw - m.cw} px`);
      if (!m.h1 || !m.rows) fails.push(`${tag} /${u}: başlık ya da liste boş`);
    }
    await ctx.close();
  }
  // 4) İngilizce arayüzde sekme başlığı karışık olmamalı
  const ctx = await browser.newContext({ locale: 'en-US' });
  await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
  const page = await ctx.newPage();
  await page.goto(BASE); await page.waitForTimeout(800);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('jpn-defter-v1') || '{}'); s.settings = Object.assign(s.settings || {}, { ui: 'en' }); localStorage.setItem('jpn-defter-v1', JSON.stringify(s)); });
  await page.reload(); await page.waitForTimeout(1200);
  const t = await page.title();
  if (/öğren|Japonca/.test(t)) fails.push(`İngilizce sekme başlığı Türkçe kelime içeriyor: ${t}`);
  await ctx.close();
} finally {
  await browser.close(); srv.kill();
}
if (fails.length) { console.error('DUMAN TESTİ BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('Duman testi geçti: 2 ekran boyutu × ' + ROUTES.length + ' sayfa, paylaşılan bağlantı, İngilizce başlık.');
