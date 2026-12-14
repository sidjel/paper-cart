# Paper Cart: The Final Checkout — règles de travail

## Dépôt et publication
- Travailler uniquement dans `C:\Paper Cart - krita-codex-mcp` (ne jamais toucher à `c:\Paper Cart`).
- Toujours terminer une publication (et chaque fin de conversation avec livraison) par le lien exact du commit poussé : `https://sidjel.github.io/paper-cart/?v=<commit>`, en rappelant que GitHub Pages met 2 à 3 minutes à déployer après un push.
- Vérifier que la version affichée en haut à gauche du jeu correspond bien au dernier commit poussé (en local via `vite.config.js` live au rechargement, en ligne via la synchro automatique du paramètre `?v=`).

## Qui fait quoi
- L'auteur décide du jeu, teste sur PC et téléphone, valide. Amateur : expliquer simplement.
- L'agent code, teste, propose. Il ne décide jamais seul d'une règle qui change l'expérience de jeu. L'auteur peut demander un audit externe en lecture seule.

## Une séance
1. Relire ce fichier, `docs/VISION.md`, **seulement le dernier rapport** en tête de `docs/JOURNAL.md` et la section « Ouvert » de `docs/SUIVI.md`. Selon la tâche, et seulement la partie utile : `docs/PROTOTYPES.md` (l'étape en cours), `docs/ARCHITECTURE.md` (avant de toucher au code : le résumé §1, puis la section concernée). Ne pas relire les gros documents en entier sans raison. Vérifier aussi que le dernier rapport de docs/JOURNAL.md couvre les derniers commits (`git log`) ; sinon, le signaler à l'auteur avant de commencer (un relais a pu être oublié, par cet outil ou par l'autre).
   - **Documents de conception : JAMAIS en début de séance, seulement celui du sujet traité** : histoire et dialogues → `docs/HISTOIRE.md` et `docs/PERSONNAGES.md` ; panier, chariot, lieux et systèmes hors combat → `docs/GAME_DESIGN.md` ; combat, vieillissement, combos → `docs/REGLES_CARTES_COMBAT.md` ; dessins et style → `docs/DIRECTION_ARTISTIQUE.md`. Règles techniques des lieux : `docs/ARCHITECTURE.md` §11.
   - Ces fichiers restent **courts** (50 à 80 lignes au plus, listes à puces) et marquent chaque point : `✅ VALIDÉ` (décision de l'auteur), `🧪 À TESTER` (piste à essayer en prototype), `❓ À DÉFINIR` (question ouverte : ne jamais trancher à la place de l'auteur), `[TEMP]` (provisoire). `docs/archive/` : réserve d'idées, jamais appliquée d'office.
2. Annoncer en 3 à 5 lignes : **ce que le joueur va pouvoir ressentir de nouveau** (pas seulement ce qui sera codé), et ce qui va être construit. Puis enchaîner sans attendre, sauf question bloquante ou chantier nécessitant un plan validé (`/plan`).
3. Chaque séance sur le jeu produit une **amélioration perceptible par le joueur**, pas seulement une amélioration du code. Le travail technique sert une expérience que l'auteur peut observer. *(Exception : les séances d'organisation, de règles, de procédures ou de tests décidées par l'auteur.)*
4. Finir la séance avec la procédure **`fin-seance`** (vérifications, rapport en tête de `docs/JOURNAL.md`, mise à jour de `docs/SUIVI.md`, lien pour jouer avec la version). Cela vaut aussi avant tout changement de session ou d'agent (nouvelle conversation, Claude ↔ Neon) : l'agent le propose lui-même, avec un message de relais à coller (ce qui n'est écrit nulle part, commits concernés, fichiers non commités et leur sort).

## Git
- On travaille directement sur `main` : chaque push publie le jeu, que l'auteur teste aussitôt sur PC et téléphone.
- **Avant de pousser** : tests de la logique (`npm test`), construction, tests E2E de la partie modifiée et test de fumée (`titre.spec.js` et `autodiag.spec.js`) ; série E2E complète en local si le changement touche la boucle du jeu, le moteur d'affichage, les entrées ou le chargement des lieux. Jamais d'erreur console. La CI lance la série complète et bloque la publication si un test échoue ; un échec CI se corrige aussitôt par un nouveau commit. Le rapport cite les tests lancés.
- Un commit par changement cohérent, avec un message clair en français.
- Quand l'auteur valide une étape : procédure **`valider`**.
- Relecture à froid à la fin d'une étape importante : l'auteur peut demander un audit externe en lecture seule.
- Une version publiée cassée se corrige par un nouveau commit ou un `git revert`. Jamais de force-push, de `reset --hard`, de `rebase`, de `commit --amend` ni de réécriture de l'historique.
- Pour un chantier risqué (gros remaniement, changement de technique d'affichage), proposer une branche à part et attendre l'accord de l'auteur.

## Communication
- **Toujours répondre en français** (demande de l'auteur, séance 114) : chaque message, rapport et question, même quand la consigne de l'outil ou le contexte technique est en anglais.
- **Début de séance** : l'auteur écrit librement (par exemple « Séance suivante : … », ses impressions en vrac, un rapport du diagnostic collé). L'agent reformule en 2 ou 3 lignes ce qu'il a compris et ce qu'il va faire, puis enchaîne (ou soumet un plan en mode `/plan` pour les chantiers importants).
- **Retours de l'auteur** : les classer en « ce qui plaît / ce qui gêne / ce qui manque ». Pour un ressenti vague (« la marche est molle »), proposer 2 ou 3 réglages ou pistes concrètes à essayer plutôt qu'une longue analyse.
- **Questions** (règle de l'auteur, séance 74) : **aucune limite de nombre**, mais chaque question doit être **utile et efficace** : elle complète le jeu (art, game design, histoire, ou tout autre élément qui le fait évoluer). Regroupées en fin de message, numérotées, avec des choix en lettres et une recommandation : l'auteur répond avec **une ou deux lettres** (« 1A », « 2AB »).
  - Si une partie du jeu (faite ou à faire) semble **trop limitée, pas assez développée, pas assez fun ou pas assez détaillée**, poser des questions pour **enrichir l'univers**, sans attendre qu'on le demande.
  - Toujours **cohérent** avec le jeu, **dans le scope**, logique, et **réalisable ensemble** sans difficulté extrême.
- **Pendant le travail** : pas de commentaire pas à pas. Prévenir seulement en cas de blocage, de changement de plan ou de décision à prendre.
- **Vocabulaire simple**, sans jargon non expliqué : l'auteur est amateur.
- **Toujours finir** une réponse de fin de séance (et chaque fin de conversation avec livraison) par le lien pour jouer avec la version : `https://sidjel.github.io/paper-cart/?v=<commit>` (détail : procédure `fin-seance`).

## Progression par étapes
- Chaque prototype se construit en petites étapes, chacune jouable et commitée avant la suivante.
- Ne jamais construire toutes les fonctionnalités d'un prototype d'un coup. Une mécanique simple et agréable vaut mieux que plusieurs fonctionnalités inachevées.
- Ne pas anticiper les prototypes suivants : pas de système dont l'étape en cours n'a pas besoin.
- S'arrêter aux points de validation prévus pour que l'auteur teste le ressenti.

## Vérification honnête
- Ne jamais déclarer testé ce qui ne l'a pas été.
- Distinguer : tests automatiques, émulation téléphone dans le navigateur, test réel sur appareil (fait par l'auteur).
- Si une vérification est impossible ici, le dire clairement dans le rapport.

## Fluidité
- Le jeu se joue **sur PC et smartphone** (navigateur). Les objectifs (60 images/s, aucune image > 33 ms, 8 ms de calcul) sont vérifiés à chaque étape, pas en fin de projet, sur les **appareils de référence** et dans leurs **profils de qualité** définis dans **`docs/ARCHITECTURE.md` §14** (source unique).
- **Priorité « PC d'abord »** (décision de l'auteur du 26/11/2026, qui remplace la décision de la séance 24 où les objectifs se jugeaient sur le téléphone) : on privilégie la qualité visuelle et la fluidité sur le PC de référence ; le téléphone tourne en bonus sur son profil `Léger`. **Jamais de limite posée sur PC à cause du téléphone** (nombre d'images d'une animation, taille des images, effets…) : on fait d'abord la version PC complète, puis on adapte le téléphone après coup dans son profil (moins d'images d'animation, images réduites…), sans toucher à la version PC (demande de l'auteur, séance 118). Les **conditions « téléphone en bon état »** (batterie > 50 %, débranché, refroidi, mode normal, plein écran, indice de vitesse comparable) restent valables pour toute mesure faite sur le téléphone (`docs/ARCHITECTURE.md` §14).
- Détail du diagnostic, du banc d'essai, des comptages et du traçage Android : procédure **`mesures`**.
- Le navigateur de test sans écran (headless) tourne sans carte graphique : ses **temps sont faux** et ne servent **jamais** à décider d'un correctif. Il sert à vérifier que le jeu marche et à compter. Seuls les chiffres des vrais appareils comptent.
- **Mesurer avant de supposer** : pour un problème de fluidité, d'abord une mesure qui prouve la cause, ensuite la correction, après accord, une chose à la fois. Comparer avant/après sur l'appareil réel.
- Préférer des règles posées une fois (« pas de canevas créé en jeu », « travail lourd découpé ») aux correctifs au cas par cas.

## Images
- Les images de l'auteur suivent le **cahier des charges des images** (`docs/IMAGES.md`, **à rédiger et faire valider avant le prototype D** ; méthode de l'auteur dans `docs/PROTOTYPES.md`). On adapte les images au jeu, pas le jeu à chaque image.
- Toute police, image ou son intégré au jeu est inscrit dans `CREDITS.md` (auteur, source, licence), car le jeu est destiné à la vente. (Les ressources en réserve non intégrées restent hors `CREDITS.md`, dans `_assets_stock/`.)
- Un **seul outil de conversion** (`tools/`, déjà amorcé et **à compléter avant le prototype D**) transforme les dessins fournis au format du jeu (détourage, rognage, taille, WebP). Pas un script par image.
- Pas de production de contenu (plusieurs lieux, beaucoup de cartes) avant que le style soit validé sur un lieu d'essai.
- **Personnage tiré de plusieurs vidéos** (profil, face, dos, arrêt…) : **obligatoire** avant toute livraison, vérifier que c'est **le même personnage d'une vidéo à l'autre et d'une position à l'autre** : couleurs, hauteur, niveau des semelles (pas le bout de la canne), taille de la tête, proportions des vêtements. Le contrôle est automatique en fin de `build_npc_spritesheet` (une planche refusée ne s'intègre pas) ; s'y ajoute un coup d'œil côte à côte de chaque vue. Si l'écart vient de la vidéo, on refait la vidéo plutôt que de maquiller l'image (demande de l'auteur, séance 112 ; détail : `tools/README.md` §4 et §5).
- **Même marche dans toutes les directions** (demande de l'auteur, séance 118) : en jeu, un personnage avance à la **même vitesse** et fait le **même nombre de pas par seconde**, avec la même cadence et la même posture, qu'il aille sur le côté, vers le fond, vers l'avant ou en diagonale. Contrôles automatiques : test de logique dans `tests/unit/data.test.js` (même vitesse vers le fond, même distance pour un cycle de marche dans chaque vue) et `tests/e2e/cadence.spec.js` (marche réelle dans les 8 directions). Les vidéos de marche d'un même personnage se mesurent **avant** la planche avec `tools/measure_gait.mjs` : même cadence à 8 % près, sinon on refait la vidéo (`tools/README.md` §5).
- **Un correctif d'image se vérifie aussi hors de sa zone visée** : avant livraison, regarder au zoom, sur fond gris, toute l'image retouchée (pas seulement l'endroit corrigé), dans chaque vue (choix 1A de l'auteur, séance 112 : un correctif des cheveux avait rempli le cou de crème).
- **QA visuelle avant livraison** : suivre `.agents/skills/qa-visuelle/SKILL.md`.
- **Prompts des vidéos et des images** (Gemini Omni, Nano Banana, ChatGPT Images…) : toujours rédigés en respectant **obligatoirement la documentation officielle de l'outil visé** (relue avant d'écrire un prompt ; liens officiels, version du modèle et résumé daté de chaque outil : `tools/docs-ia/` ; garde-fou automatique `tools/prompt_docs_gate.mjs`, branché pour Claude Code et Antigravity : un fichier de prompt d'`_assets_stock/` est refusé si la doc de l'outil visé a plus de 7 jours, séance 118), et **parfaitement adaptés à la demande et au jeu** : teintes et couleurs du décor, style papier, proportions, perspective de la caméra du jeu (demande de l'auteur, séance 112). Chaque prompt vit dans un fichier `.md` d'`_assets_stock/` ; à chaque prompt créé ou mis à jour (ou demandé), donner dans la réponse le **lien cliquable vers ce fichier**, toujours à jour, plutôt que de recopier le texte (choix 1A de l'auteur, séance 114 : sinon il doit remonter toute la conversation).

## Règles
- Code mort retiré dès qu'une idée est abandonnée (pour les outils de mesure : avec l'accord de l'auteur, voir `docs/ARCHITECTURE.md` §7).
- Organisation technique et règles de code : `docs/ARCHITECTURE.md`. Une logique de jeu, même petite, va dans `src/core/` avec ses tests.
- Décisions de jeu (nouvelle règle, effet, équilibrage, contenu narratif) : proposer 2 ou 3 options courtes, l'auteur choisit.
- Détails mineurs (interface, technique) : choisir l'option la plus simple et le noter dans le rapport.
- Toutes les valeurs réglables dans `src/config.js` et exposées dans le panneau de réglages en jeu (garder toutes les options dans le menu, même validées).
- Contenu (cartes, combos, répliques, lieux) en JSON. Textes provisoires préfixés `[TEMP]`.
- Visuels provisoires : formes simples et sobres en papier découpé, couleurs ternes de magasin, étiquettes lisibles. Ils seront remplacés par les dessins de l'auteur sans changer le code (chaque image référencée dans les données).
- Bug qui résiste à 2 tentatives : s'arrêter, expliquer, proposer des pistes.
- **Bug non évident** (cause incertaine, appareil réel, intermittent ou après 1 tentative ratée) : lire et suivre `.agents/skills/debogage/SKILL.md` avant de coder un correctif.
- **En cas de conflit** entre deux règles, ou entre une règle et une demande : ne pas choisir en silence. Citer les deux formulations et leur emplacement, expliquer l'effet concret, proposer une résolution minimale, et demander à l'auteur. Une décision récente de l'auteur passe avant une ancienne. Une mesure ou un test ne suffit pas à changer une règle validée : il permet de proposer de la changer. (On garde les balises `✅` `🧪` `❓` `[TEMP]` et les Leçons : pas d'autre système de statuts.) **Regard critique** (seulement quand c'est utile) : avant d'appliquer une demande (jeu, histoire, règles, code), si elle semble contredire une décision validée (`✅`), `docs/VISION.md`, l'histoire, une règle ou le code existant, ou si un bug signalé peut venir d'une cause extérieure (ancienne version, cache, `?v=`, réglage, état de l'appareil), le dire en 2 ou 3 lignes avec le fait qui l'appuie et une alternative, puis demander. Jamais pour une demande claire et sans risque. L'auteur décide ; s'il confirme, appliquer sans insister.
- **`/learn` et règles validées** : `/learn` ne doit **jamais** créer, modifier ni supprimer une règle validée (`✅`) sans l'accord explicite de l'auteur. `/learn` écrit uniquement dans la source unique (`GEMINI.md`, `.agents/rules/`, `.agents/skills/`), jamais dans `.antigravity/rules.md` ni dans les préférences globales pour ce qui concerne Paper Cart. Quand l'auteur corrige deux fois la même chose, proposer de l'inscrire (avec `/learn` ou directement), avec son accord.
- **Chaque bug corrigé laisse une preuve avant/après et une Leçon** : reproduire d'abord par un test qui échoue à cause du bug, puis corriger et le voir passer (et le garder pour qu'il échoue si le bug revient) ; si un test automatique ne convient pas (ex. clignotement sur appareil réel, ressenti manette), dire pourquoi et citer une autre preuve adaptée (mesure avant/après, relances répétées, capture, essai de l'auteur sur l'appareil). Ajouter une ligne dans les « Leçons » (`docs/ARCHITECTURE.md` §15 : symptôme, cause, règle, **hypothèses écartées et essais différentiels**). **Un test automatique ou un compteur ne prouve pas l'absence de clignotement** : seul l'essai sur l'appareil le prouve. Un incident sur un élément ne devient une règle générale qu'avec l'accord de l'auteur.
- Les outils de diagnostic ne deviennent jamais des commandes de jeu. On ne réécrit pas un système qui marche juste pour uniformiser. Un bug visuel ou sonore qui n'apparaît que sur l'appareil : **interrupteurs d'essai enchaînés** depuis le diagnostic (nom de la variante affiché), puis débogage Chrome par USB si besoin (procédure `mesures`).
- Ne jamais modifier du code qui fonctionne hors du périmètre de la séance sans le dire.
- Aucune dépendance nouvelle ni ressource externe sans accord.
- **Les réglages du système n'influencent jamais le jeu** (décision de l'auteur, séance 122) : ni Windows, ni Android, ni le navigateur (« réduire les animations », thème sombre…) ne changent le gameplay, l'histoire, l'affichage ou les animations ; seuls les réglages ⚙ du jeu comptent. Garde-fou : `tests/unit/regles.test.js` (aucun `prefers-` dans `src/`).
- Accessibilité : contrôles complets au clavier/souris, à la manette et au doigt ; option « réduire les animations » ; textes lisibles sur téléphone.
- `docs/VISION.md` ne change qu'à la demande de l'auteur.

## Où sont les règles (index)
Chaque règle n'est écrite **qu'à un seul endroit**, près de ce qu'elle concerne (deux copies finissent toujours par se contredire).
- Code d'un dossier (règles `always_on` chargées automatiquement dès le démarrage par Antigravity) : `.agents/rules/core.md` (`src/core/`), `.agents/rules/scene.md` (`src/scene/` : affichage PixiJS v8, profondeur, parallaxe, lumière, ombres), `.agents/rules/input.md` (`src/input/` : entrées), `.agents/rules/audio.md` (`src/audio/` : son), `.agents/rules/ui.md` (`src/ui/` : menus, bulles).
- Procédures (skills chargées à la demande, renvoyées depuis `.claude/skills/`) : `.agents/skills/debogage/SKILL.md`, `.agents/skills/fin-seance/SKILL.md`, `.agents/skills/mesures/SKILL.md`, `.agents/skills/valider/SKILL.md`, `.agents/skills/audit/SKILL.md`, `.agents/skills/qa-visuelle/SKILL.md`.
- Vue d'ensemble technique : `docs/ARCHITECTURE.md` (boucle §3, rendu §4, lieux et chargements §11, son §12, sauvegarde §13, appareils §14, leçons §15).
- Expérience de jeu (menus, dialogues, chargements, test du gris) : `docs/GAME_DESIGN.md`.
- `CLAUDE.md` : simple renvoi vers `GEMINI.md` et `.agents/rules/*.md`, aucune règle.
