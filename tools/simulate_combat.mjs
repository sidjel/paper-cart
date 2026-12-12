// Simulation de combats (prototype B) : rejoue des centaines de duels avec un joueur automatique simple,
// pour régler les chiffres [TEMP] (PV, force des cartes, coups de l'ennemi) avant les essais de l'auteur.
// Usage : npm run simulate:combat -- … ou node tools/simulate_combat.mjs [nombre=1000] [PV héros=150] [PV ennemi=données] [force des coups ×1]
// Le joueur automatique n'est pas un expert : il donne un ordre de grandeur, pas la vérité.

import { readFileSync } from 'node:fs';
import { buildDeck, createCombat, canPlay, play, endTurn, pass, defend, takeEvents, guardOf, chooseMode, canChoose, powerOf } from '../src/core/combat.js';

const data = JSON.parse(readFileSync(new URL('../src/data/combat.json', import.meta.url), 'utf8'));
const [n = 1000, heroHp = 150, enemyHp, hitScale = 1] = process.argv.slice(2).map(Number);
for (const m of data.enemies.cliente.moves) m.hits = m.hits.map((h) => Math.round(h * hitScale));

const slotsOf = (c, test) => c.hand.map((k, i) => (k && test(k) ? i : -1)).filter((i) => i >= 0);
const best = (c, slots, sort = 'attaque') => slots.sort((a, b) => powerOf(c.hand[b], sort) - powerOf(c.hand[a], sort))[0];

// Tour du héros (comme l'écran : la sorte d'abord) : soin si blessé (moins de la moitié) et possible ; sinon
// la plus forte attaque possible.
function heroPlays(c) {
  const hurt = c.hero.hp < c.hero.max * 0.5;
  const heals = canChoose(c, 'soin');
  const attacks = canChoose(c, 'attaque');
  if (!heals && !attacks) {
    // Que des armures : on jette la plus faible.
    pass(c, [slotsOf(c, () => true).sort((a, b) => c.hand[a].value - c.hand[b].value)[0]]);
    return;
  }
  const sort = hurt && heals ? 'soin' : attacks ? 'attaque' : 'soin';
  chooseMode(c, sort);
  while (c.phase === 'hero') {
    const s = slotsOf(c, () => true).filter((i) => canPlay(c, i));
    if (!s.length) {
      endTurn(c);
      break;
    }
    play(c, best(c, s, sort));
  }
}

// Défense : la plus petite armure qui pare tout le coup, sinon la plus forte ; sans armure, contre un gros coup
// (30 ou plus), la plus faible arme pare en urgence (choix 5A de l'auteur) ; sinon on encaisse.
function heroDefends(c) {
  const strength = c.intent.hits[c.hit];
  const armors = slotsOf(c, (k) => k.kind === 'armure');
  if (!armors.length) {
    const weapons = slotsOf(c, (k) => k.kind === 'arme' && guardOf(c, k) > 0).sort((x, y) => c.hand[x].value - c.hand[y].value);
    return defend(c, strength >= 30 && weapons.length ? weapons[0] : null);
  }
  const enough = armors.filter((i) => c.hand[i].value >= strength).sort((a, b) => c.hand[a].value - c.hand[b].value);
  defend(c, enough[0] ?? best(c, armors));
}

const stats = { won: 0, rounds: [], hpLeft: [], lostTurns: 0, passes: 0, dealt: [], taken: [], missed: 0 };
for (let seed = 1; seed <= n; seed++) {
  const c = createCombat({ cards: buildDeck(data, 'panier-b1'), enemy: data.enemies.cliente, heroHp, enemyHp, seed, askMode: true });
  let guard = 0;
  while (c.phase !== 'won' && c.phase !== 'lost' && guard++ < 500) {
    if (c.phase === 'hero') heroPlays(c);
    else heroDefends(c);
    for (const e of takeEvents(c)) {
      if (e.type === 'melange') stats.lostTurns++;
      if (e.type === 'passe') stats.passes++;
      if (e.type === 'degats') stats.dealt.push(e.amount);
      if (e.type === 'rate') stats.missed++;
      if (e.type === 'coup') stats.taken.push(e.amount);
    }
  }
  if (c.phase === 'won') {
    stats.won++;
    stats.hpLeft.push(c.hero.hp);
  }
  stats.rounds.push(c.round);
}

const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const pct = (v) => `${Math.round((v / n) * 100)} %`;
console.log(`${n} combats, héros ${heroHp} PV, ennemi ${enemyHp || data.enemies.cliente.hp} PV`);
console.log(`victoires : ${pct(stats.won)}`);
console.log(`tours par combat : ${mean(stats.rounds).toFixed(1)} en moyenne`);
console.log(`PV restants du héros (victoires) : ${mean(stats.hpLeft).toFixed(0)} en moyenne`);
console.log(`dégâts par attaque : ${mean(stats.dealt).toFixed(0)} ; dégâts reçus par coup : ${mean(stats.taken).toFixed(1)}`);
console.log(`attaques ratées (ivre) : ${(stats.missed / n).toFixed(2)} par combat`);
console.log(`tours perdus à remélanger : ${(stats.lostTurns / n).toFixed(2)} par combat ; Passes : ${(stats.passes / n).toFixed(2)} par combat`);
