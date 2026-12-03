import { describe, it, expect } from 'vitest';
import { createWalker, setPath, setTarget, stepWalker } from '../../src/core/movement.js';
import { compileMask } from '../../src/core/walkmask.js';
import { findPath } from '../../src/core/pathfinding.js';
import { createProjection, scaleAt } from '../../src/scene/projection.js';
import { config } from '../../src/config.js';
import rayon from '../../src/data/places/rayon-essai.json';

const P = { maxSpeed: 480, acceleration: 3600, deceleration: 4800, depthFactor: 0.8, arrivalRadius: 4 };
const DT = 1 / 60;
// Rectangle de 0 à 1000 × 0 à 300, avec un obstacle carré au milieu.
const mask = compileMask({
  area: [[0, 0], [1000, 0], [1000, 300], [0, 300]],
  obstacles: [{ points: [[400, 100], [600, 100], [600, 300], [400, 300]] }],
});
const none = { moveX: 0, moveZ: 0 };

function run(w, input, steps) {
  for (let i = 0; i < steps; i++) stepWalker(w, input, mask, P, DT);
}

describe('déplacement par direction', () => {
  it('accélère jusqu’à la vitesse max sans la dépasser', () => {
    const w = createWalker(100, 50);
    stepWalker(w, { moveX: 1, moveZ: 0 }, mask, P, DT);
    expect(w.vx).toBeCloseTo(P.acceleration * DT);
    run(w, { moveX: 1, moveZ: 0 }, 60);
    expect(w.vx).toBeCloseTo(P.maxSpeed);
  });

  it('freine jusqu’à l’arrêt quand on lâche', () => {
    const w = createWalker(100, 50);
    run(w, { moveX: 1, moveZ: 0 }, 30);
    run(w, none, 30);
    expect(w.vx).toBe(0);
    expect(w.moving).toBe(false);
  });

  it('va moins vite vers le fond (facteur de profondeur)', () => {
    const w = createWalker(100, 20);
    run(w, { moveX: 0, moveZ: 1 }, 40);
    expect(w.vz).toBeCloseTo(P.maxSpeed * P.depthFactor);
  });

  it('la diagonale n’est pas plus rapide', () => {
    const w = createWalker(100, 20);
    run(w, { moveX: 1, moveZ: 1 }, 6);
    run(w, { moveX: 1, moveZ: 1 }, 30);
    expect(Math.hypot(w.vx, w.vz / P.depthFactor)).toBeLessThanOrEqual(P.maxSpeed + 1e-6);
  });

  it('glisse le long d’un obstacle au lieu de s’arrêter net', () => {
    const w = createWalker(380, 250);
    run(w, { moveX: 1, moveZ: -0.4 }, 30);
    expect(w.x).toBeLessThan(400); // n’entre pas dans l’obstacle…
    expect(w.z).toBeLessThan(200); // …mais continue de glisser vers l’avant
  });

  it('ne sort jamais de la zone de marche', () => {
    const w = createWalker(50, 50);
    run(w, { moveX: -1, moveZ: -1 }, 120);
    expect(w.x).toBeGreaterThanOrEqual(0);
    expect(w.z).toBeGreaterThanOrEqual(0);
  });

  it('se tourne selon la direction voulue', () => {
    const w = createWalker(200, 50);
    run(w, { moveX: -1, moveZ: 0 }, 2);
    expect(w.facing).toBe(-1);
    run(w, { moveX: 0, moveZ: 1 }, 2);
    expect(w.away).toBe(true);
    expect(w.facing).toBe(-1); // garde le côté
  });

  it('de dos, aller sur le côté le remet de face (on voit son visage)', () => {
    const w = createWalker(200, 50);
    run(w, { moveX: 0, moveZ: 1 }, 2);
    expect(w.away).toBe(true);
    run(w, { moveX: 1, moveZ: 0 }, 2);
    expect(w.away).toBe(false);
    expect(w.facing).toBe(1);
  });

  it('en diagonale vers le fond, il reste de dos', () => {
    const w = createWalker(200, 50);
    run(w, { moveX: 1, moveZ: 1 }, 2);
    expect(w.away).toBe(true);
  });
});

describe('déplacement vers un point', () => {
  it('arrive pile au point sans le dépasser', () => {
    const w = createWalker(100, 50);
    setTarget(w, 300, 60);
    let maxX = 0;
    for (let i = 0; i < 120; i++) {
      stepWalker(w, none, mask, P, DT);
      maxX = Math.max(maxX, w.x);
    }
    expect(w.hasTarget).toBe(false);
    expect(Math.abs(w.x - 300)).toBeLessThanOrEqual(P.arrivalRadius);
    expect(maxX).toBeLessThanOrEqual(300 + 1e-9);
    expect(w.vx).toBe(0);
  });

  it('s’arrête contre un obstacle (pas de recherche de chemin)', () => {
    const w = createWalker(300, 200);
    setTarget(w, 700, 200); // derrière l’obstacle
    run(w, none, 240);
    expect(w.hasTarget).toBe(false);
    expect(w.x).toBeLessThan(400);
  });

  it('une direction annule le point visé', () => {
    const w = createWalker(100, 50);
    setTarget(w, 900, 50);
    stepWalker(w, { moveX: 0, moveZ: 1 }, mask, P, DT);
    expect(w.hasTarget).toBe(false);
  });

  it('adapte la vitesse à l’échelle de perspective tout en gardant la même cadence de pas', () => {
    const front = createWalker(100, 50);
    const far = createWalker(100, 50);
    for (let i = 0; i < 40; i++) {
      stepWalker(front, { moveX: 1, moveZ: 0 }, mask, P, DT, 1);
      stepWalker(far, { moveX: 1, moveZ: 0 }, mask, P, DT, 0.45);
    }
    expect(far.vx).toBeCloseTo(front.vx * 0.45, 3);
    expect(far.distance).toBeCloseTo(front.distance, 1);
  });
});

// Séance 109 (choix 2A de l'auteur) : le déplacement suit le dessin. De profil un peu en biais, le pied posé glissait
// vers le haut ou le bas (les images de profil n'ont que des jambes qui avancent à l'horizontale).
describe('le déplacement suit le dessin (followDrawing)', () => {
  const H = { ...P, followDrawing: true }; // héros : 8 axes
  const M = { ...P, followDrawing: true, axes: 4 }; // mamie : 3 vues, trajets en L
  const open = compileMask({ area: [[0, 0], [2000, 0], [2000, 600], [0, 600]], obstacles: [] });
  // Chaque pas suit un axe : horizontal, en profondeur, ou diagonale exacte (en « effort » : profondeur ÷ depthFactor).
  function axisSteps(w, p, steps, input = none, m = open) {
    const off = [];
    for (let i = 0; i < steps; i++) {
      stepWalker(w, input, m, p, DT);
      const dx = Math.abs(w.x - w.prevX);
      const dz = Math.abs(w.z - w.prevZ) / p.depthFactor;
      const len = Math.hypot(dx, dz);
      if (len < 1e-6) continue;
      const onAxis = dx / len < 0.01 || dz / len < 0.01 || (p.axes !== 4 && Math.abs(dx - dz) / len < 0.01);
      if (!onAxis) off.push([Math.round(w.x), Math.round(w.z), +(dx / len).toFixed(2)]);
    }
    return off;
  }

  it('au stick un peu en biais : le héros va tout droit à l’horizontale, de profil', () => {
    const w = createWalker(200, 300);
    expect(axisSteps(w, H, 60, { moveX: 1, moveZ: 0.25 })).toEqual([]);
    expect(w.z).toBe(300);
    expect(w.dir).toBe('E');
    const free = createWalker(200, 300);
    run(free, { moveX: 1, moveZ: 0.25 }, 60); // sans la règle : il monte en marchant de profil
    expect(free.z).toBeGreaterThan(300);
  });

  it('vers un point en biais : le héros fait une ligne droite puis une diagonale exacte, et arrive', () => {
    const w = createWalker(200, 300);
    setTarget(w, 900, 420);
    const off = axisSteps(w, H, 300);
    expect(off.length).toBeLessThan(6); // seulement le tout petit reste à l'arrivée
    expect(w.hasTarget).toBe(false);
    expect(Math.hypot(w.x - 900, w.z - 420)).toBeLessThan(1);
  });

  it('la mamie fait un trajet en L : le long du rayon, puis en profondeur', () => {
    const w = createWalker(200, 300);
    setTarget(w, 900, 420);
    const zs = [];
    const off = axisSteps(w, M, 400);
    expect(off.length).toBeLessThan(6);
    expect(Math.hypot(w.x - 900, w.z - 420)).toBeLessThan(1);
    const w2 = createWalker(200, 300);
    setTarget(w2, 900, 420);
    for (let i = 0; i < 30; i++) {
      stepWalker(w2, none, open, M, DT);
      zs.push(w2.z);
    }
    expect(zs.every((z) => z === 300)).toBe(true); // d'abord à l'horizontale
  });

  it('coin bloqué : elle prend l’autre ordre (en profondeur d’abord) au lieu de buter', () => {
    // Obstacle au milieu (400–600 × 100–300) : de (300, 40) à (500, 340)… le long du rayon d'abord passerait dedans.
    const m = compileMask({ area: [[0, 0], [1000, 0], [1000, 400], [0, 400]], obstacles: [{ points: [[400, 100], [600, 100], [600, 300], [400, 300]] }] });
    const w = createWalker(300, 40);
    setTarget(w, 500, 340);
    for (let i = 0; i < 600 && w.hasTarget; i++) stepWalker(w, none, m, M, DT);
    expect(Math.hypot(w.x - 500, w.z - 340)).toBeLessThan(1);
  });

  it('long trajet en L, en profondeur d’abord : elle ne s’arrête pas au bout de la petite branche', () => {
    // Séance 110 (bug) : la profondeur d'abord (le long du rayon, bloqué), puis 1 400 px le long du rayon. Pendant la
    // petite branche, la distance (en ligne droite) au point ne baissait presque plus : « bloquée », elle abandonnait
    // son trajet à mi-chemin (et s'arrêtait devant un pilier).
    const m = compileMask({ area: [[0, 0], [2000, 0], [2000, 400], [0, 400]], obstacles: [{ points: [[800, 100], [1000, 100], [1000, 160], [800, 160]] }] });
    const slow = { ...M, maxSpeed: 62, acceleration: 300, deceleration: 300 }; // allure de la mamie (config.mamie)
    const w = createWalker(1900, 107);
    setTarget(w, 300, 32);
    for (let i = 0; i < 60 * 60 && w.hasTarget; i++) stepWalker(w, none, m, slow, DT);
    expect(Math.hypot(w.x - 300, w.z - 32)).toBeLessThan(1);
  });

  it('contourner un meuble par son coin : le héros passe derrière au lieu de s’arrêter au coin', () => {
    // Séance 110 (bug) : rayon 1, de devant le présentoir n°1 à derrière lui. Arrivé à 7 px du coin (rayon d'un point
    // intermédiaire), il visait déjà le point suivant, juste derrière le coin : tout droit vers le fond, il butait
    // contre le meuble et s'arrêtait là. Désormais il ne quitte un point intermédiaire que si la suite est dégagée.
    const proj = createProjection(rayon.projection, config.scene);
    const m = compileMask(rayon.walkMask, { rx: config.walk.footRadiusX, rz: config.walk.footRadiusZ, scaleAt: (z) => scaleAt(proj, z) });
    const w = createWalker(750, 40);
    setPath(w, findPath(m, 750, 40, 750, 215));
    for (let i = 0; i < 600 && w.hasTarget; i++) stepWalker(w, none, m, { ...config.walk, followDrawing: true }, DT, scaleAt(proj, w.z));
    expect(Math.hypot(w.x - 750, w.z - 215)).toBeLessThan(1);
  });

  it('réglage décoché : tout droit vers le point, comme avant', () => {
    const w = createWalker(200, 300);
    setTarget(w, 900, 420);
    expect(axisSteps(w, { ...H, followDrawing: false }, 300).length).toBeGreaterThan(20);
  });
});
