# Prototype B — Règles exactes du combat (proposition v3, à valider)

> Séance 120. Construite sur les 13 choix de l'auteur (`REGLES_CARTES_COMBAT.md`, d'après `REFERENCE_BATEN_KAITOS.md`). Les **principes** sont ✅ ; les **chiffres** sont tous [TEMP], réglables dans ⚙, et une simulation de centaines de combats aidera à les régler. Une fois validé, ce fichier sera versé dans `REGLES_CARTES_COMBAT.md` puis supprimé.
> ⚠️ **À reprendre** après les choix 1B, 3A, 4A (déjà notés dans `REGLES_CARTES_COMBAT.md`) : panier = classe 2 (25 cartes, main de 4, 3 cartes par tour), Pain de glace, Steak Carbonisé ; **les éléments sont en révision** (plusieurs natures par carte, selon le stade).
> Question du prototype : **est-ce fun de faire pourrir ses cartes et de les lancer ?**

## Le combat en une phrase
Le héros contre la Cliente pressée au Rayon 2. On voit **combien de coups** elle prépare et **leur couleur** (leur élément). À son tour, on attaque **ou** on se soigne avec jusqu'à 2 cartes ; à son tour à elle, on pare **chaque coup** avec une armure. Les cartes pourries sont **sales** : c'est sa faiblesse.

## Déroulé
1. **Début** : le deck (le contenu du panier : 20 cartes) est mélangé (mélange à graine) ; main de **3**.
2. **Tour du héros** (il commence) : au choix
   - **Attaquer** : 1 ou 2 cartes **Arme** ou **Arme lancée** sur l'ennemi ;
   - **Se soigner** : 1 ou 2 cartes **Soin** sur soi ;
   - **Passe** : jeter 1 à 3 cartes de sa main et en piocher autant ; le tour s'arrête.
   La 1ʳᵉ carte fixe la cible : les cartes de l'autre sorte sont grisées. **Chaque carte jouée est aussitôt remplacée** par la suivante du deck.
3. **Tour de l'ennemi** : pour **chaque coup**, on joue **une carte Armure** ou « pas de défense ». Pas de chronomètre : le jeu attend notre choix à chaque coup.
4. **Fin du tour de l'ennemi** : il prépare le suivant ; on voit **le nombre de coups** et **la couleur** qui émane de ses cartes (son élément), pas leur force.
5. **Deck vide** : le tour suivant du héros sert à remélanger la défausse (tour perdu). Les cartes jouées, même lancées, reviennent ainsi dans le deck.
6. **Fin** : victoire quand l'ennemi tombe à 0 PV, défaite quand le héros y tombe (on recommence le combat).

## Calculs
- **Attaque** : somme des cartes du tour × bonus de nombres × élément.
- **Défense** : chaque coup moins la valeur de l'armure jouée (minimum 0). Une armure de l'**élément opposé** au coup pare le **double**.
- **Nombres (prix sur l'étiquette)** : chaque carte a un chiffre de 1 à 9. Avec 2 cartes par tour (classe 1) : paire +10 %, paire de 9 +15 %, suite de 2 +13 %, suite de 2 avec un 9 +19 % ; en défense, sur les armures du tour : −9 %, −13 %, −11 %, −15 % de dégâts (pourcentages de *Baten Kaitos*).
- **Éléments** : Chaud ↔ Froid, Sucré ↔ Salé, Propre ↔ Sale. Deux cartes d'éléments opposés dans le même tour **perdent leur élément**. Faiblesse ×1,5 ; résistance ×0,5.
- **Poison X** : X dégâts au début de chacun des 3 prochains tours de l'ennemi (les poisons s'additionnent).

## Le panier de départ : 20 cartes (prototype B1, stades mélangés car le vieillissement vient en B3)
Les cartes pourries sont toutes de l'élément **Sale**.

| Carte (nb) | Élément | Prix | Frais | Mûr | Pourri |
|---|---|---|---|---|---|
| Banane (2) | Sucré | 2 | Banane Verte : Soin 30 | Banane Parfaite : Soin 60 | Bouillie Brune : Lancer 25 |
| Steak (2) | Salé | 5 | Steak Haché Premier Prix : Armure 30 | Steak Douteux : Arme 45 | Bactérie Mortelle : Lancer 20 + Poison 10 |
| Baguette (2) | Salé | 1 | Pain Baguette : Armure 25 | Baguette Dure : Arme 50 | Poussière de Pain : Lancer 15 |
| Céréales (2) | Sucré | 3 | Céréales Fluo : Armure 20 | Céréales Molles : Soin 40 | Sucre Toxique : Lancer 30 + Poison 10 |
| Pile (2) | aucun | 7 | Pile LR6 Neuve : Arme 40 | Pile Faible : Arme 20 | Acide de Pile : Lancer 25 + Poison 10 |
| Lait (1, se bonifie) | Froid | 1 | Lait Entier : Soin 35 | Lait Tourné : Lancer 15 | **Fromage Vivant : Arme 80** |
| Glace (1, surgelé) | Froid | 4 | Glace Vanille : Armure 40 | Soupe Sucrée : Soin 70 | Flotte Collante : Lancer 20 |
| Pizza (1) | Chaud | 6 | Pizza Ananas : Soin 45 | Pizza Tiède : Armure 30 | Scandale Culinaire : Lancer 40 |
| Bière (1) | Froid | 3 | Bière Fraîche : Soin 25 | Bière Chaude : Arme 40 | Vomi de Soirée : Lancer 30 + Poison 10 |
| Plante (1) | Propre | 8 | Plante Verte : Armure 25 | Plante Florissante : Soin 50 | Tige Morte : Lancer 15 |
| Briquet (2, outil) | Chaud | 9 | Arme 30, ne vieillit pas | | |
| Glaçons (2, outil) | Froid | 4 | Armure 30, ne vieillit pas | | |
| Ciseaux (1, outil) | aucun | 6 | Arme 35, ne vieillit pas | | |

- Le Lait se bonifie : le pire au milieu, le meilleur à la fin. La Pile s'use : meilleure neuve.
- Panier d'essai de B1 [TEMP] : 8 cartes fraîches, 7 mûres, 5 pourries.

## L'ennemi : la Cliente pressée (forme provisoire)
- **200 PV** ; le héros a **150 PV**. Maniaque de la propreté : **faible au Sale** (×1,5), **résiste au Propre** (×0,5).
- Ses coups (tirés à graine, on n'en voit que le nombre et la couleur) : **Coup de cabas** (1 coup de 30, sans élément) ; **Rafale de coupons** (3 coups de 12) ; **Lingette désinfectante** (2 coups de 18, Propre) ; **Charge de chariot** (1 coup de 45).

## Recettes (B4) : 2 cartes, dans l'ordre, seules dans le tour
- Banane + Lait (aucun pourri) → **Milkshake Protéiné** (Soin 90).
- Steak + Baguette (aucun pourri) → **Burger Gras** (Arme 90).
- Lait + Céréales (aucun pourri) → **Petit-Dèj Épique** (Soin 60 + Armure 30).
- Plante + Acide de Pile → **Plante Mutante** (Lancer 70, Sale).
- Steak frais ou mûr + Briquet → **Steak Grillé** (Soin 60) ; Bactérie Mortelle + Briquet → **Steak Carbonisé** (raté : Lancer 10 ; choix 4A).
- Banane frais ou mûre + Glaçons → **Banane Givrée** (Armure 50, Froid) ; Bouillie Brune + Glaçons → **Bouillie Gelée** (raté : Armure 5).

## Ordre de construction (chaque étape jouable, arrêt pour essai)
- **B1** : le duel. Deck, main de 3, attaque ou soin (2 cartes), défense coup par coup, coups préparés visibles (nombre et couleur), deck vide, Passe, victoire et défaite ; clavier, manette, doigt ; la simulation pour régler les chiffres.
- **B2** : les prix sur l'étiquette et leurs bonus ; les éléments et la faiblesse au Sale.
- **B3** : le vieillissement avec le temps d'exploration (cartes qui se retournent dans le Panier) ; le combat avec ses propres cartes ; le butin (scanner l'ennemi vaincu, 1 carte parmi 3).
- **B4** : les recettes, le carnet, ~10 répliques [TEMP] du narrateur.
- Plus tard : points de fidélité à la borne de l'accueil, chariot allié, plusieurs ennemis, chariot = classe 2.
