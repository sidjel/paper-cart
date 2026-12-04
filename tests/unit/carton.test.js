import { describe, it, expect } from 'vitest';
import { createCarton, nearCarton, stepCarton, holdProgress, settleCarton, rollPose } from '../../src/core/carton.js';

const P = { holdTime: 0.6, decay: 2, openTime: 0.4, hopTime: 0.5, floatLift: 75, floatBob: 5 };
const DT = 1 / 60;
const run = (c, near, holding, secs, events = []) => {
  for (let t = 0; t < secs - 1e-9; t += DT) {
    const e = stepCarton(c, near, holding, P, DT);
    if (e) events.push(e);
  }
  return events;
};

describe('carton qui s’ouvre (rayon 2, séance 113)', () => {
  it('devant le carton : il faut maintenir le bouton un moment ; la jauge se remplit, puis il s’ouvre', () => {
    const c = createCarton();
    const events = run(c, true, true, 0.5);
    expect(c.open).toBe(false);
    expect(events).toEqual(['effort']);
    expect(holdProgress(c, P)).toBeGreaterThan(0.8);
    run(c, true, true, 0.15, events);
    expect(c.open).toBe(true);
    expect(events).toEqual(['effort', 'ouvert']);
    expect(holdProgress(c, P)).toBe(0);
  });

  it('un simple appui ne suffit pas ; relâché, la jauge redescend ; loin du carton, rien', () => {
    const c = createCarton();
    run(c, true, true, 0.1);
    run(c, true, false, 1);
    expect(c.hold).toBe(0);
    expect(c.open).toBe(false);
    run(c, false, true, 3);
    expect(c.open).toBe(false);
  });

  it('le geste qui ouvre ne prend pas le rouleau : prenable seulement ouverture finie et bouton relâché', () => {
    const c = createCarton();
    run(c, true, true, 0.7);
    const events = run(c, true, true, 1); // toujours maintenu, ouverture finie
    expect(c.anim).toBe(1);
    expect(events).toEqual([]);
    expect(c.freed).toBe(false);
    expect(run(c, true, false, DT)).toEqual(['libre']);
    expect(run(c, true, true, 1)).toEqual([]); // ouvert, il le reste
    expect(c.open).toBe(true);
  });

  it('relâché pendant l’ouverture : libre seulement à la fin des rabats', () => {
    const c = createCarton();
    run(c, true, true, 0.62);
    expect(c.open).toBe(true);
    expect(run(c, true, false, 0.2)).toEqual([]);
    expect(run(c, true, false, 0.3)).toEqual(['libre']);
  });

  it('à portée : au seuil de la Réserve, devant le carton ou un peu de côté ; trop loin ou trop en avant, non', () => {
    const at = [2120, 312]; // sous l'arche, plus loin que le sol où l'on marche (z ≤ 276)
    const reach = [170, 80];
    expect(nearCarton(at, { x: 2170, z: 262 }, reach)).toBe(true); // arrivé du rayon 1, tout droit
    expect(nearCarton(at, { x: 2230, z: 262 }, reach)).toBe(true); // un peu à droite
    expect(nearCarton(at, { x: 1970, z: 262 }, reach)).toBe(true); // à gauche
    expect(nearCarton(at, { x: 2300, z: 262 }, reach)).toBe(false);
    expect(nearCarton(at, { x: 2170, z: 200 }, reach)).toBe(false);
  });

  it('en revenant dans le lieu : ouvert reste ouvert, sans rejouer l’ouverture ni l’envol ; fermé, jauge vide', () => {
    const open = { open: true, hold: 0, anim: 0.3, freed: false, float: 0 };
    settleCarton(open, P);
    expect(open).toMatchObject({ anim: 1, freed: true, float: P.hopTime });
    expect(rollPose(open.float, P, false)).toEqual({ lift: P.floatLift, scale: 1, spin: 0 });
    const closed = { open: false, hold: 0.4, anim: 0, freed: false, float: 0 };
    settleCarton(closed, P);
    expect(closed.hold).toBe(0);
  });

  it('le rouleau libéré jaillit du fond du carton en tournant, dépasse un peu, puis flotte au-dessus', () => {
    const c = createCarton();
    run(c, true, true, 0.62);
    run(c, true, false, 0.4); // fin de l’ouverture : libre
    expect(c.freed).toBe(true);
    const start = rollPose(0, P, false);
    expect(start.lift).toBeCloseTo(0.4 * P.floatLift);
    expect(start.scale).toBeLessThan(0.5);
    expect(start.spin).toBe(360);
    const lifts = [];
    for (let t = 0; t <= P.hopTime; t += 0.01) lifts.push(rollPose(t, P, false).lift);
    expect(Math.max(...lifts)).toBeGreaterThan(P.floatLift); // dépasse un peu
    expect(rollPose(P.hopTime, P, false)).toEqual({ lift: P.floatLift, scale: 1, spin: 0 }); // posé, sans saut
    const bob = [];
    for (let t = P.hopTime; t < P.hopTime + 3; t += 0.05) bob.push(rollPose(t, P, false).lift);
    expect(Math.max(...bob)).toBeCloseTo(P.floatLift + P.floatBob, 0);
    expect(Math.min(...bob)).toBeCloseTo(P.floatLift - P.floatBob, 0);
    const f = c.float;
    run(c, true, false, 0.5);
    expect(c.float).toBeCloseTo(f + 0.5); // le temps de jeu fait flotter (figé en pause)
  });

  it('« réduire les animations » : le rouleau est immobile au-dessus du carton', () => {
    for (const t of [0, 0.2, 3]) expect(rollPose(t, P, true)).toEqual({ lift: P.floatLift, scale: 1, spin: 0 });
  });
});
