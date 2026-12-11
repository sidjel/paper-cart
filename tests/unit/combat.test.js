import { describe, it, expect } from 'vitest';
import data from '../../src/data/combat.json';
import catalog from '../../src/data/products.json';
import { buildDeck, createCombat, canPlay, play, endTurn, pass, defend, takeEvents, anyPlayable } from '../../src/core/combat.js';

// Combat B1 (docs/COMBAT_PROPOSITION.md v4) : deck, main, attaque ou soin, défense coup par coup,
// deck vide (tour perdu pour remélanger), Passe, victoire et défaite.

const card = (uid, kind, value, extra = {}) => ({ uid, family: 'x', stage: 'frais', name: `c${uid}`, kind, value, poison: 0, product: null, price: 1, natures: [], ...extra });
const enemy = (hp = 100, hits = [10]) => ({ name: '[TEMP] Essai', hp, moves: [{ id: 'm', name: 'Coup', hits, weight: 1 }] });
// Combat dont on fixe la main et le deck (la pioche prend la fin du deck).
function fixed({ hand, deck = [], hp = 100, hits = [10], heroHp = 100, perTurn = 3 }) {
  const c = createCombat({ cards: [], enemy: enemy(hp, hits), heroHp, handSize: hand.length, perTurn, seed: 1 });
  c.hand = hand.slice();
  c.deck = deck.slice();
  return c;
}

describe('données du combat', () => {
  it('le panier de B1 a 25 cartes, toutes définies, et chaque image citée existe', () => {
    const cards = buildDeck(data, 'panier-b1');
    expect(cards).toHaveLength(25);
    for (const k of cards) {
      expect(['arme', 'lancer', 'soin', 'armure']).toContain(k.kind);
      expect(k.value).toBeGreaterThan(0);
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

  it('attaque : la somme des cartes ; au 3e coup le tour se résout et l’ennemi attaque', () => {
    const c = fixed({ hand: [card(1, 'arme', 10), card(2, 'arme', 20), card(3, 'lancer', 30)], hp: 100 });
    play(c, 0);
    play(c, 1);
    expect(c.phase).toBe('hero');
    play(c, 2);
    expect(c.enemy.hp).toBe(40);
    expect(c.phase).toBe('defend');
    expect(takeEvents(c).map((e) => e.type)).toEqual(['joue', 'joue', 'joue', 'degats', 'attaque']);
  });

  it('soin : rend des PV sans dépasser le maximum', () => {
    const c = fixed({ hand: [card(1, 'soin', 50)], deck: [card(2, 'arme', 1)], heroHp: 100 });
    c.hero.hp = 70;
    play(c, 0);
    endTurn(c);
    expect(c.hero.hp).toBe(100);
  });

  it('défense : chaque coup se pare avec une armure, ou sans défense', () => {
    const c = fixed({ hand: [card(1, 'arme', 1), card(2, 'armure', 15)], deck: [card(3, 'arme', 1), card(4, 'arme', 1), card(5, 'arme', 1)], hits: [20, 20], heroHp: 100 });
    play(c, 0);
    endTurn(c);
    expect(canPlay(c, 0)).toBe(false); // une arme ne pare pas
    defend(c, 1);
    expect(c.hero.hp).toBe(95);
    defend(c, null);
    expect(c.hero.hp).toBe(75);
    expect(c.phase).toBe('hero');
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
    endTurn(w);
    expect(w.phase).toBe('won');
    const l = fixed({ hand: [card(1, 'arme', 1)], deck: [card(2, 'arme', 1)], hits: [500], heroHp: 100 });
    play(l, 0);
    endTurn(l);
    defend(l, null);
    expect(l.phase).toBe('lost');
    expect(defend(l, null)).toBe(false);
  });
});
