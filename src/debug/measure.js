// Outils de mesure (diagnostic seulement) : diagnostic DBG (F3), diagnostic automatique,
// et parcours par lieu minimal réservé au test automatique des comptages (tests/e2e/comptages.spec.js).
// Ils ne changent rien au jeu normal (docs/ARCHITECTURE.md §7).

import { config, overrides } from '../config.js';
import { assetStats } from '../scene/assets.js';
import { stepWalker } from '../core/movement.js';
import { createBench, stepBench, placeAtStart } from '../core/bench.js';
import { placeWalkRoute } from '../core/autodiag.js';
import { createDiagnostic } from '../ui/diagnostic.js';
import { createAutodiagController } from './autodiag.js';

const NO_INPUT = { moveX: 0, moveZ: 0 };

export function createMeasureTools(ui, game) {
  const { sm, stepper, hud } = game;
  const slowest = () => [...assetStats.perImage].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, ms]) => `${n} ${ms} ms`).join(', ');

  const diag = createDiagnostic(ui, () => ({
    version: game.version,
    state: sm.get(),
    place: game.placeNote(),
    renderLine: game.renderLine(),
    images: assetStats.images,
    pixels: assetStats.pixels,
    loadMs: assetStats.loadMs,
    slowest: slowest(),
    audio: game.audioInfo(),
    gamepad: game.gamepad(),
    overrides: overrides(),
    errors: game.errors,
  }));

  const autodiag = createAutodiagController(ui, game);

  // ---------- Parcours d'un seul lieu (sans interface, réservé à tests/e2e/comptages.spec.js) ----------
  let bench = null;
  let lastBenchReport = '';

  function startBench(passes = 1, warmup = 0) {
    if (!sm.is('menu')) return;
    lastBenchReport = '';
    bench = createBench(placeWalkRoute(game.place()), passes, warmup);
    placeAtStart(bench, game.walker());
    game.resetCamera();
    game.marker().hide();
    hud.playerMoved();
    sm.go('bench');
  }

  function endBench(status) {
    if (!bench) return;
    lastBenchReport = `Parcours comptages (${game.place().id}) · Résultat : ${status}`;
    bench = null;
    sm.go('play');
  }

  function benchStep(dt) {
    const walker = game.walker();
    const n = stepper.advance(dt / 1000);
    for (let i = 0; i < n && bench.phase !== 'done'; i++) {
      stepBench(bench, walker, game.mask(), stepper.step);
      stepWalker(walker, NO_INPUT, game.mask(), config.walk, stepper.step);
    }
    game.render();
    if (bench.phase === 'done') endBench('terminé');
  }

  return {
    diag,
    launcher: autodiag.launcher,
    startBench,
    frame(dt) {
      if (bench) benchStep(dt);
    },
    cancel() {
      if (autodiag.active) autodiag.cancel();
      else if (bench) endBench('annulé');
    },
    interrupted() {
      if (autodiag.active) autodiag.interrupted();
      if (sm.is('bench')) endBench('interrompu');
    },
    autodiagActive: () => autodiag.active,
    startAutodiag: (mode = 'complet') => autodiag.start(mode, false),
    showAutodiagReady: (profile) => autodiag.showReady(profile),
    stepAutodiag: (dt) => autodiag.stepLogic(dt),
    stepAutodiagOverlay: (dt) => autodiag.stepOverlay(dt),
    onTransitionFrame: (dt) => autodiag.recordTransitionFrame(dt),
    onPlayFrame: (dt, jsMs) => autodiag.recordPlayFrame(dt, jsMs),
    autodiagReport: () => autodiag.report(),
    benchReport: () => lastBenchReport,
  };
}
