import { createHash, randomBytes, randomInt } from 'node:crypto';
import type { Store, Doc } from './store.js';
import { HttpsError } from './http.js';

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const newId = () => randomBytes(12).toString('base64url');
/** Alfabeto sin caracteres ambiguos (sin 0/O, 1/I/L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = (len = 8) => Array.from({ length: len }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
export const normalizeCode = (s: unknown) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function ipHash(ip: string | null | undefined) {
  const salt = process.env.KIDS_IP_SALT;
  if (!ip) return null;
  return sha256(`${salt && salt.length >= 16 ? salt : 'kids-dev-salt'}:${ip}`).slice(0, 24);
}

/** Límite de pedidos por ventana. Sin IP en claro: solo el hash. */
export async function rateLimit(store: Store, key: string, max: number, windowSec: number, now = Date.now()) {
  const path = `rateLimits/${sha256(key).slice(0, 32)}`;
  await store.transact(async (tx) => {
    const cur = await tx.get(path);
    const alive = cur && Number(cur.resetAt) > now;
    const n = alive ? Number(cur!.n) + 1 : 1;
    if (n > max) throw new HttpsError('resource-exhausted', 'Demasiados intentos. Esperá un ratito y probá de nuevo.');
    tx.set(path, { n, resetAt: alive ? cur!.resetAt : now + windowSec * 1000 });
  });
}

export async function audit(store: Store, e: { guardianUid: string; childId?: string; action: string; meta?: Doc }, now = Date.now()) {
  await store.set(`audit/${now}_${newId()}`, { guardianUid: e.guardianUid, childId: e.childId ?? null, action: e.action, meta: e.meta ?? {}, at: now });
}

export async function bump(store: Store, field: string, by = 1, key?: string) {
  try {
    await store.transact(async (tx) => {
      const cur = (await tx.get('stats/global')) ?? {};
      const next = { ...cur } as Doc;
      if (key) { const m = { ...((cur[field] as Record<string, number>) ?? {}) }; m[key] = (m[key] ?? 0) + by; next[field] = m; }
      else next[field] = Number(cur[field] ?? 0) + by;
      tx.set('stats/global', next);
    });
  } catch { /* las estadísticas nunca rompen una acción */ }
}

export const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
export function idArg(v: unknown, what = 'id') {
  if (typeof v !== 'string' || !/^[A-Za-z0-9_-]{4,40}$/.test(v)) throw new HttpsError('invalid-argument', `Falta ${what}.`);
  return v;
}
