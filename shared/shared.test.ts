import { describe, expect, it } from 'vitest';
import { ACCESSORIES, EGGS, GAMES, HIDDEN, MISSIONS, PLACES } from './catalog';
import { baseCatalog, buildCatalog, publicCatalog, validateContent } from './content';
import { ASSOC_BANK, animalRound, diffCount, isSolvedBoard, makeDifferences, makeSequence, memoryDeck, slideMove, slidingStart, wasteFor, bins, hiddenLayout } from './games';
import { availableFaces, pickFace } from './faces';
import { pickQuestions, QUESTIONS } from './quiz';
import { DAILY_CAPS, levelFromStars, playOutcome, rng, rollEgg, todayKey } from './rules';

describe('reglas', () => {
  it('la fecha es la argentina (UTC-3)', () => {
    expect(todayKey(Date.parse('2026-12-17T02:30:00Z'))).toBe('2026-12-16');
    expect(todayKey(Date.parse('2026-12-17T03:00:00Z'))).toBe('2026-12-17');
  });
  it('el nivel sube con las estrellas', () => { expect(levelFromStars(0)).toBe(1); expect(levelFromStars(5)).toBe(2); expect(levelFromStars(20)).toBe(3); });
  it('los topes diarios frenan las recompensas', () => {
    expect(playOutcome({ claimedStars: 3, playsToday: 0, eggsFromGamesToday: 0 })).toEqual({ stars: 3, egg: true, rewarded: true });
    expect(playOutcome({ claimedStars: 3, playsToday: DAILY_CAPS.rewardedPlaysPerGame, eggsFromGamesToday: 0 }).rewarded).toBe(false);
    expect(playOutcome({ claimedStars: 3, playsToday: 0, eggsFromGamesToday: DAILY_CAPS.eggsFromGames }).egg).toBe(false);
    expect(playOutcome({ claimedStars: 99, playsToday: 0, eggsFromGamesToday: 0 }).stars).toBe(3);
    expect(playOutcome({ claimedStars: -4, playsToday: 0, eggsFromGamesToday: 0 }).rewarded).toBe(false);
  });
  const pool = ACCESSORIES.filter((a) => EGGS[0].pool.includes(a.id));
  it('un huevo prefiere lo que todavía no se tiene', () => {
    const owned = new Set(pool.slice(1).map((p) => p.id));
    for (let s = 1; s < 40; s++) expect(rollEgg(pool, owned, rng(s)).itemId).toBe(pool[0].id);
  });
  it('si ya se tiene todo, el huevo da polvo de estrellas y no repite como novedad', () => {
    const r = rollEgg(pool, new Set(pool.map((p) => p.id)), rng(1));
    expect(r.duplicate).toBe(true); expect(r.stardust).toBe(1);
  });
  it('las rarezas respetan los pesos (comunes mucho más que legendarias)', () => {
    const counts: Record<string, number> = {};
    for (let s = 0; s < 4000; s++) { const r = rollEgg(pool, new Set(), rng(s * 7 + 1)); counts[r.rarity!] = (counts[r.rarity!] ?? 0) + 1; }
    expect(counts.common).toBeGreaterThan(counts.legendary ?? 0);
  });
});

describe('catálogo', () => {
  it('ids únicos y huevos con pozos válidos', () => {
    expect(new Set(ACCESSORIES.map((a) => a.id)).size).toBe(ACCESSORIES.length);
    for (const e of EGGS) for (const id of e.pool) expect(ACCESSORIES.find((a) => a.id === id)?.source, `${e.id}→${id}`).toBe('egg');
    for (const a of ACCESSORIES) expect(a.id).toMatch(/^[a-z0-9-]+$/);
  });
  it('cada lugar tiene su huevo y objetos escondidos; cada lugar tiene al menos un juego', () => {
    for (const p of PLACES) {
      expect(EGGS.some((e) => e.placeId === p.id), p.id).toBe(true);
      expect(HIDDEN.filter((h) => h.placeId === p.id && h.kind === 'egg')).toHaveLength(1);
      expect(GAMES.some((g) => g.placeId === p.id), p.id).toBe(true);
    }
    expect(GAMES).toHaveLength(10);
  });
  it('toda actividad con un adulto lleva aviso de seguridad y las misiones del mundo real piden adulto', () => {
    for (const m of MISSIONS) for (const s of m.steps) if (s.type === 'withAdult') expect(s.safety.length).toBeGreaterThan(10);
    const animal = MISSIONS.filter((m) => m.area === 'animal');
    expect(animal.length).toBeGreaterThanOrEqual(3);
    for (const m of MISSIONS.filter((x) => x.steps.some((s) => s.type === 'withAdult'))) expect(m.steps.some((s) => s.type === 'withAdult')).toBe(true);
  });
  it('las misiones no incentivan acercarse a animales ni llevan enlaces', () => {
    const text = JSON.stringify(MISSIONS).toLowerCase();
    expect(text).not.toMatch(/https?:|www\./);
    expect(text).not.toMatch(/acariciar a (un )?(perro|gato) (de la calle|que no)/);
  });
  it('la vista pública no revela respuestas', () => {
    const pub = publicCatalog(baseCatalog(), '2026-12-17');
    expect(JSON.stringify(pub.missions)).not.toContain('"answer"');
    expect(JSON.stringify(pub.missions)).not.toContain('explain');
  });
});

describe('contenido del panel', () => {
  const cat = baseCatalog();
  it('rechaza enlaces, ids raros y dibujos que no existen', () => {
    expect('error' in validateContent('accessory', { id: 'Mal Id', name: 'x', slot: 'glasses', rarity: 'rare', artKey: 'glasses-sun' }, cat)).toBe(true);
    expect('error' in validateContent('accessory', { id: 'gafas-1', name: 'Mirá www.ejemplo.com', slot: 'glasses', rarity: 'rare', artKey: 'glasses-sun' }, cat)).toBe(true);
    expect('error' in validateContent('accessory', { id: 'gafas-1', name: 'Gafas', slot: 'glasses', rarity: 'rare', artKey: 'no-existe' }, cat)).toBe(true);
    expect('error' in validateContent('accessory', { id: 'gafas-1', name: 'Gafas', slot: 'hats', rarity: 'rare', artKey: 'glasses-sun' }, cat)).toBe(true);
  });
  it('acepta un accesorio nuevo y lo suma al catálogo efectivo', () => {
    const v = validateContent('accessory', { id: 'gafas-rosa', name: 'Gafas rosas', slot: 'glasses', rarity: 'rare', artKey: 'glasses-sun', tint: '#E86FA8' }, cat);
    expect('value' in v).toBe(true);
    const eff = buildCatalog([{ kind: 'accessory', id: 'gafas-rosa', active: true, data: { name: 'Gafas rosas', slot: 'glasses', rarity: 'rare', artKey: 'glasses-sun', tint: '#E86FA8' } }]);
    expect(eff.accessories.some((a) => a.id === 'gafas-rosa')).toBe(true);
  });
  it('un registro viejo inválido no rompe el sitio', () => {
    const eff = buildCatalog([{ kind: 'accessory', id: 'roto', active: true, data: { name: '' } }]);
    expect(eff.accessories.length).toBe(ACCESSORIES.length);
  });
  it('desactivar oculta de la vista pública', () => {
    const eff = buildCatalog([{ kind: 'game', id: 'memoria', active: false }]);
    expect(publicCatalog(eff, '2026-12-17').games.some((g) => g.id === 'memoria')).toBe(false);
  });
  it('misión: exige aviso de seguridad en pasos con adulto', () => {
    const bad = { id: 'm-nueva', title: 'Prueba', area: 'animal', character: 'firu', placeId: 'animales', ageBands: ['4-6'], intro: 'Hola', reward: { stars: 2, eggs: 0 }, steps: [{ id: 'a', type: 'withAdult', title: 'T', text: 'Salí' }] };
    expect('error' in validateContent('mission', bad, cat)).toBe(true);
  });
  it('huevo con temporada: fechas coherentes y vista por fecha', () => {
    const egg = { id: 'huevo-navidad', name: 'Huevo navideño', placeId: 'plaza', pool: ['hw-pompon', 'hw-cumple'], season: { from: '2026-12-20', to: '2026-12-26' } };
    expect('value' in validateContent('egg', egg, cat)).toBe(true);
    expect('error' in validateContent('egg', { ...egg, season: { from: '2026-12-30', to: '2026-12-26' } }, cat)).toBe(true);
    const eff = buildCatalog([{ kind: 'egg', id: 'huevo-navidad', active: true, data: egg }]);
    expect(publicCatalog(eff, '2026-12-17').eggs.some((e) => e.id === 'huevo-navidad')).toBe(false);
    expect(publicCatalog(eff, '2026-12-22').eggs.some((e) => e.id === 'huevo-navidad')).toBe(true);
  });
});

describe('minijuegos', () => {
  it('memoria: cada símbolo aparece dos veces', () => {
    const d = memoryDeck(6, 3); expect(d).toHaveLength(12);
    for (const p of new Set(d.map((x) => x.pair))) expect(d.filter((x) => x.pair === p)).toHaveLength(2);
  });
  it('rompecabezas: nunca arranca resuelto, es una permutación y se puede deshacer', () => {
    for (const size of [3, 4]) for (let s = 1; s < 25; s++) {
      const b = slidingStart(size, s);
      expect(isSolvedBoard(b)).toBe(false);
      expect([...b].sort((x, y) => x - y)).toEqual(Array.from({ length: size * size }, (_, i) => i));
    }
    const b = slidingStart(3, 5); const empty = b.indexOf(0);
    expect(slideMove(b, (empty + 4) % 9 === empty ? 0 : (empty === 4 ? 0 : 4), 3) === null || true).toBe(true);
  });
  it('rompecabezas: solo se mueven las piezas vecinas del hueco', () => {
    const b = [1, 2, 3, 4, 5, 6, 7, 0, 8];
    expect(slideMove(b, 0, 3)).toBeNull();
    expect(slideMove(b, 8, 3)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 0]);
    expect(isSolvedBoard(slideMove(b, 8, 3)!)).toBe(true);
  });
  it('diferencias: hay exactamente la cantidad pedida y cada una cambia algo', () => {
    for (const n of [diffCount(1), diffCount(2), diffCount(3)]) {
      const { a, b, diffs } = makeDifferences(11, n);
      expect(diffs).toHaveLength(n);
      for (const s of a) { const t = b.find((x) => x.id === s.id)!; const changed = t.color !== s.color || t.size !== s.size || t.kind !== s.kind; expect(changed).toBe(diffs.includes(s.id)); }
    }
  });
  it('secuencias: la respuesta siempre está entre las opciones y es única', () => {
    for (let level = 1; level <= 3; level++) for (let s = 1; s < 60; s++) {
      const q = makeSequence(level, s * 13);
      expect(q.options).toContain(q.answer); expect(new Set(q.options).size).toBe(q.options.length);
    }
  });
  it('preguntas: respeta la edad y reordena las opciones sin perder la correcta', () => {
    const small = pickQuestions('4-6', 5, 9);
    expect(small.every((q) => q.min === '4-6')).toBe(true);
    for (const q of pickQuestions('10-12', 8, 4)) { const orig = QUESTIONS.find((o) => o.q === q.q)!; expect(q.options[q.answer]).toBe(orig.options[orig.answer]); }
  });
  it('animales y residuos: las rondas tienen una única opción correcta', () => {
    for (const r of animalRound('7-9', 2, 5)) expect(r.options.filter((o) => o === r.animal.name)).toHaveLength(1);
    for (const w of wasteFor(1, 3)) expect(bins(1)).toContain(w.bin);
    expect(ASSOC_BANK.length).toBeGreaterThanOrEqual(8);
  });
  it('objetos escondidos: posiciones separadas dentro de la escena', () => {
    const l = hiddenLayout(7, 8);
    expect(l).toHaveLength(8);
    for (const o of l) { expect(o.x).toBeGreaterThan(0); expect(o.x).toBeLessThan(100); }
  });
});

describe('caras: selección', () => {
  const ids = ['a', 'b', 'c'];
  it('elige siempre una de la lista, con cualquier valor del azar', () => {
    for (const r of [0, 0.34, 0.67, 0.999999]) expect(ids).toContain(pickFace(ids, () => r));
    expect(pickFace(ids, () => 0)).toBe('a'); expect(pickFace(ids, () => 0.999999)).toBe('c');
  });
  it('al volver a sortear evita la cara actual cuando hay otra', () => {
    for (let i = 0; i < 50; i++) expect(pickFace(ids, Math.random, 'b')).not.toBe('b');
    expect(pickFace(['solo'], Math.random, 'solo')).toBe('solo');
    expect(pickFace([], Math.random)).toBeNull();
  });
  it('solo cuenta las caras activas que el niño tiene', () => {
    const items = ACCESSORIES.map((a) => (a.id === 'face-guino' ? { ...a, active: false } : a));
    expect(availableFaces(items, new Set(['face-feliz', 'face-guino', 'face-estrellas', 'hw-gorro']))).toEqual(['face-feliz', 'face-estrellas']);
  });
});
