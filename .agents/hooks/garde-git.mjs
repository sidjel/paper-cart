// Garde-fou PreToolUse pour Antigravity Desktop (.agents/hooks.json).
// - BLOQUE (deny) la réécriture de l'historique Git : push forcé (+branche, -f, -uf, --force*),
//   reset --hard, rebase, commit --amend, filter-branch, filter-repo, replace.
// - BLOQUE (deny) un `git commit` ou `git push` embarquant des fichiers visuels sans inspection liée
//   aux empreintes, ou en cas de plantage interne du garde-fou (fail-closed).
// - DEMANDE L'ACCORD (force_ask) pour :
//   * une livraison dont la dernière inspection liée est KO (avec les défauts listés) ;
//   * git clean (peut supprimer des fichiers ignorés par Git, dont _assets_stock/) ;
//   * toute modification (outil d'édition ou commande shell/PowerShell) de :
//     - docs/VISION.md
//     - tests/e2e/comptages-limites.json
//     - GEMINI.md, CLAUDE.md, .agents/rules/* et .agents/agents/*
//     - .agents/hooks.json et .agents/hooks/* (auto-protection du garde-fou)
//     - .claude/*, .github/workflows/* et tools/qa_visuelle_*.mjs.
// Contrat officiel PreToolUse : JSON sur stdin ({ toolCall: { name, args } }),
// JSON sur stdout ({ decision: "allow" | "deny" | "force_ask", reason? }).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkGitCommandQaGate } from '../../tools/qa_visuelle_gate.mjs';

const PROTECTED_CMD_PATH =
  /(?:VISION|GEMINI|CLAUDE)\.md|comptages-limites\.json|\.agents[\\/](?:hooks(?:\.json|[\\/]|$)|rules(?:[\\/]|$)|agents(?:[\\/]|$))|\.claude(?:[\\/]|$)|\.github[\\/]workflows(?:[\\/]|$)|tools[\\/]qa_visuelle_[^\\/\s"']*\.mjs/i;
const SHELL_WRITER =
  /(>|>>|\bsed\s+-i|\btee\b|\bpython3?\b|\bnode\b|\bperl\b|\bmv\b|\bcp\b|\brm\b|\btruncate\b|\bgit(?:\.exe)?\s+(?:checkout|restore|rm|mv)\b|\b(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|clear-content|rename-item|sc|ac|ri|mi|cpi|ni|del|erase|rd|rmdir)\b)/i;

const EDIT_TOOLS = /^(?:edit_file|write_file|replace_file_content|multi_replace_file_content|write_to_file)$/i;

export function checkCommand(command, opts = {}) {
  const full = String(command ?? '');
  const segments = full.split(/[;&|\r\n]+/);

  for (const raw of segments) {
    const seg = ` ${raw.replace(/\s+/g, ' ').trim()} `;
    if (!/\bgit(?:\.exe)?\s/i.test(seg)) continue;

    if (/\bgit(?:\.exe)?\s+(?:-\S+\s+)*push\b.*(?:\s--force\b|\s--force-with-lease\b|\s--force-if-includes\b|\s-[a-zA-Z]*f[a-zA-Z]*\b|\s\+\S+)/i.test(seg)) {
      return { decision: 'deny', reason: "push forcé interdit (réécrit l'historique publié)" };
    }
    if (/\bgit(?:\.exe)?\s+(?:-\S+\s+)*reset\b.*\s--hard\b/i.test(seg)) {
      return { decision: 'deny', reason: 'git reset --hard interdit (corriger par un nouveau commit ou git revert)' };
    }
    if (/\bgit(?:\.exe)?\s+(?:-\S+\s+)*rebase\b/i.test(seg)) {
      return { decision: 'deny', reason: "git rebase interdit (réécrit l'historique)" };
    }
    if (/\bgit(?:\.exe)?\s+(?:-\S+\s+)*commit\b.*\s--amend\b/i.test(seg)) {
      return { decision: 'deny', reason: "git commit --amend interdit (réécrit l'historique)" };
    }
    if (/\bgit(?:\.exe)?\s+(?:-\S+\s+)*(?:filter-branch|filter-repo|replace)\b/i.test(seg)) {
      return { decision: 'deny', reason: "réécriture de l'historique Git interdite" };
    }
    if (/\bgit(?:\.exe)?\s+(?:-\S+\s+)*clean\b/i.test(seg)) {
      return { decision: 'force_ask', reason: "git clean peut effacer des fichiers non suivis ou ignorés (dont _assets_stock/) : accord de l'auteur requis" };
    }
  }

  const normalized = ` ${full.replace(/\s+/g, ' ')} `;
  // L'appel normal `node tools/qa_visuelle_*.mjs ...` exécute l'outil sans le modifier : on ne demande pas l'accord pour l'exécuter.
  const isRunningQaToolOnly =
    /^\s*node(?:\.exe)?\s+["']?tools[\\/]qa_visuelle_[^\\/\s"']*\.mjs["']?(?:\s|$)/i.test(full) &&
    !/(>|>>|\bsed\s+-i|\btee\b|\bmv\b|\bcp\b|\brm\b|\btruncate\b|\b(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|clear-content|rename-item|sc|ac|ri|mi|cpi|ni|del|erase|rd|rmdir)\b)/i.test(normalized) &&
    !/(?:VISION|GEMINI|CLAUDE)\.md|comptages-limites\.json|\.agents[\\/](?:hooks|rules|agents)|\.claude(?:[\\/]|$)|\.github[\\/]workflows/i.test(normalized);

  if (!isRunningQaToolOnly && PROTECTED_CMD_PATH.test(normalized) && SHELL_WRITER.test(normalized)) {
    return {
      decision: 'force_ask',
      reason: "cette commande peut modifier un fichier protégé (docs/VISION.md, tests/e2e/comptages-limites.json, GEMINI.md, CLAUDE.md, .agents/, .claude/, .github/workflows/ ou tools/qa_visuelle_*.mjs) : accord de l'auteur requis",
    };
  }

  try {
    const qaGate = opts.qaGate ?? checkGitCommandQaGate;
    const qa = qaGate(full, opts);
    if (qa.decision === 'deny') {
      return { decision: 'deny', reason: qa.reason };
    }
    if (qa.decision === 'ask') {
      return { decision: 'force_ask', reason: qa.reason };
    }
  } catch (err) {
    return {
      decision: 'deny',
      reason: `erreur interne de la barrière QA visuelle (blocage par sécurité) : ${err?.message ?? String(err)}`,
    };
  }

  return { decision: 'allow' };
}

export function checkFileEdit(filePath) {
  const norm = String(filePath ?? '').replace(/\\/g, '/');
  if (/(?:^|\/)docs\/VISION\.md$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification de docs/VISION.md : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)tests\/e2e\/comptages-limites\.json$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification de tests/e2e/comptages-limites.json : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)GEMINI\.md$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification de GEMINI.md : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)CLAUDE\.md$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification de CLAUDE.md : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)\.agents\/rules\/.+$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification d'une règle .agents/rules/ : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)\.agents\/agents\/.+$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification d'un sous-agent .agents/agents/ : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)\.agents\/hooks\.json$/i.test(norm) || /(?:^|\/)\.agents\/hooks\/.+$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification du garde-fou .agents/hooks : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)\.claude\/.+$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification de la configuration .claude/ : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)\.github\/workflows\/.+$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification d'un workflow CI .github/workflows/ : accord explicite de l'auteur requis" };
  }
  if (/(?:^|\/)tools\/qa_visuelle_[^/]+\.mjs$/i.test(norm)) {
    return { decision: 'force_ask', reason: "modification d'un outil de la barrière QA visuelle (tools/qa_visuelle_*.mjs) : accord explicite de l'auteur requis" };
  }
  return { decision: 'allow' };
}

export function evaluatePayload(payload, opts = {}) {
  const name = payload?.toolCall?.name ?? '';
  const args = payload?.toolCall?.args ?? {};
  if (name === 'run_command') {
    return checkCommand(args.CommandLine ?? args.command ?? '', opts);
  }
  if (EDIT_TOOLS.test(name)) {
    return checkFileEdit(args.Path ?? args.TargetFile ?? args.path ?? '');
  }
  return { decision: 'allow' };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replace(/\//g, '\\').toLowerCase()
  || process.argv[1]?.replace(/\\/g, '/').endsWith('/.agents/hooks/garde-git.mjs');

if (isMain) {
  let payload = null;
  try {
    payload = JSON.parse(readFileSync(0, 'utf8'));
  } catch (err) {
    process.stdout.write(JSON.stringify({
      decision: 'deny',
      reason: `entrée JSON illisible dans .agents/hooks/garde-git.mjs (blocage par sécurité) : ${err?.message ?? String(err)}`,
    }));
    process.exit(0);
  }
  try {
    const result = evaluatePayload(payload);
    process.stdout.write(JSON.stringify(result));
  } catch (err) {
    process.stdout.write(JSON.stringify({
      decision: 'deny',
      reason: `erreur interne dans .agents/hooks/garde-git.mjs (blocage par sécurité) : ${err?.message ?? String(err)}`,
    }));
  }
  process.exit(0);
}
