// Écran de combat : ce que dit la bulle d'une carte, pourquoi une carte est grisée, et le gabarit de l'écran.

// Pourquoi une carte est grisée (core/combat.js : whyNot) : une ligne courte dans la bulle (suite 15).
export const WHY = {
  armure: 'Sert à son tour, pour parer.',
  defense: 'Pour parer : une Armure ou une Arme.',
  attaque: 'Pas de soin ce tour-ci.',
  soin: 'Pas d’attaque ce tour-ci.',
  choix: 'Choisis d’abord « Attaquer » ou « Se soigner ».',
  cible: 'Tu te vises : seulement des soins. Vise la Cliente pour attaquer.',
  inutile: 'Inutilisable : joue-la pour t’en débarrasser.',
  attente: '',
};

// Ce que montre la bulle d'une carte (comme Baten Kaitos, demande de l'auteur, suite 15) : ses valeurs, sans phrase.
// atk : attaque (un Lancer est une attaque) ; def : ce qu'elle pare (guard) ; soin ; poison ; note : un effet en plus.
export function cardStats(k, guard) {
  const s = { atk: 0, def: 0, soin: 0, poison: 0, note: '' };
  if (k.kind === 'arme') Object.assign(s, { atk: k.value, def: guard });
  else if (k.kind === 'lancer') Object.assign(s, { atk: k.value, poison: k.poison ?? 0, soin: k.heal ?? 0, note: k.heal && k.drunk ? 'Bue : ivre' : '' });
  else if (k.kind === 'soin') Object.assign(s, { soin: k.value, note: k.sick ? 'Mal au ventre' : '' });
  else if (k.kind === 'armure') Object.assign(s, { def: guard, soin: k.heal ?? 0 });
  else if (k.kind === 'inutile') s.note = 'Inutilisable';
  return s;
}

// Petites icônes de la bulle ([TEMP] papier découpé, en attendant les dessins de l'auteur).
export const ICON = {
  atk: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14.8 1.2 14.2 4.9 7.1 12 4 8.9 11.1 1.8z" fill="#fff8ec" stroke="#3d352a" stroke-width="1.3" stroke-linejoin="round"/><path d="M2.4 8.6l5 5M4.4 11.6 1.5 14.5" stroke="#3d352a" stroke-width="2.3" stroke-linecap="round"/></svg>', // épée large (17/12 : la fine se lisait comme un « interdit »)
  def: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l6 2.2v4.6c0 3.6-2.6 5.8-6 7.2-3.4-1.4-6-3.6-6-7.2V3.2z" fill="#5f7a96" stroke="#3d352a" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  soin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.5S1.2 10.2 1.2 5.6A3.4 3.4 0 0 1 8 4.2a3.4 3.4 0 0 1 6.8 1.4c0 4.6-6.8 8.9-6.8 8.9z" fill="#6f9a5e" stroke="#3d352a" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  poison: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6" cy="9.5" r="4.5" fill="#8fbf5a" stroke="#3d352a" stroke-width="1.4"/><circle cx="12" cy="4.5" r="2.8" fill="#8fbf5a" stroke="#3d352a" stroke-width="1.4"/></svg>',  // Effets en plus, sur la carte (séance 122, demande de l'auteur : une icône par effet) : mal au ventre (visage
  // nauséeux), ivre (chope de bière), inutilisable (sens interdit). ln : trait sans remplissage ; ink : point d'encre.
  sick: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="#e6d68a" stroke="#3d352a" stroke-width="1.4"/><circle class="ink" cx="5.8" cy="6.4" r="1" fill="#3d352a"/><circle class="ink" cx="10.2" cy="6.4" r="1" fill="#3d352a"/><path class="ln" d="M4.6 11q.85-1.1 1.7 0t1.7 0 1.7 0 1.7 0" fill="none" stroke="#3d352a" stroke-width="1.3" stroke-linecap="round"/></svg>',
  drunk: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5h7v8.5H3z" fill="#e9b94a" stroke="#3d352a" stroke-width="1.4" stroke-linejoin="round"/><path class="ln" d="M10 7.2h1.6a1.4 1.4 0 0 1 1.4 1.4v1.4a1.4 1.4 0 0 1-1.4 1.4H10" fill="none" stroke="#3d352a" stroke-width="1.4"/><circle cx="4.6" cy="4.4" r="1.9" fill="#fff8ec" stroke="#3d352a" stroke-width="1.2"/><circle cx="8" cy="3.9" r="2.2" fill="#fff8ec" stroke="#3d352a" stroke-width="1.2"/></svg>',
  inutile: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle class="ln" cx="8" cy="8" r="5.6" fill="none" stroke="#3d352a" stroke-width="2.2"/><path class="ln" d="M4.1 11.9 11.9 4.1" fill="none" stroke="#3d352a" stroke-width="2.2"/></svg>',
};
// La bulle (séance 122, proposition de l'auteur) : le nom de la carte, ses effets en plus (poison…) et son stade ;
// l'attaque, la défense et le soin y sont aussi quand ils ne sont pas écrits sur la carte (réglage « Valeurs des
// cartes » : « dans la bulle », choix de l'auteur du 15/12, comme Baten Kaitos).
export const STAGE_LABEL = { frais: 'Frais', mur: 'Mûr', pourri: 'Pourri' }; // un outil ne vieillit pas : pas de stade
// Bulle de retour (17/12, point 2 de l'auteur) : palier, sorte et élément de la carte, sans ses valeurs (cachées :
// on se fie au palier bronze, argent, or). L'élément (natures des données) n'agit pas encore sur le combat (B2).
export const TIER_LABEL = { bronze: 'Bronze', argent: 'Argent', or: 'Or' };
export function sortLabel(k, guard) {
  if (k.kind === 'arme') return guard > 0 ? 'Attaque et défense' : 'Attaque';
  if (k.kind === 'lancer') return k.heal ? 'Attaque ou soin' : 'Attaque';
  if (k.kind === 'armure') return k.heal ? 'Défense ou soin' : 'Défense';
  return { soin: 'Soin', inutile: 'Inutilisable' }[k.kind] ?? '';
}
const NATURE = { acide: 'Acide', amer: 'Amer', chaud: 'Chaud', contondant: 'Contondant', electrique: 'Électrique', glace: 'Glacé', gras: 'Gras', liquide: 'Liquide', moisi: 'Moisi', propre: 'Propre', sale: 'Sale', sec: 'Sec', sucre: 'Sucré', tranchant: 'Tranchant' };
export const natureLabel = (k) => (k.natures ?? []).map((n) => NATURE[n] ?? n).join(' · ');
const BUBBLE_HTML = `<div class="combat-info">
          <div class="combat-info-name"></div>
          <div class="combat-info-kind"><span class="combat-info-tier"></span><span class="combat-info-sort"></span></div>
          <div class="combat-info-nat"></div>
          <div class="combat-info-stats"><span class="combat-stat stat-atk">${ICON.atk}<b>ATK</b><i></i></span><span class="combat-stat stat-def">${ICON.def}<b>DEF</b><i></i></span><span class="combat-stat stat-soin">${ICON.soin}<b>SOIN</b><i></i></span><span class="combat-stat stat-poison">${ICON.poison}<b>POISON</b><i></i></span><span class="combat-info-note"></span><span class="combat-info-stage"></span></div>
          <div class="combat-info-why"></div>
        </div>`;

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
// L'écran de combat (construit une fois, ui/combat.js) : les PV de la Cliente en haut à droite, les tiens en bas à gauche
// (même taille, séance 122), ta main et les boutons en bas.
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
      <p class="combat-say say-enemy" hidden></p>
      <div class="combat-foe">${FOE_SVG}<span class="combat-bubbles" aria-hidden="true">${'<i></i>'.repeat(BUBBLES)}</span><span class="combat-pop"></span><span class="combat-poisonpop"></span></div>
    </div>
  </div>
  <div class="combat-bottom">
    <div class="combat-side">
      <button class="combat-histbtn" data-b="hist">Historique</button>
      <div class="combat-who combat-hero">
        <div class="combat-name">Toi</div>
        <div class="combat-bar"><span class="combat-fill"></span><span class="combat-hp"></span></div>
        <div class="combat-drunk"></div>
        <span class="combat-pop"></span>
      </div>
    </div>
    <div class="combat-handcol">
      <div class="combat-say"><p class="combat-log" aria-live="polite"></p><p class="combat-prompt"></p></div>
      <div class="combat-choice">
        <button class="primary" data-b="atk">Attaquer</button>
        <button class="primary" data-b="heal">Se soigner</button>
        <button data-b="pass">Passe</button>
      </div>
      <div class="combat-hand">
        ${BUBBLE_HTML}
      </div>
    </div>
    <div class="combat-buttons">
      <button class="primary" data-b="cont">Continuer</button>
      <button data-b="target">Cible : la Cliente</button>
      <button class="primary" data-b="end">Fin du tour</button>
      <button class="primary" data-b="passOk"></button>
      <button data-b="cancel">Annuler</button>
      <button class="primary" data-b="noDef">Encaisser</button>
      <button class="primary" data-b="again"></button>
      <button data-b="leave">Retour au rayon</button>
    </div>
  </div>
  <div class="combat-veil" hidden></div>
  <div class="combat-intro" hidden><span class="combat-intro-text">À toi !</span></div>
  <p class="combat-say say-hero" hidden></p>
  <div class="combat-herohit" aria-label="Toi : un double appui pour te viser"></div>`;
