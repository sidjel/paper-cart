# Journal des séances

Le rapport le plus récent est en haut. Les étapes validées par l'auteur y sont inscrites avec leur commit (points de retour sûrs).

## Étapes validées

| Étape | Commit | Date |
|---|---|---|
| A1 — le personnage est agréable à déplacer | `1445d25` (« A1 validée : 1445d25 ») | 12/11/2026 |
| A2 — le personnage semble évoluer dans un décor profond | `6be7130` (« A2 validée : 6be7130 ») — rayon de devant gardé entier, fluidité acceptée en l'état (choix C de l'auteur) | 13/11/2026 |
| A3 — scanner un produit est satisfaisant | `630fec0` (« A3 validée : 630fec0 ») — avec le double toucher et la fin du clignotement ; l'histoire du scanner, des cartes et du Panier reste à écrire | 13/11/2026 |
| A4 — le narrateur, les apartés et la première rencontre | `c32eedd` (« A4 validée : c32eedd ») — dernière version avant le début d'A6 | 15/11/2026 |
| A5 — Scanette et panier à main | `c32eedd` (« A5 validée : c32eedd ») — dernière version avant le début d'A6 | 15/11/2026 |
| A6 — l'accueil (hall, agent de sécurité, portiques, pluie) | `379f554` (« A6 validée : 379f554 ») — **validation temporaire, sur le principe** : l'auteur y reviendra | 17/11/2026 |
| A7 — le deuxième rayon (deux passages, arrivée du bon côté, échange d'une carte venue de l'autre rayon) | `215dd8f` (« A7 validée : 215dd8f ») — **validation provisoire** (l'auteur la testera plus tard) ; dernière version avant la séance des entrées | 18/11/2026 |
| PixiJS v8 (P2.4) — moteur de rendu validé sur appareil (PC 4K et Oppo Reno 2) | `d83771a` (« PixiJS v8 validé : d83771a ») — diagnostic auto PC OK, téléphone déduit OK, essais à l'œil (transitions, absence de clignotement à froid, vraie manette, retour mise en veille) OK | 02/12/2026 |

---

> Rapports plus anciens : `docs/journal/anciens-rapports.md` (déplacés tels quels à la séance 51).

## Séance 122 (Claude, session à distance) — 14/12/2026 — Refonte graphique du combat, étape 2 : le kit des cartes

**Ce que le joueur voit de nouveau** : les cartes du combat sont en « dorure sur papier » (choix 1A) : cadre de carton doré à plusieurs couches avec filet clair et bord bronze, petits losanges bleus en haut et en bas, coins ornés, un fond par sorte (5A : Arme bleu nuit, Lancer rouge, Soin vert, Armure crème ; Inutile gris ; cartes de la Cliente prune), bande de lumière en diagonale et grain du papier. La force est dans un médaillon doré, l'âge de la carte est une petite pierre sertie sur le médaillon, le chiffre de 1 à 9 dans un losange bleu nuit en haut à droite. La carte choisie a un halo doré fixe.

- Version **provisoire en CSS** (2B, `[TEMP]`), en attendant les images de l'auteur : bloc « Séance 122 » à la fin de `src/style.css`. Ni filtre, ni ombre animée. Rien d'autre n'est touché.
- **Prompts Nano Banana 3** pour les vraies images (cadre, losange, médaillon, 4 fonds) : `_assets_stock/ui-combat/prompts-kit-cartes.md` (copie livrée dans les fichiers du projet, à poser dans `_assets_stock/ui-combat/` sur le PC ; doc de l'outil relue le 09/12).
- **QA visuelle** : lot `kit-cartes-1` KO (losange du chiffre coupé à droite, chiffres minuscules et « Pare 8 » sur deux lignes sur téléphone) ; corrigé (losange entier dans le cadre, tailles minimales, étiquettes sur une ligne, pierre d'âge déplacée sur le médaillon) ; lot `kit-cartes-2` **OK**. Défauts déjà connus et gardés pour la suite (1A) : Balai et Coup de cabas sans dessin, pieds du héros cachés par le plateau sur téléphone.
- **Tests** : `npm test` 433 réussis ; E2E `combat.spec.js`, `titre.spec.js`, `autodiag.spec.js` : 34 réussis, 10 sautés (projets non concernés), aucune erreur console. Pas de série complète : seul le style des cartes change (ni boucle, ni moteur, ni entrées). Téléphone : émulation dans le navigateur seulement ; essai réel à faire par l'auteur.
- **Suite** : étape 3 (barres de vie, boutons, pile du panier).
- **Retours de l'auteur sur l'étape 2** (aspect graphique validé) : 1) une carte restait soulevée pendant le choix « Attaquer / Se soigner / Passe » au doigt : corrigé (test qui échouait avant, Leçon §15) ; 2) chiffres qui se chevauchaient et étiquettes coupées sur les petits écrans (« Mal au ven… ») : le losange du chiffre est reposé sur le coin du cadre (comme la maquette ; la marge de découpe était ignorée), tailles minimales réduites, étiquettes entières sur une ou deux lignes. QA `kit-cartes-3` : les deux « défauts » restants sont le clignotement voulu de la valeur utilisable (suite 10) pris en plein fondu. Tests : `npm test` 433 ; `combat.spec.js`, `titre.spec.js`, `autodiag.spec.js` 35 réussis, 11 sautés. Questions posées : contenu des cartes (garder les deux nombres, écrire ATK / DEF / Soin, style Pokémon, dos de carte) et ordre des étapes 3 / 4.
- **2e retour de l'auteur (test sur PC, 3 captures)** : 1) et 4) la carte qui pare tombait sous la carte à parer et agrandissait le cadre du haut à gauche : régression du kit (son `position: relative` écrasait le `absolute` de la parade), corrigé, parade posée en partie sur le coup ; le cadre garde aussi la même hauteur à ton tour et au sien (place du ruban gardée). 2) la carte déjà jouée glisse d'une encoche vers la droite (0,5 s, l'animation existait sans son style), la carte jouée y vole en 0,5 s et reste devant, la carte piochée sort de la pile « Panier » (0,5 s). 5) deux cartes soulevées à la souris : la marque de la carte choisie ne suivait la souris qu'au prochain affichage ; corrigé. Preuves : 2 nouveaux tests qui échouaient avant (« souris : une seule carte soulevée », « parade : la carte qui pare recouvre en partie le coup ») ; `npm test` 433, `combat.spec.js` + `titre` + `autodiag` réussis. QA `kit-cartes-4` puis `kit-cartes-5` : restent (gardés pour l'étape 4) les légendes « Coup 1 / Coup 2 » qui changent de place avant que les cartes aient fini de glisser, l'état « Empoisonnée » peu lisible sur le décor, la pizza grisée (carte de Soin en mode attaque) qu'on voit par transparence quand elle traverse la main.
- **3e retour de l'auteur (PC et téléphone)** : 1) le cadre du haut à gauche était bien plus grand chez lui : la taille des cartes suit la largeur de l'écran, pas sa hauteur, et ses écrans sont moins hauts que ceux de mes captures (téléphone 800 × 360 : le cadre prenait 54 % de la hauteur) ; les cartes jouées en haut à gauche sont maintenant plus petites que la main, comme sur sa maquette (× 0,75 sur PC, taille d'avant sur téléphone) : 316 → 271 px sur PC, 194 → 174 px sur téléphone ; 3) il ne passe plus sur le nom ni la barre de la Cliente. 2) toucher ou cliquer une carte grisée soulevait la jouable d'à côté (le jeu y remettait la sélection) et, au doigt, une carte était soulevée par le focus clavier : seule la carte choisie se soulève, et la sélection reste sur la carte touchée (test qui échouait avant). 4) sous la carte qui pare, les textes du coup sont cachés (seul son médaillon dépasse). Test « doigt : le toucher qui fait défiler… » : échouait déjà 3 fois sur 12 avant ces changements (attente d'une carte immobile) ; toucher forcé, 16 sur 16. QA `cartes-retour-2` puis retouche (médaillon trop gros sur les petites cartes du téléphone). Restent : « −35 » caché par la pile du panier sur téléphone, un bout de l'étiquette de version qui dépasse à droite du cadre sur téléphone.
- **4e retour** : « je ne vois pas les animations » : reproduit en activant la préférence système « réduire les animations » (`prefers-reduced-motion: reduce`, Windows « Effets d'animation » coupé ou Android « Supprimer les animations ») : le jeu coupe alors les animations des cartes (aucune animation `combat-in/shift/land` en émulation « reduce », trois sans). Cause à confirmer sur ses appareils ; décision demandée (suivre le système, l'ignorer, ou un réglage ⚙ initialisé selon le système). **Valeurs des cartes, deux versions à tester** (choix A et C de l'auteur), réglage ⚙ « Valeurs des cartes » : A (défaut) pastilles en couleur en haut à gauche (attaque rouge + épée, défense bleu + bouclier, soin vert + cœur, la principale d'abord) ; C lignes « ATK / DEF / Soin » en bas façon Pokémon. Le médaillon unique et les étiquettes « Pare 7 » / « Soin 5 » sont remplacés. Tests mis à jour + test du réglage. QA `valeurs-cartes-1` : pierre d'âge sous le losange sur téléphone (A) corrigée (cachée, l'âge reste dans la bulle) ; restent en C sur téléphone une image très petite et « Lames de Rasoir » qui touche le losange.
- **Animations** : cause confirmée par l'auteur (réglage du système actif). **Décision de l'auteur : un réglage du système ne doit jamais influencer le jeu** → inscrite dans `GEMINI.md` (Règles) et `.agents/rules/ui.md` ; les 11 blocs `@media (prefers-reduced-motion)` suivent maintenant la classe `.reduce-motion` de l'option ⚙ ; garde-fou `regles.test.js` (aucun `prefers-` dans `src/`) et test e2e qui échouait avant (« réglage du système… les cartes glissent quand même ») ; Leçon §15.
- **5e retour** : 1) **menu des développeurs (⚙, DBG) en haut à droite pendant le combat** : il s'ouvre par-dessus le combat (nouvelles transitions combat ↔ menu dans `core/state.js`, le combat reste ouvert dessous) ; pas de bouton Pause pendant un combat ; le son et le plein écran y sont aussi. 2) lien direct vers le combat : `?depart=combat`. 3) **PV aux coins, même taille** : les tiens en bas à gauche sous « Historique », les siens en haut à droite sous le menu, chacun son nom sur un onglet ; la main descend (plus de barre dessous). 4) **plus d'étiquette blanche** (Soin, Lancer, Arme) sur les cartes : **version C choisie**, en bas façon Pokémon, le dessin et le chiffre seulement (A reste dans ⚙) ; « Inutilisable », « Poison » et « Mal au ventre » restent. **Bulle** (proposition de l'auteur) : le nom, les effets en plus (poison, ivre, mal au ventre) et le stade (Frais, Mûr, Pourri). Tests : `npm test` 435 (nouveau test de la machine à états) ; `combat.spec.js` (nouveau test « PV aux coins… menu des développeurs », tests des valeurs mis à jour), `titre`, `autodiag`, `comptages` : réussis. QA `pv-coins-2` KO (sur téléphone, deux valeurs empilées écrasaient le dessin ; son nom collé à l'enseigne) → valeurs côte à côte à cheval sur le cadre, petite ombre sous les barres ; `pv-coins-3` **OK**. CI : « souris : la 1re carte frappe aussitôt… » en échec : la carte piochée, en vol depuis la pile, prenait le clic destiné à sa voisine (aussi vrai pour un joueur) ; elle ne prend plus aucun clic pendant son vol (test qui échouait avant, Leçon §15).
- **6e retour** : 1) chaque effet a sa petite icône après les valeurs, plus aucun texte sur la carte : poison (bulles, violet, avec ses dégâts par tour), mal au ventre (visage nauséeux, olive, avec ses dégâts), ivre (chope, ambre), inutilisable (sens interdit, gris) [TEMP, en attendant les dessins de l'auteur] ; 3) valeurs d'attaque, défense et soin un tiers plus petites (PC : 0,093 × la largeur de carte, 8 px au moins ; téléphone : 11 → 8 px). 2) la question « étape 3 ou 4 » reposée ici : **étape 3 choisie**. Tests : `npm test` 435 ; `combat.spec.js` (test des valeurs complété par l'icône « ivre »), `titre`, `autodiag` réussis. QA `effets-1` KO : sur téléphone, valeurs et noms de cartes à 5–7 px presque illisibles (conséquence directe du tiers en moins) → **choix de l'auteur : un tiers plus petit sur PC seulement**, le téléphone garde 11 px. CI : « doigt : le toucher qui fait défiler… » échouait sur machine lente (le bilan attendait déjà un appui) : le test vérifie l'état où il agit (preuve : processeur ralenti 3 ×, 6 échecs sur 8 avant, 8 sur 8 après ; Leçon §15)
- **7e retour** : les pastilles des valeurs dépassaient du cadre sur téléphone : icônes et chiffres encore plus petits (PC : 0,075 × la largeur de carte ; téléphone : 8 px, deux valeurs côte à côte), toujours dans la carte. Nouveau test « les pastilles tiennent dans la carte (écrans de l'auteur) », qui échouait avant sur 800 × 360. `npm test` 435 ; `combat`, `titre`, `autodiag` : 48 réussis. QA `pastilles-1` **OK** (chiffres à environ 7 px sur PC : à juger sur l'écran de l'auteur). Canevas Design de l'interface actuelle préparé (PC) ; l'auteur ne s'en sert pas pour l'instant.
- **Étape 3 de la refonte (choix de l'auteur)** : le bas de l'écran en « dorure sur papier » et bleu roi, provisoire en CSS (2B) : barres de vie dans un cadre doré, creux sombre, remplissage en dégradé, PV en chiffres à empattements ; noms sur une plaque bleu roi ; boutons en plaques crème serties d'or, l'action principale en bleu roi ; pile « Panier » en dos de cartes bleu roi empilés ; bande fine bleu et or sous la main (4A). Ni filtre ni ombre animée. Tests : `npm test` 435 ; `combat`, `titre`, `autodiag`, `comptages` : 56 réussis. QA `etape3-1` **OK** ; remarques : « Rejouer » (bouton des développeurs) garde son style, son nom chevauche l'enseigne sur téléphone (connu)., pastilles sur deux lignes trop serrées (écart ajouté) ; son nom sur l'enseigne et le liseré gauche du cadre : déjà connus et voulus.
- **Étape 4 de la refonte** : le haut de l'écran, provisoire en CSS (2B) : cadre en haut à gauche serti d'or avec liseré blanc, médaillon doré au chariot dans son coin, crochets dorés sur les encoches vides ; ruban « COMBO 0/3 » en bleu roi (« Soins 0/3 », « Parades 0/1 » pendant son tour ; remplace « 0 coup · limite 3 ») ; nom de la carte sur une plaque crème (rouge pour elle) ; **chrono** : médaillon bleu roi serti d'or avec ∞ dedans (7B, pas de temps limité) ; bulle en parchemin ; « À toi ! » en plaque bleu roi sur ruban rouge bordé d'or ; bandeaux de tour et bilan en bleu et or. Tests : `npm test` 435 ; `combat` (3 tests adaptés au nouveau texte du compteur), `titre`, `autodiag`, `comptages` réussis. QA `etape4-1` KO pour deux points hors de cette étape : le chiffre de dégâts « −35 » se perd sur les produits du décor (et colle au bord droit sur téléphone) → pour l'étape 5 ; cartes du cadre rangées de droite à gauche → voulu (dernière carte jouée à gauche, suite 14).
- **Disposition du canevas de l'auteur** (positions seulement, pour laisser plus de place aux personnages et au décor) : le cadre beige du haut devient une bande de 67 px (titre, nom de la carte, chrono ; médaillon au chariot dans son coin), les cartes jouées pendent dessous sur le décor, à 120 px de large sur PC comme dans le canevas (téléphone : taille d'avant), avec leurs légendes sur une petite plaque crème ; le bandeau beige du bas devient une bande fine (53 px PC, 30 px téléphone) ; ta barre de vie se pose sur cette bande (PC : à 12,4 % de la largeur), « Historique » dans le coin en bas à gauche ; sa barre monte tout en haut, à gauche des boutons. Main, « Annuler », pile et « Rejouer » : déjà aux places du canevas. Tests : `npm test` 435 ; `combat`, `titre`, `autodiag`, `comptages` : 57 réussis (« PV aux coins » adapté : sa barre à gauche des boutons). QA `disposition-1` KO : corrigé, le titre touchait le haut des cartes qui pendent ; voulu par le canevas, les cartes jouées recouvrent la pancarte « Entretien & Papier » ; déjà connus : ordre des coups (dernier à gauche), « −35 » peu lisible (étape 5) ; sur téléphone sa barre passe sur un rond du décor.
- **Audit Baten Kaitos** (lecture seule, d'après la transcription de la vidéo) : 5 manques, dans l'ordre : chiffres 1 à 9 sans bonus (paires et suites), natures absentes (couleur de ses coups, faiblesse « moisi »), la Cliente ne pare jamais, pas de vieillissement, pas de butin. Retours de l'auteur (différences avec Baten Kaitos) : **la carte jouée luit en haut à gauche** (fait : lueur dorée qui oscille, portée par chaque carte jouée tant que le combo se joue, fixe avec « réduire les animations ») ; questions posées : chrono pour parer et pour enchaîner le combo (contredit 3A ✅), geste du héros quand il attaque ou pare, attaques avec de vraies armes seulement (contredit la règle du Moisi). Tests : `npm test` 435 ; `combat` (nouveau test de la lueur), `titre`, `autodiag`, `comptages` : 58 réussis. QA `lueur-1` KO sur une capture prise pendant le glissement de 0,5 s des cartes (la 2e capture les montre rangées) : pas de défaut de la lueur.
- **Le moment présent en haut à gauche** (demande de l'auteur, 15/12) : la carte active a son propre socle bleu roi serti d'or avec une petite flèche ; les cartes déjà jouées vont à sa droite (0,8×), les cartes à venir en dessous (0,55×, places vides marquées de crochets dorés). Pendant le tour de la Cliente : son coup actif sur le socle, les coups passés (parade posée dessus) à droite. Les glissements de 0,5 s se calculent d'après la grille (lecture avant écriture). Choix de l'auteur : **1B** chrono (à faire), **2A** geste du héros (à faire), **3A** on garde armes et produits lancés, **valeurs attaque/défense/soin dans la bulle seulement** (à faire). Tests : `npm test` 435 ; `combat`, `titre`, `autodiag`, `comptages` : 58 réussis (puis `combat` 36 après retouche). QA `moment-present` KO : noms tronqués sur téléphone (cadre trop étroit, corrigé : 300 px au moins), « Coup 2 » collé au socle (corrigé) ; restent : nom « Ciseaux » coupé sur la petite carte passée du téléphone et places à venir peu visibles sur les rayons chargés (pour l'étape 5).
- **Valeurs dans la bulle seulement** (choix de l'auteur du 15/12, comme Baten Kaitos) : l'attaque, la défense et le soin ne sont plus écrits sur les cartes ; la bulle les montre (icône, ATK / DEF / SOIN, chiffre) avec l'effet en plus et le stade. La carte garde son chiffre de 1 à 9 et ses icônes d'effet. L'usage possible d'une carte double clignote maintenant dans la bulle (suite 10). Réglage ⚙ « Valeurs des cartes » : « Dans la bulle seulement » (par défaut), C (en bas) et A (en haut à gauche) restent au choix. Tests : `npm test` 435 ; `combat` (test des valeurs réécrit pour les 3 réglages), `titre`, `autodiag`, `comptages` : 58 réussis. QA `bulle-valeurs` OK ; remarques : « Mûr » seul sur une 2e ligne dans la bulle PC, icônes d'effet minuscules sur la carte (pour l'étape 5).
- **Chrono** (choix 1B de l'auteur, 15/12, **remplace la règle 3A « jamais de chronomètre »** dans `docs/REGLES_CARTES_COMBAT.md` et `docs/COMBAT_PROPOSITION.md`) : le 1er choix du tour reste libre (∞) ; ensuite le médaillon compte les secondes pour choisir la carte suivante du combo (4 s [TEMP], sinon le combo s'arrête) et pour parer chaque coup (5 s [TEMP], sinon il passe sans défense). Il compte seulement quand l'écran attend le joueur (pas pendant les animations, le bilan ni l'historique) et bat les 2 dernières secondes. Logique pure dans `src/core/combatClock.js` (temps de jeu, 6 tests), médaillon dans `src/ui/combatChrono.js`. Réglages ⚙ : chrono allumé/coupé, les deux durées (expliqués dans `aide-reglages.json`). Tests : `npm test` 441 ; `combat` (2 nouveaux tests du chrono), `titre`, `autodiag`, `comptages` : 60 réussis. Captures PC et téléphone : ∞, 4, 1.
- **Correctif CI du chrono** (0327f33) : la publication de a7eaea6 a été bloquée par la CI, parce que les 2 tests du chrono ajoutaient 2 attentes fixes (garde-fou « exactement 55 attentes fixes »). Les tests ont été réécrits sans attente fixe. Le chrono est donc en ligne depuis 0327f33.
- **Geste provisoire du héros** (choix 2A de l'auteur, 15/12) : pendant le combat dans le rayon, le héros s'élance vers la Cliente quand une de ses cartes l'attaque (0,55 s : départ rapide, arrêt, retour), et recule d'un pas quand il pare un coup avec une carte (0,4 s). Seule sa position affichée bouge (`root.x/y` du sprite, rien n'est créé) ; il ne bouge pas avec « réduire les animations ». La courbe est dans `src/core/heroGesture.js` (4 tests). Réglages ⚙ [TEMP] : élan 110 et recul 35 (pixels du décor, soit environ 80 px et 20 px à l'écran sur le PC de l'auteur). Tests : `npm test` 445 ; série E2E complète : 190 réussis, plus les 5 WebGL réussis sous écran virtuel (`xvfb-run`) ; nouveau test « geste du héros » réussi. En CI, 674bf52 a échoué 2 fois sur « A5a : mains vides au début » (le héros n'atteint pas le panier de l'accueil en 12 s ; ce test n'avait jamais échoué, et il réussit en local, 12 fois sur 12 même avec 4 en parallèle). Cause probable : la charge des 4 tests en parallèle, aggravée par le nouveau test du geste qui interrogeait la page à chaque image. Correctif (77a00b1) : le test du geste interroge toutes les 50 ms, et `walkHorizontalUntil` dit maintenant où le héros s'est arrêté s'il est bloqué. La CI est réussie depuis. À surveiller : si A5a échoue encore, le message donnera la position du héros. Captures PC et téléphone : au repos, pendant l'élan, pendant le recul.
- **Comme Baten Kaitos (15/12, choix 1A, 2, 4A de l'auteur)** : la 1re carte jouée décide du tour (boutons « Attaquer / Se soigner » en pause dans ⚙, réglage `combat.askMode`) ; une carte à deux usages (Bière) les fait apparaître pour elle seule ; plus de « Passe » (en pause, `combat.passButton`) : une carte qui ne sert pas se joue sans effet et arrête le combo, en défense on la jette et on pioche, le coup attend ; bonus des chiffres (`src/core/prize.js`, tables de *Baten Kaitos*) : en attaque, dégâts en plus à la fin du combo ; en défense, PV rendus après son attaque ; montrés dans le ruban en haut à gauche (« Suite de 2 +13 % ») et dans le bilan. Au clavier, la sélection évite les cartes qui ne servent pas (classe `dud`). Tests : `npm test` (455), `prize.test.js`, combat.spec adapté (boutons en pause essayés avec le réglage), titre, autodiag, comptages, série E2E complète (188 réussis ; « A6 du rayon à l'accueil » sur téléphone a échoué une fois sous charge puis réussi seul, sans lien avec le combat ; l'essai « souris : la 2e se choisit pendant qu'elle agit » accepte aussi « Coup 2 » sur machine chargée) ; QA visuelle lot bk-1 : OK (réserve : pastille du bonus petite sur téléphone, à confirmer sur l'appareil).
- **Suite (15/12, choix 3C, 5a, 5b, 5d de l'auteur)** : un soin joué pendant l'attaque soigne la Cliente (réglage ⚙ `combat.healFoe`, la sélection au clavier l'évite, la bulle prévient) ; sous la carte du moment présent, « Attaque », « Soin » ou « Soin pour elle », et « Défense » à son tour (« Défense » plutôt que « Parades », choix de l'auteur : le ruban dit « Défense 0/2 ») ; le chrono descend en bas à gauche, rouge quand il compte, avec « Défense » à côté pendant son attaque ; le total du bilan en grand. L'historique raconte aussi la carte jetée, le soin qui la soigne et le bonus. Tests : `npm test` (458), nouvel essai E2E « soin glissé dans l'attaque », combat.spec, titre, autodiag, série complète ; QA visuelle lot bk-2 : défauts corrigés (légende « Défense » sous la carte, médaillon loin de « Toi » et du héros sur téléphone ; restent hors sujet : nom de la carte coupé dans le ruban sur téléphone).
- **Cible du tour (16/12, choix 1A de l'auteur, comme Baten Kaitos 1)** : au début de ton tour, la cible est la Cliente (flèche dorée au-dessus d'elle) ; le bouton « Cible » (à droite, comme « Fin du tour »), ou un toucher sur ta barre « Toi » ou sur elle, la change avant la 1re carte. Sur toi : seulement des soins (les attaques sont grisées : « Tu te vises… ») ; sur elle : les attaques, et un soin la soigne (3C). La Bière est lancée sur elle et bue sur toi : plus de choix « Attaquer / Se soigner » pour elle. `core/combat.js` (`setTarget`, `c.target`), tests unitaires et E2E adaptés.
- **Marche, course et répliques (16/12, choix 3A et 4A de l'auteur)** : à son tour, la Cliente marche jusqu'au héros (elle grandit en approchant, petit zoom en plus) ; **son temps de marche est le temps pour parer** (2,2 s pour le 1er coup, 1,3 s pour chaque coup suivant [TEMP], dans `src/data/combat.json` : elle est pressée, donc rapide), on peut parer jusqu'à son arrivée ; au coup qui fait mal, l'écran tremble ; elle reste devant lui pendant le bilan puis revient. Le héros court jusqu'à elle avec sa 1re carte d'attaque (0,4 s, le 1er coup attend son arrivée), reste pendant le combo, revient au bilan. Au début du combat, ils se parlent ([TEMP] : « Poussez-vous, je suis pressée ! », puis le héros prévient qu'elle sera rapide) ; un appui passe la réplique, les cartes arrivent ensuite. Réglages ⚙ : `combat.walkTime` (remplace `combat.clockParry`), `combat.gap` (distance où l'on s'arrête devant l'autre), `combat.talk`. Logique : `src/core/combatWalk.js` (tests). QA visuelle lot `marche-1` KO (elle s'arrêtait trop loin et ses jambes passaient sous les cartes sur PC) : corrigé (elle s'arrête juste devant lui, un peu en retrait, pieds au-dessus des cartes). Restent mineurs : « −35 » peu lisible sur le décor (étape 5), « Fin du tour » sur le héros quand il est devant elle au téléphone.
- **Correctif CI de f3d682d** : 3 tests trop dépendants du tirage ou du temps sur la CI (main sans carte d'attaque, libellé du rail, 4 tirages en plus de 30 s) : graine fixe, libellé à jour, 60 s. **Tests** : `npm test` 465 réussis ; série E2E complète en local : 191 réussis, 6 relancés à part et réussis (5 WebGL avec écran virtuel, 1 test de l'accueil chargé), aucune erreur console.
- **Jeu bloqué au démarrage sur le téléphone de l'auteur (« HTTP 503 », 16/12 soir)** : le serveur de GitHub Pages n'avait pas répondu une fois pour une image (l'image et la publication étaient bonnes). Désormais, une image refusée par le serveur ou le réseau est redemandée 2 fois avant d'abandonner (Leçon §15, test `robustesse.spec.js` qui échouait avant).
- **Main en lignes (16/12 soir, choix 1A de l'auteur : « le joueur ne peut pas se tromper »)** : la cible du tour choisit la ligne. Contre la Cliente, les cartes d'attaque sont devant, à gauche, avec « Attaque » en rouge dessous ; les soins attendent derrière, décalés à droite, plus petits et grisés, et ne se jouent pas. Sur toi, les soins passent devant (« Soins » en vert). En défense : « Défense » devant, « Autres » derrière. On ne soigne donc jamais la Cliente (3C mis en pause : `combat.healFoe`). Changer de cible sans bouton : double appui sur elle ou sur toi, Tab au clavier, gâchettes LB/RB de la manette (le bouton « Cible » et la bulle sont en pause dans ⚙ : `combat.targetButton`, `combat.bubble`). Règle : `core/combat.js` (`inRow`, `useless`), affichage : `ui/combatRows.js`, réglage `combat.rows`. **QA visuelle** : lots `lignes-1` KO (captures téléphone anciennes, pas d'étiquette derrière en défense, étiquettes pâles), `lignes-2` KO (étiquettes trop petites sur téléphone, « Autres » peu contrasté), `lignes-3` : seul reste le nom des cartes sans dessin, illisible derrière sur téléphone (accepté : elles sont grisées exprès). **Tests** : `npm test` 468 réussis (3 nouveaux : main en lignes) ; E2E : 7 tests adaptés (bulle et bouton remis par le `beforeEach`, 3C sans les lignes), 2 nouveaux (lignes, Tab, double clic ; gâchettes de la manette) ; série complète locale : 286 tests PC et téléphone sans échec (dont 43 du combat), WebGL 5/5 (xvfb), aucune erreur console. Pas encore essayé sur une vraie manette (gâchettes) ni sur le téléphone de l'auteur. En CI, deux tests instables (rien à voir avec le jeu publié) : « A5a » (marche dans le hall, instable connu, 12/12 en local) et « armes qui parent » (la Cliente frappait avant la parade sur la machine lente : sa marche est mise à × 3 dans ce test, 8/8 en local).
- **Combat au clavier bloqué, corrigé (16/12)** : en défense sans carte qui pare, Entrée ouvrait l'historique (vu par le test « un combat entier au clavier », tirage au hasard). La sélection d'office ne tombe plus jamais sur l'historique ; et au début de ton tour, sans carte d'attaque mais avec un soin, la cible passe sur toi. Preuve : test « sans carte pour parer » (graine 5) qui échouait avant (« hist ») et passe après ; test de logique « la cible suit la main ». Leçon : `docs/ARCHITECTURE.md` §15.
- **Paliers bronze, argent et or (16/12, choix 7C et 2A de l'auteur)** : le cadre de chaque carte dit sa force. Or : le cadre doré avec ses coins ornés ; argent : gris froid, sans coins ; bronze : brun rouge mat, sans coins. Le halo de la carte choisie suit le palier. Les cartes grisées de derrière gardent la couleur de leur cadre (seul l'intérieur est assombri). La valeur exacte n'est plus montrée : chaque attaque frappe dans une **fourchette cachée** de ±15 % autour de sa valeur (tirage à part : les cartes piochées ne changent pas). Seuils [TEMP] : argent dès 25, or dès 40 (réglages ⚙ `combat.tierSilver`, `combat.tierGold`, `combat.spread`, `combat.tiers`). Logique : `src/core/tier.js` (tests). Version provisoire en CSS. **QA visuelle** : `paliers-1` KO (bronze trop proche de l'or, halo doré sur le bronze, cadres grisés confondus), `paliers-2` OK. **Tests** : `npm test` 479 réussis ; E2E `combat`, `titre`, `autodiag`, `comptages` sur PC et téléphone : 66 réussis, 34 sautés ; « un combat entier au clavier » 8/8 (graines au hasard).
- **Bonus de vitesse (16/12, choix 9A de l'auteur, +5 % pour commencer)** : une carte d'attaque qui suit très vite la précédente du combo (dans la 1re seconde de son chrono, ou choisie pendant que la précédente agit) frappe 5 % plus fort ; « vite ! » s'affiche avec ses dégâts, l'historique le note. La 1re carte du tour n'en a pas (son choix est libre) ; sans chrono, pas de bonus. Réglages ⚙ `combat.quickBonus` 0,05 et `combat.quickTime` 1 s [TEMP]. Logique : `isQuick` (`core/combatClock.js`) et `play(c, i, quick)` (tests). Corrigé au passage : avec la fourchette cachée, l'historique disait à tort « il ne lui restait que… » quand le tirage était bas. **Tests** : `npm test` 483 ; E2E `combat`, `titre`, `autodiag`, `comptages` PC et téléphone : 68 réussis, 34 sautés. Pas de QA visuelle : seul un mot s'ajoute au texte des dégâts.
- **Ciseaux en 2 coups, Lames de Rasoir en 3 (16/12, choix 5A de l'auteur ✅)** : la carte frappe plusieurs fois ; à chaque coup le héros s'élance et un chiffre de dégâts saute (« Lames de Rasoir, coup 2/3 : 14 dégâts »). **La valeur de la carte est partagée entre les coups [TEMP]** (40 en 3 coups : 13 + 14 + 13, chacun tiré dans sa fourchette) : ça ne change pas l'équilibre ; si l'auteur veut que chaque coup vaille plus, c'est un réglage de données. Si elle tombe avant, les coups suivants ne sont pas portés. Données : `strikes` dans `src/data/combat.json`. **Tests** : `npm test` 486 (3 nouveaux) ; E2E `combat` PC et téléphone 45 réussis, `titre` et `autodiag` réussis ; captures des 3 coups regardées (PV 237, 222, 209).
- **Retours de l'auteur du 17/12, défauts (points 1, 13, 14, 15)** : la petite main (clavier, manette) passe devant la carte de gauche et se met à droite du bouton « Historique » (elle sortait de l'écran) ; « Rejouer » est un bouton des développeurs, hors de la navigation au clavier (exprès). La barre de vie ne passe plus sous les cartes sur un PC moins large. Un appui pendant les coups ne saute plus le bilan (le total manquait, la défense enchaînait) et aucune carte ne se choisit avant lui. Preuves : 2 tests qui échouaient avant (bilan, barre : −43 px), captures de la petite main. Leçons : `docs/ARCHITECTURE.md` §15. **Tests** : `npm test` 486 ; E2E `combat`, `titre`, `autodiag`, `comptages` PC et téléphone : 69 réussis, 37 sautés.
- **Retours du 17/12, suite (points 4, 5, 7, 8)** : un écart sépare les deux lignes de la main ; la ligne d'attaque s'appelle « ATQ / DEF » (ses armes parent aussi) ; le bouton « Passe » est revenu au début de ton tour (jeter des cartes et en piocher autant) — une carte qui ne sert pas se joue toujours pour s'en débarrasser. **Montée** (choix 1A 2A de l'auteur) : un combo d'attaque qui monte d'un palier fait +5 % (2 cartes) ou +15 % (bronze, argent, or) [TEMP], ajouté au bonus des chiffres (« Suite de 2 + Montée de 2 » : +18 %) ; pas de nouveau palier pour l'instant. Logique : `climbOf` (`core/tier.js`), réglages ⚙ `combat.climb2`, `combat.climb3`, `combat.passButton`. QA visuelle `passe-1` OK. **Tests** : `npm test` 490 ; E2E `combat`, `titre`, `autodiag`, `comptages` PC et téléphone : 70 réussis, 36 sautés.
- **Retours du 17/12, suite (points 2, 3, 9)** : la **bulle revient** (réglage ⚙ `combat.bubble`, activé) avec le nom de la carte, son **palier** (pastille Bronze, Argent ou Or), sa **sorte** (« Attaque », « Attaque et défense », « Défense ou soin »…), son **élément** (les natures des données, en italique ; elles n'agissent pas encore en combat) et ses effets ; ses valeurs restent **cachées** (nouveau choix ⚙ « Valeurs des cartes : Cachées », par défaut ; « Dans la bulle », C et A restent). Sur la carte, le **dessin de la sorte** sans chiffre, plus grand : épée rouge (élargie : la fine se lisait comme un « interdit »), bouclier bleu, cœur vert ; une Arme qui pare a l'épée et le bouclier. Quand « Passe » ou « Fin du tour » est là, la bulle monte au-dessus du bouton. **Bilan** : une ligne bleue « Vitesse (1 carte) : +5 % (+1) » ; la ligne de la carte montre sa valeur sans la vitesse, pour que le compte tombe juste. Logique : `quick` sur chaque carte jouée et au bilan (`core/combat.js`). QA visuelle `bulle-1` KO (bouton « Passe » derrière la bulle, épée illisible, bouclier blanc, total faux de 1, pastilles trop grosses en haut à gauche), corrigés en `bulle-2` puis vérifiés au zoom (petites cartes jouées sans pastille de sorte sur téléphone). **Tests** : `npm test` 492 (2 nouveaux : la ligne de vitesse au bilan) ; E2E `combat`, `titre`, `autodiag`, `comptages` PC et téléphone : 69 réussis, 37 sautés. CI de cb9052a : un échec de `A6` (téléphone, marche rayon → accueil, sans lien avec le combat), réussi 5 fois sur 5 en local : instable, à surveiller.
- **Retours du 17/12, fin (points 10, 11, 12)** : la **prochaine carte du panier** se voit en petit à gauche de la pile, avec « Ensuite » (sans son chiffre : il se tire à la pioche) ; la pile s'est décalée un peu à droite. **Dégâts façon arcade** : gros chiffres jaunes, épais, penchés, cerclés d'encre, qui frappent (grossissent puis se posent) avant de monter et s'effacer (seulement `transform` et `opacity` ; « réduire les animations » garde le simple fondu) ; sur téléphone, le chiffre de la Cliente passe au-dessus de sa tête. **Places** (`rayon-2.json`) : héros un peu plus haut (z 30 → 70) et un peu plus à gauche (0,25 → 0,2 de l'écran : sur un PC de 1250 × 595, la bulle cachait sa tête), Cliente un peu plus bas (z 250 → 230 : à 215, ses pieds touchaient les cartes en 1250 × 595). QA visuelle `arcade-1` KO (« Fin du tour » sur « Ensuite », chiffre sur la tête du héros au téléphone, bulle sur sa tête en 1250), `arcade-2` : corrigés ; reste connu : pendant sa course, le héros passe un instant derrière les cartes ou « Fin du tour » (1024 × 600, téléphone). **Tests** : `npm test` 492 ; E2E `combat`, `titre`, `autodiag`, `comptages`, `departs` PC et téléphone : 77 réussis, 39 sautés.
- **Retours du 17/12 au soir (8 points)** : **la 1re carte décide** sans changer de cible (un soin joué en premier te soigne, une attaque la frappe ; les soins ne sont plus grisés au début du tour, classe `free`) ; **au doigt, viser la Cliente marche** (la bande du bas couvrait ses jambes et prenait le toucher : seul son contenu prend les touchers) ; la carte **« Ensuite » montre sa sorte et son chiffre** (le chiffre de la carte du dessus du panier est tiré d'avance, même ordre de tirage) ; **« Rejouer » à droite d'« Historique »** ; pile et « Ensuite » plus à droite ; **cartes grisées aussi grandes** que les jouables ; **au doigt, glisser une carte vers le haut la joue** d'un seul geste (un toucher simple la décrit toujours, le 2e la joue) ; **téléphone : héros plus haut, Cliente plus basse et plus proche** (`heroPhone`, `foePhone`, `heroAtPhone` dans `rayon-2.json`). QA visuelle (lot `cinq-1`) : étiquette « Ensuite » calée à gauche du losange, dessin de la sorte plus petit sur téléphone, Panier et Scanette du bas gauche cachés pendant le combat (la Scanette dépassait au-dessus de ta barre). Tests : `npm test` (495), nouveaux tests E2E « glisser une carte vers le haut », « double toucher sur la Cliente », « la 1re carte décide », série E2E complète.

## Séance 121 (Claude, session à distance) — 14/12/2026 — Le combat dans le rayon 2, cartes agrandies ; plan de la refonte graphique

**Demandes de l'auteur** : un seul plan pour A (combat dans le rayon 2 en diagonale, héros actuel, cartes à la taille de la maquette) et B (refonte graphique du combat façon JRPG, d'après sa maquette). Réponses au plan : **1A** style « dorure sur papier » (bleu roi du rayon 2, carton doré gaufré, liseré blanc) ; **2B** je fais une version provisoire en attendant ses images ; **3A** une police à empattements libre de droits ; **4A** une bande fine de papier bleu et or sous la main ; **5A** un fond de carte par sorte ; **6A** le combat dans le rayon d'abord ; **7B** un chrono, avec le signe infini dedans pour l'instant (il y aura un vrai chrono plus tard) ; **8A** cartes 1,7 × sur PC, ce qui tient sur téléphone (≈ 1,3 ×). Fin de séance : **1A** défauts restants de la QA acceptés (gardés pour la refonte), **2A** envoi sur `main` autorisé.

**Ce qui est jouable et changé maintenant** (`?depart=combat`) :
- **Le combat se passe dans le rayon 2**, le décor derrière les cartes (fond du combat transparent). Au début, la caméra glisse (0,8 s) ; le héros se retourne en papier, de dos, tourné vers le haut à droite (pose `NE`) ; puis les cartes montent, la barre de la Cliente descend, la Cliente se déplie, et « À toi ! » arrive. Le décor reste vivant pendant le combat (clignements, oiseaux), personne ne marche.
- **Places** (bloc `combat` de `rayon-2.json`) : héros devant à gauche (x 1500, z 30), Cliente plus loin à droite (x 2550, z 250 ; sur téléphone couché x 3330, à droite de la main qui la cachait). Sa taille suit la perspective. La Cliente reste le dessin [TEMP] posé par-dessus le décor (ses bulles de poison, ses chiffres, son élan marchent comme avant) ; elle ne pâlit plus quand c'est ton tour.
- **Cartes agrandies** : × 1,7 sur PC (taille de la maquette), × 1,3 sur téléphone couché.
- Boutons du haut (pause, son, ⚙, DBG) cachés pendant le combat, comme sous l'écran à part.

**Réglages ajoutés** (⚙, groupe Combat) : « Combat dans le rayon (sinon écran à part) », « Caméra au début du combat (durée) », « Taille des cartes », « Taille des cartes (téléphone couché) ».

**Ce qui a été vérifié, et comment** : tests de la logique ✔ (433, Knip compris, dont 5 nouveaux dans `tests/unit/combatPlace.test.js` : places, cadrage PC 16:9 et téléphone 20:9, glissade) ; construction ✔ ; série E2E complète ✔ (173 réussis, 77 sautés selon le tirage ou l'appareil, plus les 5 tests WebGL lancés à part sous écran virtuel), dont le nouveau test « combat dans le rayon » (PC et téléphone : décor visible, héros `NE` de dos, Cliente à droite au-dessus de la main, cartes agrandies, réglage éteint = écran à part). QA visuelle : lots `combat-rayon-1` et `combat-rayon-2` (inspecteur indépendant) : KO deux fois ; corrigé : la Cliente cachée par les cartes sur téléphone. Restent (venus d'avant, acceptés par l'auteur, 1A) : Balai et carte d'attaque sans dessin, Cliente provisoire sans liseré, liseré gauche (suite 15), petits textes sur téléphone, « Annuler » à cheval sur la ligne pointillée, carte choisie soulevée pendant le bilan. **Pas vérifié** : vrai téléphone, vraie manette, fluidité sur appareil réel (la scène est maintenant redessinée à chaque image pendant le combat, comme en marchant).

**Comment tester** : 1) ⚙ → Départ → « combat » (ou `?depart=combat`) ; 2) regarder la glissade et l'arrivée des cartes ; 3) jouer un tour, laisser la Cliente attaquer ; 4) sur téléphone couché : la Cliente à droite de la main ; 5) ⚙ → Combat → éteindre « Combat dans le rayon » pour comparer.

**Décisions mineures prises seul** : `config.js` et `ui/combat.js` dépassaient la limite de 600 lignes : profils de marche sortis dans `data/walk-presets.json` (rien ne change en jeu), `ui/combat.js` découpé (`combatScene.js` : combat dans le lieu ; `combatEffects.js` : barres, chiffres, poison, élan). Le héros se met au quart gauche de l'écran (`heroAt`), plus à gauche sur téléphone.

**Proposition pour la séance suivante** : étape 2 de la refonte (kit des cartes : cadre doré à plusieurs couches, losange du chiffre, pastille de force, fond par sorte), avec la version provisoire (2B) et le prompt pour tes images.

**Serveur local** : non lancé (session à distance) ; `npm run dev` dans `C:\Paper Cart - krita-codex-mcp`.

## Séance 120, suite 16 (Claude) — 13/12/2026 — Chiffre de 1 à 9 au hasard, cartes de la Cliente une par une

**Réponses de l'auteur** : point 5 vide par erreur (2B) ; chiffre de 1 à 9 **tiré au hasard** comme dans Baten Kaitos (avec le prix, deux cartes identiques auraient toujours le même) ; ses coups **un par un** (2A) ; nom caché gardé sur les cartes à image (3A). Il propose de faire le combat dans le rayon même, héros en bas à gauche regardant en haut à droite, Cliente en haut à droite (pour garder l'interface) ; il demande de comparer la taille des cartes avec la maquette.

**Ce qui est jouable et changé maintenant** (`?depart=combat`) :
- **Chiffre de 1 à 9** en gros en haut à droite de chaque carte (main et cadre), tiré à chaque pioche (`core/combat.js`, tirage à graine séparé : les autres tirages d'une même graine ne changent pas). Sur un outil, il remplace l'icône hexagonale ; sur un aliment, l'icône de stade reste à côté. Il ne sert encore à rien (paires et suites : plus tard).
- **Ses cartes d'attaque arrivent une par une** dans le cadre : la suivante se pose quand la précédente est parée ou encaissée ; le compteur garde le nombre de coups (« 0 parade · 3 coups »).

**Taille des cartes comparée à la maquette** (mesurée sur les images, ramenée à 1600 × 900) : main ≈ 80 × 110 px chez nous contre ≈ 132 × 200 px sur la maquette (1,7 fois plus large, 1,8 fois plus haute) ; cadre du haut ≈ 72 × 103 contre ≈ 117 × 172. Même proportion (0,7). Question posée (la suite 14 les avait voulues 1/4 plus petites).

**Vérifications** : tests de la logique ✔ (428, Knip compris, dont 2 nouveaux sur le chiffre), construction ✔, combat + titre + autodiag E2E ✔ (30, 10 sautés selon le tirage), nouveau test « ses cartes d'attaque arrivent une par une » ✔ (PC et téléphone). QA visuelle `.qa-visuelle/20261213090344-style-css/combat18` : inspecteur indépendant : KO, puis corrigé et revu par moi seulement : une attaque à 1 coup montrait encore 3 encoches (les 2 vides sont cachées, la place reste) ; icône de stade collée au chiffre sur PC. Non corrigés (mineurs) : chiffre pâle sur une carte grisée ; ordre « Suivante » à gauche (voulu à la suite 14). Pas vérifié : vrai téléphone, vraie manette.

**Réponses de l'auteur (fin de séance)** : **1A** combat dans le rayon **en diagonale** (héros devant, en bas à gauche, de dos tourné vers le haut à droite ; la Cliente plus loin, en haut à droite, tournée vers lui ; remplace le face-à-face 3A) ; **2A** commencer **maintenant avec le héros actuel** (remplace 6B : le nouveau héros prendra sa place ensuite) ; **3A** cartes **à la taille de la maquette** (environ 1,7 fois plus grandes ; remplace « 1/4 plus petites » de la suite 14). Nouvelle demande : **refonte graphique de l'interface du combat façon JRPG** (cadres dorés, médaillons, relief, matières), d'abord une analyse et un plan **sans modifier de fichier**. L'auteur ouvre une nouvelle session pour ces deux chantiers.

**Proposition pour la séance suivante** : d'abord le plan de la refonte graphique (demandé sans modification), puis le combat dans le rayon 2 en diagonale avec les cartes agrandies, pour que la refonte se juge sur le vrai décor.

**Serveur local** : non relancé en fin de séance (la conversation se ferme) ; `npm run dev` dans `C:\Paper Cart - krita-codex-mcp`.

## Séance 120, suite 15 (Claude) — 13/12/2026 — L'interface du combat façon maquette : « À toi ! » au milieu, bulle courte, cadre en haut à gauche

**Demandes de l'auteur après essai** (avec sa maquette façon Baten Kaitos) : bulle de carte courte (une icône et « ATK / DEF / SOIN », un Lancer est une attaque) ; plus de phrase du tour ni de consigne au-dessus de la main ; « À toi ! » en grand au milieu (zoom d'une seconde, 3 s, le reste assombri) ; l'interface prend moins de place et ressemble à la maquette (bandeau du bas jusqu'à mi-hauteur des cartes, cadre seulement en haut à gauche, liseré fin à gauche), plus graphique. (Son point 5 était vide : demandé à l'auteur.)

**Ce qui est jouable et changé maintenant** (`?depart=combat`) :
- **« À toi ! » au milieu** : étiquette jaune inclinée sur un ruban rouge, zoom d'une seconde, 3 s à l'écran, le reste assombri ; un appui (doigt, clic, Entrée, A) le passe sans rien jouer. Réglage ⚙ « « À toi ! » au milieu (durée) » (`combat.turnIntro`, 0 : jamais). « La Cliente attaque ! » reste au-dessus d'elle.
- **Bulle courte** au-dessus de la carte : icônes [TEMP] (épée, bouclier, cœur, bulles) et « ATK 40 », « DEF 7 », « SOIN 15 », « POISON 10 », un effet en plus (« Bue : ivre », « Mal au ventre », « Inutilisable »), le nom en petit, et pourquoi elle est grisée en une ligne courte.
- **Phrase du tour et consigne** retirées de l'écran (gardées pour les lecteurs d'écran ; l'Historique garde tout).
- **Bandeau kraft du bas** jusqu'à mi-hauteur des cartes : bord cranté d'une 2e feuille derrière, ligne crème, ligne piquée. **Cadre des cartes jouées** en haut à gauche, à la taille de son contenu, ligne piquée intérieure et pastille rouge « promo » (chariot) au coin ; **liseré** le long du bord gauche jusqu'au bandeau. **Barres de vie** arrondies avec un reflet ; nom de la Cliente sur un onglet. Main centrée à l'écran.
- Bug trouvé par les tests avant l'envoi et corrigé : passer les événements au clavier pouvait figer le jeu (une boucle attendait la fin de « À toi ! », qui attend un appui).

**Vérifications** : tests de la logique ✔ (426, Knip compris), construction ✔, combat E2E ✔ (17, dont le nouveau « À toi ! » ; 7 sautés selon le tirage), titre + autodiag ✔ (13). QA visuelle `.qa-visuelle/20261213090344-style-css/combat17` (inspecteur indépendant) : KO, puis corrigé et revu par moi seulement. PV du camp qui ne joue pas presque illisibles (seule sa barre pâlit maintenant) ; « Ivre » raccourcissait ta barre (il passe à gauche de « Toi ») ; boutons collés au bandeau sur PC. Pas corrigés : le cadre du haut s’agrandit pendant la défense (étiquettes au-dessus des encoches), la tête de la Cliente dépasse derrière « À toi ! », petits blancs dans certains mots des cartes (police), Cliente plus petite sur téléphone. Pas vérifié : vrai téléphone, vraie manette.

**Questions posées** : fond du combat (le rayon derrière la Cliente, comme la maquette ?), point 5 du message, chiffre de 1 à 9, coups de la Cliente un par un.

## Séance 120, suite 14 (Claude) — 13/12/2026 — Panneau de papier au premier plan, bulle de description, bilan au milieu de l'écran

**Demandes de l'auteur après essai** (d'après Baten Kaitos) : carte grisée qui ne se lève pas (sa description reste lisible) ; dernière carte jouée à gauche, les autres poussées à droite ; description dans une bulle au-dessus de la carte ; l'interface (cartes, PV) au premier plan sur un papier d'une autre couleur, la Cliente au second plan ; bilan au milieu de l'écran, le reste grisé ; cartes bloquées pendant « Continuer » et pendant « Attaquer / Se soigner / Passe » ; bouton « Rejouer » des développeurs ; consignes au-dessus des cartes ; bandeau de la Cliente plus petit et centré ; cartes 1/4 plus petites ; encoches plus serrées. Réponses : **2A** une recette ratée fait perdre les 2 cartes contre une carte faible ; « dernier chiffre du prix » jugé illogique (question rouverte) ; ❓ ses 2 coups montrés d'un coup (Lingette).

**Ce qui est jouable et changé maintenant** (`?depart=combat`) :
- **Panneau kraft au premier plan** : tout le bas (consignes, choix, main, bulle, ta barre de vie, Historique, Panier) et une colonne qui remonte en haut à gauche sous les cartes jouées ; la Cliente reste sur le fond clair, au second plan.
- **Bulle de description** au-dessus de la carte décrite, pointe vers elle ; elle prend la place des boutons de choix (partis à ce moment-là).
- **Consignes au-dessus de la main** : ce qui vient de se passer (« Coup de 60 : … ») et ce qu'il faut faire (« Coup 1 sur 1 : pare… »).
- **Cartes jouées** : la dernière à gauche, les précédentes glissent d'une encoche vers la droite (« Coup 2 | Coup 1 »). Encoches plus serrées. Au tour de la Cliente, ses coups restent dans l'ordre (1, 2, 3).
- **Bilan au milieu de l'écran**, avec « Continuer » dedans ; tout le reste est grisé derrière (sans fondu). Toucher n'importe où continue aussi.
- **Cartes bloquées** pendant le bilan et pendant « Attaquer / Se soigner / Passe » : ni le doigt ni la petite main du clavier ne vont dessus. Une carte grisée ne se soulève plus, sa description reste lisible.
- **Cartes 1/4 plus petites** (75 px de large au plus sur PC, 60 sur téléphone).
- **Bandeau « La Cliente attaque ! »** plus petit, centré au-dessus d'elle (au-dessus aussi sur téléphone).
- **Bouton « Rejouer »** en bas à droite, seulement en mode développeur (réglage « Mode dev ») : recommence le combat.

**Ce qui a été vérifié, et comment** :
- Tests : logique ✔ (426, + Knip) ; construction ✔ ; `combat.spec.js` PC et téléphone ✔ (2 tests adaptés aux nouvelles règles : on touche le voile gris pour continuer ; on choisit la sorte avant de toucher une carte grisée) ; titre et autodiag ✔.
- QA visuelle : lot `20261213090344-style-css/combat13` à `combat16` (inspecteur indépendant, 3 passes). Défauts trouvés puis corrigés : avec les cartes plus petites, la 2e étiquette ne tenait plus et les noms se coupaient → **une carte avec image ne montre plus son nom** (il est dans la bulle et le bandeau doré, comme dans Baten Kaitos), une carte sans image montre son nom à la place de l'image ; la bulle cachait « À toi ! » → « À toi ! » passe à gauche de la consigne ; bandeau de la Cliente sur « Empoisonnée » (téléphone) ; nom doré au-dessus de la mauvaise carte ; colonne kraft dont la largeur changeait ; « Rejouer » sur l'Historique ; colonne qui descendait quand « Empoisonnée » apparaît ; étiquettes trop petites sur PC ; bulle sur la consigne (téléphone). Les 3 derniers sont corrigés et vérifiés à l'œil par moi seulement (combat16). Remarque non corrigée : « À toi ! » n'a pas de place fixe, il suit la longueur de la consigne.
- Pas vérifié ici : un vrai téléphone (lisibilité des petites cartes), une vraie manette.

## Séance 120, suite 13 (Claude) — 13/12/2026 — Ta barre de vie tout en bas, plus de cadres jaunes, Cliente au milieu

**Choix et demandes de l'auteur** : **2A** pas de temps limité pour l'instant (idée : aucun dans un combat d'entraînement, un temps limité doux dans les vrais combats) ; **3B** renforcer les recettes, les « ratées » restent une exception voulue ; **1A mis en doute** (un prix n'est jamais rond et dépasse 9 : question rouverte). Après essai : barre de vie en bas avec « Toi » petit à gauche, « Historique » petit en bas à gauche, « À toi ! » au-dessus des cartes, plus de cadre jaune autour de la barre de vie ni de la carte choisie, « Attaquer / Se soigner / Passe » plus petits sur téléphone, Cliente centrée.

**Ce qui est jouable et changé maintenant** (`?depart=combat`) :
- **Ta barre de vie tout en bas**, sous la main et la description, de la largeur de la main ; « Toi » en petit à sa gauche, « Ivre : … » à sa droite ; les « −53 » / « +15 » apparaissent au bout de la barre.
- **« Historique »** petit, en bas à gauche de l'écran (zone à toucher gardée à 44 px).
- **« À toi ! »** à gauche de « Attaquer / Se soigner / Passe », juste au-dessus de ta main (seul au-dessus de la main quand ces boutons sont partis).
- **Plus de cadre jaune** autour des barres de vie (le côté qui ne joue pas reste effacé) ni autour de la carte choisie (elle est seulement soulevée ; au clavier et à la manette aussi).
- **Téléphone** : « Attaquer / Se soigner / Passe » plus petits (26 px, zone à toucher 44 px) ; la Cliente au milieu de l'écran, ses phrases à sa droite. La main est au milieu sur PC, un peu à droite du milieu sur téléphone pour ne pas toucher les encoches écartées du tour de la Cliente.

**Ce qui a été vérifié, et comment** :
- Tests : logique ✔ (426, + Knip) ; construction ✔ ; `combat.spec.js` PC et téléphone ✔ ; titre et autodiag ✔.
- QA visuelle : lot `20261213090344-style-css/combat11` puis `combat12` (inspecteur indépendant) : les 5 points conformes ; 3 défauts mineurs trouvés puis corrigés et vérifiés à l’œil par moi (2e étiquette au ras du bas de la carte sur téléphone, petite main du clavier coupée et posée sur « Historique », cadre jaune restant sur la carte en cours d’action, retiré par cohérence avec le point 4). « Toi » grossi un peu (trop petit sur PC).
- Pas vérifié ici : un vrai téléphone, une vraie manette.

## Séance 120, suite 12 (Claude) — 13/12/2026 — Cartes au format Baten Kaitos, main dans des encoches, bandeau du tour au-dessus de celui qui joue

**Choix et demandes de l'auteur** (d'après une capture de Baten Kaitos) : **1AC** le côté qui joue en avant, l'autre atténué, et la Cliente qui s'avance quand elle frappe ; **2A** la Flaque inutilisable ; cartes aux mêmes proportions que dans Baten Kaitos (les nôtres étaient trop hautes) ; main posée dans des encoches ; carte choisie soulevée ; cartes qui glissent ; « À toi » au-dessus du joueur, « La Cliente attaque » au-dessus d'elle ; boutons plus petits ; la parade qui recouvre en partie la carte d'attaque (déjà fait à la suite 11). Questions ouvertes : le chiffre des cartes de Baten Kaitos (ce n'est pas la force), le temps limité, les 4 recettes (question 3, réexpliquée).

**Ce qui est jouable et changé maintenant** (`?depart=combat`) :
- **Cartes au format d'une carte à jouer** (5 × 7, 100 × 140 px sur PC, environ 70 × 100 sur téléphone) : rond de force, image, nom et petites inscriptions. Même format partout : main, encoches du haut, coups de la Cliente, parades.
- **Ta main dans 4 encoches** creusées dans le papier ; la carte choisie se soulève de 10 px.
- **Glissements** : la carte jouée glisse de ta main jusqu'à son encoche (ou jusqu'au coup qu'elle pare) ; une carte piochée arrive dans sa place ; ses cartes d'attaque arrivent de son côté. « Réduire les animations » les coupe.
- **Bandeau du tour** : « À toi ! » au-dessus de ta case « Toi » ; « La Cliente attaque ! » au-dessus d'elle (sous ses pieds sur téléphone, faute de place). À ton tour, la Cliente s'efface un peu ; au sien, elle grossit un peu ; elle s'avance vers toi à chaque coup.
- **Boutons plus petits** (34 px de haut ; la zone à toucher garde 44 px grâce à un bord invisible).
- **Flaque inutilisable** (2A) : elle encombre la main. La Cliente passe à **250 PV** [TEMP] pour garder 80 % de victoires au simulateur (74 % à 270 sans l'Armure de la Flaque).
- Son : le code du son n'a pas changé depuis plusieurs séances ; sur PC, les bruitages du combat jouent (vérifié : « pose » et « lance » joués après un clic). Sur le téléphone de l'auteur : à vérifier (volume des médias, mode silencieux, diagnostic).

**Ce qui a été vérifié, et comment** :
- Tests : logique ✔ (+ Knip ; le panier d'essai accepte une carte inutilisable) ; construction ✔ ; `combat.spec.js` PC et téléphone ✔ (captures prises animations figées) ; titre et autodiag ✔.
- QA visuelle : lot `20261213090344-style-css`, dossiers combat6 à combat10 (inspecteur indépendant, 4 passes). Défauts trouvés puis corrigés : image écrasée et étiquettes coupées sur téléphone, inscriptions trop petites sur PC, main et « Toi » qui se décalaient selon le bouton et la longueur de la description, encoches qui descendaient quand le nom doré apparaissait, légende cachée par la carte qui frappe, « −10 poison » sur la phrase puis sur les encoches. Dernière passe : 2 défauts mineurs sur téléphone, corrigés et vérifiés à l’œil par moi (« −10 poison » à gauche de la tête de la Cliente ; pendant son grossissement, il frôle un instant le coin de la 3e encoche). Les captures sont prises animations figées, sauf celle du poison.
- Pas vérifié ici : un vrai téléphone (son compris), une vraie manette, la fluidité des glissements sur l'appareil.

## Séance 120, suite 11 (Claude) — 13/12/2026 — Encoches en haut à gauche, une seule taille de carte, le choix au-dessus de la main

**Choix et demandes de l'auteur** : **1A** fusions hors combat, dans « Préparer le panier » ; **2A** Scotch et Colle consommés ; **3B** les couteaux attendent « Préparer le panier » ; **4A** la bombe au shampoing fait rater les coups suivants de la Cliente ; **5** cartes du joueur et de l'adversaire de même taille et même style, plus petites ; **6** sur téléphone, les cartes cachaient la consigne ; **8** « Attaquer / Se soigner / Passe » juste au-dessus des cartes, cartes un peu grisées pendant ce choix ; **9** 3 bulles de poison de tailles différentes, légèrement animées ; **10** historique plus clair ; **11** Boîte de Céréales Armure 5 ou Soin 5, Lait seul Soin 10, Lait + Céréales = Bol de Céréales Soin 35 ; **12** règle : une fusion vaut toujours plus que ses deux cartes séparées ; **14** cartes jouées dans 3 encoches en haut à gauche, comme Baten Kaitos. Questions ouvertes : **7** (comment voir de qui c'est le tour) et **13** (la Flaque en Armure).

**Ce qui est jouable et changé maintenant** (`?depart=combat`) :
- **Encoches** : en haut à gauche, autant d'encoches en pointillé que de cartes permises (3). Tes cartes s'y posent ; au tour de la Cliente, chacun de ses coups devient une **carte au même format** (rose, rond rouge, « ? » jusqu'au coup, « À parer » sous celle qui attend), et ta parade se pose **de biais sur la carte qu'elle pare** ; sous chaque carte : « −53 PV » ou « Paré ! ». L'ancienne case rose à part est retirée.
- **Une seule taille de carte** (main et encoches), plus petite qu'avant.
- **« Attaquer / Se soigner / Passe »** juste au-dessus de ta main ; pendant ce choix, tes cartes sont un peu grisées, mais on peut toujours les toucher pour lire leur description.
- **Téléphone** : la Cliente et ses phrases sont côte à côte, à droite des encoches ; plus rien ne passe sous les cartes ni sous les boutons (vérifié par un test qui mesure les cadres).
- **Poison** : 3 bulles de tailles différentes, qui montent doucement.
- **Historique** : « TOUR 2 · CLIENTE PRESSÉE », puis une ligne par carte ou par coup (« Coup 1 : 60, paré 7 par Louche → −53 PV, toi 97 PV »), et un total ; plus la main ni les pioches.
- **Cartes** : Boîte de Céréales Fluo Armure 5, ou mangée (« Se soigner ») +5 PV ; Lait Entier Soin 10. **Cliente à 270 PV** [TEMP] pour garder 80 % de victoires au simulateur (300 donnait 70 %).
- Règles notées dans `docs/COMBAT_PROPOSITION.md` : fusions ✅, Bol de Céréales, règle « une fusion vaut toujours plus », et son contrôle sur les recettes déjà écrites (4 à trancher : Plante Mutante, Banane Givrée, Steak Grillé, recettes ratées).

**Ce qui a été vérifié, et comment** :
- Tests : logique 426 ✔ (+ Knip ; nouveau test Céréales et Lait ; historique : « rien perdu » au lieu de « −0 PV ») ; construction ✔ ; `combat.spec.js` PC et téléphone ✔ (3 encoches ; la consigne, les encoches, la rangée de choix et la main ne se recouvrent pas ; la Louche posée sur la carte « Coup de cabas ») ; titre et autodiag ✔.
- Preuve avant/après (téléphone 914×411) : avant, la consigne commençait 4 px sous le haut de la rangée « Attaquer » (mesure des cadres) ; après, plus aucun recouvrement (test ci-dessus).
- QA visuelle : lot `20261213090344-style-css` (inspecteur indépendant). 1re passe KO : sur téléphone « −10 poison » écrit sur la phrase, « Poison 10 » sur deux lignes ; la parade cachait la légende du coup ; cartes de hauteurs différentes ; encoches qui glissaient quand une parade se posait ; coup « À parer » délavé. 2e passe : tout corrigé ; restaient sur téléphone des contacts (encoche 3 contre la main, bilan sur le cadre des PV, pied de la Cliente contre « Attaquer »). 3e passe : corrigés ; restaient le bilan à 3 lignes qui mordait la main et deux parades qui frôlaient le coup suivant → bilan resserré, encoches un peu plus écartées, vérifié à l’œil par moi sur les captures téléphone (pas de 4e passe de l’inspecteur). Remarque : une fois sur cinq séries, un test du combat a échoué sur une attente de texte (non reproduit en 3 × 15 essais).
- Pas vérifié ici : un vrai téléphone, une vraie manette.

## Séance 120, suite 10 (Claude) — 13/12/2026 — D'abord attaquer ou se soigner, la Bière qui se boit, l'usage possible qui clignote

**Choix et demandes de l'auteur** : la Baguette Fraîche soigne 15, la Dure 5 (ou des recettes), la Rassise est inutilisable ; des couteaux (suisse, de boucher) ; des fusions d'armes et de pièges (notées pour B4) ; sur une carte à deux usages, l'inscription de l'usage possible maintenant clignote ; **1** : au début de son tour, le joueur choisit « Attaquer » ou « Se soigner », puis seulement les cartes de cette sorte ; **2A** : Bière bue, 50 % de chance que chacune des 2 attaques suivantes rate, en le disant (« à cause de l'alcool ») avec un effet d'ivresse ; **3A** : un Lancer ne sert qu'à son tour ; **4** : les cartes hors combat existent déjà (les objets, comme le rouleau de papier toilette).

**Ce qui est jouable et changé maintenant** (`?depart=combat`) :
- **Début du tour** : boutons **« Attaquer »** et **« Se soigner »** (grisés si aucune carte de la main ne sert), et « Passe ». Ensuite, seules les cartes de cette sorte se jouent ; **« Annuler »** (ou Échap, B) revient au choix tant qu'aucune carte n'est jouée. Au clavier et à la manette, la sélection va d'abord sur « Attaquer », puis sur la 1re carte de la sorte choisie. Au doigt, une carte touchée avant le choix dit « Choisis d'abord : « Attaquer » ou « Se soigner » ».
- **Bière Secouée** : Lancer 35 en attaque, ou bue en soin : **+15 PV, puis ivre** : chacune des 2 attaques suivantes rate une fois sur deux [TEMP] (réglage ⚙ « Ivresse : chance de rater »). On voit « Ivre : 2 attaques à risque » sous tes PV, ton cadre tangue, une attaque ratée affiche « Raté ! » et « Tu vois double, c'est l'alcool » ; le bilan écrit « raté ».
- **Cartes à deux usages** (une Arme qui pare, la Bière) : l'inscription de l'usage possible maintenant est surlignée en jaune et clignote doucement (« Arme » ou « Lancer » et la force à ton tour d'attaquer, « Pare 7 » au tour de la Cliente, « Soin 15 » sur la Bière à ton tour de soin). « Réduire les animations » garde le surlignage, sans clignoter.
- **Baguettes** : Fraîche Soin 15, Dure Soin 5, Rassise inutilisable (elle encombre la main ; pas dans le panier d'essai). **Couteau Suisse** (Arme 30, pare 10) et **Couteau de Boucher** (Arme 45, pare 15) ajoutés aux cartes, hors panier d'essai.
- **Cliente à 300 PV** [TEMP] : 82 % de victoires au simulateur, qui choisit maintenant la sorte comme l'écran et peut boire la Bière (330 PV donnaient 73 %).
- Technique : le gabarit de l'écran de combat passe dans `src/ui/combatInfo.js` (`src/ui/combat.js` touchait sa limite de 600 lignes).

**Ce qui a été vérifié, et comment** :
- Tests : logique 425 ✔ (+ Knip) ; construction ✔ ; `combat.spec.js` (PC et téléphone : choix de la sorte, clignotement « main » puis « Pare 7 », Bière bue et ivresse), titre et autodiag ✔.
- QA visuelle : lot `20261212232817-style-css`. 1re passe : à corriger (sur téléphone, la consigne passait sous « Attaquer » ; « Choisis d’abord » s’affichait au tour de la Cliente ; captures prises au mauvais moment). Corrigé (consigne raccourcie, plus de conseil d’avance sur l’écran, « Attaquer » grisé quand aucune carte ne sert, captures ciblées, animations figées) → 2e passe : **OK**. Remarque : la consigne est centrée vers la droite et ne laisse qu’une marge mince avant les boutons sur téléphone (à surveiller).
- Pas vérifié ici : un vrai téléphone, une vraie manette.

## Séance 120, suite 9 (Claude) — 12/12/2026 — De vraies armes (rapport rattrapé à la suite 10)

**Choix de l'auteur** : 1A (seules les vraies armes parent), il faut des armes avant le 1er combat, la baguette n'est pas une arme. Commit `8fac729`.

**Ce qui a changé** : 6 vraies Armes (Ciseaux, Balai, Rouleau à Pâtisserie, Parapluie, Louche, Lames de Rasoir, qui ne parent pas) ; Banane Verte, Fromage Vivant, Piles, Tige Morte et Briquet deviennent des Lancers ; Baguette Dure en Soin 15 ; panier de 6 Armes, 6 Lancers, 7 Soins, 6 Armures ; Cliente 330 PV (81 % au simulateur).

**Vérifié** : logique 416 ✔ ; construction ✔ ; `combat.spec.js` répété ✔ ; titre et autodiag ✔ ; QA visuelle OK ; CI ✔.

## Séance 120, suite 8 (Claude) — 12/12/2026 — Essai de la mamie au doigt rendu fiable

**Choix de l'auteur** : 1A (parade d'urgence gardée : un tiers de la force, au plus 15), 2A (pas encore d'arme rare qui pare comme une Armure : à voir avec le butin, B3), 3A (rendre fiable l'essai de la mamie au doigt). Remarque de l'auteur : parer avec un Briquet ou du fromage est bizarre (dans Baten Kaitos, ce sont des épées) → propositions faites, réponse attendue.

**Ce qui a changé** (aucun changement du jeu, seulement l'essai automatique) :
- L'essai « téléphone : bouton « Parler » et choix au doigt » échouait parfois (il a bloqué la publication de la suite 7 au 1er passage de la CI). Deux causes, prouvées : l'approche rendait la main au premier « Parler » (la mamie marche, un produit passe avant elle), et ses touchers rapprochés faisaient des doubles touchers qui parlaient à la mamie pendant l'approche. L'approche au doigt suit maintenant la même méthode stable que l'aide au clavier, et laisse passer le délai du double toucher. Leçon ajoutée (`docs/ARCHITECTURE.md` §15).

**Ce qui a été vérifié, et comment** :
- Avant : 1 échec / 30 puis 1 / 40 (relances répétées, 2 workers). Après : 0 / 100.
- Tests : logique 416 ✔ (+ Knip) ; construction ✔ ; `mamie.spec.js` (PC et téléphone), titre et autodiag ✔. Rien de visible ne change : pas de QA visuelle.

## Séance 120, suite 7 (Claude) — 12/12/2026 — Les Armes parent en urgence, « Fin du tour »

**Choix de l'auteur** : 1A (« Fin du tour » au lieu de « Fin du combo »), 2B (armes qui parent avant le combat dans le lieu, qui attend le nouveau héros).

**Ce qui est jouable et changé maintenant** :
- **Une Arme pare en urgence** au tour de la Cliente (choix 5A) : un tiers de sa force, **jamais plus de 15** (la plus faible Armure) [TEMP]. Chaque carte Arme montre sa parade : pastille **« Pare 10 »** à côté de « Arme » ; sa description dit « En urgence, à son tour : pare jusqu'à 10 dégâts d'un coup (une Armure pare mieux) ». Parer avec une Arme la défausse : on la perd pour attaquer. Lancers et Soins ne parent pas. Consigne : « pare avec une Armure (une Arme en urgence), ou encaisse ». Deux réglages ⚙ (part de la force, plafond). Les rares armes qui parent comme une Armure sont prévues dans les données (`parry`), aucune pour l'instant (question à l'auteur).
- Le bouton s'appelle **« Fin du tour »**.
- Baten Kaitos 1 : d'après les sources trouvées, aucun bouton pour finir ; le combo s'arrête quand le temps pour choisir la carte suivante est écoulé (perdu si on n'agit pas à temps), avec une carte interdite ou un coup final. Chez nous, pas de temps compté (choix 2A) : d'où le bouton.
- Simulation (le joueur automatique pare avec sa plus faible Arme les coups de 30 ou plus quand il n'a pas d'Armure) : 83 % de victoires (81 % avant), Cliente laissée à 310 PV.
- Essai clavier « petite main » rendu sûr (graine 3) : il dépendait d'un tirage au hasard (il a échoué 2 fois sur 3 lors d'une série répétée).

**Ce qui a été vérifié, et comment** :
- Tests de logique : parade = un tiers, plafond 15, Armure entière, Lancer et Soin 0, `parry` des données, réglage à 0 = plus de parade ; défense réelle (25 − 10 = 15 perdus).
- E2E nouveau (PC et téléphone, `?graine=25`) : « Pare 10 » sur le Briquet, il est jouable en défense, le coup de 60 coûte 50 PV ; description « En urgence » au clavier.
- Tests : logique 416 ✔ (+ Knip) ; construction ✔ ; `combat.spec.js` répété 3 fois ✔ ; titre et autodiag ✔.
- **QA visuelle** : lot `20261212185700-style-css` : **OK** (« Pare N » lisible et dans la carte, PC et téléphone ; calcul « 60 − 10 = 50 PV perdus » juste). Remarques non bloquantes, déjà là avant : la carte parée touche la carte du coup en haut à gauche ; sur téléphone, « Coup 1 sur 1 » passe sur 2 lignes ; texte des barres de PV grisées peu lisible ; outils sans image.
- **CI de la suite 6 (`2c6cedf`) en échec** : l’essai « petite main » dépendait du tirage → la suite 6 n’avait pas été publiée ; corrigé ici (graine 3).
- **Pas vérifié ici** : vrai téléphone, vraie manette.

## Séance 120, suite 6 (Claude) — 12/12/2026 — Le bilan attend, la Plante soigne

**Choix de l'auteur pour le combat dans le lieu** : 1A 2A 3A 4A 5A 6B (détail : `docs/COMBAT_PROPOSITION.md`) ; 6B : il se fera avec le nouveau héros, donc après la publication de la version d'essai de l'accueil.

**Ce qui est jouable et changé maintenant** (demandes de l'auteur) :
- **Plante Verte : Soin 25** (et non plus Armure). Le panier d'essai a une Armure de moins : la simulation tombait à 73 % de victoires → **Cliente à 310 PV** [TEMP] (330 avant) : 81 % de victoires, 5,4 tours, comme avant.
- **Le bilan de fin de tour reste affiché** jusqu'à ce que le joueur appuie : bouton **« Continuer »** (choisi d'office au clavier et à la manette), ou un toucher n'importe où. Cet appui ferme seulement le bilan : la suite (poison, attaque de la Cliente) défile ensuite à son rythme (avant, un toucher pendant le bilan faisait tout défiler d'un coup).
- **La petite main montre aussi les boutons** (« Continuer », « Fin du combo », « Passe », « Encaisser », « Historique »…), à leur gauche.
- Nom du bouton « Fin du combo » : question posée à l'auteur (rien de sûr trouvé sur Baten Kaitos 1).

**Ce qui a été vérifié, et comment** :
- E2E `combat.spec.js` répété 2 fois : le bilan est encore là 3 s plus tard, « Continuer » choisi, puis il se ferme ; la petite main sur « Fin du combo » et « Historique » ; les autres essais appuient sur « Continuer » (ou touchent l'écran, ou Entrée).
- Tests : logique 413 ✔ (+ Knip) ; construction ✔ ; combat, titre et autodiag ✔.
- Corrigé aussi (remarque de l'inspecteur) : pendant le bilan de ton combo, la description de la carte disait déjà « Pas maintenant : contre ses coups… » alors que l'attaque de la Cliente n'était pas encore montrée.
- **QA visuelle** (2 passages) : 1er passage KO, sur téléphone couché, le bilan recouvrait la consigne « Touche l'écran pour continuer » → consigne cachée pendant le bilan sur écran peu haut (« Continuer » reste visible). **Lot final `20261212172852-style-css` : OK.** Restent, déjà là avant : outils sans image.
- **Pas vérifié ici** : vrai téléphone, vraie manette.

## Séance 120, suite 5 (Claude) — 12/12/2026 — Voir le poison, barres de PV à leur place

**Questions de l'auteur sur Baten Kaitos 1** (réponses d'après sa vidéo et des guides en ligne) : il y a bien des états (poison…) ; on ne voit pas d'avance le coup de l'ennemi ; attaquer puis se soigner dans le même tour est impossible là aussi (une seule cible par tour) ; on ne se soigne pas pendant le tour de l'ennemi ; PV des héros en haut, pas de barre pour l'ennemi ; les armes parent aussi (petite défense) ; le deck se compose hors combat.

**Choix de l'auteur** : 1A (seulement des bulles vertes), 2A (poison de 3 tours), 3A (plus de « Elle prépare »), 4 (ta barre en bas à gauche, celle de la Cliente en haut au milieu), 5A (les armes parent, mais toujours moins qu'une armure : défense d'urgence ; seules des armes rares parent vraiment), 6A (écran « Préparer le panier » hors combat), 7 (combat dans le lieu, à tester), 8A (ordre : écran et effets, armes qui parent, suites et paires, deck).

**Ce qui est jouable et changé maintenant** :
- **Poison visible** : quand une carte empoisonne la Cliente, des **bulles vertes** montent autour d'elle tant qu'elle est empoisonnée, et « Empoisonnée : −10 par tour » s'affiche sous sa barre avec une petite icône de bulles. À chaque dégât du poison, **« −10 poison »** en vert apparaît à côté d'elle en grossissant, et reste ~2,5 s.
- **« Réduire les animations »** (option du jeu, ou de Windows : c'est le cas sur le PC de l'auteur, le navigateur le signale) : les bulles restent immobiles (toujours visibles) et les chiffres apparaissent puis s'effacent sans bouger. **Corrigé au passage** : dans ce mode, le dernier chiffre de dégâts (« −20 ») restait affiché jusqu'au suivant, même quand le poison faisait −10.
- **Barre de la Cliente en haut au milieu**, bandeau de tour en haut à droite (il grossit vers la gauche, sans sortir de l'écran) ; ta barre reste en bas à gauche. **« Elle prépare : ●●● » retiré** : on découvre son coup quand elle frappe (« Cliente pressée attaque : Lingette désinfectante ! »).
- **Lien `?graine=<nombre>`** (outil de test) : le même combat à chaque fois (ex. `?depart=combat&graine=6` : la Bactérie Mortelle est dans la 1re main).

**Ce qui a été vérifié, et comment** :
- E2E `combat.spec.js` : nouvel essai « poison » (PC et téléphone : bulles, icône, « −10 poison », PV −20 puis −10). L'essai « souris » échouait selon le tirage (quand aucune 3e carte ne pouvait suivre, le tour passait à la Cliente) : il joue maintenant la graine 3, répété 6 fois ✔.
- Tests : logique 413 ✔ (+ Knip) ; construction ✔ ; combat, titre et autodiag répétés 2 fois : 44 ✔.
- Essai à l'œil dans le navigateur de l'application (mode « réduire les animations » de Windows) et captures Playwright (animations normales).
- **QA visuelle** (captures du combat ajoutées à la main, 2 passages de l'inspecteur) : 1er passage KO, corrigés : sur téléphone couché, la carte soulevée mordait la consigne (Cliente un peu plus petite sur écran peu haut ; mesuré dans le navigateur : 8 px d'écart en défense avec une carte choisie) ; une bulle passait devant son visage (bulles sur les côtés). **Lot final `20261212162010-style-css` : OK.** Restent, déjà là avant : outils sans image.
- **Pas vérifié ici** : vrai téléphone, vraie manette.

## Séance 120, suite 4 (Claude) — 11/12/2026 — Le combat de Baten Kaitos 1

**Ce que montre la vidéo de l'auteur** (partie 1, Baten Kaitos 1, images extraites une par seconde) : chaque carte agit dès qu'on la choisit ; la suivante se choisit pendant l'animation (« NEXT ») ; « COMBO MAX 3/3 » descend ; pas de bouton de validation ; l'ennemi montre sa carte d'attaque en haut à gauche ; on pare coup par coup ; un écran « FINAL RESULTS » après chaque tour. L'ennemi pare aussi avec ses propres cartes (gardé pour plus tard).

**Choix de l'auteur** : 1A (Baten Kaitos 1), 2A (la carte agit aussitôt ; le combo s'arrête à 3 cartes ou avec « Fin du combo »), 3A (l'ennemi pare avec ses cartes : plus tard), 4A (bilan à chaque tour, des deux côtés), 5A (sa carte d'attaque en haut à gauche, tes armures à côté). Avant : 3ABCD (cartes en haut à gauche avec bandeau, compteur, pile du panier, petite main), 2A (pas de temps compté), 4A (chiffres d'esprit plus tard). **Remplace le « Frapper » obligatoire (1B) de la suite 3.**

**Ce qui est jouable et changé maintenant** :
- **La carte agit dès qu'on la choisit** (« Briquet : 30 dégâts ! ») ; pendant son animation, on choisit déjà la suivante, marquée « Suivante » en haut à gauche. Le combo s'arrête à 3 cartes, quand plus aucune carte ne peut suivre (choix simple de l'agent : sans temps compté, un clic inutile sinon), ou avec le bouton **« Fin du combo »**. Si la Cliente tombe à 0 PV, la victoire arrive aussitôt.
- **En haut à gauche** : le compteur « 2 coups · limite 3 », le bandeau jaune avec le nom de la carte qui agit, les cartes du combo (« Coup 1 », « Coup 2 »). Au tour de la Cliente : bandeau rouge avec le nom de son coup, **sa carte d'attaque** (« Coup 1 sur 2 », force « ? » puis le vrai chiffre, « 90 − 25 = 65 PV perdus ») et **tes armures posées à côté** (« Paré 1 »). Le cadre rose du milieu est retiré.
- **Bilan de fin de tour**, au centre (2,2 s, un toucher le passe) : chaque carte et ses dégâts (ou soins), la raison de la fin du combo, le total en gros ; pour la Cliente : chaque coup « force − paré (armure) », puis « Tu perds 65 PV ». Aussi dans l'historique.
- **Pile du panier** en bas à droite, avec son nombre de cartes.
- **Petite main** en papier `[TEMP]` qui montre la carte choisie au clavier et à la manette (cachée au doigt et à la souris).
- Code : `src/core/combat.js` (résolution immédiate, fin du combo, bilans), `src/ui/combatStage.js` (nouveau : le centre), `src/ui/combat.js` allégé.
- Équilibre : la simulation ne change pas (83 % de victoires, 5,5 tours ; Cliente 330 PV).

**Ce qui a été vérifié, et comment** :
- Tests de logique : carte qui frappe aussitôt, arrêt à 3 cartes, « Fin du combo », arrêt quand rien ne peut suivre, victoire au milieu du combo, bilans des deux côtés, historique.
- E2E `combat.spec.js` (répété 4 fois) : nouveaux essais « la 2e carte se choisit pendant que la 1re agit, puis le bilan » (souris) et « la petite main suit le clavier, pas la souris » ; anciens essais clavier, doigt, manette adaptés.
- Essai à l'œil dans le navigateur (PC 1600 × 900 et téléphone simulé 914 × 411) : combo, « Suivante », bilan, carte d'attaque et « Paré 1 ». Corrigé : la carte soulevée mordait sur le bandeau ; les étiquettes passent sous les cartes.
- Tests : logique 413 ✔ (+ Knip) ; E2E complète 164 ✔, 0 échec ; puis combat (répété), titre et autodiag ✔ après les retouches de style.
- **QA visuelle** (lot `20261211205928-style-css`, captures du combat ajoutées à la main, 3 passages de l'inspecteur) : corrigés : sur téléphone, les petites cartes du haut débordaient sur la main et sur la phrase du milieu (compteur et bandeau passés à leur gauche, cartes réduites, phrase centrée à droite) ; le bilan couvrait la Cliente puis une armure (posé à droite d'elle) ; la phrase du milieu redisait le bilan (cachée pendant le bilan) ; petites cartes de hauteurs inégales ; cadre rouge de ta carte en cours (jaune pour ta carte, bleu pour ton armure : le rouge reste à la Cliente) ; « −0 » dans le bilan ; carte encore mise en avant en fin de combat ; « Couvercle » qui mordait le cadre (coupure et cartes plus larges, mesuré à la main). **Verdict final OK.** Restent, déjà là avant : texte gris de la barre de la Cliente peu contrasté, outils sans image, espacement serré « Mal au ventre ». Le fichier d'attestation n'a pas été écrit tout seul : la session tourne depuis le dossier `essai-accueil` et le crochet y cherche le lot (même cas que le 09/12).
- **Pas vérifié ici** : vraie manette, vrai téléphone.

## Séance 120, suite 3 (Claude) — 11/12/2026 — On valide soi-même son tour

**Choix de l'auteur** : 1B (le tour part seulement avec « Frapper », même à 3 cartes), 2A (cartes remises en logique validées pour le moment, à ajuster ensuite), 3B (corriger les cartes de hauteurs inégales et la bulle du rayon 2 avant de publier).
- **« Frapper » obligatoire** : à 3 cartes, rien ne part ; la consigne dit « Tes 3 cartes sont prêtes : appuie sur « Frapper ! » ». Logique dans `src/core/combat.js` (`play` ne résout plus le tour), testée.
- **Cartes de la main à la même hauteur**, quel que soit le nombre d'étiquettes.
- **Bulle d'aide du rayon 2** : elle n'apparaît plus qu'en partant de l'accueil (là où elle sert) ; preuve avant/après par `entrees.spec.js`, Leçon ajoutée (`docs/ARCHITECTURE.md` §15).
- Baten Kaitos (question de l'auteur) : seules sources lisibles ici (Wikipédia, critiques) : quelques secondes pour jouer un nombre limité de cartes par tour ; rien de sûr sur la fin automatique du tour ni sur l'affichage des coups ennemis (wiki Fandom illisible ici).

## Séance 120, suite 2 (Claude) — 11/12/2026 — Voir ce qui se passe vraiment

**Retour de l'auteur** : ce qui gêne : on ne voit pas quand la Cliente attaque, l'action va trop vite, on ne sait pas quelle force a son coup ni combien on a paré ; le Steak Haché en Armure n'a pas de sens. Ce qui manque : un historique à copier-coller ; des cartes logiques.

**Ce qui est jouable et changé maintenant** :
- **Chaque carte agit à son tour**, comme dans Baten Kaitos : la carte se soulève, son chiffre saute (« Briquet : 30 dégâts ! »), puis la suivante, puis « Total : 65 dégâts ». Même chose pour les soins. (La règle ne change pas : la somme est la même.)
- **Le coup de la Cliente, au centre, à côté d'elle** : son nom (« Charge de chariot »), « Coup 1 sur 1 », sa force (« ? » tant qu'il n'a pas frappé, puis le vrai chiffre), et le calcul : « 90 − 25 paré (Éponge) = 65 PV perdus ». Elle se jette en avant à chaque coup. Coups ennemis montrés plus lentement (1,4 s) ; nouveau réglage ⚙ → Combat → « Durée des effets » (× 1).
- **Bouton « Historique »** (à gauche, sous le panier) : tout le combat en texte, tour par tour (main, cartes jouées, dégâts de chaque carte, PV restants, chaque coup avec sa force, la carte qui pare, ce qui est bloqué et perdu), bouton **Copier** pour le coller dans la conversation. Le combat attend tant que la fenêtre est ouverte. Fichiers `src/ui/combatLog.js` (texte, testé) et `src/ui/combatHistory.js` (fenêtre).
- **Cartes remises en logique** (`docs/COMBAT_PROPOSITION.md`) : une nourriture se mange (Soin) ou se lance, un objet rigide frappe, seul ce derrière quoi on se cache (ou qui gêne) est une Armure. **Steak Haché Cru** : Soin 40 mais **mal au ventre** (10 PV perdus au début de chacun de tes 3 tours suivants ; cuit avec le Briquet en B4 : sans risque), d'après l'idée de l'auteur. Changées : Boîte de Céréales Fluo (Armure), Glace Vanille (Soin), Glace Fondue, Poignée de Glaçons, Bière Secouée (Lancers), Flaque (Armure : elle glisse), Aloe Vera (Soin), Tige Morte (Arme) ; nouvel outil **Couvercle de Casserole** (Armure 40). Panier d'essai : 8 Armes, 4 Lancers, 6 Soins, 7 Armures.
- **Équilibrage** : avec ces cartes, la simulation tombait à 51 % de victoires → Cliente à **330 PV** : 82 % de victoires, 5,6 tours.

**Ce qui a été vérifié, et comment** :
- Tests de logique : résolution carte par carte (chiffres de chaque carte et PV restants), maux de ventre du steak cru sur 3 tours, historique (texte exact d'un tour du héros et d'un tour de la Cliente).
- E2E `combat.spec.js` répété : le coup de la Cliente affiché avec « ? » puis le calcul « = … PV perdus » ; l'historique s'ouvre, contient le tour 1, les coups et la fin, et se referme avec Échap ; captures du téléphone regardées une à une (deux débordements corrigés : le cadre du coup sur les cartes, puis l'armure posée sous le coup).
- Bug trouvé et corrigé par le test clavier : la sélection pouvait tomber sur « Historique » et bloquer le combat au clavier.
- L'historique dit aussi **la carte piochée** à la place de chaque carte jouée (« Tu joues Briquet ; tu pioches Flaque ») et le coup plus fort que les PV restants (« force 80, il ne lui restait que 20 PV » ; « déjà K.O. ») : testé.
- Tests : logique 410 ✔ ; E2E complète 160 ✔, 1 échec `a1.spec` A5a (instable connu, 3/3 ✔ relancé seul) ; puis combat, titre, autodiag ✔ après les dernières retouches.
- **QA visuelle** (3 passages de l'inspecteur, lot final `20261211173808-style-css`) : corrigés : bandeau « Défaite… » coupé au bord (bandeau centré), texte qui mordait sur la Cliente, cadre bleu décalé de la carte choisie, fenêtre Historique qui laissait dépasser l'écran, case vide trop petite. **Verdict final KO** pour des points déjà là avant : bulle d'aide du rayon 2 sur le bouton de sortie, cartes de hauteurs inégales selon le nombre d'étiquettes, outils sans image, Bactérie Mortelle = image du steak (produit pourri, voulu), espacement des lettres de la police dans les pastilles.

## Séance 120 suite (Claude) — 11/12/2026 — B1.1 : comprendre le combat

**Retour de l'auteur après B1** (rythme des événements : bon, 1A) : « je comprends rien au système de combat ». Ce qui gêne : on ne sait pas à qui c'est de jouer ; la Pizza Tiède en Armure n'a pas de sens. Ce qui manque : la description des cartes, des bruitages pour savoir ce qui s'est passé.

**Ce qui est jouable et changé maintenant** (choix 1A 2A 3A 4A) :
- **Bannière de tour** en haut, au centre : « À toi ! » (jaune) ou « La Cliente attaque ! » (rouge), qui grossit puis se pose à chaque changement de tour ; « Victoire ! » / « Défaite… » à la fin. Le côté qui joue est encadré, l'autre pâlit.
- **Description de la carte choisie**, sous la main : nom, type, stade, natures, puis l'effet en clair (« Attaque : 45 dégâts à l’adversaire », « Défense : au tour de l’adversaire, pare jusqu'à 30 dégâts d'un coup »…) et, si elle est grisée, **pourquoi** (« une Armure sert seulement au tour de l'adversaire », « tu as commencé par attaquer »…). **Au doigt : un 1er toucher décrit la carte, un 2e la joue** ; souris (survol), clavier et manette : la description suit la carte mise en avant. Une carte grisée se lit mais ne se joue pas. Les natures sont affichées mais ne comptent pas encore (B2).
- **Bruitages** `[TEMP]`, fabriqués par le jeu (aucun fichier, `src/audio/combatSounds.js`) : carte posée, coup d'arme, lancer, soin, armure qui pare, coup encaissé, Passe, mélange, poison, « à toi », « elle attaque », victoire, défaite. Préparés une fois comme les pas ; nouveau réglage ⚙ → Son → « Sons du combat » (0,7).
- **Pizza Tiède : Soin 30** au lieu d'Armure 30 (« on la mange quand même », 2A).
- Logique : `whyNot()` dans `src/core/combat.js` dit pourquoi une carte ne se joue pas (2 tests).
- Choix d'interface de l'agent : une carte grisée peut être mise en avant au clavier ou à la manette (pour la lire), mais la sélection part toujours d'une carte jouable et quitte d'elle-même une carte qui devient injouable.

**Ce qui a été vérifié, et comment** :
- `npm test` : **407 tests verts**, Knip sans alerte (garde-fou des 600 lignes : les recettes des bruitages sont dans leur propre fichier).
- E2E `combat.spec.js` répété 3 fois (15 réussis) : combat entier au clavier ; doigt (1er toucher = description sans rien jouer, 2e = carte jouée, bannière « à toi » puis « elle attaque ») ; une carte grisée explique pourquoi sans rien jouer ; le toucher qui fait défiler ne joue rien ; manette simulée.
- Série E2E complète en local (le changement touche les entrées) : 159 réussis, 75 sautés, 1 échec (`a1.spec.js` « A5a : panier plein… », sans lien avec le combat) ; relancé 2 fois seul avec `combat`, `titre` et `autodiag` : 38 réussis, 0 échec (échec passager sous la charge de la série complète).
- Capture du téléphone regardée : la carte choisie, soulevée et doublement encadrée, mordait sur la phrase « Ton tour… » → marge au-dessus de la main et un seul cadre (jaune).
- Bugs trouvés par ces tests et corrigés avant livraison : au doigt, le 1er toucher jouait la carte (la 1re carte était déjà décrite au départ) ; au clavier et à la manette, la sélection restait sur une carte grisée.
- QA visuelle (`src/style.css` + 4 captures du combat, Cas B) : lot `20261211143134-style-css`, verdict **KO** de l'inspecteur pour le seul défaut déjà connu (bulle d'aide du rayon 2 sur « ↓ RAYON 1 », qui cache aussi les pieds du héros ; noté dans `docs/SUIVI.md`) ; rien dans les captures du combat. Remarque : les outils (Briquet, Ciseaux, Éponge, Pain de glace) n'ont pas d'image (aucun produit lié, voulu en B1).
- **Pas vérifié** : écoute réelle des bruitages (les tests n'entendent rien), vrai téléphone, vraie manette.

## Séance 120 (Claude) — 10–11/12/2026 — Règles du combat d'après *Baten Kaitos*, puis B1 : le premier duel de cartes

**Ce qui est jouable et changé maintenant** :
- **B1 — le duel** (lien `?depart=combat`, ou ⚙ → Départ → « Combat de cartes ») : le héros affronte la **Cliente pressée** au rayon 2 avec le **panier d'essai de 25 cartes** (stades mélangés, sans vieillissement). Main de 4 ; à son tour, **attaquer** (Arme, Lancer) **ou se soigner** (Soin), jusqu'à 3 cartes, chaque carte jouée **aussitôt remplacée** ; ou **Passe** (jeter des cartes, en piocher autant). Au tour de la Cliente, **chaque coup se pare** avec une Armure, ou « Encaisser ». On voit **le nombre de coups** qu'elle prépare (pastilles rouges), pas leur force. **Panier vide** : le tour suivant sert à remélanger (tour perdu). Poison (Bactérie, Sucre Toxique…) : dégâts pendant 3 tours. Victoire ou défaite, puis « Rejouer » / « Recommencer » / « Retour au rayon ».
- **Les événements se montrent un par un** (chiffre qui saute, secousse, phrase), environ 0,7 s chacun ; un toucher, un clic ou l'action les fait défiler d'un coup (sans jouer aussi la carte touchée). Silhouette provisoire `[TEMP]` de la Cliente (papier découpé, en SVG) en attendant un dessin.
- **Règles du combat** (commits `a3755b2` à `2c0dcee`) : référence vérifiée `docs/REFERENCE_BATEN_KAITOS.md` (sources, vrais pourcentages des Prizes, classes, recettes) ; tri validé dans `docs/REGLES_CARTES_COMBAT.md` (1C à 13A, panier = classe 2, natures en 4 paires Chaud ↔ Glacé, Sucré ↔ Salé, Propre ↔ Moisi, Liquide ↔ Sec + 7 libres) ; proposition v4 `docs/COMBAT_PROPOSITION.md` (validée pour B1) ; pilier 3 de `docs/VISION.md` (on voit le nombre de coups et leur couleur).
- **Fichiers** : logique `src/core/combat.js` (tests `tests/unit/combat.test.js`), cartes et ennemi `src/data/combat.json`, écran `src/ui/combat.js`, état `combat` (`src/core/state.js`), simulation `tools/simulate_combat.mjs` (`npm run simulate:combat`, `tools/README.md` §8).

**Chiffres réglés par la simulation** (3 000 combats, joueur automatique simple) : avec la Cliente à 250 PV et ses coups d'origine, **100 % de victoires** sans jamais être en danger (les armures paraient presque tout). Choisi : **400 PV et des coups deux fois plus forts** (cabas 60, coupons 3 × 24, lingette 2 × 36, chariot 90) → 84 % de victoires, 6 tours, le héros finit à 85 PV en moyenne. À recalculer en B2 (faiblesse au Moisi).

**Réglages ajoutés (⚙, groupe « Combat »)** : PV du héros (150), cartes en main (4), cartes jouées par tour (3), PV des ennemis (× 1).

**Ce qui a été vérifié, et comment** :
- `npm test` : **405 tests verts**, Knip sans alerte. Logique du combat : 11 tests (main, sorte fixée par la 1re carte, remplacement immédiat, défense coup par coup, poison 3 tours, Passe, panier vide = tour perdu, victoire et défaite, données du panier).
- E2E `tests/e2e/combat.spec.js` (PC et téléphone simulé, répétés 4 fois car le mélange change à chaque partie : 16/16) : un combat entier au clavier jusqu'au retour au rayon ; doigt (carte jouée et remplacée, parade au toucher) ; le toucher qui fait défiler ne joue pas aussi une carte ; manette simulée (croix et A).
- Bug trouvé et corrigé pendant la séance : sur un bouton, Entrée déclenche le clic natif du bouton, qui ignorait le défilement des événements (le combat restait bloqué au clavier). Preuve : le test clavier échouait (400 appuis sans fin de combat), il passe depuis le correctif.
- Série E2E complète en local (le changement touche la boucle et les entrées) : 157 réussis, 74 sautés, **2 échecs** dans `titre.spec.js` (le nom du nouveau départ contenait « Rayon 2 » et doublait le bouton cherché) → nom raccourci, puis `titre.spec.js`, `autodiag.spec.js`, `departs.spec.js` et `combat.spec.js` relancés : 25 réussis, 9 sautés, 0 échec.
- QA visuelle (`src/style.css` + 3 captures du combat, Cas B) : lot `20261211091712-style-css`, verdict **KO** de l'inspecteur indépendant pour un seul défaut, **déjà là avant** : au début du rayon 2, la bulle d'aide « ZQSD, flèches ou clic pour marcher » cache le nom du panneau de sortie « ↓ RAYON 1 » (capture `jeu_rayon-2.png`). Les changements de `src/style.css` sont seulement ajoutés à la fin et limités à l'écran de combat (`.combat…`, `.card.stage-outil`) ; rien dans les 3 captures du combat. Défaut noté dans `docs/SUIVI.md`. **Livré avec accord explicite de l'auteur (`1A`).**
- **Pas vérifié** : vraie manette, vrai téléphone, ressenti du rythme (0,7 s par événement) ; le panneau du navigateur intégré ne dessinait aucune image (fenêtre non visible) : les captures viennent des tests automatiques.

**Comment tester** :
1. PC : ouvrir le lien `?depart=combat` (ou F2 → Départ → « Combat de cartes »).
2. Toucher ou cliquer les cartes (ou flèches + Entrée) ; « Frapper ! » pour valider moins de 3 cartes ; « Passe » si rien n'est jouable.
3. Au tour de la Cliente, toucher une Armure pour chaque coup, ou « Encaisser ».
4. Téléphone : même lien, au doigt.
5. Changer les PV dans ⚙ → Combat si c'est trop dur ou trop facile.

**Quoi essayer et à quoi faire attention** : est-ce lisible (quelle carte fait quoi) ? Le rythme des événements est-il trop lent ou trop rapide ? Gagner 8 fois sur 10 est-il le bon niveau pour la 1re ennemie ? Garder ses Armures pour la Charge de chariot (90) vaut-il le coup ?

**Décisions mineures prises seul** : silhouette SVG provisoire de la Cliente ; « Retour » (Échap, B) n'annule que la Passe (on ne fuit pas un combat) ; pas de pause pendant le combat (rien n'y avance sans le joueur) ; pas de son nouveau ; les cartes sans image (Glaçons, outils) gardent la place de l'image vide.

**Proposition pour la séance suivante** : B2 — les prix sur l'étiquette (paires, suites) et les natures (faiblesse au Moisi, armure de nature opposée qui pare double), avec la couleur des coups de la Cliente.

## Séance 118 (suite, Claude) — 09–10/12/2026 — Même marche partout, calques Nano Banana 3, carte de l'Acte I

**Ce qui est jouable et changé maintenant** :
- **Même marche dans toutes les directions** (choix 1A de l'auteur) : le héros et la mamie vont aussi vite vers le fond que sur les côtés (`walk.depthFactor` et `mamie.depthFactor` à 1). Contrôles : `tests/unit/data.test.js` et `tests/e2e/cadence.spec.js` (marche réelle dans les 8 directions dans la salle de test, temps limite 60 s). Commits `6365c17`, `3fc9d0a`, `58207a1`, `aef0c27` (déjà en ligne).
- **Docs des outils d'IA** : découpage d'une image en calques avec Nano Banana 3 (`tools/docs-ia/nano-banana.md`) : fond **Auto**, format PNG/JPEG seulement par l'API, citations de la doc.
- **Essai du nouvel accueil** (dossier `C:\Paper Cart - essai-accueil`, branche `essai/nouvel-accueil`, commit `f9b574e`, **pas en ligne**, gardé en parallèle de `main` à la demande de l'auteur) : hall en 4 plans découpés par Nano Banana 3 (ciel, paysage, hall, plante), ciel et plante en parallaxe ; mode « calques » de `tools/build_props.mjs` (rognage à alpha ≥ 16, érosion du liseré clair).
- **Carte de l'Acte I** (nouveau `docs/CARTE.md`, plan à l'échelle `docs/carte-acte1.svg` fabriqué par `npm run carte`) : disposition réaliste portes du dehors → accueil → portiques → allée centrale (caméra en profondeur) → rayons ; 10 rayons visibles dont 4 ouverts ; caisses au bout. Le jeu ne change pas encore.
- **Prompts** (dans `_assets_stock/`, hors Git) : héros v3 (marche sans les mains dans les poches, arrêt puis mains dans les poches et respiration, choix 2C), calques de l'accueil, séparation ciel et nuages en 6 calques.
- **Ménage** : essai « livre animé » (`essai/pop-up-papier`, 14 fichiers jamais commités) supprimé à la demande de l'auteur ; `C:\Paper Cart` (vide) supprimé par l'auteur.

**Décisions de l'auteur** (détail : `docs/CARTE.md`, `docs/HISTOIRE.md`) :
- Accueil en 4:1, à obtenir en prolongeant le hall actuel (1A 2A) ; carte avant toute nouvelle image (1A 2A 3A).
- Hall central, 5 ou 6 lieux à l'Acte I, Vieux Monsieur mort aux huiles du Rayon 1, premier combat au Rayon 2 pour le dernier rouleau, caisses au bout de l'allée avec Kévin, Chad Prot' à Frais & Surgelés.
- Disposition réaliste avec bizarreries justifiées ; **le héros devient papier en passant les portiques, en direct** (remplace « mémoire jusqu'aux portes automatiques » de la séance 34) ; repasser les portiques ne rend pas l'épaisseur (« Article déjà enregistré. » puis « Hein ?! Toujours plat ?… » et un regard vers l'écran).
- Caméra en profondeur dans l'allée centrale ; 10 rayons visibles dont 6 fermés, chacun pour sa raison, à revoir avec le deck de cartes ; certains s'ouvriront à l'Acte II.
- Pas de Scanette, pas de passage : le narrateur arrête le héros (2A).

**Ce qui a été vérifié, et comment** :
- `npm test` : 44 fichiers, **394 tests verts**, Knip sans alerte (le nouvel outil `tools/carte.mjs` déclaré par le script `carte`).
- `npm run build` : OK.
- E2E `titre.spec.js` + `autodiag.spec.js` (`--reporter=dot`) : **13 réussis, 3 sautés, 0 échec**. Avant l'envoi de `aef0c27` : `mamie`, `cadence`, `titre`, `autodiag` : 26 réussis.
- Plan de la carte : rendu vérifié dans le navigateur. Essai de l'accueil : QA visuelle `20261209202839-accueil-ciel` OK.
- **Non vérifié** : rien de jouable n'a changé depuis `aef0c27` ; l'essai de l'accueil n'est pas en ligne.

**Comment voir** : ouvrir `docs/CARTE.md` (le plan s'affiche) ; pour l'essai de l'accueil, lancer le serveur dans `C:\Paper Cart - essai-accueil`.

**Décisions mineures prises seul** : la caméra des rayons et des autres lieux continue de suivre de gauche à droite ; noms et raisons des 6 rayons fermés [TEMP].

**À préparer par l'auteur** : sauvegarde hors PC de `_assets_stock/` (nouveaux prompts et calques de l'accueil).

**Proposition pour la séance suivante** : essai de la **caméra en profondeur** dans `essai-accueil`, sur une allée en formes grises (plan à valider avant de coder).

**Serveur local & jeu en ligne** : PC `http://localhost:5173/` · Smartphone Wi-Fi `http://10.155.181.201:5173/` · En ligne : lien du commit poussé en fin de séance.

## Séance 118 — 08–09/12/2026 — Interaction et discussions avec la Mamie dans le Rayon 1 (validée)

**Ce qui est jouable et changé maintenant** :
- **Discussion complète avec la mamie du Rayon 1 (choix 1A, 2A, 3A — validée par l'auteur)** :
  - **Déclenchement aux 3 modes d'entrée** : bouton HUD « Parler » (clavier `Entrée`/`Espace`, manette `A`, bouton tactile ≥ 44 px CSS) dès que le héros est à portée (`mamie.talkRange = 210 px`), sans jamais gêner le scan quand un produit est à portée, plus **double toucher / double clic sur la mamie** pour s'approcher automatiquement et lancer la conversation (`src/core/mamieTalk.js`, `src/game/mamie.js`, `src/main.js`).
  - **Comportement cohérent pendant la parole** : la mamie passe en mode `'talk'` (`src/core/wanderer.js`), s'arrête net de flâner et se tourne vers le héros avec son retournement en feuille de papier ; sa bulle (`.hero-bubble.mamie`, bordure ocre `#b86a3a`) s'affiche au-dessus de sa tête (`src/game/voices.js`, `src/ui/narrator.js`, `src/style.css`, une seule voix à la fois), ses répliques s'inscrivent dans `Pause › Dialogues` sous « Mamie » (`src/ui/journal.js`), puis elle attend un court battement et reprend sa promenade.
  - **Écriture `[TEMP]` fidèle au lore (sans 4ᵉ mur)** : 1ʳᵉ rencontre avec 2 choix de réponse (mari perdu sous l'arche vers le Rayon 2, flou temporel, pluie dehors vs soleil sous les verrières), suivie d'une **réaction unique du haut-parleur** (`mamie_bavardage` dans `src/data/narrator.json`, choix 2A) ; puis remarques variées (produits qui brillent, clin d'œil discret à son mari et à l'Huile Soleil, profil mince du héros, nuages qui tournent en rond) dans `src/data/characters/mamie.json`.
  - **Compatibilité chariot (choix 3A)** : on peut lui parler directement sans lâcher le chariot (`R`/`X`/double toucher chariot restent dédiés au chariot) et elle glisse sa remarque dédiée au chariot dès la 2ᵉ discussion.
  - **Documentation** : fiche de la Mamie du Rayon 1 ajoutée à `docs/PERSONNAGES.md` (en lien avec « Le Vieux Monsieur »).

- **Ce qui a été vérifié, et comment** :
  - **Tests unitaires + Knip** (`npm test`) : **44 fichiers, 392 tests verts** (dont nouveaux tests `tests/unit/mamieTalk.test.js`, `tests/unit/wanderer.test.js`, `tests/unit/data.test.js` + `tests/unit/prompt-docs-gate.test.js`).
  - **Construction** (`npm run build`) : OK.
  - **E2E locaux PC + téléphone simulé (`--reporter=dot`)** :
    - `mamie.spec.js` : **11 réussis, 5 sautés, 0 échec** (clavier + choix + réaction haut-parleur + journal + reprise promenade ; chariot poussé ; bouton « Parler » ≥ 44 px et choix au doigt sur téléphone simulé).
    - `a8.spec.js`, `comptages.spec.js`, `titre.spec.js`, `autodiag.spec.js` : **verts**, 0 erreur console ; comptages `rayon-essai` inchangés (`125/125` nœuds, `79/80` sprites visibles, `131/160` images, `30,27/40 Mpx`, `0` créé/canvas/DOM/pixelRead/renderTexture en jeu).
  - **QA visuelle** : lot `20261209111940-style-css` sur `src/style.css` (`Statut auto : OK`, 0 erreur console). `visual-inspector` a rendu `VERDICT: KO` uniquement sur des éléments préexistants hors séance (`jeu_rayon-2.png` : pilule `.hint` initiale recouvrant « ↓ RAYON 1 » avant le 1ᵉʳ mouvement ; `jeu_accueil.png` : raccord bord droit du premier plan plantes) ; **livré avec validation explicite de l'auteur** (« 1 : je valide la séance 118 »).
  - **Essai réel** : validé par l'auteur après essai local ; reste à confirmer à l'occasion sur vraie manette.
  - **Preuve du bug corrigé (anti-faux-clic bulle à choix sur téléphone)** : un toucher sur `.hero-bubble` pour finir l'écriture rendait `.hero-choices.ready` cliquable sous le doigt et activait le choix 1 dans le même tap (3/5 sur `mamie.spec.js --project=telephone --repeat-each=5`). Corrigé dans `src/ui/narrator.js` (`armedChoice` vérifie que le `pointerdown` a commencé sur le bouton) → **5/5 verts** ; Leçon ajoutée dans `docs/ARCHITECTURE.md` §15.
  - **CI GitHub Actions** : contrôlée après push sur `main`.

- **Comment tester (PC et téléphone)** :
  1. Ouvrir `http://localhost:5173/?lieu=rayon-essai` (PC) ou `http://10.155.181.201:5173/?lieu=rayon-essai` (smartphone Wi-Fi).
  2. Approcher de la mamie (`ZQSD`/flèches, stick ou toucher) et appuyer sur `Entrée`/`A`/bouton « Parler » (ou double toucher/double clic sur elle).
  3. Répondre à l'un des 2 choix de la 1ʳᵉ rencontre, fermer sa réponse et écouter l'annonce unique du haut-parleur qui suit (puis vérifier `Pause › Dialogues`).
  4. Lui reparler 3-4 fois pour parcourir ses remarques variées, puis tester avec le chariot (`/?depart=chariot`) sans le lâcher.

- **Réglages ajoutés dans ⚙ (`Personnage`)** : `mamie.talkRange` (`210 px`, portée pour lui parler, documenté dans `src/data/aide-reglages.json`).
- **Décisions mineures prises seul** :
  - Portée en profondeur réglée à `0,72 × talkRange` (`~151 px`) pour pouvoir parler confortablement devant l'étagère du fond sans entrer dans la zone `minDepth = 150` du scan.
  - `sayDirect` enrichi d'un paramètre `timed` (`false` pour la mamie) afin de laisser un temps de lecture proportionnel à ses phrases sans accélérer la frappe, tout en restant passable d'un clic / `Entrée` / `Tab`.
  - Réaction du haut-parleur câblée nativement via `follows: "@mamie"` dans `src/data/narrator.json` (0 logique ad hoc ajoutée).
- **Note de relais Git** : ce commit embarque uniquement les fichiers de la séance 118 (+ `"measure:gait"` dans `package.json` et `FFMPEG`/`FFPROBE` dans `tools/measure_gait.mjs` pour que Knip passe en CI sur le commit amont `4b80a37` de Claude). Les fichiers non commités du garde-fou des prompts de Claude (`tools/prompt_docs_gate.mjs`, `tools/docs-ia/`, `.agents/hooks/garde-prompts.mjs`, `.claude/hooks/garde-prompts.mjs`, `tests/unit/prompt-docs-gate.test.js`) ont été laissés intacts dans l'arbre de travail.
- **Proposition pour la séance suivante** : tester Nano Banana 3 (décomposition en calques PNG RGBA + bande avant parallaxe) pour préparer le vrai décor du Rayon 2 « Entretien & Papier ».
- **Serveur local & jeu en ligne** : PC `http://localhost:5173/?lieu=rayon-essai` · Smartphone Wi-Fi `http://10.155.181.201:5173/?lieu=rayon-essai` · En ligne : lien du commit poussé en fin de séance (`https://sidjel.github.io/paper-cart/?v=<commit>`).

## Séance 117 — 07–08/12/2026 — Chariot 8 directions en feuille de papier 2.5D, ombre, icône HUD et apparition variée de la mamie

**Ce qui est jouable et changé maintenant** :
- **Nouveau chariot 8 directions (choix 1A, 2A, 3A)** : `public/art/placeholder/chariot-vide.svg` est remplacé par la planche 4×2 en style papier à liseré blanc (`public/art/objets/chariot-sheet.webp`, `1216×608`, 8 vues `E, S, W, N, SE, SW, NE, NW` alignées au sol) et son icône 3/4 (`public/art/objets/chariot.webp`, `277×303`) utilisée dans `src/data/objects.json` **et** sur le bouton HUD bas-gauche dès que le joueur obtient le chariot (`src/ui/cards.js`). Le héros garde sa marche actuelle collée derrière la poignée (0 image ajoutée).
- **Retournement feuille de papier 2.5D + ombre au sol (demande de l'auteur + choix 2A)** : le chariot se retourne comme le héros et la mamie (`src/core/paperTurn.js` + `src/scene/sheetTurn.js`, torsion/reflet/chant/ombre portée sous WebGL hors `Léger`, repli amincissement en `Léger`/Canvas, instantané si « réduire les animations ») et projette la même ombre douce + contact au sol (`createGroundShadow`, 0 nouvelle texture).
- **Empreinte papier fine dans les couloirs étroits (correctif sur retour 1B de l'auteur)** : le chariot ne bloque plus à l'entrée du couloir derrière les présentoirs bleus (`106 px` de profondeur) grâce à une butée fine en profondeur (`depthOffset: 42`, `depthFront: 10`, `front: 35`) et un glissement sur l'axe libre en diagonale (`src/core/chariot.js`). Leçon ajoutée dans `docs/ARCHITECTURE.md` §15.
- **Ancien chariot gris supprimé du Rayon 1 (choix 4C)** : image `chariot.svg`, objet et obstacle `Chariot abandonné` retirés de `src/data/places/rayon-essai.json`.
- **Apparition variée de la mamie dans le Rayon 1 (demande de l'auteur)** : à chaque entrée dans le Rayon 1 (depuis l'accueil ou en revenant du Rayon 2 par l'arche), la mamie apparaît à un endroit praticable différent, loin de la porte d'arrivée du héros (≥ 350 px) et jamais deux fois au même endroit (`src/core/wanderer.js`, `src/game/mamie.js`) ; `pauseLine.x` resserré (`[820, 1580]`, `[2570, 3380]`) pour éviter les piliers beiges.
- **Ressources hors Git (`_assets_stock/`)** : script reproductible `_assets_stock/chariot-v2/build_chariot.mjs` et planche de contrôle `_assets_stock/chariot-v2/align_check.png`. `CREDITS.md` mis à jour.

- **Ce qui a été vérifié, et comment** :
  - **Tests unitaires + Knip** (`npm test`) : **42 fichiers, 378 tests verts** (dont nouveaux tests du retournement papier et du couloir `106 px` dans `tests/unit/chariot.test.js`, et de l'apparition variée dans `tests/unit/wanderer.test.js`).
  - **Preuve du bug corrigé (passage derrière les présentoirs bleus)** : avant correction, la butée en profondeur (`123 px > 106 px`) empêchait d'entrer derrière les présentoirs bleus ; après correction (`52 px`), prouvé par test unitaire (`chariot.test.js`), test E2E clavier (`a8.spec.js`), essais au toucher simple (téléphone simulé) et clic/doigt maintenu + capture derrière le présentoir vitré.
  - **Construction** (`npm run build`) : OK.
  - **E2E locaux PC + téléphone simulé + WebGL (`--reporter=dot`)** :
    - `a8.spec.js` + `mamie.spec.js` + `webgl.spec.js` (vrai WebGL NVIDIA GTX 970, dont retournement papier 2.5D du chariot et retour accueil/rayon-2 pour la mamie) : tous verts, 0 erreur console.
    - `comptages.spec.js` : **9 réussis, 9 sautés, 0 échec**, 0 fuite mémoire après 5 allers-retours (`rayon-essai` : `125/125` nœuds après relèvement `123 → 125` avec accord 2A, `79/80` sprites visibles, `131/160` images, `30,27/40 Mpx` ; `accueil` : `78/82` nœuds, `37,83/40 Mpx` ; `rayon-2` : `59/75` nœuds, `19,38/40 Mpx`).
    - `titre.spec.js` + `autodiag.spec.js` : **13 réussis, 3 sautés, 0 échec**.
  - **QA visuelle** : contrôles techniques automatiques **OK** (`chariot-sheet.webp` : escalier `0,2 %`, liseré `3,8 %`, `0` îlot, `0` trou ; `chariot.webp` : escalier `0,2 %`, liseré `1,6 %`, `0` îlot, `0` trou). Lots `20261207212301-chariot-sheet` et `20261208085728-rayon-essai-json` inspectés par `visual-inspector` (`KO` sur le style de la planche source et sur des décors préexistants hors séance) et **livrés avec accord explicite de l'auteur (`1A`)**.
  - **Reste à vérifier par l'auteur** : essai sur vraie manette et smartphone réel (passage derrière les présentoirs bleus, retournement 2.5D et apparition variée de la mamie en ligne).

- **Comment tester (PC et téléphone)** :
  1. Ouvrir `http://localhost:5173/?depart=chariot` (PC) ou `http://192.168.74.201:5173/?depart=chariot` (smartphone Wi-Fi).
  2. Pousser le chariot dans les 8 directions et faire des demi-tours : observer les 8 vues, l'effet feuille de papier 2.5D, l'ombre au sol et la nouvelle icône en bas à gauche.
  3. Passer dans le couloir derrière les présentoirs bleus (clavier, doigt simple/maintenu, manette).
  4. Faire un aller-retour vers l'accueil (`←`) et vers le Rayon 2 (`↑`) : vérifier que la mamie apparaît à un autre endroit à chaque retour.

- **Réglages ajoutés ou modifiés dans ⚙ (`Chariot`)** :
  - `chariot.depthOffset` (`42 px`, distance en profondeur face/dos) ;
  - `chariot.depthFront` (`10 px`, épaisseur avant en profondeur) ;
  - `chariot.front` (`95 → 35 px`, butée avant en largeur).
- **Décisions mineures prises seul** :
  - `tests/unit/pathfinding.test.js` et `tests/unit/scene.test.js` mis à jour pour cibler le 2ᵉ présentoir (`x = 2800`) au lieu de l'ancien chariot abandonné retiré (`x = 1417`).
  - `public/art/placeholder/chariot-vide.svg` conservé dans `placeholder/` (comme `hotesse.svg` et `chariot.svg`) pour ne pas casser les références historiques de `docs/JOURNAL.md` vérifiées par `tests/unit/regles.test.js`.
- **Ce que l'auteur doit préparer pour la suite** : penser à rafraîchir la sauvegarde hors PC d'`_assets_stock/` (`_assets_stock/chariot-v2/`). Aucune nouvelle image requise tout de suite si on poursuit sur les mécaniques du chariot.
- **Proposition pour la séance suivante (séance 118)** : continuer la refonte du chariot (gameplay A8 : tas de produits qui se remplit dans le chariot ou monter sur le chariot, ou bien préparer le vrai décor du Rayon 2 « Entretien & Papier »).
- **Serveur local & jeu en ligne** : PC `http://localhost:5173/?depart=chariot` · Smartphone Wi-Fi `http://192.168.74.201:5173/?depart=chariot` · En ligne : lien du commit poussé en fin de séance (`https://sidjel.github.io/paper-cart/?v=<commit>`).

## Séance 116 — 07/12/2026 — Rayon 1 « Les indispensables » garni et validé ; rayon 2 vidé des produits provisoires

**Ce qui est jouable et changé maintenant** :
- **Rayon 1 — « Les indispensables » (moitié droite, `a4486cc`, validé par l'auteur)** : le rayon de droite est entièrement garni dans le même style papier/origami mat que « Les essentiels » (`public/art/rayon-essai/rayon-fond.webp`, 12 blocs uniques bien serrés, 4 par tablette, zéro doublon, Huile Soleil v1). 5 nouveaux produits sont scannables hors des présentoirs (`Pâtes Zigzag`, `Riz Nuage`, `Café Réveil`, `Sucre Doux`, `Huile Soleil`), chacun avec son reflet animé aligné au pixel (`reflet-*.webp`), ses étincelles qui s'éteignent au scan et sa vignette dans le Panier (`public/art/produits/*.webp`).
- **Rayon 2 nettoyé (ce commit)** : les 4 produits scannables provisoires (`pile`, `plante`, `oeufs`, `biere`) sont retirés de `src/data/places/rayon-2.json` à la demande de l'auteur. Seul le carton ouvrable sous l'arche centrale avec son rouleau de papier toilette reste en place, en attendant le vrai décor « Entretien & Papier ».
- **Ressources archivées hors Git (`_assets_stock/`)** : 4 planches ChatGPT v3 transparentes de « Les indispensables » + script reproductible (`_assets_stock/rayon1-vide/indispensables-v3/` et `maitre/integrer_indispensables_v3.mjs`), et la nouvelle planche 8 vues du chariot en style papier à liseré blanc fournie par l'auteur (`_assets_stock/chariot-8vues-v2.png`).

- **Ce qui a été vérifié, et comment** :
  - **Livraison « Les indispensables » (`a4486cc`)** : QA visuelle `rayon-fond.webp` (`VERDICT: OK`, 0 pixel modifié hors zone `2388,370,1212,340`) ; les 5 vignettes Panier et 5 reflets ont reçu un `VERDICT: KO` sur les bords découpés dans une rangée mais ont été livrés en l'état avec accord explicite de l'auteur (`1A`) ; `tests/e2e/comptages-limites.json` relevé avec accord de l'auteur (`2A` : `stageNodes 103 → 123`, `visibleSprites 55 → 80`, budgets fixes `134/160` images et `29,77/40 Mpx` inchangés) ; `npm test` (372 tests + Knip), `npm run build`, E2E locaux PC (`comptages`, `titre`, `autodiag`, `a1`, `a7`, `a8`), et CI GitHub Actions verte (run `47876760618`, tests + déploiement Pages). **Validé par l'auteur après essai.**
  - **Retrait des produits du rayon 2 (commit de fin de séance)** : QA visuelle sur `src/data/places/rayon-2.json` avec captures en jeu (`jeu_rayon-2.png`, `en-jeu-rayon2.png`, 0 produit, carton intact, 0 erreur console) → `visual-inspector` **`VERDICT: OK`** attesté ; `npm test` (42 fichiers, 372 tests + Knip OK), `npm run build` OK ; E2E locaux PC (`a7`, `carton`, `comptages`, `titre`, `autodiag`, `--reporter=dot`) : **20 réussis, 5 sautés, 0 échec** (`rayon-2` mesuré à `56` nœuds, `15` sprites visibles, `119` images, `18,82 Mpx`, `0` créé en jeu) ; CI complète sur le commit poussé.
  - **Reste à vérifier par l'auteur** : passage rapide dans le rayon 2 sur PC/téléphone réel pour confirmer que les étagères vides et le carton ouvrable sont propres ; essai manette sur les 5 nouveaux produits du rayon 1.

- **Comment tester (PC et téléphone)** :
  1. Ouvrir `http://localhost:5173/?lieu=rayon-essai` (PC) ou `http://192.168.74.201:5173/?lieu=rayon-essai` (smartphone Wi-Fi).
  2. Aller vers la droite dans « Les indispensables » (flèches / ZQSD ou doigt) et scanner les 5 produits (`Entrée` ou toucher le produit / bouton Scanner).
  3. Ouvrir le Panier (`I` ou icône) pour vérifier les 5 nouvelles cartes.
  4. Passer sous l'arche centrale vers le Rayon 2 (`↑`) : vérifier qu'aucun produit flottant ne reste sur les étagères et que le carton ouvrable sous l'arche fonctionne toujours (maintenir `Entrée` / bouton « Ouvrir »).

- **Réglages ajoutés ou modifiés** : aucun.
- **Décisions mineures prises seul** :
  - `tests/e2e/a1.spec.js` mis à jour pour attendre 10 produits à étincelles dans le rayon 1 au lieu de 5.
  - `tests/e2e/a7.spec.js` : le test d'échange d'une carte venue du rayon 2 est temporairement mis en attente (`test.skip`) tant que le rayon 2 n'a plus de produit scannable (la logique d'échange entre lieux reste couverte par `tests/unit/world.test.js`), et remplacé par un test vérifiant que le rayon 2 a 0 produit scannable.
- **Ce que l'auteur doit préparer pour la suite** : aucune nouvelle image nécessaire tout de suite pour remplacer `chariot-vide.svg` (`_assets_stock/chariot-8vues-v2.png` suffit). Pense à rafraîchir ta sauvegarde hors PC du dossier `_assets_stock/` (nouvelles planches indispensables v3 et chariot v2).
- **Proposition pour la séance suivante (séance 117)** : remplacer `public/art/placeholder/chariot-vide.svg` par la nouvelle planche 8 vues `_assets_stock/chariot-8vues-v2.png` (détourage, calibration de taille/point d'appui, intégration en 2 ou 8 directions selon le choix de l'auteur, QA visuelle).
- **Serveur local & jeu en ligne** : PC `http://localhost:5173/?lieu=rayon-essai` · Smartphone Wi-Fi `http://192.168.74.201:5173/?lieu=rayon-essai` · En ligne : `https://sidjel.github.io/paper-cart/?v=a4486cc` (et le commit de fin de séance ci-dessous).

## Séance 115 — 06–07/12/2026 — Décor du rayon 1 réparé, contrôle visuel des images avant livraison (rattrapage du relais)

> Rapport écrit après coup par Claude Code (07/12/2026), d'après `git log 2998b22..HEAD`, les Leçons de `docs/ARCHITECTURE.md` §15 et `docs/SUIVI.md`. Les commits `6776b6d` → `eaaa23c` ne disent pas quel agent les a faits ; aucun rapport n'avait été écrit (relais oublié).

**Ce que le joueur voit de nouveau** : le haut du rayon 1 est propre. Les lampes du plafond ne sont plus coupées par le pilier, la 3ᵉ lampe n'est plus déchiquetée, les verrières sont entières et sans escalier ni restes de ciel sur leurs bords. La bannière « ↑ Épiceries » a retrouvé ses lettres et sa flèche rouge ; le bandeau bleu et la tablette du bas n'ont plus de marche. Les haut-parleurs sont recentrés sous le nouveau plafond. Rien d'autre ne change dans le jeu.

- **Décor du rayon 1, plafond** (`c4a5070`) : plafond, lampes et verrières reconstruits depuis la version V2 HD (l'arche avait été décalée de 140 px par Nano Banana et le plafond collé sans suivre) ; haut-parleurs déplacés (`x` 1300/1980/2470/3340 → 1227/1840/2330/3305). Leçon §15 (3 essais de copie de lampes par script refusés).
- **Décor du rayon 1, contours** (`8b585a0`, **validé par l'auteur**) : 4 verrières et arche nettoyées (escalier `45,4 % → 0 %`, liseré `49,8 % → 11,0 %`, trous `102 → 0`), bannière, pilier gauche, bandeau bleu et tablette réparés ; 1ᵉʳ usage réel de la QA visuelle (Cas A). Leçon §15.
- **Produits peints** (`f8a6ad8`) : les sprites cachés des produits peints dans le décor ne sont plus montés dans la scène (nœuds du rayon 1 `103 → 98`) ; doublon `drawShadows` retiré.
- **Test CI `webgl.spec.js:149`** (`8d174c0`) : échec intermittent expliqué par calcul (≥ 25 images à 2–4 i/s sous SwiftShader), délai relevé `10 s → 30 s`. Leçon §15.
- **QA visuelle commune, Neon et Claude** :
  - étape 1 (`6776b6d`) : `tools/qa_visuelle_check.mjs` (en-têtes, taille ≤ 4 096 px, transparence, contours) et `tools/qa_visuelle_pack.mjs` (planches zoomées au plus proche voisin) ;
  - étape 2 (`df98616`, `372d4fd`, `50d0a01`) : procédure `.agents/skills/qa-visuelle/SKILL.md`, inspecteur `visual-inspector` en lecture seule (Antigravity et Claude), option `--aveugle` ;
  - étape 3 (`b199652`, `3dba38a`) : barrière Git (`tools/qa_visuelle_gate.mjs`) qui refuse un commit d'image sans inspection liée à son empreinte, demande l'accord de l'auteur sur un KO, et empêche l'agent d'écrire lui-même l'attestation ;
  - étape 4 (`eaaa23c`) : contrôle des images (`--ci`) dans la CI GitHub Actions ;
  - correctif (`2f5cb49`, Claude Code) : le hook ne recevait jamais le verdict (Claude Code n'envoie pas `last_assistant_message`, l'inspecteur répond par `SubagentHandback`) → il lit le compte rendu en repli ; **un KO sur une version d'image bloque même si une inspection plus récente dit OK** (décision de l'auteur) ; « - aucun » accepté.
- **Essai refusé** : « Les indispensables » par rangées posées par script (pas assez papier ni origami, trop répétitif). Fichiers non commités laissés tels quels (détail : `docs/SUIVI.md`).
- **Règle ajoutée** (choix 1A de l'auteur) : `GEMINI.md`, « Une séance », points 1 et 4 : vérifier au début que le dernier rapport couvre les derniers commits ; proposer un message de relais avant tout changement de session ou d'agent.
- **Vérifié** : CI verte sur chaque commit poussé (`6776b6d`, `f8a6ad8`, `df98616`, `372d4fd`, `8d174c0`, `8b585a0`, `b199652`, `eaaa23c`, `2f5cb49`) ; `50d0a01` rouge (le test `webgl` ci-dessus, corrigé au commit suivant) ; `3dba38a` annulé (remplacé par `eaaa23c`). Pour `2f5cb49` : 3 tests passés du rouge au vert, `npm test` 369, construction, E2E de fumée `titre` + `autodiag` 13 réussis (3 sautés) ; essai réel : la 2ᵉ inspection de `cafe.webp` a bien écrit l'attestation (journal `.qa-visuelle/hook-subagentstop.log`). Ce rapport (documents seulement, aucun code du jeu) : `npm test` 369 réussis, CI du commit de fin de séance. **Non vérifié ici** : décor réparé sur le PC et le téléphone de l'auteur (le décor a été validé par l'auteur).
- **À surveiller** : les deux inspections de `cafe.webp` (image inchangée) ont donné KO puis OK ; la nouvelle règle de la barrière couvre ce cas. Les lignes « Remarques » écrites après `DEFAUTS:` sont comptées comme des défauts (sans effet sur la barrière).
- **Proposition pour la séance suivante** : « Les indispensables » avec le prompt `_assets_stock/rayon1-vide/prompt_chatgpt_indispensables_rangees_v2.md`, image de l'auteur puis QA visuelle.

## Séance 114 — 04/12/2026 — Un vrai magasin : le rayon 1 rangé en « Petit-déjeuner & Épicerie » (Claude Code)

**Ce que le joueur voit de nouveau** : le rayon 1 n'est plus un fourre-tout. On n'y scanne que des produits de petit-déjeuner et d'épicerie : banane, lait, céréales, baguette, bière, et sur les présentoirs pomme, chocolat et œufs. La fleur en pot reste sur le présentoir n°2, seule touche incongrue voulue. Les œufs ne flottent plus au-dessus du chariot abandonné : ils sont dans un casier du présentoir n°2. Les produits frais (pizza, steak, glace, fromage) ont disparu des rayons 1 et 2 ; ils reviendront dans un futur rayon Frais & Surgelés.

- **Choix de l'auteur** : carton validé (« C validé ») avec la hauteur du rouleau gardée (1A) ; logique des rayons : 1A (un vrai magasin rangé, quelques touches étranges voulues), 2A (les produits encore vivants se reconnaissent à un reflet), 3A (rayon 1 « Petit-déjeuner & Épicerie »), 4A (frais retirés, futur rayon Frais & Surgelés), 5B (étagères pleines faites de produits « morts » en jeu, pour ne pas redessiner le décor à chaque nouveau produit) ; puis 1A (une image par rangée, fabriquée par l'outil), 2A (mort = la même image, terne et un peu grise), 3A (petite étincelle toutes les 2 ou 3 s), 4A (commencer par ranger le rayon 1). Détail : `docs/GAME_DESIGN.md`, « La logique des rayons ».
- **Ce que disait la documentation** : aucune règle validée sur le contenu des rayons, seulement des noms provisoires et la stase (✅) ; c'est maintenant écrit.
- **Décisions mineures** : la pile et la plante quittent le rayon 1 (elles sont déjà au rayon 2, « Entretien & Bric-à-brac ») ; les œufs restent aussi au rayon 2 jusqu'au rangement de ce rayon (étape ④). Les panneaux peints du décor (« Les essentiels », « Les indispensables », « Épiceries ») sont dans l'image : à refaire avec le décor définitif.
- **Tests** : `npm test` (vitest 344 + knip) OK, construction OK. E2E des parties touchées : a1, a7, a8, comptages, titre, diagnostic auto, départs, carton : 104 réussis, 2 échecs au 1ᵉʳ passage (le test « œufs dans le chariot, de profil », devenu « œufs du présentoir » : le héros va d'abord au présentoir, puis le scanne de face), relancé : 2 réussis. Le test de l'échange de carte (a7) vise maintenant la bière (x 2640) au lieu du steak. Le scan de profil (produit posé de côté) n'a plus de produit dans le jeu pour l'essayer en E2E. Captures vérifiées (œufs dans le casier, aucune erreur console). **Non vérifié** : PC et téléphone de l'auteur.
- **Prochaine étape** : ② l'outil des rangées mortes, essayé sur une tablette du rayon 1.

### Suite — version « ternes » supprimée ; « Les indispensables » en cours (choix 1B 2A)

**Ce que le joueur voit de nouveau** : rien ne change à l'écran, le rayon 1 est en couleur comme avant. Le réglage « Rayon 1 : produits du décor » a disparu de ⚙.

- **Choix de l'auteur** :
  - 2A : supprimer la version « ternes ». Retirés : le réglage, le code qui choisissait entre deux versions d'un lieu, les 5 images `vrai-*.webp` et l'ancien fond. Le fond en couleur s'appelle maintenant `rayon-fond.webp`.
  - 1B : la garniture de « Les indispensables » est refusée (produits trop grands, défauts visibles de mon recalage). L'auteur refait l'image, avec un prompt adapté.
- **Ce qui a été appris** : ChatGPT a déplacé les tablettes aux deux essais (de 9 à 45 px). Les tablettes de « Les indispensables » sont plus rapprochées que celles de « Les essentiels » (125 px d'espace au lieu de 160) : copier la taille des produits de « Les essentiels » les rend trop grands. Le prompt donne maintenant la taille par rapport à l'espace entre deux tablettes.
- **Tests** : `npm test` (347) OK, construction OK, série E2E complète : 145 réussis.

### Suite — « en couleur » par défaut, les 5 produits de « Les indispensables » (choix 1A 2A)

**Ce que le joueur voit de nouveau** : en lançant le jeu, « Les essentiels » est en couleur ; les 5 vrais produits brillent par vagues avec leur tourbillon d'étoiles, qui s'éteint au scan. « Ternes » reste au choix dans ⚙.

- **Choix de l'auteur** :
  - 1A : « Les indispensables » reçoit 5 produits d'épicerie inventés (pâtes, riz, huile, café, sucre). `docs/GAME_DESIGN.md` n'en prévoyait aucun pour ce rayon.
  - 2A : « en couleur » par défaut, avec son accord pour relever les limites d'affichage.
  - Pas de fusions ni de cartes de la réserve pour l'instant. L'ordre voulu : rayons, puis chariot, puis combat.
- **Limites d'affichage du rayon 1** : 86 → 103 nœuds, 44 → 55 images visibles (mesurés). Les traînées des « filaments » ne sont plus préparées qu'avec cette forme : 243 nœuds avant ce correctif. Changer de forme dans ⚙ recharge le rayon.
- **Tests** : `npm test` (347) OK, construction OK, série E2E complète : 145 réussis. 4 tests supposaient le décor « ternes » (positions du lait et de la bière, nom de l'image du fond, produits visibles) : mis à jour.

### Suite — 2ᵉ version du rayon 1, « en couleur », au choix dans ⚙ (choix 1A)

**Ce que le joueur peut voir de nouveau** : dans ⚙, groupe « Décor », « Rayon 1 : produits du décor » propose « En couleur ». Tout « Les essentiels » est alors en couleur, avec des produits environ un quart plus petits (2ᵉ image ChatGPT Images de l'auteur). Les 5 vrais produits s'éclairent par vagues (reflet) et de petites étoiles blanches et jaune orangé montent en tourbillon sur eux. Une fois scanné, le produit reste tel quel dans le décor : seuls le reflet et les étoiles s'éteignent. Changer de version recharge le rayon, et un produit scanné le reste. La version « ternes » reste celle par défaut, inchangée.

- **Choix de l'auteur, dans l'ordre** :
  - « Taille » 1A : garder l'image, même si les produits ne sont qu'un quart plus petits, pas un tiers (ChatGPT n'a pas suivi).
  - Produits toujours en couleur, pas de double terne après le scan.
  - Plus de lumière autour du produit (essais de halo et de lumière de contour retirés) ni d'image posée dessus : seulement des étoiles sur le produit, plus un reflet qui augmente la couleur par vagues.
  - Étoiles en tourbillon, blanches et jaune orangé.
- **Technique** :
  - Une version de lieu (`place.variants`) remplace des images et des données du lieu (`core/world.js` : `placeVariant`, `restyleShelf`).
  - Les vrais produits de la version en couleur sont « peints » dans le décor (`painted` : aucun Sprite visible, taille du décor pour le scanner).
  - Le reflet est le produit découpé dans le décor (`reflet-*.webp`), en fusion « add » (mode simple, permis partout).
  - Les étoiles sont 2 textures générées une fois au chargement.
  - Tout est préparé au chargement et animé en alpha, position, échelle et rotation. « Réduire les animations » : étoiles fixes, reflet constant.
  - Réglages `decor.*` dans ⚙.
- **Décision mineure** : ChatGPT a remonté la tablette du milieu et celle du bas dans cette image. Les vrais produits de la version en couleur ont donc leurs propres positions ; la version ternes ne change pas.
- **À décider** : mettre la version en couleur par défaut demande de relever la limite d'affichage du rayon 1 (environ 25 images de plus : 4 étoiles et 1 reflet par produit), avec l'accord de l'auteur.
- **Puis** : option « Forme du tourbillon » dans ⚙ (étoiles, filaments en traînée courbe qui suit la spirale, boules d'énergie). **« Les essentiels » validé par l'auteur.** Bug corrigé : changer de version pendant un scan était ignoré ; le rechargement attend maintenant la fin du scan (preuve : le nouveau test E2E échouait, il passe).
- **Tests** : `npm test` 347 OK (dont les versions de lieu), construction OK, série E2E complète : **145 réussis, 0 échec** (nouveau test « Décor en couleur » compris). Vu en jeu dans le navigateur de test : reflet et étoiles, rechargement d'une version à l'autre, aucune erreur console. **Non vérifié** : PC et téléphone de l'auteur.

### Suite — « Les essentiels » garni par ChatGPT, produits ternes et vrais produits découpés (choix 1A 2A 3A 4A)

**Ce que le joueur voit de nouveau** : le demi-rayon « Les essentiels » est garni comme un vrai magasin. En haut, des baguettes debout dans deux panières et des bananes dans des cagettes ; au milieu, des céréales et du lait ; en bas, des bières. Tout est en rangées dans la profondeur, mais ces produits sont ternes, « sans âme ». Les 5 vrais produits à scanner sont pris dans ces rangées, à leur place exacte, avec leurs couleurs franches : on les repère parmi les morts. La vraie banane est verte (4A). Une fois scanné, le produit laisse voir son double terne.

- **Retour de l'auteur** sur la maquette des rangées découpées : mal placées, pas logique. ChatGPT Images garnit donc lui-même les 3 tablettes. Prompt écrit d'après la doc officielle relue : `_assets_stock/rayon1-vide/prompt_chatgpt_essentiels_garnis.md`. L'image en couleur de l'auteur est rendue terne par moi (1A) et remise exactement à sa place dans le décor. L'ancien décor aux tablettes vides est gardé dans `_assets_stock/rayon1-vide/rayon-fond-tablettes-vides.webp`.
- **Jeu** : chaque emplacement de produit peut porter sa propre image, « look » dans les données du lieu (`vrai-banane`, `vrai-lait`…, découpées dans l'image en couleur). Un produit déplacé (chariot, échange de carte) reprend l'image du catalogue. Les produits posés sur la tablette du haut n'ont pas d'ombre (`shadow: false`). La tablette du haut est remontée dans les données (2A).
- **Décision mineure** : les vrais produits sont choisis parmi les exemplaires visibles, loin du présentoir n°1 (x 1000–1690), qui cachait la baguette.
- **Tests** : `npm test` OK, construction OK. Série E2E complète : 143 réussis, 1 échec (« Passer »), même cause que A4. La banane est plus loin : en y arrivant, les pensées d'accueil du héros passent encore, et Entrée les fait avancer au lieu de scanner (le jeu se comporte bien, vérifié pas à pas). Les tests A4 et « Passer » appuient maintenant sur Entrée jusqu'à ce que le scan parte. Relancés : A4 6/6, « Passer » + titre + diagnostic auto 32/32. **Non vérifié** : PC et téléphone de l'auteur.
- **En parallèle (demande de l'auteur)** : une 2ᵉ version, produits **en couleur** et **un tiers plus petits** (une boîte de céréales faisait la moitié du héros), les vrais produits entourés d'un effet d'énergie lumineux. Prompt : `_assets_stock/rayon1-vide/prompt_chatgpt_essentiels_v2_couleur.md`. Image reçue, à intégrer avec un choix dans ⚙ (ternes / en couleur) ; la version ternes reste telle quelle.

### Suite — le décor du rayon 1 aux tablettes vides (choix 1A 2A)
- **Ressenti nouveau** : le rayon 1 n'a plus de produits peints dans le décor ; les tablettes sont vides et propres, le carrelage est régulier et file vers l'arche. Seuls restent les vrais produits (banane, lait, céréales, baguette, bière), qui attendent leurs rangées « mortes ».
- **Image** : 2ᵉ essai Nano Banana 2.1 de l'auteur (4:1, 2000 × 496, `_assets_stock/rayon1-vide/rayon1-vide-nano-v2.jpg`), agrandie ×4 avec Real-ESRGAN (`realesrgan-x4plus-anime`), remise à 3600 × 900 ; la bande du plafond (180 px du haut, que Nano Banana n'avait pas) est reprise de l'ancien décor. Nano Banana a décalé l'arche et ses piliers de **140 px vers la gauche** (même taille) : la partie centrale du plafond est décalée avec eux, le petit vide à droite est comblé par l'étirement du plafond voisin, et la lampe ajoutée par Nano Banana reçoit le haut et le fil d'une lampe existante. Ouverture de l'arche rendue transparente d'après le gris uni.
- **Jeu (1A)** : c'est le jeu qui suit l'arche : zone de marche sous l'arche x 1855–2205 (au lieu de 1995–2345), passage vers le rayon 2 et point d'arrivée au retour (x 2030), parcours du diagnostic. Le rayon 2 ne change pas : on arrive toujours au milieu du passage d'en face (le test le vérifie ainsi, chaque lieu ayant ses propres x).
- **Tests** : `npm test` (345 tests, knip), construction, série E2E complète (lieux et zone de marche modifiés) ; tests adaptés : a7, empreinte, chemin, lieux. Vu en jeu (navigateur du PC, grille F6) : héros sous l'arche au retour du rayon 2, produits posés sur les tablettes. Non vérifié : téléphone réel.
- **Prochaine étape (2A)** : les 3 produits « vue de rayon » (prompt Nano Banana prêt), puis les rangées mortes refaites avec eux.

### Suite — rangée de lait refusée, décor aux tablettes vides (choix 1A 2A 3A 4A)

**Retour de l'auteur** sur la rangée de lait : la brique n'est pas posée à plat ; on ne voit pas que c'est du lait ; les produits peints du décor se voient derrière, d'autres couleurs, ça gêne ; il faut un petit écart. **Cause** : l'image du lait est dessinée de trois quarts et je l'avais grisée ; le décor a déjà des produits peints sur toutes les tablettes. **Choix** : 1A (décor du rayon 1 refait une fois aux tablettes vides), 2A (3 produits « vue de rayon » d'abord : lait, céréales, bière), 3A (Nano Banana, format 4:1), 4A (rangée de lait retirée tout de suite). L'outil des rangées est gardé (un écart et des morts moins gris seront réglés avec les nouvelles images).
- **Prompts** (doc officielle relue) : `_assets_stock/rayon1-vide/prompts_nano_banana.md`, avec les images à joindre (décor centré dans un cadre 4:1 à marges grises, produits actuels, morceau de tablettes). Règles Nano Banana notées dans `tools/README.md` §6.
- **Tests** : `npm test` OK après le retrait.

### Suite — ② la première rangée de produits morts (choix 1A)

**Ce que le joueur voit de nouveau** : sur la tablette du milieu du rayon 1, le lait n'est plus seul. C'est maintenant une rangée de 7 briques : 6 sont ternes et un peu grises (mortes, sans essence), et la vraie, aux couleurs franches, est au milieu. Une fois scannée, elle disparaît et il reste les 6 briques mortes.

- **Outil** : `build_shelf_rows.mjs` (retiré depuis) (`npm run build:rows`, `tools/README.md` §7). Il fabrique une image par rangée d'après l'image du produit, avec FFmpeg seul. Le lieu est la seule source : ajouter une rangée = une ligne dans les données, puis relancer l'outil. Le décor ne change pas.
- **Affichage** : `shelfRows.js` (retiré depuis), un Sprite par rangée, posé au chargement sous les vrais produits et jamais modifié en jeu (+1 image et +1 sprite pour ce rayon).
- **Décision mineure** : les rangées comptent un nombre impair d'exemplaires, pour que le vrai produit tombe pile sur celui du milieu. La différence entre le vrai lait et les morts reste discrète (le lait est déjà bleu et blanc) : l'étincelle de l'étape ③ la rendra nette.
- **Tests** : `npm test` (vitest 345 + knip) OK, dont `rangees.test.js` (retiré depuis) (nouveau) ; construction OK. Série E2E complète (le moteur d'affichage d'un lieu est touché) : 142 réussis, 2 échecs hors rayon 1 (écran titre : coupure réseau de la machine, `ERR_NETWORK_CHANGED` ; agent du hall A6 : temps dépassé pendant la série chargée), relancés 2 fois chacun : réussis. Capture en jeu vérifiée, aucune erreur console. **Non vérifié** : PC et téléphone de l'auteur.

## Séance 113 — 04/12/2026 — Le carton qui s'ouvre (rayon 2) remplace la pile de cartons (Claude Code)

**Ce que le joueur voit de nouveau** : la pile de cartons et le carton du haut ont disparu. Au fond du rayon 2, devant l'arche « Réserve (fermé) », un petit carton « MAXI GOUFFRE » est posé au sol, à hauteur du genou du héros. À côté de lui, le bouton affiche « Ouvrir » (« maintenir Entrée »). On **maintient** le bouton : une jauge se remplit dans le bouton, le carton tremble, puis il s'ouvre avec un petit rebond. Le haut-parleur dit alors : « [TEMP] Rappel : l'ouverture des colis est réservée au personnel. Il n'y a pas de personnel. » Le rouleau de papier toilette apparaît dans le carton ; un 2ᵉ appui le prend (fiche d'objet, puis la pensée du héros, déjà prévue). Le carton reste ouvert quand on revient.

- **Choix de l'auteur** : 1A (remplacer la pile), 2B (maintenir le bouton, environ 0,6 s, avec une jauge), 3B (le rouleau apparaît dans le carton, un 2ᵉ appui le prend), 4A (reste ouvert, mémorisé), 5A (haut-parleur, puis la pensée du héros), 6A (devant l'arche « Réserve »), 7A (la vue de face en jeu, celle de profil en réserve), 8A (rectangulaire, 4 rabats, sans scotch), 9A (carton vide dans la vidéo), 10A (à hauteur du genou). Demandes ajoutées : « MAXI GOUFFRE » sur le carton, même perspective que le carrelage, aucune image de référence (Omni crée le carton lui-même).
- **Prompts Gemini Omni 1.2 Flash** (documentation officielle relue le 04/12/2026) : `_assets_stock/carton-ouvrable/prompts_gemini_omni.md`. Caméra à environ 14° vers le bas, mesurée sur les carreaux du rayon 2 (profondeur / largeur ≈ 0,22 à 0,25).
- **Vidéo de face reçue, avec des défauts** : la caméra monte et le carton change de forme en s'ouvrant (≈ +10 % de large, face avant plus basse, vu de plus haut pour montrer l'intérieur). Elle montre aussi une bande de scotch sur le dessus, un carton ondulé réaliste plutôt qu'origami, et des images intermédiaires qui se déforment (texte en double, « MAXI » à l'envers). **Prompt v4** écrit pour la refaire. **En attendant** : les images fermée et ouverte sont la 1ʳᵉ et la dernière image de cette vidéo, détourées par `tools/build_props.mjs` (images `[TEMP]`, même cadre et même point d'appui, 264 × 144). Les faces avant ont la même largeur, donc pas de saut de largeur à l'ouverture, mais l'angle de vue change.
- **Décisions mineures** :
  - le carton est à x 2080 au lieu de 2170 (toujours devant l'arche), et **on l'ouvre de côté**. De face, le héros, plus grand, le cachait entièrement (vu sur capture) ;
  - en montant tout droit depuis l'arrivée, on s'arrête juste à côté de lui ;
  - le héros se tourne vers le carton quand il force ;
  - le rouleau est dessiné devant le bord du carton (sinon les rabats ouverts le cachaient) ;
  - le son de la chute de la pile est retiré ; l'ouverture reprend les sons déjà existants (froissement, puis retournement de feuille) ;
  - le départ d'essai « chariot-pile » est retiré.
- **Code** : `src/core/carton.js` (logique : jauge, ouverture, rouleau prenable seulement une fois le bouton relâché, mémoire) et ses tests. `src/game/carton.js` remplace la pile (anciens `core/pile.js` et `game/pile.js`, réglages `pile.*` et leurs tests, retirés). Bouton d'action maintenu : clavier (Entrée, Espace), manette (A), bouton à l'écran (doigt ou souris), tout relâché quand le jeu perd le focus. Image ouverte préchargée avec le lieu (`openImage` dans `props`).
- **Réglages ⚙ « Carton qui s'ouvre »** : temps à maintenir, vitesse de la jauge qui redescend, durée de l'ouverture, tremblement.
- **Tests** : `npm test` (vitest 342 + knip) OK, construction OK, nouveau `tests/e2e/carton.spec.js` OK (PC au clavier ; téléphone au doigt maintenu sur le bouton, par de vrais touchers simulés). Série E2E complète : 144 réussis, 0 échec ; relancés après le dernier changement du bouton : carton, titre, diagnostic auto, comptages (24 réussis). Captures en jeu vérifiées (carton visible de côté, rouleau dans le carton). **Non vérifié** : PC et téléphone de l'auteur, vraie manette (A maintenu).
- **Prochaine étape** : la vidéo de face refaite avec le prompt v4, puis la planche d'ouverture (images intermédiaires) et la vidéo de profil, avec le contrôle « même carton ».

### Suite — le carton au fond de la Réserve, le rouleau qui flotte (choix 1A 2A)

**Ce que le joueur voit de nouveau** : le carton n'est plus au milieu du rayon. Il est **sous l'arche de la Réserve fermée**, sur le seuil, derrière le panneau « fermé », contre le pilier gauche. On l'ouvre depuis le seuil, sans entrer dans la Réserve. Une fois ouvert, le rouleau **jaillit du carton** : il part petit du fond, grandit en tournant, dépasse un peu, puis **flotte au-dessus** du carton en montant et descendant doucement, jusqu'à ce qu'on le prenne. Avec « réduire les animations », il reste immobile au-dessus du carton.

- **Choix de l'auteur** : 1A (le rouleau jaillit et flotte, plutôt qu'une image du carton découpée en deux) ; 2A (seuil de la Réserve, sous l'arche).
- **Décisions mineures** :
  - le carton est posé plus loin que le sol où l'on marche (profondeur 312 ; le héros s'arrête à 276) : son obstacle est retiré, et la zone de marche n'entre pas dans l'arche (sinon le héros passerait devant les piliers dessinés dans le décor) ;
  - le carton est à x 2120, ni contre le pilier (ses rabats ouverts passaient devant lui), ni au milieu (le héros arrivé tout droit le cachait) ;
  - le toucher et le repère visent le rouleau là où il flotte ;
  - je n'ai pas ajouté de petite ombre sous le rouleau (il aurait fallu une image de plus).
- **Code** : `rollPose` dans `src/core/carton.js` (saut puis flottement, au temps de jeu : figé en pause), avec ses tests. `src/game/carton.js` ne fait que déplacer, agrandir et tourner le rouleau. Nouveaux réglages ⚙ « Carton qui s'ouvre » : durée du saut, hauteur et ampleur du flottement.
- **Vue par l'arche** : l'image lointaine y montre encore d'autres rayons, pas une réserve. À reprendre avec le décor définitif du rayon 2.
- **Tests** : `npm test` (vitest 344 + knip) OK, construction OK, `carton.spec.js` OK (PC et téléphone). Série E2E complète : 144 réussis, 1 échec : le chargement de départ d'un test du chariot (`a8.spec.js`, lieu « chariot », sans rapport avec ce changement) a dépassé le temps pendant la série chargée ; relancé seul 3 fois, il passe. Captures en jeu vérifiées (carton sous l'arche, rouleau en vol puis flottant, aucune erreur console). **Non vérifié** : PC et téléphone de l'auteur.

## Séance 112 (suite 6) — 04/12/2026 — Présentoir de profil au bord droit ; mamie et présentoirs validés (Claude Code)

**Ce que le joueur voit de nouveau** : un 3ᵉ présentoir Maxi Gouffre, vu de profil, au bord droit du rayon 1. Il est au milieu de la profondeur, comme les deux autres. Son dos en pente est caché hors du décor. Le héros passe devant ou derrière, et peut toujours scanner le fromage.

- **Retours de l'auteur** :
  - il était mal placé, collé au rayon du fond (on voyait son dos et il empêchait de scanner) : déplacé en x 3570, z 110, avec un obstacle réduit ;
  - 1A : alarme `stageNodes` du rayon 1 relevée de 85 à 86 ;
  - 2A : image de profil à 6 marches gardée.
- **Validé par l'auteur** : la mamie et les nouveaux présentoirs (✅ dans `docs/SUIVI.md`).
- **Prochaine session (demandée par l'auteur)** : un carton qui s'ouvre (vidéos Gemini Omni de face et de profil) pour récupérer le papier toilette. Le texte de départ de la session est donné dans le message de fin.
- **Tests** : `npm test` (vitest 340 + knip) OK, construction OK, E2E comptages, A7, départs, titre et diagnostic auto : 36 réussis, 0 échec. La série complète avait été lancée avant le déplacement ; ses 3 échecs, tous liés au présentoir de profil, sont repassés au vert. Essayé en jeu (captures) : le dos est caché et le héros passe derrière. Non vérifié : PC et téléphone de l'auteur.

## Séance 112 (suite 5) — 04/12/2026 — Présentoirs Maxi Gouffre redessinés, fond des casiers en verre (Claude Code)

**Ce que le joueur voit de nouveau** : les deux présentoirs Maxi Gouffre ont un nouveau dessin. Il n'y a plus de piques, le panneau a un liseré doré, et les couleurs crème et bleu sont celles du décor. Le fond des casiers est en verre : quand le héros passe derrière, on le voit à travers.

- **Images de l'auteur** : deux images faites avec ChatGPT Images à partir des prompts v2, face et profil, avec une vraie transparence (les vitres sont à moitié transparentes, avec des reflets).
- **Outil** : nouveau réglage `keepInnerAlpha` dans `tools/build_props.mjs`. Avant, l'outil rendait opaque toute zone à l'intérieur du dessin. Avec ce réglage, les vitres gardent leur transparence.
- **Jeu** : le nouveau présentoir de face fait 603×955 et garde la même hauteur que l'ancien. Les produits sont recalés sur les étagères (2ᵉ étagère 196, 3ᵉ étagère 136). `CREDITS.md` est à jour (auteur, avec ChatGPT Images).
- **Retenu en attente de l'accord de l'auteur** : le présentoir de profil au fond à droite (choix 1A et « au fond à droite », x 3490, après le fromage à scanner). Il est prêt et essayé en jeu. Mais il ajoute un élément d'affichage : l'alarme `stageNodes` du rayon 1 mesure 86 pour une limite de 85. Il faudrait aussi adapter le test A7, qui longe le fond jusqu'à x 3400 : le présentoir bloque désormais ce coin.
- **Remarque sur l'image de profil** : elle montre 6 marches, alors que la vue de face a 4 étagères.
- **Tests** : `npm test` (vitest 340 + knip) OK, construction OK, E2E comptages, A7, départs, A1, titre et diagnostic auto : 99 réussis, 0 échec. La série complète a été lancée avec le présentoir de profil (3 échecs, tous liés à lui : alarme `stageNodes`, test A7, et départs au téléphone, à relancer). Essayé en jeu (capture) : on voit le héros derrière la vitre. Non vérifié : PC et téléphone de l'auteur.

## Séance 112 (suite 4) — 04/12/2026 — Limite du rayon 1 relevée ; prompts ChatGPT Images des présentoirs (Claude Code)

**Ce que le joueur voit de nouveau** : rien pour l'instant. L'ombre sous les produits peut maintenant s'allumer dans ⚙ sans déclencher d'alarme. Elle reste éteinte par défaut.

- **Choix de l'auteur** : A (alarme `visibleSprites` du rayon 1 relevée de 40 à 44, ombre des produits non allumée).
- **Demande** : un prompt ChatGPT Images pour redessiner les deux présentoirs Maxi Gouffre, une vue de face et une de profil, sur fond transparent, adaptés aux teintes, au style, aux proportions et à la perspective du décor. La documentation citée par l'auteur n'était pas jointe : la documentation officielle OpenAI a été relue (guide « Image generation » et guide de prompts du cookbook).
- **Fait** : couleurs relevées sur une capture du rayon. Bleu des murs #4A80C7, crème du bois #EBCAAE, or des lampes #C7982F. Le présentoir actuel est blanc froid ; le décor est crème chaud. Prompts écrits dans `_assets_stock/presentoir-maxi/prompt_chatgpt_images.md`, hors dépôt :
  - face ;
  - profil (même conversation, « change only the viewpoint ») ;
  - retouche si le fond n'est pas transparent ;
  - les deux images à joindre, numérotées par rôle.
- **Retour de l'auteur (1A, 2A)** : lumière du rayon d'essai du haut, douce (✅ inscrit dans `docs/DIRECTION_ARTISTIQUE.md`) ; profil = un présentoir posé de côté dans un rayon. **Prompts v2** : plus de piques sur le dessus (panneau à coins arrondis, liseré doré), fond des casiers en plexiglas : pixels entièrement transparents avec de fins bords et reflets, pour voir un personnage passer derrière.
- **Règle** : la règle des prompts de `GEMINI.md` couvre maintenant aussi les images (ChatGPT Images, Nano Banana). Résumé de la documentation OpenAI : `tools/README.md` §6.
- **Tests** : `npm test` (vitest 340 + knip) OK, construction OK, E2E comptages, titre, diagnostic auto : 22 réussis, 0 échec. Prompts non essayés dans ChatGPT (fait par l'auteur).

## Séance 112 (suite 3) — 04/12/2026 — Mamie : plus d'ombre en trop sous le pied levé, de dos (Claude Code)

**Ce que le joueur voit de nouveau** : de dos, plus de tache sombre au sol à côté des chaussures de la mamie quand elle lève le pied.

- **Choix de l'auteur** : 1A (règle « un correctif d'image se vérifie aussi hors de sa zone visée », inscrite dans `GEMINI.md`) ; 2B (retouche à la main de l'ombre) ; question 3 (ombre des produits) réexpliquée.
- **Fait** : gomme manuelle dans l'outil (`cell.erase`) sur les 4 images où l'ombre de la vidéo se voyait (36, 37, 46, 55), zones relevées sur une grille et vérifiées au zoom (la zone de l'image 37 mordait la chaussure : réduite). Contrôle obligatoire des vues : réussi.
- **Tests** : `npm test` (vitest 340 + knip) OK, construction OK, E2E mamie, WebGL, salle de test, comptages, titre, diagnostic auto : 37 réussis, 0 échec. Vérifié au zoom sur grille. Non vérifié : PC et téléphone réels.

## Séance 112 (suite 2) — 04/12/2026 — Mamie : plus de zones blanches au cou ; le contrôle obligatoire les voit (Claude Code)

**Ce que le joueur voit de nouveau** : entre les cheveux et les épaules de la mamie, plus de tache blanche ni crème (de dos, de profil, de face) : on voit le décor à travers, bordé d'un liseré fin.

- **Retour de l'auteur** (captures) : zones blanches trop grosses au cou ; question : pourquoi les vérifications obligatoires ne l'ont pas vu, faut-il un MCP Krita ou un autre outil ?
- **Faits** : le liseré remplissait déjà le creux du cou de blanc ; **ma correction des cheveux de la séance précédente l'a aggravé** (comblement jusqu'au cou avec le crème du fond). Le contrôle n° 1 voyait ce blanc mais le classait « informatif » (choix 1A de la séance 106 pour l'agent) et ne voyait pas le crème.
- **Corrigé** : comblement limité aux cheveux ; liseré fin dans les creux étroits (mamie seulement, l'agent garde son choix 1A). Contrôle obligatoire : zones pâles au cou refusées. Preuve : les deux planches précédentes refusées, la nouvelle acceptée. Leçon ajoutée.
- **Tests** : `npm test` (vitest 340 + knip) OK, construction OK, E2E mamie, WebGL, salle de test, comptages, titre, diagnostic auto : 37 réussis, 0 échec. Vérifié au zoom sur la planche (fond gris). Non vérifié : PC et téléphone réels.

## Séance 112 (suite) — 04/12/2026 — Mamie : cheveux qui ne clignotent plus, cheveux de dos aussi clairs que de face (Claude Code)

**Ce que le joueur voit de nouveau** : le haut des cheveux de la mamie ne clignote plus en marchant (profil et face) ; de dos, et à l'arrêt devant l'étagère, ses cheveux ont les mêmes reflets clairs que de face et de profil.

- **Retour de l'auteur** (captures) : (1) clignotement en haut des cheveux ; (2) texture/ombre en trop sous les pieds de dos ; (3) cheveux plus gris de dos.
- **Faits mesurés** : (1) le contour du haut des cheveux change d'une image à l'autre (encoche de 44 px de profil, **92 px de face**, 38 de dos) : le détourage mange des reflets de la couleur du fond, pas aux mêmes endroits ; (2) une vraie ombre portée du pied levé **dans la vidéo**, collée à la semelle ; (3) même couleur moyenne, mais moins de reflets clairs de dos (228 contre 240) et à l'arrêt (232), **dans la vidéo**.
- **Corrigé** : (1) `closeTop` sur toutes les vidéos (encoches ≤ 9 px) ; (3) accord des cheveux de dos et de la pose d'arrêt (238 à 243).
- **Non corrigé : l'ombre sous les pieds de dos** (2 essais ratés : rognait les chaussures, puis la peau et la canne ; annulés). Pistes proposées en question.
- **Contrôle obligatoire** étendu : cheveux (couleur et parties claires) et haut de silhouette qui change d'une image à l'autre. Preuve : planche publiée refusée, nouvelle acceptée. Leçon ajoutée.
- **Tests** : `npm test` (vitest 340 + knip) OK, construction OK, E2E mamie, WebGL, salle de test, comptages, titre, diagnostic auto : 37 réussis, 0 échec. Vérifié au zoom sur la planche. Non vérifié : PC et téléphone réels (le clignotement ne se prouve que sur l’appareil).

## Séance 112 — 04/12/2026 — Mamie : nouvelle vidéo de profil, retournement en feuille de papier seulement, contrôle obligatoire des vues (Claude Code)

**Ce que le joueur voit de nouveau** : de profil, la mamie a enfin la même tête et les mêmes cheveux que de face et de dos ; quand elle change de direction, sa feuille se retourne comme celle du héros (plus d'images de rotation).

- **Vidéo de profil v2 de l'auteur** (`mamie_profil_v2.mp4`, 6 s) : boucle de marche choisie par mesure (images 52 à 90, écart de raccord le plus faible, 19 images à 12 i/s) ; pose immobile = 1ʳᵉ image (jambes parallèles). Tête : largeur 0,268 de la hauteur contre 0,293 de face et 0,278 de dos (ancienne vidéo : 0,234). Couleurs brutes proches de la face ; petit accord mesuré (`match.bands`, veste et jupe à peine plus orangées).
- **Retournement (décision définitive de l'auteur)** : feuille de papier seulement, comme le héros. Retirés : images de la vidéo « tour » (planche 63 → 58 images, 10,52 → 9,84 Mpx), `core/turnFrames.js` et son test, réglage ⚙ `mamie.turnStyle` et le test E2E des vraies images (code mort retiré).
- **Réponse à la question de l'auteur** : **non**, aucune règle n'obligeait à comparer les proportions d'une vidéo à l'autre ; le contrôle `--views` de la séance 111 était facultatif. **Maintenant obligatoire et automatique** en fin de `build_npc_spritesheet` (couleurs, hauteur, semelles et pas le bout de la canne, tête, bas de la veste et de la jupe) ; une planche refusée ne s'intègre pas. Preuve : ancienne vidéo de profil refusée (ΔE 7,3 et 8, tête 0,80), v2 acceptée. Règle inscrite dans `GEMINI.md` (« Images »). Leçon ajoutée.
- **Prompts vidéo** : obligation de suivre la documentation officielle de Gemini Omni 1.2 Flash (`GEMINI.md`) ; résumé et liens dans `tools/README.md` §5 (pas de champ « negative prompt » : interdits en phrases ; son généré par défaut ; références décrites en phrases, sans balises ; 3 à 15 s, 9:16 à choisir dans les réglages).
- **Tests** : `npm test` (vitest 340 + knip) OK, construction OK, E2E mamie, WebGL, salle de test, comptages, titre, diagnostic auto : 37 réussis, 0 échec. Vérifié sur captures du navigateur de test (salle de test : profil, face, dos). Non vérifié : PC et téléphone réels.

## Séance 111 (suite) — 04/12/2026 — Mamie : les pieds de profil reposent au sol (Claude Code)

**Ce que le joueur voit de nouveau** : de profil, la mamie ne flotte plus au-dessus du sol ; ses chaussures sont à la même hauteur que de face et de dos.

- **Retour de l'auteur** (captures en salle de test, fond blanc et noir, et images des vidéos) : couleur (surtout les cheveux), proportions, et profil « plus haut » que de face.
- **Faits mesurés** :
  - **Position** : chaussures de profil plus hautes de 9 px de planche en moyenne (jusqu'à 21), soit 4 à 9 px d'écran : cause dans **mon outil**, qui posait au sol le point le plus bas, le bout de la canne. Corrigé (`cell.footMinRel`) : pieds à 661/661/660 px, hauteur du sommet aux semelles 644/644/643 dans les trois vues.
  - **Cheveux** : même couleur moyenne et mêmes nuances (claires et sombres) de profil et de face, dans la planche comme sur tes captures (214 202 192 contre 215 204 195). La différence visible est **le dessin** de la vidéo de profil : plis plus gros et plus marqués, moins de volume.
  - **Proportions** : tête plus petite de 20 % de profil, **dans la vidéo**. Seule une nouvelle vidéo de profil peut la corriger.
- **Contrôle** : `check_spritesheet --views` compare maintenant le niveau des semelles (ancienne planche refusée, nouvelle acceptée). Leçon ajoutée.
- **Données** : planche refaite (nouveaux cadres, 3150 × 3340 px, 10,52 Mpx), `anchor` de la mamie 676 → 662.
- **Tests** : `npm test` (vitest 346 + knip) OK, construction OK, E2E mamie, a1, comptages, titre, diagnostic auto, WebGL : 98 réussis. Vérifié sur captures du navigateur de test (salle de test, marche sur place, avant/après). Non vérifié : PC et téléphone réels.

## Séance 111 — 04/12/2026 — Mamie : même couleur de profil que de face et de dos ; produits couchés à plat avec une ombre (Claude Code)

**Ce que le joueur voit de nouveau** : de profil, la veste et la jupe de la mamie ont la même couleur que de face et de dos ; dans le rayon 1, la baguette, la banane, la pizza et le chocolat sont couchés à plat, les tailles des produits se répondent (une pomme plus petite qu'une plante).

- **Mamie, faits mesurés** (vidéos brutes et planche, mêmes zones du corps, images de marche) :
  - **Couleur** : l'écart vient **de la vidéo de profil** (veste R V B 155 112 101 contre 169 122 117 de face et 173 125 117 de dos ; jupe 129 110 108 contre 141 121 123 ; cheveux identiques). **Mon outil l'amplifiait** : la retouche commune (contraste 1,2, saturation 1,4, choix 8C) doublait environ l'écart de la veste.
  - **Proportions** : hauteur (651/652/651 px), bas de la veste et bas de la jupe identiques à 1,5 % près ; l'outil n'a pas déformé. Seule la **tête est plus petite de profil** (largeur 0,21 de la hauteur contre 0,29 de face, 0,27 de dos) : **dans la vidéo elle-même** (❓ question posée).
  - Écarté aussi : planche du jeu différente de celle de l'outil (même empreinte), déformation par le jeu (capture en jeu conforme).
- **Correction** : gain de couleur sur la seule vidéo de profil, dans la bande du corps, couleurs franches seulement (le col blanc et les cheveux ne bougent pas) : `match.bands` dans `tools/build_npc_spritesheet.mjs`, gains = rapport des couleurs mesurées dans les vidéos brutes. Planche refaite (mêmes cadres), copiée dans le jeu.
- **Processus** : nouveau contrôle n° 5 de `tools/check_spritesheet.mjs` (`--views`) : même hauteur et même couleur du haut et du bas du corps d'une vue à l'autre (ΔE ≤ 6), tête signalée si elle diffère de plus de 15 %. **Preuve avant/après** : ancienne planche refusée (ΔE 7,2 et 8,5), nouvelle acceptée (≤ 3,7). Leçon ajoutée (`docs/ARCHITECTURE.md` §15). ❓ question posée : le rendre automatique en fin de fabrication.
- **Produits (1A)** : `tools/build_props.mjs` sait coucher un dessin à plat (`rotate: "auto"` : l'angle qui le rend le moins haut ; baguette 30°, chocolat 38,5°, pizza 18,5°, banane verte −22°, banane jaune −42°). Ombre de contact : un seul `Graphics` par support (étagère, présentoir, chariot du décor), dessiné au chargement et redessiné seulement quand un produit part ou arrive ; réglage ⚙ « Ombre sous les produits » (`scan.productShadow`) **à 0 par défaut** : ses 4 calques (étagère, 2 présentoirs, chariot du décor) font passer le rayon 1 à 44 éléments visibles, au-delà de l'alarme de dérive (40), qui ne se relève qu'avec l'accord de l'auteur (❓ question posée ; essai : mettre 0,6 dans ⚙). Tailles (`products.json`) : plus grand côté ≈ 13,2 × √(taille réelle en cm), au moins 44 px (choix de l'agent, détail : à corriger si un produit paraît mal) ; pomme, chocolat et pizza des présentoirs à l'échelle 1.
- **Chariot en 8 vues (2B)** : pas maintenant, gardé dans `_assets_stock/`.
- **Tests** : `npm test` (vitest 346 + knip) OK, construction OK ; série E2E complète : 145 réussis, 1 échec (comptages du rayon 1 : `visibleSprites` 44 > 40, à cause des ombres) ; ombre mise à 0 par défaut, puis comptages, titre et diagnostic auto relancés : 22 réussis. Vérifié sur captures du navigateur de test (mamie en jeu de face, de profil, de dos ; produits du rayon 1). Non vérifié : PC et téléphone réels.

## Séance 110 (suite 2) — 03/12/2026 — Banane verte, cartons origami du rayon 2 (Claude Code)

**Ce que le joueur voit de nouveau** : la banane du rayon 1 est verte (fraîche) ; dans le rayon 2, le tas de cartons à renverser et le carton resté en haut de l'étagère sont les cartons origami de l'auteur.

- **Choix 1A, 2A, 3A** : banane verte = banane fraîche (`stage` « frais », dessin vert sur l'étagère et sur la carte) ; le dessin jaune est gardé comme image « mûre » (`stageImages.mur` dans `products.json`), pour le jour où les cartes vieilliront (pas encore construit : prototype du combat) ; pile LR6 seule et 2ᵉ banane jaune non utilisées.
- **Cartons du rayon 2** : choisis dans la 1ʳᵉ image (kraft clair et ruban beige comme le décor, vues de face et de trois-quarts vues un peu d'en haut, comme le rayon) ; 4 vues détourées par `tools/build_props.mjs`, puis composées (FFmpeg) : tas de 3 cartons (deux au sol, un de travers par-dessus) → `rayon-2/cartons.webp`, carton du haut un peu de travers → `carton-haut.webp` (tous deux retirés en séance 113 : carton qui s'ouvre). Même taille, même point d'appui et même chute qu'avant ; SVG retirés. Les 2ᵉ et 3ᵉ images (étiquettes « PAPER CART », couvercle) gardées dans `_assets_stock/cartons-v1/`.
- **Chariot origami en 8 vues** (4ᵉ image) : reçu, rangé dans `_assets_stock/`, pas intégré (❓ question posée).
- **Tests** : `npm test` (vitest 346 + knip) OK, construction OK ; E2E des parties touchées (a1, a8, comptages, titre, diagnostic auto, WebGL) : 3 échecs au 1ᵉʳ passage (tests qui attendaient l'ancienne banane « Mûr » et son ancienne description), mis à jour (« Frais », « Encore verte »), puis `a1.spec.js` relancé : 63 réussis. Vérifié sur captures du navigateur de test (rayon 2 : tas et carton du haut). Non vérifié : PC et téléphone réels.

## Séance 110 (suite) — 03/12/2026 — Tous les produits en origami, la pomme et trois nouveaux produits sur les présentoirs (Claude Code)

**Ce que le joueur voit de nouveau** : tous les produits du rayon 1 sont les dessins origami de l'auteur (plus aucun produit provisoire), le rouleau de papier toilette aussi (rayon 2 et Panier) ; les présentoirs Maxi-Gouffre portent quatre produits à scanner dans leurs casiers : la pomme (choix 1A) et le chocolat sur le premier, une part de pizza et une fleur en pot sur le second.

- **Remplacés** (images de l'auteur, détourées par `tools/build_props.mjs`, halo retiré) : lait, piles (paquet de 4), glace, plante, steak, œufs, céréales (« Céréales Fluo »), baguette, papier toilette. Tailles d'affichage gardant la forme de chaque dessin (`products.json`). SVG provisoires retirés (dossier `placeholder/produits/` vide).
- **Ajoutés** (nouveaux produits `[TEMP]`, nom, description, force, propriétés et couleurs provisoires) : `chocolat` (alimentaire, 3, sucré et gras), `pizza` (alimentaire, 4, gras et croustillant), `fleur` (non alimentaire, 2, végétal).
- **Présentoirs** : produits posés au milieu d'un casier (`looseProducts`, `on` = le présentoir, `lift` = hauteur de la tablette mesurée sur le dessin : 2ᵉ tablette 190, 3ᵉ 135 ; x = présentoir ± 44) ; on les scanne de face, devant le présentoir.
- **Non utilisés** (gardés dans `_assets_stock/produits-v2/`) : glacière et mixeur (demande de l'auteur), deuxième banane jaune, banane verte, pile LR6 seule : ❓ question posée.
- **Tests** : `npm test` (vitest 346 + knip) OK, construction OK, **série E2E complète : 145 réussis, 1 échec** (test du chariot A8 qui supposait « rien à scanner » vers x 900, où le chocolat du présentoir est maintenant à portée : test déplacé avant le présentoir, x 450) puis `a8.spec.js` relancé seul : 5 réussis. Vérifié sur captures du navigateur de test (produits sur les étagères et dans les casiers). Non vérifié : PC et téléphone réels (essai de l'auteur).

## Séance 110 — 03/12/2026 — Présentoirs Maxi-Gouffre bleus dans le rayon 1 (Claude Code)

**Ce que le joueur voit de nouveau** : dans le rayon 1, les deux cartons provisoires Crousti-Gouffre sont remplacés par deux présentoirs origami Maxi-Gouffre bleus de l'auteur, de face, à la taille du héros et suivant la même perspective que lui ; la petite table et sa pomme ont disparu ; la banane, la bière, le fromage et la pomme sont les dessins origami de l'auteur (cartes du Panier comprises).

- **Choix 1A** : l'agent (gilet noir) et l'hôtesse (col et lunettes noirs) sont exemptés du contrôle des points noirs (`docs/DIRECTION_ARTISTIQUE.md` §4, `tools/README.md`).
- **Nouvel outil** `tools/build_props.mjs` (`npm run build:props`) : il détoure un dessin d'objet posé sur un damier gris et blanc dessiné dans l'image (le damier est gris neutre, le papier crème est légèrement chaud), garde le plus grand morceau, adoucit le bord, recadre et écrit le WebP ; plusieurs vues par image. Réglages hors dépôt : `_assets_stock/presentoir-maxi/props_config.json`.
- **Rayon 1** (`rayon-essai.json`) : `presentoir-maxi-1` (x 750) et `presentoir-maxi-2` (**x 2800 au lieu de 2650** : à 2650, sa hauteur cachait la bière à scanner), tous deux de face (d'abord le n°1 de profil, puis l'auteur a demandé les deux de face) ; `perspectiveScale` 0,46 (même loi de perspective que le héros, ≈ sa taille) ; zones rouges (obstacles) recalées sur la base de chaque dessin, passage derrière gardé. SVG `presentoir-crousti.svg` retiré. **Petite table de dégustation retirée** (avec sa pomme, son obstacle et son SVG) : la pomme n'est plus posée nulle part dans le jeu. Le sommet du présentoir n°1 passe juste devant le bas de la banane (étagère du haut), qui reste visible.
- **Produits** : banane, bière, fromage, pomme détourés de l'image de l'auteur (vraie transparence, halo de couleur retiré : réglage `background.kind "alpha"` du même outil) → `public/art/produits/*.webp` (256 px de haut) ; tailles d'affichage gardant leur forme (`products.json` : banane 70×67, bière 25×70, fromage 66×60, pomme 46×60) ; les 4 SVG retirés. Vérifié sur captures (navigateur de test, 1600×900) : taille, base posée sur la zone rouge, produits visibles.
- **Bug révélé et corrigé** : avec le présentoir déplacé, le test « la mamie ne s'arrête jamais devant un pilier » a échoué. Cause prouvée : sur un long trajet en L commencé par la petite branche en profondeur, la distance en ligne droite au but ne baissait presque plus, et la règle « ne s'approche plus » l'arrêtait à mi-chemin. Le progrès se mesure maintenant horizontale + profondeur. Test rouge avant, vert après ; Leçon §15.
- **Deux autres défauts du déplacement révélés par les tests et corrigés** (chacun : test rouge avant, vert après, Leçon §15) : (1) le héros, au doigt ou au clic derrière le présentoir, s'arrêtait à son coin : arrivé près d'un point intermédiaire du chemin, il visait déjà le suivant, derrière le coin, et butait contre le meuble ; il ne passe au point suivant que si la route est dégagée. (2) La mamie, quand le héros filait devant elle, s'arrêtait une fraction de seconde (image immobile glissée dans sa marche) : elle attend désormais au moins 0,3 s.
- **Tests** : `npm test` (vitest 346 + knip) OK, construction OK, **série E2E complète : 146 réussis** (dont titre et diagnostic auto). Nouveaux tests unitaires : long trajet en L, coin d'un meuble. Vérifié sur captures du navigateur de test (présentoirs, produits, table absente). Non vérifié : téléphone et PC réels (essai de l'auteur).

## Séance 109 (suite 5) — 03/12/2026 — Le déplacement suit le dessin ; 3 nouvelles règles (Claude Code)

**Ce que le joueur voit de nouveau** : le héros et la mamie ne glissent plus quand ils marchent de profil un peu en biais : chaque image avance exactement dans son axe. Le héros va tout droit ou en diagonale exacte (vers un point touché : ligne droite, puis diagonale) ; la mamie fait des trajets en L (le long du rayon, puis elle se tourne pour avancer ou reculer).

- L’auteur valide les changements de la suite 4. Choix **1ABC** (règles) et **2A** (le déplacement suit le dessin).
- **Règles inscrites** : A (tout correctif de déplacement s’essaie au clavier, à la manette et au doigt, toucher simple **et** doigt maintenu) → `.agents/rules/input.md` ; B (planches PNJ sans points noirs) et C (pas mesuré, pieds qui ne glissent pas) et 2A → `docs/DIRECTION_ARTISTIQUE.md` §4.
- **Règle B appliquée** : `tools/check_spritesheet.mjs` refuse maintenant les points presque noirs sur le corps (`darkBody`). Preuve : l’ancienne planche de la mamie (8C sans plancher) est refusée (63 images), la nouvelle passe (0). L’agent (gilet noir, ~7 000 pixels par image) et l’hôtesse (col noir, lunettes, ~600) sont refusés pour des vêtements **vraiment noirs** : non retouchés, ❓ question posée (les exempter ou non).
- **2A** : `src/core/movement.js` : au clavier ou au stick, la direction est ramenée sur l’une des 8 directions ; vers un point, trajet choisi au départ parmi deux ordres (le premier praticable, sinon tout droit) ; dans les virages, la vitesse garde seulement sa part dans le nouvel axe (pas de virage arrondi qui glisse) ; trajet en L de la mamie arrêté pile à l’aplomb du point. Réglages ⚙ `walk.followDrawing` et `mamie.followDrawing` (cocher/décocher pour comparer).
- **Tests** : `npm test` (vitest 344 + knip) OK, construction OK, **série E2E complète : 146 réussis**. Nouveaux tests unitaires (stick en biais, point en biais, trajet en L, coin bloqué, réglage décoché). Non vérifié à l’œil dans le navigateur (panneau indisponible pendant les tests) ni sur téléphone : essai de l’auteur.

## Séance 109 (suite 4) — 03/12/2026 — Au doigt, le héros ne piétine plus contre la mamie ; fin des points noirs ; studio de capture (Claude Code)

**Ce que le joueur voit de nouveau** : au doigt, le héros contourne la mamie ou s’arrête net à côté d’elle (plus de marche sur place collé à elle) ; plus de points noirs sur sa poitrine de profil ; dans la salle de test, on peut montrer la mamie à la place du héros, figer l’image, ralentir le temps jusqu’à ×0,05 et choisir un fond uni.

- **Héros collé à elle au doigt** (retour de l’auteur sur téléphone ; mon correctif précédent ne couvrait que le clavier) : reproduit en simulation, doigt maintenu sur elle (ou sur son buste à l’écran) → 864 images sur 900 « en marche » sans avancer. `keepOut` réécrit : il glisse le long d’elle vers où il veut aller (par l’avant si l’étagère est derrière elle), et s’arrête net, jambes immobiles, si l’on touche la mamie elle-même. Test rouge avant, vert après. Leçon §15.
- **Points noirs sur la poitrine** : la vidéo a une couture sombre au bord de la veste, qui varie d’une image à l’autre ; la netteté et le renfort 8C la rendaient noire (3 fois plus de pixels presque noirs qu’avant 8C). Nouveau réglage d’outil `cutout.darkFloor` (plancher des noirs, seulement dans le buste) : 0 pixel presque noir, couleurs 8C gardées. Image avant/après envoyée. Leçon §15.
- **Salle de test** (barre du studio) : « Personnage : héros / mamie » (elle prend sa place, tournée comme lui, sur le tapis ou en marchant), « Arrêt sur image », « Temps ×1 → ×0,5 → ×0,25 → ×0,1 → ×0,05 » (tout le jeu ralentit, retournements compris), « Fond : quadrillé, noir, blanc, gris, rouge, vert, jaune, bleu », « ▴ Replier » (dégage la scène pour la capture). Outils de test seulement : rien ne change dans les vrais lieux.
- **Tests** : `npm test` (vitest 339 + knip) OK, construction OK, **série E2E complète : 146 réussis**, nouveau `tests/e2e/studio.spec.js`. Vérifié dans le navigateur : la mamie figée en plein retournement sur fond gris, barre repliée. Non vérifié : téléphone (essai de l’auteur, au doigt).

## Séance 109 (suite 3) — 03/12/2026 — Le héros contourne la mamie ; elle ne glisse plus ; couleurs et vraies images de rotation (Claude Code)

**Ce que le joueur voit de nouveau** : le héros ne reste plus bloqué devant la mamie ; ses pieds restent collés au sol quand elle marche ; ses couleurs sont plus vives et ses ombres plus sombres ; elle tourne vraiment sur elle-même (images de sa vidéo « tour ») au lieu de retourner sa feuille.

- **Héros bloqué** (retour de l’auteur, prouvé par un test rouge avant, vert après) : quand elle est au pied de l’étagère, l’arrière de son empreinte déborde dans le décor ; un héros qui la longeait par derrière était renvoyé à sa place à chaque pas. Il glisse maintenant le long d’elle, par devant. Leçon §15.
- **Elle glissait** (« quel réglage ? ») : ses jambes allaient au rythme de sa vitesse (62) au lieu de son vrai pas, mesuré sur ses pieds dans la vidéo (84). Réglages ⚙ `mamie.stride` (son pas, 84) et `mamie.footLock` (pieds collés : elle n’avance à l’écran qu’à chaque nouvelle image, comme ses jambes). Dérive du pied posé : 1,4 px par image avant, ±0,2 après. Leçon §15.
- **Couleurs (8C)** : renfort fort (contraste 1,2, saturation 1,4, gamma 0,9) dans l’outil (`cutout.grade`) : ombres 14–19 (avant 23–27, héros 10–12), saturation 35–45 (avant 22–30).
- **Rotation (9B)** : 9 images de la vidéo « tour » (face → profil droit ; profil gauche → dos), couleurs accordées aux vidéos de marche (`cutout.match`), cheveux protégés (`cutout.closeTop`). Les autres quarts de tour s’en déduisent en miroir et à l’envers (`core/turnFrames.js`, retiré en séance 112 : feuille de papier seulement). Réglage ⚙ `mamie.turnStyle` (vraies images / feuille de papier). Durées allongées pour que les images défilent à peu près au rythme de sa marche : demi-tour 0,9 s (avant 0,6), quart de tour 0,5 s (avant 0,45). Défaut connu : sur les images vers le dos, la canne est cachée.
- Planche : 63 images, `3929×2658`, `10,44 Mpx` ; rayon 1 ≈ 129 images, ≈ 29,4 Mpx (budgets 160 / 40).
- **Tests** : `npm test` (vitest 336 + knip) OK, construction OK, **série E2E complète : 142 réussis** (nouveaux : « vraies images de rotation » ; WebGL papier en option). Vérifié à l’œil sur captures WebGL ralenties : dos → profil → face fluide. Non vérifié : PC 4K et téléphone (essai de l’auteur).

## Séance 109 (suite 2) — 03/12/2026 — La mamie se retourne lentement ; mesure des couleurs (Claude Code)

**Ce que le joueur voit de nouveau** : la mamie s’arrête et se retourne lentement (0,6 s pour un demi-tour, 0,45 s pour un quart de tour ; le héros : 0,18 et 0,13 s), puis repart.

- Demande de l’auteur : un retournement plus lent que celui du héros (décision récente, qui remplace le partage des durées de 6A ; les autres effets restent partagés). Réglages ⚙ `mamie.turnDuration`, `mamie.turnDuration90`, `mamie.turnInPlace` (elle s’arrête le temps de se retourner : sinon, avec une image figée plus longtemps, elle glisserait).
- **Couleurs mesurées** (veste rose, par vue ; saturation et clarté en %) : la planche reprend fidèlement ses vidéos (écart < 1 point). De dos, la veste est plus claire (clarté 55) que de profil (49) : écart présent dans les vidéos elles-mêmes, et identique à l’image de référence de l’auteur (57). De dos, elle paraît plus pâle surtout parce qu’on ne voit ni visage ni peau (saturation d’ensemble 22 contre 27 de profil et 30 de face). Par rapport au héros : ses ombres sont bien moins sombres (5 % les plus sombres à 23–27 contre 10–12 pour le héros, 7 pour l’agent, 16 pour l’hôtesse) et ses couleurs bien moins vives (22–30 contre 66) : c’est le style pastel de la vidéo et de la référence, pas une erreur de l’outil. Image de comparaison A/B/C (couleurs d’origine, léger renfort, fort renfort) montrée à l’auteur : ❓ choix en attente.
- Vidéo « tour » regardée : vraies images de rotation (face → profil → dos), mais veste plus mauve et fond plus blanc que les vidéos de marche ❓ (question posée).
- **Tests** : `npm test` OK, E2E `mamie` (nouveau : « se retourne lentement, sur place »), `webgl`, `comptages`, `titre`, `autodiag` : 31 réussis. CI de `9821850` : verte. Non vérifié : PC 4K et téléphone.

## Séance 109 (suite) — 03/12/2026 — La mamie se retourne comme le héros (Claude Code)

**Ce que le joueur voit de nouveau** : quand la mamie change de direction, sa feuille de papier se retourne comme celle du héros (torsion, reflet, chant cartonné, petite ombre portée, léger soulèvement) au lieu de changer d’image d’un coup.

- Choix de l’auteur : 4A (marche gardée à 12 i/s), 6A (réglages ⚙ « Personnage » partagés par le héros et les PNJ), 7A (pas de rebond ajouté à la marche de la mamie, sa vidéo bouge déjà). Demande générale : tous les PNJ ont les mêmes effets que le héros, en 3 étapes (`docs/SUIVI.md`) ; ceci est l’étape 1.
- Logique : `src/core/paperTurn.js` (même règle que le héros : demi-tour 0,18 s, virage 0,13 s, instantané si « réduire les animations », figé en pause) + `wandererDir` ; `turnAngleDeg` / `turnDirectionSign` déplacés de `scene/paperFlip.js` vers `core/direction.js` (le héros les importe de là, sans autre changement).
- Affichage : `src/scene/sheetTurn.js` réutilise le maillage du héros (`paperFlip.js`), préparé avec le lieu (WebGL : +4 nœuds dans le rayon 1, sous le plafond de 85) ; profil Léger et repli Canvas : simple amincissement. Bug trouvé pendant la construction (captures) : sur la planche recadrée, le maillage lisait les images voisines (bandes sur les côtés) → textures sans recadrage pour le maillage (Leçon §15).
- **Tests** : `npm test` (vitest 326 + knip) OK, construction OK, **série E2E complète : 138 réussis** (dont le nouveau test WebGL « la mamie se retourne », sur la vraie carte graphique). Vérifié à l’œil sur captures WebGL ralenties (`MAMIE_SHOTS`) : dos → face et profil, sans bandes. Non vérifié : PC 4K et téléphone (essai de l’auteur).

## Séance 109 — 03/12/2026 — Mamie : vraie pose immobile de dos, pieds joints (Claude Code)

**Ce que le joueur voit de nouveau** : quand la mamie s’arrête de dos devant l’étagère, elle est vraiment immobile, pieds joints (avant : jambes en position de marche).

- Vidéo de l’auteur « de dos, marche puis arrêt » (prompt de la séance 108, Gemini Omni, image vers vidéo) : immobile pieds joints dès 4 s ; image 150 retenue. Copiée dans `_assets_stock/mamie_v1/mamie_dos_arret.mp4` (hors Git).
- Outil : nouvelle source `backStill` dans `mamie_config.json` (hors Git), pose neutre = cette image ; retrait des petits îlots plus fort pour cette seule source (`minIslandPx 4000` : un point blanc restait à gauche des jambes). Même hauteur et même point d’appui que la marche de dos (vérifié à l’œil sur la planche).
- Planche reconstruite : toujours `54` images, `2747×3332` (`9,15 Mpx`) ; les numéros d’images ne changent pas (`stand.back` et `pause` = 0).
- **Tests** : `npm test` (vitest + knip) OK, construction OK, E2E `mamie`, `comptages`, `titre`, `autodiag`, `webgl` : 30 réussis. En jeu (navigateur) : elle démarre bien en pause de dos sur la nouvelle image, sans erreur ; l’image elle-même vérifiée à l’œil sur la planche. Non vérifié : PC 4K et téléphone (essai de l’auteur).
- ❓ Question posée : animation de demi-tour quand elle change de direction.


## Séance 108 (suite) — 03/12/2026 — Mamie : fin du clignotement, liseré du héros pour tous les PNJ (Claude Code)

**Ce que le joueur voit de nouveau** : la mamie ne clignote plus (ni cheveux, ni éclair sombre sur le torse de profil) ; la mamie, l'agent et l'hôtesse ont le même liseré que le héros (blanc, même épaisseur à l'écran).

**Retour de l'auteur** (« je valide pas ») : 1) de dos à l'arrêt, encore en position de marche ; 2) clignotement des cheveux et du torse ; 3) le liseré des PNJ est-il celui du héros ? Réponses : 1C + un prompt d'image vers vidéo (marche puis arrêt) ; 2D (« la vidéo n'a pas de problème : ne pas effacer de blanc pour rien ») ; 3A.

**Fait** :
- **Clignotement (2)** : l'auteur avait raison. Carte des pixels effacés, image par image : le découpage effaçait, dans certaines images seulement, le col crème du chemisier et des reflets clairs des cheveux (même couleur que le fond crème) ; en jeu, l'étagère sombre se voyait à travers. Nouveau réglage d'outil `cutout.gradMax` : le fond s'arrête aux contours du dessin. Planche mamie reconstruite (`54` images, `2749×3330`, `9,15 Mpx`). Ma 1ʳᵉ piste (mipmaps) était fausse : retirée (réglage ⚙ supprimé).
- **Liseré (3A)** : mesuré : héros blanc `≈ 3,6 px` de scène ; PNJ crème `≈ 2 px`. Nouveau réglage `cutout.outlineColor` ; mamie, agent et hôtesse reconstruits en blanc, `≈ 3,5 px` (agent : écart entre images `2 px` pour tenir dans `4 096 px`). Mêmes images, même ordre : rien d'autre ne change pour eux.
- **De dos (1)** : la 1ʳᵉ image de la vidéo de dos a déjà le pied droit en avant (preuve envoyée) ; image actuelle gardée (1C). Prompt « de dos : marche puis arrêt, pieds joints » (6 s, mode références, Gemini Omni 1.2) ajouté à `_assets_stock/mamie_v1/prompt_video_marche.md`.
- Doc : `tools/README.md` (`gradMax`, `outlineColor`, règle pour reproduire le liseré du héros), Leçon (`docs/ARCHITECTURE.md` §15), `CREDITS.md` (tailles des 3 planches). Comptages : rayon 1 `28,15 Mpx` / `120` images ; accueil `37,28 Mpx` / `124` (budgets `40` / `160`).

**Preuves** : carte de diagnostic (col effacé dans 1 image sur 3 avant, 0 après) ; mesure du liseré (héros, mamie, agent) ; captures envoyées à l'auteur. Tests : `npm test` (319), construction, série E2E complète (137 réussis, 0 échec), puis après retrait des mipmaps `comptages`, `mamie`, `webgl`, `titre`, `autodiag` (30 réussis). Pas de test automatique pour un clignotement : **seul l'essai de l'auteur sur PC 4K et téléphone le prouvera**.

**Incident CI** : la vérification en ligne de `17f9f15` a échoué (Knip : fonction exportée inutilisée, `groundShadowTextures`) ; ce commit n'a donc pas été publié. Mon filtre local cachait la sortie de Knip : corrigé en `6ca81a3` ; désormais je lis le code de sortie de `npm test`, pas seulement le résumé de Vitest.

**Question ouverte** : la marche utilise 1 image sur 2 de la vidéo (12 i/s). Passer à toutes les images (24 i/s) rendrait la marche plus fluide mais dépasserait le budget de `160` images du rayon 1 (≈ `171`) : décision de l'auteur.

## Séance 108 — 03/12/2026 — Mamie : comportement humain, poses immobiles, ombres au sol (Claude Code)

**Ce que le joueur voit de nouveau** : quand la mamie s'arrête, elle se tient vraiment immobile, jambes parallèles (de dos, de face, de profil) ; elle ne s'arrête plus devant un pilier, seulement devant les produits ; quand le héros passe près d'elle, elle attend calmement au lieu de repartir et s'arrêter d'un pas ; le héros ne la traverse plus, il glisse autour d'elle ; la mamie et l'agent de sécurité ont une ombre au sol comme le héros ; plus de blanc sous ses pieds, cheveux lissés quand elle est petite à l'écran.

**Réponses de l'auteur** : 1A (ombre au sol sous la mamie, l'agent et l'hôtesse), 2B (le héros la contourne) ; bugs signalés : jambes en marche à l'arrêt, pause devant un pilier, cheveux qui clignotent, éclair noir sur le torse de profil, blanc sous les pieds.

**Fait** :
- **Planche** (`54` images, `2676×3299`, `8,83 Mpx`) : poses immobiles = 1ʳᵉ image de chaque vidéo de marche (elle y est immobile, jambes parallèles, même fond) ; l'ombre claire du sol retirée au détourage (nouvelle règle « sol clair et peu coloré = fond » en bas de l'image). La vidéo « tour » a été essayée puis écartée : fond plus blanc, cheveux mangés par le détourage.
- **Outil** : `cutout.floorFromRel` / `floorLumMin` / `floorChromaMax` et réglages de détourage par vidéo (`sources.videos.<clé>.cutout`), coupés par défaut (agent et hôtesse inchangés) ; documentés dans `tools/README.md` (avec `holeFromRel` et `minIslandPx`, oubliés en séance 107).
- **Comportement** (`src/core/wanderer.js`) : elle ne repart que si le héros sort d'une zone 1,35 × plus grande que celle qui l'a arrêtée (fin du va-et-vient marche ⇄ attente) ; pauses seulement devant les produits (`pauseLine` `x 790–1770` et `2570–3380`, piliers exclus) ; haltes au hasard dans l'allée (`z ≤ 150`).
- **2B** : `keepOut` (`src/core/wanderer.js`) remet le héros au bord de l'empreinte de la mamie et le fait glisser autour (dévié vers l'avant s'il arrive pile de face) ; réglages ⚙ « Mamie : empreinte au sol » (largeur `30`, profondeur `14`).
- **1A** : ombre au sol (même texture que le héros, générée une fois au démarrage, mêmes réglages ⚙ opacité / contact / taille, taille fixe quelle que soit la pose) sous la mamie et l'agent. **Pas sous l'hôtesse** : elle est derrière le comptoir, ses pieds ne sont pas dessinés (son image s'arrête à la taille) ; une ombre y serait cachée par le comptoir.
- **Cheveux** : mipmaps (versions réduites lissées) sur la planche de la mamie, WebGL seulement, interrupteur ⚙ « Mamie : images réduites lissées (mipmaps) » (pris en compte au prochain chargement du rayon).
- Leçon ajoutée (`docs/ARCHITECTURE.md` §15). Comptages : rayon 1 `79` nœuds, `38` sprites, `120` images, `27,83 Mpx` ; accueil `75` nœuds, `36,78 Mpx` (budgets `40 Mpx` / `160` respectés).

**Preuves** : 6 nouveaux tests dans `tests/unit/wanderer.test.js`, **rouges avant la correction** (2 attentes éclair en 20 min simulées ; pauses à `x 1902` au pied d'un pilier ; `keepOut` absent) et verts après ; `tests/e2e/mamie.spec.js` : nouveau test « le héros ne traverse pas la mamie ; elle a son ombre » (PC, au clavier) ; captures WebGL regardées (ombres sous l'agent et la mamie). Tests lancés : `npm test` (39 fichiers, 319 tests), construction, série E2E complète en local (137 réussis, 62 ignorés selon l’appareil, 0 échec), `comptages.spec.js`.

**Non vérifié ici** : l'éclair noir sur le torse de profil n'a pas été reproduit (planche propre, image par image) ; le scintillement des cheveux et cet éclair ne seront prouvés disparus que par l'essai de l'auteur sur PC 4K et téléphone. Les temps du navigateur de test ne comptent pas.

**À essayer** : la regarder s'arrêter (de dos devant les produits, de face en reculant), passer tout près d'elle au clavier et au clic, comparer les cheveux avec l'interrupteur mipmaps (⚙ Affichage, puis recharger le rayon).

## Séance 107 — 03/12/2026 — Mamie origami qui flâne dans le rayon 1 (Claude Code)

**Ce que le joueur voit de nouveau** : une mamie origami à canne vit dans le rayon 1. Au début, elle est de dos devant l'étagère ; puis elle se promène à son rythme dans tout le rayon (vers le fond comme vers l'avant), de profil (en miroir vers la gauche), de face quand elle vient vers nous, de dos quand elle s'éloigne. Souvent, elle va se planter devant l'étagère et reste de dos quelques secondes à regarder les produits. Si le héros lui barre la route, elle s'arrête, attend un peu, puis part ailleurs. Elle passe devant ou derrière le héros, le chariot et les présentoirs selon la profondeur.

**Fait** :
- **Vidéos** : la 1ʳᵉ vidéo n'avait que 2 pas de profil, sans boucle possible (signalé avant de générer). L'auteur a fourni 3 nouvelles vidéos (profil 15 s, face 6 s, dos 6 s ; prompts dans `_assets_stock/mamie_v1/prompt_video_marche.md`). Boucles trouvées par mesure de ressemblance : profil f153→183, face f74→106, dos f84→123.
- **Planche** `public/art/rayon-essai/mamie-sheet.webp` (aperçu côte à côte et planche contact validés : « 1A 2A 3A 4A 5A, validé, intègre ») : `52` images (profil `15`, face `16`, dos `20`, pause de dos), `12` i/s (`0,083 s` ≤ `0,1 s`), recadrée `2150×3940` (**`8,47 Mpx`** au lieu de `16,46`). Contrôle `check_spritesheet` : `0` trou blanc, `0` bord coupé, `0` doublon, boucles sans saut (écart max/médian ≤ `1,49`).
- **Outil** (`tools/build_npc_spritesheet.mjs`, documenté dans `tools/README.md`, réglages coupés par défaut : hôtesse et agent inchangés) : `cell.align: "video"` (un placement par vidéo), `loop` dans l'aperçu, et 5 réglages de détourage sur fond crème : `bgChromaMax` (le fond crème restait opaque), `tintTolBG` à sens unique (reflets pâles des cheveux plus bleutés que le fond ; le fond est moins bleu à gauche), `bgBlur` (grain), `holeFromRel` (trous vidés seulement dans le bas du corps : les facettes crème des cheveux étaient percées), `minIslandPx` (taches d'ombre isolées au sol). Diagnostic fait par carte des tests qui rejetaient chaque pixel, preuves visuelles avant/après sur fond magenta.
- **Jeu** : `src/core/wanderer.js` (+ `tests/unit/wanderer.test.js`, 10 tests) : promenade à graine, même marche et même recherche de chemin que le héros, buts tirés dans la zone de marche, approche de l'étagère de dos et recul de face, pauses 2–5 s, haltes courtes, attente puis changement de but si le héros barre la route, vue selon la direction à l'écran (avec hystérésis), images qui avancent avec la distance parcourue (pieds qui ne glissent pas). `src/game/mamie.js` : affichage, miroir, niveau de profondeur recalculé (`.5` : entre les niveaux du héros) ; figée pendant un aparté et en pause. Données : bloc `mamie` de `rayon-essai.json`.
- **Vitesse mesurée sur la vidéo** : le pied posé recule d'environ `205 px/s` pour une mamie de `1 052 px` ; à sa taille dans le jeu (`320 px` à l'avant), cela donne **`62 px/s`** (pas de mamie, le héros fait `520`).

**Décisions prises seul (à confirmer)** :
- **Approche de l'étagère** : sans elle, la vue de face n'apparaissait presque jamais (rayon très long, peu profond : trajets presque toujours de profil). Elle longe le rayon, s'avance de dos (`55 px`) vers l'étagère, et recule de face après sa pause.
- **Le héros peut passer à travers elle** (aucune collision pour le héros ; seule elle s'arrête). **Pas d'ombre au sol** (comme l'agent et l'hôtesse).
- Taille : `scale 0,5` (celle de l'aperçu validé), environ 84 % de la taille du héros.

**Vérifié en local (PC Windows)** :
- `npm test` : **39/39 fichiers, 313/313 tests** + Knip `0` ; construction verte.
- Série E2E complète (`npx playwright test`, PC + téléphone simulé + WebGL) : **136 réussis, 0 échec, 61 sautés** (9,2 min), dont le nouveau `tests/e2e/mamie.spec.js` (elle part de sa pause, marche, change d'image ; derrière le héros quand elle est plus loin).
- Le garde-fou « attentes fixes dans les E2E » (`tests/unit/regles.test.js`) a refusé une attente fixe du nouveau test : remplacée par une attente en temps de jeu (`waitGameTime`). Relancés ensuite : `npm test` **39/39, 313/313** ; E2E mamie + fumée (`titre`, `autodiag`) **17 réussis, 0 échec** (3 sautés).
- Comptages du rayon 1 : **`27,47 Mpx`, `120` images** (budget `40` / `160`), `76` nœuds (limite `85`), `36` sprites visibles (limite `40`), `0` élément, canevas ou texture créé en jeu.
- Captures (navigateur de test, PC) : de face en reculant de l'étagère, de profil en miroir vers la gauche, derrière le héros et le chariot.
- **Pas vérifié ici** : PC 4K réel, téléphone réel, diagnostic auto (lancé par l'auteur), ressenti de la vitesse.

**Quoi essayer** : la regarder un moment (pauses, demi-tours, face/dos), se mettre sur sa route, passer devant et derrière elle, la regarder près des présentoirs et du chariot. Réglages ⚙ « Mamie : … » (vitesse, pauses, attente).

**Réglages ajoutés (⚙ Personnage)** : `mamie.maxSpeed`, `acceleration`, `deceleration`, `depthFactor`, `arrivalRadius`, `animSpeed`, `pauseChance`, `pauseMin`, `pauseMax`, `stopMin`, `stopMax`, `waitMax`, `blockX`, `blockZ`.

**À sauvegarder hors PC** : `_assets_stock/mamie_v1/` (vidéos, images de travail, réglages de l'outil), hors Git.

**Proposition pour la suite** : lui donner une petite ombre au sol (et à l'agent et à l'hôtesse) si l'auteur trouve qu'elle « flotte ».

## Séance 106 — 03/12/2026 — Agent de sécurité origami animé, recadrage serré des planches PNJ (Claude Code)

**Ce que le joueur voit de nouveau** : l'agent de sécurité du hall n'est plus un dessin provisoire : c'est le personnage origami de la vidéo de l'auteur, bras croisés, qui cligne des yeux de temps en temps. Quand le héros va vers les portiques, il décroise les bras et lève la main (« Stop ! ») à la vitesse de la vidéo, la tient levée pendant sa bulle (bouche qui bouge si la bulle s'écrit encore une fois le bras tendu), puis la baisse.

**Fait** :
- **Outil** (`tools/build_npc_spritesheet.mjs`, commits `597443b` et `fcd7ac2`) : recadrage serré par image (`"trim": true`), réglages pour un personnage en pied (`align: "neutral"`, `holeTol`, `tintTol`, pauses des allers-retours, aperçu `anchorFrac` / `startSec`), extraction compatible FFmpeg 9.1. Contrôle (`tools/check_spritesheet.mjs`) : `--frames`, `trimCut`, `megapixels`, et `outlineSlits` (fentes remplies par le liseré, informatif).
- **Agent** (aperçu côte à côte validé par l'auteur) : planche recadrée `public/art/accueil/agent-securite-sheet.webp` (`41` images, cadre `540×880` = 1:1 en 4K `Fin`, `13,25 Mpx` au lieu de `19,96 Mpx`), 12 i/s en mouvement (une image vidéo sur deux : `0,083 s` ≤ `0,1 s` ; 10 i/s exacts impossibles avec une vidéo à 24 i/s), quasi-copies fusionnées seulement main tenue levée. Logique dans `src/core/guard.js` (`stepGuardAnim` : repos + clignements à graine, levée, parole à partir du bras tendu, baisse = levée à l'envers depuis là où il en est, « Réduire les animations » = main levée directe sans mouvement).
- **Hôtesse** recadrée : `2520×2560` (`6,45 Mpx`) → `3397×1582` (`5,37 Mpx`), **−1,08 Mpx (−17 %)**, `0 px` d'écart de contour et de centre avec l'ancienne planche (preuve en séance, images replacées dans leur cadre).
- **Jeu** : `src/core/sheet.js` (découpe grille ou recadrée, profil `Léger` compris) + `createSheetView` commun dans `src/scene/placeView.js` (Textures PixiJS `orig` + `trim` : même cadre, même point d'appui) ; `src/game/guard.js` joue la planche ; dessins provisoires `agent-securite*.svg` retirés ; `CREDITS.md` à jour.
- **Accueil mesuré** : `36,78 Mpx` et `124` images (budget fixe `40` / `160`) ; `0` nœud, canevas ou élément créé en jeu.

**Décisions prises seul (à confirmer)** :
- « Validé, intègre » pris comme les 3 recommandations : **1A** liseré gardé dans les fentes étroites, **2A** clignement tel quel, **3A** l'agent est déjà à sa place à l'arrivée (`post = stand` ; la logique de déplacement reste dans le code, pilotée par les données).
- **Place de l'agent `x 680 → 575`** : sa main levée s'étend de `136 px` vers la droite et passait derrière le portique avant (capture). À 575, la main se voit devant les portes vitrées (captures PC, téléphone, WebGL).

**Vérifié en local (PC Windows)** :
- `npm test` : **38/38 fichiers, 298/298 tests** + Knip `0` ; `npm run build` vert.
- Série E2E complète en local (`npx playwright test --reporter=dot`, PC + téléphone simulé + WebGL) : **132/132 verts, 0 échec, 61 sautés** (8,0 min) ; tests de l'agent (A6) et des comptages mis à jour (place `x = 575`).
- Captures pendant le « Stop ! » (canevas PC, téléphone simulé, WebGL local) : main visible, bulle au-dessus de la tête, taille cohérente avec le héros et l'hôtesse.
- Contrôle des planches : hôtesse **OK** ; agent : `0` bord coupé, `0` coupure du recadrage, yeux fermés OK, séquences sans doublon (stop `2,15`, parole `2,09`), `38` fentes de liseré reconnues, **`4` petites zones blanches restantes (`35–76 px`)** vérifiées au zoom : liseré refermé par un trait gris (pas du fond) ; le contrôle reste donc en échec sur ce seul point.
- **Pas vérifié ici** : PC 4K réel, téléphone réel (Oppo Reno 2), diagnostic auto (lancé par l'auteur).

**Quoi essayer** : aller vers les portiques (bulle, main levée, retour), forcer contre la barrière (« Stop ! »), ⚙ « Agent de sécurité : vitesse des animations » (1 = vidéo), « Réduire les animations ».

**Réglages ajoutés (⚙)** : `guard.animSpeed`, `guard.blinkMin`, `guard.blinkMax`.

**Correction après l'essai de l'auteur (« il ouvre la bouche alors que la bulle est fermée »)** :
- Cause : dans la vidéo, il parle en levant la main ; 4 images de la levée ont la bouche ouverte (`25`, `26`, `28`, `31`, repérées au zoom sur les 41 bouches) et la descente les rejoue à l'envers après la bulle.
- Correction : ces images sont marquées dans les données (`mouthOpen`) et ne sont montrées que pendant que sa bulle s'écrit ; sinon l'image bouche fermée voisine prend leur place et leur durée (le bras ne revient jamais en arrière ; bras déjà tendu sur ces images, écart minime).
- **2ᵉ retour de l'auteur (« toujours le problème » quand le héros et l'agent reprennent leur place)** : enregistrement image par image dans le jeu, puis gros plan des lèvres (×6) : 3 autres images ont les lèvres entrouvertes (`27`, `29` et surtout `32`, la main tenue levée) ; montrées à la suite (32, 30, 29, 27), elles faisaient encore parler l'agent. Liste complétée (`mouthOpen` : `25` à `29`, `31`, `32`) : hors bulle en train de s'écrire, il tient la main levée sur l'image `30` (même bras, bouche fermée) puis descend par `24`, `23`… Test « lèvres entrouvertes » **rouge avant, vert après**.
- Preuve : `tests/unit/guard.test.js` « bouche fermée hors de sa bulle » **rouge avant, vert après** ; Leçon ajoutée (`docs/ARCHITECTURE.md` §15). `npm test` **38/38 fichiers, 303/303** ; E2E de l'agent, des comptages et de fumée (`titre`, `autodiag`) : **24 réussis, 0 échec** (12 sautés) après la 2ᵉ correction. À revoir à l'œil par l'auteur sur PC.

**Proposition pour la suite** : décider de la vitesse de levée (≈ 2 s jusqu'au bras tendu : la bouche bouge rarement car la bulle a fini de s'écrire avant).

## Séance 105 — 03/12/2026 — Outil générique de fabrication de planche PNJ (`tools/build_npc_spritesheet.mjs`)

**Fait** :
- **`tools/build_npc_spritesheet.mjs`** (`npm run build:npc -- --config <json>`, sans chemin personnel ni dépendance nouvelle) : réunit extraction FFmpeg, détourage fond uni + vidage des trous internes fermés (zone yeux propre au personnage), clignements haute résolution (teinte peau locale), recadrage buste (`cropMode: "bust"`) ou en pied (`cropMode: "full"` pour l'agent de sécurité), recalibrage HSL, netteté 3×3, liseré papier blanc, durées exactes tirées des numéros vidéo, planche WebP, planche contact, zoom clignement, bloc JSON `sheet` et aperçus côte à côte `.gif` / `.webp`.
- **`tools/README.md`** : documentation complète + exemple JSON exact utilisé pour l'hôtesse d'accueil + guide d'adaptation pour l'agent de sécurité.
- **Vérification de reproduction** : `npm run build:npc -- --config _assets_stock/hotesse_v1/hotesse_config.json` reproduit `public/art/accueil/hotesse-sheet.webp` **octet pour octet** (même SHA-256 `60192B0C...7AF2FD6A3`, `364` trous blancs vidés) et génère l'aperçu côte à côte `.gif` / `.webp`.

**Vérifié en local (PC Windows)** :
- `npm test` (Vitest `37/37`, `287/287` + Knip `0`), `npm run build`, et E2E de fumée (`titre.spec.js`, `autodiag.spec.js`) : **100 % verts**, `0` erreur console.

**Prochaine étape** : remplacer l'agent de sécurité provisoire par son sprite origami (Claude Code prend la suite avec `tools/build_npc_spritesheet.mjs` et `tools/check_spritesheet.mjs`).

---

## Séance 104 (clôture) — 03/12/2026 — Preuve A5a ×100, règles `DIRECTION_ARTISTIQUE`, budgets fixes `40 Mpx / 160` images et seuil PC `≤ 1 s`

**Fait** :
- **Preuve renforcée `A5a : Scanette sans panier`** (`--project=pc --repeat-each=100 --workers=2`) : **`100/100` verts (`0` échec, 9,5 min)**.
- **`docs/DIRECTION_ARTISTIQUE.md`** : méthode du héros mise à jour (« zone protégée des yeux propre à chaque personnage » au lieu de `y < 200`, valable pour tous les personnages) ; section **PNJ immobiles** complétée avec (a) conditions des vidéos sources (fond uni, caméra fixe ; sinon le signaler avant de forcer) et archivage sans le son dans `_assets_stock/<personnage>/` avec rappel de la sauvegarde hors PC, (b) calcul du budget de la planche avant intégration, cases recadrées au plus près et respect du budget du lieu, (c) « réduire les animations » fige l'attente sur la pose neutre.
- **Budgets fixes (décision `1A` de l'auteur)** :
  - `tests/e2e/comptages-limites.json` : `megapixels = 40` et `images = 160` pour chaque lieu (`rayon-essai`, `accueil`, `rayon-2`), toutes les alarmes de dérive gardées strictes (`0` créé/canevas/DOM/lecture pixel/`RenderTexture` en jeu, `layers` et `stageNodes` inchangés).
  - Diagnostic auto (`src/config.js`, `src/data/aide-reglages.json`, `src/core/autodiag.js`, `tests/unit/autodiag.test.js`) : ajout du seuil **`autodiag.maxPlaceLoadMs = 1000`** (« pire chargement d'un lieu ≤ 1 s sur PC ») intégré au verdict PC (`placeLoad`).
  - `.agents/rules/scene.md` et `docs/SUIVI.md` mis à jour (accord auteur requis en cas de dépassement des budgets fixes `40 Mpx / 160` images ou d'une alarme de dérive ; note agent de sécurité alignée).

**Vérifié en local (PC Windows)** :
- `npm test` (Vitest + Knip) : **37/37 fichiers, 287/287 tests verts**, `0` code mort. `npm run build` vert.
- `A5a : Scanette sans panier` ×100 : **`100/100` verts**.
- Série E2E complète en local (`193` tests) : **`132/132` verts (`0` échec, `61` sautés)**.

---

## Séance 104 (suite) — 02/12/2026 — Fiabilisation des 2 tests E2E intermittents (`a1.spec.js`) après essais différentiels `38a0772` vs `f8121b2`

**Enquête différentielle (`--repeat-each=30 --workers=2`)** :
- CI sur `f8121b2` (run `46981330666`) : verte (`tests` 6m40s + `publication` 10s).
- **`[pc] A5a : Scanette sans panier` (`a1.spec.js:881`)** : `29/30` (`1` échec L887 `hero().z > 200`) sur `38a0772` vs `30/30` sur `f8121b2` (`1` échec pendant la série complète). **Cause hors hôtesse v5** : ce second test A5a utilisait encore `pastGates` + `ArrowUp` en boucle ouverte (non migré en séance 92) ; sous charge CPU, `ArrowRight` dépassait `x = 1678` (bord élargi de l'obstacle `Plante et paniers rouges` depuis `90e5e7b`), bloquant `ArrowUp` à `z = 190 < 200`.
- **`[telephone] Panier : double toucher sur une carte` (`a1.spec.js:957`)** : `27/30` (`3` échecs) sur `38a0772` **et** `27/30` (`3` échecs) sur `f8121b2` (test lancé dans `rayon-essai` via `?depart=panier-plein`, sans l'hôtesse). **Cause hors hôtesse v5** : 4 appels Playwright séquentiels (`c.tap`, `boundingBox`, `.card-flip.tap`, `touchscreen.tap`) + `waitForTimeout(60)` + `waitForTimeout(40)` dépassaient les `350 ms` de l'animation CSS d'ouverture.

**Corrigé & prouvé** :
- `tests/e2e/a1.spec.js` : migration de `A5a` L881 en boucle fermée (`walkHorizontalUntil` dans `x ∈ [1380, 1620]` hors obstacle avant `ArrowUp`, puis `walkHorizontalUntil` sur `pickup === 0`) ; dans `Panier` L957, mesure `boundingBox()` avant le 1ᵉʳ toucher, suppression des 2 `waitForTimeout` (`FIXED_WAIT_LIMIT` abaissé `59 → 57` dans `tests/unit/regles.test.js`), lecture `w`/`big` en un seul `evaluate`. Leçon ajoutée dans `docs/ARCHITECTURE.md` §15.
- Preuve après correctif (`--repeat-each=30 --workers=2`) : **`90/90` verts (`0` échec)** (`30/30` sur `A5a` PC, `30/30` sur `Panier` PC, `30/30` sur `Panier` téléphone).
- `npm test` (`37/37`, `287/287` + Knip `0`), `npm run build` et **série E2E complète en local (`193` tests)** : **100 % verts (`0` échec)**.

---

## Séance 104 — 02/12/2026 — Hôtesse d'accueil v5 (12 i/s en mouvement, natif 4K Fin, durées exactes vidéo, outil de contrôle & règles PNJ immobiles)

**Fait** :
- **Planche unique WebP (`public/art/accueil/hotesse-sheet.webp`, `2 520 × 2 560 px`, `1 345 Ko`, q92, `6,45 Mpx`)** : 72 cellules `280 × 320 px` (`9 × 8`, 0 case vide, ratio **1:1 exact sur écran 4K en profil `Fin`** à `scale: 0,50`, `anchor: [116, 306]`). Contenu : 1 pose neutre (`f93`), 2 poses clignement haute résolution (`mi-clos`, `fermé`, teinte peau locale, lunettes et sourcils intacts), 9 images *Regard droite* (`12,0 i/s`, `1,75 s`), 9 images *Regard gauche* (`12,0 i/s`, `1,75 s`), 42 images *Cheveux* (`12,0 i/s`, `4,50 s` avec 2 pauses fusionnées `0,25 s` et `0,83 s`), 9 images *Parole* en ping-pong (`12,0 i/s`, `1,33 s`, bouche fermée au silence). `364` trous blancs internes vidés (bras-tête + coude-taille), liseré papier blanc conservé partout.
- **Outil unique de contrôle (`tools/check_spritesheet.mjs`, `npm run check:spritesheet`, `tools/README.md`)** : vérifié sur `public/art/accueil/hotesse-sheet.webp` → `0` trou blanc interne, `0` pixel blanc dans les yeux sur `2 Cligne fermé` testée **sans protection des yeux**, `0` bord coupé, `0` doublon exact, rebouclage de parole `1,17×`.
- **Logique pure & hasard à graine (`src/core/rng.js`, `src/core/hotesse.js`, `src/game/hotesse.js`, `src/data/places/accueil.json`)** : générateur déterministe Mulberry32 (`createRng`), machine d'animation à durées par image tirées des numéros vidéo (`stepHotesseAnim`), pose neutre + clignements `0,15 s` + double clignement occasionnel, gestes séparés à intervalles réalistes (4–9 s, sans répétition immédiate), parole en boucle refermée au silence, et « Réduire les animations » (attente figée sur `0`, parole ÷2).
- **Réglages (`src/config.js`, `src/data/aide-reglages.json`)** : remplacement de `idleFps` / `talkFps` par un **multiplicateur unique** `hotesse.animSpeed = 1` (`1 = vitesse exacte de la vidéo`), + intervalles `gestureMin/Max`, `blinkMin/Max`, `doubleBlinkChance`.
- **Règles permanentes & suivi (`docs/DIRECTION_ARTISTIQUE.md`, `docs/ARCHITECTURE.md` §15, `docs/SUIVI.md`, `tests/e2e/comptages-limites.json`)** : nouvelle section **PNJ immobiles** (`≤ 0,1 s` / `10–12 i/s` en mouvement, quasi-copies fusionnées uniquement dans les pauses, taille 1:1 en 4K `Fin`, contrôle `tools/check_spritesheet.mjs`), Leçon ajoutée en §15, note dans `SUIVI.md` pour viser un budget plus économe sur l'agent de sécurité, et plafond `accueil.megapixels` relevé de `20` à **`26 Mpx`** (`24,71 Mpx` mesurés + 5 % de marge) après diagnostic auto PC `OK` de l'auteur.

**Temps de chargement des transitions avant / après (PC réel WebGL GTX 970, `1600×900`, build prod, médiane sur 5 allers-retours)** :
- **Vers l'accueil (`rayon-essai → accueil`)** : `lastTransitionMs` **`230 ms` → `365 ms`** (`+135 ms`, 1ᵉʳ passage `291 → 437 ms`) ; transition complète (fondu `340 ms` inclus) **`530 ms` → `658 ms`** (`+128 ms`).
- **Depuis l'accueil (`accueil → rayon-essai`)** : `lastTransitionMs` **`134 ms` → `148 ms`** (`+14 ms`) ; transition complète **`451 ms` → `465 ms`** (`+14 ms`).

**Diagnostic auto PC réel de l'auteur (`Fin`, `2560×1440 px`, PixiJS WebGL, 7 400 images en 123,3 s)** :
- **`60,0 i/s`**, **p95 `16,8 ms`**, **`0` image > 33 ms** (hors transitions), calcul JS **p95 `0,70 ms`**, transitions moy **`209 ms`** (pire `rayon-essai → accueil` : **`330 ms`**), mémoire A/R `26 → 28 Mo` (`+1,4 Mo`, `Δimg 0`, `RT 0`), `0` erreur console → **Verdict : OK**.

**Vérifié en local (PC Windows)** :
- `npm test` (Vitest + Knip) : **37/37 fichiers, 287/287 tests verts**, 0 code mort. `npm run build` vert.
- Série E2E complète en local (`193` tests) + relance `comptages.spec.js`, `titre.spec.js`, `autodiag.spec.js` après passage du plafond `accueil` à `26 Mpx` : **100 % verts**, `0` erreur console (`webgl.spec.js` `3/3` vert sur GTX 970, mémoire 5 allers-retours `0` fuite).

**Prochaine étape** : remplacer l'agent de sécurité provisoire par son sprite origami (budget plus économe), puis revoir le chariot (**A8**).

---

## Séance 103 — 02/12/2026 — Hôtesse d'accueil origami animée (planche unique 24 images, `1A + 2A + 3A`)

**Fait** :
- **Sources archivées sans audio** dans `_assets_stock/hotesse_v1/` (`hotesse_face.jpg`, `blonde_regarde.mp4`, `blonde_qui_parle.mp4`, `planche_contact.png`).
- **Planche unique WebP (`public/art/accueil/hotesse-sheet.webp`, `1 680 × 976 px`, `370 Ko`, q96)** : 24 cellules `280 × 244 px` en grille `6 × 4` (1 pose de référence face + 15 attente regards/cheveux `MAD min 0,96` + 8 parole `MAD min 2,67`, 0 doublon), détourage strict + trous internes vidés (triangle bras/tête) + recalibrage HSL sur l'image de face + netteté 3×3 + liseré papier blanc continu, alignées au même cadre et au même point d'appui (ligne de ceinture sur le comptoir). Inscrite dans `CREDITS.md` (« générées à l'aide de Gemini omni et gemini neon »).
- **Logique pure (`src/core/hotesse.js`, `tests/unit/hotesse.test.js`)** : `hotesseFrame` gère la boucle d'attente, la bascule immédiate sur la boucle de parole pendant l'écriture de sa bulle (`voices.typing()`), et l'option « Réduire les animations » (attente figée sur la pose de face `0`, parole ralentie ÷2, choix `3A`). Retrait du miroir gauche/droite (`hotesseFacing`, choix `2A`).
- **Affichage & réglages (`src/scene/placeView.js`, `src/game/hotesse.js`, `src/main.js`, `src/data/places/accueil.json`, `src/config.js`, `src/data/aide-reglages.json`)** : découpe des 24 sous-textures une seule fois au chargement de l'accueil (0 allocation en jeu, libérées au départ), réglages `hotesse.idleFps = 4.5` et `hotesse.talkFps = 9` dans `⚙`.
- **Budget `accueil`** : **+0 image** (remplace `hotesse.svg` → reste dans `132`) et **≤ 20 Mpx** (aucun plafond relevé).

**Vérifié en local (PC Windows)** :
- `npm run build` vert · `npm test` : **36 fichiers, 283/283 tests verts** (dont `hotesse.test.js`, contrôle `CREDITS.md` et Knip).
- E2E ciblés + comptages + fumée (`comptages.spec.js`, `a8.spec.js`, `titre.spec.js`, `autodiag.spec.js`) verts, 0 erreur console.
- À vérifier par l'auteur à l'œil sur PC et smartphone (fluidité des deux boucles derrière le comptoir, synchronisation bulle/parole, et option « Réduire les animations »).

**Prochaine étape** : remplacer l'agent de sécurité provisoire par son sprite origami, puis revoir le chariot (**A8**).

---

## Séance 102 — 02/12/2026 — Empreinte au sol du héros (polygone rétréci en perspective dans `compileMask`) + affichage `F4`

**Choix technique** : polygone rétréci une seule fois au chargement dans `compileMask` (façon « rayon d'agent »), avec décalage des deux extrémités de chaque bord selon `scaleAt(z)` (exact sur les murs verticaux, horizontaux et obliques). Zéro calcul supplémentaire en jeu, aucune retouche de `movement.js`, `pathfinding.js`, `chariot.js` ni `pile.js`.

**Fait** :
- **`src/core/walkmask.js`** : `compileMask(data, footprint)` rétrécit `area` vers l'intérieur et grossit chaque `obstacle` vers l'extérieur selon `{ rx, rz, scaleAt }` (1 itération de point fixe sur `z'` + biseau anti-pointe) ; `updateMaskFootprint` recalcule en place lors d'un réglage dans `⚙` sans réactiver un obstacle déjà retiré (pile tombée).
- **Réglages (`src/config.js`, `src/data/aide-reglages.json`)** : ajout de `walk.footRadiusX = 46` (demi-largeur à échelle 1, choix `2A`) et `walk.footRadiusZ = 20` (demi-profondeur à échelle 1), exposés et expliqués dans `⚙` (effet immédiat en direct).
- **Affichage `F4` (`src/scene/debugMask.js`, `src/main.js`, `src/scene/placeView.js`, `src/game/places.js`)** : affiche le sol visuel brut (vert/rouge), la limite praticable du centre des pieds (pointillés jaune/or), et l'ovale exact sous les chaussures du héros (transformation seule, 0 `Graphics.clear()` par image, construit paresseusement à l'activation de `F4`).
- **Dégagements hors-écran des sorties (`accueil.json`, `rayon-essai.json`, `rayon-2.json`)** : prolongement hors-champ des bords de sortie (`accueil` à droite `2980`, `rayon-essai` à gauche `-340`, arche `+10` à `z = 345`, `rayon-2` sortie retour hors-écran `z = -285`, et `hotesse.talkZ = 200`) pour que toutes les sorties restent franchissables avec l'empreinte active.
- **Obstacles du Rayon 1 recalés au ras visuel (`rayon-essai.json`)** : retrait des anciennes marges manuelles sur `Présentoir Crousti-Gouffre` n°1 (`662..838, z 110..162`), `Présentoir Crousti-Gouffre` n°2 (`2562..2738, z 110..162`) et `Chariot abandonné` (`1325..1505, z 108..146`), mesurés sur leurs SVG à `scale 0.80` (la petite table et plante+paniers étaient déjà justes).
- **Agent de sécurité (`src/core/guard.js`, `src/game/guard.js`)** : la distance à la barrière est mesurée depuis le bord gauche des pieds (`hero.x - footRx - barrierX`) afin que « Stop ! » continue de se déclencher quand les chaussures touchent les portiques (testé dans `tests/unit/guard.test.js`).
- **Preuve avant / après (`tests/unit/footprint.test.js`, `tests/unit/pathfinding.test.js`)** :
  - **Avant** : `2/3` tests en échec sur les 4 cas des captures de l'auteur (arche, pilier, mur bleu gauche, accueil) et sur le garde-fou général de débordement.
  - **Après** : `4/4` tests verts (0 débordement sur l'ensemble des lieux présents et futurs, toutes les sorties/arrivées/bords/`standAt` franchissables et atteignables) + garde-fou général sur grille fine (`pathfinding.test.js`) vert en mode brut **et** en mode empreinte.
- **Documentation (`docs/ARCHITECTURE.md`)** : règle permanente inscrite en §11 et Leçon ajoutée en §15.

**Vérifié en local (PC Windows)** :
- `npm run build` vert · `npm test` : **36 fichiers, 283/283 tests verts** + Knip vert.
- Suite E2E complète (14 fichiers, PC, téléphone simulé, WebGL : **132 réussis, 61 sautés, 0 échec** ; ajustements de seuils de tests E2E dans `a1.spec.js`, `a7.spec.js` et `a8.spec.js` pour tenir compte du nouveau bord élargi des obstacles et du bord avant du rayon 2).
- À vérifier par l'auteur à l'œil (`F4`) sur PC et smartphone (ajustement éventuel au pixel près de `walk.footRadiusX` et `walk.footRadiusZ` dans `⚙`).

**Prochaine étape** : essai à l'œil (`F4`) par l'auteur sur PC et smartphone, puis suite du jeu (finitions/refonte chariot **A8** ou prototype **B**).

---

## Séance 101 — 02/12/2026 — Élargissement des zones de marche au plus près des décors (accueil, rayon 1, rayon 2)

**Fait** :
- **`src/data/places/accueil.json`** : zone de marche remontée au ras du comptoir `i Accueil` et des Scanettes (`z = 224` au lieu de `206`, pente de la barrière de l'agent conservée), couloir central élargi devant le pilier droit (`[2180, 270] → [2245, 270]`, zone entourée par l'auteur) et le présentoir bleu (`z = 240` jusqu'à la sortie droite, `exits.zone` alignée à `z = 240`).
- **`src/data/places/rayon-essai.json`** : pied des étagères du fond et piliers d'arche remontés à `z = 276` (au lieu de `264`), mur biais gauche suivi au pixel (`[0, 228] → [130, 244] → [555, 276]`), bord droit élargi (`x = 3555` au lieu de `3510`), arche centrale ouverte sur toute la largeur visuelle du seuil blanc (`x = 1995..2345` au lieu de `2050..2290`, zone entourée par l'auteur), déclencheur de sortie conservé au fond du prolongement (`z = 310..335`, centré sur `x = 2170`).
- **`src/data/places/rayon-2.json`** : même mur biais gauche (`[45, 232] → [130, 244] → [555, 276]`) et pied d'étagères (`z = 276`) que le rayon 1, bords gauche/droit élargis (`x = 45..3555`), ouverture retour devant alignée sur la gondole (`x = 2045..2295`), arrière de l'obstacle `Pile de cartons` remonté à `z = 282` pour rester collé à l'étagère sans fente.

**Vérifié en local (PC Windows)** :
- Vérification visuelle des 3 polygones superposés aux décors `.webp` (au pixel près sur les bases de murs, piliers, arches et comptoir).
- `npm run build` vert · `npm test` : **35 fichiers, 278/278 tests verts** (dont le garde-fou général sur grille fine `pathfinding.test.js` et la symétrie des passages `places.test.js`) + Knip vert.
- E2E ciblés + fumée (`a7.spec.js`, `titre.spec.js`, `autodiag.spec.js`, PC + téléphone simulé) : **19 réussis, 7 sautés, 0 échec** (1,3 min, 0 erreur console).
- À vérifier par l'auteur à l'œil (`F4`) sur PC et smartphone.

**Prochaine étape** : essai à l'œil (`F4`) par l'auteur sur PC et smartphone, puis suite du jeu (finitions/refonte chariot **A8** ou prototype **B**).

---

## Séance 100 — 02/12/2026 — Outillage : 4 workers Playwright en CI et règle allégée avant push

**Fait** (`4b5f28d`) :
- **`playwright.config.js`** : passage à `workers: process.env.CI ? 4 : undefined` (4 workers en CI uniquement, réglage local inchangé).
- **`GEMINI.md` (« Git »)** : remplacement de l'ancienne règle par la règle allégée avant push (`npm test`, build, E2E de la partie modifiée + fumée `titre.spec.js` et `autodiag.spec.js` ; série E2E complète en local si le changement touche la boucle du jeu, le moteur d'affichage, les entrées ou le chargement des lieux ; la CI exécute la série complète et bloque la publication en cas d'échec).
- **`.agents/skills/fin-seance/SKILL.md`** : renvoi vers la règle de `GEMINI.md` (« Git », « Avant de pousser ») sans la recopier.

**Mesure avant / après en CI GitHub Actions (3 passages complets sur `4b5f28d`)** :
- **Avant (2 workers, run `46858408397` sur `242a816`)** : workflow total **8 min 21 s** · job `tests` **8 min 00 s** · Playwright **7 min 25 s**.
- **Après (4 workers, 3 passages sur `4b5f28d`)** :
  - Passage 1 (`46863243836`, push) : total **5 min 25 s** · `tests` **5 min 05 s** · Playwright **4 min 35 s** → vert
  - Passage 2 (`46864233821`, relance manuelle) : total **5 min 56 s** · `tests` **5 min 32 s** · Playwright **4 min 55 s** → vert
  - Passage 3 (`46865291498`, relance manuelle) : total **5 min 50 s** · `tests` **5 min 30 s** · Playwright **4 min 50 s** → vert
- **Bilan** : **3/3 verts**, aucune instabilité ; moyenne totale **5 min 44 s** (**−31 %**, ~2 min 37 s gagnées) et Playwright **4 min 47 s** (**−35 %**, ~2 min 38 s gagnées).

**Vérifié en local (PC Windows)** :
- `npm run build` vert · `npm test` : **35 fichiers, 278/278 tests verts** + Knip vert.
- Test de fumée E2E (`tests/e2e/titre.spec.js` et `tests/e2e/autodiag.spec.js`, PC + téléphone simulé) : **13 réussis, 3 sautés, 0 échec** en 49,2 s, 0 erreur console.
- Serveur local de développement actif : PC `http://localhost:5173/` · Wi-Fi smartphone `http://192.168.219.201:5173/`.
- Publication GitHub Pages : `https://sidjel.github.io/paper-cart/?v=4b5f28d` (et le commit de ce journal juste après).

**Prochaine étape** : décider d'éventuelles optimisations complémentaires des tests et de la CI (découpage en jobs parallèles `--shard`, `fullyParallel`, cache Chromium, suppression du double build CI) ou revenir à la vérification visuelle `F4` des zones de marche.

---

## Séance 99 — 02/12/2026 — Correctif détours au clic/doigt (`pathfinding` : coins rentrants du sol) + garde-fou sur grille fine

**Méthode suivie** : `.agents/skills/debogage/SKILL.md` (reproduction avant correctif, preuve rouge → verte, Leçon dans `docs/ARCHITECTURE.md` §15).

**Fait** :
- **Preuve avant correctif (`tests/unit/pathfinding.test.js`)** : ajout des 3 cas reproduits (`accueil` `(2000,310)→(2600,180)`, `rayon-essai` `(2380,255)→(2170,315)`, `rayon-2` `(2450,-180)→(2170,-235)`) + garde-fou général indépendant (plus court chemin Dijkstra sur grille fine 8-connexe pour tous les lieux présents et futurs de `src/data/places/`) → **4/4 tests en échec avant correctif (`68` détours détectés sur `accueil`, `rayon-essai` et `rayon-2`)**.
- **Correctif (`src/core/pathfinding.js`)** : `cornerNodes(mask)` inclut désormais les **coins rentrants (concaves)** de `mask.area` en plus des coins saillants des obstacles, poussés vers l'intérieur du sol (vérification des deux côtés de la bissectrice, conservation du côté praticable). Zones de marche des JSON non modifiées (choix `1B` : l'auteur vérifiera à l'œil avec `F4` après le correctif).
- **Preuve après correctif** : `tests/unit/pathfinding.test.js` passe à **10/10 verts (`0` détour)** ; aucune régression sur les trajets E2E (`accueil`, `A7`, `autodiag`, `comptages`).
- **Documentation (`docs/ARCHITECTURE.md`)** : Leçon ajoutée en §15 (précisant que la correction S67 ne couvrait que `nearestWalkable`, pas les points de passage) ; règle de tracé des zones de marche (`F4`, base visuelle murs/piliers, largeur d'ouverture, déclencheur au fond du prolongement) ajoutée en §11.

**Vérifié en local (PC Windows)** :
- `npm run build` vert · `npm test` : **35 fichiers, 278/278 tests verts** + Knip vert.
- `npm run test:e2e -- --reporter=dot` : suite Playwright complète (PC, téléphone simulé, WebGL) verte.
- À vérifier par l'auteur à l'œil (avec `F4` sur PC et smartphone) : fluidité des trajets autour des piliers/arches et éventuel élargissement des zones de marche.

**Prochaine étape** : vérification visuelle `F4` par l'auteur (élargir ou non les passages d'`accueil` et `rayon-essai`), puis suite du jeu (finitions/refonte chariot **A8** ou prototype **B**).

---

## Séance 98 — 02/12/2026 — Outillage P3.1, P3.2 (abandonné) et P3.3

**Fait** :
- **P3.1** : ajout dans `tests/unit/regles.test.js` d'un contrôle sans dépendance qui échoue si une image ou un son de `public/art/` ou `public/audio/` (`[TEMP]` compris) n'est pas cité dans `CREDITS.md` (gère chemins complets, noms dans le dossier de la ligne, plages `a-1..a-6`, dossier `placeholder/` `.svg` et comptage exact des sprites `heros-test/`).
- **P3.3** : `tools/README.md` complété en version courte (installation locale MCP Krita `0.2.2`, plugin Krita, FFmpeg, usage et paramètres de `tools/video_to_sprites.ps1`, sans chemin personnel ni secret).
- **P3.2 (hook `pre-push`)** : abandonné sur décision de l'auteur (déjà couvert par `fin-seance` et la CI) ; P3.1 (`✅`), P3.2 (`❌ abandonné`) et P3.3 (`✅`) archivés dans `docs/SUIVI-archive.md` et retirés de `docs/SUIVI.md`.

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 274/274 tests verts** (dont `regles.test.js` 11/11 avec contrôle `CREDITS.md`) + Knip vert. (`npm run build` et E2E couverts par la CI GitHub Actions.)

**Prochaine étape** : correction des détours au clic/doigt (`pathfinding` coins concaves + ajustement des zones de marche) après validation du diagnostic par l'auteur.

---

## Séance 97 — 02/12/2026 — Étape P2.4 validée (PixiJS v8 sur appareil : `d83771a`)

**Validation de l'auteur (essais à l'œil sur `d83771a` : tout est OK)** :
- Procédure `valider` appliquée : **PixiJS v8 validé sur appareil : `d83771a`** (inscrit dans le tableau « Étapes validées » ci-dessus et dans `docs/PROTOTYPES.md`).
- Essais réels validés par l'auteur sur `d83771a` : absence de clignotement à froid, vraie manette physique et entrées, retour propre après mise en veille (`webglcontextlost`), transitions joueur normales (y compris la remarque Claude Code sur `sm.is('play') && !places.busy`).
- `docs/SUIVI.md` et `docs/SUIVI-archive.md` : **P2.4**, **clignotement à froid au 1ᵉʳ lancement** et **vraie manette / entrées** passés en `✅` et archivés ; mention « essai d'A7 sur PC » rattachée à la ligne `👀` du Rayon 2 / ouvertures A7 pour ne rien perdre.

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 273/273 tests verts** (dont `regles.test.js` 10/10 : liens vérifiés) + Knip vert. (`npm run build` et E2E non relancés en local pour ce commit purement documentaire, couverts par la CI GitHub Actions.)

**Prochaine étape** : au choix de l'auteur — étapes optionnelles **P3.1–P3.3** (`CREDITS.md` auto, hook `pre-push`, doc MCP Krita) ou reprise directe du jeu (finitions / refonte du chariot **A8**, puis prototype **B**).

---

## Séance 96 — 01/12/2026 — Étape P2.3 close (1–4/4) : diagnostic automatique multi-lieux, plafonds de comptages validés et ménage dev

**Fait** :
- **Étape 1 (`ff09d2a`)** : logique pure `src/core/autodiag.js`, seuils du verdict dans `src/config.js` + `src/data/aide-reglages.json`, et 8 tests unitaires `tests/unit/autodiag.test.js` (vérifiés par Claude Code).
- **Étape 2 (`607787d`)** : pilote en jeu `src/debug/autodiag.js` et interface `src/ui/autodiag.js` branchés dans `src/debug/measure.js` et `src/main.js` (1 profil par lancement sans changer la résolution en mémoire ni écrire dans `localStorage` ; sélecteur PC `Fin` / téléphone `Léger` par défaut / `Normal` au choix ; verdict calcul JS sur le 95e percentile ; transitions mesurées à part ; plein écran exigé sur PC aussi avec taille de rendu réelle ; rapport court copiable avec « Recharger la partie » ; vérifiés par Claude Code).
- **Point à surveiller (remarque Claude Code sur `607787d`)** : dans `src/main.js`, le bloc affichage/voix/sorties en fin de `frame()` est désormais conditionné par `sm.is('play') && !places.busy`, ce qui saute cette passe sur l'image exacte où une transition démarre. Hors périmètre strict du diagnostic et probablement sans effet visible, mais **à surveiller au premier essai joueur d'une transition**.
- **Étape 3 (`d176776`)** : ajout de `tests/e2e/autodiag.spec.js` (mode `court`, PC uniquement, 0 attente fixe ajoutée) vérifiant le bouton dans `⚙ → Diagnostic`, le parcours complet, le rapport court, l'absence d'écriture `localStorage` et 0 erreur console ; relevé des comptages PixiJS v8 sur `accueil` et `rayon-2`.
- **Étape 4 (ce commit — clôture de P2.3)** :
  - **Plafonds validés** inscrits dans `tests/e2e/comptages-limites.json` (01/12/2026, accord explicite de l'auteur) : `accueil` (`82 / 5 / 36 / 132 / 20 / 0`, mesuré `72 / 5 / 31 / 125 / 18,29 / 0`) et `rayon-2` (`75 / 5 / 28 / 125 / 21 / 0`, mesuré `63 / 5 / 23 / 117 / 18,83 / 0`).
  - **Positions du parcours migrées dans les JSON des lieux** (`accueil.json`, `rayon-essai.json`, `rayon-2.json` sous `autodiag`, remplaçant les anciens blocs `bench`/`diagnostic` ; anciens blocs retirés de `salle-test.json`) avec la même preuve de praticabilité dans `tests/unit/autodiag.test.js` et `tests/unit/bench.test.js` (`placeWalkRoute` réutilisé par `tests/e2e/comptages.spec.js`).
  - **Ménage de l'onglet Diagnostic** (décision 2A + maintien du mécanisme d'interrupteur ponctuel) : retrait des anciens outils obsolètes (test rapide T0/T1/T2, essai son long, ancien banc par lieu UI et ses 5 anciens interrupteurs DOM, 12 réglages `bench.*`/`quick.*` dans `src/config.js` et `src/data/aide-reglages.json`) ; conservation de **DBG (`F3`)**, **Départ (`⚙ → Départ`)** et du registre ponctuel `EXPERIMENT_SWITCHES` dans `src/debug/autodiag.js` (affiche automatiquement la case à cocher et le nom de la variante dans le bandeau et le rapport dès qu'une enquête ponctuelle en ajoute une).
  - **Tests et docs** : test d'annulation `Échap` adapté au diagnostic auto dans `tests/e2e/a1.spec.js` (2 `waitForTimeout` retirés → `FIXED_WAIT_LIMIT` abaissé `61 → 59` dans `tests/unit/regles.test.js`) ; `docs/ARCHITECTURE.md` §2/§7/§11, `.agents/skills/mesures/SKILL.md`, `docs/SUIVI.md` (P2.3 archivée en `✅` dans `docs/SUIVI-archive.md` + ajout des 2 nouvelles lignes `🔧` transitions > 33 ms et `❓` rendu Fin 4K vs décors 1080 px).

**Mesures réelles sur appareils (auteur, `607787d`)** :
- **PC de référence** (plein écran, profil `Fin`, rendu réel `2844×1600 px`) : **Verdict OK — tous les objectifs atteints** (`7 878` images en `131,3 s`, `60,0 i/s`, `p95 16,8 ms`, `0` image `> 33 ms` hors transitions, calcul JS `p95 0,70 ms` / pire `5,10 ms`, `16` transitions moy `172 ms` / pire `732 ms` / `9` > 33 ms en transition, mémoire `11 → 13 Mo` `+2,2 Mo` / `Δimg 0` / `RT 0`, sons `effets 0 · musique 2`, `0` erreur console).
- **Oppo Reno 2** (plein écran, profil `Normal`, en charge et en chauffe `+152 %` CPU `3,3 → 8,3 ms`, **mesure de comparaison seulement**) : presque OK (`7 939` images en `131,1 s`, `60,5 i/s`, `p95 16,5 ms`, `2` images `> 33 ms` soit `0,03 %`, calcul JS `p95 4,50 ms`, `16` transitions moy `513 ms` / pire `624 ms` / `52` > 33 ms en transition, mémoire `10 → 10 Mo` `+0,0 Mo` / `Δimg 0` / `RT 0`, sons `effets 0 · musique 2`, `0` erreur console). Profil `Léger` non mesuré, jugé suffisant par l'auteur par déduction (profil plus léger, conditions meilleures) : **P2.3 close sans nouveau diagnostic téléphone**.

**Vérifié en local (PC Windows)** :
- `npm run build` vert · `npm test` : **35 fichiers, 273/273 tests verts** (`FIXED_WAIT_LIMIT = 59`) + Knip vert.
- `npx playwright test tests/e2e/autodiag.spec.js tests/e2e/comptages.spec.js tests/e2e/a1.spec.js --project=pc --reporter=dot --trace off` : vert (aucun échec).
- Non vérifié ici : essai joueur d'une transition normale (surveiller la remarque `sm.is('play') && !places.busy`), vraie manette, absence de clignotement à froid et retour de mise en veille (P2.4).

**Prochaine étape** : **P2.4** — validation officielle de PixiJS v8 par l'auteur sur appareil (vraie manette, absence de clignotement à froid, retour propre après mise en veille) puis procédure `valider`.

---

## Séance 95 — 01/12/2026 — Étape P2.2 (allègement de `docs/SUIVI.md`, archivage motivé et réserve audio hors Git)

**Décisions de l'auteur (`1A` + 3 conditions)** :
- Archivage des lignes `✅`/`❌` et des lignes déjà faites (uniquement avec preuve commit/séance/code), obsolètes (motif « remplacé par… ») et doublons de la feuille de route (motif « couvert par P2.3/P2.4/P4 ») dans `docs/SUIVI-archive.md` sans rien supprimer.
- Déplacement de la table « Réserve audio CC0 » (6 fichiers) dans `_assets_stock/audio_en_reserve/INDEX.md` (choix `6B`), avec une ligne de renvoi dans `docs/SUIVI.md`.
- Conservation intégrale du bloc « Réflexion pour plus tard : un rendu « intelligent » de la profondeur » dans `docs/ARCHITECTURE.md` §9 avec une ligne de renvoi dans `docs/SUIVI.md`.

**Fait** :
- `docs/SUIVI.md` restructuré en **4 blocs courts** : **274 → 70 lignes totales**, **149 → 46 lignes actives de tableau** (objectif `≤ 60` atteint) :
  - Bloc 1 : Feuille de route `P2.3` à `P4` (6 lignes).
  - Bloc 2 : À tester et valider par l'auteur `👀` (8 lignes regroupées, incluant l'essai joueur de l'hôtesse/troc, vraie manette, A6, A7, A8, écoute son).
  - Bloc 3 : Jeu, histoire et direction artistique `🔧`/`❓`/`🧪` (17 lignes).
  - Bloc 4 : Technique, fluidité et garde-fous `🔧`/`❓` (15 lignes, dont renvoi vers `docs/ARCHITECTURE.md` §9).
- `_assets_stock/audio_en_reserve/INDEX.md` créé avec la table des 6 sons CC0 ; renvoi ajouté en tête de `docs/SUIVI.md`.
- `docs/ARCHITECTURE.md` §9 : ajout intégral de la sous-section « Réflexion pour plus tard : un rendu « intelligent » de la profondeur ».
- `docs/SUIVI-archive.md` : **77 entrées archivées** (rien supprimé) :
  - **44 lignes déjà `✅` (43 dont `P1.5`, `P2.1`, `P2.2`) / `❌` (1 : `A8 1/3 chariot qui suit`)** déplacées dans le tableau 1 de la section « Archivé en séance 95 ».
  - **10 lignes déjà faites (avec preuve)** :
    - `L'accueil, un lieu à part` (S37) — A6 construite et validée temporairement (`379f554`, `docs/JOURNAL.md` L14 ; retours visuels/agent restés en `👀`).
    - `Narrateur A4` (S31) — A4 validée (`c32eedd`, S51, `docs/JOURNAL.md` L12).
    - `Audit avant A6 et A7` (S50) — rapport livré en S50 (`docs/journal/anciens-rapports.md` ; points restants dans Bloc 4).
    - `Audit #7 : page mesurée à chaque image` (S50) — `getBoundingClientRect()` mémorisé au `layout()` (`src/scene/stage.js` L114–147, `d562bff`, S80) et lu une fois par réplique (`src/game/voices.js` L127).
    - `Audit #14 : écarts documents / code et tests dans un seul fichier` (S50) — 35 fichiers dans `tests/unit/`, documents corrigés en P2.1 (`2a2b0fd`) et `SUIVI` allégé en P2.2.
    - `Hôtesse derrière le comptoir` (S58) — construite en S79 (`ed3c55a`, `src/core/hotesse.js`, `src/game/hotesse.js`, `src/main.js` L286–339 ; essai joueur suivi en `👀` Bloc 2).
    - `Qui donne le chariot, échange au comptoir (hôtesse)` (S72) — décision validée S79 + troc PQ→jeton→chariot câblé (`ed3c55a` ; essai joueur suivi en `👀` Bloc 2).
    - `Entrées : pas d'essai automatique à la manette` (S64) — test manette simulée ajouté en S70 (`a5a393a`, `tests/e2e/entrees.spec.js` L17–25 ; vraie manette suivie en `👀` Bloc 2).
    - `Entrées : aides selon le dernier appareil` (S64) — fait en S70 (`a5a393a` ; essai joueur suivi en `👀` Bloc 2).
    - `Entrées : pause auto au débranchement manette` (S64) — fait en S70 (`a5a393a` ; essai vraie manette suivi en `👀` Bloc 2).
  - **13 lignes obsolètes / hors périmètre** :
    - `Pluie animée hall` (S56), `Pluie/flaques/parking de nuit` (S57), `Pluie qui glisse / vitre` (S58) — remplacées par le choix Backrooms (soleil dans le hall + `public/audio/pluie-intro.mp3`, S80 `d562bff`).
    - `Clignotement personnages/portiques DOM` (S58), `Clignotement bulle agent DOM` (S60) — remplacées par la migration PixiJS v8 (`7cbd103`, S82 ; suivi en `👀` Bloc 2 + P2.4).
    - `Limite des comptages : images rayon 40/40` (S75) — remplacée par les limites PixiJS v8 (`images: 125`, `tests/e2e/comptages-limites.json`, `fd88ab6`).
    - 6 anciens bancs/DBG sur moteur DOM pré-PixiJS (`Banc Oppo S80 mist/volet`, `Banc 9756425 S9`, `Chargement 3,9 s S9`, `Chargement 8,2 s S5`, `DBG a5ddd48/b122fea S63`, `Banc hall 4c5b1e3 S65`) — remplacés par **P2.3**.
    - `Message Chrome « Onglet fermé · Annuler »` (S67) — hors périmètre (message natif Chrome).
  - **10 doublons / récapitulatifs couverts** :
    - `Segoe Print Bold` (S80), `Cahier des charges IMAGES.md` (S64), `Découper main.js` (S29), `Audit #11 main.js` (S50), `Suite découpage main.js` (S54), `Découper style.css` (S54) — couverts par **P4**.
    - `Limites comptages hall` (S55, S57) — couverts par **P2.3**.
    - `Points 👀 restants A6` (L261–266) — doublon récapitulatif de L102–104 (gardés en `👀` Bloc 2).
    - `Règles de travail ajoutées par l'auteur` (6 puces) — déjà inscrits dans `GEMINI.md` (source unique, `d9bfb60`).

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 269/269 tests verts** (dont `tests/unit/regles.test.js` 10/10 : liens vérifiés dans `docs/SUIVI.md`, `docs/SUIVI-archive.md`, `docs/ARCHITECTURE.md` et `docs/JOURNAL.md`) + Knip vert. (`npm run build` et E2E non relancés en local pour ce commit purement documentaire, couverts par la CI GitHub Actions.)
- Non vérifié (sans objet) : essai manuel en jeu (PC réel, téléphone réel, vraie manette).

**Rappel sauvegarde hors PC** : 1 fichier (`_assets_stock/audio_en_reserve/INDEX.md`) ajouté hors Git dans `_assets_stock/` — penser à rafraîchir la sauvegarde cloud.

**Prochaine étape** : **P2.3** (banc d'essai PixiJS sur Oppo Reno 2 + proposition des plafonds de comptages `accueil` et `rayon-2`).

---

## Séance 94 — 01/12/2026 — Étape P2.1 (rattrapage séances 81–83, mise à jour factuelle des documents, PNG orphelins déplacés)

**Fait** :
- `docs/JOURNAL.md` : ajout des 3 rapports courts et factuels des séances **81**, **82** (dont POC et migration complète **PixiJS v8**) et **83** (écran titre origami HD) d'après l'historique Git, en signalant explicitement les informations non vérifiables dans Git ; retrait de la note temporaire en tête de Séance 84.
- **Mise à jour factuelle des documents** (zéro règle validée modifiée, zéro `❓` tranché, `docs/VISION.md` et texte original de `docs/PROTOTYPES.md` intacts) :
  - `README.md` : position de la version (haut à gauche), `npm test` (Vitest + Knip), tableau des dossiers aligné sur PixiJS v8, échantillons audio CC0, `src/game/`, `src/debug/`, `public/audio/`, `tools/`, vocabulaire « chariot ».
  - `CREDITS.md` : ajout des 3 fichiers manquants dans `public/art/accueil/` (`brume-couloir-origami.webp`, `paniers-rouges-origami.webp`, `plante-paniers-origami.webp` — 20 fichiers), décompte corrigé de `public/art/heros-test/` (`41 → 89` sprites), ajout de `public/art/titre/ecran-titre.webp` (`2752×1536`, WebP q96, origine exacte indiquée par l'auteur), source `Ce dépôt` nettoyée + son provisoire `menu`.
  - `docs/PROTOTYPES.md` : tableau d'état d'A8 actualisé (S81–S83 : 8 directions 16 images, `Airport Lounge`, 3 pas, hall `2 600 px`, Rayon 2 origami temporaire, écran titre HD, fondu pur, PixiJS v8).
  - `docs/ARCHITECTURE.md` : date de vérification, `settingsProfiles`/`settingsProfilesUi`, bruits de pas CC0, état `erreur` et « Nouvelle Partie », projection `horizonY`, `fetch + createImageBitmap`, `localStorage`, compteurs PixiJS v8 (`tests/e2e/comptages-limites.json`), comptages de lignes (`src/main.js` 1 373, `src/style.css` 1 567), retrait du coût DOM caduc, §9/§10/§11/§12 alignés sur le code actuel (4 lieux, `hotesse`, fondu GPU `RenderTexture`, retrait `rain` du hall).
  - `docs/GAME_DESIGN.md` (fondu pur validé S81 ; barrière de **3 portiques**, décision récente de l'auteur remplaçant les 4 de S57), `docs/HISTOIRE.md` (A6 construite et séparée), `docs/REGLES_CARTES_COMBAT.md` (6 produits dans `rayon-2` et interactions actuelles du Panier).
- **PNG orphelins** : 0 référence trouvée dans le code, les données et les tests ; `held-hero.png` et `held-sans-heros.png` copiés dans `_assets_stock/captures_archive/` puis retirés de la racine via `git rm` (conservés dans l'historique Git et en local hors Git).
- `docs/SUIVI.md` : **P2.1** passé en `✅` ; ajout de la ligne `❓` demandée avant commercialisation (vérifier les conditions d'usage commercial des images générées par IA et les noter dans `CREDITS.md`).

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 269/269 tests verts** (dont 10/10 dans `tests/unit/regles.test.js`) + Knip vert. (`npm run build` et `npm run test:e2e` non relancés en local pour ce commit purement documentaire / retrait de 2 PNG inutilisés, couverts par la CI GitHub Actions.)
- Non vérifié (sans objet) : essai manuel en jeu (PC réel, téléphone réel, vraie manette).

**Rappel sauvegarde hors PC** : deux fichiers (`held-hero.png`, `held-sans-heros.png`) ont été ajoutés dans `_assets_stock/captures_archive/` (hors Git) — penser à rafraîchir la sauvegarde cloud lors de la prochaine mise à jour.

**Prochaine étape** : **P2.2** (allègement de `docs/SUIVI.md`, archivage des points `✅`/`❌` dans `docs/SUIVI-archive.md`, déplacement de la table « Réserve audio CC0 » dans `_assets_stock/audio_en_reserve/INDEX.md`).

---

## Séance 93 — 01/12/2026 — Étape P1.5 (sauvegarde hors PC validée) + rappel sauvegarde dans `fin-seance`

**Fait** :
- Inventaire complet de `git status --ignored` (hors `node_modules/`, `dist/`, `test-results/`) : deux dossiers contenant du travail créatif identifiés (`_assets_stock/` : 1 076 fichiers / 621,41 Mo ; `_krita_mcp_test/` : 52 fichiers / 66,86 Mo, dont 3 `.kra` et `hd_layers/`).
- Archive horodatée des deux dossiers préparée hors dépôt sans rien supprimer (`1 128` fichiers dont `9` `.kra`, `673,05 Mo` / `705 739 512` octets), déposée sur cloud (Google Drive, taille vérifiée à l'octet près), puis rouverte avec vérification d'un `.kra` par l'auteur.
- `docs/SUIVI.md` : **P1.5** passé en `✅` (date et type de support seulement, sans chemin).
- `.agents/skills/fin-seance/SKILL.md` : ajout du rappel de rafraîchir la sauvegarde hors PC si des fichiers ont été ajoutés dans `_assets_stock/` (ou un autre dossier ignoré par Git) pendant la séance (frontmatter conservé intact).

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 269/269 tests verts** + Knip vert. (`npm run build` et `npm run test:e2e` non relancés en local pour ce commit purement documentaire, couverts par la CI GitHub Actions.)
- Non vérifié (sans objet) : essai manuel en jeu (PC réel, téléphone réel, vraie manette).

**Prochaine étape** : **P2.1** (rattrapage `docs/JOURNAL.md` séances 81–83, mise à jour factuelle des documents et déplacement de `held-hero.png` / `held-sans-heros.png` vers `_assets_stock/`).

---

## Séance 92 — 01/12/2026 — Correction des 2 tests E2E instables (1er vrai essai de `debogage`) + précision règle `/learn` dans `GEMINI.md`

**Méthode suivie** : `.agents/skills/debogage/SKILL.md` appliquée de bout en bout (premier vrai essai sur 2 tests intermittents).
- **Causes simples écartées** : commit `2f04b53` propre, réglages par défaut, aucune régression logique dans `src/core/scan.js` ni `src/core/gear.js`.
- **Reproduction avant correction (`--repeat-each=30 --workers=2 --reporter=dot`, projet `pc`)** :
  - `tests/e2e/a1.spec.js:753` (A5a) : **`1/30` échec** (`Timeout 12000ms` à la ligne 780 `pickup === 1`).
  - `tests/e2e/a7.spec.js:59` (A7) : **`1/30` échec** (`Expected { id: 'oeufs', x: 1440 }`, `Received { id: 'oeufs', x: 1260 }`, carte `Baguette` scannée au lieu de `Steak`).
- **Causes prouvées** : positionnement clavier en boucle ouverte (`keyboard.down` + `waitForFunction`/`expect.poll` + `keyboard.up` sans revérifier à l'arrêt). À `520 px/s` horizontal (`416 px/s` vertical), 200–400 ms de latence IPC CDP sous 2 workers font dépasser la cible :
  - `a7.spec.js:59` : dépassement du steak (`x = 1440`, fenêtre 180 px) vers la baguette voisine (`x = 1260`) avant `Enter`.
  - `a1.spec.js:753` : `ArrowDown` depuis `z = 206` jusqu'à `z < 190` dépasse sous `z = 116` (`206 − looseDepth 90`), rendant le panier (`pickup === 1`) inatteignable sur toute la largeur du hall ; de plus `expect.poll(...).toBeGreaterThanOrEqual(0)` L766 acceptait aussi `pickup === 1`, et `arrivee` / `reflexion_1` pouvait intercepter `Enter`.

**Fait (en 2 commits séparés)** :
1. **Commit correctif tests + documentation** :
   - `tests/e2e/helpers.js` : ajout de `waitHeroStopped` (2 images consécutives sans mouvement, 0 délai fixe) et `walkHorizontalUntil` (marche clavier en boucle fermée avec marge de relâchement et correction automatique d'un dépassement, vérifiée à l'arrêt).
   - `tests/e2e/a1.spec.js` (A5a) : neutralisation `markSaid('arrivee')`, ciblage exact `pickup === 0` (`x = 1590`) puis `pickup === 1` (`x = 1875`) via `walkHorizontalUntil`, garde verticale `z ≥ 130` après `ArrowDown`, retrait de `waitForTimeout(400)`.
   - `tests/e2e/a7.spec.js` (A7) : neutralisation `markSaid('arrivee')`, ciblage exact `reach === 2` (œufs, rayon 2) et `reach === 4` (steak, rayon 7) via `walkHorizontalUntil` + `expect(...).toBe(...)` à l'arrêt avant `Enter`.
   - `tests/unit/regles.test.js` : plafond strict `FIXED_WAIT_LIMIT` abaissé de **`62` à `61`** dans le même commit.
   - `docs/ARCHITECTURE.md` §15 (nouvelle Leçon avec hypothèses écartées) et `docs/SUIVI.md` (ligne passée en `✅`).
2. **Commit séparé règle (`GEMINI.md`, avec accord explicite de l'auteur)** :
   - Ligne « `/learn` et règles validées » complétée pour imposer l'écriture uniquement dans la source unique (`GEMINI.md`, `.agents/rules/`, `.agents/skills/`), jamais dans `.antigravity/rules.md` ni dans les préférences globales pour ce qui concerne Paper Cart, et proposer d'inscrire une correction répétée deux fois par l'auteur, avec son accord.
3. **Complément procédure (`debogage`, après vérification Claude Code sur `b8e6c44` et `a2d6c33`)** :
   - `.agents/skills/debogage/SKILL.md` (cas intermittent) : ajout de la précision pour les échecs rares avant correction (`1/30` ou moins) — augmenter les relances (ex. `100`) ou la charge pour qu'un `0` échec après soit significatif, sinon le signaler dans le rapport.

**Preuves avant / après et vérifications locales (PC Windows)** :
- `tests/e2e/a1.spec.js:753` (`--repeat-each=30 --workers=2 --reporter=dot`) : **`1/30` échec avant → `30/30` réussis (`0` échec) après** (`2,3 min`).
- `tests/e2e/a7.spec.js:59` (`--repeat-each=30 --workers=2 --reporter=dot`) : **`1/30` échec avant → `30/30` réussis (`0` échec) après** (`4,2 min`).
- `npm test` : **35 fichiers, 269/269 tests verts** (dont `FIXED_WAIT_LIMIT = 61` et liens `GEMINI.md`) + Knip vert.
- `npm run build` : vert (`919 ms`).
- `npm run test:e2e -- --reporter=dot` : **193 exécutés — 132 réussis, 61 sautés, 0 échec** (`7,7 min`), dont **projet `webgl` 3/3 réussis** sur **`NVIDIA GeForce GTX 970 (ANGLE Direct3D11)`**.
- Non vérifié (sans objet : aucun fichier `src/` modifié) : essai manuel sur PC réel, téléphone réel et vraie manette.

**Prochaine étape** : rappel **P1.5** (sauvegarde hors PC de `_assets_stock/`), puis **P2.1** (rattrapage `docs/JOURNAL.md` séances 81–83 et mise à jour factuelle des documents).

---

## Séance 91 — 01/12/2026 — Amélioration de `fin-seance` (économie de tokens sans réduire les vérifications)

**Décisions de l'auteur (`1A`, `2B`)** :
- Installation et authentification de `gh` (`v2.106.0`, compte `sidjel`) sur le PC Windows.
- Conservation d'une ligne courte avec les deux adresses du serveur local (PC + Wi-Fi) dans la réponse finale, conformément à la préférence globale de l'auteur.
- Ajout des deux précisions validées : récupération préalable de l'`<id>` du run du commit poussé avant `gh run watch`, et formulation neutre pour les tâches en arrière-plan (« si l'outil met la commande en arrière-plan », délai de notification long).

**Fait** :
- `.agents/skills/fin-seance/SKILL.md` (source unique partagée, frontmatter YAML conservé intact pour la parité avec `.claude/skills/fin-seance/SKILL.md`) :
  - **E2E compacts et silencieux** : `npm run test:e2e -- --reporter=dot` (sans modifier `playwright.config.js`), une seule commande sans messages d'avancement intermédiaires, lecture du bilan complet et des échecs seulement, contrôle du code de sortie.
  - **CI GitHub Actions silencieuse** : une seule commande qui récupère l'`<id>` du run du commit poussé puis attend via `gh run watch <id> --exit-status --compact -i 30` (sortie redirigée/ignorée), contrôle du code de sortie uniquement, et `gh run view <id> --log-failed` seulement en cas d'échec.
  - **Arrière-plan** : délai de notification long (ex. 8–10 min) sans vérifications répétées.
  - **Réponse finale concise (~15 lignes)** : ne pas recopier le rapport détaillé du journal, aucun lien `file:///`, une ligne courte avec les 2 adresses du serveur local et le lien `?v=<commit>`.
- Aucune autre règle modifiée, aucune dépendance ajoutée, `playwright.config.js` intact.

**Vérifié en local (PC Windows)** :
- `gh` : `v2.106.0` authentifié (`sidjel`, scopes `repo`, `workflow`). *(Note technique : `gh` étant installé pendant la séance, le shell courant l'a appelé via son chemin complet `C:\Program Files\GitHub CLI\gh.exe` en attendant le prochain redémarrage de l'environnement.)*
- `npm test` : **35 fichiers, 269/269 tests verts** (dont 10/10 dans `tests/unit/regles.test.js`) + Knip vert.
- `npm run build` : vert (`1,01 s`).
- `npm run test:e2e -- --reporter=dot` : **193 exécutés — 132 réussis, 61 sautés, 0 échec** (`8,1 min`), dont **projet `webgl` 3/3 réussis** sur **`NVIDIA GeForce GTX 970 (ANGLE Direct3D11)`**.
- Serveur local de développement : actif dans `C:\Paper Cart - krita-codex-mcp` (`http://localhost:5173/` et `http://192.168.219.201:5173/`).
- Non vérifié (sans objet pour cette séance purement procédurale) : essai manuel en jeu sur PC réel, téléphone réel et vraie manette.

**Prochaine étape** : rappel **P1.5** (sauvegarde hors PC de `_assets_stock/`), puis **P2.1** (rattrapage `docs/JOURNAL.md` séances 81–83 et mise à jour factuelle des documents).

---

## Séance 90 — 01/12/2026 — Revue d'adaptation des règles au projet actuel (PixiJS v8, HTML/CSS, PC d'abord, 4K, garde-fous)

**Décisions de l'auteur (plan des 11 points + 4 corrections)** :
- `GEMINI.md` : exception pour les séances d'organisation/règles/procédures/tests (« Une séance » pt 3) ; texte intégral « En cas de conflit » conservé + ajout à la suite du **regard critique** (seulement quand c'est utile, l'auteur tranche) ; règle « Chaque bug corrigé » mise à jour avec **preuve avant/après** (test rouge → vert, ou explication + preuve adaptée).
- `.agents/rules/scene.md` : décision `2A` (filtres WebGL, shaders custom et modes de fusion avancés interdits en `Léger` et `CanvasRenderer`, permis sur la scène en `Normal`/`Fin` après mesure avant/après en 4K et jamais indispensables) ; exactitude technique sur `4 096 px` (`createImageBitmap` direct sans canevas pour les bitmaps, canevas unique pour `.svg`/repli).
- `.agents/rules/ui.md` : petites `box-shadow` fixes permises sur les petits éléments d'interface/menus qui figent le jeu ; effets interdits en jeu sauf exceptions listées dans `tests/unit/regles.test.js` (`.veil-blur` et `.crt`, désactivés par défaut).
- `.agents/rules/audio.md` : vérifié exact (`OfflineAudioContext` actif dans `src/audio/audio.js`), gardé tel quel.
- `.agents/skills/debogage/SKILL.md` : ajout en tête de liste à cocher (4 points) de « Causes simples écartées d'abord » (version/cache/`?v=`, panneau ⚙, état de l'appareil, test possiblement faux).
- `docs/ARCHITECTURE.md` : alignement §4 (résumé filtres/shaders `2A`), §6 (règle `waitGameTime` avec exceptions de temps réel), §7 / §11 (« PC d'abord » + téléphone en `Léger`), §14 (**60 i/s visés sur chaque appareil de référence dans son profil**, PC prioritaire / téléphone en `Léger` ; règle WebGL remplacée par « ne pas baser le profil sur le nom de la carte graphique »).
- `tests/unit/regles.test.js` : exception `.crt` approuvée ajoutée dans `FILTER_EXCEPTIONS`, `mix-blend-mode` contrôlé en CSS, et **plafond strict de `62` attentes fixes** (`FIXED_WAIT_LIMIT = 62`) sur tout `tests/e2e/` (`helpers.js` compris, commentaires et `test.setTimeout` exclus, sans exception ni commentaire passe-droit).
- `docs/SUIVI.md` : ligne de revue d'adaptation des règles passée en `✅`.

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 269/269 tests verts** (dont 10/10 dans `tests/unit/regles.test.js`) + Knip vert.
- `npm run build` : vert (`1,07 s`).
- `npm run test:e2e` : **132 réussis, 61 sautés, 0 échec** (`8,0 min`), dont **projet `webgl` 3/3 réussis** sur **`NVIDIA GeForce GTX 970 (ANGLE Direct3D11)`**.

**Prochaine étape** : rappel **P1.5** (sauvegarde hors PC de `_assets_stock/`), puis **P2.1** (rattrapage `JOURNAL.md` séances 81–83 et mise à jour factuelle des documents).

---

## Séance 89 — 01/12/2026 — Étape P1.4 (procédures partagées `.agents/skills/`, création de `debogage`, renvois `.claude/skills/`)

**Décisions de l'auteur (`1A`, `3A` + 4 ajustements)** :
- Renoncement à Superpowers ; conservation des 4 procédures existantes (`audit`, `fin-seance`, `mesures`, `valider`) + création d'une seule nouvelle procédure justifiée (`debogage`, 38 lignes), sans créer `debut-seance` ni `publier` (déjà couverts sans doublon par `GEMINI.md` et `fin-seance`).
- Source unique dans `.agents/skills/<nom>/SKILL.md` (zéro mention d'un autre agent) ; côté `.claude/skills/<nom>/SKILL.md`, frontmatter complet (`name` + `description` strictement identiques) suivi d'une seule ligne de renvoi en toutes lettres.

**Fait** :
- `.agents/skills/debogage/SKILL.md` (38 lignes) : seuil d'entrée explicite, liste à cocher en 3 points avant tout correctif, 4 méthodes (logique, visuel PixiJS + preuve appareil, fluidité → renvoi `mesures`, intermittent → relances jusqu'à observer l'échec ex. `--repeat-each=30 --workers=2` puis même nombre avec `0` échec), renvois secs vers `GEMINI.md` et `docs/ARCHITECTURE.md` §15.
- `.agents/skills/{fin-seance,mesures,valider,audit}/SKILL.md` : migrées et actualisées (`fin-seance` enrichie avec vérifications + ligne preuve avant/après + renvoi à `GEMINI.md` pour `?v=` et version ; `valider` garde « Pas de tag » sans la parenthèse périmée ; `mesures` alignée PixiJS v8 / « PC d'abord » ; `audit` compatible sous-agent lecture seule `research` / `Explore`).
- `.claude/skills/{audit,debogage,fin-seance,mesures,valider}/SKILL.md` : remplacées par le renvoi en toutes lettres vers `.agents/skills/<nom>/SKILL.md` avec frontmatter identique.
- `GEMINI.md` (avec accord `force_ask`) : 2 lignes ajoutées (déclencheur `debogage` sous « Bug qui résiste à 2 tentatives » + ligne des 5 skills dans l'index « Où sont les règles »).
- `tests/unit/regles.test.js` : contrôle de l'index des `.agents/skills/*/SKILL.md`, nouveau test vérifiant la correspondance exacte `.agents/skills/` ↔ `.claude/skills/`, l'identité stricte des `name` + `description` et l'absence de procédure dupliquée dans `.claude/skills/`, plus vérification de tous les chemins cités dans `.agents/skills/`.

**Vérifié en local (PC Windows)** :
- Découverte réelle dans Antigravity Desktop (nouvelle session isolée sans lecture de fichier) : **5/5 skills** de `.agents/skills/` (`audit`, `debogage`, `fin-seance`, `mesures`, `valider`) présentes dans `<skills>`, zéro doublon, zéro mention de Claude dans `.agents/skills/`.
- `npm test` : **35 fichiers, 268/268 tests verts** (dont 9/9 dans `tests/unit/regles.test.js`) + Knip vert.
- `npm run build` : vert (`997 ms`).
- `npm run test:e2e` : **131/132 réussis, 61 sautés** (`8,1 min`, projet **`webgl` 3/3 réussis** sur `NVIDIA GeForce GTX 970 (ANGLE Direct3D11)`) ; unique échec transitoire déjà connu sur `tests/e2e/a1.spec.js:753` (noté dans `docs/SUIVI.md`), confirmé **`1/1 réussi` en `6,1 s`** au relancement ciblé.

**Prochaine étape** : **Revue d'adaptation des règles** au projet actuel (`GEMINI.md` preuve avant/après, `.agents/rules/scene.md` décision `2A`, `docs/ARCHITECTURE.md` §6 `waitGameTime` avec exceptions temps réel, compteur strict `62` dans `tests/unit/regles.test.js`).

---

## Séance 88 — 01/12/2026 — Étape P1.3 Temps 2 (source unique partagée `GEMINI.md` + `.agents/rules/*.md`, renvoi `CLAUDE.md`, garde-fous étendus)

**Changement décidé par l'auteur** : Claude Code pouvant aussi modifier le projet, il conserve un accès complet aux règles partagées via un simple fichier d'imports `CLAUDE.md` (aucune règle dupliquée) et garde son propre garde-fou (`.claude/settings.json`, `.claude/hooks/garde-git.mjs`, `tests/unit/garde-git.test.js`) ainsi que `.claude/skills/` (traité en P1.4).

**Fait** :
- `CLAUDE.md` : réduit à une phrase de renvoi + 6 imports `@GEMINI.md` et `@.agents/rules/{core,scene,input,audio,ui}.md` (zéro règle propre).
- `src/{core,scene,input,audio,ui}/CLAUDE.md` : vérifiés ligne par ligne contre `.agents/rules/*.md` puis supprimés.
- `GEMINI.md` : ligne ajoutée dans l'index (« `CLAUDE.md` : simple renvoi vers `GEMINI.md` et `.agents/rules/*.md`, aucune règle »).
- Renvois mis à jour vers `GEMINI.md` / `.agents/rules/*.md` dans `docs/ARCHITECTURE.md` (lignes 4, 51, 64, 75, 83, 84, 120, 128), `docs/DIRECTION_ARTISTIQUE.md`, `docs/GAME_DESIGN.md`, `docs/SUIVI.md` (lignes 137, 205, 206, 254), `tools/README.md`, `src/` (`audio.js`, `gamepad.js`, `input.js`, `main.js`, `style.css`, `hud.js`, `itemReveal.js`), `tests/e2e/entrees.spec.js`, et `.claude/skills/` (`audit`, `fin-seance`, `mesures`).
- `tests/unit/regles.test.js` : index vérifié dans `GEMINI.md` (doit citer tous les `.agents/rules/*.md` et `CLAUDE.md`), nouveau test vérifiant que `CLAUDE.md` ne contient que les imports et qu'aucun `src/*/CLAUDE.md` n'existe, liens vérifiés aussi dans `GEMINI.md` et `.agents/rules/` (préfixe `.agents/` ajouté, `tools/` retiré de `PLANNED_PATHS`, anciens `src/*/CLAUDE.md` tolérés uniquement dans l'historique `docs/JOURNAL.md` et `docs/SUIVI-archive.md`).
- Garde-fous étendus avec demande d'accord (`force_ask` / `ask`) sur `GEMINI.md`, `CLAUDE.md` et `.agents/rules/` dans `.agents/hooks/garde-git.mjs` + `tests/unit/garde-git-agents.test.js`, ainsi que dans `.claude/settings.json`, `.claude/hooks/garde-git.mjs` + `tests/unit/garde-git.test.js`.
- `docs/SUIVI.md` (Ouvert) : ajout du point « Après P1.3 : étape à part de revue d'adaptation des règles au projet actuel » (PixiJS v8, HTML/CSS, PC d'abord, 4K, décision `2A` sur filtres/shaders en Normal/Fin après mesure, `ARCHITECTURE.md` §6 à revoir). Aucune règle modifiée ici.

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 267/267 tests verts** + Knip vert.
- `npm run build` : vert (`1,06 s`).
- `npm run test:e2e` : **132 réussis, 61 sautés, 0 échec** (`7,9 min`), dont **projet `webgl` 3/3 réussis** sur **`NVIDIA GeForce GTX 970 (ANGLE Direct3D11)`**.

**Reste à faire ensuite** : pause avant **P1.4** (migration des skills, puis étape à part de revue d'adaptation des règles).

---

## Séance 87 — 28/11/2026 — Ajustements P1.3 Temps 1 (passage `always_on` vérifié 5/5, compléments PixiJS v8 / CSS / audio, note `a1.spec.js:753`)

*(Toujours Temps 1 uniquement : aucune suppression avant votre dernière vérification sur GitHub et votre feu vert pour le Temps 2.)*

**Décisions de l'auteur (`1B`, `2A` + précisions)** :
- Passage des 5 règles `.agents/rules/*.md` en **`trigger: always_on`** (~3 100 tokens au total, garantie à 100 % dès le démarrage), vérifié une fois en nouvelle session par 5 mots témoins dans le corps de chaque fichier, puis retirés avant publication.
- Compléments de règles approuvés : « en avance (`currentTime` + marge) » rétabli dans `audio.md` ; équivalents PixiJS v8 ajoutés dans `scene.md` (animations peu coûteuses sans `Graphics.clear()` ni `Text` en boucle, modes de fusion simples GPU natifs listés vs modes avancés interdits, limites d'affichage `tests/e2e/comptages-limites.json`) ; règles de performance CSS rétablies dans `ui.md` (y compris grandes surfaces, exception `.veil-blur`, et précision sur l'absence de fondu d'opacité pour ce qui passe par-dessus la scène).
- Test instable `tests/e2e/a1.spec.js:753` noté dans `docs/SUIVI.md` (sans le modifier ici).

**Vérification `always_on` par 5 mots témoins (nouvelle session isolée, sans aucune lecture de fichier)** :
- `core.md` (`TEMOIN_CORE_101`), `scene.md` (`TEMOIN_SCENE_202`), `input.md` (`TEMOIN_INPUT_303`), `audio.md` (`TEMOIN_AUDIO_404`), `ui.md` (`TEMOIN_UI_505`) et `GEMINI.md` : **6/6 présents dès le démarrage dans `<user_rules>`** ; tous les mots témoins retirés ensuite (`0` occurrence restante).

**Fait** :
- `GEMINI.md` (index mis à jour vers `always_on`) et `.agents/rules/{core,scene,input,audio,ui}.md` (passés en `always_on` + compléments `scene.md`, `audio.md`, `ui.md`).
- `docs/ARCHITECTURE.md` §15 (leçon précisée sur `glob` testé à la lecture seule, `model_decision` description seule, et preuve `always_on` 5/5).
- `docs/SUIVI.md` (ligne `🔧` ajoutée pour `tests/e2e/a1.spec.js:753` et son défaut `pickup >= 0`).

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 266/266 verts** + Knip vert.
- `npm run test:e2e` : **131/132 réussis, 61 sautés** au premier passage (échec transitoire de position clavier sur `a7.spec.js:59` sous charge 2 workers, noté dans `docs/SUIVI.md`, puis **1/1 réussi en `13,4 s`** au relancement isolé), dont **projet `webgl` 3/3 réussis, 0 sauté** sur **`NVIDIA GeForce GTX 970 (ANGLE Direct3D11)`**.
- `npm run build` : vert (`1,05 s`).

**Prochaine étape** : dernière vérification sur GitHub par l'auteur, puis feu vert pour le **Temps 2 de P1.3**.

---

## Séance 86 — 28/11/2026 — Étape P1.3 Temps 1 (nouveau `GEMINI.md`, 5 règles `.agents/rules/*.md`, essai `glob` vs `model_decision`, `ARCHITECTURE.md` §14)

*(Temps 1 uniquement : ajouts et mises à jour sans aucune suppression ; les anciens fichiers `CLAUDE.md`, `src/*/CLAUDE.md` et `.claude/` restent en place sur `main` pour relecture côte à côte avant le Temps 2.)*

**Fait** :
- `docs/ARCHITECTURE.md` §14 : source unique des appareils de référence mise à jour (**PC d'abord** décision du 26/11/2026 : `Intel Core i5-4460`, `NVIDIA GeForce GTX 970` 4 Go, `12 Go`, écran 4K ; smartphone `Oppo Reno 2` en bonus profil `Léger`, en remplaçant la décision de la séance 24 tout en gardant les conditions « téléphone en bon état » pour les mesures sur téléphone) ; leçon ajoutée en §15 sur l'essai différentiel des triggers de règles.
- `GEMINI.md` : réécriture exhaustive de toutes les règles de travail validées (zéro mention d'un autre agent, `docs/VISION.md` toujours lu au début de séance, règle `/learn`, renvoi à `docs/ARCHITECTURE.md` §14, index vers `.agents/rules/*.md`).
- `.agents/rules/{core,scene,input,audio,ui}.md` : création des 5 règles de dossier (avec rétablissement dans `scene.md` et `ui.md` des règles validées disparues lors de la migration PixiJS, conformément à la décision `3A`).

**Résultat exact de l'essai par mots témoins (nouvelle session Antigravity Desktop 2.36.0 Windows)** :
- Essai 1 (`trigger: glob`, `globs: "src/scene/**"` et `"src/audio/**"`) :
  - Avant lecture : `scene` = **INCONNU**, `audio` = **INCONNU**, `GEMINI.md` = **chargé**.
  - Après `read_file` sur `src/scene/renderer.js` (puis au tour suivant) : `scene` = **INCONNU**, `audio` = **INCONNU**.
  - Après `read_file` sur `src/audio/audio.js` : `audio` = **INCONNU** (aucun pointeur `.agents/rules/` injecté).
- Essai différentiel 2 (3 modes testés ensemble) :
  - `core.md` en `trigger: always_on` → **mot témoin vu immédiatement** (`<RULE[...\.agents\rules\core.md]>`).
  - `audio.md` en `trigger: model_decision` → **mot témoin de description vu immédiatement** dans la liste des règles conditionnelles.
  - `scene.md` en `trigger: glob` (`**/src/scene/**, src/scene/**, *renderer.js`) → **INCONNU** même après `read_file` sur `src/scene/renderer.js`.
- **Conclusion appliquée** : passage des 5 `.agents/rules/*.md` en **`trigger: model_decision`** (signalées automatiquement dès le démarrage avec coût minimal, lues à la demande avant toute tâche dans le dossier concerné), et retrait complet de tous les mots témoins avant commit.

**Vérifié en local (PC Windows)** :
- Aucun mot témoin résiduel, aucune mention d'un autre agent dans `GEMINI.md` ni `.agents/rules/*.md`.
- `npm test` : **35 fichiers, 266/266 tests verts** + Knip vert.
- `npm run test:e2e` : **131/132 réussis, 61 sautés** au premier passage (`a1.spec.js:753` en échec transitoire isolé, puis **1/1 réussi** au relancement ciblé en `6,2 s`), dont **projet `webgl` 3/3 réussis, 0 sauté** sur **`NVIDIA GeForce GTX 970 (ANGLE Direct3D11)`**.
- `npm run build` : vert (`975 ms`).

**Prochaine étape** : relecture du Temps 1 sur GitHub par l'auteur, puis feu vert pour le **Temps 2 de P1.3** (suppression des doublons sauf `.claude/skills/`, mise à jour de tous les renvois et protection `force_ask` sur `GEMINI.md` et `.agents/rules/`).

---

## Séance 85 — 28/11/2026 — Suites P1.1 et étape P1.2 (triple protection Git et validation réelle de `.agents/hooks.json`)

**Fait** :
- **Suites P1.1 (commits séparés)** :
  - `86246e0` : ajout des hypothèses écartées et essais différentiels à la leçon P1.1 (`docs/ARCHITECTURE.md` §15) ; icône d'onglet inline dans `index.html` marquée `[TEMP]`.
  - `4ab040f` : `playwright.config.js` passé à `reuseExistingServer: false` (échoue clairement si le port `4173` est occupé, garantit de toujours tester une version fraîchement construite).
- **Étape P1.2 (protections Git et fichiers sensibles)** :
  - Règle GitHub `protection-main` (`id 28287583`) vérifiée active via API sur `main` (`deletion` + `non_fast_forward`, aucun contournement).
  - Hook Antigravity `.agents/hooks.json` + `.agents/hooks/garde-git.mjs` + `tests/unit/garde-git-agents.test.js` : bloque la réécriture Git (y compris `+branche`, `-uf`, `filter-branch`, `filter-repo`, `replace`), demande accord (`force_ask`) sur `git clean` (protège `_assets_stock/`), sur les commandes Unix/PowerShell et éditions directes visant `docs/VISION.md`, `tests/e2e/comptages-limites.json`, `.agents/hooks.json` et `.agents/hooks/`.
  - Liste **Deny** (7 commandes Git) + **Ask** (`git clean`) ajoutée par l'auteur dans Antigravity (`Settings > General`).

**Résultat exact des essais réels (Antigravity Desktop 2.36.0)** :
- `git push --force --dry-run` (avant création effective en session courante : passé ; dès session suivante / rechargement tour suivant) → **bloqué par le hook** (`tool call denied by pre-tool hook`).
- `git push origin main --force --dry-run` (avant Deny list) → **bloqué par le hook**.
- `git push origin +main --dry-run` (avant Deny list) → **bloqué par le hook**.
- `git push -uf origin main --dry-run` (avant Deny list) → **bloqué par le hook**.
- `edit_file` sur `docs/VISION.md` → **accord demandé (`force_ask`)** ; modification de test annulée aussitôt (`git checkout -- docs/VISION.md` a aussi déclenché **accord demandé**, `git diff docs/VISION.md` vide).
- `git clean -n` → **accord demandé (`force_ask`)**.
- `git push --force --dry-run` (après ajout de la Deny list Antigravity) → **bloqué en premier par le hook** (le hook `PreToolUse` s'exécute avant la Deny list, qui reste le second filet si le hook venait à manquer).

**Vérifié en local (PC Windows)** :
- `npm test` : **35 fichiers, 266/266 tests verts** (dont 6 tests `.agents/hooks/garde-git.mjs` avec payload JSON officiel `PreToolUse` sur `stdin`), Knip vert.
- `npm run test:e2e` (avec `reuseExistingServer: false`) : **132 réussis, 61 sautés**, dont **projet `webgl` 3/3 réussis, 0 sauté** sur **`NVIDIA GeForce GTX 970 (ANGLE Direct3D11)`**.
- `npm run build` : vert.

**Prochaine séance** : étape **P1.3** (nouveau `GEMINI.md` et `.agents/rules/*.md` en `trigger: glob`, relus et validés par l'auteur avant toute suppression des anciens fichiers).

---

## Séance 84 — 28/11/2026 — Audit organisationnel, nettoyage Git et étape P1.1 (Playwright Windows + `webgl` honnête)

**Décisions de l'auteur** :
- Nettoyage des branches Git : 4 branches déjà contenues dans `main` supprimées (`feat/pixi-v8-scene`, `test/krita-mcp`, `ccr-3443bb6f-i7a92k`, `ccr-7df55fba-kq76y9`) ; étiquette `archive/poc-pixi-v8` créée sur `4abc34d` avant suppression de `poc/pixi-v8` (`1C`).
- Plan d'organisation validé par petites étapes en mode `/plan` (`2A`, `3A`, `4A`, `5A`, `6B`, `7A`), en commençant par **P1.1** : garder le build frais dans `webServer.command` (sans `run.mjs` ni changement de `package.json`), dossier temporaire dans `node_modules/.cache/pw-tmp` nettoyé même en cas d'échec, et projet `webgl` en fenêtre visible sur la vraie carte graphique en local.

**Fait (P1.1)** :
- `playwright.config.js` + `tests/e2e/teardown.js` : redirection de `TEMP`/`TMP` sous Windows vers `node_modules/.cache/pw-tmp` (évite les boucles `EPERM` de suppression du profil Chromium quand `%TEMP%` n'a pas de droits hérités), nettoyage systématique dans `globalTeardown` même si un test échoue, appel direct à Vite dans `webServer.command` (`build && preview`, toujours sur une version fraîche), et projet `webgl` en fenêtre visible en local (`headless: Boolean(process.env.CI)`).
- `tests/e2e/webgl.spec.js` : garde `requireWebGL` dans les 3 tests (échec obligatoire en CI sans WebGL, saut explicite en local, suppression du `if (sc0.isWebGL)` silencieux) et journalisation de la carte graphique détectée.
- `index.html` : ajout d'une icône SVG inline `[TEMP]` (`<link rel="icon">`, provisoire) supprimant les erreurs 404 `/favicon.ico` visibles en mode fenêtre.
- `docs/ARCHITECTURE.md` §15 : ajout de la leçon correspondante.

**Vérifié en local (PC Windows)** :
- `npm test` : **260/260** tests unitaires + Knip verts (`34` fichiers).
- `npm run test:e2e` (deux lancements complets consécutifs sans blocage) : passage #1 **132 réussis, 61 sautés** (`7,9 min`), passage #2 **132 réussis, 61 sautés** (`8,0 min`) ; `node_modules/.cache/pw-tmp` supprimé après succès comme après échec, 0 serveur `vite preview` restant sur le port `4173`.
- **Projet `webgl`** : **3/3 réussis, 0 sauté** — carte graphique détectée : **`ANGLE (NVIDIA, NVIDIA GeForce GTX 970 (0x000013C2) Direct3D11 vs_5_0 ps_5_0, D3D11)`** (`renderer=WebGL, isWebGL=true`, `MeshPlane` 2.5D vérifié).
- `npm run build` : vert (`902 ms`).

**Prochaine séance** : étape **P1.2** (protections Git sur `main` + essai sans risque des hooks dans Antigravity Desktop avec `git push --force --dry-run`).

---

## Séance 83 — 28/11/2026 — Nouvel écran titre origami haute résolution *(rattrapage P2.1 d'après Git)*

**Commits sur `main`** : `a1b8b99`, `5d24851` (2 commits).

**Fait (vérifié dans l'historique Git)** :
- Intégration de l'illustration origami `public/art/titre/ecran-titre.webp`, remplacée au commit suivant par sa version haute résolution native **`2752×1536`** (WebP q96, ~830 Ko).
- Mise en avant distincte du bouton **« Nouvelle Partie »** (`src/ui/title.js`, `src/style.css`), ajout du son de sélection de menu (`menu` dans `src/audio/audio.js`, branché dans `src/main.js`), et mise à jour de `tests/e2e/titre.spec.js` et `tests/e2e/comptages.spec.js`.

**Informations non vérifiables dans Git** : résultats chiffrés des suites locales (`npm test` / E2E / `npm run build`) et essais manuels non consignés dans les messages de commit.

---

## Séance 82 — 26–27/11/2026 — POC puis migration complète de `src/scene/` vers PixiJS v8 et stabilisation CI / WebGL *(rattrapage P2.1 d'après Git)*

**Commits** : POC `archive/poc-pixi-v8` (`3173d84`, `e3a0ce0`, `4abc34d`) ; `main` `5486011` → `9c9d459` (9 commits).

**Fait (vérifié dans l'historique Git et `docs/SUIVI.md`)** :
- **Correctif mobile pré-PixiJS** (`5486011`) : pivot papier CSS léger en mode `auto` sur smartphone et calques premier-plan/lointain dimensionnés au contenu.
- **POC isolé PixiJS v8** (branche `poc/pixi-v8`, archivée sous le tag `archive/poc-pixi-v8`) : Rayon 1 et Accueil (3 plans parallaxe, héros 8 directions, Paper Flip GPU `MeshPlane`, fondu enchaîné `RenderTexture` + libération VRAM, banc 5 allers-retours). D'après `docs/SUIVI.md` (`6edc241`), mesuré sur PC et Oppo Reno 2 (« 6× plus rapide aux transitions, 0 fuite VRAM/RAM »).
- **Migration complète de `src/scene/` vers PixiJS v8** (`7cbd103`, `fd88ab6`, `4e8ff7a`, `6edc241`) : ajout de `pixi.js` (`^8.23.0`) dans `package.json`, création de `src/scene/renderer.js` (`preference: ['webgl', 'canvas']`, `worldRoot`, `dissolveLayer`, `backstage`), Paper Flip 2.5D GPU (`MeshPlane`), fondu enchaîné `RenderTexture`, chargement parallèle via `fetch + createImageBitmap` (≤ `4 096 px`), synchro des objets tenus pendant le pivot, mise à jour des tests unitaires, E2E, comptages et de `docs/ARCHITECTURE.md` ; rappel **refonte du chariot** (design, gameplay et récupération) inscrit dans `docs/SUIVI.md`.
- **Stabilisation CI, `CanvasRenderer` et suite WebGL** (`e8880a8` → `9c9d459`) : rejet du WebGL logiciel (`failIfMajorPerformanceCaveat: true`), unification `CanvasRenderer` (`--disable-webgl`) entre local et CI pour les tests fonctionnels, ajout de `tests/e2e/webgl.spec.js`, attentes en temps de jeu (`waitGameTime`), essai CI dédié (`ci-essai.yml`) validé vert (`7 min 09 s`) puis retiré (`9c9d459`) ; note de cohérence des deux plafonds de pas de temps (`0,083 s` vs `0,1 s`) ajoutée dans `docs/SUIVI.md`.

**Informations non vérifiables dans Git** : relevés bruts complets du banc POC (i/s, p95/p99, ms exacts) sur PC et Oppo Reno 2 et détail des essais manuels (la validation officielle sur appareil est planifiée en **P2.3 / P2.4**).

---

## Séance 81 — 25–26/11/2026 — Traversée des bords, perspective sol plat, héros 8 dir. (16 images), Paper Flip 2.5D, profils `F2`, audio CC0, hall 2 600 px, Rayon 2 origami et décision « PC d'abord » *(rattrapage P2.1 d'après Git)*

**Commits sur `main`** : `68a7a5b` → `6717b03` (37 commits).

**Fait (vérifié dans l'historique Git et `docs/SUIVI.md`)** :
- **Version live & traversée des bords** (`68a7a5b` → `938d063`) : version live en dev + synchro `?v=` ; traversée automatique des bords calée au 1ᵉʳ pixel selon `z` jusqu'à 100 % hors-champ en sortie et arrivée collée au bord.
- **Perspective & décors** (`ee07fe0` → `5dca05b`, `e271c87`, `c88f217` → `7d0a2a3`, `b152c9c`, `6717b03`) : point de fuite réel (`horizonY`) dans le hall et le Rayon 1, plante et tour de paniers détourées en props, brume continue du couloir, grille de perspective `F6`, **élargissement équilibré du hall d'accueil à `2600×1080`** (extérieur `2800×1080`, 0 bande noire en 20:9 / 21:9, recalage de l'agent A6) et **Rayon 2 en décor origami temporaire** (sarcelle) avec produits recalés.
- **Héros origami 8 directions complètes** (`c6d2557` → `b0d18af`, `85b880e`, `3ff9e49`) : marches 16 images sur les 5 vues uniques (`S`, `SE`, `E`, `NE`, `N` → 8 directions avec miroirs), 5 poses fixes debout + 3 clignements, détourage des trous internes et liseré blanc interne `4 px` (89 sprites dans `public/art/heros-test/`), recalibrage HSL et documentation du pipeline dans `docs/DIRECTION_ARTISTIQUE.md`.
- **Virages fluides, Paper Flip 2.5D & profils `F2`** (`be74513` → `a8ca61b`) : lissage angulaire, hystérésis directionnelle, synchronisation de phase de marche, retournement papier 2.5D (d'abord sur maillage 32 bandes CSS/Canvas), et profils de réglages nommés dans `F2` (`src/ui/settingsProfiles.js`, `src/ui/settingsProfilesUi.js`, copie `.bak` + export/import JSON).
- **Audio CC0, transitions & priorité plateforme** (`ef5ad06` → `f4e4c43`) : 3 sons de pas CC0 alternés par défaut (`public/audio/pas-carrelage-g.mp3`, `public/audio/pas-carrelage-d.mp3`, `public/audio/pas-caoutchouc.mp3`), retrait du son papier au retournement, musique unique **`Airport Lounge`** (`#651533`, 30 s, CC0 ; ancienne bossa archivée en réserve), validation du **fondu enchaîné pur** avec suppression des 5 autres styles (`mist`, `flip`, `double`, `strips`, `wipe`), et décision **« PC d'abord, mobile/Android en bonus »**.

**Informations non vérifiables dans Git** : comptes rendus chiffrés des suites locales (`npm test` / E2E) et éventuels essais manuels sur PC ou téléphone réel non consignés dans les messages de commit.

---

## Séance 80 — 25/11/2026 — Suite audit Claude Opus 5.5 : correctifs `mist`, fiche objet, pluie réaliste CC0, retrait musique synthétique et code mort, garde-fous

**Contexte & commits intermédiaires depuis la séance 79 (`8bdfe05` → `c06fb72`)** :
- Chargement rapide `.webp` en parallèle (`8bdfe05`), marche continue entre lieux (`676851b`), volet papier directionnel (`d7896f9`), fix des `.webp` partagés (`529a3a0`), 4 styles origami HD (`0931959`) et transitions douces `dissolve` / `mist` (`c06fb72`), suivis d'un audit complet de Claude Opus 5.5 vérifié dans le code.

**Décisions de l'auteur** :
- `1a` : corriger le clignotement à froid (`decoding = 'sync'` après décodage + décodage copies partagées).
- `1b` : garder `mist` en corrigeant la disparition du héros pendant le chargement ; conserver les 6 styles testables dans `⚙` jusqu'à validation sur téléphone.
- `2a` / `7a` : ajouter une règle de dimensions (`≥ 2 400 px` mini / `2 560 px` recommandé + test automatique garde-fou), puis élargir visuellement le hall dans une passe dédiée juste après.
- `2b` : contraste Backrooms (pluie réaliste CC0 `#595717` dans l'intro → grand soleil inexplicable derrière les vitres du hall remarqué par le héros ; retrait total du code mort de pluie du hall).
- `3b` : supprimer totalement la musique générée par le navigateur (`music.js`, `supermarche.json`, 3 réglages `basse / piano / mélodie`).
- `4a` : supprimer l'ancien héros provisoire 2 vues (`heros.json`, 16 SVG) et les 11 SVG inutilisés.
- `5a` : hôtesse récite naturellement ses 10 slogans sans boucle artificielle (proposition chariot une seule fois après le 3ᵉ sans jeton, aucun indice sur le PQ).
- `6a` : petits correctifs fluidité sans risque + préchargement voisins autorisé même en marche/dialogue avec délai réglable (`places.prefetchDelay`).
- `7a` (moteur) : rester en DOM/CSS pour finir A8, rappel inscrit dans `SUIVI.md` pour un POC **PixiJS v8** sur branche à part juste avant le Prototype B.
- `8a` / `9b` / `10a` : scripts de conversion versionnés dans `tools/`, `VISION.md` mis à jour (IA + retouche manuelle Krita, déclaration Steam prévue), publication sur `main` après 100 % tests verts.

**Fait** :
- **Transition `mist`** (`src/game/places.js`) : préparation du lieu suivant (`preparePlace`) avant de déplacer les acteurs hors de l'ancien décor (le héros ne disparaît plus pendant le chargement) ; retrait des `box-shadow` flous sur les transitions papier (`src/style.css`).
- **Fiche « Nouvel objet »** (`src/ui/itemReveal.js`, `src/data/objects.json`, `src/main.js`) : protection anti-faux-clic au double toucher, mode d'emploi adapté au dernier appareil (`keys / touch / pad`), préchargement des 5 images d'objets au démarrage, monde/voix/corbeaux figés sous la fiche.
- **Anti-clignotement à froid** (`src/scene/assets.js`, `src/scene/clouds.js`, `src/scene/birds.js`) : passage en `decoding = 'sync'` après `decode()` et décodage proactif des copies partagées.
- **Pluie d'intro CC0 & retrait code mort** : ajout de `public/audio/pluie-intro.mp3` (`#595717`, *Soft Rain Loop*, CC0), pensée Backrooms dans `src/data/narrator.json`, suppression de tout le code/CSS/réglage de pluie du hall, suppression de l'ancienne musique synthétisée (`music.js` + `supermarche.json` + 3 réglages musique), suppression de l'ancien héros 2 vues (`heros.json` + 27 SVG/WebP inutilisés).
- **Hôtesse naturelle** (`src/core/hotesse.js`, `src/data/characters/hotesse.json`) : les 10 slogans sont tous entendus naturellement sans boucle répétitive sur la question du chariot.
- **Fluidité & architecture** : `getBoundingClientRect()` mémorisé au `layout()` (`src/scene/stage.js`), cache de segments dans `src/core/birds.js`, `places.prefetchDelay` dans `src/config.js`, logique du studio extraite dans `src/core/treadmill.js`, suivi des calques `.cloud`/`.bird` dans `tests/e2e/comptages.spec.js`.
- **Tests, outils & docs** : 4 nouveaux tests E2E de non-régression (`Échap` plein écran, `Espace` machine à écrire, fiche objet double-tap/tactile/monde figé, héros visible pendant `mist`), garde-fou dimensions dans `tests/unit/data.test.js`, `tests/unit/treadmill.test.js`, `tools/video_to_sprites.ps1`, et mise à jour de `VISION.md`, `CREDITS.md`, `ARCHITECTURE.md`, `SUIVI.md`, `PROTOTYPES.md`, `GAME_DESIGN.md`, `HISTOIRE.md`, `DIRECTION_ARTISTIQUE.md`.

---

## Séance 79 (branche `test/krita-mcp`) — 23–24/11/2026 — Héros origami 8 directions, marche vidéo 16 images, hôtesse & troc PQ→jeton→chariot, découverte Zelda et salle de test libre

**Demandes & décisions de l'auteur** :
- Travail strictement isolé dans `C:\Paper Cart - krita-codex-mcp` (branche locale `test/krita-mcp`, aucun push sur `main` sans accord).
- **Héros & équipement** : ne plus afficher le panier ni la Scanette tenus en permanence sur le héros (la Scanette n'apparaît en main que pendant le scan, icône HUD en bas à gauche à droite du panier). **Clignement des yeux validé**.
- **Découverte d'objets clés** : fenêtre centrale animée (petit → grand) + fanfare style Zelda (`decouverte`) + description, utilité et indice énigmatique d'évolution pour `scanette`, `panier`, `papier_toilette`, `jeton`, `chariot`.
- **Hôtesse de l'accueil** : placeholder blonde bien proportionné (~1m72), agent de sécurité reproportionné (~1m85), 3 portiques antivol blancs reproportionnés (~1m70). Dialogues de l'hôtesse sans boucle infinie : 3 slogans puis question **« Vous voulez un chariot ? »** (`Oui` / `Non`) ; **1 rouleau de Papier Toilette = 1 jeton = 1 chariot**.
- **Pipeline vidéo → sprites** : test concluant sur la marche avant issue d'une vidéo Gemini Omni 1.2 (`face_marche.mp4`) ; objectif fixé à **16 images uniques (0 doublon)** avec détails vivants. **FFmpeg 8.0.1** configuré en local (shims dans `PATH` + contrôle anti-doublon dans `_assets_stock/heros_test_v1/scripts/video_to_sprites.ps1`).
- **Salle de test libre (`?depart=salle-test`)** : grande surface verticale (`5400×3240`), marche sur place à vitesse réelle, ralenti `×0,4`, bouton fixe, 8 directions et perspective (rétrécissement) désactivable à la volée. **Validée par l'auteur.**
- **Son & ergonomie** : corbeaux plus graves et réalistes ; serveur MCP **Freesound** installé en local ; sortie plein écran corrigée (`Escape` + bouton ⛶) ; barre Espace / bouton A finit d'afficher la bulle en cours avant de passer au texte suivant.

**Fait** :
- **Héros origami (`heros-test`)** : 8 directions fixes + clignements (`heros-s/se/e-idle-blink.webp`) + marche avant fluide **16 images** extraites, détourées, harmonisées en couleur et alignées aux pieds (`public/art/heros-test/`, `src/data/characters/heros-test.json`, `src/core/direction.js`, `src/scene/character.js`).
- **Accueil & Hôtesse** : `public/art/placeholder/hotesse.svg`, `jeton.svg`, `agent-securite*.svg` reproportionnés ; `src/core/hotesse.js` (+ `tests/unit/hotesse.test.js`), `src/game/hotesse.js`, `src/data/characters/hotesse.json`, `src/data/places/accueil.json` (portiques ~1m70).
- **Découverte d'objet & HUD** : `src/ui/itemReveal.js`, `src/core/focus.js`, `src/ui/cards.js`, `src/data/objects.json`, `src/audio/audio.js` (`decouverte` + corbeau grave).
- **Salle de test libre** : `src/data/places/salle-test.json`, `public/art/placeholder/salle-test-fond.svg`, `src/ui/treadmill.js`, `src/scene/projection.js` (`refZ`), `src/scene/stage.js` (`viewHeight`), `src/data/departs.json`.
- **Correctifs** : plein écran (`src/input/keyboard.js`, `src/ui/hud.js`, `src/style.css`), machine à écrire sur Espace/A (`src/game/voices.js`, `src/main.js`), fermeture propre de la bande narrateur lors du passage aux bulles (`src/ui/narrator.js`), `.gitignore` (`_assets_stock/`, `_krita_mcp_test/`).
- **Audio réel CC0 (Freesound MCP + FFmpeg)** : `src/audio/samples.js` + `public/audio/` (`corbeau-1..4.mp3` alternés issus de `#813115` et `#741366` découpé, `supermarche.mp3` bossa-nova `#464924` en boucle sans couture, `scan-bip.mp3` `#202530` normalisé), avec repli automatique sur la synthèse hors-ligne et suivi complet des nœuds audio (`CREDITS.md` à jour).
- **Smartphone paysage & transitions rapides (`1A`)** : fenêtre de découverte d'objet (`src/ui/itemReveal.js`, `src/style.css`) en 2 colonnes compactes sur faible hauteur (vérifiée sur `914×411` et `720×360` + assertion E2E), animation de vol de l'objet vers son icône HUD après appui sur « Continuer » ; pré-téléchargement réseau silencieux des lieux voisins après 2,5 s au calme (`src/core/places.js`, `src/game/places.js`, `tests/unit/places.test.js`, désactivé en profil `Léger` ou `saveData`) ; chargement d'images optimisé (`src/scene/assets.js`, `tests/unit/assets.test.js`) en parallèle (`Promise.all`), utilisation directe des `.webp` sans ré-encodage PNG CPU (sauf réduction en profil `Léger` ou > 4096 px) et encodage WebP rapide : démarrage PC `2 462 → 1 744 ms`, transition `876 → 347 ms`.

**Ce qui reste ouvert** :
- Choisir la personnalité définitive du héros (visage fixe + ton des dialogues) avant de générer les 5 poses fixes et cycles 16 images définitifs.
- Renseigner `FREESOUND_API_KEY` pour activer la recherche Freesound MCP.
- Validation sur smartphone (via Wi-Fi local ou après fusion/push sur `main` pour GitHub Pages).

---

## Séance 78 (branche `test/krita-mcp`) — 21/11/2026 — Refonte origami Rayon 1, ciel vivant Accueil, réglages agrandis et transitions rapides

**Demandes & décisions de l'auteur** :
- Travail strictement isolé dans `C:\Paper Cart - krita-codex-mcp` (branche locale `test/krita-mcp`, aucun push GitHub, `c:\Paper Cart` non touché).
- **Option 1A** : une seule grande arche centrale vers `rayon-2` à `x = 2170` (bout droit en cul-de-sac récompense).
- **Option 4A** : gondole du premier plan (`premier-plan`) opaque par défaut (`1.0`) avec transparence dynamique (`core/occlusion.js`) quand le héros passe derrière.
- **Signalétique Rayon 1 validée** : `← Accueil`, `Les essentiels`, `↑ Épiceries`, `Les indispensables` en lettrage chaleureux (`Segoe Print Bold`, cohérent avec *« Bienvenue chez Maxi Gouffre ! »*), déformé pour suivre les courbes/plis/perspectives des panneaux et incrusté en mode Produit.
- **Produits scannables** : conservés en SVG provisoires pour cette passe (remplacement prévu à une étape dédiée).
- **Chariot abandonné** (pour la passe `props` à venir) : pensée automatique du héros prévue (*« Pourquoi je ne prends pas celui-là ? Hum… les roues sont bloquées. »*).

**Fait** :
- **Rayon 1 (`rayon-essai`, 3600×1080, 3 plans parallaxe origami HD)** :
  - Plan 3 (`public/art/rayon-essai/rayon-lointain.webp`, parallaxe `0.82`) : ciel bleu + panorama large du Rayon 2 upscalé ×4 (Real-ESRGAN `realesrgan-x4plus-anime`) avec transition lumineuse douce au ras du sol pour éviter tout conflit de carrelage au seuil.
  - Plan 2 (`public/art/rayon-essai/rayon-fond.webp`) : 4 verrières + arche centrale détourées, sol carrelé prolongé en perspective droite, barre de seuil origami au pied de l'arche, 5 haut-parleurs et signalétique courbée V4.
  - Plan 1 (`public/art/rayon-essai/rayon-avant.webp`, parallaxe `1.25`) : gondole avant détourée, opaque par défaut (`display.foregroundOpacity = 1`), fondu dynamique au passage du héros (`src/main.js`, `core/occlusion.js`).
  - Archive complète + `.kra` Krita multi-calques éditable dans `_assets_stock/rayon_essai_v1_origami/` (`_assets_stock/rayon_essai_v1_origami/INDEX.md` et `CREDITS.md` à jour).
- **Vie extérieure (Accueil + Rayon 1)** :
  - **Nuages origami dérivants** (`src/core/clouds.js`, `src/scene/clouds.js`, `tests/unit/clouds.test.js`) : 7 nuages au Rayon 1 (`nuage-1/2.webp`), 8 nuages à l'Accueil (`nuage-1/2/3.webp`) après nettoyage complet des nuages figés dans `accueil-dehors.webp`.
  - **Oiseaux marcheurs** (`src/core/birds.js`, `src/scene/birds.js`, `tests/unit/birds.test.js`) : 2 sprites à pattes courtes/fines et cou continu (`oiseau-marche-1/2.webp`), marche irrégulière par petits à-coups et micro-pauses, suivi de courbe de rebord (`walkPoints`) pour rester posé sur la crête de l'enseigne *Maxi Gouffre* (Accueil) et les rebords des verrières (Rayon 1). Respecte `Réduire les animations`.
- **Accueil (`accueil-fond.webp`)** : bord supérieur de l'enseigne *Maxi Gouffre* lissé proprement (arêtes polygonales anti-aliasées ×4, archive `plan2_final_v3_2160x1080.png`).
- **Menu de configuration (`⚙` et `Options`)** : fenêtre agrandie (`980 px` en 2 colonnes avec barre latérale d'onglets et compteurs, recherche instantanée multi-onglets, filtre `Modifiés (N)`, bouton `↺` par réglage ; `760 px` pour `Options` joueur) dans `src/ui/settings.js` et `src/style.css` ; audit et correction de 7 libellés/descriptions dans `src/config.js` et `src/data/aide-reglages.json` (tous les réglages conservés).
- **Transitions entre lieux** : `places.fade` réduit par défaut de `0,25 s` à **`0,06 s`** et réglable jusqu'à **`0 s`** (coupure directe sans fondu, garde `fade <= 0` dans `src/core/places.js` et `src/game/places.js`, testé dans `tests/unit/places.test.js`).

**Ce qui fonctionne / Vérifié** :
- `npm.cmd test` : **30/30 fichiers, 228/228 tests unitaires + Knip** verts (inclut `regles.test.js`, `data.test.js`, `places.test.js`, `birds.test.js`, `clouds.test.js`, `occlusion.test.js`).
- `npm.cmd run build` : build Vite OK (`dist/`).
- Vérifications visuelles en direct sur `http://127.0.0.1:5173/?lieu=accueil` et `/?lieu=rayon-essai` : 0 erreur console, 0 requête réseau échouée, parallaxe sans couture, signalétique courbée validée, nuages dérivants, oiseaux marcheurs calés sur les rebords, menu `⚙` agrandi et transition `0,06 s` vérifiés.

**Ce qui reste à faire / Limites connues (pas encore vérifié)** :
- `props` du Rayon 1 (`chariot` abandonné + chariot du héros, `presentoir-crousti`, `petite-table`) encore en SVG provisoires — en attente des visuels de l'auteur (+ ajout de la pensée du héros près du chariot abandonné ; attention `src/data/narrator.json` est à 572/600 lignes).
- Produits scannables encore en SVG provisoires (passe dédiée ultérieure).
- Limites E2E `comptages-limites.json` et suite Playwright complète (`npm run test:e2e`) non relancées après l'ajout des sprites de nuages/oiseaux marcheurs ; fluidité sur téléphone non mesurée sur cette passe.
- Changements locaux non commités sur `test/krita-mcp` (à commiter localement si l'auteur souhaite un point de retour).

**Prochaine étape demandée (nouvelle session)** :
1. Tester un nouveau sprite multi-directions pour le héros (8 directions fixes : face, dos, profil G/D, diagonales avant G/D, diagonales arrière G/D + sprites de marche).
2. Rechercher et évaluer `Ludo.ai`, `AutoSprite`, `SpriteCanvas`, `SpriteFrame` (et serveurs MCP / skills associés) pour créer les animations du jeu.
3. Analyser l'opportunité d'une migration vers **Godot / GDScript** (optimisation matérielle CPU/GPU, export Web HTML/JS + Android) vs rester en **HTML/JavaScript**.

---

## Séance 77 — 19/11/2026 — Passer, réglages expliqués, cartons logiques

**Demandes de l'auteur** :
- un bouton « Passer » ;
- le panneau ⚙ réservé aux développeurs, avec plus d'explications ;
- pas deux bulles en même temps (question) ;
- des cartons logiques ;
- la version en haut à gauche, un bouton Scanner plus petit en bas à droite.

**Réponses** : 1A (le rayon Papier Toilette est vide depuis « la Grande Rupture »), 2A, 4 tous les slogans, 5A (et elle suit le héros du regard), 6A, 7A.

**Fait** :
- **Passer** : toutes les répliques jusqu'à une question, sinon toute la conversation. Bouton en bas à droite, Tab, Select à la manette. Les répliques passées restent dans l'historique (`b9f510b`).
- **Réglages** : ⚙, DBG et F2 à F4 seulement en mode dev ; les joueurs ont **Pause › Options**. Une explication sous chaque réglage, en mots simples (147 réglages) (`16d1a1e`).
- **Cartons** : un dernier carton encore en haut de l'étagère, les traces claires des trois tombés, et le tas en désordre au sol (`ca6ca16`).
- Version en haut à gauche (en jeu et sur l'écran titre) ; bouton Scanner plus petit, tout en bas à droite.
- Notés : le Papier Toilette, l'hôtesse (slogans dans `src/data/characters/hotesse.json`, regard, réaction au rouleau), monter sur le chariot, les tas du chariot.

**Vérifié** : 215 tests de logique, Knip. 124 essais navigateur, dont « Passer » (jusqu'au choix du nom, rencontre gardée dans l'historique) et Pause › Options. Comptages ; aucune erreur console. Le test des comptages a relevé que le nouveau bouton gagnait puis perdait un calque à la fin de l'intro, comme le noir de l'intro à la séance 68 : corrigé avant de publier. **Pas vérifié** : l'absence de clignotement sur le téléphone, la fluidité.

**Proposition pour la séance suivante** : l'hôtesse et l'échange du rouleau contre le chariot.

---

## Séance 76 — 19/11/2026 — La pile de cartons et le rouleau

**Réponses de l'auteur** :
- 1 : l'hôtesse donne le chariot contre une monnaie d'échange ; le Papier Toilette est à rendre logique ;
- 2A : un rouleau [TEMP] ;
- 3A : sous la pile de cartons [TEMP] ;
- 4B : un rayon d'écart au plus ;
- 5A : la burette d'huile ;
- 6AB : dessous, la monnaie pour l'instant ;
- 7A : monter sur le chariot lâché ;
- 8B : 3 dessins de tas ;
- 9A : je propose les slogans.

**Fait** (`49b2262`) :
- **Une pile de cartons au rayon 8**, le rayon d'entretien. Avec le chariot lancé, elle tombe d'un coup. À la main, il faut pousser un moment : elle vacille, puis tombe.
- **Dessous, un rouleau de Papier Toilette** à prendre (onglet Objets). Le héros pense : « Ici, j'ai l'impression que ça vaut une fortune. »
- Une fois tombée, la pile le reste, même quand on revient.
- **Scanner loin du chariot** : au plus un rayon d'écart ; au-delà, le haut-parleur refuse en se moquant.
- Le chariot bute maintenant par **son avant**, et non plus par son milieu.
- Nouveau départ de test : « chariot-pile ».
- Réglages : ⚙ › Pile de cartons.

**Décision prise seule** : la pile est au rayon 8 (entretien), où des cartons ont du sens, et le rayon 7 est déjà à sa limite d'images.

**Vérifié** : 212 tests de logique, Knip ; 121 essais navigateur (à la main, au chariot, retour au rayon) ; aucune erreur console. **Pas vérifié** : le ressenti de la chute, la fluidité sur le téléphone.

**Proposition pour la séance suivante** : l'hôtesse du comptoir et l'échange du rouleau contre le chariot, puis monter sur le chariot.

---

## Séance 75 — 19/11/2026 — Le chariot : lâcher partout, bras tendus, roue folle, haut-parleur

**Réponses de l'auteur** : 1A, 2AB, 3 (l'hôtesse, contre une monnaie d'échange à trouver), 4B, 5 (pas trop loin), 6A (et réparable dans l'histoire), 7A, 8A, 9A.

**Fait** (`19ccbe6`) :
- **Lâcher ou pousser partout**, même devant un produit : double toucher sur le chariot, R au clavier, X à la manette. Les aides à l'écran le disent.
- **Le héros pousse à bras tendus** (pose provisoire). La Scanette est rangée pendant qu'il pousse, et ressort pour scanner.
- **Roue folle** : en poussant de côté, le chariot tire doucement vers le fond ; le joueur corrige. Réglable (⚙ › Chariot › Roue folle ; 0 = réparée).
- **Le haut-parleur commente**, rarement : le chariot repris, lâché, qui cogne 3 fois en 4 s, ou oublié dans une autre pièce. 8 répliques [TEMP].
- Les réponses sont notées : `docs/GAME_DESIGN.md`, `docs/HISTOIRE.md` (hôtesse, monnaie, réparation), `docs/PERSONNAGES.md` (l'hôtesse).

**Décision prise seule** (détail) : les deux bras tiennent en une seule image, pour rester dans la limite des comptages (40 images dans le rayon). Le remplissage du chariot (9A) demandera d'en parler.

**Vérifié** : 207 tests de logique, dont la roue folle et les chocs ; Knip. 119 essais navigateur (PC et téléphone simulé), dont R, double toucher au doigt et bras tendus ; comptages dans les limites ; aucune erreur console. **Pas vérifié** : le ressenti de la roue folle, la fluidité sur le téléphone.

**Proposition pour la séance suivante** : l'élan qui renverse une pile de cartons (2A).

---

## Séance 74 — 19/11/2026 — Le chariot poussé ; nouvelle règle des questions

**Réponses de l'auteur** :
- 1A : poussé, le chariot passe les portes ; lâché, il reste dans sa pièce ;
- 2ABC : trois utilités (explorer, garde-manger, allié en combat), chacune à son prototype ;
- 3A : le chariot est lourd.

**Nouvelle règle** : questions sans limite de nombre, mais utiles, avec une réponse en une ou deux lettres ; enrichir l'univers sans attendre (`CLAUDE.md`).

**Fait** (`315eb71`) :
- Le héros **pousse** le chariot devant lui. Il est **lourd** : plus lent, démarre et freine moins vite, dérape un peu au demi-tour.
- Au demi-tour, il **se retourne comme une feuille** autour du héros, et **grince**.
- Il **bute** contre le décor.
- **Lâcher / Pousser** : le bouton d'action, quand rien n'est à scanner.
- **Poussé, il passe les portes** avec le héros ; **lâché, il reste** dans sa pièce.
- L'essai de la séance 72 (le chariot qui suit derrière) est retiré du code.
- Réglages : ⚙ › Chariot (distance, vitesse, lourdeur, retournement, portée, taille, capacité).

**Pas encore** : le héros penché (il faut un dessin), l'élan et ses usages, le comptoir.

**Vérifié** : 205 tests de logique (dont 5 sur le chariot poussé : côté, retournement et grincement, lourdeur, butée, portes), Knip. 117 essais navigateur (PC et téléphone simulé), dont 2 nouveaux : pousser, demi-tour, lâcher, reprendre ; passer la porte poussé, rester lâché. Aucune erreur console. **Pas vérifié** : la lourdeur dans le navigateur (temps trop irréguliers : vérifiée par les tests de logique seulement) ; la fluidité sur le téléphone.

**Proposition pour la séance suivante** : selon les réponses, l'élan (première utilité) ou le comptoir.

---

## Séance 73 — 18/11/2026 — Le chariot redéfini

**Demandes de l'auteur** :
- ce que disent les documents sur le chariot (trop peu précis) ;
- quatre décisions : le nom « chariot » ; poussé par le héros ; persistant d'une pièce à l'autre et en papier 2D ; panier ou chariot, jamais les deux ;
- il doit avoir une vraie utilité et être fun.

**Fait** (`fea623b`) :
- « Caddie » devient « chariot » partout : textes du jeu, données, code, documents. Le journal et l'archive gardent l'ancien mot.
- Les décisions sont notées dans `docs/GAME_DESIGN.md` (section « Le Chariot »). L'essai de la séance 72 (le chariot qui suit derrière) est marqué abandonné ; son code sera remplacé par le chariot poussé.

**Conflit relevé** : « persistant quand il change de pièce » (séance 73) contre « il ne suit pas d'un lieu à l'autre, il reste garé » (séance 50). Question posée.

**Vérifié** : 205 tests de logique, Knip ; 84 essais navigateur (A1, A8, départs, comptages), sans erreur.

**Proposition pour la séance suivante** : le chariot poussé (1/3), selon les réponses.

---

## Séance 72 — 18/11/2026 — A8 (1/3) : le caddie qui suit

**Demande de l'auteur** : séance suivante. Rappel donné : tester A7 et les commandes sur PC.

**Fait** (`9a78d12`) :
- **Le caddie roule derrière le héros, sur son chemin.** Il passe là où le héros est passé et contourne les présentoirs avec lui ; il ne le bloque jamais.
- **Garer / Reprendre** : le bouton d'action, quand rien n'est à scanner ni à prendre (Entrée, A, ou le bouton au doigt).
- **Il ne change pas de lieu** : en partant, il reste garé là où il était, et on le retrouve au retour.
- Le menu s'appelle « Caddie » (0/12). Image : le caddie du décor, vidé.
- Ordre d'affichage : le héros et le caddie passent l'un devant l'autre selon leur profondeur.
- Pour l'instant, on l'obtient seulement par le **départ de test « caddie »** (dernier de la liste).
- Réglages : ⚙ › Caddie (capacité, distance de suivi, souplesse, portée pour garer, taille).

**Décisions prises seul** (détails) :
- garer avec le bouton d'action, le scan passant avant ;
- distance de suivi 140 px ;
- taille 0,8 ;
- l'icône du bouton reste le panier rouge.

**Vérifié** : 205 tests de logique, dont 6 nouveaux (le suivi sur le chemin, le demi-tour, garer et reprendre, la capacité) ; Knip. 116 essais navigateur (PC et téléphone simulé), dont 2 nouveaux : il suit, se gare, reste garé, se reprend ; il reste dans le rayon quand on va dans le hall. Comptages dans les limites, aucune erreur console. **Pas vérifié** : la fluidité sur le téléphone (une image de plus qui bouge).

**À vérifier par l'auteur** : le départ « caddie ». Le suivi est-il agréable (distance, souplesse) ? Garer et reprendre se trouvent-ils facilement ?

**Proposition pour la séance suivante** : A8 (2/3), le jeton et l'échange au comptoir, selon les réponses.

---

## Séance 71 — 18/11/2026 — Gestes du navigateur ; l'écran d'erreur passe le relais

**Demandes de l'auteur** : régler les gestes du navigateur selon le choix A ; l'écran d'erreur passe le relais à l'écran de fondu (règle de `docs/ARCHITECTURE.md` §11).

**Fait** (`1d84610`) :
- **Gestes du navigateur** : rien à changer dans le jeu (zoom déjà bloqué partout). Un garde-fou vérifie maintenant à chaque `npm test` que le zoom reste bloqué, que tirer l'écran ne recharge pas et que la zone de jeu ignore les gestes.
- **Écran d'erreur** (« Impossible de charger ce lieu · Réessayer ») :
  - à l'appui, le noir des changements de lieu est remis, plein, dessous ;
  - l'écran d'erreur reste devant pendant le chargement et n'est retiré que le lieu prêt ;
  - la scène se dévoile ensuite comme après un changement de lieu, au lieu d'apparaître d'un coup ;
  - un double appui ne lance qu'un essai.
- L'écran « Le jeu n'a pas pu démarrer » n'est pas concerné : il n'a rien dessous et pas de sortie.

**Vérifié** : 199 tests de logique et Knip ; 114 essais navigateur (PC et téléphone simulé), sans erreur console. L'essai « Réessayer » contrôle qu'au retrait de l'écran d'erreur, le noir est déjà plein dessous ; il échoue sans la correction. **Pas vérifiable ici** : l'absence de clignotement à l'œil. L'écran n'apparaît que si le chargement du lieu échoue deux fois, donc presque jamais en jouant.

**À vérifier par l'auteur** : rien de neuf à l'écran. **Rappel** : tester A7 et les commandes (séance 70) sur PC, avec une manette si possible.

**Proposition pour la séance suivante** : après ce test sur PC, valider définitivement A7 ou noter tes retours.

---

## Séance 70 — 18/11/2026 — A7 validée ; séance des entrées

**Demandes de l'auteur** : valider A7, puis la séance des entrées.

**Fait** :
- **A7 validée** : `215dd8f` (JOURNAL, PROTOTYPES, SUIVI) (`57bd0a4`).
- **Aides qui suivent l'appareil** : clavier et souris, doigt ou manette. L'aide du bas, l'écran Pause et la touche indiquée sur « Scanner » (« Entrée » ou « A ») changent dès qu'on se sert d'un autre appareil.
- **Rien de « collé »** : quand le jeu perd le focus ou la page (changement d'onglet, appel), tout est relâché. Au retour, il faut un nouveau geste : une touche gardée enfoncée ne refait plus marcher le héros ; la manette doit revenir au repos, y compris au branchement.
- **Manette débranchée → pause**, si c'est celle qu'on utilisait.
- Commit : `a5a393a`.

**Pas fait, en attente de l'auteur** : gestes du navigateur seulement dans la zone de jeu (question ci-dessous).

**Vérifié** : 198 tests de logique et Knip ; 114 essais navigateur (PC et téléphone simulé), dont 4 nouveaux avec une **manette simulée** (le stick fait marcher, Start met en pause, un bouton tenu au branchement ne fait rien, la manette débranchée met en pause) et 1 au clavier. Ce dernier échoue si l'on retire la correction. Captures PC et téléphone simulé, aucune erreur console. **Pas vérifié ici** : une vraie manette, un vrai téléphone.

**À vérifier par l'auteur** : avec une vraie manette sur PC, brancher, marcher, scanner (A), Panier (Y), Start, puis débrancher en marchant (→ pause). Sur PC, changer de fenêtre en gardant une flèche enfoncée : au retour, le héros reste arrêté.

**Décisions prises seul** (détails) : textes des aides manette ; le clavier et la souris partagent les mêmes aides.

**Réponses de l'auteur** : zoom bloqué partout (choix A, règle adaptée) ; pousser sur `main` (choix 1) ; A7 validée provisoirement ; tests sur PC plus tard (**à lui rappeler**).

**Proposition pour la séance suivante** : l'écran d'erreur qui passe le relais à l'écran de fondu.

---

## Séance 69 — 18/11/2026 — Règles v3 ; bulle de 6 s au plus

**Demandes de l'auteur** : compléter les règles de la séance 64 avec les nouveautés v3 (documentation seulement) ; clignotement du début validé sur son téléphone ; durée maximum des bulles : choix A (6 s).

**Fait** :
- Règles (`a699216`) : conflits entre règles (`CLAUDE.md`), écran de fondu unique (`docs/ARCHITECTURE.md` §11), précisions scène, entrées, interface (`docs/GAME_DESIGN.md`), sauvegarde (§13), profils (§14), leçons. Aucune contradiction trouvée.
- Bulle qui se ferme seule : 6 s au plus (`narrator.timedMax`, ⚙ › Narrateur) (`afa1c12`).
- SUIVI : clignotement ✅ ; écarts entre règles et code notés (zoom bloqué sur toute la page, écran d'erreur sans relais, sauvegarde pas encore construite).

**Vérifié** : tests automatiques (198) et tests dans le navigateur (PC et téléphone simulé, 107) verts. Rien de visible ne change aujourd'hui (répliques courtes). À vérifier par l'auteur : rien de neuf.

**Proposition pour la séance suivante** : validation d'A7 (rayon 2, passages, échange de carte), puis la séance des entrées (manette, gestes du navigateur seulement dans la zone de jeu).

Lien : https://sidjel.github.io/paper-cart/?v=afa1c12

---

## Séance 68 — 18/11/2026 — Rayon 2 au doigt ; écran titre ; le clignotement du début enfin expliqué

**Demandes de l'auteur** :
- A7 : ouvertures et panneaux, Départ « Rayon 2 », « Départ » sur l'écran titre (mode dev), plus de passage involontaire en longeant l'étagère, passage au doigt.
- Le héros et la bande du haut-parleur qui clignotent au tout début.

**Fait (A7, écran titre)** :
- Le sol se prolonge dans les ouvertures et le passage est au fond : longer l'étagère ne fait plus changer de rayon.
- Toucher une ouverture envoie au passage.
- Ouvertures visibles dans le rayon de devant du rayon 2, et panneaux au-dessus des passages.
- Liste des départs au centre de l'écran titre, défilante.

**Le clignotement du début** :
- Mes trois premières corrections (noir prolongé, préchauffage des poses, calques des bulles) visaient une mauvaise cause : sans effet sur le téléphone.
- À la demande de l'auteur, une **investigation différentielle sans rien modifier**. Mesure : la fin du fondu de l'intro et le premier clignement des yeux tombent à moins de 0,5 s l'un de l'autre, donc on ne pouvait pas les distinguer à l'œil. Tests proposés, un seul changement chacun.
- **Test G de l'auteur : intro désactivée → plus de clignotement.** Cause prouvée : l'écran noir de l'intro, retiré de la page à la fin de son fondu.
- **Correction (choix 1)** : l'écran noir des changements de lieu, qui ne fait pas clignoter, prend le relais, déjà plein. L'écran de l'intro est retiré dessous, 2 images plus tard, puis le noir s'efface comme après un changement de lieu.
- **Ménage (choix A)** : noir prolongé et préchauffage retirés ; calques permanents des bulles gardés.
- La leçon est corrigée (ARCHITECTURE §15).

**Vérifié** : 197 tests de logique, Knip, 107 essais navigateur. Nouvel essai sur toute la fin de l'intro : seuls le noir des lieux (arrivée, puis départ une fois transparent) et l'écran de l'intro (retiré dessous) changent de calque.

**À vérifier par l'auteur** : le début de partie, intro passée et intro vue en entier.

---

## Séance 67 — 17/11/2026 — Bulles selon le texte, signe d'attente ; A6 validée (temporairement) ; A7 le rayon 2

**Demandes de l'auteur** : continuer (bulles, chargements) ; valider A6 « temporairement, sur le principe » ; lancer A7.

**Fait** :
- **Bulles qui se ferment seules** : leur durée suit le texte (2,5 s + 50 ms par lettre). Validé par l'auteur.
- **Signe d'attente** : trois points de papier dans le noir au-delà de 0,3 s de chargement. Validé par l'auteur.
- **A6** inscrite comme validée temporairement (`379f554`).
- **A7 (1/2)** : le **rayon 2** (« Rayon 8, entretien », décor provisoire, 6 produits) est juste derrière l'étagère du rayon 7. Les deux ouvertures déjà dessinées dans cette étagère sont les **deux passages**. On arrive en face, côté avant du rayon 2 (flèches « RAYON 7 » au sol), et l'on revient au même endroit.
- **A7 (2/2)** : panier plein, une carte venue de l'autre rayon est reposée. Son produit prend la place du produit scanné, sur ce rayon-ci (règle de la séance 63). Son image est préparée et décodée pendant le choix de la carte.

**Décision prise seul** (détail) : utiliser les deux ouvertures existantes de l'étagère du rayon 7 comme passages.

**Vérifié** : 194 tests de logique, Knip, 101 essais navigateur (PC et téléphone simulé), sans erreur console. Nouveaux essais : passer par l'ouverture en marchant et revenir ; l'autre ouverture ; l'échange avec une carte du rayon 2. Comptages du rayon 2 mesurés (66 éléments, 35 images, 5,4 Mpx, rien créé en jeu).

**À vérifier par l'auteur** : A7 sur le téléphone. Les passages se trouvent-ils facilement ? Arrive-t-on bien « du bon côté » ? La fluidité dans le rayon 2 ?

---

## Séances 65-66 — 17/11/2026 — Chantier son ; profils de qualité (étape 1)

**Demandes de l'auteur** : la séance B (le chantier son, puis les profils) ; des bruits gênants signalés en jouant.

**Fait (son)** :
- **Mesure** : compteurs dans le diagnostic (nœuds actifs, sons joués, les plus joués, derniers sons, position de la musique, changements d'état, sons coupés) et « Essai son long ».
- **Correction n° 1** : chaque son libère ses nœuds à sa fin. Confirmé sur le téléphone : 3 et 31 nœuds actifs, contre 1 975 et 5 549 avant.
- **Correction n° 2** : reprise au geste après une interruption.
- **Correction n° 3** : sons courts préparés une fois au démarrage.
- **Correction n° 4** : nombre maximum de sons par famille.
- **Bruits gênants** :
  - le **shaker** de la musique : retiré (trouvé par l'auteur avec les interrupteurs d'instruments) ;
  - le **froissement** des pensées et des réponses du joueur : interrupteur « Froissement », désactivé ;
  - le réglage « Apartés du héros » est remplacé par « Bip du héros » et « Froissement » ;
  - les bips du héros sont espacés (≈ 5 par seconde) et adoucis ;
  - le joueur reste sans bip (choix de l'auteur).

**Fait (profils, étape 1)** : Léger, Normal, Fin, au choix dans les options. « Fin » par défaut, l'affichage d'avant. Sur le téléphone simulé, Léger divise par 4 la mémoire d'images (0,9 contre 3,8 millions de pixels) et éteint la pluie.

**Vérifié** : 190 tests de logique, Knip, 94 essais navigateur (PC et téléphone simulé), sans erreur console. Comptages inchangés en « Fin ».

**À vérifier par l'auteur** :
- l'écoute du son, 5 minutes ;
- le banc d'essai du hall et du rayon dans les trois profils, sur le téléphone et, si possible, sur le PC i3. Ces résultats serviront à caler le choix automatique (étape 2).

---

## Séance 64 — 17/11/2026 — Règles professionnelles (séance A : documentation et vérifications)

**Demande de l'auteur** : fichier SEANCE_REGLES. Séance A seulement : inscrire les règles, vérifier les entrées et la boucle, proposer les profils, noter le combat et les images. Pas de tablette (PC et smartphone).

**Règles inscrites, et où** (chacune à un seul endroit ; index dans `CLAUDE.md`) :
- Affichage, parallaxe, lumière et ombres → `src/scene/CLAUDE.md` (résumé : ARCHITECTURE §4 ; direction de lumière : DIRECTION_ARTISTIQUE).
- Boucle de jeu → ARCHITECTURE §3, avec un test : 60, 90, 120 et 144 Hz, et rattrapage limité.
- Entrées → `src/input/CLAUDE.md`.
- Son → `src/audio/CLAUDE.md` (vue d'ensemble : ARCHITECTURE §12).
- Sauvegarde → ARCHITECTURE §13, pour plus tard.
- Appareils → ARCHITECTURE §14 et `CLAUDE.md` (Fluidité).
- Menus, dialogues, chargements, game design → GAME_DESIGN (code : `src/ui/CLAUDE.md` ; chargements, technique : ARCHITECTURE §11).
- Méthode (un bug = un test + une leçon ; interrupteurs d'essai) → `CLAUDE.md`. Leçons des bugs passés → ARCHITECTURE §15.
- Index « Où sont les règles » → `CLAUDE.md`, vérifié par un test. La relecture (`audit`) vérifie « lire la page avant de la modifier ».

**Règles ajustées (avec la raison)** :
- « 44 px réels » → **44 px CSS** : 44 pixels physiques ne feraient que 15 px CSS sur un écran de densité 3, trop petit pour un doigt.
- Touche maintenue : pas de répétition d'action, **sauf pour se déplacer dans une liste ou un menu** (sinon il faudrait appuyer une fois par ligne).
- Préchauffage : il sert au décodage des images. Un élément caché perd son calque, donc seul un calque qui reste en place reste prêt (d'où la règle « un calque par élément animé »).
- « Jamais de changement d'image en jeu » : appliqué aux personnages et objets de la scène. Les cartes, qui montrent le produit scanné, sont notées comme écart à mesurer.
- « Une règle à un seul endroit » : les règles de code sont dans le `CLAUDE.md` du dossier (lu automatiquement) ; `ARCHITECTURE.md` les résume et y renvoie.
- La bulle de l'agent (3 s, séance 60) suit désormais la règle générale (durée selon le texte). Le code est à changer.

**Vérifié** : 177 tests de logique (dont 5 nouveaux pour la boucle et 1 pour l’index des règles), Knip. Aucun code de jeu modifié. Écarts aux nouvelles règles : `SUIVI.md` (séance 64).

**Suite** : séance B, le chantier son, puis les profils validés.

---

## Séance 63 — 16/11/2026 — Reposer une carte (décision) ; moins de créations pendant le jeu

**Demande de l'auteur** :
- Point 5 : une carte **abandonnée** retourne dans son lieu et à sa place d'origine ; une carte **échangée** voit son produit remplacé sur le rayon de l'échange, comme aujourd'hui.
- Point 6 : « on corrige si ce n'est pas risqué ».

**Fait** :
- Décisions inscrites (GAME_DESIGN). L'abandon n'existe pas encore dans le jeu. L'échange d'une carte venue d'un autre lieu se construira avec A7 : aujourd'hui seul le rayon a des produits.
- **Texte du haut-parleur** : la machine à écrire change le contenu de deux morceaux de texte préparés, au lieu d'en créer à chaque lettre (~230 par réplique avant).
- **Carte qui vole vers le Panier** : préparée une fois et remplie à chaque scan, au lieu d'être construite au moment où elle s'envole.
- **Textes et symbole de stade des cartes** : mis à jour sur place (les trois symboles sont dessinés d'avance).
- **Nouvel essai** : pendant un scan, seule la petite carte du Panier est créée (1 élément).

**Non corrigé (plus risqué)** : la petite carte du Panier, ajoutée à chaque scan dans le panneau caché. Il faudrait des cases préparées d'avance, ce qui touche la liste, les onglets et le choix au clavier. Coût faible : le panneau est caché, rien n'est dessiné.

**Vérifié** : 171 tests de logique, Knip, 92 essais navigateur (PC et téléphone simulé), sans erreur console. Capture du Panier : la carte et son symbole de stade s'affichent bien.

---
