// Ronin Gakuen — arama motorları ve yapay zeka aramaları için düz HTML içerik sayfaları üretir.
// Uygulama tek sayfa ve # adresli olduğu için Google ve diğerleri içeriği göremiyordu (yalnız 3 adres dizindeydi).
// Bu betik data/ klasöründeki kelime, kanji ve dilbilgisi verisinden JavaScript gerektirmeyen sayfalar yazar:
//   /jlpt/                      Türkçe merkez sayfa          /en/jlpt/                     İngilizce
//   /jlpt/n5/                   seviye özeti                  /en/jlpt/n5/
//   /jlpt/n5/kelime/ (/2/ …)    kelime listesi (sayfalı)      /en/jlpt/n5/vocabulary/ (/2/ …)
//   /jlpt/n5/kanji/             kanji listesi                 /en/jlpt/n5/kanji/
//   /jlpt/n5/dilbilgisi/        dilbilgisi konuları           /en/jlpt/n5/grammar/
// ve sitemap.xml'i yeniden yazar. İçerik değişince yeniden çalıştır:  node tools/gen-static.mjs
// Üretilen dosyalar elle düzenlenmez.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://roningakuen.app';
const TODAY = new Date().toISOString().slice(0, 10);
const PER_PAGE = 250;

/* ---------- veri ---------- */
const ctx = { window: {} }; ctx.window.JD = {}; ctx.JD = ctx.window.JD; vm.createContext(ctx);
const load = f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
['data/n5-vocab.js', 'data/n5-kanji.js', 'data/n5-lessons.js', 'data/l10n/en/n5.js'].forEach(load);
for (const n of [4, 3, 2, 1]) ['words', 'gram'].forEach(k => load(`data/lv-n${n}-${k}.js`)), load(`data/l10n/en/lv-n${n}.js`);
const JD = ctx.JD, EN = JD.L10N.en;
const en = (file, key, fb) => { const v = EN[file] && EN[file][key]; return v ? v[1] : fb; };
// Başlık yalnız Japonca ise (ör. "〜をもって・〜をもちまして") çeviriye gerek yoktur: İngilizce sayfada da aynen kullanılır
const jpOnly = s => !!s && !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s);
const N5CATS = { if: 'Temel ifadeler', ai: 'Aile', in: 'İnsanlar', me: 'Meslekler', ok: 'Okul', ye: 'Yiyecek ve içecek', hy: 'Hayvanlar', rn: 'Renkler', sy: 'Sayılar ve sayaçlar', tr: 'Tarihler', st: 'Saatler ve zaman', ul: 'Ulaşım', mk: 'Mekânlar', al: 'Alışveriş', gn: 'Günlük yaşam', fi: 'Fiiller', si: 'Sıfatlar', zm: 'Zamirler ve soru kelimeleri', zr: 'Zarflar ve bağlaçlar' };

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'].map(L => {
  if (L === 'N5') {
    return {
      L, app: { vocab: '#vocab', kanji: '#kanji', gram: '#lessons' },
      vocab: JD.vocab.map((v, i) => ({ w: v.w, r: v.r, tr: v.tr, en: v.en, ctr: N5CATS[v.c] || '', ex: v.ex, extr: v.et, exen: en('n5', `vocab.${i}.et`, '') })),
      kanji: JD.kanji.map(k => ({ k: k.k, on: k.on || [], kun: k.kun || [], tr: k.tr, en: k.en, st: k.st })),
      gram: JD.lessons.map((l, i) => ({ id: l.id, tr: l.title, en: en('n5', `lessons.${i}.title`, ''), form: '', dtr: (l.goals || []).join('; '), den: (l.goals || []).map((g, j) => en('n5', `lessons.${i}.goals.${j}`, '')).filter(Boolean).join('; '), app: `#lesson-${l.id.replace('.', '-')}` }))
    };
  }
  const o = JD.lv[L], f = 'lv-' + L.toLowerCase(), lo = L.toLowerCase();
  const gram = [];
  o.units.forEach((u, ui) => u.lessons.forEach((l, li) => gram.push({
    id: l.id, tr: l.title, en: en(f, `units.${ui}.lessons.${li}.title`, jpOnly(l.title) ? l.title : ''), form: l.form || '',
    dtr: l.goal || l.exp || '', den: en(f, `units.${ui}.lessons.${li}.goal`, '') || '',
    ex: l.ex && l.ex[0] ? l.ex[0].jp : '', extr: l.ex && l.ex[0] ? l.ex[0].tr : '', exen: en(f, `units.${ui}.lessons.${li}.ex.0.tr`, ''),
    app: `#lv-${lo}-lesson`
  })));
  return {
    L, app: { vocab: `#lv-${lo}-vocab`, kanji: `#lv-${lo}-kanji`, gram: `#lv-${lo}-lesson` },
    vocab: o.vocab.map((v, i) => ({ w: v.w, r: v.r, tr: v.tr, en: v.en, ctr: v.c || '', ex: v.ex, extr: v.etr, exen: v.ee })),
    kanji: (o.kanji || []).map(k => ({ k: k.k, on: k.on || [], kun: k.kun || [], tr: k.tr, en: k.en, st: k.st })),
    gram
  };
});

/* ---------- yardımcılar ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// {漢字|かんじ} → <ruby>
const ruby = s => esc(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
const plain = s => String(s || '').replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
const lo = L => L.toLowerCase();
const T = {
  tr: { lang: 'tr', hub: '/jlpt/', vocab: 'kelime', gram: 'dilbilgisi', vocabName: 'kelime', kanjiName: 'kanji', gramName: 'dilbilgisi konusu',
    open: 'Uygulamada çalış', free: 'Ücretsiz, hesapsız da çalışır', home: 'Ana sayfa', all: 'Tüm JLPT seviyeleri',
    word: 'Kelime', reading: 'Okunuş', meaning: 'Anlam', type: 'Tür', example: 'Örnek', on: 'On okunuşu', kun: 'Kun okunuşu', strokes: 'Çizgi',
    topic: 'Konu', pattern: 'Kalıp', page: 'Sayfa', next: 'Sonraki sayfa', prev: 'Önceki sayfa', privacy: 'Gizlilik', terms: 'Kullanım koşulları',
    other: 'English' },
  en: { lang: 'en', hub: '/en/jlpt/', vocab: 'vocabulary', gram: 'grammar', vocabName: 'words', kanjiName: 'kanji', gramName: 'grammar points',
    open: 'Study in the app', free: 'Free, works without an account', home: 'Home', all: 'All JLPT levels',
    word: 'Word', reading: 'Reading', meaning: 'Meaning', type: 'Type', example: 'Example', on: 'On reading', kun: 'Kun reading', strokes: 'Strokes',
    topic: 'Topic', pattern: 'Pattern', page: 'Page', next: 'Next page', prev: 'Previous page', privacy: 'Privacy', terms: 'Terms',
    other: 'Türkçe' }
};
const url = (lang, L, kind, page) => {
  const t = T[lang]; let p = t.hub;
  if (L) p += lo(L) + '/';
  if (kind) p += (kind === 'vocab' ? t.vocab : kind === 'gram' ? t.gram : 'kanji') + '/';
  if (page && page > 1) p += page + '/';
  return p;
};
const ORDINAL_TR = { N5: 'ilk ve en kolay', N4: 'ikinci', N3: 'orta', N2: 'dördüncü', N1: 'en ileri' };
const ORDINAL_EN = { N5: 'first and easiest', N4: 'second', N3: 'middle', N2: 'fourth', N1: 'most advanced' };

function page({ lang, path: p, alt, title, desc, crumbs, h1, lead, body, ld }) {
  const t = T[lang], other = lang === 'tr' ? 'en' : 'tr';
  const crumbLd = { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: SITE + c[1] })) };
  const graph = [crumbLd, ...(ld ? [ld] : [])];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${p}">
${alt ? `<link rel="alternate" hreflang="${lang}" href="${SITE}${p}">
<link rel="alternate" hreflang="${other}" href="${SITE}${alt}">
<link rel="alternate" hreflang="x-default" href="${SITE}${lang === 'tr' ? p : alt}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ronin Gakuen">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${p}">
<meta property="og:image" content="${SITE}/store/feature-1024x500.png">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/jlpt/jlpt.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="top"><a class="brand" href="/"><span class="seal" aria-hidden="true">学</span>Ronin Gakuen</a><nav>${alt ? `<a href="${alt}" hreflang="${other}" lang="${other}">${t.other}</a>` : ''}<a class="btn" href="/">${t.open}</a></nav></header>
<main>
<nav class="crumbs" aria-label="breadcrumb">${crumbs.map((c, i) => i < crumbs.length - 1 ? `<a href="${c[1]}">${esc(c[0])}</a>` : `<span aria-current="page">${esc(c[0])}</span>`).join(' › ')}</nav>
<h1>${esc(h1)}</h1>
<p class="lead">${lead}</p>
${body}
</main>
<footer><p><b>Ronin Gakuen</b> · ${lang === 'tr' ? 'Türkçe ve İngilizce açıklamalı ücretsiz Japonca okulu (JLPT N5–N1).' : 'A free Japanese school for JLPT N5–N1, with explanations in English and Turkish.'}</p>
<p><a href="${t.hub}">${t.all}</a> · <a href="/">${t.home}</a> · <a href="/privacy.html">${t.privacy}</a> · <a href="/terms.html">${t.terms}</a></p></footer>
</body>
</html>
`;
}

const levelNav = (lang, cur) => `<nav class="levels" aria-label="JLPT">${LEVELS.map(x => `<a href="${url(lang, x.L)}"${x.L === cur ? ' aria-current="page"' : ''}>${x.L}</a>`).join('')}</nav>`;
const cta = (lang, hash) => `<p class="cta"><a class="btn pri" href="/${hash}">${T[lang].open} →</a> <span class="muted">${T[lang].free}</span></p>`;
const pager = (lang, L, kind, n, total) => total < 2 ? '' : `<nav class="pager" aria-label="${T[lang].page}">${Array.from({ length: total }, (_, i) => i + 1).map(i => i === n ? `<span aria-current="page">${i}</span>` : `<a href="${url(lang, L, kind, i)}">${i}</a>`).join('')}</nav>`;

/* ---------- sayfalar ---------- */
const out = new Map(); // yol → html
const sitemap = [];
const put = (p, html, prio, alt) => { out.set(p, html); sitemap.push({ p, prio, alt }); };

for (const lang of ['tr', 'en']) {
  const t = T[lang], other = lang === 'tr' ? 'en' : 'tr';
  // merkez sayfa
  const rows = LEVELS.map(x => `<tr><th scope="row"><a href="${url(lang, x.L)}">JLPT ${x.L}</a></th><td><a href="${url(lang, x.L, 'vocab')}">${x.vocab.length}</a></td><td><a href="${url(lang, x.L, 'kanji')}">${x.kanji.length}</a></td><td><a href="${url(lang, x.L, 'gram')}">${x.gram.length}</a></td></tr>`).join('');
  const totals = LEVELS.reduce((a, x) => [a[0] + x.vocab.length, a[1] + x.kanji.length, a[2] + x.gram.length], [0, 0, 0]);
  put(url(lang), page({
    lang, path: url(lang), alt: url(other),
    title: lang === 'tr' ? 'JLPT N5–N1 kelime, kanji ve dilbilgisi listeleri (Türkçe) · Ronin Gakuen' : 'JLPT N5–N1 vocabulary, kanji and grammar lists · Ronin Gakuen',
    desc: lang === 'tr' ? `JLPT N5'ten N1'e ${totals[0]} kelime, ${totals[1]} kanji ve ${totals[2]} dilbilgisi konusu; Türkçe anlamlar, okunuşlar ve örnek cümlelerle. Ücretsiz.` : `${totals[0]} words, ${totals[1]} kanji and ${totals[2]} grammar points from JLPT N5 to N1, with readings, meanings and example sentences. Free.`,
    crumbs: [['Ronin Gakuen', '/'], ['JLPT', url(lang)]],
    h1: lang === 'tr' ? 'JLPT kelime, kanji ve dilbilgisi listeleri' : 'JLPT vocabulary, kanji and grammar lists',
    lead: lang === 'tr' ? 'JLPT (Japonca Yeterlilik Sınavı) beş seviyedir: <b>N5</b> en kolay, <b>N1</b> en zor. Aşağıdaki listeler Ronin Gakuen\'in her seviyedeki programından gelir; her öğenin okunuşu, Türkçe anlamı ve çoğunda örnek cümlesi vardır. Aynı içeriği uygulamada aralıklı tekrar, alıştırma ve deneme sınavlarıyla çalışabilirsin.' : 'The JLPT (Japanese-Language Proficiency Test) has five levels: <b>N5</b> is the easiest and <b>N1</b> the hardest. These lists come from Ronin Gakuen\'s course at each level; every item has its reading, meaning and, for most, an example sentence. You can study the same content in the app with spaced repetition, exercises and mock exams.',
    body: `<table class="lv"><thead><tr><th>${lang === 'tr' ? 'Seviye' : 'Level'}</th><th>${t.word}</th><th>Kanji</th><th>${lang === 'tr' ? 'Dilbilgisi' : 'Grammar'}</th></tr></thead><tbody>${rows}</tbody></table>${cta(lang, '#today')}`,
    ld: { '@type': 'WebSite', name: 'Ronin Gakuen', url: SITE + '/', inLanguage: ['tr', 'en'] }
  }), '0.9', url(other));

  for (const x of LEVELS) {
    const L = x.L, ord = (lang === 'tr' ? ORDINAL_TR : ORDINAL_EN)[L];
    const crumbsL = [['Ronin Gakuen', '/'], ['JLPT', url(lang)], [L, url(lang, L)]];
    const lr = (name, kind) => ({ '@type': 'LearningResource', name, inLanguage: lang, educationalLevel: 'JLPT ' + L, learningResourceType: kind, isAccessibleForFree: true, teaches: (lang === 'tr' ? 'Japonca' : 'Japanese') + ' (JLPT ' + L + ')', provider: { '@type': 'Organization', name: 'Ronin Gakuen', url: SITE + '/' } });
    // seviye özeti
    put(url(lang, L), page({
      lang, path: url(lang, L), alt: url(other, L),
      title: lang === 'tr' ? `JLPT ${L}: ${x.vocab.length} kelime, ${x.kanji.length} kanji, ${x.gram.length} dilbilgisi konusu · Ronin Gakuen` : `JLPT ${L}: ${x.vocab.length} words, ${x.kanji.length} kanji, ${x.gram.length} grammar points · Ronin Gakuen`,
      desc: lang === 'tr' ? `JLPT ${L} için kelime, kanji ve dilbilgisi listeleri: Türkçe anlamlar, okunuşlar ve örnek cümleler. Ücretsiz çalış.` : `JLPT ${L} vocabulary, kanji and grammar lists with readings, meanings and example sentences. Study free.`,
      crumbs: crumbsL, h1: `JLPT ${L}`,
      lead: lang === 'tr' ? `JLPT ${L}, Japonca Yeterlilik Sınavı'nın beş seviyesinin ${ord} olanıdır. Ronin Gakuen'in ${L} programında ${x.vocab.length} kelime, ${x.kanji.length} kanji ve ${x.gram.length} dilbilgisi konusu var.` : `JLPT ${L} is the ${ord} of the five levels of the Japanese-Language Proficiency Test. Ronin Gakuen's ${L} course covers ${x.vocab.length} words, ${x.kanji.length} kanji and ${x.gram.length} grammar points.`,
      body: `${levelNav(lang, L)}<ul class="cards"><li><a href="${url(lang, L, 'vocab')}"><b>${x.vocab.length}</b> ${t.vocabName}</a></li><li><a href="${url(lang, L, 'kanji')}"><b>${x.kanji.length}</b> ${t.kanjiName}</a></li><li><a href="${url(lang, L, 'gram')}"><b>${x.gram.length}</b> ${t.gramName}</a></li></ul>${cta(lang, x.app.vocab)}`,
      ld: lr(`JLPT ${L}`, 'Course outline')
    }), '0.8', url(other, L));

    // kelime (sayfalı)
    const pages = Math.ceil(x.vocab.length / PER_PAGE);
    for (let n = 1; n <= pages; n++) {
      const part = x.vocab.slice((n - 1) * PER_PAGE, n * PER_PAGE);
      const from = (n - 1) * PER_PAGE + 1, to = from + part.length - 1;
      const rowsV = part.map(v => {
        const m = lang === 'tr' ? v.tr : v.en, exT = lang === 'tr' ? v.extr : (v.exen || '');
        return `<tr><td class="jp" lang="ja">${esc(v.w)}</td><td lang="ja">${esc(v.w === v.r ? '' : v.r)}</td><td>${esc(m)}${lang === 'tr' && v.ctr ? ` <small class="muted">(${esc(v.ctr)})</small>` : ''}</td><td>${v.ex ? `<span lang="ja">${ruby(v.ex)}</span>${exT ? `<br><small class="muted">${esc(exT)}</small>` : ''}` : ''}</td></tr>`;
      }).join('');
      const pTitle = pages > 1 ? ` (${from}–${to})` : '';
      put(url(lang, L, 'vocab', n), page({
        lang, path: url(lang, L, 'vocab', n), alt: url(other, L, 'vocab', n),
        title: lang === 'tr' ? `JLPT ${L} kelime listesi${pTitle}: Türkçe anlamlı ${x.vocab.length} kelime · Ronin Gakuen` : `JLPT ${L} vocabulary list${pTitle}: ${x.vocab.length} words with meanings · Ronin Gakuen`,
        desc: lang === 'tr' ? `JLPT ${L} kelimeleri${pTitle}: okunuş, Türkçe anlam ve örnek cümle. ${part.slice(0, 6).map(v => v.w).join('、')} …` : `JLPT ${L} vocabulary${pTitle}: reading, meaning and an example sentence. ${part.slice(0, 6).map(v => v.w).join('、')} …`,
        crumbs: [...crumbsL, [lang === 'tr' ? 'Kelime' : 'Vocabulary', url(lang, L, 'vocab')], ...(n > 1 ? [[`${t.page} ${n}`, url(lang, L, 'vocab', n)]] : [])],
        h1: lang === 'tr' ? `JLPT ${L} kelime listesi${pTitle}` : `JLPT ${L} vocabulary list${pTitle}`,
        lead: lang === 'tr' ? `Ronin Gakuen'in ${L} programındaki ${x.vocab.length} kelimenin ${from}–${to} arası. Uygulamada bu kelimeleri kartlarla, sesli ve aralıklı tekrarla çalışabilirsin.` : `Words ${from}–${to} of the ${x.vocab.length} in Ronin Gakuen's ${L} course. In the app you can study them with flashcards, audio and spaced repetition.`,
        body: `${levelNav(lang, L)}${pager(lang, L, 'vocab', n, pages)}<table class="vocab"><thead><tr><th>${t.word}</th><th>${t.reading}</th><th>${t.meaning}</th><th>${t.example}</th></tr></thead><tbody>${rowsV}</tbody></table>${pager(lang, L, 'vocab', n, pages)}${cta(lang, x.app.vocab)}`,
        ld: lr(`JLPT ${L} ${lang === 'tr' ? 'kelime listesi' : 'vocabulary list'}`, 'Vocabulary list')
      }), n === 1 ? '0.8' : '0.6', url(other, L, 'vocab', n));
    }

    // kanji
    if (x.kanji.length) {
      const rowsK = x.kanji.map(k => `<tr><td class="jp big" lang="ja">${esc(k.k)}</td><td lang="ja">${esc(k.on.join('、'))}</td><td lang="ja">${esc(k.kun.join('、'))}</td><td>${esc(lang === 'tr' ? k.tr : k.en)}</td><td class="num">${k.st || ''}</td></tr>`).join('');
      put(url(lang, L, 'kanji'), page({
        lang, path: url(lang, L, 'kanji'), alt: url(other, L, 'kanji'),
        title: lang === 'tr' ? `JLPT ${L} kanji listesi: ${x.kanji.length} kanji, okunuş ve Türkçe anlam · Ronin Gakuen` : `JLPT ${L} kanji list: ${x.kanji.length} kanji with readings and meanings · Ronin Gakuen`,
        desc: lang === 'tr' ? `JLPT ${L} kanjileri: on ve kun okunuşları, Türkçe anlam ve çizgi sayısı. ${x.kanji.slice(0, 10).map(k => k.k).join('')} …` : `JLPT ${L} kanji: on and kun readings, meaning and stroke count. ${x.kanji.slice(0, 10).map(k => k.k).join('')} …`,
        crumbs: [...crumbsL, ['Kanji', url(lang, L, 'kanji')]],
        h1: lang === 'tr' ? `JLPT ${L} kanji listesi` : `JLPT ${L} kanji list`,
        lead: lang === 'tr' ? `Ronin Gakuen'in ${L} programındaki ${x.kanji.length} kanji. Uygulamada her kanjinin çizgi sırasını izleyip yazarak çalışabilirsin.` : `The ${x.kanji.length} kanji in Ronin Gakuen's ${L} course. In the app you can watch each kanji's stroke order and practise writing it.`,
        body: `${levelNav(lang, L)}<table class="kanji"><thead><tr><th>Kanji</th><th>${t.on}</th><th>${t.kun}</th><th>${t.meaning}</th><th>${t.strokes}</th></tr></thead><tbody>${rowsK}</tbody></table>${cta(lang, x.app.kanji)}`,
        ld: lr(`JLPT ${L} kanji`, 'Kanji list')
      }), '0.8', url(other, L, 'kanji'));
    }

    // dilbilgisi
    const gItems = x.gram.filter(g => lang === 'tr' || g.en);
    if (gItems.length) {
      const items = gItems.map(g => {
        const ttl = lang === 'tr' ? g.tr : g.en, d = lang === 'tr' ? g.dtr : g.den, exT = lang === 'tr' ? g.extr : g.exen;
        return `<li><h2>${esc(ttl)}</h2>${g.form ? `<p class="form" lang="ja">${esc(g.form)}</p>` : ''}${d ? `<p>${esc(d)}</p>` : ''}${g.ex ? `<p class="ex"><span lang="ja">${ruby(g.ex)}</span>${exT ? `<br><small class="muted">${esc(exT)}</small>` : ''}</p>` : ''}<p><a href="/${g.app}">${t.open} →</a></p></li>`;
      }).join('');
      put(url(lang, L, 'gram'), page({
        lang, path: url(lang, L, 'gram'), alt: x.gram.some(g => g.en) ? url(other, L, 'gram') : '',
        title: lang === 'tr' ? `JLPT ${L} dilbilgisi: ${gItems.length} konu, Türkçe açıklama ve örnek · Ronin Gakuen` : `JLPT ${L} grammar: ${gItems.length} points with examples · Ronin Gakuen`,
        desc: lang === 'tr' ? `JLPT ${L} dilbilgisi konuları Türkçe açıklama, kalıp ve örnek cümleyle: ${gItems.slice(0, 3).map(g => plain(g.tr)).join(', ')} …` : `JLPT ${L} grammar points with patterns and example sentences: ${gItems.slice(0, 3).map(g => plain(g.en)).join(', ')} …`,
        crumbs: [...crumbsL, [lang === 'tr' ? 'Dilbilgisi' : 'Grammar', url(lang, L, 'gram')]],
        h1: lang === 'tr' ? `JLPT ${L} dilbilgisi konuları` : `JLPT ${L} grammar points`,
        lead: lang === 'tr' ? `Ronin Gakuen'in ${L} programındaki ${gItems.length} dilbilgisi konusu, sırasıyla. Her dersin tam anlatımı, sık yapılan hatalar ve mini sınavı uygulamada.` : `The ${gItems.length} grammar points of Ronin Gakuen's ${L} course, in order. Each lesson's full explanation, common mistakes and mini quiz are in the app.`,
        body: `${levelNav(lang, L)}<ol class="gram">${items}</ol>${cta(lang, x.app.gram)}`,
        ld: lr(`JLPT ${L} ${lang === 'tr' ? 'dilbilgisi' : 'grammar'}`, 'Grammar reference')
      }), '0.8', x.gram.some(g => g.en) ? url(other, L, 'gram') : '');
    }
  }
}

/* ---------- yaz ---------- */
// eski üretilmiş sayfaları temizle (yalnız bu betiğin klasörleri)
for (const d of ['jlpt', 'en']) {
  const dir = path.join(ROOT, d); if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir, { recursive: true })) if (f.endsWith('index.html')) fs.rmSync(path.join(dir, f));
}
let bytes = 0;
for (const [p, html] of out) {
  const f = path.join(ROOT, p, 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html); bytes += html.length;
}
const sm = [
  { p: '/', prio: '1.0' }, ...sitemap,
  { p: '/privacy.html', prio: '0.3' }, { p: '/terms.html', prio: '0.3' }
];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sm.map(s => `  <url><loc>${SITE}${s.p}</loc><lastmod>${TODAY}</lastmod><priority>${s.prio}</priority>${s.alt ? `<xhtml:link rel="alternate" hreflang="${s.p.startsWith('/en/') ? 'en' : 'tr'}" href="${SITE}${s.p}"/><xhtml:link rel="alternate" hreflang="${s.p.startsWith('/en/') ? 'tr' : 'en'}" href="${SITE}${s.alt}"/>` : ''}</url>`).join('\n')}
</urlset>
`);
console.log(`${out.size} sayfa yazıldı (${(bytes / 1048576).toFixed(1)} MB), sitemap.xml: ${sm.length} adres`);
