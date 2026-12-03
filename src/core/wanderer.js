// PNJ qui flâne dans un lieu (la mamie du rayon 1, séance 107) : logique pure, sans affichage.
// Il va d'un point tiré au hasard (générateur à graine) à un autre en contournant le décor, avec la même
// marche et la même recherche de chemin que le héros (movement.js, pathfinding.js). Choix de l'auteur (1A à 4A) :
//  - il se promène dans tout le rayon, profondeur comprise (data.roam) ;
//  - souvent, il va se planter devant l'étagère du fond (data.pauseLine) et reste de dos quelques secondes ;
//  - si le héros lui barre la route, il s'arrête, attend un peu, puis choisit un autre but ; il ne repart vers
//    le même but que si le héros s'est franchement écarté (sinon il repartait d'un pas pour s'arrêter aussitôt :
//    l'image passait de « immobile » à « marche » une fraction de seconde, séance 108) ;
//  - le héros ne le traverse pas : il est remis au bord de son empreinte et le contourne (keepOut, choix 2B) ;
//  - sa vue suit sa direction : profil (retourné en miroir vers la gauche), face (vers l'avant) ou dos.
// Les images de marche avancent avec la distance parcourue (ramenée à l'échelle 1, movement.js) : quand le corps avance
// de p.stride (le pas mesuré sur les pieds de la vidéo), la vidéo avance d'une seconde ; le pied posé reste ainsi
// immobile au sol (séance 109 : le rythme était calé sur la vitesse, 62, au lieu du pas, 84 : le pied glissait).

import { createWalker, setPath, stepWalker } from './movement.js';
import { findPath } from './pathfinding.js';
import { isWalkable } from './walkmask.js';
import { createRng } from './rng.js';

const STILL = { moveX: 0, moveZ: 0 };
const TURN_BIAS = 1.25; // une vue ne change que si l'autre direction domine nettement (pas de va-et-vient en diagonale)
const MIN_TRIP = 150; // longueur minimale d'un trajet (px du monde)
const TRIES = 16; // tirages au plus pour trouver un but où l'on peut marcher
const SHELF_NEAR = 24; // à cette distance de la ligne de l'étagère, il est « devant le rayon » (px du monde)
const APPROACH = 55; // il s'avance vers l'étagère (de dos) et s'en écarte (de face) sur cette profondeur (px du monde)
const RESUME = 1.35; // il ne repart que si le héros est sorti d'une zone plus grande que celle qui l'a arrêté (séance 108)
const DODGE = 0.4; // keepOut : part de déviation sur le côté quand le héros arrive pile de face (pour qu'il passe)
const TARGET_IN = 1.15; // keepOut : un point visé dans son empreinte (un peu élargie) est abandonné au contact

// data : bloc du lieu (start, seed, roam [x0, z0, x1, z1], pauseLine { z, x: [[x0, x1], …] }).
// Départ sur la ligne de l'étagère : il commence en pause, de dos, devant les produits.
export function createWanderer(data) {
  const [x, z] = data.start;
  const atShelf = Math.abs(z - data.pauseLine.z) <= SHELF_NEAR;
  return {
    walker: createWalker(x, z),
    rng: createRng(data.seed ?? 1),
    mode: atShelf ? 'pause' : 'stop', // 'walk' | 'stop' (courte halte) | 'pause' (de dos devant l'étagère) | 'wait' (héros sur la route)
    timer: atShelf ? 3 : 1, // temps restant de la halte, de la pause ou de l'attente (s)
    toShelf: false, // le but en cours est une place devant l'étagère
    view: atShelf ? 'back' : 'side', // 'side' (profil) | 'front' (face) | 'back' (dos)
    facing: 1, // de profil : 1 = vers la droite, -1 = vers la gauche (image retournée)
    animT: 0, // temps d'animation de la marche (s de vidéo)
  };
}

// Tire un but : une place devant l'étagère (p.pauseChance) ou un point quelconque de la zone de promenade.
function pickGoal(st, data, mask, p) {
  const r = st.rng;
  const w = st.walker;
  const shelf = r.next() < p.pauseChance;
  const spans = data.pauseLine.x;
  let total = 0;
  for (const [a, b] of spans) total += b - a;
  for (let i = 0; i < TRIES; i++) {
    let gx;
    let gz;
    if (shelf) {
      let t = r.next() * total;
      let k = 0;
      while (k < spans.length - 1 && t > spans[k][1] - spans[k][0]) {
        t -= spans[k][1] - spans[k][0];
        k++;
      }
      gx = spans[k][0] + Math.min(t, spans[k][1] - spans[k][0]);
      gz = data.pauseLine.z;
    } else {
      const [x0, z0, x1, z1] = data.roam;
      gx = r.range(x0, x1);
      gz = r.range(z0, z1);
    }
    if (!isWalkable(mask, gx, gz) || Math.hypot(gx - w.x, gz - w.z) < MIN_TRIP) continue;
    return [gx, gz, shelf];
  }
  return null;
}

// Repart vers un nouveau but (chemin calculé une fois, pas à chaque image).
export function wandererGo(st, data, mask, p) {
  const g = pickGoal(st, data, mask, p);
  if (!g) {
    st.mode = 'stop';
    st.timer = p.stopMax;
    return;
  }
  // Devant l'étagère : il recule d'abord d'un pas (de face) ; vers l'étagère : il longe le rayon, puis s'avance (de dos).
  const w = st.walker;
  const points = [];
  let fx = w.x;
  let fz = w.z;
  if (Math.abs(w.z - data.pauseLine.z) <= SHELF_NEAR && isWalkable(mask, w.x, w.z - APPROACH)) {
    fz = w.z - APPROACH;
    points.push([fx, fz]);
  }
  const front = g[2] && isWalkable(mask, g[0], g[1] - APPROACH);
  points.push(...findPath(mask, fx, fz, g[0], front ? g[1] - APPROACH : g[1]));
  if (front) points.push([g[0], g[1]]);
  setPath(w, points);
  st.toShelf = g[2];
  st.mode = 'walk';
}

// Le héros est-il sur la route, juste devant ? (ellipse au sol adaptée à la perspective s, et du côté où l'on va)
// grow : agrandit la zone (RESUME, pour décider de repartir).
export function heroInWay(st, hero, p, s, grow = 1) {
  const w = st.walker;
  const dx = hero.x - w.x;
  const dz = hero.z - w.z;
  const ex = dx / (p.blockX * s * grow);
  const ez = dz / (p.blockZ * s * grow);
  if (ex * ex + ez * ez > 1) return false;
  return (w.tx - w.x) * dx + (w.tz - w.z) * dz > 0;
}

// Vue selon la direction à l'écran (k : px d'écran par unité de profondeur).
function turn(st, vx, vz, k) {
  const sx = Math.abs(vx);
  const sz = Math.abs(vz) * k;
  if (sx < 1e-3 && sz < 1e-3) return;
  if (st.view === 'side') {
    if (sz > sx * TURN_BIAS) st.view = vz < 0 ? 'front' : 'back';
  } else if (sx > sz * TURN_BIAS) {
    st.view = 'side';
  } else if (sz > sx) {
    st.view = vz < 0 ? 'front' : 'back';
  }
  if (st.view === 'side' && sx > 1e-3) st.facing = vx < 0 ? -1 : 1;
}

function arrive(st, data, p) {
  const atShelf = st.toShelf && Math.abs(st.walker.z - data.pauseLine.z) <= SHELF_NEAR;
  st.mode = atShelf ? 'pause' : 'stop';
  st.timer = atShelf ? st.rng.range(p.pauseMin, p.pauseMax) : st.rng.range(p.stopMin, p.stopMax);
  if (atShelf) st.view = 'back'; // face à l'étagère
}

// Un pas de logique. hero : { x, z } du héros ; p : réglages (config.mamie) ; s : échelle de perspective
// à sa profondeur ; k : px d'écran par unité de profondeur (projection du lieu).
export function stepWanderer(st, data, mask, hero, p, dt, s, k) {
  const w = st.walker;
  if (st.mode !== 'walk') {
    w.prevX = w.x;
    w.prevZ = w.z;
    w.moving = false;
    if (st.mode === 'wait' && !heroInWay(st, hero, p, s, RESUME)) {
      st.mode = 'walk'; // la route est libre : il repart vers le même but
    } else {
      st.timer -= dt;
      if (st.timer <= 0) wandererGo(st, data, mask, p);
      return;
    }
  }
  if (w.hasTarget && heroInWay(st, hero, p, s)) {
    st.mode = 'wait';
    st.timer = p.waitMax;
    w.prevX = w.x;
    w.prevZ = w.z;
    w.vx = 0;
    w.vz = 0;
    w.moving = false;
    return;
  }
  const before = w.distance;
  stepWalker(w, STILL, mask, p, dt, s, false);
  turn(st, w.vx, w.vz, k);
  const nominal = p.stride * (st.view === 'side' ? 1 : p.depthFactor);
  st.animT += ((w.distance - before) / Math.max(1, nominal)) * p.animSpeed;
  if (!w.hasTarget) arrive(st, data, p);
}

// Le héros (w : { x, z, prevX, prevZ, hasTarget, tx, tz }) ne traverse pas le PNJ : s'il entre dans son empreinte
// au sol (ellipse de centre cx, cz et de demi-axes rx, rz), il est remis au bord, du côté d'où il vient ; arrivé pile
// de face, il est dévié vers l'avant (ou vers le côté où il penche) pour glisser autour.
// Si l'on ne peut pas passer derrière elle (elle est au pied de l'étagère) et que le héros arrive par derrière ou de
// face, il glisse le long de son bord vers l'avant, à sa vitesse, et la contourne par devant (séance 109 : il restait
// bloqué, poussé vers l'étagère puis remis à sa place à chaque pas). Un point visé (clic, toucher) dans son empreinte
// est abandonné : il s'arrête au bord au lieu de tourner autour d'elle. Renvoie true si le héros a été déplacé.
export function keepOut(w, cx, cz, rx, rz, mask) {
  const ex = (w.x - cx) / rx;
  const ez = (w.z - cz) / rz;
  const d = Math.hypot(ex, ez);
  if (d >= 1) return false;
  if (w.hasTarget && Math.hypot((w.tx - cx) / rx, (w.tz - cz) / rz) < TARGET_IN) w.hasTarget = false;
  let ux = d > 1e-6 ? ex / d : w.prevX >= cx ? 1 : -1;
  let uz = d > 1e-6 ? ez / d : 0;
  const backBlocked = !isWalkable(mask, cx, cz + rz);
  if (backBlocked && uz > -DODGE) {
    // Contourner par l'avant : un pas le long du bord, vers l'avant (angle vers −90°), plus grand si besoin.
    const side = ux < 0 ? 1 : -1;
    const a0 = Math.atan2(uz, ux);
    let da = Math.max(0.5, Math.hypot(w.x - w.prevX, w.z - w.prevZ)) / ((rx + rz) / 2);
    for (let i = 0; i < 6; i++, da *= 2) {
      const a = a0 + side * da;
      const nx = cx + Math.cos(a) * rx;
      const nz = cz + Math.sin(a) * rz;
      if (isWalkable(mask, nx, nz)) {
        w.x = nx;
        w.z = nz;
        return true;
      }
    }
    w.x = w.prevX;
    w.z = w.prevZ;
    return true;
  }
  if (Math.abs(uz) < DODGE) {
    uz = (uz > 0 ? 1 : -1) * DODGE; // vers l'avant (z < 0) par défaut
    ux = (ux >= 0 ? 1 : -1) * Math.sqrt(1 - DODGE * DODGE);
  }
  const nx = cx + ux * rx;
  const nz = cz + uz * rz;
  if (isWalkable(mask, nx, nz)) {
    w.x = nx;
    w.z = nz;
  } else {
    w.x = w.prevX;
    w.z = w.prevZ;
  }
  return true;
}

// Image de la planche à montrer. sheet : { fps, walk: { side, front, back } (listes d'images), stand: { side,
// front, back } (pieds posés), pause } ; la pause devant l'étagère est une image de dos, pieds joints.
export function wandererFrame(st, sheet) {
  if (st.mode === 'pause') return sheet.pause;
  if (st.mode !== 'walk' || !st.walker.moving) return sheet.stand[st.view];
  const seq = sheet.walk[st.view];
  return seq[Math.floor(st.animT * sheet.fps) % seq.length];
}

// Direction montrée, sur les 8 directions du héros (pour le retournement papier, core/paperTurn.js) :
// profil = E (vers la droite) ou W (vers la gauche, image en miroir), face = S, dos = N.
export function wandererDir(st) {
  if (st.view === 'front') return 'S';
  if (st.view === 'back') return 'N';
  return st.facing < 0 && st.mode !== 'pause' ? 'W' : 'E';
}
