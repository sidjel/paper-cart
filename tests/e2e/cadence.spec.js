// Même marche dans toutes les directions (demande de l'auteur, séance 118) : le héros avance à la même vitesse
// et fait le même nombre de pas par seconde, qu'il aille à gauche, à droite, vers le fond, vers l'avant ou en diagonale.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { waitGameTime, waitHeroStopped } from './helpers.js';

const hero = JSON.parse(readFileSync('src/data/characters/heros-test.json', 'utf8'));
// Distance d'un cycle de marche (2 pas) dans chaque vue : pas × nombre d'images.
const cycleOf = (view) => hero.views[view].walk.stride * hero.views[view].walk.frames.length;
const VIEW = { S: 'S', N: 'N', E: 'E', W: 'E', NE: 'NE', NW: 'NE', SE: 'SE', SW: 'SE' };
const KEYS = {
  E: ['ArrowRight'], W: ['ArrowLeft'], N: ['ArrowUp'], S: ['ArrowDown'],
  NE: ['ArrowUp', 'ArrowRight'], NW: ['ArrowUp', 'ArrowLeft'], SE: ['ArrowDown', 'ArrowRight'], SW: ['ArrowDown', 'ArrowLeft'],
};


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

async function walk(page, dir, seconds) {
  for (const k of KEYS[dir]) await page.keyboard.down(k);
  await waitGameTime(page, 0.25); // lancé (accélération finie)
  const a = await page.evaluate(() => ({ t: window.paperCart.time(), h: window.paperCart.hero() }));
  await waitGameTime(page, seconds);
  const b = await page.evaluate(() => ({ t: window.paperCart.time(), h: window.paperCart.hero() }));
  for (const k of KEYS[dir]) await page.keyboard.up(k);
  await waitHeroStopped(page);
  return { dir: b.h.dir, speed: (b.h.distance - a.h.distance) / (b.t - a.t) };
}

test('le héros fait le même nombre de pas par seconde dans les 8 directions', async ({ page }, info) => {
  test.setTimeout(60_000); // 8 marches mesurées : plus de 30 s quand la machine est chargée (série complète)
  const rows = [];
  for (const dir of Object.keys(KEYS)) {
    // Salle d'essai immense et vide : aucun mur ne freine la mesure.
    const r = await walk(page, dir, 0.35);
    const steps = (2 * r.speed) / cycleOf(VIEW[dir]); // pas par seconde
    rows.push({ dir, vue: VIEW[dir], vitesse: Math.round(r.speed), pasParSeconde: Number(steps.toFixed(2)) });
  }
  info.annotations.push({ type: 'cadence', description: JSON.stringify(rows) });
  console.log(rows);
  const s = rows.map((r) => r.pasParSeconde);
  expect(Math.max(...s) / Math.min(...s)).toBeLessThan(1.03);
});
