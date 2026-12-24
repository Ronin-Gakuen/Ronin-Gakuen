// Ronin Gakuen — arama motorları ve yapay zeka aramaları için düz HTML içerik sayfaları üretir.
// Uygulama tek sayfa ve # adresli olduğu için Google ve diğerleri içeriği göremiyordu (yalnız 3 adres dizindeydi).
// Bu betik data/ klasöründeki kelime, kanji ve dilbilgisi verisinden JavaScript gerektirmeyen sayfalar yazar:
//   /jlpt/                      Türkçe merkez sayfa          /en/jlpt/                     İngilizce
//   /jlpt/n5/                   seviye özeti                  /en/jlpt/n5/
//   /jlpt/n5/kelime/ (/2/ …)    kelime listesi (sayfalı)      /en/jlpt/n5/vocabulary/ (/2/ …)
//   /jlpt/n5/kanji/             kanji listesi                 /en/jlpt/n5/kanji/
//   /jlpt/n5/dilbilgisi/        dilbilgisi konuları           /en/jlpt/n5/grammar/
//   /sozluk/sik-kullanilan/ (/2/ …) Doğal Japonca (JLPT dışı) en sık kelimeler  /en/dictionary/common/ (/2/ …)
// ve sitemap.xml'i yeniden yazar. İçerik değişince yeniden çalıştır:  node tools/gen-static.mjs
// Üretilen dosyalar elle düzenlenmez.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://roningakuen.app';
const TODAY = new Date().toISOString().slice(0, 10);
const PER_PAGE = 250, MIN_LAST = 50; // son sayfada MIN_LAST'tan az kelime kalırsa bir önceki sayfaya eklenir
// Herkese açık sayfalara kaba/müstehcen örnek cümle ve anlam girmesin (Tatoeba ve KANJIDIC'te var). Uygulamadaki veri değişmez.
const BAD = /\b(fuck\w*|shit\w*|bitch\w*|faggot|cunt|whore|slut|sex\w*|porn\w*|dick|cock|pussy|ass(hole)?|rape\w*|nigg\w*)\b|\b(seks\w*|siktir|sik\w*|bok\w*|orospu|kaltak|fahişe|porno\w*|tecavüz\w*|ibne)\b|セックス|エッチ|ちんぽ|まんこ|クソ|くそ|畜生|ちくしょう|二股/i;
const okEx = v => !BAD.test([v.ex, v.extr, v.exen].join(' '));
const cleanEx = v => okEx(v) ? v : Object.assign({}, v, { ex: '', extr: '', exen: '' });
const cleanMean = m => String(m || '').split(/\s*[,;]\s*/).filter(x => !BAD.test(x)).join(', ');

/* ---------- veri ---------- */
const ctx = { window: {} }; ctx.window.JD = {}; ctx.JD = ctx.window.JD; vm.createContext(ctx);
const load = f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
['data/n5-vocab.js', 'data/n5-kanji.js', 'data/n5-lessons.js', 'data/l10n/en/n5.js'].forEach(load);
for (const n of [4, 3, 2, 1]) ['words', 'gram'].forEach(k => load(`data/lv-n${n}-${k}.js`)), load(`data/l10n/en/lv-n${n}.js`);
const JD = ctx.JD, EN = JD.L10N.en;
// Kana tabloları uygulamayla aynı kaynaktan (js/core.js: HROWS, DROWS, YBASE, toK)
const coreSrc = fs.readFileSync(path.join(ROOT, 'js/core.js'), 'utf8');
const KX = {}; vm.createContext(KX);
vm.runInContext(['toK', 'HROWS', 'DROWS', 'YBASE'].map(n => coreSrc.match(new RegExp('^const ' + n + ' = .*$', 'm'))[0].replace('const ' + n, 'this.' + n)).join('\n'), KX);
const en = (file, key, fb) => { const v = EN[file] && EN[file][key]; return v ? v[1] : fb; };
// Başlık yalnız Japonca ise (ör. "〜をもって・〜をもちまして") çeviriye gerek yoktur: İngilizce sayfada da aynen kullanılır
const jpOnly = s => !!s && !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s);
const N5CATS = { if: 'Temel ifadeler', ai: 'Aile', in: 'İnsanlar', me: 'Meslekler', ok: 'Okul', ye: 'Yiyecek ve içecek', hy: 'Hayvanlar', rn: 'Renkler', sy: 'Sayılar ve sayaçlar', tr: 'Tarihler', st: 'Saatler ve zaman', ul: 'Ulaşım', mk: 'Mekânlar', al: 'Alışveriş', gn: 'Günlük yaşam', fi: 'Fiiller', si: 'Sıfatlar', zm: 'Zamirler ve soru kelimeleri', zr: 'Zarflar ve bağlaçlar' };
// Tema sayfaları (21 Ara): "aile" gibi aramalar tek kategoriye özel sayfa ister. slug TR URL'de, en adı EN sayfada.
const N5CATS_SLUG = { if: 'temel-ifadeler', ai: 'aile', in: 'insanlar', me: 'meslekler', ok: 'okul', ye: 'yiyecek-icecek', hy: 'hayvanlar', rn: 'renkler', sy: 'sayilar-sayaclar', tr: 'tarihler', st: 'saatler-zaman', ul: 'ulasim', mk: 'mekanlar', al: 'alisveris', gn: 'gunluk-yasam', fi: 'fiiller', si: 'sifatlar', zm: 'zamirler-soru-kelimeleri', zr: 'zarflar-baglaclar' };
const N5CATS_EN = { if: ['Basic expressions', 'basic-expressions'], ai: ['Family', 'family'], in: ['People', 'people'], me: ['Occupations', 'occupations'], ok: ['School', 'school'], ye: ['Food and drink', 'food-and-drink'], hy: ['Animals', 'animals'], rn: ['Colors', 'colors'], sy: ['Numbers and counters', 'numbers-and-counters'], tr: ['Dates', 'dates'], st: ['Time', 'time'], ul: ['Transportation', 'transportation'], mk: ['Places', 'places'], al: ['Shopping', 'shopping'], gn: ['Daily life', 'daily-life'], fi: ['Verbs', 'verbs'], si: ['Adjectives', 'adjectives'], zm: ['Pronouns and question words', 'pronouns-and-question-words'], zr: ['Adverbs and conjunctions', 'adverbs-and-conjunctions'] };
// Yazım ve çıktı URL'lerinde tek kanji gibi ASCII-dışı karakterler UTF-8 yüzde kodlanır (sitemap/canonical kuralı); ascii yollar değişmez.
const enc = p => [...p].map(c => c.codePointAt(0) < 128 ? c : encodeURIComponent(c)).join(''); // [...p] UTF-16 vekil çiftlerini tek karakter olarak gezer (bkz. 𩺊 gibi ek düzlem kanjiler)
const wordPath = (lang, w) => lang === 'tr' ? `/sozluk/${w}/` : `/en/dictionary/${w}/`;
const kanjiPath = (lang, ch) => lang === 'tr' ? `/kanji/${ch}/` : `/en/kanji/${ch}/`;
const DICT_T = { tr: { hub: '/sozluk/', name: 'Sözlük' }, en: { hub: '/en/dictionary/', name: 'Dictionary' } };

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'].map(L => {
  if (L === 'N5') {
    return {
      L, app: { vocab: '#vocab', kanji: '#kanji', gram: '#lessons' },
      vocab: JD.vocab.map((v, i) => cleanEx({ w: v.w, r: v.r, tr: v.tr, en: v.en, ctr: N5CATS[v.c] || '', ex: v.ex, extr: v.et, exen: en('n5', `vocab.${i}.et`, '') })),
      kanji: JD.kanji.map(k => ({ k: k.k, on: k.on || [], kun: k.kun || [], tr: cleanMean(k.tr), en: cleanMean(k.en), st: k.st })),
      gram: JD.lessons.map((l, i) => ({ id: l.id, slug: l.id.replace('.', '-'), tr: l.title, en: en('n5', `lessons.${i}.title`, ''), form: '', dtr: (l.goals || []).join('; '), den: (l.goals || []).map((g, j) => en('n5', `lessons.${i}.goals.${j}`, '')).filter(Boolean).join('; '), app: `#lesson-${l.id.replace('.', '-')}`,
        secs: (l.sec || []).map((x, j) => ({ h: [x.h, en('n5', `lessons.${i}.sec.${j}.h`, '')], t: [x.t, en('n5', `lessons.${i}.sec.${j}.t`, '')] })),
        exs: (l.ex || []).map((x, j) => ({ jp: x[0], tr: x[1], en: en('n5', `lessons.${i}.ex.${j}.1`, '') })) }))
    };
  }
  const o = JD.lv[L], f = 'lv-' + L.toLowerCase(), lo = L.toLowerCase();
  const gram = [];
  o.units.forEach((u, ui) => u.lessons.forEach((l, li) => gram.push({
    id: l.id, tr: l.title, en: en(f, `units.${ui}.lessons.${li}.title`, jpOnly(l.title) ? l.title : ''), form: l.form || '',
    dtr: l.goal || l.exp || '', den: en(f, `units.${ui}.lessons.${li}.goal`, '') || '',
    ex: l.ex && l.ex[0] ? l.ex[0].jp : '', extr: l.ex && l.ex[0] ? l.ex[0].tr : '', exen: en(f, `units.${ui}.lessons.${li}.ex.0.tr`, ''),
    app: `#lv-${lo}-lesson`, slug: l.id,
    exp: [l.exp || '', en(f, `units.${ui}.lessons.${li}.exp`, '')],
    cmp: [l.cmp || '', en(f, `units.${ui}.lessons.${li}.cmp`, '')],
    mis: (l.mis || []).map((m, j) => [m, en(f, `units.${ui}.lessons.${li}.mis.${j}`, '')]),
    exs: (l.ex || []).map((x, j) => ({ k: x.k, jp: x.jp, tr: x.tr, en: en(f, `units.${ui}.lessons.${li}.ex.${j}.tr`, '') }))
  })));
  return {
    L, app: { vocab: `#lv-${lo}-vocab`, kanji: `#lv-${lo}-kanji`, gram: `#lv-${lo}-lesson` },
    vocab: o.vocab.map((v, i) => cleanEx({ w: v.w, r: v.r, tr: v.tr, en: v.en, ctr: v.c || '', ex: v.ex, extr: v.etr, exen: v.ee })),
    kanji: (o.kanji || []).map(k => ({ k: k.k, on: k.on || [], kun: k.kun || [], tr: cleanMean(k.tr), en: cleanMean(k.en), st: k.st })),
    gram
  };
});

/* ---------- yardımcılar ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// {漢字|かんじ} → <ruby>
const ruby = s => esc(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
// Uygulamadaki A.fmt ile aynı: {漢字|かな} → ruby, **x** → kalın, \n → satır
const fmt = s => ruby(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/\n/g, '<br>');
const plain = s => String(s || '').replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
const lo = L => L.toLowerCase();
const T = {
  tr: { lang: 'tr', hub: '/jlpt/', vocab: 'kelime', gram: 'dilbilgisi', vocabName: 'kelime', kanjiName: 'kanji', gramName: 'dil bilgisi konusu',
    open: 'Uygulamada çalış', free: 'Ücretsiz, hesapsız da çalışır', home: 'Ana sayfa', all: 'Tüm JLPT seviyeleri',
    word: 'Kelime', reading: 'Okunuş', meaning: 'Anlam', type: 'Tür', example: 'Örnek', on: 'On okunuşu', kun: 'Kun okunuşu', strokes: 'Çizgi',
    topic: 'Konu', pattern: 'Kalıp', page: 'Sayfa', next: 'Sonraki sayfa', prev: 'Önceki sayfa', privacy: 'Gizlilik', terms: 'Kullanım koşulları',
    other: 'English', explain: 'Açıklama', examples: 'Örnek cümleler', mistakes: 'Sık yapılan hatalar', compare: 'Karşılaştır', goal: 'Bu konuda', prevT: 'Önceki konu', nextT: 'Sonraki konu', back: 'Tüm konular' },
  en: { lang: 'en', hub: '/en/jlpt/', vocab: 'vocabulary', gram: 'grammar', vocabName: 'words', kanjiName: 'kanji', gramName: 'grammar points',
    open: 'Study in the app', free: 'Free, works without an account', home: 'Home', all: 'All JLPT levels',
    word: 'Word', reading: 'Reading', meaning: 'Meaning', type: 'Type', example: 'Example', on: 'On reading', kun: 'Kun reading', strokes: 'Strokes',
    topic: 'Topic', pattern: 'Pattern', page: 'Page', next: 'Next page', prev: 'Previous page', privacy: 'Privacy', terms: 'Terms',
    other: 'Türkçe', explain: 'Explanation', examples: 'Example sentences', mistakes: 'Common mistakes', compare: 'Compare', goal: 'In this lesson', prevT: 'Previous point', nextT: 'Next point', back: 'All grammar points' }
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

// Seviye sayfasındaki kısa cevaplar (yapay zekâ aramaları kendi başına anlamlı kısa paragrafları alıntılar)
function levelFaq(lang, x) {
  const L = x.L, tr = lang === 'tr', hi = ['N1', 'N2'].includes(L);
  const qa = tr ? [
    [`JLPT ${L} sınavında hangi bölümler var?`, hi ? `JLPT ${L} iki bölümdür: "Dil bilgisi (yazı, kelime, gramer) ve okuma" ile "Dinleme".` : `JLPT ${L} üç bölümdür: "Dil bilgisi (yazı ve kelime)", "Dil bilgisi (gramer) ve okuma" ile "Dinleme".`],
    [`JLPT ${L} için ne kadar kelime ve kanji çalışmalıyım?`, `Ronin Gakuen'in ${L} programı ${x.vocab.length} kelime, ${x.kanji.length} kanji ve ${x.gram.length} dil bilgisi konusunu kapsar.${L === 'N5' ? ' Program 12 haftalık bir plana bölünmüştür; 13. hafta deneme sınavıdır.' : ''} Resmî bir kelime listesi yoktur; listeler geçmiş sınavlara ve ders kitaplarına göre hazırlanır.`],
    [`JLPT ${L} için nasıl çalışmalıyım?`, `Her gün az ama düzenli çalış: yeni kelime ve kanjiyi aralıklı tekrarla pekiştir, haftada birkaç kez okuma ve dinleme yap, sınavdan önce süre tutarak deneme sınavı çöz. Ronin Gakuen bunları "Bugün" ekranında günlük bir plana dönüştürür.`],
    [`JLPT ne zaman yapılır?`, `JLPT birçok ülkede yılda iki kez, Temmuz ve Aralık aylarında yapılır. Türkiye'deki tarih ve sınav merkezleri için <a href="https://www.jlpt.jp/e/application/overseas_list.html" rel="noopener">resmî JLPT sayfasına</a> bak.`]
  ] : [
    [`What sections does the JLPT ${L} have?`, hi ? `JLPT ${L} has two sections: "Language Knowledge (Vocabulary/Grammar)・Reading" and "Listening".` : `JLPT ${L} has three sections: "Language Knowledge (Vocabulary)", "Language Knowledge (Grammar)・Reading" and "Listening".`],
    [`How many words and kanji do I need for JLPT ${L}?`, `Ronin Gakuen's ${L} course covers ${x.vocab.length} words, ${x.kanji.length} kanji and ${x.gram.length} grammar points.${L === 'N5' ? ' It is split into a 12-week plan, with a mock exam in week 13.' : ''} There is no official word list; lists are based on past exams and textbooks.`],
    [`How should I study for JLPT ${L}?`, `Study a little every day: review new words and kanji with spaced repetition, read and listen a few times a week, and take timed mock exams before the test. Ronin Gakuen turns this into a daily plan on its Today screen.`],
    [`When is the JLPT held?`, `In many countries the JLPT is held twice a year, in July and December. Check the <a href="https://www.jlpt.jp/e/application/overseas_list.html" rel="noopener">official JLPT site</a> for dates and test centres in your country.`]
  ];
  return `<section class="faq">${qa.map(([q, a]) => `<h2>${esc(q)}</h2><p>${a}</p>`).join('')}</section>`;
}

// Arama sonucunda başlık ~60 karakterde kırpılır (16 Ara 2026 karar 10): sığmazsa önce marka eki düşer, yine sığmazsa
// kelime sınırında kısaltılır. Marka og:site_name'de kalır.
function fitTitle(t) {
  const n = x => [...x].length, sfx = ' · Ronin Gakuen';
  if (n(t) <= 60) return t;
  const base = t.endsWith(sfx) ? t.slice(0, -sfx.length) : t;
  if (n(base) <= 60) return base;
  const w = base.split(' '); let o = '';
  for (const x of w) { if (n(o ? o + ' ' + x : x) > 59) break; o = o ? o + ' ' + x : x; }
  return o.replace(/[\s:,·–-]+$/, '') + '…';
}
function page({ lang, path: p, alt, title, desc, crumbs, h1, lead, body, ld, noindex }) {
  title = fitTitle(title);
  const t = T[lang], other = lang === 'tr' ? 'en' : 'tr';
  const crumbLd = { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: SITE + enc(c[1]) })) };
  const graph = [crumbLd, ...(ld ? [ld] : [])];
  const ep = enc(p), ealt = alt ? enc(alt) : alt;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex,follow">\n' : ''}<link rel="canonical" href="${SITE}${ep}">
${alt ? `<link rel="alternate" hreflang="${lang}" href="${SITE}${ep}">
<link rel="alternate" hreflang="${other}" href="${SITE}${ealt}">
<link rel="alternate" hreflang="x-default" href="${SITE}${lang === 'en' ? ep : ealt}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ronin Gakuen">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${ep}">
<meta property="og:image" content="${SITE}/store/og-1200x630.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Ronin Gakuen: learn Japanese from zero to JLPT N1">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/store/og-1200x630.png">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/jlpt/jlpt.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="top"><a class="brand" href="/"><span class="seal" aria-hidden="true">学</span>Ronin Gakuen</a><nav>${alt ? `<a href="${ealt}" hreflang="${other}" lang="${other}">${t.other}</a>` : ''}<a class="btn" href="/">${t.open}</a></nav></header>
<main>
<nav class="crumbs" aria-label="breadcrumb">${crumbs.map((c, i) => i < crumbs.length - 1 ? `<a href="${enc(c[1])}">${esc(c[0])}</a>` : `<span aria-current="page">${esc(c[0])}</span>`).join(' › ')}</nav>
<h1>${esc(h1)}</h1>
<p class="lead">${lead}</p>
${body}
</main>
<footer><p><b>Ronin Gakuen</b> · ${lang === 'tr' ? 'Türkçe ve İngilizce açıklamalı ücretsiz Japonca okulu (JLPT N5–N1).' : 'A free Japanese school for JLPT N5–N1, with explanations in English and Turkish.'}</p>
<p><a href="${t.hub}">${t.all}</a> · <a href="/">${t.home}</a> · <a href="/privacy.html">${t.privacy}</a> · <a href="/terms.html">${t.terms}</a></p>
<p class="muted">${lang === 'tr' ? 'Kaynaklar' : 'Sources'}: ${lang === 'tr' ? 'örnek cümlelerin bir kısmı' : 'some example sentences'} <a href="https://tatoeba.org" rel="noopener">Tatoeba</a> (CC BY 2.0 FR) · ${lang === 'tr' ? 'kanji bilgisi' : 'kanji data'} <a href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project" rel="noopener">KANJIDIC</a> (EDRDG, CC BY-SA 4.0) · ${lang === 'tr' ? 'sözlük' : 'dictionary'} <a href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project" rel="noopener">JMdict</a> (EDRDG, CC BY-SA 4.0) · ${lang === 'tr' ? 'seviye listeleri' : 'level lists'}: Jonathan Waller (CC BY)</p></footer>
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
// 24 Ara: tekil kelime/kanji sayfaları (binlerce, kısa ve kalıplaşmış) AdSense incelemesinde "düşük değere sahip
// içerik" bulgusuna yol açtı (bkz. ads.md). Sayfalar kullanıcı için kalır (uygulamadan link verilebilir) ama Google'ın
// kalite değerlendirmesine girmesin diye hem sitemap'ten çıkarılır hem <meta name=robots content=noindex> eklenir.
// Liste/hub sayfaları (vocab/kanji tabloları, "sık kullanılan" sayfalanmış listeler) etkilenmez, onlar zaten dolu.
const putThin = (p, html, alt) => { out.set(p, html); };

for (const lang of ['tr', 'en']) {
  const t = T[lang], other = lang === 'tr' ? 'en' : 'tr';
  // merkez sayfa
  const rows = LEVELS.map(x => `<tr><th scope="row"><a href="${url(lang, x.L)}">JLPT ${x.L}</a></th><td><a href="${url(lang, x.L, 'vocab')}">${x.vocab.length}</a></td><td><a href="${url(lang, x.L, 'kanji')}">${x.kanji.length}</a></td><td><a href="${url(lang, x.L, 'gram')}">${x.gram.length}</a></td></tr>`).join('');
  const totals = LEVELS.reduce((a, x) => [a[0] + x.vocab.length, a[1] + x.kanji.length, a[2] + x.gram.length], [0, 0, 0]);
  put(url(lang), page({
    lang, path: url(lang), alt: url(other),
    title: lang === 'tr' ? 'JLPT N5–N1 kelime, kanji ve dil bilgisi listeleri (Türkçe) · Ronin Gakuen' : 'JLPT N5–N1 vocabulary, kanji and grammar lists · Ronin Gakuen',
    desc: lang === 'tr' ? `JLPT N5'ten N1'e ${totals[0]} kelime, ${totals[1]} kanji ve ${totals[2]} dil bilgisi konusu; Türkçe anlamlar, okunuşlar ve örnek cümlelerle. Ücretsiz.` : `${totals[0]} words, ${totals[1]} kanji and ${totals[2]} grammar points from JLPT N5 to N1, with readings, meanings and example sentences. Free.`,
    crumbs: [['Ronin Gakuen', '/'], ['JLPT', url(lang)]],
    h1: lang === 'tr' ? 'JLPT kelime, kanji ve dil bilgisi listeleri' : 'JLPT vocabulary, kanji and grammar lists',
    lead: lang === 'tr' ? 'JLPT (Japonca Yeterlilik Sınavı) beş seviyedir: <b>N5</b> en kolay, <b>N1</b> en zor. Aşağıdaki listeler Ronin Gakuen\'in her seviyedeki programından gelir; her öğenin okunuşu, Türkçe anlamı ve çoğunda örnek cümlesi vardır. Aynı içeriği uygulamada aralıklı tekrar, alıştırma ve deneme sınavlarıyla çalışabilirsin.' : 'The JLPT (Japanese-Language Proficiency Test) has five levels: <b>N5</b> is the easiest and <b>N1</b> the hardest. These lists come from Ronin Gakuen\'s course at each level; every item has its reading, meaning and, for most, an example sentence. You can study the same content in the app with spaced repetition, exercises and mock exams.',
    body: `<table class="lv"><thead><tr><th>${lang === 'tr' ? 'Seviye' : 'Level'}</th><th>${t.word}</th><th>Kanji</th><th>${lang === 'tr' ? 'Dil bilgisi' : 'Grammar'}</th></tr></thead><tbody>${rows}</tbody></table><p>${lang === 'tr' ? 'Yeni başlıyorsan önce yazı sistemleri:' : 'New to Japanese? Start with the writing systems:'} <a href="${lang === 'tr' ? '/hiragana/' : '/en/hiragana/'}">${lang === 'tr' ? 'Hiragana tablosu' : 'Hiragana chart'}</a> · <a href="${lang === 'tr' ? '/katakana/' : '/en/katakana/'}">${lang === 'tr' ? 'Katakana tablosu' : 'Katakana chart'}</a></p><p>${lang === 'tr' ? 'Tek bir kelimeyi mi arıyorsun?' : 'Looking up a single word?'} <a href="${lang === 'tr' ? '/sozluk/' : '/en/dictionary/'}">${lang === 'tr' ? 'Japonca-Türkçe sözlük' : 'Japanese dictionary'}</a></p>${cta(lang, '#today')}`,
    ld: { '@type': 'WebSite', name: 'Ronin Gakuen', url: SITE + '/', inLanguage: ['tr', 'en'] }
  }), '0.9', url(other));

  for (const x of LEVELS) {
    const L = x.L, ord = (lang === 'tr' ? ORDINAL_TR : ORDINAL_EN)[L];
    const crumbsL = [['Ronin Gakuen', '/'], ['JLPT', url(lang)], [L, url(lang, L)]];
    const lr = (name, kind) => ({ '@type': 'LearningResource', name, inLanguage: lang, educationalLevel: 'JLPT ' + L, learningResourceType: kind, isAccessibleForFree: true, teaches: (lang === 'tr' ? 'Japonca' : 'Japanese') + ' (JLPT ' + L + ')', provider: { '@type': 'Organization', name: 'Ronin Gakuen', url: SITE + '/' } });
    // tema sayfaları (21 Ara): yalnız N5 ("aile", "renkler" gibi aramalar). N4+ 'c' alanı sözcük türüdür, tema değil.
    const topicPath = (lang2, slug) => lang2 === 'tr' ? `/jlpt/n5/konular/${slug}/` : `/en/jlpt/n5/topics/${slug}/`;
    const topics = L === 'N5' ? Object.keys(N5CATS).map(c => ({
      code: c, slug: lang === 'tr' ? N5CATS_SLUG[c] : N5CATS_EN[c][1], name: lang === 'tr' ? N5CATS[c] : N5CATS_EN[c][0],
      words: x.vocab.filter(v => v.ctr === N5CATS[c])
    })).filter(tp => tp.words.length) : [];
    const topicsNav = topics.length ? `<nav class="topics" aria-label="${lang === 'tr' ? 'Temalar' : 'Topics'}">${topics.map(tp => `<a href="${topicPath(lang, tp.slug)}">${esc(tp.name)}</a>`).join('')}</nav>` : '';
    // seviye özeti
    put(url(lang, L), page({
      lang, path: url(lang, L), alt: url(other, L),
      title: lang === 'tr' ? `JLPT ${L}: ${x.vocab.length} kelime, ${x.kanji.length} kanji, ${x.gram.length} dil bilgisi konusu · Ronin Gakuen` : `JLPT ${L}: ${x.vocab.length} words, ${x.kanji.length} kanji, ${x.gram.length} grammar points · Ronin Gakuen`,
      desc: lang === 'tr' ? `JLPT ${L} için kelime, kanji ve dil bilgisi listeleri: Türkçe anlamlar, okunuşlar ve örnek cümleler. Ücretsiz çalış.` : `JLPT ${L} vocabulary, kanji and grammar lists with readings, meanings and example sentences. Study free.`,
      crumbs: crumbsL, h1: `JLPT ${L}`,
      lead: lang === 'tr' ? `JLPT ${L}, Japonca Yeterlilik Sınavı'nın beş seviyesinin ${ord} olanıdır. Ronin Gakuen'in ${L} programında ${x.vocab.length} kelime, ${x.kanji.length} kanji ve ${x.gram.length} dil bilgisi konusu var.` : `JLPT ${L} is the ${ord} of the five levels of the Japanese-Language Proficiency Test. Ronin Gakuen's ${L} course covers ${x.vocab.length} words, ${x.kanji.length} kanji and ${x.gram.length} grammar points.`,
      body: `${levelNav(lang, L)}<ul class="cards"><li><a href="${url(lang, L, 'vocab')}"><b>${x.vocab.length}</b> ${t.vocabName}</a></li><li><a href="${url(lang, L, 'kanji')}"><b>${x.kanji.length}</b> ${t.kanjiName}</a></li><li><a href="${url(lang, L, 'gram')}"><b>${x.gram.length}</b> ${t.gramName}</a></li></ul>${cta(lang, x.app.vocab)}${topics.length ? `<h2>${lang === 'tr' ? 'Temaya göre kelime' : 'Vocabulary by topic'}</h2>${topicsNav}` : ''}${levelFaq(lang, x)}`,
      ld: lr(`JLPT ${L}`, 'Course outline')
    }), '0.8', url(other, L));

    // kelime (sayfalı)
    const rest = x.vocab.length % PER_PAGE;
    const pages = Math.max(1, rest && rest < MIN_LAST ? Math.floor(x.vocab.length / PER_PAGE) : Math.ceil(x.vocab.length / PER_PAGE));
    for (let n = 1; n <= pages; n++) {
      const part = x.vocab.slice((n - 1) * PER_PAGE, n === pages ? x.vocab.length : n * PER_PAGE);
      const from = (n - 1) * PER_PAGE + 1, to = from + part.length - 1;
      const rowsV = part.map(v => {
        const m = lang === 'tr' ? v.tr : v.en, exT = lang === 'tr' ? v.extr : (v.exen || '');
        return `<tr><td class="jp" lang="ja"><a href="${enc(wordPath(lang, v.w))}">${esc(v.w)}</a></td><td lang="ja">${esc(v.w === v.r ? '' : v.r)}</td><td>${esc(m)}${lang === 'tr' && v.ctr ? ` <small class="muted">(${esc(v.ctr)})</small>` : ''}</td><td>${v.ex ? `<span lang="ja">${ruby(v.ex)}</span>${exT ? `<br><small class="muted">${esc(exT)}</small>` : ''}` : ''}</td></tr>`;
      }).join('');
      const pTitle = pages > 1 ? ` (${from}–${to})` : '';
      put(url(lang, L, 'vocab', n), page({
        lang, path: url(lang, L, 'vocab', n), alt: url(other, L, 'vocab', n),
        title: pTitle ? (lang === 'tr' ? `JLPT ${L} kelime listesi${pTitle}, Türkçe anlamlı · Ronin Gakuen` : `JLPT ${L} vocabulary list${pTitle} with meanings · Ronin Gakuen`) : (lang === 'tr' ? `JLPT ${L} kelime listesi: Türkçe anlamlı ${x.vocab.length} kelime · Ronin Gakuen` : `JLPT ${L} vocabulary list: ${x.vocab.length} words with meanings · Ronin Gakuen`),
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
      const kanjiPath = ch => lang === 'tr' ? `/kanji/${ch}/` : `/en/kanji/${ch}/`;
      const rowsK = x.kanji.map(k => `<tr><td class="jp big" lang="ja"><a href="${enc(kanjiPath(k.k))}">${esc(k.k)}</a></td><td lang="ja">${esc(k.on.join('、'))}</td><td lang="ja">${esc(k.kun.join('、'))}</td><td>${esc(lang === 'tr' ? k.tr : k.en)}</td><td class="num">${k.st || ''}</td></tr>`).join('');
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

    // dil bilgisi
    const gItems = x.gram.filter(g => lang === 'tr' || g.en);
    if (gItems.length) {
      const items = gItems.map(g => {
        const ttl = lang === 'tr' ? g.tr : g.en, d = lang === 'tr' ? g.dtr : g.den, exT = lang === 'tr' ? g.extr : g.exen;
        return `<li><h2><a href="${url(lang, L, 'gram')}${g.slug}/">${esc(ttl)}</a></h2>${g.form ? `<p class="form" lang="ja">${esc(g.form)}</p>` : ''}${d ? `<p>${esc(d)}</p>` : ''}${g.ex ? `<p class="ex"><span lang="ja">${ruby(g.ex)}</span>${exT ? `<br><small class="muted">${esc(exT)}</small>` : ''}</p>` : ''}<p><a href="/${g.app}">${t.open} →</a></p></li>`;
      }).join('');
      put(url(lang, L, 'gram'), page({
        lang, path: url(lang, L, 'gram'), alt: x.gram.some(g => g.en) ? url(other, L, 'gram') : '',
        title: lang === 'tr' ? `JLPT ${L} dil bilgisi: ${gItems.length} konu, Türkçe açıklama ve örnek · Ronin Gakuen` : `JLPT ${L} grammar: ${gItems.length} points with examples · Ronin Gakuen`,
        desc: lang === 'tr' ? `JLPT ${L} dil bilgisi konuları Türkçe açıklama, kalıp ve örnek cümleyle: ${gItems.slice(0, 3).map(g => plain(g.tr)).join(', ')} …` : `JLPT ${L} grammar points with patterns and example sentences: ${gItems.slice(0, 3).map(g => plain(g.en)).join(', ')} …`,
        crumbs: [...crumbsL, [lang === 'tr' ? 'Dil bilgisi' : 'Grammar', url(lang, L, 'gram')]],
        h1: lang === 'tr' ? `JLPT ${L} dil bilgisi konuları` : `JLPT ${L} grammar points`,
        lead: lang === 'tr' ? `Ronin Gakuen'in ${L} programındaki ${gItems.length} dil bilgisi konusu, sırasıyla. Her dersin tam anlatımı, sık yapılan hatalar ve mini sınavı uygulamada.` : `The ${gItems.length} grammar points of Ronin Gakuen's ${L} course, in order. Each lesson's full explanation, common mistakes and mini quiz are in the app.`,
        body: `${levelNav(lang, L)}<ol class="gram">${items}</ol>${cta(lang, x.app.gram)}`,
        ld: lr(`JLPT ${L} ${lang === 'tr' ? 'dil bilgisi' : 'grammar'}`, 'Grammar reference')
      }), '0.8', x.gram.some(g => g.en) ? url(other, L, 'gram') : '');

      // konu başına sayfa (16 Ara): "〜ようになる anlamı" gibi aramalar tek konuluk sayfa ister
      const isEn = lang === 'en', pick = a => (isEn ? a[1] : a[0]) || '';
      gItems.forEach((g, gi) => {
        const ttl = isEn ? g.en : g.tr, gp = url(lang, L, 'gram') + g.slug + '/';
        const hasOther = !!(isEn ? g.tr : g.en), op = url(other, L, 'gram') + g.slug + '/';
        const d = isEn ? g.den : g.dtr;
        let b = levelNav(lang, L);
        if (g.form) b += `<p class="form" lang="ja">${esc(g.form)}</p>`;
        if (d) b += `<p><b>${t.goal}:</b> ${esc(d)}</p>`;
        if (g.exp && pick(g.exp)) b += `<h2>${t.explain}</h2><p>${fmt(pick(g.exp))}</p>`;
        if (g.secs) g.secs.filter(x => pick(x.t)).forEach(x => { b += `<h2>${esc(pick(x.h))}</h2><p>${fmt(pick(x.t))}</p>`; });
        const exs = (g.exs || []).filter(x => isEn ? x.en : x.tr);
        if (exs.length) b += `<h2>${t.examples}</h2><ul class="exs">${exs.map(x => `<li><span lang="ja">${ruby(x.jp)}</span><br><small class="muted">${esc(isEn ? x.en : x.tr)}</small></li>`).join('')}</ul>`;
        const mis = (g.mis || []).map(pick).filter(Boolean);
        if (mis.length) b += `<h2>${t.mistakes}</h2><ul>${mis.map(m => `<li>${fmt(m)}</li>`).join('')}</ul>`;
        if (g.cmp && pick(g.cmp)) b += `<h2>${t.compare}</h2><p>${fmt(pick(g.cmp))}</p>`;
        const pv = gItems[gi - 1], nx = gItems[gi + 1];
        b += `<nav class="pager pn">${pv ? `<a href="${url(lang, L, 'gram')}${pv.slug}/">← ${t.prevT}</a>` : ''}<a href="${url(lang, L, 'gram')}">${t.back}</a>${nx ? `<a href="${url(lang, L, 'gram')}${nx.slug}/">${t.nextT} →</a>` : ''}</nav>`;
        b += cta(lang, g.app);
        const firstEx = exs[0];
        put(gp, page({
          lang, path: gp, alt: hasOther ? op : '',
          title: (x => [...x].length <= 60 ? x : (y => [...y].length <= 60 ? y : y.replace(/ · JLPT N\d (dil bilgisi|grammar)$/, ''))(x.replace(/ · Ronin Gakuen$/, '')))(isEn ? `${plain(ttl)} · JLPT ${L} grammar · Ronin Gakuen` : `${plain(ttl)} · JLPT ${L} dil bilgisi · Ronin Gakuen`),
          desc: (d ? d + '. ' : '') + (firstEx ? `${plain(firstEx.jp)} = ${isEn ? firstEx.en : firstEx.tr}` : ''),
          crumbs: [...crumbsL, [isEn ? 'Grammar' : 'Dil bilgisi', url(lang, L, 'gram')], [plain(ttl), gp]],
          h1: plain(ttl),
          lead: isEn ? `A JLPT ${L} grammar point from Ronin Gakuen's ${L} course, with explanation and example sentences.` : `Ronin Gakuen'in ${L} programından bir JLPT ${L} dil bilgisi konusu: Türkçe açıklama ve örnek cümleler.`,
          body: b,
          ld: lr(plain(ttl), 'Grammar lesson')
        }), '0.6', hasOther ? op : '');
      });
    }

    // tema sayfası içerikleri (yukarıda hesaplanan topics dizisi)
    topics.forEach(tp => {
      const tpPath = topicPath(lang, tp.slug), tpAlt = topicPath(other, lang === 'tr' ? N5CATS_EN[tp.code][1] : N5CATS_SLUG[tp.code]);
      const rowsT = tp.words.map(v => {
        const m = lang === 'tr' ? v.tr : v.en, exT = lang === 'tr' ? v.extr : (v.exen || '');
        return `<tr><td class="jp" lang="ja"><a href="${enc(wordPath(lang, v.w))}">${esc(v.w)}</a></td><td lang="ja">${esc(v.w === v.r ? '' : v.r)}</td><td>${esc(m)}</td><td>${v.ex ? `<span lang="ja">${ruby(v.ex)}</span>${exT ? `<br><small class="muted">${esc(exT)}</small>` : ''}` : ''}</td></tr>`;
      }).join('');
      const nameLo = tp.name.toLowerCase();
      put(tpPath, page({
        lang, path: tpPath, alt: tpAlt,
        title: lang === 'tr' ? `JLPT N5 ${nameLo} kelimeleri: ${tp.words.length} kelime · Ronin Gakuen` : `JLPT N5 ${nameLo} vocabulary: ${tp.words.length} words · Ronin Gakuen`,
        desc: lang === 'tr' ? `JLPT N5 "${tp.name}" temasındaki ${tp.words.length} kelime: okunuş, Türkçe anlam ve örnek cümle. ${tp.words.slice(0, 6).map(v => v.w).join('、')} …` : `${tp.words.length} JLPT N5 words about ${nameLo}: reading, meaning and an example sentence. ${tp.words.slice(0, 6).map(v => v.w).join('、')} …`,
        crumbs: [...crumbsL, [lang === 'tr' ? 'Kelime' : 'Vocabulary', url(lang, L, 'vocab')], [tp.name, tpPath]],
        h1: `JLPT N5: ${tp.name}`,
        lead: lang === 'tr' ? `"${tp.name}" temasındaki ${tp.words.length} JLPT N5 kelimesi. Uygulamada bu kelimeleri kartlarla, sesli ve aralıklı tekrarla çalışabilirsin.` : `${tp.words.length} JLPT N5 words about ${nameLo}. In the app you can study them with flashcards, audio and spaced repetition.`,
        body: `${levelNav(lang, L)}<table class="vocab"><thead><tr><th>${t.word}</th><th>${t.reading}</th><th>${t.meaning}</th><th>${t.example}</th></tr></thead><tbody>${rowsT}</tbody></table>${cta(lang, x.app.vocab)}<h2>${lang === 'tr' ? 'Diğer temalar' : 'Other topics'}</h2>${topicsNav}`,
        ld: lr(`JLPT N5 ${tp.name}`, 'Vocabulary list')
      }), '0.6', tpAlt);
    });
  }
}

/* ---------- tekil kanji sayfaları (21 Ara): "食 anlamı" gibi aramalar her kanji için ayrı sayfa ister ---------- */
const levelApp = Object.fromEntries(LEVELS.map(x => [x.L, x.app]));
const KANJI = new Map(); // kanji → { on, kun, tr, en, st, level } (ilk görüldüğü seviye tutulur)
for (const x of LEVELS) for (const k of x.kanji) if (!KANJI.has(k.k)) KANJI.set(k.k, { ...k, level: x.L });
const KANJI_WORDS = new Map(); // kanji → en çok 8 örnek kelime (kelime listelerinden, bu kanjiyi içeren)
for (const x of LEVELS) for (const v of x.vocab) {
  for (const c of new Set([...v.w])) {
    if (!KANJI.has(c) || v.w.length < 2) continue;
    const arr = KANJI_WORDS.get(c) || [];
    if (arr.length < 8 && !arr.some(e => e.w === v.w)) arr.push({ w: v.w, r: v.r, tr: v.tr, en: v.en });
    KANJI_WORDS.set(c, arr);
  }
}
const kanjiChars = [...KANJI.keys()];
for (const lang of ['tr', 'en']) {
  const t = T[lang];
  const kp = ch => lang === 'tr' ? `/kanji/${ch}/` : `/en/kanji/${ch}/`;
  kanjiChars.forEach((ch, i) => {
    const k = KANJI.get(ch), words = KANJI_WORDS.get(ch) || [];
    const p = kp(ch), alt = lang === 'tr' ? `/en/kanji/${ch}/` : `/kanji/${ch}/`;
    const mean = (lang === 'tr' ? k.tr : k.en) || '—';
    const levelKanjiPath = url(lang, k.level, 'kanji');
    const wordsBody = words.length ? `<h2>${lang === 'tr' ? 'Bu kanjiyi içeren kelimeler' : 'Words with this kanji'}</h2><table class="vocab"><thead><tr><th>${t.word}</th><th>${t.reading}</th><th>${t.meaning}</th></tr></thead><tbody>${words.map(w => `<tr><td class="jp" lang="ja"><a href="${enc(wordPath(lang, w.w))}">${esc(w.w)}</a></td><td lang="ja">${esc(w.r)}</td><td>${esc(lang === 'tr' ? w.tr : w.en)}</td></tr>`).join('')}</tbody></table>` : '';
    const prev = kanjiChars[i - 1], next = kanjiChars[i + 1];
    const nav = `<nav class="pager pn">${prev ? `<a href="${enc(kp(prev))}">← ${prev}</a>` : ''}<a href="${levelKanjiPath}">${lang === 'tr' ? `Tüm JLPT ${k.level} kanjileri` : `All JLPT ${k.level} kanji`}</a>${next ? `<a href="${enc(kp(next))}">${next} →</a>` : ''}</nav>`;
    putThin(p, page({
      lang, path: p, alt, noindex: true,
      title: lang === 'tr' ? `${ch} kanjisi: anlamı ve okunuşu (JLPT ${k.level}) · Ronin Gakuen` : `${ch} kanji: meaning and readings (JLPT ${k.level}) · Ronin Gakuen`,
      desc: lang === 'tr' ? `${ch} kanjisinin anlamı: ${mean}. On okunuşu ${k.on.join('、') || '—'}, kun okunuşu ${k.kun.join('、') || '—'}, ${k.st || '?'} çizgi. JLPT ${k.level} listesinde.` : `${ch} kanji meaning: ${mean}. On reading ${k.on.join('、') || '—'}, kun reading ${k.kun.join('、') || '—'}, ${k.st || '?'} strokes. Part of the JLPT ${k.level} list.`,
      crumbs: [['Ronin Gakuen', '/'], [lang === 'tr' ? 'Kanji' : 'Kanji', levelKanjiPath], [ch, p]],
      h1: lang === 'tr' ? `${ch} kanjisi` : `Kanji ${ch}`,
      lead: lang === 'tr' ? `<b class="jp" lang="ja" style="font-size:1.4em">${ch}</b> kanjisi JLPT ${k.level} listesinde. Anlamı: <b>${esc(mean)}</b>.` : `<b class="jp" lang="ja" style="font-size:1.4em">${ch}</b> is part of the JLPT ${k.level} kanji list. Meaning: <b>${esc(mean)}</b>.`,
      body: `<table class="kanji"><tbody><tr><th scope="row">${t.on}</th><td lang="ja">${esc(k.on.join('、')) || '—'}</td></tr><tr><th scope="row">${t.kun}</th><td lang="ja">${esc(k.kun.join('、')) || '—'}</td></tr><tr><th scope="row">${t.meaning}</th><td>${esc(mean)}</td></tr><tr><th scope="row">${t.strokes}</th><td>${k.st || '—'}</td></tr></tbody></table>${wordsBody}${cta(lang, levelApp[k.level].kanji)}${nav}`,
      ld: { '@type': 'DefinedTerm', name: ch, description: mean, inDefinedTermSet: SITE + levelKanjiPath, inLanguage: lang }
    }), alt);
  });
}

/* ---------- tekil kelime (sözlük) sayfaları (21 Ara): "[kelime] ne demek" gibi aramalar ---------- */
const LEVEL_ORDER = { N5: 0, N4: 1, N3: 2, N2: 3, N1: 4 };
const WORDS = new Map(); // kelime → [{level, r, tr, en, ctr, ex, extr, exen}] (bir kelime birden fazla seviyede farklı okunuşla geçebilir)
for (const x of LEVELS) for (const v of x.vocab) {
  const arr = WORDS.get(v.w) || [];
  arr.push({ level: x.L, r: v.r, tr: v.tr, en: v.en, ctr: v.ctr, ex: v.ex, extr: v.extr, exen: v.exen });
  WORDS.set(v.w, arr);
}
const wordChars = [...WORDS.keys()].sort((a, b) => a.localeCompare(b, 'ja'));
for (const lang of ['tr', 'en']) {
  const t = T[lang], other = lang === 'tr' ? 'en' : 'tr';
  wordChars.forEach((w, i) => {
    const entries = WORDS.get(w).slice().sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
    const p = wordPath(lang, w), alt = wordPath(other, w);
    const levels = [...new Set(entries.map(e => e.level))];
    const mainMean = (lang === 'tr' ? entries[0].tr : entries[0].en) || '—';
    const entriesBody = entries.map(e => {
      const m = lang === 'tr' ? e.tr : e.en, exT = lang === 'tr' ? e.extr : (e.exen || '');
      return `<div class="entry"><p><b lang="ja">${esc(e.r)}</b> <span class="muted">· JLPT ${e.level}</span></p><p>${esc(m)}${lang === 'tr' && e.ctr ? ` <small class="muted">(${esc(e.ctr)})</small>` : ''}</p>${e.ex ? `<p class="ex"><span lang="ja">${ruby(e.ex)}</span>${exT ? `<br><small class="muted">${esc(exT)}</small>` : ''}</p>` : ''}<p><a href="${url(lang, e.level, 'vocab')}">${lang === 'tr' ? `Tüm JLPT ${e.level} kelimeleri` : `All JLPT ${e.level} words`}</a></p></div>`;
    }).join('');
    const kchars = [...new Set([...w])].filter(c => KANJI.has(c));
    const kanjiBody = kchars.length ? `<h2>${lang === 'tr' ? 'Kanji dökümü' : 'Kanji breakdown'}</h2><ul class="kbreak">${kchars.map(c => `<li><a href="${enc(kanjiPath(lang, c))}" lang="ja">${esc(c)}</a> — ${esc((lang === 'tr' ? KANJI.get(c).tr : KANJI.get(c).en) || '—')}</li>`).join('')}</ul>` : '';
    const prev = wordChars[i - 1], next = wordChars[i + 1];
    const nav = `<nav class="pager pn">${prev ? `<a href="${enc(wordPath(lang, prev))}" lang="ja">← ${prev}</a>` : ''}<a href="${DICT_T[lang].hub}">${DICT_T[lang].name}</a>${next ? `<a href="${enc(wordPath(lang, next))}" lang="ja">${next} →</a>` : ''}</nav>`;
    putThin(p, page({
      lang, path: p, alt, noindex: true,
      title: lang === 'tr' ? `${w} ne demek? Anlamı ve okunuşu (JLPT ${levels.join('/')}) · Ronin Gakuen` : `${w} meaning in Japanese (JLPT ${levels.join('/')}) · Ronin Gakuen`,
      desc: lang === 'tr' ? `${w} kelimesinin anlamı: ${mainMean}. Okunuşu ${entries[0].r}. JLPT ${levels.join(', ')} listesinde.` : `${w} meaning: ${mainMean}. Reading: ${entries[0].r}. Part of the JLPT ${levels.join(', ')} list.`,
      crumbs: [['Ronin Gakuen', '/'], [DICT_T[lang].name, DICT_T[lang].hub], [w, p]],
      h1: lang === 'tr' ? `${w}: ne demek?` : `${w}: meaning`,
      lead: lang === 'tr' ? `<b class="jp" lang="ja" style="font-size:1.4em">${esc(w)}</b> JLPT ${levels.join('/')} kelime listesinde. Anlamı: <b>${esc(mainMean)}</b>.` : `<b class="jp" lang="ja" style="font-size:1.4em">${esc(w)}</b> is in the JLPT ${levels.join('/')} word list. Meaning: <b>${esc(mainMean)}</b>.`,
      body: `${entriesBody}${kanjiBody}${cta(lang, levelApp[entries[0].level].vocab)}${nav}`,
      ld: { '@type': 'DefinedTerm', name: w, description: mainMean, inDefinedTermSet: SITE + DICT_T[lang].hub, inLanguage: lang }
    }), alt);
  });
}
for (const lang of ['tr', 'en']) {
  const other = lang === 'tr' ? 'en' : 'tr', hubPath = DICT_T[lang].hub, hubAlt = DICT_T[other].hub;
  const levelLinks = LEVELS.map(x => `<li><a href="${url(lang, x.L, 'vocab')}"><b>${x.vocab.length}</b> JLPT ${x.L}</a></li>`).join('');
  put(hubPath, page({
    lang, path: hubPath, alt: hubAlt,
    title: lang === 'tr' ? `Japonca-Türkçe sözlük: ${wordChars.length} kelime · Ronin Gakuen` : `Japanese dictionary: ${wordChars.length} words · Ronin Gakuen`,
    desc: lang === 'tr' ? `JLPT N5-N1 programındaki ${wordChars.length} Japonca kelimenin okunuşu, Türkçe anlamı ve örnek cümlesi. Ücretsiz.` : `Readings, meanings and example sentences for ${wordChars.length} Japanese words from the JLPT N5-N1 course. Free.`,
    crumbs: [['Ronin Gakuen', '/'], [DICT_T[lang].name, hubPath]],
    h1: DICT_T[lang].name,
    lead: lang === 'tr' ? `Ronin Gakuen'in JLPT N5-N1 programındaki ${wordChars.length} kelimenin sözlüğü. Bir kelimeyi aratmak için Google'da "[kelime] roningakuen" yazabilirsin; aşağıdan seviyeye göre de göz atabilirsin.` : `A dictionary of the ${wordChars.length} words in Ronin Gakuen's JLPT N5-N1 course. Browse by level below.`,
    body: `<ul class="cards">${levelLinks}</ul><p>${lang === 'tr' ? 'JLPT listesinde olmayan, günlük hayatta sık geçen kelimeleri mi arıyorsun?' : 'Looking for common everyday words that are not on a JLPT list?'} <a href="${lang === 'tr' ? '/sozluk/sik-kullanilan/' : '/en/dictionary/common/'}">${lang === 'tr' ? 'Doğal Japonca sözlüğüne bak' : 'See the Natural Japanese dictionary'}</a></p>${cta(lang, '#vocab')}`,
    ld: { '@type': 'DefinedTermSet', name: DICT_T[lang].name, inLanguage: lang, url: SITE + hubPath }
  }), '0.7', hubAlt);
}

/* ---------- Doğal Japonca sözlüğü (21 Ara, emir'in isteğiyle): JLPT listesinde olmayan ama sık kullanılan kelimeler de
   dışarı (Google) açılsın. data/dict/jm-0/1/2.json = sıklığa göre en sık 30.000 kelime (JMdict + Langle sıklık verisi,
   bkz. data/dict/README.md), tr.json = JMdict kimliğine göre Türkçe anlam, ex.json = bir kısmı için örnek cümle.
   ~6.650'si zaten JLPT listesinde olup /sozluk/ sayfası var; burada yalnız geri kalanı için sayfa üretilir. */
const NAT_RAW = ['jm-0', 'jm-1', 'jm-2'].flatMap(f => JSON.parse(fs.readFileSync(path.join(ROOT, `data/dict/${f}.json`), 'utf8')));
const NAT_TR = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/dict/tr.json'), 'utf8'));
const NAT_EX = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/dict/ex.json'), 'utf8'));
const POS_T = { n: ['isim', 'noun'], v: ['fiil', 'verb'], adj: ['sıfat', 'adjective'], adv: ['zarf', 'adverb'], prt: ['edat', 'particle'], conj: ['bağlaç', 'conjunction'], int: ['ünlem', 'interjection'], pron: ['zamir', 'pronoun'], pref: ['önek', 'prefix'], suf: ['sonek', 'suffix'] };
// js/perks.js'teki RUDE/RUDE_JP ile aynı: kaba/argo/aşağılayıcı etiketli kelimeler herkese açık sayfaya hiç girmesin.
const RUDE_JP = new Set(['くそ', '糞', 'クソ', 'ちくしょう', '畜生', 'おっぱい', '変態', 'エロ', '淫乱', 'レズ', 'ホモ', 'ちんちん', 'まんこ', 'ちんぽ']);
const RUDE = /\((?:[^)]*\b)?(kaba|argo|aşağılayıcı|ayrımcı|hakaret|küfür|müstehcen)|\b(seks|penis|vajina|genelev|fahişe|cinsel|bok|kahretsin|sapık|erotik|lezbiyen)/i;
// Cloudflare Workers Paid planı tek yayında en fazla 100.000 dosyaya izin veriyor (bkz. wrangler.jsonc üstü); ses dosyaları
// (~39.000) ve mevcut JLPT sayfaları (~21.000) zaten bu sınıra yaklaştığından, tüm 23.350 kelime yerine en sık kullanılan
// 12.000'i (frekans sırasına göre, en değerlisi) sayfalandırılır. Kalan alan başka ihtiyaçlara (yeni ses, yeni özellik) kalsın.
const NAT_CAP = 12000;
const NAT = NAT_RAW
  .filter(e => !WORDS.has(e[0]) && !RUDE_JP.has(e[0]) && !BAD.test(e[3]) && !RUDE.test(NAT_TR[e[6]] || ''))
  .map(e => ({ w: e[0], r: e[2], en: e[3], pos: e[4], rank: e[5], seq: e[6], tr: NAT_TR[e[6]] || '' }))
  .sort((a, b) => a.rank - b.rank)
  .slice(0, NAT_CAP);
const NAT_PP = 250, NAT_PAGES = Math.ceil(NAT.length / NAT_PP);
const natPath = (lang, n) => (lang === 'tr' ? '/sozluk/sik-kullanilan/' : '/en/dictionary/common/') + (n > 1 ? n + '/' : '');
const natPager = (lang, n) => {
  if (NAT_PAGES < 2) return '';
  const set = new Set([1, NAT_PAGES, n, n - 1, n + 1, n - 2, n + 2].filter(i => i >= 1 && i <= NAT_PAGES));
  const list = [...set].sort((a, b) => a - b);
  let html = '', prevI = 0;
  for (const i of list) { if (i - prevI > 1) html += '<span aria-hidden="true">…</span>'; html += i === n ? `<span aria-current="page">${i}</span>` : `<a href="${natPath(lang, i)}">${i}</a>`; prevI = i; }
  return `<nav class="pager" aria-label="${T[lang].page}">${html}</nav>`;
};
for (const lang of ['tr', 'en']) {
  const t = T[lang], other = lang === 'tr' ? 'en' : 'tr';
  NAT.forEach((v, i) => {
    const m = lang === 'tr' ? (v.tr || '—') : cleanMean(v.en), pos = POS_T[v.pos] ? (lang === 'tr' ? POS_T[v.pos][0] : POS_T[v.pos][1]) : '';
    const ex = NAT_EX[v.seq], exOk = ex && okEx({ ex: ex[0], extr: ex[1], exen: ex[2] });
    const exBody = exOk ? `<p class="ex"><span lang="ja">${ruby(ex[0])}</span><br><small class="muted">${esc(lang === 'tr' ? ex[1] : (ex[2] || ex[1]))}</small></p>` : '';
    const kchars = [...new Set([...v.w])].filter(c => KANJI.has(c));
    const kanjiBody = kchars.length ? `<h2>${lang === 'tr' ? 'Kanji dökümü' : 'Kanji breakdown'}</h2><ul class="kbreak">${kchars.map(c => `<li><a href="${enc(kanjiPath(lang, c))}" lang="ja">${esc(c)}</a> — ${esc((lang === 'tr' ? KANJI.get(c).tr : KANJI.get(c).en) || '—')}</li>`).join('')}</ul>` : '';
    const prev = NAT[i - 1], next = NAT[i + 1];
    const nav = `<nav class="pager pn">${prev ? `<a href="${enc(wordPath(lang, prev.w))}" lang="ja">← ${prev.w}</a>` : ''}<a href="${natPath(lang, 1)}">${lang === 'tr' ? 'Doğal Japonca sözlüğü' : 'Natural Japanese dictionary'}</a>${next ? `<a href="${enc(wordPath(lang, next.w))}" lang="ja">${next.w} →</a>` : ''}</nav>`;
    const p = wordPath(lang, v.w), alt = wordPath(other, v.w);
    putThin(p, page({
      lang, path: p, alt, noindex: true,
      title: lang === 'tr' ? `${v.w} ne demek? Anlamı ve okunuşu · Ronin Gakuen` : `${v.w} meaning in Japanese · Ronin Gakuen`,
      desc: lang === 'tr' ? `${v.w} kelimesinin anlamı: ${m}. Okunuşu ${v.r}. JLPT listesinde değil, günlük Japoncada sık kullanılır (sıklık sırası ${v.rank}/30.000).` : `${v.w} meaning: ${m}. Reading: ${v.r}. Not on the JLPT lists, but common in everyday Japanese (frequency rank ${v.rank}/30,000).`,
      crumbs: [['Ronin Gakuen', '/'], [DICT_T[lang].name, DICT_T[lang].hub], [lang === 'tr' ? 'Sık kullanılan' : 'Common', natPath(lang, 1)], [v.w, p]],
      h1: lang === 'tr' ? `${v.w}: ne demek?` : `${v.w}: meaning`,
      lead: lang === 'tr' ? `<b class="jp" lang="ja" style="font-size:1.4em">${esc(v.w)}</b>${pos ? ` <span class="muted">(${esc(pos)})</span>` : ''} anlamı: <b>${esc(m)}</b>. Okunuşu: <span lang="ja">${esc(v.r)}</span>.` : `<b class="jp" lang="ja" style="font-size:1.4em">${esc(v.w)}</b>${pos ? ` <span class="muted">(${esc(pos)})</span>` : ''} means <b>${esc(m)}</b>. Reading: <span lang="ja">${esc(v.r)}</span>.`,
      body: `<p>${lang === 'tr' ? `JLPT N5-N1 listesinde yok; günlük Japoncada sıklık sırası ${v.rank}/30.000.` : `Not on the JLPT N5-N1 lists; frequency rank ${v.rank} out of 30,000 in everyday Japanese.`}</p>${exBody}${kanjiBody}${nav}`,
      ld: { '@type': 'DefinedTerm', name: v.w, description: m, inDefinedTermSet: SITE + natPath(lang, 1), inLanguage: lang }
    }), alt);
  });
  for (let n = 1; n <= NAT_PAGES; n++) {
    const part = NAT.slice((n - 1) * NAT_PP, n * NAT_PP);
    const from = (n - 1) * NAT_PP + 1, to = from + part.length - 1;
    const rows = part.map(v => {
      const m = lang === 'tr' ? (v.tr || '—') : cleanMean(v.en);
      return `<tr><td class="jp" lang="ja"><a href="${enc(wordPath(lang, v.w))}">${esc(v.w)}</a></td><td lang="ja">${esc(v.w === v.r ? '' : v.r)}</td><td>${esc(m)}</td><td class="num">${v.rank}</td></tr>`;
    }).join('');
    const pTitle = NAT_PAGES > 1 ? ` (${from}–${to})` : '';
    const p = natPath(lang, n), alt = natPath(other, n);
    put(p, page({
      lang, path: p, alt,
      title: lang === 'tr' ? `Doğal Japonca: en sık kullanılan kelimeler${pTitle} · Ronin Gakuen` : `Natural Japanese: most common words${pTitle} · Ronin Gakuen`,
      desc: lang === 'tr' ? `JLPT listesinde olmayan, günlük Japoncada en sık geçen ${NAT.length} kelime, sıklık sırasına göre${pTitle}. Türkçe anlam ve okunuşla, ücretsiz.` : `${NAT.length} of the most common everyday Japanese words not on a JLPT list, by frequency rank${pTitle}. With meanings and readings, free.`,
      crumbs: [['Ronin Gakuen', '/'], [DICT_T[lang].name, DICT_T[lang].hub], [lang === 'tr' ? 'Sık kullanılan' : 'Common', natPath(lang, 1)], ...(n > 1 ? [[`${t.page} ${n}`, p]] : [])],
      h1: lang === 'tr' ? `Doğal Japonca: en sık kullanılan kelimeler${pTitle}` : `Natural Japanese: most common words${pTitle}`,
      lead: lang === 'tr' ? `JLPT N5-N1 listelerinde olmayan ama günlük Japoncada sık geçen ${NAT.length} kelimeden ${from}–${to} arası, sıklık sırasına göre. Bu kelimeler Ronin Gakuen'in uygulama içi "Doğal Japonca" kütüphanesinde de var.` : `Words ${from}–${to} of the ${NAT.length} common everyday Japanese words not on the JLPT N5-N1 lists, ordered by frequency. These words are also in Ronin Gakuen's in-app Natural Japanese library.`,
      body: `${natPager(lang, n)}<table class="vocab"><thead><tr><th>${t.word}</th><th>${t.reading}</th><th>${t.meaning}</th><th>#</th></tr></thead><tbody>${rows}</tbody></table>${natPager(lang, n)}${cta(lang, '#natural')}`,
      ld: { '@type': 'DefinedTermSet', name: lang === 'tr' ? 'Doğal Japonca sözlüğü' : 'Natural Japanese dictionary', inLanguage: lang, url: SITE + p }
    }), n === 1 ? '0.6' : '0.4', alt);
  }
}

/* ---------- hiragana ve katakana tabloları (16 Ara) ---------- */
// En çok aranan başlangıç konusu ("hiragana tablosu", "hiragana chart"). Tablolar uygulamadaki kana verisinden gelir.
const KANA_T = {
  tr: { h: { name: 'Hiragana', path: '/hiragana/', title: 'Hiragana tablosu: 46 harf, okunuşları ve öğrenme sırası · Ronin Gakuen',
      desc: 'Hiragana tablosu: 46 temel harf, dakuten (が, ざ…) ve birleşik sesler (きゃ…) Latin harfli okunuşlarıyla. Nereden başlanır, benzer harfler ve ücretsiz alıştırma.',
      lead: 'Hiragana, Japoncanın temel hece alfabesidir: Japonca kelimeler, ekler ve kanjinin okunuşu bu harflerle yazılır. <b>46 temel harf</b> vardır; her biri bir heceyi gösterir (か = ka). Japonca öğrenmeye hiraganayla başlanır, düzenli çalışan çoğu kişi birkaç haftada okuyabilir hâle gelir.',
      tips: ['Satır satır öğren: önce あ satırı (a i u e o), sonra か, さ… Her satır bir ünsüz + beş ünlüdür.', 'Ünlüler Türkçedeki gibi okunur; u biraz daha kısa ve dudak yuvarlanmadan söylenir.', 'Okurken çalış: her harfi gördüğünde sesini yüksek sesle söyle. Yazma çizgi sırasıyla birlikte öğrenilirse akılda kalır.', 'Karışan çiftlere dikkat: ぬ/め, ね/れ/わ, は/ほ, さ/ち, る/ろ, い/り.'] },
    k: { name: 'Katakana', path: '/katakana/', title: 'Katakana tablosu: 46 harf, okunuşları ve yabancı kelimeler · Ronin Gakuen',
      desc: 'Katakana tablosu: 46 temel harf, dakuten (ガ, ザ…) ve birleşik sesler (キャ…) okunuşlarıyla. Yabancı kelimeler nasıl yazılır, karışan harfler ve ücretsiz alıştırma.',
      lead: 'Katakana, hiraganayla aynı sesleri gösteren ikinci hece alfabesidir. Yabancı kökenli kelimelerde (コーヒー kōhī = kahve, トルコ toruko = Türkiye), yer ve kişi adlarında ve vurguda kullanılır. Hiraganadan sonra öğrenilir; <b>46 temel harf</b> vardır.',
      tips: ['Hiraganayı bitirdikten sonra başla: sesler aynı, yalnız şekiller farklı.', 'Uzun ünlü katakanada çizgiyle (ー) yazılır: コーヒー, ケーキ.', 'Karışan çiftlere dikkat: シ/ツ, ン/ソ, ク/ケ/タ, ウ/ワ/フ, ナ/メ, ユ/コ/ヨ.', 'Kendi adını ve şehrini katakanayla yazmayı dene: アリ (Ali), イスタンブール (İstanbul).'] },
    basic: 'Temel harfler (gojūon)', dak: 'Dakuten ve handakuten (゛ ゜)', yoon: 'Birleşik sesler (yōon)', tipsH: 'Nasıl öğrenilir', other: 'katakana', otherH: 'hiragana' },
  en: { h: { name: 'Hiragana', path: '/en/hiragana/', title: 'Hiragana chart: all 46 characters with romaji · Ronin Gakuen',
      desc: 'Hiragana chart: the 46 basic characters, dakuten (が, ざ…) and combined sounds (きゃ…) with romaji readings. Where to start, look-alike characters and free practice.',
      lead: 'Hiragana is the basic Japanese syllabary: Japanese words, grammatical endings and kanji readings are written with it. There are <b>46 basic characters</b>, each standing for one syllable (か = ka). Learning Japanese starts with hiragana; with regular practice most people can read it within a few weeks.',
      tips: ['Learn it row by row: the あ row (a i u e o) first, then か, さ… Each row is one consonant plus the five vowels.', 'Say each sound out loud when you see it. Learning the stroke order while writing helps it stick.', 'Watch out for look-alikes: ぬ/め, ね/れ/わ, は/ほ, さ/ち, る/ろ, い/り.'] },
    k: { name: 'Katakana', path: '/en/katakana/', title: 'Katakana chart: all 46 characters with romaji · Ronin Gakuen',
      desc: 'Katakana chart: the 46 basic characters, dakuten (ガ, ザ…) and combined sounds (キャ…) with romaji readings. How loanwords are written, look-alike characters and free practice.',
      lead: 'Katakana is the second syllabary, with the same sounds as hiragana. It is used for loanwords (コーヒー kōhī = coffee), foreign names and emphasis. It is learned after hiragana; there are <b>46 basic characters</b>.',
      tips: ['Start once you know hiragana: the sounds are the same, only the shapes differ.', 'Long vowels are written with a dash (ー) in katakana: コーヒー, ケーキ.', 'Watch out for look-alikes: シ/ツ, ン/ソ, ク/ケ/タ, ウ/ワ/フ, ナ/メ, ユ/コ/ヨ.'] },
    basic: 'Basic characters (gojūon)', dak: 'Dakuten and handakuten (゛ ゜)', yoon: 'Combined sounds (yōon)', tipsH: 'How to learn it', other: 'katakana', otherH: 'hiragana' }
};
const kanaGrid = (rows, k, cols = 5) => `<table class="kana"><tbody>${rows.map(([, chs, ros]) => { const r = ros.split(' '); return `<tr>${[...chs].map((c, i) => c === '_' ? '<td></td>' : `<td><span class="kc" lang="ja">${k ? KX.toK(c) : c}</span><span class="kr">${r[i].split('|')[0]}</span></td>`).join('')}${'<td></td>'.repeat(Math.max(0, cols - chs.length))}</tr>`; }).join('')}</tbody></table>`;
const yoonRows = () => KX.YBASE.map(([b, p]) => { const plainY = ['sh', 'ch', 'j'].includes(p); return ['', b + 'ゃ' + b + 'ゅ' + b + 'ょ', ['a', 'u', 'o'].map(v => p + (plainY ? '' : 'y') + v).join(' ')]; });
const yoonGrid = k => `<table class="kana yoon"><tbody>${yoonRows().map(([, chs, ros]) => { const r = ros.split(' '), arr = [...chs]; return `<tr>${[0, 1, 2].map(i => `<td><span class="kc" lang="ja">${k ? KX.toK(arr[i * 2] + arr[i * 2 + 1]) : arr[i * 2] + arr[i * 2 + 1]}</span><span class="kr">${r[i]}</span></td>`).join('')}</tr>`; }).join('')}</tbody></table>`;
for (const lang of ['tr', 'en']) {
  const K = KANA_T[lang], other = lang === 'tr' ? 'en' : 'tr';
  for (const sc of ['h', 'k']) {
    const d = K[sc], k = sc === 'k', o = KANA_T[other][sc], sib = K[k ? 'h' : 'k'];
    const body = `<h2>${K.basic}</h2>${kanaGrid(KX.HROWS, k)}
<h2>${K.dak}</h2>${kanaGrid(KX.DROWS, k)}
<h2>${K.yoon}</h2>${yoonGrid(k)}
<h2>${K.tipsH}</h2><ul>${d.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
<p><a href="${sib.path}">${sib.name} →</a> · <a href="${T[lang].hub}">${T[lang].all}</a></p>${cta(lang, '#kana')}`;
    put(d.path, page({ lang, path: d.path, alt: o.path, title: d.title, desc: d.desc,
      crumbs: [['Ronin Gakuen', '/'], [d.name, d.path]], h1: lang === 'tr' ? `${d.name} tablosu` : `${d.name} chart`, lead: d.lead, body,
      ld: { '@type': 'LearningResource', name: d.name, inLanguage: lang, educationalLevel: 'JLPT N5', learningResourceType: 'Chart', isAccessibleForFree: true, provider: { '@type': 'Organization', name: 'Ronin Gakuen', url: SITE + '/' } }
    }), '0.9', o.path);
  }
}

// lastmod yalnız sayfa gerçekten değiştiyse bugüne çekilir (Google her gün değişen tarihe güvenmez)
// Doğal Japonca sözlüğüyle adres sayısı Google'ın tek sitemap sınırı olan 50.000'i aştığından (21 Ara) eski tekil
// sitemap.xml VE parçalanmış sitemap-N.xml'lerin ikisi de okunur (ilk çalıştırmada eski tekil dosya, sonrakilerde parçalar).
const OLD_MOD = {};
for (const f of fs.readdirSync(ROOT)) {
  if (!/^sitemap(-\d+)?\.xml$/.test(f)) continue;
  for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) OLD_MOD[m[1].replace(SITE, '')] = m[2];
}
const OLD_HTML = {};
for (const [p] of out) { const f = path.join(ROOT, p, 'index.html'); if (fs.existsSync(f)) OLD_HTML[p] = fs.readFileSync(f, 'utf8'); }
const MOD = {};
for (const [p, html] of out) MOD[p] = OLD_HTML[p] === html && OLD_MOD[p] ? OLD_MOD[p] : TODAY;
/* ---------- yaz ---------- */
// eski üretilmiş sayfaları temizle (yalnız bu betiğin klasörleri)
for (const d of ['jlpt', 'en', 'hiragana', 'katakana', 'kanji', 'sozluk']) {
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
const urlset = list => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${list.map(s => `  <url><loc>${SITE}${enc(s.p)}</loc><lastmod>${MOD[s.p] || OLD_MOD[s.p] || TODAY}</lastmod><priority>${s.prio}</priority>${s.alt ? `<xhtml:link rel="alternate" hreflang="${s.p.startsWith('/en/') ? 'en' : 'tr'}" href="${SITE}${enc(s.p)}"/><xhtml:link rel="alternate" hreflang="${s.p.startsWith('/en/') ? 'tr' : 'en'}" href="${SITE}${enc(s.alt)}"/>` : ''}</url>`).join('\n')}
</urlset>
`;
// Google tek sitemap dosyasında en fazla 50.000 adrese izin verir; üstüne çıkınca sitemap.xml bir dizin (sitemapindex)
// olur ve gerçek adresler sitemap-1.xml, sitemap-2.xml… dosyalarına bölünür (robots.txt hâlâ yalnız /sitemap.xml'e bakar).
const SHARD = 45000;
for (const f of fs.readdirSync(ROOT)) if (/^sitemap(-\d+)?\.xml$/.test(f)) fs.rmSync(path.join(ROOT, f));
if (sm.length <= SHARD) {
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), urlset(sm));
} else {
  const shards = []; for (let i = 0; i < sm.length; i += SHARD) shards.push(sm.slice(i, i + SHARD));
  shards.forEach((shard, i) => fs.writeFileSync(path.join(ROOT, `sitemap-${i + 1}.xml`), urlset(shard)));
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${shards.map((_, i) => `  <sitemap><loc>${SITE}/sitemap-${i + 1}.xml</loc><lastmod>${TODAY}</lastmod></sitemap>`).join('\n')}
</sitemapindex>
`);
}
console.log(`${out.size} sayfa yazıldı (${(bytes / 1048576).toFixed(1)} MB), sitemap: ${sm.length} adres${sm.length > SHARD ? ` (${Math.ceil(sm.length / SHARD)} parça)` : ''}`);
