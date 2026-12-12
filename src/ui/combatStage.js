// Le centre de l'écran de combat, comme dans Baten Kaitos 1 (choix 3ABCD, 4A et 5A de l'auteur, séance 120) :
// - en haut à gauche, les cartes du combo en cours (celle qui agit soulevée, son nom dans un bandeau, celle déjà
//   choisie pour la suite marquée « Suivante ») et le compteur « 2 coups · limite 3 » ;
// - au tour de l'adversaire, à cette place : sa carte d'attaque (coup en cours, force) et tes Armures posées à
//   côté (« Paré 1 », « Paré 2 ») ;
// - le bilan de fin de tour, des deux côtés ; la pile du panier avec son nombre de cartes (en bas à droite).
// Préparé une fois au chargement, rempli ensuite (rien n'est créé en jeu, un contenu inchangé n'est pas réécrit).

import { cardShell, fillCard } from './cards.js';
import { KIND } from './combatInfo.js';

const MAX_RAIL = 5; // cartes en haut à gauche au plus (combo de 4 cartes, ou 5 coups parés)
const MAX_ROWS = 5; // lignes du bilan au plus
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const END = { limite: 'Limite atteinte', bloque: 'Plus de carte qui puisse suivre', fin: 'Tu arrêtes le combo', ko: 'Elle est K.O. !' };

// Remplit une carte du combat (main, combo, parade).
// guard(card) : ce qu'elle pare au tour de l'adversaire (une Arme : sa parade d'urgence, « Pare 10 »).
export function makeFill(imageUrl, guard) {
  return (el, card, extra = '') => {
    const props = [KIND[card.kind]];
    // Le 2e usage d'une carte double vient juste après sa sorte (il clignote quand c'est lui qui sert) :
    if (card.kind === 'arme' && guard(card) > 0) props.push(`Pare ${guard(card)}`);
    if (card.heal) props.push(`Soin ${card.heal}`);
    if (card.poison) props.push(`Poison ${card.poison}`);
    if (card.sick) props.push('Mal au ventre');
    fillCard(el, { name: card.name, power: card.value, stage: card.stage, properties: props }, card.product ? imageUrl(card.product) : '', ` card-combat kind-${card.kind}${extra}`);
    el.querySelector('.card-img').style.visibility = card.product ? '' : 'hidden'; // même hauteur sans image
  };
}

// Carte à deux usages (une Arme qui pare, la Bière qui se boit) : l'usage possible maintenant clignote doucement
// (choix de l'auteur, séance 120, suite 10). guard : ce qu'elle pare.
export function faceOf(c, k, guard) {
  if (!((k.kind === 'arme' && guard > 0) || k.heal > 0)) return '';
  return c.phase === 'defend' || (c.mode === 'soin' && k.kind !== 'soin') ? ' glow-alt' : ' glow-main';
}

const setText = (el, v) => {
  if (el.textContent !== v) el.textContent = v;
};

// mid : le centre de l'écran ; side : la colonne des boutons (la pile s'y pose, en bas à droite).
export function createCombatStage(mid, side, fill) {
  const rail = document.createElement('div');
  rail.className = 'combat-rail';
  rail.innerHTML = `
    <div class="combat-rail-head"><div class="combat-count"></div><div class="combat-cardname"></div></div>
    <div class="combat-rail-cards">
      <div class="combat-foecard"><span class="combat-foecard-hit"></span><b class="combat-foecard-power"></b><span class="combat-foecard-sum"></span></div>
    </div>`;
  const cardsEl = rail.querySelector('.combat-rail-cards');
  const items = [];
  for (let i = 0; i < MAX_RAIL; i++) {
    const wrap = document.createElement('div');
    wrap.className = 'combat-rail-item';
    const label = document.createElement('span');
    label.className = 'combat-rail-label';
    const card = cardShell();
    wrap.append(label, card);
    cardsEl.appendChild(wrap);
    items.push({ wrap, label, card, key: '' });
  }
  const foeEl = { el: rail.querySelector('.combat-foecard'), hit: rail.querySelector('.combat-foecard-hit'), power: rail.querySelector('.combat-foecard-power'), sum: rail.querySelector('.combat-foecard-sum') };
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

  // list : [{ card, label, state : 'done' | 'striking' | 'next' }]
  function showCards(list) {
    items.forEach((it, i) => {
      const x = list[i];
      it.wrap.hidden = !x;
      if (!x) return;
      setText(it.label, x.label);
      const key = `${x.card.uid}|${x.card.name}|${x.state}`;
      if (key === it.key) return;
      it.key = key;
      fill(it.card, x.card, ` card-played${x.state === 'striking' ? ' striking' : x.state === 'next' ? ' next' : ''}`);
    });
  }

  // Ce que montre le centre, d'après les événements déjà montrés (core/combat.js).
  let mode = 'hero'; // 'hero' : ton combo ; 'enemy' : son attaque et tes parades
  let combo = []; // cartes de ton combo déjà montrées
  let open = false; // le combo montré est celui en cours (sinon la prochaine carte en commence un autre)
  let sort = 'attaque';
  let strike = -1; // carte du combo en train d'agir (soulevée), -1 : aucune
  const foe = { move: '', hit: 0, of: 0, power: '?', sum: '' }; // sa carte d'attaque
  let guards = []; // tes Armures posées ce tour : { card, index }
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
    } else if (e.type === 'degats' || e.type === 'soin') strike = combo.indexOf(e.card);
    else if (e.type === 'bilan') {
      if (e.side === 'hero') open = false;
      shownBilan = e;
    } else if (e.type === 'attaque') {
      mode = 'enemy';
      guards = [];
      Object.assign(foe, { move: e.name, hit: 0, of: e.hits, power: '?', sum: '' });
    } else if (e.type === 'coup') {
      if (e.card) guards.push({ card: e.card, index: e.index });
      Object.assign(foe, { hit: e.index, power: String(e.strength), sum: `${e.strength} − ${e.parried} = ${e.amount}\u00a0PV perdus` });
    }
  }

  // b : des événements défilent encore ; queue : ceux pas encore montrés (les cartes déjà choisies : « Suivante »).
  function render(c, b, queue) {
    showBilan(shownBilan);
    if (mode === 'enemy') {
      const waiting = c.phase === 'defend' && !b; // le coup suivant attend ta parade : force cachée
      const last = guards.length - 1;
      return showEnemy({
        move: foe.move,
        hit: (waiting ? c.hit : foe.hit) + 1,
        of: foe.of,
        power: waiting ? '?' : foe.power,
        sum: waiting ? 'Force cachée jusqu’au coup.' : foe.sum,
        list: guards.map((g, i) => ({ card: g.card, label: `Paré ${g.index + 1}`, state: i === last && b && foe.hit === g.index ? 'striking' : 'done' })),
      });
    }
    if (!open && c.mode) sort = c.mode; // sorte choisie, aucune carte encore jouée : « 0 soin · limite 3 »
    const word = sort === 'soin' ? 'Soin' : 'Coup';
    const list = combo.map((card, i) => ({ card, label: `${word} ${i + 1}`, state: i === strike && b ? 'striking' : 'done' }));
    for (const e of queue) if (e.type === 'joue' && list.length < c.perTurn) list.push({ card: e.card, label: 'Suivante', state: 'next' });
    const now = strike >= 0 && b ? combo[strike] : null;
    showHero({ list, n: combo.length, limit: c.perTurn, title: now ? now.name : '' });
  }

  // Ton combo : les cartes, le compteur (« 2 coups · limite 3 ») et le nom de la carte qui agit.
  function showHero({ list, n, limit, title }) {
    rail.classList.remove('foe-turn');
    foeEl.el.hidden = true;
    setText(count, `${plural(n, sort === 'soin' ? 'soin' : 'coup')} · limite ${limit}`);
    setText(name, title);
    name.hidden = !title;
    showCards(list);
  }
  // Son attaque : sa carte (coup en cours, force, calcul) puis tes Armures (« Paré 1 »…).
  function showEnemy({ move, hit, of, power, sum, list }) {
    rail.classList.add('foe-turn');
    foeEl.el.hidden = false;
    setText(count, `${plural(list.length, 'parade')} · ${plural(of, 'coup')}`);
    setText(name, move);
    name.hidden = !move;
    setText(foeEl.hit, `Coup ${hit} sur ${of}`);
    setText(foeEl.power, power);
    setText(foeEl.sum, sum);
    showCards(list);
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
      guards = [];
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
    get foeText() {
      return foeEl.el.hidden ? '' : `${name.textContent} | ${foeEl.hit.textContent} | ${foeEl.power.textContent} | ${foeEl.sum.textContent}`;
    },
    get railText() {
      return `${count.textContent} | ${name.textContent} | ${items.filter((it) => !it.wrap.hidden).map((it) => `${it.label.textContent}: ${it.card.querySelector('.card-name').textContent}`).join(', ')}`;
    },
  };
}
