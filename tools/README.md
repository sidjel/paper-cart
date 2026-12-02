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
- vérifie qu'aucune case ne coupe le dessin sur les bords (`clippedEdges = []`) ;
- contrôle chaque séquence (`--seq` ou `--loop` avec bouclage fin → début) contre les doublons exacts et les sauts excessifs (`ratio max/médiane`), sans jamais retirer d'images intermédiaires en mouvement.

### Exemple d'usage (à la racine du dépôt)
```powershell
node tools/check_spritesheet.mjs `
  --sheet public/art/accueil/hotesse-sheet.webp `
  --cols 9 --rows 8 --outline 5 `
  --eye-box 44,54,188,146 --no-eye-protect 2 `
  --seq droite:0,3,4,5,6,7,8,9,10,11,10,9,8,7,6,5,4,3,0 `
  --seq gauche:0,12,13,14,15,16,17,18,19,20,19,18,17,16,15,14,13,12,0 `
  --loop parole:63,64,65,66,67,68,69,70,71,70,69,68,67,66,65,64
```
