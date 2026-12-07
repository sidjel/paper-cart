import { describe, it, expect, afterAll } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  isVisualFile,
  parseGitCommand,
  parseVerdictText,
  recordAttestation,
  checkGitCommandQaGate,
  sha256Buffer,
} from '../../tools/qa_visuelle_gate.mjs';
import { detectContourRegression } from '../../tools/qa_visuelle_check.mjs';
import { handleSubagentStop } from '../../.claude/hooks/qa-visuelle-attestation.mjs';
import { checkCommand } from '../../.agents/hooks/garde-git.mjs';
import { check as checkClaude } from '../../.claude/hooks/garde-git.mjs';

const tmpDirs = [];
function makeTmpDir(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

afterAll(() => {
  for (const d of tmpDirs) {
    try { rmSync(d, { recursive: true, force: true }); } catch {}
  }
});

// Petit PNG 2x2 RGBA valide (pur JS, 0 dépendance)
function makeTinyPng() {
  // PNG 1x1 transparent valide (base64 standard)
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
}

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function initTempRepoWithRemote() {
  const root = makeTmpDir('pc-qa-gate-');
  const bare = join(root, 'origin.git');
  const repo = join(root, 'repo');
  mkdirSync(bare, { recursive: true });
  mkdirSync(repo, { recursive: true });

  git(bare, ['init', '--bare']);
  git(repo, ['init']);
  git(repo, ['config', 'user.email', 'test@example.com']);
  git(repo, ['config', 'user.name', 'Test']);
  git(repo, ['remote', 'add', 'origin', bare]);

  mkdirSync(join(repo, 'docs'), { recursive: true });
  mkdirSync(join(repo, 'src'), { recursive: true });
  mkdirSync(join(repo, 'public', 'art', 'rayon-essai'), { recursive: true });
  writeFileSync(join(repo, 'docs', 'note.md'), 'init\n');
  writeFileSync(join(repo, 'src', 'style.css'), 'body { color: #000; }\n');
  writeFileSync(join(repo, 'public', 'art', 'rayon-essai', 'test.png'), makeTinyPng());

  git(repo, ['add', '.']);
  git(repo, ['commit', '-m', 'init']);
  git(repo, ['branch', '-M', 'main']);
  git(repo, ['push', '-u', 'origin', 'main']);
  return { root, bare, repo };
}

function writeManifest(repo, lotId, entries, opts = {}) {
  const lotDir = join(repo, '.qa-visuelle', lotId);
  mkdirSync(lotDir, { recursive: true });
  const manifest = {
    lotId,
    ...(opts.mode ? { mode: opts.mode } : {}),
    createdAt: new Date().toISOString(),
    ok: opts.ok ?? true,
    files: entries.map((e) => ({
      path: e.path,
      sha256: e.sha256,
      ok: e.ok ?? true,
      blockingErrors: [],
      warnings: [],
      contours: e.contours ?? null,
    })),
    boards: [{ path: 'vue.png', kind: 'overview' }],
    gameCaptures: [],
  };
  writeFileSync(join(lotDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return lotDir;
}

describe('QA visuelle gate — périmètre et analyse de commandes', () => {
  it('classe exactement les fichiers visuels (public/art/** et non public/**)', () => {
    for (const p of [
      'public/art/rayon-essai/rayon-fond.webp',
      'public\\art\\produits\\pomme.webp',
      'src/scene/products.js',
      'src/style.css',
      'src/data/places/rayon-essai.json',
      'src/data/products.json',
      'index.html',
    ]) {
      expect(isVisualFile(p), p).toBe(true);
    }
    for (const p of [
      'public/audio/pas.ogg',
      'public/favicon.ico',
      'src/core/player.js',
      'docs/SUIVI.md',
      'tools/qa_visuelle_gate.mjs',
    ]) {
      expect(isVisualFile(p), p).toBe(false);
    }
  });

  it('analyse git commit (indexé, -a, chemins explicites) et git push', () => {
    expect(parseGitCommand('git commit -m "test"')).toEqual({
      action: 'commit',
      all: false,
      paths: [],
      cwdOverride: null,
    });
    expect(parseGitCommand('git commit -am "test"')).toEqual({
      action: 'commit',
      all: true,
      paths: [],
      cwdOverride: null,
    });
    expect(parseGitCommand('git commit -m "css" -- src/style.css index.html')).toEqual({
      action: 'commit',
      all: false,
      paths: ['src/style.css', 'index.html'],
      cwdOverride: null,
    });
    expect(parseGitCommand('git commit --amend -m "x"')).toBeNull();
    expect(parseGitCommand('git push origin main')).toEqual({
      action: 'push',
      cwdOverride: null,
    });
    expect(parseGitCommand('git push --dry-run origin main')).toBeNull();
    expect(parseGitCommand('npm test')).toBeNull();
  });
});

describe('QA visuelle gate — régression de contours (nouveaux défauts uniquement)', () => {
  it('bloque un nouveau défaut mais tolère un défaut ancien stable ou amélioré', () => {
    // Nouvelle image avec escalier 30% -> bloquant
    expect(detectContourRegression({ totalEdge: 500, hardPct: 30, fringePct: 5, lightPct: 2, islands: 0, holes: 0 }, null).length).toBeGreaterThan(0);

    // Défaut ancien stable (45% -> 45%) ou amélioré (45% -> 35%) -> non bloquant
    const oldRef = { totalEdge: 500, hardPct: 45, fringePct: 48, lightPct: 22, islands: 0, holes: 0 };
    expect(detectContourRegression({ totalEdge: 500, hardPct: 45, fringePct: 48, lightPct: 22, islands: 0, holes: 0 }, oldRef)).toEqual([]);
    expect(detectContourRegression({ totalEdge: 500, hardPct: 35, fringePct: 40, lightPct: 19, islands: 0, holes: 0 }, oldRef)).toEqual([]);

    // Régression sur image propre (5% -> 26%) -> bloquant
    const cleanRef = { totalEdge: 500, hardPct: 5, fringePct: 8, lightPct: 2, islands: 0, holes: 0 };
    expect(detectContourRegression({ totalEdge: 500, hardPct: 26, fringePct: 8, lightPct: 2, islands: 0, holes: 0 }, cleanRef).length).toBeGreaterThan(0);

    // Aggravation nette d'un défaut ancien (30% -> 38%) -> bloquant
    const mildOld = { totalEdge: 500, hardPct: 30, fringePct: 10, lightPct: 5, islands: 0, holes: 0 };
    expect(detectContourRegression({ totalEdge: 500, hardPct: 38, fringePct: 10, lightPct: 5, islands: 0, holes: 0 }, mildOld).length).toBeGreaterThan(0);
  });
});

describe('QA visuelle gate — verdict et hook SubagentStop', () => {
  it('valide le format exact du verdict et rejette les verdicts incomplets', () => {
    const okMsg = `LOT: lot-test-1\nVERDICT: OK\nPLANCHES_LUES: vue.png, jeu_rayon.png\nDEFAUTS:\n- (aucun)`;
    const parsedOk = parseVerdictText(okMsg);
    expect(parsedOk.ok).toBe(true);
    expect(parsedOk.lotId).toBe('lot-test-1');
    expect(parsedOk.verdict).toBe('OK');
    expect(parsedOk.boardsRead).toEqual(['vue.png', 'jeu_rayon.png']);

    const koNoDefects = `LOT: lot-test-1\nVERDICT: KO\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)`;
    expect(parseVerdictText(koNoDefects).ok).toBe(false);

    const missingLot = `VERDICT: OK\nPLANCHES_LUES: vue.png`;
    expect(parseVerdictText(missingLot).ok).toBe(false);
  });

  it('accepte « - aucun », « - (aucun) » et « aucun » comme absence de défaut', () => {
    for (const none of ['- aucun', '- (aucun)', 'aucun', '- Aucun.', '(aucun)']) {
      const parsed = parseVerdictText(`LOT: lot-a\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n${none}`);
      expect(parsed.ok, none).toBe(true);
      expect(parsed.defects, none).toEqual([]);
      const ko = parseVerdictText(`LOT: lot-a\nVERDICT: KO\nPLANCHES_LUES: vue.png\nDEFAUTS:\n${none}`);
      expect(ko.ok, `KO + ${none}`).toBe(false);
    }
    // Un vrai défaut qui commence par « aucun » reste un défaut
    const real = parseVerdictText('LOT: lot-a\nVERDICT: KO\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- aucun contour au bord droit');
    expect(real.defects).toEqual(['- aucun contour au bord droit']);
  });

  it('enregistre attestation.json via handleSubagentStop et ignore les autres sous-agents', () => {
    const tmp = makeTmpDir('pc-subagent-stop-');
    const sha = sha256Buffer(Buffer.from('css'));
    writeManifest(tmp, 'lot-sub-1', [{ path: 'src/style.css', sha256: sha }]);

    const ignored = handleSubagentStop({ agent_type: 'research', last_assistant_message: 'rien' }, { repoRoot: tmp });
    expect(ignored.handled).toBe(false);

    const res = handleSubagentStop(
      {
        agent_type: 'visual-inspector',
        last_assistant_message: 'LOT: lot-sub-1\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)',
      },
      { repoRoot: tmp },
    );
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(true);
    const saved = JSON.parse(readFileSync(res.attestationPath, 'utf8'));
    expect(saved.lotId).toBe('lot-sub-1');
    expect(saved.verdict).toBe('OK');
    expect(saved.files['src/style.css']).toBe(sha);
    expect(saved.source).toBe('claude-subagent-stop');

    // Lot aveugle refusé
    writeManifest(tmp, 'lot-blind', [{ path: 'src/style.css', sha256: sha }], { mode: 'cas-b-aveugle' });
    const blindRes = recordAttestation({
      repoRoot: tmp,
      rawMessage: 'LOT: lot-blind\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)',
    });
    expect(blindRes.ok).toBe(false);
  });

  // Séance du 07/12/2026 : l'inspecteur rend son rapport par l'outil SubagentHandback ;
  // son dernier message n'est donc pas du texte et le verdict n'arrivait pas au hook.
  function writeSubagentTranscript(dir, name, handbackMessage, opts = {}) {
    const entries = [
      // Un verdict « OK » glissé dans un message utilisateur ou un résultat d'outil ne compte jamais.
      { type: 'user', message: { role: 'user', content: 'LOT: lot-hb\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)' } },
      { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', name: 'Read', input: { file_path: 'vue.png' } }] } },
      { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: 'VERDICT: OK' }] } },
      { type: 'api-request-blob', message: { role: 'assistant', content: [{ type: 'text', text: 'LOT: lot-hb\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)' }] } },
      { type: 'assistant', message: { role: 'assistant', content: [{ type: 'thinking', thinking: '' }] } },
      { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', name: 'SubagentHandback', input: { message: handbackMessage } }] } },
      { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: '' }] } },
    ];
    const path = join(dir, name);
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, entries.map((e) => JSON.stringify(e)).join('\n') + (opts.truncatedTail ? '\n{"type":"assi' : '\n'));
    return path;
  }

  it('retrouve le verdict dans l’appel SubagentHandback du compte rendu quand le dernier message n’est pas du texte', () => {
    const tmp = makeTmpDir('pc-subagent-handback-');
    const sha = sha256Buffer(Buffer.from('cafe'));
    writeManifest(tmp, 'lot-hb', [{ path: 'public/art/produits/cafe.webp', sha256: sha }]);
    const verdict = 'LOT: lot-hb\nVERDICT: KO\nPLANCHES_LUES: manifest.json, vue.png\nDEFAUTS:\n1. [vue.png | bord droit] Silhouette coupée par le cadre.';
    const transcript = writeSubagentTranscript(tmp, 'agent.jsonl', verdict, { truncatedTail: true });

    const res = handleSubagentStop(
      { agent_type: 'visual-inspector', last_assistant_message: '', agent_transcript_path: transcript },
      { repoRoot: tmp },
    );
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(true);
    expect(res.verdictSource).toBe('transcript:SubagentHandback');
    const saved = JSON.parse(readFileSync(res.attestationPath, 'utf8'));
    expect(saved.verdict).toBe('KO');
    expect(saved.defects).toHaveLength(1);
    expect(saved.files['public/art/produits/cafe.webp']).toBe(sha);
  });

  it('garde last_assistant_message quand il porte un verdict, et ne lit le compte rendu qu’en repli', () => {
    const tmp = makeTmpDir('pc-subagent-prio-');
    writeManifest(tmp, 'lot-hb', [{ path: 'src/style.css', sha256: sha256Buffer(Buffer.from('css')) }]);
    const transcript = writeSubagentTranscript(
      tmp,
      'agent.jsonl',
      'LOT: lot-hb\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)',
    );
    const res = handleSubagentStop(
      {
        agent_type: 'visual-inspector',
        last_assistant_message: 'LOT: lot-hb\nVERDICT: KO\nPLANCHES_LUES: vue.png\nDEFAUTS:\n1. [vue.png | haut] bord coupé',
        agent_transcript_path: transcript,
      },
      { repoRoot: tmp },
    );
    expect(res.ok).toBe(true);
    expect(res.verdictSource).toBe('last_assistant_message');
    expect(res.attestation.verdict).toBe('KO');
  });

  it('retrouve le compte rendu du sous-agent à partir du transcript de la session et de agent_id', () => {
    const tmp = makeTmpDir('pc-subagent-derive-');
    writeManifest(tmp, 'lot-hb', [{ path: 'src/style.css', sha256: sha256Buffer(Buffer.from('css')) }]);
    const verdict = 'LOT: lot-hb\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)';
    writeSubagentTranscript(tmp, join('session-1', 'subagents', 'agent-abc123.jsonl'), verdict);

    const res = handleSubagentStop(
      { agent_type: 'visual-inspector', agent_id: 'abc123', transcript_path: join(tmp, 'session-1.jsonl') },
      { repoRoot: tmp },
    );
    expect(res.ok).toBe(true);
    expect(res.attestation.verdict).toBe('OK');
  });

  it('retourne le code 2 en CLI SubagentStop quand visual-inspector rend un verdict mal formé, et le note au journal', () => {
    const tmp = makeTmpDir('pc-subagent-cli-');
    const hookPath = resolve('.claude/hooks/qa-visuelle-attestation.mjs');
    const res = spawnSync(process.execPath, [hookPath], {
      input: JSON.stringify({ agent_type: 'visual-inspector', last_assistant_message: 'Tout est bon !', cwd: tmp }),
      encoding: 'utf8',
    });
    expect(res.status).toBe(2);
    expect(res.stderr).toContain('Verdict de visual-inspector invalide');
    const log = readFileSync(join(tmp, '.qa-visuelle', 'hook-subagentstop.log'), 'utf8').trim().split('\n');
    const last = JSON.parse(log.at(-1));
    expect(last.ok).toBe(false);
    expect(last.agentType).toBe('visual-inspector');
  });
});

describe('QA visuelle gate — intégration Git réelle (commit & push)', () => {
  it('n’inspecte que les fichiers qui partent, bloque sans attestation, autorise avec lot + attestation OK', () => {
    const { repo } = initTempRepoWithRemote();

    // Modifier un fichier visuel (non indexé) et un fichier non visuel (indexé)
    writeFileSync(join(repo, 'src', 'style.css'), 'body { color: #111; }\n');
    writeFileSync(join(repo, 'docs', 'note.md'), 'maj doc\n');
    git(repo, ['add', 'docs/note.md']);

    // 1. Commit normal -> seul docs/note.md part -> allow !
    expect(checkGitCommandQaGate('git commit -m "doc"', { cwd: repo }).decision).toBe('allow');
    expect(checkCommand('git commit -m "doc"', { cwd: repo }).decision).toBe('allow');
    expect(checkClaude('git commit -m "doc"', { cwd: repo })[0]).toBe('allow');

    // 2. Commit -a ou chemin explicite -> src/style.css part sans lot -> deny !
    expect(checkGitCommandQaGate('git commit -am "tout"', { cwd: repo }).decision).toBe('deny');
    expect(checkGitCommandQaGate('git commit -m "css" src/style.css', { cwd: repo }).decision).toBe('deny');
    expect(checkCommand('git commit -am "tout"', { cwd: repo }).decision).toBe('deny');
    expect(checkClaude('git commit -am "tout"', { cwd: repo })[0]).toBe('deny');

    // 3. Indexer src/style.css sans attestation -> deny
    git(repo, ['add', 'src/style.css']);
    expect(checkGitCommandQaGate('git commit -m "css"', { cwd: repo }).decision).toBe('deny');

    // 4. Lot avec VERDICT: KO -> demande d'accord à l'écran (ask côté Claude, force_ask côté Antigravity) avec les défauts listés !
    const cssSha = sha256Buffer(readFileSync(join(repo, 'src', 'style.css')));
    writeManifest(repo, 'lot-ko', [{ path: 'src/style.css', sha256: cssSha }]);
    recordAttestation({
      repoRoot: repo,
      rawMessage: 'LOT: lot-ko\nVERDICT: KO\nPLANCHES_LUES: vue.png\nDEFAUTS:\n1. [src/style.css | global] couleur — contraste trop faible',
    });
    const koGate = checkGitCommandQaGate('git commit -m "css"', { cwd: repo });
    expect(koGate.decision).toBe('ask');
    expect(koGate.reason).toContain('contraste trop faible');
    const koAgy = checkCommand('git commit -m "css"', { cwd: repo });
    expect(koAgy.decision).toBe('force_ask');
    expect(koAgy.reason).toContain('contraste trop faible');
    const [koClaudeDec, koClaudeReason] = checkClaude('git commit -m "css"', { cwd: repo });
    expect(koClaudeDec).toBe('ask');
    expect(koClaudeReason).toContain('contraste trop faible');

    // 5. Nouvelle inspection plus récente avec VERDICT: OK et SHA exact : le KO de la même version
    //    fait toujours foi -> ask (décision de l'auteur du 07/12/2026 : un OK ne passe seul que si
    //    aucune inspection de cette version n'a dit KO).
    writeManifest(repo, 'lot-ok', [{ path: 'src/style.css', sha256: cssSha }]);
    const okRec = recordAttestation({
      repoRoot: repo,
      rawMessage: 'LOT: lot-ok\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)',
    });
    const okAtt = JSON.parse(readFileSync(okRec.attestationPath, 'utf8'));
    okAtt.recordedAt = new Date(Date.now() + 2000).toISOString();
    writeFileSync(okRec.attestationPath, JSON.stringify(okAtt, null, 2));
    const koThenOk = checkGitCommandQaGate('git commit -m "css"', { cwd: repo });
    expect(koThenOk.decision).toBe('ask');
    expect(koThenOk.reason).toContain('contraste trop faible');
    expect(koThenOk.reason).toContain('lot-ko');

    // 5 bis. Même lot réinspecté : un KO suivi d'un OK dans le même lot reste mémorisé -> ask
    writeManifest(repo, 'lot-meme', [{ path: 'src/style.css', sha256: cssSha }]);
    rmSync(join(repo, '.qa-visuelle', 'lot-ko'), { recursive: true, force: true });
    rmSync(join(repo, '.qa-visuelle', 'lot-ok'), { recursive: true, force: true });
    recordAttestation({
      repoRoot: repo,
      rawMessage: 'LOT: lot-meme\nVERDICT: KO\nPLANCHES_LUES: vue.png\nDEFAUTS:\n1. [src/style.css | titre] trop petit',
    });
    const sameLot = recordAttestation({
      repoRoot: repo,
      rawMessage: 'LOT: lot-meme\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- aucun',
    });
    expect(sameLot.attestation.verdict).toBe('OK');
    expect(sameLot.attestation.history.map((h) => h.verdict)).toEqual(['KO']);
    const sameLotGate = checkGitCommandQaGate('git commit -m "css"', { cwd: repo });
    expect(sameLotGate.decision).toBe('ask');
    expect(sameLotGate.reason).toContain('trop petit');

    // 5 ter. L'auteur retire le KO (et ses traces) : seul l'OK reste -> allow
    rmSync(join(repo, '.qa-visuelle', 'lot-meme'), { recursive: true, force: true });
    writeManifest(repo, 'lot-ok', [{ path: 'src/style.css', sha256: cssSha }]);
    recordAttestation({
      repoRoot: repo,
      rawMessage: 'LOT: lot-ok\nVERDICT: OK\nPLANCHES_LUES: vue.png\nDEFAUTS:\n- (aucun)',
    });
    expect(checkGitCommandQaGate('git commit -m "css"', { cwd: repo }).decision).toBe('allow');

    // 6. Si le fichier change après le pack (SHA différent) -> redevient deny !
    writeFileSync(join(repo, 'src', 'style.css'), 'body { color: #222; }\n');
    git(repo, ['add', 'src/style.css']);
    expect(checkGitCommandQaGate('git commit -m "css modifie"', { cwd: repo }).decision).toBe('deny');

    // 7. Remettre le contenu attesté, commiter, puis vérifier git push (lot conservé dans .qa-visuelle/)
    writeFileSync(join(repo, 'src', 'style.css'), 'body { color: #111; }\n');
    git(repo, ['add', 'src/style.css']);
    git(repo, ['commit', '-m', 'css valide']);
    expect(checkGitCommandQaGate('git push origin main', { cwd: repo }).decision).toBe('allow');

    // 8. Si .qa-visuelle/ est effacé avant le push -> deny !
    rmSync(join(repo, '.qa-visuelle'), { recursive: true, force: true });
    expect(checkGitCommandQaGate('git push origin main', { cwd: repo }).decision).toBe('deny');
  }, 20_000);
});
