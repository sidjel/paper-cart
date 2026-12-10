# Carte du Maxi-Gouffre

> La liste des lieux, leurs liens, ce qu'on y fait et leur taille. On la fait **avant** de générer les images d'un lieu (séance 118, choix 1A, 2A et 3A de l'auteur).
> Balises : ✅ VALIDÉ · 🧪 À TESTER · ❓ À DÉFINIR · [TEMP] provisoire.

## Plan de l'Acte I (premier jet) : deux dispositions à comparer ❓

**A. Disposition actuelle prolongée** (portiques au fond de l'accueil, Rayon 1 juste après l'accueil) :

![Plan A](carte-acte1.svg)

**B. Disposition réaliste** (portes du dehors → accueil → portiques → allée centrale → rayons ; l'intérieur des rayons existants ne change pas, seules leurs entrées bougent) :

![Plan B](carte-acte1-realiste.svg)

- **Comment le lire** : vu du dessus, nord en haut, **à l'échelle**. La largeur d'une boîte est la largeur du lieu dans le jeu (l'écran en montre 1920) ; sa hauteur est la profondeur du sol où l'on marche. Trait plein : existe dans le jeu ; pointillés : proposé. La caméra de chaque lieu regarde vers le nord.
- **Passages** : vert = passage (plein : existe ; pointillé : proposé) ; orange = arche de la Réserve, fermée ; rouge = portes et portiques, sortie interdite.
- Le plan est fabriqué par `tools/carte.mjs` (`node tools/carte.mjs actuel|realiste <fichier.svg>`, tailles relevées dans `src/data/places/`) ; il sera refait à chaque changement.

## Décisions de l'auteur (séance 118)
- ✅ (1A) **Un hall central** : une allée centrale d'où partent les rayons ; on y repasse souvent (pratique pour garer et retrouver le chariot).
- ✅ (2A) **5 ou 6 lieux dans l'Acte I** : Accueil, Rayon 1, Rayon 2, Bricolage, Frais & Surgelés, allée centrale (avec les caisses au bout).
- ✅ (3A) Le **Vieux Monsieur meurt au rayon des huiles** du Rayon 1 (« Les indispensables »), ce qui donne son sens au clin d'œil de la Mamie à l'Huile Soleil.
- ✅ (4A) **Premier combat au Rayon 2** : la Cliente pressée veut le dernier rouleau de Papier Toilette.
- ✅ (5A) **Les caisses au bout de l'allée centrale** : une rangée de caisses fermées, la fausse sortie. Kévin tient la seule caisse ouverte, qui refuse d'encaisser le héros, et c'est ce qui lance la Révélation.

## Lieux et passages
| Lieu | Taille (scène) | Passages | Repères du plan |
|---|---|---|---|
| **Accueil** ✅ | 2600 × 1080 aujourd'hui ; 4320 × 1080 décidé (4:1) | droite ↔ Rayon 1 ; portiques au fond (sortie interdite) | ① Scanette et panier · ② comptoir : chariot contre un rouleau |
| **Rayon 1** ✅ Petit-déjeuner & Épicerie | 3600 × 1080, sol 960 de profondeur | gauche ↔ Accueil ; arche centrale ↔ Rayon 2 ; 🧪 bout droit ↔ allée | ③ la Mamie (« Les essentiels ») · ④ le Vieux Monsieur (huiles, « Les indispensables ») |
| **Rayon 2** ✅ Entretien & Papier | 3600 × 1080, sol 470 | arche centrale ↔ Rayon 1 ; arche de la Réserve (fermée) ; 🧪 bout droit ↔ allée | ⑤ carton : le rouleau · ⑥ combat contre la Cliente pressée |
| **Allée centrale** 🧪 | ≈ 2150 de long ❓ | bouts des rayons 1 et 2 ; Frais & Surgelés ; Bricolage ; caisses au bout | |
| **Frais & Surgelés** 🧪 | ❓ | ↔ allée | frigos vitrés (pizza, steak, glace, fromage) |
| **Bricolage** 🧪 | ❓ | ↔ allée | ⑧ la burette d'huile (répare la roue folle) |
| **Caisses** 🧪 | ❓ | bout de l'allée | ⑦ Kévin ; départ de la Révélation |
| **Réserve** (Acte II) | ❓ | arche fermée du Rayon 2 | coulisses après la Révélation |

## Questions ouvertes ❓
- Disposition réaliste (vraie allée centrale, rayons de chaque côté), ou plan libre ?
- La caméra de l'allée centrale : elle regarde les rayons de face, ou elle longe l'allée ?
- L'accueil donne-t-il aussi sur l'allée, ou seulement sur le Rayon 1 ?
- ✅ (4A, séance 118) Chad Prot' est à Frais & Surgelés, devant les protéines et les steaks.
- Les tailles de l'allée, de Frais & Surgelés, du Bricolage et des caisses.
