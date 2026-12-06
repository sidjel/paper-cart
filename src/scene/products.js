// Produits sur l'étagère et effets du scanner sous PixiJS v8 (affichage seulement ; la logique est dans core/scan.js).
// - chaque produit est un Sprite posé sur l'étagère du fond ou sur un meuble (« loose », zIndex = levelOf(on) + 0.1) ;
// - sous chaque produit, une petite ombre de contact (séance 111, choix 1A) : toutes les ombres d'une étagère ou d'un
//   meuble du décor sont dans un seul Graphics, dessiné au chargement et redessiné seulement quand un produit part
//   ou arrive (scan, échange) ; jamais à chaque image.
// - un repère triangle origami (Graphics) flotte au-dessus du produit à portée ;
// - pendant un scan : laser (Graphics), dissolution du produit, et jusqu'à 24 confettis Graphics pré-alloués
//   (0 <canvas>, 0 tint non-blanc → compatible CanvasRenderer sans getImageData).
// - produit peint dans le décor (it.painted, version « en couleur », séance 114) : son Sprite reste caché, le décor
//   le montre ; tant qu'il est vivant (it.aura), de petites étincelles scintillent sur lui et un reflet (it.sheen :
//   le produit découpé dans le décor, en fusion « add ») le fait briller par vagues, et des étoiles, filaments ou
//   boules d'énergie (decor.sparkShape) montent en tourbillon sur lui ; tout s'éteint au scan (choix
//   de l'auteur). Sprites préparés au chargement, animés seulement en position, échelle et alpha (fusion « add » du
//   reflet : mode simple, permis partout). « Réduire les animations » : étincelles fixes, reflet constant.

import { Graphics, Sprite, Texture } from 'pixi.js';

// Texture d'une étincelle (étoile à 4 branches), générée une seule fois au chargement et jamais détruite.
// Particules du tourbillon (decor.sparkShape) : étoile à 4 branches, filament ou boule d'énergie, chacune en
// blanc et en jaune orangé ; générées une seule fois au chargement, jamais détruites.
const sparkTex = {};
function sparkTexture(shape, kind) {
  const key = `${shape}:${kind}`;
  if (sparkTex[key]) return sparkTex[key];
  if (shape !== 'etoiles') return (sparkTex[key] = glowTexture(shape, kind));
  return (sparkTex[key] = starTexture(kind));
}
// Filament (trait lumineux étiré, pointu aux deux bouts) ou boule d'énergie (cœur blanc, halo coloré).
function glowTexture(shape, kind) {
  const col = kind === 'blanche' ? '255, 250, 225' : '255, 176, 50';
  const c = document.createElement('canvas');
  const fil = shape === 'filaments';
  c.width = fil ? 16 : 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.translate(c.width / 2, 32);
    if (fil) ctx.scale(0.25, 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
    g.addColorStop(0, 'rgba(255, 255, 250, 1)');
    g.addColorStop(0.45, `rgba(${col}, 1)`);
    g.addColorStop(0.75, `rgba(${col}, 0.55)`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  return Texture.from(c);
}
function starTexture(kind) {
  const [fill, line] = kind === 'blanche' ? ['#fffdf2', '#e2a43a'] : ['#ffc23a', '#d9650f'];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? 7 : 29;
      const a = (k * Math.PI) / 4 - Math.PI / 2;
      ctx.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fill();
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 10);
    g.addColorStop(0, 'rgba(255, 255, 250, 1)');
    g.addColorStop(1, 'rgba(255, 255, 250, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  return Texture.from(c);
}

const BITS_MAX = 24;
// Filament : une traînée de petites lueurs qui suit la spirale du tourbillon (courbe naturelle, pas un trait droit).
const TRAIL = 7;
const TRAIL_GAP = 0.022; // écart entre deux lueurs de la traînée, en part de la montée

// Petit générateur déterministe (positions des confettis identiques d'un scan à l'autre).
function noise(i, k) {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// items : produits du lieu (état du monde, core/world.js) — la seule source : ici on ne fait que les montrer.
// loose : { parent, levelOf(idObjet), still(idObjet) } pour les produits posés ailleurs que sur l'étagère ;
// still : le meuble ne bouge jamais (ses produits reçoivent une ombre).
export function createProducts(items, images, parent, effectsParent, settings, display, loose, decor = {}) {
  // Ombres de contact : un Graphics par support (« etagere » ou id du meuble), créé avant les produits (dessous).
  const shadowKey = (it) => (!it.loose ? (it.shadow === false ? null : 'etagere') : it.on && loose.still?.(it.on) ? it.on : null);
  const shadowGroups = new Map();
  for (const it of items) {
    const k = shadowKey(it);
    if (!k || shadowGroups.has(k)) continue;
    const g = new Graphics();
    g.label = `scan:ombres:${k}`;
    g.zIndex = it.loose ? loose.levelOf(it.on) + 0.05 : 0;
    (it.loose ? loose.parent : parent).addChild(g);
    shadowGroups.set(k, g);
  }
  let shadowAlpha = -1;
  function drawShadows() {
    for (const [k, g] of shadowGroups) {
      g.clear();
      for (const it of items) {
        if (it.scanned || shadowKey(it) !== k) continue;
        const rx = it.w * 0.5, ry = Math.max(2.5, it.w * 0.09);
        for (const f of [1, 0.75, 0.5]) g.ellipse(it.x, it.y - 1, rx * f, ry * f).fill({ color: 0x120e0a, alpha: 0.3 });
      }
    }
  }
  function syncShadowAlpha() {
    if (settings.productShadow === shadowAlpha) return;
    shadowAlpha = settings.productShadow;
    for (const g of shadowGroups.values()) {
      g.alpha = shadowAlpha;
      g.visible = shadowAlpha > 0;
    }
  }

  function applyScale(s, w, h, k = 1) {
    const tex = s.texture;
    const tw = Math.max(1, tex?.width ?? w);
    const th = Math.max(1, tex?.height ?? h);
    s.scale.set((w / tw) * k, (h / th) * k);
  }

  // Place (ou replace) le Sprite d'un produit d'après son état : calque, niveau, position, visible ou non.
  // Un produit peint dans le décor (it.painted) n'est pas monté dans le graphe de scène tant qu'il reste peint
  // (−1 nœud par produit peint, zéro création en jeu : le Sprite reste pré-alloué pour un échange éventuel).
  function place(i) {
    const it = items[i];
    const s = sprites[i];
    const tex = images.get(it.image ?? it.def.image)?.texture;
    if (tex && s.texture !== tex) s.texture = tex;
    const into = it.loose ? loose.parent : parent;
    if (it.painted) {
      if (s.parent) s.parent.removeChild(s);
      s.visible = false;
      return;
    }
    if (s.parent !== into) into.addChild(s);
    s.zIndex = it.loose ? loose.levelOf(it.on) + 0.1 : 0;
    s.alpha = 1;
    s.x = it.x;
    s.y = it.y;
    applyScale(s, it.w, it.h, 1);
    s.visible = !it.scanned;
  }

  const sprites = items.map((it) => {
    const s = new Sprite(images.get(it.image ?? it.def.image).texture);
    s.anchor.set(0.5, 1);
    return s;
  });
  items.forEach((_, i) => place(i));

  // Étincelles des vrais produits encore vivants (par-dessus les produits).
  const auras = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it.aura || it.loose || it.scanned) continue;
    const sheenTex = it.sheen ? images.get(it.sheen)?.texture : null;
    let sheen = null;
    if (sheenTex) {
      sheen = new Sprite(sheenTex);
      sheen.label = `reflet:${it.id}`;
      sheen.anchor.set(0.5, 1);
      sheen.blendMode = 'add';
      sheen.x = it.x;
      sheen.y = it.y;
      applyScale(sheen, it.w, it.h, 1);
      sheen.visible = false;
      parent.addChild(sheen);
    }
    const sparks = [];
    for (let k = 0; k < (decor.sparks ?? 0); k++) {
      const sp = new Sprite(sparkTexture((decor.sparkShape ?? 'etoiles') === 'filaments' ? 'boules' : decor.sparkShape ?? 'etoiles', k % 2 ? 'orange' : 'blanche'));
      sp.label = `etincelle:${it.id}`;
      sp.anchor.set(0.5);
      sp.visible = false;
      parent.addChild(sp);
      // Traînée du filament, préparée au chargement seulement pour la forme « filaments » (changer de forme
      // dans ⚙ recharge le lieu) : les étoiles et les boules n'ont pas de nœuds en trop.
      sp.trail = [];
      for (let j = 0; j < (decor.sparkShape === 'filaments' ? TRAIL : 0); j++) {
        const t = new Sprite(sparkTexture('boules', k % 2 ? 'orange' : 'blanche'));
        t.anchor.set(0.5);
        t.visible = false;
        parent.addChild(t);
        sp.trail.push(t);
      }
      sparks.push(sp);
    }
    auras.push({ i, sheen, sparks, shape: decor.sparkShape ?? 'etoiles' });
  }

  // Tourbillon : les étoiles montent en spirale autour de l'axe du produit, du bas vers le haut de son dessin,
  // grandissent puis s'éteignent, et repartent du bas (elles restent sur le produit).
  function animateAuras(time, scan, progress) {
    const size = decor.sparkSize ?? 0;
    const still = display.reduceMotion;
    for (const a of auras) {
      const it = items[a.i];
      const on = size > 0 && it.aura && !it.scanned && !it.loose;
      const fade = scan.active && scan.index === a.i && scan.phase === 'dissolve' ? 1 - progress : 1;
      if (a.sheen) {
        // Reflet : le produit s'éclaire puis revient à sa couleur, en vagues douces.
        const wave = still ? 0.5 : 0.5 - 0.5 * Math.cos(((time + a.i * 0.37) / (decor.sheenPeriod || 1)) * Math.PI * 2);
        a.sheen.visible = it.aura && !it.scanned && !it.loose && decor.sheenStrength > 0;
        a.sheen.alpha = (decor.sheenStrength ?? 0) * wave * fade;
      }
      const n = a.sparks.length;
      const shape = decor.sparkShape ?? 'etoiles';
      if (a.shape !== shape) {
        // Changement de forme dans ⚙ (rare) : on échange seulement les textures préparées.
        a.shape = shape;
        a.sparks.forEach((sp, k) => (sp.texture = sparkTexture(shape === 'filaments' ? 'boules' : shape, k % 2 ? 'orange' : 'blanche')));
      }
      // Position sur la spirale à l'avancement u (0 : bas du produit, 1 : haut) : un tour et demi en montant.
      const at = (u, p) => {
        const turn = u * Math.PI * 3 + a.i * 1.3;
        p.x = it.x + Math.sin(turn) * it.w * 0.32;
        p.y = it.y - it.h * (0.12 + 0.76 * u);
        return turn;
      };
      for (let k = 0; k < n; k++) {
        const sp = a.sparks[k];
        sp.visible = on;
        const fil = on && shape === 'filaments';
        for (const t of sp.trail) t.visible = fil;
        if (!on) continue;
        const u = still ? (k + 0.5) / n : (time / (decor.sparkPeriod || 1) + k / n) % 1;
        const glow = Math.sin(u * Math.PI);
        const turn = at(u, sp);
        const d = Math.min(size, it.w * 1.1) * (0.45 + 0.55 * glow) * (0.85 + 0.15 * Math.cos(turn));
        sp.alpha = glow * fade;
        if (fil) {
          // Tête du filament, puis sa traînée sur la même courbe, de plus en plus fine et pâle.
          sp.width = sp.height = d * 0.55;
          sp.rotation = 0;
          for (let j = 0; j < sp.trail.length; j++) {
            const t = sp.trail[j];
            const uj = u - (j + 1) * TRAIL_GAP;
            if (uj <= 0) {
              t.visible = false;
              continue;
            }
            at(uj, t);
            const f = 1 - (j + 1) / (TRAIL + 1);
            t.width = t.height = d * 0.5 * (0.35 + 0.65 * f);
            t.alpha = Math.sin(uj * Math.PI) * f * fade;
          }
        } else {
          sp.width = sp.height = shape === 'boules' ? d * 1.1 : d;
          sp.rotation = still || shape === 'boules' ? 0 : u * Math.PI * 2;
        }
      }
    }
  }
  drawShadows();
  syncShadowAlpha();

  // Réserve pour les échanges avec un produit venu d'un autre lieu (A7) : Sprites préparés au chargement.
  const spares = [];
  for (let k = 0; k < settings.exchangeSpares; k++) {
    const sprite = new Sprite();
    sprite.anchor.set(0.5, 1);
    sprite.visible = false;
    spares.push({ sprite, used: false });
  }

  // Repère triangle origami au-dessus du produit à portée.
  const marker = new Graphics();
  marker.label = 'scan:marker';
  marker.poly([6, 8, 34, 8, 20, 32]).fill(0xfbf8ee).stroke({ color: 0x4a4236, width: 3, join: 'round' });
  marker.zIndex = 900;
  marker.visible = false;
  effectsParent.addChild(marker);
  let markerOn = -1;

  // Laser : un trait rouge et son halo (longueur unitaire étirée en scale.x, 0 redessin par image).
  const laser = new Graphics();
  laser.label = 'scan:laser';
  laser.rect(0, -4, 1, 8).fill({ color: 0xff463c, alpha: 0.35 }).rect(0, -1.5, 1, 3).fill(0xff3b30);
  laser.zIndex = 901;
  laser.visible = false;
  effectsParent.addChild(laser);

  // Confettis : jusqu'à 24 Graphics pré-alloués (0 Sprite teinté → 0 getImageData sous CanvasRenderer).
  const bits = [];
  const bitsCount = Math.min(BITS_MAX, settings.particles);
  for (let i = 0; i < bitsCount; i++) {
    const b = new Graphics();
    b.zIndex = 902;
    b.visible = false;
    effectsParent.addChild(b);
    bits.push(b);
  }
  let bitsOn = false;
  let dissolving = -1;

  function setMarker(index, time) {
    if (index < 0) markAt(-1, 0, 0, time);
    else markAt(index, items[index].x, items[index].y - items[index].h, time);
  }

  // Repère au-dessus d'un point (x, haut du dessin) de la scène ; key : ce qui est visé (-1 : rien).
  function markAt(key, x, top, time) {
    if (key !== markerOn) {
      marker.visible = key !== -1;
      markerOn = key;
    }
    if (key === -1) return;
    const bob = display.reduceMotion ? 0 : Math.sin(time * 5) * 6;
    marker.x = x - 20;
    marker.y = top - 46 + bob;
  }

  function hideEffects() {
    laser.visible = false;
    if (bitsOn) {
      for (const b of bits) b.visible = false;
      bitsOn = false;
    }
  }

  // Appelé à chaque image affichée. scan : état du scan (core) ; progress : avancement de la phase ;
  // tip : bout de la Scanette sur la scène { x, y }.
  function update(scan, progress, tip, time = 0) {
    syncShadowAlpha();
    if (auras.length) animateAuras(time, scan, progress);
    if (!scan.active) {
      hideEffects();
      return;
    }
    const it = items[scan.index];
    const s = sprites[scan.index];
    const cx = it.x;
    const cy = it.y - it.h / 2;

    if (scan.phase === 'laser' || scan.phase === 'dissolve') {
      const dx = cx - tip.x;
      const dy = cy - tip.y;
      const len = Math.hypot(dx, dy);
      const grow = scan.phase === 'laser' ? progress : 1;
      const fade = scan.phase === 'dissolve' ? 1 - progress : 1;
      laser.x = tip.x;
      laser.y = tip.y;
      laser.rotation = Math.atan2(dy, dx);
      laser.scale.set(len * grow, 1);
      laser.alpha = fade;
      laser.visible = true;
    } else {
      laser.visible = false;
    }

    if (scan.phase === 'dissolve') {
      if (dissolving !== scan.index) {
        dissolving = scan.index;
        const colors = it.def.colors;
        bits.forEach((b, i) => {
          b.clear()
            .roundRect(-6, -4, 12, 8, 2)
            .fill(colors[i % colors.length])
            .stroke({ color: 0x4a4236, width: 1.5 });
          b.visible = true;
        });
        bitsOn = true;
      }
      const p = progress;
      // Un produit peint dans le décor y reste (son Sprite est caché) : seules ses étincelles s'éteignent.
      if (!it.painted) {
        s.alpha = 1 - p;
        applyScale(s, it.w, it.h, 1 - 0.5 * p);
      }
      const n = bits.length;
      for (let i = 0; i < n; i++) {
        const start = noise(i, 1) * 0.45;
        const q = Math.max(0, Math.min(1, (p - start) / (1 - start)));
        const e = q * q;
        const sx = it.x + (noise(i, 2) - 0.5) * it.w;
        const sy = it.y - noise(i, 3) * it.h;
        const mx = (sx + tip.x) / 2 + (noise(i, 4) - 0.5) * 120;
        const my = Math.min(sy, tip.y) - 40 - noise(i, 5) * 60;
        const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * mx + e * e * tip.x;
        const y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * my + e * e * tip.y;
        const sc = (1 - 0.7 * e) * (0.6 + noise(i, 6));
        const b = bits[i];
        b.x = x;
        b.y = y;
        b.rotation = (noise(i, 7) - 0.5) * 6 + q * 8;
        b.scale.set(sc);
        b.alpha = q >= 1 ? 0 : 1;
      }
    } else if (bitsOn) {
      for (const b of bits) b.visible = false;
      bitsOn = false;
    }
  }

  function remove(index) {
    sprites[index].visible = false;
    dissolving = -1;
    drawShadows(); // changement d'état rare (un produit part)
  }

  function sync(index) {
    place(index);
    drawShadows(); // un produit arrive (échange)
  }

  function reserve(entry) {
    const k = spares.findIndex((sp) => !sp.used);
    if (k < 0) return -1;
    const sp = spares[k];
    sp.used = true;
    sp.sprite.texture = images.get(entry.image ?? entry.def.image).texture;
    return k;
  }

  function adopt(index, k) {
    sprites[index] = spares[k].sprite;
  }

  const p0 = { x: 0, y: 0 };
  const p1 = { x: 0, y: 0 };
  function info(stage) {
    return {
      markerVisible: marker.visible,
      auras: auras.filter((a) => a.sparks.some((sp) => sp.visible)).map((a) => items[a.i].id),
      items: items.map((it, i) => {
        stage.stageToClient(it.x - it.w / 2, it.y - it.h, p0);
        stage.stageToClient(it.x + it.w / 2, it.y, p1);
        return {
          id: it.id,
          visible: Boolean(sprites[i]?.visible),
          bounds: { x: p0.x, y: p0.y, width: p1.x - p0.x, height: p1.y - p0.y },
        };
      }),
    };
  }

  function destroy() {
    for (const s of sprites) {
      if (!s.parent && !s.destroyed) s.destroy();
    }
    for (const sp of spares) {
      if (!sp.sprite.parent && !sp.sprite.destroyed) sp.sprite.destroy();
    }
  }

  return { setMarker, markAt, update, remove, sync, reserve, adopt, info, destroy };
}
