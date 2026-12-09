# ChatGPT Images (OpenAI) : résumé de la documentation officielle

Relue le : 2026-12-04

Le garde-fou `tools/prompt_docs_gate.mjs` refuse d'écrire un prompt ChatGPT Images si cette date a plus de 7 jours. Il faut alors relire les pages ci-dessous, corriger ce résumé, puis changer la date.

## Pages officielles
- Guide de génération d'images : <https://developers.openai.com/api/docs/guides/image-generation>
- Guide de prompts du cookbook OpenAI (images)

## Points retenus (séance 112)
- **Fond transparent** : le demander en toutes lettres (« fully transparent background »), avec une sortie PNG ou WebP. Un damier dessiné n'est pas de la transparence. Redemander la transparence à chaque retouche.
- **Formats** : 1024×1024, 1536×1024, 1024×1536.
- **Ordre du prompt** : d'abord l'image voulue, puis des sections nommées (sujet, composition, style, contraintes).
- **Images jointes** : les numéroter et donner le rôle de chacune (« Image 1 = référence de couleurs… »).
- **Cohérence entre deux vues** : écrire « change only … », lister ce qui doit rester identique et répéter les détails clés (couleurs, forme, contour).
- **Texte dans l'image** : le texte exact entre guillemets.
- **Exclusions** : en phrases simples (« No watermark », « no logos »).
