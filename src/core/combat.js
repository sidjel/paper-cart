// Combat de cartes, prototype B, étape B1 : le duel (logique pure, sans page web).
// Règles : docs/COMBAT_PROPOSITION.md (v4), d'après Baten Kaitos (docs/REFERENCE_BATEN_KAITOS.md).
// - Le deck (le panier) est mélangé ; on a une main de `handSize` cartes.
// - Tour du héros : attaquer (Arme, Lancer) OU se soigner (Soin), jusqu'à `perTurn` cartes ; la 1re carte
//   fixe la sorte. Chaque carte jouée est aussitôt remplacée par la suivante du deck. Ou « Passe » : jeter
//   des cartes de sa main et en piocher autant (le tour s'arrête).
// - Tour de l'ennemi : chaque coup se pare avec une Armure (ou sans défense). On voit d'avance le nombre de
//   coups qu'il prépare, pas leur force.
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
      product: def.product ?? fam.product ?? null,
      price: fam.price,
      natures: def.natures ?? [],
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

// opts : { cards, enemy (données), heroHp, enemyHp (sinon celui des données), handSize, perTurn, seed }
export function createCombat({ cards, enemy, heroHp, enemyHp, handSize = 4, perTurn = 3, seed = 1 }) {
  const rng = createRng(seed);
  const hp = Math.max(1, Math.round(enemyHp ?? enemy.hp));
  const c = {
    rng,
    handSize,
    perTurn,
    deck: shuffle(rng, cards),
    hand: [],
    discard: [],
    hero: { hp: heroHp, max: heroHp },
    enemy: { name: clean(enemy.name), hp, max: hp, moves: enemy.moves, poisons: [] },
    phase: 'hero', // 'hero' | 'defend' | 'won' | 'lost'
    mode: null, // tour du héros : 'attaque' | 'soin' (fixé par la 1re carte jouée)
    played: [], // cartes jouées ce tour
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
    if (r < 0) return { id: m.id, name: clean(m.name), hits: m.hits.slice() };
  }
  const m = moves[moves.length - 1];
  return { id: m.id, name: clean(m.name), hits: m.hits.slice() };
}

const sortOf = (kind) => (ATTACK_KINDS.includes(kind) ? 'attaque' : kind === 'soin' ? 'soin' : 'armure');

// La carte de cette place de la main peut-elle être jouée maintenant ?
export function canPlay(c, slot) {
  const card = c.hand[slot];
  if (!card) return false;
  if (c.phase === 'defend') return card.kind === 'armure';
  if (c.phase !== 'hero' || c.played.length >= c.perTurn) return false;
  const sort = sortOf(card.kind);
  if (sort === 'armure') return false;
  return c.mode === null || c.mode === sort;
}

// Tour du héros : jouer une carte (aussitôt remplacée). Au maximum de cartes, le tour se résout seul.
export function play(c, slot) {
  if (c.phase !== 'hero' || !canPlay(c, slot)) return false;
  const card = c.hand[slot];
  c.mode ??= sortOf(card.kind);
  c.played.push(card);
  c.hand[slot] = draw(c);
  c.events.push({ type: 'joue', card, slot });
  if (c.played.length >= c.perTurn) endTurn(c);
  return true;
}

// Le héros a-t-il au moins une carte jouable pour son tour ?
export function anyPlayable(c) {
  return c.hand.some((_, i) => canPlay(c, i));
}

// Tour du héros : résoudre les cartes jouées (attaque ou soin), puis l'ennemi agit.
export function endTurn(c) {
  if (c.phase !== 'hero' || !c.played.length) return false;
  const total = c.played.reduce((s, k) => s + k.value, 0);
  if (c.mode === 'attaque') {
    c.enemy.hp = Math.max(0, c.enemy.hp - total);
    c.events.push({ type: 'degats', target: 'enemy', amount: total });
    const poison = c.played.reduce((s, k) => s + k.poison, 0);
    if (poison > 0) {
      c.enemy.poisons.push({ amount: poison, turns: POISON_TURNS });
      c.events.push({ type: 'empoisonne', amount: poison });
    }
  } else {
    const healed = Math.min(total, c.hero.max - c.hero.hp);
    c.hero.hp += healed;
    c.events.push({ type: 'soin', amount: healed });
  }
  c.discard.push(...c.played);
  c.played = [];
  c.mode = null;
  if (c.enemy.hp <= 0) return win(c);
  enemyTurn(c);
  return true;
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
    c.events.push({ type: 'poison', amount: dmg });
    if (c.enemy.hp <= 0) return win(c);
  }
  c.phase = 'defend';
  c.hit = 0;
  c.events.push({ type: 'attaque', name: c.intent.name, hits: c.intent.hits.length });
}

// Parer le coup en cours avec une Armure de la main (slot), ou sans défense (slot = null).
export function defend(c, slot = null) {
  if (c.phase !== 'defend') return false;
  if (slot !== null && !canPlay(c, slot)) return false;
  const strength = c.intent.hits[c.hit];
  const card = slot === null ? null : c.hand[slot];
  const parried = card ? Math.min(strength, card.value) : 0;
  const amount = strength - parried;
  c.hero.hp = Math.max(0, c.hero.hp - amount);
  if (card) {
    c.discard.push(card);
    c.hand[slot] = draw(c);
  }
  c.events.push({ type: 'coup', amount, parried, strength, card, slot, index: c.hit, of: c.intent.hits.length });
  c.hit++;
  if (c.hero.hp <= 0) {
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
