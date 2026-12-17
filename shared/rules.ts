/** Reglas de juego puras (sin E/S). El servidor las aplica; el navegador solo las usa para mostrar. */
import type { Accessory, AgeBand, Rarity } from './types.js';
import { RARITIES, RARITY_WEIGHT } from './types.js';

/** Fecha argentina (UTC-3, sin horario de verano) como AAAA-MM-DD. */
export const todayKey = (now = Date.now()) => new Date(now - 3 * 3_600_000).toISOString().slice(0, 10);

export const levelFromStars = (stars: number) => Math.floor(Math.sqrt(Math.max(0, stars) / 5)) + 1;

/** Topes diarios: todo lo que se gana es virtual, pero evitamos el "jugar sin parar para juntar". */
export const DAILY_CAPS = { rewardedPlaysPerGame: 5, eggsFromGames: 3, maxStarsPerPlay: 3 } as const;

export const MAX_LEVEL_BY_AGE: Record<AgeBand, number> = { '4-6': 2, '7-9': 3, '10-12': 3 };
export const defaultLevel = (a: AgeBand) => (a === '4-6' ? 1 : a === '7-9' ? 2 : 3);

/** Mulberry32: generador con semilla, para que los tableros y los huevos sean reproducibles en las pruebas. */
export function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const shuffle = <T,>(arr: readonly T[], rand: () => number): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export interface EggResult { itemId: string | null; rarity: Rarity | null; duplicate: boolean; stardust: number }

/**
 * Abre un huevo: elige una rareza según su peso (entre las que tienen algo en el pozo) y dentro de ella prefiere
 * lo que el niño todavía no tiene. Si ya tiene todo el pozo, el huevo se convierte en polvo de estrellas (solo un contador).
 */
export function rollEgg(poolItems: Accessory[], owned: ReadonlySet<string>, rand: () => number): EggResult {
  const active = poolItems.filter((i) => i.active);
  if (!active.length) return { itemId: null, rarity: null, duplicate: false, stardust: 1 };
  const fresh = active.filter((i) => !owned.has(i.id));
  const base = fresh.length ? fresh : active;
  const present = RARITIES.filter((r) => base.some((i) => i.rarity === r));
  const total = present.reduce((s, r) => s + RARITY_WEIGHT[r], 0);
  let x = rand() * total;
  let rarity = present[present.length - 1];
  for (const r of present) { x -= RARITY_WEIGHT[r]; if (x < 0) { rarity = r; break; } }
  const options = base.filter((i) => i.rarity === rarity);
  const item = options[Math.floor(rand() * options.length)];
  const duplicate = owned.has(item.id);
  return { itemId: item.id, rarity, duplicate, stardust: duplicate ? 1 : 0 };
}

/** Estrellas (1 a 3) que se reconocen por una partida; el servidor nunca confía en un número mayor. */
export const clampStars = (n: unknown) => Math.min(DAILY_CAPS.maxStarsPerPlay, Math.max(0, Math.floor(Number(n) || 0)));

export interface PlayOutcome { stars: number; egg: boolean; rewarded: boolean }
/** Qué se gana por una partida según lo que ya se ganó hoy. */
export function playOutcome(args: { claimedStars: number; playsToday: number; eggsFromGamesToday: number }): PlayOutcome {
  const stars = clampStars(args.claimedStars);
  if (stars === 0 || args.playsToday >= DAILY_CAPS.rewardedPlaysPerGame) return { stars: 0, egg: false, rewarded: false };
  const egg = stars === 3 && args.eggsFromGamesToday < DAILY_CAPS.eggsFromGames;
  return { stars, egg, rewarded: true };
}

/** Segundos que se pueden sumar en un aviso de presencia: evita que un cliente manipulado "regale" o "robe" tiempo. */
export const MAX_PING_SECONDS = 70;
export const limitSeconds = (dailyMinutes: number) => (dailyMinutes > 0 ? dailyMinutes * 60 : 0);
