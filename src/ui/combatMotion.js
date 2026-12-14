// Glissements des cartes du combat (demande de l'auteur, séance 120, suite 12, comme dans Baten Kaitos) :
// - la carte jouée glisse de ta main jusqu'à son encoche (ou jusqu'au coup qu'elle pare) ;
// - la carte piochée arrive dans sa place de la main ; ses cartes d'attaque arrivent de son côté.
// Seulement des animations CSS de transformation (style.css : land-*, in-*, foe-in-*), rien n'est créé. Les positions se
// lisent au moment du geste (dans le gestionnaire du clic, avant toute écriture), jamais dans la boucle.
// reduce() : « réduire les animations » (rien ne glisse).
export function createMotion(reduce) {
  let jump = null; // { dx, dy } : de la carte touchée jusqu'à l'encoche visée
  let run = 0;
  let from = []; // par place de la main : { dx, dy } depuis la pile du panier
  let gap = null; // { dx, dy } : de l'encoche de gauche à sa voisine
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
    // Écart entre deux encoches voisines (a puis b), lu avant d'écrire : d'où part une carte poussée.
    step(a, b) {
      gap = null;
      if (reduce() || !a || !b) return;
      const r1 = a.getBoundingClientRect();
      const r2 = b.getBoundingClientRect();
      if (r1.width && r2.width) gap = { dx: r1.left - r2.left, dy: r1.top - r2.top };
    },
    // Une carte poussée d'une encoche vers la droite (la nouvelle prend sa place à gauche) : elle y glisse en 0,5 s
    // depuis l'encoche voisine (demande de l'auteur, séance 122, comme dans Baten Kaitos).
    shift(el) {
      if (reduce() || !gap) return '';
      el.style.setProperty('--fx', `${Math.round(gap.dx)}px`);
      el.style.setProperty('--fy', `${Math.round(gap.dy)}px`);
      run = 1 - run;
      return ` shift-${run}`;
    },
    // Avant de remplir la main : d'où partent les cartes piochées (la pile du panier), lu avant d'écrire.
    deal(pile, slots) {
      from = [];
      if (reduce() || !pile) return;
      const p = pile.getBoundingClientRect();
      if (!p.width) return;
      from = slots.map((s) => {
        const r = s.getBoundingClientRect();
        return r.width ? { dx: p.left + p.width / 2 - (r.left + r.width / 2), dy: p.top + p.height / 2 - (r.top + r.height / 2) } : null; // de centre à centre : reste dans l'écran
      });
    },
    // Carte de la main : une nouvelle carte dans cette place y glisse en 0,5 s depuis la pile du panier (séance 122 ;
    // la classe change seulement avec la carte). el : la carte ; i : sa place.
    arrive(slot, card, el, i) {
      const uid = String(card.uid);
      if (slot.dataset.uid !== uid) {
        slot.dataset.uid = uid;
        slot.dataset.run = slot.dataset.run === '0' ? '1' : '0';
        const f = from[i];
        el.style.setProperty('--fx', f ? `${Math.round(f.dx)}px` : 'calc(var(--cc) * 1.2)');
        el.style.setProperty('--fy', f ? `${Math.round(f.dy)}px` : '0px');
      }
      return reduce() ? '' : ` in-${slot.dataset.run}`;
    },
  };
}
