import { Link } from 'react-router-dom';
import { CONSENT_TEXT } from '../lib/consent';

export default function Privacy() {
  return (
    <div className="doc">
      <Link to="/" className="pill">⬅ Inicio</Link>
      <h1>Cómo cuidamos a los chicos en desbloque.kids</h1>
      <p className="lead">Este es el resumen para adultos responsables. Antes del lanzamiento público el texto legal definitivo debe ser revisado por un profesional (ver <code>docs/LEGAL-Y-CONSENTIMIENTO.md</code>).</p>
      <h2>Qué datos guardamos de cada chico</h2>
      <ul><li>Un <b>apodo</b> (no hace falta el nombre real).</li><li>Una <b>franja de edad</b> (por ejemplo, 7 a 9 años). No guardamos la fecha de nacimiento.</li><li>Su <b>progreso de juego</b>: personaje, accesorios, estrellas, misiones y tiempo de uso diario.</li></ul>
      <h2>Qué NO hacemos</h2>
      <ul><li>No hay chat, mensajes privados ni perfiles públicos.</li><li>No pedimos fotos, ubicación, teléfono ni correo de los chicos.</li><li>No mostramos publicidad ni usamos rastreadores publicitarios. No compartimos datos infantiles con comercios, profesionales ni terceros.</li><li>No hay compras: las recompensas son virtuales y no se convierten en dinero ni beneficios comerciales.</li></ul>
      <h2>Cómo funciona la cuenta familiar</h2>
      <p>El adulto entra con su cuenta de desbloque.ar, acepta el consentimiento parental y crea los perfiles. Los chicos <b>no tienen cuenta ni contraseña</b>: el adulto les abre la sesión (en el mismo dispositivo o con un código de un solo uso que vence a los 10 minutos) y puede cerrarla cuando quiera.</p>
      <p>Los comercios y profesionales de desbloque.ar <b>no pueden ver ni contactar</b> a los chicos, y el equipo de desbloque.ar no recibe acceso automático a sus datos.</p>
      <h2>Lo que podés hacer como adulto</h2>
      <ul><li>Ver el progreso y la actividad reciente, y aprobar las actividades del mundo real.</li><li>Fijar un tiempo diario y elegir los lugares permitidos.</li><li>Cerrar sesiones abiertas, <b>descargar</b> los datos de un perfil y <b>eliminarlo</b> cuando quieras.</li><li>Eliminar todo tu espacio familiar.</li></ul>
      <h2>Cuánto tiempo guardamos los datos</h2>
      <p>Hasta que los elimines. Los perfiles sin actividad durante 18 meses se borran automáticamente; el registro de acciones del adulto se conserva 12 meses.</p>
      <h2>Texto de consentimiento parental</h2>
      <pre className="consent">{CONSENT_TEXT}</pre>
    </div>
  );
}
