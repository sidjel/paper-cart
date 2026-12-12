// Combat de cartes, prototype B, étape B1 : le duel (logique pure, sans page web).
// Règles : docs/COMBAT_PROPOSITION.md (v4), d'après Baten Kaitos (docs/REFERENCE_BATEN_KAITOS.md).
// - Le deck (le panier) est mélangé ; on a une main de `handSize` cartes.
// - Tour du héros (choix 1A et 2A de l'auteur, séance 120 : comme Baten Kaitos 1) : attaquer (Arme, Lancer) OU se
//   soigner (Soin) ; la 1re carte fixe la sorte. Chaque carte agit dès qu'elle est jouée, puis elle est aussitôt
//   remplacée par la suivante du deck (on peut la jouer dans le même combo). Le combo s'arrête à `perTurn` cartes,
//   quand plus aucune carte ne peut suivre, ou quand le joueur l'arrête (« Fin du tour » : endTurn). Un bilan suit.
//   Ou « Passe » : jeter des cartes de sa main et en piocher autant (le tour s'arrête).
// - Tour de l'ennemi : chaque coup se pare avec une Armure (ou sans défense), puis un bilan. En urgence, une Arme
//   pare aussi, mais moins bien (choix 5A de l'auteur, séance 120) : une part de sa force (`weaponGuard`), jamais
//   plus que `weaponGuardMax` (la plus faible Armure) ; seules de rares armes ont leur propre `parry` (données).
// - Deck vide : le tour suivant du héros sert à remélanger la défausse (tour perdu).
// Pas encore ici (étapes suivantes) : prix sur l'étiquette et natures (B2), vieillissement et butin (B3),
// recettes (B4).
//
// L'affichage lit l'état et la liste `events` (qu'il vide après lecture) ; rien n'attend le temps réel.

import { createRng } from './rng.js';

const ATTACK_KINDS = ['arme', 'lancer'];
const POISON_TURNS = 3; // tours de l'ennemi touchés par un poison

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

// opts : { cards, enemy (données), heroHp, enemyHp (sinon celui des données), handSize, perTurn, seed,
//          weaponGuard, weaponGuardMax (parade d'urgence des Armes) }
export function createCombat({ cards, enemy, heroHp, enemyHp, handSize = 4, perTurn = 3, seed = 1, weaponGuard = 0.33, weaponGuardMax = 15 }) {
  const rng = createRng(seed);
  const hp = Math.max(1, Math.round(enemyHp ?? enemy.hp));
  const c = {
    rng,
    handSize,
    perTurn,
    weaponGuard,
    weaponGuardMax,
    deck: shuffle(rng, cards),
    hand: [],
    discard: [],
    hero: { hp: heroHp, max: heroHp, sick: [] }, // sick : maux de ventre en cours { amount, turns }
    enemy: { name: clean(enemy.name), banner: clean(enemy.banner ?? enemy.name), hp, max: hp, moves: enemy.moves, poisons: [] },
    phase: 'hero', // 'hero' | 'defend' | 'won' | 'lost'
    mode: null, // tour du héros : 'attaque' | 'soin' (fixé par la 1re carte jouée)
    played: [], // cartes jouées ce tour, avec leur effet : { card, amount }
    blows: [], // coups de l'ennemi ce tour : { strength, parried, amount, card }
    intent: null, // coup préparé par l'ennemi : { id, name, hits }
    hit: 0, // coup en cours de parade
    round: 1,
    events: [],
  };
  for (let i = 0; i < handSize; i++) c.hand.push(draw(c));
  c.intent = prepare(c);
  return c;
}

function draw(c) {
  return c.deck.length ? c.deck.pop() : null;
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


const sortOf = (kind) => (ATTACK_KINDS.includes(kind) ? 'attaque' : kind === 'soin' ? 'soin' : 'armure');

// La carte de cette place de la main peut-elle être jouée maintenant ?
export function canPlay(c, slot) {
  const card = c.hand[slot];
  if (!card) return false;
  if (c.phase === 'defend') return guardOf(c, card) > 0; // Armure, ou Arme en urgence
  if (c.phase !== 'hero' || c.played.length >= c.perTurn) return false;
  const sort = sortOf(card.kind);
  if (sort === 'armure') return false;
  return c.mode === null || c.mode === sort;
}

// Pourquoi cette carte ne peut pas être jouée maintenant (null si elle le peut) : l'écran l'explique.
// 'armure' : une Armure ne sert qu'au tour de l'ennemi ; 'defense' : à son tour, seules les Armures et les Armes parent ;
// 'attaque' / 'soin' : le tour a commencé par l'autre sorte ; 'attente' : ce n'est pas le moment (combat fini).
export function whyNot(c, slot) {
  const card = c.hand[slot];
  if (!card || canPlay(c, slot)) return null;
  if (c.phase === 'defend') return 'defense';
  if (c.phase !== 'hero') return 'attente';
  const sort = sortOf(card.kind);
  if (sort === 'armure') return 'armure';
  return c.mode;
}

// Tour du héros : jouer une carte ; elle agit aussitôt (comme dans Baten Kaitos 1), puis elle est remplacée.
export function play(c, slot) {
  if (c.phase !== 'hero' || !canPlay(c, slot)) return false;
  const card = c.hand[slot];
  c.mode ??= sortOf(card.kind);
  c.hand[slot] = draw(c);
  c.events.push({ type: 'joue', card, slot, drawn: c.hand[slot], index: c.played.length, of: c.perTurn });
  let amount;
  if (c.mode === 'attaque') {
    amount = Math.min(card.value, c.enemy.hp);
    c.enemy.hp -= amount;
    c.events.push({ type: 'degats', target: 'enemy', amount, card, hp: c.enemy.hp });
    if (card.poison > 0 && c.enemy.hp > 0) {
      c.enemy.poisons.push({ amount: card.poison, turns: POISON_TURNS });
      c.events.push({ type: 'empoisonne', amount: card.poison, card });
    }
  } else {
    amount = Math.min(card.value, c.hero.max - c.hero.hp);
    c.hero.hp += amount;
    c.events.push({ type: 'soin', amount, card, hp: c.hero.hp });
    if (card.sick) {
      c.hero.sick.push({ amount: card.sick, turns: POISON_TURNS });
      c.events.push({ type: 'malade', amount: card.sick, card });
    }
  }
  c.played.push({ card, amount });
  // Fin du combo : l'ennemi est K.O., la limite est atteinte, ou plus aucune carte ne peut suivre.
  if (c.enemy.hp <= 0) {
    closeCombo(c, 'ko');
    return win(c);
  }
  if (c.played.length >= c.perTurn) endCombo(c, 'limite');
  else if (!anyPlayable(c)) endCombo(c, 'bloque');
  return true;
}

// Le héros a-t-il au moins une carte jouable pour son tour ?
export function anyPlayable(c) {
  return c.hand.some((_, i) => canPlay(c, i));
}

// « Fin du tour » : le joueur arrête son combo (au moins une carte jouée) ; l'ennemi agit.
export function endTurn(c) {
  if (c.phase !== 'hero' || !c.played.length) return false;
  endCombo(c, 'fin');
  return true;
}

// Bilan du combo (reason : 'limite', 'bloque', 'fin', 'ko'), puis les cartes vont à la défausse.
function closeCombo(c, reason) {
  const total = c.played.reduce((t, x) => t + x.amount, 0);
  c.events.push({ type: 'bilan', side: 'hero', mode: c.mode, parts: c.played.slice(), total, count: c.played.length, of: c.perTurn, reason });
  c.discard.push(...c.played.map((x) => x.card));
  c.played = [];
  c.mode = null;
}

function endCombo(c, reason) {
  closeCombo(c, reason);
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
    c.events.push({ type: 'bilan', side: 'enemy', name: c.intent.name, parts: c.blows.slice(), strength: sum('strength'), parried: sum('parried'), total: sum('amount'), of: c.intent.hits.length });
  }
  if (ko) {
    c.phase = 'lost';
    c.events.push({ type: 'defaite' });
    return true;
  }
  if (c.hit >= c.intent.hits.length) heroTurn(c);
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
  if (c.deck.length) return;
  c.deck = shuffle(c.rng, c.discard);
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
