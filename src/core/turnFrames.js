// Vraies images de rotation d'un PNJ (la mamie, séance 109, choix 9B de l'auteur) : au lieu du retournement de la
// feuille de papier, elle tourne sur elle-même avec des images tirées de sa vidéo « tour ». Logique pure.
// Données (sheet.turn) : frontSide = images de face → profil droit (dans cet ordre, non retournées) ;
// leftBack = images de profil gauche → dos (la vidéo tourne de ce côté-là). Les autres quarts de tour s'en déduisent
// en miroir et à l'envers. Directions : E (profil droit), N (dos), W (profil gauche, image en miroir), S (face).
// Sens de rotation (sign, core/direction.js) : +1 = E → N → W → S → E.

const RING = ['E', 'N', 'W', 'S'];

// Quarts de tour dans le sens +1 : [images, miroir].
function plusSegments(turn) {
  const rev = (a) => [...a].reverse();
  return {
    'E>N': [turn.leftBack, true],
    'N>W': [rev(turn.leftBack), false],
    'W>S': [rev(turn.frontSide), true],
    'S>E': [turn.frontSide, false],
  };
}

// Image immobile de chaque direction, traversée au milieu d'un demi-tour : [image, miroir].
function standOf(dir, sheet) {
  if (dir === 'E') return [sheet.stand.side, false];
  if (dir === 'W') return [sheet.stand.side, true];
  if (dir === 'N') return [sheet.stand.back, false];
  return [sheet.stand.front, false];
}

// Toutes les suites d'images, préparées une fois : clé `${de}>${vers}>${sens}` → [[image, miroir], …].
// Rien si la planche n'a pas d'images de rotation.
export function createTurnSequences(sheet) {
  const turn = sheet.turn;
  if (!turn?.frontSide?.length || !turn?.leftBack?.length) return null;
  const plus = plusSegments(turn);
  const seg = (a, b, sign) => {
    if (sign > 0) return plus[`${a}>${b}`][0].map((f) => [f, plus[`${a}>${b}`][1]]);
    const [imgs, mirror] = plus[`${b}>${a}`];
    return [...imgs].reverse().map((f) => [f, mirror]);
  };
  const out = {};
  for (const from of RING) {
    for (const to of RING) {
      if (from === to) continue;
      for (const sign of [1, -1]) {
        const seq = [];
        let i = RING.indexOf(from);
        for (let guard = 0; guard < 4; guard++) {
          const j = (i + sign + 4) % 4;
          seq.push(...seg(RING[i], RING[j], sign));
          if (RING[j] === to) break;
          seq.push(standOf(RING[j], sheet)); // demi-tour : elle passe par la vue du milieu
          i = j;
        }
        out[`${from}>${to}>${sign}`] = seq;
      }
    }
  }
  return out;
}

// Image à montrer pendant un retournement (st : core/paperTurn.js) : [image, miroir], ou null hors retournement ou
// pour une direction sans images (diagonales).
export function turnFrame(seqs, st) {
  if (!seqs || st.p < 0) return null;
  const seq = seqs[`${st.fromDir}>${st.toDir}>${st.sign}`];
  if (!seq?.length) return null;
  return seq[Math.min(seq.length - 1, Math.floor(st.p * seq.length))];
}
