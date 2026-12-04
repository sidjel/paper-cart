#!/usr/bin/env node
// Outil unique de vérification de planche de sprites (Paper Cart — docs/DIRECTION_ARTISTIQUE.md).
// Contrôle automatiquement avant intégration :
//  1. Aucun blanc pur interne au-delà du liseré papier (zones protégées propres au personnage ;
//     poses « yeux fermés » testées SANS protection des yeux : 0 pixel blanc toléré dans les yeux).
//     Un blanc relié au liseré extérieur (fente étroite remplie par le liseré, ex. entre les jambes) est
//     rangé à part dans `outlineSlits` (informatif, ne fait pas échouer le contrôle).
//  2. Aucun bord coupé (haut, gauche, droite) dans les cases.
//  3. Aucun doublon exact ni saut excessif dans chaque séquence (bouclage inclus pour les boucles) ;
//     les quasi-copies ne sont signalées que dans les pauses (jamais pour retirer une image en mouvement).
//  4. (séance 109, règle 1B de l'auteur) Aucun point presque noir sur le corps : dans la bande du buste
//     (--body-band, part de la hauteur de la case, défaut 0.24,0.62), au plus --max-dark-px pixels opaques de
//     luminosité < --dark-lum par image (défauts 20 et 30) ; sinon, plancher des noirs de l'outil (cutout.darkFloor).
//     --body-band off : contrôle désactivé (personnage réellement vêtu de noir, à justifier).
//  5. (séance 111) Même personnage d'une vue à l'autre (profil, face, dos tirés de vidéos différentes) :
//     --views profil:1-15,face:16-31,dos:32-51 (images de chaque vue). Pour chaque vue : hauteur du dessin
//     du sommet aux semelles (écart max --max-view-height, défaut 0.03 = 3 %), niveau des semelles (pas le bout de la
//     canne ; écart max --max-view-sole, défaut 0.01 de la hauteur : sinon une vue flotte au-dessus du sol) et couleur dominante de chaque bande du corps
//     (--view-bands, part de la hauteur du dessin, défaut 0.32-0.55,0.64-0.82 : haut et bas des vêtements),
//     écart de couleur max --max-view-de (défaut 6, ΔE ; ~2 = à peine visible, > 6 = nettement différent).
//     (séance 112, obligatoire) largeur de la tête (12 % du haut) rapportée à la hauteur : rapport entre deux vues
//     ≥ --min-view-head (défaut 0.85) ; proportions : limite entre deux vêtements (ex. bas de la veste) et bas du dernier
//     (ex. bas de la jupe), écart max --max-view-part (défaut 0.035 de la hauteur). Informatif : pointe de la canne sous
//     les semelles. Haut du dessin (cheveux, 10 % du haut, gris compris) : couleur moyenne (ΔE max --max-view-top-de 6)
//     et luminosité des parties claires (écart max --max-view-top-light 8). Clignotement : dans chaque vue, l'encoche
//     du haut de la silhouette qui va et vient d'une image à l'autre (max − min des pixels comblés par une fermeture de
//     16 px, --max-top-notch 30). Liste d'images : « a-b », « n » ou plusieurs morceaux joints par « + » (ex. side:1-19+56).
//     Zones pâles au cou (blanc du liseré ou crème du fond collés au liseré, bande --slit-band 0.22-0.35 de la case) :
//     plus de --max-slit-px 60 px = échec.
//     --views-only : seul ce contrôle fait échouer (lancé automatiquement par build_npc_spritesheet.mjs).
//
// Exemple :
//   node tools/check_spritesheet.mjs \
//     --sheet public/art/accueil/hotesse-sheet.webp \
//     --cols 9 --rows 8 --outline 5 \
//     --eye-box 44,54,188,146 --no-eye-protect 2 \
//     --loop parole:63,64,65,66,67,68,69,70,71,70,69,68,67,66,65,64
//
// Planche recadrée serrée (build_npc_spritesheet.mjs avec cell.trim) : remplacer --cols/--rows par
// --frames <fichier.json> (bloc `sheet` avec w, h et frames [[x, y, w, h, ox, oy], ...]) ; chaque image
// est replacée dans son cadre d'origine avant les contrôles, et le bord de chaque rectangle recadré
// doit être entièrement transparent (sinon le recadrage a coupé le dessin : `trimCut`).

import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

function parseArgs(argv) {
  const args = {
    sheet: '',
    cols: 1,
    rows: 1,
    count: 0,
    outline: 5,
    minHolePx: 35,
    eyeBox: null,
    noEyeProtect: new Set(),
    seqs: [],
    maxJumpRatio: 2.5,
    frames: null,
    frameW: 0,
    frameH: 0,
    bodyBand: [0.24, 0.62],
    darkLum: 30,
    maxDarkPx: 20,
    views: null,
    viewBands: [[0.32, 0.55], [0.64, 0.82]],
    maxViewDe: 6,
    maxViewHeight: 0.03,
    maxViewSole: 0.01,
    maxViewPart: 0.035,
    maxViewTopDe: 6,
    maxViewTopLight: 8,
    maxTopNotch: 30,
    maxSlitPx: 60,
    slitBand: [0.22, 0.35],
    minViewHead: 0.85,
    viewsOnly: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--sheet') args.sheet = next();
    else if (a === '--cols') args.cols = Number(next());
    else if (a === '--rows') args.rows = Number(next());
    else if (a === '--count') args.count = Number(next());
    else if (a === '--frames') {
      const j = JSON.parse(readFileSync(resolve(next()), 'utf8'));
      const sh = j.sheet ?? j;
      args.frames = sh.frames;
      args.frameW = sh.w;
      args.frameH = sh.h;
    }
    else if (a === '--outline') args.outline = Number(next());
    else if (a === '--min-hole-px') args.minHolePx = Number(next());
    else if (a === '--max-jump') args.maxJumpRatio = Number(next());
    else if (a === '--body-band') {
      const v = next();
      args.bodyBand = v === 'off' ? null : v.split(',').map(Number);
    } else if (a === '--dark-lum') args.darkLum = Number(next());
    else if (a === '--max-dark-px') args.maxDarkPx = Number(next());
    else if (a === '--views') {
      args.views = next().split(',').map((v) => {
        const [name, list] = v.split(':');
        const frames = list.split('+').flatMap((part) => {
          const [a0, a1 = a0] = part.split('-').map(Number);
          return Array.from({ length: a1 - a0 + 1 }, (_, k) => a0 + k);
        });
        return { name, frames };
      });
    } else if (a === '--view-bands') args.viewBands = next().split(',').map((b) => b.split('-').map(Number));
    else if (a === '--max-view-de') args.maxViewDe = Number(next());
    else if (a === '--max-view-height') args.maxViewHeight = Number(next());
    else if (a === '--max-view-sole') args.maxViewSole = Number(next());
    else if (a === '--max-view-part') args.maxViewPart = Number(next());
    else if (a === '--min-view-head') args.minViewHead = Number(next());
    else if (a === '--views-only') args.viewsOnly = true;
    else if (a === '--max-view-top-de') args.maxViewTopDe = Number(next());
    else if (a === '--max-view-top-light') args.maxViewTopLight = Number(next());
    else if (a === '--max-top-notch') args.maxTopNotch = Number(next());
    else if (a === '--max-slit-px') args.maxSlitPx = Number(next());
    else if (a === '--slit-band') args.slitBand = next().split('-').map(Number);
    else if (a === '--eye-box') args.eyeBox = next().split(',').map(Number);
    else if (a === '--no-eye-protect') {
      for (const n of next().split(',').filter(Boolean)) args.noEyeProtect.add(Number(n));
    } else if (a === '--seq' || a === '--loop') {
      const [name, list] = next().split(':');
      args.seqs.push({ name, frames: list.split(',').map(Number), loop: a === '--loop' });
    }
  }
  if (!args.sheet) {
    console.error('Usage : node tools/check_spritesheet.mjs --sheet <chemin> --cols <N> --rows <M> [--outline 5] [--eye-box x1,y1,x2,y2] [--no-eye-protect 2] [--seq nom:0,1,...] [--loop nom:...]');
    process.exit(2);
  }
  if (args.frames) args.count = args.frames.length;
  if (!args.count) args.count = args.cols * args.rows;
  return args;
}

const args = parseArgs(process.argv);
const sheetPath = resolve(args.sheet);
const ext = extname(sheetPath).toLowerCase();
const mime = ext === '.webp' ? 'image/webp' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';

const pwTmp = resolve('node_modules/.cache/pw-tmp');
mkdirSync(pwTmp, { recursive: true });
process.env.TEMP = pwTmp;
process.env.TMP = pwTmp;

const require = createRequire(resolve('package.json'));
const { chromium } = require('@playwright/test');

const srv = createServer((req, res) => {
  if (req.url === '/sheet') {
    res.writeHead(200, { 'Content-Type': mime });
    res.end(readFileSync(sheetPath));
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body></body></html>');
  }
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${srv.address().port}`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(origin);
  const report = await page.evaluate(async ({ origin, cols, rows, count, outline, minHolePx, eyeBox, noEyeProtect, seqs, frames, frameW, frameH, bodyBand, darkLum, maxDarkPx, views, viewBands, slitBand }) => {
    const im = await new Promise((r, j) => {
      const el = new Image();
      el.onload = () => r(el);
      el.onerror = j;
      el.src = `${origin}/sheet`;
    });
    const cellW = frames ? frameW : Math.floor(im.width / cols);
    const cellH = frames ? frameH : Math.floor(im.height / rows);
    const borderDist = Math.ceil(outline) + 2;
    const noProt = new Set(noEyeProtect);

    const c = document.createElement('canvas');
    c.width = cellW;
    c.height = cellH;
    const ctx = c.getContext('2d', { willReadFrequently: true });

    const pixels = [];
    const whiteHoles = [];
    const neckPale = [];
    const outlineSlits = []; // fentes étroites remplies par le liseré papier (blanc relié au liseré extérieur) : informatif
    const closedEyeWhites = [];
    const clippedEdges = [];
    const trimCut = [];
    const darkBody = []; // points presque noirs sur le corps (contrôle 4)

    // Planche recadrée : le bord de chaque rectangle doit être entièrement transparent.
    if (frames) {
      const ac = document.createElement('canvas');
      ac.width = im.width;
      ac.height = im.height;
      const actx = ac.getContext('2d', { willReadFrequently: true });
      actx.drawImage(im, 0, 0);
      const ad = actx.getImageData(0, 0, im.width, im.height).data;
      const op = (x, y) => ad[(y * im.width + x) * 4 + 3] > 8;
      frames.forEach(([x, y, w, h, ox, oy], idx) => {
        let n = 0;
        for (let i = 0; i < w; i++) {
          if (oy > 0 && op(x + i, y)) n++;
          if (oy + h < cellH && op(x + i, y + h - 1)) n++;
        }
        for (let j = 0; j < h; j++) {
          if (ox > 0 && op(x, y + j)) n++;
          if (ox + w < cellW && op(x + w - 1, y + j)) n++;
        }
        if (n > 0) trimCut.push({ cell: idx, opaqueBorderPx: n });
      });
    }

    for (let idx = 0; idx < count; idx++) {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      ctx.clearRect(0, 0, cellW, cellH);
      if (frames) {
        const [fx, fy, fw, fh, ox, oy] = frames[idx];
        ctx.drawImage(im, fx, fy, fw, fh, ox, oy, fw, fh);
      } else {
        ctx.drawImage(im, col * cellW, row * cellH, cellW, cellH, 0, 0, cellW, cellH);
      }
      const id = new Uint8ClampedArray(ctx.getImageData(0, 0, cellW, cellH).data);
      pixels.push(id);

      // 4. Points presque noirs sur le corps (bande du buste)
      if (bodyBand) {
        let n = 0;
        for (let y = Math.round(bodyBand[0] * cellH); y < Math.round(bodyBand[1] * cellH); y++) {
          for (let x = 0; x < cellW; x++) {
            const i = (y * cellW + x) * 4;
            if (id[i + 3] >= 240 && 0.299 * id[i] + 0.587 * id[i + 1] + 0.114 * id[i + 2] < darkLum) n++;
          }
        }
        if (n > maxDarkPx) darkBody.push({ cell: idx, darkPx: n });
      }

      // 1. Contrôle bords coupés (haut, gauche, droite)
      let topClip = 0, leftClip = 0, rightClip = 0;
      for (let x = 0; x < cellW; x++) if (id[x * 4 + 3] > 200) topClip++;
      for (let y = 0; y < cellH - 20; y++) {
        if (id[(y * cellW) * 4 + 3] > 200) leftClip++;
        if (id[(y * cellW + cellW - 1) * 4 + 3] > 200) rightClip++;
      }
      if (topClip || leftClip || rightClip) clippedEdges.push({ cell: idx, topClip, leftClip, rightClip });

      // 2. Distance aux pixels transparents (pour ignorer le liseré papier blanc)
      const dist = new Uint8Array(cellW * cellH).fill(255);
      const q = new Int32Array(cellW * cellH);
      let qh = 0, qt = 0;
      for (let i = 0; i < cellW * cellH; i++) {
        if (id[i * 4 + 3] < 128) { dist[i] = 0; q[qt++] = i; }
      }
      while (qh < qt) {
        const u = q[qh++];
        const nd = dist[u] + 1;
        if (nd > borderDist + 1) continue;
        const x = u % cellW, y = (u - x) / cellW;
        for (const v of [x > 0 ? u - 1 : -1, x + 1 < cellW ? u + 1 : -1, y > 0 ? u - cellW : -1, y + 1 < cellH ? u + cellW : -1]) {
          if (v >= 0 && dist[v] > nd) { dist[v] = nd; q[qt++] = v; }
        }
      }

      const isPureWhite = (k) => {
        const r = id[k], g = id[k + 1], b = id[k + 2];
        return Math.min(r, g, b) >= 238 && (Math.max(r, g, b) - Math.min(r, g, b)) <= 12;
      };

      // Pose « yeux fermés » : contrôle strict sans protection dans la zone yeux (0 pixel blanc toléré)
      if (noProt.has(idx) && eyeBox) {
        let eyeWhitePx = 0;
        for (let y = Math.max(0, eyeBox[1]); y <= Math.min(cellH - 1, eyeBox[3]); y++) {
          for (let x = Math.max(0, eyeBox[0]); x <= Math.min(cellW - 1, eyeBox[2]); x++) {
            const i = y * cellW + x;
            if (dist[i] >= borderDist && isPureWhite(i * 4)) eyeWhitePx++;
          }
        }
        if (eyeWhitePx > 0) closedEyeWhites.push({ cell: idx, eyeWhitePx });
      }

      // Composantes connexes de blancs purs internes >= minHolePx
      const vis = new Uint8Array(cellW * cellH);
      for (let y = 0; y < cellH; y++) {
        for (let x = 0; x < cellW; x++) {
          const i = y * cellW + x;
          if (vis[i] || dist[i] < borderDist || !isPureWhite(i * 4)) continue;
          let ch = 0, ct = 0, cnt = 0, sx = 0, sy = 0, slit = false;
          q[ct++] = i; vis[i] = 1;
          while (ch < ct) {
            const u = q[ch++]; cnt++;
            const ux = u % cellW, uy = (u - ux) / cellW;
            sx += ux; sy += uy;
            for (const v of [ux > 0 ? u - 1 : -1, ux + 1 < cellW ? u + 1 : -1, uy > 0 ? u - cellW : -1, uy + 1 < cellH ? u + cellW : -1]) {
              if (v < 0 || vis[v]) continue;
              if (dist[v] < borderDist) {
                if (dist[v] > 0 && Math.min(id[v * 4], id[v * 4 + 1], id[v * 4 + 2]) >= 220) slit = true; // le blanc continue dans le liseré extérieur (crème 251,248,238 compris)
                continue;
              }
              if (isPureWhite(v * 4)) { vis[v] = 1; q[ct++] = v; }
            }
          }
          const cx = Math.round(sx / cnt), cy = Math.round(sy / cnt);
          const inEyes = !noProt.has(idx) && eyeBox && cx >= eyeBox[0] && cx <= eyeBox[2] && cy >= eyeBox[1] && cy <= eyeBox[3];
          if (cnt >= minHolePx && !inEyes) (slit ? outlineSlits : whiteHoles).push({ cell: idx, px: cnt, cx, cy });
        }
      }
      // Zones pâles du cou (séance 112) : dans la bande slitBand (part de la hauteur de la case), les taches claires et peu
      // colorées (blanc du liseré, mais aussi crème du fond de la vidéo laissé par un comblement) au-delà du liseré et qui
      // le touchent : le creux entre cheveux et épaules rempli de blanc ou de crème.
      const isPale = (k) => Math.min(id[k], id[k + 1], id[k + 2]) >= 215 && Math.max(id[k], id[k + 1], id[k + 2]) - Math.min(id[k], id[k + 1], id[k + 2]) <= 40;
      const pv = new Uint8Array(cellW * cellH);
      const yA = Math.round(slitBand[0] * cellH), yB = Math.round(slitBand[1] * cellH);
      for (let y = yA; y <= yB; y++) {
        for (let x = 0; x < cellW; x++) {
          const i = y * cellW + x;
          if (pv[i] || dist[i] < borderDist || id[i * 4 + 3] < 240 || !isPale(i * 4)) continue;
          let ch = 0, ct = 0, cnt = 0, sx = 0, sy = 0, touch = false;
          q[ct++] = i; pv[i] = 1;
          while (ch < ct) {
            const u = q[ch++]; cnt++;
            const ux = u % cellW, uy = (u - ux) / cellW;
            sx += ux; sy += uy;
            for (const v of [ux > 0 ? u - 1 : -1, ux + 1 < cellW ? u + 1 : -1, uy > yA ? u - cellW : -1, uy < yB ? u + cellW : -1]) {
              if (v < 0 || pv[v]) continue;
              if (dist[v] < borderDist) { if (dist[v] > 0 && Math.min(id[v * 4], id[v * 4 + 1], id[v * 4 + 2]) >= 220) touch = true; continue; }
              if (id[v * 4 + 3] >= 240 && isPale(v * 4)) { pv[v] = 1; q[ct++] = v; }
            }
          }
          if (touch && cnt >= 20) neckPale.push({ cell: idx, px: cnt, cx: Math.round(sx / cnt), cy: Math.round(sy / cnt) });
        }
      }
    }

    const mad = (a, b) => {
      let s = 0;
      for (let i = 0; i < a.length; i += 4) {
        s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]);
      }
      return Number((s / a.length).toFixed(2));
    };

    const seqReports = seqs.map((s) => {
      const mads = [];
      for (let i = 0; i < s.frames.length - 1; i++) mads.push(mad(pixels[s.frames[i]], pixels[s.frames[i + 1]]));
      if (s.loop && s.frames.length > 1) mads.push(mad(pixels[s.frames[s.frames.length - 1]], pixels[s.frames[0]]));
      const sorted = [...mads].sort((a, b) => a - b);
      const med = sorted[Math.floor(sorted.length / 2)] || 1;
      const exactDups = mads.filter((m) => m < 0.05).length;
      return {
        name: s.name,
        loop: s.loop,
        steps: mads.length,
        min: mads.length ? Math.min(...mads) : 0,
        median: med,
        max: mads.length ? Math.max(...mads) : 0,
        ratioMaxMed: Number(((mads.length ? Math.max(...mads) : 0) / med).toFixed(2)),
        exactDups,
      };
    });

    // 5. Même personnage d'une vue à l'autre : hauteur, couleur dominante par bande, largeur de la tête.
    const lab = ([r, g, b]) => {
      const lin = (v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
      const R = lin(r), G = lin(g), B = lin(b);
      const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
      const X = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), Y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), Z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
      return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
    };
    const viewReports = (views ?? []).map((v) => {
      const per = v.frames.map((idx) => {
        const id = pixels[idx];
        let top = cellH, bot = -1;
        for (let y = 0; y < cellH; y++) for (let x = 0; x < cellW; x++) if (id[(y * cellW + x) * 4 + 3] > 200) { if (y < top) top = y; bot = y; }
        const H = bot - top + 1;
        // semelles : ligne la plus basse assez large pour être des chaussures (4 % de la hauteur, liseré blanc exclu), pas le
        // bout de la canne (plus étroit), qui descend plus bas de profil (séance 111)
        let sole = bot;
        for (let y = bot; y > top; y--) {
          let n = 0;
          for (let x = 0; x < cellW; x++) {
            const k = (y * cellW + x) * 4;
            if (id[k + 3] > 200 && Math.min(id[k], id[k + 1], id[k + 2]) < 225) n++; // liseré blanc exclu
          }
          if (n >= 0.04 * H) { sole = y; break; }
        }
        let hl = cellW, hr = -1;
        for (let y = top; y < top + 0.12 * H; y++) for (let x = 0; x < cellW; x++) if (id[(y * cellW + x) * 4 + 3] > 200) { if (x < hl) hl = x; if (x > hr) hr = x; }
        // couleur dominante : teinte la plus fréquente de la bande (histogramme de 24 teintes, pixels colorés seulement,
        // liseré blanc exclu), puis moyenne de tous les pixels de cette famille de teinte (±22,5°), parties claires et
        // ombrées comprises (une vue de profil a plus d'ombre : la comparer à sa seule partie la plus fréquente tromperait).
        const bands = viewBands.map(([a, z]) => {
          const px = [];
          const hist = new Array(24).fill(0);
          for (let y = Math.round(top + a * H); y < top + z * H; y++) {
            for (let x = 0; x < cellW; x++) {
              const k = (y * cellW + x) * 4;
              if (id[k + 3] < 240) continue;
              const r = id[k], g = id[k + 1], b = id[k + 2];
              const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
              if (mx === 0 || (mx - mn) / mx < 0.12) continue;
              const h = mx === r ? (((g - b) / (mx - mn)) * 60 + 360) % 360 : mx === g ? ((b - r) / (mx - mn)) * 60 + 120 : ((r - g) / (mx - mn)) * 60 + 240;
              hist[Math.floor(h / 15) % 24]++;
              px.push([h, r, g, b]);
            }
          }
          const peak = (hist.indexOf(Math.max(...hist)) + 0.5) * 15;
          const sum = [0, 0, 0, 0];
          for (const [h, r, g, b] of px) {
            const d = Math.abs(((h - peak + 540) % 360) - 180);
            if (d <= 22.5) { sum[0]++; sum[1] += r; sum[2] += g; sum[3] += b; }
          }
          return sum[0] ? [sum[1] / sum[0], sum[2] / sum[0], sum[3] / sum[0]] : [0, 0, 0];
        });
        // Proportions (séance 112), en part de la hauteur sommet–semelles :
        //  - limite entre deux bandes de vêtements (ex. bas de la veste) : première ligne où la couleur de la bande du
        //    dessous devient plus présente que celle du dessus (pixels à moins de ΔE 16 de chaque couleur, liseré exclu) ;
        //  - bas du dernier vêtement (ex. bas de la jupe) : dernière ligne où sa couleur couvre au moins 30 % du dessin.
        const share = (y) => {
          const refs = bands.map(lab), m = refs.map(() => 0);
          let n = 0;
          for (let x = 0; x < cellW; x++) {
            const k = (y * cellW + x) * 4;
            if (id[k + 3] < 240 || Math.min(id[k], id[k + 1], id[k + 2]) >= 225) continue;
            n++;
            const q = lab([id[k], id[k + 1], id[k + 2]]);
            refs.forEach((r, j) => { if (Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]) < 16) m[j]++; });
          }
          return m.map((v) => (n ? v / n : 0));
        };
        const rel = (y) => (y - top) / (sole - top);
        const parts = [];
        for (let j = 0; j + 1 < bands.length; j++) {
          let y = Math.round(top + ((viewBands[j][0] + viewBands[j][1]) / 2) * H);
          const end = Math.round(top + ((viewBands[j + 1][0] + viewBands[j + 1][1]) / 2) * H);
          while (y < end) { const s = share(y); if (s[j + 1] > s[j]) break; y++; }
          parts.push(rel(y));
        }
        let yb = Math.round(top + ((viewBands.at(-1)[0] + viewBands.at(-1)[1]) / 2) * H);
        while (yb < sole && share(yb + 1).at(-1) >= 0.3) yb++;
        parts.push(rel(yb));
        // Haut du dessin (séance 112 : cheveux plus gris de dos) : 10 % du haut, tous les pixels hors liseré, gris compris
        // (les bandes ci-dessus ne voient que les couleurs franches) : couleur moyenne et luminosité des parties claires
        // (75 % des pixels plus sombres) : sans reflets clairs, des cheveux de même couleur moyenne paraissent plus gris.
        const tp = [0, 0, 0], tl = [];
        for (let y = top; y < top + 0.1 * H; y++) for (let x = 0; x < cellW; x++) {
          const k = (y * cellW + x) * 4;
          if (id[k + 3] < 240 || Math.min(id[k], id[k + 1], id[k + 2]) > 245) continue;
          tp[0] += id[k]; tp[1] += id[k + 1]; tp[2] += id[k + 2]; tl.push((id[k] + id[k + 1] + id[k + 2]) / 3);
        }
        tl.sort((p, q) => p - q);
        const topColor = tp.map((v) => v / Math.max(1, tl.length));
        const topLight = tl.length ? tl[Math.floor(tl.length * 0.75)] : 0;
        // Encoches du haut de la silhouette (séance 112 : cheveux de profil qui clignotent) : pixels qu'une fermeture
        // (carré de 2 × 8 px) ajoute dans les 15 % du haut ; une encoche qui va et vient d'une image à l'autre clignote.
        const R = 8, y0 = Math.max(0, top - R), y1 = Math.min(cellH, Math.round(top + 0.15 * H) + R), hh = y1 - y0;
        const fgm = new Uint8Array(cellW * hh);
        for (let y = 0; y < hh; y++) for (let x = 0; x < cellW; x++) fgm[y * cellW + x] = id[((y + y0) * cellW + x) * 4 + 3] > 128 ? 1 : 0;
        const morph = (src, grow) => {
          const a = new Uint8Array(src.length), o = new Uint8Array(src.length);
          for (let y = 0; y < hh; y++) for (let x = 0; x < cellW; x++) {
            let v = grow ? 0 : 1;
            for (let q = Math.max(0, x - R); q <= Math.min(cellW - 1, x + R); q++) if (src[y * cellW + q] === (grow ? 1 : 0)) { v = grow ? 1 : 0; break; }
            a[y * cellW + x] = v;
          }
          for (let y = 0; y < hh; y++) for (let x = 0; x < cellW; x++) {
            let v = grow ? 0 : 1;
            for (let q = Math.max(0, y - R); q <= Math.min(hh - 1, y + R); q++) if (a[q * cellW + x] === (grow ? 1 : 0)) { v = grow ? 1 : 0; break; }
            o[y * cellW + x] = v;
          }
          return o;
        };
        const closed = morph(morph(fgm, true), false);
        let notch = 0;
        for (let y = top - y0; y < Math.round(top + 0.15 * H) - y0; y++) for (let x = 0; x < cellW; x++) if (closed[y * cellW + x] && !fgm[y * cellW + x]) notch++;
        // pointe de la canne (ou point le plus bas) sous les semelles, en part de la hauteur : informatif
        return { H: sole - top, sole, head: (hr - hl + 1) / H, bands, parts, below: (bot - sole) / (sole - top), topColor, topLight, notch };
      });
      const avg = (fn) => per.reduce((t, p) => t + fn(p), 0) / per.length;
      return {
        name: v.name,
        height: Math.round(avg((p) => p.H)),
        sole: Math.round(avg((p) => p.sole)),
        headWidthRel: Number(avg((p) => p.head).toFixed(3)),
        bands: viewBands.map((_, j) => [0, 1, 2].map((c) => Math.round(avg((p) => p.bands[j][c])))),
        parts: per[0].parts.map((_, j) => Number(avg((p) => p.parts[j]).toFixed(3))), // limites des vêtements, bas du dernier
        belowSole: Number(avg((p) => p.below).toFixed(3)),
        topColor: [0, 1, 2].map((c) => Math.round(avg((p) => p.topColor[c]))),
        topLight: Math.round(avg((p) => p.topLight)),
        // encoche qui va et vient : la plus grande moins la plus petite de la vue (un creux de la coiffure présent sur
        // toutes les images ne clignote pas)
        topNotches: per.map((p) => p.notch),
        topNotchMax: (() => { const s = per.map((p) => p.notch).sort((p, q) => p - q); return s.at(-1) - s[0]; })(),
        topNotchFrame: v.frames[per.findIndex((p) => p.notch === Math.max(...per.map((q) => q.notch)))],
      };
    });
    const viewGaps = [];
    for (let i = 0; i < viewReports.length; i++) {
      for (let j = i + 1; j < viewReports.length; j++) {
        const A = viewReports[i], B = viewReports[j];
        const de = A.bands.map((c, k) => { const p = lab(c), q = lab(B.bands[k]); return Number(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]).toFixed(1)); });
        viewGaps.push({ views: `${A.name}/${B.name}`, deltaE: de, heightGap: Number((Math.abs(A.height - B.height) / Math.max(A.height, B.height)).toFixed(3)), soleGap: Number((Math.abs(A.sole - B.sole) / Math.max(A.height, B.height)).toFixed(3)), headRatio: Number((Math.min(A.headWidthRel, B.headWidthRel) / Math.max(A.headWidthRel, B.headWidthRel)).toFixed(2)), partGap: A.parts.map((p, k) => Number(Math.abs(p - B.parts[k]).toFixed(3))), topDe: (() => { const p = lab(A.topColor), q = lab(B.topColor); return Number(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]).toFixed(1)); })(), topLightGap: Math.abs(A.topLight - B.topLight) });
      }
    }

    return { viewReports, viewGaps, neckPale, width: im.width, height: im.height, megapixels: Number(((im.width * im.height) / 1e6).toFixed(2)), cellW, cellH, count, whiteHoles, outlineSlits, closedEyeWhites, clippedEdges, trimCut, darkBody, seqReports };
  }, {
    origin,
    cols: args.cols,
    rows: args.rows,
    count: args.count,
    outline: args.outline,
    minHolePx: args.minHolePx,
    eyeBox: args.eyeBox,
    noEyeProtect: [...args.noEyeProtect],
    seqs: args.seqs,
    frames: args.frames,
    frameW: args.frameW,
    frameH: args.frameH,
    bodyBand: args.bodyBand,
    darkLum: args.darkLum,
    maxDarkPx: args.maxDarkPx,
    views: args.views,
    viewBands: args.viewBands,
    slitBand: args.slitBand,
  });

  if (!args.viewsOnly) console.log(JSON.stringify(report, null, 2));
  const badSeq = report.seqReports.filter((s) => s.exactDups > 0 || s.ratioMaxMed > args.maxJumpRatio);
  const badViews = report.viewGaps.filter((g) => g.heightGap > args.maxViewHeight || g.soleGap > args.maxViewSole || g.deltaE.some((d) => d > args.maxViewDe) || g.headRatio < args.minViewHead || g.partGap.some((d) => d > args.maxViewPart) || g.topDe > args.maxViewTopDe || g.topLightGap > args.maxViewTopLight);
  const badNotch = report.viewReports.filter((v) => v.topNotchMax > args.maxTopNotch);
  // --max-slit-px N (séance 112, mamie : blanc puis crème au cou) : avec --views, une zone pâle (blanc ou crème) collée au
  // liseré, au-delà de son épaisseur, dans la bande --slit-band (part de la hauteur de la case, défaut 0.22-0.35 : le cou,
  // entre cheveux et épaules), de plus de N px (défaut 60) fait échouer. Ailleurs (entre les jambes, la canne), le liseré
  // dans les fentes reste informatif, comme pour l'agent (choix 1A de la séance 106). 0 = désactivé.
  const bigSlits = args.maxSlitPx > 0 ? report.neckPale.filter((s) => s.px > args.maxSlitPx) : [];
  if (bigSlits.length) console.log(`Zones pâles au cou (blanc ou crème collés au liseré) (> ${args.maxSlitPx} px) : ${bigSlits.map((s) => `image ${s.cell} : ${s.px} px en ${s.cx},${s.cy}`).join(' · ')}`);
  if (report.viewReports.length) {
    console.log('Même personnage d’une vue à l’autre (contrôle n° 5) :');
    for (const v of report.viewReports) console.log(`  ${v.name.padEnd(10)} hauteur ${v.height} px · semelles ${v.sole} · tête ${v.headWidthRel} · vêtements ${v.parts.join(' / ')} · haut (cheveux) ${v.topColor.join(' ')} clair ${v.topLight} · encoche du haut qui va et vient ${v.topNotchMax} px (image ${v.topNotchFrame})${v.topNotchMax > args.maxTopNotch ? ' ÉCHEC (max ' + args.maxTopNotch + ')' : ''} · pointe sous les semelles ${v.belowSole}`);
    for (const g of report.viewGaps) {
      const bad = badViews.includes(g);
      console.log(`  ${bad ? 'ÉCHEC' : 'ok   '} ${g.views.padEnd(18)} couleur ΔE ${g.deltaE.join('/')} (max ${args.maxViewDe}) · hauteur ${g.heightGap} (max ${args.maxViewHeight}) · semelles ${g.soleGap} (max ${args.maxViewSole}) · tête ${g.headRatio} (min ${args.minViewHead}) · proportions ${g.partGap.join('/')} (max ${args.maxViewPart}) · haut ΔE ${g.topDe} (max ${args.maxViewTopDe}), clair ${g.topLightGap} (max ${args.maxViewTopLight})`);
    }
  }
  const failed = args.viewsOnly ? badViews.length > 0 || badNotch.length > 0 || bigSlits.length > 0 : badViews.length > 0 || badNotch.length > 0 || report.whiteHoles.length > 0 || report.closedEyeWhites.length > 0 || report.clippedEdges.length > 0 || report.trimCut.length > 0 || report.darkBody.length > 0 || badSeq.length > 0;
  if (failed) {
    console.error('ÉCHEC contrôle planche :', {
      whiteHoles: report.whiteHoles.length,
      closedEyeWhites: report.closedEyeWhites.length,
      clippedEdges: report.clippedEdges.length,
      trimCut: report.trimCut.length,
      darkBody: report.darkBody.length,
      badSeq,
      badViews,
      badNotch: badNotch.map((v) => `${v.name} : ${v.topNotchMax} px (image ${v.topNotchFrame})`),
    });
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  srv.close();
}
