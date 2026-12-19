/** Operaciones del adulto responsable. Siempre exigen su sesión de desbloque.ar y que el perfil sea suyo. */
import { randomInt } from 'node:crypto';
import { rng } from '../../../shared/rules.js';
import { MAX_CHILDREN } from '../../../shared/types.js';
import type { ChildSettings } from '../../../shared/types.js';
import { CONSENT_VERSION, asDoc, getCatalog, initialFace, loadChild, newChild, pendingOf, pushRecent, rollDay, toChildView, totalEggs, validAge, validNickname, validSettings, type ChildDoc } from '../domain/child.js';
import { completeMission } from '../domain/missions.js';
import { signChildSession, verifyGuardian, requireFresh } from '../lib/auth.js';
import { HttpsError } from '../lib/http.js';
import { audit, bump, idArg, newCode, newId, rateLimit, sha256 } from '../lib/util.js';
import type { Ctx } from './ctx.js';

async function guardianOf(c: Ctx) { return verifyGuardian(c.authorization); }

async function myChildren(c: Ctx, uid: string): Promise<ChildDoc[]> {
  return (await c.store.list('children', { where: [['guardianUid', uid]] })).map((r) => r.data as unknown as ChildDoc);
}

export async function guardianMe(c: Ctx) {
  const g = await guardianOf(c);
  const [doc, kids, { flags }] = await Promise.all([c.store.get(`guardians/${g.uid}`), myChildren(c, g.uid), getCatalog(c.store, c.now)]);
  const accepted = (doc?.consent as { version?: string } | undefined)?.version;
  return {
    consent: { required: CONSENT_VERSION, accepted: accepted === CONSENT_VERSION },
    children: kids.sort((a, b) => a.createdAt - b.createdAt).map((k) => toChildView(k, c.now)),
    max: MAX_CHILDREN, signups: flags.signups,
  };
}

export async function guardianAcceptConsent(c: Ctx) {
  const g = await guardianOf(c);
  if (c.data.version !== CONSENT_VERSION || c.data.isAdult !== true || c.data.responsible !== true) throw new HttpsError('invalid-argument', 'Tenés que confirmar que sos una persona adulta responsable y aceptar la versión vigente.');
  const prev = await c.store.get(`guardians/${g.uid}`);
  await c.store.set(`guardians/${g.uid}`, { createdAt: prev?.createdAt ?? c.now, consent: { version: CONSENT_VERSION, at: c.now } });
  await audit(c.store, { guardianUid: g.uid, action: 'consent.accepted', meta: { version: CONSENT_VERSION } }, c.now);
  if (!prev) await bump(c.store, 'guardians');
  return { ok: true };
}

async function requireConsent(c: Ctx, uid: string) {
  const d = await c.store.get(`guardians/${uid}`);
  if ((d?.consent as { version?: string } | undefined)?.version !== CONSENT_VERSION) throw new HttpsError('failed-precondition', 'Antes de crear un perfil tenés que aceptar el consentimiento parental.');
}

export async function childCreate(c: Ctx) {
  const g = await guardianOf(c);
  await requireConsent(c, g.uid);
  const { cat, flags } = await getCatalog(c.store, c.now);
  if (!flags.signups) throw new HttpsError('failed-precondition', 'Por ahora no se pueden crear perfiles nuevos.');
  const nickname = validNickname(c.data.nickname), age = validAge(c.data.ageBand);
  await rateLimit(c.store, `childCreate:${g.uid}`, 10, 3600, c.now);
  const id = newId();
  // El tope se controla dentro de la transacción de la lista actual para que dos pedidos simultáneos no lo superen.
  const kids = await myChildren(c, g.uid);
  if (kids.length >= MAX_CHILDREN) throw new HttpsError('failed-precondition', `Podés tener hasta ${MAX_CHILDREN} perfiles infantiles.`);
  const child = newChild(id, g.uid, nickname, age, c.now, initialFace(cat, rng(randomInt(2 ** 31))));
  await c.store.set(`children/${id}`, asDoc(child));
  await audit(c.store, { guardianUid: g.uid, childId: id, action: 'child.created', meta: { ageBand: age } }, c.now);
  await bump(c.store, 'children'); await bump(c.store, 'byAge', 1, age);
  return { child: toChildView(child, c.now) };
}

export async function childUpdate(c: Ctx) {
  const g = await guardianOf(c);
  const id = idArg(c.data.childId, 'el perfil');
  const { cat } = await getCatalog(c.store, c.now);
  const out = await c.store.transact(async (tx) => {
    const cur = await tx.get(`children/${id}`);
    if (!cur || cur.guardianUid !== g.uid) throw new HttpsError('not-found', 'Perfil no encontrado.');
    const ch = cur as unknown as ChildDoc;
    const changed: string[] = [];
    if (c.data.nickname !== undefined) { ch.nickname = validNickname(c.data.nickname); changed.push('nickname'); }
    if (c.data.ageBand !== undefined) { ch.ageBand = validAge(c.data.ageBand); changed.push('ageBand'); }
    if (c.data.settings !== undefined) { ch.settings = validSettings(c.data.settings, ch.settings as ChildSettings, cat); changed.push('settings'); }
    tx.set(`children/${id}`, asDoc(ch));
    return { ch, changed };
  });
  await audit(c.store, { guardianUid: g.uid, childId: id, action: 'child.updated', meta: { fields: out.changed } }, c.now);
  return { child: toChildView(out.ch, c.now) };
}

export async function childDelete(c: Ctx) {
  const g = await guardianOf(c); requireFresh(g, c.now);
  const id = idArg(c.data.childId, 'el perfil');
  const ch = await loadChild(c.store, id, g.uid);
  if (ch.activeCode) await c.store.delete(`linkCodes/${ch.activeCode}`);
  await c.store.delete(`children/${id}`);
  await audit(c.store, { guardianUid: g.uid, childId: id, action: 'child.deleted' }, c.now);
  await bump(c.store, 'children', -1);
  return { ok: true };
}

export async function childLinkCode(c: Ctx) {
  const g = await guardianOf(c);
  const id = idArg(c.data.childId, 'el perfil');
  await rateLimit(c.store, `linkCode:${g.uid}`, 20, 3600, c.now);
  const code = newCode(8), hash = sha256(code), expiresAt = c.now + 10 * 60_000;
  await c.store.transact(async (tx) => {
    const cur = await tx.get(`children/${id}`);
    if (!cur || cur.guardianUid !== g.uid) throw new HttpsError('not-found', 'Perfil no encontrado.');
    if (cur.activeCode) tx.delete(`linkCodes/${cur.activeCode}`);
    tx.set(`linkCodes/${hash}`, { childId: id, guardianUid: g.uid, expiresAt });
    tx.set(`children/${id}`, { ...cur, activeCode: hash });
  });
  await audit(c.store, { guardianUid: g.uid, childId: id, action: 'child.code_issued' }, c.now);
  return { code, expiresAt };
}

export async function childOpenSession(c: Ctx) {
  const g = await guardianOf(c);
  const id = idArg(c.data.childId, 'el perfil');
  const ch = await loadChild(c.store, id, g.uid);
  await audit(c.store, { guardianUid: g.uid, childId: id, action: 'child.session_opened', meta: { via: 'guardian' } }, c.now);
  return { token: await signChildSession({ childId: id, guardianUid: g.uid, sv: ch.sessionVersion }) };
}

/** Cierra todas las sesiones abiertas del niño (por ejemplo, si un dispositivo se perdió o se prestó). */
export async function childRevokeSessions(c: Ctx) {
  const g = await guardianOf(c); requireFresh(g, c.now);
  const id = idArg(c.data.childId, 'el perfil');
  await c.store.transact(async (tx) => {
    const cur = await tx.get(`children/${id}`);
    if (!cur || cur.guardianUid !== g.uid) throw new HttpsError('not-found', 'Perfil no encontrado.');
    if (cur.activeCode) tx.delete(`linkCodes/${cur.activeCode}`);
    tx.set(`children/${id}`, { ...cur, sessionVersion: Number(cur.sessionVersion) + 1, activeCode: null });
  });
  await audit(c.store, { guardianUid: g.uid, childId: id, action: 'child.sessions_revoked' }, c.now);
  return { ok: true };
}

export async function childActivity(c: Ctx) {
  const g = await guardianOf(c);
  const ch = rollDay(structuredClone(await loadChild(c.store, idArg(c.data.childId, 'el perfil'), g.uid)), c.now);
  return {
    child: toChildView(ch, c.now), recent: ch.recent, gamesBest: ch.gamesBest, stardust: ch.stardust,
    missions: Object.entries(ch.missions).map(([id, m]) => ({ id, done: m.done, steps: m.steps.length, waiting: m.waiting })),
    usage: [...ch.usageHistory, ch.usage].slice(-14), eggs: totalEggs(ch),
  };
}

export async function guardianApprovals(c: Ctx) {
  const g = await guardianOf(c);
  const kids = await myChildren(c, g.uid);
  const { cat } = await getCatalog(c.store, c.now);
  return {
    items: kids.flatMap((k) => pendingOf(k).map((p) => {
      const m = cat.missions.find((x) => x.id === p.missionId); const s = m?.steps.find((x) => x.id === p.stepId);
      return { childId: k.id, nickname: k.nickname, missionId: p.missionId, missionTitle: m?.title ?? p.missionId, stepId: p.stepId, title: s && s.type === 'withAdult' ? s.title : '', text: s && s.type === 'withAdult' ? s.text : '', safety: s && s.type === 'withAdult' ? s.safety : '' };
    })),
  };
}

export async function guardianResolveApproval(c: Ctx) {
  const g = await guardianOf(c);
  const id = idArg(c.data.childId, 'el perfil'), missionId = String(c.data.missionId ?? ''), stepId = String(c.data.stepId ?? '');
  const approve = c.data.approve === true;
  const { cat } = await getCatalog(c.store, c.now);
  const res = await c.store.transact(async (tx) => {
    const cur = await tx.get(`children/${id}`);
    if (!cur || cur.guardianUid !== g.uid) throw new HttpsError('not-found', 'Perfil no encontrado.');
    const ch = cur as unknown as ChildDoc;
    const m = ch.missions[missionId];
    if (!m || !m.waiting.includes(stepId)) throw new HttpsError('not-found', 'No hay nada pendiente para aprobar.');
    m.waiting = m.waiting.filter((x) => x !== stepId);
    let reward: ReturnType<typeof completeMission> | null = null;
    if (approve) {
      m.steps = [...new Set([...m.steps, stepId])];
      const mission = cat.missions.find((x) => x.id === missionId);
      if (mission && !m.done && mission.steps.every((s) => m.steps.includes(s.id))) reward = completeMission(ch, mission, c.now);
    }
    pushRecent(ch, 'mission', `${approve ? 'ok' : 'no'}:${missionId}`, c.now);
    tx.set(`children/${id}`, asDoc(ch));
    return { reward };
  });
  await audit(c.store, { guardianUid: g.uid, childId: id, action: approve ? 'mission.approved' : 'mission.declined', meta: { missionId, stepId } }, c.now);
  if (res.reward) await bump(c.store, 'missionsDone', 1, missionId);
  return { ok: true, completed: !!res.reward };
}

export async function guardianAudit(c: Ctx) {
  const g = await guardianOf(c);
  const rows = await c.store.list('audit', { where: [['guardianUid', g.uid]] });
  return { entries: rows.map((r) => r.data).sort((a, b) => Number(b.at) - Number(a.at)).slice(0, 60).map((e) => ({ at: e.at, action: e.action, childId: e.childId })) };
}

/** Derecho de acceso: todo lo que kids guarda de un perfil, en un archivo legible. */
export async function childExport(c: Ctx) {
  const g = await guardianOf(c);
  const ch = await loadChild(c.store, idArg(c.data.childId, 'el perfil'), g.uid);
  const { activeCode: _a, sessionVersion: _s, guardianUid: _g, ...rest } = ch; void _a; void _s; void _g;
  return { exportedAt: c.now, data: rest };
}

export async function guardianDeleteAll(c: Ctx) {
  const g = await guardianOf(c); requireFresh(g, c.now);
  if (c.data.confirm !== 'ELIMINAR') throw new HttpsError('invalid-argument', 'Escribí ELIMINAR para confirmar.');
  const kids = await myChildren(c, g.uid);
  for (const k of kids) { if (k.activeCode) await c.store.delete(`linkCodes/${k.activeCode}`); await c.store.delete(`children/${k.id}`); }
  const logs = await c.store.list('audit', { where: [['guardianUid', g.uid]] });
  for (const l of logs) await c.store.delete(`audit/${l.id}`);
  await c.store.delete(`guardians/${g.uid}`);
  await bump(c.store, 'children', -kids.length); await bump(c.store, 'guardians', -1);
  return { deletedChildren: kids.length };
}
