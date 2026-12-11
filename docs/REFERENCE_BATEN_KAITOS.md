# Référence : le combat de *Baten Kaitos* (Eternal Wings and the Lost Ocean, 2003)

> ✅ **Décision de l'auteur (séance 120)** : *Baten Kaitos* est **l'unique source de référence** pour créer le combat, le deck et les évolutions des cartes de Paper Cart. **Tri à faire** : ce qu'on garde, ce qu'on modifie (colonne « Pour Paper Cart », ❓ tant que l'auteur n'a pas choisi).
> Vérifié par Claude le 11/12/2026. Source principale : **guide GameFAQs n° 47134, §2.5 « Battle Basics »** (passage collé par l'auteur). ✔ confirmé · ✘ faux · ? pas encore trouvé (parties du guide à fournir : voir en bas).

## 1. Tour et deck ✔ (guide §2.5)
| Règle | Pour Paper Cart |
|---|---|
| Jusqu'à 3 héros contre jusqu'à 3 ennemis ; le combat commence presque toujours par un héros. ? ordre des tours (Agilité) | ❓ (B : 1 contre 1) |
| Le deck est **composé avant le combat** (menu du camp) ; conseil du guide : 65-70 % d'armes, le reste en armures, quelques soins | ❓ |
| Deck **mélangé** au début du combat ; la **main** dépend de la classe (3 cartes en classe 1) | ❓ |
| Une carte jouée est **aussitôt remplacée** par la suivante du deck | ❓ |
| Deck épuisé : **un tour du personnage sert à remélanger**, puis nouvelle main | ❓ |
| ✘ **Pas d'option « Passe »** ni de défausse dans ce jeu (All The Tropes ; le guide n'en parle pas). Mais un deck plus petit que sa taille est complété par des **cartes « Passe »** qu'on joue comme les autres (guide français collé par l'auteur) | ❓ |
| ? Cible verrouillée dès la 1ʳᵉ carte : le guide n'en parle pas | ❓ |
| La main de l'ennemi est **cachée** | ❓ |

## 2. Attaque ✔ (guide §2.5)
- **IT** (temps pour choisir la 1ʳᵉ carte) dépend de la classe : **infini en classe 1**. IT écoulé sans carte = **tour perdu**.
- Ensuite, on choisit la carte suivante **pendant que l'attaque précédente s'exécute**, sinon le tour s'arrête.
- **Combo** = nombre de cartes d'attaque par tour : **2 en classe 1, 9 en classe 6**.
- Cartes **grisées** : défenses pendant une attaque, ou cartes dont la condition de place dans le combo (« ComboMax ») n'est pas remplie.
- **Éléments opposés** dans un même combo (ex. feu puis eau) s'annulent, totalement ou en partie. ✔ 6 éléments en 3 paires : **feu/eau, vent/temps (chronos), lumière/ténèbres** (RPGFan) ; conseil : un seul élément par paire dans un deck.
- Le temps pour enchaîner dépend de **la durée de l'animation** du personnage : court pour un personnage rapide, plus long pour la magie (RPGFan, Bear Wiseman).
- Fin du tour : un écran de résultats (dégâts, défense de l'ennemi, Prizes, total).

## 3. Défense ✔ (guide §2.5)
- Le héros visé ressort **la main qu'il avait à la fin de son tour** ; seules ses défenses (armures…) sont jouables.
- **Quelques secondes** pour choisir la 1ʳᵉ défense, puis une défense **par coup ennemi**, tant que l'ennemi attaque. Coup raté = non paré, mais on continue sur les coups suivants. Les premiers coups sont souvent trop rapides (RPGFan).
- Même sans carte pour chaque coup, la défense du personnage, l'élément et les Prizes réduisent les dégâts (RPGFan).
- **Pour Paper Cart** : ❓ (les chronos contredisent « sans chrono » ✅ de `REGLES_CARTES_COMBAT.md`).

## 4. Nombres spirituels et Prizes ✔ (guide §2.5)
- Chaque carte a **1 nombre** (début du jeu) puis **jusqu'à 4**, un par coin. Par défaut : celui du haut à droite ; le stick C permet d'en choisir un autre.
- En attaque, le Prize **augmente** les dégâts (après la défense) ; en défense, il **réduit** les dégâts subis.
- **Suite** : nombres **strictement** à la suite, croissants ou décroissants, sans carte en trop (1-2-3-4 oui ; 1-2-3-4-3 non). **Groupes** : chaque carte doit appartenir à un groupe (6-6-7-7-7 oui ; 6-6-7 rien).
- Plusieurs **groupes se cumulent** (ex. 2 paires) ; une **suite ne se cumule avec rien** (wiki Fandom, page « Prize » collée par l'auteur ✔).
- ✘ Les pourcentages du premier texte étaient faux. Les vrais (attaque / défense ; « avec 9 » = groupe ou suite contenant des 9, plus fort) ; **le wiki donne les mêmes chiffres en attaque** ✔ ; en défense il diffère sur 2 cases (suite de 8 : −71 % ; 9→1 : −75 %), le guide paraît plus cohérent :

| Groupe de N cartes identiques | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|
| Normal | 10 / −9 | 21 / −17 | 33 / −24 | 45 / −31 | 57 / −36 | 69 / −40 | 81 / −44 | 93 / −48 |
| Avec 9 | 15 / −13 | 31 / −23 | 49 / −32 | 67 / −40 | 85 / −45 | 103 / −50 | 121 / −54 | 139 / −58 |

| Plusieurs groupes | 2 paires | 3 paires | 4 paires | 2 brelans | 3 brelans | 2 carrés |
|---|---|---|---|---|---|---|
| % | 13 / −11 | 26 / −20 | 40 / −28 | 39 / −28 | 65 / −39 | 64 / −39 |

| Suite de N cartes | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 (9→1 / 1→9) |
|---|---|---|---|---|---|---|---|---|
| Normal | 13 / −11 | 28 / −21 | 45 / −31 | 64 / −39 | 86 / −46 | 111 / −52 | 139 / −58 | 255 / −71 · 306 / −75 |
| Avec 9 | 19 / −15 | 42 / −29 | 67 / −40 | 96 / −48 | 129 / −56 | 166 / −62 | 208 / −67 | — |

## 5. Classes, évolution des cartes, fusions, butin (autres sources, à confirmer par le guide)
- **Classes** ✔ (wiki Fandom, page « Class » collée par l'auteur ; ✘ le premier texte se trompait à partir de la classe 2) :

| Classe | Deck max | Main | Combo | Temps pour la 1ʳᵉ carte | Attaque d'esprit |
|---|---|---|---|---|---|
| 1 | 20 | 3 | 2 | infini | 70 (élément 50) |
| 2 | 25 | 4 | 3 | infini | 140 (100) |
| 3 | 30 | 5 | 4 | 30 s | 210 (150) |
| 4 | 40 | 6 | 5 | 10 s | 280 (200) |
| 5 | 50 | 7 | 6 | 7 s | 350 (250) |
| 6 | 60 | 7 | 9 | 5 s | 420 (300) |

- La classe monte (« Class Up ») en présentant **la carte de classe du personnage** au prêtre de l'église ; une classe peut être sautée. Les personnages ne commencent pas tous en classe 1 (certains en classe 2 ou 3).
- Cartes qui **changent avec le temps** ✔ (Wikipédia, LP Archive, RPGFan) : **la plupart** des cartes changent ; la nourriture pourrit puis moisit, alors qu'elle est **la principale source de soin** ; beaucoup d'objets finissent inutilisables. Exemples : Lait Pow → Yaourt → Fromage, bananes qui noircissent, épée de feu qui refroidit en épée courte. ? durées. Selon RPGFan, on peut **piocher en plein combat une carte qui a changé** (mauvaise surprise). **Pour Paper Cart** : ✅ temps d'exploration, figé en combat (choix 1A).
- **SP Combos** ✔ (RPGFan, Bear Wiseman) : des cartes précises jouées **dans l'ordre, seules dans le combo**, créent une nouvelle carte, reçue **dans le butin de fin de combat**. Environ 141 recettes, certaines devinables, d'autres absurdes, quelques-unes données par des « recettes secrètes » trouvées dans le monde. Exemples : Bloc de glace puis Couteau à sculpter = Sculpture de glace ; Concombre + Miel = Melon miel.
- Fin de combat ✔ : l'expérience se garde et s'applique **à l'église** (grande fleur aux points de sauvegarde), jusqu'à 10 niveaux d'un coup ; **une seule** carte de butin « à choisir » par combat, quel que soit le nombre d'ennemis ; les cartes « gratuites » toutes. Pas d'argent gagné en combat : on **vend les photos** des ennemis (carte appareil photo). ? choix au nom seulement.

- Autres faits (Wikipédia) ✔ : plus de 1 000 cartes, qui servent aussi d'**inventaire** et aux quêtes ; 3 types en combat : **armes** (attaque), **armures** (défense), **effets** (soin…) ; le **Fromage soigne plus que le Lait**, une **banane pourrie blesse** si on la mange ; les **Finishers** sont des coups propres à chaque personnage, trouvés en jouant ; un niveau augmente PV, attaque ou défense.
- **Le joueur est un « esprit gardien »** invisible : ses réponses dans les dialogues renforcent les **liens** avec les personnages, qui aident en combat ✔ (Wikipédia). *(Parallèle avec Paper Cart : le joueur est « l'Épaisseur », `VISION.md`.)*

## 6. Comment sont faites les 141 recettes (SP Combos) ✔ (wiki Fandom, page collée par l'auteur)
- Ingrédients **dans l'ordre** indiqué, sauf mention contraire ; de 2 à 5 cartes.
- **Les cartes d'attaque servent d'ustensiles** : **Feu** = cuire, **Lame** = couper ou sculpter, **Eau** = arroser, **Lumière** = sécher au soleil, **Ténèbres** = faire pourrir. Ex. Œuf + feu faible = Œuf mollet ; Œuf + feu moyen = Œuf au plat ; Blé + Eau + feu moyen = Pain frais ; Fleur + Ténèbres = Fleur morte.
- **L'intensité compte** : viande + feu faible ou moyen = viande séchée ; + feu fort = Viande carbonisée.
- **Des familles d'ingrédients** : n'importe quel fruit, poisson, viande, bois, papier, « nourriture froide »… Beaucoup sont classées **bonnes ou mauvaises** (fraîches ou abîmées).
- **L'état de la carte change le résultat** : 4 bons poissons = Plateau de sashimis frais, 4 mauvais = Plateau de sashimis rassis ; 4 bons fruits = Corne d'abondance, 4 mauvais = Corne pourrie ; Bon vin + Fromage = Fondue, Mauvais vin + Fromage = Moisissure verte ; Poupée + Bonne fleur = Poupée mignonne, + Mauvaise fleur = Poupée qui pleure.
- **Des recettes en chaîne** : un résultat sert d'ingrédient (Riz → Riz à sushi → Sushi de luxe ; trois sculptures → Trésor ; Lettres d'amour 1, 2, 3 → Lettre de harceleur ; Recettes secrètes 1 à 9 dans l'ordre → Recette secrète 10).
- **De l'absurde assumé** : Avocat + Sauce soja = Thon gras ; Miel + Fromage = Châtaignes ; Viande + feu + Gomme de bouleau = Glace à la vanille.
- Exemples proches de nos produits : Lait + Fraises + Sucre = Lait-fraise ; Bon fruit + Sucre = Tarte aux fruits ; Glace + bon fruit = Sorbet ; Pain frais + Confiture + Lait = Petit-déjeuner occidental ; Fromage + Feu + Pain frais = Fondue.
- Guide français collé par l'auteur ✔ : le combo ne marche que si l'on joue **seulement les cartes demandées**, sans attaque ni défense après. L'intensité vient de **la carte jouée** (Éclat de feu 1-2 = faible, 3-4 = moyen, 5-6 = puissant). **Bananes vertes et Bananes mûres comptent comme « mauvais fruits »** : seul le fruit à point est « bon » (comme notre Mûr = meilleur stade). **Un feu trop fort rate presque tout** : beaucoup de recettes donnent alors des **Cendres** (l'échec a son propre résultat). Certaines recettes sont révélées par des **Recettes secrètes** trouvées en jeu.
- Second guide français collé par l'auteur : **une recette jouée une fois s'inscrit dans un menu du jeu** (un carnet, comme le pilier 2 de `VISION.md`). Sa liste contient des erreurs : elle écrit « Bœuf » là où le wiki anglais écrit « Egg » (œuf) et où l'autre guide écrit « Œuf », dans les recettes 41, 42, 43 et 123 (résultats : œuf mollet, œuf au plat…) ; le wiki reste la source pour les recettes.
- Certaines recettes améliorent des cartes de soutien (« Yell » niv. 1 → 4).
- *Rapprochements avec Paper Cart (pour le tri, ❓)* : combos « par propriétés » du pilier 2 de `VISION.md` = les familles d'ingrédients ; stade Frais / Pourri = bon / mauvais ingrédient ; Ténèbres = faire pourrir exprès.

## 7. Critiques connues (à éviter ou à corriger dans Paper Cart)
- Trop de **chance** (RPGFan) : main bloquée par des cartes injouables (que des armures quand on doit attaquer, ou l'inverse), aucun moyen de chercher une carte ni de défausser.
- Faiblesses des boss jamais annoncées ; SP Combos introuvables sans guide, parfois obligatoires.
- Temps de réaction inégal selon les personnages ; un seul deck par personnage, pas de decks de rechange.
- Remaster 2023 : seul changement noté pour le combat, la possibilité de couper les rencontres.

## Sources
- Guide GameFAQs n° 47134, §2.5 (texte collé par l'auteur ; site illisible en automatique).
- [Critique RPGFan (2024, remaster Switch)](https://www.rpgfan.com/review/baten-kaitos-eternal-wings-and-the-lost-ocean-3/) · [Critique Bear Wiseman (remaster 2023)](https://www.bearwiseman.com/game-reviews/game-review-baten-kaitos-eternal-wings-and-the-lost-ocean-2023) · discussion GameFAQs n° 54328640 : illisible en automatique.
- [Wikipédia (anglais), « Gameplay »](https://en.wikipedia.org/wiki/Baten_Kaitos:_Eternal_Wings_and_the_Lost_Ocean) · [LP Archive, parties 1, 2, 5](https://lparchive.org/Baten-Kaitos-Eternal-Wings-and-the-Lost-Ocean/) · [All The Tropes](https://allthetropes.org/wiki/Baten_Kaitos)
- **Parties du guide encore utiles** : types de cartes (Magnus), classes et église, cartes qui changent avec le temps, combinaisons de cartes, butin de fin de combat.
