// Interface permanente : boutons en haut à droite, version, écran de chargement,
// écran de pause, aide aux contrôles. Tout est dans la zone sûre de l'écran.
// L'interface ne change pas l'état du jeu elle-même : elle transmet des actions.

function button(label, title, action, onAction) {
  const b = document.createElement('button');
  b.className = 'hud-button';
  b.dataset.action = action;
  b.textContent = label;
  b.title = title;
  b.setAttribute('aria-label', title);
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    b.blur(); // pour que Espace/Entrée ne relancent pas le bouton
    onAction(action);
  });
  return b;
}

// Aides selon le dernier appareil utilisé (.agents/rules/input.md) : 'keys' (clavier et souris),
// 'touch' (doigt) ou 'pad' (manette).
const HELP = {
  touch:
    'Touche le sol pour marcher, garde le doigt pour guider.<br>Touche deux fois un produit pour aller le scanner (ou « Scanner » quand tu es devant). Bouton « Panier » en bas à gauche. Touche deux fois le chariot pour le lâcher ou le pousser.<br>Option « joystick virtuel » dans ⚙.',
  keys: 'ZQSD ou flèches, ou clic sur le sol pour marcher.<br>Entrée ou Espace : scanner un produit (ou double clic sur le produit) · I : Panier.<br>R : lâcher ou pousser le chariot<br>Tab : passer les dialogues<br>Échap : pause',
  pad: 'Stick gauche ou croix : marcher.<br>A : scanner un produit · Y : Panier · X : lâcher ou pousser le chariot · Select : passer les dialogues · B : retour · Start : pause.<br>Dans les menus : croix pour choisir, A pour valider, LB/RB pour changer d’onglet.',
};
const HINT = { touch: 'Touche le sol pour marcher', keys: 'ZQSD, flèches ou clic pour marcher', pad: 'Stick gauche pour marcher' };
const LABEL = { scanner: 'Scanner', prendre: 'Prendre', ouvrir: 'Ouvrir', parler: 'Parler', echanger: 'Échanger', lacher: 'Lâcher', pousser: 'Pousser' };
const SKIP_KEY = { touch: '', keys: 'Tab', pad: 'Select' };
const KEY = { touch: '', keys: 'Entrée', pad: 'A' };

// dev : mode développeur (boutons ⚙ et DBG ; sinon, les joueurs ont Pause › Options).
export function createHud(root, { version, onAction, device, muted, dev = true }) {
  const bar = document.createElement('div');
  bar.className = 'hud-bar';
  const soundBtn = button('♪', 'Couper ou remettre le son', 'mute', onAction);
  soundBtn.classList.toggle('off', muted);
  bar.append(
    button('II', 'Pause (Échap)', 'pause', onAction),
    soundBtn,
  );
  if (dev) bar.append(button('⚙', 'Réglages des développeurs (F2)', 'settings', onAction), button('DBG', 'Diagnostic (F3)', 'diagnostic', onAction));
  if (document.fullscreenEnabled) {
    const fsBtn = button('⛶', 'Plein écran', 'fullscreen', onAction);
    const syncFs = () => {
      const on = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      fsBtn.setAttribute('aria-pressed', String(on));
      fsBtn.title = on ? 'Quitter le plein écran' : 'Plein écran';
      fsBtn.setAttribute('aria-label', fsBtn.title);
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    syncFs();
    bar.append(fsBtn);
  }

  const ver = document.createElement('div');
  ver.className = 'version';
  ver.textContent = `v ${version}`;

  const loading = document.createElement('div');
  loading.className = 'overlay loading';
  loading.innerHTML = '<p>Chargement du rayon…</p>';

  const pause = document.createElement('div');
  pause.className = 'overlay pause';
  pause.hidden = true;
  const card = document.createElement('div');
  card.className = 'pause-card';
  const h = document.createElement('h2');
  h.textContent = 'Pause';
  const resume = document.createElement('button');
  resume.className = 'primary';
  resume.textContent = 'Reprendre';
  resume.addEventListener('click', () => onAction('pause'));
  const optionsBtn = document.createElement('button');
  optionsBtn.textContent = 'Options';
  optionsBtn.addEventListener('click', () => onAction('options'));
  const help = document.createElement('p');
  help.className = 'help';
  card.append(h, resume, optionsBtn, help);
  pause.appendChild(card);

  // Bouton « Scanner » : visible seulement quand un produit est à portée (utile surtout au doigt).
  const scanBtn = document.createElement('button');
  scanBtn.className = 'scan-button';
  scanBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    scanBtn.blur();
    onAction('action');
  });
  // Maintenu au doigt ou à la souris (ouvrir le carton) ; jauge d'effort dans le bouton (préparée une fois).
  let held = false;
  const holdFill = document.createElement('span');
  holdFill.className = 'hold-fill';
  let shownFill = -1;
  scanBtn.addEventListener('pointerdown', (e) => {
    held = true;
    scanBtn.setPointerCapture?.(e.pointerId);
  });
  const release = () => {
    held = false;
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) scanBtn.addEventListener(ev, release);
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => document.hidden && release());

  const hint = document.createElement('div');
  hint.className = 'hint';

  const rotate = document.createElement('div');
  rotate.className = 'overlay rotate';
  rotate.innerHTML = '<div><p>Tourne ton téléphone en paysage ↻</p><button class="rotate-button">Passer en plein écran paysage</button></div>';
  rotate.querySelector('button').addEventListener('click', (e) => {
    e.stopPropagation();
    onAction('landscape');
  });

  const error = document.createElement('div');
  error.className = 'overlay error';
  error.hidden = true;

  // Bouton « Passer » (séance 77) : toutes les répliques jusqu'à une question, ou toute la conversation.
  // Préparé une fois ; montré ou caché par son opacité (sans fondu), comme ce qui passe par-dessus la scène.
  const skipBtn = document.createElement('button');
  skipBtn.className = 'skip-button';
  skipBtn.setAttribute('aria-label', 'Passer les dialogues (Tab, bouton Select)');
  skipBtn.addEventListener('pointerdown', (e) => e.stopPropagation()); // ne passe pas aussi la réplique touchée
  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    skipBtn.blur();
    onAction('skip');
  });

  root.append(bar, ver, scanBtn, skipBtn, hint, pause, loading, rotate, error);

  let hintGone = false;
  let shownAction = 'scanner';
  let shownDevice = device;
  // Texte du bouton d'action : son nom, et la touche qui le déclenche sur l'appareil utilisé.
  function labelAction() {
    const label = LABEL[shownAction] ?? 'Scanner';
    // Ouvrir le carton : il faut maintenir le bouton (dit sous le nom, sur tous les appareils).
    const key = shownAction === 'ouvrir' ? `maintenir ${KEY[shownDevice]}`.trim() : KEY[shownDevice];
    scanBtn.replaceChildren(holdFill, label);
    if (key) {
      const small = document.createElement('small');
      small.textContent = key;
      scanBtn.append(' ', small);
    }
    scanBtn.setAttribute('aria-label', `${label} (${shownAction === 'ouvrir' ? 'maintenir ' : ''}Entrée, Espace, bouton A)`);
  }
  let skipShown = false;
  function showDevice() {
    skipBtn.textContent = `Passer ⏭${SKIP_KEY[shownDevice] ? ` (${SKIP_KEY[shownDevice]})` : ''}`;
    help.innerHTML = HELP[shownDevice] + (dev && shownDevice === 'keys' ? ' · F2 : réglages (dév.) · F3 : diagnostic · F4 : zone de marche' : '');
    hint.textContent = HINT[shownDevice];
    labelAction();
  }
  showDevice();
  return {
    bar, // boutons du haut (la bande du narrateur ne passe pas dessous)
    pauseCard: card, // l'écran Pause (l'historique des dialogues s'y ajoute)
    focusResume() {
      resume.focus({ preventScroll: true });
    },
    ready() {
      loading.hidden = true;
    },
    setPaused(p) {
      pause.hidden = !p;
      if (p) resume.focus({ preventScroll: true });
    },
    // Après le premier pas du joueur, l'aide s'efface.
    playerMoved() {
      if (hintGone) return;
      hintGone = true;
      hint.classList.add('gone');
    },
    // Bouton d'action à l'écran maintenu (le carton s'ouvre en maintenant le bouton).
    actionHeld: () => held,
    // Jauge d'effort dans le bouton d'action (0 à 1) ; transform seulement, réécrite si elle change.
    setHold(p) {
      const v = Math.round(p * 100) / 100;
      if (v === shownFill) return;
      shownFill = v;
      holdFill.style.transform = `scaleX(${v})`;
    },
    // Bouton d'action au doigt : 'scanner', 'prendre', 'ouvrir', 'pousser', 'lacher' ou '' (caché).
    setAction(kind) {
      scanBtn.classList.toggle('visible', kind !== '');
      if (!kind || kind === shownAction) return;
      shownAction = kind;
      labelAction();
    },
    // Bouton « Passer » : visible quand une réplique peut être passée.
    setSkip(on) {
      if (on === skipShown) return;
      skipShown = on;
      skipBtn.classList.toggle('visible', on);
    },
    // Dernier appareil utilisé : 'keys', 'touch' ou 'pad' (aides à l'écran).
    setDevice(kind) {
      if (kind === shownDevice || !HELP[kind]) return;
      shownDevice = kind;
      showDevice();
    },
    setMuted(m) {
      soundBtn.classList.toggle('off', m);
    },
    showError(message) {
      error.hidden = false;
      error.textContent = message;
    },
  };
}
