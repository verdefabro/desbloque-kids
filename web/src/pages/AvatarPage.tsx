import { useState } from 'react';
import { BODY_COLORS } from '../../../shared/catalog';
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
  const save = async () => {
    try { const r = await call<{ state: KidState }>('kidSaveAvatar', { avatar: cfg }); setState(r.state); setMsg('¡Listo! Tu personaje quedó guardado.'); }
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
            <div className="itemgrid">
              {slot !== 'face' && <button className={`item ${!cfg[slot] ? 'on' : ''}`} onClick={() => setCfg((c) => ({ ...c, [slot]: null }))}><span className="none">Nada</span></button>}
              {items.map((it) => {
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
