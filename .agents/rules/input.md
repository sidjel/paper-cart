---
trigger: always_on
description: "Règles propres au dossier src/input/ : actions abstraites, clavier/souris/manette/doigt, perte de focus, exception marche continue, zones tactiles ≥ 44 px CSS."
---

# src/input/ — règles propres à ce dossier

Clavier, souris, manette, doigt → actions abstraites et intention de déplacement (vue d'ensemble : `docs/ARCHITECTURE.md` §5). Règles décidées par l'auteur (séance 64), écrites ici seulement ; les écarts constatés et leur état sont dans `docs/SUIVI.md`.

- **Toutes les commandes passent par des actions abstraites** ; le reste du jeu ne lit jamais une touche. Chaque fonction du jeu se fait au clavier et à la souris, à la manette, et au doigt. Un essai automatique par mode le vérifie sur un parcours court.
- **Un geste = une action** : sur téléphone, un toucher ne déclenche pas aussi un clic « simulé » (filtrer selon `pointerType`). Une touche maintenue ne répète pas une action ; seule exception permise : se déplacer dans une liste ou un menu.
- **Quand le jeu perd le focus, la visibilité ou le contact** (changement d'onglet, appel, notification, doigt qui sort de l'écran), tout est relâché : touches, directions, souris, doigt et manette ; le héros ne continue jamais à marcher tout seul. **Au retour, rien ne se déclenche sans nouveau geste** (une manette rebranchée non plus). **Exception (marche continue ✅)** : un changement de lieu normal (`play → transition → play`) ne relâche **pas** la direction maintenue (clavier, manette, stick tactile), pour éviter un arrêt brutal à l'arrivée dans la zone suivante ; pause, menus, Panier, perte de focus et changement d'onglet continuent de tout relâcher.
- **Les aides à l'écran suivent le dernier appareil utilisé** (touches, boutons de manette ou gestes).
- **Manette** : zone morte réglable sur les sticks ; branchement et débranchement détectés à tout moment ; pause automatique si la manette utilisée est débranchée. **Une étape n'est validée qu'après un essai sur une vraie manette.**
- **Au doigt** : zones à toucher d'au moins **44 px CSS** (environ 7 mm ; pas 44 pixels physiques, qui ne feraient que 15 px CSS sur un écran de densité 3) ; aucun geste réservé au navigateur (zoom par double toucher, rafraîchissement en tirant l'écran) ne se déclenche en jeu ; le zoom du navigateur reste bloqué sur toute la page, menus compris (✅ choix A de l'auteur, séance 70 : un zoom pris dans un menu ne pourrait plus être défait en jeu ; la taille du texte se règle dans ⚙).
- La sélection (clavier, manette) ne tombe jamais sur un élément invisible ou désactivé.
- **Tout correctif de déplacement ou de collision** (héros contre la mamie, un PNJ, le chariot, un objet poussé) s'essaie avec **les 3 façons de jouer** : clavier, manette et doigt ; au doigt, le **toucher simple et le doigt maintenu** (la cible est alors recalculée à chaque image). Séance 109 : un correctif essayé au seul clavier laissait le héros piétiner collé à la mamie au doigt (✅ choix 1A de l'auteur).
