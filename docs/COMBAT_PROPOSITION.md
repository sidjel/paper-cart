# Prototype B — Règles exactes du combat (proposition v4, à valider)

> Séance 120. Construite sur les choix de l'auteur (`REGLES_CARTES_COMBAT.md`, d'après `REFERENCE_BATEN_KAITOS.md`). Les **principes** sont ✅ ; les **chiffres et les cartes** sont [TEMP], réglables dans ⚙ ; une simulation de centaines de combats aidera à les régler. Une fois validé, ce fichier sera versé dans `REGLES_CARTES_COMBAT.md` puis supprimé.
> Question du prototype : **est-ce fun de faire pourrir ses cartes et de les lancer ?**

## Le combat en une phrase
Le héros contre la Cliente pressée au Rayon 2. On découvre son coup quand elle frappe (✅ choix 3A, séance 120, comme Baten Kaitos 1 : plus de « Elle prépare : ●●● »). À son tour, on attaque **ou** on se soigne avec jusqu'à 3 cartes ; à son tour à elle, on pare **chaque coup** avec une armure. Maniaque de la propreté, elle craint le **Moisi** : ce qui a pourri devient la meilleure arme.

## Déroulé
1. **Début** : le deck (le panier : 25 cartes, classe 2) est mélangé (mélange à graine) ; main de **4**.
2. **Tour du héros** (il commence) : au choix
   - **Attaquer** : 1 à 3 cartes **Arme** ou **Lancer** sur l'ennemi ;
   - **Se soigner** : 1 à 3 cartes **Soin** sur soi ;
   - **Passe** : jeter 1 à 4 cartes de sa main et en piocher autant ; le tour s'arrête.
   ✅ **D'abord la sorte** (séance 120, suite 10, demande de l'auteur) : le joueur choisit **« Attaquer » ou « Se soigner »** (boutons, avec « Passe »), puis seules les cartes de cette sorte se jouent (les autres sont grisées) ; « Annuler » (ou retour) revient au choix tant qu'aucune carte n'est jouée. ✅ Au tour de l'adversaire, on ne peut que **parer** (Armure, ou Arme en urgence) **ou encaisser**, comme dans Baten Kaitos 1 (d'après GameSpot : au tour défensif, armures ou parade avec les armes). ✅ **Carte à deux usages** (une Arme qui pare, la Bière Secouée) : l'inscription de l'usage possible maintenant (et sa force) est surlignée et **clignote doucement** (sans clignoter avec « réduire les animations »). **Chaque carte jouée est aussitôt remplacée** par la suivante du deck.
   ✅ **Comme Baten Kaitos 1** (séance 120, choix 1A et 2A de l'auteur, d'après la vidéo) : **chaque carte agit dès qu'on la choisit** ; pendant qu'elle agit, on choisit déjà la suivante. Le combo s'arrête à 3 cartes, quand plus aucune carte ne peut suivre, ou avec « Fin du tour » (✅ nom choisi par l'auteur, séance 120, 1A ; pas de temps compté pour l'instant, choix 2A précédent : dans Baten Kaitos 1, d'après les sources trouvées, aucun bouton, le combo s'arrête quand le temps pour choisir la carte suivante est écoulé, ou avec une carte interdite ou un coup final). Un **bilan** suit chaque tour, des deux côtés (4A). (Remplace « Frapper » obligatoire, choix 1B.)
   🧪 **Plus tard** : l'ennemi pare aussi avec ses propres cartes (3A) ; chiffres d'esprit, suites et paires (4A).
   ✅ **Séance 120, suite 5** (choix de l'auteur) : poison visible, **seulement des bulles vertes** autour de l'ennemi, une icône sous sa barre et « −10 poison » à chaque dégât (1A) ; poison de **3 tours** gardé (2A) ; **barres de PV** : la tienne en bas à gauche, celle de l'ennemi en haut au milieu (4). Ordre des étapes (8A) : l'écran et les effets, puis les armes qui parent, puis les suites et paires, puis le deck.
   🧪 **Armes qui parent** (5A, jouable depuis la suite 7 ; ✅ 1A suite 9 : seuls les objets durs parent, donc seules les vraies armes) : une Arme peut parer en **défense d'urgence**, toujours **moins qu'une Armure** ; seules quelques armes rares ou particulières parent vraiment bien (arme et armure à la fois : champ `parry` des données, aucune pour l'instant). [TEMP] Une Arme pare **un tiers de sa force, au plus 15** (la plus faible Armure du panier) : Briquet 30 → pare 10, Fromage Vivant 80 → pare 15 ; elle part ensuite à la défausse comme une Armure. Les Lancers et les Soins ne parent pas. Réglages ⚙ « Parade d'urgence des Armes » et « Parade d'une Arme (au plus) ». Simulation : 83 % de victoires (81 % sans). ✅ Chiffres gardés pour le moment (1A) ; armes rares qui parent comme une Armure : pas encore, à voir avec le butin (2A). ❓ Remarque de l'auteur : parer avec un Briquet ou un aliment est bizarre (dans Baten Kaitos, ce sont des épées) : propositions faites (séance 120, suite 8).
   🧪 **Créer son deck** (6A) : écran « Préparer le panier » hors combat (depuis le Panier) : choisir ses cartes parmi celles qu'on possède, avec un maximum.
   🧪 **Combat dans le lieu** (7, **fait à la séance 121**, à essayer par l'auteur) : le combat se passe là où sont le héros et l'ennemi ; au début du combat, les cartes et l'interface apparaissent par-dessus le lieu (au lieu d'un écran à part). Choix de l'auteur (séance 120) : Cliente provisoire en papier découpé posée dans le rayon 2 (1A) ; au début, la caméra cadre les deux personnages, puis les cartes montent et sa barre descend (2A) ; ~~face à face, héros à gauche (3A)~~ **en diagonale** : héros devant en bas à gauche, de dos tourné vers le haut à droite, Cliente plus loin en haut à droite tournée vers lui (choix 1A, suite 16) ; bande de papier sous la main (4A) ; réglage ⚙ pour comparer avec l'écran à part (5A) ; ~~avec le nouveau héros (6B)~~ **tout de suite, avec le héros actuel** (choix 2A, suite 16 ; le nouveau héros prendra sa place ensuite).
3. **Tour de l'ennemi** : pour **chaque coup**, on joue **une Armure** ou « pas de défense ». ✅ Chrono (choix 1B de l'auteur, 15/12, remplace « pas de chronomètre ») : un temps limité pour parer chaque coup (sinon il passe sans défense) et pour choisir la carte suivante du combo (sinon le combo s'arrête) ; le 1er choix du tour reste libre.
4. **Fin du tour de l'ennemi** : il prépare le suivant, sans rien montrer d'avance (✅ 3A) ; sa carte d'attaque apparaît en haut à gauche quand il frappe.
5. **Deck vide** : le tour suivant du héros sert à remélanger la défausse (tour perdu). Toutes les cartes jouées, même lancées, reviennent ainsi.
6. **Fin** : victoire à 0 PV de l'ennemi ; défaite à 0 PV du héros (on recommence le combat).

## Calculs
- **Attaque** : somme des cartes du tour × bonus de prix × natures (faiblesse ×1,5, résistance ×0,5).
- **Défense** : chaque coup moins l'armure jouée (minimum 0) ; une armure de **nature opposée** au coup pare le **double**.
- **Prix sur l'étiquette** (1 à 9, un par carte) ; avec 3 cartes : paire +10 %, brelan +21 %, suite de 2 +13 %, suite de 3 +28 % (plus fort avec des 9) ; en défense −9 à −29 % de dégâts (tableau de `REFERENCE_BATEN_KAITOS.md`). ❓ Suite 13 : l'auteur relève qu'un **prix n'est jamais rond et dépasse souvent 9** : d'où vient ce chiffre de 1 à 9 ? Suite 14 : il trouve « le dernier chiffre du prix » illogique ; piste de l'auteur : l'arrondi à l'euro (2,49 € → 2), mais que faire au-delà de 9 € ? (question ouverte, à trancher avant B2).
- ❓ **Ses coups** (suite 14) : une attaque à 2 coups (Lingette) montre ses 2 cartes d'un coup, qu'on pare une par une ; dans Baten Kaitos, l'ennemi pose ses cartes une par une. À trancher.
- ❓ **Temps limité** (suite 13, 2A) : aucun pour l'instant. Idée de l'auteur : pas de temps limité dans un combat d'entraînement avant le jeu, un temps limité dans les vrais combats, jamais trop punitif.
- **Natures opposées** dans le même tour : elles s'annulent (les deux cartes perdent cette nature).
- **Poison X** : X dégâts au début de chacun des 3 prochains tours de l'ennemi (les poisons s'additionnent).

## Le panier de départ : 25 cartes
Format : effet · natures. Panier d'essai de B1 (sans vieillissement) : stades mélangés, environ 10 frais, 9 mûrs, 6 pourris.

| Carte (nb, prix) | Frais | Mûr | Pourri |
|---|---|---|---|
| Banane (3, 2) | Banane Verte : Lancer 15 · Contondant | Banane Parfaite : Soin 60 · Sucré | Bouillie Brune : Lancer 25 · Moisi, Acide |
| Steak (2, 5) | Steak Haché Cru : Soin 40, mais **mal au ventre** (10 dégâts à chacun de tes 3 tours suivants) · Gras — cuit (recette B4 avec le Briquet) : Steak Grillé, Soin 60 sans risque | Steak Douteux : Lancer 30 · Gras | Bactérie Mortelle : Lancer 20 + Poison 10 · Moisi |
| Baguette (2, 1) | Baguette Fraîche : Soin 15 · — (✅ séance 120, suite 10) | Baguette Dure : Soin 5 · Sec (✅ séance 120, suite 10 : désagréable à manger ; 🧪 surtout pour des recettes spéciales) | Baguette Rassise : **inutilisable** (✅ séance 120, suite 10 : elle encombre la main, à jeter avec une Passe) · Sec |
| Céréales (2, 3) | Boîte de Céréales Fluo : Armure 5 **ou** Soin 5 (✅ suite 11 : un petit carton, on peut aussi la manger) · Sec, Sucré | Céréales Molles : Soin 40 · Sucré, Liquide | Sucre Toxique : Lancer 30 + Poison 10 · Sucré, Acide |
| Lait (2, 1 ; se bonifie) | Lait Entier : Soin 10 (✅ suite 11) · Liquide, Glacé | Lait Tourné : Lancer 15 · Liquide, Acide | **Fromage Vivant : Lancer 80 · Moisi** (il mord) |
| Glace (1, 4 ; surgelé) | Glace Vanille : Soin 50 · Glacé, Sucré | Glace Fondue : Lancer 20 · Liquide, Sucré | Flotte Collante : Lancer 20 · Liquide, Acide |
| Glaçons (1, 4 ; surgelé) | Poignée de Glaçons : Lancer 25 · Glacé | Eau Froide : Soin 15 · Liquide | Flaque : **inutilisable** (✅ suite 12, choix 2A : elle encombre la main) · Liquide |
| Pizza (1, 6) | Pizza Ananas : Soin 45 · Chaud, Salé | Pizza Tiède : Soin 30 · Salé, Gras (on la mange quand même ; choix 2A de l'auteur) | Scandale Culinaire : Lancer 40 · Moisi, Gras |
| Bière (1, 3) | Bière Fraîche : Soin 25 · Liquide, Glacé | Bière Secouée : Lancer 35, **ou bue : Soin 15 mais ivre** (✅ séance 120, suite 10, choix 2A : chacune des 2 attaques suivantes rate une fois sur deux [TEMP], « Raté ! » et « Ivre » affichés, le héros tangue) · Liquide | Vomi de Soirée : Lancer 30 + Poison 10 · Moisi, Acide |
| Pile (2, 7 ; s'use) | Pile LR6 Neuve : Lancer 40 · Électrique | Pile Faible : Lancer 20 · Électrique | Acide de Pile : Lancer 25 + Poison 10 · Acide, Électrique |
| Plante (1, 8) | Plante Verte : Soin 25 (✅ demande de l'auteur, séance 120 : une plante soigne, ce n'est pas une armure) · Amer | Aloe Vera : Soin 50 · Amer | Tige Morte : Lancer 15 · Sec |
| Briquet (outil, hors panier d'essai) | Lancer 30 · Chaud — ne vieillit pas | | |
| **Vraies armes** (✅ choix de l'auteur, séance 120 : ciseaux, balai, rouleau, parapluie, louche, lames de rasoir ; outils, ne vieillissent pas, sans image pour l'instant) | Ciseaux : Arme 35 · Tranchant (pare 12) · Balai : Arme 25 · Contondant (pare 8) · Rouleau à Pâtisserie : Arme 30 · Contondant (pare 10) · Parapluie : Arme 20 · Contondant (pare 7) · Louche : Arme 20 · Contondant (pare 7) · Lames de Rasoir : Arme 40 · Tranchant (**ne parent pas** : trop petites) [TEMP]. Hors panier d'essai (✅ séance 120, suite 10) : Couteau Suisse : Arme 30 (pare 10) · Couteau de Boucher : Arme 45 (pare 15) · Tranchant | | |
| Couvercle de Casserole (1, 5 ; outil) | Armure 40 (bouclier de cuisine) — ne vieillit pas | | |
| Pain de glace (1, 4 ; outil) | Armure 35 · Glacé — ne vieillit pas | | |
| Éponge (2, 8 ; outil) | Armure 25 · Propre, Sec — ne vieillit pas | | |

- ✅ **Réécriture logique (séance 120, demande de l'auteur ; validée « pour le moment, à ajuster ensuite », choix 2A)** : chaque carte fait ce que ferait le vrai produit. Une nourriture se mange (Soin) ou se lance ; un objet rigide frappe (Arme) ; seul ce derrière quoi on peut se cacher, ou qui gêne l'adversaire, est une Armure (Boîte de Céréales, Pain de glace, Éponge, Couvercle ; la Flaque est devenue inutilisable à la suite 12). ✅ **Séance 120, suite 9** (choix de l'auteur) : une **Arme est une vraie arme** (ciseaux, balai, rouleau à pâtisserie, parapluie, louche, lames de rasoir) ; les aliments et objets qui frappaient deviennent des Lancers (Banane Verte, Fromage Vivant, Piles, Tige Morte, Briquet) ; la Baguette Dure n'est pas une arme (Soin 15). Le panier d'essai : **6 Armes, 6 Lancers, 7 Soins, 6 Armures**. Simulation : Cliente à **330 PV** [TEMP] → 81 % de victoires, 5,7 tours. **Séance 121** : Baguette Fraîche 15, Bière à boire → Cliente à **300 PV** [TEMP] pour garder 82 % (simulation, qui choisit la sorte comme l'écran). ✅ **Il faut trouver des armes avant le 1er combat** (sinon le joueur ne peut pas combattre) : à prévoir dans les lieux et l'histoire.
- Exceptions voulues : la **Baguette** et la **Pile** sont meilleures fraîches (le pain sèche, la pile s'use) ; le **Lait** se bonifie (le pire au milieu, le meilleur à la fin).

## L'ennemi : la Cliente pressée (forme provisoire)
- **250 PV** [TEMP] (400 avant la réécriture des cartes, 330 avec les vraies armes, 300 avec les baguettes et la Bière, 270 avec les Céréales et le Lait affaiblis ; 250 depuis la Flaque inutilisable de la suite 12 : 80 % de victoires en simulation) ; le héros a **150 PV** (B1 : avec 250 PV et des coups deux fois moins forts, la simulation gagnait 100 % des combats sans jamais être en danger). **Faible au Moisi** (×1,5), **résiste au Propre** (×0,5).
- Ses coups (tirés à graine ; on n'en voit que le nombre et la couleur) : **Coup de cabas** (1 coup de 60, Contondant) ; **Rafale de coupons** (3 coups de 24, Sec) ; **Lingette désinfectante** (2 coups de 36, Propre, Liquide) ; **Charge de chariot** (1 coup de 90, Contondant).
- Simulation B1 (`tools/simulate_combat.mjs`, joueur automatique simple, 3 000 combats) : 84 % de victoires, 6 tours par combat, le héros finit avec 85 PV en moyenne. À recalculer en B2 (la faiblesse au Moisi rendra les combats plus faciles).
- Exemple de défense logique : la Lingette est **surtout Propre**, avec un peu de Liquide ; une armure de nature opposée à l'une des deux pare le double (Moisi contre Propre, Sec contre Liquide : l'Éponge).

## Recettes (B4) : dans l'ordre, seules dans le tour
- ✅ **Règle (suite 11)** : une fusion vaut **toujours plus** que ses deux cartes jouées séparément. ✅ Les fusions se font **hors combat**, dans « Préparer le panier » (1A) ; le Scotch et la Colle sont **consommés** (2A).
- Lait + Céréales (aucun pourri) → **Bol de Céréales** (Soin 35 ; ✅ suite 11 : 10 + 5 séparément).
- Contrôle de la règle (suite 11) : Milkshake 90 > 70 ✓ · Burger 90 > 55 ✓ · Petit-Dèj 130 > 110 ✓ · ❓ Plante Mutante 70 < Aloe 50 + Acide 55 · ❓ Banane Givrée Armure 50 < 60 + 35 · ❓ Steak Grillé 60 < 40 + Briquet 30 si le Briquet est consommé · ✅ 3B (suite 13) : on renforce Plante Mutante, Banane Givrée et Steak Grillé ; les recettes « ratées » (Carbonisé, Bouillie Gelée) restent une exception voulue (✅ 2A, suite 14 : on perd les 2 cartes et on reçoit une carte faible).
- Banane + Lait (aucun pourri) → **Milkshake Protéiné** (Soin 90 · Sucré, Liquide).
- Steak + Baguette (aucun pourri) → **Burger Gras** (Arme 90 · Gras, Salé).
- Lait + Céréales + Banane (aucun pourri) → **Petit-Dèj Épique** (Soin 100 + Armure 30).
- Plante + Acide de Pile → **Plante Mutante** (Lancer 70 · Moisi, Acide).
- Steak frais ou mûr + Briquet → **Steak Grillé** (Soin 60 · Chaud) ; Bactérie Mortelle + Briquet → **Steak Carbonisé** (raté : Lancer 10 · Sec).
- 🧪 **Fusions d'armes et de pièges** (idées de l'auteur, séance 120, suite 10 ; ❓ à définir avec B4) : manche de Balai + Lames de Rasoir, ou manche à balai + Couteau ou Fourchette, tenus par du **Scotch Chatterton** ou de la **Colle forte** → une lance ; **Ballon + Gel douche ou Shampoing** → une bombe qui éclate dans les yeux et **aveugle** l'adversaire (✅ 4A : ses prochains coups peuvent rater) ; les Couteaux attendent « Préparer le panier » (3B) ; Baguette Dure dans des recettes spéciales. Beaucoup d'autres à imaginer.
- Banane mûre + Pain de glace → **Banane Givrée** (Armure 50 · Glacé, Sucré) ; Bouillie Brune + Pain de glace → **Bouillie Gelée** (raté : Armure 5).

## Ordre de construction (chaque étape jouable, arrêt pour essai)
- **B1** : le duel (deck, main de 4, attaque ou soin jusqu'à 3 cartes, défense coup par coup, coups préparés visibles, deck vide, Passe, victoire et défaite ; clavier, manette, doigt) et la simulation pour régler les chiffres.
- **B1.1** (lisibilité, retours de l'auteur après B1) : bannière de tour « À toi ! » / « La Cliente attaque ! » et côté actif en lumière (1A) ; description de chaque carte (type, effet, stade, natures, pourquoi elle est grisée), au doigt un 1er toucher la décrit et un 2e la joue (3A) ; un bruitage par action (4A).
- **B2** : les prix sur l'étiquette, les natures, faiblesses et résistances.
- **B3** : le vieillissement avec le temps d'exploration ; le combat avec ses propres cartes ; le butin (scanner l'ennemi vaincu, 1 carte parmi 3).
- **B4** : les recettes, le carnet, ~10 répliques [TEMP] du narrateur.
- Plus tard : points de fidélité, chariot allié, plusieurs ennemis, court-circuit.
