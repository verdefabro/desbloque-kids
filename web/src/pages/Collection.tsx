import { useState } from 'react';
import { RARITY_LABEL, SLOTS, SLOT_LABEL, type KidState } from '../../../shared/types';
import { AvatarView } from '../art/avatarArt';
import { Glyph } from '../components/Glyph';
import { KidBar } from '../components/KidBar';
import { confetti } from '../lib/confetti';
import { beep } from '../lib/sfx';
import { useCatalog, useKid } from '../lib/kid';

interface Opened { itemId: string | null; rarity: string | null; duplicate: boolean; stardust: number }

export default function Collection() {
  const { catalog } = useCatalog();
  const { state, setState, call } = useKid();
  const [opening, setOpening] = useState<string | null>(null);
  const [res, setRes] = useState<Opened | null>(null);
  const [err, setErr] = useState('');
  const owned = new Set(state.owned);
  const eggs = Object.entries(state.eggInv).filter(([, n]) => n > 0);
  const open = async (eggId: string) => {
    setErr(''); setRes(null); setOpening(eggId);
    try {
      const [r] = await Promise.all([call<{ result: Opened; state: KidState }>('kidOpenEgg', { eggId }), new Promise((ok) => setTimeout(ok, 1500))]);
      setState(r.state); setRes(r.result); confetti({ count: r.result.rarity === 'legendary' || r.result.rarity === 'epic' ? 260 : 150 }); beep('egg');
    } catch (e: any) { setErr(e.message); } finally { setOpening(null); }
  };
  const item = res?.itemId ? catalog.accessories.find((a) => a.id === res.itemId) : null;
  return (
    <div className="page">
      <KidBar back="/mundo" />
      <main>
        <h1>Mi colección</h1>
        {err && <p className="error" role="alert">{err}</p>}
        {res && (
          <div className="reveal" role="status">
            {item ? <><AvatarView config={{ ...state.avatar, [item.slot]: item.id }} items={catalog.accessories} size={160} /><h2>{res.duplicate ? 'Ya lo tenías… ' : '¡Nuevo! '}{item.name}</h2><p className={`rar r-${item.rarity}`}>{RARITY_LABEL[item.rarity]} · {SLOT_LABEL[item.slot]}</p></> : <h2>¡Polvo de estrellas!</h2>}
            {res.stardust > 0 && <p>Como ya lo tenías, sumaste ✨ polvo de estrellas (total: {state.stardust}).</p>}
            <button className="btn" onClick={() => setRes(null)}>¡Genial!</button>
          </div>
        )}
        <section>
          <h2>Huevos para abrir</h2>
          {eggs.length === 0 ? <p className="muted">No tenés huevos ahora. Buscalos escondidos en los lugares del mundo o ganalos con juegos y misiones.</p> : (
            <div className="eggs">{eggs.map(([id, n]) => { const e = catalog.eggs.find((x) => x.id === id); return (
              <button key={id} className={`eggbtn ${opening === id ? 'shake' : ''}`} disabled={!!opening || !e} onClick={() => open(id)}><Glyph name="egg" size={64} /><b>{e?.name ?? 'Huevo'}</b><small>{n} · tocá para abrir</small></button>
            ); })}</div>
          )}
        </section>
        <section>
          <h2>Lo que descubriste: {state.owned.length} de {catalog.accessories.length}{state.stardust ? ` · ✨ ${state.stardust}` : ''}</h2>
          {SLOTS.map((s) => { const list = catalog.accessories.filter((a) => a.slot === s); if (!list.length) return null; const have = list.filter((a) => owned.has(a.id)).length; return (
            <div key={s} className="slotrow"><h3>{SLOT_LABEL[s]} <small>{have}/{list.length}</small></h3>
              <div className="itemgrid small">{list.map((a) => <div key={a.id} className={`item r-${a.rarity} ${owned.has(a.id) ? '' : 'locked'}`} title={owned.has(a.id) ? a.name : 'Secreto'}>{owned.has(a.id) ? <AvatarView config={{ ...state.avatar, [a.slot]: a.id }} items={catalog.accessories} size={52} /> : <span className="secret">?</span>}</div>)}</div>
            </div>
          ); })}
        </section>
      </main>
    </div>
  );
}
