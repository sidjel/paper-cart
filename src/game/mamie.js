// Mamie qui flâne dans le rayon 1 (séance 107), branchée sur le jeu : sa promenade est dans core/wanderer.js,
// son Sprite et les images de sa planche sont construits avec le lieu (scene/placeView.js). Contrairement à
// l'agent et à l'hôtesse, elle change de profondeur : son niveau d'affichage est recalculé comme celui du héros.

import { config } from '../config.js';
import { createWanderer, stepWanderer, wandererFrame } from '../core/wanderer.js';
import { worldToStageX, worldToStageY, scaleAt } from '../scene/projection.js';
import { actorLevel } from '../scene/depth.js';

export function createMamieWiring() {
  let data = null;
  let state = null;
  let view = null; // { sprite, frames, size }
  let proj = null;
  let mask = null;
  let shownFrame = -1;
  let shownLevel = -1;

  return {
    attach(place, v, pr, mk) {
      data = place.mamie ?? null;
      state = data ? createWanderer(data) : null;
      view = v.mamie;
      proj = pr;
      mask = mk;
      shownFrame = -1;
      shownLevel = -1;
    },
    // hero : le héros (x, z), qui peut lui barrer la route.
    step(hero, dt) {
      if (!state) return;
      stepWanderer(state, data, mask, hero, config.mamie, dt, scaleAt(proj, state.walker.z), proj.k);
    },
    // refs : profondeurs de référence du décor ; heroZ : profondeur du héros (le plus proche passe devant).
    render(alpha, refs, heroZ) {
      if (!state) return;
      const w = state.walker;
      const x = w.prevX + (w.x - w.prevX) * alpha;
      const z = w.prevZ + (w.z - w.prevZ) * alpha;
      const s = scaleAt(proj, z) * data.scale;
      const idx = Math.min(view.frames.length - 1, wandererFrame(state, data.sheet));
      if (idx !== shownFrame) {
        shownFrame = idx;
        view.sprite.texture = view.frames[idx];
      }
      const tex = view.sprite.texture;
      const flip = state.view === 'side' && state.facing < 0 && state.mode !== 'pause' ? -1 : 1; // profil vers la gauche : en miroir
      view.sprite.x = worldToStageX(proj, x);
      view.sprite.y = worldToStageY(proj, z);
      view.sprite.scale.set((flip * view.size[0] * s) / Math.max(1, tex.width), (view.size[1] * s) / Math.max(1, tex.height));
      // Entre deux objets du décor : sous le héros s'il est plus près, au-dessus sinon (niveaux .5, entre ceux du héros).
      const level = actorLevel(refs, z) - 1 + (z < heroZ ? 2.5 : 0.5);
      if (level !== shownLevel) {
        shownLevel = level;
        view.sprite.zIndex = level;
      }
    },
    info: () =>
      state
        ? { x: state.walker.x, z: state.walker.z, mode: state.mode, view: state.view, facing: state.facing, frame: shownFrame, level: shownLevel }
        : null,
  };
}
