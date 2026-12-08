// Retournement papier 2.5D d'un PNJ animé par sa planche (mamie du rayon 1, séance 109, choix 6A de l'auteur) :
// le même maillage que le héros (paperFlip.js : torsion, reflet, chant cartonné, ombre portée), préparé avec le
// lieu et réutilisé à chaque retournement (rien n'est créé en jeu). Hors retournement, il est caché et le Sprite
// du PNJ s'affiche. WebGL seulement : sous le repli CanvasRenderer, le PNJ se retourne par simple amincissement.

import { Container, Sprite } from 'pixi.js';
import { createPaperFlipRenderer } from './paperFlip.js';
import { groundShadowTextures } from './character.js';

// size, anchor : cadre et point d'appui d'une image de la planche (px du dessin) ; firstTex : une image de la planche.
export function createSheetTurn(parent, size, anchor, firstTex, label) {
  const layer = new Container();
  layer.label = `${label}:turn`;
  layer.pivot.set(anchor[0], anchor[1]);
  layer.visible = false;
  const liftShadow = new Sprite(groundShadowTextures().outer);
  liftShadow.label = `${label}:liftShadow`;
  liftShadow.anchor.set(0.5, 0.5);
  liftShadow.visible = false;
  parent.addChild(liftShadow, layer);
  const paper = createPaperFlipRenderer(layer, size, firstTex, { isWebGL: true, liftShadow });

  return {
    mount(to) {
      to.addChild(liftShadow, layer);
    },
    // o : { p, fromTex, fromRect, fromFlip, toTex, toRect, toFlip, sign, angle (retournement, core/paperTurn.js),
    //       (fromTex/toTex : images sans recadrage, rect : leur place [x, y, l, h] dans le cadre ; voir placeView.js)
    //       x, y (point d'appui à l'écran, soulèvement compris), s (échelle du dessin), level,
    //       footX, footY, ps (échelle de la perspective), shadowBase [largeur, hauteur], settings (config.character) }
    draw(o) {
      layer.visible = true;
      layer.x = o.x;
      layer.y = o.y;
      layer.scale.set(o.s);
      layer.zIndex = o.level;
      liftShadow.zIndex = o.level - 0.02;
      liftShadow.x = o.footX + (-o.sign * 10 + 4) * o.ps;
      liftShadow.y = o.footY + 6 * o.ps;
      paper.draw({
        p: o.p,
        fromTex: o.fromTex,
        fromFlip: o.fromFlip,
        toTex: o.toTex,
        toFlip: o.toFlip,
        turnSign: o.sign,
        angleDeg: o.angle,
        edgeThickness: o.settings.edgeThickness,
        twist: o.settings.paperTwist ?? 1,
        shadow: o.settings.flipShadow ?? 0.55,
        sheen: o.settings.paperSheen !== false,
        shadowScale: o.ps * o.settings.shadowSize,
        shadowBase: o.shadowBase,
        shadowVisible: true,
        fromRect: o.fromRect,
        toRect: o.toRect,
      });
    },
    hide() {
      if (!layer.visible) return;
      paper.hide();
      layer.visible = false;
    },
    get active() {
      return layer.visible;
    },
    destroy() {
      paper.destroy();
      layer.destroy();
      liftShadow.destroy();
    },
  };
}
