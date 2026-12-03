import { describe, it, expect } from 'vitest';
import { sheetFrameRects } from '../../src/core/sheet.js';
import accueil from '../../src/data/places/accueil.json';

describe('planche d’un PNJ (core/sheet.js)', () => {
  it('grille : cases w × h côte à côte, ligne par ligne', () => {
    const r = sheetFrameRects({ w: 10, h: 20, cols: 2, rows: 2 });
    expect(r.map((x) => x.frame)).toEqual([
      { x: 0, y: 0, w: 10, h: 20 },
      { x: 10, y: 0, w: 10, h: 20 },
      { x: 0, y: 20, w: 10, h: 20 },
      { x: 10, y: 20, w: 10, h: 20 },
    ]);
    expect(r[0].trim).toBeNull();
  });

  it('recadrage serré : chaque image garde son cadre complet et sa position d’origine (même point d’appui)', () => {
    const r = sheetFrameRects({ w: 100, h: 200, frames: [[40, 6, 30, 150, 12, 44]] });
    expect(r[0]).toEqual({ frame: { x: 40, y: 6, w: 30, h: 150 }, orig: { w: 100, h: 200 }, trim: { x: 12, y: 44, w: 30, h: 150 } });
  });

  it('planche réduite au chargement (profil Léger) : tout est mis à la même échelle', () => {
    const [g] = sheetFrameRects({ w: 100, h: 200, frames: [[40, 6, 30, 150, 12, 44]] }, 0.5, 0.5);
    expect(g).toEqual({ frame: { x: 20, y: 3, w: 15, h: 75 }, orig: { w: 50, h: 100 }, trim: { x: 6, y: 22, w: 15, h: 75 } });
  });

  it('les planches de l’accueil : chaque image tient dans la planche et dans son cadre', () => {
    for (const d of [accueil.guard, accueil.hotesse]) {
      const [W, H] = accueil.images[d.image].size;
      for (const { frame, orig, trim } of sheetFrameRects(d.sheet)) {
        expect(frame.x >= 0 && frame.y >= 0 && frame.x + frame.w <= W && frame.y + frame.h <= H).toBe(true);
        expect(trim.x >= 0 && trim.y >= 0 && trim.x + trim.w <= orig.w && trim.y + trim.h <= orig.h).toBe(true);
      }
    }
  });
});
