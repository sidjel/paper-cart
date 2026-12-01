import { test, expect } from '@playwright/test';
import { watchConsole } from './helpers.js';

// Diagnostic automatique (mode court) : vérifie uniquement lancement → parcours 3 lieux/actions →
// rapport court complet → 0 erreur console → aucune écriture durable dans localStorage.
// Les temps mesurés en navigateur headless sans carte graphique ne décident jamais rien.

test('diagnostic auto (mode court) : lancement, fin, rapport complet, localStorage intact et zéro erreur', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'vérifié une fois, en taille PC');
  test.setTimeout(120_000);

  const errors = [];
  watchConsole(page, errors);

  await page.goto('./');
  await page.waitForFunction(() => window.paperCart?.state() === 'title');
  await page.evaluate(() => window.paperCart.startGame());
  await page.waitForFunction(() => window.paperCart?.state() === 'play');

  // Vérifier la présence du bloc Diagnostic auto dans ⚙ → Diagnostic.
  await page.keyboard.press('F2');
  await page.waitForFunction(() => window.paperCart?.state() === 'menu');
  await page.getByRole('tab', { name: 'Diagnostic' }).click();
  await expect(page.locator('[data-action="autodiag-start"]')).toBeVisible();

  // Geste utilisateur pour démarrer l'audio + cliché localStorage juste avant le lancement.
  const lsBefore = await page.evaluate(() => JSON.stringify(localStorage));

  await page.evaluate(() => window.paperCart.startAutodiag('court'));
  await page.waitForFunction(() => Boolean(window.paperCart?.autodiagReport()), null, { timeout: 90_000 });

  const report = await page.evaluate(() => window.paperCart.autodiagReport());
  const active = await page.evaluate(() => window.paperCart.autodiagActive());
  const lsAfter = await page.evaluate(() => JSON.stringify(localStorage));

  expect(active).toBe(false);
  expect(lsAfter).toBe(lsBefore);
  expect(report).toContain('Paper Cart — Diagnostic auto (court) · terminé');
  expect(report).toContain('rendu réel ');
  expect(report).toContain('Transitions    : 4');
  expect(report).toContain('Mémoire (A/R)');
  expect(report).toContain('Sons libérés');
  expect(report).toContain('Erreurs console: 0 → OK');
  await expect(page.getByRole('dialog', { name: 'Rapport du diagnostic automatique' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Recharger la partie' })).toBeVisible();
  expect(errors).toEqual([]);
});
