// Combat dans le lieu (séance 121 ; point 7 de docs/COMBAT_PROPOSITION.md, choix 1A 2A 3A 8A de l'auteur) : l'écran
// du combat devient transparent par-dessus le décor ; la Cliente [TEMP] (son dessin, ses bulles, ses chiffres) est
// posée sur sa place dans le lieu ; au début, la caméra glisse (classe « entering »), puis les cartes montent et sa
// barre descend (transitions CSS de style.css). Aussi : la taille des cartes (réglages ⚙). Rien n'est créé ici.
// Choix 3A de l'auteur (16/12) : pendant son attaque, elle marche jusqu'au héros (elle grandit en approchant) ; son temps
// de marche est le temps pour parer (core/combatClock.js) ; au coup, l'écran tremble ; puis elle revient (core/combatWalk.js).
// scene() : la Cliente à l'écran ({ x, foot, h } en pixels de la page : milieu, bas des pieds, hauteur ; to : { x, foot, k }
// là où elle s'arrête près du héros, k : sa taille là-bas), ou null (écran à part) ; cardScale() : { pc, phone, values }
// (values : où sont écrites les valeurs des cartes) ; reduceMotion() : ni glissade, ni marche, ni tremblement ; clock() : réglages du chrono.

import { clockGoal } from '../core/combatClock.js';
import { createWalk, walkTo, stepWalk, strike, WALK_WAIT, RETURN_TIME } from '../core/combatWalk.js';

export { RUN_TIME } from '../core/combatWalk.js';
const ZOOM = 0.06; // petit zoom de plus sur elle quand elle arrive (3A)

const SAY_TIME = (text) => 1.2 + 0.045 * text.length; // temps de lecture d'une réplique (s), × réglage « vitesse »

export function createCombatScene(box, { scene, cardScale, reduceMotion, clock = () => ({ on: false }), pace = () => 1 }) {
  const arena = box.querySelector('.combat-arena');
  const foe = box.querySelector('.combat-foe');
  const gameEl = document.getElementById('game');
  const heroHit = box.querySelector('.combat-herohit');
  let entry = 0; // temps restant de la glissade de la caméra (s)
  let at = null; // sa place à l'écran (lue une fois par placement)
  const walk = createWalk();
  let walkKey = ''; // le coup dont elle a commencé la marche
  let shownP = 0; // position déjà écrite dans la page
  let quake = 0;
  const sayEl = { enemy: box.querySelector('.say-enemy'), hero: box.querySelector('.say-hero') };
  let lines = []; // répliques du début du combat (choix 3A : elle a l'air pressée, il faut rester sur ses gardes)
  let sayAt = -1; // réplique montrée (-1 : aucune)
  let sayLeft = 0;

  // Montre la réplique i (ou plus rien) ; renvoie false quand il n'y en a plus.
  function say(i) {
    if (sayAt >= 0) sayEl[lines[sayAt].who].hidden = true;
    sayAt = i < lines.length ? i : -1;
    if (sayAt < 0) return void box.classList.remove('talking'), false;
    const { who, text } = lines[sayAt];
    sayEl[who].textContent = text;
    sayEl[who].hidden = false;
    sayLeft = SAY_TIME(text) * pace();
    box.classList.add('talking'); // les cartes attendent la fin des répliques
    return true;
  }

  // On lit la place (scene) avant d'écrire les styles ; rien n'est relu ensuite.
  function place() {
    at = scene();
    box.classList.toggle('in-place', !!at);
    if (!at) {
      arena.removeAttribute('style');
      foe.removeAttribute('style');
      return;
    }
    arena.style.left = `${Math.round(at.x)}px`;
    arena.style.bottom = `${Math.round(window.innerHeight - at.foot)}px`;
    foe.style.height = `${Math.round(at.h)}px`;
    sayEl.hero.style.left = `${Math.round(at.hero.x)}px`;
    sayEl.hero.style.top = `${Math.round(at.hero.top)}px`;
    // Le héros est dessiné dans le décor : une zone invisible sur lui reçoit le double appui pour se viser (16/12).
    Object.assign(heroHit.style, { left: `${Math.round(at.hero.x)}px`, top: `${Math.round(at.hero.top)}px`, height: `${Math.round(at.hero.foot - at.hero.top)}px` });
    shownP = -1; // la position est à réécrire
  }

  // Écrit sa position sur le trajet (0 : sa place ; 1 : au contact), seulement quand elle change.
  function showWalk(p) {
    if (p === shownP || !at) return;
    shownP = p;
    arena.classList.toggle('walking', p > 0);
    if (p <= 0) return void arena.style.removeProperty('transform');
    const k = (1 + (at.to.k - 1) * p) * (1 + ZOOM * p);
    arena.style.transform = `translateX(-50%) translate(${((at.to.x - at.x) * p).toFixed(1)}px, ${((at.to.foot - at.foot) * p).toFixed(1)}px) scale(${k.toFixed(3)})`;
  }

  return {
    get inPlace() {
      return box.classList.contains('in-place');
    },
    get entering() {
      return entry > 0 || sayAt >= 0;
    },
    // Début d'un combat ; entryTime : durée de la glissade de la caméra avant que l'interface n'arrive (s) ;
    // intro : les répliques à dire ensuite ({ who: 'enemy' | 'hero', text }), seulement dans le lieu.
    start(entryTime, intro = []) {
      const k = cardScale();
      box.style.setProperty('--card-k', String(k.pc));
      box.style.setProperty('--card-k-phone', String(k.phone));
      box.classList.toggle('vals-bas', k.values !== 'haut'); // valeurs des cartes en bas (version C, séance 122)
      box.classList.toggle('vals-bulle', k.values === 'bulle' || k.values === 'cachees'); // pas de chiffre sur la carte (15/12) : le dessin de sa sorte et ses effets (17/12)
      box.classList.toggle('vals-cachees', k.values === 'cachees'); // valeurs nulle part, pas même dans la bulle (17/12)
      place();
      walkTo(walk, 0, 0);
      walkKey = '';
      showWalk(0);
      entry = this.inPlace && !reduceMotion() ? entryTime : 0;
      say(-1);
      lines = this.inPlace ? intro : [];
      if (entry <= 0) say(0);
      box.classList.toggle('entering', entry > 0);
    },
    // Un appui pendant les répliques : la suivante tout de suite.
    skipSay() {
      if (sayAt >= 0) sayLeft = 0;
    },
    relayout: place, // la fenêtre a changé de taille : la Cliente suit le décor
    // Chaque image : renvoie true quand la glissade vient de finir (l'interface arrive alors).
    step(sec) {
      if (entry > 0) {
        if ((entry -= sec) > 0) return false;
        entry = 0;
        box.classList.remove('entering'); // elle apparaît
        if (say(0)) return false; // la caméra est arrivée : ils se parlent d'abord
      } else if (sayAt >= 0 && ((sayLeft -= sec) > 0 || say(sayAt + 1))) return false;
      box.classList.remove('entering');
      return true;
    },
    // Chaque image du combat : run, l'écran attend que le joueur pare ; turn, le tour que l'écran montre.
    // Elle marche vers lui pendant le temps pour parer (elle s'arrête juste avant si le chrono est coupé),
    // reste devant lui pendant le bilan, et revient à sa place quand c'est de nouveau à lui.
    foeStep(c, sec, run, turn) {
      if (!at || reduceMotion()) return showWalk(0);
      const goal = turn === 'enemy' && c.phase === 'defend' ? clockGoal(c, { ...clock(), on: true }) : null;
      if (goal && run && goal.key !== walkKey) {
        walkKey = goal.key;
        walkTo(walk, WALK_WAIT, goal.time); // elle arrive au moment où le chrono finit : on peut parer jusque-là
      } else if (turn !== 'enemy' && walk.to > 0 && !walk.then && walk.p === walk.to) walkTo(walk, 0, RETURN_TIME); // son attaque est finie (après le bilan)
      showWalk(stepWalk(walk, sec));
    },
    // Le coup part : elle va au contact ; hurt : il fait mal, l'écran tremble.
    strike(hurt) {
      if (!at || reduceMotion()) return;
      strike(walk);
      if (!hurt) return;
      quake = 1 - quake;
      for (const el of [gameEl, arena]) for (const r of [0, 1]) el?.classList.toggle(`quake-${r}`, quake === r);
    },
  };
}
