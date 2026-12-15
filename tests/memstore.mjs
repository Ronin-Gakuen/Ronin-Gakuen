// worker/fsrest.js arayüzünün bellek içi kopyası (testler için). Ön koşullar ve atomik commit Firestore gibi davranır.
import { Conflict } from '../worker/fsrest.js';
export function memStore() {
  const docs = new Map(); let clock = 0;
  const cmp = (a, op, b) => op === '==' ? a === b : op === '<' ? a < b : op === '>' ? a > b : op === '>=' ? a >= b : a <= b;
  const match = (col, where) => [...docs.entries()].filter(([p]) => p.startsWith(col + '/') && !p.slice(col.length + 1).includes('/'))
    .filter(([, d]) => where.every(([f, op, v]) => f in d.data && cmp(d.data[f], op, v)));
  const s = {
    docs, commits: 0, failNext: 0,
    async get(p) { const d = docs.get(p); return d ? { data: { ...d.data }, ut: d.ut } : null; },
    async getMany(ps) { return new Map(await Promise.all(ps.map(async p => [p, await s.get(p)]))); },
    async commit(ops) {
      if (s.failNext > 0) { s.failNext--; throw new Conflict(); }
      for (const o of ops) {
        const d = docs.get(o.path);
        if (o.pre && 'exists' in o.pre && !!d !== o.pre.exists) throw new Conflict();
        if (o.pre && o.pre.ut && (!d || d.ut !== o.pre.ut)) throw new Conflict();
      }
      for (const o of ops) {
        if (o.del) { docs.delete(o.path); continue; }
        const d = docs.get(o.path), ut = 't' + (++clock);
        let data = o.mask ? { ...(d ? d.data : {}) } : {};
        if (o.mask) for (const f of o.mask) { if (f in (o.data || {})) data[f] = o.data[f]; else delete data[f]; }
        else data = { ...(o.data || {}) };
        for (const [f, n] of Object.entries(o.inc || {})) data[f] = (typeof data[f] === 'number' ? data[f] : 0) + n;
        docs.set(o.path, { data, ut });
      }
      s.commits++; return true;
    },
    async query({ col, where = [], order, limit }) {
      let r = match(col, where);
      if (order) r = r.filter(([, d]) => order[0] in d.data).sort((a, b) => (order[1] === 'asc' ? 1 : -1) * (a[1].data[order[0]] - b[1].data[order[0]]));
      return r.slice(0, limit || 1e9).map(([p, d]) => ({ id: p.split('/').pop(), data: { ...d.data } }));
    },
    async count({ col, where = [] }) { return match(col, where).length; }
  };
  return s;
}
