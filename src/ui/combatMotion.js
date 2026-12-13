// Glissements des cartes du combat (demande de l'auteur, séance 120, suite 12, comme dans Baten Kaitos) :
// - la carte jouée glisse de ta main jusqu'à son encoche (ou jusqu'au coup qu'elle pare) ;
// - la carte piochée arrive dans sa place de la main ; ses cartes d'attaque arrivent de son côté.
// Seulement des animations CSS de transformation (style.css : land-*, in-*, foe-in-*), rien n'est créé. Les positions se
// lisent au moment du geste (dans le gestionnaire du clic, avant toute écriture), jamais dans la boucle.
// reduce() : « réduire les animations » (rien ne glisse).
export function createMotion(reduce) {
  let jump = null; // { dx, dy } : de la carte touchée jusqu'à l'encoche visée
  let run = 0;
  return {
    // Au geste, avant de jouer : d'où part la carte (from) et où elle va (to).
    aim(from, to) {
      jump = null;
      if (reduce() || !from || !to) return;
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      if (a.width && b.width) jump = { dx: a.left - b.left, dy: a.top - b.top };
    },
    // Une carte vient d'apparaître dans une encoche (el) : la classe d'animation à lui garder tant qu'elle y reste.
    land(el, foe) {
      if (reduce()) return '';
      run = 1 - run;
      if (foe) return ` foe-in-${run}`;
      if (!jump) return '';
      el.style.setProperty('--fx', `${Math.round(jump.dx)}px`);
      el.style.setProperty('--fy', `${Math.round(jump.dy)}px`);
      jump = null;
      return ` land-${run}`;
    },
    // Une carte poussée d'une encoche vers la droite (la nouvelle prend sa place à gauche).
    shift() {
      if (reduce()) return '';
      run = 1 - run;
      return ` shift-${run}`;
    },
    // Carte de la main : une nouvelle carte dans cette place y glisse (la classe change seulement avec la carte).
    arrive(slot, card) {
      const uid = String(card.uid);
      if (slot.dataset.uid !== uid) {
        slot.dataset.uid = uid;
        slot.dataset.run = slot.dataset.run === '0' ? '1' : '0';
      }
      return reduce() ? '' : ` in-${slot.dataset.run}`;
    },
  };
}
