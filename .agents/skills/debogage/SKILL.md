---
name: debogage
description: Méthode d'enquête structurée sur un bug non évident de Paper Cart (cause incertaine, bug visuel/sonore sur appareil réel, test ou comportement intermittent, ou après une première tentative ratée). À lire avant de coder un correctif.
---

# Débogage méthodique

## Seuil d'entrée
Utiliser cette procédure **uniquement** pour un bug non évident : cause incertaine, bug visuel ou sonore sur appareil réel, problème intermittent, ou après 1 tentative ratée. **Ne pas l'utiliser** pour une faute évidente, un réglage de valeur ou une retouche visuelle demandée par l'auteur.

## Avant d'écrire le moindre correctif (4 points)
- [ ] **Causes simples écartées d'abord** : version affichée = commit attendu (cache, `?v=`), réglages du panneau ⚙, état de l'appareil, test qui attend peut-être un mauvais résultat.
- [ ] **Symptôme reproduit** (ou conditions exactes relevées si appareil réel).
- [ ] **Cause prouvée par un fait** (test en échec, log, mesure ou essai différentiel), jamais par supposition.
- [ ] **Hypothèses écartées notées** pour la future Leçon.

## Méthode selon le type de problème

### 1. Logique, état ou données (`src/core/`, `src/data/`, `src/game/`)
1. Reproduire d'abord avec le test unitaire le plus petit possible qui **échoue à cause du bug**.
2. Isoler la fonction et les entrées minimales qui déclenchent l'échec.
3. Corriger la cause racine, puis vérifier que le test passe et que toute la suite reste verte.

### 2. Visuel, scène PixiJS, caméra ou animation (`src/scene/`, `src/ui/`)
1. Inspecter l'état réel de la scène (`window.paperCart.scene()`, comptages, calques HTML/CSS).
2. Si le bug n'apparaît que sur l'appareil réel (clignotement, artefact, coupure) : poser des **interrupteurs d'essai enchaînés** depuis le diagnostic (un seul changement par essai, nom de la variante affiché) ou utiliser le débogage Chrome par USB.
3. **Preuve finale uniquement par l'auteur sur l'appareil réel** (un test automatique ou un compteur ne prouve jamais l'absence de clignotement).

### 3. Fluidité, saccades ou mémoire
Ne rien deviner : appliquer la règle « Mesurer avant de supposer » (`GEMINI.md`, « Fluidité ») et suivre `.agents/skills/mesures/SKILL.md`.

### 4. Comportement ou test intermittent
1. Relever les conditions de déclenchement (charge CPU, nombre de workers, ordre des événements, délais muraux vs état réel).
2. **Avant correction** : relancer jusqu'à observer l'échec (par exemple `npx playwright test <fichier> --repeat-each=30 --workers=2`) et noter la fréquence exacte (ex. `2/30`).
3. **Après correction** : relancer **le même nombre de fois** dans les mêmes conditions et exiger **`0` échec**. Si l'échec est rare avant correction (`1/30` ou moins), augmenter les relances (par exemple `100`) ou la charge, pour que `0` échec après soit significatif ; sinon, le dire dans le rapport. Ne jamais se contenter de rallonger un délai fixe sans comprendre la cause.

## Clôture
- Si le bug résiste à **2 tentatives** : s'arrêter, expliquer ce qui a été écarté et proposer des pistes (`GEMINI.md`).
- Une fois corrigé : laisser un test qui échoue si le bug revient (`GEMINI.md`) et ajouter une ligne dans les Leçons (`docs/ARCHITECTURE.md` §15 : symptôme, cause, règle, **hypothèses écartées et essais différentiels**).
