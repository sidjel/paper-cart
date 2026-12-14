// Garde-fous : des règles de travail (GEMINI.md, docs/ARCHITECTURE.md) vérifiées à chaque `npm test`,
// donc aussi avant chaque publication. Aucune dépendance : on lit les fichiers.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

function files(dir, ext) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...files(p, ext));
    else if (ext.some((e) => p.endsWith(e))) out.push(p);
  }
  return out;
}
const read = (p) => readFileSync(p, 'utf8');
const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// Exceptions approuvées par l'auteur, datées. Une nouvelle exception ne s'ajoute qu'avec son accord.
const SIZE_LIMIT = 600;
const SIZE_EXCEPTIONS = {
  'src/main.js': "approuvée par l'auteur (séance 52) ; découpé en 3 étapes à la séance 54 (1 370 → 932 lignes) ; la suite du découpage reste à décider avec l'auteur",
  'src/style.css': "approuvée par l'auteur (séance 54) jusqu'au découpage de main.js ; ensuite, découpage du CSS par sujet",
};
// CSS : flou, filtres, mix-blend-mode et ombres plein écran interdits en jeu, sauf ici.
const FILTER_EXCEPTIONS = {
  '.veil-blur': "flou réel optionnel des bords pendant la rencontre, désactivé par défaut (choix A de l'auteur, séance 53)",
  '.crt': "effet écran cathodique optionnel (ombre plein écran), désactivé par défaut (décision de l'auteur, séance 90)",
};
// Tests E2E : plafond strict d'attentes fixes (waitForTimeout + setTimeout hors test.setTimeout et commentaires)
// dans tout tests/e2e/ (helpers.js compris), sans exception ni commentaire passe-droit (décision 2A simplifiée, séance 90).
// Inclut les attentes temps réel légitimes (pause/figé, délai d'interface, réseau lent) : ne vise pas zéro.
// Nouvelle attente vraiment nécessaire = relever ce plafond dans le même commit avec justification dans le rapport ;
// si le compte baisse, abaisser ce plafond dans le même commit.
const FIXED_WAIT_LIMIT = 55;
// Documents cités mais pas encore écrits (prévus), ou sources historiques.
const PLANNED_PATHS = {
  'docs/IMAGES.md': 'cahier des charges des images, à rédiger avant le prototype D',
  'PROMPT_CLAUDE_CODE.md': "texte d'origine de l'auteur, recopié dans PROTOTYPES.md (source historique)",
};

describe('garde-fous : taille des fichiers', () => {
  it(`aucun fichier de src/ ne dépasse ${SIZE_LIMIT} lignes, sauf exception approuvée`, () => {
    const big = [];
    for (const f of files('src', ['.js', '.css', '.json'])) {
      const n = read(f).split('\n').length;
      if (n > SIZE_LIMIT && !SIZE_EXCEPTIONS[f.replaceAll('\\', '/')]) big.push(`${f} : ${n} lignes`);
    }
    expect(big).toEqual([]);
  });
  it('une exception sans objet est retirée (le fichier existe et dépasse encore la limite)', () => {
    for (const f of Object.keys(SIZE_EXCEPTIONS)) {
      expect(existsSync(f), f).toBe(true);
      expect(read(f).split('\n').length, f).toBeGreaterThan(SIZE_LIMIT);
    }
  });
});

describe('garde-fous : règles du code', () => {
  it('src/core/ : pas de setTimeout, setInterval, Math.random, document ni window', () => {
    const bad = [];
    for (const f of files('src/core', ['.js'])) {
      const code = noComments(read(f));
      const rules = [/\bsetTimeout\s*\(/, /\bsetInterval\s*\(/, /\bMath\.random\b/, /(?<![.\w$])document\b/, /(?<![.\w$])window\b/];
      for (const r of rules) if (r.test(code)) bad.push(`${f} : ${r}`);
    }
    expect(bad).toEqual([]);
  });
  it('CSS : pas de filter, backdrop-filter, mix-blend-mode ni blur, sauf exception approuvée', () => {
    const bad = [];
    for (const f of files('src', ['.css'])) {
      const css = noComments(read(f));
      for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const sel = selector.trim();
        if (/(^|[;\s])((-webkit-)?(backdrop-)?filter|mix-blend-mode)\s*:|blur\s*\(/.test(body) && !FILTER_EXCEPTIONS[sel]) bad.push(`${f} : ${sel}`);
      }
    }
    expect(bad).toEqual([]);
  });
  // Décision de l'auteur (séance 122) : un réglage du système (Windows, Android : « réduire les animations », thème
  // sombre…) n'influence jamais le jeu ; seuls les réglages ⚙ du jeu comptent.
  it('les préférences du système (prefers-*) ne changent rien au jeu : ni en CSS, ni en JavaScript', () => {
    const bad = [];
    for (const f of files('src', ['.css', '.js'])) if (/prefers-/.test(noComments(read(f)))) bad.push(f);
    if (/prefers-/.test(read('index.html'))) bad.push('index.html');
    expect(bad).toEqual([]);
  });
  it(`tests/e2e/ : exactement ${FIXED_WAIT_LIMIT} attentes fixes (waitForTimeout ou setTimeout hors test.setTimeout et commentaires)`, () => {
    let count = 0;
    for (const f of files('tests/e2e', ['.js'])) {
      const code = noComments(read(f));
      count += (code.match(/\bwaitForTimeout\s*\(/g) ?? []).length;
      count += (code.match(/(?<!test\.)\bsetTimeout\s*\(/g) ?? []).length;
    }
    expect(
      count,
      count > FIXED_WAIT_LIMIT
        ? `plafond dépassé (${count} > ${FIXED_WAIT_LIMIT}) : préférer waitForFunction / expect.poll / waitGameTime, ou relever FIXED_WAIT_LIMIT avec justification`
        : `le compte a baissé (${count} < ${FIXED_WAIT_LIMIT}) : abaisser FIXED_WAIT_LIMIT dans ce même commit`,
    ).toBe(FIXED_WAIT_LIMIT);
  });
});

describe('garde-fous : gestes du navigateur (.agents/rules/input.md)', () => {
  it("le zoom du navigateur reste bloqué sur toute la page, et tirer l'écran ne recharge pas (choix A de l'auteur, séance 70)", () => {
    expect(read('index.html')).toMatch(/<meta name="viewport"[^>]*user-scalable=no/);
    expect(read('src/style.css')).toMatch(/html, body \{[^}]*overscroll-behavior: none/);
    expect(read('src/style.css')).toMatch(/#game \{[^}]*touch-action: none/);
  });
});

function parseSkill(filePath) {
  const raw = read(filePath).replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  expect(m, `frontmatter YAML valide dans ${filePath}`).not.toBeNull();
  const front = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.+)$/);
    if (kv) front[kv[1]] = kv[2].trim();
  }
  const body = m[2].split('\n').map((l) => l.trim()).filter(Boolean);
  return { front, body };
}

describe('garde-fous : liens entre documents', () => {
  it('l’index « Où sont les règles » de GEMINI.md cite des fichiers qui existent, tous les .agents/rules/*.md et tous les .agents/skills/*/SKILL.md', () => {
    const index = read('GEMINI.md').split('## Où sont les règles')[1] ?? '';
    expect(index, 'section « Où sont les règles » présente').not.toBe('');
    const cited = [...index.matchAll(/`([\w./-]+\.md)`/g)].map((m) => m[1]);
    expect(cited.filter((p) => !existsSync(p))).toEqual([]);
    const rules = files('.agents/rules', ['.md']).map((p) => p.replaceAll('\\', '/'));
    expect(rules.length).toBeGreaterThan(0);
    expect(rules.filter((p) => !cited.includes(p))).toEqual([]);
    const skills = files('.agents/skills', ['.md']).map((p) => p.replaceAll('\\', '/'));
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.filter((p) => !cited.includes(p))).toEqual([]);
    expect(cited).toContain('CLAUDE.md');
  });
  it('CLAUDE.md ne contient que les imports vers GEMINI.md et .agents/rules/*.md (aucune règle), et aucun src/*/CLAUDE.md n’existe', () => {
    const legacy = files('src', ['CLAUDE.md']).map((p) => p.replaceAll('\\', '/'));
    expect(legacy).toEqual([]);
    const lines = read('CLAUDE.md').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const imports = lines.filter((l) => l.startsWith('@'));
    const other = lines.filter((l) => !l.startsWith('@'));
    expect(other.length, 'une seule phrase de renvoi au plus dans CLAUDE.md').toBeLessThanOrEqual(1);
    for (const line of other) {
      expect(line.startsWith('#') || line.startsWith('- '), line).toBe(false);
      expect(line.length, line).toBeLessThan(120);
    }
    const rules = files('.agents/rules', ['.md']).map((p) => p.replaceAll('\\', '/')).sort();
    const expectedImports = ['@GEMINI.md', ...rules.map((p) => `@${p}`)];
    expect([...imports].sort()).toEqual([...expectedImports].sort());
    for (const imp of imports) expect(existsSync(imp.slice(1)), imp).toBe(true);
  });
  it('les skills .claude/skills/ sont des renvois simples vers .agents/skills/ avec frontmatter (name + description) identique', () => {
    const agentDirs = readdirSync('.agents/skills').filter((d) => statSync(join('.agents/skills', d)).isDirectory()).sort();
    const claudeDirs = readdirSync('.claude/skills').filter((d) => statSync(join('.claude/skills', d)).isDirectory()).sort();
    expect(claudeDirs).toEqual(agentDirs);
    expect(agentDirs.length).toBeGreaterThan(0);
    for (const name of agentDirs) {
      const target = `.agents/skills/${name}/SKILL.md`;
      const mirror = `.claude/skills/${name}/SKILL.md`;
      const a = parseSkill(target);
      const c = parseSkill(mirror);
      expect(a.front.name, target).toBe(name);
      expect(c.front.name, mirror).toBe(name);
      expect(a.front.description, target).toBeTruthy();
      expect(c.front.description, `description identique pour ${name}`).toBe(a.front.description);
      expect(c.body.length, `une seule ligne de renvoi dans ${mirror}`).toBe(1);
      expect(c.body[0].startsWith('#') || c.body[0].startsWith('- '), mirror).toBe(false);
      expect(c.body[0], mirror).toContain(target);
      expect(c.body[0].length, mirror).toBeLessThan(160);
    }
  });
  it('chaque chemin de fichier cité dans GEMINI.md, .agents/rules/, .agents/skills/, docs/ et .claude/skills/ existe (sauf documents prévus)', () => {
    const docs = ['GEMINI.md', 'CLAUDE.md']
      .concat(existsSync('.agents/rules') ? files('.agents/rules', ['.md']) : [])
      .concat(existsSync('.agents/skills') ? files('.agents/skills', ['.md']) : [])
      .concat(files('docs', ['.md']).filter((f) => !/docs[\\/](journal|archive)[\\/]/.test(f))) // anciens rapports : historique, tel quel
      .concat(existsSync('.claude/skills') ? files('.claude/skills', ['.md']) : []);
    const path = /(?<![\w./-])((?:docs|src|tests|public|tools|\.agents|\.claude|\.github)\/[\w./-]*[\w/]|[A-Z][A-Z_]+\.md)/g;
    const missing = [];
    for (const f of docs) {
      const norm = f.replaceAll('\\', '/');
      const isHistory = norm === 'docs/JOURNAL.md' || norm === 'docs/SUIVI-archive.md';
      for (const [m] of read(f).matchAll(path)) {
        const p = m.replace(/\.$/, '');
        if (isHistory && /^src\/[\w-]+\/CLAUDE\.md$/.test(p)) continue;
        if (PLANNED_PATHS[p] || PLANNED_PATHS[`docs/${p}`] || existsSync(p) || existsSync(`docs/${p}`)) continue;
        missing.push(`${p} (cité dans ${f})`);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});

describe('garde-fous : CREDITS.md (P3.1)', () => {
  it('chaque image ou son de public/art/ et public/audio/ est cité dans CREDITS.md', () => {
    const mediaExts = ['.webp', '.png', '.jpg', '.jpeg', '.svg', '.mp3', '.ogg', '.wav', '.m4a'];
    const allMedia = [
      ...(existsSync('public/art') ? files('public/art', mediaExts) : []),
      ...(existsSync('public/audio') ? files('public/audio', mediaExts) : []),
    ].map((p) => p.replaceAll('\\', '/'));

    const cited = new Set();
    const folderRules = []; // { dir, ext, expectedCount }

    for (const line of read('CREDITS.md').split(/\r?\n/)) {
      if (!line.trim().startsWith('|')) continue;
      const cols = line.split('|').map((c) => c.trim());
      const cell = cols[2] ?? '';
      if (!cell || cell === 'Fichier(s)' || /^-+$/.test(cell)) continue;

      // Dossier de base de la ligne (ex. public/art/accueil/ ou dirname d'un fichier cité).
      const dirMatch = cell.match(/`(public\/(?:art|audio)\/[^`]*\/)`/);
      const firstFile = cell.match(/`(public\/(?:art|audio)\/[^`]+\.[a-z0-9]+)`/i);
      const baseDir = dirMatch
        ? dirMatch[1]
        : firstFile
          ? firstFile[1].replace(/[^/]+$/, '')
          : '';

      // 1. Plages numérotées : `oiseau-1.webp`..`oiseau-6.webp`
      for (const [, pre, a, ext, b] of cell.matchAll(/`([^`/]+?)(\d+)(\.[a-z0-9]+)`\.\.`\1(\d+)\3`/gi)) {
        const start = Number(a);
        const end = Number(b);
        for (let k = start; k <= end; k++) cited.add(`${baseDir}${pre}${k}${ext}`);
      }

      // 2. Fichiers complets ou noms locaux cités entre backticks
      for (const [, tok] of cell.matchAll(/`([^`]+)`/g)) {
        if (/^public\/(?:art|audio)\/.+\.[a-z0-9]+$/i.test(tok)) {
          cited.add(tok);
        } else if (baseDir && !tok.includes('/') && !tok.includes('*') && /\.[a-z0-9]+$/i.test(tok)) {
          cited.add(`${baseDir}${tok}`);
        }
      }

      // 3. Règles de dossier déclarées explicitement (placeholder .svg, lot compté ex. 89 sprites)
      if (dirMatch) {
        const svgAll = cell.match(/tous les fichiers \.svg/i);
        if (svgAll) folderRules.push({ dir: baseDir, ext: '.svg', expectedCount: null });
        const spriteCount = cell.match(/(\d+)\s+sprites/i);
        if (spriteCount) folderRules.push({ dir: baseDir, ext: '.webp', expectedCount: Number(spriteCount[1]) });
      }
    }

    for (const rule of folderRules) {
      const matched = allMedia.filter((p) => p.startsWith(rule.dir) && p.endsWith(rule.ext));
      if (rule.expectedCount !== null) {
        expect(matched.length, `${rule.dir} : nombre de fichiers ${rule.ext} différent de CREDITS.md`).toBe(rule.expectedCount);
      }
      for (const p of matched) cited.add(p);
    }

    const uncredited = allMedia.filter((p) => !cited.has(p));
    expect(uncredited).toEqual([]);
  });
});
