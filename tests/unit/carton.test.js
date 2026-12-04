import { describe, it, expect } from 'vitest';
import { createCarton, nearCarton, stepCarton, holdProgress, settleCarton } from '../../src/core/carton.js';

const P = { holdTime: 0.6, decay: 2, openTime: 0.4 };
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

  it('à portée : à côté du carton, à sa profondeur (ou tout contre lui) ; trop loin ou trop en avant, non', () => {
    const at = [2080, 250];
    const reach = [170, 80];
    expect(nearCarton(at, { x: 2180, z: 240 }, reach)).toBe(true); // à droite
    expect(nearCarton(at, { x: 1960, z: 260 }, reach)).toBe(true); // à gauche
    expect(nearCarton(at, { x: 2080, z: 200 }, reach)).toBe(true); // tout contre, devant
    expect(nearCarton(at, { x: 2280, z: 240 }, reach)).toBe(false);
    expect(nearCarton(at, { x: 2180, z: 150 }, reach)).toBe(false);
  });

  it('en revenant dans le lieu : ouvert reste ouvert, sans rejouer ; fermé, jauge vide', () => {
    const open = { open: true, hold: 0, anim: 0.3, freed: false };
    settleCarton(open);
    expect(open).toMatchObject({ anim: 1, freed: true });
    const closed = { open: false, hold: 0.4, anim: 0, freed: false };
    settleCarton(closed);
    expect(closed.hold).toBe(0);
  });
});
