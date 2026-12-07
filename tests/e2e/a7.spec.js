import { test, expect } from '@playwright/test';
import { waitHeroStopped, walkHorizontalUntil } from './helpers.js';

// A7 (séance 67) : le rayon 2, derrière l'étagère du rayon 7. Ses deux ouvertures sont les deux passages ;
// chacun fait arriver au même endroit, en face (le bon côté), et l'on revient par le même passage.

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('./?lieu=rayon-essai');
  await page.waitForFunction(() => window.paperCart?.state() === 'title');
  await page.evaluate(() => window.paperCart.startGame());
  await page.waitForFunction(() => window.paperCart?.state() === 'play');
  await page.evaluate(() => {
    window.paperCart.equip();
    window.paperCart.markSaid('rencontre');
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const hero = (page) => page.evaluate(() => window.paperCart.hero());
const arrivedIn = (page, id) => page.waitForFunction((p) => window.paperCart.place() === p && window.paperCart.state() === 'play', id, { timeout: 15000 });

test('A7 : par l’ouverture de gauche, en marchant, on arrive dans le rayon 2 en face ; vers l’avant, on revient', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'clavier : PC');
  // Aller sous l'arche centrale (x 1855–2205), puis vers le fond.
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.paperCart.hero().x > 2010, null, { timeout: 10000 });
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowUp');
  await arrivedIn(page, 'rayon-2');
  const h = await hero(page);
  expect(h.x).toBe(2170);
  expect(h.z).toBeGreaterThanOrEqual(-150); // devant (le rayon 7 est devant le rayon 2) ; continue d'avancer tant que la touche reste tenue
  expect(h.z).toBeLessThan(0);
  // Vérifie que la marche continue sans arrêt brutal tant que la flèche reste enfoncée.
  await page.waitForTimeout(250);
  expect((await hero(page)).z).toBeGreaterThan(h.z + 20);
  await page.keyboard.up('ArrowUp');
  await page.screenshot({ path: `test-results/captures/a7-${info.project.name}-rayon2.png` });
  // Vers l'avant : retour au rayon 7, devant la même ouverture.
  await page.keyboard.down('ArrowDown');
  await arrivedIn(page, 'rayon-essai');
  await page.keyboard.up('ArrowDown');
  expect((await hero(page)).x).toBe(2030);
});

test('A7 : le passage central mène en face dans le rayon 2, et retour', async ({ page }) => {
  await page.evaluate(() => window.paperCart.useExit('vers-rayon2-a'));
  await arrivedIn(page, 'rayon-2');
  expect((await hero(page)).x).toBe(2170);
  await page.evaluate(() => window.paperCart.useExit('vers-rayon-a'));
  await arrivedIn(page, 'rayon-essai');
  const h = await hero(page);
  expect([h.x, h.z]).toEqual([2030, 220]);
});

test('A7 : le rayon 2 n’a plus de produit scannable provisoire (seul le carton ouvrable reste)', async ({ page }) => {
  await page.evaluate(() => window.paperCart.useExit('vers-rayon2-a'));
  await arrivedIn(page, 'rayon-2');
  expect(await page.evaluate(() => window.paperCart.products().length)).toBe(0);
});

test.skip('A7 : panier plein, on repose une carte du rayon 2 dans le rayon 7 : son produit prend la place du produit scanné', async ({ page }, info) => {
  // Séance 116 : rayon 2 vidé de ses produits scannables provisoires (demande de l'auteur) ;
  // à réactiver dès que le rayon 2 aura ses vrais produits. La logique d'échange entre lieux reste testée dans tests/unit/world.test.js.
  test.skip(info.project.name !== 'pc', 'clavier : PC');
  test.setTimeout(60_000);
  const scanState = () => page.evaluate(() => window.paperCart.scanState());
  await page.evaluate(() => {
    window.paperCart.set('carry.panier', 1);
    window.paperCart.markSaid('arrivee');
  });
  // Rayon 2 : scanner les œufs (x 1440, reach === 2).
  await page.evaluate(() => window.paperCart.useExit('vers-rayon2-a'));
  await arrivedIn(page, 'rayon-2');
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.paperCart.hero().z > 200);
  await page.keyboard.up('ArrowUp');
  await waitHeroStopped(page);
  await walkHorizontalUntil(page, 1440, (idx) => window.paperCart.scanState().reach === idx, 2);
  expect((await scanState()).reach).toBe(2);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await scanState()).active, { timeout: 12000 }).toBe(false);
  await expect(page.locator('.panier-count')).toHaveText('1/1');
  // Retour au rayon 7 : la bière (x 1358 dans le décor « en couleur », par défaut, reach === 4) ; le panier est plein → échanger la carte des œufs.
  await page.evaluate(() => window.paperCart.useExit('vers-rayon-a'));
  await arrivedIn(page, 'rayon-essai');
  const before = (await page.evaluate(() => window.paperCart.products())).length;
  await walkHorizontalUntil(page, 1358, (idx) => window.paperCart.scanState().reach === idx, 4);
  expect((await scanState()).reach).toBe(4);
  await page.keyboard.press('Enter');
  await page.locator('.confirm button', { hasText: 'Oui' }).click();
  await page.locator('.panier .card').first().click();
  await expect(page.locator('.panier')).toBeHidden();
  await expect.poll(async () => (await page.evaluate(() => window.paperCart.products())).length, { timeout: 12000 }).toBe(before + 1);
  const added = (await page.evaluate(() => window.paperCart.products())).at(-1);
  expect(added).toEqual({ id: 'oeufs', x: 1358, scanned: false }); // les œufs, à la place de la bière, prêts à scanner
  expect(await page.evaluate(() => window.paperCart.scene().products.items.filter((p) => p.visible).length)).toBeGreaterThan(0);
  await page.screenshot({ path: `test-results/captures/a7-${info.project.name}-echange.png` });
});

test('A7 : longer le fond du rayon 7 (ou le bord avant du rayon 2) devant les ouvertures ne fait pas changer de rayon', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'clavier : PC');
  test.setTimeout(40_000);
  // Rayon 7 : dépasser le mur biais gauche et le présentoir (x > 950), monter contre le fond, puis longer vers la droite.
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.paperCart.hero().x > 950);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.paperCart.hero().z > 250);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.paperCart.hero().x > 3400, null, { timeout: 15000 });
  await page.keyboard.up('ArrowRight');
  expect(await page.evaluate(() => window.paperCart.place())).toBe('rayon-essai');
  // Rayon 2 : contre le bord avant, tout le long vers la gauche.
  await page.evaluate(() => window.paperCart.useExit('vers-rayon2-a'));
  await arrivedIn(page, 'rayon-2');
  await page.keyboard.down('ArrowRight'); // d'abord hors du prolongement de l'ouverture
  await page.waitForFunction(() => window.paperCart.hero().x > 2400);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowDown');
  await page.waitForFunction(() => window.paperCart.hero().z < -165);
  await page.keyboard.up('ArrowDown');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.paperCart.hero().x < 1800, null, { timeout: 15000 });
  await page.keyboard.up('ArrowLeft');
  expect(await page.evaluate(() => window.paperCart.place())).toBe('rayon-2');
});

test('A7 au doigt : toucher l’ouverture du rayon de devant (en bas de l’écran) ramène au rayon 7', async ({ page }, info) => {
  test.skip(info.project.name !== 'telephone', 'au doigt');
  await page.evaluate(() => window.paperCart.useExit('vers-rayon2-a'));
  await arrivedIn(page, 'rayon-2');
  const vp = page.viewportSize();
  const pt = await page.evaluate(() => window.paperCart.worldToClient(2170, -190));
  await page.touchscreen.tap(pt.x, Math.min(vp.height - 4, pt.y));
  await arrivedIn(page, 'rayon-essai');
  expect((await hero(page)).x).toBe(2030);
  // Et dans l'autre sens : toucher l'ouverture de l'étagère du fond.
  const op = await page.evaluate(() => window.paperCart.worldToClient(2030, 500));
  await page.touchscreen.tap(op.x, op.y);
  await arrivedIn(page, 'rayon-2');
});
