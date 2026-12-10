// Usage : node tools/carte.mjs docs/carte-acte1.svg
// Plan vu du dessus de l'Acte I, à l'échelle (1 unité du jeu = S px). Nord en haut.
// Tailles des lieux existants relevées dans src/data/places/ (largeur de la scène, profondeur du sol où l'on marche).
import { writeFileSync } from 'node:fs';
const [file] = process.argv.slice(2);
const S = 0.14, M = 30, TOP = 60;
const out = [];
const X = (x) => +(M + x * S).toFixed(1);
const Y = (y) => +(TOP + (H - y) * S).toFixed(1);
const rect = (x, y, w, h, cls) => out.push(`<rect x="${X(x)}" y="${Y(y + h)}" width="${(w * S).toFixed(1)}" height="${(h * S).toFixed(1)}" class="${cls}"/>`);
const text = (x, y, s, cls) => out.push(`<text x="${X(x)}" y="${Y(y)}" class="${cls}" text-anchor="middle">${s}</text>`);
const pass = (x, y, len, dir, cls) => dir === 'h'
  ? out.push(`<line x1="${X(x)}" y1="${Y(y)}" x2="${X(x + len)}" y2="${Y(y)}" class="${cls}"/>`)
  : out.push(`<line x1="${X(x)}" y1="${Y(y)}" x2="${X(x)}" y2="${Y(y + len)}" class="${cls}"/>`);
const mark = (x, y, n) => out.push(`<circle cx="${X(x)}" cy="${Y(y)}" r="8" class="ev"/><text x="${X(x) + 12}" y="${Y(y) + 4}" class="evt">${n}</text>`);

// Un rayon de 3600 : Rayon 1 (sol 960), gondole (150), Rayon 2 (sol 470). x0 = bord gauche, y0 = mur avant.
const rayons12 = (x0, y0, cls1) => {
  rect(x0, y0, 3600, 960, cls1);
  rect(x0, y0 + 960, 3600, 150, 'gond');
  rect(x0, y0 + 1110, 3600, 470, cls1);
  rect(x0 + 1855, y0 + 960, 350, 150, 'arch');                   // arche centrale R1 ↔ R2 (existe)
  pass(x0 + 1855, y0 + 960, 350, 'h', 'p'); pass(x0 + 1855, y0 + 1110, 350, 'h', 'p');
  pass(x0 + 1950, y0 + 1580, 340, 'h', 'shut');                  // arche de la Réserve fermée (carton x 2120)
  text(x0 + 1800, y0 + 760, 'RAYON 1', 'n'); text(x0 + 1800, y0 + 660, 'Petit-déjeuner &amp; Épicerie · 3600 × 1080 · sol 960', 's');
  text(x0 + 900, y0 + 470, '« Les essentiels »', 's2'); text(x0 + 2700, y0 + 470, '« Les indispensables »', 's2');
  text(x0 + 980, y0 + 1470, 'RAYON 2', 'n'); text(x0 + 980, y0 + 1370, 'Entretien &amp; Papier · 3600 × 1080 · sol 470', 's');
  text(x0 + 2030, y0 + 1035, 'arche', 'sw');
  mark(x0 + 180, y0 + 160, '③ Mamie'); mark(x0 + 2180, y0 + 160, '④ Vieux Monsieur');
  mark(x0 + 1980, y0 + 1250, '⑤ rouleau'); mark(x0 + 2680, y0 + 1460, '⑥ combat');
  rect(x0 + 1580, y0 + 1730, 1150, 420, 'res'); text(x0 + 2155, y0 + 1990, 'RÉSERVE', 'n2'); text(x0 + 2155, y0 + 1890, '(Acte II)', 's');
};
const frais = (x0, y0) => {
  rect(x0, y0, 3600, 960, 'new'); rect(x0, y0 + 960, 3600, 150, 'gond'); rect(x0, y0 + 1110, 3600, 470, 'new');
  text(x0 + 1800, y0 + 700, 'FRAIS &amp; SURGELÉS', 'n'); text(x0 + 1800, y0 + 600, 'frigos vitrés · taille ❓', 's');
  mark(x0 + 600, y0 + 200, '⑨ Chad Prot\'');
  text(x0 + 1800, y0 + 1440, 'BRICOLAGE', 'n'); text(x0 + 1800, y0 + 1340, 'taille ❓', 's');
  mark(x0 + 2380, y0 + 1220, '⑧ burette');
};

// Rayon fermé (séance 118, choix 1A, 2A, 3A) : visible depuis l'allée, chacun fermé pour sa propre raison [TEMP] ; certains s'ouvrent à l'Acte II.
const closed = (x0, y0, name, why, side) => {
  rect(x0, y0, 3600, 470, 'closed');
  if (y0 > 0) rect(x0, y0 - 150, 3600, 150, 'gond');
  pass(side, y0 + 70, 330, 'v', 'barre');
  text(x0 + 1800, y0 + 300, name, 'nc'); text(x0 + 1800, y0 + 160, why, 'sc');
};

// Disposition réaliste (séance 118, choix 1A de l'auteur) : portes du dehors → accueil → portiques → allée centrale → rayons.
const W = 8520, H = 5200;
const title = 'Maxi-Gouffre — Acte I, plan du magasin (séance 118)';
rect(0, 0, 4320, 450, 'new');
text(2160, 230, 'ACCUEIL', 'n'); text(2160, 110, '4320 × 1080 (4:1) · sol 450', 's');
pass(0, 0, 450, 'v', 'stop'); out.push(`<text x="${X(0)}" y="${Y(-130)}" class="sr">portes du dehors : sortie interdite (agent)</text>`);
mark(400, 340, '① Scanette'); mark(2600, 340, '② chariot');
pass(4320, 0, 450, 'v', 'pq'); text(4320, -130, 'portiques : « bip », il devient papier', 'sq');
rect(4320, 0, 600, 4610, 'new');
text(4620, 2500, 'ALLÉE', 'nv'); text(4620, 2380, 'CENTRALE', 'nv'); text(4620, 2260, '≈ 4600', 's'); text(4620, 2140, '≈ 9 s', 's');
out.push(`<line x1="${X(4620)}" y1="${Y(150)}" x2="${X(4620)}" y2="${Y(800)}" class="camline"/><polygon points="${X(4620) - 7},${Y(760)} ${X(4620) + 7},${Y(760)} ${X(4620)},${Y(860)}" class="camhead"/>`);
rayons12(720, 600, 'ok');
pass(4320, 800, 500, 'v', 'pn'); pass(4320, 1780, 330, 'v', 'pn');   // bouts droits des rayons 1 et 2
frais(4920, 600);
pass(4920, 800, 500, 'v', 'pn'); pass(4920, 1780, 330, 'v', 'pn');
rect(3800, 4610, 1640, 380, 'new'); pass(4320, 4610, 600, 'h', 'pn');
text(4620, 4840, 'CAISSES', 'n'); text(4620, 4730, 'au bout : « de l’autre côté »', 's'); mark(3900, 4900, '⑦ Kévin');
// 6 rayons fermés [TEMP] : 3 de chaque côté de l'allée, après les rayons ouverts
closed(720, 2900, 'BOISSONS', 'rideau de fer « Ouverture prochaine »', 4320);
closed(720, 3520, 'HYGIÈNE &amp; BEAUTÉ', '« Réaménagement en cours depuis 1997 »', 4320);
closed(720, 4140, 'ANIMALERIE', 'plongé dans le noir', 4320);
closed(4920, 2330, 'TEXTILE', '« Non disponible pour votre catégorie de client »', 4920);
closed(4920, 2950, 'JOUETS', 'rubalise « Inventaire en cours »', 4920);
closed(4920, 3570, 'PAPETERIE', 'étagères emballées sous film plastique', 4920);
text(2160, 520, '(mur)', 's');
text(2160, -260, '▲ caméra : regarde vers le nord, suit de gauche à droite', 'cam');
out.push(`<text x="${X(4980)}" y="${Y(-260)}" class="cam">▲ allée : la caméra avance dans la profondeur (vers les caisses)</text>`);
const notes = 'Les rayons existants gardent leur intérieur ; seules leurs entrées changent (bout droit sur l’allée). Rayons et Frais/Bricolage : caméra qui suit de gauche à droite.';

const legendY = Math.round(TOP + H * S + 70);
const css = `
.ok{fill:#f3e6c8;stroke:#5a4630;stroke-width:2}
.new{fill:#fbf6ea;stroke:#8a7a60;stroke-width:2;stroke-dasharray:8 5}
.res{fill:#e8e2d8;stroke:#7a7068;stroke-width:2;stroke-dasharray:3 4}
.gond{fill:#b9a88a}
.arch{fill:#f3e6c8}
.p{stroke:#2f9a4a;stroke-width:7}
.pn{stroke:#2f9a4a;stroke-width:7;stroke-dasharray:6 4}
.pq{stroke:#7a3ab0;stroke-width:7}
.shut{stroke:#d08a20;stroke-width:7;stroke-dasharray:4 3}
.stop{stroke:#c23a2a;stroke-width:7}
.camline{stroke:#666;stroke-width:3;stroke-dasharray:6 4}
.camhead{fill:#666}
.closed{fill:#ece7df;stroke:#9a8f80;stroke-width:2;stroke-dasharray:2 3}
.barre{stroke:#5a5048;stroke-width:7}
.nc{font-size:13px;font-weight:700;fill:#6a6058}
.sc{font-size:11px;fill:#6a6058;font-style:italic}
.ev{fill:#3a5fb0;stroke:#fff;stroke-width:2}
text{font-family:Segoe UI,Arial,sans-serif}
.n{font-size:15px;font-weight:700;fill:#3b2e20}
.n2{font-size:13px;font-weight:700;fill:#5a524a}
.nv{font-size:12px;font-weight:700;fill:#3b2e20}
.s{font-size:11px;fill:#5a4630}
.sr{font-size:11px;fill:#c23a2a}
.sq{font-size:11px;fill:#7a3ab0}
.sw{font-size:10px;fill:#2f7a3a}
.s2{font-size:11px;fill:#7a6040;font-style:italic}
.evt{font-size:12px;font-weight:600;fill:#1e3a78}
.cam{font-size:11px;fill:#666}
.title{font-size:20px;font-weight:700;fill:#3b2e20}
.lg{font-size:12px;fill:#333}`;
let lgs = '', lx = M;
for (const [c, s] of [['ok', 'Lieu qui existe (intérieur)'], ['new', 'Lieu à faire ou à refaire'], ['closed', 'Rayon fermé (Acte II ?)'], ['res', 'Acte II']]) {
  lgs += `<rect x="${lx}" y="${legendY - 12}" width="26" height="16" class="${c}"/><text x="${lx + 34}" y="${legendY + 1}" class="lg">${s}</text>`; lx += 240;
}
lx = M;
for (const [c, s] of [['p', 'Passage qui existe'], ['pn', 'Passage proposé'], ['shut', 'Réserve (fermée)'], ['barre', 'Rayon fermé'], ['stop', 'Sortie interdite']]) {
  lgs += `<line x1="${lx}" y1="${legendY + 28}" x2="${lx + 26}" y2="${legendY + 28}" class="${c}"/><text x="${lx + 34}" y="${legendY + 32}" class="lg">${s}</text>`; lx += 240;
}
lgs += `<text x="${M}" y="${legendY + 60}" class="lg">${notes}</text>`;
lgs += `<text x="${M}" y="${legendY + 80}" class="lg">Vu du dessus, nord en haut, à l'échelle : largeur d'une boîte = largeur du lieu ; hauteur = profondeur du sol. Bande gris-brun = gondole.</text>`;
const svgW = Math.round(M * 2 + W * S), svgH = legendY + 96;
writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ${svgW} ${svgH}">
<style>${css}</style>
<rect width="100%" height="100%" fill="#fffdf8"/>
<text x="${M}" y="34" class="title">${title}</text>
${out.join('\n')}
${lgs}
</svg>
`);
console.log(file, svgW, svgH);
