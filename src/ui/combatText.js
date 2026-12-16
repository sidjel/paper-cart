// Consigne du combat (au-dessus de ta main, demande de l'auteur, suite 14) : ce que le joueur peut faire maintenant.
// s : { c (core/combat.js), live (ton combo est en cours et montré), waiting (le bilan attend un appui), busy (des
// événements défilent), touch (dernier appui au doigt), passMode, choosing (« Attaquer » ou « Se soigner » d'abord) }.

import { anyPlayable, canChoose } from '../core/combat.js';

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

export function promptText({ c, live, waiting, busy, touch, passMode, choosing }) {
  if (live && c.played.length) {
    const left = c.perTurn - c.played.length;
    return `Encore ${plural(left, 'carte')} possible${left > 1 ? 's' : ''} : choisis la suivante, ou « Fin du tour ».`;
  }
  if (waiting) return touch ? 'Touche l’écran pour continuer.' : 'Appuie sur « Continuer » pour la suite.';
  if (busy) return '';
  if (c.phase === 'won') return 'Le rayon est à toi.';
  if (c.phase === 'lost') return 'On recommence ?';
  if (c.phase === 'defend') return `Coup ${c.hit + 1} sur ${c.intent.hits.length} : pare avec une Armure (une Arme en urgence), ou encaisse.`;
  if (passMode) return 'Passe : choisis les cartes à jeter, puis valide.';
  if (c.phase === 'hero' && c.mode === null && !c.askMode && !c.played.length)
    return anyPlayable(c) ? `Ton tour : ${c.target === 'hero' ? 'tu te vises, joue un soin' : 'vise la Cliente, joue une attaque'} (la cible change avec « Cible »).` : c.target === 'hero' ? 'Aucun soin en main : vise la Cliente (« Cible »).' : 'Rien d’utile en main : joue une carte pour t’en débarrasser.';
  if (choosing) {
    const [atk, heal] = [canChoose(c, 'attaque'), canChoose(c, 'soin')];
    return atk && heal ? 'Ton tour : attaquer ou te soigner ?' : atk ? 'Ton tour : rien pour te soigner, attaque (ou Passe).' : heal ? 'Ton tour : rien pour attaquer, soigne-toi (ou Passe).' : 'Rien pour attaquer ni te soigner : fais une Passe.';
  }
  return anyPlayable(c) ? `${c.mode === 'soin' ? 'Soin' : 'Attaque'} : choisis une carte, elle agit aussitôt (jusqu’à ${c.perTurn} à la suite).` : 'Aucune carte jouable : fais une Passe.';
}

// Cible du tour (choix 1A de l'auteur, 16/12) : le bouton « Cible : … » et la marque sur la Cliente ou sur ta barre.
export function showAim({ box, btn, label, c, on, button = true }) {
  btn.hidden = !on || !button; // bouton « Cible » en pause par défaut : un double appui sur la cible suffit (16/12)
  const t = c.target === 'hero' ? 'Cible : toi' : 'Cible : la Cliente';
  if (label.textContent !== t) label.textContent = t;
  box.classList.toggle('aim-hero', on && c.target === 'hero');
  box.classList.toggle('aim-foe', on && c.target === 'enemy');
}

// Comme Baten Kaitos (choix 2 et 4A de l'auteur, 15/12) : une carte jetée, et le bonus des chiffres (paire, suite…).
// u : { fx (combatEffects.js), foeEl, heroEl, view (ce que l'écran montre), sound } ; renvoie la phrase de l'historique.
export function extraEvent(e, { fx, foeEl, heroEl, view, sound }) {
  if (e.type === 'ivre') {
    view.drunk = e.attacks;
    return `Tu es ivre ! Chacune de tes ${e.attacks} prochaines attaques peut rater sa cible.`;
  }
  if (e.type === 'malade') {
    sound('poison');
    return `Viande crue : tu auras mal au ventre (−${e.amount} PV à chacun de tes 3 prochains tours).`;
  }
  if (e.type === 'soinElle') {
    view.enemy = e.hp;
    fx.pop(foeEl, `+${e.amount}`, 'heal');
    sound('soigne');
    return `${e.card.name} la soigne : +${e.amount} PV pour elle.`;
  }
  if (e.type === 'jetee') {
    sound('passe');
    return e.defend ? `${e.card.name} ne pare rien : tu la jettes et tu en pioches une autre.` : `${e.card.name} ne sert à rien ici : tu t’en débarrasses, ton tour s’arrête.`;
  }
  if (e.side === 'hero') {
    view.enemy = e.hp;
    fx.pop(foeEl, `${e.name} ! −${e.amount}`, 'hurt');
    sound('frappe');
    return `${e.name} : +${e.pct} % de dégâts (+${e.amount}).`;
  }
  view.hero = e.hp;
  fx.pop(heroEl, `${e.name} ! +${e.amount}`, 'heal');
  sound('soigne');
  return `${e.name} en défense : −${e.pct} % de dégâts (tu récupères ${e.amount} PV).`;
}
