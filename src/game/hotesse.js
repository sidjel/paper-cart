// L'hôtesse d'accueil (A8), branchée sur le jeu : la règle est dans core/hotesse.js, les répliques dans
// data/characters/hotesse.json, son Sprite unique (et les sous-textures de sa planche) construit avec le lieu.

import { config } from '../config.js';
import hotesseFile from '../data/characters/hotesse.json';
import {
  consumeChariotToken,
  createHotesse,
  createHotesseAnim,
  exchangeRollForToken,
  hotesseAction,
  stepHotesseAnim,
  talkToHotesse,
} from '../core/hotesse.js';

const HEAD = 294; // haut de la tête au-dessus de la ligne de comptoir (px de la cellule 280×320)

export function createHotesseWiring() {
  const state = createHotesse();
  const anim = createHotesseAnim();
  let def = null;
  let sprite = null;
  let frames = null;
  let size = [0, 0];
  let shownFrame = -1;
  let lastTime = -1;
  const head = { x: 0, y: 0 };

  return {
    attach(place, view) {
      def = place.hotesse ?? null;
      sprite = view.hotesse?.sprite ?? null;
      frames = view.hotesse?.frames ?? null;
      size = view.hotesse?.size ?? [0, 0];
      shownFrame = -1;
      lastTime = -1;
      if (def) {
        head.x = def.at[0];
        head.y = def.at[1] - HEAD * def.scale;
      }
    },
    render(time, talking, reduceMotion) {
      if (!def || !sprite || !frames?.length) return;
      const dt = lastTime < 0 ? 0 : Math.max(0, Math.min(0.1, time - lastTime));
      lastTime = time;
      const idx = Math.min(frames.length - 1, stepHotesseAnim(anim, def.sheet, dt, talking, config.hotesse, reduceMotion));
      if (idx === shownFrame) return;
      shownFrame = idx;
      const tex = frames[idx];
      if (sprite.texture !== tex) sprite.texture = tex;
      sprite.x = def.at[0];
      sprite.y = def.at[1];
      sprite.scale.set((size[0] * def.scale) / Math.max(1, tex.width), (size[1] * def.scale) / Math.max(1, tex.height));
    },
    action: (walker, gear) => (def ? hotesseAction(def, walker, gear) : ''),
    interact: (gear) => (def ? talkToHotesse(state, hotesseFile, gear) : null),
    exchangeForToken: (gear) => exchangeRollForToken(gear),
    consumeToken: (gear) => consumeChariotToken(state, gear),
    point: () => (def ? { x: def.talkX, z: def.talkZ } : null),
    head: () => head,
    hit(sx, sy, margin) {
      if (!def) return false;
      const ax = (def.anchor?.[0] ?? size[0] / 2) * def.scale;
      const ay = (def.anchor?.[1] ?? size[1]) * def.scale;
      const w = size[0] * def.scale;
      const h = size[1] * def.scale;
      return sx >= def.at[0] - ax - margin && sx <= def.at[0] + (w - ax) + margin && sy >= def.at[1] - ay - margin && sy <= def.at[1] + (h - ay) + margin;
    },
    info: () => (def ? { x: def.at[0], y: def.at[1], frame: shownFrame, mode: anim.mode, sloganIndex: state.sloganIndex, exchanged: state.exchanged } : null),
  };
}
