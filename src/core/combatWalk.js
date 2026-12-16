// Déplacements du combat dans le lieu (choix 3A et 4A de l'auteur, 16/12/2026) : la Cliente marche jusqu'au héros
// pendant qu'il peut parer (son temps de marche est le temps pour parer : on peut parer jusqu'au dernier moment),
// porte son coup, puis revient à sa place ; le héros court jusqu'à elle pour attaquer et revient au bilan.
// Logique pure (temps de jeu) : un trajet va de 0 (sa place) à 1 (au contact) ; l'affichage n'anime que la position.

export const WALK_WAIT = 0.97; // sans chrono, elle attend ici, juste avant de frapper
export const WALK_NEAR = 0.92; // entre deux coups, elle recule d'un petit pas (elle reste devant lui)
export const STRIKE_TIME = 0.1; // le coup part (s)
export const BACK_TIME = 0.3; // elle se remet en garde après un coup (s)
export const RUN_TIME = 0.4; // le héros court jusqu'à elle (s)
export const RETURN_TIME = 0.5; // il revient à sa place, elle aussi (s)

export function createWalk() {
  return { p: 0, to: 0, speed: 0, then: null };
}

// Va jusqu'à `to` en `time` secondes (0 : aussitôt) ; then : [to, time] du trajet suivant, enchaîné à l'arrivée.
export function walkTo(w, to, time, then = null) {
  w.to = to;
  w.then = then;
  if (time > 0) w.speed = Math.abs(to - w.p) / time;
  else w.p = to;
}

// Fait avancer le trajet de sec secondes ; renvoie la position (0 à 1).
export function stepWalk(w, sec) {
  if (w.p === w.to) {
    if (!w.then) return w.p;
    const [to, time] = w.then;
    walkTo(w, to, time);
  }
  const d = w.speed * sec;
  w.p = w.p < w.to ? Math.min(w.to, w.p + d) : Math.max(w.to, w.p - d);
  return w.p;
}

// Le trajet est-il en mouvement vers l'avant (le héros court : ses jambes bougent) ?
export const goingForward = (w) => w.to > w.p;

// Le coup est porté : elle va au contact, puis se remet en garde un peu en retrait.
export function strike(w) {
  walkTo(w, 1, STRIKE_TIME, [WALK_NEAR, BACK_TIME]);
}
