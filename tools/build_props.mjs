#!/usr/bin/env node
// Outil unique de préparation des objets du décor (Paper Cart, séance 110) : une image de l'auteur peut contenir
// plusieurs vues d'un objet (ex. présentoir de face et de profil) sur un fond en damier gris et blanc « transparent »
// dessiné dans l'image. L'outil, pour chaque morceau (`pieces`) :
//   1. retire le fond : remplissage depuis les bords de la case sur les pixels gris neutres et clairs (le papier
//      crème du dessin est légèrement chaud : rouge > bleu ; le damier est neutre : rouge ≈ vert ≈ bleu) ;
//      ou, pour une image déjà transparente entourée d'un halo coloré (background.kind "alpha"), sur les pixels
//      moins opaques que background.minAlpha ;
//   2. ne garde que le plus grand morceau d'un seul tenant (les traînées blanches du damier disparaissent) ;
//   3. adoucit le bord (1 px rogné, liseré semi-transparent) ;
//   4. couche l'objet à plat si demandé (`rotate` : angle en degrés, sens des aiguilles d'une montre ; "auto" : l'angle
//      qui rend le dessin le moins haut possible, entre -60° et 60°, ex. une baguette dessinée en biais posée à plat) ;
//   5. recadre au plus juste, met à la hauteur voulue, retourne en miroir si demandé, écrit le WebP.
//
// Usage (à la racine du dépôt) :
//   node tools/build_props.mjs --config _assets_stock/presentoir-maxi/props_config.json
// Le fichier de réglages (hors dépôt, à côté des dessins) :
//   { "source": "chemin/image.png", "webpQuality": 90,
//     "background": { "maxChroma": 3, "minLum": 165 },
//     "pieces": [ { "name": "face", "box": [x0, y0, x1, y1], "out": "public/art/…/objet-face.webp",
//                   "height": 0, "flip": false, "rotate": 0 } ] }
//   height 0 : taille d'origine. L'outil affiche pour chaque morceau sa taille finale et le point bas du milieu
//   (à reporter dans `anchor` du lieu).

import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const argv = process.argv.slice(2);
const cfgPath = argv[argv.indexOf('--config') + 1];
if (!argv.includes('--config') || !cfgPath) {
  console.error('Usage : node tools/build_props.mjs --config <réglages.json>');
  process.exit(1);
}
const cfg = JSON.parse(readFileSync(resolve(cfgPath), 'utf8'));
const src = resolve(cfg.source);

const srv = createServer((req, res) => {
  if (req.url === '/src') {
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(readFileSync(src));
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body></body></html>');
  }
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));

const pwTmp = resolve('node_modules/.cache/pw-tmp');
mkdirSync(pwTmp, { recursive: true });
process.env.TEMP = pwTmp;
process.env.TMP = pwTmp;
const { chromium } = createRequire(resolve('package.json'))('@playwright/test');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${srv.address().port}/`);

const results = await page.evaluate(async ({ pieces, bg }) => {
  const im = new Image();
  im.src = '/src';
  await im.decode();
  const out = [];
  for (const pc of pieces) {
    const [x0, y0, x1, y1] = pc.box;
    const W = x1 - x0;
    const H = y1 - y0;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, x0, y0, W, H, 0, 0, W, H);
    const img = g.getImageData(0, 0, W, H);
    const d = img.data;
    const N = W * H;
    const srcA = Uint8Array.from({ length: N }, (_, p) => d[p * 4 + 3]);
    // 1. Fond : gris neutre et clair, relié aux bords de la case.
    const isBg = (p) => {
      const i = p * 4;
      if (bg.kind === 'alpha') return d[i + 3] < bg.minAlpha;
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      return mx - mn <= bg.maxChroma && mn >= bg.minLum;
    };
    const bgMask = new Uint8Array(N);
    const stack = [];
    const push = (p) => {
      if (!bgMask[p] && isBg(p)) {
        bgMask[p] = 1;
        stack.push(p);
      }
    };
    for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    while (stack.length) {
      const p = stack.pop();
      const x = p % W;
      if (x > 0) push(p - 1);
      if (x < W - 1) push(p + 1);
      if (p >= W) push(p - W);
      if (p < N - W) push(p + W);
    }
    // 2. Plus grand morceau d'un seul tenant (hors fond).
    const comp = new Int32Array(N).fill(-1);
    let best = -1, bestSize = 0, id = 0;
    for (let s = 0; s < N; s++) {
      if (bgMask[s] || comp[s] >= 0) continue;
      let size = 0;
      comp[s] = id;
      stack.push(s);
      while (stack.length) {
        const p = stack.pop();
        size++;
        const x = p % W;
        const nb = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W];
        for (const q of nb) {
          if (q >= 0 && q < N && !bgMask[q] && comp[q] < 0) {
            comp[q] = id;
            stack.push(q);
          }
        }
      }
      if (size > bestSize) { bestSize = size; best = id; }
      id++;
    }
    const keep = new Uint8Array(N);
    for (let p = 0; p < N; p++) keep[p] = comp[p] === best ? 1 : 0;
    // Trous intérieurs (fond non relié aux bords) : gardés opaques, sauf avec background.keepInnerAlpha
    // (image déjà transparente : vitres, fonds de casiers) où ils gardent leur transparence d'origine.
    // 3. Bord : 1 px rogné (pixels mêlés au damier), le nouveau bord à moitié transparent.
    const edge = (p, m) => {
      const x = p % W;
      return (x > 0 && !m[p - 1]) || (x < W - 1 && !m[p + 1]) || (p >= W && !m[p - W]) || (p < N - W && !m[p + W])
        || x === 0 || x === W - 1 || p < W || p >= N - W;
    };
    const eroded = new Uint8Array(N);
    for (let p = 0; p < N; p++) eroded[p] = keep[p] && !edge(p, keep) ? 1 : 0;
    let minX = W, minY = H, maxX = -1, maxY = -1;
    for (let p = 0; p < N; p++) {
      const a0 = eroded[p] ? (edge(p, eroded) ? 128 : 255) : 0;
      const a = bg.keepInnerAlpha ? Math.min(a0, srcA[p]) : a0;
      d[p * 4 + 3] = a;
      if (a) {
        const x = p % W, y = (p - x) / W;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    g.putImageData(img, 0, 0);
    // 4. Couché à plat (rotation), sur une case assez grande pour tout contenir.
    let srcC = c, angle = 0;
    if (pc.rotate) {
      if (pc.rotate === 'auto') {
        const pts = [];
        for (let p = 0; p < N; p += 3) if (d[p * 4 + 3]) pts.push(p % W, Math.floor(p / W));
        let bestH = Infinity;
        for (let a = -60; a <= 60; a += 0.5) {
          const cs = Math.cos((a * Math.PI) / 180), sn = Math.sin((a * Math.PI) / 180);
          let lo = Infinity, hi = -Infinity;
          for (let i = 0; i < pts.length; i += 2) { const y = pts[i] * sn + pts[i + 1] * cs; if (y < lo) lo = y; if (y > hi) hi = y; }
          if (hi - lo < bestH - 0.01) { bestH = hi - lo; angle = a; }
        }
      } else angle = pc.rotate;
      const D = Math.ceil(Math.hypot(W, H));
      const r = document.createElement('canvas');
      r.width = D;
      r.height = D;
      const rg = r.getContext('2d', { willReadFrequently: true });
      rg.imageSmoothingQuality = 'high';
      rg.translate(D / 2, D / 2);
      rg.rotate((angle * Math.PI) / 180);
      rg.drawImage(c, -W / 2, -H / 2);
      const rd = rg.getImageData(0, 0, D, D).data;
      minX = D; minY = D; maxX = -1; maxY = -1;
      for (let y = 0; y < D; y++) {
        for (let x = 0; x < D; x++) {
          if (rd[(y * D + x) * 4 + 3] > 8) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      srcC = r;
    }
    // 5. Recadrage, taille, miroir.
    const cw = maxX - minX + 1, ch = maxY - minY + 1;
    const k = pc.height ? pc.height / ch : 1;
    const ow = Math.round(cw * k), oh = Math.round(ch * k);
    const o = document.createElement('canvas');
    o.width = ow;
    o.height = oh;
    const og = o.getContext('2d');
    og.imageSmoothingQuality = 'high';
    if (pc.flip) { og.translate(ow, 0); og.scale(-1, 1); }
    og.drawImage(srcC, minX, minY, cw, ch, 0, 0, ow, oh);
    // Point bas du milieu : milieu des pixels opaques de la dernière ligne pleine.
    const od = og.getImageData(0, 0, ow, oh).data;
    let footL = -1, footR = -1;
    for (let y = oh - 1; y >= 0 && footL < 0; y--) {
      for (let x = 0; x < ow; x++) if (od[(y * ow + x) * 4 + 3] > 200) { if (footL < 0) footL = x; footR = x; }
    }
    out.push({ name: pc.name, out: pc.out, w: ow, h: oh, footL, footR, angle, png: o.toDataURL('image/png').split(',')[1] });
  }
  return out;
}, { pieces: cfg.pieces, bg: { kind: 'checker', maxChroma: 3, minLum: 165, minAlpha: 160, ...(cfg.background ?? {}) } });

for (const r of results) {
  const dst = resolve(r.out);
  mkdirSync(dirname(dst), { recursive: true });
  const tmp = resolve(pwTmp, `prop_${r.name}.png`);
  writeFileSync(tmp, Buffer.from(r.png, 'base64'));
  execFileSync(FFMPEG, ['-y', '-i', tmp, '-c:v', 'libwebp', '-quality', String(cfg.webpQuality ?? 90),
    '-compression_level', '6', dst], { stdio: 'pipe' });
  if (cfg.previewDir) {
    mkdirSync(resolve(cfg.previewDir), { recursive: true });
    writeFileSync(resolve(cfg.previewDir, `${r.name}.png`), Buffer.from(r.png, 'base64'));
  }
  console.log(`${r.name} : ${r.w}×${r.h} px → ${r.out} (bas du dessin de x ${r.footL} à ${r.footR})${r.angle ? ` ; couché à plat : ${r.angle}°` : ''}`);
}
await browser.close();
srv.close();
process.exit(0);
