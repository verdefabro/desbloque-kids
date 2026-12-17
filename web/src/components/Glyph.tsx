import type { ReactElement } from 'react';
import { INK } from '../art/avatarArt';

const st = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const star = 'M16 3 L19.5 12 L29 12.5 L21.5 18.5 L24 28 L16 22.5 L8 28 L10.5 18.5 L3 12.5 L12.5 12Z';
/** Iconos de los objetos escondidos. Dibujados en código, mismo estilo plano de los personajes. */
export const GLYPHS: Record<string, ReactElement> = {
  star: <path d={star} fill="#F2C94C" {...st} />,
  key: <g><circle cx="11" cy="11" r="6.5" fill="#F2C94C" {...st} /><path d="M16 16 L28 28 M23 23 l3 -3 M26 26 l3 -3" fill="none" {...st} /></g>,
  leaf: <g><path d="M5 27 Q4 8 27 5 Q28 24 5 27Z" fill="#6BCB77" {...st} /><path d="M5 27 Q14 16 22 10" fill="none" {...st} /></g>,
  acorn: <g><path d="M8 14 Q16 30 24 14Z" fill="#C9A15B" {...st} /><path d="M6 14 Q16 4 26 14Z" fill="#8C6A3F" {...st} /><path d="M16 5 V2" fill="none" {...st} /></g>,
  mushroom: <g><path d="M13 18 H19 V28 H13Z" fill="#FFF3E0" {...st} /><path d="M4 18 Q16 -2 28 18Z" fill="#E53935" {...st} /><circle cx="12" cy="12" r="2" fill="#fff" /><circle cx="20" cy="10" r="2" fill="#fff" /></g>,
  bone: <g><path d="M9 11 A4 4 0 1 1 13 8 L20 15 A4 4 0 1 1 24 21 A4 4 0 1 1 19 24 L12 17 A4 4 0 1 1 9 11Z" fill="#FFF8E7" {...st} /></g>,
  gear: <g><circle cx="16" cy="16" r="9" fill="#9AA5B1" {...st} />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="14" y="2" width="4" height="6" fill="#9AA5B1" {...st} strokeWidth={2} transform={`rotate(${a} 16 16)`} />)}<circle cx="16" cy="16" r="3.5" fill="#fff" {...st} /></g>,
  flask: <g><path d="M12 4 H20 M14 4 V12 L6 26 Q5 29 9 29 H23 Q27 29 26 26 L18 12 V4" fill="#BFE6FF" {...st} /><path d="M9 22 H23" stroke="#7057F5" strokeWidth="5" /></g>,
  feather: <g><path d="M6 27 Q4 8 26 5 Q26 22 10 24Z" fill="#4C9BE8" {...st} /><path d="M6 27 L22 9" fill="none" {...st} /></g>,
  shell: <g><path d="M4 24 Q4 6 16 5 Q28 6 28 24Z" fill="#F7C6A3" {...st} /><path d="M16 5 V24 M10 8 L9 24 M22 8 L23 24" fill="none" {...st} strokeWidth={2} /></g>,
  egg: <g><path d="M16 3 C8 3 5 15 5 20 C5 26 10 29 16 29 C22 29 27 26 27 20 C27 15 24 3 16 3Z" fill="#FFF8E7" {...st} /><path d="M7 17 L11 14 L15 18 L19 14 L25 18" fill="none" stroke="#7057F5" strokeWidth="3" strokeLinejoin="round" /><circle cx="12" cy="23" r="2" fill="#F2673F" /><circle cx="20" cy="22" r="2" fill="#2EABA1" /></g>,
};
export function Glyph({ name, size = 40 }: { name: string; size?: number }) {
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>{GLYPHS[name] ?? GLYPHS.star}</svg>;
}
