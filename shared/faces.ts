/** Selección de caras del avatar. Lo usan el servidor (sorteo inicial, migración) y el navegador (botón «al azar»). */
import type { Accessory } from './types.js';

/** Ids de las caras activas que el niño tiene (las gratis más las que ganó en huevos). */
export function availableFaces(items: readonly Accessory[], owned: ReadonlySet<string>): string[] {
  return items.filter((a) => a.slot === 'face' && a.active && owned.has(a.id)).map((a) => a.id);
}

/** Elige una cara al azar. Con `avoid` intenta no repetir la actual (si hay otra para elegir). `rand` devuelve [0, 1). */
export function pickFace(ids: readonly string[], rand: () => number, avoid?: string | null): string | null {
  const pool = ids.length > 1 && avoid ? ids.filter((i) => i !== avoid) : ids;
  if (!pool.length) return null;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}
