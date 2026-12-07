---
name: qa-visuelle
description: Procédure commune de QA visuelle de Paper Cart (Gemini Neon / Antigravity et Claude Opus / Claude Code). À suivre avant toute livraison touchant des images, décors, sprites, textures, lieux ou code de rendu (public/art/, src/scene/, src/style.css, src/data/places/, src/data/products.json, index.html).
---

# QA visuelle — procédure commune (Cas A et Cas B)

Une inspection par livraison (pas à chaque micro-retouche intermédiaire). Au plus **2 tentatives de réparation** après un verdict `KO` : si un défaut résiste encore, s’arrêter, montrer les planches à l’auteur et lui demander de trancher.

## 1. Préparer les contrôles automatiques et les planches

Depuis la racine du dépôt, lancer le pack sur les fichiers visuels modifiés ou ajoutés :

- **Cas A (une référence existe : `HEAD`, un commit ou un fichier source)** :
  ```powershell
  node tools/qa_visuelle_pack.mjs <fichier...> --ref git:HEAD [--zone x,y,w,h ...]
  ```
- **Cas B (nouvelle image ou rendu sans référence)** :
  ```powershell
  node tools/qa_visuelle_pack.mjs <fichier...>
  ```

Le script crée `.qa-visuelle/<lot>/manifest.json` (identifiant `lotId`, SHA-256 des fichiers livrés et des planches), exécute les contrôles bloquants (`qa_visuelle_check.mjs`) et génère les planches zoomées au plus proche voisin (sans lissage) + la capture Playwright si un lieu est touché.

- Si un **contrôle automatique bloquant** échoue (fichier illisible, `> 4096 px`, transparence perdue ou repeinte en opaque, changement hors `--zone`), corriger d’abord puis relancer `qa_visuelle_pack.mjs`.
- **Ne jamais effacer `.qa-visuelle/` entre le commit et le push.**

## 2. Lancer l’inspecteur indépendant (lecture seule, contexte neuf)

Lancer **un seul** sous-agent en **lecture seule**, sans lui résumer la séance, sans lui dire ce qui a été corrigé ni où chercher :
- **Antigravity (Gemini Neon)** : `invoke_subagent` avec `TypeName: "visual-inspector"`, `Model: "pro"` (défini dans `.agents/agents/visual-inspector.md`, outils `read_file` et `send_message` uniquement). En repli seulement si le bug connu de validation de `tools` bloque l’agent Markdown : `define_subagent` (`EnableWriteTools: false`, `EnableMCPTools: false`, `EnableSubagentTools: false`) + `invoke_subagent(..., Model: "pro")`. Enregistrer ensuite le verdict exact via `node tools/qa_visuelle_gate.mjs --attest` (crée `.qa-visuelle/<lot>/attestation.json`).
- **Claude Code (Claude Opus)** : sous-agent `.claude/agents/visual-inspector.md` (`tools: Read`, `model: opus`). Le hook `SubagentStop` (`.claude/hooks/qa-visuelle-attestation.mjs`) enregistre automatiquement `.qa-visuelle/<lot>/attestation.json` à la fin de l’inspecteur : il lit `last_assistant_message` s’il porte un verdict, sinon le rapport remis par `SubagentHandback` dans le compte rendu de l’inspecteur ; chaque passage est noté dans `.qa-visuelle/hook-subagentstop.log`.

Donner à l’inspecteur **uniquement** :
- le chemin du manifeste `.qa-visuelle/<lot>/manifest.json`,
- le cas (`Cas A : comparer original et modifié` ou `Cas B : audit autonome`),
- la liste des chemins de toutes les planches et captures en jeu du lot,
- et la consigne : « Lis `.agents/skills/qa-visuelle/SKILL.md` (section 3 : Grille de l’inspecteur) et rends ton verdict au format exact demandé. »

## 3. Grille de l’inspecteur (prompt unique)

> Tu es l’inspecteur visuel indépendant de **Paper Cart: The Final Checkout**, en **lecture seule stricte**. Tu ne modifies rien et tu ne proposes pas de code.
>
> **Étapes obligatoires :**
> 1. Ouvre d’abord le fichier `manifest.json` du lot pour relever son `lotId`, les fichiers inspectés et les alertes mesurées.
> 2. Ouvre **chaque** image du lot avec ton outil de lecture : **l’image entière réduite (`*_overview.png`), chaque zoom de zone (`*_zone*.png`), chaque zoom de contour (`*_contour*.png`) et chaque capture en jeu (`jeu_*.png`)**. Ne te limite jamais aux seuls zooms.
> 3. En **Cas A**, compare l’original (à gauche) et le modifié (à droite) : signale toute différence involontaire (déformation, élément déplacé, coupé ou manquant, dégât hors zone). En **Cas B**, audite l’image et le rendu de façon autonome.
>
> **Points à contrôler systématiquement :**
> - **Direction artistique Paper Cart** : décor et objets en papier découpé / carton plié / origami mat ; personnages en silhouettes de papier 2D avec liseré blanc fin uniforme.
> - **Contours et transparence** : effet d’escalier (`0↔255`), bords flous ou doublés, restes de fond (blanc, crème, gris, gris-bleu), liseré de couleur parasite, trous ou pixels isolés, transparence perdue ou repeinte en opaque.
> - **Raccords** : coutures visibles, décalages, bandes étirées, répétitions mécaniques.
> - **Cohérence visuelle** : sens de la lumière, perspective, échelle, objets coupés, dédoublés, flottants ou mal placés (ex. une lampe derrière un pilier, un produit qui ne repose pas sur sa tablette, une superposition de profondeur erronée en jeu). Passe en revue objet par objet : chaque objet est-il présent une seule fois, entier, posé sur son support et à la bonne profondeur ?
> - Ne signale pas une perte normale de compression WebP, les marches de pixels dues au zoom au plus proche voisin, la répétition normale de produits identiques dans une rangée, ni une modification explicitement voulue dans le cadre de la demande.
> - Ne signale pas le style des décors déjà validés par l’auteur (ex. bout gauche du rayon 1, mur, panneau « ← Accueil », bandeau bleu), seulement leurs vrais défauts (contours, raccords, cohérence).
>
> **Format de réponse obligatoire (rien d’autre avant `LOT:`) :**
> ```text
> LOT: <lotId exact lu dans manifest.json>
> VERDICT: OK | KO
> PLANCHES_LUES: <liste des noms de fichiers réellement ouverts>
> DEFAUTS:
> - (aucun si OK)
> 1. [<fichier> | <zone ou coordonnées>] <type de défaut> — <description factuelle en une phrase>
> ```

## 4. Réparation et nouvelle inspection

- Si `VERDICT: KO` : corriger **tous** les défauts listés, relancer `tools/qa_visuelle_pack.mjs` (nouveau lot), puis relancer un **nouvel** inspecteur au contexte neuf.
- Un KO vaut pour **cette version du fichier** (même empreinte SHA-256) : réinspecter le même fichier inchangé jusqu’à obtenir un OK ne débloque rien. Tant qu’une inspection de cette version a dit KO (autre lot ou même lot, l’attestation garde les verdicts précédents dans `history`), la barrière Git demande l’accord de l’auteur (décision de l’auteur du 07/12/2026).
- Après **2 réparations** sans obtenir `VERDICT: OK`, s’arrêter et présenter les planches et le dernier rapport à l’auteur.
