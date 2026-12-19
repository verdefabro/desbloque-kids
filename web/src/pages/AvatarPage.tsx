import { useRef, useState } from 'react';
import { BODY_COLORS } from '../../../shared/catalog';
import { availableFaces, pickFace } from '../../../shared/faces';
import { RARITY_LABEL, SLOTS, SLOT_LABEL, type AvatarConfig, type KidState, type Slot } from '../../../shared/types';
import { AvatarView } from '../art/avatarArt';
import { KidBar } from '../components/KidBar';
import { Say } from '../components/Character';
import { useCatalog, useKid } from '../lib/kid';

export default function AvatarPage() {
  const { catalog } = useCatalog();
  const { state, setState, call } = useKid();
  const [cfg, setCfg] = useState<AvatarConfig>(state.avatar);
  const [slot, setSlot] = useState<Slot>('face');
  const [msg, setMsg] = useState('');
  const owned = new Set(state.owned);
  const items = catalog.accessories.filter((a) => a.slot === slot);
  const dirty = JSON.stringify(cfg) !== JSON.stringify(state.avatar);
  const pick = (id: string) => setCfg((c) => ({ ...c, [slot]: c[slot] === id && slot !== 'face' ? null : id }));

  // La cara se guarda sola al elegirla. Se manda sobre lo ya guardado (no sobre los cambios sin guardar de otras pestañas,
  // que siguen esperando el botón Guardar) y los toques seguidos van en fila: solo se guarda la última cara tocada.
  const savedRef = useRef<AvatarConfig>(state.avatar);
  const latestFace = useRef<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const chooseFace = (id: string) => {
    setCfg((c) => ({ ...c, face: id }));
    latestFace.current = id;
    queue.current = queue.current.then(async () => {
      if (latestFace.current !== id) return;
      try {
        const r = await call<{ state: KidState }>('kidSaveAvatar', { avatar: { ...savedRef.current, face: id } });
        savedRef.current = r.state.avatar; setState(r.state); setMsg('¡Cara guardada!');
      } catch (e: any) {
        setCfg((c) => ({ ...c, face: savedRef.current.face })); setMsg(e.message);
      }
    });
  };
  const rollFace = () => { const id = pickFace(availableFaces(catalog.accessories, owned), Math.random, cfg.face); if (id) chooseFace(id); };
  const save = async () => {
    try { const r = await call<{ state: KidState }>('kidSaveAvatar', { avatar: cfg }); savedRef.current = r.state.avatar; setState(r.state); setMsg('¡Listo! Tu personaje quedó guardado.'); }
    catch (e: any) { setMsg(e.message); }
  };
  return (
    <div className="page">
      <KidBar back="/mundo" />
      <main className="avatarpage">
        <h1>Mi personaje</h1>
        <div className="avatarlayout">
          <div className="preview"><AvatarView config={cfg} items={catalog.accessories} size={240} title={`Personaje de ${state.nickname}`} /><button className="btn" disabled={!dirty} onClick={save}>Guardar</button><p role="status" className="hint">{msg}</p></div>
          <div className="editor">
            <div className="tabs" role="tablist">{SLOTS.map((s) => <button key={s} role="tab" aria-selected={slot === s} className={`tab ${slot === s ? 'on' : ''}`} onClick={() => setSlot(s)}>{SLOT_LABEL[s]}</button>)}</div>
            <div className="colors" role="group" aria-label="Color del cuerpo">{BODY_COLORS.map((c) => <button key={c} className={`sw ${cfg.color === c ? 'on' : ''}`} style={{ background: c }} aria-label={`Color ${c}`} onClick={() => setCfg((x) => ({ ...x, color: c }))} />)}</div>
            <div className={`itemgrid ${slot === 'face' ? 'faces' : ''}`}>
              {slot === 'face' && <button className="item dice" onClick={rollFace} aria-label="Cara al azar" title="Cara al azar"><span aria-hidden>🎲</span></button>}
              {slot !== 'face' && <button className={`item ${!cfg[slot] ? 'on' : ''}`} onClick={() => setCfg((c) => ({ ...c, [slot]: null }))}><span className="none">Nada</span></button>}
              {slot === 'face' ? items.map((it) => {
                const has = owned.has(it.id), on = cfg.face === it.id;
                return has ? (
                  <button key={it.id} className={`item face r-${it.rarity} ${on ? 'on' : ''}`} aria-pressed={on} aria-label={it.name} onClick={() => chooseFace(it.id)}>
                    <AvatarView config={{ color: cfg.color, face: it.id }} items={catalog.accessories} size={80} view="face" />
                    {on && <span className="tick" aria-hidden>✓</span>}
                  </button>
                ) : (
                  <button key={it.id} className={`item face r-${it.rarity} locked`} disabled aria-label="Secreto: todavía no lo descubriste"><span className="secret">?</span></button>
                );
              }) : items.map((it) => {
                const has = owned.has(it.id);
                return (
                  <button key={it.id} className={`item r-${it.rarity} ${cfg[slot] === it.id ? 'on' : ''} ${has ? '' : 'locked'}`} disabled={!has} onClick={() => pick(it.id)} aria-label={has ? it.name : 'Secreto: todavía no lo descubriste'}>
                    {has ? <AvatarView config={{ ...cfg, [slot]: it.id }} items={catalog.accessories} size={64} /> : <span className="secret">?</span>}
                    <small>{has ? it.name : 'Secreto'}</small>
                  </button>
                );
              })}
            </div>
            <p className="hint">Los secretos se descubren en los huevos misteriosos. Rarezas: {Object.values(RARITY_LABEL).join(', ')}.</p>
          </div>
        </div>
        <Say id="bloqui" kind="tip" text="¡Podés cambiar tu personaje cuando quieras!" size={80} />
      </main>
    </div>
  );
}
