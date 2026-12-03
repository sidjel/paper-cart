import { test, expect } from '@playwright/test';
import { waitGameTime } from './helpers.js';

// Salle de test libre (séance 109, demande de l'auteur, pour faire des captures) : la mamie à la place du héros,
// arrêt sur image, temps ralenti jusqu'à ×0,05, fond uni au choix.

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('./?lieu=salle-test');
  await page.waitForFunction(() => window.paperCart?.state() === 'title');
  await page.evaluate(() => window.paperCart.startGame());
  await page.waitForFunction(() => window.paperCart?.state() === 'play');
});
test.afterEach(() => expect(errors).toEqual([]));

const btn = (page, start) => page.locator('.treadmill-btn', { hasText: new RegExp(`^${start}`) });
const mamie = (page) => page.evaluate(() => window.paperCart.mamie());
// Laisse passer n images affichées et renvoie [temps réel écoulé (s), temps du jeu écoulé (s)].
const frames = (page, n) =>
  page.evaluate(
    (count) =>
      new Promise((done) => {
        const r0 = performance.now();
        const g0 = window.paperCart.time();
        let i = 0;
        const f = () => (++i >= count ? done([(performance.now() - r0) / 1000, window.paperCart.time() - g0]) : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    n,
  );

test('studio : la mamie à la place du héros, qui marche sur place et se retourne', async ({ page }) => {
  expect((await mamie(page)).shown).toBe(false); // cachée tant qu'on ne la choisit pas
  await btn(page, 'Personnage').click();
  await btn(page, 'Marche').click();
  await page.locator('.treadmill-dir[title="Direction E"]').click();
  await waitGameTime(page, 0.6);
  const a = await mamie(page);
  expect(a.shown).toBe(true);
  expect(a.mode).toBe('walk');
  await waitGameTime(page, 0.3);
  expect((await mamie(page)).frame).not.toBe(a.frame); // ses jambes bougent
  await page.locator('.treadmill-dir[title="Direction N"]').click();
  await page.waitForFunction(() => window.paperCart.mamie().turning, null, { timeout: 5000 });
  await page.waitForFunction(() => !window.paperCart.mamie().turning, null, { timeout: 5000 });
  expect((await mamie(page)).view).toBe('back');
});

test('studio : arrêt sur image, temps ralenti, fond uni', async ({ page }) => {
  await btn(page, 'Personnage').click();
  await btn(page, 'Marche').click();
  await btn(page, 'Arrêt').click();
  expect((await frames(page, 20))[1]).toBe(0); // le temps du jeu est figé
  await btn(page, 'Arrêt').click();
  for (let i = 0; i < 4; i++) await btn(page, 'Temps').click();
  await expect(btn(page, 'Temps')).toHaveText('Temps ×0,05');
  const [real, game] = await frames(page, 90);
  expect(game).toBeGreaterThan(0);
  expect(game).toBeLessThan(real * 0.05 + 0.05); // 20 fois plus lent (à un pas de jeu près)
  await btn(page, 'Fond').click();
  await expect(btn(page, 'Fond')).toHaveText('Fond : noir');
  await btn(page, '▴').click(); // barre repliée pour la capture
  await expect(btn(page, 'Personnage')).toBeHidden();
});
