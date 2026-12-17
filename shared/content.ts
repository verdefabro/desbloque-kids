/**
 * Catálogo efectivo = catálogo base + cambios del panel administrativo (altas, ediciones y desactivaciones).
 * Las validaciones viven acá para que el servidor rechace cualquier contenido mal formado, venga de donde venga.
 */
import { ACCESSORIES, CHARACTERS, EGGS, GAMES, HIDDEN, MISSIONS, PLACES } from './catalog.js';
import type { Accessory, Character, EggType, GameMeta, HiddenObject, Mission, MissionStep, Place } from './types.js';
import { AGE_BANDS, RARITIES, SLOTS } from './types.js';

export type ContentKind = 'accessory' | 'egg' | 'mission' | 'place' | 'game' | 'character';
export const CONTENT_KINDS: ContentKind[] = ['accessory', 'egg', 'mission', 'place', 'game', 'character'];

export interface Catalog {
  accessories: Accessory[]; eggs: EggType[]; missions: Mission[]; places: Place[]; games: GameMeta[]; characters: Character[]; hidden: HiddenObject[];
}
export interface ContentOverride { kind: ContentKind; id: string; active: boolean; data?: unknown; updatedAt?: number }

export interface Flags { worldOpen: boolean; eggs: boolean; missions: boolean; communityInfo: boolean; signups: boolean }
export const DEFAULT_FLAGS: Flags = { worldOpen: true, eggs: true, missions: true, communityInfo: true, signups: true };
export const FLAG_LABEL: Record<keyof Flags, string> = {
  worldOpen: 'Mundo abierto (si se apaga, solo queda la página informativa)', eggs: 'Huevos misteriosos', missions: 'Misiones',
  communityInfo: 'Información comunitaria de desbloque.ar', signups: 'Altas de perfiles infantiles nuevos',
};

export const KNOWN_ART_KEYS = new Set(ACCESSORIES.map((a) => a.artKey));

export const baseCatalog = (): Catalog => ({
  accessories: structuredClone(ACCESSORIES), eggs: structuredClone(EGGS), missions: structuredClone(MISSIONS), places: structuredClone(PLACES),
  games: structuredClone(GAMES), characters: structuredClone(CHARACTERS), hidden: structuredClone(HIDDEN),
});

const KEY: Record<ContentKind, keyof Omit<Catalog, 'hidden'>> = {
  accessory: 'accessories', egg: 'eggs', mission: 'missions', place: 'places', game: 'games', character: 'characters',
};

export function buildCatalog(overrides: ContentOverride[]): Catalog {
  const c = baseCatalog();
  for (const o of overrides) {
    const list = c[KEY[o.kind]] as { id: string; active: boolean }[];
    const i = list.findIndex((x) => x.id === o.id);
    if (o.data !== undefined) {
      const v = validateContent(o.kind, { ...(o.data as object), id: o.id, active: o.active }, c);
      if (!('value' in v)) continue; // un registro viejo inválido no debe romper el sitio
      if (i >= 0) list[i] = v.value as never; else list.push(v.value as never);
    } else if (i >= 0) list[i].active = o.active;
  }
  return c;
}

type Res<T> = { value: T } | { error: string };
const ID = /^[a-z0-9-]{2,40}$/;
const txt = (v: unknown, max: number, min = 1) => (typeof v === 'string' && v.trim().length >= min && v.trim().length <= max ? v.trim() : null);
const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null);
const bands = (v: unknown) => (Array.isArray(v) && v.length > 0 && v.every((x) => AGE_BANDS.includes(x)) ? (v as Mission['ageBands']) : null);
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

/** Quita marcas y enlaces: el contenido infantil no admite publicidad ni vínculos externos. */
export const hasLink = (s: string) => /https?:\/\/|www\.|@\w+\.\w+|\b\d{8,}\b/i.test(s);

function steps(v: unknown): Res<MissionStep[]> {
  if (!Array.isArray(v) || v.length < 1 || v.length > 8) return { error: 'La misión necesita entre 1 y 8 pasos.' };
  const out: MissionStep[] = [];
  const seen = new Set<string>();
  for (const s of v as Record<string, unknown>[]) {
    const id = typeof s?.id === 'string' && /^[a-z0-9-]{1,12}$/.test(s.id) ? s.id : null;
    if (!id || seen.has(id)) return { error: 'Cada paso necesita un id corto y único.' };
    seen.add(id);
    if (s.type === 'learn') {
      const title = txt(s.title, 60), text = txt(s.text, 500);
      if (!title || !text) return { error: `Paso ${id}: título (hasta 60) y texto (hasta 500) obligatorios.` };
      out.push({ id, type: 'learn', title, text });
    } else if (s.type === 'quiz') {
      const question = txt(s.question, 140), explain = txt(s.explain, 240);
      const options = Array.isArray(s.options) ? s.options.map((o) => txt(o, 80)) : [];
      if (!question || !explain || options.length < 2 || options.length > 4 || options.some((o) => !o)) return { error: `Paso ${id}: pregunta, explicación y de 2 a 4 opciones.` };
      const answer = Number(s.answer);
      if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return { error: `Paso ${id}: respuesta correcta inválida.` };
      out.push({ id, type: 'quiz', question, options: options as string[], answer, explain });
    } else if (s.type === 'withAdult') {
      const title = txt(s.title, 60), text = txt(s.text, 400), safety = txt(s.safety, 240);
      if (!title || !text || !safety) return { error: `Paso ${id}: toda actividad con un adulto lleva título, texto y aviso de seguridad.` };
      out.push({ id, type: 'withAdult', title, text, safety });
    } else return { error: `Paso ${id}: tipo desconocido.` };
  }
  for (const s of out) {
    const all = JSON.stringify(s);
    if (hasLink(all)) return { error: 'El contenido infantil no puede incluir enlaces, correos ni teléfonos.' };
  }
  return { value: out };
}

export function validateContent(kind: ContentKind, raw: unknown, cat: Catalog): Res<unknown> {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const id = typeof d.id === 'string' && ID.test(d.id) ? d.id : null;
  if (!id) return { error: 'El id solo admite minúsculas, números y guiones (2 a 40).' };
  const active = d.active !== false;
  const name = txt(d.name ?? d.title, 60);
  if (kind !== 'game' && kind !== 'mission' && !name) return { error: 'Falta el nombre (hasta 60 caracteres).' };
  if (name && hasLink(name)) return { error: 'No se admiten enlaces en los textos.' };

  if (kind === 'accessory') {
    if (!SLOTS.includes(d.slot as never)) return { error: 'Ranura inválida.' };
    if (!RARITIES.includes(d.rarity as never)) return { error: 'Rareza inválida.' };
    if (typeof d.artKey !== 'string' || !KNOWN_ART_KEYS.has(d.artKey)) return { error: 'Ese dibujo no existe: elegí uno del catálogo.' };
    const base = cat.accessories.find((a) => a.artKey === d.artKey);
    if (base && base.slot !== d.slot) return { error: 'Ese dibujo es de otra ranura.' };
    const tint = d.tint === undefined || d.tint === '' ? undefined : hex(d.tint);
    if (tint === null) return { error: 'El color debe ser #RRGGBB.' };
    return { value: { id, name: name as string, slot: d.slot as Accessory['slot'], rarity: d.rarity as Accessory['rarity'], artKey: d.artKey, tint, source: d.source === 'free' ? 'free' : 'egg', active } satisfies Accessory };
  }
  if (kind === 'egg') {
    const place = cat.places.find((p) => p.id === d.placeId);
    if (!place) return { error: 'Lugar inexistente.' };
    const pool = Array.isArray(d.pool) ? [...new Set(d.pool.map(String))] : [];
    if (pool.length < 2 || pool.length > 30 || pool.some((p) => !cat.accessories.some((a) => a.id === p && a.source === 'egg'))) return { error: 'El pozo necesita de 2 a 30 accesorios existentes de tipo huevo.' };
    let season: EggType['season'];
    if (d.season) {
      const s = d.season as Record<string, unknown>;
      const from = date(s.from), to = date(s.to);
      if (!from || !to || from > to) return { error: 'Temporada: fechas AAAA-MM-DD, con inicio anterior al fin.' };
      season = { from, to };
    }
    return { value: { id, name: name as string, placeId: place.id, pool, season, active } satisfies EggType };
  }
  if (kind === 'mission') {
    const title = txt(d.title, 60), intro = txt(d.intro, 300);
    if (!title || !intro) return { error: 'La misión necesita título e introducción.' };
    if (hasLink(title) || hasLink(intro)) return { error: 'No se admiten enlaces en los textos.' };
    const ab = bands(d.ageBands); if (!ab) return { error: 'Elegí al menos una franja de edad.' };
    if (!['animal', 'nature', 'community'].includes(String(d.area))) return { error: 'Área inválida.' };
    if (!cat.characters.some((c) => c.id === d.character)) return { error: 'Personaje inexistente.' };
    if (!cat.places.some((p) => p.id === d.placeId)) return { error: 'Lugar inexistente.' };
    const st = steps(d.steps); if ('error' in st) return st;
    const r = (d.reward ?? {}) as Record<string, unknown>;
    const stars = Number(r.stars), eggs = Number(r.eggs);
    if (!Number.isInteger(stars) || stars < 0 || stars > 10 || !Number.isInteger(eggs) || eggs < 0 || eggs > 2) return { error: 'Recompensa: de 0 a 10 estrellas y de 0 a 2 huevos.' };
    const itemId = typeof r.itemId === 'string' && cat.accessories.some((a) => a.id === r.itemId) ? r.itemId : undefined;
    return { value: { id, title, area: d.area, character: d.character, placeId: d.placeId, ageBands: ab, intro, steps: st.value, reward: { stars, eggs, itemId }, active } as Mission };
  }
  if (kind === 'place') {
    const blurb = txt(d.blurb, 140), color = hex(d.color), ab = bands(d.ageBands);
    const x = Number(d.x), y = Number(d.y);
    if (!blurb || !color || !ab || !(x >= 5 && x <= 95 && y >= 5 && y <= 95)) return { error: 'Lugar: descripción, color #RRGGBB, edades y posición (5 a 95).' };
    if (!cat.characters.some((c) => c.id === d.character)) return { error: 'Personaje inexistente.' };
    return { value: { id, name, character: d.character, blurb, color, ageBands: ab, x, y, active } as Place };
  }
  if (kind === 'game') {
    const base = cat.games.find((g) => g.id === id);
    if (!base) return { error: 'Los minijuegos nuevos requieren código: desde el panel solo se editan los existentes.' };
    const nm = txt(d.name, 60), blurb = txt(d.blurb, 140), ab = bands(d.ageBands);
    if (!nm || !blurb || !ab || !cat.places.some((p) => p.id === d.placeId)) return { error: 'Juego: nombre, descripción, edades y lugar existente.' };
    if (hasLink(nm) || hasLink(blurb)) return { error: 'No se admiten enlaces en los textos.' };
    return { value: { ...base, name: nm, blurb, ageBands: ab, placeId: d.placeId as string, active } as GameMeta };
  }
  // character
  const base = cat.characters.find((c) => c.id === id);
  if (!base) return { error: 'Los personajes nuevos requieren su arte oficial: se incorporan por código.' };
  const personality = txt(d.personality, 240), role = txt(d.role, 60);
  if (!personality || !role) return { error: 'Personaje: rol y personalidad.' };
  if (hasLink(personality) || hasLink(role)) return { error: 'No se admiten enlaces en los textos.' };
  const lines: Character['lines'] = {};
  for (const [k, v] of Object.entries((d.lines ?? base.lines) as Record<string, unknown>)) {
    if (!/^[a-z]{2,12}$/.test(k) || !Array.isArray(v) || v.length > 12) return { error: 'Frases inválidas.' };
    const arr = v.map((s) => txt(s, 140));
    if (arr.some((s) => !s || hasLink(s))) return { error: 'Cada frase admite hasta 140 caracteres y sin enlaces.' };
    lines[k] = arr as string[];
  }
  return { value: { ...base, role, personality, lines, active } as Character };
}

/** Vista pública del catálogo: sin respuestas correctas de las misiones (las valida el servidor) y solo lo activo. */
export function publicCatalog(c: Catalog, today: string) {
  const eggInSeason = (e: EggType) => e.active && (!e.season || (today >= e.season.from && today <= e.season.to));
  return {
    accessories: c.accessories.filter((a) => a.active),
    eggs: c.eggs.filter(eggInSeason).map(({ id, name, placeId }) => ({ id, name, placeId })),
    places: c.places.filter((p) => p.active), games: c.games.filter((g) => g.active), characters: c.characters.filter((x) => x.active),
    hidden: c.hidden,
    missions: c.missions.filter((m) => m.active).map((m) => ({
      ...m, steps: m.steps.map((s) => (s.type === 'quiz' ? { id: s.id, type: s.type, question: s.question, options: s.options } : s)),
    })),
  };
}
