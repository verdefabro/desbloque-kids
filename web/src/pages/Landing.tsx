import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AvatarView } from '../art/avatarArt';
import { Glyph } from '../components/Glyph';
import { confetti } from '../lib/confetti';
import { getChildToken } from '../lib/childSession';
import { useCatalog } from '../lib/kid';
import { RARITY_LABEL, type Accessory } from '../../../shared/types';

const ICON: Record<string, string> = { plaza: 'star', bosque: 'acorn', taller: 'gear', laboratorio: 'flask', ciudad: 'key', animales: 'bone', isla: 'shell', jardin: 'leaf' };
const FLOATERS: { g: string; x: number; y: number; s: number; d: number }[] = [
  { g: 'star', x: 6, y: 12, s: 34, d: 0 }, { g: 'key', x: 88, y: 8, s: 32, d: 1.2 }, { g: 'leaf', x: 92, y: 62, s: 30, d: .6 }, { g: 'acorn', x: 4, y: 70, s: 30, d: 1.8 }, { g: 'shell', x: 48, y: 3, s: 26, d: 2.4 },
];
const PHRASES: Record<string, string[]> = {
  bloqui: ['¡Hola! Soy Bloqui. ¿Qué vamos a desbloquear hoy?', '¡Hay un montón de secretos esperando!', '¡Tocame otra vez!'],
  rumbi: ['¡Soy Rumbi! Armé la mochila: ¿exploramos?', 'Los mapas me encantan. ¡Los secretos más!', '¡Vamos, vamos!'],
  firu: ['¡Guau! Soy Firu. ¿Charlamos de animales?', '¡Hoy es un lindo día para aprender algo!', '¡Guau guau! 🐾'],
};

function Hero({ hasKid, open }: { hasKid: boolean; open: boolean }) {
  const { catalog } = useCatalog();
  const [say, setSay] = useState<{ id: string; n: number } | null>(null);
  const [tick, setTick] = useState<Record<string, number>>({});
  const talk = (id: string) => { const n = (tick[id] ?? 0) + 1; setTick({ ...tick, [id]: n }); setSay({ id, n }); };
  const line = say ? PHRASES[say.id][(say.n - 1) % PHRASES[say.id].length] : null;
  return (
    <section className="hero fun">
      <div className="herotext">
        <p className="eyebrow">Un universo de Bloqui, Rumbi y Firu</p>
        <h1>¡Explorá, jugá y <em>desbloqueá</em> aventuras!</h1>
        <p className="lead">Un mundo ilustrado con secretos escondidos, huevos sorpresa y misiones para cuidar a los animales y a tu barrio.</p>
        <div className="cta">
          {open && <Link className="btn big wobble" to={hasKid ? '/mundo' : '/jugar'}>{hasKid ? '▶ Seguir jugando' : '🔑 Tengo un código'}</Link>}
          <Link className="btn ghost big" to="/padres">Soy adulto</Link>
        </div>
        <p className="muted small">¿Sos grande? Entrá con «Soy adulto» para crear el perfil del chico o la chica.</p>
      </div>
      <div className="stage">
        <div className="blob" aria-hidden />
        {FLOATERS.map((f, i) => <span key={i} className="floater" aria-hidden style={{ left: `${f.x}%`, top: `${f.y}%`, animationDelay: `${f.d}s` }}><Glyph name={f.g} size={f.s} /></span>)}
        <div className="bubble-wrap" aria-live="polite">{line ? <p className="bubble pop" key={`${say!.id}${say!.n}`}><b>{catalog.characters.find((c) => c.id === say!.id)?.name}</b> {line}</p> : <p className="tapme">👆 ¡Tocá a los personajes!</p>}</div>
        <div className="trio">
          {catalog.characters.filter((c) => c.active).map((c, i) => (
            <button key={c.id} className={`pal pal${i}`} onClick={() => talk(c.id)} aria-label={`Hablar con ${c.name}`}>
              <img src={c.image} alt="" width={200} height={200} draggable={false} />
              <span className="tag" style={{ background: c.color }}>{c.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Huevo de prueba: tres toques y sale un accesorio. Es una muestra; no guarda nada ni da premios. */
function EggToy() {
  const { catalog } = useCatalog();
  const [taps, setTaps] = useState(0); const [prize, setPrize] = useState<Accessory | null>(null);
  const pool = catalog.accessories.filter((a) => a.source === 'egg' && a.active);
  const tap = () => {
    if (prize) return;
    const n = taps + 1; setTaps(n);
    if (n >= 3 && pool.length) { setPrize(pool[Math.floor(Math.random() * pool.length)]); confetti({ count: 120 }); }
  };
  const again = () => { setPrize(null); setTaps(0); };
  return (
    <section className="eggtoy" aria-labelledby="h-egg">
      <h2 id="h-egg">🥚 ¡Probá abrir un huevo!</h2>
      {!prize ? (
        <>
          <button className={`bigegg t${taps}`} onClick={tap} aria-label={`Tocar el huevo (${taps} de 3)`}><span aria-hidden>🥚</span></button>
          <p className="muted">{taps === 0 ? 'Tocalo 3 veces…' : taps === 1 ? '¡Se movió!' : '¡Casi, casi…!'}</p>
        </>
      ) : (
        <div className="prize" role="status">
          <AvatarView config={{ color: '#7057F5', [prize.slot]: prize.id }} items={catalog.accessories} size={140} />
          <p>¡Salió <b>{prize.name}</b>!</p><p className={`rar r-${prize.rarity}`}>{RARITY_LABEL[prize.rarity]}</p>
          <button className="btn small ghost" onClick={again}>Abrir otro</button>
        </div>
      )}
      <p className="muted small">Es una muestra. En el juego los huevos se encuentran escondidos por el mundo.</p>
    </section>
  );
}

export default function Landing() {
  const { flags, catalog } = useCatalog();
  const hasKid = !!getChildToken();
  const games = catalog.games.filter((g) => g.active);
  return (
    <div className="landing">
      <header className="lhead"><span className="logo">desbloque<b>.kids</b></span><nav><Link to="/privacidad">Para familias</Link><Link to="/padres" className="pill">Soy adulto</Link></nav></header>
      <Hero hasKid={hasKid} open={flags.worldOpen} />
      {!flags.worldOpen && <p className="notice">El mundo está descansando por un rato. ¡Volvemos pronto!</p>}

      <section className="lsec" aria-labelledby="h-how">
        <h2 id="h-how">Así se juega</h2>
        <ol className="how">
          <li><span className="n">1</span><b>Un adulto abre la puerta</b><p>Crea tu perfil y te da un código mágico.</p></li>
          <li><span className="n">2</span><b>Armá tu personaje</b><p>Elegí colores, anteojos, gorros y compañeros.</p></li>
          <li><span className="n">3</span><b>¡A explorar!</b><p>Buscá secretos, jugá y juntá estrellas y huevos.</p></li>
        </ol>
      </section>

      <EggToy />

      <section className="lsec" aria-labelledby="h-places">
        <h2 id="h-places">🗺 {catalog.places.length} lugares para descubrir</h2>
        <ul className="placestrip">
          {catalog.places.map((p) => <li key={p.id} style={{ ['--c' as string]: p.color }}><span className="medal sm"><Glyph name={ICON[p.id] ?? 'star'} size={30} /></span><b>{p.name}</b><p>{p.blurb}</p></li>)}
        </ul>
      </section>

      <section className="lsec" aria-labelledby="h-games">
        <h2 id="h-games">🎮 {games.length} minijuegos</h2>
        <ul className="gamepills">{games.map((g, i) => <li key={g.id} className={`gp${i % 5}`}>{g.name}</li>)}</ul>
        <p className="muted">Con niveles distintos según la edad: de 4 a 12 años.</p>
      </section>

      <section className="family">
        <h2>Pensado para familias</h2>
        <ul>
          <li><b>El adulto decide.</b> Los perfiles los crea y administra un adulto con su cuenta de desbloque.ar.</li>
          <li><b>Sin chat ni perfiles públicos.</b> Nadie puede escribirle a tu hijo o hija ni verlo.</li>
          <li><b>Sin publicidad ni compras.</b> Las recompensas son solo virtuales y no valen dinero.</li>
          <li><b>Datos mínimos.</b> Solo un apodo y una franja de edad. Sin fotos, sin ubicación, sin rastreadores.</li>
          <li><b>Tiempo y lugares a tu medida.</b> Poné límites diarios y elegí qué lugares puede visitar.</li>
        </ul>
        <div className="row start"><Link className="btn" to="/padres">Soy adulto: crear un perfil</Link><Link className="btn ghost" to="/privacidad">Ver cómo cuidamos los datos</Link></div>
      </section>
      <footer className="lfoot"><span>desbloque.kids es parte del universo <a href="https://desbloque.ar" rel="noopener">desbloque.ar</a>, que conecta comercios, profesionales y comunidades.</span></footer>
    </div>
  );
}
