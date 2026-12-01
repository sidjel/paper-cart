---
name: fin-seance
description: À utiliser à la fin de chaque séance de travail sur Paper Cart (et à chaque fin de conversation avec livraison) - vérifications finales, preuves, rapport de fin de séance, mise à jour de docs/JOURNAL.md et docs/SUIVI.md, serveur local et lien de publication.
---

# Fin de séance

## Étapes de fin de séance (`GEMINI.md`, « Une séance » et « Dépôt et publication »)
1. **Vérifications avant d'annoncer** :
   - version jouable et sans erreur console ;
   - `npm test` (logique, garde-fous, Knip), `npm run build` et `npm run test:e2e` verts (ou indiquer clairement et honnêtement ce qui n'a pas été relancé, ex. commit purement documentaire) ;
   - après `git push origin main`, vérifier que la **CI GitHub Actions** est verte ;
   - vérifier que le **serveur local de développement** tourne dans `C:\Paper Cart - krita-codex-mcp` (URLs PC et Wi-Fi) et que la version affichée en haut à gauche correspond au commit publié (`GEMINI.md`, « Dépôt et publication »).
2. **Rapport en tête de `docs/JOURNAL.md`** (format court ci-dessous).
3. **Mise à jour de `docs/SUIVI.md`** : chaque demande, remarque ou point ouvert de l'auteur y est noté avec son état (`✅`, `🔧`, `👀`, `❓`, `🧪`), et les points `✅`/`❌` soldés sont archivés dans `docs/SUIVI-archive.md`. Mettre à jour `CREDITS.md` si une police, image ou son a été intégré au jeu.
4. **Lien pour jouer** : terminer la réponse avec le lien de version exact et le rappel du délai GitHub Pages (`GEMINI.md`, « Dépôt et publication »).

## Rapport de fin de séance (court)
- Ce qui est jouable ou changé maintenant.
- **Ce qui a été vérifié, et comment** : tests automatiques, build, navigateur (PC / téléphone simulé / WebGL local), CI GitHub Actions. **Pour tout bug corrigé, citer la preuve** (test passé de rouge à vert, mesure avant/après, relances répétées, capture, ou essai à confirmer par l'auteur sur l'appareil). **Ce qui reste à vérifier par l'auteur** sur PC réel, téléphone réel et vraie manette.
- Comment tester : sur PC (touches) et sur téléphone (adresse, gestes), en 5 étapes au plus (si le jeu a changé).
- **Quoi essayer et à quoi faire attention** : questions utiles pour l'auteur (`GEMINI.md`, « Communication »).
- Réglages ajoutés ou modifiés dans le panneau (touche F2 ou bouton « ⚙ »), le cas échéant.
- Décisions mineures prises seul et pourquoi.
- Ce que l'auteur doit préparer pour la suite (dessins, sons, textes), seulement si c'est utile maintenant, avec le format exact.
- Proposition pour la séance suivante (une seule).
- URLs du serveur local dev (PC + Wi-Fi) et lien pour jouer (`GEMINI.md`, « Dépôt et publication »).
