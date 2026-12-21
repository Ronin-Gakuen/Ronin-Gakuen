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
const ROUTES = ['#lesson-1-1', '#kana', '#kanji', '#lv-n4-vocab', '#reading', '#listening', '#journey', '#mock', '#premium', '#weak-spots', '#decks', '#community', '#guide', '#settings'];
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
    // 1b) Giriş ekranı: "hesap açmadan başla" ilk ekranda görünmeli (js/authfirst.js)
    cur = 'giriş ekranı';
    { const c2 = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, locale: 'tr-TR' });
      await c2.route(u => !u.href.startsWith(BASE), r => r.abort());
      const p2 = await c2.newPage(); await p2.goto(BASE); await p2.waitForTimeout(1200);
      const box = await p2.evaluate(() => { const b = document.querySelector('#rg-start'); if (!b) return null; const r = b.getBoundingClientRect(); return { bottom: r.bottom, vh: innerHeight }; });
      if (!box) fails.push(`${tag}: giriş ekranında "Hemen başla" düğmesi yok`);
      else if (box.bottom > box.vh) fails.push(`${tag}: "Hemen başla" düğmesi ilk ekranda görünmüyor`);
      await c2.close(); }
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
    for (const u of ['jlpt/', 'jlpt/n4/kelime/', 'jlpt/n5/kanji/', 'en/jlpt/n3/grammar/', 'hiragana/', 'en/katakana/', 'jlpt/n4/dilbilgisi/n4g01/', 'en/jlpt/n5/grammar/1-3/']) {
      cur = '/' + u;
      const r = await page.goto(BASE + u); await page.waitForTimeout(200);
      if (!r || r.status() !== 200) { fails.push(`${tag} /${u}: durum ${r && r.status()}`); continue; }
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1: (document.querySelector('h1') || {}).textContent || '', rows: document.querySelectorAll('tbody tr, ol.gram li, ul.exs li').length }));
      if (m.sw > m.cw + 1) fails.push(`${tag} /${u}: yatay taşma ${m.sw - m.cw} px`);
      if (!m.h1 || !m.rows) fails.push(`${tag} /${u}: başlık ya da liste boş`);
    }
    // 3b) Regresyonlar (16 Ara uçtan uca test turu)
    cur = 'regresyon';
    await page.goto(BASE + '#lessons'); await page.waitForTimeout(800);
    // Sonuç yokken #placement-result boş "Tebrikler" açmamalı, seviye testine dönmeli
    await page.evaluate(() => { location.hash = '#placement-result'; }); await page.waitForTimeout(1200);
    { const m = await page.evaluate(() => ({ h: location.hash, pop: !!document.querySelector('.ach-pop') }));
      if (m.pop) fails.push(`${tag}: #placement-result sonuç yokken tebrik penceresi açtı`);
      if (!/placement|seviye-tespit/.test(m.h) || /result|sonuc/.test(m.h)) fails.push(`${tag}: #placement-result sonuç yokken seviye testine dönmedi (${m.h})`); }
    // Türkçe arayüzde çeviri yönü etiketi değişmemeli
    await page.evaluate(() => { location.hash = '#reading-r1'; }); await page.waitForTimeout(1000);
    { const pills = await page.evaluate(() => [...document.querySelectorAll('#view .card.trans .pill')].map(x => x.textContent));
      if (!pills.length || pills.some(x => !/^(Japonca → Türkçe|Türkçe → Japonca)$/.test(x))) fails.push(`${tag}: Türkçe #reading-r1 yön etiketi: ${pills.join(', ')}`); }
    // Her alıştırma ve soruda sağ altta "hata bildir" simgesi; form hangi öğe olduğunu gösterir, açıkken tuşlar soruyu cevaplamaz
    { const m = await page.evaluate(() => { const n = document.querySelectorAll('#view .card.trans > .rgfb-i, #view .rq > .rgfb-i').length; const b = document.querySelector('#view .card.trans > .rgfb-i'); b && b.click(); const src = (document.querySelector('#modal .fb-src') || {}).textContent || ''; const md = document.getElementById('modal'); if (md) { md.hidden = true; md.innerHTML = ''; } return { n, src }; });
      if (!m.n) fails.push(`${tag}: #reading-r1 alıştırmalarda hata bildir simgesi yok`);
      if (!/Nerede: Çeviri alıştırması/.test(m.src)) fails.push(`${tag}: simgeden açılan form öğeyi göstermiyor (${m.src.slice(0, 80)})`); }
    await page.evaluate(() => { location.hash = '#lv-n4-exam'; }); await page.waitForTimeout(1500);
    { const m0 = await page.evaluate(() => { const t = document.getElementById('tour'); if (t) t.remove(); const x = document.querySelector('#x-t'); if (!x) return null; x.checked = true; document.querySelector('#x-go').click(); return 1; });
      if (!m0) fails.push(`${tag}: N4 deneme başlatılamadı`);
      else { await page.waitForTimeout(800);
        const t1 = await page.evaluate(() => { const b = document.querySelector('.sess .genko > .rgfb-i'); if (b) b.click(); return [!!b, (document.querySelector('#s-timer') || {}).textContent]; });
        await page.waitForTimeout(150); await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press('1'); await page.waitForTimeout(2200);
        const t2 = await page.evaluate(() => [(document.querySelector('#s-timer') || {}).textContent, !document.getElementById('modal').hidden, APP.sess && APP.sess.pick ? APP.sess.pick.filter(x => x !== undefined).length : -1]);
        if (!t1[0]) fails.push(`${tag}: sınav sorusunda hata bildir simgesi yok`);
        if (!t2[1]) fails.push(`${tag}: sınavda hata bildir formu açılmadı`);
        if (t1[1] === t2[0]) fails.push(`${tag}: hata bildir formu açıkken sınav süresi durdu (${t1[1]})`);
        if (t2[2] > 0) fails.push(`${tag}: form açıkken 1 tuşu soruyu cevapladı`);
        await page.evaluate(() => { const md = document.getElementById('modal'); md.hidden = true; md.innerHTML = ''; APP.sess = null; }); } }
    // Seviye seçici: N5 ayrıntı sayfasında N1 seçilince N1'in o bölümdeki liste sayfasına, N5'e dönünce N5 listesine gidilmeli
    { const pick = async L => { await page.evaluate(l => { const t = document.getElementById('tour'); if (t) t.remove(); APP.openLevelPicker(); const b = document.querySelector(`#lvpick .lvp-item[data-l="${l}"]`); b && b.click(); }, L); await page.waitForTimeout(1300); return page.evaluate(() => location.hash); };
      for (const [r, n1, n5] of [['#lesson-1-1', '#lv-n1-lesson', '#lessons'], ['#reading-r1', '#lv-n1-reading', '#reading'], ['#listening-d1', '#lv-n1-listening', '#listening'], ['#week-3', '#lv-n1-exam', '#exams'], ['#n5-kanji-日', '#lv-n1-kanji', '#kanji']]) {
        await page.evaluate(x => { location.hash = x; }, r); await page.waitForTimeout(800);
        const a = await pick('N1'), b = await pick('N5');
        if (a !== n1 || b !== n5) fails.push(`${tag}: seviye seçici ${r} → N1 → N5: ${a} → ${b} (beklenen ${n1} → ${n5})`);
      } }
    // Kitsune'nin Yolu: her bölüm metnindeki dilbilgisinin öğretildiği derse bağlı (yeni misafirde kilitli)
    await page.evaluate(() => { location.hash = '#stories'; }); await page.waitForTimeout(1500);
    { const cards = () => page.evaluate(() => [...document.querySelectorAll('#view .sbc')].map(e => ({ lock: e.classList.contains('locked'), t: e.innerText.replace(/\s+/g, ' ') })));
      let c = await cards();
      const want = [[0, /Ders 11\.3 |lesson 11\.3\./], [4, /N4 8\.1/], [8, /N3 11\.4/], [12, /N2 6\.3/], [13, /N2 10\.4/], [16, /N1 2\.2/]];
      if (c.length !== 20) fails.push(`${tag}: hikâye kartı sayısı ${c.length}`);
      for (const [i, re] of want) if (!c[i] || !c[i].lock || !re.test(c[i].t)) fails.push(`${tag}: hikâye ${i + 1}. bölüm kilidi beklenen dersi göstermiyor (${c[i] ? c[i].t.slice(0, 80) : '-'})`);
      // N4 8.1 geçilince 5. bölüm açılır, 6. bölüm (N4 11.3) kilitli kalır
      await page.evaluate(() => { const S = APP.S; S.lv = S.lv || {}; S.lv.N4 = S.lv.N4 || {}; S.lv.N4.les = Object.assign({}, S.lv.N4.les, { n4g24: { p: 90, d: '2026-12-20' } }); location.hash = '#today'; });
      await page.waitForTimeout(600); await page.evaluate(() => { location.hash = '#stories'; }); await page.waitForTimeout(900);
      c = await cards();
      if (!c[4] || c[4].lock) fails.push(`${tag}: N4 8.1 geçildiği hâlde 5. bölüm kilitli`);
      if (!c[5] || !c[5].lock) fails.push(`${tag}: 6. bölüm N4 11.3 geçilmeden açıldı`);
      await page.evaluate(() => { delete APP.S.lv.N4.les.n4g24; }); }
    // Misafirde Arkadaşlar sayfası boş durum kartını göstermeli
    await page.evaluate(() => { location.hash = '#social'; }); await page.waitForTimeout(900);
    if (!(await page.evaluate(() => !!document.querySelector('#view .soc-empty')))) fails.push(`${tag}: #social misafir boş durum kartı yok`);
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
  // 4b) İngilizce arayüzde çeviri alıştırmaları: yön etiketi, geri bildirim ve beklenen cevaplar İngilizce (Japonca ve özel adlar hariç)
  const TRTXT = /[çğıöşüÇĞİÖŞÜ]|\b(Türkçe|çeviri|anahtar|cümle|bulunamadı|Önce)\b/;
  await page.evaluate(() => { localStorage.setItem('rg-guest', '1'); localStorage.setItem('rg-tour', '1'); const s = JSON.parse(localStorage.getItem('jpn-defter-v1') || '{}'); s.tourSeen = 1; localStorage.setItem('jpn-defter-v1', JSON.stringify(s)); });
  for (const r of ['#reading-r1', '#lesson-2-1']) {
    await page.goto(BASE + r); await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#view .card.trans')];
      cards.forEach(c => { c.querySelector('.ta').value = 'I am a student'; c.querySelector('[data-chk]').click(); });
      const txt = cards.map(c => c.innerText.replace(/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+/g, ' ')).join('\n');
      return { n: cards.length, pills: cards.map(c => c.querySelector('.pill').textContent), txt, first: cards[0] ? cards[0].querySelector('.lvl').textContent : '' };
    });
    if (!m.n) { fails.push(`İngilizce ${r}: çeviri alıştırması bulunamadı`); continue; }
    if (m.pills.some(x => !/^(Japanese → English|English → Japanese)$/.test(x))) fails.push(`İngilizce ${r}: yön etiketi: ${m.pills.join(', ')}`);
    const bad = m.txt.split('\n').filter(l => TRTXT.test(l.replace(/\b(Ali|Ayşe|Mehmet|Emine|Türkiye)\b/g, '')));
    if (bad.length) fails.push(`İngilizce ${r}: Türkçe metin kaldı: ${bad[0].slice(0, 160)}`);
    if (r === '#reading-r1' && !/^Good translation/.test(m.first)) fails.push(`İngilizce ${r}: "I am a student" kabul edilmedi (${m.first})`);
  }
  await ctx.close();
} finally {
  await browser.close(); srv.kill();
}
if (fails.length) { console.error('DUMAN TESTİ BAŞARISIZ:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('Duman testi geçti: 2 ekran boyutu × ' + ROUTES.length + ' sayfa, paylaşılan bağlantı, regresyonlar, İngilizce başlık.');
