import type { ReactNode } from 'react';
import { INK } from '../art/avatarArt';

const o = { stroke: INK, strokeWidth: 0.7, strokeLinejoin: 'round' } as const;
const tree = (x: number, y: number, s = 1, c = '#2E8B57') => <g key={`${x}-${y}`}><rect x={x - 1.4 * s} y={y} width={2.8 * s} height={9 * s} fill="#8C6A3F" {...o} /><circle cx={x} cy={y - 2 * s} r={8 * s} fill={c} {...o} /><circle cx={x - 5 * s} cy={y + 1 * s} r={5.5 * s} fill={c} {...o} /><circle cx={x + 5 * s} cy={y + 1 * s} r={5.5 * s} fill={c} {...o} /></g>;
const cloud = (x: number, y: number) => <g key={`c${x}`} fill="#fff"><ellipse cx={x} cy={y} rx="9" ry="3.6" /><ellipse cx={x + 6} cy={y - 2} rx="6" ry="3.4" /></g>;
const house = (x: number, y: number, w: number, h: number, c: string, r = '#F2673F') => <g key={`h${x}`}><rect x={x} y={y} width={w} height={h} fill={c} {...o} /><path d={`M${x - 1.5} ${y} L${x + w / 2} ${y - h * 0.45} L${x + w + 1.5} ${y}Z`} fill={r} {...o} /><rect x={x + w * 0.4} y={y + h * 0.4} width={w * 0.2} height={h * 0.6} fill="#8C6A3F" {...o} /></g>;

/** Escenas ilustradas de cada lugar (100 x 62). Los objetos escondidos se superponen por encima. */
const SCENES: Record<string, ReactNode> = {
  plaza: <g><rect width="100" height="62" fill="#BFE6FF" />{cloud(20, 10)}{cloud(72, 14)}<rect y="38" width="100" height="24" fill="#8AD38A" /><path d="M0 44 Q50 36 100 44 V62 H0Z" fill="#6BCB77" /><ellipse cx="50" cy="46" rx="14" ry="4" fill="#9ADFFF" {...o} /><rect x="48.5" y="34" width="3" height="12" fill="#fff" {...o} /><path d="M50 34 Q42 30 40 38 M50 34 Q58 30 60 38" fill="none" stroke="#6CC3F2" strokeWidth="1" />{tree(12, 30, 0.9)}{tree(88, 28, 1)}<rect x="22" y="48" width="18" height="3" rx="1" fill="#C9A15B" {...o} /><rect x="62" y="48" width="18" height="3" rx="1" fill="#C9A15B" {...o} /></g>,
  bosque: <g><rect width="100" height="62" fill="#D5F0D8" /><rect y="40" width="100" height="22" fill="#4DB561" />{tree(10, 22, 1.4, '#2E8B57')}{tree(34, 26, 1.1, '#3FA566')}{tree(62, 20, 1.5, '#2E8B57')}{tree(88, 26, 1.2, '#3FA566')}<ellipse cx="48" cy="52" rx="10" ry="3" fill="#8C6A3F" opacity=".25" /><path d="M0 56 Q50 46 100 56" fill="none" stroke="#C9A15B" strokeWidth="3" /></g>,
  taller: <g><rect width="100" height="62" fill="#FFE6D9" /><rect y="44" width="100" height="18" fill="#C9A15B" /><rect x="6" y="12" width="40" height="3" fill="#8C6A3F" {...o} /><rect x="6" y="28" width="40" height="3" fill="#8C6A3F" {...o} /><rect x="56" y="10" width="38" height="26" fill="#fff" {...o} /><path d="M60 16 H90 M60 22 H84 M60 28 H88" stroke="#F2673F" strokeWidth="1.5" /><circle cx="22" cy="46" r="9" fill="#9AA5B1" {...o} /><circle cx="22" cy="46" r="3" fill="#fff" {...o} /><circle cx="68" cy="50" r="6" fill="#F2673F" {...o} /><rect x="76" y="44" width="16" height="12" fill="#4C9BE8" {...o} /></g>,
  laboratorio: <g><rect width="100" height="62" fill="#E7E0FF" /><rect y="42" width="100" height="20" fill="#B9A9F5" /><rect x="8" y="36" width="84" height="6" fill="#fff" {...o} /><path d="M20 36 V24 L14 14 H30 L24 24 V36Z" fill="#BFE6FF" {...o} /><path d="M44 36 V28 H56 V36Z" fill="#6BCB77" {...o} /><circle cx="72" cy="28" r="8" fill="#F8D4E8" {...o} /><rect x="70" y="18" width="4" height="4" fill="#fff" {...o} /><rect x="8" y="6" width="26" height="14" fill="#fff" {...o} /><path d="M11 16 L16 10 L21 14 L28 8" fill="none" stroke="#7057F5" strokeWidth="1.2" /></g>,
  ciudad: <g><rect width="100" height="62" fill="#CDE8FF" />{cloud(70, 8)}<rect y="48" width="100" height="14" fill="#9AA5B1" /><path d="M0 55 H100" stroke="#fff" strokeWidth="1" strokeDasharray="5 4" />{house(4, 26, 18, 22, '#F7D9A5')}{house(26, 18, 20, 30, '#FFC9B8', '#7057F5')}{house(50, 24, 16, 24, '#C9E7FF', '#F2673F')}{house(70, 14, 24, 34, '#FFE9A8', '#2EABA1')}</g>,
  animales: <g><rect width="100" height="62" fill="#D8F1FF" /><rect y="38" width="100" height="24" fill="#8AD38A" />{house(60, 22, 32, 24, '#E53935', '#8C6A3F')}<path d="M4 42 H52 M4 48 H52" stroke="#C9A15B" strokeWidth="2" />{[8, 20, 32, 44].map((x) => <rect key={x} x={x} y="38" width="2.4" height="14" fill="#C9A15B" {...o} />)}{tree(94, 28, 0.9)}{cloud(24, 10)}</g>,
  isla: <g><rect width="100" height="62" fill="#9ADFFF" /><path d="M0 40 Q12 36 24 40 T48 40 T72 40 T100 40 V62 H0Z" fill="#4C9BE8" /><ellipse cx="50" cy="40" rx="30" ry="9" fill="#F2DDA0" {...o} /><rect x="48" y="14" width="3" height="26" fill="#8C6A3F" {...o} /><path d="M49 16 Q36 8 32 16 M49 16 Q62 8 66 16 M49 16 Q40 4 36 6 M49 16 Q58 4 62 6" fill="none" stroke="#2E8B57" strokeWidth="2.4" strokeLinecap="round" /><circle cx="84" cy="12" r="7" fill="#F2C94C" /></g>,
  jardin: <g><rect width="100" height="62" fill="#DDF5E0" /><rect y="38" width="100" height="24" fill="#6BCB77" />{[8, 20, 32, 44, 56, 68, 80, 92].map((x, i) => <g key={x}><path d={`M${x} 56 V${44 - (i % 3) * 3}`} stroke="#2E8B57" strokeWidth="1.2" /><circle cx={x} cy={42 - (i % 3) * 3} r="3.4" fill={['#E86FA8', '#F2C94C', '#F2673F', '#fff'][i % 4]} {...o} /><circle cx={x} cy={42 - (i % 3) * 3} r="1.1" fill="#8C6A3F" /></g>)}<rect x="36" y="14" width="30" height="24" fill="#E8F7FF" fillOpacity=".7" {...o} /><path d="M36 14 L51 6 L66 14" fill="#fff" fillOpacity=".7" {...o} />{tree(14, 24, 1)}{cloud(78, 10)}</g>,
};
export function Scene({ placeId, children }: { placeId: string; children?: ReactNode }) {
  return (
    <div className="scene">
      <svg viewBox="0 0 100 62" preserveAspectRatio="xMidYMid slice" aria-hidden>{SCENES[placeId] ?? SCENES.plaza}</svg>
      {children}
    </div>
  );
}
export const SCENE_IDS = Object.keys(SCENES);
