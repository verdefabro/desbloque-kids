import { Link } from 'react-router-dom';
import { CONSENT_TEXT, CONSENT_VERSION } from '../lib/consent';

const TOC: [string, string][] = [['resumen', 'Resumen'], ['datos', 'Qué guardamos'], ['no', 'Qué no hacemos'], ['cuenta', 'Cómo funciona'], ['control', 'Tu control'], ['tiempo', 'Cuánto guardamos'], ['chicos', 'Para los chicos'], ['consentimiento', 'Consentimiento']];

export default function Privacy() {
  return (
    <div className="doc privacy">
      <Link to="/" className="pill">⬅ Inicio</Link>
      <h1>Cómo cuidamos a los chicos en desbloque.kids</h1>
      <p className="lead">Resumen para madres, padres y adultos responsables. Escrito sin letra chica.</p>
      <nav className="toc" aria-label="Secciones">{TOC.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>

      <section id="resumen" className="tldr" aria-labelledby="h-resumen">
        <h2 id="h-resumen">En 30 segundos</h2>
        <ul>
          <li>🔒 <span>Guardamos <b>muy poco</b>: un apodo, una franja de edad y el progreso de juego.</span></li>
          <li>🚫 <span><b>Sin chat, sin publicidad, sin compras</b> y sin que nadie contacte a los chicos.</span></li>
          <li>👨‍👩‍👧 <span>Los chicos <b>no tienen cuenta ni contraseña</b>: entran cuando vos les abrís la sesión.</span></li>
          <li>🗑️ <span>Podés <b>ver, descargar y borrar</b> todo cuando quieras.</span></li>
        </ul>
      </section>

      <h2 id="datos">Qué guardamos de cada chico</h2>
      <div className="facts">
        <div><b>🏷️ Apodo</b><p>No hace falta el nombre real. Te recomendamos no usarlo.</p></div>
        <div><b>🎂 Franja de edad</b><p>Por ejemplo, 7 a 9 años. No guardamos la fecha de nacimiento.</p></div>
        <div><b>🎮 Progreso de juego</b><p>Personaje, accesorios, estrellas, misiones y tiempo de uso diario.</p></div>
      </div>
      <p className="muted">De tu cuenta de adulto guardamos solo un identificador interno y cuándo aceptaste el consentimiento (no guardamos tu correo en desbloque.kids).</p>

      <h2 id="no">Qué NO hacemos</h2>
      <ul className="nots">
        <li><span>✕</span> No hay chat, mensajes privados ni perfiles públicos.</li>
        <li><span>✕</span> No pedimos fotos, ubicación, teléfono ni correo de los chicos.</li>
        <li><span>✕</span> No mostramos publicidad ni usamos rastreadores publicitarios.</li>
        <li><span>✕</span> No compartimos datos de los chicos con comercios, profesionales ni terceros.</li>
        <li><span>✕</span> No hay compras: las recompensas son virtuales y no se convierten en dinero ni beneficios.</li>
      </ul>

      <h2 id="cuenta">Cómo funciona la cuenta familiar</h2>
      <ol className="steps">
        <li><b>Vos entrás</b> con tu cuenta de desbloque.ar y aceptás el consentimiento parental.</li>
        <li><b>Creás los perfiles</b> de los chicos (apodo y edad).</li>
        <li><b>Les abrís la sesión</b> en el mismo dispositivo, o con un código de un solo uso que vence a los 10 minutos.</li>
        <li><b>Acompañás</b>: las misiones del mundo real solo dan premio cuando vos las aprobás.</li>
      </ol>
      <p>Los comercios y profesionales de desbloque.ar <b>no pueden ver ni contactar</b> a los chicos, y el equipo de desbloque.ar no recibe acceso automático a sus datos.</p>

      <h2 id="control">Lo que podés hacer como adulto</h2>
      <ul className="checks">
        <li>Ver el progreso y la actividad reciente.</li>
        <li>Fijar un tiempo diario y elegir los lugares permitidos.</li>
        <li>Aprobar (o dejar para más adelante) las actividades del mundo real.</li>
        <li>Cerrar las sesiones abiertas si un dispositivo se perdió o se prestó.</li>
        <li><b>Descargar</b> los datos de un perfil.</li>
        <li><b>Eliminar</b> un perfil, o todo tu espacio familiar.</li>
      </ul>
      <p><Link className="btn small" to="/padres">Ir al panel de adultos</Link></p>

      <h2 id="tiempo">Cuánto tiempo guardamos los datos</h2>
      <p>Hasta que los elimines. Aun así, los perfiles sin actividad durante <b>18 meses</b> se borran automáticamente, y el registro de tus acciones como adulto se conserva <b>12 meses</b>.</p>

      <h2 id="chicos">Para los chicos <span aria-hidden>🐾</span></h2>
      <div className="kidnote">
        <p>En desbloque.kids vas a jugar con Bloqui, Rumbi y Firu. Nadie te va a escribir ni te va a pedir tu nombre. Tu apodo es solo para vos y para tu familia.</p>
        <p>Cuando una misión te pida salir al mundo real, hacela <b>siempre con un adulto</b>.</p>
      </div>

      <h2 id="consentimiento">Texto del consentimiento parental</h2>
      <details className="legal">
        <summary>Leer el texto completo (versión {CONSENT_VERSION})</summary>
        <pre className="consent" tabIndex={0}>{CONSENT_TEXT}</pre>
      </details>
      <p className="muted small">Antes del lanzamiento público, el texto legal definitivo debe ser revisado por un profesional.</p>
    </div>
  );
}
