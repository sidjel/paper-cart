// Barrière locale de QA visuelle pour Paper Cart (hooks Git Antigravity & Claude Code).
//
// Rôle :
//   1. Détecter si une commande `git commit` ou `git push` embarque des fichiers visuels
//      (`public/art/**`, `src/scene/**`, `src/style.css`, `src/data/places/**`,
//      `src/data/products.json`, `index.html`) — uniquement les fichiers qui partent.
//   2. Exécuter les contrôles techniques bloquants (en-têtes, taille <= 4096, transparence,
//      et régression de contours uniquement sur les NOUVEAUX défauts).
//   3. Vérifier qu'un lot `.qa-visuelle/<lot>/manifest.json` (`ok: true`, non aveugle)
//      ET son attestation `.qa-visuelle/<lot>/attestation.json` (`VERDICT: OK`)
//      correspondent aux empreintes SHA-256 exactes des fichiers visuels livrés.
//
// CLI :
//   node tools/qa_visuelle_gate.mjs --attest [--source <nom>] [--agent <type>] [--file <verdict.txt>]
//   node tools/qa_visuelle_gate.mjs --check-commit [--all] [chemins...]
//   node tools/qa_visuelle_gate.mjs --check-push

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  analyzeContoursRgba,
  checkHeaderBuffer,
  countTransparencyPixels,
  decodeRgbaFromBuffer,
  detectContourRegression,
} from './qa_visuelle_check.mjs';

const VISUAL_PATTERNS = [
  /^public\/art\/.+/i,
  /^src\/scene\/.+/i,
  /^src\/style\.css$/i,
  /^src\/data\/places\/.+/i,
  /^src\/data\/products\.json$/i,
  /^index\.html$/i,
];

const IMAGE_EXT = /\.(webp|png|svg)$/i;

function normalizeRepoPath(p) {
  return String(p ?? '').replace(/\\/g, '/').replace(/^\.\//, '');
}

export function isVisualFile(relPath) {
  const norm = normalizeRepoPath(relPath);
  return VISUAL_PATTERNS.some((re) => re.test(norm));
}

export function sha256Buffer(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

// ============================================================================
// 1. Analyse d'une commande Git (`git commit` / `git push`)
// ============================================================================

function tokenizeShell(str) {
  const tokens = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else if (ch === '\\' && quote === '"' && i + 1 < str.length) {
        cur += str[++i];
      } else {
        cur += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur.length > 0) {
        tokens.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0) tokens.push(cur);
  return tokens;
}

const GIT_GLOBAL_VALUE_OPTS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env']);
const COMMIT_VALUE_OPTS = new Set([
  '-m', '--message', '-F', '--file', '-C', '--reuse-message', '-c', '--reedit-message',
  '--author', '--date', '--cleanup', '-t', '--template', '-u', '--untracked-files',
  '--fixup', '--squash', '-S', '--gpg-sign', '--trailer', '--pathspec-from-file',
]);

export function parseGitCommand(command) {
  const full = String(command ?? '');
  const segments = full.split(/[;&|\r\n]+/);

  for (const raw of segments) {
    const tokens = tokenizeShell(raw.trim());
    if (!tokens.length) continue;

    // Trouver `git` ou `git.exe` (peut suivre des variables d'env `FOO=bar git ...`)
    let idx = 0;
    while (idx < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[idx])) idx++;
    if (idx >= tokens.length || !/^(?:git|git\.exe)$/i.test(tokens[idx])) continue;
    idx++;

    let cwdOverride = null;
    while (idx < tokens.length && tokens[idx].startsWith('-')) {
      const opt = tokens[idx];
      if (opt === '-C' && idx + 1 < tokens.length) {
        cwdOverride = tokens[idx + 1];
        idx += 2;
      } else if (GIT_GLOBAL_VALUE_OPTS.has(opt)) {
        idx += 2;
      } else {
        idx++;
      }
    }
    if (idx >= tokens.length) continue;
    const sub = tokens[idx].toLowerCase();
    const rest = tokens.slice(idx + 1);

    if (sub === 'commit') {
      let all = false;
      let skip = false;
      const paths = [];
      let afterDashDash = false;
      for (let i = 0; i < rest.length; i++) {
        const t = rest[i];
        if (afterDashDash) {
          paths.push(t);
          continue;
        }
        if (t === '--') {
          afterDashDash = true;
          continue;
        }
        if (t === '--amend' || t === '--dry-run' || t === '-h' || t === '--help' || t === '--abort' || t === '--continue') {
          skip = true;
          break;
        }
        if (t === '--all') {
          all = true;
          continue;
        }
        if (COMMIT_VALUE_OPTS.has(t)) {
          i++;
          continue;
        }
        if (t.startsWith('--')) continue;
        if (t.startsWith('-') && t.length > 1) {
          const flags = t.slice(1);
          if (flags.includes('a')) all = true;
          // Si le drapeau court se termine par m/F/C/c/t/u (ex. -am "msg"), le token suivant est la valeur
          const lastFlag = `-${flags[flags.length - 1]}`;
          if (COMMIT_VALUE_OPTS.has(lastFlag)) i++;
          continue;
        }
        paths.push(t);
      }
      if (!skip) {
        return { action: 'commit', all, paths, cwdOverride };
      }
    }

    if (sub === 'push') {
      const skip = rest.some((t) =>
        t === '--dry-run' || t === '-n' || t === '-h' || t === '--help' || t === '-d' || t === '--delete',
      );
      if (!skip) {
        return { action: 'push', cwdOverride };
      }
    }
  }
  return null;
}

// ============================================================================
// 2. Lecture et validation du format de verdict + attestation
// ============================================================================

export function parseVerdictText(rawText) {
  const text = String(rawText ?? '').replace(/\r\n/g, '\n').trim();
  const errors = [];

  // Autoriser un éventuel bloc ```text ... ```
  const clean = text.replace(/^```[a-zA-Z0-9_-]*\n/, '').replace(/\n```$/, '').trim();
  const lines = clean.split('\n');

  const lotMatches = lines.filter((l) => /^LOT:\s*/i.test(l.trim()));
  const verdictMatches = lines.filter((l) => /^VERDICT:\s*/i.test(l.trim()));
  const boardsMatches = lines.filter((l) => /^PLANCHES_LUES:\s*/i.test(l.trim()));
  const defautsIdx = lines.findIndex((l) => /^DEFAUTS:\s*$/i.test(l.trim()));

  if (lotMatches.length !== 1) errors.push('Ligne "LOT: <lotId>" absente ou en double');
  if (verdictMatches.length !== 1) errors.push('Ligne "VERDICT: OK | KO" absente ou en double');
  if (boardsMatches.length !== 1) errors.push('Ligne "PLANCHES_LUES: <liste>" absente ou en double');

  const lotId = lotMatches[0]?.trim().replace(/^LOT:\s*/i, '').trim() ?? '';
  const verdictRaw = verdictMatches[0]?.trim().replace(/^VERDICT:\s*/i, '').trim().toUpperCase() ?? '';
  const boardsRaw = boardsMatches[0]?.trim().replace(/^PLANCHES_LUES:\s*/i, '').trim() ?? '';

  if (lotId && !/^[a-zA-Z0-9._-]+$/.test(lotId)) {
    errors.push(`Identifiant de lot invalide : "${lotId}"`);
  }
  if (verdictRaw && verdictRaw !== 'OK' && verdictRaw !== 'KO') {
    errors.push(`Verdict invalide : "${verdictRaw}" (attendu OK ou KO)`);
  }

  const boardsRead = boardsRaw
    ? boardsRaw.split(/[,;]+/).map((s) => s.trim()).filter(Boolean)
    : [];
  if (boardsRead.length === 0) {
    errors.push('Aucune planche listée dans PLANCHES_LUES');
  }

  const defects = [];
  if (defautsIdx >= 0) {
    for (let i = defautsIdx + 1; i < lines.length; i++) {
      const l = lines[i].trim();
      if (!l) continue;
      // Absence de défaut : « - aucun », « - (aucun) », « aucun », « (aucun) » (point final toléré)
      if (/^-\s*\(aucun/i.test(l) || /^(?:-\s*)?\(?aucun\)?\.?$/i.test(l)) continue;
      defects.push(l);
    }
  }
  if (verdictRaw === 'KO' && defects.length === 0) {
    errors.push('VERDICT: KO sans aucun défaut listé sous DEFAUTS:');
  }

  return {
    ok: errors.length === 0,
    lotId,
    verdict: verdictRaw === 'OK' || verdictRaw === 'KO' ? verdictRaw : null,
    boardsRead,
    defects,
    errors,
  };
}

export function recordAttestation({
  repoRoot = process.cwd(),
  qaRoot = join(repoRoot, '.qa-visuelle'),
  rawMessage,
  source = 'manual',
  agentType = 'visual-inspector',
}) {
  const parsed = parseVerdictText(rawMessage);
  if (!parsed.ok) {
    return { ok: false, errors: parsed.errors, parsed };
  }

  const lotDir = join(qaRoot, parsed.lotId);
  const manifestPath = join(lotDir, 'manifest.json');
  if (!existsSync(manifestPath)) {
    return {
      ok: false,
      errors: [`Manifeste introuvable pour le lot "${parsed.lotId}" (${manifestPath})`],
      parsed,
    };
  }

  const manifestRaw = readFileSync(manifestPath);
  let manifest;
  try {
    manifest = JSON.parse(manifestRaw.toString('utf8'));
  } catch (e) {
    return { ok: false, errors: [`Manifeste illisible : ${e.message}`], parsed };
  }

  if (manifest.lotId !== parsed.lotId) {
    return {
      ok: false,
      errors: [`Incohérence lotId : verdict "${parsed.lotId}" ≠ manifeste "${manifest.lotId}"`],
      parsed,
    };
  }
  if (manifest.mode === 'cas-b-aveugle') {
    return {
      ok: false,
      errors: ['Un lot aveugle (test interne) ne peut pas servir d’attestation de livraison'],
      parsed,
    };
  }

  const filesMap = {};
  for (const f of manifest.files ?? []) {
    if (f.path && f.sha256) filesMap[normalizeRepoPath(f.path)] = f.sha256;
  }

  // Une réinspection du même lot garde les verdicts précédents (`history`) : un KO ne s'efface
  // pas en relançant l'inspecteur jusqu'à obtenir un OK (décision de l'auteur du 07/12/2026).
  const attestationPath = join(lotDir, 'attestation.json');
  const history = [];
  if (existsSync(attestationPath)) {
    try {
      const prev = JSON.parse(readFileSync(attestationPath, 'utf8'));
      if (Array.isArray(prev.history)) history.push(...prev.history);
      const prevRecord = { ...prev };
      delete prevRecord.history;
      history.push(prevRecord);
    } catch {
      // attestation précédente illisible : écrasée
    }
  }

  const attestation = {
    lotId: parsed.lotId,
    verdict: parsed.verdict,
    boardsRead: parsed.boardsRead,
    defects: parsed.defects,
    source,
    agentType,
    recordedAt: new Date().toISOString(),
    manifestSha256: sha256Buffer(manifestRaw),
    files: filesMap,
    ...(history.length ? { history } : {}),
  };

  writeFileSync(attestationPath, JSON.stringify(attestation, null, 2));
  return { ok: true, attestationPath, attestation, parsed };
}

// ============================================================================
// 3. Collecte Git des fichiers sortants (commit ou push)
// ============================================================================

function gitExec(cwd, args, asBuffer = false) {
  return execFileSync('git', args, {
    cwd,
    maxBuffer: 1 << 27,
    stdio: ['ignore', 'pipe', 'ignore'],
    encoding: asBuffer ? undefined : 'utf8',
  });
}

function tryGitBuffer(cwd, revSpec) {
  try {
    return gitExec(cwd, ['show', revSpec], true);
  } catch {
    return null;
  }
}

function canonicalPath(p) {
  if (!existsSync(p)) return p;
  return typeof realpathSync.native === 'function' ? realpathSync.native(p) : realpathSync(p);
}

function resolveGitRoot(cwd) {
  try {
    const raw = gitExec(cwd, ['rev-parse', '--show-toplevel']).trim();
    return canonicalPath(raw);
  } catch {
    return null;
  }
}

function parseGitNameList(output) {
  return String(output ?? '')
    .split(/\r?\n/)
    .map((s) => normalizeRepoPath(s.trim()))
    .filter(Boolean);
}

function collectOutgoingFiles(parsedCmd, cwd = process.cwd()) {
  const rawWorkDir = parsedCmd.cwdOverride ? resolve(cwd, parsedCmd.cwdOverride) : cwd;
  const workDir = canonicalPath(rawWorkDir);
  const repoRoot = resolveGitRoot(workDir);
  if (!repoRoot) return { repoRoot: null, files: [] };

  if (parsedCmd.action === 'commit') {
    let relPaths = [];
    if (parsedCmd.paths?.length) {
      for (const p of parsedCmd.paths) {
        const abs = resolve(workDir, p);
        const rel = normalizeRepoPath(relative(repoRoot, abs));
        if (rel && !rel.startsWith('..')) relPaths.push(rel);
      }
      relPaths = [...new Set(relPaths)];
      return {
        repoRoot,
        files: relPaths
          .filter((rel) => existsSync(join(repoRoot, rel)))
          .map((rel) => ({
            relPath: rel,
            getBuffer: () => readFileSync(join(repoRoot, rel)),
            getPrevBuffer: () => tryGitBuffer(repoRoot, `HEAD:${rel}`),
          })),
      };
    }

    const staged = parseGitNameList(gitExec(repoRoot, ['diff', '--cached', '--name-only', '--diff-filter=ACMR']));
    const unstaged = parsedCmd.all
      ? parseGitNameList(gitExec(repoRoot, ['diff', '--name-only', '--diff-filter=ACMR']))
      : [];
    const unstagedSet = new Set(unstaged);
    const allPaths = [...new Set([...staged, ...unstaged])];

    return {
      repoRoot,
      files: allPaths.map((rel) => ({
        relPath: rel,
        getBuffer: () => {
          if (parsedCmd.all && unstagedSet.has(rel) && existsSync(join(repoRoot, rel))) {
            return readFileSync(join(repoRoot, rel));
          }
          return tryGitBuffer(repoRoot, `:${rel}`) ?? (existsSync(join(repoRoot, rel)) ? readFileSync(join(repoRoot, rel)) : null);
        },
        getPrevBuffer: () => tryGitBuffer(repoRoot, `HEAD:${rel}`),
      })),
    };
  }

  if (parsedCmd.action === 'push') {
    let baseRef = null;
    try {
      baseRef = gitExec(repoRoot, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']).trim();
    } catch {
      try {
        gitExec(repoRoot, ['rev-parse', '--verify', 'origin/main']);
        baseRef = 'origin/main';
      } catch {
        baseRef = null;
      }
    }

    let relPaths = [];
    if (baseRef) {
      relPaths = parseGitNameList(gitExec(repoRoot, ['diff', '--name-only', '--diff-filter=ACMR', `${baseRef}..HEAD`]));
    } else {
      relPaths = [
        ...new Set(
          parseGitNameList(gitExec(repoRoot, ['log', '--branches', '--not', '--remotes', '--name-only', '--pretty=format:'])),
        ),
      ];
    }

    return {
      repoRoot,
      files: relPaths
        .map((rel) => ({
          relPath: rel,
          getBuffer: () => tryGitBuffer(repoRoot, `HEAD:${rel}`),
          getPrevBuffer: () => (baseRef ? tryGitBuffer(repoRoot, `${baseRef}:${rel}`) : null),
        }))
        .filter((f) => f.getBuffer() !== null),
    };
  }

  return { repoRoot, files: [] };
}

// ============================================================================
// 4. Évaluation de la barrière QA visuelle (pure & testable)
// ============================================================================

function loadAttestedLots(qaRoot) {
  if (!existsSync(qaRoot)) return [];
  const lots = [];
  for (const name of readdirSync(qaRoot)) {
    const lotDir = join(qaRoot, name);
    try {
      if (!statSync(lotDir).isDirectory()) continue;
    } catch {
      continue;
    }
    const manifestPath = join(lotDir, 'manifest.json');
    const attPath = join(lotDir, 'attestation.json');
    if (!existsSync(manifestPath) || !existsSync(attPath)) continue;
    try {
      const manifestRaw = readFileSync(manifestPath);
      const manifest = JSON.parse(manifestRaw.toString('utf8'));
      const attestation = JSON.parse(readFileSync(attPath, 'utf8'));
      if (manifest.mode === 'cas-b-aveugle') continue;
      if (manifest.ok !== true) continue;
      if (attestation.lotId !== manifest.lotId) continue;
      if (attestation.verdict !== 'OK' && attestation.verdict !== 'KO') continue;
      if (attestation.manifestSha256 !== sha256Buffer(manifestRaw)) continue;
      const recordedMs = Date.parse(attestation.recordedAt ?? '') || statSync(attPath).mtimeMs || 0;
      lots.push({ lotId: manifest.lotId, manifest, attestation, recordedMs });
    } catch {
      // Lot incomplet ou illisible : ignoré
    }
  }
  // Plus récent en premier (ordre d'affichage) ; un KO sur la même empreinte fait foi, même ancien
  return lots.sort((a, b) => b.recordedMs - a.recordedMs);
}

function evaluateQaGate({
  files = [],
  qaRoot,
  checkContours = true,
}) {
  const visualFiles = files.filter((f) => isVisualFile(f.relPath));
  if (visualFiles.length === 0) {
    return { decision: 'allow', reason: '', visualFiles: [] };
  }

  const attestedLots = loadAttestedLots(qaRoot);
  const technicalErrors = [];
  const unattested = [];
  const koInspections = [];

  for (const f of visualFiles) {
    const rel = normalizeRepoPath(f.relPath);
    const buf = f.getBuffer();
    if (!buf) continue;
    const prevBuf = f.getPrevBuffer ? f.getPrevBuffer() : null;
    const sha = sha256Buffer(buf);

    // 1. Contrôle technique bloquant sur les images (en-tête, taille <= 4096, transparence)
    if (IMAGE_EXT.test(rel)) {
      const hdr = checkHeaderBuffer(buf, rel, prevBuf);
      if (!hdr.ok) {
        technicalErrors.push(`${rel} : ${hdr.errors.join(' ; ')}`);
      } else if (checkContours && hdr.info.format !== 'svg') {
        // Contrôle pixels : transparence repeinte en opaque + régression de contours (NOUVEAUX défauts uniquement)
        const matchedEntry = attestedLots
          .flatMap((l) => l.manifest.files ?? [])
          .find((e) => normalizeRepoPath(e.path) === rel && e.sha256 === sha);

        let curContours = matchedEntry?.contours ?? null;
        let curAlpha = null;
        let refAlpha = null;
        let refContours = null;

        // Si on a une référence ou pas encore de contours pré-calculés, vérifier via ffmpeg
        if (!curContours || prevBuf) {
          try {
            const curRgba = decodeRgbaFromBuffer(buf, rel);
            curAlpha = countTransparencyPixels(curRgba.rgba, curRgba.width, curRgba.height);
            if (!curContours && curAlpha.hasRealTransparency) {
              curContours = analyzeContoursRgba(curRgba.rgba, curRgba.width, curRgba.height);
            }
            if (prevBuf) {
              const refRgba = decodeRgbaFromBuffer(prevBuf, rel);
              refAlpha = countTransparencyPixels(refRgba.rgba, refRgba.width, refRgba.height);
              if (refAlpha.hasRealTransparency && !curAlpha.hasRealTransparency) {
                technicalErrors.push(`${rel} : transparence repeinte en opaque (0 px transparent)`);
              }
              if (curContours && (curContours.warnings?.length ?? 0) > 0 && refAlpha.hasRealTransparency) {
                refContours = analyzeContoursRgba(refRgba.rgba, refRgba.width, refRgba.height);
              }
            }
          } catch {
            // Si ffmpeg absent (ex. environnement minimal), les en-têtes restent vérifiés
          }
        }

        if (curContours) {
          const regressions = detectContourRegression(curContours, refContours);
          for (const err of regressions) {
            technicalErrors.push(`${rel} : ${err}`);
          }
        }
      }
    }

    // 2. Toutes les inspections liées à cette empreinte SHA-256 exacte (tous lots, historique compris).
    //    Un seul KO sur cette version suffit à demander l'accord de l'auteur, même si une inspection
    //    plus récente dit OK (décision de l'auteur du 07/12/2026).
    const matchingLots = attestedLots.filter((l) => {
      const entry = (l.manifest.files ?? []).find(
        (e) => normalizeRepoPath(e.path) === rel && e.sha256 === sha && e.ok === true,
      );
      return Boolean(entry && l.attestation.files?.[rel] === sha);
    });

    if (matchingLots.length === 0) {
      unattested.push(`${rel} (${sha.slice(0, 8)})`);
    } else {
      for (const l of matchingLots) {
        const records = [...(Array.isArray(l.attestation.history) ? l.attestation.history : []), l.attestation];
        for (const r of records) {
          if (r?.verdict === 'KO' && r.files?.[rel] === sha) {
            koInspections.push({ file: rel, lotId: l.lotId, defects: r.defects ?? [] });
          }
        }
      }
    }
  }

  if (technicalErrors.length > 0) {
    return {
      decision: 'deny',
      reason: `QA visuelle bloquante échouée : ${technicalErrors.join(' | ')}`,
      visualFiles: visualFiles.map((f) => f.relPath),
      technicalErrors,
      unattested,
      koInspections,
    };
  }

  if (unattested.length > 0) {
    return {
      decision: 'deny',
      reason:
        `QA visuelle requise avant livraison pour : ${unattested.join(', ')}. ` +
        `Lancez tools/qa_visuelle_pack.mjs, puis l'inspecteur visual-inspector ` +
        `et enregistrez l'attestation (.qa-visuelle/<lot>/attestation.json).`,
      visualFiles: visualFiles.map((f) => f.relPath),
      technicalErrors,
      unattested,
      koInspections,
    };
  }

  if (koInspections.length > 0) {
    const details = koInspections
      .map((k) => {
        const list = k.defects.length ? k.defects.join(' ; ') : '(aucun détail listé)';
        return `${k.file} [lot ${k.lotId}] : ${list}`;
      })
      .join(' | ');
    return {
      decision: 'ask',
      reason:
        `L'inspecteur visuel a rendu un verdict KO — accord explicite de l'auteur requis pour livrer malgré ces défauts : ${details}`,
      visualFiles: visualFiles.map((f) => f.relPath),
      technicalErrors,
      unattested,
      koInspections,
    };
  }

  return {
    decision: 'allow',
    reason: '',
    visualFiles: visualFiles.map((f) => f.relPath),
    technicalErrors: [],
    unattested: [],
    koInspections: [],
  };
}

export function checkGitCommandQaGate(command, opts = {}) {
  if (opts.skipQaGate) return { decision: 'allow', reason: '' };
  const parsed = parseGitCommand(command);
  if (!parsed) return { decision: 'allow', reason: '' };

  const cwd = opts.cwd ?? process.cwd();
  const { repoRoot, files } = collectOutgoingFiles(parsed, cwd);
  if (!repoRoot || files.length === 0) return { decision: 'allow', reason: '' };

  return evaluateQaGate({
    files,
    qaRoot: opts.qaRoot ?? join(repoRoot, '.qa-visuelle'),
    checkContours: opts.checkContours ?? true,
  });
}

// ============================================================================
// 5. CLI
// ============================================================================

function mainCli(argv) {
  if (argv.includes('--attest')) {
    const srcIdx = argv.indexOf('--source');
    const source = srcIdx >= 0 ? argv[srcIdx + 1] : 'antigravity-inspector';
    const agentIdx = argv.indexOf('--agent');
    const agentType = agentIdx >= 0 ? argv[agentIdx + 1] : 'visual-inspector';
    const fileIdx = argv.indexOf('--file');
    const textIdx = argv.indexOf('--text');
    let rawMessage = '';
    if (fileIdx >= 0 && argv[fileIdx + 1]) {
      rawMessage = readFileSync(argv[fileIdx + 1], 'utf8');
    } else if (textIdx >= 0 && argv[textIdx + 1]) {
      rawMessage = argv[textIdx + 1];
    } else {
      rawMessage = readFileSync(0, 'utf8');
    }
    const res = recordAttestation({ repoRoot: process.cwd(), rawMessage, source, agentType });
    if (!res.ok) {
      console.error(`Attestation refusée : ${res.errors.join(' ; ')}`);
      process.exit(1);
    }
    console.log(`Attestation enregistrée : ${res.attestationPath} (${res.attestation.lotId} → ${res.attestation.verdict})`);
    process.exit(0);
  }

  if (argv.includes('--check-commit') || argv.includes('--check-push')) {
    const isPush = argv.includes('--check-push');
    const all = argv.includes('--all');
    const paths = argv.filter((a) => !a.startsWith('--'));
    const parsed = isPush ? { action: 'push', cwdOverride: null } : { action: 'commit', all, paths, cwdOverride: null };
    const { repoRoot, files } = collectOutgoingFiles(parsed, process.cwd());
    if (!repoRoot) {
      console.error('Dépôt Git introuvable.');
      process.exit(2);
    }
    const res = evaluateQaGate({ files, qaRoot: join(repoRoot, '.qa-visuelle') });
    if (res.decision !== 'allow') {
      console.error(res.reason);
      process.exit(1);
    }
    console.log(`QA visuelle OK (${res.visualFiles.length} fichier(s) visuel(s) vérifié(s)).`);
    process.exit(0);
  }

  console.error('Usage : node tools/qa_visuelle_gate.mjs --attest | --check-commit [--all] [chemins...] | --check-push');
  process.exit(2);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) mainCli(process.argv.slice(2));
