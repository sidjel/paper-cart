// Discussions et portée d'interaction avec la mamie du rayon 1 (séance 118 ; choix 1A, 2A, 3A).
// Logique pure, sans page web ni Math.random : testée sous Node dans tests/unit/mamieTalk.test.js.

import { isWalkable } from './walkmask.js';

const DEPTH_RATIO = 0.72; // portée en profondeur (part de talkRange : assez confortable pour parler devant l'étagère sans déclencher le scan)
const APPROACH_GAP = 1.35; // marge par rapport à son empreinte pour s'arrêter juste à portée

export function createMamieTalk() {
  return {
    met: false, // première rencontre (avec 2 choix de réponse) déjà jouée
    chariotSaid: false, // remarque dédiée au chariot déjà dite
    lineIndex: 0, // prochaine remarque variée dans lines[]
    talkCount: 0, // nombre total de discussions lancées
  };
}

// Le héros est-il assez proche de la mamie pour engager la discussion ?
export function nearMamie(mamiePos, walker, talkRange) {
  if (!mamiePos || !walker || talkRange <= 0) return false;
  const rx = talkRange;
  const rz = Math.max(40, talkRange * DEPTH_RATIO);
  const dx = (walker.x - mamiePos.x) / rx;
  const dz = (walker.z - mamiePos.z) / rz;
  return dx * dx + dz * dz <= 1;
}

// Bouton d'action près de la mamie : 'parler' ou '' (trop loin).
export function mamieAction(mamiePos, walker, talkRange) {
  return nearMamie(mamiePos, walker, talkRange) ? 'parler' : '';
}

// Point praticable juste à côté de la mamie pour le double toucher / double clic quand le héros est loin.
export function mamieApproachPoint(mamiePos, walker, rx, rz, mask, out = { x: 0, z: 0 }) {
  const dx = walker.x - mamiePos.x;
  const side = dx < 0 ? -1 : 1;
  const stepX = Math.max(60, rx * APPROACH_GAP);
  const stepZ = Math.max(30, rz * APPROACH_GAP);
  const candidates = [
    [mamiePos.x + side * stepX, mamiePos.z],
    [mamiePos.x - side * stepX, mamiePos.z],
    [mamiePos.x, mamiePos.z - stepZ],
    [mamiePos.x, mamiePos.z + stepZ],
    [mamiePos.x + side * stepX, mamiePos.z - stepZ],
    [mamiePos.x - side * stepX, mamiePos.z - stepZ],
  ];
  for (const [cx, cz] of candidates) {
    if (!mask || isWalkable(mask, cx, cz)) {
      out.x = cx;
      out.z = cz;
      return out;
    }
  }
  out.x = mamiePos.x;
  out.z = mamiePos.z;
  return out;
}

// Choisit la prochaine réplique de la mamie (choix 1A + 3A) :
//  1) première rencontre : texte d'accroche + 2 choix de réponse ;
//  2) si le héros a le chariot et qu'elle ne l'a pas encore remarqué : remarque dédiée au chariot ;
//  3) sinon : remarques variées qui tournent sans jamais répéter deux fois la même d'affilée.
export function talkToMamie(state, data, { hasChariot = false } = {}) {
  if (!data) return null;
  state.talkCount++;
  if (!state.met && data.first) {
    state.met = true;
    return {
      kind: 'first',
      text: data.first.text,
      choices: data.first.choices?.map((c) => ({ text: c.text, reply: c.reply })) ?? null,
    };
  }
  if (hasChariot && !state.chariotSaid && data.chariot) {
    state.chariotSaid = true;
    return { kind: 'chariot', text: data.chariot, choices: null };
  }
  const pool = data.lines ?? [];
  if (!pool.length) return null;
  const text = pool[state.lineIndex % pool.length];
  state.lineIndex = (state.lineIndex + 1) % pool.length;
  return { kind: 'chat', text, choices: null };
}
