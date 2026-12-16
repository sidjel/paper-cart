// Chrono du combat (choix 1B de l'auteur, 15/12/2026, comme Baten Kaitos ; remplace « jamais de chronomètre ») :
// le 1er choix du tour reste libre (« Attaquer », « Se soigner », 1re carte) ; ensuite, un temps limité pour enchaîner
// la carte suivante du combo, et pour parer chaque coup de l'ennemi.
// Logique pure : le temps avance avec le temps de jeu (figé en pause) et seulement quand l'écran attend le joueur.

// Le chrono qui s'applique maintenant à un combat (core/combat.js), ou null (temps libre).
// on : chrono en marche (réglage ⚙) ; chain : secondes pour la carte suivante ; walk : multiplie le temps pour parer.
// Temps pour parer (choix 3A de l'auteur, 16/12) : celui que l'ennemi met à marcher jusqu'au héros (1er coup : c.enemy.walk),
// puis à porter chaque coup suivant (c.enemy.swing) ; on peut parer jusqu'au dernier moment. Chaque ennemi a sa vitesse.
export function clockGoal(c, { on, chain, walk = 1 }) {
  if (!on || !c) return null;
  if (c.phase === 'hero' && c.played.length > 0 && c.played.length < c.perTurn) return { kind: 'chain', key: `chain ${c.round} ${c.played.length}`, time: chain };
  if (c.phase === 'defend') return { kind: 'parry', key: `parry ${c.round} ${c.hit}`, time: walk * (c.hit === 0 ? c.enemy.walk : c.enemy.swing) };
  return null;
}

// Bonus de vitesse (choix 9A de l'auteur, 16/12) : la carte suivante du combo est jouée dans les `within` premières
// secondes de son chrono (ou pendant l'animation de la précédente, chrono encore plein).
export function isQuick(clock, within) {
  return clock.kind === 'chain' && within > 0 && clock.time - clock.left <= within;
}

export function createClock() {
  return { key: '', kind: '', time: 0, left: Infinity };
}

// Fait avancer le chrono de dt secondes (run : l'écran attend le joueur ; sinon il reste plein).
// Un nouveau but (carte suivante, coup suivant) le remet à plein. Renvoie le chrono qui vient de finir
// ('chain' : le combo s'arrête ; 'parry' : le coup est encaissé sans défense), sinon ''.
export function tickClock(clock, goal, dt, run) {
  if (!goal) {
    Object.assign(clock, { key: '', kind: '', time: 0, left: Infinity });
    return '';
  }
  if (goal.key !== clock.key) Object.assign(clock, { key: goal.key, kind: goal.kind, time: goal.time, left: goal.time });
  if (!run || clock.left <= 0) return '';
  clock.left = Math.max(0, clock.left - dt);
  return clock.left === 0 ? clock.kind : '';
}
