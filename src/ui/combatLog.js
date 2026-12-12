// Historique d'un combat de cartes, en texte simple, à copier-coller (demande de l'auteur, séance 120 : « pour
// comprendre ce qu'il s'est passé réellement durant la partie »). Construit à partir des événements de
// core/combat.js, au moment où ils arrivent (pas quand l'écran les montre) ; aucune page web ici.

import { KIND } from './combatInfo.js';
const END = { limite: 'limite atteinte', bloque: 'plus de carte qui puisse suivre', fin: 'tu arrêtes le combo', ko: 'elle est K.O.' };
const cardText = (k) => `${k.name} (${KIND[k.kind]} ${k.value}${k.poison ? ` + Poison ${k.poison}` : ''}${k.sick ? `, mal au ventre ${k.sick}` : ''})`;

export function createCombatLog() {
  const lines = [];
  let round = 0;
  let heroOpen = false; // le titre du tour du héros est déjà écrit
  let foe = '';
  let max = { hero: 0, enemy: 0 };

  const heroHeader = () => {
    if (heroOpen) return;
    heroOpen = true;
    round++;
    lines.push('', `— Tour ${round} : toi —`);
  };

  return {
    // Nouveau combat : l'historique repart de zéro.
    start(c) {
      lines.length = 0;
      round = 0;
      heroOpen = false;
      foe = c.enemy.name;
      max = { hero: c.hero.max, enemy: c.enemy.max };
      lines.push(`Combat contre ${foe} : toi ${c.hero.hp}/${max.hero} PV, ${foe} ${c.enemy.hp}/${max.enemy} PV.`);
      lines.push(`Ta main : ${c.hand.filter(Boolean).map(cardText).join(', ')}.`);
    },
    // Les événements que la logique vient de produire (c : l'état après l'action).
    add(events, c) {
      for (const e of events) {
        if (e.type === 'joue') {
          heroHeader();
          lines.push(`Tu joues ${cardText(e.card)}${e.drawn ? ` ; tu pioches ${cardText(e.drawn)}` : ''}.`);
        } else if (e.type === 'degats') {
          const cut = e.amount < e.card.value ? ` (force ${e.card.value}, il ne lui restait que ${e.amount} PV)` : '';
          lines.push(`  ${e.card.name} frappe : ${e.amount} dégâts${cut} → ${foe} ${e.hp}/${max.enemy} PV.`);
        } else if (e.type === 'soin') {
          const cut = e.amount < e.power ? ` (Soin ${e.power}, tes PV sont au maximum)` : '';
          lines.push(`  ${e.card.name} : +${e.amount} PV${cut} → toi ${e.hp}/${max.hero} PV.`);
        }
        else if (e.type === 'bilan' && e.side === 'hero') lines.push(`  Bilan : ${e.total} ${e.mode === 'attaque' ? 'dégâts' : 'PV rendus'} en ${e.count} carte${e.count > 1 ? 's' : ''} sur ${e.of} (${END[e.reason]}).`);
        else if (e.type === 'bilan') lines.push(`  Bilan : force ${e.strength}, paré ${e.parried} → tu perds ${e.total} PV.`);
        else if (e.type === 'rate') lines.push(`  ${e.card.name} rate sa cible : tu es ivre (0 dégât).`);
        else if (e.type === 'ivre') lines.push(`  Tu es ivre : chacune de tes ${e.attacks} prochaines attaques peut rater.`);
        else if (e.type === 'malade') lines.push(`  Viande crue : mal au ventre, ${e.amount} dégâts à chacun de tes 3 prochains tours.`);
        else if (e.type === 'empoisonne') lines.push(`  ${foe} est empoisonnée : ${e.amount} dégâts à chacun de ses 3 prochains tours.`);
        else if (e.type === 'passe') {
          heroHeader();
          lines.push(`Passe : ${e.count} carte${e.count > 1 ? 's' : ''} jetée${e.count > 1 ? 's' : ''}, autant de piochée${e.count > 1 ? 's' : ''}.`);
        } else if (e.type === 'melange') {
          heroHeader();
          lines.push('Panier vide : tu remélanges tes cartes (tour perdu).');
        } else if (e.type === 'poison') {
          heroOpen = false;
          lines.push('', `— Tour ${round} : ${foe} —`, `Le poison lui fait ${e.amount} dégâts → ${foe} ${e.hp}/${max.enemy} PV.`);
        } else if (e.type === 'attaque') {
          if (!lines.at(-1)?.startsWith('Le poison')) lines.push('', `— Tour ${round} : ${foe} —`);
          heroOpen = false;
          lines.push(`${foe} : ${e.name} (${e.hits} coup${e.hits > 1 ? 's' : ''}).`);
        } else if (e.type === 'coup') {
          const how = e.card ? `paré par ${e.card.name} (${KIND[e.card.kind]}, pare ${e.guard}) : ${e.parried} bloqués` : 'pas de défense (encaissé)';
          lines.push(`  Coup ${e.index + 1}/${e.of} : force ${e.strength}, ${how} → tu perds ${e.amount} PV (toi ${e.hp}/${max.hero}).`);
        } else if (e.type === 'malaise') {
          heroHeader();
          lines.push(`Mal au ventre : tu perds ${e.amount} PV → toi ${e.hp}/${max.hero} PV.`);
        } else if (e.type === 'victoire') lines.push('', `Victoire ! ${foe} s'enfuit vers les caisses.`);
        else if (e.type === 'defaite') lines.push('', 'Défaite : tu tombes dans les pommes au milieu du rayon.');
      }
      // Début du tour du héros : sa nouvelle main.
      if (c.phase === 'hero' && !c.played.length && events.some((e) => e.type === 'coup' || e.type === 'melange')) {
        heroHeader();
        lines.push(`Ta main : ${c.hand.filter(Boolean).map(cardText).join(', ')}.`);
      }
    },
    text: () => lines.join('\n'),
  };
}
