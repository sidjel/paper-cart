// Garde-fou des prompts d'images et de vidéos pour Claude Code (demande de l'auteur, séance 118), lancé avant
// chaque écriture (Write, Edit) : refuse un fichier de prompt d'_assets_stock/ si la documentation officielle de
// l'outil visé n'a pas été relue récemment (logique et réglages : tools/prompt_docs_gate.mjs).
// Entrée : JSON sur stdin ({ tool_input: { file_path, content | new_string | edits } }).
// Sortie : JSON « deny » = refusé ; rien = autorisé.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPromptWrite } from '../../tools/prompt_docs_gate.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8'))?.tool_input ?? {};
} catch {
  process.exit(0); // entrée illisible : on ne bloque pas une écriture ordinaire
}
const text = [input.content, input.new_string, ...(input.edits ?? []).map((e) => e?.new_string)].filter(Boolean).join('\n');
const r = checkPromptWrite(input.file_path, text, { root });
if (r.decision === 'deny') {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: r.reason } }));
}
process.exit(0);
