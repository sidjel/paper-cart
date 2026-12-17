// Combat de cartes, prototype B, étape B1 : le duel (logique pure, sans page web).
// Règles : docs/COMBAT_PROPOSITION.md (v4), d'après Baten Kaitos (docs/REFERENCE_BATEN_KAITOS.md).
// - Le deck (le panier) est mélangé ; on a une main de `handSize` cartes.
// - Tour du héros (choix 1A et 2A de l'auteur, séance 120 : comme Baten Kaitos 1) : attaquer (Arme, Lancer) OU se
//   soigner (Soin). Avec `askMode` (l'écran du jeu, choix de l'auteur séance 120, suite 10), le joueur choisit d'abord
//   « Attaquer » ou « Se soigner » (chooseMode), puis seules les cartes de cette sorte se jouent ; sans (tests,
//   simulateur), la 1re carte fixe la sorte. Une carte double (Bière Secouée : Lancer, ou Soin avec `heal`) sert
//   dans les deux ; bue, elle rend ivre : chacune des `drunk` attaques suivantes rate avec la chance `drunkMiss`. Chaque carte agit dès qu'elle est jouée, puis elle est aussitôt
//   remplacée par la suivante du deck (on peut la jouer dans le même combo). Le combo s'arrête à `perTurn` cartes,
//   quand plus aucune carte ne peut suivre, ou quand le joueur l'arrête (« Fin du tour » : endTurn). Un bilan suit.
//   Ou « Passe » : jeter des cartes de sa main et en piocher autant (le tour s'arrête).
// - Tour de l'ennemi : chaque coup se pare avec une Armure (ou sans défense), puis un bilan. En urgence, une Arme
//   pare aussi, mais moins bien (choix 5A de l'auteur, séance 120) : une part de sa force (`weaponGuard`), jamais
//   plus que `weaponGuardMax` (la plus faible Armure) ; seules de rares armes ont leur propre `parry` (données).
// - Deck vide : le tour suivant du héros sert à remélanger la défausse (tour perdu).
// - Chaque carte piochée reçoit un chiffre de 1 à 9 tiré au hasard (`num`, comme dans Baten Kaitos ; choix de l'auteur,
//   séance 120, suite 16 : deux cartes identiques n'ont pas forcément le même). Tirage à part (`numRng`), pour ne pas
//   changer les autres tirages d'une même graine. Il ne sert encore à rien (paires et suites : plus tard).
// Pas encore ici (étapes suivantes) : prix sur l'étiquette et natures (B2), vieillissement et butin (B3),
// recettes (B4).
//
// L'affichage lit l'état et la liste `events` (qu'il vide après lecture) ; rien n'attend le temps réel.

import { rollValue, tierOf, climbOf } from './tier.js';
import { prizeOf } from './prize.js';
import { createRng } from './rng.js';

const ATTACK_KINDS = ['arme', 'lancer'];
const SORTS = ['attaque', 'soin'];
const POISON_TURNS = 3; // tours de l'ennemi touchés par un poison

// Bonus des chiffres (Prizes) : core/prize.js.
const clean = (t) => (t ?? '').replace(/^\[TEMP\]\s*/, '');

// Les cartes d'un deck des données : [{ uid, family, stage, name, kind, value, poison, product, price, natures }].
export function buildDeck(data, deckId) {
  const list = data.decks[deckId];
  if (!list) throw new Error(`deck inconnu : ${deckId}`);
  return list.map(([family, stage], uid) => {
    const fam = data.families[family];
    const def = fam?.stages?.[stage];
    if (!def) throw new Error(`carte inconnue : ${family} / ${stage}`);
    return {
      uid,
      family,
      stage,
      name: clean(def.name),
      kind: def.kind,
      value: def.value,
      poison: def.poison ?? 0,
      sick: def.sick ?? 0, // soin qui rend malade (viande crue) : dégâts au héros à ses 3 prochains tours
      product: def.product ?? fam.product ?? null,
      price: fam.price,
      natures: def.natures ?? [],
      parry: def.parry ?? null, // rare arme qui pare aussi bien qu'une armure (sinon : parade d'urgence calculée)
      heal: def.heal ?? 0, // carte double : une attaque ou une armure qui peut aussi se boire ou se manger (PV rendus)
      drunk: def.drunk ?? 0, // bue : nombre d'attaques suivantes qui peuvent rater (ivresse)
      strikes: def.strikes ?? 1, // coups portés (choix 5A, 16/12 : Ciseaux 2, Lames de Rasoir 3) ; la valeur est partagée entre eux [TEMP]
    };
  });
}

// Mélange de Fisher-Yates, à graine (même graine = même ordre).
function shuffle(rng, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Ce qu'une carte pare au tour de l'ennemi : une Armure, sa force ; une Arme, sa parade d'urgence ; sinon 0.
export function guardOf(c, card) {
  if (card.kind === 'armure') return card.value;
  if (card.kind !== 'arme') return 0;
  return card.parry ?? Math.min(c.weaponGuardMax, Math.round(card.value * c.weaponGuard));
}

// Les sortes d'une carte à ton tour : 'attaque' (Arme, Lancer) et/ou 'soin' ; aucune pour une Armure ou une
// carte inutilisable (Baguette Rassise).
export function sortsOf(card) {
  const s = [];
  if (ATTACK_KINDS.includes(card.kind)) s.push('attaque');
  if (card.kind === 'soin' || card.heal > 0) s.push('soin');
  return s;
}

// Ce que fait une carte dans cette sorte : sa force d'attaque, ou les PV qu'elle rend.
export const powerOf = (card, sort) => (sort === 'soin' && card.kind !== 'soin' ? card.heal : card.value);

// opts : { cards, enemy (données), heroHp, enemyHp (sinon celui des données), handSize, perTurn, seed,
//          weaponGuard, weaponGuardMax (parade d'urgence des Armes), askMode (choisir la sorte avant les cartes),
//          drunkMiss (chance qu'une attaque rate quand on est ivre),
//          discardPlay (comme Baten Kaitos : une carte qui ne sert pas se joue pour s'en débarrasser),
//          prizes (bonus des chiffres : paires, suites…), rows (main en lignes : seules les cartes de la ligne du moment se jouent) }
export function createCombat({ cards, enemy, heroHp, enemyHp, handSize = 4, perTurn = 3, seed = 1, weaponGuard = 0.33, weaponGuardMax = 15, askMode = false, drunkMiss = 0.5, discardPlay = false, prizes = false, healFoe = false, rows = false, spread = 0, quickBonus = 0, tiers = { silver: 25, gold: 40 }, climb = [0, 0] }) {
  const rng = createRng(seed);
  const hp = Math.max(1, Math.round(enemyHp ?? enemy.hp));
  const c = {
    rng,
    numRng: createRng((Math.imul(seed >>> 0, 2654435761) + 12345) >>> 0),
    dmgRng: createRng((Math.imul(seed >>> 0, 1597334677) + 977) >>> 0), // fourchette cachée : à part, le tirage des cartes ne change pas
    spread, // largeur de la fourchette cachée des attaques (choix 7C, 16/12) : 0,15 = ±15 %
    quickBonus, // bonus de vitesse (choix 9A, 16/12) : 0,05 = +5 % pour une carte du combo jouée vite
    tiers, // seuils des paliers (argent, or : core/tier.js)
    climb, // montée bronze, argent, or : % pour 2 cartes, 3 cartes (17/12) ; [0, 0] : pas de montée
    handSize,
    perTurn,
    weaponGuard,
    weaponGuardMax,
    askMode,
    drunkMiss,
    discardPlay,
    healFoe: healFoe && !rows, // en lignes, un soin ne vise jamais la Cliente (choix 1A de l'auteur, 16/12)
    rows: rows && !askMode,
    prizes,
    deck: shuffle(rng, cards),
    hand: [],
    discard: [],
    hero: { hp: heroHp, max: heroHp, sick: [], drunk: 0 }, // sick : maux de ventre { amount, turns } ; drunk : attaques ivres à venir
    // walk : secondes pour marcher jusqu'au héros (1er coup) ; swing : pour chaque coup suivant (temps pour parer, 3A).
    enemy: { name: clean(enemy.name), banner: clean(enemy.banner ?? enemy.name), hp, max: hp, moves: enemy.moves, poisons: [], walk: enemy.walk ?? 3, swing: enemy.swing ?? 1.5, intro: (enemy.intro ?? []).map((l) => ({ who: l.who, text: clean(l.text) })) },
    phase: 'hero', // 'hero' | 'defend' | 'won' | 'lost'
    mode: null, // tour du héros : 'attaque' | 'soin' (choisi, ou fixé par la cible à la 1re carte jouée)
    target: 'enemy', // cible du tour (choix 1A de l'auteur, 16/12, comme Baten Kaitos 1) : 'enemy' (la Cliente) ou 'hero' (toi)
    played: [], // cartes jouées ce tour, avec leur effet : { card, amount }
    blows: [], // coups de l'ennemi ce tour : { strength, parried, amount, card }
    intent: null, // coup préparé par l'ennemi : { id, name, hits }
    hit: 0, // coup en cours de parade
    round: 1,
    events: [],
  };
  topNum(c);
  for (let i = 0; i < handSize; i++) c.hand.push(draw(c));
  c.intent = prepare(c);
  fitTarget(c);
  return c;
}

// Main en lignes : au début de ton tour, si aucune carte ne peut attaquer mais qu'un soin peut servir, la cible passe
// sur toi (sinon la ligne de devant serait vide et le clavier ne trouverait rien à jouer ; 16/12).
function fitTarget(c) {
  if (!c.rows || c.phase !== 'hero' || c.played.length || c.target !== 'enemy') return;
  const any = () => c.hand.some((k, i) => k && canPlay(c, i) && (inRow(c, k) || useless(k))); // la ligne de devant (la 1re carte peut aussi être un soin : 17/12)
  if (any()) return;
  c.target = 'hero';
  if (!any()) c.target = 'enemy';
}

// Un nouveau chiffre à chaque pioche, tiré dès que la carte arrive sur le dessus du panier (17/12, point 3 : la carte
// « Ensuite » montre déjà le sien). Même suite de chiffres qu'avant : le k-ième tirage va à la k-ième carte piochée.
function topNum(c) {
  if (c.deck.length) c.deck[c.deck.length - 1].num = 1 + Math.floor(c.numRng.next() * 9);
}
function draw(c) {
  const card = c.deck.length ? c.deck.pop() : null;
  topNum(c);
  return card;
}

// L'ennemi choisit son prochain coup (tirage pondéré, à graine).
function prepare(c) {
  const moves = c.enemy.moves;
  const total = moves.reduce((s, m) => s + (m.weight ?? 1), 0);
  let r = c.rng.next() * total;
  for (const m of moves) {
    r -= m.weight ?? 1;
    if (r < 0) return intentOf(m);
  }
  return intentOf(moves[moves.length - 1]);
}
const intentOf = (m) => ({ id: m.id, name: clean(m.name), hits: m.hits.slice(), natures: m.natures ?? [] });


// La carte de cette place de la main peut-elle être jouée maintenant ?
// Main en lignes (proposition de l'auteur, 16/12 : le joueur ne doit pas pouvoir se tromper) : la carte est-elle dans la
// ligne du moment ? Ton tour : les attaques si tu vises la Cliente, les soins si tu te vises ; son tour : ce qui pare
// (Armures, Armes). Les autres attendent derrière, grisées ; une carte qui ne sert à rien n'est d'aucune ligne.
export function inRow(c, card) {
  if (c.phase === 'defend') return guardOf(c, card) > 0;
  return sortsOf(card).includes(c.mode ?? (c.target === 'hero' ? 'soin' : 'attaque'));
}
export const useless = (card) => !sortsOf(card).length && card.kind !== 'armure';
// La 1re carte de ton tour décide (17/12, point 1 de l'auteur) : un soin se joue tout de suite sur toi, une attaque sur
// elle, sans changer de cible d'abord. La cible ne départage que les cartes doubles (la Bière : à boire ou à lancer).
export const firstPick = (c) => c.rows && !c.askMode && !c.healFoe && c.phase === 'hero' && !c.played.length && c.mode === null; // 3C (en pause) : un soin sur elle la soignerait

export function canPlay(c, slot) {
  const card = c.hand[slot];
  if (!card) return false;
  if (c.rows && (c.phase === 'defend' || c.phase === 'hero') && !inRow(c, card) && !useless(card) && !(firstPick(c) && sortsOf(card).length)) return false; // derrière : pas jouable (sauf la 1re carte d'un soin ou d'une attaque, 17/12)
  if (c.phase === 'defend') return guardOf(c, card) > 0 || c.discardPlay; // Armure, ou Arme en urgence ; sinon on la jette
  if (c.phase !== 'hero' || c.played.length >= c.perTurn) return false;
  const sorts = sortsOf(card);
  if (!sorts.length) return c.discardPlay; // carte qui ne sert pas : jouée pour s'en débarrasser (deadCard)
  if (c.mode === null && c.askMode) return false;
  if (firstPick(c)) return true; // la 1re carte décide : un soin sur toi, une attaque sur elle
  const mode = c.mode ?? (c.target === 'hero' ? 'soin' : 'attaque'); // sans boutons de choix : la cible décide
  return sorts.includes(mode) || (c.healFoe && mode === 'attaque' && sorts.includes('soin')); // 3C : un soin joué sur elle la soigne
}

// Cible du tour (choix 1A de l'auteur, 16/12) : la Cliente ou toi, tant qu'aucune carte n'est jouée ; elle vaut pour
// tout le combo. Sur toi, seuls les soins se jouent ; sur elle, les attaques (et les soins, qui la soignent : 3C).
export function setTarget(c, target) {
  if (c.phase !== 'hero' || c.played.length || c.askMode || !['enemy', 'hero'].includes(target)) return false;
  c.target = target;
  return true;
}

// Début de ton tour : peut-on choisir cette sorte (au moins une carte de la main la sert) ?
export function canChoose(c, sort) {
  return SORTS.includes(sort) && c.phase === 'hero' && !c.played.length && c.hand.some((k) => k && sortsOf(k).includes(sort));
}

// « Attaquer » ou « Se soigner » : ensuite, seules les cartes de cette sorte se jouent.
export function chooseMode(c, sort) {
  if (!canChoose(c, sort)) return false;
  c.mode = sort;
  return true;
}

// Revenir au choix (« Annuler », retour) tant qu'aucune carte n'est jouée.
export function unchoose(c) {
  if (c.phase !== 'hero' || c.played.length || c.mode === null) return false;
  c.mode = null;
  return true;
}

// Pourquoi cette carte ne peut pas être jouée maintenant (null si elle le peut) : l'écran l'explique.
// 'armure' : une Armure ne sert qu'au tour de l'ennemi ; 'defense' : à son tour, seules les Armures et les Armes parent ;
// 'attaque' / 'soin' : le tour a pris l'autre sorte ; 'choix' : la sorte n'est pas encore choisie ;
// 'cible' : tu te vises toi-même (seuls les soins) ; 'inutile' : la carte ne sert à rien (Baguette Rassise) ; 'attente' : ce n'est pas le moment (combat fini).
export function whyNot(c, slot) {
  const card = c.hand[slot];
  if (!card || canPlay(c, slot)) return null;
  if (c.phase === 'defend') return 'defense';
  if (c.phase !== 'hero') return 'attente';
  if (!sortsOf(card).length) return card.kind === 'armure' ? 'armure' : 'inutile';
  if (!c.askMode && c.target === 'hero') return 'cible'; // tu te vises : seuls les soins
  return c.mode ?? (c.askMode ? 'choix' : 'attaque');
}

// Tour du héros : jouer une carte ; elle agit aussitôt (comme dans Baten Kaitos 1), puis elle est remplacée.
// quick : la carte suit la précédente du combo très vite (combatClock.js, isQuick) : bonus de vitesse.
export function play(c, slot, quick = false) {
  if (c.phase !== 'hero' || !canPlay(c, slot)) return false;
  const card = c.hand[slot];
  if (!sortsOf(card).length) return deadCard(c, slot);
  if (firstPick(c) && !sortsOf(card).includes(c.target === 'hero' ? 'soin' : 'attaque')) c.target = c.target === 'hero' ? 'enemy' : 'hero'; // l'autre sorte : la cible suit
  c.mode ??= c.target === 'hero' ? 'soin' : 'attaque';
  c.hand[slot] = draw(c);
  c.events.push({ type: 'joue', mode: c.mode, card, slot, drawn: c.hand[slot], index: c.played.length, of: c.perTurn });
  let amount;
  let quickExtra = 0;
  let missed = false;
  // Comme Baten Kaitos (choix 3C de l'auteur, 15/12) : un soin glissé dans une attaque soigne la Cliente.
  if (c.mode === 'attaque' && !sortsOf(card).includes('attaque')) {
    amount = Math.min(powerOf(card, 'soin'), c.enemy.max - c.enemy.hp);
    c.enemy.hp += amount;
    c.events.push({ type: 'soinElle', amount, card, hp: c.enemy.hp });
    c.played.push({ card, amount: -amount, healFoe: true });
    if (c.played.length >= c.perTurn) endCombo(c, 'limite');
    else if (!anyPlayable(c)) endCombo(c, 'bloque');
    return true;
  }
  if (c.mode === 'attaque' && c.hero.drunk > 0) {
    c.hero.drunk--;
    missed = c.rng.next() < c.drunkMiss; // ivre : l'attaque peut rater sa cible
  }
  if (missed) {
    amount = 0;
    c.events.push({ type: 'rate', card, left: c.hero.drunk });
  } else if (c.mode === 'attaque') {
    const fast = quick && c.quickBonus > 0 && c.played.length > 0;
    const n = Math.max(1, card.strikes ?? 1);
    amount = 0;
    quickExtra = 0;
    // Plusieurs coups (Ciseaux 2, Lames de Rasoir 3) : la valeur partagée, chaque coup tiré dans sa fourchette.
    for (let k = 0; k < n && c.enemy.hp > 0; k++) {
      const share = Math.round(card.value * (k + 1) / n) - Math.round(card.value * k / n);
      const base = rollValue(c.dmgRng, share, c.spread);
      const rolled = Math.round(base * (fast ? 1 + c.quickBonus : 1));
      const hit = Math.min(rolled, c.enemy.hp);
      quickExtra += Math.max(0, hit - Math.round(base)); // la part du bonus de vitesse (montrée au bilan, 17/12)
      c.enemy.hp -= hit;
      amount += hit;
      c.events.push({ type: 'degats', target: 'enemy', amount: hit, rolled, quick: fast, card, hp: c.enemy.hp, drunk: c.hero.drunk, strike: k, strikes: n });
    }
    if (card.poison > 0 && c.enemy.hp > 0) {
      c.enemy.poisons.push({ amount: card.poison, turns: POISON_TURNS });
      c.events.push({ type: 'empoisonne', amount: card.poison, card });
    }
  } else {
    const power = powerOf(card, 'soin');
    amount = Math.min(power, c.hero.max - c.hero.hp);
    c.hero.hp += amount;
    c.events.push({ type: 'soin', amount, power, card, hp: c.hero.hp });
    if (card.sick) {
      c.hero.sick.push({ amount: card.sick, turns: POISON_TURNS });
      c.events.push({ type: 'malade', amount: card.sick, card });
    }
    if (card.drunk) {
      c.hero.drunk = Math.max(c.hero.drunk, card.drunk);
      c.events.push({ type: 'ivre', attacks: c.hero.drunk, card });
    }
  }
  c.played.push({ card, amount, missed, quick: quickExtra });
  // Fin du combo : l'ennemi est K.O., la limite est atteinte, ou plus aucune carte ne peut suivre.
  if (c.enemy.hp <= 0) {
    closeCombo(c, 'ko');
    return win(c);
  }
  if (c.played.length >= c.perTurn) endCombo(c, 'limite');
  else if (!anyPlayable(c)) endCombo(c, 'bloque');
  return true;
}

// Comme Baten Kaitos (choix 2 de l'auteur, 15/12) : à ton tour, une carte qui ne sert pas (Armure, carte inutilisable)
// se joue pour s'en débarrasser ; elle ne fait rien et arrête le combo (remplace la Passe, en pause dans ⚙).
function deadCard(c, slot) {
  const card = c.hand[slot];
  c.hand[slot] = draw(c);
  c.events.push({ type: 'joue', mode: c.mode, card, slot, drawn: c.hand[slot], index: c.played.length, of: c.perTurn, dead: true });
  c.events.push({ type: 'jetee', card });
  c.played.push({ card, amount: 0, dead: true });
  endCombo(c, 'jetee');
  return true;
}

// Le héros a-t-il au moins une carte jouable pour son tour ?
export function anyPlayable(c) {
  // Une carte jetée ne prolonge pas le combo, un soin qui la soignerait (3C) non plus.
  return c.hand.some((k, i) => canPlay(c, i) && (c.mode ? sortsOf(k).includes(c.mode) : sortsOf(k).length > 0));
}

// « Fin du tour » : le joueur arrête son combo (au moins une carte jouée) ; l'ennemi agit.
export function endTurn(c) {
  if (c.phase !== 'hero' || !c.played.length) return false;
  endCombo(c, 'fin');
  return true;
}

// Bilan du combo (reason : 'limite', 'bloque', 'fin', 'ko'), puis les cartes vont à la défausse.
function closeCombo(c, reason) {
  let total = c.played.reduce((t, x) => t + x.amount, 0);
  // Bonus des chiffres (choix 4A) : en attaque, des dégâts en plus sur le total du combo (comme Baten Kaitos).
  // Et la montée bronze, argent, or (17/12), qui s'y ajoute : un seul bonus, nommé par ses parts (« Suite de 2 + Montée de 2 »).
  const live = c.mode === 'attaque' && c.enemy.hp > 0 ? c.played.filter((x) => !x.dead) : [];
  const parts = [c.prizes && live.length ? prizeOf(live.map((x) => x.card.num)) : null, live.length ? climbOf(live.map((x) => tierOf(x.card, c.tiers)), c.climb) : null].filter(Boolean);
  const prize = parts.length ? { name: parts.map((p) => p.name).join(' + '), pct: parts.reduce((t, p) => t + p.pct, 0) } : null;
  let bonus = 0;
  if (prize) {
    bonus = Math.min(c.enemy.hp, Math.max(0, Math.round((total * prize.pct) / 100)));
    c.enemy.hp -= bonus;
    total += bonus;
    c.events.push({ type: 'prix', side: 'hero', name: prize.name, pct: prize.pct, amount: bonus, hp: c.enemy.hp });
  }
  // Bonus de vitesse (17/12) : déjà compté dans les dégâts de chaque carte, montré à part au bilan.
  const fast = c.played.filter((x) => x.quick > 0);
  const quick = fast.length ? { cards: fast.length, pct: Math.round(c.quickBonus * 100), amount: fast.reduce((t, x) => t + x.quick, 0) } : null;
  c.events.push({ type: 'bilan', side: 'hero', mode: c.mode, parts: c.played.slice(), total, count: c.played.length, of: c.perTurn, reason, prize: prize && { ...prize, amount: bonus }, quick });
  c.discard.push(...c.played.map((x) => x.card));
  c.played = [];
  c.mode = null;
  c.target = 'enemy'; // à chaque tour, la cible revient sur elle
}

function endCombo(c, reason) {
  closeCombo(c, reason);
  if (c.enemy.hp <= 0) return win(c); // le bonus des chiffres l'a mise K.O.
  enemyTurn(c);
}

// Passe : jeter 1 carte ou plus de sa main et en piocher autant ; le tour s'arrête.
export function pass(c, slots) {
  if (c.phase !== 'hero' || c.played.length) return false;
  const chosen = [...new Set(slots)].filter((i) => c.hand[i]);
  if (!chosen.length) return false;
  for (const i of chosen) {
    c.discard.push(c.hand[i]);
    c.hand[i] = null;
  }
  for (const i of chosen) c.hand[i] = draw(c);
  c.mode = null;
  c.target = 'enemy';
  c.events.push({ type: 'passe', count: chosen.length });
  enemyTurn(c);
  return true;
}

// Début du tour de l'ennemi : ses poisons l'abîment, puis il frappe (on pare coup par coup).
function enemyTurn(c) {
  let dmg = 0;
  for (const p of c.enemy.poisons) {
    dmg += p.amount;
    p.turns--;
  }
  c.enemy.poisons = c.enemy.poisons.filter((p) => p.turns > 0);
  if (dmg > 0) {
    c.enemy.hp = Math.max(0, c.enemy.hp - dmg);
    c.events.push({ type: 'poison', amount: dmg, hp: c.enemy.hp });
    if (c.enemy.hp <= 0) return win(c);
  }
  c.phase = 'defend';
  c.hit = 0;
  c.blows = [];
  c.events.push({ type: 'attaque', name: c.intent.name, hits: c.intent.hits.length, natures: c.intent.natures });
}

// Parer le coup en cours avec une Armure ou une Arme de la main (slot), ou sans défense (slot = null).
export function defend(c, slot = null) {
  if (c.phase !== 'defend') return false;
  if (slot !== null && !canPlay(c, slot)) return false;
  if (slot !== null && guardOf(c, c.hand[slot]) <= 0) return throwAway(c, slot);
  const strength = c.intent.hits[c.hit];
  const card = slot === null ? null : c.hand[slot];
  const guard = card ? guardOf(c, card) : 0;
  const parried = Math.min(strength, guard);
  const amount = strength - parried;
  c.hero.hp = Math.max(0, c.hero.hp - amount);
  if (card) {
    c.discard.push(card);
    c.hand[slot] = draw(c);
  }
  c.events.push({ type: 'coup', amount, parried, guard, strength, card, slot, index: c.hit, of: c.intent.hits.length, hp: c.hero.hp });
  c.blows.push({ strength, parried, amount, card });
  c.hit++;
  const ko = c.hero.hp <= 0;
  if (ko || c.hit >= c.intent.hits.length) {
    const sum = (k) => c.blows.reduce((t, x) => t + x[k], 0);
    // Bonus des chiffres en défense (choix 4A) : les chiffres des parades du tour font baisser les dégâts reçus.
    const prize = c.prizes && !ko ? prizeOf(c.blows.filter((x) => x.card).map((x) => x.card.num), 'defense') : null;
    const back = prize ? Math.min(c.hero.max - c.hero.hp, Math.round((sum('amount') * prize.pct) / 100)) : 0;
    if (prize) {
      c.hero.hp += back;
      c.events.push({ type: 'prix', side: 'enemy', name: prize.name, pct: prize.pct, amount: back, hp: c.hero.hp });
    }
    c.events.push({ type: 'bilan', side: 'enemy', name: c.intent.name, parts: c.blows.slice(), strength: sum('strength'), parried: sum('parried'), total: sum('amount') - back, of: c.intent.hits.length, prize: prize && { ...prize, amount: back } });
  }
  if (ko) {
    c.phase = 'lost';
    c.events.push({ type: 'defaite' });
    return true;
  }
  if (c.hit >= c.intent.hits.length) heroTurn(c);
  return true;
}

// En défense, une carte qui ne pare pas se jette pour en piocher une autre ; le coup attend toujours (comme Baten Kaitos).
function throwAway(c, slot) {
  const card = c.hand[slot];
  c.discard.push(card);
  c.hand[slot] = draw(c);
  c.events.push({ type: 'jetee', card, slot, drawn: c.hand[slot], defend: true });
  return true;
}

// Début du tour du héros ; deck vide : ce tour sert à remélanger la défausse (tour perdu).
function heroTurn(c) {
  c.round++;
  c.intent = prepare(c);
  c.phase = 'hero';
  // Maux de ventre (viande crue mangée) : des dégâts au début de chacun des 3 tours suivants.
  let pain = 0;
  for (const p of c.hero.sick) {
    pain += p.amount;
    p.turns--;
  }
  c.hero.sick = c.hero.sick.filter((p) => p.turns > 0);
  if (pain > 0) {
    c.hero.hp = Math.max(0, c.hero.hp - pain);
    c.events.push({ type: 'malaise', amount: pain, hp: c.hero.hp });
    if (c.hero.hp <= 0) {
      c.phase = 'lost';
      c.events.push({ type: 'defaite' });
      return;
    }
  }
  if (c.deck.length) return fitTarget(c);
  c.deck = shuffle(c.rng, c.discard);
  topNum(c);
  c.discard = [];
  for (let i = 0; i < c.hand.length; i++) if (!c.hand[i]) c.hand[i] = draw(c);
  c.events.push({ type: 'melange' });
  enemyTurn(c);
}

function win(c) {
  c.phase = 'won';
  c.events.push({ type: 'victoire' });
  return true;
}

// Les événements depuis la dernière lecture (l'affichage les montre puis les oublie).
export function takeEvents(c) {
  const e = c.events;
  c.events = [];
  return e;
}
