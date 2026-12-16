// Clavier → actions abstraites.
// On lit la position physique des touches (event.code) : ZQSD sur un clavier AZERTY
// et WASD sur un QWERTY tombent au même endroit. Flèches aussi.

const UP = ['KeyW', 'ArrowUp'];
const DOWN = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const MOVE = new Set([...UP, ...DOWN, ...LEFT, ...RIGHT]);

// Touches qui déclenchent une action ponctuelle.
const ACTIONS = {
  Escape: 'back',
  KeyP: 'pause',
  F2: 'settings',
  F3: 'diagnostic',
  F4: 'debugMask',
  F6: 'debugPerspective',
  Enter: 'action',
  NumpadEnter: 'action',
  Space: 'action',
  KeyI: 'panier',
  KeyR: 'chariot', // lâcher ou pousser le chariot
  Digit1: 'choice1',
  Numpad1: 'choice1',
  Digit2: 'choice2',
  Numpad2: 'choice2',
};
// Gauche et droite servent aussi dans les menus et les réponses (onglets, choix) : une action à l'appui.
const SIDE = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };

// onUsed() : le clavier vient de servir (aides à l'écran).
// canSkip() : une réplique peut être passée (Tab sert alors à « Passer », sinon à son rôle habituel).
// tabTarget() : pendant un combat, Tab change de cible (action « target », 16/12).
export function createKeyboard(onAction, onUsed = () => {}, canSkip = () => false, tabTarget = () => false) {
  const down = new Set();
  const held = new Set(); // touches d'action gardées enfoncées (ouvrir le carton en maintenant le bouton)

  function isTyping(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
  }

  window.addEventListener('keydown', (e) => {
    // Dans un champ de texte (le nom du joueur), les touches écrivent : seuls Échap (fermer) et Entrée
    // (valider le nom) sortent du champ.
    if (e.target?.tagName === 'INPUT' && e.target.type === 'text') {
      if (e.code === 'Enter' || e.code === 'NumpadEnter') e.target.blur();
      if (e.code !== 'Escape') return;
    }
    if (e.code === 'Tab' && (canSkip() || tabTarget())) {
      e.preventDefault();
      onUsed();
      if (!e.repeat) onAction(canSkip() ? 'skip' : 'target');
      return;
    }
    if (e.code === 'Escape' && (document.fullscreenElement || document.webkitFullscreenElement)) {
      // Laisser le navigateur sortir du plein écran d'un simple appui court sur Échap (sans maintenir la touche).
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
      return;
    }
    const action = ACTIONS[e.code];
    if (action || MOVE.has(e.code)) onUsed();
    // Sur un bouton ou un réglage, Entrée et Espace gardent leur rôle habituel (cliquer, cocher).
    if (action === 'action' && e.target && /^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (action) {
      e.preventDefault();
      if (action === 'action' && !e.repeat) held.add(e.code);
      if (!e.repeat) onAction(action);
      return;
    }
    if (MOVE.has(e.code) && !isTyping(e)) {
      e.preventDefault();
      // Seul un nouvel appui compte : une touche gardée enfoncée pendant un relâchement général
      // (focus perdu, pause) ne refait pas marcher le héros par ses répétitions.
      if (e.repeat) return;
      down.add(e.code);
      if (SIDE[e.code]) onAction(SIDE[e.code]);
    }
  });
  window.addEventListener('keyup', (e) => {
    down.delete(e.code);
    held.delete(e.code);
  });

  const any = (codes) => down.has(codes[0]) || down.has(codes[1]);

  return {
    // Écrit la direction voulue dans `out` (moveX, moveZ entre -1 et 1).
    read(out) {
      out.moveX += (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0);
      out.moveZ += (any(UP) ? 1 : 0) - (any(DOWN) ? 1 : 0);
    },
    // Le bouton d'action est-il maintenu (Entrée, Espace) ?
    actionHeld: () => held.size > 0,
    clear() {
      down.clear();
      held.clear();
    },
  };
}
