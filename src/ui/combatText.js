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
  if (choosing) {
    const [atk, heal] = [canChoose(c, 'attaque'), canChoose(c, 'soin')];
    return atk && heal ? 'Ton tour : attaquer ou te soigner ?' : atk ? 'Ton tour : rien pour te soigner, attaque (ou Passe).' : heal ? 'Ton tour : rien pour attaquer, soigne-toi (ou Passe).' : 'Rien pour attaquer ni te soigner : fais une Passe.';
  }
  return anyPlayable(c) ? `${c.mode === 'soin' ? 'Soin' : 'Attaque'} : choisis une carte, elle agit aussitôt (jusqu’à ${c.perTurn} à la suite).` : 'Aucune carte jouable : fais une Passe.';
}
