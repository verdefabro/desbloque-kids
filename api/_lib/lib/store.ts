/**
 * Almacén de datos de desbloque.kids. Es un proyecto de datos PROPIO: nunca se conecta a la base de desbloque.ar.
 * - MemoryStore: desarrollo y pruebas.
 * - FirestoreStore: producción (proyecto de Firebase de kids, cuenta de servicio en KIDS_FIREBASE_SERVICE_ACCOUNT).
 */
import { HttpsError } from './http.js';

export type Doc = Record<string, unknown>;
export interface Tx { get(path: string): Promise<Doc | null>; set(path: string, data: Doc): void; delete(path: string): void }
export interface ListOpts { where?: [string, unknown][]; limit?: number }
export interface Store {
  get(path: string): Promise<Doc | null>;
  set(path: string, data: Doc): Promise<void>;
  delete(path: string): Promise<void>;
  list(collection: string, opts?: ListOpts): Promise<{ id: string; data: Doc }[]>;
  /** Todas las lecturas van antes que las escrituras. */
  transact<T>(fn: (tx: Tx) => Promise<T>): Promise<T>;
}

const clone = <T,>(v: T): T => structuredClone(v);
const split = (path: string) => { const i = path.indexOf('/'); return [path.slice(0, i), path.slice(i + 1)] as const; };

export class MemoryStore implements Store {
  private m = new Map<string, Doc>();
  private chain: Promise<unknown> = Promise.resolve();
  async get(path: string) { const d = this.m.get(path); return d ? clone(d) : null; }
  async set(path: string, data: Doc) { this.m.set(path, clone(data)); }
  async delete(path: string) { this.m.delete(path); }
  async list(collection: string, opts: ListOpts = {}) {
    const out: { id: string; data: Doc }[] = [];
    for (const [p, d] of this.m) {
      const [c, id] = split(p);
      if (c !== collection) continue;
      if (opts.where && !opts.where.every(([f, v]) => d[f] === v)) continue;
      out.push({ id, data: clone(d) });
      if (opts.limit && out.length >= opts.limit) break;
    }
    return out;
  }
  transact<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    const run = async () => {
      const writes: (() => void)[] = [];
      const tx: Tx = {
        get: (p) => this.get(p),
        set: (p, d) => { const c = clone(d); writes.push(() => this.m.set(p, c)); },
        delete: (p) => { writes.push(() => this.m.delete(p)); },
      };
      const out = await fn(tx);
      writes.forEach((w) => w());
      return out;
    };
    const next = this.chain.then(run, run);
    this.chain = next.catch(() => undefined);
    return next;
  }
  /** Solo pruebas. */
  dump() { return Object.fromEntries(this.m); }
}

export class FirestoreStore implements Store {
  constructor(private db: import('firebase-admin/firestore').Firestore) {}
  async get(path: string) { const s = await this.db.doc(path).get(); return s.exists ? (s.data() as Doc) : null; }
  async set(path: string, data: Doc) { await this.db.doc(path).set(data); }
  async delete(path: string) { await this.db.doc(path).delete(); }
  async list(collection: string, opts: ListOpts = {}) {
    let q: import('firebase-admin/firestore').Query = this.db.collection(collection);
    for (const [f, v] of opts.where ?? []) q = q.where(f, '==', v);
    if (opts.limit) q = q.limit(opts.limit);
    return (await q.get()).docs.map((d) => ({ id: d.id, data: d.data() as Doc }));
  }
  transact<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.runTransaction(async (t) => {
      const tx: Tx = {
        get: async (p) => { const s = await t.get(this.db.doc(p)); return s.exists ? (s.data() as Doc) : null; },
        set: (p, d) => { t.set(this.db.doc(p), d); },
        delete: (p) => { t.delete(this.db.doc(p)); },
      };
      return fn(tx);
    });
  }
}

let shared: Store | null = null;
export async function getStore(): Promise<Store> {
  if (shared) return shared;
  const sa = process.env.KIDS_FIREBASE_SERVICE_ACCOUNT;
  if (sa) {
    const { initializeApp, cert, getApps } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    const app = getApps().find((a) => a.name === 'kids') ?? initializeApp({ credential: cert(JSON.parse(sa)) }, 'kids');
    shared = new FirestoreStore(getFirestore(app));
  } else {
    if (process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production') {
      throw new HttpsError('unavailable', 'Servidor mal configurado: falta la base de datos de kids.');
    }
    shared = new MemoryStore();
  }
  return shared;
}
export const setStoreForTests = (s: Store | null) => { shared = s; };
