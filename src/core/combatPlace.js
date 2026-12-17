// Combat dans le lieu (prototype B, point 7 de docs/COMBAT_PROPOSITION.md ; choix 1A 2A 3A de l'auteur, suite 16) :
// le combat se passe là où l'on est, en diagonale : le héros devant, en bas à gauche, de dos tourné vers le haut à
// droite ; l'ennemi plus loin, en haut à droite, tourné vers lui. Ici, seulement les calculs (aucun affichage).

// La place du combat dans un lieu (bloc « combat » de ses données), ou null s'il n'en a pas (écran à part).
// spot : { hero: [x, z], foe: [x, z], foePhone, foeHeight, heroAt, heroAtPhone } (coordonnées du monde ; heroAt : voir
// combatCameraX ; foePhone : sa place sur un téléphone couché, où la main cache le milieu de l'écran).
export function combatSpot(place) {
  const s = place?.combat;
  if (!s || !Array.isArray(s.hero) || !Array.isArray(s.foe)) return null;
  return { hero: s.hero, heroPhone: s.heroPhone ?? s.hero, foe: s.foe, foePhone: s.foePhone ?? s.foe, foeHeight: s.foeHeight ?? 340, heroAt: s.heroAt ?? 0.25, heroAtPhone: s.heroAtPhone ?? s.heroAt ?? 0.25 };
}

// Où poser la caméra (x de la scène, bord gauche de l'image) : le héros à la fraction heroAt de la largeur de l'écran
// en partant de la gauche (l'ennemi, plus à droite, tombe alors dans l'image), sans sortir du lieu. Sur un téléphone
// couché, le héros va plus à gauche (heroAtPhone) : la main et la bulle des cartes prennent tout le milieu.
export function combatCameraX(heroX, heroAt, viewW, placeW) {
  const x = heroX - heroAt * viewW;
  const max = placeW - viewW;
  return max < 0 ? max / 2 : Math.min(max, Math.max(0, x));
}

// La caméra glisse vers sa place au début du combat : position après t secondes sur une durée dur (adoucie).
export function glide(from, to, t, dur) {
  if (dur <= 0 || t >= dur) return to;
  const k = Math.max(0, t / dur);
  const e = k * k * (3 - 2 * k);
  return from + (to - from) * e;
}
