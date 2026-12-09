// PNJ qui flâne dans un lieu (la mamie du rayon 1, séance 107) : logique pure, sans affichage.
// Il va d'un point tiré au hasard (générateur à graine) à un autre en contournant le décor, avec la même
// marche et la même recherche de chemin que le héros (movement.js, pathfinding.js). Choix de l'auteur (1A à 4A) :
//  - il se promène dans tout le rayon, profondeur comprise (data.roam) ;
//  - souvent, il va se planter devant l'étagère du fond (data.pauseLine) et reste de dos quelques secondes ;
//  - si le héros lui barre la route, il s'arrête, attend un peu, puis choisit un autre but ; il ne repart vers
//    le même but que si le héros s'est franchement écarté (sinon il repartait d'un pas pour s'arrêter aussitôt :
//    l'image passait de « immobile » à « marche » une fraction de seconde, séance 108) ;
//  - le héros ne le traverse pas : il glisse le long de son empreinte et le contourne (keepOut, choix 2B) ;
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
const WAIT_MIN = 0.3; // attente la plus courte (s) quand le héros lui a barré la route
const RESUME = 1.35; // il ne repart que si le héros est sorti d'une zone plus grande que celle qui l'a arrêté (séance 108)
const TAU = Math.PI * 2;
const SLIDE_MIN = 0.2; // keepOut : en deçà (cosinus), il arrive pile de face et la contourne par l'avant
const TARGET_IN = 1.15; // keepOut : un point visé dans son empreinte (un peu élargie) est abandonné au contact
const START_HERO_GAP = 350; // distance minimale au point d'arrivée du héros (px du monde)
const START_AVOID_GAP = 450; // distance minimale au point d'apparition précédent (px du monde)
const START_TRIES = 32;

function pickShelfX(spans, r) {
  let total = 0;
  for (const [a, b] of spans) total += b - a;
  let t = r.next() * total;
  let k = 0;
  while (k < spans.length - 1 && t > spans[k][1] - spans[k][0]) {
    t -= spans[k][1] - spans[k][0];
    k++;
  }
  return spans[k][0] + Math.min(t, spans[k][1] - spans[k][0]);
}

// Tire une position de départ valide dans le lieu (devant les étagères ou dans l'allée), loin du héros
// et différente de la visite précédente (demande de l'auteur, séance 117).
function pickWandererStart(data, mask, rng, { hero = null, avoid = null, shelfOnly = false } = {}) {
  const spans = data.pauseLine.x;
  const [x0, z0, x1, z1] = data.roam;
  const farEnough = (x, z, minHero, minAvoid) => {
    if (hero && Math.hypot(x - hero.x, z - hero.z) < minHero) return false;
    if (avoid && Math.hypot(x - avoid[0], z - avoid[1]) < minAvoid) return false;
    return true;
  };
  for (const [minHero, minAvoid] of [[START_HERO_GAP, START_AVOID_GAP], [START_HERO_GAP, 180], [180, 0]]) {
    for (let i = 0; i < START_TRIES; i++) {
      const onShelf = shelfOnly || rng.next() < 0.55;
      const x = onShelf ? pickShelfX(spans, rng) : rng.range(x0, x1);
      const z = onShelf ? data.pauseLine.z : rng.range(z0, z1);
      if (mask && !isWalkable(mask, x, z)) continue;
      if (!farEnough(x, z, minHero, minAvoid)) continue;
      return { x, z, atShelf: onShelf };
    }
  }
  const [fx, fz] = data.start;
  return { x: fx, z: fz, atShelf: Math.abs(fz - data.pauseLine.z) <= SHELF_NEAR };
}

// data : bloc du lieu (start, seed, roam [x0, z0, x1, z1], pauseLine { z, x: [[x0, x1], …] }).
// opts (facultatif) : { mask, seed, hero, avoid, shelfOnly } pour varier la position à chaque entrée dans le lieu.
export function createWanderer(data, opts = null) {
  const rng = createRng(opts?.seed ?? data.seed ?? 1);
  let x;
  let z;
  let atShelf;
  if (opts?.mask) {
    ({ x, z, atShelf } = pickWandererStart(data, opts.mask, rng, opts));
  } else {
    [x, z] = data.start;
    atShelf = Math.abs(z - data.pauseLine.z) <= SHELF_NEAR;
  }
  const facing = opts?.mask ? (rng.next() < 0.5 ? 1 : -1) : 1;
  return {
    walker: createWalker(x, z),
    rng,
    mode: atShelf ? 'pause' : 'stop', // 'walk' | 'stop' (courte halte) | 'pause' (de dos devant l'étagère) | 'wait' (héros sur la route) | 'talk' (en discussion)
    timer: atShelf ? 3 : 0.4, // temps restant de la halte, de la pause ou de l'attente (s)
    toShelf: false, // le but en cours est une place devant l'étagère
    view: atShelf ? 'back' : 'side', // 'side' (profil) | 'front' (face) | 'back' (dos)
    facing, // de profil : 1 = vers la droite, -1 = vers la gauche (image retournée)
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

// Oriente la mamie vers un point (le héros pendant une discussion), avec les mêmes vues que sa marche.
export function faceWandererTo(st, tx, tz, k = 0.73) {
  const dx = tx - st.walker.x;
  const dz = tz - st.walker.z;
  const sx = Math.abs(dx);
  const sz = Math.abs(dz) * k;
  if (sx < 1e-3 && sz < 1e-3) return;
  if (sz > sx * TURN_BIAS) {
    st.view = dz < 0 ? 'front' : 'back';
  } else {
    st.view = 'side';
    st.facing = dx < 0 ? -1 : 1;
  }
}

// Met la mamie en pause de discussion (tournée vers le héros) ou la libère pour qu'elle reprenne sa promenade.
export function setWandererTalking(st, talking, hero, k = 0.73) {
  const w = st.walker;
  if (talking) {
    if (st.mode !== 'talk') {
      st.mode = 'talk';
      w.hasTarget = false;
      w.vx = 0;
      w.vz = 0;
      w.moving = false;
      w.prevX = w.x;
      w.prevZ = w.z;
    }
    if (hero) faceWandererTo(st, hero.x, hero.z, k);
    return;
  }
  if (st.mode === 'talk') {
    st.mode = 'stop';
    st.timer = 0.6; // petit battement calme avant de reprendre sa promenade
  }
}

// Un pas de logique. hero : { x, z } du héros ; p : réglages (config.mamie) ; s : échelle de perspective
// à sa profondeur ; k : px d'écran par unité de profondeur (projection du lieu).
export function stepWanderer(st, data, mask, hero, p, dt, s, k) {
  const w = st.walker;
  if (st.mode === 'talk') {
    w.prevX = w.x;
    w.prevZ = w.z;
    w.vx = 0;
    w.vz = 0;
    w.moving = false;
    return;
  }
  if (st.mode !== 'walk') {
    w.prevX = w.x;
    w.prevZ = w.z;
    w.moving = false;
    // Attente : au moins WAIT_MIN, même si le héros est déjà passé (héros qui file devant elle : sinon une image
    // immobile d'une fraction de seconde au milieu de sa marche, séance 110).
    const waited = st.mode === 'wait' ? p.waitMax - st.timer : 0;
    if (st.mode === 'wait' && waited >= Math.min(WAIT_MIN, p.waitMax) && !heroInWay(st, hero, p, s, RESUME)) {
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

// Le héros (w : walker de core/movement.js) ne traverse pas le PNJ : s'il entre dans son empreinte au sol (ellipse de
// centre cx, cz et de demi-axes rx, rz), il glisse le long de son bord, à sa vitesse, pour la contourner : du côté où il
// veut aller (son point visé, sinon son pas), et par l'avant s'il arrive pile de face (séance 109 : poussé tout droit
// vers l'arrière, il restait collé à elle, jambes en marche). Il s'arrête net, jambes immobiles, au bord :
//  - si son point visé (clic, doigt posé sur elle ou glissé jusqu'à elle) est dans son empreinte (un peu élargie) ;
//  - si le bord est fermé des deux côtés ; fermé d'un côté seulement (étagère derrière elle), il passe par l'autre
//    s'il veut aller au-delà d'elle (sur le côté), et sinon s'arrête (il ne lui tourne pas autour sans fin).
// Renvoie true si le héros a été déplacé.
export function keepOut(w, cx, cz, rx, rz, mask) {
  const ex = (w.x - cx) / rx;
  const ez = (w.z - cz) / rz;
  if (Math.hypot(ex, ez) >= 1) return false;
  const halt = () => {
    w.x = w.prevX;
    w.z = w.prevZ;
    w.vx = 0;
    w.vz = 0;
    w.moving = false;
    return true;
  };
  if (w.hasTarget && Math.hypot((w.tx - cx) / rx, (w.tz - cz) / rz) < TARGET_IN) {
    w.hasTarget = false;
    return halt();
  }
  const a0 = Math.hypot(ex, ez) > 1e-6 ? Math.atan2(ez, ex) : Math.atan2((w.prevZ - cz) / rz, (w.prevX - cx) / rx);
  // Où il veut aller : vers son point visé, sinon dans le sens de son pas.
  const gx = w.hasTarget ? w.tx - w.x : w.x - w.prevX;
  const gz = w.hasTarget ? w.tz - w.z : w.z - w.prevZ;
  const tx = -Math.sin(a0) * rx; // tangente au bord, dans le sens où l'angle grandit
  const tz = Math.cos(a0) * rz;
  const along = (gx * tx + gz * tz) / (Math.hypot(gx, gz) * Math.hypot(tx, tz) || 1);
  let sign;
  if (Math.abs(along) > SLIDE_MIN) sign = along > 0 ? 1 : -1;
  else if (Math.abs(Math.cos(a0)) > 0.05) sign = Math.cos(a0) > 0 ? -1 : 1; // pile de face : par l'avant (z plus petit)
  else sign = (gx || w.x - cx) > 0 ? (Math.sin(a0) < 0 ? 1 : -1) : Math.sin(a0) < 0 ? -1 : 1; // devant ou derrière elle : vers le côté visé
  const step = Math.max(0.5, Math.hypot(w.x - w.prevX, w.z - w.prevZ)) / ((rx + rz) / 2);
  const beyond = w.hasTarget ? Math.abs(w.tx - cx) > rx : Math.abs(gx) > Math.abs(gz); // il veut passer à côté d'elle
  if (beyond) {
    // Pour passer de l'autre côté d'elle : par l'avant si l'on ne peut pas passer derrière (étagère), et inversement.
    const aT = (w.hasTarget ? w.tx - cx : gx) > 0 ? 0 : Math.PI; // le côté où il veut aller
    const route = (sg) => {
      const turn = (a) => (((sg * (a - a0)) % TAU) + TAU) % TAU; // angle à parcourir dans ce sens jusqu'à a
      const end = turn(aT);
      return { back: turn(Math.PI / 2) < end, front: turn(-Math.PI / 2) < end };
    };
    const blocked = (r) => (r.back && !isWalkable(mask, cx, cz + rz)) || (r.front && !isWalkable(mask, cx, cz - rz));
    if (blocked(route(sign)) && !blocked(route(-sign))) sign = -sign;
  }
  for (const sg of beyond ? [sign, -sign] : [sign]) {
    let da = step;
    for (let i = 0; i < 3; i++, da *= 2) {
      const a = a0 + sg * da;
      const nx = cx + Math.cos(a) * rx;
      const nz = cz + Math.sin(a) * rz;
      if (isWalkable(mask, nx, nz)) {
        w.x = nx;
        w.z = nz;
        return true;
      }
    }
  }
  return halt();
}

// Image de la planche à montrer. sheet : { fps, walk: { side, front, back } (listes d'images), stand: { side,
// front, back } (pieds posés), pause } ; la pause devant l'étagère est une image de dos, pieds joints.
export function wandererFrame(st, sheet) {
  if (st.mode === 'pause') return sheet.pause;
  if (st.mode !== 'walk' || !st.walker.moving) return sheet.stand[st.view];
  const seq = sheet.walk[st.view];
  return seq[Math.floor(st.animT * sheet.fps) % seq.length];
}

// Salle de test libre (séance 109, demande de l'auteur) : la mamie remplace le héros à sa place (x, z), tournée vers
// dir (8 directions du héros ; ses 3 vues : dos vers le fond, face vers l'avant, profil sinon). walking : elle marche
// (sur place sur le tapis) ; dist : distance parcourue pendant ce pas (px à l'échelle 1), qui fait défiler ses jambes
// comme en promenade (même pas, config.mamie.stride).
export function stepWandererStudio(st, x, z, dir, walking, dist, p) {
  const w = st.walker;
  w.prevX = w.x;
  w.prevZ = w.z;
  w.x = x;
  w.z = z;
  if (dir === 'N' || dir === 'NE' || dir === 'NW') st.view = 'back';
  else if (dir === 'S' || dir === 'SE' || dir === 'SW') st.view = 'front';
  else st.view = 'side';
  if (dir.includes('E')) st.facing = 1;
  else if (dir.includes('W')) st.facing = -1;
  st.mode = walking ? 'walk' : 'stop';
  w.moving = walking;
  if (walking) st.animT += (dist / Math.max(1, p.stride)) * p.animSpeed;
}

// Direction montrée, sur les 8 directions du héros (pour le retournement papier, core/paperTurn.js) :
// profil = E (vers la droite) ou W (vers la gauche, image en miroir), face = S, dos = N.
export function wandererDir(st) {
  if (st.view === 'front') return 'S';
  if (st.view === 'back') return 'N';
  return st.facing < 0 && st.mode !== 'pause' ? 'W' : 'E';
}
