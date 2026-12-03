import { describe, it, expect } from 'vitest';
import { barrierX, createGuard, createGuardAnim, stepGuard, stepGuardAnim } from '../../src/core/guard.js';
import { compileMask, isWalkable } from '../../src/core/walkmask.js';
import { createProjection, scaleAt } from '../../src/scene/projection.js';
import { config } from '../../src/config.js';
import accueil from '../../src/data/places/accueil.json';

const g = {
  post: [450, 45],
  stand: [700, 45],
  startDelay: 1,
  barrier: { x0: 880, slope: 0.65 },
  warn: 200,
  touch: 70,
  stopEvery: 1.5,
  stopTime: 0.8,
};
const hero = (x, z, extra = {}) => ({ x, z, hasTarget: false, tx: 0, ...extra });
const still = { moveX: 0, moveZ: 0 };
const left = { moveX: -1, moveZ: 0 };
const run = (s, h, sec, input = still) => {
  const evs = [];
  for (let k = 0; k < Math.round(sec * 60); k++) {
    const e = stepGuard(s, g, h, input, 300, 1 / 60);
    if (e) evs.push(e);
  }
  return evs;
};

describe('agent de sécurité', () => {
  it('au début, va une seule fois de son poste à sa place, à la même profondeur, puis ne bouge plus', () => {
    const s = createGuard(g);
    const h = hero(2000, 200);
    run(s, h, 0.9);
    expect([s.x, s.z]).toEqual(g.post); // il attend un peu
    run(s, h, 2);
    expect([s.x, s.z]).toEqual(g.stand);
    h.x = 1000;
    h.z = -100;
    run(s, h, 2, left);
    expect([s.x, s.z]).toEqual(g.stand); // il ne suit pas le héros
  });

  it('la première fois que le héros va vers la gauche près de la barrière : il l’interpelle', () => {
    const s = createGuard(g);
    const h = hero(1050, 40);
    expect(run(s, h, 0.5)).toEqual([]); // immobile : rien
    expect(run(s, h, 1 / 60, left)).toEqual(['warn']);
  });

  it('au doigt : viser un point à gauche compte aussi', () => {
    const s = createGuard(g);
    expect(run(s, hero(1050, 40, { hasTarget: true, tx: 700 }), 0.1)).toEqual(['warn']);
  });

  it('ensuite, s’il force contre la barrière : « Stop ! », au plus une fois toutes les stopEvery secondes', () => {
    const s = createGuard(g);
    const h = hero(barrierX(g, 40) + 50, 40);
    expect(run(s, h, 1 / 60, left)).toEqual(['warn']);
    expect(run(s, h, 1 / 60, left)).toEqual(['stop']);
    expect(s.stopT).toBeGreaterThan(0); // geste d'arrêt
    expect(run(s, h, 1.4, left)).toEqual([]); // trop tôt
    expect(run(s, h, 0.2, left)).toEqual(['stop']);
    expect(run(s, h, 3)).toEqual([]); // il ne force plus : rien
  });

  it('loin de la barrière, aller à gauche ne déclenche rien', () => {
    const s = createGuard(g);
    expect(run(s, hero(1800, 40), 0.5, left)).toEqual([]);
  });

  it('le hall : la barrière ferme la gauche, l’agent est derrière, en retrait, le héros commence à droite', () => {
    const d = accueil.guard;
    const mask = compileMask(accueil.walkMask);
    for (const p of accueil.props.filter((q) => q.id.startsWith('portique'))) {
      expect(Math.abs(p.at[0] - barrierX(d, p.at[1]))).toBeLessThanOrEqual(1); // les portiques sont sur la barrière
      expect(isWalkable(mask, p.at[0] - 40, p.at[1])).toBe(false); // à gauche : hors d'atteinte
    }
    for (const z of [-190, 0, 260]) expect(isWalkable(mask, barrierX(d, z) + 20, z)).toBe(false);
    expect(d.post[1]).toBe(d.stand[1]); // il ne change pas de profondeur
    expect(barrierX(d, d.stand[1]) - d.stand[0]).toBeGreaterThanOrEqual(180); // en retrait de la barrière
    expect(accueil.spawn[0]).toBeGreaterThan(barrierX(d, accueil.spawn[1]));
    expect(isWalkable(mask, ...accueil.spawn)).toBe(true);
    expect(accueil.images[d.image]).toBeTruthy();
  });

  it('avec l’empreinte des pieds active, forcer contre le bord gauche du hall déclenche toujours « Stop ! »', () => {
    const d = accueil.guard;
    const proj = createProjection(accueil.projection, { depthScale: 1 });
    const z = accueil.spawn[1];
    const footRx = config.walk.footRadiusX * scaleAt(proj, z);
    const mask = compileMask(accueil.walkMask, { rx: config.walk.footRadiusX, rz: config.walk.footRadiusZ, scaleAt: (pz) => scaleAt(proj, pz) });
    // Trouver le x le plus à gauche encore praticable à la profondeur z.
    let minX = accueil.spawn[0];
    while (isWalkable(mask, minX - 1, z)) minX--;
    const s = createGuard(d);
    const h = hero(minX, z);
    expect(stepGuard(s, d, h, left, 300, 1 / 60, footRx)).toBe('warn');
    expect(stepGuard(s, d, h, left, 300, 1 / 60, footRx)).toBe('stop');
  });
});

// Planche réduite pour les essais : 0 neutre, 1-2 clignement, 3..7 levée (6 = bras tendu, 7 = sommet), 8-9 parole.
const sheet = {
  neutral: 0,
  blink: [{ f: 1, dt: 0.04 }, { f: 2, dt: 0.07 }, { f: 1, dt: 0.04 }],
  raise: [{ f: 3, dt: 0.1 }, { f: 4, dt: 0.1 }, { f: 5, dt: 0.1 }, { f: 6, dt: 0.3 }, { f: 7, dt: 0.5 }],
  talkFrom: 3,
  talk: [{ f: 8, dt: 0.1 }, { f: 9, dt: 0.1 }],
};
const play = (a, sec, alert, talking, p = {}, rm = false) => {
  const seen = [];
  for (let k = 0; k < Math.round(sec * 100); k++) seen.push(stepGuardAnim(a, sheet, 0.01, alert, talking, p, rm));
  return seen;
};
const dedupe = (arr) => arr.filter((f, i) => f !== arr[i - 1]);

describe('animation de l’agent de sécurité', () => {
  it('au repos : bras croisés, avec un clignement de temps en temps (hasard à graine, même suite à chaque fois)', () => {
    const a = createGuardAnim(1);
    const seen = play(a, 20, false, false, { blinkMin: 3, blinkMax: 7 });
    expect(seen.filter((f) => f === 2).length).toBeGreaterThan(0);
    expect(new Set(seen)).toEqual(new Set([0, 1, 2]));
    expect(play(createGuardAnim(1), 20, false, false, { blinkMin: 3, blinkMax: 7 })).toEqual(seen);
  });

  it('alerte : il lève la main image par image à la vitesse de la vidéo, puis la tient levée', () => {
    const a = createGuardAnim();
    const seen = play(a, 0.25, true, false);
    expect(dedupe(seen)).toEqual([3, 4, 5]); // 0,1 s par image
    expect(dedupe(play(a, 2, true, false))).toEqual([5, 6, 7]);
    expect(dedupe(play(a, 2, true, false))).toEqual([7]); // tenue au sommet
  });

  it('il ne parle (bouche qui bouge) qu’une fois le bras tendu, puis revient sur la main levée', () => {
    const a = createGuardAnim();
    const early = play(a, 0.25, true, true);
    expect(early.some((f) => f >= 8)).toBe(false); // le bras se lève encore
    const talk = play(a, 1, true, true);
    expect(talk.some((f) => f === 8) && talk.some((f) => f === 9)).toBe(true);
    expect(play(a, 0.01, true, false)).toEqual([7]); // bulle écrite : main tenue
  });

  it('fin de l’alerte : il baisse le bras en rejouant la levée à l’envers, puis revient au repos', () => {
    const a = createGuardAnim();
    play(a, 3, true, false);
    const down = play(a, 2, false, false);
    expect(dedupe(down)).toEqual([7, 6, 5, 4, 3, 0]);
  });

  it('une nouvelle alerte pendant qu’il baisse le bras : il remonte depuis là où il en est, sans saut', () => {
    const a = createGuardAnim();
    play(a, 3, true, false);
    play(a, 0.85, false, false); // il est redescendu à l’image 5 (0,5 s sur 7, 0,3 s sur 6)
    expect(a.frame).toBe(5);
    expect(dedupe(play(a, 1, true, false))[0]).toBe(5);
  });

  it('« Réduire les animations » : la main levée apparaît directement, ni levée ni clignement, parole à mi-vitesse', () => {
    const a = createGuardAnim();
    expect(new Set(play(a, 20, false, false, {}, true))).toEqual(new Set([0]));
    expect(play(a, 0.01, true, false, {}, true)).toEqual([7]);
    const talk = play(a, 0.39, true, true, {}, true);
    expect(dedupe(talk)).toEqual([8, 9]); // 0,2 s par image au lieu de 0,1
    expect(play(a, 0.01, false, false, {}, true)).toEqual([0]);
  });

  it('les données de l’accueil : levée tirée de la vidéo (≤ 0,1 s entre deux images en mouvement), images dans la planche', () => {
    const s = accueil.guard.sheet;
    expect(s.frames.length).toBeGreaterThan(0);
    const all = [s.neutral, ...s.blink.map((x) => x.f), ...s.raise.map((x) => x.f), ...s.talk.map((x) => x.f)];
    for (const f of all) expect(f).toBeLessThan(s.frames.length);
    for (const st of s.raise.slice(0, s.talkFrom)) expect(st.dt).toBeLessThanOrEqual(0.1);
    for (const st of s.talk) expect(st.dt).toBeLessThanOrEqual(0.1);
    expect(s.talk[0].f).toBe(s.raise[s.raise.length - 1].f + 1); // la parole commence sur la main tenue levée
  });
});

describe('agent de sécurité : bouche fermée hors de sa bulle (séance 106, retour de l’auteur)', () => {
  const s = accueil.guard.sheet;
  const open = new Set(s.mouthOpen);
  it('il lève puis baisse la main sans bulle en train de s’écrire : jamais une image bouche ouverte', () => {
    const a = createGuardAnim();
    const seen = [];
    for (let k = 0; k < 600; k++) seen.push(stepGuardAnim(a, s, 0.01, true, false)); // alerte, bulle déjà écrite
    for (let k = 0; k < 600; k++) seen.push(stepGuardAnim(a, s, 0.01, false, false)); // bulle fermée : il baisse le bras
    expect(seen.filter((f) => open.has(f))).toEqual([]);
    expect(a.frame).toBe(s.neutral);
  });

  it('pendant que sa bulle s’écrit, la levée garde ses images d’origine (il parle comme dans la vidéo)', () => {
    const a = createGuardAnim();
    const seen = [];
    for (let k = 0; k < 400; k++) seen.push(stepGuardAnim(a, s, 0.01, true, true));
    expect(seen.some((f) => open.has(f))).toBe(true);
  });

  it('la durée de la levée ne change pas : l’image de remplacement prend le temps de l’image remplacée', () => {
    const quiet = createGuardAnim();
    let tq = -1;
    for (let k = 0; k < 600 && tq < 0; k++) if (stepGuardAnim(quiet, s, 0.01, true, false) >= 0 && quiet.pos === s.raise.length - 1) tq = k;
    expect(tq).toBeGreaterThan(0);
    const total = s.raise.slice(0, -1).reduce((acc, x) => acc + x.dt, 0);
    expect(Math.abs(tq * 0.01 - total)).toBeLessThan(0.05);
  });
});

describe('agent de sécurité : lèvres entrouvertes (séance 106, 2ᵉ retour de l’auteur)', () => {
  // Bouches vérifiées au gros plan : fermées sur 23, 24 et 30 ; lèvres entrouvertes sur 27, 29, 31 et 32.
  const s = accueil.guard.sheet;
  it('main tenue levée, bulle déjà écrite ou fermée : image 30 (même bras, bouche fermée), pas 32', () => {
    const a = createGuardAnim();
    let f = -1;
    for (let k = 0; k < 600; k++) f = stepGuardAnim(a, s, 0.01, true, false);
    expect(f).toBe(30);
  });

  it('en baissant le bras après la bulle : seulement des bouches fermées, sans va-et-vient du bras', () => {
    const a = createGuardAnim();
    for (let k = 0; k < 600; k++) stepGuardAnim(a, s, 0.01, true, false);
    const seen = [];
    for (let k = 0; k < 600; k++) seen.push(stepGuardAnim(a, s, 0.01, false, false));
    const shown = seen.filter((f, i) => f !== seen[i - 1]);
    for (const f of [25, 26, 27, 28, 29, 31, 32]) expect(shown).not.toContain(f);
    expect(shown.slice(0, 3)).toEqual([30, 24, 23]);
  });
});
