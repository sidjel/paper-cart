// Génère les planches de QA visuelle (agrandissements au plus proche voisin, sans lissage)
// et le manifeste `.qa-visuelle/<lot>/manifest.json` pour Paper Cart.
//
// Contenu d'un lot `.qa-visuelle/<lot>/` :
//   - overview_diff.png       : image entière réduite + carte des différences (Cas A) + carte des contours suspects
//   - zone_<n>_x<scale>.png   : zones modifiées agrandies ×3-4 au plus proche voisin, original à côté,
//                               sur gris seul (opaque) ou gris + magenta (transparent)
//   - contour_<n>_x5.png      : zones de contours suspects agrandies ×5 au plus proche voisin sur
//                               gris, magenta, fond de jeu (ciel / lointain) + carte des pixels suspects
//   - jeu_<lieu>.png          : capture Playwright réelle en jeu (uniquement si un lieu est touché)
//   - manifest.json           : identifiant du lot, SHA-256 des fichiers livrés et de chaque planche, résultats
//
// Usage CLI :
//   node tools/qa_visuelle_pack.mjs <fichier...> [--ref git:HEAD|<chemin>] [--zone x,y,w,h ...]
//                                   [--bg-game <image>] [--lot <nom>] [--aveugle] [--no-playwright] [--json]

import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkLocalFile,
  countTransparencyPixels,
  decodeRgbaFfmpeg,
  parseZoneArg,
  sha256File,
} from './qa_visuelle_check.mjs';

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const BG_GRAY = [128, 128, 128];
const BG_MAGENTA = [255, 0, 255];
const BG_SKY_FALLBACK = [92, 168, 232];
const SEP_COLOR = [28, 28, 28];

// ============================================================================
// Utilitaires RGBA pur JS (zéro lissage : agrandissement au plus proche voisin)
// ============================================================================

function createCanvas(w, h, rgb = SEP_COLOR) {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = rgb[0];
    buf[i * 4 + 1] = rgb[1];
    buf[i * 4 + 2] = rgb[2];
    buf[i * 4 + 3] = 255;
  }
  return { w, h, buf };
}

function savePngRgba(canvas, outPath) {
  const tmp = `${outPath}.tmp.rgba`;
  writeFileSync(tmp, canvas.buf);
  try {
    execFileSync(FFMPEG, [
      '-v', 'error', '-y',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${canvas.w}x${canvas.h}`,
      '-i', tmp,
      '-frames:v', '1', '-update', '1',
      outPath,
    ]);
  } finally {
    if (existsSync(tmp)) unlinkSync(tmp);
  }
}

// Extrait un rectangle [bx, by, bw, bh], l'agrandit d'un entier `scale` au PLUS PROCHE VOISIN,
// et le compose sur une couleur unie `bgRgb` ou sur un buffer RGBA `bgImg` (même repère que `src`).
function renderCropNearest(src, bx, by, bw, bh, scale, bgRgb, bgImg = null) {
  const ow = bw * scale;
  const oh = bh * scale;
  const out = createCanvas(ow, oh, bgRgb);
  for (let dy = 0; dy < oh; dy++) {
    const sy = Math.min(src.height - 1, Math.max(0, by + ((dy / scale) | 0)));
    for (let dx = 0; dx < ow; dx++) {
      const sx = Math.min(src.width - 1, Math.max(0, bx + ((dx / scale) | 0)));
      const si = (sy * src.width + sx) * 4;
      const a = src.rgba[si + 3] / 255;

      let br = bgRgb[0], bg = bgRgb[1], bb = bgRgb[2];
      if (bgImg && sx < bgImg.width && sy < bgImg.height) {
        const bi = (sy * bgImg.width + sx) * 4;
        br = bgImg.rgba[bi];
        bg = bgImg.rgba[bi + 1];
        bb = bgImg.rgba[bi + 2];
      }

      const oi = (dy * ow + dx) * 4;
      out.buf[oi] = Math.round(src.rgba[si] * a + br * (1 - a));
      out.buf[oi + 1] = Math.round(src.rgba[si + 1] * a + bg * (1 - a));
      out.buf[oi + 2] = Math.round(src.rgba[si + 2] * a + bb * (1 - a));
      out.buf[oi + 3] = 255;
    }
  }
  return out;
}

// Rendu d'un masque (diff ou contours suspects) en superposition sur le crop agrandi au plus proche voisin.
function renderMaskOverlayNearest(src, mask, bx, by, bw, bh, scale, colorFn) {
  const ow = bw * scale;
  const oh = bh * scale;
  const out = createCanvas(ow, oh, [45, 45, 45]);
  for (let dy = 0; dy < oh; dy++) {
    const sy = Math.min(src.height - 1, Math.max(0, by + ((dy / scale) | 0)));
    for (let dx = 0; dx < ow; dx++) {
      const sx = Math.min(src.width - 1, Math.max(0, bx + ((dx / scale) | 0)));
      const idx = sy * src.width + sx;
      const m = mask ? mask[idx] : 0;
      const oi = (dy * ow + dx) * 4;
      const col = colorFn(m);
      if (col) {
        out.buf[oi] = col[0];
        out.buf[oi + 1] = col[1];
        out.buf[oi + 2] = col[2];
        out.buf[oi + 3] = 255;
      } else {
        // Fond image atténué en niveaux de gris pour situer exactement le défaut
        const si = idx * 4;
        const a = src.rgba[si + 3] / 255;
        const g = Math.round((0.299 * src.rgba[si] + 0.587 * src.rgba[si + 1] + 0.114 * src.rgba[si + 2]) * 0.55);
        const v = Math.round(g * a + 45 * (1 - a));
        out.buf[oi] = v;
        out.buf[oi + 1] = v;
        out.buf[oi + 2] = v;
        out.buf[oi + 3] = 255;
      }
    }
  }
  return out;
}

function stackH(panels, gap = 6) {
  const w = panels.reduce((s, p) => s + p.w, 0) + gap * (panels.length - 1);
  const h = Math.max(...panels.map((p) => p.h));
  const out = createCanvas(w, h, SEP_COLOR);
  let x = 0;
  for (const p of panels) {
    for (let y = 0; y < p.h; y++) {
      p.buf.copy(out.buf, (y * w + x) * 4, y * p.w * 4, (y + 1) * p.w * 4);
    }
    x += p.w + gap;
  }
  return out;
}

function stackV(panels, gap = 6) {
  const w = Math.max(...panels.map((p) => p.w));
  const h = panels.reduce((s, p) => s + p.h, 0) + gap * (panels.length - 1);
  const out = createCanvas(w, h, SEP_COLOR);
  let y = 0;
  for (const p of panels) {
    for (let r = 0; r < p.h; r++) {
      p.buf.copy(out.buf, ((y + r) * w) * 4, r * p.w * 4, (r + 1) * p.w * 4);
    }
    y += p.h + gap;
  }
  return out;
}

// Réduit toute l'image (pour la carte globale) avec une grille de pixels (plus proche voisin / max pooling pour les masques)
function renderOverview(cur, diffMask, suspectMask, maxW = 1400) {
  const step = Math.max(1, Math.ceil(cur.width / maxW));
  const ow = Math.ceil(cur.width / step);
  const oh = Math.ceil(cur.height / step);

  // Bande 1 : image entière sur gris
  const imgPanel = createCanvas(ow, oh, BG_GRAY);
  for (let oy = 0; oy < oh; oy++) {
    const sy = Math.min(cur.height - 1, oy * step);
    for (let ox = 0; ox < ow; ox++) {
      const sx = Math.min(cur.width - 1, ox * step);
      const si = (sy * cur.width + sx) * 4;
      const a = cur.rgba[si + 3] / 255;
      const oi = (oy * ow + ox) * 4;
      imgPanel.buf[oi] = Math.round(cur.rgba[si] * a + BG_GRAY[0] * (1 - a));
      imgPanel.buf[oi + 1] = Math.round(cur.rgba[si + 1] * a + BG_GRAY[1] * (1 - a));
      imgPanel.buf[oi + 2] = Math.round(cur.rgba[si + 2] * a + BG_GRAY[2] * (1 - a));
    }
  }

  const rows = [imgPanel];

  // Bande 2 (Cas A) : carte des différences en petit (max-pooling sur chaque bloc step×step pour ne rien rater !)
  if (diffMask) {
    const diffPanel = createCanvas(ow, oh, [35, 35, 35]);
    for (let oy = 0; oy < oh; oy++) {
      for (let ox = 0; ox < ow; ox++) {
        let code = 0;
        const yEnd = Math.min(cur.height, (oy + 1) * step);
        const xEnd = Math.min(cur.width, (ox + 1) * step);
        for (let sy = oy * step; sy < yEnd; sy++) {
          for (let sx = ox * step; sx < xEnd; sx++) {
            const v = diffMask[sy * cur.width + sx];
            if (v > code) code = v;
          }
        }
        const oi = (oy * ow + ox) * 4;
        if (code === 2) { // HORS ZONE VISÉE : jaune vif
          diffPanel.buf[oi] = 255; diffPanel.buf[oi + 1] = 230; diffPanel.buf[oi + 2] = 0;
        } else if (code === 1) { // Modifié dans zone : rouge vif
          diffPanel.buf[oi] = 255; diffPanel.buf[oi + 1] = 48; diffPanel.buf[oi + 2] = 48;
        } else {
          const sx = Math.min(cur.width - 1, ox * step);
          const sy = Math.min(cur.height - 1, oy * step);
          const si = (sy * cur.width + sx) * 4;
          const a = cur.rgba[si + 3] / 255;
          const g = Math.round((0.299 * cur.rgba[si] + 0.587 * cur.rgba[si + 1] + 0.114 * cur.rgba[si + 2]) * 0.45);
          const v = Math.round(g * a + 35 * (1 - a));
          diffPanel.buf[oi] = v; diffPanel.buf[oi + 1] = v; diffPanel.buf[oi + 2] = v;
        }
      }
    }
    rows.push(diffPanel);
  }

  // Bande 3 (si transparence) : carte des contours suspects sur TOUTE l'image
  if (suspectMask) {
    const contPanel = createCanvas(ow, oh, [35, 35, 35]);
    for (let oy = 0; oy < oh; oy++) {
      for (let ox = 0; ox < ow; ox++) {
        let maskBits = 0;
        const yEnd = Math.min(cur.height, (oy + 1) * step);
        const xEnd = Math.min(cur.width, (ox + 1) * step);
        for (let sy = oy * step; sy < yEnd; sy++) {
          for (let sx = ox * step; sx < xEnd; sx++) {
            maskBits |= suspectMask[sy * cur.width + sx];
          }
        }
        const oi = (oy * ow + ox) * 4;
        if (maskBits & 2) { // reste clair/blanc : cyan
          contPanel.buf[oi] = 0; contPanel.buf[oi + 1] = 240; contPanel.buf[oi + 2] = 255;
        } else if (maskBits & 4) { // liseré teinte : jaune
          contPanel.buf[oi] = 255; contPanel.buf[oi + 1] = 210; contPanel.buf[oi + 2] = 0;
        } else if (maskBits & 1) { // escalier 0<->255 : rouge
          contPanel.buf[oi] = 255; contPanel.buf[oi + 1] = 55; contPanel.buf[oi + 2] = 55;
        } else {
          const sx = Math.min(cur.width - 1, ox * step);
          const sy = Math.min(cur.height - 1, oy * step);
          const si = (sy * cur.width + sx) * 4;
          const a = cur.rgba[si + 3] / 255;
          const g = Math.round((0.299 * cur.rgba[si] + 0.587 * cur.rgba[si + 1] + 0.114 * cur.rgba[si + 2]) * 0.45);
          const v = Math.round(g * a + 35 * (1 - a));
          contPanel.buf[oi] = v; contPanel.buf[oi + 1] = v; contPanel.buf[oi + 2] = v;
        }
      }
    }
    rows.push(contPanel);
  }

  return stackV(rows, 8);
}

// ============================================================================
// Détection du lieu touché et du fond de jeu (ex. rayon-lointain.webp)
// ============================================================================

function detectTouchedPlaces(repoRoot, filePaths) {
  const placesDir = join(repoRoot, 'src', 'data', 'places');
  if (!existsSync(placesDir)) return [];
  const rels = filePaths.map((f) => relative(repoRoot, resolve(f)).replace(/\\/g, '/'));
  const touchedScene = rels.some((r) => r.startsWith('src/scene/') || r === 'src/style.css' || r === 'index.html');
  const places = [];

  for (const name of readdirSync(placesDir)) {
    if (!name.endsWith('.json')) continue;
    const pJson = JSON.parse(readFileSync(join(placesDir, name), 'utf8'));
    const placeId = pJson.id;
    const placeRel = `src/data/places/${name}`;
    const imgSrcs = Object.values(pJson.images || {}).map((im) => `public/${im.src}`);
    const hit =
      touchedScene ||
      rels.includes(placeRel) ||
      rels.some((r) => imgSrcs.includes(r)) ||
      rels.some((r) => r.startsWith(`public/art/${placeId}/`));

    if (hit) {
      // Chercher le plan lointain éventuel du lieu pour le fond de jeu
      let bgGamePath = null;
      const farLayer = (pJson.layers || []).find((l) => l.id === 'lointain' && l.image);
      if (farLayer && pJson.images?.[farLayer.image]?.src) {
        const cand = join(repoRoot, 'public', pJson.images[farLayer.image].src);
        if (existsSync(cand)) bgGamePath = cand;
      }
      places.push({ id: placeId, bgGamePath });
    }
  }
  return places;
}

// ============================================================================
// Capture Playwright (uniquement si un lieu est touché)
// ============================================================================

async function isPortOpen(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(1200) });
    return r.ok;
  } catch {
    return false;
  }
}

async function capturePlaceInGame(repoRoot, placeId, outPng) {
  let url = 'http://localhost:5173/';
  let serverProc = null;

  if (!(await isPortOpen(url))) {
    // Démarrer vite preview sur un port dédié puis le fermer proprement
    url = 'http://localhost:4187/';
    const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    serverProc = spawn(cmd, ['vite', 'preview', '--port', '4187', '--strictPort'], {
      cwd: repoRoot,
      stdio: 'ignore',
      shell: process.platform === 'win32',
    });
    for (let k = 0; k < 20; k++) {
      if (await isPortOpen(url)) break;
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  const require = createRequire(join(repoRoot, 'package.json'));
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch();
  const consoleErrors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    page.on('pageerror', (e) => consoleErrors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

    await page.goto(`${url}?lieu=${encodeURIComponent(placeId)}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.paperCart?.state() === 'title', { timeout: 15000 });
    await page.evaluate(() => window.paperCart.startGame());
    await page.waitForFunction(() => window.paperCart?.state() === 'play', { timeout: 15000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: outPng });
  } finally {
    const proc = browser.process?.();
    await Promise.race([browser.close().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
    if (proc && !proc.killed) {
      if (process.platform === 'win32') {
        try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
      } else {
        try { proc.kill('SIGKILL'); } catch {}
      }
    }
    if (serverProc) {
      if (process.platform === 'win32') {
        try { execFileSync('taskkill', ['/PID', String(serverProc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
      } else {
        serverProc.kill('SIGTERM');
      }
    }
  }
  return { consoleErrors };
}

// ============================================================================
// Génération complète d'un lot QA visuelle
// ============================================================================

function clampBox(b, w, h, pad = 16, maxW = 360, maxH = 260) {
  let x = Math.max(0, b.x - pad);
  let y = Math.max(0, b.y - pad);
  let bw = Math.min(w - x, b.w + pad * 2);
  let bh = Math.min(h - y, b.h + pad * 2);
  // Si la boîte est très grande (ex. toute la largeur d'un plafond), on la garde ou on la découpe en fenêtres
  if (bw <= maxW && bh <= maxH) return [{ x, y, w: bw, h: bh }];
  const subs = [];
  const cols = Math.min(3, Math.ceil(bw / maxW));
  const sw = Math.min(maxW, Math.ceil(bw / cols));
  const sh = Math.min(maxH, bh);
  for (let c = 0; c < cols; c++) {
    const sx = Math.min(w - sw, Math.round(x + (c * (bw - sw)) / Math.max(1, cols - 1)));
    subs.push({ x: Math.max(0, sx), y, w: Math.min(sw, w - Math.max(0, sx)), h: sh });
  }
  return subs;
}

export async function buildQaPack(opts) {
  const t0 = Date.now();
  const {
    files,
    refPath = null,
    zones = [],
    bgGamePath = null,
    repoRoot = process.cwd(),
    outRoot = join(repoRoot, '.qa-visuelle'),
    lotName = null,
    runPlaywright = true,
    blind = false,
  } = opts;

  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const slug = basename(files[0], '.webp').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 24);
  const lotId = lotName || `${stamp}-${slug}`;
  const lotDir = join(outRoot, lotId);
  mkdirSync(lotDir, { recursive: true });

  const touchedPlaces = detectTouchedPlaces(repoRoot, files);
  const autoBgPath = bgGamePath || touchedPlaces.find((p) => p.bgGamePath)?.bgGamePath || null;
  let bgGameImg = null;
  if (autoBgPath && existsSync(autoBgPath)) {
    try { bgGameImg = decodeRgbaFfmpeg(autoBgPath); } catch {}
  }

  const fileEntries = [];
  const boards = [];

  for (const f of files) {
    const absPath = resolve(repoRoot, f);
    const relPath = relative(repoRoot, absPath).replace(/\\/g, '/');
    const slugF = basename(f).replace(/[^a-zA-Z0-9_-]/g, '_');

    if (blind) {
      // Mode Cas B strictement aveugle : aucune alerte, aucune mesure, aucune carte des contours suspects, aucun original.
      const cur = decodeRgbaFfmpeg(absPath);
      const hasAlpha = countTransparencyPixels(cur.rgba, cur.width, cur.height).hasRealTransparency;
      const neutralName = basename(absPath);
      fileEntries.push({
        file: neutralName,
        sha256: sha256File(absPath),
        width: cur.width,
        height: cur.height,
      });

      const isSmall = Math.max(cur.width, cur.height) <= 320;
      const vueScale = isSmall ? 3 : 1;
      const vuePanels = [
        vueScale > 1
          ? renderCropNearest(cur, 0, 0, cur.width, cur.height, vueScale, BG_GRAY)
          : renderOverview(cur, null, null),
      ];
      if (hasAlpha) {
        vuePanels.push(renderCropNearest(cur, 0, 0, cur.width, cur.height, vueScale, BG_MAGENTA));
      }
      const vuePath = join(lotDir, `${slugF}_vue.png`);
      savePngRgba(vuePanels.length > 1 ? stackH(vuePanels, 6) : vuePanels[0], vuePath);
      boards.push({
        path: relative(lotDir, vuePath).replace(/\\/g, '/'),
        sha256: sha256File(vuePath),
        kind: 'overview',
        file: neutralName,
        description: hasAlpha
          ? `Vue entière ×${vueScale} (plus proche voisin) : fond gris neutre | fond magenta`
          : 'Vue entière sur fond gris neutre',
      });

      if (!isSmall) {
        // Découpage neutre et symétrique en 2 moitiés (avec léger recouvrement) à ×2 au plus proche voisin
        const halfW = Math.ceil(cur.width * 0.55);
        const halves = [
          { x: 0, y: 0, w: Math.min(cur.width, halfW), h: cur.height, label: 'gauche' },
          { x: Math.max(0, cur.width - halfW), y: 0, w: Math.min(cur.width, halfW), h: cur.height, label: 'droite' },
        ];
        halves.forEach((b, idx) => {
          const panels = [renderCropNearest(cur, b.x, b.y, b.w, b.h, 2, BG_GRAY)];
          if (hasAlpha) panels.push(renderCropNearest(cur, b.x, b.y, b.w, b.h, 2, BG_MAGENTA));
          const dPath = join(lotDir, `${slugF}_detail${idx + 1}_x2.png`);
          savePngRgba(panels.length > 1 ? stackV(panels, 6) : panels[0], dPath);
          boards.push({
            path: relative(lotDir, dPath).replace(/\\/g, '/'),
            sha256: sha256File(dPath),
            kind: 'detail-zoom',
            file: neutralName,
            box: { x: b.x, y: b.y, w: b.w, h: b.h },
            scale: 2,
            description: `Moitié ${b.label} (${b.x},${b.y} ${b.w}×${b.h}) agrandie ×2 plus proche voisin`,
          });
        });
      }
      continue;
    }

    if (!/\.(webp|png|svg)$/i.test(absPath)) {
      fileEntries.push({
        path: relPath,
        sha256: sha256File(absPath),
        kind: 'non-image',
        width: 0,
        height: 0,
        hasAlpha: false,
        ok: true,
        blockingErrors: [],
        warnings: [],
        contours: null,
      });
      continue;
    }

    const res = checkLocalFile(absPath, { refPath: refPath ?? 'git:HEAD', zones, repoRoot });
    const { _internal, ...cleanRes } = res;
    fileEntries.push({
      path: relPath,
      sha256: res.sha256,
      ref: refPath ?? 'git:HEAD',
      width: res.header?.width ?? 0,
      height: res.header?.height ?? 0,
      hasAlpha: Boolean(res.alpha?.hasRealTransparency),
      ok: res.ok,
      blockingErrors: res.blockingErrors,
      warnings: res.warnings,
      contours: res.contours,
    });

    if (!_internal?.cur) continue;
    const { cur, ref, diffMask, suspectMask } = _internal;
    const hasAlpha = Boolean(res.alpha?.hasRealTransparency);

    // 1. Planche globale : image entière + carte des différences + carte des contours suspects
    const overviewPath = join(lotDir, `${slugF}_overview.png`);
    savePngRgba(renderOverview(cur, diffMask, suspectMask), overviewPath);
    boards.push({
      path: relative(lotDir, overviewPath).replace(/\\/g, '/'),
      sha256: sha256File(overviewPath),
      kind: 'overview',
      file: relPath,
      description: 'Image entière réduite + carte des différences (rouge/jaune) + carte des contours suspects',
    });

    // 2. Planches des zones modifiées (×3-4 plus proche voisin, original à côté, gris / gris+magenta)
    const boxesToShow =
      zones.length > 0
        ? [...zones, ...(res.diff?.outsideBoxes ?? []).slice(0, 2)]
        : (res.diff?.changedBoxes ?? []).slice(0, 4);

    let zIdx = 0;
    for (const rawBox of boxesToShow) {
      const subBoxes = clampBox(rawBox, cur.width, cur.height, 14, 340, 260);
      for (const b of subBoxes.slice(0, 3)) {
        zIdx++;
        const scale = Math.max(b.w, b.h) <= 180 ? 4 : 3;
        const rows = [];
        const bgs = hasAlpha ? [BG_GRAY, BG_MAGENTA] : [BG_GRAY];
        for (const bg of bgs) {
          const panels = [];
          if (ref && ref.width === cur.width && ref.height === cur.height) {
            panels.push(renderCropNearest(ref, b.x, b.y, b.w, b.h, scale, bg));
          }
          panels.push(renderCropNearest(cur, b.x, b.y, b.w, b.h, scale, bg));
          if (diffMask) {
            panels.push(
              renderMaskOverlayNearest(cur, diffMask, b.x, b.y, b.w, b.h, scale, (m) =>
                m === 2 ? [255, 230, 0] : m === 1 ? [255, 48, 48] : null,
              ),
            );
          }
          rows.push(stackH(panels, 6));
        }
        const zPath = join(lotDir, `${slugF}_zone${zIdx}_x${scale}.png`);
        savePngRgba(stackV(rows, 6), zPath);
        boards.push({
          path: relative(lotDir, zPath).replace(/\\/g, '/'),
          sha256: sha256File(zPath),
          kind: 'zone-zoom',
          file: relPath,
          box: b,
          scale,
          description: `Zone (${b.x},${b.y} ${b.w}×${b.h}) agrandie ×${scale} plus proche voisin : original | modifié | diff`,
        });
      }
    }

    // 3. Planches des contours suspects (×5 plus proche voisin sur gris, magenta, fond de jeu + masque)
    if (suspectMask && res.contours?.zones?.length) {
      const suspectZones = res.contours.zones.filter((z) => z.suspect).slice(0, 3);
      const targets = suspectZones.length ? suspectZones : res.contours.zones.slice(0, 1);
      let cIdx = 0;
      for (const cz of targets) {
        cIdx++;
        // Trouver la fenêtre 180×120 dans cz.box contenant le MAXIMUM de pixels suspects (évite le vide au centre d'une arche !)
        const dw = Math.min(180, cz.box.w);
        const dh = Math.min(120, cz.box.h);
        let bestX = Math.max(0, Math.min(cur.width - dw, cz.box.x + ((cz.box.w - dw) >> 1)));
        let bestY = Math.max(0, Math.min(cur.height - dh, cz.box.y + ((cz.box.h - dh) >> 1)));
        let bestScore = -1;
        const stepX = Math.max(16, Math.floor((cz.box.w - dw) / 6) || 16);
        const stepY = Math.max(16, Math.floor((cz.box.h - dh) / 6) || 16);
        for (let cy = cz.box.y; cy <= cz.box.y + cz.box.h - dh; cy += stepY) {
          for (let cx = cz.box.x; cx <= cz.box.x + cz.box.w - dw; cx += stepX) {
            let score = 0;
            for (let sy = cy; sy < cy + dh; sy += 2) {
              for (let sx = cx; sx < cx + dw; sx += 2) {
                if (suspectMask[sy * cur.width + sx]) score++;
              }
            }
            if (score > bestScore) { bestScore = score; bestX = cx; bestY = cy; }
          }
        }
        const dx = Math.max(0, Math.min(cur.width - dw, bestX));
        const dy = Math.max(0, Math.min(cur.height - dh, bestY));
        const scale = 5;

        const pGray = renderCropNearest(cur, dx, dy, dw, dh, scale, BG_GRAY);
        const pMag = renderCropNearest(cur, dx, dy, dw, dh, scale, BG_MAGENTA);
        const pGame = renderCropNearest(cur, dx, dy, dw, dh, scale, BG_SKY_FALLBACK, bgGameImg);
        const pMask = renderMaskOverlayNearest(cur, suspectMask, dx, dy, dw, dh, scale, (m) => {
          if (m & 2) return [0, 240, 255];   // reste clair
          if (m & 4) return [255, 210, 0];   // liseré teinte
          if (m & 1) return [255, 55, 55];   // escalier 0<->255
          return null;
        });

        const board = stackV([stackH([pGray, pMag], 6), stackH([pGame, pMask], 6)], 6);
        const cPath = join(lotDir, `${slugF}_contour${cIdx}_x${scale}.png`);
        savePngRgba(board, cPath);
        boards.push({
          path: relative(lotDir, cPath).replace(/\\/g, '/'),
          sha256: sha256File(cPath),
          kind: 'contour-zoom',
          file: relPath,
          box: { x: dx, y: dy, w: dw, h: dh },
          scale,
          flags: cz.flags,
          description: `Contour ${cz.id} (${dx},${dy} ${dw}×${dh}) ×${scale} plus proche voisin : gris | magenta / fond jeu | masque suspects`,
        });
      }
    }
  }

  // 4. Captures Playwright en jeu (seulement si un lieu est touché et non désactivé)
  const gameCaptures = [];
  if (!blind && runPlaywright && touchedPlaces.length > 0) {
    for (const p of touchedPlaces.slice(0, 2)) {
      const capPath = join(lotDir, `jeu_${p.id}.png`);
      const { consoleErrors } = await capturePlaceInGame(repoRoot, p.id, capPath);
      gameCaptures.push({
        place: p.id,
        path: relative(lotDir, capPath).replace(/\\/g, '/'),
        sha256: sha256File(capPath),
        consoleErrors,
      });
    }
  }

  const manifest = blind
    ? {
        lotId,
        mode: 'cas-b-aveugle',
        createdAt: new Date().toISOString(),
        durationMs: Date.now() - t0,
        files: fileEntries,
        boards,
        gameCaptures: [],
      }
    : {
        lotId,
        createdAt: new Date().toISOString(),
        durationMs: Date.now() - t0,
        ok: fileEntries.every((e) => e.ok) && gameCaptures.every((c) => c.consoleErrors.length === 0),
        files: fileEntries,
        boards,
        gameCaptures,
      };

  const manifestPath = join(lotDir, 'manifest.json');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  return { lotDir, manifestPath, manifest };
}

// ============================================================================
// CLI
// ============================================================================

async function mainCli(argv) {
  const asJson = argv.includes('--json');
  const noPlaywright = argv.includes('--no-playwright');
  const blind = argv.includes('--aveugle');
  const refIdx = argv.indexOf('--ref');
  const refPath = refIdx >= 0 ? argv[refIdx + 1] : null;
  const bgIdx = argv.indexOf('--bg-game');
  const bgGamePath = bgIdx >= 0 ? argv[bgIdx + 1] : null;
  const lotIdx = argv.indexOf('--lot');
  const lotName = lotIdx >= 0 ? argv[lotIdx + 1] : null;
  const zones = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--zone' && argv[i + 1]) zones.push(parseZoneArg(argv[i + 1]));
  }
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--ref' || a === '--zone' || a === '--bg-game' || a === '--lot') { i++; continue; }
    if (a.startsWith('--')) continue;
    files.push(a);
  }
  if (!files.length) {
    console.error('Usage : node tools/qa_visuelle_pack.mjs <fichier...> [--ref git:HEAD|<chemin>] [--zone x,y,w,h] [--bg-game <img.webp>] [--lot <nom>] [--aveugle] [--no-playwright] [--json]');
    process.exit(2);
  }

  const { lotDir, manifestPath, manifest } = await buildQaPack({
    files,
    refPath,
    zones,
    bgGamePath,
    lotName,
    runPlaywright: !noPlaywright,
    blind,
  });

  if (asJson) console.log(JSON.stringify(manifest, null, 2));
  else if (blind) {
    console.log(`Lot QA visuelle (aveugle Cas B) : ${manifest.lotId} (${manifest.durationMs} ms) -> ${lotDir}`);
    console.log(`Manifeste                       : ${manifestPath}`);
    console.log(`Fichiers (${manifest.files.length}) / Planches (${manifest.boards.length})`);
  } else {
    console.log(`Lot QA visuelle : ${manifest.lotId} (${manifest.durationMs} ms) -> ${lotDir}`);
    console.log(`Manifeste       : ${manifestPath}`);
    console.log(`Statut auto     : ${manifest.ok ? 'OK' : 'ECHEC BLOQUANT'}`);
    for (const f of manifest.files) {
      console.log(`  - ${f.path} [${f.ok ? 'OK' : 'ECHEC'}] (${f.width}×${f.height}, alpha=${f.hasAlpha})`);
      for (const e of f.blockingErrors) console.error(`      BLOQUANT : ${e}`);
      for (const w of f.warnings) console.warn(`      ALERTE   : ${w}`);
    }
    console.log(`Planches (${manifest.boards.length}) :`);
    for (const b of manifest.boards) console.log(`  - ${b.path} (${b.kind})`);
    if (manifest.gameCaptures.length) {
      console.log(`Captures en jeu (${manifest.gameCaptures.length}) :`);
      for (const c of manifest.gameCaptures) console.log(`  - ${c.path} (erreurs console: ${c.consoleErrors.length})`);
    }
  }
  process.exit(blind || manifest.ok ? 0 : 1);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) mainCli(process.argv.slice(2));
