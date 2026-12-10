# Règles des cartes et du combat

> Lire seulement pour B et C (combat, vieillissement, combos). Balises : ✅ VALIDÉ · 🧪 À TESTER · ❓ À DÉFINIR · [TEMP] provisoire.
> Avant de coder B : une page de règles exactes et 12 cartes de départ, à faire valider (`PROTOTYPES.md`).
> ✅ **Référence unique (séance 120)** : *Baten Kaitos*, résumé et vérifié dans `REFERENCE_BATEN_KAITOS.md` ; tri à faire (ce qu'on garde, ce qu'on modifie).
> Proposition en attente, à retrier d'après cette référence : `COMBAT_PROPOSITION.md`.

## Combat face à face ✅ VALIDÉ (prototype B)
- **Abandon de l'ancien plateau 5×2** de Maxi-Gouffre.
- Face à face, tour par tour, sans chrono (*Baten Kaitos*, *Final Fantasy*).
- Points de vie des deux côtés.
- Panier de 12 cartes, main de 5, jusqu'à 3 cartes jouées par tour.
- ❓ À DÉFINIR avant B (séance 51) : « Panier de 12 cartes » ne colle pas avec le contenant porté ([TEMP] panier = 6, chariot plus grand : `GAME_DESIGN.md`). Combien de cartes en combat, et d'où viennent-elles (tout le contenu du panier ou du chariot ? un choix avant le combat ?) ?
- L'ennemi **annonce son prochain coup**.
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

