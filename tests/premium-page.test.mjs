// js/premium.js'in sayfa HTML'ini (üye değil / hediye Premium / gerçek Play aboneliği) gerçek Firebase olmadan,
// window/document/localStorage'ı elle taklit eden bir vm bağlamında test eder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load(entitlement) {
  const classes = new Set();
  const window = {
    RG_NATIVE: false,
    APP: {
      V: {},
      account: {
        user: entitlement ? { uid: 'u1' } : null,
        store: { get: async () => entitlement && { until: entitlement.until, src: entitlement.src } },
      },
    },
    localStorage: {
      _d: {},
      getItem(k) { return Object.prototype.hasOwnProperty.call(this._d, k) ? this._d[k] : null; },
      setItem(k, v) { this._d[k] = String(v); },
      removeItem(k) { delete this._d[k]; },
    },
    document: { documentElement: { classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) } }, addEventListener: () => { }, hidden: false },
    dispatchEvent: () => { },
    addEventListener: () => { },
    CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d; } },
    setTimeout: () => 0,
  };
  window.APP.T = (tr) => tr; // TR metinle karşılaştır, yeter
  const sandbox = { window, document: window.document, localStorage: window.localStorage, setTimeout: () => 0, CustomEvent: window.CustomEvent };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(new URL('../js/premium.js', import.meta.url), 'utf8'), sandbox);
  return window;
}

test('üye değil: bekleme listesi gösterilir, aktif kart yok', async () => {
  const w = load(null);
  await w.APP.premium.refresh();
  const html = w.APP.V.premium.html();
  assert.match(html, /Çıkınca haberdar et|Giriş yap/);
  assert.doesNotMatch(html, /Premium açık/);
});

test('hediye Premium (src grant): süresiz, "Aboneliği yönet" yok', async () => {
  const w = load({ until: new Date(Date.now() + 1e12).toISOString(), src: 'grant' });
  await w.APP.premium.refresh();
  const html = w.APP.V.premium.html();
  assert.match(html, /Premium açık/);
  assert.match(html, /Süresiz/);
  assert.doesNotMatch(html, /Aboneliği yönet/);
  assert.doesNotMatch(html, /Çıkınca haberdar et/);
});

test('hediye Premium: avantaj kartları da gösterilir (sayfa boş kalmaz)', async () => {
  const w = load({ until: new Date(Date.now() + 1e12).toISOString(), src: 'grant' });
  await w.APP.premium.refresh();
  const html = w.APP.V.premium.html();
  assert.match(html, /Reklamsız öğrenme/);
  assert.match(html, /<h2>/);
  assert.match(html, /<p>/); // js/layout.js'in "premium" tarifi h2'den sonra bir <p> bekliyor
});

test('gerçek Play aboneliği (src play): bitiş tarihi + "Aboneliği yönet" var', async () => {
  const w = load({ until: new Date(Date.now() + 1e9).toISOString(), src: 'play' });
  await w.APP.premium.refresh();
  const html = w.APP.V.premium.html();
  assert.match(html, /Premium açık/);
  assert.match(html, /Aboneliği yönet/);
  assert.doesNotMatch(html, /Süresiz/);
});

test('webAppPromoHtml: satış açıkken yalnız Premium\'u olmayan web ziyaretçisine görünür', async () => {
  const guest = load(null);
  await guest.APP.premium.refresh();
  assert.match(guest.APP.V.premium.html(), /Android uygulamamızdan satın al/);
  for (const ent of [{ until: new Date(Date.now() + 1e12).toISOString(), src: 'grant' }, { until: new Date(Date.now() + 1e9).toISOString(), src: 'play' }]) {
    const w = load(ent);
    await w.APP.premium.refresh();
    assert.doesNotMatch(w.APP.V.premium.html(), /Android uygulamamızdan satın al/, `src=${ent.src}`);
  }
});
