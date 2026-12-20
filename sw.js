/* Ronin Gakuen — çevrimdışı çalışma
   Uygulama dosyaları (.js/.css/sayfa/görsel): bu sürümün önbelleğinde varsa doğrudan oradan (yavaş internette açılış anında);
   yoksa ağdan alınıp saklanır. Yeni yayında CACHE adı değişir: yeni sw.js arka planda tüm dosyaları indirir, bir sonraki
   açılışta yeni sürüm gelir (sürümler hiç karışmaz). JSON dosyaları önce ağdan (ör. audio/index.json sürümsüz güncellenir).
   Ses dosyaları ve seviye verileri: önce önbellek (bir kez inen ses internetsiz çalar). */
const CACHE = 'ronin-gakuen-202612202250';
const AUDIO = 'rg-audio-v1';
// Sözlük verisi (data/dict/*.json, ~4 MB) sürümsüz ayrı önbellekte: her yayında silinmesin, internetsiz de çalışsın
const DICT = 'rg-dict-v1';
const FILES = ["./", "seal.svg", "404.html", "apple-touch-icon.png", "css/ds.css", "js/fonts.js", "css/shell.css", "css/pages.css", "css/gamify.css", "audio/index.json", "data/audiolab.json", "data/i18n-ui.js", "data/i18n.js", "data/l10n/en/common.js", "data/l10n/en/lv-n1.js", "data/l10n/en/lv-n2.js", "data/l10n/en/lv-n3.js", "data/l10n/en/lv-n4.js", "data/l10n/en/n5.js", "data/l10n/en/onkun.js", "data/l10n/en/radicals.js", "data/lv-index.js", "data/lv-mockpool.js", "data/lv-n1-gram.js", "data/lv-n1-listen.js", "data/lv-n1-strokes.js", "data/lv-n1-words.js", "data/lv-n2-gram.js", "data/lv-n2-listen.js", "data/lv-n2-strokes.js", "data/lv-n2-words.js", "data/lv-n3-gram.js", "data/lv-n3-listen.js", "data/lv-n3-strokes.js", "data/lv-n3-words.js", "data/lv-n4-gram.js", "data/lv-n4-listen.js", "data/lv-n4-strokes.js", "data/lv-n4-words.js", "data/n5-exampool.js", "data/n5-kanji.js", "data/n5-kx.js", "data/n5-lessons.js", "data/n5-listening.js", "data/n5-mock.js", "data/n5-plan.js", "data/n5-reading.js", "data/n5-vocab.js", "data/onkun.js", "data/rad-strokes.js", "data/radcomp.js", "data/radicals.js", "data/readings-x.js", "data/readings-x2.js", "data/story.js", "data/strokes.js", "firebase-config.js", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon.svg", "img/av/c-gonbe.webp", "img/av/c-hana.webp", "img/av/c-kage.webp", "img/av/c-karakasa.webp", "img/av/c-kitsunebaba.webp", "img/av/c-kon.webp", "img/av/c-kurogane.webp", "img/av/c-ponta.webp", "img/av/c-sarujii.webp", "img/av/c-usagi.webp", "img/av/c-yuki.webp", "img/av/x-karasu.webp", "img/av/x-kuro.webp", "img/av/x-mochi.webp", "img/av/x-taro.webp", "index.html", "js/account.js", "js/app.js", "js/appcheck.js", "js/audio.js", "js/audiolab.js", "js/boot.js", "js/core.js", "js/dojo.js", "js/engine.js", "js/heroes.js", "js/hub.js", "js/economy.js", "js/learn.js", "js/titles.js", "js/league.js", "js/i18n-dom.js", "js/kanaime.js", "js/kanjiguide.js", "js/l10n.js", "js/levels.js", "js/lvmock.js", "js/lvplan.js", "js/mascot.js", "js/mastery.js", "js/move.js", "js/native.js", "js/motivation.js", "js/path.js", "js/placement.js", "js/plan.js", "js/premium.js", "js/ads.js", "js/community.js", "js/shell.js", "js/doctitle.js", "js/authfirst.js", "js/streak.js", "js/avatars.js", "js/profile.js", "js/readx.js", "js/settings.js", "js/story.js", "js/today.js", "js/ui.js", "js/write.js", "manifest.webmanifest", "privacy.html", "robots.txt", "sitemap.xml", "terms.html", "contact.html", "css/layout.css", "css/nav.css", "js/layout.js", "js/nav.js", "js/feedback.js", "js/guide.js", "css/interiors.css", "js/interiors.js", "js/debuglog.js", "js/devtools.js", "js/fsrs.js", "js/perks.js", "js/update.js", "js/examplan.js", "js/firstweek.js", "js/gramtips.js", "js/remind.js", "js/metrics.js", "js/rate.js", "js/widget.js", "js/friends.js", "css/achieve.css", "img/scene/today-light-sm.webp", "img/scene/today-light.webp", "img/scene/today-dark-sm.webp", "img/scene/today-dark.webp", "img/scene/journey-map.webp", "img/kon/happy.webp", "img/kon/cheer.webp", "img/kon/calm.webp", "img/kon/think.webp", "img/kon/sad.webp", "img/kon/sleep.webp"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// Yerinde yeniden üretilen (düzeltilen) ses dosyaları: önbellekte eski sürümü kalan cihazlarda silinir, bir sonraki çalışta yenisi iner
const STALE_AUDIO = ["008b2c10","00dda13a","018b2da3","038b30c9","03c42bb9","048b325c","058b33ef","068b3582","06e631c5","078b3715","098b3a3b","0d8b4087","0f8b43ad","16152304","17b58742","17c19e51","19c1a177","1b8a8ab2","1bc1a49d","248c1053","2517f440","258c11e6","268c1379","2717f766","2718fab6","278c150c","288c169f","2917fa8c","2918fddc","298c1832","2a21b17e","2a8c19c5","2b190102","2b8c1b58","2c72fa95","2d43120b","2d8c1e7e","2f431531","2f8c21a4","31431857","318c24ca","31d58930","328c265d","33d58c56","35d58f7c","368ffe40","378fffd3","399002f9","3b90061f","3c98eeef","3d900945","3e900ad8","3f8c3ad4","3f900c6b","408c3c67","40900dfe","411171cb","41900f91","42901124","431174f1","438c4120","439012b7","448c42b3","4490144a","458c4446","468c45d9","47117b3d","478c476c","488c48ff","48901a96","498c4a92","49901c29","4b8c4db8","4d8c50de","4f8c5404","538c5a50","548c5be3","558c5d76","568c5f09","569030a0","578c609c","57903233","588c622f","596e8e6f","598c63c2","59903559","59a53bb8","5a8c6555","5a9036ec","5b8c66e8","5b90387f","5ba53ede","5c8c687b","5c903a12","5d8c6a0e","5d903ba5","5e8c6ba1","5e903d38","5f8c6d34","5f903ecb","5fa5452a","608c6ec7","6090405e","618c705a","619041f1","628c71ed","62904384","63904517","63d2b8d1","649046aa","6590483d","65d2bbf7","669049d0","67904b63","67d2bf1d","68904cf6","69904e89","6a90501c","6b9051af","6c905342","6d9054d5","6e905668","6f9057fb","7090598e","70ff3333","71905b21","72905cb4","72ff3659","73905e47","74905fda","7590616d","76009ac4","76ff3ca5","7c469bba","82e2095f","83084dc3","866e0c8b","8708540f","886e0fb1","88e5436f","88f489a7","89085735","8a6e12d7","8b44241a","998c5a4f","9f787bb7","a0a6ef98","a2a6f2be","a2d37a89","a4a6f5e4","a4d37daf","a6d380d5","aa32bf40","ac32c266","ac6cf507","aff0492b","b032c8b2","badb671e","c92e7df9","cc198616","cdd9bddf","ce5b8022","d08ae080","d18ae213","d28ae3a6","d38ae539","d48ae6cc","d4d5f878","d58ae85f","d68ae9f2","d6d5fb9e","d78aeb85","d88aed18","d8d5fec4","d98aeeab","da8af03e","db650cb6","db8af1d1","dc8af364","dd22936b","dd650fdc","dd8af4f7","de8af68a","df651302","df8af81d","e08af9b0","e18afb43","e28afcd6","e3097f60","e38afe69","e40011e0","e48afffc","e48d50d3","e5098286","e58b018f","e68b0322","e68d53f9","e78b04b5","e800182c","e85be1f8","e8eb1c7b","e90988d2","e98b07db","ea001b52","ea5be51e","ea8b096e","ea8d5a45","eb0ad70b","eb8b0b01","ec8b0c94","ed0ada31","ed8b0e27","ee5beb6a","ee8b0fba","ef0add57","ef8b114d","f08b12e0","f18b1473","f28b1606","f38b1799","f48b192c","f58b1abf","f68b1c52","f78b1de5","f88b1f78","f98b210b","fa8b229e","fb8b2431","fc8b25c4","fcdd9aee","fd8b2757","fe8b28ea","fedd9e14","ff8b2a7d"];
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== AUDIO && k !== DICT).map(k => caches.delete(k))))
    .then(() => caches.open(AUDIO)).then(c => c.match('stale-5').then(done => done || c.keys().then(rs => Promise.all(rs.filter(r => STALE_AUDIO.includes(r.url.split('/').pop().replace('.mp3', ''))).map(r => c.delete(r)))).then(() => c.put('stale-5', new Response('1')))))
    .catch(() => { }).then(() => self.clients.claim()));
});
// hatırlatma bildirimine dokununca açık sekmeye geç ya da uygulamayı aç (js/remind.js)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || '#today';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => new URL(x.url).origin === location.origin);
    if (c) { c.navigate ? c.focus().then(w => (w || c).navigate(new URL(go, c.url).href)).catch(() => c.focus()) : c.focus(); return; }
    return self.clients.openWindow('./' + go);
  }));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return; // sunucu istekleri önbelleğe girmez
  if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
    // önce önbellek; yoksa ağdan al ve sakla (çalınan her ses bir dahaki sefere internetsiz çalar)
    e.respondWith(audioResponse(e.request));
    return;
  }
  // 16 Ara 2026: yavaş internette her açılışta ~90 dosyayı sunucuya sormak (304 bile olsa) açılışı uzatıyordu. Bu sürümün
  // önbelleğinde olan dosya doğrudan verilir; CACHE adı her yayında değiştiği için eski ile yeni sürüm karışmaz.
  if (!url.pathname.endsWith('.json')) {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(h => h ? unredirect(h) : fromNet(e, url)).catch(() => fromNet(e, url)));
    return;
  }
  e.respondWith(fromNet(e, url));
});
function fromNet(e, url) {
  // tarayıcı önbelleğini atla, sunucuya sor (ETag ile; değişmediyse küçük 304)
  const net = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(new Request(e.request, { cache: 'no-cache' }));
  // Ağ hata verirse (yayın sırasında 404/5xx ya da bağlantı yok) önbellekteki kopya kullanılır. index.html yedeği yalnız
  // sayfa açılışları içindir: bir .js isteğine HTML dönmek modülü sessizce bozuyordu (ör. A.isLearned tanımsız kalıyordu).
  const cached = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined)).then(unredirect);
  return net.then(r => {
    // Cloudflare "privacy.html" → "/privacy" gibi yönlendirir. Yönlendirilmiş yanıt bir sayfa açılışına verilirse tarayıcı hata
    // sayfası gösterir (gizlilik/kullanım koşulları açılmıyordu): tarayıcıya yönlendirmeyi kendisi izlemesini söyle.
    if (r.redirected && e.request.mode === 'navigate') return Response.redirect(r.url, 302);
    if (r.ok) { const c = r.clone(); caches.open(url.pathname.startsWith('/data/dict/') ? DICT : CACHE).then(x => x.put(e.request, c)); return r; }
    return r.status >= 400 ? cached().then(h => h || r) : r;
  }).catch(() => cached().then(h => h || Response.error()));
}
// Önbellekteki yönlendirilmiş kopya (ör. index.html → /, privacy.html → /privacy) sayfa açılışında hata sayfasına yol açar; gövdesiyle yeniden sar
function unredirect(r) { return r && r.redirected ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }) : r; }
// Ses: önce önbellek. <audio> çoğu tarayıcıda "Range" isteği yollar; iPhone/iPad (Safari) buna 206 (parça) cevabı bekler,
// tam dosya (200) dönersek sesi çalmaz. Bu yüzden dosyanın tamamı alınıp saklanır, istenen parça 206 olarak verilir.
async function audioResponse(req) {
  const c = await caches.open(AUDIO), url = req.url.split('#')[0];
  let hit = await c.match(url);
  if (!hit) {
    let r; try { r = await fetch(url); } catch (err) { return Response.error(); }
    if (!r.ok || r.status !== 200) return r;
    try { await c.put(url, r.clone()); } catch (err) { }
    hit = r;
  }
  const range = req.headers.get('range');
  if (!range) return hit;
  const buf = await hit.arrayBuffer(), size = buf.byteLength, m = /bytes=(\d*)-(\d*)/.exec(range);
  let a = 0, b = size - 1;
  if (m && m[1] !== '') { a = +m[1]; if (m[2] !== '') b = Math.min(+m[2], size - 1); }
  else if (m && m[2] !== '') a = Math.max(0, size - +m[2]);
  if (a >= size || a > b) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(a, b + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}
