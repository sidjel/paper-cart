import { describe, it, expect } from 'vitest';
import { checkPromptWrite, isPromptFile, readReviewDate, DOCS, MAX_AGE_DAYS } from '../../tools/prompt_docs_gate.mjs';

const doc = (date) => `# Résumé\n\nRelue le : ${date}\n`;
const reader = (dates) => (file) => {
  const d = Object.entries(dates).find(([k]) => file.replace(/\\/g, '/').endsWith(k));
  if (!d) throw new Error('absent');
  return doc(d[1]);
};
const NOW = new Date(Date.UTC(2026, 11, 9));

describe('garde-fou des prompts (tools/prompt_docs_gate.mjs, séance 118)', () => {
  it('ne regarde que les fichiers de prompt d’_assets_stock', () => {
    expect(isPromptFile('_assets_stock/heros/prompts_omni.md')).toBe(true);
    expect(isPromptFile('C:\\x\\_assets_stock\\a\\prompt_video.md')).toBe(true);
    expect(isPromptFile('_assets_stock/heros/notes.md')).toBe(false);
    expect(isPromptFile('docs/prompts_omni.md')).toBe(false);
    expect(checkPromptWrite('src/main.js', 'omni', { now: NOW, read: reader({}) }).decision).toBe('allow');
  });
  it('lit la date « Relue le »', () => {
    expect(readReviewDate(doc('2026-12-09')).toISOString().slice(0, 10)).toBe('2026-12-09');
    expect(readReviewDate('rien')).toBeNull();
  });
  it('laisse passer un prompt Omni si la doc est relue depuis 7 jours au plus', () => {
    expect(MAX_AGE_DAYS).toBe(7);
    const r = checkPromptWrite('_assets_stock/h/prompts_omni.md', 'Static shot…', { now: NOW, read: reader({ 'gemini-omni.md': '2026-12-02' }) });
    expect(r.decision).toBe('allow');
  });
  it('refuse un prompt Omni si la doc a plus de 7 jours, ou sans date', () => {
    const old = checkPromptWrite('_assets_stock/h/prompts_omni.md', '', { now: NOW, read: reader({ 'gemini-omni.md': '2026-12-01' }) });
    expect(old.decision).toBe('deny');
    expect(old.reason).toMatch(/Gemini Omni/);
    const none = checkPromptWrite('_assets_stock/h/prompts_omni.md', '', { now: NOW, read: () => '# sans date' });
    expect(none.decision).toBe('deny');
  });
  it('reconnaît l’outil visé dans le texte écrit, et vérifie chaque outil cité', () => {
    const r = checkPromptWrite('_assets_stock/h/prompts_vues.md', 'Réglages : Nano Banana 3, puis Gemini Omni 1.2 Flash', {
      now: NOW, read: reader({ 'gemini-omni.md': '2026-12-09', 'nano-banana.md': '2026-11-20' }),
    });
    expect(r.decision).toBe('deny');
    expect(r.reason).toMatch(/Nano Banana/);
    expect(r.reason).not.toMatch(/Gemini Omni \(/);
  });
  it('laisse passer un prompt qui ne vise aucun outil d’image (ex. consignes pour un agent)', () => {
    expect(checkPromptWrite('_assets_stock/prompt-neon-diagnostic.md', 'Analyse le diagnostic', { now: NOW, read: reader({}) }).decision).toBe('allow');
  });
  it('chaque résumé de doc du dépôt a une date « Relue le »', async () => {
    const { readFileSync } = await import('node:fs');
    for (const d of DOCS) expect(readReviewDate(readFileSync(d.file, 'utf8')), d.file).not.toBeNull();
  });
});
