// Short sticky-note loader shown only when switching between Find it / Plan it / Launch,
// or while something slow is loading. Skipped entirely when motion is off.
let el;
function ensure() {
  if (el) return el;
  el = document.createElement('div');
  el.className = 'loader'; el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="sticky"><div class="tape"></div>
    <svg viewBox="0 0 240 70" aria-hidden="true"><path d="M10 50 C 50 10, 90 64, 130 34 S 200 14, 230 30" stroke="rgba(34,48,79,.25)" stroke-width="3" stroke-dasharray="9 8" fill="none" stroke-linecap="round"/><path class="ink" d="M10 50 C 50 10, 90 64, 130 34 S 200 14, 230 30" stroke="#C2272D" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="10" cy="50" r="6" fill="#fff" stroke="#22304F" stroke-width="2.5"/><circle cx="230" cy="30" r="7" fill="#FFE98A" stroke="#22304F" stroke-width="2.5"/></svg>
    <div class="msg"></div></div>`;
  document.body.append(el);
  return el;
}
const motionOff = () => document.documentElement.dataset.motion === 'off' || (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);

/** Show the loader while `work` runs (at least ~650ms so it doesn't flicker). */
export async function withLoader(message, work = () => {}) {
  if (motionOff()) return work();
  const l = ensure();
  l.querySelector('.msg').textContent = message;
  const ink = l.querySelector('.ink'); ink.style.animation = 'none'; void ink.offsetWidth; ink.style.animation = '';
  l.hidden = false;
  const [result] = await Promise.all([Promise.resolve().then(work), new Promise(r => setTimeout(r, 650))]);
  l.hidden = true;
  return result;
}
