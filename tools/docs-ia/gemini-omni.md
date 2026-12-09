# Gemini Omni (vidéo) : résumé de la documentation officielle

Relue le : 2026-12-09

Le garde-fou `tools/prompt_docs_gate.mjs` refuse d'écrire un prompt Omni si cette date a plus de 7 jours. Il faut alors relire les pages ci-dessous, corriger ce résumé, puis changer la date.

## Pages officielles (seules sources qui comptent)
- Documentation : <https://aistudio.google.com/docs/omni>. L'ancienne adresse <https://ai.google.dev/gemini-api/docs/omni> y renvoie.
- Guide de prompts DeepMind : <https://deepmind.google/models/gemini-omni/prompt-guide/>
- Présentation : <https://deepmind.google/models/gemini-omni/>
- Fiche du modèle 1.2 Flash : <https://deepmind.google/models/model-cards/gemini-omni-1-2-flash/>

## Version
- **Seule version actuelle : Gemini Omni 1.2 Flash**, `gemini-omni-1.2-flash`, publiée le 05/11/2026.
- La 1.1 (`gemini-omni-1.1-flash`) est redirigée vers la 1.2 depuis le 03/12/2026.
- Aucune « Omni 2.x » n'existe dans les pages officielles (vérifié le 09/12/2026).

## Réglages
- **Durée** : en secondes entières, de **3 à 15 s** (10 s par défaut). La durée du réglage passe avant celle écrite dans le texte.
- **Résolution** : 360p, **720p** (par défaut), 1080p ou 4K. Le 1080p et le 4K sont agrandis par l'outil.
- **Format** : **9:16** ou 16:9 (16:9 par défaut). Il se choisit dans les réglages, pas dans le texte.
- **Première et dernière image** : deux images, la transition se décrit dans le prompt. Seulement **de 3 à 10 s**.
  - Le guide DeepMind conseille ce mode pour les boucles sans à-coup : on met la même image au début et à la fin.
- **Une seule image de départ** : jusqu'à 15 s.
- **Images de référence** : jusqu'à 6 par demande, au plus 3 par personnage, pour 2 personnages au plus. Une image créée avec Nano Banana peut servir de référence.
- **Prolongation** : le modèle prolonge à partir des 10 dernières secondes, de 3 à 10 s à chaque fois, jusqu'à 30 s au total.

## Écrire le prompt
- **Rôle des images** : il se dit **en phrases**. Les balises (`<FIRST_FRAME>`, `<IMAGE_REF_0>`…) sont abandonnées.
- **Éléments à décrire** : cadrage et mouvement de caméra, style, lumière, lieu, action. Selon le guide, plus le prompt est détaillé, plus on contrôle le résultat.
- **Caméra** : « static », « locked off », « fixed ». Prise unique : « one continuous shot », « no jump cuts ».
- **Pas de champ « negative prompt »** : les interdits s'écrivent dans le texte, en phrases (« Don't add… », « Do not… »).
- **Le son est créé par défaut**, sans réglage pour le couper : l'écrire dans le prompt (« No dialogue, no music, no sound effects. »).
- **Retouche** : le modèle garde ce qu'on ne mentionne pas. Écrire une seule modification à la fois.
- **Rien dans la doc** sur le rythme d'une marche ni sur les mouvements secondaires (cheveux, tissu, queue) : il faut les décrire précisément en phrases. Le rythme se mesure ensuite avec `tools/measure_gait.mjs`.
