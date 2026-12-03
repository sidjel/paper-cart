import { describe, it, expect } from 'vitest';
import { createWanderer, heroInWay, stepWanderer, wandererFrame, wandererGo } from '../../src/core/wanderer.js';
import { setPath } from '../../src/core/movement.js';
import { compileMask, isWalkable } from '../../src/core/walkmask.js';
import { createProjection, scaleAt } from '../../src/scene/projection.js';
import { config } from '../../src/config.js';
import rayon from '../../src/data/places/rayon-essai.json';

const data = rayon.mamie;
const proj = createProjection(rayon.projection, config.scene);
const mask = compileMask(rayon.walkMask, { rx: config.walk.footRadiusX, rz: config.walk.footRadiusZ, scaleAt: (z) => scaleAt(proj, z) });
const p = config.mamie;
const DT = 1 / 60;
const far = { x: -5000, z: 0 }; // héros loin de tout
const step = (st, hero = far) => stepWanderer(st, data, mask, hero, p, DT, scaleAt(proj, st.walker.z), proj.k);

// Simule `sec` secondes et note ce qui s'est passé.
function run(st, sec, hero = far) {
  const seen = { modes: new Set(), views: new Set(), facings: new Set(), frames: [], points: [] };
  for (let i = 0; i < Math.round(sec / DT); i++) {
    step(st, hero);
    seen.modes.add(st.mode);
    if (st.mode === 'walk' && st.walker.moving) {
      seen.views.add(st.view);
      if (st.view === 'side') seen.facings.add(st.facing);
    }
    seen.frames.push(wandererFrame(st, data.sheet));
    seen.points.push([st.walker.x, st.walker.z]);
  }
  return seen;
}

describe('mamie qui flâne (wanderer)', () => {
  it('commence en pause, de dos, devant l’étagère', () => {
    const st = createWanderer(data);
    expect(st.mode).toBe('pause');
    expect(st.view).toBe('back');
    expect(wandererFrame(st, data.sheet)).toBe(data.sheet.pause);
  });

  it('se promène partout, profondeur comprise, sans jamais sortir de la zone de marche', () => {
    const st = createWanderer(data);
    const seen = run(st, 240);
    for (const [x, z] of seen.points) expect(isWalkable(mask, x, z)).toBe(true);
    const xs = seen.points.map((pt) => pt[0]);
    const zs = seen.points.map((pt) => pt[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(800); // tout le rayon, pas sur place
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(150); // vers le fond et vers l'avant
    expect(seen.modes.has('pause')).toBe(true);
    expect(seen.modes.has('stop')).toBe(true);
    expect([...seen.views].sort()).toEqual(['back', 'front', 'side']); // profil, face et dos selon la direction
    expect([...seen.facings].sort()).toEqual([-1, 1]); // de profil vers la droite et vers la gauche (miroir)
    for (const f of seen.frames) expect(f >= 0 && f < data.sheet.frames.length).toBe(true);
  });

  it('chaque pause « devant le rayon » est de dos, au pied de l’étagère, et dure entre pauseMin et pauseMax', () => {
    const st = createWanderer(data);
    st.timer = 0; // la pause du départ (3 s) ne compte pas
    let pauses = 0;
    let t = 0;
    for (let i = 0; i < Math.round(600 / DT); i++) {
      const before = st.mode;
      step(st);
      if (st.mode === 'pause') {
        expect(st.view).toBe('back');
        expect(Math.abs(st.walker.z - data.pauseLine.z)).toBeLessThanOrEqual(24);
        expect(wandererFrame(st, data.sheet)).toBe(data.sheet.pause);
        t += DT;
      } else if (before === 'pause' && t > 0) {
        expect(t).toBeGreaterThanOrEqual(p.pauseMin - 2 * DT);
        expect(t).toBeLessThanOrEqual(p.pauseMax + 2 * DT);
        pauses++;
        t = 0;
      }
    }
    expect(pauses).toBeGreaterThanOrEqual(3);
  });

  it('même graine, même promenade', () => {
    const a = run(createWanderer(data), 60).points;
    const b = run(createWanderer(data), 60).points;
    expect(a).toEqual(b);
  });

  it('à la vitesse prévue, la marche de profil défile au rythme de la vidéo (12 i/s)', () => {
    const st = createWanderer({ ...data, start: [1000, 30] });
    st.mode = 'walk';
    setPath(st.walker, [[2400, 30]]);
    const s = scaleAt(proj, 30);
    for (let i = 0; i < 120; i++) step(st); // il a pris sa vitesse
    const t0 = st.animT;
    const x0 = st.walker.x;
    for (let i = 0; i < 60; i++) step(st);
    expect(st.view).toBe('side');
    expect(st.walker.x - x0).toBeCloseTo(p.maxSpeed * s, 0); // vitesse × perspective, en 1 s
    expect(st.animT - t0).toBeCloseTo(p.animSpeed, 2); // 1 s de vidéo par seconde de marche
  });

  it('vers l’avant : de face ; vers le fond : de dos ; vers la gauche : profil retourné', () => {
    const go = (from, to) => {
      const st = createWanderer({ ...data, start: from });
      st.mode = 'walk';
      setPath(st.walker, [to]);
      for (let i = 0; i < 60; i++) step(st);
      return st;
    };
    expect(go([1000, 200], [1000, -80]).view).toBe('front');
    expect(go([1000, -80], [1000, 200]).view).toBe('back');
    const left = go([2000, 30], [1000, 30]);
    expect(left.view).toBe('side');
    expect(left.facing).toBe(-1);
  });

  it('héros sur sa route : elle s’arrête et attend, puis repart vers le même but s’il s’écarte', () => {
    const st = createWanderer({ ...data, start: [1000, 30] });
    st.mode = 'walk';
    setPath(st.walker, [[2400, 30]]);
    for (let i = 0; i < 30; i++) step(st);
    const hero = { x: st.walker.x + 60, z: 30 };
    step(st, hero);
    expect(st.mode).toBe('wait');
    const x = st.walker.x;
    for (let i = 0; i < 30; i++) step(st, hero);
    expect(st.walker.x).toBe(x); // immobile
    expect(wandererFrame(st, data.sheet)).toBe(data.sheet.stand.side); // pieds posés
    step(st, far);
    expect(st.mode).toBe('walk');
    expect(st.walker.tx).toBe(2400); // même but
  });

  it('héros qui reste sur sa route : après waitMax, elle choisit un autre but', () => {
    const st = createWanderer({ ...data, start: [1000, 30] });
    st.mode = 'walk';
    setPath(st.walker, [[2400, 30]]);
    for (let i = 0; i < 30; i++) step(st);
    const hero = { x: st.walker.x + 60, z: 30 };
    let changed = false;
    for (let i = 0; i < Math.round((p.waitMax + 0.2) / DT); i++) {
      step(st, hero);
      if (st.walker.tx !== 2400 || st.walker.tz !== 30) changed = true;
    }
    expect(changed).toBe(true);
  });

  it('un héros derrière elle ou loin sur le côté ne la gêne pas', () => {
    const st = createWanderer({ ...data, start: [1000, 30] });
    setPath(st.walker, [[2400, 30]]);
    const s = scaleAt(proj, 30);
    expect(heroInWay(st, { x: 1060, z: 30 }, p, s)).toBe(true);
    expect(heroInWay(st, { x: 940, z: 30 }, p, s)).toBe(false); // derrière
    expect(heroInWay(st, { x: 1060, z: 30 + 2 * p.blockZ }, p, s)).toBe(false); // à côté, en profondeur
  });

  it('un but tiré est toujours dans la zone de marche', () => {
    const st = createWanderer(data);
    for (let i = 0; i < 200; i++) {
      wandererGo(st, data, mask, p);
      const n = st.walker.pathLen;
      const gx = st.walker.path[(n - 1) * 2];
      const gz = st.walker.path[(n - 1) * 2 + 1];
      expect(isWalkable(mask, gx, gz)).toBe(true);
    }
  });
});
