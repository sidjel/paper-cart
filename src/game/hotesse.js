// L'hôtesse d'accueil (A8), branchée sur le jeu : la règle est dans core/hotesse.js, les répliques dans
// data/characters/hotesse.json, son Sprite unique (et les sous-textures de sa planche) construit avec le lieu.

import { config } from '../config.js';
import hotesseFile from '../data/characters/hotesse.json';
import { consumeChariotToken, createHotesse, exchangeRollForToken, hotesseAction, hotesseFrame, talkToHotesse } from '../core/hotesse.js';

const HEAD = 216; // haut de la tête au-dessus de la ligne de comptoir (px de la cellule 280×244)

export function createHotesseWiring() {
  const state = createHotesse();
  let def = null;
  let sprite = null;
  let frames = null;
  let size = [0, 0];
  let shownFrame = -1;
  const head = { x: 0, y: 0 };

  return {
    attach(place, view) {
      def = place.hotesse ?? null;
      sprite = view.hotesse?.sprite ?? null;
      frames = view.hotesse?.frames ?? null;
      size = view.hotesse?.size ?? [0, 0];
      shownFrame = -1;
      if (def) {
        head.x = def.at[0];
        head.y = def.at[1] - HEAD * def.scale;
      }
    },
    render(time, talking, reduceMotion) {
      if (!def || !sprite || !frames?.length) return;
      const idx = Math.min(frames.length - 1, hotesseFrame(def.sheet, time, talking, config.hotesse, reduceMotion));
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
      const hw = (size[0] * def.scale) / 2;
      const h = size[1] * def.scale;
      return sx >= def.at[0] - hw - margin && sx <= def.at[0] + hw + margin && sy >= def.at[1] - h - margin && sy <= def.at[1] + margin;
    },
    info: () => (def ? { x: def.at[0], y: def.at[1], frame: shownFrame, sloganIndex: state.sloganIndex, exchanged: state.exchanged } : null),
  };
}
