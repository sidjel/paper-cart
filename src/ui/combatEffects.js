// Combat : ce qui se voit sur les combattants (séance 121 : sorti de combat.js, qui dépassait 600 lignes).
// Barres de vie, chiffres qui sautent et secousse, « −10 poison », élan de la Cliente. Seulement des classes et des
// textes sur des éléments déjà là (animations CSS de style.css, relancées en alternant deux noms) : rien n'est créé.

export function createCombatEffects(foeEl, poisonPop) {
  let pop = 0;
  let poisonRun = 0;
  let lungeRun = 0;
  return {
    bar(el, hp, max) {
      el.querySelector('.combat-fill').style.transform = `scaleX(${Math.max(0, hp / max)})`;
      el.querySelector('.combat-hp').textContent = `${hp} / ${max} PV`;
    },
    // Un chiffre qui saute au-dessus de el (kind : 'hurt', 'heal', 'miss') ; un coup le fait trembler.
    pop(el, text, kind) {
      const p = el.querySelector('.combat-pop');
      p.textContent = text;
      pop = 1 - pop;
      p.className = `combat-pop ${kind} run-${pop}`;
      el.classList.toggle('shake-0', kind === 'hurt' && pop === 0);
      el.classList.toggle('shake-1', kind === 'hurt' && pop === 1);
    },
    // Dégât du poison (choix 1A de l'auteur, séance 120) : « −10 poison » en vert, qui grossit puis reste ~2,5 s.
    poison(amount) {
      poisonPop.textContent = `−${amount} poison`;
      poisonRun = 1 - poisonRun;
      poisonPop.className = `combat-poisonpop run-${poisonRun}`;
    },
    // La Cliente se jette en avant (chaque coup) : on voit qu'elle attaque.
    lunge() {
      lungeRun = 1 - lungeRun;
      for (const r of [0, 1]) foeEl.classList.toggle(`lunge-${r}`, lungeRun === r);
    },
  };
}
