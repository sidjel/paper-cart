import { describe, it, expect } from 'vitest';
import { createCombat, play, endTurn, defend, takeEvents } from '../../src/core/combat.js';
import { createCombatLog } from '../../src/ui/combatLog.js';

// Historique du combat à copier-coller (séance 120 ; plus clair à la suite 11) : un titre par tour, une ligne par
// carte ou par coup (ce qui est paré, les PV), le total ; ni la main ni les cartes piochées.
const card = (uid, kind, value, extra = {}) => ({ uid, family: 'x', stage: 'frais', name: `Carte${uid}`, kind, value, poison: 0, sick: 0, product: null, price: 1, natures: [], ...extra });

describe('historique du combat', () => {
  it('raconte un tour du héros puis un tour de l’ennemi, avec les chiffres exacts', () => {
    const c = createCombat({ cards: [], enemy: { name: 'Cliente', hp: 100, moves: [{ id: 'm', name: 'Coup de cabas', hits: [60, 20], weight: 1 }] }, heroHp: 150, handSize: 3, perTurn: 3, seed: 1 });
    c.hand = [card(1, 'arme', 30), card(2, 'arme', 35), card(3, 'armure', 40)];
    c.deck = [4, 5, 6, 7, 8].map((i) => card(i, 'arme', 1)); // assez de cartes : pas de mélange
    const log = createCombatLog();
    log.start(c);
    play(c, 0);
    play(c, 1);
    endTurn(c);
    log.add(takeEvents(c));
    defend(c, 2);
    log.add(takeEvents(c));
    defend(c, null);
    log.add(takeEvents(c));
    play(c, 0);
    log.add(takeEvents(c));
    const t = log.text();
    expect(t.split('\n').slice(0, 3)).toEqual(['Combat contre Cliente : toi 150 PV, elle 100 PV.', '', 'TOUR 1 · TOI']);
    expect(t).toContain('  Carte1 : 30 dégâts → Cliente 70 PV');
    expect(t).toContain('  Carte2 : 35 dégâts → Cliente 35 PV');
    expect(t).toContain('  Total : 65 dégâts');
    expect(t).toContain('TOUR 1 · CLIENTE\n  Coup de cabas : 2 coups');
    expect(t).toContain('  Coup 1 : 60, paré 40 par Carte3 → −20 PV, toi 130 PV');
    expect(t).toContain('  Coup 2 : 20, encaissé → −20 PV, toi 110 PV');
    expect(t).toContain('  Total : tu perds 40 PV');
    expect(t).toContain('TOUR 2 · TOI');
    expect(t).not.toMatch(/main|pioche/i);
  });

  it('dit quand le coup est plus fort que les PV restants', () => {
    const c = createCombat({ cards: [], enemy: { name: 'Cliente', hp: 50, moves: [{ id: 'm', name: 'Coup', hits: [10], weight: 1 }] }, heroHp: 150, handSize: 3, perTurn: 3, seed: 1 });
    c.hand = [card(1, 'arme', 30), card(2, 'arme', 80), card(3, 'armure', 40)];
    c.deck = [card(9, 'soin', 20), card(8, 'arme', 15)];
    const log = createCombatLog();
    log.start(c);
    play(c, 0);
    play(c, 1);
    log.add(takeEvents(c));
    const t = log.text();
    expect(t).toContain('  Carte2 : 20 dégâts (il ne lui restait que 20 PV) → Cliente 0 PV');
    expect(t).toContain('  Total : 50 dégâts');
    expect(t).toContain('Victoire !');
  });
});
