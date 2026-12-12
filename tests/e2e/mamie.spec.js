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
    window.paperCart.markSaid('arrivee');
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

// Helper E2E : guide le héros au clavier jusqu'à portée de parole de la mamie (allée libre z ≈ 50 pour contourner les présentoirs bleus).
// Il ne rend la main que dans une position STABLE (séance 118, Leçon §15) : bouton « Parler » affiché, héros arrêté
// (touches lâchées depuis au moins une mesure) et héros bien à l'intérieur de la portée, pas au bord. Sinon, entre la
// mesure et l'appui sur Entrée, le héros encore lancé entrait dans la portée d'un produit (« Scanner ») ou la mamie,
// qui marche, sortait de portée (bouton caché) : Entrée faisait alors, à juste titre, autre chose que parler.
// Si elle fait sa pause derrière un présentoir garni (n° 2, x ≈ 2600–3000), aucune place n'est à portée d'elle sans
// l'être aussi des produits (« Scanner » passe avant « Parler ») : on attend dans l'allée qu'elle s'en aille.
const TALK_RANGE = 210; // config.mamie.talkRange (src/config.js)
const TALK_DEPTH = Math.max(40, TALK_RANGE * 0.72); // portée en profondeur (src/core/mamieTalk.js)
const TALK_MARGIN = 0.81; // (distance / portée)² ≤ 0,81 : au moins 10 % de marge (≥ 15 px), soit ≥ 0,24 s de marche de la mamie
// touch : au doigt (téléphone), le héros va au point touché ; même règle de main rendue dans une position stable
// (séance 120 : l'ancienne approche au doigt rendait la main au 1er « Parler », 1 échec sur 30).
async function walkNearMamie(page, touch = false) {
  const vp = page.viewportSize();
  const held = new Set();
  const hold = async (keys) => {
    for (const k of held) if (!keys.includes(k)) { await page.keyboard.up(k); held.delete(k); }
    for (const k of keys) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
  };
  let last = null;
  let zCap = 125; // devant l'étagère : assez près pour la marge de parole, hors de portée des produits (baissé si un produit prend la main)
  let avoidX = null; // elle se tient là où les produits passent avant elle : attendre qu'elle s'éloigne de cet endroit
  try {
    for (let i = 0; i < 400; i++) {
      const { label, h, m } = await page.evaluate(() => {
        const b = document.querySelector('.scan-button');
        return {
          label: b?.classList.contains('visible') ? (b.textContent ?? '') : '',
          h: window.paperCart.hero(),
          m: window.paperCart.mamie(),
        };
      });
      const parler = /Parler/i.test(label);
      const nx = (h.x - m.x) / TALK_RANGE;
      const nz = (h.z - m.z) / TALK_DEPTH;
      const inside = nx * nx + nz * nz <= TALK_MARGIN;
      const still = held.size === 0 && last && last.x === h.x && last.z === h.z;
      last = h;
      if (parler && inside && still) return true;
      const farX = Math.abs(m.x - h.x) > 130;
      if (avoidX !== null && Math.abs(m.x - avoidX) > 150) {
        avoidX = null; // elle est partie ailleurs : nouvelle approche
        zCap = 125;
      }
      if (farX && avoidX === null) zCap = 125; // nouvelle approche : on repart de la place habituelle
      // Un produit (ou le présentoir) passe avant la mamie : se placer un peu plus loin de l'étagère, sinon attendre.
      else if (!farX && avoidX === null && /Scanner|Prendre|Ouvrir/i.test(label)) {
        if (zCap > 95) zCap -= 8;
        else avoidX = m.x;
      }
      const waiting = avoidX !== null;
      // Tant qu'on est loin en X (ou qu'on attend), rester dans l'allée dégagée (z ≈ 50, devant les présentoirs bleus
      // z = 110..170) ; une fois aligné en X, se placer juste devant elle.
      const tz = farX || waiting ? 50 : Math.min(zCap, m.z - 25);
      const tolX = farX ? 65 : 30;
      const tolZ = farX ? 22 : 10;
      const keys = [];
      if (!(parler && inside)) {
        if (waiting) { /* immobile en x : on attend qu'elle s'en aille */ }
        else if (m.x - h.x > tolX) keys.push('ArrowRight');
        else if (h.x - m.x > tolX) keys.push('ArrowLeft');
        if (tz - h.z > tolZ) keys.push('ArrowUp');
        else if (h.z - tz > tolZ) keys.push('ArrowDown');
      }
      if (touch) {
        // Au doigt : toucher le sol à la place visée (à côté d'elle, pas sur elle), puis le laisser marcher.
        if (keys.length) {
          const side = h.x <= m.x ? -1 : 1;
          const gx = waiting ? h.x : farX ? m.x : m.x + side * 60;
          const pt = await page.evaluate(([x, z]) => window.paperCart.worldToClient(x, z), [gx, tz]);
          await page.touchscreen.tap(Math.max(120, Math.min(vp.width - 150, pt.x)), Math.max(80, Math.min(vp.height - 90, pt.y)));
          // Deux touchers proches à moins de 0,35 s (config.input.doubleTapTime) font un double toucher : parler à la mamie
          // ou scanner un produit à la place de marcher. On laisse passer ce délai avant le toucher suivant (le temps du jeu
          // n'avance jamais plus vite que l'horloge : 0,45 s de jeu, c'est au moins 0,45 s réelles).
        }
        await waitGameTime(page, farX ? 0.5 : 0.45);
      } else if (farX) {
        await hold(keys);
        await waitGameTime(page, 0.25);
      } else {
        // Près d'elle : petits pas (touches appuyées un court instant puis lâchées), pour ne pas dépasser la place visée.
        await hold(keys);
        if (keys.length) await waitGameTime(page, 0.04);
        await hold([]);
        await waitGameTime(page, 0.06);
      }
    }
    return false;
  } finally {
    await hold([]);
  }
}

test('discussion complète avec la mamie au clavier : arrêt, retournement, choix, haut-parleur et reprise (séance 118)', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'au clavier, sur PC');
  test.setTimeout(90_000); // l'approche peut attendre la fin d'une pause de la mamie derrière un présentoir
  expect(await walkNearMamie(page)).toBe(true);

  // Déclenche la 1re discussion avec Entrée.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().voice === 'mamie', null, { timeout: 5000 });
  await expect(page.locator('.hero-bubble.mamie.visible')).toBeVisible();

  // La mamie s'est arrêtée en mode 'talk' et ne marche plus.
  const talking = await mamie(page);
  expect(talking.mode).toBe('talk');
  expect(talking.met).toBe(true);

  // Affiche tout le texte (Entrée) puis attend les 2 choix de réponse.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().waiting === true, null, { timeout: 5000 });
  await expect(page.locator('.hero-choices.ready .hero-choice')).toHaveCount(2);

  // Choisit la 1re réponse au clavier → la mamie répond.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().voice === 'mamie' && !window.paperCart.narrator().waiting, null, { timeout: 5000 });
  const replyText = await page.evaluate(() => window.paperCart.narrator().text);
  expect(replyText).toContain('étagères vides');

  // Ferme la réponse de la mamie (2 fois Entrée : finir l'écriture puis fermer).
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().voice !== 'mamie', null, { timeout: 5000 });

  // Le haut-parleur réagit une fois juste après la 1re discussion (choix 2A).
  await page.waitForFunction(
    () => window.paperCart.narrator().voice === 'narrateur' && window.paperCart.narrator().text.includes('conjoint'),
    null,
    { timeout: 10000 },
  );

  // Historique des dialogues : la mamie, la réponse du joueur et le haut-parleur y figurent.
  const log = await page.evaluate(() => window.paperCart.journal());
  expect(log.some((l) => l.startsWith('mamie:'))).toBe(true);
  expect(log.some((l) => l.startsWith('epaisseur:'))).toBe(true);
  expect(log.some((l) => l.startsWith('narrateur:'))).toBe(true);

  // La mamie quitte le mode 'talk' et reprend sa promenade.
  await page.waitForFunction(() => window.paperCart.mamie().mode === 'walk', null, { timeout: 15000 });
});

test('avec le chariot poussé : on peut lui parler sans le lâcher et elle le remarque (choix 3A)', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'au clavier, sur PC');
  test.setTimeout(90_000); // deux approches, qui peuvent attendre la fin d'une pause de la mamie derrière un présentoir
  await page.goto('./?depart=chariot');
  await page.waitForFunction(() => window.paperCart?.state() === 'play', null, { timeout: 15000 });
  await page.evaluate(() => window.paperCart.markSaid('rencontre'));

  expect(await page.evaluate(() => window.paperCart.chariot().pushed)).toBe(true);
  expect(await walkNearMamie(page)).toBe(true);

  // 1re rencontre (avec le chariot toujours poussé).
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().voice === 'mamie', null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().waiting === true, null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().voice === 'mamie' && !window.paperCart.narrator().waiting, null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().voice !== 'mamie', null, { timeout: 5000 });

  // 2e discussion : remarque dédiée au chariot, qui est resté poussé tout du long.
  expect(await walkNearMamie(page)).toBe(true);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.paperCart.narrator().voice === 'mamie', null, { timeout: 5000 });
  const text = await page.evaluate(() => window.paperCart.narrator().text);
  expect(text).toContain('chariot');
  expect(await page.evaluate(() => window.paperCart.mamie().chariotSaid)).toBe(true);
  expect(await page.evaluate(() => window.paperCart.chariot().pushed)).toBe(true);
});

test('téléphone : bouton « Parler » (≥ 44 px) et choix au doigt fonctionnent', async ({ page }, info) => {
  test.skip(info.project.name !== 'telephone', 'téléphone simulé');
  test.setTimeout(90_000); // l'approche peut attendre la fin d'une pause de la mamie derrière un présentoir
  // Approche au doigt jusqu'à une place stable où « Parler » est affiché (même règle que l'aide au clavier).
  expect(await walkNearMamie(page, true)).toBe(true);
  const btn = page.locator('.scan-button');
  await expect(btn).toHaveClass(/visible/);
  await expect(btn).toContainText('Parler');
  const box = await btn.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);

  await btn.tap();
  await page.waitForFunction(() => window.paperCart.narrator().voice === 'mamie', null, { timeout: 5000 });
  await page.locator('.hero-bubble').tap();
  await page.waitForFunction(() => window.paperCart.narrator().waiting === true, null, { timeout: 5000 });
  await page.locator('.hero-choice').nth(1).tap();
  await page.waitForFunction(() => window.paperCart.narrator().voice === 'mamie' && !window.paperCart.narrator().waiting, null, { timeout: 5000 });
  const reply = await page.evaluate(() => window.paperCart.narrator().text);
  expect(reply).toContain('verrières');
});
