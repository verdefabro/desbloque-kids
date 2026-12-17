import { useMemo, useState } from 'react';
import { useCatalog } from '../lib/kid';

/** Personaje oficial con animación suave. Sus diseños no se modifican: solo se mueven (saltito, balanceo, inclinación). */
export function Character({ id, size = 120, anim = 'hop', className = '' }: { id: string; size?: number; anim?: 'hop' | 'wiggle' | 'float' | 'none'; className?: string }) {
  const { catalog } = useCatalog();
  const c = catalog.characters.find((x) => x.id === id);
  if (!c) return null;
  return <img className={`char ${anim} ${className}`} src={c.image} alt={c.name} width={size} height={size} draggable={false} />;
}

/** Personaje con globo de diálogo. Toca para que diga otra frase. */
export function Say({ id, kind = 'place', size = 96, text }: { id: string; kind?: string; size?: number; text?: string }) {
  const { catalog } = useCatalog();
  const c = catalog.characters.find((x) => x.id === id);
  const [n, setN] = useState(0);
  const line = useMemo(() => { const arr = c?.lines[kind] ?? c?.lines.place ?? ['¡Hola!']; return text ?? arr[n % arr.length]; }, [c, kind, n, text]);
  if (!c) return null;
  return (
    <button className="say" onClick={() => setN((v) => v + 1)} aria-label={`${c.name} dice: ${line}. Tocá para otra frase`}>
      <Character id={id} size={size} />
      <span className="bubble"><b>{c.name}</b> {line}</span>
    </button>
  );
}
