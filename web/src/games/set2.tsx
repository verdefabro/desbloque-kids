import { useEffect, useMemo, useRef, useState } from 'react';
import { animalRound, assocRound, BIN_LABEL, bins, makeSequence, starsFor, wasteFor, type Bin } from '../../../shared/games';
import { beep } from '../lib/sfx';
import type { GameProps } from './types';

// ---------- 6. Asociación ----------
export function Asociacion({ level, seed, onDone }: GameProps) {
  const round = useMemo(() => assocRound(level, seed), [level, seed]);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const pickRight = (text: string) => {
    if (sel === null) return;
    if (round.pairs[sel].right === text) {
      beep('ok'); const nd = new Set(done).add(sel); setDone(nd); setSel(null);
      if (nd.size === round.pairs.length) setTimeout(() => onDone(starsFor(mistakes, 1, 4)), 500);
    } else { beep('no'); setMistakes((m) => m + 1); }
  };
  const doneRights = new Set([...done].map((i) => round.pairs[i].right));
  return (
    <div className="game">
      <p className="hint">Tocá a una persona y después lo que hace.</p>
      <div className="assoc">
        <div>{round.pairs.map((p, i) => <button key={p.left} disabled={done.has(i)} className={`opt big ${sel === i ? 'sel' : ''} ${done.has(i) ? 'right' : ''}`} onClick={() => setSel(i)}><span className="em">{p.emoji}</span> {p.left}</button>)}</div>
        <div>{round.rights.map((r) => <button key={r} disabled={doneRights.has(r)} className={`opt big ${doneRights.has(r) ? 'right' : ''}`} onClick={() => pickRight(r)}>{r}</button>)}</div>
      </div>
    </div>
  );
}

// ---------- 7. Animales ----------
export function Animales({ age, level, seed, onDone }: GameProps) {
  const rounds = useMemo(() => animalRound(age, level, seed), [age, level, seed]);
  const [i, setI] = useState(0); const [mistakes, setMistakes] = useState(0); const [pick, setPick] = useState<string | null>(null);
  const r = rounds[i];
  const choose = (name: string) => {
    if (pick) return;
    setPick(name); const right = name === r.animal.name; if (!right) setMistakes((m) => m + 1); beep(right ? 'ok' : 'no');
  };
  const next = () => { if (i + 1 >= rounds.length) onDone(starsFor(mistakes, 1, 3)); else { setI(i + 1); setPick(null); } };
  return (
    <div className="game">
      <p className="hint">Animal {i + 1} de {rounds.length}</p>
      <div className="bigemoji" role="img" aria-label="Un animal">{r.animal.emoji}</div>
      <div className="options">{r.options.map((o) => <button key={o} className={`opt ${pick ? (o === r.animal.name ? 'right' : o === pick ? 'wrong' : '') : ''}`} onClick={() => choose(o)}>{o}</button>)}</div>
      {pick && <><p className="fact">{pick === r.animal.name ? '¡Sí! ' : `Era ${r.animal.name}. `}{r.animal.fact}</p><button className="btn" onClick={next}>Seguir</button></>}
    </div>
  );
}

// ---------- 8. Naturaleza ----------
const BIN_STYLE: Record<Bin, { bg: string; emoji: string }> = { reciclable: { bg: '#4C9BE8', emoji: '♻️' }, organico: { bg: '#6BCB77', emoji: '🌱' }, otro: { bg: '#9AA5B1', emoji: '🗑️' } };
export function Naturaleza({ level, seed, onDone }: GameProps) {
  const items = useMemo(() => wasteFor(level, seed), [level, seed]);
  const [i, setI] = useState(0); const [mistakes, setMistakes] = useState(0); const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const it = items[i];
  const put = (b: Bin) => {
    if (flash) return;
    const right = b === it.bin; setFlash(right ? 'ok' : 'no'); beep(right ? 'ok' : 'no'); if (!right) setMistakes((m) => m + 1);
    setTimeout(() => { setFlash(null); if (right) { if (i + 1 >= items.length) onDone(starsFor(mistakes + 0, 1, 3)); else setI(i + 1); } }, 700);
  };
  return (
    <div className="game">
      <p className="hint">Separá los residuos. {i + 1} de {items.length}</p>
      <div className={`waste ${flash ?? ''}`}><span className="bigemoji">{it.emoji}</span><b>{it.name}</b></div>
      <div className="bins">{bins(level).map((b) => <button key={b} className="bin" style={{ background: BIN_STYLE[b].bg }} onClick={() => put(b)}><span>{BIN_STYLE[b].emoji}</span>{BIN_LABEL[b]}</button>)}</div>
      {flash === 'no' && <p className="fact">Ahí no va. ¡Probá en otro!</p>}
    </div>
  );
}

// ---------- 9. Lógica ----------
export function Logica({ level, seed, onDone }: GameProps) {
  const qs = useMemo(() => Array.from({ length: 5 }, (_, k) => makeSequence(level, seed + k * 101)), [level, seed]);
  const [i, setI] = useState(0); const [mistakes, setMistakes] = useState(0); const [pick, setPick] = useState<string | null>(null);
  const q = qs[i];
  const choose = (o: string) => {
    if (pick) return;
    setPick(o); const right = o === q.answer; beep(right ? 'ok' : 'no'); if (!right) setMistakes((m) => m + 1);
    setTimeout(() => { if (right) { if (i + 1 >= qs.length) onDone(starsFor(mistakes, 0, 2)); else { setI(i + 1); setPick(null); } } else setPick(null); }, 800);
  };
  return (
    <div className="game">
      <p className="hint">Secuencia {i + 1} de {qs.length}. ¿Qué sigue?</p>
      <div className="seq">{q.shown.map((s, k) => <span key={k} className="seqitem">{s}</span>)}<span className="seqitem q">?</span></div>
      <div className="options row">{q.options.map((o) => <button key={o} className={`opt big ${pick === o ? (o === q.answer ? 'right' : 'wrong') : ''}`} onClick={() => choose(o)}>{o}</button>)}</div>
    </div>
  );
}

// ---------- 10. Creatividad ----------
const PALETTE = ['#17152B', '#7057F5', '#F2673F', '#2EABA1', '#F2C94C', '#E86FA8', '#4C9BE8', '#6BCB77', '#8C6A3F', '#ffffff'];
const STAMPS = ['⭐', '❤️', '🌼', '🐾', '🦋', '🌈'];
export function Creatividad({ onDone }: GameProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(PALETTE[1]); const [size, setSize] = useState(8); const [stamp, setStamp] = useState<string | null>(null);
  const drawing = useRef(false); const strokes = useRef(0);
  useEffect(() => { const c = ref.current!; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }, []);
  const pos = (e: React.PointerEvent) => { const c = ref.current!, r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }; };
  const down = (e: React.PointerEvent) => {
    const g = ref.current!.getContext('2d')!; const p = pos(e); strokes.current++;
    if (stamp) { g.font = '44px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(stamp, p.x, p.y); beep('ok'); return; }
    drawing.current = true; ref.current!.setPointerCapture(e.pointerId);
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + 0.1, p.y + 0.1); g.strokeStyle = color; g.lineWidth = size; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  };
  const move = (e: React.PointerEvent) => { if (!drawing.current) return; const g = ref.current!.getContext('2d')!, p = pos(e); g.lineTo(p.x, p.y); g.stroke(); };
  const clear = () => { const c = ref.current!, g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); };
  return (
    <div className="game">
      <p className="hint">Dibujá lo que quieras. No se guarda ni se comparte: es solo tuyo.</p>
      <canvas ref={ref} width={560} height={360} className="paint" onPointerDown={down} onPointerMove={move} onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }} aria-label="Lienzo de dibujo" />
      <div className="palette" role="group" aria-label="Colores">{PALETTE.map((c) => <button key={c} className={`sw ${color === c && !stamp ? 'on' : ''}`} style={{ background: c }} aria-label={`Color ${c}`} onClick={() => { setColor(c); setStamp(null); }} />)}</div>
      <div className="palette" role="group" aria-label="Sellos y pincel">
        {STAMPS.map((s) => <button key={s} className={`sw stamp ${stamp === s ? 'on' : ''}`} onClick={() => setStamp(stamp === s ? null : s)} aria-label={`Sello ${s}`}>{s}</button>)}
        {[4, 8, 16].map((s) => <button key={s} className={`sw size ${size === s ? 'on' : ''}`} onClick={() => { setSize(s); setStamp(null); }} aria-label={`Pincel ${s}`}><i style={{ width: s + 4, height: s + 4 }} /></button>)}
      </div>
      <div className="row"><button className="btn ghost small" onClick={clear}>Borrar todo</button><button className="btn small" onClick={() => onDone(strokes.current >= 5 ? 2 : 1)}>¡Terminé!</button></div>
    </div>
  );
}
