import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AGE_BANDS, AGE_BAND_LABEL, MAX_CHILDREN, type AgeBand, type ChildSettings, type ChildView } from '../../../shared/types';
import { AvatarView } from '../art/avatarArt';
import { api, ApiError } from '../lib/api';
import { authConfigured, currentUser, getToken, isDevAuth, reauthenticate, signInDev, signInEmail, signInGoogle, signOutAdult } from '../lib/adultAuth';
import { saveChildToken } from '../lib/childSession';
import { CONSENT_TEXT, CONSENT_VERSION } from '../lib/consent';
import { useCatalog } from '../lib/kid';

interface Me { consent: { required: string; accepted: boolean }; children: ChildView[]; max: number; signups: boolean }
const fmt = (s: number) => `${Math.floor(s / 60)} min`;

/** Llama a la API con la sesión del adulto; si el servidor pide una identidad reciente, la solicita y reintenta. */
async function adultCall<T = any>(op: string, data: object = {}): Promise<T> {
  const t = await getToken();
  try { return await api<T>(op, data, t); }
  catch (e) {
    if (e instanceof ApiError && e.code === 'reauth-required') { const nt = await reauthenticate(); return api<T>(op, data, nt); }
    throw e;
  }
}

export default function Parents() {
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  useEffect(() => { currentUser().then((u) => setUid(u?.uid ?? null)).catch(() => setUid(null)); }, []);
  if (uid === undefined) return <div className="center-note"><span className="spinner" /> Cargando…</div>;
  if (!uid) return <Login onIn={() => currentUser().then((u) => setUid(u?.uid ?? null))} />;
  return <Panel onOut={async () => { await signOutAdult(); setUid(null); }} />;
}

function Login({ onIn }: { onIn: () => void }) {
  const [email, setEmail] = useState(''); const [pass, setPass] = useState(''); const [err, setErr] = useState(''); const [dev, setDev] = useState('');
  const go = async (f: () => Promise<void>) => { setErr(''); try { await f(); onIn(); } catch (e: any) { setErr(e?.code === 'auth/popup-closed-by-user' ? '' : 'No pudimos iniciar sesión. Revisá tus datos.'); } };
  return (
    <div className="center-card">
      <Link to="/" className="pill">⬅ Inicio</Link>
      <h1>Panel para adultos</h1>
      <p>Entrá con tu cuenta de <b>desbloque.ar</b>. Si todavía no tenés una, creala en <a href="https://desbloque.ar" rel="noopener">desbloque.ar</a> y volvé.</p>
      {!authConfigured() && <p className="notice">Falta configurar el acceso (variables <code>VITE_FIREBASE_*</code>). Mirá <code>docs/CONFIGURACION.md</code>.</p>}
      {isDevAuth() ? (
        <form onSubmit={(e) => { e.preventDefault(); go(async () => signInDev(dev)); }}><label>Usuario de prueba <input value={dev} onChange={(e) => setDev(e.target.value)} /></label><button className="btn" disabled={!dev}>Entrar (solo desarrollo)</button></form>
      ) : authConfigured() && (
        <>
          <button className="btn big" onClick={() => go(signInGoogle)}>Entrar con Google</button>
          <form onSubmit={(e) => { e.preventDefault(); go(() => signInEmail(email, pass)); }} className="stack">
            <label>Correo <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Contraseña <input type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
            <button className="btn ghost" disabled={!email || !pass}>Entrar con correo</button>
          </form>
        </>
      )}
      {err && <p className="error" role="alert">{err}</p>}
      <p className="muted">Por seguridad, tu sesión de adulto se cierra al cerrar el navegador.</p>
    </div>
  );
}

function Panel({ onOut }: { onOut: () => void }) {
  const nav = useNavigate();
  const { catalog } = useCatalog();
  const [me, setMe] = useState<Me | null>(null); const [err, setErr] = useState(''); const [info, setInfo] = useState('');
  const [approvals, setApprovals] = useState<any[]>([]); const [audit, setAudit] = useState<any[] | null>(null);
  const [view, setView] = useState<{ kind: 'settings' | 'activity'; id: string } | null>(null);
  const [code, setCode] = useState<{ id: string; code: string; expiresAt: number } | null>(null);
  const load = useCallback(async () => {
    try { const m = await adultCall<Me>('guardianMe'); setMe(m); if (m.children.length) setApprovals((await adultCall('guardianApprovals')).items); }
    catch (e: any) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const run = async (f: () => Promise<any>, ok?: string) => { setErr(''); setInfo(''); try { const r = await f(); if (ok) setInfo(ok); await load(); return r; } catch (e: any) { setErr(e.message); } };

  if (err && !me) return <div className="center-card"><p className="error">{err}</p><button className="btn" onClick={onOut}>Salir</button></div>;
  if (!me) return <div className="center-note"><span className="spinner" /> Cargando…</div>;
  if (!me.consent.accepted) return <Consent onOk={() => run(() => adultCall('guardianAcceptConsent', { version: CONSENT_VERSION, isAdult: true, responsible: true }))} onOut={onOut} />;

  const enter = async (id: string) => {
    const r = await run(() => adultCall<{ token: string }>('childOpenSession', { childId: id }));
    if (r) { saveChildToken(r.token); await signOutAdult(); nav('/mundo'); } // el adulto sale: el chico queda en un dispositivo sin acceso al panel
  };
  return (
    <div className="parents">
      <header className="lhead"><span className="logo">desbloque<b>.kids</b> <small>adultos</small></span><nav><Link to="/privacidad">Privacidad</Link><button className="pill" onClick={onOut}>Cerrar sesión</button></nav></header>
      {err && <p className="error" role="alert">{err}</p>}{info && <p className="okmsg" role="status">{info}</p>}
      {approvals.length > 0 && (
        <section className="approvals"><h2>Para aprobar ({approvals.length})</h2>
          {approvals.map((a) => <div key={`${a.childId}${a.missionId}${a.stepId}`} className="approval">
            <p><b>{a.nickname}</b> dice que hizo con un adulto: <b>{a.title}</b> (misión «{a.missionTitle}»)</p><p className="muted">{a.text}</p><p className="safety">🛟 {a.safety}</p>
            <div className="row"><button className="btn small" onClick={() => run(() => adultCall('guardianResolveApproval', { childId: a.childId, missionId: a.missionId, stepId: a.stepId, approve: true }), 'Aprobado.')}>Sí, lo hicimos</button><button className="btn small ghost" onClick={() => run(() => adultCall('guardianResolveApproval', { childId: a.childId, missionId: a.missionId, stepId: a.stepId, approve: false }), 'No aprobado.')}>Todavía no</button></div></div>)}
        </section>
      )}
      <section><h2>Perfiles infantiles ({me.children.length}/{me.max})</h2>
        <div className="kidcards">{me.children.map((c) => (
          <article key={c.id} className="kidcard">
            <AvatarView config={c.avatar} items={catalog.accessories} size={96} />
            <div><h3>{c.nickname}</h3><p className="muted">{AGE_BAND_LABEL[c.ageBand]} · ⭐ {c.stars} · 🥚 {c.eggs} · hoy {fmt(c.todaySeconds)}</p>
              <div className="row">
                <button className="btn small" onClick={() => enter(c.id)}>Entrar como {c.nickname}</button>
                <button className="btn small ghost" onClick={async () => { const r = await run(() => adultCall('childLinkCode', { childId: c.id })); if (r) setCode({ id: c.id, ...r }); }}>Código para otro dispositivo</button>
                <button className="btn small ghost" onClick={() => setView({ kind: 'settings', id: c.id })}>Ajustes</button>
                <button className="btn small ghost" onClick={() => setView({ kind: 'activity', id: c.id })}>Actividad</button>
              </div>
              {code?.id === c.id && <p className="code" role="status">Código: <b>{code.code.slice(0, 4)} {code.code.slice(4)}</b> <small>(un solo uso, vence a los 10 minutos; se ingresa en kids.desbloque.ar/jugar)</small></p>}
            </div>
          </article>))}
        </div>
        {me.children.length < me.max && me.signups ? <NewChild onCreate={(n, a) => run(() => adultCall('childCreate', { nickname: n, ageBand: a }), 'Perfil creado.')} /> : !me.signups ? <p className="notice">Por ahora no se pueden crear perfiles nuevos.</p> : <p className="muted">Llegaste al máximo de {MAX_CHILDREN} perfiles.</p>}
      </section>
      {view && <Drawer view={view} me={me} onClose={() => setView(null)} run={run} />}
      <section><h2>Registro de acciones</h2>
        {audit ? <ul className="audit">{audit.map((a, i) => <li key={i}>{new Date(a.at).toLocaleString('es-AR')} · {a.action}</li>)}</ul> : <button className="btn small ghost" onClick={async () => setAudit((await adultCall('guardianAudit')).entries)}>Ver últimas acciones</button>}
      </section>
      <section className="danger"><h2>Datos y privacidad</h2>
        <p className="muted">Los comercios y profesionales de desbloque.ar no pueden ver a los chicos. Tus decisiones quedan registradas arriba.</p>
        <button className="btn small ghost" onClick={async () => { if (confirm('Esto elimina todos los perfiles y tu espacio familiar en desbloque.kids. ¿Seguro?')) { const t = prompt('Escribí ELIMINAR para confirmar'); if (t === 'ELIMINAR') { await run(() => adultCall('guardianDeleteAll', { confirm: 'ELIMINAR' })); onOut(); } } }}>Eliminar todo mi espacio familiar</button>
      </section>
    </div>
  );
}

function Consent({ onOk, onOut }: { onOk: () => void; onOut: () => void }) {
  const [a, setA] = useState(false); const [b, setB] = useState(false);
  return (
    <div className="center-card wide">
      <h1>Consentimiento parental</h1>
      <pre className="consent">{CONSENT_TEXT}</pre>
      <label className="check"><input type="checkbox" checked={a} onChange={(e) => setA(e.target.checked)} /> Soy una persona adulta y responsable de los chicos que voy a registrar.</label>
      <label className="check"><input type="checkbox" checked={b} onChange={(e) => setB(e.target.checked)} /> Leí y acepto el consentimiento.</label>
      <div className="row"><button className="btn" disabled={!a || !b} onClick={onOk}>Aceptar y continuar</button><button className="btn ghost" onClick={onOut}>Salir</button></div>
    </div>
  );
}

function NewChild({ onCreate }: { onCreate: (n: string, a: AgeBand) => void }) {
  const [n, setN] = useState(''); const [a, setA] = useState<AgeBand>('7-9');
  return (
    <form className="newchild" onSubmit={(e) => { e.preventDefault(); onCreate(n, a); setN(''); }}>
      <h3>Agregar un perfil</h3>
      <label>Apodo <input value={n} maxLength={16} onChange={(e) => setN(e.target.value)} placeholder="Un apodo, no el nombre real" /></label>
      <label>Edad <select value={a} onChange={(e) => setA(e.target.value as AgeBand)}>{AGE_BANDS.map((x) => <option key={x} value={x}>{AGE_BAND_LABEL[x]}</option>)}</select></label>
      <button className="btn small" disabled={!n.trim()}>Crear perfil</button>
    </form>
  );
}

function Drawer({ view, me, onClose, run }: { view: { kind: 'settings' | 'activity'; id: string }; me: Me; onClose: () => void; run: (f: () => Promise<any>, ok?: string) => Promise<any> }) {
  const { catalog } = useCatalog();
  const child = me.children.find((c) => c.id === view.id)!;
  const [s, setS] = useState<ChildSettings>(child.settings);
  const [act, setAct] = useState<any>(null);
  const [nick, setNick] = useState(child.nickname); const [age, setAge] = useState<AgeBand>(child.ageBand);
  useEffect(() => { if (view.kind === 'activity') adultCall('childActivity', { childId: view.id }).then(setAct).catch(() => {}); }, [view]);
  if (!child) return null;
  const togglePlace = (id: string) => setS((x) => { const all = x.places.length ? x.places : catalog.places.map((p) => p.id); const next = all.includes(id) ? all.filter((p) => p !== id) : [...all, id]; return { ...x, places: next.length === catalog.places.length ? [] : next }; });
  const allowed = (id: string) => s.places.length === 0 || s.places.includes(id);
  return (
    <section className="drawer" aria-label={view.kind === 'settings' ? 'Ajustes' : 'Actividad'}>
      <button className="pill" onClick={onClose}>✕ Cerrar</button>
      {view.kind === 'settings' ? (
        <>
          <h2>Ajustes de {child.nickname}</h2>
          <div className="stack">
            <label>Apodo <input value={nick} maxLength={16} onChange={(e) => setNick(e.target.value)} /></label>
            <label>Edad <select value={age} onChange={(e) => setAge(e.target.value as AgeBand)}>{AGE_BANDS.map((x) => <option key={x} value={x}>{AGE_BAND_LABEL[x]}</option>)}</select></label>
            <label>Tiempo diario: <b>{s.dailyMinutes === 0 ? 'sin límite' : `${s.dailyMinutes} min`}</b><input type="range" min={0} max={180} step={5} value={s.dailyMinutes} onChange={(e) => setS({ ...s, dailyMinutes: Number(e.target.value) })} /></label>
            <fieldset><legend>Lugares permitidos</legend>{catalog.places.map((p) => <label key={p.id} className="check"><input type="checkbox" checked={allowed(p.id)} onChange={() => togglePlace(p.id)} /> {p.name}</label>)}</fieldset>
            <label className="check"><input type="checkbox" checked={s.sound} onChange={(e) => setS({ ...s, sound: e.target.checked })} /> Sonidos</label>
            <label className="check"><input type="checkbox" checked={s.communityInfo} onChange={(e) => setS({ ...s, communityInfo: e.target.checked })} /> Mostrar comercios de la zona que ayudan a los animales</label>
            <button className="btn" onClick={() => run(() => adultCall('childUpdate', { childId: child.id, nickname: nick, ageBand: age, settings: s }), 'Ajustes guardados.')}>Guardar</button>
          </div>
          <h3>Seguridad</h3>
          <div className="row">
            <button className="btn small ghost" onClick={() => run(() => adultCall('childRevokeSessions', { childId: child.id }), 'Se cerraron las sesiones abiertas.')}>Cerrar todas las sesiones</button>
            <button className="btn small ghost" onClick={async () => { const r = await run(() => adultCall('childExport', { childId: child.id })); if (r) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' })); a.download = `datos-${child.nickname}.json`; a.click(); } }}>Descargar sus datos</button>
            <button className="btn small danger" onClick={async () => { if (confirm(`¿Eliminar el perfil de ${child.nickname}? No se puede deshacer.`)) { await run(() => adultCall('childDelete', { childId: child.id }), 'Perfil eliminado.'); onClose(); } }}>Eliminar perfil</button>
          </div>
        </>
      ) : (
        <>
          <h2>Actividad de {child.nickname}</h2>
          {!act ? <p>Cargando…</p> : <>
            <p>⭐ {child.stars} estrellas · 🥚 {act.eggs} sin abrir · ✨ {act.stardust} · {child.owned} accesorios · {child.missionsDone} misiones</p>
            <h3>Tiempo de uso (últimos días)</h3>
            <ul className="audit">{act.usage.map((u: any) => <li key={u.day}>{u.day}: {fmt(u.seconds)}</li>)}</ul>
            <h3>Reciente</h3>
            <ul className="audit">{act.recent.slice(0, 15).map((r: any, i: number) => <li key={i}>{new Date(r.at).toLocaleString('es-AR')} · {r.type} · {r.ref}</li>)}</ul>
          </>}
        </>
      )}
    </section>
  );
}
