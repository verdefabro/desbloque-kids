import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { KidState } from '../../../shared/types';
import { Say } from '../components/Character';
import { KidBar } from '../components/KidBar';
import { useCatalog, useKid } from '../lib/kid';
import { confetti } from '../lib/confetti';
import { beep } from '../lib/sfx';

const AREA = { animal: '🐾 Animales', nature: '🌳 Naturaleza', community: '🏘 Comunidad' } as const;

export function MissionList() {
  const { catalog, flags } = useCatalog();
  const { state } = useKid();
  const list = catalog.missions.filter((m) => m.ageBands.includes(state.ageBand) && (!state.settings.places.length || state.settings.places.includes(m.placeId)));
  return (
    <div className="page">
      <KidBar back="/mundo" />
      <main>
        <h1>Misiones</h1>
        <p className="muted">Aprendé, jugá y ayudá. Las actividades del mundo real se hacen siempre con un adulto.</p>
        {!flags.missions && <p className="notice">Las misiones están descansando por ahora.</p>}
        {(['animal', 'nature', 'community'] as const).map((a) => { const ms = list.filter((m) => m.area === a); return ms.length ? (
          <section key={a}><h2>{AREA[a]}</h2><div className="cards">{ms.map((m) => { const st = state.missions[m.id]; return (
            <Link key={m.id} to={flags.missions ? `/misiones/${m.id}` : '#'} className="card"><h3>{m.title}</h3><p>{m.intro}</p>{st?.done ? <span className="stars">✅ Hecha</span> : st?.waiting.length ? <span className="stars">⏳ Esperando a un adulto</span> : st?.steps.length ? <span className="stars">{st.steps.length}/{m.steps.length} pasos</span> : null}</Link>
          ); })}</div></section>
        ) : null; })}
      </main>
    </div>
  );
}

export function MissionPage() {
  const { id } = useParams();
  const { catalog } = useCatalog();
  const { state, setState, call } = useKid();
  const m = catalog.missions.find((x) => x.id === id);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (!m || !m.ageBands.includes(state.ageBand)) return <div className="page"><KidBar /><main><p className="center-note">Esa misión no está disponible.</p><Link className="btn" to="/misiones">Volver</Link></main></div>;
  const st = state.missions[m.id] ?? { done: false, steps: [], waiting: [] };
  const step = m.steps.find((s) => !st.steps.includes(s.id));
  const send = async (data: object) => {
    setBusy(true); setMsg('');
    try {
      const r = await call<{ step: any; state: KidState }>('kidMissionStep', { missionId: m.id, stepId: step!.id, ...data });
      setState(r.state);
      if (r.step.status === 'wrong') { beep('no'); setMsg(`Casi. ${r.step.explain}`); }
      else if (r.step.status === 'correct') { beep('ok'); setMsg(`¡Correcto! ${r.step.explain ?? ''}`); }
      if (r.step.completed) { confetti({ count: 200 }); beep('win'); }
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="page">
      <KidBar back="/misiones" />
      <main className="mission">
        <h1>{m.title}</h1>
        <div className="progress" aria-label={`Paso ${Math.min(st.steps.length + 1, m.steps.length)} de ${m.steps.length}`}>{m.steps.map((s) => <i key={s.id} className={st.steps.includes(s.id) ? 'on' : ''} />)}</div>
        {st.done || !step ? (
          <div className="reward"><h2>¡Misión cumplida!</h2><p>Ganaste {m.reward.stars} ⭐{m.reward.eggs ? ' y un huevo misterioso 🥚' : ''}.</p><Say id={m.character} kind="win" /><Link className="btn" to="/misiones">Más misiones</Link></div>
        ) : (
          <div className="stepcard">
            <Say id={m.character} kind="place" text={st.steps.length === 0 ? m.intro : undefined} size={84} />
            {step.type === 'learn' && <><h2>{step.title}</h2><p className="story">{step.text}</p><button className="btn" disabled={busy} onClick={() => send({})}>Entendido</button></>}
            {step.type === 'quiz' && <><h2>{step.question}</h2><div className="options">{step.options.map((o: string, i: number) => <button key={o} className="opt" disabled={busy} onClick={() => send({ choice: i })}>{o}</button>)}</div></>}
            {step.type === 'withAdult' && (st.waiting.includes(step.id) ? (
              <><h2>{step.title}</h2><p className="story">¡Muy bien! Ahora un adulto tiene que confirmar que lo hicieron juntos. Pedile que abra su panel en desbloque.kids.</p><p className="safety">⏳ Esperando al adulto…</p></>
            ) : (
              <><h2>{step.title} <small>(con un adulto)</small></h2><p className="story">{step.text}</p><p className="safety">🛟 {step.safety}</p><button className="btn" disabled={busy} onClick={() => send({})}>Lo hice con un adulto</button></>
            ))}
            {msg && <p className="fact" role="status">{msg}</p>}
          </div>
        )}
      </main>
    </div>
  );
}
