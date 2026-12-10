// Usage : node tools/carte.mjs docs/carte-acte1.svg
// Plan vu du dessus de l'Acte I, à l'échelle (1 unité du jeu = S px). Nord en haut.
import { writeFileSync } from 'node:fs';
const S = 0.14, M = 30, TOP = 60;
const W = 12120, H = 2600;
const X = (x) => +(M + x * S).toFixed(1);
const Y = (y) => +(TOP + (H - y) * S).toFixed(1);
const out = [];
const rect = (x, y, w, h, cls) => out.push(`<rect x="${X(x)}" y="${Y(y + h)}" width="${(w * S).toFixed(1)}" height="${(h * S).toFixed(1)}" class="${cls}"/>`);
const text = (x, y, s, cls) => out.push(`<text x="${X(x)}" y="${Y(y)}" class="${cls}" text-anchor="middle">${s}</text>`);
const pass = (x, y, len, dir, cls) => dir === 'h'
  ? out.push(`<line x1="${X(x)}" y1="${Y(y)}" x2="${X(x + len)}" y2="${Y(y)}" class="${cls}"/>`)
  : out.push(`<line x1="${X(x)}" y1="${Y(y)}" x2="${X(x)}" y2="${Y(y + len)}" class="${cls}"/>`);
const mark = (x, y, n) => out.push(`<circle cx="${X(x)}" cy="${Y(y)}" r="8" class="ev"/><text x="${X(x) + 12}" y="${Y(y) + 4}" class="evt">${n}</text>`);

// Lieux qui existent (trait plein)
rect(0, 0, 4320, 450, 'ok');            // Accueil (4:1 décidé)
rect(4320, 0, 3600, 960, 'ok');         // Rayon 1
rect(4320, 960, 3600, 150, 'gond');     // gondole R1 / R2
rect(4320, 1110, 3600, 470, 'ok');      // Rayon 2
// Proposés (pointillés)
rect(7920, 0, 600, 2150, 'new');        // Allée centrale
rect(8520, 0, 3600, 960, 'new');        // Frais & Surgelés
rect(8520, 960, 3600, 150, 'gond');
rect(8520, 1110, 3600, 470, 'new');     // Bricolage
rect(7300, 2150, 1840, 380, 'new');     // Caisses
rect(5900, 1730, 1150, 420, 'res');     // Réserve (Acte II)

// Passages
pass(4320, 0, 450, 'v', 'p');                                   // Accueil ↔ Rayon 1
rect(4320 + 1855, 960, 350, 150, 'arch');                       // arche centrale R1 ↔ R2
pass(4320 + 1855, 960, 350, 'h', 'p'); pass(4320 + 1855, 1110, 350, 'h', 'p');
pass(4320 + 1950, 1580, 340, 'h', 'shut');                      // arche de la Réserve fermée
pass(1750, 450, 420, 'h', 'stop');                              // portes + portiques
pass(7920, 200, 500, 'v', 'pn'); pass(7920, 1180, 330, 'v', 'pn');
pass(8520, 200, 500, 'v', 'pn'); pass(8520, 1180, 330, 'v', 'pn');
pass(7920, 2150, 600, 'h', 'pn');

// Noms et tailles
text(2160, 230, 'ACCUEIL', 'n'); text(2160, 110, '4320 × 1080 (4:1, décidé) · sol 450', 's');
text(2160, 560, 'portes + portiques : sortie interdite', 'sr');
text(6120, 760, 'RAYON 1', 'n'); text(6120, 660, 'Petit-déjeuner &amp; Épicerie · 3600 × 1080 · sol 960', 's');
text(5220, 470, '« Les essentiels »', 's2'); text(7020, 470, '« Les indispensables »', 's2');
text(5300, 1470, 'RAYON 2', 'n'); text(5300, 1370, 'Entretien &amp; Papier · 3600 × 1080 · sol 470', 's');
text(6120, 1035, 'arche', 'sw');
text(8220, 1000, 'ALLÉE', 'nv'); text(8220, 880, 'CENTRALE', 'nv'); text(8220, 760, '≈ 2150 ❓', 's');
text(10320, 700, 'FRAIS &amp; SURGELÉS', 'n'); text(10320, 600, 'frigos vitrés · taille ❓', 's');
text(10320, 1440, 'BRICOLAGE', 'n'); text(10320, 1340, 'taille ❓', 's');
text(8700, 2380, 'CAISSES', 'n'); text(8700, 2270, 'fausse sortie · taille ❓', 's');
text(6475, 1990, 'RÉSERVE', 'n2'); text(6475, 1890, '(Acte II)', 's');

// Où se passent les choses
mark(150, 340, '① Scanette');
mark(3450, 340, '② chariot');
mark(4500, 160, '③ Mamie');
mark(6500, 160, '④ Vieux Monsieur');
mark(6300, 1250, '⑤ rouleau');
mark(7000, 1460, '⑥ combat');
mark(7400, 2450, '⑦ Kévin');
mark(10900, 1220, '⑧ burette');

// Caméra
text(2160, -130, '▲ caméra : on regarde vers le nord', 'cam');
text(6120, -130, '▲ caméra', 'cam');
text(10320, -130, '▲ caméra', 'cam');
text(8220, -130, 'caméra ❓', 'cam');

const legendY = Math.round(TOP + H * S + 70);
const css = `
.ok{fill:#f3e6c8;stroke:#5a4630;stroke-width:2}
.new{fill:#fbf6ea;stroke:#8a7a60;stroke-width:2;stroke-dasharray:8 5}
.res{fill:#e8e2d8;stroke:#7a7068;stroke-width:2;stroke-dasharray:3 4}
.gond{fill:#b9a88a}
.arch{fill:#f3e6c8}
.p{stroke:#2f9a4a;stroke-width:7}
.pn{stroke:#2f9a4a;stroke-width:7;stroke-dasharray:6 4}
.shut{stroke:#d08a20;stroke-width:7;stroke-dasharray:4 3}
.stop{stroke:#c23a2a;stroke-width:7}
.ev{fill:#3a5fb0;stroke:#fff;stroke-width:2}
text{font-family:Segoe UI,Arial,sans-serif}
.n{font-size:15px;font-weight:700;fill:#3b2e20}
.n2{font-size:13px;font-weight:700;fill:#5a524a}
.nv{font-size:12px;font-weight:700;fill:#3b2e20}
.s{font-size:11px;fill:#5a4630}
.sr{font-size:11px;fill:#c23a2a}
.sw{font-size:10px;fill:#2f7a3a}
.s2{font-size:11px;fill:#7a6040;font-style:italic}
.evt{font-size:12px;font-weight:600;fill:#1e3a78}
.cam{font-size:11px;fill:#666}
.title{font-size:20px;font-weight:700;fill:#3b2e20}
.lg{font-size:12px;fill:#333}`;
let lgs = '', lx = M;
for (const [c, s] of [['ok', 'Lieu qui existe dans le jeu'], ['new', 'Lieu proposé (taille ❓)'], ['res', 'Acte II']]) {
  lgs += `<rect x="${lx}" y="${legendY - 12}" width="26" height="16" class="${c}"/><text x="${lx + 34}" y="${legendY + 1}" class="lg">${s}</text>`; lx += 260;
}
lx = M;
for (const [c, s] of [['p', 'Passage qui existe'], ['pn', 'Passage proposé'], ['shut', 'Passage fermé (Réserve)'], ['stop', 'Sortie interdite (portiques)']]) {
  lgs += `<line x1="${lx}" y1="${legendY + 28}" x2="${lx + 26}" y2="${legendY + 28}" class="${c}"/><text x="${lx + 34}" y="${legendY + 32}" class="lg">${s}</text>`; lx += 260;
}
lgs += `<text x="${M}" y="${legendY + 62}" class="lg">Vu du dessus, nord en haut, à l'échelle : largeur d'une boîte = largeur du lieu dans le jeu ; hauteur = profondeur du sol où l'on marche. Bande gris-brun = gondole (étagère).</text>`;
const svgW = Math.round(M * 2 + W * S), svgH = legendY + 80;
writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ${svgW} ${svgH}">
<style>${css}</style>
<rect width="100%" height="100%" fill="#fffdf8"/>
<text x="${M}" y="34" class="title">Maxi-Gouffre — Acte I, plan du magasin (premier jet, séance 118)</text>
${out.join('\n')}
${lgs}
</svg>
`);
console.log(svgW, svgH);
