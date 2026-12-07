// Contrôles automatiques de QA visuelle pour Paper Cart.
//
// Deux modes :
//   1. Mode CI (`--ci`) : pur JavaScript, ZERO dépendance externe (ni ffmpeg ni navigateur).
//      Lit les en-têtes WebP (RIFF / VP8 / VP8L / VP8X + drapeau alpha), PNG (IHDR / tRNS / IEND)
//      et SVG (XML valide + viewBox ou dimensions).
//      Contrôles bloquants : fichier lisible et non tronqué, dimensions <= 4096 px,
//      transparence non disparue par rapport à la version précédente (git).
//
//   2. Mode local (défaut) : exécute les contrôles d'en-tête puis lit les vrais pixels RGBA via ffmpeg.
//      Contrôles bloquants : fichier lisible, dimensions <= 4096 px, transparence réellement présente
//      (détecte aussi une transparence repeinte en opaque), aucun changement hors de la zone visée
//      (seuil tolérant la perte WebP, couleur des pixels invisibles ignorée).
//      Analyse qualité des contours sur TOUTE l'image (escalier 0<->255, liserés / restes de fond,
//      petits îlots et trous isolés), calibrée sur les assets déjà validés par l'auteur.
//
// Usage CLI :
//   node tools/qa_visuelle_check.mjs --ci [--base HEAD] [fichiers...]
//   node tools/qa_visuelle_check.mjs <fichier> [--ref git:HEAD|<chemin>] [--zone x,y,w,h ...] [--json]

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const MAX_DIMENSION = 4096;

// Anciens assets de premier plan / salle de test > 4096 px déjà connus et réduits au chargement
// par src/scene/assets.js (.agents/rules/scene.md). Tout nouvel asset > 4096 px reste bloqué.
const LEGACY_OVER_4096 = new Map([
  ['public/art/rayon-essai/rayon-avant.webp', [4300, 175]],
  ['public/art/rayon-2/rayon2-avant.webp', [4300, 150]],
  ['public/art/placeholder/rayon2-avant.svg', [4300, 150]],
  ['public/art/placeholder/salle-test-fond.svg', [5400, 3240]],
]);

// Seuils calibrés sur les images validées par l'auteur (séance 114) :
// - Héros (heros-e/s-idle)      : hardPct 4.3-5.5%, fringePct 0.0%, lightPct 0.0%
// - Mamie (mamie-sheet)         : hardPct 8.6%,     fringePct 9.1%, lightPct 7.1%
// - Présentoirs face/profil     : hardPct 0.0%,     fringePct 18.6-28.2%, lightPct 0.6-15.3%
// - Produits (pomme, banane)    : hardPct 0.0%,     fringePct 3.0-4.0%, lightPct 0.8-1.1%
// - Rayon 1 (verrières/arche)   : hardPct 42.6-53.8%, fringePct 44.7-68.1%, lightPct 19.4-28.8%
const CONTOUR_THRESHOLDS = {
  hardPct: 20,      // part des pixels de bord en passage brutal 0 <-> 255 (escalier)
  fringePct: 35,    // part des pixels de bord s'écartant fortement de l'intérieur opaque voisin
  lightPct: 18,     // part des pixels de bord nettement plus clairs (restes blanc/crème/ciel)
  maxIslandsPer10k: 25,
  maxHolesPer10k: 45,
};

// Tolérances WebP pour le contrôle « changement hors de la zone visée »
const DIFF_DEFAULTS = {
  rgbTol: 28,       // tolère la perte de réenregistrement WebP (q92 -> q85)
  alphaTol: 24,
  minClusterPx: 4,  // au moins 4 pixels connexes (ou 6 px au total) au-delà du seuil pour éviter le bruit 1 px
  minTotalPx: 6,
};

function sha256Buffer(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

export function sha256File(filePath) {
  return sha256Buffer(readFileSync(filePath));
}

// ============================================================================
// 1. Parseur d'en-têtes pur JavaScript (mode CI : 0 dépendance, 0 ffmpeg)
// ============================================================================

function parseWebpHeader(buf) {
  if (buf.length < 16) return { ok: false, error: 'WebP trop court (< 16 octets)' };
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    return { ok: false, error: 'En-tête RIFF/WEBP invalide' };
  }
  const riffSize = buf.readUInt32LE(4);
  if (riffSize + 8 > buf.length) {
    return { ok: false, error: `WebP tronqué (attendu ${riffSize + 8} octets, reçu ${buf.length})` };
  }
  const fourcc = buf.toString('ascii', 12, 16);

  if (fourcc === 'VP8X') {
    if (buf.length < 30) return { ok: false, error: 'Chunk VP8X tronqué' };
    const flags = buf[20];
    const hasAlphaFlag = (flags & 0x10) !== 0;
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    // Parcourir les chunks pour vérifier l'intégrité et la présence d'ALPH/VP8L
    let pos = 12;
    let hasAlphChunk = false;
    let hasVp8lAlpha = false;
    while (pos + 8 <= riffSize + 8 && pos + 8 <= buf.length) {
      const id = buf.toString('ascii', pos, pos + 4);
      const sz = buf.readUInt32LE(pos + 4);
      const dataStart = pos + 8;
      if (dataStart + sz > buf.length) {
        return { ok: false, error: `Chunk WebP "${id}" tronqué` };
      }
      if (id === 'ALPH') hasAlphChunk = true;
      if (id === 'VP8L' && sz >= 5 && buf[dataStart] === 0x2f) {
        const bits = buf.readUInt32LE(dataStart + 1);
        if ((bits & (1 << 28)) !== 0) hasVp8lAlpha = true;
      }
      pos = dataStart + sz + (sz & 1);
    }
    return {
      ok: true,
      format: 'webp',
      codec: 'VP8X',
      width,
      height,
      hasAlpha: hasAlphaFlag || hasAlphChunk || hasVp8lAlpha,
    };
  }

  if (fourcc === 'VP8 ') {
    if (buf.length < 30) return { ok: false, error: 'Chunk VP8 tronqué' };
    // Frame tag (3 octets) + start code 9d 01 2a aux octets 23..25
    if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) {
      return { ok: false, error: 'Code de début VP8 invalide (image corrompue ou non-keyframe)' };
    }
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { ok: true, format: 'webp', codec: 'VP8', width, height, hasAlpha: false };
  }

  if (fourcc === 'VP8L') {
    if (buf.length < 25) return { ok: false, error: 'Chunk VP8L tronqué' };
    if (buf[20] !== 0x2f) return { ok: false, error: 'Signature VP8L invalide' };
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    const hasAlpha = ((bits >> 28) & 1) === 1;
    return { ok: true, format: 'webp', codec: 'VP8L', width, height, hasAlpha };
  }

  return { ok: false, error: `Type de chunk WebP inconnu : ${fourcc}` };
}

function parsePngHeader(buf) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length < 33) return { ok: false, error: 'PNG trop court (< 33 octets)' };
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) return { ok: false, error: 'Signature PNG invalide' };
  }
  if (buf.toString('ascii', 12, 16) !== 'IHDR') {
    return { ok: false, error: 'Chunk IHDR manquant en tête du PNG' };
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const colorType = buf[25];
  let hasAlpha = colorType === 4 || colorType === 6;

  // Vérifier les chunks jusqu'à IEND (détecte les fichiers tronqués + tRNS sur palette)
  let pos = 8;
  let sawIend = false;
  while (pos + 12 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const next = pos + 12 + len;
    if (next > buf.length) {
      return { ok: false, error: `Chunk PNG "${type}" tronqué` };
    }
    if (type === 'tRNS') hasAlpha = true;
    if (type === 'IEND') {
      sawIend = true;
      break;
    }
    pos = next;
  }
  if (!sawIend) return { ok: false, error: 'Chunk IEND manquant (PNG tronqué)' };

  return { ok: true, format: 'png', colorType, width, height, hasAlpha };
}

function parseSvgHeader(buf) {
  const text = buf.toString('utf8').trim();
  if (!text.includes('<svg') || !text.includes('</svg>')) {
    return { ok: false, error: 'SVG invalide (balise <svg> ou </svg> manquante)' };
  }
  const openTag = text.match(/<svg\b[^>]*>/i)?.[0];
  if (!openTag) return { ok: false, error: 'Balise ouvrante <svg> introuvable' };

  const vb = openTag.match(/\bviewBox\s*=\s*["']\s*([-\d.]+)[,\s]+([-\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*["']/i);
  const wAttr = openTag.match(/\bwidth\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
  const hAttr = openTag.match(/\bheight\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);

  let width = 0;
  let height = 0;
  if (wAttr && hAttr) {
    width = Math.round(Number(wAttr[1]));
    height = Math.round(Number(hAttr[1]));
  } else if (vb) {
    width = Math.round(Number(vb[3]));
    height = Math.round(Number(vb[4]));
  } else {
    return { ok: false, error: 'SVG sans dimensions ni viewBox' };
  }
  if (!(width > 0 && height > 0)) {
    return { ok: false, error: `Dimensions SVG invalides (${width}x${height})` };
  }
  return { ok: true, format: 'svg', width, height, hasAlpha: true };
}

export function parseImageHeader(buf, fileName = '') {
  const ext = extname(fileName).toLowerCase();
  if (ext === '.webp' || (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')) {
    return parseWebpHeader(buf);
  }
  if (ext === '.png' || (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47)) {
    return parsePngHeader(buf);
  }
  if (ext === '.svg') {
    return parseSvgHeader(buf);
  }
  return { ok: false, error: `Format non pris en charge : ${ext || 'inconnu'}` };
}

function readGitFileBuffer(repoRoot, gitRef, relPath) {
  const posixRel = relPath.replace(/\\/g, '/');
  try {
    return execFileSync('git', ['show', `${gitRef}:${posixRel}`], {
      cwd: repoRoot,
      maxBuffer: 1 << 27,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
}

export function checkHeaderBuffer(buf, fileName, prevBuf = null) {
  const errors = [];
  const info = parseImageHeader(buf, fileName);
  if (!info.ok) {
    return { ok: false, info, errors: [info.error] };
  }
  const normName = String(fileName).replace(/\\/g, '/');
  const legacy = [...LEGACY_OVER_4096.entries()].find(([k]) => normName.endsWith(k))?.[1];
  const maxW = legacy ? legacy[0] : MAX_DIMENSION;
  const maxH = legacy ? legacy[1] : MAX_DIMENSION;
  if (info.width > maxW || info.height > maxH) {
    errors.push(`Dimensions hors limite GPU : ${info.width}×${info.height} (max ${MAX_DIMENSION} px)`);
  }
  if (info.width <= 0 || info.height <= 0) {
    errors.push(`Dimensions nulles : ${info.width}×${info.height}`);
  }
  if (prevBuf) {
    const prev = parseImageHeader(prevBuf, fileName);
    if (prev.ok && prev.hasAlpha && !info.hasAlpha) {
      errors.push(`Transparence perdue par rapport à la référence (en-tête ${prev.codec || prev.format} alpha → ${info.codec || info.format} opaque)`);
    }
  }
  return { ok: errors.length === 0, info, errors };
}

// ============================================================================
// 2. Décodage RGBA local (ffmpeg) & contrôles pixels / zones / contours
// ============================================================================

export function decodeRgbaFfmpeg(filePath) {
  const buf = readFileSync(filePath);
  const hdr = parseImageHeader(buf, filePath);
  if (!hdr.ok) throw new Error(hdr.error);
  const rgba = execFileSync(
    FFMPEG,
    ['-v', 'error', '-i', filePath, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
    { maxBuffer: 1 << 28 },
  );
  const expected = hdr.width * hdr.height * 4;
  if (rgba.length !== expected) {
    throw new Error(`Décodage RGBA incomplet (${rgba.length} octets, attendu ${expected})`);
  }
  return { width: hdr.width, height: hdr.height, rgba, header: hdr };
}

export function decodeRgbaFromBuffer(buf, fileName = 'img.webp') {
  const hdr = parseImageHeader(buf, fileName);
  if (!hdr.ok) throw new Error(hdr.error);
  const rgba = execFileSync(
    FFMPEG,
    ['-v', 'error', '-i', 'pipe:0', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
    { input: buf, maxBuffer: 1 << 28 },
  );
  const expected = hdr.width * hdr.height * 4;
  if (rgba.length !== expected) {
    throw new Error(`Décodage RGBA incomplet (${rgba.length} octets, attendu ${expected})`);
  }
  return { width: hdr.width, height: hdr.height, rgba, header: hdr };
}

export function countTransparencyPixels(rgba, width, height) {
  let transparent = 0;
  let semi = 0;
  let opaque = 0;
  const total = width * height;
  for (let i = 0; i < total; i++) {
    const a = rgba[i * 4 + 3];
    if (a <= 15) transparent++;
    else if (a < 240) semi++;
    else opaque++;
  }
  return { total, transparent, semi, opaque, hasRealTransparency: transparent > 0 || semi > 0 };
}

// Vérifie les différences hors des zones visées (tolérant le WebP, ignorant RGB des pixels invisibles).
// Retourne { ok, outsideChangedPx, maxClusterPx, changedBoxes, diffMask }
export function compareRgbaWithRef(cur, ref, zones = [], opts = {}) {
  const { rgbTol, alphaTol, minClusterPx, minTotalPx } = { ...DIFF_DEFAULTS, ...opts };
  if (cur.width !== ref.width || cur.height !== ref.height) {
    return {
      ok: false,
      dimensionMismatch: true,
      error: `Dimensions changées : ${ref.width}×${ref.height} → ${cur.width}×${cur.height}`,
      outsideChangedPx: 0,
      maxClusterPx: 0,
      changedBoxes: [],
      diffMask: null,
    };
  }
  const w = cur.width;
  const h = cur.height;
  const diffMask = new Uint8Array(w * h); // 1 = changé dans zone (ou sans zone), 2 = changé HORS zone
  const inAnyZone = (x, y) => zones.some((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);

  let totalChanged = 0;
  let outsideChangedPx = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      const a1 = cur.rgba[p + 3];
      const a0 = ref.rgba[p + 3];
      // Couleur des pixels invisibles ignorée si les deux sont transparents
      if (a1 <= 15 && a0 <= 15) continue;

      const da = Math.abs(a1 - a0);
      const dr = Math.abs(cur.rgba[p] - ref.rgba[p]);
      const dg = Math.abs(cur.rgba[p + 1] - ref.rgba[p + 1]);
      const db = Math.abs(cur.rgba[p + 2] - ref.rgba[p + 2]);
      const dRgb = Math.max(dr, dg, db);

      if (da > alphaTol || dRgb > rgbTol) {
        totalChanged++;
        if (zones.length > 0 && !inAnyZone(x, y)) {
          diffMask[idx] = 2;
          outsideChangedPx++;
        } else {
          diffMask[idx] = 1;
        }
      }
    }
  }

  // Regrouper les pixels modifiés (diffMask > 0) en boîtes englobantes (grille grossière 16 px pour rapidité)
  const changedBoxes = extractBoxesFromMask(diffMask, w, h, (v) => v > 0, 16, 24);
  const outsideBoxes = zones.length > 0 ? extractBoxesFromMask(diffMask, w, h, (v) => v === 2, 8, 12) : [];

  // Calculer la plus grosse composante connexe hors zone (évite qu'un pixel isolé de compression ne bloque)
  let maxClusterPx = 0;
  if (outsideChangedPx > 0) {
    const vis = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (diffMask[i] !== 2 || vis[i]) continue;
      const q = [i];
      vis[i] = 1;
      for (let hq = 0; hq < q.length; hq++) {
        const c = q[hq];
        const cx = c % w;
        const cy = (c - cx) / w;
        if (cx > 0 && diffMask[c - 1] === 2 && !vis[c - 1]) { vis[c - 1] = 1; q.push(c - 1); }
        if (cx + 1 < w && diffMask[c + 1] === 2 && !vis[c + 1]) { vis[c + 1] = 1; q.push(c + 1); }
        if (cy > 0 && diffMask[c - w] === 2 && !vis[c - w]) { vis[c - w] = 1; q.push(c - w); }
        if (cy + 1 < h && diffMask[c + w] === 2 && !vis[c + w]) { vis[c + w] = 1; q.push(c + w); }
      }
      if (q.length > maxClusterPx) maxClusterPx = q.length;
    }
  }

  const outsideFail = zones.length > 0 && (maxClusterPx >= minClusterPx || outsideChangedPx >= minTotalPx * 4);
  return {
    ok: !outsideFail,
    totalChanged,
    outsideChangedPx,
    maxClusterPx,
    changedBoxes,
    outsideBoxes,
    diffMask,
  };
}

// Regroupe les pixels d'un masque en boîtes englobantes propres (cellules de `cell` px, fusionnées à distance `mergeGap`).
function extractBoxesFromMask(mask, w, h, pred, cell = 16, mergeGap = 24) {
  const gw = Math.ceil(w / cell);
  const gh = Math.ceil(h / cell);
  const grid = new Uint8Array(gw * gh);
  const cellCounts = new Uint32Array(gw * gh);

  for (let y = 0; y < h; y++) {
    const gy = (y / cell) | 0;
    for (let x = 0; x < w; x++) {
      if (pred(mask[y * w + x])) {
        const gi = gy * gw + ((x / cell) | 0);
        grid[gi] = 1;
        cellCounts[gi]++;
      }
    }
  }

  const vis = new Uint8Array(gw * gh);
  const rawBoxes = [];
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const gi = gy * gw + gx;
      if (!grid[gi] || vis[gi]) continue;
      const q = [gi];
      vis[gi] = 1;
      let minX = gx, maxX = gx, minY = gy, maxY = gy, pixels = 0;
      for (let hq = 0; hq < q.length; hq++) {
        const cur = q[hq];
        pixels += cellCounts[cur];
        const cx = cur % gw;
        const cy = (cur - cx) / gw;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
            const ni = ny * gw + nx;
            if (grid[ni] && !vis[ni]) { vis[ni] = 1; q.push(ni); }
          }
        }
      }
      rawBoxes.push({
        x: Math.max(0, minX * cell),
        y: Math.max(0, minY * cell),
        w: Math.min(w, (maxX + 1) * cell) - Math.max(0, minX * cell),
        h: Math.min(h, (maxY + 1) * cell) - Math.max(0, minY * cell),
        pixels,
      });
    }
  }

  // Fusionner les boîtes très proches
  const merged = [];
  for (const b of rawBoxes.sort((a, c) => c.pixels - a.pixels)) {
    let didMerge = false;
    for (const m of merged) {
      if (
        b.x <= m.x + m.w + mergeGap &&
        b.x + b.w + mergeGap >= m.x &&
        b.y <= m.y + m.h + mergeGap &&
        b.y + b.h + mergeGap >= m.y
      ) {
        const x0 = Math.min(m.x, b.x);
        const y0 = Math.min(m.y, b.y);
        const x1 = Math.max(m.x + m.w, b.x + b.w);
        const y1 = Math.max(m.y + m.h, b.y + b.h);
        m.x = x0; m.y = y0; m.w = x1 - x0; m.h = y1 - y0; m.pixels += b.pixels;
        didMerge = true;
        break;
      }
    }
    if (!didMerge) merged.push({ ...b });
  }
  return merged.sort((a, b) => b.pixels - a.pixels);
}

// ============================================================================
// 3. Analyse qualité des contours sur TOUTE l'image (escalier, liserés, îlots)
// ============================================================================

export function analyzeContoursRgba(rgba, w, h, thresholds = CONTOUR_THRESHOLDS) {
  const alphaAt = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : rgba[(y * w + x) * 4 + 3]);

  // Intérieur opaque profond (>= 2 px d'un pixel non opaque)
  const isDeepInterior = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (rgba[idx * 4 + 3] < 240) continue;
      if (
        rgba[((y - 1) * w + x) * 4 + 3] >= 240 &&
        rgba[((y + 1) * w + x) * 4 + 3] >= 240 &&
        rgba[(y * w + x - 1) * 4 + 3] >= 240 &&
        rgba[(y * w + x + 1) * 4 + 3] >= 240
      ) {
        isDeepInterior[idx] = 1;
      }
    }
  }

  // suspectMask : bit 1 = hardEdge (escalier 0<->255), bit 2 = lightFringe (reste clair), bit 4 = hueFringe (autre teinte)
  const suspectMask = new Uint8Array(w * h);
  const edgeMask = new Uint8Array(w * h);

  let totalEdge = 0;
  let hardEdge = 0;
  let stairEdge = 0;
  let fringeEdge = 0;
  let lightFringe = 0;
  let hueFringe = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const a = rgba[idx * 4 + 3];
      if (a <= 15) continue;

      const tH = alphaAt(x - 1, y) <= 15 || alphaAt(x + 1, y) <= 15;
      const tV = alphaAt(x, y - 1) <= 15 || alphaAt(x, y + 1) <= 15;
      const touchesTrans = tH || tV;
      const isSemi = a < 240;

      if (!touchesTrans && !isSemi) continue;
      // Exclure les surfaces semi-transparentes intérieures (ex. vitres plexiglas) loin d'un bord alpha=0
      if (!touchesTrans && isSemi) {
        let nearTrans = false;
        for (let dy = -2; dy <= 2 && !nearTrans; dy++) {
          for (let dx = -2; dx <= 2 && !nearTrans; dx++) {
            if (alphaAt(x + dx, y + dy) <= 15) nearTrans = true;
          }
        }
        if (!nearTrans) continue;
      }

      edgeMask[idx] = 1;
      totalEdge++;
      const isHard = a >= 240 && touchesTrans;
      if (isHard) {
        hardEdge++;
        suspectMask[idx] |= 1;
        if (tH && tV) stairEdge++;
      }

      // Couleur de l'intérieur opaque voisin (rayon 2..4 px)
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 < 4 || d2 > 16) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const nidx = ny * w + nx;
          if (isDeepInterior[nidx]) {
            sr += rgba[nidx * 4];
            sg += rgba[nidx * 4 + 1];
            sb += rgba[nidx * 4 + 2];
            cnt++;
          }
        }
      }

      if (cnt >= 3) {
        const mr = sr / cnt, mg = sg / cnt, mb = sb / cnt;
        const r = rgba[idx * 4], g = rgba[idx * 4 + 1], b = rgba[idx * 4 + 2];
        const dist = Math.hypot(r - mr, g - mg, b - mb);
        const lumEdge = 0.299 * r + 0.587 * g + 0.114 * b;
        const lumIn = 0.299 * mr + 0.587 * mg + 0.114 * mb;
        if (dist > 65) {
          fringeEdge++;
          if (lumEdge - lumIn > 45) {
            lightFringe++;
            suspectMask[idx] |= 2;
          } else {
            hueFringe++;
            suspectMask[idx] |= 4;
          }
        }
      }
    }
  }

  // Petits îlots opaques (<= 12 px) et petits trous isolés (<= 8 px)
  const visO = new Uint8Array(w * h);
  let islands = 0;
  for (let i = 0; i < w * h; i++) {
    if (visO[i] || rgba[i * 4 + 3] <= 15) continue;
    const q = [i]; visO[i] = 1;
    for (let hq = 0; hq < q.length; hq++) {
      const c = q[hq];
      const cx = c % w, cy = (c - cx) / w;
      if (cx > 0 && !visO[c - 1] && rgba[(c - 1) * 4 + 3] > 15) { visO[c - 1] = 1; q.push(c - 1); }
      if (cx + 1 < w && !visO[c + 1] && rgba[(c + 1) * 4 + 3] > 15) { visO[c + 1] = 1; q.push(c + 1); }
      if (cy > 0 && !visO[c - w] && rgba[(c - w) * 4 + 3] > 15) { visO[c - w] = 1; q.push(c - w); }
      if (cy + 1 < h && !visO[c + w] && rgba[(c + w) * 4 + 3] > 15) { visO[c + w] = 1; q.push(c + w); }
    }
    if (q.length <= 12) islands++;
  }

  const visT = new Uint8Array(w * h);
  let holes = 0;
  for (let i = 0; i < w * h; i++) {
    if (visT[i] || rgba[i * 4 + 3] > 15) continue;
    const q = [i]; visT[i] = 1;
    let touchesBorder = false;
    for (let hq = 0; hq < q.length; hq++) {
      const c = q[hq];
      const cx = c % w, cy = (c - cx) / w;
      if (cx === 0 || cy === 0 || cx === w - 1 || cy === h - 1) touchesBorder = true;
      if (cx > 0 && !visT[c - 1] && rgba[(c - 1) * 4 + 3] <= 15) { visT[c - 1] = 1; q.push(c - 1); }
      if (cx + 1 < w && !visT[c + 1] && rgba[(c + 1) * 4 + 3] <= 15) { visT[c + 1] = 1; q.push(c + 1); }
      if (cy > 0 && !visT[c - w] && rgba[(c - w) * 4 + 3] <= 15) { visT[c - w] = 1; q.push(c - w); }
      if (cy + 1 < h && !visT[c + w] && rgba[(c + w) * 4 + 3] <= 15) { visT[c + w] = 1; q.push(c + w); }
    }
    if (!touchesBorder && q.length <= 8) holes++;
  }

  // Découpage automatique par zone de contour (regroupe les bords d'une même verrière / ouverture / objet)
  const regionBoxes = extractBoxesFromMask(edgeMask, w, h, (v) => v === 1, 24, 48);
  const pct = (a, b) => (b ? +(a * 100 / b).toFixed(1) : 0);

  const zones = regionBoxes.slice(0, 12).map((b, idx) => {
    let zEdge = 0, zHard = 0, zLight = 0, zHue = 0;
    for (let y = b.y; y < b.y + b.h; y++) {
      for (let x = b.x; x < b.x + b.w; x++) {
        const i = y * w + x;
        if (!edgeMask[i]) continue;
        zEdge++;
        const m = suspectMask[i];
        if (m & 1) zHard++;
        if (m & 2) zLight++;
        if (m & 4) zHue++;
      }
    }
    const hardPct = pct(zHard, zEdge);
    const lightPct = pct(zLight, zEdge);
    const huePct = pct(zHue, zEdge);
    const fringePct = pct(zLight + zHue, zEdge);
    const flags = [];
    if (zEdge >= 20 && hardPct > thresholds.hardPct) flags.push(`escalier ${hardPct}%`);
    if (zEdge >= 20 && fringePct > thresholds.fringePct) flags.push(`liseré/fond ${fringePct}%`);
    if (zEdge >= 20 && lightPct > thresholds.lightPct) flags.push(`restes clairs ${lightPct}%`);
    return {
      id: `zone-${idx + 1}`,
      box: { x: b.x, y: b.y, w: b.w, h: b.h },
      edgePx: zEdge,
      hardPct,
      fringePct,
      lightPct,
      huePct,
      suspect: flags.length > 0,
      flags,
    };
  });

  const hardPct = pct(hardEdge, totalEdge);
  const stairPct = pct(stairEdge, totalEdge);
  const fringePct = pct(fringeEdge, totalEdge);
  const lightPct = pct(lightFringe, totalEdge);
  const huePct = pct(hueFringe, totalEdge);
  const islandsPer10k = totalEdge ? +((islands * 10000) / totalEdge).toFixed(1) : 0;
  const holesPer10k = totalEdge ? +((holes * 10000) / totalEdge).toFixed(1) : 0;

  const warnings = [];
  if (totalEdge >= 20) {
    if (hardPct > thresholds.hardPct) {
      warnings.push(`Effet d'escalier marqué sur les contours (${hardPct}% de bords 0↔255, seuil ${thresholds.hardPct}%)`);
    }
    if (fringePct > thresholds.fringePct) {
      warnings.push(`Liserés / restes de fond sur les contours (${fringePct}%, seuil ${thresholds.fringePct}%)`);
    }
    if (lightPct > thresholds.lightPct) {
      warnings.push(`Restes de fond clairs/blancs sur les contours (${lightPct}%, seuil ${thresholds.lightPct}%)`);
    }
    if (islandsPer10k > thresholds.maxIslandsPer10k) {
      warnings.push(`Petits îlots opaques isolés (${islands}, soit ${islandsPer10k}/10k px de bord)`);
    }
    if (holesPer10k > thresholds.maxHolesPer10k) {
      warnings.push(`Petits trous transparents isolés (${holes}, soit ${holesPer10k}/10k px de bord)`);
    }
  }

  return {
    totalEdge,
    hardPct,
    stairPct,
    fringePct,
    lightPct,
    huePct,
    islands,
    holes,
    islandsPer10k,
    holesPer10k,
    zones,
    warnings,
    suspectMask,
  };
}

// Bloque uniquement les NOUVEAUX défauts de contour (nouvelle image ou régression par rapport à la référence).
// Les défauts anciens stables ou améliorés restent des alertes (suivis dans docs/SUIVI.md).
export function detectContourRegression(curContours, refContours = null, thresholds = CONTOUR_THRESHOLDS) {
  if (!curContours || (curContours.totalEdge ?? 0) < 20) return [];
  const errors = [];
  const pctMetrics = [
    ['hardPct', thresholds.hardPct, 'Escalier 0↔255'],
    ['fringePct', thresholds.fringePct, 'Liserés / restes de fond'],
    ['lightPct', thresholds.lightPct, 'Restes clairs / blancs'],
  ];
  for (const [key, limit, label] of pctMetrics) {
    const curVal = curContours[key] ?? 0;
    if (curVal <= limit) continue;
    if (!refContours || (refContours.totalEdge ?? 0) < 20) {
      errors.push(`Nouveau défaut de contour — ${label} : ${curVal}% (seuil ${limit}%)`);
    } else {
      const refVal = refContours[key] ?? 0;
      if (refVal <= limit) {
        errors.push(`Régression de contour — ${label} : ${refVal}% → ${curVal}% (seuil ${limit}%)`);
      } else if (curVal > refVal + 3) {
        errors.push(`Aggravation de contour — ${label} : ${refVal}% → ${curVal}% (seuil ${limit}%)`);
      }
    }
  }
  const curIslands = curContours.islandsPer10k ?? (curContours.totalEdge ? +((curContours.islands * 10000) / curContours.totalEdge).toFixed(1) : 0);
  const refIslands = refContours?.totalEdge ? (refContours.islandsPer10k ?? +((refContours.islands * 10000) / refContours.totalEdge).toFixed(1)) : null;
  if (curIslands > thresholds.maxIslandsPer10k) {
    if (refIslands === null || refIslands <= thresholds.maxIslandsPer10k || curIslands > refIslands + 5) {
      errors.push(`Nouveaux îlots opaques isolés (${curContours.islands}, ${curIslands}/10k px, seuil ${thresholds.maxIslandsPer10k})`);
    }
  }
  const curHoles = curContours.holesPer10k ?? (curContours.totalEdge ? +((curContours.holes * 10000) / curContours.totalEdge).toFixed(1) : 0);
  const refHoles = refContours?.totalEdge ? (refContours.holesPer10k ?? +((refContours.holes * 10000) / refContours.totalEdge).toFixed(1)) : null;
  if (curHoles > thresholds.maxHolesPer10k) {
    if (refHoles === null || refHoles <= thresholds.maxHolesPer10k || curHoles > refHoles + 5) {
      errors.push(`Nouveaux trous transparents isolés (${curContours.holes}, ${curHoles}/10k px, seuil ${thresholds.maxHolesPer10k})`);
    }
  }
  return errors;
}

// ============================================================================
// 4. Contrôle complet d'un fichier (mode local ou CI)
// ============================================================================

export function checkLocalFile(filePath, opts = {}) {
  const { refPath = null, refBuffer = null, zones = [], repoRoot = process.cwd() } = opts;
  const absPath = resolve(filePath);
  const buf = readFileSync(absPath);

  let rBuf = refBuffer;
  if (!rBuf && refPath) {
    if (refPath.startsWith('git:')) {
      const gitRef = refPath.slice(4);
      const rel = relative(repoRoot, absPath).replace(/\\/g, '/');
      rBuf = readGitFileBuffer(repoRoot, gitRef, rel);
    } else if (existsSync(refPath)) {
      rBuf = readFileSync(refPath);
    }
  }

  const hdrRes = checkHeaderBuffer(buf, absPath, rBuf);
  const blockingErrors = [...hdrRes.errors];
  const warnings = [];

  if (!hdrRes.ok && !hdrRes.info.ok) {
    return { ok: false, path: absPath, sha256: sha256Buffer(buf), header: hdrRes.info, blockingErrors, warnings };
  }

  // SVG : en-tête uniquement (pas de pixels RGBA fixes)
  if (hdrRes.info.format === 'svg') {
    return { ok: blockingErrors.length === 0, path: absPath, sha256: sha256Buffer(buf), header: hdrRes.info, blockingErrors, warnings };
  }

  let cur;
  try {
    cur = decodeRgbaFfmpeg(absPath);
  } catch (e) {
    blockingErrors.push(`Image illisible au décodage : ${e.message}`);
    return { ok: false, path: absPath, sha256: sha256Buffer(buf), header: hdrRes.info, blockingErrors, warnings };
  }

  const curAlpha = countTransparencyPixels(cur.rgba, cur.width, cur.height);
  let ref = null;
  let refAlpha = null;
  let diff = null;

  if (rBuf) {
    try {
      ref = decodeRgbaFromBuffer(rBuf, absPath);
      refAlpha = countTransparencyPixels(ref.rgba, ref.width, ref.height);
      if (refAlpha.hasRealTransparency && !curAlpha.hasRealTransparency) {
        blockingErrors.push(
          `Transparence repeinte en opaque (référence : ${refAlpha.transparent} px transparents, actuel : 0 px)`,
        );
      }
      diff = compareRgbaWithRef(cur, ref, zones);
      if (!diff.ok) {
        if (diff.dimensionMismatch) blockingErrors.push(diff.error);
        else {
          blockingErrors.push(
            `Changement détecté hors de la zone visée (${diff.outsideChangedPx} px modifiés, plus gros foyer ${diff.maxClusterPx} px)`,
          );
        }
      }
    } catch (e) {
      warnings.push(`Impossible de décoder l'image de référence : ${e.message}`);
    }
  }

  // Qualité des contours sur TOUTE l'image (si transparence présente)
  const contours = curAlpha.hasRealTransparency ? analyzeContoursRgba(cur.rgba, cur.width, cur.height) : null;
  if (contours?.warnings.length) warnings.push(...contours.warnings);

  return {
    ok: blockingErrors.length === 0,
    path: absPath,
    sha256: sha256Buffer(buf),
    header: hdrRes.info,
    alpha: curAlpha,
    refAlpha,
    diff: diff
      ? {
          ok: diff.ok,
          totalChanged: diff.totalChanged,
          outsideChangedPx: diff.outsideChangedPx,
          maxClusterPx: diff.maxClusterPx,
          changedBoxes: diff.changedBoxes,
          outsideBoxes: diff.outsideBoxes,
        }
      : null,
    contours: contours
      ? {
          totalEdge: contours.totalEdge,
          hardPct: contours.hardPct,
          stairPct: contours.stairPct,
          fringePct: contours.fringePct,
          lightPct: contours.lightPct,
          huePct: contours.huePct,
          islands: contours.islands,
          holes: contours.holes,
          zones: contours.zones,
          warnings: contours.warnings,
        }
      : null,
    blockingErrors,
    warnings,
    _internal: { cur, ref, diffMask: diff?.diffMask ?? null, suspectMask: contours?.suspectMask ?? null },
  };
}

function listArtFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) listArtFiles(full, out);
    else if (/\.(webp|png|svg)$/i.test(name)) out.push(full);
  }
  return out;
}

export function runCiCheck(repoRoot, files = null, baseRef = 'HEAD~1') {
  const targets = files?.length ? files.map((f) => resolve(repoRoot, f)) : listArtFiles(join(repoRoot, 'public', 'art'));
  const results = [];
  let failed = 0;

  for (const absPath of targets) {
    if (!existsSync(absPath)) continue;
    const rel = relative(repoRoot, absPath).replace(/\\/g, '/');
    const buf = readFileSync(absPath);
    const prevBuf = baseRef ? readGitFileBuffer(repoRoot, baseRef, rel) : null;
    const res = checkHeaderBuffer(buf, rel, prevBuf);
    results.push({ path: rel, ...res });
    if (!res.ok) failed++;
  }
  return { ok: failed === 0, checked: results.length, failed, results };
}

// ============================================================================
// 5. CLI
// ============================================================================

export function parseZoneArg(str) {
  const parts = str.split(',').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    throw new Error(`Zone invalide "${str}" (attendu x,y,w,h)`);
  }
  return { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
}

function mainCli(argv) {
  const isCi = argv.includes('--ci');
  const asJson = argv.includes('--json');
  const baseIdx = argv.indexOf('--base');
  const baseRef = baseIdx >= 0 ? argv[baseIdx + 1] : isCi ? 'HEAD~1' : 'HEAD';
  const refIdx = argv.indexOf('--ref');
  const refPath = refIdx >= 0 ? argv[refIdx + 1] : null;
  const zones = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--zone' && argv[i + 1]) zones.push(parseZoneArg(argv[i + 1]));
  }
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base' || a === '--ref' || a === '--zone') { i++; continue; }
    if (a.startsWith('--')) continue;
    files.push(a);
  }

  if (isCi) {
    const res = runCiCheck(process.cwd(), files.length ? files : null, baseRef);
    if (asJson) console.log(JSON.stringify(res, null, 2));
    else {
      console.log(`QA visuelle CI : ${res.checked} images vérifiées, ${res.failed} erreur(s).`);
      for (const r of res.results) {
        if (!r.ok) console.error(`  [ECHEC] ${r.path} : ${r.errors.join(' ; ')}`);
      }
    }
    process.exit(res.ok ? 0 : 1);
  }

  if (!files.length) {
    console.error('Usage : node tools/qa_visuelle_check.mjs [--ci] <fichier> [--ref git:HEAD|<chemin>] [--zone x,y,w,h] [--json]');
    process.exit(2);
  }

  const out = [];
  let allOk = true;
  for (const f of files) {
    const r = checkLocalFile(f, { refPath: refPath ?? `git:${baseRef}`, zones });
    const { _internal, ...clean } = r;
    out.push(clean);
    if (!r.ok) allOk = false;
  }

  if (asJson) console.log(JSON.stringify(out, null, 2));
  else {
    for (const r of out) {
      console.log(`[${r.ok ? 'OK' : 'ECHEC'}] ${relative(process.cwd(), r.path)} (${r.header?.width ?? '?'}×${r.header?.height ?? '?'})`);
      for (const e of r.blockingErrors) console.error(`  BLOQUANT : ${e}`);
      for (const w of r.warnings) console.warn(`  ALERTE   : ${w}`);
      if (r.contours) {
        console.log(`  Contours : ${r.contours.totalEdge} px de bord | escalier ${r.contours.hardPct}% | liseré ${r.contours.fringePct}% (clairs ${r.contours.lightPct}%) | îlots ${r.contours.islands} | trous ${r.contours.holes}`);
        for (const z of r.contours.zones) {
          if (z.suspect) console.log(`    - ${z.id} (${z.box.x},${z.box.y} ${z.box.w}×${z.box.h}) : ${z.flags.join(', ')}`);
        }
      }
    }
  }
  process.exit(allOk ? 0 : 1);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) mainCli(process.argv.slice(2));
