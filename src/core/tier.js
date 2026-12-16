// Paliers des cartes (choix 7C et 2A de l'auteur, 16/12/2026) : bronze < argent < or, montrés par la couleur du bord
// de la carte. Le joueur ne voit pas la valeur exacte : il se fie au palier (une carte or a l'air plus forte, et
// l'est). Chaque attaque frappe dans une fourchette cachée autour de sa valeur. Seuils et largeur : config.js [TEMP].

export const TIERS = ['bronze', 'argent', 'or'];

// Palier d'une carte d'après sa valeur principale (attaque, soin ou armure) ; null : pas de palier (carte inutile,
// cartes de l'ennemi). silver, gold : valeurs à partir desquelles elle est argent, puis or.
export function tierOf(card, { silver = 25, gold = 40 } = {}) {
  if (!card || card.kind === 'inutile' || card.kind === 'ennemi') return null;
  const v = card.value ?? 0;
  if (!(v > 0)) return null;
  return v >= gold ? 'or' : v >= silver ? 'argent' : 'bronze';
}

// Valeur tirée dans la fourchette cachée : value ± spread × value (spread 0,15 : ±15 %), arrondie, au moins 1.
// rng : générateur à graine ({ next() } dans [0, 1[) ; spread 0 : la valeur exacte, sans tirage.
export function rollValue(rng, value, spread) {
  if (!(spread > 0) || !(value > 0)) return value;
  return Math.max(1, Math.round(value * (1 + spread * (2 * rng.next() - 1))));
}
