/* Ronin Gakuen — çevrimdışı çalışma
   Uygulama dosyaları: önce ağ, ağ yoksa önbellek (güncellemeler hemen gelir).
   Ses dosyaları ve seviye verileri: önce önbellek (bir kez inen ses internetsiz çalar). */
const CACHE = 'ronin-gakuen-202612100530';
const AUDIO = 'rg-audio-v1';
const FILES = ["./", "404.html", "apple-touch-icon.png", "audio/index.json", "data/audiolab.json", "data/i18n-ui.js", "data/i18n.js", "data/l10n/en/common.js", "data/l10n/en/lv-n1.js", "data/l10n/en/lv-n2.js", "data/l10n/en/lv-n3.js", "data/l10n/en/lv-n4.js", "data/l10n/en/n5.js", "data/l10n/en/onkun.js", "data/l10n/en/radicals.js", "data/lv-index.js", "data/lv-mockpool.js", "data/lv-n1-gram.js", "data/lv-n1-listen.js", "data/lv-n1-strokes.js", "data/lv-n1-words.js", "data/lv-n2-gram.js", "data/lv-n2-listen.js", "data/lv-n2-strokes.js", "data/lv-n2-words.js", "data/lv-n3-gram.js", "data/lv-n3-listen.js", "data/lv-n3-strokes.js", "data/lv-n3-words.js", "data/lv-n4-gram.js", "data/lv-n4-listen.js", "data/lv-n4-strokes.js", "data/lv-n4-words.js", "data/n5-exampool.js", "data/n5-kanji.js", "data/n5-kx.js", "data/n5-lessons.js", "data/n5-listening.js", "data/n5-mock.js", "data/n5-plan.js", "data/n5-reading.js", "data/n5-vocab.js", "data/onkun.js", "data/rad-strokes.js", "data/radcomp.js", "data/radicals.js", "data/readings-x.js", "data/readings-x2.js", "data/story.js", "data/strokes.js", "firebase-config.js", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon.svg", "index.html", "js/account.js", "js/app.js", "js/audio.js", "js/audiolab.js", "js/boot.js", "js/core.js", "js/dojo.js", "js/engine.js", "js/heroes.js", "js/i18n-dom.js", "js/kanaime.js", "js/kanjiguide.js", "js/l10n.js", "js/levels.js", "js/lvmock.js", "js/mascot.js", "js/mastery.js", "js/motivation.js", "js/path.js", "js/placement.js", "js/plan.js", "js/profile.js", "js/readx.js", "js/settings.js", "js/story.js", "js/today.js", "js/ui.js", "js/write.js", "manifest.webmanifest", "privacy.html", "robots.txt", "sitemap.xml", "terms.html"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== AUDIO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
    // önce önbellek; yoksa ağdan al ve sakla (çalınan her ses bir dahaki sefere internetsiz çalar)
    e.respondWith(caches.open(AUDIO).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  // tarayıcı önbelleğini atla, sunucuya sor (ETag ile; değişmediyse küçük 304) → yeni sürüm hemen gelir
  const net = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(new Request(e.request, { cache: 'no-cache' }));
  e.respondWith(net.then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
