// Hook SubagentStop de Claude Code (.claude/settings.json).
// Quand le sous-agent `visual-inspector` se termine, analyse son verdict (`last_assistant_message`)
// et écrit `.qa-visuelle/<lotId>/attestation.json` liée aux empreintes SHA-256 du manifeste.
// Entrée : JSON sur stdin ({ agent_type, last_assistant_message, cwd? }).
// Sortie : code 0 si ignoré ou enregistré ; code 2 + stderr si le verdict est mal formé.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recordAttestation } from '../../tools/qa_visuelle_gate.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function handleSubagentStop(payload, opts = {}) {
  const agentType = String(payload?.agent_type ?? '');
  if (!/^(?:.*:)?visual-inspector$/i.test(agentType)) {
    return { handled: false, ok: true };
  }
  const rawMessage = String(payload?.last_assistant_message ?? '');
  const repoRoot = opts.repoRoot ?? payload?.cwd ?? REPO_ROOT;
  const res = recordAttestation({
    repoRoot,
    qaRoot: opts.qaRoot,
    rawMessage,
    source: 'claude-subagent-stop',
    agentType,
  });
  return { handled: true, ...res };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  let payload = null;
  try {
    payload = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    process.exit(0);
  }
  const res = handleSubagentStop(payload);
  if (!res.handled) process.exit(0);
  if (!res.ok) {
    process.stderr.write(
      `Verdict de visual-inspector invalide (format attendu par .agents/skills/qa-visuelle/SKILL.md §3) : ${res.errors.join(' ; ')}.`,
    );
    process.exit(2);
  }
  process.exit(0);
}
