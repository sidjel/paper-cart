#!/usr/bin/env node
// Rangées de produits « morts » (Paper Cart, séance 114, choix 5B puis 1A 2A de l'auteur) : sur l'étagère, la
// plupart des produits n'ont plus d'essence ; seuls quelques-uns, les vrais, se scannent. Pour remplir les
// tablettes sans redessiner le décor, l'outil fabrique, d'après l'image d'un produit, UNE image par rangée :
// N exemplaires côte à côte (N impair), un peu décalés, ternes et un peu gris, à la taille d'affichage
// (pas plus fine : un produit mort est moins détaillé, et léger à charger).
//
// La seule source est le lieu : chaque image dont le chemin est « art/rangees/<produit>-x<N>.webp » (bloc
// « images » d'un fichier de src/data/places/) est fabriquée depuis l'image du produit au catalogue
// (src/data/products.json, taille d'affichage `size`). La rangée est centrée sur son exemplaire du milieu :
// le vrai produit se pose dessus (même x, même tablette) ; une fois scanné, la rangée morte reste.
//
// Usage (à la racine du dépôt) : node tools/build_shelf_rows.mjs
// L'outil affiche la taille de chaque rangée, à reporter dans `size` de l'image du lieu (il signale un écart).

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const ROW = /^art\/rangees\/([a-z0-9_-]+)-x(\d+)\.webp$/;
const GAP = 1.04; // pas entre deux exemplaires (× largeur du produit)
const PAD = 3; // marge autour de la rangée (px)
const KEEP = 0.45; // couleur gardée (0 = tout gris, 1 = couleurs d'origine)
const DIM = 0.84; // luminosité gardée

const catalog = JSON.parse(readFileSync('src/data/products.json', 'utf8')).products;

// Petit décalage déterministe d'un exemplaire (le même à chaque fabrication).
const wobble = (i, k) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v) - 0.5;
};

// Mélange vers le gris (luminance) puis assombrit : matrice pour colorchannelmixer (alpha inchangé).
function deadMatrix() {
  const L = [0.3, 0.59, 0.11];
  const row = (c) => L.map((l, j) => ((1 - KEEP) * l + (j === c ? KEEP : 0)) * DIM);
  const [r, g, b] = [row(0), row(1), row(2)];
  return `rr=${r[0]}:rg=${r[1]}:rb=${r[2]}:gr=${g[0]}:gg=${g[1]}:gb=${g[2]}:br=${b[0]}:bg=${b[1]}:bb=${b[2]}`;
}

function buildRow(product, n, out) {
  const def = catalog[product];
  if (!def) throw new Error(`Produit inconnu au catalogue : ${product}`);
  if (n < 1 || n % 2 === 0) throw new Error(`${product} : nombre d'exemplaires impair attendu (le vrai produit au milieu), reçu ${n}`);
  const [w, h] = def.size;
  const step = Math.round(w * GAP);
  const W = (n - 1) * step + w + 2 * PAD + 4;
  const H = h + PAD;
  const mid = (n - 1) / 2;
  const parts = [`[0:v]format=rgba,colorchannelmixer=${deadMatrix()},split=${n}${Array.from({ length: n }, (_, i) => `[s${i}]`).join('')}`];
  let last = `[bg]`;
  parts.push(`color=c=black@0:s=${W}x${H},format=rgba[bg]`);
  for (let i = 0; i < n; i++) {
    const k = i === mid || i % 2 === 0 ? 1 : 0.97; // un sur deux un peu plus petit
    const sw = Math.round(w * k);
    const sh = Math.round(h * k);
    const dx = i === mid ? 0 : Math.round(wobble(i, n) * 3);
    const cx = Math.round(W / 2 + (i - mid) * step + dx);
    parts.push(`[s${i}]scale=${sw}:${sh}:flags=lanczos[p${i}]`);
    parts.push(`${last}[p${i}]overlay=${cx - Math.round(sw / 2)}:${H - sh}:format=auto[o${i}]`);
    last = `[o${i}]`;
  }
  mkdirSync(dirname(out), { recursive: true });
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', resolve('public', def.image), '-filter_complex', parts.join(';'),
    '-map', last, '-frames:v', '1', '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-quality', '82', out]);
  return [W, H];
}

let problems = 0;
const done = new Set();
for (const file of readdirSync('src/data/places').filter((f) => f.endsWith('.json'))) {
  const place = JSON.parse(readFileSync(`src/data/places/${file}`, 'utf8'));
  for (const [id, img] of Object.entries(place.images ?? {})) {
    const m = ROW.exec(img.src);
    if (!m) continue;
    const size = done.has(img.src) ? null : buildRow(m[1], Number(m[2]), resolve('public', img.src));
    done.add(img.src);
    if (!size) continue;
    const ok = img.size?.[0] === size[0] && img.size?.[1] === size[1];
    if (!ok) problems++;
    console.log(`${ok ? 'OK ' : 'ÉCART'} ${file} ${id} → public/${img.src} : size [${size[0]}, ${size[1]}]${ok ? '' : ` (le lieu dit ${JSON.stringify(img.size)})`}`);
  }
}
if (!done.size) console.log('Aucune rangée (images « art/rangees/<produit>-x<N>.webp ») dans les lieux.');
process.exit(problems ? 1 : 0);
