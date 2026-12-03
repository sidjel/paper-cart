// Retournement de la feuille de papier quand un personnage change de direction (effet « Paper Mario »).
// Durées propres à un PNJ possibles (paramètre durations) : la mamie se retourne lentement (demande de l'auteur).
// Logique pure, avancée au pas de temps du jeu (figée en pause). Même règle que le héros (scene/character.js),
// pour que les PNJ aient les mêmes effets que lui (choix 6A de l'auteur, séance 109 : réglages ⚙ partagés) :
//  - demi-tour franc (gauche ↔ droite, ou face ↔ dos si settings.flipOnFrontBack) : settings.flipDuration ;
//  - virage de 45° ou 90° (ex. profil → face) : settings.turnFlipDuration si settings.flipAllDirs, sinon instantané ;
//  - « réduire les animations » : toujours instantané.
// À mi-chemin (p = 0,5), la direction montrée bascule : la première moitié montre l'ancienne image, la seconde la nouvelle.

import { needsPaperFlip, turnAngleDeg, turnDirectionSign } from './direction.js';

export function createPaperTurn(dir = 'S') {
  return {
    shownDir: dir, // direction affichée (bascule à mi-retournement)
    fromDir: dir,
    toDir: dir,
    p: -1, // avancement du retournement en cours (0 → 1), -1 s'il n'y en a pas
    t: 0, // temps écoulé depuis le début du retournement (s)
    dur: 0,
    angle: 180, // angle réel du virage (45, 90, 135 ou 180°)
    sign: 1, // sens de rotation (+1 ou -1)
  };
}

// Durée du retournement entre deux directions (0 = changement instantané).
// durations : { flip, turn } propres au personnage (la mamie se retourne plus lentement que le héros, séance 109) ;
// sans elles, celles du héros (settings.flipDuration, settings.turnFlipDuration).
export function paperTurnDuration(fromDir, toDir, settings, reduceMotion = false, durations = null) {
  if (reduceMotion || fromDir === toDir) return 0;
  if (needsPaperFlip(fromDir, toDir, settings.flipOnFrontBack)) return durations ? durations.flip : settings.flipDuration;
  if (!settings.flipAllDirs) return 0;
  return durations ? durations.turn : (settings.turnFlipDuration ?? 0.12);
}

// Avance le retournement de dt secondes vers la direction voulue (targetDir). Un retournement commencé va à son
// terme ; si la direction voulue a encore changé entre-temps, le suivant part de là où il s'est arrêté.
export function stepPaperTurn(st, targetDir, dt, settings, reduceMotion = false, durations = null) {
  if (st.p < 0 && targetDir !== st.shownDir) {
    const dur = paperTurnDuration(st.shownDir, targetDir, settings, reduceMotion, durations);
    if (dur <= 0) {
      st.shownDir = targetDir;
      return st;
    }
    st.fromDir = st.shownDir;
    st.toDir = targetDir;
    st.angle = turnAngleDeg(st.fromDir, targetDir) || 180;
    st.sign = turnDirectionSign(st.fromDir, targetDir);
    st.dur = dur;
    st.t = 0;
    st.p = 0;
    return st;
  }
  if (st.p < 0) return st;
  st.t += dt;
  const p = st.t / Math.max(st.dur, 1e-3);
  if (p >= 0.5) st.shownDir = st.toDir;
  st.p = p >= 1 ? -1 : p;
  return st;
}
