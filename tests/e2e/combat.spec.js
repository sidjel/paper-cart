import { test, expect } from '@playwright/test';
import { watchConsole } from './helpers.js';

// Combat de cartes, prototype B, étape B1 (docs/COMBAT_PROPOSITION.md v4) : le duel contre la Cliente
// pressée, au clavier, au doigt et à la manette. Le deck est mélangé au hasard : les tests ne supposent
// aucune carte précise, ils jouent ce qui est jouable.

const errors = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  watchConsole(page, errors);
  // Répliques du début coupées (elles retardent chaque combat de 7 s), sauf lien « &talk » (test des répliques).
  // Bulle et bouton « Cible », en pause depuis le 16/12, remis pour les tests qui les vérifient, et fourchette cachée
  // coupée (les tests des réglages par défaut les remettent avec settings()).
  await page.addInitScript(() => {
    if (location.search.includes('talk')) return;
    const key = 'paper-cart.reglages.v1';
    const paused = { 'combat.bubble': true, 'combat.targetButton': true, 'combat.spread': 0, 'combat.quickBonus': 0, 'combat.climb2': 0, 'combat.climb3': 0 }; // fourchette cachée (7C), bonus de vitesse (9A) et montée (17/12) coupés : dégâts exacts
    localStorage.setItem(key, JSON.stringify({ ...paused, ...JSON.parse(localStorage.getItem(key) || '{}'), 'combat.talk': false }));
  });
});
test.afterEach(() => expect(errors, 'aucune erreur ni alerte dans la console').toEqual([]));

const info = (page) => page.evaluate(() => window.paperCart.combat());
// Boutons « Attaquer / Se soigner » en pause (choix 1A, 15/12) : la 1re carte décide. Ils ne servent que si le réglage
// ⚙ les remet ; sinon cette aide ne fait rien.
async function sortBtn(page, b) {
  const el = page.locator(`.combat [data-b="${b}"]`);
  if (await el.isVisible()) await el.click();
}
// Attend la fin du défilement ; le bilan, lui, attend un appui : go() le ferme (par défaut, clic sur « Continuer »).
async function ready(page, go = () => page.locator('.combat [data-b="cont"]').click()) {
  for (let i = 0; i < 12; i++) {
    await page.waitForFunction(() => {
      const c = window.paperCart.combat();
      return c && (!c.busy || c.waiting);
    }, null, { timeout: 10_000 });
    if (!(await info(page)).waiting) return;
    await go();
  }
  throw new Error('le combat défile encore');
}

// graine : combat rejouable à l'identique (lien ?graine=), sinon un tirage différent à chaque fois.
async function openCombat(page, graine = null) {
  await page.goto(graine === null ? './?depart=combat' : `./?depart=combat&graine=${graine}`);
  await page.waitForFunction(() => window.paperCart?.state() === 'combat');
  await expect(page.locator('.combat')).toBeVisible();
  // « À toi ! » en grand au milieu de l'écran (suite 15) : il s'en va seul au bout de 3 s.
  await page.waitForFunction(() => !window.paperCart.combat().intro, null, { timeout: 8_000 });
}

test('clavier : un combat entier se joue avec Entrée et les flèches, jusqu’au retour au rayon', async ({ page }, run) => {
  test.skip(run.project.name === 'telephone', 'clavier : PC (le doigt : test suivant)');
  test.setTimeout(90_000);
  await openCombat(page);
  const first = await info(page);
  expect(first.hand.filter(Boolean)).toHaveLength(4);
  expect(first.phase).toBe('hero');
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-debut.png`, animations: 'disabled' });
  let phases = new Set();
  for (let i = 0; i < 400; i++) {
    const c = await info(page);
    phases.add(c.phase);
    if (c.phase === 'won' || c.phase === 'lost') break;
    if (c.busy) {
      await page.keyboard.press('Enter'); // fait défiler les événements (ou, pendant ton combo, joue la carte suivante)
      continue;
    }
    // Passe : Entrée choisit la carte mise en avant, puis bas (vers « Jeter ») et Entrée.
    if (c.passMode && c.picked) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
  }
  const end = await info(page);
  expect(['won', 'lost'], JSON.stringify({ phase: end.phase, deck: end.deck, hand: end.hand?.map((k) => k?.name), prompt: end.prompt, focus: await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)) })).toContain(end.phase);
  expect([...phases]).toEqual(expect.arrayContaining(['hero', 'defend']));
  await ready(page, () => page.keyboard.press('Enter'));
  await expect(page.locator('.combat [data-b="leave"]')).toBeVisible();
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-fin.png`, animations: 'disabled' });
  // Historique : tout le combat en texte, à copier ; Échap le referme.
  await page.locator('.combat [data-b="hist"]').click();
  const h = await info(page);
  expect(h.historyOpen).toBe(true);
  expect(h.history).toContain('TOUR 1 · TOI');
  expect(h.history).toMatch(/Coup 1 : \d+, (paré|encaissé)/);
  expect(h.history).toMatch(/Victoire|Défaite/);
  await expect(page.locator('.combat-history [data-h="copy"]')).toBeFocused();
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-historique.png`, animations: 'disabled' });
  await page.keyboard.press('Escape');
  expect((await info(page)).historyOpen).toBe(false);
  await page.locator('.combat [data-b="again"]').focus();
  // « Rejouer » ou « Recommencer » est mis en avant ; à droite, « Retour au rayon ».
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.state() === 'play');
  await expect(page.locator('.combat')).toBeHidden();
});

// Une carte jouable (pas grisée) ; au doigt, un 1er toucher la décrit, un 2e la joue (B1.1, choix 3A).
const PLAYABLE = '.combat-slot:not([disabled]):not(.off)';
// Une carte qui sert (pas seulement à s'en débarrasser, « dud », comme Baten Kaitos, 15/12).
const USEFUL = `${PLAYABLE}:not(.dud)`;
// Début du tour (choix de l'auteur, séance 120, suite 10) : « Attaquer » ou « Se soigner » d'abord (le 1er possible).
const SORT = '.combat [data-b="atk"]:not([disabled]):not([hidden]), .combat [data-b="heal"]:not([disabled]):not([hidden])';
// Passer vite à son attaque (plus de « Passe », choix 2 de l'auteur, 15/12) : jouer une carte puis « Fin du tour ».
async function skipTurn(page) {
  const before = (await info(page)).played;
  const slot = page.locator(PLAYABLE).first();
  await slot.click();
  if ((await info(page)).played === before) await slot.click(); // au doigt : 1er toucher = description
  await page.waitForFunction(() => !window.paperCart.combat().busy || window.paperCart.combat().phase !== 'hero');
  if ((await info(page)).phase === 'hero') await page.locator('.combat [data-b="end"]').click();
}
// Les boutons en pause remis par le réglage ⚙ (« Attaquer / Se soigner » et « Passe »), pour les essayer encore.
const PAUSED = { 'combat.askMode': true, 'combat.passButton': true };
async function openPaused(page, graine) {
  await openCombat(page, graine);
  await page.evaluate((v) => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify(v)), PAUSED);
  await openCombat(page, graine);
}

test('doigt : 1er toucher = description, 2e = la carte est jouée (aussitôt remplacée) ; les coups se parent au toucher', async ({ page }, run) => {
  test.skip(run.project.name !== 'telephone', 'doigt : téléphone simulé');
  await openCombat(page, 25); // graine fixe : une main avec une carte d'attaque (sans elle, la sélection évite toutes les cartes : échec CI du 16/12)
  expect((await info(page)).turn).toBe('hero');
  await expect(page.locator('.combat-intro')).toHaveText(/à toi/i);
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-debut.png`, animations: 'disabled' });
  // Main tirée au hasard : sans carte d'attaque, la consigne propose de se soigner (échec CI du 13/12, suite 13).
  await expect(page.locator('.combat-prompt')).toContainText(/^Ton tour|^Rien d’utile/);
  // Plus de choix « Attaquer / Se soigner » (choix 1A, 15/12) : la cible du tour décide (la Cliente par défaut).
  const playable = page.locator(USEFUL);
  {
    const deck = (await info(page)).deck;
    await playable.first().tap();
    const read = await info(page);
    expect(read.deck, '1er toucher : rien n’est joué').toBe(deck);
    expect(read.info).toMatch(/Touche encore/);
    await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-description.png`, animations: 'disabled' });
    await playable.first().tap();
    await expect.poll(async () => (await info(page)).deck).toBe(deck - 1); // remplacée par la suivante du deck
    const c = await info(page);
    if (c.phase === 'hero') await page.locator('.combat [data-b="end"]').tap();
  }
  // Les événements défilent seuls (le bilan attend un toucher), puis l'ennemi attaque : on pare (ou on encaisse) chaque coup.
  const tapOn = () => page.locator('.combat-veil').tap({ position: { x: 20, y: 20 } }); // le bilan au milieu, l'écran grisé derrière : on le touche (suite 14)
  await ready(page, tapOn);
  expect((await info(page)).phase).toBe('defend');
  expect((await info(page)).turn).toBe('enemy');
  expect((await info(page)).foe).toMatch(/Coup 1 sur \d \| \?/); // sa carte d'attaque en haut à gauche, force cachée jusqu'au coup
  await expect(page.locator('.combat-prompt')).toContainText('pare avec une Armure');
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-defense.png`, animations: 'disabled' });
  const hits = (await info(page)).hits;
  for (let h = 0; h < hits; h++) {
    await ready(page, tapOn);
    const armor = page.locator(USEFUL);
    if (await armor.count()) {
      await armor.first().tap();
      await armor.first().tap();
    } else await page.locator('.combat [data-b="noDef"]').tap();
    if (h === 0) {
      expect((await info(page)).foe).toMatch(/= \d+\sPV perdus/); // le calcul du coup : force − paré = perdus
      expect((await info(page)).rail).toMatch(/^Défense \d+\/\d+/);
      await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-coup.png`, animations: 'disabled' });
    }
  }
  // Après le dernier coup : le bilan de son attaque (coups, parades, PV perdus).
  await expect.poll(async () => (await info(page)).bilan).toMatch(/^Bilan : .*Tu perds \d+ PV/);
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-bilan.png`, animations: 'disabled' });
  await ready(page, tapOn);
  expect(['hero', 'defend']).toContain((await info(page)).phase);
});

test('doigt : le toucher qui fait défiler les événements ne joue pas aussi une carte', async ({ page }, run) => {
  test.skip(run.project.name !== 'telephone', 'doigt : téléphone simulé');
  await openCombat(page);
  const playable = page.locator(PLAYABLE);
  await playable.first().tap();
  await playable.first().tap();
  await sortBtn(page, 'atk'); // une carte à deux usages : lancée
  if ((await info(page)).phase === 'hero') await page.locator('.combat [data-b="end"]').tap();
  expect((await info(page)).busy).toBe(true);
  const before = await info(page);
  // Pendant le défilement : toucher une carte active (une Armure, qui pourrait parer), sinon l'ennemi.
  const target = page.locator(PLAYABLE);
  // force : un vrai doigt touche l'endroit tout de suite, même si la carte glisse encore ou si le voile du bilan la
  // couvre (sans force, Playwright attendait 30 s une carte immobile : échec 3 fois sur 12, séance 122).
  if (await target.count()) await target.first().tap({ force: true });
  else await page.locator('.combat-foe').tap({ force: true });
  const after = await info(page);
  // Si le bilan attendait déjà un appui (machine lente, CI), ce toucher le ferme seulement et la suite défile à son
  // rythme (un geste = une action) ; sinon, tout défile d'un coup jusqu'au bilan, qui attend (17/12 : il manquait).
  // Sur une machine lente, le tour suivant peut déjà s'annoncer (« À toi ! » attend son temps) : ce n'est pas ce toucher.
  if (before.waiting) expect(after.waiting).toBe(false);
  else expect(after.waiting, 'tout a défilé d’un coup jusqu’au bilan').toBe(true);
  expect(after.hit).toBe(before.hit); // aucun coup paré par ce toucher
  expect(after.deck).toBe(before.deck);
});

test('manette : A joue la carte mise en avant, la croix déplace la sélection', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'PC');
  await page.addInitScript(() => {
    const pad = { index: 0, connected: true, id: 'essai', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [pad];
    window.__padButton = (i, on) => (pad.buttons[i].pressed = on);
    window.__padPlug = () => {
      const e = new Event('gamepadconnected');
      e.gamepad = pad;
      window.dispatchEvent(e);
    };
  });
  await openCombat(page);
  await page.evaluate(() => window.__padPlug());
  const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const tap = async (i) => {
    await page.evaluate((i) => window.__padButton(i, true), i);
    await frames();
    await page.evaluate((i) => window.__padButton(i, false), i);
    await frames();
  };
  const focused = () => page.evaluate(() => document.activeElement?.dataset.slot ?? document.activeElement?.dataset.b ?? null);
  await frames(); // la manette au repos est prise en compte
  const start = await focused();
  await tap(15); // croix droite
  expect(await focused()).not.toBe(start);
  await tap(14); // croix gauche
  expect(await focused()).toBe(start);
  const c = await info(page);
  await tap(0); // A
  const after = await info(page);
  if (start === 'pass') expect(after.passMode).toBe(true);
  else if (start === 'atk' || start === 'heal') expect(after.mode).toBe(start === 'atk' ? 'attaque' : 'soin'); // début du tour : la sorte d'abord
  else expect(after.played + (after.phase !== 'hero' ? 1 : 0)).toBeGreaterThan(c.played);
});

// Réglages ⚙ posés avant l'ouverture (après ceux du beforeEach) : pour les tests d'une règle mise en pause.
const settings = (page, values) => page.addInitScript((v) => {
  const key = 'paper-cart.reglages.v1';
  localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) || '{}'), ...v }));
}, values);

test('doigt : une carte grisée explique pourquoi, sans rien jouer', async ({ page }, run) => {
  test.skip(run.project.name !== 'telephone', 'doigt : téléphone simulé');
  await settings(page, { 'combat.rows': false }); // main en lignes : la carte de l'autre ligne ne se touche plus
  await openCombat(page);
  // La 1re carte décide de la sorte (choix 1A, 15/12) : on en joue une, les cartes de l'autre sorte se grisent.
  const first = page.locator(PLAYABLE).first();
  await first.tap();
  await first.tap();
  await page.waitForFunction(() => window.paperCart.combat().played >= 1 || window.paperCart.combat().phase !== 'hero');
  test.skip((await info(page)).phase !== 'hero', 'la 1re carte a fini le tour (tirage)');
  const off = page.locator('.combat-slot.off');
  test.skip((await off.count()) === 0, 'main sans carte grisée (tirage)');
  const before = await info(page);
  // force : Playwright refuse de toucher un élément aria-disabled, un vrai doigt le peut (la carte grisée se lit).
  await off.first().tap({ force: true });
  await off.first().tap({ force: true });
  const after = await info(page);
  expect(after.played).toBe(before.played);
  expect(after.deck).toBe(before.deck);
  expect(after.info).toMatch(/Sert à son tour|Pas de soin|Pas d’attaque|Inutilisable/);
});

// Comme Baten Kaitos 1 (choix de l'auteur, séance 120) : la carte agit dès qu'on la choisit ; pendant qu'elle agit,
// on choisit déjà la suivante (« Suivante » en haut à gauche) ; le bilan du combo suit.
test('souris : la 1re carte frappe aussitôt, la 2e se choisit pendant qu’elle agit, puis le bilan', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'PC');
  // Graine 3 : deux Armes en tête de main, et une 3e carte encore jouable après elles (sinon le combo s'arrête
  // aussitôt, « plus de carte jouable », et la Cliente attaque : le test échouait selon le tirage).
  await openCombat(page, 3);
  const enemy = (await info(page)).enemy;
  // Deux cartes de la même sorte (attaque ou soin), sinon le tirage ne permet pas l'essai.
  const kinds = (await info(page)).hand.map((k) => (k ? (k.kind === 'soin' ? 'soin' : k.kind === 'armure' ? '' : 'attaque') : ''));
  const sort = ['attaque', 'soin'].find((x) => kinds.filter((k) => k === x).length >= 2);
  test.skip(!sort, 'main sans deux cartes de la même sorte (tirage)');
  const [a, b] = kinds.map((k, i) => (k === sort ? i : -1)).filter((i) => i >= 0);
  // Suite 11 : la rangée « Attaquer / Se soigner / Passe » au-dessus de la main ne recouvre ni la consigne ni les encoches
  // (sur téléphone, les cartes cachaient la consigne).
  const boxes = await page.evaluate(() => ['.combat-rail', '.combat-choice', '.combat-hand'].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()));
  const apart = (p, q) => p.right <= q.left || q.right <= p.left || p.bottom <= q.top || q.bottom <= p.top;
  for (const [i, j] of [[0, 1], [0, 2]]) expect(apart(boxes[i], boxes[j]), `${i} et ${j} se recouvrent`).toBe(true);
  expect((await info(page)).slots, '3 encoches en haut à gauche').toBe(3);
  await sortBtn(page, sort === 'soin' ? 'heal' : 'atk');
  await page.locator(`.combat-slot[data-slot="${a}"]`).click();
  const one = await info(page);
  if (sort === 'attaque') expect(one.enemy, 'la carte frappe tout de suite').toBeLessThan(enemy);
  expect(one.busy).toBe(true);
  expect(one.rail).toMatch(/^(Combo|Soins) 1\/3/);
  await page.locator(`.combat-slot[data-slot="${b}"]`).click();
  const two = await info(page);
  expect(two.played).toBe(2);
  // « Suivante » tant que la 1re agit ; sur une machine chargée (CI à 4 essais en même temps), la 1re a parfois déjà
  // fini et la 2e agit déjà (la 1re passe à droite : « Coup 1 ») : l'essai visait seulement qu'elle se choisisse pendant le défilement.
  expect(two.rail).toMatch(/Suivante|Coup 1:/);
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-suivante.png`, animations: 'disabled' });
  if ((await info(page)).phase === 'hero') await page.locator('.combat [data-b="end"]').click();
  await expect.poll(async () => (await info(page)).bilan, { timeout: 10_000 }).toMatch(/Bilan de (ton combo|tes soins).*Total/);
  // Le bilan reste affiché tant qu'on n'appuie pas (demande de l'auteur) : encore là 3 s plus tard, « Continuer » choisi.
  const until = await page.evaluate(() => performance.now() + 3000);
  await page.waitForFunction((t) => performance.now() > t, until);
  expect((await info(page)).waiting).toBe(true);
  await expect(page.locator('.combat-bilan')).toBeVisible();
  await expect(page.locator('.combat [data-b="cont"]')).toBeFocused();
  await expect(page.locator('.combat-prompt')).toContainText('Continuer');
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-bilan.png`, animations: 'disabled' });
  await page.locator('.combat [data-b="cont"]').click();
  await expect(page.locator('.combat-bilan')).toBeHidden();
});

test('clavier : la petite main montre la carte choisie, pas à la souris', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'PC');
  await openCombat(page, 3); // graine 3 : Balai, Rouleau à Pâtisserie, Fromage Vivant en tête de main (la 2e jouée, une autre peut suivre)
  await expect(page.locator('.combat-slot[data-slot="0"]')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const cursor = page.locator('.combat-slot:focus .combat-cursor');
  await expect(cursor).toHaveCSS('opacity', '1');
  expect((await info(page)).keys).toBe(true);
  await page.mouse.move(5, 5);
  await page.mouse.move(40, 40);
  expect((await info(page)).keys).toBe(false);
  await expect(cursor).toHaveCSS('opacity', '0');
  // Elle montre aussi les boutons : « Fin du tour » (après une carte jouée) et « Historique ».
  await page.keyboard.press('Enter'); // joue la carte mise en avant
  await page.keyboard.press('ArrowDown'); // des cartes vers les boutons
  await expect(page.locator('.combat [data-b="end"]')).toBeFocused();
  await expect(page.locator('.combat [data-b="end"] .combat-cursor')).toHaveCSS('opacity', '1');
  await expect(page.locator('.combat [data-b="end"]')).toHaveText('Fin du tour');
  await page.locator('.combat [data-b="hist"]').focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.combat [data-b="hist"]')).toBeFocused();
  await expect(page.locator('.combat [data-b="hist"] .combat-cursor')).toHaveCSS('opacity', '1');
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-main-bouton.png`, animations: 'disabled' });
});

test('poison : bulles vertes autour de la Cliente, et « −10 poison » à chaque dégât du poison', async ({ page }, run) => {
  // Lien ?graine=6 : combat rejouable à l'identique, la 4e carte de la 1re main est « Bactérie Mortelle » (poison 10).
  await openCombat(page, 6);
  const first = await info(page);
  expect(first.hand[3].name).toBe('Bactérie Mortelle');
  expect(first.bubbles).toBe(false);
  expect(first.poison).toBe('');
  await sortBtn(page, 'atk');
  await page.evaluate(() => document.querySelector('.combat-slot[data-slot="3"]').click());
  await page.waitForFunction(() => window.paperCart.combat().bubbles); // les bulles viennent avec l'effet de la carte
  expect((await info(page)).poison).toBe('Empoisonnée : −10 par tour');
  await page.evaluate(() => document.querySelector('.combat [data-b="end"]').click());
  await page.waitForFunction(() => window.paperCart.combat().waiting); // le bilan de ton tour attend un appui
  await page.locator('.combat [data-b="cont"]').click();
  // Tour de la Cliente : le poison la touche d'abord.
  await page.waitForFunction(() => window.paperCart.combat().poisonPop === '−10 poison');
  await expect(page.locator('.combat-poisonpop')).toBeVisible();
  await expect(page.locator('.combat-foe.poisoned .combat-bubbles i').first()).toBeVisible();
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-poison.png` }); // animations en cours : « −10 poison » visible
  const c = await info(page);
  expect(c.enemy).toBe(first.enemy - 20 - 10); // 20 de la carte, puis 10 de poison
});

test('armes qui parent : en urgence, une vraie Arme pare une partie du coup (« Pare 7 » sur la carte)', async ({ page }, run) => {
  // Lien ?graine=25 : 1re main Bière Secouée, Louche (Arme 20 → pare 7), Pizza Tiède, Lames de Rasoir (trop petites
  // pour parer) ; la Cliente prépare « Coup de cabas » (1 coup de 60). Valeurs sur la carte (réglage C) : on y lit la
  // parade qui clignote ; avec les valeurs dans la bulle (par défaut), c'est la bulle qui clignote (test plus bas).
  await openCombat(page, 25);
  // Marche de la Cliente la plus lente (× 3) : le test lit la carte avant de parer ; sur une machine lente (CI, 16/12),
  // elle frappait avant la parade (le temps pour parer est celui de sa marche, choix 3A).
  await page.evaluate(() => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify({ 'combat.cardValues': 'bas', 'combat.walkTime': 3 })));
  await openCombat(page, 25);
  const press = async (el) => (run.project.name === 'telephone' ? (await el.tap(), el.tap()) : el.click());
  const slot = (i) => page.locator(`.combat-slot[data-slot="${i}"]`);
  // Valeurs en bas de la carte (séance 122, version C choisie) : la parade d'urgence est la défense (bouclier bleu).
  const val = (i, v) => slot(i).locator(`.vals-bot [data-v="${v}"]`);
  await expect(val(1, 'def').locator('i')).toHaveText('7');
  await expect(val(1, 'def')).toBeVisible();
  await expect(slot(3).locator('.card')).toHaveClass(/kind-arme/); // plus d'étiquette « Arme » : son épée suffit
  await expect(val(3, 'def')).toBeHidden();
  await sortBtn(page, 'atk');
  // À ton tour d'attaquer : l'inscription « Arme » et la force de la Louche clignotent doucement (pas sa parade).
  await expect.poll(async () => (await info(page)).glow.slice(0, 4)).toEqual(['main', 'main', '', '']); // Bière (Lancer), Louche ; pas la Pizza ni les Lames (un seul usage)
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-attaque-surligne.png`, animations: 'disabled' });
  await press(slot(0)); // Bière Secouée
  await sortBtn(page, 'atk'); // deux usages : lancée
  await expect.poll(async () => (await info(page)).played).toBe(1);
  await ready(page);
  await page.locator('.combat [data-b="end"]').click();
  await ready(page);
  const c = await info(page);
  expect(c.phase).toBe('defend');
  expect(c.hand[1]).toMatchObject({ name: 'Louche', guard: 7 });
  expect(c.hand[3]).toMatchObject({ name: 'Lames de Rasoir', guard: 0 });
  await expect(slot(1)).toBeEnabled();
  expect(c.glow[1], 'à son tour : la parade « Pare 7 » clignote').toBe('alt');
  await expect(val(1, 'def')).toHaveCSS('animation-name', 'combat-glow');
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-pare-surligne.png`, animations: 'disabled' });
  if (run.project.name !== 'telephone') {
    await slot(1).focus();
    await expect.poll(async () => (await info(page)).info).toMatch(/^Louche/); // la bulle : le nom (réglage C : ses valeurs sont sur la carte)
  }
  await press(slot(1));
  await expect.poll(async () => (await info(page)).hero).toBe(c.hero - 53); // 60 − 7
  expect((await info(page)).rail, 'la Louche posée sur sa carte d’attaque').toMatch(/Coup de cabas \+ Louche/);
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-parade-arme.png`, animations: 'disabled' });
});

test('Bière Secouée bue : soin, puis ivre (le héros tangue, « Ivre : 2 attaques à risque »)', async ({ page }, run) => {
  // Lien ?graine=25 : la Bière Secouée est la 1re carte de la 1re main (Lancer 35, ou Soin 15 bue).
  await openCombat(page, 25);
  const press = async (el) => (run.project.name === 'telephone' ? (await el.tap(), el.tap()) : el.click());
  // Cible du tour (choix 1A, 16/12) : sur elle, la Bière est lancée ; on se vise (« Cible ») pour la boire.
  await expect(page.locator('.combat')).toHaveClass(/aim-foe/);
  await page.locator('.combat [data-b="target"]').click();
  await expect(page.locator('.combat')).toHaveClass(/aim-hero/);
  await expect(page.locator('.combat-slot[data-slot="1"]')).toHaveClass(/free/); // la Louche ne soigne pas : à côté, jouable seulement en 1re carte (elle viserait la Cliente, 17/12)
  await press(page.locator('.combat-slot[data-slot="0"]')); // bue : soin 15, puis ivre
  await expect.poll(async () => (await info(page)).drunk).toBe('Ivre : 2 attaques à risque');
  await expect(page.locator('.combat-hero')).toHaveClass(/drunk/);
  expect((await info(page)).history).toContain('Tu es ivre');
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-ivre.png`, animations: 'disabled' });
});

test('boutons en pause (réglage ⚙), début du tour sans carte d’attaque : « Attaquer » grisé, la consigne dit pourquoi', async ({ page }, run) => {
  await openPaused(page, 4); // graine 4 : Éponge, Céréales Fluo, Baguette Fraîche, Banane Parfaite (aucune attaque)
  await expect(page.locator('.combat [data-b="atk"]')).toBeDisabled();
  await expect(page.locator('.combat [data-b="heal"]')).toBeEnabled();
  await expect(page.locator('.combat-prompt')).toHaveText('Ton tour : rien pour attaquer, soigne-toi (ou Passe).');
  if (run.project.name !== 'telephone') await expect(page.locator('.combat [data-b="heal"]')).toBeFocused();
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-sans-attaque.png`, animations: 'disabled' });
});

// Suite 15 (demande de l'auteur) : au début de ton tour, « À toi ! » en grand au milieu, le reste assombri ; il reste
// 3 s, et un appui le passe sans rien jouer.
test('« À toi ! » au milieu de l’écran : le reste assombri, un appui le passe', async ({ page }, run) => {
  await page.goto('./?depart=combat&graine=3');
  await page.waitForFunction(() => window.paperCart?.state() === 'combat');
  await expect(page.locator('.combat-intro')).toBeVisible();
  await expect(page.locator('.combat-veil')).toBeVisible();
  expect((await info(page)).intro).toBe(true);
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-atoi.png`, animations: 'disabled' });
  const before = await info(page);
  await page.mouse.click(20, 20);
  const after = await info(page);
  expect(after.intro).toBe(false);
  expect(after.played).toBe(before.played);
  await expect(page.locator('.combat-intro')).toBeHidden();
  await expect(page.locator('.combat-veil')).toBeHidden();
});

// Choix 2A de l'auteur (suite 16) : comme dans Baten Kaitos, les cartes d'attaque de la Cliente arrivent une par
// une ; la suivante se pose quand la précédente est parée (ou encaissée). Le nombre de coups reste au compteur.
test('ses cartes d’attaque arrivent une par une (la suivante après la parade)', async ({ page }, run) => {
  test.setTimeout(90_000);
  let seed = 0;
  for (let g = 1; g <= 40 && !seed; g++) {
    await openCombat(page, g);
    if ((await info(page)).hits >= 2) seed = g;
  }
  expect(seed, 'une graine où son 1er coup en a plusieurs').toBeGreaterThan(0);
  await skipTurn(page);
  const tapOn = () => page.locator('.combat-veil').click({ position: { x: 20, y: 20 } });
  await ready(page, tapOn);
  const first = await info(page);
  expect(first.phase).toBe('defend');
  const shown = (r) => r.split(' | ').slice(2).join(' | ').split(', ').filter(Boolean);
  expect(shown(first.rail), 'une seule carte d’attaque posée').toHaveLength(1);
  expect(first.rail).toMatch(new RegExp(`^Défense \\d+/${first.hits} `)); // le ruban : défenses / nombre de coups
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-coup-1.png`, animations: 'disabled' });
  await page.getByRole('button', { name: 'Encaisser' }).click();
  await ready(page, tapOn);
  const second = await info(page);
  expect(second.phase).toBe('defend');
  expect(shown(second.rail), 'la 2e carte arrive après la 1re parade').toHaveLength(2);
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-coup-2.png`, animations: 'disabled' });
});

// Séance 121 — combat dans le lieu (point 7 ; choix 1A 2A 3A 8A de l'auteur) : on voit le rayon 2 derrière les cartes ;
// le héros devant, de dos, tourné vers le haut à droite ; la Cliente plus loin, à droite, sur le sol du rayon ; la caméra
// glisse d'abord, puis les cartes montent. Le réglage ⚙ « Combat dans le rayon » éteint, l'écran à part revient.
test('combat dans le rayon : le décor derrière, le héros de dos à gauche, la Cliente à droite', async ({ page }, run) => {
  await page.goto('./?depart=combat&graine=3');
  await page.waitForFunction(() => window.paperCart?.state() === 'combat');
  const start = await info(page);
  expect(start.inPlace).toBe(true);
  expect(start.entering, 'la caméra glisse avant que les cartes montent').toBe(true);
  await page.waitForFunction(() => !window.paperCart.combat().entering, null, { timeout: 5_000 });
  const hero = await page.evaluate(() => window.paperCart.hero());
  expect(hero.dir).toBe('NE');
  expect(hero.away).toBe(true);
  expect(await page.evaluate(() => window.paperCart.place())).toBe('rayon-2');
  // Le fond du combat est transparent : la scène se voit derrière.
  expect(await page.locator('.combat').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  // La Cliente est dans la moitié droite de l'écran, au-dessus de la main, et sa taille suit la perspective.
  const vp = page.viewportSize();
  const foe = await page.locator('.combat-foe').boundingBox();
  const hand = await page.locator('.combat-hand').boundingBox();
  expect(foe.x + foe.width / 2).toBeGreaterThan(vp.width * 0.5);
  expect(foe.y).toBeLessThan(hand.y);
  expect(foe.height).toBeGreaterThan(vp.height * 0.08);
  // Cartes agrandies (3A ; 8A : un peu moins sur téléphone couché) : plus grandes que celles de la suite 14 (75 px, 60 px).
  const card = await page.locator('.combat-slot .card').first().boundingBox();
  expect(card.width).toBeGreaterThan(run.project.name === 'telephone' ? 60 : 75);
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-rayon.png`, animations: 'disabled' });

  // Réglage ⚙ éteint : l'écran à part, sans glissade.
  await page.addInitScript(() => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify({ 'combat.inPlace': false })));
  await page.goto('./?depart=combat&graine=3');
  await page.waitForFunction(() => window.paperCart?.state() === 'combat');
  const apart = await info(page);
  expect(apart.inPlace).toBe(false);
  expect(apart.entering).toBe(false);
  expect(await page.locator('.combat').evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
});

// Bug signalé par l'auteur (séance 122, capture) : au doigt, une carte touchée une fois (choisie, pas jouée) restait
// soulevée avec son halo quand on revenait au choix « Attaquer / Se soigner / Passe ».
test('boutons en pause (réglage ⚙), doigt : revenir au choix ne laisse aucune carte soulevée', async ({ page }, run) => {
  test.skip(run.project.name !== 'telephone', 'doigt : téléphone simulé');
  await openPaused(page, 3);
  test.skip((await page.locator(SORT).count()) === 0, 'main sans carte d’attaque ni de soin (tirage)');
  await page.locator(SORT).first().tap();
  const playable = page.locator(PLAYABLE);
  test.skip((await playable.count()) === 0, 'aucune carte jouable (tirage)');
  await playable.first().tap(); // 1er toucher : la carte est choisie et décrite
  await expect(page.locator('.combat-slot.sel')).toHaveCount(1);
  await page.locator('.combat [data-b="cancel"]').tap(); // retour au choix de la sorte
  await expect(page.locator('.combat [data-b="atk"]')).toBeVisible();
  await expect(page.locator('.combat-slot.sel'), 'aucune carte mise en avant pendant le choix').toHaveCount(0);
  const lifted = () => page.locator('.combat-slot .card').evaluateAll((els) => els.filter((e) => !e.hidden && getComputedStyle(e).transform !== 'none').map((e) => `${e.parentElement.className} ${getComputedStyle(e).transform}`));
  await expect.poll(lifted, { message: 'aucune carte soulevée pendant le choix', timeout: 2_000 }).toEqual([]);
});

// Bug signalé par l'auteur (séance 122, 3e capture) : à la souris, deux cartes soulevées à la fois ; l'ancienne
// carte choisie gardait sa marque quand la souris passait sur une autre.
test('souris : une seule carte soulevée, celle sous la souris', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'souris : PC');
  for (const graine of [5, 9, 3, 2]) {
    await openCombat(page, graine);
    const playable = page.locator(PLAYABLE);
    if ((await playable.count()) < 2) continue;
    await playable.nth(0).hover();
    await playable.nth(1).hover();
    const target = await playable.nth(1).getAttribute('data-slot');
    await expect(page.locator('.combat-slot.sel')).toHaveCount(1);
    await expect(page.locator('.combat-slot.sel')).toHaveAttribute('data-slot', target);
    const lifted = () => page.locator('.combat-hand .combat-slot').evaluateAll((els) => els.filter((s) => { const c = s.querySelector('.card'); return c && !c.hidden && getComputedStyle(c).transform !== 'none'; }).map((s) => s.dataset.slot));
    await expect.poll(lifted, { message: 'une seule carte soulevée', timeout: 2_000 }).toEqual([target]);
    return;
  }
  test.skip(true, 'aucun tirage avec deux cartes jouables');
});

// Bug signalé par l'auteur (séance 122, 1re et 2e captures) : la carte qui pare tombait sous la carte à parer
// (trop bas) et agrandissait le cadre du haut à gauche ; elle doit la recouvrir en partie, sans rien agrandir.
test('parade : la carte qui pare recouvre en partie le coup, le cadre garde sa taille', async ({ page }, run) => {
  test.skip(run.project.name === 'webgl', 'mise en page : pc et téléphone');
  const press = async (el) => (run.project.name === 'telephone' ? (await el.tap(), el.tap()) : el.click());
  for (const graine of [2, 4, 7, 9, 1]) {
    await openCombat(page, graine);
    await skipTurn(page);
    await page.waitForFunction(() => window.paperCart.combat().phase === 'defend', null, { timeout: 15_000 });
    await ready(page);
    const rail = page.locator('.combat-rail');
    const before = await rail.boundingBox();
    const guard = page.locator(USEFUL);
    if (!(await guard.count())) continue;
    await press(guard.first());
    const g = page.locator('.combat-rail-item:not([hidden]) > .card-guard:not([hidden])').first();
    await expect(g).toBeVisible();
    const foe = await g.locator('xpath=..').locator('> .card').first().boundingBox();
    const after = await rail.boundingBox();
    expect(after.height, 'le cadre du haut à gauche ne grandit pas').toBeCloseTo(before.height, 0);
    // la carte finit de glisser (0,5 s) : on attend qu'elle soit posée sur le coup
    await expect.poll(async () => (await g.boundingBox()).y, { message: 'la parade recouvre le coup (pas en dessous)', timeout: 2_000 }).toBeLessThan(foe.y + foe.height * 0.6);
    expect((await g.boundingBox()).x, 'la parade est décalée sur le coup').toBeLessThan(foe.x + foe.width);
    return;
  }
  test.skip(true, 'aucun tirage avec une parade possible');
});

// Bug signalé par l'auteur (séance 122, 2e test) : toucher ou cliquer une carte grisée soulevait la carte jouable
// d'à côté (le jeu y remettait la sélection) ; au doigt, une carte se soulevait sans avoir été touchée.
test('carte grisée touchée : elle est décrite, aucune autre carte ne se soulève', async ({ page }, run) => {
  test.skip(run.project.name === 'webgl', 'pc (souris) et téléphone (doigt)');
  test.setTimeout(60_000); // jusqu'à 4 tirages, 2 chargements chacun : plus de 30 s sur la CI (échec du 16/12)
  const touch = run.project.name === 'telephone';
  const lifted = () => page.locator('.combat-hand .combat-slot').evaluateAll((els) => els.filter((s) => { const c = s.querySelector('.card'); return c && !c.hidden && getComputedStyle(c).transform !== 'none'; }).map((s) => s.dataset.slot));
  for (const graine of [2, 4, 5, 9]) {
    await openPaused(page, graine); // les boutons en pause (réglage ⚙) : après « Attaquer », l'Armure est grisée
    if (!(await page.locator(SORT).count())) continue;
    await (touch ? page.locator(SORT).first().tap() : page.locator(SORT).first().click());
    const off = page.locator('.combat-hand .combat-slot.off');
    if (!(await off.count())) continue;
    if (touch) await expect.poll(lifted, { message: 'au doigt, rien de soulevé avant de toucher', timeout: 2_000 }).toEqual([]);
    const target = await off.first().getAttribute('data-slot');
    // force : Playwright refuse un élément aria-disabled, un vrai doigt ou une souris le peut (la carte grisée se lit).
    await (touch ? off.first().tap({ force: true }) : off.first().click({ force: true }));
    await expect(page.locator('.combat-slot.sel')).toHaveAttribute('data-slot', target);
    await expect.poll(lifted, { message: 'aucune carte soulevée (la grisée reste à plat)', timeout: 2_000 }).toEqual([]);
    return;
  }
  test.skip(true, 'aucun tirage avec une carte grisée');
});

// Valeurs des cartes : cachées par défaut (17/12 : on se fie au palier ; la carte montre le dessin de sa sorte, point 9,
// et la bulle son nom, son palier, sa sorte, son élément et ses effets, point 2) ; « dans la bulle » (15/12), C (en bas
// façon Pokémon) et A (en haut à gauche) restent dans le réglage ⚙.
test('valeurs des cartes : cachées, la sorte dessinée et la bulle ; dans la bulle, C en bas et A en haut à gauche (réglage)', async ({ page }, run) => {
  test.skip(run.project.name === 'webgl', 'mise en page : pc et téléphone');
  await openCombat(page, 25); // 1re main : Bière Secouée (Lancer 35, Soin 15), Louche (Arme 20, pare 7)…
  const beer = page.locator('.combat-slot[data-slot="0"]');
  await expect(page.locator('.combat')).toHaveClass(/vals-cachees/);
  const first = await info(page); // la prochaine carte du panier, en petit à gauche de la pile (17/12, point 10)
  expect(first.next).toBe(first.nextName);
  expect(first.next).not.toBe('');
  await expect(page.locator('.combat-next')).toBeVisible();
  await expect(beer.locator('.vals-bot [data-v="atk"] svg')).toBeVisible(); // sa sorte : l'épée (attaque)…
  await expect(beer.locator('.vals-bot [data-v="soin"] svg')).toBeVisible(); // … et le cœur (elle se boit)
  await expect(beer.locator('.vals-bot [data-v="atk"] i')).toBeHidden(); // sans chiffre
  await expect(beer.locator('.vals-bot [data-v="def"]')).toBeHidden();
  await expect(beer.locator('.vals-bot [data-v="drunk"]')).toBeVisible(); // effet en plus : son icône (chope) reste sur la carte
  await expect(beer.locator('.card-props')).not.toContainText(/Lancer|Soin|Arme|Ivre/);
  if (run.project.name !== 'telephone') {
    await sortBtn(page, 'atk');
    await beer.focus();
    await expect.poll(async () => (await info(page)).info).toMatch(/^Bière Secouée \| Argent \| Attaque ou soin \| Liquide \| Bue : ivre/); // sans ses valeurs
    await expect(page.locator('.combat-info .combat-info-tier')).toHaveAttribute('data-tier', 'argent');
    await expect(page.locator('.combat-info .stat-atk')).toBeHidden();
  }
  await page.evaluate(() => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify({ 'combat.cardValues': 'bulle' })));
  await openCombat(page, 25);
  await expect(page.locator('.combat')).toHaveClass(/vals-bulle/);
  await expect(page.locator('.combat')).not.toHaveClass(/vals-cachees/);
  if (run.project.name !== 'telephone') {
    await sortBtn(page, 'atk');
    await beer.focus();
    await expect.poll(async () => (await info(page)).info).toMatch(/^Bière Secouée \| Argent \| Attaque ou soin \| Liquide \| ATK 35 \| SOIN 15/);
    await expect(page.locator('.combat-info .stat-atk.glow')).toBeVisible(); // à l'attaque : sa force clignote (carte double)
  }
  await page.evaluate(() => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify({ 'combat.cardValues': 'bas' })));
  await openCombat(page, 25);
  await expect(page.locator('.combat')).toHaveClass(/vals-bas/);
  await expect(page.locator('.combat')).not.toHaveClass(/vals-bulle/);
  await expect(beer.locator('.vals-bot [data-v="atk"] i')).toHaveText('35');
  await expect(beer.locator('.vals-bot [data-v="soin"]')).toBeVisible();
  await expect(beer.locator('.vals-bot [data-v="atk"] em')).toBeHidden(); // pas de « ATK » : l'épée suffit
  await expect(beer.locator('.vals-top [data-v="atk"]')).toBeHidden();
  await expect(beer.locator('.vals-bot [data-v="poison"]')).toBeHidden();
  if (run.project.name !== 'telephone') {
    await sortBtn(page, 'atk');
    await beer.focus();
    await expect.poll(async () => (await info(page)).info).toMatch(/^Bière Secouée \| Argent \| Attaque ou soin \| Liquide \| Bue : ivre/); // la bulle sans les valeurs
  }
  await page.evaluate(() => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify({ 'combat.cardValues': 'haut' })));
  await openCombat(page, 25);
  await expect(page.locator('.combat')).not.toHaveClass(/vals-bas/);
  await expect(beer.locator('.vals-top [data-v="atk"]')).toBeVisible();
  await expect(beer.locator('.vals-bot [data-v="atk"]')).toBeHidden();
});

// CI (séance 122) : la carte piochée qui sort de la pile passe au-dessus des cartes voisines ; un clic sur une voisine
// pendant son vol jouait la carte piochée à sa place. Elle ne prend aucun clic pendant qu'elle vole.
test('la carte piochée en vol ne prend pas le clic destiné à sa voisine', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  await openCombat(page, 3);
  await sortBtn(page, 'atk');
  await page.locator('.combat-slot[data-slot="0"]').click();
  await sortBtn(page, 'atk'); // une carte à deux usages (Bière) : lancée
  const hits = await page.evaluate(async () => {
    const out = [];
    const s = document.querySelector('.combat-slot[data-slot="1"]');
    for (let t = 0; t < 14; t++) {
      const r = s.getBoundingClientRect();
      out.push(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.combat-slot')?.dataset.slot ?? '-');
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    }
    return out;
  });
  expect(hits.filter((h) => h === '0'), `au milieu de la 2e carte : ${hits.join(' ')}`).toEqual([]);
});

// Les pastilles des valeurs tiennent dans la carte, sans mordre sur le cadre doré (demande de l'auteur, séance 122),
// aux tailles d'écran de l'auteur (PC 1717 × 807, téléphone couché 800 × 360).
test('valeurs des cartes : les pastilles tiennent dans la carte (écrans de l’auteur)', async ({ page }, run) => {
  test.skip(run.project.name === 'webgl', 'mise en page : pc et téléphone');
  await page.setViewportSize(run.project.name === 'telephone' ? { width: 800, height: 360 } : { width: 1717, height: 807 });
  await openCombat(page, 6); // 1re main avec deux valeurs sur une carte (attaque et défense, attaque et poison)
  await page.evaluate(() => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify({ 'combat.cardValues': 'bas' })));
  await openCombat(page, 6); // valeurs sur la carte (réglage C)
  const out = await page.evaluate(() => [...document.querySelectorAll('.combat-hand .combat-slot .card')].flatMap((c) => {
    const r = c.getBoundingClientRect();
    const bw = parseFloat(getComputedStyle(c).borderLeftWidth);
    return [...c.querySelectorAll('.vals-bot b:not([hidden])')].map((b) => b.getBoundingClientRect()).filter((b) => b.left < r.left + bw - 0.5 || b.right > r.right - bw + 0.5).map(() => c.textContent.trim().slice(0, 20));
  }));
  expect(out, 'pastilles qui dépassent de la carte').toEqual([]);
});

// Retours de l'auteur (séance 122) : tes PV en bas à gauche, les siens en haut à droite, de la même taille ; le menu des
// développeurs (⚙, DBG) reste en haut à droite pendant le combat, et s'ouvre par-dessus sans le fermer.
test('combat : PV aux coins, même taille ; menu des développeurs par-dessus le combat', async ({ page }, run) => {
  test.skip(run.project.name === 'webgl', 'mise en page : pc et téléphone');
  await openCombat(page, 25);
  const vp = page.viewportSize();
  const hero = await page.locator('.combat-hero .combat-bar').boundingBox();
  const foe = await page.locator('.combat-enemy .combat-bar').boundingBox();
  expect(Math.abs(hero.width - foe.width), 'même taille').toBeLessThan(1);
  expect(hero.x, 'la tienne à gauche').toBeLessThan(vp.width / 3);
  expect(hero.y, 'la tienne en bas').toBeGreaterThan(vp.height * 0.8);
  expect(foe.x + foe.width / 2, 'la sienne à droite').toBeGreaterThan(vp.width / 2);
  expect(foe.y, 'la sienne en haut').toBeLessThan(vp.height * 0.2); // canevas de l'auteur : à gauche des boutons, tout en haut
  const gear = page.locator('.hud-bar [data-action="settings"]');
  await expect(gear).toBeVisible();
  await expect(page.locator('.hud-bar [data-action="pause"]')).toBeHidden(); // pas de pause pendant un combat
  const g = await gear.boundingBox();
  const first = await page.locator('.hud-bar button:visible').first().boundingBox();
  expect(foe.x + foe.width, 'les boutons ne cachent pas sa barre').toBeLessThanOrEqual(first.x);
  expect(g.y, 'menu des développeurs en haut').toBeLessThan(vp.height * 0.2);
  await gear.click();
  await expect.poll(() => page.evaluate(() => window.paperCart.state())).toBe('menu');
  await expect(page.locator('.settings')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => window.paperCart.state())).toBe('combat');
  await expect(page.locator('.combat')).toBeVisible();
  await expect(page.locator(PLAYABLE).first()).toBeVisible(); // le combat reprend où il était
  expect((await info(page)).phase).toBe('hero');
});

// Décision de l'auteur (séance 122) : le réglage « réduire les animations » de Windows ou d'Android ne change rien au jeu
// (chez lui, les cartes se téléportaient) ; seul le réglage ⚙ « Réduire les animations » compte.
test('réglage du système « réduire les animations » : les cartes glissent quand même', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCombat(page, 9);
  await sortBtn(page, 'atk');
  await page.locator(PLAYABLE).first().click();
  const moving = () => page.evaluate(() => document.getAnimations().map((a) => a.animationName).filter((n) => /^combat-(in|land|shift)-/.test(n)));
  await expect.poll(moving, { timeout: 2_000 }).not.toEqual([]);
});

// Demande de l'auteur (séance 122, comme Baten Kaitos) : la carte jouée arrive en haut à gauche et luit (lumière qui oscille).
test('la carte jouée luit en haut à gauche pendant le combo', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  await openCombat(page, 25);
  await sortBtn(page, 'atk');
  await page.locator(PLAYABLE).first().click();
  await sortBtn(page, 'atk'); // la Bière (deux usages) : lancée
  const glow = () => page.evaluate(() => [...document.querySelectorAll('.combat-rail-item:not(.empty) > .card-played')].map((c) => getComputedStyle(c, '::after').animationName));
  await expect.poll(glow, { timeout: 2_000 }).toContain('combat-lueur');
});

// Chrono (choix 1B de l'auteur, 15/12, comme Baten Kaitos) : le 1er choix du tour reste libre ; ensuite, le combo
// s'arrête si on tarde à choisir la carte suivante, et le coup passe sans défense si on tarde à parer.
// Chrono réglé à 1 s pour aller vite (réglages ⚙ « Chrono : carte suivante du combo » et « Chrono : parer un coup »).
test('chrono : 1er choix libre, puis le combo s’arrête et le coup passe sans défense', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  await openCombat(page, 25);
  await page.evaluate(() => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify({ 'combat.clockChain': 1, 'combat.walkTime': 0.5 })));
  await openCombat(page, 25);
  const chrono = page.locator('.combat-chrono');
  await expect(chrono).toHaveText('∞'); // 1er choix : temps libre (la logique : tests/unit/combatClock.test.js)
  await sortBtn(page, 'atk');
  await page.locator('.combat-slot[data-slot="0"]').click();
  await sortBtn(page, 'atk'); // une carte à deux usages (Bière) : lancée
  await expect.poll(async () => (await info(page)).played).toBe(1);
  await expect(chrono).toHaveClass(/num/); // les secondes à la place de ∞
  await ready(page);
  await expect.poll(async () => (await info(page)).phase, { message: 'le combo s’arrête tout seul', timeout: 5_000 }).not.toBe('hero');
  const hp = (await info(page)).hero;
  await ready(page);
  await expect.poll(async () => (await info(page)).hero, { message: 'le coup passe sans défense', timeout: 8_000 }).toBeLessThan(hp);
  expect((await info(page)).history).toMatch(/sans défense|−\d+ PV/i);
});

test('chrono coupé dans les réglages : temps libre, ∞ reste affiché', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  await openCombat(page, 25);
  await page.evaluate(() => localStorage.setItem('paper-cart.reglages.v1', JSON.stringify({ 'combat.clock': false, 'combat.clockChain': 1 })));
  await openCombat(page, 25);
  await sortBtn(page, 'atk');
  await page.locator('.combat-slot[data-slot="0"]').click();
  await sortBtn(page, 'atk'); // une carte à deux usages (Bière) : lancée
  await ready(page);
  expect((await info(page)).phase).toBe('hero');
  await expect(page.locator('.combat-chrono')).toHaveText('∞'); // allumé, il montrerait les secondes (test ci-dessus)
});

// Geste provisoire du héros (choix 2A de l'auteur, 15/12) : il s'élance vers la Cliente quand sa carte l'attaque, et
// recule d'un pas quand il pare un coup avec une carte (sa position affichée seulement ; logique : core/heroGesture.js).
test('geste du héros : il s’élance quand il attaque, recule quand il pare', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  await openCombat(page, 25); // 1re main : Bière Secouée, Louche (pare 7)… ; elle prépare « Coup de cabas »
  const gesture = (kind) => page.waitForFunction((k) => window.paperCart.heroGesture().kind === k, kind, { polling: 50, timeout: 5_000 }); // le geste dure 0,4 à 0,55 s
  await sortBtn(page, 'atk');
  const lunge = gesture('attaque');
  await page.locator('.combat-slot[data-slot="0"]').click(); // Bière Secouée…
  await sortBtn(page, 'atk'); // … lancée
  await lunge;
  await ready(page);
  await page.locator('.combat [data-b="end"]').click();
  await ready(page);
  expect((await info(page)).phase).toBe('defend');
  const step = gesture('parade');
  await page.locator('.combat-slot[data-slot="1"]').click(); // la Louche pare
  await step;
});

// Choix 3C, 5a, 5b de l'auteur (15/12, comme Baten Kaitos) : « Attaque » sous la carte du moment présent ; un soin
// glissé dans l'attaque soigne la Cliente ; le chrono en bas à gauche, rouge quand il compte, « Défense » à son tour.
test('soin glissé dans l’attaque : il la soigne ; « Attaque » sous la carte, chrono rouge puis « Défense »', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  // Choix 3C (15/12), en pause depuis le 16/12 (1A : on ne soigne jamais la Cliente) : sans la main en lignes.
  await settings(page, { 'combat.rows': false, 'combat.healFoe': true });
  await openCombat(page, 3); // 1re main : Balai, Rouleau à Pâtisserie, Fromage Vivant, Banane Parfaite (soin)
  await page.locator('.combat-slot[data-slot="0"]').click();
  await expect.poll(async () => (await info(page)).rail).toMatch(/Attaque: Balai/);
  await ready(page);
  const chrono = page.locator('.combat > .combat-chrono');
  await expect(chrono).toHaveClass(/run/); // il compte : rouge
  const hp = (await info(page)).enemy;
  await expect(page.locator('.combat-slot[data-slot="3"]')).toHaveClass(/dud/); // la Banane : jouable, mais la sélection l'évite
  await page.locator('.combat-slot[data-slot="3"]').click();
  await expect.poll(async () => (await info(page)).enemy).toBeGreaterThan(hp);
  await expect.poll(async () => (await info(page)).history).toContain('la soigne');
  await ready(page);
  if ((await info(page)).phase === 'hero') await page.locator('.combat [data-b="end"]').click();
  await ready(page);
  expect((await info(page)).phase).toBe('defend');
  await expect(chrono).toHaveAttribute('data-label', 'Défense');
});

// Main en lignes (choix 1A de l'auteur, 16/12) : la cible du tour choisit la ligne ; on ne peut jamais soigner la Cliente.
// Pas de bouton « Cible » ni de bulle (en pause dans ⚙) : Tab, un double appui sur la cible ou les gâchettes de la manette.
test('main en lignes : la cible choisit la ligne, Tab et le double clic changent de cible, jamais de soin pour elle', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'PC (le doigt : test suivant)');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false });
  await openCombat(page, 3); // 1re main : Balai, Rouleau à Pâtisserie, Fromage Vivant, Banane Parfaite (soin)
  const slot = (i) => page.locator(`.combat-slot[data-slot="${i}"]`);
  expect((await info(page)).target).toBe('enemy');
  await expect(page.locator('.combat [data-b="target"]')).toHaveAttribute('hidden', '');
  await expect(slot(3)).toHaveClass(/back/); // la Banane, dans la ligne des soins, à droite…
  await expect(slot(3)).toHaveClass(/free/); // … mais jouable en 1re carte (17/12, point 1 : la 1re carte décide)
  await expect(slot(3)).toBeEnabled();
  await expect(slot(0)).not.toHaveClass(/back/);
  await expect(slot(0)).toHaveAttribute('data-row', 'ATQ / DEF');
  await expect(page.locator('.combat [data-b="pass"]')).toBeVisible(); // la Passe est revenue (17/12, point 8)
  await expect(slot(3)).toHaveAttribute('data-row', 'Soins');
  await slot(0).hover();
  expect((await info(page)).info).toBe(''); // plus de bulle
  await page.keyboard.press('Tab'); // l'autre cible : toi ; les soins passent devant
  await expect.poll(async () => (await info(page)).target).toBe('hero');
  await expect(slot(3)).not.toHaveClass(/back/);
  await expect(slot(3)).toHaveAttribute('data-row', 'Soins');
  await expect(slot(0)).toHaveClass(/back/);
  await page.locator('.combat-foe').dblclick(); // double clic sur elle : elle redevient la cible
  await expect.poll(async () => (await info(page)).target).toBe('enemy');
  await page.locator('.combat-herohit').dblclick(); // double clic sur toi
  await expect.poll(async () => (await info(page)).target).toBe('hero');
  await slot(3).click(); // la Banane, sur toi
  await expect.poll(async () => (await info(page)).history).not.toContain('la soigne');
});

// La 1re carte décide (17/12, point 1 de l'auteur) : sans changer de cible, un soin joué en premier te soigne, et
// la ligne des attaques se grise ; la carte « Ensuite » montre sa sorte et son chiffre (point 3).
test('la 1re carte décide : un soin joué d’abord, la Cliente visée, te soigne ; la carte suivante montre sa sorte et son chiffre', async ({ page }, run) => {
  test.skip(run.project.name === 'webgl', 'pc et téléphone');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false });
  await openCombat(page, 3); // 1re main : Balai, Rouleau à Pâtisserie, Fromage Vivant, Banane Parfaite (soin)
  const slot = (i) => page.locator(`.combat-slot[data-slot="${i}"]`);
  const c = await info(page);
  expect(c.target).toBe('enemy');
  const next = page.locator('.combat-next');
  await expect(next.locator('.card-num')).toHaveText(String(c.nextNum)); // son chiffre, déjà tiré
  await expect(next.locator('.vals-bot b:not([hidden]) svg').first()).toBeVisible(); // sa sorte
  if (run.project.name === 'telephone') await slot(3).tap(), await slot(3).tap(); // au doigt : 1er toucher = description, 2e = joue
  else await slot(3).click();
  await expect.poll(async () => (await info(page)).history).toMatch(/Banane Parfaite : \+\d+ PV .*→ toi/); // elle te soigne
  expect((await info(page)).enemy).toBe(c.enemy); // elle n'a rien perdu ni gagné
  expect((await info(page)).history).not.toContain('la soigne');
});

// Bug (17/12 au soir, vu par l'auteur sur son téléphone) : un double toucher visait bien le héros, jamais la Cliente :
// le bas de l'écran (cartes, boutons) couvrait ses jambes et prenait le toucher.
test('au doigt : un double toucher sur la Cliente la vise de nouveau', async ({ page }, run) => {
  test.skip(run.project.name !== 'telephone', 'au doigt : téléphone');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false });
  await openCombat(page, 3);
  const twice = async (sel) => {
    const r = await page.locator(sel).boundingBox();
    const [x, y] = [r.x + r.width / 2, r.y + r.height * 0.7]; // ses jambes : là où le bas de l'écran la couvrait
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  };
  await twice('.combat-herohit');
  await expect.poll(async () => (await info(page)).target).toBe('hero');
  await twice('.combat-foe');
  await expect.poll(async () => (await info(page)).target, { timeout: 2_000 }).toBe('enemy');
});

// Un seul geste (17/12 au soir, point 4 de l'auteur) : au doigt, glisser une carte vers le haut la joue ; un toucher
// simple la décrit seulement (le 2e la joue, comme avant).
test('au doigt : glisser une carte vers le haut la joue d’un seul geste', async ({ page }, run) => {
  test.skip(run.project.name !== 'telephone', 'au doigt : téléphone');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false });
  await openCombat(page, 3); // 1re main : Balai, Rouleau à Pâtisserie, Fromage Vivant, Banane Parfaite
  const r = await page.locator('.combat-slot[data-slot="0"]').boundingBox();
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (const dy of [8, 20, 40]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - dy }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(async () => (await info(page)).history).toMatch(/Balai : \d+ dégâts/);
  expect((await info(page)).played).toBe(1); // une seule carte jouée : le clic qui suit le geste ne joue pas la suivante
});

// Paliers (choix 7C et 2A de l'auteur, 16/12) : bronze < argent < or sur le bord ; la valeur exacte est cachée, chaque
// attaque frappe dans une fourchette autour d'elle.
test('paliers bronze, argent, or sur le bord des cartes ; une attaque frappe dans sa fourchette cachée, en 3 coups pour les Lames', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false, 'combat.spread': 0.15 });
  await openCombat(page, 25); // 1re main : Bière Secouée (35), Louche (20), Pizza Tiède (30), Lames de Rasoir (40)
  const card = (i) => page.locator(`.combat-slot[data-slot="${i}"] .card`);
  await expect(card(0)).toHaveClass(/tier-argent/);
  await expect(card(1)).toHaveClass(/tier-bronze/);
  await expect(card(2)).toHaveClass(/tier-argent/);
  await expect(card(3)).toHaveClass(/tier-or/);
  const hp = (await info(page)).enemy;
  await page.locator('.combat-slot[data-slot="3"]').click(); // Lames de Rasoir : 40 ± 15 %, en 3 coups (choix 5A)
  await expect.poll(async () => (await info(page)).history).toMatch(/Lames de Rasoir, coup 3\/3 : \d+ dégâts/);
  expect((await info(page)).history).toMatch(/Lames de Rasoir, coup 1\/3 : \d+ dégâts[\s\S]*coup 2\/3/);
  await expect.poll(async () => hp - (await info(page)).enemy).toBeGreaterThanOrEqual(34);
  const hit = hp - (await info(page)).enemy;
  expect(hit).toBeGreaterThanOrEqual(34);
  expect(hit).toBeLessThanOrEqual(46);
});

// Bug (16/12) : en défense sans carte qui pare, toute la main attend derrière ; la sélection tombait sur « Historique »
// et Entrée l'ouvrait (le combat au clavier restait bloqué). Graine 5 : on frappe avec le Balai, puis elle attaque et
// la main n'a que des soins.
test('main en lignes, clavier : sans carte pour parer, Entrée encaisse au lieu d’ouvrir l’historique', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'clavier : PC');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false });
  await openCombat(page, 17); // graine 17 (17/12 : la 1re carte peut être un soin, le tirage a changé) : rien pour parer à son tour
  for (let i = 0; i < 60; i++) {
    const c = await info(page);
    if (c.phase === 'defend' && !c.busy && !c.waiting) break;
    await page.keyboard.press('Enter');
  }
  const c = await info(page);
  expect(c.phase).toBe('defend');
  expect(c.historyOpen).toBe(false);
  expect(await page.evaluate(() => document.activeElement?.dataset.b)).toBe('noDef');
});

// Bonus de vitesse (choix 9A de l'auteur, 16/12) : la carte suivante du combo, choisie aussitôt (pendant que la
// précédente agit), frappe 5 % plus fort ; la 1re carte n'en a pas.
test('bonus de vitesse : la 2e carte du combo jouée aussitôt frappe 5 % plus fort', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false, 'combat.spread': 0, 'combat.quickBonus': 0.05 });
  await openCombat(page, 3); // 1re main : Balai (25), Rouleau à Pâtisserie (30), Fromage Vivant (80), Banane Parfaite
  const hp = (await info(page)).enemy;
  await page.locator('.combat-slot[data-slot="0"]').click();
  await page.locator('.combat-slot[data-slot="1"]').click(); // aussitôt, pendant que le Balai frappe
  await expect.poll(async () => (await info(page)).history).toContain('Rouleau à Pâtisserie : 32 dégâts (vite : bonus de vitesse)');
  expect((await info(page)).history).toContain('Balai : 25 dégâts →'); // la 1re carte : sans bonus
  expect(hp).toBeGreaterThan(0);
  if ((await info(page)).phase === 'hero') await page.locator('.combat [data-b="end"]').click();
  await expect.poll(async () => (await info(page)).bilan).toContain('Vitesse (1 carte) : +5 % (+2)'); // au bilan, à part (17/12, point 3)
});

// Bug (17/12, vu par l'auteur) : un appui pendant les coups faisait tout défiler, bilan compris : pas de total, et la
// défense enchaînait aussitôt ; on pouvait aussi choisir une carte avant le bilan.
test('combo fini : un appui pendant les coups ne saute pas le bilan, et aucune carte ne se choisit avant lui', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'souris : PC');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false });
  await openCombat(page, 3); // Balai, Rouleau à Pâtisserie, Fromage Vivant : 3 attaques, le combo s'arrête à 3
  for (const i of [0, 1, 2]) await page.locator(`.combat-slot[data-slot="${i}"]`).click();
  await expect.poll(async () => (await info(page)).phase).toBe('defend'); // le combo est fini : son tour vient
  expect((await info(page)).busy).toBe(true); // ses coups défilent encore
  await expect(page.locator('.combat-slot[data-slot="3"]')).toBeDisabled(); // avant le bilan : plus rien à choisir
  await page.locator('.combat-foe').click({ force: true }); // un appui pendant les coups : ils défilent d'un coup
  await expect.poll(async () => (await info(page)).waiting).toBe(true); // … jusqu'au bilan, qui attend
  expect((await info(page)).bilan).toMatch(/\d/);
  expect((await info(page)).phase).toBe('defend');
});

// Bug (17/12, vu par l'auteur) : sur un écran de PC moins large, ta barre de vie passait sous les cartes.
test('ta barre de vie ne passe pas sous les cartes, même sur un écran de PC moins large', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'PC');
  for (const size of [{ width: 1250, height: 595 }, { width: 1024, height: 600 }, { width: 1717, height: 807 }]) {
    await page.setViewportSize(size);
    await openCombat(page, 1);
    const gap = await page.evaluate(() => {
      const bar = document.querySelector('.combat-side > .combat-hero .combat-bar').getBoundingClientRect();
      const left = Math.min(...[...document.querySelectorAll('.combat-hand .combat-slot:not([hidden]) .card')].map((e) => e.getBoundingClientRect().left));
      return left - bar.right;
    });
    expect(gap, `${size.width} × ${size.height}`).toBeGreaterThanOrEqual(8);
  }
});

test('main en lignes : les gâchettes de la manette changent de cible', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'PC');
  await settings(page, { 'combat.bubble': false, 'combat.targetButton': false });
  await page.addInitScript(() => {
    const pad = { index: 0, connected: true, id: 'essai', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [pad];
    window.__padButton = (i, on) => (pad.buttons[i].pressed = on);
    window.__padPlug = () => {
      const e = new Event('gamepadconnected');
      e.gamepad = pad;
      window.dispatchEvent(e);
    };
  });
  await openCombat(page, 3);
  await page.evaluate(() => window.__padPlug());
  const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const tap = async (i) => {
    await page.evaluate((i) => window.__padButton(i, true), i);
    await frames();
    await page.evaluate((i) => window.__padButton(i, false), i);
    await frames();
  };
  await frames();
  expect((await info(page)).target).toBe('enemy');
  await tap(5); // RB
  expect((await info(page)).target).toBe('hero');
  await tap(4); // LB
  expect((await info(page)).target).toBe('enemy');
});

// Choix 3A et 4A de l'auteur (16/12) : au début, ils se parlent (un appui passe la réplique) ; le héros court jusqu'à elle
// pour attaquer et revient au bilan ; à son tour, elle marche jusqu'à lui pendant le temps pour parer, qu'on peut
// utiliser jusqu'au dernier moment ; au coup, l'écran tremble.
test('répliques du début, course du héros, marche de la Cliente jusqu’au coup', async ({ page }, run) => {
  test.skip(run.project.name !== 'pc', 'un seul appareil suffit');
  test.setTimeout(60_000);
  await page.goto('./?depart=combat&graine=25&talk');
  await page.waitForFunction(() => window.paperCart?.state() === 'combat');
  const her = page.locator('.say-enemy');
  const him = page.locator('.say-hero');
  await expect(her).not.toHaveAttribute('hidden', { timeout: 8_000 }); // [hidden] garde son calque (presque transparent)
  await expect(her).toHaveText(/pressée/);
  await page.locator('.combat').click({ position: { x: 600, y: 300 } }); // un appui : la réplique suivante
  await expect(him).not.toHaveAttribute('hidden');
  await expect(her).toHaveAttribute('hidden', '');
  await expect(page.locator('.combat')).toHaveClass(/talking/); // les cartes attendent
  await page.locator('.combat').click({ position: { x: 600, y: 300 } });
  await expect(him).toHaveAttribute('hidden', '');
  await expect(page.locator('.combat')).not.toHaveClass(/talking/);
  await page.waitForFunction(() => !window.paperCart.combat().intro, null, { timeout: 8_000 });
  // Il court jusqu'à elle avec la 1re carte, reste pendant le combo, revient au bilan.
  await page.locator('.combat-slot[data-slot="0"]').click(); // Bière Secouée, lancée sur elle
  await page.waitForFunction(() => window.paperCart.heroRun() === 1, null, { polling: 50, timeout: 5_000 });
  await page.locator('.combat [data-b="end"]').click();
  await page.locator('.combat [data-b="cont"]').click();
  await page.waitForFunction(() => window.paperCart.heroRun() === 0, null, { polling: 50, timeout: 5_000 });
  // Son tour : elle avance vers lui pendant qu'il peut encore parer, puis le coup passe et l'écran tremble.
  await page.waitForFunction(() => { const c = window.paperCart.combat(); return c.phase === 'defend' && !c.busy; }, null, { timeout: 10_000 });
  const arena = page.locator('.combat-arena');
  await expect(arena).toHaveClass(/walking/);
  await expect(page.locator('.combat-slot[data-slot="1"]')).toBeEnabled(); // il peut parer pendant qu'elle marche
  await expect(page.locator('#game')).toHaveClass(/quake-/, { timeout: 6_000 }); // elle est arrivée : le coup (sans défense) fait mal
  await expect.poll(async () => (await info(page)).history).toMatch(/encaissé/);
  await page.locator('.combat [data-b="cont"]').click();
  await expect(arena).not.toHaveClass(/walking/); // elle revient à sa place
});
