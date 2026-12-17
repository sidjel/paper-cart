// Bulle au-dessus de la carte décrite (comme dans Baten Kaitos, demande de l'auteur, suite 15) : le nom de la carte,
// ses effets en plus (poison, ivre, mal au ventre), son stade, et pourquoi elle est grisée. Ses valeurs (attaque,
// défense, soin) : dans la bulle (réglage « dans la bulle », choix de l'auteur du 15/12) ou sur la carte (A, C).
// Construite une fois (ui/combatInfo.js) : on ne fait que changer ses textes.

import { tierOf } from '../core/tier.js';
import { cardStats, natureLabel, sortLabel, STAGE_LABEL, TIER_LABEL } from './combatInfo.js';

const KEYS = ['atk', 'def', 'soin', 'poison'];
const MAIN_VAL = { armure: 'def', soin: 'soin' }; // sinon l'attaque (comme sur la carte : combatStage.js)
const VALS = new Set(['atk', 'def', 'soin']); // seulement quand les valeurs ne sont pas sur la carte

// inBubble() : les valeurs vont dans la bulle (réglage du combat, lu au début de chaque combat).
// look() : les paliers (look().tiers : { on, silver, gold }) ; la bulle dit aussi le palier, la sorte et l'élément (17/12).
export function createBubble(el, inBubble = () => false, look = () => ({})) {
  const chips = KEYS.map((key) => {
    const chip = el.querySelector(`.stat-${key}`);
    return { key, chip, val: chip.querySelector('i') };
  });
  const note = el.querySelector('.combat-info-note');
  const name = el.querySelector('.combat-info-name');
  const why = el.querySelector('.combat-info-why');
  const stage = el.querySelector('.combat-info-stage');
  const tierEl = el.querySelector('.combat-info-tier');
  const sortEl = el.querySelector('.combat-info-sort');
  const natEl = el.querySelector('.combat-info-nat');
  const set = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  let summary = '';
  return {
    // k : la carte (null : aucune) ; guard : ce qu'elle pare ; at : sa place dans la main ; on : bulle visible ;
    // hint : la ligne du bas (pourquoi elle est grisée, ou « touche encore ») ; no : c'est un refus.
    // face : l'usage possible maintenant d'une carte double (' glow-main', ' glow-alt') : sa valeur clignote (suite 10).
    render({ k, guard, at, on, hint, no, face = '' }) {
      el.classList.toggle('on', on);
      if (!k) {
        summary = '';
        return;
      }
      if (el.style.getPropertyValue('--i') !== String(at)) el.style.setProperty('--i', String(at));
      const s = cardStats(k, guard);
      if (!inBubble()) for (const key of VALS) s[key] = 0;
      const main = MAIN_VAL[k.kind] ?? 'atk';
      const lit = face.includes('glow-main') ? main : face.includes('glow-alt') ? [...VALS].find((v) => v !== main && s[v]) : '';
      for (const { key, chip, val } of chips) {
        chip.hidden = !s[key];
        chip.classList.toggle('glow', key === lit);
        if (s[key]) set(val, String(s[key]));
      }
      set(note, s.note);
      note.hidden = !s.note;
      const age = STAGE_LABEL[k.stage] ?? '';
      set(stage, age);
      stage.hidden = !age;
      set(name, k.name);
      const t = look().tiers;
      const tier = t?.on ? tierOf(k, t) : null;
      const tl = TIER_LABEL[tier] ?? '';
      set(tierEl, tl);
      tierEl.hidden = !tl;
      if (tierEl.dataset.tier !== (tier ?? '')) tierEl.dataset.tier = tier ?? '';
      const sort = sortLabel(k, guard);
      set(sortEl, sort);
      const nat = natureLabel(k);
      set(natEl, nat);
      natEl.hidden = !nat;
      set(why, hint);
      why.hidden = !hint;
      why.classList.toggle('no', no);
      summary = [k.name, tl, sort, nat, ...chips.filter(({ key }) => s[key]).map(({ key }) => `${key.toUpperCase()} ${s[key]}`), s.note, age, hint].filter(Boolean).join(' | ');
    },
    text: () => summary, // pour les tests : « Pizza Tiède | Frais | … »
  };
}
