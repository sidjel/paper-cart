import { describe, it, expect } from 'vitest';
import data from '../../src/data/combat.json';
import catalog from '../../src/data/products.json';
import { buildDeck, createCombat, canPlay, play, endTurn, pass, defend, takeEvents, anyPlayable, whyNot, guardOf, chooseMode, unchoose, canChoose, sortsOf, setTarget, inRow } from '../../src/core/combat.js';

// Combat B1 (docs/COMBAT_PROPOSITION.md v4) : deck, main, attaque ou soin (chaque carte agit dès qu'elle est jouée,
// comme dans Baten Kaitos 1), défense coup par coup, bilans, deck vide (tour perdu pour remélanger), Passe, victoire et défaite.

const card = (uid, kind, value, extra = {}) => ({ uid, family: 'x', stage: 'frais', name: `c${uid}`, kind, value, poison: 0, product: null, price: 1, natures: [], ...extra });
const enemy = (hp = 100, hits = [10]) => ({ name: '[TEMP] Essai', hp, moves: [{ id: 'm', name: 'Coup', hits, weight: 1 }] });
// Combat dont on fixe la main et le deck (la pioche prend la fin du deck).
function fixed({ hand, deck = [], hp = 100, hits = [10], heroHp = 100, perTurn = 3, weaponGuard, weaponGuardMax, askMode, drunkMiss }) {
  const c = createCombat({ cards: [], enemy: enemy(hp, hits), heroHp, handSize: hand.length, perTurn, seed: 1, weaponGuard, weaponGuardMax, askMode, drunkMiss });
  c.hand = hand.slice();
  c.deck = deck.slice();
  return c;
}

describe('données du combat', () => {
  it('le panier de B1 a 25 cartes, toutes définies, et chaque image citée existe', () => {
    const cards = buildDeck(data, 'panier-b1');
    expect(cards).toHaveLength(25);
    for (const k of cards) {
      expect(['arme', 'lancer', 'soin', 'armure', 'inutile']).toContain(k.kind);
      if (k.kind === 'inutile') expect(k.value).toBe(0); // la Flaque (choix 2A de l’auteur, suite 12) : elle encombre la main
      else expect(k.value).toBeGreaterThan(0);
      expect(k.price).toBeGreaterThanOrEqual(1);
      expect(k.price).toBeLessThanOrEqual(9);
      if (k.product) expect(catalog.products[k.product], k.product).toBeTruthy();
    }
  });
  it('la Cliente pressée a des PV et des coups de 1 à 3 frappes', () => {
    const e = data.enemies.cliente;
    expect(e.hp).toBeGreaterThan(0);
    for (const m of e.moves) {
      expect(m.hits.length).toBeGreaterThanOrEqual(1);
      expect(m.hits.length).toBeLessThanOrEqual(3);
    }
  });
});

describe('combat B1', () => {
  it('début : main pleine, deck mélangé à graine (même graine = même partie)', () => {
    const cards = buildDeck(data, 'panier-b1');
    const a = createCombat({ cards, enemy: data.enemies.cliente, heroHp: 150, seed: 7 });
    const b = createCombat({ cards, enemy: data.enemies.cliente, heroHp: 150, seed: 7 });
    expect(a.hand).toHaveLength(4);
    expect(a.deck).toHaveLength(21);
    expect(a.hand.map((k) => k.uid)).toEqual(b.hand.map((k) => k.uid));
    expect(a.intent).toEqual(b.intent);
    expect(a.phase).toBe('hero');
  });

  it('la 1re carte fixe la sorte : après une arme, le soin et l’armure sont grisés', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'soin', 20), card(3, 'armure', 5), card(4, 'lancer', 7)], deck: [card(5, 'soin', 1)] });
    expect(canPlay(c, 2)).toBe(false); // armure : jamais pendant son tour
    expect(play(c, 0)).toBe(true);
    expect(canPlay(c, 1)).toBe(false);
    expect(canPlay(c, 3)).toBe(true);
    expect(c.hand[0].uid).toBe(5); // aussitôt remplacée
  });

  it('attaque : chaque carte frappe dès qu’elle est jouée ; à 3 cartes le combo s’arrête, bilan, puis l’ennemi attaque', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'arme', 20), card(3, 'lancer', 30)], hp: 100 });
    play(c, 0);
    expect(c.enemy.hp).toBe(90); // aussitôt (choix 2A de l'auteur, comme Baten Kaitos 1)
    play(c, 1);
    expect(c.enemy.hp).toBe(70);
    expect(c.phase).toBe('hero');
    play(c, 2);
    expect(c.enemy.hp).toBe(40);
    expect(c.phase).toBe('defend'); // limite atteinte : le combo s'arrête seul
    const ev = takeEvents(c);
    expect(ev.map((e) => e.type)).toEqual(['joue', 'degats', 'joue', 'degats', 'joue', 'degats', 'bilan', 'attaque']);
    expect(ev.filter((e) => e.type === 'degats').map((e) => [e.card.uid, e.amount, e.hp])).toEqual([[1, 10, 90], [2, 20, 70], [3, 30, 40]]);
    const bilan = ev.find((e) => e.type === 'bilan');
    expect([bilan.side, bilan.mode, bilan.total, bilan.count, bilan.reason]).toEqual(['hero', 'attaque', 60, 3, 'limite']);
    expect(bilan.parts.map((p) => p.amount)).toEqual([10, 20, 30]);
  });

  it('« Fin du tour » : le joueur arrête après 1 carte ; sans carte jouée, rien ne se passe', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'arme', 20)], deck: [card(3, 'arme', 5)], hp: 100 });
    expect(endTurn(c)).toBe(false);
    play(c, 0);
    expect(endTurn(c)).toBe(true);
    expect(c.phase).toBe('defend');
    expect(takeEvents(c).find((e) => e.type === 'bilan').reason).toBe('fin');
  });

  it('le combo s’arrête seul quand plus aucune carte ne peut suivre', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'soin', 20)], deck: [card(3, 'armure', 5)], hp: 100 });
    play(c, 0); // reste un soin et une armure : rien ne peut suivre une attaque
    expect(c.phase).toBe('defend');
    expect(takeEvents(c).find((e) => e.type === 'bilan').reason).toBe('bloque');
  });

  it('l’ennemi K.O. au milieu du combo : victoire aussitôt, les cartes suivantes ne sont pas jouées', () => {
    const c = fixed({ hand: [card(1, 'arme', 60), card(2, 'arme', 60)], deck: [card(3, 'arme', 5)], hp: 50 });
    play(c, 0);
    expect(c.phase).toBe('won');
    expect(play(c, 1)).toBe(false);
    const ev = takeEvents(c);
    expect(ev.map((e) => e.type)).toEqual(['joue', 'degats', 'bilan', 'victoire']);
    expect(ev[2]).toMatchObject({ total: 50, reason: 'ko' });
  });

  it('soin : rend des PV sans dépasser le maximum', () => {
    const c = fixed({ hand: [card(1, 'soin', 50)], deck: [card(2, 'arme', 1)], heroHp: 100 });
    c.hero.hp = 70;
    expect(canPlay(c, 0)).toBe(false); // la cible est la Cliente (par défaut) : un soin ne se joue pas sur elle ici
    setTarget(c, 'hero'); // tu te vises (choix 1A, 16/12)
    play(c, 0); // aussitôt ; l'arme piochée ne peut pas suivre un soin : fin du combo
    expect(c.hero.hp).toBe(100);
    expect(c.phase).toBe('defend');
  });

  it('défense : chaque coup se pare avec une armure, ou sans défense', () => {
    const c = fixed({ hand: [card(1, 'arme', 1), card(2, 'armure', 15)], deck: [card(3, 'lancer', 1), card(4, 'arme', 1), card(5, 'arme', 1)], hits: [20, 20], heroHp: 100 });
    play(c, 0);
    endTurn(c);
    takeEvents(c);
    expect(canPlay(c, 0)).toBe(false); // un Lancer ne pare pas
    defend(c, 1);
    expect(c.hero.hp).toBe(95);
    defend(c, null);
    expect(c.hero.hp).toBe(75);
    expect(c.phase).toBe('hero');
    // bilan de son attaque : force totale, paré, perdu
    const bilan = takeEvents(c).find((e) => e.type === 'bilan');
    expect(bilan).toMatchObject({ side: 'enemy', strength: 40, parried: 15, total: 25, of: 2 });
    expect(bilan.parts.map((p) => [p.strength, p.parried, p.amount, p.card?.uid ?? null])).toEqual([[20, 15, 5, 2], [20, 0, 20, null]]);
  });

  it('poison : X dégâts au début de chacun des 3 tours suivants de l’ennemi', () => {
    const fill = Array.from({ length: 10 }, (_, i) => card(10 + i, 'arme', 1));
    const c = fixed({ hand: [card(1, 'lancer', 5, { poison: 10 })], deck: fill, hp: 100, hits: [1] });
    play(c, 0);
    endTurn(c); // 5 + 10 de poison au début de son tour
    expect(c.enemy.hp).toBe(85);
    for (let t = 0; t < 3; t++) {
      defend(c, null);
      play(c, 0);
      endTurn(c);
    }
    expect(c.enemy.hp).toBe(85 - 3 - 20); // 3 attaques de 1, puis 2 poisons encore
  });

  it('Passe : jeter des cartes en pioche autant, puis l’ennemi attaque', () => {
    const c = fixed({ hand: [card(1, 'armure', 5), card(2, 'armure', 5)], deck: [card(3, 'arme', 9)] });
    expect(anyPlayable(c)).toBe(false);
    expect(pass(c, [0])).toBe(true);
    expect(c.hand[0].uid).toBe(3);
    expect(c.discard.map((k) => k.uid)).toEqual([1]);
    expect(c.phase).toBe('defend');
  });

  it('deck vide : le tour suivant du héros remélange la défausse (tour perdu)', () => {
    const c = fixed({ hand: [card(1, 'arme', 1), card(2, 'arme', 1)], deck: [], hits: [1] });
    play(c, 0); // pas de carte pour la remplacer
    expect(c.hand[0]).toBeNull();
    endTurn(c);
    defend(c, null);
    // Le tour du héros est perdu : la défausse est remélangée, la main remplie, l'ennemi attaque.
    expect(c.phase).toBe('defend');
    expect(c.hand[0]).not.toBeNull();
    expect(takeEvents(c).map((e) => e.type)).toContain('melange');
  });

  it('victoire à 0 PV de l’ennemi, défaite à 0 PV du héros', () => {
    const w = fixed({ hand: [card(1, 'arme', 200)], deck: [card(2, 'arme', 1)], hp: 100 });
    play(w, 0);
    expect(w.phase).toBe('won');
    const l = fixed({ hand: [card(1, 'arme', 1)], deck: [card(2, 'arme', 1)], hits: [500], heroHp: 100 });
    play(l, 0);
    endTurn(l);
    defend(l, null);
    expect(l.phase).toBe('lost');
    expect(defend(l, null)).toBe(false);
  });
});

describe('pourquoi une carte est grisée (B1.1 : la description l’explique)', () => {
  it('à son tour : armure, autre sorte ; en défense : armures et armes, pas les soins', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'soin', 10), card(3, 'armure', 10), card(4, 'arme', 10)], deck: [card(5, 'arme', 1), card(6, 'arme', 1), card(7, 'arme', 1)], perTurn: 2, hits: [5] });
    expect(whyNot(c, 0)).toBe(null);
    expect(whyNot(c, 2)).toBe('armure');
    play(c, 0);
    expect(whyNot(c, 1)).toBe('attaque');
    endTurn(c);
    expect(c.phase).toBe('defend');
    expect(whyNot(c, 1)).toBe('defense');
    expect(whyNot(c, 2)).toBe(null);
    expect(whyNot(c, 3)).toBe(null); // une Arme pare en urgence
  });
  it('une place vide n’a pas de raison', () => {
    const c = fixed({ hand: [null, card(1, 'arme', 10)] });
    expect(whyNot(c, 0)).toBe(null);
  });
});

describe('armes qui parent en urgence (choix 5A de l’auteur, séance 120)', () => {
  it('une Arme pare un tiers de sa force, jamais plus que le plafond ; une Armure pare toute sa force', () => {
    const c = fixed({ hand: [card(1, 'arme', 30)] });
    expect(guardOf(c, card(2, 'arme', 30))).toBe(10);
    expect(guardOf(c, card(3, 'arme', 80))).toBe(15); // plafond : la plus faible Armure
    expect(guardOf(c, card(4, 'armure', 40))).toBe(40);
    expect(guardOf(c, card(5, 'lancer', 30))).toBe(0);
    expect(guardOf(c, card(6, 'soin', 30))).toBe(0);
    expect(guardOf(c, card(7, 'arme', 30, { parry: 35 }))).toBe(35); // rare arme qui pare comme une armure
  });
  it('au tour de l’ennemi, l’Arme pare une partie du coup puis part à la défausse', () => {
    const c = fixed({ hand: [card(1, 'lancer', 1), card(2, 'arme', 30)], deck: [card(3, 'soin', 1), card(4, 'soin', 1), card(8, 'soin', 1)], hits: [25], heroHp: 100 });
    play(c, 0);
    endTurn(c);
    takeEvents(c);
    expect(c.phase).toBe('defend');
    expect(canPlay(c, 1)).toBe(true);
    defend(c, 1);
    expect(c.hero.hp).toBe(85); // 25 − 10
    const coup = takeEvents(c).find((e) => e.type === 'coup');
    expect(coup).toMatchObject({ parried: 10, guard: 10, amount: 15 });
    expect(coup.card.uid).toBe(2);
    expect(c.hand.some((k) => k?.uid === 2)).toBe(false); // elle a quitté la main
  });
  it('réglée à 0, une Arme ne pare plus', () => {
    const c = fixed({ hand: [card(1, 'lancer', 1), card(2, 'arme', 30)], deck: [card(3, 'soin', 1), card(4, 'soin', 1)], weaponGuard: 0 });
    play(c, 0);
    endTurn(c);
    expect(c.phase).toBe('defend');
    expect(canPlay(c, 1)).toBe(false);
  });
});

describe('steak haché cru : il nourrit, mais donne mal au ventre (choix de l’auteur, séance 120)', () => {
  it('soin aussitôt, puis des dégâts au début de chacun des 3 tours suivants du héros', () => {
    const steak = card(1, 'soin', 40, { sick: 10 });
    const c = fixed({ hand: [steak, card(2, 'armure', 50), card(3, 'armure', 50), card(4, 'armure', 50)], deck: Array.from({ length: 12 }, (_, i) => card(10 + i, 'armure', 50)), heroHp: 100, hits: [5] });
    c.hero.hp = 50;
    setTarget(c, 'hero');
    play(c, 0); // reste des armures : le combo s'arrête seul
    expect(c.hero.hp).toBe(90);
    let ev = takeEvents(c);
    expect(ev.map((e) => e.type)).toContain('malade');
    for (let t = 0; t < 3; t++) {
      defend(c, c.hand.findIndex((k) => k && k.kind === 'armure')); // l'armure pare le coup de 5
      ev = takeEvents(c);
      expect(ev.find((e) => e.type === 'malaise')?.amount, `tour ${t + 1}`).toBe(10);
      if (t < 2) pass(c, [c.hand.findIndex(Boolean)]);
    }
    expect(c.hero.hp).toBe(60);
    expect(c.hero.sick).toEqual([]);
  });
});

describe('d’abord « Attaquer » ou « Se soigner », puis les cartes (choix de l’auteur, séance 120, suite 10)', () => {
  const hand = () => [card(1, 'arme', 10), card(2, 'soin', 20), card(3, 'armure', 5), card(4, 'lancer', 7)];

  it('avant le choix, aucune carte ne se joue ; après, seulement celles de la sorte choisie', () => {
    const c = fixed({ hand: hand(), deck: [card(5, 'soin', 1)], askMode: true });
    expect(anyPlayable(c)).toBe(false);
    expect(whyNot(c, 0)).toBe('choix');
    expect(whyNot(c, 2)).toBe('armure');
    expect(canChoose(c, 'attaque') && canChoose(c, 'soin')).toBe(true);
    expect(chooseMode(c, 'soin')).toBe(true);
    expect(canPlay(c, 1)).toBe(true);
    expect(canPlay(c, 0)).toBe(false);
    expect(whyNot(c, 0)).toBe('soin');
  });

  it('« Annuler » revient au choix tant qu’aucune carte n’est jouée', () => {
    const c = fixed({ hand: hand(), deck: [card(5, 'arme', 1), card(6, 'arme', 1)], askMode: true });
    chooseMode(c, 'soin');
    expect(unchoose(c)).toBe(true);
    expect(c.mode).toBe(null);
    chooseMode(c, 'attaque');
    play(c, 0);
    expect(unchoose(c)).toBe(false);
    expect(c.mode).toBe('attaque');
  });

  it('une sorte sans carte dans la main ne se choisit pas', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'armure', 5)], askMode: true });
    expect(canChoose(c, 'soin')).toBe(false);
    expect(chooseMode(c, 'soin')).toBe(false);
    expect(chooseMode(c, 'armure')).toBe(false);
  });

  it('après une Passe, le tour suivant redemande la sorte', () => {
    const c = fixed({ hand: hand(), deck: Array.from({ length: 6 }, (_, i) => card(10 + i, 'armure', 50)), askMode: true, hits: [5] });
    chooseMode(c, 'attaque');
    pass(c, [1]);
    defend(c, null);
    expect(c.phase).toBe('hero');
    expect(c.mode).toBe(null);
  });
});

describe('Bière Secouée : à lancer, ou à boire (soin, mais ivre) (choix 2A de l’auteur, séance 120, suite 10)', () => {
  const biere = (uid = 1) => card(uid, 'lancer', 35, { heal: 15, drunk: 2 });
  const armures = (n) => Array.from({ length: n }, (_, i) => card(50 + i, 'armure', 50));

  it('elle sert aux deux sortes : lancée, 35 dégâts ; bue, +15 PV et ivre pour 2 attaques', () => {
    expect(sortsOf(biere())).toEqual(['attaque', 'soin']);
    const a = fixed({ hand: [biere(), card(2, 'armure', 5)], deck: armures(3), askMode: true });
    chooseMode(a, 'attaque');
    play(a, 0);
    expect(a.enemy.hp).toBe(65);
    const b = fixed({ hand: [biere(), card(2, 'armure', 5)], deck: armures(3), askMode: true });
    b.hero.hp = 50;
    chooseMode(b, 'soin');
    play(b, 0);
    expect(b.hero.hp).toBe(65);
    expect(b.hero.drunk).toBe(2);
    expect(takeEvents(b).find((e) => e.type === 'ivre')?.attacks).toBe(2);
  });

  it('ivre : chacune des 2 attaques suivantes peut rater (chance réglable), la 3e frappe normalement', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'arme', 10), card(3, 'arme', 10)], deck: armures(3), drunkMiss: 1 });
    c.hero.drunk = 2;
    play(c, 0);
    play(c, 1);
    play(c, 2);
    const ev = takeEvents(c);
    expect(ev.filter((e) => e.type === 'rate')).toHaveLength(2);
    expect(c.enemy.hp).toBe(90);
    expect(c.hero.drunk).toBe(0);
    expect(ev.find((e) => e.type === 'bilan' && e.side === 'hero').parts.map((p) => p.missed)).toEqual([true, true, false]);
  });

  it('réglée à 0, l’ivresse ne fait rater aucune attaque (elle passe quand même)', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'arme', 10)], deck: armures(2), drunkMiss: 0 });
    c.hero.drunk = 2;
    play(c, 0);
    play(c, 1);
    expect(c.enemy.hp).toBe(80);
    expect(c.hero.drunk).toBe(0);
  });
});

describe('baguettes (choix de l’auteur, séance 120, suite 10)', () => {
  it('fraîche : Soin 15 ; dure : Soin 5 ; rassise : inutilisable (elle encombre la main)', () => {
    const b = data.families.baguette.stages;
    expect([b.frais.kind, b.frais.value, b.mur.kind, b.mur.value, b.pourri.kind]).toEqual(['soin', 15, 'soin', 5, 'inutile']);
    const rassise = card(1, 'inutile', 0);
    expect(sortsOf(rassise)).toEqual([]);
    const c = fixed({ hand: [rassise, card(2, 'arme', 10)], askMode: true });
    expect(whyNot(c, 0)).toBe('inutile');
    expect(canChoose(c, 'soin')).toBe(false);
    chooseMode(c, 'attaque');
    expect(canPlay(c, 0)).toBe(false);
    expect(guardOf(c, rassise)).toBe(0);
  });
  it('la Bière Secouée des données se boit : Soin 15, ivre pour 2 attaques', () => {
    const k = data.families.biere.stages.mur;
    expect([k.kind, k.value, k.heal, k.drunk]).toEqual(['lancer', 35, 15, 2]);
  });
});

describe('Boîte de Céréales et Lait (demande de l’auteur, séance 120, suite 11)', () => {
  it('la Boîte de Céréales protège de 5 ou se mange (+5 PV) ; le Lait seul soigne 10', () => {
    const f = data.families;
    expect([f.cereales.stages.frais.kind, f.cereales.stages.frais.value, f.cereales.stages.frais.heal]).toEqual(['armure', 5, 5]);
    expect([f.lait.stages.frais.kind, f.lait.stages.frais.value]).toEqual(['soin', 10]);
    const boite = card(1, 'armure', 5, { heal: 5 });
    expect(sortsOf(boite)).toEqual(['soin']);
    const c = fixed({ hand: [boite, card(2, 'arme', 10)], askMode: true });
    c.hero.hp = 50;
    chooseMode(c, 'soin');
    expect(canPlay(c, 0)).toBe(true);
    play(c, 0);
    expect(c.hero.hp).toBe(55);
  });
});

describe('chiffre de 1 à 9 tiré au hasard à chaque pioche (choix de l’auteur, séance 120, suite 16)', () => {
  const deck = () => Array.from({ length: 40 }, (_, i) => card(i, 'arme', 10));
  it('chaque carte piochée a un chiffre de 1 à 9, et les cartes identiques n’ont pas toutes le même', () => {
    const c = createCombat({ cards: deck(), enemy: enemy(), heroHp: 100, handSize: 4, seed: 7 });
    const nums = [];
    for (let t = 0; t < 8; t++) {
      for (const k of c.hand) nums.push(k.num);
      play(c, 0); // la carte jouée est remplacée par une nouvelle, avec son propre chiffre
      while (c.phase === 'defend') defend(c, null);
    }
    expect(nums.every((n) => Number.isInteger(n) && n >= 1 && n <= 9)).toBe(true);
    expect(new Set(nums).size).toBeGreaterThan(4);
  });
  it('même graine, mêmes chiffres (et même ordre du deck) ; autre graine, autres chiffres', () => {
    const run = (seed) => {
      const c = createCombat({ cards: deck(), enemy: enemy(), heroHp: 100, seed });
      return { nums: c.hand.map((k) => k.num), uids: c.hand.map((k) => k.uid), r: c.rng.next() };
    };
    expect(run(3)).toEqual(run(3));
    expect(run(3).nums).not.toEqual(run(4).nums);
  });
  it('la carte du dessus du panier a déjà son chiffre (« Ensuite », 17/12), le même une fois piochée', () => {
    const c = createCombat({ cards: buildDeck(data, 'panier-b1', catalog), enemy: enemy(1000, [10]), heroHp: 100, seed: 3, rows: true, discardPlay: true });
    for (let n = 0; n < 6; n++) {
      const top = c.deck.at(-1);
      expect(Number.isInteger(top.num)).toBe(true);
      const num = top.num;
      const i = c.hand.findIndex((k, s) => canPlay(c, s) && sortsOf(k).includes('attaque'));
      if (i < 0 || c.phase !== 'hero') break;
      play(c, i);
      expect(c.hand[i]).toBe(top);
      expect(c.hand[i].num).toBe(num);
      if (c.phase !== 'hero') break;
    }
  });
});

// Comme Baten Kaitos (choix 2 et 4A de l'auteur, 15/12) : une carte qui ne sert pas se joue pour s'en débarrasser,
// et les chiffres des cartes (paires, suites) donnent un bonus, en attaque comme en défense.
describe('cible du tour (choix 1A, 16/12, comme Baten Kaitos 1)', () => {
  const mk = (hand) => {
    const c = createCombat({ cards: [], enemy: enemy(100, [10]), heroHp: 100, handSize: hand.length, seed: 1, discardPlay: true, healFoe: true });
    c.hand = hand.slice();
    c.deck = [card(9, 'armure', 1), card(10, 'armure', 1), card(11, 'armure', 1)];
    c.hero.hp = 50;
    return c;
  };
  it('sur toi : seuls les soins, l’attaque est grisée avec sa raison ; la cible ne change plus après la 1re carte', () => {
    const c = mk([card(1, 'arme', 10), card(2, 'soin', 20), card(3, 'soin', 5)]);
    expect(c.target).toBe('enemy');
    expect(setTarget(c, 'hero')).toBe(true);
    expect(canPlay(c, 0)).toBe(false);
    expect(whyNot(c, 0)).toBe('cible');
    play(c, 1);
    expect(c.hero.hp).toBe(70);
    expect(c.mode).toBe('soin');
    expect(setTarget(c, 'enemy')).toBe(false);
  });
  it('sur elle : la Bière (deux usages) est lancée ; un soin la soigne (3C) ; au tour suivant, la cible revient sur elle', () => {
    const beer = card(1, 'lancer', 35, { heal: 15, drunk: 2 });
    const c = mk([beer, card(2, 'soin', 20), card(3, 'arme', 5)]);
    play(c, 0);
    expect(c.enemy.hp).toBe(65);
    expect(c.hero.drunk).toBe(0);
    setTarget(c, 'hero');
    expect(c.target).toBe('enemy');
    endTurn(c);
    expect(c.target).toBe('enemy');
  });
});

describe('comme Baten Kaitos : carte jetée et bonus des chiffres', () => {
  const bk = (o) => {
    const c = createCombat({ cards: [], enemy: enemy(o.hp ?? 100, o.hits ?? [10]), heroHp: o.heroHp ?? 100, handSize: o.hand.length, seed: 1, discardPlay: true, prizes: true, healFoe: true });
    c.hand = o.hand.slice();
    c.deck = (o.deck ?? []).slice();
    return c;
  };
  it('à ton tour, une Armure se joue sans effet et arrête le combo', () => {
    const c = bk({ hand: [card(1, 'arme', 10), card(2, 'armure', 5)], deck: [card(3, 'arme', 4)] });
    expect(canPlay(c, 1)).toBe(true);
    expect(whyNot(c, 1)).toBeNull();
    play(c, 0);
    play(c, 1);
    const ev = takeEvents(c);
    expect(ev.some((e) => e.type === 'jetee')).toBe(true);
    expect(c.enemy.hp).toBe(90);
    expect(c.phase).toBe('defend'); // le combo s'est arrêté
    expect(c.discard.map((k) => k.uid)).toContain(2);
  });
  it('une carte qui ne sert pas ne prolonge pas le combo (« bloqué » : seule une carte utile compte)', () => {
    const c = bk({ hand: [card(1, 'arme', 10), card(2, 'armure', 5)] });
    play(c, 0); // plus de pioche : il reste l'Armure seule
    expect(c.phase).toBe('defend');
  });
  it('en défense, une carte qui ne pare pas se jette pour en piocher une autre ; le coup attend', () => {
    const c = bk({ hand: [card(1, 'soin', 10)], deck: [card(2, 'armure', 8)], hits: [10] });
    Object.assign(c, { phase: 'defend', hit: 0, blows: [] });
    expect(canPlay(c, 0)).toBe(true);
    const hit = c.hit;
    defend(c, 0);
    expect(c.hit).toBe(hit);
    expect(c.phase).toBe('defend');
    expect(c.hand[0].uid).toBe(2); // une Armure piochée, qui pare le même coup
    expect(c.hero.hp).toBe(100);
  });
  it('3C : un soin glissé dans une attaque soigne la Cliente, sans prolonger le combo de lui-même', () => {
    const c = bk({ hand: [card(1, 'arme', 30, { num: 1 }), card(2, 'soin', 10, { num: 5 }), card(3, 'arme', 5, { num: 9 })], hp: 100 });
    play(c, 0); // attaque : 100 → 70
    expect(canPlay(c, 1)).toBe(true);
    play(c, 1); // la Banane la soigne : 70 → 80
    const ev = takeEvents(c);
    expect(ev.find((e) => e.type === 'soinElle')).toMatchObject({ amount: 10, hp: 80 });
    expect(c.enemy.hp).toBe(80);
    play(c, 2);
    const bilan = takeEvents(c).find((e) => e.type === 'bilan');
    expect(bilan.total).toBe(30 - 10 + 5);
    expect(bilan.parts[1]).toMatchObject({ amount: -10, healFoe: true });
  });
  it('3C : il ne reste qu’un soin en main pendant l’attaque, le combo s’arrête (« bloqué »)', () => {
    const c = bk({ hand: [card(1, 'arme', 30), card(2, 'soin', 10)], hp: 100 });
    play(c, 0);
    expect(c.phase).toBe('defend');
  });
  it('attaque : une suite de 2 rapporte 13 % du total en plus', () => {
    const c = bk({ hand: [card(1, 'arme', 50, { num: 6 }), card(2, 'arme', 50, { num: 5 })], hp: 300 });
    play(c, 0);
    play(c, 1);
    endTurn(c);
    const ev = takeEvents(c);
    const prix = ev.find((e) => e.type === 'prix');
    expect(prix).toMatchObject({ side: 'hero', name: 'Suite de 2', pct: 13, amount: 13 });
    expect(c.enemy.hp).toBe(300 - 100 - 13);
    expect(ev.find((e) => e.type === 'bilan' && e.side === 'hero').total).toBe(113);
  });
  it('défense : une paire de parades rend une partie des dégâts reçus', () => {
    const c = bk({ hand: [card(1, 'armure', 5, { num: 3 }), card(2, 'armure', 5, { num: 3 })], hits: [55, 55], heroHp: 200 });
    Object.assign(c, { phase: 'defend', hit: 0, blows: [] });
    defend(c, 0);
    defend(c, 1);
    const ev = takeEvents(c);
    expect(ev.find((e) => e.type === 'prix')).toMatchObject({ side: 'enemy', name: 'Paire', pct: 9, amount: 9 }); // 9 % de 100
    expect(c.hero.hp).toBe(200 - 100 + 9);
  });
});

describe('main en lignes (proposition de l’auteur, 16/12) : on ne peut pas se tromper de carte', () => {
  const mk = (hand) => {
    const c = createCombat({ cards: [], enemy: enemy(100, [10]), heroHp: 100, handSize: hand.length, seed: 1, discardPlay: true, healFoe: true, rows: true });
    c.hand = hand.slice();
    c.deck = [card(9, 'armure', 1), card(10, 'armure', 1), card(11, 'armure', 1)];
    c.hero.hp = 50;
    return c;
  };
  it('elle visée : les attaques devant, les soins dans leur ligne ; l’Armure pas jouable ; jamais de soin pour elle', () => {
    const c = mk([card(1, 'arme', 10), card(2, 'soin', 20), card(3, 'armure', 5), card(4, 'inutile', 0)]);
    expect(c.healFoe).toBe(false);
    expect([0, 1, 2].map((i) => inRow(c, c.hand[i]))).toEqual([true, false, false]);
    expect([0, 1, 2, 3].map((i) => canPlay(c, i))).toEqual([true, true, false, true]); // 1re carte : un soin aussi (17/12) ; l'inutile se joue pour s'en débarrasser
    c.hand[3] = card(5, 'arme', 10); // une autre attaque : le combo continue
    play(c, 0); // une attaque : le combo est une attaque
    expect(c.phase).toBe('hero');
    expect([1, 2, 3].map((i) => canPlay(c, i))).toEqual([false, false, true]);
  });
  it('la 1re carte décide (17/12) : un soin joué en 1er, elle visée, te soigne ; ensuite, plus d’attaque', () => {
    const c = mk([card(1, 'arme', 10), card(2, 'soin', 20), card(3, 'soin', 5)]);
    expect(c.target).toBe('enemy');
    expect(play(c, 1)).toBe(true);
    expect(c.target).toBe('hero');
    expect(c.mode).toBe('soin');
    expect(c.hero.hp).toBe(70);
    expect(c.enemy.hp).toBe(100);
    expect([canPlay(c, 0), canPlay(c, 2)]).toEqual([false, true]);
  });
  it('une attaque jouée en 1er, toi visé : elle frappe la Cliente', () => {
    const c = mk([card(1, 'arme', 10), card(2, 'soin', 20)]);
    setTarget(c, 'hero');
    expect([canPlay(c, 0), canPlay(c, 1)]).toEqual([true, true]);
    play(c, 0);
    expect(c.target).toBe('enemy');
    expect(c.enemy.hp).toBe(90);
    expect(canPlay(c, 1)).toBe(false);
  });
  it('une carte double (la Bière) suit la cible : lancée sur elle, bue sur toi', () => {
    const beer = () => ({ ...card(5, 'lancer', 30), heal: 15 });
    const a = mk([beer(), card(2, 'soin', 20)]);
    play(a, 0);
    expect([a.enemy.hp, a.hero.hp]).toEqual([70, 50]);
    const b = mk([beer(), card(2, 'soin', 20)]);
    setTarget(b, 'hero');
    play(b, 0);
    expect([b.enemy.hp, b.hero.hp]).toEqual([100, 65]);
  });
  it('à son tour : ce qui pare devant (Armure, Arme) ; un soin reste derrière et ne se jette pas', () => {
    const c = mk([card(1, 'arme', 30), card(2, 'soin', 20), card(3, 'armure', 5)]);
    play(c, 0);
    endTurn(c);
    expect(c.phase).toBe('defend');
    expect([0, 1, 2].map((i) => canPlay(c, i))).toEqual([true, false, true]);
    expect(defend(c, 1)).toBe(false);
  });
});

describe('fourchette cachée des attaques (choix 7C, 16/12)', () => {
  const mk = (spread) => createCombat({ cards: buildDeck(data, 'panier-b1', catalog), enemy: enemy(1000, [10]), heroHp: 100, seed: 7, spread });
  it('le tirage des cartes ne change pas avec la fourchette', () => {
    expect(mk(0.15).hand.map((k) => k.uid)).toEqual(mk(0).hand.map((k) => k.uid));
  });
  it('une attaque frappe dans value ± 15 %, sans fourchette : sa valeur exacte', () => {
    for (const spread of [0, 0.15]) {
      const c = mk(spread);
      const i = c.hand.findIndex((k) => sortsOf(k).includes('attaque'));
      const k = c.hand[i];
      const before = c.enemy.hp;
      expect(play(c, i)).toBe(true);
      const hit = before - c.enemy.hp;
      if (spread === 0) expect(hit).toBe(k.value);
      else {
        expect(hit).toBeGreaterThanOrEqual(Math.round(k.value * 0.85));
        expect(hit).toBeLessThanOrEqual(Math.round(k.value * 1.15));
      }
    }
  });
});

describe('main en lignes : la cible suit la main (16/12)', () => {
  it('sans carte d’attaque mais avec un soin : la cible passe sur toi au début du tour', () => {
    const c = createCombat({ cards: [card(1, 'soin', 20), card(2, 'soin', 10), card(3, 'armure', 5), card(4, 'soin', 30)], enemy: enemy(100, [10]), heroHp: 100, handSize: 4, seed: 1, discardPlay: true, rows: true });
    expect(c.target).toBe('hero');
    expect(c.hand.some((_, i) => canPlay(c, i))).toBe(true);
  });
  it('avec une carte d’attaque : la cible reste sur elle', () => {
    const c = createCombat({ cards: [card(1, 'soin', 20), card(2, 'arme', 10), card(3, 'armure', 5), card(4, 'soin', 30)], enemy: enemy(100, [10]), heroHp: 100, handSize: 4, seed: 1, discardPlay: true, rows: true });
    expect(c.target).toBe('enemy');
  });
  it('sans les lignes : rien ne change', () => {
    const c = createCombat({ cards: [card(1, 'soin', 20), card(2, 'soin', 10)], enemy: enemy(100, [10]), heroHp: 100, handSize: 2, seed: 1, discardPlay: true });
    expect(c.target).toBe('enemy');
  });
});

describe('bonus de vitesse (choix 9A, 16/12)', () => {
  const mk = () => createCombat({ cards: [card(1, 'arme', 20), card(2, 'arme', 40), card(3, 'arme', 30), card(4, 'arme', 10), card(5, 'arme', 10)], enemy: enemy(1000, [10]), heroHp: 100, handSize: 4, seed: 1, quickBonus: 0.05 });
  const hitOf = (c, i, quick) => {
    const before = c.enemy.hp;
    play(c, i, quick);
    return before - c.enemy.hp;
  };
  it('la carte suivante du combo jouée vite : +5 % ; la 1re carte n’en a jamais', () => {
    const c = mk();
    const [a, b] = [c.hand[0].value, c.hand[1].value];
    expect(hitOf(c, 0, true)).toBe(a); // 1re carte : pas de bonus
    expect(hitOf(c, 1, true)).toBe(Math.round(b * 1.05));
    const e = takeEvents(c).filter((x) => x.type === 'degats');
    expect(e.map((x) => x.quick)).toEqual([false, true]);
  });
  it('le bilan montre le bonus de vitesse à part (17/12) : cartes vite, pourcentage, dégâts en plus', () => {
    const c = mk();
    const b = c.hand[1].value;
    hitOf(c, 0, true);
    hitOf(c, 1, true);
    endTurn(c);
    const bilan = takeEvents(c).find((x) => x.type === 'bilan');
    expect(bilan.quick).toEqual({ cards: 1, pct: 5, amount: Math.round(b * 1.05) - b });
  });
  it('sans carte jouée vite : pas de ligne de vitesse au bilan', () => {
    const c = mk();
    hitOf(c, 0, false);
    hitOf(c, 1, false);
    endTurn(c);
    expect(takeEvents(c).find((x) => x.type === 'bilan').quick).toBeNull();
  });
  it('pas vite : sa valeur', () => {
    const c = mk();
    hitOf(c, 0, false);
    const b = c.hand[1].value;
    expect(hitOf(c, 1, false)).toBe(b);
  });
});

describe('cartes à plusieurs coups (choix 5A, 16/12 : Ciseaux 2, Lames de Rasoir 3)', () => {
  it('les données : Ciseaux 2 coups, Lames de Rasoir 3, les autres 1', () => {
    const deck = buildDeck(data, 'panier-b1');
    const of = (n) => deck.find((k) => k.name === n).strikes;
    expect([of('Ciseaux'), of('Lames de Rasoir'), of('Balai')]).toEqual([2, 3, 1]);
  });
  it('la valeur est partagée entre les coups, un événement par coup', () => {
    const c = createCombat({ cards: [card(1, 'arme', 40, { strikes: 3 }), card(2, 'arme', 10)], enemy: enemy(1000, [10]), heroHp: 100, handSize: 2, seed: 1 });
    const i = c.hand.findIndex((k) => k.strikes === 3);
    takeEvents(c);
    play(c, i);
    const hits = takeEvents(c).filter((e) => e.type === 'degats');
    expect(hits.map((e) => e.amount)).toEqual([13, 14, 13]);
    expect(hits.map((e) => `${e.strike + 1}/${e.strikes}`)).toEqual(['1/3', '2/3', '3/3']);
    expect(c.enemy.hp).toBe(960);
    expect(c.played[0].amount).toBe(40);
  });
  it('elle tombe au 2e coup : le 3e n’est pas porté', () => {
    const c = createCombat({ cards: [card(1, 'arme', 60, { strikes: 3 }), card(2, 'arme', 10)], enemy: enemy(30, [10]), heroHp: 100, handSize: 2, seed: 1 });
    takeEvents(c);
    play(c, c.hand.findIndex((k) => k.strikes === 3));
    expect(takeEvents(c).filter((e) => e.type === 'degats').length).toBe(2);
    expect(c.phase).toBe('won');
  });
});

describe('montée bronze, argent, or, ajoutée au bonus des chiffres (17/12)', () => {
  const mk = (cards) => createCombat({ cards, enemy: enemy(1000, [10]), heroHp: 100, handSize: cards.length, seed: 1, prizes: true, climb: [5, 15] });
  it('bronze, argent, or : +15 % sur le total du combo', () => {
    const c = mk([card(1, 'arme', 20), card(2, 'arme', 30), card(3, 'arme', 40)]);
    c.hand = [c.hand.find((k) => k.value === 20), c.hand.find((k) => k.value === 30), c.hand.find((k) => k.value === 40)];
    c.hand.forEach((k, i) => (k.num = [1, 5, 9][i])); // pas de figure de chiffres
    takeEvents(c);
    for (const i of [0, 1, 2]) play(c, i);
    const bilan = takeEvents(c).find((e) => e.type === 'bilan');
    expect(bilan.prize).toMatchObject({ name: 'Montée de 3', pct: 15, amount: 14 }); // 90 × 15 %
  });
  it('avec une suite de chiffres : les deux s’ajoutent', () => {
    const c = mk([card(1, 'arme', 20), card(2, 'arme', 30), card(3, 'arme', 10)]);
    c.hand = [c.hand.find((k) => k.value === 20), c.hand.find((k) => k.value === 30), c.hand.find((k) => k.value === 10)];
    c.hand[0].num = 5;
    c.hand[1].num = 6;
    takeEvents(c);
    play(c, 0);
    play(c, 1);
    endTurn(c);
    const bilan = takeEvents(c).find((e) => e.type === 'bilan');
    expect(bilan.prize).toMatchObject({ name: 'Suite de 2 + Montée de 2', pct: 18 }); // 13 + 5
  });
});
