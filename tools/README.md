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
