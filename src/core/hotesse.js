// L'hôtesse d'accueil (A8) : logique pure, sans écran ni Math.random (hasard à graine via core/rng.js).
// Derrière son comptoir, elle reste en pose neutre (avec clignements naturels ~0,15 s et parfois un double
// clignement), joue des gestes séparés (regard droite, regard gauche, cheveux) à la vitesse exacte de la vidéo
// à intervalles réalistes, et passe sur sa boucle de parole quand sa bulle s'écrit (bouche fermée au silence).

import { createRng } from './rng.js';

const DOUBLE_BLINK_GAP = 0.12; // silence entre les deux battements d'un double clignement (s)
const EPS = 1e-9; // évite qu'un cumul décimal (0,11 − 0,07) reste à 0,039999999999999994 < 0,04

export function createHotesse() {
  return {
    sloganIndex: 0, // prochain slogan à réciter (ne boucle pas)
    offeredWithoutToken: false, // proposition de chariot déjà posée une fois sans jeton
    exchanged: false, // chariot déjà remis
  };
}

export function createHotesseAnim(seed = 20260417) {
  return {
    mode: 'idle', // 'idle' | 'gesture' | 'blink' | 'blink_gap' | 'talk'
    gesture: -1,
    lastGesture: -1,
    step: 0,
    elapsed: 0,
    gestureWait: -1,
    blinkWait: -1,
    doubleBlinkPending: false,
    frame: 0,
    rng: createRng(seed),
  };
}

// Le héros est-il assez proche du comptoir pour parler à l'hôtesse ?
export function nearHotesse(def, walker) {
  const dx = walker.x - def.talkX;
  const dz = walker.z - def.talkZ;
  return dx * dx + dz * dz <= def.range * def.range;
}

function scheduleGesture(anim, p) {
  const lo = Math.max(0.5, p.gestureMin ?? 4);
  const hi = Math.max(lo, p.gestureMax ?? 9);
  anim.gestureWait = anim.rng.range(lo, hi);
}

function scheduleBlink(anim, p) {
  const lo = Math.max(0.5, p.blinkMin ?? 2.5);
  const hi = Math.max(lo, p.blinkMax ?? 6);
  anim.blinkWait = anim.rng.range(lo, hi);
}

// Fait avancer la machine d'animation de l'hôtesse sur un pas de temps de jeu `dt` (figé en pause).
// Un seul réglage de vitesse : `p.animSpeed` (multiplicateur ; 1 = vitesse exacte de la vidéo).
// Chaque image retenue porte sa propre durée `step.dt` tirée des numéros d'images de la vidéo source.
export function stepHotesseAnim(anim, sheet, dt, talking, p = {}, reduceMotion = false) {
  if (!sheet) {
    anim.frame = 0;
    return 0;
  }
  const neutral = sheet.neutral ?? 0;
  const speed = Math.max(0, p.animSpeed ?? 1);
  const safeDt = Math.max(0, dt);

  if (talking) {
    const seq = sheet.talk;
    if (!seq?.length || speed <= 0) {
      anim.mode = 'idle';
      anim.frame = neutral;
      return neutral;
    }
    if (anim.mode !== 'talk') {
      anim.mode = 'talk';
      anim.step = 0;
      anim.elapsed = 0;
      anim.doubleBlinkPending = false;
    }
    const talkDt = safeDt * speed * (reduceMotion ? 0.5 : 1);
    anim.elapsed += talkDt;
    let guard = 0;
    while (anim.elapsed + EPS >= seq[anim.step].dt && guard++ < 64) {
      anim.elapsed = Math.max(0, anim.elapsed - seq[anim.step].dt);
      anim.step = (anim.step + 1) % seq.length;
    }
    anim.frame = seq[anim.step].f;
    return anim.frame;
  }

  // Fin de parole : retour propre sur la pose neutre (bouche fermée).
  if (anim.mode === 'talk') {
    anim.mode = 'idle';
    anim.step = 0;
    anim.elapsed = 0;
    anim.gesture = -1;
    anim.doubleBlinkPending = false;
    anim.frame = neutral;
    scheduleGesture(anim, p);
    scheduleBlink(anim, p);
  }

  // « Réduire les animations » ou vitesse nulle : pose neutre figée.
  if (reduceMotion || speed <= 0) {
    anim.mode = 'idle';
    anim.step = 0;
    anim.elapsed = 0;
    anim.doubleBlinkPending = false;
    anim.frame = neutral;
    return neutral;
  }

  if (anim.gestureWait < 0) scheduleGesture(anim, p);
  if (anim.blinkWait < 0) scheduleBlink(anim, p);

  const scaledDt = safeDt * speed;

  if (anim.mode === 'blink') {
    const seq = sheet.blink;
    if (!seq?.length) {
      anim.mode = 'idle';
      anim.frame = neutral;
      return neutral;
    }
    anim.elapsed += scaledDt;
    while (anim.step < seq.length && anim.elapsed + EPS >= seq[anim.step].dt) {
      anim.elapsed = Math.max(0, anim.elapsed - seq[anim.step].dt);
      anim.step++;
    }
    if (anim.step >= seq.length) {
      if (anim.doubleBlinkPending) {
        anim.doubleBlinkPending = false;
        anim.mode = 'blink_gap';
        anim.elapsed = 0;
        anim.step = 0;
      } else {
        anim.mode = 'idle';
        anim.elapsed = 0;
        anim.step = 0;
        scheduleBlink(anim, p);
      }
      anim.frame = neutral;
      return neutral;
    }
    anim.frame = seq[anim.step].f;
    return anim.frame;
  }

  if (anim.mode === 'blink_gap') {
    anim.elapsed += scaledDt;
    if (anim.elapsed + EPS >= DOUBLE_BLINK_GAP) {
      anim.mode = 'blink';
      anim.step = 0;
      anim.elapsed = 0;
      anim.frame = sheet.blink?.[0]?.f ?? neutral;
      return anim.frame;
    }
    anim.frame = neutral;
    return neutral;
  }

  if (anim.mode === 'gesture') {
    const seq = sheet.gestures?.[anim.gesture];
    if (!seq?.length) {
      anim.mode = 'idle';
      anim.frame = neutral;
      return neutral;
    }
    anim.elapsed += scaledDt;
    while (anim.step < seq.length && anim.elapsed + EPS >= seq[anim.step].dt) {
      anim.elapsed = Math.max(0, anim.elapsed - seq[anim.step].dt);
      anim.step++;
    }
    if (anim.step >= seq.length) {
      anim.mode = 'idle';
      anim.gesture = -1;
      anim.step = 0;
      anim.elapsed = 0;
      scheduleGesture(anim, p);
      anim.frame = neutral;
      return neutral;
    }
    anim.frame = seq[anim.step].f;
    return anim.frame;
  }

  // En attente neutre : décompte vers le prochain geste ou le prochain clignement.
  anim.gestureWait -= safeDt;
  anim.blinkWait -= safeDt;

  if (anim.gestureWait <= 0 && sheet.gestures?.length) {
    const g = anim.rng.pickIndex(sheet.gestures.length, anim.lastGesture);
    anim.mode = 'gesture';
    anim.gesture = g;
    anim.lastGesture = g;
    anim.step = 0;
    anim.elapsed = 0;
    anim.frame = sheet.gestures[g][0].f;
    return anim.frame;
  }

  if (anim.blinkWait <= 0 && sheet.blink?.length) {
    const chance = Math.max(0, Math.min(1, p.doubleBlinkChance ?? 0.25));
    anim.doubleBlinkPending = anim.rng.next() < chance;
    anim.mode = 'blink';
    anim.step = 0;
    anim.elapsed = 0;
    anim.frame = sheet.blink[0].f;
    return anim.frame;
  }

  anim.frame = neutral;
  return neutral;
}

// Peut-on échanger un rouleau de papier toilette contre un jeton ?
export function canExchangeRollForToken(gear) {
  return Boolean(gear.papier_toilette && !gear.jeton && !gear.chariot);
}

// Le héros a-t-il un jeton pour obtenir un chariot ?
export function canGetChariot(gear) {
  return Boolean(gear.jeton && !gear.chariot);
}

// Bouton d'action devant le comptoir : 'echanger', 'parler' ou '' (trop loin).
export function hotesseAction(def, walker, gear) {
  if (!nearHotesse(def, walker)) return '';
  return canExchangeRollForToken(gear) || canGetChariot(gear) ? 'echanger' : 'parler';
}

// Échange 1 rouleau de papier toilette contre 1 jeton de chariot.
export function exchangeRollForToken(gear) {
  gear.papier_toilette = false;
  gear.jeton = true;
}

// Consomme le jeton quand le joueur accepte le chariot.
export function consumeChariotToken(state, gear) {
  gear.jeton = false;
  state.exchanged = true;
}

export function talkToHotesse(state, lines, gear) {
  const offer = lines.chariotOffer;
  if (gear.chariot) return { kind: 'after', text: offer.after };
  if (canExchangeRollForToken(gear) && lines.tokenExchange) {
    const tx = lines.tokenExchange;
    return {
      kind: 'token_offer',
      text: tx.question,
      choices: [
        { text: tx.yes, reply: '', grantToken: true, grantReply: tx.grant },
        { text: tx.no, reply: tx.refuse, grantToken: false },
      ],
    };
  }
  const limit = Math.min(lines.slogans.length, lines.slogansBeforeOffer ?? lines.slogans.length);
  if (canGetChariot(gear)) {
    return {
      kind: 'chariot_offer',
      text: offer.question,
      choices: [
        { text: offer.yes, reply: '', grantChariot: true, grantReply: offer.grant },
        { text: offer.no, reply: offer.refuse, grantChariot: false },
      ],
    };
  }
  if (!state.offeredWithoutToken && state.sloganIndex >= limit) {
    state.offeredWithoutToken = true;
    return {
      kind: 'chariot_offer',
      text: offer.question,
      choices: [
        { text: offer.yes, reply: offer.noToken, grantChariot: false, grantReply: offer.grant },
        { text: offer.no, reply: offer.refuse, grantChariot: false },
      ],
    };
  }
  if (state.sloganIndex < lines.slogans.length) {
    const text = lines.slogans[state.sloganIndex];
    state.sloganIndex++;
    return { kind: 'slogan', text };
  }
  return { kind: 'slogan', text: offer.idle ?? lines.slogans[lines.slogans.length - 1] };
}
