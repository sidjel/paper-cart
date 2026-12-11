// [TEMP] Bruitages du combat de cartes (prototype B, étape B1.1, choix 4A de l'auteur) : un son différent par
// action, fabriqué par le jeu (aucun fichier). audio.js les prépare une fois comme les pas (OfflineAudioContext) :
// en jouer un = une seule source. draw(contexte, sortie, début) renvoie les nœuds de chaque partie.
// toneGraph : la petite note d'audio.js ; getNoise() : sa seconde de bruit blanc.

export function combatSounds(toneGraph, getNoise) {
  return {
    // une carte posée : petit claquement de carton
    pose: { len: 0.14, draw: (c, o, t = 0) => [noiseGraph(c, o, t, 0.05, 0.22, 'highpass', 2000), toneGraph(c, o, 'triangle', 500, 380, t, 0.06, 0.08)] },
    // coup d'arme : choc sourd
    frappe: { len: 0.3, draw: (c, o, t = 0) => [noiseGraph(c, o, t, 0.18, 0.5, 'lowpass', 900), toneGraph(c, o, 'sine', 160, 60, t, 0.2, 0.5), toneGraph(c, o, 'square', 90, 90, t, 0.05, 0.06)] },
    // lancer : souffle qui file, puis « splotch »
    lance: { len: 0.46, draw: (c, o, t = 0) => [noiseGraph(c, o, t, 0.22, 0.22, 'bandpass', 600, 2400, 2), noiseGraph(c, o, t + 0.22, 0.13, 0.45, 'lowpass', 1200, 1200, 1, 0.4), toneGraph(c, o, 'sine', 220, 90, t + 0.22, 0.12, 0.3)] },
    // soin : petit arpège qui monte
    soigne: { len: 0.62, draw: (c, o, t = 0) => [523, 659, 784, 1047].flatMap((f, i) => [toneGraph(c, o, 'sine', f, f, t + i * 0.07, 0.28, 0.16), toneGraph(c, o, 'triangle', f * 2, f * 2, t + i * 0.07, 0.12, 0.03)]) },
    // armure qui pare : « clang » de métal
    pare: { len: 0.46, draw: (c, o, t = 0) => [noiseGraph(c, o, t, 0.04, 0.3, 'highpass', 3000), toneGraph(c, o, 'square', 1200, 1150, t, 0.12, 0.06), toneGraph(c, o, 'triangle', 1800, 1800, t, 0.26, 0.08), toneGraph(c, o, 'sine', 2600, 2600, t, 0.38, 0.05)] },
    // coup encaissé : « bof » grave qui retombe
    encaisse: { len: 0.42, draw: (c, o, t = 0) => [toneGraph(c, o, 'sine', 120, 45, t, 0.32, 0.55), noiseGraph(c, o, t, 0.2, 0.45, 'lowpass', 500, 500, 1, 0.7), toneGraph(c, o, 'sawtooth', 220, 110, t, 0.18, 0.04)] },
    // Passe : trois cartes qu'on jette
    passe: { len: 0.32, draw: (c, o, t = 0) => [0, 1, 2].map((k) => noiseGraph(c, o, t + k * 0.06, 0.07, 0.24 - k * 0.04, 'bandpass', 3500 - k * 500, 2000, 1.4, 0.1 + k * 0.2)) },
    // mélange du panier : cartes qui défilent, puis on tasse le paquet
    melange: { len: 0.6, draw: (c, o, t = 0) => [...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => noiseGraph(c, o, t + k * 0.045, 0.04, 0.15, 'bandpass', 2500 + (k % 3) * 900, 2500 + (k % 3) * 900, 1.5, 0.05 * k)), noiseGraph(c, o, t + 0.42, 0.1, 0.3, 'lowpass', 700, 700, 1, 0.5)] },
    // poison : trois bulles
    poison: { len: 0.36, draw: (c, o, t = 0) => [[300, 0], [380, 0.1], [260, 0.2]].map(([f, at]) => toneGraph(c, o, 'sine', f, f * 2, t + at, 0.09, 0.15)) },
    // à toi : deux notes qui montent
    aToi: { len: 0.4, draw: (c, o, t = 0) => [toneGraph(c, o, 'triangle', 659, 659, t, 0.14, 0.15), toneGraph(c, o, 'triangle', 988, 988, t + 0.1, 0.24, 0.16)] },
    // la Cliente attaque : deux notes qui descendent, plus sombres
    aElle: { len: 0.46, draw: (c, o, t = 0) => [toneGraph(c, o, 'square', 330, 330, t, 0.16, 0.05), toneGraph(c, o, 'sine', 330, 330, t, 0.16, 0.14), toneGraph(c, o, 'square', 247, 247, t + 0.12, 0.26, 0.05), toneGraph(c, o, 'sine', 247, 247, t + 0.12, 0.26, 0.14)] },
    // victoire : petite fanfare
    victoire: { len: 0.95, draw: (c, o, t = 0) => [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.55]].flatMap(([f, at, d]) => [toneGraph(c, o, 'triangle', f, f, t + at, d, 0.17), toneGraph(c, o, 'sine', f / 2, f / 2, t + at, d, 0.06)]) },
    // défaite : notes qui tombent
    defaite: { len: 1.2, draw: (c, o, t = 0) => [[392, 0, 0.2], [370, 0.22, 0.2], [349, 0.44, 0.2], [262, 0.66, 0.5]].map(([f, at, d]) => toneGraph(c, o, 'triangle', f, f, t + at, d, 0.15)) },
  };
  // Bruit filtré (souffle, choc, papier) : durée, volume, filtre (fréquence de départ et d'arrivée), départ dans le bruit.
  function noiseGraph(c, out, t, dur, vol, type, f0, f1 = f0, q = 0.8, offset = 0) {
    const src = c.createBufferSource();
    src.buffer = getNoise();
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(out);
    src.start(t, offset, dur + 0.02);
    return [src, f, g];
  }
}
