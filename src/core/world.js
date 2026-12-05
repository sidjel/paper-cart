// L'état du monde : ce dont le jeu se souvient, lieu par lieu (logique pure, une seule source).
// Un produit scanné reste scanné, un objet pris reste pris ; l'affichage (scene/products.js) ne fait que
// montrer cet état. Les cartes et les objets portés suivent le héros (core/cards.js, core/gear.js).
//
// Par lieu : { products: [...], pickups: [...] }
//  - products : [{ id, def, image, x, y, w, h, defW, defH, shadow, loose, z, standAt, on, scanned }] — x, y :
//    bas du dessin sur la scène ; loose (posé ailleurs que sur l'étagère) : z = profondeur au sol, standAt =
//    où se placer, on = objet du décor qui le porte. Mêmes champs que ceux lus par core/scan.js.
//    image : celle du catalogue, ou (séance 114) « look » = une image du lieu, découpée dans le décor à
//    l'endroit exact du produit (le vrai produit en couleur posé devant ses copies ternes peintes) ; w, h :
//    sa taille ; defW, defH : la taille de l'image du catalogue (un produit déplacé la reprend) ;
//    shadow : ombre de contact (non pour un produit dans une panière ou un bac) ; painted : le produit est
//    celui peint dans le décor (version « en couleur », séance 114) : aucune image posée dessus, w, h = sa
//    taille dans le décor ; aura : des étincelles et un reflet (sheen : image du lieu) disent qu'il est encore
//    vivant ; home : à sa place d'origine.
//  - pickups : objets à prendre (présentoir), visés comme des produits posés ailleurs ; scanned = déjà pris.

export function createWorld() {
  return { places: {}, current: '' };
}

// Version d'un lieu (séance 114, choix dans ⚙) : place.variants[name] remplace des images (mêmes clés) et
// d'autres données du lieu (ex. shelfProducts). Sans cette version : le lieu tel quel.
export function placeVariant(place, name) {
  const v = place.variants?.[name];
  if (!v) return place;
  const { images, comment, ...rest } = v;
  return { ...place, ...rest, images: { ...place.images, ...images } };
}

// Apparence d'un produit d'étagère à sa place d'origine : image du catalogue, image du lieu (« look »),
// ou peint dans le décor (painted : pas d'image, sans ombre) ; étincelles si la version en a (aura).
function shelfLook(place, it, def) {
  const look = it.look ? place.images?.[it.look] : null;
  if (it.look && !look) throw new Error(`Image « ${it.look} » absente du lieu ${place.id}`);
  const painted = Boolean(it.painted);
  const size = painted ? it.size : look ? look.size : def.size;
  return {
    image: look ? it.look : def.image, w: size[0], h: size[1], painted,
    shadow: !painted && it.shadow !== false, aura: Boolean(place.shelfProducts?.aura), sheen: it.sheen,
  };
}

// Changer de version d'un lieu déjà visité : les produits encore à leur place d'origine prennent la place et
// l'apparence de la nouvelle version ; un produit scanné le reste.
export function restyleShelf(products, place) {
  (place.shelfProducts?.items ?? []).forEach((it, i) => {
    const e = products[i];
    if (!e?.home || e.id !== it.product) return;
    Object.assign(e, { x: it.at[0], y: it.at[1] }, shelfLook(place, it, e.def));
  });
}

// Entrer dans un lieu : son état est créé la première fois (build), retrouvé tel quel ensuite.
export function enterPlace(world, id, build) {
  if (!world.places[id]) world.places[id] = build();
  world.current = id;
  return world.places[id];
}

// Produits d'un lieu, d'après ses données. stageY(z) : hauteur sur la scène du sol à la profondeur z.
export function buildProducts(place, catalog, stageY) {
  const entry = (it, x, y, scale, extra) => {
    const def = catalog.products[it.product];
    const defW = Math.round(def.size[0] * scale);
    const defH = Math.round(def.size[1] * scale);
    return {
      id: it.product, def, image: def.image, x, y, w: defW, h: defH, defW, defH, painted: false, home: false,
      shadow: it.shadow !== false, aura: false, loose: false, z: undefined, standAt: undefined, on: undefined, scanned: false, ...extra,
    };
  };
  const out = (place.shelfProducts?.items ?? []).map((it) => entry(it, it.at[0], it.at[1], 1, { home: true, ...shelfLook(place, it, catalog.products[it.product]) }));
  for (const it of place.looseProducts?.items ?? []) {
    const [wx, wz] = it.at;
    out.push(entry(it, wx, stageY(wz) - it.lift, it.scale ?? 1, { loose: true, z: wz, standAt: it.standAt, on: it.on }));
  }
  return out;
}

// Objets à prendre : au présentoir (au fond, backZ, contre l'étagère ; on s'y présente de face), et posés
// au sol (place.pickups : at = [x, z] ; stageY(z) : hauteur sur la scène). Un objet caché dans un
// carton (place.carton.hides) n'est pas disponible tant qu'il n'est pas ouvert (scanned : indisponible).
export function buildPickups(place, backZ, stageY) {
  const deskZ = place.accueil?.z ?? backZ;
  const desk = (place.accueil?.items ?? []).map((it) => {
    const iz = it.z ?? deskZ;
    return {
      id: it.id, x: it.at[0], z: iz, loose: true, scanned: false, standAt: [[it.at[0], iz - 20]], y: it.at[1] + it.h, w: it.w, h: it.h,
    };
  });
  const floor = (place.pickups?.items ?? []).map((it) => ({
    id: it.id, x: it.at[0], z: it.at[1], loose: true, scanned: place.carton?.hides === it.id, standAt: it.standAt, y: stageY(it.at[1]), w: it.w, h: it.h,
  }));
  return [...desk, ...floor];
}

// Échange (panier plein) : le produit `from` (reposé) prend la place du produit `to` (qu'on vient de scanner).
export function moveProduct(products, from, to) {
  const a = products[from];
  const b = products[to];
  a.x = b.x;
  a.y = b.y;
  // Un produit déplacé reprend l'image du catalogue (le « look » découpé dans le décor ne vaut qu'à sa place).
  a.image = a.def.image;
  a.w = a.defW;
  a.h = a.defH;
  a.shadow = b.shadow;
  a.aura = false;
  a.painted = false;
  a.home = false;
  a.loose = b.loose;
  a.z = b.z;
  a.standAt = b.standAt;
  a.on = b.on;
  a.scanned = false;
}

// Panier plein : une carte est reposée pour faire de la place au produit `target`, dans le lieu `placeId`.
// Son produit prend la place du produit scanné, sur ce rayon-ci (règle de l'auteur, séance 63) :
// - carte de ce lieu : son produit d'origine y est déplacé → { from, to } ;
// - carte d'un autre lieu (A7, séance 67) : un nouveau produit est posé ici → { product, to }.
// Renvoie l'échange prévu, ou null (rien de reposé).
export function planSwap(dropped, placeId, target) {
  if (!dropped) return null;
  if (dropped.place === placeId && dropped.slot >= 0) return { from: dropped.slot, to: target };
  if (dropped.place && dropped.place !== placeId && dropped.productId) return { product: dropped.productId, to: target };
  return null;
}

// Le produit `def` posé à la place du produit `to` (même endroit, même échelle que lui), prêt à scanner.
export function swapEntry(products, to, id, def) {
  const b = products[to];
  const k = b.defW / b.def.size[0];
  const w = Math.round(def.size[0] * k);
  const h = Math.round(def.size[1] * k);
  return { id, def, image: def.image, x: b.x, y: b.y, w, h, defW: w, defH: h, shadow: b.shadow, aura: false, painted: false, home: false, loose: b.loose, z: b.z, standAt: b.standAt, on: b.on, scanned: false };
}

// La carte du produit `scanned` arrive : si l'échange prévu l'attendait, le produit reposé prend sa place.
// catalog : data/products.json (pour un produit venu d'un autre lieu). Renvoie l'indice du produit posé, ou -1.
export function applySwap(pending, products, scanned, catalog) {
  if (!pending || pending.to !== scanned) return -1;
  if (pending.product) {
    products.push(swapEntry(products, pending.to, pending.product, catalog.products[pending.product]));
    return products.length - 1;
  }
  moveProduct(products, pending.from, pending.to);
  return pending.from;
}
