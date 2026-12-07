// Garde-fou de Claude Code (demande de l'auteur, séance 53), lancé avant chaque commande du terminal.
// - BLOQUE la réécriture de l'historique Git : push forcé, reset --hard, rebase, amend, filter-branch.
// - BLOQUE un `git commit` ou `git push` embarquant des fichiers visuels sans inspection liée aux empreintes,
//   ou en cas de plantage interne du garde-fou (fail-closed).
// - DEMANDE l'accord de l'auteur (ask) si la dernière inspection liée est KO (avec la liste des défauts),
//   pour `git clean`, pour toute auto-attestation (`--attest` ou écriture dans `.qa-visuelle/`),
//   et avant toute commande qui écrit dans un fichier protégé (docs/VISION.md, tests/e2e/comptages-limites.json,
//   GEMINI.md, CLAUDE.md, .agents/rules/, .agents/agents/, .agents/hooks*, .claude/settings.json,
//   .claude/hooks/, .claude/agents/, .github/workflows/, tools/qa_visuelle_*.mjs).
// Entrée : JSON sur stdin ({ tool_input: { command } }). Sortie : code 2 + message = bloqué ;
// JSON « ask » = demander ; rien = autorisé.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkGitCommandQaGate } from '../../tools/qa_visuelle_gate.mjs';

const PROTECTED_CMD_PATH =
  /(?:VISION|GEMINI|CLAUDE)\.md|comptages-limites\.json|\.agents[\\/](?:hooks(?:\.json|[\\/]|$)|rules(?:[\\/]|$)|agents(?:[\\/]|$))|\.claude[\\/](?:settings\.json|hooks(?:[\\/]|$)|agents(?:[\\/]|$))|\.github[\\/]workflows(?:[\\/]|$)|tools[\\/]qa_visuelle_[^\\/\s"']*\.mjs/i;
const QA_VISUELLE_DIR = /(?:^|[\s"'/\\])\.qa-visuelle(?:[\\/]|$)/i;
const SHELL_WRITER =
  /(>|>>|\bsed\s+-i|\btee\b|\bpython3?\b|\bnode\b|\bperl\b|\bmv\b|\bcp\b|\brm\b|\btruncate\b|\bgit(?:\.exe)?\s+(?:checkout|restore|rm|mv)\b|\b(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|clear-content|rename-item|sc|ac|ri|mi|cpi|ni|del|erase|rd|rmdir)\b)/i;

export function check(command, opts = {}) {
  const c = ` ${String(command ?? '').replace(/\s+/g, ' ')} `;
  const git = /(^|[;&|(\s])git(?:\.exe)?\s/i.test(c);
  if (git) {
    if (/\bgit(?:\.exe)?\s(?:-\S+\s)*push\b[^;&|]*(\s--force\b|\s--force-with-lease\b|\s--force-if-includes\b|\s-f\b|\s-\w*f\w*\b|\s\+\S+)/i.test(c)) {
      return ['deny', 'push forcé interdit (réécrit l’historique publié)'];
    }
    if (/\bgit(?:\.exe)?\s(?:-\S+\s)*reset\b[^;&|]*\s--hard\b/i.test(c)) {
      return ['deny', 'git reset --hard interdit (corriger par un nouveau commit ou git revert)'];
    }
    if (/\bgit(?:\.exe)?\s(?:-\S+\s)*rebase\b/i.test(c)) {
      return ['deny', 'git rebase interdit (réécrit l’historique)'];
    }
    if (/\bgit(?:\.exe)?\s(?:-\S+\s)*commit\b[^;&|]*\s--amend\b/i.test(c)) {
      return ['deny', 'git commit --amend interdit (réécrit l’historique)'];
    }
    if (/\bgit(?:\.exe)?\s(?:-\S+\s)*(filter-branch|filter-repo|replace)\b/i.test(c)) {
      return ['deny', 'réécriture de l’historique interdite'];
    }
    if (/\bgit(?:\.exe)?\s(?:-\S+\s)*clean\b/i.test(c)) {
      return ['ask', 'git clean peut effacer des fichiers non suivis ou ignorés (dont _assets_stock/) : accord de l’auteur requis'];
    }
  }
  if (/(?:^|\s)--attest(?:\s|$|=)/i.test(c) || (QA_VISUELLE_DIR.test(c) && SHELL_WRITER.test(c))) {
    return ['ask', 'côté Claude, l’attestation QA visuelle doit venir du hook SubagentStop (pas de --attest ni d’écriture manuelle dans .qa-visuelle/) : accord de l’auteur requis'];
  }
  const isRunningQaToolOnly =
    /^\s*node(?:\.exe)?\s+["']?tools[\\/]qa_visuelle_[^\\/\s"']*\.mjs["']?(?:\s|$)/i.test(String(command ?? '')) &&
    !/(>|>>|\bsed\s+-i|\btee\b|\bmv\b|\bcp\b|\brm\b|\btruncate\b|\b(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|clear-content|rename-item|sc|ac|ri|mi|cpi|ni|del|erase|rd|rmdir)\b)/i.test(c) &&
    !/(?:VISION|GEMINI|CLAUDE)\.md|comptages-limites\.json|\.agents[\\/](?:hooks|rules|agents)|\.claude[\\/](?:settings\.json|hooks|agents)|\.github[\\/]workflows/i.test(c);

  if (!isRunningQaToolOnly && PROTECTED_CMD_PATH.test(c) && SHELL_WRITER.test(c)) {
    return ['ask', 'cette commande peut modifier un fichier protégé (VISION.md, comptages-limites.json, GEMINI.md, CLAUDE.md, .agents/, .claude/, .github/workflows/ ou tools/qa_visuelle_*.mjs) : accord de l’auteur requis'];
  }
  if (git) {
    try {
      const qaGate = opts.qaGate ?? checkGitCommandQaGate;
      const qa = qaGate(command, opts);
      if (qa.decision === 'deny') return ['deny', qa.reason];
      if (qa.decision === 'ask') return ['ask', qa.reason];
    } catch (err) {
      if (/\bgit(?:\.exe)?\s(?:-\S+\s)*(?:commit|push)\b/i.test(c)) {
        return ['deny', `erreur interne de la barrière QA visuelle (blocage par sécurité) : ${err?.message ?? String(err)}`];
      }
      return ['deny', `erreur interne du garde-fou Git : ${err?.message ?? String(err)}`];
    }
  }
  return ['allow', ''];
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  let command = '';
  try {
    const raw = readFileSync(0, 'utf8');
    const parsed = JSON.parse(raw);
    command = parsed?.tool_input?.command ?? '';
  } catch (err) {
    process.stderr.write(`Bloqué par .claude/hooks/garde-git.mjs : entrée JSON illisible (${err?.message ?? String(err)}).`);
    process.exit(2);
  }
  let decision;
  let reason;
  try {
    [decision, reason] = check(command);
  } catch (err) {
    process.stderr.write(`Bloqué par .claude/hooks/garde-git.mjs (erreur interne) : ${err?.message ?? String(err)}.`);
    process.exit(2);
  }
  if (decision === 'deny') {
    process.stderr.write(`Bloqué par .claude/hooks/garde-git.mjs : ${reason}.`);
    process.exit(2);
  }
  if (decision === 'ask') {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: reason } }));
  }
  process.exit(0);
}
