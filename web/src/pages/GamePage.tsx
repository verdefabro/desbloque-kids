import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MAX_LEVEL_BY_AGE } from '../../../shared/rules';
import type { GameId, KidState } from '../../../shared/types';
import { Say } from '../components/Character';
import { KidBar } from '../components/KidBar';
import { GAME_COMPONENTS } from '../games';
import { confetti } from '../lib/confetti';
import { beep } from '../lib/sfx';
import { useCatalog, useKid } from '../lib/kid';

interface Reward { rewarded: boolean; stars: number; egg: boolean; capped: boolean }

export default function GamePage() {
  const { id } = useParams();
  const { catalog } = useCatalog();
  const { state, setState, call } = useKid();
  const game = catalog.games.find((g) => g.id === id);
  const place = catalog.places.find((p) => p.id === game?.placeId);
  const maxLevel = MAX_LEVEL_BY_AGE[state.ageBand];
  const [level, setLevel] = useState<1 | 2 | 3 | null>(null);
  const [run, setRun] = useState(0);
  const [reward, setReward] = useState<(Reward & { played: number }) | null>(null);
  const [err, setErr] = useState('');
  const seed = useMemo(() => Math.floor(Math.random() * 2 ** 30), [run]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!game || !place || !game.ageBands.includes(state.ageBand) || (state.settings.places.length && !state.settings.places.includes(place.id))) {
    return <div className="page"><KidBar /><main><p className="center-note">Ese juego no está disponible.</p><Link className="btn" to="/mundo">Volver al mapa</Link></main></div>;
  }
  const Comp = GAME_COMPONENTS[game.id as GameId];
  const finish = async (stars: 1 | 2 | 3) => {
    try {
      const r = await call<{ reward: Reward; state: KidState }>('kidCompleteGame', { gameId: game.id, level, stars });
      setState(r.state); setReward({ ...r.reward, played: stars });
      if (r.reward.rewarded) { confetti({ count: stars === 3 ? 160 : 70 }); beep(r.reward.egg ? 'egg' : 'win'); }
    } catch (e: any) { setErr(e.message); }
  };
  return (
    <div className="page">
      <KidBar back={`/lugar/${place.id}`} />
      <main>
        <h1>{game.name}</h1>
        {err && <p className="error" role="alert">{err}</p>}
        {reward ? (
          <div className="reward" role="status">
            <div className="stars big">{'⭐'.repeat(reward.played)}{'☆'.repeat(3 - reward.played)}</div>
            <h2>{reward.played === 3 ? '¡Increíble!' : reward.played === 2 ? '¡Muy bien!' : '¡Bien hecho!'}</h2>
            {reward.rewarded ? <p>Ganaste {reward.stars} estrella{reward.stars > 1 ? 's' : ''}.{reward.egg && ' ¡Y un huevo misterioso! 🥚'}</p> : <p>Hoy ya juntaste todo lo que se puede de este juego. ¡Pero podés seguir jugando por diversión!</p>}
            <Say id={place.character} kind="win" size={90} />
            <div className="row"><button className="btn" onClick={() => { setReward(null); setRun((r) => r + 1); }}>Jugar de nuevo</button>{reward.egg && <Link className="btn" to="/coleccion">Abrir el huevo</Link>}<Link className="btn ghost" to={`/lugar/${place.id}`}>Volver</Link></div>
          </div>
        ) : level === null ? (
          <div className="levelpick">
            <p>{game.blurb}</p>
            <h2>Elegí el nivel</h2>
            <div className="row">{([1, 2, 3] as const).filter((l) => l <= maxLevel).map((l) => <button key={l} className="btn big" onClick={() => setLevel(l)}>{l === 1 ? '🌱 Fácil' : l === 2 ? '🌿 Medio' : '🌳 Desafío'}</button>)}</div>
          </div>
        ) : <Comp key={run} age={state.ageBand} level={level} seed={seed} onDone={finish} />}
      </main>
    </div>
  );
}
