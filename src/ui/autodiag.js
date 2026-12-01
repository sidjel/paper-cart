// Interface du diagnostic automatique (onglet Diagnostic des réglages dev,
// écran de démarrage 1 clic après changement de profil, bandeau de progression,
// et panneau de rapport court copiable). Tous les nœuds sont préparés une fois au chargement.

import { AUTODIAG_PROFILES, defaultAutodiagProfile } from '../core/autodiag.js';

const STOP_HINT = '· arrêter : bouton II, Échap ou B';

const PROFILE_LABELS = {
  leger: 'Léger (téléphone par défaut)',
  normal: 'Normal',
  fin: 'Fin (PC par défaut)',
};

async function copyText(str) {
  if (window.isSecureContext && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(str);
      return true;
    } catch {
      /* repli ci-dessous (http Wi-Fi) */
    }
  }
  const ta = document.createElement('textarea');
  ta.value = str;
  ta.setAttribute('readonly', '');
  ta.className = 'offscreen';
  document.body.appendChild(ta);
  ta.select();
  const done = document.execCommand('copy');
  ta.remove();
  return done;
}

export function createAutodiagUi(root, { isTouch, loadedProfile, switches = [], onStart, onReadyStart, onReadyCancel, onReload }) {
  // ---------- Bloc dans ⚙ → Diagnostic ----------
  const launcher = document.createElement('div');
  launcher.className = 'bench-launch autodiag-launch';

  const row = document.createElement('div');
  row.className = 'autodiag-row';
  const selectLabel = document.createElement('label');
  selectLabel.textContent = 'Profil à tester : ';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Profil à tester pour le diagnostic auto');
  for (const id of AUTODIAG_PROFILES) {
    select.add(new Option(PROFILE_LABELS[id] ?? id, id));
  }
  select.value = defaultAutodiagProfile(isTouch);
  selectLabel.appendChild(select);

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'primary';
  startBtn.dataset.action = 'autodiag-start';
  startBtn.textContent = 'Lancer le diagnostic auto';
  row.append(selectLabel, startBtn);

  const help = document.createElement('p');
  help.className = 'settings-note';
  help.textContent =
    `Parcourt seul les 3 lieux, transitions, 8 directions, hôtesse, scan, Panier, chariot et mémoire (3–5 min). Profil chargé : ${loadedProfile}. Si tu choisis un autre profil, la page recharge ses vraies textures sans rien enregistrer durablement.`;
  launcher.append(row, help);

  // Interrupteurs d'essai ponctuels (GEMINI.md / debogage) : invisibles tant qu'aucune enquête n'est active.
  const switchBoxes = [];
  if (switches.length) {
    const swWrap = document.createElement('div');
    swWrap.className = 'autodiag-switches';
    for (const sw of switches) {
      const lab = document.createElement('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.dataset.switchId = sw.id;
      lab.append(cb, ` ${sw.label}`);
      swWrap.appendChild(lab);
      switchBoxes.push([sw.id, cb]);
    }
    launcher.appendChild(swWrap);
  }
  const activeSwitchIds = () => switchBoxes.filter(([, cb]) => cb.checked).map(([id]) => id);

  startBtn.addEventListener('click', () => onStart(select.value, activeSwitchIds()));

  // ---------- Écran 1 clic après rechargement dans le profil choisi ----------
  const readyPanel = document.createElement('div');
  readyPanel.className = 'autodiag-ready panel';
  readyPanel.hidden = true;
  readyPanel.setAttribute('role', 'dialog');
  readyPanel.setAttribute('aria-label', 'Démarrer le diagnostic automatique');
  const readyTitle = document.createElement('h2');
  const readyNote = document.createElement('p');
  readyNote.className = 'settings-note';
  const readyBtns = document.createElement('div');
  readyBtns.className = 'panel-buttons';
  const readyGo = document.createElement('button');
  readyGo.type = 'button';
  readyGo.className = 'primary';
  readyGo.textContent = 'Démarrer en plein écran';
  const readyCancel = document.createElement('button');
  readyCancel.type = 'button';
  readyCancel.textContent = 'Annuler';
  readyBtns.append(readyGo, readyCancel);
  readyPanel.append(readyTitle, readyNote, readyBtns);
  root.appendChild(readyPanel);

  readyGo.addEventListener('click', () => {
    readyPanel.hidden = true;
    onReadyStart();
  });
  readyCancel.addEventListener('click', () => {
    readyPanel.hidden = true;
    onReadyCancel();
  });

  // ---------- Bandeau de progression ----------
  const banner = document.createElement('div');
  banner.className = 'bench-banner';
  banner.hidden = true;
  root.appendChild(banner);

  // ---------- Panneau de rapport court copiable ----------
  const panel = document.createElement('div');
  panel.className = 'bench-result panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Rapport du diagnostic automatique');
  const title = document.createElement('h2');
  title.textContent = 'Diagnostic automatique';
  const text = document.createElement('pre');
  const btnRow = document.createElement('div');
  btnRow.className = 'panel-buttons';
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'primary';
  copyBtn.textContent = 'Copier le rapport';
  const reloadBtn = document.createElement('button');
  reloadBtn.type = 'button';
  reloadBtn.textContent = 'Recharger la partie';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Fermer';
  btnRow.append(copyBtn, reloadBtn, closeBtn);
  panel.append(title, text, btnRow);
  root.appendChild(panel);

  let lastReport = '';

  copyBtn.addEventListener('click', async () => {
    const done = await copyText(lastReport);
    copyBtn.textContent = done ? 'Copié !' : 'Copie impossible : sélectionne le texte';
  });
  reloadBtn.addEventListener('click', () => onReload());
  closeBtn.addEventListener('click', () => {
    panel.hidden = true;
  });

  return {
    launcher,
    showReady(profile) {
      readyTitle.textContent = `Diagnostic auto — profil ${profile}`;
      readyNote.textContent =
        'Toutes les textures de ce profil sont chargées (aucun réglage enregistré). Clique ou touche « Démarrer en plein écran » pour lancer le parcours (3–5 min).';
      readyPanel.hidden = false;
      readyGo.focus({ preventScroll: true });
    },
    hideReady() {
      readyPanel.hidden = true;
    },
    begin(profile, variant = 'référence') {
      panel.hidden = true;
      readyPanel.hidden = true;
      banner.hidden = false;
      const head = variant && variant !== 'référence' ? `${profile} · ${variant}` : profile;
      banner.textContent = `Diagnostic auto (${head}) : préparation… ${STOP_HINT}`;
    },
    progress(profile, label, ratio, variant = 'référence') {
      const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
      const head = variant && variant !== 'référence' ? `${profile} · ${variant}` : profile;
      const txt = `Diagnostic auto (${head}) : ${label} (${pct} %) ${STOP_HINT}`;
      if (banner.textContent !== txt) banner.textContent = txt;
    },
    finish(report) {
      banner.hidden = true;
      lastReport = report;
      text.textContent = report;
      copyBtn.textContent = 'Copier le rapport';
      panel.hidden = false;
      copyBtn.focus({ preventScroll: true });
      return report;
    },
    get lastReport() {
      return lastReport;
    },
  };
}
