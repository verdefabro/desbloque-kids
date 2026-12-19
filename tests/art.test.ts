import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ACCESSORIES } from '../shared/catalog';
import { ART_KEYS, AvatarView } from '../web/src/art/avatarArt';
import { KNOWN_ART_KEYS } from '../shared/content';
import { SCENE_IDS } from '../web/src/components/Scene';
import { GLYPHS } from '../web/src/components/Glyph';
import { HIDDEN, PLACES } from '../shared/catalog';

describe('arte', () => {
  it('todo accesorio del catálogo tiene dibujo', () => { for (const a of ACCESSORIES) expect(ART_KEYS.has(a.artKey), a.artKey).toBe(true); });
  it('el panel solo ofrece dibujos que existen', () => { for (const k of KNOWN_ART_KEYS) expect(ART_KEYS.has(k)).toBe(true); });
  it('cada lugar tiene escena y cada objeto escondido tiene ícono', () => {
    for (const p of PLACES) expect(SCENE_IDS).toContain(p.id);
    for (const h of HIDDEN) expect(GLYPHS[h.glyph], h.glyph).toBeTruthy();
  });
  it('toda cara se dibuja con cualquier gorro, collar, anteojos o bufanda, y con la vista recortada', () => {
    const faces = ACCESSORIES.filter((a) => a.slot === 'face');
    expect(faces.length).toBeGreaterThanOrEqual(6);
    for (const f of faces) {
      for (const slot of ['headwear', 'necklace', 'glasses', 'scarf'] as const) {
        for (const acc of ACCESSORIES.filter((a) => a.slot === slot)) {
          const svg = renderToStaticMarkup(createElement(AvatarView, { config: { color: '#7057F5', face: f.id, [slot]: acc.id }, items: ACCESSORIES }));
          expect(svg, `${f.id} + ${acc.id}`).toContain('<svg');
        }
      }
      expect(renderToStaticMarkup(createElement(AvatarView, { config: { color: '#7057F5', face: f.id }, items: ACCESSORIES, view: 'face' }))).toContain('viewBox="40 50 160 120"');
    }
  });
  it('los anteojos se dibujan sobre la cara (los ojos se ven a través del cristal, no pisan el marco)', () => {
    const svg = renderToStaticMarkup(createElement(AvatarView, { config: { color: '#7057F5', face: 'face-feliz', glasses: 'gl-redondos' }, items: ACCESSORIES }));
    expect(svg.indexOf('M66 92 Q76 80 86 92')).toBeGreaterThan(-1); // ojo de la cara
    expect(svg.indexOf('M66 92 Q76 80 86 92')).toBeLessThan(svg.indexOf('cx="76" cy="92" r="17"')); // cristal redondo, después
  });
});
