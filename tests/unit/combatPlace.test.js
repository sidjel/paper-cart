import { describe, it, expect } from 'vitest';
import rayon2 from '../../src/data/places/rayon-2.json';
import { combatSpot, combatCameraX, glide } from '../../src/core/combatPlace.js';

// Combat dans le lieu (choix 1A 2A de l'auteur, suite 16) : place des deux combattants et cadrage de la caméra.

describe('combat dans le lieu', () => {
  it('un lieu sans bloc « combat » garde l’écran à part', () => {
    expect(combatSpot(null)).toBe(null);
    expect(combatSpot({ id: 'x' })).toBe(null);
    expect(combatSpot({ combat: { hero: [0, 0] } })).toBe(null);
  });

  it('rayon 2 : le héros devant à gauche, la Cliente plus loin à droite (en diagonale)', () => {
    const s = combatSpot(rayon2);
    expect(s).not.toBe(null);
    expect(s.foe[0]).toBeGreaterThan(s.hero[0]); // elle est à droite
    expect(s.foe[1]).toBeGreaterThan(s.hero[1]); // et plus loin (z plus grand = plus au fond)
    expect(s.foePhone[0]).toBeGreaterThan(s.hero[0]);
    // Les deux sont posés sur le sol où l'on marche (bornes du masque du rayon 2).
    const xs = rayon2.walkMask.area.map((p) => p[0]);
    const zs = rayon2.walkMask.area.map((p) => p[1]);
    for (const [x, z] of [s.hero, s.foe, s.foePhone]) {
      expect(x).toBeGreaterThan(Math.min(...xs));
      expect(x).toBeLessThan(Math.max(...xs));
      expect(z).toBeGreaterThanOrEqual(Math.min(...zs));
      expect(z).toBeLessThanOrEqual(Math.max(...zs));
    }
  });

  it('la caméra met le héros à sa place sur l’écran, sans sortir du lieu', () => {
    expect(combatCameraX(1250, 0.25, 1000, 4000)).toBe(1000); // héros au quart de l'écran
    expect(combatCameraX(100, 0.25, 1000, 4000)).toBe(0); // bord gauche du lieu
    expect(combatCameraX(3900, 0.25, 1000, 4000)).toBe(3000); // bord droit du lieu
    expect(combatCameraX(0, 0.25, 1000, 800)).toBe(-100); // lieu plus étroit que l'écran : centré
  });

  it('rayon 2 : la Cliente tient dans l’image, sur PC (16:9) comme sur téléphone (20:9)', () => {
    const s = combatSpot(rayon2);
    for (const [viewW, at, foe, from] of [[1920, s.heroAt, s.foe, 0.55], [2400, s.heroAtPhone, s.foePhone, 0.78]]) {
      const cam = combatCameraX(s.hero[0], at, viewW, rayon2.size[0]);
      expect(foe[0] - cam).toBeGreaterThan(viewW * from); // à droite du milieu (téléphone : à droite de la main)
      expect(foe[0] - cam).toBeLessThan(viewW * 0.95); // pas coupée par le bord
    }
  });

  it('la caméra glisse doucement et s’arrête pile à sa place', () => {
    expect(glide(0, 100, 0, 1)).toBe(0);
    expect(glide(0, 100, 0.5, 1)).toBe(50);
    expect(glide(0, 100, 2, 1)).toBe(100);
    expect(glide(0, 100, 0, 0)).toBe(100); // « réduire les animations » : tout de suite
  });
});
