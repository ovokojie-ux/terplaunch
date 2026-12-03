// A small sticky note that confirms things like "Saved" and then peels away.
let el, timer;
export function toast(message, { ms = 1800 } = {}) {
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    document.body.append(el);
  }
  el.textContent = message;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { el.hidden = true; }, ms);
}
