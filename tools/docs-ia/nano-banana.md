# Nano Banana (images Gemini) : résumé de la documentation officielle

Relue le : 2026-12-09

Le garde-fou `tools/prompt_docs_gate.mjs` refuse d'écrire un prompt Nano Banana si cette date a plus de 7 jours. Il faut alors relire les pages ci-dessous, corriger ce résumé, puis changer la date.

## Pages officielles
- Documentation de la génération d'images : <https://aistudio.google.com/docs/image-generation>. L'ancienne adresse ai.google.dev/gemini-api/docs/image-generation y renvoie.
- Guide de prompts Nano Banana 3 : <https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana> (09/12/2026)
- Guide développeur Nano Banana 3 : <https://cloud.google.com/blog/topics/developers-practitioners/devs-guide-to-nano-banana-3> (09/12/2026)
- Fiche du modèle : <https://docs.cloud.google.com/gemini/platform/models/gemini/nano-banana-3>
- Annonce (« Split any image into layers ») : <https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/> (08/12/2026)
- Nano Banana 3 dans l'application Gemini : <https://blog.google/innovation-and-ai/products/gemini-app/nano-banana-3-gemini-app/> (08/12/2026)
- Fond transparent et calques (Vertex) : <https://docs.cloud.google.com/gemini/platform/models/capabilities/transparent-images>
- Bonnes pratiques : <https://docs.cloud.google.com/gemini/platform/models/capabilities/gemini-image-generation-best-practices>

## Modèles
- **Nano Banana 3** (`gemini-nano-banana-3`) : sorti le 08/12/2026, conseillé pour tout nouveau travail.
- Anciens modèles :
  - Nano Banana 2.1 (`gemini-nano-banana-2.1`) ;
  - Nano Banana 2 (`gemini-3.1-flash-image`) ;
  - Nano Banana Pro (`gemini-3-pro-image`) ;
  - Nano Banana (`gemini-2.5-flash-image`).

## Réglages
- **14 formats** : 1:1, 3:2, 2:3, 3:4, 4:3, 1:4, 4:1, 4:5, 5:4, 1:8, 8:1, **9:16**, 16:9 et 21:9. Sans format choisi, le modèle en choisit un.
- **Taille** : 1K et 2K natifs, agrandissement jusqu'en 4K ou 8K. Le **2K** est conseillé pour les textures fines.
- **Fond transparent** : c'est un réglage (« background: transparent »), en PNG seulement, pas une phrase du prompt. Dans le prompt, écrire « isolated on a transparent background ». Ne pas écrire « checkerboard » ni « white background » : ces mots créent des bords ou un damier peint.
- **Images de référence** : jusqu'à 14, dont 4 personnages au plus pour Nano Banana 3.

## Découper une image en calques (Nano Banana 3 seulement)
- **Où** : la doc ne le décrit que pour **AI Studio et l'API** (« Available only on Gemini Nano Banana 3 … on v1beta »). L'application Gemini n'en parle pas : elle annonce seulement les fonds transparents. L'annonce prévient que les fonctions varient selon le produit.
- **Comment** : c'est le **prompt** qui le demande, sans réglage spécial. On joint l'image et on écrit « Decompose this image into N separate full-canvas registered layers », puis la liste numérotée des calques.
- **Résultat** : **3 à 6 calques PNG**, chacun **de la taille de l'image entière** et à la même place.
  - Calque 0 : le **fond, opaque**, avec les objets retirés et l'arrière **repeint** (« fully inpainted »).
  - Calques 1 à N : un plan ou un objet chacun, **sur fond transparent**, empilés au-dessus du calque 0.
- **Les parties cachées ne sont refaites que si on le demande** : nommer ce qu'il faut reconstruire derrière chaque objet (« reconstruct the … behind … »).
- **Tout ce qui n'est pas nommé reste collé dans le fond.** Nommer chaque plan ou objet à séparer donne des bords plus propres qu'un simple « split into layers ».
- **Garder la place exacte** : écrire « Keep every layer at its exact original position and size » (sinon le modèle peut rendre des découpes agrandies et centrées). Réflexion (« thinking ») **haute** conseillée.
- **Réglages** : le format du fichier (PNG ou JPEG) ne se choisit que par l'API (« response_format.mime_type ») ; la doc ne décrit aucun choix dans l'interface d'AI Studio. Par défaut : « image/png (transparent) or image/jpeg (opaque) », donc le calque 0, opaque, peut sortir en JPEG ; **même format que l'image** (16:9 pour un décor) ; réglage du fond (« background ») sur **auto** ou laissé vide : la doc l'écrit (« For layer decomposition, omit response_format.background or set it to "auto" »). « transparent » rend aussi le calque 0 transparent ; « opaque » force un fond opaque, en JPEG par défaut.
- **Limites** : calques en pixels, pas en vecteurs ; le calque 0 est **repeint en entier**, donc ses pixels peuvent bouger un peu même hors des objets retirés ; un découpage complexe peut prendre plusieurs minutes ; **chaque calque est facturé comme une image**. La doc ne promet ni l'absence de trous ni un alignement parfait : on vérifie.
- **Taille maximale de l'image envoyée** : non précisée.

## Écrire le prompt
- **Images jointes** : les désigner par leur numéro (« image 1 ») et donner leur rôle, en disant ce qu'il ne faut **pas** copier.
- **Retouche** : finir par une phrase « keep » qui liste ce qui reste identique (« Keep … unchanged. Change nothing else. »). Une seule modification par tour, dans la même conversation.
- **Formulation** : décrire ce qu'on veut, en positif. Les interdits servent seulement aux exclusions nettes (« no logos, no extra text »).
- **Personnages** : la doc ne donne aucune méthode pour une autre vue du même personnage. Elle garantit seulement la ressemblance d'une retouche à l'autre. Il faut donc décrire la vue voulue, lister ce qui doit rester identique et garder l'image de face comme référence.
- **Pas de réglage de hasard** : la température, la graine… sont refusées.
- Chaque image porte un filigrane invisible (SynthID) et des informations d'origine (C2PA).
