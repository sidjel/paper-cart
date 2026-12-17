// Le centre de l'écran de combat, comme dans Baten Kaitos 1 (choix 3ABCD, 4A et 5A de l'auteur, séance 120) :
// - en haut à gauche, des encoches (une par carte permise dans le combo, demande de l'auteur à la suite 11) où se
//   posent les cartes jouées : à ton tour, tes cartes (celle qui agit soulevée, son nom dans un bandeau, celle déjà
//   choisie pour la suite marquée « Suivante ») ; au tour de l'adversaire, ses cartes d'attaque (une par coup, au
//   même format que les tiennes ; force « ? » jusqu’au coup ; elles arrivent une par une), et ta parade posée dessus ;
// - le bilan de fin de tour, des deux côtés ; la pile du panier avec son nombre de cartes (en bas à droite).
// Préparé une fois au chargement, rempli ensuite (rien n'est créé en jeu, un contenu inchangé n'est pas réécrit).

import { tierOf } from '../core/tier.js';
import { cardShell, fillCard } from './cards.js';
import { ICON, cardStats } from './combatInfo.js';
import { prizeOf } from '../core/prize.js';
import { sortsOf } from '../core/combat.js';

const MAX_RAIL = 4; // encoches au plus (réglage « cartes jouées par tour » : 4 au plus ; ses coups : 3 au plus)
const MAX_ROWS = 5; // lignes du bilan au plus
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const END = { limite: 'Limite atteinte', bloque: 'Plus de carte qui puisse suivre', fin: 'Tu arrêtes le combo', ko: 'Elle est K.O. !', jetee: 'Carte jetée : elle ne sert pas ici, ton tour s’arrête' };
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
// look() : { tiers: { on, silver, gold } } (paliers bronze, argent, or sur le bord : choix 7C et 2A, 16/12).
export function makeFill(imageUrl, guard, look = () => ({})) {
  return (el, card, extra = '') => {
    const t = look().tiers;
    const tier = t?.on ? tierOf(card, t) : null;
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
    fillCard(el, { name: card.name, power: card.value, stage: card.stage, properties: props, num: card.num }, card.product ? imageUrl(card.product) : '', ` card-combat kind-${card.kind} ${card.product ? 'has-img' : 'no-img'}${card.num ? ' has-num' : ''}${tier ? ` tier-${tier}` : ''}${extra}`); // avec image : le nom est dans la bulle (comme Baten Kaitos) ; sans image : le nom à sa place
    el.querySelector('.card-img').style.visibility = card.product ? '' : 'hidden'; // même hauteur sans image
  };
}

// Carte à deux usages (une Arme qui pare, la Bière qui se boit, la Boîte de Céréales qui se mange) : l'usage possible
// maintenant clignote doucement (choix de l'auteur, séance 120, suite 10). guard : ce qu'elle pare.
export function faceOf(c, k, guard) {
  if (!((k.kind === 'arme' && guard > 0) || k.heal > 0)) return '';
  if (c.phase === 'hero' && (c.mode ?? (c.target === 'hero' ? 'soin' : 'attaque')) === 'attaque' && !sortsOf(k).includes('attaque')) return ''; // un soin la soignerait (3C) : pas de lueur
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
  rail.innerHTML = '<div class="combat-rail-head"><div class="combat-count"></div><div class="combat-cardname"></div><div class="combat-prize" hidden></div></div><div class="combat-chrono" title="Temps libre">∞</div><div class="combat-rail-cards"></div>';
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
    items.push({ wrap, label, card, guard, key: '', gkey: '', uid: '', land: '', role: '', area: null });
  }
  const count = rail.querySelector('.combat-count');
  const name = rail.querySelector('.combat-cardname');
  const prizeEl = rail.querySelector('.combat-prize'); // la figure des chiffres en cours (« Suite de 2 +13 % », choix 4A)
  const showPrize = (on, nums, side) => {
    const p = on ? prizeOf(nums, side) : null;
    setText(prizeEl, p ? `${p.name} ${side === 'defense' ? '−' : '+'}${p.pct} %` : '');
    prizeEl.hidden = !p;
    prizeEl.parentElement.classList.toggle('has-prize', !!p); // la figure prend la place du nom (déjà écrit sur la carte)
  };

  const bilan = document.createElement('div');
  bilan.className = 'combat-bilan';
  bilan.hidden = true;
  bilan.innerHTML = `<p class="combat-bilan-title"></p><p class="combat-bilan-why"></p><div class="combat-bilan-rows">${'<div class="combat-bilan-row"><span></span><b></b></div>'.repeat(MAX_ROWS)}</div><p class="combat-bilan-quick" hidden></p><p class="combat-bilan-prize" hidden></p><p class="combat-bilan-total"></p>`;
  const rows = [...bilan.querySelectorAll('.combat-bilan-row')].map((r) => ({ r, what: r.firstChild, n: r.lastChild }));
  const bl = { title: bilan.querySelector('.combat-bilan-title'), why: bilan.querySelector('.combat-bilan-why'), total: bilan.querySelector('.combat-bilan-total'), prize: bilan.querySelector('.combat-bilan-prize'), quick: bilan.querySelector('.combat-bilan-quick') };

  const pile = document.createElement('div');
  pile.className = 'combat-pile';
  pile.innerHTML = '<b class="combat-pile-n"></b><span class="combat-pile-t">Panier</span>';
  const pileN = pile.querySelector('.combat-pile-n');
  // La prochaine carte du panier, en petit à gauche de la pile (17/12, point 10 de l'auteur) ; son chiffre se tire
  // à la pioche (pas encore connu). Préparée ici, remplie quand elle change.
  const nextWrap = document.createElement('div');
  nextWrap.className = 'combat-next';
  nextWrap.hidden = true;
  nextWrap.innerHTML = '<span class="combat-next-label">Ensuite</span>';
  const nextCard = combatShell();
  nextWrap.appendChild(nextCard);
  pile.appendChild(nextWrap);
  let nextUid = '';

  mid.prepend(rail);
  mid.appendChild(bilan);
  side.appendChild(pile);

  // Les encoches, dans l'ordre : la carte active (le moment présent), puis les cartes passées (à sa droite, la plus récente
  // d'abord), puis les cartes à venir (dessous) — demande de l'auteur, séance 122, comme Baten Kaitos.
  // slots : [{ role : 'now' | 'past' | 'future', x : { card, label, state : 'done' | 'striking' | 'next' | 'aim', guard, foe } | null }]
  // (x null : encoche vide) ; used : encoches utiles (au-delà, la place reste gardée mais vide).
  function showSlots(slots, used = slots.length) {
    // Place de chaque encoche dans la grille [ligne, colonne] : l'active (1, 1), les passées (1, 2…), à venir (2, 1…).
    let past = 0;
    let future = 0;
    const areas = slots.map((e) => (e.role === 'now' ? [1, 1] : e.role === 'past' ? [1, 2 + past++] : [2, 1 + future++]));
    const where = new Map(); // carte (ou parade) → sa place avant ce rendu
    items.forEach((it) => {
      if (it.uid) where.set(it.uid, it.area);
      if (it.gkey) where.set(`g${it.gkey}`, it.area);
    });
    const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
    const moves = slots.some((e, i) => {
      const a = e.x ? where.get(String(e.x.card.uid)) : null;
      const g = e.x?.guard ? where.get(`g${e.x.guard.uid}`) : null;
      return (a && !same(a, areas[i])) || (g && !same(g, areas[i]));
    });
    if (moves) motion.snap(cardsEl); // lu avant toute écriture
    items.forEach((it, i) => {
      const e = slots[i];
      it.wrap.hidden = !e;
      if (!e) return;
      it.wrap.classList.toggle('unused', i >= used);
      if (it.role !== e.role) {
        if (it.role) it.wrap.classList.remove(`r-${it.role}`);
        it.wrap.classList.add(`r-${e.role}`);
        it.role = e.role;
      }
      if (!same(it.area, areas[i])) {
        it.area = areas[i];
        it.wrap.style.gridArea = `${areas[i][0]} / ${areas[i][1]}`;
      }
      const x = e.x;
      it.wrap.classList.toggle('empty', !x);
      setText(it.label, x ? x.label : '');
      const card = x ? x.card : BLANK;
      const key = x ? `${card.uid}|${card.name}|${card.value}|${x.state}` : 'vide';
      if (key !== it.key) {
        it.key = key;
        const uid = x ? String(card.uid) : '';
        if (uid !== it.uid) {
          const from = where.get(uid);
          it.land = !uid ? '' : from ? motion.move(it.card, from, areas[i]) : motion.land(it.card, x.foe); // elle arrive : de ta main, de son côté, ou d'une autre place
        }
        it.uid = uid;
        fill(it.card, card, ` card-played${x?.foe ? ' card-foe' : ''}${x?.state === 'striking' ? ' striking' : x?.state === 'next' ? ' next' : x?.state === 'aim' ? ' aim' : ''}${it.land}`);
      }
      it.guard.hidden = !x?.guard;
      if (x?.guard && it.gkey !== String(x.guard.uid)) {
        const from = where.get(`g${x.guard.uid}`);
        it.gkey = String(x.guard.uid);
        fill(it.guard, x.guard, ` card-played card-guard${from ? motion.move(it.guard, from, areas[i]) : motion.land(it.guard)}`);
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
    } else if (e.type === 'degats' || e.type === 'soin' || e.type === 'rate' || e.type === 'soinElle') strike = combo.indexOf(e.card);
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
    const played = combo.map((card, i) => ({ card, label: `${word} ${i + 1}`, state: i === strike && b ? 'striking' : 'done' }));
    const next = [];
    for (const e of queue) if (e.type === 'joue' && played.length + next.length < c.perTurn) next.push({ card: e.card, label: 'Suivante', state: 'next' });
    const active = strike >= 0 ? strike : played.length - 1; // la carte qui agit, sinon la dernière jouée
    const past = played.filter((_, i) => i !== active).reverse(); // à droite de l'active, la plus récente d'abord
    const future = Array.from({ length: Math.max(0, c.perTurn - 1 - past.length) }, (_, i) => next[i] ?? null); // dessous
    const cur = active >= 0 ? played[active] : null;
    // Sous la carte du moment présent, ce qu'elle fait (choix 5a de l'auteur, comme le « Attack » de Baten Kaitos).
    const does = cur && (sort === 'soin' ? 'Soin' : sortsOf(cur.card).includes('attaque') ? 'Attaque' : 'Soin pour elle');
    const now = cur && { ...cur, label: does };
    rail.classList.remove('foe-turn');
    setText(count, `${sort === 'soin' ? 'Soins' : 'Combo'} ${combo.length}/${c.perTurn}`); // le ruban « COMBO 0/3 » (plan validé, étape 4)
    setText(name, now && b ? now.card.name : '');
    name.hidden = !(now && b);
    showPrize(c.prizes && sort === 'attaque', combo.filter((k) => sortsOf(k).length).map((k) => k.num), 'attaque');
    showSlots([{ role: 'now', x: now }, ...past.map((x) => ({ role: 'past', x })), ...future.map((x) => ({ role: 'future', x }))]);
  }

  // Son attaque : une carte par coup (force cachée jusqu'au coup), ta parade posée dessus, ce que tu perds dessous.
  function showEnemy(c, b) {
    const waiting = c.phase === 'defend' && !b; // le coup suivant attend ta parade
    const cur = waiting ? c.hit : foe.hit;
    const list = [];
    for (let i = 0; i <= Math.min(cur, foe.of - 1); i++) {
      // Ses cartes arrivent une par une, comme dans Baten Kaitos (choix 2A de l'auteur, suite 16) : la suivante se
      // pose quand la précédente est parée ; d'ici là, sa place reste vide, dessous (le nombre de coups se lit au compteur).
      const x = blows[i];
      const card = { uid: `foe${i}`, name: foe.move, kind: 'ennemi', value: x ? String(x.strength) : '?', stage: 'outil', product: null };
      const label = x ? (x.amount ? `−${x.amount} PV` : 'Paré !') : i === cur && waiting ? 'Défense' : `Coup ${i + 1}`; // 5a : « Défense » (choix de l'auteur, 15/12)
      list.push({ card, label, foe: true, guard: x?.card ?? null, state: x && i === foe.hit && b ? 'striking' : !x && i === cur && waiting ? 'aim' : 'done' });
    }
    const now = list[list.length - 1] ?? null; // le coup du moment présent
    const past = list.slice(0, -1).reverse(); // les coups déjà parés, à sa droite
    const future = Array.from({ length: Math.max(0, foe.of - list.length) }, () => ({ role: 'future', x: null })); // ceux à venir, dessous
    const n = Math.max(c.perTurn, foe.of);
    const slots = [{ role: 'now', x: now }, ...past.map((x) => ({ role: 'past', x })), ...future];
    while (slots.length < n) slots.push({ role: 'past', x: null }); // places gardées, vides et cachées
    rail.classList.add('foe-turn');
    setText(count, `Défense ${blows.filter((x) => x?.card).length}/${foe.of}`); // « Défense » plutôt que « Parades » (choix de l'auteur, 15/12)
    setText(name, foe.move);
    name.hidden = !foe.move;
    showPrize(c.prizes, blows.filter((x) => x?.card).map((x) => x.card.num), 'defense');
    showSlots(slots, foe.of);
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
    setText(bl.title, hero ? (e.mode === 'soin' ? 'Bilan de tes soins' : e.mode ? 'Bilan de ton combo' : 'Ton tour') : `Bilan : ${e.name}`);
    setText(bl.why, hero ? END[e.reason] : '');
    rows.forEach((row, i) => {
      const p = e.parts[i];
      row.r.hidden = !p;
      if (!p) return;
      if (hero) {
        setText(row.what, p.card.name);
        setText(row.n, p.dead ? 'jetée' : p.healFoe ? `+${-p.amount} pour elle` : e.mode === 'soin' ? `+${p.amount}` : p.missed ? 'raté' : String(p.amount - (p.quick ?? 0))); // sans la vitesse, sur sa ligne : le compte tombe juste
      } else {
        setText(row.what, `Coup ${i + 1} : ${p.strength} − ${p.parried}${p.card ? ` (${p.card.name})` : ' (sans défense)'}`);
        setText(row.n, p.amount ? `−${p.amount}` : '0');
      }
    });
    // Bonus de vitesse (17/12), déjà dans les dégâts des cartes : « Vitesse (1 carte) : +5 % (+2) ».
    bl.quick.hidden = !e.quick;
    if (e.quick) setText(bl.quick, `Vitesse (${plural(e.quick.cards, 'carte')}) : +${e.quick.pct} % (+${e.quick.amount})`);
    // Bonus des chiffres (choix 4A, comme la ligne « Prize » de Baten Kaitos) : « Suite de 2 : +13 % (+5) ».
    bl.prize.hidden = !e.prize;
    if (e.prize) setText(bl.prize, `${e.prize.name} : ${hero ? '+' : '−'}${e.prize.pct} % (${hero ? '+' : '−'}${e.prize.amount}${hero ? '' : ' PV'})`);
    setText(bl.total, hero ? (e.mode === 'soin' ? `Total : +${e.total} PV` : e.mode ? (e.total < 0 ? `Elle reprend ${-e.total} PV` : `Total : ${e.total} dégâts`) : 'Aucun effet') : `Tu perds ${e.total} PV`);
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
      return [bl.title.textContent, bl.why.textContent, ...shown, bl.quick.hidden ? '' : bl.quick.textContent, bl.prize.hidden ? '' : bl.prize.textContent, bl.total.textContent].filter(Boolean).join(' | ');
    },
    pile(n, next = null) {
      setText(pileN, String(n));
      pile.setAttribute('aria-label', `Panier : ${plural(n, 'carte')}${next ? `, ensuite ${next.name}` : ''}`);
      nextWrap.hidden = !next;
      if (next && next.uid !== nextUid) fill(nextCard, next);
      nextUid = next?.uid ?? '';
    },
    get next() {
      return nextWrap.hidden ? '' : nextCard.querySelector('.card-name').textContent; // pour les tests
    },
    // Sa carte d'attaque en cours : « nom | Coup 1 sur 2 | force | calcul » (vide à ton tour).
    get foeText() {
      return foeText;
    },
    get railText() {
      const shown = items.filter((it) => !it.wrap.hidden && !it.wrap.classList.contains('empty'));
      const guard = (it) => (it.guard.hidden ? '' : ` + ${it.guard.querySelector('.card-name').textContent}`);
      return `${count.textContent}${prizeEl.hidden ? '' : ` (${prizeEl.textContent})`} | ${name.textContent} | ${shown.map((it) => `${it.label.textContent}: ${it.card.querySelector('.card-name').textContent}${guard(it)}`).join(', ')}`;
    },
    // L'encoche où va se poser la carte que tu joues : la carte active si rien n'agit, sinon la 1re place à venir.
    nextEl() {
      if (mode === 'enemy' || strike < 0) return items[0].card;
      return items.find((it) => it.role === 'future' && it.wrap.classList.contains('empty'))?.card ?? items[0].card;
    },
    bilanEl: bilan,
    get slots() {
      return items.filter((it) => !it.wrap.hidden).length;
    },
  };
}
