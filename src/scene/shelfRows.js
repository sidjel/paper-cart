// Rangées de produits « morts » sur les tablettes (séance 114, choix de l'auteur 5B, 1A, 2A) : une image par
// rangée, fabriquée par tools/build_shelf_rows.mjs (exemplaires ternes, sans essence). Simple décor : un Sprite
// par rangée, posé au chargement sous les vrais produits (même calque, ajouté avant eux), jamais modifié en jeu.
// Le vrai produit se pose sur l'exemplaire du milieu ; scanné, il disparaît et la rangée morte reste.

import { Sprite } from 'pixi.js';

// rows : place.shelfRows.items = [{ image, at: [x, y] }] — at : milieu du bas de la rangée, sur la tablette.
export function createShelfRows(rows, images, parent) {
  return (rows ?? []).map((r) => {
    const img = images.get(r.image);
    const s = new Sprite(img.texture);
    s.label = `rangee:${r.image}`;
    s.anchor.set(0.5, 1);
    s.width = img.w; // taille logique (la texture peut être plus petite ou plus grande)
    s.height = img.h;
    s.x = r.at[0];
    s.y = r.at[1];
    parent.addChild(s);
    return s;
  });
}
