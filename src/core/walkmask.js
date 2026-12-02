// Masque de zone de marche : un polygone où l'on peut marcher, moins des obstacles.
// Coordonnées du monde : x le long du rayon, z la profondeur (0 = devant, plus grand = vers le fond).
//
// Empreinte au sol (séance 102, docs/ARCHITECTURE.md §11) :
// Les JSON des lieux tracent le sol au ras visuel du décor. Quand une empreinte { rx, rz, scaleAt }
// est fournie à compileMask, la zone de marche est rétrécie vers l'intérieur (et chaque obstacle
// grossi vers l'extérieur) une seule fois au chargement, selon la perspective (scaleAt) :
// en jeu, le héros reste un simple point dans cette zone rétrécie (0 calcul supplémentaire par pas).

function flatten(points) {
  const out = new Float64Array(points.length * 2);
  points.forEach(([x, z], i) => {
    out[i * 2] = x;
    out[i * 2 + 1] = z;
  });
  return out;
}

function signedArea2(poly) {
  let a = 0;
  const n = poly.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    a += poly[i * 2] * poly[j * 2 + 1] - poly[j * 2] * poly[i * 2 + 1];
  }
  return a;
}

// Décale un polygone simple vers l'intérieur (inward=true) ou l'extérieur (inward=false)
// d'une empreinte elliptique (rx, rz) mise à l'échelle par scaleAt(z).
// Comme scaleAt(z) est affine en z, décaler les deux extrémités de chaque bord selon leur
// propre profondeur produit le polygone rétréci exact en perspective (murs verticaux et obliques compris).
function offsetPolygon(poly, footprint, inward) {
  const rx = footprint?.rx ?? 0;
  const rz = footprint?.rz ?? 0;
  const n = poly.length / 2;
  if (n < 3 || (rx <= 0 && rz <= 0)) return poly;
  const scaleFn = footprint.scaleAt ?? (() => 1);
  const sign = Math.sign(signedArea2(poly)) || 1;
  const dir = inward ? sign : -sign;

  const shiftPoint = (x, z, nx, nz) => {
    // 1 itération de point fixe pour évaluer scaleAt à la profondeur z' réelle du centre des pieds.
    const s0 = scaleFn(z);
    const d0 = Math.hypot(nx * rx * s0, nz * rz * s0);
    const s1 = scaleFn(z + nz * d0);
    const d = Math.hypot(nx * rx * s1, nz * rz * s1);
    return [x + nx * d, z + nz * d];
  };

  // Construire les droites décalées de chaque bord non dégénéré.
  const edges = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = poly[i * 2], az = poly[i * 2 + 1];
    const bx = poly[j * 2], bz = poly[j * 2 + 1];
    const ex = bx - ax, ez = bz - az;
    const len = Math.hypot(ex, ez);
    if (len < 1e-6) continue;
    const nx = (-ez / len) * dir;
    const nz = (ex / len) * dir;
    const a = shiftPoint(ax, az, nx, nz);
    const b = shiftPoint(bx, bz, nx, nz);
    edges.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], vx: b[0] - a[0], vz: b[1] - a[1], ox: ax, oz: az });
  }

  const m = edges.length;
  if (m < 3) return poly;
  const pts = [];
  for (let i = 0; i < m; i++) {
    const e1 = edges[(i - 1 + m) % m];
    const e2 = edges[i];
    const det = e1.vx * e2.vz - e1.vz * e2.vx;
    if (Math.abs(det) > 1e-6) {
      const t = ((e2.ax - e1.ax) * e2.vz - (e2.az - e1.az) * e2.vx) / det;
      const px = e1.ax + e1.vx * t;
      const pz = e1.az + e1.vz * t;
      const s = scaleFn(e2.oz);
      const maxMiter = 2.5 * Math.hypot(rx * s, rz * s) + 2;
      if (Math.hypot(px - e2.ox, pz - e2.oz) <= maxMiter) {
        pts.push([px, pz]);
      } else {
        // Angle très aigu : biseau propre plutôt qu'une pointe démesurée.
        pts.push([e1.bx, e1.bz], [e2.ax, e2.az]);
      }
    } else {
      pts.push([(e1.bx + e2.ax) / 2, (e1.bz + e2.az) / 2]);
    }
  }
  return flatten(pts);
}

function boundsOf(poly) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < poly.length; i += 2) {
    const x = poly[i], z = poly[i + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

// Prépare le masque décrit dans les données d'un lieu (une seule fois, au chargement).
// footprint (optionnel) : { rx, rz, scaleAt } — rétrécit le sol et grossit les obstacles de l'empreinte des pieds.
export function compileMask(data, footprint = null) {
  const rawArea = flatten(data.area);
  const rawObstacles = (data.obstacles ?? []).map((o) => flatten(o.points));
  const area = footprint ? offsetPolygon(rawArea, footprint, true) : rawArea;
  const obstacles = footprint ? rawObstacles.map((o) => offsetPolygon(o, footprint, false)) : rawObstacles.slice();
  const b = boundsOf(area);
  return {
    area,
    obstacles,
    rawArea,
    rawObstacles,
    // Rectangle englobant la zone praticable : un point visé hors du sol y est ramené.
    minX: b.minX, maxX: b.maxX,
    minZ: b.minZ, maxZ: b.maxZ,
  };
}

// Recalcule en place le masque rétréci quand le joueur change l'empreinte des pieds dans ⚙,
// tout en préservant les obstacles déjà retirés (ex. pile de cartons renversée).
export function updateMaskFootprint(mask, footprint) {
  mask.area = footprint ? offsetPolygon(mask.rawArea, footprint, true) : mask.rawArea;
  for (let i = 0; i < mask.rawObstacles.length; i++) {
    if (mask.obstacles[i].length === 0) continue; // obstacle déjà retiré en jeu
    mask.obstacles[i] = footprint ? offsetPolygon(mask.rawObstacles[i], footprint, false) : mask.rawObstacles[i];
  }
  const b = boundsOf(mask.area);
  mask.minX = b.minX;
  mask.maxX = b.maxX;
  mask.minZ = b.minZ;
  mask.maxZ = b.maxZ;
  return mask;
}

// Un point touché hors du sol (sur une étagère, sur le rayon de devant…) est ramené au bord
// de la zone, un tout petit peu à l'intérieur : le personnage va jusqu'à la limite.
const EDGE_INSET = 1;
export function clampToBounds(mask, out) {
  out.x = Math.min(mask.maxX - EDGE_INSET, Math.max(mask.minX + EDGE_INSET, out.x));
  out.z = Math.min(mask.maxZ - EDGE_INSET, Math.max(mask.minZ + EDGE_INSET, out.z));
  return out;
}

// Point dans un polygone (règle pair-impair), sans créer d'objet.
export function pointInPolygon(poly, x, z) {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const xi = poly[i], zi = poly[i + 1];
    const xj = poly[j], zj = poly[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function isWalkable(mask, x, z) {
  if (!pointInPolygon(mask.area, x, z)) return false;
  for (let i = 0; i < mask.obstacles.length; i++) {
    if (pointInPolygon(mask.obstacles[i], x, z)) return false;
  }
  return true;
}
