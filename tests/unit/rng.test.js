import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng.js';

describe('rng (core/rng.js)', () => {
  it('produit une suite reproductible à graine identique et bornée dans [0, 1)', () => {
    const a = createRng(42);
    const b = createRng(42);
    const c = createRng(43);
    const seqA = Array.from({ length: 12 }, () => a.next());
    const seqB = Array.from({ length: 12 }, () => b.next());
    const seqC = Array.from({ length: 12 }, () => c.next());
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('tire un réel dans [min, max] et un indice sans répétition immédiate', () => {
    const rng = createRng(1337);
    for (let i = 0; i < 30; i++) {
      const r = rng.range(4, 9);
      expect(r).toBeGreaterThanOrEqual(4);
      expect(r).toBeLessThanOrEqual(9);
    }
    let prev = -1;
    for (let i = 0; i < 30; i++) {
      const idx = rng.pickIndex(3, prev);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(3);
      expect(idx).not.toBe(prev);
      prev = idx;
    }
    expect(rng.pickIndex(1, 0)).toBe(0);
  });
});
