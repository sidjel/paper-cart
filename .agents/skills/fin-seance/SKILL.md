---
name: fin-seance
description: À utiliser à la fin de chaque séance de travail sur Paper Cart (et à chaque fin de conversation avec livraison) - vérifications finales, preuves, rapport de fin de séance, mise à jour de docs/JOURNAL.md et docs/SUIVI.md, serveur local et lien de publication.
---

# Fin de séance

## Étapes de fin de séance (`GEMINI.md`, « Une séance » et « Dépôt et publication »)
1. **Vérifications avant d'annoncer** :
   - version jouable et sans erreur console ;
   - `npm test` (logique, garde-fous, Knip), `npm run build` et **`npm run test:e2e -- --reporter=dot`** verts (sans modifier `playwright.config.js`, ou indiquer clairement et honnêtement ce qui n'a pas été relancé, ex. commit purement documentaire) ;
   - **E2E compacts et silencieux** : une seule commande, sans messages d'avancement intermédiaires (application de « pas de commentaire pas à pas »). Lire le bilan complet (exécutés, réussis, échoués, sautés) et le détail des échecs, sans relire les tests réussis un par un. Toujours contrôler le code de sortie ;
   - **CI GitHub Actions après `git push origin main`** : une seule commande qui récupère d'abord l'`<id>` du run du commit poussé (en attendant son apparition quelques secondes si besoin), puis attend la fin via `gh run watch <id> --exit-status --compact -i 30` (sortie redirigée ou ignorée, sans lire son affichage pendant l'attente ni envoyer de messages d'avancement), puis contrôle seulement le code de sortie ; **en cas d'échec seulement** : `gh run view <id> --log-failed` ;
   - **Arrière-plan** : si l'outil met la commande E2E ou CI en arrière-plan, poser un délai de notification long (ex. 8–10 min) et attendre le résultat final sans vérifications répétées ;
   - vérifier que le **serveur local de développement** tourne dans `C:\Paper Cart - krita-codex-mcp` (URLs PC et Wi-Fi) et que la version affichée en haut à gauche correspond au commit publié (`GEMINI.md`, « Dépôt et publication »).
2. **Rapport détaillé en tête de `docs/JOURNAL.md`** (format ci-dessous).
3. **Mise à jour de `docs/SUIVI.md`** : chaque demande, remarque ou point ouvert de l'auteur y est noté avec son état (`✅`, `🔧`, `👀`, `❓`, `🧪`), et les points `✅`/`❌` soldés sont archivés dans `docs/SUIVI-archive.md`. Mettre à jour `CREDITS.md` si une police, image ou son a été intégré au jeu. Si des fichiers ont été ajoutés dans `_assets_stock/` (ou un autre dossier ignoré par Git) pendant la séance, rappeler à l'auteur de rafraîchir sa sauvegarde hors PC.
4. **Réponse finale dans la conversation (concise, ~15 lignes sans limite rigide)** :
   - le rapport détaillé reste dans `docs/JOURNAL.md` : **ne pas le recopier** ;
   - donner uniquement : modifications, chiffres des tests, résultat de la CI, ce qui n'a pas été vérifié, anomalies ou décisions, une ligne courte avec les 2 adresses du serveur local (PC et Wi-Fi), et le lien `?v=<commit>` avec rappel du délai GitHub Pages (`GEMINI.md`, « Dépôt et publication ») ;
   - **aucun lien `file:///`** (citer les fichiers en texte simple / backticks).

## Rapport détaillé dans `docs/JOURNAL.md`
- Ce qui est jouable ou changé maintenant.
- **Ce qui a été vérifié, et comment** : tests automatiques, build, navigateur (PC / téléphone simulé / WebGL local), CI GitHub Actions. **Pour tout bug corrigé, citer la preuve** (test passé de rouge à vert, mesure avant/après, relances répétées, capture, ou essai à confirmer par l'auteur sur l'appareil). **Ce qui reste à vérifier par l'auteur** sur PC réel, téléphone réel et vraie manette.
- Comment tester : sur PC (touches) et sur téléphone (adresse, gestes), en 5 étapes au plus (si le jeu a changé).
- **Quoi essayer et à quoi faire attention** : questions utiles pour l'auteur (`GEMINI.md`, « Communication »).
- Réglages ajoutés ou modifiés dans le panneau (touche F2 ou bouton « ⚙ »), le cas échéant.
- Décisions mineures prises seul et pourquoi.
- Ce que l'auteur doit préparer pour la suite (dessins, sons, textes), seulement si c'est utile maintenant, avec le format exact.
- Proposition pour la séance suivante (une seule).
- URLs du serveur local dev (PC + Wi-Fi) et lien pour jouer (`GEMINI.md`, « Dépôt et publication »).
