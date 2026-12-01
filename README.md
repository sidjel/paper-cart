# Paper Cart: The Final Checkout

Un RPG de cartes en papier dans un supermarché sans fin, dont on cherche à sortir en atteignant la caisse finale. Le personnage scanne les produits des rayons pour en faire des cartes qui pourrissent avec le temps et changent de rôle.

Le jeu est en phase de **prototypes jouables** (voir `docs/VISION.md` et `docs/JOURNAL.md`).

## Jouer

- **En ligne** : https://sidjel.github.io/paper-cart/ (publié automatiquement à chaque push sur `main`, si les tests passent).
- Le numéro de version (commit et date) est affiché en haut à gauche de l'écran.

## Lancer sur son ordinateur

Il faut [Node.js](https://nodejs.org/) 22 ou plus récent.

```bash
npm install          # une seule fois
npm run dev          # serveur de développement, rechargement instantané
```

La console affiche deux adresses :
- `Local` : à ouvrir sur le PC ;
- `Network` : à ouvrir sur le téléphone connecté au **même Wi-Fi**.

## Autres commandes

```bash
npm test             # tests unitaires et garde-fous (Vitest) + code inutilisé (Knip)
npm run test:e2e     # tests dans un vrai navigateur (Playwright)
npm run build        # construit le jeu dans dist/
npm run preview      # sert la version construite
```

## Organisation

| Dossier | Rôle |
|---|---|
| `src/core/` | Logique de jeu pure (sans affichage), testée |
| `src/scene/` | Rendu PixiJS v8 (WebGL / Canvas) : décor, calques, caméra, personnage, objets, produits, projection |
| `src/ui/` | Interface : HUD, réglages, Panier et cartes, diagnostic |
| `src/game/` | Assemblage par sujet (lieux, voix, agent, hôtesse, chariot, pile) |
| `src/debug/` | Outils de mesure (diagnostic, points de départ) |
| `src/input/` | Clavier, souris, manette, tactile → actions |
| `src/audio/` | Échantillons audio CC0 (musique, pluie d'intro, corbeaux, pas, bip Scanette) et bruitages provisoires synthétisés |
| `src/data/` | Contenu en JSON (lieux, personnages, produits, objets, dialogues, intro, départs, aide réglages) |
| `src/config.js` | Toutes les valeurs réglables |
| `public/art/` · `public/audio/` | Images et échantillons audio CC0 du jeu |
| `tools/` | Outils de préparation des images (`video_to_sprites.ps1`) |
| `tests/` | Tests de la logique (`unit/`) et dans le navigateur (`e2e/`) |
| `docs/` | `VISION.md` (le jeu), `PROTOTYPES.md` (le plan), `ARCHITECTURE.md` (la technique), `JOURNAL.md` (les séances), `SUIVI.md` (les demandes de l'auteur), `archive/` (ancien projet, réserve d'idées) |
| `docs/` (conception, à lire selon l'étape) | `HISTOIRE.md` et `PERSONNAGES.md` (narrateur, dialogues), `GAME_DESIGN.md` (chariot, hors combat), `REGLES_CARTES_COMBAT.md` (combat, cartes), `DIRECTION_ARTISTIQUE.md` (style) |

## Licence

Tous droits réservés (voir `LICENSE`).
