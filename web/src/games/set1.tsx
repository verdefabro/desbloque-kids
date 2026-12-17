import { useEffect, useMemo, useRef, useState } from 'react';
import { diffCount, hiddenLayout, isSolvedBoard, makeDifferences, memoryDeck, memoryPairs, objectsFor, slideMove, slidingSize, slidingStart, starsFor, OBJECT_NAMES } from '../../../shared/games';
import { pickQuestions } from '../../../shared/quiz';
import { Glyph } from '../components/Glyph';
import { Scene } from '../components/Scene';
import { beep } from '../lib/sfx';
import type { GameProps } from './types';

const GLYPH_OF: Record<string, string> = { Estrella: 'star', Llave: 'key', Hoja: 'leaf', Bellota: 'acorn', Hongo: 'mushroom', Pluma: 'feather', Caracola: 'shell', Engranaje: 'gear' };

// ---------- 1. Memoria ----------
export function Memoria({ level, seed, onDone }: GameProps) {
  const pairs = memoryPairs(level);
  const deck = useMemo(() => memoryDeck(pairs, seed), [pairs, seed]);
  const [open, setOpen] = useState<string[]>([]);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const lock = useRef(false);
  const flip = (id: string, pair: number) => {
    if (lock.current || open.includes(id) || done.has(pair)) return;
    const next = [...open, id];
    setOpen(next);
    if (next.length < 2) return;
    const [a, b] = next.map((x) => deck.find((d) => d.id === x)!);
    if (a.pair === b.pair) {
      beep('ok'); const nd = new Set(done).add(a.pair); setDone(nd); setOpen([]);
      if (nd.size === pairs) setTimeout(() => onDone(starsFor(mistakes, pairs, pairs * 2)), 500);
    } else {
      beep('no'); setMistakes((m) => m + 1); lock.current = true;
      setTimeout(() => { setOpen([]); lock.current = false; }, 800);
    }
  };
  return (
    <div className="game">
      <p className="hint">Encontrá las parejas. Errores: {mistakes}</p>
      <div className="memgrid" style={{ ['--cols' as string]: pairs > 4 ? 4 : 4 }}>
        {deck.map((c) => {
          const shown = open.includes(c.id) || done.has(c.pair);
          return <button key={c.id} className={`memcard ${shown ? 'up' : ''} ${done.has(c.pair) ? 'ok' : ''}`} onClick={() => flip(c.id, c.pair)} aria-label={shown ? c.symbol : 'Carta boca abajo'}>{shown ? <span>{c.symbol}</span> : <span className="back">?</span>}</button>;
        })}
      </div>
    </div>
  );
}

// ---------- 2. Rompecabezas deslizante ----------
export function Rompecabezas({ level, seed, onDone }: GameProps) {
  const size = slidingSize(level);
  const [board, setBoard] = useState(() => slidingStart(size, seed));
  const [moves, setMoves] = useState(0);
  const [peek, setPeek] = useState(false);
  const move = (i: number) => {
    const nb = slideMove(board, i, size); if (!nb) { beep('no'); return; }
    beep('ok'); setBoard(nb); setMoves((m) => m + 1);
    if (isSolvedBoard(nb)) { const good = size === 3 ? 50 : 90, ok = size === 3 ? 100 : 180; setTimeout(() => onDone(moves + 1 <= good ? 3 : moves + 1 <= ok ? 2 : 1), 500); }
  };
  return (
    <div className="game">
      <p className="hint">Deslizá las piezas hasta armar a Firu. Movimientos: {moves}</p>
      <div className="slide" style={{ ['--n' as string]: size }}>
        {board.map((v, i) => v === 0 ? <span key={i} className="tile empty" /> : (
          <button key={i} className="tile" onClick={() => move(i)} aria-label={`Pieza ${v}`}
            style={{ backgroundImage: 'url(/brand/firu.svg)', backgroundSize: `${size * 100}% ${size * 100}%`, backgroundPosition: `${(((v - 1) % size) / (size - 1)) * 100}% ${(Math.floor((v - 1) / size) / (size - 1)) * 100}%` }}>
            <small>{v}</small>
          </button>
        ))}
      </div>
      <button className="btn small ghost" onMouseDown={() => setPeek(true)} onMouseUp={() => setPeek(false)} onTouchStart={() => setPeek(true)} onTouchEnd={() => setPeek(false)} onClick={() => setPeek((p) => !p)}>{peek ? 'Ocultar modelo' : 'Ver modelo'}</button>
      {peek && <img className="peek" src="/brand/firu.svg" alt="Modelo: Firu" width={120} height={120} />}
    </div>
  );
}

// ---------- 3. Objetos escondidos ----------
export function Objetos({ level, seed, onDone }: GameProps) {
  const items = useMemo(() => hiddenLayout(seed, objectsFor(level)), [level, seed]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const tap = (id: number) => {
    if (found.has(id)) return;
    beep('ok'); const nf = new Set(found).add(id); setFound(nf);
    if (nf.size === items.length) setTimeout(() => onDone(starsFor(mistakes, 3, 8)), 500);
  };
  return (
    <div className="game">
      <ul className="findlist" aria-label="Qué buscar">{items.map((it) => <li key={it.id} className={found.has(it.id) ? 'got' : ''}><Glyph name={GLYPH_OF[it.name] ?? 'star'} size={26} /> {it.name}</li>)}</ul>
      <div onClick={(e) => { if ((e.target as HTMLElement).closest('.hid')) return; beep('no'); setMistakes((m) => m + 1); }}>
        <Scene placeId="bosque">
          {items.map((it) => <button key={it.id} className={`hid ${found.has(it.id) ? 'found' : ''}`} style={{ left: `${it.x}%`, top: `${it.y}%` }} onClick={() => tap(it.id)} aria-label={`${it.name} escondid${/a$/.test(it.name) ? 'a' : 'o'}`}><Glyph name={GLYPH_OF[it.name] ?? 'star'} size={34} /></button>)}
        </Scene>
      </div>
      <p className="hint">Encontrados: {found.size} de {items.length}</p>
    </div>
  );
}
export const OBJECT_COUNT = OBJECT_NAMES.length;

// ---------- 4. Diferencias ----------
function Panel({ shapes, found, onTap }: { shapes: ReturnType<typeof makeDifferences>['a']; found: Set<number>; onTap: (id: number | null) => void }) {
  return (
    <svg viewBox="0 0 100 90" className="diffpanel" onClick={() => onTap(null)} role="group" aria-label="Isla">
      <rect width="100" height="90" rx="6" fill="#CDEFFF" /><path d="M0 70 Q50 56 100 70 V90 H0Z" fill="#F2DDA0" />
      {shapes.map((s) => {
        const common = { fill: s.color, stroke: '#17152B', strokeWidth: 0.8, onClick: (e: React.MouseEvent) => { e.stopPropagation(); onTap(s.id); }, style: { cursor: 'pointer' } };
        const r = s.size / 2;
        return (
          <g key={s.id}>
            {s.kind === 'circle' && <circle cx={s.x} cy={s.y} r={r} {...common} />}
            {s.kind === 'square' && <rect x={s.x - r} y={s.y - r} width={s.size} height={s.size} rx="1.5" {...common} />}
            {s.kind === 'triangle' && <path d={`M${s.x} ${s.y - r} L${s.x + r} ${s.y + r} L${s.x - r} ${s.y + r}Z`} {...common} />}
            {found.has(s.id) && <circle cx={s.x} cy={s.y} r={r + 3} fill="none" stroke="#E53935" strokeWidth="1.6" pointerEvents="none" />}
          </g>
        );
      })}
    </svg>
  );
}
export function Diferencias({ level, seed, onDone }: GameProps) {
  const n = diffCount(level);
  const data = useMemo(() => makeDifferences(seed, n), [seed, n]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const tap = (id: number | null) => {
    if (id !== null && data.diffs.includes(id)) {
      if (found.has(id)) return;
      beep('ok'); const nf = new Set(found).add(id); setFound(nf);
      if (nf.size === n) setTimeout(() => onDone(starsFor(mistakes, 2, 5)), 500);
    } else { beep('no'); setMistakes((m) => m + 1); }
  };
  return (
    <div className="game">
      <p className="hint">Tocá lo que cambió. Encontradas: {found.size} de {n}</p>
      <div className="diffwrap"><Panel shapes={data.a} found={found} onTap={tap} /><Panel shapes={data.b} found={found} onTap={tap} /></div>
    </div>
  );
}

// ---------- 5. Preguntas ----------
export function Preguntas({ age, seed, onDone }: GameProps) {
  const qs = useMemo(() => pickQuestions(age, 5, seed), [age, seed]);
  const [i, setI] = useState(0);
  const [ok, setOk] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const q = qs[i];
  useEffect(() => { setPick(null); }, [i]);
  const choose = (k: number) => {
    if (pick !== null) return;
    setPick(k); const right = k === q.answer; if (right) { setOk((o) => o + 1); beep('ok'); } else beep('no');
    setTimeout(() => { if (i + 1 >= qs.length) onDone((ok + (right ? 1 : 0)) >= 5 ? 3 : (ok + (right ? 1 : 0)) >= 3 ? 2 : 1); else setI(i + 1); }, 1100);
  };
  return (
    <div className="game">
      <p className="hint">Pregunta {i + 1} de {qs.length}</p>
      <h2 className="question">{q.q}</h2>
      <div className="options">
        {q.options.map((o, k) => <button key={o} className={`opt ${pick !== null ? (k === q.answer ? 'right' : k === pick ? 'wrong' : '') : ''}`} onClick={() => choose(k)}>{o}</button>)}
      </div>
    </div>
  );
}
