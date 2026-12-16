# Règles des cartes et du combat

> Lire seulement pour B et C (combat, vieillissement, combos). Balises : ✅ VALIDÉ · 🧪 À TESTER · ❓ À DÉFINIR · [TEMP] provisoire.
> ✅ **Référence unique (séance 120)** : *Baten Kaitos*, résumé et vérifié dans `REFERENCE_BATEN_KAITOS.md`. Une décision validée qui nuit à la cohérence du combat se revoit (demande de l'auteur).
> Règles exactes, chiffres et panier de départ, à valider : `COMBAT_PROPOSITION.md`.

## Combat ✅ VALIDÉ (tri de *Baten Kaitos*, choix de l'auteur séance 120 : 1C 2A 3A 4B 5A 6A 7A 8B 9A 10A 11A 12A 13A)
- **Abandon de l'ancien plateau 5×2** de Maxi-Gouffre. Face à face, tour par tour, points de vie des deux côtés.
- (1C) On voit **combien de coups** l'ennemi va porter et **leur élément** : une couleur émane de ses cartes. On ne voit pas leur force. *(Remplace « l'ennemi annonce son prochain coup ».)*
- (2A) **Deux moments séparés** : à son tour, on attaque **ou** on soigne, une seule cible pour tout le tour (1A, 16/12/2026, comme *Baten Kaitos 1* : **on choisit la cible** au début du tour, la Cliente ou soi-même, pour tout le combo ; sur soi, seuls les soins ; une carte à deux usages, comme la Bière, est lancée sur elle et bue sur soi ; les anciens boutons de choix restent en pause dans ⚙ ; 3C : pendant une attaque, une carte de soin se joue aussi, mais **elle soigne la Cliente**, réglage ⚙) ; au tour de l'ennemi, on pare **chaque coup** avec une carte de défense de sa main. Les cartes qui ne servent pas à ce moment sont grisées.
- (1B, 15/12/2026, **remplace 3A « jamais de chronomètre »**) **Chrono comme Baten Kaitos** : le 1er choix du tour reste libre ; ensuite, un temps limité pour choisir la carte suivante du combo (sinon le combo s'arrête) et pour parer chaque coup de l'ennemi (sinon le coup passe sans défense). Le médaillon ∞ montre les secondes. [TEMP] 4 s et 5 s, réglables dans ⚙, chrono coupable.
- (4B) Une carte jouée est **aussitôt remplacée** par la suivante du deck ; deck vide = **un tour perdu** pour remélanger. (Choix 2, 15/12/2026, comme *Baten Kaitos*) **Plus de « Passe »** (en pause dans ⚙) : une carte qui ne sert pas se **joue sans effet** pour s'en débarrasser et **arrête le combo** ; au tour de l'ennemi, on la **jette** et on en pioche une autre, le coup attend.
- (5A) **Le stade décide du type** de la carte (armure, soin, arme, arme lancée), donc du moment où l'on peut la jouer. Une carte pourrie mangée ferait mal : on la lance.
- (6A, revu) **Nombres de 1 à 9** ✅ **tirés au hasard à chaque pioche**, comme dans *Baten Kaitos* (choix de l'auteur, séance 120, suite 16 : avec le prix, deux cartes identiques auraient toujours le même chiffre) ; affichés en haut à droite de la carte. Paires et suites donnent les bonus (« Prizes ») de *Baten Kaitos*, avec ses pourcentages : **en jeu depuis le 15/12/2026 (4A)**, en attaque (dégâts en plus) et en défense (PV rendus) ; `src/core/prize.js`, réglage ⚙ « Bonus des chiffres ».
- (7A, revu : choix 1A 2A 3A 4A suivants) **Natures** (remplacent l'élément unique de *Baten Kaitos*) : chaque carte a **1 ou 2 natures**, en petites icônes, qui **changent avec le stade**. Le stade (âge) et la nature (goût, matière) sont deux choses différentes : un aliment pourri devient en général **Moisi**.
  - **4 paires qui s'annulent** dans un même tour : **Chaud ↔ Glacé, Sucré ↔ Salé, Propre ↔ Moisi, Liquide ↔ Sec**.
  - **7 natures sans contraire**, qui se cumulent : **Tranchant, Contondant, Électrique, Gras, Acide, Amer, Piquant**.
  - Les ennemis ont des faiblesses et des résistances à des natures. **Électrique + Liquide** dans le même tour = **court-circuit** (bonus, prototype C).
  - À part, des **familles d'ingrédients** pour les recettes seulement (Fruit, Viande, Laitage, Boulangerie, Végétal, Papier, Outil…) : une recette peut demander « n'importe quel fruit ».
- (8B) À terme : **le héros seul, plus le chariot allié**, contre jusqu'à 3 ennemis (prototype B : 1 contre 1).
- (9A) **Le contenant fait la classe** : le deck, c'est ce qu'on porte. **Panier à main = classe 2** (25 cartes, main de 4, 3 cartes par tour, choix 1B) ; chariot = classe 3 (30, 5, 4) ; puis des contenants plus grands. *(Règle la question de la séance 51 ; capacité [TEMP] du panier : 6 → 25.)*
- (10A) **Points de fidélité** gagnés en combat, dépensés seulement à **la borne de l'accueil** (PV, attaque, défense).
- (11A) **Butin** : on **scanne l'ennemi vaincu** et on choisit **une carte parmi 3**.
- Jauge épique et attaque ultime mise en scène : prototype C.

## 4 familles d'évolution des cartes ✅ VALIDÉ (esprit *Baten Kaitos*)
1. **Stables** : ne vieillissent jamais (outils, objets fixes) ; utiles au combat ou en fusion.
2. **Périssables** : Frais = soin ou protection ; Mûr = meilleur effet ; Pourri = arme ou poison lancé.
3. **Évolutives (fermentation)** : se bonifient avec le temps (ex. Lait → Fromage Vivant, Kévin → Kévin Syndiqué).
4. **À potentiel de fusion** : fusionnables selon leurs propriétés ou à un stade précis.
- Règle **Surgelé** 🧪 À TESTER : longtemps Frais, très brièvement Mûr, puis Pourri.

## Déclenchement du vieillissement ✅ VALIDÉ (choix 1A de l'auteur, séance 120)
- **Temps de jeu passé à explorer** (comme *Baten Kaitos*) ; horloge arrêtée en combat, menus, pauses et dialogues : une carte ne change **jamais de stade en plein combat** (sinon tout pourrirait en un ou deux combats, sans retour possible).
- Remplace « Chaque carte jouée fait vieillir les autres » du texte d'origine du prototype B (`PROTOTYPES.md`). Durées : `COMBAT_PROPOSITION.md`.

## Recettes ✅ VALIDÉ (choix 12A et 13A de l'auteur, séance 120, d'après *Baten Kaitos*)
- On joue les cartes de la recette **dans l'ordre et seules dans le tour** : le nom se révèle aussitôt, le narrateur réagit, la nouvelle carte arrive **dans le butin**, la recette s'inscrit **au carnet**.
- **Le stade change le résultat** (bon ou mauvais ingrédient, deux plats différents) ; une recette ratée donne un **résultat raté** (comme les Cendres).
- **Ustensiles** : cartes outils du magasin, **stables** : Briquet = cuire, Ciseaux = couper, **Pain de glace** = refroidir (le bloc bleu des glacières, qui ne fond pas ; choix 3A). Les **Glaçons** sont une carte surgelée qui fond (Glaçons → Eau froide → Flaque).

## Réserve de cartes et de fusions 🧪 À TESTER
Reprise de `docs/archive/maxi-gouffre-GAME_DESIGN.md` §7.3 et §7.4. **Effets de plateau et puissances à réécrire** pour le face à face avant de coder B (ici : noms des stades et notes seulement).
- **20 familles** (Frais → Mûr → Pourri) :
  - banane : Banane Verte → Banane Parfaite → Bouillie Brune (malus)
  - steak : Steak Haché Premier Prix → Steak Douteux → Bactérie Mortelle
  - lait : Lait Entier → Lait Tourné → Fromage Vivant (fermentation)
  - baguette : Pain Baguette → Baguette Dure → Poussière de Pain
  - glace : Glace Vanille → Soupe Sucrée → Flotte Collante (surgelé, malus)
  - pizza : Pizza Ananas → Pizza Tiède → Scandale Culinaire (malus, ne fusionne avec rien)
  - pile : Pile LR6 Neuve → Pile Faible → Acide de Pile (malus)
  - céréales : Céréales Fluo → Céréales Molles → Sucre Toxique
  - influenceur : Influenceur Fitness → Influenceur Fatigué → Influenceur Annulé (malus)
  - enfant : Enfant Hurlant → Enfant Épuisé → Enfant Endormi
  - console : Console Portable → Console Rayée → Console Brickée
  - papier : Papier Toilette → Dernier Rouleau → Carton Vide (monnaie de troc)
  - bière : Bière Fraîche → Bière Chaude → Vomi de Soirée (malus)
  - kévin : Kévin (Caissier) → Kévin (Démissionnaire) → Kévin (Syndiqué) (fermentation)
  - mixeur : Mixeur Bon Marché → Mixeur Surchauffé → Explosion Électrique (outil)
  - scotch : Scotch Gris → Scotch Poussiéreux → Colle Sèche (outil joker)
  - plante : Plante Verte → Plante Florissante → Tige Morte
  - chat : Chat Errant → Gros Matou → Boule de Poils (mange la Bactérie Mortelle)
  - cassette : Cassette Maudite → Bande Démagnétisée → Entité Libérée (rare, fermentation)
  - grand-mère : Grand-Mère Perdue → Grand-Mère Paniquée → Héritage (PNJ allié, fermentation)
- **6 recettes** : Milkshake Protéiné (banane + lait) · Burger Gras (steak + baguette) · Petit-Dèj Épique (lait + céréales) · Ado Muet (enfant + console) · Plante Mutante (plante + pile pourrie) · Lance de Fortune (baguette + scotch).

## Déjà en place dans le jeu (provisoire, d'après le code)
- 12 produits définis dans `src/data/products.json` : dans `rayon-essai` (10 sur l'étagère, 1 sur une table, 1 dans le chariot) et 6 sur l'étagère dans `rayon-2`.
- Une carte = nom, puissance, stade de départ (Frais ou Mûr), propriétés ; icône de stade (forme + couleur).
- Le Panier comporte deux onglets (Cartes avec filtres, retournement en grand au clic/toucher et échange quand il est plein ; Objets). Pas de vieillissement, pas de familles, pas de combat.

## Technique du combat 🧪 À TESTER (prototype B ; noté séance 64)
- Le combat se joue **dans le décor déjà chargé** (aucun rechargement de lieu) ; la caméra cadre le duel ; marche, scan et animations d'ambiance sont en pause.
- Les cartes en main utilisent des **emplacements préparés et réutilisés**, jamais recréés à chaque pioche.
- Le vieillissement avance avec le **temps de jeu** (pas fixe de la boucle), **jamais avec l'horloge réelle** (onglet caché, appareil en veille) ; figé en combat, menus, pauses et dialogues (✅ séance 120).
- Une carte qui change de stade est signalée (animation, son court) et **ne change jamais pendant qu'on la sélectionne**.
- Les combos et recettes sont **dans les données**, jamais écrits dans le code.

