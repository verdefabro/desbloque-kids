import { describe, expect, it } from 'vitest';
import { ACCESSORIES } from '../shared/catalog';
import { ART_KEYS } from '../web/src/art/avatarArt';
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
});
