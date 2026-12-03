// Déplacement du personnage dans le monde (logique pure, sans affichage).
// Deux façons de le diriger :
//  - une direction (clavier, stick, joystick virtuel) : il glisse le long des obstacles ;
//  - un point à atteindre (clic, toucher) : il suit un chemin (voir pathfinding.js), point par point,
//    sans s'arrêter aux points intermédiaires, et s'arrête s'il bute malgré tout.
// Le déplacement suit le dessin (séance 109, choix 2A de l'auteur, réglage p.followDrawing) : chaque image avance
// exactement dans l'axe qu'elle montre, sinon le pied posé glisse (de profil un peu en biais, il monte ou descend
// sans qu'aucune jambe ne le fasse). p.axes = 8 (héros : droites et diagonales exactes ; vers un point : ligne droite
// puis diagonale) ou 4 (PNJ à 3 vues, comme la mamie : droites seulement, trajets en L, d'abord le long du rayon).

import { isWalkable } from './walkmask.js';
import { directionFromVector } from './direction.js';

const FACE_THRESHOLD = 0.25; // part de direction nécessaire pour changer d'orientation
const STUCK_STEPS = 6; // pas sans progrès avant d'abandonner le point visé
const MAX_WAYPOINTS = 16;
const WAYPOINT_RADIUS = 10; // distance à laquelle un point intermédiaire est considéré comme atteint
const AXIS_MIN = 12; // en deçà de cet écart (px « d'effort »), la petite correction se fait sans changer d'axe ni d'image
const D = Math.SQRT1_2;
const DIR_UNIT = { E: [1, 0], NE: [D, D], N: [0, 1], NW: [-D, D], W: [-1, 0], SW: [-D, -D], S: [0, -1], SE: [D, -D] };

export function createWalker(x, z) {
  return {
    x, z,
    prevX: x, prevZ: z, // position au pas précédent (pour l'affichage interpolé)
    vx: 0, vz: 0,
    hasTarget: false, tx: 0, tz: 0, // point visé actuel
    path: new Float64Array(MAX_WAYPOINTS * 2), pathLen: 0, pathIdx: 0, // chemin (points successifs)
    stuck: 0,
    leg: '', // trajet qui suit le dessin vers le point visé actuel (planLeg) : '' = pas encore choisi
    facing: 1, // 1 = vers la droite, -1 = vers la gauche
    away: false, // true = de dos (vers le fond), false = de face
    dir: 'S', // orientation sur 8 directions (S, SE, E, NE, N, NW, W, SW)
    moving: false,
    distance: 0, // distance totale parcourue (sert au rythme des pas)
  };
}

export function setTarget(w, x, z) {
  setPath(w, [[x, z]]);
}

// points : [[x, z], …], le dernier étant l'arrivée.
export function setPath(w, points) {
  const n = Math.min(points.length, MAX_WAYPOINTS);
  const skip = points.length - n; // chemin trop long : on garde la fin
  for (let i = 0; i < n; i++) {
    w.path[i * 2] = points[i + skip][0];
    w.path[i * 2 + 1] = points[i + skip][1];
  }
  w.pathLen = n;
  w.pathIdx = 0;
  w.tx = w.path[0];
  w.tz = w.path[1];
  w.hasTarget = n > 0;
  w.stuck = 0;
  w.leg = '';
}

function lastWaypoint(w) {
  return w.pathIdx >= w.pathLen - 1;
}

function nextWaypoint(w) {
  w.pathIdx++;
  w.tx = w.path[w.pathIdx * 2];
  w.tz = w.path[w.pathIdx * 2 + 1];
  w.stuck = 0;
  w.leg = '';
}

export function clearTarget(w) {
  w.hasTarget = false;
}

// S'arrêter net et se tourner vers un produit pour le scanner.
// Sans z (étagère du fond) : de dos. Avec z (produit posé ailleurs) : de dos s'il est plus loin
// que awayDepth en profondeur, sinon de face, tourné vers lui (de profil s'il est à côté).
export function faceProduct(w, x, z, awayDepth = 30) {
  w.hasTarget = false;
  w.vx = 0;
  w.vz = 0;
  if (x > w.x + 1) w.facing = 1;
  else if (x < w.x - 1) w.facing = -1;
  w.away = z === undefined ? true : z - w.z > awayDepth;
  if (z === undefined) {
    const dx = x - w.x;
    w.dir = Math.abs(dx) > 40 ? (dx > 0 ? 'NE' : 'NW') : 'N';
  } else {
    w.dir = directionFromVector(x - w.x, z - w.z, w.dir);
  }
}

// Aparté : le héros se tourne vers l'écran (vue de face, le pivot de la feuille se fait tout seul).
export function faceScreen(w) {
  w.away = false;
  w.dir = 'S';
}

function face(w, dx, dz, useHysteresis = true) {
  if (dx > FACE_THRESHOLD) w.facing = 1;
  else if (dx < -FACE_THRESHOLD) w.facing = -1;
  // De dos seulement en allant vers le fond ; de côté ou vers l'avant, on voit son visage.
  if (dz > FACE_THRESHOLD) w.away = true;
  else if (dz < -FACE_THRESHOLD || dx > FACE_THRESHOLD || dx < -FACE_THRESHOLD) w.away = false;
  w.dir = directionFromVector(dx, dz, w.dir, useHysteresis);
}

// Direction (en « effort » : profondeur divisée par depthFactor) ramenée sur un axe dessiné. axes : 8 ou 4.
// Avec une direction donnée (clavier, stick) : l'axe le plus proche, avec l'hystérésis des 8 directions.
function axisOfInput(w, ix, iz, axes) {
  if (axes === 4) {
    if (Math.abs(ix) >= Math.abs(iz)) return [Math.sign(ix), 0];
    return [0, Math.sign(iz)];
  }
  return DIR_UNIT[directionFromVector(ix, iz, w.dir, true)];
}

// Le segment (x0, z0) → (x1, z1) est-il praticable ? (échantillons tous les 6 px)
function clearLine(mask, x0, z0, x1, z1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 6));
  for (let i = 1; i <= n; i++) {
    if (!isWalkable(mask, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false;
  }
  return true;
}

// Trajet vers le point visé actuel, choisi une fois à son début (w.leg) parmi deux ordres possibles, le premier
// praticable ; sinon en ligne directe (le chemin, pathfinding.js, l'est toujours).
//  - 8 axes (héros) : 'ax' = le long de l'axe dominant puis en diagonale exacte ; 'd1' = diagonale puis ligne droite ;
//  - 4 axes (mamie) : 'x' = le long du rayon puis en profondeur ; 'z' = l'inverse (trajet en L).
// dx, ez : écart au point (ez en « effort » : profondeur ÷ depthFactor).
function planLeg(w, mask, dx, ez, axes, k) {
  const ax = Math.abs(dx);
  const az = Math.abs(ez);
  const sx = Math.sign(dx);
  const sz = Math.sign(ez);
  const ok = (cx, cz) => clearLine(mask, w.x, w.z, cx, cz) && clearLine(mask, cx, cz, w.tx, w.tz);
  if (Math.min(ax, az) < AXIS_MIN) return 'free';
  if (axes === 4) {
    if (ok(w.tx, w.z)) return 'x';
    if (ok(w.x, w.tz)) return 'z';
    return 'free';
  }
  const m = Math.min(ax, az);
  const straight = ax > az ? [w.x + sx * (ax - az), w.z] : [w.x, w.z + sz * (az - ax) * k];
  if (ok(straight[0], straight[1])) return 'ax';
  if (ok(w.x + sx * m, w.z + sz * m * k)) return 'd1';
  return 'free';
}

// Vers un point : axe à suivre (mx, mz) et axe montré (fx, fz) ; keep : garder l'image actuelle (petit reste).
// Trajet en L : la première branche s'arrête pile à l'aplomb du point (sans le dépasser ni revenir en arrière).
function alignLeg(w, mask, preDx, preDz) {
  if (w.leg === 'x' && preDx * (w.tx - w.x) < 0 && isWalkable(mask, w.tx, w.z)) {
    w.x = w.tx;
    w.vx = 0;
  } else if (w.leg === 'z' && preDz * (w.tz - w.z) < 0 && isWalkable(mask, w.x, w.tz)) {
    w.z = w.tz;
    w.vz = 0;
  }
}

const out = { mx: 0, mz: 0, fx: 0, fz: 0, keep: false };
function set(mx, mz, fx = mx, fz = mz, keep = false) {
  out.mx = mx;
  out.mz = mz;
  out.fx = fx;
  out.fz = fz;
  out.keep = keep;
  return out;
}
function axisToTarget(w, mask, dx, ez, ux, uz, axes, k) {
  const ax = Math.abs(dx);
  const az = Math.abs(ez);
  const sx = Math.sign(dx);
  const sz = Math.sign(ez);
  const dom = ax >= az ? [sx, 0] : [0, sz]; // axe dominant
  if (Math.max(ax, az) < AXIS_MIN) return set(ux, uz, dom[0], dom[1], w.moving); // presque arrivé
  if (!w.leg) w.leg = planLeg(w, mask, dx, ez, axes, k);
  switch (w.leg) {
    case 'x': // trajet en L, le long du rayon d'abord, jusqu'à l'aplomb exact du point (voir alignLeg)
      return ax >= 0.5 ? set(sx, 0) : set(0, sz);
    case 'z':
      return az >= 0.5 ? set(0, sz) : set(sx, 0);
    case 'ax': // ligne droite, puis diagonale engagée jusqu'au bout
      if (Math.abs(ax - az) > AXIS_MIN && Math.min(ax, az) >= 1) return set(dom[0], dom[1]);
      w.leg = 'diag';
    // fallthrough
    case 'diag':
      if (Math.min(ax, az) < 1) return set(ux, uz, 0, 0, true); // petit reste : sans changer d'image
      return set(sx * D, sz * D);
    case 'd1': // diagonale, puis ligne droite
      if (Math.min(ax, az) >= 1) return set(sx * D, sz * D);
      w.leg = 'tail';
    // fallthrough
    case 'tail':
      return set(dom[0], dom[1]);
    default: // 'free' : en ligne directe, avec l'image de l'axe dominant
      return set(ux, uz, dom[0], dom[1]);
  }
}

// Rapproche la vitesse de la vitesse voulue, avec accélération ou freinage limités.
function steer(w, wantX, wantZ, p, dt, s = 1) {
  const dx = wantX - w.vx;
  const dz = wantZ - w.vz;
  const len = Math.hypot(dx, dz);
  // On freine (lâcher, arrivée) avec le freinage, on accélère avec l'accélération.
  const braking = wantX * wantX + wantZ * wantZ < w.vx * w.vx + w.vz * w.vz;
  const maxDelta = (braking ? p.deceleration : p.acceleration) * s * dt;
  if (len <= maxDelta) {
    w.vx = wantX;
    w.vz = wantZ;
  } else {
    w.vx += (dx / len) * maxDelta;
    w.vz += (dz / len) * maxDelta;
  }
}

// Avance d'un pas en tenant compte des obstacles. Renvoie false si complètement bloqué.
function moveWithCollisions(w, mask, dt) {
  const nx = w.x + w.vx * dt;
  const nz = w.z + w.vz * dt;
  // Si l'on se trouve déjà hors zone (réglage de lieu erroné), on laisse sortir.
  if (isWalkable(mask, nx, nz) || !isWalkable(mask, w.x, w.z)) {
    w.x = nx;
    w.z = nz;
    return true;
  }
  // Glisse le long de l'obstacle : on garde l'axe qui passe encore.
  if (w.vx !== 0 && isWalkable(mask, nx, w.z)) {
    w.x = nx;
    w.vz = 0;
    return true;
  }
  if (w.vz !== 0 && isWalkable(mask, w.x, nz)) {
    w.z = nz;
    w.vx = 0;
    return true;
  }
  w.vx = 0;
  w.vz = 0;
  return false;
}

// Un pas de logique. `input` : { moveX, moveZ } entre -1 et 1 (moveZ > 0 = vers le fond).
// `p` : réglages de marche (config.walk).
// `speedScale` : échelle de perspective (scaleAt), pour garder la même vitesse perçue et la même
// cadence de pas au fond comme devant (1 par défaut).
export function stepWalker(w, input, mask, p, dt, speedScale = 1, smoothTurns = true) {
  w.prevX = w.x;
  w.prevZ = w.z;

  const s = Math.max(0.2, speedScale);
  const maxSpeed = p.maxSpeed * s;
  const decel = p.deceleration * s;
  const axes = p.followDrawing ? (p.axes ?? 8) : 0;
  const ix = input.moveX;
  const iz = input.moveZ;
  let wantX = 0;
  let wantZ = 0;

  if (ix !== 0 || iz !== 0) {
    // Une direction donnée annule le point visé.
    w.hasTarget = false;
    const len = Math.hypot(ix, iz);
    const k = len > 1 ? 1 / len : 1;
    let mx = ix * k;
    let mz = iz * k;
    if (axes) {
      const [ax, az] = axisOfInput(w, ix, iz, axes);
      const m = Math.min(1, len);
      mx = ax * m;
      mz = az * m;
    }
    wantX = mx * maxSpeed;
    wantZ = mz * maxSpeed * p.depthFactor;
    face(w, mx, mz, smoothTurns);
  } else if (w.hasTarget) {
    // Point intermédiaire atteint : on enchaîne sur le suivant sans s'arrêter.
    // En trajet qui suit le dessin, seulement si la suite est dégagée d'ici (sinon, près du coin d'un meuble, il visait
    // déjà le point d'après, derrière le coin, et butait contre le meuble, séance 110) : il finit d'abord d'aller au point.
    while (
      !lastWaypoint(w) && Math.hypot(w.tx - w.x, w.tz - w.z) <= WAYPOINT_RADIUS
      && (!axes || clearLine(mask, w.x, w.z, w.path[w.pathIdx * 2 + 2], w.path[w.pathIdx * 2 + 3]))
    ) nextWaypoint(w);
    // On mesure la distance « en effort » : la profondeur coûte plus cher si depthFactor < 1.
    const dx = w.tx - w.x;
    const ez = (w.tz - w.z) / p.depthFactor;
    const dist = Math.hypot(dx, ez);
    if (dist <= p.arrivalRadius && lastWaypoint(w)) {
      // Arrivé : on se pose sur le point, sans glisser au-delà.
      w.hasTarget = false;
      if (isWalkable(mask, w.tx, w.tz)) {
        w.x = w.tx;
        w.z = w.tz;
      }
      w.vx = 0;
      w.vz = 0;
      w.moving = w.x !== w.prevX || w.z !== w.prevZ;
      w.distance += Math.hypot(w.x - w.prevX, w.z - w.prevZ) / s;
      return;
    } else {
      // Ralentit en approchant de l'arrivée pour s'arrêter pile, sans dépasser.
      const speed = lastWaypoint(w) ? Math.min(maxSpeed, Math.sqrt(2 * decel * dist)) : maxSpeed;
      const ux = dx / dist;
      const uz = ez / dist;
      if (axes) {
        const a = axisToTarget(w, mask, dx, ez, ux, uz, axes, p.depthFactor);
        wantX = a.mx * speed;
        wantZ = a.mz * speed * p.depthFactor;
        if (!a.keep) face(w, a.fx, a.fz, smoothTurns);
      } else {
        wantX = ux * speed;
        wantZ = uz * speed * p.depthFactor;
        face(w, ux, uz, smoothTurns);
      }
    }
  }

  if (axes && (wantX !== 0 || wantZ !== 0)) {
    // Suivre le dessin jusque dans les virages : la vitesse garde seulement sa part dans le nouvel axe (pas de virage
    // arrondi, où le pied glisserait de biais) ; la feuille se retourne à l'angle.
    const wl = Math.hypot(wantX, wantZ);
    const along = Math.max(0, (w.vx * wantX + w.vz * wantZ) / wl);
    w.vx = (wantX / wl) * along;
    w.vz = (wantZ / wl) * along;
  }
  steer(w, wantX, wantZ, p, dt, s);

  if (w.hasTarget && lastWaypoint(w)) {
    // Ne pas dépasser l'arrivée dans ce pas.
    const stepLen = Math.hypot(w.vx, w.vz) * dt;
    const remaining = Math.hypot(w.tx - w.x, w.tz - w.z);
    if (stepLen >= remaining && isWalkable(mask, w.tx, w.tz)) {
      w.x = w.tx;
      w.z = w.tz;
      w.vx = 0;
      w.vz = 0;
      w.hasTarget = false;
      w.moving = true;
      w.distance += Math.hypot(w.x - w.prevX, w.z - w.prevZ) / s;
      return;
    }
  }

  // Distance restante : en trajet qui suit le dessin, horizontale + profondeur (sur la petite branche d'un L, la
  // distance en ligne droite ne baisse presque plus et elle se croyait bloquée, séance 110).
  const remain = axes ? () => Math.abs(w.tx - w.x) + Math.abs(w.tz - w.z) : () => Math.hypot(w.tx - w.x, w.tz - w.z);
  const before = w.hasTarget ? remain() : 0;
  const preDx = w.tx - w.x;
  const preDz = w.tz - w.z;
  const free = moveWithCollisions(w, mask, dt);
  if (axes && w.hasTarget) alignLeg(w, mask, preDx, preDz);

  if (w.hasTarget) {
    const after = remain();
    // Bloqué contre un obstacle ou ne s'approche plus : on s'arrête là.
    w.stuck = !free || before - after < 0.01 ? w.stuck + 1 : 0;
    if (!free || w.stuck >= STUCK_STEPS) {
      w.hasTarget = false;
      w.vx = 0;
      w.vz = 0;
    }
  }

  w.moving = w.x !== w.prevX || w.z !== w.prevZ;
  if (w.moving) w.distance += Math.hypot(w.x - w.prevX, w.z - w.prevZ) / s;
}
