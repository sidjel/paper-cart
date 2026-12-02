import { describe, it, expect } from 'vitest';
import {
  AUTODIAG_PROFILES,
  defaultAutodiagProfile,
  activeVariantName,
  placeWalkRoute,
  buildAutodiagScenario,
  createAutodiagRun,
  currentAutodiagStep,
  advanceAutodiagStep,
  autodiagProgress,
  summarizeSamples,
  evaluateConditions,
  evaluateVerdict,
  formatAutodiagReport,
} from '../../src/core/autodiag.js';
import { config } from '../../src/config.js';
import { compileMask, isWalkable } from '../../src/core/walkmask.js';
import { createWalker, setPath, stepWalker } from '../../src/core/movement.js';
import { findPath } from '../../src/core/pathfinding.js';
import { directionFromVector, needsPaperFlip } from '../../src/core/direction.js';
import accueil from '../../src/data/places/accueil.json';
import rayonEssai from '../../src/data/places/rayon-essai.json';
import rayon2 from '../../src/data/places/rayon-2.json';

const PLACES = { accueil, 'rayon-essai': rayonEssai, 'rayon-2': rayon2 };
const MASKS = Object.fromEntries(Object.entries(PLACES).map(([id, pl]) => [id, compileMask(pl.walkMask)]));
const WALK_CFG = { maxSpeed: 520, acceleration: 10000, deceleration: 12000, depthFactor: 0.8, arrivalRadius: 4 };
const NO_INPUT = { moveX: 0, moveZ: 0 };

describe('autodiag : profils et scénario multi-lieux', () => {
  it('choisit Fin sur PC et Léger par défaut sur téléphone, et nomme les variantes d’essai ponctuelles', () => {
    expect(AUTODIAG_PROFILES).toEqual(['leger', 'normal', 'fin']);
    expect(defaultAutodiagProfile(false)).toBe('fin');
    expect(defaultAutodiagProfile(true)).toBe('leger');
    const sw = [{ id: 'a', label: 'sans-ombre' }, { id: 'b', label: 'sans-nuages' }];
    expect(activeVariantName(sw, [])).toBe('référence');
    expect(activeVariantName(sw, ['a'])).toBe('sans-ombre');
    expect(activeVariantName(sw, ['a', 'b'])).toBe('sans-ombre + sans-nuages');
  });

  it('chaque point de marche des JSON des lieux (complet, court et parcours comptages) est praticable, et chaque sortie existe', () => {
    for (const [id, pl] of Object.entries(PLACES)) {
      const r = placeWalkRoute(pl);
      expect(isWalkable(MASKS[id], ...r.start), `${id} start`).toBe(true);
      for (const s of r.route) if (s.to) expect(isWalkable(MASKS[id], ...s.to), `${id} route [${s.to}]`).toBe(true);
    }
    for (const mode of ['complet', 'court']) {
      const steps = buildAutodiagScenario(PLACES, mode, config.autodiag);
      for (const s of steps) {
        expect(PLACES[s.place], `lieu inconnu ${s.place}`).toBeDefined();
        if (s.type === 'walk') {
          expect(isWalkable(MASKS[s.place], s.to[0], s.to[1]), `${mode} ${s.place} ${s.label} [${s.to}]`).toBe(true);
        }
        if (s.type === 'exit') {
          const ex = PLACES[s.place].exits.items.find((e) => e.id === s.exitId);
          expect(ex, `sortie ${s.exitId} dans ${s.place}`).toBeDefined();
          expect(ex.to).toBe(s.toPlace);
        }
      }
    }
  });

  it('traverse les 3 lieux, les actions principales (hôtesse, scan, Panier, chariot) et les allers-retours mémoire', () => {
    const steps = buildAutodiagScenario(PLACES, 'complet', { warmup: 5, passes: 2, memoryLoops: 3 });
    const places = new Set(steps.map((s) => s.place));
    const types = new Set(steps.map((s) => s.type));
    expect([...places].sort()).toEqual(['accueil', 'rayon-2', 'rayon-essai']);
    for (const t of ['warmup', 'walk', 'hotesse', 'scan', 'panier', 'chariot', 'exit', 'memorySnap', 'settle']) {
      expect(types.has(t), `étape ${t}`).toBe(true);
    }
    expect(steps.filter((s) => s.type === 'exit').length).toBeGreaterThanOrEqual(8);
    // Le mode court reste beaucoup plus bref pour la CI tout en couvrant les 3 lieux et toutes les actions.
    const shortSteps = buildAutodiagScenario(PLACES, 'court', config.autodiag);
    expect(shortSteps.length).toBeLessThan(steps.length / 2);
    expect(new Set(shortSteps.map((s) => s.place)).size).toBe(3);
    expect(shortSteps.some((s) => s.type === 'scan')).toBe(true);
    expect(shortSteps.some((s) => s.type === 'panier')).toBe(true);
    expect(shortSteps.some((s) => s.type === 'chariot')).toBe(true);
    expect(shortSteps.some((s) => s.type === 'hotesse')).toBe(true);
  });

  it('la marche en accueil couvre les 8 directions et déclenche plusieurs retournements papier', () => {
    const steps = buildAutodiagScenario(PLACES, 'complet', { warmup: 0, passes: 1, memoryLoops: 1 });
    const accueilWalks = steps.filter((s) => s.place === 'accueil' && s.type === 'walk');
    const w = createWalker(accueil.spawn[0], accueil.spawn[1]);
    const seenDirs = new Set();
    let prevDir = 'S';
    let flips = 0;

    for (const s of accueilWalks) {
      setPath(w, findPath(MASKS.accueil, w.x, w.z, s.to[0], s.to[1]));
      for (let i = 0; i < 600 && w.hasTarget; i++) {
        stepWalker(w, NO_INPUT, MASKS.accueil, WALK_CFG, 1 / 60);
        const d = directionFromVector(w.vx, w.vz, prevDir, false);
        if (Math.hypot(w.vx, w.vz) > 50) {
          seenDirs.add(d);
          if (needsPaperFlip(prevDir, d, false)) flips++;
          prevDir = d;
        }
      }
      expect(Math.hypot(w.x - s.to[0], w.z - s.to[1]), s.label).toBeLessThan(8);
    }
    expect([...seenDirs].sort()).toEqual(['E', 'N', 'NE', 'NW', 'S', 'SE', 'SW', 'W']);
    expect(flips).toBeGreaterThanOrEqual(3);
  });

  it('avance proprement du début à la fin avec suivi de progression', () => {
    const run = createAutodiagRun(PLACES, 'court', config.autodiag);
    expect(run.done).toBe(false);
    expect(autodiagProgress(run)).toBe(0);
    let count = 0;
    while (currentAutodiagStep(run)) {
      count++;
      advanceAutodiagStep(run);
    }
    expect(count).toBe(run.steps.length);
    expect(run.done).toBe(true);
    expect(run.status).toBe('terminé');
    expect(autodiagProgress(run)).toBe(1);
  });
});

describe('autodiag : statistiques, conditions téléphone, verdict et rapport', () => {
  it('calcule FPS, p95, images > 33 ms et calcul JS', () => {
    const frames = Array.from({ length: 100 }, (_, i) => (i === 99 ? 40 : 16.6));
    const js = Array.from({ length: 100 }, (_, i) => (i === 50 ? 6.5 : 1.5));
    const st = summarizeSamples(frames, js);
    expect(st.count).toBe(100);
    expect(st.over33).toBe(1);
    expect(st.over33Pct).toBeCloseTo(1, 2);
    expect(st.p95Ms).toBeCloseTo(16.6, 1);
    expect(st.worstMs).toBe(40);
    expect(st.jsWorstMs).toBe(6.5);
    expect(st.fps).toBeGreaterThan(58);
  });

  it('contrôle les conditions PC et téléphone (plein écran exigé sur les deux, batterie/charge/CPU sur téléphone)', () => {
    const t = config.autodiag;
    const okPhone = evaluateConditions(
      { isTouch: true, batteryPct: 82, charging: false, fullscreen: true, startSpeedMs: 14, endSpeedMs: 15 },
      t,
    );
    expect(okPhone.valid).toBe(true);
    expect(okPhone.status).toContain('OK');

    const badPhone = evaluateConditions(
      { isTouch: true, batteryPct: 40, charging: true, fullscreen: false, startSpeedMs: 14, endSpeedMs: 20 },
      t,
    );
    expect(badPhone.valid).toBe(false);
    expect(badPhone.status).toBe('mesure de comparaison seulement');
    expect(badPhone.issues.length).toBe(4);

    // Navigateur sans API batterie : n'invalide pas si plein écran et vitesse sont OK, mais le note.
    const noBatApi = evaluateConditions(
      { isTouch: true, batteryPct: null, charging: null, fullscreen: true, startSpeedMs: 14, endSpeedMs: 14.5 },
      t,
    );
    expect(noBatApi.valid).toBe(true);
    expect(noBatApi.notes[0]).toContain('batterie');

    // Sur PC, le plein écran est exigé (écran 4K de référence) ; sinon mesure de comparaison seulement.
    const pcOk = evaluateConditions(
      { isTouch: false, batteryPct: null, charging: null, fullscreen: true, startSpeedMs: 5, endSpeedMs: 5.2 },
      t,
    );
    expect(pcOk.valid).toBe(true);
    expect(pcOk.status).toContain('OK');

    const pcWindowed = evaluateConditions(
      { isTouch: false, batteryPct: null, charging: null, fullscreen: false, startSpeedMs: 5, endSpeedMs: 5.2 },
      t,
    );
    expect(pcWindowed.valid).toBe(false);
    expect(pcWindowed.status).toBe('mesure de comparaison seulement');
    expect(pcWindowed.issues).toContain('hors plein écran');
  });

  it('juge calcul JS sur p95 (pire pour info), mesure les transitions à part et génère un rapport court copiable', () => {
    const t = config.autodiag;
    // Un pic isolé de JS à 14 ms (> 8 ms) mais p95 à 2,1 ms : le verdict JS reste OK.
    const jsWithSpike = [...new Array(119).fill(2.1), 14.0];
    const good = summarizeSamples(new Array(120).fill(16.5), jsWithSpike);
    const heavy = summarizeSamples([...new Array(118).fill(17), 36, 38], new Array(120).fill(9.5));

    const resultOk = {
      status: 'terminé',
      meta: {
        mode: 'complet',
        version: '0.1.0 · abc1234',
        date: '01/12/2026 22:00:00',
        device: 'Chrome PC',
        screen: '1920×1080 ×2',
        renderSize: '3840×2160 px',
        renderer: 'PixiJS WebGL',
        profile: 'fin',
        variant: 'référence',
      },
      env: { isTouch: false, batteryPct: null, charging: null, fullscreen: true, startSpeedMs: 5.1, endSpeedMs: 5.2 },
      metrics: {
        global: good,
        byPlace: { accueil: good, 'rayon-essai': good, 'rayon-2': good },
        transitions: [
          { from: 'accueil', to: 'rayon-essai', loadMs: 112, frames: 20, over33: 1 },
          { from: 'rayon-essai', to: 'rayon-2', loadMs: 148, frames: 22, over33: 2 },
        ],
        memory: { startMb: 48, endMb: 50, jsDeltaMb: 2, imagesDelta: 0, renderTextures: 0 },
        audio: { started: true, sfxActive: 0, musicActive: 2, cut: 0, resumed: 0 },
        errors: [],
      },
    };
    const vOk = evaluateVerdict(resultOk.metrics, t);
    expect(vOk.checks.js).toBe(true); // p95 = 2,1 ms <= 8 ms malgré pire = 14 ms
    expect(vOk.checks.over33).toBe(true); // les 3 images > 33 ms des transitions ne contaminent pas la marche
    expect(vOk.allOk).toBe(true);
    expect(vOk.transitionSummary.over33).toBe(3);
    expect(vOk.worstTransition.to).toBe('rayon-2');

    const reportOk = formatAutodiagReport(resultOk, t);
    expect(reportOk.split('\n').length).toBeLessThanOrEqual(22);
    expect(reportOk).toContain('rendu réel 3840×2160 px');
    expect(reportOk).toContain('> 33 ms en transition : 3');
    expect(reportOk).toContain('Verdict : OK');
    expect(reportOk).not.toContain("Variante d'essai");

    // PC hors plein écran : rapport marqué mesure de comparaison seulement même si seuils OK.
    const reportWindowed = formatAutodiagReport({ ...resultOk, env: { ...resultOk.env, fullscreen: false } }, t);
    expect(reportWindowed).toContain('MESURE DE COMPARAISON SEULEMENT');

    // Cas dégradé (p95 JS > 8 ms, > 33 ms en jeu, son non libéré, erreur) + variante ponctuelle d'essai.
    const resultBad = {
      ...resultOk,
      meta: { ...resultOk.meta, profile: 'leger', variant: 'sans-ombre-test' },
      env: { isTouch: true, batteryPct: 35, charging: true, fullscreen: true, startSpeedMs: 15, endSpeedMs: 16 },
      metrics: {
        ...resultOk.metrics,
        global: heavy,
        byPlace: { accueil: good, 'rayon-essai': heavy, 'rayon-2': good },
        audio: { started: true, sfxActive: 2, musicActive: 1, cut: 0, resumed: 0 },
        errors: ['TypeError: test'],
      },
    };
    const vBad = evaluateVerdict(resultBad.metrics, t);
    expect(vBad.allOk).toBe(false);
    expect(vBad.worstPlace.id).toBe('rayon-essai');
    expect(vBad.failed).toEqual(expect.arrayContaining(['over33', 'js', 'audio', 'errors']));

    const reportBad = formatAutodiagReport(resultBad, t);
    expect(reportBad).toContain("Variante d'essai : sans-ombre-test");
    expect(reportBad).toContain('mesure de comparaison seulement');
    expect(reportBad).toContain('à revoir');

    // Seuil PC « pire chargement d'un lieu ≤ 1 s » : échoue sur PC au-delà de 1 000 ms, pas sur téléphone.
    const slowLoad = {
      ...resultOk.metrics,
      transitions: [{ from: 'rayon-essai', to: 'accueil', loadMs: 1250, frames: 20, over33: 3 }],
    };
    const vSlowPc = evaluateVerdict(slowLoad, t, { isTouch: false });
    expect(vSlowPc.checks.placeLoad).toBe(false);
    expect(vSlowPc.allOk).toBe(false);
    expect(vSlowPc.failed).toContain('placeLoad');
    const vSlowPhone = evaluateVerdict(slowLoad, t, { isTouch: true });
    expect(vSlowPhone.checks.placeLoad).toBe(true);
    expect(vSlowPhone.allOk).toBe(true);
  });
});
