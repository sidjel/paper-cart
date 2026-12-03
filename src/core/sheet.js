// Planche d'images d'un PNJ (hôtesse, agent de sécurité) : où se trouve chaque image sur la planche.
// Deux formes de bloc `sheet` (données du lieu, produites par tools/build_npc_spritesheet.mjs) :
// - grille : { w, h, cols, rows } — toutes les cases w × h côte à côte ;
// - recadrage serré : { w, h, frames: [[x, y, fw, fh, ox, oy], …] } — chaque image rognée au plus près,
//   rangée n'importe où sur la planche, avec sa position d'origine (ox, oy) dans son cadre w × h.
// Dans les deux cas, chaque image garde le même cadre w × h et le même point d'appui : aucun saut.
// kx, ky : rapport entre la planche chargée et sa taille d'origine (0,5 en profil Léger, réduit au chargement).

export function sheetFrameRects(sheet, kx = 1, ky = 1) {
  const orig = { w: sheet.w * kx, h: sheet.h * ky };
  const out = [];
  if (Array.isArray(sheet.frames)) {
    for (const [x, y, fw, fh, ox, oy] of sheet.frames) {
      out.push({
        frame: { x: x * kx, y: y * ky, w: fw * kx, h: fh * ky },
        orig,
        trim: { x: ox * kx, y: oy * ky, w: fw * kx, h: fh * ky },
      });
    }
    return out;
  }
  for (let r = 0; r < sheet.rows; r++) {
    for (let c = 0; c < sheet.cols; c++) {
      out.push({ frame: { x: c * orig.w, y: r * orig.h, w: orig.w, h: orig.h }, orig, trim: null });
    }
  }
  return out;
}
