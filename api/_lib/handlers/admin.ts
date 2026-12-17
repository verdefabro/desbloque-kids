/**
 * Panel administrativo de kids. Permisos PROPIOS e independientes de desbloque.ar:
 * solo entran los uid de KIDS_ADMIN_UIDS o los que figuren activos en staff/{uid} (los asigna un administrador de kids).
 * Ninguna operación de acá devuelve datos de un niño: las estadísticas son contadores agregados.
 */
import { CONTENT_KINDS, DEFAULT_FLAGS, FLAG_LABEL, validateContent, type ContentKind, type ContentOverride, type Flags } from '../../../shared/content.js';
import { baseCatalog } from '../../../shared/content.js';
import { getCatalog, invalidateCatalog } from '../domain/child.js';
import { verifyGuardian } from '../lib/auth.js';
import { HttpsError } from '../lib/http.js';
import { newId } from '../lib/util.js';
import type { Ctx } from './ctx.js';

async function adminOf(c: Ctx) {
  const g = await verifyGuardian(c.authorization);
  const env = (process.env.KIDS_ADMIN_UIDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const staff = await c.store.get(`staff/${g.uid}`);
  if (!env.includes(g.uid) && staff?.active !== true) throw new HttpsError('permission-denied', 'No tenés acceso al panel administrativo de kids.');
  return g;
}
const kindOf = (v: unknown): ContentKind => {
  if (!CONTENT_KINDS.includes(v as ContentKind)) throw new HttpsError('invalid-argument', 'Tipo de contenido inválido.');
  return v as ContentKind;
};
async function log(c: Ctx, uid: string, action: string, meta: object = {}) {
  await c.store.set(`adminAudit/${c.now}_${newId()}`, { uid, action, meta, at: c.now });
}

export async function adminOverview(c: Ctx) {
  await adminOf(c);
  invalidateCatalog(c.store);
  const [{ cat, flags }, stats, rows] = await Promise.all([getCatalog(c.store, c.now), c.store.get('stats/global'), c.store.list('content')]);
  const base = baseCatalog();
  const baseIds = new Set<string>();
  for (const k of CONTENT_KINDS) for (const x of (base as never as Record<string, { id: string }[]>)[k === 'accessory' ? 'accessories' : k === 'egg' ? 'eggs' : k === 'mission' ? 'missions' : k === 'place' ? 'places' : k === 'game' ? 'games' : 'characters']) baseIds.add(`${k}:${x.id}`);
  return {
    flags, flagLabels: FLAG_LABEL, catalog: cat, stats: stats ?? {},
    overrides: rows.map((r) => ({ kind: r.data.kind, id: r.data.id, active: r.data.active, custom: r.data.data !== undefined && !baseIds.has(`${r.data.kind}:${r.data.id}`) })),
  };
}

export async function adminSaveContent(c: Ctx) {
  const g = await adminOf(c);
  const kind = kindOf(c.data.kind);
  const { cat } = await getCatalog(c.store, c.now);
  const v = validateContent(kind, c.data.data, cat);
  if ('error' in v) throw new HttpsError('invalid-argument', v.error);
  const value = v.value as { id: string; active: boolean };
  const row: ContentOverride = { kind, id: value.id, active: value.active, data: v.value, updatedAt: c.now };
  await c.store.set(`content/${kind}__${value.id}`, row as never);
  invalidateCatalog(c.store);
  await log(c, g.uid, 'content.saved', { kind, id: value.id });
  return { ok: true, id: value.id };
}

export async function adminSetActive(c: Ctx) {
  const g = await adminOf(c);
  const kind = kindOf(c.data.kind); const id = String(c.data.id ?? '');
  const active = c.data.active === true;
  const path = `content/${kind}__${id}`;
  const cur = await c.store.get(path);
  if (cur) await c.store.set(path, { ...cur, active, updatedAt: c.now });
  else {
    const { cat } = await getCatalog(c.store, c.now);
    const list = (cat as never as Record<string, { id: string }[]>)[kind === 'accessory' ? 'accessories' : kind === 'egg' ? 'eggs' : kind === 'mission' ? 'missions' : kind === 'place' ? 'places' : kind === 'game' ? 'games' : 'characters'];
    if (!list.some((x) => x.id === id)) throw new HttpsError('not-found', 'Contenido inexistente.');
    await c.store.set(path, { kind, id, active, updatedAt: c.now });
  }
  invalidateCatalog(c.store);
  await log(c, g.uid, 'content.active', { kind, id, active });
  return { ok: true };
}

export async function adminDeleteContent(c: Ctx) {
  const g = await adminOf(c);
  const kind = kindOf(c.data.kind); const id = String(c.data.id ?? '');
  await c.store.delete(`content/${kind}__${id}`);
  invalidateCatalog(c.store);
  await log(c, g.uid, 'content.reset', { kind, id });
  return { ok: true };
}

export async function adminSetFlag(c: Ctx) {
  const g = await adminOf(c);
  const flag = String(c.data.flag ?? '') as keyof Flags;
  if (!(flag in DEFAULT_FLAGS)) throw new HttpsError('invalid-argument', 'Función desconocida.');
  const cur = ((await c.store.get('config/flags')) ?? {}) as Partial<Flags>;
  await c.store.set('config/flags', { ...cur, [flag]: c.data.value === true });
  invalidateCatalog(c.store);
  await log(c, g.uid, 'flag.set', { flag, value: c.data.value === true });
  return { ok: true };
}
