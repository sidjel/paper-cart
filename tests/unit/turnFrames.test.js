import { describe, expect, it } from 'vitest';
import { createTurnSequences, turnFrame } from '../../src/core/turnFrames.js';
import { createPaperTurn, stepPaperTurn } from '../../src/core/paperTurn.js';
import rayon from '../../src/data/places/rayon-essai.json';

// Vraies images de rotation de la mamie (choix 9B, séance 109).
const SHEET = { stand: { side: 52, front: 53, back: 0 }, turn: { frontSide: [54, 55, 56], leftBack: [59, 60] } };

describe('images de rotation (vidéo « tour »)', () => {
  const seqs = createTurnSequences(SHEET);

  it('quart de tour face → profil droit : les images dans l’ordre, sans miroir ; et à l’envers', () => {
    expect(seqs['S>E>1']).toEqual([[54, false], [55, false], [56, false]]);
    expect(seqs['E>S>-1']).toEqual([[56, false], [55, false], [54, false]]);
  });

  it('profil gauche ↔ dos : la vidéo tourne de ce côté ; profil droit ↔ dos : en miroir', () => {
    expect(seqs['W>N>-1']).toEqual([[59, false], [60, false]]);
    expect(seqs['N>W>1']).toEqual([[60, false], [59, false]]);
    expect(seqs['E>N>1']).toEqual([[59, true], [60, true]]);
    expect(seqs['N>E>-1']).toEqual([[60, true], [59, true]]);
    expect(seqs['S>W>-1']).toEqual([[54, true], [55, true], [56, true]]);
  });

  it('demi-tour de dos à face : par le profil, en passant par son image immobile', () => {
    expect(seqs['N>S>1']).toEqual([[60, false], [59, false], [52, true], [56, true], [55, true], [54, true]]);
  });

  it('pendant le retournement, les images défilent de la première à la dernière', () => {
    const SET = { flipDuration: 0.18, turnFlipDuration: 0.13, flipAllDirs: true, flipOnFrontBack: true };
    const st = createPaperTurn('S');
    const seen = [];
    stepPaperTurn(st, 'E', 1 / 60, SET, false, { flip: 0.6, turn: 0.45 });
    while (st.p >= 0) {
      const f = turnFrame(seqs, st);
      if (seen[seen.length - 1] !== f[0]) seen.push(f[0]);
      stepPaperTurn(st, 'E', 1 / 60, SET, false, { flip: 0.6, turn: 0.45 });
    }
    expect(seen).toEqual([54, 55, 56]);
    expect(turnFrame(seqs, st)).toBeNull(); // fini : retour aux images de marche
  });

  it('sans images de rotation : rien (on garde le retournement de papier)', () => {
    expect(createTurnSequences({ stand: SHEET.stand })).toBeNull();
    expect(turnFrame(null, { p: 0.5 })).toBeNull();
  });

  it('la mamie du rayon 1 a ses images de rotation, toutes dans sa planche', () => {
    const sheet = rayon.mamie.sheet;
    const all = createTurnSequences(sheet);
    expect(all).not.toBeNull();
    for (const seq of Object.values(all)) for (const [f] of seq) expect(f).toBeLessThan(sheet.frames.length);
  });
});
