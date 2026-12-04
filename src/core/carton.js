// Carton qui s'ouvre (rayon 2, séance 113, choix 2B, 3B et 4A de l'auteur) : logique pure.
// Devant le carton fermé, on maintient le bouton d'action : une jauge se remplit, puis les rabats se
// déplient. Ce qu'il cachait (le rouleau de papier toilette) n'est prenable qu'une fois l'ouverture finie
// ET le bouton relâché : le geste qui ouvre ne prend pas aussi le rouleau (délai anti-faux-clic).
// Ouvert, il le reste (l'état vit dans le lieu : core/world.js). Libéré, le rouleau jaillit du carton et
// flotte au-dessus (choix 1A de l'auteur) : rollPose.

export function createCarton() {
  // hold : temps maintenu (s) ; anim : ouverture 0 → 1 ; float : temps de jeu depuis que le rouleau est libre (s).
  return { open: false, hold: 0, anim: 0, freed: false, float: 0 };
}

// Le héros est-il à côté du carton ? at : point du sol sous le bord avant [x, z] ; reach : [écart en x, écart en
// profondeur]. Posé sous l'arche de la Réserve, plus loin que le sol où l'on marche : on l'ouvre depuis le seuil.
export function nearCarton(at, hero, reach) {
  return Math.abs(hero.x - at[0]) <= reach[0] && Math.abs(at[1] - hero.z) <= reach[1];
}

// Un pas de jeu. near : le héros est à côté ; holding : bouton d'action maintenu (et le jeu est jouable) ;
// p : config.carton. Renvoie 'effort' au début d'un appui, 'ouvert' quand les rabats se déplient,
// 'libre' quand ce qu'il cachait devient prenable, sinon ''.
export function stepCarton(c, near, holding, p, dt) {
  if (c.open) {
    if (c.freed) c.float += dt;
    c.anim = Math.min(1, c.anim + dt / p.openTime);
    if (!c.freed && c.anim >= 1 && !holding) {
      c.freed = true;
      return 'libre';
    }
    return '';
  }
  const was = c.hold;
  c.hold = near && holding ? c.hold + dt : Math.max(0, c.hold - dt * p.decay);
  if (c.hold >= p.holdTime) {
    c.open = true;
    c.hold = 0;
    c.anim = 0;
    return 'ouvert';
  }
  return near && holding && was === 0 ? 'effort' : '';
}

// Remplissage de la jauge d'effort (0 à 1), pour l'affichage.
export const holdProgress = (c, p) => (c.open ? 0 : Math.min(1, c.hold / p.holdTime));

// En revenant dans le lieu : un carton déjà ouvert est montré ouvert, sans rejouer l'ouverture ni l'envol.
export function settleCarton(c, p) {
  if (!c.open) {
    c.hold = 0;
    return;
  }
  c.anim = 1;
  c.freed = true;
  c.float = Math.max(c.float, p.hopTime);
}

// Pose du rouleau libéré : lift (hauteur de son centre au-dessus du sol, px de la scène), scale (1 = taille
// normale), spin (degrés). Il jaillit du fond du carton (petit, en tournant) jusqu'au-dessus, dépasse un peu
// et redescend (hopTime), puis flotte en montant et descendant doucement. still (« réduire les animations ») :
// immobile au-dessus du carton.
export function rollPose(float, p, still) {
  if (still) return { lift: p.floatLift, scale: 1, spin: 0 };
  const t = Math.min(1, Math.max(0, float / p.hopTime));
  const u = t - 1;
  const back = 1 + 2.7 * u * u * u + 1.7 * u * u; // sort, dépasse un peu, se pose (0 → 1)
  const from = 0.4 * p.floatLift; // au fond du carton
  const bob = t < 1 ? 0 : p.floatBob * Math.sin(2 * Math.PI * 0.6 * (float - p.hopTime));
  return {
    lift: from + (p.floatLift - from) * back + bob,
    scale: 0.35 + 0.65 * Math.min(1, t * 1.6),
    spin: 360 * (1 - t) * (1 - t),
  };
}
