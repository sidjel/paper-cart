// Pilote du diagnostic automatique en jeu (src/debug/autodiag.js).
// Pilote la vraie boucle de jeu (3 lieux, transitions, 8 directions, hôtesse, scan, Panier,
// chariot, boucle mémoire) sans rien enregistrer durablement (localStorage intact).
// Ne devient jamais une commande de jeu : lancé uniquement depuis ⚙ → Diagnostic ou E2E.

import { config } from '../config.js';
import {
  AUTODIAG_PROFILES,
  activeVariantName,
  createAutodiagRun,
  currentAutodiagStep,
  advanceAutodiagStep,
  autodiagProgress,
  summarizeSamples,
  formatAutodiagReport,
} from '../core/autodiag.js';
import { findPath } from '../core/pathfinding.js';
import { setPath, clearTarget } from '../core/movement.js';
import { assetStats } from '../scene/assets.js';
import { speedIndex } from '../ui/speedindex.js';
import { createAutodiagUi } from '../ui/autodiag.js';

// Interrupteurs d'essai ponctuels (GEMINI.md / .agents/skills/debogage/SKILL.md) :
// vide hors enquête. Pour isoler un bug visuel/sonore sur appareil réel, ajouter ici une entrée :
//   { id: 'sans-ombre', label: 'sans ombre', apply(game, on) { game.sprite().setShadowVisible(!on); } }
// La case apparaît dans ⚙ → Diagnostic, la variante s'affiche dans le bandeau et dans le rapport,
// puis tout est annulé automatiquement en fin de parcours.
const EXPERIMENT_SWITCHES = [];

const MAX_FRAMES = 60 * 60 * 10; // jusqu'à 10 min à 60 i/s (tableaux pré-alloués, zéro GC en jeu)
const PLACE_IDS = ['accueil', 'rayon-essai', 'rayon-2'];
const WALK_TIMEOUT = 18; // s : sécurité anti-blocage
const SCAN_TIMEOUT = 6;
const EXIT_TIMEOUT = 15;

function memoryMb() {
  const m = performance.memory;
  return m ? m.usedJSHeapSize / 1048576 : null;
}

function isFullscreen() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

async function readBattery() {
  try {
    if (typeof navigator.getBattery !== 'function') return { batteryPct: null, charging: null };
    const b = await navigator.getBattery();
    return { batteryPct: b.level * 100, charging: Boolean(b.charging) };
  } catch {
    return { batteryPct: null, charging: null };
  }
}

export function readAutodiagParams(search = location.search) {
  const params = new URLSearchParams(search);
  const profile = params.get('autodiag');
  if (!profile || !AUTODIAG_PROFILES.includes(profile)) return null;
  const mode = params.get('autodiagMode') === 'court' ? 'court' : 'complet';
  return { profile, mode };
}

export function cleanAutodiagUrl() {
  if (typeof history === 'undefined' || typeof location === 'undefined') return;
  const params = new URLSearchParams(location.search);
  if (!params.has('autodiag') && !params.has('autodiagMode')) return;
  params.delete('autodiag');
  params.delete('autodiagMode');
  const qs = params.toString();
  history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
}

export function createAutodiagController(uiRoot, game) {
  // Tableaux pré-alloués une seule fois au démarrage (aucune allocation par image en jeu).
  const frameBuf = new Float32Array(MAX_FRAMES);
  const jsBuf = new Float32Array(MAX_FRAMES);
  const placeBuf = new Uint8Array(MAX_FRAMES);

  let run = null;
  let active = false;
  let preparing = false;
  let finishing = false;
  let sampleCount = 0;
  let stepEntered = false;
  let postTransitionSkip = 0;
  let curTr = null;
  let transitions = [];
  let memStart = null;
  let memEnd = null;
  let envStart = null;
  let wakeLock = null;
  let capturedErrors = [];
  let origConsoleError = null;
  let startErrorLen = 0;
  let savedAsides = true;
  let savedDizzy = true;
  let activeSwitchIds = [];
  let activeVariant = 'référence';
  let renderSizeSample = '';
  let sawFullscreen = false;

  const ui = createAutodiagUi(uiRoot, {
    isTouch: game.isTouch,
    loadedProfile: game.startupProfile,
    switches: EXPERIMENT_SWITCHES,
    onStart(chosenProfile, switchIds = []) {
      if (chosenProfile !== game.startupProfile) {
        // Rechargement propre dans le profil voulu (sans toucher à localStorage).
        const url = new URL(location.href);
        url.searchParams.delete('depart');
        url.searchParams.delete('lieu');
        url.searchParams.set('autodiag', chosenProfile);
        location.replace(url.href);
        return;
      }
      start('complet', true, switchIds);
    },
    onReadyStart() {
      start(game.autodiagRequested?.mode ?? 'complet', true, []);
    },
    onReadyCancel() {
      ui.hideReady();
    },
    onReload() {
      const url = new URL(location.href);
      url.searchParams.delete('autodiag');
      url.searchParams.delete('autodiagMode');
      location.replace(url.href);
    },
  });

  function installErrorTrap() {
    capturedErrors = [];
    startErrorLen = game.errors.length;
    origConsoleError = console.error;
    console.error = (...args) => {
      const msg = args.map((a) => (a instanceof Error ? a.message : String(a))).join(' ').slice(0, 180);
      if (capturedErrors.length < 10) capturedErrors.push(msg);
      origConsoleError.apply(console, args);
    };
  }

  function applySwitches(on) {
    for (const sw of EXPERIMENT_SWITCHES) {
      if (activeSwitchIds.includes(sw.id)) sw.apply?.(game, on);
    }
  }

  function restoreRuntime() {
    applySwitches(false);
    activeSwitchIds = [];
    activeVariant = 'référence';
    if (origConsoleError) {
      console.error = origConsoleError;
      origConsoleError = null;
    }
    config.narrator.asides = savedAsides;
    config.dizzy.enabled = savedDizzy;
  }

  function snapMemory() {
    const sc = game.rendererStats();
    return {
      mb: memoryMb(),
      images: assetStats.images,
      pixels: assetStats.pixels,
      renderTextures: sc.renderTextures,
    };
  }

  function sampleRenderSize() {
    const sc = game.rendererStats();
    renderSizeSample = `${sc.renderWidth}×${sc.renderHeight} px`;
    if (isFullscreen()) sawFullscreen = true;
  }

  async function start(mode = 'complet', requestFs = false, switchIds = []) {
    if (active || preparing || finishing) return;
    if (requestFs && !isFullscreen()) {
      game.enterFullscreen();
    }
    game.unlockAudio();

    // Fermeture éventuelle du panneau ⚙ ou du Panier pour revenir dans le jeu.
    if (game.sm.is('menu') || game.sm.is('panier') || game.sm.is('pause')) game.sm.go('play');
    if (game.sm.is('title')) game.startFromTitle();

    // Préparation mémoire (aucune écriture durable / localStorage).
    savedAsides = config.narrator.asides;
    savedDizzy = config.dizzy.enabled;
    config.narrator.asides = false;
    config.dizzy.enabled = false;
    activeSwitchIds = [...switchIds];
    activeVariant = activeVariantName(EXPERIMENT_SWITCHES, activeSwitchIds);
    installErrorTrap();

    preparing = true;
    active = true;
    finishing = false;
    sampleCount = 0;
    stepEntered = false;
    postTransitionSkip = 0;
    curTr = null;
    transitions = [];
    memStart = null;
    memEnd = null;
    sawFullscreen = isFullscreen();
    renderSizeSample = '';

    run = createAutodiagRun(game.places(), mode, config.autodiag);
    ui.begin(game.startupProfile, activeVariant);

    // Départ propre dans l'accueil (tous les lieux et actions reproductibles).
    await game.prepareSession();
    applySwitches(true);

    const bat = await readBattery();
    const startSpeedMs = mode === 'court' ? NaN : speedIndex();
    envStart = {
      isTouch: game.isTouch,
      batteryPct: bat.batteryPct,
      charging: bat.charging,
      startSpeedMs,
    };
    if (mode !== 'court') {
      try {
        wakeLock = await navigator.wakeLock?.request('screen');
      } catch {
        wakeLock = null;
      }
    }
    sampleRenderSize();
    preparing = false;
  }

  function buildByPlace() {
    const out = {};
    for (let pi = 0; pi < PLACE_IDS.length; pi++) {
      const f = [];
      const j = [];
      for (let i = 0; i < sampleCount; i++) {
        if (placeBuf[i] !== pi) continue;
        f.push(frameBuf[i]);
        j.push(jsBuf[i]);
      }
      out[PLACE_IDS[pi]] = summarizeSamples(f, j);
    }
    return out;
  }

  async function finish(status) {
    if (!active || finishing) return;
    finishing = true;
    preparing = false;
    active = false;
    if (game.sm.is('panier')) game.sm.go('play');
    clearTarget(game.walker());
    game.silenceVoices();

    const endFs = isFullscreen();
    sampleRenderSize();
    const endSpeedMs = run.mode === 'court' ? NaN : speedIndex();
    const batEnd = await readBattery();
    try {
      await wakeLock?.release();
    } catch {
      /* rien */
    }
    wakeLock = null;

    if (!memEnd) memEnd = snapMemory();
    const startSnap = memStart ?? memEnd;
    const jsDeltaMb =
      startSnap.mb !== null && memEnd.mb !== null ? memEnd.mb - startSnap.mb : null;

    const variantForReport = activeVariant;
    const newGameErrors = game.errors.slice(startErrorLen);
    const allErrors = [...newGameErrors, ...capturedErrors];
    restoreRuntime();

    const audio = game.audioCounters();
    const sc = game.rendererStats();
    const global = summarizeSamples(frameBuf.subarray(0, sampleCount), jsBuf.subarray(0, sampleCount));

    const env = {
      isTouch: game.isTouch,
      batteryPct: envStart?.batteryPct ?? batEnd.batteryPct,
      charging: Boolean(envStart?.charging) || Boolean(batEnd.charging),
      fullscreen: sawFullscreen && endFs,
      startSpeedMs: envStart?.startSpeedMs ?? NaN,
      endSpeedMs,
    };
    const result = {
      status,
      meta: {
        mode: run.mode,
        version: game.version,
        date: new Date().toLocaleString('fr-FR'),
        device: navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 90),
        screen: `${screen.width}×${screen.height} ×${window.devicePixelRatio.toFixed(2)}`,
        renderSize: renderSizeSample || `${sc.renderWidth}×${sc.renderHeight} px`,
        renderer: `PixiJS ${sc.renderer}`,
        profile: game.startupProfile,
        variant: variantForReport,
      },
      env,
      metrics: {
        global,
        byPlace: buildByPlace(),
        transitions,
        memory: {
          startMb: startSnap.mb,
          endMb: memEnd.mb,
          jsDeltaMb,
          imagesDelta: memEnd.images - startSnap.images,
          renderTextures: memEnd.renderTextures,
        },
        audio: {
          started: game.audioStarted(),
          sfxActive: audio.sfx,
          musicActive: audio.music,
          cut: audio.cut,
          resumed: audio.resumed,
        },
        errors: allErrors,
      },
    };
    const report = formatAutodiagReport(result, config.autodiag);
    ui.finish(report);
    run = null;
    finishing = false;
  }

  function next() {
    stepEntered = false;
    advanceAutodiagStep(run);
    if (run.done) finish('terminé');
  }

  function stepLogic(dt) {
    if (!active || preparing || !run || run.done) return;
    const step = currentAutodiagStep(run);
    if (!step) return;
    run.stepTime += dt;
    ui.progress(game.startupProfile, step.label, autodiagProgress(run), activeVariant);

    if (step.type === 'warmup') {
      if (!stepEntered) {
        stepEntered = true;
        clearTarget(game.walker());
      }
      if (run.stepTime >= step.duration) {
        sampleRenderSize();
        next();
      }
      return;
    }

    if (step.type === 'memorySnap') {
      const snap = snapMemory();
      if (step.kind === 'start') memStart = snap;
      else memEnd = snap;
      next();
      return;
    }

    if (step.type === 'walk') {
      const w = game.walker();
      if (!stepEntered) {
        stepEntered = true;
        setPath(w, findPath(game.mask(), w.x, w.z, step.to[0], step.to[1]));
      }
      if (!w.hasTarget || run.stepTime >= WALK_TIMEOUT) {
        clearTarget(w);
        next();
      }
      return;
    }

    if (step.type === 'hotesse') {
      if (!stepEntered) {
        stepEntered = true;
        clearTarget(game.walker());
        game.talkHotesse();
      }
      if (run.stepTime >= step.duration) {
        game.silenceVoices();
        next();
      }
      return;
    }

    if (step.type === 'scan') {
      if (!stepEntered) {
        stepEntered = true;
        clearTarget(game.walker());
        game.tryScan();
      }
      if ((!game.isScanning() && run.stepTime >= 0.1) || run.stepTime >= SCAN_TIMEOUT) {
        next();
      }
      return;
    }

    if (step.type === 'panier') {
      if (!stepEntered) {
        stepEntered = true;
        clearTarget(game.walker());
        if (game.sm.is('play')) game.sm.go('panier');
      }
      if (run.stepTime >= step.duration) {
        if (game.sm.is('panier')) game.sm.go('play');
        next();
      }
      return;
    }

    if (step.type === 'chariot') {
      if (!stepEntered) {
        stepEntered = true;
        clearTarget(game.walker());
        if (step.action === 'take') game.takeChariot();
        else game.dropChariot();
      }
      if (run.stepTime >= 0.12) next();
      return;
    }

    if (step.type === 'exit') {
      if (!stepEntered) {
        stepEntered = true;
        clearTarget(game.walker());
        curTr = { from: step.place, to: step.toPlace, frames: 0, over33: 0 };
        if (!game.useExit(step.exitId)) {
          curTr = null;
          next();
          return;
        }
      }
      if ((game.place().id === step.toPlace && !game.placesBusy() && !game.autoWalking()) || run.stepTime >= EXIT_TIMEOUT) {
        if (curTr) {
          transitions.push({
            from: curTr.from,
            to: curTr.to,
            loadMs: game.lastTransitionMs(),
            frames: curTr.frames,
            over33: curTr.over33,
          });
          curTr = null;
        }
        postTransitionSkip = 2;
        next();
      }
      return;
    }

    if (step.type === 'settle') {
      if (!stepEntered) {
        stepEntered = true;
        clearTarget(game.walker());
        game.silenceVoices();
      }
      if ((run.stepTime >= 0.3 && game.audioCounters().sfx === 0) || run.stepTime >= step.duration) next();
    }
  }

  function recordTransitionFrame(dt) {
    if (!active || !curTr || dt <= 0) return;
    curTr.frames++;
    if (dt > 33) curTr.over33++;
  }

  function recordPlayFrame(dt, jsMs) {
    if (!active || preparing || !run || run.done || dt <= 0) return;
    if (!sawFullscreen && isFullscreen()) sampleRenderSize();
    const step = currentAutodiagStep(run);
    if (!step) return;
    if (step.type === 'exit' || game.autoWalking()) {
      recordTransitionFrame(dt);
      return;
    }
    if (!step.measureFrames) return;
    if (postTransitionSkip > 0) {
      postTransitionSkip--;
      return;
    }
    if (sampleCount >= MAX_FRAMES) return;
    const pi = PLACE_IDS.indexOf(game.place().id);
    frameBuf[sampleCount] = dt;
    jsBuf[sampleCount] = jsMs;
    placeBuf[sampleCount] = pi >= 0 ? pi : 0;
    sampleCount++;
  }

  return {
    launcher: ui.launcher,
    get active() {
      return active;
    },
    start,
    showReady(profile) {
      ui.showReady(profile);
    },
    stepLogic,
    stepOverlay(dt) {
      if (!active || !run || run.done) return;
      const step = currentAutodiagStep(run);
      if (step?.type === 'panier') stepLogic(dt);
    },
    recordTransitionFrame,
    recordPlayFrame,
    cancel() {
      if (active) finish('annulé par le joueur (résultats partiels)');
    },
    interrupted() {
      if (active) finish('interrompu : le jeu est passé en arrière-plan');
    },
    report: () => ui.lastReport,
  };
}
