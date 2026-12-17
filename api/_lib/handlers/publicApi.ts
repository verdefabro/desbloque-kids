import { publicCatalog } from '../../../shared/content.js';
import { todayKey } from '../../../shared/rules.js';
import { getCatalog } from '../domain/child.js';
import { verifyChildSession } from '../lib/auth.js';
import { HttpsError } from '../lib/http.js';
import { rateLimit } from '../lib/util.js';
import type { Ctx } from './ctx.js';

export async function publicCatalogOp(c: Ctx) {
  const { cat, flags } = await getCatalog(c.store, c.now);
  return { catalog: publicCatalog(cat, todayKey(c.now)), flags };
}

// ---------- Información comunitaria de desbloque.ar (solo lectura, pública, apta para niños) ----------
export interface KidShop { name: string; locality: string; province: string; helps: string[] }
const HELP_LABEL: Record<string, string> = {
  water: 'Deja agua fresca para los animales', adoption: 'Muestra perros que buscan hogar', lost: 'Ayuda a que los perros perdidos vuelvan a casa',
  rescuers: 'Colabora con quienes rescatan animales', shelter: 'Ofrece sombra o resguardo', health: 'Difunde jornadas de vacunación y castración',
  food: 'Colabora con alimento', emergency: 'Avisa cuando un animal necesita ayuda',
};
let cache: { at: number; shops: KidShop[] } | null = null;
export const resetCommunityCache = () => { cache = null; };

/**
 * Convierte la respuesta pública de desbloque.ar (POST /api/huellaDirectory) a datos aptos para niños:
 * solo nombre, zona y en qué ayuda. Sin dirección, teléfono, horarios, ubicación ni notas. Solo compromisos VERIFICADOS.
 */
export function toKidShops(raw: unknown): KidShop[] {
  const shops = (raw as { shops?: unknown[] } | null)?.shops;
  if (!Array.isArray(shops)) return [];
  const out: KidShop[] = [];
  for (const s of shops as Record<string, unknown>[]) {
    const commitments = (s.commitments ?? {}) as Record<string, string>;
    const helps = Object.entries(commitments).filter(([k, v]) => v === 'verified' && HELP_LABEL[k]).map(([k]) => HELP_LABEL[k]);
    if (!helps.length || typeof s.name !== 'string') continue;
    out.push({ name: s.name.slice(0, 60), locality: String(s.locality ?? '').slice(0, 60), province: String(s.province ?? '').slice(0, 60), helps });
  }
  return out.slice(0, 60);
}

export async function communityInfo(c: Ctx) {
  const claims = await verifyChildSession(c.authorization).catch(() => null);
  await rateLimit(c.store, `community:${claims?.childId ?? c.ipHash ?? 'anon'}`, 30, 300, c.now);
  const { flags } = await getCatalog(c.store, c.now);
  const base = process.env.DESBLOQUE_AR_PUBLIC_API;
  if (!flags.communityInfo || !base) return { available: false, shops: [] as KidShop[] };
  if (claims) { // respeta la decisión del adulto
    const ch = await c.store.get(`children/${claims.childId}`);
    if ((ch?.settings as { communityInfo?: boolean } | undefined)?.communityInfo === false) return { available: false, shops: [] as KidShop[] };
  }
  if (!cache || c.now - cache.at > 10 * 60_000) {
    try {
      const res = await fetch(`${base.replace(/\/$/, '')}/huellaDirectory`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: {} }), signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new HttpsError('unavailable', 'sin respuesta');
      const body = (await res.json()) as { result?: unknown };
      cache = { at: c.now, shops: toKidShops(body.result) };
    } catch {
      return { available: false, shops: cache?.shops ?? [] }; // falla de desbloque.ar: kids sigue funcionando
    }
  }
  return { available: true, shops: cache.shops };
}
