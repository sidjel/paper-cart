import { describe, it, expect } from 'vitest';
import { createWanderer, faceWandererTo, heroInWay, keepOut, setWandererTalking, stepWanderer, stepWandererStudio, wandererDir, wandererFrame, wandererGo } from '../../src/core/wanderer.js';
import { createWalker, setPath, stepWalker } from '../../src/core/movement.js';
import { findPath } from '../../src/core/pathfinding.js';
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

  it('le pied posé ne glisse pas : le corps avance d’un pas (stride × perspective) par seconde de vidéo (séance 109)', () => {
    for (const z of [-80, 30, 140]) {
      const st = createWanderer({ ...data, start: [1000, z] });
      st.mode = 'walk';
      setPath(st.walker, [[2400, z]]);
      const s = scaleAt(proj, z);
      for (let i = 0; i < 120; i++) step(st);
      const t0 = st.animT;
      const x0 = st.walker.x;
      for (let i = 0; i < 60; i++) step(st);
      // Le pied posé recule de p.stride × s px de scène par seconde de vidéo : le corps doit avancer d'autant.
      expect((st.walker.x - x0) / (st.animT - t0)).toBeCloseTo((p.stride * s) / p.animSpeed, 1);
    }
  });

  it('à la vitesse prévue, la marche de profil défile au rythme maxSpeed / stride de la vidéo', () => {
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
    expect(st.animT - t0).toBeCloseTo((p.animSpeed * p.maxSpeed) / p.stride, 2); // ses jambes, plus lentes que la vidéo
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

// Séance 108 : retours de l'auteur sur la mamie (comportement humain, pas de clignotement).
describe('mamie : comportement cohérent (séance 108)', () => {
  // Piliers du décor du rayon 1, mesurés sur rayon-fond.webp (x du monde), élargis de la demi-largeur de la mamie.
  const PILLARS = [[560, 780], [1780, 2020], [2340, 2560]];
  const nearPillar = (x) => PILLARS.some(([a, b]) => x > a && x < b);

  it('héros qui va et vient près d’elle : elle ne repart pas pour s’arrêter aussitôt (pas d’images qui clignotent)', () => {
    // Avant correction : au bord de la zone du héros, elle repartait d'un pas puis s'arrêtait (marche ⇄ attente),
    // et l'image passait de « immobile » à « marche » une fraction de seconde (4 fois en 20 min simulées).
    const st = createWanderer(data);
    let waitSince = -1;
    let blips = 0; // attentes de moins de 0,25 s au milieu d'une marche : une image immobile glissée entre deux pas
    let prev = st.mode;
    for (let i = 0; i < 60 * 1200; i++) {
      const t = i * DT;
      step(st, { x: 1500 + 700 * Math.sin(t * 0.3), z: 60 + 100 * Math.sin(t * 0.17) });
      if (prev !== 'wait' && st.mode === 'wait') waitSince = i;
      if (prev === 'wait' && st.mode === 'walk' && (i - waitSince) * DT < 0.25) blips++;
      prev = st.mode;
    }
    expect(blips).toBe(0);
  });

  it('elle ne s’arrête jamais devant un pilier (ni pause devant le rayon, ni halte au fond)', () => {
    const st = createWanderer(data);
    const bad = [];
    for (let i = 0; i < 60 * 600; i++) {
      step(st);
      const w = st.walker;
      if ((st.mode === 'pause' || st.mode === 'stop') && w.z > 150 && nearPillar(w.x)) bad.push([Math.round(w.x), Math.round(w.z), st.mode]);
    }
    expect(bad.slice(0, 3)).toEqual([]);
  });

  it('immobile (attente, halte, pause) : toujours une image immobile, jamais une image de marche', () => {
    const st = createWanderer(data);
    const stills = new Set([...Object.values(data.sheet.stand), data.sheet.pause]);
    for (let i = 0; i < 60 * 300; i++) {
      step(st, { x: 1500 + 700 * Math.sin(i * DT * 0.3), z: 60 + 100 * Math.sin(i * DT * 0.17) });
      if (!st.walker.moving) expect(stills.has(wandererFrame(st, data.sheet))).toBe(true);
    }
  });
});

describe('le héros contourne la mamie (keepOut, choix 2B)', () => {
  it('un héros entré dans son empreinte est remis au bord, du côté d’où il vient', () => {
    const w = { x: 1010, z: 30, prevX: 1000, prevZ: 30 };
    expect(keepOut(w, 1050, 30, 60, 25, mask)).toBe(true);
    expect(Math.hypot((w.x - 1050) / 60, (w.z - 30) / 25)).toBeCloseTo(1, 5);
    expect(w.x).toBeLessThan(1050);
  });

  it('de face, pile au milieu : il est dévié sur le côté et finit par passer (il ne reste pas bloqué)', () => {
    const w = { x: 900, z: 30, prevX: 900, prevZ: 30 };
    for (let i = 0; i < 400; i++) {
      w.prevX = w.x;
      w.prevZ = w.z;
      w.x += 4; // il pousse tout droit vers la droite
      keepOut(w, 1050, 30, 60, 25, mask);
    }
    expect(w.x).toBeGreaterThan(1150); // il est passé de l'autre côté
  });

  // Séance 109 (essai de l'auteur) : le héros restait bloqué devant elle, jambes en marche, quand il longeait l'étagère
  // derrière sa ligne : il était poussé vers l'étagère (pas praticable) puis remis à sa place, à chaque pas.
  it('elle est au pied de l’étagère : le héros qui la longe par derrière la contourne par devant, dans les deux sens', () => {
    const cx = data.start[0];
    const cz = data.pauseLine.z;
    const s = scaleAt(proj, cz);
    const rx = (config.walk.footRadiusX + config.mamie.bodyX) * s;
    const rz = (config.walk.footRadiusZ + config.mamie.bodyZ) * s;
    let backZ = cz;
    for (let z = cz; z < cz + 40; z++) if (isWalkable(mask, cx - 200, z)) backZ = z; // le plus près possible de l'étagère
    expect(backZ).toBeGreaterThan(cz); // on peut marcher un peu derrière sa ligne
    for (const dir of [1, -1]) {
      for (const z0 of [backZ, cz + (backZ - cz) / 2]) {
        const w = { x: cx - dir * 200, z: z0, prevX: cx - dir * 200, prevZ: z0 };
        for (let i = 0; i < 600; i++) {
          w.prevX = w.x;
          w.prevZ = w.z;
          if (isWalkable(mask, w.x + dir * 3, w.z)) w.x += dir * 3; // il pousse tout droit
          keepOut(w, cx, cz, rx, rz, mask);
        }
        expect(dir * (w.x - cx)).toBeGreaterThan(rx); // il est passé de l'autre côté
      }
    }
  });

  it('un point visé (clic, toucher) dans son empreinte est abandonné au contact : il ne tourne pas autour d’elle', () => {
    const w = { x: 1000, z: 30, prevX: 995, prevZ: 30, hasTarget: true, tx: 1050, tz: 32 };
    keepOut(w, 1050, 30, 60, 25, mask);
    expect(w.hasTarget).toBe(false);
    const v = { x: 1000, z: 30, prevX: 995, prevZ: 30, hasTarget: true, tx: 1300, tz: 30 };
    keepOut(v, 1050, 30, 60, 25, mask);
    expect(v.hasTarget).toBe(true); // un but plus loin est gardé : il la contourne pour y aller
  });

  // Séance 109 (essai de l'auteur au doigt, sur téléphone) : doigt maintenu, la cible est recalculée à chaque image ;
  // le héros piétinait collé à elle (jambes en marche, sans avancer) au lieu de la contourner ou de s'arrêter.
  function finger(cx, cz, hx, hz, tx, tz) {
    const s = scaleAt(proj, cz);
    const rx = (config.walk.footRadiusX + config.mamie.bodyX) * s;
    const rz = (config.walk.footRadiusZ + config.mamie.bodyZ) * s;
    const w = createWalker(hx, hz);
    let treading = 0; // images où il « marche » sans avancer
    let minGap = Infinity;
    for (let i = 0; i < 900; i++) {
      setPath(w, findPath(mask, w.x, w.z, tx, tz)); // doigt maintenu : nouvelle cible à chaque image
      stepWalker(w, { moveX: 0, moveZ: 0 }, mask, config.walk, DT, scaleAt(proj, w.z));
      keepOut(w, cx, cz, rx, rz, mask);
      minGap = Math.min(minGap, Math.hypot((w.x - cx) / rx, (w.z - cz) / rz));
      if (w.moving && Math.hypot(w.x - w.prevX, w.z - w.prevZ) < 0.05) treading++;
    }
    return { treading, minGap, reached: Math.hypot(w.x - tx, w.z - tz) < 6 };
  }

  it('doigt maintenu sur elle : le héros s’arrête à son bord, jambes immobiles (il ne piétine pas)', () => {
    for (const [cx, cz] of [[1700, 245], [1100, 200], [1800, -50]]) {
      for (const side of [-1, 1]) {
        const r = finger(cx, cz, cx - side * 250, cz, cx, cz);
        expect(r.treading).toBe(0);
        expect(r.minGap).toBeGreaterThan(0.97);
      }
    }
  });

  it('doigt maintenu au-delà d’elle ou derrière elle : il la contourne et arrive', () => {
    const shelf = data.pauseLine.z;
    const s = scaleAt(proj, shelf);
    for (const side of [-1, 1]) {
      // Elle est au pied de l'étagère, le héros arrive le long de l'étagère, derrière sa ligne.
      for (const off of [8, 16]) {
        const z = shelf + off * s;
        expect(finger(1700, shelf, 1700 - side * 250, z, 1700 + side * 250, z).reached).toBe(true);
      }
      // Elle est dans l'allée : le doigt est derrière elle (sur son buste à l'écran).
      expect(finger(1100, 60, 1100 - side * 250, 60, 1100, 110).reached).toBe(true);
      expect(finger(1800, -50, 1800 - side * 250, -50, 1800 + side * 250, -50).reached).toBe(true);
    }
  });

  it('hors de son empreinte : rien ne change', () => {
    const w = { x: 900, z: 30, prevX: 900, prevZ: 30 };
    expect(keepOut(w, 1050, 30, 60, 25, mask)).toBe(false);
    expect(w.x).toBe(900);
  });
});

describe('mamie dans la salle de test (séance 109)', () => {
  it('à la place du héros, tournée comme lui ; ses jambes défilent au rythme de la distance', () => {
    const st = createWanderer(data);
    stepWandererStudio(st, 500, 600, 'N', false, 0, p);
    expect([st.walker.x, st.walker.z, st.view, st.mode]).toEqual([500, 600, 'back', 'stop']);
    expect(wandererFrame(st, data.sheet)).toBe(data.sheet.stand.back);
    stepWandererStudio(st, 500, 600, 'W', true, p.stride, p);
    expect([st.view, st.facing, wandererDir(st)]).toEqual(['side', -1, 'W']);
    expect(st.animT).toBeCloseTo(p.animSpeed, 5); // un pas de vidéo pour une longueur de pas
    stepWandererStudio(st, 500, 600, 'SE', true, 0, p);
    expect([st.view, wandererDir(st)]).toEqual(['front', 'S']);
  });
});

describe('mamie : direction montrée pour le retournement papier (séance 109)', () => {
  it('profil droit = E, profil gauche = W, face = S, dos = N ; en pause, de dos', () => {
    const st = createWanderer(rayon.mamie);
    expect(st.mode).toBe('pause');
    expect(wandererDir(st)).toBe('N');
    Object.assign(st, { mode: 'walk', view: 'side', facing: 1 });
    expect(wandererDir(st)).toBe('E');
    st.facing = -1;
    expect(wandererDir(st)).toBe('W');
    st.view = 'front';
    expect(wandererDir(st)).toBe('S');
    st.view = 'back';
    expect(wandererDir(st)).toBe('N');
  });
});

describe('mamie : apparition variée à chaque entrée dans le rayon 1 (séance 117)', () => {
  it('ne réapparaît jamais au même endroit, reste sur le sol praticable et loin du héros (accueil ou rayon 2)', () => {
    const rMask = compileMask(rayon.walkMask);
    const entries = [
      { seed: 101, hero: { x: 300, z: 60 }, shelfOnly: true }, // entrée par l'accueil
      { seed: 202, hero: { x: 2030, z: 250 }, shelfOnly: false }, // retour par l'arche du rayon 2
      { seed: 303, hero: { x: 300, z: 60 }, shelfOnly: false }, // retour par l'accueil
      { seed: 404, hero: { x: 2030, z: 250 }, shelfOnly: false }, // retour par l'arche du rayon 2
    ];
    let prev = null;
    const seen = [];
    for (const e of entries) {
      const st = createWanderer(rayon.mamie, { mask: rMask, seed: e.seed, hero: e.hero, avoid: prev, shelfOnly: e.shelfOnly });
      const { x, z } = st.walker;
      expect(isWalkable(rMask, x, z)).toBe(true);
      expect(Math.hypot(x - e.hero.x, z - e.hero.z)).toBeGreaterThanOrEqual(350);
      if (prev) expect(Math.hypot(x - prev[0], z - prev[1])).toBeGreaterThanOrEqual(180);
      // Jamais plantée devant les piliers beiges (x ∈ 1600..2560 sur la ligne d'étagère).
      if (Math.abs(z - rayon.mamie.pauseLine.z) <= 24) {
        expect(x <= 1580 || x >= 2570).toBe(true);
      }
      seen.push([Math.round(x), Math.round(z)]);
      prev = [x, z];
    }
    expect(new Set(seen.map((p) => p.join(','))).size).toBe(entries.length);
  });
});

describe('mamie en discussion (séance 118)', () => {
  it('s’arrête net, se tourne vers le héros (face/profil/dos), puis reprend sa promenade après la bulle', () => {
    const st = createWanderer({ ...data, start: [1280, 120] });
    st.mode = 'walk';
    setPath(st.walker, [[2200, 120]]);
    for (let i = 0; i < 20; i++) step(st);
    const x0 = st.walker.x;
    const z0 = st.walker.z;

    // Héros à gauche : elle s'arrête et se tourne en profil gauche (W).
    setWandererTalking(st, true, { x: x0 - 150, z: z0 }, proj.k);
    expect(st.mode).toBe('talk');
    expect(st.view).toBe('side');
    expect(st.facing).toBe(-1);
    expect(wandererDir(st)).toBe('W');
    for (let i = 0; i < 120; i++) step(st, { x: x0 - 150, z: z0 });
    expect(st.walker.x).toBe(x0);
    expect(st.walker.z).toBe(z0);
    expect(st.walker.moving).toBe(false);
    expect(wandererFrame(st, data.sheet)).toBe(data.sheet.stand.side);

    // Héros devant elle : elle passe de face (S).
    faceWandererTo(st, x0, z0 - 150, proj.k);
    expect(st.view).toBe('front');
    expect(wandererDir(st)).toBe('S');

    // Fin de discussion : courte halte puis elle repart marcher.
    setWandererTalking(st, false, { x: x0, z: z0 - 150 }, proj.k);
    expect(st.mode).toBe('stop');
    let walked = false;
    for (let i = 0; i < 120; i++) {
      step(st, far);
      if (st.mode === 'walk') walked = true;
    }
    expect(walked).toBe(true);
  });
});
