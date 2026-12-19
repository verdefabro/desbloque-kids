import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dispatch } from '../api/_lib/dispatch';
import { setGuardianVerifierForTests, setJwksForTests, verifyGuardian } from '../api/_lib/lib/auth';
import { HttpsError } from '../api/_lib/lib/http';
import { SignJWT, exportJWK, generateKeyPair, createLocalJWKSet } from 'jose';
import { MemoryStore } from '../api/_lib/lib/store';
import { purge } from '../api/_lib/jobs/retention';
import { resetCommunityCache, toKidShops } from '../api/_lib/handlers/publicApi';
import { CONSENT_VERSION } from '../api/_lib/domain/child';

let store: MemoryStore; let clock: number;
// Los tokens de prueba: "g:<uid>[:old]". "old" simula un inicio de sesión de hace una hora.
const gToken = (uid: string, old = false) => `Bearer g:${uid}${old ? ':old' : ''}`;
beforeEach(() => {
  store = new MemoryStore(); clock = Date.parse('2026-12-17T15:00:00Z'); resetCommunityCache();
  process.env.KIDS_ADMIN_UIDS = 'admin1';
  setGuardianVerifierForTests(async (t) => {
    const m = /^g:([^:]+)(:old)?$/.exec(t);
    if (!m) throw new HttpsError('unauthenticated', 'x');
    return { uid: m[1], authTime: Math.floor(clock / 1000) - (m[2] ? 3600 : 5), emailVerified: true };
  });
});
const call = async (name: string, auth: string | undefined, data: object = {}, ip = '1.2.3.4') => {
  const r = await dispatch(name, 'POST', auth, { data }, { ip }, store, clock);
  return { status: r.status, body: r.body as { result?: any; error?: { code: string; message: string } } };
};
async function family(uid = 'u1', nick = 'Lola', age = '7-9') {
  await call('guardianAcceptConsent', gToken(uid), { version: CONSENT_VERSION, isAdult: true, responsible: true });
  const r = await call('childCreate', gToken(uid), { nickname: nick, ageBand: age });
  expect(r.status).toBe(200);
  const childId = r.body.result.child.id as string;
  const s = await call('childOpenSession', gToken(uid), { childId });
  return { childId, kid: `Bearer ${s.body.result.token}` };
}

describe('cuentas familiares', () => {
  it('sin sesión de adulto no se entra', async () => {
    expect((await call('guardianMe', undefined)).status).toBe(401);
    expect((await call('guardianMe', 'Bearer basura')).status).toBe(401);
  });
  it('exige consentimiento parental antes de crear un perfil', async () => {
    const r = await call('childCreate', gToken('u1'), { nickname: 'Lola', ageBand: '7-9' });
    expect(r.status).toBe(412);
    expect((await call('guardianAcceptConsent', gToken('u1'), { version: CONSENT_VERSION, isAdult: false, responsible: true })).status).toBe(400);
    expect((await call('guardianAcceptConsent', gToken('u1'), { version: 'vieja', isAdult: true, responsible: true })).status).toBe(400);
  });
  it('guarda solo el apodo y la franja de edad (sin datos personales)', async () => {
    const { childId } = await family();
    const d = (await store.get(`children/${childId}`))!;
    expect(Object.keys(d).sort()).not.toContain('email'); expect(JSON.stringify(d)).not.toMatch(/@|birth|nacimiento|dni|phone|tel/i);
    const g = (await store.get('guardians/u1'))!;
    expect(JSON.stringify(g)).not.toMatch(/@/);
  });
  it('valida el apodo y el tope de perfiles', async () => {
    await call('guardianAcceptConsent', gToken('u1'), { version: CONSENT_VERSION, isAdult: true, responsible: true });
    for (const bad of ['', 'x'.repeat(40), 'www.sitio.com', '<b>', 'a@b.com']) expect((await call('childCreate', gToken('u1'), { nickname: bad, ageBand: '7-9' })).status, bad).toBe(400);
    expect((await call('childCreate', gToken('u1'), { nickname: 'Ok', ageBand: '3-4' })).status).toBe(400);
    for (let i = 0; i < 6; i++) expect((await call('childCreate', gToken('u1'), { nickname: `Peque ${i}`, ageBand: '4-6' })).status).toBe(200);
    expect((await call('childCreate', gToken('u1'), { nickname: 'Séptimo', ageBand: '4-6' })).status).toBe(412);
  });
  it('un adulto no puede ver ni tocar los perfiles de otro', async () => {
    const { childId } = await family('u1');
    for (const op of ['childUpdate', 'childActivity', 'childOpenSession', 'childLinkCode', 'childExport', 'childDelete', 'childRevokeSessions']) {
      expect((await call(op, gToken('u2'), { childId, nickname: 'Hack' })).status, op).toBe(404);
    }
    expect((await call('guardianMe', gToken('u2'))).body.result.children).toHaveLength(0);
  });
  it('las acciones sensibles exigen un inicio de sesión reciente', async () => {
    const { childId } = await family();
    expect((await call('childDelete', gToken('u1', true), { childId })).body.error?.code).toBe('reauth-required');
    expect((await call('childRevokeSessions', gToken('u1', true), { childId })).body.error?.code).toBe('reauth-required');
    expect((await call('guardianDeleteAll', gToken('u1', true), { confirm: 'ELIMINAR' })).body.error?.code).toBe('reauth-required');
    expect((await call('childDelete', gToken('u1'), { childId })).status).toBe(200);
    expect(await store.get(`children/${childId}`)).toBeNull();
  });
  it('borrar todo elimina perfiles, consentimiento y registros', async () => {
    await family('u1', 'A'); await call('childCreate', gToken('u1'), { nickname: 'B', ageBand: '4-6' });
    expect((await call('guardianDeleteAll', gToken('u1'), { confirm: 'no' })).status).toBe(400);
    expect((await call('guardianDeleteAll', gToken('u1'), { confirm: 'ELIMINAR' })).body.result.deletedChildren).toBe(2);
    const left = Object.keys(store.dump()).filter((k) => /^(children|guardians|audit)\//.test(k));
    expect(left).toEqual([]);
  });
  it('queda registro de las acciones relevantes', async () => {
    const { childId } = await family();
    await call('childLinkCode', gToken('u1'), { childId });
    const actions = (await call('guardianAudit', gToken('u1'))).body.result.entries.map((e: any) => e.action);
    expect(actions).toEqual(expect.arrayContaining(['consent.accepted', 'child.created', 'child.code_issued', 'child.session_opened']));
  });
  it('exportación: incluye el progreso pero no secretos de sesión', async () => {
    const { childId } = await family();
    const e = (await call('childExport', gToken('u1'), { childId })).body.result.data;
    expect(e.nickname).toBe('Lola'); expect(e.sessionVersion).toBeUndefined(); expect(e.activeCode).toBeUndefined(); expect(e.guardianUid).toBeUndefined();
  });
});

describe('sesión infantil', () => {
  it('el código del adulto abre la sesión una sola vez y vence', async () => {
    const { childId } = await family();
    const { code } = (await call('childLinkCode', gToken('u1'), { childId })).body.result;
    const ok = await call('kidRedeemCode', undefined, { code: code.toLowerCase() });
    expect(ok.status).toBe(200); expect(ok.body.result.state.nickname).toBe('Lola');
    expect((await call('kidRedeemCode', undefined, { code })).status).toBe(404);
    const again = (await call('childLinkCode', gToken('u1'), { childId })).body.result.code;
    clock += 11 * 60_000;
    expect((await call('kidRedeemCode', undefined, { code: again })).status).toBe(404);
  });
  it('un código nuevo anula el anterior y los intentos fallidos se limitan', async () => {
    const { childId } = await family();
    const a = (await call('childLinkCode', gToken('u1'), { childId })).body.result.code;
    const b = (await call('childLinkCode', gToken('u1'), { childId })).body.result.code;
    expect((await call('kidRedeemCode', undefined, { code: a })).status).toBe(404);
    expect((await call('kidRedeemCode', undefined, { code: b })).status).toBe(200);
    let limited = 0; for (let i = 0; i < 20; i++) { const r = await call('kidRedeemCode', undefined, { code: 'ABCDEFGH' }, '9.9.9.9'); if (r.status === 429) limited++; }
    expect(limited).toBeGreaterThan(0);
  });
  it('revocar cierra las sesiones abiertas', async () => {
    const { childId, kid } = await family();
    expect((await call('kidState', kid)).status).toBe(200);
    await call('childRevokeSessions', gToken('u1'), { childId });
    expect((await call('kidState', kid)).status).toBe(401);
  });
  it('un token de niño no sirve en operaciones de adulto y viceversa', async () => {
    const { kid } = await family();
    expect((await call('guardianMe', kid)).status).toBe(401);
    expect((await call('kidState', gToken('u1'))).status).toBe(401);
    expect((await call('adminOverview', kid)).status).toBe(401);
  });
  it('el perfil eliminado deja de funcionar', async () => {
    const { childId, kid } = await family();
    await call('childDelete', gToken('u1'), { childId });
    expect((await call('kidState', kid)).status).toBe(401);
  });
});

describe('juego', () => {
  it('las recompensas las decide el servidor y tienen tope diario', async () => {
    const { kid } = await family();
    let last: any;
    for (let i = 0; i < 7; i++) last = await call('kidCompleteGame', kid, { gameId: 'memoria', stars: 99 });
    expect(last.body.result.state.stars).toBe(15); // 5 partidas premiadas x 3 estrellas
    expect(last.body.result.reward.rewarded).toBe(false);
    expect(Object.values(last.body.result.state.eggInv).reduce((a: any, b: any) => a + b, 0)).toBe(3); // tope de huevos por juego
  });
  it('no acepta juegos inexistentes, desactivados ni de otra edad', async () => {
    const { kid } = await family('u1', 'Peque', '4-6');
    expect((await call('kidCompleteGame', kid, { gameId: 'inventado', stars: 3 })).status).toBe(404);
    expect((await call('kidCompleteGame', kid, { gameId: 'preguntas', stars: 3 })).status).toBe(403);
  });
  it('objetos escondidos: una vez por día; los huevos suman al inventario', async () => {
    const { kid } = await family();
    const a = await call('kidFindHidden', kid, { objectId: 'bosque-1' });
    expect(a.body.result.found.already).toBe(false); expect(a.body.result.state.stars).toBe(1);
    expect((await call('kidFindHidden', kid, { objectId: 'bosque-1' })).body.result.state.stars).toBe(1);
    const egg = await call('kidFindHidden', kid, { objectId: 'bosque-huevo' });
    expect(egg.body.result.state.eggInv['huevo-bosque']).toBe(1);
    clock += 24 * 3_600_000;
    expect((await call('kidFindHidden', kid, { objectId: 'bosque-1' })).body.result.found.already).toBe(false);
    expect((await call('kidFindHidden', kid, { objectId: 'nada' })).status).toBe(404);
  });
  it('abrir un huevo: hace falta tenerlo, da algo nuevo y lo guarda', async () => {
    const { kid } = await family();
    expect((await call('kidOpenEgg', kid, { eggId: 'huevo-bosque' })).status).toBe(412);
    await call('kidFindHidden', kid, { objectId: 'bosque-huevo' });
    const r = await call('kidOpenEgg', kid, { eggId: 'huevo-bosque' });
    expect(r.status).toBe(200);
    const item = r.body.result.result.itemId as string;
    expect(r.body.result.state.owned).toContain(item); expect(r.body.result.state.eggInv['huevo-bosque']).toBeUndefined();
  });
  it('el avatar solo usa lo que el niño tiene', async () => {
    const { kid } = await family();
    const base = { color: '#F2673F', face: 'face-guino', background: 'bg-cielo', frame: 'fr-redondo' };
    expect((await call('kidSaveAvatar', kid, { avatar: { ...base, headwear: 'hw-corona' } })).status).toBe(400);
    expect((await call('kidSaveAvatar', kid, { avatar: { ...base, glasses: 'hw-gorro' } })).status).toBe(400);
    expect((await call('kidSaveAvatar', kid, { avatar: { ...base, color: '#000000' } })).status).toBe(400);
    const ok = await call('kidSaveAvatar', kid, { avatar: { ...base, headwear: 'hw-gorro', glasses: 'gl-redondos' } });
    expect(ok.status).toBe(200); expect(ok.body.result.state.avatar.headwear).toBe('hw-gorro');
  });
  it('el tiempo de uso lo limita el adulto y se aplica en el servidor', async () => {
    const { childId, kid } = await family();
    await call('childUpdate', gToken('u1'), { childId, settings: { dailyMinutes: 1 } });
    for (let i = 0; i < 1; i++) await call('kidPing', kid, { seconds: 9999 }); // se recorta a 70
    expect((await call('kidFindHidden', kid, { objectId: 'plaza-1' })).body.error?.code).toBe('time-limit');
    expect((await call('kidState', kid)).status).toBe(200);
    clock += 24 * 3_600_000; // al día siguiente se reinicia
    expect((await call('kidFindHidden', kid, { objectId: 'plaza-1' })).status).toBe(200);
  });
  it('los lugares no habilitados por el adulto quedan cerrados', async () => {
    const { childId, kid } = await family();
    await call('childUpdate', gToken('u1'), { childId, settings: { places: ['plaza'] } });
    expect((await call('kidFindHidden', kid, { objectId: 'bosque-1' })).status).toBe(403);
    expect((await call('kidFindHidden', kid, { objectId: 'plaza-1' })).status).toBe(200);
    expect((await call('childUpdate', gToken('u1'), { childId, settings: { places: ['inexistente'] } })).status).toBe(400);
  });
});

describe('misiones con adulto', () => {
  async function toAdultStep(kid: string, id = 'firu-busca-hogar', wrongFirst = false) {
    await call('kidMissionStep', kid, { missionId: id, stepId: 's1' });
    await call('kidMissionStep', kid, { missionId: id, stepId: 's2' });
    if (wrongFirst) expect((await call('kidMissionStep', kid, { missionId: id, stepId: 's3', choice: 0 })).body.result.step.status).toBe('wrong');
    const q = await call('kidMissionStep', kid, { missionId: id, stepId: 's3', choice: 1 });
    expect(q.body.result.step.status).toBe('correct');
    return call('kidMissionStep', kid, { missionId: id, stepId: 's4' });
  }
  it('la actividad del mundo real espera la aprobación del adulto', async () => {
    const { childId, kid } = await family();
    const w = await toAdultStep(kid, 'firu-busca-hogar', true);
    expect(w.body.result.step.status).toBe('waiting'); expect(w.body.result.state.stars).toBe(0);
    const pend = (await call('guardianApprovals', gToken('u1'))).body.result.items;
    expect(pend).toHaveLength(1); expect(pend[0].safety.length).toBeGreaterThan(5);
    const ok = await call('guardianResolveApproval', gToken('u1'), { childId, missionId: 'firu-busca-hogar', stepId: 's4', approve: true });
    expect(ok.body.result.completed).toBe(true);
    const st = (await call('kidState', kid)).body.result.state;
    expect(st.stars).toBe(6); expect(st.eggInv['huevo-animales']).toBe(1); expect(st.missions['firu-busca-hogar'].done).toBe(true);
    await call('guardianResolveApproval', gToken('u1'), { childId, missionId: 'firu-busca-hogar', stepId: 's4', approve: true }).then((r) => expect(r.status).toBe(404));
    expect((await call('kidState', kid)).body.result.state.stars).toBe(6); // no se paga dos veces
  });
  it('si el adulto no lo aprueba no hay recompensa; otro adulto no puede aprobar', async () => {
    const { childId, kid } = await family();
    await toAdultStep(kid);
    expect((await call('guardianResolveApproval', gToken('u2'), { childId, missionId: 'firu-busca-hogar', stepId: 's4', approve: true })).status).toBe(404);
    await call('guardianResolveApproval', gToken('u1'), { childId, missionId: 'firu-busca-hogar', stepId: 's4', approve: false });
    expect((await call('kidState', kid)).body.result.state.stars).toBe(0);
  });
  it('los pasos van en orden y no se puede saltear a la recompensa', async () => {
    const { kid } = await family();
    expect((await call('kidMissionStep', kid, { missionId: 'firu-busca-hogar', stepId: 's4' })).status).toBe(412);
    expect((await call('kidMissionStep', kid, { missionId: 'no-existe', stepId: 's1' })).status).toBe(404);
  });
  it('una misión sin pasos con adulto se completa sola, una vez', async () => {
    const { kid } = await family();
    await call('kidMissionStep', kid, { missionId: 'cuidar-el-agua', stepId: 's1' });
    const r = await call('kidMissionStep', kid, { missionId: 'cuidar-el-agua', stepId: 's2', choice: 0 });
    expect(r.body.result.step.completed).toBe(true); expect(r.body.result.state.stars).toBe(3);
    expect((await call('kidMissionStep', kid, { missionId: 'cuidar-el-agua', stepId: 's2', choice: 0 })).body.result.state.stars).toBe(3);
  });
});

describe('administración de kids y separación de datos', () => {
  it('solo entran los uid habilitados en kids; los roles de desbloque.ar no cuentan', async () => {
    expect((await call('adminOverview', gToken('u1'))).status).toBe(403);
    expect((await call('adminOverview', gToken('superadmin-de-desbloque-ar'))).status).toBe(403);
    expect((await call('adminOverview', gToken('admin1'))).status).toBe(200);
    await store.set('staff/editor1', { active: true });
    expect((await call('adminOverview', gToken('editor1'))).status).toBe(200);
  });
  it('el administrador nunca ve datos de los niños', async () => {
    const { childId } = await family('u1', 'NombreSecreto');
    const o = JSON.stringify((await call('adminOverview', gToken('admin1'))).body);
    expect(o).not.toContain('NombreSecreto'); expect(o).not.toContain(childId); expect(o).not.toContain('"u1"');
    for (const op of ['childActivity', 'childExport', 'childOpenSession']) expect((await call(op, gToken('admin1'), { childId })).status, op).toBe(404);
  });
  it('las estadísticas son contadores agregados', async () => {
    const { kid } = await family();
    await call('kidCompleteGame', kid, { gameId: 'memoria', stars: 2 });
    const s = (await call('adminOverview', gToken('admin1'))).body.result.stats;
    expect(s.children).toBe(1); expect(s.gamePlays.memoria).toBe(1); expect(s.byAge['7-9']).toBe(1);
  });
  it('contenido: alta, desactivación y reinicio; se refleja para los niños', async () => {
    const { kid } = await family();
    const item = { id: 'gafas-rosa', name: 'Gafas rosas', slot: 'glasses', rarity: 'rare', artKey: 'glasses-sun', tint: '#E86FA8' };
    expect((await call('adminSaveContent', gToken('u1'), { kind: 'accessory', data: item })).status).toBe(403);
    expect((await call('adminSaveContent', gToken('admin1'), { kind: 'accessory', data: { ...item, artKey: 'zzz' } })).status).toBe(400);
    expect((await call('adminSaveContent', gToken('admin1'), { kind: 'accessory', data: item })).status).toBe(200);
    expect((await call('publicCatalog', undefined)).body.result.catalog.accessories.some((a: any) => a.id === 'gafas-rosa')).toBe(true);
    await call('adminSetActive', gToken('admin1'), { kind: 'game', id: 'memoria', active: false });
    expect((await call('kidCompleteGame', kid, { gameId: 'memoria', stars: 3 })).status).toBe(404);
    await call('adminDeleteContent', gToken('admin1'), { kind: 'game', id: 'memoria' });
    expect((await call('kidCompleteGame', kid, { gameId: 'memoria', stars: 3 })).status).toBe(200);
  });
  it('las funciones se pueden apagar', async () => {
    const { kid } = await family();
    await call('adminSetFlag', gToken('admin1'), { flag: 'missions', value: false });
    expect((await call('kidMissionStep', kid, { missionId: 'cuidar-el-agua', stepId: 's1' })).status).toBe(412);
    await call('adminSetFlag', gToken('admin1'), { flag: 'signups', value: false });
    await call('guardianAcceptConsent', gToken('u9'), { version: CONSENT_VERSION, isAdult: true, responsible: true });
    expect((await call('childCreate', gToken('u9'), { nickname: 'Nuevo', ageBand: '4-6' })).status).toBe(412);
    expect((await call('adminSetFlag', gToken('admin1'), { flag: 'inventada', value: true })).status).toBe(400);
  });
});

describe('integración con desbloque.ar (información comunitaria)', () => {
  it('toKidShops deja solo nombre, zona y qué ayuda; solo compromisos verificados', () => {
    const shops = toKidShops({ shops: [
      { id: 'a', name: 'Kiosco Sol', address: 'Calle 1 123', locality: 'General Rodríguez', province: 'Buenos Aires', hours: '9-20', location: { lat: 1, lng: 2 }, note: 'tel 1155550000', commitments: { water: 'verified', food: 'declared' } },
      { id: 'b', name: 'Sin verificar', commitments: { water: 'declared' } }, { id: 'c', commitments: { water: 'verified' } },
    ] });
    expect(shops).toHaveLength(1);
    const s = JSON.stringify(shops);
    expect(s).not.toMatch(/Calle 1|1155550000|lat|9-20|Sin verificar/); expect(shops[0].helps).toEqual(['Deja agua fresca para los animales']);
    expect(toKidShops(null)).toEqual([]); expect(toKidShops({ shops: 'x' })).toEqual([]);
  });
  it('si desbloque.ar no responde, kids sigue andando', async () => {
    process.env.DESBLOQUE_AR_PUBLIC_API = 'https://desbloque.ar/api';
    const f = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('caído'));
    const r = await call('communityInfo', undefined);
    expect(r.status).toBe(200); expect(r.body.result.available).toBe(false); f.mockRestore();
  });
  it('consulta el endpoint público sin credenciales y respeta el permiso del adulto', async () => {
    process.env.DESBLOQUE_AR_PUBLIC_API = 'https://desbloque.ar/api';
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ result: { shops: [{ name: 'Panadería Luna', locality: 'Rodríguez', province: 'BA', commitments: { adoption: 'verified' } }] } }), { status: 200 }));
    const pub = await call('communityInfo', undefined);
    expect(pub.body.result.shops[0].name).toBe('Panadería Luna');
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://desbloque.ar/api/huellaDirectory'); expect(JSON.stringify(init.headers)).not.toMatch(/authorization/i);
    const { childId, kid } = await family();
    expect((await call('communityInfo', kid)).body.result.available).toBe(true);
    await call('childUpdate', gToken('u1'), { childId, settings: { communityInfo: false } });
    expect((await call('communityInfo', kid)).body.result.available).toBe(false);
    f.mockRestore();
  });
});

describe('retención de datos', () => {
  it('borra perfiles inactivos, auditoría vieja y códigos vencidos, y conserva lo vigente', async () => {
    const { childId } = await family('u1', 'Activo'); const old = await family('u2', 'Inactivo');
    const d = (await store.get(`children/${old.childId}`))!; await store.set(`children/${old.childId}`, { ...d, lastSeenAt: clock - 20 * 30 * 24 * 3_600_000 });
    await store.set('linkCodes/viejo', { childId: 'x', expiresAt: clock - 1 });
    const r = await purge(store, clock);
    expect(r.children).toBe(1); expect(r.codes).toBeGreaterThanOrEqual(1);
    expect(await store.get(`children/${childId}`)).not.toBeNull(); expect(await store.get(`children/${old.childId}`)).toBeNull();
  });
});

describe('formato de la API', () => {
  it('solo POST y solo operaciones conocidas', async () => {
    expect((await dispatch('guardianMe', 'GET', undefined, {}, {}, store)).status).toBe(405);
    expect((await call('constructor', undefined)).status).toBe(404);
    expect((await call('__proto__', undefined)).status).toBe(404);
  });
  it('los errores internos no filtran detalles', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = { ...store, get: async () => { throw new Error('secreto interno'); }, list: async () => { throw new Error('secreto interno'); } } as never;
    const r = await dispatch('publicCatalog', 'POST', undefined, {}, {}, broken, clock + 999_999);
    expect(JSON.stringify(r.body)).not.toContain('secreto'); expect(r.status).toBe(500); spy.mockRestore();
  });
});

describe('verificación real del token de desbloque.ar', () => {
  const PID = 'proyecto-ar';
  it('acepta solo tokens del proyecto correcto, firmados, vigentes y con correo verificado', async () => {
    setGuardianVerifierForTests(null);
    process.env.DESBLOQUE_AR_FIREBASE_PROJECT_ID = PID;
    const good = await generateKeyPair('RS256'); const evil = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(good.publicKey)), alg: 'RS256', use: 'sig', kid: 'k1' };
    setJwksForTests(createLocalJWKSet({ keys: [jwk] }));
    const mk = (key: Parameters<SignJWT['sign']>[0], o: { iss?: string; aud?: string; exp?: string; verified?: boolean; sub?: string; kid?: string } = {}) =>
      new SignJWT({ email_verified: o.verified ?? true, auth_time: Math.floor(Date.now() / 1000) - 30 })
        .setProtectedHeader({ alg: 'RS256', kid: o.kid ?? 'k1' }).setSubject(o.sub ?? 'uid-1').setIssuer(o.iss ?? `https://securetoken.google.com/${PID}`)
        .setAudience(o.aud ?? PID).setIssuedAt().setExpirationTime(o.exp ?? '1h').sign(key);
    const ok = await verifyGuardian(`Bearer ${await mk(good.privateKey)}`);
    expect(ok.uid).toBe('uid-1'); expect(ok.authTime).toBeGreaterThan(0);
    const rejects = async (tok: string) => expect(verifyGuardian(`Bearer ${tok}`)).rejects.toBeInstanceOf(HttpsError);
    await rejects(await mk(evil.privateKey));                                            // firma de otro
    await rejects(await mk(good.privateKey, { iss: 'https://securetoken.google.com/otro' })); // otro proyecto
    await rejects(await mk(good.privateKey, { aud: 'otro' }));
    await rejects(await mk(good.privateKey, { exp: '-1h' }));                            // vencido
    await rejects(await mk(good.privateKey, { verified: false }));                       // correo sin verificar
    await rejects('no.es.jwt');
    await expect(verifyGuardian(undefined)).rejects.toBeInstanceOf(HttpsError);
    // un token de sesión infantil NO sirve como identidad de adulto
    const { signChildSession } = await import('../api/_lib/lib/auth');
    await rejects(await signChildSession({ childId: 'c1', guardianUid: 'u1', sv: 1 }));
    // los tokens "dev:" no existen en producción
    process.env.KIDS_DEV_AUTH = '1'; process.env.VERCEL_ENV = 'production';
    await rejects('dev:admin'); delete process.env.VERCEL_ENV; delete process.env.KIDS_DEV_AUTH;
  });
});

describe('caras del avatar', () => {
  const FREE_FACES = ['face-feliz', 'face-guino', 'face-sorpresa'];
  const DEFAULT = { color: '#7057F5', face: 'face-feliz', background: 'bg-cielo', frame: 'fr-redondo' };
  const stateOf = async (kid: string) => (await call('kidState', kid)).body.result.state;
  /** Perfil de una versión anterior: avatar guardado tal cual, sin la marca `faceRolled`. */
  async function legacy(avatar: object) {
    const { childId, kid } = await family();
    const d = { ...(await store.get(`children/${childId}`))! } as Record<string, unknown>;
    delete d.faceRolled; d.avatar = avatar;
    await store.set(`children/${childId}`, d as never);
    return { childId, kid };
  }

  it('cada perfil nuevo recibe una cara al azar entre las que ya tiene, y es distinta de un perfil a otro', async () => {
    const faces: string[] = [];
    for (let i = 0; i < 15; i++) {
      const { childId, kid } = await family(`u${i}`);
      const saved = ((await store.get(`children/${childId}`))!.avatar as { face: string }).face;
      expect(FREE_FACES).toContain(saved);
      expect((await stateOf(kid)).avatar.face).toBe(saved);
      faces.push(saved);
    }
    expect(new Set(faces).size).toBeGreaterThan(1);
  });

  it('la cara no cambia al volver a entrar, desde otro dispositivo ni al recargar', async () => {
    const { childId, kid } = await family();
    const first = (await stateOf(kid)).avatar.face;
    for (let i = 0; i < 5; i++) expect((await stateOf(kid)).avatar.face).toBe(first);
    const other = await call('childOpenSession', gToken('u1'), { childId }); // otro dispositivo
    expect((await stateOf(`Bearer ${other.body.result.token}`)).avatar.face).toBe(first);
  });

  it('se puede cambiar de cara y se guarda; las caras que se ganan en huevos siguen siendo un premio', async () => {
    const { childId, kid } = await family();
    const before = await stateOf(kid);
    const other = FREE_FACES.find((f) => f !== before.avatar.face)!;
    const ok = await call('kidSaveAvatar', kid, { avatar: { ...before.avatar, face: other } });
    expect(ok.status).toBe(200);
    expect((await stateOf(kid)).avatar.face).toBe(other);
    expect((await call('kidSaveAvatar', kid, { avatar: { ...before.avatar, face: 'face-estrellas' } })).status).toBe(400);
    expect((await call('kidSaveAvatar', kid, { avatar: { ...before.avatar, face: 'hw-corona' } })).status).toBe(400);
    expect((await stateOf(kid)).avatar.face).toBe(other);
    expect(((await store.get(`children/${childId}`))!.avatar as { face: string }).face).toBe(other);
  });

  it('cambiar de cara no toca puntos, huevos, colección ni misiones', async () => {
    const { childId, kid } = await family();
    await call('kidFindHidden', kid, { objectId: 'bosque-huevo' });
    await call('kidCompleteGame', kid, { gameId: 'pares', stars: 2 });
    const pick = (d: any) => ({ stars: d.stars, eggInv: d.eggInv, stardust: d.stardust, owned: d.owned, missions: d.missions, gamesBest: d.gamesBest, plays: d.plays, found: d.found, usage: d.usage });
    const before = pick((await store.get(`children/${childId}`))!);
    const av = (await stateOf(kid)).avatar;
    for (const f of FREE_FACES) await call('kidSaveAvatar', kid, { avatar: { ...av, face: f } });
    expect(pick((await store.get(`children/${childId}`))!)).toEqual(before);
  });

  it('probar muchas caras seguidas no llena la actividad con eventos de avatar', async () => {
    const { childId, kid } = await family();
    const av = (await stateOf(kid)).avatar;
    for (const f of [...FREE_FACES, ...FREE_FACES]) await call('kidSaveAvatar', kid, { avatar: { ...av, face: f } });
    const recent = (await store.get(`children/${childId}`))!.recent as { type: string }[];
    expect(recent.filter((e) => e.type === 'avatar')).toHaveLength(1);
  });

  describe('perfiles anteriores', () => {
    it('un avatar que nunca se personalizó recibe una cara inicial, una sola vez', async () => {
      const { childId, kid } = await legacy(DEFAULT);
      const a = await stateOf(kid);
      expect(FREE_FACES).toContain(a.avatar.face);
      expect({ ...a.avatar, face: 'x' }).toEqual({ ...DEFAULT, face: 'x' });
      expect((await store.get(`children/${childId}`))!.faceRolled).toBe(true);
      for (let i = 0; i < 4; i++) expect((await stateOf(kid)).avatar.face).toBe(a.avatar.face);
    });
    it('un avatar personalizado conserva su cara y todos sus accesorios', async () => {
      const mine = { color: '#2EABA1', face: 'face-guino', headwear: 'hw-gorro', necklace: 'nc-caracol', glasses: 'gl-redondos', background: 'bg-cielo', frame: 'fr-redondo' };
      const { kid } = await legacy(mine);
      expect((await stateOf(kid)).avatar).toEqual(mine);
      // aunque la haya dejado igual a la de fábrica con la cara por defecto ya elegida a propósito, tras la migración queda fija
      const custom = { ...DEFAULT, color: '#F2673F' };
      const l2 = await legacy(custom);
      expect((await stateOf(l2.kid)).avatar).toEqual(custom);
    });
    it('un avatar sin cara (o con una que no es suya) recibe una válida y conserva el resto', async () => {
      const { kid } = await legacy({ color: '#4C9BE8', headwear: 'hw-gorra', background: 'bg-cielo', frame: 'fr-redondo' });
      const a = (await stateOf(kid)).avatar;
      expect(FREE_FACES).toContain(a.face); expect(a.headwear).toBe('hw-gorra'); expect(a.color).toBe('#4C9BE8');
      const l2 = await legacy({ color: '#4C9BE8', face: 'face-estrellas', headwear: 'hw-gorra' });
      expect(FREE_FACES).toContain((await stateOf(l2.kid)).avatar.face);
    });
    it('la migración no toca puntos, huevos, colección ni la última conexión', async () => {
      const { childId, kid } = await legacy(DEFAULT);
      await call('kidFindHidden', kid, { objectId: 'bosque-huevo' }); // ya migró acá; se vuelve a dejar como antes
      const d = { ...(await store.get(`children/${childId}`))! } as Record<string, unknown>;
      delete d.faceRolled; d.avatar = DEFAULT; await store.set(`children/${childId}`, d as never);
      const strip = (x: any) => { const { avatar, faceRolled, ...rest } = x; return rest; };
      const before = strip(await store.get(`children/${childId}`));
      await stateOf(kid);
      expect(strip(await store.get(`children/${childId}`))).toEqual(before);
    });
  });
});
