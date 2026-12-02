// Générateur pseudo-aléatoire à graine (Mulberry32), pur et déterministe (règle .agents/rules/core.md).
// Remplace Math.random dans src/core/ : même graine = même suite exacte à chaque exécution.

export function createRng(seed = 1) {
  let state = (seed >>> 0) || 1;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    if (!(max > min)) return min;
    return min + next() * (max - min);
  }

  // Tire un indice dans [0, count - 1], en évitant `avoid` si count > 1.
  function pickIndex(count, avoid = -1) {
    if (count <= 1) return 0;
    if (avoid >= 0 && avoid < count) {
      const k = Math.floor(next() * (count - 1));
      return k >= avoid ? k + 1 : k;
    }
    return Math.floor(next() * count);
  }

  return { next, range, pickIndex };
}
