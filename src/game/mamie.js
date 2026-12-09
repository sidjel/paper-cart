// Mamie qui flâne dans le rayon 1 (séance 107), branchée sur le jeu : sa promenade est dans core/wanderer.js,
// son Sprite et les images de sa planche sont construits avec le lieu (scene/placeView.js). Contrairement à
// l'agent et à l'hôtesse, elle change de profondeur : son niveau d'affichage est recalculé comme celui du héros.
// Quand elle change de direction, sa feuille se retourne comme celle du héros (séance 109, choix 6A : mêmes
// réglages ⚙ « Personnage », sauf ses durées, plus lentes : config.mamie.turnDuration*) : maillage papier 2.5D (torsion, reflet, ombre portée) sous WebGL hors profil Léger,
// sinon simple amincissement ; instantané si l'on réduit les animations.
// Pas d'images de rotation : seule la feuille se retourne (décision définitive de l'auteur, séance 112).
// Salle de test libre (place.mamieStudio) : elle n'apparaît que choisie dans la barre du studio, à la place du héros
// (core/wanderer.js, stepWandererStudio), pour la regarder marcher et se retourner de près.

import { config } from '../config.js';
import mamieFile from '../data/characters/mamie.json';
import { createWanderer, keepOut, setWandererTalking, stepWanderer, stepWandererStudio, wandererDir, wandererFrame } from '../core/wanderer.js';
import { createMamieTalk, mamieAction, mamieApproachPoint, talkToMamie } from '../core/mamieTalk.js';
import { createPaperTurn, stepPaperTurn } from '../core/paperTurn.js';
import { worldToStageX, worldToStageY, scaleAt } from '../scene/projection.js';
import { actorLevel } from '../scene/depth.js';
import { flipEffects, flipWidth } from '../scene/animation.js';
import { minWidthForAngle, shouldUsePaperFlip25d } from '../scene/paperFlip.js';

const mirrorOf = (dir) => (dir === 'W' ? -1 : 1); // profil vers la gauche : image en miroir
const HEAD_HEIGHT = 648; // haut de la tête au-dessus des pieds (px du cadre 420×700, ancre y = 662)
const HIT_HALF_W = 115; // demi-largeur de la silhouette pour le double toucher (px du cadre 420×700)

export function createMamieWiring() {
  let data = null;
  let state = null;
  let view = null; // { sprite, frames, size }
  let proj = null;
  let mask = null;
  let shownFrame = -1;
  let shownLevel = -1;
  let gap = Infinity; // distance du héros à son empreinte après le dernier pas (1 = au bord ; < 1 = dedans), pour les tests
  let turn = null; // retournement de la feuille (core/paperTurn.js)
  let fromIdx = -1; // image de la planche montrée au début du retournement (première moitié)
  let texIdx = 0; // image de la planche affichée
  let lockFrame = -1; // pieds collés au sol : image de marche à laquelle sa position affichée a été prise
  let lockX = 0;
  let lockZ = 0;
  let turns = 0; // retournements joués, pour les tests
  let studio = false; // salle de test libre : elle remplace le héros quand on la choisit
  let shown = true; // visible (toujours, hors salle de test)
  let visits = 0; // compteur d'entrées dans le rayon : garantit une graine et une place différentes à chaque entrée
  let lastStart = null; // [x, z] de la visite précédente, pour ne pas réapparaître au même endroit
  const talk = createMamieTalk(); // mémoire de ses discussions (persiste entre deux visites du rayon 1)
  const head = { x: 0, y: 0 }; // position de la tête sur la scène, pour sa bulle (pré-alloué)
  const approach = { x: 0, z: 0 }; // point d'approche au double toucher (pré-alloué)
  const fx = { lift: 0, brightness: 1 };
  const durations = { flip: 0, turn: 0 }; // ses durées de retournement (config.mamie), plus lentes que celles du héros

  function syncHead(x, z) {
    const s = scaleAt(proj, z) * data.scale;
    head.x = worldToStageX(proj, x);
    head.y = worldToStageY(proj, z) - HEAD_HEIGHT * s;
  }

  function spawnInPlace(hero = null, shelfOnly = false) {
    visits++;
    const seed = ((Date.now() & 0xffffffff) ^ Math.imul(visits, 2654435761)) >>> 0 || 1;
    state = createWanderer(data, { mask, seed, hero, avoid: lastStart, shelfOnly });
    lastStart = [state.walker.x, state.walker.z];
    turn = createPaperTurn(wandererDir(state));
    fromIdx = -1;
    texIdx = 0;
    lockFrame = -1;
  }

  return {
    attach(place, v, pr, mk, hero = null) {
      data = place.mamie ?? null;
      view = v.mamie;
      proj = pr;
      mask = mk;
      shownFrame = -1;
      shownLevel = -1;
      studio = Boolean(place.mamieStudio);
      shown = !studio;
      if (!data) {
        state = null;
        turn = null;
        return;
      }
      if (studio) {
        state = createWanderer(data);
        turn = createPaperTurn(wandererDir(state));
        fromIdx = -1;
        texIdx = 0;
        lockFrame = -1;
        return;
      }
      spawnInPlace(hero, visits === 0);
    },
    // Appelé une fois le héros posé à sa porte d'arrivée (accueil ou rayon 2) : si la mamie était trop près de
    // l'entrée par laquelle le héros vient d'arriver, on la replace ailleurs dans le rayon.
    arrived(hero) {
      if (!state || studio || !hero) return;
      if (Math.hypot(state.walker.x - hero.x, state.walker.z - hero.z) < 350) {
        spawnInPlace(hero, false);
      }
    },
    // hero : le héros (x, z), qui peut lui barrer la route.
    // pose (salle de test seulement) : null (cachée) ou { dir, walking, dist } (core/wanderer.js, stepWandererStudio).
    // talking : sa bulle de dialogue est ouverte (elle s'arrête et se tourne vers le héros).
    step(hero, dt, pose = null, talking = false) {
      if (!state) return;
      durations.flip = config.mamie.turnDuration;
      durations.turn = config.mamie.turnDuration90;
      if (studio) {
        shown = Boolean(pose);
        if (pose) stepWandererStudio(state, hero.x, hero.z, pose.dir, pose.walking, pose.dist, config.mamie);
      } else {
        setWandererTalking(state, talking, hero, proj.k);
        if (turn.p >= 0 && config.mamie.turnInPlace) {
          // Elle se retourne sur place, puis repart (la promenade attend la fin du retournement).
          const w = state.walker;
          w.prevX = w.x;
          w.prevZ = w.z;
        } else {
          stepWanderer(state, data, mask, hero, config.mamie, dt, scaleAt(proj, state.walker.z), proj.k);
        }
      }
      stepPaperTurn(turn, wandererDir(state), dt, config.character, config.display.reduceMotion, durations);
      if (turn.p === 0) {
        fromIdx = texIdx; // l'image montrée juste avant de se retourner
        turns++;
      }
    },
    // Le héros ne la traverse pas (choix 2B) : son empreinte (pieds et canne) plus celle des pieds du héros.
    pushHero(hero) {
      if (!state || studio || (config.mamie.bodyX <= 0 && config.mamie.bodyZ <= 0)) return;
      const w = state.walker;
      const s = scaleAt(proj, w.z);
      const rx = (config.walk.footRadiusX + config.mamie.bodyX) * s;
      const rz = (config.walk.footRadiusZ + config.mamie.bodyZ) * s;
      keepOut(hero, w.x, w.z, rx, rz, mask);
      gap = Math.hypot((hero.x - w.x) / rx, (hero.z - w.z) / rz);
    },
    // refs : profondeurs de référence du décor ; heroZ : profondeur du héros (le plus proche passe devant).
    render(alpha, refs, heroZ) {
      if (!state) return;
      if (!shown) {
        if (view.sprite.visible) view.sprite.visible = false;
        if (view.shadow && view.shadow.container.visible) view.shadow.container.visible = false;
        view.turn?.hide();
        return;
      }
      if (view.shadow && !view.shadow.container.visible) view.shadow.container.visible = true;
      const w = state.walker;
      let x = w.prevX + (w.x - w.prevX) * alpha;
      let z = w.prevZ + (w.z - w.prevZ) * alpha;
      const idx = Math.min(view.frames.length - 1, wandererFrame(state, data.sheet));
      const turning = turn.p >= 0;
      // Pieds collés au sol (config.mamie.footLock) : en marchant, sa position affichée n'avance qu'à chaque nouvelle
      // image (12 fois par seconde), d'un pas d'image, comme ses jambes : le pied posé ne glisse pas entre deux images.
      if (config.mamie.footLock && state.mode === 'walk' && w.moving) {
        if (idx !== lockFrame) {
          lockFrame = idx;
          lockX = x;
          lockZ = z;
        }
        x = lockX;
        z = lockZ;
      } else {
        lockFrame = -1;
      }
      const s = scaleAt(proj, z) * data.scale;
      const ps = scaleAt(proj, z);
      const firstHalf = turning && turn.p < 0.5;
      // Première moitié du retournement : l'image d'avant ; ensuite, l'image de la nouvelle direction.
      texIdx = firstHalf && fromIdx >= 0 ? fromIdx : idx;
      const tex = view.frames[texIdx];
      if (tex !== view.sprite.texture) view.sprite.texture = tex;
      if (!firstHalf) shownFrame = idx;
      const footX = worldToStageX(proj, x);
      const footY = worldToStageY(proj, z);
      head.x = footX;
      head.y = footY - HEAD_HEIGHT * s;
      // Entre deux objets du décor : sous le héros s'il est plus près, au-dessus sinon (niveaux .5, entre ceux du héros).
      const level = actorLevel(refs, z) - 1 + (z < heroZ ? 2.5 : 0.5);
      if (level !== shownLevel) {
        shownLevel = level;
        view.sprite.zIndex = level;
      }
      view.shadow?.place(footX, footY, ps, level, config.character);
      const st = config.character;
      if (turning && !config.display.reduceMotion) flipEffects(fx, turn.p);
      else fx.lift = 0;
      const liftY = footY - fx.lift * s; // la feuille se soulève un peu pendant le retournement (comme le héros)
      if (turning && view.turn && shouldUsePaperFlip25d(st.paperFlip25d, true, config.display.profile)) {
        view.sprite.visible = false;
        view.turn.draw({
          p: turn.p,
          fromTex: view.flat[fromIdx >= 0 ? fromIdx : idx],
          fromRect: view.rects?.[fromIdx >= 0 ? fromIdx : idx],
          fromFlip: mirrorOf(turn.fromDir),
          toTex: view.flat[idx],
          toRect: view.rects?.[idx],
          toFlip: mirrorOf(turn.toDir),
          sign: turn.sign,
          angle: turn.angle,
          x: footX,
          y: liftY,
          s,
          level,
          footX,
          footY,
          ps,
          shadowBase: data.shadow ?? [130, 32],
          settings: st,
        });
        return;
      }
      view.turn?.hide();
      view.sprite.visible = true;
      // Sans maillage (profil Léger, repli Canvas) : la feuille s'amincit puis s'élargit.
      const thin = turning ? flipWidth(turn.p, minWidthForAngle(turn.angle, st.edgeThickness)) : 1;
      const flip = mirrorOf(turn.shownDir) * thin;
      view.sprite.x = footX;
      view.sprite.y = liftY;
      view.sprite.scale.set((flip * view.size[0] * s) / Math.max(1, tex.width), (view.size[1] * s) / Math.max(1, tex.height));
    },
    action: (walker) => (state && !studio ? mamieAction(state.walker, walker, config.mamie.talkRange) : ''),
    interact: (gear) => (state && !studio ? talkToMamie(talk, mamieFile, { hasChariot: Boolean(gear?.chariot) }) : null),
    point: () => (state && !studio ? { x: state.walker.x, z: state.walker.z } : null),
    approachPoint(walker) {
      if (!state || studio) return null;
      const w = state.walker;
      const s = scaleAt(proj, w.z);
      const rx = (config.walk.footRadiusX + config.mamie.bodyX) * s;
      const rz = (config.walk.footRadiusZ + config.mamie.bodyZ) * s;
      return mamieApproachPoint(w, walker, rx, rz, mask, approach);
    },
    head() {
      if (state && proj && data) syncHead(state.walker.x, state.walker.z);
      return head;
    },
    hit(sx, sy, margin) {
      if (!state || studio || !shown) return false;
      const w = state.walker;
      const s = scaleAt(proj, w.z) * data.scale;
      const fx = worldToStageX(proj, w.x);
      const fy = worldToStageY(proj, w.z);
      return sx >= fx - HIT_HALF_W * s - margin && sx <= fx + HIT_HALF_W * s + margin && sy >= fy - HEAD_HEIGHT * s - margin && sy <= fy + margin;
    },
    info: () =>
      state
        ? {
            shown,
            x: state.walker.x,
            z: state.walker.z,
            mode: state.mode,
            view: state.view,
            facing: state.facing,
            frame: shownFrame,
            level: shownLevel,
            gap,
            shadow: Boolean(view.shadow?.container.visible),
            dir: turn.shownDir,
            turning: turn.p >= 0,
            turnP: turn.p,
            turns,
            turn25d: Boolean(view.turn?.active),
            met: talk.met,
            talkCount: talk.talkCount,
            chariotSaid: talk.chariotSaid,
          }
        : null,
  };
}
