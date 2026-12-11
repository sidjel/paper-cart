// Écran de combat (prototype B, étape B1) : la Cliente pressée en haut, le héros et sa main en bas.
// Construit une fois au chargement, rempli à chaque action (rien n'est créé en jeu). La logique est dans
// core/combat.js ; ici, on affiche l'état et les événements, et on transmet les choix du joueur.
// Les événements se montrent un par un (chiffre qui saute, phrase), au rythme des images du jeu
// (update), sans minuterie ; un toucher ou l'action les fait défiler d'un coup.
// Commandes : doigt et souris (toucher une carte, un bouton) ; clavier et manette : gauche / droite
// pour choisir, haut / bas pour passer des cartes aux boutons, action pour jouer, retour pour annuler.

import { cardShell, fillCard } from './cards.js';
import { canPlay, play, endTurn, pass, defend, anyPlayable, takeEvents } from '../core/combat.js';

const MAX_HAND = 5; // main la plus grande permise par les réglages
const MAX_PLAYED = 4;
const MAX_HITS = 5;
const KIND = { arme: 'Arme', lancer: 'Lancer', soin: 'Soin', armure: 'Armure' };
// Durée d'affichage de chaque événement (s) ; 0 : aucun arrêt.
const PACE = { degats: 0.8, empoisonne: 0.7, soin: 0.8, passe: 0.6, poison: 0.7, melange: 1.3, attaque: 0.9, coup: 0.6 };
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
// [TEMP] Silhouette provisoire de la Cliente pressée (papier découpé), en attendant le dessin de l'auteur.
const FOE_SVG = `<svg viewBox="0 0 120 160" aria-hidden="true">
  <ellipse cx="60" cy="154" rx="40" ry="5" fill="rgb(61 53 42 / 0.2)"/>
  <path d="M32 152 L40 70 Q60 60 80 70 L88 152 Z" fill="#8a5a6b" stroke="#3d352a" stroke-width="3"/>
  <circle cx="60" cy="44" r="20" fill="#e8cfae" stroke="#3d352a" stroke-width="3"/>
  <path d="M40 40 Q42 18 60 20 Q80 18 82 42 Q76 30 60 32 Q46 30 40 40 Z" fill="#6b5a4a" stroke="#3d352a" stroke-width="2"/>
  <path d="M50 46 L56 48 M64 48 L70 46" stroke="#3d352a" stroke-width="3" stroke-linecap="round"/>
  <path d="M54 58 Q60 54 66 58" fill="none" stroke="#3d352a" stroke-width="3" stroke-linecap="round"/>
  <path d="M86 92 L106 100 L102 136 L80 132 Z" fill="#d9a441" stroke="#3d352a" stroke-width="3"/>
  <path d="M88 96 Q94 78 102 98" fill="none" stroke="#3d352a" stroke-width="3"/>
</svg>`;

// create() : un nouveau combat (core/combat.js) ; imageUrl(produit) : son image ; onExit() : retour au rayon ;
// reduceMotion() : l'option « réduire les animations » (pas de secousse ni de chiffre qui saute).
export function createCombatUi(root, { create, imageUrl, imageIds = [], onExit, reduceMotion = () => false }) {
  const box = document.createElement('div');
  box.className = 'combat panel';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Combat');
  box.innerHTML = `
    <div class="combat-top">
      <div class="combat-who combat-enemy">
        <div class="combat-name"></div>
        <div class="combat-bar"><span class="combat-fill"></span><span class="combat-hp"></span></div>
        <div class="combat-poison"></div>
      </div>
      <div class="combat-intent"><span class="combat-intent-label"></span><span class="combat-pips">${'<i></i>'.repeat(MAX_HITS)}</span></div>
    </div>
    <div class="combat-mid">
      <div class="combat-foe">${FOE_SVG}<span class="combat-pop"></span></div>
      <p class="combat-log" aria-live="polite"></p>
      <p class="combat-prompt"></p>
      <div class="combat-played"></div>
    </div>
    <div class="combat-bottom">
      <div class="combat-side">
        <div class="combat-who combat-hero">
          <div class="combat-name">Toi</div>
          <div class="combat-bar"><span class="combat-fill"></span><span class="combat-hp"></span></div>
          <span class="combat-pop"></span>
        </div>
        <div class="combat-deck"></div>
      </div>
      <div class="combat-hand"></div>
      <div class="combat-buttons">
        <button class="primary" data-b="end"></button>
        <button data-b="pass">Passe</button>
        <button class="primary" data-b="passOk"></button>
        <button data-b="cancel">Annuler</button>
        <button class="primary" data-b="noDef">Encaisser</button>
        <button class="primary" data-b="again"></button>
        <button data-b="leave">Retour au rayon</button>
      </div>
    </div>`;
  root.appendChild(box);
  const $ = (s) => box.querySelector(s);
  const enemyEl = $('.combat-enemy');
  const foeEl = $('.combat-foe');
  const heroEl = $('.combat-hero');
  const logEl = $('.combat-log');
  const pips = [...box.querySelectorAll('.combat-pips i')];
  const btn = Object.fromEntries([...box.querySelectorAll('[data-b]')].map((b) => [b.dataset.b, b]));

  // Cartes de la main (boutons) et cartes jouées ce tour (petites), préparées une fois.
  const handEls = [];
  for (let i = 0; i < MAX_HAND; i++) {
    const b = document.createElement('button');
    b.className = 'combat-slot';
    b.dataset.slot = String(i);
    const card = cardShell();
    b.appendChild(card);
    $('.combat-hand').appendChild(b);
    b.addEventListener('click', () => pressSlot(i));
    handEls.push({ b, card });
  }
  const playedEls = [];
  for (let i = 0; i < MAX_PLAYED; i++) {
    const card = cardShell();
    $('.combat-played').appendChild(card);
    playedEls.push(card);
  }
  // Images des cartes décodées d'avance (rien n'apparaît « à froid »).
  const warm = imageIds.map((id) => {
    const im = new Image();
    im.src = imageUrl(id);
    im.decode?.().catch(() => {});
    return im;
  });

  let c = null;
  let passMode = false;
  const passPick = new Set();
  let shown = []; // cartes jouées affichées (elles restent visibles pendant leur effet)
  let lastType = ''; // dernier événement montré
  let pop = 0; // alterne deux animations pour les relancer sans relire la page
  const queue = []; // événements pas encore montrés
  let wait = 0; // temps restant pour l'événement montré (s)
  const view = { enemy: 0, hero: 0 }; // PV affichés pendant que les événements défilent
  const busy = () => wait > 0 || queue.length > 0;

  function fill(el, card, extra = '') {
    const props = [KIND[card.kind]];
    if (card.poison) props.push(`Poison ${card.poison}`);
    fillCard(el, { name: card.name, power: card.value, stage: card.stage, properties: props }, card.product ? imageUrl(card.product) : '', ` card-combat kind-${card.kind}${extra}`);
    el.querySelector('.card-img').style.visibility = card.product ? '' : 'hidden'; // même hauteur sans image
  }

  function setBar(el, hp, max) {
    el.querySelector('.combat-fill').style.transform = `scaleX(${Math.max(0, hp / max)})`;
    el.querySelector('.combat-hp').textContent = `${hp} / ${max} PV`;
  }

  function popOn(el, text, kind) {
    const p = el.querySelector('.combat-pop');
    p.textContent = text;
    pop = 1 - pop;
    p.className = `combat-pop ${kind} run-${pop}`;
    el.classList.toggle('shake-0', kind === 'hurt' && pop === 0);
    el.classList.toggle('shake-1', kind === 'hurt' && pop === 1);
  }

  // Un événement de la logique devient une phrase et un chiffre qui saute ; renvoie sa durée.
  function showOne(e) {
    let line = '';
    if (e.type === 'joue') {
      if (lastType !== 'joue') shown = []; // 1re carte du tour : on oublie la parade d'avant
      shown.push(e.card);
    }
    else if (e.type === 'degats') {
      view.enemy = Math.max(0, view.enemy - e.amount);
      popOn(foeEl, `−${e.amount}`, 'hurt');
      line = `Tu infliges ${e.amount} dégâts !`;
    } else if (e.type === 'empoisonne') line = `Empoisonnée : ${e.amount} par tour, pendant 3 tours.`;
    else if (e.type === 'soin') {
      view.hero += e.amount;
      popOn(heroEl, `+${e.amount}`, 'heal');
      line = `Tu récupères ${e.amount} PV.`;
    } else if (e.type === 'passe') line = `Passe : ${plural(e.count, 'carte')} jetée${e.count > 1 ? 's' : ''}, autant de piochée${e.count > 1 ? 's' : ''}.`;
    else if (e.type === 'poison') {
      view.enemy = Math.max(0, view.enemy - e.amount);
      popOn(foeEl, `−${e.amount}`, 'hurt');
      line = `Le poison lui fait ${e.amount} dégâts.`;
    } else if (e.type === 'melange') line = 'Ton panier est vide : tu remélanges tes cartes (tour perdu).';
    else if (e.type === 'attaque') {
      shown = [];
      line = `${c.enemy.name} : ${e.name} (${plural(e.hits, 'coup')}) !`;
    } else if (e.type === 'coup') {
      shown = e.card ? [e.card] : [];
      view.hero = Math.max(0, view.hero - e.amount);
      popOn(heroEl, e.amount ? `−${e.amount}` : 'Paré !', e.amount ? 'hurt' : 'heal');
      line = e.card ? `Coup de ${e.strength} : ${e.card.name} en pare ${e.parried}, tu perds ${e.amount} PV.` : `Coup de ${e.strength} : tu perds ${e.amount} PV.`;
    } else if (e.type === 'victoire') line = `Victoire ! ${c.enemy.name} s'enfuit vers les caisses.`;
    else if (e.type === 'defaite') line = 'Tu tombes dans les pommes au milieu du rayon…';
    if (line) logEl.textContent = line;
    lastType = e.type;
    return PACE[e.type] ?? 0;
  }

  // Montre les événements en attente jusqu'au prochain qui demande un arrêt.
  function next() {
    while (queue.length) {
      const d = showOne(queue.shift());
      if (d > 0) {
        wait = d;
        return;
      }
    }
    wait = 0;
  }

  function prompt() {
    if (busy()) return '';
    if (c.phase === 'won') return 'Le rayon est à toi.';
    if (c.phase === 'lost') return 'On recommence ?';
    if (c.phase === 'defend') return `Coup ${c.hit + 1} sur ${c.intent.hits.length} : pare avec une Armure, ou encaisse.`;
    if (passMode) return 'Passe : choisis les cartes à jeter, puis valide.';
    if (!c.played.length) return anyPlayable(c) ? `Ton tour : attaque ou soigne-toi (jusqu'à ${c.perTurn} cartes).` : 'Aucune carte jouable : fais une Passe.';
    const left = c.perTurn - c.played.length;
    return anyPlayable(c) ? `Encore ${plural(left, 'carte')} possible${left > 1 ? 's' : ''}, ou valide.` : 'Valide ton tour.';
  }

  // Après une action du joueur : les nouveaux événements entrent dans la file, puis on redessine.
  function refresh() {
    queue.push(...takeEvents(c));
    if (!wait) next();
    render();
  }

  function render() {
    box.classList.toggle('calm', reduceMotion()); // option « réduire les animations »
    const b = busy();
    if (!b) {
      view.enemy = c.enemy.hp;
      view.hero = c.hero.hp;
    }
    box.classList.toggle('busy', b);
    enemyEl.querySelector('.combat-name').textContent = c.enemy.name;
    setBar(enemyEl, view.enemy, c.enemy.max);
    setBar(heroEl, view.hero, c.hero.max);
    const poison = c.enemy.poisons.reduce((s, p) => s + p.amount, 0);
    $('.combat-poison').textContent = poison ? `Poison : ${poison} par tour` : '';
    // Coups préparés : on voit leur nombre (pas leur force) ; en défense, ceux déjà portés pâlissent.
    const hits = c.intent.hits.length;
    $('.combat-intent-label').textContent = c.phase === 'defend' ? 'Elle frappe :' : 'Elle prépare :';
    pips.forEach((p, i) => {
      p.hidden = i >= hits;
      p.classList.toggle('done', c.phase === 'defend' && i < c.hit);
      p.classList.toggle('now', c.phase === 'defend' && i === c.hit);
    });
    const over = c.phase === 'won' || c.phase === 'lost';
    $('.combat-intent').hidden = over;
    foeEl.classList.toggle('beaten', c.phase === 'won' && !b);
    $('.combat-deck').textContent = `Panier : ${plural(c.deck.length, 'carte')}`;
    $('.combat-prompt').textContent = prompt();
    const list = b ? shown : c.played.length ? c.played : shown;
    playedEls.forEach((el, i) => {
      el.hidden = i >= list.length;
      if (list[i]) fill(el, list[i], ' card-played');
    });
    handEls.forEach(({ b: slot, card }, i) => {
      const k = c.hand[i];
      slot.hidden = i >= c.handSize;
      slot.classList.toggle('empty', !k);
      card.hidden = !k;
      if (k) fill(card, k, passPick.has(i) ? ' picked' : '');
      // Pendant le défilement, les cartes restent actives : un toucher dessus fait défiler (et rien d'autre).
      slot.disabled = over || !k || (passMode ? false : !canPlay(c, i));
    });
    const hero = c.phase === 'hero' && !b;
    btn.end.hidden = !hero || passMode || !c.played.length;
    btn.end.textContent = c.mode === 'soin' ? 'Se soigner' : 'Frapper !';
    btn.pass.hidden = !hero || passMode || c.played.length > 0;
    btn.passOk.hidden = btn.cancel.hidden = !passMode || b;
    btn.passOk.textContent = `Jeter ${passPick.size || ''}`.trim();
    btn.passOk.disabled = !passPick.size;
    btn.noDef.hidden = c.phase !== 'defend' || b;
    btn.again.hidden = btn.leave.hidden = !over || b;
    btn.again.textContent = c.phase === 'won' ? 'Rejouer' : 'Recommencer';
    keepFocus();
  }

  // La sélection reste sur un élément visible et actif (jamais sur un élément caché ou grisé).
  const focusables = () => [...handEls.map((h) => h.b), ...Object.values(btn)].filter((b) => !b.hidden && !b.disabled);
  function keepFocus() {
    const list = focusables();
    if (list.includes(document.activeElement)) return;
    const cards = list.filter((b) => b.dataset.slot);
    if (list.length) (cards[0] ?? list[0]).focus({ preventScroll: true });
    else box.focus({ preventScroll: true }); // pendant le défilement : rien à choisir
  }
  box.tabIndex = -1;

  // Faire défiler d'un coup les événements en attente.
  function skip() {
    if (!busy()) return false;
    while (busy()) {
      wait = 0;
      next();
    }
    render();
    return true;
  }
  // Un geste = une action : le toucher (ou Entrée sur un bouton) qui fait défiler ne joue pas aussi la
  // carte ou le bouton qui redevient actif.
  let swallow = false;
  box.addEventListener('pointerdown', () => {
    swallow = skip();
  });
  box.addEventListener(
    'click',
    (e) => {
      if (!swallow && !skip()) return;
      swallow = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );

  function pressSlot(i) {
    if (!c || busy()) return;
    if (passMode) {
      if (passPick.has(i)) passPick.delete(i);
      else if (c.hand[i]) passPick.add(i);
    } else if (c.phase === 'defend') defend(c, i);
    else play(c, i);
    refresh();
  }

  btn.end.addEventListener('click', () => {
    endTurn(c);
    refresh();
  });
  btn.pass.addEventListener('click', () => {
    passMode = true;
    passPick.clear();
    render();
  });
  btn.passOk.addEventListener('click', () => {
    passMode = false;
    pass(c, [...passPick]);
    passPick.clear();
    refresh();
  });
  btn.cancel.addEventListener('click', () => cancelPass());
  btn.noDef.addEventListener('click', () => {
    defend(c, null);
    refresh();
  });
  btn.again.addEventListener('click', () => start());
  btn.leave.addEventListener('click', () => onExit());

  function cancelPass() {
    passMode = false;
    passPick.clear();
    render();
  }

  function start() {
    c = create();
    passMode = false;
    passPick.clear();
    shown = [];
    lastType = '';
    queue.length = 0;
    wait = 0;
    logEl.textContent = `${c.enemy.name} te barre la route !`;
    box.hidden = false;
    render();
    // La 1re carte jouable est mise en avant (clavier, manette).
    focusables().find((b) => b.dataset.slot)?.focus({ preventScroll: true });
  }

  return {
    start,
    close() {
      box.hidden = true;
      c = null;
    },
    get open() {
      return !box.hidden;
    },
    // Chaque image du jeu : fait avancer le défilement des événements.
    update(sec) {
      if (!c || wait <= 0) return;
      wait -= sec;
      if (wait > 0) return;
      wait = 0;
      next();
      render();
    },
    // Gauche / droite : élément précédent ou suivant ; haut / bas : des cartes aux boutons et retour.
    move(dir, vertical = false) {
      const list = focusables();
      if (!list.length) return;
      const at = list.indexOf(document.activeElement);
      let next;
      if (vertical) {
        const cards = list.filter((b) => b.dataset.slot);
        const buttons = list.filter((b) => !b.dataset.slot);
        const inCards = at >= 0 && list[at].dataset.slot;
        next = (inCards ? buttons[0] : cards[0]) ?? list[0];
      } else next = list[(at + dir + list.length) % list.length] ?? list[0];
      next.focus({ preventScroll: true });
    },
    // Action (Entrée, A) : fait défiler les événements, sinon l'élément mis en avant.
    press() {
      if (skip()) return;
      const el = document.activeElement;
      if (focusables().includes(el)) el.click();
      else keepFocus();
    },
    // Retour (Échap, B) : annule la Passe en cours ; sinon rien (on ne fuit pas un combat).
    back() {
      if (passMode) cancelPass();
    },
    info: () =>
      c && {
        phase: c.phase,
        hero: c.hero.hp,
        enemy: c.enemy.hp,
        hand: c.hand.map((k) => k && { name: k.name, kind: k.kind, value: k.value }),
        played: c.played.length,
        hits: c.intent.hits.length,
        hit: c.hit,
        deck: c.deck.length,
        passMode,
        picked: passPick.size,
        busy: busy(),
        warm: warm.length,
      },
  };
}
