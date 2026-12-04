// The loading screen: the TerpLaunch rocket blasts off from its pad. Shown on the first visit of a
// session and when switching between Find it / Plan it / Launch. Skipped when motion is off.
const LAUNCH_MS = 1150;   // shake, lift-off, gone
let el;

function ensure() {
  el ??= document.querySelector('.loader');
  if (el) return el;
  // Pages without the markup (the style guide): build it from the logo's rocket.
  el = document.createElement('div');
  el.className = 'loader'; el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  const rocket = document.querySelector('.logo .rocket')?.outerHTML.replace('class="rocket"', 'class="rocket big"').replaceAll('tl-win', 'tl-win3') || '';
  el.innerHTML = `<div class="launch"><div class="smoke" aria-hidden="true">${'<i></i>'.repeat(6)}</div><div class="trail" aria-hidden="true"></div><div class="ship">${rocket}</div><div class="pad" aria-hidden="true"></div><p class="msg"></p></div>`;
  document.body.append(el);
  return el;
}
export const motionOff = () => document.documentElement.dataset.motion === 'off' || (!document.documentElement.dataset.motion && matchMedia('(prefers-reduced-motion: reduce)').matches);

let running = null;
/** Play the launch while `work` runs (at least one full lift-off so it never stutters). */
export async function withLoader(message, work = () => {}) {
  if (motionOff()) return work();
  const l = ensure();
  l.querySelector('.msg').textContent = message;
  l.classList.remove('go', 'leaving');
  l.hidden = false;
  void l.offsetWidth; // restart the animation
  l.classList.add('go');
  const done = new Promise(r => setTimeout(r, LAUNCH_MS));
  running = done;
  const [result] = await Promise.all([Promise.resolve().then(work), done]);
  if (running === done) {
    l.classList.add('leaving');
    await new Promise(r => setTimeout(r, 170));
    if (running === done) { l.hidden = true; l.classList.remove('go', 'leaving'); }
  }
  return result;
}

/** The first page of a visit opens with a launch (once per browser session). */
export function launchOnce(message = 'Ready for launch') {
  let seen = false;
  try { seen = sessionStorage.getItem('tl.launched') === '1'; sessionStorage.setItem('tl.launched', '1'); } catch { /* storage blocked */ }
  const p = seen ? Promise.resolve() : withLoader(message);
  document.documentElement.classList.remove('prelaunch');
  return p;
}
