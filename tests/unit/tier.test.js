import { describe, it, expect } from 'vitest';
import { tierOf, rollValue, TIERS } from '../../src/core/tier.js';

const seq = (...v) => ({ next: () => v.shift() });

describe('paliers des cartes (7C, 2A)', () => {
  it('bronze < argent < or selon la valeur', () => {
    expect(TIERS).toEqual(['bronze', 'argent', 'or']);
    expect(tierOf({ kind: 'arme', value: 20 })).toBe('bronze');
    expect(tierOf({ kind: 'arme', value: 25 })).toBe('argent');
    expect(tierOf({ kind: 'lancer', value: 39 })).toBe('argent');
    expect(tierOf({ kind: 'soin', value: 40 })).toBe('or');
    expect(tierOf({ kind: 'armure', value: 5 })).toBe('bronze');
  });
  it('seuils réglables', () => {
    expect(tierOf({ kind: 'arme', value: 30 }, { silver: 35, gold: 50 })).toBe('bronze');
    expect(tierOf({ kind: 'arme', value: 50 }, { silver: 35, gold: 50 })).toBe('or');
  });
  it('pas de palier : carte inutile, carte de l’ennemi, rien', () => {
    expect(tierOf({ kind: 'inutile', value: 0 })).toBeNull();
    expect(tierOf({ kind: 'ennemi', value: 60 })).toBeNull();
    expect(tierOf(null)).toBeNull();
  });
});

describe('fourchette cachée', () => {
  it('spread 0 : la valeur exacte, sans tirage', () => {
    const rng = { next: () => { throw new Error('pas de tirage'); } };
    expect(rollValue(rng, 30, 0)).toBe(30);
  });
  it('± spread autour de la valeur, bornes comprises', () => {
    expect(rollValue(seq(0), 40, 0.15)).toBe(34); // 40 × 0,85
    expect(rollValue(seq(0.5), 40, 0.15)).toBe(40);
    expect(rollValue(seq(0.999999), 40, 0.15)).toBe(46); // 40 × 1,15
  });
  it('au moins 1', () => {
    expect(rollValue(seq(0), 1, 0.9)).toBe(1);
  });
});

describe('montée bronze, argent, or (17/12)', () => {
  it('2 paliers qui montent : +5 % ; 3 : +15 %', async () => {
    const { climbOf } = await import('../../src/core/tier.js');
    expect(climbOf(['bronze', 'argent'], [5, 15])).toEqual({ name: 'Montée de 2', pct: 5 });
    expect(climbOf(['argent', 'or'], [5, 15])).toEqual({ name: 'Montée de 2', pct: 5 });
    expect(climbOf(['bronze', 'argent', 'or'], [5, 15])).toEqual({ name: 'Montée de 3', pct: 15 });
  });
  it('pas de montée : un seul palier, un saut, une descente, un palier répété, une carte sans palier', async () => {
    const { climbOf } = await import('../../src/core/tier.js');
    for (const t of [['or'], ['bronze', 'or'], ['or', 'argent'], ['argent', 'argent'], ['bronze', null], ['bronze', 'argent', 'argent']]) expect(climbOf(t, [5, 15])).toBeNull();
  });
});
