import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

// Rangées de produits « morts » (séance 114) : chaque rangée est fabriquée par tools/build_shelf_rows.mjs
// (image présente), et centrée sur un vrai produit du même nom, à la même place (il se pose sur l'exemplaire
// du milieu ; scanné, la rangée morte reste).
const places = readdirSync('src/data/places').filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`src/data/places/${f}`, 'utf8')));

describe('rangées de produits morts', () => {
  it('image fabriquée, nombre impair, sous un vrai produit du même nom', () => {
    let n = 0;
    for (const place of places) {
      for (const r of place.shelfRows?.items ?? []) {
        n++;
        const img = place.images[r.image];
        const m = /^art\/rangees\/([a-z0-9_-]+)-x(\d+)\.webp$/.exec(img?.src ?? '');
        expect(m, r.image).not.toBeNull();
        expect(Number(m[2]) % 2, r.image).toBe(1);
        expect(existsSync(`public/${img.src}`), img.src).toBe(true);
        const live = (place.shelfProducts?.items ?? []).find((p) => p.product === m[1] && p.at[0] === r.at[0] && p.at[1] === r.at[1]);
        expect(live, `${place.id} : vrai produit « ${m[1]} » au milieu de ${r.image}`).toBeDefined();
      }
    }
    expect(n).toBeGreaterThanOrEqual(0); // aucune rangée tant que le décor aux tablettes vides n'est pas prêt
  });
});
