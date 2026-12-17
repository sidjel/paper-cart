// Écran de combat (prototype B, étape B1) : la Cliente pressée en haut, le héros et sa main en bas. Comme dans
// Baten Kaitos 1 (choix de l'auteur, séance 120) : chaque carte agit dès qu'on la choisit ; pendant qu'elle agit,
// on peut déjà choisir la suivante. Le centre (cartes du combo, compteur, bilan, pile) : combatStage.js.
// Construit une fois au chargement, rempli à chaque action (rien n'est créé en jeu). La logique est dans
// core/combat.js ; ici, on affiche l'état et les événements, et on transmet les choix du joueur.
// Les événements se montrent un par un (chiffre qui saute, phrase), au rythme des images du jeu
// (update), sans minuterie ; un toucher ou l'action les fait défiler d'un coup.
// Commandes : doigt et souris (toucher une carte, un bouton) ; clavier et manette : gauche / droite
// pour choisir, haut / bas pour passer des cartes aux boutons, action pour jouer, retour pour annuler.

import { createChrono } from './combatChrono.js';
import { canPlay, play, endTurn, pass, defend, takeEvents, whyNot, guardOf, chooseMode, unchoose, canChoose, sortsOf, setTarget, firstPick } from '../core/combat.js';
import { promptText, extraEvent, showAim } from './combatText.js';
import { backOf, showRows, onDouble, onSwipeUp } from './combatRows.js';
import { WHY, CURSOR_SVG, COMBAT_HTML, withCursor } from './combatInfo.js';
import { createBubble } from './combatBubble.js';
import { createCombatLog } from './combatLog.js';
import { createHistoryPanel } from './combatHistory.js';
import { createCombatStage, makeFill, faceOf, combatShell } from './combatStage.js';
import { createMotion } from './combatMotion.js';
import { createCombatScene, RUN_TIME } from './combatScene.js';
import { createCombatEffects } from './combatEffects.js';

const MAX_HAND = 5; // main la plus grande permise par les réglages
// Durée d'affichage de chaque événement (s), multipliée par le réglage « vitesse » ; 0 : aucun arrêt.
// Séance 120 : chaque carte et chaque coup de l'ennemi se montrent l'un après l'autre, plus lentement.
const PACE = { rate: 1, ivre: 1.2, degats: 0.9, empoisonne: 0.8, soin: 0.8, malade: 1.1, malaise: 1.1, passe: 0.7, poison: 1.6, melange: 1.3, attaque: 1.4, coup: 1.4, jetee: 0.7, prix: 1.3, soinElle: 0.9 };
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
// create() : un nouveau combat (core/combat.js) ; imageUrl(produit) : son image ; onExit() : retour au rayon ; reduceMotion() : l'option « réduire les animations » (pas de secousse ni de chiffre qui saute) ;
// sound(nom) : joue un bruitage du combat (audio/audio.js) ; pace() : durée des événements (× 1 par défaut) ; scene(), cardScale() : combat dans le lieu et taille des cartes (combatScene.js) ; clock() : réglages du chrono ; heroGesture(geste) : le héros s'élance ('attaque') ou recule ('parade').
export function createCombatUi(root, { create, imageUrl, imageIds = [], onExit, reduceMotion = () => false, sound = () => {}, pace = () => 1, turnIntro = () => 3, scene = () => null, cardScale = () => ({ pc: 1, phone: 1 }), clock: clockCfg = () => ({ on: false }), heroGesture = () => {}, look = () => ({ bubble: true, targetButton: true }), dev = false }) {
  const box = document.createElement('div');
  box.className = 'combat panel';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Combat');
  box.innerHTML = COMBAT_HTML;
  root.appendChild(box);
  const $ = (s) => box.querySelector(s);
  const enemyEl = $('.combat-enemy');
  const foeEl = $('.combat-foe');
  const heroEl = $('.combat-hero');
  const logEl = $('.combat-log');
  const poisonPop = $('.combat-poisonpop');
  const btn = Object.fromEntries([...box.querySelectorAll('[data-b]')].map((b) => [b.dataset.b, b]));
  const label = Object.fromEntries(Object.entries(btn).map(([k, b]) => [k, withCursor(b)])); // la petite main va aussi sur les boutons
  const log = createCombatLog();
  const history = createHistoryPanel(box, () => log.text());

  // Cartes de la main (boutons) et cartes jouées ce tour (petites), préparées une fois.
  const handEls = [];
  for (let i = 0; i < MAX_HAND; i++) {
    const b = document.createElement('button');
    b.className = 'combat-slot';
    b.dataset.slot = String(i);
    const card = combatShell();
    b.appendChild(card);
    b.insertAdjacentHTML('beforeend', CURSOR_SVG);
    $('.combat-hand').appendChild(b);
    b.addEventListener('click', () => pressSlot(i)), onSwipeUp(b, () => ((tapped = i), pressSlot(i))); // au doigt : glisser vers le haut la joue d'un geste (17/12)
    // Clavier, manette, souris : la description suit la carte mise en avant (au doigt : le 1er toucher).
    b.addEventListener('focus', () => {
      if (pointer === 'touch') return;
      select(i);
    });
    b.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || b.hidden || b.disabled) return;
      userPicked = true; // choisie par la souris : le jeu ne la remplace pas par une jouable (séance 122)
      b.focus({ preventScroll: true });
    });
    handEls.push({ b, card });
  }
  const fill = makeFill(imageUrl, (k) => guardOf(c, k), () => look()); // une Arme montre aussi sa parade d'urgence ; look : paliers
  const motion = createMotion(reduceMotion); // les cartes glissent (main → encoche, pioche → main)
  const stage = createCombatStage($('.combat-mid'), $('.combat-buttons'), fill, motion);
  box.appendChild($('.combat-chrono')); // le chrono en bas à gauche, comme le « Initial Time » de Baten Kaitos (choix 5b)
  stage.bilanEl.appendChild(btn.cont); // « Continuer » dans la fenêtre du bilan, au milieu de l'écran (suite 14)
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
  const queue = []; // événements pas encore montrés
  let wait = 0; // temps restant pour l'événement montré (s)
  const view = { enemy: 0, hero: 0, poison: 0, drunk: 0 }; // PV, poison et ivresse affichés pendant que les événements défilent
  let intro = 0; // « À toi ! » au milieu de l'écran : temps restant (s), le reste assombri (demande de l'auteur, suite 15)
  const place = createCombatScene(box, { scene, cardScale, reduceMotion, clock: clockCfg, pace }); // combat dans le lieu (choix 1A 2A)
  const busy = () => wait > 0 || queue.length > 0 || intro > 0 || place.entering;
  let sel = -1; // carte dont on lit la description (-1 : aucune)
  let pointer = ''; // appareil du dernier appui sur l'écran ('touch', 'mouse', 'pen')
  let tapped = -1; // au doigt : carte touchée une 1re fois (un 2e toucher la joue)
  let userPicked = false; // la carte mise en avant l'a été par le joueur (clavier, manette), pas par le jeu
  let turn = ''; // à qui c'est le tour, tel qu'on le montre : 'hero', 'enemy', 'won', 'lost'
  let turnRun = 0; // alterne deux animations de la bannière
  const turnEl = $('.combat-turn');
  const turnText = $('.combat-turn-text');
  const bubble = createBubble($('.combat-info'), () => box.classList.contains('vals-bulle') && !box.classList.contains('vals-cachees'), () => look());
  const introEl = $('.combat-intro');

  // Bannière de tour (choix 1A de l'auteur) : « À TOI ! » ou « LA CLIENTE ATTAQUE ! », le côté qui joue en lumière.
  function setTurn(who) {
    if (who === turn) return;
    turn = who;
    turnText.textContent = who === 'hero' ? 'À toi !' : who === 'enemy' ? c.enemy.banner : who === 'won' ? 'Victoire !' : 'Défaite…';
    turnRun = 1 - turnRun;
    turnEl.className = `combat-turn turn-${who} run-${turnRun}`;
    turnEl.hidden = who === 'hero'; // ton tour : « À toi ! » en grand au milieu de l'écran (suite 15) ; le sien : au-dessus d'elle
    if (who !== 'hero') $('.combat-arena').prepend(turnEl);
    if (who === 'hero') {
      intro = turnIntro();
      introEl.className = `combat-intro run-${turnRun}`;
      introEl.hidden = !intro;
    }
    box.classList.toggle('turn-hero', who === 'hero');
    box.classList.toggle('turn-enemy', who === 'enemy');
    sound({ hero: 'aToi', enemy: 'aElle', won: 'victoire', lost: 'defaite' }[who]);
  }

  // La marque de la carte mise en avant la suit aussitôt (séance 122) ; selOk : ni choix de la sorte, ni bilan, ni fin.
  let selOk = false;
  const select = (i) => {
    renderInfo((sel = i));
    handEls.forEach(({ b, card }, j) => b.classList.toggle('sel', selOk && j === sel && !card.hidden));
  };

  // Bulle au-dessus de la carte choisie (suite 15) : ses valeurs, et pourquoi elle est grisée.
  function renderInfo() {
    const k = sel >= 0 && look().bubble ? c?.hand[sel] : null; // bulle retirée (16/12), réactivable dans ⚙
    if (!k) return bubble.render({ k: null, on: false });
    const ahead = (turn === 'hero' && c.phase === 'defend') || (turn === 'enemy' && c.phase === 'hero'); // l'écran n'a pas encore montré ce tour
    const why = ahead ? null : whyNot(c, sel);
    let hint = why ? WHY[why] : '';
    if (!why && pointer === 'touch' && !passMode && !busy() && (c.phase === 'hero' || c.phase === 'defend')) hint = 'Touche encore ou glisse-la vers le haut.';
    if (!why && c.healFoe && c.phase === 'hero' && c.target === 'enemy' && !sortsOf(k).includes('attaque')) hint = `Attention : elle soignerait la Cliente. ${hint}`.trim(); // 3C
    const guard = guardOf(c, k);
    bubble.render({ k, guard, at: sel, on: !handEls[sel].b.disabled, hint, no: !!why, face: canPlay(c, sel) && !passMode ? faceOf(c, k, guard) : '' });
  }

  const fx = createCombatEffects(foeEl, poisonPop); // barres, chiffres qui sautent, poison, élan (combatEffects.js)
  // Un événement de la logique devient une phrase et un chiffre qui saute ; renvoie sa durée.
  function showOne(e) {
    let line = '';
    stage.event(e); // le centre suit : cartes du combo, sa carte d'attaque, tes parades, le bilan
    if (e.type === 'joue') {
      sound('pose');
      if (e.mode === 'attaque' && !e.index && heroGesture('course')) return RUN_TIME * pace(); // il court jusqu'à elle avant le 1er coup (4A)
    } else if (e.type === 'degats') {
      // La carte frappe dès qu'elle est choisie (comme dans Baten Kaitos 1) : elle se soulève, son chiffre saute.
      view.enemy = e.hp;
      view.drunk = e.drunk;
      fx.pop(foeEl, `−${e.amount}`, 'hurt');
      line = `${e.card.name}${e.strikes > 1 ? `, coup ${e.strike + 1}/${e.strikes}` : ''} : ${e.amount} dégâts${e.quick ? ', vite !' : ' !'}`;
      sound(e.card.kind === 'lancer' ? 'lance' : 'frappe'), heroGesture('attaque'); // il s'élance vers elle (choix 2A)
    } else if (e.type === 'bilan') {
      line = e.side === 'hero' ? (e.mode === 'attaque' ? (e.total < 0 ? `Elle reprend ${-e.total} PV en tout.` : `Total : ${e.total} dégâts.`) : `Total : +${e.total} PV.`) : `Tu perds ${e.total} PV en tout.`;
    } else if (e.type === 'empoisonne') {
      view.poison += e.amount; // les bulles vertes apparaissent quand la carte l'empoisonne
      line = `Empoisonnée : ${e.amount} par tour, pendant 3 tours.`;
      sound('poison');
    } else if (e.type === 'soin') {
      view.hero = e.hp;
      fx.pop(heroEl, `+${e.amount}`, 'heal');
      line = `${e.card.name} : +${e.amount} PV.`;
      sound('soigne');
    } else if (e.type === 'rate') {
      // Ivre (Bière Secouée bue) : l'attaque rate, et on dit que c'est l'alcool (choix 2A de l'auteur, séance 120, suite 10).
      view.drunk = e.left;
      fx.pop(foeEl, 'Raté !', 'miss');
      line = `${e.card.name} : raté ! Tu vois double, c’est l’alcool.`;
      sound('lance'), heroGesture('attaque');
    } else if (e.type === 'malaise') {
      setTurn('hero');
      view.hero = e.hp;
      fx.pop(heroEl, `−${e.amount}`, 'hurt');
      line = `Mal au ventre : tu perds ${e.amount} PV.`;
      sound('encaisse');
    } else if (e.type === 'passe') {
      line = `Passe : ${plural(e.count, 'carte')} jetée${e.count > 1 ? 's' : ''}, autant de piochée${e.count > 1 ? 's' : ''}.`;
      sound('passe');
    } else if (e.type === 'poison') {
      setTurn('enemy');
      view.enemy = e.hp;
      fx.poison(e.amount);
      line = `Le poison lui fait ${e.amount} dégâts.`;
      sound('poison');
    } else if (e.type === 'melange') {
      setTurn('hero');
      line = 'Ton panier est vide : tu remélanges tes cartes (tour perdu).';
      sound('melange');
    } else if (e.type === 'attaque') {
      setTurn('enemy');
      fx.lunge();
      line = `${c.enemy.name} attaque : ${e.name} !`; // comme Baten Kaitos 1 : rien d'annoncé d'avance (choix 3A)
    } else if (e.type === 'coup') {
      view.hero = e.hp;
      fx.lunge();
      fx.pop(heroEl, e.amount ? `−${e.amount}` : 'Paré !', e.amount ? 'hurt' : 'heal');
      line = e.card ? `Coup de ${e.strength} : ${e.card.name} en pare ${e.parried}, tu perds ${e.amount} PV.` : `Coup de ${e.strength} : tu encaisses, tu perds ${e.amount} PV.`;
      sound(e.card ? 'pare' : 'encaisse'), e.card && heroGesture('parade'), place.strike(e.amount > 0); // il recule en parant (2A) ; elle frappe, l'écran tremble (3A)
    } else if (['jetee', 'prix', 'soinElle', 'ivre', 'malade'].includes(e.type)) line = extraEvent(e, { fx, foeEl, heroEl, view, sound }); // comme Baten Kaitos (choix 2, 4A)
    else if (e.type === 'victoire') {
      setTurn('won');
      line = `Victoire ! ${c.enemy.name} s'enfuit vers les caisses.`;
    } else if (e.type === 'defaite') {
      setTurn('lost');
      line = 'Tu tombes dans les pommes au milieu du rayon…';
    }
    if (line) logEl.textContent = line;
    // Le bilan reste affiché jusqu'à ce que le joueur appuie (demande de l'auteur, séance 120) : « Continuer ».
    if (e.type === 'bilan') return e.side === 'hero' && heroGesture('retour'), Infinity; // il revient à sa place (4A)
    return (PACE[e.type] ?? 0) * pace();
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
    stage.drained(c);
    // Tout est montré : la bannière dit à qui c'est de jouer maintenant.
    if (c.phase === 'hero') setTurn('hero');
    else if (c.phase === 'defend') setTurn('enemy');
  }

  const prompt = () => promptText({ c, live: heroLive(), waiting: wait === Infinity, busy: busy(), touch: pointer === 'touch', passMode, choosing: choosing() });

  // Début de ton tour (séance 120, suite 10 ; en pause depuis le 15/12, choix 1A : réglage ⚙) : « Attaquer » ou « Se soigner » d'abord.
  const choosing = () => !!c && c.askMode && c.phase === 'hero' && c.mode === null && !c.played.length && !passMode;
  let wasChoosing = false;
  // Ton combo est en cours et montré : on peut choisir la carte suivante pendant que la précédente agit.
  const heroLive = () => !!c && c.phase === 'hero' && turn === 'hero' && !passMode && !history.isOpen;
  // Ce geste vise une carte ou « Fin du tour » pendant ton combo : il agit au lieu de faire défiler.
  const early = (el) => !intro && heroLive() && !!el?.closest?.('.combat-slot, [data-b="end"]');

  // Après une action du joueur : les nouveaux événements entrent dans la file, puis on redessine.
  function refresh() {
    const events = takeEvents(c);
    log.add(events);
    queue.push(...events);
    if (!wait) next();
    render();
  }

  function render() {
    let moveOn = false;
    box.classList.toggle('calm', reduceMotion()); // option « réduire les animations »
    const b = busy();
    if (!b) {
      view.enemy = c.enemy.hp;
      view.hero = c.hero.hp;
      view.poison = c.enemy.poisons.reduce((sum, p) => sum + p.amount, 0);
    }
    box.classList.toggle('busy', b);
    enemyEl.querySelector('.combat-name').textContent = c.enemy.name;
    fx.bar(enemyEl, view.enemy, c.enemy.max);
    fx.bar(heroEl, view.hero, c.hero.max);
    // Empoisonnée : une icône près de son nom et des bulles vertes autour d'elle (choix 1A).
    const poisonText = view.poison ? `Empoisonnée : −${view.poison} par tour` : '';
    if (enemyEl.dataset.poison !== poisonText) {
      enemyEl.dataset.poison = poisonText;
      $('.combat-poison').textContent = poisonText;
      $('.combat-poison').classList.toggle('on', !!view.poison);
    }
    foeEl.classList.toggle('poisoned', view.poison > 0 && c.phase !== 'won');
    if (!b) view.drunk = c.hero.drunk;
    const drunkText = view.drunk && c.phase !== 'won' ? `Ivre : ${plural(view.drunk, 'attaque')} à risque` : '';
    if ($('.combat-drunk').textContent !== drunkText) $('.combat-drunk').textContent = drunkText;
    heroEl.classList.toggle('drunk', !!drunkText);
    const over = c.phase === 'won' || c.phase === 'lost';
    stage.render(c, b, queue);
    foeEl.classList.toggle('beaten', c.phase === 'won' && !b);
    stage.pile(c.deck.length, c.deck.at(-1)); // et la prochaine carte, avec son chiffre et sa sorte (17/12, points 10 et 3)
    $('.combat-prompt').textContent = prompt();
    // Pendant le choix « Attaquer / Se soigner / Passe » et pendant le bilan, les cartes ne se choisissent pas (suite 14).
    const lock = (c.phase === 'hero' && !b && choosing()) || wait === Infinity || intro > 0 || queue.some((e) => e.type === 'bilan'); // combo fini : rien avant le bilan (17/12)
    selOk = !over && !lock;
    // Les cartes piochées sortent de la pile du panier (séance 122) : positions lues avant d'écrire, seulement s'il y en a.
    if (handEls.some(({ b: slot }, i) => c.hand[i] && slot.dataset.uid !== String(c.hand[i].uid))) motion.deal($('.combat-pile'), handEls.map(({ b: slot }) => slot));
    handEls.forEach(({ b: slot, card }, i) => {
      const k = c.hand[i];
      slot.hidden = i >= c.handSize;
      slot.classList.toggle('empty', !k);
      card.hidden = !k;
      const glow = k && !passMode && (!b || heroLive()) && canPlay(c, i) ? faceOf(c, k, guardOf(c, k)) : '';
      if (k) fill(card, k, (passPick.has(i) ? ' picked' : '') + glow + motion.arrive(slot, k, card, i));
      // Une carte grisée reste touchable : on lit sa description et pourquoi on ne peut pas la jouer.
      // Pendant le défilement, les cartes restent actives : un toucher dessus fait défiler (et rien d'autre).
      const back = backOf(c, k, !over && !passMode && (c.phase === 'hero' || c.phase === 'defend')); // main en lignes : derrière, pas jouable (16/12) ; Passe : toutes se choisissent
      slot.classList.toggle('back', back), slot.classList.toggle('free', back && canPlay(c, i)); // « free » : la 1re carte peut aussi être un soin (17/12)
      slot.disabled = over || !k || lock || (back && !canPlay(c, i));
      const off = !!k && !passMode && !canPlay(c, i) && !(choosing() && sortsOf(k).length); // au choix : seules l'Armure et l'inutile sont grisées
      // La carte mise en avant vient de devenir injouable (jouée, remplacée, changement de tour) : on passe à une jouable.
      if (off && !slot.classList.contains('off') && slot === document.activeElement) moveOn = true;
      slot.classList.toggle('off', off); // « dud » : jouable seulement pour s'en débarrasser (comme Baten Kaitos, 15/12)
      slot.classList.toggle('dud', !!k && !off && !passMode && (c.phase === 'defend' ? guardOf(c, k) <= 0 : !(firstPick(c) && sortsOf(k).length) && !sortsOf(k).includes(c.mode ?? (c.target === 'hero' ? 'soin' : 'attaque'))));
      slot.setAttribute('aria-disabled', String(off));
      slot.classList.toggle('sel', i === sel && !!k && !over && !lock); // combat fini, choix de la sorte, bilan : aucune carte mise en avant (séance 122)
    });
    showRows(handEls, c, !over && !passMode && (c.phase === 'hero' || c.phase === 'defend'));
    renderInfo();
    const hero = c.phase === 'hero' && !b;
    btn.cont.hidden = wait !== Infinity;
    $('.combat-veil').hidden = (wait !== Infinity && !intro) || place.entering; // le bilan ou « À toi ! » au milieu, le reste grisé derrière
    btn.end.hidden = !heroLive() || !c.played.length;
    const pick = hero && choosing();
    if (pick && !wasChoosing) moveOn = true; // nouveau tour : la sélection va sur « Attaquer »
    wasChoosing = pick;
    box.classList.toggle('choosing', pick); // les cartes un peu grisées tant que la sorte n'est pas choisie
    btn.atk.hidden = btn.heal.hidden = !pick;
    showAim({ box, btn: btn.target, label: label.target, c, on: hero && !c.askMode && !c.played.length && !passMode && !over, button: look().targetButton }); // la cible, avant la 1re carte
    btn.pass.hidden = !look().pass || !(pick || (hero && !c.askMode && !c.played.length && !passMode)); // Passe : de retour (17/12, point 8), réglage ⚙
    btn.atk.disabled = !canChoose(c, 'attaque');
    btn.heal.disabled = !canChoose(c, 'soin');
    btn.passOk.hidden = !passMode || b;
    btn.cancel.hidden = !(passMode && !b) && !(hero && !passMode && c.mode !== null && !c.played.length); // annule la Passe ou le choix
    label.passOk.textContent = `Jeter ${passPick.size || ''}`.trim();
    btn.passOk.disabled = !passPick.size;
    btn.noDef.hidden = c.phase !== 'defend' || b;
    btn.again.hidden = btn.leave.hidden = !over || b;
    label.again.textContent = c.phase === 'won' ? 'Rejouer' : 'Recommencer';
    // Une carte grisée mise en avant par le jeu (pas choisie par le joueur pour la lire) : on passe à une jouable.
    keepFocus(moveOn || (!userPicked && /\b(off|dud)\b/.test(document.activeElement?.className)));
  }

  // La sélection reste sur un élément visible et actif (jamais sur un élément caché ou désactivé) ; une carte
  // grisée peut être mise en avant pour lire sa description, mais on commence par une carte jouable.
  // L'historique vient en dernier : jamais choisi d'office à la place de Passe, Frapper ou Encaisser.
  const focusables = () => (history.isOpen ? history.buttons : [...handEls.map((h) => h.b), ...Object.values(btn).filter((b) => b !== btn.hist), btn.hist].filter((b) => !b.hidden && !b.disabled));
  const playableFirst = (cards) => cards.find((b) => !b.classList.contains('off') && !b.classList.contains('dud'));
  // moveOn : quitter la carte mise en avant, devenue injouable. Sinon, sans carte jouable : un bouton (Passe,
  // Frapper, Encaisser…).
  function keepFocus(moveOn = false) {
    const list = focusables();
    if (!btn.cont.hidden) return btn.cont.focus({ preventScroll: true }); // le bilan attend : « Continuer » d'abord
    if (!moveOn && list.includes(document.activeElement)) return;
    const cards = list.filter((b) => b.dataset.slot);
    if (!list.length) return box.focus({ preventScroll: true }); // pendant le défilement : rien à choisir
    userPicked = false;
    const first = choosing() ? [btn.atk, btn.heal, btn.pass].find((b) => list.includes(b)) : playableFirst(cards);
    (first ?? list.find((b) => !b.dataset.slot && b !== btn.hist) ?? box).focus({ preventScroll: true }); // jamais l'historique d'office (Entrée l'ouvrait : 16/12)
  }
  box.tabIndex = -1;

  // Petite main qui montre la carte choisie (clavier et manette, choix 3D de l'auteur) ; cachée au doigt et à la souris.
  let keys = false;
  // Fin de « À toi ! » (au bout de son temps, ou un appui) : les cartes se choisissent de nouveau.
  function endIntro() {
    intro = 0;
    introEl.hidden = true;
    render();
    keepFocus(true);
  }
  function setKeys(on) {
    keys = on;
    box.classList.toggle('keys', on);
  }
  box.addEventListener('pointermove', (e) => {
    if (keys && e.pointerType === 'mouse') setKeys(false);
  });

  // Faire défiler d'un coup les événements en attente.
  // Pendant le bilan : un appui le ferme seulement, la suite défile ensuite à son rythme (un geste = une action).
  function skip() {
    if (!busy()) return false;
    if (place.entering) return (place.skipSay(), true); // la caméra glisse encore, ou ils se parlent : l'appui passe la réplique
    if (intro > 0) return (endIntro(), true);
    if (wait === Infinity) {
      wait = 0;
      next();
      render();
      return true;
    }
    while (wait !== Infinity && (wait > 0 || queue.length)) { // jusqu'au bilan, jamais au-delà (17/12 : le total manquait) ; pas busy() : « À toi ! » peut commencer en chemin
      wait = 0;
      next();
    }
    render();
    return true;
  }
  // Un geste = une action : le toucher (ou Entrée sur un bouton) qui fait défiler ne joue pas aussi la
  // carte ou le bouton qui redevient actif.
  let swallow = false;
  box.addEventListener('pointerdown', (e) => {
    pointer = e.pointerType;
    if (keys && e.pointerType) setKeys(false);
    if (history.isOpen) return;
    swallow = early(e.target) ? false : skip();
  });
  box.addEventListener(
    'click',
    (e) => {
      if (history.isOpen || early(e.target) || (!swallow && !skip())) return;
      swallow = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );

  // Au doigt (choix 3A) : un 1er toucher choisit la carte et montre sa description, un 2e la joue. Souris,
  // clavier et manette : la carte mise en avant est déjà décrite, un appui la joue. Une carte grisée : on
  // lit seulement pourquoi.
  function pressSlot(i) {
    if (!c || (busy() && !heroLive())) return;
    const touch = pointer === 'touch' || pointer === 'pen';
    if (passMode) {
      if (passPick.has(i)) passPick.delete(i);
      else if (c.hand[i]) passPick.add(i);
      sel = i;
    } else if (!canPlay(c, i) || (touch && tapped !== i)) {
      if (touch) tapped = i;
      userPicked = true; // touchée ou cliquée pour la lire : la sélection reste dessus (séance 122)
      select(i);
      render();
      return;
    } else {
      motion.aim(handEls[i].card, stage.nextEl()); // lu avant d'écrire
      if (c.phase === 'defend') defend(c, i);
      else play(c, i, chrono.quick); // jouée vite : bonus de vitesse (9A)
      tapped = -1; // au doigt, la nouvelle carte de cette place se lit d'abord
      if (touch) sel = -1;
    }
    refresh();
  }

  btn.end.addEventListener('click', () => endTurn(c) && refresh());
  const chrono = createChrono($('.combat-chrono'), clockCfg, (late) => (late === 'chain' ? endTurn(c) : defend(c, null)) && refresh()); // chrono (choix 1B) : à zéro, le combo s'arrête ou le coup est encaissé
  btn.pass.addEventListener('click', () => ((passMode = true), passPick.clear(), render()));
  btn.passOk.addEventListener('click', () => {
    passMode = false;
    pass(c, [...passPick]);
    passPick.clear();
    refresh();
  });
  btn.cancel.addEventListener('click', () => (passMode ? cancelPass() : backToChoice()));
  // « Attaquer » / « Se soigner » : la sélection va sur la 1re carte de cette sorte ; « Annuler » (retour) y revient.
  const refocus = () => (render(), keepFocus(true));
  for (const [b, sort] of [[btn.atk, 'attaque'], [btn.heal, 'soin']]) b.addEventListener('click', () => chooseMode(c, sort) && refocus());
  // Cible du tour (choix 1A, 16/12) : le bouton la change ; toucher la Cliente ou ta barre « Toi » la choisit aussi.
  const aim = (t) => setTarget(c, t) && refocus();
  const swap = () => c && aim(c.target === 'hero' ? 'enemy' : 'hero');
  btn.target.addEventListener('click', swap); // bouton « Cible » en pause (⚙) : un double appui sur la cible suffit (16/12)
  for (const [el, t] of [[foeEl, 'enemy'], [heroEl, 'hero'], [$('.combat-herohit'), 'hero']]) onDouble(el, () => aim(t));
  const backToChoice = () => unchoose(c) && ((tapped = -1), refocus());
  btn.noDef.addEventListener('click', () => (defend(c, null), refresh()));
  btn.again.addEventListener('click', () => start());
  if (dev) box.insertAdjacentHTML('beforeend', '<button class="combat-dev" tabindex="-1">Rejouer</button>'); // développeurs : recommencer le combat
  box.querySelector('.combat-dev')?.addEventListener('click', () => start());
  // Historique : le combat attend (rien ne défile) tant qu'il est ouvert.
  btn.hist.addEventListener('click', () => history.open(() => btn.hist.focus({ preventScroll: true })));
  btn.leave.addEventListener('click', () => onExit());

  function cancelPass() {
    passMode = false;
    passPick.clear();
    render();
  }

  // entryTime : combat dans le lieu, durée de la glissade de la caméra avant que l'interface n'arrive (s).
  function start(entryTime = 0) {
    c = create();
    place.start(entryTime, c.enemy.intro);
    history.close();
    log.start(c);
    passMode = false;
    passPick.clear();
    stage.reset();
    queue.length = 0;
    wait = 0;
    intro = 0;
    Object.assign(view, { enemy: c.enemy.hp, hero: c.hero.hp, poison: 0, drunk: 0 }); // vrais PV derrière « À toi ! »
    sel = -1;
    tapped = -1;
    userPicked = false;
    turn = '';
    logEl.textContent = `${c.enemy.name} te barre la route !`;
    box.hidden = false;
    setTurn('hero');
    if (place.entering) introEl.hidden = true; // « À toi ! » attend que l'interface soit arrivée
    render();
    // La 1re carte jouable est mise en avant (clavier, manette).
    keepFocus(true);
  }

  return {
    start,
    relayout: () => c && place.relayout(),
    close() {
      box.hidden = true;
      c = null;
    },
    get open() {
      return !box.hidden;
    },
    // Chaque image du jeu : fait avancer le défilement des événements.
    update(sec) {
      if (!c || history.isOpen) return;
      if (place.entering) {
        if (!place.step(sec)) return;
        introEl.className = `combat-intro run-${turnRun}`; // l'interface est arrivée : « À toi ! »
        introEl.hidden = !intro;
        return void render();
      }
      if (intro > 0) return void ((intro -= sec) <= 0 && endIntro()); // « À toi ! » d'abord, la suite ensuite
      const run = !busy() && !history.isOpen && !passMode && (turn === 'hero' ? 'hero' : true); // l'écran attend le joueur
      chrono.tick(c, sec, run, turn), place.foeStep(c, sec, run === true, turn); // le chrono compte ; elle marche vers toi (3A)
      if (wait <= 0) return;
      wait -= sec;
      if (wait > 0) return;
      wait = 0;
      next();
      render();
    },
    // Gauche / droite : élément précédent ou suivant ; haut / bas : des cartes aux boutons et retour.
    move(dir, vertical = false) {
      pointer = ''; // clavier, manette : la description suit de nouveau la carte mise en avant
      setKeys(true);
      tapped = -1;
      userPicked = true;
      const list = focusables();
      if (!list.length) return;
      const at = list.indexOf(document.activeElement);
      let next;
      if (vertical) {
        const cards = list.filter((b) => b.dataset.slot);
        const buttons = list.filter((b) => !b.dataset.slot);
        const inCards = at >= 0 && list[at].dataset.slot;
        next = (inCards ? buttons[0] : playableFirst(cards) ?? cards[0]) ?? list[0];
      } else next = list[(at + dir + list.length) % list.length] ?? list[0];
      next.focus({ preventScroll: true });
      if (next.dataset.slot) select(Number(next.dataset.slot)); // déjà mise en avant : la décrire quand même
    },
    // Action (Entrée, A) : fait défiler les événements, sinon l'élément mis en avant.
    target: () => swap(), // Tab, gâchettes de la manette : l'autre cible
    press() {
      pointer = '';
      setKeys(true);
      const el = document.activeElement;
      if (!history.isOpen && !(early(el) && focusables().includes(el)) && skip()) return;
      if (focusables().includes(el)) el.click();
      else keepFocus();
    },
    // Retour (Échap, B) : annule la Passe en cours ou le choix de la sorte ; sinon rien (on ne fuit pas un combat).
    back() {
      if (history.isOpen) history.close();
      else if (passMode) cancelPass();
      else if (c) backToChoice();
    },
    info: () =>
      c && {
        phase: c.phase,
        hero: c.hero.hp,
        enemy: c.enemy.hp,
        hand: c.hand.map((k) => k && { name: k.name, kind: k.kind, value: k.value, guard: guardOf(c, k), heal: k.heal }),
        mode: c.mode,
        choosing: choosing(),
        drunk: $('.combat-drunk').textContent,
        glow: handEls.map(({ card }) => (card.classList.contains('glow-alt') ? 'alt' : card.classList.contains('glow-main') ? 'main' : '')),
        played: c.played.length,
        perTurn: c.perTurn,
        target: c.target, // 'enemy' ou 'hero' : la cible du tour choisit la ligne de la main (1A, 16/12)
        hits: c.intent.hits.length,
        poison: $('.combat-poison').textContent, poisonPop: poisonPop.textContent,
        bubbles: foeEl.classList.contains('poisoned'),
        hit: c.hit,
        deck: c.deck.length, next: stage.next, nextName: c.deck.at(-1)?.name ?? '', nextNum: c.deck.at(-1)?.num ?? 0,
        passMode,
        picked: passPick.size,
        busy: busy(),
        waiting: wait === Infinity, // le bilan attend un appui (« Continuer »)
        warm: warm.length,
        history: log.text(),
        historyOpen: history.isOpen,
        foe: stage.foeText, // sa carte d'attaque : « nom | Coup 1 sur 2 | force | calcul »
        rail: stage.railText, // en haut à gauche : compteur, bandeau, cartes
        slots: stage.slots, // encoches en haut à gauche
        bilan: stage.bilanText,
        keys,
        turn, // ce que montre la bannière : 'hero', 'enemy', 'won', 'lost'
        banner: turnText.textContent,
        sel,
        info: bubble.text(),
        intro: intro > 0, // « À toi ! » au milieu de l'écran
        inPlace: place.inPlace, // combat dans le lieu (le décor derrière)
        entering: place.entering, // la caméra glisse encore, l'interface n'est pas arrivée
      },
  };
}
