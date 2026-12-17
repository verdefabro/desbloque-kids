/** Lógica pura de los minijuegos: tableros, secuencias y puntuación. Las pantallas (web/src/games) solo dibujan y reciben toques. */
import { rng, shuffle } from './rules.js';
import type { AgeBand } from './types.js';

export interface Difficulty { level: 1 | 2 | 3 }
export const clampLevel = (n: number, max: number): 1 | 2 | 3 => Math.min(max, Math.max(1, Math.floor(n) || 1)) as 1 | 2 | 3;

/** Estrellas según errores: 3 = casi sin errores. */
export function starsFor(mistakes: number, goodUntil: number, okUntil: number): 1 | 2 | 3 {
  return mistakes <= goodUntil ? 3 : mistakes <= okUntil ? 2 : 1;
}

// ---------- Memoria ----------
export const MEMORY_SYMBOLS = ['🌳', '🐶', '🐱', '🌻', '🦋', '🐢', '🍎', '⭐', '🐞', '🐟', '🌈', '🍄'];
export const memoryPairs = (level: number) => (level <= 1 ? 4 : level === 2 ? 6 : 8);
export function memoryDeck(pairs: number, seed: number) {
  const r = rng(seed);
  const chosen = shuffle(MEMORY_SYMBOLS, r).slice(0, pairs);
  return shuffle(chosen.flatMap((s, i) => [{ id: `${i}a`, symbol: s, pair: i }, { id: `${i}b`, symbol: s, pair: i }]), r);
}

// ---------- Rompecabezas deslizante ----------
export const slidingSize = (level: number) => (level <= 1 ? 3 : level === 2 ? 3 : 4);
export const solvedBoard = (size: number) => Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
const neighbors = (i: number, size: number) => {
  const r = Math.floor(i / size), c = i % size, out: number[] = [];
  if (r > 0) out.push(i - size); if (r < size - 1) out.push(i + size); if (c > 0) out.push(i - 1); if (c < size - 1) out.push(i + 1);
  return out;
};
/** Desarma el tablero con movimientos válidos desde el estado resuelto: siempre tiene solución. */
export function slidingStart(size: number, seed: number, moves = size * size * 8) {
  const r = rng(seed);
  const b = solvedBoard(size);
  let empty = b.indexOf(0), prev = -1;
  for (let k = 0; k < moves; k++) {
    const opts = neighbors(empty, size).filter((n) => n !== prev);
    const n = opts[Math.floor(r() * opts.length)];
    [b[empty], b[n]] = [b[n], b[empty]]; prev = empty; empty = n;
  }
  if (isSolvedBoard(b)) return slidingStart(size, seed + 1, moves);
  return b;
}
/** Mueve la pieza `idx` hacia el hueco si es vecina. Devuelve un tablero nuevo o null si el movimiento no vale. */
export function slideMove(board: readonly number[], idx: number, size: number): number[] | null {
  const empty = board.indexOf(0);
  if (!neighbors(empty, size).includes(idx)) return null;
  const b = [...board]; [b[empty], b[idx]] = [b[idx], b[empty]]; return b;
}
export const isSolvedBoard = (b: readonly number[]) => b.every((v, i) => v === (i + 1) % b.length);

// ---------- Diferencias ----------
export interface Shape { id: number; kind: 'circle' | 'square' | 'triangle'; x: number; y: number; size: number; color: string }
const SHAPE_COLORS = ['#F2673F', '#7057F5', '#2EABA1', '#E8A55B', '#4C9BE8', '#E86FA8', '#6BCB77'];
export const diffCount = (level: number) => (level <= 1 ? 3 : level === 2 ? 5 : 7);
export function makeDifferences(seed: number, count: number) {
  const r = rng(seed);
  const total = 14;
  const a: Shape[] = Array.from({ length: total }, (_, id) => ({
    id, kind: (['circle', 'square', 'triangle'] as const)[Math.floor(r() * 3)], x: 8 + (id % 5) * 19 + r() * 5, y: 10 + Math.floor(id / 5) * 28 + r() * 6,
    size: 9 + Math.floor(r() * 5), color: SHAPE_COLORS[Math.floor(r() * SHAPE_COLORS.length)],
  }));
  const diffs = shuffle(a.map((s) => s.id), r).slice(0, count);
  const b = a.map((s): Shape => {
    if (!diffs.includes(s.id)) return { ...s };
    const t = Math.floor(r() * 3);
    if (t === 0) return { ...s, color: SHAPE_COLORS[(SHAPE_COLORS.indexOf(s.color) + 1 + Math.floor(r() * 5)) % SHAPE_COLORS.length] };
    if (t === 1) return { ...s, size: s.size + 6 };
    return { ...s, kind: s.kind === 'circle' ? 'square' : s.kind === 'square' ? 'triangle' : 'circle' };
  });
  return { a, b, diffs };
}

// ---------- Secuencias (lógica) ----------
const SYM = ['🔺', '🟦', '🟡', '🟣', '🟩', '⭐'];
export interface Sequence { shown: string[]; options: string[]; answer: string }
export function makeSequence(level: number, seed: number): Sequence {
  const r = rng(seed);
  const [x, y, z] = shuffle(SYM, r);
  if (level <= 1) { // ABABAB ?
    const shown = [x, y, x, y, x]; return withOptions(shown, y, [x, z], r);
  }
  if (level === 2 && r() < 0.5) { // AABAAB ?
    const shown = [x, x, y, x, x]; return withOptions(shown, y, [x, z], r);
  }
  if (level === 2) { // suma de n
    const step = 2 + Math.floor(r() * 3), start = 1 + Math.floor(r() * 5);
    const nums = Array.from({ length: 5 }, (_, i) => start + i * step);
    return numeric(nums.slice(0, 4).map(String), String(nums[4]), r, step);
  }
  const t = Math.floor(r() * 2);
  if (t === 0) { // dobles
    const start = 1 + Math.floor(r() * 3), nums = Array.from({ length: 5 }, (_, i) => start * 2 ** i);
    return numeric(nums.slice(0, 4).map(String), String(nums[4]), r, nums[3]);
  }
  // ABC cíclica
  const shown = Array.from({ length: 7 }, (_, i) => [x, y, z][i % 3]);
  return withOptions(shown, [x, y, z][7 % 3], [x, y, z].filter((q) => q !== [x, y, z][7 % 3]), r);
}
function withOptions(shown: string[], answer: string, wrong: string[], r: () => number): Sequence {
  return { shown, answer, options: shuffle([answer, ...wrong], r) };
}
function numeric(shown: string[], answer: string, r: () => number, step: number): Sequence {
  const n = Number(answer);
  const wrong = [...new Set([n + step, n - 1, n + 1, n * 2].filter((v) => v !== n && v > 0))].slice(0, 2).map(String);
  return { shown, answer, options: shuffle([answer, ...wrong], r) };
}

// ---------- Asociación ----------
export interface Pair { left: string; emoji: string; right: string }
export const ASSOC_BANK: Pair[] = [
  { left: 'Panadera', emoji: '🥖', right: 'Hace pan' }, { left: 'Veterinaria', emoji: '🐕', right: 'Cuida animales' },
  { left: 'Docente', emoji: '📚', right: 'Enseña' }, { left: 'Médico', emoji: '🩺', right: 'Cuida la salud' },
  { left: 'Carpintero', emoji: '🪚', right: 'Arregla muebles' }, { left: 'Jardinera', emoji: '🌷', right: 'Cuida las plantas' },
  { left: 'Bombero', emoji: '🚒', right: 'Apaga incendios' }, { left: 'Cartero', emoji: '✉️', right: 'Reparte cartas' },
  { left: 'Pescadora', emoji: '🎣', right: 'Pesca' }, { left: 'Músico', emoji: '🎸', right: 'Hace música' },
];
export const assocPairs = (level: number) => (level <= 1 ? 3 : level === 2 ? 4 : 5);
export const assocRound = (level: number, seed: number) => {
  const r = rng(seed); const pairs = shuffle(ASSOC_BANK, r).slice(0, assocPairs(level));
  return { pairs, rights: shuffle(pairs.map((p) => p.right), r) };
};

// ---------- Animales ----------
export interface Animal { name: string; emoji: string; fact: string; min: AgeBand }
export const ANIMALS: Animal[] = [
  { name: 'Perro', emoji: '🐶', fact: 'Los perros usan mucho el olfato para conocer el mundo.', min: '4-6' },
  { name: 'Gato', emoji: '🐱', fact: 'Los gatos duermen muchas horas por día.', min: '4-6' },
  { name: 'Caballo', emoji: '🐴', fact: 'Los caballos pueden dormir parados.', min: '4-6' },
  { name: 'Vaca', emoji: '🐮', fact: 'Las vacas pasan varias horas al día masticando pasto.', min: '4-6' },
  { name: 'Oveja', emoji: '🐑', fact: 'La lana de la oveja se usa para hacer abrigos.', min: '4-6' },
  { name: 'Gallina', emoji: '🐔', fact: 'Las gallinas ponen huevos.', min: '4-6' },
  { name: 'Rana', emoji: '🐸', fact: 'Las ranas viven cerca del agua.', min: '4-6' },
  { name: 'Tortuga', emoji: '🐢', fact: 'El caparazón de la tortuga es parte de su cuerpo.', min: '4-6' },
  { name: 'Conejo', emoji: '🐰', fact: 'Los conejos tienen dientes que no paran de crecer.', min: '7-9' },
  { name: 'Pato', emoji: '🦆', fact: 'Las plumas del pato lo ayudan a no mojarse.', min: '7-9' },
  { name: 'Búho', emoji: '🦉', fact: 'Los búhos son aves que salen de noche.', min: '7-9' },
  { name: 'Delfín', emoji: '🐬', fact: 'Los delfines son mamíferos que viven en el mar.', min: '7-9' },
  { name: 'Pingüino', emoji: '🐧', fact: 'Los pingüinos son aves que nadan muy bien.', min: '10-12' },
  { name: 'Murciélago', emoji: '🦇', fact: 'Los murciélagos son los únicos mamíferos que vuelan.', min: '10-12' },
  { name: 'Mariposa', emoji: '🦋', fact: 'Las mariposas antes fueron orugas.', min: '7-9' },
  { name: 'Abeja', emoji: '🐝', fact: 'Las abejas ayudan a que las flores den frutos.', min: '7-9' },
];
const ORDER: AgeBand[] = ['4-6', '7-9', '10-12'];
export function animalRound(age: AgeBand, level: number, seed: number, rounds = 6) {
  const r = rng(seed);
  const pool = ANIMALS.filter((a) => ORDER.indexOf(a.min) <= ORDER.indexOf(age));
  const choices = level <= 1 ? 3 : 4;
  return shuffle(pool, r).slice(0, rounds).map((animal) => ({
    animal, options: shuffle([animal.name, ...shuffle(pool.filter((p) => p.name !== animal.name), r).slice(0, choices - 1).map((p) => p.name)], r),
  }));
}

// ---------- Naturaleza ----------
export type Bin = 'reciclable' | 'organico' | 'otro';
export const BIN_LABEL: Record<Bin, string> = { reciclable: 'Reciclables', organico: 'Orgánicos (compost)', otro: 'No reciclables' };
export interface Waste { name: string; emoji: string; bin: Bin }
export const WASTE: Waste[] = [
  { name: 'Botella de plástico limpia', emoji: '🧴', bin: 'reciclable' }, { name: 'Diario viejo', emoji: '📰', bin: 'reciclable' },
  { name: 'Lata', emoji: '🥫', bin: 'reciclable' }, { name: 'Frasco de vidrio', emoji: '🫙', bin: 'reciclable' },
  { name: 'Caja de cartón', emoji: '📦', bin: 'reciclable' }, { name: 'Cáscara de banana', emoji: '🍌', bin: 'organico' },
  { name: 'Resto de manzana', emoji: '🍎', bin: 'organico' }, { name: 'Hojas secas', emoji: '🍂', bin: 'organico' },
  { name: 'Pañuelo usado', emoji: '🤧', bin: 'otro' }, { name: 'Envoltorio de golosina', emoji: '🍬', bin: 'otro' },
  { name: 'Vaso de telgopor', emoji: '🥤', bin: 'otro' }, { name: 'Servilleta sucia', emoji: '🧻', bin: 'otro' },
];
export const wasteRound = (level: number, seed: number) => shuffle(WASTE, rng(seed)).slice(0, level <= 1 ? 6 : level === 2 ? 8 : 10);
export const bins = (level: number): Bin[] => (level <= 1 ? ['reciclable', 'organico'] : ['reciclable', 'organico', 'otro']);
/** En el nivel 1 solo hay dos tachos: se muestran solo residuos de esas categorías. */
export const wasteFor = (level: number, seed: number) => {
  const allowed = bins(level);
  return shuffle(WASTE.filter((w) => allowed.includes(w.bin)), rng(seed)).slice(0, level <= 1 ? 6 : level === 2 ? 8 : 10);
};

// ---------- Objetos escondidos ----------
export const objectsFor = (level: number) => (level <= 1 ? 4 : level === 2 ? 6 : 8);
export const OBJECT_NAMES = ['Estrella', 'Llave', 'Hoja', 'Bellota', 'Hongo', 'Pluma', 'Caracola', 'Engranaje'];
export function hiddenLayout(seed: number, count: number) {
  const r = rng(seed);
  const spots: { x: number; y: number }[] = [];
  let guard = 0;
  while (spots.length < count && guard++ < 400) {
    const p = { x: 8 + r() * 84, y: 12 + r() * 76 };
    if (spots.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 14)) spots.push(p);
  }
  return shuffle(OBJECT_NAMES, r).slice(0, count).map((name, i) => ({ id: i, name, ...(spots[i] ?? { x: 10 + i * 10, y: 50 }) }));
}
