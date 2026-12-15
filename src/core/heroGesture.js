// Geste provisoire du héros pendant le combat (choix 2A de l'auteur, 15/12/2026) : quand il attaque, il s'élance vers
// la Cliente puis revient ; quand il pare, il recule d'un pas puis revient. [TEMP] en attendant ses vraies animations.
// Logique pure (temps de jeu) : renvoie seulement de combien il est déplacé, l'affichage n'anime que sa position.

export const GESTURE_TIME = { attaque: 0.55, parade: 0.4 }; // durée de chaque geste (s)

export function createGesture() {
  return { kind: '', t: 0 };
}

export function startGesture(g, kind) {
  if (!GESTURE_TIME[kind]) return;
  g.kind = kind;
  g.t = 0;
}

export function stepGesture(g, sec) {
  if (!g.kind) return;
  g.t += sec;
  if (g.t >= GESTURE_TIME[g.kind]) g.kind = '';
}

// Déplacement du moment, en fraction de l'élan (attaque : vers elle, > 0) ou du pas en arrière (parade : < 0).
// Attaque : il part vite (35 % du temps), reste un instant, revient. Parade : recul rapide (30 %), puis retour.
export function gestureAmount(g) {
  if (!g.kind) return 0;
  const s = Math.min(1, g.t / GESTURE_TIME[g.kind]);
  const ease = (x) => 1 - (1 - x) * (1 - x);
  if (g.kind === 'attaque') return s < 0.35 ? ease(s / 0.35) : s < 0.55 ? 1 : 1 - ease((s - 0.55) / 0.45);
  return -(s < 0.3 ? ease(s / 0.3) : 1 - ease((s - 0.3) / 0.7));
}
