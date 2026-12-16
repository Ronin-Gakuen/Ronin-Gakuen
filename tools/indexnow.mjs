// IndexNow: Bing (ve Yandex, Seznam, Naver) değişen sayfaları anında öğrensin diye URL bildirir.
// Kullanım:
//   node tools/indexnow.mjs --all                 → sitemap.xml'deki bütün adresler
//   node tools/indexnow.mjs jlpt/n5/index.html …  → yalnız değişen dosyaların adresleri
//   --dry  → göndermeden listeyi yazdırır
// Anahtar, kök dizindeki 32 karakterlik <anahtar>.txt dosyasıdır (dosya adı = içerik).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HOST = 'roningakuen.app';
const BASE = `https://${HOST}/`;
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const all = args.includes('--all');
const files = args.filter(a => !a.startsWith('--'));

const keyFile = fs.readdirSync(ROOT).find(f => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.error('IndexNow anahtar dosyası bulunamadı'); process.exit(1); }
const key = keyFile.slice(0, -4);

// Yalnız arama motorlarına açık sayfalar (site haritasındakiler) bildirilir.
const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const inSitemap = new Set([...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));

export function fileToUrl(f) {
  f = f.replace(/\\/g, '/').replace(/^\.\//, '');
  if (f === 'index.html') return BASE;
  if (/\/index\.html$/.test(f)) return BASE + f.slice(0, -'index.html'.length);
  if (/\.html$/.test(f)) return BASE + f.replace(/\.html$/, '');
  return null;
}

let urls = all ? [...inSitemap] : files.map(fileToUrl).filter(u => u && inSitemap.has(u));
urls = [...new Set(urls)];
if (!urls.length) { console.log('Bildirilecek adres yok.'); process.exit(0); }
console.log(`${urls.length} adres bildiriliyor`);
if (dry) { console.log(urls.join('\n')); process.exit(0); }

// Bir istekte en fazla 10.000 adres.
for (let i = 0; i < urls.length; i += 10000) {
  const body = { host: HOST, key, keyLocation: `${BASE}${keyFile}`, urlList: urls.slice(i, i + 10000) };
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  });
  console.log(`IndexNow yanıtı: ${r.status} ${r.statusText}`);
  // 200 ve 202 başarı; 403 anahtar henüz yayında değil, 422 adresler bu siteye ait değil, 429 çok sık.
  if (![200, 202].includes(r.status)) { console.error(await r.text()); process.exit(1); }
}
