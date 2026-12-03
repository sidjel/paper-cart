// Barre d'outils discrète réservée à la Salle de test libre (place.treadmill) :
// - marche sur place à la vitesse réelle de chaque direction (8 flèches ou clavier) ;
// - ralenti (×0.4) et pose fixe (idle + clignement) ;
// - perspective (rétrécissement avant/arrière) activable / désactivable à la volée ;
// - (séance 109, demande de l'auteur, pour faire des captures) personnage montré (héros ou mamie), arrêt sur image,
//   vitesse du temps (jusqu'à ×0,05) et couleur unie du fond.

// Vitesses du temps proposées (×1 = normal) et couleurs du fond (null = fond quadrillé du studio).
const SPEEDS = [1, 0.5, 0.25, 0.1, 0.05];
const BACKGROUNDS = [
  ['quadrillé', null],
  ['noir', 0x000000],
  ['blanc', 0xffffff],
  ['gris', 0x808080],
  ['rouge', 0xd02020],
  ['vert', 0x20a040],
  ['jaune', 0xf0d020],
  ['bleu', 0x2050d0],
];

const DIRS = [
  ['S', '↓'],
  ['SE', '↘'],
  ['E', '→'],
  ['NE', '↗'],
  ['N', '↑'],
  ['NW', '↖'],
  ['W', '←'],
  ['SW', '↙'],
];

export function createTreadmillUi(root, { onDirection, onPerspective, onBackground = () => {} }) {
  const bar = document.createElement('div');
  bar.className = 'treadmill-bar panel';
  bar.hidden = true;
  bar.setAttribute('aria-label', 'Contrôles du studio de test');

  let active = false;
  let slow = false;
  let paused = false;
  let perspective = false;
  let mamie = false; // la mamie à la place du héros
  let frozen = false; // arrêt sur image
  let speedIdx = 0;
  let bgIdx = 0;
  let folded = false; // barre repliée (un seul bouton) : la scène est dégagée pour une capture

  const stop = (e) => e.stopPropagation();
  const makeBtn = (label, onClick) => {
    const b = document.createElement('button');
    b.className = 'treadmill-btn';
    b.textContent = label;
    b.addEventListener('pointerdown', stop);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      b.blur();
      onClick();
      sync();
    });
    return b;
  };

  const btnRun = makeBtn('Marche sur place', () => {
    active = !active;
    if (active) paused = false;
  });
  const btnSlow = makeBtn('Ralenti ×0.4', () => {
    slow = !slow;
  });
  const btnStop = makeBtn('Fixe', () => {
    if (!active) active = true;
    paused = !paused;
  });
  const btnPersp = makeBtn('Perspective : OFF', () => {
    perspective = !perspective;
    onPerspective(perspective);
  });

  const btnFold = makeBtn('▴ Replier', () => {
    folded = !folded;
  });
  const btnWho = makeBtn('Personnage : héros', () => {
    mamie = !mamie;
  });
  const btnFreeze = makeBtn('Arrêt sur image', () => {
    frozen = !frozen;
  });
  const btnSpeed = makeBtn('Temps ×1', () => {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
  });
  const btnBg = makeBtn('Fond : quadrillé', () => {
    bgIdx = (bgIdx + 1) % BACKGROUNDS.length;
    onBackground(BACKGROUNDS[bgIdx][1]);
  });

  const dirWrap = document.createElement('div');
  dirWrap.className = 'treadmill-dirs';
  for (const [dir, arrow] of DIRS) {
    const b = document.createElement('button');
    b.className = 'treadmill-dir';
    b.textContent = arrow;
    b.title = `Direction ${dir}`;
    b.addEventListener('pointerdown', stop);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      b.blur();
      active = true;
      paused = false;
      onDirection(dir);
      sync();
    });
    dirWrap.appendChild(b);
  }

  bar.append(btnFold, btnWho, btnFreeze, btnSpeed, btnBg, btnRun, btnSlow, btnStop, btnPersp, dirWrap);
  root.appendChild(bar);

  function sync() {
    btnRun.classList.toggle('active', active && !paused);
    btnSlow.classList.toggle('active', slow);
    btnStop.classList.toggle('active', active && paused);
    btnPersp.classList.toggle('active', perspective);
    btnPersp.textContent = perspective ? 'Perspective : ON' : 'Perspective : OFF';
    bar.classList.toggle('folded', folded);
    btnFold.textContent = folded ? '▾ Studio' : '▴ Replier';
    btnWho.textContent = mamie ? 'Personnage : mamie' : 'Personnage : héros';
    btnWho.classList.toggle('active', mamie);
    btnFreeze.classList.toggle('active', frozen);
    btnSpeed.textContent = `Temps ×${String(SPEEDS[speedIdx]).replace('.', ',')}`;
    btnSpeed.classList.toggle('active', speedIdx > 0);
    btnBg.textContent = `Fond : ${BACKGROUNDS[bgIdx][0]}`;
  }
  sync();

  return {
    setVisible(v) {
      bar.hidden = !v;
      if (!v) {
        active = false;
        slow = false;
        paused = false;
        perspective = false;
        mamie = false;
        frozen = false;
        folded = false;
        speedIdx = 0;
        if (bgIdx !== 0) onBackground(null);
        bgIdx = 0;
        sync();
      }
    },
    get active() {
      return !bar.hidden && active;
    },
    get slow() {
      return !bar.hidden && slow;
    },
    get paused() {
      return paused;
    },
    // La mamie est montrée à la place du héros.
    get mamie() {
      return !bar.hidden && mamie;
    },
    // Facteur du temps du jeu dans le studio : 0 en arrêt sur image.
    get timeScale() {
      if (bar.hidden) return 1;
      return frozen ? 0 : SPEEDS[speedIdx];
    },
  };
}
