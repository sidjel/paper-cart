#!/usr/bin/env node
// Mesure de la marche dans des vidéos sources (séance 118) : cadence (pas par seconde), régularité, et pour une vue
// de profil l'écart des pieds (appui double, bout du pied arrière au bout du pied avant, ÷ hauteur du corps). Sert à vérifier, AVANT de fabriquer une
// planche, que toutes les vidéos de marche d'un même personnage ont le même rythme et la même allure (règle de
// l'auteur : même nombre de pas par seconde, même cadence, même posture dans toutes les directions).
//
// Usage :
//   node tools/measure_gait.mjs <vidéo>:<vue> [<vidéo>:<vue> ...] [--max-gap 0.08]
//   vue = side (profil), front (face) ou back (dos). Exemple :
//   node tools/measure_gait.mjs _assets_stock/heros_v2_3d/videos/v1329.mp4:side _assets_stock/heros_v2_3d/videos/v1339.mp4:front
//
// Méthode (fond clair uni, personnage sombre dessus, marche sur place) :
//  - profil : un pas = un maximum de l'écart des pieds (appui double), mesuré dans la bande des pieds ;
//  - face, dos : un cycle (2 pas) = le décalage qui rend la bande des jambes la plus semblable à elle-même.
// Échec (code 1) si la cadence d'une vidéo s'écarte de plus de --max-gap (8 % par défaut) de la première.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const W = 270, H = 480, F = W * H, INK = 200;
const args = process.argv.slice(2);
let maxGap = 0.08;
const items = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--max-gap') maxGap = Number(args[++i]);
  else {
    const k = args[i].lastIndexOf(':');
    const view = args[i].slice(k + 1);
    if (k < 2 || !['side', 'front', 'back'].includes(view)) {
      console.error(`Argument « ${args[i]} » : attendu <vidéo>:side|front|back`);
      process.exit(2);
    }
    items.push({ video: args[i].slice(0, k), view });
  }
}
if (!items.length) {
  console.error('Usage : node tools/measure_gait.mjs <vidéo>:<side|front|back> [...] [--max-gap 0.08]');
  process.exit(2);
}

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FFPROBE = process.env.FFPROBE || 'ffprobe';
const median = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
const tmp = mkdtempSync(join(tmpdir(), 'gait-'));
const rows = [];
try {
  for (const it of items) {
    const fps = eval(execFileSync(FFPROBE, ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', it.video]).toString().trim());
    const raw = join(tmp, 'v.gray');
    execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', it.video, '-vf', `scale=${W}:${H},format=gray`, '-f', 'rawvideo', raw]);
    const b = readFileSync(raw);
    const n = b.length / F;
    const ink = (f, x, y) => b[f * F + y * W + x] < INK;
    // Haut et bas du corps sur chaque image (lignes avec un peu d'encre).
    const tops = [], bots = [];
    for (let f = 0; f < n; f++) {
      let t = -1, bo = -1;
      for (let y = 0; y < H; y++) {
        let c = 0;
        for (let x = 0; x < W && c < 3; x++) if (ink(f, x, y)) c++;
        if (c >= 3) { if (t < 0) t = y; bo = y; }
      }
      tops.push(t); bots.push(bo);
    }
    const top = median(tops), bot = median(bots), body = bot - top;
    const scale = 1080 / W; // pixels de la vidéo (largeur 1080 attendue) par pixel mesuré
    let stepFrames, stepCv = null, stride = null;
    if (it.view === 'side') {
      const spread = [];
      for (let f = 0; f < n; f++) {
        const y0 = bots[f] - Math.round(0.1 * (bots[f] - tops[f]));
        let l = W, r = -1;
        for (let y = y0; y <= bots[f]; y++) for (let x = 0; x < W; x++) if (ink(f, x, y)) { if (x < l) l = x; if (x > r) r = x; }
        spread.push(r - l);
      }
      const peaks = [];
      for (let f = 5; f < n - 5; f++) {
        let isMax = true;
        for (let k = -5; k <= 5; k++) if (spread[f + k] > spread[f]) isMax = false;
        if (isMax && (!peaks.length || f - peaks.at(-1) > 6)) peaks.push(f);
      }
      const all = peaks.slice(1).map((p, i) => p - peaks[i]);
      stepFrames = median(all);
      // Les écarts aberrants (début ou fin de vidéo, pied mal vu) ne comptent pas dans la régularité.
      const gaps = all.filter((g) => g > 0.6 * stepFrames && g < 1.6 * stepFrames);
      const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
      stepCv = Math.sqrt(gaps.reduce((s, g) => s + (g - mean) ** 2, 0) / gaps.length) / mean;
      stride = median(peaks.map((p) => spread[p])) / body;
    } else {
      const y0 = top + Math.round(0.6 * body);
      const d = (i, j) => {
        let s = 0;
        for (let y = y0; y <= bot; y++) for (let x = 0; x < W; x++) s += Math.abs(b[i * F + y * W + x] - b[j * F + y * W + x]);
        return s;
      };
      const curve = [];
      for (let lag = 10; lag <= Math.min(90, n - 10); lag++) {
        let s = 0, c = 0;
        for (let i = 0; i + lag < n; i += 2) { s += d(i, i + lag); c++; }
        curve.push([lag, s / c]);
      }
      // Premier creux nettement plus bas que la moyenne = un cycle complet (2 pas).
      const avg = curve.reduce((s, [, v]) => s + v, 0) / curve.length;
      let best = null;
      for (let k = 1; k < curve.length - 1; k++) {
        const [lag, v] = curve[k];
        if (v < curve[k - 1][1] && v <= curve[k + 1][1] && v < 0.85 * avg) { best = lag; break; }
      }
      stepFrames = best ? best / 2 : NaN;
    }
    const stepsPerSec = fps / stepFrames;
    rows.push({
      vidéo: it.video.split(/[\\/]/).pop(),
      vue: it.view,
      images: n,
      corps_px: Math.round(body * scale),
      pas_par_s: Number(stepsPerSec.toFixed(2)),
      pas_par_min: Math.round(stepsPerSec * 60),
      régularité: stepCv === null ? '—' : `${Math.round(stepCv * 100)} %`,
      écart_pieds: stride === null ? '—' : Number(stride.toFixed(2)),
    });
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
console.table(rows);
console.log('pas_par_s : cadence · régularité : écart des durées de pas (profil ; < 10 % = régulier) · écart_pieds : écart des pieds en appui double ÷ hauteur du corps (profil : la taille des pas)');
const ref = rows[0].pas_par_s;
const bad = rows.filter((r) => !(Math.abs(r.pas_par_s - ref) / ref <= maxGap));
if (bad.length) {
  console.error(`ÉCHEC : cadence différente de ${rows[0].vidéo} (${ref} pas/s, écart max ${Math.round(maxGap * 100)} %) : ${bad.map((r) => `${r.vidéo} ${r.pas_par_s}`).join(', ')}`);
  process.exit(1);
}
console.log('OK : même cadence dans toutes les vidéos.');
