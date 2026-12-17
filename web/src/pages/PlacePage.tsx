import { Link, useParams } from 'react-router-dom';
import { Glyph } from '../components/Glyph';
import { KidBar } from '../components/KidBar';
import { Say } from '../components/Character';
import { Scene } from '../components/Scene';
import { confetti } from '../lib/confetti';
import { beep } from '../lib/sfx';
import { useCatalog, useKid } from '../lib/kid';
import type { KidState } from '../../../shared/types';
import { useState } from 'react';

export default function PlacePage() {
  const { id } = useParams();
  const { catalog } = useCatalog();
  const { state, setState, call } = useKid();
  const place = catalog.places.find((p) => p.id === id);
  const [msg, setMsg] = useState('');
  if (!place || !place.ageBands.includes(state.ageBand) || (state.settings.places.length && !state.settings.places.includes(place.id))) {
    return <div className="page"><KidBar /><main><p className="center-note">Ese lugar no está disponible.</p><Link className="btn" to="/mundo">Volver al mapa</Link></main></div>;
  }
  const objs = catalog.hidden.filter((h) => h.placeId === place.id);
  const games = catalog.games.filter((g) => g.placeId === place.id && g.ageBands.includes(state.ageBand));
  const missions = catalog.missions.filter((m) => m.placeId === place.id && m.ageBands.includes(state.ageBand));
  const eggs = state.eggInv[`huevo-${place.id}`] ?? 0;
  const find = async (oid: string) => {
    if (state.foundToday.includes(oid)) return;
    try {
      const r = await call<{ found: { already: boolean; kind: string }; state: KidState }>('kidFindHidden', { objectId: oid });
      setState(r.state);
      if (!r.found.already) {
        if (r.found.kind === 'egg') { confetti(); beep('egg'); setMsg('¡Encontraste un huevo misterioso! Abrilo en tu colección.'); }
        else { confetti({ count: 40 }); beep('win'); setMsg('¡Una estrella! +1 ⭐'); }
      }
    } catch (e: any) { setMsg(e.message); }
  };
  return (
    <div className="page">
      <KidBar back="/mundo" />
      <main>
        <h1>{place.name}</h1>
        <p className="muted">{place.blurb}</p>
        <Scene placeId={place.id}>
          {objs.map((o) => {
            const got = state.foundToday.includes(o.id);
            return <button key={o.id} className={`hid ${got ? 'found' : ''} ${o.kind}`} style={{ left: `${o.x}%`, top: `${o.y}%` }} onClick={() => find(o.id)} aria-label={got ? `${o.label} (ya lo encontraste hoy)` : `Algo escondido: tocá para ver`} disabled={got}><Glyph name={o.glyph} size={30} /></button>;
          })}
        </Scene>
        <p className="hint" role="status">{msg || `Hay ${objs.length} cosas escondidas. Hoy encontraste ${objs.filter((o) => state.foundToday.includes(o.id)).length}.`}</p>
        <Say id={place.character} kind="place" />
        {eggs > 0 && <Link className="btn" to="/coleccion">🥚 Tenés {eggs} huevo{eggs > 1 ? 's' : ''} de este lugar</Link>}
        {games.length > 0 && <section><h2>Juegos</h2><div className="cards">{games.map((g) => <Link key={g.id} to={`/juego/${g.id}`} className="card"><h3>{g.name}</h3><p>{g.blurb}</p>{state.gamesBest[g.id] ? <span className="stars">{'⭐'.repeat(state.gamesBest[g.id])}</span> : null}</Link>)}</div></section>}
        {missions.length > 0 && <section><h2>Misiones</h2><div className="cards">{missions.map((m) => <Link key={m.id} to={`/misiones/${m.id}`} className="card"><h3>{m.title}</h3><p>{m.intro}</p>{state.missions[m.id]?.done && <span className="stars">✅ Hecha</span>}</Link>)}</div></section>}
      </main>
    </div>
  );
}
