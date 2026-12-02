// Affichage de debug du masque de zone de marche (F4 ou réglage « Afficher la zone de marche ») sous PixiJS v8.
// Dessiné paresseusement à la première activation, puis seulement montré ou caché : aucun coût quand caché.
// Montre :
//  - en vert : le sol visuel brut (tracé dans le JSON au ras des murs et meubles) ;
//  - en rouge : les obstacles bruts ;
//  - en pointillés jaune/or : la limite praticable du centre des pieds (après retrait de l'empreinte) ;
//  - un ovale cyan/jaune sous les pieds du héros (déplacé par transformation seule, 0 clear() par image).

import { Container, Graphics } from 'pixi.js';
import { worldToStageX, worldToStageY } from './projection.js';

const FOOT_UNIT_R = 100;

function drawDashedLine(g, x1, y1, x2, y2, dash, gap) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len <= 0) return;
  const ux = dx / len;
  const uy = dy / len;
  for (let d = 0; d < len; d += dash + gap) {
    const end = Math.min(len, d + dash);
    g.moveTo(x1 + ux * d, y1 + uy * d);
    g.lineTo(x1 + ux * end, y1 + uy * end);
  }
}

function drawDashedPoly(g, poly, proj, dash, gap) {
  const n = poly.length / 2;
  if (n < 2) return;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    drawDashedLine(
      g,
      worldToStageX(proj, poly[i * 2]),
      worldToStageY(proj, poly[i * 2 + 1]),
      worldToStageX(proj, poly[j * 2]),
      worldToStageY(proj, poly[j * 2 + 1]),
      dash,
      gap,
    );
  }
}

// props : objets du décor ; leur point de référence de profondeur est tracé en pointillés bleus.
// mask : masque compilé (rétréci par l'empreinte des pieds), pour tracer aussi la limite du centre des pieds.
export function createDebugMask(parent, place, proj, props, mask = null) {
  const root = new Container();
  root.label = 'debug:mask';
  root.visible = false;
  parent.addChild(root);

  let polyG = null;
  let footG = null;
  let currentMask = mask;
  let built = false;

  function paintPolys() {
    if (!polyG) return;
    polyG.clear();
    const areaPts = [];
    for (const [x, z] of place.walkMask.area) areaPts.push(worldToStageX(proj, x), worldToStageY(proj, z));
    polyG.poly(areaPts).fill({ color: 0x50c85a, alpha: 0.22 }).stroke({ color: 0x1e8c32, width: 3 });

    for (const o of place.walkMask.obstacles) {
      const pts = [];
      for (const [x, z] of o.points) pts.push(worldToStageX(proj, x), worldToStageY(proj, z));
      polyG.poly(pts).fill({ color: 0xdc3c32, alpha: 0.32 }).stroke({ color: 0xaa1e14, width: 3 });
    }

    if (currentMask?.area?.length >= 6) {
      drawDashedPoly(polyG, currentMask.area, proj, 10, 7);
      for (const o of currentMask.obstacles ?? []) {
        if (o.length >= 6) drawDashedPoly(polyG, o, proj, 8, 6);
      }
      polyG.stroke({ color: 0xf5b800, width: 2.5 });
    }

    for (const p of props) {
      const y = worldToStageY(proj, p.depthRef);
      drawDashedLine(polyG, p.left, y, p.left + p.width, y, 12, 8);
    }
    if (props.length) polyG.stroke({ color: 0x285ac8, width: 4 });
  }

  function build() {
    if (built) return;
    built = true;
    polyG = new Graphics();
    polyG.label = 'debug:mask-polys';
    footG = new Graphics();
    footG.label = 'debug:mask-foot';
    footG.ellipse(0, 0, FOOT_UNIT_R, FOOT_UNIT_R).fill({ color: 0x00d8ff, alpha: 0.22 }).stroke({ color: 0x00d8ff, width: 6 });
    footG.visible = false;
    root.addChild(polyG, footG);
    paintPolys();
  }

  return {
    setVisible(v) {
      const on = Boolean(v);
      if (on) build();
      root.visible = on;
    },
    refresh(nextMask) {
      if (nextMask) currentMask = nextMask;
      if (built) paintPolys();
    },
    setHero(sx, sy, rxPx, ryPx) {
      if (!root.visible || !footG) return;
      const show = rxPx > 0.5 && ryPx > 0.5;
      footG.visible = show;
      if (!show) return;
      footG.x = sx;
      footG.y = sy;
      footG.scale.set(rxPx / FOOT_UNIT_R, ryPx / FOOT_UNIT_R);
    },
  };
}
