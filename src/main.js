// Chef d'orchestre : crée les systèmes, les relie, et fait tourner la boucle.
// Aucune règle de jeu ici : la logique vit dans core/, l'affichage dans scene/ et ui/.

import './style.css';
import { config, onConfigChange, setValue, getValue } from './config.js';
import { createStateMachine } from './core/state.js';
import { createStepper } from './core/stepper.js';
import { clampToBounds, updateMaskFootprint } from './core/walkmask.js';
import { createWalker, setPath, stepWalker, clearTarget, faceProduct } from './core/movement.js';
import { setTreadmillDirection, stepTreadmill, treadmillWalkConfig, TREADMILL_SLOW_FACTOR } from './core/treadmill.js';
import { nearestProduct, inReach, pickTapped, approachPoint, approachStep, createScan, startScan, stepScan, scanProgress } from './core/scan.js';
import { createBasket, addToBasket, removeFromBasket } from './core/cards.js';
import objectsFile from './data/objects.json';
import { createGear, takeItem, capacity, scanBlocked } from './core/gear.js';
import { createConfirm } from './ui/confirm.js';
import { createCombatUi } from './ui/combat.js';
import { buildDeck, createCombat } from './core/combat.js';
import { createGesture, startGesture, stepGesture, gestureAmount } from './core/heroGesture.js';
import { createWalk, walkTo as runTo, stepWalk, goingForward, RUN_TIME, RETURN_TIME } from './core/combatWalk.js';
import { combatSpot, combatCameraX, glide } from './core/combatPlace.js';
import combatData from './data/combat.json';
import { createItemReveal } from './ui/itemReveal.js';
import { createTreadmillUi } from './ui/treadmill.js';
import { createTitleScreen } from './ui/title.js';
import { createPlayerOptions } from './ui/playerOptions.js';
import { createIntro, stepIntro, lineOpacity, blackOpacity, skipLine, skipAll } from './core/intro.js';
import { createIntroUi } from './ui/intro.js';
import introFile from './data/intro.json';
import { findPath } from './core/pathfinding.js';
import { createWorld, planSwap, applySwap, swapEntry } from './core/world.js';
import { focusOwner, heroFree, inGame } from './core/focus.js';
import { assetStats, computeRasterScale, loadImages, setMaxTextureSize } from './scene/assets.js';
import { createRenderer } from './scene/renderer.js';
import { createPlaces } from './game/places.js';
import { createCartonWiring } from './game/carton.js';
import { createChariotWiring, CHARIOT_IMAGE, CHARIOT_SIZE } from './game/chariot.js';
import { createGuardWiring } from './game/guard.js';
import { createHotesseWiring } from './game/hotesse.js';
import { createMamieWiring } from './game/mamie.js';
import { exitTarget } from './core/places.js';
import { quality } from './scene/quality.js';
import { createVoices } from './game/voices.js';
import { createProjection, worldToStageX, worldToStageY, stageToWorldX, stageToWorldZ, scaleAt } from './scene/projection.js';
import { characterImageEntries, createCharacterSprite } from './scene/character.js';
import { behindFactor, stepFade, foregroundOpacity } from './core/occlusion.js';
import { createCrowCalls, resetCrowCalls, stepCrowCalls } from './core/birds.js';
import { createTargetMarker } from './scene/targetMarker.js';
import { actorLevel } from './scene/depth.js';
import { createDust } from './scene/dust.js';
import { createCamera, updateCamera } from './scene/camera.js';
import { createBasketUi, createFlyingCard } from './ui/cards.js';
import { createInput } from './input/input.js';
import { createHud } from './ui/hud.js';
import { createJournal } from './ui/journal.js';
import { createSettingsPanel, loadSavedSettings } from './ui/settings.js';
import { createMeasureTools } from './debug/measure.js';
import { readAutodiagParams, cleanAutodiagUrl } from './debug/autodiag.js';
import { createDepartTools, startPlaceId, departButtons, combatSeed } from './debug/departs.js';
import { createAudio } from './audio/audio.js';
import rayonEssai from './data/places/rayon-essai.json';
import accueilPlace from './data/places/accueil.json';
import rayon2 from './data/places/rayon-2.json';
import salleTest from './data/places/salle-test.json';
import heroData from './data/characters/heros-test.json';
import catalog from './data/products.json';

// Les lieux du jeu (données). Le lieu affiché change avec loadPlace / unloadPlace (plus bas).
// Salle de test libre : elle emprunte la mamie d'un lieu (place.mamieStudio, séance 109), mêmes images et données,
// pour la montrer de près à la place du héros (barre du studio).
function withStudioMamie(pl) {
  const from = pl.mamieStudio ? { [rayonEssai.id]: rayonEssai }[pl.mamieStudio] : null;
  if (!from?.mamie) return pl;
  return { ...pl, mamie: { ...from.mamie, start: pl.spawn }, images: { ...pl.images, [from.mamie.image]: from.images[from.mamie.image] } };
}
const PLACES = { [rayonEssai.id]: rayonEssai, [accueilPlace.id]: accueilPlace, [rayon2.id]: rayon2, [salleTest.id]: withStudioMamie(salleTest) };
let place = PLACES[startPlaceId(Object.keys(PLACES), accueilPlace.id)]; // la partie commence dans le hall d'accueil
const VERSION = __VERSION__;
const COMMIT = __COMMIT__;
// Si l'URL porte un ancien ?v=... (ex. ancien lien), l'aligner sur le commit réellement chargé.
if (typeof history !== 'undefined' && typeof location !== 'undefined') {
  const params = new URLSearchParams(location.search);
  if (params.has('v') && params.get('v') !== COMMIT) {
    params.set('v', COMMIT);
    history.replaceState(null, '', `${location.pathname}?${params.toString()}${location.hash}`);
  }
}
const BASE = import.meta.env.BASE_URL;
const touch = matchMedia('(pointer: coarse)').matches;

loadSavedSettings();
const autodiagRequested = readAutodiagParams();
if (autodiagRequested) {
  // Profil appliqué en mémoire seulement pour ce lancement (ne modifie pas localStorage).
  config.display.profile = autodiagRequested.profile;
  place = PLACES[accueilPlace.id];
  cleanAutodiagUrl();
}
const startupProfile = config.display.profile;

const gameEl = document.getElementById('game');
const uiEl = document.getElementById('ui');
const sm = createStateMachine('loading');
// Erreurs survenues sur l'appareil (les 5 dernières), recopiées dans le rapport du diagnostic :
// utile quand un problème n'arrive que sur le vrai téléphone.
const errorLog = [];
function logError(msg) {
  errorLog.push(`${new Date().toLocaleTimeString('fr-FR')} ${msg}`.slice(0, 200));
  if (errorLog.length > 5) errorLog.shift();
}
window.addEventListener('error', (e) => logError(e.message || String(e.error)));
window.addEventListener('unhandledrejection', (e) => logError(`promesse : ${e.reason?.message ?? e.reason}`));
const stepper = createStepper(config.loop.stepHz, config.loop.maxStepsPerFrame);

let renderer, places, stage, proj, mask, walker, sprite, marker, debugMask, debugPerspective, input, props, depthRefs, dust, chariot;
let fgLayers = [];
// Dernière position affichée du personnage (pour placer la poussière d'un pas).
const shown = { x: 0, y: 0, scale: 1, level: 1, time: 0 };
const DUST_IMAGE = 'art/placeholder/poussiere.svg';
const DUST_SIZE = [120, 72];
const DUST_ANCHOR = [60, 68];
const intent = { moveX: 0, moveZ: 0 };
const tmpStage = { x: 0, y: 0 };
const tmpWorld = { x: 0, z: 0 };
let renderLine = '';

const audio = createAudio(config.audio, BASE);
const hud = createHud(uiEl, { version: VERSION, onAction: handleAction, device: touch ? 'touch' : 'keys', muted: config.audio.muted, dev: config.debug.devMode });
// L'aide « … pour marcher » est celle du premier pas, dans l'accueil : un départ ailleurs (point de départ de test) ne l'affiche pas.
if (place.id !== accueilPlace.id) hud.playerMoved();
// Historique des dialogues (Pause → Dialogues), pour relire une réplique passée trop vite.
const journal = createJournal(hud.pauseCard, config.narrator.logMax, { onFirstButton: () => hud.focusResume() });

// ---------- Scanner, cartes et Panier ----------
let products = null; // produits à scanner (affichage)
let loadedImages = null;
let productState = null; // produits du lieu (état du monde, core/world.js ; lus par core/scan.js)
const world = createWorld(); // ce dont le jeu se souvient, lieu par lieu
const scan = createScan();
const basket = createBasket();
let flips = 0; // cartes retournées (bruitage ; compté pour les tests)
const basketUi = createBasketUi(uiEl, {
  onOpen: () => handleAction('panier'),
  onClose: () => handleAction('back'),
  onFlip: () => {
    flips++;
    audio.play('retourne');
  },
  onInspectScanette: () => {
    if (sm.is('play') && !itemReveal.open && !heroAside() && !scan.active) {
      itemReveal.show('scanette', { isNew: false, reduceMotion: config.display.reduceMotion });
    }
  },
  objects: objectsFile.objects,
  base: BASE,
});
basketUi.setReduceMotion(() => config.display.reduceMotion);
const flyingCard = createFlyingCard(uiEl);
const confirm = createConfirm(uiEl);
// Combat de cartes (prototype B, étape B1) : la Cliente pressée contre le panier d'essai de 25 cartes.
const COMBAT_IMAGES = [...new Set(buildDeck(combatData, 'panier-b1').map((k) => k.product).filter(Boolean))];
const combatUi = createCombatUi(uiEl, {
  dev: config.debug.devMode, // bouton « Rejouer » des développeurs (demande de l'auteur, suite 14)
  create() {
    const enemy = combatData.enemies.cliente;
    return createCombat({
      cards: buildDeck(combatData, 'panier-b1'),
      enemy: config.combat.talk ? enemy : { ...enemy, intro: [] }, // répliques du début (3A), coupables dans ⚙
      heroHp: config.combat.heroHp,
      enemyHp: enemy.hp * config.combat.enemyHp,
      handSize: config.combat.handSize,
      perTurn: config.combat.perTurn,
      weaponGuard: config.combat.weaponGuard,
      weaponGuardMax: config.combat.weaponGuardMax,
      drunkMiss: config.combat.drunkMiss,
      askMode: config.combat.askMode, // « Attaquer » ou « Se soigner » d'abord (séance 120, suite 10 ; en pause : choix 1A du 15/12)
      discardPlay: true, // comme Baten Kaitos : une carte qui ne sert pas se joue pour s'en débarrasser (choix 2) ; la Passe est revenue en plus (17/12)
      prizes: config.combat.prizes, // bonus des chiffres : paires, suites (choix 4A)
      healFoe: config.combat.healFoe, // un soin glissé dans une attaque la soigne (3C ; en pause : jamais avec la main en lignes)
      rows: config.combat.rows, // main en lignes : la cible choisit la ligne (choix 1A, 16/12)
      spread: config.combat.spread, // fourchette cachée des attaques (choix 7C, 16/12)
      quickBonus: config.combat.quickBonus, // bonus de vitesse (choix 9A, 16/12)
      tiers: { silver: config.combat.tierSilver, gold: config.combat.tierGold }, // paliers (7C)
      climb: [config.combat.climb2, config.combat.climb3], // montée bronze, argent, or (17/12)
      seed: combatSeed() ?? Date.now(), // chaque combat est différent (la logique tire au hasard avec cette graine), sauf lien ?graine=
    });
  },
  imageUrl: (id) => BASE + catalog.products[id].image,
  imageIds: COMBAT_IMAGES,
  onExit: () => sm.go('play'),
  sound: (name) => audio.play(name),
  pace: () => config.combat.pace,
  turnIntro: () => config.combat.turnIntro,
  reduceMotion: () => config.display.reduceMotion,
  scene: () => combatFoeScreen(),
  cardScale: () => ({ pc: config.combat.cardScale, phone: config.combat.cardScalePhone, values: config.combat.cardValues }),
  clock: () => ({ on: config.combat.clock, chain: config.combat.clockChain, walk: config.combat.walkTime, quick: config.combat.quickTime }),
  look: () => ({ pass: config.combat.passButton, bubble: config.combat.bubble, targetButton: config.combat.targetButton, tiers: { on: config.combat.tiers, silver: config.combat.tierSilver, gold: config.combat.tierGold } }), // bulle et bouton « Cible » en pause (16/12) ; paliers (7C)
  heroGesture: (kind) => combatCam && !config.display.reduceMotion && (kind === 'course' ? (runTo(heroRun, 1, RUN_TIME), true) : kind === 'retour' ? runTo(heroRun, 0, RETURN_TIME) : startGesture(heroGesture, kind)), // gestes provisoires (2A) ; il court jusqu'à elle (4A)
});
const heroGesture = createGesture(); // le héros s'élance ou recule pendant le combat dans le lieu (core/heroGesture.js)
const heroRun = createWalk(); // il court jusqu'à elle pour attaquer, puis revient (choix 4A, core/combatWalk.js)
// Combat dans le lieu (point 7, choix 1A 2A de l'auteur, suite 16) : { spot, from, to, t, dur } pendant le combat
// (la caméra glisse de from à to en dur secondes), sinon null (écran à part, ou pas de combat).
let combatCam = null;
function startCombat() {
  if (!sm.go('combat')) return;
  const spot = config.combat.inPlace ? combatSpot(place) : null;
  combatCam = null;
  runTo(heroRun, 0, 0);
  if (spot) {
    voices.silence();
    const dur = config.display.reduceMotion ? 0 : config.combat.cameraGlide;
    combatCam = { spot, from: camera.x, to: 0, t: 0, dur };
    frameCombat(); // pose aussi le héros : devant, en bas à gauche, de dos, tourné vers elle (en haut à droite)
    clearTarget(walker);
    marker.hide();
    render();
  }
  combatUi.start(combatCam ? combatCam.dur : 0);
}
// Où la caméra cadre les deux combattants (à refaire si la fenêtre change de taille).
function frameCombat() {
  const { spot } = combatCam;
  const phone = window.innerHeight <= 520; // même limite que style.css (téléphone couché)
  combatCam.foe = phone ? spot.foePhone : spot.foe;
  combatCam.hero = phone ? spot.heroPhone : spot.hero; // sur téléphone, plus près d'elle (17/12 au soir, point 5)
  walker.x = walker.prevX = combatCam.hero[0];
  walker.z = walker.prevZ = combatCam.hero[1];
  faceProduct(walker, combatCam.hero[0] + 100); // sans profondeur : de dos, tourné vers la droite (NE)
  combatCam.to = combatCameraX(worldToStageX(proj, combatCam.hero[0]), phone ? spot.heroAtPhone : spot.heroAt, stage.view.viewW, place.size[0]);
}
// La Cliente à l'écran (pixels de la page), là où la caméra s'arrêtera : milieu, bas des pieds, hauteur.
const foeA = { x: 0, y: 0 };
const foeB = { x: 0, y: 0 };
function combatFoeScreen() {
  if (!combatCam || !stage) return null;
  const [fx, fz] = combatCam.foe;
  const sx = worldToStageX(proj, fx) + stage.view.camX - combatCam.to; // comme si la caméra était déjà arrivée
  const sy = worldToStageY(proj, fz);
  stage.stageToClient(sx, sy, foeA);
  stage.stageToClient(sx, sy - combatCam.spot.foeHeight * scaleAt(proj, fz), foeB);
  const h = foeA.y - foeB.y;
  // Là où elle s'arrête quand elle marche vers le héros (choix 3A) : devant lui (réglage « distance »).
  const [tx, rz] = combatReach(combatCam.foe, combatCam.hero, 1);
  const tz = rz + FOE_BEHIND; // un peu en retrait derrière lui : ses pieds restent au-dessus des cartes
  stage.stageToClient(worldToStageX(proj, tx) + stage.view.camX - combatCam.to, worldToStageY(proj, tz), foeB);
  const to = { x: foeB.x, foot: foeB.y, k: scaleAt(proj, tz) / scaleAt(proj, fz) };
  const [hx, hz] = combatCam.hero; // le haut de la tête du héros : sa réplique du début (3A)
  stage.stageToClient(worldToStageX(proj, hx) + stage.view.camX - combatCam.to, worldToStageY(proj, hz) - combatCam.spot.foeHeight * scaleAt(proj, hz), foeB);
  const heroTop = foeB.y;
  stage.stageToClient(worldToStageX(proj, hx) + stage.view.camX - combatCam.to, worldToStageY(proj, hz), foeB);
  return { x: foeA.x, foot: foeA.y, h, to, hero: { x: foeB.x, top: heroTop, foot: foeB.y } };
}
const FOE_BEHIND = 90; // [TEMP] profondeur de plus là où elle s'arrête (unités du rayon)
// Point du chemin de from à to où l'on s'arrête devant l'autre (réglage combat.gap), à la part p du trajet.
function combatReach(from, to, p) {
  const f = p * Math.max(0, 1 - config.combat.gap / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1));
  return [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f];
}
// Combat : où le héros est affiché quand il court jusqu'à elle (choix 4A) ; [x, z] du monde.
function heroRunAt(x, z) {
  if (!combatCam || !heroRun.p) return [x, z];
  const [tx, tz] = combatReach(combatCam.hero, combatCam.foe, heroRun.p);
  return [x + tx - combatCam.hero[0], z + tz - combatCam.hero[1]];
}
const itemReveal = createItemReveal(uiEl, { objects: objectsFile.objects, base: BASE, device: touch ? 'touch' : 'keys' });
const treadmill = createTreadmillUi(uiEl, {
  onDirection: (dir) => setTreadmillDirection(walker, dir),
  onPerspective(on) {
    if (!proj || !place) return;
    proj.perDepth = on ? (place.treadmillPerspective ?? 0.00022) : 0;
    if (stage) render();
  },
  onBackground(color) {
    // Fond uni (null : le fond quadrillé du studio).
    renderer?.setBackground(color);
    if (stage?.layers.fond) stage.layers.fond.visible = color === null;
    if (stage) render();
  },
});
// Filtre « écran cathodique » : un calque par-dessus tout (lignes de balayage, bords sombres), sans clic.
const crt = document.createElement('div');
crt.className = 'crt';
crt.hidden = true;
uiEl.appendChild(crt);
// Accessibilité : taille du texte, luminosité et contraste (un filtre seulement s'ils ne valent pas 1).
const TEXT_SCALE = { petite: 0.85, normale: 1, grande: 1.2, 'tres-grande': 1.4 };
function applyAccess() {
  document.documentElement.style.setProperty('--ts', TEXT_SCALE[config.access.textSize] ?? 1);
  document.documentElement.style.setProperty('--narrator-alpha', config.display.narratorAlpha);
  document.documentElement.style.setProperty('--menu-alpha', config.display.menuAlpha);
  document.documentElement.classList.toggle('reduce-motion', config.display.reduceMotion); // seul le réglage ⚙ compte, jamais celui du système (séance 122)
  const { brightness: b, contrast: c } = config.access;
  gameEl.style.filter = b === 1 && c === 1 ? '' : `brightness(${b}) contrast(${c})`;
}
applyAccess();

// Vibrations (option) : téléphone et manette. kind : 'leger' (prise, carte) ou 'fort' (aparté).
function vibrate(kind) {
  if (!config.access.vibration) return;
  const strong = kind === 'fort';
  try {
    navigator.vibrate?.(strong ? [40, 60, 40] : 25);
  } catch {
    /* refus du navigateur : rien */
  }
  input?.gamepad.rumble(strong ? 220 : 90, strong ? 0.6 : 0.2, strong ? 0.4 : 0.5);
}

function applyCrt() {
  crt.hidden = !config.display.crt;
  crt.style.opacity = config.display.crtStrength;
}
applyCrt();
// Écran titre (après le chargement) : Commencer, Options. Sur téléphone, Commencer passe en plein écran
// paysage (le jeu ne doit pas démarrer à la verticale).
const titleUi = createTitleScreen(uiEl, {
  version: VERSION,
  departs: config.debug.devMode ? departButtons() : null, // mode dev : « Départ » sur l'écran titre
  image: `${BASE}art/titre/ecran-titre.webp`,
  onStart: () => startGame(true),
  onOptions: () => sm.go('options'),
  onSelect: () => audio.play('menu'),
  onFullscreen: () => toggleFullscreen(),
});
// Options du joueur (écran titre) : assorties au titre, sans réglages de développement.
const playerOptions = createPlayerOptions(uiEl, { onClose: () => handleAction('back') });
function startGame(fromPlayer) {
  if (sm.is('menu') && titleUi.visible) sm.back(); // les Options étaient ouvertes : on les ferme d'abord
  if (!sm.is('title')) return;
  titleUi.hide();
  // Intro (texte blanc sur fond noir) seulement quand le joueur touche « Commencer ».
  if (fromPlayer && config.intro.enabled) startIntro();
  else sm.go('play');
  // Ensuite seulement : plein écran (et paysage sur téléphone), si l'option est active.
  if (fromPlayer && wantsFullscreen()) {
    try {
      enterLandscape();
    } catch (err) {
      logError(`plein écran : ${err.message}`);
    }
  }
}
// ---------- Intro ----------
const introLines = introFile.lines.map((l) => ({ ...l, text: l.text.replace(/^\[TEMP\]\s*/, '').replace(/ ([?!:;»])/g, '\u00a0$1') }));
let introRun = null;
const introUi = createIntroUi(uiEl, {
  onNext: () => introRun && skipLine(introRun),
  onSkip: () => introRun && skipAll(introRun),
});
function startIntro() {
  introRun = createIntro(introLines);
  introUi.show();
  audio.setFrozen(true); // pas de musique de magasin pendant l'intro
  audio.setIntroRain(true); // pluie réaliste dehors pendant l'intro (CC0 #595717)
  sm.go('intro');
}
// À chaque image, pendant l'intro puis pendant le fondu final (le jeu est déjà lancé derrière).
function updateIntro(dt) {
  if (!introRun) return;
  // Relais (séance 68) : l'écran de l'intro n'est retiré que 2 images après l'arrivée de l'écran noir des
  // lieux, pour que celui-ci soit déjà affiché (sinon, une image sans rien devant la scène).
  if (introRun.handoff !== undefined) {
    if (--introRun.handoff <= 0) {
      introUi.hide();
      introRun = null;
    }
    return;
  }
  const started = stepIntro(introRun, dt, config.intro);
  if (started >= 0 && introLines[started].sound) audio.play(introLines[started].sound);
  const line = introRun.phase === 'line' ? introLines[introRun.i] : null;
  introUi.set(line, introRun.phase === 'line' ? introRun.i : -1, lineOpacity(introRun, config.intro), blackOpacity(introRun, config.intro));
  if (introRun.phase === 'end' && sm.is('intro')) {
    audio.setIntroRain(false);
    audio.setFrozen(false);
    sm.go('play'); // l'écran noir des lieux prend le relais, plein (places.reveal) : le retrait de l'intro ne se voit pas
    introRun.handoff = 2;
  }
}

const tip = { x: 0, y: 0 }; // bout de la Scanette sur la scène
const cardFrom = { x: 0, y: 0 };
const cardTo = { x: 0, y: 0 };
let highlighted = -1;
let pendingScan = -1; // double toucher : produit (ou objet à prendre) visé, à l'arrivée du personnage
let decorReload = false; // étincelles changées dans ⚙ : recharger le lieu après le scan en cours
let pendingList = null; // productState ou pickupState
// Ce que le héros porte (A5a) : Scanette et panier, pris au présentoir de l'accueil (core/gear.js).
const gear = createGear();
let pickupState = null; // objets à prendre, visés comme les produits posés ailleurs
let pickupReach = -1;
let shownPush = false; // le héros est montré en train de pousser
let chariotAction = ''; // 'pousser', 'lacher' ou '' (bouton d'action)
let hotesseAction = ''; // 'parler', 'echanger' ou '' (bouton d'action devant le comptoir)
let mamieAction = ''; // 'parler' ou '' (bouton d'action près de la mamie du rayon 1)
let pendingMamieTalk = false; // double toucher sur la mamie : engager la discussion dès l'arrivée à portée
let cartonAction = false; // le carton fermé est à portée (bouton « Ouvrir »)
const BLOCKED_LINE = { sans_scanette: 'sans_scanette', sans_panier: 'sans_panier', plein: 'panier_plein' };

// Action (Entrée, Espace, A, bouton) : prendre ce qui est à portée au présentoir, sinon scanner, sinon hôtesse, mamie ou chariot.
function tryScan() {
  if (!sm.is('play') || scan.active) return;
  const k = nearestProduct(pickupState, walker, config.scan);
  if (k >= 0) {
    takePickup(k);
    return;
  }
  if (carton.reachable(walker)) return; // le carton s'ouvre en maintenant le bouton (boucle de jeu)
  const i = nearestProduct(productState, walker, config.scan);
  if (i >= 0) {
    tryScanProduct(i);
    return;
  }
  if (hotesse.action(walker, gear)) {
    talkHotesse();
    return;
  }
  if (mamie.action(walker)) {
    talkMamie();
    return;
  }
  if (toggleChariot()) return;
  if (voices.typing()) {
    voices.skip();
    return;
  }
  say('rien_a_scanner') || say('aparte_vide'); // le haut-parleur d'abord, sinon le héros
}

function talkMamie() {
  pendingMamieTalk = false;
  const pt = mamie.point();
  if (pt) faceProduct(walker, pt.x, pt.z, config.scan.awayDepth);
  const res = mamie.interact(gear);
  if (!res) return;
  voices.sayDirect('mamie', res.text, { choices: res.choices, timed: false });
  marker.hide();
  hud.playerMoved();
}

function talkHotesse() {
  const pt = hotesse.point();
  if (pt) faceProduct(walker, pt.x, pt.z + 40, config.scan.awayDepth);
  const res = hotesse.interact(gear);
  if (!res) return;
  if (res.kind === 'token_offer') {
    voices.sayDirect('hotesse', res.text, {
      choices: res.choices,
      onChoice(_k, picked) {
        if (!picked?.grantToken) return;
        voices.silence();
        hotesse.exchangeForToken(gear);
        basketUi.removeObject('papier_toilette');
        basketUi.addObject('jeton');
        audio.play('decouverte');
        vibrate('fort');
        itemReveal.show('jeton', {
          isNew: true,
          reduceMotion: config.display.reduceMotion,
          flyTo: () => basketUi.targetRect('jeton'),
          onLand() {
            basketUi.bumpBasket();
            audio.play('prise');
          },
          onClose() {
            if (picked.grantReply) voices.sayDirect('hotesse', picked.grantReply);
          },
        });
      },
    });
  } else if (res.kind === 'chariot_offer') {
    voices.sayDirect('hotesse', res.text, {
      choices: res.choices,
      onChoice(_k, picked) {
        if (!picked?.grantChariot) return;
        voices.silence();
        hotesse.consumeToken(gear);
        basketUi.removeObject('jeton');
        giveChariot();
        audio.play('decouverte');
        vibrate('fort');
        itemReveal.show('chariot', {
          isNew: true,
          reduceMotion: config.display.reduceMotion,
          flyTo: () => basketUi.targetRect('chariot'),
          onLand() {
            basketUi.bumpBasket();
            audio.play('prise');
          },
          onClose() {
            if (picked.grantReply) voices.sayDirect('hotesse', picked.grantReply);
          },
        });
      },
    });
  } else {
    voices.sayDirect('hotesse', res.text);
  }
  marker.hide();
  hud.playerMoved();
}

// Carton qui s'ouvre (rayon 2, séance 113) : on maintient le bouton d'action devant lui.
const carton = createCartonWiring({
  onEffort(at) {
    audio.play('froissement');
    faceProduct(walker, at[0], at[1], config.scan.awayDepth); // le héros se tourne vers le carton
  },
  onOpen() {
    audio.play('retourne');
    vibrate('fort');
    say('carton_ouvert');
  },
  owns: (id) => !!gear[id],
});
// Bouton d'action maintenu (clavier, manette, bouton à l'écran), seulement quand le héros a la main.
const actionHeld = () => !scan.active && !heroAside() && !voices.waitingAnswer() && (input.actionHeld() || hud.actionHeld());

// Lâcher ou pousser le chariot, s'il est à côté (bouton d'action loin des produits, R, X, double toucher).
function toggleChariot() {
  const a = chariot.toggle();
  if (!a) return '';
  audio.play('prise');
  vibrate('leger');
  say(a === 'lacher' ? 'chariot_lache' : 'chariot_pris');
  return a;
}

// Scanner seulement avec une Scanette et de la place dans le panier (sinon, le haut-parleur explique).
function tryScanProduct(i) {
  pendingScan = -1;
  // Le chariot resté trop loin (plus d'un rayon d'écart) : la carte ne peut pas l'atteindre.
  if (gear.chariot && !chariot.inReach(place.exits?.items ?? [])) {
    say('chariot_loin');
    return;
  }
  const why = scanBlocked(gear, basket.cards.length, config.carry);
  if (why === 'plein') chooseCardToDrop(i);
  else if (why) say(BLOCKED_LINE[why]);
  else scanProduct(i);
}

// Panier plein (choix B de l'auteur) : on repose une carte pour faire de la place, puis on scanne ;
// ou on annule. [TEMP] La carte reposée est abandonnée.
// D'abord une fenêtre « Échanger une carte ? Oui / Non » ; oui : on choisit la carte à reposer.
// Le produit de la carte reposée prend la place du produit qu'on vient de scanner (échange).
let dropFor = -1;
let panierMode = 'consult'; // 'consult' : on regarde ; 'confirm' : la question ; 'choose' : choisir la carte
let pendingSwap = null; // { from: produit reposé, to: produit scanné }
function chooseCardToDrop(i) {
  dropFor = i;
  panierMode = 'confirm';
  sm.go('panier');
  vibrate('leger');
  confirm.ask(`Ton panier est plein. Échanger une carte contre ce produit ?`, (yes) => {
    if (!yes) {
      panierMode = 'consult';
      sm.go('play');
      say('panier_plein'); // la question d'abord ; le haut-parleur ne commente qu'un refus
      return;
    }
    panierMode = 'choose';
    basketUi.open((uid) => {
      const dropped = removeFromBasket(basket, uid);
      basketUi.remove(uid);
      basketUi.setCount(basket.cards.length);
      const target = dropFor;
      dropFor = -1;
      const swap = planSwap(dropped, place.id, target); // règle : core/world.js
      if (swap?.product) swap.spare = products.reserve(swapEntry(productState, target, swap.product, catalog.products[swap.product])); // image décodée d'avance
      if (swap) pendingSwap = swap;
      panierMode = 'consult';
      sm.go('play');
      scanProduct(target);
    });
  });
}

// Prendre une Scanette, un panier ou un objet clé : fanfare de découverte + fiche au centre de l'écran,
// puis apparition dans l'interface en bas à gauche.
function takePickup(k) {
  pendingScan = -1;
  const it = pickupState[k];
  faceProduct(walker, it.x, it.z, config.scan.awayDepth);
  if (!takeItem(gear, pickupState, k)) return;
  if (it.id === 'scanette') sprite.setHeld('scanette', true);
  basketUi.addObject(it.id);
  carton.taken(it.id);
  audio.play('decouverte');
  vibrate('fort');
  marker.hide();
  hud.playerMoved();
  itemReveal.show(it.id, {
    isNew: true,
    reduceMotion: config.display.reduceMotion,
    flyTo: () => basketUi.targetRect(it.id),
    onClose() {
      if (it.id === 'panier') basketUi.setCapacity(capacity(gear, config.carry));
      else if (it.id === 'scanette') basketUi.setScanette(true, false);
      say(`prise_${it.id}`);
    },
    onLand() {
      if (it.id === 'scanette') basketUi.bumpScanette();
      else basketUi.bumpBasket();
      audio.play('prise');
    },
  });
}

// ---------- Voix (src/game/voices.js) : haut-parleur, pensées, apartés, rencontre, tournis ----------
let endOfAisleX = Infinity;
let speakerWaves = null; // ondes sous le haut-parleur qui parle (propres au lieu affiché)
let clouds = null; // nuages origami animés dans le ciel (propres au lieu affiché)
let birds = null; // oiseaux origami animés dehors (propres au lieu affiché)
const crowCalls = createCrowCalls(); // cris de corbeaux déterministes dans les lieux avec oiseaux dehors
let storeTime = 0; // temps du magasin (figé pendant un aparté)
const HEAD_HEIGHT = 330; // hauteur de la tête du héros au-dessus de ses pieds (px du dessin)
const voices = createVoices(uiEl, {
  sm,
  audio,
  hud,
  shown,
  heroScale: heroData.scale,
  headHeight: HEAD_HEIGHT,
  vibrate: (kind) => vibrate(kind),
  place: () => place,
  stage: () => stage,
  proj: () => proj,
  walker: () => walker,
  camera: () => camera,
  speakerWaves: () => speakerWaves,
  heroBusy: () => scan.active || pendingScan >= 0 || pendingMamieTalk,
  hasScanette: () => gear.scanette,
  aisleEndX: () => endOfAisleX,
  walkTo: (pt) => walkTo(pt),
  hideMarker: () => marker.hide(),
  guardHead: () => guard.head(),
  hostessHead: () => hotesse.head(),
  mamieHead: () => mamie.head(),
});
const say = voices.say;
// La partie commence (après l'écran titre, ou l'intro passée ou non) : la scène se dévoile depuis l'écran noir
// des changements de lieu (src/game/places.js, reveal). Avec l'intro, il prend le relais de son noir.
sm.onChange((now, before) => {
  if (now === 'play' && (before === 'intro' || before === 'title' || before === 'loading')) places.reveal(before === 'intro' ? config.intro.endFade : config.places.fade);
});
// Agent de sécurité du hall (src/game/guard.js) : il barre les portiques de sortie.
const guardHeadPt = { x: 0, y: 0 };
const guard = createGuardWiring({
  ui: uiEl,
  heroHead() {
    stage.stageToClient(shown.x, shown.y - HEAD_HEIGHT * shown.scale * heroData.scale, guardHeadPt);
    return guardHeadPt;
  },
  // L'agent interpelle le héros : il s'arrête, le temps de la bulle.
  onWarn() {
    clearTarget(walker);
    say('agent_sortie');
  },
  talking: () => voices.narrator.line !== null && voices.narrator.voice === 'agent',
  // Ensuite, il force : « Stop ! », et le héros fait demi-tour de quelques pas.
  onStop() {
    clearTarget(walker);
    say('agent_stop');
  },
  back: (dx) => setPath(walker, [[walker.x + dx, walker.z]]),
});
const hotesse = createHotesseWiring();
// Mamie qui flâne dans le rayon 1 (src/game/mamie.js).
const mamie = createMamieWiring();
const heroAside = voices.heroAside;

function scanProduct(i) {
  pendingScan = -1;
  const target = productState[i];
  faceProduct(walker, target.x, target.loose ? target.z : undefined, config.scan.awayDepth); // s'arrêter, se tourner vers le produit
  marker.hide();
  startScan(scan, i);
  hud.playerMoved();
}

// Produit → plus grande taille à laquelle il est affiché (étagère : 1 ; table, chariot : scale).
function productScales() {
  const m = new Map();
  const add = (id, k) => m.set(id, Math.max(m.get(id) ?? 0, k));
  for (const pl of Object.values(PLACES)) {
    for (const it of pl.shelfProducts?.items ?? []) add(it.product, 1);
    for (const it of pl.looseProducts?.items ?? []) add(it.product, it.scale ?? 1);
  }
  return m;
}

// Le chariot remplace le panier (A8 ; point de départ de test, en attendant le comptoir de l'accueil).
function giveChariot() {
  gear.panier = false;
  gear.chariot = true;
  sprite.setHeld('panier', false);
  basketUi.removeObject('panier');
  basketUi.addObject('chariot');
  basketUi.setName('Chariot');
  basketUi.setCapacity(capacity(gear, config.carry));
  chariot.give();
}

// Prendre tout ce qui est au présentoir (Scanette, panier), sans marcher : tests et points de départ.
function equipAll() {
  for (const id of Object.keys(gear)) {
    gear[id] = true;
    if (id === 'scanette') sprite.setHeld(id, true);
    basketUi.addObject(id);
  }
  basketUi.setScanette(true);
  markTaken();
  basketUi.setCapacity(capacity(gear, config.carry));
}

// Ce que le héros porte déjà n'est plus à prendre au présentoir du lieu affiché.
function markTaken() {
  for (const it of pickupState) if (gear[it.id]) it.scanned = true;
}

// Donner une carte sans scanner (points de départ pour tester) : le produit quitte l'étagère, sans effet.
function giveCard(i) {
  const it = productState[i];
  it.scanned = true;
  products.remove(i);
  basketUi.add(addToBasket(basket, it.id, it.def, i, place.id), imageUrlOf(it.def));
}

function imageUrlOf(def) {
  return loadedImages.get(def.image).url;
}

// Événements du scan, émis par core/scan.js au fil du temps de jeu.
function onScanEvent(ev) {
  if (!ev) return;
  if (ev === 'bip' || ev === 'aspire') audio.play(ev);
  else if (ev === 'carte') {
    const it = productState[scan.index];
    it.scanned = true;
    products.remove(scan.index);
    // Échange : le produit reposé apparaît à la place de celui qu'on vient de scanner (core/world.js).
    const moved = applySwap(pendingSwap, productState, scan.index, catalog);
    if (moved >= 0) {
      if (pendingSwap.spare >= 0) products.adopt(moved, pendingSwap.spare); // produit venu d'un autre lieu
      pendingSwap = null;
      products.sync(moved);
    }
    const card = addToBasket(basket, it.id, it.def, scan.index, place.id);
    const url = imageUrlOf(it.def);
    basketUi.add(card, url);
    flyingCard.show(card, url);
    say(basket.cards.length === 1 ? 'premier_scan' : 'scan');
    if (basket.cards.length === 1) say('rencontre'); // la première rencontre attend que le héros soit libre
    vibrate('leger');
    // Points de départ et d'arrivée de la carte, calculés une fois.
    stage.stageToClient(shown.x, shown.y - HEAD_HEIGHT * shown.scale * heroData.scale, cardFrom);
    const r = basketUi.button.getBoundingClientRect();
    cardTo.x = r.left + r.width / 2;
    cardTo.y = r.top + r.height / 2;
    audio.play('carte');
  } else if (ev === 'fin') {
    flyingCard.hide();
    basketUi.setCount(basket.cards.length);
  }
}

// Bout de la Scanette (dans l'image du personnage) → scène.
function updateTip() {
  const s = shown.scale * heroData.scale;
  const [tx, ty] = heroData.scanTip[walker.away ? 'dos' : 'face'];
  tip.x = shown.x + walker.facing * (tx - heroData.anchor[0]) * s;
  tip.y = shown.y + (ty - heroData.anchor[1] + config.character.footSink) * s;
}
// ---------- Outils de mesure et points de départ (src/debug/) ----------
const measure = createMeasureTools(uiEl, {
  version: VERSION,
  sm,
  stepper,
  hud,
  camera: () => camera,
  errors: errorLog,
  place: () => place,
  places: () => PLACES,
  stage: () => stage,
  walker: () => walker,
  mask: () => mask,
  sprite: () => sprite,
  marker: () => marker,
  render: () => render(),
  resetCamera() {
    camera.ready = false;
    lastCamTime = -1;
  },
  renderLine: () => renderLine,
  placeNote: () => `${place.id}${places.lastTransitionMs() ? ` (dernier changement de lieu : ${places.lastTransitionMs()} ms dans le noir)` : ''}`,
  audioInfo() {
    const c = audio.counters();
    const top = Object.entries(c.byName).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([n, k]) => `${n} ${k}`).join(', ');
    const states = c.states.length ? ` · changements d'état : ${c.states.join(', ')}` : '';
    return `${audio.describe()} · sons joués ${c.played} · notes ${c.notes} · nœuds actifs : effets ${c.sfx}, musique ${c.music} · les plus joués : ${top || 'aucun'} · derniers sons : ${c.recent.join(', ') || 'aucun'} · horloge du son ${c.clock} s · musique : ${c.song} · sons courts préparés ${c.prepared ? 'oui' : 'non'} · sons coupés (famille pleine) ${c.cut} · reprises au geste ${c.resumed}${states}`;
  },
  gamepad: () => input?.gamepad.connected ?? false,
  isTouch: touch,
  startupProfile,
  autodiagRequested,
  rendererStats: () => renderer.stats(),
  audioCounters: () => audio.counters(),
  audioStarted: () => audio.started,
  unlockAudio: () => audio.unlock(),
  enterFullscreen: () => enterLandscape(),
  startFromTitle: () => startGame(false),
  placesBusy: () => places.busy,
  autoWalking: () => places.autoWalking,
  useExit: (id) => places.useExit(id),
  lastTransitionMs: () => places.lastTransitionMs(),
  talkHotesse: () => talkHotesse(),
  tryScan: () => tryScan(),
  isScanning: () => scan.active,
  silenceVoices: () => voices.silence(),
  takeChariot() {
    giveChariot();
  },
  dropChariot() {
    if (chariot.pushing) toggleChariot();
  },
  async prepareSession() {
    if (place.id !== accueilPlace.id) await places.jumpTo(accueilPlace.id);
    else {
      const [sx, sz] = place.spawn;
      walker.x = walker.prevX = sx;
      walker.z = walker.prevZ = sz;
      walker.vx = walker.vz = 0;
      walker.facing = 1;
      walker.away = false;
      clearTarget(walker);
    }
    equipAll();
    gear.papier_toilette = false;
    gear.jeton = false;
    for (const t of ['arrivee', 'rencontre', 'reflexion_1', 'premier_scan', 'premier_panier', 'panier', 'aparte_panier', 'chariot_cogne', 'chariot_oublie', 'bout_rayon', 'mamie_bavardage']) {
      voices.markSaid(t);
    }
    voices.skipArrival();
    voices.reset();
    camera.ready = false;
    lastCamTime = -1;
    marker.hide();
    hud.playerMoved();
    render();
  },
});
const diag = measure.diag;
const departs = createDepartTools({
  sm,
  equipAll: () => equipAll(),
  giveChariot: () => giveChariot(),
  markSaid: (t) => voices.markSaid(t),
  skipArrival: () => voices.skipArrival(),
  products: () => productState,
  capacity: () => capacity(gear, config.carry),
  giveCard,
  startCombat: () => startCombat(),
  refreshCount() {
    if (basket.cards.length) basketUi.setCount(basket.cards.length);
  },
});
const settings = createSettingsPanel(uiEl, { onClose: () => handleAction('back'), extras: { Diagnostic: measure.launcher, Départ: departs.el } });

// Qui a la main ? (core/focus.js) : une seule règle de priorité pour toutes les commandes.
function owner() {
  return focusOwner(sm.get(), {
    reveal: itemReveal.open,
    confirm: confirm.open,
    card: basketUi.detailOpen,
    name: voices.namePicker.visible,
    choice: voices.waitingAnswer(),
    scene: heroAside(),
  });
}

function handleAction(action) {
  if (measure.autodiagActive()) {
    if (action === 'back' || action === 'pause') measure.cancel();
    return;
  }
  if (action !== 'padLost') voices.acted(); // un débranchement n'est pas un geste du joueur
  const who = owner();
  const dir = action === 'up' || action === 'left' ? -1 : 1;
  switch (action) {
    case 'back':
      if (who === 'intro') skipAll(introRun);
      else if (who === 'reveal') itemReveal.close();
      else if (who === 'bench') measure.cancel();
      else if (who === 'menu') sm.back();
      else if (who === 'options') sm.back(); // vers l'écran titre ou la pause, d'où l'on vient
      else if (who === 'title') titleUi.back(); // liste des départs (mode dev)
      else if (who === 'confirm') confirm.no();
      else if (who === 'combat') combatUi.back(); // annule la Passe ; on ne fuit pas un combat
      else if (who === 'card') basketUi.closeDetail(); // d'abord la grande carte
      else if (who === 'panier' || who === 'pause') sm.go('play');
      else if (inGame(who)) sm.go('pause');
      break;
    case 'pause':
      if (who === 'bench') measure.cancel();
      else if (who === 'pause') sm.go('play');
      else if (inGame(who)) sm.go('pause');
      break;
    case 'skip': // « Passer » : les répliques jusqu'à une question, ou toute la conversation
      voices.skipAll();
      break;
    case 'options': // écran Pause › Options (les réglages des joueurs)
      if (who === 'pause') sm.go('options');
      break;
    case 'padLost': // la manette utilisée est débranchée : pause (.agents/rules/input.md)
      if (inGame(who)) sm.go('pause');
      break;
    case 'settings':
      if (!config.debug.devMode) break; // panneau des développeurs (les joueurs ont les Options)
      if (sm.is('menu')) sm.back();
      else sm.go('menu');
      break;
    case 'diagnostic':
      if (config.debug.devMode) diag.toggle(); // outil des développeurs

      break;
    case 'debugMask':
      if (config.debug.devMode) setValue('debug.showWalkMask', !config.debug.showWalkMask);
      break;
    case 'debugPerspective':
      if (config.debug.devMode) setValue('debug.showPerspective', !config.debug.showPerspective);
      break;
    case 'fullscreen':
      toggleFullscreen();
      break;
    case 'mute':
      setValue('audio.muted', !config.audio.muted);
      break;
    case 'landscape':
      enterLandscape();
      break;
    case 'up':
    case 'down':
      if (who === 'options') playerOptions.move(dir);
      else if (who === 'title') titleUi.move(dir);
      else if (who === 'pause') journal.move(dir);
      else if (who === 'name') voices.namePicker.move(dir);
      else if (who === 'panier') basketUi.move(dir);
      else if (who === 'combat') combatUi.move(dir, true);
      break;
    case 'action':
      if (who === 'intro') skipLine(introRun);
      else if (who === 'reveal') itemReveal.close();
      else if (who === 'pause') {
        // Manette (A) : le bouton mis en avant de l'écran Pause (Reprendre ou Dialogues).
        const el = document.activeElement;
        if (el?.tagName === 'BUTTON' && hud.pauseCard.contains(el)) el.click();
      } else if (who === 'options') playerOptions.press();
      else if (who === 'title') titleUi.press();
      else if (who === 'confirm') confirm.yes(); // manette : A = oui
      else if (who === 'combat') combatUi.press();
      else if (who === 'card' || who === 'panier') basketUi.press(); // la carte mise en avant (ou retourner la grande)
      else if (who === 'name') voices.namePicker.press();
      else if (who === 'choice') {
        if (voices.typing()) voices.skip();
        else voices.answerFocused();
      } else if (who === 'scene') voices.skip();
      else if (who === 'play' && voices.narrator.voice === 'mamie' && voices.narrator.line) voices.skip();
      else if (who === 'play' && voices.typing() && voices.narrator.voice !== 'narrateur') voices.skip();
      else if (who === 'play') tryScan();
      else if (who === 'erreur') places.retry(); // manette (A), Entrée : « Réessayer »
      break;
    case 'chariot':
      if (who === 'play' && !scan.active) toggleChariot();
      break;
    case 'choice1':
    case 'choice2':
      if (who === 'choice') voices.answer(action === 'choice1' ? 0 : 1);
      break;
    case 'left':
    case 'right':
      if (who === 'options') playerOptions.adjust(dir);
      else if (who === 'title') titleUi.move(dir);
      else if (who === 'confirm') confirm.focus(action === 'right');
      else if (who === 'combat') combatUi.move(dir);
      else if (who === 'card' || who === 'panier') basketUi.switchTab();
      else if (who === 'name') voices.namePicker.move(dir);
      else if (who === 'choice') {
        voices.focusChoice(action === 'left' ? 0 : 1);
      }
      break;
    case 'shoulderLeft': // gâchettes de la manette : gauche / droite, sauf en combat où elles changent de cible (16/12)
    case 'shoulderRight':
      if (who === 'combat') combatUi.target();
      else handleAction(action === 'shoulderLeft' ? 'left' : 'right');
      break;
    case 'target': // Tab en combat
      if (who === 'combat') combatUi.target();
      break;
    case 'panier':
      if (sm.is('panier')) sm.go('play');
      // Pas de Panier pendant un aparté ou une conversation (rien ne les interrompt).
      else if (heroFree(who) && !scan.active && (gear.panier || gear.chariot)) sm.go('panier');
      break;
  }
}

// Plein écran et paysage (téléphone) : seulement après un geste du joueur ; le verrouillage de
// l'orientation n'est possible qu'en plein écran (Chrome Android) ; refus ignorés sans bruit.
function enterLandscape() {
  const lock = () => {
    if (touch) screen.orientation?.lock?.('landscape')?.catch?.(() => {});
  };
  if (document.fullscreenElement) lock();
  else {
    const p = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
    p?.then?.(lock)?.catch?.((err) => logError(`plein écran refusé : ${err?.message ?? err}`));
  }
}

// Option « Plein écran » : automatique (téléphone oui, PC non), oui ou non.
function wantsFullscreen() {
  const m = config.display.fullscreenMode;
  return m === 'oui' || (m === 'auto' && touch);
}

function exitFullscreen() {
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  if (fsEl) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
}

function toggleFullscreen() {
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  if (fsEl) {
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    return;
  }
  const root = document.documentElement;
  (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root, { navigationUI: 'hide' })
    ?.then?.(() => screen.orientation?.lock?.('landscape'))
    ?.catch?.(() => {});
}

let combatUnder = false; // combat laissé ouvert sous le menu des développeurs
sm.onChange((now, before) => {
  // Hors du jeu (Panier, menus), le héros ne prend pas la parole : un moment important attend le retour.
  if (now !== 'play') voices.leftGame();
  if (now === 'pause') journal.prepare(voices.narrator.log);
  hud.setPaused(now === 'pause');
  audio.setState(now);
  if (now === 'menu') settings.open();
  if (before === 'menu') settings.close();
  if (now === 'title') titleUi.show();
  if (now === 'options') playerOptions.open();
  if (before === 'options') playerOptions.close();
  if (now === 'panier' && panierMode === 'consult') {
    basketUi.open();
    say('panier');
  }
  if (before === 'panier') {
    if (confirm.open) confirm.no(); // Échap pendant la question : non
    panierMode = 'consult';
  }
  if (now === 'play' && before === 'pause') say('reprise');
  if (now === 'play' && before === 'panier') say('aparte_panier');
  if (now === 'bench') voices.reset(); // les mesures se font sans voix ni mise en scène
  if (before === 'panier') basketUi.close();
  // Le menu des développeurs s'ouvre par-dessus le combat (séance 122) : le combat reste dessous, sauf si on part ailleurs.
  if (before === 'combat' && now === 'menu') combatUnder = true;
  else if ((before === 'combat' || (before === 'menu' && combatUnder)) && now !== 'combat') {
    combatUnder = false;
    combatUi.close();
    combatCam = null;
  }
  // Pas de touche « collée » après pause/menu/panier ; mais on garde la direction tenue pendant un changement de lieu pour ne pas couper la marche.
  if (before === 'play' && now !== 'transition') input?.clear();
  if (now === 'play' || now === 'bench') stepper.reset();
});

// Un point de l'écran touché ou cliqué → un point du sol à atteindre (fonction de core/).
function onTarget(cx, cy) {
  dragPending = false;
  if (!sm.is('play') || measure.autodiagActive()) return;
  voices.acted();
  if (scan.active || itemReveal.open || voices.waitingAnswer()) return; // pendant un scan, une fiche ou un choix, le héros ne se déplace pas
  if (guard.holding() || places.autoWalking) return; // l'agent parle ou le héros traverse un bord : il ne change pas de cible
  if (heroAside()) {
    voices.skip(); // toucher : la réplique passe
    return;
  }
  pendingScan = -1;
  pendingMamieTalk = false;
  stage.clientToStage(cx, cy, tmpStage);
  tmpWorld.x = stageToWorldX(proj, tmpStage.x);
  tmpWorld.z = stageToWorldZ(proj, tmpStage.y);
  walkTo(tmpWorld);
}

// Doigt qui glisse en restant appuyé : on retient seulement le dernier point ; le chemin est calculé
// au plus une fois par image (dans la boucle), et non à chaque mouvement du doigt.
let pathCount = 0; // chemins calculés (pour les tests)
let dragPending = false;
let dragX = 0;
let dragY = 0;
function onDrag(cx, cy) {
  dragPending = true;
  dragX = cx;
  dragY = cy;
}

function walkTo(target) {
  // Toucher une ouverture : aller jusqu'à son passage (core/places.js).
  const pass = exitTarget(place.exits?.items ?? [], target.x, target.z);
  if (pass) [target.x, target.z] = pass;
  clampToBounds(mask, target);
  // Chemin qui contourne les objets si la ligne droite est bloquée.
  pathCount++;
  const path = findPath(mask, walker.x, walker.z, target.x, target.z);
  setPath(walker, path);
  const [gx, gz] = path[path.length - 1];
  marker.showAt(worldToStageX(proj, gx), worldToStageY(proj, gz));
}

// Double toucher (ou double clic) sur un produit : le personnage va se placer et le scanne à
// l'arrivée (logique dans core/scan.js). Ailleurs : rien de plus que « aller là ».
function onDoubleTap(cx, cy) {
  if (!sm.is('play') || measure.autodiagActive() || scan.active || itemReveal.open || voices.waitingAnswer() || heroAside() || guard.holding()) return;
  stage.clientToStage(cx, cy, tmpStage);
  const wx = stageToWorldX(proj, tmpStage.x);
  const margin = config.input.doubleTapMargin;
  // Le chariot, s'il est à portée : le lâcher ou le pousser (choix 1A de l'auteur, séance 75).
  if (chariot.hit(tmpStage.x, tmpStage.y, margin) && chariot.action()) {
    clearTarget(walker); // le premier toucher ne l'envoie pas marcher dans le chariot
    toggleChariot();
    return;
  }
  // L'hôtesse d'accueil : lui parler ou échanger le rouleau (ou s'avancer jusqu'au comptoir).
  if (hotesse.hit(tmpStage.x, tmpStage.y, margin)) {
    if (hotesse.action(walker, gear)) {
      clearTarget(walker);
      talkHotesse();
    } else {
      const pt = hotesse.point();
      if (pt) walkTo({ x: pt.x, z: pt.z });
    }
    return;
  }
  // D'abord le présentoir de l'accueil (si l'on touche une Scanette ou un panier pas encore pris),
  // puis les produits à scanner (ne jamais gêner le scan quand la mamie passe devant un rayon).
  let list = pickupState;
  let i = pickTapped(pickupState, tmpStage.x, tmpStage.y, wx, margin, config.scan);
  if (i < 0) {
    list = productState;
    i = pickTapped(productState, tmpStage.x, tmpStage.y, wx, margin, config.scan);
  }
  if (i >= 0) {
    if (inReach(list, i, walker, config.scan)) {
      arrive(list, i);
      return;
    }
    walkTo(approachPoint(list[i], walker, config.scan, tmpWorld));
    pendingScan = i;
    pendingList = list;
    return;
  }
  // La mamie du rayon 1 (hors produit visé) : lui parler directement (ou s'approcher d'elle puis engager la discussion).
  if (mamie.hit(tmpStage.x, tmpStage.y, margin)) {
    pendingScan = -1;
    if (mamie.action(walker)) {
      clearTarget(walker);
      talkMamie();
    } else {
      const pt = mamie.approachPoint(walker);
      if (pt) {
        walkTo(pt);
        pendingMamieTalk = true;
      }
    }
    return;
  }
}

// Pendant l'approche d'un double toucher : scanner à l'arrivée, annuler si le joueur reprend la main.
function stepPendingScan() {
  if (pendingScan < 0) return;
  const r = approachStep(pendingList, pendingScan, walker, intent.moveX !== 0 || intent.moveZ !== 0, config.scan);
  if (r === 'scan') arrive(pendingList, pendingScan);
  else if (r === 'cancel') pendingScan = -1;
}

// Pendant l'approche d'un double toucher sur la mamie : engager la discussion dès l'arrivée à portée.
function stepPendingMamieTalk() {
  if (!pendingMamieTalk) return;
  if (intent.moveX !== 0 || intent.moveZ !== 0) {
    pendingMamieTalk = false;
    return;
  }
  if (mamie.action(walker)) {
    clearTarget(walker);
    talkMamie();
  } else if (!walker.hasTarget && !walker.moving) {
    pendingMamieTalk = false;
  }
}

// Arrivé devant ce qu'on visait : le prendre (présentoir) ou le scanner (produit).
function arrive(list, i) {
  if (list === pickupState) takePickup(i);
  else tryScanProduct(i);
}

function layout() {
  if (!stage) return;
  stage.layout(config.camera.zoom);
  const v = stage.view;
  const engine = renderer ? `PixiJS ${renderer.isWebGL ? 'WebGL' : 'Canvas'}` : 'PixiJS';
  renderLine = `${engine} · zoom ${config.camera.zoom} · scène ×${v.scale.toFixed(3)} · visible ${Math.round(v.viewW)}×${Math.round(v.viewH)} · images ×${assetStats.rasterScale.toFixed(2)} (densité ${window.devicePixelRatio} plafonnée à ${quality().pixelRatio}) · profil ${config.display.profile}`;
  if (combatCam) {
    frameCombat(); // la fenêtre a changé : on recadre les deux combattants, sans glisser
    combatCam.t = combatCam.dur;
  }
  if (renderer && !places?.busy && !sm.is('loading')) render();
  if (combatCam) combatUi.relayout();
}

const camera = createCamera();
let lastCamTime = -1;

// Une image d'animation du personnage demande un son ou un effet (un pas : bruit + poussière).
let heroHidden = false; // studio : la mamie est montrée à la place du héros
function onFrameEvent(sound, effect) {
  if (heroHidden) return; // studio : la mamie est montrée à sa place, le héros (caché) ne fait ni pas ni poussière
  if (sound) audio.play(sound);
  if (effect === 'poussiere') dust.spawn(shown.x, shown.y, walker.facing, shown.scale * heroData.scale, shown.level, shown.time);
}

// Salle de test : la mamie à la place du héros (barre du studio), tournée comme lui ; sur le tapis, elle marche à sa
// propre vitesse (config.mamie.maxSpeed, ralentie comme le héros) ; sinon ses jambes suivent la distance du héros.
function studioMamiePose(heroDist) {
  const on = treadmill.mamie;
  if (on !== heroHidden) {
    heroHidden = on;
    sprite.root.visible = !on;
    sprite.setShadowVisible(!on);
  }
  if (!on) return null;
  if (treadmill.active) {
    const slow = treadmill.slow ? TREADMILL_SLOW_FACTOR : 1;
    return { dir: walker.dir, walking: !treadmill.paused, dist: treadmill.paused ? 0 : config.mamie.maxSpeed * slow * stepper.step };
  }
  return { dir: walker.dir, walking: walker.moving, dist: walker.distance - heroDist };
}

// Combat dans le lieu (choix 2A) : déplacement affiché du héros pendant son geste, vers la Cliente (attaque) ou à
// l'opposé (parade), en pixels de la scène.
function heroStep(scale) {
  const f = combatCam ? gestureAmount(heroGesture) : 0;
  if (!f) return [0, 0];
  const { hero, foe } = { hero: combatCam.hero, foe: combatCam.foe };
  const dx = worldToStageX(proj, foe[0]) - worldToStageX(proj, hero[0]);
  const dy = worldToStageY(proj, foe[1]) - worldToStageY(proj, hero[1]);
  const len = Math.hypot(dx, dy) || 1;
  const d = f * scale * (f > 0 ? config.combat.lunge : config.combat.stepBack);
  return [(dx / len) * d, (dy / len) * d];
}
function render() {
  const a = stepper.alpha;
  const [x, z] = heroRunAt(walker.prevX + (walker.x - walker.prevX) * a, walker.prevZ + (walker.z - walker.prevZ) * a);
  const time = stepper.time + a * stepper.step; // temps de jeu lissé, figé en pause
  shown.x = worldToStageX(proj, x);
  shown.y = worldToStageY(proj, z);
  shown.scale = scaleAt(proj, z);
  shown.level = actorLevel(depthRefs, z, chariot.heroNearer(z, a));
  shown.time = time;
  const emotion = voices.emotion(walker.moving);
  const [gx, gy] = heroStep(shown.scale); // combat : le héros s'élance vers elle ou recule (sa position affichée seulement)
  const running = !!combatCam && goingForward(heroRun); // il court vers elle : ses jambes bougent (4A)
  sprite.render(shown.x + gx, shown.y + gy, shown.scale, walker.facing, walker.away, walker.moving || running, time, walker.distance + heroRun.p * 600, scan.active, emotion, walker.dir);
  sprite.setLevel(shown.level);
  guard.render(a, time, voices.typing() && voices.narrator.voice === 'agent', config.display.reduceMotion);
  chariot.render(a, depthRefs, z);
  mamie.render(a, depthRefs, z);
  carton.render(time);
  hud.setSkip(voices.canSkip() && !sm.is('pause') && !sm.is('menu'));
  // Le héros pousse : ses deux bras tendus vers la poignée, la Scanette rangée (sauf pendant un scan).
  const pushing = chariot.pushing && !scan.active;
  if (pushing !== shownPush) {
    shownPush = pushing;
    sprite.setHeld('chariot', pushing);
    if (gear.scanette) sprite.setHeld('scanette', !pushing);
  }
  dust.update(time);
  // Scanner : produit à portée mis en évidence, effets du scan, carte qui file dans le Panier.
  // Au présentoir, ce qu'on peut prendre passe avant les produits.
  const free = sm.is('play') && !scan.active && !heroAside(); // pendant une conversation : ni repère ni bouton « Scanner »
  const pk = free ? nearestProduct(pickupState, walker, config.scan) : -1;
  const co = free && pk < 0 && carton.reachable(walker); // le carton fermé, à ouvrir (bouton maintenu)
  const reach = free && pk < 0 && !co ? nearestProduct(productState, walker, config.scan) : -1;
  const asideP = voices.asideP;
  if (asideP === 0) storeTime = time; // pendant un aparté, le temps du magasin est figé
  hotesse.render(storeTime, voices.typing() && voices.narrator.voice === 'hotesse', config.display.reduceMotion);
  if (pk >= 0) products.markAt(1000 + pk, pickupState[pk].x, pickupState[pk].y - pickupState[pk].h, storeTime);
  else products.setMarker(reach, storeTime);
  // Rien à prendre ni à scanner : hôtesse d'accueil, mamie du rayon 1, sinon lâcher ou pousser le chariot.
  const ha = free && pk < 0 && !co && reach < 0 ? hotesse.action(walker, gear) : '';
  const ma = free && pk < 0 && !co && reach < 0 && !ha ? mamie.action(walker) : '';
  const ca = free && pk < 0 && !co && reach < 0 && !ha && !ma ? chariot.action() : '';
  hud.setHold(co ? carton.progress() : 0);
  if (reach !== highlighted || pk !== pickupReach || co !== cartonAction || ha !== hotesseAction || ma !== mamieAction || ca !== chariotAction) {
    hotesseAction = ha;
    mamieAction = ma;
    chariotAction = ca;
    cartonAction = co;
    hud.setAction(pk >= 0 ? 'prendre' : co ? 'ouvrir' : reach >= 0 ? 'scanner' : ha || ma || ca);
    highlighted = reach;
    pickupReach = pk;
  }
  // Étincelles changées dans ⚙ (séance 114) : le lieu est reconstruit dès que le scan est fini.
  if (decorReload && !scan.active && stage) {
    decorReload = false;
    queueMicrotask(() => places.reload()); // après cette image (la vue actuelle sert encore jusqu'à la fin)
  }
  updateTip();
  const progress = scanProgress(scan, config.scan);
  products.update(scan, progress, tip, time);
  if (scan.phase === 'card') flyingCard.update(progress, cardFrom, cardTo, config.display.reduceMotion);
  // La caméra suit le milieu du corps du personnage.
  const v = stage.view;
  const camDt = lastCamTime < 0 ? 0 : Math.min(0.1, time - lastCamTime);
  lastCamTime = time;
  if (combatCam) {
    camera.x = glide(combatCam.from, combatCam.to, combatCam.t, combatCam.dur); // combat dans le lieu : cadre les deux
  } else if (voices.inScene() && asideP === 0) {
    // Conversation, avant la mise en scène : la caméra ne bouge plus, le héros s'avance au milieu de l'image.
  } else if (asideP > 0) {
    // Aparté : la caméra se centre sur le héros (le zoom resserre l'image autour de lui).
    const k = 1 - Math.exp(-12 * camDt);
    const gx = Math.min(Math.max(0, place.size[0] - v.viewW), Math.max(0, shown.x - v.viewW / 2));
    const gy = Math.min(Math.max(0, place.size[1] - v.viewH), Math.max(0, shown.y - 170 * shown.scale - v.viewH * 0.5));
    camera.x += (gx - camera.x) * k;
    camera.y += (gy - camera.y) * k;
  } else updateCamera(camera, config.camera, shown.x, shown.y - 140 * shown.scale, walker.facing, v.viewW, v.viewH, place.size[0], place.size[1], camDt);
  stage.setCamera(camera.x, camera.y);
  clouds?.update(storeTime, config.display.reduceMotion);
  birds?.update(storeTime, config.display.reduceMotion, stage.parallaxOffset(birds.layer));
  if (fgLayers.length && !sm.is('bench')) {
    for (const fg of fgLayers) {
      const target = behindFactor(shown.x, shown.y, shown.scale, fg.occluders, stage.parallaxOffset(fg.id));
      fg.amount = stepFade(fg.amount, target, 10, camDt, config.display.reduceMotion);
      stage.setLayerOpacity(
        fg.id,
        foregroundOpacity(getValue(fg.opacityKey), config.display.behindPlantsOpacity, fg.amount),
      );
    }
  }
  if (props) {
    for (const p of props) {
      if (!p.fadeZ) continue;
      const [z0, z1] = p.fadeZ;
      const raw = Math.max(0, Math.min(1, (z - z0) / Math.max(1, z1 - z0)));
      const smooth = raw * raw * (3 - 2 * raw);
      const op = Math.round(smooth * p.maxOpacity * 200) / 200;
      p.setOpacity(op);
    }
  }
  if (!walker.hasTarget) marker.hide();
  marker.update(time, config.display.reduceMotion);
  if (config.debug.showWalkMask) {
    debugMask?.setHero(shown.x, shown.y, config.walk.footRadiusX * shown.scale, config.walk.footRadiusZ * shown.scale * proj.k);
  }
  renderer.render();
}

let last = -1;
function frame(now) {
  requestAnimationFrame(frame);
  const t0 = performance.now();
  const dt = last < 0 ? 0 : now - last;
  last = now;
  input.pollDevices();
  audio.update();
  if (places.busy) {
    places.update(Math.min(dt / 1000, 0.1)); // changement de lieu : seul le fondu avance, rien ne bouge
    measure.onTransitionFrame(dt);
    return;
  }
  if (!places.ready) return;
  const auto = measure.autodiagActive();
  const playing = sm.is('play') && !itemReveal.open;
  if (playing) {
    if (dragPending && !auto) onTarget(dragX, dragY);
    const n = stepper.advance((dt / 1000) * treadmill.timeScale); // studio : ralenti ou arrêt sur image
    for (let i = 0; i < n; i++) {
      if (auto) {
        intent.moveX = 0;
        intent.moveZ = 0;
        measure.stepAutodiag(stepper.step);
        if (places.busy || !sm.is('play')) break;
      } else {
        input.read(intent);
      }
      if (scan.active || heroAside() || voices.waitingAnswer()) {
        // Pendant un scan, un aparté ou un choix Oui/Non, le personnage ne bouge pas,
        // sauf la marche d'une conversation (il s'avance tout seul).
        intent.moveX = 0;
        intent.moveZ = 0;
        if (!voices.walking()) clearTarget(walker);
      }
      if (guard.holding()) {
        // L'agent parle, ou repousse le héros : les commandes attendent.
        intent.moveX = 0;
        intent.moveZ = 0;
      }
      places.stepEdge(intent, stepper.step);
      if (places.busy) break;
      const heroDist = walker.distance;
      if (treadmill.active) {
        stepTreadmill(walker, intent, config.walk, treadmill, stepper.step);
      } else {
        stepWalker(walker, intent, mask, chariot.walk(treadmillWalkConfig(config.walk, treadmill.slow)), stepper.step, scaleAt(proj, walker.z));
        mamie.pushHero(walker); // le héros ne traverse pas la mamie : il la contourne (choix 2B, séance 108)
      }
      chariot.step(mask, stepper.step); // le chariot poussé bute contre le décor, puis suit le héros
      carton.step(walker, !auto && actionHeld(), stepper.step); // le carton s'ouvre en maintenant le bouton d'action
      guard.step(walker, intent, stepper.step);
      const mamieTalking = voices.narrator.line !== null && voices.narrator.voice === 'mamie';
      if (voices.asideP === 0) mamie.step(walker, stepper.step, studioMamiePose(heroDist), mamieTalking); // figée pendant un aparté, comme le temps du magasin
      stepPendingScan();
      stepPendingMamieTalk();
      onScanEvent(stepScan(scan, stepper.step, config.scan));
    }
    if (sm.is('play') && !places.busy) {
      if (walker.moving) hud.playerMoved();
      places.revealStep(Math.min(dt / 1000, 0.1));
      if (!auto) places.watchExits();
      const sec = Math.min(dt / 1000, 0.1);
      updateIntro(sec); // fondu final de l'intro, s'il est en cours
      if (!auto) voices.watch(sec);
      voices.update(sec);
      voices.updateAside(sec);
      if (birds && voices.asideP === 0 && stepCrowCalls(crowCalls, sec)) audio.play('corbeau');
      render();
      voices.updateStars();
      if (auto) measure.onPlayFrame(dt, performance.now() - t0);
    }
  } else if (sm.is('play') && itemReveal.open) {
    // Sous la fiche « Nouvel objet », le monde, les voix et les corbeaux restent figés.
    stepper.reset();
  } else if (sm.is('intro')) {
    updateIntro(Math.min(dt / 1000, 0.1));
  } else if (sm.is('combat')) {
    const sec = Math.min(dt / 1000, 0.1);
    if (combatCam) {
      // Combat dans le lieu : le décor vit (le héros se retourne en papier et cligne des yeux, les oiseaux volent),
      // la caméra glisse jusqu'aux deux combattants ; personne ne marche (aucun pas de logique n'est joué).
      places.revealStep(sec); // un combat lancé dès l'arrivée (départ « combat ») : le lieu apparaît quand même
      stepper.advance(sec);
      combatCam.t = Math.min(combatCam.dur, combatCam.t + sec);
      stepGesture(heroGesture, sec);
      stepWalk(heroRun, sec);
      render();
    }
    combatUi.update(sec); // défilement des événements du combat (la scène reste figée)
  } else if (sm.is('panier')) {
    voices.update(Math.min(dt / 1000, 0.1));
    if (auto) measure.stepAutodiagOverlay(Math.min(dt / 1000, 0.1));
  } else if (sm.is('bench')) {
    measure.frame(dt, t0); // banc d'essai ou test rapide : le parcours remplace les commandes du joueur
  }
  // Sous un menu ou en pause, la scène n'est pas redessinée.
  diag.frame(dt, performance.now() - t0, playing);
}

async function start() {
  renderer = await createRenderer(gameEl, {
    maxPixelRatio: quality().pixelRatio,
    onContextLost: () => logError('contexte WebGL perdu'),
    onContextRestored: () => {
      if (stage) render();
    },
  });
  setMaxTextureSize(renderer.maxTextureSize);

  // ---------- Lieux (src/game/places.js) : charger, afficher, quitter, changer de lieu ----------
  places = createPlaces(uiEl, renderer, {
    places: PLACES,
    base: BASE,
    sm,
    world,
    catalog,
    getValue,
    commonImages: () => loadedImages,
    actors: () => [marker, dust, sprite, chariot],
    walker: () => walker,
    // On ne quitte un lieu que héros libre : ni scan, ni aparté, ni approche ni choix en cours.
    canLeave: () => !scan.active && !heroAside() && pendingScan < 0 && !pendingMamieTalk && !voices.waitingAnswer(),
    isScanning: () => scan.active,
    // Un lieu vient d'être construit : le jeu s'y branche.
    onLoaded({ place: pl, proj: pr, mask: mk, here, view }) {
      place = pl;
      proj = pr;
      mask = mk;
      endOfAisleX = place.aisleEndX ?? Infinity; // le narrateur remarque le bout du rayon (donnée du lieu)
      productState = here.products;
      pickupState = here.pickups;
      markTaken();
      guard.attach(place, view, proj);
      hotesse.attach(place, view);
      mamie.attach(place, view, proj, mask, walker);
      treadmill.setVisible(!!place.treadmill);
      chariot.attach(proj);
      carton.attach(place, view, here);
      ({ stage, props, depthRefs, products, speakerWaves, debugMask, debugPerspective, clouds, birds } = view);
      fgLayers = place.layers
        .filter((l) => l.occluders?.length)
        .map((l) => ({
          id: l.id,
          occluders: l.occluders,
          opacityKey: l.opacity ?? 'display.hallForegroundOpacity',
          amount: 0,
        }));
      highlighted = -2; // le bouton d'action est recalculé
      pickupReach = -2;
      hotesseAction = '';
      mamieAction = '';
      chariotAction = '';
      cartonAction = false;
      pendingScan = -1;
      pendingMamieTalk = false;
      camera.ready = false;
      lastCamTime = -1;
      layout();
    },
    onLeaving() {
      pendingMamieTalk = false;
      if (voices.narrator.voice === 'mamie') voices.silence();
      marker.hide(true);
      fgLayers = [];
      clouds = null;
      birds = null;
      stage = null;
    },
    // Le héros vient d'être posé dans le nouveau lieu (une annonce en cours change de haut-parleur).
    onArrived() {
      mamie.arrived(walker); // évite qu'elle soit collée à la porte d'arrivée (accueil ou rayon 2)
      chariot.arrived(); // poussé, le chariot arrive avec le héros
      voices.arrivedInPlace();
      resetCrowCalls(crowCalls);
    },
    onTransitionStart() {
      if (config.audio.rustle) audio.play('froissement');
    },
    logError,
    onLoadFailed: () => say('lieu_inaccessible'),
    render: () => render(),
  });

  const nearestZ = Math.min(...place.walkMask.area.map((pt) => pt[1]));
  const frontScale = Math.min(1.25, Math.max(1, scaleAt(createProjection(place.projection, config.scene), nearestZ)));
  const rasterScale = computeRasterScale(place.viewHeight ?? place.size[1], config.camera.zoom, quality().pixelRatio);
  // Images communes à tous les lieux.
  loadedImages = await loadImages([
    // Le personnage est un peu plus grand tout devant : on prépare ses images à sa taille maximale.
    ...characterImageEntries(heroData, rasterScale * frontScale).map((e) => ({ ...e, url: BASE + e.url })),
    { id: BASE + DUST_IMAGE, url: BASE + DUST_IMAGE, w: DUST_SIZE[0], h: DUST_SIZE[1], scale: rasterScale * heroData.scale * config.character.dustSize },
    // Le chariot (A8), planche 8 vues (1216×608), préparée au chargement.
    { id: BASE + CHARIOT_IMAGE, url: BASE + CHARIOT_IMAGE, w: CHARIOT_SIZE[0], h: CHARIOT_SIZE[1], scale: rasterScale * frontScale },
    // Produits à scanner (préparés à leur plus grande taille d'affichage).
    ...[...productScales()].map(([id, k]) => {
      const def = catalog.products[id];
      return { id: def.image, url: BASE + def.image, w: def.size[0], h: def.size[1], scale: rasterScale * k };
    }),
  ]);
  walker = createWalker(place.spawn[0], place.spawn[1]);
  marker = createTargetMarker(places.backstage);
  dust = createDust(places.backstage, loadedImages.get(BASE + DUST_IMAGE), DUST_ANCHOR, config.character, config.display);
  sprite = createCharacterSprite(heroData, loadedImages, places.backstage, config.character, config.display, onFrameEvent, { isWebGL: renderer.isWebGL });
  chariot = createChariotWiring({ walker: () => walker, place: () => place.id, onTurn: () => audio.play('grince'), onBumps: () => say('chariot_cogne'), onForgot: () => say('chariot_oublie') }, loadedImages.get(BASE + CHARIOT_IMAGE), places.backstage, { isWebGL: renderer.isWebGL });
  await places.load(place.id);
  input = createInput({
    surface: gameEl,
    ui: uiEl,
    settings: config.input,
    onAction: handleAction,
    onTarget,
    onDoubleTap,
    onDrag,
    device: touch ? 'touch' : 'keys',
    onDevice(kind) {
      hud.setDevice(kind);
      itemReveal.setDevice(kind);
    },
    canSkip: () => voices.canSkip(),
    tabTarget: () => owner() === 'combat',
  });

  onConfigChange((key, value) => {
    if (key === 'camera.zoom') layout();
    // Étincelles des vrais produits (séance 114) : le lieu est reconstruit (elles sont préparées au chargement).
    // Pendant un scan, le rechargement attend la fin du scan (boucle de jeu : decorReload).
    if ((key === 'decor.sparks' || key === 'decor.sparkShape') && place.shelfProducts?.aura) decorReload = true;
    if (key === 'debug.showWalkMask') {
      debugMask?.setVisible(value);
      if (value && stage) render();
      else if (stage) renderer.render();
    }
    if (key === 'debug.showPerspective') {
      debugPerspective?.setVisible(value);
      if (stage) renderer.render();
    }
    if (key === 'loop.stepHz') stepper.setRate(value);
    if (key === 'display.foregroundOpacity' || key === 'display.hallForegroundOpacity') {
      stage?.applyOpacity();
      if (stage) render();
    }
    if (key === 'display.behindPlantsOpacity' && stage) render();
    if (key === 'display.fullscreenMode') {
      // Le choix se fait d'un geste (dans le panneau) : on peut entrer en plein écran tout de suite.
      if (value === 'oui') enterLandscape();
      else if (value === 'non') exitFullscreen();
    }
    if (key === 'display.crt' || key === 'display.crtStrength') applyCrt();
    if (key.startsWith('access.') || key === 'display.narratorAlpha' || key === 'display.menuAlpha' || key === 'display.reduceMotion') applyAccess();
    if (key === 'scene.depthScale') debugPerspective?.refresh();
    if ((key === 'walk.footRadiusX' || key === 'walk.footRadiusZ' || key === 'scene.depthScale') && mask && proj) {
      updateMaskFootprint(mask, { rx: config.walk.footRadiusX, rz: config.walk.footRadiusZ, scaleAt: (z) => scaleAt(proj, z) });
      debugMask?.refresh(mask);
      if (stage) render();
    }
    if ((key.startsWith('character.') || key === 'scene.depthScale' || key.startsWith('camera.')) && stage) render();
    if (key === 'narrator.screenFx' || key === 'display.reduceMotion') voices.applyScreenFx();
    if (key.startsWith('player.')) voices.applyPlayerName();
    if (key.startsWith('audio.')) audio.applyVolumes();
    if (key === 'audio.muted') hud.setMuted(value);
    if (key === 'carry.panier' || key === 'carry.chariot') basketUi.setCapacity(capacity(gear, config.carry));
    if (key === 'narrator.enabled' && !value) voices.silence();
    if (key === 'narrator.asides' && !value) voices.silence(true);
  });
  window.addEventListener('resize', layout);
  window.visualViewport?.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && sm.is('play')) sm.go('pause');
    if (document.hidden) measure.interrupted();
    audio.setHidden(document.hidden);
  });
  // Le son ne peut démarrer qu'après un premier geste du joueur.
  const unlock = () => audio.unlock();
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);

  layout();
  render();
  hud.ready();
  sm.go('title');
  if (autodiagRequested) {
    titleUi.hide();
    sm.go('play');
    if (autodiagRequested.mode === 'court') measure.startAutodiag('court');
    else measure.showAutodiagReady(autodiagRequested.profile);
  } else {
    const depart = departs.requested();
    if (depart) {
      titleUi.hide();
      departs.apply(depart);
    }
  }
  requestAnimationFrame(frame);

  // Accès en lecture pour les tests automatiques et le débogage.
  window.paperCart = {
    version: VERSION,
    state: () => sm.get(),
    time: () => stepper.time,
    guard: () => guard.info(),
    hotesse: () => hotesse.info(),
    mamie: () => mamie.info(),
    chariot: () => chariot.info(),
    carton: () => carton.info(),
    combat: () => combatUi.info(),
    startCombat: () => startCombat(),
    heroGesture: () => ({ ...heroGesture }), // tests : le geste du héros pendant le combat ({ kind, t })
    heroRun: () => heroRun.p, // tests : où en est sa course vers elle (0 : à sa place, 1 : devant elle ; choix 4A)
    chariotToggle: () => chariot.toggle(), // tests : lâcher ou reprendre le chariot (s'il est à côté)
    hero: () => ({ x: walker.x, z: walker.z, facing: walker.facing, away: walker.away, dir: walker.dir, hasTarget: walker.hasTarget, distance: walker.distance }),
    // Scanner : produit à portée, scan en cours, cartes du Panier.
    scanState: () => ({ reach: highlighted, pickup: pickupReach, active: scan.active, phase: scan.phase, cards: basket.cards.map((c) => c.name), gear: { ...gear } }),
    // Tests automatiques : le héros prend tout au présentoir (Scanette et panier), sans s'y rendre.
    // Tests : un moment « once » considéré comme déjà dit (ex. la première rencontre, pour les tests du scanner).
    markSaid: (trigger) => voices.markSaid(trigger),
    flips: () => flips,
    place: () => place.id,
    useExit: (id, unloadFirst = false) => places.useExit(id, unloadFirst),
    lastTransitionMs: () => places.lastTransitionMs(),
    paths: () => pathCount,
    reloadPlace: () => places.reload(),
    journal: () => voices.narrator.log.map((e) => `${e.voice}: ${e.text}`),
    equip: () => equipAll(),
    // Tests automatiques : quitter l'écran titre comme si l'on touchait « Commencer » (sans plein écran).
    startGame: () => startGame(false),
    narrator: () => voices.info(),
    products: () => productState.map((it) => ({ id: it.id, x: it.x, scanned: it.scanned })),
    // Niveaux d'affichage : personnage et objets (pour vérifier qui passe devant qui).
    levels: () => ({ hero: sprite.level(), ...Object.fromEntries(props.map((p) => [p.id, p.level()])) }),
    // État lecture seule de la scène PixiJS (pour tests E2E et diagnostics).
    scene: () => {
      const layerOpacities = {};
      const parallaxOffsets = {};
      if (stage) {
        for (const id of Object.keys(stage.layers)) {
          layerOpacities[id] = stage.layerOpacity(id);
          parallaxOffsets[id] = stage.parallaxOffset(id);
        }
      }
      return {
        ...renderer.stats(),
        hasStage: Boolean(stage),
        layers: stage ? Object.keys(stage.layers) : [],
        layerOpacities,
        parallaxOffsets,
        ambientCount: (clouds?.count ?? 0) + (birds?.count ?? 0),
        hero: sprite ? { ...sprite.info(), bounds: stage ? sprite.boundsClient(stage) : null } : null,
        chariot: chariot ? { visible: chariot.visible(), bounds: stage ? chariot.boundsClient(stage) : null } : null,
        dustActive: dust ? dust.activeCount() : 0,
        products: products && stage ? products.info(stage) : { markerVisible: false, auras: [], items: [] },
      };
    },
    worldToClient(x, z) {
      return stage.stageToClient(worldToStageX(proj, x), worldToStageY(proj, z), { x: 0, y: 0 });
    },
    report: () => diag.report(),
    camera: () => ({ x: camera.x, y: camera.y, viewW: stage.view.viewW }),
    // Banc d'essai pour les tests automatiques (ouvre le menu puis lance le parcours).
    startBench(passes = 1, warmup = 0) {
      if (sm.is('play')) sm.go('menu');
      measure.startBench(passes, warmup);
    },
    benchReport: () => measure.benchReport(),
    startAutodiag: (mode = 'court') => measure.startAutodiag(mode),
    autodiagActive: () => measure.autodiagActive(),
    autodiagReport: () => measure.autodiagReport(),
    errors: () => [...errorLog],
    audio: () => audio.counters(),
    assets: () => ({ images: assetStats.images, pixels: assetStats.pixels, timings: assetStats.perImage.length }),
    audioStarted: () => audio.started,
    // Tests automatiques : changer un réglage, exactement comme dans le panneau (il est donc enregistré).
    set: (key, value) => setValue(key, value),
  };
}

start().catch((err) => {
  console.error(err);
  hud.showError(`Le jeu n'a pas pu démarrer : ${err.message}`);
});
