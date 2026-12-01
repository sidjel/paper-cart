# Suivi des demandes de l'auteur

Toutes les demandes et remarques ouvertes de l'auteur, avec leur état, pour ne rien perdre. Mis à jour à chaque séance.
États : ✅ fait · 🔧 à faire · 👀 fait, à revoir · ❓ décision en attente · 🧪 à l'essai.
Archive des points soldés (`✅` / `❌`), remplacés ou couverts : `docs/SUIVI-archive.md` (rien n'est supprimé).
Réserve audio CC0 (6 fichiers hors Git) : `_assets_stock/audio_en_reserve/INDEX.md`.

## Ouvert

### 1. Feuille de route (P2.3 à P4)
| Étape | Séance | État | Contenu |
|---|---|---|---|
| **P2.3 — Diagnostic automatique + ménage dev + plafonds comptages** | 96 | 🔧 | Diagnostic auto 1 clic (1 profil par lancement : PC `Fin`, téléphone `Léger` par défaut, `Normal` au choix ; 3 lieux, transitions mesurées à part, 8 directions, scan, Panier, chariot, hôtesse, boucle mémoire, rapport court copiable, plein écran exigé PC+téléphone, calcul JS jugé sur p95, seuils dans `src/config.js`, sans écriture durable ; E2E en mode court). 4 étapes : 1 cœur (`src/core/autodiag.js`, fait) · 2 pilote + interface (`src/debug/autodiag.js`, `src/ui/autodiag.js`, fait) · 3 E2E + plafonds `accueil`/`rayon-2` · 4 ménage dev (garder DBG, Départ, interrupteur ponctuel ; déplacer les positions du parcours dans les JSON des lieux). |
| **P2.4 — Validation officielle de PixiJS par l'auteur sur appareil** | 90 | 🔧 | Validation par l'auteur (banc Oppo Reno 2, vraie manette, absence de clignotement à froid, retour propre après mise en veille) puis procédure `valider`. |
| **P3.1 — Contrôle automatique de `CREDITS.md` dans `tests/unit/regles.test.js`** *(optionnel)* | 90 | 🔧 | Vérifier que tout média non-placeholder de `public/art/` et `public/audio/` est cité dans `CREDITS.md`. *(Le contrôle « zéro Filter » initial est remplacé par la décision `2A`.)* |
| **P3.2 — Hook Git local `pre-push`** *(optionnel)* | 90 | ❓ | Lancer automatiquement `npm test` + `npm run build` avant un push ; à décider avec l'auteur. |
| **P3.3 — Documenter le MCP Krita dans `tools/README.md`** *(optionnel)* | 90 | 🔧 | Documenter l'installation locale hors dépôt du MCP Krita (`0.2.2`), plugin Krita, FFmpeg et usage de `tools/video_to_sprites.ps1`. |
| **P4 — Travaux reportés au bon jalon** *(plus tard)* | 90 | 🔧 | Police `Segoe Print Bold` → SIL OFL (avant vente / D, `CREDITS.md`) ; `docs/IMAGES.md` (rognage au plus près + point d'appui aux pieds) + outil unique `tools/` (avant D) ; découpage `src/main.js` et `src/style.css` (entrée de B, sur accord) ; alertes Dependabot seules sur GitHub (avant C/D). |

### 2. À tester et valider par l'auteur (`👀`)
| Point à essayer | Séance | État | Notes |
|---|---|---|---|
| Clignotement à froid du héros au 1ᵉʳ lancement | 80 | 👀 | À re-vérifier à froid sur PC et Oppo Reno 2 sous PixiJS v8 (lié à P2.4). |
| Rayon 2 en décor origami temporaire, « test du gris » et ouvertures A7 | 67–81 | 👀 | Décor sarcelle (`public/art/rayon-2/`), panneaux/ouvertures `↑ RAYON 8` / `↓ RAYON 1`, 6 produits + pile de cartons + PQ, captures N&B. Décor dédié final prévu plus tard. |
| Vraie manette, entrées et test d'A7 sur PC | 64–70 | 👀 | Essai obligatoire sur vraie manette (pause au débranchement, aides selon dernier appareil, relâchement au focus/branchement) + essai d'A7 sur PC. |
| Hall d'accueil (A6) et agent de sécurité | 50–61 | 👀 | Recul/bulle de l'agent, héros figé le temps de la bulle, « Stop ! » et demi-tour après fermeture, cycles charger/quitter un lieu et chemin au doigt (audit points 2, 4, 6). |
| Chariot poussé (A8), pile de cartons et échange hôtesse | 72–79 | 👀 | Départs `chariot`, `chariot-pile` et accueil : chariot lourd/persistant, bras tendus, roue folle, commentaires haut-parleur, lâcher près d'un produit, portée 1 rayon, logique des cartons, troc PQ → jeton → chariot chez l'hôtesse. |
| Interface : bouton « Passer », réglages dev vs Options, version et bouton Scanner | 77 | 👀 | « Passer » (Tab / Select / bouton), ⚙/DBG/F2–F4 en mode dev + aides (`src/data/aide-reglages.json`), version haut gauche, bouton Scanner plus petit bas droite. |
| Profils d'appareils (`Léger` / `Normal` / `Fin`) — étape 2 | 64–66 | 👀 | Étape 1 validée ; comparer les profils sur PC et téléphone avant de caler le choix automatique au 1ᵉʳ lancement. |
| Écoute finale du chantier son et latence de sortie téléphone (`176 ms`) | 6–66 | 👀 | Chantier technique terminé (nœuds libérés, reprise au geste, familles) ; écoute finale et ressenti latence des pas sur téléphone à confirmer. |

### 3. Jeu, histoire et direction artistique (`🔧` / `❓` / `🧪`)
| Demande ou question | Séance | État | Notes |
|---|---|---|---|
| **RAPPEL — Revoir le chariot (design, gameplay et récupération)** | 82 | 🔧 | Revoir design, gameplay, façon de le récupérer, et finitions A8 (monter sur le chariot). |
| Chariot qui se remplit : 3 dessins de tas à construire | 75 | ❓ | Choix 8B (séance 76) : 3 dessins de tas (petit, moyen, gros) en silhouettes papier ; à construire. |
| Avant la vente : vérifier les conditions d'usage commercial des images générées par IA | 94 | ❓ | Écran titre (`public/art/titre/ecran-titre.webp`) et sprites du héros issus de vidéo Gemini Omni ; noter les conclusions dans `CREDITS.md`. |
| Personnalité et design définitifs du héros (+ 16 images uniques sur les 5 vues) | 79 | 🔧 | En attente du choix de l'auteur avant de lancer la génération des 5 vues définitives. |
| Saut libre avec un bouton, partout (choix B, séance 6) | 5 | 🔧 | Secrets, monter sur des tabourets… À construire après le prototype A (`docs/VISION.md` inchangé). |
| Indices énigmatiques des fiches d'objets (`src/data/objects.json`) | 80 | ❓ | Promesses `[TEMP]` non tranchées : « second cran » Scanette, « machines oubliées » à jetons, chariot qui « encaisse ». |
| Dos de la carte qui se retourne « pas super » | 49 | 🔧 | À revoir plus tard (demande de l'auteur). |
| Confiance héros–Épaisseur | 39 | 🧪 | Répliques selon la confiance (haute ≥ 1, basse ≤ −1) à l'essai ; détails `❓` dans `docs/GAME_DESIGN.md`. |
| Nom définitif du deck (« courses » provisoire) | 36 | ❓ | Renommer « Panier » dans le jeu une fois le nom choisi. |
| Capacités définitives du panier et du chariot | 36 | ❓ | `[TEMP]` panier = 6, chariot = 12 (`src/config.js` / ⚙). |
| Pourquoi mettre des cartes dans un Panier ? | 28 | ❓ | Toujours ouvert (`docs/HISTOIRE.md`). |
| Adapter l'effet de transformation et les bruitages à l'histoire | 28 | 🔧 | Après choix de la piste narrative. |
| Style des décors : essai crayon de couleur (prototype D) | 29 | 🧪 | Crayon de couleur vs origami : à tester sur le lieu d'essai du prototype D (`docs/DIRECTION_ARTISTIQUE.md`). |
| Plan du magasin (affiche ou dépliant, dans Objets) pour retrouver son chariot | 50 | ❓ | « Plan », pas « carte » (`docs/GAME_DESIGN.md`). Plus tard. |
| Direction de la lumière du hall et du rayon | 64 | ❓ | À définir par l'auteur (`docs/DIRECTION_ARTISTIQUE.md`). |
| Prototype B — filtres de cartes futurs (vieillissement, fusions, stade) | 44 | ❓ | Sur deux rangées (type, état) quand ces familles existeront. |
| Prototype B — règles Mixeur/Scotch (« Stables ») et étiquette « malus » | 33 | ❓ | À revoir dans la page de règles du prototype B (`docs/REGLES_CARTES_COMBAT.md`). |

### 4. Technique, fluidité et garde-fous (`🔧` / `❓`)
| Point technique | Séance | État | Notes |
|---|---|---|---|
| Cohérence des deux plafonds de pas de temps (`0,083 s` vs `0,1 s`) | 82 | 🔧 | `src/core/stepper.js` (5 × 1/60) vs `src/main.js` (`voices` et `places.revealStep`), hors urgence. |
| Petite carte du Panier créée à chaque scan (audit #8) | 50–63 | ❓ | Écart restant de faible coût (panneau caché) ; préparer les cases d'avance plus tard si souhaité. |
| Audit #9 : animations CSS qui continuent en pause et sous les menus | 50 | 🔧 | Les figer hors du jeu. Petit. |
| Audit #10 : effets de la première rencontre (calque par mot, 4 bandes, lueur) | 50 | 🔧 | Mesurer d'abord (DBG pendant la rencontre). |
| Audit #12 : logique de jeu hors de `src/core/` | 50 | 🔧 | Marche de la rencontre, règles de la grande carte (l'échange du panier plein est déjà dans `src/core/world.js`). |
| Audit #13 : restes de code mort non vus par Knip | 50 | 🔧 | Vérifier `setTarget`, `open_`, `sprite.stats`, `dust.counter`. Petit. |
| Audit #15 : images > `4 096 px` réduites sans prévenir | 50 | ❓ | Règle à décider avant de dessiner le vrai hall. |
| Entrées : zones à toucher < 44 px dans les menus dev/réglages/diagnostic | 64 | ❓ | Boutons jeu/HUD à 44 px ; 9 endroits à 36–40 px dans les menus de réglages/onglets/diagnostic. |
| Cartes (volante, Panier) : changement de `src` en jeu | 64 | ❓ | Image déjà décodée ; à mesurer avant de décider. |
| Compteur du Panier : force une mise en page (`offsetWidth`) au scan | 64 | ❓ | Petit écart connu à chaque scan. |
| Parallaxe : amplitude réduite + interrupteur d'arrondi (`🧪`) | 64 | ❓ | Brancher « réduire les animations » sur l'amplitude ; ajouter interrupteur d'arrondi au pixel physique. |
| Téléphone : boutons du HUD en haut à droite, pas à portée de pouce | 64 | ❓ | Écart connu par rapport à la règle des menus (`docs/GAME_DESIGN.md`). |
| Sauvegarde (`docs/ARCHITECTURE.md` §13) : version récente + essai « mémoire pleine » | 69 | ❓ | Règles prêtes à appliquer dès que la sauvegarde sera construite. |
| Deux bulles de dialogue qui se chevauchent | 77 | ❓ | Règle validée : une seule voix à la fois ; moment exact à préciser par l'auteur. |
| Réflexion pour plus tard : rendu « intelligent » de la profondeur | — | 🔧 | Demande de l'auteur conservée intégralement dans `docs/ARCHITECTURE.md` §9 (à confirmer par mesures avant toute construction). |
