import { describe, expect, it } from 'vitest';
import {
  canExchangeRollForToken,
  canGetChariot,
  consumeChariotToken,
  createHotesse,
  createHotesseAnim,
  exchangeRollForToken,
  hotesseAction,
  nearHotesse,
  stepHotesseAnim,
  talkToHotesse,
} from '../../src/core/hotesse.js';

const DEF = { at: [1106, 718], talkX: 1106, talkZ: 206, range: 145 };
const SHEET = {
  neutral: 0,
  blink: [
    { f: 1, dt: 0.04 },
    { f: 2, dt: 0.07 },
    { f: 1, dt: 0.04 },
  ],
  gestures: [
    [{ f: 3, dt: 0.0833 }, { f: 4, dt: 0.0833 }, { f: 5, dt: 0.4167 }, { f: 4, dt: 0.0833 }, { f: 3, dt: 0.0833 }],
    [{ f: 12, dt: 0.0833 }, { f: 13, dt: 0.3333 }, { f: 12, dt: 0.0833 }],
    [{ f: 21, dt: 0.0833 }, { f: 22, dt: 0.8333 }, { f: 23, dt: 0.0833 }],
  ],
  talk: [
    { f: 63, dt: 0.0833 },
    { f: 64, dt: 0.0833 },
    { f: 65, dt: 0.0833 },
    { f: 64, dt: 0.0833 },
  ],
};
const LINES = {
  slogansBeforeOffer: 3,
  slogans: ['Slogan 1', 'Slogan 2', 'Slogan 3', 'Slogan 4'],
  tokenExchange: {
    question: 'Échanger le rouleau contre un jeton ?',
    yes: 'Oui',
    no: 'Non',
    refuse: 'Le cours du rouleau est volatil !',
    grant: 'Un jeton tout neuf !',
  },
  chariotOffer: {
    question: 'Vous voulez un chariot ?',
    yes: 'Oui',
    no: 'Non',
    noToken: 'Dommage, il faut un jeton !',
    refuse: 'Très bien… vos bras me remercieront plus tard.',
    grant: 'Attention aux accidents !',
    after: 'Bonne route !',
  },
};

describe('hotesse (core/hotesse.js)', () => {
  it('détecte la proximité devant le comptoir', () => {
    expect(nearHotesse(DEF, { x: 1106, z: 206 })).toBe(true);
    expect(nearHotesse(DEF, { x: 1200, z: 160 })).toBe(true);
    expect(nearHotesse(DEF, { x: 1400, z: 206 })).toBe(false);
  });

  it('reste en pose neutre puis déclenche un clignement de 0,15 s et un double clignement déterministe', () => {
    const anim = createHotesseAnim(7);
    const p = { animSpeed: 1, gestureMin: 50, gestureMax: 60, blinkMin: 1, blinkMax: 1, doubleBlinkChance: 1 };
    expect(stepHotesseAnim(anim, SHEET, 0, false, p, false)).toBe(0);
    expect(stepHotesseAnim(anim, SHEET, 0.5, false, p, false)).toBe(0);
    // À t = 1,0 s : début du 1er clignement (mi-clos → fermé → mi-clos → neutre en 0,15 s)
    expect(stepHotesseAnim(anim, SHEET, 0.5, false, p, false)).toBe(1);
    expect(stepHotesseAnim(anim, SHEET, 0.04, false, p, false)).toBe(2);
    expect(stepHotesseAnim(anim, SHEET, 0.07, false, p, false)).toBe(1);
    expect(stepHotesseAnim(anim, SHEET, 0.04, false, p, false)).toBe(0);
    expect(anim.mode).toBe('blink_gap');
    // Après la courte pause de 0,12 s : second clignement
    expect(stepHotesseAnim(anim, SHEET, 0.12, false, p, false)).toBe(1);
    expect(stepHotesseAnim(anim, SHEET, 0.04, false, p, false)).toBe(2);
    expect(stepHotesseAnim(anim, SHEET, 0.11, false, p, false)).toBe(0);
    expect(anim.mode).toBe('idle');
  });

  it('joue les gestes aux durées exactes avec multiplicateur animSpeed et sans répétition immédiate', () => {
    const anim = createHotesseAnim(123);
    const p = { animSpeed: 1, gestureMin: 1, gestureMax: 1, blinkMin: 99, blinkMax: 99 };
    const seen = [];
    for (let t = 0; t < 30; t++) {
      stepHotesseAnim(anim, SHEET, 0.5, false, p, false);
      if (anim.mode === 'gesture' && seen[seen.length - 1] !== anim.gesture) seen.push(anim.gesture);
    }
    expect(seen.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);

    // Multiplicateur animSpeed = 0,5 double exactement la durée de chaque étape
    const slow = createHotesseAnim(42);
    slow.mode = 'gesture';
    slow.gesture = 0;
    slow.step = 0;
    slow.elapsed = 0;
    expect(stepHotesseAnim(slow, SHEET, 0.09, false, { animSpeed: 0.5 }, false)).toBe(3); // 0,045 < 0,0833
    expect(stepHotesseAnim(slow, SHEET, 0.09, false, { animSpeed: 0.5 }, false)).toBe(4); // 0,09 >= 0,0833
  });

  it('bascule sur la parole en boucle, referme la bouche au silence, et respecte réduire les animations', () => {
    const anim = createHotesseAnim(99);
    const p = { animSpeed: 1 };
    expect(stepHotesseAnim(anim, SHEET, 0, true, p, false)).toBe(63);
    expect(stepHotesseAnim(anim, SHEET, 0.084, true, p, false)).toBe(64);
    expect(stepHotesseAnim(anim, SHEET, 0.084, true, p, false)).toBe(65);
    expect(stepHotesseAnim(anim, SHEET, 0.084, true, p, false)).toBe(64);
    expect(stepHotesseAnim(anim, SHEET, 0.084, true, p, false)).toBe(63);
    // Fin de bulle : retour immédiat à la pose neutre (bouche fermée = 0)
    expect(stepHotesseAnim(anim, SHEET, 0.016, false, p, false)).toBe(0);
    expect(anim.mode).toBe('idle');
    // Réduire les animations : attente figée sur 0, parole ralentie ÷2
    expect(stepHotesseAnim(anim, SHEET, 10, false, p, true)).toBe(0);
    expect(stepHotesseAnim(anim, SHEET, 0.084, true, p, true)).toBe(63); // 0,042 < 0,0833
    expect(stepHotesseAnim(anim, SHEET, 0.09, true, p, true)).toBe(64);
  });

  it('propose parler sans monnaie, échanger avec rouleau ou jeton', () => {
    expect(hotesseAction(DEF, { x: 1400, z: 206 }, {})).toBe('');
    expect(hotesseAction(DEF, { x: 1106, z: 206 }, {})).toBe('parler');
    expect(hotesseAction(DEF, { x: 1106, z: 206 }, { papier_toilette: true })).toBe('echanger');
    expect(hotesseAction(DEF, { x: 1106, z: 206 }, { jeton: true })).toBe('echanger');
    expect(hotesseAction(DEF, { x: 1106, z: 206 }, { chariot: true })).toBe('parler');
  });

  it('propose le chariot une fois après 3 slogans sans jeton, puis récite naturellement tous les slogans restants', () => {
    const state = createHotesse();
    const gear = {};
    const linesWithIdle = { ...LINES, chariotOffer: { ...LINES.chariotOffer, idle: 'Je reste à votre disposition.' } };
    expect(talkToHotesse(state, linesWithIdle, gear)).toEqual({ kind: 'slogan', text: 'Slogan 1' });
    expect(talkToHotesse(state, linesWithIdle, gear)).toEqual({ kind: 'slogan', text: 'Slogan 2' });
    expect(talkToHotesse(state, linesWithIdle, gear)).toEqual({ kind: 'slogan', text: 'Slogan 3' });
    const offer = talkToHotesse(state, linesWithIdle, gear);
    expect(offer.kind).toBe('chariot_offer');
    expect(offer.text).toBe('Vous voulez un chariot ?');
    expect(offer.choices[0]).toMatchObject({ text: 'Oui', reply: 'Dommage, il faut un jeton !', grantChariot: false });
    expect(offer.choices[1]).toMatchObject({ text: 'Non', reply: 'Très bien… vos bras me remercieront plus tard.', grantChariot: false });
    expect(talkToHotesse(state, linesWithIdle, gear)).toEqual({ kind: 'slogan', text: 'Slogan 4' });
    expect(talkToHotesse(state, linesWithIdle, gear)).toEqual({ kind: 'slogan', text: 'Je reste à votre disposition.' });
  });

  it('enchaîne rouleau de PQ → jeton → chariot', () => {
    const state = createHotesse();
    const gear = { panier: true, papier_toilette: true };
    expect(canExchangeRollForToken(gear)).toBe(true);
    const tokOffer = talkToHotesse(state, LINES, gear);
    expect(tokOffer.kind).toBe('token_offer');
    expect(tokOffer.choices[0].grantToken).toBe(true);

    exchangeRollForToken(gear);
    expect(gear.papier_toilette).toBe(false);
    expect(gear.jeton).toBe(true);
    expect(canGetChariot(gear)).toBe(true);

    const chOffer = talkToHotesse(state, LINES, gear);
    expect(chOffer.kind).toBe('chariot_offer');
    expect(chOffer.choices[0].grantChariot).toBe(true);

    consumeChariotToken(state, gear);
    gear.chariot = true;
    expect(gear.jeton).toBe(false);
    expect(state.exchanged).toBe(true);
    expect(talkToHotesse(state, LINES, gear)).toEqual({ kind: 'after', text: 'Bonne route !' });
  });
});
