# Suivi des demandes de l'auteur

Toutes les demandes et remarques ouvertes de l'auteur, avec leur état, pour ne rien perdre. Mis à jour à chaque séance.
États : ✅ fait · 🔧 à faire · 👀 fait, à revoir · ❓ décision en attente · 🧪 à l'essai.
Archive des points soldés (`✅` / `❌`), remplacés ou couverts : `docs/SUIVI-archive.md` (rien n'est supprimé).
Réserve audio CC0 (6 fichiers hors Git) : `_assets_stock/audio_en_reserve/INDEX.md`.

## Ouvert

### 1. Feuille de route (P4)
| Étape | Séance | État | Contenu |
|---|---|---|---|
| **P4 — Travaux reportés au bon jalon** *(plus tard)* | 90 | 🔧 | Police `Segoe Print Bold` → SIL OFL (avant vente / D, `CREDITS.md`) ; `docs/IMAGES.md` (rognage au plus près + point d'appui aux pieds) + outil unique `tools/` (avant D) ; découpage `src/main.js` et `src/style.css` (entrée de B, sur accord) ; alertes Dependabot seules sur GitHub (avant C/D). |

### 2. À tester et valider par l'auteur (`👀`)
| Point à essayer | Séance | État | Notes |
|---|---|---|---|
| Rayon 2 en décor origami temporaire, « test du gris » et ouvertures A7 | 67–81 | 👀 | Décor sarcelle (`public/art/rayon-2/`), panneaux/ouvertures `↑ RAYON 8` / `↓ RAYON 1`, 6 produits + pile de cartons + PQ, captures N&B, essai complet d'A7 sur PC. Décor dédié final prévu plus tard. |
| Hall d'accueil (A6) et agent de sécurité | 50–61 | 👀 | Recul/bulle de l'agent, héros figé le temps de la bulle, « Stop ! » et demi-tour après fermeture, cycles charger/quitter un lieu et chemin au doigt (audit points 2, 4, 6). |
| Chariot poussé (A8), pile de cartons et échange hôtesse | 72–79 | 👀 | Départs `chariot`, `chariot-pile` et accueil : chariot lourd/persistant, bras tendus, roue folle, commentaires haut-parleur, lâcher près d'un produit, portée 1 rayon, logique des cartons, troc PQ → jeton → chariot chez l'hôtesse. |
| Interface : bouton « Passer », réglages dev vs Options, version et bouton Scanner | 77 | 👀 | « Passer » (Tab / Select / bouton), ⚙/DBG/F2–F4 en mode dev + aides (`src/data/aide-reglages.json`), version haut gauche, bouton Scanner plus petit bas droite. |
| Profils d'appareils (`Léger` / `Normal` / `Fin`) — étape 2 | 64–66 | 👀 | Étape 1 validée ; comparer les profils sur PC et téléphone avant de caler le choix automatique au 1ᵉʳ lancement. |
| Écoute finale du chantier son et latence de sortie téléphone (`176 ms`) | 6–66 | 👀 | Chantier technique terminé (nœuds libérés, reprise au geste, familles) ; écoute finale et ressenti latence des pas sur téléphone à confirmer. |

### 3. Jeu, histoire et direction artistique (`🔧` / `❓` / `🧪`)
| Demande ou question | Séance | État | Notes |
|---|---|---|---|
| **RAPPEL — Revoir le chariot (design, gameplay et récupération)** | 82 | 🔧 | Revoir design, gameplay, façon de le récupérer, et finitions A8 (monter sur le chariot). |
| **Agent de sécurité origami animé (accueil)** | 104–106 | ✅ | **Validé en l'état par l'auteur (`652f28e`, 03/12/2026).** Intégré séance 106 (aperçu validé) : bras croisés + clignements, lève la main à la vitesse de la vidéo quand il interpelle / « Stop ! », parole main levée pendant que sa bulle s'écrit (bras tendu), baisse le bras (levée à l'envers). Planche recadrée `13,25 Mpx` (41 images) ; hôtesse recadrée `−1,08 Mpx` ; accueil mesuré `36,78 Mpx` / `124` images (budget `40` / `160`). « Validé, intègre » de l'auteur pris comme les recommandations : 1A (filets blancs du liseré gardés), 2A (clignement tel quel), 3A (déjà à sa place) ; place déplacée `x 680 → 575` (sinon la main levée passait derrière le portique avant). Réglages ⚙ `guard.animSpeed`, `guard.blinkMin`, `guard.blinkMax`. À essayer : PC 4K et téléphone, diagnostic auto. ❓ La levée est lente (≈ 2 s jusqu'au bras tendu) : la bouche ne bouge que si la bulle s'écrit encore à ce moment. |
| **PNJ aux mêmes effets que le héros (cohérence, demande de l’auteur séance 109)** | 109 | 🔧 | Étape 1 faite : retournement de la mamie (plus lent que le héros, sur place : demande de l’auteur) ; **feuille de papier seulement, comme le héros** (décision définitive de l’auteur, séance 112 : images de rotation retirées) ; couleurs fortement renforcées (8C). Étape 2 : respiration et écrasement à l’arrêt (mamie, agent, hôtesse ; pas de rebond ajouté à la marche de la mamie, choix 7A). Étape 3 : ombre qui réagit comme celle du héros. Réglages partagés avec le héros (6A). |
| **Mamie origami qui flâne dans le rayon 1** | 107–112 | 👀 | **Séance 112 (suite 2)** : plus de zones blanches ni crème au cou (liseré fin dans les creux, contrôle obligatoire des zones pâles au cou). **Séance 112 (suite)** : cheveux qui ne clignotent plus (contour du haut stable), cheveux de dos aussi clairs que de face ; ❓ **ombre de la vidéo sous le pied levé, de dos** (non corrigée : 2 essais ratés, pistes à choisir). **Séance 112** : nouvelle vidéo de profil de l’auteur (tête et cheveux comme de face) ; retournement en feuille de papier seulement ; contrôle des vues **obligatoire et automatique** en fin de fabrication (couleurs, hauteur, semelles, tête, vêtements) ; prompts vidéo selon la documentation d’Omni 1.2. Planche 58 images, `9,84 Mpx`. **Séance 111** : couleurs de profil accordées à la face et au dos (mesuré : veste et jupe plus sombres et plus orangées **dans la vidéo de profil**, écart doublé par la retouche commune) ; pieds de profil reposés au sol (l'outil posait le bout de la canne au sol) ; ❓ tête plus petite et cheveux plus marqués de profil (**dans la vidéo**) : nouvelle vidéo de profil proposée ; nouveau contrôle `check_spritesheet --views` (même personnage d'une vue à l'autre). Intégrée séance 107 ; corrigée séance 108 (choix 1A, 2B, puis 1C, 2D, 3A) : pauses devant les produits seulement, attente calme, le héros la contourne, ombre au sol (aussi l'agent), plus de blanc sous les pieds, **plus d'effacement du col et des cheveux** (cause du clignotement), **liseré du héros** (aussi l'agent et l'hôtesse). Planche `10,44 Mpx` (63 images) ; rayon 1 `≈ 29,4 Mpx` / `≈ 129` images. **Séance 109 : pose immobile de dos pieds joints** (fin de la vidéo « marche puis arrêt » de l’auteur). **Séance 109 (choix 4A, 6A, 7A) : elle se retourne comme le héros** (feuille de papier 2.5D : torsion, reflet, chant, ombre portée ; réglages ⚙ « Personnage » partagés) ; marche gardée à 12 i/s. **Séance 109 (suite 3)** : le héros ne reste plus bloqué devant elle ; elle ne glisse plus en marchant (pas mesuré `mamie.stride`, pieds collés `mamie.footLock`) ; couleurs 8C ; rotation en vraies images 9B (canne cachée sur les images de dos). **Séance 109 (suite 4)** : au doigt, le héros ne piétine plus collé à elle (il la contourne, ou s’arrête net si l’on touche la mamie) ; plus de points noirs sur la poitrine (plancher des noirs de l’outil) ; salle de test : la mamie à la place du héros, arrêt sur image, temps jusqu’à ×0,05, fond uni. **Suite 5 (2A)** : le déplacement suit le dessin (héros 8 directions exactes, mamie trajets en L ; ⚙ `walk.followDrawing`, `mamie.followDrawing`). **Séance 110** : agent et hôtesse exemptés du contrôle des points noirs (1A) ; trajet en L qui ne s'interrompt plus à mi-chemin. ❓ Marche à 24 i/s (plus fluide, dépasse le budget de 160 images). À essayer : PC 4K et téléphone. |
| **Présentoirs Maxi-Gouffre bleus et premiers produits origami (rayon 1)** | 110 | 👀 | Dessins de l'auteur, détourés par le nouvel outil `tools/build_props.mjs` : présentoirs **de face** (x 750 et x 2800 au lieu de 2650, sinon il cachait la bière à scanner) ; petite table retirée ; **tous les produits en origami** (WebP) et le papier toilette ; pomme (1A), chocolat, pizza et fleur en pot posés dans les casiers des présentoirs ; banane verte = fraîche (1A ; jaune gardée pour le vieillissement des cartes) ; cartons origami du rayon 2 (tas et carton du haut) ; chariot origami en 8 vues reçu, **pas maintenant** (choix 2B, séance 111 : gardé dans `_assets_stock/`) ; **séance 111 (1A)** : baguette, bananes, pizza et chocolat couchés à plat, petite ombre de contact sous chaque produit posé (⚙ « Ombre sous les produits », ❓ à 0 par défaut tant que l'alarme `visibleSprites` du rayon 1 n'est pas relevée de 40 à 44), tailles harmonisées (plus grand côté ≈ 13,2 × √(taille réelle en cm), 44 px au moins) ; même loi de perspective que le héros (`perspectiveScale` 0,46, ≈ sa taille) ; zones rouges recalées sur leur base. Remplacent les cartons Crousti-Gouffre (SVG retirés). ❓ Outil de création de l'image à noter dans `CREDITS.md`. À essayer : PC et téléphone. |
| Chariot qui se remplit : 3 dessins de tas à construire | 75 | ❓ | Choix 8B (séance 76) : 3 dessins de tas (petit, moyen, gros) en silhouettes papier ; à construire. |
| Avant la vente : vérifier les conditions d'usage commercial des images générées par IA | 94 | ❓ | Écran titre (`public/art/titre/ecran-titre.webp`) et sprites du héros issus de vidéo Gemini Omni ; noter les conclusions dans `CREDITS.md`. |
| Cahier des charges images (`docs/IMAGES.md`, avant D) : rendu Fin 4K (`2844×1600`) vs décors `1080 px` | 96 | ❓ | Le profil `Fin` rend en `2844×1600` sur l'écran 4K ; les décors font `1080 px` de haut, donc un rendu 4K natif n'apporterait rien tant que les dessins ne sont pas produits plus grands. |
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
| Images > 33 ms pendant les transitions (9 sur PC, 52 sur téléphone, pire chargement 732 ms) | 96 | 🔧 | À examiner avec `.agents/skills/debogage/SKILL.md` le jour où on travaille les transitions (hors urgence). |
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
