// Garde-fou des prompts d'images et de vidéos pour Antigravity Desktop (.agents/hooks.json, séance 118) : refuse
// d'écrire un fichier de prompt d'_assets_stock/ si la documentation officielle de l'outil visé n'a pas été relue
// récemment (logique et réglages : tools/prompt_docs_gate.mjs, partagée avec Claude Code).
// Contrat officiel PreToolUse : JSON sur stdin ({ toolCall: { name, args } }),
// JSON sur stdout ({ decision: "allow" | "deny", reason? }).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPromptWrite } from '../../tools/prompt_docs_gate.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
let out = { decision: 'allow' };
try {
  const args = JSON.parse(readFileSync(0, 'utf8'))?.toolCall?.args ?? {};
  const file = args.Path ?? args.TargetFile ?? args.path ?? args.file_path ?? '';
  // Tout le texte écrit, quel que soit le nom du champ de l'outil d'édition.
  const text = Object.values(args).flatMap((v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.map((x) => JSON.stringify(x)) : [])).join('\n');
  out = checkPromptWrite(file, text, { root });
} catch {
  out = { decision: 'allow' }; // entrée illisible : on ne bloque pas une écriture ordinaire
}
process.stdout.write(JSON.stringify(out));
