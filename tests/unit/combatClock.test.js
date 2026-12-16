import { describe, it, expect } from 'vitest';
import { clockGoal, createClock, tickClock } from '../../src/core/combatClock.js';

const cfg = { on: true, chain: 4, walk: 1 };
const combat = (o = {}) => ({ phase: 'hero', played: [], perTurn: 3, round: 1, hit: 0, enemy: { walk: 5, swing: 2 }, ...o });

describe('chrono du combat (choix 1B de l’auteur)', () => {
  it('le 1er choix du tour reste libre', () => {
    expect(clockGoal(combat(), cfg)).toBeNull();
  });
  it('après une carte jouée : temps limité pour la suivante, plus rien quand le combo est plein', () => {
    expect(clockGoal(combat({ played: [{}] }), cfg)).toMatchObject({ kind: 'chain', time: 4 });
    expect(clockGoal(combat({ played: [{}, {}, {}] }), cfg)).toBeNull();
  });
  it('au tour de l’ennemi : temps limité pour chaque coup', () => {
    const a = clockGoal(combat({ phase: 'defend', hit: 0 }), cfg);
    const b = clockGoal(combat({ phase: 'defend', hit: 1 }), cfg);
    expect(a).toMatchObject({ kind: 'parry', time: 5 });
    expect(a.key).not.toBe(b.key); // chaque coup remet le chrono à plein
  });
  it('temps pour parer = marche de l’ennemi jusqu’au héros (1er coup), puis son geste (coups suivants), × réglage (3A)', () => {
    expect(clockGoal(combat({ phase: 'defend', hit: 0 }), cfg).time).toBe(5);
    expect(clockGoal(combat({ phase: 'defend', hit: 1 }), cfg).time).toBe(2);
    expect(clockGoal(combat({ phase: 'defend', hit: 0 }), { ...cfg, walk: 0.5 }).time).toBe(2.5);
  });
  it('coupé dans les réglages : jamais de limite', () => {
    expect(clockGoal(combat({ phase: 'defend' }), { ...cfg, on: false })).toBeNull();
  });
  it('compte seulement quand l’écran attend le joueur, et dit ce qui a expiré', () => {
    const clock = createClock();
    const goal = clockGoal(combat({ phase: 'defend' }), cfg);
    expect(tickClock(clock, goal, 3, false)).toBe('');
    expect(clock.left).toBe(5); // l'écran montre encore le coup : le chrono reste plein
    expect(tickClock(clock, goal, 3, true)).toBe('');
    expect(clock.left).toBe(2);
    expect(tickClock(clock, goal, 3, true)).toBe('parry');
    expect(tickClock(clock, goal, 1, true)).toBe(''); // une seule fois
  });
  it('un nouveau but remet le chrono à plein ; aucun but : temps libre', () => {
    const clock = createClock();
    tickClock(clock, clockGoal(combat({ played: [{}] }), cfg), 3, true);
    expect(clock.left).toBe(1);
    tickClock(clock, clockGoal(combat({ played: [{}, {}] }), cfg), 0.5, true);
    expect(clock.left).toBe(3.5);
    tickClock(clock, null, 1, true);
    expect(clock.left).toBe(Infinity);
  });
});
