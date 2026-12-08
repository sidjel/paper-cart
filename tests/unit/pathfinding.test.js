import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findPath, segmentClear, nearestWalkable } from '../../src/core/pathfinding.js';
import { compileMask, isWalkable } from '../../src/core/walkmask.js';
import { createProjection, scaleAt } from '../../src/scene/projection.js';
import { config } from '../../src/config.js';
import { createWalker, setPath, stepWalker } from '../../src/core/movement.js';
import place from '../../src/data/places/rayon-essai.json';
import accueil from '../../src/data/places/accueil.json';
import rayon2 from '../../src/data/places/rayon-2.json';

const mask = compileMask(place.walkMask);
const P = { maxSpeed: 480, acceleration: 3600, deceleration: 4800, depthFactor: 0.8, arrivalRadius: 4 };

function checkPath(sx, sz, path) {
  let [x, z] = [sx, sz];
  for (const [nx, nz] of path) {
    expect(segmentClear(mask, x, z, nx, nz)).toBe(true);
    [x, z] = [nx, nz];
  }
}

describe('contourner les objets (toucher pour aller)', () => {
  it('ligne droite quand rien ne gêne', () => {
    expect(findPath(mask, 300, 60, 500, 80)).toEqual([[500, 80]]);
  });
  it('contourne le présentoir pour aller derrière', () => {
    const path = findPath(mask, 750, 40, 750, 215);
    expect(path.length).toBeGreaterThan(1);
    expect(path[path.length - 1]).toEqual([750, 215]);
    checkPath(750, 40, path);
  });
  it('contourne le second présentoir pour aller derrière', () => {
    const path = findPath(mask, 2800, 60, 2800, 215);
    expect(path.length).toBeGreaterThan(1);
    checkPath(2800, 60, path);
  });
  it('un point touché sur un objet est ramené juste à côté', () => {
    const [x, z] = nearestWalkable(mask, 750, 140);
    expect(isWalkable(mask, x, z)).toBe(true);
    expect(Math.hypot(x - 750, z - 140)).toBeLessThan(60);
  });
  it('le personnage suit le chemin jusqu’au bout', () => {
    const w = createWalker(750, 40);
    setPath(w, findPath(mask, 750, 40, 750, 215));
    for (let i = 0; i < 600 && w.hasTarget; i++) stepWalker(w, { moveX: 0, moveZ: 0 }, mask, P, 1 / 60);
    expect(w.hasTarget).toBe(false);
    expect(Math.hypot(w.x - 750, w.z - 215)).toBeLessThan(5);
  });
});

describe('point praticable le plus proche (séance 67)', () => {
  it('hors d’un sol à coins (prolongement dans une ouverture) : ramené au bord du sol le plus proche, pas contre un obstacle', () => {
    const mask = compileMask({
      area: [[0, 0], [1000, 0], [1000, 264], [700, 264], [700, 330], [500, 330], [500, 264], [0, 264]],
      obstacles: [{ points: [[100, 100], [300, 100], [300, 180], [100, 180]] }],
    });
    const [x, z] = nearestWalkable(mask, 200, 320); // au-dessus du sol, à gauche de l'ouverture
    expect(x).toBeCloseTo(200, 0);
    expect(z).toBeGreaterThan(258);
  });
});

function pathLength(sx, sz, path) {
  let len = 0;
  let [x, z] = [sx, sz];
  for (const [nx, nz] of path) {
    len += Math.hypot(nx - x, nz - z);
    [x, z] = [nx, nz];
  }
  return len;
}

// Calcul de référence indépendant : plus court chemin (Dijkstra) sur une grille fine 8-connexe du sol.
function buildRefGrid(m) {
  const wSpan = m.maxX - m.minX;
  const hSpan = m.maxZ - m.minZ;
  const step = Math.max(20, Math.ceil(Math.sqrt((wSpan * hSpan) / 9000)));
  const cols = Math.floor(wSpan / step) + 1;
  const rows = Math.floor(hSpan / step) + 1;
  const total = cols * rows;
  const ok = new Uint8Array(total);
  const xs = new Float64Array(cols);
  const zs = new Float64Array(rows);
  for (let c = 0; c < cols; c++) xs[c] = m.minX + c * step;
  for (let r = 0; r < rows; r++) zs[r] = m.minZ + r * step;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (isWalkable(m, xs[c], zs[r])) ok[r * cols + c] = 1;
    }
  }
  const DIRS = [
    [1, 0, step],
    [-1, 0, step],
    [0, 1, step],
    [0, -1, step],
    [1, 1, step * Math.SQRT2],
    [1, -1, step * Math.SQRT2],
    [-1, 1, step * Math.SQRT2],
    [-1, -1, step * Math.SQRT2],
  ];

  // File de priorité binaire minimale (rapide, zéro dépendance).
  function dijkstra(startIdx) {
    const dist = new Float64Array(total).fill(Infinity);
    const heapIdx = [];
    const heapD = [];
    const push = (idx, d) => {
      let i = heapIdx.length;
      heapIdx.push(idx);
      heapD.push(d);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapD[p] <= heapD[i]) break;
        [heapIdx[p], heapIdx[i]] = [heapIdx[i], heapIdx[p]];
        [heapD[p], heapD[i]] = [heapD[i], heapD[p]];
        i = p;
      }
    };
    const pop = () => {
      const idx = heapIdx[0];
      const d = heapD[0];
      const lastIdx = heapIdx.pop();
      const lastD = heapD.pop();
      if (heapIdx.length) {
        heapIdx[0] = lastIdx;
        heapD[0] = lastD;
        let i = 0;
        for (;;) {
          let s = i;
          const l = i * 2 + 1;
          const r = l + 1;
          if (l < heapIdx.length && heapD[l] < heapD[s]) s = l;
          if (r < heapIdx.length && heapD[r] < heapD[s]) s = r;
          if (s === i) break;
          [heapIdx[i], heapIdx[s]] = [heapIdx[s], heapIdx[i]];
          [heapD[i], heapD[s]] = [heapD[s], heapD[i]];
          i = s;
        }
      }
      return [idx, d];
    };
    dist[startIdx] = 0;
    push(startIdx, 0);
    while (heapIdx.length) {
      const [u, du] = pop();
      if (du > dist[u]) continue;
      const ur = Math.floor(u / cols);
      const uc = u - ur * cols;
      for (const [dc, dr, cost] of DIRS) {
        const nc = uc + dc;
        const nr = ur + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const v = nr * cols + nc;
        if (!ok[v]) continue;
        // Pour un pas diagonal, éviter de traverser un coin bloqué.
        if (dc !== 0 && dr !== 0 && (!ok[ur * cols + nc] || !ok[nr * cols + uc])) continue;
        const nd = du + cost;
        if (nd < dist[v]) {
          dist[v] = nd;
          push(v, nd);
        }
      }
    }
    return dist;
  }

  return { step, cols, rows, ok, xs, zs, dijkstra };
}

function pickGridAnchors(grid, m, placeDef) {
  const picked = new Set();
  const addNearest = (x, z) => {
    const c0 = Math.max(0, Math.min(grid.cols - 1, Math.round((x - m.minX) / grid.step)));
    const r0 = Math.max(0, Math.min(grid.rows - 1, Math.round((z - m.minZ) / grid.step)));
    let best = -1;
    let bestD = Infinity;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const c = c0 + dc;
        const r = r0 + dr;
        if (c < 0 || c >= grid.cols || r < 0 || r >= grid.rows) continue;
        const idx = r * grid.cols + c;
        if (!grid.ok[idx]) continue;
        const d = Math.hypot(grid.xs[c] - x, grid.zs[r] - z);
        if (d < bestD) {
          bestD = d;
          best = idx;
        }
      }
    }
    if (best >= 0) picked.add(best);
  };
  // Points près de chaque sommet du contour, des sorties et d'un maillage régulier.
  for (const [vx, vz] of placeDef.walkMask.area) addNearest(vx, vz);
  for (const ex of placeDef.exits?.items ?? []) {
    if (ex.zone) addNearest((ex.zone[0] + ex.zone[2]) / 2, (ex.zone[1] + ex.zone[3]) / 2);
  }
  const stepC = Math.max(1, Math.floor(grid.cols / 5));
  const stepR = Math.max(1, Math.floor(grid.rows / 4));
  for (let r = 1; r < grid.rows; r += stepR) {
    for (let c = 1; c < grid.cols; c += stepC) {
      if (grid.ok[r * grid.cols + c]) picked.add(r * grid.cols + c);
    }
  }
  return [...picked];
}

describe('coins rentrants du sol : aucun détour absurde (séance 98)', () => {
  it('accueil : sortir du couloir vers la droite contourne le pilier sans repartir vers les paniers rouges', () => {
    const m = compileMask(accueil.walkMask);
    const path = findPath(m, 2000, 310, 2600, 180);
    for (const [x] of path) expect(x).toBeGreaterThanOrEqual(1990);
    expect(pathLength(2000, 310, path)).toBeLessThan(660);
  });

  it('rayon 1 : aller vers l’arche centrale depuis la droite ne redescend pas vers le présentoir', () => {
    const path = findPath(mask, 2380, 255, 2030, 315);
    for (const [, z] of path) expect(z).toBeGreaterThanOrEqual(235);
    expect(pathLength(2380, 255, path)).toBeLessThan(390);
  });

  it('rayon 2 : aller vers l’ouverture retour depuis la droite ne remonte pas vers la pile de cartons', () => {
    const m = compileMask(rayon2.walkMask);
    const path = findPath(m, 2450, -180, 2170, -235);
    for (const [, z] of path) expect(z).toBeLessThanOrEqual(-160);
    expect(pathLength(2450, -180, path)).toBeLessThan(330);
  });

  it('garde-fou général (tous les lieux présents et futurs) : findPath reste proche du plus court chemin sur grille fine', () => {
    const dir = 'src/data/places';
    const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
    expect(files.length).toBeGreaterThanOrEqual(4);
    const bad = [];
    for (const f of files) {
      const pl = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      const proj = createProjection(pl.projection, { depthScale: 1 });
      const fp = { rx: config.walk.footRadiusX, rz: config.walk.footRadiusZ, scaleAt: (z) => scaleAt(proj, z) };
      for (const [label, m] of [['brut', compileMask(pl.walkMask)], ['empreinte', compileMask(pl.walkMask, fp)]]) {
        const grid = buildRefGrid(m);
        const anchors = pickGridAnchors(grid, m, pl);
        for (const aIdx of anchors) {
          const dist = grid.dijkstra(aIdx);
          const ax = grid.xs[aIdx % grid.cols];
          const az = grid.zs[Math.floor(aIdx / grid.cols)];
          for (const bIdx of anchors) {
            if (bIdx <= aIdx) continue;
            const ref = dist[bIdx];
            if (!Number.isFinite(ref) || ref === 0) continue;
            const bx = grid.xs[bIdx % grid.cols];
            const bz = grid.zs[Math.floor(bIdx / grid.cols)];
            const path = findPath(m, ax, az, bx, bz);
            const got = pathLength(ax, az, path);
            // Tolérance : écart discret de la grille fine + marge d'évitement aux coins.
            const limit = ref * 1.15 + grid.step * 3;
            if (got > limit) {
              bad.push(`${pl.id}[${label}] (${ax},${az})→(${bx},${bz}) : jeu ${Math.round(got)} px vs réf ${Math.round(ref)} px (max ${Math.round(limit)})`);
            }
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
