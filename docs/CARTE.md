# Carte du Maxi-Gouffre

> La liste des lieux, leurs liens, ce qu'on y fait et leur taille. On la fait **avant** de générer les images d'un lieu (séance 118, choix 1A, 2A et 3A de l'auteur).
> Balises : ✅ VALIDÉ · 🧪 À TESTER · ❓ À DÉFINIR · [TEMP] provisoire. Taille : largeur × hauteur de la scène, en pixels (l'écran fait 1920 × 1080).

## Schéma de l'Acte I (premier jet)

```mermaid
flowchart LR
  A["Accueil ✅<br/>2600"] <--> R1["Rayon 1 ✅<br/>Petit-déjeuner & Épicerie<br/>3600"]
  R1 <-->|arche centrale| R2["Rayon 2 ✅<br/>Entretien & Papier<br/>3600"]
  R2 -.->|Réserve fermée| RES["Réserve ❓<br/>(Acte II ?)"]
  R1 -.-> X1["❓ Frais & Surgelés"]
  R2 -.-> X2["❓ Bricolage"]
  X1 -.-> C["❓ Caisses (Kévin)"]
  X2 -.-> C
  C -.-> REV["❓ La Révélation"]
```

En trait plein : ce qui existe dans le jeu. En pointillés : les pistes notées dans les docs, sans place décidée.

## Lieux qui existent
| Lieu | Taille | Sorties | On y fait | Personnages |
|---|---|---|---|---|
| **Accueil** ✅ | 2600 × 1080 (essai à 4:1 décidé : 4320) | droite → Rayon 1 ; portiques (sortie interdite) | prendre la Scanette et le panier ; échanger un rouleau de Papier Toilette contre le chariot | agent de sécurité, hôtesse |
| **Rayon 1** ✅ « Petit-déjeuner & Épicerie » | 3600 × 1080 | gauche → Accueil ; arche centrale → Rayon 2 | premiers scans ; première rencontre avec le narrateur | la Mamie |
| **Rayon 2** ✅ « Entretien & Papier » | 3600 × 1080 | passage → Rayon 1 ; arche de la Réserve fermée | ouvrir le carton, trouver le Papier Toilette ; rayon Papier Toilette vide | (le Vieux Monsieur y est parti) |

## Ce que l'histoire demande déjà (lieu pas encore choisi)
- **Frais & Surgelés** : les produits frais dans des frigos vitrés (`GAME_DESIGN.md`, « La logique des rayons »).
- **Bricolage** : la burette d'huile qui répare la roue folle du chariot.
- **Le Vieux Monsieur** : il donne Grand-Mère Perdue, puis meurt en glissant sur une flaque d'huile (le choc de l'Acte I).
- **Combats de l'Acte I** : la Cliente pressée (le tutoriel), Chad Prot'.
- **Kévin, le caissier** : un allié, qui donne sa carte et un Mixeur.
- **La Révélation** : panne, puis passage aux coulisses (Acte II : réserves, zones interdites).

## Questions ouvertes ❓
- La forme du magasin : un couloir de lieux l'un après l'autre, ou un hall central d'où partent les rayons ?
- Combien de lieux dans l'Acte I, et dans quel ordre ?
- Dans quels lieux ont lieu les combats ?
- Où meurt le Vieux Monsieur, et où sont Kévin et ses caisses ?
- Ce qui déclenche la Révélation.
- Les sorties de l'Accueil en 4:1 : seulement le Rayon 1 à droite, ou d'autres passages ?
