import { describe, it, expect } from 'vitest';
import { createMamieTalk, mamieAction, mamieApproachPoint, nearMamie, talkToMamie } from '../../src/core/mamieTalk.js';
import { createNarrator, sayDirect, stepNarrator, answer, skipNarrator } from '../../src/core/narrator.js';
import { compileMask, isWalkable } from '../../src/core/walkmask.js';
import { config } from '../../src/config.js';
import mamieFile from '../../src/data/characters/mamie.json';
import narratorFile from '../../src/data/narrator.json';
import rayon from '../../src/data/places/rayon-essai.json';

describe('discussions avec la mamie (core/mamieTalk)', () => {
  it('portée d’interaction : proche → parler, trop loin → rien', () => {
    const pos = { x: 1200, z: 100 };
    expect(nearMamie(pos, { x: 1200, z: 100 }, 210)).toBe(true);
    expect(nearMamie(pos, { x: 1380, z: 100 }, 210)).toBe(true);
    expect(nearMamie(pos, { x: 1450, z: 100 }, 210)).toBe(false);
    expect(nearMamie(pos, { x: 1200, z: 280 }, 210)).toBe(false);
    expect(mamieAction(pos, { x: 1320, z: 110 }, 210)).toBe('parler');
    expect(mamieAction(pos, { x: 1600, z: 110 }, 210)).toBe('');
  });

  it('point d’approche au double toucher : toujours praticable et du côté du héros', () => {
    const mask = compileMask(rayon.walkMask);
    const ptL = mamieApproachPoint({ x: 1280, z: 245 }, { x: 900, z: 100 }, 60, 28, mask);
    expect(isWalkable(mask, ptL.x, ptL.z)).toBe(true);
    expect(ptL.x).toBeLessThan(1280);
    const ptR = mamieApproachPoint({ x: 1280, z: 245 }, { x: 1700, z: 100 }, 60, 28, mask);
    expect(isWalkable(mask, ptR.x, ptR.z)).toBe(true);
    expect(ptR.x).toBeGreaterThan(1280);
  });

  it('1re rencontre avec 2 choix, puis remarques variées sans répétition consécutive (choix 1A)', () => {
    const st = createMamieTalk();
    const first = talkToMamie(st, mamieFile);
    expect(first.kind).toBe('first');
    expect(first.text).toBe(mamieFile.first.text);
    expect(first.choices).toHaveLength(2);
    expect(st.met).toBe(true);

    const seen = [];
    for (let i = 0; i < mamieFile.lines.length + 2; i++) {
      const r = talkToMamie(st, mamieFile);
      expect(r.kind).toBe('chat');
      expect(r.choices).toBeNull();
      if (seen.length) expect(r.text).not.toBe(seen[seen.length - 1]);
      seen.push(r.text);
    }
    expect(new Set(seen).size).toBe(mamieFile.lines.length);
  });

  it('avec le chariot (choix 3A) : remarque dédiée dite une seule fois après la 1re rencontre', () => {
    const st = createMamieTalk();
    expect(talkToMamie(st, mamieFile, { hasChariot: true }).kind).toBe('first');
    const c1 = talkToMamie(st, mamieFile, { hasChariot: true });
    expect(c1.kind).toBe('chariot');
    expect(c1.text).toBe(mamieFile.chariot);
    expect(st.chariotSaid).toBe(true);
    const c2 = talkToMamie(st, mamieFile, { hasChariot: true });
    expect(c2.kind).toBe('chat');
  });

  it('réaction unique du haut-parleur après la 1re discussion avec la mamie (choix 2A)', () => {
    const n = createNarrator();
    const p = config.narrator;
    const first = mamieFile.first;
    sayDirect(n, 'mamie', first.text, p, false, first.choices);
    // Fin d'écriture de la question → choix prêt ; le haut-parleur ne coupe pas.
    for (let i = 0; i < 600; i++) stepNarrator(n, narratorFile, 1 / 60, p);
    expect(n.voice).toBe('mamie');
    expect(n.pending).toBeNull();

    // Le joueur choisit la 1re réponse → la mamie répond.
    expect(answer(n, 0, p)).not.toBeNull();
    expect(n.voice).toBe('mamie');
    expect(n.line.text).toBe(first.choices[0].reply);
    expect(n.pending).toBeNull();

    // Le joueur passe / ferme la réponse → le haut-parleur se prépare (followDelay).
    skipNarrator(n, narratorFile, p);
    skipNarrator(n, narratorFile, p);
    expect(n.line).toBeNull();
    expect(n.pending?.trigger).toBe('mamie_bavardage');

    // Après followDelay, le haut-parleur déclenche son annonce une fois.
    for (let i = 0; i < 120; i++) stepNarrator(n, narratorFile, 1 / 60, p);
    expect(n.voice).toBe('narrateur');
    expect(n.line?.id).toBe('mamie_bavardage_1');
    expect(n.done.mamie_bavardage).toBe(true);

    // Une 2e discussion avec la mamie ne redéclenche plus l'annonce (once: true).
    skipNarrator(n, narratorFile, p);
    skipNarrator(n, narratorFile, p);
    // Vide l'éventuel petit regard caméra enchaîné après l'annonce du haut-parleur.
    for (let i = 0; i < 300; i++) stepNarrator(n, narratorFile, 1 / 60, p);
    sayDirect(n, 'mamie', mamieFile.lines[0], p, false, null);
    skipNarrator(n, narratorFile, p);
    skipNarrator(n, narratorFile, p);
    for (let i = 0; i < 120; i++) stepNarrator(n, narratorFile, 1 / 60, p);
    expect(n.voice).not.toBe('narrateur');
    expect(n.line?.id).not.toBe('mamie_bavardage_1');
  });
});
