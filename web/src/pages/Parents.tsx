import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AGE_BANDS, AGE_BAND_LABEL, MAX_CHILDREN, type AgeBand, type ChildSettings, type ChildView } from '../../../shared/types';
import { AvatarView } from '../art/avatarArt';
import { api, ApiError } from '../lib/api';
import { authConfigured, currentUser, getToken, isDevAuth, reauthenticate, signInDev, signInEmail, signInGoogle, signOutAdult } from '../lib/adultAuth';
import { saveChildToken } from '../lib/childSession';
import { CONSENT_TEXT, CONSENT_VERSION } from '../lib/consent';
import { useCatalog, type PublicCatalog } from '../lib/kid';
import { todayKey } from '../../../shared/rules';

interface Me { consent: { required: string; accepted: boolean }; children: ChildView[]; max: number; signups: boolean }
const fmt = (s: number) => {
  const m = Math.round(s / 60);
  if (s > 0 && m === 0) return 'menos de 1 min';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};
const ago = (ts: number | null) => {
  if (!ts) return 'todavía no jugó';
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'jugó recién';
  if (m < 60) return `jugó hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `jugó hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'jugó ayer' : `jugó hace ${d} días`;
};
const when = (ts: number) => new Date(ts).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const dayLabel = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '');

/** Traduce un evento técnico del registro del chico a una frase que entienda un adulto. */
function eventText(e: { type: string; ref: string }, cat: PublicCatalog): string {
  switch (e.type) {
    case 'game': return `Jugó a «${cat.games.find((g) => g.id === e.ref)?.name ?? e.ref}»`;
    case 'egg': { const a = cat.accessories.find((x) => x.id === e.ref); return a ? `Abrió un huevo y encontró «${a.name}»` : 'Abrió un huevo y ganó polvo de estrellas'; }
    case 'found': return `Encontró ${cat.hidden.find((h) => h.id === e.ref)?.kind === 'egg' ? 'un huevo' : 'una estrella'} escondida en el mundo`;
    case 'avatar': return 'Cambió el aspecto de su personaje';
    case 'mission': {
      const [kind, id] = e.ref.split(':'); const m = cat.missions.find((x) => x.id === id)?.title ?? id;
      return ({ wait: `Pidió que apruebes un paso de «${m}»`, ok: `Aprobaste un paso de «${m}»`, no: `Dejaste para más adelante un paso de «${m}»`, done: `Completó la misión «${m}»` } as Record<string, string>)[kind] ?? `Misión «${m}»`;
    }
    default: return e.ref;
  }
}
const AUDIT_TEXT: Record<string, string> = {
  'consent.accepted': 'Aceptaste el consentimiento parental', 'child.created': 'Creaste un perfil', 'child.updated': 'Cambiaste los ajustes de un perfil',
  'child.deleted': 'Eliminaste un perfil', 'child.code_issued': 'Generaste un código para otro dispositivo', 'child.session_opened': 'Abriste el juego como el chico',
  'child.sessions_revoked': 'Cerraste todas las sesiones abiertas', 'mission.approved': 'Aprobaste un paso de una misión', 'mission.declined': 'Dejaste un paso para más adelante',
};

/** Confirmación en la propia pantalla (reemplaza a confirm()/prompt(), que en el celular se ven mal o se bloquean). */
function Confirm({ message, word, action, onYes, onNo }: { message: string; word?: string; action: string; onYes: () => void; onNo: () => void }) {
  const [t, setT] = useState('');
  return (
    <div className="confirm" role="alertdialog" aria-label={message}>
      <p><b>{message}</b></p>
      {word && <label>Para confirmar escribí <b>{word}</b><input value={t} onChange={(e) => setT(e.target.value)} autoCapitalize="characters" autoComplete="off" /></label>}
      <div className="row"><button className="btn small danger" disabled={!!word && t.trim().toUpperCase() !== word} onClick={onYes}>{action}</button><button className="btn small ghost" onClick={onNo}>Cancelar</button></div>
    </div>
  );
}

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
      <p>Desde acá manejás lo que ven y hacen los chicos en desbloque.kids.</p>
      <ul className="perks">
        <li>⏱️ <span><b>Ponés el límite de tiempo</b> y elegís qué lugares pueden visitar.</span></li>
        <li>✅ <span><b>Aprobás las misiones</b> que hacen con vos en el mundo real.</span></li>
        <li>👀 <span><b>Ves qué hicieron</b>, cuánto jugaron, y podés borrar sus datos cuando quieras.</span></li>
      </ul>
      <p className="muted">Entrá con tu cuenta de <b>desbloque.ar</b>. Si todavía no tenés una, creala en <a href="https://desbloque.ar" rel="noopener">desbloque.ar</a> y volvé.</p>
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
      <p className="muted">Los chicos no pueden entrar acá: tu sesión se cierra sola al cerrar el navegador.</p>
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
  const [askDeleteAll, setAskDeleteAll] = useState(false);
  const load = useCallback(async () => {
    try { const m = await adultCall<Me>('guardianMe'); setMe(m); setApprovals(m.children.length ? (await adultCall('guardianApprovals')).items : []); }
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
  const nameOf = (id?: string) => me.children.find((c) => c.id === id)?.nickname;
  const first = me.children.length === 0;
  return (
    <div className="parents">
      <header className="lhead"><span className="logo">desbloque<b>.kids</b> <small>adultos</small></span><nav><Link to="/privacidad">Privacidad</Link><button className="pill" onClick={onOut}>Cerrar sesión</button></nav></header>
      <div className="flash" aria-live="polite">{err && <p className="error" role="alert">{err}</p>}{info && <p className="okmsg" role="status">{info}</p>}</div>

      {approvals.length > 0 && (
        <section className="approvals" aria-label="Pendientes de aprobar"><h2>✋ Te esperan ({approvals.length})</h2>
          <p className="muted">Los chicos dicen que hicieron esto con un adulto. Aprobalo solo si lo hicieron de verdad y de forma segura.</p>
          {approvals.map((a) => <div key={`${a.childId}${a.missionId}${a.stepId}`} className="approval">
            <p><b>{a.nickname}</b> dice que hizo con un adulto: <b>{a.title}</b> <span className="muted">(misión «{a.missionTitle}»)</span></p><p>{a.text}</p><p className="safety">🛟 {a.safety}</p>
            <div className="row"><button className="btn small" onClick={() => run(() => adultCall('guardianResolveApproval', { childId: a.childId, missionId: a.missionId, stepId: a.stepId, approve: true }), 'Aprobado. ¡Suma para su misión!')}>Sí, lo hicimos</button><button className="btn small ghost" onClick={() => run(() => adultCall('guardianResolveApproval', { childId: a.childId, missionId: a.missionId, stepId: a.stepId, approve: false }), 'Quedó para más adelante.')}>Todavía no</button></div></div>)}
        </section>
      )}

      <section aria-label="Perfiles"><h2>Tus chicos <span className="muted">({me.children.length}/{me.max})</span></h2>
        {first && (
          <div className="welcome">
            <p><b>Empecemos.</b> Son tres pasos:</p>
            <ol><li><b>Creá un perfil</b> con un apodo (nunca el nombre real) y la edad.</li><li><b>Dejá que juegue:</b> tocá «Jugar ahora» en este dispositivo, o generá un código para el celular o la tablet del chico.</li><li><b>Volvé de a ratos</b> para ver qué hizo y aprobar las misiones que hacen con vos.</li></ol>
          </div>
        )}
        <div className="kidcards">{me.children.map((c) => {
          const lim = c.settings.dailyMinutes * 60; const pct = lim ? Math.min(100, Math.round((c.todaySeconds / lim) * 100)) : 0; const full = lim > 0 && c.todaySeconds >= lim;
          return (
          <article key={c.id} className={`kidcard${view?.id === c.id ? ' open' : ''}`}>
            <AvatarView config={c.avatar} items={catalog.accessories} size={96} />
            <div className="kidinfo">
              <h3>{c.nickname} <small className="muted">· {AGE_BAND_LABEL[c.ageBand]}</small>{c.pending.length > 0 && <span className="badge">{c.pending.length} para aprobar</span>}</h3>
              <p className="muted">{ago(c.lastSeenAt)}</p>
              <div className={`timebar${full ? ' full' : ''}`} role="img" aria-label={lim ? `Hoy jugó ${fmt(c.todaySeconds)} de ${c.settings.dailyMinutes} minutos` : `Hoy jugó ${fmt(c.todaySeconds)}, sin límite`}>
                <i style={{ width: lim ? `${pct}%` : c.todaySeconds ? '100%' : '0%' }} />
              </div>
              <p className="timetxt">Hoy: <b>{fmt(c.todaySeconds)}</b>{lim ? <> de {c.settings.dailyMinutes} min{full && ' · llegó al límite'}</> : ' · sin límite diario'}</p>
              <p className="stats">⭐ {c.stars} estrellas · 🥚 {c.eggs} huevos · 🎯 {c.missionsDone} misiones</p>
              <div className="row start">
                <button className="btn small" onClick={() => setView({ kind: 'activity', id: c.id })}>Ver actividad</button>
                <button className="btn small ghost" onClick={() => setView({ kind: 'settings', id: c.id })}>Límites y ajustes</button>
              </div>
              <details className="more"><summary>Jugar con {c.nickname} / otro dispositivo</summary>
                <div className="row start">
                  <button className="btn small ghost" onClick={() => enter(c.id)}>▶ Jugar ahora en este dispositivo</button>
                  <button className="btn small ghost" onClick={async () => { const r = await run(() => adultCall('childLinkCode', { childId: c.id })); if (r) setCode({ id: c.id, ...r }); }}>📱 Código para su celular o tablet</button>
                </div>
                <p className="muted small">«Jugar ahora» cierra tu sesión de adulto y deja el juego abierto para el chico. El código sirve para abrirlo en otro dispositivo, sin que tenga acceso a este panel.</p>
              </details>
              {code?.id === c.id && <p className="code" role="status">Código: <b>{code.code.slice(0, 4)} {code.code.slice(4)}</b><br /><small>Se usa una sola vez y vence en 10 minutos. Escribilo en <b>kids.desbloque.ar/jugar</b> desde el otro dispositivo.</small></p>}
            </div>
          </article>);
        })}
        </div>
        {me.children.length < me.max && me.signups ? <NewChild first={first} onCreate={(n, a) => run(() => adultCall('childCreate', { nickname: n, ageBand: a }), 'Perfil creado. Ya puede jugar.')} /> : !me.signups ? <p className="notice">Por ahora no se pueden crear perfiles nuevos.</p> : <p className="muted">Llegaste al máximo de {MAX_CHILDREN} perfiles.</p>}
      </section>

      {view && me.children.some((c) => c.id === view.id) && <Drawer key={`${view.kind}${view.id}`} view={view} me={me} onClose={() => setView(null)} run={run} />}

      <section><h2>Qué hiciste vos</h2>
        <details onToggle={async (e) => { if ((e.target as HTMLDetailsElement).open && !audit) setAudit((await adultCall('guardianAudit')).entries); }}>
          <summary>Ver el registro de tus acciones en el panel</summary>
          {!audit ? <p className="muted">Cargando…</p> : audit.length === 0 ? <p className="muted">Todavía no hay acciones.</p> :
            <ul className="audit">{audit.map((a, i) => <li key={i}><span className="muted">{when(a.at)}</span> · {AUDIT_TEXT[a.action] ?? a.action}{nameOf(a.childId) && <> · <b>{nameOf(a.childId)}</b></>}</li>)}</ul>}
        </details>
      </section>

      <section className="danger"><h2>Datos y privacidad</h2>
        <p>Los comercios y profesionales de desbloque.ar <b>no pueden ver</b> a los chicos. Cada perfil tiene solo un apodo, una franja de edad y su progreso de juego. Podés descargar o borrar los datos de cada chico desde «Límites y ajustes».</p>
        {askDeleteAll
          ? <Confirm message="Se eliminan todos los perfiles y tu espacio familiar en desbloque.kids. No se puede deshacer." word="ELIMINAR" action="Eliminar todo" onNo={() => setAskDeleteAll(false)} onYes={async () => { await run(() => adultCall('guardianDeleteAll', { confirm: 'ELIMINAR' })); onOut(); }} />
          : <button className="btn small ghost" onClick={() => setAskDeleteAll(true)}>Eliminar todo mi espacio familiar</button>}
      </section>
    </div>
  );
}

function Consent({ onOk, onOut }: { onOk: () => void; onOut: () => void }) {
  const [a, setA] = useState(false); const [b, setB] = useState(false);
  return (
    <div className="center-card wide">
      <h1>Antes de empezar: consentimiento</h1>
      <p className="muted">Es lo que aceptás para que tus chicos puedan jugar. Leelo con calma; podés salir sin aceptar.</p>
      <pre className="consent" tabIndex={0}>{CONSENT_TEXT}</pre>
      <label className="check"><input type="checkbox" checked={a} onChange={(e) => setA(e.target.checked)} /> Soy una persona adulta y responsable de los chicos que voy a registrar.</label>
      <label className="check"><input type="checkbox" checked={b} onChange={(e) => setB(e.target.checked)} /> Leí y acepto el consentimiento.</label>
      <div className="row"><button className="btn" disabled={!a || !b} onClick={onOk}>Aceptar y continuar</button><button className="btn ghost" onClick={onOut}>Salir</button></div>
    </div>
  );
}

function NewChild({ onCreate, first }: { onCreate: (n: string, a: AgeBand) => void; first: boolean }) {
  const [n, setN] = useState(''); const [a, setA] = useState<AgeBand>('7-9');
  return (
    <form className="newchild" onSubmit={(e) => { e.preventDefault(); onCreate(n.trim(), a); setN(''); }}>
      <h3>{first ? 'Creá el primer perfil' : 'Agregar otro perfil'}</h3>
      <label>Apodo <input value={n} maxLength={16} onChange={(e) => setN(e.target.value)} placeholder="Un apodo, no el nombre real" autoComplete="off" /></label>
      <label>Edad <select value={a} onChange={(e) => setA(e.target.value as AgeBand)}>{AGE_BANDS.map((x) => <option key={x} value={x}>{AGE_BAND_LABEL[x]}</option>)}</select></label>
      <button className="btn small" disabled={!n.trim()}>Crear perfil</button>
      <p className="muted small full">La edad solo sirve para mostrarle juegos y misiones acordes. Después podés cambiarla.</p>
    </form>
  );
}

const PRESETS = [15, 30, 45, 60, 90, 0];

function Drawer({ view, me, onClose, run }: { view: { kind: 'settings' | 'activity'; id: string }; me: Me; onClose: () => void; run: (f: () => Promise<any>, ok?: string) => Promise<any> }) {
  const { catalog } = useCatalog();
  const child = me.children.find((c) => c.id === view.id)!;
  const ref = useRef<HTMLElement>(null);
  const [s, setS] = useState<ChildSettings>(child.settings);
  const [act, setAct] = useState<any>(null);
  const [nick, setNick] = useState(child.nickname); const [age, setAge] = useState<AgeBand>(child.ageBand);
  const [ask, setAsk] = useState<'delete' | null>(null);
  useEffect(() => { ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); ref.current?.querySelector('h2')?.focus(); }, []);
  useEffect(() => { if (view.kind === 'activity') adultCall('childActivity', { childId: view.id }).then(setAct).catch(() => {}); }, [view]);
  const togglePlace = (id: string) => setS((x) => { const all = x.places.length ? x.places : catalog.places.map((p) => p.id); const next = all.includes(id) ? all.filter((p) => p !== id) : [...all, id]; return { ...x, places: next.length === catalog.places.length ? [] : next }; });
  const allowed = (id: string) => s.places.length === 0 || s.places.includes(id);
  const dirty = nick.trim() !== child.nickname || age !== child.ageBand || JSON.stringify(s) !== JSON.stringify(child.settings);
  const noPlaces = catalog.places.every((p) => !allowed(p.id));
  return (
    <section className="drawer" aria-label={view.kind === 'settings' ? 'Ajustes' : 'Actividad'} ref={ref}>
      <button className="pill" onClick={onClose}>✕ Cerrar</button>
      {view.kind === 'settings' ? (
        <>
          <h2 tabIndex={-1}>Límites y ajustes de {child.nickname}</h2>
          <div className="stack">
            <fieldset><legend>Tiempo de juego por día</legend>
              <p className="big-num">{s.dailyMinutes === 0 ? 'Sin límite' : `${s.dailyMinutes} minutos`}</p>
              <div className="row start presets">{PRESETS.map((m) => <button key={m} type="button" className={`pill${s.dailyMinutes === m ? ' stat' : ''}`} aria-pressed={s.dailyMinutes === m} onClick={() => setS({ ...s, dailyMinutes: m })}>{m === 0 ? 'Sin límite' : `${m} min`}</button>)}</div>
              <label className="sr-label">Ajuste fino<input type="range" min={0} max={180} step={5} value={s.dailyMinutes} onChange={(e) => setS({ ...s, dailyMinutes: Number(e.target.value) })} /></label>
              <p className="muted small">Al llegar al límite, el juego se pausa hasta mañana. El tiempo se cuenta solo mientras la pantalla está abierta.</p>
            </fieldset>
            <fieldset><legend>Lugares que puede visitar</legend>
              {catalog.places.map((p) => <label key={p.id} className="check"><input type="checkbox" checked={allowed(p.id)} onChange={() => togglePlace(p.id)} /> {p.name}</label>)}
              {noPlaces && <p className="error">Dejá al menos un lugar habilitado.</p>}
            </fieldset>
            <fieldset><legend>Otras opciones</legend>
              <label className="check"><input type="checkbox" checked={s.sound} onChange={(e) => setS({ ...s, sound: e.target.checked })} /> Sonidos del juego</label>
              <label className="check"><input type="checkbox" checked={s.communityInfo} onChange={(e) => setS({ ...s, communityInfo: e.target.checked })} /> Mostrar comercios de la zona que ayudan a los animales</label>
            </fieldset>
            <fieldset><legend>Perfil</legend>
              <label>Apodo <input value={nick} maxLength={16} onChange={(e) => setNick(e.target.value)} /></label>
              <label>Edad <select value={age} onChange={(e) => setAge(e.target.value as AgeBand)}>{AGE_BANDS.map((x) => <option key={x} value={x}>{AGE_BAND_LABEL[x]}</option>)}</select></label>
            </fieldset>
            <div className="savebar"><button className="btn" disabled={!dirty || noPlaces || !nick.trim()} onClick={() => run(() => adultCall('childUpdate', { childId: child.id, nickname: nick.trim(), ageBand: age, settings: s }), 'Ajustes guardados. Se aplican la próxima vez que abra el juego.')}>Guardar cambios</button>{dirty && <span className="muted">Tenés cambios sin guardar</span>}</div>
          </div>
          <h3>Seguridad y datos</h3>
          <div className="row start">
            <button className="btn small ghost" title="Útil si un dispositivo se perdió o se prestó" onClick={() => run(() => adultCall('childRevokeSessions', { childId: child.id }), 'Se cerraron las sesiones abiertas de ' + child.nickname + '.')}>Cerrar sus sesiones abiertas</button>
            <button className="btn small ghost" onClick={async () => { const r = await run(() => adultCall('childExport', { childId: child.id })); if (r) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' })); a.download = `datos-${child.nickname}.json`; a.click(); } }}>Descargar sus datos</button>
            {ask !== 'delete' && <button className="btn small danger" onClick={() => setAsk('delete')}>Eliminar perfil</button>}
          </div>
          <p className="muted small">«Cerrar sesiones» saca a {child.nickname} de todos los dispositivos donde esté jugando; para volver necesita un código nuevo.</p>
          {ask === 'delete' && <Confirm message={`¿Eliminar el perfil de ${child.nickname}? Se pierde todo su progreso y no se puede deshacer.`} action="Sí, eliminar" onNo={() => setAsk(null)} onYes={async () => { await run(() => adultCall('childDelete', { childId: child.id }), 'Perfil eliminado.'); onClose(); }} />}
        </>
      ) : (
        <>
          <h2 tabIndex={-1}>Actividad de {child.nickname}</h2>
          {!act ? <p><span className="spinner" /> Cargando…</p> : <Activity child={child} act={act} cat={catalog} />}
        </>
      )}
    </section>
  );
}

function Activity({ child, act, cat }: { child: ChildView; act: any; cat: PublicCatalog }) {
  // Últimos 7 días, incluidos los que no jugó (con el mismo corte de día que usa el servidor).
  const usage: Record<string, number> = Object.fromEntries(act.usage.map((u: any) => [u.day, u.seconds]));
  const days = Array.from({ length: 7 }, (_, i) => todayKey(Date.now() - (6 - i) * 86_400_000));
  const secs = days.map((d) => usage[d] ?? 0); const max = Math.max(60, ...secs); const total = secs.reduce((a, b) => a + b, 0); const played = secs.filter(Boolean).length;
  const lim = child.settings.dailyMinutes * 60;
  const missions: any[] = act.missions;
  return (
    <>
      <div className="statgrid">
        <div><b>⭐ {child.stars}</b>estrellas</div><div><b>🥚 {act.eggs}</b>huevos sin abrir</div><div><b>🎯 {child.missionsDone}</b>misiones listas</div><div><b>🎒 {child.owned}</b>accesorios</div>
      </div>
      <h3>Tiempo de juego, últimos 7 días</h3>
      <div className="bars" role="img" aria-label={`Jugó ${fmt(total)} en total en la última semana`}>
        {days.map((d, i) => <div key={d} className="bar"><span className="bval">{secs[i] ? fmt(secs[i]) : ''}</span><i className={lim && secs[i] >= lim ? 'full' : ''} style={{ height: `${Math.max(secs[i] ? 6 : 2, (secs[i] / max) * 100)}%` }} /><span className="bday">{i === 6 ? 'hoy' : dayLabel(d)}</span></div>)}
      </div>
      <p className="muted">{played === 0 ? 'No jugó en la última semana.' : <>Jugó <b>{played}</b> {played === 1 ? 'día' : 'días'} · promedio <b>{fmt(Math.round(total / played))}</b> por día de juego.</>}</p>
      {missions.length > 0 && <>
        <h3>Misiones</h3>
        <ul className="audit">{missions.map((m) => <li key={m.id}>{m.done ? '✅' : m.waiting.length ? '✋' : '🔄'} <b>{cat.missions.find((x) => x.id === m.id)?.title ?? m.id}</b> <span className="muted">· {m.done ? 'completada' : m.waiting.length ? 'espera tu aprobación' : 'en curso'}</span></li>)}</ul>
      </>}
      <h3>Lo último que hizo</h3>
      {act.recent.length === 0 ? <p className="muted">Todavía no hizo nada.</p> :
        <ul className="audit">{act.recent.slice(0, 12).map((r: any, i: number) => <li key={i}><span className="muted">{when(r.at)}</span> · {eventText(r, cat)}</li>)}</ul>}
    </>
  );
}
