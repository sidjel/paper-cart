import { describe, expect, it } from 'vitest';
import { createPaperTurn, paperTurnDuration, stepPaperTurn } from '../../src/core/paperTurn.js';

// Mêmes réglages que le héros (config.character) : les PNJ se retournent comme lui (choix 6A, séance 109).
const SET = { flipDuration: 0.18, turnFlipDuration: 0.13, flipAllDirs: true, flipOnFrontBack: true };
const DT = 1 / 60;

function run(st, dir, seconds, set = SET, reduce = false) {
  const seen = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    stepPaperTurn(st, dir, DT, set, reduce);
    seen.push({ p: st.p, shown: st.shownDir });
  }
  return seen;
}

describe('retournement papier des PNJ (même règle que le héros)', () => {
  it('durées : demi-tour franc, virage de 90°, instantané', () => {
    expect(paperTurnDuration('E', 'W', SET)).toBe(0.18); // gauche ↔ droite
    expect(paperTurnDuration('N', 'S', SET)).toBe(0.18); // dos ↔ face
    expect(paperTurnDuration('E', 'S', SET)).toBe(0.13); // profil → face
    expect(paperTurnDuration('E', 'S', { ...SET, flipAllDirs: false })).toBe(0);
    expect(paperTurnDuration('N', 'S', { ...SET, flipOnFrontBack: false, flipAllDirs: false })).toBe(0);
    expect(paperTurnDuration('E', 'W', SET, true)).toBe(0); // réduire les animations
    expect(paperTurnDuration('E', 'E', SET)).toBe(0);
  });

  it('de profil droit à de face : la feuille tourne, l’image bascule à mi-chemin, puis le retournement s’arrête', () => {
    const st = createPaperTurn('E');
    const seen = run(st, 'S', 0.4);
    const during = seen.filter((f) => f.p >= 0);
    expect(during.length).toBeGreaterThan(5); // ≈ 0,13 s à 60 i/s
    expect(during.length).toBeLessThan(10);
    for (const f of during) expect(f.shown).toBe(f.p < 0.5 ? 'E' : 'S');
    expect(st.p).toBe(-1);
    expect(st.shownDir).toBe('S');
    expect(st.angle).toBe(90);
  });

  it('demi-tour gauche ↔ droite : 180°, dans le sens de la rotation', () => {
    const st = createPaperTurn('E');
    stepPaperTurn(st, 'W', DT, SET);
    expect(st.p).toBe(0);
    expect(st.angle).toBe(180);
    expect(st.fromDir).toBe('E');
    expect(st.toDir).toBe('W');
    run(st, 'W', 0.3);
    expect(st.shownDir).toBe('W');
  });

  it('un PNJ peut avoir ses propres durées, plus lentes (la mamie, séance 109)', () => {
    const slow = { flip: 0.6, turn: 0.45 };
    expect(paperTurnDuration('E', 'W', SET, false, slow)).toBe(0.6);
    expect(paperTurnDuration('N', 'S', SET, false, slow)).toBe(0.6);
    expect(paperTurnDuration('E', 'S', SET, false, slow)).toBe(0.45);
    expect(paperTurnDuration('E', 'S', { ...SET, flipAllDirs: false }, false, slow)).toBe(0);
    expect(paperTurnDuration('E', 'W', SET, true, slow)).toBe(0);
    const st = createPaperTurn('N');
    let steps = 0;
    stepPaperTurn(st, 'S', DT, SET, false, slow);
    while (st.p >= 0 && steps < 200) {
      stepPaperTurn(st, 'S', DT, SET, false, slow);
      steps++;
    }
    expect(steps).toBeGreaterThanOrEqual(35); // ≈ 0,6 s à 60 i/s (le héros : 0,18 s)
    expect(st.shownDir).toBe('S');
  });

  it('réduire les animations : changement de direction immédiat, sans retournement', () => {
    const st = createPaperTurn('N');
    const seen = run(st, 'S', 0.1, SET, true);
    expect(seen.every((f) => f.p === -1)).toBe(true);
    expect(st.shownDir).toBe('S');
  });

  it('un retournement commencé va à son terme ; le suivant part de là où il s’est arrêté', () => {
    const st = createPaperTurn('E');
    run(st, 'S', 0.05); // en plein virage vers la face…
    expect(st.p).toBeGreaterThan(0);
    run(st, 'W', 0.1); // …elle veut maintenant aller à gauche
    expect(st.toDir === 'W' || st.shownDir === 'S').toBe(true);
    run(st, 'W', 0.5);
    expect(st.shownDir).toBe('W');
    expect(st.p).toBe(-1);
  });

  it('le temps du jeu figé (dt = 0) fige le retournement', () => {
    const st = createPaperTurn('E');
    stepPaperTurn(st, 'W', DT, SET);
    run(st, 'W', 0.05);
    const p = st.p;
    for (let i = 0; i < 30; i++) stepPaperTurn(st, 'W', 0, SET);
    expect(st.p).toBe(p);
  });
});
