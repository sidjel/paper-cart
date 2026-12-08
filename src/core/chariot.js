// Le chariot (A8) : logique pure (8 directions, séance 117).
// - il est **poussé** par le héros, devant lui, orienté dans les 8 directions de marche
//   (E, NE, N, NW, W, SW, S, SE) ; en tournant, son angle pivote progressivement autour du héros
//   en passant par les vues intermédiaires (ex. E → SE → S → SW → W au demi-tour) ;
// - il est **lourd** : le héros pousse plus lentement, démarre et freine moins vite (pushWalk) ;
// - il **bute** contre le décor : le héros ne peut pas l'enfoncer dans une étagère (bump) ;
// - **lâché**, il reste là ; **poussé**, il passe les portes avec le héros (arrive) ;
// - panier ou chariot, jamais les deux (core/gear.js).

import { isWalkable } from './walkmask.js';
import { directionFromVector } from './direction.js';
import { createPaperTurn, stepPaperTurn } from './paperTurn.js';

const DEFAULT_TURN = { flipOnFrontBack: true, flipAllDirs: true, flipDuration: 0.18, turnFlipDuration: 0.13 };

const SECTORS = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
const SECTOR_STEP = Math.PI / 4;
export const DIR_ANGLE = {
  E: 0,
  NE: Math.PI / 4,
  N: Math.PI / 2,
  NW: (3 * Math.PI) / 4,
  W: Math.PI,
  SW: (-3 * Math.PI) / 4,
  S: -Math.PI / 2,
  SE: -Math.PI / 4,
};

function wrapAngle(a) {
  let r = Math.atan2(Math.sin(a), Math.cos(a));
  if (Math.abs(r + Math.PI) < 1e-9) r = Math.PI; // normalise -π en +π pour W
  return r;
}

function cleanUnit(v) {
  if (Math.abs(v) < 1e-6) return 0;
  if (v > 1 - 1e-6) return 1;
  if (v < -1 + 1e-6) return -1;
  return v;
}

// Direction (parmi 8) correspondant à un angle continu en radians (0 = E, +π/2 = N, -π/2 = S).
function dirFromAngle(angle) {
  const idx = ((Math.round(angle / SECTOR_STEP) % 8) + 8) % 8;
  return SECTORS[idx];
}

// Écart angulaire signé le plus court (en radians, dans [-π, +π]) de `from` vers `to`.
// Pour un demi-tour franc E ↔ W, privilégie le passage par devant (S, côté caméra) plutôt que par le fond.
function shortestAngleDiff(from, to, preferSign = -1) {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  if (Math.abs(Math.abs(diff) - Math.PI) < 1e-4) {
    if (Math.cos(from) > 0.99 && Math.cos(to) < -0.99) return -Math.PI; // E → SE → S → SW → W
    if (Math.cos(from) < -0.99 && Math.cos(to) > 0.99) return Math.PI; // W → SW → S → SE → E
    return (preferSign >= 0 ? 1 : -1) * Math.PI;
  }
  return diff;
}

// Distance en profondeur (z) entre le héros et le chariot en poussant vers le fond / vers l'écran.
function chariotOffsetZ(p) {
  return p.depthOffset ?? Math.round(p.offset * 0.34);
}

function chariotFrontZ(p, oz) {
  if (p.depthFront !== undefined) return p.depthFront;
  return p.offset > 0 ? Math.min(12, p.front * (oz / p.offset)) : p.front;
}

function heroDir(hero) {
  if (hero.dir && DIR_ANGLE[hero.dir] !== undefined) return hero.dir;
  return hero.facing < 0 ? 'W' : 'E';
}

// place : id du lieu où il se trouve.
export function createChariot(place, x, z, dir = 'E') {
  const angle = DIR_ANGLE[dir] ?? 0;
  const side = cleanUnit(Math.cos(angle));
  const initDir = dirFromAngle(angle);
  return {
    place, x, z,
    prevX: x, prevZ: z,
    dir: initDir,
    turn: createPaperTurn(initDir), // retournement feuille de papier (même logique que le héros, core/paperTurn.js)
    angle, prevAngle: angle, // angle continu (rad) pour glisser autour du héros en tournant
    side, prevSide: side, // cos(angle) : -1 (gauche) à +1 (droite), 0 (face/dos)
    pushed: false,
    turning: false, // en cours de pivotement
    bumped: false, // il bute en ce moment
    bumps: 0, // chocs récents (pour le haut-parleur)
    bumpAge: 0, // temps depuis le premier de ces chocs (s)
    impact: 0, // vitesse du héros au dernier pas (px/s) : l'élan
  };
}

// Le héros prend le chariot : il se tourne vers lui et le pousse.
export function pushChariot(c, hero) {
  c.pushed = true;
  const dx = c.x - hero.x;
  const dz = c.z - hero.z;
  if (hero.dir !== undefined) {
    if (Math.hypot(dx, dz) > 1) {
      const dir = directionFromVector(dx, dz, hero.dir, false);
      hero.dir = dir;
      if (Math.abs(dx) > 1) hero.facing = dx >= 0 ? 1 : -1;
      hero.away = dir === 'N' || dir === 'NE' || dir === 'NW';
    }
    c.dir = heroDir(hero);
  } else {
    hero.facing = dx >= 0 ? 1 : -1;
    c.dir = hero.facing < 0 ? 'W' : 'E';
  }
  c.angle = c.prevAngle = DIR_ANGLE[c.dir] ?? 0;
  c.side = c.prevSide = cleanUnit(Math.cos(c.angle));
  c.turn = createPaperTurn(c.dir);
  c.turning = false;
}

export function releaseChariot(c) {
  c.pushed = false;
  c.turning = false;
}

// Assez près pour le prendre ou le lâcher ? range : px du monde.
export function nearChariot(c, hero, place, range) {
  return c.place === place && Math.hypot(c.x - hero.x, (c.z - hero.z) * 1.5) <= range;
}

// Le héros arrive dans un autre lieu : poussé, le chariot arrive avec lui, devant lui.
export function arriveChariot(c, place, hero, p) {
  if (!c.pushed) return;
  c.place = place;
  const dir = heroDir(hero);
  const ang = DIR_ANGLE[dir];
  const oz = chariotOffsetZ(p);
  c.dir = dir;
  c.angle = c.prevAngle = ang;
  c.side = c.prevSide = cleanUnit(Math.cos(ang));
  c.turn = createPaperTurn(dir);
  c.turning = false;
  c.x = c.prevX = hero.x + cleanUnit(Math.cos(ang)) * p.offset;
  c.z = c.prevZ = hero.z + cleanUnit(Math.sin(ang)) * oz;
}

// Réglages de marche du héros qui pousse (objet réutilisé : rien n'est créé à chaque pas).
// walk : config.walk ; p : config.chariot.
const pushed = {};
export function pushWalk(walk, p) {
  Object.assign(pushed, walk);
  pushed.maxSpeed = walk.maxSpeed * p.speed;
  pushed.acceleration = walk.acceleration * p.weight;
  pushed.deceleration = walk.deceleration * p.weight;
  return pushed;
}

// Après le pas du héros : si l'avant du chariot (p.front devant son milieu, dans la direction où
// le héros pousse) entrerait dans le décor, le héros recule d'autant (le chariot bute).
// Renvoie true s'il a buté. prevX, prevZ : position du héros avant son pas.
export function bump(c, hero, mask, p) {
  if (!c.pushed) return false;
  c.impact = Math.hypot(hero.vx ?? 0, hero.vz ?? 0);
  const ang = DIR_ANGLE[heroDir(hero)];
  const ux = cleanUnit(Math.cos(ang));
  const uz = cleanUnit(Math.sin(ang));
  const oz = chariotOffsetZ(p);
  const frontZ = chariotFrontZ(p, oz);
  const reachX = p.offset + p.front;
  const reachZ = oz + frontZ;
  const front = (x, z) => isWalkable(mask, x + ux * reachX, z + uz * reachZ);
  if (front(hero.x, hero.z)) return false;
  if (front(hero.prevX, hero.z)) {
    hero.x = hero.prevX; // glisse en profondeur
    hero.vx = 0;
  } else if (front(hero.x, hero.prevZ)) {
    hero.z = hero.prevZ; // glisse de côté
    if ('vz' in hero) hero.vz = 0;
  } else if (ux !== 0 && uz !== 0 && hero.x !== hero.prevX && isWalkable(mask, hero.x + ux * reachX, hero.prevZ)) {
    hero.z = hero.prevZ; // en diagonale contre un mur du fond/devant : glisse le long de l'axe libre
    if ('vz' in hero) hero.vz = 0;
  } else if (ux !== 0 && uz !== 0 && hero.z !== hero.prevZ && isWalkable(mask, hero.prevX, hero.z + uz * reachZ)) {
    hero.x = hero.prevX; // en diagonale contre un coin d'obstacle : glisse en profondeur
    hero.vx = 0;
  } else {
    hero.x = hero.prevX;
    hero.z = hero.prevZ;
    hero.vx = 0;
    if ('vz' in hero) hero.vz = 0;
  }
  return true;
}

// Après bump : compte les chocs (un choc = il se met à buter). Renvoie 'cogne' quand il y en a eu
// p.bumpCount en moins de p.bumpWindow secondes (le haut-parleur s'en mêle), sinon ''.
export function noteBump(c, bumped, p, dt) {
  c.bumpAge += dt;
  if (c.bumpAge > p.bumpWindow) c.bumps = 0;
  const hit = bumped && !c.bumped;
  c.bumped = bumped;
  if (!hit) return '';
  if (c.bumps === 0) c.bumpAge = 0;
  c.bumps++;
  if (c.bumps < p.bumpCount) return '';
  c.bumps = 0;
  return 'cogne';
}

// La roue folle (choix 6A de l'auteur, séance 75) : poussé en marchant de côté, le chariot tire
// légèrement vers le fond ; le joueur corrige. p.drift : px/s à pleine vitesse (0 = roue réparée).
// maxSpeed : vitesse du héros qui pousse. Ne fait jamais sortir de la zone de marche.
export function wheelDrift(c, hero, mask, p, maxSpeed, dt) {
  if (!c.pushed || p.drift <= 0 || maxSpeed <= 0) return;
  const k = Math.min(1, Math.abs(hero.vx) / maxSpeed);
  if (k < 0.1) return;
  const z = hero.z + p.drift * k * dt;
  const cx = hero.x + cleanUnit(Math.cos(c.angle)) * p.offset;
  const cz = z + cleanUnit(Math.sin(c.angle)) * chariotOffsetZ(p);
  if (isWalkable(mask, hero.x, z) && isWalkable(mask, cx, cz)) hero.z = z;
}

const turnDurations = { flip: 0, turn: 0 };

// Un pas de jeu. p : { offset (distance devant le héros, px), depthOffset (en z), flipTime (durée d'un 180°, s) }.
// turnSettings : réglages partagés du retournement papier (config.character).
// Renvoie 'tourne' quand il commence un virage franc (≥ 90°, le grincement), sinon ''.
export function stepChariot(c, hero, p, dt, reduceMotion = false, turnSettings = DEFAULT_TURN) {
  c.prevX = c.x;
  c.prevZ = c.z;
  c.prevSide = c.side;
  c.prevAngle = c.angle;
  if (!c.pushed) return '';
  let event = '';
  const wantDir = heroDir(hero);
  const wantAngle = DIR_ANGLE[wantDir];
  const diff = shortestAngleDiff(c.angle, wantAngle, hero.facing >= 0 ? -1 : 1);
  if (Math.abs(diff) > 1e-4) {
    if (!c.turning && Math.abs(diff) >= Math.PI / 2 - 0.01) event = 'tourne';
    c.turning = true;
    const flipTime = reduceMotion ? 0 : p.flipTime;
    const maxStep = flipTime > 0 ? (Math.PI * dt) / flipTime : Math.PI;
    if (Math.abs(diff) <= maxStep) {
      c.angle = wantAngle;
      c.turning = false;
    } else {
      c.angle = wrapAngle(c.angle + Math.sign(diff) * maxStep);
    }
  } else {
    c.angle = wantAngle;
    c.turning = false;
  }
  // Retournement feuille de papier (même moteur que le héros et la mamie : core/paperTurn.js).
  const ts = turnSettings ?? DEFAULT_TURN;
  const flipDur = p.flipTime > 0 ? p.flipTime : 0;
  turnDurations.flip = flipDur;
  turnDurations.turn = flipDur > 0 ? Math.min(flipDur, ts.turnFlipDuration ?? 0.13) : 0;
  stepPaperTurn(c.turn, wantDir, dt, ts, reduceMotion, turnDurations);
  c.dir = c.turn.shownDir;
  const ux = cleanUnit(Math.cos(c.angle));
  const uz = cleanUnit(Math.sin(c.angle));
  c.side = ux;
  c.x = hero.x + ux * p.offset;
  c.z = hero.z + uz * chariotOffsetZ(p);
  return event;
}

// Scanner loin du chariot (choix de l'auteur, séance 76) : au plus un rayon d'écart, c'est-à-dire dans la
// même pièce ou dans une pièce voisine (une sortie y mène). exits : sorties du lieu où est le héros.
export function chariotInReach(c, place, exits) {
  if (!c || c.place === place) return true;
  return exits.some((e) => e.to === c.place);
}
