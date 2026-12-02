// La vue PixiJS d'un lieu : tout ce qui est construit pour l'afficher (scène et calques, objets du décor,
// produits et effets du scan, ondes du haut-parleur, agent, hôtesse, nuages, oiseaux, debug F4/F6),
// et de quoi le défaire proprement en partant.
// Le héros, sa poussière, le chariot et le repère au sol passent d'un lieu à l'autre (montés sur acteurs).

import { Rectangle, Sprite, Texture } from 'pixi.js';
import { createStage } from './stage.js';
import { createProps } from './props.js';
import { createProducts } from './products.js';
import { createSpeakerWaves } from './speakers.js';
import { createDebugMask } from './debugMask.js';
import { createDebugPerspective } from './debugPerspective.js';
import { propLevels } from './depth.js';
import { createPoses } from './poses.js';
import { createBirds } from './birds.js';
import { createClouds } from './clouds.js';

export function createPlaceView(renderer, place, images, common, here, proj, config, getValue, mask = null) {
  const stage = createStage(renderer, place, images, getValue);
  const acteurs = stage.layers.acteurs;
  const props = createProps(place, images, acteurs, proj);
  const speakerWaves = createSpeakerWaves(acteurs);
  const products = createProducts(here.products, common, stage.layers.produits ?? acteurs, acteurs, config.scan, config.display, {
    parent: acteurs,
    levelOf: (id) => props.find((p) => p.id === id).level(),
  });

  const g = place.guard;
  const guard = g ? createGuardView(images, g, acteurs) : null;
  const h = place.hotesse;
  const hotesse = h ? createHotesseView(images, h, acteurs) : null;

  const depthRefs = props.map((p) => p.depthRef);
  let guardIdx = -1;
  let hotesseIdx = -1;
  if (guard) {
    guardIdx = depthRefs.length;
    depthRefs.push(g.post[1]);
  }
  if (hotesse) {
    hotesseIdx = depthRefs.length;
    depthRefs.push(h.depthRef);
  }
  if (guard || hotesse) {
    const levels = propLevels(depthRefs);
    props.forEach((p, i) => p.setLevel(levels[i]));
    if (guard) guard.sprite.zIndex = levels[guardIdx];
    if (hotesse) hotesse.sprite.zIndex = levels[hotesseIdx];
  }

  const clouds = place.clouds ? createClouds(stage.layers[place.clouds.layer], place.clouds, images, config.display.reduceMotion) : null;
  const birds = place.birds ? createBirds(stage.layers[place.birds.layer], place.birds, images, config.display.reduceMotion) : null;
  const debugMask = createDebugMask(stage.root, place, proj, props, mask);
  debugMask.setVisible(config.debug.showWalkMask);
  const debugPerspective = createDebugPerspective(stage.root, place, proj);
  debugPerspective.setVisible(config.debug.showPerspective);

  return {
    stage,
    props,
    depthRefs,
    speakerWaves,
    products,
    clouds,
    birds,
    debugMask,
    debugPerspective,
    guard,
    hotesse,
    destroy() {
      hotesse?.destroy?.();
      products.destroy();
      debugPerspective.destroy();
      stage.destroy();
    },
  };
}

// L'agent de sécurité (A6) : un Sprite unique sur le calque acteurs, ses deux poses gérées par poses.js.
function createGuardView(images, g, parent) {
  const rec = images.get(g.image);
  const size = [rec.w, rec.h];
  const sprite = new Sprite(rec.texture);
  sprite.label = 'actor:guard';
  sprite.anchor.set(g.anchor[0] / size[0], g.anchor[1] / size[1]);
  const poses = createPoses(images, sprite);
  const idle = poses.texture(g.image);
  const stop = poses.texture(g.stopImage);
  poses.show(idle);
  parent.addChild(sprite);
  return { sprite, idle, stop, poses, size };
}

// L'hôtesse d'accueil (A8) : un Sprite unique sur le calque acteurs (derrière le héros via depthRef).
// Si h.sheet est présent, découpe la planche unique en sous-textures une seule fois au chargement (0 allocation en jeu).
function createHotesseView(images, h, parent) {
  const rec = images.get(h.image);
  let frames;
  let size;
  let ownedFrames = false;
  if (h.sheet) {
    const { cols, rows, w: sw, h: sh } = h.sheet;
    const kx = rec.texture.width / Math.max(1, rec.w);
    const ky = rec.texture.height / Math.max(1, rec.h);
    frames = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        frames.push(new Texture({
          source: rec.texture.source,
          frame: new Rectangle(c * sw * kx, r * sh * ky, sw * kx, sh * ky),
        }));
      }
    }
    size = [sw, sh];
    ownedFrames = true;
  } else {
    frames = [rec.texture];
    size = [rec.w, rec.h];
  }
  const sprite = new Sprite(frames[0]);
  sprite.label = 'actor:hotesse';
  sprite.anchor.set(h.anchor[0] / size[0], h.anchor[1] / size[1]);
  sprite.x = h.at[0];
  sprite.y = h.at[1];
  parent.addChild(sprite);
  return {
    sprite,
    frames,
    size,
    destroy() {
      if (ownedFrames) for (const t of frames) t.destroy(false);
    },
  };
}
