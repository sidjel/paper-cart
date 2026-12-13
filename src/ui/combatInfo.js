// Textes de l'écran de combat : la fiche d'une carte (type, stade, natures, effet en clair) et pourquoi une
// carte est grisée (choix 3A de l'auteur, séance 120). Aucune page web ici.

export const KIND = { arme: 'Arme', lancer: 'Lancer', soin: 'Soin', armure: 'Armure', inutile: 'Inutilisable', ennemi: 'Attaque' };
const STAGE = { frais: 'Frais', mur: 'Mûr', pourri: 'Pourri', outil: 'Outil (ne vieillit pas)' };
const NATURE = {
  acide: 'Acide', amer: 'Amer', chaud: 'Chaud', contondant: 'Contondant', electrique: 'Électrique', glace: 'Glacé', gras: 'Gras',
  liquide: 'Liquide', moisi: 'Moisi', propre: 'Propre', sale: 'Salé', sec: 'Sec', sucre: 'Sucré', tranchant: 'Tranchant',
};
// Pourquoi une carte est grisée (core/combat.js : whyNot).
export const WHY = {
  armure: 'Pas maintenant : une Armure sert seulement au tour de l’adversaire, pour parer ses coups.',
  defense: 'Pas maintenant : contre ses coups, seules les Armures et les Armes parent.',
  attaque: 'Pas ce tour : tu as choisi d’attaquer (pas de soin dans le même tour).',
  soin: 'Pas ce tour : tu as choisi de te soigner (pas d’attaque dans le même tour).',
  choix: 'Choisis d’abord : « Attaquer » ou « Se soigner ».',
  inutile: 'Inutilisable : elle ne sert à rien en combat. Fais-la partir avec une Passe.',
  attente: '',
};

// La fiche d'une carte : { kind : « · Arme · Mûr · Gras », what : ce qu'elle fait } ; guard : ce qu'elle pare.
export function cardFacts(k, guard) {
  const natures = k.natures.map((n) => NATURE[n] ?? n).join(', ');
  let what = '';
  if (k.kind === 'arme') what = `Attaque : ${k.value} dégâts à l’adversaire.${guard ? ` En urgence, à son tour : pare jusqu’à ${guard} dégâts d’un coup (une Armure pare mieux).` : ' Trop petite pour parer.'}`;
  else if (k.kind === 'lancer') what = `Attaque (on la lance) : ${k.value} dégâts à l’adversaire${k.poison ? `, puis poison : ${k.poison} dégâts à chacun de ses 3 prochains tours` : ''}.${k.heal ? ` Ou bois-la (« Se soigner ») : +${k.heal} PV, mais tu seras ivre : chacune de tes ${k.drunk} attaques suivantes peut rater sa cible.` : ''}`;
  else if (k.kind === 'inutile') what = 'Trop abîmée : elle ne se mange pas et ne se lance pas. Elle encombre ta main.';
  else if (k.kind === 'soin') what = `Soin : te rend ${k.value} PV${k.sick ? `, mais mal au ventre : tu perdras ${k.sick} PV au début de chacun de tes 3 prochains tours` : ''}.`;
  else what = `Défense : au tour de l’adversaire, pare jusqu’à ${guard} dégâts d’un coup.${k.heal ? ` Ou mange-la (« Se soigner ») : +${k.heal} PV.` : ''}`;
  return { kind: `· ${KIND[k.kind]} · ${STAGE[k.stage] ?? k.stage}${natures ? ` · ${natures}` : ''}`, what };
}

// [TEMP] Silhouette provisoire de la Cliente pressée (papier découpé), en attendant le dessin de l'auteur.
const FOE_SVG = `<svg viewBox="0 0 120 160" aria-hidden="true">
  <ellipse cx="60" cy="154" rx="40" ry="5" fill="rgb(61 53 42 / 0.2)"/>
  <path d="M32 152 L40 70 Q60 60 80 70 L88 152 Z" fill="#8a5a6b" stroke="#3d352a" stroke-width="3"/>
  <circle cx="60" cy="44" r="20" fill="#e8cfae" stroke="#3d352a" stroke-width="3"/>
  <path d="M40 40 Q42 18 60 20 Q80 18 82 42 Q76 30 60 32 Q46 30 40 40 Z" fill="#6b5a4a" stroke="#3d352a" stroke-width="2"/>
  <path d="M50 46 L56 48 M64 48 L70 46" stroke="#3d352a" stroke-width="3" stroke-linecap="round"/>
  <path d="M54 58 Q60 54 66 58" fill="none" stroke="#3d352a" stroke-width="3" stroke-linecap="round"/>
  <path d="M86 92 L106 100 L102 136 L80 132 Z" fill="#d9a441" stroke="#3d352a" stroke-width="3"/>
  <path d="M88 96 Q94 78 102 98" fill="none" stroke="#3d352a" stroke-width="3"/>
</svg>`;

// [TEMP] Petite main en papier qui montre la carte choisie au clavier et à la manette (choix 3D de l'auteur).
export const CURSOR_SVG = `<svg class="combat-cursor" viewBox="0 0 44 30" aria-hidden="true">
  <rect x="1" y="8" width="7" height="15" rx="2" fill="#c0503f" stroke="#3d352a" stroke-width="2"/>
  <rect x="7" y="6" width="19" height="19" rx="7" fill="#fff8ec" stroke="#3d352a" stroke-width="2"/>
  <rect x="20" y="7" width="22" height="7" rx="3.5" fill="#fff8ec" stroke="#3d352a" stroke-width="2"/>
  <rect x="18" y="14" width="9" height="5" rx="2.5" fill="#fff8ec" stroke="#3d352a" stroke-width="2"/>
  <rect x="18" y="19" width="8" height="5" rx="2.5" fill="#fff8ec" stroke="#3d352a" stroke-width="2"/>
  <path d="M12 7 Q14 1 20 3 Q22 5 19 8" fill="#fff8ec" stroke="#3d352a" stroke-width="2" stroke-linejoin="round"/>
</svg>`;

// Bouton qui reçoit aussi la petite main (« Fin du tour », « Historique »…) : son texte passe dans une étiquette,
// qu'on peut changer sans retirer la main. Renvoie l'étiquette.
export function withCursor(button) {
  const label = document.createElement('span');
  label.textContent = button.textContent;
  button.replaceChildren(label);
  button.insertAdjacentHTML('beforeend', CURSOR_SVG);
  return label;
}

const BUBBLES = 3; // bulles du poison autour de la Cliente (3, de tailles différentes : demande de l'auteur, suite 11)
// L'écran de combat (construit une fois, ui/combat.js) : la Cliente en haut, le héros, sa main et les boutons en bas.
export const COMBAT_HTML = `
  <div class="combat-top">
    <div class="combat-who combat-enemy">
      <div class="combat-name"></div>
      <div class="combat-bar"><span class="combat-fill"></span><span class="combat-hp"></span></div>
      <div class="combat-poison"></div>
    </div>
    <div class="combat-turn" aria-live="polite"><span class="combat-turn-text"></span></div>
  </div>
  <div class="combat-mid">
    <div class="combat-arena">
      <div class="combat-foe">${FOE_SVG}<span class="combat-bubbles" aria-hidden="true">${'<i></i>'.repeat(BUBBLES)}</span><span class="combat-pop"></span><span class="combat-poisonpop"></span></div>
    </div>
  </div>
  <div class="combat-bottom">
    <div class="combat-side">
      <button class="combat-histbtn" data-b="hist">Historique</button>
    </div>
    <div class="combat-handcol">
      <div class="combat-say"><p class="combat-log" aria-live="polite"></p><p class="combat-prompt"></p></div>
      <div class="combat-choice">
        <button class="primary" data-b="atk">Attaquer</button>
        <button class="primary" data-b="heal">Se soigner</button>
        <button data-b="pass">Passe</button>
      </div>
      <div class="combat-hand">
        <div class="combat-info">
          <div class="combat-info-head"><b class="combat-info-name"></b> <span class="combat-info-kind"></span></div>
          <div class="combat-info-what"></div>
          <div class="combat-info-why"></div>
        </div>
      </div>
      <div class="combat-who combat-hero">
        <div class="combat-name">Toi</div>
        <div class="combat-bar"><span class="combat-fill"></span><span class="combat-hp"></span></div>
        <div class="combat-drunk"></div>
        <span class="combat-pop"></span>
      </div>
    </div>
    <div class="combat-buttons">
      <button class="primary" data-b="cont">Continuer</button>
      <button class="primary" data-b="end">Fin du tour</button>
      <button class="primary" data-b="passOk"></button>
      <button data-b="cancel">Annuler</button>
      <button class="primary" data-b="noDef">Encaisser</button>
      <button class="primary" data-b="again"></button>
      <button data-b="leave">Retour au rayon</button>
    </div>
  </div>
  <div class="combat-veil" hidden></div>`;
