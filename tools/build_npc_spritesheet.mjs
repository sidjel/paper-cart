#!/usr/bin/env node
// Outil générique et paramétrable de fabrication de planche de sprites PNJ (Paper Cart).
// Réunit en un seul outil (sans chemin personnel ni dépendance nouvelle) tout le pipeline validé
// de docs/DIRECTION_ARTISTIQUE.md (section PNJ immobiles) :
//  1. Extraction des images natives vidéo via FFmpeg (si non déjà extraites) ;
//  2. Détourage fond uni + vidage des trous internes fermés (zone yeux propre au personnage) ;
//  3. Clignements haute résolution (mi-clos, fermé) peints avant réduction avec teinte peau locale ;
//  4. Cadrage (buste ou corps entier) à la taille exacte 4K Fin (1:1) ; option `cell.trim` :
//     recadrage serré de chaque image sur une planche compacte (cadre propre + position d'origine) ;
//  5. Recalibrage HSL par bandes sur l'image de référence + netteté 3×3 + liseré papier blanc ;
//  6. Calcul automatique des durées exactes par image depuis les numéros vidéo (|Δf| / ips) ;
//  7. Export planche WebP + planche contact + zoom clignement + JSON prêt pour places/*.json ;
//  8. Génération optionnelle des aperçus animés côte à côte (vidéo source ×1 vs PNJ en décor ×1).
//
// Usage :
//   node tools/build_npc_spritesheet.mjs --config <chemin/config.json> [--no-preview]
//   npm run build:npc -- --config <chemin/config.json>

import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

function parseArgs(argv) {
  const args = { configPath: '', skipPreview: false };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--config') args.configPath = argv[++i];
    else if (argv[i] === '--no-preview') args.skipPreview = true;
  }
  if (!args.configPath) {
    console.error('Usage : node tools/build_npc_spritesheet.mjs --config <fichier.json> [--no-preview]');
    process.exit(2);
  }
  return args;
}

const pad4 = (n) => String(n).padStart(4, '0');
const round4 = (n) => Math.round(n * 10000) / 10000;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

function ensureExtracted(videoPath, outDir) {
  mkdirSync(outDir, { recursive: true });
  const existing = readdirSync(outDir).filter((f) => /^f_\d{4}\.png$/.test(f));
  if (existing.length > 0) return existing.length;
  if (!existsSync(videoPath)) {
    throw new Error(`Vidéo source introuvable : ${videoPath}`);
  }
  execFileSync(FFMPEG, ['-y', '-i', videoPath, '-fps_mode', 'passthrough', resolve(outDir, 'f_%04d.png')], { stdio: 'inherit' });
  return readdirSync(outDir).filter((f) => /^f_\d{4}\.png$/.test(f)).length;
}

function buildPlanFromConfig(cfg) {
  const fps = cfg.sources.fps ?? 24;
  const items = [];
  const addItem = (item) => {
    const id = items.length;
    items.push({ id, ...item });
    return id;
  };

  // 0 : pose neutre
  const neutral = cfg.sequences.neutral;
  addItem({
    label: `0 Neutre (f${neutral.f})`,
    kind: neutral.kind ?? 'idle',
    video: neutral.video,
    srcF: neutral.f,
    group: 'neutral',
  });

  // Clignement optionnel (2 poses haute résolution peintes sur la pose source)
  let blinkSteps = [];
  if (cfg.blink?.enabled !== false && cfg.blink) {
    const halfId = addItem({ label: `${items.length} Cligne mi-clos`, kind: 'blink_half', video: neutral.video, srcF: neutral.f, group: 'blink' });
    const fullId = addItem({ label: `${items.length} Cligne fermé`, kind: 'blink_full', video: neutral.video, srcF: neutral.f, group: 'blink' });
    const dHalf = cfg.blink.durations?.half ?? 0.04;
    const dFull = cfg.blink.durations?.full ?? 0.07;
    blinkSteps = [
      { f: halfId, dt: dHalf },
      { f: fullId, dt: dFull },
      { f: halfId, dt: dHalf },
    ];
  }

  // Gestes séparés (du neutre au neutre) avec durées exactes tirées des numéros vidéo
  const gestureDefs = [];
  const gestureSummary = [];
  for (const g of cfg.sequences.gestures ?? []) {
    const startIdx = items.length;
    g.frames.forEach((f, i) => {
      addItem({
        label: `${items.length} ${g.name} ${i + 1} (f${f})`,
        kind: g.kind ?? 'idle',
        video: g.video,
        srcF: f,
        group: g.name,
      });
    });

    const steps = [];
    if (g.mode === 'pingpong') {
      // Aller (0 .. n-2), sommet (n-1) maintenu `holdFrames`, retour (n-2 .. 0)
      const n = g.frames.length;
      for (let i = 0; i < n - 1; i++) {
        const df = Math.abs(g.frames[i + 1] - g.frames[i]);
        steps.push({ f: startIdx + i, dt: round4(df / fps), df, pause: df >= (g.pauseMinFrames ?? 6) });
      }
      const holdDf = g.holdFrames ?? (n >= 2 ? Math.abs(g.frames[n - 1] - g.frames[n - 2]) : 2);
      steps.push({ f: startIdx + n - 1, dt: round4(holdDf / fps), df: holdDf, pause: true });
      for (let i = n - 2; i >= 0; i--) {
        const df = Math.abs(g.frames[i + 1] - g.frames[i]);
        steps.push({ f: startIdx + i, dt: round4(df / fps), df, pause: df >= (g.pauseMinFrames ?? 6) });
      }
    } else {
      // Séquence avant : dur_i = (f_{i+1} - f_i) / fps
      for (let i = 0; i < g.frames.length; i++) {
        const nextF = i + 1 < g.frames.length ? g.frames[i + 1] : (g.endFrame ?? g.frames[i] + 2);
        const df = Math.max(1, Math.abs(nextF - g.frames[i]));
        steps.push({ f: startIdx + i, dt: round4(df / fps), df, pause: df >= (g.pauseMinFrames ?? 6) });
      }
    }

    const totalSec = steps.reduce((s, x) => s + x.dt, 0);
    const motionDts = steps.filter((x) => !x.pause).map((x) => x.dt);
    const maxMotionDt = motionDts.length ? Math.max(...motionDts) : 0;
    gestureDefs.push(steps.map(({ f, dt }) => ({ f, dt })));
    gestureSummary.push({
      name: g.name,
      storedFrames: g.frames.length,
      durationSec: Number(totalSec.toFixed(2)),
      maxMotionDt: Number(maxMotionDt.toFixed(3)),
      motionFps: maxMotionDt > 0 ? Number((1 / maxMotionDt).toFixed(1)) : 0,
    });
  }

  // Parole (boucle fluide)
  let talkSteps = [];
  if (cfg.sequences.talk?.frames?.length) {
    const t = cfg.sequences.talk;
    const startIdx = items.length;
    t.frames.forEach((f, i) => {
      addItem({
        label: `${items.length} Parole ${i + 1} (f${f})`,
        kind: 'talk',
        video: t.video,
        srcF: f,
        group: 'talk',
      });
    });
    const n = t.frames.length;
    if (t.mode === 'pingpong') {
      for (let i = 0; i < n - 1; i++) {
        const df = Math.abs(t.frames[i + 1] - t.frames[i]);
        talkSteps.push({ f: startIdx + i, dt: round4(df / fps) });
      }
      for (let i = n - 1; i >= 1; i--) {
        const df = Math.abs(t.frames[i] - t.frames[i - 1]);
        talkSteps.push({ f: startIdx + i, dt: round4(df / fps) });
      }
    } else {
      for (let i = 0; i < n; i++) {
        const nextF = i + 1 < n ? t.frames[i + 1] : (t.endFrame ?? t.frames[i] + 2);
        const df = Math.max(1, Math.abs(nextF - t.frames[i]));
        talkSteps.push({ f: startIdx + i, dt: round4(df / fps) });
      }
    }
    const totalSec = talkSteps.reduce((s, x) => s + x.dt, 0);
    const maxDt = Math.max(...talkSteps.map((x) => x.dt));
    gestureSummary.push({
      name: 'parole',
      storedFrames: t.frames.length,
      durationSec: Number(totalSec.toFixed(2)),
      maxMotionDt: Number(maxDt.toFixed(3)),
      motionFps: maxDt > 0 ? Number((1 / maxDt).toFixed(1)) : 0,
    });
  }

  const cols = cfg.cell.cols ?? Math.ceil(Math.sqrt(items.length)); // grille de référence (planche contact, gain du recadrage)
  const rows = cfg.cell.rows ?? Math.ceil(items.length / cols);
  const sheetBlock = {
    cols,
    rows,
    w: cfg.cell.w,
    h: cfg.cell.h,
    neutral: 0,
    ...(blinkSteps.length ? { blink: blinkSteps } : {}),
    gestures: gestureDefs,
    ...(talkSteps.length ? { talk: talkSteps } : {}),
  };

  return { items, sheetBlock, gestureSummary, cols, rows };
}

const args = parseArgs(process.argv);
const cfgPath = resolve(args.configPath);
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));

// Préparation des dossiers d'extraction (hors Git dans _assets_stock/<personnage>/...)
const videoFrameDirs = {};
for (const [key, def] of Object.entries(cfg.sources.videos)) {
  const vPath = resolve(typeof def === 'string' ? def : def.video);
  const fDir = resolve(typeof def === 'string' ? `${cfg.sources.workDir ?? '_assets_stock/work_npc'}/${key}_frames` : def.framesDir);
  const count = ensureExtracted(vPath, fDir);
  videoFrameDirs[key] = fDir;
  console.log(`Source « ${key} » : ${count} images natives dans ${fDir}`);
}

const { items, sheetBlock, gestureSummary, cols, rows } = buildPlanFromConfig(cfg);
const sheetW = cols * cfg.cell.w;
const sheetH = rows * cfg.cell.h;
const sheetMpx = Number(((sheetW * sheetH) / 1e6).toFixed(2));
console.log(`Planche : ${items.length} images (${cols}×${rows}) · ${sheetW}×${sheetH} px (${sheetMpx} Mpx)`);
if (sheetW > 4096 || sheetH > 4096) {
  console.warn(`ATTENTION : dimension > 4 096 px (${sheetW}×${sheetH}) — plafond GPU dépassé !`);
}
console.table(gestureSummary);

// Serveur HTTP local éphémère (évite les limites IPC base64 de Playwright)
const refPath = cfg.sources.reference ? resolve(cfg.sources.reference) : null;
const bgPath = cfg.preview?.background ? resolve(cfg.preview.background) : null;
const mimeOf = (p) => {
  const e = extname(p).toLowerCase();
  return e === '.webp' ? 'image/webp' : e === '.jpg' || e === '.jpeg' ? 'image/jpeg' : 'image/png';
};

const srv = createServer((req, res) => {
  const u = req.url || '/';
  if (u === '/ref' && refPath) {
    res.writeHead(200, { 'Content-Type': mimeOf(refPath) });
    res.end(readFileSync(refPath));
  } else if (u === '/bg' && bgPath) {
    res.writeHead(200, { 'Content-Type': mimeOf(bgPath) });
    res.end(readFileSync(bgPath));
  } else if (u.startsWith('/v/')) {
    const [, , key, file] = u.split('/');
    const dir = videoFrameDirs[key];
    if (!dir || !file) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(readFileSync(resolve(dir, file)));
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body></body></html>');
  }
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${srv.address().port}`;

const pwTmp = resolve('node_modules/.cache/pw-tmp');
mkdirSync(pwTmp, { recursive: true });
process.env.TEMP = pwTmp;
process.env.TMP = pwTmp;

const require = createRequire(resolve('package.json'));
const { chromium } = require('@playwright/test');

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(origin);

  // sources.videos.<clé>.cutout (facultatif) : réglages de détourage propres à une vidéo (ex. fond plus blanc), qui
  // remplacent ceux de cutout pour ses images seulement.
  const itemsWithUrl = items.map((it) => ({ ...it, url: `${origin}/v/${it.video}/f_${pad4(it.srcF)}.png`, cut: cfg.sources.videos[it.video]?.cutout ?? null }));
  const cutCfg = {
    bgTolOuter: cfg.cutout?.bgTolOuter ?? 30,
    bgTolFringe: cfg.cutout?.bgTolFringe ?? 42,
    holeMinPx: cfg.cutout?.holeMinPx ?? 35,
    holeTol: cfg.cutout?.holeTol ?? 0,
    tintTol: cfg.cutout?.tintTol ?? 0,
    bgChromaMax: cfg.cutout?.bgChromaMax ?? 22,
    tintTolBG: cfg.cutout?.tintTolBG ?? 0,
    bgBlur: cfg.cutout?.bgBlur ?? 0,
    holeFromRel: cfg.cutout?.holeFromRel ?? 0,
    minIslandPx: cfg.cutout?.minIslandPx ?? 0,
    floorFromRel: cfg.cutout?.floorFromRel ?? 1,
    floorLumMin: cfg.cutout?.floorLumMin ?? 0,
    floorChromaMax: cfg.cutout?.floorChromaMax ?? 50,
    gradMax: cfg.cutout?.gradMax ?? 0,
    outlineColor: cfg.cutout?.outlineColor ?? [251, 248, 238],
    // grade (séance 109, choix 8C) : retouche des couleurs de chaque image, avant le liseré : { contrast, saturation,
    // gamma, brightness, rgb: [×r, ×g, ×b] } ; par source, sources.videos.<clé>.cutout.match (même forme) est appliqué
    // avant, pour accorder une vidéo aux autres. Même effet que le filtre eq de ffmpeg (contraste et gamma sur la clarté, saturation sur la couleur).
    grade: cfg.cutout?.grade ?? null,
    darkFloor: cfg.cutout?.darkFloor ?? null,
    eyeBoxRel: cfg.cutout?.eyeBoxRel ?? { dx: 0.18, y1: 0.15, y2: 0.42 },
    sharpen: cfg.cutout?.sharpen ?? 0.65,
    outerOutline: cfg.cutout?.outerOutline ?? 4.8,
    innerOutline: cfg.cutout?.innerOutline ?? 3.0,
    slitOutline: cfg.cutout?.slitOutline ?? 0,
    bustRatioIdle: cfg.cutout?.bustRatioIdle ?? 0.36,
    bustRatioTalk: cfg.cutout?.bustRatioTalk ?? 0.50,
  };
  const hslCfg = cfg.hslCalibration ?? { enabled: Boolean(refPath) };

  const trimCfg = cfg.cell.trim
    ? { pad: cfg.cell.trimPad ?? 1, gutter: cfg.cell.trimGutter ?? 4, align: cfg.cell.trimAlign ?? 2 }
    : null;

  const res = await page.evaluate(async ({ origin, hasRef, hasBg, items, cell, cols, rows, cutCfg, hslCfg, blinkCfg, previewCfg, trimCfg }) => {
    const load = (src) => new Promise((r, j) => { const im = new Image(); im.onload = () => r(im); im.onerror = j; im.src = src; });

    function rgbToHsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0, s = 0, l = (max + min) / 2;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        else if (max === g) h = ((b - r) / d + 2) / 6;
        else h = ((r - g) / d + 4) / 6;
      }
      return [h * 360, s, l];
    }
    function hslToRgb(h, s, l) {
      h = ((h % 360) + 360) % 360 / 360;
      let r, g, b;
      if (s === 0) r = g = b = l;
      else {
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        const f = (t) => {
          if (t < 0) t += 1; if (t > 1) t -= 1;
          if (t < 1 / 6) return p + (q - p) * 6 * t;
          if (t < 1 / 2) return q;
          if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
          return p;
        };
        r = f(h + 1 / 3); g = f(h); b = f(h - 1 / 3);
      }
      return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
    }

    const baseCutCfg = cutCfg;
    function cutout(im, kind, over = null) {
      const cutCfg = over ? { ...baseCutCfg, ...over } : baseCutCfg;
      const w = im.width, h = im.height;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(im, 0, 0);
      const id = ctx.getImageData(0, 0, w, h);
      const d = id.data;

      let br = 0, bg = 0, bb = 0, bc = 0;
      for (const [sx, sy] of [[4, 4], [w - 24, 4], [4, h - 24], [w - 24, h - 24]]) {
        for (let y = sy; y < sy + 20; y++) for (let x = sx; x < sx + 20; x++) {
          const k = (y * w + x) * 4;
          br += d[k]; bg += d[k + 1]; bb += d[k + 2]; bc++;
        }
      }
      br /= bc; bg /= bc; bb /= bc;

      // cutCfg.bgBlur > 0 : la couleur est jugée sur une copie lissée (moyenne d'un carré de 2 × bgBlur + 1 px),
      // pour que le grain de la vidéo ne fasse pas échouer des pixels du fond un par un (taches mouchetées).
      let sd = d;
      if (cutCfg.bgBlur > 0) {
        const R = cutCfg.bgBlur, tmp = new Float32Array(w * h * 3);
        sd = new Uint8ClampedArray(d.length);
        for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) {
          let acc = 0, n = 0;
          for (let x = -R; x < w + R; x++) {
            if (x + R < w) { acc += d[(y * w + x + R) * 4 + c]; n++; }
            if (x - R - 1 >= 0) { acc -= d[(y * w + x - R - 1) * 4 + c]; n--; }
            if (x >= 0 && x < w) tmp[(y * w + x) * 3 + c] = acc / n;
          }
        }
        for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
          let acc = 0, n = 0;
          for (let y = -R; y < h + R; y++) {
            if (y + R < h) { acc += tmp[((y + R) * w + x) * 3 + c]; n++; }
            if (y - R - 1 >= 0) { acc -= tmp[((y - R - 1) * w + x) * 3 + c]; n--; }
            if (y >= 0 && y < h) sd[(y * w + x) * 4 + c] = acc / n;
          }
        }
      }
      // cutCfg.floorLumMin > 0 : sous floorFromRel (part de la hauteur de l'image), tout pixel clair et peu coloré est
      // du sol (ombre de contact grise ou chaude sous les pieds) ; chaussures (sombres), jambes et canne (colorées) restent.
      const floorY0 = Math.round(h * cutCfg.floorFromRel);
      // cutCfg.gradMax > 0 (séance 108) : le fond extérieur ne s'étend qu'à travers des zones lisses (écart de couleur
      // entre voisins ≤ gradMax sur la copie lissée) : il s'arrête au contour du dessin, même quand l'intérieur a la
      // couleur du fond (col crème, reflets clairs des cheveux), au lieu de l'effacer dans une image et pas dans l'autre.
      const gradAt = (i) => {
        const x = i % w, y = (i - x) / w;
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return 0;
        let g = 0;
        for (let c = 0; c < 3; c++) {
          g = Math.max(g, Math.abs(sd[(i + 1) * 4 + c] - sd[(i - 1) * 4 + c]) / 2, Math.abs(sd[(i + w) * 4 + c] - sd[(i - w) * 4 + c]) / 2);
        }
        return g;
      };
      const isBgOuter = (k, tol = cutCfg.bgTolOuter) => {
        const r = sd[k], g = sd[k + 1], b = sd[k + 2];
        if (cutCfg.floorLumMin > 0 && (k >> 2) >= floorY0 * w) {
          return 0.3 * r + 0.59 * g + 0.11 * b >= cutCfg.floorLumMin && Math.max(r, g, b) - Math.min(r, g, b) < cutCfg.floorChromaMax;
        }
        if (cutCfg.tintTol > 0 && (Math.abs((b - r) - (bb - br)) > cutCfg.tintTol || Math.abs((g - r) - (bg - br)) > cutCfg.tintTol)) return false; // teinte différente du fond (ex. chemise bleutée sur fond gris chaud)
        if (cutCfg.tintTolBG > 0 && (b - g) - (bb - bg) > cutCfg.tintTolBG) return false; // plus bleuté que le fond (ex. reflets pâles des cheveux gris sur fond crème) ; un seul sens : le fond peut être moins bleu sur un côté
        return Math.abs(r - br) < tol && Math.abs(g - bg) < tol && Math.abs(b - bb) < tol && (Math.max(r, g, b) - Math.min(r, g, b)) < cutCfg.bgChromaMax;
      };
      // cutCfg.holeTol > 0 : un creux fermé est du fond s'il est proche de la couleur du fond (même test que
      // l'extérieur, fond ombré compris) ; sinon (défaut) seulement s'il est presque blanc (hôtesse).
      const isBgHole = cutCfg.holeTol > 0 ? (k) => isBgOuter(k, cutCfg.holeTol) : (k) => {
        const r = d[k], g = d[k + 1], b = d[k + 2];
        const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
        return minC >= 224 && (maxC - minC) <= 16 && Math.abs(r - br) <= 22 && Math.abs(g - bg) <= 22 && Math.abs(b - bb) <= 22;
      };

      const bgMask = new Uint8Array(w * h);
      const q = new Int32Array(w * h);
      let qh = 0, qt = 0;
      const push = (idx) => {
        if (bgMask[idx]) return;
        if (cutCfg.gradMax > 0 && idx < floorY0 * w && gradAt(idx) > cutCfg.gradMax) return; // contour : le fond s'arrête là
        if (isBgOuter(idx * 4, cutCfg.bgTolOuter)) { bgMask[idx] = 1; q[qt++] = idx; }
      };
      for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
      for (let y = 0; y < h; y++) { push(y * w); push(y * w + (w - 1)); }
      while (qh < qt) {
        const idx = q[qh++];
        const x = idx % w, y = (idx - x) / w;
        if (x > 0) push(idx - 1); if (x + 1 < w) push(idx + 1);
        if (y > 0) push(idx - w); if (y + 1 < h) push(idx + w);
      }

      let topY = h, headSumX = 0, headCnt = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!bgMask[y * w + x]) { if (y < topY) topY = y; }
      const approxRefH = kind === 'talk' ? h * cutCfg.bustRatioTalk : h * cutCfg.bustRatioIdle;
      for (let y = topY + Math.round(approxRefH * 0.15); y < topY + Math.round(approxRefH * 0.45); y++) {
        for (let x = Math.round(w * 0.30); x < Math.round(w * 0.70); x++) {
          if (!bgMask[y * w + x]) { headSumX += x; headCnt++; }
        }
      }
      const headCx = headCnt > 0 ? headSumX / headCnt : w / 2;
      const eyeBox = {
        x1: headCx - approxRefH * cutCfg.eyeBoxRel.dx,
        x2: headCx + approxRefH * cutCfg.eyeBoxRel.dx,
        y1: topY + approxRefH * cutCfg.eyeBoxRel.y1,
        y2: topY + approxRefH * cutCfg.eyeBoxRel.y2,
      };

      const vis = new Uint8Array(w * h);
      let holesCleared = 0;
      // cutCfg.holeFromRel > 0 : les creux ne sont cherchés qu'à partir de cette part de la hauteur du personnage
      // (ex. 0.5 : jambes et canne seulement ; les reflets pâles des cheveux ne sont jamais vidés).
      const holeY0 = Math.max(topY + 10, Math.round(topY + cutCfg.holeFromRel * (h - topY)));
      for (let y = holeY0; y < h - 10; y++) {
        for (let x = 2; x < w - 2; x++) {
          const idx = y * w + x;
          if (bgMask[idx] || vis[idx]) continue;
          if (!isBgHole(idx * 4)) continue;
          let ch = 0, ct = 0;
          const comp = [];
          q[ct++] = idx; vis[idx] = 1;
          let sx = 0, sy = 0;
          while (ch < ct) {
            const u = q[ch++];
            comp.push(u);
            const ux = u % w, uy = (u - ux) / w;
            sx += ux; sy += uy;
            for (const v of [u - 1, u + 1, u - w, u + w]) {
              if (v < 0 || v >= w * h || vis[v] || bgMask[v]) continue;
              if (isBgHole(v * 4)) { vis[v] = 1; q[ct++] = v; }
            }
          }
          const cx = sx / comp.length, cy = sy / comp.length;
          const inEyes = cx >= eyeBox.x1 && cx <= eyeBox.x2 && cy >= eyeBox.y1 && cy <= eyeBox.y2;
          if (comp.length >= cutCfg.holeMinPx && !inEyes) {
            for (const u of comp) bgMask[u] = 2;
            holesCleared++;
          }
        }
      }

      // cutCfg.closeTop { px, rel } (séance 109, vidéo « tour ») : là où des reflets des cheveux ont exactement la couleur
      // du fond, le fond y mord des encoches. Dans le haut du personnage (rel : part de sa hauteur), on comble les creux
      // de la silhouette plus étroits que 2 × px (fermeture : grossir puis amincir la silhouette, en carré).
      if (cutCfg.closeTop?.px > 0) {
        const R = Math.round(cutCfg.closeTop.px);
        const y1 = Math.min(h, Math.round(topY + (cutCfg.closeTop.rel ?? 0.3) * (h - topY)));
        const y0 = Math.max(0, topY - R - 1);
        const H2 = y1 - y0;
        const fg = new Uint8Array(w * H2);
        for (let y = 0; y < H2; y++) for (let x = 0; x < w; x++) fg[y * w + x] = bgMask[(y + y0) * w + x] ? 0 : 1;
        const pass = (src, grow) => {
          const a = new Uint8Array(w * H2), b = new Uint8Array(w * H2);
          for (let y = 0; y < H2; y++) for (let x = 0; x < w; x++) {
            let v = grow ? 0 : 1;
            for (let k = Math.max(0, x - R); k <= Math.min(w - 1, x + R); k++) { const s = src[y * w + k]; if (grow ? s : !s) { v = grow ? 1 : 0; break; } }
            a[y * w + x] = v;
          }
          for (let y = 0; y < H2; y++) for (let x = 0; x < w; x++) {
            let v = grow ? 0 : 1;
            for (let k = Math.max(0, y - R); k <= Math.min(H2 - 1, y + R); k++) { const s = a[k * w + x]; if (grow ? s : !s) { v = grow ? 1 : 0; break; } }
            b[y * w + x] = v;
          }
          return b;
        };
        const closed = pass(pass(fg, true), false);
        for (let y = 0; y < H2; y++) for (let x = 0; x < w; x++) {
          if (closed[y * w + x] && !fg[y * w + x] && y + y0 >= topY) bgMask[(y + y0) * w + x] = 0;
        }
      }

      for (let i = 0; i < w * h; i++) if (bgMask[i]) d[i * 4 + 3] = 0;
      const fringe = [];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (bgMask[i]) continue;
          const adj = bgMask[i - 1] || bgMask[i + 1] || bgMask[i - w] || bgMask[i + w];
          if (adj && isBgOuter(i * 4, cutCfg.bgTolFringe)) fringe.push([i, adj]);
        }
      }
      for (const [i, tag] of fringe) { d[i * 4 + 3] = 0; bgMask[i] = tag; }

      // cutCfg.minIslandPx > 0 : retire les petits îlots opaques détachés du personnage (ombre au sol mouchetée).
      if (cutCfg.minIslandPx > 0) {
        const seen = new Uint8Array(w * h);
        for (let i0 = 0; i0 < w * h; i0++) {
          if (bgMask[i0] || seen[i0]) continue;
          let ch = 0, ct = 0;
          q[ct++] = i0; seen[i0] = 1;
          while (ch < ct) {
            const u = q[ch++];
            const ux = u % w;
            if (ux > 0 && !bgMask[u - 1] && !seen[u - 1]) { seen[u - 1] = 1; q[ct++] = u - 1; }
            if (ux + 1 < w && !bgMask[u + 1] && !seen[u + 1]) { seen[u + 1] = 1; q[ct++] = u + 1; }
            if (u >= w && !bgMask[u - w] && !seen[u - w]) { seen[u - w] = 1; q[ct++] = u - w; }
            if (u + w < w * h && !bgMask[u + w] && !seen[u + w]) { seen[u + w] = 1; q[ct++] = u + w; }
          }
          if (ct < cutCfg.minIslandPx) for (let t = 0; t < ct; t++) { bgMask[q[t]] = 3; d[q[t] * 4 + 3] = 0; }
        }
      }

      ctx.putImageData(id, 0, 0);
      return { canvas: c, bgMask, w, h, holesCleared };
    }

    function makeHighResBlink(baseCut, mode, bCfg) {
      const w = baseCut.w, h = baseCut.h;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(baseCut.canvas, 0, 0);
      const id = ctx.getImageData(0, 0, w, h);
      const d = id.data;

      const [sx1, sy1, sx2, sy2] = bCfg.skinSample;
      let sr = 0, sg = 0, sb = 0, scnt = 0;
      for (let y = sy1; y <= sy2; y++) {
        for (let x = sx1; x <= sx2; x++) {
          const k = (y * w + x) * 4;
          const r = d[k], g = d[k + 1], b = d[k + 2];
          if (r > 195 && g > 160 && b > 130 && r > b + 15) { sr += r; sg += g; sb += b; scnt++; }
        }
      }
      sr = scnt ? sr / scnt : 238;
      sg = scnt ? sg / scnt : 210;
      sb = scnt ? sb / scnt : 185;

      const lidFrac = mode === 'half' ? (bCfg.halfLidFrac ?? 0.50) : (bCfg.fullLidFrac ?? 0.68);
      for (const L of bCfg.lenses) {
        const minLx = Math.floor(L.cx - L.rx), maxLx = Math.ceil(L.cx + L.rx);
        const minLy = Math.floor(L.cy - L.ry), maxLy = Math.ceil(L.cy + L.ry);
        const lh = maxLy - minLy;
        const tilt = L.tilt ?? 0;

        for (let y = minLy; y <= maxLy; y++) {
          for (let x = minLx; x <= maxLx; x++) {
            const nx = (x - L.cx) / L.rx;
            const ny = (y - L.cy) / L.ry;
            if (nx * nx + ny * ny > 0.98) continue;
            const curveY = minLy + lh * lidFrac + (1 - nx * nx) * (mode === 'half' ? 2.5 : 5.5) + nx * lh * tilt;
            const k = (y * w + x) * 4;
            const vFrac = (y - minLy) / lh;

            if (mode === 'full') {
              let shade = vFrac < 0.25 ? 0.91 + vFrac * 0.36 : (y < curveY ? 1.02 - Math.abs(nx) * 0.07 : 0.96 - (y - curveY) * 0.006);
              if (Math.abs(vFrac - 0.24) < 0.035) shade *= 0.94;
              d[k] = Math.min(255, Math.max(0, Math.round(sr * shade)));
              d[k + 1] = Math.min(255, Math.max(0, Math.round(sg * shade)));
              d[k + 2] = Math.min(255, Math.max(0, Math.round(sb * shade)));
            } else {
              if (y <= curveY) {
                let shade = vFrac < 0.25 ? 0.91 + vFrac * 0.36 : 1.01 - Math.abs(nx) * 0.07;
                d[k] = Math.min(255, Math.max(0, Math.round(sr * shade)));
                d[k + 1] = Math.min(255, Math.max(0, Math.round(sg * shade)));
                d[k + 2] = Math.min(255, Math.max(0, Math.round(sb * shade)));
              } else if (y <= curveY + 3.5) {
                d[k] = Math.round(d[k] * 0.87);
                d[k + 1] = Math.round(d[k + 1] * 0.87);
                d[k + 2] = Math.round(d[k + 2] * 0.87);
              }
            }
          }
        }
        ctx.putImageData(id, 0, 0);

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(L.cx, L.cy, L.rx - 1.5, L.ry - 1.5, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = bCfg.lashColor ?? '#2a1f18';
        ctx.lineWidth = mode === 'half' ? 3.8 : 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = minLx + 2; x <= maxLx - 2; x++) {
          const nx = (x - L.cx) / L.rx;
          const cy = minLy + lh * lidFrac + (1 - nx * nx) * (mode === 'half' ? 2.5 : 5.5) + nx * lh * tilt;
          if (x === minLx + 2) ctx.moveTo(x, cy); else ctx.lineTo(x, cy);
        }
        ctx.stroke();
        ctx.restore();
        d.set(ctx.getImageData(0, 0, w, h).data);
      }
      return { canvas: c, bgMask: baseCut.bgMask, w, h, holesCleared: 0 };
    }

    // Mesure du cadre de référence :
    // - cropMode === 'bust' : sommet des cheveux -> ligne de ceinture sombre (ex. hôtesse derrière comptoir)
    // - cropMode === 'full' : sommet de la tête -> bas des semelles (ex. agent de sécurité debout)
    function measureFrame(cut, kind, cropMode) {
      const d = cut.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cut.w, cut.h).data;
      let topY = cut.h, botY = 0;
      for (let y = 0; y < cut.h; y++) {
        for (let x = 0; x < cut.w; x++) {
          if (d[(y * cut.w + x) * 4 + 3] > 200) {
            if (y < topY) topY = y;
            if (y > botY) botY = y;
          }
        }
      }
      let refY = botY;
      // cell.footMinRel (séance 111, facultatif) : le sol est la ligne la plus basse assez large pour être une semelle
      // (au moins footMinRel × la hauteur du dessin en pixels opaques), pas le point le plus bas : de profil, le bout de
      // la canne, plus près de la caméra, descend sous les chaussures ; posé au sol, il soulevait la mamie.
      if (cropMode === 'full' && cell.footMinRel) {
        const minPx = cell.footMinRel * (botY - topY);
        for (let y = botY; y > topY; y--) {
          let n = 0;
          for (let x = 0; x < cut.w; x++) if (d[(y * cut.w + x) * 4 + 3] > 200) n++;
          if (n >= minPx) { refY = y; break; }
        }
      }
      if (cropMode === 'bust') {
        refY = -1;
        const minSearch = topY + Math.round(cut.h * (kind === 'talk' ? 0.42 : 0.28));
        for (let y = minSearch; y < cut.h - 20; y++) {
          let op = 0, dark = 0;
          for (let x = 0; x < cut.w; x++) {
            const k = (y * cut.w + x) * 4;
            if (d[k + 3] > 200) { op++; if (0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2] < 95) dark++; }
          }
          if (op > 40 && dark / op > 0.62) { refY = y; break; }
        }
        if (refY < 0) refY = Math.round(topY + cut.h * (kind === 'talk' ? 0.52 : 0.40));
      }
      const refH = Math.max(1, refY - topY);
      let sumX = 0, cnt = 0;
      const y1 = topY + Math.round(refH * (cropMode === 'bust' ? 0.58 : 0.35));
      const y2 = topY + Math.round(refH * (cropMode === 'bust' ? 0.90 : 0.70));
      for (let y = y1; y <= y2; y++) {
        for (let x = Math.round(cut.w * 0.34); x <= Math.round(cut.w * 0.66); x++) {
          if (d[(y * cut.w + x) * 4 + 3] > 200) { sumX += x; cnt++; }
        }
      }
      return { topY, refY, refH, centerX: cnt > 0 ? sumX / cnt : cut.w / 2 };
    }

    function measureBands(cut, m) {
      const d = cut.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cut.w, cut.h).data;
      const hair = { h: 0, s: 0, l: 0, n: 0 }, skin = { h: 0, s: 0, l: 0, n: 0 };
      for (let y = m.topY; y < m.refY; y++) {
        for (let x = 0; x < cut.w; x++) {
          const k = (y * cut.w + x) * 4;
          if (d[k + 3] < 220) continue;
          const [h, s, l] = rgbToHsl(d[k], d[k + 1], d[k + 2]);
          if (h >= 34 && h <= 58 && s > 0.32 && l > 0.35 && l < 0.85) { hair.h += h; hair.s += s; hair.l += l; hair.n++; }
          else if (h >= 15 && h < 34 && s > 0.18 && s < 0.65 && l > 0.45 && l < 0.85) { skin.h += h; skin.s += s; skin.l += l; skin.n++; }
        }
      }
      const avg = (b) => b.n ? { h: b.h / b.n, s: b.s / b.n, l: b.l / b.n } : null;
      return { hair: avg(hair), skin: avg(skin) };
    }

    function recalibrateHsl(canvas, srcB, refB) {
      if (!srcB?.hair || !refB?.hair) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = id.data;
      const dhH = refB.hair.h - srcB.hair.h;
      const dsH = Math.min(1.35, Math.max(0.75, refB.hair.s / Math.max(0.05, srcB.hair.s)));
      const dlH = refB.hair.l - srcB.hair.l;
      const dhS = (srcB.skin && refB.skin) ? (refB.skin.h - srcB.skin.h) : 0;
      const dsS = (srcB.skin && refB.skin) ? Math.min(1.25, Math.max(0.8, refB.skin.s / Math.max(0.05, srcB.skin.s))) : 1;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        let [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
        if (h >= 34 && h <= 62 && s > 0.25) { h += dhH; s = Math.min(1, s * dsH); l = Math.min(0.95, Math.max(0.1, l + dlH * 0.6)); }
        else if (h >= 14 && h < 34 && s > 0.14 && l > 0.35) { h += dhS; s = Math.min(1, s * dsS); }
        const [r, g, b] = hslToRgb(h, s, l);
        d[i] = r; d[i + 1] = g; d[i + 2] = b;
      }
      ctx.putImageData(id, 0, 0);
    }

    function gradeCanvas(canvas, g) {
      if (!g) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const im = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = im.data;
      const con = g.contrast ?? 1, sat = g.saturation ?? 1, inv = 1 / (g.gamma ?? 1), bri = g.brightness ?? 0;
      const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
      // Gains R, V, B par ligne : `rgb` partout, sauf dans les bandes `bands` [{ from, to, rgb }] (part de la hauteur de
      // la case), raccordées en douceur sur `blend` px (accord d'une vidéo aux autres zone par zone : ex. de profil, la
      // veste et la jupe plus sombres et plus orangées que de face et de dos, mais pas les cheveux — séance 111). Dans
      // une bande, le gain ne touche que les couleurs franches (saturation ≥ `bandSat`, en douceur en dessous) : les
      // blancs et les gris (col de chemisier, cheveux) restent tels quels.
      const base = g.rgb ?? [1, 1, 1];
      const H = canvas.height, blend = g.blend ?? 12, bandSat = g.bandSat ?? 0.2;
      const rowGain = Array.from({ length: H }, (_, y) => {
        let k = base;
        for (const bd of g.bands ?? []) {
          const y0 = bd.from * H, y1 = bd.to * H;
          const w = Math.min(1, Math.max(0, Math.min(y - y0 + blend / 2, y1 - y + blend / 2) / blend));
          if (w > 0) k = k.map((v, j) => v + (bd.rgb[j] - v) * w);
        }
        return k === base ? null : k;
      });
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        let [kr, kg, kb] = base;
        const rk = rowGain[Math.floor(i / 4 / canvas.width)];
        if (rk) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), sw = mx ? Math.min(1, (mx - Math.min(d[i], d[i + 1], d[i + 2])) / mx / bandSat) : 0;
          kr += (rk[0] - kr) * sw; kg += (rk[1] - kg) * sw; kb += (rk[2] - kb) * sw;
        }
        const r = (d[i] / 255) * kr, gg = (d[i + 1] / 255) * kg, b = (d[i + 2] / 255) * kb;
        const y = 0.299 * r + 0.587 * gg + 0.114 * b;
        const y2 = Math.pow(clamp((y - 0.5) * con + 0.5 + bri), inv);
        d[i] = Math.round(clamp(y2 + (r - y) * sat) * 255);
        d[i + 1] = Math.round(clamp(y2 + (gg - y) * sat) * 255);
        d[i + 2] = Math.round(clamp(y2 + (b - y) * sat) * 255);
      }
      ctx.putImageData(im, 0, 0);
    }

    // Plancher des noirs (séance 109) : dans une bande de l'image (fromRel → toRel de la hauteur de la case), les
    // pixels opaques plus sombres que `knee` sont relevés en douceur vers `lum` (même ajout sur R, V, B) : les coutures sombres
    // de la vidéo, accentuées par la netteté et le contraste, ne deviennent pas des points noirs qui clignotent.
    function darkFloorCanvas(canvas, f) {
      if (!f) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const im = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = im.data;
      const lum = f.lum ?? 40, knee = f.knee ?? 80;
      const y0 = Math.round((f.fromRel ?? 0) * canvas.height), y1 = Math.round((f.toRel ?? 1) * canvas.height);
      for (let y = y0; y < y1; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const i = (y * canvas.width + x) * 4;
          if (d[i + 3] < 240) continue;
          const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (l >= knee) continue;
          const nl = lum + (l * (knee - lum)) / knee;
          const add = nl - l; // relevé à part égale sur R, V, B : la couleur ne s'emballe pas (un facteur rendait les coutures rouges)
          d[i] = Math.min(255, Math.round(d[i] + add));
          d[i + 1] = Math.min(255, Math.round(d[i + 1] + add));
          d[i + 2] = Math.min(255, Math.round(d[i + 2] + add));
        }
      }
      ctx.putImageData(im, 0, 0);
    }

    // slitR > 0 (séance 112, mamie) : dans un creux étroit (dessin des deux côtés à moins de outerR, ex. entre les cheveux
    // et l'épaule), le liseré n'a que slitR px de chaque côté au lieu de remplir tout le creux de blanc.
    function sharpenAndOutline(canvas, strength, outerR, innerR, color = [251, 248, 238], slitR = 0) {
      const w = canvas.width, h = canvas.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const src = ctx.getImageData(0, 0, w, h);
      const sd = src.data;
      const out = new Uint8ClampedArray(sd);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = (y * w + x) * 4;
          if (sd[i + 3] < 240) continue;
          if (sd[i - 4 + 3] < 240 || sd[i + 4 + 3] < 240 || sd[i - w * 4 + 3] < 240 || sd[i + w * 4 + 3] < 240) continue;
          for (let c = 0; c < 3; c++) {
            const lap = 4 * sd[i + c] - sd[i - 4 + c] - sd[i + 4 + c] - sd[i - w * 4 + c] - sd[i + w * 4 + 3 * 0 + c];
            out[i + c] = Math.max(0, Math.min(255, Math.round(sd[i + c] + strength * 0.25 * lap)));
          }
        }
      }
      const transKind = new Uint8Array(w * h);
      const q = new Int32Array(w * h);
      let qh = 0, qt = 0;
      const pushT = (idx) => { if (transKind[idx] || out[idx * 4 + 3] > 200) return; transKind[idx] = 1; q[qt++] = idx; };
      for (let x = 0; x < w; x++) { pushT(x); pushT((h - 1) * w + x); }
      for (let y = 0; y < h; y++) { pushT(y * w); pushT(y * w + (w - 1)); }
      while (qh < qt) {
        const u = q[qh++];
        const x = u % w, y = (u - x) / w;
        if (x > 0) pushT(u - 1); if (x + 1 < w) pushT(u + 1);
        if (y > 0) pushT(u - w); if (y + 1 < h) pushT(u + w);
      }
      for (let i = 0; i < w * h; i++) if (!transKind[i] && out[i * 4 + 3] <= 200) transKind[i] = 2;
      const rMax = Math.ceil(outerR);
      const finalData = new Uint8ClampedArray(out);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (out[i + 3] > 200) continue;
          let rad = transKind[y * w + x] === 2 ? innerR : outerR;
          if (slitR > 0 && rad === outerR) {
            const op = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && out[(yy * w + xx) * 4 + 3] > 200;
            const hit = (dx, dy) => { for (let s = 1; s <= rMax; s++) if (op(x + dx * s, y + dy * s)) return true; return false; };
            if ((hit(1, 0) && hit(-1, 0)) || (hit(0, 1) && hit(0, -1)) || (hit(1, 1) && hit(-1, -1)) || (hit(1, -1) && hit(-1, 1))) rad = slitR;
          }
          const r2 = rad * rad;
          let minD2 = r2 + 1;
          for (let dy = -rMax; dy <= rMax; dy++) {
            const yy = y + dy; if (yy < 0 || yy >= h) continue;
            for (let dx = -rMax; dx <= rMax; dx++) {
              const xx = x + dx; if (xx < 0 || xx >= w) continue;
              const d2 = dx * dx + dy * dy;
              if (d2 >= minD2) continue;
              if (out[(yy * w + xx) * 4 + 3] > 200) minD2 = d2;
            }
          }
          if (minD2 <= r2) {
            const dist = Math.sqrt(minD2);
            const alpha = dist <= rad - 1 ? 255 : Math.round(255 * Math.max(0, rad - dist));
            if (alpha > out[i + 3]) {
              finalData[i] = color[0]; finalData[i + 1] = color[1]; finalData[i + 2] = color[2]; finalData[i + 3] = alpha;
            }
          }
        }
      }
      ctx.putImageData(new ImageData(finalData, w, h), 0, 0);
    }

    const cropMode = cell.cropMode ?? 'bust';
    let refBands = null;
    if (hasRef && hslCfg.enabled) {
      const refIm = await load(`${origin}/ref`);
      const refCut = cutout(refIm, 'ref');
      const refM = measureFrame(refCut, 'ref', cropMode);
      refBands = measureBands(refCut, refM);
    }

    const cuts = [];
    const ms = [];
    let totalHolesCleared = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.kind === 'blink_half') {
        cuts.push(makeHighResBlink(cuts[0], 'half', blinkCfg));
        ms.push(ms[0]);
        continue;
      }
      if (it.kind === 'blink_full') {
        cuts.push(makeHighResBlink(cuts[0], 'full', blinkCfg));
        ms.push(ms[0]);
        continue;
      }
      const im = await load(it.url);
      const cut = cutout(im, it.kind === 'talk' ? 'talk' : 'idle', it.cut);
      totalHolesCleared += cut.holesCleared;
      cuts.push(cut);
      ms.push(measureFrame(cut, it.kind === 'talk' ? 'talk' : 'idle', cropMode));
    }

    const median = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
    const idleIndices = items.map((it, i) => (it.kind !== 'talk' ? i : -1)).filter((i) => i >= 0);
    const talkIndices = items.map((it, i) => (it.kind === 'talk' ? i : -1)).filter((i) => i >= 0);
    const agg = (idxs) => ({
      refY: median(idxs.map((i) => ms[i].refY)),
      refH: median(idxs.map((i) => ms[i].refH)),
      centerX: median(idxs.map((i) => ms[i].centerX)),
    });
    // cell.align === 'neutral' : toutes les images (parole comprise) reçoivent le même placement que
    // la pose neutre (même vidéo, caméra fixe) → le mouvement de la vidéo est gardé tel quel, sans
    // recentrage image par image ni saut entre deux séquences (personnage en pied, une seule vidéo).
    const ga = cell.align === 'neutral'
      ? { idle: ms[0], talk: ms[0] }
      : {
        idle: agg(idleIndices),
        talk: talkIndices.length ? agg(talkIndices) : null,
      };
    // cell.align === 'video' : un placement par vidéo source (médiane de ses images), toutes ramenées à la
    // même hauteur (targetHeight) et au même point d'appui. Pour plusieurs vidéos cadrées différemment
    // (ex. marches de profil, de face et de dos) : chaque marche sur place garde son mouvement, sans saut.
    const byVideo = cell.align === 'video'
      ? Object.fromEntries([...new Set(items.map((it) => it.video))].map((v) => [v, agg(items.map((it, i) => (it.video === v && !it.kind.startsWith('blink') ? i : -1)).filter((i) => i >= 0))]))
      : null;
    const idleBands = refBands ? measureBands(cuts[0], ga.idle) : null;
    const talkBands = refBands && talkIndices.length ? measureBands(cuts[talkIndices[0]], ga.talk) : null;

    const cells = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const g = byVideo ? byVideo[it.video] : it.kind === 'talk' && ga.talk ? ga.talk : ga.idle;
      const scale = cell.targetHeight / g.refH;
      const c = document.createElement('canvas');
      c.width = cell.w; c.height = cell.h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(cuts[i].canvas, cell.anchorX - g.centerX * scale, cell.anchorY - g.refY * scale, cuts[i].w * scale, cuts[i].h * scale);
      // Gomme manuelle (séance 112, choix 2B de l'auteur) : cell.erase [{ cell, rects: [[x0, y0, x1, y1]] }] (coordonnées de
      // la case, indices de la planche) : rend transparent ce que la vidéo a laissé et qu'aucun réglage ne sépare du dessin
      // (ex. ombre portée du pied levé, de dos). Avant le liseré, qui suit alors le nouveau contour.
      for (const er of cell.erase ?? []) {
        if (er.cell !== i) continue;
        for (const [x0, y0, x1, y1] of er.rects) ctx.clearRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      }
      if (refBands) recalibrateHsl(c, it.kind === 'talk' ? talkBands : idleBands, refBands);
      gradeCanvas(c, it.cut?.match); // accord d'une vidéo aux autres (ex. vidéo « tour » plus mauve), puis
      gradeCanvas(c, cutCfg.grade); // la retouche commune à toutes les images
      sharpenAndOutline(c, cutCfg.sharpen, cutCfg.outerOutline, cutCfg.innerOutline, cutCfg.outlineColor, cutCfg.slitOutline);
      darkFloorCanvas(c, cutCfg.darkFloor); // après la netteté, qui creusait encore les coutures
      cells.push(c);
    }

    // Recadrage serré par image (option cell.trim) : chaque case est rognée au plus près de son
    // dessin (alpha > 0, + `trimPad` px transparents), puis rangée sur une planche compacte. Chaque
    // image garde son cadre propre (w × h) et sa position d'origine (ox, oy) : le jeu la replace au
    // même endroit, même point d'appui, aucun saut (Texture PixiJS avec `orig` + `trim`).
    let trimFrames = null;
    const sheet = document.createElement('canvas');
    if (trimCfg) {
      const pad = trimCfg.pad;
      const gut = trimCfg.gutter;
      const align = trimCfg.align;
      const boxes = cells.map((cv) => {
        const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cell.w, cell.h).data;
        let x1 = cell.w, y1 = cell.h, x2 = -1, y2 = -1;
        for (let y = 0; y < cell.h; y++) {
          for (let x = 0; x < cell.w; x++) {
            if (d[(y * cell.w + x) * 4 + 3] > 0) {
              if (x < x1) x1 = x; if (x > x2) x2 = x;
              if (y < y1) y1 = y; if (y > y2) y2 = y;
            }
          }
        }
        if (x2 < 0) return { ox: 0, oy: 0, w: 1, h: 1 };
        const ox = Math.max(0, x1 - pad), oy = Math.max(0, y1 - pad);
        return { ox, oy, w: Math.min(cell.w, x2 + 1 + pad) - ox, h: Math.min(cell.h, y2 + 1 + pad) - oy };
      });
      // Rangement en étagères, deux façons essayées pour chaque largeur de planche (la plus petite
      // surface l'emporte) : (1) images triées par hauteur, étagères remplies dans l'ordre ;
      // (2) images triées par largeur, chacune posée sur la première étagère où elle tient
      // (équilibre les largeurs quand toutes les images ont presque la même hauteur).
      const up = (v) => Math.ceil(v / align) * align;
      const byH = boxes.map((b, i) => i).sort((a, b) => boxes[b].h - boxes[a].h || boxes[b].w - boxes[a].w || a - b);
      const byW = boxes.map((b, i) => i).sort((a, b) => boxes[b].w - boxes[a].w || boxes[b].h - boxes[a].h || a - b);
      const finish = (shelves) => {
        const pos = new Array(boxes.length);
        let y = 0, usedW = 0, H = 0;
        for (const s of shelves) {
          let x = 0;
          for (const i of s.items) {
            pos[i] = { x, y };
            usedW = Math.max(usedW, x + boxes[i].w);
            x = up(x + boxes[i].w + gut);
          }
          H = y + s.h;
          y = up(y + s.h + gut);
        }
        return { pos, W: usedW, H };
      };
      const packInOrder = (W) => {
        const shelves = [];
        let cur = null;
        for (const i of byH) {
          const b = boxes[i];
          if (!cur || (cur.x > 0 && cur.x + b.w > W)) { cur = { items: [], x: 0, h: 0 }; shelves.push(cur); }
          cur.items.push(i);
          cur.h = Math.max(cur.h, b.h);
          cur.x = up(cur.x + b.w + gut);
        }
        return finish(shelves);
      };
      const packFirstFit = (W) => {
        const shelves = [];
        for (const i of byW) {
          const b = boxes[i];
          let s = shelves.find((t) => t.x + b.w <= W);
          if (!s) { s = { items: [], x: 0, h: 0 }; shelves.push(s); }
          s.items.push(i);
          s.h = Math.max(s.h, b.h);
          s.x = up(s.x + b.w + gut);
        }
        return finish(shelves);
      };
      const maxW = Math.max(...boxes.map((b) => b.w));
      let best = null;
      for (let W = maxW; W <= 4096; W += align) {
        for (const p of [packInOrder(W), packFirstFit(W)]) {
          if (p.H > 4096) continue;
          if (!best || p.W * p.H < best.W * best.H || (p.W * p.H === best.W * best.H && Math.abs(p.W - p.H) < Math.abs(best.W - best.H))) best = p;
        }
      }
      if (!best) throw new Error(`Recadrage serré : impossible de ranger ${boxes.length} images dans 4 096 × 4 096 px (surface utile ${(boxes.reduce((s, b) => s + b.w * b.h, 0) / 1e6).toFixed(2)} Mpx, plus grande image ${Math.max(...boxes.map((b) => b.w))} × ${Math.max(...boxes.map((b) => b.h))} px) : réduire le nombre d'images ou leur taille.`);
      sheet.width = best.W;
      sheet.height = best.H;
      const sctx = sheet.getContext('2d');
      trimFrames = boxes.map((b, i) => {
        const { x, y } = best.pos[i];
        sctx.drawImage(cells[i], b.ox, b.oy, b.w, b.h, x, y, b.w, b.h);
        return [x, y, b.w, b.h, b.ox, b.oy];
      });
    } else {
      sheet.width = cols * cell.w;
      sheet.height = rows * cell.h;
      const sctx = sheet.getContext('2d');
      for (let i = 0; i < cells.length; i++) sctx.drawImage(cells[i], (i % cols) * cell.w, Math.floor(i / cols) * cell.h);
    }

    // Planche contact (miniatures lisibles)
    const TW = Math.min(180, Math.round(cell.w * 0.55));
    const TH = Math.round((TW / cell.w) * cell.h);
    const PAD = 6, LABEL_H = 18;
    const contact = document.createElement('canvas');
    contact.width = cols * (TW + PAD) + PAD;
    contact.height = rows * (TH + LABEL_H + PAD) + PAD + 36;
    const cctx = contact.getContext('2d');
    cctx.fillStyle = '#1d2229'; cctx.fillRect(0, 0, contact.width, contact.height);
    cctx.fillStyle = '#f5f2e8'; cctx.font = 'bold 14px sans-serif';
    cctx.fillText(`PLANCHE CONTACT — ${items.length} images · ${cols}×${rows} · ${sheet.width}×${sheet.height} px (${((sheet.width * sheet.height) / 1e6).toFixed(2)} Mpx)`, PAD, 24);
    for (let i = 0; i < cells.length; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const x = PAD + col * (TW + PAD);
      const y = 36 + PAD + row * (TH + LABEL_H + PAD);
      cctx.fillStyle = '#252a33'; cctx.fillRect(x, y, TW / 2, TH);
      cctx.fillStyle = '#c8d6e5'; cctx.fillRect(x + TW / 2, y, TW / 2, TH);
      cctx.drawImage(cells[i], 0, 0, cell.w, cell.h, x, y, TW, TH);
      cctx.fillStyle = items[i].group === 'neutral' || items[i].group === 'blink' ? '#3a6ea5' : items[i].group === 'talk' ? '#8a4f2b' : '#2f5d46';
      cctx.fillRect(x, y + TH, TW, LABEL_H);
      cctx.fillStyle = '#fff'; cctx.font = 'bold 10px sans-serif';
      cctx.fillText(items[i].label, x + 4, y + TH + 13);
    }

    // Zoom clignement optionnel
    let zoomPng = null;
    if (blinkCfg && cells.length >= 3) {
      const zr = blinkCfg.zoomRect ?? [66, 62, 96, 72];
      const zoomC = document.createElement('canvas');
      zoomC.width = 3 * 240; zoomC.height = 180;
      const zctx = zoomC.getContext('2d');
      zctx.imageSmoothingEnabled = false;
      [0, 1, 2].forEach((idx, k) => {
        zctx.fillStyle = '#252a33'; zctx.fillRect(k * 240, 0, 240, 180);
        zctx.drawImage(cells[idx], zr[0], zr[1], zr[2], zr[3], k * 240, 0, 240, 180);
      });
      zoomPng = zoomC.toDataURL('image/png').split(',')[1];
    }

    // Panneaux décor pour aperçu côte à côte (optionnel)
    if (hasBg && previewCfg) {
      const bg = await load(`${origin}/bg`);
      const [PW, PH] = previewCfg.panel ?? [360, 264];
      const [ax, ay] = previewCfg.at;
      const sc = previewCfg.scale ?? 0.5;
      const cropX = ax - PW / 2;
      const cropY = ay - Math.round(PH * (previewCfg.anchorFrac ?? 0.74));
      window.__npcPanels = cells.map((c) => {
        const pc = document.createElement('canvas');
        pc.width = PW; pc.height = PH;
        const pctx = pc.getContext('2d');
        pctx.imageSmoothingEnabled = true;
        pctx.imageSmoothingQuality = 'high';
        pctx.drawImage(bg, cropX, cropY, PW, PH, 0, 0, PW, PH);
        pctx.drawImage(c, (ax - cropX) - cell.anchorX * sc, (ay - cropY) - cell.anchorY * sc, cell.w * sc, cell.h * sc);
        return pc;
      });
    }

    return {
      totalHolesCleared,
      trimFrames,
      sheetW: sheet.width,
      sheetH: sheet.height,
      sheetPng: sheet.toDataURL('image/png').split(',')[1],
      contactPng: contact.toDataURL('image/png').split(',')[1],
      zoomPng,
    };
  }, {
    origin,
    hasRef: Boolean(refPath),
    hasBg: Boolean(bgPath),
    items: itemsWithUrl,
    cell: cfg.cell,
    cols,
    rows,
    cutCfg,
    hslCfg,
    blinkCfg: cfg.blink?.enabled === false ? null : (cfg.blink ?? null),
    previewCfg: args.skipPreview ? null : (cfg.preview ?? null),
    trimCfg,
  });

  // Recadrage serré : la planche devient compacte, le bloc `sheet` décrit chaque image
  // ([x, y, w, h, ox, oy] : rectangle sur la planche + position dans son cadre d'origine w × h).
  let outW = sheetW, outH = sheetH;
  if (res.trimFrames) {
    outW = res.sheetW;
    outH = res.sheetH;
    delete sheetBlock.cols;
    delete sheetBlock.rows;
    sheetBlock.frames = res.trimFrames;
    const gridMpx = sheetMpx;
    const trimMpx = Number(((outW * outH) / 1e6).toFixed(2));
    console.log(`Recadrage serré : ${outW}×${outH} px (${trimMpx} Mpx) au lieu de ${sheetW}×${sheetH} px (${gridMpx} Mpx) → gain ${(gridMpx - trimMpx).toFixed(2)} Mpx (${Math.round((1 - trimMpx / gridMpx) * 100)} %)`);
  }

  // Écriture des sorties principales
  const sheetWebp = resolve(cfg.outputs.sheetWebp);
  mkdirSync(dirname(sheetWebp), { recursive: true });
  const tmpSheetPng = resolve(pwTmp, 'npc_sheet_tmp.png');
  writeFileSync(tmpSheetPng, Buffer.from(res.sheetPng, 'base64'));
  execFileSync(FFMPEG, [
    '-y', '-i', tmpSheetPng,
    '-c:v', 'libwebp', '-quality', String(cfg.outputs.webpQuality ?? 92), '-compression_level', '6',
    sheetWebp,
  ], { stdio: 'pipe' });

  if (cfg.outputs.contactPng) {
    const p = resolve(cfg.outputs.contactPng);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, Buffer.from(res.contactPng, 'base64'));
  }
  if (cfg.outputs.zoomBlinkPng && res.zoomPng) {
    const p = resolve(cfg.outputs.zoomBlinkPng);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, Buffer.from(res.zoomPng, 'base64'));
  }
  if (cfg.outputs.sheetJson) {
    const p = resolve(cfg.outputs.sheetJson);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, JSON.stringify({ size: [outW, outH], sheet: sheetBlock }, null, 2));
  }

  // Aperçus côte à côte optionnels (vidéo source ×1 à gauche vs PNJ en décor ×1 à droite)
  if (!args.skipPreview && cfg.preview?.clips?.length && bgPath) {
    const fps = cfg.preview.fps ?? 25;
    const dt = 1 / fps;
    const sampleSeq = (steps, t) => {
      let acc = 0;
      for (const s of steps) {
        if (t < acc + s.dt) return s.f;
        acc += s.dt;
      }
      return 0;
    };
    const [PW, PH] = cfg.preview.panel ?? [360, 264];

    for (const clip of cfg.preview.clips) {
      const framesDir = resolve(pwTmp, `sbs_${clip.name}`);
      rmSync(framesDir, { recursive: true, force: true });
      mkdirSync(framesDir, { recursive: true });
      const plan = [];
      let clock = 0;
      for (const seg of clip.segments) {
        const stepsN = Math.round(seg.duration / dt);
        for (let k = 0; k < stepsN; k++) {
          const localT = k * dt;
          const leftF = seg.srcFixed ?? Math.min(seg.srcEnd ?? seg.srcStart, seg.srcStart + Math.floor(localT * (cfg.sources.fps ?? 24)));
          let rightCell = 0;
          if (seg.type === 'gesture') {
            const seq = sheetBlock.gestures[seg.gestureIndex];
            const lead = seg.leadSec ?? 0;
            const total = seq.reduce((a, b) => a + b.dt, 0);
            const st = localT - lead + (seg.startSec ?? 0);
            rightCell = localT < lead ? 0 : sampleSeq(seq, seg.loop ? st % total : st); // loop : boucle de marche
          } else if (seg.type === 'talk') {
            const total = sheetBlock.talk.reduce((a, b) => a + b.dt, 0);
            rightCell = sampleSeq(sheetBlock.talk, localT % total);
          } else if (seg.type === 'blink' && sheetBlock.blink?.length) {
            rightCell = sampleSeq(sheetBlock.blink, localT);
          }
          plan.push({
            t: Number((clock + localT).toFixed(2)),
            phase: seg.label ?? clip.name,
            video: seg.video,
            leftF,
            rightCell,
            cropY: seg.srcCropY ?? 42,
            cropH: seg.srcCropH ?? 530,
          });
        }
        clock += seg.duration;
      }

      const BATCH = 45;
      for (let start = 0; start < plan.length; start += BATCH) {
        const slice = plan.slice(start, start + BATCH);
        const pngs = await page.evaluate(async ({ origin, slice, PW, PH, title }) => {
          const pad4 = (n) => String(n).padStart(4, '0');
          const load = (src) => new Promise((r, j) => { const im = new Image(); im.onload = () => r(im); im.onerror = j; im.src = src; });
          if (!window.__sbsCache) window.__sbsCache = new Map();
          const getSrc = async (v, f) => {
            const k = `${v}_${f}`;
            if (!window.__sbsCache.has(k)) window.__sbsCache.set(k, await load(`${origin}/v/${v}/f_${pad4(f)}.png`));
            return window.__sbsCache.get(k);
          };
          const HDR = 34, FTR = 28, GAP = 8;
          const W = PW * 2 + GAP, H = HDR + PH + FTR;
          const c = document.createElement('canvas'); c.width = W; c.height = H;
          const ctx = c.getContext('2d');
          const out = [];
          for (const st of slice) {
            ctx.fillStyle = '#181c22'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#252c36'; ctx.fillRect(0, 0, PW, HDR); ctx.fillRect(PW + GAP, 0, PW, HDR);
            ctx.fillStyle = '#f5f2e8'; ctx.font = 'bold 13px sans-serif';
            ctx.fillText(`VIDÉO SOURCE (×1) — f${st.leftF}`, 10, 22);
            ctx.fillStyle = '#9be7b0';
            ctx.fillText(`PNJ EN DÉCOR (×1) — #${st.rightCell}`, PW + GAP + 10, 22);

            const srcIm = await getSrc(st.video, st.leftF);
            ctx.fillStyle = '#f7f7f5'; ctx.fillRect(0, HDR, PW, PH);
            const sc = PH / st.cropH;
            const dw = srcIm.width * sc;
            ctx.drawImage(srcIm, 0, st.cropY, srcIm.width, st.cropH, (PW - dw) / 2, HDR, dw, PH);
            ctx.drawImage(window.__npcPanels[st.rightCell], PW + GAP, HDR);

            ctx.fillStyle = '#1d242d'; ctx.fillRect(0, HDR + PH, W, FTR);
            ctx.fillStyle = '#ffd670'; ctx.font = 'bold 13px sans-serif';
            ctx.fillText(`${title} · ${st.phase}`, 10, HDR + PH + 19);
            ctx.fillStyle = '#c8d6e5'; ctx.textAlign = 'right';
            ctx.fillText(`t = ${st.t.toFixed(2)} s`, W - 10, HDR + PH + 19);
            ctx.textAlign = 'left';
            out.push(c.toDataURL('image/png').split(',')[1]);
          }
          return out;
        }, { origin, slice, PW, PH, title: clip.name.toUpperCase() });
        pngs.forEach((b64, i) => writeFileSync(resolve(framesDir, `f_${pad4(start + i)}.png`), Buffer.from(b64, 'base64')));
      }

      const outBase = resolve(cfg.preview.outDir, clip.name);
      mkdirSync(dirname(outBase), { recursive: true });
      execFileSync(FFMPEG, [
        '-y', '-framerate', String(fps), '-i', resolve(framesDir, 'f_%04d.png'),
        '-vf', 'split[s0][s1];[s0]palettegen=max_colors=256:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3',
        '-loop', '0', `${outBase}.gif`,
      ], { stdio: 'pipe' });
      execFileSync(FFMPEG, [
        '-y', '-framerate', String(fps), '-i', resolve(framesDir, 'f_%04d.png'),
        '-vcodec', 'libwebp', '-lossless', '0', '-q:v', '82', '-loop', '0',
        `${outBase}.webp`,
      ], { stdio: 'pipe' });
      rmSync(framesDir, { recursive: true, force: true });
      console.log(`Aperçu côte à côte généré : ${outBase}.gif / .webp`);
    }
  }

  console.log(`Terminé : ${sheetWebp} (${res.totalHolesCleared} trous blancs vidés)`);

  // Contrôle OBLIGATOIRE « même personnage d'une vue à l'autre » (séance 112, règle de l'auteur) : dès que la planche
  // mélange plusieurs vidéos (profil, face, dos, arrêt…), chaque vidéo devient une vue, comparée à toutes les autres par
  // tools/check_spritesheet.mjs (contrôle n° 5) : couleurs, hauteur, niveau des semelles (pas le bout de la canne),
  // largeur de la tête, limites des vêtements. Un écart fait échouer la fabrication (code de sortie 1) : on ne livre pas.
  // Réglages propres au personnage : cfg.check.viewArgs (ex. ["--view-bands", "0.3-0.5,0.6-0.8"]).
  const byVideo = new Map();
  items.forEach((it, i) => { if (!byVideo.has(it.video)) byVideo.set(it.video, []); byVideo.get(it.video).push(i); });
  if (byVideo.size >= 2) {
    const views = [...byVideo].map(([v, idx]) => `${v}:${idx.join('+')}`).join(',');
    const sheetArgs = cfg.outputs.sheetJson ? ['--frames', resolve(cfg.outputs.sheetJson)] : ['--cols', String(cols), '--rows', String(rows), '--count', String(items.length)];
    try {
      execFileSync(process.execPath, [resolve('tools/check_spritesheet.mjs'), '--sheet', sheetWebp, ...sheetArgs, '--views-only', '--outline', String(cutCfg.outerOutline), '--views', views, ...(cfg.check?.viewArgs ?? [])], { stdio: 'inherit' });
      console.log('Contrôle des vues : réussi.');
    } catch {
      console.error('ÉCHEC du contrôle des vues : le personnage n’est pas le même d’une vidéo à l’autre (voir ci-dessus). Ne pas intégrer cette planche : corriger la vidéo ou les réglages (match, footMinRel…).');
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
  srv.close();
}
