# Prototype B — Proposition de règles du combat (à valider)

> Proposition de Claude, séance 120, **rien n'est validé** : tout est 🧪 À TESTER. Une fois validée, elle sera versée dans `REGLES_CARTES_COMBAT.md` et ce fichier sera supprimé. Toutes les valeurs seront réglables dans ⚙ ; une simulation de centaines de combats aidera à les régler.
> Question du prototype : **est-ce fun de faire pourrir ses cartes et de les lancer ?**

## Le combat en une phrase
Le héros et la Cliente pressée face à face au Rayon 2 ; elle **annonce son prochain coup** ; on joue **jusqu'à 3 cartes** de sa main de 5 ; **chaque carte jouée fait vieillir celles qu'on garde en main** : il faut choisir entre jouer une carte maintenant ou la laisser mûrir, puis pourrir, pour la lancer.

## Déroulé d'un tour
1. **Pioche** : la main se complète jusqu'à 5 cartes. Pioche vide : la défausse est mélangée et devient la pioche (mélange à graine, comme partout dans le jeu).
2. **Le joueur joue 0 à 3 cartes**, une par une, l'effet s'applique tout de suite. **Après chaque carte jouée, les cartes restées en main prennent +1 cran d'âge.** Une carte qui change de stade se retourne sous nos yeux (pas pendant qu'on la sélectionne).
3. **« Fin du tour »** : l'ennemi fait le coup annoncé, puis **annonce le suivant** (icône et chiffre au-dessus de sa tête).
4. Les protections du joueur disparaissent à la fin du tour de l'ennemi.

## Vieillissement en combat
- **3 crans par stade** [TEMP] : une carte gardée en main pendant un tour où l'on joue 3 cartes passe au stade suivant. Simple à lire : **garder = vieillir**.
- Seules les cartes **en main** vieillissent. La pioche et la défausse ne bougent pas.
- **Surgelé** (Glace) : Frais pendant 5 crans, Mûr pendant **1 seul cran** (le moment parfait, à ne pas rater), puis Pourri.
- **Stables** : ne vieillissent jamais.
- Une carte **lancée** (effet « Lancer ») est partie : elle ne revient pas dans la pioche de ce combat.

## Les effets (liste fermée, chiffres [TEMP])
- **Soin X** : rend X PV (sans dépasser le maximum).
- **Protection X** : absorbe X dégâts du prochain coup ennemi.
- **Attaque X** / **Lancer X** : X dégâts. Lancer = la carte est jetée et sort du combat.
- **Poison X** : X dégâts au début de chacun des 3 prochains tours de l'ennemi (les poisons s'additionnent).
- **Gêne X** : le prochain coup de l'ennemi fait X dégâts de moins.
- **Pioche X** : piocher X cartes tout de suite.

## Les 12 cartes de départ (Frais → Mûr → Pourri)
| Carte | Famille | Frais | Mûr | Pourri |
|---|---|---|---|---|
| Banane | périssable | Banane Verte : Soin 3 | Banane Parfaite : Soin 6 | Bouillie Brune : Lancer 3 + Gêne 3 (elle glisse) |
| Pomme | périssable | Protection 4 | Pomme Croquante : Soin 3 + Protection 3 | Trognon : Lancer 5 |
| Steak | périssable | Protection 5 (bouclier de viande) | Steak à Point : Attaque 8 | Bactérie Mortelle : Poison 3 |
| Baguette | périssable | Protection 3 | Baguette Dure : Attaque 7 (on frappe avec) | Poussière de Pain : Lancer 2 + Gêne 2 |
| Œufs | périssable | Protection 5 | Œufs de la Veille : Soin 5 | Œufs Pourris : Lancer 3 + Poison 2 |
| Pizza | périssable | Soin 4 | Pizza Tiède : Soin 3 + Protection 3 | Scandale Culinaire : Lancer, **annule le prochain coup ennemi** |
| Bière | périssable | Soin 2 + Pioche 1 | Bière Secouée : Attaque 6 | Bière Éventée : Lancer 4 |
| Glace | surgelé | Glace Vanille : Protection 6 | Glace Parfaite : Soin 8 (1 cran seulement) | Flotte Collante : Lancer 2 + Gêne 4 |
| Lait | évolutif | Lait Entier : Soin 3 | Lait Tourné : Lancer 2 (le creux) | **Fromage Vivant : Attaque 12** (il mord) |
| Pile | stable | Pile LR6 : Attaque 4, toujours | — | — |
| Pâtes Zigzag | stable | Protection 3, toujours | — | — |
| Café Réveil | stable | Pioche 2, toujours | — | — |

Règle générale gardée : **Frais = soin ou protection, Mûr = meilleur effet, Pourri = arme lancée**. Les stables donnent une base sûre ; le Lait récompense celui qui ose le laisser tourner.

## 3 combos à découvrir (cartes jouées dans le même tour)
Leur nom reste « ??? » jusqu'à la première découverte (le nom se révèle, le narrateur réagit). Le combo remplace les effets des deux cartes.
- **Milkshake Protéiné** : Banane + Lait (ni l'une ni l'autre pourrie) → Soin 8 + Protection 4.
- **Burger Gras** : Steak + Baguette (ni l'un ni l'autre pourri) → Attaque 12.
- **Bombe Puante** : Œufs Pourris + Fromage Vivant → Attaque 8 + Poison 4. *(le combo de ceux qui laissent tout pourrir)*

## L'ennemi : la Cliente pressée (forme provisoire)
- **32 PV** [TEMP] ; le héros a **30 PV** [TEMP].
- Ses coups, toujours dans le même ordre (lisible, pas de hasard injuste) : **Coup de cabas** (5 dégâts) → **Coup de cabas** (5) → **« Je suis pressée ! »** (Protection 6, et son coup suivant +3) → **Charge de chariot** (10 dégâts, +3) → **Coupon de réduction** (Soin 5) → on recommence.
- **Impatience** : à partir du 7ᵉ tour, ses coups font +2 dégâts de plus à chaque tour. Le combat ne peut pas traîner.
- Victoire : elle lâche le dernier rouleau (lien avec l'histoire plus tard). Défaite : on recommence le combat.

## Ordre de construction (chaque étape jouable, arrêt pour essai)
- **B1** : le duel sans vieillissement (stades fixes) : PV, main de 5, jouer 3 cartes, coup annoncé, victoire et défaite ; clavier, manette, doigt. *Ressenti : choisir ses cartes face à un coup annoncé, c'est clair et tendu.*
- **B2** : le vieillissement en main et le retournement des cartes ; la simulation pour régler les chiffres. *Ressenti : « je la joue maintenant ou je la laisse pourrir ? »*
- **B3** : les 3 combos, le moment de découverte, ~10 répliques [TEMP] du narrateur. *Ressenti : la surprise.*
