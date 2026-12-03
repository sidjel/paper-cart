// Agent de sécurité du hall (A6), branché sur le jeu : la règle et son animation sont dans core/guard.js,
// son Sprite et les images de sa planche sont construits avec le lieu (scene/placeView.js), rangés en
// profondeur avec les objets du décor.

import { config } from '../config.js';
import { createGuard, createGuardAnim, stepGuard, stepGuardAnim } from '../core/guard.js';
import { worldToStageX, worldToStageY, scaleAt } from '../scene/projection.js';

const BACK_TIME = 0.6; // pendant le demi-tour, les commandes attendent (s)
const HEAD = 810; // haut de la tête de l'agent, au-dessus de ses pieds (px du cadre 540×880 de sa planche)
const SURPRISE_TIME = 1.4; // durée du « !! » du héros (s)
const SURPRISE_SVG =
  '<svg viewBox="0 0 90 70" width="90" height="70" aria-hidden="true">' +
  '<g stroke="#4a4236" stroke-width="3" stroke-linejoin="round">' +
  '<path d="M20 6 l10 -2 l-2 38 l-7 1 z" fill="#e9c24a"/><circle cx="25" cy="54" r="5" fill="#e9c24a"/>' +
  '<path d="M44 2 l11 1 l-6 40 l-7 0 z" fill="#d0503f"/><circle cx="45" cy="54" r="5" fill="#d0503f"/>' +
  '<path d="M70 26 q6 8 0 12 q-6 -4 0 -12 z M80 40 q5 7 0 10 q-5 -3 0 -10 z" fill="#8fc0e6" stroke-width="2.4"/>' +
  '</g></svg>';

export function createGuardWiring(game) {
  let data = null;
  let state = null;
  let view = null; // { sprite, frames, size }
  let proj = null;
  let pose = 'idle';
  let anim = createGuardAnim();
  let shownFrame = -1;
  let lastTime = -1;
  let backT = 0;
  let backDist = 0;
  const head = { x: 0, y: 0 };
  const surprise = document.createElement('div');
  surprise.className = 'hero-surprise';
  surprise.hidden = true;
  surprise.innerHTML = SURPRISE_SVG;
  game.ui.appendChild(surprise);
  let surpriseT = 0;
  function setSurprise(t) {
    surpriseT = t;
    if (surprise.hidden !== t <= 0) surprise.hidden = t <= 0;
  }

  return {
    attach(place, v, pr) {
      data = place.guard ?? null;
      state = data ? createGuard(data) : null;
      view = v.guard;
      proj = pr;
      pose = 'idle';
      anim = createGuardAnim();
      shownFrame = -1;
      lastTime = -1;
      backT = 0;
      backDist = 0;
      setSurprise(0);
    },
    holding: () => state !== null && (backT > 0 || backDist > 0 || game.talking()),
    step(walker, intent, dt) {
      if (!state) return;
      backT = Math.max(0, backT - dt);
      if (surpriseT > 0) setSurprise(surpriseT - dt);
      const footRx = proj ? config.walk.footRadiusX * scaleAt(proj, walker.z) : 0;
      const e = stepGuard(state, data, walker, intent, config.guard.speed, dt, footRx);
      if (e === 'warn') {
        game.onWarn();
        setSurprise(SURPRISE_TIME);
      } else if (e === 'stop') {
        game.onStop();
        backDist = data.backDist;
      }
      if (backDist > 0 && !game.talking()) {
        game.back(backDist);
        backDist = 0;
        backT = BACK_TIME;
      }
    },
    // time : temps de jeu (figé en pause) ; typing : sa bulle est en train de s'écrire.
    render(alpha, time, typing, reduceMotion) {
      if (!state) return;
      const dt = lastTime < 0 ? 0 : Math.max(0, Math.min(0.1, time - lastTime));
      lastTime = time;
      if (surpriseT > 0) {
        const h = game.heroHead();
        surprise.style.transform = `translate3d(${h.x - 30}px, ${h.y - 70}px, 0)`;
      }
      const x = state.prevX + (state.x - state.prevX) * alpha;
      const s = scaleAt(proj, state.z) * data.scale;
      const fx = worldToStageX(proj, x);
      const fy = worldToStageY(proj, state.z);
      head.x = fx;
      head.y = fy - HEAD * s;
      const alert = state.stopT > 0 || game.talking();
      pose = alert ? 'stop' : 'idle';
      const idx = Math.min(view.frames.length - 1, stepGuardAnim(anim, data.sheet, dt, alert, typing, config.guard, reduceMotion));
      if (idx !== shownFrame) {
        shownFrame = idx;
        view.sprite.texture = view.frames[idx];
      }
      const tex = view.sprite.texture;
      view.sprite.x = fx;
      view.sprite.y = fy;
      view.sprite.scale.set((view.size[0] * s) / Math.max(1, tex.width), (view.size[1] * s) / Math.max(1, tex.height));
      view.shadow?.place(fx, fy, scaleAt(proj, state.z), view.sprite.zIndex, config.character);
    },
    head: () => head,
    info: () => (state ? { x: state.x, z: state.z, warned: state.warned, pose, frame: shownFrame, mode: anim.mode } : null),
  };
}
