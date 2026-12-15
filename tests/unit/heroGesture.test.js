import { describe, it, expect } from 'vitest';
import { createGesture, startGesture, stepGesture, gestureAmount, GESTURE_TIME } from '../../src/core/heroGesture.js';

describe('geste provisoire du héros (choix 2A de l’auteur)', () => {
  it('au repos : aucun déplacement', () => {
    expect(gestureAmount(createGesture())).toBe(0);
  });
  it('attaque : il s’élance vers elle puis revient à sa place', () => {
    const g = createGesture();
    startGesture(g, 'attaque');
    stepGesture(g, GESTURE_TIME.attaque * 0.45);
    expect(gestureAmount(g)).toBe(1);
    stepGesture(g, GESTURE_TIME.attaque);
    expect(gestureAmount(g)).toBe(0);
  });
  it('parade : il recule d’un pas puis revient', () => {
    const g = createGesture();
    startGesture(g, 'parade');
    stepGesture(g, GESTURE_TIME.parade * 0.3);
    expect(gestureAmount(g)).toBeCloseTo(-1);
    stepGesture(g, GESTURE_TIME.parade * 0.35);
    expect(gestureAmount(g)).toBeLessThan(0);
    expect(gestureAmount(g)).toBeGreaterThan(-1);
    stepGesture(g, GESTURE_TIME.parade);
    expect(gestureAmount(g)).toBe(0);
  });
  it('un geste inconnu ne fait rien', () => {
    const g = createGesture();
    startGesture(g, 'danse');
    expect(gestureAmount(g)).toBe(0);
  });
});
