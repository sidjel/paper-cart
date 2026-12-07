// Hook SubagentStop de Claude Code (.claude/settings.json).
// Quand le sous-agent `visual-inspector` se termine, analyse son verdict et écrit
// `.qa-visuelle/<lotId>/attestation.json` liée aux empreintes SHA-256 du manifeste.
// Où trouver le verdict (dans cet ordre) :
//   1. `last_assistant_message`, s'il contient un verdict bien formé ;
//   2. sinon le compte rendu du sous-agent (`agent_transcript_path`, ou
//      `<transcript_path sans .jsonl>/subagents/agent-<agent_id>.jsonl`) : le DERNIER message
//      de l'assistant qui porte un rapport (appel `SubagentHandback` → `input.message`, ou texte).
//      Séance du 07/12/2026 : l'inspecteur rend son rapport par `SubagentHandback`, son dernier
//      message n'est donc pas du texte et l'attestation n'était jamais écrite.
//   Seules les entrées `type: "assistant"` comptent (jamais un message utilisateur ni un résultat
//   d'outil : une image ou un fichier lu ne peut pas glisser un faux verdict).
// Chaque passage est noté dans `.qa-visuelle/hook-subagentstop.log` (une ligne JSON).
// Entrée : JSON sur stdin. Sortie : code 0 si ignoré ou enregistré ; code 2 + stderr si le verdict est mal formé.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseVerdictText, recordAttestation } from '../../tools/qa_visuelle_gate.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

function subagentTranscriptPath(payload) {
  if (payload?.agent_transcript_path) return String(payload.agent_transcript_path);
  const main = payload?.transcript_path ? String(payload.transcript_path) : '';
  const agentId = payload?.agent_id ? String(payload.agent_id) : '';
  if (!main || !agentId || !/^[a-zA-Z0-9_-]+$/.test(agentId)) return null;
  const sessionDir = join(dirname(main), basename(main).replace(/\.jsonl$/i, ''));
  return join(sessionDir, 'subagents', `agent-${agentId}.jsonl`);
}

// Dernier rapport écrit par l'assistant dans le compte rendu : { text, source } ou null.
function lastReportFromTranscript(transcriptPath) {
  if (!transcriptPath || !existsSync(transcriptPath)) return null;
  const lines = readFileSync(transcriptPath, 'utf8').split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();
    if (!line) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue; // ligne incomplète (écriture en cours)
    }
    if (entry?.type !== 'assistant' || entry?.message?.role !== 'assistant') continue;
    const content = entry.message.content;
    const blocks = Array.isArray(content) ? content : [{ type: 'text', text: content }];
    for (let j = blocks.length - 1; j >= 0; j--) {
      const b = blocks[j];
      if (b?.type === 'tool_use' && b.name === 'SubagentHandback' && typeof b.input?.message === 'string') {
        return { text: b.input.message, source: 'transcript:SubagentHandback' };
      }
      if (b?.type === 'text' && typeof b.text === 'string' && b.text.trim()) {
        return { text: b.text, source: 'transcript:text' };
      }
    }
  }
  return null;
}

export function handleSubagentStop(payload, opts = {}) {
  const agentType = String(payload?.agent_type ?? '');
  if (!/^(?:.*:)?visual-inspector$/i.test(agentType)) {
    return { handled: false, ok: true };
  }
  const repoRoot = opts.repoRoot ?? payload?.cwd ?? REPO_ROOT;

  let rawMessage = String(payload?.last_assistant_message ?? '');
  let verdictSource = 'last_assistant_message';
  if (!parseVerdictText(rawMessage).ok) {
    let report = null;
    try {
      report = lastReportFromTranscript(subagentTranscriptPath(payload));
    } catch {
      report = null;
    }
    if (report) {
      rawMessage = report.text;
      verdictSource = report.source;
    }
  }

  const res = recordAttestation({
    repoRoot,
    qaRoot: opts.qaRoot,
    rawMessage,
    source: 'claude-subagent-stop',
    agentType,
  });
  return { handled: true, verdictSource, ...res };
}

function appendLog(repoRoot, record) {
  try {
    const dir = join(repoRoot, '.qa-visuelle');
    mkdirSync(dir, { recursive: true });
    appendFileSync(join(dir, 'hook-subagentstop.log'), JSON.stringify(record) + '\n');
  } catch {
    // le journal ne doit jamais faire échouer le hook
  }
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
  appendLog(payload?.cwd ?? REPO_ROOT, {
    at: new Date().toISOString(),
    agentType: String(payload?.agent_type ?? ''),
    agentId: payload?.agent_id ?? null,
    ok: res.ok,
    verdictSource: res.verdictSource,
    lotId: res.parsed?.lotId ?? null,
    verdict: res.parsed?.verdict ?? null,
    errors: res.errors ?? [],
    payloadKeys: Object.keys(payload ?? {}),
  });
  if (!res.ok) {
    process.stderr.write(
      `Verdict de visual-inspector invalide (format attendu par .agents/skills/qa-visuelle/SKILL.md §3) : ${res.errors.join(' ; ')}.`,
    );
    process.exit(2);
  }
  process.exit(0);
}
