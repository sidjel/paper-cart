import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
import {
  analyzeContoursRgba,
  checkHeaderBuffer,
  checkLocalFile,
  compareRgbaWithRef,
  countTransparencyPixels,
  parseImageHeader,
  runCiCheck,
  sha256File,
} from '../../tools/qa_visuelle_check.mjs';
import { buildQaPack } from '../../tools/qa_visuelle_pack.mjs';

const FFMPEG = process.env.FFMPEG || 'ffmpeg';

function detectFfmpeg() {
  try {
    execFileSync(FFMPEG, ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}
const HAS_FFMPEG = detectFfmpeg();

// --- Mini encodeur PNG pur JS (permet de tester de vrais fichiers PNG sans ffmpeg, même en CI) ---
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([tBuf, data])), 0);
  return Buffer.concat([len, tBuf, data, crcBuf]);
}
function makePngBuffer(w, h, rgba, withAlpha = true) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = withAlpha ? 6 : 2; // 6=RGBA, 2=RGB
  const bpp = withAlpha ? 4 : 3;
  const raw = Buffer.alloc(h * (1 + w * bpp));
  for (let y = 0; y < h; y++) {
    const row = y * (1 + w * bpp);
    raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      const di = row + 1 + x * bpp;
      raw[di] = rgba[si];
      raw[di + 1] = rgba[si + 1];
      raw[di + 2] = rgba[si + 2];
      if (withAlpha) raw[di + 3] = rgba[si + 3];
    }
  }
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0))]);
}

// Fabrique un buffer RGBA w×h rempli d'une couleur, avec un disque ou rectangle central propre (bords anti-aliasés ou bruts)
function makeSceneRgba(w, h, opts = {}) {
  const { bg = [0, 0, 0, 0], shapeColor = [74, 128, 199, 255], softEdge = true, halfMissing = false, fringeColor = null } = opts;
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = bg[0]; buf[i * 4 + 1] = bg[1]; buf[i * 4 + 2] = bg[2]; buf[i * 4 + 3] = bg[3];
  }
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.34;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (halfMissing && x > cx) continue;
      const d = Math.hypot(x - cx, y - cy);
      const i = (y * w + x) * 4;
      if (d <= r - 1.5) {
        buf[i] = shapeColor[0]; buf[i + 1] = shapeColor[1]; buf[i + 2] = shapeColor[2]; buf[i + 3] = 255;
      } else if (softEdge && d <= r + 1.5) {
        const a = Math.round(Math.max(0, Math.min(1, (r + 1.5 - d) / 3)) * 255);
        const col = fringeColor ?? shapeColor;
        buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = a;
      } else if (!softEdge && d <= r) {
        const col = fringeColor ?? shapeColor;
        buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = 255;
      }
    }
  }
  return buf;
}

const tempDirs = [];
function makeTmpDir() {
  const d = mkdtempSync(join(tmpdir(), 'paper-cart-qa-'));
  tempDirs.push(d);
  return d;
}

afterAll(() => {
  for (const d of tempDirs) {
    try { rmSync(d, { recursive: true, force: true }); } catch {}
  }
});

describe('QA visuelle — en-têtes purs JS (mode CI)', () => {
  it('lit les en-têtes PNG RGBA / RGB, détecte la perte de transparence et les fichiers tronqués', () => {
    const rgba = makeSceneRgba(40, 30);
    const pngAlpha = makePngBuffer(40, 30, rgba, true);
    const pngOpaque = makePngBuffer(40, 30, rgba, false);

    const h1 = parseImageHeader(pngAlpha, 'test.png');
    expect(h1).toMatchObject({ ok: true, format: 'png', width: 40, height: 30, hasAlpha: true });

    const h2 = parseImageHeader(pngOpaque, 'test.png');
    expect(h2).toMatchObject({ ok: true, format: 'png', width: 40, height: 30, hasAlpha: false });

    // Défaut 1a : perte de transparence par rapport à la référence
    const loss = checkHeaderBuffer(pngOpaque, 'test.png', pngAlpha);
    expect(loss.ok).toBe(false);
    expect(loss.errors[0]).toMatch(/Transparence perdue/i);

    // Image tronquée
    const trunc = checkHeaderBuffer(pngAlpha.subarray(0, pngAlpha.length - 10), 'test.png');
    expect(trunc.ok).toBe(false);
    expect(trunc.errors[0]).toMatch(/tronqué|IEND/i);
  });

  it('bloque une image dépassant 4096 px et vérifie les SVG', () => {
    const bigPng = makePngBuffer(2, 2, Buffer.alloc(16), true);
    bigPng.writeUInt32BE(5000, 16); // largeur IHDR = 5000 > 4096
    const r = checkHeaderBuffer(bigPng, 'trop-grand.png');
    expect(r.ok).toBe(false);
    expect(r.errors[0]).toMatch(/4096/);

    expect(parseImageHeader(Buffer.from('<svg viewBox="0 0 200 100"></svg>'), 'a.svg')).toMatchObject({
      ok: true, format: 'svg', width: 200, height: 100, hasAlpha: true,
    });
    expect(parseImageHeader(Buffer.from('<svg></svg>'), 'bad.svg').ok).toBe(false);
  });

  it('valide les en-têtes de tous les assets actuels de public/art/ en mode CI', () => {
    const res = runCiCheck(process.cwd(), null, null);
    expect(res.checked).toBeGreaterThan(100);
    expect(res.ok).toBe(true);
  });
});

describe('QA visuelle — contrôles pixels RGBA et défauts plantés (sans dépendance)', () => {
  it('attrape la transparence repeinte en opaque (même si le format reste RGBA)', () => {
    const ref = makeSceneRgba(64, 64, { bg: [0, 0, 0, 0] });
    const paintedOpaque = makeSceneRgba(64, 64, { bg: [255, 255, 255, 255], softEdge: false });
    expect(countTransparencyPixels(ref, 64, 64).hasRealTransparency).toBe(true);
    expect(countTransparencyPixels(paintedOpaque, 64, 64).hasRealTransparency).toBe(false);
  });

  it('attrape un petit artefact coloré (5×5 px) hors de la zone visée et ignore les pixels invisibles', () => {
    const w = 80, h = 80;
    const ref = makeSceneRgba(w, h, { bg: [20, 40, 60, 0] });
    const cur = Buffer.from(ref);
    // Changer la couleur RGB dans une zone totalement invisible (alpha = 0) : doit être ignoré !
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const i = (y * w + x) * 4;
      cur[i] = 250; cur[i + 1] = 10; cur[i + 2] = 200; cur[i + 3] = 0;
    }
    const cleanRes = compareRgbaWithRef({ width: w, height: h, rgba: cur }, { width: w, height: h, rgba: ref }, [{ x: 30, y: 30, w: 20, h: 20 }]);
    expect(cleanRes.ok).toBe(true);

    // Planter un petit artefact coloré opaque 5×5 px HORS de la zone visée
    for (let y = 2; y < 7; y++) for (let x = 60; x < 65; x++) {
      const i = (y * w + x) * 4;
      cur[i] = 255; cur[i + 1] = 0; cur[i + 2] = 80; cur[i + 3] = 255;
    }
    const badRes = compareRgbaWithRef({ width: w, height: h, rgba: cur }, { width: w, height: h, rgba: ref }, [{ x: 30, y: 30, w: 20, h: 20 }]);
    expect(badRes.ok).toBe(false);
    expect(badRes.maxClusterPx).toBeGreaterThanOrEqual(25);
  });

  it('détecte un objet à moitié manquant et aucune fausse alerte sur un changement voulu dans la zone', () => {
    const w = 80, h = 80;
    const ref = makeSceneRgba(w, h);
    const half = makeSceneRgba(w, h, { halfMissing: true });
    const diffHalf = compareRgbaWithRef({ width: w, height: h, rgba: half }, { width: w, height: h, rgba: ref }, []);
    expect(diffHalf.changedBoxes.length).toBeGreaterThan(0);
    expect(diffHalf.totalChanged).toBeGreaterThan(100);

    // Changement de couleur voulu DANS la zone visée : aucune erreur bloquante
    const recolored = makeSceneRgba(w, h, { shapeColor: [210, 140, 40, 255] });
    const wanted = compareRgbaWithRef(
      { width: w, height: h, rgba: recolored },
      { width: w, height: h, rgba: ref },
      [{ x: 10, y: 10, w: 60, h: 60 }],
    );
    expect(wanted.ok).toBe(true);
    expect(wanted.outsideChangedPx).toBe(0);
  });

  it('détecte l’escalier 0↔255 et un liseré de couleur (magenta/blanc), sans alerte sur un contour propre', () => {
    const clean = makeSceneRgba(120, 120, { softEdge: true });
    const resClean = analyzeContoursRgba(clean, 120, 120);
    expect(resClean.warnings).toEqual([]);
    expect(resClean.hardPct).toBeLessThan(20);

    // Défaut 4 : contour en escalier (softEdge: false) + liseré magenta vif
    const bad = makeSceneRgba(120, 120, { softEdge: false, fringeColor: [255, 0, 220, 255] });
    const resBad = analyzeContoursRgba(bad, 120, 120);
    expect(resBad.hardPct).toBeGreaterThan(20);
    expect(resBad.fringePct).toBeGreaterThan(35);
    expect(resBad.warnings.length).toBeGreaterThanOrEqual(2);
  });
});

describe.runIf(HAS_FFMPEG)('QA visuelle — pipeline réel WebP / ffmpeg et planches (local)', () => {
  function encodeWebp(rgba, w, h, outPath, withAlpha = true, quality = 92) {
    execFileSync(
      FFMPEG,
      [
        '-v', 'error', '-y',
        '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', 'pipe:0',
        '-c:v', 'libwebp', '-quality', String(quality),
        '-pix_fmt', withAlpha ? 'yuva420p' : 'yuv420p',
        outPath,
      ],
      { input: rgba },
    );
  }

  it('tolère un simple réenregistrement WebP (aucune fausse alerte) et bloque perte/repeinte de transparence', () => {
    const dir = makeTmpDir();
    const w = 120, h = 120;
    const baseRgba = makeSceneRgba(w, h, { softEdge: true });
    const refWebp = join(dir, 'ref.webp');
    const reencodedWebp = join(dir, 'reencoded.webp');
    const noAlphaWebp = join(dir, 'no-alpha.webp');
    const repaintedWebp = join(dir, 'repainted.webp');

    encodeWebp(baseRgba, w, h, refWebp, true, 92);
    // Simple réenregistrement à qualité 85 : zéro fausse alerte hors zone
    execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', refWebp, '-c:v', 'libwebp', '-quality', '85', '-pix_fmt', 'yuva420p', reencodedWebp]);
    const okRe = checkLocalFile(reencodedWebp, { refPath: refWebp, zones: [{ x: 0, y: 0, w: 1, h: 1 }] });
    expect(okRe.ok).toBe(true);

    // Transparence perdue (yuv420p) : bloqué
    encodeWebp(baseRgba, w, h, noAlphaWebp, false, 92);
    const badNoAlpha = checkLocalFile(noAlphaWebp, { refPath: refWebp });
    expect(badNoAlpha.ok).toBe(false);
    expect(badNoAlpha.blockingErrors.join(' ')).toMatch(/Transparence perdue/i);

    // Transparence repeinte en opaque (yuva420p mais tous les pixels à alpha=255) : bloqué en local
    const opaqueRgba = makeSceneRgba(w, h, { bg: [240, 240, 240, 255], softEdge: false });
    encodeWebp(opaqueRgba, w, h, repaintedWebp, true, 92);
    const badRepaint = checkLocalFile(repaintedWebp, { refPath: refWebp });
    expect(badRepaint.ok).toBe(false);
    expect(badRepaint.blockingErrors.join(' ')).toMatch(/repeinte en opaque/i);
  });

  it('génère les planches zoomées (plus proche voisin) et un manifest.json avec SHA-256 exacts', async () => {
    const dir = makeTmpDir();
    const w = 120, h = 120;
    const refWebp = join(dir, 'objet-ref.webp');
    const badWebp = join(dir, 'objet-bad.webp');
    encodeWebp(makeSceneRgba(w, h, { softEdge: true }), w, h, refWebp, true, 92);
    // Objet à moitié manquant + bord brut avec liseré magenta
    encodeWebp(makeSceneRgba(w, h, { halfMissing: true, softEdge: false, fringeColor: [255, 0, 220, 255] }), w, h, badWebp, true, 92);

    const { lotDir, manifestPath, manifest } = await buildQaPack({
      files: [badWebp],
      refPath: refWebp,
      repoRoot: dir,
      outRoot: join(dir, '.qa-visuelle'),
      lotName: 'test-lot',
      runPlaywright: false,
    });

    expect(existsSync(manifestPath)).toBe(true);
    expect(manifest.lotId).toBe('test-lot');
    expect(manifest.files[0].sha256).toBe(sha256File(badWebp));
    expect(manifest.boards.length).toBeGreaterThanOrEqual(2);
    for (const b of manifest.boards) {
      const p = join(lotDir, b.path);
      expect(existsSync(p)).toBe(true);
      expect(b.sha256).toBe(sha256File(p));
      expect(parseImageHeader(readFileSync(p), p).ok).toBe(true);
    }
  });

  it('en mode --aveugle (Cas B), génère un manifeste et des planches neutres sans alerte, mesure ni carte suspecte', async () => {
    const dir = makeTmpDir();
    const spriteWebp = join(dir, 'img01.webp');
    const sceneWebp = join(dir, 'img02.webp');
    encodeWebp(makeSceneRgba(120, 120, { softEdge: false, fringeColor: [255, 0, 220, 255] }), 120, 120, spriteWebp, true, 92);
    encodeWebp(makeSceneRgba(520, 340, { bg: [180, 160, 140, 255], softEdge: true }), 520, 340, sceneWebp, false, 92);

    const { lotDir, manifestPath, manifest } = await buildQaPack({
      files: [spriteWebp, sceneWebp],
      repoRoot: dir,
      outRoot: join(dir, '.qa-visuelle'),
      lotName: 'lot-aveugle',
      blind: true,
    });

    expect(existsSync(manifestPath)).toBe(true);
    expect(manifest.lotId).toBe('lot-aveugle');
    expect(manifest.mode).toBe('cas-b-aveugle');
    expect(manifest).not.toHaveProperty('ok');
    expect(manifest.files).toHaveLength(2);
    for (const f of manifest.files) {
      expect(f).not.toHaveProperty('ok');
      expect(f).not.toHaveProperty('blockingErrors');
      expect(f).not.toHaveProperty('warnings');
      expect(f).not.toHaveProperty('contours');
      expect(f).not.toHaveProperty('hasAlpha');
      expect(f).not.toHaveProperty('ref');
      expect(f.file).not.toContain('/');
      expect(f.file).not.toContain('\\');
    }
    expect(manifest.boards.some((b) => b.kind === 'contour-zoom')).toBe(false);
    expect(manifest.boards.some((b) => 'flags' in b)).toBe(false);
    expect(manifest.boards.some((b) => /suspect|diff|alerte|escalier|liser/i.test(b.description))).toBe(false);
    expect(manifest.boards.length).toBe(4); // 1 vue sprite + 1 vue scène + 2 moitiés scène ×2
    for (const b of manifest.boards) {
      const p = join(lotDir, b.path);
      expect(existsSync(p)).toBe(true);
      expect(b.sha256).toBe(sha256File(p));
      expect(parseImageHeader(readFileSync(p), p).ok).toBe(true);
    }
  });
});
