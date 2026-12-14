// La machine à états unique du jeu.
// Son, déplacements, affichage et interface lisent cet état ; une nouvelle fenêtre
// déclare un état ici plutôt que d'ajouter une condition ailleurs.

export const TRANSITIONS = {
  loading: ['title', 'play'],
  title: ['play', 'menu', 'options', 'intro'], // écran titre : Commencer, Options
  intro: ['play'], // texte d'introduction (noir et blanc), puis la partie
  options: ['title', 'pause'], // options du joueur (depuis l'écran titre, ou la pause en jeu)
  play: ['pause', 'menu', 'panier', 'transition', 'combat'],
  transition: ['play', 'erreur'], // changement de lieu : fondu au noir, rien ne bouge
  erreur: ['play'], // un lieu n'a pas pu être chargé, même le lieu de départ : écran « Réessayer »
  panier: ['play'], // écran du Panier (les cartes obtenues)
  combat: ['play', 'menu'], // combat de cartes (prototype B) : on n'en sort qu'à la fin (victoire ou défaite) ; le menu des développeurs s'ouvre par-dessus
  pause: ['play', 'menu', 'options'],
  menu: ['play', 'pause', 'bench', 'title', 'combat'], // retour au combat laissé ouvert dessous
  bench: ['play'], // banc d'essai : le personnage se déplace tout seul, on mesure
};

export function createStateMachine(initial = 'loading') {
  let current = initial;
  let previous = null;
  const listeners = [];

  return {
    get: () => current,
    is: (name) => current === name,
    can: (name) => TRANSITIONS[current]?.includes(name) ?? false,
    go(name) {
      if (!(TRANSITIONS[current]?.includes(name))) return false;
      previous = current;
      current = name;
      for (const fn of listeners) fn(current, previous);
      return true;
    },
    // Revenir à l'état d'avant (par exemple en fermant le menu).
    back() {
      return previous ? this.go(previous) : false;
    },
    onChange(fn) {
      listeners.push(fn);
    },
  };
}
