// Index-card dialog with a scrim; Esc or the scrim closes it; focus returns where it was.
let open = null;

export function openModal(html, { label = 'Dialog', onMount } = {}) {
  closeModal();
  const scrim = Object.assign(document.createElement('div'), { className: 'scrim' });
  const box = document.createElement('div');
  box.className = 'card modal';
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', label);
  box.innerHTML = html;
  const last = document.activeElement;
  document.body.append(scrim, box);
  const close = () => closeModal();
  scrim.addEventListener('click', close);
  box.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  open = { scrim, box, last, onKey };
  (box.querySelector('[autofocus], input, select, button, a[href]') || box).focus();
  onMount?.(box);
  return box;
}

export function closeModal() {
  if (!open) return;
  open.scrim.remove(); open.box.remove();
  document.removeEventListener('keydown', open.onKey);
  open.last?.focus?.();
  open = null;
}
