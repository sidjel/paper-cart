// Historique d'un combat de cartes, en texte simple, à copier-coller (demande de l'auteur, séance 120 : « pour
// comprendre ce qu'il s'est passé réellement durant la partie »). Séance 120, suite 11 : plus clair et plus court
// (un titre par tour, une ligne par carte ou par coup, le total ; ni la main ni les cartes piochées).
// Construit à partir des événements de core/combat.js, au moment où ils arrivent ; aucune page web ici.

const HERO = ['joue', 'degats', 'soin', 'soinElle', 'rate', 'ivre', 'malade', 'empoisonne', 'passe', 'melange', 'malaise'];

export function createCombatLog() {
  const lines = [];
  let round = 0;
  let side = ''; // dernier titre écrit : 'hero' ou 'enemy'
  let foe = '';

  const header = (who) => {
    if (side === who) return;
    if (who === 'hero') round++;
    side = who;
    lines.push('', `TOUR ${round} · ${who === 'hero' ? 'TOI' : foe.toUpperCase()}`);
  };
  const say = (t) => lines.push(`  ${t}`);
  const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

  return {
    // Nouveau combat : l'historique repart de zéro.
    start(c) {
      lines.length = 0;
      round = 0;
      side = '';
      foe = c.enemy.name;
      lines.push(`Combat contre ${foe} : toi ${c.hero.hp} PV, elle ${c.enemy.hp} PV.`);
    },
    // Les événements que la logique vient de produire.
    add(events) {
      for (const e of events) {
        const t = e.type;
        if (HERO.includes(t)) header('hero');
        if (t === 'poison' || t === 'attaque') header('enemy');
        if (t === 'degats') say(`${e.card.name}${e.strikes > 1 ? `, coup ${e.strike + 1}/${e.strikes}` : ''} : ${e.amount} dégâts${e.quick ? ' (vite : bonus de vitesse)' : ''}${e.amount < (e.rolled ?? e.card.value) ? ` (il ne lui restait que ${e.amount} PV)` : ''} → ${foe} ${e.hp} PV`);
        else if (t === 'soin') say(`${e.card.name} : +${e.amount} PV${e.amount < e.power ? ` (Soin ${e.power}, tu étais presque au maximum)` : ''} → toi ${e.hp} PV`);
        else if (t === 'soinElle') say(`${e.card.name} : la soigne, +${e.amount} PV → ${foe} ${e.hp} PV`);
        else if (t === 'jetee') say(e.defend ? `${e.card.name} : ne pare rien, jetée (une autre piochée)` : `${e.card.name} : ne sert à rien ici, jetée (ton tour s'arrête)`);
        else if (t === 'prix') say(e.side === 'hero' ? `${e.name} : +${e.pct} % → −${e.amount} PV pour elle, ${foe} ${e.hp} PV` : `${e.name} : ${e.pct} % de rendu → +${e.amount} PV, toi ${e.hp} PV`);
        else if (t === 'rate') say(`${e.card.name} : ratée, tu es ivre (0 dégât)`);
        else if (t === 'ivre') say(`Tu es ivre : tes ${e.attacks} prochaines attaques peuvent rater`);
        else if (t === 'malade') say(`Viande crue : mal au ventre, −${e.amount} PV à chacun de tes 3 prochains tours`);
        else if (t === 'empoisonne') say(`${foe} empoisonnée : −${e.amount} PV à chacun de ses 3 prochains tours`);
        else if (t === 'passe') say(`Passe : ${plural(e.count, 'carte')} changée${e.count > 1 ? 's' : ''}`);
        else if (t === 'melange') say('Panier vide : tu remélanges tes cartes (tour perdu)');
        else if (t === 'malaise') say(`Mal au ventre : −${e.amount} PV → toi ${e.hp} PV`);
        else if (t === 'poison') say(`Poison : ${e.amount} dégâts → ${foe} ${e.hp} PV`);
        else if (t === 'attaque') say(`${e.name} : ${plural(e.hits, 'coup')}`);
        else if (t === 'coup') say(`Coup ${e.index + 1} : ${e.strength}, ${e.card ? `paré ${e.parried} par ${e.card.name}` : 'encaissé'} → ${e.amount ? `−${e.amount} PV` : 'rien perdu'}, toi ${e.hp} PV`);
        else if (t === 'bilan') say(e.side === 'enemy' ? `Total : tu perds ${e.total} PV` : e.mode === 'soin' ? `Total : +${e.total} PV` : !e.mode ? 'Aucun effet' : e.total < 0 ? `Elle reprend ${-e.total} PV` : `Total : ${e.total} dégâts`);
        else if (t === 'victoire') lines.push('', `Victoire ! ${foe} s'enfuit vers les caisses.`);
        else if (t === 'defaite') lines.push('', 'Défaite : tu tombes dans les pommes au milieu du rayon.');
      }
    },
    text: () => lines.join('\n'),
  };
}
