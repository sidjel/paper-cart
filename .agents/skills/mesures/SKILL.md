---
name: mesures
description: À utiliser pour toute question de fluidité de Paper Cart - diagnostic DBG, banc d'essai, test rapide, test des comptages et limites, traçage Android ; avant de proposer un correctif de performance.
---

# Mesures de fluidité

Les objectifs, les appareils de référence (« PC d'abord ») et la règle « Mesurer avant de supposer » sont dans `GEMINI.md` (« Fluidité ») et `docs/ARCHITECTURE.md` §14. Le détail des outils :

- **Diagnostic intégré** (touche F3 ou bouton « DBG ») : affiche images/s, pire image, temps de calcul, mémoire, compteurs son/scène, et propose un bouton « Copier le rapport » (résumé court facile à coller dans la conversation).
- **Banc d'essai** (⚙ → Diagnostic) : le personnage parcourt tout seul chaque lieu toujours de la même façon (même trajet, même vitesse, même caméra, mêmes actions, graine fixe), avec chauffe puis répétitions. Résumé copiable : images/s moyennes, **95e percentile** des temps d'image, **nombre d'images au-delà de 33 ms**, et temps de calcul JavaScript séparé du temps d'image total. Une moyenne seule ne prouve jamais la fluidité. Des **interrupteurs d'essai** permettent de rejouer le même parcours avec ou sans une option : deux rapports se comparent alors vraiment.
- **Test automatique des comptages** (`tests/e2e/comptages.spec.js`, limites par lieu dans `tests/e2e/comptages-limites.json`) : compte ce qui ne dépend pas de la machine sous PixiJS v8 (nœuds de scène, plans, sprites visibles, images et mégapixels, éléments/canevas/lectures pixel/`RenderTexture` créés en jeu, mémoire après 5 allers-retours ; liste exacte : `docs/ARCHITECTURE.md` §4 et §6). Les allocations JS temporaires par image ne sont pas comptées : on les évite à la relecture du code.
- **Saccade sans cause visible** après banc d'essai et comptages : traçage système Android (Options pour les développeurs → Traçage système, fichier transmis pour analyse) ou débogage à distance de Chrome par USB depuis le PC. Seulement dans ce cas.
