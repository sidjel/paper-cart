# Outils de préparation des images (`tools/`)

Outils centralisés et versionnés dans le dépôt (règle de `GEMINI.md` : un seul outil par tâche, pas un script par image).

> **Sources lourdes (`.kra` Krita, vidéos brutes)** : conservées hors Git dans `_assets_stock/` (exclu par `.gitignore`). Penser à sauvegarder `_assets_stock/` sur un cloud ou un disque externe.

---

## 1. MCP Krita et plugin Krita (installation locale, hors dépôt)

Permet à l'agent d'ouvrir, inspecter, retoucher et exporter des documents `.kra` directement dans Krita :

1. **Krita** : installer Krita (Windows x64) avec support Python intégré.
2. **Plugin Krita** : copier le dossier du plugin bridge MCP dans le dossier `pykrita` de Krita (`%APPDATA%\krita\pykrita\` sous Windows), puis l'activer dans Krita (*Configuration → Configurer Krita → Gestionnaire de modules Python*) et redémarrer Krita.
3. **Serveur MCP Krita (`0.2.2`)** : installer le serveur MCP localement (hors dépôt) et le déclarer dans la configuration MCP de l'environnement de travail (sans secret ni jeton requis ; communication locale uniquement).
4. **Utilisation** : lancer Krita avant de solliciter les outils `krita_*` depuis l'agent.

---

## 2. FFmpeg (installation locale)

Requis par `video_to_sprites.ps1` (extraction d'images natives) et pour la préparation audio.

- Installer `ffmpeg` et `ffprobe` dans le `PATH` système (ou dans `%USERPROFILE%\.gemini\tools\ffmpeg\`, ou utiliser les binaires fournis dans `<dossier-krita>\bin\`).
- `video_to_sprites.ps1` résout automatiquement `ffmpeg` et `ffprobe` dans cet ordre.

---

## 3. Extraction Vidéo → Sprites (`tools/video_to_sprites.ps1`)

Extrait toutes les images natives d'une vidéo d'animation, sélectionne un cycle régulier (ex. 16 images) et vérifie qu'il n'existe **aucun doublon** (différence MAD entre images consécutives et sur le bouclage fin → début).

### Exemple d'usage (PowerShell, à la racine du dépôt)
```powershell
.\tools\video_to_sprites.ps1 `
  -Video "_assets_stock\ma-video.mp4" `
  -OutDir "public\art\heros-test" `
  -Prefix "heros-s-walk-" `
  -StartFrame 48 -Step 2 -Count 16
```

### Paramètres principaux
- `-Video` *(obligatoire)* : chemin vers la vidéo source (`.mp4`, `.mov`, etc.).
- `-OutDir` : dossier de sortie des sprites (défaut : `public\art\heros-test`).
- `-Prefix` : préfixe de nommage des images finales (défaut : `heros-s-walk-`).
- `-StartFrame`, `-Step`, `-Count` : image de départ, pas d'échantillonnage et nombre d'images du cycle (défaut : `1`, `2`, `16`).
- `-MinDiffMad` : seuil minimal de différence MAD entre deux images pour signaler un doublon (défaut : `0.6`).
- `-WorkDir` : dossier temporaire de travail hors Git (défaut : `_assets_stock\work_extract`).

---

## 4. Contrôle qualité d'une planche de sprites (`tools/check_spritesheet.mjs`)

Outil unique lancé sur chaque planche avant présentation à l'auteur ou intégration dans le jeu :
- vérifie l'absence de **trous blancs internes** au-delà du liseré papier blanc (avec zone yeux propre à chaque personnage via `--eye-box`), et contrôle les poses « yeux fermés » (`--no-eye-protect`) **sans aucune protection** (`0` pixel blanc toléré dans les yeux) ;
- range à part (`outlineSlits`, informatif, sans échec) un blanc relié au liseré extérieur : fente étroite remplie par le liseré papier (entre les jambes, sous le bras) ; une fente refermée par un trait gris très fin reste comptée comme trou et se vérifie à l'œil (agent de sécurité, séance 106 : `38` fentes reconnues, `4` restantes de `35–76 px` vérifiées au zoom, choix 1A de l'auteur : liseré gardé) ;
- vérifie qu'aucune case ne coupe le dessin sur les bords (`clippedEdges = []`) ;
- (séance 109, règle de l'auteur) refuse les **points presque noirs sur le corps** (`darkBody = []`) : dans la bande du buste (`--body-band 0.24,0.62`, part de la hauteur de la case), au plus `--max-dark-px 20` pixels opaques de luminosité < `--dark-lum 30` par image ; sinon, régler le plancher des noirs de l'outil (`cutout.darkFloor`). `--body-band off` pour un vêtement vraiment noir, avec l'accord de l'auteur (✅ choix 1A de l'auteur, séance 110 : l'agent, gilet noir, et l'hôtesse, col et lunettes noirs, sont exemptés) ;
- contrôle chaque séquence (`--seq` ou `--loop` avec bouclage fin → début) contre les doublons exacts et les sauts excessifs (`ratio max/médiane`), sans jamais retirer d'images intermédiaires en mouvement ;
- (séance 111) **même personnage d'une vue à l'autre**, quand il est fait de plusieurs vidéos (profil, face, dos) : `--views profil:1-15,face:16-31,dos:32-51` (images de chaque vue). Refuse un écart de hauteur du dessin de plus de `--max-view-height 0.03` et un écart de couleur dominante de plus de `--max-view-de 6` (ΔE : ~2 à peine visible, > 6 nettement différent) dans chaque bande du corps (`--view-bands 0.32-0.55,0.64-0.82`, part de la hauteur du dessin : haut et bas des vêtements). Compare aussi la hauteur du sommet aux semelles et le **niveau des semelles** (liseré blanc exclu ; écart max `--max-view-sole 0.01` de la hauteur : sinon une vue flotte au-dessus du sol). Refuse aussi (séance 112) une **tête** dont la largeur diffère de plus de 15 % (`--min-view-head 0.85` : cela vient de la vidéo, à refaire) et des **proportions** différentes : limite entre deux vêtements (bas de la veste) et bas du dernier (bas de la jupe), écart max `--max-view-part 0.035` de la hauteur (réglé sur la face et le dos de la mamie validés : 0,026). Refuse aussi des **cheveux** d'une autre couleur (10 % du haut du dessin, gris compris : couleur moyenne ΔE ≤ `--max-view-top-de 6`, luminosité des parties claires à `--max-view-top-light 8` près : sans reflets clairs, des cheveux de même couleur moyenne paraissent plus gris) et, dans chaque vue, un **haut de silhouette qui change d'une image à l'autre** (encoche qui va et vient de plus de `--max-top-notch 30` px : clignotement en jeu ; remède : `cutout.closeTop`). Refuse aussi les **zones pâles au cou** (séance 112 : blanc du liseré ou crème du fond collés au liseré, au-delà de son épaisseur, dans la bande `--slit-band 0.22-0.35` de la case ; plus de `--max-slit-px 60` px) : planche d'avant refusée (92 à 122 px), planche avec comblement crème refusée (517 à 610 px), nouvelle acceptée (≤ 43). Entre les jambes et la canne, le liseré dans les fentes reste informatif (choix 1A de la séance 106). Affiche la pointe de la canne sous les semelles (informatif). Images d'une vue : `a-b`, `n`, ou morceaux joints par `+` (`side:1-19+56`). `--views-only` : seul ce contrôle fait échouer.
- **Obligatoire et automatique** (séance 112, règle de l'auteur) : `build_npc_spritesheet.mjs` lance ce contrôle à la fin de chaque fabrication dès que la planche mélange plusieurs vidéos (une vue par vidéo, comparée à toutes les autres) et **échoue** (code de sortie 1) au moindre écart. Réglages propres au personnage : `check.viewArgs` dans sa config. Mamie : planche avec l'ancienne vidéo de profil refusée (couleur ΔE 7,3 et 8, tête 0,80), planche avec la vidéo de profil v2 acceptée (ΔE ≤ 4,7, tête ≥ 0,86, proportions ≤ 0,026).

### Exemple d'usage (à la racine du dépôt)
Planche recadrée de l'hôtesse utilisée par le jeu (`--frames` : voir « Recadrage serré » plus bas ; une planche en grille se contrôle avec `--cols 9 --rows 8` à la place) :
```powershell
node tools/check_spritesheet.mjs `
  --sheet public/art/accueil/hotesse-sheet.webp `
  --frames _assets_stock/hotesse_v1/hotesse_sheet.json --outline 5 `
  --eye-box 44,54,188,146 --no-eye-protect 2 `
  --seq droite:0,3,4,5,6,7,8,9,10,11,10,9,8,7,6,5,4,3,0 `
  --seq gauche:0,12,13,14,15,16,17,18,19,20,19,18,17,16,15,14,13,12,0 `
  --loop parole:63,64,65,66,67,68,69,70,71,70,69,68,67,66,65,64
```

---

## 5. Fabrication complète d'une planche PNJ (`tools/build_npc_spritesheet.mjs`)

Outil générique unique pour tout PNJ origami (buste derrière un comptoir via `"cropMode": "bust"`, ou personnage debout en pied comme l'agent de sécurité via `"cropMode": "full"`). Sans chemin personnel ni dépendance nouvelle (Node + FFmpeg + Chromium Playwright).

Ce qu'il fait en une passe :
1. Extrait les images natives de chaque vidéo via FFmpeg (si le dossier d'extraction est vide) ;
2. Détoure sur fond uni + vide tous les trous blancs internes fermés (zone yeux propre au personnage) ;
3. Peint optionnellement les 2 poses de clignement en haute résolution (`mi-clos`, `fermé`) avant réduction avec la teinte de peau échantillonnée localement ;
4. Recadre et aligne toutes les cases à la taille exacte 4K `Fin` (1:1), recalibre les teintes HSL sur l'image de référence, applique la netteté 3×3 et le liseré papier blanc ;
5. Calcule automatiquement les durées exactes par image (`|Δf| / ips`), exporte la planche WebP, la planche contact, le zoom clignement, le bloc JSON `sheet` prêt pour `src/data/places/*.json`, et (en option) les aperçus animés côte à côte `.gif` / `.webp` (vidéo source `×1` vs PNJ en décor `×1`).

### Commande
```powershell
npm run build:npc -- --config _assets_stock/<personnage>/<personnage>_config.json
# Option --no-preview pour sauter la génération des aperçus côte à côte
```

### Exemple exact utilisé pour l'hôtesse d'accueil (`public/art/accueil/hotesse-sheet.webp`)
Sans `"trim"`, reproduit la planche en grille `2 520 × 2 560 px` (`72` images `9×8`, `280 × 320 px` = 1:1 en 4K `Fin`, `12 i/s` en mouvement) à l'identique (même SHA-256). Le jeu utilise depuis la séance 106 la version recadrée : même réglage avec `"trim": true` dans `cell` (`_assets_stock/hotesse_v1/hotesse_config.json`, sortie directe dans `public/art/accueil/hotesse-sheet.webp`) :
```json
{
  "sources": {
    "fps": 24,
    "reference": "_assets_stock/hotesse_v1/hotesse_face.jpg",
    "videos": {
      "idle": {
        "video": "_assets_stock/hotesse_v1/blonde_regarde.mp4",
        "framesDir": "_assets_stock/hotesse_v1/work_regarde/all_frames"
      },
      "talk": {
        "video": "_assets_stock/hotesse_v1/blonde_qui_parle.mp4",
        "framesDir": "_assets_stock/hotesse_v1/work_parle/all_frames"
      }
    }
  },
  "cell": {
    "w": 280, "h": 320, "cols": 9, "rows": 8,
    "targetHeight": 294, "anchorX": 116, "anchorY": 306,
    "cropMode": "bust"
  },
  "cutout": {
    "bgTolOuter": 30, "bgTolFringe": 42, "holeMinPx": 35,
    "eyeBoxRel": { "dx": 0.18, "y1": 0.15, "y2": 0.42 },
    "sharpen": 0.65, "outerOutline": 4.8, "innerOutline": 3.0,
    "bustRatioIdle": 0.36, "bustRatioTalk": 0.50
  },
  "hslCalibration": { "enabled": true },
  "blink": {
    "enabled": true,
    "skinSample": [352, 188, 372, 202],
    "lenses": [
      { "cx": 325, "cy": 179, "rx": 24.5, "ry": 24.0, "tilt": -0.10 },
      { "cx": 395, "cy": 166, "rx": 25.0, "ry": 24.5, "tilt": -0.12 }
    ],
    "halfLidFrac": 0.50, "fullLidFrac": 0.68,
    "durations": { "half": 0.04, "full": 0.07 },
    "zoomRect": [66, 62, 96, 72]
  },
  "sequences": {
    "neutral": { "video": "idle", "f": 93 },
    "gestures": [
      { "name": "Droite", "video": "idle", "mode": "pingpong", "frames": [49, 47, 45, 43, 41, 39, 37, 35, 33], "holdFrames": 10 },
      { "name": "Gauche", "video": "idle", "mode": "pingpong", "frames": [53, 55, 57, 59, 61, 63, 65, 67, 69], "holdFrames": 8 },
      {
        "name": "Cheveux", "video": "idle", "mode": "forward",
        "frames": [95, 97, 99, 101, 103, 105, 107, 109, 111, 113, 115, 117, 119, 121, 127, 129, 131, 133, 135, 137, 139, 141, 143, 145, 165, 167, 169, 171, 173, 175, 177, 179, 181, 183, 185, 187, 189, 191, 193, 195, 197, 199],
        "endFrame": 201
      }
    ],
    "talk": { "video": "talk", "mode": "pingpong", "frames": [120, 122, 124, 126, 128, 130, 132, 134, 136] }
  },
  "outputs": {
    "sheetWebp": "public/art/accueil/hotesse-sheet.webp",
    "webpQuality": 92,
    "contactPng": "_assets_stock/hotesse_v1/planche_contact.png",
    "zoomBlinkPng": "_assets_stock/hotesse_v1/zoom_clignement.png",
    "sheetJson": "_assets_stock/hotesse_v1/hotesse_sheet.json"
  },
  "preview": {
    "background": "public/art/accueil/accueil-fond.webp",
    "at": [1326, 718], "scale": 0.5, "panel": [360, 264], "fps": 25,
    "outDir": "_assets_stock/hotesse_v1/previews",
    "clips": [
      {
        "name": "comparatif_parole",
        "segments": [
          { "type": "talk", "video": "talk", "srcStart": 120, "srcEnd": 184, "duration": 2.68, "srcCropY": 20, "srcCropH": 740, "label": "Parole (12 i/s · ×1)" },
          { "type": "idle", "video": "talk", "srcFixed": 152, "duration": 0.88, "srcCropY": 20, "srcCropH": 740, "label": "Fin de bulle → neutre" }
        ]
      }
    ]
  }
}
```

### Recadrage serré par image (`"trim": true` dans `cell`)
Réduit le poids de la planche sans rien changer à l'affichage :
- chaque case (`w × h`, déjà alignée sur le point d'appui) est rognée au plus près de son dessin (pixels non transparents + `trimPad` px transparents, défaut `1`) ;
- les rectangles sont rangés en étagères sur une planche compacte (écart `trimGutter` px entre deux images, défaut `4`, positions arrondies à `trimAlign`, défaut `2`, pour que le profil `Léger` réduit de moitié ne mélange jamais deux images voisines) ; deux rangements sont essayés pour chaque largeur (tri par hauteur, ou tri par largeur posé sur la première étagère où l'image tient, utile quand toutes les images ont la même hauteur) et la plus petite surface l'emporte (≤ `4 096 px` de côté ; sinon l'outil s'arrête avec la surface utile à réduire) ;
- le bloc `sheet` ne contient plus `cols` / `rows` mais `frames: [[x, y, w, h, ox, oy], …]` : rectangle sur la planche + position d'origine dans le cadre `w × h`. Le jeu crée une `Texture` PixiJS avec `orig` (cadre complet) et `trim` (position d'origine) : **même cadre, même point d'appui, aucun saut** ;
- la console affiche le gain (`Mpx` avant / après).

Contrôle : `node tools/check_spritesheet.mjs --sheet <planche> --frames <fichier.json>` (au lieu de `--cols` / `--rows`) replace chaque image dans son cadre avant les contrôles habituels et vérifie en plus que le bord de chaque rectangle est entièrement transparent (`trimCut = []`, sinon le recadrage a coupé le dessin).

Hôtesse (séance 106, intégrée au jeu) : `2 520 × 2 560` (`6,45 Mpx`) → `3 397 × 1 582` (`5,37 Mpx`), **−1,08 Mpx (−17 %)** ; gain limité car le buste remplit déjà presque toute la hauteur de sa case (`310–314 / 320 px`), seule la largeur se resserre. Les 72 images replacées dans leur cadre ont **0 px d'écart** de contour et de centre avec la planche en grille (seul le bruit de compression WebP diffère). Un personnage en pied, plus étroit que sa case, gagne bien davantage.

### Autres réglages (ajoutés pour l'agent de sécurité, séance 106)
- `cell.align: "neutral"` : toutes les images (parole comprise) reçoivent le placement de la pose neutre. À utiliser quand tout vient d'une seule vidéo à caméra fixe : le mouvement réel (ex. un pas en avant) est gardé tel quel, sans recentrage image par image ni saut entre deux séquences.
- `cutout.holeTol` (défaut `0`) : un creux fermé est vidé s'il est proche de la couleur du fond, ombre comprise (comme l'extérieur) ; à `0`, seulement s'il est presque blanc (réglage de l'hôtesse).
- `cutout.tintTol` (défaut `0`) : refuse comme « fond » un pixel dont la teinte s'écarte de celle du fond (ex. chemise gris-bleu sur fond gris chaud) ; permet d'élargir `bgTolOuter` pour enlever l'ombre au sol sans percer les vêtements clairs.
- Gestes `pingpong` : un écart `≥ pauseMinFrames` (défaut `6`) entre deux numéros vidéo compte comme une pause (quasi-copies fusionnées) dans le résumé, comme en mode `forward`.
- Aperçu : `preview.anchorFrac` (part du panneau au-dessus du point d'appui, défaut `0.74` ; `0.9` pour un personnage en pied) et `startSec` sur un segment `gesture` (commence au milieu du geste, ex. le retour d'un aller-retour).
- Sans `cols` / `rows` (planche recadrée), la grille de référence de la planche contact est carrée.

### Autres réglages (ajoutés pour la mamie, séance 107)
- `cell.align: "video"` : un placement par vidéo source (médiane de ses images). Pour un PNJ fait de plusieurs vidéos à caméra fixe (marche de profil, de face, de dos) : chaque marche garde son mouvement réel, sans recentrage image par image.
- `cutout.bgChromaMax` (défaut `22`) : écart maximal entre la plus forte et la plus faible des couleurs R, V, B pour qu'un pixel compte comme fond. À relever (ex. `40`) pour un fond crème ou chaud, sinon le fond reste opaque.
- `cutout.tintTolBG` (défaut `0`, désactivé) : refuse aussi comme « fond » un pixel **plus bleuté** que le fond (écart bleu − vert qui dépasse celui du fond de plus de cette valeur ; un seul sens, car le fond crème peut être moins bleu sur un côté). Sur fond crème, sépare le fond des reflets pâles des cheveux gris, que `tintTol` seul laissait percer.
- `cutout.bgBlur` (défaut `0`) : la couleur du fond est jugée sur une copie lissée (carré de `2 × bgBlur + 1` px) pour que le grain de la vidéo ne laisse pas de taches mouchetées ; le détourage reste net.
- Aperçu, segment `loop: true` : le geste tourne en boucle pendant toute la durée du segment (boucle de marche).
- `cutout.holeFromRel` (défaut `0`) : les creux fermés ne sont vidés qu'à partir de cette part de la hauteur du personnage (ex. `0.5` : jamais dans les cheveux ni le visage, où les reflets clairs ressemblent au fond).
- `cutout.minIslandPx` (défaut `0`) : retire les petits îlots opaques détachés du personnage (moins de ce nombre de pixels), comme des points de l'ombre au sol.
- `cutout.floorFromRel`, `cutout.floorLumMin`, `cutout.floorChromaMax` (séance 108 ; défauts `1`, `0` = désactivé, `50`) : sous `floorFromRel` (part de la hauteur de l'image, ex. `0.85`), tout pixel assez clair (luminosité ≥ `floorLumMin`, ex. `140`) et peu coloré (écart R/V/B < `floorChromaMax`) compte comme fond : enlève l'ombre grise ou chaude sous les pieds, que le test de teinte gardait (le « blanc sous les pieds » une fois le liseré posé). Chaussures sombres et canne gardées.
- `cutout.gradMax` (séance 108, défaut `0` = désactivé ; mamie `3`) : le fond extérieur ne s'étend qu'à travers des zones lisses (écart entre voisins ≤ `gradMax` sur la copie lissée) : il s'arrête au contour du dessin même quand l'intérieur a la couleur du fond. Sans lui, sur fond crème, le col du chemisier et les reflets clairs des cheveux étaient effacés dans une image et pas dans la suivante : clignotement en jeu (l'étagère sombre se voyait à travers). Les creux fermés restent vidés par `holeTol` / `holeMinPx`.
- `cutout.outlineColor` (séance 108, défaut `[251, 248, 238]`, crème) et `outerOutline` / `innerOutline` : couleur et rayon du liseré. **Liseré du héros** : blanc `[252, 252, 251]`, ≈ `3,6 px` de scène à l'échelle 1 ; pour le reproduire, `outerOutline ≈ 3,6 / scale du PNJ + 0,8` (mamie `7.6`, agent `8.2`, hôtesse `8.0`).
- `sources.videos.<clé>.cutout` (séance 108, facultatif) : réglages de détourage propres à une vidéo, qui remplacent ceux de `cutout` pour ses images seulement (ex. une vidéo au fond plus blanc). Pour les poses immobiles, préférer la 1ʳᵉ image d'une vidéo de marche (même fond, mêmes réglages) à une autre vidéo : la mamie s'y tient immobile, jambes parallèles.
- `cutout.grade` (séance 109, facultatif) : retouche des couleurs de toute la planche, appliquée à chaque image avant la netteté et le liseré : `contrast`, `saturation`, `gamma`, `brightness` (mêmes effets que le filtre `eq` de ffmpeg, `1` = inchangé) et `rgb` (gains rouge, vert, bleu). Mamie : `{ contrast: 1.2, saturation: 1.4, gamma: 0.9 }` (choix 8C de l'auteur : ombres plus sombres et couleurs plus vives, plus proches du héros).
- `sources.videos.<clé>.cutout.match` (séance 109, facultatif) : même retouche, pour une seule vidéo et **avant** `grade`, pour accorder ses couleurs à celles des autres (ex. l'ancienne vidéo « tour » de la mamie, veste plus mauve : `{ rgb: [1.0, 0.99, 0.95] }`).
- `cell.footMinRel` (séance 111, facultatif, `cropMode: "full"`) : le sol (point d'appui `anchorY` et bas de la mise à hauteur) est la ligne la plus basse du dessin assez large pour être des semelles (au moins `footMinRel` × la hauteur du dessin), et non le point le plus bas : de profil, le bout de la canne descend sous les chaussures et soulevait la mamie. Mamie : `0.04`, `anchorY` 662 (la canne garde de la place dessous).
- `match.bands` (séance 111, facultatif) : gains `rgb` propres à une bande de la case `[{ from, to, rgb }]` (part de la hauteur de la case, raccord en douceur sur `blend` px, défaut 12), qui ne touchent que les **couleurs franches** (saturation ≥ `bandSat`, défaut 0,2) : les blancs et les gris (col, cheveux) restent tels quels. Mamie, vidéo de profil v2 (séance 112) : veste `{ from: 0.22, to: 0.6, rgb: [1.04, 1.02, 1.06] }`, jupe `{ from: 0.6, to: 0.82, rgb: [1.02, 1.02, 1.045] }` (un peu plus orangées que de face et de dos ; gains = rapport des couleurs moyennes **mesurées dans les vidéos brutes**, avant la retouche commune qui amplifie les écarts, puis ajustés d'après le contrôle). Vérifier ensuite avec `check_spritesheet --views`.
- `cutout.closeTop` (séance 109, facultatif, ex. `{ px: 24, rel: 0.3 }` ; séance 112 : mis sur toutes les vidéos de la mamie, les cheveux clignotaient de profil et de face ; **`rel` limité aux cheveux (mamie `0.17`)** : à `0.3`, il comblait aussi le creux du cou avec le crème du fond)
- `cell.erase` (séance 112, choix 2B de l'auteur, facultatif) : gomme manuelle `[{ cell, rects: [[x0, y0, x1, y1]] }]` (coordonnées de la case 420 × 700, indices de la planche) : rend transparent ce que la vidéo a laissé et qu'aucun réglage ne sépare du dessin, avant le liseré. Mamie : ombre portée du pied levé, de dos (images 36, 37, 46, 55). Les zones se relèvent sur une grille au zoom ; **les indices changent si les gestes changent** : revérifier après toute modification des gestes.
- `cutout.slitOutline` (séance 112, facultatif, défaut `0`) : dans un creux étroit (dessin des deux côtés à moins de `outerOutline`), le liseré n'a que ce rayon de chaque côté au lieu de remplir tout le creux de blanc. Mamie : `2.5` (cou). L'agent n'en a pas : liseré gardé entre les jambes (choix 1A de la séance 106). : referme les encoches du contour dans le haut de la silhouette (part `rel` de sa hauteur), sur `px` pixels : les reflets des cheveux ont parfois la couleur exacte du fond, que le détourage mangeait. Le bas (canne, jambes) n'est pas touché.

- `cutout.darkFloor` (séance 109, facultatif, ex. `{ lum: 45, knee: 90, fromRel: 0.24, toRel: 0.62 }`) : **plancher des noirs**, appliqué après la netteté, dans une bande de la case (part de sa hauteur) : les pixels opaques plus sombres que `knee` sont relevés en douceur jusqu'à `lum` au moins, du même ajout sur R, V, B. Mamie : les coutures sombres de sa veste (déjà irrégulières d'une image à l'autre dans la vidéo), creusées par la netteté et le renfort 8C, faisaient des points noirs qui clignotaient sur la poitrine de profil (150 à 600 pixels presque noirs par image dans le buste → 0).
Exemple complet d'un personnage en pied : `_assets_stock/agent_v1/agent_config.json` (agent de sécurité, `41` images, `13,25 Mpx` recadrées au lieu de `19,96 Mpx`, sortie `public/art/accueil/agent-securite-sheet.webp`). Dans le lieu, son bloc `sheet` garde la première moitié du geste « Stop » (`raise`, jusqu'au sommet) et `talkFrom` (première image bras tendu) : le jeu rejoue la levée à l'envers pour baisser le bras (`src/core/guard.js`).

### Vidéos sources : prompts Gemini Omni 1.2 Flash (obligatoire, séance 112)

Règle de l'auteur (`GEMINI.md`, « Images ») : chaque prompt vidéo respecte la documentation officielle, **relue avant d'écrire** (elle évolue) : [Omni dans AI Studio](https://aistudio.google.com/docs/omni) (ancienne adresse ai.google.dev/gemini-api/docs/omni, redirigée) et [guide de prompts DeepMind](https://deepmind.google/models/gemini-omni/prompt-guide/). Ce qu'elle dit (lu le 04/12/2026, relu le 08/12/2026) :
- Modèle `gemini-omni-1.2-flash` (la 1.1 est redirigée vers la 1.2 depuis le 03/12/2026). Durée en secondes entières, **3 à 15 s** (10 par défaut) ; **720p** par défaut (1080p et 4K possibles, agrandies par l'outil) ; format **9:16** ou 16:9 (16:9 par défaut : choisir 9:16 dans les réglages, pas seulement dans le texte).
- Le prompt décrit, en anglais et en détail : **cadrage et mouvement de caméra, style, lumière, lieu, action**. Caméra fixe : « static, locked off », prise unique : « one continuous shot », pas de coupe (« no scene cuts »). Un prompt vague donne de moins bons résultats.
- **Images de référence** : jusqu'à 6 (3 par personnage). Leur rôle se dit **en phrases** (« the woman from the reference images »), **sans balises** (`<FIRST_FRAME>`, `<IMAGE_REF_0>`… sont abandonnées). Première et dernière image : seulement de 3 à 10 s.
- **Pas de champ « negative prompt »** : écrire les interdits dans le prompt, en phrases (« Do not … », « She never … »).
- **Le son est généré par défaut**, sans réglage pour l'enlever : écrire « No dialogue, no music, no sound effects. » (on ne garde de toute façon que les images).
- Aucune syntaxe de boucle ni de cadence d'images documentée : la boucle se choisit après coup dans les images (outil de recherche de boucle : écart image à image).

Exigences du jeu, à mettre dans chaque prompt d'un même personnage : mêmes **images de référence** pour toutes les vues ; une image d'une vidéo déjà validée (tête, cheveux) ne s'ajoute que si l'image principale ne suffit pas, et **jamais d'une autre vue que celle filmée** (choix 1A de l'auteur, séance 118 : une image de face pousse Omni à tourner le personnage vers la caméra), **mêmes proportions** écrites noir sur blanc (taille de la tête par rapport au corps, longueur de la veste…), même fond uni crème, même lumière douce de face, corps entier dans le cadre avec une marge, marche **sur place** (tapis caché), canne dans la même main. **Même cadence dans toutes les vidéos de marche** (séance 118) : avant la planche, `node tools/measure_gait.mjs <vidéo>:side|front|back …` donne pour chacune les pas par seconde, la régularité et, de profil, l'écart des pieds ; il échoue si une cadence s'écarte de plus de 8 % de la première. Dans le prompt, demander une marche franche et régulière, d'environ deux pas par seconde. Puis fabrication et contrôle automatique des vues (§4) : une vidéo refusée se refait.

### Adapter pour un autre PNJ (ex. agent de sécurité)
- Mettre `"cropMode": "full"` (mesure sommet de la tête → semelles au sol, `anchorY` au niveau des pieds) et adapter `w`, `h`, `targetHeight` à la taille réelle en 4K `Fin`.
- Ajouter `"trim": true` dans `cell` (recadrage serré, voir ci-dessus).
- Renseigner `"eyeBoxRel"` propre au personnage (et `"blink": { "enabled": false }` si aucun clignement synthétisé n'est requis).
- Contrôler systématiquement la planche produite avec `npm run check:spritesheet` avant de la présenter à l'auteur.

## 6. Objets du décor (`tools/build_props.mjs`, séance 110)

Pour un dessin d'objet (présentoir, meuble…) fourni sur un **fond en damier gris et blanc dessiné dans l'image** (pas de vraie transparence). L'outil retire le damier (gris neutre relié aux bords de la case ; le papier crème du dessin est légèrement chaud, rouge > bleu, et reste), garde le plus grand morceau d'un seul tenant (les traînées blanches du damier disparaissent), adoucit le bord, recadre, met à la hauteur voulue, retourne en miroir si demandé et écrit le WebP. Une image peut contenir plusieurs vues (`pieces`).

```powershell
npm run build:props -- --config _assets_stock/presentoir-maxi/props_config.json
```

Réglages (fichier hors dépôt, à côté du dessin) : `source`, `webpQuality`, `background` (`maxChroma` : écart maximal entre rouge, vert et bleu d'un pixel du damier, défaut 3 ; `minLum` : sa luminosité minimale, défaut 165), `previewDir` (copies PNG pour vérifier). Image déjà transparente mais entourée d'un halo de couleur (produits de la séance 110) : `"background": { "kind": "alpha", "minAlpha": 160 }` (les pixels moins opaques que `minAlpha` sont retirés) ; avec `"keepInnerAlpha": true` (séance 112), les zones transparentes **à l'intérieur** du dessin (vitres, fonds de casiers en verre) gardent leur transparence d'origine au lieu de devenir opaques, et `pieces` : `name`, `box` [x0, y0, x1, y1] dans l'image, `out`, `height` (0 = taille d'origine), `flip`, `rotate` (séance 111 : angle en degrés, sens des aiguilles d'une montre, ou `"auto"` = l'angle qui rend le dessin le moins haut, entre -60° et 60° : couche à plat un produit dessiné en biais ; l'outil affiche l'angle choisi). L'outil affiche la taille finale de chaque vue, à reporter dans `images` du lieu ; dans `props`, `anchor` = milieu du bas du dessin, `perspectiveScale` = même loi de perspective que le héros.

### Images sources : prompts ChatGPT Images (obligatoire, séance 112)

Docs officielles, à relire avant chaque prompt : <https://developers.openai.com/api/docs/guides/image-generation> et le guide de prompts du cookbook OpenAI. Points retenus :
- Fond transparent : le demander en toutes lettres (« fully transparent background ») avec une sortie PNG ou WebP. Un damier dessiné n'est pas de la transparence. Redemander la transparence à chaque retouche. Formats : 1024×1024, 1536×1024, 1024×1536.
- Ordre du prompt : d'abord l'image voulue, puis des sections nommées (sujet, composition, style, contraintes).
- Images jointes : les numéroter et donner le rôle de chacune (« Image 1 = référence de couleurs… »).
- Cohérence entre deux vues : écrire « change only … », lister ce qui doit rester identique et répéter les détails clés (couleurs, forme, contour).
- Texte dans l'image : le texte exact entre guillemets. Exclusions en phrases simples (« No watermark », « no logos »).
- Adapter au jeu : couleurs relevées sur une capture du lieu (codes hexadécimaux), style papier plié, caméra de face à hauteur d'adulte, pas d'ombre au sol (le jeu ajoute la sienne).

Exemple complet : `_assets_stock/presentoir-maxi/prompt_chatgpt_images.md` (hors dépôt).

### Images sources : prompts Nano Banana (Gemini, séance 114)

Doc officielle, à relire avant chaque prompt : <https://aistudio.google.com/docs/image-generation>. Points retenus (04/12/2026) :
- Modèles : **Nano Banana 2.1** (`gemini-nano-banana-2.1`, le modèle courant) ; Nano Banana Pro (`gemini-3-pro-image`, meilleur texte, mais **pas de 4:1**). Formats 2.1 : 1:1 à 8:1, dont **4:1** (2K = 4096 × 1024, 4K = 8192 × 2048) et 21:9 ; tailles 1K, 2K, 4K. Sans réglage, la sortie reprend la taille de l'image jointe.
- Retouche : image jointe + consigne « Using the provided image of …, change only … Keep everything else exactly the same » ; **une seule modification par tour**, dans la même conversation (multi-tours recommandé). Jusqu'à 14 images de référence (10 objets, 4 personnages).
- Prompt très précis (matières, formes, couleurs, but de l'image), scène décrite en phrases ; interdits écrits **en positif** (« bare, empty shelf boards » plutôt que « no products ») ; caméra en termes de photo ; texte de l'image entre guillemets, mot pour mot. Anglais conseillé.
- La doc ne parle pas de fond transparent : demander un **fond gris uni** (#808080), retiré par `tools/build_props.mjs`. Un format de décor qui n'est pas dans la liste (rayon : 10:3) se **centre dans un cadre 4:1 à marges gris uni**, puis se recadre.

Exemple complet : `_assets_stock/rayon1-vide/prompts_nano_banana.md` (hors dépôt).

## 7. QA visuelle automatique (`tools/qa_visuelle_check.mjs` et `tools/qa_visuelle_pack.mjs`)

Contrôles objectifs et planches de vérification pour les images et décors du jeu (étape 1 du système de QA visuelle).

- **Contrôles automatiques (`qa_visuelle_check.mjs`)** :
  - Mode **CI** (`--ci`, pur JavaScript, zéro dépendance et sans `ffmpeg`) : lit les en-têtes WebP (`VP8`/`VP8L`/`VP8X` + drapeau alpha), PNG (`IHDR`/`tRNS`/`IEND`) et SVG, vérifie lisibilité, plafond `4 096 px` et non-perte de transparence par rapport à Git :
    ```powershell
    node tools/qa_visuelle_check.mjs --ci --base HEAD
    ```
  - Mode **local** (défaut, utilise `ffmpeg`) : lit les vrais pixels RGBA pour détecter aussi une transparence repeinte en opaque, tout changement hors de la zone visée (`--zone x,y,w,h`, tolère la perte WebP et ignore la couleur des pixels invisibles), et mesure la **qualité des contours** sur toute l'image (escalier `0↔255`, liserés/restes de fond, îlots et trous isolés ; seuils calibrés sur le héros, la mamie, les présentoirs et les produits validés) :
    ```powershell
    node tools/qa_visuelle_check.mjs public/art/rayon-essai/rayon-fond.webp --ref git:HEAD --zone 0,0,3600,350
    ```
- **Générateur de planches et manifeste (`qa_visuelle_pack.mjs`)** : fabrique dans `.qa-visuelle/<lot>/` (hors Git) la vue d'ensemble + carte des différences + carte des contours suspects, les zooms ×3–×4 au plus proche voisin des zones modifiées (gris ; gris + magenta si transparent), les zooms ×5 des contours suspects (gris, magenta, fond de jeu / ciel, masque), la capture Playwright si un lieu est touché, et `manifest.json` (identifiant du lot + SHA-256 des fichiers et planches) :
  ```powershell
  node tools/qa_visuelle_pack.mjs public/art/rayon-essai/rayon-fond.webp --ref git:HEAD
  ```
