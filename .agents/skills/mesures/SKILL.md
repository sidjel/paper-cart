---
name: mesures
description: À utiliser pour toute question de fluidité de Paper Cart - diagnostic DBG, banc d'essai, test rapide, test des comptages et limites, traçage Android ; avant de proposer un correctif de performance.
---

# Mesures de fluidité

Les objectifs, les appareils de référence (« PC d'abord ») et la règle « Mesurer avant de supposer » sont dans `GEMINI.md` (« Fluidité ») et `docs/ARCHITECTURE.md` §14. Le détail des outils :

- **Diagnostic intégré** (touche F3 ou bouton « DBG ») : affiche images/s, pire image, temps de calcul, mémoire, compteurs son/scène, et propose un bouton « Copier le rapport » (résumé court facile à coller dans la conversation).
- **Diagnostic automatique** (⚙ → Diagnostic) : un profil par lancement (PC = `Fin`, téléphone = `Léger` par défaut, `Normal` au choix ; rechargement propre si profil différent, sans rien enregistrer durablement). Enchaîne seul en 3 à 5 min les 3 lieux (`accueil`, `rayon-essai`, `rayon-2`, parcours dans `place.autodiag`), les transitions (mesurées à part : temps de chargement et images `> 33 ms`), la marche dans les 8 directions + retournement papier, l'hôtesse, le scan, le Panier, le chariot, la boucle mémoire et le calme final audio. Rapport court copiable avec verdict par objectif (seuils dans `src/config.js` : images/s, p95, images `> 33 ms` hors transitions, calcul JS jugé sur p95, mémoire, sons libérés, erreurs console) et contrôle automatique des conditions (plein écran exigé PC + téléphone, taille de rendu réelle, batterie/charge et dérive d'indice de vitesse sur téléphone). Des **interrupteurs d'essai ponctuels** (`EXPERIMENT_SWITCHES` dans `src/debug/autodiag.js`) permettent d'isoler une cause avec le nom de la variante affiché dans le bandeau et le rapport.
- **Test automatique des comptages** (`tests/e2e/comptages.spec.js`, limites validées par lieu dans `tests/e2e/comptages-limites.json`) : compte ce qui ne dépend pas de la machine sous PixiJS v8 (nœuds de scène, plans, sprites visibles, images et mégapixels, éléments/canevas/lectures pixel/`RenderTexture` créés en jeu, mémoire après 5 allers-retours ; liste exacte : `docs/ARCHITECTURE.md` §4 et §6). Les allocations JS temporaires par image ne sont pas comptées : on les évite à la relecture du code.
- **Test E2E du diagnostic auto** (`tests/e2e/autodiag.spec.js`, mode `court`) : vérifie uniquement lancement → parcours → rapport → `localStorage` intact → 0 erreur console (ses temps headless ne décident jamais rien).
- **Saccade sans cause visible** après diagnostic auto et comptages : traçage système Android (Options pour les développeurs → Traçage système, fichier transmis pour analyse) ou débogage à distance de Chrome par USB depuis le PC. Seulement dans ce cas.
