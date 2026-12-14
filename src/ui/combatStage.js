// Le centre de l'écran de combat, comme dans Baten Kaitos 1 (choix 3ABCD, 4A et 5A de l'auteur, séance 120) :
// - en haut à gauche, des encoches (une par carte permise dans le combo, demande de l'auteur à la suite 11) où se
//   posent les cartes jouées : à ton tour, tes cartes (celle qui agit soulevée, son nom dans un bandeau, celle déjà
//   choisie pour la suite marquée « Suivante ») ; au tour de l'adversaire, ses cartes d'attaque (une par coup, au
//   même format que les tiennes ; force « ? » jusqu’au coup ; elles arrivent une par une), et ta parade posée dessus ;
// - le bilan de fin de tour, des deux côtés ; la pile du panier avec son nombre de cartes (en bas à droite).
// Préparé une fois au chargement, rempli ensuite (rien n'est créé en jeu, un contenu inchangé n'est pas réécrit).

import { cardShell, fillCard } from './cards.js';
import { ICON, cardStats } from './combatInfo.js';

const MAX_RAIL = 4; // encoches au plus (réglage « cartes jouées par tour » : 4 au plus ; ses coups : 3 au plus)
const MAX_ROWS = 5; // lignes du bilan au plus
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const END = { limite: 'Limite atteinte', bloque: 'Plus de carte qui puisse suivre', fin: 'Tu arrêtes le combo', ko: 'Elle est K.O. !' };
const BLANK = { uid: 'vide', name: '', kind: 'vide', value: '', stage: 'frais', product: null }; // encoche vide

// Valeurs écrites sur la carte (séance 122, réglage ⚙ « Valeurs des cartes ») : attaque en rouge (un Lancer est une
// attaque), défense en bleu, soin en vert, chacune avec son dessin (épée, bouclier, cœur : on les distingue sans les
// couleurs). C (choix de l'auteur) : en bas de la carte, façon Pokémon, le dessin et le chiffre seulement ; A : en haut
// à gauche, la valeur principale en premier. Préparées dans la carte au chargement (rien n'est créé en jeu).
// Les effets en plus suivent, chacun avec son icône (demande de l'auteur) : poison et mal au ventre avec leurs dégâts par
// tour, ivre (Bière bue) et inutilisable, l'icône seule.
const VALS = ['atk', 'def', 'soin'];
const FX = ['poison', 'sick', 'drunk', 'inutile'];
const VAL_LABEL = { atk: 'ATK', def: 'DEF', soin: 'Soin', poison: 'Poison', sick: 'Mal au ventre', drunk: 'Ivre', inutile: 'Inutilisable' };
const MAIN_VAL = { armure: 'def', soin: 'soin' }; // sinon l'attaque
const valsHtml = (where) => `<span class="card-vals vals-${where}">${[...VALS, ...FX].map((v) => `<b data-v="${v}" hidden>${ICON[v]}<em>${VAL_LABEL[v]}</em><i></i></b>`).join('')}</span>`;
const effects = (card) => ({ poison: card.poison || 0, sick: card.sick || 0, drunk: card.drunk ? '' : null, inutile: card.kind === 'inutile' ? '' : null });
export function combatShell() {
  const el = cardShell();
  el.querySelector('.card-top').insertAdjacentHTML('beforeend', valsHtml('top'));
  el.querySelector('.card-props').insertAdjacentHTML('beforebegin', valsHtml('bot'));
  return el;
}

// Remplit une carte du combat (main, combo, parade).
// guard(card) : ce qu'elle pare au tour de l'adversaire (une Arme : sa parade d'urgence, « Pare 10 »).
export function makeFill(imageUrl, guard) {
  return (el, card, extra = '') => {
    const props = []; // sorte et effets se lisent à leurs dessins (épée, bouclier, cœur, poison…) : plus d'étiquette (séance 122)
    const s = card.kind === 'ennemi' ? { atk: card.value } : cardStats(card, guard(card));
    const fx = card.kind === 'ennemi' ? {} : effects(card);
    const main = MAIN_VAL[card.kind] ?? 'atk';
    for (const b of el.querySelectorAll('.card-vals b')) {
      const v = b.dataset.v;
      const isFx = FX.includes(v);
      const val = isFx ? fx[v] : s[v];
      b.hidden = isFx ? val === null || val === undefined || val === 0 : !val;
      const r = isFx ? 'fx' : v === main ? 'main' : 'alt'; // la principale d'abord ; l'autre clignote quand c'est elle qui sert
      if (b.dataset.r !== r) b.dataset.r = r;
      const t = String(val || '');
      if (b.lastChild.textContent !== t) b.lastChild.textContent = t;
    }
    fillCard(el, { name: card.name, power: card.value, stage: card.stage, properties: props, num: card.num }, card.product ? imageUrl(card.product) : '', ` card-combat kind-${card.kind} ${card.product ? 'has-img' : 'no-img'}${card.num ? ' has-num' : ''}${extra}`); // avec image : le nom est dans la bulle (comme Baten Kaitos) ; sans image : le nom à sa place
    el.querySelector('.card-img').style.visibility = card.product ? '' : 'hidden'; // même hauteur sans image
  };
}

// Carte à deux usages (une Arme qui pare, la Bière qui se boit, la Boîte de Céréales qui se mange) : l'usage possible
// maintenant clignote doucement (choix de l'auteur, séance 120, suite 10). guard : ce qu'elle pare.
export function faceOf(c, k, guard) {
  if (!((k.kind === 'arme' && guard > 0) || k.heal > 0)) return '';
  const alt = c.phase === 'defend' ? k.kind === 'arme' : c.mode === 'soin' && k.kind !== 'soin'; // l'Armure pare avec sa 1re inscription
  return alt ? ' glow-alt' : ' glow-main';
}

const setText = (el, v) => {
  if (el.textContent !== v) el.textContent = v;
};

// mid : le centre de l'écran ; side : la colonne des boutons (la pile s'y pose, en bas à droite).
// motion : les glissements des cartes (combatMotion.js).
export function createCombatStage(mid, side, fill, motion) {
  const rail = document.createElement('div');
  rail.className = 'combat-rail';
  // Le chrono : un médaillon doré, ∞ dedans tant que le combat n'a pas de temps limité (choix 7B de l'auteur, séance 122).
  rail.innerHTML = '<div class="combat-rail-head"><div class="combat-count"></div><div class="combat-cardname"></div></div><div class="combat-chrono" title="Temps illimité">∞</div><div class="combat-rail-cards"></div>';
  const cardsEl = rail.querySelector('.combat-rail-cards');
  const items = [];
  for (let i = 0; i < MAX_RAIL; i++) {
    const wrap = document.createElement('div');
    wrap.className = 'combat-rail-item';
    const label = document.createElement('span');
    label.className = 'combat-rail-label';
    const card = combatShell();
    const guard = combatShell(); // ta parade, posée sur sa carte d'attaque
    wrap.append(label, card, guard);
    cardsEl.appendChild(wrap);
    items.push({ wrap, label, card, guard, key: '', gkey: '', uid: '', land: '', gland: '' });
  }
  const count = rail.querySelector('.combat-count');
  const name = rail.querySelector('.combat-cardname');

  const bilan = document.createElement('div');
  bilan.className = 'combat-bilan';
  bilan.hidden = true;
  bilan.innerHTML = `<p class="combat-bilan-title"></p><p class="combat-bilan-why"></p><div class="combat-bilan-rows">${'<div class="combat-bilan-row"><span></span><b></b></div>'.repeat(MAX_ROWS)}</div><p class="combat-bilan-total"></p>`;
  const rows = [...bilan.querySelectorAll('.combat-bilan-row')].map((r) => ({ r, what: r.firstChild, n: r.lastChild }));
  const bl = { title: bilan.querySelector('.combat-bilan-title'), why: bilan.querySelector('.combat-bilan-why'), total: bilan.querySelector('.combat-bilan-total') };

  const pile = document.createElement('div');
  pile.className = 'combat-pile';
  pile.innerHTML = '<b class="combat-pile-n"></b><span class="combat-pile-t">Panier</span>';
  const pileN = pile.querySelector('.combat-pile-n');

  mid.prepend(rail);
  mid.appendChild(bilan);
  side.appendChild(pile);

  // n encoches ; list : [{ card, label, state : 'done' | 'striking' | 'next', guard, foe }] (au-delà : encoches vides).
  // used : encoches utiles (au-delà, la place reste gardée mais vide : son attaque à 1 coup n'en montre pas 3).
  function showSlots(n, list, used = n) {
    const before = items.map((it) => it.uid); // une carte qui vient de l'encoche de gauche y glisse
    // Écart entre deux encoches voisines, lu avant toute écriture et seulement si une carte va glisser (séance 122).
    const slides = list.some((x, i) => i > 0 && i < n && x && String(x.card.uid) !== items[i].uid && before[i - 1] === String(x.card.uid));
    if (slides) motion.step(items[0].wrap, items[1].wrap);
    items.forEach((it, i) => {
      it.wrap.hidden = i >= n;
      it.wrap.classList.toggle('unused', i >= used);
      if (i >= n) return;
      const x = list[i];
      it.wrap.classList.toggle('empty', !x);
      setText(it.label, x ? x.label : String(i + 1));
      const card = x ? x.card : BLANK;
      const key = x ? `${card.uid}|${card.name}|${card.value}|${x.state}` : 'vide';
      if (key !== it.key) {
        it.key = key;
        const uid = x ? String(card.uid) : '';
        if (uid !== it.uid) it.land = !uid ? '' : i > 0 && before[i - 1] === uid ? motion.shift(it.card) : motion.land(it.card, x.foe); // elle arrive : de ta main, de son côté, ou de l'encoche voisine
        it.uid = uid;
        fill(it.card, card, ` card-played${x?.foe ? ' card-foe' : ''}${x?.state === 'striking' ? ' striking' : x?.state === 'next' ? ' next' : x?.state === 'aim' ? ' aim' : ''}${it.land}`);
      }
      it.guard.hidden = !x?.guard;
      if (x?.guard && it.gkey !== x.guard.uid) {
        it.gkey = x.guard.uid;
        fill(it.guard, x.guard, ` card-played card-guard${motion.land(it.guard)}`);
      }
      if (!x?.guard) it.gkey = '';
    });
  }

  // Ce que montre le centre, d'après les événements déjà montrés (core/combat.js).
  let mode = 'hero'; // 'hero' : ton combo ; 'enemy' : son attaque et tes parades
  let combo = []; // cartes de ton combo déjà montrées
  let open = false; // le combo montré est celui en cours (sinon la prochaine carte en commence un autre)
  let sort = 'attaque';
  let strike = -1; // carte du combo en train d'agir (soulevée), -1 : aucune
  const foe = { move: '', hit: 0, of: 0 }; // son attaque : nom, dernier coup montré, nombre de coups
  let blows = []; // ses coups déjà montrés : { strength, parried, amount, card }
  let foeText = '';
  let shownBilan = null;

  function event(e) {
    strike = -1;
    shownBilan = null;
    if (e.type === 'joue') {
      if (!open) {
        combo = [];
        open = true;
        sort = e.mode;
      }
      mode = 'hero';
      combo.push(e.card);
      strike = combo.length - 1;
    } else if (e.type === 'degats' || e.type === 'soin' || e.type === 'rate') strike = combo.indexOf(e.card);
    else if (e.type === 'bilan') {
      if (e.side === 'hero') open = false;
      shownBilan = e;
    } else if (e.type === 'attaque') {
      mode = 'enemy';
      blows = [];
      Object.assign(foe, { move: e.name, hit: 0, of: e.hits });
    } else if (e.type === 'coup') {
      blows[e.index] = { strength: e.strength, parried: e.parried, amount: e.amount, card: e.card };
      foe.hit = e.index;
    }
  }

  // b : des événements défilent encore ; queue : ceux pas encore montrés (les cartes déjà choisies : « Suivante »).
  function render(c, b, queue) {
    showBilan(shownBilan);
    if (mode === 'enemy') return showEnemy(c, b);
    foeText = '';
    if (!open && c.mode) sort = c.mode; // sorte choisie, aucune carte encore jouée : « Soins 0/3 »
    const word = sort === 'soin' ? 'Soin' : 'Coup';
    const list = combo.map((card, i) => ({ card, label: `${word} ${i + 1}`, state: i === strike && b ? 'striking' : 'done' }));
    for (const e of queue) if (e.type === 'joue' && list.length < c.perTurn) list.push({ card: e.card, label: 'Suivante', state: 'next' });
    list.reverse(); // la dernière carte jouée à gauche, les précédentes poussées à droite (comme dans Baten Kaitos, suite 14)
    const now = strike >= 0 && b ? combo[strike] : null;
    rail.classList.remove('foe-turn');
    setText(count, `${sort === 'soin' ? 'Soins' : 'Combo'} ${combo.length}/${c.perTurn}`); // le ruban « COMBO 0/3 » (plan validé, étape 4)
    setText(name, now ? now.name : '');
    name.hidden = !now;
    const at = String(Math.max(0, list.findIndex((x) => x.state === 'striking')));
    if (rail.style.getPropertyValue('--s') !== at) rail.style.setProperty('--s', at); // son nom doré au-dessus d'elle
    showSlots(c.perTurn, list);
  }

  // Son attaque : une carte par coup (force cachée jusqu'au coup), ta parade posée dessus, ce que tu perds dessous.
  function showEnemy(c, b) {
    const waiting = c.phase === 'defend' && !b; // le coup suivant attend ta parade
    const cur = waiting ? c.hit : foe.hit;
    const list = [];
    for (let i = 0; i < foe.of; i++) {
      // Ses cartes arrivent une par une, comme dans Baten Kaitos (choix 2A de l'auteur, suite 16) : la suivante se
      // pose quand la précédente est parée ; d'ici là, son encoche reste vide (le nombre de coups se lit au compteur).
      if (i > cur) {
        list.push(null);
        continue;
      }
      const x = blows[i];
      const card = { uid: `foe${i}`, name: foe.move, kind: 'ennemi', value: x ? String(x.strength) : '?', stage: 'outil', product: null };
      const label = x ? (x.amount ? `−${x.amount} PV` : 'Paré !') : i === cur && waiting ? 'À parer' : `Coup ${i + 1}`;
      list.push({ card, label, foe: true, guard: x?.card ?? null, state: x && i === foe.hit && b ? 'striking' : !x && i === cur && waiting ? 'aim' : 'done' });
    }
    rail.classList.add('foe-turn');
    setText(count, `Parades ${blows.filter((x) => x?.card).length}/${foe.of}`);
    setText(name, foe.move);
    name.hidden = !foe.move;
    if (rail.style.getPropertyValue('--s') !== '0') rail.style.setProperty('--s', '0');
    showSlots(Math.max(c.perTurn, foe.of), list, foe.of);
    const x = blows[cur];
    foeText = `${foe.move} | Coup ${cur + 1} sur ${foe.of} | ${waiting || !x ? '?' : x.strength} | ${waiting || !x ? 'Force cachée jusqu’au coup.' : `${x.strength} − ${x.parried} = ${x.amount} PV perdus`}`;
  }

  let lastBilan = null;
  // Bilan de fin de tour (événement 'bilan' de core/combat.js) ; null : le cacher.
  function showBilan(e) {
    bilan.hidden = !e;
    if (!e || e === lastBilan) return;
    lastBilan = e;
    const hero = e.side === 'hero';
    bilan.className = `combat-bilan ${hero ? 'side-hero' : 'side-enemy'}`;
    setText(bl.title, hero ? (e.mode === 'soin' ? 'Bilan de tes soins' : 'Bilan de ton combo') : `Bilan : ${e.name}`);
    setText(bl.why, hero ? END[e.reason] : '');
    rows.forEach((row, i) => {
      const p = e.parts[i];
      row.r.hidden = !p;
      if (!p) return;
      if (hero) {
        setText(row.what, p.card.name);
        setText(row.n, e.mode === 'soin' ? `+${p.amount}` : p.missed ? 'raté' : String(p.amount));
      } else {
        setText(row.what, `Coup ${i + 1} : ${p.strength} − ${p.parried}${p.card ? ` (${p.card.name})` : ' (sans défense)'}`);
        setText(row.n, p.amount ? `−${p.amount}` : '0');
      }
    });
    setText(bl.total, hero ? (e.mode === 'soin' ? `Total : +${e.total} PV` : `Total : ${e.total} dégâts`) : `Tu perds ${e.total} PV`);
  }

  return {
    event,
    render,
    // Tout est montré : le bilan s'efface ; au début de ton tour, le centre attend ta 1re carte.
    drained(c) {
      shownBilan = null;
      if (c.phase === 'hero' && !c.played.length) {
        mode = 'hero';
        combo = [];
        open = false;
      }
    },
    reset() {
      mode = 'hero';
      combo = [];
      open = false;
      blows = [];
      strike = -1;
      shownBilan = null;
    },
    get bilanText() {
      if (bilan.hidden) return '';
      const shown = rows.filter((row) => !row.r.hidden).map((row) => `${row.what.textContent} ${row.n.textContent}`);
      return [bl.title.textContent, bl.why.textContent, ...shown, bl.total.textContent].filter(Boolean).join(' | ');
    },
    pile(n) {
      setText(pileN, String(n));
      pile.setAttribute('aria-label', `Panier : ${plural(n, 'carte')}`);
    },
    // Sa carte d'attaque en cours : « nom | Coup 1 sur 2 | force | calcul » (vide à ton tour).
    get foeText() {
      return foeText;
    },
    get railText() {
      const shown = items.filter((it) => !it.wrap.hidden && !it.wrap.classList.contains('empty'));
      const guard = (it) => (it.guard.hidden ? '' : ` + ${it.guard.querySelector('.card-name').textContent}`);
      return `${count.textContent} | ${name.textContent} | ${shown.map((it) => `${it.label.textContent}: ${it.card.querySelector('.card-name').textContent}${guard(it)}`).join(', ')}`;
    },
    // L'encoche i (pour y faire glisser la carte jouée).
    slotEl: (i) => items[i]?.card,
    bilanEl: bilan,
    get slots() {
      return items.filter((it) => !it.wrap.hidden).length;
    },
  };
}
