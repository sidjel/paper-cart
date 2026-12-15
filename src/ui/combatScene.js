// Combat dans le lieu (séance 121 ; point 7 de docs/COMBAT_PROPOSITION.md, choix 1A 2A 3A 8A de l'auteur) : l'écran
// du combat devient transparent par-dessus le décor ; la Cliente [TEMP] (son dessin, ses bulles, ses chiffres) est
// posée sur sa place dans le lieu ; au début, la caméra glisse (classe « entering »), puis les cartes montent et sa
// barre descend (transitions CSS de style.css). Aussi : la taille des cartes (réglages ⚙). Rien n'est créé ici.
// scene() : la Cliente à l'écran ({ x, foot, h } en pixels de la page : milieu, bas des pieds, hauteur), ou null
// (écran à part) ; cardScale() : { pc, phone, values } (values : où sont écrites les valeurs des cartes) ; reduceMotion() : pas de glissade.

export function createCombatScene(box, { scene, cardScale, reduceMotion }) {
  const arena = box.querySelector('.combat-arena');
  const foe = box.querySelector('.combat-foe');
  let entry = 0; // temps restant de la glissade de la caméra (s)

  // On lit la place (scene) avant d'écrire les styles ; rien n'est relu ensuite.
  function place() {
    const at = scene();
    box.classList.toggle('in-place', !!at);
    if (!at) {
      arena.removeAttribute('style');
      foe.removeAttribute('style');
      return;
    }
    arena.style.left = `${Math.round(at.x)}px`;
    arena.style.bottom = `${Math.round(window.innerHeight - at.foot)}px`;
    foe.style.height = `${Math.round(at.h)}px`;
  }

  return {
    get inPlace() {
      return box.classList.contains('in-place');
    },
    get entering() {
      return entry > 0;
    },
    // Début d'un combat ; entryTime : durée de la glissade de la caméra avant que l'interface n'arrive (s).
    start(entryTime) {
      const k = cardScale();
      box.style.setProperty('--card-k', String(k.pc));
      box.style.setProperty('--card-k-phone', String(k.phone));
      box.classList.toggle('vals-bas', k.values !== 'haut'); // valeurs des cartes en bas (version C, séance 122)
      box.classList.toggle('vals-bulle', k.values === 'bulle'); // valeurs dans la bulle seulement (choix de l'auteur, 15/12) : la carte garde ses icônes d'effet
      place();
      entry = this.inPlace && !reduceMotion() ? entryTime : 0;
      box.classList.toggle('entering', entry > 0);
    },
    relayout: place, // la fenêtre a changé de taille : la Cliente suit le décor
    // Chaque image : renvoie true quand la glissade vient de finir (l'interface arrive alors).
    step(sec) {
      if (entry <= 0 || (entry -= sec) > 0) return false;
      entry = 0;
      box.classList.remove('entering');
      return true;
    },
  };
}
