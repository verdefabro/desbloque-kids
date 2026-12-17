import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { authConfigured, currentUser, getToken, isDevAuth, signInDev, signInGoogle, signOutAdult } from '../lib/adultAuth';

const KINDS = [['accessory', 'Accesorios', 'accessories'], ['egg', 'Mystery Eggs', 'eggs'], ['mission', 'Misiones', 'missions'], ['place', 'Lugares', 'places'], ['game', 'Minijuegos', 'games'], ['character', 'Personajes', 'characters']] as const;
const TEMPLATE: Record<string, object> = {
  accessory: { id: 'gafas-nuevas', name: 'Gafas nuevas', slot: 'glasses', rarity: 'rare', artKey: 'glasses-sun', tint: '#E86FA8', source: 'egg' },
  egg: { id: 'huevo-primavera', name: 'Huevo de primavera', placeId: 'jardin', pool: ['ac-flor', 'ac-mariposa'], season: { from: '2026-09-21', to: '2026-12-20' } },
  mission: { id: 'mision-nueva', title: 'Misión nueva', area: 'nature', character: 'firu', placeId: 'jardin', ageBands: ['4-6', '7-9', '10-12'], intro: 'Una introducción corta.', reward: { stars: 3, eggs: 0 }, steps: [{ id: 's1', type: 'learn', title: 'Aprendamos', text: 'Texto.' }] },
};

export default function Admin() {
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [dev, setDev] = useState('');
  const [data, setData] = useState<any>(null); const [err, setErr] = useState(''); const [kind, setKind] = useState<(typeof KINDS)[number]>(KINDS[0]);
  const [json, setJson] = useState('');
  const call = useCallback(async (op: string, d: object = {}) => api(op, d, await getToken()), []);
  const load = useCallback(() => call('adminOverview').then(setData).catch((e) => setErr(e.message)), [call]);
  useEffect(() => { currentUser().then((u) => setUid(u?.uid ?? null)); }, []);
  useEffect(() => { if (uid) load(); }, [uid, load]);
  const act = async (op: string, d: object) => { setErr(''); try { await call(op, d); await load(); } catch (e: any) { setErr(e.message); } };

  if (uid === undefined) return <div className="center-note">Cargando…</div>;
  if (!uid) return (
    <div className="center-card"><h1>Administración de kids</h1>
      {isDevAuth() ? <form onSubmit={(e) => { e.preventDefault(); signInDev(dev); currentUser().then((u) => setUid(u?.uid ?? null)); }}><input value={dev} onChange={(e) => setDev(e.target.value)} placeholder="usuario de prueba" /><button className="btn">Entrar</button></form>
        : authConfigured() ? <button className="btn" onClick={async () => { await signInGoogle(); setUid((await currentUser())?.uid ?? null); }}>Entrar con Google</button> : <p className="notice">Falta configurar el acceso.</p>}
    </div>
  );
  if (err && !data) return <div className="center-card"><p className="error">{err}</p><button className="btn" onClick={async () => { await signOutAdult(); setUid(null); }}>Salir</button></div>;
  if (!data) return <div className="center-note">Cargando…</div>;
  const list: any[] = data.catalog[kind[2]];
  const s = data.stats;
  return (
    <div className="admin">
      <header className="lhead"><span className="logo">desbloque<b>.kids</b> <small>administración</small></span><nav><Link to="/">Sitio</Link><button className="pill" onClick={async () => { await signOutAdult(); setUid(null); }}>Salir</button></nav></header>
      {err && <p className="error" role="alert">{err}</p>}
      <p className="notice">Este panel no muestra datos de los chicos: solo contadores generales y contenido.</p>
      <section><h2>Estadísticas generales</h2>
        <div className="statgrid"><div><b>{s.children ?? 0}</b><span>perfiles</span></div><div><b>{s.guardians ?? 0}</b><span>adultos</span></div><div><b>{s.eggsOpened ?? 0}</b><span>huevos abiertos</span></div><div><b>{s.sessionsOpened ?? 0}</b><span>sesiones por código</span></div>
          {Object.entries(s.byAge ?? {}).map(([k, v]) => <div key={k}><b>{String(v)}</b><span>{k} años</span></div>)}</div>
        <h3>Partidas por juego</h3><ul className="audit">{Object.entries(s.gamePlays ?? {}).map(([k, v]) => <li key={k}>{k}: {String(v)}</li>)}</ul>
        <h3>Misiones completadas</h3><ul className="audit">{Object.entries(s.missionsDone ?? {}).map(([k, v]) => <li key={k}>{k}: {String(v)}</li>)}</ul>
      </section>
      <section><h2>Funciones</h2>{Object.entries(data.flags).map(([f, v]) => <label key={f} className="check"><input type="checkbox" checked={v as boolean} onChange={(e) => act('adminSetFlag', { flag: f, value: e.target.checked })} /> {data.flagLabels[f]}</label>)}</section>
      <section><h2>Contenido</h2>
        <div className="tabs">{KINDS.map((k) => <button key={k[0]} className={`tab ${kind[0] === k[0] ? 'on' : ''}`} onClick={() => { setKind(k); setJson(''); }}>{k[1]}</button>)}</div>
        <table className="tbl"><tbody>{list.map((x) => (
          <tr key={x.id}><td>{x.name ?? x.title ?? x.id}<small> {x.id}</small></td><td><label className="check"><input type="checkbox" checked={x.active} onChange={(e) => act('adminSetActive', { kind: kind[0], id: x.id, active: e.target.checked })} /> activo</label></td>
            <td><button className="btn small ghost" onClick={() => setJson(JSON.stringify(x, null, 2))}>Editar</button> <button className="btn small ghost" onClick={() => act('adminDeleteContent', { kind: kind[0], id: x.id })}>Restaurar</button></td></tr>))}</tbody></table>
        <h3>Crear o editar (JSON)</h3>
        <textarea className="json" rows={12} value={json} onChange={(e) => setJson(e.target.value)} placeholder="Elegí «Editar» o cargá una plantilla" />
        <div className="row"><button className="btn small ghost" onClick={() => setJson(JSON.stringify(TEMPLATE[kind[0]] ?? {}, null, 2))}>Plantilla</button>
          <button className="btn small" onClick={() => { try { act('adminSaveContent', { kind: kind[0], data: JSON.parse(json) }); } catch { setErr('El JSON no es válido.'); } }}>Guardar</button></div>
      </section>
    </div>
  );
}
