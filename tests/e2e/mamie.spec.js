import { test, expect } from '@playwright/test';
import { waitGameTime } from './helpers.js';

// Mamie qui flâne dans le rayon 1 (séance 107) : elle commence en pause de dos devant l'étagère, puis se
// promène (logique détaillée et testée dans tests/unit/wanderer.test.js). Ici : elle est bien dans le jeu,
// elle bouge, ses images changent, et elle passe derrière ou devant le héros selon la profondeur.
// MAMIE_SHOTS=<dossier> : enregistre quelques captures pour une vérification à l'œil.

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

const mamie = (page) => page.evaluate(() => window.paperCart.mamie());

test('la mamie du rayon 1 commence en pause de dos, puis se promène en changeant d’image', async ({ page }, info) => {
  const start = await mamie(page);
  expect(start).not.toBeNull();
  expect(start.view).toBe('back');
  const shots = process.env.MAMIE_SHOTS;
  // Le héros va vers elle (la caméra le suit), pour la voir à l'écran.
  if (info.project.name === 'pc') {
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => window.paperCart.hero().x > 1350, null, { timeout: 10000 });
    await page.keyboard.up('ArrowRight');
  }
  await page.waitForFunction(() => window.paperCart.mamie().mode === 'walk', null, { timeout: 15000 });
  const frames = new Set();
  const views = new Set();
  let moved = 0;
  let last = await mamie(page);
  for (let i = 0; i < 16; i++) {
    await waitGameTime(page, 0.4);
    const m = await mamie(page);
    frames.add(m.frame);
    views.add(m.view);
    moved += Math.hypot(m.x - last.x, m.z - last.z);
    last = m;
    if (shots && info.project.name === 'pc' && i % 4 === 0) await page.screenshot({ path: `${shots}/mamie-${i}.png` });
  }
  expect(moved).toBeGreaterThan(20); // elle a marché
  expect(frames.size).toBeGreaterThan(3); // ses images de marche défilent
});

test('la mamie passe devant le héros quand elle est plus près, derrière sinon', async ({ page }) => {
  const levels = await page.evaluate(() => {
    const m = window.paperCart.mamie();
    const h = window.paperCart.hero();
    return { mz: m.z, ml: m.level, hz: h.z, hl: window.paperCart.levels().hero };
  });
  // Au départ, elle est au pied de l'étagère (plus loin que le héros) : derrière lui.
  expect(levels.mz).toBeGreaterThan(levels.hz);
  expect(levels.ml).toBeLessThan(levels.hl);
});

test('le héros ne traverse pas la mamie : il la contourne (choix 2B) ; elle a son ombre au sol (1A)', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'au clavier, sur PC');
  const m0 = await mamie(page);
  expect(m0.shadow).toBe(true);
  // Le héros fonce vers elle au clavier pendant quelques secondes de jeu, en la visant sans cesse.
  let minGap = Infinity;
  const held = new Set();
  const hold = async (keys) => {
    for (const k of held) if (!keys.includes(k)) { await page.keyboard.up(k); held.delete(k); }
    for (const k of keys) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
  };
  for (let i = 0; i < 40; i++) {
    const { h, m } = await page.evaluate(() => ({ h: window.paperCart.hero(), m: window.paperCart.mamie() }));
    if (Number.isFinite(m.gap)) minGap = Math.min(minGap, m.gap);
    const keys = [];
    if (m.x - h.x > 8) keys.push('ArrowRight');
    else if (h.x - m.x > 8) keys.push('ArrowLeft');
    if (m.z - h.z > 4) keys.push('ArrowUp');
    else if (h.z - m.z > 4) keys.push('ArrowDown');
    await hold(keys);
    await waitGameTime(page, 0.25);
  }
  await hold([]);
  expect(minGap).toBeGreaterThan(0.97); // jamais dans son empreinte (au bord, à l'arrondi près)
  expect(minGap).toBeLessThan(1.6); // il est bien venu la toucher
});

test('la mamie se retourne lentement, sur place, puis repart (séance 109)', async ({ page }) => {
  await page.waitForFunction(() => window.paperCart.mamie().turning, null, { timeout: 30_000 });
  const a = await mamie(page);
  await waitGameTime(page, 0.15);
  const b = await mamie(page);
  if (b.turning) {
    expect(b.x).toBe(a.x); // elle ne glisse pas pendant qu'elle se retourne
    expect(b.z).toBe(a.z);
  }
  // Elle se retourne plus lentement que le héros (0,18 s) : encore en train de tourner un peu plus tard.
  expect(a.turnP).toBeLessThan(0.5);
  await waitGameTime(page, 1);
  expect((await mamie(page)).turning).toBe(false);
});

test('la mamie n’apparaît pas au même endroit lorsqu’on revient dans le rayon 1 (accueil ou rayon 2)', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'PC seulement');
  const first = await mamie(page);
  // Sortie vers l'accueil puis retour au rayon 1.
  expect(await page.evaluate(() => window.paperCart.useExit('vers-accueil'))).toBe(true);
  await page.waitForFunction(() => window.paperCart.state() === 'play' && window.paperCart.place() === 'accueil', null, { timeout: 15000 });
  expect(await page.evaluate(() => window.paperCart.useExit())).toBe(true);
  await page.waitForFunction(() => window.paperCart.state() === 'play' && window.paperCart.place() === 'rayon-essai', null, { timeout: 15000 });
  const fromAccueil = await mamie(page);
  expect(Math.hypot(fromAccueil.x - first.x, fromAccueil.z - first.z)).toBeGreaterThan(150);
  // Sortie vers le rayon 2 puis retour par l'arche centrale.
  expect(await page.evaluate(() => window.paperCart.useExit('vers-rayon2-a'))).toBe(true);
  await page.waitForFunction(() => window.paperCart.state() === 'play' && window.paperCart.place() === 'rayon-2', null, { timeout: 15000 });
  expect(await page.evaluate(() => window.paperCart.useExit())).toBe(true);
  await page.waitForFunction(() => window.paperCart.state() === 'play' && window.paperCart.place() === 'rayon-essai', null, { timeout: 15000 });
  const fromRayon2 = await mamie(page);
  expect(Math.hypot(fromRayon2.x - fromAccueil.x, fromRayon2.z - fromAccueil.z)).toBeGreaterThan(150);
});
