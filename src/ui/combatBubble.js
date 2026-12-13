// Bulle au-dessus de la carte décrite (comme dans Baten Kaitos, demande de l'auteur, suite 15) : une petite icône et
// sa valeur (ATK, DEF, SOIN, POISON), un effet en plus, le nom de la carte en petit, et pourquoi elle est grisée.
// Construite une fois (ui/combatInfo.js) : on ne fait que changer ses textes.

import { cardStats } from './combatInfo.js';

const KEYS = ['atk', 'def', 'soin', 'poison'];

export function createBubble(el) {
  const chips = KEYS.map((key) => {
    const chip = el.querySelector(`.stat-${key}`);
    return { key, chip, val: chip.querySelector('i') };
  });
  const note = el.querySelector('.combat-info-note');
  const name = el.querySelector('.combat-info-name');
  const why = el.querySelector('.combat-info-why');
  const set = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  let summary = '';
  return {
    // k : la carte (null : aucune) ; guard : ce qu'elle pare ; at : sa place dans la main ; on : bulle visible ;
    // hint : la ligne du bas (pourquoi elle est grisée, ou « touche encore ») ; no : c'est un refus.
    render({ k, guard, at, on, hint, no }) {
      el.classList.toggle('on', on);
      if (!k) {
        summary = '';
        return;
      }
      if (el.style.getPropertyValue('--i') !== String(at)) el.style.setProperty('--i', String(at));
      const s = cardStats(k, guard);
      for (const { key, chip, val } of chips) {
        chip.hidden = !s[key];
        if (s[key]) set(val, String(s[key]));
      }
      set(note, s.note);
      note.hidden = !s.note;
      set(name, k.name);
      set(why, hint);
      why.hidden = !hint;
      why.classList.toggle('no', no);
      summary = `${k.name} | ${chips.filter(({ key }) => s[key]).map(({ key }) => `${key.toUpperCase()} ${s[key]}`).join(' ')}${s.note ? ` | ${s.note}` : ''}${hint ? ` | ${hint}` : ''}`;
    },
    text: () => summary, // pour les tests : « Balai | ATK 25 DEF 8 | … »
  };
}
