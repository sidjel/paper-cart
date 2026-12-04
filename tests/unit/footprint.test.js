import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compileMask, isWalkable, pointInPolygon, updateMaskFootprint } from '../../src/core/walkmask.js';
import { findPath } from '../../src/core/pathfinding.js';
import { edgeBounds } from '../../src/core/places.js';
import { createProjection, scaleAt } from '../../src/scene/projection.js';
import { config } from '../../src/config.js';
import accueil from '../../src/data/places/accueil.json';
import rayon from '../../src/data/places/rayon-essai.json';

const ALL_PLACES = readdirSync('src/data/places')
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => JSON.parse(readFileSync(join('src/data/places', f), 'utf8')));

function heroFootprint(placeDef) {
  const proj = createProjection(placeDef.projection, { depthScale: 1 });
  return {
    rx: config.walk.footRadiusX ?? 46,
    rz: config.walk.footRadiusZ ?? 20,
    scaleAt: (z) => scaleAt(proj, z),
  };
}

// Distance carrée minimale entre le centre (x, z) et un segment du polygone, en coordonnées
// normées par l'ellipse des pieds (rx, rz) : < 1 signifie que l'empreinte déborde sur le bord.
function minEllipseEdgeDist2(poly, x, z, rx, rz) {
  let best = Infinity;
  const n = poly.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = (poly[i * 2] - x) / rx;
    const az = (poly[i * 2 + 1] - z) / rz;
    const bx = (poly[j * 2] - x) / rx;
    const bz = (poly[j * 2 + 1] - z) / rz;
    const ex = bx - ax;
    const ez = bz - az;
    const len2 = ex * ex + ez * ez;
    const t = len2 > 1e-12 ? Math.max(0, Math.min(1, -(ax * ex + az * ez) / len2)) : 0;
    const dx = ax + ex * t;
    const dz = az + ez * t;
    const d2 = dx * dx + dz * dz;
    if (d2 < best) best = d2;
  }
  return best;
}

describe('empreinte des pieds au sol (séance 102)', () => {
  it('reproduit les 4 cas des captures : les pieds ne peuvent plus mordre sur l’arche, les piliers ni le mur bleu', () => {
    const mRayon = compileMask(rayon.walkMask, heroFootprint(rayon));
    // Capture 1 : montant gauche de l'arche (x = 1855 depuis la séance 114) → le centre ne peut pas s'y coller
    expect(isWalkable(mRayon, 1862, 310)).toBe(false);
    // Capture 2 : pied du pilier gauche de l'arche (z = 276) → le talon ne monte plus sur le pilier
    expect(isWalkable(mRayon, 1760, 274)).toBe(false);
    // Captures 3 & 4 : mur bleu gauche et pilier « ← Accueil »
    expect(isWalkable(mRayon, 200, 247)).toBe(false);
    expect(isWalkable(mRayon, 550, 274)).toBe(false);
    // Et juste devant, à bonne distance des murs, on marche normalement
    expect(isWalkable(mRayon, 2030, 310)).toBe(true);
    expect(isWalkable(mRayon, 1900, 240)).toBe(true);

    const mAccueil = compileMask(accueil.walkMask, heroFootprint(accueil));
    expect(isWalkable(mAccueil, 2200, 268)).toBe(false);
    expect(isWalkable(mAccueil, 1326, 222)).toBe(false);
  });

  it('garde-fou tous lieux : dans chaque lieu, l’empreinte des pieds ne déborde jamais sur un mur ou un obstacle', () => {
    const violations = [];
    for (const pl of ALL_PLACES) {
      const fp = heroFootprint(pl);
      const raw = compileMask(pl.walkMask);
      const shrunk = compileMask(pl.walkMask, fp);
      const stepX = Math.max(25, Math.round((raw.maxX - raw.minX) / 80));
      const stepZ = Math.max(15, Math.round((raw.maxZ - raw.minZ) / 40));
      let tested = 0;
      for (let z = raw.minZ; z <= raw.maxZ; z += stepZ) {
        for (let x = raw.minX; x <= raw.maxX; x += stepX) {
          if (!isWalkable(shrunk, x, z)) continue;
          tested++;
          const s = fp.scaleAt(z);
          const rx = fp.rx * s;
          const rz = fp.rz * s;
          if (!pointInPolygon(raw.area, x, z)) {
            violations.push(`${pl.id} (${x},${z}) hors sol brut`);
            continue;
          }
          // Tolérance 0.92 (petit écart d'arrondi de perspective sur les coins très inclinés)
          const dArea = minEllipseEdgeDist2(raw.area, x, z, rx, rz);
          if (dArea < 0.92) {
            violations.push(`${pl.id} (${x},${z}) déborde sur un mur (d²=${dArea.toFixed(2)})`);
          }
          for (const obs of raw.obstacles) {
            if (pointInPolygon(obs, x, z) || minEllipseEdgeDist2(obs, x, z, rx, rz) < 0.92) {
              violations.push(`${pl.id} (${x},${z}) déborde sur un obstacle`);
            }
          }
        }
      }
      expect(tested, `${pl.id} a des points praticables`).toBeGreaterThan(20);
    }
    expect(violations.slice(0, 10)).toEqual([]);
  });

  it('garde-fou tous lieux : avec l’empreinte active, chaque départ, arrivée, sortie et standAt reste praticable', () => {
    const byId = Object.fromEntries(ALL_PLACES.map((p) => [p.id, p]));
    const masks = Object.fromEntries(ALL_PLACES.map((p) => [p.id, compileMask(p.walkMask, heroFootprint(p))]));

    for (const pl of ALL_PLACES) {
      const m = masks[pl.id];
      expect(isWalkable(m, pl.spawn[0], pl.spawn[1]), `${pl.id} spawn`).toBe(true);

      for (const e of pl.exits?.items ?? []) {
        const dest = byId[e.to];
        expect(isWalkable(masks[dest.id], e.arrive[0], e.arrive[1]), `${pl.id} → ${e.id} arrive`).toBe(true);
        const midX = (e.zone[0] + e.zone[2]) / 2;
        const midZ = (e.zone[1] + e.zone[3]) / 2;
        expect(isWalkable(m, midX, midZ), `${pl.id} ${e.id} milieu zone`).toBe(true);
        const path = findPath(m, pl.spawn[0], pl.spawn[1], midX, midZ);
        const [gx, gz] = path[path.length - 1];
        expect(Math.hypot(gx - midX, gz - midZ), `${pl.id} ${e.id} atteignable depuis spawn`).toBeLessThan(20);
        if (e.edge) {
          const fp = heroFootprint(pl);
          const b = edgeBounds(e.edge, pl.size[0], fp.scaleAt(midZ));
          expect(isWalkable(m, b.outX, midZ), `${pl.id} ${e.id} outX (${Math.round(b.outX)}, ${midZ})`).toBe(true);
        }
      }

      for (const it of pl.looseProducts?.items ?? []) {
        for (const [x, z] of it.standAt) {
          expect(isWalkable(m, x, z), `${pl.id} ${it.product} standAt (${x},${z})`).toBe(true);
        }
      }

      if (pl.hotesse) {
        expect(isWalkable(m, pl.hotesse.talkX, pl.hotesse.talkZ), `${pl.id} hotesse talk`).toBe(true);
      }
    }
  });

  it('updateMaskFootprint recalcule le masque à chaud sans réactiver un obstacle déjà retiré', () => {
    const m = compileMask(rayon.walkMask, heroFootprint(rayon));
    m.obstacles[0] = new Float64Array(0);
    updateMaskFootprint(m, { rx: 30, rz: 15, scaleAt: () => 1 });
    expect(m.obstacles[0].length).toBe(0);
    expect(m.obstacles[1].length).toBeGreaterThan(0);
  });
});
