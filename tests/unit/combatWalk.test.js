import { describe, it, expect } from 'vitest';
import { createWalk, walkTo, stepWalk, strike, goingForward, WALK_WAIT, WALK_NEAR, STRIKE_TIME, BACK_TIME } from '../../src/core/combatWalk.js';

describe('déplacements du combat dans le lieu (choix 3A et 4A de l’auteur)', () => {
  it('au repos : à sa place', () => {
    expect(stepWalk(createWalk(), 1)).toBe(0);
  });
  it('elle arrive juste avant de frapper au bout du temps pour parer, pas avant', () => {
    const w = createWalk();
    walkTo(w, WALK_WAIT, 2.2);
    expect(stepWalk(w, 1.1)).toBeCloseTo(WALK_WAIT / 2);
    expect(goingForward(w)).toBe(true);
    expect(stepWalk(w, 1.1)).toBeCloseTo(WALK_WAIT);
    expect(stepWalk(w, 5)).toBe(WALK_WAIT); // sans chrono, elle attend là
  });
  it('le coup : au contact, puis un peu en retrait', () => {
    const w = createWalk();
    walkTo(w, WALK_WAIT, 0);
    strike(w);
    expect(stepWalk(w, STRIKE_TIME)).toBeCloseTo(1);
    stepWalk(w, 0.0001);
    expect(stepWalk(w, BACK_TIME)).toBeCloseTo(WALK_NEAR);
    expect(goingForward(w)).toBe(false);
  });
  it('retour à sa place ; durée nulle : aussitôt', () => {
    const w = createWalk();
    walkTo(w, 1, 0);
    expect(w.p).toBe(1);
    walkTo(w, 0, 0.5);
    expect(stepWalk(w, 0.25)).toBeCloseTo(0.5);
    expect(stepWalk(w, 1)).toBe(0);
  });
});
