// Garde-fou des prompts d'images et de vidéos (demande de l'auteur, séance 118) : un prompt écrit pour un outil
// (Gemini Omni, Nano Banana, ChatGPT Images) doit suivre sa documentation officielle, relue récemment. Chaque outil a
// un résumé daté dans tools/docs-ia/ (« Relue le : AAAA-MM-JJ »). Écrire un fichier de prompt d'_assets_stock/ est
// refusé si le résumé d'un outil qu'il vise a plus de MAX_AGE_DAYS jours : il faut d'abord relire les pages
// officielles, corriger le résumé, puis changer sa date.
// Utilisé par .claude/hooks/garde-prompts.mjs (Claude Code) et .agents/hooks/garde-prompts.mjs (Antigravity).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const MAX_AGE_DAYS = 7;

export const DOCS = [
  { tool: 'Gemini Omni', file: 'tools/docs-ia/gemini-omni.md', match: /(^|[^a-z])omni([^a-z]|$)/i },
  { tool: 'Nano Banana', file: 'tools/docs-ia/nano-banana.md', match: /nano[\s_-]?banana/i },
  { tool: 'ChatGPT Images', file: 'tools/docs-ia/chatgpt-images.md', match: /chatgpt|gpt[\s_-]?image/i },
];

// Un fichier de prompt : un .md d'_assets_stock/ dont le nom contient « prompt ».
export function isPromptFile(filePath) {
  const p = String(filePath ?? '').replace(/\\/g, '/');
  return /(^|\/)_assets_stock\//i.test(p) && /prompt[^/]*\.md$/i.test(p);
}

export function readReviewDate(text) {
  const m = /Relue le\s*:\s*(\d{4})-(\d{2})-(\d{2})/.exec(String(text ?? ''));
  return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null;
}

// filePath : fichier écrit ; text : contenu écrit (ou remplacé) ; root : racine du dépôt.
// Renvoie { decision: 'allow' } ou { decision: 'deny', reason }.
export function checkPromptWrite(filePath, text, { root = process.cwd(), now = new Date(), read = (f) => readFileSync(f, 'utf8') } = {}) {
  if (!isPromptFile(filePath)) return { decision: 'allow' };
  const name = String(filePath).replace(/\\/g, '/').split('/').pop();
  const haystack = `${name}\n${text ?? ''}`;
  const tools = DOCS.filter((d) => d.match.test(haystack));
  const stale = [];
  for (const d of tools) {
    let date = null;
    try {
      date = readReviewDate(read(resolve(root, d.file)));
    } catch {
      date = null;
    }
    const age = date ? (now.getTime() - date.getTime()) / 86_400_000 : Infinity;
    if (!(age <= MAX_AGE_DAYS)) stale.push(`${d.tool} (${d.file} : ${date ? `relue il y a ${Math.floor(age)} jours` : 'date « Relue le » absente'})`);
  }
  if (!stale.length) return { decision: 'allow' };
  return {
    decision: 'deny',
    reason: `Prompt refusé : la documentation officielle de ${stale.join(', ')} n'a pas été relue depuis plus de ${MAX_AGE_DAYS} jours. Relire les pages officielles listées dans ce fichier, corriger son résumé et changer la date « Relue le », puis réécrire le prompt (règle « Prompts » de GEMINI.md).`,
  };
}
