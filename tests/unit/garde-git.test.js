import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { check } from '../../.claude/hooks/garde-git.mjs';

const CLAUDE_HOOK = resolve('.claude/hooks/garde-git.mjs');

describe('garde-fou de Claude Code (.claude/hooks/garde-git.mjs)', () => {
  it('bloque la réécriture de l’historique, où que soit l’option', () => {
    for (const c of [
      'git push --force',
      'git push -u origin HEAD:main --force',
      'git push -f origin main',
      'cd x && git push origin +main',
      'git push --force-with-lease origin main',
      'git reset --hard HEAD~1',
      'git rebase -i HEAD~3',
      'git commit --amend -m x',
      'git filter-branch --tree-filter x',
    ]) expect(check(c)[0], c).toBe('deny');
  });
  it('laisse passer le travail normal et l’exécution des outils QA', () => {
    for (const c of [
      'git push -u origin HEAD:main',
      'git commit -q -m "Message : force du filtre"',
      'git log --oneline -3',
      'git reset HEAD fichier',
      'npm test',
      'cat docs/VISION.md',
      'cat GEMINI.md',
      'cat .agents/rules/scene.md',
      'cat .qa-visuelle/lot1/manifest.json',
      'grep -n x tests/e2e/comptages-limites.json',
      'node tools/qa_visuelle_pack.mjs public/art/rayon-essai/rayon-fond.webp --ref git:HEAD',
      'node tools/qa_visuelle_check.mjs --ci',
    ]) expect(check(c)[0], c).toBe('allow');
  });
  it('demande l’accord avant git clean, toute auto-attestation (--attest / .qa-visuelle/) ou écriture dans un fichier protégé', () => {
    for (const c of [
      'git clean -fd',
      'git clean -fdx',
      'node tools/qa_visuelle_gate.mjs --attest',
      'node tools/qa_visuelle_gate.mjs --attest --file v.txt',
      'echo "{}" > .qa-visuelle/lot1/attestation.json',
      "python3 -c \"open('.qa-visuelle/lot1/attestation.json','w')\"",
      "python3 -c \"open('docs/VISION.md','w')\"",
      'sed -i s/a/b/ tests/e2e/comptages-limites.json',
      'echo x > docs/VISION.md',
      'echo x > GEMINI.md',
      'sed -i s/a/b/ CLAUDE.md',
      'rm .agents/rules/scene.md',
      'git checkout -- .agents/rules/core.md',
      'rm .agents/agents/visual-inspector.md',
      'echo x > .agents/agents/visual-inspector.md',
      'echo x > .agents/hooks.json',
      'rm .agents/hooks/garde-git.mjs',
      'echo x > .claude/settings.json',
      'rm .claude/hooks/garde-git.mjs',
      'echo x > .claude/agents/visual-inspector.md',
      'echo x > .github/workflows/deploy.yml',
      'echo x > tools/qa_visuelle_gate.mjs',
      "node -e \"require('fs').writeFileSync('tools/qa_visuelle_check.mjs','')\"",
    ]) {
      expect(check(c)[0], c).toBe('ask');
    }
  });
  it('bloque par sécurité (fail-closed) si la barrière QA plante ou si stdin est illisible', () => {
    const [dec, reason] = check('git commit -m "x"', {
      qaGate: () => { throw new Error('module introuvable simulé'); },
    });
    expect(dec).toBe('deny');
    expect(reason).toContain('module introuvable simulé');

    const [decPush] = check('git push origin main', {
      qaGate: () => { throw new Error('crash simulé'); },
    });
    expect(decPush).toBe('deny');

    const badStdin = spawnSync(process.execPath, [CLAUDE_HOOK], {
      input: '{json-invalide',
      encoding: 'utf8',
    });
    expect(badStdin.status).toBe(2);
    expect(badStdin.stderr).toContain('Bloqué');
  });
});
