import { describe, it, expect } from 'vitest';
import { createCombat, play, endTurn, defend, takeEvents } from '../../src/core/combat.js';
import { createCombatLog } from '../../src/ui/combatLog.js';

// Historique du combat à copier-coller (séance 120) : chaque carte, chaque coup, ce qui est paré, les PV.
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
    log.add(takeEvents(c), c);
    defend(c, 2);
    log.add(takeEvents(c), c);
    defend(c, null);
    log.add(takeEvents(c), c);
    const t = log.text();
    expect(t).toContain('— Tour 1 : toi —');
    expect(t).toContain('Carte1 frappe : 30 dégâts → Cliente 70/100 PV.');
    expect(t).toContain('Carte2 frappe : 35 dégâts → Cliente 35/100 PV.');
    expect(t).toContain('Bilan : 65 dégâts en 2 cartes sur 3 (tu arrêtes le combo).');
    expect(t).toContain('— Tour 1 : Cliente —');
    expect(t).toContain('Cliente : Coup de cabas (2 coups).');
    expect(t).toContain('Coup 1/2 : force 60, paré par Carte3 (Armure, pare 40) : 40 bloqués → tu perds 20 PV (toi 130/150).');
    expect(t).toContain('Coup 2/2 : force 20, pas de défense (encaissé) → tu perds 20 PV (toi 110/150).');
    expect(t).toContain('Bilan : force 80, paré 40 → tu perds 40 PV.');
    expect(t).toContain('— Tour 2 : toi —');
    expect(t.indexOf('— Tour 2 : toi —')).toBeLessThan(t.lastIndexOf('Ta main'));
  });

  it('dit la carte piochée à la place de celle jouée, et le coup plus fort que les PV restants', () => {
    const c = createCombat({ cards: [], enemy: { name: 'Cliente', hp: 50, moves: [{ id: 'm', name: 'Coup', hits: [10], weight: 1 }] }, heroHp: 150, handSize: 3, perTurn: 3, seed: 1 });
    c.hand = [card(1, 'arme', 30), card(2, 'arme', 80), card(3, 'armure', 40)];
    c.deck = [card(9, 'soin', 20), card(8, 'arme', 15)];
    const log = createCombatLog();
    log.start(c);
    play(c, 0);
    play(c, 1);
    log.add(takeEvents(c), c);
    const t = log.text();
    expect(t).toContain('Bilan : 50 dégâts en 2 cartes sur 3 (elle est K.O.).');
    expect(t).toContain('Tu joues Carte1 (Arme 30) ; tu pioches Carte8 (Arme 15).');
    expect(t).toContain('Carte2 frappe : 20 dégâts (force 80, il ne lui restait que 20 PV) → Cliente 0/50 PV.');
  });
});
