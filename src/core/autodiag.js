// Diagnostic automatique (logique pure, sans page web ni temps réel).
// Construit un parcours reproductible à travers les 3 lieux, les transitions et les actions
// principales, calcule les statistiques, contrôle les conditions de mesure et produit le
// verdict et le rapport court copiable.

export const AUTODIAG_PROFILES = ['leger', 'normal', 'fin'];

// Profil par défaut selon l'appareil : PC = Fin (4K), téléphone = Léger (profil de référence).
export function defaultAutodiagProfile(isTouch) {
  return isTouch ? 'leger' : 'fin';
}

// 6 emplacements praticables au pied de l'étagère du rayon 1 (un produit différent par tour).
const SCAN_SPOTS = [
  [1080, 220], // céréales
  [1620, 220], // pile
  [2640, 220], // bière
  [2960, 220], // plante
  [3380, 220], // fromage
  [1260, 220], // baguette
];

// Motif compact qui parcourt les 8 directions (E, NW, S, NE, W, SE, N, SW) et déclenche
// plusieurs retournements gauche ↔ droite (Paper Flip) sans obstacle.
function eightDirLoop(place, cx, cz, rx, rz, prefix) {
  return [
    { type: 'walk', place, to: [cx, cz], measureFrames: true, label: `${prefix} centre` },
    { type: 'walk', place, to: [cx + rx, cz], measureFrames: true, label: `${prefix} E` },
    { type: 'walk', place, to: [cx, cz + rz], measureFrames: true, label: `${prefix} NW` },
    { type: 'walk', place, to: [cx, cz - rz], measureFrames: true, label: `${prefix} S` },
    { type: 'walk', place, to: [cx + rx, cz], measureFrames: true, label: `${prefix} NE` },
    { type: 'walk', place, to: [cx - rx, cz], measureFrames: true, label: `${prefix} W` },
    { type: 'walk', place, to: [cx, cz - rz], measureFrames: true, label: `${prefix} SE` },
    { type: 'walk', place, to: [cx, cz + rz], measureFrames: true, label: `${prefix} N` },
    { type: 'walk', place, to: [cx - rx, cz], measureFrames: true, label: `${prefix} SW` },
  ];
}

// Construit la séquence d'étapes déterministe.
// mode : 'complet' (3–5 min sur appareil réel) ou 'court' (passage rapide pour test E2E CI).
export function buildAutodiagScenario(mode = 'complet', opts = {}) {
  const short = mode === 'court';
  const warmup = short ? 0 : Math.max(0, opts.warmup ?? 5);
  const passes = short ? 1 : Math.max(1, Math.round(opts.passes ?? 3));
  const memoryLoops = short ? 1 : Math.max(1, Math.round(opts.memoryLoops ?? 3));
  const steps = [];

  if (warmup > 0) {
    steps.push({ type: 'warmup', place: 'accueil', duration: warmup, measureFrames: false, label: 'Chauffe' });
  }

  // Relevé mémoire de départ, dans l'accueil après chauffe.
  steps.push({ type: 'memorySnap', place: 'accueil', kind: 'start', measureFrames: false, label: 'Repère mémoire départ' });

  for (let pass = 0; pass < passes; pass++) {
    const tag = passes > 1 ? `T${pass + 1}` : 'T1';

    // --- 1. Accueil : 8 directions, hôtesse, premier plan, sortie vers Rayon 1 ---
    if (pass > 0) {
      steps.push({
        type: 'exit',
        place: 'rayon-essai',
        exitId: 'vers-accueil',
        toPlace: 'accueil',
        measureFrames: true,
        label: `${tag} Rayon 1 → Accueil`,
      });
    }
    if (short) {
      steps.push(
        { type: 'walk', place: 'accueil', to: [1620, 70], measureFrames: true, label: `${tag} Accueil E` },
        { type: 'walk', place: 'accueil', to: [1420, 150], measureFrames: true, label: `${tag} Accueil NW` },
      );
    } else {
      steps.push(...eightDirLoop('accueil', 1500, 70, 160, 110, `${tag} Accueil`));
    }
    steps.push(
      { type: 'walk', place: 'accueil', to: [1326, 190], measureFrames: true, label: `${tag} Vers hôtesse` },
      { type: 'hotesse', place: 'accueil', duration: short ? 0.35 : 1.8, measureFrames: true, label: `${tag} Dialogue hôtesse` },
    );
    if (!short) {
      steps.push({ type: 'walk', place: 'accueil', to: [2280, -30], measureFrames: true, label: `${tag} Accueil premier plan` });
    }
    steps.push(
      { type: 'walk', place: 'accueil', to: [2420, 60], measureFrames: true, label: `${tag} Vers sortie Rayon 1` },
      { type: 'exit', place: 'accueil', exitId: 'vers-rayon', toPlace: 'rayon-essai', measureFrames: true, label: `${tag} Accueil → Rayon 1` },
    );

    // --- 2. Rayon 1 : scan, Panier, chariot, 8 directions, arche vers Rayon 2 ---
    const scanSpot = SCAN_SPOTS[pass % SCAN_SPOTS.length];
    steps.push(
      { type: 'walk', place: 'rayon-essai', to: scanSpot, measureFrames: true, label: `${tag} Vers produit` },
      { type: 'scan', place: 'rayon-essai', measureFrames: true, label: `${tag} Scan produit` },
      { type: 'panier', place: 'rayon-essai', duration: short ? 0.25 : 1.1, measureFrames: false, label: `${tag} Ouverture Panier` },
      { type: 'walk', place: 'rayon-essai', to: [1850, 40], measureFrames: true, label: `${tag} Zone chariot` },
      { type: 'chariot', place: 'rayon-essai', action: 'take', measureFrames: true, label: `${tag} Prendre chariot` },
      { type: 'walk', place: 'rayon-essai', to: short ? [1600, -20] : [1220, -40], measureFrames: true, label: `${tag} Pousser chariot` },
      { type: 'walk', place: 'rayon-essai', to: short ? [1920, -60] : [1950, -180], measureFrames: true, label: `${tag} Virage chariot` },
      { type: 'chariot', place: 'rayon-essai', action: 'drop', measureFrames: true, label: `${tag} Lâcher chariot` },
    );
    if (!short) {
      steps.push(
        ...eightDirLoop('rayon-essai', 2150, 20, 160, 110, `${tag} Rayon 1`),
        { type: 'walk', place: 'rayon-essai', to: [3260, 140], measureFrames: true, label: `${tag} Bout Rayon 1` },
      );
    }
    steps.push(
      { type: 'walk', place: 'rayon-essai', to: [2170, 220], measureFrames: true, label: `${tag} Arche Rayon 2` },
      { type: 'exit', place: 'rayon-essai', exitId: 'vers-rayon2-a', toPlace: 'rayon-2', measureFrames: true, label: `${tag} Rayon 1 → Rayon 2` },
    );

    // --- 3. Rayon 2 : 8 directions, traversée, retour Rayon 1 ---
    if (short) {
      steps.push(
        { type: 'walk', place: 'rayon-2', to: [2330, 30], measureFrames: true, label: `${tag} Rayon 2 E` },
        { type: 'walk', place: 'rayon-2', to: [2170, -140], measureFrames: true, label: `${tag} Retour arche` },
      );
    } else {
      steps.push(
        ...eightDirLoop('rayon-2', 2170, 30, 160, 110, `${tag} Rayon 2`),
        { type: 'walk', place: 'rayon-2', to: [850, 60], measureFrames: true, label: `${tag} Rayon 2 gauche` },
        { type: 'walk', place: 'rayon-2', to: [3250, 110], measureFrames: true, label: `${tag} Rayon 2 droite` },
        { type: 'walk', place: 'rayon-2', to: [2170, -140], measureFrames: true, label: `${tag} Retour arche` },
      );
    }
    steps.push({
      type: 'exit',
      place: 'rayon-2',
      exitId: 'vers-rayon-a',
      toPlace: 'rayon-essai',
      measureFrames: true,
      label: `${tag} Rayon 2 → Rayon 1`,
    });
  }

  // --- 4. Allers-retours mémoire (fin dans l'accueil pour comparer au même lieu qu'au départ) ---
  for (let k = 0; k < memoryLoops; k++) {
    steps.push({
      type: 'exit',
      place: 'rayon-essai',
      exitId: 'vers-accueil',
      toPlace: 'accueil',
      memoryLoop: true,
      measureFrames: true,
      label: `Mémoire A/R ${k + 1} → Accueil`,
    });
    if (k < memoryLoops - 1) {
      steps.push({
        type: 'exit',
        place: 'accueil',
        exitId: 'vers-rayon',
        toPlace: 'rayon-essai',
        memoryLoop: true,
        measureFrames: true,
        label: `Mémoire A/R ${k + 1} → Rayon 1`,
      });
    }
  }

  steps.push(
    { type: 'settle', place: 'accueil', duration: short ? 1.5 : 2.2, measureFrames: false, label: 'Calme final (audio)' },
    { type: 'memorySnap', place: 'accueil', kind: 'end', measureFrames: false, label: 'Repère mémoire fin' },
  );
  return steps;
}

export function createAutodiagRun(mode = 'complet', opts = {}) {
  const steps = buildAutodiagScenario(mode, opts);
  return {
    mode,
    steps,
    index: 0,
    stepTime: 0,
    done: steps.length === 0,
    cancelled: false,
    status: 'en cours',
  };
}

export function currentAutodiagStep(run) {
  return run.done ? null : (run.steps[run.index] ?? null);
}

export function advanceAutodiagStep(run) {
  if (run.done) return null;
  run.index++;
  run.stepTime = 0;
  if (run.index >= run.steps.length) {
    run.done = true;
    run.status = 'terminé';
    return null;
  }
  return run.steps[run.index];
}

export function autodiagProgress(run) {
  if (!run.steps.length) return 1;
  return Math.min(1, run.index / run.steps.length);
}

// ---------- Statistiques ----------

function percentile(sorted, q) {
  if (!sorted.length) return NaN;
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
}

export function summarizeSamples(frameMs, jsMs) {
  const n = Math.min(frameMs.length, jsMs.length);
  if (n === 0) {
    return {
      count: 0,
      durationS: 0,
      fps: NaN,
      avgMs: NaN,
      p95Ms: NaN,
      worstMs: NaN,
      over33: 0,
      over33Pct: 0,
      jsAvgMs: NaN,
      jsP95Ms: NaN,
      jsWorstMs: NaN,
    };
  }
  const fSorted = Array.from(frameMs.slice(0, n)).sort((a, b) => a - b);
  const jSorted = Array.from(jsMs.slice(0, n)).sort((a, b) => a - b);
  let sumF = 0;
  let sumJ = 0;
  let over33 = 0;
  for (let i = 0; i < n; i++) {
    const f = frameMs[i];
    sumF += f;
    sumJ += jsMs[i];
    if (f > 33) over33++;
  }
  const avgMs = sumF / n;
  return {
    count: n,
    durationS: sumF / 1000,
    fps: avgMs > 0 ? 1000 / avgMs : NaN,
    avgMs,
    p95Ms: percentile(fSorted, 0.95),
    worstMs: fSorted[n - 1],
    over33,
    over33Pct: (over33 / n) * 100,
    jsAvgMs: sumJ / n,
    jsP95Ms: percentile(jSorted, 0.95),
    jsWorstMs: jSorted[n - 1],
  };
}

// ---------- Contrôle des conditions de mesure (PC et téléphone) ----------

export function evaluateConditions(env, thresholds) {
  const issues = [];
  const notes = [];
  const driftPct =
    Number.isFinite(env.startSpeedMs) && Number.isFinite(env.endSpeedMs) && env.startSpeedMs > 0
      ? ((env.endSpeedMs - env.startSpeedMs) / env.startSpeedMs) * 100
      : null;

  // Plein écran exigé sur PC (écran 4K de référence) comme sur téléphone.
  if (!env.fullscreen) issues.push('hors plein écran');

  if (env.isTouch) {
    if (env.batteryPct === null || env.batteryPct === undefined) {
      notes.push('batterie non lisible par ce navigateur');
    } else {
      if (env.batteryPct <= thresholds.minBatteryPct) {
        issues.push(`batterie ${Math.round(env.batteryPct)} % (≤ ${thresholds.minBatteryPct} %)`);
      }
      if (env.charging === true) issues.push('téléphone en charge');
    }
    if (driftPct !== null && driftPct > thresholds.maxSpeedDriftPct) {
      issues.push(`ralentissement CPU +${Math.round(driftPct)} % (> ${thresholds.maxSpeedDriftPct} %)`);
    }
  } else if (driftPct !== null && driftPct > thresholds.maxSpeedDriftPct) {
    notes.push(`dérive CPU +${Math.round(driftPct)} %`);
  }

  const valid = issues.length === 0;
  const status = valid
    ? env.isTouch
      ? 'OK (téléphone, conditions de référence)'
      : 'OK (PC, plein écran)'
    : 'mesure de comparaison seulement';

  return { valid, status, issues, notes, speedDriftPct: driftPct };
}

// ---------- Verdict par objectif ----------

export function evaluateVerdict(metrics, thresholds) {
  const g = metrics.global;
  const mem = metrics.memory ?? {};
  const audio = metrics.audio ?? {};
  const errors = metrics.errors ?? [];
  const transitions = metrics.transitions ?? [];

  const fpsOk = g.count > 0 && Number.isFinite(g.fps) && g.fps >= thresholds.minFps;
  const p95Ok = g.count > 0 && Number.isFinite(g.p95Ms) && g.p95Ms <= thresholds.maxP95Ms;
  // Images > 33 ms : marche et actions uniquement (les transitions sont mesurées à part).
  const over33Ok = g.count > 0 && g.over33 <= thresholds.maxOver33;
  // Calcul JS : verdict sur le 95e percentile (la pire valeur est affichée pour info seulement).
  const jsOk = g.count > 0 && Number.isFinite(g.jsP95Ms) && g.jsP95Ms <= thresholds.maxJsMs;

  const jsDeltaOk = mem.jsDeltaMb === null || mem.jsDeltaMb === undefined || mem.jsDeltaMb <= thresholds.maxMemoryMb;
  const imgDeltaOk = (mem.imagesDelta ?? 0) <= 0;
  const rtOk = (mem.renderTextures ?? 0) === 0;
  const memoryOk = jsDeltaOk && imgDeltaOk && rtOk;

  // Boucle musicale CC0 = 2 nœuds permanents (AudioBufferSourceNode + GainNode) quand le son tourne.
  const audioOk = !audio.started ? true : (audio.sfxActive ?? 0) === 0 && (audio.musicActive ?? 0) <= 2;
  const errorsOk = errors.length === 0;

  let worstPlace = null;
  for (const [id, st] of Object.entries(metrics.byPlace ?? {})) {
    if (!st || st.count === 0) continue;
    if (
      !worstPlace ||
      st.over33 > worstPlace.over33 ||
      (st.over33 === worstPlace.over33 && st.p95Ms > worstPlace.p95Ms)
    ) {
      worstPlace = { id, ...st };
    }
  }

  let worstTransition = null;
  let loadSum = 0;
  let transitionOver33 = 0;
  let transitionFrames = 0;
  for (const tr of transitions) {
    loadSum += tr.loadMs ?? 0;
    transitionOver33 += tr.over33 ?? 0;
    transitionFrames += tr.frames ?? 0;
    if (!worstTransition || tr.loadMs > worstTransition.loadMs) worstTransition = tr;
  }
  const transitionSummary = {
    count: transitions.length,
    avgLoadMs: transitions.length ? loadSum / transitions.length : NaN,
    maxLoadMs: worstTransition ? worstTransition.loadMs : NaN,
    over33: transitionOver33,
    frames: transitionFrames,
    worst: worstTransition,
  };

  const checks = {
    fps: fpsOk,
    p95: p95Ok,
    over33: over33Ok,
    js: jsOk,
    memory: memoryOk,
    audio: audioOk,
    errors: errorsOk,
  };
  const failed = Object.entries(checks)
    .filter(([, ok]) => !ok)
    .map(([k]) => k);

  return {
    checks,
    failed,
    allOk: failed.length === 0,
    worstPlace,
    worstTransition,
    transitionSummary,
  };
}

// ---------- Rapport court et copiable ----------

const fmt = (n, d = 1) => (Number.isFinite(n) ? n.toFixed(d).replace('.', ',') : '—');
const tag = (ok) => (ok ? 'OK' : 'à revoir');

export function formatAutodiagReport(result, thresholds) {
  const { meta, env, metrics } = result;
  const cond = evaluateConditions(env, thresholds);
  const verdict = evaluateVerdict(metrics, thresholds);
  const g = metrics.global;
  const mem = metrics.memory ?? {};
  const audio = metrics.audio ?? {};
  const errors = metrics.errors ?? [];
  const tr = verdict.transitionSummary;

  const condDetail = [...cond.issues, ...cond.notes].join(', ');
  const driftTxt =
    cond.speedDriftPct === null ? '' : ` (${cond.speedDriftPct >= 0 ? '+' : ''}${Math.round(cond.speedDriftPct)} %)`;

  const wp = verdict.worstPlace
    ? `${verdict.worstPlace.id} (p95 ${fmt(verdict.worstPlace.p95Ms)} ms · ${verdict.worstPlace.over33} > 33 ms)`
    : '—';
  const wt = verdict.worstTransition
    ? `${verdict.worstTransition.from} → ${verdict.worstTransition.to} (${Math.round(verdict.worstTransition.loadMs)} ms)`
    : '—';
  const trLine = tr.count
    ? `${tr.count} · chargement moy ${fmt(tr.avgLoadMs, 0)} ms · pire ${wt} · > 33 ms en transition : ${tr.over33}`
    : 'aucune';

  const memJsTxt =
    mem.jsDeltaMb === null || mem.jsDeltaMb === undefined
      ? 'mémoire JS non exposée'
      : `${fmt(mem.startMb, 0)} → ${fmt(mem.endMb, 0)} Mo (${mem.jsDeltaMb >= 0 ? '+' : ''}${fmt(mem.jsDeltaMb, 1)} Mo)`;
  const audioTxt = !audio.started
    ? 'son non démarré'
    : `actifs effets ${audio.sfxActive ?? 0} · musique ${audio.musicActive ?? 0} · coupés ${audio.cut ?? 0} · reprises ${audio.resumed ?? 0}`;

  const failedLabels = {
    fps: 'images/s',
    p95: 'p95',
    over33: 'images > 33 ms',
    js: 'calcul JS (p95)',
    memory: 'mémoire',
    audio: 'sons libérés',
    errors: 'erreurs',
  };

  let finalLine;
  if (result.status !== 'terminé') {
    finalLine = `Verdict : INCOMPLET (${result.status})`;
  } else if (!cond.valid) {
    finalLine = `Verdict : MESURE DE COMPARAISON SEULEMENT (${verdict.allOk ? 'seuils OK' : `à revoir : ${verdict.failed.map((k) => failedLabels[k]).join(', ')}`})`;
  } else if (verdict.allOk) {
    finalLine = 'Verdict : OK — tous les objectifs sont atteints';
  } else {
    finalLine = `Verdict : À REVOIR — ${verdict.failed.map((k) => failedLabels[k]).join(', ')}`;
  }

  const lines = [
    `Paper Cart — Diagnostic auto (${meta.mode ?? 'complet'}) · ${result.status}`,
    `Version : ${meta.version} · ${meta.date}`,
    `Appareil : ${meta.device}`,
    `Écran : ${meta.screen} · rendu réel ${meta.renderSize ?? '—'} · plein écran ${env.fullscreen ? 'oui' : 'non'} · ${meta.renderer} · profil ${meta.profile}`,
  ];
  if (meta.variant && meta.variant !== 'référence') {
    lines.push(`Variante d'essai : ${meta.variant}`);
  }
  lines.push(
    `Conditions : ${cond.status}${condDetail ? ` (${condDetail})` : ''}`,
    `Indice vitesse CPU : ${fmt(env.startSpeedMs)} → ${fmt(env.endSpeedMs)} ms${driftTxt}`,
    `Mesures (marche/actions) : ${g.count} images en ${fmt(g.durationS)} s`,
    `  Images/s       : ${fmt(g.fps)} i/s (seuil ≥ ${thresholds.minFps}) → ${tag(verdict.checks.fps)}`,
    `  95e percentile : ${fmt(g.p95Ms)} ms (seuil ≤ ${thresholds.maxP95Ms} ms) → ${tag(verdict.checks.p95)}`,
    `  Images > 33 ms : ${g.over33} (${fmt(g.over33Pct, 2)} %, hors transitions, seuil ≤ ${thresholds.maxOver33}) → ${tag(verdict.checks.over33)}`,
    `  Calcul JS      : p95 ${fmt(g.jsP95Ms, 2)} ms (seuil ≤ ${thresholds.maxJsMs}) · moy ${fmt(g.jsAvgMs, 2)} · pire ${fmt(g.jsWorstMs, 2)} ms (info) → ${tag(verdict.checks.js)}`,
    `  Pire lieu      : ${wp}`,
    `  Transitions    : ${trLine}`,
    `  Mémoire (A/R)  : ${memJsTxt} · Δimg ${mem.imagesDelta ?? 0} · RT ${mem.renderTextures ?? 0} → ${tag(verdict.checks.memory)}`,
    `  Sons libérés   : ${audioTxt} → ${tag(verdict.checks.audio)}`,
    `  Erreurs console: ${errors.length}${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''} → ${tag(verdict.checks.errors)}`,
    finalLine,
  );
  return lines.join('\n');
}
