// Fenêtre « Historique » du combat : tout ce qui s'est passé, en texte, avec un bouton « Copier » (pour le
// coller dans une conversation). Préparée une fois dans l'écran de combat ; le texte vient de combatLog.js.

export function createHistoryPanel(box, getText) {
  const el = document.createElement('div');
  el.className = 'combat-history';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Historique du combat');
  el.innerHTML = `
    <p class="combat-history-title">Historique du combat</p>
    <textarea class="combat-history-text" readonly></textarea>
    <div class="combat-history-buttons"><button class="primary" data-h="copy">Copier</button><button data-h="close">Fermer</button></div>`;
  box.appendChild(el);
  const text = el.querySelector('textarea');
  const copy = el.querySelector('[data-h="copy"]');
  const close = el.querySelector('[data-h="close"]');
  let onClose = () => {};

  copy.addEventListener('click', () => {
    const done = () => (copy.textContent = 'Copié !');
    const fallback = () => {
      text.focus();
      text.select();
      try {
        if (document.execCommand('copy')) done();
      } catch {
        // la copie est refusée : le texte reste sélectionné, à copier à la main
      }
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text.value).then(done, fallback);
    else fallback();
  });
  close.addEventListener('click', () => api.close());

  const api = {
    buttons: [copy, close],
    get isOpen() {
      return !el.hidden;
    },
    // then : appelé à la fermeture (rendre la main à l'écran de combat).
    open(then) {
      onClose = then;
      text.value = getText();
      copy.textContent = 'Copier';
      el.hidden = false;
      text.scrollTop = text.scrollHeight; // les derniers coups en vue
      copy.focus({ preventScroll: true });
    },
    close() {
      if (el.hidden) return;
      el.hidden = true;
      onClose();
    },
  };
  return api;
}
