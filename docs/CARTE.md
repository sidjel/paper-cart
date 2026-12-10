# Carte du Maxi-Gouffre

> La liste des lieux, leurs liens, ce qu'on y fait et leur taille. On la fait **avant** de générer les images d'un lieu (séance 118, choix 1A, 2A et 3A de l'auteur).
> Balises : ✅ VALIDÉ · 🧪 À TESTER · ❓ À DÉFINIR · [TEMP] provisoire.

## Plan de l'Acte I

![Plan de l'Acte I](carte-acte1.svg)

- **Comment le lire** : vu du dessus, nord en haut, **à l'échelle**. La largeur d'une boîte est la largeur du lieu dans le jeu (l'écran en montre 1920) ; sa hauteur est la profondeur du sol où l'on marche. Trait plein : existe dans le jeu ; pointillés : à faire ou à refaire.
- **Passages** : vert = passage (plein : existe ; pointillé : proposé) ; orange = arche de la Réserve, fermée ; gris foncé = rayon fermé ; violet = portiques (le « bip ») ; rouge = portes du dehors, sortie interdite.
- Le plan est fabriqué par `tools/carte.mjs` (`node tools/carte.mjs docs/carte-acte1.svg`, tailles relevées dans `src/data/places/`) ; il sera refait à chaque changement.

## Décisions de l'auteur (séance 118)
- ✅ (1A) **Un hall central** : une allée centrale d'où partent les rayons ; on y repasse souvent (pratique pour garer et retrouver le chariot).
- ✅ (2A) **5 ou 6 lieux dans l'Acte I** : Accueil, Rayon 1, Rayon 2, Bricolage, Frais & Surgelés, allée centrale (avec les caisses au bout).
- ✅ (3A) Le **Vieux Monsieur meurt au rayon des huiles** du Rayon 1 (« Les indispensables »), ce qui donne son sens au clin d'œil de la Mamie à l'Huile Soleil.
- ✅ (4A) **Premier combat au Rayon 2** : la Cliente pressée veut le dernier rouleau de Papier Toilette.
- ✅ (5A) **Les caisses au bout de l'allée centrale** : une rangée de caisses fermées, la fausse sortie. Kévin tient la seule caisse ouverte, qui refuse d'encaisser le héros, et c'est ce qui lance la Révélation.
- ✅ (4A) Chad Prot' est à Frais & Surgelés, devant les protéines et les steaks.
- ✅ (1A, 2e série) **Disposition réaliste** : portes du dehors → accueil → portiques → allée centrale → rayons, avec des bizarreries voulues et justifiées (les portes ne se rouvrent pas ; les caisses au bout d'une allée trop longue, « déplacées pour optimiser votre parcours client »). Les Rayons 1 et 2 gardent leur intérieur ; leurs entrées passent au bout droit, sur l'allée. Remplace la disposition de l'A6 (hall validé « temporairement »).
- ✅ (1B, 3e série) **Le héros devient papier en passant les portiques**, en direct (détail : `HISTOIRE.md`, « L'accueil, un lieu à part »).
- ✅ (2B, 3e série) **Caméra en profondeur dans l'allée centrale** : on regarde l'allée dans sa longueur, la caméra avance avec le héros vers les caisses ; les entrées des rayons sont dans les murs de gauche et de droite. Partout ailleurs, la caméra suit de gauche à droite. Nouveau type de lieu : 🧪 essai d'abord dans la salle de test.
- ✅ (1A, 2A, 3A, 4e série) **10 rayons visibles depuis l'allée, dont 4 ouverts** à l'Acte I (Rayons 1 et 2, Frais & Surgelés, Bricolage). Les 6 autres sont **peints dans l'image de l'allée**, chacun fermé pour sa propre raison drôle (noms et raisons [TEMP] sur le plan) ; **certains s'ouvriront à l'Acte II** et deviendront de nouveaux lieux.

## Lieux et passages
| Lieu | Taille (scène) | Passages | Repères du plan |
|---|---|---|---|
| **Accueil** ✅ (à refaire en 4:1) | 2600 × 1080 aujourd'hui ; 4320 × 1080 décidé | gauche : portes du dehors (sortie interdite, agent) ; droite : portiques ↔ allée | ① Scanette et panier · ② comptoir : chariot contre un rouleau |
| **Rayon 1** ✅ Petit-déjeuner & Épicerie | 3600 × 1080, sol 960 de profondeur | arche centrale ↔ Rayon 2 ; bout droit ↔ allée (l'entrée depuis l'accueil disparaît) | ③ la Mamie (« Les essentiels ») · ④ le Vieux Monsieur (huiles, « Les indispensables ») |
| **Rayon 2** ✅ Entretien & Papier | 3600 × 1080, sol 470 | arche centrale ↔ Rayon 1 ; arche de la Réserve (fermée) ; bout droit ↔ allée | ⑤ carton : le rouleau · ⑥ combat contre la Cliente pressée |
| **Allée centrale** ✅ | ≈ 4600 de profondeur, ≈ 9 s de marche à 520 px/s ; caméra en profondeur | portiques (accueil) ; murs de côté : Rayons 1 et 2, Frais & Surgelés, Bricolage ; caisses au bout | lieu où l'on repasse le plus |
| **Frais & Surgelés** 🧪 | ❓ | ↔ allée | frigos vitrés (pizza, steak, glace, fromage) · ⑨ Chad Prot' |
| **Bricolage** 🧪 | ❓ | ↔ allée | ⑧ la burette d'huile (répare la roue folle) |
| **Caisses** 🧪 | ❓ | bout de l'allée | ⑦ Kévin ; départ de la Révélation |
| **6 rayons fermés** [TEMP] | peints dans l'allée | aucun à l'Acte I | Boissons, Hygiène & Beauté, Animalerie, Textile, Jouets, Papeterie |
| **Réserve** (Acte II) | ❓ | arche fermée du Rayon 2 | coulisses après la Révélation |

## Questions ouvertes ❓
- Les noms et les raisons des 6 rayons fermés, et lesquels s'ouvrent à l'Acte II. À revoir avec le deck de cartes (séance 118, demande de l'auteur) : les rayons suivent les produits dont le jeu aura besoin.
- Les tailles de Frais & Surgelés, du Bricolage et des caisses.
- Avant les portiques, le héros peut-il passer sans Scanette ?
