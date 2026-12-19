/** Operaciones del niño. Siempre con la sesión de kids de ese perfil; el servidor decide cuánto se gana y qué es suyo. */
import { DAILY_CAPS, MAX_PING_SECONDS, playOutcome, rng, rollEgg, clampStars } from '../../../shared/rules.js';
import type { GameId } from '../../../shared/types.js';
import {
  asDoc, assertTime, ensureFace, getCatalog, loadChild, placeAllowed, pushRecent, rollDay, timeLeft, toKidState, validAvatar, type ChildDoc,
} from '../domain/child.js';
import { completeMission, eggIdForPlace } from '../domain/missions.js';
import { signChildSession, verifyChildSession } from '../lib/auth.js';
import { HttpsError } from '../lib/http.js';
import { bump, normalizeCode, rateLimit, sha256 } from '../lib/util.js';
import type { Ctx } from './ctx.js';
import { randomInt } from 'node:crypto';

/** Carga el perfil de la sesión y revisa que siga vigente (no revocada). */
async function session(c: Ctx) {
  const claims = await verifyChildSession(c.authorization);
  const ch = await loadChild(c.store, claims.childId, claims.guardianUid).catch(() => { throw new HttpsError('unauthenticated', 'Este perfil ya no existe.'); });
  if (ch.sessionVersion !== claims.sv) throw new HttpsError('unauthenticated', 'La sesión terminó. Pedile a un adulto que la vuelva a abrir.');
  return ch;
}

/** Lee el perfil dentro de una transacción, valida la sesión, aplica `fn` y guarda. */
async function mutate<T>(c: Ctx, opts: { enforceTime?: boolean }, fn: (ch: ChildDoc) => T | Promise<T>): Promise<{ out: T; state: ReturnType<typeof toKidState> }> {
  const claims = await verifyChildSession(c.authorization);
  return c.store.transact(async (tx) => {
    const cur = await tx.get(`children/${claims.childId}`);
    if (!cur || cur.guardianUid !== claims.guardianUid || cur.sessionVersion !== claims.sv) throw new HttpsError('unauthenticated', 'La sesión terminó. Pedile a un adulto que la vuelva a abrir.');
    const ch = rollDay(cur as unknown as ChildDoc, c.now);
    if (opts.enforceTime !== false) assertTime(ch);
    const out = await fn(ch);
    ch.lastSeenAt = c.now;
    tx.set(`children/${ch.id}`, asDoc(ch));
    return { out, state: toKidState(ch, c.now) };
  });
}

export async function kidRedeemCode(c: Ctx) {
  const code = normalizeCode(c.data.code);
  await rateLimit(c.store, `redeem:${c.ipHash ?? 'anon'}`, 12, 600, c.now);
  const { cat } = await getCatalog(c.store, c.now);
  if (code.length !== 8) throw new HttpsError('invalid-argument', 'El código tiene 8 letras y números.');
  const hash = sha256(code);
  const res = await c.store.transact(async (tx) => {
    const link = await tx.get(`linkCodes/${hash}`);
    if (!link || Number(link.expiresAt) < c.now) throw new HttpsError('not-found', 'El código no es válido o ya venció. Pedile a un adulto uno nuevo.');
    const cur = await tx.get(`children/${link.childId}`);
    if (!cur) throw new HttpsError('not-found', 'El perfil ya no existe.');
    tx.delete(`linkCodes/${hash}`); // de un solo uso
    const ch = cur as unknown as ChildDoc;
    ensureFace(ch, cat, rng(randomInt(2 ** 31))); // perfiles anteriores: cara inicial, una sola vez
    tx.set(`children/${link.childId}`, { ...asDoc(ch), activeCode: null });
    return ch;
  });
  await bump(c.store, 'sessionsOpened');
  return { token: await signChildSession({ childId: res.id, guardianUid: res.guardianUid, sv: res.sessionVersion }), state: toKidState(res, c.now) };
}

export async function kidState(c: Ctx) {
  let ch = await session(c);
  if (!ch.faceRolled) {
    // Perfil anterior a las caras al azar: se resuelve dentro de una transacción (dos dispositivos a la vez no se pisan)
    // y solo se escriben el avatar y la marca; no cambia lastSeenAt ni ningún otro dato.
    const { cat } = await getCatalog(c.store, c.now);
    ch = await c.store.transact(async (tx) => {
      const cur = await tx.get(`children/${ch.id}`);
      if (!cur) return ch;
      const fresh = cur as unknown as ChildDoc;
      if (ensureFace(fresh, cat, rng(randomInt(2 ** 31)))) tx.set(`children/${fresh.id}`, asDoc(fresh));
      return fresh;
    });
  }
  return { state: toKidState(ch, c.now) };
}

export async function kidPing(c: Ctx) {
  const seconds = Math.min(MAX_PING_SECONDS, Math.max(0, Math.floor(Number(c.data.seconds) || 0)));
  const { state } = await mutate(c, { enforceTime: false }, (ch) => { ch.usage.seconds += seconds; });
  return { state: { todaySeconds: state.todaySeconds, limitSeconds: state.limitSeconds } };
}

export async function kidSaveAvatar(c: Ctx) {
  const { cat } = await getCatalog(c.store, c.now);
  const { state } = await mutate(c, {}, (ch) => {
    ch.avatar = validAvatar(c.data.avatar, new Set(ch.owned), cat);
    ch.faceRolled = true;
    if (ch.recent[0]?.type === 'avatar') ch.recent.shift(); // probar caras seguidas no llena la actividad de «guardó su personaje»
    pushRecent(ch, 'avatar', 'saved', c.now);
  });
  return { state };
}

export async function kidCompleteGame(c: Ctx) {
  const { cat, flags } = await getCatalog(c.store, c.now);
  const gameId = String(c.data.gameId ?? '') as GameId;
  const game = cat.games.find((g) => g.id === gameId && g.active);
  if (!game || !flags.worldOpen) throw new HttpsError('not-found', 'Ese juego no está disponible.');
  const claimed = clampStars(c.data.stars);
  const { out, state } = await mutate(c, {}, (ch) => {
    if (!placeAllowed(ch, game.placeId)) throw new HttpsError('permission-denied', 'Ese lugar no está habilitado en tu perfil.');
    if (!game.ageBands.includes(ch.ageBand)) throw new HttpsError('permission-denied', 'Ese juego no es para tu edad.');
    const outcome = playOutcomeFor(ch, gameId, claimed);
    ch.plays.byGame[gameId] = (ch.plays.byGame[gameId] ?? 0) + 1;
    if (outcome.rewarded) {
      ch.stars += outcome.stars;
      ch.gamesBest[gameId] = Math.max(ch.gamesBest[gameId] ?? 0, outcome.stars);
      if (outcome.egg && flags.eggs) { const id = eggIdForPlace(game.placeId); ch.eggInv[id] = (ch.eggInv[id] ?? 0) + 1; ch.plays.eggsFromGames += 1; }
    }
    pushRecent(ch, 'game', gameId, c.now);
    return { ...outcome, egg: outcome.egg && flags.eggs, capped: !outcome.rewarded && claimed > 0 };
  });
  await bump(c.store, 'gamePlays', 1, gameId);
  return { reward: out, state };
}
function playOutcomeFor(ch: ChildDoc, gameId: string, claimed: number) {
  return playOutcome({ claimedStars: claimed, playsToday: ch.plays.byGame[gameId] ?? 0, eggsFromGamesToday: ch.plays.eggsFromGames });
}

export async function kidFindHidden(c: Ctx) {
  const { cat, flags } = await getCatalog(c.store, c.now);
  const obj = cat.hidden.find((h) => h.id === String(c.data.objectId ?? ''));
  const place = obj && cat.places.find((p) => p.id === obj.placeId && p.active);
  if (!obj || !place || !flags.worldOpen) throw new HttpsError('not-found', 'No hay nada para encontrar ahí.');
  const { out, state } = await mutate(c, {}, (ch) => {
    if (!placeAllowed(ch, place.id)) throw new HttpsError('permission-denied', 'Ese lugar no está habilitado en tu perfil.');
    if (ch.found.ids.includes(obj.id)) return { already: true as const, kind: obj.kind };
    ch.found.ids.push(obj.id);
    if (obj.kind === 'star') ch.stars += 1;
    else if (flags.eggs) { const id = obj.eggId ?? eggIdForPlace(place.id); ch.eggInv[id] = (ch.eggInv[id] ?? 0) + 1; }
    pushRecent(ch, 'found', obj.id, c.now);
    return { already: false as const, kind: obj.kind };
  });
  return { found: out, state };
}

export async function kidOpenEgg(c: Ctx) {
  const { cat, flags } = await getCatalog(c.store, c.now);
  if (!flags.eggs) throw new HttpsError('failed-precondition', 'Los huevos misteriosos están descansando por ahora.');
  const eggId = String(c.data.eggId ?? '');
  const today = new Date(c.now - 3 * 3_600_000).toISOString().slice(0, 10);
  const egg = cat.eggs.find((e) => e.id === eggId && e.active && (!e.season || (today >= e.season.from && today <= e.season.to)));
  if (!egg) throw new HttpsError('not-found', 'Ese huevo no existe o no está en temporada.');
  const pool = cat.accessories.filter((a) => egg.pool.includes(a.id));
  const { out, state } = await mutate(c, {}, (ch) => {
    if ((ch.eggInv[egg.id] ?? 0) < 1) throw new HttpsError('failed-precondition', 'No tenés ese huevo.');
    const r = rollEgg(pool, new Set(ch.owned), rng(randomInt(2 ** 31)));
    ch.eggInv[egg.id] -= 1;
    if (!ch.eggInv[egg.id]) delete ch.eggInv[egg.id];
    if (r.itemId && !r.duplicate) ch.owned.push(r.itemId);
    ch.stardust += r.stardust;
    pushRecent(ch, 'egg', r.itemId ?? 'polvo', c.now);
    return r;
  });
  await bump(c.store, 'eggsOpened');
  return { result: out, state };
}

export async function kidMissionStep(c: Ctx) {
  const { cat, flags } = await getCatalog(c.store, c.now);
  if (!flags.missions) throw new HttpsError('failed-precondition', 'Las misiones están descansando por ahora.');
  const mission = cat.missions.find((m) => m.id === String(c.data.missionId ?? '') && m.active);
  if (!mission) throw new HttpsError('not-found', 'Esa misión no existe.');
  const { out, state } = await mutate(c, {}, (ch) => {
    if (!mission.ageBands.includes(ch.ageBand) || !placeAllowed(ch, mission.placeId)) throw new HttpsError('permission-denied', 'Esa misión no está habilitada en tu perfil.');
    const st = (ch.missions[mission.id] ??= { done: false, steps: [], waiting: [] });
    if (st.done) return { status: 'done' as const };
    const next = mission.steps.find((s) => !st.steps.includes(s.id));
    if (!next) return { status: 'done' as const };
    if (String(c.data.stepId ?? '') !== next.id) throw new HttpsError('failed-precondition', 'Ese no es el paso que sigue.');
    if (st.waiting.includes(next.id)) return { status: 'waiting' as const };
    let result: { status: 'correct' | 'wrong' | 'waiting' | 'step'; explain?: string };
    if (next.type === 'learn') { st.steps.push(next.id); result = { status: 'step' }; }
    else if (next.type === 'quiz') {
      if (Number(c.data.choice) === next.answer) { st.steps.push(next.id); result = { status: 'correct', explain: next.explain }; }
      else return { status: 'wrong' as const, explain: next.explain };
    } else { st.waiting.push(next.id); pushRecent(ch, 'mission', `wait:${mission.id}`, c.now); return { status: 'waiting' as const }; }
    if (mission.steps.every((s) => st.steps.includes(s.id))) {
      const reward = completeMission(ch, mission, c.now);
      return { ...result, completed: true, reward };
    }
    return result;
  });
  if ('completed' in out && out.completed) await bump(c.store, 'missionsDone', 1, mission.id);
  return { step: out, state };
}

export const kidTimeLeft = (ch: ChildDoc) => timeLeft(ch);
export { DAILY_CAPS };
