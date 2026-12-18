import { Link, useLocation } from 'react-router-dom';
import { AvatarView } from '../art/avatarArt';
import { useCatalog, useKid } from '../lib/kid';

export function KidBar({ back }: { back?: string }) {
  const { state, exit } = useKid();
  const { catalog } = useCatalog();
  const loc = useLocation();
  const eggs = Object.values(state.eggInv).reduce((s, n) => s + n, 0);
  const left = state.limitSeconds > 0 ? Math.max(0, Math.ceil((state.limitSeconds - state.todaySeconds) / 60)) : null;
  return (
    <header className="kidbar">
      {back && loc.pathname !== '/mundo' ? <Link className="pill" to={back} aria-label="Volver">⬅ <span className="lbl">Volver</span></Link> : <Link className="pill" to="/mundo">🗺 <span className="lbl">Mundo</span></Link>}
      <Link to="/avatar" className="me" aria-label="Mi personaje"><AvatarView config={state.avatar} items={catalog.accessories} size={38} /><span>{state.nickname}</span></Link>
      <span className="pill stat" title="Estrellas">⭐ {state.stars}</span>
      <Link className="pill stat" to="/coleccion" title="Huevos para abrir">🥚 {eggs}</Link>
      {left !== null && <span className="pill soft" title="Tiempo de hoy">⏳ {left} min</span>}
      <button className="pill ghost" onClick={exit} aria-label="Salir">Salir</button>
    </header>
  );
}
