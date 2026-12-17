// Toutes les valeurs réglables du jeu, à un seul endroit.
// Chaque valeur listée dans TUNABLES apparaît dans le panneau de réglages (F2 ou ⚙).

import playerFile from './data/joueur.json';
import { OTHER, MAX_NAME, cleanName } from './core/names.js';

export const config = {
  loop: {
    stepHz: 60, // pas fixe de la logique (déplacements), indépendant de l'affichage
    maxStepsPerFrame: 5, // au-delà (onglet en veille…), on abandonne le retard plutôt que d'accélérer
  },
  walk: {
    // Valeurs du profil « Paper Mario » (choisi par l'auteur, séance 5) : démarrage et arrêt vifs.
    maxSpeed: 520, // vitesse de marche, en pixels de scène par seconde
    acceleration: 10000, // pour atteindre la vitesse max (px/s²)
    deceleration: 12000, // pour s'arrêter quand on lâche (px/s²)
    depthFactor: 1, // vitesse quand on va vers le fond ou vers l'avant (× vitesse de marche) ; 1 = même vitesse et même cadence de pas dans toutes les directions (demande de l'auteur, séance 118)
    arrivalRadius: 4, // distance à laquelle on considère être arrivé au point touché (px)
    footRadiusX: 46, // demi-largeur de l'empreinte des pieds au sol à échelle 1 (px, adaptée par la perspective)
    footRadiusZ: 20, // demi-profondeur de l'empreinte des pieds au sol à échelle 1 (adaptée par la perspective)
    followDrawing: true, // le déplacement suit le dessin : droites et diagonales exactes (8 directions), sans glisser en biais (séance 109, choix 2A)
  },
  character: {
    flipDuration: 0.18, // durée du retournement de la feuille (s) ; 0 = instantané
    edgeThickness: 0.06, // épaisseur minimale de la feuille vue de profil (tranche), en part de sa largeur
    flipOnFrontBack: true, // retournement aussi quand il passe de face à dos
    flipAllDirs: true, // retournement de la feuille aussi sur les virages 45°/90° (ex. profil → face, droite → diagonale)
    turnFlipDuration: 0.13, // durée (s) du retournement de la feuille sur un virage 45°/90°
    paperFlip25d: 'auto', // maillage papier 2.5D GPU (MeshPlane WebGL) : 'auto' (actif sur PC et smartphone sous WebGL, sauf profil Léger), 'oui', 'non'
    paperTwist: 1.0, // ampleur de la torsion diagonale et courbure en S de la feuille cartonnée (0 = plat, 1 = normal, 2 = prononcé)
    flipShadow: 0.55, // intensité de l'ombre portée dynamique derrière la feuille pendant le retournement (0 = aucune)
    paperSheen: true, // reflet lumineux discret sur la feuille pendant le retournement (style Paper Mario)
    walkAnimSpeed: 1, // vitesse des images de marche (× ; plus grand = pas plus rapides)
    bounceHeight: 7, // hauteur du rebond à chaque pas (px)
    walkSquash: 0.05, // écrasement quand le pied se pose (part de la hauteur)
    breathAmount: 0.018, // ampleur de la respiration à l'arrêt
    breathRate: 0.35, // respirations par seconde
    stopSquash: 0.09, // petit écrasement quand il s'arrête
    stopDuration: 0.2, // durée de cet écrasement (s)
    shadowOpacity: 0.5, // opacité de l'ombre au sol
    shadowSize: 1, // taille de l'ombre (×)
    contactShadow: 0.6, // ombre de contact : petite zone sombre juste sous les pieds (0 = aucune)
    footSink: 4, // pieds enfoncés dans le sol (px du dessin) : le contour blanc sous la semelle touche le sol
    dust: true, // petit nuage de poussière à chaque pas
    dustSize: 1.3, // taille du nuage (×)
    dustDuration: 0.45, // durée de vie du nuage (s)
    dustOpacity: 0.85, // opacité de départ du nuage
  },
  dizzy: {
    enabled: true, // le tournis : trop de demi-tours, trop vite → étoiles et plainte du héros
    flips: 6, // demi-tours (changements de sens en marchant)…
    window: 3, // … en moins de N secondes
    duration: 3.5, // étoiles autour de la tête (s)
    cooldown: 60, // avant que ça puisse revenir (s)
  },
  player: {
    name: 'epaisseur', // comment le héros appelle le joueur (data/joueur.json), ou 'autre' : le nom tapé
    customName: '', // le nom tapé par le joueur (choix « Autre »)
  },
  guard: {
    speed: 260, // agent de sécurité du hall : vitesse de marche, quand il va de son poste à sa place au début (px/s ; sans effet tant que post = stand)
    animSpeed: 1, // vitesse de ses animations (lever et baisser la main, parole, clignements ; multiplicateur, 1 = vitesse exacte de la vidéo)
    blinkMin: 3, // écart minimal entre deux clignements d'yeux (s)
    blinkMax: 7, // écart maximal entre deux clignements d'yeux (s)
  },
  hotesse: {
    animSpeed: 1, // hôtesse d'accueil : vitesse globale des gestes, clignements et parole (multiplicateur ; 1 = vitesse exacte de la vidéo)
    gestureMin: 4, // écart minimal entre deux gestes d'attente (s)
    gestureMax: 9, // écart maximal entre deux gestes d'attente (s)
    blinkMin: 2.5, // écart minimal entre deux clignements d'yeux (s)
    blinkMax: 6, // écart maximal entre deux clignements d'yeux (s)
    doubleBlinkChance: 0.25, // probabilité d'un double clignement naturel (0 à 1)
  },
  mamie: {
    // Mamie qui flâne dans le rayon 1 (src/core/wanderer.js, séance 107).
    maxSpeed: 62, // vitesse de marche (px de scène par seconde, à l'avant du rayon) ; ses jambes vont à maxSpeed / stride du rythme de la vidéo
    stride: 84, // son pas dans la vidéo de profil : le pied posé recule de 84 px de scène par seconde de vidéo, à l'échelle 1 (mesuré séance 109 : 14 px du cadre par image à 12 i/s × 0,5)
    followDrawing: true, // le déplacement suit le dessin : trajets en L, droits (elle n'a que 3 vues : profil, face, dos ; séance 109, choix 2A)
    axes: 4, // axes dessinés (pas un réglage : profil, face et dos seulement)
    footLock: true, // pieds collés au sol : sa position à l'écran n'avance qu'à chaque nouvelle image de marche (12 fois par seconde), comme ses jambes
    acceleration: 300, // démarrage en douceur (px/s²)
    deceleration: 300, // arrêt en douceur (px/s²)
    depthFactor: 1, // vitesse vers le fond ou vers l'avant (× vitesse de marche) ; 1 = même marche dans toutes les directions, comme le héros (choix 1A de l'auteur, séance 118)
    arrivalRadius: 4, // distance à laquelle elle est arrivée à son but (px)
    animSpeed: 1, // vitesse des images de marche (× ; 1 = rythme de la vidéo à la vitesse prévue)
    pauseChance: 0.5, // part des trajets qui finissent devant l'étagère, de dos (0 à 1)
    pauseMin: 2, // pause devant l'étagère : durée minimale (s)
    pauseMax: 5, // pause devant l'étagère : durée maximale (s)
    stopMin: 0.4, // courte halte entre deux trajets : durée minimale (s)
    stopMax: 1.2, // courte halte entre deux trajets : durée maximale (s)
    waitMax: 1.5, // héros sur sa route : elle attend ça, puis choisit un autre but (s)
    blockX: 110, // héros « sur sa route » : demi-largeur de la zone devant elle (px à échelle 1)
    blockZ: 50, // héros « sur sa route » : demi-profondeur de la zone devant elle (px à échelle 1)
    turnDuration: 0.9, // durée de son demi-tour (gauche ↔ droite, face ↔ dos) : plus lent que le héros (s, séance 109)
    turnDuration90: 0.5, // durée de son quart de tour (ex. profil → face) (s)
    turnInPlace: true, // elle s'arrête le temps de se retourner, puis repart (sinon elle glisse pendant le retournement)
    bodyX: 30, // empreinte au sol de la mamie (pieds et canne), demi-largeur (px à échelle 1) : le héros la contourne
    bodyZ: 14, // empreinte au sol de la mamie, demi-profondeur (px à échelle 1)
    talkRange: 210, // distance à laquelle on peut engager la discussion avec la mamie (px du monde)
  },
  places: {
    fade: 0.34, // changement de lieu : durée du fondu enchaîné pur (s) ; 0 = direct
    waitAfter: 0.3, // chargement plus long que ça (s) : un petit signe d'attente apparaît
    prefetchDelay: 2.5, // délai avant pré-téléchargement réseau silencieux des lieux voisins (s)
  },
  intro: {
    enabled: true, // texte d'introduction après « Commencer »
    fadeIn: 0.9, // apparition d'une ligne (s)
    fadeOut: 0.7, // disparition d'une ligne (s)
    endFade: 1.8, // fondu final du noir vers la partie (s) : fait par l'écran noir des changements de lieu (séance 68)
  },
  carry: {
    panier: 6, // [TEMP] capacité du panier à main (nombre de cartes) — à régler par l'auteur
    chariot: 12, // [TEMP] capacité du chariot (A8) — à régler par l'auteur
  },
  combat: {
    heroHp: 150, // [TEMP] PV du héros au début d'un combat (prototype B)
    pace: 1, // durée d'affichage des effets du combat (× ; plus haut : plus lent, plus lisible)
    turnIntro: 3, // « À toi ! » en grand au milieu de l'écran, le reste assombri (s ; un appui le passe ; 0 : jamais) — suite 15
    handSize: 4, // cartes en main (panier : classe 2 de Baten Kaitos)
    perTurn: 3, // cartes jouées au plus par tour (panier : classe 2)
    enemyHp: 1, // [TEMP] PV des ennemis (× ceux des données ; Cliente pressée : 250)
    weaponGuard: 0.33, // [TEMP] parade d'urgence d'une Arme au tour de l'ennemi (× sa force ; choix 5A, séance 120)
    weaponGuardMax: 15, // [TEMP] une Arme ne pare jamais plus que ça (la plus faible Armure du panier d'essai)
    drunkMiss: 0.5, // [TEMP] ivre (Bière Secouée bue) : chance que chacune des 2 attaques suivantes rate (choix 2A, séance 120, suite 10)
    askMode: false, passButton: true, prizes: true, healFoe: false, rows: true, bubble: true, targetButton: false, tiers: true, tierSilver: 25, tierGold: 40, spread: 0.15, quickBonus: 0.05, quickTime: 1, climb2: 5, climb3: 15, lunge: 110, stepBack: 35, clock: true, clockChain: 4, walkTime: 1, gap: 340, talk: true, inPlace: true, cameraGlide: 0.8, // comme Baten Kaitos (15/12) : boutons « Attaquer / Se soigner » et « Passe » en pause (1A, 2 : une carte qui ne sert pas se joue pour s'en débarrasser), bonus des chiffres (4A), un soin glissé dans une attaque soigne la Cliente (3C) ; [TEMP] geste du héros (choix 2A, 15/12) : élan vers elle quand il attaque, pas en arrière quand il pare (px du décor) ; [TEMP] chrono (choix 1B de l'auteur, 15/12) : 1er choix libre, puis secondes pour enchaîner la carte suivante du combo et pour parer chaque coup ; combat dans le lieu, sinon écran à part (choix 1A, suite 16) ; glissade de la caméra au début (s)
    cardScale: 1.7, cardScalePhone: 1.3, cardValues: 'cachees', // taille des cartes (× suite 14) : maquette (3A), téléphone couché : ce qui tient (8A) ; valeurs : 'cachees' (17/12 : nulle part, on se fie au palier ; la carte montre le dessin de sa sorte), 'bulle' (dans la bulle seulement, choix de l'auteur du 15/12, comme Baten Kaitos), 'bas' (C, façon Pokémon, séance 122) ou 'haut' (A)
  },
  chariot: {
    offset: 125, // distance entre le héros et le milieu du chariot qu'il pousse (px du monde)
    depthOffset: 42, // distance en profondeur (z) devant le héros en poussant vers le fond ou l'écran
    front: 35, // distance entre le milieu du chariot et son avant en largeur (il bute par là)
    depthFront: 10, // épaisseur en profondeur devant le chariot (fine feuille de papier, passe derrière les présentoirs)
    speed: 0.8, // vitesse du héros qui pousse (× vitesse de marche)
    weight: 0.35, // lourdeur : démarrage et freinage (× ceux du héros seul ; plus petit = plus lourd)
    flipTime: 0.3, // durée d'un demi-tour (180°) du chariot autour du héros (s)
    range: 200, // distance pour le prendre ou le lâcher (px du monde)
    size: 0.8, // [TEMP] taille du chariot à côté du héros
    drift: 22, // roue folle : il tire vers le fond en poussant de côté (px/s à pleine vitesse ; 0 = roue réparée)
    bumpCount: 3, // chocs contre le décor avant que le haut-parleur s'en mêle…
    bumpWindow: 4, // …en moins de tant de secondes
  },
  carton: {
    reach: [170, 80], // à côté du carton : écart en x et en profondeur où l'on peut l'ouvrir (px du monde)
    holdTime: 0.6, // temps à maintenir le bouton d'action pour l'ouvrir (s) (choix 2B de l'auteur)
    decay: 2, // relâché : vitesse à laquelle la jauge redescend (× la vitesse de remplissage)
    openTime: 0.4, // durée de l'ouverture des rabats (s)
    shake: 3, // tremblement du carton pendant l'effort (degrés ; 0 = immobile)
    hopTime: 0.5, // le rouleau libéré jaillit du carton jusqu'au-dessus en ce temps (s) (choix 1A de l'auteur)
    floatLift: 110, // puis il flotte : hauteur de son centre au-dessus du sol (px de la scène)
    floatBob: 5, // et monte et descend doucement de ± tant (px de la scène ; 0 = immobile)
  },
  access: {
    textSize: 'normale', // taille du texte de l'interface : petite, normale, grande
    vibration: true, // vibrations (téléphone, manette) : scan, carte, aparté, question
    brightness: 1, // luminosité du jeu (1 = normale) ; autre que 1 : un filtre qui coûte un peu sur téléphone
    contrast: 1, // contraste du jeu (1 = normal)
  },
  narrator: {
    enabled: true, // le narrateur parle
    speed: 38, // lettres par seconde (effet machine à écrire)
    hold: 1.8, // temps affiché une fois le texte complet (s)…
    timedMin: 2.5, // bulle qui se ferme seule (agent) : ouverte au moins ce temps (s)… [TEMP]
    timedPerChar: 0.05, // … et ce temps par lettre (s) : la durée suit la longueur du texte [TEMP]
    timedMax: 6, // … et jamais plus que ce temps (s) (choix A de l'auteur, séance 69)
    holdPerChar: 0.035, // … plus ce temps par lettre (les longues répliques restent plus longtemps)
    minGap: 20, // écart minimal entre deux prises de parole (s), sauf moments forts
    lineCooldown: 600, // une même réplique ne revient pas avant (s)
    inactivity: 30, // délai d'inactivité avant une remarque (s)
    blipEvery: 2, // un petit bip toutes les N lettres (0 = aucun)
    heroBlipEvery: 8, // héros (apartés, pensées) : un petit bip toutes les N lettres, ≈ 5 par seconde (séance 66, choix de l'auteur ; 0 = aucun)
    // Apartés du héros (il se tourne vers l'écran et parle au joueur)
    asides: true, // le héros fait des apartés
    asideGap: 150, // écart minimal entre deux apartés (s) : un moment rare
    asideZoom: 1.35, // zoom de la caméra sur le héros pendant un aparté (× ; 1 = aucun)
    asideZoomTime: 0.6, // durée du zoom (entrée et sortie) (s)
    asideDim: 0.5, // assombrissement des bords de l'écran pendant un aparté (0 à 1)
    breath: 4, // silence minimal avant un aparté (s), sauf enchaîné à une réplique
    glanceGap: 25, // petits regards caméra (sans texte) : au plus un toutes les N secondes
    followWait: 20, // un aparté enchaîné attend que le héros s'arrête, au plus N secondes
    sceneWait: true, // conversation : chaque réplique attend un toucher du joueur (sinon, elle passe seule)
    meetZ: 20, // conversation : profondeur du point de rencontre (milieu de l'écran, un peu en avant)
    walkTimeout: 8, // conversation : une marche qui n'arrive pas (obstacle) se termine au bout de N s
    veilTime: 1.2, // voile de la rencontre (bords flous, vagues violettes) : apparition en N s
    veilBlur: 0, // flou réel des bords (px), coûteux sur téléphone ; 0 = sans flou (vagues et lueur violettes seulement)
    screenFx: 'vague', // la voix du joueur (l'écran qui parle) : 'vague' (mots qui ondulent), 'souffle' (la ligne respire) ou 'aucun'
    logMax: 40, // historique des dialogues (Pause → Dialogues) : nombre de répliques gardées (fixé au chargement)
    followDelay: 0.8, // délai avant une réplique enchaînée (aparté après l'accueil, réaction du haut-parleur) (s)
  },
  scan: {
    exchangeSpares: 6, // images préparées par lieu pour les échanges avec un produit venu d'un autre lieu (A7)
    range: 150, // distance (le long du rayon) à laquelle un produit est à portée (px)
    minDepth: 150, // il faut être assez près de l'étagère du fond (profondeur minimale)
    // Produits posés ailleurs (table, chariot) : portée autour du produit, sur le sol.
    looseRange: 170, // écart maximal le long du rayon (px)
    looseDepth: 90, // écart maximal en profondeur
    awayDepth: 30, // produit plus loin que ça en profondeur : le personnage se met de dos pour le scanner
    raise: 0.15, // durée : lever la Scanette (s)
    laser: 0.22, // durée : le laser part vers le produit (s)
    dissolve: 0.55, // durée : le produit se dissout et est aspiré (s)
    card: 1.0, // durée : la carte apparaît puis file dans le Panier (s)
    particles: 14, // nombre de confettis
    productShadow: 0, // petite ombre de contact sous chaque produit posé (0 = aucune) ; [TEMP] 0 en attendant l'accord de l'auteur pour relever l'alarme visibleSprites du rayon 1 (40 → 44, séance 111) ; essai : 0.6
  },
  camera: {
    zoom: 1, // 1 = toute la hauteur du décor visible ; plus grand = plus près (le haut et le bas sont coupés)
    follow: 5, // vitesse à laquelle la caméra rattrape le personnage
    lookAhead: 140, // la caméra regarde un peu devant le personnage (px)
    deadZone: 0.12, // zone centrale où la caméra ne bouge pas (part de la largeur visible)
  },
  decor: {
    // Étincelles des vrais produits peints dans le décor (rayon 1, séance 114) : elles s'éteignent au scan.
    sparkShape: 'etoiles', // forme des particules du tourbillon : 'etoiles', 'filaments' ou 'boules' (boules d'énergie)
    sparks: 4, // étoiles du tourbillon sur chaque vrai produit, blanches et jaune orangé (0 = aucune)
    sparkSize: 26, // taille d'une étincelle au plus fort (px de la scène)
    sparkPeriod: 1.8, // durée de la montée d'une étoile dans le tourbillon (s)
    sheenStrength: 0.45, // éclat du reflet qui fait briller les vrais produits par vagues (0 = aucun)
    sheenPeriod: 2.2, // durée d'une vague du reflet (s)
  },
  scene: {
    depthScale: 1, // force de l'effet « plus petit au fond » (0 = aucun, 1 = normal)
  },
  display: {
    reduceMotion: false, // réduire les animations (retournement instantané)
    foregroundOpacity: 1, // opacité par défaut du rayon du premier plan (opaque + transparence dynamique quand le héros passe derrière)
    hallForegroundOpacity: 1, // opacité du premier plan du hall (plantes en pots Krita)
    behindPlantsOpacity: 0.45, // opacité des plantes quand le héros passe derrière
    maxPixelRatio: 2, // plafond de densité de pixels des images (coût mémoire et carte graphique)
    // Profil de qualité (ARCHITECTURE §14) : 'leger', 'normal' ou 'fin'. [TEMP] « Fin » par défaut (comme
    // avant les profils) en attendant le choix automatique au premier lancement (étape suivante).
    profile: 'fin',
    profiles: {
      leger: { density: 1, dust: false, farParallax: false },
      normal: { density: 1.5, dust: true, farParallax: true },
      fin: { density: 2, dust: true, farParallax: true },
    },
    // Plein écran : 'auto' (téléphone : oui, en paysage, en touchant « Commencer » ; PC : non), 'oui', 'non'.
    fullscreenMode: 'auto',
    narratorAlpha: 0.78, // opacité du fond des annonces du haut-parleur (1 = opaque)
    menuAlpha: 0.94, // opacité du fond des menus (⚙, Pause, Options, Panier ; 1 = opaque)
    crt: false, // filtre « écran cathodique » (lignes de balayage, bords sombres) ; coûte un peu sur téléphone
    crtStrength: 0.6, // force du filtre cathodique (0 à 1)
  },
  audio: {
    muted: false, // couper tout le son
    master: 0.8, // volume général
    music: 0.4, // volume de la musique
    steps: 0.35, // volume des pas
    stepSound: 'mix', // son de pas retenu : 'mix' (les 3 pas alternés), ou 'carrelage', 'pas1', 'pas2', 'pas3', 'synthese'
    birdsVolume: 0.4, // volume des corbeaux / oiseaux dehors
    scanVolume: 0.6, // volume des sons du scanner (bip, aspiration, carte)
    combatVolume: 0.7, // volume des bruitages du combat de cartes (prototype B)
    voiceVolume: 0.5, // volume du narrateur (annonce, petits bips du texte)
    heroVolume: 0.5, // volume des sons du héros (bips, froissement, aparté) ; plus dans le panneau (séance 66, demande de l'auteur : remplacé par les deux interrupteurs ci-dessous)
    heroBlips: true, // petits bips d'écriture du héros (apartés, pensées)
    rustle: false, // froissement de papier : début des pensées du héros et réponses du joueur (séance 66 : désactivé, choix de l'auteur)
    pauseMusic: 0.35, // volume de la musique en pause (× volume de la musique)
    // Taille de la réserve de son du navigateur : plus grande = moins de risque de grésillement,
    // mais les pas sonnent un tout petit peu plus tard.
    latency: 'balanced',
  },
  input: {
    virtualJoystick: false, // téléphone : joystick virtuel à gauche de l'écran
    joystickRadius: 60, // rayon du joystick virtuel (px d'écran)
    stickDeadZone: 0.2, // manette : zone morte du stick (0 à 1)
    doubleTapTime: 0.35, // double toucher : délai maximal entre les deux touchers (s)
    doubleTapDistance: 50, // double toucher : écart maximal entre les deux touchers (px d'écran)
    doubleTapMargin: 50, // double toucher : marge autour du dessin d'un produit posé ailleurs (px de scène)
  },
  autodiag: {
    warmup: 5, // diagnostic auto : chauffe initiale non mesurée (s)
    passes: 3, // diagnostic auto : nombre de tours complets (3–5 min)
    memoryLoops: 3, // diagnostic auto : allers-retours rapides supplémentaires rayon ↔ accueil
    minFps: 58, // seuil verdict : images/s moyennes minimales (objectif 60 i/s)
    maxP95Ms: 18, // seuil verdict : 95e percentile maximal du temps d'image (ms)
    maxOver33: 0, // seuil verdict : nombre maximal d'images > 33 ms
    maxJsMs: 8, // seuil verdict : 95e percentile maximal du temps de calcul JavaScript par image (ms)
    maxPlaceLoadMs: 1000, // seuil verdict PC : pire chargement d'un lieu lors d'une transition (ms ; ≤ 1 s sur PC)
    maxMemoryMb: 15, // seuil verdict : hausse maximale tolérée de mémoire JS après allers-retours (Mo)
    minBatteryPct: 50, // condition téléphone : niveau de batterie minimal (%)
    maxSpeedDriftPct: 20, // condition téléphone : ralentissement maximal de l'indice de vitesse CPU (%)
  },
  debug: {
    showWalkMask: false, // affiche la zone de marche (vert) et les obstacles (rouge)
    showPerspective: false, // affiche la grille de perspective (lignes de fuite, horizon, profondeur z)
    devMode: true, // outils de développement visibles hors des réglages (écran titre : « Départ ») ; à couper pour la version vendue
  },
};

// Description des réglages exposés dans le panneau.
// reload : la valeur ne s'applique qu'au rechargement du jeu.
export const TUNABLES = [
  { group: 'Marche', key: 'walk.maxSpeed', label: 'Vitesse de marche', min: 100, max: 1200, step: 10, unit: 'px/s' },
  { group: 'Marche', key: 'walk.acceleration', label: 'Accélération', min: 300, max: 20000, step: 100, unit: 'px/s²' },
  { group: 'Marche', key: 'walk.deceleration', label: 'Freinage', min: 300, max: 20000, step: 100, unit: 'px/s²' },
  { group: 'Marche', key: 'walk.followDrawing', label: 'Le déplacement suit le dessin (8 directions)', type: 'bool' },
  { group: 'Marche', key: 'walk.depthFactor', label: 'Vitesse vers le fond', min: 0.3, max: 1.5, step: 0.05, unit: '×' },
  { group: 'Marche', key: 'walk.arrivalRadius', label: "Précision d'arrivée", min: 1, max: 40, step: 1, unit: 'px' },
  { group: 'Marche', key: 'walk.footRadiusX', label: 'Empreinte des pieds : largeur', min: 0, max: 80, step: 2, unit: 'px' },
  { group: 'Marche', key: 'walk.footRadiusZ', label: 'Empreinte des pieds : profondeur', min: 0, max: 40, step: 1, unit: 'px' },
  { group: 'Personnage', key: 'character.flipDuration', label: 'Durée du retournement', min: 0, max: 0.6, step: 0.01, unit: 's' },
  { group: 'Personnage', key: 'character.edgeThickness', label: 'Épaisseur de la tranche', min: 0, max: 0.25, step: 0.01 },
  { group: 'Personnage', key: 'character.flipOnFrontBack', label: 'Retournement face/dos aussi', type: 'bool' },
  { group: 'Personnage', key: 'character.flipAllDirs', label: 'Retournement papier sur tous les virages', type: 'bool' },
  { group: 'Personnage', key: 'character.turnFlipDuration', label: 'Durée du retournement (45°/90°)', min: 0, max: 0.4, step: 0.01, unit: 's' },
  {
    group: 'Personnage', key: 'character.paperFlip25d', label: 'Effet papier 2.5D (torsion/ombre)', type: 'choice',
    options: [
      ['auto', 'Auto (WebGL, sauf profil Léger)'],
      ['oui', 'Toujours actif (2.5D)'],
      ['non', 'Désactivé (pivot simple)'],
    ],
  },
  { group: 'Personnage', key: 'character.paperTwist', label: 'Torsion papier 2.5D', min: 0, max: 2, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'character.flipShadow', label: 'Ombre portée au retournement', min: 0, max: 1, step: 0.05 },
  { group: 'Personnage', key: 'character.paperSheen', label: 'Reflet papier au retournement', type: 'bool' },
  { group: 'Personnage', key: 'character.bounceHeight', label: 'Rebond en marchant', min: 0, max: 30, step: 1, unit: 'px' },
  { group: 'Personnage', key: 'character.walkSquash', label: 'Écrasement à chaque pas', min: 0, max: 0.2, step: 0.01 },
  { group: 'Personnage', key: 'character.breathAmount', label: 'Respiration (ampleur)', min: 0, max: 0.06, step: 0.002 },
  { group: 'Personnage', key: 'character.breathRate', label: 'Respiration (rythme)', min: 0.1, max: 1.2, step: 0.05, unit: '/s' },
  { group: 'Personnage', key: 'character.stopSquash', label: "Écrasement à l'arrêt", min: 0, max: 0.3, step: 0.01 },
  { group: 'Personnage', key: 'character.stopDuration', label: "Durée de l'écrasement", min: 0.05, max: 0.6, step: 0.01, unit: 's' },
  { group: 'Personnage', key: 'character.shadowOpacity', label: "Opacité de l'ombre", min: 0, max: 0.8, step: 0.02 },
  { group: 'Personnage', key: 'character.contactShadow', label: 'Ombre de contact sous les pieds', min: 0, max: 1, step: 0.05 },
  { group: 'Personnage', key: 'character.footSink', label: 'Pieds enfoncés dans le sol', min: 0, max: 12, step: 1, unit: 'px' },
  { group: 'Personnage', key: 'character.shadowSize', label: "Taille de l'ombre", min: 0.3, max: 2, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'scene.depthScale', label: 'Plus petit au fond (force)', min: 0, max: 2, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'character.dust', label: 'Poussière à chaque pas', type: 'bool' },
  { group: 'Personnage', key: 'character.dustSize', label: 'Taille de la poussière', min: 0.3, max: 2.5, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'character.dustDuration', label: 'Durée de la poussière', min: 0.15, max: 1.5, step: 0.05, unit: 's' },
  { group: 'Personnage', key: 'character.dustOpacity', label: 'Opacité de la poussière', min: 0.1, max: 1, step: 0.05 },
  { group: 'Personnage', key: 'character.walkAnimSpeed', label: 'Vitesse des pas (images)', min: 0.4, max: 2.5, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'hotesse.animSpeed', label: 'Hôtesse : vitesse des animations (1 = vidéo)', min: 0, max: 2, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'hotesse.gestureMin', label: 'Hôtesse : pause min entre deux gestes', min: 1, max: 20, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'hotesse.gestureMax', label: 'Hôtesse : pause max entre deux gestes', min: 2, max: 30, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'hotesse.blinkMin', label: 'Hôtesse : délai min entre clignements', min: 1, max: 12, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'hotesse.blinkMax', label: 'Hôtesse : délai max entre clignements', min: 2, max: 15, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'hotesse.doubleBlinkChance', label: 'Hôtesse : chance de double clignement', min: 0, max: 1, step: 0.05 },
  { group: 'Personnage', key: 'guard.animSpeed', label: 'Agent de sécurité : vitesse des animations (1 = vidéo)', min: 0, max: 2, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'guard.blinkMin', label: 'Agent de sécurité : délai min entre clignements', min: 1, max: 12, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'guard.blinkMax', label: 'Agent de sécurité : délai max entre clignements', min: 2, max: 15, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'mamie.maxSpeed', label: 'Mamie : vitesse de marche', min: 20, max: 300, step: 2, unit: 'px/s' },
  { group: 'Personnage', key: 'mamie.stride', label: 'Mamie : son pas dans la vidéo (pieds qui ne glissent pas)', min: 30, max: 200, step: 1, unit: 'px' },
  { group: 'Personnage', key: 'mamie.followDrawing', label: 'Mamie : trajets droits, en L (le déplacement suit le dessin)', type: 'bool' },
  { group: 'Personnage', key: 'mamie.footLock', label: 'Mamie : pieds collés au sol (avance image par image)', type: 'bool' },
  { group: 'Personnage', key: 'mamie.acceleration', label: 'Mamie : démarrage', min: 50, max: 3000, step: 50, unit: 'px/s²' },
  { group: 'Personnage', key: 'mamie.deceleration', label: 'Mamie : arrêt', min: 50, max: 3000, step: 50, unit: 'px/s²' },
  { group: 'Personnage', key: 'mamie.depthFactor', label: 'Mamie : vitesse vers le fond ou l’avant', min: 0.3, max: 1.5, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'mamie.arrivalRadius', label: 'Mamie : distance d’arrivée à son but', min: 1, max: 30, step: 1, unit: 'px' },
  { group: 'Personnage', key: 'mamie.animSpeed', label: 'Mamie : vitesse des images de marche (1 = vidéo)', min: 0.3, max: 2, step: 0.05, unit: '×' },
  { group: 'Personnage', key: 'mamie.turnDuration', label: 'Mamie : durée du demi-tour (retournement)', min: 0, max: 2, step: 0.05, unit: 's' },
  { group: 'Personnage', key: 'mamie.turnDuration90', label: 'Mamie : durée du quart de tour (retournement)', min: 0, max: 2, step: 0.05, unit: 's' },
  { group: 'Personnage', key: 'mamie.turnInPlace', label: 'Mamie : s’arrête pour se retourner', type: 'bool' },
  { group: 'Personnage', key: 'mamie.pauseChance', label: 'Mamie : part des trajets finis devant l’étagère', min: 0, max: 1, step: 0.05 },
  { group: 'Personnage', key: 'mamie.pauseMin', label: 'Mamie : pause devant l’étagère, min', min: 0.5, max: 15, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'mamie.pauseMax', label: 'Mamie : pause devant l’étagère, max', min: 0.5, max: 20, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'mamie.stopMin', label: 'Mamie : halte entre deux trajets, min', min: 0, max: 5, step: 0.1, unit: 's' },
  { group: 'Personnage', key: 'mamie.stopMax', label: 'Mamie : halte entre deux trajets, max', min: 0, max: 8, step: 0.1, unit: 's' },
  { group: 'Personnage', key: 'mamie.waitMax', label: 'Mamie : attente quand le héros lui barre la route', min: 0, max: 6, step: 0.1, unit: 's' },
  { group: 'Personnage', key: 'mamie.blockX', label: 'Mamie : zone « héros sur sa route », largeur', min: 20, max: 300, step: 5, unit: 'px' },
  { group: 'Personnage', key: 'mamie.blockZ', label: 'Mamie : zone « héros sur sa route », profondeur', min: 10, max: 200, step: 5, unit: 'px' },
  { group: 'Personnage', key: 'mamie.bodyX', label: 'Mamie : empreinte au sol (contournée par le héros), largeur', min: 0, max: 100, step: 2, unit: 'px' },
  { group: 'Personnage', key: 'mamie.bodyZ', label: 'Mamie : empreinte au sol, profondeur', min: 0, max: 60, step: 1, unit: 'px' },
  { group: 'Personnage', key: 'mamie.talkRange', label: 'Mamie : portée pour lui parler', min: 100, max: 360, step: 10, unit: 'px' },
  { group: 'Contrôles', key: 'input.virtualJoystick', label: 'Joystick virtuel (téléphone)', type: 'bool' },
  { group: 'Contrôles', key: 'input.joystickRadius', label: 'Taille du joystick', min: 30, max: 120, step: 5, unit: 'px' },
  { group: 'Contrôles', key: 'input.doubleTapTime', label: 'Double toucher : délai max', min: 0.15, max: 0.7, step: 0.05, unit: 's' },
  { group: 'Contrôles', key: 'input.doubleTapDistance', label: 'Double toucher : écart max', min: 10, max: 150, step: 5, unit: 'px' },
  { group: 'Contrôles', key: 'input.doubleTapMargin', label: 'Double toucher : marge autour d’un produit', min: 0, max: 150, step: 5, unit: 'px' },
  { group: 'Contrôles', key: 'input.stickDeadZone', label: 'Zone morte du stick', min: 0, max: 0.6, step: 0.02 },
  { group: 'Son', key: 'audio.muted', label: 'Couper le son', type: 'bool' },
  { group: 'Son', key: 'audio.master', label: 'Volume général', min: 0, max: 1, step: 0.05 },
  { group: 'Son', key: 'audio.music', label: 'Musique', min: 0, max: 1, step: 0.05 },
  { group: 'Son', key: 'audio.heroBlips', label: 'Bips d’écriture du héros', type: 'bool' },
  { group: 'Son', key: 'audio.rustle', label: 'Froissement de papier', type: 'bool' },
  { group: 'Son', key: 'audio.steps', label: 'Bruits de pas', min: 0, max: 1, step: 0.05 },
  {
    group: 'Son', key: 'audio.stepSound', label: 'Son des pas', type: 'choice',
    options: [
      ['mix', 'Les 3 pas alternés'],
      ['carrelage', 'Carrelage G/D (pas 1 + 2)'],
      ['pas1', 'Pas 1 seul (carrelage G)'],
      ['pas2', 'Pas 2 seul (carrelage D)'],
      ['pas3', 'Pas 3 (semelle caoutchouc)'],
      ['synthese', 'Synthèse (ancien)'],
    ],
  },
  { group: 'Son', key: 'audio.birdsVolume', label: 'Corbeaux / oiseaux dehors', min: 0, max: 1, step: 0.05 },
  {
    group: 'Son', key: 'audio.latency', label: 'Réserve de son (anti-grésillement)', type: 'choice', reload: true,
    options: [['interactive', 'Petite (réactive)'], ['balanced', 'Moyenne'], ['playback', 'Grande (la plus stable)']],
  },
  { group: 'Son', key: 'audio.pauseMusic', label: 'Musique en pause', min: 0, max: 1, step: 0.05, unit: '×' },
  { group: 'Affichage', key: 'display.foregroundOpacity', label: 'Opacité du rayon de devant', min: 0, max: 1, step: 0.05 },
  { group: 'Affichage', key: 'display.hallForegroundOpacity', label: 'Opacité du premier plan du hall', min: 0, max: 1, step: 0.05 },
  { group: 'Affichage', key: 'display.behindPlantsOpacity', label: 'Opacité du premier plan devant le héros', min: 0.15, max: 1, step: 0.05 },
  { group: 'Scanner', key: 'carry.panier', label: 'Capacité du panier (cartes)', min: 1, max: 30, step: 1 },
  { group: 'Chariot', key: 'carry.chariot', label: 'Capacité du chariot (cartes)', min: 1, max: 40, step: 1 },
  { group: 'Combat', key: 'combat.heroHp', label: 'PV du héros', min: 30, max: 400, step: 10 },
  { group: 'Combat', key: 'combat.handSize', label: 'Cartes en main', min: 3, max: 5, step: 1 },
  { group: 'Combat', key: 'combat.perTurn', label: 'Cartes jouées par tour (au plus)', min: 1, max: 4, step: 1 },
  { group: 'Combat', key: 'combat.enemyHp', label: 'PV des ennemis', min: 0.25, max: 3, step: 0.05, unit: '×' },
  { group: 'Combat', key: 'combat.weaponGuard', label: 'Parade d’urgence des Armes', min: 0, max: 1, step: 0.01, unit: '×' },
  { group: 'Combat', key: 'combat.weaponGuardMax', label: 'Parade d’une Arme (au plus)', min: 0, max: 60, step: 1 },
  { group: 'Combat', key: 'combat.drunkMiss', label: 'Ivresse : chance de rater', min: 0, max: 1, step: 0.05, unit: '×' },
  { group: 'Combat', key: 'combat.pace', label: 'Durée des effets', min: 0.5, max: 2.5, step: 0.1, unit: '×' },
  { group: 'Combat', key: 'combat.turnIntro', label: '« À toi ! » au milieu (durée)', min: 0, max: 5, step: 0.5, unit: 's' },
  { group: 'Combat', key: 'combat.askMode', label: 'Boutons « Attaquer / Se soigner » (en pause)', type: 'bool' }, { group: 'Combat', key: 'combat.passButton', label: 'Bouton « Passe »', type: 'bool' }, { group: 'Combat', key: 'combat.prizes', label: 'Bonus des chiffres (paires, suites)', type: 'bool' }, { group: 'Combat', key: 'combat.healFoe', label: 'Un soin dans une attaque la soigne', type: 'bool' }, { group: 'Combat', key: 'combat.lunge', label: 'Héros : élan quand il attaque', min: 0, max: 400, step: 10, unit: 'px' }, { group: 'Combat', key: 'combat.stepBack', label: 'Héros : recul quand il pare', min: 0, max: 200, step: 5, unit: 'px' }, { group: 'Combat', key: 'combat.clock', label: 'Chrono (enchaîner le combo, parer)', type: 'bool' }, { group: 'Combat', key: 'combat.clockChain', label: 'Chrono : carte suivante du combo', min: 1, max: 15, step: 0.5, unit: 's' }, { group: 'Combat', key: 'combat.walkTime', label: 'Temps de marche de l’ennemi (pour parer)', min: 0.5, max: 3, step: 0.1, unit: '×' }, { group: 'Combat', key: 'combat.rows', label: 'Main en lignes (attaque, soins, défense)', type: 'bool' }, { group: 'Combat', key: 'combat.bubble', label: 'Bulle de la carte', type: 'bool' }, { group: 'Combat', key: 'combat.targetButton', label: 'Bouton « Cible » (en pause)', type: 'bool' }, { group: 'Combat', key: 'combat.tiers', label: 'Paliers bronze, argent, or (bord des cartes)', type: 'bool' }, { group: 'Combat', key: 'combat.tierSilver', label: 'Palier argent à partir de', min: 5, max: 100, step: 5, unit: '' }, { group: 'Combat', key: 'combat.tierGold', label: 'Palier or à partir de', min: 5, max: 150, step: 5, unit: '' }, { group: 'Combat', key: 'combat.spread', label: 'Fourchette cachée des attaques (±)', min: 0, max: 0.5, step: 0.05, unit: '' }, { group: 'Combat', key: 'combat.quickBonus', label: 'Bonus de vitesse (carte du combo jouée vite)', min: 0, max: 0.5, step: 0.01, unit: '' }, { group: 'Combat', key: 'combat.quickTime', label: 'Bonus de vitesse : jouée dans les', min: 0, max: 4, step: 0.1, unit: 's' }, { group: 'Combat', key: 'combat.climb2', label: 'Montée de 2 paliers (bronze → argent…)', min: 0, max: 100, step: 1, unit: '%' }, { group: 'Combat', key: 'combat.climb3', label: 'Montée de 3 paliers (bronze → argent → or)', min: 0, max: 100, step: 1, unit: '%' }, { group: 'Combat', key: 'combat.talk', label: 'Répliques au début du combat', type: 'bool' }, { group: 'Combat', key: 'combat.gap', label: 'Distance où l’un s’arrête devant l’autre', min: 150, max: 900, step: 10, unit: '' }, { group: 'Combat', key: 'combat.inPlace', label: 'Combat dans le rayon (sinon écran à part)', type: 'bool' },
  { group: 'Combat', key: 'combat.cameraGlide', label: 'Caméra au début du combat (durée)', min: 0, max: 2, step: 0.1, unit: 's' },
  { group: 'Combat', key: 'combat.cardScale', label: 'Taille des cartes', min: 1, max: 2.2, step: 0.05, unit: '×' },
  { group: 'Combat', key: 'combat.cardValues', label: 'Valeurs des cartes', type: 'choice', options: [['cachees', 'Cachées (le palier suffit)'], ['bulle', 'Dans la bulle seulement'], ['haut', 'A : en haut à gauche'], ['bas', 'C : en bas (Pokémon)']] },
  { group: 'Combat', key: 'combat.cardScalePhone', label: 'Taille des cartes (téléphone couché)', min: 1, max: 2.2, step: 0.05, unit: '×' },
  { group: 'Chariot', key: 'chariot.offset', label: 'Distance au héros', min: 60, max: 220, step: 5, unit: 'px' },
  { group: 'Chariot', key: 'chariot.depthOffset', label: 'Distance en profondeur (face / dos)', min: 20, max: 140, step: 2, unit: 'px' },
  { group: 'Chariot', key: 'chariot.front', label: 'Longueur avant (butée largeur)', min: 0, max: 160, step: 5, unit: 'px' },
  { group: 'Chariot', key: 'chariot.depthFront', label: 'Épaisseur avant (butée profondeur)', min: 0, max: 60, step: 2, unit: 'px' },
  { group: 'Chariot', key: 'chariot.speed', label: 'Vitesse en poussant (× marche)', min: 0.4, max: 1.2, step: 0.05 },
  { group: 'Chariot', key: 'chariot.weight', label: 'Lourdeur (démarrage, freinage ; petit = lourd)', min: 0.1, max: 1, step: 0.05 },
  { group: 'Chariot', key: 'chariot.flipTime', label: 'Retournement du chariot', min: 0, max: 0.8, step: 0.05, unit: 's' },
  { group: 'Carton qui s’ouvre', key: 'carton.holdTime', label: 'Temps à maintenir le bouton pour l’ouvrir', min: 0.1, max: 3, step: 0.05, unit: 's' },
  { group: 'Carton qui s’ouvre', key: 'carton.decay', label: 'Relâché : vitesse de la jauge qui redescend', min: 0.5, max: 6, step: 0.5, unit: '×' },
  { group: 'Carton qui s’ouvre', key: 'carton.openTime', label: 'Durée de l’ouverture', min: 0.1, max: 1.5, step: 0.05, unit: 's' },
  { group: 'Carton qui s’ouvre', key: 'carton.shake', label: 'Tremblement pendant l’effort', min: 0, max: 10, step: 0.5, unit: '°' },
  { group: 'Carton qui s’ouvre', key: 'carton.hopTime', label: 'Rouleau : durée du saut hors du carton', min: 0.1, max: 1.5, step: 0.05, unit: 's' },
  { group: 'Carton qui s’ouvre', key: 'carton.floatLift', label: 'Rouleau : hauteur où il flotte', min: 30, max: 160, step: 5, unit: 'px' },
  { group: 'Carton qui s’ouvre', key: 'carton.floatBob', label: 'Rouleau : ampleur du flottement', min: 0, max: 15, step: 1, unit: 'px' },
  { group: 'Chariot', key: 'chariot.drift', label: 'Roue folle (0 = réparée)', min: 0, max: 80, step: 2, unit: 'px/s' },
  { group: 'Chariot', key: 'chariot.size', label: 'Taille du chariot', min: 0.4, max: 1.4, step: 0.05 },
  { group: 'Chariot', key: 'chariot.range', label: 'Portée pour le prendre ou le lâcher', min: 50, max: 350, step: 10, unit: 'px' },
  {
    group: 'Décor', key: 'decor.sparkShape', label: 'Forme du tourbillon des vrais produits', type: 'choice',
    options: [['etoiles', 'Étoiles'], ['filaments', 'Filaments'], ['boules', 'Boules d’énergie']],
  },
  { group: 'Décor', key: 'decor.sparks', label: 'Étoiles du tourbillon par vrai produit', min: 0, max: 6, step: 1 },
  { group: 'Décor', key: 'decor.sparkSize', label: 'Taille des étincelles', min: 0, max: 40, step: 1, unit: 'px' },
  { group: 'Décor', key: 'decor.sparkPeriod', label: 'Durée d’un tour du tourbillon', min: 0.3, max: 3, step: 0.1, unit: 's' },
  { group: 'Décor', key: 'decor.sheenStrength', label: 'Reflet des vrais produits : éclat', min: 0, max: 1, step: 0.05 },
  { group: 'Décor', key: 'decor.sheenPeriod', label: 'Reflet des vrais produits : durée d’une vague', min: 0.5, max: 5, step: 0.1, unit: 's' },
  { group: 'Scanner', key: 'scan.range', label: 'Portée du scanner', min: 40, max: 400, step: 10, unit: 'px' },
  { group: 'Scanner', key: 'scan.minDepth', label: 'Proximité de l’étagère (profondeur mini)', min: 0, max: 260, step: 5 },
  { group: 'Scanner', key: 'scan.looseRange', label: 'Produit sur table ou chariot : portée de côté', min: 60, max: 300, step: 10, unit: 'px' },
  { group: 'Scanner', key: 'scan.looseDepth', label: 'Produit sur table ou chariot : portée en profondeur', min: 30, max: 200, step: 5 },
  { group: 'Scanner', key: 'scan.raise', label: 'Lever la Scanette', min: 0.05, max: 0.6, step: 0.01, unit: 's' },
  { group: 'Scanner', key: 'scan.laser', label: 'Laser', min: 0.05, max: 0.8, step: 0.01, unit: 's' },
  { group: 'Scanner', key: 'scan.dissolve', label: 'Dissolution du produit', min: 0.1, max: 1.5, step: 0.05, unit: 's' },
  { group: 'Scanner', key: 'scan.card', label: 'Apparition de la carte', min: 0.3, max: 2.5, step: 0.05, unit: 's' },
  { group: 'Scanner', key: 'scan.exchangeSpares', label: 'Échanges entre rayons : images préparées', min: 0, max: 12, step: 1, reload: true },
  { group: 'Scanner', key: 'scan.particles', label: 'Nombre de confettis', min: 0, max: 24, step: 1, reload: true },
  { group: 'Scanner', key: 'scan.productShadow', label: 'Ombre sous les produits', min: 0, max: 1, step: 0.05 },
  { group: 'Son', key: 'audio.scanVolume', label: 'Sons du scanner', min: 0, max: 1, step: 0.05 },
  { group: 'Son', key: 'audio.combatVolume', label: 'Sons du combat', min: 0, max: 1, step: 0.05 },
  { group: 'Son', key: 'audio.voiceVolume', label: 'Narrateur (annonce, bips)', min: 0, max: 1, step: 0.05 },
  { group: 'Narrateur', key: 'intro.enabled', label: 'Introduction après « Commencer »', type: 'bool' },
  { group: 'Narrateur', key: 'intro.fadeIn', label: 'Intro : apparition d’une ligne', min: 0.1, max: 3, step: 0.1, unit: 's' },
  { group: 'Narrateur', key: 'intro.endFade', label: 'Intro : fondu final', min: 0.2, max: 5, step: 0.1, unit: 's' },
  { group: 'Narrateur', key: 'narrator.enabled', label: 'Le narrateur parle', type: 'bool' },
  {
    group: 'Accessibilité', key: 'access.textSize', label: 'Taille du texte', type: 'choice',
    options: [['petite', 'Petite'], ['normale', 'Normale'], ['grande', 'Grande'], ['tres-grande', 'Très grande']],
  },
  { group: 'Accessibilité', key: 'narrator.speed', label: 'Vitesse du texte', min: 10, max: 120, step: 2, unit: 'lettres/s' },
  { group: 'Accessibilité', key: 'access.vibration', label: 'Vibrations (téléphone, manette)', type: 'bool' },
  { group: 'Accessibilité', key: 'access.brightness', label: 'Luminosité', min: 0.6, max: 1.4, step: 0.05, unit: '×' },
  { group: 'Accessibilité', key: 'access.contrast', label: 'Contraste', min: 0.6, max: 1.4, step: 0.05, unit: '×' },
  { group: 'Accessibilité', key: 'display.reduceMotion', label: 'Réduire les animations', type: 'bool' },
  { group: 'Narrateur', key: 'narrator.timedMin', label: 'Bulle qui se ferme seule : au moins', min: 1, max: 6, step: 0.5, unit: 's' },
  { group: 'Narrateur', key: 'narrator.timedPerChar', label: 'Bulle qui se ferme seule : par lettre', min: 0, max: 0.15, step: 0.01, unit: 's' },
  { group: 'Narrateur', key: 'narrator.timedMax', label: 'Bulle qui se ferme seule : au plus', min: 3, max: 15, step: 0.5, unit: 's' },
  { group: 'Narrateur', key: 'narrator.hold', label: 'Temps affiché après le texte', min: 0.5, max: 6, step: 0.1, unit: 's' },
  { group: 'Narrateur', key: 'narrator.holdPerChar', label: '… plus, par lettre', min: 0, max: 0.1, step: 0.005, unit: 's' },
  { group: 'Narrateur', key: 'narrator.minGap', label: 'Écart minimal entre deux répliques', min: 0, max: 120, step: 5, unit: 's' },
  { group: 'Narrateur', key: 'narrator.lineCooldown', label: 'Une même réplique revient après', min: 0, max: 1800, step: 30, unit: 's' },
  { group: 'Narrateur', key: 'narrator.inactivity', label: 'Remarque d’inactivité après', min: 5, max: 180, step: 5, unit: 's' },
  { group: 'Narrateur', key: 'narrator.asides', label: 'Apartés du héros', type: 'bool' },
  { group: 'Narrateur', key: 'narrator.asideGap', label: 'Écart minimal entre deux apartés', min: 10, max: 600, step: 10, unit: 's' },
  { group: 'Narrateur', key: 'narrator.asideZoom', label: 'Aparté : zoom sur le héros', min: 1, max: 2, step: 0.05, unit: '×' },
  { group: 'Narrateur', key: 'narrator.asideZoomTime', label: 'Aparté : durée du zoom', min: 0.1, max: 2, step: 0.05, unit: 's' },
  { group: 'Narrateur', key: 'narrator.asideDim', label: 'Aparté : assombrissement des bords', min: 0, max: 1, step: 0.05 },
  { group: 'Narrateur', key: 'narrator.glanceGap', label: 'Petits regards caméra : au plus un toutes les', min: 5, max: 300, step: 5, unit: 's' },
  { group: 'Narrateur', key: 'narrator.breath', label: 'Silence avant un aparté', min: 0, max: 30, step: 1, unit: 's' },
  { group: 'Personnage', key: 'dizzy.enabled', label: 'Tournis (trop de demi-tours, trop vite)', type: 'bool' },
  { group: 'Personnage', key: 'dizzy.flips', label: 'Tournis : nombre de demi-tours', min: 3, max: 12, step: 1 },
  { group: 'Personnage', key: 'dizzy.window', label: 'Tournis : en moins de', min: 1, max: 8, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'dizzy.duration', label: 'Tournis : étoiles pendant', min: 1, max: 8, step: 0.5, unit: 's' },
  { group: 'Personnage', key: 'dizzy.cooldown', label: 'Tournis : pas avant (la fois suivante)', min: 5, max: 300, step: 5, unit: 's' },
  { group: 'Narrateur', key: 'narrator.meetZ', label: 'Rencontre : profondeur du point de rencontre', min: -150, max: 250, step: 10 },
  { group: 'Narrateur', key: 'narrator.walkTimeout', label: 'Rencontre : marche abandonnée au bout de', min: 2, max: 20, step: 1, unit: 's' },
  { group: 'Narrateur', key: 'narrator.veilTime', label: 'Rencontre : apparition du voile', min: 0.2, max: 4, step: 0.1, unit: 's' },
  { group: 'Narrateur', key: 'narrator.veilBlur', label: 'Rencontre : flou des bords (0 = sans flou)', min: 0, max: 16, step: 1, unit: 'px' },
  {
    group: 'Narrateur', key: 'narrator.screenFx', label: 'Voix du joueur (l’écran qui parle) : effet', type: 'choice',
    options: [['vague', 'Vague (les mots ondulent)'], ['souffle', 'Souffle (la ligne respire, moins coûteux)'], ['aucun', 'Aucun']],
  },
  {
    group: 'Narrateur', key: 'player.name', label: 'Ton nom (comment le héros t’appelle)', type: 'choice',
    options: [...playerFile.names.map((n) => [n.id, n.name]), [OTHER, 'Autre : ton propre nom']],
  },
  { group: 'Narrateur', key: 'player.customName', label: 'Ton propre nom (choix « Autre »)', type: 'text', maxLength: MAX_NAME },
  { group: 'Narrateur', key: 'narrator.sceneWait', label: 'Conversation : attendre un toucher entre les répliques', type: 'bool' },
  { group: 'Narrateur', key: 'narrator.followWait', label: 'Aparté enchaîné : attendre que le héros s’arrête (max)', min: 0, max: 60, step: 1, unit: 's' },
  { group: 'Narrateur', key: 'narrator.followDelay', label: 'Délai d’une réplique enchaînée', min: 0, max: 5, step: 0.1, unit: 's' },
  { group: 'Narrateur', key: 'narrator.blipEvery', label: 'Petit bip toutes les N lettres (0 = aucun)', min: 0, max: 6, step: 1 },
  { group: 'Narrateur', key: 'narrator.heroBlipEvery', label: 'Héros : petit bip toutes les N lettres (0 = aucun)', min: 0, max: 16, step: 1 },
  { group: 'Marche', key: 'guard.speed', label: 'Agent de sécurité : vitesse', min: 50, max: 1500, step: 10, unit: 'px/s' },
  { group: 'Caméra', key: 'places.waitAfter', label: 'Changement de lieu : signe d’attente après', min: 0, max: 2, step: 0.1, unit: 's' },
  { group: 'Caméra', key: 'places.prefetchDelay', label: 'Préchargement des lieux voisins après', min: 0, max: 10, step: 0.5, unit: 's' },
  { group: 'Caméra', key: 'places.fade', label: 'Changement de lieu : durée du fondu enchaîné (0 = direct)', min: 0, max: 1, step: 0.01, unit: 's' },
  { group: 'Caméra', key: 'camera.zoom', label: 'Zoom (netteté au rechargement)', min: 1, max: 1.8, step: 0.05, unit: '×' },
  { group: 'Caméra', key: 'camera.follow', label: 'Vitesse de suivi', min: 0.5, max: 20, step: 0.5 },
  { group: 'Caméra', key: 'camera.lookAhead', label: 'Regard devant le personnage', min: 0, max: 500, step: 10, unit: 'px' },
  { group: 'Caméra', key: 'camera.deadZone', label: 'Zone sans mouvement', min: 0, max: 0.4, step: 0.01 },
  {
    group: 'Affichage', key: 'display.fullscreenMode', label: 'Plein écran', type: 'choice',
    options: [['auto', 'Automatique (téléphone : oui)'], ['oui', 'Oui'], ['non', 'Non']],
  },
  { group: 'Affichage', key: 'display.narratorAlpha', label: 'Opacité des annonces du haut-parleur', min: 0.3, max: 1, step: 0.05 },
  { group: 'Affichage', key: 'display.menuAlpha', label: 'Opacité des menus', min: 0.25, max: 1, step: 0.05 },
  { group: 'Affichage', key: 'display.crt', label: 'Filtre écran cathodique', type: 'bool' },
  { group: 'Affichage', key: 'display.crtStrength', label: 'Force du filtre cathodique', min: 0.1, max: 1, step: 0.05 },
  {
    group: 'Affichage', key: 'display.profile', label: 'Qualité (profil)', type: 'choice', reload: true,
    options: [['leger', 'Légère (téléphones modestes, PC anciens)'], ['normal', 'Normale'], ['fin', 'Fine (appareils rapides)']],
  },
  { group: 'Affichage', key: 'display.maxPixelRatio', label: 'Densité de pixels max', min: 0.5, max: 3, step: 0.25, reload: true },
  { group: 'Technique', key: 'loop.stepHz', label: 'Pas fixe de la logique', min: 30, max: 240, step: 10, unit: 'Hz' },
  { group: 'Diagnostic', key: 'debug.devMode', label: 'Mode dev (écran titre : « Départ »)', type: 'bool', reload: true },
  { group: 'Diagnostic', key: 'autodiag.warmup', label: 'Diagnostic auto : chauffe', min: 0, max: 15, step: 1, unit: 's' },
  { group: 'Diagnostic', key: 'autodiag.passes', label: 'Diagnostic auto : nombre de tours', min: 1, max: 6, step: 1 },
  { group: 'Diagnostic', key: 'autodiag.memoryLoops', label: 'Diagnostic auto : allers-retours mémoire', min: 1, max: 8, step: 1 },
  { group: 'Diagnostic', key: 'autodiag.minFps', label: 'Verdict : images/s minimales', min: 30, max: 120, step: 1, unit: 'i/s' },
  { group: 'Diagnostic', key: 'autodiag.maxP95Ms', label: 'Verdict : 95e percentile maximal', min: 8, max: 50, step: 0.5, unit: 'ms' },
  { group: 'Diagnostic', key: 'autodiag.maxOver33', label: 'Verdict : images > 33 ms tolérées', min: 0, max: 20, step: 1 },
  { group: 'Diagnostic', key: 'autodiag.maxJsMs', label: 'Verdict : calcul JS maximal', min: 2, max: 20, step: 0.5, unit: 'ms' },
  { group: 'Diagnostic', key: 'autodiag.maxPlaceLoadMs', label: 'Verdict PC : pire chargement d’un lieu', min: 200, max: 3000, step: 50, unit: 'ms' },
  { group: 'Diagnostic', key: 'autodiag.maxMemoryMb', label: 'Verdict : hausse mémoire JS tolérée', min: 1, max: 50, step: 1, unit: 'Mo' },
  { group: 'Diagnostic', key: 'autodiag.minBatteryPct', label: 'Téléphone : batterie minimale', min: 10, max: 90, step: 5, unit: '%' },
  { group: 'Diagnostic', key: 'autodiag.maxSpeedDriftPct', label: 'Téléphone : dérive de vitesse max', min: 5, max: 50, step: 5, unit: '%' },
  { group: 'Debug', key: 'debug.showWalkMask', label: 'Afficher la zone de marche (F4)', type: 'bool' },
  { group: 'Debug', key: 'debug.showPerspective', label: 'Afficher la grille de perspective (F6)', type: 'bool' },
];

const DEFAULTS = structuredClone(config);
const listeners = [];

export function getValue(key, from = config) {
  const [section, name] = key.split('.');
  return from[section]?.[name];
}

export function getDefault(key) {
  return getValue(key, DEFAULTS);
}

function tunable(key) {
  return TUNABLES.find((t) => t.key === key);
}

// Ramène une valeur dans les limites prévues ; renvoie undefined si elle est invalide.
export function sanitize(key, value) {
  const t = tunable(key);
  if (!t) return undefined;
  if (t.type === 'bool') return typeof value === 'boolean' ? value : undefined;
  if (t.type === 'choice') return t.options.some(([v]) => v === value) ? value : undefined;
  if (t.type === 'text') return typeof value === 'string' ? cleanName(value) : undefined;
  const n = Number(value);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(t.max, Math.max(t.min, n));
}

export function setValue(key, value) {
  const v = sanitize(key, value);
  if (v === undefined) return false;
  const [section, name] = key.split('.');
  config[section][name] = v;
  for (const fn of listeners) fn(key, v);
  return true;
}

export function onConfigChange(fn) {
  listeners.push(fn);
}

// Réglages qui diffèrent des valeurs par défaut (pour les sauvegarder ou les copier).
export function overrides() {
  const out = {};
  for (const t of TUNABLES) {
    if (getValue(t.key) !== getDefault(t.key)) out[t.key] = getValue(t.key);
  }
  return out;
}

export function applyOverrides(obj) {
  if (!obj || typeof obj !== 'object') return;
  for (const [key, value] of Object.entries(obj)) setValue(key, value);
}

export function resetAll() {
  for (const t of TUNABLES) setValue(t.key, getDefault(t.key));
}
