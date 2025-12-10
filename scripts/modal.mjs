// modal.mjs - simple accessible modal implementation
export function openModal({ title = '', html = '', onClose = null } = {}){
  const root = document.getElementById('modalRoot') || document.body;
  const backdrop = document.createElement('div');
  backdrop.className = 'dialog-backdrop';
  backdrop.tabIndex = -1;

  const dialog = document.createElement('div');
  dialog.className = 'dialog';
  dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('aria-label', title || 'Dialog');
  dialog.innerHTML = `
    <header><h2>${title}</h2></header>
    <div class="dialog-body">${html}</div>
    <footer style="margin-top:1rem;text-align:right"><button id="closeDialog" class="btn">Close</button></footer>
  `;

  backdrop.appendChild(dialog);
  root.appendChild(backdrop);

  const close = () => {
    backdrop.remove();
    if (typeof onClose === 'function') onClose();
  };

  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  dialog.querySelector('#closeDialog').addEventListener('click', close);

  // trap focus inside dialog (simple)
  const focusable = dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (focusable.length) focusable[0].focus();

  return { close };
}
