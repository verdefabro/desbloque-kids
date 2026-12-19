import { BODY_COLORS, DEFAULT_AVATAR, FREE_ITEM_IDS } from '../../../shared/catalog.js';
import { buildCatalog, DEFAULT_FLAGS, type Catalog, type ContentOverride, type Flags } from '../../../shared/content.js';
import { availableFaces, pickFace } from '../../../shared/faces.js';
import { levelFromStars, limitSeconds, todayKey } from '../../../shared/rules.js';
import {
  DEFAULT_SETTINGS, NICKNAME_MAX, type ActivityEvent, type AgeBand, type AvatarConfig, type ChildSettings, type ChildView, type KidState, type PendingApproval, AGE_BANDS, SLOTS,
} from '../../../shared/types.js';
import { HttpsError } from '../lib/http.js';
import type { Doc, Store } from '../lib/store.js';

/** Documento children/{id}. Datos mínimos: apodo, franja de edad (nunca fecha de nacimiento) y el progreso de juego. */
export interface ChildDoc {
  id: string; guardianUid: string; nickname: string; ageBand: AgeBand; avatar: AvatarConfig; settings: ChildSettings;
  stars: number; eggInv: Record<string, number>; stardust: number; owned: string[];
  missions: Record<string, { done: boolean; steps: string[]; waiting: string[] }>;
  gamesBest: Record<string, number>;
  plays: { day: string; byGame: Record<string, number>; eggsFromGames: number };
  found: { day: string; ids: string[] };
  usage: { day: string; seconds: number };
  usageHistory: { day: string; seconds: number }[];
  recent: ActivityEvent[];
  sessionVersion: number; activeCode: string | null; createdAt: number; lastSeenAt: number | null;
  /** true cuando la cara ya fue sorteada o elegida; los perfiles anteriores a la función no lo tienen y se resuelven una sola vez. */
  faceRolled?: boolean;
}

export { CONSENT_VERSION } from './consent-version.js';

/** `face`: cara inicial ya sorteada entre las que tiene un perfil nuevo (las gratis). Sin ella queda la cara por defecto. */
export function newChild(id: string, guardianUid: string, nickname: string, ageBand: AgeBand, now: number, face?: string | null): ChildDoc {
  return {
    id, guardianUid, nickname, ageBand, avatar: { ...DEFAULT_AVATAR, ...(face ? { face } : {}) } as AvatarConfig, faceRolled: true, settings: { ...DEFAULT_SETTINGS },
    stars: 0, eggInv: {}, stardust: 0, owned: [...FREE_ITEM_IDS], missions: {}, gamesBest: {},
    plays: { day: todayKey(now), byGame: {}, eggsFromGames: 0 }, found: { day: todayKey(now), ids: [] },
    usage: { day: todayKey(now), seconds: 0 }, usageHistory: [], recent: [], sessionVersion: 1, activeCode: null, createdAt: now, lastSeenAt: null,
  };
}

/** Reinicia contadores diarios si cambió el día (y archiva el uso del día anterior). */
export function rollDay(c: ChildDoc, now: number): ChildDoc {
  const today = todayKey(now);
  if (c.plays.day !== today) c.plays = { day: today, byGame: {}, eggsFromGames: 0 };
  if (c.found.day !== today) c.found = { day: today, ids: [] };
  if (c.usage.day !== today) {
    if (c.usage.seconds > 0) c.usageHistory = [...c.usageHistory, c.usage].slice(-14);
    c.usage = { day: today, seconds: 0 };
  }
  return c;
}

export function pushRecent(c: ChildDoc, type: ActivityEvent['type'], ref: string, now: number) {
  c.recent = [{ at: now, type, ref }, ...c.recent].slice(0, 30);
}
export const totalEggs = (c: ChildDoc) => Object.values(c.eggInv).reduce((s, n) => s + n, 0);

export function toChildView(c: ChildDoc, now: number): ChildView {
  const d = rollDay(structuredClone(c), now);
  return {
    id: c.id, nickname: c.nickname, ageBand: c.ageBand, avatar: c.avatar, settings: c.settings, stars: c.stars, eggs: totalEggs(c), owned: c.owned.length,
    missionsDone: Object.values(c.missions).filter((m) => m.done).length, createdAt: c.createdAt, lastSeenAt: c.lastSeenAt, todaySeconds: d.usage.seconds,
    pending: pendingOf(c),
  };
}
export function pendingOf(c: ChildDoc): PendingApproval[] {
  return Object.entries(c.missions).flatMap(([missionId, m]) => m.waiting.map((stepId) => ({ missionId, stepId, at: 0 })));
}

export function toKidState(c: ChildDoc, now: number): KidState {
  const d = rollDay(structuredClone(c), now);
  return {
    id: c.id, nickname: c.nickname, ageBand: c.ageBand, avatar: c.avatar, settings: c.settings, stars: c.stars, level: levelFromStars(c.stars),
    eggInv: c.eggInv, stardust: c.stardust, owned: c.owned, missions: c.missions, gamesBest: c.gamesBest, foundToday: d.found.ids,
    todaySeconds: d.usage.seconds, limitSeconds: limitSeconds(c.settings.dailyMinutes), pending: pendingOf(c),
  };
}

export function timeLeft(c: ChildDoc): number | null {
  const lim = limitSeconds(c.settings.dailyMinutes);
  return lim > 0 ? Math.max(0, lim - c.usage.seconds) : null;
}
export function assertTime(c: ChildDoc) {
  if (timeLeft(c) === 0) throw new HttpsError('time-limit', 'Se terminó el tiempo de juego de hoy. ¡Mañana hay más aventuras!');
}

// ---------- Validaciones ----------
const NICK = /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u;
export function validNickname(v: unknown) {
  const s = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '';
  if (!s || s.length > NICKNAME_MAX || !NICK.test(s)) throw new HttpsError('invalid-argument', `El apodo debe tener hasta ${NICKNAME_MAX} letras o números, sin símbolos. Usá un apodo, no el nombre real.`);
  return s;
}
export function validAge(v: unknown): AgeBand {
  if (!AGE_BANDS.includes(v as AgeBand)) throw new HttpsError('invalid-argument', 'Elegí una franja de edad.');
  return v as AgeBand;
}
export function validSettings(v: unknown, prev: ChildSettings, cat: Catalog): ChildSettings {
  const s = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const out = { ...prev };
  if (s.dailyMinutes !== undefined) {
    const n = Number(s.dailyMinutes);
    if (!Number.isInteger(n) || n < 0 || n > 480) throw new HttpsError('invalid-argument', 'El tiempo diario va de 0 (sin límite) a 480 minutos.');
    out.dailyMinutes = n;
  }
  if (s.places !== undefined) {
    if (!Array.isArray(s.places) || s.places.some((p) => !cat.places.some((q) => q.id === p))) throw new HttpsError('invalid-argument', 'Lugares inválidos.');
    out.places = [...new Set(s.places as string[])];
  }
  if (s.sound !== undefined) out.sound = s.sound === true;
  if (s.communityInfo !== undefined) out.communityInfo = s.communityInfo === true;
  return out;
}
export const placeAllowed = (c: ChildDoc, placeId: string) => c.settings.places.length === 0 || c.settings.places.includes(placeId);

export function validAvatar(v: unknown, owned: ReadonlySet<string>, cat: Catalog): AvatarConfig {
  const a = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  if (typeof a.color !== 'string' || !BODY_COLORS.includes(a.color)) throw new HttpsError('invalid-argument', 'Color inválido.');
  const out: AvatarConfig = { color: a.color };
  for (const slot of SLOTS) {
    const id = a[slot];
    if (id === undefined || id === null || id === '') continue;
    const item = cat.accessories.find((x) => x.id === id);
    if (!item || item.slot !== slot || !owned.has(item.id)) throw new HttpsError('invalid-argument', 'Ese accesorio todavía no es tuyo.');
    out[slot] = item.id;
  }
  if (!out.face) throw new HttpsError('invalid-argument', 'Elegí un rostro.');
  return out;
}

/** Cara sorteada para un perfil nuevo: solo entre las que ya tiene desde el principio (las gratuitas). */
export function initialFace(cat: Catalog, rand: () => number): string | null {
  return pickFace(availableFaces(cat.accessories, new Set(FREE_ITEM_IDS)), rand);
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Compatibilidad con perfiles anteriores. Se resuelve una sola vez por perfil (después queda `faceRolled`):
 *  - sin cara, o con una que ya no es válida o no es suya → se le sortea una;
 *  - avatar todavía intacto (idéntico al de fábrica, nunca personalizado) → se le sortea una;
 *  - cualquier avatar personalizado conserva su cara y todos sus accesorios.
 * No toca estrellas, huevos, colección ni ningún otro dato. Devuelve true si cambió algo y hay que guardar.
 */
export function ensureFace(ch: ChildDoc, cat: Catalog, rand: () => number): boolean {
  if (ch.faceRolled) return false;
  const owned = new Set(ch.owned);
  const faces = availableFaces(cat.accessories, owned);
  const cur = ch.avatar?.face;
  const valid = !!cur && faces.includes(cur);
  const untouched = sameJson(ch.avatar, DEFAULT_AVATAR);
  if (!valid || untouched) {
    const next = pickFace(faces, rand);
    if (next) ch.avatar = { ...(ch.avatar ?? { color: DEFAULT_AVATAR.color }), face: next };
  }
  ch.faceRolled = true;
  return true;
}

// ---------- Catálogo y banderas con caché corta por instancia ----------
const cache = new WeakMap<Store, { at: number; cat: Catalog; flags: Flags }>();
const TTL = 30_000;
export async function getCatalog(store: Store, now = Date.now()): Promise<{ cat: Catalog; flags: Flags }> {
  const hit = cache.get(store);
  if (hit && now - hit.at < TTL) return hit;
  const [rows, flagsDoc] = await Promise.all([store.list('content'), store.get('config/flags')]);
  const overrides = rows.map((r) => r.data as unknown as ContentOverride);
  const v = { at: now, cat: buildCatalog(overrides), flags: { ...DEFAULT_FLAGS, ...((flagsDoc ?? {}) as Partial<Flags>) } };
  cache.set(store, v);
  return v;
}
export const invalidateCatalog = (store: Store) => cache.delete(store);

export async function loadChild(store: Store, id: string, guardianUid?: string): Promise<ChildDoc> {
  const d = await store.get(`children/${id}`);
  if (!d || (guardianUid && d.guardianUid !== guardianUid)) throw new HttpsError('not-found', 'Perfil no encontrado.');
  return d as unknown as ChildDoc;
}
export const asDoc = (c: ChildDoc) => c as unknown as Doc;
