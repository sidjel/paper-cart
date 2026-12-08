// Le chariot (A8), branché sur le jeu sous PixiJS v8 : la règle 8 directions et le retournement
// feuille de papier (core/paperTurn.js) sont dans core/chariot.js.
// Un seul Sprite créé au chargement (planche 4×2 = 8 vues découpées en sous-textures une seule fois) +
// maillage papier 2.5D GPU (scene/sheetTurn.js) sous WebGL hors profil Léger, comme le héros et la mamie.

import { Rectangle, Sprite, Texture } from 'pixi.js';
import { config } from '../config.js';
import {
  chariotInReach,
  createChariot,
  pushChariot,
  releaseChariot,
  nearChariot,
  arriveChariot,
  pushWalk,
  bump,
  stepChariot,
  noteBump,
  wheelDrift,
} from '../core/chariot.js';
import { sheetFrameRects } from '../core/sheet.js';
import { worldToStageX, worldToStageY, scaleAt } from '../scene/projection.js';
import { actorLevel } from '../scene/depth.js';
import { createGroundShadow } from '../scene/character.js';
import { flipEffects, flipWidth } from '../scene/animation.js';
import { minWidthForAngle, shouldUsePaperFlip25d } from '../scene/paperFlip.js';
import { createSheetTurn } from '../scene/sheetTurn.js';

export const CHARIOT_IMAGE = 'art/objets/chariot-sheet.webp';
export const CHARIOT_SIZE = [1216, 608]; // taille logique de la planche 4×2 (cases 304×304)
const CELL_W = 304;
const CELL_H = 304;
const SHEET = { w: CELL_W, h: CELL_H, cols: 4, rows: 2 };
const ANCHOR = [152, 282]; // centre de l'empattement, au sol (commun aux 8 vues)
const SHADOW_SIZE = [190, 36]; // ombre douce + contact au sol (taille fixe à échelle 1, choix 2A)
const DIR_TO_INDEX = { E: 0, S: 1, W: 2, N: 3, SE: 4, SW: 5, NE: 6, NW: 7 };

// image : { texture, w, h } (images communes, préparées au chargement).
export function createChariotWiring(game, image, parent, { isWebGL = true } = {}) {
  let state = null;
  const kx = (image.texture?.width ?? image.w) / Math.max(1, image.w);
  const ky = (image.texture?.height ?? image.h) / Math.max(1, image.h);
  const frames = sheetFrameRects(SHEET, kx, ky).map(
    ({ frame }) =>
      new Texture({
        source: image.texture.source,
        frame: new Rectangle(frame.x, frame.y, frame.w, frame.h),
      }),
  );

  const shadow = createGroundShadow(parent, SHADOW_SIZE[0], SHADOW_SIZE[1], 'actor:chariot:shadow');
  shadow.container.visible = false;

  const sprite = new Sprite(frames[0]);
  sprite.label = 'actor:chariot';
  sprite.anchor.set(ANCHOR[0] / CELL_W, ANCHOR[1] / CELL_H);
  sprite.visible = false;
  parent.addChild(sprite);

  // Maillage papier 2.5D GPU (torsion, reflet, chant cartonné, ombre portée) sous WebGL uniquement.
  const turnView = isWebGL ? createSheetTurn(parent, [CELL_W, CELL_H], ANCHOR, frames[0], 'actor:chariot') : null;

  const baseSx = CELL_W / Math.max(1, frames[0]?.width ?? CELL_W);
  const baseSy = CELL_H / Math.max(1, frames[0]?.height ?? CELL_H);

  let proj = null;
  let shownHere = false;
  let lastPlace = null;
  let lastLevel = -1;
  let shownIdx = 0;
  const box = { x: 0, y: 0, s: 1 };
  const p0 = { x: 0, y: 0 };
  const p1 = { x: 0, y: 0 };
  const fx = { lift: 0, brightness: 1 };
  const shadowBase = [SHADOW_SIZE[0], SHADOW_SIZE[1]];

  const show = () => {
    shownHere = state !== null && state.place === game.place();
    sprite.visible = shownHere;
    shadow.container.visible = shownHere;
    if (!shownHere) turnView?.hide();
  };

  return {
    mount(to) {
      to.addChild(shadow.container, sprite);
      turnView?.mount(to);
    },
    get pushing() {
      return state !== null && state.pushed && shownHere;
    },
    give() {
      const w = game.walker();
      state = createChariot(game.place(), w.x + config.chariot.offset, w.z, 'E');
      pushChariot(state, w);
      lastPlace = game.place();
      show();
    },
    attach(pr) {
      proj = pr;
      show();
    },
    arrived() {
      if (state) arriveChariot(state, game.place(), game.walker(), config.chariot);
      if (state && !state.pushed && state.place === lastPlace && lastPlace !== game.place()) game.onForgot();
      lastPlace = game.place();
      show();
    },
    action() {
      if (!state || !nearChariot(state, game.walker(), game.place(), config.chariot.range)) return '';
      return state.pushed ? 'lacher' : 'pousser';
    },
    toggle() {
      const a = this.action();
      if (a === 'lacher') releaseChariot(state);
      else if (a === 'pousser') {
        pushChariot(state, game.walker());
        game.onTurn();
      }
      return a;
    },
    walk: (walk) => (state?.pushed && shownHere ? pushWalk(walk, config.chariot) : walk),
    step(mask, dt) {
      if (!state || !shownHere) return;
      const w = game.walker();
      wheelDrift(state, w, mask, config.chariot, config.walk.maxSpeed * config.chariot.speed, dt);
      if (noteBump(state, bump(state, w, mask, config.chariot), config.chariot, dt) === 'cogne') game.onBumps();
      if (stepChariot(state, game.walker(), config.chariot, dt, config.display.reduceMotion, config.character) === 'tourne') game.onTurn();
    },
    heroNearer(heroZ, alpha = 1) {
      if (!shownHere) return false;
      const cz = state.prevZ + (state.z - state.prevZ) * alpha;
      return heroZ <= cz + 1;
    },
    render(alpha, refs, heroZ = game.walker().z) {
      if (!shownHere) return;
      const x = state.prevX + (state.x - state.prevX) * alpha;
      const z = state.prevZ + (state.z - state.prevZ) * alpha;
      const ps = scaleAt(proj, z);
      const s = ps * config.chariot.size;
      const fxPos = worldToStageX(proj, x);
      const fyPos = worldToStageY(proj, z);
      box.x = fxPos;
      box.y = fyPos;
      box.s = s;
      const level = actorLevel(refs, z, z < heroZ - 1);
      if (level !== lastLevel) {
        sprite.zIndex = level;
        lastLevel = level;
      }
      shadow.place(fxPos, fyPos, s, level, config.character);

      const turn = state.turn;
      const turning = turn.p >= 0;
      const st = config.character;
      if (turning && !config.display.reduceMotion) flipEffects(fx, turn.p);
      else fx.lift = 0;
      const liftY = fyPos - fx.lift * s;

      if (turning && turnView && shouldUsePaperFlip25d(st.paperFlip25d, true, config.display.profile)) {
        const fromIdx = DIR_TO_INDEX[turn.fromDir] ?? 0;
        const toIdx = DIR_TO_INDEX[turn.toDir] ?? 0;
        sprite.visible = false;
        shadowBase[0] = SHADOW_SIZE[0] * config.chariot.size;
        shadowBase[1] = SHADOW_SIZE[1] * config.chariot.size;
        turnView.draw({
          p: turn.p,
          fromTex: frames[fromIdx],
          fromRect: null,
          fromFlip: 1,
          toTex: frames[toIdx],
          toRect: null,
          toFlip: 1,
          sign: turn.sign,
          angle: turn.angle,
          x: fxPos,
          y: liftY,
          s,
          level,
          footX: fxPos,
          footY: fyPos,
          ps,
          shadowBase,
          settings: st,
        });
        return;
      }

      turnView?.hide();
      sprite.visible = true;
      const idx = DIR_TO_INDEX[turn.shownDir] ?? 0;
      if (idx !== shownIdx) {
        sprite.texture = frames[idx];
        shownIdx = idx;
      }
      const thin = turning ? flipWidth(turn.p, minWidthForAngle(turn.angle, st.edgeThickness)) : 1;
      sprite.x = fxPos;
      sprite.y = liftY;
      sprite.scale.set(baseSx * s * thin, baseSy * s);
    },
    hit(sx, sy, margin) {
      if (!shownHere) return false;
      const w = CELL_W * box.s;
      return sx >= box.x - w / 2 - margin && sx <= box.x + w / 2 + margin && sy >= box.y - ANCHOR[1] * box.s - margin && sy <= box.y + (CELL_H - ANCHOR[1]) * box.s + margin;
    },
    visible: () => shownHere,
    boundsClient(stage) {
      if (!shownHere || !stage) return null;
      const left = box.x - ANCHOR[0] * box.s;
      const top = box.y - ANCHOR[1] * box.s;
      stage.stageToClient(left, top, p0);
      stage.stageToClient(left + CELL_W * box.s, top + CELL_H * box.s, p1);
      return { x: p0.x, y: p0.y, width: p1.x - p0.x, height: p1.y - p0.y };
    },
    inReach: (exits) => chariotInReach(state, game.place(), exits),
    core: () => (state && shownHere ? state : null),
    info: () =>
      state
        ? {
            place: state.place,
            x: state.x,
            z: state.z,
            pushed: state.pushed,
            side: state.side,
            dir: state.dir,
            angle: state.angle,
            turning: state.turn.p >= 0,
            turnP: state.turn.p,
            turn25d: Boolean(turnView?.active),
          }
        : null,
  };
}
