// Aides partagées pour les tests Playwright E2E.

// Avertissement matériel/driver émis uniquement par Chromium headless sans carte graphique (CI)
// lorsqu'il recopie le framebuffer WebGL logiciel via ReadPixels — pas un bug du jeu.
const IGNORED_DRIVER_WARNING = /GL Driver Message.*GPU stall due to ReadPixels/;

export function watchConsole(page, errors) {
  page.on('console', (m) => {
    const type = m.type();
    if (type !== 'error' && type !== 'warning') return;
    const text = m.text();
    if (type === 'warning' && IGNORED_DRIVER_WARNING.test(text)) return;
    errors.push(`${type}: ${text}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
}

// Double toucher fiable même à ~11 i/s (CI sans GPU) : deux `page.touchscreen.tap()` séquentiels
// subissent 350–1 100 ms de latence IPC/compositeur entre les deux taps (au-delà de doubleTapTime = 350 ms).
// Ici on envoie deux vrais touchers Chromium via CDP avec un écart explicite (80 ms par défaut),
// qui traversent la vraie chaîne Touch → PointerEvent → src/input/pointer.js.
export async function doubleTap(page, x, y, gapMs = 80) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const t0 = Date.now() / 1000;
    const gap = gapMs / 1000;
    await Promise.all([
      cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }], timestamp: t0 }),
      cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + 0.02 }),
      cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 2 }], timestamp: t0 + gap }),
      cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + gap + 0.02 }),
    ]);
  } finally {
    await cdp.detach().catch(() => {});
  }
}

// Attendre N secondes de temps de jeu simulé (stepper.time), indépendamment de la cadence d'affichage.
export async function waitGameTime(page, seconds, { timeout = 20_000 } = {}) {
  const start = await page.evaluate(() => window.paperCart.time());
  await page.waitForFunction((goal) => window.paperCart.time() >= goal, start + seconds, { timeout });
}

// Attendre l'arrêt complet du héros (deux images consécutives sans déplacement), sans délai fixe.
export async function waitHeroStopped(page, { timeout = 5000 } = {}) {
  await page.evaluate(() => { window.__pwPrevPos = null; });
  await page.waitForFunction(() => {
    const { x, z } = window.paperCart.hero();
    const prev = window.__pwPrevPos;
    window.__pwPrevPos = { x, z };
    return Boolean(prev && Math.abs(prev.x - x) < 0.1 && Math.abs(prev.z - z) < 0.1);
  }, null, { timeout });
}

// Marcher horizontalement au clavier (ArrowLeft/ArrowRight) jusqu'à ce que checkFn(arg) soit vrai À L'ARRÊT.
// Corrige automatiquement un dépassement dû à la latence IPC sous charge CPU.
export async function walkHorizontalUntil(page, targetX, checkFn, arg, { margin = 45, maxTries = 6, timeout = 12_000 } = {}) {
  for (let tries = 0; tries < maxTries; tries++) {
    if (await page.evaluate(checkFn, arg)) return;
    const h = await page.evaluate(() => window.paperCart.hero());
    const right = h.x < targetX;
    const key = right ? 'ArrowRight' : 'ArrowLeft';
    const stopX = right
      ? (h.x < targetX - margin ? targetX - margin : targetX)
      : (h.x > targetX + margin ? targetX + margin : targetX);
    await page.keyboard.down(key);
    await page
      .waitForFunction(
        ({ tx, goRight }) => {
          const x = window.paperCart.hero().x;
          return goRight ? x >= tx : x <= tx;
        },
        { tx: stopX, goRight: right },
        { timeout },
      )
      .catch(async (e) => {
        // Diagnostic (CI, séance 122) : où le héros s'est arrêté, pour savoir ce qui le bloque.
        const at = await page.evaluate(() => window.paperCart.hero()).catch(() => null);
        throw new Error(`${e.message} — héros bloqué avant x = ${stopX} : ${JSON.stringify(at)}`);
      });
    await page.keyboard.up(key);
    await waitHeroStopped(page);
    if (await page.evaluate(checkFn, arg)) return;
  }
}
