// worker/appcheck.js: App Check jetonu doğrulama (kendi ürettiğimiz RSA anahtarıyla, sahte JWKS)
import test from 'node:test';
import assert from 'node:assert/strict';
import { appCheckStatus, appCheckGate } from '../worker/appcheck.js';

const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
const fakeFetch = async () => new Response(JSON.stringify({ keys: [jwk] }));
async function token(claims, kid = 'k1') {
  const head = enc({ alg: 'RS256', typ: 'JWT', kid }), body = enc(claims);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(head + '.' + body));
  return head + '.' + body + '.' + Buffer.from(sig).toString('base64url');
}
const now = Math.floor(Date.now() / 1000);
const good = { iss: 'https://firebaseappcheck.googleapis.com/291623320624', aud: ['projects/291623320624', 'projects/roningakuen'], sub: '1:291623320624:web:x', exp: now + 600, iat: now };
const req = t => new Request('https://roningakuen.app/api/feedback', { method: 'POST', headers: t ? { 'X-Firebase-AppCheck': t } : {} });

test('geçerli jeton: ok', async () => assert.equal(await appCheckStatus(req(await token(good)), {}, fakeFetch), 'ok'));
test('jeton yok: missing', async () => assert.equal(await appCheckStatus(req(''), {}, fakeFetch), 'missing'));
test('süresi geçmiş: invalid', async () => assert.equal(await appCheckStatus(req(await token({ ...good, exp: now - 5 })), {}, fakeFetch), 'invalid'));
test('başka proje: invalid', async () => assert.equal(await appCheckStatus(req(await token({ ...good, aud: ['projects/1'], iss: 'https://firebaseappcheck.googleapis.com/1' })), {}, fakeFetch), 'invalid'));
test('bilinmeyen anahtar: invalid', async () => assert.equal(await appCheckStatus(req(await token(good, 'k2')), {}, fakeFetch), 'invalid'));
test('bozuk imza: invalid', async () => { const t = await token(good); assert.equal(await appCheckStatus(req(t.slice(0, -4) + 'AAAA'), {}, fakeFetch), 'invalid'); });
test('zorunlu değilken jetonsuz istek geçer', async () => assert.equal(await appCheckGate(req(''), {}), null));
test('zorunluyken jetonsuz istek 401', async () => assert.equal((await appCheckGate(req(''), { APPCHECK_ENFORCE: '1' })).status, 401));
