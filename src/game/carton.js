// Carton qui s'ouvre (rayon 2, séance 113), branché sur le jeu sous PixiJS v8 : la règle est dans
// core/carton.js, l'état dans le lieu (core/world.js). Son dessin est un prop (scene/props.js) : on échange
// seulement l'image fermée contre l'image ouverte (préchargées, même cadre) et on le fait trembler
// (rotation) pendant l'effort, puis rebondir un peu (échelle) quand il s'ouvre.

import { config } from '../config.js';
import { holdProgress, nearCarton, settleCarton, stepCarton } from '../core/carton.js';

export function createCartonWiring(game) {
  let data = null;
  let state = null;
  let prop = null;
  let hidesProp = null;
  let at = null;
  let pickups = null;
  let baseScaleY = 1;
  let shownAngle = NaN;
  let shownScale = NaN;

  const hidden = () => pickups.find((p) => p.id === data.hides);
  function showHidden() {
    const it = hidden();
    const taken = game.owns(data.hides);
    if (hidesProp) hidesProp.setVisible(state.freed && !taken);
    if (it) it.scanned = !state.freed || taken; // prenable seulement une fois libre
  }

  return {
    attach(place, view, here) {
      data = place.carton ?? null;
      state = data ? here.carton : null;
      shownAngle = NaN;
      shownScale = NaN;
      if (!state) return;
      pickups = here.pickups;
      prop = view.props.find((p) => p.id === data.prop) ?? null;
      hidesProp = view.props.find((p) => p.id === data.hidesProp) ?? null;
      at = place.props.find((p) => p.id === data.prop).at;
      baseScaleY = prop ? prop.sprite.scale.y : 1;
      settleCarton(state);
      prop?.setOpen(state.open);
      showHidden();
    },
    // Le carton fermé est-il à portée (bouton « Ouvrir ») ?
    reachable(walker) {
      return Boolean(state && !state.open && nearCarton(at, walker, config.carton.reach));
    },
    step(walker, holding, dt) {
      if (!state) return;
      const e = stepCarton(state, nearCarton(at, walker, config.carton.reach), holding, config.carton, dt);
      if (e === 'effort') game.onEffort(at);
      else if (e === 'ouvert') {
        if (config.display.reduceMotion) state.anim = 1;
        prop?.setOpen(true);
        game.onOpen();
      } else if (e === 'libre') showHidden();
    },
    taken(id) {
      if (state && id === data.hides) showHidden();
    },
    progress: () => (state ? holdProgress(state, config.carton) : 0),
    render(time) {
      if (!state || !prop) return;
      const still = config.display.reduceMotion;
      const p = holdProgress(state, config.carton);
      const a = still || p === 0 ? 0 : config.carton.shake * p * Math.sin(time * 40);
      if (a !== shownAngle) {
        shownAngle = a;
        prop.setRotation(a);
      }
      // Ouverture : petit rebond vertical (s'écrase un peu, puis reprend sa hauteur).
      const t = state.open && !still ? state.anim : 1;
      const k = t >= 1 ? 1 : 1 - 0.12 * Math.sin(Math.PI * t);
      if (k !== shownScale) {
        shownScale = k;
        prop.sprite.scale.y = baseScaleY * k;
      }
    },
    info: () => (state ? { open: state.open, freed: state.freed, hold: state.hold, anim: state.anim } : null),
  };
}
