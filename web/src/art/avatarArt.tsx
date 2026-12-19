import type { ReactNode } from 'react';
import type { Accessory, AvatarConfig, Slot } from '../../../shared/types';

/**
 * Dibujos del avatar. Mismo estilo que Bloqui, Rumbi y Firu: contorno azul noche, colores planos, sin brillos ni degradados.
 * Coordenadas del cuerpo: pin de 28..172 x 20..212 (cabeza centrada en 100,92).
 */
export const INK = '#17152B';
export const PIN = 'M100,212 C78,186 28,150 28,92 A72,72 0 1 1 172,92 C172,150 122,186 100,212Z';
const S = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const line = { stroke: INK, strokeWidth: 5, strokeLinecap: 'round', fill: 'none' } as const;

interface Piece { back?: ReactNode; front?: ReactNode }
type Art = (tint?: string) => Piece;

const star = (cx: number, cy: number, r: number) => {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2; const rr = i % 2 ? r * 0.45 : r; return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`; });
  return `M${pts.join('L')}Z`;
};
const heart = (cx: number, cy: number, s: number) => `M${cx},${cy + s} C${cx - s * 1.6},${cy - s * 0.2} ${cx - s * 0.6},${cy - s * 1.2} ${cx},${cy - s * 0.3} C${cx + s * 0.6},${cy - s * 1.2} ${cx + s * 1.6},${cy - s * 0.2} ${cx},${cy + s}Z`;

export const ART: Record<string, Art> = {
  // ---- Rostros ----
  'face-happy': () => ({ front: <g><path d="M66 92 Q76 80 86 92" {...line} /><path d="M114 92 Q124 80 134 92" {...line} /><path d="M82 110 Q100 138 118 110Z" fill={INK} {...S} /><path d="M90 122 Q100 130 110 122 Q100 118 90 122Z" fill="#FF8FA3" /><circle cx="62" cy="108" r="8" fill="#FF9AA2" opacity=".75" /><circle cx="138" cy="108" r="8" fill="#FF9AA2" opacity=".75" /></g> }),
  'face-wink': () => ({ front: <g><path d="M66 92 Q76 80 86 92" {...line} /><path d="M114 88 Q124 100 134 88" {...line} /><path d="M82 110 Q100 134 118 110Z" fill={INK} {...S} /><circle cx="62" cy="108" r="8" fill="#FF9AA2" opacity=".75" /><circle cx="138" cy="108" r="8" fill="#FF9AA2" opacity=".75" /></g> }),
  'face-surprised': () => ({ front: <g><circle cx="76" cy="90" r="8" fill={INK} /><circle cx="124" cy="90" r="8" fill={INK} /><ellipse cx="100" cy="122" rx="9" ry="12" fill={INK} /><circle cx="60" cy="108" r="8" fill="#FF9AA2" opacity=".75" /><circle cx="140" cy="108" r="8" fill="#FF9AA2" opacity=".75" /></g> }),
  'face-sleepy': () => ({ front: <g><path d="M66 94 H86" {...line} /><path d="M114 94 H134" {...line} /><path d="M90 118 Q100 124 110 118" {...line} /><text x="140" y="126" fontSize="20" fontWeight="800" fill={INK}>z</text><text x="152" y="108" fontSize="14" fontWeight="800" fill={INK}>z</text></g> }),
  'face-cool': () => ({ front: <g><path d="M64 84 L88 80" {...line} /><circle cx="76" cy="94" r="6" fill={INK} /><circle cx="124" cy="94" r="6" fill={INK} /><path d="M112 82 L136 86" {...line} /><path d="M82 116 Q104 128 122 108" {...line} /></g> }),
  'face-star': () => ({ front: <g><path d={star(76, 92, 15)} fill="#F2C94C" {...S} strokeWidth={3.5} /><path d={star(124, 92, 15)} fill="#F2C94C" {...S} strokeWidth={3.5} /><path d="M82 112 Q100 136 118 112Z" fill={INK} {...S} /></g> }),
  // ---- Anteojos ----
  'glasses-round': () => ({ front: <g><circle cx="76" cy="92" r="17" fill="#fff" fillOpacity=".35" {...S} /><circle cx="124" cy="92" r="17" fill="#fff" fillOpacity=".35" {...S} /><path d="M93 90 H107" {...line} /></g> }),
  'glasses-square': (t = '#2EABA1') => ({ front: <g><rect x="57" y="76" width="36" height="30" rx="8" fill="#fff" fillOpacity=".35" {...S} stroke={t} /><rect x="107" y="76" width="36" height="30" rx="8" fill="#fff" fillOpacity=".35" {...S} stroke={t} /><path d="M93 90 H107" {...line} stroke={t} /></g> }),
  'glasses-sun': (t = INK) => ({ front: <g><path d="M56 80 H94 V96 Q94 108 75 108 Q56 108 56 96Z" fill={t} {...S} /><path d="M106 80 H144 V96 Q144 108 125 108 Q106 108 106 96Z" fill={t} {...S} /><path d="M94 84 H106" {...line} /></g> }),
  'glasses-heart': (t = '#E86FA8') => ({ front: <g><path d={heart(76, 92, 15)} fill={t} {...S} /><path d={heart(124, 92, 15)} fill={t} {...S} /><path d="M92 88 H108" {...line} /></g> }),
  'glasses-star': (t = '#F2C94C') => ({ front: <g><path d={star(76, 92, 20)} fill={t} {...S} /><path d={star(124, 92, 20)} fill={t} {...S} /><path d="M93 90 H107" {...line} /></g> }),
  'glasses-pixel': (t = INK) => ({ front: <g><rect x="54" y="82" width="42" height="18" fill={t} {...S} /><rect x="104" y="82" width="42" height="18" fill={t} {...S} /><rect x="96" y="86" width="8" height="6" fill={t} /><rect x="60" y="86" width="10" height="5" fill="#fff" /><rect x="110" y="86" width="10" height="5" fill="#fff" /></g> }),
  // ---- Gorros y sombreros ----
  'hat-beanie': (t = '#F2673F') => ({ front: <g><path d="M38 56 Q40 8 100 8 Q160 8 162 56Z" fill={t} {...S} /><rect x="34" y="50" width="132" height="16" rx="8" fill={t} {...S} /><path d="M50 58 H150" stroke={INK} strokeOpacity=".25" strokeWidth="3" /></g> }),
  'hat-cap': (t = '#4C9BE8') => ({ front: <g><path d="M40 52 Q44 10 100 10 Q156 10 160 52Z" fill={t} {...S} /><path d="M150 52 Q196 48 190 62 Q170 66 150 62Z" fill={t} {...S} /><circle cx="100" cy="8" r="5" fill="#fff" {...S} strokeWidth={3} /></g> }),
  'hat-pompom': (t = '#E86FA8') => ({ front: <g><path d="M38 56 Q40 14 100 14 Q160 14 162 56Z" fill={t} {...S} /><rect x="34" y="50" width="132" height="16" rx="8" fill="#fff" {...S} /><circle cx="100" cy="8" r="13" fill="#fff" {...S} /></g> }),
  'hat-party': (t = '#7057F5') => ({ front: <g><path d="M70 50 L100 -22 L130 50Z" fill={t} {...S} /><circle cx="92" cy="26" r="5" fill="#F2C94C" /><circle cx="106" cy="10" r="4" fill="#fff" /><circle cx="108" cy="34" r="5" fill="#F2673F" /><circle cx="100" cy="-24" r="7" fill="#F2C94C" {...S} strokeWidth={3} /></g> }),
  'hat-straw': (t = '#E8C46B') => ({ front: <g><ellipse cx="100" cy="46" rx="86" ry="18" fill={t} {...S} /><path d="M56 44 Q58 6 100 6 Q142 6 144 44Z" fill={t} {...S} /><path d="M58 38 H142" stroke="#F2673F" strokeWidth="8" /></g> }),
  'hat-explorer': (t = '#C9A15B') => ({ front: <g><ellipse cx="100" cy="44" rx="82" ry="15" fill={t} {...S} /><path d="M54 42 Q56 4 100 4 Q144 4 146 42Z" fill={t} {...S} /><path d="M56 34 H144" stroke="#2EABA1" strokeWidth="8" /></g> }),
  'hat-wizard': (t = '#7057F5') => ({ front: <g><path d="M60 50 Q96 -10 118 -50 Q124 0 144 50Z" fill={t} {...S} /><ellipse cx="102" cy="50" rx="62" ry="12" fill={t} {...S} /><path d={star(104, 12, 11)} fill="#F2C94C" /></g> }),
  'hat-crown': (t = '#F2C94C') => ({ front: <g><path d="M54 44 L50 8 L76 28 L100 0 L124 28 L150 8 L146 44Z" fill={t} {...S} /><circle cx="100" cy="30" r="5" fill="#E86FA8" /><circle cx="72" cy="36" r="4" fill="#4C9BE8" /><circle cx="128" cy="36" r="4" fill="#4C9BE8" /></g> }),
  // ---- Bufandas ----
  'scarf-stripes': () => ({ front: <g><path d="M48 148 Q100 178 152 148 L148 168 Q100 198 52 168Z" fill="#F2673F" {...S} /><path d="M70 160 L66 182 M96 168 L96 190 M122 164 L126 186" stroke="#fff" strokeWidth="6" strokeLinecap="round" /><path d="M126 176 L144 214 L124 212Z" fill="#F2673F" {...S} /></g> }),
  'scarf-knit': (t = '#2EABA1') => ({ front: <g><path d="M48 148 Q100 178 152 148 L148 168 Q100 198 52 168Z" fill={t} {...S} /><path d="M126 176 L144 214 L124 212Z" fill={t} {...S} /><path d="M64 158 l6 8 M82 164 l6 8 M102 166 l6 8 M122 162 l6 8" stroke={INK} strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" /></g> }),
  'scarf-rainbow': () => ({ front: <g><path d="M48 148 Q100 178 152 148 L152 154 Q100 184 48 154Z" fill="#E53935" /><path d="M48 154 Q100 184 152 154 L151 160 Q100 190 49 160Z" fill="#F2673F" /><path d="M49 160 Q100 190 151 160 L150 166 Q100 196 50 166Z" fill="#F2C94C" /><path d="M50 166 Q100 196 150 166 L149 172 Q100 202 51 172Z" fill="#6BCB77" /><path d="M51 172 Q100 202 149 172 L148 178 Q100 208 52 178Z" fill="#4C9BE8" /><path d="M48 148 Q100 178 152 148 M52 178 Q100 208 148 178" {...line} strokeWidth={4} /></g> }),
  // ---- Collares ----
  'neck-shells': () => ({ front: <g><path d="M56 150 Q100 184 144 150" {...line} strokeWidth={3} />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={66 + i * 17} cy={[158, 169, 173, 169, 158][i]} r="6.5" fill={['#fff', '#F2C94C', '#fff', '#F2C94C', '#fff'][i]} {...S} strokeWidth={3} />)}</g> }),
  'neck-medal': () => ({ front: <g><path d="M70 150 L100 178 L130 150" {...line} stroke="#F2673F" strokeWidth={7} /><circle cx="100" cy="186" r="14" fill="#F2C94C" {...S} /><path d={star(100, 186, 8)} fill="#fff" /></g> }),
  'neck-flowers': () => ({ front: <g><path d="M56 150 Q100 184 144 150" {...line} stroke="#2E8B57" strokeWidth={4} />{[0, 1, 2, 3, 4].map((i) => <g key={i}><circle cx={66 + i * 17} cy={[158, 169, 173, 169, 158][i]} r="8" fill={['#E86FA8', '#F2C94C', '#fff', '#F2673F', '#E86FA8'][i]} {...S} strokeWidth={3} /><circle cx={66 + i * 17} cy={[158, 169, 173, 169, 158][i]} r="2.5" fill={INK} /></g>)}</g> }),
  'neck-pendant': () => ({ front: <g><path d="M66 152 Q100 176 134 152" {...line} strokeWidth={3} /><rect x="86" y="170" width="28" height="28" rx="6" fill="#fff" {...S} /><path d="M92 176 h7 v7 h-7z M101 176 h7 v7 h-7z M92 185 h7 v7 h-7z M103 187 h5 v5 h-5z" fill={INK} /></g> }),
  // ---- Ropa ----
  'clothes-stripes': () => ({ front: <g clipPath="url(#pinClip)"><rect x="20" y="146" width="160" height="70" fill="#4C9BE8" />{[0, 1, 2, 3].map((i) => <rect key={i} x="20" y={154 + i * 14} width="160" height="7" fill="#fff" />)}<path d="M28 146 Q100 176 172 146" {...line} strokeWidth={3} /></g> }),
  'clothes-hoodie': (t = '#7057F5') => ({ front: <g><g clipPath="url(#pinClip)"><rect x="20" y="146" width="160" height="70" fill={t} /><path d="M70 186 H130 L124 204 H76Z" fill="#fff" fillOpacity=".25" {...S} strokeWidth={3} /></g><path d="M52 148 Q100 172 148 148" {...line} strokeWidth={4} /><path d="M92 160 V178 M108 160 V178" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g> }),
  'clothes-overall': () => ({ front: <g><g clipPath="url(#pinClip)"><rect x="20" y="150" width="160" height="70" fill="#4C9BE8" /><rect x="20" y="144" width="160" height="12" fill="#F2C94C" /></g><path d="M70 150 V132 M130 150 V132" stroke="#4C9BE8" strokeWidth="9" strokeLinecap="round" /><circle cx="70" cy="156" r="4" fill="#F2C94C" /><circle cx="130" cy="156" r="4" fill="#F2C94C" /></g> }),
  'clothes-vest': () => ({ front: <g clipPath="url(#pinClip)"><rect x="20" y="146" width="160" height="70" fill="#2E8B57" /><path d="M100 146 V212" stroke={INK} strokeWidth="3" /><rect x="58" y="170" width="26" height="20" rx="4" fill="#fff" fillOpacity=".3" {...S} strokeWidth={3} /><rect x="116" y="170" width="26" height="20" rx="4" fill="#fff" fillOpacity=".3" {...S} strokeWidth={3} /></g> }),
  'clothes-cape': () => ({ back: <g><path d="M44 120 Q16 190 8 232 Q100 214 192 232 Q184 190 156 120Z" fill="#E53935" {...S} /></g>, front: <g><circle cx="70" cy="154" r="7" fill="#F2C94C" {...S} strokeWidth={3} /><circle cx="130" cy="154" r="7" fill="#F2C94C" {...S} strokeWidth={3} /><path d="M70 154 Q100 166 130 154" {...line} stroke="#F2C94C" strokeWidth={4} /></g> }),
  // ---- Auriculares ----
  'phones-classic': () => ({ front: <g><path d="M30 94 A70 70 0 0 1 170 94" {...line} strokeWidth={8} /><rect x="16" y="82" width="22" height="38" rx="10" fill="#E53935" {...S} /><rect x="162" y="82" width="22" height="38" rx="10" fill="#E53935" {...S} /></g> }),
  'phones-cat': () => ({ front: <g><path d="M30 94 A70 70 0 0 1 170 94" {...line} strokeWidth={8} stroke="#E86FA8" /><path d="M42 58 L48 22 L74 44Z M158 58 L152 22 L126 44Z" fill="#E86FA8" {...S} /><rect x="16" y="82" width="22" height="38" rx="10" fill="#fff" {...S} /><rect x="162" y="82" width="22" height="38" rx="10" fill="#fff" {...S} /></g> }),
  'phones-neon': () => ({ front: <g><path d="M30 94 A70 70 0 0 1 170 94" {...line} strokeWidth={8} stroke="#2EE6D6" /><rect x="16" y="82" width="22" height="38" rx="10" fill={INK} stroke="#2EE6D6" strokeWidth={5} /><rect x="162" y="82" width="22" height="38" rx="10" fill={INK} stroke="#2EE6D6" strokeWidth={5} /><path d="M22 96 V108 M178 96 V108" stroke="#F2C94C" strokeWidth="4" strokeLinecap="round" /></g> }),
  // ---- Accesorios ----
  'acc-backpack': () => ({ back: <g><rect x="132" y="104" width="52" height="80" rx="18" fill="#2EABA1" {...S} /><rect x="142" y="130" width="32" height="26" rx="8" fill="#fff" fillOpacity=".3" {...S} strokeWidth={3} /></g> }),
  'acc-bowtie': () => ({ front: <g><path d="M100 164 L70 150 V178Z M100 164 L130 150 V178Z" fill="#E53935" {...S} /><circle cx="100" cy="164" r="7" fill="#F2673F" {...S} strokeWidth={3} /></g> }),
  'acc-flower': () => ({ front: <g transform="translate(46 36)">{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={Math.cos((i * 2 * Math.PI) / 5) * 9} cy={Math.sin((i * 2 * Math.PI) / 5) * 9} r="8" fill="#E86FA8" {...S} strokeWidth={3} />)}<circle r="6" fill="#F2C94C" {...S} strokeWidth={3} /></g> }),
  'acc-magnifier': () => ({ front: <g><circle cx="158" cy="176" r="18" fill="#fff" fillOpacity=".4" {...S} /><path d="M171 189 L190 210" {...line} strokeWidth={9} stroke="#C9A15B" /></g> }),
  'acc-butterfly': () => ({ front: <g transform="translate(150 150)"><path d="M0 0 C-22 -22 -26 6 -4 8Z M0 0 C22 -22 26 6 4 8Z" fill="#4C9BE8" {...S} strokeWidth={3} /><path d="M0 -4 V12" {...line} strokeWidth={3} /></g> }),
  'acc-wand': () => ({ front: <g><path d="M164 214 L186 168" {...line} strokeWidth={7} stroke="#C9A15B" /><path d={star(190, 158, 18)} fill="#F2C94C" {...S} /></g> }),
  // ---- Compañeros ----
  'comp-ladybug': () => ({ front: <g transform="translate(24 214)"><ellipse rx="15" ry="12" fill="#E53935" {...S} strokeWidth={3} /><path d="M0 -12 V12" stroke={INK} strokeWidth="2.5" /><circle cx="-6" cy="-3" r="2.5" fill={INK} /><circle cx="6" cy="3" r="2.5" fill={INK} /><circle cx="0" cy="-14" r="6" fill={INK} /></g> }),
  'comp-snail': () => ({ front: <g transform="translate(26 216)"><path d="M-18 8 H16 Q22 8 22 2" fill="#E8C46B" {...S} strokeWidth={3} /><circle cx="-2" cy="-4" r="13" fill="#F2673F" {...S} strokeWidth={3} /><circle cx="-2" cy="-4" r="5" fill="none" stroke={INK} strokeWidth="2.5" /><path d="M18 -2 L22 -14 M24 -2 L30 -12" {...line} strokeWidth={2.5} /></g> }),
  'comp-bloqui': () => ({ front: <image href="/brand/bloqui.svg" x="2" y="170" width="64" height="64" /> }),
  'comp-rumbi': () => ({ front: <image href="/brand/rumbi.svg" x="2" y="170" width="64" height="64" /> }),
  'comp-firu': () => ({ front: <image href="/brand/firu.svg" x="2" y="170" width="64" height="64" /> }),
};

// Marcos y fondos ocupan toda la lámina (240 x 280)
const FRAMES: Record<string, (id: string) => ReactNode> = {
  'frame-round': () => <rect x="6" y="6" width="228" height="268" rx="30" fill="none" stroke={INK} strokeWidth="6" />,
  'frame-dots': () => <g><rect x="8" y="8" width="224" height="264" rx="30" fill="none" stroke="#7057F5" strokeWidth="8" strokeDasharray="2 14" strokeLinecap="round" /><rect x="6" y="6" width="228" height="268" rx="30" fill="none" stroke={INK} strokeWidth="4" /></g>,
  'frame-leaves': () => <g><rect x="6" y="6" width="228" height="268" rx="30" fill="none" stroke="#2E8B57" strokeWidth="8" />{Array.from({ length: 14 }, (_, i) => <ellipse key={i} cx={20 + (i % 7) * 33} cy={i < 7 ? 10 : 270} rx="9" ry="5" fill="#6BCB77" stroke={INK} strokeWidth="2.5" transform={`rotate(${i < 7 ? 20 : -20} ${20 + (i % 7) * 33} ${i < 7 ? 10 : 270})`} />)}</g>,
  'frame-stars': () => <g><rect x="6" y="6" width="228" height="268" rx="30" fill="none" stroke={INK} strokeWidth="6" />{[[16, 16], [224, 16], [16, 264], [224, 264], [120, 8], [120, 272]].map(([x, y], i) => <path key={i} d={star(x, y, 13)} fill="#F2C94C" stroke={INK} strokeWidth="3" />)}</g>,
  'frame-gold': () => <g><rect x="4" y="4" width="232" height="272" rx="32" fill="none" stroke="#C99A1E" strokeWidth="12" /><rect x="4" y="4" width="232" height="272" rx="32" fill="none" stroke="#F2C94C" strokeWidth="6" /><rect x="2" y="2" width="236" height="276" rx="34" fill="none" stroke={INK} strokeWidth="3" /></g>,
};
const BGS: Record<string, ReactNode> = {
  'bg-sky': <g><rect width="240" height="280" fill="#BFE6FF" /><ellipse cx="50" cy="52" rx="30" ry="14" fill="#fff" /><ellipse cx="72" cy="46" rx="22" ry="12" fill="#fff" /><ellipse cx="190" cy="82" rx="28" ry="12" fill="#fff" /></g>,
  'bg-meadow': <g><rect width="240" height="280" fill="#CDEFFF" /><path d="M0 200 Q60 170 120 196 T240 190 V280 H0Z" fill="#6BCB77" /><path d="M0 232 Q80 210 160 236 T240 228 V280 H0Z" fill="#4DB561" /><circle cx="198" cy="48" r="20" fill="#F2C94C" /></g>,
  'bg-night': <g><rect width="240" height="280" fill="#241E4A" /><path d="M200 40 a22 22 0 1 0 14 38 a18 18 0 1 1 -14 -38z" fill="#F2E7B1" />{[[30, 40], [80, 24], [150, 60], [40, 120], [210, 130], [24, 220], [200, 230]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 2.5 : 1.8} fill="#fff" />)}</g>,
  'bg-forest': <g><rect width="240" height="280" fill="#CFEFD2" />{[30, 90, 160, 215].map((x, i) => <g key={x}><rect x={x - 5} y={150 + i * 8} width="10" height="130" fill="#8C6A3F" /><circle cx={x} cy={120 + i * 8} r={38 - i * 3} fill={['#2E8B57', '#3FA566', '#2E8B57', '#3FA566'][i]} /></g>)}<rect y="246" width="240" height="34" fill="#4DB561" /></g>,
  'bg-rainbow': <g><rect width="240" height="280" fill="#E7F6FF" />{['#E53935', '#F2673F', '#F2C94C', '#6BCB77', '#4C9BE8', '#7057F5'].map((c, i) => <path key={c} d={`M${-10 + i * 12} 250 A${150 - i * 12} ${150 - i * 12} 0 0 1 ${250 - i * 12} 250`} fill="none" stroke={c} strokeWidth="12" />)}<ellipse cx="40" cy="256" rx="40" ry="18" fill="#fff" /><ellipse cx="200" cy="256" rx="40" ry="18" fill="#fff" /></g>,
  'bg-galaxy': <g><rect width="240" height="280" fill="#150F33" /><ellipse cx="120" cy="140" rx="130" ry="46" fill="#7057F5" fillOpacity=".35" transform="rotate(-25 120 140)" /><ellipse cx="120" cy="140" rx="90" ry="26" fill="#E86FA8" fillOpacity=".35" transform="rotate(-25 120 140)" />{Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 97) % 240} cy={(i * 61) % 280} r={i % 3 ? 1.4 : 2.4} fill="#fff" />)}<circle cx="40" cy="48" r="14" fill="#F2673F" /><circle cx="204" cy="224" r="10" fill="#2EABA1" /></g>,
};

/** Dibuja el avatar completo. `items` es el catálogo (para mapear id → dibujo y color). */
/** Recorte de la lámina que muestra solo la cara (ojos y boca con aire alrededor). Sirve para las miniaturas del selector de caras. */
const FACE_VIEW = { x: 40, y: 50, w: 160, h: 120 } as const;

export function AvatarView({ config, items, size = 220, title, view = 'full' }: { config: AvatarConfig; items: Accessory[]; size?: number; title?: string; view?: 'full' | 'face' }) {
  const by = new Map(items.map((i) => [i.id, i]));
  const get = (slot: Slot) => { const id = config[slot]; return id ? by.get(id) : undefined; };
  const piece = (slot: Slot) => { const it = get(slot); const art = it && ART[it.artKey]; return art ? art(it!.tint) : null; };
  // La cara va debajo de los anteojos: los ojos se ven a través de los cristales en lugar de pisar el marco.
  const order: Slot[] = ['clothes', 'accessory', 'companion', 'headphones', 'necklace', 'scarf', 'face', 'glasses', 'headwear'];
  const parts = order.map((s) => [s, piece(s)] as const);
  const bg = get('background'), fr = get('frame');
  const uid = `a${(config.color + (config.face ?? '')).replace(/\W/g, '')}`;
  return (
    <svg viewBox={view === 'face' ? `${FACE_VIEW.x} ${FACE_VIEW.y} ${FACE_VIEW.w} ${FACE_VIEW.h}` : '0 0 240 280'} width={size} height={view === 'face' ? (size * FACE_VIEW.h) / FACE_VIEW.w : (size * 280) / 240} role="img" aria-label={title ?? 'Avatar'} style={{ display: 'block' }}>
      <defs><clipPath id={`${uid}-bg`}><rect width="240" height="280" rx="30" /></clipPath></defs>
      {view === 'full' && <g clipPath={`url(#${uid}-bg)`}>{BGS[bg?.artKey ?? 'bg-sky'] ?? BGS['bg-sky']}</g>}
      <g transform="translate(20 28)">
        {/* El clip de la ropa usa el mismo contorno del cuerpo */}
        <defs><clipPath id="pinClip"><path d={PIN} /></clipPath></defs>
        {parts.map(([s, p]) => p?.back && <g key={`b-${s}`}>{p.back}</g>)}
        <path d={PIN} fill={config.color} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        {parts.map(([s, p]) => p?.front && <g key={`f-${s}`}>{p.front}</g>)}
      </g>
      {view === 'full' && fr && FRAMES[fr.artKey]?.(fr.id)}
    </svg>
  );
}
export const allArtKeysCovered = (items: Accessory[]) => items.every((i) => ART[i.artKey] || FRAMES[i.artKey] || BGS[i.artKey]);
export const ART_KEYS = new Set([...Object.keys(ART), ...Object.keys(FRAMES), ...Object.keys(BGS)]);
