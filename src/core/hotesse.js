// L'hôtesse d'accueil (A8) : logique pure, sans écran ni hasard.
// Derrière son comptoir, elle joue son cycle d'attente (regards gauche/droite et cheveux) ou son cycle
// de parole (calé sur l'écriture de sa bulle) ; quand on lui parle :
//  1. Si le héros a un rouleau de papier toilette (et pas de jeton) : elle propose de l'échanger contre un jeton ;
//  2. Si le héros a un jeton : elle propose aussitôt le chariot (« Vous voulez un chariot ? » : Oui / Non) ;
//  3. Sans jeton : elle récite ses slogans naturellement dans l'ordre, glisse une seule fois sa proposition de
//     chariot après slogansBeforeOffer slogans, puis continue le reste de ses 10 slogans sans jamais boucler
//     artificiellement sur la question, avant une réplique d'attente polie.

export function createHotesse() {
  return {
    sloganIndex: 0, // prochain slogan à réciter (ne boucle pas)
    offeredWithoutToken: false, // proposition de chariot déjà posée une fois sans jeton
    exchanged: false, // chariot déjà remis
  };
}

// Le héros est-il assez proche du comptoir pour parler à l'hôtesse ?
export function nearHotesse(def, walker) {
  const dx = walker.x - def.talkX;
  const dz = walker.z - def.talkZ;
  return dx * dx + dz * dz <= def.range * def.range;
}

// Indice d'image sur la planche unique de l'hôtesse :
//  - 0 : pose de référence (face) ;
//  - 1 .. idle : boucle d'attente (regards et cheveux) ;
//  - 1 + idle .. idle + talk : boucle de parole (calée sur l'écriture de sa bulle).
// Option « Réduire les animations » (choix 3A) : fige l'attente sur la pose 0, ralentit la parole (÷2).
export function hotesseFrame(sheet, time, talking, p, reduceMotion = false) {
  if (!sheet) return 0;
  const idle = sheet.idle ?? 0;
  const talk = sheet.talk ?? 0;
  const t = Math.max(0, time);
  if (talking && talk > 0) {
    const fps = Math.max(0, p.talkFps ?? 9) * (reduceMotion ? 0.5 : 1);
    if (fps <= 0) return 0;
    return 1 + idle + (Math.floor(t * fps) % talk);
  }
  if (reduceMotion || idle <= 0) return 0;
  const fps = Math.max(0, p.idleFps ?? 4.5);
  if (fps <= 0) return 0;
  return 1 + (Math.floor(t * fps) % idle);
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
