// Le médaillon du chrono, en bas à gauche (choix 1B puis 5b de l'auteur, 15/12 ; logique : core/combatClock.js) : « ∞ » quand
// le temps est libre (1er choix du tour), sinon les secondes qui restent pour la carte suivante du combo ou pour
// parer ; il bat les 2 dernières secondes. Le texte ne change que quand la seconde affichée change.

import { clockGoal, createClock, tickClock, isQuick } from '../core/combatClock.js';

// el : le médaillon ; cfg() : { on, chain, parry } (réglages ⚙) ; onLate(kind) : ce qui vient d'expirer
// ('chain' : le combo s'arrête ; 'parry' : le coup est encaissé sans défense).
export function createChrono(el, cfg, onLate) {
  const clock = createClock();
  let text = '∞';
  return {
    // Chaque image : c le combat, sec le temps de jeu écoulé, run : l'écran attend le joueur ('hero' : à ton tour) ;
    // turn : le tour que l'écran montre ('hero' ou 'enemy').
    tick(c, sec, run, turn) {
      const goal = clockGoal(c, cfg());
      const done = tickClock(clock, goal, sec, run && (goal?.kind !== 'chain' || run === 'hero'));
      const t = goal ? String(Math.ceil(clock.left)) : '∞';
      if (t !== text) {
        text = t;
        el.textContent = t;
        el.title = goal ? 'Temps pour jouer' : 'Temps libre';
        el.classList.toggle('num', !!goal);
      }
      el.classList.toggle('urgent', !!goal && !!run && clock.left <= 2);
      el.classList.toggle('run', !!goal && !!run); // rouge quand il compte (choix 5b)
      const label = turn === 'enemy' && c.phase === 'defend' ? 'Défense' : ''; // « Défense » quand l'écran montre son attaque
      if (el.dataset.label !== label) el.dataset.label = label;
      if (done) onLate(done);
    },
    get text() {
      return text;
    },
    // La carte jouée maintenant suit-elle vite la précédente (bonus de vitesse, 9A) ? cfg().quick : secondes.
    get quick() {
      return isQuick(clock, cfg().quick ?? 0);
    },
  };
}
