// Agent de sécurité du hall (A6 ; comportement refait séance 59, à la demande de l'auteur).
// Une barrière de portiques, posée en profondeur, ferme la gauche du hall : le héros ne la franchit
// jamais (bord de la zone de marche). L'agent, à gauche de la barrière, tourné vers la droite :
// - au début, il va une seule fois de son poste (sur le côté) à sa place (au milieu), à la même
//   profondeur, puis ne bouge plus ;
// - la première fois que le héros va vers la gauche près de la barrière, il l'interpelle : 'warn'
//   (le jeu fige le héros le temps de la bulle) ;
// - ensuite, chaque fois que le héros force contre la barrière : 'stop' (« Stop ! … » ; le héros fait
//   demi-tour de quelques pas), au plus une fois toutes les stopEvery secondes.
//
// g (données du lieu) : { post: [x, z], stand: [x, z] (même z), startDelay, barrier: { x0, slope },
//   warn, touch, stopEvery, stopTime } — distances comptées depuis la barrière.
// hero : le marcheur (core/movement.js), lu seulement (x, z, hasTarget, tx).
// input : commandes du pas (moveX < 0 : vers la gauche).

import { createRng } from './rng.js';

// x de la barrière à la profondeur z (elle est en biais).
export function barrierX(g, z) {
  return g.barrier.x0 + z * g.barrier.slope;
}

export function createGuard(g) {
  const [x, z] = g.post;
  return { x, z, prevX: x, prevZ: z, t: 0, moving: false, warned: false, stopCool: 0, stopT: 0 };
}

export function stepGuard(s, g, hero, input, speed, dt, footRx = 0) {
  s.prevX = s.x;
  s.prevZ = s.z;
  s.t += dt;
  s.stopCool = Math.max(0, s.stopCool - dt);
  s.stopT = Math.max(0, s.stopT - dt);

  // Une seule fois, au début : du poste à sa place.
  s.moving = false;
  if (s.t >= g.startDelay && s.x !== g.stand[0]) {
    const dx = g.stand[0] - s.x;
    const step = speed * dt;
    s.x = Math.abs(dx) <= step ? g.stand[0] : s.x + Math.sign(dx) * step;
    s.moving = true;
  }

  const d = hero.x - footRx - barrierX(g, hero.z); // distance du bord gauche des pieds à la barrière
  const left = input.moveX < 0 || (hero.hasTarget && hero.tx < hero.x - 4);
  if (!left) return null;
  if (!s.warned && d < g.warn) {
    s.warned = true;
    s.stopT = g.stopTime;
    return 'warn';
  }
  if (s.warned && d < g.touch && s.stopCool === 0) {
    s.stopCool = g.stopEvery;
    s.stopT = g.stopTime;
    return 'stop';
  }
  return null;
}

// ── Animation de l'agent (séance 106) : planche tirée de la vidéo de l'auteur (outil tools/build_npc_spritesheet.mjs).
// sheet (données du lieu) : { neutral, blink: [{ f, dt }], raise: [{ f, dt }], talkFrom, talk: [{ f, dt }] }.
// - au repos : bras croisés (image neutre), avec un clignement de temps en temps (hasard à graine) ;
// - alerte (il interpelle ou crie « Stop ! ») : il lève la main en suivant `raise` à la vitesse de la vidéo
//   (chaque image porte sa durée dt), puis la tient levée ; s'il parle une fois le bras tendu
//   (position ≥ talkFrom), il passe sur sa boucle de parole ;
// - mouthOpen (images de la levée où il parle dans la vidéo) : montrées seulement pendant que sa bulle
//   s'écrit ; sinon remplacées par l'image bouche fermée la plus proche (même durée, bras presque identique) ;
// - fin de l'alerte : il baisse le bras en rejouant `raise` à l'envers, depuis là où il en est (aucun saut,
//   même si l'alerte revient en cours de route).
// « Réduire les animations » (ou vitesse nulle) : pas de mouvement du bras, la pose « main levée » apparaît
// directement pendant l'alerte ; pas de clignement ; la parole tourne à mi-vitesse (comme l'hôtesse).

const EPS = 1e-9; // évite qu'un cumul décimal reste juste sous une durée

export function createGuardAnim(seed = 20261203) {
  return { mode: 'idle', pos: -1, step: 0, elapsed: 0, blinkWait: -1, frame: 0, rng: createRng(seed) };
}

function scheduleBlink(anim, p) {
  const lo = Math.max(0.5, p.blinkMin ?? 3);
  anim.blinkWait = anim.rng.range(lo, Math.max(lo, p.blinkMax ?? 7));
}

// Image de la levée à montrer à la position pos : bouche fermée si la bulle ne s'écrit pas.
// À égalité, l'image la plus haute (le bras ne revient jamais en arrière, à la montée comme à la descente).
function raiseFrame(raise, pos, mouthOpen, talking) {
  if (talking || !mouthOpen?.includes(raise[pos].f)) return raise[pos].f;
  for (let k = 1; k < raise.length; k++) {
    if (pos + k < raise.length && !mouthOpen.includes(raise[pos + k].f)) return raise[pos + k].f;
    if (pos - k >= 0 && !mouthOpen.includes(raise[pos - k].f)) return raise[pos - k].f;
  }
  return raise[pos].f;
}

function stepTalk(anim, seq, d) {
  anim.elapsed += d;
  let n = 0;
  while (anim.elapsed + EPS >= seq[anim.step].dt && n++ < 64) {
    anim.elapsed = Math.max(0, anim.elapsed - seq[anim.step].dt);
    anim.step = (anim.step + 1) % seq.length;
  }
  return (anim.frame = seq[anim.step].f);
}

export function stepGuardAnim(anim, sheet, dt, alert, talking, p = {}, reduceMotion = false) {
  const neutral = sheet?.neutral ?? 0;
  const raise = sheet?.raise;
  if (!raise?.length) return (anim.frame = neutral);
  const top = raise.length - 1;
  const talkFrom = Math.min(top, sheet.talkFrom ?? top);
  const talk = sheet.talk?.length ? sheet.talk : null;
  const mouth = sheet.mouthOpen;
  const speed = Math.max(0, p.animSpeed ?? 1);
  const d = Math.max(0, dt) * speed;

  // Parole : bras tendu et bouche qui bouge, tant que sa bulle s'écrit.
  const canTalk = talk && talking && alert && (reduceMotion ? speed > 0 : anim.pos >= talkFrom);
  if (canTalk) {
    if (anim.mode !== 'talk') {
      anim.mode = 'talk';
      anim.step = 0;
      anim.elapsed = 0;
      anim.pos = top;
      return (anim.frame = talk[0].f);
    }
    return stepTalk(anim, talk, reduceMotion ? d * 0.5 : d);
  }
  if (anim.mode === 'talk') {
    // Fin de la parole : retour sur la main tenue levée (même image que le début de la boucle).
    anim.mode = 'arm';
    anim.pos = top;
    anim.elapsed = 0;
  }

  if (reduceMotion || speed <= 0) {
    anim.elapsed = 0;
    anim.blinkWait = -1;
    if (alert) {
      anim.mode = 'arm';
      anim.pos = top;
      return (anim.frame = raiseFrame(raise, top, mouth, talking));
    }
    anim.mode = 'idle';
    anim.pos = -1;
    return (anim.frame = neutral);
  }

  if (alert) {
    if (anim.mode !== 'arm') {
      anim.mode = 'arm'; // un clignement en cours s'arrête
      anim.pos = -1;
      anim.elapsed = 0;
    }
    if (anim.pos < 0) {
      anim.pos = 0;
      anim.elapsed = 0;
    } else {
      anim.elapsed += d;
      while (anim.pos < top && anim.elapsed + EPS >= raise[anim.pos].dt) {
        anim.elapsed = Math.max(0, anim.elapsed - raise[anim.pos].dt);
        anim.pos++;
      }
      if (anim.pos === top) anim.elapsed = 0;
    }
    return (anim.frame = raiseFrame(raise, anim.pos, mouth, talking));
  }

  if (anim.mode === 'arm') {
    // Il baisse le bras : la levée jouée à l'envers.
    anim.elapsed += d;
    while (anim.pos >= 0 && anim.elapsed + EPS >= raise[anim.pos].dt) {
      anim.elapsed = Math.max(0, anim.elapsed - raise[anim.pos].dt);
      anim.pos--;
    }
    if (anim.pos >= 0) return (anim.frame = raiseFrame(raise, anim.pos, mouth, talking));
    anim.mode = 'idle';
    anim.elapsed = 0;
    scheduleBlink(anim, p);
    return (anim.frame = neutral);
  }

  // Au repos : un clignement de temps en temps.
  const blink = sheet.blink;
  if (anim.mode === 'blink' && blink?.length) {
    anim.elapsed += d;
    while (anim.step < blink.length && anim.elapsed + EPS >= blink[anim.step].dt) {
      anim.elapsed = Math.max(0, anim.elapsed - blink[anim.step].dt);
      anim.step++;
    }
    if (anim.step < blink.length) return (anim.frame = blink[anim.step].f);
    anim.mode = 'idle';
    anim.step = 0;
    anim.elapsed = 0;
    scheduleBlink(anim, p);
    return (anim.frame = neutral);
  }
  anim.mode = 'idle';
  if (anim.blinkWait < 0) scheduleBlink(anim, p);
  anim.blinkWait -= d;
  if (anim.blinkWait <= 0 && blink?.length) {
    anim.mode = 'blink';
    anim.step = 0;
    anim.elapsed = 0;
    return (anim.frame = blink[0].f);
  }
  return (anim.frame = neutral);
}
