import { Link } from 'react-router-dom';
import { Character, Say } from '../components/Character';
import { Glyph } from '../components/Glyph';
import { KidBar } from '../components/KidBar';
import { useCatalog, useKid } from '../lib/kid';

const ICON: Record<string, string> = { plaza: 'star', bosque: 'acorn', taller: 'gear', laboratorio: 'flask', ciudad: 'key', animales: 'bone', isla: 'shell', jardin: 'leaf' };

export default function World() {
  const { state } = useKid();
  const { catalog, flags } = useCatalog();
  if (!flags.worldOpen) return <div className="center-note">El mundo está descansando por un rato. ¡Volvemos pronto!</div>;
  const open = (id: string, bands: string[]) => (state.settings.places.length === 0 || state.settings.places.includes(id)) && bands.includes(state.ageBand);
  const eggs = Object.entries(state.eggInv).filter(([, n]) => n > 0).length;
  return (
    <div className="page">
      <KidBar />
      <main>
        <h1 className="sr">Mundo de Bloqui, Rumbi y Firu</h1>
        <Say id="bloqui" kind="welcome" size={84} />
        <div className="worldmap" role="navigation" aria-label="Lugares del mundo">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <rect width="100" height="100" fill="#9ADFFF" />
            <path d="M8 24 Q20 8 50 10 Q86 8 94 30 Q100 60 90 78 Q74 98 48 94 Q18 98 8 74 Q-2 48 8 24Z" fill="#8AD38A" stroke="#17152B" strokeWidth="0.6" />
            <path d="M50 52 Q30 44 18 30 M50 52 Q70 44 80 28 M50 52 Q70 60 82 66 M50 52 Q30 60 16 66 M50 52 V20 M50 52 Q40 70 32 86 M50 52 Q60 70 68 88" fill="none" stroke="#F2DDA0" strokeWidth="2.4" strokeLinecap="round" />
            <ellipse cx="50" cy="52" rx="9" ry="6" fill="#F2C94C" stroke="#17152B" strokeWidth="0.5" />
          </svg>
          {catalog.places.map((p) => {
            const ok = open(p.id, p.ageBands);
            const hasEgg = !!state.eggInv[`huevo-${p.id}`];
            const found = catalog.hidden.filter((h) => h.placeId === p.id && state.foundToday.includes(h.id)).length;
            return (
              <Link key={p.id} to={ok ? `/lugar/${p.id}` : '#'} className={`place ${ok ? '' : 'locked'}`} style={{ left: `${Math.min(82, Math.max(18, p.x))}%`, top: `${Math.min(90, Math.max(10, p.y))}%`, ['--c' as string]: p.color }} aria-disabled={!ok} onClick={(e) => { if (!ok) e.preventDefault(); }}>
                <span className="medal">{ok ? <Glyph name={ICON[p.id] ?? 'star'} size={34} /> : '🔒'}{hasEgg && <i className="eggdot">🥚</i>}</span>
                <span className="plabel">{p.name}</span>
                {ok && found > 0 && <span className="pfound">{found} hallazgo{found > 1 ? 's' : ''} hoy</span>}
              </Link>
            );
          })}
          <div className="wander w1"><Character id="bloqui" size={64} anim="hop" /></div>
          <div className="wander w2"><Character id="rumbi" size={64} anim="wiggle" /></div>
          <div className="wander w3"><Character id="firu" size={64} anim="hop" /></div>
        </div>
        <nav className="quick">
          <Link className="btn" to="/misiones"><span aria-hidden>🐾</span><b>Misiones</b></Link>
          <Link className="btn" to="/avatar"><span aria-hidden>🎨</span><b>Mi personaje</b></Link>
          <Link className="btn" to="/coleccion"><span aria-hidden>🥚</span><b>Colección</b>{eggs > 0 && <i className="qbadge">{eggs}</i>}</Link>
        </nav>
      </main>
    </div>
  );
}
