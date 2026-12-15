import { describe, it, expect } from 'vitest';
import { prizeOf } from '../../src/core/prize.js';

describe('bonus des chiffres (Prizes de Baten Kaitos, choix 4A)', () => {
  it('paire, brelan, plus forts avec un 9', () => {
    expect(prizeOf([4, 4])).toEqual({ name: 'Paire', pct: 10 });
    expect(prizeOf([2, 2, 2])).toEqual({ name: 'Brelan', pct: 21 });
    expect(prizeOf([9, 9])).toEqual({ name: 'Paire', pct: 15 });
  });
  it('suites croissantes ou décroissantes, sans carte en trop', () => {
    expect(prizeOf([6, 5])).toEqual({ name: 'Suite de 2', pct: 13 });
    expect(prizeOf([3, 4, 5])).toEqual({ name: 'Suite de 3', pct: 28 });
    expect(prizeOf([9, 8, 7])).toEqual({ name: 'Suite de 3', pct: 42 });
    expect(prizeOf([1, 2, 3, 4, 3])).toBeNull();
    expect(prizeOf([1, 3])).toBeNull();
    expect(prizeOf([1, 2, 3, 4, 5, 6, 7, 8, 9]).pct).toBe(306);
    expect(prizeOf([9, 8, 7, 6, 5, 4, 3, 2, 1]).pct).toBe(255);
  });
  it('chaque carte doit appartenir à un groupe ; plusieurs groupes se cumulent', () => {
    expect(prizeOf([6, 6, 7])).toBeNull();
    expect(prizeOf([6, 6, 7, 7])).toEqual({ name: '2 paires', pct: 13 });
  });
  it('en défense : les dégâts baissent', () => {
    expect(prizeOf([5, 4], 'defense')).toEqual({ name: 'Suite de 2', pct: 11 });
    expect(prizeOf([3, 3], 'defense')).toEqual({ name: 'Paire', pct: 9 });
  });
  it('une seule carte, ou un chiffre manquant : rien', () => {
    expect(prizeOf([7])).toBeNull();
    expect(prizeOf([5, undefined])).toBeNull();
  });
});
