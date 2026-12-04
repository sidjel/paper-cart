import { test, expect } from '@playwright/test';
import { watchConsole, waitGameTime } from './helpers.js';

// Séance 113 (choix 1A, 2B, 3B, 4A, 5A, 6A de l'auteur, puis 1A 2A) : le carton « MAXI GOUFFRE » du rayon 2,
// sous l'arche de la Réserve fermée. On maintient le bouton d'action depuis le seuil : il s'ouvre (un simple
// appui ne suffit pas) ; le rouleau de papier toilette en jaillit, flotte au-dessus et se prend d'un 2e appui
// (pas par le geste qui ouvre) ; le carton reste ouvert au retour dans le rayon.

const errors = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  watchConsole(page, errors);
});
test.afterEach(() => expect(errors, 'aucune erreur ni alerte dans la console').toEqual([]));

const carton = (page) => page.evaluate(() => window.paperCart.carton());
const scanState = (page) => page.evaluate(() => window.paperCart.scanState());

// Depuis l'arrivée du rayon 1 (x 2170), monter tout droit jusqu'au seuil de la Réserve, devant le carton.
async function goBesideCarton(page) {
  await page.goto('./?depart=rayon-2');
  await page.waitForFunction(() => window.paperCart?.state() === 'play' && window.paperCart.place() === 'rayon-2');
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.paperCart.hero().z > 240, null, { timeout: 15000 });
  await page.keyboard.up('ArrowUp');
  await expect(page.locator('.scan-button')).toContainText('Ouvrir');
}

async function takeRoll(page) {
  await page.waitForFunction(() => window.paperCart.carton().freed);
  await expect(page.locator('.scan-button')).toContainText('Prendre');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await scanState(page)).gear.papier_toilette).toBe(true);
  await expect(page.locator('.item-reveal')).toBeVisible();
  await page.locator('.item-reveal-ok').click();
  await expect(page.locator('.item-reveal')).toBeHidden();
}

test('carton : un appui ne suffit pas ; maintenu, il s’ouvre ; le rouleau se prend d’un 2e appui ; ouvert au retour', async ({ page }, info) => {
  test.skip(info.project.name === 'telephone', 'clavier : PC (le doigt : test suivant)');
  await goBesideCarton(page);
  await page.keyboard.press('Enter');
  expect((await carton(page)).open).toBe(false); // un simple appui : rien
  await page.keyboard.down('Enter');
  await page.waitForFunction(() => window.paperCart.carton().open, null, { timeout: 5000 });
  // Toujours maintenu, ouverture finie : le geste qui ouvre ne prend pas le rouleau.
  await waitGameTime(page, 0.6);
  expect((await carton(page)).freed).toBe(false);
  expect((await scanState(page)).pickup).toBe(-1);
  await page.keyboard.up('Enter');
  await takeRoll(page);
  await page.screenshot({ path: `test-results/captures/carton-ouvert-${info.project.name}.png` });
  expect(await page.evaluate(() => window.paperCart.journal().join('\n'))).toContain('ouverture des colis');
  // Au retour dans le rayon 2 : le carton est toujours ouvert, le rouleau n'y est plus.
  await page.evaluate(() => window.paperCart.useExit());
  await page.waitForFunction(() => window.paperCart.state() === 'play' && window.paperCart.place() === 'rayon-essai', null, { timeout: 15000 });
  await page.evaluate(() => window.paperCart.useExit('vers-rayon2-a'));
  await page.waitForFunction(() => window.paperCart.state() === 'play' && window.paperCart.place() === 'rayon-2', null, { timeout: 15000 });
  expect(await carton(page)).toMatchObject({ open: true, freed: true });
  expect((await scanState(page)).pickup).toBe(-1);
});

test('carton au doigt : on maintient le bouton « Ouvrir » à l’écran, puis on touche « Prendre »', async ({ page }, info) => {
  test.skip(info.project.name !== 'telephone', 'doigt : téléphone');
  await goBesideCarton(page);
  const box = await page.locator('.scan-button').boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await page.waitForFunction(() => window.paperCart.carton().open, null, { timeout: 5000 });
    expect((await carton(page)).freed).toBe(false); // doigt toujours posé
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await cdp.detach().catch(() => {});
  }
  await page.waitForFunction(() => window.paperCart.carton().freed);
  expect((await scanState(page)).gear.papier_toilette).toBeFalsy(); // le doigt qui ouvre ne prend pas le rouleau
  await expect(page.locator('.scan-button')).toContainText('Prendre');
  await page.touchscreen.tap(x, y);
  await expect.poll(async () => (await scanState(page)).gear.papier_toilette).toBe(true);
});
