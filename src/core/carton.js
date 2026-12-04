// Carton qui s'ouvre (rayon 2, séance 113, choix 2B, 3B et 4A de l'auteur) : logique pure.
// Devant le carton fermé, on maintient le bouton d'action : une jauge se remplit, puis les rabats se
// déplient. Ce qu'il cachait (le rouleau de papier toilette) n'est prenable qu'une fois l'ouverture finie
// ET le bouton relâché : le geste qui ouvre ne prend pas aussi le rouleau (délai anti-faux-clic).
// Ouvert, il le reste (l'état vit dans le lieu : core/world.js).

export function createCarton() {
  return { open: false, hold: 0, anim: 0, freed: false }; // hold : temps maintenu (s) ; anim : ouverture 0 → 1
}

// Le héros est-il à côté du carton ? at : point du sol sous le bord avant [x, z] ; reach : [écart en x, écart en
// profondeur]. On l'ouvre surtout de côté, à sa profondeur : de face, le héros (plus grand) le cacherait.
export function nearCarton(at, hero, reach) {
  return Math.abs(hero.x - at[0]) <= reach[0] && Math.abs(at[1] - hero.z) <= reach[1];
}

// Un pas de jeu. near : le héros est à côté ; holding : bouton d'action maintenu (et le jeu est jouable) ;
// p : config.carton. Renvoie 'effort' au début d'un appui, 'ouvert' quand les rabats se déplient,
// 'libre' quand ce qu'il cachait devient prenable, sinon ''.
export function stepCarton(c, near, holding, p, dt) {
  if (c.open) {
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

// En revenant dans le lieu : un carton déjà ouvert est montré ouvert, sans rejouer l'ouverture.
export function settleCarton(c) {
  if (!c.open) {
    c.hold = 0;
    return;
  }
  c.anim = 1;
  c.freed = true;
}
