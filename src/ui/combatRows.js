// Main en lignes (proposition de l'auteur, 16/12/2026 ; choix 1A : la cible choisit la ligne) : le joueur ne doit
// jamais pouvoir se tromper de carte. Devant, à gauche, les cartes de la ligne du moment avec leur nom dessous
// (« Attaque » en rouge, « Soins » en vert, « Défense » en bleu) ; derrière, décalées à droite, plus petites et grisées,
// les autres : on ne peut pas les jouer. Règle : core/combat.js (inRow). Rien n'est créé : classes et attributs.
// Aussi : changer de cible sans bouton, par un double appui sur elle (ou sur toi), Tab ou les gâchettes de la manette.

import { inRow, useless } from '../core/combat.js';

const NAME = { attaque: 'ATQ / DEF', soin: 'Soins', defense: 'Défense', autre: 'Autres' }; // « ATQ / DEF » : ses armes parent aussi (17/12, point 7)
const OTHER = { attaque: 'soin', soin: 'attaque', defense: 'autre' }; // en défense, derrière : attaques et soins mêlés

// La carte k attend-elle derrière (pas jouable) ? on : ton tour ou le sien (pas à la fin du combat).
export const backOf = (c, k, on) => on && c.rows && !!k && !inRow(c, k) && !useless(k);

// handEls : [{ b: emplacement, card }] ; les classes « back » sont déjà posées (backOf) : ici, le nom de chaque ligne.
export function showRows(handEls, c, on) {
  const row = c.phase === 'defend' ? 'defense' : c.mode ?? (c.target === 'hero' ? 'soin' : 'attaque');
  const live = on && c.rows;
  let front = 0;
  let back = 0;
  const firsts = [null, null];
  handEls.forEach(({ b }, i) => {
    const k = c.hand[i];
    const isBack = b.classList.contains('back');
    if (live && k && !b.hidden) {
      if (isBack) back++, (firsts[1] ??= b);
      else front++, (firsts[0] ??= b);
    }
  });
  handEls.forEach(({ b }) => {
    const label = b === firsts[0] ? NAME[row] : b === firsts[1] ? NAME[OTHER[row]] ?? '' : '';
    const kind = b === firsts[0] ? row : b === firsts[1] ? OTHER[row] : '';
    const n = String(b === firsts[0] ? front : back);
    if ((b.dataset.row ?? '') !== label) label ? (b.dataset.row = label) : delete b.dataset.row;
    if ((b.dataset.rowKind ?? '') !== kind) kind ? (b.dataset.rowKind = kind) : delete b.dataset.rowKind;
    if (label && b.style.getPropertyValue('--n') !== n) b.style.setProperty('--n', n);
  });
}

// Double appui (souris ou doigt) sur el : fn() ; deux appuis à moins de 0,4 s.
export function onDouble(el, fn) {
  let last = -1;
  el.addEventListener('click', (e) => {
    if (last >= 0 && e.timeStamp - last < 400) {
      last = -1;
      fn();
    } else last = e.timeStamp;
  });
}

// Au doigt, glisser une carte vers le haut la joue d'un seul geste (17/12 au soir, point 4 de l'auteur) ; le toucher
// simple garde sa description d'abord. fn() : jouer la carte. Le clic qui suit éventuellement le geste est avalé.
const SWIPE = 28; // px CSS vers le haut, plus que de côté
export function onSwipeUp(el, fn) {
  let start = null;
  let eat = false;
  el.addEventListener('pointerdown', (e) => {
    start = e.pointerType === 'touch' || e.pointerType === 'pen' ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
    eat = false;
  });
  el.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const up = start.y - e.clientY;
    if (up < SWIPE || up < Math.abs(e.clientX - start.x)) return;
    start = null;
    eat = true;
    fn();
  });
  el.addEventListener('pointercancel', () => (start = null));
  el.addEventListener('pointerup', () => (start = null));
  el.addEventListener(
    'click',
    (e) => {
      if (!eat) return;
      eat = false;
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    true,
  );
}
