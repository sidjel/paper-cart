# Prototype B — Proposition de règles du combat (à valider)

> Proposition de Claude, séance 120 (v2, après les choix 1A et 2A de l'auteur). Tout est 🧪 À TESTER sauf mention ✅. Une fois validée, elle sera versée dans `REGLES_CARTES_COMBAT.md` et ce fichier sera supprimé. Toutes les valeurs seront réglables dans ⚙ ; une simulation de centaines de combats aidera à les régler.
> ⚠️ **À retrier** (séance 120) : l'auteur a fait de *Baten Kaitos* l'unique référence (`REFERENCE_BATEN_KAITOS.md`) ; cette proposition sera revue point par point après le tri.
> Question du prototype : **est-ce fun de faire pourrir ses cartes et de les lancer ?**

## Vieillissement ✅ choix 1A de l'auteur (séance 120)
- Les cartes vieillissent avec le **temps de jeu passé à explorer**, comme *Baten Kaitos*. **Horloge arrêtée** pendant le combat, les menus, les pauses et les dialogues : **une carte ne change jamais de stade en plein combat**.
- Raison (auteur) : vieillir à chaque carte jouée ferait tout pourrir en un ou deux combats, sans retour possible. Ce choix remplace « Chaque carte jouée fait vieillir les autres » du texte d'origine du prototype B (`PROTOTYPES.md`).
- Chaque carte a **son propre âge** (l'heure de son scan compte). Durée d'un stade : **6 minutes de jeu** [TEMP] (réglable dans ⚙ ; un bouton du diagnostic fait vieillir les cartes pour les essais, jamais une commande de jeu).
- **Surgelé** (Glace) : Frais longtemps (2 stades), Mûr très bref (¼ de stade), puis Pourri.
- Le dilemme se joue donc **entre les combats** : « je l'utilise tant qu'elle est mûre, ou je la garde pour la lancer pourrie ? » ; et **pendant le combat** : quelle carte jouer face au coup annoncé.
- Pour retrouver des cartes fraîches (plus tard, pas dans B) : scanner d'autres produits, fusionner (C), la Glacière.

## Déroulé d'un tour
1. **Pioche** : la main se complète jusqu'à 5 cartes. Pioche vide : la défausse est mélangée (mélange à graine) et redevient la pioche.
2. **Le joueur joue 0 à 3 cartes**, une par une ; l'effet s'applique tout de suite.
3. **« Fin du tour »** : l'ennemi fait le coup annoncé, puis **annonce le suivant** (icône et chiffre au-dessus de sa tête). Les protections du joueur disparaissent ensuite.

## Les effets (liste fermée, chiffres [TEMP])
- **Soin X** : rend X PV (sans dépasser le maximum). **Protection X** : absorbe X dégâts du prochain coup ennemi.
- **Attaque X** : X dégâts. **Lancer** : la carte est jetée sur l'ennemi et **sort du combat** (❓ question 2).
- **Poison X** : X dégâts au début de chacun des 3 prochains tours de l'ennemi (les poisons s'additionnent).
- **Gêne X** : le prochain coup de l'ennemi fait X dégâts de moins. **Pioche X** : piocher X cartes.

## Les 12 cartes de départ (noms de `REGLES_CARTES_COMBAT.md`, produits déjà dessinés)
| Famille | Frais | Mûr | Pourri |
|---|---|---|---|
| Banane | Banane Verte : Soin 3 | Banane Parfaite : Soin 7 | Bouillie Brune : Lancer 3 + Gêne 3 |
| Steak | Steak Haché Premier Prix : Protection 5 | Steak Douteux : Attaque 7 | Bactérie Mortelle : Lancer + Poison 3 |
| Lait (évolutif) | Lait Entier : Soin 3 | Lait Tourné : Lancer 2 (le creux) | **Fromage Vivant : Attaque 10**, reste dans la main (il mord) |
| Baguette | Pain Baguette : Protection 3 | Baguette Dure : Attaque 7 | Poussière de Pain : Lancer 2 + Gêne 2 |
| Glace (surgelé) | Glace Vanille : Protection 6 | Soupe Sucrée : Soin 6 (bref) | Flotte Collante : Lancer 2 + Gêne 4 |
| Pizza | Pizza Ananas : Soin 4 | Pizza Tiède : Soin 3 + Protection 3 | Scandale Culinaire : Lancer, **annule le prochain coup ennemi** |
| Pile (s'use) | Pile LR6 Neuve : Attaque 5 | Pile Faible : Attaque 3 | Acide de Pile : Lancer + Poison 3 |
| Céréales | Céréales Fluo : Pioche 2 | Céréales Molles : Soin 4 | Sucre Toxique : Lancer + Poison 4 |
| Bière | Bière Fraîche : Soin 2 + Pioche 1 | Bière Chaude : Attaque 5 (secouée) | Vomi de Soirée : Lancer + Poison 2 + Gêne 3 |
| Plante | Plante Verte : Protection 3 | Plante Florissante : Soin 3 pendant 3 tours | Tige Morte : Lancer 2 |
| ❓ 11ᵉ et 12ᵉ | voir question 1 | | |

- Règle générale : **Frais = soin ou protection, Mûr = meilleur effet, Pourri = arme lancée**. Deux exceptions voulues : la **Pile** s'use (meilleure neuve) ; le **Lait** fermente (le pire au milieu, le meilleur à la fin).
- Pour B1 (combat d'essai seul), le panier part avec des stades mélangés (environ 5 Frais, 4 Mûres, 3 Pourries) pour essayer tous les rôles.

## 3 combos à découvrir (2 cartes jouées dans le même tour ; recettes de `REGLES_CARTES_COMBAT.md`)
Nom « ??? » jusqu'à la première découverte (le nom se révèle, le narrateur réagit). Le combo remplace les effets des deux cartes.
- **Milkshake Protéiné** : Banane + Lait (aucune pourrie) → Soin 8 + Protection 4.
- **Burger Gras** : Steak + Baguette (aucune pourrie) → Attaque 12.
- **Plante Mutante** : Plante + **Acide de Pile** → Attaque 6 + Poison 3. *(le combo qui récompense la pourriture)*

## L'ennemi : la Cliente pressée (forme provisoire, Rayon 2)
- **32 PV** [TEMP] ; le héros a **30 PV** [TEMP].
- Ses coups, toujours dans le même ordre (lisible, pas de hasard injuste) : **Coup de cabas** (5) → **Coup de cabas** (5) → **« Je suis pressée ! »** (Protection 6, son coup suivant +3) → **Charge de chariot** (10 + 3) → **Coupon de réduction** (Soin 5) → on recommence.
- **Impatience** : à partir du 7ᵉ tour, ses coups font +2 dégâts de plus à chaque tour.
- Victoire : elle lâche le dernier rouleau (histoire plus tard). Défaite : on recommence le combat.

## Ordre de construction (chaque étape jouable, arrêt pour essai)
- **B1** : le duel, panier d'essai aux stades mélangés : PV, main de 5, 3 cartes par tour, coup annoncé, victoire, défaite ; clavier, manette, doigt ; la simulation pour régler les chiffres.
- **B2** : le vieillissement avec le temps de jeu (cartes qui se retournent dans le Panier pendant l'exploration), puis le combat avec ses propres cartes.
- **B3** : les 3 combos, le moment de découverte, ~10 répliques [TEMP] du narrateur.
