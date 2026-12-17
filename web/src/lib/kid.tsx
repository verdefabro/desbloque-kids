import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Accessory, Character, EggType, GameMeta, HiddenObject, Mission, Place, KidState } from '../../../shared/types';
import { api, ApiError } from './api';
import { clearChildToken, getChildToken } from './childSession';
import { setSound } from './sfx';

export interface PublicCatalog {
  accessories: Accessory[]; eggs: Pick<EggType, 'id' | 'name' | 'placeId'>[]; places: Place[]; games: GameMeta[]; characters: Character[]; hidden: HiddenObject[];
  missions: (Omit<Mission, 'steps'> & { steps: any[] })[];
}
interface Pub { catalog: PublicCatalog; flags: { worldOpen: boolean; eggs: boolean; missions: boolean; communityInfo: boolean; signups: boolean } }

const CatalogCtx = createContext<Pub | null>(null);
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [pub, setPub] = useState<Pub | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { api<Pub>('publicCatalog').then(setPub).catch((e) => setErr(e.message)); }, []);
  if (err) return <div className="center-note">{err}</div>;
  if (!pub) return <div className="center-note"><span className="spinner" aria-hidden /> Cargando…</div>;
  return <CatalogCtx.Provider value={pub}>{children}</CatalogCtx.Provider>;
}
export const useCatalog = () => { const c = useContext(CatalogCtx); if (!c) throw new Error('sin catálogo'); return c; };

interface KidCtx {
  state: KidState; setState: (s: KidState) => void; token: string; call: <T = any>(op: string, data?: object) => Promise<T>; exit: () => void;
  character: (id: string) => Character | undefined; blocked: boolean;
}
const KidContext = createContext<KidCtx | null>(null);
export const useKid = () => { const c = useContext(KidContext); if (!c) throw new Error('sin sesión infantil'); return c; };

/** Envuelve todo lo del niño: carga su estado, cuenta el tiempo de uso y maneja la sesión vencida o el límite diario. */
export function KidShell({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const { catalog } = useCatalog();
  const token = getChildToken();
  const [state, setState] = useState<KidState | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [err, setErr] = useState('');
  const stateRef = useRef<KidState | null>(null);
  stateRef.current = state;

  const exit = useCallback(() => { clearChildToken(); nav('/', { replace: true }); }, [nav]);

  useEffect(() => {
    if (!token) { nav('/jugar', { replace: true }); return; }
    api<{ state: KidState }>('kidState', {}, token).then((r) => { setState(r.state); setSound(r.state.settings.sound); if (r.state.limitSeconds > 0 && r.state.todaySeconds >= r.state.limitSeconds) setBlocked(true); })
      .catch((e: ApiError) => { if (e.status === 401) { clearChildToken(); nav('/jugar', { replace: true }); } else setErr(e.message); });
  }, [token, nav]);

  // Aviso de presencia cada 30 s mientras la pestaña está a la vista: el servidor suma el tiempo y aplica el límite.
  useEffect(() => {
    if (!token || !state) return;
    const id = setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const r = await api<{ state: { todaySeconds: number; limitSeconds: number } }>('kidPing', { seconds: 30 }, token);
        if (r.state.limitSeconds > 0 && r.state.todaySeconds >= r.state.limitSeconds) setBlocked(true);
        setState((s) => (s ? { ...s, todaySeconds: r.state.todaySeconds } : s));
      } catch (e) { if (e instanceof ApiError && e.status === 401) exit(); }
    }, 30_000);
    return () => clearInterval(id);
  }, [token, state === null, exit]); // eslint-disable-line react-hooks/exhaustive-deps

  const call = useCallback(async <T,>(op: string, data: object = {}) => {
    try { return await api<T>(op, data, token); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) exit();
      if (e instanceof ApiError && e.code === 'time-limit') setBlocked(true);
      throw e;
    }
  }, [token, exit]);

  const value = useMemo<KidCtx | null>(() => state && token ? ({
    state, setState, token, call, exit, blocked, character: (id) => catalog.characters.find((c) => c.id === id),
  }) : null, [state, token, call, exit, blocked, catalog]);

  if (err) return <div className="center-note">{err}</div>;
  if (!value) return <div className="center-note"><span className="spinner" aria-hidden /> Un segundito…</div>;
  if (blocked) return <TimeUp name={value.state.nickname} exit={exit} />;
  return <KidContext.Provider value={value}>{children}</KidContext.Provider>;
}

function TimeUp({ name, exit }: { name: string; exit: () => void }) {
  return (
    <div className="timeup">
      <img src="/brand/trio.svg" alt="Bloqui, Rumbi y Firu durmiendo" width={260} height={260} />
      <h1>¡Hasta mañana, {name}!</h1>
      <p>Se terminó el tiempo de juego de hoy. Bloqui, Rumbi y Firu te esperan con más aventuras.</p>
      <button className="btn" onClick={exit}>Salir</button>
    </div>
  );
}
