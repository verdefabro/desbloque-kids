import { Link } from 'react-router-dom';
import { useCatalog } from '../lib/kid';
import { getChildToken } from '../lib/childSession';

export default function Landing() {
  const { flags } = useCatalog();
  const hasKid = !!getChildToken();
  return (
    <div className="landing">
      <header className="lhead"><span className="logo">desbloque<b>.kids</b></span><nav><Link to="/privacidad">Para familias</Link><Link to="/padres" className="pill">Soy adulto</Link></nav></header>
      <section className="hero">
        <div className="herotext">
          <p className="eyebrow">Un universo de Bloqui, Rumbi y Firu</p>
          <h1>Explorá, aprendé y <em>desbloqueá</em> aventuras</h1>
          <p className="lead">Un mundo ilustrado para jugar, descubrir secretos, crear tu propio personaje y aprender a cuidar a los animales y a tu comunidad. Sin chat, sin publicidad y siempre con un adulto al mando.</p>
          <div className="cta">
            {flags.worldOpen && <Link className="btn big" to={hasKid ? '/mundo' : '/jugar'}>{hasKid ? 'Seguir jugando' : 'Tengo un código'}</Link>}
            <Link className="btn ghost big" to="/padres">Soy adulto: crear un perfil</Link>
          </div>
        </div>
        <div className="herotrio"><img src="/brand/trio.svg" alt="Bloqui, Rumbi y Firu" width={460} height={460} /></div>
      </section>
      {!flags.worldOpen && <p className="notice">El mundo está descansando por un rato. ¡Volvemos pronto!</p>}
      <section className="grid3">
        <article><h2>🗺 Un mundo para explorar</h2><p>Ocho lugares con objetos escondidos, desafíos y personajes que te acompañan: la Plaza, el Bosque de Firu, el Taller de Rumbi, el Laboratorio de Bloqui y más.</p></article>
        <article><h2>🎮 Diez minijuegos</h2><p>Memoria, rompecabezas, diferencias, lógica, preguntas, animales, naturaleza y un taller de dibujo. Con distintos niveles según la edad.</p></article>
        <article><h2>🥚 Huevos misteriosos</h2><p>Encontrá huevos, abrilos y descubrí accesorios para tu personaje. ¡Con confeti!</p></article>
      </section>
      <section className="family">
        <h2>Pensado para familias</h2>
        <ul>
          <li><b>El adulto decide.</b> Los perfiles infantiles los crea y administra un adulto con su cuenta de desbloque.ar.</li>
          <li><b>Sin chat ni perfiles públicos.</b> Nadie puede escribirle a tu hijo o hija ni verlo.</li>
          <li><b>Sin publicidad ni compras.</b> Las recompensas son solo virtuales y no valen dinero.</li>
          <li><b>Datos mínimos.</b> Solo un apodo y una franja de edad. Sin fotos, sin ubicación, sin rastreadores.</li>
          <li><b>Tiempo y lugares a tu medida.</b> Poné límites diarios y elegí qué lugares puede visitar.</li>
        </ul>
        <Link className="btn" to="/privacidad">Ver cómo cuidamos los datos</Link>
      </section>
      <footer className="lfoot"><span>desbloque.kids es parte del universo <a href="https://desbloque.ar" rel="noopener">desbloque.ar</a>, que conecta comercios, profesionales y comunidades.</span></footer>
    </div>
  );
}
