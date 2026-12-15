/* Ronin Gakuen — Firestore REST deposu (hizmet hesabıyla; güvenlik kurallarını atlar, yalnız Worker kullanır).
   worker/league.js bu küçük arayüzü kullanır; testlerde aynı arayüzün bellek içi kopyası (tests/memstore.mjs) kullanılır.
     get(path)                      → { data, ut } | null
     getMany(paths)                 → Map(path → { data, ut } | null)
     commit(ops)                    → true; ön koşul tutmazsa Conflict hatası (tümü ya hep ya hiç yazılır)
        op: { path, data, mask?: [alan], inc?: { alan: sayı }, pre?: { exists: false } | { ut } }  |  { path, del: true }
     query({ col, where: [[alan, '==' | '<' | '>', değer]], order?: [alan, 'desc'|'asc'], limit }) → [{ id, data }]
     count({ col, where })          → sayı */
import { gfetch } from './premium.js';

export class Conflict extends Error { constructor() { super('conflict'); this.conflict = true; } }

const enc = v => v === null || v === undefined ? { nullValue: null }
  : typeof v === 'boolean' ? { booleanValue: v }
  : Number.isInteger(v) ? { integerValue: String(v) }
  : typeof v === 'number' ? { doubleValue: v }
  : { stringValue: String(v) };
const dec = v => 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue
  : 'stringValue' in v ? v.stringValue : 'timestampValue' in v ? v.timestampValue : null;
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const unfields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
const OPS = { '==': 'EQUAL', '<': 'LESS_THAN', '>': 'GREATER_THAN', '>=': 'GREATER_THAN_OR_EQUAL', '<=': 'LESS_THAN_OR_EQUAL' };

export function fsStore(env) {
  const pid = env.FIREBASE_PROJECT_ID || 'roningakuen';
  const dbn = `projects/${pid}/databases/(default)`;
  const base = `https://firestore.googleapis.com/v1/${dbn}/documents`;
  const name = p => `${dbn}/documents/${p}`;
  const call = async (url, body) => {
    const r = await gfetch(env, url, body ? { method: 'POST', body: JSON.stringify(body) } : {});
    return r;
  };
  const structured = ({ col, where = [], order, limit }) => {
    const filters = where.map(([f, op, v]) => ({ fieldFilter: { field: { fieldPath: f }, op: OPS[op], value: enc(v) } }));
    const q = { from: [{ collectionId: col }] };
    if (filters.length === 1) q.where = filters[0];
    else if (filters.length) q.where = { compositeFilter: { op: 'AND', filters } };
    if (order) q.orderBy = [{ field: { fieldPath: order[0] }, direction: order[1] === 'asc' ? 'ASCENDING' : 'DESCENDING' }];
    if (limit) q.limit = limit;
    return q;
  };
  return {
    async get(p) {
      const r = await call(`${base}/${p}`);
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('fs get ' + r.status);
      const d = await r.json();
      return { data: unfields(d.fields), ut: d.updateTime };
    },
    async getMany(paths) {
      const out = new Map(paths.map(p => [p, null]));
      for (let i = 0; i < paths.length; i += 100) {
        const chunk = paths.slice(i, i + 100);
        const r = await call(`${base}:batchGet`, { documents: chunk.map(name) });
        if (!r.ok) throw new Error('fs batchGet ' + r.status);
        for (const x of await r.json()) if (x.found) out.set(x.found.name.split('/documents/')[1], { data: unfields(x.found.fields), ut: x.found.updateTime });
      }
      return out;
    },
    async commit(ops) {
      const writes = ops.map(o => {
        if (o.del) return { delete: name(o.path) };
        const w = { update: { name: name(o.path), fields: fields(o.data || {}) } };
        if (o.mask) w.updateMask = { fieldPaths: o.mask };
        if (o.inc) w.updateTransforms = Object.entries(o.inc).map(([f, n]) => ({ fieldPath: f, increment: enc(n) }));
        if (o.pre) w.currentDocument = 'exists' in o.pre ? { exists: o.pre.exists } : { updateTime: o.pre.ut };
        return w;
      });
      const r = await call(`${base}:commit`, { writes });
      if (r.status === 409 || r.status === 412 || r.status === 400) {
        const t = await r.text();
        if (/FAILED_PRECONDITION|ALREADY_EXISTS|NOT_FOUND|ABORTED/.test(t)) throw new Conflict();
        throw new Error('fs commit ' + r.status + ' ' + t.slice(0, 200));
      }
      if (!r.ok) throw new Error('fs commit ' + r.status);
      return true;
    },
    async query(q) {
      const r = await call(`${base}:runQuery`, { structuredQuery: structured(q) });
      if (!r.ok) throw new Error('fs query ' + r.status + ' ' + (await r.text()).slice(0, 200));
      return (await r.json()).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), data: unfields(x.document.fields) }));
    },
    async count(q) {
      const r = await call(`${base}:runAggregationQuery`, { structuredAggregationQuery: { structuredQuery: structured(q), aggregations: [{ alias: 'n', count: {} }] } });
      if (!r.ok) throw new Error('fs count ' + r.status);
      const j = await r.json();
      return +(((j[0] || {}).result || {}).aggregateFields || {}).n?.integerValue || 0;
    }
  };
}
