// La vue PixiJS d'un lieu : tout ce qui est construit pour l'afficher (scène et calques, objets du décor,
// produits et effets du scan, ondes du haut-parleur, agent, hôtesse, mamie, nuages, oiseaux, debug F4/F6),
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
import { createBirds } from './birds.js';
import { createClouds } from './clouds.js';
import { sheetFrameRects } from '../core/sheet.js';
import { createGroundShadow } from './character.js';
import { createSheetTurn } from './sheetTurn.js';
import { createShelfRows } from './shelfRows.js';

export function createPlaceView(renderer, place, images, common, here, proj, config, getValue, mask = null) {
  const stage = createStage(renderer, place, images, getValue);
  const acteurs = stage.layers.acteurs;
  const props = createProps(place, images, acteurs, proj);
  const speakerWaves = createSpeakerWaves(acteurs);
  // Rangées mortes : avant les produits (dessous, dans le même calque).
  createShelfRows(place.shelfRows?.items, images, stage.layers.produits ?? acteurs);
  // Images des produits : celles du catalogue (communes), ou une image du lieu (« look », séance 114).
  const productImages = { get: (k) => common.get(k) ?? images.get(k) };
  const products = createProducts(here.products, productImages, stage.layers.produits ?? acteurs, acteurs, config.scan, config.display, {
    parent: acteurs,
    levelOf: (id) => props.find((p) => p.id === id).level(),
    still: (id) => props.some((p) => p.id === id), // les meubles du décor (chariot de décor compris) ne bougent jamais
  }, config.decor);

  const g = place.guard;
  const guard = g ? createSheetView(images, g, acteurs, 'actor:guard') : null;
  const h = place.hotesse;
  const hotesse = h ? createSheetView(images, h, acteurs, 'actor:hotesse') : null;
  const m = place.mamie;
  // Niveau recalculé à chaque image ; elle se retourne comme le héros (séance 109) : maillage papier sous WebGL.
  const mamie = m ? createSheetView(images, m, acteurs, 'actor:mamie', renderer.isWebGL) : null;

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
    mamie,
    destroy() {
      guard?.destroy();
      hotesse?.destroy();
      mamie?.destroy();
      products.destroy();
      debugPerspective.destroy();
      stage.destroy();
    },
  };
}

// Découpe la planche d'un PNJ en sous-textures, une seule fois au chargement (0 allocation en jeu).
// Planche recadrée (sheet.frames) : chaque Texture garde son cadre complet (orig) et sa position d'origine
// (trim), donc le même point d'appui d'une image à l'autre. kx, ky : planche réduite au chargement (Léger).
// flat : textures sans recadrage (juste l'image, pour le maillage papier, qui lirait sinon les images voisines de la
// planche autour du dessin) ; leur place dans le cadre est donnée par sheetRects (px du dessin).
function createSheetFrames(rec, sheet, flat = false) {
  const kx = rec.texture.width / Math.max(1, rec.w);
  const ky = rec.texture.height / Math.max(1, rec.h);
  return sheetFrameRects(sheet, kx, ky).map(({ frame, orig, trim }) => new Texture({
    source: rec.texture.source,
    frame: new Rectangle(frame.x, frame.y, frame.w, frame.h),
    orig: flat ? undefined : new Rectangle(0, 0, orig.w, orig.h),
    trim: !flat && trim ? new Rectangle(trim.x, trim.y, trim.w, trim.h) : undefined,
  }));
}
const sheetRects = (sheet) => sheetFrameRects(sheet).map(({ orig, trim }) => (trim ? [trim.x, trim.y, trim.w, trim.h] : [0, 0, orig.w, orig.h]));

// Un PNJ animé par sa planche (agent de sécurité A6, hôtesse d'accueil A8, mamie du rayon 1) : un Sprite unique sur le
// calque acteurs, dont on échange la texture (sous-textures préparées ici). turn : prépare aussi son retournement
// papier 2.5D (scene/sheetTurn.js), pour un PNJ qui change de direction.
function createSheetView(images, d, parent, label, turn = false) {
  const rec = images.get(d.image);
  const frames = d.sheet ? createSheetFrames(rec, d.sheet) : [rec.texture];
  const size = d.sheet ? [d.sheet.w, d.sheet.h] : [rec.w, rec.h];
  // shadow : [largeur, hauteur] de son ombre au sol à l'échelle 1 (choix 1A, séance 108), placée par game/*.js.
  const shadow = d.shadow ? createGroundShadow(parent, d.shadow[0], d.shadow[1], `${label}:shadow`) : null;
  const sprite = new Sprite(frames[0]);
  sprite.label = label;
  sprite.anchor.set(d.anchor[0] / size[0], d.anchor[1] / size[1]);
  if (d.at) {
    sprite.x = d.at[0];
    sprite.y = d.at[1];
  }
  parent.addChild(sprite);
  const flat = turn && d.sheet ? createSheetFrames(rec, d.sheet, true) : null;
  const paperTurn = turn ? createSheetTurn(parent, size, d.anchor, flat?.[0] ?? frames[0], label) : null;
  return {
    sprite,
    frames,
    size,
    shadow,
    turn: paperTurn,
    flat: flat ?? frames, // images pour le maillage papier
    rects: flat ? sheetRects(d.sheet) : null, // leur place dans le cadre
    destroy() {
      shadow?.destroy();
      paperTurn?.destroy();
      if (d.sheet) for (const t of frames) t.destroy(false);
      if (flat) for (const t of flat) t.destroy(false);
    },
  };
}
