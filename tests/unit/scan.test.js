import { describe, it, expect } from 'vitest';
import { nearestProduct, shelfProductNear, inReach, standSpot, pickTapped, approachPoint, approachStep, createScan, startScan, stepScan, scanProgress } from '../../src/core/scan.js';
import { createBasket, addToBasket, STAGES } from '../../src/core/cards.js';
import { createWalker, faceProduct } from '../../src/core/movement.js';
import { createStateMachine } from '../../src/core/state.js';
import { compileMask, isWalkable } from '../../src/core/walkmask.js';
import catalog from '../../src/data/products.json';
import place from '../../src/data/places/rayon-essai.json';

const P = { range: 150, minDepth: 150, looseRange: 170, looseDepth: 90, awayDepth: 30, raise: 0.15, laser: 0.22, dissolve: 0.55, card: 1.0 };

describe('produit à portée', () => {
  const shelf = [{ x: 300, scanned: false }, { x: 600, scanned: false }, { x: 650, scanned: true }];
  it('le plus proche, à portée et au pied de l’étagère', () => {
    expect(nearestProduct(shelf, { x: 420, z: 200 }, P)).toBe(0);
    expect(nearestProduct(shelf, { x: 560, z: 200 }, P)).toBe(1);
  });
  it('rien si trop loin, trop en avant, ou déjà scanné', () => {
    expect(nearestProduct(shelf, { x: 1000, z: 200 }, P)).toBe(-1);
    expect(nearestProduct(shelf, { x: 300, z: 50 }, P)).toBe(-1);
    expect(nearestProduct([{ x: 300, scanned: true }], { x: 300, z: 200 }, P)).toBe(-1);
  });
});

describe('double toucher : produit visé', () => {
  const shelf = [{ x: 300, scanned: false }, { x: 600, scanned: false }, { x: 650, scanned: true }];
  it('le produit non scanné le plus proche du toucher, à tolérance près', () => {
    expect(shelfProductNear(shelf, 330, 150)).toBe(0);
    expect(shelfProductNear(shelf, 640, 150)).toBe(1); // le 650 est déjà scanné
    expect(shelfProductNear(shelf, 1000, 150)).toBe(-1);
  });
  it('à portée : ce produit précis, au pied de l’étagère', () => {
    expect(inReach(shelf, 1, { x: 560, z: 200 }, P)).toBe(true);
    expect(inReach(shelf, 0, { x: 560, z: 200 }, P)).toBe(false); // trop loin
    expect(inReach(shelf, 1, { x: 560, z: 50 }, P)).toBe(false); // pas au pied de l'étagère
    expect(inReach(shelf, 2, { x: 650, z: 200 }, P)).toBe(false); // déjà scanné
  });
});

describe('produits posés ailleurs (table, chariot)', () => {
  const items = [{ x: 3050, z: 50, loose: true, scanned: false, standAt: [[2900, 50], [3200, 50], [3050, 130]] }, { x: 3380, scanned: false }];
  it('à portée de n’importe quel côté, sans être au pied de l’étagère', () => {
    expect(nearestProduct(items, { x: 2900, z: 50 }, P)).toBe(0); // à gauche
    expect(nearestProduct(items, { x: 3200, z: 50 }, P)).toBe(0); // à droite
    expect(nearestProduct(items, { x: 3050, z: 130 }, P)).toBe(0); // derrière
    expect(nearestProduct(items, { x: 3050, z: -20 }, P)).toBe(0); // devant
    expect(nearestProduct(items, { x: 2800, z: 50 }, P)).toBe(-1); // trop loin
    expect(nearestProduct(items, { x: 3050, z: 200 }, P)).toBe(-1); // trop loin en profondeur
  });
  it('au pied de l’étagère, le produit de l’étagère et celui de la table ne se confondent pas', () => {
    expect(nearestProduct(items, { x: 3380, z: 250 }, P)).toBe(1);
    expect(shelfProductNear(items, 3060, 150)).toBe(-1); // le double toucher par x ne vise que l’étagère
  });
  it('endroit où se placer : le plus proche du personnage', () => {
    expect(standSpot(items[0], { x: 2000, z: 0 })).toEqual([2900, 50]);
    expect(standSpot(items[0], { x: 3500, z: 60 })).toEqual([3200, 50]);
    expect(standSpot(items[0], { x: 3050, z: 250 })).toEqual([3050, 130]);
  });
  it('se tourner vers lui : de profil à côté, de face derrière, de dos devant', () => {
    const w = createWalker(2900, 50);
    faceProduct(w, 3050, 50, P.awayDepth);
    expect(w).toMatchObject({ facing: 1, away: false });
    const b = createWalker(3040, 130);
    faceProduct(b, 3050, 50, P.awayDepth);
    expect(b.away).toBe(false);
    const f = createWalker(3060, -20);
    faceProduct(f, 3050, 50, P.awayDepth);
    expect(f).toMatchObject({ facing: -1, away: true });
  });
});

describe('double toucher : viser, s’approcher, scanner à l’arrivée', () => {
  // Un produit de l'étagère (x 300) et une pomme sur une table (dessin : bas y 730, 100 × 120).
  const items = [
    { x: 300, scanned: false, loose: false },
    { x: 3050, z: 50, scanned: false, loose: true, standAt: [[2900, 50], [3200, 50]], y: 730, w: 100, h: 120 },
  ];
  it('toucher le dessin d’un produit posé ailleurs le vise (avec la marge du doigt)', () => {
    expect(pickTapped(items, 3050, 680, 3050, 50, P)).toBe(1);
    expect(pickTapped(items, 3120, 770, 3120, 50, P)).toBe(1); // dans la marge
    expect(pickTapped(items, 3050, 300, 3050, 50, P)).toBe(-1); // bien au-dessus : rien
  });
  it('deux dessins touchés à la fois : le plus proche du doigt l’emporte', () => {
    const two = [
      { x: 250, y: 610, w: 320, h: 280, loose: true, scanned: false },
      { x: 470, y: 610, w: 110, h: 140, loose: true, scanned: false },
    ];
    expect(pickTapped(two, 440, 560, 440, 50, P)).toBe(1);
    expect(pickTapped(two, 300, 500, 300, 50, P)).toBe(0);
  });
  it('sinon, le produit de l’étagère le plus proche le long du rayon', () => {
    expect(pickTapped(items, 350, 300, 350, 50, P)).toBe(0);
    expect(pickTapped(items, 1500, 300, 1500, 50, P)).toBe(-1);
  });
  it('où aller : endroit prévu pour un produit posé ailleurs, pied de l’étagère sinon', () => {
    const out = { x: 0, z: 0 };
    expect(approachPoint(items[1], { x: 2000, z: 0 }, P, out)).toEqual({ x: 2900, z: 50 });
    expect(approachPoint(items[0], { x: 900, z: 200 }, P, out)).toEqual({ x: 300, z: 200 }); // garde sa profondeur
    expect(approachPoint(items[0], { x: 900, z: 0 }, P, out).z).toBeGreaterThan(1000); // tout au fond
  });
  it('à l’arrivée : scanner si à portée ; annuler si le joueur reprend la main ou hors de portée', () => {
    expect(approachStep(items, 1, { x: 2950, z: 50, hasTarget: true }, false, P)).toBe('');
    expect(approachStep(items, 1, { x: 2900, z: 50, hasTarget: false }, false, P)).toBe('scan');
    expect(approachStep(items, 1, { x: 2950, z: 50, hasTarget: true }, true, P)).toBe('cancel');
    expect(approachStep(items, 1, { x: 2000, z: 50, hasTarget: false }, false, P)).toBe('cancel');
  });
});

describe('déroulé d’un scan (temps de jeu)', () => {
  it('lever → laser (bip) → dissolution (aspiration) → carte → fin', () => {
    const s = createScan();
    expect(startScan(s, 2)).toBe(true);
    expect(startScan(s, 3)).toBe(false); // pas deux scans à la fois
    const events = [];
    let t = 0;
    while (s.active && t < 5) {
      const e = stepScan(s, 1 / 60, P);
      if (e) events.push([e, Math.round(t * 100) / 100]);
      t += 1 / 60;
    }
    expect(events.map((e) => e[0])).toEqual(['bip', 'aspire', 'carte', 'fin']);
    expect(t).toBeCloseTo(P.raise + P.laser + P.dissolve + P.card, 1);
    expect(s.index).toBe(2);
  });
  it('figé si on n’avance pas le temps (pause)', () => {
    const s = createScan();
    startScan(s, 0);
    stepScan(s, 0.1, P);
    const before = scanProgress(s, P);
    expect(scanProgress(s, P)).toBe(before);
    expect(s.phase).toBe('raise');
  });
});

describe('cartes et Panier', () => {
  it('une carte reprend la fiche du produit, sans le préfixe provisoire', () => {
    const b = createBasket();
    const c = addToBasket(b, 'steak', catalog.products.steak);
    expect(c).toMatchObject({ uid: 1, productId: 'steak', name: 'Steak', power: 5, stage: 'frais' });
    expect(c.properties).toEqual(['gras', 'organique']);
    addToBasket(b, 'banane', catalog.products.banane);
    expect(b.cards.map((x) => x.uid)).toEqual([1, 2]);
  });
  it('chaque produit du catalogue a un stade connu, une puissance et des propriétés', () => {
    for (const def of Object.values(catalog.products)) {
      expect(STAGES).toContain(def.stage);
      expect(def.power).toBeGreaterThan(0);
      expect(def.properties.length).toBeGreaterThan(0);
    }
  });
  it('les produits du rayon existent au catalogue et sont scannables depuis le sol', () => {
    const m = compileMask(place.walkMask);
    expect(place.shelfProducts.items.length).toBe(5); // séance 114 : « Petit-déjeuner & Épicerie », sans les produits frais
    for (const it of place.shelfProducts.items) {
      expect(catalog.products[it.product]).toBeDefined();
      // il existe un point praticable au pied de l'étagère, à portée du produit
      let ok = false;
      for (let dx = -P.range; dx <= P.range && !ok; dx += 10) for (let z = P.minDepth; z <= 264 && !ok; z += 10) ok = isWalkable(m, it.at[0] + dx, z);
      expect(ok, it.product).toBe(true);
    }
  });
});

describe('se tourner vers l’étagère, Panier dans la machine à états', () => {
  it('le personnage s’arrête et se met de dos, du côté du produit', () => {
    const w = createWalker(500, 200);
    w.vx = 300;
    faceProduct(w, 420);
    expect(w).toMatchObject({ vx: 0, vz: 0, facing: -1, away: true, hasTarget: false });
  });
  it('le Panier s’ouvre depuis le jeu et y revient', () => {
    const sm = createStateMachine('play');
    expect(sm.go('panier')).toBe(true);
    expect(sm.go('menu')).toBe(false);
    expect(sm.go('play')).toBe(true);
  });
});
