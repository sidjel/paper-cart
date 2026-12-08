import { describe, it, expect } from 'vitest';
import {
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
  chariotInReach,
  DIR_ANGLE,
} from '../../src/core/chariot.js';
import { compileMask } from '../../src/core/walkmask.js';

const P = { offset: 120, depthOffset: 70, front: 0, flipTime: 0.25, speed: 0.8, weight: 0.4 };
const DT = 1 / 60;

describe('chariot poussé (A8, 8 directions)', () => {
  it('pris, il passe devant le héros, du côté où il regarde ; lâché, il ne bouge plus', () => {
    const c = createChariot('rayon', 220, 50);
    const hero = { x: 100, z: 50, facing: -1 };
    pushChariot(c, hero);
    expect(hero.facing).toBe(1); // il se tourne vers le chariot
    expect(c.dir).toBe('E');
    hero.x = 150;
    stepChariot(c, hero, P, DT);
    expect([c.x, c.z]).toEqual([270, 50]);
    releaseChariot(c);
    hero.x = 400;
    stepChariot(c, hero, P, DT);
    expect(c.x).toBe(270);
  });

  it('demi-tour E → W : effet feuille de papier (fromDir E → toDir W, bascule à mi-course), glisse devant le héros et grince une fois', () => {
    const c = createChariot('rayon', 220, 50);
    const hero = { x: 100, z: 50, facing: 1, dir: 'E' };
    pushChariot(c, hero);
    hero.facing = -1;
    hero.dir = 'W';
    const events = [];
    const sides = [];
    let sawFlip = false;
    let firstHalfDir = '';
    for (let t = 0; t < 0.4; t += DT) {
      events.push(stepChariot(c, hero, P, DT));
      sides.push(c.side);
      if (c.turn.p >= 0) {
        sawFlip = true;
        if (c.turn.p < 0.5 && !firstHalfDir) firstHalfDir = c.turn.shownDir;
      }
    }
    expect(events.filter((e) => e === 'tourne')).toHaveLength(1);
    expect(sides.some((s) => Math.abs(s) < 0.2)).toBe(true);
    expect(sawFlip).toBe(true);
    expect(firstHalfDir).toBe('E');
    expect(c.turn.p).toBe(-1);
    expect(c.side).toBe(-1);
    expect(c.dir).toBe('W');
    expect(c.x).toBe(100 - P.offset);
    expect(c.z).toBe(50);
  });

  it('s’oriente dans chacune des 8 directions devant le héros (profil, face, dos et 3/4)', () => {
    const c = createChariot('rayon', 220, 50);
    const hero = { x: 100, z: 50, facing: 1, dir: 'E' };
    pushChariot(c, hero);
    for (const dir of ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE']) {
      hero.dir = dir;
      stepChariot(c, hero, { ...P, flipTime: 0 }, DT);
      expect(c.dir).toBe(dir);
      const ang = DIR_ANGLE[dir];
      expect(c.x).toBeCloseTo(hero.x + Math.cos(ang) * P.offset, 4);
      expect(c.z).toBeCloseTo(hero.z + Math.sin(ang) * P.depthOffset, 4);
    }
    // En poussant vers l'écran (S), le chariot est plus proche de la caméra (z < hero.z) ; vers le fond (N), plus loin.
    hero.dir = 'S';
    stepChariot(c, hero, { ...P, flipTime: 0 }, DT);
    expect(c.z).toBeLessThan(hero.z);
    hero.dir = 'N';
    stepChariot(c, hero, { ...P, flipTime: 0 }, DT);
    expect(c.z).toBeGreaterThan(hero.z);
  });

  it('réduire les animations : pivot instantané vers la nouvelle direction', () => {
    const c = createChariot('rayon', 220, 50);
    const hero = { x: 100, z: 50, facing: 1, dir: 'E' };
    pushChariot(c, hero);
    hero.dir = 'NW';
    stepChariot(c, hero, P, DT, true);
    expect(c.dir).toBe('NW');
    expect(c.turning).toBe(false);
  });

  it('virage à 45° / 90° : déclenche aussi le retournement feuille de papier comme le héros', () => {
    const c = createChariot('rayon', 220, 50);
    const hero = { x: 100, z: 50, facing: 1, dir: 'E' };
    pushChariot(c, hero);
    hero.dir = 'SE';
    stepChariot(c, hero, P, DT);
    expect(c.turn.p).toBeGreaterThanOrEqual(0);
    expect(c.turn.fromDir).toBe('E');
    expect(c.turn.toDir).toBe('SE');
    expect(c.turn.angle).toBe(45);
    for (let i = 0; i < 15; i++) stepChariot(c, hero, P, DT);
    expect(c.turn.p).toBe(-1);
    expect(c.dir).toBe('SE');
  });

  it('lourd : le héros pousse moins vite, démarre et freine plus lentement', () => {
    const walk = { maxSpeed: 500, acceleration: 10000, deceleration: 12000, depthFactor: 0.8 };
    const w = pushWalk(walk, P);
    expect(w.maxSpeed).toBe(400);
    expect(w.acceleration).toBe(4000);
    expect(w.deceleration).toBe(4800);
    expect(w.depthFactor).toBe(0.8);
    expect(walk.maxSpeed).toBe(500); // les réglages de marche ne changent pas
  });

  it('il bute contre le décor : en largeur (E) comme en profondeur (N)', () => {
    const mask = compileMask({ area: [[0, 0], [500, 0], [500, 300], [0, 300]], obstacles: [] });
    const c = createChariot('rayon', 420, 50);
    const hero = { x: 300, z: 50, facing: 1, prevX: 300, prevZ: 50, vx: 300, vz: 0 };
    pushChariot(c, hero);
    hero.x = 390; // le chariot serait à 510, hors de la zone
    expect(bump(c, hero, mask, P)).toBe(true);
    expect(hero.x).toBe(300);
    expect(hero.vx).toBe(0);
    hero.x = 350;
    hero.prevX = 350;
    expect(bump(c, hero, mask, P)).toBe(false);

    // En profondeur (N) : le chariot devant le héros (z + 70) bute contre le fond (z = 300).
    hero.dir = 'N';
    hero.z = 250;
    hero.prevZ = 220;
    hero.vz = 200;
    expect(bump(c, hero, mask, P)).toBe(true);
    expect(hero.z).toBe(220);
    expect(hero.vz).toBe(0);
  });

  it('fine feuille de papier : passe dans le couloir étroit (106 px) entre le rayon et un présentoir bleu', () => {
    const mask = compileMask({
      area: [[0, -200], [1200, -200], [1200, 276], [0, 276]],
      obstacles: [{ name: 'Présentoir bleu', points: [[622, 110], [878, 110], [878, 170], [622, 170]] }],
    });
    const paper = { offset: 125, depthOffset: 42, front: 35, depthFront: 10, flipTime: 0.3, speed: 0.8, weight: 0.35 };
    const c = createChariot('rayon', 625, 180);
    const hero = { x: 500, z: 220, prevX: 490, prevZ: 215, facing: 1, dir: 'N', vx: 0, vz: 200 };
    pushChariot(c, hero);
    // En montant face au rayon (N), le héros atteint z = 220 (> 170, bien derrière le présentoir bleu).
    hero.dir = 'N';
    expect(bump(c, hero, mask, paper)).toBe(false);
    // Puis en poussant vers la droite (E) derrière le présentoir bleu (x = 750, z = 220), il passe sans bloquer.
    hero.dir = 'E';
    hero.x = 750;
    hero.prevX = 740;
    hero.prevZ = 220;
    expect(bump(c, hero, mask, paper)).toBe(false);
    // En diagonale (NE) contre le mur du fond (z = 255), il glisse le long du rayon au lieu de se figer.
    hero.dir = 'NE';
    hero.x = 760;
    hero.prevX = 750;
    hero.z = 260;
    hero.prevZ = 255;
    hero.vx = 200;
    hero.vz = 200;
    expect(bump(c, hero, mask, paper)).toBe(true);
    expect(hero.x).toBe(760);
    expect(hero.z).toBe(255);
  });

  it('poussé, il passe la porte avec le héros ; lâché, il reste dans sa pièce', () => {
    const c = createChariot('rayon', 220, 50);
    const hero = { x: 100, z: 50, facing: 1 };
    expect(nearChariot(c, hero, 'rayon', 150)).toBe(true);
    expect(nearChariot(c, hero, 'hall', 150)).toBe(false);
    pushChariot(c, hero);
    arriveChariot(c, 'hall', { x: 600, z: 80, facing: -1 }, P);
    expect([c.place, c.x, c.z, c.side, c.dir]).toEqual(['hall', 480, 80, -1, 'W']);
    arriveChariot(c, 'rayon-2', { x: 400, z: 40, facing: 1, dir: 'N' }, P);
    expect([c.place, c.x, c.z, c.dir]).toEqual(['rayon-2', 400, 110, 'N']);
    releaseChariot(c);
    arriveChariot(c, 'rayon', { x: 100, z: 50, facing: 1 }, P);
    expect(c.place).toBe('rayon-2');
  });

  it('prendre un chariot garé au nord oriente le héros et le chariot vers le nord', () => {
    const c = createChariot('rayon', 200, 140, 'E');
    const hero = { x: 200, z: 60, facing: 1, away: false, dir: 'E' };
    pushChariot(c, hero);
    expect(hero.dir).toBe('N');
    expect(hero.away).toBe(true);
    expect(c.dir).toBe('N');
  });

  it('cogner trois fois en peu de temps fait réagir le haut-parleur (une fois)', () => {
    const c = createChariot('rayon', 0, 0);
    const p = { bumpCount: 3, bumpWindow: 4 };
    const events = [];
    for (let k = 0; k < 3; k++) {
      events.push(noteBump(c, true, p, 0.1), noteBump(c, true, p, 0.1), noteBump(c, false, p, 0.3));
    }
    expect(events.filter((e) => e === 'cogne')).toHaveLength(1);
    // Trop espacés : rien.
    const slow = createChariot('rayon', 0, 0);
    const ev2 = [];
    for (let k = 0; k < 3; k++) ev2.push(noteBump(slow, true, p, 0.1), noteBump(slow, false, p, 3));
    expect(ev2).not.toContain('cogne');
  });

  it('la roue folle tire vers le fond quand il pousse de côté ; rien à l’arrêt, rien si elle est réparée', () => {
    const mask = compileMask({ area: [[0, 0], [1000, 0], [1000, 300], [0, 300]], obstacles: [] });
    const c = createChariot('rayon', 220, 50);
    const hero = { x: 100, z: 50, facing: 1, vx: 400 };
    pushChariot(c, hero);
    wheelDrift(c, hero, mask, { drift: 20, offset: 120 }, 400, 1);
    expect(hero.z).toBeCloseTo(70);
    hero.vx = 0;
    wheelDrift(c, hero, mask, { drift: 20, offset: 120 }, 400, 1);
    expect(hero.z).toBeCloseTo(70);
    hero.vx = 400;
    wheelDrift(c, hero, mask, { drift: 0, offset: 120 }, 400, 1);
    expect(hero.z).toBeCloseTo(70);
    hero.z = 295; // au bord de la zone : la roue ne l'en fait pas sortir
    wheelDrift(c, hero, mask, { drift: 20, offset: 120 }, 400, 1);
    expect(hero.z).toBe(295);
  });

  it('scanner loin du chariot : au plus un rayon d’écart (même pièce ou pièce voisine)', () => {
    const c = createChariot('rayon-2', 0, 0);
    expect(chariotInReach(c, 'rayon-2', [])).toBe(true);
    expect(chariotInReach(c, 'rayon-essai', [{ to: 'accueil' }, { to: 'rayon-2' }])).toBe(true);
    expect(chariotInReach(c, 'accueil', [{ to: 'rayon-essai' }])).toBe(false);
    expect(chariotInReach(null, 'accueil', [])).toBe(true); // pas de chariot : pas de limite
  });
});
