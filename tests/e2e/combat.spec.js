import { test, expect } from '@playwright/test';
import { watchConsole } from './helpers.js';

// Combat de cartes, prototype B, étape B1 (docs/COMBAT_PROPOSITION.md v4) : le duel contre la Cliente
// pressée, au clavier, au doigt et à la manette. Le deck est mélangé au hasard : les tests ne supposent
// aucune carte précise, ils jouent ce qui est jouable.

const errors = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  watchConsole(page, errors);
});
test.afterEach(() => expect(errors, 'aucune erreur ni alerte dans la console').toEqual([]));

const info = (page) => page.evaluate(() => window.paperCart.combat());
const ready = (page) => page.waitForFunction(() => window.paperCart.combat() && !window.paperCart.combat().busy, null, { timeout: 10_000 });

async function openCombat(page) {
  await page.goto('./?depart=combat');
  await page.waitForFunction(() => window.paperCart?.state() === 'combat');
  await expect(page.locator('.combat')).toBeVisible();
}

test('clavier : un combat entier se joue avec Entrée et les flèches, jusqu’au retour au rayon', async ({ page }, run) => {
  test.skip(run.project.name === 'telephone', 'clavier : PC (le doigt : test suivant)');
  test.setTimeout(90_000);
  await openCombat(page);
  const first = await info(page);
  expect(first.hand.filter(Boolean)).toHaveLength(4);
  expect(first.phase).toBe('hero');
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-debut.png` });
  let phases = new Set();
  for (let i = 0; i < 400; i++) {
    const c = await info(page);
    phases.add(c.phase);
    if (c.phase === 'won' || c.phase === 'lost') break;
    if (c.busy) {
      await page.keyboard.press('Enter'); // fait défiler les événements
      continue;
    }
    // Passe : Entrée choisit la carte mise en avant, puis bas (vers « Jeter ») et Entrée.
    if (c.passMode && c.picked) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
  }
  const end = await info(page);
  expect(['won', 'lost']).toContain(end.phase);
  expect([...phases]).toEqual(expect.arrayContaining(['hero', 'defend']));
  await ready(page);
  await expect(page.locator('.combat [data-b="leave"]')).toBeVisible();
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-fin.png` });
  // « Rejouer » ou « Recommencer » est mis en avant ; à droite, « Retour au rayon ».
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.state() === 'play');
  await expect(page.locator('.combat')).toBeHidden();
});

test('doigt : toucher une carte la joue (aussitôt remplacée), les coups se parent au toucher', async ({ page }, run) => {
  test.skip(run.project.name !== 'telephone', 'doigt : téléphone simulé');
  await openCombat(page);
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-debut.png` });
  // Jouer la 1re carte jouable ; sinon, faire une Passe d'une carte.
  const playable = page.locator('.combat-slot:not([disabled])');
  if (await playable.count()) {
    const deck = (await info(page)).deck;
    await playable.first().tap();
    await expect.poll(async () => (await info(page)).deck).toBe(deck - 1); // remplacée par la suivante du deck
    const c = await info(page);
    if (c.phase === 'hero') await page.locator('.combat [data-b="end"]').tap();
  } else {
    await page.locator('.combat [data-b="pass"]').tap();
    await page.locator('.combat-slot').first().tap();
    await page.locator('.combat [data-b="passOk"]').tap();
  }
  // Les événements défilent seuls, puis l'ennemi attaque : on pare (ou on encaisse) chaque coup.
  await ready(page);
  expect((await info(page)).phase).toBe('defend');
  await expect(page.locator('.combat-prompt')).toContainText('pare avec une Armure');
  await page.screenshot({ path: `test-results/captures/combat-${run.project.name}-defense.png` });
  const hits = (await info(page)).hits;
  for (let h = 0; h < hits; h++) {
    await ready(page);
    const armor = page.locator('.combat-slot:not([disabled])');
    if (await armor.count()) await armor.first().tap();
    else await page.locator('.combat [data-b="noDef"]').tap();
  }
  await ready(page);
  expect(['hero', 'defend']).toContain((await info(page)).phase);
});

test('doigt : le toucher qui fait défiler les événements ne joue pas aussi une carte', async ({ page }, run) => {
  test.skip(run.project.name !== 'telephone', 'doigt : téléphone simulé');
  await openCombat(page);
  const playable = page.locator('.combat-slot:not([disabled])');
  test.skip((await playable.count()) === 0, 'main sans carte jouable (tirage)');
  await playable.first().tap();
  if ((await info(page)).phase === 'hero') await page.locator('.combat [data-b="end"]').tap();
  expect((await info(page)).busy).toBe(true);
  const before = await info(page);
  // Pendant le défilement : toucher une carte active (une Armure, qui pourrait parer), sinon l'ennemi.
  const target = page.locator('.combat-slot:not([disabled])');
  if (await target.count()) await target.first().tap();
  else await page.locator('.combat-foe').tap();
  const after = await info(page);
  expect(after.busy).toBe(false);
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
  else expect(after.played + (after.phase !== 'hero' ? 1 : 0)).toBeGreaterThan(c.played);
});
